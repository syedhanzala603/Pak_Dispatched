import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {Check, CheckCircle2, Star, Truck, X} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function ReceivedBidsPage() {
  const navigate = useNavigate();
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
      setNotice(
        `Assigned ${bid.carrierName} to ${bid.loadId} (${bid.route}) at PKR ${bid.bidAmountPkr.toLocaleString()}.`
      );
    } catch (error) {
      setErrorBanner(error instanceof Error ? error.message : 'Failed to accept bid.');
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
      setErrorBanner(error instanceof Error ? error.message : 'Failed to decline bid.');
    } finally {
      setBusyBidId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Received Bids
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Compare PKR freight quotes from carrier operators on your open loads.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter bids"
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
              {tab}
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
            View Active Shipments
          </Button>
        </div>
      ) : null}

      {filteredBids.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#0B192C]">
            No {filter === 'All' ? '' : filter.toLowerCase()} bids available
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Post a new load or switch filters to review previous quotes.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setFilter('All')}>
              Show All Bids
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/post-load')}
            >
              Post a Load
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
                      {bid.loadId} · {bid.route}
                    </p>
                    <h2 className="mt-1 font-display text-base font-bold text-[#0B192C]">
                      {bid.carrierName}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0B192C] tabular-nums">
                    <Star className="h-3.5 w-3.5 text-[#E0A82E] fill-[#E0A82E]" aria-hidden="true" />
                    <span>{bid.rating}</span>
                  </span>
                </div>

                <p className="mt-2 text-xs text-[#475569] flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>
                    {bid.vehicleLabel} · Based in {bid.carrierCity}
                  </span>
                </p>

                <dl className="mt-4 pt-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-[#64748B]">Quoted Rate</dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-[#0B192C] tabular-nums">
                      PKR {bid.bidAmountPkr.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Est. Transit</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#0F1E33] tabular-nums">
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
                  Status: {bid.status}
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
                      Decline
                    </Button>
                    <Button
                      variant="accent"
                      size="sm"
                      leftIcon={Check}
                      disabled={busyBidId === bid.id}
                      onClick={() => handleAccept(bid)}
                    >
                      {busyBidId === bid.id ? 'Assigning...' : 'Accept Bid'}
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
