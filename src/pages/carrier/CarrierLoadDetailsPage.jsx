import {useEffect, useState} from 'react';
import {Link, useNavigate, useOutletContext, useParams} from 'react-router-dom';
import {AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Gavel} from 'lucide-react';
import {Button, Card, Input, Textarea} from '../../components/ui/index.js';

export function CarrierLoadDetailsPage() {
  const {loadId} = useParams();
  const navigate = useNavigate();
  const {marketplaceLoads, myBids, submitBid} = useOutletContext();

  const load = marketplaceLoads.find((item) => item.id === loadId);
  const existingBid = myBids.find((b) => b.loadId === loadId);

  const [bidFormOpen, setBidFormOpen] = useState(Boolean(existingBid));
  const [offeredPrice, setOfferedPrice] = useState(
    load ? String(load.budgetPkr) : ''
  );
  const [estimatedDeliveryTime, setEstimatedDeliveryTime] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedBid, setSubmittedBid] = useState(null);

  useEffect(() => {
    setBidFormOpen(Boolean(existingBid));
    setOfferedPrice(load ? String(load.budgetPkr) : '');
    setEstimatedDeliveryTime('');
    setMessage('');
    setErrors({});
    setSubmitError('');
    setSubmittedBid(null);
  }, [loadId, load?.budgetPkr]);

  if (!load) {
    return (
      <Card padding="lg" className="text-center">
        <h1 className="font-display text-xl font-bold text-[#0B192C]">Load Not Found</h1>
        <p className="mt-2 text-sm text-[#475569]">
          The requested load reference ({loadId}) is no longer active.
        </p>
        <div className="mt-6">
          <Button
            variant="primary"
            leftIcon={ArrowLeft}
            onClick={() => navigate('/dashboard/carrier/find-loads')}
          >
            Back to Find Loads
          </Button>
        </div>
      </Card>
    );
  }

  function handleOpenBidForm() {
    setBidFormOpen(true);
    const el = document.getElementById('carrier-bid-section');
    if (el) {
      el.scrollIntoView({behavior: 'smooth'});
    }
  }

  async function handleBidSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    const priceNum = Number(offeredPrice);
    if (!offeredPrice || Number.isNaN(priceNum) || priceNum < 5000) {
      nextErrors.offeredPrice = 'Enter a valid offered price in PKR (minimum 5,000).';
    }
    if (!estimatedDeliveryTime.trim()) {
      nextErrors.estimatedDeliveryTime = 'Enter your estimated delivery time (e.g., 18 hours).';
    }
    if (!message.trim()) {
      nextErrors.message = 'Add a short note on truck availability or dispatch timing.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const created = await submitBid({
        load,
        offeredPricePkr: priceNum,
        estimatedDeliveryTime,
        message,
      });

      setSubmittedBid(created);
      setErrors({});
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to submit bid.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/dashboard/carrier/find-loads"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Find Loads</span>
        </Link>

        {!bidFormOpen ? (
          <Button
            variant="accent"
            size="md"
            leftIcon={Gavel}
            onClick={handleOpenBidForm}
          >
            Place Bid
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Complete Load Information + Bid Form */}
        <div className="lg:col-span-8 space-y-6">
          <Card padding="lg">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
              <div>
                <p className="font-mono text-xs font-semibold text-[#B47B14] tabular-nums">
                  {load.id} · {load.highway}
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-bold text-[#0B192C]">
                  {load.pickupCity} → {load.deliveryCity}
                </h1>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-xs font-medium text-[#64748B]">Shipper Target Budget</p>
                <p className="mt-0.5 font-mono text-xl font-bold text-[#0B192C] tabular-nums">
                  PKR {load.budgetPkr.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Detailed Specifications Grid */}
            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <dt className="text-xs text-[#64748B]">Pickup Location</dt>
                <dd className="font-semibold text-[#0B192C] mt-0.5">{load.pickupCity}</dd>
                <dd className="text-xs text-[#475569] mt-0.5">{load.pickupAddress}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Delivery Location</dt>
                <dd className="font-semibold text-[#0B192C] mt-0.5">{load.deliveryCity}</dd>
                <dd className="text-xs text-[#475569] mt-0.5">{load.deliveryAddress}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Cargo Category</dt>
                <dd className="font-semibold text-[#0F1E33] mt-0.5">{load.cargoCategory}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Cargo Weight</dt>
                <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                  {load.cargoWeight} Tons
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Required Truck Type</dt>
                <dd className="font-semibold text-[#0F1E33] mt-0.5">{load.truckType}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">Scheduled Pickup Date</dt>
                <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                  {load.pickupDate}
                </dd>
              </div>
            </dl>

            <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#0B192C]">Handling &amp; Gate Instructions</p>
              <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">{load.instructions}</p>
            </div>

            {!bidFormOpen ? (
              <div className="mt-5 pt-5 border-t border-[#E2E8F0] flex justify-end">
                <Button
                  variant="accent"
                  size="lg"
                  leftIcon={Gavel}
                  onClick={handleOpenBidForm}
                >
                  Place Bid on This Load
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Bid Submission Form */}
          {bidFormOpen ? (
            <Card id="carrier-bid-section" padding="lg">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">
                  Submit Carrier Bid
                </h2>
                <p className="mt-0.5 text-sm text-[#475569]">
                  Propose your PKR rate and estimated transit duration for {load.id}.
                </p>
              </div>

              {submittedBid || existingBid ? (
                <div className="mt-5 space-y-4">
                  <div
                    role="status"
                    className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex items-start gap-3 text-sm text-[#0F766E] animate-pd-enter"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#0B192C]">
                        Bid Submitted ({(submittedBid || existingBid).id})
                      </p>
                      <p className="mt-0.5 text-[#475569]">
                        Offered{' '}
                        <strong className="font-mono tabular-nums text-[#0B192C]">
                          PKR {(submittedBid || existingBid).offeredPricePkr.toLocaleString()}
                        </strong>{' '}
                        · Estimated delivery in{' '}
                        {(submittedBid || existingBid).estimatedDeliveryTime}.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/dashboard/carrier/find-loads')}
                    >
                      Browse More Loads
                    </Button>
                    <Button
                      variant="accent"
                      rightIcon={ArrowRight}
                      onClick={() => navigate('/dashboard/carrier/my-bids')}
                    >
                      Go to My Bids
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBidSubmit} noValidate className="mt-5 space-y-4">
                  {submitError || Object.keys(errors).length > 0 ? (
                    <div
                      role="alert"
                      className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C] animate-pd-enter"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {submitError || 'Please complete all bid fields before submitting.'}
                      </span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="bid-offered-price"
                      type="number"
                      min="5000"
                      step="500"
                      label="Offered Price (PKR)"
                      placeholder="e.g., 190000"
                      required
                      value={offeredPrice}
                      onChange={(e) => {
                        setOfferedPrice(e.target.value);
                        if (errors.offeredPrice) {
                          setErrors((prev) => ({...prev, offeredPrice: ''}));
                        }
                      }}
                      error={errors.offeredPrice}
                    />

                    <Input
                      id="bid-delivery-time"
                      type="text"
                      label="Estimated Delivery Time"
                      placeholder="e.g., 18 - 20 hours"
                      required
                      value={estimatedDeliveryTime}
                      onChange={(e) => {
                        setEstimatedDeliveryTime(e.target.value);
                        if (errors.estimatedDeliveryTime) {
                          setErrors((prev) => ({...prev, estimatedDeliveryTime: ''}));
                        }
                      }}
                      error={errors.estimatedDeliveryTime}
                    />
                  </div>

                  <Textarea
                    id="bid-message"
                    label="Message to Shipper"
                    rows={3}
                    required
                    placeholder="Mention truck registration, driver readiness, container seal availability, or loading arrival time..."
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) {
                        setErrors((prev) => ({...prev, message: ''}));
                      }
                    }}
                    error={errors.message}
                  />

                  <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setBidFormOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      disabled={submitting}
                      rightIcon={ArrowRight}
                    >
                      {submitting ? 'Submitting Bid...' : 'Submit Bid'}
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          ) : null}
        </div>

        {/* Right: Shipper Business Information Card */}
        <Card padding="lg" className="lg:col-span-4 space-y-4">
          <div className="pb-4 border-b border-[#E2E8F0]">
            <p className="font-display text-xs font-semibold text-[#64748B]">
              Shipper Organization
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#0B192C]">
              {load.shipper.businessName}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#0F766E]">
              Registered Shipper · Member Since {load.shipper.verifiedSince}
            </p>
          </div>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-[#64748B]">Dispatch Contact</dt>
              <dd className="font-semibold text-[#0F1E33] mt-0.5">
                {load.shipper.contactPerson}
              </dd>
            </div>

            <div>
              <dt className="text-[#64748B]">Contact Number</dt>
              <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                {load.shipper.phone}
              </dd>
            </div>

            <div>
              <dt className="text-[#64748B]">Headquarters</dt>
              <dd className="font-semibold text-[#0F1E33] mt-0.5">
                {load.shipper.city}, Pakistan
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
            <span className="text-[#64748B]">Sample Dispatches Logged</span>
            <span className="font-mono font-semibold text-[#B47B14] tabular-nums">
              {load.shipper.completedShipments} Loads
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
