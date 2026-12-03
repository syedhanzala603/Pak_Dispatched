import { and, desc, eq, ilike, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { formatPktTimestamp } from './marketplace.ts';
import {
  bids,
  complaints,
  contactInquiries,
  drivers,
  loads,
  shipments,
  users,
  vehicles,
} from './schema.ts';
import type { KycDuplicateFlag } from '../lib/ai.ts';

function formatIsoDate(value: Date | null | undefined): string {
  if (!value) return '';
  return value.toISOString().slice(0, 16).replace('T', ' ');
}

export async function getAdminPlatformOverview() {
  try {
    const [
      userRows,
      loadRows,
      bidRows,
      shipmentRows,
      vehicleRows,
      driverRows,
      complaintRows,
      inquiryRows,
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          email: users.email,
          authProvider: users.authProvider,
          accountType: users.accountType,
          onboarded: users.onboarded,
          isAdmin: users.isAdmin,
          companyName: users.companyName,
          contactPerson: users.contactPerson,
          phone: users.phone,
          city: users.city,
          verificationStatus: users.verificationStatus,
          ntnNumber: users.ntnNumber,
          registrationNumber: users.registrationNumber,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.id)),
      db.select().from(loads).orderBy(desc(loads.id)),
      db.select().from(bids).orderBy(desc(bids.id)),
      db.select().from(shipments).orderBy(desc(shipments.id)),
      db
        .select({
          id: vehicles.id,
          code: vehicles.code,
          carrierUserId: vehicles.carrierUserId,
          registration: vehicles.registration,
          truckType: vehicles.truckType,
          capacityTons: vehicles.capacityTons,
          homeHub: vehicles.homeHub,
          status: vehicles.status,
          routePermitNumber: vehicles.routePermitNumber,
          fitnessExpiry: vehicles.fitnessExpiry,
          kycStatus: vehicles.kycStatus,
          registrationDocName: sql<string>`coalesce(${vehicles.registrationDoc}->>'name', '')`,
          fitnessDocName: sql<string>`coalesce(${vehicles.fitnessDoc}->>'name', '')`,
        })
        .from(vehicles)
        .orderBy(desc(vehicles.id)),
      db
        .select({
          id: drivers.id,
          code: drivers.code,
          carrierUserId: drivers.carrierUserId,
          name: drivers.name,
          phone: drivers.phone,
          licenseType: drivers.licenseType,
          assignedVehicle: drivers.assignedVehicle,
          city: drivers.city,
          status: drivers.status,
          cnicNumber: drivers.cnicNumber,
          licenseNumber: drivers.licenseNumber,
          licenseExpiry: drivers.licenseExpiry,
          kycStatus: drivers.kycStatus,
          cnicDocName: sql<string>`coalesce(${drivers.cnicDoc}->>'name', '')`,
          licenseDocName: sql<string>`coalesce(${drivers.licenseDoc}->>'name', '')`,
        })
        .from(drivers)
        .orderBy(desc(drivers.id)),
      db
        .select({
          id: complaints.id,
          code: complaints.code,
          accountType: complaints.accountType,
          submittedBy: complaints.submittedBy,
          organizationName: complaints.organizationName,
          category: complaints.category,
          subject: complaints.subject,
          priority: complaints.priority,
          status: complaints.status,
          relatedShipmentId: complaints.relatedShipmentId,
          submittedAt: complaints.submittedAt,
        })
        .from(complaints)
        .orderBy(desc(complaints.id)),
      db.select().from(contactInquiries).orderBy(desc(contactInquiries.id)),
    ]);

    const userMap = new Map(
      userRows.map((u) => [u.id, u.companyName || u.contactPerson || u.email])
    );
    const loadCodeMap = new Map(
      loadRows.map((l) => [l.id, { code: l.code, route: `${l.pickupCity} → ${l.deliveryCity}` }])
    );

    const formattedUsers = userRows.map((u) => ({
      id: u.id,
      code: `USR-${String(u.id).padStart(4, '0')}`,
      email: u.email,
      authProvider: u.authProvider,
      role: u.isAdmin ? 'Admin' : u.accountType || 'Pending Setup',
      onboarded: u.onboarded,
      isAdmin: u.isAdmin,
      companyName: u.companyName || '—',
      contactPerson: u.contactPerson || '—',
      phone: u.phone || '—',
      city: u.city || '—',
      verificationStatus: u.verificationStatus || 'Unverified',
      ntnNumber: u.ntnNumber || '—',
      createdAt: formatIsoDate(u.createdAt),
    }));

    const formattedLoads = loadRows.map((l) => ({
      id: l.id,
      code: l.code,
      shipperName: l.shipperBusinessName,
      corridor: `${l.pickupCity} → ${l.deliveryCity}`,
      cargoCategory: l.cargoCategory,
      cargoWeight: l.cargoWeight,
      truckType: l.truckType,
      pickupDate: l.pickupDate,
      budgetPkr: l.budgetPkr,
      status: l.status,
      assignedCarrier: l.assignedCarrierName || 'Unassigned',
      progressPercent: l.progressPercent,
    }));

    const formattedBids = bidRows.map((b) => {
      const loadMeta = loadCodeMap.get(b.loadId);
      return {
        id: b.id,
        code: b.code,
        loadCode: loadMeta?.code || `LOAD-${b.loadId}`,
        route: loadMeta?.route || '—',
        carrierName: b.carrierName,
        carrierCity: b.carrierCity,
        vehicleLabel: b.vehicleLabel,
        bidAmountPkr: b.bidAmountPkr,
        transitEstimate: b.transitEstimate,
        status: b.status,
        createdAt: formatIsoDate(b.createdAt),
      };
    });

    const formattedShipments = shipmentRows.map((s) => {
      const loadMeta = loadCodeMap.get(s.loadId);
      return {
        id: s.id,
        code: s.code,
        loadCode: loadMeta?.code || `LOAD-${s.loadId}`,
        route: loadMeta?.route || '—',
        carrierCompanyName: s.carrierCompanyName,
        driverName: s.driverName,
        vehiclePlate: s.vehiclePlate,
        currentCheckpoint: s.currentCheckpoint || 'Dispatch Scheduled',
        progressPercent: s.progressPercent,
        bookingAmountPkr: s.bookingAmountPkr,
        status: s.status,
        eta: s.eta,
      };
    });

    const formattedVehicles = vehicleRows.map((v) => ({
      id: v.id,
      code: v.code,
      carrierCompany: userMap.get(v.carrierUserId) || `Carrier #${v.carrierUserId}`,
      registration: v.registration,
      truckType: v.truckType,
      capacityTons: v.capacityTons,
      homeHub: v.homeHub,
      status: v.status,
      routePermitNumber: v.routePermitNumber || '—',
      fitnessExpiry: v.fitnessExpiry || '—',
      kycStatus: v.kycStatus || 'Unverified',
      hasDocs: Boolean(v.registrationDocName && v.fitnessDocName),
    }));

    const formattedDrivers = driverRows.map((d) => ({
      id: d.id,
      code: d.code,
      carrierCompany: userMap.get(d.carrierUserId) || `Carrier #${d.carrierUserId}`,
      name: d.name,
      phone: d.phone,
      licenseType: d.licenseType,
      assignedVehicle: d.assignedVehicle,
      city: d.city,
      status: d.status,
      cnicNumber: d.cnicNumber || '—',
      licenseNumber: d.licenseNumber || '—',
      licenseExpiry: d.licenseExpiry || '—',
      kycStatus: d.kycStatus || 'Unverified',
      hasDocs: Boolean(d.cnicDocName && d.licenseDocName),
    }));

    const formattedInquiries = inquiryRows.map((q) => ({
      id: q.id,
      name: q.name,
      email: q.email,
      phone: q.phone,
      city: q.city,
      message: q.message,
      createdAt: formatIsoDate(q.createdAt),
    }));

    return {
      users: formattedUsers,
      loads: formattedLoads,
      bids: formattedBids,
      shipments: formattedShipments,
      vehicles: formattedVehicles,
      drivers: formattedDrivers,
      complaints: complaintRows,
      contactInquiries: formattedInquiries,
      counts: {
        users: formattedUsers.length,
        loads: formattedLoads.length,
        bids: formattedBids.length,
        shipments: formattedShipments.length,
        vehicles: formattedVehicles.length,
        drivers: formattedDrivers.length,
        complaints: complaintRows.length,
        contactInquiries: formattedInquiries.length,
      },
    };
  } catch (error) {
    console.error('Database error in getAdminPlatformOverview:', error);
    throw new Error('Failed to load platform records.', { cause: error });
  }
}

