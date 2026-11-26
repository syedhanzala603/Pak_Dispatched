import {useEffect, useRef, useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ImagePlus,
  Package,
  Trash2,
  Weight,
} from 'lucide-react';
import {Button, Card, Input, Select, Textarea} from '../../components/ui/index.js';
import {
  CARGO_CATEGORIES,
  SHIPPER_CITIES,
  TRUCK_REQUIREMENTS,
} from '../../data/shipperData.js';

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
  const {addLoad} = useOutletContext();

  const [form, setForm] = useState(INITIAL_FORM);
  const [cargoImage, setCargoImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [createdLoad, setCreatedLoad] = useState(null);
  const previewUrlRef = useRef(null);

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
  }

  function handleImageSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        cargoImage: 'Please select a valid image file (JPG, PNG, or WebP).',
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
    if (!form.pickupCity) nextErrors.pickupCity = 'Select a pickup city.';
    if (!form.deliveryCity) {
      nextErrors.deliveryCity = 'Select a delivery city.';
    } else if (form.pickupCity && form.pickupCity === form.deliveryCity) {
      nextErrors.deliveryCity = 'Delivery city must be different from pickup city.';
    }
    if (!form.cargoCategory) nextErrors.cargoCategory = 'Select a cargo category.';

    const weightNum = Number(form.cargoWeight);
    if (!form.cargoWeight || Number.isNaN(weightNum) || weightNum <= 0) {
      nextErrors.cargoWeight = 'Enter a valid cargo weight in tons (e.g. 12).';
    }

    if (!form.truckType) nextErrors.truckType = 'Select the truck type required.';
    if (!form.pickupDate) nextErrors.pickupDate = 'Choose a scheduled pickup date.';

    const budgetNum = Number(form.budgetPkr);
    if (!form.budgetPkr || Number.isNaN(budgetNum) || budgetNum < 5000) {
      nextErrors.budgetPkr = 'Enter an estimated freight budget in PKR (minimum 5,000).';
    }

    return nextErrors;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBannerError('Please complete all required shipment details before posting.');
      return;
    }

    const added = addLoad({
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
    setBannerError('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
            Post a Load
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Publish a new freight requirement to receive competitive bids from verified Pakistani
            carriers.
          </p>
        </div>
      </div>

      {createdLoad ? (
        <div
          role="status"
          className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 text-sm text-[#0F766E]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#0B1F3A]">
                Load {createdLoad.id} Published ({createdLoad.pickupCity} →{' '}
                {createdLoad.deliveryCity})
              </p>
              <p className="mt-0.5 text-[#475569]">
                {createdLoad.cargoWeight} Tons · {createdLoad.cargoCategory} · Budget PKR{' '}
                {Number(createdLoad.budgetPkr).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/my-loads')}
            >
              View My Loads
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/dashboard/shipper')}
            >
              Back to Overview
            </Button>
          </div>
        </div>
      ) : null}

      <Card padding="lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {bannerError ? (
            <div
              role="alert"
              className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{bannerError}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              id="load-pickup-city"
              label="Pickup City"
              required
              options={SHIPPER_CITIES}
              placeholder="Select origin city"
              value={form.pickupCity}
              onChange={(e) => updateField('pickupCity', e.target.value)}
              error={errors.pickupCity}
            />

            <Select
              id="load-delivery-city"
              label="Delivery City"
              required
              options={SHIPPER_CITIES}
              placeholder="Select destination city"
              value={form.deliveryCity}
              onChange={(e) => updateField('deliveryCity', e.target.value)}
              error={errors.deliveryCity}
            />

            <Select
              id="load-cargo-category"
              label="Cargo Category"
              required
              options={CARGO_CATEGORIES}
              placeholder="Select cargo type"
              value={form.cargoCategory}
              onChange={(e) => updateField('cargoCategory', e.target.value)}
              error={errors.cargoCategory}
            />

            <Input
              id="load-cargo-weight"
              type="number"
              min="0.5"
              step="0.5"
              label="Cargo Weight (Tons)"
              placeholder="e.g., 22"
              required
              leftIcon={Weight}
              value={form.cargoWeight}
              onChange={(e) => updateField('cargoWeight', e.target.value)}
              error={errors.cargoWeight}
            />

            <Select
              id="load-truck-type"
              label="Truck Type Required"
              required
              options={TRUCK_REQUIREMENTS}
              placeholder="Select required fleet vehicle"
              value={form.truckType}
              onChange={(e) => updateField('truckType', e.target.value)}
              error={errors.truckType}
            />

            <Input
              id="load-pickup-date"
              type="date"
              label="Pickup Date"
              required
              leftIcon={Calendar}
              value={form.pickupDate}
              onChange={(e) => updateField('pickupDate', e.target.value)}
              error={errors.pickupDate}
            />

            <div className="md:col-span-2">
              <Input
                id="load-budget"
                type="number"
                min="5000"
                step="500"
                label="Target Freight Budget (PKR)"
                placeholder="e.g., 185000"
                required
                leftIcon={Package}
                hint="Verified carriers will submit competitive PKR bids around your target budget."
                value={form.budgetPkr}
                onChange={(e) => updateField('budgetPkr', e.target.value)}
                error={errors.budgetPkr}
              />
            </div>

            <div className="md:col-span-2">
              <Textarea
                id="load-instructions"
                label="Additional Instructions"
                rows={3}
                placeholder="Mention loading bay hours, tarpaulin or container seal requirements, or special handling instructions..."
                value={form.instructions}
                onChange={(e) => updateField('instructions', e.target.value)}
              />
            </div>

            {/* Optional Cargo Image Upload UI */}
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-[#0B1F3A] mb-1.5">
                Cargo Photo (Optional)
              </p>

              {!cargoImage ? (
                <label
                  htmlFor="cargo-image-upload"
                  className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] hover:border-[#94A3B8] p-5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="h-11 w-11 rounded-lg bg-white border border-[#E2E8F0] text-[#0B1F3A] flex items-center justify-center shrink-0">
                      <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#0B1F3A]">
                        Upload cargo or packaging photo
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        JPG, PNG, or WebP · Helps carriers estimate strapping &amp; deck space
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center min-h-[38px] px-4 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0B1F3A] whitespace-nowrap shrink-0">
                    Choose File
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
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={cargoImage.previewUrl}
                      alt="Cargo preview"
                      className="h-16 w-20 rounded-lg object-cover border border-[#E2E8F0] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {cargoImage.name}
                      </p>
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        {cargoImage.sizeKb} KB · Ready for preview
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
                    Remove
                  </Button>
                </div>
              )}

              {errors.cargoImage ? (
                <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                  {errors.cargoImage}
                </p>
              ) : null}
            </div>
          </div>

          <div className="pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setForm(INITIAL_FORM);
                handleRemoveImage();
                setErrors({});
                setBannerError('');
              }}
            >
              Reset Form
            </Button>
            <Button type="submit" variant="accent" size="lg" rightIcon={ArrowRight}>
              Publish Load to Network
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
