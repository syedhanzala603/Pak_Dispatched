import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Gavel,
  LayoutDashboard,
  MessageSquareWarning,
  Search,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { tRoute, tStatus } from '../../i18n/domainLabels.js';
import { apiFetch } from '../../lib/api.ts';
import { DashboardShell } from './DashboardShell.jsx';

const ROUTE_TITLE_KEYS = {
  '/dashboard/carrier': 'carrierNav.overview',
  '/dashboard/carrier/find-loads': 'carrierNav.findLoads',
  '/dashboard/carrier/my-bids': 'carrierNav.myBids',
  '/dashboard/carrier/bookings': 'carrierNav.activeBookings',
  '/dashboard/carrier/completed': 'carrierNav.completedDeliveries',
  '/dashboard/carrier/vehicles': 'carrierNav.myVehicles',
  '/dashboard/carrier/drivers': 'carrierNav.drivers',
  '/dashboard/carrier/complaints': 'carrierNav.complaintsSupport',
  '/dashboard/carrier/profile': 'carrierNav.companyProfile',
};

const OPEN_COMPLAINT_STATUSES = new Set([
  'Submitted',
  'Under Review',
  'In Progress',
  'Waiting for User',
]);

export function CarrierDashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, updateSessionProfile } = useAuth();
  const { language, t, pick } = useLanguage();

  const [profile, setProfile] = useState(() => ({
    companyName: user?.companyName || '',
    contactPerson: user?.contactPerson || user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: user?.city || '',
    businessAddress: user?.businessAddress || '',
    transportType: user?.transportType || '',
    vehicleCount: user?.vehicleCount || '',
    preferences: user?.preferences || {},
  }));

  useEffect(() => {
    if (!user) return;
    setProfile({
      companyName: user.companyName || '',
      contactPerson: user.contactPerson || user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      city: user.city || '',
      businessAddress: user.businessAddress || '',
      transportType: user.transportType || '',
      vehicleCount: user.vehicleCount || '',
      preferences: user.preferences || {},
    });
  }, [user]);

  const [marketplaceLoads, setMarketplaceLoads] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [completedDeliveries, setCompletedDeliveries] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    try {
      const data = await apiFetch('/api/carrier/workspace');
      setMarketplaceLoads(data.marketplaceLoads || []);
      setMyBids(data.myBids || []);
      setActiveBookings(data.activeBookings || []);
      setCompletedDeliveries(data.completedDeliveries || []);
      setVehicles(data.vehicles || []);
      setDrivers(data.drivers || []);
      setComplaints(data.complaints || []);
    } catch (error) {
      console.error('Failed to load carrier workspace:', error);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.dbId) return;
    loadWorkspace();
  }, [user?.dbId, loadWorkspace]);

  async function submitBid({ load, offeredPricePkr, estimatedDeliveryTime, message }) {
    const data = await apiFetch('/api/carrier/bids', {
      method: 'POST',
      body: JSON.stringify({
        loadId: load.id,
        offeredPricePkr: Number(offeredPricePkr),
        estimatedDeliveryTime: estimatedDeliveryTime.trim(),
        message: message.trim(),
      }),
    });
    const newBid = data.bid;
    await loadWorkspace();
    return newBid;
  }

  async function withdrawBid(bidId) {
    await apiFetch(`/api/carrier/bids/${encodeURIComponent(bidId)}`, {
      method: 'DELETE',
    });
    await loadWorkspace();
  }

  async function markBookingDelivered(bookingId) {
    await apiFetch(`/api/carrier/bookings/${encodeURIComponent(bookingId)}/deliver`, {
      method: 'POST',
    });
    await loadWorkspace();
  }

  async function addVehicle(newVehicle) {
    const data = await apiFetch('/api/carrier/vehicles', {
      method: 'POST',
      body: JSON.stringify(newVehicle),
    });
    setVehicles((prev) => [data.vehicle, ...prev]);
    return data.vehicle;
  }

  async function updateVehicleKyc(vehicleCode, kycPayload) {
    const data = await apiFetch(
      `/api/carrier/vehicles/${encodeURIComponent(vehicleCode)}/kyc`,
      {
        method: 'POST',
        body: JSON.stringify(kycPayload),
      }
    );
    setVehicles((prev) =>
      prev.map((item) => (item.id === vehicleCode ? data.vehicle : item))
    );
    return data.vehicle;
  }

  async function addDriver(newDriver) {
    const data = await apiFetch('/api/carrier/drivers', {
      method: 'POST',
      body: JSON.stringify(newDriver),
    });
    setDrivers((prev) => [data.driver, ...prev]);
    return data.driver;
  }

  async function updateDriverKyc(driverCode, kycPayload) {
    const data = await apiFetch(
      `/api/carrier/drivers/${encodeURIComponent(driverCode)}/kyc`,
      {
        method: 'POST',
        body: JSON.stringify(kycPayload),
      }
    );
    setDrivers((prev) =>
      prev.map((item) => (item.id === driverCode ? data.driver : item))
    );
    return data.driver;
  }

  async function updateProfile(updated) {
    const updatedUser = await updateSessionProfile(updated);
    setProfile({
      companyName: updatedUser.companyName || '',
      contactPerson: updatedUser.contactPerson || updatedUser.name || '',
      email: updatedUser.email || '',
      phone: updatedUser.phone || '',
      city: updatedUser.city || '',
      businessAddress: updatedUser.businessAddress || '',
      transportType: updatedUser.transportType || '',
      vehicleCount: updatedUser.vehicleCount || '',
      preferences: updatedUser.preferences || {},
    });
    return updatedUser;
  }

  async function addComplaint({
    category,
    subject,
    description,
    relatedShipmentId,
    priority,
    attachment,
  }) {
    const data = await apiFetch('/api/complaints', {
      method: 'POST',
      body: JSON.stringify({
        category,
        subject,
        description,
        relatedShipmentId: relatedShipmentId || '',
        priority,
        attachment: attachment || null,
      }),
    });
    setComplaints((prev) => [data.complaint, ...prev]);
    return data.complaint;
  }

  async function replyToComplaint(complaintId, message) {
    const data = await apiFetch(
      `/api/complaints/${encodeURIComponent(complaintId)}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ message }),
      }
    );
    setComplaints((prev) =>
      prev.map((item) => (item.id === complaintId ? data.complaint : item))
    );
    return data.complaint;
  }

  async function updateComplaintStatus(complaintId, nextStatus, note) {
    const data = await apiFetch(
      `/api/complaints/${encodeURIComponent(complaintId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note }),
      }
    );
    setComplaints((prev) =>
      prev.map((item) => (item.id === complaintId ? data.complaint : item))
    );
    return data.complaint;
  }

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  function handleSearch(query) {
    const path = query
      ? `/dashboard/carrier/find-loads?q=${encodeURIComponent(query)}`
      : '/dashboard/carrier/find-loads';
    navigate(path);
  }

  const currentPageTitle = location.pathname.includes('/loads/')
    ? t('carrierNav.loadDetails')
    : location.pathname.includes('/shipments/')
    ? t('carrierNav.shipmentTracking')
    : location.pathname.includes('/complaints/')
    ? t('carrierNav.complaintDetails')
    : location.pathname === '/dashboard/carrier/profile' &&
      location.search.includes('section=settings')
    ? t('carrierNav.settings')
    : t(ROUTE_TITLE_KEYS[location.pathname] || 'carrierNav.overview');

  const activeBidsCount = myBids.filter((b) => b.status === 'Pending').length;
  const openComplaintsCount = complaints.filter((c) =>
    OPEN_COMPLAINT_STATUSES.has(c.status)
  ).length;

  const sidebarSections = [
    {
      title: t('carrierNav.marketplaceSection'),
      items: [
        { label: t('carrierNav.overview'), to: '/dashboard/carrier', icon: LayoutDashboard, end: true },
        { label: t('carrierNav.findLoads'), to: '/dashboard/carrier/find-loads', icon: Search },
        {
          label: t('carrierNav.myBids'),
          to: '/dashboard/carrier/my-bids',
          icon: Gavel,
          badgeCount: activeBidsCount,
        },
        { label: t('carrierNav.activeBookings'), to: '/dashboard/carrier/bookings', icon: Truck },
        {
          label: t('carrierNav.completedDeliveries'),
          to: '/dashboard/carrier/completed',
          icon: CheckCircle2,
        },
      ],
    },
    {
      title: t('carrierNav.fleetSection'),
      items: [
        { label: t('carrierNav.myVehicles'), to: '/dashboard/carrier/vehicles', icon: ClipboardCheck },
        { label: t('carrierNav.drivers'), to: '/dashboard/carrier/drivers', icon: Users },
        {
          label: t('carrierNav.complaintsSupport'),
          to: '/dashboard/carrier/complaints',
          icon: MessageSquareWarning,
          badgeCount: openComplaintsCount,
        },
        { label: t('carrierNav.companyProfile'), to: '/dashboard/carrier/profile', icon: Building2 },
        ...(user?.isAdmin
          ? [{ label: t('carrierNav.adminVerification'), to: '/admin', icon: ShieldCheck }]
          : []),
      ],
    },
  ];

  const notifications = [
    ...activeBookings.slice(0, 2).map((b) => ({
      id: `notif-bk-${b.id}`,
      title: pick(
        `Active booking ${b.id}: ${b.route}`,
        `فعال بکنگ ${b.id}: ${tRoute(b.route, 'ur')}`
      ),
      detail: `${b.shipperName} · ${tStatus('In Transit', language)} (${b.vehiclePlate})`,
      time: b.eta || tStatus('Active', language),
      to: `/dashboard/carrier/shipments/${b.loadId}`,
    })),
    ...myBids.slice(0, 3).map((bid) => ({
      id: `notif-bid-${bid.id}`,
      title: pick(
        `Bid ${bid.status}: ${bid.loadId} (${bid.route})`,
        `بولی (${tStatus(bid.status, 'ur')}): ${bid.loadId} (${tRoute(bid.route, 'ur')})`
      ),
      detail: `PKR ${bid.offeredPricePkr.toLocaleString()} · ${bid.estimatedDeliveryTime}`,
      time: bid.submittedAt,
      to: '/dashboard/carrier/my-bids',
    })),
  ];

  return (
    <DashboardShell
      portalLabel={t('dashboardShell.carrierPortal')}
      pageTitle={currentPageTitle}
      sidebarSections={sidebarSections}
      userName={profile.contactPerson || user?.name || pick('Carrier Partner', 'کیریئر پارٹنر')}
      accountTypeLabel={t('dashboardShell.carrierAccount')}
      organizationName={profile.companyName}
      profilePath="/dashboard/carrier/profile"
      settingsPath="/dashboard/carrier/profile?section=settings"
      isAdmin={Boolean(user?.isAdmin)}
      notifications={notifications}
      searchPlaceholder={t('dashboardShell.carrierSearchPlaceholder')}
      onSearchSubmit={handleSearch}
      onLogout={handleLogout}
      outletContext={{
        profile,
        marketplaceLoads,
        myBids,
        activeBookings,
        completedDeliveries,
        vehicles,
        drivers,
        complaints,
        workspaceLoading,
        submitBid,
        withdrawBid,
        markBookingDelivered,
        addVehicle,
        updateVehicleKyc,
        addDriver,
        updateDriverKyc,
        updateProfile,
        addComplaint,
        replyToComplaint,
        updateComplaintStatus,
      }}
    />
  );
}