export async function getFleetKycQueueForAdmin() {
  try {
    const [carrierRows, driverRows, vehicleRows] = await Promise.all([
      db
        .select({
          id: users.id,
          companyName: users.companyName,
          email: users.email,
          phone: users.phone,
          city: users.city,
          verificationStatus: users.verificationStatus,
        })
        .from(users),
      db.select().from(drivers).orderBy(desc(drivers.id)),
      db.select().from(vehicles).orderBy(desc(vehicles.id)),
    ]);

    const carrierMap = new Map(carrierRows.map((c) => [c.id, c]));

    const formattedDrivers = driverRows.map((d) => {
      const carrier = carrierMap.get(d.carrierUserId);
      return {
        id: d.id,
        kind: 'driver' as const,
        code: d.code,
        carrierCompany: carrier?.companyName || `Carrier #${d.carrierUserId}`,
        carrierEmail: carrier?.email || '',
        carrierPhone: carrier?.phone || '',
        carrierVerificationStatus: carrier?.verificationStatus || 'Unverified',
        name: d.name,
        phone: d.phone,
        city: d.city,
        assignedVehicle: d.assignedVehicle,
        cnicNumber: d.cnicNumber || '',
        licenseNumber: d.licenseNumber || '',
        licenseExpiry: d.licenseExpiry || '',
        cnicDoc: d.cnicDoc || null,
        licenseDoc: d.licenseDoc || null,
        kycStatus: d.kycStatus || 'Unverified',
        kycSubmittedAt: d.kycSubmittedAt || '',
        kycReviewedAt: d.kycReviewedAt || '',
        kycReviewedBy: d.kycReviewedBy || '',
        kycNotes: d.kycNotes || '',
      };
    });

    const formattedVehicles = vehicleRows.map((v) => {
      const carrier = carrierMap.get(v.carrierUserId);
      return {
        id: v.id,
        kind: 'vehicle' as const,
        code: v.code,
        carrierCompany: carrier?.companyName || `Carrier #${v.carrierUserId}`,
        carrierEmail: carrier?.email || '',
        carrierPhone: carrier?.phone || '',
        carrierVerificationStatus: carrier?.verificationStatus || 'Unverified',
        registration: v.registration,
        truckType: v.truckType,
        capacityTons: v.capacityTons,
        homeHub: v.homeHub,
        routePermitNumber: v.routePermitNumber || '',
        fitnessExpiry: v.fitnessExpiry || '',
        registrationDoc: v.registrationDoc || null,
        fitnessDoc: v.fitnessDoc || null,
        kycStatus: v.kycStatus || 'Unverified',
        kycSubmittedAt: v.kycSubmittedAt || '',
        kycReviewedAt: v.kycReviewedAt || '',
        kycReviewedBy: v.kycReviewedBy || '',
        kycNotes: v.kycNotes || '',
      };
    });

    const allItems = [...formattedDrivers, ...formattedVehicles];
    return {
      drivers: formattedDrivers,
      vehicles: formattedVehicles,
      summary: {
        total: allItems.length,
        pending: allItems.filter((i) => i.kycStatus === 'Pending').length,
        verified: allItems.filter((i) => i.kycStatus === 'Verified').length,
        rejected: allItems.filter((i) => i.kycStatus === 'Rejected').length,
        unverified: allItems.filter((i) => i.kycStatus === 'Unverified').length,
      },
    };
  } catch (error) {
    console.error('Database error in getFleetKycQueueForAdmin:', error);
    throw new Error('Failed to load driver & vehicle KYC queue.', { cause: error });
  }
}

