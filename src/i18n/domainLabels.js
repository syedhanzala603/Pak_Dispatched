import {
  CARGO_CATEGORIES,
  SHIPPER_CITIES,
  TRUCK_REQUIREMENTS,
} from '../data/shipperData.js';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} from '../data/complaintsData.js';
import { PAKISTAN_CITIES, TRANSPORT_TYPES } from '../data/freightData.js';

const CITY_UR = {
  Karachi: 'کراچی',
  Lahore: 'لاہور',
  Islamabad: 'اسلام آباد',
  Rawalpindi: 'راولپنڈی',
  Faisalabad: 'فیصل آباد',
  Multan: 'ملتان',
  Hyderabad: 'حیدرآباد',
  Sialkot: 'سیالکوٹ',
  Gujranwala: 'گوجرانوالہ',
  Peshawar: 'پشاور',
  Quetta: 'کوئٹہ',
  Sukkur: 'سکھر',
  Sahiwal: 'ساہیوال',
  Gwadar: 'گوادر',
};

const CARGO_UR = {
  'Textiles & Garments': 'ٹیکسٹائل اور ملبوسات',
  'FMCG & Packaged Foods': 'روزمرہ اشیاء اور پیک شدہ خوراک',
  'Industrial Machinery': 'صنعتی مشینری',
  'Construction & Steel': 'تعمیرات اور سٹیل',
  'Agriculture & Grain': 'زراعت اور غلہ',
  'Pharmaceuticals & Medical': 'ادویات اور طبی سامان',
  'Electronics & Appliances': 'الیکٹرانکس اور آلات',
};

const TRUCK_UR = {
  'Shehzore / 14ft Box Truck (Up to 2.5 Tons)': 'شہزور / 14 فٹ باکس ٹرک (2.5 ٹن تک)',
  '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)': '10 ویلر مزدا / رجڈ ٹرک (12 ٹن تک)',
  '20ft Container Trailer (Up to 22 Tons)': '20 فٹ کنٹینر ٹریلر (22 ٹن تک)',
  '40ft High-Cube Trailer (Up to 32 Tons)': '40 فٹ ہائی کیوب ٹریلر (32 ٹن تک)',
  'Flatbed Heavy Haul (Steel / Machinery)': 'فلیٹ بیڈ ہیوی ہال (سٹیل / مشینری)',
  'Refrigerated (Reefer) Truck': 'ریفرجی ریٹڈ (ریفر) ٹرک',
  'Container Trailer (20ft / 40ft)': 'کنٹینر ٹریلر (20 فٹ / 40 فٹ)',
  'Mazda / Light Commercial Truck': 'مزدا / لائٹ کمرشل ٹرک',
  '10-Wheeler Rigid Truck': '10 ویلر رجڈ ٹرک',
  '22-Wheeler Heavy Trailer': '22 ویلر ہیوی ٹریلر',
  'Shahzor / Mini Pickup (1 – 3 Tons)': 'شہزور / منی پک اپ (1 تا 3 ٹن)',
  'Tanker / Liquid Bulk Carrier': 'ٹینکر / مائع بلک کیریئر',
};

const STATUS_UR = {
  'Open for Bids': 'بولیوں کے لیے کھلا',
  'Pending Pickup': 'پک اپ کا انتظار',
  'In Transit': 'راستے میں',
  Delivered: 'ڈیلیور ہو گیا',
  Cancelled: 'منسوخ',
  Pending: 'زیر التواء',
  Accepted: 'منظور شدہ',
  Declined: 'مسترد',
  Verified: 'تصدیق شدہ',
  Rejected: 'مسترد شدہ',
  Unverified: 'غیر تصدیق شدہ',
  Submitted: 'جمع شدہ',
  'Under Review': 'زیر غور',
  'In Progress': 'کارروائی جاری',
  'Waiting for User': 'صارف کے جواب کا انتظار',
  Resolved: 'حل شدہ',
  Closed: 'بند',
  Active: 'فعال',
  Available: 'دستیاب',
  'On Route': 'روٹ پر',
  Assigned: 'تفویض شدہ',
  'In Custody': 'ایسکرو میں محفوظ',
  Released: 'جاری کر دیا گیا',
  Cleared: 'کلیئر شدہ',
  Mismatch: 'عدم مطابقت',
  Suspicious: 'مشکوک',
  'No Proof': 'ثبوت موجود نہیں',
};

const PRIORITY_UR = {
  Low: 'کم',
  Medium: 'درمیانہ',
  High: 'فوری / زیادہ',
  Critical: 'انتہائی ہنگامی',
};

