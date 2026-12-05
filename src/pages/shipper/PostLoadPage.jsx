import {useEffect, useRef, useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {AlertCircle, ArrowRight, CheckCircle2, ImagePlus, Sparkles, Trash2} from 'lucide-react';
import {Button, Card, Input, Select, Textarea} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {
  getCargoCategoryOptions,
  getShipperCityOptions,
  getTruckRequirementOptions,
  tCargoCategory,
  tCity,
} from '../../i18n/domainLabels.js';
import {apiFetch} from '../../lib/api.ts';

const INITIAL_FORM = {
  pickupCity: '',
  deliveryCity: '',
  cargoCategory: '',
  cargoWeight: '',
  truckType: '',
  pickupDate: '2026-11-28',
  budgetPkr: '',
  instructions: '',
};

export function PostLoadPage() {
  const navigate = useNavigate();
  const {language, pick} = useLanguage();
  const {addLoad} = useOutletContext();

  const [form, setForm] = useState(INITIAL_FORM);
  const [cargoImage, setCargoImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdLoad, setCreatedLoad] = useState(null);
  const [estimatingRate, setEstimatingRate] = useState(false);
  const [rateEstimate, setRateEstimate] = useState(null);
  const [estimateError, setEstimateError] = useState('');
  const previewUrlRef = useRef(null);

  const cityOptions = getShipperCityOptions(language);
  const cargoOptions = getCargoCategoryOptions(language);
  const truckOptions = getTruckRequirementOptions(language);

  useEffect(() => {
    previewUrlRef.current = cargoImage?.previewUrl || null;
  }, [cargoImage]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) {
      setErrors((prev) => ({...prev, [field]: ''}));
    }
    if (bannerError) setBannerError('');
    if (createdLoad) setCreatedLoad(null);
    if (
      field === 'pickupCity' ||
      field === 'deliveryCity' ||
      field === 'cargoCategory' ||
      field === 'cargoWeight' ||
      field === 'truckType'
    ) {
      setRateEstimate(null);
      setEstimateError('');
    }
  }

  async function handleEstimateRate() {
    setEstimateError('');
    const missing = [];
    if (!form.pickupCity) missing.push(pick('Pickup City', 'پک اپ کا شہر'));
    if (!form.deliveryCity) missing.push(pick('Delivery City', 'ڈیلیوری کا شہر'));
    if (!form.cargoCategory) missing.push(pick('Cargo Category', 'کارگو کی قسم'));
    if (!form.truckType) missing.push(pick('Truck Type', 'ٹرک کی قسم'));
    const weightNum = Number(form.cargoWeight);
    if (!form.cargoWeight || Number.isNaN(weightNum) || weightNum <= 0) {
      missing.push(pick('Cargo Weight (Tons)', 'کارگو کا وزن (ٹن)'));
    }

    if (missing.length > 0) {
      setEstimateError(
        pick(
          `Select ${missing.join(', ')} before estimating a rate.`,
          `کرایہ کا اندازہ لگانے سے پہلے ${missing.join('، ')} منتخب کریں۔`
        )
      );
      return;
    }
    if (form.pickupCity === form.deliveryCity) {
      setEstimateError(
        pick(
          'Pickup City and Delivery City must be different.',
          'پک اپ اور ڈیلیوری کا شہر مختلف ہونا ضروری ہے۔'
        )
      );
      return;
    }

    setEstimatingRate(true);
    try {
      const data = await apiFetch('/api/ai/estimate-rate', {
        method: 'POST',
        body: JSON.stringify({
          pickupCity: form.pickupCity,
          deliveryCity: form.deliveryCity,
          cargoCategory: form.cargoCategory,
          cargoWeight: weightNum,
          truckType: form.truckType,
        }),
      });
      setRateEstimate(data.estimate || null);
    } catch (error) {
      setEstimateError(
        error instanceof Error
          ? error.message
          : pick('Unable to estimate freight rate right now.', 'اس وقت کرایہ کا اندازہ نہیں لگایا جا سکا۔')
      );
    } finally {
      setEstimatingRate(false);
    }
  }

  function handleImageSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        cargoImage: pick(
          'Please select a valid image file (JPG, PNG, or WebP).',
          'براہ کرم درست تصویری فائل (JPG، PNG یا WebP) منتخب کریں۔'
        ),
      }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setCargoImage({
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      previewUrl,
    });
    if (errors.cargoImage) {
      setErrors((prev) => ({...prev, cargoImage: ''}));
    }
  }

  function handleRemoveImage() {
    if (cargoImage?.previewUrl) {
      URL.revokeObjectURL(cargoImage.previewUrl);
    }
    setCargoImage(null);
  }

  function validate() {
    const nextErrors = {};
    if (!form.pickupCity) nextErrors.pickupCity = pick('Select a pickup city.', 'پک اپ کا شہر منتخب کریں۔');
    if (!form.deliveryCity) {
      nextErrors.deliveryCity = pick('Select a delivery city.', 'ڈیلیوری کا شہر منتخب کریں۔');
    } else if (form.pickupCity && form.pickupCity === form.deliveryCity) {
      nextErrors.deliveryCity = pick(
        'Delivery city must be different from pickup city.',
        'ڈیلیوری کا شہر پک اپ کے شہر سے مختلف ہونا چاہیے۔'
      );
    }
    if (!form.cargoCategory) nextErrors.cargoCategory = pick('Select a cargo category.', 'کارگو کی قسم منتخب کریں۔');

    const weightNum = Number(form.cargoWeight);
    if (!form.cargoWeight || Number.isNaN(weightNum) || weightNum <= 0) {
      nextErrors.cargoWeight = pick(
        'Enter a valid cargo weight in tons (e.g. 12).',
        'ٹن میں درست وزن درج کریں (مثلاً 12)۔'
      );
    }

    if (!form.truckType) nextErrors.truckType = pick('Select the truck type required.', 'مطلوبہ ٹرک کی قسم منتخب کریں۔');
    if (!form.pickupDate) nextErrors.pickupDate = pick('Choose a scheduled pickup date.', 'پک اپ کی تاریخ منتخب کریں۔');

    const budgetNum = Number(form.budgetPkr);
    if (!form.budgetPkr || Number.isNaN(budgetNum) || budgetNum < 5000) {
      nextErrors.budgetPkr = pick(
        'Enter an estimated freight budget in PKR (minimum 5,000).',
        'روپوں میں متوقع بجٹ درج کریں (کم از کم 5,000)۔'
      );
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBannerError(
        pick(
          'Please complete all required shipment details before posting.',
          'پوسٹ کرنے سے پہلے تمام ضروری شپمنٹ تفصیلات مکمل کریں۔'
        )
      );
      return;
    }

    setSubmitting(true);
    setBannerError('');
    try {
      const added = await addLoad({
        pickupCity: form.pickupCity,
        deliveryCity: form.deliveryCity,
        cargoCategory: form.cargoCategory,
        cargoWeight: Number(form.cargoWeight),
        truckType: form.truckType,
        pickupDate: form.pickupDate,
        budgetPkr: Number(form.budgetPkr),
        instructions: form.instructions.trim() || 'Standard loading dock terms.',
        cargoImageName: cargoImage?.name || null,
      });

      setCreatedLoad(added);
      setForm(INITIAL_FORM);
      handleRemoveImage();
      setErrors({});
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : pick('Unable to publish load.', 'لوڈ پوسٹ نہیں ہو سکا۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
          {pick('Post a Load', 'نیا لوڈ پوسٹ کریں')}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {pick(
            'Publish a freight requirement to receive competitive PKR bids from carrier operators.',
            'کیریئر آپریٹرز سے مناسب PKR بولیاں حاصل کرنے کے لیے مال برداری کی ضرورت شائع کریں۔'
          )}
        </p>
      </div>

      {createdLoad ? (
        <div
          role="status"
          className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pd-enter"
        >
          <div className="flex items-start gap-3 text-sm text-[#0F766E]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#0B192C]">
                {pick('Load', 'لوڈ')} <span className="ltr-isolate">{createdLoad.id}</span>{' '}
                {pick('Published', 'شائع ہو گیا')} ({tCity(createdLoad.pickupCity, language)}{' '}
                {language === 'ur' ? '←' : '→'} {tCity(createdLoad.deliveryCity, language)})
              </p>
              <p className="mt-0.5 text-[#475569]">
                <span className="ltr-isolate">{createdLoad.cargoWeight}</span> {pick('Tons', 'ٹن')} ·{' '}
                {tCargoCategory(createdLoad.cargoCategory, language)} · {pick('Budget', 'بجٹ')}{' '}
                <span className="ltr-isolate">PKR {Number(createdLoad.budgetPkr).toLocaleString()}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/my-loads')}
            >
              {pick('View My Loads', 'میرے لوڈز دیکھیں')}
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => navigate('/dashboard/shipper')}
            >
              {pick('Back to Overview', 'خلاصے پر واپس')}
            </Button>
          </div>
        </div>
      ) : null}

      <Card padding="lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {bannerError ? (
            <div
              role="alert"
              className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C] animate-pd-enter"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{bannerError}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Select
              id="load-pickup-city"
              label={pick('Pickup City', 'پک اپ کا شہر')}
              required
              options={cityOptions}
              placeholder={pick('Select origin city', 'روانگی کا شہر منتخب کریں')}
              value={form.pickupCity}
              onChange={(e) => updateField('pickupCity', e.target.value)}
              error={errors.pickupCity}
            />

            <Select
              id="load-delivery-city"
              label={pick('Delivery City', 'ڈیلیوری کا شہر')}
              required
              options={cityOptions}
              placeholder={pick('Select destination city', 'منزل کا شہر منتخب کریں')}
              value={form.deliveryCity}
              onChange={(e) => updateField('deliveryCity', e.target.value)}
              error={errors.deliveryCity}
            />

            <Select
              id="load-cargo-category"
              label={pick('Cargo Category', 'کارگو کی قسم')}
              required
              options={cargoOptions}
              placeholder={pick('Select cargo type', 'سامان کی قسم منتخب کریں')}
              value={form.cargoCategory}
              onChange={(e) => updateField('cargoCategory', e.target.value)}
              error={errors.cargoCategory}
            />

            <Input
              id="load-cargo-weight"
              type="number"
              dir="ltr"
              min="0.5"
              step="0.5"
              label={pick('Cargo Weight (Tons)', 'کارگو کا وزن (ٹن)')}
              placeholder="e.g., 22"
              required
              value={form.cargoWeight}
              onChange={(e) => updateField('cargoWeight', e.target.value)}
              error={errors.cargoWeight}
            />

            <Select
              id="load-truck-type"
              label={pick('Truck Type Required', 'مطلوبہ ٹرک کی قسم')}
              required
              options={truckOptions}
              placeholder={pick('Select required fleet vehicle', 'مطلوبہ ٹرک منتخب کریں')}
              value={form.truckType}
              onChange={(e) => updateField('truckType', e.target.value)}
              error={errors.truckType}
            />

            <Input
              id="load-pickup-date"
              type="date"
              dir="ltr"
              label={pick('Pickup Date', 'پک اپ کی تاریخ')}
              required
              value={form.pickupDate}
              onChange={(e) => updateField('pickupDate', e.target.value)}
              error={errors.pickupDate}
            />

            <div className="md:col-span-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <Input
                    id="load-budget"
                    type="number"
                    dir="ltr"
                    min="5000"
                    step="500"
                    label={pick('Target Freight Budget (PKR)', 'ہدف مال برداری بجٹ (PKR)')}
                    placeholder="e.g., 185000"
                    required
                    hint={pick(
                      'Carrier operators submit PKR bids aligned with your target budget.',
                      'کیریئر آپریٹرز آپ کے بجٹ کے مطابق PKR میں بولیاں جمع کرواتے ہیں۔'
                    )}
                    value={form.budgetPkr}
                    onChange={(e) => updateField('budgetPkr', e.target.value)}
                    error={errors.budgetPkr}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  leftIcon={Sparkles}
                  disabled={estimatingRate}
                  onClick={handleEstimateRate}
                  className="shrink-0 sm:mb-[22px] border-[#E0A82E] bg-[#FEF9EC] text-[#0B192C] hover:bg-[#FDE68A]/50"
                >
                  {estimatingRate
                    ? pick('Analyzing Route & Diesel...', 'روٹ اور ڈیزل لاگت کا تجزیہ جاری ہے...')
                    : pick('Estimate Fair Rate with AI', 'AI سے مناسب کرایہ معلوم کریں')}
                </Button>
              </div>

              {estimateError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#B91C1C] animate-pd-enter"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{estimateError}</span>
                </div>
              ) : null}

              {rateEstimate ? (
                <div className="rounded-xl border border-[#E0A82E] bg-[#FEF9EC]/70 p-4 space-y-3 shadow-[0_1px_3px_rgba(11,25,44,0.04)] animate-pd-enter">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B47B14]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {pick('AI Market Freight Benchmark', 'AI مارکیٹ کرایہ کا معیار')} (
                          {tCity(form.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                          {tCity(form.deliveryCity, language)})
                        </span>
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-[#0B192C] font-mono tabular-nums ltr-isolate inline-block">
                        PKR {Number(rateEstimate.recommendedMinPkr).toLocaleString()} –{' '}
                        {Number(rateEstimate.recommendedMaxPkr).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() =>
                        updateField('budgetPkr', String(rateEstimate.suggestedTargetPkr))
                      }
                    >
                      {pick('Use Suggested', 'تجویز کردہ استعمال کریں')}{' '}
                      <span className="ltr-isolate">
                        PKR {Number(rateEstimate.suggestedTargetPkr).toLocaleString()}
                      </span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#0F1E33] bg-white/80 rounded-lg border border-[#E2E8F0] p-3">
                    <div>
                      <span className="text-[#64748B] font-semibold">
                        {pick('Est. Distance:', 'متوقع فاصلہ:')}{' '}
                      </span>
                      <span className="font-mono font-bold tabular-nums ltr-isolate">
                        ~{Number(rateEstimate.estimatedDistanceKm).toLocaleString()} km
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] font-semibold">
                        {pick('Est. Transit:', 'متوقع وقت:')}{' '}
                      </span>
                      <span className="font-semibold ltr-isolate">{rateEstimate.estimatedTransitTime}</span>
                    </div>
                    <div className="sm:col-span-2 text-[#475569]">
                      <span className="font-semibold text-[#0B192C]">
                        {pick('Corridor & Tolls:', 'کوریڈور اور ٹولز:')}{' '}
                      </span>
                      {rateEstimate.fuelAndTollNotes}
                    </div>
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">
                    {rateEstimate.pricingRationale}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <Textarea
                id="load-instructions"
                label={pick('Additional Instructions', 'اضافی ہدایات')}
                rows={3}
                placeholder={pick(
                  'Mention loading bay hours, tarpaulin or container seal requirements, or special handling instructions...',
                  'لوڈنگ بے کے اوقات، ترپال یا کنٹینر سیل کی ضروریات، یا خاص احتیاطی ہدایات تحریر کریں...'
                )}
                value={form.instructions}
                onChange={(e) => updateField('instructions', e.target.value)}
              />
            </div>

            {/* Optional Cargo Image Upload UI */}
            <div className="md:col-span-2">
              <p className="text-[13px] font-semibold text-[#1E293B] mb-1.5">
                {pick('Cargo Photo (Optional)', 'کارگو کی تصویر (اختیاری)')}
              </p>

              {!cargoImage ? (
                <label
                  htmlFor="cargo-image-upload"
                  className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6F8] hover:bg-[#EEF2F6] hover:border-[#0B192C]/40 p-4 cursor-pointer transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0B192C]">
                        {pick('Upload cargo or packaging photo', 'کارگو یا پیکنگ کی تصویر اپ لوڈ کریں')}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {pick(
                          'JPG, PNG, or WebP · Helps carriers estimate strapping & deck space',
                          'JPG، PNG یا WebP · کیریئرز کو جگہ اور لوڈنگ کا اندازہ لگانے میں مدد دیتی ہے'
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center min-h-[36px] px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F1E33] whitespace-nowrap shrink-0">
                    {pick('Choose File', 'فائل منتخب کریں')}
                  </span>
                  <input
                    id="cargo-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pd-enter">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={cargoImage.previewUrl}
                      alt={pick('Cargo preview', 'کارگو پیش نظارہ')}
                      className="h-14 w-18 rounded-lg object-cover border border-[#D8E0E8] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B192C] truncate">
                        {cargoImage.name}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        <span className="ltr-isolate">{cargoImage.sizeKb} KB</span> ·{' '}
                        {pick('Ready for preview', 'پیش نظارہ کے لیے تیار')}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={Trash2}
                    onClick={handleRemoveImage}
                  >
                    {pick('Remove', 'ہٹائیں')}
                  </Button>
                </div>
              )}

              {errors.cargoImage ? (
                <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                  {errors.cargoImage}
                </p>
              ) : null}
            </div>
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setForm(INITIAL_FORM);
                handleRemoveImage();
                setErrors({});
                setBannerError('');
                setRateEstimate(null);
                setEstimateError('');
              }}
            >
              {pick('Reset Form', 'فارم صاف کریں')}
            </Button>
            <Button
              type="submit"
              variant="accent"
              size="lg"
              disabled={submitting}
              rightIcon={ArrowRight}
            >
              {submitting
                ? pick('Publishing Load...', 'لوڈ شائع ہو رہا ہے...')
                : pick('Publish Load', 'لوڈ شائع کریں')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
