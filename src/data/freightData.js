export const TRUST_PILLARS = [
  {
    id: 'asset-light',
    kicker: 'Marketplace Model',
    title: 'Zero Owned Fleet Conflict',
    detail:
      'Pak Dispatched connects shippers directly with independent carriers and transport fleets without competing on trucks.',
  },
  {
    id: 'corridors',
    kicker: 'Highway Coverage',
    title: 'M-5 · M-2 · M-4 · N-55',
    detail:
      'Structured intercity road coordination linking maritime ports, dry ports, and industrial estates nationwide.',
  },
  {
    id: 'pricing',
    kicker: 'Commercial Clarity',
    title: 'Direct PKR Bidding',
    detail:
      'Compare itemized carrier rate offers, vehicle classes, and transit windows side by side before confirming dispatch.',
  },
  {
    id: 'records',
    kicker: 'Dispatch Governance',
    title: '5-Stage Milestone Logs',
    detail:
      'Standardized booking confirmation, driver assignment, transit checkpoints, and digital bilty handoff.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Publish Load Specifications',
    summary:
      'Shippers submit pickup terminal, destination city, cargo weight, pickup schedule, and required vehicle category.',
    previewTitle: 'Karachi SITE → Lahore Sundar',
    previewMeta: '24 Tons · 40ft Container Trailer · Scheduled Pickup 08:00 PKT',
    previewNote: 'Listed on the digital load board for carriers covering the M-5 corridor',
  },
  {
    step: '02',
    title: 'Compare Independent Carrier Quotes',
    summary:
      'Registered transport operators review load specifications and submit direct PKR rate offers with estimated transit windows.',
    previewTitle: 'Structured PKR Quote Comparison',
    previewMeta: 'PKR 188,000 – PKR 196,000 · Estimated transit 18–20 hrs',
    previewNote: 'Evaluate offered rates, vehicle equipment, and operator profiles without phone-tag',
  },
  {
    step: '03',
    title: 'Confirm Booking & Assign Driver',
    summary:
      'Accept the preferred quote to lock the booking. The carrier assigns a specific registration plate and HTV-licensed driver.',
    previewTitle: 'Assigned Unit: KHI-8841 (40ft High-Cube)',
    previewMeta: 'Agreed Rate: PKR 188,000 · Driver & Vehicle Logged',
    previewNote: 'Confirmed dispatch record shared across both shipper and carrier workspaces',
  },
  {
    step: '04',
    title: 'Coordinate Transit & Delivery Proof',
    summary:
      'Track milestone progression from factory gate pickup through motorway toll checkpoints to signed bilty completion.',
    previewTitle: 'In Transit · Sukkur M-5 Interchange',
    previewMeta: 'Consignment SHP-9401 · Bound for Port Qasim Gate 4',
    previewNote: 'Full activity log and delivery confirmation stored against the shipment ID',
  },
];

export const SHIPPER_CAPABILITIES = [
  {
    title: 'Structured Load Publishing',
    description:
      'Specify exact pickup gates, cargo tonnage, packaging requirements, and target PKR budget in under two minutes.',
  },
  {
    title: 'Side-by-Side PKR Bid Review',
    description:
      'Evaluate multiple carrier proposals on rate, transit duration, and equipment availability inside one workspace.',
  },
  {
    title: 'Centralized Dispatch & Bilty Records',
    description:
      'Monitor active consignments, assigned drivers, and completed proof-of-delivery records without scattered spreadsheets.',
  },
];

export const CARRIER_CAPABILITIES = [
  {
    title: 'Direct Access to Commercial Cargo',
    description:
      'Browse active industrial, textile, FMCG, agricultural, and steel loads filtered by origin city and truck type.',
  },
  {
    title: 'Cut Empty Backhaul Mileage',
    description:
      'Submit PKR quotes on return corridors—such as Faisalabad to Karachi or Lahore to Islamabad—before trucks leave yard.',
  },
  {
    title: 'Fleet & Driver Roster Management',
    description:
      'Organize active bookings, vehicle registration availability, HTV driver assignments, and completed trips in one portal.',
  },
];

