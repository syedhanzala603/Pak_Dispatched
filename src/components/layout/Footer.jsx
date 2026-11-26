import {Link} from 'react-router-dom';
import {Mail, MapPin, Phone, Truck} from 'lucide-react';
import {BRAND, NAV_LINKS} from '../../styles/tokens.js';

const HUB_CITIES = [
  'Karachi Port & SITE',
  'Lahore Sundar Terminal',
  'Islamabad I-10 Dry Port',
  'Faisalabad M-3 Hub',
  'Multan Logistics Park',
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0B111B] text-[#F5F7FA] border-t border-[#2D3B4D]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[#F5F7FA]">
              <span className="h-9 w-9 rounded-lg bg-[#F4B942] text-[#101722] flex items-center justify-center">
                <Truck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight">
                {BRAND.name}
              </span>
            </Link>
            <p className="mt-4 text-sm text-[#AAB6C5] leading-relaxed max-w-sm">
              {BRAND.tagline}. Structured road freight marketplace linking verified shippers and
              fleet operators across Pakistan.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 text-sm text-[#AAB6C5]">
              <a
                href={`mailto:${BRAND.supportEmail}`}
                className="inline-flex items-center gap-2 hover:text-[#F4B942] transition-colors w-fit"
              >
                <Mail className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                <span>{BRAND.supportEmail}</span>
              </a>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <Phone className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                <span>{BRAND.supportPhone}</span>
              </span>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-semibold text-[#F5F7FA] tracking-wide">
              Marketplace
            </h3>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-[#AAB6C5] hover:text-[#F4B942] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/track"
                  className="text-sm text-[#AAB6C5] hover:text-[#F4B942] transition-colors"
                >
                  Track Shipment
                </Link>
              </li>
              <li>
                <Link
                  to="/become-carrier"
                  className="text-sm text-[#AAB6C5] hover:text-[#F4B942] transition-colors"
                >
                  Become a Carrier
                </Link>
              </li>
              <li>
                <Link
                  to="/sign-in"
                  className="text-sm text-[#AAB6C5] hover:text-[#F4B942] transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/sign-up"
                  className="text-sm text-[#AAB6C5] hover:text-[#F4B942] transition-colors"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Regional Hubs Column */}
          <div className="lg:col-span-4">
            <h3 className="font-display text-sm font-semibold text-[#F5F7FA] tracking-wide">
              Primary Freight Terminals
            </h3>
            <ul className="mt-4 space-y-2.5">
              {HUB_CITIES.map((hub) => (
                <li
                  key={hub}
                  className="text-sm text-[#AAB6C5] flex items-center gap-2"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#F4B942] shrink-0" aria-hidden="true" />
                  <span>{hub}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quiet Copyright Bar */}
        <div className="mt-12 pt-6 border-t border-[#2D3B4D] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8A99AD]">
          <p>
            © {currentYear} {BRAND.name}. All rights reserved.
          </p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
