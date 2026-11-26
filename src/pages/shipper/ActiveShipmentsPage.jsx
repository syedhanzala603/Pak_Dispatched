import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {CheckCircle2, MapPin, Phone, Truck, User} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';

export function ActiveShipmentsPage() {
  const navigate = useNavigate();
  const {loads, markShipmentDelivered} = useOutletContext();
  const [confirmedId, setConfirmedId] = useState('');

  const activeShipments = loads.filter((load) => load.status === 'In Transit');

  function handleConfirmDelivery(loadId) {
    markShipmentDelivered(loadId);
    setConfirmedId(loadId);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Active Shipments
        </h1>
        <p className="mt-1 text-sm text-[#AAB6C5]">
          Monitor live highway progress and confirm warehouse arrivals across Pakistan.
        </p>
      </div>

      {confirmedId ? (
        <div
          role="status"
          className="rounded-xl bg-[#0F2F2E] border border-[#1E5C58] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#5EEAD4]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{confirmedId} marked delivered and moved to Shipment History.</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/dashboard/shipper/history')}
          >
            View History
          </Button>
        </div>
      ) : null}

      {activeShipments.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#F5F7FA]">
            No active shipments in transit
          </p>
          <p className="mt-1 text-sm text-[#8A99AD]">
            Accept a carrier bid or post a new freight load to start tracking.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/bids')}
            >
              Review Bids
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => navigate('/dashboard/shipper/post-load')}
            >
              Post a Load
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {activeShipments.map((shipment) => {
            const progress = shipment.progressPercent || 45;
            return (
              <Card key={shipment.id} padding="lg">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#2D3B4D]">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#F4B942] tabular-nums">
                        {shipment.id}
                      </span>
                      <ShipmentStatus status={shipment.status} />
                    </div>
                    <h2 className="mt-2 font-display text-xl font-bold text-[#F5F7FA]">
                      {shipment.pickupCity} → {shipment.deliveryCity}
                    </h2>
                    <p className="mt-1 text-xs text-[#AAB6C5]">
                      {shipment.cargoCategory} · {shipment.cargoWeight} Tons ·{' '}
                      {shipment.truckType}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        navigate(`/dashboard/shipper/shipments/${shipment.id}`)
                      }
                    >
                      View Tracking
                    </Button>
                    <Button
                      variant="accent"
                      size="sm"
                      leftIcon={CheckCircle2}
                      onClick={() => handleConfirmDelivery(shipment.id)}
                    >
                      Confirm Delivery
                    </Button>
                  </div>
                </div>

                {/* Route Progress Bar */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#AAB6C5] mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[#F5F7FA]">
                      <MapPin className="h-3.5 w-3.5 text-[#F4B942]" aria-hidden="true" />
                      <span>
                        Last Checkpoint:{' '}
                        <strong className="font-semibold">
                          {shipment.currentCheckpoint || `${shipment.pickupCity} Toll Gate`}
                        </strong>
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[#F4B942]">{progress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#101722] border border-[#2D3B4D] overflow-hidden">
                    <div
                      className="h-full bg-[#F4B942] rounded-full transition-all duration-300"
                      style={{width: `${progress}%`}}
                    />
                  </div>
                </div>

                {/* Carrier & Driver Details */}
                <div className="mt-5 pt-5 border-t border-[#2D3B4D] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="flex items-center gap-2 text-[#AAB6C5]">
                    <Truck className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                    <span>
                      Carrier:{' '}
                      <strong className="text-[#F5F7FA]">
                        {shipment.carrierName || 'Assigned Carrier'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#AAB6C5]">
                    <User className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                    <span>
                      Driver:{' '}
                      <strong className="text-[#F5F7FA]">
                        {shipment.driverName || 'Verified Operator'}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#AAB6C5] tabular-nums">
                    <Phone className="h-4 w-4 text-[#F4B942] shrink-0" aria-hidden="true" />
                    <span>{shipment.driverPhone || '0300-5541290'}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
