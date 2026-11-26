import {useEffect, useState} from 'react';
import {Link, NavLink, useLocation, useNavigate} from 'react-router-dom';
import {ArrowRight, LogOut, Menu, Truck, User, X} from 'lucide-react';
import {getDashboardPathForRole, useAuth} from '../../context/AuthContext.jsx';
import {BRAND, NAV_LINKS} from '../../styles/tokens.js';
import {Button} from '../ui/Button.jsx';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const {user, isAuthenticated, logout} = useAuth();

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

  function handleLogout() {
    setMobileOpen(false);
    logout();
    navigate('/');
  }

  const dashboardPath = user ? getDashboardPathForRole(user.accountType) : '/';

  return (
    <header className="sticky top-0 z-40 bg-[#111C2A]/95 backdrop-blur-md border-b border-[#2D3B4D]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 text-[#F5F7FA] whitespace-nowrap shrink-0 group"
        >
          <span className="h-8 w-8 rounded-lg bg-[#F4B942] text-[#101722] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
            <Truck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#F5F7FA]">
            {BRAND.name}
          </span>
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => {
            const isHashLink = item.to.includes('#');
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
                    'relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150',
                    'after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:transition-transform after:duration-150 after:origin-left',
                    active
                      ? 'text-[#F4B942] after:bg-[#F4B942] after:scale-x-100'
                      : 'text-[#AAB6C5] hover:text-[#F5F7FA] after:bg-[#F4B942] after:scale-x-0 hover:after:scale-x-100',
                  ].join(' ');
                }}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Zone 3: Auth-aware actions & mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <div className="hidden lg:flex items-center gap-3">
              <Link
                to={dashboardPath}
                className="min-h-[40px] px-3 rounded-lg inline-flex items-center gap-2 text-sm font-semibold text-[#F5F7FA] bg-[#172231] border border-[#2D3B4D] hover:border-[#F4B942]/60 hover:bg-[#1C2A3A] transition-colors whitespace-nowrap shrink-0 max-w-[200px]"
                title="Open Dashboard"
              >
                <User className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                <span className="truncate">{user.name}</span>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={LogOut}
                onClick={handleLogout}
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={handleSignIn}>
                Sign In
              </Button>
              <Button
                variant="accent"
                size="sm"
                rightIcon={ArrowRight}
                onClick={handleGetStarted}
              >
                Get Started
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#F5F7FA] hover:bg-[#1C2A3A] transition-colors cursor-pointer"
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
          className="lg:hidden bg-[#111C2A] border-b border-[#2D3B4D] px-4 py-4 animate-pd-enter"
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={(e) => handleNavClick(item, e)}
                className={({isActive}) =>
                  [
                    'min-h-[44px] px-3 rounded-lg flex items-center text-sm font-medium transition-colors',
                    isActive && !item.to.includes('#')
                      ? 'bg-[#1C2A3A] text-[#F4B942] font-semibold border border-[#2D3B4D]'
                      : 'text-[#AAB6C5] hover:bg-[#172231] hover:text-[#F5F7FA]',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {isAuthenticated && user ? (
            <div className="mt-4 pt-4 border-t border-[#2D3B4D] space-y-3">
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] px-3 rounded-lg bg-[#1C2A3A] border border-[#2D3B4D] flex items-center justify-between text-sm font-semibold text-[#F5F7FA]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <User className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                  <span className="truncate">{user.name}</span>
                </span>
                <span className="text-xs text-[#F4B942] shrink-0">Dashboard</span>
              </Link>
              <Button
                variant="secondary"
                size="md"
                fullWidth
                leftIcon={LogOut}
                onClick={handleLogout}
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-[#2D3B4D] grid grid-cols-2 gap-3">
              <Button variant="secondary" size="md" fullWidth onClick={handleSignIn}>
                Sign In
              </Button>
              <Button
                variant="accent"
                size="md"
                fullWidth
                rightIcon={ArrowRight}
                onClick={handleGetStarted}
              >
                Get Started
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}
