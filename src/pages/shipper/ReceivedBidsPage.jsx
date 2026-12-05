import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {Check, CheckCircle2, Star, Truck, X} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCity, tRoute, tStatus} from '../../i18n/domainLabels.js';

export function ReceivedBidsPage() {
  const navigate = useNavigate();
  const {language, pick} = useLanguage();
  const {bids, acceptBid, declineBid} = useOutletContext();
  const [filter, setFilter] = useState('Pending');
  const [notice, setNotice] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [busyBidId, setBusyBidId] = useState('');

  const filteredBids = bids.filter((bid) => {
    if (filter === 'All') return true;
    return bid.status === filter;
  });

  async function handleAccept(bid) {
    setBusyBidId(bid.id);
    setErrorBanner('');
    try {
      await acceptBid(bid.id);
      const localizedRoute = tRoute(bid.route, language);
      setNotice(
        pick(
          `Assigned ${bid.carrierName} to ${bid.loadId} (${localizedRoute}) at PKR ${bid.bidAmountPkr.toLocaleString()}.`,
          `${bid.carrierName} کو ${bid.loadId} (${localizedRoute}) کے لیے PKR ${bid.bidAmountPkr.toLocaleString()} پر تفویض کر دیا گیا ہے۔`
        )
      );
    } catch (error) {
      setErrorBanner(
        error instanceof Error
          ? error.message
          : pick('Failed to accept bid.', 'بولی منظور نہیں ہو سکی۔')
      );
    } finally {
      setBusyBidId('');
    }
  }

  async function handleDecline(bidId) {
    setBusyBidId(bidId);
    setErrorBanner('');
    try {
      await declineBid(bidId);
    } catch (error) {
      setErrorBanner(
        error instanceof Error
          ? error.message
          : pick('Failed to decline bid.', 'بولی مسترد نہیں ہو سکی۔')
      );
    } finally {
      setBusyBidId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('Received Bids', 'موصولہ بولیاں')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              'Compare PKR freight quotes from carrier operators on your open loads.',
              'اپنے کھلے لوڈز پر کیریئر آپریٹرز کی PKR بولیوں کا موازنہ کریں۔'
            )}
          </p>
        </div>

        <div
          role="group"
          aria-label={pick('Filter bids', 'بولیاں فلٹر کریں')}
          className="inline-flex items-center gap-1 p-1 bg-[#F4F6F8] border border-[#D8E0E8] rounded-lg self-start"
        >
          {['Pending', 'Accepted', 'Declined', 'All'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={[
                'min-h-[34px] px-3 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                filter === tab
                  ? 'bg-[#0B192C] text-[#E0A82E] border border-[#0B192C] shadow-[0_1px_2px_rgba(11,25,44,0.12)]'
                  : 'text-[#475569] hover:text-[#0B192C]',
              ].join(' ')}
            >
              {tab === 'All' ? pick('All', 'تمام') : tStatus(tab, language)}
            </button>
          ))}
        </div>
      </div>

      {errorBanner ? (
        <div
          role="alert"
          className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#B91C1C] animate-pd-enter"
        >
          {errorBanner}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#0F766E] animate-pd-enter"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
            <CheckCircle2 className="h-4 w-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/dashboard/shipper/active')}
          >
            {pick('View Active Shipments', 'فعال شپمنٹس دیکھیں')}
          </Button>
        </div>
      ) : null}

      {filteredBids.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#0B192C]">
            {filter === 'All'
              ? pick('No bids available', 'کوئی بولی دستیاب نہیں')
              : pick(
                  `No ${filter.toLowerCase()} bids available`,
                  `کوئی ${tStatus(filter, language)} بولی دستیاب نہیں`
                )}
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            {pick(
              'Post a new load or switch filters to review previous quotes.',
              'پچھلی بولیاں دیکھنے کے لیے فلٹر تبدیل کریں یا نیا لوڈ پوسٹ کریں۔'
            )}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setFilter('All')}>
              {pick('Show All Bids', 'تمام بولیاں دکھائیں')}
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/post-load')}
            >
              {pick('Post a Load', 'لوڈ پوسٹ کریں')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBids.map((bid) => (
            <Card key={bid.id} padding="md" hoverable className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#B47B14] tabular-nums">
                      <span className="ltr-isolate">{bid.loadId}</span> · {tRoute(bid.route, language)}
                    </p>
                    <h2 className="mt-1 font-display text-base font-bold text-[#0B192C]">
                      {bid.carrierName}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0B192C] tabular-nums ltr-isolate">
                    <Star className="h-3.5 w-3.5 text-[#E0A82E] fill-[#E0A82E]" aria-hidden="true" />
                    <span>{bid.rating}</span>
                  </span>
                </div>

                <p className="mt-2 text-xs text-[#475569] flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>
                    {bid.vehicleLabel} · {pick('Based in', 'مقام:')} {tCity(bid.carrierCity, language)}
                  </span>
                </p>

                <dl className="mt-4 pt-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-[#64748B]">{pick('Quoted Rate', 'پیش کردہ کرایہ')}</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      PKR {bid.bidAmountPkr.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">{pick('Est. Transit', 'متوقع وقت')}</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#0F1E33] tabular-nums ltr-isolate inline-block">
                      {bid.transitEstimate}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                <span
                  className={[
                    'text-xs font-semibold',
                    bid.status === 'Accepted'
                      ? 'text-[#0F766E]'
                      : bid.status === 'Declined'
                      ? 'text-[#B91C1C]'
                      : 'text-[#B45309]',
                  ].join(' ')}
                >
                  {pick('Status:', 'اسٹیٹس:')} {tStatus(bid.status, language)}
                </span>

                {bid.status === 'Pending' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={X}
                      disabled={busyBidId === bid.id}
                      onClick={() => handleDecline(bid.id)}
                    >
                      {pick('Decline', 'مسترد کریں')}
                    </Button>
                    <Button
                      variant="accent"
                      size="sm"
                      leftIcon={Check}
                      disabled={busyBidId === bid.id}
                      onClick={() => handleAccept(bid)}
                    >
                      {busyBidId === bid.id
                        ? pick('Assigning...', 'تفویض ہو رہا ہے...')
                        : pick('Accept Bid', 'بولی منظور کریں')}
                    </Button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
