import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  acceptShipperBid,
  addComplaintReplyInDb,
  advanceShipmentMilestone,
  createCarrierDriver,
  createCarrierVehicle,
  createComplaintInDb,
  createContactInquiryInDb,
  createShipmentDisruption,
  createShipperLoad,
  declineShipperBid,
  deleteShipperLoad,
  ensureMarketplaceSeeded,
  getCarrierWorkspaceData,
  getOpenMarketplaceLoads,
  getShipmentByCodeOrLoad,
  getShipperWorkspaceData,
  getTrackableShipmentsForUser,
  getUserComplaintsFromDb,
  markLoadDeliveredByUser,
  recordEscrowDeposit,
  getAdminFinancialOverview,
  PAK_DISPATCHED_ESCROW_ACCOUNT,
  resolveShipmentDisruption,
  runAiDisruptionAudit,
  submitCarrierBid,
  syncShipmentRouteMetrics,
  updateCarrierDriverKyc,
  updateCarrierVehicleKyc,
  updateComplaintStatusInDb,
  updateShipmentGpsTelemetry,
  withdrawCarrierBid,
  type UploadedComplianceDoc,
} from './src/db/marketplace.ts';
import {
  authenticateLocalUser,
  getAllCompaniesForAdmin,
  getOrCreateUser,
  isAdminEmail,
  normalizeTransportTypeList,
  registerLocalUser,
  reviewCompanyVerification,
  setUserLocalPassword,
  submitCompanyVerification,
  updateUserOnboarding,
  updateUserProfileRecord,
  type DbUser,
} from './src/db/users.ts';
import {
  findCompanyKycDuplicates,
  findDriverKycDuplicates,
  findVehicleKycDuplicates,
  getAdminPlatformOverview,
  getCompanyRecordForAdminAi,
  getDriverRecordForAdminAi,
  getFleetKycQueueForAdmin,
  getVehicleRecordForAdminAi,
  reviewDriverKyc,
  reviewVehicleKyc,
} from './src/db/admin.ts';
import {
  AiConfigError,
  AiUpstreamError,
  estimatePakistanFreightRate,
  inspectCompanyKycWithAi,
  inspectFleetKycWithAi,
} from './src/lib/ai.ts';
import {
  getUserVerificationNotifications,
  markUserNotificationsRead,
  recordVerificationNotificationAndEmail,
} from './src/db/notifications.ts';
import {
  clearSessionCookie,
  setSessionCookie,
  signLocalAuthToken,
} from './src/lib/local-auth.ts';
import { isSmtpConfigured } from './src/lib/mailer.ts';
import { requireAuth, verifyCookieCsrf, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_COMPLAINT_PRIORITIES = new Set(['Low', 'Medium', 'High']);
const ALLOWED_USER_COMPLAINT_STATUSES = new Set([
  'Resolved',
  'Closed',
  'Under Review',
]);
const ALLOWED_VERIFICATION_STATUSES = new Set(['Verified', 'Rejected', 'Pending']);
const ALLOWED_DISRUPTION_SEVERITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const ALLOWED_DISRUPTION_CATEGORIES = new Set([
  'Highway Closure',
  'Traffic Congestion',
  'Fog / Weather Hold',
  'Mechanical Inspection',
  'Toll / Customs Hold',
  'Security / Checkpost Delay',
]);
const SAFE_VERIFICATION_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

const SAFE_COMPLAINT_ATTACHMENT_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function createIpRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(k);
      }
    }

    const clientIp = String(
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
        req.ip ||
        req.socket.remoteAddress ||
        'unknown'
    );
    const current = buckets.get(clientIp);
    if (!current || current.resetAt <= now) {
      buckets.set(clientIp, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (current.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a few minutes and try again.',
      });
    }

    current.count += 1;
    return next();
  };
}

function formatSessionUser(user: DbUser) {
  return {
    id: `USR-${user.id}`,
    dbId: user.id,
    uid: user.uid,
    email: user.email,
    authProvider: user.authProvider || 'google',
    hasPassword: Boolean(user.passwordHash),
    accountType: user.accountType,
    onboarded: user.onboarded,
    isAdmin: Boolean(user.isAdmin || isAdminEmail(user.email)),
    name: user.contactPerson || user.email.split('@')[0],
    contactPerson: user.contactPerson,
    companyName: user.companyName,
    businessName: user.companyName,
    phone: user.phone,
    city: user.city,
    businessAddress: user.businessAddress,
    transportType: user.transportType,
    vehicleCount: user.vehicleCount ? String(user.vehicleCount) : '',
    verificationStatus: user.verificationStatus || 'Unverified',
    ntnNumber: user.ntnNumber || '',
    registrationNumber: user.registrationNumber || '',
    verificationDoc: user.verificationDoc || null,
    verificationSubmittedAt: user.verificationSubmittedAt || '',
    verificationReviewedAt: user.verificationReviewedAt || '',
    verificationReviewedBy: user.verificationReviewedBy || '',
    verificationNotes: user.verificationNotes || '',
    preferences: user.preferences || {},
  };
}

function getParam(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] || '' : val || '';
}

function parseUploadedDoc(
  rawDoc: unknown,
  label: string
): { ok: true; doc: UploadedComplianceDoc } | { ok: false; error: string } {
  if (!rawDoc || typeof rawDoc !== 'object') {
    return { ok: false, error: `${label} document upload is required.` };
  }
  const obj = rawDoc as Record<string, unknown>;
  const mime = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  if (!SAFE_VERIFICATION_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      error: `${label} must be a PNG, JPG, WebP, or PDF file.`,
    };
  }
  const rawUrl = typeof obj.dataUrl === 'string' ? obj.dataUrl : '';
  const expectedPrefix = `data:${mime};base64,`;
  if (
    !rawUrl ||
    rawUrl.length > 2_300_000 ||
    (!rawUrl.startsWith(expectedPrefix) &&
      !(mime === 'image/jpg' && rawUrl.startsWith('data:image/jpeg;base64,')))
  ) {
    return {
      ok: false,
      error: `${label} must be a valid image or PDF under 1.5 MB.`,
    };
  }

  return {
    ok: true,
    doc: {
      name: String(obj.name || `${label.toLowerCase().replace(/\s+/g, '-')}-doc`).slice(0, 180),
      sizeKb: Number(obj.sizeKb) || 1,
      mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
      dataUrl: rawUrl,
    },
  };
}

