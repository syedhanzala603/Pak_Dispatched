export const NETWORK_METRICS = [
  {
    id: 'carriers',
    value: '2,400+',
    label: 'Verified Carriers',
    detail: 'CNIC & fitness-checked highway fleets',
  },
  {
    id: 'dispatches',
    value: '18,500+',
    label: 'Loads Dispatched',
    detail: 'Completed across M-5, M-2 & N-55 spines',
  },
  {
    id: 'hubs',
    value: '14 Hubs',
    label: 'Regional Freight Terminals',
    detail: 'Karachi, Lahore, Islamabad, Multan & Faisalabad',
  },
  {
    id: 'ontime',
    value: '97.4%',
    label: 'On-Time Corridor Rate',
    detail: 'Standardized pickup and gate check-ins',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Post Your Load',
    summary:
      'Enter pickup terminal, drop-off city, cargo weight, and required truck class in under two minutes.',
    previewTitle: 'Karachi SITE → Lahore Sundar',
    previewMeta: '22 Tons · 40ft Container Trailer · Pickup Tomorrow 08:00 PKT',
    previewNote: 'Broadcasted to 38 vetted M-5 corridor operators',
  },
  {
    step: '02',
    title: 'Receive Carrier Bids',
    summary:
      'Verified transport operators along your corridor submit competitive PKR quotes with clear transit windows.',
    previewTitle: '3 Verified Corridor Bids Received',
    previewMeta: 'PKR 188,000 – PKR 196,000 · Avg. transit 19 hrs',
    previewNote: 'All quotes include driver CNIC & vehicle registration check',
  },
  {
    step: '03',
    title: 'Choose Your Carrier',
    summary:
      'Compare operator ratings, equipment compliance, and scheduled arrival times before locking in your carrier.',
    previewTitle: 'Carrier Selected: Al-Madina Logistics',
    previewMeta: 'Bid Accepted: PKR 188,000 · 4.9★ Corridor Record',
    previewNote: 'Digital bilty & gate pass issued automatically',
  },
  {
    step: '04',
    title: 'Track Your Shipment',
    summary:
      'Follow milestone check-ins across major interchanges from origin loading bay to verified proof of delivery.',
    previewTitle: 'In Transit · Sukkur M-5 Interchange',
    previewMeta: 'Consignment PKD-4821 · ETA Lahore 04:30 PKT',
    previewNote: 'Warehouse receiver notified ahead of arrival',
  },
];

export const SERVICES_LIST = [
  {
    id: 'freight-transportation',
    title: 'Freight Transportation',
    subtitle: 'Full-Truckload & Container Haulage',
    description:
      'Reliable intercity freight movement across Karachi, Lahore, Islamabad, Faisalabad, Multan, and Peshawar using standardized box trucks, flatbeds, and 20ft/40ft container trailers.',
    meta: 'M-5 · M-2 · N-55 · M-1 Corridors',
    featured: true,
  },
  {
    id: 'verified-carriers',
    title: 'Verified Carriers',
    subtitle: 'Screened Fleet Partners',
    description:
      'Every transport provider undergoes CNIC, driving license, route permit, and vehicle fitness verification before quoting on business shipments.',
    meta: '100% Documented Fleets · Zero Unvetted Brokers',
    featured: false,
  },
  {
    id: 'shipment-tracking',
    title: 'Shipment Tracking',
    subtitle: 'Corridor Milestone Visibility',
    description:
      'Stay updated from warehouse gate loading through highway toll checkpoints to signed proof-of-delivery at the receiving dock.',
    meta: 'Live Checkpoint Updates · Digital Bilty',
    featured: false,
  },
  {
    id: 'business-connectivity',
    title: 'Business Connectivity',
    subtitle: 'Direct Shipper-to-Fleet Network',
    description:
      'Connect manufacturers, textile exporters, FMCG distributors, and agricultural suppliers directly with dependable regional transporters without opaque middlemen.',
    meta: '14 Industrial Hubs · Dedicated Dispatch Desk',
    featured: true,
  },
];

