import {useState} from 'react';
import {Link, useOutletContext} from 'react-router-dom';
import {Search} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';

export function ShipmentHistoryPage() {
  const {loads} = useOutletContext();
  const [query, setQuery] = useState('');

  const completedLoads = loads
    .filter((load) => load.status === 'Delivered')
    .filter((load) => {
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        load.id.toLowerCase().includes(q) ||
        load.pickupCity.toLowerCase().includes(q) ||
        load.deliveryCity.toLowerCase().includes(q) ||
        (load.carrierName || '').toLowerCase().includes(q)
      );
    });

  const totalSpent = completedLoads.reduce(
    (sum, item) => sum + Number(item.budgetPkr || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Shipment History
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Completed deliveries and archived freight settlements.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-[#64748B]">Completed Freight Total</p>
          <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums">
            PKR {totalSpent.toLocaleString()}
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#0B192C] tabular-nums">
            {completedLoads.length} Delivered Consignments
          </p>
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history by city or carrier..."
              aria-label="Filter shipment history"
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 text-sm text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
            />
          </div>
        </div>

        {completedLoads.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-base font-semibold text-[#0B192C]">
              No completed shipments match your search
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              Clear your search filter to view archived deliveries.
            </p>
            {query ? (
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
                  Clear Search
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Load ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Carrier</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Delivered At</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Settlement (PKR)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {completedLoads.map((load) => (
                  <tr key={load.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {load.id}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap font-semibold text-[#0B192C]">
                      {load.pickupCity} → {load.deliveryCity}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {load.carrierName || 'Assigned Fleet Partner'}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#64748B] whitespace-nowrap tabular-nums">
                      {load.deliveredAt || load.pickupDate}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      {Number(load.budgetPkr).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={load.status} />
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/dashboard/shipper/shipments/${load.id}`}
                        className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
                      >
                        View POD
                      </Link>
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
