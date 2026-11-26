import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Package,
  RotateCcw,
  Search,
  Truck,
  Weight,
} from 'lucide-react';
import {Button, Card, CardGridSkeleton, Select} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';
import {INITIAL_MARKETPLACE_LOADS} from '../data/carrierData.js';
import {
  CARGO_CATEGORIES,
  SHIPPER_CITIES,
  TRUCK_REQUIREMENTS,
} from '../data/shipperData.js';

export function PublicFindLoadsPage() {
  const navigate = useNavigate();
  const {user} = useAuth();
  const isShipper = user?.accountType === 'shipper';
  const [cityInput, setCityInput] = useState('');
  const [truckInput, setTruckInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [applied, setApplied] = useState({city: '', truckType: '', cargoCategory: ''});
  const [isSearching, setIsSearching] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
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
    }, 220);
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

  const filteredLoads = INITIAL_MARKETPLACE_LOADS.filter((load) => {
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
    <section className="py-12 lg:py-16 bg-[#101722]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs font-semibold text-[#F4B942]">
              PAK DISPATCHED · LIVE LOAD BOARD PREVIEW
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F7FA]">
              Available Freight Loads Across Pakistan
            </h1>
            <p className="mt-2 text-base text-[#AAB6C5] max-w-2xl">
              Explore commercial truckload requests across Karachi, Lahore, Islamabad,
              Faisalabad, Multan, and Hyderabad. Sign in as a carrier to submit bids or
              post a load as a shipper.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isShipper ? (
              <>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/dashboard/shipper')}
                >
                  Shipper Dashboard
                </Button>
                <Button
                  variant="accent"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/dashboard/shipper/post-load')}
                >
                  Post a Load
                </Button>
              </>
            ) : (
              <Button
                variant="accent"
                rightIcon={ArrowRight}
                onClick={() => navigate('/dashboard/carrier/find-loads')}
              >
                Open Carrier Board
              </Button>
            )}
          </div>
        </div>

        {/* Search & Filter Controls */}
        <Card padding="md">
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
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[#2D3B4D] bg-[#172231] hover:bg-[#25364A] inline-flex items-center justify-center text-[#AAB6C5] hover:text-[#F5F7FA] cursor-pointer shrink-0 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </form>
        </Card>

        {/* Results */}
        {isSearching ? (
          <CardGridSkeleton count={4} />
        ) : filteredLoads.length === 0 ? (
          <Card padding="lg" className="text-center">
            <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
              No loads match your current filters
            </h2>
            <p className="mt-1 text-sm text-[#AAB6C5]">
              Reset your city, truck type, or category filter to view all open corridors.
            </p>
            <div className="mt-5">
              <Button variant="primary" size="sm" onClick={handleReset}>
                Show All Loads
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredLoads.map((load) => (
              <Card key={load.id} hoverable padding="md" className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2D3B4D] text-xs">
                    <span className="font-mono font-semibold text-[#AAB6C5] tabular-nums">
                      {load.id} · {load.shipper.businessName}
                    </span>
                    <span className="font-medium text-[#F4B942]">Open for Bids</span>
                  </div>

                  <h2 className="mt-4 font-display text-xl font-bold text-[#F5F7FA] flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                    <span>
                      {load.pickupCity} → {load.deliveryCity}
                    </span>
                  </h2>
                  <p className="mt-1 text-xs text-[#8A99AD]">{load.highway}</p>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center gap-2 text-[#AAB6C5]">
                      <Package className="h-3.5 w-3.5 text-[#8A99AD] shrink-0" aria-hidden="true" />
                      <span>{load.cargoCategory}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#F5F7FA] font-mono font-semibold tabular-nums">
                      <Weight className="h-3.5 w-3.5 text-[#8A99AD] shrink-0" aria-hidden="true" />
                      <span>{load.cargoWeight} Tons</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#AAB6C5] col-span-2">
                      <Truck className="h-3.5 w-3.5 text-[#8A99AD] shrink-0" aria-hidden="true" />
                      <span>{load.truckType}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#AAB6C5] font-mono tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[#8A99AD] shrink-0" aria-hidden="true" />
                      <span>Pickup: {load.pickupDate}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#2D3B4D] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#8A99AD]">Target Budget</p>
                    <p className="font-mono text-lg font-bold text-[#F5F7FA] tabular-nums">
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
