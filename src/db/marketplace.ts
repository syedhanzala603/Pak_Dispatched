import crypto from 'node:crypto';
import { and, desc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  computeUnverifiedDelayPenaltyPkr,
  inspectDisruptionProofWithAi,
  isGeminiConfigured,
} from '../lib/ai.ts';
import { sendDisruptionAlertEmail, sendEscrowDepositEmail } from '../lib/mailer.ts';
import {
  bids,
  complaints,
  contactInquiries,
  drivers,
  escrowTransactions,
  loads,
  shipmentDisruptions,
  shipments,
  users,
  vehicles,
  type ComplaintAttachment,
  type ComplaintReply,
  type ComplaintTimelineEntry,
  type DisruptionProofPhoto,
  type GpsTrailPoint,
} from './schema.ts';
import { recordVerificationNotificationAndEmail } from './notifications.ts';
import { type DbUser } from './users.ts';

let marketplaceSeeded = false;

export const PAK_DISPATCHED_ESCROW_ACCOUNT = {
  bankName: 'Meezan Bank Ltd',
  accountTitle: 'Pak Dispatched Logistics (Pvt) Ltd',
  accountNumber: '0298-0105829102',
  iban: 'PK64MEZN0002980105829102',
  branch: 'Main Corporate Branch, I.I. Chundrigar Road, Karachi',
  raastId: 'raast.pay@pakdispatched.pk',
  supportHelpdesk: '021-38901200 / escrow@pakdispatched.pk',
};

export function maskPhoneNumber(phone: string | null | undefined, isUnlocked = false): string {
  if (!phone || isUnlocked) return phone || '';
  const trimmed = phone.trim();
  if (trimmed.length < 4) return '••••••• (Locked until Escrow Deposit)';
  const prefix = trimmed.slice(0, 4);
  return `${prefix}-••••••• (Locked until Escrow Deposit)`;
}