export async function reviewDriverKyc(
  driverId: number,
  reviewerLabel: string,
  decision: {
    status: 'Verified' | 'Rejected' | 'Pending';
    notes: string;
  }
) {
  try {
    const reviewedAt = formatPktTimestamp();
    const [updated] = await db
      .update(drivers)
      .set({
        kycStatus: decision.status,
        kycReviewedAt: reviewedAt,
        kycReviewedBy: reviewerLabel,
        kycNotes: decision.notes.trim(),
      })
      .where(eq(drivers.id, driverId))
      .returning();

    if (!updated) return null;

    const [carrier] = await db
      .select({
        companyName: users.companyName,
        email: users.email,
        phone: users.phone,
        verificationStatus: users.verificationStatus,
      })
      .from(users)
      .where(eq(users.id, updated.carrierUserId))
      .limit(1);

    return {
      id: updated.id,
      kind: 'driver' as const,
      code: updated.code,
      carrierCompany: carrier?.companyName || `Carrier #${updated.carrierUserId}`,
      carrierEmail: carrier?.email || '',
      carrierPhone: carrier?.phone || '',
      carrierVerificationStatus: carrier?.verificationStatus || 'Unverified',
      name: updated.name,
      phone: updated.phone,
      city: updated.city,
      assignedVehicle: updated.assignedVehicle,
      cnicNumber: updated.cnicNumber || '',
      licenseNumber: updated.licenseNumber || '',
      licenseExpiry: updated.licenseExpiry || '',
      cnicDoc: updated.cnicDoc || null,
      licenseDoc: updated.licenseDoc || null,
      kycStatus: updated.kycStatus,
      kycSubmittedAt: updated.kycSubmittedAt || '',
      kycReviewedAt: updated.kycReviewedAt || '',
      kycReviewedBy: updated.kycReviewedBy || '',
      kycNotes: updated.kycNotes || '',
    };
  } catch (error) {
    console.error('Database error in reviewDriverKyc:', error);
    throw new Error('Failed to update driver KYC status.', { cause: error });
  }
}

