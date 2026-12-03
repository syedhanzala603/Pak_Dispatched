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
import { apiFetch } from '../../lib/api.ts';
import { DashboardShell } from './DashboardShell.jsx';

const ROUTE_TITLES = {
  '/dashboard/carrier': 'Overview',
  '/dashboard/carrier/find-loads': 'Find Loads',
  '/dashboard/carrier/my-bids': 'My Bids',
  '/dashboard/carrier/bookings': 'Active Bookings',
  '/dashboard/carrier/completed': 'Completed Deliveries',
  '/dashboard/carrier/vehicles': 'My Vehicles',
  '/dashboard/carrier/drivers': 'Drivers',
  '/dashboard/carrier/complaints': 'Complaints & Support',
  '/dashboard/carrier/profile': 'Company Profile',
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
    ? 'Load Details'
    : location.pathname.includes('/shipments/')
    ? 'Shipment Tracking'
    : location.pathname.includes('/complaints/')
    ? 'Complaint Details'
    : location.pathname === '/dashboard/carrier/profile' &&
      location.search.includes('section=settings')
    ? 'Settings'
    : ROUTE_TITLES[location.pathname] || 'Overview';

  const activeBidsCount = myBids.filter((b) => b.status === 'Pending').length;
  const openComplaintsCount = complaints.filter((c) =>
    OPEN_COMPLAINT_STATUSES.has(c.status)
  ).length;

  const sidebarSections = [
    {
      title: 'Marketplace',
      items: [
        { label: 'Overview', to: '/dashboard/carrier', icon: LayoutDashboard, end: true },
        { label: 'Find Loads', to: '/dashboard/carrier/find-loads', icon: Search },
        {
          label: 'My Bids',
          to: '/dashboard/carrier/my-bids',
          icon: Gavel,
          badgeCount: activeBidsCount,
        },
        { label: 'Active Bookings', to: '/dashboard/carrier/bookings', icon: Truck },
        {
          label: 'Completed Deliveries',
          to: '/dashboard/carrier/completed',
          icon: CheckCircle2,
        },
      ],
    },
    {
      title: 'Fleet & Company',
      items: [
        { label: 'My Vehicles', to: '/dashboard/carrier/vehicles', icon: ClipboardCheck },
        { label: 'Drivers', to: '/dashboard/carrier/drivers', icon: Users },
        {
          label: 'Complaints & Support',
          to: '/dashboard/carrier/complaints',
          icon: MessageSquareWarning,
          badgeCount: openComplaintsCount,
        },
        { label: 'Company Profile', to: '/dashboard/carrier/profile', icon: Building2 },
        ...(user?.isAdmin
          ? [{ label: 'Admin Verification', to: '/admin', icon: ShieldCheck }]
          : []),
      ],
    },
  ];

  const notifications = [
    ...activeBookings.slice(0, 2).map((b) => ({
      id: `notif-bk-${b.id}`,
      title: `Active booking ${b.id}: ${b.route}`,
      detail: `${b.shipperName} · In Transit (${b.vehiclePlate})`,
      time: b.eta || 'Active',
      to: `/dashboard/carrier/shipments/${b.loadId}`,
    })),
    ...myBids.slice(0, 3).map((bid) => ({
      id: `notif-bid-${bid.id}`,
      title: `Bid ${bid.status}: ${bid.loadId} (${bid.route})`,
      detail: `PKR ${bid.offeredPricePkr.toLocaleString()} · ${bid.estimatedDeliveryTime}`,
      time: bid.submittedAt,
      to: '/dashboard/carrier/my-bids',
    })),
  ];

  return (
    <DashboardShell
      portalLabel="Carrier Portal"
      pageTitle={currentPageTitle}
      sidebarSections={sidebarSections}
      userName={profile.contactPerson || user?.name || 'Carrier Partner'}
      accountTypeLabel="Carrier Account"
      organizationName={profile.companyName}
      profilePath="/dashboard/carrier/profile"
      settingsPath="/dashboard/carrier/profile?section=settings"
      isAdmin={Boolean(user?.isAdmin)}
      notifications={notifications}
      searchPlaceholder="Search available loads, cities..."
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
