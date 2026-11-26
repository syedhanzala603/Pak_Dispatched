import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Gavel,
  Headphones,
  MapPin,
  Radar,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {Button, Card, SectionHeading} from '../components/ui/index.js';
import {
  HOW_IT_WORKS_STEPS,
  NETWORK_METRICS,
  SERVICES_LIST,
  WHY_CHOOSE_ITEMS,
} from '../data/freightData.js';
import {BRAND} from '../styles/tokens.js';

const HERO_TRUCK_IMAGE = '/src/assets/images/pak_freight_corridor_hero_1795688032954.jpg';
const TERMINAL_IMAGE = '/src/assets/images/pak_logistics_terminal_dispatch_1795688360458.jpg';

const STEP_ICONS = [ClipboardList, Gavel, CheckCircle2, Radar];

const SERVICE_ICONS = {
  'freight-transportation': Truck,
  'verified-carriers': ShieldCheck,
  'shipment-tracking': MapPin,
  'business-connectivity': Building2,
};

const WHY_ICONS = {
  'verified-network': ShieldCheck,
  'transparent-bidding': Gavel,
  'shipment-visibility': Radar,
  'dedicated-support': Headphones,
};

export function HomePage() {
  const navigate = useNavigate();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [terminalImgFailed, setTerminalImgFailed] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const activeStep = HOW_IT_WORKS_STEPS[activeStepIndex];

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#475569]">
                {BRAND.name} · {BRAND.tagline}
              </p>

              <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-[#0B1F3A] leading-[1.08]">
                Pakistan&apos;s Smarter Freight Marketplace
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                Connect your business directly with verified fleet operators across Pakistan. Post
                intercity loads, compare transparent PKR bids, and monitor shipments along major
                national corridors from a single platform.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/find-loads')}
                >
                  Find Transport
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  leftIcon={Truck}
                  onClick={() => navigate('/become-carrier')}
                >
                  Become a Carrier
                </Button>
              </div>
            </div>

            {/* Hero Freight Truck Visual */}
            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden bg-[#0B1F3A] border border-[#E2E8F0]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_TRUCK_IMAGE}
                    alt="Commercial freight convoy operating along Pakistan's motorway corridor"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1F3A] via-[#132D52] to-[#1C3E6E] flex flex-col items-center justify-center p-8 text-center text-white">
                    <Truck className="h-12 w-12 text-[#F59E0B] mb-3" aria-hidden="true" />
                    <p className="font-display text-lg font-semibold">{BRAND.name}</p>
                    <p className="text-sm text-[#CBD5E1] mt-1">{BRAND.tagline}</p>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#061224]/85 via-[#061224]/20 to-transparent pointer-events-none" />

                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="font-mono text-xs text-[#FBBF24] tabular-nums">
                    KARACHI PORT · MULTAN · LAHORE · ISLAMABAD · PESHAWAR
                  </p>
                  <p className="mt-1 font-display text-base sm:text-lg font-semibold">
                    Verified Commercial Fleet Coverage Across M-5, M-2 &amp; N-55
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Trust Statistics Strip */}
          <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {NETWORK_METRICS.map((metric) => (
              <div key={metric.id}>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0B1F3A]">{metric.label}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">{metric.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. How It Works Section */}
      <section id="how-it-works" className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <SectionHeading
              number="01."
              title="How It Works"
              description="Four structured steps from load posting to verified warehouse delivery—designed for procurement teams, factory dispatchers, and fleet owners."
            />
            <p className="text-xs font-medium text-[#64748B]">
              Select any step below to preview a sample dispatch milestone
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((item, index) => {
              const Icon = STEP_ICONS[index] || ClipboardList;
              const isSelected = activeStepIndex === index;

              return (
                <Card
                  key={item.step}
                  hoverable
                  onClick={() => setActiveStepIndex(index)}
                  className={[
                    'flex flex-col justify-between transition-all duration-150',
                    isSelected
                      ? 'border-[#0B1F3A] ring-1 ring-[#0B1F3A]'
                      : 'border-[#E2E8F0]',
                  ].join(' ')}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-sm font-semibold text-[#D97706] tabular-nums">
                        {item.step}.
                      </span>
                      <span
                        className={[
                          'h-9 w-9 rounded-lg flex items-center justify-center transition-colors',
                          isSelected
                            ? 'bg-[#0B1F3A] text-[#F59E0B]'
                            : 'bg-[#F1F5F9] text-[#0B1F3A]',
                        ].join(' ')}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-lg font-semibold text-[#0B1F3A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-medium">
                    <span className={isSelected ? 'text-[#0B1F3A] font-semibold' : 'text-[#64748B]'}>
                      {isSelected ? 'Active Preview' : 'Preview Step'}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform ${
                        isSelected ? 'text-[#D97706] translate-x-0.5' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Interactive Step Preview Strip */}
          <Card surface="grey" className="mt-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="font-mono text-xs font-medium text-[#D97706] tabular-nums">
                  STEP {activeStep.step} WORKFLOW PREVIEW
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#0B1F3A]">
                  {activeStep.previewTitle}
                </h3>
                <p className="mt-1 text-sm text-[#475569]">{activeStep.previewMeta}</p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <p className="text-xs font-medium text-[#475569]">{activeStep.previewNote}</p>
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/find-loads')}
                >
                  Try Load Board
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* 3. Services Section */}
      <section className="py-16 lg:py-24 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            number="02."
            title="Core Freight Services"
            description="Built for Pakistani supply chains—combining dependable highway haulage, vetted transport fleets, and end-to-end commercial visibility."
          />

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {SERVICES_LIST.map((service) => {
              const Icon = SERVICE_ICONS[service.id] || Truck;
              const colSpan = service.featured ? 'lg:col-span-7' : 'lg:col-span-5';

              return (
                <Card
                  key={service.id}
                  hoverable
                  surface={service.featured ? 'white' : 'grey'}
                  padding="lg"
                  className={`${colSpan} flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[#64748B]">{service.subtitle}</p>
                        <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
                          {service.title}
                        </h3>
                      </div>
                      <span className="h-11 w-11 rounded-xl bg-[#0B1F3A] text-[#F59E0B] flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>

                    <p className="mt-4 text-sm sm:text-base text-[#475569] leading-relaxed">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-[#64748B]">{service.meta}</span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          service.id === 'business-connectivity'
                            ? '/for-businesses'
                            : '/find-loads'
                        )
                      }
                      className="text-xs font-semibold text-[#0B1F3A] hover:text-[#D97706] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Explore Service</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Why Choose Pak Dispatched Section */}
      <section className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Editorial Terminal Photo Column */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative h-72 sm:h-96 lg:flex-1 min-h-[320px] rounded-2xl overflow-hidden bg-[#0B1F3A] border border-[#E2E8F0]">
                {!terminalImgFailed ? (
                  <img
                    src={TERMINAL_IMAGE}
                    alt="Pak Dispatched freight loading bay with container trucks and dispatch coordinator"
                    referrerPolicy="no-referrer"
                    onError={() => setTerminalImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1F3A] to-[#1C3E6E] flex flex-col items-center justify-center p-8 text-center text-white">
                    <ShieldCheck className="h-12 w-12 text-[#F59E0B] mb-3" aria-hidden="true" />
                    <p className="font-display text-lg font-semibold">Verified Dispatch Hubs</p>
                    <p className="text-sm text-[#CBD5E1] mt-1">
                      14 Industrial Terminals Across Pakistan
                    </p>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#061224]/85 via-[#061224]/25 to-transparent pointer-events-none" />

                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="font-mono text-xs text-[#FBBF24] tabular-nums">
                    AVERAGE BID TURNAROUND: 22 MINUTES
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold">
                    Zero Brokerage Surprises on National Corridors
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Differentiator Pillars */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <SectionHeading
                number="03."
                title="Why Choose Pak Dispatched"
                description="Built to replace fragmented phone calls and informal brokers with verifiable fleet compliance and clear commercial accountability."
              />

              <div className="mt-8 divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0] bg-white rounded-xl px-6">
                {WHY_CHOOSE_ITEMS.map((item) => {
                  const Icon = WHY_ICONS[item.id] || ShieldCheck;
                  return (
                    <div key={item.id} className="py-5 flex items-start gap-4">
                      <span className="h-10 w-10 rounded-lg bg-[#F1F5F9] text-[#0B1F3A] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="h-5 w-5 text-[#0B1F3A]" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-display text-base sm:text-lg font-semibold text-[#0B1F3A]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Call to Action Section */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#0B1F3A] text-white p-8 sm:p-12 lg:p-14 border border-[#1C3E6E]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-medium text-[#FBBF24]">
                  READY FOR DISPATCH · NATIONWIDE COVERAGE
                </p>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                  Move Commercial Freight Across Pakistan With Confidence
                </h2>
                <p className="mt-4 text-base text-[#CBD5E1] leading-relaxed max-w-2xl">
                  Whether you are shipping factory inventory from Karachi to Lahore or operating
                  verified trucks along the M-2 and M-5 corridors, start matching loads today.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center lg:justify-end gap-4">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/find-loads')}
                >
                  Find Transport
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  leftIcon={Truck}
                  onClick={() => navigate('/become-carrier')}
                >
                  Become a Carrier
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
