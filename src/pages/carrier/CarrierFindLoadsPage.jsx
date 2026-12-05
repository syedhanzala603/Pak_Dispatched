import {useEffect, useRef, useState} from 'react';
import {useNavigate, useOutletContext, useSearchParams} from 'react-router-dom';
import {ArrowRight, RotateCcw, Search} from 'lucide-react';
import {Button, Card, CardGridSkeleton, Select} from '../../components/ui/index.js';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {
  getCargoCategoryOptions,
  getShipperCityOptions,
  getTruckRequirementOptions,
  tCargoCategory,
  tCity,
  tTruckType,
} from '../../i18n/domainLabels.js';

export function CarrierFindLoadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {language, pick} = useLanguage();
  const {marketplaceLoads, myBids} = useOutletContext();

  const [keywordQuery, setKeywordQuery] = useState(() => searchParams.get('q') || '');
  const [cityInput, setCityInput] = useState('');
  const [truckInput, setTruckInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const timerRef = useRef(null);

  const [appliedFilters, setAppliedFilters] = useState({
    city: '',
    truckType: '',
    cargoCategory: '',
  });

  const cityOptions = getShipperCityOptions(language);
  const truckOptions = getTruckRequirementOptions(language);
  const cargoOptions = getCargoCategoryOptions(language);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setKeywordQuery(qParam);
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function runFilter(nextFilters) {
    setIsSearching(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setAppliedFilters(nextFilters);
      setIsSearching(false);
    }, 220);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    runFilter({
      city: cityInput,
      truckType: truckInput,
      cargoCategory: categoryInput,
    });
  }

  function handleResetFilters() {
    setCityInput('');
    setTruckInput('');
    setCategoryInput('');
    setKeywordQuery('');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
    runFilter({city: '', truckType: '', cargoCategory: ''});
  }

  const normalizedKeyword = keywordQuery.trim().toLowerCase();

  const filteredLoads = marketplaceLoads.filter((load) => {
    const matchesCity =
      !appliedFilters.city ||
      load.pickupCity === appliedFilters.city ||
      load.deliveryCity === appliedFilters.city;
    const matchesTruck =
      !appliedFilters.truckType || load.truckType === appliedFilters.truckType;
    const matchesCategory =
      !appliedFilters.cargoCategory ||
      load.cargoCategory === appliedFilters.cargoCategory;
    const matchesKeyword =
      !normalizedKeyword ||
      load.id.toLowerCase().includes(normalizedKeyword) ||
      load.pickupCity.toLowerCase().includes(normalizedKeyword) ||
      load.deliveryCity.toLowerCase().includes(normalizedKeyword) ||
      load.cargoCategory.toLowerCase().includes(normalizedKeyword) ||
      load.truckType.toLowerCase().includes(normalizedKeyword) ||
      load.shipper.businessName.toLowerCase().includes(normalizedKeyword);
    return matchesCity && matchesTruck && matchesCategory && matchesKeyword;
  });

  const hasActiveFilter =
    Boolean(appliedFilters.city) ||
    Boolean(appliedFilters.truckType) ||
    Boolean(appliedFilters.cargoCategory) ||
    Boolean(normalizedKeyword);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('Find Loads', 'لوڈز تلاش کریں')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              'Browse open shipper freight postings across Pakistan and place direct PKR bids.',
              'پاکستان بھر سے شپرز کے کھلے کارگو لوڈز دیکھیں اور براہ راست PKR بولیاں لگائیں۔'
            )}
          </p>
        </div>

        <p className="font-mono text-xs font-semibold text-[#B47B14] tabular-nums whitespace-nowrap shrink-0">
          {pick(
            `${filteredLoads.length} of ${marketplaceLoads.length} Loads Shown`,
            `${marketplaceLoads.length} میں سے ${filteredLoads.length} لوڈز دکھائے جا رہے ہیں`
          )}
        </p>
      </div>

      {/* Filter Bar */}
      <Card padding="md">
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3">
            <Select
              id="filter-city"
              label={pick('City (Origin or Destination)', 'شہر (روانگی یا منزل)')}
              options={cityOptions}
              placeholder={pick('All Pakistan Cities', 'پاکستان کے تمام شہر')}
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-4">
            <Select
              id="filter-truck-type"
              label={pick('Truck Type', 'ٹرک کی قسم')}
              options={truckOptions}
              placeholder={pick('All Truck Types', 'تمام ٹرک اقسام')}
              value={truckInput}
              onChange={(e) => setTruckInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              id="filter-cargo-category"
              label={pick('Cargo Category', 'کارگو کی قسم')}
              options={cargoOptions}
              placeholder={pick('All Categories', 'تمام اقسام')}
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <Button type="submit" variant="accent" fullWidth leftIcon={Search}>
              {pick('Search', 'تلاش کریں')}
            </Button>
            {hasActiveFilter || cityInput || truckInput || categoryInput ? (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label={pick('Reset filters', 'فلٹرز صاف کریں')}
                title={pick('Reset filters', 'فلٹرز صاف کریں')}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F4F6F8] inline-flex items-center justify-center text-[#475569] hover:text-[#0B192C] transition-all duration-150 active:scale-[0.98] cursor-pointer shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </form>

        {normalizedKeyword ? (
          <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3 text-xs">
            <span className="text-[#475569]">
              {pick('Showing matches for', 'تلاش کے نتائج برائے')}{' '}
              <strong className="font-mono text-[#0B192C]">&ldquo;{keywordQuery}&rdquo;</strong>
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#B47B14] hover:text-[#0B192C] cursor-pointer"
            >
              {pick('Clear Search', 'تلاش صاف کریں')}
            </button>
          </div>
        ) : null}
      </Card>

      {/* Results with Loading Skeleton & Empty States */}
      {isSearching ? (
        <CardGridSkeleton count={4} />
      ) : filteredLoads.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#0B192C]">
            {pick('No loads match these corridor filters', 'ان فلٹرز کے مطابق کوئی لوڈ نہیں ملا')}
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            {pick(
              'Reset your city, truck type, or cargo category filter to view all open loads.',
              'تمام کھلے لوڈز دیکھنے کے لیے شہر، ٹرک یا کارگو کا فلٹر صاف کریں۔'
            )}
          </p>
          <div className="mt-5">
            <Button variant="primary" size="sm" onClick={handleResetFilters}>
              {pick('Show All Available Loads', 'تمام دستیاب لوڈز دکھائیں')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLoads.map((load) => {
            const existingBid = myBids.find((b) => b.loadId === load.id);

            return (
              <Card key={load.id} hoverable padding="md" className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                    <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
                      <span className="ltr-isolate">{load.id}</span> · {load.shipper.businessName}
                    </span>
                    {existingBid ? (
                      <span className="font-mono text-xs font-semibold text-[#0F766E]">
                        {pick('Bid Sent', 'بولی بھیج دی گئی')}{' '}
                        <span className="ltr-isolate">
                          (PKR {existingBid.offeredPricePkr.toLocaleString()})
                        </span>
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#B47B14]">
                        {pick('Open for Bids', 'بولیوں کے لیے کھلا')}
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5">
                    <h2 className="font-display text-lg font-bold text-[#0B192C]">
                      {tCity(load.pickupCity, language)} {language === 'ur' ? '←' : '→'}{' '}
                      {tCity(load.deliveryCity, language)}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#64748B]">{load.highway}</p>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                    <div>
                      <dt className="text-[#64748B]">{pick('Cargo Type', 'کارگو کی قسم')}</dt>
                      <dd className="font-semibold text-[#0F1E33] mt-0.5">
                        {tCargoCategory(load.cargoCategory, language)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[#64748B]">{pick('Weight', 'وزن')}</dt>
                      <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                        <span className="ltr-isolate">
                          {load.cargoWeight} {pick('Tons', 'ٹن')}
                        </span>
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[#64748B]">{pick('Required Truck', 'مطلوبہ ٹرک')}</dt>
                      <dd className="font-semibold text-[#0F1E33] mt-0.5">
                        {tTruckType(load.truckType, language)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[#64748B]">{pick('Pickup Date', 'پک اپ کی تاریخ')}</dt>
                      <dd className="font-mono font-semibold text-[#0F1E33] mt-0.5 tabular-nums ltr-isolate inline-block">
                        {load.pickupDate}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#64748B]">{pick('Offered Budget', 'پیش کردہ بجٹ')}</p>
                    <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      PKR {load.budgetPkr.toLocaleString()}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={ArrowRight}
                    onClick={() => navigate(`/dashboard/carrier/loads/${load.id}`)}
                  >
                    {pick('View Details', 'تفصیلات دیکھیں')}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
