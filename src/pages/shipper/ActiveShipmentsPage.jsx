import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {CheckCircle2, MapPin} from 'lucide-react';
import {Button, Card, ShipmentStatus} from '../../components/ui/index.js';

export function ActiveShipmentsPage() {
  const navigate = useNavigate();
  const {loads, markShipmentDelivered} = useOutletContext();
  const [confirmedId, setConfirmedId] = useState('');
  const [busyId, setBusyId] = useState('');

  const activeShipments = loads.filter((load) => load.status === 'In Transit');

  async function handleConfirmDelivery(loadId) {
    setBusyId(loadId);
    try {
      await markShipmentDelivered(loadId);
      setConfirmedId(loadId);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
          Active Shipments
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Monitor corridor transit progress and confirm warehouse arrivals across Pakistan.
        </p>
      </div>

      {confirmedId ? (
        <div
          role="status"
          className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#0F766E] animate-pd-enter"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[#0B192C]">
            <CheckCircle2 className="h-4 w-4 text-[#0F766E] shrink-0" aria-hidden="true" />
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
          <p className="font-display text-base font-semibold text-[#0B192C]">
            No active shipments in transit
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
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
        <div className="space-y-4">
          {activeShipments.map((shipment) => {
            const progress = shipment.progressPercent || 45;
            return (
              <Card key={shipment.id} padding="md" hoverable>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#B47B14] tabular-nums">
                        {shipment.id}
                      </span>
                      <ShipmentStatus status={shipment.status} />
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-bold text-[#0B192C]">
                      {shipment.pickupCity} → {shipment.deliveryCity}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#475569]">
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
                      disabled={busyId === shipment.id}
                      onClick={() => handleConfirmDelivery(shipment.id)}
                    >
                      {busyId === shipment.id ? 'Confirming...' : 'Confirm Delivery'}
                    </Button>
                  </div>
                </div>

                {/* Route Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569] mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[#0F1E33]">
                      <MapPin className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                      <span>
                        Last Checkpoint:{' '}
                        <strong className="font-semibold text-[#0B192C]">
                          {shipment.currentCheckpoint || `${shipment.pickupCity} Toll Gate`}
                        </strong>
                      </span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#0B192C]">
                      {progress}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EEF2F6] border border-[#D8E0E8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B192C] transition-all duration-300"
                      style={{width: `${progress}%`}}
                    />
                  </div>
                </div>

                {/* Carrier & Driver Details */}
                <dl className="mt-4 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Carrier</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B192C]">
                      {shipment.carrierName || 'Assigned Carrier'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Driver</dt>
                    <dd className="mt-0.5 font-semibold text-[#0F1E33]">
                      {shipment.driverName || 'Assigned Driver'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Contact</dt>
                    <dd className="mt-0.5 font-mono text-[#0F1E33] tabular-nums">
                      {shipment.driverPhone || '0300-5541290'}
                    </dd>
                  </div>
                </dl>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
