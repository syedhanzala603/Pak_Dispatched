import {useEffect, useState} from 'react';
import {Link, NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  Gavel,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Plus,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  INITIAL_ACTIVITY,
  INITIAL_BIDS,
  INITIAL_LOADS,
  INITIAL_SHIPPER_PROFILE,
} from '../../data/shipperData.js';
import {BRAND} from '../../styles/tokens.js';
import {useAuth} from '../../context/AuthContext.jsx';
import {Button} from '../ui/Button.jsx';

const SIDEBAR_ITEMS = [
  {label: 'Overview', to: '/dashboard/shipper', icon: LayoutDashboard, end: true},
  {label: 'Post a Load', to: '/dashboard/shipper/post-load', icon: PackagePlus},
  {label: 'My Loads', to: '/dashboard/shipper/my-loads', icon: ClipboardList},
  {label: 'Received Bids', to: '/dashboard/shipper/bids', icon: Gavel},
  {label: 'Active Shipments', to: '/dashboard/shipper/active', icon: Truck},
  {label: 'Shipment History', to: '/dashboard/shipper/history', icon: History},
  {label: 'Profile', to: '/dashboard/shipper/profile', icon: User},
];

const ROUTE_TITLES = {
  '/dashboard/shipper': 'Overview',
  '/dashboard/shipper/post-load': 'Post a Load',
  '/dashboard/shipper/my-loads': 'My Loads',
  '/dashboard/shipper/bids': 'Received Bids',
  '/dashboard/shipper/active': 'Active Shipments',
  '/dashboard/shipper/history': 'Shipment History',
  '/dashboard/shipper/profile': 'Profile',
};

