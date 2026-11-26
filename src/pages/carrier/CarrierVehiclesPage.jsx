import {useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {CheckCircle2, Plus, Truck} from 'lucide-react';
import {Button, Card, Input, Select} from '../../components/ui/index.js';
import {SHIPPER_CITIES, TRUCK_REQUIREMENTS} from '../../data/shipperData.js';

export function CarrierVehiclesPage() {
  const {vehicles, addVehicle} = useOutletContext();
  const [showAdd, setShowAdd] = useState(false);
  const [registration, setRegistration] = useState('');
  const [truckType, setTruckType] = useState('');
  const [capacityTons, setCapacityTons] = useState('');
  const [homeHub, setHomeHub] = useState('');
  const [errors, setErrors] = useState({});
  const [addedPlate, setAddedPlate] = useState('');

  function handleAddVehicle(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!registration.trim()) nextErrors.registration = 'Enter plate number (e.g. LHR-9920).';
    if (!truckType) nextErrors.truckType = 'Select truck type.';
    const cap = Number(capacityTons);
    if (!capacityTons || Number.isNaN(cap) || cap < 1) {
      nextErrors.capacityTons = 'Enter valid tonnage capacity.';
    }
    if (!homeHub) nextErrors.homeHub = 'Select home terminal city.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const plate = registration.trim().toUpperCase();
    addVehicle({
      registration: plate,
      truckType,
      capacityTons: cap,
      homeHub,
    });

    setRegistration('');
    setTruckType('');
    setCapacityTons('');
    setHomeHub('');
    setErrors({});
    setAddedPlate(plate);
    setShowAdd(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            My Vehicles
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            Manage your registered trucks, container trailers, and terminal availability.
          </p>
        </div>

        <Button
          variant="accent"
          leftIcon={Plus}
          onClick={() => {
            setShowAdd((prev) => !prev);
            setErrors({});
          }}
        >
          {showAdd ? 'Close Form' : 'Add Vehicle'}
        </Button>
      </div>

      {addedPlate ? (
        <div
          role="status"
          className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 flex items-center gap-2.5 text-sm text-[#5EEAD4]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">
            Vehicle {addedPlate} added to your active fleet roster.
          </span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg">
          <form onSubmit={handleAddVehicle} noValidate className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">
              Register Fleet Vehicle
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                id="veh-reg"
                label="Registration Plate"
                placeholder="e.g., LHR-9920"
                required
                value={registration}
                onChange={(e) => {
                  setRegistration(e.target.value);
                  if (errors.registration) setErrors((p) => ({...p, registration: ''}));
                }}
                error={errors.registration}
              />
              <Select
                id="veh-type"
                label="Truck Type"
                required
                options={TRUCK_REQUIREMENTS}
                value={truckType}
                onChange={(e) => {
                  setTruckType(e.target.value);
                  if (errors.truckType) setErrors((p) => ({...p, truckType: ''}));
                }}
                error={errors.truckType}
              />
              <Input
                id="veh-cap"
                type="number"
                min="1"
                label="Capacity (Tons)"
                placeholder="e.g., 22"
                required
                value={capacityTons}
                onChange={(e) => {
                  setCapacityTons(e.target.value);
                  if (errors.capacityTons) setErrors((p) => ({...p, capacityTons: ''}));
                }}
                error={errors.capacityTons}
              />
              <Select
                id="veh-hub"
                label="Home City Hub"
                required
                options={SHIPPER_CITIES}
                value={homeHub}
                onChange={(e) => {
                  setHomeHub(e.target.value);
                  if (errors.homeHub) setErrors((p) => ({...p, homeHub: ''}));
                }}
                error={errors.homeHub}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent">
                Save Vehicle
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id} hoverable padding="md">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="h-10 w-10 rounded-lg bg-[#172231] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center shrink-0">
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-xs text-[#8A99AD] tabular-nums">{vehicle.id}</p>
                  <h2 className="font-display text-lg font-bold text-[#F5F7FA] mt-0.5">
                    {vehicle.registration}
                  </h2>
                  <p className="text-xs text-[#AAB6C5] mt-1">{vehicle.truckType}</p>
                </div>
              </div>

              <span
                className={[
                  'text-xs font-semibold',
                  vehicle.status === 'Available' ? 'text-[#5EEAD4]' : 'text-[#7DD3FC]',
                ].join(' ')}
              >
                {vehicle.status}
              </span>
            </div>

            <div className="mt-4 pt-4 border-t border-[#2D3B4D] flex items-center justify-between text-xs text-[#AAB6C5]">
              <span>Home Terminal: {vehicle.homeHub}</span>
              <span className="font-mono font-semibold text-[#F4B942] tabular-nums">
                Max {vehicle.capacityTons} Tons
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
