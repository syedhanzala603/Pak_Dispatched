import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {useLanguage} from '../context/LanguageContext.jsx';

interface RouteSeoMeta {
  title: string;
  description: string;
  titleUr: string;
  descriptionUr: string;
  robots: string;
}

const DEFAULT_SEO: RouteSeoMeta = {
  title: 'Pak Dispatched — Pakistan B2B Digital Freight Marketplace',
  description:
    'Asset-light B2B freight marketplace in Pakistan connecting verified shippers and carriers with transparent PKR bidding, escrow, and live dispatch tracking.',
  titleUr: 'پاک ڈسپیچڈ — پاکستان کا B2B ڈیجیٹل فریٹ مارکیٹ پلیس',
  descriptionUr:
    'پاکستان کا ڈیجیٹل فریٹ مارکیٹ پلیس جو تصدیق شدہ شپرز اور کیریئرز کو شفاف PKR بولی، ایسکرو اور لائیو ٹریکنگ کے ذریعے جوڑتا ہے۔',
  robots: 'index, follow',
};

const ROUTE_SEO: Array<{match: (pathname: string) => boolean; meta: RouteSeoMeta}> = [
  {
    match: (p) => p === '/',
    meta: DEFAULT_SEO,
  },
  {
    match: (p) => p === '/about' || p === '/policies',
    meta: {
      title: 'About & Company Policies — Pak Dispatched Freight',
      description:
        'Explore Pak Dispatched shipper & carrier benefits, 3% flat escrow fee, FBR NTN & AI KYC verification, breakdown camera rules, and delivery SLA policy.',
      titleUr: 'ہمارے بارے میں اور پالیسیاں — پاک ڈسپیچڈ فریٹ',
      descriptionUr:
        'پاک ڈسپیچڈ کے شپر و کیریئر فوائد، 3% ایسکرو فیس، FBR NTN و AI KYC تصدیق، لائیو کیمرہ بریک ڈاؤن اصول اور تاخیر SLA پالیسی جانیں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/for-businesses',
    meta: {
      title: 'For Businesses & Shippers — Pak Dispatched Freight',
      description:
        'Estimate Pakistan intercity truckload rates in PKR, publish structured factory cargo tenders, and manage verified dispatch records across M-5 and M-2.',
      titleUr: 'کاروبار اور شپرز کے لیے — پاک ڈسپیچڈ فریٹ',
      descriptionUr:
        'پاکستان بھر میں انٹر سٹی ٹرک کرائے کا اندازہ لگائیں، کارگو لوڈز شائع کریں اور ایم-5 و ایم-2 پر تصدیق شدہ ڈسپیچ کا انتظام کریں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/find-loads',
    meta: {
      title: 'Find Freight Loads Across Pakistan — Pak Dispatched',
      description:
        'Browse commercial full-truckload cargo across Karachi, Lahore, Faisalabad, Multan, and Islamabad corridors and quote direct PKR rates.',
      titleUr: 'پاکستان بھر میں فریٹ لوڈز تلاش کریں — پاک ڈسپیچڈ',
      descriptionUr:
        'کراچی، لاہور، فیصل آباد، ملتان اور اسلام آباد کوریڈورز پر دستیاب تجارتی لوڈز دیکھیں اور براہ راست PKR بولی لگائیں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p.startsWith('/track') || p.startsWith('/shipments'),
    meta: {
      title: 'Track Freight Shipment & Bilty — Pak Dispatched',
      description:
        'Inspect 5-stage highway shipment milestones, assigned HTV drivers, GPS checkpoints, breakdown proof logs, and digital bilty confirmation.',
      titleUr: 'شپمنٹ اور بلٹی ٹریک کریں — پاک ڈسپیچڈ',
      descriptionUr:
        '5 مرحلہ ہائی وے شپمنٹ اسٹیٹس، تفویض شدہ ڈرائیورز، لائیو GPS چیک پوائنٹس، بریک ڈاؤن لاگز اور ڈیجیٹل بلٹی دیکھیں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/contact',
    meta: {
      title: 'Contact Regional Dispatch Desks — Pak Dispatched',
      description:
        'Reach Pak Dispatched operations desks in Karachi, Lahore, and Islamabad for commercial load corridors, carrier fleet onboarding, or SLA support.',
      titleUr: 'علاقائی ڈسپیچ ڈیسک سے رابطہ کریں — پاک ڈسپیچڈ',
      descriptionUr:
        'کارگو کوریڈورز، فلیٹ رجسٹریشن یا سپورٹ کے لیے کراچی، لاہور اور اسلام آباد میں پاک ڈسپیچڈ کے آپریشنز ڈیسک سے رابطہ کریں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/become-carrier' || p === '/sign-up' || p === '/get-started',
    meta: {
      title: 'Register Shipper or Carrier Fleet — Pak Dispatched',
      description:
        'Create a verified Pak Dispatched account using your FBR NTN, company registration, and compliance certificates to post cargo or quote PKR freight rates.',
      titleUr: 'شپر یا کیریئر فلیٹ رجسٹر کریں — پاک ڈسپیچڈ',
      descriptionUr:
        'اپنے FBR NTN اور کمپنی دستاویزات کے ساتھ پاک ڈسپیچڈ اکاؤنٹ بنائیں اور کارگو پوسٹ کریں یا PKR بولی لگائیں۔',
      robots: 'index, follow',
    },
  },
  {
    match: (p) =>
      p.startsWith('/dashboard') ||
      p.startsWith('/admin') ||
      p.startsWith('/verification-status') ||
      p === '/sign-in',
    meta: {
      title: 'Workspace Portal — Pak Dispatched Freight Marketplace',
      description:
        'Secure freight dispatch, load management, escrow settlement, and compliance review workspace for verified Pak Dispatched users.',
      titleUr: 'ورک اسپیس پورٹل — پاک ڈسپیچڈ فریٹ مارکیٹ پلیس',
      descriptionUr:
        'تصدیق شدہ صارفین کے لیے محفوظ فریٹ ڈسپیچ، لوڈ مینجمنٹ، ایسکرو اور تصدیقی ورک اسپیس۔',
      robots: 'noindex, nofollow',
    },
  },
];

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function SeoManager() {
  const {pathname, hash} = useLocation();
  const {isUrdu} = useLanguage();

  useEffect(() => {
    const matched = ROUTE_SEO.find((entry) => entry.match(pathname))?.meta ?? DEFAULT_SEO;

    let title = isUrdu ? matched.titleUr : matched.title;
    let description = isUrdu ? matched.descriptionUr : matched.description;

    if (pathname === '/about' && hash === '#benefits') {
      title = isUrdu
        ? 'شپر اور کیریئر فوائد — پاک ڈسپیچڈ فریٹ'
        : 'Shipper & Carrier Benefits — Pak Dispatched Freight';
      description = isUrdu
        ? 'پاکستان بھر میں زیرو لسٹنگ فیس، محفوظ ایسکرو، واپسی کے لوڈز اور تصدیق شدہ فلیٹ تک رسائی کے فوائد جانیں۔'
        : 'Discover zero listing fees, protected PKR escrow, direct return-corridor loads, and verified fleet access for shippers and carriers across Pakistan.';
    } else if (pathname === '/about' && hash === '#policies') {
      title = isUrdu
        ? 'کمپنی پالیسیاں، 3% فیس اور SLA اصول — پاک ڈسپیچڈ'
        : 'Company Policies, 3% Fee & SLA Rules — Pak Dispatched';
      description = isUrdu
        ? 'پاک ڈسپیچڈ کی 3% ایسکرو فیس، FBR NTN و AI KYC تصدیق، کیمرہ بریک ڈاؤن معافی اور تاخیر SLA پالیسی پڑھیں۔'
        : 'Read Pak Dispatched escrow fee rules (3%), FBR NTN & AI KYC verification, camera-verified breakdown waivers, and the 2-hour delay SLA schedule.';
    }

    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const canonicalUrl = `${window.location.origin}${cleanPath}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', matched.robots);
    upsertMeta('property', 'og:locale', isUrdu ? 'ur_PK' : 'en_PK');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertCanonical(canonicalUrl);
  }, [pathname, hash, isUrdu]);

  return null;
}
