import {useEffect, useState} from 'react';
import {Link, NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  INITIAL_ACTIVE_BOOKINGS,
  INITIAL_CARRIER_BIDS,
  INITIAL_CARRIER_PROFILE,
  INITIAL_COMPLETED_DELIVERIES,
  INITIAL_DRIVERS,
  INITIAL_MARKETPLACE_LOADS,
  INITIAL_VEHICLES,
} from '../../data/carrierData.js';
import {BRAND} from '../../styles/tokens.js';
import {useAuth} from '../../context/AuthContext.jsx';
import {Button} from '../ui/Button.jsx';

const CARRIER_SIDEBAR_ITEMS = [
  {label: 'Overview', to: '/dashboard/carrier', icon: LayoutDashboard, end: true},
  {label: 'Find Loads', to: '/dashboard/carrier/find-loads', icon: Search},
  {label: 'My Bids', to: '/dashboard/carrier/my-bids', icon: Gavel},
  {label: 'Active Bookings', to: '/dashboard/carrier/bookings', icon: Truck},
  {label: 'Completed Deliveries', to: '/dashboard/carrier/completed', icon: CheckCircle2},
  {label: 'My Vehicles', to: '/dashboard/carrier/vehicles', icon: ClipboardCheck},
  {label: 'Drivers', to: '/dashboard/carrier/drivers', icon: Users},
  {label: 'Company Profile', to: '/dashboard/carrier/profile', icon: Building2},
];

const ROUTE_TITLES = {
  '/dashboard/carrier': 'Overview',
  '/dashboard/carrier/find-loads': 'Find Loads',
  '/dashboard/carrier/my-bids': 'My Bids',
  '/dashboard/carrier/bookings': 'Active Bookings',
  '/dashboard/carrier/completed': 'Completed Deliveries',
  '/dashboard/carrier/vehicles': 'My Vehicles',
  '/dashboard/carrier/drivers': 'Drivers',
  '/dashboard/carrier/profile': 'Company Profile',
};

export function CarrierDashboardLayout() {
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
    companyName: user?.companyName || INITIAL_CARRIER_PROFILE.companyName,
    contactPerson:
      user?.contactPerson || user?.name || INITIAL_CARRIER_PROFILE.contactPerson,
    email: user?.email || INITIAL_CARRIER_PROFILE.email,
    phone: user?.phone || INITIAL_CARRIER_PROFILE.phone,
    city: user?.city || INITIAL_CARRIER_PROFILE.city,
    businessAddress:
      user?.businessAddress || INITIAL_CARRIER_PROFILE.businessAddress,
    transportType:
      user?.transportType || INITIAL_CARRIER_PROFILE.transportType,
    vehicleCount:
      user?.vehicleCount || INITIAL_CARRIER_PROFILE.vehicleCount,
  }));

  useEffect(() => {
    if (!user) return;
    setProfile((prev) => ({
      ...prev,
      companyName: user.companyName || prev.companyName,
      contactPerson: user.contactPerson || user.name || prev.contactPerson,
      email: user.email || prev.email,
      phone: user.phone || prev.phone,
      city: user.city || prev.city,
      businessAddress: user.businessAddress || prev.businessAddress,
      transportType: user.transportType || prev.transportType,
      vehicleCount: user.vehicleCount || prev.vehicleCount,
    }));
  }, [user]);

  const [marketplaceLoads] = useState(INITIAL_MARKETPLACE_LOADS);
  const [myBids, setMyBids] = useState(INITIAL_CARRIER_BIDS);
  const [activeBookings, setActiveBookings] = useState(INITIAL_ACTIVE_BOOKINGS);
  const [completedDeliveries, setCompletedDeliveries] = useState(
    INITIAL_COMPLETED_DELIVERIES
  );
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [drivers, setDrivers] = useState(INITIAL_DRIVERS);

  function submitBid({load, offeredPricePkr, estimatedDeliveryTime, message}) {
    const newBid = {
      id: `CBID-${702 + myBids.length}`,
      loadId: load.id,
      route: `${load.pickupCity} → ${load.deliveryCity}`,
      cargoSummary: `${load.cargoCategory} · ${load.cargoWeight} Tons`,
      offeredPricePkr: Number(offeredPricePkr),
      estimatedDeliveryTime: estimatedDeliveryTime.trim(),
      message: message.trim() || 'Verified vehicle available for scheduled pickup.',
      status: 'Pending',
      submittedAt: 'Just now',
    };
    setMyBids((prev) => [newBid, ...prev]);
    return newBid;
  }

  function withdrawBid(bidId) {
    setMyBids((prev) => prev.filter((b) => b.id !== bidId));
  }

  function markBookingDelivered(bookingId) {
    const booking = activeBookings.find((b) => b.id === bookingId);
    if (!booking) return;

    setActiveBookings((prev) => prev.filter((b) => b.id !== bookingId));
    setCompletedDeliveries((prev) => [
      {
        id: booking.id,
        loadId: booking.loadId,
        route: booking.route,
        shipperName: booking.shipperName,
        cargoSummary: booking.cargoSummary,
        agreedPricePkr: booking.agreedPricePkr,
        deliveredAt: 'Today',
        vehiclePlate: booking.vehiclePlate.split('·')[0].trim(),
      },
      ...prev,
    ]);
  }

  function addVehicle(newVehicle) {
    setVehicles((prev) => [
      {
        id: `VEH-0${prev.length + 1}`,
        ...newVehicle,
        status: 'Available',
      },
      ...prev,
    ]);
  }

  function addDriver(newDriver) {
    setDrivers((prev) => [
      {
        id: `DRV-0${prev.length + 1}`,
        ...newDriver,
        status: 'Available',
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

  const currentPageTitle = location.pathname.includes('/loads/')
    ? 'Load Details'
    : location.pathname.includes('/shipments/')
    ? 'Shipment Tracking'
    : ROUTE_TITLES[location.pathname] || 'Overview';

  const activeBidsCount = myBids.filter((b) => b.status === 'Pending').length;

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

      {/* Carrier Workspace Label */}
      <div className="px-5 pt-5 pb-2">
        <p className="text-xs font-medium text-[#94A3B8]">Carrier Workspace</p>
      </div>

      {/* Sidebar Links */}
      <nav aria-label="Carrier Sidebar Navigation" className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {CARRIER_SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const showBidCount = item.to.endsWith('/my-bids') && activeBidsCount > 0;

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
                  {activeBidsCount}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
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
      {/* Desktop Sidebar */}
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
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
                Carrier Portal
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
                <Truck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-[#0B1F3A] max-w-[180px] truncate">
                  {profile.companyName}
                </p>
                <p className="text-xs text-[#64748B]">{profile.city}</p>
              </div>
            </div>

            <Button
              variant="accent"
              size="sm"
              leftIcon={Search}
              onClick={() => navigate('/dashboard/carrier/find-loads')}
            >
              Find Loads
            </Button>
          </div>
        </header>

        {/* Active Viewport */}
        <main key={location.pathname} className="flex-1 p-4 sm:p-6 lg:p-8 animate-pd-enter">
          <div className="max-w-[1160px] mx-auto">
            <Outlet
              context={{
                profile,
                marketplaceLoads,
                myBids,
                activeBookings,
                completedDeliveries,
                vehicles,
                drivers,
                submitBid,
                withdrawBid,
                markBookingDelivered,
                addVehicle,
                addDriver,
                updateProfile,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
