export const BRAND = {
  name: 'Pak Dispatched',
  tagline: "Connecting Pakistan's Freight Network",
  shortCode: 'PK-DSP',
  headquarters: 'Karachi · Lahore · Islamabad',
  supportEmail: 'dispatch@pakdispatched.pk',
  supportPhone: '+92 (21) 111-725-377',
};

export const DESIGN_TOKENS = {
  colors: [
    {
      name: 'Deep Navy Canvas',
      token: '--color-surface-main',
      hex: '#101722',
      role: 'Primary application background',
      surfaceClass: 'bg-[#101722] text-[#F5F7FA] border border-[#2D3B4D]',
    },
    {
      name: 'Slate Navy Surface',
      token: '--color-surface-secondary',
      hex: '#172231',
      role: 'Secondary structural & sidebar surface',
      surfaceClass: 'bg-[#172231] text-[#F5F7FA] border border-[#2D3B4D]',
    },
    {
      name: 'Elevated Card Navy',
      token: '--color-surface-card',
      hex: '#1C2A3A',
      role: 'Primary card & workspace container',
      surfaceClass: 'bg-[#1C2A3A] text-[#F5F7FA] border border-[#2D3B4D]',
    },
    {
      name: 'Accent Yellow',
      token: '--color-amber-500',
      hex: '#F4B942',
      role: 'Primary CTA & active highlight',
      surfaceClass: 'bg-[#F4B942] text-[#101722]',
    },
  ],
  typography: [
    {
      label: 'Display Hero',
      family: 'Plus Jakarta Sans',
      weight: '700 Bold',
      scale: 'clamp(2.25rem, 4vw, 3.5rem)',
      sample: "Connecting Pakistan's Freight Network",
    },
    {
      label: 'Section Heading',
      family: 'Plus Jakarta Sans',
      weight: '600 SemiBold',
      scale: '1.75rem / 28px',
      sample: '01. Core Freight Corridors & Dry Ports',
    },
    {
      label: 'Body Prose',
      family: 'Public Sans',
      weight: '400 Regular',
      scale: '1rem / 16px',
      sample:
        'Direct truckload matching across M-5, M-2, and N-55 highways with verified fleet partners and transparent corridor transit windows.',
    },
    {
      label: 'Tabular Telemetry',
      family: 'JetBrains Mono',
      weight: '500 Medium',
      scale: '0.875rem / 14px',
      sample: 'KHI-LHE · 1,210 KM · 18.5 HRS · PKR 185,000',
    },
  ],
};

export const NAV_LINKS = [
  {label: 'Home', to: '/'},
  {label: 'How It Works', to: '/#how-it-works'},
  {label: 'Find Loads', to: '/find-loads'},
  {label: 'For Businesses', to: '/for-businesses'},
  {label: 'Contact', to: '/contact'},
];