function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function formatDurationMinutes(totalMinutes: number): string {
  const safeMin = Math.max(5, Math.round(totalMinutes));
  const hrs = Math.floor(safeMin / 60);
  const mins = safeMin % 60;
  if (hrs <= 0) return `${mins} min`;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function buildDynamicEtaText(params: {
  status: string;
  remainingDistanceKm?: number | null;
  routeDistanceKm?: number | null;
  routeDurationMin?: number | null;
  speedKmh?: number;
  etaDelayMinutes?: number;
  progressPercent?: number;
  fallbackEta?: string;
}): string {
  if (params.status === 'Delivered') return 'Delivered';
  const delay = Math.max(0, Math.round(params.etaDelayMinutes || 0));

  let baseRemainingMin: number | null = null;
  if (
    typeof params.remainingDistanceKm === 'number' &&
    params.remainingDistanceKm > 0
  ) {
    const speed =
      typeof params.speedKmh === 'number' && params.speedKmh >= 25
        ? params.speedKmh
        : 62;
    if (
      typeof params.routeDistanceKm === 'number' &&
      params.routeDistanceKm > 0 &&
      typeof params.routeDurationMin === 'number' &&
      params.routeDurationMin > 0 &&
      (!params.speedKmh || params.speedKmh < 20)
    ) {
      const ratio = Math.min(1, params.remainingDistanceKm / params.routeDistanceKm);
      baseRemainingMin = Math.round(params.routeDurationMin * ratio);
    } else {
      baseRemainingMin = Math.round((params.remainingDistanceKm / speed) * 60);
    }
  } else if (
    typeof params.routeDurationMin === 'number' &&
    params.routeDurationMin > 0
  ) {
    const remainingRatio = Math.max(
      0.08,
      1 - Math.min(95, params.progressPercent || 25) / 100
    );
    baseRemainingMin = Math.round(params.routeDurationMin * remainingRatio);
  }

  if (baseRemainingMin === null) {
    return delay > 0
      ? `${params.fallbackEta || 'In Transit'} (+${delay}m delay)`
      : params.fallbackEta || 'Scheduled';
  }

  const totalMin = baseRemainingMin + delay;
  const formatted = formatDurationMinutes(totalMin);
  return delay > 0
    ? `~${formatted} remaining (incl. +${delay}m alert delay)`
    : `~${formatted} remaining`;
}

export function formatPktTimestamp(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} · ${hh}:${min} PKT`;
}

export async function ensureMarketplaceSeeded() {
  if (marketplaceSeeded) return;
  marketplaceSeeded = true;
  return;
}

export async function getOpenMarketplaceLoads() {
  try {
    await ensureMarketplaceSeeded();
    const rows = await db
      .select()
      .from(loads)
      .where(eq(loads.status, 'Open for Bids'))
      .orderBy(desc(loads.id));

    return rows.map((row) => ({
      id: row.code,
      dbId: row.id,
      pickupCity: row.pickupCity,
      pickupAddress: row.pickupAddress || `${row.pickupCity} Industrial Freight Zone`,
      deliveryCity: row.deliveryCity,
      deliveryAddress: row.deliveryAddress || `${row.deliveryCity} Logistics Terminal`,
      highway: row.highway || `${row.pickupCity} – ${row.deliveryCity} Freight Corridor`,
      cargoCategory: row.cargoCategory,
      cargoWeight: row.cargoWeight,
      truckType: row.truckType,
      pickupDate: row.pickupDate,
      budgetPkr: row.budgetPkr,
      instructions: row.instructions,
      status: row.status,
      shipper: {
        businessName: row.shipperBusinessName,
        contactPerson: row.shipperContactPerson,
        city: row.shipperCity,
        phone: row.shipperPhone,
        verifiedSince: '2024',
        completedShipments: 24,
      },
    }));
  } catch (error) {
    console.error('Database error in getOpenMarketplaceLoads:', error);
    throw new Error('Failed to fetch open freight loads.', { cause: error });
  }
}

export async function getShipperWorkspaceData(userId: number) {
  try {
    const shipperLoads = await db
      .select()
      .from(loads)
      .where(eq(loads.shipperUserId, userId))
      .orderBy(desc(loads.id));

    const loadIds = shipperLoads.map((l) => l.id);
    const allBids =
      loadIds.length > 0
        ? await db.select().from(bids).orderBy(desc(bids.id))
        : [];

    const loadById = new Map(shipperLoads.map((l) => [l.id, l]));
    const relevantBids = allBids.filter((b) => loadById.has(b.loadId));

    const bidCountMap = new Map<number, number>();
    for (const b of relevantBids) {
      if (b.status === 'Pending') {
        bidCountMap.set(b.loadId, (bidCountMap.get(b.loadId) || 0) + 1);
      }
    }

    const formattedLoads = shipperLoads.map((l) => ({
      id: l.code,
      pickupCity: l.pickupCity,
      deliveryCity: l.deliveryCity,
      cargoCategory: l.cargoCategory,
      cargoWeight: l.cargoWeight,
      truckType: l.truckType,
      pickupDate: l.pickupDate,
      budgetPkr: l.budgetPkr,
      instructions: l.instructions,
      cargoImageName: l.cargoImageName,
      status: l.status,
      bidsCount: bidCountMap.get(l.id) || 0,
      carrierName: l.assignedCarrierName,
      driverName: l.driverName,
      driverPhone: l.driverPhone,
      currentCheckpoint: l.currentCheckpoint,
      progressPercent: l.progressPercent,
      deliveredAt: l.deliveredAt,
      createdAt: l.createdAt ? l.createdAt.toISOString().slice(0, 10) : 'Today',
    }));

    const formattedBids = relevantBids.map((b) => {
      const parentLoad = loadById.get(b.loadId)!;
      return {
        id: b.code,
        loadId: parentLoad.code,
        route: `${parentLoad.pickupCity} → ${parentLoad.deliveryCity}`,
        carrierName: b.carrierName,
        carrierCity: b.carrierCity,
        vehicleLabel: b.vehicleLabel,
        bidAmountPkr: b.bidAmountPkr,
        transitEstimate: b.transitEstimate,
        rating: b.rating,
        status: b.status,
      };
    });

    const userComplaints = await getUserComplaintsFromDb(userId);

    const activities = [
      ...relevantBids.slice(0, 3).map((b) => {
        const parentLoad = loadById.get(b.loadId)!;
        return {
          id: `ACT-BID-${b.id}`,
          title: `Bid ${b.status}: ${parentLoad.code} (${parentLoad.pickupCity} → ${parentLoad.deliveryCity})`,
          detail: `${b.carrierName} quoted PKR ${b.bidAmountPkr.toLocaleString()}.`,
          time: b.createdAt ? b.createdAt.toISOString().slice(0, 10) : 'Recent',
          type: 'bid',
        };
      }),
      ...shipperLoads.slice(0, 3).map((l) => ({
        id: `ACT-LD-${l.id}`,
        title: `${l.status}: ${l.code} (${l.pickupCity} → ${l.deliveryCity})`,
        detail: `${l.cargoWeight} Tons · ${l.cargoCategory} · PKR ${l.budgetPkr.toLocaleString()}`,
        time: l.createdAt ? l.createdAt.toISOString().slice(0, 10) : 'Recent',
        type: l.status === 'Delivered' ? 'delivered' : 'transit',
      })),
    ].slice(0, 6);

    return {
      loads: formattedLoads,
      bids: formattedBids,
      activities,
      complaints: userComplaints,
    };
  } catch (error) {
    console.error('Database error in getShipperWorkspaceData:', error);
    throw new Error('Failed to load shipper workspace data.', { cause: error });
  }
}

export async function createShipperLoad(
  userId: number,
  shipperInfo: {
    businessName: string;
    contactPerson: string;
    phone: string;
    city: string;
    businessAddress: string;
  },
  payload: {
    pickupCity: string;
    deliveryCity: string;
    cargoCategory: string;
    cargoWeight: number;
    truckType: string;
    pickupDate: string;
    budgetPkr: number;
    instructions: string;
    cargoImageName?: string | null;
  }
) {
  try {
    const code = `LD-${Math.floor(100000 + Math.random() * 899999)}`;
    const [inserted] = await db
      .insert(loads)
      .values({
        code,
        shipperUserId: userId,
        shipperBusinessName: shipperInfo.businessName,
        shipperContactPerson: shipperInfo.contactPerson,
        shipperPhone: shipperInfo.phone,
        shipperCity: shipperInfo.city,
        pickupCity: payload.pickupCity,
        pickupAddress: `${payload.pickupCity} Industrial Freight Zone`,
        deliveryCity: payload.deliveryCity,
        deliveryAddress: `${payload.deliveryCity} Logistics Terminal`,
        highway: `${payload.pickupCity} – ${payload.deliveryCity} Highway Corridor`,
        cargoCategory: payload.cargoCategory,
        cargoWeight: Math.round(Number(payload.cargoWeight)),
        truckType: payload.truckType,
        pickupDate: payload.pickupDate,
        budgetPkr: Math.round(Number(payload.budgetPkr)),
        instructions: payload.instructions || 'Standard loading dock terms.',
        cargoImageName: payload.cargoImageName || null,
        status: 'Open for Bids',
      })
      .returning();

    return {
      id: inserted.code,
      pickupCity: inserted.pickupCity,
      deliveryCity: inserted.deliveryCity,
      cargoCategory: inserted.cargoCategory,
      cargoWeight: inserted.cargoWeight,
      truckType: inserted.truckType,
      pickupDate: inserted.pickupDate,
      budgetPkr: inserted.budgetPkr,
      instructions: inserted.instructions,
      cargoImageName: inserted.cargoImageName,
      status: inserted.status,
      bidsCount: 0,
      carrierName: null,
      createdAt: 'Just now',
    };
  } catch (error) {
    console.error('Database error in createShipperLoad:', error);
    throw new Error('Failed to publish load to database.', { cause: error });
  }
}

export async function deleteShipperLoad(userId: number, loadCode: string) {
  try {
    const deleted = await db
      .delete(loads)
      .where(
        and(
          eq(loads.code, loadCode),
          eq(loads.shipperUserId, userId),
          eq(loads.status, 'Open for Bids')
        )
      )
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database error in deleteShipperLoad:', error);
    throw new Error('Failed to remove load.', { cause: error });
  }
}

export async function acceptShipperBid(userId: number, bidCode: string) {
  try {
    return await db.transaction(async (tx) => {
      const [targetBid] = await tx
        .select()
        .from(bids)
        .where(eq(bids.code, bidCode))
        .limit(1);

      if (!targetBid) {
        return { ok: false as const, status: 404, error: 'Bid not found.' };
      }

      const [parentLoad] = await tx
        .select()
        .from(loads)
        .where(eq(loads.id, targetBid.loadId))
        .limit(1);

      if (!parentLoad || parentLoad.shipperUserId !== userId) {
        return {
          ok: false as const,
          status: 403,
          error: 'You do not have permission to accept this bid.',
        };
      }

      await tx
        .update(bids)
        .set({ status: 'Accepted' })
        .where(eq(bids.id, targetBid.id));

      await tx
        .update(bids)
        .set({ status: 'Declined' })
        .where(
          and(
            eq(bids.loadId, parentLoad.id),
            ne(bids.id, targetBid.id),
            eq(bids.status, 'Pending')
          )
        );

      const checkpoint = `${parentLoad.pickupCity} Dispatch Gate`;
      const [updatedLoad] = await tx
        .update(loads)
        .set({
          status: 'In Transit',
          assignedCarrierUserId: targetBid.carrierUserId,
          assignedCarrierName: targetBid.carrierName,
          budgetPkr: targetBid.bidAmountPkr,
          driverName: 'Assigned Carrier Driver',
          driverPhone: '0321-4491023',
          vehiclePlate: targetBid.vehicleLabel.split('·').pop()?.trim() || 'KHI-8841',
          currentCheckpoint: checkpoint,
          progressPercent: 25,
        })
        .where(eq(loads.id, parentLoad.id))
        .returning();

      const shipmentCode = `SHP-${parentLoad.code.replace(/^LD-/, '')}`;
      const nowStamp = formatPktTimestamp();
      await tx
        .insert(shipments)
        .values({
          code: shipmentCode,
          loadId: parentLoad.id,
          status: 'In Transit',
          currentStep: 2,
          currentCheckpoint: checkpoint,
          eta: targetBid.transitEstimate,
          progressPercent: 25,
          carrierCompanyName: targetBid.carrierName,
          carrierCity: targetBid.carrierCity,
          carrierDispatchPhone: '042-37721904',
          driverName: 'Assigned Carrier Driver',
          driverPhone: '0321-4491023',
          driverLicense: 'HTV-PK-Verified',
          vehiclePlate: updatedLoad.vehiclePlate || 'KHI-8841',
          vehicleType: parentLoad.truckType,
          bookingAmountPkr: targetBid.bidAmountPkr,
          pickupDate: parentLoad.pickupDate,
          expectedDeliveryDate: parentLoad.pickupDate,
          timeline: [
            {
              step: 1,
              title: 'Booking Confirmed',
              timestamp: nowStamp,
              detail: `Bid ${targetBid.code} accepted at PKR ${targetBid.bidAmountPkr.toLocaleString()}.`,
            },
            {
              step: 2,
              title: 'Driver Assigned',
              timestamp: nowStamp,
              detail: `${targetBid.carrierName} assigned vehicle ${updatedLoad.vehiclePlate}.`,
            },
            {
              step: 3,
              title: 'Shipment Picked Up',
              timestamp: 'Pending',
              detail: `Scheduled pickup from ${parentLoad.pickupCity}.`,
            },
            {
              step: 4,
              title: 'In Transit',
              timestamp: 'Pending',
              detail: checkpoint,
            },
            {
              step: 5,
              title: 'Delivered',
              timestamp: `Expected ${parentLoad.deliveryCity}`,
              detail: `Awaiting arrival and bilty sign-off at ${parentLoad.deliveryCity}.`,
            },
          ],
          activityHistory: [
            {
              id: `EVT-${Date.now()}`,
              time: nowStamp,
              title: `Carrier Bid Accepted (${targetBid.carrierName})`,
              description: `Consignment ${parentLoad.code} confirmed at PKR ${targetBid.bidAmountPkr.toLocaleString()}.`,
            },
          ],
          deliveryProof: null,
        })
        .onConflictDoNothing();

      return { ok: true as const, loadCode: parentLoad.code };
    });
  } catch (error) {
    console.error('Database error in acceptShipperBid:', error);
    throw new Error('Failed to accept carrier bid.', { cause: error });
  }
}

export async function declineShipperBid(userId: number, bidCode: string) {
  try {
    const [targetBid] = await db
      .select()
      .from(bids)
      .where(eq(bids.code, bidCode))
      .limit(1);
    if (!targetBid) return null;

    const [parentLoad] = await db
      .select()
      .from(loads)
      .where(eq(loads.id, targetBid.loadId))
      .limit(1);
    if (!parentLoad || parentLoad.shipperUserId !== userId) {
      return null;
    }

    const [updated] = await db
      .update(bids)
      .set({ status: 'Declined' })
      .where(eq(bids.id, targetBid.id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database error in declineShipperBid:', error);
    throw new Error('Failed to decline bid.', { cause: error });
  }
}

export async function markLoadDeliveredByUser(
  userId: number,
  loadCode: string,
  role: 'shipper' | 'carrier'
) {
  try {
    return await db.transaction(async (tx) => {
      const condition =
        role === 'shipper'
          ? and(eq(loads.code, loadCode), eq(loads.shipperUserId, userId))
          : and(eq(loads.code, loadCode), eq(loads.assignedCarrierUserId, userId));

      const [targetLoad] = await tx.select().from(loads).where(condition).limit(1);
      if (!targetLoad) return null;

      const deliveredLabel = formatPktTimestamp();
      const [updatedLoad] = await tx
        .update(loads)
        .set({
          status: 'Delivered',
          progressPercent: 100,
          currentCheckpoint: `Delivered · ${targetLoad.deliveryCity} Terminal`,
          deliveredAt: deliveredLabel,
        })
        .where(eq(loads.id, targetLoad.id))
        .returning();

      const [existingShipment] = await tx
        .select()
        .from(shipments)
        .where(eq(shipments.loadId, targetLoad.id))
        .limit(1);

      if (existingShipment) {
        const nextTimeline = (existingShipment.timeline || []).map((step) => ({
          ...step,
          timestamp:
            step.step === 5 || step.timestamp === 'Pending' ? deliveredLabel : step.timestamp,
        }));
        const nextActivity = [
          {
            id: `EVT-${Date.now()}`,
            time: deliveredLabel,
            title: `Delivery Confirmed at ${targetLoad.deliveryCity}`,
            description: 'Signed digital bilty logged and archived in shipment history.',
          },
          ...(existingShipment.activityHistory || []),
        ];

        await tx
          .update(shipments)
          .set({
            status: 'Delivered',
            currentStep: 5,
            progressPercent: 100,
            currentCheckpoint: `Delivered · ${targetLoad.deliveryCity} Terminal`,
            timeline: nextTimeline,
            activityHistory: nextActivity,
            deliveryProof: {
              biltyRef: `BLT-${targetLoad.code.replace(/\D/g, '') || '77400'}`,
              receivedBy: `${targetLoad.deliveryCity} Warehouse Supervisor`,
              signedAt: deliveredLabel,
              condition: 'Full consignment delivered intact',
            },
          })
          .where(eq(shipments.id, existingShipment.id));
      }

      return updatedLoad;
    });
  } catch (error) {
    console.error('Database error in markLoadDeliveredByUser:', error);
    throw new Error('Failed to mark shipment delivered.', { cause: error });
  }
}

export async function getCarrierWorkspaceData(userId: number) {
  try {
    const marketplaceLoads = await getOpenMarketplaceLoads();

    const carrierBids = await db
      .select()
      .from(bids)
      .where(eq(bids.carrierUserId, userId))
      .orderBy(desc(bids.id));

    const allLoads = await db.select().from(loads).orderBy(desc(loads.id));
    const loadById = new Map(allLoads.map((l) => [l.id, l]));

    const formattedBids = carrierBids.map((b) => {
      const parentLoad = loadById.get(b.loadId);
      return {
        id: b.code,
        loadId: parentLoad?.code || `LD-${b.loadId}`,
        route: parentLoad
          ? `${parentLoad.pickupCity} → ${parentLoad.deliveryCity}`
          : 'Intercity Corridor',
        cargoSummary: parentLoad
          ? `${parentLoad.cargoCategory} · ${parentLoad.cargoWeight} Tons`
          : 'Commercial Freight',
        offeredPricePkr: b.bidAmountPkr,
        estimatedDeliveryTime: b.transitEstimate,
        message: b.message,
        status: b.status,
        submittedAt: b.createdAt ? b.createdAt.toISOString().slice(0, 10) : 'Recent',
      };
    });

    const assignedLoads = allLoads.filter((l) => l.assignedCarrierUserId === userId);
    const activeBookings = assignedLoads
      .filter((l) => l.status === 'In Transit')
      .map((l) => ({
        id: `BK-${l.code.replace(/^LD-/, '')}`,
        loadId: l.code,
        route: `${l.pickupCity} → ${l.deliveryCity}`,
        shipperName: l.shipperBusinessName,
        cargoSummary: `${l.cargoCategory} · ${l.cargoWeight} Tons`,
        agreedPricePkr: l.budgetPkr,
        driverName: l.driverName || 'Assigned Driver',
        vehiclePlate: `${l.vehiclePlate || 'LHR-8841'} · ${l.truckType.split('(')[0].trim()}`,
        checkpoint: l.currentCheckpoint || `${l.pickupCity} Dispatch Gate`,
        eta: 'In Transit',
        progressPercent: l.progressPercent || 35,
      }));

    const completedDeliveries = assignedLoads
      .filter((l) => l.status === 'Delivered')
      .map((l) => ({
        id: `BK-${l.code.replace(/^LD-/, '')}`,
        loadId: l.code,
        route: `${l.pickupCity} → ${l.deliveryCity}`,
        shipperName: l.shipperBusinessName,
        cargoSummary: `${l.cargoCategory} · ${l.cargoWeight} Tons`,
        agreedPricePkr: l.budgetPkr,
        deliveredAt: l.deliveredAt || l.pickupDate,
        vehiclePlate: l.vehiclePlate || 'LHR-8841',
      }));

    const carrierVehicles = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.carrierUserId, userId))
      .orderBy(desc(vehicles.id));

    const carrierDrivers = await db
      .select()
      .from(drivers)
      .where(eq(drivers.carrierUserId, userId))
      .orderBy(desc(drivers.id));

    const userComplaints = await getUserComplaintsFromDb(userId);

    return {
      marketplaceLoads,
      myBids: formattedBids,
      activeBookings,
      completedDeliveries,
      vehicles: carrierVehicles.map((v) => ({
        id: v.code,
        registration: v.registration,
        truckType: v.truckType,
        capacityTons: v.capacityTons,
        homeHub: v.homeHub,
        status: v.status,
        routePermitNumber: v.routePermitNumber || '',
        fitnessExpiry: v.fitnessExpiry || '',
        registrationDocName: v.registrationDoc?.name || '',
        fitnessDocName: v.fitnessDoc?.name || '',
        kycStatus: v.kycStatus || 'Unverified',
        kycSubmittedAt: v.kycSubmittedAt || '',
        kycReviewedAt: v.kycReviewedAt || '',
        kycReviewedBy: v.kycReviewedBy || '',
        kycNotes: v.kycNotes || '',
      })),
      drivers: carrierDrivers.map((d) => ({
        id: d.code,
        name: d.name,
        phone: d.phone,
        licenseType: d.licenseType,
        assignedVehicle: d.assignedVehicle,
        city: d.city,
        status: d.status,
        cnicNumber: d.cnicNumber || '',
        licenseNumber: d.licenseNumber || '',
        licenseExpiry: d.licenseExpiry || '',
        cnicDocName: d.cnicDoc?.name || '',
        licenseDocName: d.licenseDoc?.name || '',
        kycStatus: d.kycStatus || 'Unverified',
        kycSubmittedAt: d.kycSubmittedAt || '',
        kycReviewedAt: d.kycReviewedAt || '',
        kycReviewedBy: d.kycReviewedBy || '',
        kycNotes: d.kycNotes || '',
      })),
      complaints: userComplaints,
    };
  } catch (error) {
    console.error('Database error in getCarrierWorkspaceData:', error);
    throw new Error('Failed to load carrier workspace data.', { cause: error });
  }
}

export async function submitCarrierBid(
  carrierUser: {
    id: number;
    companyName: string;
    city: string;
    transportType: string;
  },
  payload: {
    loadId: string;
    offeredPricePkr: number;
    estimatedDeliveryTime: string;
    message: string;
  }
) {
  try {
    const [targetLoad] = await db
      .select()
      .from(loads)
      .where(eq(loads.code, payload.loadId))
      .limit(1);

    if (!targetLoad) {
      return { ok: false as const, status: 404, error: 'Load not found.' };
    }
    if (targetLoad.status !== 'Open for Bids') {
      return {
        ok: false as const,
        status: 400,
        error: 'This load is no longer accepting bids.',
      };
    }

    const existingBid = await db
      .select()
      .from(bids)
      .where(
        and(eq(bids.loadId, targetLoad.id), eq(bids.carrierUserId, carrierUser.id))
      )
      .limit(1);

    if (existingBid.length > 0) {
      return {
        ok: false as const,
        status: 409,
        error: 'You have already submitted a bid for this load.',
      };
    }

    const carrierTypes = (carrierUser.transportType || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const vehicleLabel =
      carrierTypes.length === 1 ? carrierTypes[0] : targetLoad.truckType;

    const code = `CBID-${Math.floor(10000 + Math.random() * 89999)}`;
    const [inserted] = await db
      .insert(bids)
      .values({
        code,
        loadId: targetLoad.id,
        carrierUserId: carrierUser.id,
        carrierName: carrierUser.companyName || 'Carrier Partner',
        carrierCity: carrierUser.city || 'Lahore',
        vehicleLabel,
        bidAmountPkr: Math.round(Number(payload.offeredPricePkr)),
        transitEstimate: payload.estimatedDeliveryTime.trim(),
        message: payload.message.trim() || 'Verified vehicle available for scheduled pickup.',
        rating: '4.8',
        status: 'Pending',
      })
      .returning();

    return {
      ok: true as const,
      bid: {
        id: inserted.code,
        loadId: targetLoad.code,
        route: `${targetLoad.pickupCity} → ${targetLoad.deliveryCity}`,
        cargoSummary: `${targetLoad.cargoCategory} · ${targetLoad.cargoWeight} Tons`,
        offeredPricePkr: inserted.bidAmountPkr,
        estimatedDeliveryTime: inserted.transitEstimate,
        message: inserted.message,
        status: inserted.status,
        submittedAt: 'Just now',
      },
    };
  } catch (error) {
    console.error('Database error in submitCarrierBid:', error);
    throw new Error('Failed to submit carrier bid.', { cause: error });
  }
}

export async function withdrawCarrierBid(carrierUserId: number, bidCode: string) {
  try {
    const deleted = await db
      .delete(bids)
      .where(
        and(
          eq(bids.code, bidCode),
          eq(bids.carrierUserId, carrierUserId),
          eq(bids.status, 'Pending')
        )
      )
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database error in withdrawCarrierBid:', error);
    throw new Error('Failed to withdraw bid.', { cause: error });
  }
}

export type UploadedComplianceDoc = {
  name: string;
  sizeKb: number;
  mimeType: string;
  dataUrl: string | null;
};

export async function createCarrierVehicle(
  carrierUserId: number,
  payload: {
    registration: string;
    truckType: string;
    capacityTons: number;
    homeHub: string;
    routePermitNumber: string;
    fitnessExpiry: string;
    registrationDoc: UploadedComplianceDoc;
    fitnessDoc: UploadedComplianceDoc;
  }
) {
  try {
    const code = `VEH-${Math.floor(1000 + Math.random() * 8999)}`;
    const submittedAt = formatPktTimestamp();
    const [inserted] = await db
      .insert(vehicles)
      .values({
        code,
        carrierUserId,
        registration: payload.registration.trim().toUpperCase(),
        truckType: payload.truckType,
        capacityTons: Math.round(Number(payload.capacityTons)),
        homeHub: payload.homeHub,
        status: 'Available',
        routePermitNumber: payload.routePermitNumber.trim().toUpperCase(),
        fitnessExpiry: payload.fitnessExpiry.trim(),
        registrationDoc: payload.registrationDoc,
        fitnessDoc: payload.fitnessDoc,
        kycStatus: 'Pending',
        kycSubmittedAt: submittedAt,
      })
      .returning();

    return {
      id: inserted.code,
      registration: inserted.registration,
      truckType: inserted.truckType,
      capacityTons: inserted.capacityTons,
      homeHub: inserted.homeHub,
      status: inserted.status,
      routePermitNumber: inserted.routePermitNumber,
      fitnessExpiry: inserted.fitnessExpiry,
      registrationDocName: inserted.registrationDoc?.name || '',
      fitnessDocName: inserted.fitnessDoc?.name || '',
      kycStatus: inserted.kycStatus,
      kycSubmittedAt: inserted.kycSubmittedAt,
      kycReviewedAt: inserted.kycReviewedAt,
      kycReviewedBy: inserted.kycReviewedBy,
      kycNotes: inserted.kycNotes,
    };
  } catch (error) {
    console.error('Database error in createCarrierVehicle:', error);
    throw new Error('Failed to register vehicle.', { cause: error });
  }
}

export async function updateCarrierVehicleKyc(
  carrierUserId: number,
  vehicleCode: string,
  payload: {
    routePermitNumber: string;
    fitnessExpiry: string;
    registrationDoc?: UploadedComplianceDoc;
    fitnessDoc?: UploadedComplianceDoc;
  }
) {
  try {
    const [existing] = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.code, vehicleCode), eq(vehicles.carrierUserId, carrierUserId)))
      .limit(1);

    if (!existing) {
      return { ok: false as const, status: 404, error: 'Vehicle not found.' };
    }

    const nextRegDoc = payload.registrationDoc ?? existing.registrationDoc;
    const nextFitnessDoc = payload.fitnessDoc ?? existing.fitnessDoc;

    if (!nextRegDoc || !nextFitnessDoc) {
      return {
        ok: false as const,
        status: 400,
        error: 'Both Registration Book/Smart Card and Fitness Certificate documents are required.',
      };
    }

    const [updated] = await db
      .update(vehicles)
      .set({
        routePermitNumber: payload.routePermitNumber.trim().toUpperCase(),
        fitnessExpiry: payload.fitnessExpiry.trim(),
        registrationDoc: nextRegDoc,
        fitnessDoc: nextFitnessDoc,
        kycStatus: 'Pending',
        kycSubmittedAt: formatPktTimestamp(),
        kycNotes: '',
      })
      .where(eq(vehicles.id, existing.id))
      .returning();

    return {
      ok: true as const,
      vehicle: {
        id: updated.code,
        registration: updated.registration,
        truckType: updated.truckType,
        capacityTons: updated.capacityTons,
        homeHub: updated.homeHub,
        status: updated.status,
        routePermitNumber: updated.routePermitNumber,
        fitnessExpiry: updated.fitnessExpiry,
        registrationDocName: updated.registrationDoc?.name || '',
        fitnessDocName: updated.fitnessDoc?.name || '',
        kycStatus: updated.kycStatus,
        kycSubmittedAt: updated.kycSubmittedAt,
        kycReviewedAt: updated.kycReviewedAt,
        kycReviewedBy: updated.kycReviewedBy,
        kycNotes: updated.kycNotes,
      },
    };
  } catch (error) {
    console.error('Database error in updateCarrierVehicleKyc:', error);
    throw new Error('Failed to update vehicle KYC.', { cause: error });
  }
}

export async function createCarrierDriver(
  carrierUserId: number,
  payload: {
    name: string;
    phone: string;
    assignedVehicle?: string;
    city: string;
    cnicNumber: string;
    licenseNumber: string;
    licenseExpiry: string;
    cnicDoc: UploadedComplianceDoc;
    licenseDoc: UploadedComplianceDoc;
  }
) {
  try {
    const code = `DRV-${Math.floor(1000 + Math.random() * 8999)}`;
    const submittedAt = formatPktTimestamp();
    const expiryYear = payload.licenseExpiry.slice(0, 4) || payload.licenseExpiry;
    const [inserted] = await db
      .insert(drivers)
      .values({
        code,
        carrierUserId,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        licenseType: `HTV Valid · ${expiryYear}`,
        assignedVehicle: payload.assignedVehicle || 'Unassigned',
        city: payload.city,
        status: 'Available',
        cnicNumber: payload.cnicNumber.trim(),
        licenseNumber: payload.licenseNumber.trim().toUpperCase(),
        licenseExpiry: payload.licenseExpiry.trim(),
        cnicDoc: payload.cnicDoc,
        licenseDoc: payload.licenseDoc,
        kycStatus: 'Pending',
        kycSubmittedAt: submittedAt,
      })
      .returning();

    return {
      id: inserted.code,
      name: inserted.name,
      phone: inserted.phone,
      licenseType: inserted.licenseType,
      assignedVehicle: inserted.assignedVehicle,
      city: inserted.city,
      status: inserted.status,
      cnicNumber: inserted.cnicNumber,
      licenseNumber: inserted.licenseNumber,
      licenseExpiry: inserted.licenseExpiry,
      cnicDocName: inserted.cnicDoc?.name || '',
      licenseDocName: inserted.licenseDoc?.name || '',
      kycStatus: inserted.kycStatus,
      kycSubmittedAt: inserted.kycSubmittedAt,
      kycReviewedAt: inserted.kycReviewedAt,
      kycReviewedBy: inserted.kycReviewedBy,
      kycNotes: inserted.kycNotes,
    };
  } catch (error) {
    console.error('Database error in createCarrierDriver:', error);
    throw new Error('Failed to add driver.', { cause: error });
  }
}

export async function updateCarrierDriverKyc(
  carrierUserId: number,
  driverCode: string,
  payload: {
    cnicNumber: string;
    licenseNumber: string;
    licenseExpiry: string;
    cnicDoc?: UploadedComplianceDoc;
    licenseDoc?: UploadedComplianceDoc;
  }
) {
  try {
    const [existing] = await db
      .select()
      .from(drivers)
      .where(and(eq(drivers.code, driverCode), eq(drivers.carrierUserId, carrierUserId)))
      .limit(1);

    if (!existing) {
      return { ok: false as const, status: 404, error: 'Driver not found.' };
    }

    const nextCnicDoc = payload.cnicDoc ?? existing.cnicDoc;
    const nextLicenseDoc = payload.licenseDoc ?? existing.licenseDoc;

    if (!nextCnicDoc || !nextLicenseDoc) {
      return {
        ok: false as const,
        status: 400,
        error: 'Both CNIC Copy and HTV Driving License documents are required.',
      };
    }

    const expiryYear = payload.licenseExpiry.slice(0, 4) || payload.licenseExpiry;
    const [updated] = await db
      .update(drivers)
      .set({
        cnicNumber: payload.cnicNumber.trim(),
        licenseNumber: payload.licenseNumber.trim().toUpperCase(),
        licenseExpiry: payload.licenseExpiry.trim(),
        licenseType: `HTV Valid · ${expiryYear}`,
        cnicDoc: nextCnicDoc,
        licenseDoc: nextLicenseDoc,
        kycStatus: 'Pending',
        kycSubmittedAt: formatPktTimestamp(),
        kycNotes: '',
      })
      .where(eq(drivers.id, existing.id))
      .returning();

    return {
      ok: true as const,
      driver: {
        id: updated.code,
        name: updated.name,
        phone: updated.phone,
        licenseType: updated.licenseType,
        assignedVehicle: updated.assignedVehicle,
        city: updated.city,
        status: updated.status,
        cnicNumber: updated.cnicNumber,
        licenseNumber: updated.licenseNumber,
        licenseExpiry: updated.licenseExpiry,
        cnicDocName: updated.cnicDoc?.name || '',
        licenseDocName: updated.licenseDoc?.name || '',
        kycStatus: updated.kycStatus,
        kycSubmittedAt: updated.kycSubmittedAt,
        kycReviewedAt: updated.kycReviewedAt,
        kycReviewedBy: updated.kycReviewedBy,
        kycNotes: updated.kycNotes,
      },
    };
  } catch (error) {
    console.error('Database error in updateCarrierDriverKyc:', error);
    throw new Error('Failed to update driver KYC.', { cause: error });
  }
}

function formatDisruptionRecord(d: typeof shipmentDisruptions.$inferSelect) {
  return {
    id: d.code,
    category: d.category,
    severity: d.severity,
    title: d.title,
    description: d.description,
    locationLabel: d.locationLabel,
    lat: d.lat,
    lng: d.lng,
    delayMinutes: d.delayMinutes,
    status: d.status,
    proofPhoto: d.proofPhoto || null,
    telemetrySpeedKmh: d.telemetrySpeedKmh ?? 0,
    gpsDistanceDriftKm: d.gpsDistanceDriftKm ?? null,
    aiVerificationStatus: d.aiVerificationStatus || 'Pending',
    aiRiskLevel: d.aiRiskLevel || 'Pending',
    aiReasoning: d.aiReasoning || '',
    aiRedFlags: d.aiRedFlags || [],
    recommendedPenaltyPkr: d.recommendedPenaltyPkr ?? 0,
    reportedByName: d.reportedByName,
    reportedByRole: d.reportedByRole,
    createdAt: d.createdAtLabel,
    resolvedAt: d.resolvedAtLabel,
  };
}

function formatShipmentRecord(
  s: typeof shipments.$inferSelect,
  l: typeof loads.$inferSelect,
  disruptionsList: (typeof shipmentDisruptions.$inferSelect)[] = []
) {
  const sortedDisruptions = [...disruptionsList]
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'Active' ? -1 : 1;
      return b.id - a.id;
    })
    .map(formatDisruptionRecord);

  const activeAlertsCount = sortedDisruptions.filter((d) => d.status === 'Active').length;

  const contactsUnlocked = Boolean(s.contactsUnlocked);
  const fare = s.farePkr > 0 ? s.farePkr : s.bookingAmountPkr;
  const maxPenaltyCap = Math.round(fare * 0.1);
  const unverifiedDelayPenaltyPkr = Math.min(
    maxPenaltyCap,
    sortedDisruptions
      .filter((d) => d.aiVerificationStatus !== 'Verified')
      .reduce((acc, d) => acc + (d.recommendedPenaltyPkr || 0), 0)
  );
  const commissionRate = s.platformCommissionRate > 0 ? s.platformCommissionRate : 3.0;
  const commissionPkr =
    s.platformCommissionPkr > 0
      ? s.platformCommissionPkr
      : Math.round((fare * commissionRate) / 100);
  const netPayoutPkr =
    s.carrierNetPayoutPkr > 0 ? s.carrierNetPayoutPkr : fare - commissionPkr;
  const advancePkr =
    s.carrierAdvancePkr > 0 ? s.carrierAdvancePkr : Math.round((netPayoutPkr * 50) / 100);
  const balancePkr =
    s.carrierBalancePkr > 0 ? s.carrierBalancePkr : netPayoutPkr - advancePkr;
  const invoiceNum =
    s.invoiceNumber || `INV-${l.code.replace(/\D/g, '') || s.code.replace(/\D/g, '')}`;

  return {
    id: s.code,
    loadRef: l.code,
    status: s.status,
    currentStep: s.currentStep,
    progressPercent: s.progressPercent,
    eta: s.eta,
    currentCheckpoint: s.currentCheckpoint || l.currentCheckpoint || `${l.pickupCity} Dispatch Gate`,
    pickupLocation: {
      city: l.pickupCity,
      address: l.pickupAddress || `${l.pickupCity} Industrial Freight Zone`,
    },
    destination: {
      city: l.deliveryCity,
      address: l.deliveryAddress || `${l.deliveryCity} Logistics Terminal`,
    },
    corridor: l.highway || `${l.pickupCity} – ${l.deliveryCity} Highway Corridor`,
    cargo: {
      category: l.cargoCategory,
      weightTons: l.cargoWeight,
      packaging: l.truckType,
      notes: l.instructions || 'Standard commercial dock handling and digital bilty sign-off.',
    },
    carrier: {
      companyName: s.carrierCompanyName,
      city: s.carrierCity || l.pickupCity,
      dispatchPhone: maskPhoneNumber(s.carrierDispatchPhone || '042-37721904', contactsUnlocked),
      rawDispatchPhone: s.carrierDispatchPhone || '042-37721904',
      rating: '4.9',
    },
    driver: {
      name: s.driverName,
      phone: maskPhoneNumber(s.driverPhone || '0321-4491023', contactsUnlocked),
      rawPhone: s.driverPhone || '0321-4491023',
      license: s.driverLicense,
    },
    shipperContact: {
      name: l.shipperContactPerson,
      company: l.shipperBusinessName,
      phone: maskPhoneNumber(l.shipperPhone, contactsUnlocked),
      rawPhone: l.shipperPhone,
      city: l.shipperCity,
    },
    contactsUnlocked,
    escrow: {
      status: s.escrowStatus || 'Awaiting Deposit',
      contactsUnlocked,
      farePkr: fare,
      platformCommissionRate: commissionRate,
      platformCommissionPkr: commissionPkr,
      carrierNetPayoutPkr: netPayoutPkr,
      carrierAdvancePkr: advancePkr,
      carrierBalancePkr: balancePkr,
      advancePaidAt: s.advancePaidAt || '',
      balancePaidAt: s.balancePaidAt || '',
      escrowDepositedAt: s.escrowDepositedAt || '',
      escrowTxRef: s.escrowTxRef || '',
      escrowPaymentMethod: s.escrowPaymentMethod || 'Bank Transfer / Raast',
      invoiceNumber: invoiceNum,
      unverifiedDelayPenaltyPkr,
      slaGraceMinutes: 120,
      officialAccount: PAK_DISPATCHED_ESCROW_ACCOUNT,
    },
    vehicle: {
      plate: s.vehiclePlate,
      type: s.vehicleType,
    },
    bookingAmountPkr: s.bookingAmountPkr,
    pickupDate: s.pickupDate,
    expectedDeliveryDate: s.expectedDeliveryDate,
    timeline: s.timeline || [],
    activityHistory: s.activityHistory || [],
    deliveryProof: s.deliveryProof || null,
    gps: {
      currentLat: s.currentLat,
      currentLng: s.currentLng,
      originLat: s.originLat,
      originLng: s.originLng,
      destLat: s.destLat,
      destLng: s.destLng,
      speedKmh: s.speedKmh,
      headingDeg: s.headingDeg,
      source: s.gpsSource || 'Awaiting GPS Ping',
      updatedAt: s.gpsUpdatedAt || '',
      routeDistanceKm: s.routeDistanceKm,
      routeDurationMin: s.routeDurationMin,
      remainingDistanceKm: s.remainingDistanceKm,
      etaDelayMinutes: s.etaDelayMinutes,
      trail: s.gpsTrail || [],
    },
    disruptions: sortedDisruptions,
    activeAlertsCount,
    canAdvance: true,
    ownerShipperId: l.shipperUserId,
    ownerCarrierId: l.assignedCarrierUserId,
  };
}

export async function getTrackableShipmentsForUser(userId: number) {
  try {
    await ensureMarketplaceSeeded();
    const rows = await db
      .select({ shipment: shipments, load: loads })
      .from(shipments)
      .innerJoin(loads, eq(shipments.loadId, loads.id))
      .where(
        or(
          eq(loads.shipperUserId, userId),
          eq(loads.assignedCarrierUserId, userId),
          eq(loads.code, 'LD-9405'),
          eq(loads.code, 'LD-9390')
        )
      )
      .orderBy(desc(shipments.id));

    const shipmentIds = rows.map((r) => r.shipment.id);
    const allDisruptions =
      shipmentIds.length > 0
        ? await db
            .select()
            .from(shipmentDisruptions)
            .where(inArray(shipmentDisruptions.shipmentId, shipmentIds))
            .orderBy(desc(shipmentDisruptions.id))
        : [];

    const disruptionsByShipment = new Map<
      number,
      (typeof shipmentDisruptions.$inferSelect)[]
    >();
    for (const d of allDisruptions) {
      const existing = disruptionsByShipment.get(d.shipmentId) || [];
      existing.push(d);
      disruptionsByShipment.set(d.shipmentId, existing);
    }

    return rows.map(({ shipment, load }) =>
      formatShipmentRecord(shipment, load, disruptionsByShipment.get(shipment.id) || [])
    );
  } catch (error) {
    console.error('Database error in getTrackableShipmentsForUser:', error);
    throw new Error('Failed to load shipment tracking records.', { cause: error });
  }
}

export async function getShipmentByCodeOrLoad(refCode: string) {
  try {
    await ensureMarketplaceSeeded();
    const normalized = refCode.replace(/^BK-/, 'LD-');

    const joined = await db
      .select({ shipment: shipments, load: loads })
      .from(shipments)
      .innerJoin(loads, eq(shipments.loadId, loads.id))
      .where(or(eq(shipments.code, refCode), eq(loads.code, refCode), eq(loads.code, normalized)))
      .limit(1);

    if (joined.length > 0) {
      const disruptionsList = await db
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, joined[0].shipment.id))
        .orderBy(desc(shipmentDisruptions.id));
      return formatShipmentRecord(joined[0].shipment, joined[0].load, disruptionsList);
    }

    const [openLoad] = await db
      .select()
      .from(loads)
      .where(or(eq(loads.code, refCode), eq(loads.code, normalized)))
      .limit(1);

    if (!openLoad) return null;

    const isOpen = openLoad.status === 'Open for Bids';
    return {
      id: `SHP-${openLoad.code.replace(/^LD-/, '')}`,
      loadRef: openLoad.code,
      status: openLoad.status,
      currentStep: isOpen ? 1 : openLoad.status === 'Delivered' ? 5 : 3,
      progressPercent: openLoad.progressPercent || (isOpen ? 10 : 50),
      eta: isOpen ? 'Awaiting Dispatch' : 'Scheduled',
      pickupLocation: {
        city: openLoad.pickupCity,
        address: openLoad.pickupAddress || `${openLoad.pickupCity} Industrial Freight Zone`,
      },
      destination: {
        city: openLoad.deliveryCity,
        address: openLoad.deliveryAddress || `${openLoad.deliveryCity} Logistics Terminal`,
      },
      corridor: openLoad.highway || `${openLoad.pickupCity} – ${openLoad.deliveryCity} Corridor`,
      currentCheckpoint:
        openLoad.currentCheckpoint || `${openLoad.pickupCity} Dispatch Gate`,
      cargo: {
        category: openLoad.cargoCategory,
        weightTons: openLoad.cargoWeight,
        packaging: openLoad.truckType,
        notes: openLoad.instructions,
      },
      carrier: {
        companyName: openLoad.assignedCarrierName || 'Awaiting Carrier Assignment',
        city: openLoad.pickupCity,
        dispatchPhone: '042-37721904',
        rating: '4.8',
      },
      driver: {
        name: openLoad.driverName || 'Pending Dispatch',
        phone: openLoad.driverPhone || 'Assigned on booking',
        license: isOpen ? 'HTV Assigned on Dispatch' : 'HTV-PK-Verified',
      },
      vehicle: {
        plate: openLoad.vehiclePlate || 'Pending Selection',
        type: openLoad.truckType,
      },
      bookingAmountPkr: openLoad.budgetPkr,
      pickupDate: openLoad.pickupDate,
      expectedDeliveryDate: openLoad.pickupDate,
      timeline: [
        {
          step: 1,
          title: 'Booking Confirmed',
          timestamp: isOpen ? 'Awaiting Bid Acceptance' : openLoad.pickupDate,
          detail: `Load ${openLoad.code} at PKR ${openLoad.budgetPkr.toLocaleString()}.`,
        },
        {
          step: 2,
          title: 'Driver Assigned',
          timestamp: 'Pending',
          detail: 'Driver and vehicle assigned on booking confirmation.',
        },
        {
          step: 3,
          title: 'Shipment Picked Up',
          timestamp: 'Pending',
          detail: `Scheduled pickup from ${openLoad.pickupCity}.`,
        },
        {
          step: 4,
          title: 'In Transit',
          timestamp: 'Pending',
          detail: `${openLoad.pickupCity} → ${openLoad.deliveryCity}`,
        },
        {
          step: 5,
          title: 'Delivered',
          timestamp: 'Pending',
          detail: `Awaiting arrival at ${openLoad.deliveryCity}.`,
        },
      ],
      activityHistory: [
        {
          id: `EVT-${openLoad.id}`,
          time: openLoad.pickupDate,
          title: `Load ${openLoad.code} Published`,
          description: 'Open for carrier freight quotes on Pak Dispatched.',
        },
      ],
      deliveryProof: null,
      gps: {
        currentLat: null,
        currentLng: null,
        originLat: null,
        originLng: null,
        destLat: null,
        destLng: null,
        speedKmh: 0,
        headingDeg: 0,
        source: 'Awaiting Carrier Dispatch',
        updatedAt: '',
        routeDistanceKm: null,
        routeDurationMin: null,
        remainingDistanceKm: null,
        etaDelayMinutes: 0,
        trail: [],
      },
      disruptions: [],
      activeAlertsCount: 0,
      canAdvance: false,
      ownerShipperId: openLoad.shipperUserId,
      ownerCarrierId: openLoad.assignedCarrierUserId,
    };
  } catch (error) {
    console.error('Database error in getShipmentByCodeOrLoad:', error);
    throw new Error('Failed to fetch shipment details.', { cause: error });
  }
}

export async function advanceShipmentMilestone(userId: number, shipmentCode: string) {
  try {
    return await db.transaction(async (tx) => {
      const joined = await tx
        .select({ shipment: shipments, load: loads })
        .from(shipments)
        .innerJoin(loads, eq(shipments.loadId, loads.id))
        .where(or(eq(shipments.code, shipmentCode), eq(loads.code, shipmentCode)))
        .limit(1);

      if (joined.length === 0) {
        return { ok: false as const, status: 404, error: 'Shipment not found.' };
      }

      const { shipment, load } = joined[0];
      const isSeededReference = load.code === 'LD-9405' || load.code === 'LD-9390';
      const isOwner =
        load.shipperUserId === userId || load.assignedCarrierUserId === userId;

      if (!isOwner && !isSeededReference) {
        return {
          ok: false as const,
          status: 403,
          error: 'Only the shipper or assigned carrier can update this shipment.',
        };
      }

      const disruptionsList = await tx
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, shipment.id))
        .orderBy(desc(shipmentDisruptions.id));

      if (shipment.currentStep >= 5) {
        return {
          ok: true as const,
          shipment: formatShipmentRecord(shipment, load, disruptionsList),
        };
      }

      const nextStep = shipment.currentStep + 1;
      const isNowDelivered = nextStep === 5;
      const nowStamp = formatPktTimestamp();
      const nextCheckpoint = isNowDelivered
        ? `Delivered · ${load.deliveryCity} Terminal`
        : nextStep === 3
        ? `Departed ${load.pickupCity} Terminal`
        : `${load.pickupCity} – ${load.deliveryCity} Highway Transit`;

      const nextTimeline = (shipment.timeline || []).map((t) =>
        t.step <= nextStep && (t.timestamp === 'Pending' || t.step === nextStep)
          ? { ...t, timestamp: nowStamp }
          : t
      );

      const nextActivity = [
        {
          id: `EVT-${Date.now()}`,
          time: nowStamp,
          title: isNowDelivered
            ? `Delivery Confirmed at ${load.deliveryCity}`
            : `Milestone ${nextStep} Completed`,
          description: isNowDelivered
            ? 'Signed digital bilty logged and warehouse receipt recorded.'
            : `Shipment checkpoint updated to: ${nextCheckpoint}.`,
        },
        ...(shipment.activityHistory || []),
      ];

      const nextDeliveryProof = isNowDelivered
        ? {
            biltyRef: `BLT-${load.code.replace(/\D/g, '') || '77400'}`,
            receivedBy: `${load.deliveryCity} Receiving Supervisor`,
            signedAt: nowStamp,
            condition: 'Full consignment delivered intact',
          }
        : shipment.deliveryProof;

      const [updatedShipment] = await tx
        .update(shipments)
        .set({
          currentStep: nextStep,
          status: isNowDelivered ? 'Delivered' : 'In Transit',
          currentCheckpoint: nextCheckpoint,
          progressPercent: isNowDelivered ? 100 : Math.min(90, nextStep * 20),
          eta: isNowDelivered ? 'Delivered' : shipment.eta,
          remainingDistanceKm: isNowDelivered ? 0 : shipment.remainingDistanceKm,
          timeline: nextTimeline,
          activityHistory: nextActivity,
          deliveryProof: nextDeliveryProof,
        })
        .where(eq(shipments.id, shipment.id))
        .returning();

      const [updatedLoad] = await tx
        .update(loads)
        .set({
          status: isNowDelivered ? 'Delivered' : 'In Transit',
          currentCheckpoint: nextCheckpoint,
          progressPercent: isNowDelivered ? 100 : Math.min(90, nextStep * 20),
          deliveredAt: isNowDelivered ? nowStamp : load.deliveredAt,
        })
        .where(eq(loads.id, load.id))
        .returning();

      return {
        ok: true as const,
        shipment: formatShipmentRecord(updatedShipment, updatedLoad, disruptionsList),
      };
    });
  } catch (error) {
    console.error('Database error in advanceShipmentMilestone:', error);
    throw new Error('Failed to update shipment milestone.', { cause: error });
  }
}

export async function updateShipmentGpsTelemetry(
  user: { id: number; isAdmin: boolean },
  shipmentCode: string,
  payload: {
    lat: number;
    lng: number;
    speedKmh?: number;
    headingDeg?: number;
    checkpoint?: string;
    source?: string;
    remainingDistanceKm?: number;
    routeDistanceKm?: number;
    routeDurationMin?: number;
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const normalized = shipmentCode.replace(/^BK-/, 'LD-');
      const joined = await tx
        .select({ shipment: shipments, load: loads })
        .from(shipments)
        .innerJoin(loads, eq(shipments.loadId, loads.id))
        .where(
          or(
            eq(shipments.code, shipmentCode),
            eq(loads.code, shipmentCode),
            eq(loads.code, normalized)
          )
        )
        .limit(1);

      if (joined.length === 0) {
        return { ok: false as const, status: 404, error: 'Shipment not found.' };
      }

      const { shipment, load } = joined[0];
      const isSeededReference = load.code === 'LD-9405' || load.code === 'LD-9390';
      const isAuthorized =
        user.isAdmin || load.assignedCarrierUserId === user.id || isSeededReference;

      if (!isAuthorized) {
        return {
          ok: false as const,
          status: 403,
          error: 'Only the assigned carrier or platform admin can push live GPS telemetry.',
        };
      }

      if (shipment.status === 'Delivered' || shipment.currentStep >= 5) {
        return {
          ok: false as const,
          status: 400,
          error: 'Shipment is already delivered; GPS tracking session is archived.',
        };
      }

      const disruptionsList = await tx
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, shipment.id))
        .orderBy(desc(shipmentDisruptions.id));

      const nowStamp = formatPktTimestamp();
      const cleanSpeed = Math.max(0, Math.min(140, Math.round(payload.speedKmh ?? 64)));
      const cleanHeading = Math.max(0, Math.min(359, Math.round(payload.headingDeg ?? 0)));
      const cleanSource = (payload.source || 'Live GPS Telemetry').slice(0, 60);
      const nextCheckpoint =
        (payload.checkpoint || '').trim() ||
        shipment.currentCheckpoint ||
        `${load.pickupCity} – ${load.deliveryCity} Corridor`;

      const routeDist =
        typeof payload.routeDistanceKm === 'number' && payload.routeDistanceKm > 0
          ? payload.routeDistanceKm
          : shipment.routeDistanceKm;
      const routeDur =
        typeof payload.routeDurationMin === 'number' && payload.routeDurationMin > 0
          ? Math.round(payload.routeDurationMin)
          : shipment.routeDurationMin;

      let remainingKm: number | null =
        typeof payload.remainingDistanceKm === 'number' && payload.remainingDistanceKm >= 0
          ? Math.round(payload.remainingDistanceKm * 10) / 10
          : null;

      if (
        remainingKm === null &&
        typeof shipment.destLat === 'number' &&
        typeof shipment.destLng === 'number'
      ) {
        remainingKm = haversineKm(payload.lat, payload.lng, shipment.destLat, shipment.destLng);
      }

      let nextProgress = shipment.progressPercent;
      if (typeof routeDist === 'number' && routeDist > 0 && typeof remainingKm === 'number') {
        const computed = Math.round(((routeDist - remainingKm) / routeDist) * 100);
        nextProgress = Math.max(15, Math.min(96, computed));
      }

      const nextEta = buildDynamicEtaText({
        status: shipment.status,
        remainingDistanceKm: remainingKm,
        routeDistanceKm: routeDist,
        routeDurationMin: routeDur,
        speedKmh: cleanSpeed,
        etaDelayMinutes: shipment.etaDelayMinutes,
        progressPercent: nextProgress,
        fallbackEta: shipment.eta,
      });

      const newPoint: GpsTrailPoint = {
        lat: Number(payload.lat.toFixed(6)),
        lng: Number(payload.lng.toFixed(6)),
        speedKmh: cleanSpeed,
        checkpoint: nextCheckpoint,
        source: cleanSource,
        timestamp: nowStamp,
      };

      const nextTrail = [...(shipment.gpsTrail || []), newPoint].slice(-40);
      const checkpointChanged =
        nextCheckpoint !== shipment.currentCheckpoint || (shipment.gpsTrail || []).length === 0;

      const nextActivity = checkpointChanged
        ? [
            {
              id: `EVT-GPS-${Date.now()}`,
              time: nowStamp,
              title: `GPS Telemetry Ping · ${nextCheckpoint}`,
              description: `${cleanSource} (${newPoint.lat.toFixed(4)}, ${newPoint.lng.toFixed(
                4
              )}) at ${cleanSpeed} km/h.${
                remainingKm !== null ? ` ~${remainingKm} km remaining.` : ''
              }`,
            },
            ...(shipment.activityHistory || []),
          ]
        : shipment.activityHistory || [];

      const [updatedShipment] = await tx
        .update(shipments)
        .set({
          currentLat: newPoint.lat,
          currentLng: newPoint.lng,
          speedKmh: cleanSpeed,
          headingDeg: cleanHeading,
          gpsSource: cleanSource,
          gpsUpdatedAt: nowStamp,
          currentCheckpoint: nextCheckpoint,
          progressPercent: nextProgress,
          routeDistanceKm: routeDist,
          routeDurationMin: routeDur,
          remainingDistanceKm: remainingKm,
          eta: nextEta,
          gpsTrail: nextTrail,
          activityHistory: nextActivity,
        })
        .where(eq(shipments.id, shipment.id))
        .returning();

      const [updatedLoad] = await tx
        .update(loads)
        .set({
          currentCheckpoint: nextCheckpoint,
          progressPercent: nextProgress,
        })
        .where(eq(loads.id, load.id))
        .returning();

      return {
        ok: true as const,
        shipment: formatShipmentRecord(updatedShipment, updatedLoad, disruptionsList),
      };
    });
  } catch (error) {
    console.error('Database error in updateShipmentGpsTelemetry:', error);
    throw new Error('Failed to update shipment GPS telemetry.', { cause: error });
  }
}

export async function syncShipmentRouteMetrics(
  user: { id: number; isAdmin: boolean },
  shipmentCode: string,
  payload: {
    originLat?: number;
    originLng?: number;
    destLat?: number;
    destLng?: number;
    routeDistanceKm: number;
    routeDurationMin: number;
  }
) {
  try {
    const normalized = shipmentCode.replace(/^BK-/, 'LD-');
    const joined = await db
      .select({ shipment: shipments, load: loads })
      .from(shipments)
      .innerJoin(loads, eq(shipments.loadId, loads.id))
      .where(
        or(
          eq(shipments.code, shipmentCode),
          eq(loads.code, shipmentCode),
          eq(loads.code, normalized)
        )
      )
      .limit(1);

    if (joined.length === 0) {
      return { ok: false as const, status: 404, error: 'Shipment not found.' };
    }

    const { shipment, load } = joined[0];
    const isSeededReference = load.code === 'LD-9405' || load.code === 'LD-9390';
    const isAuthorized =
      user.isAdmin ||
      load.shipperUserId === user.id ||
      load.assignedCarrierUserId === user.id ||
      isSeededReference;

    if (!isAuthorized) {
      return { ok: false as const, status: 403, error: 'Unauthorized shipment access.' };
    }

    const destLat = typeof payload.destLat === 'number' ? payload.destLat : shipment.destLat;
    const destLng = typeof payload.destLng === 'number' ? payload.destLng : shipment.destLng;

    let remainingKm = shipment.remainingDistanceKm;
    if (
      typeof shipment.currentLat === 'number' &&
      typeof shipment.currentLng === 'number' &&
      typeof destLat === 'number' &&
      typeof destLng === 'number'
    ) {
      remainingKm = haversineKm(shipment.currentLat, shipment.currentLng, destLat, destLng);
    } else if (remainingKm === null || remainingKm === undefined) {
      const doneFraction = Math.min(0.95, Math.max(0.1, (shipment.progressPercent || 25) / 100));
      remainingKm = Math.round(payload.routeDistanceKm * (1 - doneFraction) * 10) / 10;
    }

    const nextEta = buildDynamicEtaText({
      status: shipment.status,
      remainingDistanceKm: remainingKm,
      routeDistanceKm: payload.routeDistanceKm,
      routeDurationMin: payload.routeDurationMin,
      speedKmh: shipment.speedKmh,
      etaDelayMinutes: shipment.etaDelayMinutes,
      progressPercent: shipment.progressPercent,
      fallbackEta: shipment.eta,
    });

    const [updatedShipment] = await db
      .update(shipments)
      .set({
        originLat: typeof payload.originLat === 'number' ? payload.originLat : shipment.originLat,
        originLng: typeof payload.originLng === 'number' ? payload.originLng : shipment.originLng,
        destLat,
        destLng,
        routeDistanceKm: Math.round(payload.routeDistanceKm * 10) / 10,
        routeDurationMin: Math.round(payload.routeDurationMin),
        remainingDistanceKm: remainingKm,
        eta: nextEta,
      })
      .where(eq(shipments.id, shipment.id))
      .returning();

    const disruptionsList = await db
      .select()
      .from(shipmentDisruptions)
      .where(eq(shipmentDisruptions.shipmentId, shipment.id))
      .orderBy(desc(shipmentDisruptions.id));

    return {
      ok: true as const,
      shipment: formatShipmentRecord(updatedShipment, load, disruptionsList),
    };
  } catch (error) {
    console.error('Database error in syncShipmentRouteMetrics:', error);
    throw new Error('Failed to sync route telemetry.', { cause: error });
  }
}

export async function createShipmentDisruption(
  user: {
    id: number;
    isAdmin: boolean;
    accountType: string | null;
    contactPerson: string;
    companyName: string;
  },
  shipmentCode: string,
  payload: {
    category: string;
    severity: string;
    title: string;
    description: string;
    locationLabel: string;
    lat?: number | null;
    lng?: number | null;
    deviceSpeedKmh?: number | null;
    delayMinutes: number;
    proofPhoto?: {
      name: string;
      sizeKb: number;
      mimeType: string;
      dataUrl: string;
      captureMode: string;
      capturedAt: string;
    } | null;
  }
) {
  try {
    const normalized = shipmentCode.replace(/^BK-/, 'LD-');
    const preJoined = await db
      .select({ shipment: shipments, load: loads })
      .from(shipments)
      .innerJoin(loads, eq(shipments.loadId, loads.id))
      .where(
        or(
          eq(shipments.code, shipmentCode),
          eq(loads.code, shipmentCode),
          eq(loads.code, normalized)
        )
      )
      .limit(1);

    if (preJoined.length === 0) {
      return { ok: false as const, status: 404, error: 'Shipment not found.' };
    }

    const { shipment: preShipment, load: preLoad } = preJoined[0];
    const isSeededReference = preLoad.code === 'LD-9405' || preLoad.code === 'LD-9390';
    const isAuthorized =
      user.isAdmin ||
      preLoad.shipperUserId === user.id ||
      preLoad.assignedCarrierUserId === user.id ||
      isSeededReference;

    if (!isAuthorized) {
      return {
        ok: false as const,
        status: 403,
        error: 'Only the shipper, assigned carrier, or admin can report route disruptions.',
      };
    }

    const nowStamp = formatPktTimestamp();
    const delayMin = Math.max(0, Math.min(1440, Math.round(payload.delayMinutes)));
    const farePkr =
      preShipment.farePkr > 0 ? preShipment.farePkr : preShipment.bookingAmountPkr;

    let storedProof: DisruptionProofPhoto | null = null;
    const duplicatePhotoAlerts: string[] = [];

    if (payload.proofPhoto?.dataUrl) {
      const sha256 = crypto
        .createHash('sha256')
        .update(payload.proofPhoto.dataUrl)
        .digest('hex');

      storedProof = {
        name: payload.proofPhoto.name,
        sizeKb: payload.proofPhoto.sizeKb,
        mimeType: payload.proofPhoto.mimeType,
        dataUrl: payload.proofPhoto.dataUrl,
        captureMode: payload.proofPhoto.captureMode || 'file_camera',
        capturedAt: payload.proofPhoto.capturedAt || nowStamp,
        sha256,
      };

      const dupMatches = await db
        .select({
          code: shipmentDisruptions.code,
          shipmentId: shipmentDisruptions.shipmentId,
        })
        .from(shipmentDisruptions)
        .where(sql`${shipmentDisruptions.proofPhoto}->>'sha256' = ${sha256}`)
        .limit(5);

      for (const dup of dupMatches) {
        duplicatePhotoAlerts.push(
          `Identical photo already submitted in alert ${dup.code} (Shipment #${dup.shipmentId}).`
        );
      }
    }

    const speedFromDevice =
      typeof payload.deviceSpeedKmh === 'number' && !Number.isNaN(payload.deviceSpeedKmh)
        ? Math.max(0, Math.round(payload.deviceSpeedKmh))
        : null;
    const effectiveSpeed =
      speedFromDevice !== null
        ? Math.max(speedFromDevice, preShipment.speedKmh || 0)
        : preShipment.speedKmh || 0;

    let gpsDriftKm: number | null = null;
    if (
      typeof payload.lat === 'number' &&
      typeof payload.lng === 'number' &&
      typeof preShipment.currentLat === 'number' &&
      typeof preShipment.currentLng === 'number'
    ) {
      gpsDriftKm =
        Math.round(
          haversineKm(payload.lat, payload.lng, preShipment.currentLat, preShipment.currentLng) *
            10
        ) / 10;
    }

    const baseRedFlags: string[] = [...duplicatePhotoAlerts];
    if (!storedProof) {
      baseRedFlags.push('No live camera proof photo attached.');
    } else if (storedProof.captureMode !== 'live_camera') {
      baseRedFlags.push('Uploaded from device camera/picker instead of live in-app camera.');
    }
    if (
      effectiveSpeed > 20 &&
      (payload.category === 'Mechanical Inspection' ||
        payload.category === 'Highway Closure' ||
        payload.category === 'Toll / Customs Hold')
    ) {
      baseRedFlags.push(
        `Telemetry shows truck moving at ${effectiveSpeed} km/h while stationary disruption reported.`
      );
    }
    if (typeof gpsDriftKm === 'number' && gpsDriftKm > 25) {
      baseRedFlags.push(
        `Reported GPS is ${gpsDriftKm} km away from truck's active GPS telemetry.`
      );
    }

    let aiVerificationStatus = storedProof ? 'Pending AI Review' : 'No Proof';
    let aiRiskLevel = baseRedFlags.length > 0 ? 'High' : 'Medium';
    let aiReasoning = storedProof
      ? 'Live photo and telemetry locked. Configure GEMINI_API_KEY in Settings > Secrets to run automated AI visual inspection.'
      : 'No proof photo was submitted. Delay remains unverified under SLA penalty rules.';
    let aiRedFlags: string[] = [...baseRedFlags];

    if (isGeminiConfigured()) {
      try {
        const aiAudit = await inspectDisruptionProofWithAi({
          shipmentCode: preShipment.code,
          corridor:
            preLoad.highway || `${preLoad.pickupCity} – ${preLoad.deliveryCity} Corridor`,
          category: payload.category,
          severity: payload.severity,
          title: payload.title.trim(),
          description: payload.description.trim(),
          locationLabel: payload.locationLabel.trim(),
          delayMinutes: delayMin,
          telemetrySpeedKmh: effectiveSpeed,
          gpsDistanceDriftKm: gpsDriftKm,
          captureMode: storedProof?.captureMode || 'none',
          duplicatePhotoAlerts,
          proofPhoto: storedProof,
        });

        aiVerificationStatus = aiAudit.verificationStatus;
        aiRiskLevel = aiAudit.riskLevel;
        aiReasoning = `${aiAudit.reasoning} (Visual: ${aiAudit.visualEvidenceDetected})`;
        aiRedFlags = Array.from(new Set([...baseRedFlags, ...(aiAudit.redFlags || [])]));
      } catch (aiErr) {
        console.error('Auto AI disruption audit error:', aiErr);
        aiVerificationStatus = 'AI Error';
        aiReasoning =
          aiErr instanceof Error
            ? `AI inspection failed: ${aiErr.message}`
            : 'AI inspection could not complete.';
      }
    }

    const recommendedPenaltyPkr = computeUnverifiedDelayPenaltyPkr({
      farePkr,
      delayMinutes: delayMin,
      verificationStatus: aiVerificationStatus,
    });

    const txResult = await db.transaction(async (tx) => {
      const alertCode = `ALT-${Math.floor(10000 + Math.random() * 89999)}`;
      const reporterName =
        user.companyName || user.contactPerson || 'Verified Dispatch Partner';
      const reporterRole = user.isAdmin ? 'admin' : user.accountType || 'carrier';

      await tx.insert(shipmentDisruptions).values({
        code: alertCode,
        shipmentId: preShipment.id,
        reportedByUserId: user.id,
        reportedByName: reporterName,
        reportedByRole: reporterRole,
        category: payload.category,
        severity: payload.severity,
        title: payload.title.trim(),
        description: payload.description.trim(),
        locationLabel: payload.locationLabel.trim(),
        lat: typeof payload.lat === 'number' ? payload.lat : preShipment.currentLat,
        lng: typeof payload.lng === 'number' ? payload.lng : preShipment.currentLng,
        delayMinutes: delayMin,
        status: 'Active',
        proofPhoto: storedProof,
        telemetrySpeedKmh: effectiveSpeed,
        gpsDistanceDriftKm: gpsDriftKm,
        aiVerificationStatus,
        aiRiskLevel,
        aiReasoning,
        aiRedFlags,
        recommendedPenaltyPkr,
        createdAtLabel: nowStamp,
        resolvedAtLabel: '',
      });

      const disruptionsList = await tx
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, preShipment.id))
        .orderBy(desc(shipmentDisruptions.id));

      const totalDelayMinutes = disruptionsList
        .filter((d) => d.status === 'Active')
        .reduce((acc, d) => acc + (d.delayMinutes || 0), 0);

      const nextEta = buildDynamicEtaText({
        status: preShipment.status,
        remainingDistanceKm: preShipment.remainingDistanceKm,
        routeDistanceKm: preShipment.routeDistanceKm,
        routeDurationMin: preShipment.routeDurationMin,
        speedKmh: preShipment.speedKmh,
        etaDelayMinutes: totalDelayMinutes,
        progressPercent: preShipment.progressPercent,
        fallbackEta: preShipment.eta,
      });

      const nextActivity = [
        {
          id: `EVT-ALT-${Date.now()}`,
          time: nowStamp,
          title: `${payload.severity} Disruption Alert (${aiVerificationStatus}): ${payload.title.trim()}`,
          description: `${payload.category} at ${payload.locationLabel.trim()} (+${delayMin} min delay · Speed ${effectiveSpeed} km/h). ${payload.description.trim()}`,
        },
        ...(preShipment.activityHistory || []),
      ];

      const [updatedShipment] = await tx
        .update(shipments)
        .set({
          etaDelayMinutes: totalDelayMinutes,
          eta: nextEta,
          activityHistory: nextActivity,
        })
        .where(eq(shipments.id, preShipment.id))
        .returning();

      return {
        ok: true as const,
        shipment: formatShipmentRecord(updatedShipment, preLoad, disruptionsList),
        alertCode,
        load: preLoad,
        reporterName,
      };
    });

    // Best-effort email alert to counterparty on High / Critical disruptions
    if (payload.severity === 'High' || payload.severity === 'Critical') {
      const targetUserId =
        txResult.load.shipperUserId === user.id
          ? txResult.load.assignedCarrierUserId
          : txResult.load.shipperUserId;

      if (targetUserId && targetUserId !== user.id) {
        const [recipient] = await db
          .select()
          .from(users)
          .where(eq(users.id, targetUserId))
          .limit(1);

        if (recipient?.email) {
          sendDisruptionAlertEmail({
            toEmail: recipient.email,
            recipientName: recipient.contactPerson || recipient.companyName || 'Dispatch Partner',
            shipmentCode: txResult.shipment.id,
            routeLabel: `${txResult.load.pickupCity} → ${txResult.load.deliveryCity}`,
            severity: payload.severity,
            category: payload.category,
            title: payload.title.trim(),
            description: payload.description.trim(),
            locationLabel: payload.locationLabel.trim(),
            delayMinutes: delayMin,
            reportedByName: txResult.reporterName,
          }).catch((err) => console.error('Disruption email error:', err));
        }
      }
    }

    return { ok: true as const, shipment: txResult.shipment, alertCode: txResult.alertCode };
  } catch (error) {
    console.error('Database error in createShipmentDisruption:', error);
    throw new Error('Failed to create route disruption alert.', { cause: error });
  }
}