export const WHY_CHOOSE_ITEMS = [
  {
    id: 'verified-network',
    title: 'Verified Business Network',
    description:
      'Both shippers and fleet operators are onboarded with verified company registration, NTN/CNIC records, and active highway insurance checks.',
  },
  {
    id: 'transparent-bidding',
    title: 'Transparent Bidding',
    description:
      'Compare itemized PKR bids side by side with zero hidden brokerage markups, clear detention terms, and predictable corridor pricing.',
  },
  {
    id: 'shipment-visibility',
    title: 'Shipment Visibility',
    description:
      'Keep procurement and warehouse teams aligned with structured route milestones, driver contact details, and digital delivery confirmations.',
  },
  {
    id: 'dedicated-support',
    title: 'Dedicated Support',
    description:
      'Our Karachi and Lahore dispatch coordinators assist with urgent re-routing, port clearance timing, and high-priority commercial loads 24/7.',
  },
];

export const FEATURED_CORRIDORS = [
  {
    id: 'COR-KHI-LHE',
    route: 'Karachi Port — Lahore Sundar',
    highway: 'M-5 / M-3 Motorway',
    distanceKm: 1210,
    transitWindow: '18 – 22 hrs',
    vehicleClass: '40ft Container Trailer',
    baseRatePkr: 'PKR 195,000',
    status: 'Active',
  },
  {
    id: 'COR-LHE-ISB',
    route: 'Lahore — Islamabad I-10 Dry Port',
    highway: 'M-2 Motorway',
    distanceKm: 375,
    transitWindow: '5 – 6 hrs',
    vehicleClass: '10-Wheeler Box Mazda',
    baseRatePkr: 'PKR 68,000',
    status: 'Active',
  },
  {
    id: 'COR-FSD-KHI',
    route: 'Faisalabad Textile Zone — Port Qasim',
    highway: 'M-4 / M-5 Corridor',
    distanceKm: 1140,
    transitWindow: '17 – 20 hrs',
    vehicleClass: '20ft Export Container',
    baseRatePkr: 'PKR 152,000',
    status: 'Scheduled',
  },
  {
    id: 'COR-MUX-PSH',
    route: 'Multan Logistics Park — Peshawar Ring Rd',
    highway: 'M-4 / M-1 Motorway',
    distanceKm: 640,
    transitWindow: '9 – 11 hrs',
    vehicleClass: 'Flatbed 22-Wheeler',
    baseRatePkr: 'PKR 140,000',
    status: 'Active',
  },
];

export const CITY_HUBS = [
  'Karachi (Port Qasim / SITE)',
  'Lahore (Sundar Industrial Estate)',
  'Islamabad / Rawalpindi (I-10 Dry Port)',
  'Faisalabad (M-3 Industrial City)',
  'Multan (M-5 Freight Park)',
  'Sialkot (Dry Port Terminal)',
  'Peshawar (Chamkani Hub)',
  'Quetta (Chaman Link Terminal)',
];

export const VEHICLE_CLASSES = [
  'Shehzore / 14ft Box Truck (Up to 2.5 Tons)',
  '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)',
  '20ft Container Trailer (Up to 22 Tons)',
  '40ft High-Cube Trailer (Up to 32 Tons)',
  'Flatbed Heavy Haul (Industrial / Steel)',
];

export const PAKISTAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Sialkot',
  'Gujranwala',
  'Peshawar',
  'Quetta',
  'Hyderabad',
  'Sukkur',
  'Sahiwal',
  'Gwadar',
];

export const TRANSPORT_TYPES = [
  'Container Trailer (20ft / 40ft)',
  '10-Wheeler Mazda / Rigid Truck',
  'Shehzore / Light Commercial Box',
  'Flatbed Heavy Haul',
  'Refrigerated (Reefer) Fleet',
  'Multi-Class Commercial Fleet',
];