export const TRUCK_CATEGORIES = [
  {
    id: 'flatbed',
    name: 'Flatbed',
    capacity: '22 – 35 Tons',
    useCase: 'Structural steel coils, heavy machinery, pipes, and oversized industrial cargo.',
    corridors: 'Port Qasim, SITE Karachi, Hattar, and M-5 steel corridors',
  },
  {
    id: 'container',
    name: 'Container',
    capacity: '20ft / 40ft High-Cube',
    useCase: 'Export textiles, sealed dry cargo, customs-bonded import containers, and garments.',
    corridors: 'Karachi Port & Port Qasim to Lahore, Faisalabad, and Sialkot dry ports',
  },
  {
    id: 'mazda',
    name: 'Mazda',
    capacity: '3 – 6 Tons (14ft – 18ft)',
    useCase: 'Regional FMCG distribution, cartons, retail wholesale, and agile urban terminal runs.',
    corridors: 'Intra-Punjab, Lahore–Gujranwala–Sialkot, and Karachi–Hyderabad',
  },
  {
    id: '10-wheeler',
    name: '10-Wheeler',
    capacity: '12 – 18 Tons',
    useCase: 'Palletized packaged foods, industrial chemicals, flour, rice sacks, and hardware.',
    corridors: 'Lahore to Islamabad, Multan to Faisalabad, and N-5 regional distribution',
  },
  {
    id: '22-wheeler',
    name: '22-Wheeler',
    capacity: '30 – 45+ Tons',
    useCase: 'Bulk cement, grain, heavy plant components, and high-volume long-haul freight.',
    corridors: 'National M-5, N-55 Indus Highway, and port-to-upcountry bulk freight',
  },
  {
    id: 'refrigerated',
    name: 'Refrigerated Truck',
    capacity: '5 – 20 Tons (Temp-Controlled)',
    useCase: 'Pharmaceuticals, cold-chain dairy, fresh produce, and temperature-sensitive medical goods.',
    corridors: 'Islamabad–Lahore–Karachi cold-chain corridors',
  },
];

export const FEATURED_CORRIDORS = [
  {
    id: 'COR-KHI-LHE',
    route: 'Karachi to Lahore',
    originHub: 'SITE / Port Qasim, Karachi',
    destinationHub: 'Sundar Industrial Estate, Lahore',
    highway: 'M-5 / M-3 Motorway',
    distanceKm: 1210,
    transitWindow: '18 – 22 hrs',
    vehicleClass: 'Container / 22-Wheeler',
    baseRatePkr: 'PKR 195,000',
  },
  {
    id: 'COR-KHI-FSD',
    route: 'Karachi to Faisalabad',
    originHub: 'Port Qasim Terminal, Karachi',
    destinationHub: 'M-3 Industrial City, Faisalabad',
    highway: 'M-5 / M-4 Motorway',
    distanceKm: 1140,
    transitWindow: '17 – 20 hrs',
    vehicleClass: 'Container / 10-Wheeler',
    baseRatePkr: 'PKR 162,000',
  },
  {
    id: 'COR-LHE-ISB',
    route: 'Lahore to Islamabad',
    originHub: 'Kot Lakhpat / Sundar, Lahore',
    destinationHub: 'I-10 Dry Port, Islamabad',
    highway: 'M-2 Motorway',
    distanceKm: 375,
    transitWindow: '5 – 6 hrs',
    vehicleClass: 'Mazda / 10-Wheeler',
    baseRatePkr: 'PKR 72,000',
  },
  {
    id: 'COR-MUX-KHI',
    route: 'Multan to Karachi',
    originHub: 'Multan Freight Park, M-5',
    destinationHub: 'Korangi / Port Qasim, Karachi',
    highway: 'M-5 Motorway',
    distanceKm: 920,
    transitWindow: '14 – 16 hrs',
    vehicleClass: '10-Wheeler / 22-Wheeler',
    baseRatePkr: 'PKR 148,000',
  },
  {
    id: 'COR-FSD-HYD',
    route: 'Faisalabad to Hyderabad',
    originHub: 'Faisalabad Textile Zone',
    destinationHub: 'SITE Phase II, Hyderabad',
    highway: 'M-4 / M-5 / N-5 Corridor',
    distanceKm: 995,
    transitWindow: '15 – 18 hrs',
    vehicleClass: 'Container / Flatbed',
    baseRatePkr: 'PKR 145,000',
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    id: 'marketplace-neutrality',
    title: 'Neutral Digital Marketplace — No Owned Trucks',
    description:
      'Because Pak Dispatched does not own vehicles, shippers receive competitive bids from independent carriers and transporters gain fair access to commercial freight.',
  },
  {
    id: 'structured-specs',
    title: 'Standardized Load & Equipment Specifications',
    description:
      'Every shipment listing captures exact origin gates, tonnage, cargo category, truck class, and target PKR budget before quoting begins.',
  },
  {
    id: 'transparent-pkr',
    title: 'Transparent PKR Quote & Margin Visibility',
    description:
      'Compare competing carrier bids alongside estimated transit hours without informal rate guesswork or hidden broker markups.',
  },
  {
    id: 'issue-resolution',
    title: 'Integrated Dispatch & Support Governance',
    description:
      'Dedicated Complaints & Support Center lets both parties document gate delays, bilty paperwork, or billing questions against any shipment ID.',
  },
];