export async function runAiDisruptionAudit(
  user: { id: number; isAdmin: boolean },
  shipmentCode: string,
  alertCode: string
) {
  const normalized = shipmentCode.replace(/^BK-/, 'LD-');
  const joined = await db
    .select({ shipment: shipments, load: loads })
    .from(shipments)
    .innerJoin(loads, eq(shipments.loadId, loads.id))
    .where(
      or(
        eq(shipments.code, shipmentCode),
        eq(loads.code, shipmentCode),
        eq(loads.code, normalized)
      )
    )
    .limit(1);

  if (joined.length === 0) {
    return { ok: false as const, status: 404, error: 'Shipment not found.' };
  }

  const { shipment, load } = joined[0];
  const isSeededReference = load.code === 'LD-9405' || load.code === 'LD-9390';
  const isAuthorized =
    user.isAdmin ||
    load.shipperUserId === user.id ||
    load.assignedCarrierUserId === user.id ||
    isSeededReference;

  if (!isAuthorized) {
    return {
      ok: false as const,
      status: 403,
      error: 'You are not authorized to audit disruptions on this shipment.',
    };
  }

  const [targetAlert] = await db
    .select()
    .from(shipmentDisruptions)
    .where(
      and(
        eq(shipmentDisruptions.shipmentId, shipment.id),
        eq(shipmentDisruptions.code, alertCode)
      )
    )
    .limit(1);

  if (!targetAlert) {
    return { ok: false as const, status: 404, error: 'Disruption alert not found.' };
  }

  const duplicatePhotoAlerts: string[] = [];
  if (targetAlert.proofPhoto?.sha256) {
    const dupMatches = await db
      .select({
        code: shipmentDisruptions.code,
        shipmentId: shipmentDisruptions.shipmentId,
      })
      .from(shipmentDisruptions)
      .where(
        and(
          ne(shipmentDisruptions.id, targetAlert.id),
          sql`${shipmentDisruptions.proofPhoto}->>'sha256' = ${targetAlert.proofPhoto.sha256}`
        )
      )
      .limit(5);

    for (const dup of dupMatches) {
      duplicatePhotoAlerts.push(
        `Identical photo already submitted in alert ${dup.code} (Shipment #${dup.shipmentId}).`
      );
    }
  }

  const aiAudit = await inspectDisruptionProofWithAi({
    shipmentCode: shipment.code,
    corridor: load.highway || `${load.pickupCity} – ${load.deliveryCity} Corridor`,
    category: targetAlert.category,
    severity: targetAlert.severity,
    title: targetAlert.title,
    description: targetAlert.description,
    locationLabel: targetAlert.locationLabel,
    delayMinutes: targetAlert.delayMinutes,
    telemetrySpeedKmh: targetAlert.telemetrySpeedKmh,
    gpsDistanceDriftKm: targetAlert.gpsDistanceDriftKm,
    captureMode: targetAlert.proofPhoto?.captureMode || 'none',
    duplicatePhotoAlerts,
    proofPhoto: targetAlert.proofPhoto || null,
  });

  const mergedFlags = Array.from(
    new Set([...duplicatePhotoAlerts, ...(aiAudit.redFlags || [])])
  );
  const farePkr = shipment.farePkr > 0 ? shipment.farePkr : shipment.bookingAmountPkr;
  const recommendedPenaltyPkr = computeUnverifiedDelayPenaltyPkr({
    farePkr,
    delayMinutes: targetAlert.delayMinutes,
    verificationStatus: aiAudit.verificationStatus,
  });

  await db
    .update(shipmentDisruptions)
    .set({
      aiVerificationStatus: aiAudit.verificationStatus,
      aiRiskLevel: aiAudit.riskLevel,
      aiReasoning: `${aiAudit.reasoning} (Visual: ${aiAudit.visualEvidenceDetected})`,
      aiRedFlags: mergedFlags,
      recommendedPenaltyPkr,
    })
    .where(eq(shipmentDisruptions.id, targetAlert.id));

  const disruptionsList = await db
    .select()
    .from(shipmentDisruptions)
    .where(eq(shipmentDisruptions.shipmentId, shipment.id))
    .orderBy(desc(shipmentDisruptions.id));

  return {
    ok: true as const,
    shipment: formatShipmentRecord(shipment, load, disruptionsList),
    audit: aiAudit,
  };
}

