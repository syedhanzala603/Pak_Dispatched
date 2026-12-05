import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AlertCircle, ArrowRight, RotateCcw, Search} from 'lucide-react';
import {Button, Card, CardGridSkeleton, Select} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';
import {useLanguage} from '../context/LanguageContext.jsx';
import {
  getCargoCategoryOptions,
  getShipperCityOptions,
  getTruckRequirementOptions,
  tCargoCategory,
  tRoute,
  tStatus,
  tTruckType,
} from '../i18n/domainLabels.js';
import {apiFetch} from '../lib/api.ts';

export function PublicFindLoadsPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
  const {language, pick} = useLanguage();
  const isShipper = user?.accountType === 'shipper';
  const [loads, setLoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [truckInput, setTruckInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [applied, setApplied] = useState({city: '', truckType: '', cargoCategory: ''});
  const [isSearching, setIsSearching] = useState(false);
  const timerRef = useRef(null);

  const cityOptions = getShipperCityOptions(language);
  const truckOptions = getTruckRequirementOptions(language);
  const categoryOptions = getCargoCategoryOptions(language);

  async function loadMarketplace() {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/api/loads');
      setLoads(Array.isArray(data?.loads) ? data.loads : []);
    } catch (err) {
      setFetchError(
        err.message ||
          pick(
            'Unable to load open freight postings right now.',
            'اس وقت دستیاب فریٹ لوڈز لوڈ نہیں ہو سکے۔'
          )
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMarketplace();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function runFilter(nextFilters) {
    setIsSearching(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setApplied(nextFilters);
      setIsSearching(false);
    }, 180);
  }

  function handleSearch(event) {
    event.preventDefault();
    runFilter({
      city: cityInput,
      truckType: truckInput,
      cargoCategory: categoryInput,
    });
  }

  function handleReset() {
    setCityInput('');
    setTruckInput('');
    setCategoryInput('');
    runFilter({city: '', truckType: '', cargoCategory: ''});
  }

  const filteredLoads = loads.filter((load) => {
    const matchCity =
      !applied.city ||
      load.pickupCity === applied.city ||
      load.deliveryCity === applied.city;
    const matchTruck = !applied.truckType || load.truckType === applied.truckType;
    const matchCategory =
      !applied.cargoCategory || load.cargoCategory === applied.cargoCategory;
    return matchCity && matchTruck && matchCategory;
  });

  const hasFilters = Boolean(
    applied.city || applied.truckType || applied.cargoCategory
  );

  return (
    <section className="py-10 lg:py-14 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="font-display text-xs font-semibold text-[#B47B14]">
              {pick('Freight Load Board', 'فریٹ لوڈ بورڈ')}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
              {pick(
                'Available Freight Loads Across Pakistan',
                'پاکستان بھر میں دستیاب فریٹ لوڈز'
              )}
            </h1>
            <p className="mt-1.5 text-sm text-[#475569] max-w-2xl">
              {pick(
                'Review active commercial truckload postings across Karachi, Lahore, Islamabad, Faisalabad, Multan, and Hyderabad.',
                'کراچی، لاہور، اسلام آباد، فیصل آباد، ملتان اور حیدرآباد کے درمیان فعال تجارتی ٹرک لوڈز کا جائزہ لیں۔'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isShipper ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/dashboard/shipper')}
                >
                  {pick('Shipper Dashboard', 'شپر ڈیش بورڈ')}
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/dashboard/shipper/post-load')}
                >
                  {pick('Post a Load', 'لوڈ پوسٹ کریں')}
                </Button>
              </>
            ) : (
              <Button
                variant="accent"
                size="sm"
                rightIcon={ArrowRight}
                onClick={() => navigate('/dashboard/carrier/find-loads')}
              >
                {pick('Open Carrier Board', 'کیریئر لوڈ بورڈ کھولیں')}
              </Button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <Card padding="md" surface="white">
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-3">
              <Select
                id="public-filter-city"
                label={pick('City', 'شہر')}
                options={cityOptions}
                placeholder={pick('All Cities', 'تمام شہر')}
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-4">
              <Select
                id="public-filter-truck"
                label={pick('Truck Type', 'ٹرک کی قسم')}
                options={truckOptions}
                placeholder={pick('All Truck Types', 'تمام ٹرک اقسام')}
                value={truckInput}
                onChange={(e) => setTruckInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-3">
              <Select
                id="public-filter-category"
                label={pick('Cargo Category', 'کارگو کی قسم')}
                options={categoryOptions}
                placeholder={pick('All Categories', 'تمام اقسام')}
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Button type="submit" variant="primary" fullWidth leftIcon={Search}>
                {pick('Search', 'تلاش کریں')}
              </Button>
              {hasFilters || cityInput || truckInput || categoryInput ? (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={pick('Reset load filters', 'فلٹرز صاف کریں')}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F4F6F8] inline-flex items-center justify-center text-[#475569] hover:text-[#0B192C] cursor-pointer shrink-0 transition-all duration-150 active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </form>
        </Card>

        {fetchError ? (
          <Card padding="lg" surface="white" className="text-center">
            <div className="mx-auto h-10 w-10 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-center justify-center mb-3">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              {pick('Unable to Load Freight Postings', 'لوڈز حاصل کرنے میں دشواری')}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">{fetchError}</p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={loadMarketplace}>
                {pick('Retry', 'دوبارہ کوشش کریں')}
              </Button>
            </div>
          </Card>
        ) : null}

        {/* Results */}
        {loading || isSearching ? (
          <CardGridSkeleton count={4} />
        ) : !fetchError && filteredLoads.length === 0 ? (
          <Card padding="lg" surface="white" className="text-center">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              {pick('No loads match your current filters', 'آپ کے منتخب کردہ فلٹرز کے مطابق کوئی لوڈ نہیں ملا')}
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              {pick(
                'Reset your city, truck type, or category filter to view all open corridors.',
                'تمام دستیاب لوڈز دیکھنے کے لیے شہر، ٹرک یا کارگو کا فلٹر صاف کریں۔'
              )}
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleReset}>
                {pick('Show All Loads', 'تمام لوڈز دکھائیں')}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredLoads.map((load) => (
              <Card key={load.id} hoverable padding="md" surface="white" className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] text-xs">
                    <span className="font-mono font-semibold text-[#475569] tabular-nums">
                      <span className="ltr-isolate">{load.id}</span> · {load.shipper.businessName}
                    </span>
                    <span className="font-semibold text-[#B45309]">
                      {tStatus('Open for Bids', language)}
                    </span>
                  </div>

                  <h2 className="mt-3.5 font-display text-lg font-bold text-[#0B192C]">
                    {tRoute(`${load.pickupCity} -> ${load.deliveryCity}`, language)}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">{load.highway}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div>
                      <dt className="text-[#64748B]">{pick('Cargo Category', 'کارگو کی نوعیت')}</dt>
                      <dd className="font-semibold text-[#0F1E33] mt-0.5">
                        {tCargoCategory(load.cargoCategory, language)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{pick('Cargo Weight', 'وزن')}</dt>
                      <dd className="font-mono font-bold text-[#0F1E33] mt-0.5 tabular-nums">
                        {load.cargoWeight} {pick('Tons', 'ٹن')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{pick('Equipment', 'مطلوبہ گاڑی')}</dt>
                      <dd className="font-medium text-[#475569] mt-0.5 truncate">
                        {tTruckType(load.truckType, language)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{pick('Scheduled Pickup', 'طے شدہ پک اپ')}</dt>
                      <dd className="font-mono text-[#475569] mt-0.5 tabular-nums ltr-isolate">
                        {load.pickupDate}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#64748B]">{pick('Target Budget', 'ہدف شدہ بجٹ')}</p>
                    <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums ltr-isolate">
                      PKR {load.budgetPkr.toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="accent"
                    size="sm"
                    rightIcon={ArrowRight}
                    onClick={() =>
                      navigate(
                        isShipper
                          ? `/shipments/${load.id}`
                          : `/dashboard/carrier/loads/${load.id}`
                      )
                    }
                  >
                    {isShipper
                      ? pick('View Details', 'تفصیلات دیکھیں')
                      : pick('View & Bid', 'دیکھیں اور بولی لگائیں')}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
