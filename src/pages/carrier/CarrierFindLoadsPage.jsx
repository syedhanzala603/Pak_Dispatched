import {useEffect, useRef, useState} from 'react';
import {useNavigate, useOutletContext, useSearchParams} from 'react-router-dom';
import {ArrowRight, Calendar, MapPin, Package, RotateCcw, Search, Truck, Weight} from 'lucide-react';
import {Button, Card, CardGridSkeleton, Select} from '../../components/ui/index.js';
import {
  CARGO_CATEGORIES,
  SHIPPER_CITIES,
  TRUCK_REQUIREMENTS,
} from '../../data/shipperData.js';

export function CarrierFindLoadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Find Loads
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Browse verified shipper freight postings across Pakistan and place direct PKR bids.
          </p>
        </div>

        <p className="font-mono text-xs font-semibold text-[#F4B942] tabular-nums whitespace-nowrap shrink-0">
          {filteredLoads.length} of {marketplaceLoads.length} Loads Shown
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
              label="City (Origin or Destination)"
              options={SHIPPER_CITIES}
              placeholder="All Pakistan Cities"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-4">
            <Select
              id="filter-truck-type"
              label="Truck Type"
              options={TRUCK_REQUIREMENTS}
              placeholder="All Truck Types"
              value={truckInput}
              onChange={(e) => setTruckInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              id="filter-cargo-category"
              label="Cargo Category"
              options={CARGO_CATEGORIES}
              placeholder="All Categories"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <Button type="submit" variant="accent" fullWidth leftIcon={Search}>
              Search
            </Button>
            {hasActiveFilter || cityInput || truckInput || categoryInput ? (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Reset filters"
                title="Reset filters"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#2D3B4D] bg-[#172231] hover:bg-[#25364A] inline-flex items-center justify-center text-[#AAB6C5] hover:text-[#F5F7FA] transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </form>

        {normalizedKeyword ? (
          <div className="mt-4 pt-3 border-t border-[#2D3B4D] flex items-center justify-between gap-3 text-xs">
            <span className="text-[#AAB6C5]">
              Showing matches for{' '}
              <strong className="font-mono text-[#F4B942]">&ldquo;{keywordQuery}&rdquo;</strong>
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#F4B942] hover:text-[#F7C968] cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : null}
      </Card>

      {/* Results with Loading Skeleton & Empty States */}
      {isSearching ? (
        <CardGridSkeleton count={4} />
      ) : filteredLoads.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-lg font-semibold text-[#F5F7FA]">
            No loads match these corridor filters
          </p>
          <p className="mt-1 text-sm text-[#8A99AD]">
            Reset your city, truck type, or cargo category filter to view all open loads.
          </p>
          <div className="mt-5">
            <Button variant="primary" size="sm" onClick={handleResetFilters}>
              Show All Available Loads
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredLoads.map((load) => {
            const existingBid = myBids.find((b) => b.loadId === load.id);

            return (
              <Card key={load.id} hoverable padding="md" className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#2D3B4D]">
                    <span className="font-mono text-xs font-semibold text-[#AAB6C5] tabular-nums">
                      {load.id} · {load.shipper.businessName}
                    </span>
                    {existingBid ? (
                      <span className="font-mono text-xs font-semibold text-[#5EEAD4]">
                        Bid Sent (PKR {existingBid.offeredPricePkr.toLocaleString()})
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#F4B942]">Open for Bids</span>
                    )}
                  </div>

                  <div className="mt-4">
                    <h2 className="font-display text-xl font-bold text-[#F5F7FA] flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                      <span>
                        {load.pickupCity} → {load.deliveryCity}
                      </span>
                    </h2>
                    <p className="mt-1 text-xs text-[#8A99AD]">{load.highway}</p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                    <div className="flex items-start gap-2">
                      <Package className="h-4 w-4 text-[#8A99AD] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-[#8A99AD]">Cargo Type</p>
                        <p className="font-semibold text-[#F5F7FA] mt-0.5">{load.cargoCategory}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Weight className="h-4 w-4 text-[#8A99AD] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-[#8A99AD]">Weight</p>
                        <p className="font-mono font-semibold text-[#F5F7FA] mt-0.5 tabular-nums">
                          {load.cargoWeight} Tons
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 col-span-2">
                      <Truck className="h-4 w-4 text-[#8A99AD] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-[#8A99AD]">Required Truck Type</p>
                        <p className="font-semibold text-[#F5F7FA] mt-0.5">{load.truckType}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Calendar className="h-4 w-4 text-[#8A99AD] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-[#8A99AD]">Pickup Date</p>
                        <p className="font-mono font-semibold text-[#F5F7FA] mt-0.5 tabular-nums">
                          {load.pickupDate}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#2D3B4D] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#8A99AD]">Offered Budget</p>
                    <p className="font-mono text-lg font-bold text-[#F4B942] tabular-nums">
                      PKR {load.budgetPkr.toLocaleString()}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={ArrowRight}
                    onClick={() => navigate(`/dashboard/carrier/loads/${load.id}`)}
                  >
                    View Details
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