export async function resolveShipmentDisruption(
  user: { id: number; isAdmin: boolean; companyName: string; contactPerson: string },
  shipmentCode: string,
  alertCode: string
) {
  try {
    return await db.transaction(async (tx) => {
      const normalized = shipmentCode.replace(/^BK-/, 'LD-');
      const joined = await tx
        .select({ shipment: shipments, load: loads })
        .from(shipments)
        .innerJoin(loads, eq(shipments.loadId, loads.id))
        .where(
          or(
            eq(shipments.code, shipmentCode),
            eq(loads.code, shipmentCode),
            eq(loads.code, normalized)
          )
        )
        .limit(1);

      if (joined.length === 0) {
        return { ok: false as const, status: 404, error: 'Shipment not found.' };
      }

      const { shipment, load } = joined[0];
      const isSeededReference = load.code === 'LD-9405' || load.code === 'LD-9390';
      const isAuthorized =
        user.isAdmin ||
        load.shipperUserId === user.id ||
        load.assignedCarrierUserId === user.id ||
        isSeededReference;

      if (!isAuthorized) {
        return {
          ok: false as const,
          status: 403,
          error: 'Only the shipper, assigned carrier, or admin can resolve disruption alerts.',
        };
      }

      const [targetAlert] = await tx
        .select()
        .from(shipmentDisruptions)
        .where(
          and(
            eq(shipmentDisruptions.shipmentId, shipment.id),
            eq(shipmentDisruptions.code, alertCode)
          )
        )
        .limit(1);

      if (!targetAlert) {
        return { ok: false as const, status: 404, error: 'Disruption alert not found.' };
      }

      const nowStamp = formatPktTimestamp();
      if (targetAlert.status !== 'Resolved') {
        await tx
          .update(shipmentDisruptions)
          .set({ status: 'Resolved', resolvedAtLabel: nowStamp })
          .where(eq(shipmentDisruptions.id, targetAlert.id));
      }

      const disruptionsList = await tx
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, shipment.id))
        .orderBy(desc(shipmentDisruptions.id));

      const totalDelayMinutes = disruptionsList
        .filter((d) => d.status === 'Active')
        .reduce((acc, d) => acc + (d.delayMinutes || 0), 0);

      const nextEta = buildDynamicEtaText({
        status: shipment.status,
        remainingDistanceKm: shipment.remainingDistanceKm,
        routeDistanceKm: shipment.routeDistanceKm,
        routeDurationMin: shipment.routeDurationMin,
        speedKmh: shipment.speedKmh,
        etaDelayMinutes: totalDelayMinutes,
        progressPercent: shipment.progressPercent,
        fallbackEta: shipment.eta,
      });

      const resolver = user.companyName || user.contactPerson || 'Dispatch Control';
      const nextActivity = [
        {
          id: `EVT-RES-${Date.now()}`,
          time: nowStamp,
          title: `Disruption Cleared: ${targetAlert.title}`,
          description: `Marked resolved by ${resolver}. Corridor ETA recalculated.`,
        },
        ...(shipment.activityHistory || []),
      ];

      const [updatedShipment] = await tx
        .update(shipments)
        .set({
          etaDelayMinutes: totalDelayMinutes,
          eta: nextEta,
          activityHistory: nextActivity,
        })
        .where(eq(shipments.id, shipment.id))
        .returning();

      return {
        ok: true as const,
        shipment: formatShipmentRecord(updatedShipment, load, disruptionsList),
      };
    });
  } catch (error) {
    console.error('Database error in resolveShipmentDisruption:', error);
    throw new Error('Failed to resolve disruption alert.', { cause: error });
  }
}

