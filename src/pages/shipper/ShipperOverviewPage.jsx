import {useState} from 'react';
import {Link, useNavigate, useOutletContext} from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Gavel,
  MapPin,
  PackagePlus,
  Search,
  Truck,
} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';

export function ShipperOverviewPage() {
  const navigate = useNavigate();
  const {profile, loads, bids, activities} = useOutletContext();
  const [searchQuery, setSearchQuery] = useState('');

  const totalLoads = loads.length;
  const activeShipments = loads.filter((l) => l.status === 'In Transit').length;
  const completedShipments = loads.filter((l) => l.status === 'Delivered').length;
  const pendingBids = bids.filter((b) => b.status === 'Pending').length;

  const kpis = [
    {
      label: 'Total Loads',
      value: totalLoads,
      detail: 'Posted across corridors',
      icon: ClipboardList,
    },
    {
      label: 'Active Shipments',
      value: activeShipments,
      detail: 'Currently in highway transit',
      icon: Truck,
    },
    {
      label: 'Completed Shipments',
      value: completedShipments,
      detail: 'Delivered with signed bilty',
      icon: CheckCircle2,
    },
    {
      label: 'Pending Bids',
      value: pendingBids,
      detail: 'Awaiting carrier selection',
      icon: Gavel,
    },
  ];

  const recentLoads = loads
    .filter((load) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        load.id.toLowerCase().includes(q) ||
        load.pickupCity.toLowerCase().includes(q) ||
        load.deliveryCity.toLowerCase().includes(q) ||
        load.cargoCategory.toLowerCase().includes(q)
      );
    })
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Overview Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
            Dispatch Overview
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Welcome back, {profile.contactPerson} · {profile.businessName}
          </p>
        </div>

        <Button
          variant="accent"
          size="md"
          leftIcon={PackagePlus}
          rightIcon={ArrowRight}
          onClick={() => navigate('/dashboard/shipper/post-load')}
        >
          Post New Load
        </Button>
      </div>

      {/* 4 KPI Summary Cards */}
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

      {/* Main Content Split: Recent Loads Table + Recent Shipment Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Loads Table */}
        <Card padding="none" className="xl:col-span-8 overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                Recent Loads
              </h2>
              <p className="text-xs text-[#64748B]">
                Latest freight requests and highway dispatches
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search
                  className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by city or ID..."
                  aria-label="Filter recent loads"
                  className="h-9 w-full sm:w-52 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs text-[#0B1F3A] placeholder:text-[#64748B] focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <Link
                to="/dashboard/shipper/my-loads"
                className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706] whitespace-nowrap shrink-0"
              >
                View All
              </Link>
            </div>
          </div>

          {recentLoads.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[#0B1F3A]">No loads match your search</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Clear the search filter or post a new freight load.
              </p>
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                  Clear Filter
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                    <th className="py-3 px-4 whitespace-nowrap">Load ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Corridor</th>
                    <th className="py-3 px-4 whitespace-nowrap">Cargo</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Weight</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Budget (PKR)</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {recentLoads.map((load) => (
                    <tr
                      key={load.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap tabular-nums">
                        {load.id}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-medium text-[#0B1F3A]">
                          {load.pickupCity} → {load.deliveryCity}
                        </span>
                        <span className="block text-xs text-[#64748B]">{load.pickupDate}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] max-w-[170px] truncate">
                        {load.cargoCategory}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[#0B1F3A] whitespace-nowrap tabular-nums">
                        {load.cargoWeight} T
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#0B1F3A] whitespace-nowrap tabular-nums">
                        {Number(load.budgetPkr).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ShipmentStatus status={load.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {load.status === 'Open for Bids' ? (
                          <Link
                            to="/dashboard/shipper/bids"
                            className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706]"
                          >
                            Bids ({load.bidsCount})
                          </Link>
                        ) : (
                          <Link
                            to={`/dashboard/shipper/shipments/${load.id}`}
                            className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706]"
                          >
                            Track
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Recent Shipment Activity */}
        <Card padding="none" className="xl:col-span-4 overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                Recent Shipment Activity
              </h2>
              <p className="text-xs text-[#64748B]">Latest bids &amp; corridor updates</p>
            </div>
            <MapPin className="h-4 w-4 text-[#D97706] shrink-0" aria-hidden="true" />
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {activities.slice(0, 5).map((item) => (
              <div key={item.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0B1F3A] leading-snug">
                    {item.title}
                  </p>
                </div>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{item.detail}</p>
                <p className="mt-2 font-mono text-xs text-[#64748B]">{item.time}</p>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
            <Link
              to="/dashboard/shipper/active"
              className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706] inline-flex items-center gap-1"
            >
              <span>Track Active Shipments</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/dashboard/shipper/bids"
              className="text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
            >
              Review Bids ({pendingBids})
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
