import {useEffect, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {
  ClipboardList,
  Gavel,
  History,
  LayoutDashboard,
  MessageSquareWarning,
  PackagePlus,
  Truck,
  User,
} from 'lucide-react';
import {
  INITIAL_ACTIVITY,
  INITIAL_BIDS,
  INITIAL_LOADS,
  INITIAL_SHIPPER_PROFILE,
} from '../../data/shipperData.js';
import {useAuth} from '../../context/AuthContext.jsx';
import {
  formatComplaintTimestamp,
  loadUserComplaints,
  saveUserComplaint,
  updateUserComplaint,
} from '../../utils/complaintsStorage.js';
import {DashboardShell} from './DashboardShell.jsx';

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
  const {user, logout, updateSessionProfile} = useAuth();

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
  const [complaints, setComplaints] = useState(() =>
    loadUserComplaints({
      userId: user?.id,
      accountType: 'shipper',
      userName: user?.contactPerson || user?.name,
      organizationName: user?.companyName,
    })
  );

  useEffect(() => {
    if (!user?.id) {
      setComplaints([]);
      return;
    }
    setComplaints(
      loadUserComplaints({
        userId: user.id,
        accountType: 'shipper',
        userName: user.contactPerson || user.name,
        organizationName: user.companyName,
      })
    );
  }, [user?.id, user?.name, user?.contactPerson, user?.companyName]);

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

  function addComplaint({
    category,
    subject,
    description,
    relatedShipmentId,
    priority,
    attachment,
  }) {
    const numericIds = complaints
      .map((c) => Number(String(c.id || '').replace(/\D+/g, '')))
      .filter((n) => !Number.isNaN(n));
    const nextNum = Math.max(1410, ...numericIds) + 1;
    const now = formatComplaintTimestamp();
    const newComplaint = {
      id: `CMP-${nextNum}`,
      userId: user?.id,
      accountType: 'shipper',
      submittedBy: profile.contactPerson || user?.name || 'Shipper User',
      organizationName: profile.businessName || user?.companyName || 'Shipper Business',
      category,
      subject,
      description,
      relatedShipmentId: relatedShipmentId || '',
      priority,
      status: 'Submitted',
      submittedAt: now,
      attachment: attachment || null,
      timeline: [
        {
          status: 'Submitted',
          time: now,
          note: 'Complaint submitted via Pak Dispatched Support Center (Demo).',
        },
      ],
      replies: [
        {
          id: `REP-S-${Date.now()}`,
          senderType: 'support',
          senderName: 'Support Desk (Demo)',
          time: now,
          message:
            'Thank you for logging this ticket in our frontend demo support center. Your complaint has been saved to your browser session with status "Submitted".',
        },
      ],
    };

    const nextList = saveUserComplaint(newComplaint);
    setComplaints(nextList);
    return newComplaint;
  }

  function replyToComplaint(complaintId, message) {
    const now = formatComplaintTimestamp();
    const senderName = profile.contactPerson || user?.name || 'Shipper User';
    const nextList = updateUserComplaint({
      userId: user?.id,
      accountType: 'shipper',
      complaintId,
      updater: (item) => {
        const shouldAdvance =
          item.status === 'Waiting for User' || item.status === 'Submitted';
        const nextStatus =
          item.status === 'Waiting for User'
            ? 'In Progress'
            : item.status === 'Submitted'
            ? 'Under Review'
            : item.status;

        const nextTimeline = shouldAdvance
          ? [
              ...(item.timeline || []),
              {
                status: nextStatus,
                time: now,
                note: 'Follow-up details received from shipper account.',
              },
            ]
          : item.timeline || [];

        const nextReplies = [
          ...(item.replies || []),
          {
            id: `REP-U-${Date.now()}`,
            senderType: 'user',
            senderName,
            time: now,
            message,
          },
          {
            id: `REP-D-${Date.now() + 1}`,
            senderType: 'support',
            senderName: 'Support Coordinator (Demo)',
            time: now,
            message:
              'Demo update: Your follow-up message has been attached to this ticket record in browser storage.',
          },
        ];

        return {
          ...item,
          status: nextStatus,
          timeline: nextTimeline,
          replies: nextReplies,
        };
      },
    });
    setComplaints(nextList);
  }

  function updateComplaintStatus(complaintId, nextStatus, note) {
    const now = formatComplaintTimestamp();
    const nextList = updateUserComplaint({
      userId: user?.id,
      accountType: 'shipper',
      complaintId,
      updater: (item) => ({
        ...item,
        status: nextStatus,
        timeline: [
          ...(item.timeline || []),
          {
            status: nextStatus,
            time: now,
            note: note || `Status updated to ${nextStatus}.`,
          },
        ],
      }),
    });
    setComplaints(nextList);
  }

  function handleLogout() {
    logout();
    navigate('/', {replace: true});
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
        {label: 'Overview', to: '/dashboard/shipper', icon: LayoutDashboard, end: true},
        {label: 'Post a Load', to: '/dashboard/shipper/post-load', icon: PackagePlus},
        {label: 'My Loads', to: '/dashboard/shipper/my-loads', icon: ClipboardList},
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
        {label: 'Active Shipments', to: '/dashboard/shipper/active', icon: Truck},
        {label: 'Shipment History', to: '/dashboard/shipper/history', icon: History},
        {
          label: 'Complaints & Support',
          to: '/dashboard/shipper/complaints',
          icon: MessageSquareWarning,
          badgeCount: openComplaintsCount,
        },
        {label: 'Profile', to: '/dashboard/shipper/profile', icon: User},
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