export async function getUserComplaintsFromDb(userId: number) {
  try {
    const rows = await db
      .select()
      .from(complaints)
      .where(eq(complaints.userId, userId))
      .orderBy(desc(complaints.id));

    return rows.map((c) => ({
      id: c.code,
      userId: c.userId,
      accountType: c.accountType,
      submittedBy: c.submittedBy,
      organizationName: c.organizationName,
      category: c.category,
      subject: c.subject,
      description: c.description,
      relatedShipmentId: c.relatedShipmentId,
      priority: c.priority,
      status: c.status,
      submittedAt: c.submittedAt,
      attachment: c.attachment,
      timeline: c.timeline,
      replies: c.replies,
    }));
  } catch (error) {
    console.error('Database error in getUserComplaintsFromDb:', error);
    throw new Error('Failed to fetch complaints.', { cause: error });
  }
}

export async function createComplaintInDb(
  user: {
    id: number;
    accountType: string;
    contactPerson: string;
    companyName: string;
  },
  payload: {
    category: string;
    subject: string;
    description: string;
    relatedShipmentId: string;
    priority: string;
    attachment: ComplaintAttachment | null;
  }
) {
  try {
    const now = formatPktTimestamp();
    const code = `CMP-${Math.floor(10000 + Math.random() * 89999)}`;
    const timeline: ComplaintTimelineEntry[] = [
      {
        status: 'Submitted',
        time: now,
        note: 'Complaint submitted via Pak Dispatched Support Center.',
      },
    ];
    const replies: ComplaintReply[] = [
      {
        id: `REP-S-${Date.now()}`,
        senderType: 'support',
        senderName:
          user.accountType === 'carrier' ? 'Carrier Support Desk' : 'Shipper Support Desk',
        time: now,
        message:
          'Your support ticket has been recorded with status "Submitted". Our dispatch coordinator will review the details shortly.',
      },
    ];

    const [inserted] = await db
      .insert(complaints)
      .values({
        code,
        userId: user.id,
        accountType: user.accountType,
        submittedBy: user.contactPerson || 'Account Holder',
        organizationName: user.companyName || 'Organization',
        category: payload.category,
        subject: payload.subject.trim(),
        description: payload.description.trim(),
        relatedShipmentId: payload.relatedShipmentId.trim().toUpperCase(),
        priority: payload.priority,
        status: 'Submitted',
        submittedAt: now,
        attachment: payload.attachment || null,
        timeline,
        replies,
      })
      .returning();

    return {
      id: inserted.code,
      userId: inserted.userId,
      accountType: inserted.accountType,
      submittedBy: inserted.submittedBy,
      organizationName: inserted.organizationName,
      category: inserted.category,
      subject: inserted.subject,
      description: inserted.description,
      relatedShipmentId: inserted.relatedShipmentId,
      priority: inserted.priority,
      status: inserted.status,
      submittedAt: inserted.submittedAt,
      attachment: inserted.attachment,
      timeline: inserted.timeline,
      replies: inserted.replies,
    };
  } catch (error) {
    console.error('Database error in createComplaintInDb:', error);
    throw new Error('Failed to create support complaint.', { cause: error });
  }
}

