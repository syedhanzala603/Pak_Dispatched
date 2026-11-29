import {useEffect, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Gavel,
  LayoutDashboard,
  MessageSquareWarning,
  Search,
  Truck,
  Users,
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
import {useAuth} from '../../context/AuthContext.jsx';
import {
  formatComplaintTimestamp,
  loadUserComplaints,
  saveUserComplaint,
  updateUserComplaint,
} from '../../utils/complaintsStorage.js';
import {DashboardShell} from './DashboardShell.jsx';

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
  const {user, logout, updateSessionProfile} = useAuth();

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
  const [complaints, setComplaints] = useState(() =>
    loadUserComplaints({
      userId: user?.id,
      accountType: 'carrier',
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
        accountType: 'carrier',
        userName: user.contactPerson || user.name,
        organizationName: user.companyName,
      })
    );
  }, [user?.id, user?.name, user?.contactPerson, user?.companyName]);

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
    const nextNum = Math.max(2610, ...numericIds) + 1;
    const now = formatComplaintTimestamp();
    const newComplaint = {
      id: `CMP-${nextNum}`,
      userId: user?.id,
      accountType: 'carrier',
      submittedBy: profile.contactPerson || user?.name || 'Carrier Partner',
      organizationName:
        profile.companyName || user?.companyName || 'Carrier Transport Company',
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
          note: 'Carrier complaint submitted via Pak Dispatched Support Center (Demo).',
        },
      ],
      replies: [
        {
          id: `REP-C-${Date.now()}`,
          senderType: 'support',
          senderName: 'Carrier Support Desk (Demo)',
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
    const senderName = profile.contactPerson || user?.name || 'Carrier Partner';
    const nextList = updateUserComplaint({
      userId: user?.id,
      accountType: 'carrier',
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
                note: 'Follow-up details received from carrier account.',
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
            senderName: 'Carrier Support Coordinator (Demo)',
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
      accountType: 'carrier',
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
        {label: 'Overview', to: '/dashboard/carrier', icon: LayoutDashboard, end: true},
        {label: 'Find Loads', to: '/dashboard/carrier/find-loads', icon: Search},
        {
          label: 'My Bids',
          to: '/dashboard/carrier/my-bids',
          icon: Gavel,
          badgeCount: activeBidsCount,
        },
        {label: 'Active Bookings', to: '/dashboard/carrier/bookings', icon: Truck},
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
        {label: 'My Vehicles', to: '/dashboard/carrier/vehicles', icon: ClipboardCheck},
        {label: 'Drivers', to: '/dashboard/carrier/drivers', icon: Users},
        {
          label: 'Complaints & Support',
          to: '/dashboard/carrier/complaints',
          icon: MessageSquareWarning,
          badgeCount: openComplaintsCount,
        },
        {label: 'Company Profile', to: '/dashboard/carrier/profile', icon: Building2},
      ],
    },
  ];

  const notifications = [
    ...activeBookings.slice(0, 2).map((b) => ({
      id: `notif-bk-${b.id}`,
      title: `Active booking ${b.id}: ${b.route}`,
      detail: `${b.shipperName} · ${b.status} (${b.vehiclePlate})`,
      time: b.pickupDate,
      to: `/dashboard/carrier/shipments/${b.id}`,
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
        submitBid,
        withdrawBid,
        markBookingDelivered,
        addVehicle,
        addDriver,
        updateProfile,
        addComplaint,
        replyToComplaint,
        updateComplaintStatus,
      }}
    />
  );
}
