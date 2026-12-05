import {useEffect, useState} from 'react';
import {Link, useNavigate, useOutletContext, useSearchParams} from 'react-router-dom';
import {PackagePlus, Search, Trash2} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCargoCategory, tCity, tStatus, tTruckType} from '../../i18n/domainLabels.js';

const STATUS_TABS = ['All', 'Open for Bids', 'In Transit', 'Delivered'];

export function MyLoadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {language, pick} = useLanguage();
  const {loads, removeLoad} = useOutletContext();
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
  }, [searchParams]);

  async function handleDelete(loadId) {
    setDeletingId(loadId);
    try {
      await removeLoad(loadId);
    } finally {
      setDeletingId('');
    }
  }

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
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('My Loads', 'میرے لوڈز')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              'Manage open load postings, active dispatches, and carrier assignments.',
              'اپنے کھلے لوڈز، فعال شپمنٹس اور کیریئر کی تفویض کا انتظام کریں۔'
            )}
          </p>
        </div>

        <Button
          variant="accent"
          leftIcon={PackagePlus}
          onClick={() => navigate('/dashboard/shipper/post-load')}
        >
          {pick('Post New Load', 'نیا لوڈ پوسٹ کریں')}
        </Button>
      </div>

      <Card padding="none" className="overflow-hidden">
        {/* Filter & Search Bar */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="group"
            aria-label={pick('Filter loads by status', 'اسٹیٹس کے مطابق لوڈز فلٹر کریں')}
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F6F8] border border-[#D8E0E8] rounded-lg self-start"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={[
                  'min-h-[34px] px-3 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  statusFilter === tab
                    ? 'bg-[#0B192C] text-[#E0A82E] border border-[#0B192C] shadow-[0_1px_2px_rgba(11,25,44,0.12)]'
                    : 'text-[#475569] hover:text-[#0B192C]',
                ].join(' ')}
              >
                {tab === 'All' ? pick('All', 'تمام') : tStatus(tab, language)}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pick('Search city, cargo, or ID...', 'شہر، کارگو یا آئی ڈی تلاش کریں...')}
              aria-label={pick('Search loads', 'لوڈز تلاش کریں')}
              className="h-9 w-full lg:w-64 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-sm text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
            />
          </div>
        </div>

        {filteredLoads.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-base font-semibold text-[#0B192C]">
              {pick('No matching loads found', 'کوئی مماثل لوڈ نہیں ملا')}
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              {pick('Try adjusting your filter or post a new freight load.', 'فلٹر تبدیل کریں یا نیا کارگو لوڈ پوسٹ کریں۔')}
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
                {pick('Reset Filters', 'فلٹرز صاف کریں')}
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => navigate('/dashboard/shipper/post-load')}
              >
                {pick('Post a Load', 'لوڈ پوسٹ کریں')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load ID', 'لوڈ آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Route', 'روٹ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Cargo & Truck', 'کارگو اور ٹرک')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Weight', 'وزن')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Budget (PKR)', 'بجٹ (PKR)')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'اسٹیٹس')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Actions', 'عمل')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredLoads.map((load) => (
                  <tr key={load.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{load.id}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-[#0B192C]">
                        {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                        {tCity(load.deliveryCity, language)}
                      </span>
                      <span className="block text-xs text-[#64748B]">
                        {pick('Pickup:', 'پک اپ:')}{' '}
                        <span className="ltr-isolate">{load.pickupDate}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="text-xs font-semibold text-[#0F1E33] block">
                        {tCargoCategory(load.cargoCategory, language)}
                      </span>
                      <span className="text-xs text-[#64748B] block max-w-[220px] truncate">
                        {tTruckType(load.truckType, language)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono text-xs text-[#0F1E33] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">
                        {load.cargoWeight} {pick('Tons', 'ٹن')}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono text-xs font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{Number(load.budgetPkr).toLocaleString()}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={load.status} />
                    </td>
                    <td className="py-2.5 px-4 text-end whitespace-nowrap">
                      {load.status === 'Open for Bids' ? (
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to="/dashboard/shipper/bids"
                            className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
                          >
                            {pick(`Bids (${load.bidsCount})`, `بولیاں (${load.bidsCount})`)}
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === load.id}
                            onClick={() => handleDelete(load.id)}
                            aria-label={pick(`Delete load ${load.id}`, `لوڈ ${load.id} حذف کریں`)}
                            className="min-h-[32px] min-w-[32px] rounded-lg inline-flex items-center justify-center text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : load.status === 'In Transit' ? (
                        <Link
                          to={`/dashboard/shipper/shipments/${load.id}`}
                          className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors"
                        >
                          {pick('Track', 'ٹریک کریں')}
                        </Link>
                      ) : (
                        <span className="text-xs text-[#64748B]">
                          {load.carrierName || pick('Completed', 'مکمل')}
                        </span>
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
