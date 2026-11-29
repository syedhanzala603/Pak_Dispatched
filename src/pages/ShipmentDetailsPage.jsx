import {useEffect, useState} from 'react';
import {Link, useOutletContext, useParams} from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  MapPin,
  MessageSquare,
  Phone,
  Truck,
  X,
} from 'lucide-react';
import {CorridorMapPlaceholder} from '../components/shipment/CorridorMapPlaceholder.jsx';
import {Button, Card, ShipmentStatus, Textarea} from '../components/ui/index.js';
import {
  INITIAL_COMPLETED_DELIVERIES,
  INITIAL_MARKETPLACE_LOADS,
} from '../data/carrierData.js';
import {INITIAL_LOADS} from '../data/shipperData.js';
import {TRACKABLE_SHIPMENTS} from '../data/shipmentTrackingData.js';

function parseRouteCities(routeText) {
  const parts = String(routeText || '')
    .split('→')
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    pickupCity: parts[0] || 'Karachi',
    deliveryCity: parts[1] || 'Lahore',
  };
}

function buildDynamicShipment(shipmentId, outlet) {
  if (!shipmentId) return null;

  const loadsPool = Array.isArray(outlet?.loads) ? outlet.loads : INITIAL_LOADS;
  const bookingsPool = Array.isArray(outlet?.activeBookings)
    ? outlet.activeBookings
    : [];
  const completedPool = Array.isArray(outlet?.completedDeliveries)
    ? outlet.completedDeliveries
    : INITIAL_COMPLETED_DELIVERIES;

  const matchedLoad =
    loadsPool.find((l) => l.id === shipmentId) ||
    INITIAL_LOADS.find((l) => l.id === shipmentId) ||
    INITIAL_MARKETPLACE_LOADS.find((l) => l.id === shipmentId);

  const matchedBooking = bookingsPool.find(
    (b) => b.id === shipmentId || b.loadId === shipmentId
  );
  const matchedCompleted = completedPool.find(
    (c) => c.id === shipmentId || c.loadId === shipmentId
  );

  const source = matchedLoad || matchedBooking || matchedCompleted;
  if (!source) return null;

  const routeCities = parseRouteCities(source.route);
  const pickupCity = matchedLoad?.pickupCity || routeCities.pickupCity;
  const deliveryCity = matchedLoad?.deliveryCity || routeCities.deliveryCity;
  const isDelivered =
    matchedLoad?.status === 'Delivered' || Boolean(matchedCompleted);
  const isOpen = matchedLoad?.status === 'Open for Bids' || Boolean(
    INITIAL_MARKETPLACE_LOADS.find((m) => m.id === shipmentId)
  );
  const status = isDelivered
    ? 'Delivered'
    : isOpen
    ? 'Open for Bids'
    : 'In Transit';
  const currentStep = isDelivered ? 5 : isOpen ? 1 : 4;
  const resolvedId = shipmentId.startsWith('SHP-')
    ? shipmentId
    : `SHP-${shipmentId.replace(/^[A-Z]+-/, '')}`;
  const loadRef = matchedBooking?.loadId || matchedCompleted?.loadId || matchedLoad?.id || shipmentId;
  const carrierName =
    matchedLoad?.carrierName ||
    (isOpen ? 'Awaiting Carrier Assignment' : 'Al-Madina Freight Carriers');
  const driverName =
    matchedLoad?.driverName ||
    matchedBooking?.driverName ||
    (isOpen ? 'Pending Dispatch' : 'Asif Ali Baloch');
  const driverPhone =
    matchedLoad?.driverPhone || (isOpen ? 'Assigned on booking' : '0334-8821940');
  const vehiclePlate =
    matchedCompleted?.vehiclePlate ||
    matchedBooking?.vehiclePlate?.split('·')[0].trim() ||
    (isOpen ? 'Pending Selection' : 'LHR-8841');
  const amount = Number(
    matchedLoad?.budgetPkr ||
      matchedBooking?.agreedPricePkr ||
      matchedCompleted?.agreedPricePkr ||
      125000
  );
  const pickupDate = matchedLoad?.pickupDate || '2026-11-26';
  const checkpoint = isDelivered
    ? `Delivered · ${deliveryCity} Terminal`
    : matchedLoad?.currentCheckpoint ||
      matchedBooking?.checkpoint ||
      `${pickupCity} Dispatch Gate`;

  return {
    id: resolvedId,
    loadRef,
    status,
    currentStep,
    pickupLocation: {
      city: pickupCity,
      address:
        matchedLoad?.pickupAddress || `${pickupCity} Industrial Freight Zone`,
    },
    destination: {
      city: deliveryCity,
      address:
        matchedLoad?.deliveryAddress || `${deliveryCity} Logistics Terminal`,
    },
    corridor: matchedLoad?.highway || `${pickupCity} – ${deliveryCity} Highway Corridor`,
    currentCheckpoint: checkpoint,
    cargo: {
      category:
        matchedLoad?.cargoCategory ||
        matchedBooking?.cargoSummary?.split('·')[0]?.trim() ||
        matchedCompleted?.cargoSummary?.split('·')[0]?.trim() ||
        'Commercial Freight',
      weightTons: matchedLoad?.cargoWeight || 14,
      packaging: matchedLoad?.truckType || 'Standard Commercial Consignment',
      notes:
        matchedLoad?.instructions ||
        'Standard commercial dock handling and digital bilty sign-off.',
    },
    carrier: {
      companyName: carrierName,
      city: pickupCity,
      dispatchPhone: '042-37721904',
      rating: '4.8',
    },
    driver: {
      name: driverName,
      phone: driverPhone,
      license: isOpen ? 'HTV Assigned on Dispatch' : 'HTV-PK-55419',
    },
    vehicle: {
      plate: vehiclePlate,
      type: matchedLoad?.truckType || 'Commercial Freight Carrier',
    },
    bookingAmountPkr: amount,
    pickupDate,
    expectedDeliveryDate: matchedCompleted?.deliveredAt || pickupDate,
    timeline: [
      {
        step: 1,
        title: 'Booking Confirmed',
        timestamp: isOpen ? 'Awaiting Bid Acceptance' : `${pickupDate} · 08:30 PKT`,
        detail: isOpen
          ? `Load ${loadRef} is open for carrier quotes at PKR ${amount.toLocaleString()}.`
          : `Confirmed consignment ${loadRef} at PKR ${amount.toLocaleString()}.`,
      },
      {
        step: 2,
        title: 'Driver Assigned',
        timestamp: currentStep >= 2 ? `${pickupDate} · 09:45 PKT` : 'Pending',
        detail:
          currentStep >= 2
            ? `Driver ${driverName} & vehicle ${vehiclePlate} assigned.`
            : 'Driver and vehicle will be assigned upon bid confirmation.',
      },
      {
        step: 3,
        title: 'Shipment Picked Up',
        timestamp: currentStep >= 3 ? `${pickupDate} · 11:15 PKT` : 'Pending',
        detail:
          currentStep >= 3
            ? `Cargo loaded and cleared ${pickupCity} terminal gate.`
            : `Scheduled pickup from ${pickupCity}.`,
      },
      {
        step: 4,
        title: 'In Transit',
        timestamp: currentStep >= 4 ? 'Corridor Active' : 'Pending',
        detail: checkpoint,
      },
      {
        step: 5,
        title: 'Delivered',
        timestamp: isDelivered
          ? matchedLoad?.deliveredAt || matchedCompleted?.deliveredAt || 'Delivered'
          : `Expected ${deliveryCity} Arrival`,
        detail: isDelivered
          ? `Consignment unloaded and signed off at ${deliveryCity}.`
          : `Awaiting arrival and digital bilty sign-off at ${deliveryCity}.`,
      },
    ],
    activityHistory: [
      {
        id: `EVT-DYN-1-${loadRef}`,
        time: isDelivered ? 'Confirmed' : 'Latest Update',
        title: isDelivered
          ? `Delivery Confirmed at ${deliveryCity}`
          : isOpen
          ? `Load ${loadRef} Published (${pickupCity} → ${deliveryCity})`
          : `Checkpoint: ${checkpoint}`,
        description: isDelivered
          ? 'Digital bilty signed and archived in shipment history.'
          : isOpen
          ? 'Open for carrier freight quotes.'
          : 'Highway transit active with assigned carrier.',
      },
    ],
    deliveryProof: isDelivered
      ? {
          biltyRef: `BLT-${loadRef.replace(/\D/g, '') || '77400'}`,
          receivedBy: `${deliveryCity} Warehouse Supervisor`,
          signedAt:
            matchedLoad?.deliveredAt ||
            matchedCompleted?.deliveredAt ||
            'Confirmed',
          condition: 'Full consignment delivered intact',
        }
      : null,
  };
}

