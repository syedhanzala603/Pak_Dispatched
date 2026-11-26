import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {Button, Card, SectionHeading, Select} from '../components/ui/index.js';
import {SHIPPER_CITIES, TRUCK_REQUIREMENTS} from '../data/shipperData.js';

const BASE_ESTIMATES = {
  'Shehzore / 14ft Box Truck (Up to 2.5 Tons)': 42000,
  '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)': 78000,
  '20ft Container Trailer (Up to 22 Tons)': 148000,
  '40ft High-Cube Trailer (Up to 32 Tons)': 192000,
  'Flatbed Heavy Haul (Steel / Machinery)': 175000,
  'Refrigerated (Reefer) Truck': 160000,
};

export function ForBusinessesPage() {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState('Karachi');
  const [destination, setDestination] = useState('Lahore');
  const [truckType, setTruckType] = useState('40ft High-Cube Trailer (Up to 32 Tons)');

  const sameCity = Boolean(origin && destination && origin === destination);
  const baseRate = BASE_ESTIMATES[truckType] || 120000;
  const distanceFactor =
    (origin === 'Karachi' && destination === 'Lahore') ||
    (origin === 'Lahore' && destination === 'Karachi')
      ? 1.0
      : origin === 'Lahore' && destination === 'Islamabad'
      ? 0.42
      : 0.78;
  const estimatedRate = Math.round((baseRate * distanceFactor) / 500) * 500;

  return (
    <div className="bg-[#101722]">
      {/* Hero Banner */}
      <section className="bg-[#111C2A] border-b border-[#2D3B4D] py-14 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs font-semibold text-[#F4B942]">
                PAK DISPATCHED · ENTERPRISE FREIGHT SOLUTIONS
              </p>
              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F5F7FA] leading-tight">
                Reliable Highway Freight for Pakistani Businesses
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#AAB6C5] leading-relaxed max-w-2xl">
                Eliminate brokerage delays and unpredictable rates. Connect your factory,
                warehouse, or export desk directly to vetted transport companies across
                Pakistan&apos;s major industrial corridors.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/sign-up?type=shipper')}
                >
                  Create Business Account
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/dashboard/shipper')}
                >
                  Preview Shipper Dashboard
                </Button>
              </div>
            </div>

            {/* Interactive Corridor Estimate Widget */}
            <div className="lg:col-span-5">
              <Card padding="lg" surface="white">
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                  Quick Corridor Rate Estimator
                </h2>
                <p className="mt-1 text-xs text-[#AAB6C5]">
                  Indicative PKR benchmark based on dummy corridor tariffs
                </p>

                <div className="mt-5 space-y-4">
                  <Select
                    id="est-origin"
                    label="Origin City"
                    options={SHIPPER_CITIES}
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                  />
                  <Select
                    id="est-destination"
                    label="Destination City"
                    options={SHIPPER_CITIES}
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                  <Select
                    id="est-truck"
                    label="Vehicle Specification"
                    options={TRUCK_REQUIREMENTS}
                    value={truckType}
                    onChange={(e) => setTruckType(e.target.value)}
                  />
                </div>

                <div className="mt-6 pt-5 border-t border-[#2D3B4D] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#8A99AD]">Estimated Corridor Rate</p>
                    <p className="font-mono text-2xl font-bold text-[#F4B942] tabular-nums mt-0.5">
                      {sameCity
                        ? 'Select 2 cities'
                        : `PKR ${estimatedRate.toLocaleString()}`}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={sameCity}
                    onClick={() => navigate('/dashboard/shipper/post-load')}
                  >
                    Post This Load
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Capabilities */}
      <section className="py-16 lg:py-20 bg-[#101722]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            number="01."
            title="Built for Supply Chain & Procurement Teams"
            description="Standardized dispatch workflows from initial quote comparison to digital bilty confirmation."
          />

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card padding="lg">
              <span className="h-10 w-10 rounded-lg bg-[#101722] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold text-[#F5F7FA]">
                Screened Fleet Compliance
              </h3>
              <p className="mt-2 text-sm text-[#AAB6C5] leading-relaxed">
                Every carrier undergoes CNIC, HTV driver license, and vehicle fitness checks
                before quoting on commercial shipments.
              </p>
            </Card>

            <Card padding="lg">
              <span className="h-10 w-10 rounded-lg bg-[#101722] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold text-[#F5F7FA]">
                Multi-Hub Coverage
              </h3>
              <p className="mt-2 text-sm text-[#AAB6C5] leading-relaxed">
                Dispatch seamlessly across Karachi Port, Lahore Sundar, Islamabad I-10,
                Faisalabad M-3, Multan, and Hyderabad industrial zones.
              </p>
            </Card>

            <Card padding="lg">
              <span className="h-10 w-10 rounded-lg bg-[#101722] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold text-[#F5F7FA]">
                Structured Delivery Records
              </h3>
              <p className="mt-2 text-sm text-[#AAB6C5] leading-relaxed">
                Track corridor milestones in one portal with digital bilty references and
                archived PKR settlement histories.
              </p>
            </Card>
          </div>

          <div className="mt-10 rounded-2xl bg-[#1C2A3A] text-[#F5F7FA] p-8 border border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="h-6 w-6 text-[#F4B942] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-display text-xl font-bold">
                  Ready to dispatch your next shipment?
                </h3>
                <p className="mt-1 text-sm text-[#AAB6C5]">
                  Explore the Shipper Dashboard or inspect a sample tracking timeline.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button variant="secondary" onClick={() => navigate('/track')}>
                Track Sample Shipment
              </Button>
              <Button
                variant="accent"
                leftIcon={Truck}
                onClick={() => navigate('/dashboard/shipper')}
              >
                Open Shipper Portal
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
