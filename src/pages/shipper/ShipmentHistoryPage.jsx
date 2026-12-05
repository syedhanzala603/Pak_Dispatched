import {useState} from 'react';
import {Link, useOutletContext} from 'react-router-dom';
import {Search} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCity} from '../../i18n/domainLabels.js';

export function ShipmentHistoryPage() {
  const {language, pick} = useLanguage();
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
            {pick('Shipment History', 'شپمنٹس کی ہسٹری')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              'Completed deliveries and archived freight settlements.',
              'مکمل شدہ ڈیلیوریز اور محفوظ شدہ ادائیگیوں کا ریکارڈ۔'
            )}
          </p>
        </div>

        <div className="text-start sm:text-end">
          <p className="text-xs font-medium text-[#64748B]">
            {pick('Completed Freight Total', 'مکمل مال برداری کی کل رقم')}
          </p>
          <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
            PKR {totalSpent.toLocaleString()}
          </p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#0B192C] tabular-nums">
            <span className="ltr-isolate">{completedLoads.length}</span>{' '}
            {pick('Delivered Consignments', 'ڈیلیور شدہ شپمنٹس')}
          </p>
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pick('Filter history by city or carrier...', 'شہر یا کیریئر کے نام سے تلاش کریں...')}
              aria-label={pick('Filter shipment history', 'شپمنٹ ہسٹری فلٹر کریں')}
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-sm text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
            />
          </div>
        </div>

        {completedLoads.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-base font-semibold text-[#0B192C]">
              {pick('No completed shipments match your search', 'تلاش کے مطابق کوئی مکمل شپمنٹ نہیں ملی')}
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              {pick('Clear your search filter to view archived deliveries.', 'محفوظ شدہ ڈیلیوریز دیکھنے کے لیے تلاش کا فلٹر صاف کریں۔')}
            </p>
            {query ? (
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
                  {pick('Clear Search', 'تلاش صاف کریں')}
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load ID', 'لوڈ آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Corridor', 'روٹ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier', 'کیریئر')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Delivered At', 'ڈیلیوری کی تاریخ')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Settlement (PKR)', 'ادائیگی (PKR)')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'اسٹیٹس')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Record', 'ریکارڈ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {completedLoads.map((load) => (
                  <tr key={load.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{load.id}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap font-semibold text-[#0B192C]">
                      {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                      {tCity(load.deliveryCity, language)}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {load.carrierName || pick('Assigned Fleet Partner', 'تفویض شدہ فلیٹ پارٹنر')}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#64748B] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{load.deliveredAt || load.pickupDate}</span>
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono text-xs font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{Number(load.budgetPkr).toLocaleString()}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={load.status} />
                    </td>
                    <td className="py-2.5 px-4 text-end whitespace-nowrap">
                      <Link
                        to={`/dashboard/shipper/shipments/${load.id}`}
                        className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
                      >
                        {pick('View POD', 'ڈیلیوری ریکارڈ دیکھیں')}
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