export async function reviewVehicleKyc(
  vehicleId: number,
  reviewerLabel: string,
  decision: {
    status: 'Verified' | 'Rejected' | 'Pending';
    notes: string;
  }
) {
  try {
    const reviewedAt = formatPktTimestamp();
    const [updated] = await db
      .update(vehicles)
      .set({
        kycStatus: decision.status,
        kycReviewedAt: reviewedAt,
        kycReviewedBy: reviewerLabel,
        kycNotes: decision.notes.trim(),
      })
      .where(eq(vehicles.id, vehicleId))
      .returning();

    if (!updated) return null;

    const [carrier] = await db
      .select({
        companyName: users.companyName,
        email: users.email,
        phone: users.phone,
        verificationStatus: users.verificationStatus,
      })
      .from(users)
      .where(eq(users.id, updated.carrierUserId))
      .limit(1);

    return {
      id: updated.id,
      kind: 'vehicle' as const,
      code: updated.code,
      carrierCompany: carrier?.companyName || `Carrier #${updated.carrierUserId}`,
      carrierEmail: carrier?.email || '',
      carrierPhone: carrier?.phone || '',
      carrierVerificationStatus: carrier?.verificationStatus || 'Unverified',
      registration: updated.registration,
      truckType: updated.truckType,
      capacityTons: updated.capacityTons,
      homeHub: updated.homeHub,
      routePermitNumber: updated.routePermitNumber || '',
      fitnessExpiry: updated.fitnessExpiry || '',
      registrationDoc: updated.registrationDoc || null,
      fitnessDoc: updated.fitnessDoc || null,
      kycStatus: updated.kycStatus,
      kycSubmittedAt: updated.kycSubmittedAt || '',
      kycReviewedAt: updated.kycReviewedAt || '',
      kycReviewedBy: updated.kycReviewedBy || '',
      kycNotes: updated.kycNotes || '',
    };
  } catch (error) {
    console.error('Database error in reviewVehicleKyc:', error);
    throw new Error('Failed to update vehicle KYC status.', { cause: error });
  }
}

