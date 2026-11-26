import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {Check, CheckCircle2, Star, Truck, X} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function ReceivedBidsPage() {
  const navigate = useNavigate();
  const {bids, acceptBid, declineBid} = useOutletContext();
  const [filter, setFilter] = useState('Pending');
  const [notice, setNotice] = useState('');

  const filteredBids = bids.filter((bid) => {
    if (filter === 'All') return true;
    return bid.status === filter;
  });

  function handleAccept(bid) {
    acceptBid(bid.id);
    setNotice(
      `Assigned ${bid.carrierName} to ${bid.loadId} (${bid.route}) at PKR ${bid.bidAmountPkr.toLocaleString()}.`
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Received Bids
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Compare transparent PKR quotes from verified carriers on your open loads.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter bids"
          className="inline-flex items-center gap-1 p-1 bg-[#172231] border border-[#2D3B4D] rounded-lg self-start"
        >
          {['Pending', 'Accepted', 'Declined', 'All'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={[
                'min-h-[36px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                filter === tab
                  ? 'bg-[#25364A] text-[#F4B942] border border-[#364960]'
                  : 'text-[#AAB6C5] hover:text-[#F5F7FA]',
              ].join(' ')}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="rounded-xl bg-[#0F2F2E] border border-[#1E5C58] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#5EEAD4]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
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
          <p className="font-display text-base font-semibold text-[#F5F7FA]">
            No {filter === 'All' ? '' : filter.toLowerCase()} bids available
          </p>
          <p className="mt-1 text-sm text-[#8A99AD]">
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredBids.map((bid) => (
            <Card key={bid.id} padding="md" className="flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#F4B942] tabular-nums">
                      {bid.loadId} · {bid.route}
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#F5F7FA]">
                      {bid.carrierName}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#F5F7FA] tabular-nums">
                    <Star className="h-3.5 w-3.5 text-[#F4B942] fill-[#F4B942]" aria-hidden="true" />
                    <span>{bid.rating}</span>
                  </span>
                </div>

                <p className="mt-2 text-xs text-[#AAB6C5] flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#8A99AD]" aria-hidden="true" />
                  <span>
                    {bid.vehicleLabel} · Based in {bid.carrierCity}
                  </span>
                </p>

                <div className="mt-4 pt-4 border-t border-[#2D3B4D] grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#8A99AD]">Quoted Rate</p>
                    <p className="mt-0.5 font-mono text-lg font-bold text-[#F4B942] tabular-nums">
                      PKR {bid.bidAmountPkr.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8A99AD]">Est. Transit</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#F5F7FA] tabular-nums">
                      {bid.transitEstimate}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#2D3B4D] flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#AAB6C5]">
                  Status: {bid.status}
                </span>

                {bid.status === 'Pending' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={X}
                      onClick={() => declineBid(bid.id)}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="accent"
                      size="sm"
                      leftIcon={Check}
                      onClick={() => handleAccept(bid)}
                    >
                      Accept Bid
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
