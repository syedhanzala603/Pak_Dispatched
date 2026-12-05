import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  tCargoCategory,
  tCity,
  tComplaintCategory,
  tRole,
  tRoute,
  tStatus,
  tTruckType,
} from '../../i18n/domainLabels.js';
import {
  Card,
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
  ShipmentStatus,
  VerificationBadge,
} from '../ui/index.js';

function EmptyRecordsState({ title, detail }) {
  return (
    <div className="p-10 text-center space-y-1.5">
      <p className="text-sm font-semibold text-[#0B192C]">{title}</p>
      <p className="text-xs text-[#64748B]">{detail}</p>
    </div>
  );
}

export function AdminRecordsExplorer({ activeSection, overview, loading }) {
  const { language, pick } = useLanguage();
  const [query, setQuery] = useState('');
  const [fleetView, setFleetView] = useState('vehicles');

  const q = query.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    if (!q) return list;
    return list.filter(
      (u) =>
        u.code.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.companyName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.ntnNumber.toLowerCase().includes(q)
    );
  }, [overview?.users, q]);

  const filteredLoads = useMemo(() => {
    const list = overview?.loads || [];
    if (!q) return list;
    return list.filter(
      (l) =>
        l.code.toLowerCase().includes(q) ||
        l.shipperName.toLowerCase().includes(q) ||
        l.corridor.toLowerCase().includes(q) ||
        l.cargoCategory.toLowerCase().includes(q) ||
        l.status.toLowerCase().includes(q)
    );
  }, [overview?.loads, q]);

  const filteredBids = useMemo(() => {
    const list = overview?.bids || [];
    if (!q) return list;
    return list.filter(
      (b) =>
        b.code.toLowerCase().includes(q) ||
        b.loadCode.toLowerCase().includes(q) ||
        b.carrierName.toLowerCase().includes(q) ||
        b.route.toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
    );
  }, [overview?.bids, q]);

  const filteredShipments = useMemo(() => {
    const list = overview?.shipments || [];
    if (!q) return list;
    return list.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.loadCode.toLowerCase().includes(q) ||
        s.carrierCompanyName.toLowerCase().includes(q) ||
        s.driverName.toLowerCase().includes(q) ||
        s.vehiclePlate.toLowerCase().includes(q) ||
        s.route.toLowerCase().includes(q)
    );
  }, [overview?.shipments, q]);

  const filteredVehicles = useMemo(() => {
    const list = overview?.vehicles || [];
    if (!q) return list;
    return list.filter(
      (v) =>
        v.code.toLowerCase().includes(q) ||
        v.registration.toLowerCase().includes(q) ||
        v.carrierCompany.toLowerCase().includes(q) ||
        v.truckType.toLowerCase().includes(q) ||
        v.homeHub.toLowerCase().includes(q)
    );
  }, [overview?.vehicles, q]);

  const filteredDrivers = useMemo(() => {
    const list = overview?.drivers || [];
    if (!q) return list;
    return list.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.carrierCompany.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q)
    );
  }, [overview?.drivers, q]);

  const filteredComplaints = useMemo(() => {
    const list = overview?.complaints || [];
    if (!q) return list;
    return list.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.organizationName.toLowerCase().includes(q) ||
        c.submittedBy.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    );
  }, [overview?.complaints, q]);

  const filteredInquiries = useMemo(() => {
    const list = overview?.contactInquiries || [];
    if (!q) return list;
    return list.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.message.toLowerCase().includes(q)
    );
  }, [overview?.contactInquiries, q]);

  const SECTION_META = {
    users: {
      title: pick('Registered Accounts', 'رجسٹرڈ اکاؤنٹس'),
      subtitle: pick(
        'All shipper, carrier, and administrator accounts registered on the platform',
        'پلیٹ فارم پر موجود تمام شپر، کیریئر اور ایڈمن اکاؤنٹس'
      ),
      count: filteredUsers.length,
    },
    loads: {
      title: pick('Freight Loads', 'فریٹ لوڈز'),
      subtitle: pick(
        'Posted shipments, budgets, assigned carriers, and delivery status',
        'پوسٹ کردہ لوڈز، بجٹ، تفویض شدہ کیریئرز اور ڈیلیوری اسٹیٹس'
      ),
      count: filteredLoads.length,
    },
    bids: {
      title: pick('Carrier Bids', 'کیریئر بولیاں'),
      subtitle: pick(
        'Submitted PKR freight quotes across open and booked loads',
        'کھلے اور بک شدہ لوڈز پر دی گئی PKR فریٹ بولیاں'
      ),
      count: filteredBids.length,
    },
    shipments: {
      title: pick('Active & Completed Shipments', 'فعال اور مکمل شپمنٹس'),
      subtitle: pick(
        'Live corridor checkpoints, assigned drivers, plates, and booking amounts',
        'لائیو چیک پوائنٹس، تفویض شدہ ڈرائیورز، گاڑی نمبرز اور بکنگ رقوم'
      ),
      count: filteredShipments.length,
    },
    fleet: {
      title:
        fleetView === 'vehicles'
          ? pick('Registered Fleet Vehicles', 'رجسٹرڈ فلیٹ گاڑیاں')
          : pick('Registered Drivers', 'رجسٹرڈ ڈرائیورز'),
      subtitle: pick(
        'Carrier trucks and HTV-licensed drivers registered on the platform',
        'پلیٹ فارم پر رجسٹرڈ کیریئر ٹرک اور HTV لائسنس یافتہ ڈرائیورز'
      ),
      count: fleetView === 'vehicles' ? filteredVehicles.length : filteredDrivers.length,
    },
    complaints: {
      title: pick('Support & Dispute Tickets', 'سپورٹ اور تنازعہ ٹکٹس'),
      subtitle: pick(
        'Shipper and carrier complaints, priority levels, and resolution state',
        'شپر اور کیریئر شکایات، ترجیح اور حل کی صورتحال'
      ),
      count: filteredComplaints.length,
    },
    inquiries: {
      title: pick('Public Contact Inquiries', 'عوامی رابطہ پیغامات'),
      subtitle: pick(
        'Enterprise and support messages submitted from the Contact page',
        'رابطہ صفحہ سے بھیجے گئے کاروباری اور سپورٹ پیغامات'
      ),
      count: filteredInquiries.length,
    },
  };

  const meta = SECTION_META[activeSection] || SECTION_META.users;

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Toolbar Header */}
      <div className="px-5 py-4 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              {meta.title}
            </h2>
            <span className="font-mono text-xs font-bold text-[#B47B14] tabular-nums">
              <span className="ltr-isolate">{meta.count}</span> {pick('records', 'ریکارڈز')}
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {activeSection === 'fleet' ? (
            <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-lg border border-[#D8E0E8]">
              <button
                type="button"
                onClick={() => setFleetView('vehicles')}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                  fleetView === 'vehicles'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                {pick('Vehicles', 'گاڑیاں')}{' '}
                <span className="ltr-isolate">({overview?.vehicles?.length || 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setFleetView('drivers')}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                  fleetView === 'drivers'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                {pick('Drivers', 'ڈرائیورز')}{' '}
                <span className="ltr-isolate">({overview?.drivers?.length || 0})</span>
              </button>
            </div>
          ) : null}

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pick('Filter records...', 'ریکارڈز فلٹر کریں...')}
              aria-label={pick('Filter database records', 'ڈیٹا بیس ریکارڈز فلٹر کریں')}
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </div>
        </div>
      </div>

      {loading && !overview ? (
        <div className="p-10 text-center text-xs text-[#64748B]">
          {pick('Loading table records...', 'ریکارڈز لوڈ ہو رہے ہیں...')}
        </div>
      ) : activeSection === 'users' ? (
        filteredUsers.length === 0 ? (
          <EmptyRecordsState
            title={pick('No user accounts found', 'کوئی صارف اکاؤنٹ نہیں ملا')}
            detail={pick(
              'New Shippers and Carriers appear here immediately after signing up.',
              'نئے شپرز اور کیریئرز سائن اپ کرنے کے فوراً بعد یہاں ظاہر ہوتے ہیں۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('ID', 'آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Email', 'ای میل')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Role', 'کردار')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Company', 'کمپنی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('City', 'شہر')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Auth', 'لاگ ان ذریعہ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Verification', 'تصدیق')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Created', 'تاریخِ شمولیت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{u.code}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] whitespace-nowrap">
                      <span className="ltr-isolate">{u.email}</span>
                    </td>
                    <td className="py-2.5 px-4 capitalize font-semibold text-[#0F1E33] whitespace-nowrap">
                      {tRole(u.role, language)}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[200px] truncate">
                      {u.companyName}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                      {tCity(u.city, language)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap">
                      {u.authProvider}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {u.isAdmin ? (
                        <span className="font-semibold text-[#0B192C]">
                          {pick('Platform Admin', 'پلیٹ فارم ایڈمن')}
                        </span>
                      ) : (
                        <VerificationBadge status={u.verificationStatus} compact variant="inline" />
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{u.createdAt || '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'loads' ? (
        filteredLoads.length === 0 ? (
          <EmptyRecordsState
            title={pick('No freight loads found', 'کوئی فریٹ لوڈ نہیں ملا')}
            detail={pick(
              'Loads posted by shippers will appear in this table.',
              'شپرز کی جانب سے پوسٹ کیے گئے لوڈز اس جدول میں ظاہر ہوں گے۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load ID', 'لوڈ آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Shipper', 'شپر')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Corridor', 'کوریڈور')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Cargo', 'کارگو')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Weight', 'وزن')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Budget (PKR)', 'بجٹ (PKR)')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier', 'کیریئر')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'حیثیت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredLoads.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{l.code}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] max-w-[190px] truncate">
                      {l.shipperName}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {tRoute(l.corridor, language)}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[160px] truncate">
                      {tCargoCategory(l.cargoCategory, language)}
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono text-[#0F1E33] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{l.cargoWeight} T</span>
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{Number(l.budgetPkr).toLocaleString()}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[170px] truncate">
                      {l.assignedCarrier}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'bids' ? (
        filteredBids.length === 0 ? (
          <EmptyRecordsState
            title={pick('No carrier bids found', 'کیریئر کی کوئی بولی نہیں ملی')}
            detail={pick(
              'Bids submitted by carriers on open loads will appear here.',
              'کھلے لوڈز پر کیریئرز کی جانب سے جمع کرائی گئی بولیاں یہاں ظاہر ہوں گی۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Bid ID', 'بولی آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load', 'لوڈ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Route', 'روٹ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier', 'کیریئر')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Offered (PKR)', 'پیشکش (PKR)')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Transit', 'سفر کا وقت')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'حیثیت')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Submitted', 'جمع تاریخ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredBids.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{b.code}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{b.loadCode}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] whitespace-nowrap">
                      {tRoute(b.route, language)}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[180px] truncate">
                      {b.carrierName}
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{Number(b.bidAmountPkr).toLocaleString()}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                      {b.transitEstimate}
                    </td>
                    <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                      <span
                        className={
                          b.status === 'Accepted'
                            ? 'text-[#0F766E]'
                            : b.status === 'Declined'
                            ? 'text-[#B91C1C]'
                            : 'text-[#B45309]'
                        }
                      >
                        {tStatus(b.status, language)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{b.createdAt || '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'shipments' ? (
        filteredShipments.length === 0 ? (
          <EmptyRecordsState
            title={pick('No shipments found', 'کوئی شپمنٹ نہیں ملی')}
            detail={pick(
              'Confirmed dispatches and delivered consignments appear here.',
              'تصدیق شدہ ڈسپیچ اور مکمل شدہ شپمنٹس یہاں ظاہر ہوتی ہیں۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Shipment ID', 'شپمنٹ آئی ڈی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Load', 'لوڈ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Corridor', 'کوریڈور')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier & Plate', 'کیریئر اور گاڑی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Checkpoint', 'چیک پوائنٹ')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Progress', 'پیش رفت')}</th>
                  <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Booking (PKR)', 'بکنگ (PKR)')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'حیثیت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{s.code}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{s.loadCode}</span>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {tRoute(s.route, language)}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[200px] truncate">
                      {s.carrierCompanyName} · <span className="ltr-isolate font-mono">{s.vehiclePlate}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[200px] truncate">
                      {s.currentCheckpoint}
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{s.progressPercent}%</span>
                    </td>
                    <td className="py-2.5 px-4 text-end font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{Number(s.bookingAmountPkr).toLocaleString()}</span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'fleet' ? (
        fleetView === 'vehicles' ? (
          filteredVehicles.length === 0 ? (
            <EmptyRecordsState
              title={pick('No vehicles registered', 'کوئی گاڑی رجسٹرڈ نہیں')}
              detail={pick(
                'Carrier fleet vehicles appear here once added in the Carrier Portal.',
                'کیریئر پورٹل میں گاڑیاں شامل کرنے کے بعد یہاں ظاہر ہوں گی۔'
              )}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Code', 'کوڈ')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Registration', 'رجسٹریشن')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier Company', 'کیریئر کمپنی')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Route Permit & Expiry', 'روٹ پرمٹ اور میعاد')}</th>
                    <th className="py-2.5 px-4 text-end whitespace-nowrap">{pick('Capacity', 'گنجائش')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('Docs', 'دستاویزات')}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">{pick('KYC Status', 'KYC حیثیت')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs">
                  {filteredVehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                        <span className="ltr-isolate">{v.code}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-[#0B192C] whitespace-nowrap">
                        <span className="ltr-isolate">{v.registration}</span>
                        <span className="block font-sans font-normal text-[11px] text-[#64748B]">
                          {tTruckType(v.truckType, language)}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#0F1E33] max-w-[190px] truncate">
                        {v.carrierCompany}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                        <span className="ltr-isolate">{v.routePermitNumber || '—'}</span>
                        <span className="block text-[11px] text-[#64748B]">
                          {pick('Exp:', 'میعاد:')} <span className="ltr-isolate">{v.fitnessExpiry || '—'}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-end font-mono text-[#0F1E33] whitespace-nowrap tabular-nums">
                        <span className="ltr-isolate">{v.capacityTons} T</span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={v.hasDocs ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'}>
                          {v.hasDocs ? pick('Uploaded', 'اپلوڈ شدہ') : pick('Missing', 'موجود نہیں')}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <VerificationBadge status={v.kycStatus || 'Unverified'} compact variant="inline" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredDrivers.length === 0 ? (
          <EmptyRecordsState
            title={pick('No drivers registered', 'کوئی ڈرائیور رجسٹرڈ نہیں')}
            detail={pick(
              'Carrier drivers appear here once added in the Carrier Portal.',
              'کیریئر پورٹل میں ڈرائیورز شامل کرنے کے بعد یہاں ظاہر ہوں گے۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Code', 'کوڈ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Driver Name', 'ڈرائیور کا نام')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Carrier Company', 'کیریئر کمپنی')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('CNIC & Phone', 'شناختی کارڈ اور فون')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('HTV License', 'HTV لائسنس')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Docs', 'دستاویزات')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('KYC Status', 'KYC حیثیت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredDrivers.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{d.code}</span>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {d.name}
                      <span className="block text-[11px] font-normal text-[#64748B]">
                        {tCity(d.city, language)} · <span className="ltr-isolate">{d.assignedVehicle}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[180px] truncate">
                      {d.carrierCompany}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{d.cnicNumber || '—'}</span>
                      <span className="block text-[11px] text-[#64748B] ltr-isolate">{d.phone}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{d.licenseNumber || '—'}</span>
                      <span className="block text-[11px] text-[#64748B]">
                        {pick('Exp:', 'میعاد:')} <span className="ltr-isolate">{d.licenseExpiry || '—'}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={d.hasDocs ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'}>
                        {d.hasDocs ? pick('Uploaded', 'اپلوڈ شدہ') : pick('Missing', 'موجود نہیں')}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <VerificationBadge status={d.kycStatus || 'Unverified'} compact variant="inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'complaints' ? (
        filteredComplaints.length === 0 ? (
          <EmptyRecordsState
            title={pick('No complaints logged', 'کوئی شکایت درج نہیں')}
            detail={pick(
              'Support tickets and shipment disputes submitted by users will appear here.',
              'صارفین کی جانب سے درج کردہ سپورٹ ٹکٹس اور شپمنٹ تنازعات یہاں ظاہر ہوں گے۔'
            )}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Ticket', 'ٹکٹ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Organization', 'ادارہ')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Category', 'قسم')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Subject', 'عنوان')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Priority', 'ترجیح')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Status', 'حیثیت')}</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">{pick('Submitted', 'جمع تاریخ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredComplaints.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{c.code}</span>
                    </td>
                    <td className="py-2.5 px-4 text-[#0B192C] max-w-[190px] truncate">
                      <span className="font-semibold">{c.organizationName}</span>
                      <span className="block text-[11px] text-[#64748B]">
                        {tRole(c.accountType, language)} · {c.submittedBy}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                      {tComplaintCategory(c.category, language)}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[260px] truncate">
                      {c.subject}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ComplaintPriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ComplaintStatusBadge status={c.status} />
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      <span className="ltr-isolate">{c.submittedAt}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredInquiries.length === 0 ? (
        <EmptyRecordsState
          title={pick('No contact inquiries yet', 'ابھی تک کوئی رابطہ پیغام نہیں')}
          detail={pick(
            'Messages sent via the public Contact page will appear here.',
            'رابطہ صفحہ سے بھیجے گئے پیغامات یہاں ظاہر ہوں گے۔'
          )}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('ID', 'آئی ڈی')}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('Sender', 'بھیجنے والا')}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('Email & Phone', 'ای میل اور فون')}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('City', 'شہر')}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('Message', 'پیغام')}</th>
                <th className="py-2.5 px-4 whitespace-nowrap">{pick('Received', 'موصول تاریخ')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {filteredInquiries.map((inq) => (
                <tr key={inq.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                    <span className="ltr-isolate">INQ-{String(inq.id).padStart(4, '0')}</span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                    {inq.name}
                  </td>
                  <td className="py-2.5 px-4 text-[#0F1E33] whitespace-nowrap">
                    <span className="ltr-isolate inline-block">{inq.email}</span>
                    <span className="block font-mono text-[11px] text-[#64748B] tabular-nums ltr-isolate">
                      {inq.phone}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                    {tCity(inq.city, language)}
                  </td>
                  <td className="py-2.5 px-4 text-[#475569] max-w-[340px]">
                    <p className="line-clamp-2">{inq.message}</p>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                    <span className="ltr-isolate">{inq.createdAt || '—'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