export async function addComplaintReplyInDb(
  userId: number,
  senderName: string,
  complaintCode: string,
  message: string
) {
  try {
    const [target] = await db
      .select()
      .from(complaints)
      .where(and(eq(complaints.code, complaintCode), eq(complaints.userId, userId)))
      .limit(1);

    if (!target) return null;

    const now = formatPktTimestamp();
    const shouldAdvance =
      target.status === 'Waiting for User' || target.status === 'Submitted';
    const nextStatus =
      target.status === 'Waiting for User'
        ? 'In Progress'
        : target.status === 'Submitted'
        ? 'Under Review'
        : target.status;

    const nextTimeline = shouldAdvance
      ? [
          ...(target.timeline || []),
          {
            status: nextStatus,
            time: now,
            note: `Follow-up details received from ${target.accountType} account.`,
          },
        ]
      : target.timeline || [];

    const nextReplies: ComplaintReply[] = [
      ...(target.replies || []),
      {
        id: `REP-U-${Date.now()}`,
        senderType: 'user',
        senderName,
        time: now,
        message: message.trim(),
      },
      {
        id: `REP-D-${Date.now() + 1}`,
        senderType: 'support',
        senderName: 'Support Coordinator',
        time: now,
        message: 'Your follow-up message has been logged to this ticket.',
      },
    ];

    const [updated] = await db
      .update(complaints)
      .set({
        status: nextStatus,
        timeline: nextTimeline,
        replies: nextReplies,
      })
      .where(eq(complaints.id, target.id))
      .returning();

    return {
      id: updated.code,
      userId: updated.userId,
      accountType: updated.accountType,
      submittedBy: updated.submittedBy,
      organizationName: updated.organizationName,
      category: updated.category,
      subject: updated.subject,
      description: updated.description,
      relatedShipmentId: updated.relatedShipmentId,
      priority: updated.priority,
      status: updated.status,
      submittedAt: updated.submittedAt,
      attachment: updated.attachment,
      timeline: updated.timeline,
      replies: updated.replies,
    };
  } catch (error) {
    console.error('Database error in addComplaintReplyInDb:', error);
    throw new Error('Failed to post reply to complaint.', { cause: error });
  }
}

