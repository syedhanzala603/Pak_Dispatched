export const BRAND = {
  name: 'Pak Dispatched',
  tagline: 'Digital Road Freight Marketplace',
  shortCode: 'PK-DSP',
  headquarters: 'Karachi · Lahore · Islamabad',
  supportEmail: 'dispatch@pakdispatched.pk',
  supportPhone: '+92 (21) 111-725-377',
};

export const DESIGN_TOKENS = {
  colors: [
    {
      name: 'Deep Corporate Navy',
      token: '--color-navy-900',
      hex: '#0B192C',
      role: 'Hero contrast, navigation chrome, and TMS sidebar',
      surfaceClass: 'bg-[#0B192C] text-white border border-[#223650]',
    },
    {
      name: 'Crisp White Surface',
      token: '--color-surface-main',
      hex: '#FFFFFF',
      role: 'Primary editorial background and data tables',
      surfaceClass: 'bg-white text-[#0F1E33] border border-[#D8E0E8]',
    },
    {
      name: 'Light Neutral Grey',
      token: '--color-surface-secondary',
      hex: '#F4F6F8',
      role: 'Alternating editorial bands and TMS workbench canvas',
      surfaceClass: 'bg-[#F4F6F8] text-[#0F1E33] border border-[#D8E0E8]',
    },
    {
      name: 'Muted Industrial Yellow',
      token: '--color-amber-500',
      hex: '#E0A82E',
      role: 'Primary action emphasis and key corridor markers',
      surfaceClass: 'bg-[#E0A82E] text-[#0B192C]',
    },
  ],
  typography: [
    {
      label: 'Hero Display',
      family: 'Plus Jakarta Sans',
      weight: '800 Extra Bold',
      scale: 'clamp(2.25rem, 4vw, 3.35rem)',
      sample: 'Moving Freight. Connecting Businesses.',
    },
    {
      label: 'Section & Page Headings',
      family: 'Plus Jakarta Sans',
      weight: '600 Semi-Bold / 700 Bold',
      scale: '1.75rem / 28px',
      sample: 'Pakistan National Freight Corridors',
    },
    {
      label: 'Body, Forms & UI',
      family: 'Inter',
      weight: '400 Regular / 500 Medium / 600 Semi-Bold',
      scale: '0.9375rem / 15px',
      sample:
        'Connecting Pakistani manufacturers, importers, and exporters directly with independent road carriers across major highways.',
    },
    {
      label: 'Tables & Dashboard Data',
      family: 'Inter (Tabular Numerals)',
      weight: '500 Medium / 600 Semi-Bold',
      scale: '0.8125rem / 13px',
      sample: 'KHI → LHE · 1,210 KM · 18–22 hrs · PKR 195,000',
    },
  ],
};

export const NAV_LINKS = [
  {label: 'How It Works', to: '/#how-it-works'},
  {label: 'Find Loads', to: '/find-loads'},
  {label: 'For Businesses', to: '/for-businesses'},
  {label: 'Track Shipment', to: '/track'},
  {label: 'Contact', to: '/contact'},
];
