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
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            My Vehicles
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage your trucks, container trailers, and terminal availability.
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
          className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#0B192C]">
            Vehicle {addedPlate} added to your fleet roster.
          </span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg">
          <form onSubmit={handleAddVehicle} noValidate className="space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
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

            <div className="flex justify-end gap-3 pt-1">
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id} hoverable padding="md">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="h-9 w-9 rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                  <Truck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-xs text-[#64748B] tabular-nums">{vehicle.id}</p>
                  <h2 className="font-display text-base font-bold text-[#0B192C] mt-0.5">
                    {vehicle.registration}
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">{vehicle.truckType}</p>
                </div>
              </div>

              <span
                className={[
                  'text-xs font-semibold',
                  vehicle.status === 'Available' ? 'text-[#0F766E]' : 'text-[#0369A1]',
                ].join(' ')}
              >
                {vehicle.status}
              </span>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
              <span>Home Terminal: {vehicle.homeHub}</span>
              <span className="font-mono font-semibold text-[#B47B14] tabular-nums">
                Max {vehicle.capacityTons} Tons
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
