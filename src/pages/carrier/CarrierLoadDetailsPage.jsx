import {useEffect, useState} from 'react';
import {Link, useNavigate, useOutletContext, useParams} from 'react-router-dom';
import {AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Gavel} from 'lucide-react';
import {Button, Card, Input, Textarea} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tCargoCategory, tCity, tTruckType} from '../../i18n/domainLabels.js';

export function CarrierLoadDetailsPage() {
  const {loadId} = useParams();
  const navigate = useNavigate();
  const {language, pick} = useLanguage();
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
        <h1 className="font-display text-xl font-bold text-[#0B192C]">
          {pick('Load Not Found', 'لوڈ نہیں ملا')}
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          {pick(
            `The requested load reference (${loadId}) is no longer active.`,
            `مطلوبہ لوڈ حوالہ (${loadId}) اب فعال نہیں ہے۔`
          )}
        </p>
        <div className="mt-6">
          <Button
            variant="primary"
            leftIcon={ArrowLeft}
            onClick={() => navigate('/dashboard/carrier/find-loads')}
          >
            {pick('Back to Find Loads', 'لوڈز کی فہرست پر واپس')}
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
      nextErrors.offeredPrice = pick(
        'Enter a valid offered price in PKR (minimum 5,000).',
        'روپوں میں درست پیش کردہ قیمت درج کریں (کم از کم 5,000)۔'
      );
    }
    if (!estimatedDeliveryTime.trim()) {
      nextErrors.estimatedDeliveryTime = pick(
        'Enter your estimated delivery time (e.g., 18 hours).',
        'متوقع ڈیلیوری وقت درج کریں (مثلاً 18 گھنٹے)۔'
      );
    }
    if (!message.trim()) {
      nextErrors.message = pick(
        'Add a short note on truck availability or dispatch timing.',
        'ٹرک کی دستیابی یا روانگی کے وقت سے متعلق مختصر نوٹ لکھیں۔'
      );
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
      setSubmitError(
        error instanceof Error
          ? error.message
          : pick('Unable to submit bid.', 'بولی جمع نہیں ہو سکی۔')
      );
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
          <ArrowLeft className="h-4 w-4 pd-rtl-flip" aria-hidden="true" />
          <span>{pick('Back to Find Loads', 'لوڈز کی فہرست پر واپس')}</span>
        </Link>

        {!bidFormOpen ? (
          <Button
            variant="accent"
            size="md"
            leftIcon={Gavel}
            onClick={handleOpenBidForm}
          >
            {pick('Place Bid', 'بولی لگائیں')}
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
                  <span className="ltr-isolate">{load.id}</span> · {load.highway}
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-bold text-[#0B192C]">
                  {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                  {tCity(load.deliveryCity, language)}
                </h1>
              </div>

              <div className="text-start sm:text-end shrink-0">
                <p className="text-xs font-medium text-[#64748B]">
                  {pick('Shipper Target Budget', 'شپر کا متوقع بجٹ')}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                  PKR {load.budgetPkr.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Detailed Specifications Grid */}
            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <dt className="text-xs text-[#64748B]">{pick('Pickup Location', 'پک اپ کا مقام')}</dt>
                <dd className="font-semibold text-[#0B192C] mt-0.5">{tCity(load.pickupCity, language)}</dd>
                <dd className="text-xs text-[#475569] mt-0.5">{load.pickupAddress}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">{pick('Delivery Location', 'ڈیلیوری کا مقام')}</dt>
                <dd className="font-semibold text-[#0B192C] mt-0.5">{tCity(load.deliveryCity, language)}</dd>
                <dd className="text-xs text-[#475569] mt-0.5">{load.deliveryAddress}</dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">{pick('Cargo Category', 'کارگو کی قسم')}</dt>
                <dd className="font-semibold text-[#0F1E33] mt-0.5">
                  {tCargoCategory(load.cargoCategory, language)}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">{pick('Cargo Weight', 'کارگو کا وزن')}</dt>
                <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                  <span className="ltr-isolate">
                    {load.cargoWeight} {pick('Tons', 'ٹن')}
                  </span>
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">{pick('Required Truck Type', 'مطلوبہ ٹرک کی قسم')}</dt>
                <dd className="font-semibold text-[#0F1E33] mt-0.5">
                  {tTruckType(load.truckType, language)}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-[#64748B]">{pick('Scheduled Pickup Date', 'طے شدہ پک اپ تاریخ')}</dt>
                <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums ltr-isolate inline-block">
                  {load.pickupDate}
                </dd>
              </div>
            </dl>

            <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#0B192C]">
                {pick('Handling & Gate Instructions', 'ہینڈلنگ اور گیٹ ہدایات')}
              </p>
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
                  {pick('Place Bid on This Load', 'اس لوڈ پر بولی لگائیں')}
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Bid Submission Form */}
          {bidFormOpen ? (
            <Card id="carrier-bid-section" padding="lg">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">
                  {pick('Submit Carrier Bid', 'کیریئر بولی جمع کروائیں')}
                </h2>
                <p className="mt-0.5 text-sm text-[#475569]">
                  {pick(
                    `Propose your PKR rate and estimated transit duration for ${load.id}.`,
                    `${load.id} کے لیے اپنا PKR کرایہ اور متوقع ٹرانزٹ وقت تجویز کریں۔`
                  )}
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
                        {pick('Bid Submitted', 'بولی جمع ہو گئی')}{' '}
                        (<span className="ltr-isolate">{(submittedBid || existingBid).id}</span>)
                      </p>
                      <p className="mt-0.5 text-[#475569]">
                        {pick('Offered', 'پیش کردہ رقم')}{' '}
                        <strong className="font-mono tabular-nums text-[#0B192C] ltr-isolate">
                          PKR {(submittedBid || existingBid).offeredPricePkr.toLocaleString()}
                        </strong>{' '}
                        · {pick('Estimated delivery in', 'متوقع ڈیلیوری وقت:')}{' '}
                        <span className="ltr-isolate">
                          {(submittedBid || existingBid).estimatedDeliveryTime}
                        </span>
                        {language === 'ur' ? '۔' : '.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/dashboard/carrier/find-loads')}
                    >
                      {pick('Browse More Loads', 'مزید لوڈز دیکھیں')}
                    </Button>
                    <Button
                      variant="accent"
                      rightIcon={ArrowRight}
                      onClick={() => navigate('/dashboard/carrier/my-bids')}
                    >
                      {pick('Go to My Bids', 'میری بولیاں دیکھیں')}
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
                        {submitError ||
                          pick(
                            'Please complete all bid fields before submitting.',
                            'بولی جمع کرانے سے پہلے تمام ضروری خانے مکمل کریں۔'
                          )}
                      </span>
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="bid-offered-price"
                      type="number"
                      dir="ltr"
                      min="5000"
                      step="500"
                      label={pick('Offered Price (PKR)', 'پیش کردہ کرایہ (PKR)')}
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
                      label={pick('Estimated Delivery Time', 'متوقع ڈیلیوری وقت')}
                      placeholder={pick('e.g., 18 - 20 hours', 'مثلاً 18 سے 20 گھنٹے')}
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
                    label={pick('Message to Shipper', 'شپر کے لیے پیغام')}
                    rows={3}
                    required
                    placeholder={pick(
                      'Mention truck registration, driver readiness, container seal availability, or loading arrival time...',
                      'ٹرک کی دستیابی، ڈرائیور کی تیاری، کنٹینر سیل یا لوڈنگ پر پہنچنے کے وقت کے بارے میں لکھیں...'
                    )}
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
                      {pick('Cancel', 'منسوخ کریں')}
                    </Button>
                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      disabled={submitting}
                      rightIcon={ArrowRight}
                    >
                      {submitting
                        ? pick('Submitting Bid...', 'بولی جمع ہو رہی ہے...')
                        : pick('Submit Bid', 'بولی جمع کروائیں')}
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
              {pick('Shipper Organization', 'شپر ادارہ')}
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#0B192C]">
              {load.shipper.businessName}
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#0F766E]">
              {pick(
                `Registered Shipper · Member Since ${load.shipper.verifiedSince}`,
                `رجسٹرڈ شپر · ممبر از ${load.shipper.verifiedSince}`
              )}
            </p>
          </div>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-[#64748B]">{pick('Dispatch Contact', 'ڈسپیچ رابطہ کار')}</dt>
              <dd className="font-semibold text-[#0F1E33] mt-0.5">
                {load.shipper.contactPerson}
              </dd>
            </div>

            <div>
              <dt className="text-[#64748B]">{pick('Contact Number', 'رابطہ نمبر')}</dt>
              <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums ltr-isolate inline-block">
                {load.shipper.phone}
              </dd>
            </div>

            <div>
              <dt className="text-[#64748B]">{pick('Headquarters', 'ہیڈکوارٹرز')}</dt>
              <dd className="font-semibold text-[#0F1E33] mt-0.5">
                {tCity(load.shipper.city, language)}, {pick('Pakistan', 'پاکستان')}
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
            <span className="text-[#64748B]">
              {pick('Sample Dispatches Logged', 'ریکارڈ شدہ شپمنٹس')}
            </span>
            <span className="font-mono font-semibold text-[#B47B14] tabular-nums">
              <span className="ltr-isolate">{load.shipper.completedShipments}</span>{' '}
              {pick('Loads', 'لوڈز')}
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
