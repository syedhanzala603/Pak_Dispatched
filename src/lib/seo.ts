import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';

interface RouteSeoMeta {
  title: string;
  description: string;
  robots: string;
}

const DEFAULT_SEO: RouteSeoMeta = {
  title: 'Pak Dispatched — Pakistan B2B Digital Freight Marketplace',
  description:
    'Asset-light B2B freight marketplace in Pakistan connecting verified shippers and carriers with transparent PKR bidding, escrow, and live dispatch tracking.',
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
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/for-businesses',
    meta: {
      title: 'For Businesses & Shippers — Pak Dispatched Freight',
      description:
        'Estimate Pakistan intercity truckload rates in PKR, publish structured factory cargo tenders, and manage verified dispatch records across M-5 and M-2.',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/find-loads',
    meta: {
      title: 'Find Freight Loads Across Pakistan — Pak Dispatched',
      description:
        'Browse commercial full-truckload cargo across Karachi, Lahore, Faisalabad, Multan, and Islamabad corridors and quote direct PKR rates.',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p.startsWith('/track') || p.startsWith('/shipments'),
    meta: {
      title: 'Track Freight Shipment & Bilty — Pak Dispatched',
      description:
        'Inspect 5-stage highway shipment milestones, assigned HTV drivers, GPS checkpoints, breakdown proof logs, and digital bilty confirmation.',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/contact',
    meta: {
      title: 'Contact Regional Dispatch Desks — Pak Dispatched',
      description:
        'Reach Pak Dispatched operations desks in Karachi, Lahore, and Islamabad for commercial load corridors, carrier fleet onboarding, or SLA support.',
      robots: 'index, follow',
    },
  },
  {
    match: (p) => p === '/become-carrier' || p === '/sign-up' || p === '/get-started',
    meta: {
      title: 'Register Shipper or Carrier Fleet — Pak Dispatched',
      description:
        'Create a verified Pak Dispatched account using your FBR NTN, company registration, and compliance certificates to post cargo or quote PKR freight rates.',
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

  useEffect(() => {
    const matched = ROUTE_SEO.find((entry) => entry.match(pathname))?.meta ?? DEFAULT_SEO;

    let title = matched.title;
    let description = matched.description;

    if (pathname === '/about' && hash === '#benefits') {
      title = 'Shipper & Carrier Benefits — Pak Dispatched Freight';
      description =
        'Discover zero listing fees, protected PKR escrow, direct return-corridor loads, and verified fleet access for shippers and carriers across Pakistan.';
    } else if (pathname === '/about' && hash === '#policies') {
      title = 'Company Policies, 3% Fee & SLA Rules — Pak Dispatched';
      description =
        'Read Pak Dispatched escrow fee rules (3%), FBR NTN & AI KYC verification, camera-verified breakdown waivers, and the 2-hour delay SLA schedule.';
    }

    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const canonicalUrl = `${window.location.origin}${cleanPath}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', matched.robots);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertCanonical(canonicalUrl);
  }, [pathname, hash]);

  return null;
}