export async function updateComplaintStatusInDb(
  userId: number,
  complaintCode: string,
  nextStatus: string,
  note?: string
) {
  try {
    const [target] = await db
      .select()
      .from(complaints)
      .where(and(eq(complaints.code, complaintCode), eq(complaints.userId, userId)))
      .limit(1);

    if (!target) return null;

    const now = formatPktTimestamp();
    const nextTimeline: ComplaintTimelineEntry[] = [
      ...(target.timeline || []),
      {
        status: nextStatus,
        time: now,
        note: note || `Status updated to ${nextStatus}.`,
      },
    ];

    const [updated] = await db
      .update(complaints)
      .set({
        status: nextStatus,
        timeline: nextTimeline,
      })
      .where(eq(complaints.id, target.id))
      .returning();

    return {
      id: updated.code,
      userId: updated.userId,
      accountType: updated.accountType,
      submittedBy: updated.submittedBy,
      organizationName: updated.organizationName,
      category: updated.category,
      subject: updated.subject,
      description: updated.description,
      relatedShipmentId: updated.relatedShipmentId,
      priority: updated.priority,
      status: updated.status,
      submittedAt: updated.submittedAt,
      attachment: updated.attachment,
      timeline: updated.timeline,
      replies: updated.replies,
    };
  } catch (error) {
    console.error('Database error in updateComplaintStatusInDb:', error);
    throw new Error('Failed to update complaint status.', { cause: error });
  }
}

