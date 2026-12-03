import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Gavel,
  History,
  LayoutDashboard,
  MessageSquareWarning,
  PackagePlus,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiFetch } from '../../lib/api.ts';
import { DashboardShell } from './DashboardShell.jsx';

const ROUTE_TITLES = {
  '/dashboard/shipper': 'Overview',
  '/dashboard/shipper/post-load': 'Post a Load',
  '/dashboard/shipper/my-loads': 'My Loads',
  '/dashboard/shipper/bids': 'Received Bids',
  '/dashboard/shipper/active': 'Active Shipments',
  '/dashboard/shipper/history': 'Shipment History',
  '/dashboard/shipper/complaints': 'Complaints & Support',
  '/dashboard/shipper/profile': 'Profile',
};

const OPEN_COMPLAINT_STATUSES = new Set([
  'Submitted',
  'Under Review',
  'In Progress',
  'Waiting for User',
]);

export function ShipperDashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, updateSessionProfile } = useAuth();

  const [profile, setProfile] = useState(() => ({
    businessName: user?.companyName || '',
    contactPerson: user?.contactPerson || user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: user?.city || '',
    businessAddress: user?.businessAddress || '',
    preferences: user?.preferences || {},
  }));

  useEffect(() => {
    if (!user) return;
    setProfile({
      businessName: user.companyName || '',
      contactPerson: user.contactPerson || user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      city: user.city || '',
      businessAddress: user.businessAddress || '',
      preferences: user.preferences || {},
    });
  }, [user]);

  const [loads, setLoads] = useState([]);
  const [bids, setBids] = useState([]);
  const [activities, setActivities] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);

  const loadWorkspace = useCallback(async () => {
    try {
      const data = await apiFetch('/api/shipper/workspace');
      setLoads(data.loads || []);
      setBids(data.bids || []);
      setActivities(data.activities || []);
      setComplaints(data.complaints || []);
    } catch (error) {
      console.error('Failed to load shipper workspace:', error);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.dbId) return;
    loadWorkspace();
  }, [user?.dbId, loadWorkspace]);

  async function addLoad(newLoadPayload) {
    const data = await apiFetch('/api/shipper/loads', {
      method: 'POST',
      body: JSON.stringify(newLoadPayload),
    });
    const createdLoad = data.load;
    await loadWorkspace();
    return createdLoad;
  }

  async function removeLoad(loadId) {
    await apiFetch(`/api/shipper/loads/${encodeURIComponent(loadId)}`, {
      method: 'DELETE',
    });
    await loadWorkspace();
  }

  async function acceptBid(bidId) {
    await apiFetch(`/api/shipper/bids/${encodeURIComponent(bidId)}/accept`, {
      method: 'POST',
    });
    await loadWorkspace();
  }

  async function declineBid(bidId) {
    await apiFetch(`/api/shipper/bids/${encodeURIComponent(bidId)}/decline`, {
      method: 'POST',
    });
    await loadWorkspace();
  }

  async function markShipmentDelivered(loadId) {
    await apiFetch(`/api/shipper/loads/${encodeURIComponent(loadId)}/deliver`, {
      method: 'POST',
    });
    await loadWorkspace();
  }

  async function updateProfile(updated) {
    const updatedUser = await updateSessionProfile(updated);
    setProfile({
      businessName: updatedUser.companyName || '',
      contactPerson: updatedUser.contactPerson || updatedUser.name || '',
      email: updatedUser.email || '',
      phone: updatedUser.phone || '',
      city: updatedUser.city || '',
      businessAddress: updatedUser.businessAddress || '',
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
      ? `/dashboard/shipper/my-loads?q=${encodeURIComponent(query)}`
      : '/dashboard/shipper/my-loads';
    navigate(path);
  }

  const currentPageTitle = location.pathname.includes('/shipments/')
    ? 'Shipment Tracking'
    : location.pathname.includes('/complaints/')
    ? 'Complaint Details'
    : location.pathname === '/dashboard/shipper/profile' &&
      location.search.includes('section=settings')
    ? 'Settings'
    : ROUTE_TITLES[location.pathname] || 'Overview';

  const pendingBidsCount = bids.filter((b) => b.status === 'Pending').length;
  const openComplaintsCount = complaints.filter((c) =>
    OPEN_COMPLAINT_STATUSES.has(c.status)
  ).length;

  const sidebarSections = [
    {
      title: 'Workspace',
      items: [
        { label: 'Overview', to: '/dashboard/shipper', icon: LayoutDashboard, end: true },
        { label: 'Post a Load', to: '/dashboard/shipper/post-load', icon: PackagePlus },
        { label: 'My Loads', to: '/dashboard/shipper/my-loads', icon: ClipboardList },
        {
          label: 'Received Bids',
          to: '/dashboard/shipper/bids',
          icon: Gavel,
          badgeCount: pendingBidsCount,
        },
      ],
    },
    {
      title: 'Shipments & Account',
      items: [
        { label: 'Active Shipments', to: '/dashboard/shipper/active', icon: Truck },
        { label: 'Shipment History', to: '/dashboard/shipper/history', icon: History },
        {
          label: 'Complaints & Support',
          to: '/dashboard/shipper/complaints',
          icon: MessageSquareWarning,
          badgeCount: openComplaintsCount,
        },
        { label: 'Profile', to: '/dashboard/shipper/profile', icon: User },
        ...(user?.isAdmin
          ? [{ label: 'Admin Verification', to: '/admin', icon: ShieldCheck }]
          : []),
      ],
    },
  ];

  const notifications = activities.slice(0, 5).map((act) => ({
    id: act.id,
    title: act.title,
    detail: act.detail,
    time: act.time,
    to:
      act.type === 'bid'
        ? '/dashboard/shipper/bids'
        : act.type === 'delivered'
        ? '/dashboard/shipper/history'
        : '/dashboard/shipper/active',
  }));

  return (
    <DashboardShell
      portalLabel="Shipper Portal"
      pageTitle={currentPageTitle}
      sidebarSections={sidebarSections}
      userName={profile.contactPerson || user?.name || 'Shipper User'}
      accountTypeLabel="Shipper Account"
      organizationName={profile.businessName}
      profilePath="/dashboard/shipper/profile"
      settingsPath="/dashboard/shipper/profile?section=settings"
      isAdmin={Boolean(user?.isAdmin)}
      notifications={notifications}
      searchPlaceholder="Search my loads, cities, IDs..."
      onSearchSubmit={handleSearch}
      onLogout={handleLogout}
      outletContext={{
        profile,
        loads,
        bids,
        activities,
        complaints,
        workspaceLoading,
        addLoad,
        removeLoad,
        acceptBid,
        declineBid,
        markShipmentDelivered,
        updateProfile,
        addComplaint,
        replyToComplaint,
        updateComplaintStatus,
      }}
    />
  );
}