export function ShipmentDetailsPage({
  backTo = '/',
  backLabel = 'Back',
  standalone = false,
}) {
  const {shipmentId} = useParams();
  const outlet = useOutletContext() || {};

  const [shipments, setShipments] = useState(TRACKABLE_SHIPMENTS);

  const findExisting = (id, list) =>
    list.find((s) => s.id === id || s.loadRef === id);

  const [selectedId, setSelectedId] = useState(() => {
    const preset = findExisting(shipmentId, TRACKABLE_SHIPMENTS);
    return preset ? preset.id : TRACKABLE_SHIPMENTS[0].id;
  });

  // Contact Carrier modal state
  const [contactOpen, setContactOpen] = useState(false);
  const [carrierMessage, setCarrierMessage] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState('');

  useEffect(() => {
    if (!shipmentId) return;
    const matchInState = findExisting(shipmentId, shipments);
    if (matchInState) {
      setSelectedId(matchInState.id);
      return;
    }
    const synthesized = buildDynamicShipment(shipmentId, outlet);
    if (synthesized) {
      setShipments((prev) => {
        if (findExisting(shipmentId, prev)) return prev;
        return [synthesized, ...prev];
      });
      setSelectedId(synthesized.id);
    }
  }, [shipmentId]);

  const shipment =
    shipments.find((s) => s.id === selectedId) ||
    buildDynamicShipment(shipmentId, outlet) ||
    shipments[0];

  useEffect(() => {
    if (!contactOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setContactOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contactOpen]);

  function handleSelectShipment(id) {
    setSelectedId(id);
    setMessageSent(false);
  }

  function handleAdvanceDemoStatus() {
    if (shipment.currentStep >= 5) return;

    const nextStep = shipment.currentStep + 1;
    const isNowDelivered = nextStep === 5;

    setShipments((prev) => {
      const exists = prev.some((item) => item.id === shipment.id);
      const baseList = exists ? prev : [shipment, ...prev];
      return baseList.map((item) => {
        if (item.id !== shipment.id) return item;
        return {
          ...item,
          currentStep: nextStep,
          status: isNowDelivered ? 'Delivered' : 'In Transit',
          currentCheckpoint: isNowDelivered
            ? `Delivered · ${item.destination.city} Terminal`
            : item.currentCheckpoint,
          activityHistory: [
            {
              id: `EVT-${Date.now()}`,
              time: 'Just now (Demo Update)',
              title: isNowDelivered
                ? `Delivery Confirmed at ${item.destination.city}`
                : `Milestone ${nextStep} Completed`,
              description: isNowDelivered
                ? 'Signed digital bilty logged and warehouse receipt recorded.'
                : 'Updated shipment milestone in local React state.',
            },
            ...item.activityHistory,
          ],
          deliveryProof: isNowDelivered
            ? {
                biltyRef: `BLT-${Math.floor(10000 + Math.random() * 89999)}`,
                receivedBy: 'Warehouse Receiving Supervisor',
                signedAt: 'Today · Confirmed',
                condition: 'Full consignment delivered intact',
              }
            : item.deliveryProof,
        };
      });
    });
  }

  function handleCopyPhone(phone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    setCopiedPhone(phone);
    window.setTimeout(() => setCopiedPhone(''), 1800);
  }

  function handleSendCarrierMessage(event) {
    event.preventDefault();
    if (!carrierMessage.trim()) return;
    setMessageSent(true);
    setCarrierMessage('');
  }

  const isDelivered = shipment.currentStep >= 5 || shipment.status === 'Delivered';

  return (
    <div
      className={
        standalone
          ? 'bg-[#F4F6F8] min-h-[calc(100vh-4rem)] py-8'
          : ''
      }
    >
      <div
        className={
          standalone
            ? 'max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6'
            : 'space-y-6'
        }
      >
        {/* Top Bar: Back Link + Sample Shipment Switcher + Contact Carrier */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>

            <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
              |
            </span>

            {/* Quick Demo Consignment Switcher */}
            <div
              role="group"
              aria-label="Switch sample shipment"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[4px] bg-white border border-[#D8E0E8]"
            >
              {shipments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectShipment(item.id)}
                  className={[
                    'min-h-[32px] px-2.5 rounded-[3px] font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums',
                    selectedId === item.id
                      ? 'bg-[#0B192C] text-[#E0A82E]'
                      : 'text-[#475569] hover:text-[#0B192C] hover:bg-[#F4F6F8]',
                  ].join(' ')}
                >
                  {item.id}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isDelivered ? (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={CheckCircle2}
                onClick={handleAdvanceDemoStatus}
              >
                Simulate Delivery
              </Button>
            ) : null}
            <Button
              variant="accent"
              size="md"
              leftIcon={Phone}
              onClick={() => {
                setMessageSent(false);
                setContactOpen(true);
              }}
            >
              Contact Carrier
            </Button>
          </div>
        </div>

        {/* Main Summary Header Panel */}
        <Card padding="lg" surface="white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-[#E2E8F0]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                  {shipment.id}
                </span>
                <span className="text-xs text-[#64748B] font-mono">
                  Load Ref: {shipment.loadRef}
                </span>
                <ShipmentStatus status={shipment.status} />
              </div>

              <h1 className="mt-2 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#0B192C]">
                {shipment.pickupLocation.city} → {shipment.destination.city}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">{shipment.corridor}</p>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 lg:text-right shrink-0">
              <div>
                <dt className="text-xs text-[#64748B]">Booking Amount</dt>
                <dd className="mt-1 font-mono text-lg font-bold text-[#0B192C] tabular-nums">
                  PKR {shipment.bookingAmountPkr.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Pickup Date</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F1E33] tabular-nums">
                  {shipment.pickupDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Expected Delivery</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-[#0F1E33] tabular-nums">
                  {shipment.expectedDeliveryDate}
                </dd>
              </div>
            </dl>
          </div>

          {/* Route & Cargo Snapshot Grid */}
          <dl className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                <span>Pickup Location</span>
              </dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.pickupLocation.city}
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">
                {shipment.pickupLocation.address}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>Destination</span>
              </dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.destination.city}
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">
                {shipment.destination.address}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-[#64748B]">Cargo Information</dt>
              <dd className="font-bold text-[#0B192C] mt-1">
                {shipment.cargo.category} ·{' '}
                <span className="font-mono tabular-nums">
                  {shipment.cargo.weightTons} Tons
                </span>
              </dd>
              <dd className="text-xs text-[#475569] mt-0.5">{shipment.cargo.packaging}</dd>
            </div>
          </dl>
        </Card>

        {/* 5-Step Shipment Progress Timeline */}
        <Card padding="lg" surface="white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                Shipment Progress Timeline
              </h2>
              <p className="text-xs text-[#64748B]">
                Milestones from booking confirmation to warehouse delivery
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
              Stage {shipment.currentStep} of 5
            </span>
          </div>

          <ol className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {shipment.timeline.map((item) => {
              const isCompleted = item.step < shipment.currentStep || isDelivered;
              const isCurrent = item.step === shipment.currentStep && !isDelivered;

              return (
                <li
                  key={item.step}
                  className={[
                    'rounded-[4px] border p-3.5 flex flex-col justify-between transition-colors',
                    isCompleted
                      ? 'bg-[#F0FDFA] border-[#99F6E4]'
                      : isCurrent
                      ? 'bg-[#FEF9EC] border-[#E0A82E]'
                      : 'bg-[#F4F6F8] border-[#D8E0E8]',
                  ].join(' ')}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                        0{item.step}
                      </span>
                      {isCompleted ? (
                        <CheckCircle2
                          className="h-4 w-4 text-[#0F766E] shrink-0"
                          aria-hidden="true"
                        />
                      ) : isCurrent ? (
                        <Truck
                          className="h-4 w-4 text-[#B45309] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className="h-2 w-2 rounded-full bg-[#CBD5E1]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="mt-2.5 font-display text-sm font-bold text-[#0B192C]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>

                  <p className="mt-3 pt-2.5 border-t border-[#E2E8F0] font-mono text-[11px] text-[#64748B] tabular-nums">
                    {item.timestamp}
                  </p>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* Main 12-Col Grid: Map + Activity History vs Assigned Carrier/Driver/Vehicle + POD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <CorridorMapPlaceholder
              pickupCity={shipment.pickupLocation.city}
              destinationCity={shipment.destination.city}
              corridorLabel={shipment.corridor}
              currentCheckpoint={shipment.currentCheckpoint}
              isDelivered={isDelivered}
            />

            {/* Shipment Activity History */}
            <Card padding="none" surface="white" className="overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    Shipment Activity History
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Chronological dispatch logs &amp; toll plaza updates
                  </p>
                </div>
                <Calendar className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {shipment.activityHistory.map((event) => (
                  <div
                    key={event.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0B192C]">{event.title}</p>
                      <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                      {event.time}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right 5 Columns: Carrier, Driver, Vehicle + Delivery Proof Placeholder */}
          <div className="lg:col-span-5 space-y-6">
            <Card padding="lg" surface="white" className="space-y-4">
              <div className="pb-4 border-b border-[#E2E8F0]">
                <h2 className="font-display text-base font-bold text-[#0B192C]">
                  Carrier &amp; Fleet Assignment
                </h2>
                <p className="text-xs text-[#64748B]">Assigned dispatch record</p>
              </div>

              <dl className="space-y-3.5 text-sm">
                <div>
                  <dt className="text-xs text-[#64748B]">Assigned Carrier</dt>
                  <dd className="font-bold text-[#0B192C] mt-0.5">
                    {shipment.carrier.companyName}
                  </dd>
                  <dd className="text-xs text-[#475569] mt-0.5">
                    {shipment.carrier.city} Hub · {shipment.carrier.rating}★ Corridor Rating
                  </dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Assigned Driver</dt>
                  <dd className="font-bold text-[#0B192C] mt-0.5">
                    {shipment.driver.name}
                  </dd>
                  <dd className="font-mono text-xs text-[#475569] mt-0.5 tabular-nums">
                    {shipment.driver.phone} · {shipment.driver.license}
                  </dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Assigned Vehicle</dt>
                  <dd className="font-mono font-bold text-[#0B192C] mt-0.5">
                    {shipment.vehicle.plate}
                  </dd>
                  <dd className="text-xs text-[#475569] mt-0.5">{shipment.vehicle.type}</dd>
                </div>

                <div className="pt-3.5 border-t border-[#E2E8F0]">
                  <dt className="text-xs text-[#64748B]">Cargo Dispatch Notes</dt>
                  <dd className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                    {shipment.cargo.notes}
                  </dd>
                </div>
              </dl>

              <div className="pt-3.5 border-t border-[#E2E8F0]">
                <Button
                  variant="primary"
                  fullWidth
                  leftIcon={Phone}
                  onClick={() => {
                    setMessageSent(false);
                    setContactOpen(true);
                  }}
                >
                  Contact Carrier
                </Button>
              </div>
            </Card>

            {/* Delivery Proof Placeholder */}
            <Card padding="lg" surface="white">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    Delivery Proof (POD)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Digital bilty &amp; warehouse gate receipt
                  </p>
                </div>
                <FileCheck2
                  className={`h-5 w-5 shrink-0 ${
                    isDelivered ? 'text-[#0F766E]' : 'text-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
              </div>

              {isDelivered && shipment.deliveryProof ? (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 text-[#0F766E] flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Signed Proof of Delivery Logged</span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <dt className="text-[#64748B]">Bilty Reference</dt>
                      <dd className="font-mono font-bold text-[#0B192C] mt-0.5">
                        {shipment.deliveryProof.biltyRef}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Signed At</dt>
                      <dd className="font-mono font-bold text-[#0B192C] mt-0.5 tabular-nums">
                        {shipment.deliveryProof.signedAt}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748B]">Received By</dt>
                      <dd className="font-bold text-[#0B192C] mt-0.5">
                        {shipment.deliveryProof.receivedBy}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748B]">Inspection Note</dt>
                      <dd className="text-[#475569] mt-0.5">{shipment.deliveryProof.condition}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="mt-4 rounded-[4px] border border-dashed border-[#CBD5E1] bg-[#F4F6F8] p-5 text-center">
                  <FileCheck2
                    className="h-7 w-7 text-[#64748B] mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold text-[#0B192C]">
                    Awaiting Destination Sign-Off
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                    Signed digital bilty and receiver stamp will appear here once the truck reaches{' '}
                    {shipment.destination.city}.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Contact Carrier Demo Modal */}
        {contactOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-carrier-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071220]/70 animate-pd-enter"
          >
            <div className="w-full max-w-md rounded-[4px] bg-white border border-[#D8E0E8] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h2
                    id="contact-carrier-title"
                    className="font-display text-lg font-bold text-[#0B192C]"
                  >
                    Contact {shipment.carrier.companyName}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Consignment {shipment.id} · {shipment.pickupLocation.city} →{' '}
                    {shipment.destination.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  aria-label="Close contact carrier dialog"
                  className="min-h-[34px] min-w-[34px] rounded-[4px] inline-flex items-center justify-center text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#0B192C] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64748B]">Carrier Dispatch Desk</p>
                    <p className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {shipment.carrier.dispatchPhone}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={copiedPhone === shipment.carrier.dispatchPhone ? Check : Copy}
                    onClick={() => handleCopyPhone(shipment.carrier.dispatchPhone)}
                  >
                    {copiedPhone === shipment.carrier.dispatchPhone ? 'Copied' : 'Copy'}
                  </Button>
                </div>

                <div className="rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64748B]">
                      Driver ({shipment.driver.name})
                    </p>
                    <p className="font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {shipment.driver.phone}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={copiedPhone === shipment.driver.phone ? Check : Copy}
                    onClick={() => handleCopyPhone(shipment.driver.phone)}
                  >
                    {copiedPhone === shipment.driver.phone ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <form onSubmit={handleSendCarrierMessage} className="mt-4 space-y-4">
                <Textarea
                  id="carrier-dispatch-note"
                  label="Quick Dispatch Note (Demo)"
                  rows={3}
                  placeholder="Share gate entry code, warehouse supervisor phone, or unloading slot..."
                  value={carrierMessage}
                  onChange={(e) => {
                    setCarrierMessage(e.target.value);
                    if (messageSent) setMessageSent(false);
                  }}
                />

                {messageSent ? (
                  <div
                    role="status"
                    className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] p-3 text-xs font-medium text-[#0F766E] flex items-center gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Demo message queued for {shipment.carrier.companyName}.</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <Button type="button" variant="ghost" onClick={() => setContactOpen(false)}>
                    Close
                  </Button>
                  <Button type="submit" variant="accent" leftIcon={MessageSquare}>
                    Send Note
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
