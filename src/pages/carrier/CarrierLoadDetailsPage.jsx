import {useEffect, useState} from 'react';
import {Link, useNavigate, useOutletContext, useParams} from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Gavel,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  User,
  Weight,
} from 'lucide-react';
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
  const [submittedBid, setSubmittedBid] = useState(null);

  useEffect(() => {
    setBidFormOpen(Boolean(existingBid));
    setOfferedPrice(load ? String(load.budgetPkr) : '');
    setEstimatedDeliveryTime('');
    setMessage('');
    setErrors({});
    setSubmittedBid(null);
  }, [loadId, load?.budgetPkr]);

  if (!load) {
    return (
      <Card padding="lg" className="text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Load Not Found</h1>
        <p className="mt-2 text-sm text-[#475569]">
          The requested load reference ({loadId}) is no longer active in this session.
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

  function handleBidSubmit(event) {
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

    const created = submitBid({
      load,
      offeredPricePkr: priceNum,
      estimatedDeliveryTime,
      message,
    });

    setSubmittedBid(created);
    setErrors({});
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/dashboard/carrier/find-loads"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#D97706] transition-colors"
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
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
              <div>
                <p className="font-mono text-xs font-semibold text-[#D97706] tabular-nums">
                  {load.id} · {load.highway}
                </p>
                <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
                  {load.pickupCity} → {load.deliveryCity}
                </h1>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-xs text-[#64748B]">Shipper Target Budget</p>
                <p className="mt-0.5 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                  PKR {load.budgetPkr.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Detailed Specifications Grid */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#D97706] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Pickup Location</p>
                  <p className="font-semibold text-[#0B1F3A] mt-0.5">{load.pickupCity}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{load.pickupAddress}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#0B1F3A] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Delivery Location</p>
                  <p className="font-semibold text-[#0B1F3A] mt-0.5">{load.deliveryCity}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{load.deliveryAddress}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package className="h-4 w-4 text-[#64748B] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Cargo Category</p>
                  <p className="font-semibold text-[#0B1F3A] mt-0.5">{load.cargoCategory}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Weight className="h-4 w-4 text-[#64748B] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Cargo Weight</p>
                  <p className="font-mono font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                    {load.cargoWeight} Tons
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Truck className="h-4 w-4 text-[#64748B] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Required Truck Type</p>
                  <p className="font-semibold text-[#0B1F3A] mt-0.5">{load.truckType}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-[#64748B] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">Scheduled Pickup Date</p>
                  <p className="font-mono font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                    {load.pickupDate}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#0B1F3A]">Handling &amp; Gate Instructions</p>
              <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">{load.instructions}</p>
            </div>

            {!bidFormOpen ? (
              <div className="mt-6 pt-6 border-t border-[#E2E8F0] flex justify-end">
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
              <div className="pb-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                    Submit Carrier Bid
                  </h2>
                  <p className="mt-0.5 text-sm text-[#475569]">
                    Propose your PKR rate and estimated transit duration for {load.id}.
                  </p>
                </div>
                <Gavel className="h-5 w-5 text-[#D97706] shrink-0" aria-hidden="true" />
              </div>

              {submittedBid || existingBid ? (
                <div className="mt-6 space-y-5">
                  <div
                    role="status"
                    className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex items-start gap-3 text-sm text-[#0F766E]"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#0B1F3A]">
                        Bid Submitted ({(submittedBid || existingBid).id})
                      </p>
                      <p className="mt-0.5 text-[#475569]">
                        Offered{' '}
                        <strong className="font-mono tabular-nums text-[#0B1F3A]">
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
                      variant="primary"
                      rightIcon={ArrowRight}
                      onClick={() => navigate('/dashboard/carrier/my-bids')}
                    >
                      Go to My Bids
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBidSubmit} noValidate className="mt-6 space-y-5">
                  {Object.keys(errors).length > 0 ? (
                    <div
                      role="alert"
                      className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Please complete all bid fields before submitting.</span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Input
                      id="bid-offered-price"
                      type="number"
                      min="5000"
                      step="500"
                      label="Offered Price (PKR)"
                      placeholder="e.g., 190000"
                      required
                      leftIcon={Gavel}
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
                      leftIcon={Clock}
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
                    placeholder="Mention truck registration, driver readiness, GPS seal availability, or loading arrival time..."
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
                      rightIcon={ArrowRight}
                    >
                      Submit Bid
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          ) : null}
        </div>

        {/* Right: Shipper Business Information Card */}
        <Card padding="lg" surface="white" className="lg:col-span-4 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Shipper Business</p>
              <h2 className="mt-1 font-display text-lg font-bold text-[#0B1F3A]">
                {load.shipper.businessName}
              </h2>
            </div>
            <span className="h-10 w-10 rounded-lg bg-[#0B1F3A] text-[#F59E0B] flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="flex items-center gap-2.5 text-[#0F766E] text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Verified Business · Member Since {load.shipper.verifiedSince}</span>
            </div>

            <div className="flex items-start gap-2.5 text-xs">
              <User className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-[#64748B]">Dispatch Contact</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">
                  {load.shipper.contactPerson}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs">
              <Phone className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-[#64748B]">Contact Number</p>
                <p className="font-mono font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                  {load.shipper.phone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs">
              <MapPin className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-[#64748B]">Headquarters</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">
                  {load.shipper.city}, Pakistan
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
            <span className="text-[#64748B]">Completed Dispatches</span>
            <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
              {load.shipper.completedShipments} Loads
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
