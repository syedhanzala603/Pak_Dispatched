import {useEffect, useState} from 'react';
import {Link, useOutletContext, useParams} from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  User,
  Weight,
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
      license: isOpen ? 'HTV Verified on Dispatch' : 'HTV-PK-55419',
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
          ? 'Open for verified carrier quotes.'
          : 'Highway transit active with verified carrier.',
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
                ? 'Signed digital bilty logged and warehouse receipt verified.'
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
          ? 'max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6'
          : 'space-y-6'
      }
    >
      {/* Top Bar: Back Link + Sample Shipment Switcher + Contact Carrier */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F7FA] hover:text-[#F4B942] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <span className="text-[#2D3B4D] hidden sm:inline" aria-hidden="true">
            |
          </span>

          {/* Quick Demo Consignment Switcher */}
          <div
            role="group"
            aria-label="Switch sample shipment"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#172231] border border-[#2D3B4D]"
          >
            {shipments.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectShipment(item.id)}
                className={[
                  'min-h-[34px] px-3 rounded-md font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums',
                  selectedId === item.id
                    ? 'bg-[#25364A] text-[#F4B942] border border-[#364960]'
                    : 'text-[#AAB6C5] hover:text-[#F5F7FA]',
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

      {/* Main Summary Header Card */}
      <Card padding="lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#2D3B4D]">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#F4B942] tabular-nums">
                {shipment.id}
              </span>
              <span className="text-xs text-[#8A99AD] font-mono">
                Load Ref: {shipment.loadRef}
              </span>
              <ShipmentStatus status={shipment.status} />
            </div>

            <h1 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
              {shipment.pickupLocation.city} → {shipment.destination.city}
            </h1>
            <p className="mt-1 text-sm text-[#AAB6C5]">{shipment.corridor}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 lg:text-right shrink-0">
            <div>
              <p className="text-xs text-[#8A99AD]">Booking Amount</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#F4B942] tabular-nums">
                PKR {shipment.bookingAmountPkr.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8A99AD]">Pickup Date</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7FA] tabular-nums">
                {shipment.pickupDate}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8A99AD]">Expected Delivery</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#F5F7FA] tabular-nums">
                {shipment.expectedDeliveryDate}
              </p>
            </div>
          </div>
        </div>

        {/* Route & Cargo Snapshot Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 text-[#F4B942] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#8A99AD]">Pickup Location</p>
              <p className="font-semibold text-[#F5F7FA] mt-0.5">
                {shipment.pickupLocation.city}
              </p>
              <p className="text-xs text-[#AAB6C5] mt-0.5">
                {shipment.pickupLocation.address}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 text-[#5EEAD4] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#8A99AD]">Destination</p>
              <p className="font-semibold text-[#F5F7FA] mt-0.5">
                {shipment.destination.city}
              </p>
              <p className="text-xs text-[#AAB6C5] mt-0.5">
                {shipment.destination.address}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Package className="h-4 w-4 text-[#8A99AD] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#8A99AD]">Cargo Information</p>
              <p className="font-semibold text-[#F5F7FA] mt-0.5">
                {shipment.cargo.category} ·{' '}
                <span className="font-mono tabular-nums">
                  {shipment.cargo.weightTons} Tons
                </span>
              </p>
              <p className="text-xs text-[#AAB6C5] mt-0.5">{shipment.cargo.packaging}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* 5-Step Shipment Progress Timeline */}
      <Card padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-6 border-b border-[#2D3B4D]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
              Shipment Progress Timeline
            </h2>
            <p className="text-xs text-[#8A99AD]">
              Verified milestones from booking confirmation to warehouse delivery
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#F4B942] tabular-nums">
            Stage {shipment.currentStep} of 5
          </span>
        </div>

        <ol className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {shipment.timeline.map((item) => {
            const isCompleted = item.step < shipment.currentStep || isDelivered;
            const isCurrent = item.step === shipment.currentStep && !isDelivered;

            return (
              <li
                key={item.step}
                className={[
                  'rounded-xl border p-4 flex flex-col justify-between transition-colors',
                  isCompleted
                    ? 'bg-[#0F2F2E]/70 border-[#1E5C58]'
                    : isCurrent
                    ? 'bg-[#2B2415] border-[#F4B942]'
                    : 'bg-[#172231] border-[#2D3B4D]',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#F5F7FA] tabular-nums">
                      0{item.step}
                    </span>
                    {isCompleted ? (
                      <CheckCircle2
                        className="h-4 w-4 text-[#5EEAD4] shrink-0"
                        aria-hidden="true"
                      />
                    ) : isCurrent ? (
                      <Truck
                        className="h-4 w-4 text-[#F4B942] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="h-2.5 w-2.5 rounded-full bg-[#2D3B4D]"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <h3 className="mt-3 font-display text-sm font-bold text-[#F5F7FA]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#AAB6C5] leading-relaxed">
                    {item.detail}
                  </p>
                </div>

                <p className="mt-4 pt-3 border-t border-[#2D3B4D]/70 font-mono text-[11px] text-[#8A99AD] tabular-nums">
                  {item.timestamp}
                </p>
              </li>
            );
          })}
        </ol>
      </Card>

      {/* Main 12-Col Grid: Map + Activity History vs Assigned Carrier/Driver/Vehicle + POD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Corridor Map + Shipment Activity History */}
        <div className="lg:col-span-7 space-y-6">
          <CorridorMapPlaceholder
            pickupCity={shipment.pickupLocation.city}
            destinationCity={shipment.destination.city}
            corridorLabel={shipment.corridor}
            currentCheckpoint={shipment.currentCheckpoint}
            isDelivered={isDelivered}
          />

          {/* Shipment Activity History */}
          <Card padding="none" className="overflow-hidden">
            <div className="p-5 border-b border-[#2D3B4D] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                  Shipment Activity History
                </h2>
                <p className="text-xs text-[#8A99AD]">
                  Chronological dispatch logs &amp; toll plaza updates
                </p>
              </div>
              <Calendar className="h-4 w-4 text-[#8A99AD]" aria-hidden="true" />
            </div>

            <div className="divide-y divide-[#2D3B4D]">
              {shipment.activityHistory.map((event) => (
                <div key={event.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#F5F7FA]">{event.title}</p>
                    <p className="mt-1 text-xs text-[#AAB6C5] leading-relaxed">
                      {event.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#8A99AD] whitespace-nowrap shrink-0 tabular-nums">
                    {event.time}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right 5 Columns: Carrier, Driver, Vehicle + Delivery Proof Placeholder */}
        <div className="lg:col-span-5 space-y-6">
          {/* Assigned Carrier, Driver & Vehicle */}
          <Card padding="lg" className="space-y-5">
            <div className="pb-4 border-b border-[#2D3B4D] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                  Carrier &amp; Fleet Assignment
                </h2>
                <p className="text-xs text-[#8A99AD]">Verified dispatch credentials</p>
              </div>
              <ShieldCheck className="h-5 w-5 text-[#5EEAD4] shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Building2 className="h-4 w-4 text-[#F4B942] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#8A99AD]">Assigned Carrier</p>
                  <p className="font-semibold text-[#F5F7FA] mt-0.5">
                    {shipment.carrier.companyName}
                  </p>
                  <p className="text-xs text-[#AAB6C5] mt-0.5">
                    {shipment.carrier.city} Hub · {shipment.carrier.rating}★ Corridor Rating
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#2D3B4D]">
                <User className="h-4 w-4 text-[#F4B942] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#8A99AD]">Assigned Driver</p>
                  <p className="font-semibold text-[#F5F7FA] mt-0.5">
                    {shipment.driver.name}
                  </p>
                  <p className="font-mono text-xs text-[#AAB6C5] mt-0.5 tabular-nums">
                    {shipment.driver.phone} · {shipment.driver.license}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#2D3B4D]">
                <Truck className="h-4 w-4 text-[#F4B942] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#8A99AD]">Assigned Vehicle</p>
                  <p className="font-mono font-semibold text-[#F5F7FA] mt-0.5">
                    {shipment.vehicle.plate}
                  </p>
                  <p className="text-xs text-[#AAB6C5] mt-0.5">{shipment.vehicle.type}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4 border-t border-[#2D3B4D]">
                <Weight className="h-4 w-4 text-[#F4B942] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#8A99AD]">Cargo Dispatch Notes</p>
                  <p className="text-xs text-[#AAB6C5] mt-0.5 leading-relaxed">
                    {shipment.cargo.notes}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#2D3B4D]">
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
          <Card padding="lg" surface={isDelivered ? 'white' : 'grey'}>
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#2D3B4D]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                  Delivery Proof (POD)
                </h2>
                <p className="text-xs text-[#8A99AD]">
                  Digital bilty &amp; warehouse gate receipt
                </p>
              </div>
              <FileCheck2
                className={`h-5 w-5 shrink-0 ${
                  isDelivered ? 'text-[#5EEAD4]' : 'text-[#8A99AD]'
                }`}
                aria-hidden="true"
              />
            </div>

            {isDelivered && shipment.deliveryProof ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 text-[#5EEAD4] flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Signed Proof of Delivery Verified</span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <p className="text-[#8A99AD]">Bilty Reference</p>
                    <p className="font-mono font-semibold text-[#F5F7FA] mt-0.5">
                      {shipment.deliveryProof.biltyRef}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#8A99AD]">Signed At</p>
                    <p className="font-mono font-semibold text-[#F5F7FA] mt-0.5 tabular-nums">
                      {shipment.deliveryProof.signedAt}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[#8A99AD]">Received By</p>
                    <p className="font-semibold text-[#F5F7FA] mt-0.5">
                      {shipment.deliveryProof.receivedBy}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[#8A99AD]">Inspection Note</p>
                    <p className="text-[#AAB6C5] mt-0.5">{shipment.deliveryProof.condition}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-[#2D3B4D] bg-[#101722] p-6 text-center">
                <FileCheck2
                  className="h-8 w-8 text-[#8A99AD] mx-auto mb-2.5"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-[#F5F7FA]">
                  Awaiting Destination Sign-Off
                </p>
                <p className="mt-1 text-xs text-[#8A99AD] leading-relaxed">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060B12]/75 backdrop-blur-xs animate-pd-enter"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#1C2A3A] border border-[#2D3B4D] p-6 sm:p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2D3B4D]">
              <div>
                <h2
                  id="contact-carrier-title"
                  className="font-display text-lg font-bold text-[#F5F7FA]"
                >
                  Contact {shipment.carrier.companyName}
                </h2>
                <p className="text-xs text-[#8A99AD] mt-0.5">
                  Consignment {shipment.id} · {shipment.pickupLocation.city} →{' '}
                  {shipment.destination.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label="Close contact carrier dialog"
                className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-[#AAB6C5] hover:bg-[#172231] hover:text-[#F5F7FA] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-lg bg-[#172231] border border-[#2D3B4D] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#8A99AD]">Carrier Dispatch Desk</p>
                  <p className="font-mono text-sm font-bold text-[#F5F7FA] tabular-nums">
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

              <div className="rounded-lg bg-[#172231] border border-[#2D3B4D] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#8A99AD]">
                    Driver ({shipment.driver.name})
                  </p>
                  <p className="font-mono text-sm font-bold text-[#F5F7FA] tabular-nums">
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

            <form onSubmit={handleSendCarrierMessage} className="mt-5 space-y-4">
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
                  className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3 text-xs font-medium text-[#5EEAD4] flex items-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Demo message queued for {shipment.carrier.companyName}.</span>
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-2">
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
  );
}
