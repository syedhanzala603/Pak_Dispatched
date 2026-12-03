import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import {Button, Card, SectionHeading, Select} from '../components/ui/index.js';
import {SHIPPER_CITIES, TRUCK_REQUIREMENTS} from '../data/shipperData.js';

const FLEET_YARD_IMAGE = '/src/assets/images/corp_fleet_yard_1795869265328.jpg';

const BASE_ESTIMATES = {
  'Shehzore / 14ft Box Truck (Up to 2.5 Tons)': 42000,
  '10-Wheeler Mazda / Rigid Truck (Up to 12 Tons)': 78000,
  '20ft Container Trailer (Up to 22 Tons)': 148000,
  '40ft High-Cube Trailer (Up to 32 Tons)': 192000,
  'Flatbed Heavy Haul (Steel / Machinery)': 175000,
  'Refrigerated (Reefer) Truck': 160000,
};

const BUSINESS_CAPABILITIES = [
  {
    title: 'Standardized Load Specifications',
    description:
      'Publish origin, destination, cargo weight, truck class, and target budget consistently across manufacturing and warehouse teams.',
  },
  {
    title: 'Multi-Corridor Coverage',
    description:
      'Coordinate consignments across Karachi Port, Lahore Sundar, Islamabad I-10, Faisalabad M-3, Multan, and Hyderabad.',
  },
  {
    title: 'Archived Consignment Records',
    description:
      'Maintain organized shipment histories, carrier assignments, agreed PKR amounts, and sample proof-of-delivery timelines.',
  },
];

export function ForBusinessesPage() {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState('Karachi');
  const [destination, setDestination] = useState('Lahore');
  const [truckType, setTruckType] = useState('40ft High-Cube Trailer (Up to 32 Tons)');
  const [imgFailed, setImgFailed] = useState(false);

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
    <div className="bg-white text-[#0F1E33]">
      {/* Corporate Header & Rate Estimator */}
      <section className="bg-[#F4F6F8] border-b border-[#D8E0E8] py-12 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="font-display text-xs font-semibold text-[#B47B14]">
                  Commercial Freight Solutions
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B192C] leading-tight">
                  Intercity Truckload Management for Pakistani Businesses
                </h1>
                <p className="mt-3 text-[15px] sm:text-base text-[#475569] leading-relaxed max-w-2xl">
                  Designed for manufacturers, textile exporters, and wholesale distributors to
                  post freight requirements, compare independent carrier PKR quotes, and maintain
                  clear dispatch records.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/sign-up?type=shipper')}
                >
                  Create Shipper Account
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/dashboard/shipper')}
                >
                  Open Shipper Portal
                </Button>
              </div>

              <div className="group rounded-2xl overflow-hidden border border-[#D8E0E8] bg-white h-56 sm:h-64 shadow-[0_6px_20px_-8px_rgba(11,25,44,0.1)]">
                {!imgFailed ? (
                  <img
                    src={FLEET_YARD_IMAGE}
                    alt="Commercial box trucks and flatbed trailers staged at a regional fleet terminal"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full bg-[#E9EEF2]" />
                )}
              </div>
            </div>

            {/* Interactive Corridor Estimate Panel */}
            <div className="lg:col-span-5">
              <Card padding="lg" surface="white">
                <h2 className="font-display text-lg font-bold text-[#0B192C]">
                  Corridor Reference Estimator
                </h2>
                <p className="mt-1 text-xs text-[#475569]">
                  Indicative PKR benchmark calculated from sample corridor tariff schedules.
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

                <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#64748B]">Indicative Corridor Rate</p>
                    <p className="font-mono text-xl font-bold text-[#0B192C] tabular-nums mt-0.5">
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
                    Post Load
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Capabilities */}
      <section className="py-14 lg:py-16 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <SectionHeading
            eyebrow="Workflow Architecture"
            title="Built for Supply Chain & Procurement Teams"
            description="Clear operational steps from load creation to archived consignment records."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 border border-[#D8E0E8] rounded-2xl overflow-hidden bg-white divide-y md:divide-y-0 md:divide-x divide-[#D8E0E8] shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
            {BUSINESS_CAPABILITIES.map((item, idx) => (
              <div key={item.title} className="p-6 hover:bg-[#F8FAFC] transition-colors">
                <p className="font-mono text-xs font-bold text-[#B47B14] tabular-nums">
                  0{idx + 1}
                </p>
                <h3 className="mt-2 font-display text-base font-bold text-[#0B192C]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#0B192C] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_14px_34px_-12px_rgba(11,25,44,0.35)]">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Preview Dispatch &amp; Tracking Workflows
              </h3>
              <p className="mt-0.5 text-sm text-[#CBD5E1]">
                Inspect a sample shipment timeline or enter the Shipper Portal.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button variant="darkSecondary" onClick={() => navigate('/track')}>
                Sample Tracking View
              </Button>
              <Button
                variant="accent"
                rightIcon={ArrowRight}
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