export const HOMEPAGE_FAQS = [
  {
    id: 'faq-fleet',
    question: 'Does Pak Dispatched own its own trucks?',
    answer:
      'No. Pak Dispatched operates strictly as a digital freight marketplace connecting commercial shippers and loaders with independent carriers and transport fleet operators across Pakistan.',
  },
  {
    id: 'faq-quoting',
    question: 'How do shippers receive and compare freight quotes?',
    answer:
      'Shippers publish load specifications—including pickup city, destination, cargo weight, truck category, and target PKR budget—from the Shipper Dashboard. Verified carriers submit itemized PKR quotes and transit estimates that shippers compare side by side.',
  },
  {
    id: 'faq-carriers',
    question: 'What types of transporters can register as carriers?',
    answer:
      'Independent fleet operators, transport companies, and owner-operators running Flatbeds, Containers, Mazdas, 10-Wheelers, 22-Wheelers, or Refrigerated Trucks can create a Carrier account, list vehicles and HTV drivers, and bid on posted loads.',
  },
  {
    id: 'faq-tracking',
    question: 'How are active shipments tracked across corridors?',
    answer:
      'Confirmed bookings progress through a five-stage dispatch timeline: Booking Confirmed, Driver Assigned, Shipment Picked Up, In Transit, and Delivered, complete with checkpoint activity logs and bilty delivery proof records.',
  },
  {
    id: 'faq-accounts',
    question: 'How do shippers and carriers sign in and manage accounts?',
    answer:
      'Sign in with Google and complete an organization profile with FBR NTN, registration numbers, and compliance certificates. Gemini AI screens documents before Administrator approval unlocks your Shipper or Carrier dashboard.',
  },
  {
    id: 'faq-policies',
    question: 'What are Pak Dispatched fees, breakdown rules, and delay penalties?',
    answer:
      'Shippers post loads with zero listing fee and fund protected escrow. Completed hauls carry a flat 3% platform fee. Genuine breakdowns verified via live camera and GPS lock incur PKR 0 penalty; unverified delays beyond a 2-hour grace period incur 0.5% per hour (capped at 10%).',
  },
];

export const ABOUT_PRINCIPLES = [
  {
    id: 'zero-fleet',
    metric: '0 Trucks Owned',
    label: 'Neutral Marketplace',
    detail: 'We never compete with participating fleets for loads or routes.',
  },
  {
    id: 'flat-fee',
    metric: '3% Flat Fee',
    label: 'Escrow Settlement',
    detail: 'Zero shipper listing fees and zero hidden middleman commissions.',
  },
  {
    id: 'sla-protection',
    metric: '2h Grace · 0.5%/hr',
    label: 'Fair Delay SLA',
    detail: 'PKR 0 deduction for camera-verified breakdowns; max 10% cap on unverified delays.',
  },
  {
    id: 'ai-kyc',
    metric: 'NTN + AI KYC',
    label: 'Verified Network',
    detail: 'Every company passes Gemini AI document forensics and Admin review.',
  },
];