function cleanIdentifier(value: string | null | undefined): string {
  const trimmed = String(value || '').trim();
  if (!trimmed || trimmed === '—' || trimmed === '-') return '';
  return trimmed;
}

export async function getCompanyRecordForAdminAi(companyUserId: number) {
  try {
    const [row] = await db
      .select()
      .from(users)
      .where(and(eq(users.id, companyUserId), eq(users.onboarded, true)))
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      code: `ORG-${String(row.id).padStart(4, '0')}`,
      accountType: row.accountType || 'shipper',
      companyName: row.companyName || 'Unnamed Organization',
      contactPerson: row.contactPerson || 'Authorized Representative',
      city: row.city || '',
      ntnNumber: row.ntnNumber || '',
      registrationNumber: row.registrationNumber || '',
      verificationDoc: row.verificationDoc || null,
    };
  } catch (error) {
    console.error('Database error in getCompanyRecordForAdminAi:', error);
    throw new Error('Failed to load company record for AI review.', { cause: error });
  }
}

export async function findCompanyKycDuplicates(
  companyUserId: number,
  ntnNumber: string,
  registrationNumber: string
): Promise<KycDuplicateFlag[]> {
  const cleanNtn = cleanIdentifier(ntnNumber);
  const cleanReg = cleanIdentifier(registrationNumber);
  const conditions = [];

  if (cleanNtn) conditions.push(ilike(users.ntnNumber, cleanNtn));
  if (cleanReg) conditions.push(ilike(users.registrationNumber, cleanReg));
  if (conditions.length === 0) return [];

  try {
    const matches = await db
      .select({
        id: users.id,
        companyName: users.companyName,
        email: users.email,
        ntnNumber: users.ntnNumber,
        registrationNumber: users.registrationNumber,
      })
      .from(users)
      .where(and(ne(users.id, companyUserId), or(...conditions)))
      .limit(10);

    const flags: KycDuplicateFlag[] = [];
    for (const match of matches) {
      const ownerLabel = match.companyName || match.email;
      const recordCode = `ORG-${String(match.id).padStart(4, '0')}`;
      if (cleanNtn && match.ntnNumber.trim().toLowerCase() === cleanNtn.toLowerCase()) {
        flags.push({
          field: 'FBR NTN Number',
          matchedValue: cleanNtn,
          matchedRecordCode: recordCode,
          matchedOwnerLabel: ownerLabel,
        });
      }
      if (
        cleanReg &&
        match.registrationNumber.trim().toLowerCase() === cleanReg.toLowerCase()
      ) {
        flags.push({
          field: 'SECP / Registration Number',
          matchedValue: cleanReg,
          matchedRecordCode: recordCode,
          matchedOwnerLabel: ownerLabel,
        });
      }
    }
    return flags;
  } catch (error) {
    console.error('Database error in findCompanyKycDuplicates:', error);
    throw new Error('Failed to check company duplicates.', { cause: error });
  }
}

export async function getDriverRecordForAdminAi(driverId: number) {
  try {
    const [row] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.id, driverId))
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      kind: 'driver' as const,
      code: row.code,
      carrierUserId: row.carrierUserId,
      name: row.name,
      city: row.city,
      cnicNumber: row.cnicNumber || '',
      licenseNumber: row.licenseNumber || '',
      licenseExpiry: row.licenseExpiry || '',
      cnicDoc: row.cnicDoc || null,
      licenseDoc: row.licenseDoc || null,
    };
  } catch (error) {
    console.error('Database error in getDriverRecordForAdminAi:', error);
    throw new Error('Failed to load driver record for AI review.', { cause: error });
  }
}

