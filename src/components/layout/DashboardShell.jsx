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
  Truck,
  User,
  X,
} from 'lucide-react';
import {BRAND} from '../../styles/tokens.js';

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
  notifications = [],
  searchPlaceholder = 'Search loads, IDs, cities...',
  onSearchSubmit,
  onLogout,
  outletContext,
}) {
  const location = useLocation();
  const navigate = useNavigate();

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
        className="flex-1 px-3 py-4 space-y-6 overflow-y-auto"
      >
        {sidebarSections.map((section, sectionIdx) => (
          <div key={section.title || sectionIdx} className="space-y-1">
            {!isCollapsed && section.title ? (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A99AD]">
                {section.title}
              </p>
            ) : isCollapsed && sectionIdx > 0 ? (
              <div className="mx-2 my-2 border-t border-[#2D3B4D]/70" />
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
                      'group min-h-[42px] rounded-lg flex items-center text-sm font-medium transition-all duration-150 whitespace-nowrap border',
                      isCollapsed ? 'justify-center px-2' : 'justify-between px-3 gap-3',
                      isActive
                        ? 'bg-[#1C2A3A] text-[#F4B942] border-[#2D3B4D] shadow-xs'
                        : 'border-transparent text-[#AAB6C5] hover:bg-[#172231] hover:text-[#F5F7FA]',
                    ].join(' ')
                  }
                >
                  {({isActive}) => (
                    <>
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={[
                            'h-4 w-4 shrink-0 transition-colors',
                            isActive
                              ? 'text-[#F4B942]'
                              : 'text-[#8A99AD] group-hover:text-[#F5F7FA]',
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
                            'px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold tabular-nums',
                            isActive
                              ? 'bg-[#F4B942]/15 text-[#F4B942]'
                              : 'bg-[#172231] text-[#AAB6C5]',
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
    <div className="min-h-screen flex flex-col bg-[#101722] text-[#F5F7FA]">
      {/* Professional Full-Width Dashboard Top Navbar */}
      <header className="sticky top-0 z-40 h-16 bg-[#111C2A] border-b border-[#2D3B4D] px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Drawer Button, Desktop Collapse, Brand Logo + Name, Breadcrumb */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open sidebar navigation"
            className="lg:hidden h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#AAB6C5] hover:bg-[#1C2A3A] hover:text-[#F5F7FA] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-9 w-9 rounded-lg items-center justify-center text-[#AAB6C5] hover:bg-[#1C2A3A] hover:text-[#F5F7FA] transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-[#F5F7FA] whitespace-nowrap shrink-0 group"
          >
            <span className="h-8 w-8 rounded-lg bg-[#F4B942] text-[#101722] flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
              <Truck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-[#F5F7FA]">
              {BRAND.name}
            </span>
          </Link>

          <div className="hidden sm:flex items-center gap-2 pl-3 ml-1 border-l border-[#2D3B4D] min-w-0">
            <span className="text-xs font-medium text-[#8A99AD] whitespace-nowrap">
              {portalLabel}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#8A99AD] shrink-0" aria-hidden="true" />
            <h1 className="font-display text-sm font-semibold text-[#F5F7FA] truncate">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Right: Search, Notification Bell, User Avatar + Dropdown */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop Search Field */}
          <form onSubmit={handleFormSearch} className="hidden md:block relative">
            <Search
              className="h-4 w-4 text-[#8A99AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search workspace"
              className="h-9 w-52 lg:w-64 pl-9 pr-3 rounded-lg bg-[#101722] border border-[#2D3B4D] text-xs text-[#F5F7FA] placeholder:text-[#8A99AD] focus:outline-none focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/20 transition-colors"
            />
          </form>

          {/* Mobile Search Icon Button */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            className="md:hidden h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#AAB6C5] hover:bg-[#1C2A3A] hover:text-[#F5F7FA] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Notification Bell with Indicator */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              className="relative h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#AAB6C5] hover:bg-[#1C2A3A] hover:text-[#F5F7FA] border border-transparent hover:border-[#2D3B4D] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F4B942] ring-2 ring-[#111C2A]"
                />
              ) : null}
            </button>

            {notificationsOpen ? (
              <div
                role="menu"
                aria-label="Workspace notifications"
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#1C2A3A] border border-[#2D3B4D] shadow-2xl overflow-hidden animate-pd-enter z-50"
              >
                <div className="px-4 py-3 border-b border-[#2D3B4D] flex items-center justify-between bg-[#172231]">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#F5F7FA]">
                      Notifications
                    </span>
                    {unreadCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#F4B942]/15 text-[#F4B942] font-mono text-[11px] font-semibold tabular-nums">
                        {unreadCount} new
                      </span>
                    ) : null}
                  </div>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#F4B942] hover:text-[#F7C968] transition-colors cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark all read
                    </button>
                  ) : null}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#2D3B4D]">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#AAB6C5]">
                      No workspace notifications yet.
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
                            'w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer',
                            isRead ? 'hover:bg-[#172231]/70' : 'bg-[#172231]/50 hover:bg-[#172231]',
                          ].join(' ')}
                        >
                          <span
                            className={[
                              'mt-1.5 h-2 w-2 rounded-full shrink-0',
                              isRead ? 'bg-[#2D3B4D]' : 'bg-[#F4B942]',
                            ].join(' ')}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#F5F7FA] leading-snug">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#AAB6C5] line-clamp-2">
                              {item.detail}
                            </p>
                            <p className="mt-1 text-[11px] text-[#8A99AD]">{item.time}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* User Profile Avatar, Name, Account Type & Dropdown */}
          <div className="relative pl-1 sm:pl-2 border-l border-[#2D3B4D]" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              className="h-10 px-2 rounded-lg inline-flex items-center gap-2.5 hover:bg-[#1C2A3A] transition-colors cursor-pointer"
            >
              <span className="h-8 w-8 rounded-lg bg-[#25364A] border border-[#364960] text-[#F4B942] font-display text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(userName)}
              </span>

              <div className="hidden sm:block text-left leading-tight max-w-[140px]">
                <p className="text-xs font-semibold text-[#F5F7FA] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#AAB6C5] truncate">
                  {accountTypeLabel}
                </p>
              </div>

              <ChevronDown
                className={[
                  'h-3.5 w-3.5 text-[#8A99AD] transition-transform duration-150 hidden sm:block',
                  profileMenuOpen ? 'rotate-180 text-[#F4B942]' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>

            {profileMenuOpen ? (
              <div
                role="menu"
                aria-label="User account menu"
                className="absolute right-0 mt-2 w-60 rounded-xl bg-[#1C2A3A] border border-[#2D3B4D] shadow-2xl overflow-hidden animate-pd-enter z-50"
              >
                <div className="px-4 py-3 border-b border-[#2D3B4D] bg-[#172231]">
                  <p className="text-xs font-semibold text-[#F5F7FA] truncate">
                    {userName}
                  </p>
                  <p className="text-[11px] text-[#F4B942] font-medium mt-0.5">
                    {accountTypeLabel}
                  </p>
                  {organizationName ? (
                    <p className="text-[11px] text-[#AAB6C5] truncate mt-0.5">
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
                    className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#F5F7FA] hover:bg-[#172231] transition-colors cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[#AAB6C5]" aria-hidden="true" />
                    <span>Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate(settingsPath);
                    }}
                    className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#F5F7FA] hover:bg-[#172231] transition-colors cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[#AAB6C5]" aria-hidden="true" />
                    <span>Settings</span>
                  </button>
                </div>

                <div className="p-1.5 border-t border-[#2D3B4D]">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#FCA5A5] hover:bg-[#31181D] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile Search Bar Drawer */}
      {mobileSearchOpen ? (
        <div className="md:hidden bg-[#111C2A] border-b border-[#2D3B4D] px-4 py-3 animate-pd-enter">
          <form onSubmit={handleFormSearch} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-[#8A99AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="h-10 w-full pl-9 pr-3 rounded-lg bg-[#101722] border border-[#2D3B4D] text-sm text-[#F5F7FA] placeholder:text-[#8A99AD] focus:outline-none focus:border-[#F4B942]"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-3 rounded-lg bg-[#F4B942] text-[#101722] text-xs font-semibold cursor-pointer"
            >
              Go
            </button>
          </form>
        </div>
      ) : null}

      {/* Body: Collapsible Sidebar + Main Workspace */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Collapsible Sidebar (Darker #0B111B than main #101722) */}
        <aside
          className={[
            'hidden lg:flex flex-col shrink-0 bg-[#0B111B] border-r border-[#2D3B4D] sticky top-16 h-[calc(100vh-4rem)] transition-all duration-200',
            sidebarCollapsed ? 'w-[74px]' : 'w-64',
          ].join(' ')}
        >
          {renderNavItems(sidebarCollapsed, false)}

          <div className="p-3 border-t border-[#2D3B4D] shrink-0">
            <button
              type="button"
              onClick={onLogout}
              title={sidebarCollapsed ? 'Logout' : undefined}
              className={[
                'w-full min-h-[42px] rounded-lg flex items-center text-sm font-medium text-[#AAB6C5] hover:bg-[#172231] hover:text-[#FCA5A5] transition-colors cursor-pointer',
                sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3',
              ].join(' ')}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Logout</span> : null}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileSidebarOpen ? (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-[#060B12]/75 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#0B111B] border-r border-[#2D3B4D] flex flex-col shadow-2xl">
              <div className="h-16 px-4 flex items-center justify-between border-b border-[#2D3B4D] shrink-0">
                <Link
                  to="/"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex items-center gap-2.5 text-[#F5F7FA]"
                >
                  <span className="h-8 w-8 rounded-lg bg-[#F4B942] text-[#101722] flex items-center justify-center">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-display text-base font-bold tracking-tight">
                    {BRAND.name}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#AAB6C5] hover:bg-[#172231] hover:text-[#F5F7FA] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="px-4 pt-4 pb-2 border-b border-[#2D3B4D]/60">
                <p className="text-xs font-semibold text-[#F5F7FA] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#F4B942]">{accountTypeLabel}</p>
              </div>

              {renderNavItems(false, true)}

              <div className="p-3 border-t border-[#2D3B4D] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[42px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[#FCA5A5] hover:bg-[#31181D] transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main Viewport */}
        <main
          key={location.pathname}
          className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 animate-pd-enter"
        >
          {/* Mobile Breadcrumb */}
          <div className="sm:hidden mb-4 flex items-center gap-2 text-xs text-[#AAB6C5]">
            <span>{portalLabel}</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#8A99AD]" aria-hidden="true" />
            <span className="font-semibold text-[#F5F7FA]">{pageTitle}</span>
          </div>

          <div className="max-w-[1160px] mx-auto">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
