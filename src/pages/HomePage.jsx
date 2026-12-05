import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowRight, Check, ChevronDown, MapPin, ShieldCheck, Truck} from 'lucide-react';
import {Button, SectionHeading} from '../components/ui/index.js';
import {
  CARRIER_CAPABILITIES,
  FEATURED_CORRIDORS,
  HOMEPAGE_FAQS,
  HOW_IT_WORKS_STEPS,
  SHIPPER_CAPABILITIES,
  TRUCK_CATEGORIES,
  TRUST_PILLARS,
  WHY_CHOOSE_ITEMS,
} from '../data/freightData.js';

const HERO_TRUCK_IMAGE = '/src/assets/images/hero_semi_highway_1795871743303.jpg';
const SHIPPER_DOCK_IMAGE = '/src/assets/images/corp_warehouse_dock_1795869264662.jpg';
const CARRIER_YARD_IMAGE = '/src/assets/images/corp_fleet_yard_1795869265328.jpg';
const CONTAINER_PORT_IMAGE = '/src/assets/images/corp_container_port_1795869265542.jpg';

export function HomePage() {
  const navigate = useNavigate();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [shipperImgFailed, setShipperImgFailed] = useState(false);
  const [carrierImgFailed, setCarrierImgFailed] = useState(false);
  const [portImgFailed, setPortImgFailed] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [openFaqId, setOpenFaqId] = useState(HOMEPAGE_FAQS[0].id);

  const activeStep = HOW_IT_WORKS_STEPS[activeStepIndex];

  return (
    <div className="bg-white text-[#0F1E33]">
      {/* 1. Corporate Hero Section */}
      <section className="relative bg-[#0B192C] overflow-hidden">
        <div className="relative">
          {!heroImgFailed ? (
            <img
              src={HERO_TRUCK_IMAGE}
              alt="Heavy-duty semi-truck hauling commercial freight along a modern highway corridor at dusk"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-[480px] sm:h-[540px] lg:h-[580px] object-cover object-center"
            />
          ) : (
            <div className="w-full h-[480px] sm:h-[540px] lg:h-[580px] bg-[#0F233C]" />
          )}

          {/* Directional Corporate Navy Scrim for Guaranteed Contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#071220]/95 via-[#0B192C]/80 to-[#0B192C]/35"
          />

          <div className="absolute inset-0 flex items-center">
            <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl animate-pd-enter">
                <p className="font-display text-xs sm:text-[13px] font-semibold tracking-wide text-[#E0A82E]">
                  Pakistan Digital Freight Marketplace
                </p>

                <h1 className="mt-3 font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-white leading-[1.08]">
                  Moving Freight. Connecting Businesses.
                </h1>

                <p className="mt-4 text-[15px] sm:text-lg text-[#E2E8F0] leading-relaxed max-w-xl">
                  Pak Dispatched connects commercial shippers and independent transport companies
                  across Pakistan—giving manufacturers direct capacity and carriers consistent
                  intercity freight without broker opacity.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3.5">
                  <Button
                    variant="accent"
                    size="lg"
                    rightIcon={ArrowRight}
                    onClick={() => navigate('/find-loads')}
                  >
                    Find Transport
                  </Button>
                  <Button
                    variant="darkSecondary"
                    size="lg"
                    onClick={() => navigate('/become-carrier')}
                  >
                    Join as a Carrier
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Clean Trust & Marketplace Model Strip */}
        <div className="bg-[#0B192C] border-t border-[#223650]">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 divide-y sm:divide-y-0 lg:divide-x divide-[#223650]">
            {TRUST_PILLARS.map((item, idx) => (
              <div
                key={item.id}
                className={idx > 0 ? 'pt-5 sm:pt-0 lg:px-6 first:lg:pl-0' : 'lg:pr-6'}
              >
                <p className="font-display text-xs font-semibold text-[#E0A82E]">
                  {item.kicker}
                </p>
                <p className="mt-1 font-display text-base font-bold text-white">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. How It Works Section */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-white border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <SectionHeading
              eyebrow="How It Works"
              title="Structured Freight Coordination from Quote to Delivery"
              description="Pak Dispatched does not own trucks. Instead, our marketplace coordinates every booking stage between commercial loaders and independent fleet owners."
            />
            <Button
              variant="secondary"
              size="md"
              rightIcon={ArrowRight}
              onClick={() => navigate('/sign-up')}
            >
              Open Demo Workspace
            </Button>
          </div>

          <div className="mt-9 grid grid-cols-1 md:grid-cols-4 border border-[#D8E0E8] rounded-2xl overflow-hidden bg-white shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)] divide-y md:divide-y-0 md:divide-x divide-[#D8E0E8]">
            {HOW_IT_WORKS_STEPS.map((item, index) => {
              const isSelected = activeStepIndex === index;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveStepIndex(index)}
                  aria-pressed={isSelected}
                  className={[
                    'text-left p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 border-t-[3px]',
                    isSelected
                      ? 'bg-[#F4F6F8] border-t-[#E0A82E]'
                      : 'bg-white border-t-transparent hover:bg-[#F4F6F8]/60',
                  ].join(' ')}
                >
                  <div>
                    <p
                      className={[
                        'font-display text-xs font-semibold tabular-nums',
                        isSelected ? 'text-[#B47B14]' : 'text-[#64748B]',
                      ].join(' ')}
                    >
                      Step {item.step}
                    </p>
                    <h3 className="mt-2 font-display text-base font-bold text-[#0B192C]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Dispatch Preview Strip */}
          <div
            key={activeStep.step}
            className="mt-4 rounded-2xl bg-[#0B192C] text-white px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_12px_28px_-12px_rgba(11,25,44,0.35)] animate-pd-enter"
          >
            <div>
              <p className="font-display text-xs font-semibold text-[#E0A82E] tabular-nums">
                Workflow Stage {activeStep.step} Output
              </p>
              <p className="mt-1 font-display text-base font-bold text-white">
                {activeStep.previewTitle}
              </p>
              <p className="mt-0.5 text-xs text-[#CBD5E1]">
                {activeStep.previewMeta} · {activeStep.previewNote}
              </p>
            </div>
            <Button
              variant="accent"
              size="sm"
              rightIcon={ArrowRight}
              onClick={() => navigate('/find-loads')}
            >
              Browse Live Load Board
            </Button>
          </div>
        </div>
      </section>

      {/* 4A. Dedicated Section for Shippers / Loaders */}
      <section className="py-16 lg:py-20 bg-[#F4F6F8] border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <SectionHeading
                eyebrow="For Shippers & Loaders"
                title="Move Commercial Cargo Without Managing Informal Brokers"
                description="Whether dispatching factory output from Karachi SITE, textile bales from Faisalabad, or FMCG pallets out of Lahore, publish structured load tenders and select competitive carrier quotes."
              />

              <div className="border-t border-[#D8E0E8] divide-y divide-[#D8E0E8]">
                {SHIPPER_CAPABILITIES.map((cap) => (
                  <div key={cap.title} className="py-4 flex items-start gap-3">
                    <span className="mt-1 h-5 w-5 rounded-md bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0B192C]">
                        {cap.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                        {cap.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/sign-up?type=shipper')}
                >
                  Shipper Registration
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/for-businesses')}
                >
                  Explore Shipper Solutions
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="group rounded-2xl overflow-hidden border border-[#D8E0E8] bg-white shadow-[0_6px_22px_-8px_rgba(11,25,44,0.1)] transition-all duration-300 hover:shadow-[0_14px_30px_-10px_rgba(11,25,44,0.16)]">
                {!shipperImgFailed ? (
                  <div className="overflow-hidden">
                    <img
                      src={SHIPPER_DOCK_IMAGE}
                      alt="Commercial distribution warehouse bays with trucks loading palletized freight"
                      referrerPolicy="no-referrer"
                      onError={() => setShipperImgFailed(true)}
                      className="w-full h-[340px] sm:h-[400px] object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                ) : (
                  <div className="w-full h-[340px] sm:h-[400px] bg-[#E9EEF2] flex flex-col items-center justify-center p-6 text-center">
                    <Truck className="h-8 w-8 text-[#0B192C] mb-2" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0B192C]">
                      Commercial Loading Terminal Operations
                    </p>
                  </div>
                )}
                <div className="px-5 py-3.5 bg-white border-t border-[#D8E0E8] flex items-center justify-between gap-4 text-xs text-[#475569]">
                  <span className="font-semibold text-[#0B192C]">Shipper Dispatch Portal</span>
                  <span>Load Posting · PKR Quote Review · Bilty Records</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4B. Dedicated Section for Carriers / Transporters */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="group rounded-2xl overflow-hidden border border-[#D8E0E8] bg-[#F4F6F8] shadow-[0_6px_22px_-8px_rgba(11,25,44,0.1)] transition-all duration-300 hover:shadow-[0_14px_30px_-10px_rgba(11,25,44,0.16)]">
                {!carrierImgFailed ? (
                  <div className="overflow-hidden">
                    <img
                      src={CARRIER_YARD_IMAGE}
                      alt="Independent transport tractors and trailers staged in a commercial freight yard"
                      referrerPolicy="no-referrer"
                      onError={() => setCarrierImgFailed(true)}
                      className="w-full h-[340px] sm:h-[400px] object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                ) : (
                  <div className="w-full h-[340px] sm:h-[400px] bg-[#E9EEF2] flex flex-col items-center justify-center p-6 text-center">
                    <Truck className="h-8 w-8 text-[#0B192C] mb-2" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0B192C]">
                      Independent Carrier &amp; Fleet Operations
                    </p>
                  </div>
                )}
                <div className="px-5 py-3.5 bg-[#F4F6F8] border-t border-[#D8E0E8] flex items-center justify-between gap-4 text-xs text-[#475569]">
                  <span className="font-semibold text-[#0B192C]">Carrier TMS Workspace</span>
                  <span>Load Board · Bidding · Fleet &amp; Driver Roster</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <SectionHeading
                eyebrow="For Carriers & Transporters"
                title="Keep Your Trucks Loaded Across High-Demand Corridors"
                description="Built for independent transport companies, fleet owners, and corridor operators. Find verified commercial loads, quote your PKR rate directly, and eliminate empty return runs."
              />

              <div className="border-t border-[#D8E0E8] divide-y divide-[#D8E0E8]">
                {CARRIER_CAPABILITIES.map((cap) => (
                  <div key={cap.title} className="py-4 flex items-start gap-3">
                    <span className="mt-1 h-5 w-5 rounded-md bg-[#E0A82E] text-[#0B192C] flex items-center justify-center shrink-0">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0B192C]">
                        {cap.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                        {cap.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/become-carrier')}
                >
                  Join as a Carrier
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/find-loads')}
                >
                  View Available Loads
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Freight Services & Transportation Categories */}
      <section className="py-16 lg:py-20 bg-[#0B192C] text-white border-b border-[#223650]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <SectionHeading
              tone="dark"
              eyebrow="Equipment & Freight Categories"
              title="Transportation Capacity Matched to Cargo Specifications"
              description="Carriers on Pak Dispatched operate six primary commercial vehicle classes across Pakistan's industrial and agricultural corridors."
            />
            <Button
              variant="accent"
              size="md"
              rightIcon={ArrowRight}
              onClick={() => navigate('/find-loads')}
            >
              Search Loads by Truck Type
            </Button>
          </div>

          {/* Crisp Structured 6-Cell Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#223650] border border-[#223650] rounded-2xl overflow-hidden">
            {TRUCK_CATEGORIES.map((truck, index) => (
              <div
                key={truck.id}
                className="p-6 bg-[#0F233C] flex flex-col justify-between gap-4 hover:bg-[#153154] transition-colors duration-200"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-[#E0A82E] tabular-nums">
                      0{index + 1}
                    </span>
                    <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {truck.capacity}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    {truck.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                    {truck.useCase}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#223650]">
                  <p className="text-xs font-semibold text-[#94A3B8]">
                    Typical Corridors
                  </p>
                  <p className="mt-1 text-xs text-[#E2E8F0]">{truck.corridors}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Pakistan Logistics Network / Major Routes */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-8">
            <div className="lg:col-span-7">
              <SectionHeading
                eyebrow="Pakistan Logistics Network"
                title="Core Intercity Corridors & Indicative Reference Lanes"
                description="Linking Karachi maritime ports and southern industrial zones with central Punjab manufacturing belts and northern dry ports."
              />
            </div>
            <div className="lg:col-span-5 flex lg:justify-end items-center gap-3">
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/for-businesses')}
              >
                Estimate Lane Rate
              </Button>
              <Button
                variant="primary"
                size="md"
                rightIcon={ArrowRight}
                onClick={() => navigate('/find-loads')}
              >
                Open Load Board
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="group lg:col-span-4 rounded-2xl overflow-hidden border border-[#D8E0E8] bg-[#0B192C] flex flex-col shadow-[0_6px_22px_-8px_rgba(11,25,44,0.14)]">
              {!portImgFailed ? (
                <div className="overflow-hidden">
                  <img
                    src={CONTAINER_PORT_IMAGE}
                    alt="Container freight terminal and gantry cranes at Karachi port hub"
                    referrerPolicy="no-referrer"
                    onError={() => setPortImgFailed(true)}
                    className="w-full h-56 lg:h-64 object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="w-full h-56 lg:h-64 bg-[#10243E] flex items-center justify-center">
                  <MapPin className="h-8 w-8 text-[#E0A82E]" aria-hidden="true" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between text-white">
                <div>
                  <p className="font-display text-xs font-semibold text-[#E0A82E]">
                    Port-to-Dry-Port Coordination
                  </p>
                  <p className="mt-2 font-display text-base font-bold text-white">
                    Karachi · Faisalabad · Multan · Lahore · Islamabad · Hyderabad
                  </p>
                  <p className="mt-2 text-xs text-[#CBD5E1] leading-relaxed">
                    Direct highway connectivity along M-5, M-4, M-3, M-2, and N-5 corridors for
                    import clearance, export containers, and domestic distribution.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 border border-[#D8E0E8] rounded-2xl overflow-hidden bg-white shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#D8E0E8] bg-[#F4F6F8] text-xs font-bold text-[#0B192C]">
                      <th className="py-3 px-4 whitespace-nowrap">Major Route</th>
                      <th className="py-3 px-4 whitespace-nowrap">Highway Spine</th>
                      <th className="py-3 px-4 whitespace-nowrap">Equipment</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Distance</th>
                      <th className="py-3 px-4 whitespace-nowrap">Est. Transit</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Sample Benchmark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-xs">
                    {FEATURED_CORRIDORS.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F4F6F8]/70 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-[#0B192C] whitespace-nowrap">
                          {item.route}
                        </td>
                        <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                          {item.highway}
                        </td>
                        <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                          {item.vehicleClass}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-[#0F1E33] whitespace-nowrap tabular-nums">
                          {item.distanceKm.toLocaleString()} km
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                          {item.transitWindow}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0B192C] whitespace-nowrap tabular-nums">
                          {item.baseRatePkr}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 bg-[#F4F6F8] border-t border-[#D8E0E8] text-[11px] text-[#64748B]">
                Note: Route distances, transit durations, and PKR figures shown above are sample
                corridor benchmarks for this frontend demonstration.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Why Choose Pak Dispatched */}
      <section className="py-16 lg:py-20 bg-[#F4F6F8] border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="Why Pak Dispatched"
                title="Built as a Neutral Freight Brokerage Layer"
                description="Commercial logistics in Pakistan often relies on fragmented phone chains and opaque pricing. Pak Dispatched organizes both sides of the haul onto one verifiable record."
              />
              <div className="mt-6 p-5 rounded-xl bg-white border border-[#D8E0E8] shadow-[0_1px_2px_rgba(11,25,44,0.04)] flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[#B47B14] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    Independent Carrier &amp; Shipper Alignment
                  </p>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    Because we operate zero company-owned trucks, every load posting receives
                    fair market visibility across participating carriers.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  size="md"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/about#policies')}
                >
                  Read Benefits &amp; Policies
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 border border-[#D8E0E8] rounded-2xl overflow-hidden bg-white shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
              {WHY_CHOOSE_ITEMS.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-6 border-b border-[#E2E8F0] sm:border-r border-r-[#E2E8F0] flex flex-col gap-2 hover:bg-[#F8FAFC] transition-colors duration-150"
                >
                  <span className="font-mono text-xs font-bold text-[#B47B14] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#0B192C]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Frequently Asked Questions */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <SectionHeading
                eyebrow="FAQ"
                title="Marketplace & Dispatch Questions"
                description="Key details on how shippers and independent carriers coordinate shipments on Pak Dispatched."
              />
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="secondary" size="md" onClick={() => navigate('/about#policies')}>
                  Company Policies &amp; SLA
                </Button>
                <Button variant="ghost" size="md" onClick={() => navigate('/contact')}>
                  Contact Dispatch Desk
                </Button>
              </div>
            </div>

            <div className="lg:col-span-8 border border-[#D8E0E8] rounded-2xl overflow-hidden divide-y divide-[#E2E8F0] bg-white shadow-[0_2px_10px_-4px_rgba(11,25,44,0.05)]">
              {HOMEPAGE_FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F4F6F8] transition-colors cursor-pointer"
                    >
                      <span className="font-display text-sm sm:text-base font-bold text-[#0B192C]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={[
                          'h-4 w-4 text-[#475569] shrink-0 transition-transform duration-200',
                          isOpen ? 'rotate-180 text-[#0B192C]' : '',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-6 pb-5 pt-1 text-sm text-[#475569] leading-relaxed bg-[#F4F6F8]/50 animate-pd-enter">
                        {faq.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Corporate Closing CTA */}
      <section className="py-14 bg-[#F4F6F8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#0B192C] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_14px_34px_-12px_rgba(11,25,44,0.4)]">
            <div className="max-w-2xl">
              <p className="font-display text-xs font-semibold text-[#E0A82E]">
                Ready to Dispatch
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Start Coordinating Loads Across Pakistan
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
                Register a demo Shipper or Carrier account to publish loads, submit PKR quotes,
                track five-stage corridor milestones, and manage fleet records.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                variant="accent"
                size="lg"
                rightIcon={ArrowRight}
                onClick={() => navigate('/find-loads')}
              >
                Find Transport
              </Button>
              <Button
                variant="darkSecondary"
                size="lg"
                onClick={() => navigate('/become-carrier')}
              >
                Join as a Carrier
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