export async function findDriverKycDuplicates(
  driverId: number,
  cnicNumber: string,
  licenseNumber: string
): Promise<KycDuplicateFlag[]> {
  const cleanCnic = cleanIdentifier(cnicNumber);
  const cleanLic = cleanIdentifier(licenseNumber);
  const conditions = [];

  if (cleanCnic) conditions.push(ilike(drivers.cnicNumber, cleanCnic));
  if (cleanLic) conditions.push(ilike(drivers.licenseNumber, cleanLic));
  if (conditions.length === 0) return [];

  try {
    const matches = await db
      .select({
        id: drivers.id,
        code: drivers.code,
        name: drivers.name,
        cnicNumber: drivers.cnicNumber,
        licenseNumber: drivers.licenseNumber,
      })
      .from(drivers)
      .where(and(ne(drivers.id, driverId), or(...conditions)))
      .limit(10);

    const flags: KycDuplicateFlag[] = [];
    for (const match of matches) {
      if (cleanCnic && match.cnicNumber.trim().toLowerCase() === cleanCnic.toLowerCase()) {
        flags.push({
          field: 'Driver CNIC Number',
          matchedValue: cleanCnic,
          matchedRecordCode: match.code,
          matchedOwnerLabel: match.name,
        });
      }
      if (cleanLic && match.licenseNumber.trim().toLowerCase() === cleanLic.toLowerCase()) {
        flags.push({
          field: 'HTV License Number',
          matchedValue: cleanLic,
          matchedRecordCode: match.code,
          matchedOwnerLabel: match.name,
        });
      }
    }
    return flags;
  } catch (error) {
    console.error('Database error in findDriverKycDuplicates:', error);
    throw new Error('Failed to check driver duplicates.', { cause: error });
  }
}

export async function getVehicleRecordForAdminAi(vehicleId: number) {
  try {
    const [row] = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, vehicleId))
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      kind: 'vehicle' as const,
      code: row.code,
      carrierUserId: row.carrierUserId,
      registration: row.registration,
      truckType: row.truckType,
      capacityTons: row.capacityTons,
      homeHub: row.homeHub,
      routePermitNumber: row.routePermitNumber || '',
      fitnessExpiry: row.fitnessExpiry || '',
      registrationDoc: row.registrationDoc || null,
      fitnessDoc: row.fitnessDoc || null,
    };
  } catch (error) {
    console.error('Database error in getVehicleRecordForAdminAi:', error);
    throw new Error('Failed to load vehicle record for AI review.', { cause: error });
  }
}

export async function findVehicleKycDuplicates(
  vehicleId: number,
  registration: string,
  routePermitNumber: string
): Promise<KycDuplicateFlag[]> {
  const cleanPlate = cleanIdentifier(registration);
  const cleanPermit = cleanIdentifier(routePermitNumber);
  const conditions = [];

  if (cleanPlate) conditions.push(ilike(vehicles.registration, cleanPlate));
  if (cleanPermit) conditions.push(ilike(vehicles.routePermitNumber, cleanPermit));
  if (conditions.length === 0) return [];

  try {
    const matches = await db
      .select({
        id: vehicles.id,
        code: vehicles.code,
        registration: vehicles.registration,
        routePermitNumber: vehicles.routePermitNumber,
      })
      .from(vehicles)
      .where(and(ne(vehicles.id, vehicleId), or(...conditions)))
      .limit(10);

    const flags: KycDuplicateFlag[] = [];
    for (const match of matches) {
      if (cleanPlate && match.registration.trim().toLowerCase() === cleanPlate.toLowerCase()) {
        flags.push({
          field: 'Vehicle Registration Plate',
          matchedValue: cleanPlate,
          matchedRecordCode: match.code,
          matchedOwnerLabel: match.registration,
        });
      }
      if (
        cleanPermit &&
        match.routePermitNumber.trim().toLowerCase() === cleanPermit.toLowerCase()
      ) {
        flags.push({
          field: 'Route Permit Number',
          matchedValue: cleanPermit,
          matchedRecordCode: match.code,
          matchedOwnerLabel: match.registration,
        });
      }
    }
    return flags;
  } catch (error) {
    console.error('Database error in findVehicleKycDuplicates:', error);
    throw new Error('Failed to check vehicle duplicates.', { cause: error });
  }
}
