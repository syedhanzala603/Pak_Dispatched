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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Completed Deliveries
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Delivered consignments and settled corridor freight revenue.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-[#8A99AD]">Total Completed Revenue</p>
          <p className="font-mono text-lg font-bold text-[#F4B942] tabular-nums">
            PKR {totalRevenue.toLocaleString()}
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm font-semibold text-[#F5F7FA] tabular-nums">
            {filtered.length} Completed Trips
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
              placeholder="Search route, shipper, or plate..."
              aria-label="Search completed deliveries"
              className="h-10 w-full sm:w-64 rounded-lg border border-[#2D3B4D] bg-[#101722] pl-9 pr-3 text-sm text-[#F5F7FA] placeholder:text-[#8A99AD] focus:border-[#F4B942] focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-[#F5F7FA]">
              No completed deliveries match your search
            </p>
            <p className="mt-1 text-sm text-[#8A99AD]">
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
                <tr className="border-b border-[#2D3B4D] bg-[#172231] text-xs font-semibold text-[#AAB6C5]">
                  <th className="py-3 px-4 whitespace-nowrap">Booking</th>
                  <th className="py-3 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Shipper</th>
                  <th className="py-3 px-4 whitespace-nowrap">Vehicle</th>
                  <th className="py-3 px-4 whitespace-nowrap">Delivered</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Freight (PKR)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2D3B4D] text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#172231]/65 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#F4B942] whitespace-nowrap tabular-nums">
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-[#F5F7FA]">{item.route}</span>
                      <span className="block text-xs text-[#8A99AD]">{item.cargoSummary}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#AAB6C5] whitespace-nowrap">
                      {item.shipperName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#AAB6C5] whitespace-nowrap">
                      {item.vehiclePlate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EEAD4]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.deliveredAt}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#F5F7FA] whitespace-nowrap tabular-nums">
                      {Number(item.agreedPricePkr).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Link
                        to={`/dashboard/carrier/shipments/${item.loadId}`}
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
