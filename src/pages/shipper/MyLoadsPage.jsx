import {useEffect, useState} from 'react';
import {Link, useNavigate, useOutletContext, useSearchParams} from 'react-router-dom';
import {PackagePlus, Search, Trash2} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';

const STATUS_TABS = ['All', 'Open for Bids', 'In Transit', 'Delivered'];

export function MyLoadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {loads, removeLoad} = useOutletContext();
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
  }, [searchParams]);

  const filteredLoads = loads.filter((load) => {
    const matchesStatus = statusFilter === 'All' || load.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      load.id.toLowerCase().includes(q) ||
      load.pickupCity.toLowerCase().includes(q) ||
      load.deliveryCity.toLowerCase().includes(q) ||
      load.cargoCategory.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            My Loads
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Manage open load postings, active dispatches, and carrier assignments.
          </p>
        </div>

        <Button
          variant="accent"
          leftIcon={PackagePlus}
          onClick={() => navigate('/dashboard/shipper/post-load')}
        >
          Post New Load
        </Button>
      </div>

      <Card padding="none" className="overflow-hidden">
        {/* Filter & Search Bar */}
        <div className="p-4 sm:p-5 border-b border-[#2D3B4D] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filter loads by status"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#172231] border border-[#2D3B4D] rounded-lg self-start"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={[
                  'min-h-[36px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  statusFilter === tab
                    ? 'bg-[#25364A] text-[#F4B942] border border-[#364960]'
                    : 'text-[#AAB6C5] hover:text-[#F5F7FA]',
                ].join(' ')}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="h-4 w-4 text-[#8A99AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, cargo, or ID..."
              aria-label="Search loads"
              className="h-10 w-full lg:w-64 rounded-lg border border-[#2D3B4D] bg-[#101722] pl-9 pr-3 text-sm text-[#F5F7FA] placeholder:text-[#8A99AD] focus:border-[#F4B942] focus:outline-none"
            />
          </div>
        </div>

        {filteredLoads.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-[#F5F7FA]">
              No matching loads found
            </p>
            <p className="mt-1 text-sm text-[#8A99AD]">
              Try adjusting your filter or post a new freight load.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('All');
                  setQuery('');
                }}
              >
                Reset Filters
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => navigate('/dashboard/shipper/post-load')}
              >
                Post a Load
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#2D3B4D] bg-[#172231] text-xs font-semibold text-[#AAB6C5]">
                  <th className="py-3 px-4 whitespace-nowrap">Load ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Route</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cargo &amp; Truck</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Weight</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Budget (PKR)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2D3B4D] text-sm">
                {filteredLoads.map((load) => (
                  <tr key={load.id} className="hover:bg-[#172231]/65 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#F4B942] whitespace-nowrap tabular-nums">
                      {load.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-[#F5F7FA]">
                        {load.pickupCity} → {load.deliveryCity}
                      </span>
                      <span className="block text-xs text-[#8A99AD]">
                        Pickup: {load.pickupDate}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-medium text-[#F5F7FA] block">
                        {load.cargoCategory}
                      </span>
                      <span className="text-xs text-[#8A99AD] block max-w-[220px] truncate">
                        {load.truckType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#F5F7FA] whitespace-nowrap tabular-nums">
                      {load.cargoWeight} Tons
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#F5F7FA] whitespace-nowrap tabular-nums">
                      {Number(load.budgetPkr).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={load.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {load.status === 'Open for Bids' ? (
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to="/dashboard/shipper/bids"
                            className="text-xs font-semibold text-[#F4B942] hover:text-[#F7C968]"
                          >
                            Bids ({load.bidsCount})
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeLoad(load.id)}
                            aria-label={`Delete load ${load.id}`}
                            className="min-h-[34px] min-w-[34px] rounded-md inline-flex items-center justify-center text-[#8A99AD] hover:text-[#FCA5A5] hover:bg-[#31181D] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : load.status === 'In Transit' ? (
                        <Link
                          to={`/dashboard/shipper/shipments/${load.id}`}
                          className="text-xs font-semibold text-[#F4B942] hover:text-[#F7C968]"
                        >
                          Track
                        </Link>
                      ) : (
                        <span className="text-xs text-[#8A99AD]">{load.carrierName || 'Completed'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
