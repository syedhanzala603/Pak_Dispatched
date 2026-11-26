import {useState} from 'react';
import {useNavigate, useOutletContext} from 'react-router-dom';
import {CheckCircle2, Clock, MapPin, Truck, User} from 'lucide-react';
import {Button, Card} from '../../components/ui/index.js';

export function CarrierActiveBookingsPage() {
  const navigate = useNavigate();
  const {activeBookings, markBookingDelivered} = useOutletContext();
  const [completedNotice, setCompletedNotice] = useState('');

  function handleMarkDelivered(booking) {
    markBookingDelivered(booking.id);
    setCompletedNotice(
      `${booking.id} (${booking.route}) marked delivered and added to Completed Deliveries.`
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Active Bookings
        </h1>
        <p className="mt-1 text-sm text-[#AAB6C5]">
          Manage confirmed shipments currently assigned to your fleet and drivers.
        </p>
      </div>

      {completedNotice ? (
        <div
          role="status"
          className="rounded-xl bg-[#0F2F2E] border border-[#1E5C58] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#5EEAD4]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{completedNotice}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/dashboard/carrier/completed')}
          >
            View Completed
          </Button>
        </div>
      ) : null}

      {activeBookings.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="font-display text-base font-semibold text-[#F5F7FA]">
            No active bookings on the road
          </p>
          <p className="mt-1 text-sm text-[#8A99AD]">
            Browse open shipper loads and submit bids to book new corridor trips.
          </p>
          <div className="mt-5">
            <Button
              variant="accent"
              onClick={() => navigate('/dashboard/carrier/find-loads')}
            >
              Find Loads
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {activeBookings.map((booking) => (
            <Card key={booking.id} padding="lg">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#2D3B4D]">
                <div>
                  <p className="font-mono text-xs text-[#F4B942] tabular-nums">
                    {booking.id} · {booking.loadId} · {booking.shipperName}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-[#F5F7FA]">
                    {booking.route}
                  </h2>
                  <p className="mt-1 text-xs text-[#AAB6C5]">{booking.cargoSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-[#8A99AD]">Agreed Rate</p>
                    <p className="font-mono text-lg font-bold text-[#F4B942] tabular-nums">
                      PKR {booking.agreedPricePkr.toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigate(`/dashboard/carrier/shipments/${booking.loadId}`)
                    }
                  >
                    View Shipment
                  </Button>
                  <Button
                    variant="accent"
                    size="sm"
                    leftIcon={CheckCircle2}
                    onClick={() => handleMarkDelivered(booking)}
                  >
                    Mark Delivered
                  </Button>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-medium text-[#AAB6C5] mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[#F5F7FA]">
                    <MapPin className="h-3.5 w-3.5 text-[#F4B942]" aria-hidden="true" />
                    <span>Checkpoint: {booking.checkpoint}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#F4B942] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#8A99AD]" aria-hidden="true" />
                    <span>ETA: {booking.eta}</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#101722] border border-[#2D3B4D] overflow-hidden">
                  <div
                    className="h-full bg-[#F4B942] rounded-full"
                    style={{width: `${booking.progressPercent}%`}}
                  />
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#2D3B4D] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-center gap-2 text-[#AAB6C5]">
                  <User className="h-4 w-4 text-[#F4B942]" aria-hidden="true" />
                  <span>
                    Driver: <strong className="text-[#F5F7FA]">{booking.driverName}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#AAB6C5]">
                  <Truck className="h-4 w-4 text-[#F4B942]" aria-hidden="true" />
                  <span>
                    Vehicle: <strong className="text-[#F5F7FA]">{booking.vehiclePlate}</strong>
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
