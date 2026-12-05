import {useEffect, useRef, useState} from 'react';
import {Link, NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {LanguageToggle} from '../ui/LanguageToggle.jsx';

function getInitials(name) {
  const parts = String(name || 'PD')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function DashboardShell({
  portalLabel,
  pageTitle,
  sidebarSections,
  userName,
  accountTypeLabel,
  organizationName,
  profilePath,
  settingsPath,
  isAdmin = false,
  notifications = [],
  searchPlaceholder,
  onSearchSubmit,
  onLogout,
  outletContext,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const {t} = useLanguage();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());

  const notificationsRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    setMobileSidebarOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMobileSidebarOpen(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    }
    function handleClickOutside(e) {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;
  const resolvedSearchPlaceholder = searchPlaceholder || t('dashboardShell.shipperSearchPlaceholder');

  function handleMarkAllRead() {
    setReadIds(new Set(notifications.map((n) => n.id)));
  }

  function handleNotificationClick(item) {
    setReadIds((prev) => new Set([...prev, item.id]));
    setNotificationsOpen(false);
    if (item.to) {
      navigate(item.to);
    }
  }

  function handleFormSearch(e) {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery.trim());
    }
    setMobileSearchOpen(false);
  }

  function renderNavItems(isCollapsed = false, isMobile = false) {
    return (
      <nav
        aria-label={`${portalLabel} Sidebar Navigation`}
        className="flex-1 px-2.5 py-3 space-y-5 overflow-y-auto"
      >
        {sidebarSections.map((section, sectionIdx) => (
          <div key={section.title || sectionIdx} className="space-y-0.5">
            {!isCollapsed && section.title ? (
              <p className="px-2.5 pb-1.5 font-display text-xs font-semibold text-[#94A3B8]">
                {section.title}
              </p>
            ) : isCollapsed && sectionIdx > 0 ? (
              <div className="mx-2 my-2 border-t border-[#223650]" />
            ) : null}

            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    if (isMobile) setMobileSidebarOpen(false);
                  }}
                  className={({isActive}) =>
                    [
                      'group min-h-[38px] rounded-lg flex items-center text-[13px] font-medium transition-all duration-150 whitespace-nowrap border',
                      isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5 gap-2.5',
                      isActive
                        ? 'bg-[#152D4B] text-[#E0A82E] border-[#2B4B75] font-semibold shadow-xs'
                        : 'border-transparent text-[#CBD5E1] hover:bg-[#10243E] hover:text-white',
                    ].join(' ')
                  }
                >
                  {({isActive}) => (
                    <>
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={[
                            'h-4 w-4 shrink-0 transition-colors',
                            isActive
                              ? 'text-[#E0A82E]'
                              : 'text-[#94A3B8] group-hover:text-white',
                          ].join(' ')}
                          aria-hidden="true"
                        />
                        {!isCollapsed ? (
                          <span className="truncate">{item.label}</span>
                        ) : null}
                      </span>
                      {!isCollapsed && item.badgeCount > 0 ? (
                        <span
                          className={[
                            'text-[11px] font-mono font-bold tabular-nums',
                            isActive ? 'text-[#E0A82E]' : 'text-[#94A3B8]',
                          ].join(' ')}
                        >
                          {item.badgeCount}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#0F1E33]">
      {/* Crisp Corporate TMS Top Navbar */}
      <header className="sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-sm border-b border-[#D8E0E8] px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 shadow-[0_1px_2px_rgba(11,25,44,0.03)]">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label={t('dashboardShell.openSidebar')}
            className="lg:hidden h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#475569] hover:bg-[#F4F6F8] hover:text-[#0B192C] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={
              sidebarCollapsed
                ? t('dashboardShell.expandSidebar')
                : t('dashboardShell.collapseSidebar')
            }
            title={
              sidebarCollapsed
                ? t('dashboardShell.expandSidebar')
                : t('dashboardShell.collapseSidebar')
            }
            className="hidden lg:inline-flex h-8 w-8 rounded-lg items-center justify-center text-[#475569] hover:bg-[#F4F6F8] hover:text-[#0B192C] transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4 pd-rtl-flip" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4 pd-rtl-flip" aria-hidden="true" />
            )}
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[#0B192C] whitespace-nowrap shrink-0 group"
          >
            <span className="h-7 w-7 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-[#0B192C]">
              {t('brandName')}
            </span>
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 ps-3 ms-1 border-s border-[#D8E0E8] min-w-0">
            <span className="text-xs font-medium text-[#64748B] whitespace-nowrap">
              {portalLabel}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0 pd-rtl-flip" aria-hidden="true" />
            <h1 className="font-display text-xs font-bold text-[#0B192C] truncate">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* End: Search, Language Toggle, Notifications, Account */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <form onSubmit={handleFormSearch} className="hidden md:block relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={resolvedSearchPlaceholder}
              aria-label={t('dashboardShell.searchAria')}
              className="h-8 w-44 lg:w-60 ps-8 pe-3 rounded-lg bg-[#F4F6F8] border border-[#CBD5E1] text-xs text-[#0F1E33] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={t('dashboardShell.searchAria')}
            className="md:hidden h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#475569] hover:bg-[#F4F6F8] hover:text-[#0B192C] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <LanguageToggle compact />

          {isAdmin ? (
            <Link
              to="/admin"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B192C] bg-[#FEF9EC] border border-[#E0A82E] hover:bg-[#FDE68A]/50 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t('dashboardShell.adminPortal')}</span>
            </Link>
          ) : null}

          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              aria-label={t('dashboardShell.notificationsLabel')}
              aria-expanded={notificationsOpen}
              className="relative h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#475569] hover:bg-[#F4F6F8] hover:text-[#0B192C] border border-transparent hover:border-[#D8E0E8] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span
                  aria-label={`${unreadCount} ${t('dashboardShell.unread')}`}
                  className="absolute top-1.5 end-1.5 h-1.5 w-1.5 rounded-full bg-[#E0A82E]"
                />
              ) : null}
            </button>

            {notificationsOpen ? (
              <div
                role="menu"
                aria-label={t('dashboardShell.workspaceUpdates')}
                className="absolute end-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-[#D8E0E8] shadow-xl overflow-hidden animate-pd-modal z-50"
              >
                <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F4F6F8]">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-bold text-[#0B192C]">
                      {t('dashboardShell.workspaceUpdates')}
                    </span>
                    {unreadCount > 0 ? (
                      <span className="font-mono text-[11px] font-bold text-[#B47B14] tabular-nums">
                        {unreadCount} {t('dashboardShell.unread')}
                      </span>
                    ) : null}
                  </div>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('dashboardShell.markAllRead')}
                    </button>
                  ) : null}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                      {t('dashboardShell.noUpdates')}
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const isRead = readIds.has(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNotificationClick(item)}
                          className={[
                            'w-full text-start px-4 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer',
                            isRead ? 'bg-white hover:bg-[#F4F6F8]' : 'bg-[#FEF9EC]/60 hover:bg-[#F4F6F8]',
                          ].join(' ')}
                        >
                          <span
                            className={[
                              'mt-1.5 h-1.5 w-1.5 rounded-full shrink-0',
                              isRead ? 'bg-[#CBD5E1]' : 'bg-[#E0A82E]',
                            ].join(' ')}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#0B192C] leading-snug">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#475569] line-clamp-2">
                              {item.detail}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                              {item.time}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Account Menu */}
          <div className="relative ps-1 sm:ps-2 border-s border-[#D8E0E8]" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              className="h-9 px-2 rounded-lg inline-flex items-center gap-2 hover:bg-[#F4F6F8] transition-colors cursor-pointer"
            >
              <span className="h-7 w-7 rounded-lg bg-[#0B192C] text-[#E0A82E] font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                {getInitials(userName)}
              </span>

              <div className="hidden sm:block text-start leading-tight max-w-[130px]">
                <p className="text-xs font-bold text-[#0B192C] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#64748B] truncate">
                  {accountTypeLabel}
                </p>
              </div>

              <ChevronDown
                className={[
                  'h-3.5 w-3.5 text-[#64748B] transition-transform duration-150 hidden sm:block',
                  profileMenuOpen ? 'rotate-180 text-[#0B192C]' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>

            {profileMenuOpen ? (
              <div
                role="menu"
                aria-label="User account menu"
                className="absolute end-0 mt-2 w-56 rounded-xl bg-white border border-[#D8E0E8] shadow-xl overflow-hidden animate-pd-modal z-50"
              >
                <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] bg-[#F4F6F8]">
                  <p className="text-xs font-bold text-[#0B192C] truncate">
                    {userName}
                  </p>
                  <p className="text-[11px] text-[#B47B14] font-semibold mt-0.5">
                    {accountTypeLabel}
                  </p>
                  {organizationName ? (
                    <p className="text-[11px] text-[#475569] truncate mt-0.5">
                      {organizationName}
                    </p>
                  ) : null}
                </div>

                <div className="p-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate(profilePath);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#0F1E33] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    <span>{t('dashboardShell.profile')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate(settingsPath);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#0F1E33] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    <span>{t('dashboardShell.settings')}</span>
                  </button>

                  {isAdmin ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/admin');
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#B47B14] hover:bg-[#FEF9EC] transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('dashboardShell.adminVerificationPortal')}</span>
                    </button>
                  ) : null}
                </div>

                <div className="p-1.5 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('dashboardShell.logout')}</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile Search Bar Drawer */}
      {mobileSearchOpen ? (
        <div className="md:hidden bg-white border-b border-[#D8E0E8] px-4 py-2.5 animate-pd-enter">
          <form onSubmit={handleFormSearch} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={resolvedSearchPlaceholder}
                autoFocus
                className="h-9 w-full ps-9 pe-3 rounded-lg bg-[#F4F6F8] border border-[#CBD5E1] text-sm text-[#0F1E33] placeholder:text-[#64748B] focus:bg-white focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-[#E0A82E] text-[#0B192C] text-xs font-bold cursor-pointer"
            >
              {t('dashboardShell.go')}
            </button>
          </form>
        </div>
      ) : null}

      {/* Body: Compact Deep Navy TMS Sidebar + Light Grey Workspace */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <aside
          className={[
            'hidden lg:flex flex-col shrink-0 bg-[#0B192C] border-e border-[#223650] sticky top-14 h-[calc(100vh-3.5rem)] transition-all duration-200',
            sidebarCollapsed ? 'w-[68px]' : 'w-60',
          ].join(' ')}
        >
          {renderNavItems(sidebarCollapsed, false)}

          <div className="p-2.5 border-t border-[#223650] shrink-0">
            <button
              type="button"
              onClick={onLogout}
              title={sidebarCollapsed ? t('dashboardShell.logout') : undefined}
              className={[
                'w-full min-h-[38px] rounded-lg flex items-center text-[13px] font-medium text-[#CBD5E1] hover:bg-[#10243E] hover:text-[#FCA5A5] transition-colors cursor-pointer',
                sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5',
              ].join(' ')}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>{t('dashboardShell.logout')}</span> : null}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileSidebarOpen ? (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-[#071220]/70 backdrop-blur-[2px] animate-pd-backdrop"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-68 max-w-[82vw] h-full bg-[#0B192C] border-e border-[#223650] flex flex-col shadow-2xl animate-pd-drawer">
              <div className="h-14 px-4 flex items-center justify-between border-b border-[#223650] shrink-0">
                <Link
                  to="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex items-center gap-2 text-white"
                >
                  <span className="h-7 w-7 rounded-lg bg-[#E0A82E] text-[#0B192C] flex items-center justify-center">
                    <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-bold tracking-tight">
                    {t('brandName')}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label={t('dashboardShell.closeSidebar')}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#CBD5E1] hover:bg-[#10243E] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="px-4 py-3 border-b border-[#223650]">
                <p className="text-xs font-bold text-white truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#E0A82E]">{accountTypeLabel}</p>
              </div>

              {renderNavItems(false, true)}

              <div className="p-2.5 border-t border-[#223650] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg flex items-center gap-2.5 text-[13px] font-medium text-[#FCA5A5] hover:bg-[#31181D] transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('dashboardShell.logout')}</span>
                </button>
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main Viewport */}
        <main
          key={location.pathname}
          className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6 animate-pd-enter"
        >
          <div className="sm:hidden mb-3 flex items-center gap-1.5 text-xs text-[#64748B]">
            <span>{portalLabel}</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] pd-rtl-flip" aria-hidden="true" />
            <span className="font-bold text-[#0B192C]">{pageTitle}</span>
          </div>

          <div className="max-w-[1220px] mx-auto">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}

