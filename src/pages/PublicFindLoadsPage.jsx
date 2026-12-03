import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AlertCircle, ArrowRight, RotateCcw, Search} from 'lucide-react';
import {Button, Card, CardGridSkeleton, Select} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';
import {
  CARGO_CATEGORIES,
  SHIPPER_CITIES,
  TRUCK_REQUIREMENTS,
} from '../data/shipperData.js';
import {apiFetch} from '../lib/api.ts';

export function PublicFindLoadsPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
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

  async function loadMarketplace() {
    setLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch('/api/loads');
      setLoads(Array.isArray(data?.loads) ? data.loads : []);
    } catch (err) {
      setFetchError(err.message || 'Unable to load open freight postings right now.');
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
              Freight Load Board
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
              Available Freight Loads Across Pakistan
            </h1>
            <p className="mt-1.5 text-sm text-[#475569] max-w-2xl">
              Review active commercial truckload postings across Karachi, Lahore, Islamabad,
              Faisalabad, Multan, and Hyderabad.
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
                  Shipper Dashboard
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/dashboard/shipper/post-load')}
                >
                  Post a Load
                </Button>
              </>
            ) : (
              <Button
                variant="accent"
                size="sm"
                rightIcon={ArrowRight}
                onClick={() => navigate('/dashboard/carrier/find-loads')}
              >
                Open Carrier Board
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
                label="City"
                options={SHIPPER_CITIES}
                placeholder="All Cities"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-4">
              <Select
                id="public-filter-truck"
                label="Truck Type"
                options={TRUCK_REQUIREMENTS}
                placeholder="All Truck Types"
                value={truckInput}
                onChange={(e) => setTruckInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-3">
              <Select
                id="public-filter-category"
                label="Cargo Category"
                options={CARGO_CATEGORIES}
                placeholder="All Categories"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Button type="submit" variant="primary" fullWidth leftIcon={Search}>
                Search
              </Button>
              {hasFilters || cityInput || truckInput || categoryInput ? (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset load filters"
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
              Unable to Load Freight Postings
            </h2>
            <p className="mt-1 text-sm text-[#475569]">{fetchError}</p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={loadMarketplace}>
                Retry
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
              No loads match your current filters
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Reset your city, truck type, or category filter to view all open corridors.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleReset}>
                Show All Loads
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
                      {load.id} · {load.shipper.businessName}
                    </span>
                    <span className="font-semibold text-[#B45309]">Open for Bids</span>
                  </div>

                  <h2 className="mt-3.5 font-display text-lg font-bold text-[#0B192C]">
                    {load.pickupCity} → {load.deliveryCity}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">{load.highway}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div>
                      <dt className="text-[#64748B]">Cargo Category</dt>
                      <dd className="font-semibold text-[#0F1E33] mt-0.5">{load.cargoCategory}</dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Cargo Weight</dt>
                      <dd className="font-mono font-bold text-[#0F1E33] mt-0.5 tabular-nums">
                        {load.cargoWeight} Tons
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Equipment</dt>
                      <dd className="font-medium text-[#475569] mt-0.5 truncate">
                        {load.truckType}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Scheduled Pickup</dt>
                      <dd className="font-mono text-[#475569] mt-0.5 tabular-nums">
                        {load.pickupDate}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#64748B]">Target Budget</p>
                    <p className="font-mono text-base font-bold text-[#0B192C] tabular-nums">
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
                    {isShipper ? 'View Details' : 'View & Bid'}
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
