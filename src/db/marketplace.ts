import { and, desc, eq, inArray, ne, or } from 'drizzle-orm';
import { db } from './index.ts';
import { sendDisruptionAlertEmail } from '../lib/mailer.ts';
import {
  bids,
  complaints,
  contactInquiries,
  drivers,
  loads,
  shipmentDisruptions,
  shipments,
  users,
  vehicles,
  type ComplaintAttachment,
  type ComplaintReply,
  type ComplaintTimelineEntry,
  type GpsTrailPoint,
} from './schema.ts';

let marketplaceSeeded = false;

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
  try {
    const existingCarrierSeed = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, 'seed-carrier-almadina'))
      .limit(1);

    if (existingCarrierSeed.length === 0) {
      await db
        .insert(users)
        .values([
          {
            uid: 'seed-shipper-indus',
            email: 'dispatch@indusmfg.pk',
            accountType: 'shipper',
            onboarded: true,
            companyName: 'Indus Manufacturing (Pvt) Ltd',
            contactPerson: 'Bilal Ahmed Qureshi',
            phone: '0300-8421905',
            city: 'Karachi',
            businessAddress: 'Plot 14-B, SITE Industrial Area, Karachi',
            verificationStatus: 'Verified',
            ntnNumber: '1948271-6',
            registrationNumber: 'SECP-0084912',
            verificationSubmittedAt: '2026-11-28 · 10:15 PKT',
            verificationReviewedAt: '2026-11-28 · 14:30 PKT',
            verificationReviewedBy: 'Pak Dispatched Compliance',
            verificationNotes: 'NTN and SECP incorporation record verified.',
          },
          {
            uid: 'seed-carrier-almadina',
            email: 'fleet@almadinafreight.pk',
            accountType: 'carrier',
            onboarded: true,
            companyName: 'Al-Madina Freight Carriers',
            contactPerson: 'Haji Muhammad Tariq',
            phone: '0321-4491023',
            city: 'Karachi',
            businessAddress: 'Gate 3, Mauripur Truck Stand, Karachi',
            transportType: '40ft High-Cube & Container Trailers',
            vehicleCount: 18,
            verificationStatus: 'Pending',
            ntnNumber: '4210188-4',
            registrationNumber: 'KCCI-TRANS-88241',
            verificationSubmittedAt: '2026-12-01 · 09:20 PKT',
          },
          {
            uid: 'seed-shipper-chenab',
            email: 'logistics@chenabspinning.pk',
            accountType: 'shipper',
            onboarded: true,
            companyName: 'Chenab Spinning Mills',
            contactPerson: 'Mian Farooq Tariq',
            phone: '0301-8664310',
            city: 'Faisalabad',
            businessAddress: 'M-3 Industrial City, Faisalabad',
            verificationStatus: 'Pending',
            ntnNumber: '3310045-9',
            registrationNumber: 'FCCI-44102',
            verificationSubmittedAt: '2026-12-01 · 10:45 PKT',
          },
          {
            uid: 'seed-carrier-indus',
            email: 'ops@indushighway.pk',
            accountType: 'carrier',
            onboarded: true,
            companyName: 'Indus Highway Transport',
            contactPerson: 'Chaudhry Aslam',
            phone: '0302-7719402',
            city: 'Multan',
            businessAddress: 'Vehari Chowk Transport Yard, Multan',
            transportType: 'Flatbed & 20ft Container Fleet',
            vehicleCount: 11,
            verificationStatus: 'Rejected',
            ntnNumber: '3630219-1',
            registrationNumber: 'MCCI-11904',
            verificationSubmittedAt: '2026-11-29 · 11:00 PKT',
            verificationReviewedAt: '2026-11-30 · 15:10 PKT',
            verificationReviewedBy: 'Pak Dispatched Compliance',
            verificationNotes: 'Uploaded NTN certificate scan was illegible; please upload a clear PDF.',
          },
        ])
        .onConflictDoNothing();
    }

    const existingSeed = await db
      .select({ id: loads.id })
      .from(loads)
      .where(eq(loads.code, 'LD-9512'))
      .limit(1);

    if (existingSeed.length > 0) {
      const [shp9405] = await db
        .select()
        .from(shipments)
        .where(eq(shipments.code, 'SHP-9405'))
        .limit(1);

      if (shp9405) {
        const existingAlert = await db
          .select({ id: shipmentDisruptions.id })
          .from(shipmentDisruptions)
          .where(eq(shipmentDisruptions.shipmentId, shp9405.id))
          .limit(1);

        if (existingAlert.length === 0) {
          await db
            .insert(shipmentDisruptions)
            .values({
              code: 'ALT-9405',
              shipmentId: shp9405.id,
              reportedByUserId: null,
              reportedByName: 'M-2 Motorway Traffic Control',
              reportedByRole: 'system',
              category: 'Fog / Weather Hold',
              severity: 'Medium',
              title: 'Salt Range Fog Advisory & Convoy Speed Limit',
              description:
                'Reduced visibility between Kallar Kahar and Balkasar on M-2 northbound; heavy vehicles restricted to 55 km/h convoy lane.',
              locationLabel: 'Kallar Kahar M-2 Interchange',
              lat: null,
              lng: null,
              delayMinutes: 35,
              status: 'Active',
              createdAtLabel: 'Nov 26, 11:45 PKT',
              resolvedAtLabel: '',
            })
            .onConflictDoNothing();

          await db
            .update(shipments)
            .set({ etaDelayMinutes: 35 })
            .where(eq(shipments.id, shp9405.id));
        }
      }

      marketplaceSeeded = true;
      return;
    }

    const [seedShipper] = await db
      .insert(users)
      .values({
        uid: 'seed-shipper-indus',
        email: 'dispatch@indusmfg.pk',
        accountType: 'shipper',
        onboarded: true,
        companyName: 'Indus Manufacturing (Pvt) Ltd',
        contactPerson: 'Bilal Ahmed Qureshi',
        phone: '0300-8421905',
        city: 'Karachi',
        businessAddress: 'Plot 14-B, SITE Industrial Area, Karachi',
        verificationStatus: 'Verified',
        ntnNumber: '1948271-6',
        registrationNumber: 'SECP-0084912',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { companyName: 'Indus Manufacturing (Pvt) Ltd' },
      })
      .returning();

    const seededLoads = await db
      .insert(loads)
      .values([
        {
          code: 'LD-9512',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Indus Manufacturing (Pvt) Ltd',
          shipperContactPerson: 'Bilal Ahmed Qureshi',
          shipperPhone: '0300-8421905',
          shipperCity: 'Karachi',
          pickupCity: 'Karachi',
          pickupAddress: 'Plot 14-B, SITE Industrial Area, Karachi',
          deliveryCity: 'Lahore',
          deliveryAddress: 'Sundar Industrial Estate, Gate 2, Lahore',
          highway: 'M-5 / M-3 Motorway · 1,210 km',
          cargoCategory: 'Textiles & Garments',
          cargoWeight: 26,
          truckType: '40ft High-Cube Trailer (Up to 32 Tons)',
          pickupDate: '2026-12-04',
          budgetPkr: 198000,
          instructions:
            'Containerized denim bales. Dock loading starts 08:00 AM sharp; customs seal required at exit gate.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9509',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Ravi Consumer Goods Ltd',
          shipperContactPerson: 'Sanaullah Khan',
          shipperPhone: '0333-4190822',
          shipperCity: 'Lahore',
          pickupCity: 'Lahore',
          pickupAddress: 'Kot Lakhpat Industrial Area, Lahore',
          deliveryCity: 'Islamabad',
          deliveryAddress: 'I-10/3 Industrial Sector, Islamabad',
          highway: 'M-2 Motorway · 375 km',
          cargoCategory: 'FMCG & Packaged Foods',
          cargoWeight: 11,
          truckType: '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)',
          pickupDate: '2026-12-03',
          budgetPkr: 74000,
          instructions:
            'Beverage cartons on 18 wooden pallets. Dry weather-proof tarpaulin cover mandatory.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9504',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Chenab Spinning Mills',
          shipperContactPerson: 'Mian Farooq Tariq',
          shipperPhone: '0301-8664310',
          shipperCity: 'Faisalabad',
          pickupCity: 'Faisalabad',
          pickupAddress: 'M-3 Industrial City, Faisalabad',
          deliveryCity: 'Karachi',
          deliveryAddress: 'Port Qasim Export Terminal, Karachi',
          highway: 'M-4 / M-5 Corridor · 1,140 km',
          cargoCategory: 'Textiles & Garments',
          cargoWeight: 21,
          truckType: '20ft Container Trailer (Up to 22 Tons)',
          pickupDate: '2026-12-05',
          budgetPkr: 162000,
          instructions:
            'Export cotton yarn shipment. Must arrive at Port Qasim Gate before 18:00 PKT.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9498',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Suleman Agro Mills',
          shipperContactPerson: 'Zainab Raza',
          shipperPhone: '0304-6129044',
          shipperCity: 'Multan',
          pickupCity: 'Multan',
          pickupAddress: 'Vehari Road Logistics Park, Multan',
          deliveryCity: 'Hyderabad',
          deliveryAddress: 'SITE Phase II, Hyderabad',
          highway: 'M-5 / N-5 Corridor · 680 km',
          cargoCategory: 'Agriculture & Grain',
          cargoWeight: 19,
          truckType: '20ft Container Trailer (Up to 22 Tons)',
          pickupDate: '2026-12-04',
          budgetPkr: 135000,
          instructions:
            'Packed basmati rice sacks (50kg each). Clean, dry trailer bed required.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9492',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Mehran Steel Works',
          shipperContactPerson: 'Kamran Soomro',
          shipperPhone: '0312-3088142',
          shipperCity: 'Hyderabad',
          pickupCity: 'Hyderabad',
          pickupAddress: 'Nooriabad Industrial Zone, Jamshoro',
          deliveryCity: 'Karachi',
          deliveryAddress: 'Korangi Industrial Area Sector 15, Karachi',
          highway: 'M-9 Motorway · 160 km',
          cargoCategory: 'Construction & Steel',
          cargoWeight: 28,
          truckType: 'Flatbed Heavy Haul (Steel / Machinery)',
          pickupDate: '2026-12-03',
          budgetPkr: 58000,
          instructions:
            'Deformed steel bars bundled in 2-ton lifts. Chain lashing and side stakes required.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9487',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Capital MedTech Distributors',
          shipperContactPerson: 'Dr. Usman Siddiqui',
          shipperPhone: '0345-5501928',
          shipperCity: 'Islamabad',
          pickupCity: 'Islamabad',
          pickupAddress: 'Hattar / Tarnol Distribution Depot, Islamabad',
          deliveryCity: 'Multan',
          deliveryAddress: 'Industrial Estate Phase 1, Multan',
          highway: 'M-2 / M-4 Motorway · 545 km',
          cargoCategory: 'Pharmaceuticals & Medical',
          cargoWeight: 7,
          truckType: 'Refrigerated (Reefer) Truck',
          pickupDate: '2026-12-06',
          budgetPkr: 105000,
          instructions:
            'Temperature-controlled medical supplies. Maintain 15°C – 20°C with continuous logger.',
          status: 'Open for Bids',
        },
        {
          code: 'LD-9405',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Ravi Consumer Goods Ltd',
          shipperContactPerson: 'Sanaullah Khan',
          shipperPhone: '0333-4190822',
          shipperCity: 'Lahore',
          pickupCity: 'Lahore',
          pickupAddress: 'Sundar Industrial Estate, Gate 2, Lahore',
          deliveryCity: 'Islamabad',
          deliveryAddress: 'I-10/3 Industrial Sector Dry Port, Islamabad',
          highway: 'M-2 Motorway · 375 km',
          cargoCategory: 'FMCG & Packaged Foods',
          cargoWeight: 10,
          truckType: '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)',
          pickupDate: '2026-11-26',
          budgetPkr: 72000,
          instructions: 'Deliver to Receiving Bay 4 before 18:00 PKT.',
          status: 'In Transit',
          assignedCarrierName: 'Al-Madina Freight Carriers',
          driverName: 'Tariq Mahmood',
          driverPhone: '0321-4491023',
          vehiclePlate: 'LHR-6021',
          currentCheckpoint: 'Kallar Kahar M-2 Interchange',
          progressPercent: 68,
        },
        {
          code: 'LD-9390',
          shipperUserId: seedShipper.id,
          shipperBusinessName: 'Mehran Steel Works',
          shipperContactPerson: 'Kamran Soomro',
          shipperPhone: '0312-3088142',
          shipperCity: 'Hyderabad',
          pickupCity: 'Hyderabad',
          pickupAddress: 'SITE Phase II Industrial Zone, Hyderabad',
          deliveryCity: 'Karachi',
          deliveryAddress: 'Korangi Industrial Area Sector 15, Karachi',
          highway: 'M-9 Motorway · 160 km',
          cargoCategory: 'Construction & Steel',
          cargoWeight: 12,
          truckType: 'Flatbed Heavy Haul (Steel / Machinery)',
          pickupDate: '2026-11-22',
          budgetPkr: 54000,
          instructions: 'Offload via overhead gantry crane at Bay 2.',
          status: 'Delivered',
          assignedCarrierName: 'Sindh Heavy Haulage',
          driverName: 'Asif Ali Baloch',
          driverPhone: '0334-8821940',
          vehiclePlate: 'HYD-2214',
          currentCheckpoint: 'Delivered · Korangi Gate 1',
          progressPercent: 100,
          deliveredAt: 'Nov 23, 2026 · 16:40 PKT',
        },
      ])
      .onConflictDoNothing()
      .returning();

    const load9405 = seededLoads.find((l) => l.code === 'LD-9405');
    const load9390 = seededLoads.find((l) => l.code === 'LD-9390');

    if (load9405) {
      await db
        .insert(shipments)
        .values({
          code: 'SHP-9405',
          loadId: load9405.id,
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
          vehicleType: '10-Wheeler Mazda / Rigid Truck',
          bookingAmountPkr: 72000,
          pickupDate: '2026-11-26',
          expectedDeliveryDate: '2026-11-26',
          timeline: [
            {
              step: 1,
              title: 'Booking Confirmed',
              timestamp: 'Nov 25, 2026 · 16:10 PKT',
              detail: 'Bid accepted at PKR 72,000 with Ravi Consumer Goods Ltd.',
            },
            {
              step: 2,
              title: 'Driver Assigned',
              timestamp: 'Nov 25, 2026 · 17:45 PKT',
              detail: 'Driver Tariq Mahmood & vehicle LHR-6021 assigned.',
            },
            {
              step: 3,
              title: 'Shipment Picked Up',
              timestamp: 'Nov 26, 2026 · 08:20 PKT',
              detail: 'Loaded 18 pallets and departed Lahore Sundar Gate 2.',
            },
            {
              step: 4,
              title: 'In Transit',
              timestamp: 'Nov 26, 2026 · 11:40 PKT',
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
              id: 'EVT-1',
              time: 'Nov 26, 11:40 PKT',
              title: 'Cleared Kallar Kahar M-2 Interchange',
              description: 'Driver confirmed normal transit speed and intact tarpaulin seal.',
            },
            {
              id: 'EVT-2',
              time: 'Nov 26, 09:55 PKT',
              title: 'Passed Pindi Bhattian Toll Plaza',
              description: 'Routine highway checkpoint logged on M-2 northbound.',
            },
            {
              id: 'EVT-3',
              time: 'Nov 26, 08:20 PKT',
              title: 'Departed Pickup Terminal (Lahore)',
              description: 'Loading manifest signed and weight slip verified (10.0 Tons).',
            },
          ],
          deliveryProof: null,
        })
        .onConflictDoNothing();
    }

    if (load9390) {
      await db
        .insert(shipments)
        .values({
          code: 'SHP-9390',
          loadId: load9390.id,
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
          vehicleType: 'Flatbed Heavy Haul',
          bookingAmountPkr: 54000,
          pickupDate: '2026-11-22',
          expectedDeliveryDate: '2026-11-23',
          timeline: [
            {
              step: 1,
              title: 'Booking Confirmed',
              timestamp: 'Nov 21, 2026 · 15:00 PKT',
              detail: 'Steel coil flatbed booking confirmed at PKR 54,000.',
            },
            {
              step: 2,
              title: 'Driver Assigned',
              timestamp: 'Nov 21, 2026 · 16:30 PKT',
              detail: 'Flatbed HYD-2214 assigned with driver Asif Ali Baloch.',
            },
            {
              step: 3,
              title: 'Shipment Picked Up',
              timestamp: 'Nov 22, 2026 · 10:15 PKT',
              detail: 'Coils secured with steel chains at Hyderabad SITE.',
            },
            {
              step: 4,
              title: 'In Transit',
              timestamp: 'Nov 22, 2026 · 12:30 PKT',
              detail: 'Crossed Nooriabad Toll Plaza on M-9 southbound.',
            },
            {
              step: 5,
              title: 'Delivered',
              timestamp: 'Nov 23, 2026 · 16:40 PKT',
              detail: 'Unloaded and signed off by Korangi receiving supervisor.',
            },
          ],
          activityHistory: [
            {
              id: 'EVT-31',
              time: 'Nov 23, 16:40 PKT',
              title: 'Delivery Confirmed & Digital Bilty Signed',
              description: 'Received in full condition at Korangi Sector 15.',
            },
          ],
          deliveryProof: {
            biltyRef: 'BLT-77409',
            receivedBy: 'Salman Raza (Warehouse Supervisor)',
            signedAt: 'Nov 23, 2026 · 16:40 PKT',
            condition: 'All 6 steel coils delivered intact',
          },
        })
        .onConflictDoNothing();
    }

    const [shp9405] = await db
      .select()
      .from(shipments)
      .where(eq(shipments.code, 'SHP-9405'))
      .limit(1);

    if (shp9405) {
      const existingAlert = await db
        .select({ id: shipmentDisruptions.id })
        .from(shipmentDisruptions)
        .where(eq(shipmentDisruptions.shipmentId, shp9405.id))
        .limit(1);

      if (existingAlert.length === 0) {
        await db
          .insert(shipmentDisruptions)
          .values({
            code: 'ALT-9405',
            shipmentId: shp9405.id,
            reportedByUserId: null,
            reportedByName: 'M-2 Motorway Traffic Control',
            reportedByRole: 'system',
            category: 'Fog / Weather Hold',
            severity: 'Medium',
            title: 'Salt Range Fog Advisory & Convoy Speed Limit',
            description:
              'Reduced visibility between Kallar Kahar and Balkasar on M-2 northbound; heavy vehicles restricted to 55 km/h convoy lane.',
            locationLabel: 'Kallar Kahar M-2 Interchange',
            lat: null,
            lng: null,
            delayMinutes: 35,
            status: 'Active',
            createdAtLabel: 'Nov 26, 11:45 PKT',
            resolvedAtLabel: '',
          })
          .onConflictDoNothing();

        await db
          .update(shipments)
          .set({ etaDelayMinutes: 35 })
          .where(eq(shipments.id, shp9405.id));
      }
    }

    marketplaceSeeded = true;
  } catch (error) {
    console.error('Database error in ensureMarketplaceSeeded:', error);
    throw new Error('Failed to initialize marketplace records.', { cause: error });
  }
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

    const code = `CBID-${Math.floor(10000 + Math.random() * 89999)}`;
    const [inserted] = await db
      .insert(bids)
      .values({
        code,
        loadId: targetLoad.id,
        carrierUserId: carrierUser.id,
        carrierName: carrierUser.companyName || 'Carrier Partner',
        carrierCity: carrierUser.city || 'Lahore',
        vehicleLabel: carrierUser.transportType || targetLoad.truckType,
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
      dispatchPhone: s.carrierDispatchPhone || '042-37721904',
      rating: '4.9',
    },
    driver: {
      name: s.driverName,
      phone: s.driverPhone,
      license: s.driverLicense,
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
    delayMinutes: number;
  }
) {
  try {
    const txResult = await db.transaction(async (tx) => {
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
          error: 'Only the shipper, assigned carrier, or admin can report route disruptions.',
        };
      }

      const nowStamp = formatPktTimestamp();
      const alertCode = `ALT-${Math.floor(10000 + Math.random() * 89999)}`;
      const reporterName =
        user.companyName || user.contactPerson || 'Verified Dispatch Partner';
      const reporterRole = user.isAdmin ? 'admin' : user.accountType || 'carrier';
      const delayMin = Math.max(0, Math.min(1440, Math.round(payload.delayMinutes)));

      await tx.insert(shipmentDisruptions).values({
        code: alertCode,
        shipmentId: shipment.id,
        reportedByUserId: user.id,
        reportedByName: reporterName,
        reportedByRole: reporterRole,
        category: payload.category,
        severity: payload.severity,
        title: payload.title.trim(),
        description: payload.description.trim(),
        locationLabel: payload.locationLabel.trim(),
        lat: typeof payload.lat === 'number' ? payload.lat : shipment.currentLat,
        lng: typeof payload.lng === 'number' ? payload.lng : shipment.currentLng,
        delayMinutes: delayMin,
        status: 'Active',
        createdAtLabel: nowStamp,
        resolvedAtLabel: '',
      });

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

      const nextActivity = [
        {
          id: `EVT-ALT-${Date.now()}`,
          time: nowStamp,
          title: `${payload.severity} Disruption Alert: ${payload.title.trim()}`,
          description: `${payload.category} at ${payload.locationLabel.trim()} (+${delayMin} min delay). ${payload.description.trim()}`,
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
        alertCode,
        load,
        reporterName,
      };
    });

    if (!txResult.ok) return txResult;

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
            delayMinutes: Math.max(0, Math.round(payload.delayMinutes)),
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
