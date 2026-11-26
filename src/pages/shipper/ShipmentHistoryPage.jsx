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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Shipment History
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Completed deliveries and archived freight settlements.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-[#8A99AD]">Completed Freight Total</p>
          <p className="font-mono text-lg font-bold text-[#F4B942] tabular-nums">
            PKR {totalSpent.toLocaleString()}
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-semibold text-[#F5F7FA] tabular-nums">
            {completedLoads.length} Delivered Consignments
          </p>
          <div className="relative">
            <Search
              className="h-4 w-4 text-[#8A99AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history by city or carrier..."
              aria-label="Filter shipment history"
              className="h-10 w-full sm:w-64 rounded-lg border border-[#2D3B4D] bg-[#101722] pl-9 pr-3 text-sm text-[#F5F7FA] placeholder:text-[#8A99AD] focus:border-[#F4B942] focus:outline-none"
            />
          </div>
        </div>

        {completedLoads.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-[#F5F7FA]">
              No completed shipments match your search
            </p>
            <p className="mt-1 text-sm text-[#8A99AD]">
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
                <tr className="border-b border-[#2D3B4D] bg-[#172231] text-xs font-semibold text-[#AAB6C5]">
                  <th className="py-3 px-4 whitespace-nowrap">Load ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Carrier</th>
                  <th className="py-3 px-4 whitespace-nowrap">Delivered At</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Settlement (PKR)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2D3B4D] text-sm">
                {completedLoads.map((load) => (
                  <tr key={load.id} className="hover:bg-[#172231]/65 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#F4B942] whitespace-nowrap tabular-nums">
                      {load.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-[#F5F7FA]">
                      {load.pickupCity} → {load.deliveryCity}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#AAB6C5] whitespace-nowrap">
                      {load.carrierName || 'Verified Fleet Partner'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#8A99AD] whitespace-nowrap tabular-nums">
                      {load.deliveredAt || load.pickupDate}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#F5F7FA] whitespace-nowrap tabular-nums">
                      {Number(load.budgetPkr).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={load.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/dashboard/shipper/shipments/${load.id}`}
                        className="text-xs font-semibold text-[#F4B942] hover:text-[#F7C968]"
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
