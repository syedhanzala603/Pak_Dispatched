import {Link, useNavigate, useOutletContext} from 'react-router-dom';
import {ArrowRight, Search} from 'lucide-react';
import {Button, Card, VerificationBadge} from '../../components/ui/index.js';
import {useAuth} from '../../context/AuthContext.jsx';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCargoCategory, tCity, tRoute, tTruckType} from '../../i18n/domainLabels.js';

export function CarrierOverviewPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
  const {language, pick} = useLanguage();
  const {
    profile,
    marketplaceLoads,
    myBids,
    activeBookings,
    completedDeliveries,
  } = useOutletContext();

  const availableLoadsCount = marketplaceLoads.length;
  const activeBidsCount = myBids.filter((b) => b.status === 'Pending').length;
  const confirmedBookingsCount = activeBookings.length;
  const completedDeliveriesCount = completedDeliveries.length;

  const summaryItems = [
    {
      label: pick('Available Loads', 'دستیاب لوڈز'),
      value: availableLoadsCount,
      detail: pick('Open shipments matching fleet lanes', 'آپ کے روٹس کے مطابق کھلی شپمنٹس'),
    },
    {
      label: pick('Active Bids', 'فعال بولیاں'),
      value: activeBidsCount,
      detail: pick('Pending shipper confirmation', 'شپر کی منظوری کی منتظر'),
    },
    {
      label: pick('Confirmed Bookings', 'منظور شدہ بکنگز'),
      value: confirmedBookingsCount,
      detail: pick('Dispatches currently on road', 'اس وقت سڑک پر رواں شپمنٹس'),
    },
    {
      label: pick('Completed Deliveries', 'مکمل ڈیلیوریز'),
      value: completedDeliveriesCount,
      detail: pick('Settled corridor consignments', 'مکمل اور طے شدہ کوریڈور شپمنٹس'),
    },
  ];

  const featuredLoads = marketplaceLoads.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('Carrier Overview', 'کیریئر کا خلاصہ')}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <p className="text-sm text-[#475569]">
              {profile.companyName} · {tCity(profile.city, language)} ·{' '}
              {tTruckType(profile.transportType, language)}
            </p>
            <VerificationBadge status={user?.verificationStatus || 'Unverified'} compact />
            {user?.verificationStatus !== 'Verified' ? (
              <Link
                to="/dashboard/carrier/profile"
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
          leftIcon={Search}
          rightIcon={ArrowRight}
          onClick={() => navigate('/dashboard/carrier/find-loads')}
        >
          {pick('Browse Available Loads', 'دستیاب لوڈز دیکھیں')}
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

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recommended Open Loads */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                {pick('Open Loads Matching Your Corridors', 'آپ کے روٹس کے مطابق کھلے لوڈز')}
              </h2>
              <p className="text-xs text-[#64748B]">
                {pick('Inspect route specifications and submit a PKR bid', 'روٹ کی تفصیلات دیکھیں اور PKR میں بولی جمع کروائیں')}
              </p>
            </div>
            <Link
              to="/dashboard/carrier/find-loads"
              className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors whitespace-nowrap shrink-0"
            >
              {pick(`View All (${availableLoadsCount})`, `سب دیکھیں (${availableLoadsCount})`)}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featuredLoads.map((load) => (
              <Card key={load.id} hoverable padding="md" className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#B47B14] tabular-nums ltr-isolate">{load.id}</span>
                    <span className="font-mono tabular-nums ltr-isolate">{load.pickupDate}</span>
                  </div>

                  <h3 className="mt-1.5 font-display text-base font-bold text-[#0B192C]">
                    {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                    {tCity(load.deliveryCity, language)}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">
                    {tCargoCategory(load.cargoCategory, language)} ·{' '}
                    <span className="ltr-isolate">{load.cargoWeight}</span> {pick('Tons', 'ٹن')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] truncate">
                    {tTruckType(load.truckType, language)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#64748B]">{pick('Offered Budget', 'پیش کردہ بجٹ')}</p>
                    <p className="font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      PKR {load.budgetPkr.toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/dashboard/carrier/loads/${load.id}`)}
                  >
                    {pick('View Details', 'تفصیلات دیکھیں')}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Active Bookings Snapshot */}
        <Card padding="none" className="xl:col-span-4 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                {pick('Active Bookings', 'فعال بکنگز')}
              </h2>
              <p className="text-xs text-[#64748B]">
                {pick('Confirmed fleet trips on highway', 'ہائی وے پر منظور شدہ فلیٹ ٹرپس')}
              </p>
            </div>
            <Link
              to="/dashboard/carrier/bookings"
              className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
            >
              {pick('Manage', 'انتظام کریں')}
            </Link>
          </div>

          {activeBookings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              {pick('No active trips in progress right now.', 'اس وقت کوئی فعال ٹرپ جاری نہیں ہے۔')}
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {activeBookings.map((booking) => (
                <div key={booking.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#B47B14] tabular-nums ltr-isolate">
                      {booking.id} · {booking.loadId}
                    </span>
                    <span className="font-mono font-semibold text-[#0B192C] tabular-nums ltr-isolate">
                      PKR {booking.agreedPricePkr.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-[#0B192C]">
                    {tRoute(booking.route, language)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">{booking.checkpoint}</p>
                  <div className="mt-2.5 h-2 w-full rounded-full bg-[#EEF2F6] border border-[#D8E0E8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B192C] transition-all duration-300"
                      style={{width: `${booking.progressPercent}%`}}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between text-xs">
            <Link
              to="/dashboard/carrier/my-bids"
              className="font-semibold text-[#B47B14] hover:text-[#0B192C] transition-colors"
            >
              {pick(`My Active Bids (${activeBidsCount})`, `میری فعال بولیاں (${activeBidsCount})`)}
            </Link>
            <Link
              to="/dashboard/carrier/vehicles"
              className="font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors"
            >
              {pick('Fleet Roster', 'گاڑیوں کا ریکارڈ')}
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
