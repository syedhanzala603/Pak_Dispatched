import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../lib/local-auth.ts';
import { db } from './index.ts';
import {
  bids,
  complaints,
  drivers,
  loads,
  shipments,
  users,
  vehicles,
  type VerificationDocument,
} from './schema.ts';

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

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const cleanEmail = (email || 'user@pakdispatched.pk').trim().toLowerCase();
    const adminMatch = isAdminEmail(cleanEmail);

    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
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
          payload.accountType === 'carrier' ? (payload.transportType || '').trim() : '',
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
      updateSet.transportType = payload.transportType.trim();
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

    if (payload.status === 'Verified') {
      await seedStarterWorkspaceForUser(updated);
    }

    return formatCompanyAdminRecord(updated);
  } catch (error) {
    console.error('Database error in reviewCompanyVerification:', error);
    throw new Error('Failed to update company verification status.', { cause: error });
  }
}

async function seedStarterWorkspaceForUser(user: DbUser) {
  const prefix = `U${user.id}`;
  const nowLabel = '2026-12-01 · 09:00 PKT';

  if (user.accountType === 'shipper') {
    const existingLoads = await db
      .select({ id: loads.id })
      .from(loads)
      .where(eq(loads.shipperUserId, user.id))
      .limit(1);

    if (existingLoads.length === 0) {
      const openCode = `LD-${prefix}01`;
      const transitCode = `LD-${prefix}02`;
      const deliveredCode = `LD-${prefix}03`;

      const insertedLoads = await db
        .insert(loads)
        .values([
          {
            code: openCode,
            shipperUserId: user.id,
            shipperBusinessName: user.companyName || 'Commercial Shipper',
            shipperContactPerson: user.contactPerson || 'Dispatch Manager',
            shipperPhone: user.phone || '0300-8421905',
            shipperCity: user.city || 'Karachi',
            pickupCity: user.city || 'Karachi',
            pickupAddress: user.businessAddress || 'SITE Industrial Area',
            deliveryCity: user.city === 'Lahore' ? 'Karachi' : 'Lahore',
            deliveryAddress: 'Sundar Industrial Estate, Gate 2',
            highway: 'M-5 / M-3 Motorway · 1,210 km',
            cargoCategory: 'Textiles & Garments',
            cargoWeight: 22,
            truckType: '40ft High-Cube Trailer (Up to 32 Tons)',
            pickupDate: '2026-12-03',
            budgetPkr: 192000,
            instructions: 'Sealed container loading at main dispatch bay.',
            status: 'Open for Bids',
          },
          {
            code: transitCode,
            shipperUserId: user.id,
            shipperBusinessName: user.companyName || 'Commercial Shipper',
            shipperContactPerson: user.contactPerson || 'Dispatch Manager',
            shipperPhone: user.phone || '0300-8421905',
            shipperCity: user.city || 'Lahore',
            pickupCity: 'Lahore',
            pickupAddress: 'Kot Lakhpat Industrial Area, Lahore',
            deliveryCity: 'Islamabad',
            deliveryAddress: 'I-10/3 Industrial Sector Dry Port, Islamabad',
            highway: 'M-2 Motorway · 375 km',
            cargoCategory: 'FMCG & Packaged Foods',
            cargoWeight: 10,
            truckType: '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)',
            pickupDate: '2026-12-01',
            budgetPkr: 72000,
            instructions: 'Palletized cartons with tarpaulin cover.',
            status: 'In Transit',
            assignedCarrierName: 'Al-Madina Freight Carriers',
            driverName: 'Tariq Mahmood',
            driverPhone: '0321-4491023',
            vehiclePlate: 'LHR-6021',
            currentCheckpoint: 'Kallar Kahar M-2 Interchange',
            progressPercent: 68,
          },
          {
            code: deliveredCode,
            shipperUserId: user.id,
            shipperBusinessName: user.companyName || 'Commercial Shipper',
            shipperContactPerson: user.contactPerson || 'Dispatch Manager',
            shipperPhone: user.phone || '0300-8421905',
            shipperCity: 'Hyderabad',
            pickupCity: 'Hyderabad',
            pickupAddress: 'SITE Phase II, Hyderabad',
            deliveryCity: 'Karachi',
            deliveryAddress: 'Korangi Industrial Area Sector 15, Karachi',
            highway: 'M-9 Motorway · 160 km',
            cargoCategory: 'Construction & Steel',
            cargoWeight: 12,
            truckType: 'Flatbed Heavy Haul (Steel / Machinery)',
            pickupDate: '2026-11-26',
            budgetPkr: 54000,
            instructions: 'Steel coils lashed with chain binders.',
            status: 'Delivered',
            assignedCarrierName: 'Sindh Heavy Haulage',
            driverName: 'Asif Ali Baloch',
            driverPhone: '0334-8821940',
            vehiclePlate: 'HYD-2214',
            currentCheckpoint: 'Delivered · Korangi Gate 1',
            progressPercent: 100,
            deliveredAt: 'Nov 27, 2026 · 16:40 PKT',
          },
        ])
        .onConflictDoNothing()
        .returning();

      const openRow = insertedLoads.find((l) => l.code === openCode);
      const transitRow = insertedLoads.find((l) => l.code === transitCode);
      const deliveredRow = insertedLoads.find((l) => l.code === deliveredCode);

      if (openRow) {
        await db
          .insert(bids)
          .values([
            {
              code: `BID-${prefix}01`,
              loadId: openRow.id,
              carrierName: 'Al-Madina Freight Carriers',
              carrierCity: 'Karachi',
              vehicleLabel: '40ft High-Cube Trailer · KHI-8841',
              bidAmountPkr: 186000,
              transitEstimate: '19 hrs',
              message: '40ft High-Cube ready near industrial gate with GPS seal.',
              rating: '4.9',
              status: 'Pending',
            },
            {
              code: `BID-${prefix}02`,
              loadId: openRow.id,
              carrierName: 'Indus Highway Transport',
              carrierCity: 'Multan',
              vehicleLabel: '40ft Container Trailer · MNZ-4120',
              bidAmountPkr: 191000,
              transitEstimate: '20 hrs',
              message: 'Direct motorway express unit available tomorrow morning.',
              rating: '4.7',
              status: 'Pending',
            },
          ])
          .onConflictDoNothing();
      }

      if (transitRow) {
        await db
          .insert(shipments)
          .values({
            code: `SHP-${prefix}02`,
            loadId: transitRow.id,
            status: 'In Transit',
            currentStep: 4,
            currentCheckpoint: 'Kallar Kahar M-2 Interchange',
            eta: 'Today, 17:30 PKT',
            progressPercent: 68,
            carrierCompanyName: 'Al-Madina Freight Carriers',
            carrierCity: 'Lahore',
            carrierDispatchPhone: '042-37721904',
            driverName: 'Tariq Mahmood',
            driverPhone: '0321-4491023',
            driverLicense: 'HTV-LHR-88412',
            vehiclePlate: 'LHR-6021',
            vehicleType: transitRow.truckType,
            bookingAmountPkr: transitRow.budgetPkr,
            pickupDate: transitRow.pickupDate,
            expectedDeliveryDate: transitRow.pickupDate,
            timeline: [
              {
                step: 1,
                title: 'Booking Confirmed',
                timestamp: 'Dec 01 · 08:10 PKT',
                detail: `Bid accepted at PKR ${transitRow.budgetPkr.toLocaleString()}.`,
              },
              {
                step: 2,
                title: 'Driver Assigned',
                timestamp: 'Dec 01 · 08:45 PKT',
                detail: 'Driver Tariq Mahmood & vehicle LHR-6021 assigned.',
              },
              {
                step: 3,
                title: 'Shipment Picked Up',
                timestamp: 'Dec 01 · 09:30 PKT',
                detail: 'Loaded and departed Lahore terminal gate.',
              },
              {
                step: 4,
                title: 'In Transit',
                timestamp: 'Dec 01 · 12:15 PKT',
                detail: 'Cleared Kallar Kahar M-2 Interchange heading north.',
              },
              {
                step: 5,
                title: 'Delivered',
                timestamp: 'Expected 17:30 PKT',
                detail: 'Awaiting gate arrival and receiver bilty sign-off.',
              },
            ],
            activityHistory: [
              {
                id: `EVT-${prefix}-1`,
                time: 'Dec 01, 12:15 PKT',
                title: 'Cleared Kallar Kahar M-2 Interchange',
                description: 'Driver confirmed normal transit speed and intact seal.',
              },
              {
                id: `EVT-${prefix}-2`,
                time: 'Dec 01, 09:30 PKT',
                title: 'Departed Pickup Terminal (Lahore)',
                description: 'Loading manifest signed and weight slip verified.',
              },
            ],
            deliveryProof: null,
          })
          .onConflictDoNothing();
      }

      if (deliveredRow) {
        await db
          .insert(shipments)
          .values({
            code: `SHP-${prefix}03`,
            loadId: deliveredRow.id,
            status: 'Delivered',
            currentStep: 5,
            currentCheckpoint: 'Delivered · Korangi Gate 1',
            eta: 'Delivered',
            progressPercent: 100,
            carrierCompanyName: 'Sindh Heavy Haulage',
            carrierCity: 'Hyderabad',
            carrierDispatchPhone: '022-3881042',
            driverName: 'Asif Ali Baloch',
            driverPhone: '0334-8821940',
            driverLicense: 'HTV-HYD-19204',
            vehiclePlate: 'HYD-2214',
            vehicleType: deliveredRow.truckType,
            bookingAmountPkr: deliveredRow.budgetPkr,
            pickupDate: deliveredRow.pickupDate,
            expectedDeliveryDate: '2026-11-27',
            timeline: [
              {
                step: 1,
                title: 'Booking Confirmed',
                timestamp: 'Nov 26 · 08:00 PKT',
                detail: 'Flatbed booking confirmed at PKR 54,000.',
              },
              {
                step: 2,
                title: 'Driver Assigned',
                timestamp: 'Nov 26 · 09:15 PKT',
                detail: 'Flatbed HYD-2214 assigned with Asif Ali Baloch.',
              },
              {
                step: 3,
                title: 'Shipment Picked Up',
                timestamp: 'Nov 26 · 10:30 PKT',
                detail: 'Coils secured with steel chains at Hyderabad SITE.',
              },
              {
                step: 4,
                title: 'In Transit',
                timestamp: 'Nov 26 · 13:00 PKT',
                detail: 'Crossed Nooriabad Toll Plaza on M-9 southbound.',
              },
              {
                step: 5,
                title: 'Delivered',
                timestamp: 'Nov 27 · 16:40 PKT',
                detail: 'Unloaded and signed off by Korangi receiving supervisor.',
              },
            ],
            activityHistory: [
              {
                id: `EVT-${prefix}-D1`,
                time: 'Nov 27, 16:40 PKT',
                title: 'Delivery Confirmed & Digital Bilty Signed',
                description: 'Received intact at Korangi Sector 15.',
              },
            ],
            deliveryProof: {
              biltyRef: `BLT-${prefix}03`,
              receivedBy: 'Salman Raza (Warehouse Supervisor)',
              signedAt: 'Nov 27, 2026 · 16:40 PKT',
              condition: 'Full consignment delivered intact',
            },
          })
          .onConflictDoNothing();
      }
    }
  } else if (user.accountType === 'carrier') {
    const existingVehicles = await db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(eq(vehicles.carrierUserId, user.id))
      .limit(1);

    if (existingVehicles.length === 0) {
      await db
        .insert(vehicles)
        .values([
          {
            code: `VEH-${prefix}01`,
            carrierUserId: user.id,
            registration: 'LHR-8841',
            truckType: '40ft High-Cube Trailer (Up to 32 Tons)',
            capacityTons: 32,
            homeHub: user.city || 'Lahore',
            status: 'Available',
          },
          {
            code: `VEH-${prefix}02`,
            carrierUserId: user.id,
            registration: 'KHI-4410',
            truckType: '20ft Container Trailer (Up to 22 Tons)',
            capacityTons: 22,
            homeHub: 'Karachi',
            status: 'On Trip',
          },
        ])
        .onConflictDoNothing();

      await db
        .insert(drivers)
        .values([
          {
            code: `DRV-${prefix}01`,
            carrierUserId: user.id,
            name: 'Tariq Mahmood',
            phone: '0321-4491023',
            licenseType: 'HTV Valid · 2029',
            assignedVehicle: 'LHR-8841',
            city: user.city || 'Lahore',
            status: 'Available',
          },
          {
            code: `DRV-${prefix}02`,
            carrierUserId: user.id,
            name: 'Muhammad Imran',
            phone: '0301-7752109',
            licenseType: 'HTV Valid · 2028',
            assignedVehicle: 'KHI-4410',
            city: 'Karachi',
            status: 'On Trip',
          },
        ])
        .onConflictDoNothing();
    }
  }

  const existingComplaints = await db
    .select({ id: complaints.id })
    .from(complaints)
    .where(eq(complaints.userId, user.id))
    .limit(1);

  if (existingComplaints.length === 0) {
    await db
      .insert(complaints)
      .values({
        code: `CMP-${prefix}01`,
        userId: user.id,
        accountType: user.accountType || 'shipper',
        submittedBy: user.contactPerson || 'Account Holder',
        organizationName: user.companyName || 'Pak Dispatched Partner',
        category: 'Verification Issue',
        subject: 'Account onboarding verification & corridor access confirmation',
        description:
          'Initial onboarding ticket logged automatically when workspace was provisioned in PostgreSQL.',
        relatedShipmentId: '',
        priority: 'Low',
        status: 'Resolved',
        submittedAt: nowLabel,
        attachment: null,
        timeline: [
          {
            status: 'Submitted',
            time: nowLabel,
            note: 'Account onboarding ticket created.',
          },
          {
            status: 'Resolved',
            time: nowLabel,
            note: 'Organization onboarding completed. Submit NTN & registration details under Profile for Admin Verification.',
          },
        ],
        replies: [
          {
            id: `REP-${prefix}-1`,
            senderType: 'support',
            senderName: 'Operations Support Desk',
            time: nowLabel,
            message:
              'Welcome to Pak Dispatched! Your organization workspace is active. You can upload your NTN and company registration papers anytime from your Profile page.',
          },
        ],
      })
      .onConflictDoNothing();
  }
}
