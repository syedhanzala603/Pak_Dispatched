import {Link} from 'react-router-dom';
import {Truck} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {getFeaturedCorridors} from '../../i18n/freightContent.js';
import {BRAND, NAV_LINKS} from '../../styles/tokens.js';
import {LanguageToggle} from '../ui/LanguageToggle.jsx';

const NAV_KEY_MAP = {
  '/about': 'nav.about',
  '/find-loads': 'nav.findLoads',
  '/for-businesses': 'nav.forBusinesses',
  '/track': 'nav.track',
  '/contact': 'nav.contact',
};

export function Footer() {
  const currentYear = new Date().getFullYear();
  const {language, t} = useLanguage();
  const corridors = getFeaturedCorridors(language);
  const terminals = t('footer.terminals');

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
                {t('brandName')}
              </span>
            </Link>

            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-sm">
              {t('footer.tagline')}
            </p>

            <div className="pt-1 space-y-1 text-xs text-[#CBD5E1]">
              <p>
                {t('footer.dispatchDesk')}{' '}
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="text-white hover:text-[#E0A82E] transition-colors ltr-isolate"
                >
                  {BRAND.supportEmail}
                </a>
              </p>
              <p className="tabular-nums">
                {t('footer.operationsLine')}{' '}
                <a
                  href={`tel:${BRAND.supportPhone}`}
                  className="text-white hover:text-[#E0A82E] transition-colors ltr-isolate"
                >
                  {BRAND.supportPhone}
                </a>
              </p>
            </div>
          </div>

          {/* Marketplace Navigation */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-semibold tracking-wide text-white">
              {t('footer.marketplace')}
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              <li>
                <Link to="/" className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors">
                  {t('footer.home')}
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.howItWorks')}
                </Link>
              </li>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                  >
                    {NAV_KEY_MAP[link.to] ? t(NAV_KEY_MAP[link.to]) : link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/about#benefits"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.platformBenefits')}
                </Link>
              </li>
              <li>
                <Link
                  to="/about#policies"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.feeSlaPolicies')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Account Access & Core Lanes */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-semibold tracking-wide text-white">
              {t('footer.portalsLanes')}
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              <li>
                <Link
                  to="/sign-in"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.signIn')}
                </Link>
              </li>
              <li>
                <Link
                  to="/sign-up?type=shipper"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.registerShipper')}
                </Link>
              </li>
              <li>
                <Link
                  to="/become-carrier"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.joinCarrier')}
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-sm text-[#CBD5E1] hover:text-[#E0A82E] transition-colors"
                >
                  {t('footer.adminPortal')}
                </Link>
              </li>
              <li className="pt-2">
                <p className="font-display text-xs font-semibold text-[#94A3B8] mb-1.5">
                  {t('footer.majorRoutes')}
                </p>
                {corridors.slice(0, 3).map((corridor) => (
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
              {t('footer.regionalCoverage')}
            </h3>
            <ul className="mt-3.5 space-y-2.5">
              {(Array.isArray(terminals) ? terminals : []).map((item) => (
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
            © {currentYear} {t('brandName')}. {t('footer.copyright')}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/about" className="hover:text-[#E0A82E] transition-colors">
              {t('footer.aboutUs')}
            </Link>
            <Link to="/about#benefits" className="hover:text-[#E0A82E] transition-colors">
              {t('footer.benefitsLink')}
            </Link>
            <Link to="/about#policies" className="hover:text-[#E0A82E] transition-colors">
              {t('footer.policiesLink')}
            </Link>
            <LanguageToggle dark compact />
          </div>
        </div>
      </div>
    </footer>
  );
}

