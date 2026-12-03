import {useState} from 'react';
import {Link, useOutletContext} from 'react-router-dom';
import {CheckCircle2, Search} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function CarrierCompletedPage() {
  const {completedDeliveries} = useOutletContext();
  const [query, setQuery] = useState('');

  const filtered = completedDeliveries.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.id.toLowerCase().includes(q) ||
      item.route.toLowerCase().includes(q) ||
      item.shipperName.toLowerCase().includes(q) ||
      item.vehiclePlate.toLowerCase().includes(q)
    );
  });

  const totalRevenue = filtered.reduce(
    (sum, item) => sum + Number(item.agreedPricePkr || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Completed Deliveries
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Delivered consignments and settled corridor freight revenue.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-[#64748B]">Total Completed Revenue</p>
          <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums">
            PKR {totalRevenue.toLocaleString()}
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#0B192C] tabular-nums">
            {filtered.length} Completed Trips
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
              placeholder="Search route, shipper, or plate..."
              aria-label="Search completed deliveries"
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 text-sm text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-base font-semibold text-[#0B192C]">
              No completed deliveries match your search
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              Clear the search query to view all settled corridor trips.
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
                  <th className="py-2.5 px-4 whitespace-nowrap">Booking</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Shipper</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Vehicle</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Delivered</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Freight (PKR)</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {item.id}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-[#0B192C]">{item.route}</span>
                      <span className="block text-xs text-[#64748B]">{item.cargoSummary}</span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {item.shipperName}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#475569] whitespace-nowrap">
                      {item.vehiclePlate}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.deliveredAt}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      {Number(item.agreedPricePkr).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/dashboard/carrier/shipments/${item.loadId}`}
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