export const SHIPPER_BENEFITS = [
  {
    title: 'Zero Listing Fee & Transparent PKR Bids',
    description:
      'Post intercity full-truckload cargo free of charge and compare competing carrier PKR rates, truck classes, and transit ETAs side by side.',
  },
  {
    title: 'Protected Escrow Fare Settlement',
    description:
      'Agreed freight fares stay held in marketplace escrow and are released only after delivery milestones and bilty confirmation.',
  },
  {
    title: 'FBR NTN & AI-Screened Fleet Operators',
    description:
      'Every carrier passes FBR NTN, SECP/route permit, CNIC, and HTV driver verification screened against forgery before quoting on your cargo.',
  },
  {
    title: 'Verified Breakdowns & SLA Accountability',
    description:
      'Live GPS checkpoints confirm genuine highway breakdowns while unverified delays past the 2-hour grace window automatically protect your freight SLA.',
  },
];

export const CARRIER_BENEFITS = [
  {
    title: 'Direct Commercial Loads Across Major Highways',
    description:
      'Access active factory, port, textile, and FMCG freight across M-5, M-4, M-3, M-2, and N-55 without paying multi-layer broker commissions.',
  },
  {
    title: 'Flat 3% Platform Commission on Completed Hauls',
    description:
      'Keep 97% of your agreed PKR freight rate with clear itemized payout math shown upfront before you confirm any load.',
  },
  {
    title: 'Eliminate Empty Backhaul Trips',
    description:
      'Browse return-corridor loads from Faisalabad, Lahore, Multan, and Islamabad to Karachi before your vehicle leaves the unloading dock.',
  },
  {
    title: 'Zero Penalty for Camera-Verified Breakdowns',
    description:
      'If mechanical failure, tire bursts, or highway closures happen mid-route, capturing live in-app camera proof with GPS lock waives all late-arrival penalties.',
  },
];

export const SLA_SCHEDULE = [
  {
    condition: 'On-Time Delivery or Within 2-Hour Grace Window',
    verification: 'Milestone ETA timestamp',
    deduction: 'PKR 0 (0%)',
    outcome: 'Full 97% net carrier payout released from escrow',
  },
  {
    condition: 'Genuine Breakdown / Accident / Highway Closure',
    verification: 'Live camera photo + stationary GPS & speed lock',
    deduction: 'PKR 0 (Waived)',
    outcome: 'Penalty waived; dispatch alert sent to shipper immediately',
  },
  {
    condition: 'Unverified Delay Beyond 2-Hour Grace Period',
    verification: 'No valid live breakdown proof logged',
    deduction: '0.5% fare / hour',
    outcome: 'Deducted hourly past grace window, strictly capped at 10% max',
  },
];

export const COMPANY_POLICIES = [
  {
    id: 'policy-commission-escrow',
    category: 'Fees & Escrow',
    code: 'POL-01',
    headlineMetric: '3% Flat Fee · 0% Listing Fee',
    title: 'Transparent Commission & Escrow Settlement Policy',
    summary:
      'Shippers pay zero fee to post loads. Once a quote is accepted, the agreed PKR fare is secured in escrow and settled upon confirmed delivery.',
    appliesTo: 'All Shippers & Carriers',
    enforcement: '3% marketplace fee deducted from carrier payout at settlement',
    basis: 'Escrow ledger & confirmed digital bilty',
  },
  {
    id: 'policy-delay-breakdown',
    category: 'Delay & SLA',
    code: 'POL-02',
    headlineMetric: '2h Grace · 0.5%/hr (Max 10%)',
    title: 'Delivery SLA, Breakdown Proof & Delay Penalty Policy',
    summary:
      'Carriers commit to an estimated transit window at dispatch. Verified mechanical issues backed by live camera capture + GPS speed lock incur PKR 0 penalty.',
    appliesTo: 'Active In-Transit Shipments',
    enforcement: 'PKR 0 with valid proof; 0.5%/hr past 2h grace capped at 10%',
    basis: 'Live camera capture (no gallery uploads) + GPS coordinate & speed check',
  },
  {
    id: 'policy-kyc-fraud',
    category: 'KYC & Anti-Fraud',
    code: 'POL-03',
    headlineMetric: 'Gemini AI + Admin KYC',
    title: 'Identity, NTN & Document Anti-Fraud Policy',
    summary:
      'All accounts undergo mandatory FBR NTN, SECP/route permit, driver CNIC, and HTV license screening. Gemini AI flags tampered, duplicate, or forged files before human review.',
    appliesTo: 'Onboarding & Fleet Rosters',
    enforcement: 'Dashboards stay locked until compliance approval is granted',
    basis: 'AI forensic screening + Administrator document audit',
  },
  {
    id: 'policy-disputes',
    category: 'Disputes',
    code: 'POL-04',
    headlineMetric: 'Shipment-Linked Audit',
    title: 'Complaints, Detention & Escalation Policy',
    summary:
      'Factory gate detention, weight mismatches, bilty discrepancies, or breakdown reviews must be filed through the Complaints & Support Center tied to the shipment ID.',
    appliesTo: 'Shippers, Carriers & Operations Desk',
    enforcement: 'Escrow payout pauses while Operations reviews GPS & photo evidence',
    basis: '5-stage timeline log, GPS trail & support ticket audit',
  },
];

