import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {CheckCircle2, Clock, MapPin} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tRoute} from '../../i18n/domainLabels.js';

export function CarrierActiveBookingsPage() {
  const navigate = useNavigate();
  const {language, pick} = useLanguage();
  const {activeBookings, markBookingDelivered} = useOutletContext();
  const [completedNotice, setCompletedNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [busyId, setBusyId] = useState('');

  async function handleMarkDelivered(booking) {
    setBusyId(booking.id);
    setErrorBanner('');
    try {
      await markBookingDelivered(booking.id);
      const localizedRoute = tRoute(booking.route, language);
      setCompletedNotice(
        pick(
          `${booking.id} (${localizedRoute}) marked delivered and added to Completed Deliveries.`,
          `${booking.id} (${localizedRoute}) ڈیلیور شدہ قرار دے دی گئی ہے اور مکمل ڈیلیوریز میں شامل کر دی گئی ہے۔`
        )
      );
    } catch (err) {
      setErrorBanner(
        err.message || pick('Unable to mark booking as delivered right now.', 'اس وقت بکنگ کو ڈیلیور قرار نہیں دیا جا سکا۔')
      );
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
          {pick('Active Bookings', 'فعال بکنگز')}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {pick(
            'Manage confirmed shipments assigned to your fleet and drivers.',
            'اپنے فلیٹ اور ڈرائیورز کو تفویض شدہ منظور شدہ شپمنٹس کا انتظام کریں۔'
          )}
        </p>
      </div>

      {errorBanner ? (
        <div
          role="alert"
          className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C] animate-pd-enter"
        >
          {errorBanner}
        </div>
      ) : null}

      {completedNotice ? (
        <div
          role="status"
          className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#0F766E] animate-pd-enter"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
            <CheckCircle2 className="h-4 w-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span>{completedNotice}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/dashboard/carrier/completed')}
          >
            {pick('View Completed', 'مکمل شپمنٹس دیکھیں')}
          </Button>
        </div>
      ) : null}

      {activeBookings.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#0B192C]">
            {pick('No active bookings on the road', 'سڑک پر کوئی فعال بکنگ موجود نہیں')}
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            {pick(
              'Browse open shipper loads and submit bids to book new corridor trips.',
              'نئے ٹرپس بک کرنے کے لیے شپرز کے کھلے لوڈز دیکھیں اور بولیاں لگائیں۔'
            )}
          </p>
          <div className="mt-5">
            <Button
              variant="accent"
              onClick={() => navigate('/dashboard/carrier/find-loads')}
            >
              {pick('Find Loads', 'لوڈز تلاش کریں')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeBookings.map((booking) => (
            <Card key={booking.id} padding="md" hoverable>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#B47B14] tabular-nums">
                    <span className="ltr-isolate">{booking.id} · {booking.loadId}</span> · {booking.shipperName}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#0B192C]">
                    {tRoute(booking.route, language)}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#475569]">{booking.cargoSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-start md:text-end me-1">
                    <p className="text-xs text-[#64748B]">{pick('Agreed Rate', 'طے شدہ کرایہ')}</p>
                    <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      PKR {booking.agreedPricePkr.toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigate(`/dashboard/carrier/shipments/${booking.loadId}`)
                    }
                  >
                    {pick('View Shipment', 'شپمنٹ دیکھیں')}
                  </Button>
                  <Button
                    variant="accent"
                    size="sm"
                    leftIcon={CheckCircle2}
                    disabled={busyId === booking.id}
                    onClick={() => handleMarkDelivered(booking)}
                  >
                    {busyId === booking.id
                      ? pick('Updating...', 'اپ ڈیٹ ہو رہا ہے...')
                      : pick('Mark Delivered', 'ڈیلیور شدہ نشان زد کریں')}
                  </Button>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-medium text-[#475569] mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[#0F1E33]">
                    <MapPin className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                    <span>
                      {pick('Checkpoint:', 'چیک پوائنٹ:')} {booking.checkpoint}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0B192C] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    <span>
                      {pick('ETA:', 'متوقع آمد:')} <span className="ltr-isolate">{booking.eta}</span>
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EEF2F6] border border-[#D8E0E8] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0B192C] transition-all duration-300"
                    style={{width: `${booking.progressPercent}%`}}
                  />
                </div>
              </div>

              <dl className="mt-4 pt-3.5 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#64748B]">{pick('Assigned Driver', 'تفویض شدہ ڈرائیور')}</dt>
                  <dd className="mt-0.5 font-semibold text-[#0B192C]">{booking.driverName}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">{pick('Assigned Vehicle', 'تفویض شدہ گاڑی')}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#0F1E33] ltr-isolate inline-block">
                    {booking.vehiclePlate}
                  </dd>
                </div>
              </dl>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
