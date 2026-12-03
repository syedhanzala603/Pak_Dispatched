import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../lib/local-auth.ts';
import { db } from './index.ts';
import { users, type VerificationDocument } from './schema.ts';

export type DbUser = typeof users.$inferSelect;

const INITIAL_ADMIN_EMAIL = 'innovatecode121@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === INITIAL_ADMIN_EMAIL) return true;
  const configured = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return configured.includes(normalized);
}

export function formatVerificationTimestamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} · ${hh}:${min} PKT`;
}

export function normalizeTransportTypeList(value: unknown): string {
  const rawItems = Array.isArray(value)
    ? value.map((item) => String(item || '').trim())
    : typeof value === 'string'
    ? value.split(',').map((item) => item.trim())
    : [];

  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of rawItems) {
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(item);
  }
  return clean.join(', ');
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const cleanEmail = (email || 'user@pakdispatched.pk').trim().toLowerCase();
    const adminMatch = isAdminEmail(cleanEmail);

    const byUid = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (byUid[0]) {
      const existing = byUid[0];
      if (existing.email !== cleanEmail || (adminMatch && !existing.isAdmin)) {
        const [updated] = await db
          .update(users)
          .set({
            email: cleanEmail,
            ...(adminMatch ? { isAdmin: true } : {}),
          })
          .where(eq(users.id, existing.id))
          .returning();
        return updated ?? existing;
      }
      return existing;
    }

    const byEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (byEmail[0]) {
      const existing = byEmail[0];
      if (adminMatch && !existing.isAdmin) {
        const [updated] = await db
          .update(users)
          .set({ isAdmin: true })
          .where(eq(users.id, existing.id))
          .returning();
        return updated ?? existing;
      }
      return existing;
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        authProvider: 'google',
        contactPerson: displayName || '',
        isAdmin: adminMatch,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: adminMatch
          ? {
              email: cleanEmail,
              isAdmin: true,
            }
          : {
              email: cleanEmail,
            },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in getUserByUid:', error);
    throw new Error('Failed to load user profile.', { cause: error });
  }
}

export async function registerLocalUser(
  email: string,
  password: string,
  contactPerson?: string
) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    const existing = existingRows[0];
    if (existing) {
      if (existing.passwordHash || existing.authProvider === 'local') {
        return { status: 'exists_local' as const };
      }
      return { status: 'exists_google' as const };
    }

    const uid = `local:${crypto.randomUUID()}`;
    const adminMatch = isAdminEmail(cleanEmail);
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        authProvider: 'local',
        passwordHash: hashPassword(password),
        contactPerson: (contactPerson || '').trim(),
        isAdmin: adminMatch,
      })
      .returning();

    return { status: 'created' as const, user: created };
  } catch (error) {
    console.error('Database error in registerLocalUser:', error);
    throw new Error('Failed to create user account.', { cause: error });
  }
}

export async function authenticateLocalUser(email: string, password: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    const found = rows[0];
    if (!found) {
      return { status: 'invalid' as const };
    }
    if (!found.passwordHash) {
      return { status: 'google_only' as const };
    }
    if (!verifyPassword(password, found.passwordHash)) {
      return { status: 'invalid' as const };
    }

    if (isAdminEmail(found.email) && !found.isAdmin) {
      const [upgraded] = await db
        .update(users)
        .set({ isAdmin: true })
        .where(eq(users.id, found.id))
        .returning();
      return { status: 'ok' as const, user: upgraded ?? found };
    }

    return { status: 'ok' as const, user: found };
  } catch (error) {
    console.error('Database error in authenticateLocalUser:', error);
    throw new Error('Failed to sign in with email and password.', { cause: error });
  }
}

export async function setUserLocalPassword(
  userId: number,
  currentPassword: string | undefined,
  newPassword: string
) {
  try {
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const found = rows[0];
    if (!found) {
      return { ok: false as const, status: 404, error: 'Account not found.' };
    }

    if (found.passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, found.passwordHash)) {
        return {
          ok: false as const,
          status: 400,
          error: 'Current password is incorrect.',
        };
      }
    }

    const [updated] = await db
      .update(users)
      .set({
        passwordHash: hashPassword(newPassword),
      })
      .where(eq(users.id, found.id))
      .returning();

    return { ok: true as const, user: updated ?? found };
  } catch (error) {
    console.error('Database error in setUserLocalPassword:', error);
    throw new Error('Failed to update account password.', { cause: error });
  }
}

export async function updateUserOnboarding(
  uid: string,
  payload: {
    accountType: 'shipper' | 'carrier';
    companyName: string;
    contactPerson: string;
    phone: string;
    city: string;
    businessAddress: string;
    transportType?: string;
    vehicleCount?: number;
    ntnNumber: string;
    registrationNumber: string;
    verificationDoc: VerificationDocument | null;
  }
) {
  try {
    const cleanNtn = payload.ntnNumber.trim().toUpperCase();
    const cleanReg = payload.registrationNumber.trim().toUpperCase();

    const result = await db
      .update(users)
      .set({
        accountType: payload.accountType,
        onboarded: true,
        companyName: payload.companyName.trim(),
        contactPerson: payload.contactPerson.trim(),
        phone: payload.phone.trim(),
        city: payload.city.trim(),
        businessAddress: payload.businessAddress.trim(),
        transportType:
          payload.accountType === 'carrier'
            ? normalizeTransportTypeList(payload.transportType)
            : '',
        vehicleCount:
          payload.accountType === 'carrier' ? Number(payload.vehicleCount || 1) : 0,
        ntnNumber: cleanNtn,
        registrationNumber: cleanReg,
        verificationDoc: payload.verificationDoc ?? null,
        verificationStatus: 'Pending',
        verificationSubmittedAt: formatVerificationTimestamp(),
        verificationReviewedAt: '',
        verificationReviewedBy: '',
        verificationNotes: '',
      })
      .where(eq(users.uid, uid))
      .returning();

    return result[0] ?? null;
  } catch (error) {
    console.error('Database error in updateUserOnboarding:', error);
    throw new Error('Failed to save account onboarding details.', { cause: error });
  }
}

export async function updateUserProfileRecord(
  userId: number,
  payload: {
    companyName?: string;
    contactPerson?: string;
    email?: string;
    phone?: string;
    city?: string;
    businessAddress?: string;
    transportType?: string;
    vehicleCount?: number;
    preferences?: Record<string, boolean>;
  }
) {
  try {
    const updateSet: Partial<typeof users.$inferInsert> = {};
    if (payload.companyName !== undefined) updateSet.companyName = payload.companyName.trim();
    if (payload.contactPerson !== undefined) {
      updateSet.contactPerson = payload.contactPerson.trim();
    }
    if (payload.email !== undefined) updateSet.email = payload.email.trim().toLowerCase();
    if (payload.phone !== undefined) updateSet.phone = payload.phone.trim();
    if (payload.city !== undefined) updateSet.city = payload.city.trim();
    if (payload.businessAddress !== undefined) {
      updateSet.businessAddress = payload.businessAddress.trim();
    }
    if (payload.transportType !== undefined) {
      updateSet.transportType = normalizeTransportTypeList(payload.transportType);
    }
    if (payload.vehicleCount !== undefined) {
      updateSet.vehicleCount = Number(payload.vehicleCount) || 0;
    }
    if (payload.preferences !== undefined) {
      updateSet.preferences = payload.preferences;
    }

    const rows = await db
      .update(users)
      .set(updateSet)
      .where(eq(users.id, userId))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in updateUserProfileRecord:', error);
    throw new Error('Failed to update user profile.', { cause: error });
  }
}

export async function submitCompanyVerification(
  userId: number,
  payload: {
    ntnNumber: string;
    registrationNumber: string;
    verificationDoc?: VerificationDocument | null;
  }
) {
  try {
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) return null;

    const nextDoc =
      payload.verificationDoc !== undefined
        ? payload.verificationDoc
        : existing.verificationDoc ?? null;

    const [updated] = await db
      .update(users)
      .set({
        ntnNumber: payload.ntnNumber.trim().toUpperCase(),
        registrationNumber: payload.registrationNumber.trim().toUpperCase(),
        verificationDoc: nextDoc,
        verificationStatus: 'Pending',
        verificationSubmittedAt: formatVerificationTimestamp(),
        verificationNotes: '',
      })
      .where(eq(users.id, userId))
      .returning();

    return updated ?? null;
  } catch (error) {
    console.error('Database error in submitCompanyVerification:', error);
    throw new Error('Failed to submit company verification details.', { cause: error });
  }
}

function formatCompanyAdminRecord(u: DbUser) {
  return {
    id: u.id,
    code: `ORG-${String(u.id).padStart(4, '0')}`,
    email: u.email,
    accountType: u.accountType || 'shipper',
    companyName: u.companyName || 'Unnamed Organization',
    contactPerson: u.contactPerson || 'Authorized Representative',
    phone: u.phone,
    city: u.city,
    businessAddress: u.businessAddress,
    transportType: u.transportType,
    vehicleCount: u.vehicleCount,
    verificationStatus: u.verificationStatus || 'Unverified',
    ntnNumber: u.ntnNumber || '',
    registrationNumber: u.registrationNumber || '',
    verificationDoc: u.verificationDoc || null,
    verificationSubmittedAt: u.verificationSubmittedAt || '',
    verificationReviewedAt: u.verificationReviewedAt || '',
    verificationReviewedBy: u.verificationReviewedBy || '',
    verificationNotes: u.verificationNotes || '',
    createdAt: u.createdAt ? u.createdAt.toISOString().slice(0, 10) : '',
  };
}

const VERIFICATION_SORT_PRIORITY: Record<string, number> = {
  Pending: 0,
  Rejected: 1,
  Unverified: 2,
  Verified: 3,
};

export async function getAllCompaniesForAdmin() {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.onboarded, true))
      .orderBy(desc(users.id));

    const companies = rows.map(formatCompanyAdminRecord).sort((a, b) => {
      const rankA = VERIFICATION_SORT_PRIORITY[a.verificationStatus] ?? 4;
      const rankB = VERIFICATION_SORT_PRIORITY[b.verificationStatus] ?? 4;
      if (rankA !== rankB) return rankA - rankB;
      return b.id - a.id;
    });

    const summary = {
      total: companies.length,
      pending: companies.filter((c) => c.verificationStatus === 'Pending').length,
      verified: companies.filter((c) => c.verificationStatus === 'Verified').length,
      rejected: companies.filter((c) => c.verificationStatus === 'Rejected').length,
      unverified: companies.filter((c) => c.verificationStatus === 'Unverified').length,
    };

    return { companies, summary };
  } catch (error) {
    console.error('Database error in getAllCompaniesForAdmin:', error);
    throw new Error('Failed to fetch company verification records.', { cause: error });
  }
}

export async function reviewCompanyVerification(
  companyUserId: number,
  reviewerLabel: string,
  payload: {
    status: 'Verified' | 'Rejected' | 'Pending';
    notes?: string;
  }
) {
  try {
    const [updated] = await db
      .update(users)
      .set({
        verificationStatus: payload.status,
        verificationNotes: (payload.notes || '').trim(),
        verificationReviewedAt: formatVerificationTimestamp(),
        verificationReviewedBy: reviewerLabel,
      })
      .where(and(eq(users.id, companyUserId), eq(users.onboarded, true)))
      .returning();

    if (!updated) return null;

    return formatCompanyAdminRecord(updated);
  } catch (error) {
    console.error('Database error in reviewCompanyVerification:', error);
    throw new Error('Failed to update company verification status.', { cause: error });
  }
}