function normalizePakCnic(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(digits)) return null;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function isValidIsoDate(raw: unknown): boolean {
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return false;
  }
  const parsed = new Date(`${raw.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

async function resolveCurrentUser(req: AuthRequest) {
  const tokenUser = req.user;
  if (!tokenUser?.uid) {
    throw new Error('Missing authenticated UID');
  }
  return getOrCreateUser(
    tokenUser.uid,
    tokenUser.email || '',
    typeof tokenUser.name === 'string' ? tokenUser.name : undefined
  );
}

function requireVerifiedCompany(dbUser: DbUser, res: express.Response): boolean {
  if (dbUser.isAdmin || isAdminEmail(dbUser.email)) {
    return true;
  }
  if (!dbUser.onboarded) {
    res.status(403).json({
      error: 'Complete organization onboarding and verification first.',
      code: 'ONBOARDING_REQUIRED',
      verificationStatus: dbUser.verificationStatus || 'Unverified',
    });
    return false;
  }
  if (dbUser.verificationStatus !== 'Verified') {
    res.status(403).json({
      error: 'Your company account is awaiting administrator verification before dashboard access is unlocked.',
      code: 'VERIFICATION_REQUIRED',
      verificationStatus: dbUser.verificationStatus || 'Unverified',
    });
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self)');
    next();
  });
  app.use(express.json({ limit: '8mb' }));

  const authRateLimit = createIpRateLimiter(25, 15 * 60 * 1000);
  const contactRateLimit = createIpRateLimiter(15, 15 * 60 * 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/contact', contactRateLimit, async (req, res) => {
    try {
      const { name, email, phone, city, message } = req.body || {};
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof phone !== 'string' ||
        !phone.trim() ||
        typeof city !== 'string' ||
        !city.trim() ||
        typeof message !== 'string' ||
        !message.trim()
      ) {
        return res
          .status(400)
          .json({ error: 'Please provide name, valid email, phone, city, and message.' });
      }

      const inquiry = await createContactInquiryInDb({
        name,
        email,
        phone,
        city,
        message,
      });
      res.status(201).json({ ok: true, id: inquiry.id });
    } catch (error) {
      console.error('Error in POST /api/contact:', error);
      res.status(500).json({ error: 'Unable to submit inquiry right now.' });
    }
  });

  app.post('/api/auth/register', authRateLimit, async (req, res) => {
    try {
      await ensureMarketplaceSeeded();
      const { email, password, fullName } = req.body || {};
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return res.status(400).json({
          error: 'Password must be between 8 and 128 characters.',
        });
      }

      const result = await registerLocalUser(
        cleanEmail,
        password,
        typeof fullName === 'string' ? fullName : ''
      );

      if (result.status === 'exists_local') {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in instead.',
        });
      }
      if (result.status === 'exists_google') {
        return res.status(409).json({
          error: 'This email is already linked to Google Sign-In. Please click Continue with Google.',
        });
      }

      const token = signLocalAuthToken(result.user.uid, result.user.email);
      setSessionCookie(req, res, token);
      res.status(201).json({
        token,
        user: formatSessionUser(result.user),
      });
    } catch (error) {
      console.error('Error in POST /api/auth/register:', error);
      res.status(500).json({ error: 'Unable to register account right now.' });
    }
  });

  app.post('/api/auth/login', authRateLimit, async (req, res) => {
    try {
      await ensureMarketplaceSeeded();
      const { email, password } = req.body || {};
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Enter a valid email and password.' });
      }

      const result = await authenticateLocalUser(cleanEmail, password);
      if (result.status === 'google_only') {
        return res.status(400).json({
          code: 'GOOGLE_ONLY',
          error: 'This account currently uses Google Sign-In. Click "Continue with Google" to sign in (you can also set an email password inside your portal settings).',
        });
      }
      if (result.status !== 'ok') {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = signLocalAuthToken(result.user.uid, result.user.email);
      setSessionCookie(req, res, token);
      res.json({
        token,
        user: formatSessionUser(result.user),
      });
    } catch (error) {
      console.error('Error in POST /api/auth/login:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/password', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      const { currentPassword, newPassword } = req.body || {};

      if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
        return res.status(400).json({
          error: 'New password must be between 8 and 128 characters.',
        });
      }

      const result = await setUserLocalPassword(
        dbUser.id,
        typeof currentPassword === 'string' ? currentPassword : undefined,
        newPassword
      );
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }

      res.json({ ok: true, user: formatSessionUser(result.user) });
    } catch (error) {
      console.error('Error in POST /api/auth/password:', error);
      res.status(500).json({ error: 'Failed to update account password.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Forbidden: Cross-site request verification failed' });
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureMarketplaceSeeded();
      const dbUser = await resolveCurrentUser(req);
      const token = signLocalAuthToken(dbUser.uid, dbUser.email);
      setSessionCookie(req, res, token);
      res.json({ user: formatSessionUser(dbUser) });
    } catch (error) {
      console.error('Error in GET /api/auth/me:', error);
      res.status(500).json({ error: 'Failed to load account profile.' });
    }
  });

  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      const notifications = await getUserVerificationNotifications(dbUser.id);
      res.json({
        notifications,
        verificationStatus: dbUser.verificationStatus || 'Unverified',
        smtpConfigured: isSmtpConfigured(),
        user: formatSessionUser(dbUser),
      });
    } catch (error) {
      console.error('Error in GET /api/notifications:', error);
      res.status(500).json({ error: 'Failed to load verification notifications.' });
    }
  });

  app.post('/api/notifications/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      await markUserNotificationsRead(dbUser.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('Error in POST /api/notifications/read:', error);
      res.status(500).json({ error: 'Failed to update notification read status.' });
    }
  });

  app.post('/api/auth/onboarding', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      const {
        accountType,
        companyName,
        contactPerson,
        phone,
        city,
        businessAddress,
        transportType,
        vehicleCount,
        ntnNumber,
        registrationNumber,
        verificationDoc,
      } = req.body || {};

      if (accountType !== 'shipper' && accountType !== 'carrier') {
        return res.status(400).json({ error: 'Account type must be shipper or carrier.' });
      }
      if (
        typeof companyName !== 'string' ||
        !companyName.trim() ||
        typeof contactPerson !== 'string' ||
        !contactPerson.trim() ||
        typeof phone !== 'string' ||
        !phone.trim() ||
        typeof city !== 'string' ||
        !city.trim() ||
        typeof businessAddress !== 'string' ||
        !businessAddress.trim()
      ) {
        return res.status(400).json({
          error: 'Company name, contact person, phone, city, and business address are required.',
        });
      }

      const normalizedTransportType =
        accountType === 'carrier'
          ? normalizeTransportTypeList(req.body?.transportTypes ?? transportType)
          : '';

      if (accountType === 'carrier') {
        const count = Number(vehicleCount);
        if (
          !normalizedTransportType ||
          Number.isNaN(count) ||
          count < 1
        ) {
          return res.status(400).json({
            error: 'Carriers must select at least one fleet vehicle type and enter at least 1 active vehicle.',
          });
        }
      }

      const cleanNtn = typeof ntnNumber === 'string' ? ntnNumber.trim() : '';
      const cleanReg = typeof registrationNumber === 'string' ? registrationNumber.trim() : '';
      if (cleanNtn.length < 5 || cleanNtn.length > 30 || !/^[A-Za-z0-9-]+$/.test(cleanNtn)) {
        return res.status(400).json({
          error: 'Valid FBR NTN number (5–30 characters, e.g., 1948271-6) is required for verification.',
        });
      }
      if (cleanReg.length < 3 || cleanReg.length > 50 || !/^[A-Za-z0-9-/.\s]+$/.test(cleanReg)) {
        return res.status(400).json({
          error: 'Valid SECP, Chamber, or Transport Permit number (3–50 characters) is required.',
        });
      }

      const parsedDoc = parseUploadedDoc(
        verificationDoc,
        'NTN / Company Registration Certificate'
      );
      if (!parsedDoc.ok) {
        return res.status(400).json({ error: parsedDoc.error });
      }

      const updated = await updateUserOnboarding(dbUser.uid, {
        accountType,
        companyName,
        contactPerson,
        phone,
        city,
        businessAddress,
        transportType: normalizedTransportType,
        vehicleCount: Number(vehicleCount || 0),
        ntnNumber: cleanNtn,
        registrationNumber: cleanReg,
        verificationDoc: parsedDoc.doc,
      });

      if (!updated) {
        return res.status(404).json({ error: 'User account not found.' });
      }

      const notification = await recordVerificationNotificationAndEmail({
        userId: updated.id,
        toEmail: updated.email,
        contactPerson: updated.contactPerson,
        companyName: updated.companyName,
        accountType: updated.accountType || accountType,
        stage: 'submitted',
        statusSnapshot: 'Pending',
        title: 'Company Verification Request Submitted',
        message:
          'Your company registration, FBR NTN, and compliance certificate have been received and placed in the Administrator Verification Queue. Your dashboard will unlock automatically once approved.',
        actorLabel: updated.contactPerson || updated.email,
        ntnNumber: updated.ntnNumber,
        registrationNumber: updated.registrationNumber,
      });

      res.json({ user: formatSessionUser(updated), notification });
    } catch (error) {
      console.error('Error in POST /api/auth/onboarding:', error);
      res.status(500).json({ error: 'Failed to complete organization onboarding.' });
    }
  });

  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      const body = req.body || {};

      const nextCompany =
        typeof body.companyName === 'string'
          ? body.companyName
          : typeof body.businessName === 'string'
          ? body.businessName
          : undefined;

      const sanitizedPrefs =
        body.preferences && typeof body.preferences === 'object' && !Array.isArray(body.preferences)
          ? Object.fromEntries(
              Object.entries(body.preferences).map(([k, v]) => [String(k), Boolean(v)])
            )
          : undefined;

      const updated = await updateUserProfileRecord(dbUser.id, {
        companyName: nextCompany,
        contactPerson: typeof body.contactPerson === 'string' ? body.contactPerson : undefined,
        phone: typeof body.phone === 'string' ? body.phone : undefined,
        city: typeof body.city === 'string' ? body.city : undefined,
        businessAddress:
          typeof body.businessAddress === 'string' ? body.businessAddress : undefined,
        transportType:
          body.transportTypes !== undefined || typeof body.transportType === 'string'
            ? normalizeTransportTypeList(body.transportTypes ?? body.transportType)
            : undefined,
        vehicleCount:
          body.vehicleCount !== undefined && body.vehicleCount !== ''
            ? Number(body.vehicleCount)
            : undefined,
        preferences: sanitizedPrefs,
      });

      if (!updated) {
        return res.status(404).json({ error: 'Profile not found.' });
      }

      res.json({ user: formatSessionUser(updated) });
    } catch (error) {
      console.error('Error in PATCH /api/profile:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.post('/api/profile/verification', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded) {
        return res.status(403).json({ error: 'Complete organization onboarding first.' });
      }

      const { ntnNumber, registrationNumber, verificationDoc } = req.body || {};
      const cleanNtn = typeof ntnNumber === 'string' ? ntnNumber.trim() : '';
      const cleanReg = typeof registrationNumber === 'string' ? registrationNumber.trim() : '';

      if (cleanNtn.length < 5 || cleanNtn.length > 30 || !/^[A-Za-z0-9-]+$/.test(cleanNtn)) {
        return res.status(400).json({
          error: 'Enter a valid NTN number (5–30 letters, numbers, or hyphens, e.g., 1948271-6).',
        });
      }

      if (cleanReg.length < 3 || cleanReg.length > 50 || !/^[A-Za-z0-9-/.\s]+$/.test(cleanReg)) {
        return res.status(400).json({
          error: 'Enter a valid SECP, Chamber, or Transport Registration number (3–50 chars).',
        });
      }

      let safeDoc:
        | {
            name: string;
            sizeKb: number;
            mimeType: string;
            dataUrl: string | null;
          }
        | undefined;

      if (verificationDoc && typeof verificationDoc === 'object') {
        const mime =
          typeof verificationDoc.mimeType === 'string'
            ? verificationDoc.mimeType.trim().toLowerCase()
            : '';
        if (!SAFE_VERIFICATION_MIME_TYPES.has(mime)) {
          return res.status(400).json({
            error: 'Unsupported document type. Upload PNG, JPG, WebP, or PDF only.',
          });
        }
        const rawUrl = typeof verificationDoc.dataUrl === 'string' ? verificationDoc.dataUrl : '';
        const expectedPrefix = `data:${mime};base64,`;
        if (
          !rawUrl ||
          rawUrl.length > 2_300_000 ||
          (!rawUrl.startsWith(expectedPrefix) &&
            !(mime === 'image/jpg' && rawUrl.startsWith('data:image/jpeg;base64,')))
        ) {
          return res.status(400).json({
            error: 'Uploaded verification document must be a valid image or PDF under 1.5 MB.',
          });
        }

        safeDoc = {
          name: String(verificationDoc.name || 'verification-document').slice(0, 180),
          sizeKb: Number(verificationDoc.sizeKb) || 1,
          mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
          dataUrl: rawUrl,
        };
      }

      const prevStatus = dbUser.verificationStatus;

      if (!safeDoc && !dbUser.verificationDoc) {
        return res.status(400).json({
          error: 'Please attach your NTN / Business Registration Certificate (PNG, JPG, WebP, or PDF).',
        });
      }

      const updated = await submitCompanyVerification(dbUser.id, {
        ntnNumber: cleanNtn,
        registrationNumber: cleanReg,
        verificationDoc: safeDoc,
      });

      if (!updated) {
        return res.status(404).json({ error: 'Account not found.' });
      }

      const isResubmission = prevStatus !== 'Unverified';
      const notification = await recordVerificationNotificationAndEmail({
        userId: updated.id,
        toEmail: updated.email,
        contactPerson: updated.contactPerson,
        companyName: updated.companyName,
        accountType: updated.accountType || 'shipper',
        stage: isResubmission ? 'resubmitted' : 'submitted',
        statusSnapshot: 'Pending',
        title: isResubmission
          ? 'Updated Verification Documents Submitted'
          : 'Company Verification Request Submitted',
        message: isResubmission
          ? 'Your updated NTN, registration details, and compliance document were submitted for administrator re-verification.'
          : 'Your company compliance package has been submitted and queued for administrator verification.',
        actorLabel: updated.contactPerson || updated.email,
        ntnNumber: updated.ntnNumber,
        registrationNumber: updated.registrationNumber,
      });

      res.json({ user: formatSessionUser(updated), notification });
    } catch (error) {
      console.error('Error in POST /api/profile/verification:', error);
      res.status(500).json({ error: 'Failed to submit company verification.' });
    }
  });

  app.get('/api/admin/companies', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureMarketplaceSeeded();
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const data = await getAllCompaniesForAdmin();
      res.json(data);
    } catch (error) {
      console.error('Error in GET /api/admin/companies:', error);
      res.status(500).json({ error: 'Failed to fetch company verification list.' });
    }
  });

  app.patch('/api/admin/companies/:id/verification', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const companyId = Number(getParam(req.params.id));
      if (!Number.isInteger(companyId) || companyId <= 0) {
        return res.status(400).json({ error: 'Invalid company ID.' });
      }

      const { status, notes } = req.body || {};
      if (typeof status !== 'string' || !ALLOWED_VERIFICATION_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Status must be Verified, Rejected, or Pending.' });
      }

      const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
      if (status === 'Rejected' && cleanNotes.length < 5) {
        return res.status(400).json({
          error: 'Please include a short reason (at least 5 characters) when rejecting verification.',
        });
      }

      const reviewerLabel = dbUser.contactPerson
        ? `${dbUser.contactPerson} (${dbUser.email})`
        : dbUser.email;

      const updated = await reviewCompanyVerification(companyId, reviewerLabel, {
        status: status as 'Verified' | 'Rejected' | 'Pending',
        notes: cleanNotes,
      });

      if (!updated) {
        return res.status(404).json({ error: 'Company record not found.' });
      }

      const stage =
        status === 'Verified'
          ? 'verified'
          : status === 'Rejected'
          ? 'rejected'
          : 'under_review';

      const title =
        status === 'Verified'
          ? 'Account Approved & Dashboard Unlocked'
          : status === 'Rejected'
          ? 'Verification Returned — Action Required'
          : 'Application Under Active Admin Review';

      const message =
        status === 'Verified'
          ? cleanNotes ||
            'Pak Dispatched Administration has verified your company NTN, registration, and documents. Your full operational dashboard is now active.'
          : status === 'Rejected'
          ? cleanNotes
          : cleanNotes ||
            'An administrator is actively reviewing your company NTN, registration certificate, and submitted details.';

      const notification = await recordVerificationNotificationAndEmail({
        userId: updated.id,
        toEmail: updated.email,
        contactPerson: updated.contactPerson,
        companyName: updated.companyName,
        accountType: updated.accountType,
        stage,
        statusSnapshot: status,
        title,
        message,
        actorLabel: reviewerLabel,
        ntnNumber: updated.ntnNumber,
        registrationNumber: updated.registrationNumber,
        reviewerNotes: cleanNotes,
      });

      res.json({ company: updated, notification });
    } catch (error) {
      console.error('Error in PATCH /api/admin/companies/:id/verification:', error);
      res.status(500).json({ error: 'Failed to update company verification.' });
    }
  });

  app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureMarketplaceSeeded();
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const overview = await getAdminPlatformOverview();
      res.json(overview);
    } catch (error) {
      console.error('Error in GET /api/admin/overview:', error);
      res.status(500).json({ error: 'Failed to load database overview.' });
    }
  });

  app.get('/api/admin/financials', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureMarketplaceSeeded();
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const financials = await getAdminFinancialOverview();
      res.json(financials);
    } catch (error) {
      console.error('Error in GET /api/admin/financials:', error);
      res.status(500).json({ error: 'Failed to load platform financials.' });
    }
  });


  app.get('/api/admin/fleet-kyc', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureMarketplaceSeeded();
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const queue = await getFleetKycQueueForAdmin();
      res.json(queue);
    } catch (error) {
      console.error('Error in GET /api/admin/fleet-kyc:', error);
      res.status(500).json({ error: 'Failed to load driver and vehicle KYC queue.' });
    }
  });

  app.patch('/api/admin/drivers/:id/kyc', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const driverId = Number(getParam(req.params.id));
      if (!Number.isInteger(driverId) || driverId <= 0) {
        return res.status(400).json({ error: 'Invalid driver ID.' });
      }

      const { status, notes } = req.body || {};
      if (typeof status !== 'string' || !ALLOWED_VERIFICATION_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Status must be Verified, Rejected, or Pending.' });
      }

      const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
      if (status === 'Rejected' && cleanNotes.length < 5) {
        return res.status(400).json({
          error: 'Please include a short rejection reason (at least 5 characters).',
        });
      }

      const reviewerLabel = dbUser.contactPerson
        ? `${dbUser.contactPerson} (${dbUser.email})`
        : dbUser.email;

      const updated = await reviewDriverKyc(driverId, reviewerLabel, {
        status: status as 'Verified' | 'Rejected' | 'Pending',
        notes: cleanNotes,
      });

      if (!updated) {
        return res.status(404).json({ error: 'Driver record not found.' });
      }

      res.json({ driver: updated });
    } catch (error) {
      console.error('Error in PATCH /api/admin/drivers/:id/kyc:', error);
      res.status(500).json({ error: 'Failed to update driver KYC status.' });
    }
  });

  app.patch('/api/admin/vehicles/:id/kyc', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const vehicleId = Number(getParam(req.params.id));
      if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
        return res.status(400).json({ error: 'Invalid vehicle ID.' });
      }

      const { status, notes } = req.body || {};
      if (typeof status !== 'string' || !ALLOWED_VERIFICATION_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Status must be Verified, Rejected, or Pending.' });
      }

      const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
      if (status === 'Rejected' && cleanNotes.length < 5) {
        return res.status(400).json({
          error: 'Please include a short rejection reason (at least 5 characters).',
        });
      }

      const reviewerLabel = dbUser.contactPerson
        ? `${dbUser.contactPerson} (${dbUser.email})`
        : dbUser.email;

      const updated = await reviewVehicleKyc(vehicleId, reviewerLabel, {
        status: status as 'Verified' | 'Rejected' | 'Pending',
        notes: cleanNotes,
      });

      if (!updated) {
        return res.status(404).json({ error: 'Vehicle record not found.' });
      }

      res.json({ vehicle: updated });
    } catch (error) {
      console.error('Error in PATCH /api/admin/vehicles/:id/kyc:', error);
      res.status(500).json({ error: 'Failed to update vehicle KYC status.' });
    }
  });

  app.post('/api/ai/estimate-rate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;

      const { pickupCity, deliveryCity, cargoCategory, cargoWeight, truckType } =
        req.body || {};

      if (
        typeof pickupCity !== 'string' ||
        !pickupCity.trim() ||
        typeof deliveryCity !== 'string' ||
        !deliveryCity.trim() ||
        pickupCity.trim().toLowerCase() === deliveryCity.trim().toLowerCase() ||
        typeof cargoCategory !== 'string' ||
        !cargoCategory.trim() ||
        typeof truckType !== 'string' ||
        !truckType.trim()
      ) {
        return res.status(400).json({
          error:
            'Select distinct pickup & delivery cities, cargo category, and truck type first.',
        });
      }

      const numericWeight = Number(cargoWeight);
      if (!Number.isFinite(numericWeight) || numericWeight <= 0 || numericWeight > 500) {
        return res.status(400).json({
          error: 'Enter a valid cargo weight between 0.5 and 500 metric tons.',
        });
      }

      const estimate = await estimatePakistanFreightRate({
        pickupCity: pickupCity.trim().slice(0, 80),
        deliveryCity: deliveryCity.trim().slice(0, 80),
        cargoCategory: cargoCategory.trim().slice(0, 120),
        cargoWeight: numericWeight,
        truckType: truckType.trim().slice(0, 120),
      });

      res.json({ estimate });
    } catch (error) {
      if (error instanceof AiConfigError) {
        return res.status(error.statusCode).json({
          error: error.message,
          code: 'AI_KEY_MISSING',
        });
      }
      if (error instanceof AiUpstreamError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Error in POST /api/ai/estimate-rate:', error);
      res.status(500).json({ error: 'Failed to estimate freight rate with AI.' });
    }
  });

  app.post('/api/admin/companies/:id/ai-verify', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const companyId = Number(getParam(req.params.id));
      if (!Number.isInteger(companyId) || companyId <= 0) {
        return res.status(400).json({ error: 'Invalid company ID.' });
      }

      const company = await getCompanyRecordForAdminAi(companyId);
      if (!company) {
        return res.status(404).json({ error: 'Company record not found.' });
      }

      const duplicateFlags = await findCompanyKycDuplicates(
        company.id,
        company.ntnNumber,
        company.registrationNumber
      );

      const analysis = await inspectCompanyKycWithAi({
        company,
        duplicateFlags,
      });

      res.json({ duplicateFlags, analysis });
    } catch (error) {
      if (error instanceof AiConfigError) {
        return res.status(error.statusCode).json({
          error: error.message,
          code: 'AI_KEY_MISSING',
        });
      }
      if (error instanceof AiUpstreamError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Error in POST /api/admin/companies/:id/ai-verify:', error);
      res.status(500).json({ error: 'Failed to analyze company verification documents.' });
    }
  });

  app.post('/api/admin/fleet-kyc/:kind/:id/ai-verify', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.isAdmin && !isAdminEmail(dbUser.email)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const kind = getParam(req.params.kind);
      if (kind !== 'driver' && kind !== 'vehicle') {
        return res.status(400).json({ error: 'KYC target kind must be driver or vehicle.' });
      }

      const recordId = Number(getParam(req.params.id));
      if (!Number.isInteger(recordId) || recordId <= 0) {
        return res.status(400).json({ error: `Invalid ${kind} ID.` });
      }

      if (kind === 'driver') {
        const driver = await getDriverRecordForAdminAi(recordId);
        if (!driver) {
          return res.status(404).json({ error: 'Driver record not found.' });
        }
        const duplicateFlags = await findDriverKycDuplicates(
          driver.id,
          driver.cnicNumber,
          driver.licenseNumber
        );
        const analysis = await inspectFleetKycWithAi({
          kind: 'driver',
          record: driver,
          duplicateFlags,
        });
        return res.json({ duplicateFlags, analysis });
      }

      const vehicle = await getVehicleRecordForAdminAi(recordId);
      if (!vehicle) {
        return res.status(404).json({ error: 'Vehicle record not found.' });
      }
      const duplicateFlags = await findVehicleKycDuplicates(
        vehicle.id,
        vehicle.registration,
        vehicle.routePermitNumber
      );
      const analysis = await inspectFleetKycWithAi({
        kind: 'vehicle',
        record: vehicle,
        duplicateFlags,
      });
      return res.json({ duplicateFlags, analysis });
    } catch (error) {
      if (error instanceof AiConfigError) {
        return res.status(error.statusCode).json({
          error: error.message,
          code: 'AI_KEY_MISSING',
        });
      }
      if (error instanceof AiUpstreamError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Error in POST /api/admin/fleet-kyc/:kind/:id/ai-verify:', error);
      res.status(500).json({ error: 'Failed to analyze fleet KYC documents.' });
    }
  });

  app.get('/api/loads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      let loads = await getOpenMarketplaceLoads();

      const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
      const truckType =
        typeof req.query.truckType === 'string' ? req.query.truckType.trim() : '';
      const cargoCategory =
        typeof req.query.cargoCategory === 'string' ? req.query.cargoCategory.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      if (city || truckType || cargoCategory || q) {
        loads = loads.filter((load) => {
          const matchCity =
            !city || load.pickupCity === city || load.deliveryCity === city;
          const matchTruck = !truckType || load.truckType === truckType;
          const matchCat = !cargoCategory || load.cargoCategory === cargoCategory;
          const matchQ =
            !q ||
            load.id.toLowerCase().includes(q) ||
            load.pickupCity.toLowerCase().includes(q) ||
            load.deliveryCity.toLowerCase().includes(q) ||
            load.cargoCategory.toLowerCase().includes(q) ||
            load.shipper.businessName.toLowerCase().includes(q);
          return matchCity && matchTruck && matchCat && matchQ;
        });
      }

      res.json({ loads });
    } catch (error) {
      console.error('Error in GET /api/loads:', error);
      res.status(500).json({ error: 'Failed to fetch marketplace loads.' });
    }
  });

  app.get('/api/shipper/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const data = await getShipperWorkspaceData(dbUser.id);
      res.json(data);
    } catch (error) {
      console.error('Error in GET /api/shipper/workspace:', error);
      res.status(500).json({ error: 'Failed to load shipper workspace.' });
    }
  });

  app.post('/api/shipper/loads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;

      const {
        pickupCity,
        deliveryCity,
        cargoCategory,
        cargoWeight,
        truckType,
        pickupDate,
        budgetPkr,
        instructions,
        cargoImageName,
      } = req.body || {};

      const weight = Number(cargoWeight);
      const budget = Number(budgetPkr);

      if (
        typeof pickupCity !== 'string' ||
        !pickupCity.trim() ||
        typeof deliveryCity !== 'string' ||
        !deliveryCity.trim() ||
        pickupCity === deliveryCity ||
        typeof cargoCategory !== 'string' ||
        !cargoCategory.trim() ||
        Number.isNaN(weight) ||
        weight < 0.5 ||
        typeof truckType !== 'string' ||
        !truckType.trim() ||
        typeof pickupDate !== 'string' ||
        !pickupDate.trim() ||
        Number.isNaN(budget) ||
        budget < 5000
      ) {
        return res.status(400).json({
          error:
            'Valid pickup/delivery cities, cargo details (min 0.5 tons), truck type, date, and budget (min PKR 5,000) are required.',
        });
      }

      const created = await createShipperLoad(
        dbUser.id,
        {
          businessName: dbUser.companyName || 'Commercial Shipper',
          contactPerson: dbUser.contactPerson || 'Dispatch Manager',
          phone: dbUser.phone || '0300-0000000',
          city: dbUser.city || pickupCity,
          businessAddress: dbUser.businessAddress || `${pickupCity} Industrial Area`,
        },
        {
          pickupCity: pickupCity.trim(),
          deliveryCity: deliveryCity.trim(),
          cargoCategory: cargoCategory.trim(),
          cargoWeight: weight,
          truckType: truckType.trim(),
          pickupDate: pickupDate.trim(),
          budgetPkr: budget,
          instructions: typeof instructions === 'string' ? instructions.trim() : '',
          cargoImageName: typeof cargoImageName === 'string' ? cargoImageName : null,
        }
      );

      res.status(201).json({ load: created });
    } catch (error) {
      console.error('Error in POST /api/shipper/loads:', error);
      res.status(500).json({ error: 'Failed to publish load.' });
    }
  });

  app.delete('/api/shipper/loads/:code', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const deleted = await deleteShipperLoad(dbUser.id, getParam(req.params.code));
      if (!deleted) {
        return res
          .status(404)
          .json({ error: 'Open load not found or cannot be deleted once dispatched.' });
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Error in DELETE /api/shipper/loads/:code:', error);
      res.status(500).json({ error: 'Failed to remove load.' });
    }
  });

  app.post('/api/shipper/bids/:code/accept', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const result = await acceptShipperBid(dbUser.id, getParam(req.params.code));
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ ok: true, loadCode: result.loadCode });
    } catch (error) {
      console.error('Error in POST /api/shipper/bids/:code/accept:', error);
      res.status(500).json({ error: 'Failed to accept carrier bid.' });
    }
  });

  app.post('/api/shipper/bids/:code/decline', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const updated = await declineShipperBid(dbUser.id, getParam(req.params.code));
      if (!updated) {
        return res.status(404).json({ error: 'Bid not found.' });
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Error in POST /api/shipper/bids/:code/decline:', error);
      res.status(500).json({ error: 'Failed to decline bid.' });
    }
  });

  app.post('/api/shipper/loads/:code/deliver', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'shipper') {
        return res.status(403).json({ error: 'Shipper account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const updated = await markLoadDeliveredByUser(
        dbUser.id,
        getParam(req.params.code),
        'shipper'
      );
      if (!updated) {
        return res.status(404).json({ error: 'Active shipment not found.' });
      }
      res.json({ ok: true, deliveredAt: updated.deliveredAt });
    } catch (error) {
      console.error('Error in POST /api/shipper/loads/:code/deliver:', error);
      res.status(500).json({ error: 'Failed to confirm delivery.' });
    }
  });

  app.get('/api/carrier/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const data = await getCarrierWorkspaceData(dbUser.id);
      res.json(data);
    } catch (error) {
      console.error('Error in GET /api/carrier/workspace:', error);
      res.status(500).json({ error: 'Failed to load carrier workspace.' });
    }
  });

  app.post('/api/carrier/bids', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const { loadId, offeredPricePkr, estimatedDeliveryTime, message } = req.body || {};
      const price = Number(offeredPricePkr);

      if (
        typeof loadId !== 'string' ||
        !loadId.trim() ||
        Number.isNaN(price) ||
        price < 5000 ||
        typeof estimatedDeliveryTime !== 'string' ||
        !estimatedDeliveryTime.trim() ||
        typeof message !== 'string' ||
        !message.trim()
      ) {
        return res.status(400).json({
          error:
            'Load reference, offered rate (min PKR 5,000), estimated transit time, and message are required.',
        });
      }

      const result = await submitCarrierBid(
        {
          id: dbUser.id,
          companyName: dbUser.companyName,
          city: dbUser.city,
          transportType: dbUser.transportType,
        },
        {
          loadId: loadId.trim(),
          offeredPricePkr: price,
          estimatedDeliveryTime,
          message,
        }
      );

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.status(201).json({ bid: result.bid });
    } catch (error) {
      console.error('Error in POST /api/carrier/bids:', error);
      res.status(500).json({ error: 'Failed to submit carrier bid.' });
    }
  });

  app.delete('/api/carrier/bids/:code', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const deleted = await withdrawCarrierBid(dbUser.id, getParam(req.params.code));
      if (!deleted) {
        return res.status(404).json({ error: 'Pending bid not found.' });
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Error in DELETE /api/carrier/bids/:code:', error);
      res.status(500).json({ error: 'Failed to withdraw bid.' });
    }
  });

  app.post('/api/carrier/bookings/:code/deliver', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const rawCode = getParam(req.params.code);
      const loadCode = rawCode.startsWith('BK-') ? rawCode.replace(/^BK-/, 'LD-') : rawCode;
      const updated = await markLoadDeliveredByUser(dbUser.id, loadCode, 'carrier');
      if (!updated) {
        return res.status(404).json({ error: 'Active booking not found.' });
      }
      res.json({ ok: true, deliveredAt: updated.deliveredAt });
    } catch (error) {
      console.error('Error in POST /api/carrier/bookings/:code/deliver:', error);
      res.status(500).json({ error: 'Failed to mark booking delivered.' });
    }
  });

  app.post('/api/carrier/vehicles', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const {
        registration,
        truckType,
        capacityTons,
        homeHub,
        routePermitNumber,
        fitnessExpiry,
        registrationDoc,
        fitnessDoc,
      } = req.body || {};
      const cap = Number(capacityTons);
      const cleanPermit = typeof routePermitNumber === 'string' ? routePermitNumber.trim() : '';

      if (
        typeof registration !== 'string' ||
        !registration.trim() ||
        typeof truckType !== 'string' ||
        !truckType.trim() ||
        Number.isNaN(cap) ||
        cap < 1 ||
        typeof homeHub !== 'string' ||
        !homeHub.trim() ||
        cleanPermit.length < 3 ||
        cleanPermit.length > 50 ||
        !isValidIsoDate(fitnessExpiry)
      ) {
        return res.status(400).json({
          error:
            'Registration plate, truck type, tonnage capacity, home hub, route permit number, and valid fitness expiry date are required.',
        });
      }

      const parsedRegDoc = parseUploadedDoc(registrationDoc, 'Vehicle Registration / Smart Card');
      if (!parsedRegDoc.ok) {
        return res.status(400).json({ error: parsedRegDoc.error });
      }
      const parsedFitnessDoc = parseUploadedDoc(fitnessDoc, 'Fitness & Route Permit Certificate');
      if (!parsedFitnessDoc.ok) {
        return res.status(400).json({ error: parsedFitnessDoc.error });
      }

      const vehicle = await createCarrierVehicle(dbUser.id, {
        registration,
        truckType,
        capacityTons: cap,
        homeHub,
        routePermitNumber: cleanPermit,
        fitnessExpiry: String(fitnessExpiry).trim(),
        registrationDoc: parsedRegDoc.doc,
        fitnessDoc: parsedFitnessDoc.doc,
      });
      res.status(201).json({ vehicle });
    } catch (error) {
      console.error('Error in POST /api/carrier/vehicles:', error);
      res.status(500).json({ error: 'Failed to register fleet vehicle.' });
    }
  });

  app.post('/api/carrier/vehicles/:code/kyc', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const { routePermitNumber, fitnessExpiry, registrationDoc, fitnessDoc } = req.body || {};
      const cleanPermit = typeof routePermitNumber === 'string' ? routePermitNumber.trim() : '';

      if (cleanPermit.length < 3 || cleanPermit.length > 50 || !isValidIsoDate(fitnessExpiry)) {
        return res.status(400).json({
          error: 'Route permit number (3–50 chars) and valid fitness expiry date are required.',
        });
      }

      let safeRegDoc: UploadedComplianceDoc | undefined;
      if (registrationDoc !== undefined && registrationDoc !== null) {
        const parsed = parseUploadedDoc(registrationDoc, 'Vehicle Registration / Smart Card');
        if (!parsed.ok) return res.status(400).json({ error: parsed.error });
        safeRegDoc = parsed.doc;
      }

      let safeFitnessDoc: UploadedComplianceDoc | undefined;
      if (fitnessDoc !== undefined && fitnessDoc !== null) {
        const parsed = parseUploadedDoc(fitnessDoc, 'Fitness & Route Permit Certificate');
        if (!parsed.ok) return res.status(400).json({ error: parsed.error });
        safeFitnessDoc = parsed.doc;
      }

      const result = await updateCarrierVehicleKyc(dbUser.id, getParam(req.params.code), {
        routePermitNumber: cleanPermit,
        fitnessExpiry: String(fitnessExpiry).trim(),
        registrationDoc: safeRegDoc,
        fitnessDoc: safeFitnessDoc,
      });

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ vehicle: result.vehicle });
    } catch (error) {
      console.error('Error in POST /api/carrier/vehicles/:code/kyc:', error);
      res.status(500).json({ error: 'Failed to update vehicle KYC documents.' });
    }
  });

  app.post('/api/carrier/drivers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const {
        name,
        phone,
        assignedVehicle,
        city,
        cnicNumber,
        licenseNumber,
        licenseExpiry,
        cnicDoc,
        licenseDoc,
      } = req.body || {};

      const normalizedCnic = normalizePakCnic(cnicNumber);
      const cleanLicense = typeof licenseNumber === 'string' ? licenseNumber.trim() : '';

      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof phone !== 'string' ||
        !phone.trim() ||
        typeof city !== 'string' ||
        !city.trim() ||
        !normalizedCnic ||
        cleanLicense.length < 4 ||
        cleanLicense.length > 40 ||
        !isValidIsoDate(licenseExpiry)
      ) {
        return res.status(400).json({
          error:
            'Driver name, phone, base city, valid 13-digit CNIC, HTV license number, and license expiry date are required.',
        });
      }

      const parsedCnicDoc = parseUploadedDoc(cnicDoc, 'Driver CNIC Copy');
      if (!parsedCnicDoc.ok) {
        return res.status(400).json({ error: parsedCnicDoc.error });
      }
      const parsedLicenseDoc = parseUploadedDoc(licenseDoc, 'HTV Driving License Copy');
      if (!parsedLicenseDoc.ok) {
        return res.status(400).json({ error: parsedLicenseDoc.error });
      }

      const driver = await createCarrierDriver(dbUser.id, {
        name,
        phone,
        assignedVehicle: typeof assignedVehicle === 'string' ? assignedVehicle : undefined,
        city,
        cnicNumber: normalizedCnic,
        licenseNumber: cleanLicense,
        licenseExpiry: String(licenseExpiry).trim(),
        cnicDoc: parsedCnicDoc.doc,
        licenseDoc: parsedLicenseDoc.doc,
      });
      res.status(201).json({ driver });
    } catch (error) {
      console.error('Error in POST /api/carrier/drivers:', error);
      res.status(500).json({ error: 'Failed to add driver.' });
    }
  });

  app.post('/api/carrier/drivers/:code/kyc', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!dbUser.onboarded || dbUser.accountType !== 'carrier') {
        return res.status(403).json({ error: 'Carrier account access required.' });
      }
      if (!requireVerifiedCompany(dbUser, res)) return;
      const { cnicNumber, licenseNumber, licenseExpiry, cnicDoc, licenseDoc } = req.body || {};
      const normalizedCnic = normalizePakCnic(cnicNumber);
      const cleanLicense = typeof licenseNumber === 'string' ? licenseNumber.trim() : '';

      if (
        !normalizedCnic ||
        cleanLicense.length < 4 ||
        cleanLicense.length > 40 ||
        !isValidIsoDate(licenseExpiry)
      ) {
        return res.status(400).json({
          error:
            'Valid 13-digit CNIC number, HTV license number (4–40 chars), and license expiry date are required.',
        });
      }

      let safeCnicDoc: UploadedComplianceDoc | undefined;
      if (cnicDoc !== undefined && cnicDoc !== null) {
        const parsed = parseUploadedDoc(cnicDoc, 'Driver CNIC Copy');
        if (!parsed.ok) return res.status(400).json({ error: parsed.error });
        safeCnicDoc = parsed.doc;
      }

      let safeLicenseDoc: UploadedComplianceDoc | undefined;
      if (licenseDoc !== undefined && licenseDoc !== null) {
        const parsed = parseUploadedDoc(licenseDoc, 'HTV Driving License Copy');
        if (!parsed.ok) return res.status(400).json({ error: parsed.error });
        safeLicenseDoc = parsed.doc;
      }

      const result = await updateCarrierDriverKyc(dbUser.id, getParam(req.params.code), {
        cnicNumber: normalizedCnic,
        licenseNumber: cleanLicense,
        licenseExpiry: String(licenseExpiry).trim(),
        cnicDoc: safeCnicDoc,
        licenseDoc: safeLicenseDoc,
      });

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ driver: result.driver });
    } catch (error) {
      console.error('Error in POST /api/carrier/drivers/:code/kyc:', error);
      res.status(500).json({ error: 'Failed to update driver KYC documents.' });
    }
  });

  app.get('/api/shipments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const list = await getTrackableShipmentsForUser(dbUser.id);
      res.json({ shipments: list });
    } catch (error) {
      console.error('Error in GET /api/shipments:', error);
      res.status(500).json({ error: 'Failed to load shipment tracking records.' });
    }
  });

  app.get('/api/shipments/:code', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const code = getParam(req.params.code);
      const shipment = await getShipmentByCodeOrLoad(code);
      if (!shipment) {
        return res.status(404).json({ error: 'Shipment not found.' });
      }

      const isSeededReference =
        shipment.loadRef === 'LD-9405' || shipment.loadRef === 'LD-9390';
      const isOpen = shipment.status === 'Open for Bids';
      const isOwner =
        shipment.ownerShipperId === dbUser.id || shipment.ownerCarrierId === dbUser.id;

      if (!isOwner && !isSeededReference && !isOpen) {
        return res.status(403).json({ error: 'You do not have access to this shipment.' });
      }

      res.json({ shipment });
    } catch (error) {
      console.error('Error in GET /api/shipments/:code:', error);
      res.status(500).json({ error: 'Failed to load shipment details.' });
    }
  });

  app.post('/api/shipments/:code/advance', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const result = await advanceShipmentMilestone(
        dbUser.id,
        getParam(req.params.code),
        Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email))
      );
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ shipment: result.shipment });
    } catch (error) {
      console.error('Error in POST /api/shipments/:code/advance:', error);
      res.status(500).json({ error: 'Failed to update shipment milestone.' });
    }
  });

  app.post('/api/shipments/:code/gps', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;

      const {
        lat,
        lng,
        speedKmh,
        headingDeg,
        checkpoint,
        source,
        remainingDistanceKm,
        routeDistanceKm,
        routeDurationMin,
      } = req.body || {};

      const parsedLat = Number(lat);
      const parsedLng = Number(lng);
      if (
        Number.isNaN(parsedLat) ||
        Number.isNaN(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        return res.status(400).json({
          error: 'Valid GPS latitude and longitude coordinates are required.',
        });
      }

      const result = await updateShipmentGpsTelemetry(
        { id: dbUser.id, isAdmin: Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email)) },
        getParam(req.params.code),
        {
          lat: parsedLat,
          lng: parsedLng,
          speedKmh: speedKmh !== undefined && !Number.isNaN(Number(speedKmh)) ? Number(speedKmh) : undefined,
          headingDeg:
            headingDeg !== undefined && !Number.isNaN(Number(headingDeg))
              ? Number(headingDeg)
              : undefined,
          checkpoint: typeof checkpoint === 'string' ? checkpoint.slice(0, 140) : undefined,
          source: typeof source === 'string' ? source.slice(0, 60) : undefined,
          remainingDistanceKm:
            remainingDistanceKm !== undefined && !Number.isNaN(Number(remainingDistanceKm))
              ? Number(remainingDistanceKm)
              : undefined,
          routeDistanceKm:
            routeDistanceKm !== undefined && !Number.isNaN(Number(routeDistanceKm))
              ? Number(routeDistanceKm)
              : undefined,
          routeDurationMin:
            routeDurationMin !== undefined && !Number.isNaN(Number(routeDurationMin))
              ? Number(routeDurationMin)
              : undefined,
        }
      );

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ shipment: result.shipment });
    } catch (error) {
      console.error('Error in POST /api/shipments/:code/gps:', error);
      res.status(500).json({ error: 'Failed to update live GPS telemetry.' });
    }
  });

  app.patch('/api/shipments/:code/route-telemetry', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;

      const {
        originLat,
        originLng,
        destLat,
        destLng,
        routeDistanceKm,
        routeDurationMin,
      } = req.body || {};

      const distKm = Number(routeDistanceKm);
      const durMin = Number(routeDurationMin);
      if (Number.isNaN(distKm) || distKm <= 0 || Number.isNaN(durMin) || durMin <= 0) {
        return res.status(400).json({
          error: 'Valid route distance (km) and duration (minutes) are required.',
        });
      }

      const result = await syncShipmentRouteMetrics(
        { id: dbUser.id, isAdmin: Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email)) },
        getParam(req.params.code),
        {
          originLat:
            originLat !== undefined && !Number.isNaN(Number(originLat))
              ? Number(originLat)
              : undefined,
          originLng:
            originLng !== undefined && !Number.isNaN(Number(originLng))
              ? Number(originLng)
              : undefined,
          destLat:
            destLat !== undefined && !Number.isNaN(Number(destLat)) ? Number(destLat) : undefined,
          destLng:
            destLng !== undefined && !Number.isNaN(Number(destLng)) ? Number(destLng) : undefined,
          routeDistanceKm: distKm,
          routeDurationMin: durMin,
        }
      );

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ shipment: result.shipment });
    } catch (error) {
      console.error('Error in PATCH /api/shipments/:code/route-telemetry:', error);
      res.status(500).json({ error: 'Failed to sync route metrics.' });
    }
  });

  app.post('/api/shipments/:code/disruptions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;

      const {
        category,
        severity,
        title,
        description,
        locationLabel,
        lat,
        lng,
        deviceSpeedKmh,
        delayMinutes,
        proofPhoto,
      } = req.body || {};

      const cleanTitle = typeof title === 'string' ? title.trim() : '';
      const cleanDesc = typeof description === 'string' ? description.trim() : '';
      const cleanLoc = typeof locationLabel === 'string' ? locationLabel.trim() : '';
      const parsedDelay = Number(delayMinutes ?? 0);

      if (
        typeof category !== 'string' ||
        !ALLOWED_DISRUPTION_CATEGORIES.has(category) ||
        typeof severity !== 'string' ||
        !ALLOWED_DISRUPTION_SEVERITIES.has(severity) ||
        cleanTitle.length < 4 ||
        cleanTitle.length > 120 ||
        cleanDesc.length < 8 ||
        cleanDesc.length > 500 ||
        cleanLoc.length < 3 ||
        cleanLoc.length > 140 ||
        Number.isNaN(parsedDelay) ||
        parsedDelay < 0 ||
        parsedDelay > 1440
      ) {
        return res.status(400).json({
          error:
            'Valid disruption category, severity, title (4–120 chars), checkpoint location, description (min 8 chars), and delay minutes (0–1440) are required.',
        });
      }

      let safeProofPhoto: {
        name: string;
        sizeKb: number;
        mimeType: string;
        dataUrl: string;
        captureMode: string;
        capturedAt: string;
      } | null = null;

      if (proofPhoto !== undefined && proofPhoto !== null) {
        const parsedImg = parseUploadedDoc(proofPhoto, 'Disruption proof photo');
        if (!parsedImg.ok) {
          return res.status(400).json({ error: parsedImg.error });
        }
        if (!parsedImg.doc.mimeType.startsWith('image/')) {
          return res.status(400).json({
            error: 'Disruption proof must be a live camera image (JPG, PNG, or WebP).',
          });
        }
        const rawMode =
          typeof (proofPhoto as Record<string, unknown>).captureMode === 'string'
            ? String((proofPhoto as Record<string, unknown>).captureMode)
            : 'file_camera';
        const rawCapturedAt =
          typeof (proofPhoto as Record<string, unknown>).capturedAt === 'string'
            ? String((proofPhoto as Record<string, unknown>).capturedAt).slice(0, 60)
            : '';

        safeProofPhoto = {
          name: parsedImg.doc.name,
          sizeKb: parsedImg.doc.sizeKb,
          mimeType: parsedImg.doc.mimeType,
          dataUrl: parsedImg.doc.dataUrl || '',
          captureMode: rawMode === 'live_camera' ? 'live_camera' : 'file_camera',
          capturedAt: rawCapturedAt,
        };
      }

      const result = await createShipmentDisruption(
        {
          id: dbUser.id,
          isAdmin: Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email)),
          accountType: dbUser.accountType,
          contactPerson: dbUser.contactPerson,
          companyName: dbUser.companyName,
        },
        getParam(req.params.code),
        {
          category,
          severity,
          title: cleanTitle,
          description: cleanDesc,
          locationLabel: cleanLoc,
          lat: lat !== undefined && lat !== null && !Number.isNaN(Number(lat)) ? Number(lat) : null,
          lng: lng !== undefined && lng !== null && !Number.isNaN(Number(lng)) ? Number(lng) : null,
          deviceSpeedKmh:
            deviceSpeedKmh !== undefined &&
            deviceSpeedKmh !== null &&
            !Number.isNaN(Number(deviceSpeedKmh))
              ? Number(deviceSpeedKmh)
              : null,
          delayMinutes: parsedDelay,
          proofPhoto: safeProofPhoto,
        }
      );

      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.status(201).json({ shipment: result.shipment, alertCode: result.alertCode });
    } catch (error) {
      console.error('Error in POST /api/shipments/:code/disruptions:', error);
      res.status(500).json({ error: 'Failed to create route disruption alert.' });
    }
  });

  app.post(
    '/api/shipments/:code/disruptions/:alertCode/ai-verify',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const dbUser = await resolveCurrentUser(req);
        if (!requireVerifiedCompany(dbUser, res)) return;

        const result = await runAiDisruptionAudit(
          {
            id: dbUser.id,
            isAdmin: Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email)),
          },
          getParam(req.params.code),
          getParam(req.params.alertCode)
        );

        if (!result.ok) {
          return res.status(result.status).json({ error: result.error });
        }
        res.json({ shipment: result.shipment, audit: result.audit });
      } catch (error) {
        if (error instanceof AiConfigError) {
          return res.status(error.statusCode).json({
            error: error.message,
            code: 'AI_KEY_MISSING',
          });
        }
        if (error instanceof AiUpstreamError) {
          return res.status(error.statusCode).json({ error: error.message });
        }
        console.error(
          'Error in POST /api/shipments/:code/disruptions/:alertCode/ai-verify:',
          error
        );
        res.status(500).json({ error: 'Failed to audit disruption proof with AI.' });
      }
    }
  );

  app.patch(
    '/api/shipments/:code/disruptions/:alertCode/resolve',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const dbUser = await resolveCurrentUser(req);
        if (!requireVerifiedCompany(dbUser, res)) return;

        const result = await resolveShipmentDisruption(
          {
            id: dbUser.id,
            isAdmin: Boolean(dbUser.isAdmin || isAdminEmail(dbUser.email)),
            companyName: dbUser.companyName,
            contactPerson: dbUser.contactPerson,
          },
          getParam(req.params.code),
          getParam(req.params.alertCode)
        );

        if (!result.ok) {
          return res.status(result.status).json({ error: result.error });
        }
        res.json({ shipment: result.shipment });
      } catch (error) {
        console.error('Error in PATCH /api/shipments/:code/disruptions/:alertCode/resolve:', error);
        res.status(500).json({ error: 'Failed to resolve disruption alert.' });
      }
    }
  );

  app.get('/api/complaints', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const list = await getUserComplaintsFromDb(dbUser.id);
      res.json({ complaints: list });
    } catch (error) {
      console.error('Error in GET /api/complaints:', error);
      res.status(500).json({ error: 'Failed to fetch support tickets.' });
    }
  });

  app.post('/api/complaints', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      if (!dbUser.onboarded || !dbUser.accountType) {
        return res.status(403).json({ error: 'Complete onboarding before submitting tickets.' });
      }

      const {
        category,
        subject,
        description,
        relatedShipmentId,
        priority,
        attachment,
      } = req.body || {};

      if (
        typeof category !== 'string' ||
        !category.trim() ||
        typeof subject !== 'string' ||
        subject.trim().length < 5 ||
        subject.trim().length > 120 ||
        typeof description !== 'string' ||
        description.trim().length < 15 ||
        typeof priority !== 'string' ||
        !ALLOWED_COMPLAINT_PRIORITIES.has(priority)
      ) {
        return res.status(400).json({
          error:
            'Category, priority, subject (5–120 chars), and description (min 15 chars) are required.',
        });
      }

      const cleanShipment =
        typeof relatedShipmentId === 'string' ? relatedShipmentId.trim() : '';
      if (cleanShipment && !/^[A-Za-z0-9-]+$/.test(cleanShipment)) {
        return res.status(400).json({
          error: 'Related shipment ID may only contain letters, numbers, and hyphens.',
        });
      }

      let safeAttachment: {
        name: string;
        sizeKb: number;
        mimeType: string;
        dataUrl: string | null;
      } | null = null;
      if (attachment !== undefined && attachment !== null) {
        if (typeof attachment !== 'object' || typeof attachment.name !== 'string') {
          return res.status(400).json({ error: 'Invalid complaint attachment metadata.' });
        }
        const rawMime =
          typeof attachment.mimeType === 'string'
            ? attachment.mimeType.trim().toLowerCase()
            : '';
        if (!SAFE_COMPLAINT_ATTACHMENT_MIME_TYPES.has(rawMime)) {
          return res.status(400).json({
            error: 'Unsupported attachment format. Upload PNG, JPG, WebP, PDF, TXT, or Word files.',
          });
        }
        const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
        const rawUrl = typeof attachment.dataUrl === 'string' ? attachment.dataUrl : '';
        const expectedPrefix = `data:${normalizedMime};base64,`;
        const altJpgPrefix = rawMime === 'image/jpg' ? 'data:image/jpg;base64,' : '';
        const hasValidPrefix =
          rawUrl.startsWith(expectedPrefix) ||
          (Boolean(altJpgPrefix) && rawUrl.startsWith(altJpgPrefix));
        const base64Body = hasValidPrefix ? rawUrl.slice(rawUrl.indexOf(',') + 1) : '';
        if (
          !rawUrl ||
          rawUrl.length > 2_300_000 ||
          !hasValidPrefix ||
          !/^[A-Za-z0-9+/=]+$/.test(base64Body)
        ) {
          return res.status(400).json({
            error: 'Complaint attachment must be a valid base64 PNG, JPG, WebP, PDF, TXT, or Word file under 1.5 MB.',
          });
        }
        safeAttachment = {
          name: attachment.name.slice(0, 180),
          sizeKb: Number(attachment.sizeKb) || 1,
          mimeType: normalizedMime,
          dataUrl: rawUrl,
        };
      }

      const complaint = await createComplaintInDb(
        {
          id: dbUser.id,
          accountType: dbUser.accountType,
          contactPerson: dbUser.contactPerson,
          companyName: dbUser.companyName,
        },
        {
          category: category.trim(),
          subject,
          description,
          relatedShipmentId: cleanShipment,
          priority,
          attachment: safeAttachment,
        }
      );

      res.status(201).json({ complaint });
    } catch (error) {
      console.error('Error in POST /api/complaints:', error);
      res.status(500).json({ error: 'Failed to submit complaint.' });
    }
  });

  app.post('/api/complaints/:code/reply', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const { message } = req.body || {};
      if (typeof message !== 'string' || message.trim().length < 5) {
        return res.status(400).json({ error: 'Reply must be at least 5 characters.' });
      }

      const updated = await addComplaintReplyInDb(
        dbUser.id,
        dbUser.contactPerson || dbUser.companyName || 'Account Holder',
        getParam(req.params.code),
        message
      );
      if (!updated) {
        return res.status(404).json({ error: 'Support ticket not found.' });
      }
      res.json({ complaint: updated });
    } catch (error) {
      console.error('Error in POST /api/complaints/:code/reply:', error);
      res.status(500).json({ error: 'Failed to post complaint reply.' });
    }
  });

  app.patch('/api/complaints/:code/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveCurrentUser(req);
      if (!requireVerifiedCompany(dbUser, res)) return;
      const { status, note } = req.body || {};
      if (typeof status !== 'string' || !ALLOWED_USER_COMPLAINT_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid complaint status transition.' });
      }

      const updated = await updateComplaintStatusInDb(
        dbUser.id,
        getParam(req.params.code),
        status,
        typeof note === 'string' ? note.trim() : undefined
      );
      if (!updated) {
        return res.status(404).json({ error: 'Support ticket not found.' });
      }
      res.json({ complaint: updated });
    } catch (error) {
      console.error('Error in PATCH /api/complaints/:code/status:', error);
      res.status(500).json({ error: 'Failed to update complaint status.' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    }).catch((error) => {
      console.error('Fatal Vite middleware startup error:', error);
      process.exit(1);
    });

    app.use(async (req, res, next) => {
      const vite = await vitePromise;
      return vite.middlewares(req, res, next);
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const portArgIdx = process.argv.indexOf('--port');
  const cliPort =
    portArgIdx !== -1 && process.argv[portArgIdx + 1]
      ? Number(process.argv[portArgIdx + 1])
      : 0;
  const envPort = Number(process.env.PORT || 0);
  const nginxPort = Number(process.env.NGINX_PORT || 0);
  const defaultPort = Number(process.env.DEFAULT_APP_PORT || 3000);
  const port =
    Number.isInteger(cliPort) && cliPort > 0
      ? cliPort
      : envPort > 0 && (process.env.NODE_ENV === 'production' || envPort !== nginxPort)
      ? envPort
      : defaultPort;

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Pak Dispatched server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Fatal server startup error:', error);
  process.exit(1);
});
