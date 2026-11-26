import {Link, useNavigate, useOutletContext} from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Gavel,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function CarrierOverviewPage() {
  const navigate = useNavigate();
  const {
    profile,
    marketplaceLoads,
    myBids,
    activeBookings,
    completedDeliveries,
  } = useOutletContext();

  const availableLoadsCount = marketplaceLoads.length;
  const activeBidsCount = myBids.filter((b) => b.status === 'Pending').length;
  const confirmedBookingsCount = activeBookings.length;
  const completedDeliveriesCount = completedDeliveries.length;

  const kpis = [
    {
      label: 'Available Loads',
      value: availableLoadsCount,
      detail: 'Open shipments matching fleet lanes',
      icon: Package,
    },
    {
      label: 'Active Bids',
      value: activeBidsCount,
      detail: 'Pending shipper confirmation',
      icon: Gavel,
    },
    {
      label: 'Confirmed Bookings',
      value: confirmedBookingsCount,
      detail: 'Dispatches currently on road',
      icon: Truck,
    },
    {
      label: 'Completed Deliveries',
      value: completedDeliveriesCount,
      detail: 'Settled corridor consignments',
      icon: CheckCircle2,
    },
  ];

  const featuredLoads = marketplaceLoads.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
            Carrier Overview
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {profile.companyName} · {profile.city} · {profile.transportType}
          </p>
        </div>

        <Button
          variant="accent"
          size="md"
          leftIcon={Search}
          rightIcon={ArrowRight}
          onClick={() => navigate('/dashboard/carrier/find-loads')}
        >
          Browse Available Loads
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} padding="md">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">{kpi.label}</p>
                  <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">{kpi.detail}</p>
                </div>
                <span className="h-10 w-10 rounded-lg bg-[#F1F5F9] text-[#0B1F3A] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recommended Open Loads */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                New Loads Matching Your Corridors
              </h2>
              <p className="text-xs text-[#64748B]">
                Inspect route specs and place a competitive PKR bid
              </p>
            </div>
            <Link
              to="/dashboard/carrier/find-loads"
              className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706] whitespace-nowrap shrink-0"
            >
              View All ({availableLoadsCount})
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featuredLoads.map((load) => (
              <Card key={load.id} hoverable padding="md" className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-semibold tabular-nums">{load.id}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{load.pickupDate}</span>
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold text-[#0B1F3A]">
                    {load.pickupCity} → {load.deliveryCity}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">
                    {load.cargoCategory} · {load.cargoWeight} Tons
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] truncate">{load.truckType}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#64748B]">Offered Budget</p>
                    <p className="font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                      PKR {load.budgetPkr.toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/dashboard/carrier/loads/${load.id}`)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Active Bookings Snapshot */}
        <Card padding="none" className="xl:col-span-4 overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                Active Bookings
              </h2>
              <p className="text-xs text-[#64748B]">Confirmed fleet trips on highway</p>
            </div>
            <Link
              to="/dashboard/carrier/bookings"
              className="text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
            >
              Manage
            </Link>
          </div>

          {activeBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              No active trips in progress right now.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {activeBookings.map((booking) => (
                <div key={booking.id} className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#64748B] tabular-nums">
                      {booking.id} · {booking.loadId}
                    </span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      PKR {booking.agreedPricePkr.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-sm font-bold text-[#0B1F3A]">
                    {booking.route}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">{booking.checkpoint}</p>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full bg-[#0B1F3A] rounded-full"
                      style={{width: `${booking.progressPercent}%`}}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between text-xs">
            <Link
              to="/dashboard/carrier/my-bids"
              className="font-semibold text-[#0B1F3A] hover:text-[#D97706]"
            >
              My Active Bids ({activeBidsCount})
            </Link>
            <Link
              to="/dashboard/carrier/vehicles"
              className="font-semibold text-[#475569] hover:text-[#0B1F3A]"
            >
              Fleet Roster
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
