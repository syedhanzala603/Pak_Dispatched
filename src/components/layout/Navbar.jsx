import {useEffect, useState} from 'react';
import {Link, NavLink, useLocation, useNavigate} from 'react-router-dom';
import {LogOut, Menu, ShieldCheck, Truck, User, X} from 'lucide-react';
import {getPostLoginPath, useAuth} from '../../context/AuthContext.jsx';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {NAV_LINKS} from '../../styles/tokens.js';
import {Button} from '../ui/Button.jsx';
import {LanguageToggle} from '../ui/LanguageToggle.jsx';

const NAV_KEY_MAP = {
  '/about': 'nav.about',
  '/find-loads': 'nav.findLoads',
  '/for-businesses': 'nav.forBusinesses',
  '/track': 'nav.track',
  '/contact': 'nav.contact',
};

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const {user, isAuthenticated, needsOnboarding, needsVerification, logout} = useAuth();
  const {t} = useLanguage();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  function handleNavClick(item, event) {
    setMobileOpen(false);
    if (item.to === '/#how-it-works' && location.pathname === '/') {
      event.preventDefault();
      const target = document.getElementById('how-it-works');
      if (target) {
        target.scrollIntoView({behavior: 'smooth'});
      }
    }
  }

  function handleSignIn() {
    setMobileOpen(false);
    navigate('/sign-in');
  }

  function handleGetStarted() {
    setMobileOpen(false);
    navigate('/sign-up');
  }

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate('/');
  }

  const dashboardPath = needsOnboarding
    ? '/sign-up'
    : user
    ? getPostLoginPath(user)
    : '/';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#D8E0E8] shadow-[0_1px_3px_rgba(11,25,44,0.04)]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Start: Corporate Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 text-[#0B192C] whitespace-nowrap shrink-0 group"
        >
          <span className="h-8 w-8 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
            <Truck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-[#0B192C]">
            {t('brandName')}
          </span>
        </Link>

        {/* Center: Clean Corporate Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => {
            const isHashLink = item.to.includes('#');
            const navLabel = NAV_KEY_MAP[item.to] ? t(NAV_KEY_MAP[item.to]) : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={(e) => handleNavClick(item, e)}
                className={({isActive}) => {
                  const active = isHashLink
                    ? location.pathname === '/' && location.hash === '#how-it-works'
                    : isActive && !(item.to === '/' && location.hash === '#how-it-works');
                  return [
                    'py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2',
                    active
                      ? 'text-[#0B192C] border-[#E0A82E]'
                      : 'text-[#475569] border-transparent hover:text-[#0B192C]',
                  ].join(' ');
                }}
              >
                {navLabel}
              </NavLink>
            );
          })}
        </nav>

        {/* End: Language Switcher & Auth / Portal Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <LanguageToggle compact="responsive" />

          {(isAuthenticated || needsOnboarding) && user ? (
            <div className="hidden lg:flex items-center gap-2.5">
              {user.isAdmin ? (
                <Link
                  to="/admin"
                  className="min-h-[36px] px-3 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] bg-[#FEF9EC] border border-[#E0A82E] hover:bg-[#FDE68A]/50 transition-all duration-150 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                  <span>{t('nav.adminPortal')}</span>
                </Link>
              ) : null}
              {!needsOnboarding || !user.isAdmin ? (
                <Link
                  to={dashboardPath}
                  className="min-h-[36px] px-3 rounded-lg inline-flex items-center gap-2 text-xs font-semibold text-[#0B192C] bg-[#F4F6F8] border border-[#CBD5E1] hover:border-[#0B192C] hover:bg-white transition-all duration-150 whitespace-nowrap shrink-0 max-w-[210px]"
                  title={
                    needsOnboarding
                      ? t('nav.completeSetup')
                      : needsVerification
                      ? t('nav.verificationStatus')
                      : t('nav.dashboard')
                  }
                >
                  <User className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {needsOnboarding
                      ? t('nav.completeSetup')
                      : needsVerification
                      ? t('nav.verificationStatus')
                      : user.name}
                  </span>
                </Link>
              ) : null}
              <Button
                variant="secondary"
                size="sm"
                leftIcon={LogOut}
                onClick={handleLogout}
              >
                {t('nav.logout')}
              </Button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2.5">
              <Button variant="ghost" size="sm" onClick={handleSignIn}>
                {t('nav.signIn')}
              </Button>
              <Button variant="accent" size="sm" onClick={handleGetStarted}>
                {t('nav.getStarted')}
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#0B192C] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      {mobileOpen ? (
        <div
          id="mobile-navigation"
          className="lg:hidden bg-white border-b border-[#D8E0E8] px-4 py-4 shadow-lg animate-pd-enter"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const navLabel = NAV_KEY_MAP[item.to] ? t(NAV_KEY_MAP[item.to]) : item.label;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={(e) => handleNavClick(item, e)}
                  className={({isActive}) =>
                    [
                      'min-h-[42px] px-3 rounded-lg flex items-center text-sm font-semibold transition-colors',
                      isActive && !item.to.includes('#')
                        ? 'bg-[#F4F6F8] text-[#0B192C] border border-[#D8E0E8]'
                        : 'text-[#475569] hover:bg-[#F4F6F8] hover:text-[#0B192C]',
                    ].join(' ')
                  }
                >
                  {navLabel}
                </NavLink>
              );
            })}
          </nav>

          {(isAuthenticated || needsOnboarding) && user ? (
            <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-2.5">
              {user.isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[42px] px-3 rounded-lg bg-[#FEF9EC] border border-[#E0A82E] flex items-center justify-between text-sm font-semibold text-[#0B192C]"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#B47B14] shrink-0" aria-hidden="true" />
                    <span>{t('nav.adminVerificationPortal')}</span>
                  </span>
                  <span className="text-xs text-[#B47B14]">{t('nav.admin')}</span>
                </Link>
              ) : null}
              {!needsOnboarding || !user.isAdmin ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[42px] px-3 rounded-lg bg-[#F4F6F8] border border-[#D8E0E8] flex items-center justify-between text-sm font-semibold text-[#0B192C]"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <User className="h-4 w-4 text-[#B47B14] shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.name}</span>
                  </span>
                  <span className="text-xs text-[#0B192C] shrink-0">
                    {needsOnboarding
                      ? t('nav.setup')
                      : needsVerification
                      ? t('nav.verification')
                      : t('nav.dashboard')}
                  </span>
                </Link>
              ) : null}
              <Button
                variant="secondary"
                size="md"
                fullWidth
                leftIcon={LogOut}
                onClick={handleLogout}
              >
                {t('nav.logout')}
              </Button>
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-[#E2E8F0] grid grid-cols-2 gap-3">
              <Button variant="secondary" size="md" fullWidth onClick={handleSignIn}>
                {t('nav.signIn')}
              </Button>
              <Button variant="accent" size="md" fullWidth onClick={handleGetStarted}>
                {t('nav.getStarted')}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}

