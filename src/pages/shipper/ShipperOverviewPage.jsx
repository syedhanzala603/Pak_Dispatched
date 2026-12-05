import {useState} from 'react';
import {Link, useNavigate, useOutletContext} from 'react-router-dom';
import {ArrowRight, PackagePlus, Search} from 'lucide-react';
import {Button, Card, ShipmentStatus, VerificationBadge} from '../../components/ui/index.js';
import {useAuth} from '../../context/AuthContext.jsx';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCargoCategory, tCity} from '../../i18n/domainLabels.js';

export function ShipperOverviewPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
  const {language, pick} = useLanguage();
  const {profile, loads, bids, activities} = useOutletContext();
  const [searchQuery, setSearchQuery] = useState('');

  const totalLoads = loads.length;
  const activeShipments = loads.filter((l) => l.status === 'In Transit').length;
  const completedShipments = loads.filter((l) => l.status === 'Delivered').length;
  const pendingBids = bids.filter((b) => b.status === 'Pending').length;

  const summaryItems = [
    {
      label: pick('Total Loads', 'کل لوڈز'),
      value: totalLoads,
      detail: pick('Posted across corridors', 'مختلف کوریڈورز پر پوسٹ شدہ'),
    },
    {
      label: pick('Active Shipments', 'فعال شپمنٹس'),
      value: activeShipments,
      detail: pick('Currently in highway transit', 'اس وقت ہائی وے پر رواں دواں'),
    },
    {
      label: pick('Completed Shipments', 'مکمل شپمنٹس'),
      value: completedShipments,
      detail: pick('Delivered with signed bilty', 'دستخط شدہ بلٹی کے ساتھ ڈیلیور'),
    },
    {
      label: pick('Pending Bids', 'زیر التواء بولیاں'),
      value: pendingBids,
      detail: pick('Awaiting carrier selection', 'کیریئر کے انتخاب کی منتظر'),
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
    <div className="space-y-6">
      {/* Overview Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('Dispatch Overview', 'ڈسپیچ کا خلاصہ')}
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
                  ? pick('View Verification Status', 'تصدیق کی صورتحال دیکھیں')
                  : pick('Verify Company →', 'کمپنی کی تصدیق کروائیں ←')}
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
          {pick('Post New Load', 'نیا لوڈ پوسٹ کریں')}
        </Button>
      </div>

      {/* Compact 4-Column Operational Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D8E0E8] rounded-xl bg-white shadow-[0_1px_2px_rgba(11,25,44,0.03)] overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        {summaryItems.map((item) => (
          <div key={item.label} className="px-5 py-4 transition-colors hover:bg-[#FAFBFD]">
            <p className="text-xs font-semibold text-[#64748B]">{item.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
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
                {pick('Recent Loads', 'حالیہ لوڈز')}
              </h2>
              <p className="text-xs text-[#64748B]">
                {pick('Latest freight requests and highway dispatches', 'تازہ ترین مال برداری کی درخواستیں اور ہائی وے ڈسپیچز')}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search
                  className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={pick('Filter by city or ID...', 'شہر یا آئی ڈی سے تلاش کریں...')}
                  aria-label={pick('Filter recent loads', 'حالیہ لوڈز فلٹر کریں')}
                  className="h-9 w-full sm:w-52 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
                />
              </div>

              <Link
                to="/dashboard/shipper/my-loads"
                className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors whitespace-nowrap shrink-0"
              >
                {pick('View All', 'سب دیکھیں')}
              </Link>
            </div>
          </div>

          {recentLoads.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#0B192C]">
                {pick('No loads match your search', 'آپ کی تلاش کے مطابق کوئی لوڈ نہیں ملا')}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {pick('Clear the search filter or post a new freight load.', 'تلاش کا فلٹر صاف کریں یا نیا کارگو لوڈ پوسٹ کریں۔')}
              </p>
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                  {pick('Clear Filter', 'فلٹر صاف کریں')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load ID', 'لوڈ آئی ڈی')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Corridor', 'روٹ')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Cargo', 'کارگو')}</th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Weight', 'وزن')}</th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Budget (PKR)', 'بجٹ (PKR)')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'اسٹیٹس')}</th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Action', 'عمل')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {recentLoads.map((load) => (
                    <tr
                      key={load.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                        <span className="ltr-isolate">{load.id}</span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#0B192C]">
                          {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                          {tCity(load.deliveryCity, language)}
                        </span>
                        <span className="block text-xs text-[#64748B] ltr-isolate">{load.pickupDate}</span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#475569] max-w-[170px] truncate">
                        {tCargoCategory(load.cargoCategory, language)}
                      </td>
                      <td className="py-2.5 px-4 text-end font-mono text-xs text-[#0F1E33] whitespace-nowrap tabular-nums">
                        <span className="ltr-isolate">
                          {load.cargoWeight} {pick('T', 'ٹن')}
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
                          <Link
                            to="/dashboard/shipper/bids"
                            className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
                          >
                            {pick(`Bids (${load.bidsCount})`, `بولیاں (${load.bidsCount})`)}
                          </Link>
                        ) : (
                          <Link
                            to={`/dashboard/shipper/shipments/${load.id}`}
                            className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors"
                          >
                            {pick('Track', 'ٹریک کریں')}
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
              {pick('Recent Shipment Activity', 'شپمنٹ کی حالیہ سرگرمیاں')}
            </h2>
            <p className="text-xs text-[#64748B]">
              {pick('Latest bids & corridor updates', 'تازہ ترین بولیاں اور روٹ اپ ڈیٹس')}
            </p>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {activities.slice(0, 5).map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <p className="text-sm font-semibold text-[#0B192C] leading-snug">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">{item.detail}</p>
                <p className="mt-1.5 font-mono text-[11px] text-[#64748B] ltr-isolate inline-block">{item.time}</p>
              </div>
            ))}
          </div>

          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between">
            <Link
              to="/dashboard/shipper/active"
              className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors inline-flex items-center gap-1"
            >
              <span>{pick('Active Shipments', 'فعال شپمنٹس')}</span>
              <ArrowRight className="h-3.5 w-3.5 pd-rtl-flip" aria-hidden="true" />
            </Link>
            <Link
              to="/dashboard/shipper/bids"
              className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
            >
              {pick(`Review Bids (${pendingBids})`, `بولیوں کا جائزہ (${pendingBids})`)}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
