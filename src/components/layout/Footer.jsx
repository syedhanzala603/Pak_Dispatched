import {Link} from 'react-router-dom';
import {Truck} from 'lucide-react';
import {FEATURED_CORRIDORS} from '../../data/freightData.js';
import {BRAND, NAV_LINKS} from '../../styles/tokens.js';

const TERMINAL_LOCATIONS = [
  {city: 'Karachi Operations Desk', detail: 'Suite 402, Trade Centre, SITE Industrial Area'},
  {city: 'Lahore Dispatch Office', detail: 'Plot 19, Sundar Logistics Park, Raiwind Road'},
  {city: 'Islamabad Terminal', detail: 'Dry Port Road, Sector I-10/3'},
  {city: 'Faisalabad & Multan', detail: 'M-3 Industrial Zone & M-5 Freight Park'},
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0B192C] text-white border-t border-[#223650]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Company Info */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white group">
              <span className="h-8 w-8 rounded-lg bg-[#E0A82E] text-[#0B192C] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                <Truck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                {BRAND.name}
              </span>
            </Link>

            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-sm">
              Digital freight marketplace connecting commercial shippers and independent road
              carriers across Pakistan without owning a truck fleet.
            </p>

            <div className="pt-1 space-y-1 text-xs text-[#CBD5E1]">
              <p>
                Dispatch Desk:{' '}
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="text-white hover:text-[#E0A82E] transition-colors"
                >
                  {BRAND.supportEmail}
                </a>
              </p>
              <p className="tabular-nums">
                Operations Line: <span className="text-white">{BRAND.supportPhone}</span>
              </p>
            </div>
          </div>

          {/* Marketplace Navigation */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-semibold tracking-wide text-white">
              Marketplace
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              <li>
                <Link to="/" className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  How It Works
                </Link>
              </li>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/about#benefits"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Platform Benefits
                </Link>
              </li>
              <li>
                <Link
                  to="/about#policies"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Fee &amp; SLA Policies
                </Link>
              </li>
            </ul>
          </div>

          {/* Account Access & Core Lanes */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-semibold tracking-wide text-white">
              Portals &amp; Lanes
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              <li>
                <Link
                  to="/sign-in"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/sign-up?type=shipper"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Register as Shipper
                </Link>
              </li>
              <li>
                <Link
                  to="/become-carrier"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Join as a Carrier
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  Admin Portal
                </Link>
              </li>
              <li className="pt-2">
                <p className="font-display text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Major Routes
                </p>
                {FEATURED_CORRIDORS.slice(0, 3).map((corridor) => (
                  <p key={corridor.id} className="text-xs text-[#CBD5E1] leading-relaxed">
                    {corridor.route}
                  </p>
                ))}
              </li>
            </ul>
          </div>

          {/* Regional Desks */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-semibold tracking-wide text-white">
              Regional Coverage
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              {TERMINAL_LOCATIONS.map((item) => (
                <li key={item.city}>
                  <p className="text-xs font-semibold text-white">{item.city}</p>
                  <p className="text-xs text-[#94A3B8] leading-snug">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Legal / Governance Bar */}
        <div className="mt-10 pt-6 border-t border-[#223650] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <p>
            © {currentYear} {BRAND.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/about" className="hover:text-[#E0A82E] transition-colors">
              About Us
            </Link>
            <Link to="/about#benefits" className="hover:text-[#E0A82E] transition-colors">
              Shipper &amp; Carrier Benefits
            </Link>
            <Link to="/about#policies" className="hover:text-[#E0A82E] transition-colors">
              Escrow, KYC &amp; Delay SLA Policies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