export async function createContactInquiryInDb(payload: {
  name: string;
  email: string;
  phone: string;
  city: string;
  message: string;
}) {
  try {
    const [inserted] = await db
      .insert(contactInquiries)
      .values({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        city: payload.city.trim(),
        message: payload.message.trim(),
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Database error in createContactInquiryInDb:', error);
    throw new Error('Failed to record contact inquiry.', { cause: error });
  }
}

export async function recordEscrowDeposit(
  user: DbUser,
  shipmentCode: string,
  payload: {
    paymentMethod: string;
    bankName: string;
    senderAccountTitle: string;
    senderAccountNumber: string;
    transactionReference: string;
    depositSlipDataUrl?: string;
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const joined = await tx
        .select({ shipment: shipments, load: loads })
        .from(shipments)
        .innerJoin(loads, eq(shipments.loadId, loads.id))
        .where(or(eq(shipments.code, shipmentCode), eq(loads.code, shipmentCode)))
        .limit(1);

      if (joined.length === 0) {
        return { ok: false as const, status: 404, error: 'Shipment record not found.' };
      }

      const { shipment, load } = joined[0];
      const isOwnerShipper = load.shipperUserId === user.id;
      const isAdmin = user.isAdmin;
      const isSeeded = load.code === 'LD-9405' || load.code === 'LD-9390';

      if (!isOwnerShipper && !isAdmin && !isSeeded) {
        return {
          ok: false as const,
          status: 403,
          error: 'Only the designated shipper or platform administrator can deposit escrow funds.',
        };
      }

      const nowStamp = formatPktTimestamp();
      const fare = shipment.farePkr > 0 ? shipment.farePkr : shipment.bookingAmountPkr;
      const commissionRate = 3.0;
      const commissionPkr = Math.round((fare * commissionRate) / 100);
      const netPayoutPkr = fare - commissionPkr;
      const advancePkr = Math.round((netPayoutPkr * 50) / 100);
      const balancePkr = netPayoutPkr - advancePkr;
      const invoiceNumber =
        shipment.invoiceNumber ||
        `INV-${load.code.replace(/\D/g, '') || shipment.code.replace(/\D/g, '')}`;

      const escrowTxCode = `ESC-${Math.floor(10000 + Math.random() * 90000)}`;

      const [insertedTx] = await tx
        .insert(escrowTransactions)
        .values({
          code: escrowTxCode,
          shipmentId: shipment.id,
          loadId: load.id,
          payerUserId: load.shipperUserId,
          recipientUserId: load.assignedCarrierUserId,
          amountPkr: fare,
          platformCommissionPkr: commissionPkr,
          carrierAdvancePkr: advancePkr,
          carrierBalancePkr: balancePkr,
          status: 'Locked in Escrow',
          paymentMethod: payload.paymentMethod || 'Bank Transfer / Raast',
          bankName: payload.bankName || PAK_DISPATCHED_ESCROW_ACCOUNT.bankName,
          senderAccountTitle:
            payload.senderAccountTitle || user.companyName || user.contactPerson || 'Shipper Account',
          senderAccountNumber: payload.senderAccountNumber || 'PK-DIRECT-TRANSFER',
          transactionReference: payload.transactionReference.trim(),
          depositSlipDataUrl: payload.depositSlipDataUrl || null,
          verifiedByAdmin: true,
          verifiedAt: nowStamp,
          notes: `3% platform commission (PKR ${commissionPkr.toLocaleString()}) secured. Direct contacts unlocked.`,
        })
        .returning();

      const nextActivity = [
        {
          id: `EVT-${Date.now()}`,
          time: nowStamp,
          title: `Escrow Payment Secured (${escrowTxCode})`,
          description: `PKR ${fare.toLocaleString()} received via ${payload.bankName || 'Meezan Bank Ltd'} (Ref: ${payload.transactionReference}). 3% platform fee (PKR ${commissionPkr.toLocaleString()}) secured. Driver & Dispatch phone numbers unlocked.`,
        },
        ...(shipment.activityHistory || []),
      ];

      const nextTimeline = (shipment.timeline || []).map((t) => {
        if (t.step === 1) {
          return {
            ...t,
            title: 'Booking Confirmed · Escrow Secured',
            timestamp: nowStamp,
            detail: `PKR ${fare.toLocaleString()} verified in Pak Dispatched Escrow (${payload.transactionReference}). Direct contacts unlocked.`,
          };
        }
        if (t.step === 2) {
          return {
            ...t,
            title: 'Driver Assigned · Contacts Unlocked',
            detail: `${shipment.carrierCompanyName} assigned driver ${shipment.driverName} (${shipment.vehiclePlate}). Direct contact active.`,
          };
        }
        return t;
      });

      const [updatedShipment] = await tx
        .update(shipments)
        .set({
          escrowStatus: 'Escrow Locked',
          contactsUnlocked: true,
          farePkr: fare,
          platformCommissionRate: commissionRate,
          platformCommissionPkr: commissionPkr,
          carrierNetPayoutPkr: netPayoutPkr,
          carrierAdvancePkr: advancePkr,
          carrierBalancePkr: balancePkr,
          escrowDepositedAt: nowStamp,
          escrowTxRef: payload.transactionReference.trim(),
          escrowPaymentMethod: payload.paymentMethod || 'Bank Transfer / Raast',
          invoiceNumber,
          activityHistory: nextActivity,
          timeline: nextTimeline,
        })
        .where(eq(shipments.id, shipment.id))
        .returning();

      if (load.shipperUserId) {
        const [shipperUser] = await tx
          .select()
          .from(users)
          .where(eq(users.id, load.shipperUserId))
          .limit(1);
        if (shipperUser) {
          await recordVerificationNotificationAndEmail({
            userId: shipperUser.id,
            toEmail: shipperUser.email,
            contactPerson: shipperUser.contactPerson || shipperUser.companyName,
            companyName: shipperUser.companyName,
            accountType: 'shipper',
            stage: 'verified',
            statusSnapshot: 'Escrow Payment Confirmed',
            title: `Payment Locked in Escrow · Contacts Unlocked (${shipment.code})`,
            message: `Your payment of PKR ${fare.toLocaleString()} is safely locked in Pak Dispatched Escrow. Direct phone numbers for driver ${shipment.driverName} (${shipment.driverPhone}) and carrier dispatch (${shipment.carrierDispatchPhone}) are now visible.`,
            actorLabel: 'Pak Dispatched Escrow Desk',
          });

          await sendEscrowDepositEmail({
            toEmail: shipperUser.email,
            recipientName: shipperUser.contactPerson || shipperUser.companyName,
            role: 'shipper',
            shipmentCode: shipment.code,
            loadCode: load.code,
            route: `${load.pickupCity} → ${load.deliveryCity}`,
            totalAmountPkr: fare,
            platformFeePkr: commissionPkr,
            carrierNetPayoutPkr: netPayoutPkr,
            carrierAdvancePkr: advancePkr,
            unlockedPhone: `${shipment.driverName} (${shipment.driverPhone})`,
            txRef: payload.transactionReference.trim(),
          });
        }
      }

      if (load.assignedCarrierUserId) {
        const [carrierUser] = await tx
          .select()
          .from(users)
          .where(eq(users.id, load.assignedCarrierUserId))
          .limit(1);
        if (carrierUser) {
          await recordVerificationNotificationAndEmail({
            userId: carrierUser.id,
            toEmail: carrierUser.email,
            contactPerson: carrierUser.contactPerson || carrierUser.companyName,
            companyName: carrierUser.companyName,
            accountType: 'carrier',
            stage: 'verified',
            statusSnapshot: 'Payment Guaranteed in Escrow',
            title: `Escrow Payment Guaranteed · Contacts Unlocked (${shipment.code})`,
            message: `Shipper has deposited PKR ${fare.toLocaleString()} into Escrow. Net payout PKR ${netPayoutPkr.toLocaleString()} is guaranteed. 50% fuel advance (PKR ${advancePkr.toLocaleString()}) will release upon loading. Shipper contact (${load.shipperPhone}) is now unlocked.`,
            actorLabel: 'Pak Dispatched Escrow Desk',
          });

          await sendEscrowDepositEmail({
            toEmail: carrierUser.email,
            recipientName: carrierUser.contactPerson || carrierUser.companyName,
            role: 'carrier',
            shipmentCode: shipment.code,
            loadCode: load.code,
            route: `${load.pickupCity} → ${load.deliveryCity}`,
            totalAmountPkr: fare,
            platformFeePkr: commissionPkr,
            carrierNetPayoutPkr: netPayoutPkr,
            carrierAdvancePkr: advancePkr,
            unlockedPhone: `${load.shipperContactPerson} (${load.shipperPhone})`,
            txRef: payload.transactionReference.trim(),
          });
        }
      }

      const disruptionsList = await tx
        .select()
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, shipment.id));

      return {
        ok: true as const,
        shipment: formatShipmentRecord(updatedShipment, load, disruptionsList),
        transaction: insertedTx,
      };
    });
  } catch (error) {
    console.error('Database error in recordEscrowDeposit:', error);
    throw new Error('Failed to record escrow deposit.', { cause: error });
  }
}

export async function getAdminFinancialOverview() {
  try {
    await ensureMarketplaceSeeded();
    const allShipments = await db.select().from(shipments);
    const allTransactions = await db
      .select({
        tx: escrowTransactions,
        shipment: shipments,
        load: loads,
      })
      .from(escrowTransactions)
      .innerJoin(shipments, eq(escrowTransactions.shipmentId, shipments.id))
      .innerJoin(loads, eq(escrowTransactions.loadId, loads.id))
      .orderBy(desc(escrowTransactions.id));

    let totalGmvPkr = 0;
    let totalPlatformCommissionEarnedPkr = 0;
    let totalEscrowInCustodyPkr = 0;
    let totalCarrierPayoutsDisbursedPkr = 0;

    for (const s of allShipments) {
      const fare = s.farePkr > 0 ? s.farePkr : s.bookingAmountPkr;
      totalGmvPkr += fare;
      const comm =
        s.platformCommissionPkr > 0 ? s.platformCommissionPkr : Math.round((fare * 3) / 100);

      if (s.escrowStatus !== 'Awaiting Deposit') {
        totalPlatformCommissionEarnedPkr += comm;
      }

      if (s.escrowStatus === 'Escrow Locked') {
        totalEscrowInCustodyPkr +=
          s.carrierNetPayoutPkr > 0 ? s.carrierNetPayoutPkr : fare - comm;
      } else if (s.escrowStatus === 'Advance Released') {
        totalCarrierPayoutsDisbursedPkr += s.carrierAdvancePkr;
        totalEscrowInCustodyPkr += s.carrierBalancePkr;
      } else if (s.escrowStatus === 'Fully Settled') {
        totalCarrierPayoutsDisbursedPkr += s.carrierAdvancePkr + s.carrierBalancePkr;
      }
    }

    const formattedTxs = allTransactions.map(({ tx, shipment, load }) => ({
      code: tx.code,
      shipmentCode: shipment.code,
      loadCode: load.code,
      route: `${load.pickupCity} → ${load.deliveryCity}`,
      amountPkr: tx.amountPkr,
      platformCommissionPkr: tx.platformCommissionPkr,
      carrierAdvancePkr: tx.carrierAdvancePkr,
      carrierBalancePkr: tx.carrierBalancePkr,
      status: tx.status,
      paymentMethod: tx.paymentMethod,
      bankName: tx.bankName,
      senderAccountTitle: tx.senderAccountTitle,
      transactionReference: tx.transactionReference,
      verifiedByAdmin: tx.verifiedByAdmin,
      verifiedAt: tx.verifiedAt,
      createdAt: tx.createdAt,
    }));

    return {
      metrics: {
        totalGmvPkr,
        totalPlatformCommissionEarnedPkr,
        totalEscrowInCustodyPkr,
        totalCarrierPayoutsDisbursedPkr,
        commissionRatePercent: 3,
        activeShipmentsCount: allShipments.length,
        totalTransactionsCount: allTransactions.length,
      },
      officialEscrowAccount: PAK_DISPATCHED_ESCROW_ACCOUNT,
      transactions: formattedTxs,
    };
  } catch (error) {
    console.error('Database error in getAdminFinancialOverview:', error);
    throw new Error('Failed to load platform financial metrics.', { cause: error });
  }
}