export function ShipperDashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {user, logout, updateSessionProfile} = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileSidebarOpen]);

  const [profile, setProfile] = useState(() => ({
    businessName: user?.companyName || INITIAL_SHIPPER_PROFILE.businessName,
    contactPerson:
      user?.contactPerson || user?.name || INITIAL_SHIPPER_PROFILE.contactPerson,
    email: user?.email || INITIAL_SHIPPER_PROFILE.email,
    phone: user?.phone || INITIAL_SHIPPER_PROFILE.phone,
    city: user?.city || INITIAL_SHIPPER_PROFILE.city,
    businessAddress:
      user?.businessAddress || INITIAL_SHIPPER_PROFILE.businessAddress,
  }));

  useEffect(() => {
    if (!user) return;
    setProfile((prev) => ({
      ...prev,
      businessName: user.companyName || prev.businessName,
      contactPerson: user.contactPerson || user.name || prev.contactPerson,
      email: user.email || prev.email,
      phone: user.phone || prev.phone,
      city: user.city || prev.city,
      businessAddress: user.businessAddress || prev.businessAddress,
    }));
  }, [user]);

  const [loads, setLoads] = useState(INITIAL_LOADS);
  const [bids, setBids] = useState(INITIAL_BIDS);
  const [activities, setActivities] = useState(INITIAL_ACTIVITY);

  function addLoad(newLoadPayload) {
    const nextNum = 9409 + loads.length;
    const createdLoad = {
      id: `LD-${nextNum}`,
      ...newLoadPayload,
      status: 'Open for Bids',
      bidsCount: 0,
      carrierName: null,
      createdAt: 'Just now',
    };

    setLoads((prev) => [createdLoad, ...prev]);
    setActivities((prev) => [
      {
        id: `ACT-${Date.now()}`,
        title: `Load posted: ${createdLoad.id} (${createdLoad.pickupCity} → ${createdLoad.deliveryCity})`,
        detail: `${createdLoad.cargoWeight} Tons · ${createdLoad.cargoCategory} · Budget PKR ${Number(
          createdLoad.budgetPkr
        ).toLocaleString()}`,
        time: 'Just now',
        type: 'bid',
      },
      ...prev,
    ]);
    return createdLoad;
  }

  function removeLoad(loadId) {
    setLoads((prev) => prev.filter((item) => item.id !== loadId));
    setBids((prev) => prev.filter((b) => b.loadId !== loadId));
  }

  function acceptBid(bidId) {
    const targetBid = bids.find((b) => b.id === bidId);
    if (!targetBid) return;

    setBids((prev) =>
      prev.map((b) => {
        if (b.id === bidId) return {...b, status: 'Accepted'};
        if (b.loadId === targetBid.loadId && b.status === 'Pending') {
          return {...b, status: 'Declined'};
        }
        return b;
      })
    );

    setLoads((prev) =>
      prev.map((load) =>
        load.id === targetBid.loadId
          ? {
              ...load,
              status: 'In Transit',
              carrierName: targetBid.carrierName,
              budgetPkr: targetBid.bidAmountPkr,
              currentCheckpoint: `${load.pickupCity} Dispatch Gate`,
              progressPercent: 18,
            }
          : load
      )
    );

    setActivities((prev) => [
      {
        id: `ACT-${Date.now()}`,
        title: `Carrier assigned to ${targetBid.loadId} (${targetBid.route})`,
        detail: `${targetBid.carrierName} accepted at PKR ${targetBid.bidAmountPkr.toLocaleString()}.`,
        time: 'Just now',
        type: 'transit',
      },
      ...prev,
    ]);
  }

  function declineBid(bidId) {
    setBids((prev) =>
      prev.map((b) => (b.id === bidId ? {...b, status: 'Declined'} : b))
    );
  }

  function markShipmentDelivered(loadId) {
    const targetLoad = loads.find((l) => l.id === loadId);
    if (!targetLoad) return;

    setLoads((prev) =>
      prev.map((load) =>
        load.id === loadId
          ? {
              ...load,
              status: 'Delivered',
              progressPercent: 100,
              deliveredAt: 'Today · Confirmed',
            }
          : load
      )
    );

    setActivities((prev) => [
      {
        id: `ACT-${Date.now()}`,
        title: `Delivery confirmed: ${targetLoad.id} (${targetLoad.pickupCity} → ${targetLoad.deliveryCity})`,
        detail: `Consignment marked delivered at ${targetLoad.deliveryCity} terminal.`,
        time: 'Just now',
        type: 'delivered',
      },
      ...prev,
    ]);
  }

  function updateProfile(updated) {
    setProfile(updated);
    updateSessionProfile(updated);
  }

  function handleLogout() {
    setMobileSidebarOpen(false);
    logout();
    navigate('/', {replace: true});
  }

  const currentPageTitle = location.pathname.includes('/shipments/')
    ? 'Shipment Tracking'
    : ROUTE_TITLES[location.pathname] || 'Overview';
  const pendingBidsCount = bids.filter((b) => b.status === 'Pending').length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1C3E6E] shrink-0">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
        >
          <span className="h-8 w-8 rounded-lg bg-[#F59E0B] text-[#0B1F3A] flex items-center justify-center">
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
          className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-[#CBD5E1] hover:bg-[#132D52] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Shipper Portal Label */}
      <div className="px-5 pt-5 pb-2">
        <p className="text-xs font-medium text-[#94A3B8]">Shipper Workspace</p>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Shipper Sidebar Navigation" className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const showBidCount = item.to.endsWith('/bids') && pendingBidsCount > 0;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileSidebarOpen(false)}
              className={({isActive}) =>
                [
                  'min-h-[42px] px-3 rounded-lg flex items-center justify-between gap-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
                  isActive
                    ? 'bg-[#132D52] text-[#FBBF24]'
                    : 'text-[#CBD5E1] hover:bg-[#132D52]/60 hover:text-white',
                ].join(' ')
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {showBidCount ? (
                <span className="font-mono text-xs font-semibold text-[#FBBF24] tabular-nums">
                  {pendingBidsCount}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Logout Action */}
      <div className="p-3 border-t border-[#1C3E6E] shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[42px] px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-[#CBD5E1] hover:bg-[#132D52] hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0B1F3A]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#061224]/60 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-[#0B1F3A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B] whitespace-nowrap">
                Shipper Portal
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[#0B1F3A] truncate">
                {currentPageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2.5 pr-4 border-r border-[#E2E8F0]">
              <span className="h-8 w-8 rounded-lg bg-[#F1F5F9] text-[#0B1F3A] flex items-center justify-center">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-[#0B1F3A] max-w-[180px] truncate">
                  {profile.businessName}
                </p>
                <p className="text-xs text-[#64748B]">{profile.city}</p>
              </div>
            </div>

            <Button
              variant="accent"
              size="sm"
              leftIcon={Plus}
              onClick={() => navigate('/dashboard/shipper/post-load')}
            >
              Post New Load
            </Button>
          </div>
        </header>

        {/* Active Dashboard Route Viewport */}
        <main key={location.pathname} className="flex-1 p-4 sm:p-6 lg:p-8 animate-pd-enter">
          <div className="max-w-[1160px] mx-auto">
            <Outlet
              context={{
                profile,
                loads,
                bids,
                activities,
                addLoad,
                removeLoad,
                acceptBid,
                declineBid,
                markShipmentDelivered,
                updateProfile,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