export const SERVICES_LIST = [
  {
    id: 'freight-transportation',
    title: 'Intercity Truckload Dispatch',
    subtitle: 'Full-Truckload & Container Haulage',
    description:
      'Coordinate commercial cargo movement between Karachi Port, Port Qasim, Lahore Sundar, Faisalabad M-3, Multan, Hyderabad, and Islamabad dry ports.',
    meta: 'M-5 · M-2 · M-4 · N-55 Corridors',
    featured: true,
  },
  {
    id: 'verified-carriers',
    title: 'Independent Carrier Network',
    subtitle: 'Fleet Profiles & Equipment Specs',
    description:
      'Connect directly with transport operators running Flatbeds, Containers, Mazdas, 10-Wheelers, 22-Wheelers, and Refrigerated units.',
    meta: 'Truck Classes · Fleet Rosters · Driver Records',
    featured: false,
  },
  {
    id: 'shipment-tracking',
    title: 'Milestone & Bilty Coordination',
    subtitle: 'Dispatch-to-Delivery Records',
    description:
      'Keep procurement and warehouse teams aligned with five-stage shipment timelines, assigned driver info, and digital delivery confirmation.',
    meta: '5-Stage Dispatch Timeline · Digital Record',
    featured: false,
  },
  {
    id: 'business-connectivity',
    title: 'Dedicated Shipper & Carrier Portals',
    subtitle: 'Role-Based Dispatch Workspaces',
    description:
      'Loaders manage tenders and bids in the Shipper Portal, while transporters manage quotes, bookings, vehicles, and drivers in the Carrier Portal.',
    meta: 'Role-Based Freight Workspaces',
    featured: true,
  },
];

export const CITY_HUBS = [
  'Karachi (Port Qasim / SITE)',
  'Lahore (Sundar Industrial Estate)',
  'Islamabad / Rawalpindi (I-10 Dry Port)',
  'Faisalabad (M-3 Industrial City)',
  'Multan (M-5 Freight Park)',
  'Hyderabad (SITE Phase II)',
  'Sialkot (Dry Port Terminal)',
  'Peshawar (Chamkani Hub)',
];

export const VEHICLE_CLASSES = [
  'Mazda / 14ft–18ft Box Truck (3 – 6 Tons)',
  '10-Wheeler Rigid Truck (12 – 18 Tons)',
  '20ft / 40ft Container Trailer (20 – 32 Tons)',
  'Flatbed Heavy Haul (Steel / Machinery)',
  '22-Wheeler Bulk Trailer (30 – 45+ Tons)',
  'Refrigerated (Reefer) Truck',
];

export const PAKISTAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Hyderabad',
  'Sialkot',
  'Gujranwala',
  'Peshawar',
  'Quetta',
  'Sukkur',
  'Sahiwal',
  'Gwadar',
];

export const TRANSPORT_TYPES = [
  'Container Trailer (20ft / 40ft)',
  'Mazda / Light Commercial Truck',
  '10-Wheeler Rigid Truck',
  '22-Wheeler Heavy Trailer',
  'Flatbed Heavy Haul',
  'Refrigerated (Reefer) Truck',
  'Shahzor / Mini Pickup (1 – 3 Tons)',
  'Tanker / Liquid Bulk Carrier',
];
