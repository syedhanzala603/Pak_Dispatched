import {useNavigate, useOutletContext} from 'react-router-dom';
import {ArrowRight, Clock, Gavel, Search, Trash2} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function CarrierMyBidsPage() {
  const navigate = useNavigate();
  const {myBids, withdrawBid} = useOutletContext();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
            My Bids
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Track quotes you have submitted to shippers across Pakistan.
          </p>
        </div>

        <Button
          variant="accent"
          leftIcon={Search}
          onClick={() => navigate('/dashboard/carrier/find-loads')}
        >
          Find More Loads
        </Button>
      </div>

      {myBids.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#0B1F3A]">
            You have no active bids right now
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Explore available shipper loads to submit your next corridor quote.
          </p>
          <div className="mt-5">
            <Button
              variant="primary"
              onClick={() => navigate('/dashboard/carrier/find-loads')}
            >
              Browse Find Loads
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {myBids.map((bid) => (
            <Card key={bid.id} padding="md">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {bid.id} · {bid.loadId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Submitted {bid.submittedAt}</span>
                  </div>

                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#0B1F3A]">
                    {bid.route}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#475569]">{bid.cargoSummary}</p>
                  <p className="mt-2 text-xs text-[#475569] italic">&ldquo;{bid.message}&rdquo;</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-5 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#64748B]">Your Quote</p>
                    <p className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                      PKR {bid.offeredPricePkr.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#64748B] inline-flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>ETA: {bid.estimatedDeliveryTime}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={ArrowRight}
                      onClick={() => navigate(`/dashboard/carrier/loads/${bid.loadId}`)}
                    >
                      Load Details
                    </Button>
                    {bid.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => withdrawBid(bid.id)}
                        aria-label={`Withdraw bid ${bid.id}`}
                        title="Withdraw bid"
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-[#E2E8F0] inline-flex items-center justify-center text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E]">
                        <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{bid.status}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
