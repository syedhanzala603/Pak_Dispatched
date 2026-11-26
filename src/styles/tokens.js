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
      name: 'Deep Navy',
      token: '--color-navy-900',
      hex: '#0B1F3A',
      role: 'Primary brand & structural anchor',
      surfaceClass: 'bg-[#0B1F3A] text-white',
    },
    {
      name: 'Crisp White',
      token: '--color-surface-white',
      hex: '#FFFFFF',
      role: 'Secondary elevated surface',
      surfaceClass: 'bg-white text-[#0B1F3A] border border-[#E2E8F0]',
    },
    {
      name: 'Warm Yellow',
      token: '--color-amber-500',
      hex: '#F59E0B',
      role: 'High-intent accent & primary action',
      surfaceClass: 'bg-[#F59E0B] text-[#0B1F3A]',
    },
    {
      name: 'Light Grey',
      token: '--color-surface-grey',
      hex: '#F1F5F9',
      role: 'Supporting neutral & input canvas',
      surfaceClass: 'bg-[#F1F5F9] text-[#0B1F3A] border border-[#E2E8F0]',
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
