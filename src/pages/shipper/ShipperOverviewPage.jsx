import {useState} from 'react';
import {Link, useNavigate, useOutletContext} from 'react-router-dom';
import {ArrowRight, PackagePlus, Search} from 'lucide-react';
import {Button, Card, ShipmentStatus, VerificationBadge} from '../../components/ui/index.js';
import {useAuth} from '../../context/AuthContext.jsx';

export function ShipperOverviewPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
  const {profile, loads, bids, activities} = useOutletContext();
  const [searchQuery, setSearchQuery] = useState('');

  const totalLoads = loads.length;
  const activeShipments = loads.filter((l) => l.status === 'In Transit').length;
  const completedShipments = loads.filter((l) => l.status === 'Delivered').length;
  const pendingBids = bids.filter((b) => b.status === 'Pending').length;

  const summaryItems = [
    {label: 'Total Loads', value: totalLoads, detail: 'Posted across corridors'},
    {label: 'Active Shipments', value: activeShipments, detail: 'Currently in highway transit'},
    {label: 'Completed Shipments', value: completedShipments, detail: 'Delivered with signed bilty'},
    {label: 'Pending Bids', value: pendingBids, detail: 'Awaiting carrier selection'},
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
    <div className="space-y-6">
      {/* Overview Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Dispatch Overview
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <p className="text-sm text-[#475569]">
              {profile.contactPerson} · {profile.businessName}
            </p>
            <VerificationBadge status={user?.verificationStatus || 'Unverified'} compact />
            {user?.verificationStatus !== 'Verified' ? (
              <Link
                to="/dashboard/shipper/profile"
                className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
              >
                {user?.verificationStatus === 'Pending'
                  ? 'View Verification Status'
                  : 'Verify Company →'}
              </Link>
            ) : null}
          </div>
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

      {/* Compact 4-Column Operational Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D8E0E8] rounded-xl bg-white shadow-[0_1px_2px_rgba(11,25,44,0.03)] overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        {summaryItems.map((item) => (
          <div key={item.label} className="px-5 py-4 transition-colors hover:bg-[#FAFBFD]">
            <p className="text-xs font-semibold text-[#64748B]">
              {item.label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0B192C] tabular-nums">
              {item.value}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Main Content Split: Recent Loads Table + Recent Shipment Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card padding="none" className="xl:col-span-8 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                Recent Loads
              </h2>
              <p className="text-xs text-[#64748B]">
                Latest freight requests and highway dispatches
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search
                  className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by city or ID..."
                  aria-label="Filter recent loads"
                  className="h-9 w-full sm:w-52 rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
                />
              </div>

              <Link
                to="/dashboard/shipper/my-loads"
                className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors whitespace-nowrap shrink-0"
              >
                View All
              </Link>
            </div>
          </div>

          {recentLoads.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#0B192C]">No loads match your search</p>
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
                  <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 px-4 whitespace-nowrap">Load ID</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Corridor</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Cargo</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Weight</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Budget (PKR)</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {recentLoads.map((load) => (
                    <tr
                      key={load.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                        {load.id}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#0B192C]">
                          {load.pickupCity} → {load.deliveryCity}
                        </span>
                        <span className="block text-xs text-[#64748B]">{load.pickupDate}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#475569] max-w-[170px] truncate">
                        {load.cargoCategory}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-[#0F1E33] whitespace-nowrap tabular-nums">
                        {load.cargoWeight} T
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                        {Number(load.budgetPkr).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <ShipmentStatus status={load.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {load.status === 'Open for Bids' ? (
                          <Link
                            to="/dashboard/shipper/bids"
                            className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
                          >
                            Bids ({load.bidsCount})
                          </Link>
                        ) : (
                          <Link
                            to={`/dashboard/shipper/shipments/${load.id}`}
                            className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors"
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
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Recent Shipment Activity
            </h2>
            <p className="text-xs text-[#64748B]">Latest bids &amp; corridor updates</p>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {activities.slice(0, 5).map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <p className="text-sm font-semibold text-[#0B192C] leading-snug">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{item.detail}</p>
                <p className="mt-1.5 font-mono text-[11px] text-[#64748B]">{item.time}</p>
              </div>
            ))}
          </div>

          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between">
            <Link
              to="/dashboard/shipper/active"
              className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors inline-flex items-center gap-1"
            >
              <span>Active Shipments</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/dashboard/shipper/bids"
              className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
            >
              Review Bids ({pendingBids})
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
