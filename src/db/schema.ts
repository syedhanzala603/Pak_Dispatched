import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export type ShipmentTimelineStep = {
  step: number;
  title: string;
  timestamp: string;
  detail: string;
};

export type ShipmentActivityEvent = {
  id: string;
  time: string;
  title: string;
  description: string;
};

export type DeliveryProof = {
  biltyRef: string;
  receivedBy: string;
  signedAt: string;
  condition: string;
};

export type ComplaintAttachment = {
  name: string;
  sizeKb: number;
  mimeType: string;
  dataUrl: string | null;
};

export type ComplaintTimelineEntry = {
  status: string;
  time: string;
  note: string;
};

export type ComplaintReply = {
  id: string;
  senderType: string;
  senderName: string;
  time: string;
  message: string;
};

export type VerificationDocument = {
  name: string;
  sizeKb: number;
  mimeType: string;
  dataUrl: string | null;
};

export type GpsTrailPoint = {
  lat: number;
  lng: number;
  speedKmh: number;
  checkpoint: string;
  source: string;
  timestamp: string;
};

export type DisruptionProofPhoto = {
  name: string;
  sizeKb: number;
  mimeType: string;
  dataUrl: string | null;
  captureMode: string;
  capturedAt: string;
  sha256: string;
};

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  authProvider: text('auth_provider').notNull().default('google'),
  passwordHash: text('password_hash'),
  accountType: text('account_type'),
  onboarded: boolean('onboarded').notNull().default(false),
  isAdmin: boolean('is_admin').notNull().default(false),
  companyName: text('company_name').notNull().default(''),
  contactPerson: text('contact_person').notNull().default(''),
  phone: text('phone').notNull().default(''),
  city: text('city').notNull().default(''),
  businessAddress: text('business_address').notNull().default(''),
  transportType: text('transport_type').notNull().default(''),
  vehicleCount: integer('vehicle_count').notNull().default(0),
  verificationStatus: text('verification_status').notNull().default('Unverified'),
  ntnNumber: text('ntn_number').notNull().default(''),
  registrationNumber: text('registration_number').notNull().default(''),
  verificationDoc: jsonb('verification_doc').$type<VerificationDocument | null>(),
  verificationSubmittedAt: text('verification_submitted_at').notNull().default(''),
  verificationReviewedAt: text('verification_reviewed_at').notNull().default(''),
  verificationReviewedBy: text('verification_reviewed_by').notNull().default(''),
  verificationNotes: text('verification_notes').notNull().default(''),
  preferences: jsonb('preferences').$type<Record<string, boolean>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loads = pgTable('loads', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  shipperUserId: integer('shipper_user_id').references(() => users.id, { onDelete: 'set null' }),
  shipperBusinessName: text('shipper_business_name').notNull(),
  shipperContactPerson: text('shipper_contact_person').notNull(),
  shipperPhone: text('shipper_phone').notNull(),
  shipperCity: text('shipper_city').notNull(),
  pickupCity: text('pickup_city').notNull(),
  pickupAddress: text('pickup_address').notNull().default(''),
  deliveryCity: text('delivery_city').notNull(),
  deliveryAddress: text('delivery_address').notNull().default(''),
  highway: text('highway').notNull().default(''),
  cargoCategory: text('cargo_category').notNull(),
  cargoWeight: integer('cargo_weight').notNull(),
  truckType: text('truck_type').notNull(),
  pickupDate: text('pickup_date').notNull(),
  budgetPkr: integer('budget_pkr').notNull(),
  instructions: text('instructions').notNull().default(''),
  cargoImageName: text('cargo_image_name'),
  status: text('status').notNull().default('Open for Bids'),
  assignedCarrierUserId: integer('assigned_carrier_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  assignedCarrierName: text('assigned_carrier_name'),
  driverName: text('driver_name'),
  driverPhone: text('driver_phone'),
  vehiclePlate: text('vehicle_plate'),
  currentCheckpoint: text('current_checkpoint'),
  progressPercent: integer('progress_percent').notNull().default(0),
  deliveredAt: text('delivered_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bids = pgTable('bids', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  loadId: integer('load_id')
    .references(() => loads.id, { onDelete: 'cascade' })
    .notNull(),
  carrierUserId: integer('carrier_user_id').references(() => users.id, { onDelete: 'set null' }),
  carrierName: text('carrier_name').notNull(),
  carrierCity: text('carrier_city').notNull(),
  vehicleLabel: text('vehicle_label').notNull().default('Commercial Fleet Unit'),
  bidAmountPkr: integer('bid_amount_pkr').notNull(),
  transitEstimate: text('transit_estimate').notNull(),
  message: text('message').notNull().default(''),
  rating: text('rating').notNull().default('4.8'),
  status: text('status').notNull().default('Pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shipments = pgTable('shipments', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  loadId: integer('load_id')
    .references(() => loads.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('In Transit'),
  currentStep: integer('current_step').notNull().default(2),
  currentCheckpoint: text('current_checkpoint').notNull().default(''),
  eta: text('eta').notNull().default('Scheduled'),
  progressPercent: integer('progress_percent').notNull().default(25),
  carrierCompanyName: text('carrier_company_name').notNull(),
  carrierCity: text('carrier_city').notNull().default(''),
  carrierDispatchPhone: text('carrier_dispatch_phone').notNull().default(''),
  driverName: text('driver_name').notNull().default('Assigned Driver'),
  driverPhone: text('driver_phone').notNull().default('On Dispatch'),
  driverLicense: text('driver_license').notNull().default('HTV-PK-Verified'),
  vehiclePlate: text('vehicle_plate').notNull().default('Pending'),
  vehicleType: text('vehicle_type').notNull(),
  bookingAmountPkr: integer('booking_amount_pkr').notNull(),
  pickupDate: text('pickup_date').notNull(),
  expectedDeliveryDate: text('expected_delivery_date').notNull(),
  timeline: jsonb('timeline').$type<ShipmentTimelineStep[]>().notNull().default([]),
  activityHistory: jsonb('activity_history')
    .$type<ShipmentActivityEvent[]>()
    .notNull()
    .default([]),
  deliveryProof: jsonb('delivery_proof').$type<DeliveryProof | null>(),
  currentLat: doublePrecision('current_lat'),
  currentLng: doublePrecision('current_lng'),
  originLat: doublePrecision('origin_lat'),
  originLng: doublePrecision('origin_lng'),
  destLat: doublePrecision('dest_lat'),
  destLng: doublePrecision('dest_lng'),
  speedKmh: integer('speed_kmh').notNull().default(0),
  headingDeg: integer('heading_deg').notNull().default(0),
  gpsSource: text('gps_source').notNull().default('Awaiting GPS Ping'),
  gpsUpdatedAt: text('gps_updated_at').notNull().default(''),
  routeDistanceKm: doublePrecision('route_distance_km'),
  routeDurationMin: integer('route_duration_min'),
  remainingDistanceKm: doublePrecision('remaining_distance_km'),
  etaDelayMinutes: integer('eta_delay_minutes').notNull().default(0),
  gpsTrail: jsonb('gps_trail').$type<GpsTrailPoint[]>().notNull().default([]),
  escrowStatus: text('escrow_status').notNull().default('Awaiting Deposit'),
  contactsUnlocked: boolean('contacts_unlocked').notNull().default(false),
  farePkr: integer('fare_pkr').notNull().default(0),
  platformCommissionRate: doublePrecision('platform_commission_rate').notNull().default(3.0),
  platformCommissionPkr: integer('platform_commission_pkr').notNull().default(0),
  carrierNetPayoutPkr: integer('carrier_net_payout_pkr').notNull().default(0),
  carrierAdvancePkr: integer('carrier_advance_pkr').notNull().default(0),
  carrierBalancePkr: integer('carrier_balance_pkr').notNull().default(0),
  advancePaidAt: text('advance_paid_at').notNull().default(''),
  balancePaidAt: text('balance_paid_at').notNull().default(''),
  escrowDepositedAt: text('escrow_deposited_at').notNull().default(''),
  escrowTxRef: text('escrow_tx_ref').notNull().default(''),
  escrowPaymentMethod: text('escrow_payment_method').notNull().default('Bank Transfer / Raast'),
  invoiceNumber: text('invoice_number').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const escrowTransactions = pgTable('escrow_transactions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  shipmentId: integer('shipment_id')
    .references(() => shipments.id, { onDelete: 'cascade' })
    .notNull(),
  loadId: integer('load_id')
    .references(() => loads.id, { onDelete: 'cascade' })
    .notNull(),
  payerUserId: integer('payer_user_id').references(() => users.id, { onDelete: 'set null' }),
  recipientUserId: integer('recipient_user_id').references(() => users.id, { onDelete: 'set null' }),
  amountPkr: integer('amount_pkr').notNull(),
  platformCommissionPkr: integer('platform_commission_pkr').notNull(),
  carrierAdvancePkr: integer('carrier_advance_pkr').notNull(),
  carrierBalancePkr: integer('carrier_balance_pkr').notNull(),
  status: text('status').notNull().default('Locked in Escrow'),
  paymentMethod: text('payment_method').notNull().default('Bank Transfer / Raast'),
  bankName: text('bank_name').notNull().default('Meezan Bank Ltd'),
  senderAccountTitle: text('sender_account_title').notNull().default(''),
  senderAccountNumber: text('sender_account_number').notNull().default(''),
  transactionReference: text('transaction_reference').notNull(),
  depositSlipDataUrl: text('deposit_slip_data_url'),
  verifiedByAdmin: boolean('verified_by_admin').notNull().default(true),
  verifiedAt: text('verified_at').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});


export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  carrierUserId: integer('carrier_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  registration: text('registration').notNull(),
  truckType: text('truck_type').notNull(),
  capacityTons: integer('capacity_tons').notNull(),
  homeHub: text('home_hub').notNull(),
  status: text('status').notNull().default('Available'),
  routePermitNumber: text('route_permit_number').notNull().default(''),
  fitnessExpiry: text('fitness_expiry').notNull().default(''),
  registrationDoc: jsonb('registration_doc').$type<VerificationDocument | null>(),
  fitnessDoc: jsonb('fitness_doc').$type<VerificationDocument | null>(),
  kycStatus: text('kyc_status').notNull().default('Unverified'),
  kycSubmittedAt: text('kyc_submitted_at').notNull().default(''),
  kycReviewedAt: text('kyc_reviewed_at').notNull().default(''),
  kycReviewedBy: text('kyc_reviewed_by').notNull().default(''),
  kycNotes: text('kyc_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const drivers = pgTable('drivers', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  carrierUserId: integer('carrier_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  licenseType: text('license_type').notNull().default('HTV Valid · 2029'),
  assignedVehicle: text('assigned_vehicle').notNull().default('Unassigned'),
  city: text('city').notNull(),
  status: text('status').notNull().default('Available'),
  cnicNumber: text('cnic_number').notNull().default(''),
  licenseNumber: text('license_number').notNull().default(''),
  licenseExpiry: text('license_expiry').notNull().default(''),
  cnicDoc: jsonb('cnic_doc').$type<VerificationDocument | null>(),
  licenseDoc: jsonb('license_doc').$type<VerificationDocument | null>(),
  kycStatus: text('kyc_status').notNull().default('Unverified'),
  kycSubmittedAt: text('kyc_submitted_at').notNull().default(''),
  kycReviewedAt: text('kyc_reviewed_at').notNull().default(''),
  kycReviewedBy: text('kyc_reviewed_by').notNull().default(''),
  kycNotes: text('kyc_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const complaints = pgTable('complaints', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  accountType: text('account_type').notNull(),
  submittedBy: text('submitted_by').notNull(),
  organizationName: text('organization_name').notNull(),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  relatedShipmentId: text('related_shipment_id').notNull().default(''),
  priority: text('priority').notNull().default('Medium'),
  status: text('status').notNull().default('Submitted'),
  submittedAt: text('submitted_at').notNull(),
  attachment: jsonb('attachment').$type<ComplaintAttachment | null>(),
  timeline: jsonb('timeline').$type<ComplaintTimelineEntry[]>().notNull().default([]),
  replies: jsonb('replies').$type<ComplaintReply[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  city: text('city').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const verificationNotifications = pgTable('verification_notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  stage: text('stage').notNull(),
  statusSnapshot: text('status_snapshot').notNull().default('Pending'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  actorLabel: text('actor_label').notNull().default('System'),
  emailStatus: text('email_status').notNull().default('Not Sent'),
  emailError: text('email_error').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  createdAtLabel: text('created_at_label').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shipmentDisruptions = pgTable('shipment_disruptions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  shipmentId: integer('shipment_id')
    .references(() => shipments.id, { onDelete: 'cascade' })
    .notNull(),
  reportedByUserId: integer('reported_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  reportedByName: text('reported_by_name').notNull(),
  reportedByRole: text('reported_by_role').notNull().default('carrier'),
  category: text('category').notNull(),
  severity: text('severity').notNull().default('Medium'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  locationLabel: text('location_label').notNull(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  delayMinutes: integer('delay_minutes').notNull().default(0),
  status: text('status').notNull().default('Active'),
  proofPhoto: jsonb('proof_photo').$type<DisruptionProofPhoto | null>(),
  telemetrySpeedKmh: integer('telemetry_speed_kmh').notNull().default(0),
  gpsDistanceDriftKm: doublePrecision('gps_distance_drift_km'),
  aiVerificationStatus: text('ai_verification_status').notNull().default('Pending'),
  aiRiskLevel: text('ai_risk_level').notNull().default('Pending'),
  aiReasoning: text('ai_reasoning').notNull().default(''),
  aiRedFlags: jsonb('ai_red_flags').$type<string[]>().notNull().default([]),
  recommendedPenaltyPkr: integer('recommended_penalty_pkr').notNull().default(0),
  createdAtLabel: text('created_at_label').notNull(),
  resolvedAtLabel: text('resolved_at_label').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  postedLoads: many(loads),
  bids: many(bids),
  vehicles: many(vehicles),
  drivers: many(drivers),
  complaints: many(complaints),
  verificationNotifications: many(verificationNotifications),
}));

export const loadsRelations = relations(loads, ({ one, many }) => ({
  shipper: one(users, {
    fields: [loads.shipperUserId],
    references: [users.id],
  }),
  bids: many(bids),
  shipments: many(shipments),
}));

export const bidsRelations = relations(bids, ({ one }) => ({
  load: one(loads, {
    fields: [bids.loadId],
    references: [loads.id],
  }),
  carrier: one(users, {
    fields: [bids.carrierUserId],
    references: [users.id],
  }),
}));

export const shipmentsRelations = relations(shipments, ({ one, many }) => ({
  load: one(loads, {
    fields: [shipments.loadId],
    references: [loads.id],
  }),
  disruptions: many(shipmentDisruptions),
}));

export const shipmentDisruptionsRelations = relations(shipmentDisruptions, ({ one }) => ({
  shipment: one(shipments, {
    fields: [shipmentDisruptions.shipmentId],
    references: [shipments.id],
  }),
  reporter: one(users, {
    fields: [shipmentDisruptions.reportedByUserId],
    references: [users.id],
  }),
}));

export const vehiclesRelations = relations(vehicles, ({ one }) => ({
  carrier: one(users, {
    fields: [vehicles.carrierUserId],
    references: [users.id],
  }),
}));

export const driversRelations = relations(drivers, ({ one }) => ({
  carrier: one(users, {
    fields: [drivers.carrierUserId],
    references: [users.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id],
  }),
}));

export const verificationNotificationsRelations = relations(
  verificationNotifications,
  ({ one }) => ({
    user: one(users, {
      fields: [verificationNotifications.userId],
      references: [users.id],
    }),
  })
);