const COMPLAINT_CATEGORY_UR = {
  'Website / Technical Issue': 'ویب سائٹ / تکنیکی مسئلہ',
  'Account / Login Problem': 'اکاؤنٹ / لاگ ان مسئلہ',
  'Load / Shipment Issue': 'لوڈ / شپمنٹ مسئلہ',
  'Carrier / Shipper Issue': 'کیریئر / شپر مسئلہ',
  'Payment / Billing Issue': 'ادائیگی / بلنگ مسئلہ',
  'Verification Issue': 'تصدیق کا مسئلہ',
  Other: 'دیگر',
};

const DISRUPTION_CATEGORY_UR = {
  'Highway Closure': 'شاہراہ کی بندش',
  'Traffic Congestion': 'ٹریفک کا دباؤ / جام',
  'Fog / Weather Hold': 'دھند / خراب موسم کی رکاوٹ',
  'Mechanical Inspection': 'مکینیکل معائنہ / مرمت',
  'Toll / Customs Hold': 'ٹول پلازہ / کسٹمز رکاوٹ',
  'Security / Checkpost Delay': 'سکیورٹی / چیک پوسٹ تاخیر',
  'Mechanical Breakdown': 'مکینیکل خرابی',
  'Highway Closure / Accident': 'موٹروے بندش / حادثہ',
  'Weather / Fog Delay': 'موسم / دھند کی وجہ سے تاخیر',
  'Customs / Weighbridge Hold': 'کسٹمز / ویٹ برج چیکنگ',
  'Tyre Burst / Axle Issue': 'ٹائر پھٹنا / ایکسل کا مسئلہ',
  'Fuel / Route Diversion': 'ایندھن / متبادل روٹ',
};

const ROLE_UR = {
  shipper: 'شپر (کارگو بھیجنے والا)',
  carrier: 'کیریئر (ٹرانسپورٹر)',
  admin: 'ایڈمنسٹریٹر',
};

export function tCity(city, lang) {
  if (!city) return '';
  if (lang !== 'ur') return city;
  return CITY_UR[city] || city;
}

export function tRoute(routeText, lang) {
  if (!routeText) return '';
  if (lang !== 'ur') return routeText;
  const parts = String(routeText)
    .split(/\s*(?:→|->| to )\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 2) {
    return `${tCity(parts[0], 'ur')} ← ${tCity(parts[1], 'ur')}`;
  }
  return routeText;
}

export function tCargoCategory(category, lang) {
  if (!category) return '';
  if (lang !== 'ur') return category;
  return CARGO_UR[category] || category;
}

export function tTruckType(truckType, lang) {
  if (!truckType) return '';
  if (lang !== 'ur') return truckType;
  if (TRUCK_UR[truckType]) return TRUCK_UR[truckType];
  // Handle comma-separated carrier fleet types
  if (String(truckType).includes(',')) {
    return String(truckType)
      .split(',')
      .map((item) => {
        const trimmed = item.trim();
        return TRUCK_UR[trimmed] || trimmed;
      })
      .join('، ');
  }
  return truckType;
}

export function tStatus(status, lang) {
  if (!status) return '';
  if (lang !== 'ur') return status;
  return STATUS_UR[status] || status;
}

export function tPriority(priority, lang) {
  if (!priority) return '';
  if (lang !== 'ur') return priority;
  return PRIORITY_UR[priority] || priority;
}

export function tComplaintCategory(category, lang) {
  if (!category) return '';
  if (lang !== 'ur') return category;
  return COMPLAINT_CATEGORY_UR[category] || category;
}

export function tDisruptionCategory(category, lang) {
  if (!category) return '';
  if (lang !== 'ur') return category;
  return DISRUPTION_CATEGORY_UR[category] || category;
}

export function tRole(role, lang) {
  if (!role) return '';
  if (lang !== 'ur') return role;
  return ROLE_UR[String(role).toLowerCase()] || role;
}

export function getShipperCityOptions(lang) {
  return SHIPPER_CITIES.map((city) => ({
    value: city,
    label: tCity(city, lang),
  }));
}

export function getPakistanCityOptions(lang) {
  return PAKISTAN_CITIES.map((city) => ({
    value: city,
    label: tCity(city, lang),
  }));
}

export function getCargoCategoryOptions(lang) {
  return CARGO_CATEGORIES.map((cat) => ({
    value: cat,
    label: tCargoCategory(cat, lang),
  }));
}

export function getTruckRequirementOptions(lang) {
  return TRUCK_REQUIREMENTS.map((truck) => ({
    value: truck,
    label: tTruckType(truck, lang),
  }));
}

export function getTransportTypeOptions(lang) {
  return TRANSPORT_TYPES.map((type) => ({
    value: type,
    label: tTruckType(type, lang),
  }));
}

export function getComplaintCategoryOptions(lang) {
  return COMPLAINT_CATEGORIES.map((cat) => ({
    value: cat,
    label: tComplaintCategory(cat, lang),
  }));
}

export function getComplaintPriorityOptions(lang) {
  return COMPLAINT_PRIORITIES.map((p) => ({
    value: p,
    label: tPriority(p, lang),
  }));
}
