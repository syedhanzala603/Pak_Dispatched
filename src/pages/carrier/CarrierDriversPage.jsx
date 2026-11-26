import {useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {CheckCircle2, Phone, Plus, ShieldCheck, Truck, User} from 'lucide-react';
import {Button, Card, Input, Select} from '../../components/ui/index.js';
import {SHIPPER_CITIES} from '../../data/shipperData.js';

export function CarrierDriversPage() {
  const {drivers, vehicles, addDriver} = useOutletContext();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [assignedVehicle, setAssignedVehicle] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState({});
  const [addedName, setAddedName] = useState('');

  function handleAddDriver(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter driver full name.';
    const digits = phone.replace(/[\s\-+()]/g, '');
    if (!phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = 'Enter valid Pakistani mobile number.';
    }
    if (!city) nextErrors.city = 'Select base city.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const driverName = name.trim();
    addDriver({
      name: driverName,
      phone: phone.trim(),
      licenseType: 'HTV Valid · 2029',
      assignedVehicle: assignedVehicle || 'Unassigned',
      city,
    });

    setName('');
    setPhone('');
    setAssignedVehicle('');
    setCity('');
    setErrors({});
    setAddedName(driverName);
    setShowAdd(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Drivers
          </h1>
          <p className="mt-1 text-sm text-[#AAB6C5]">
            HTV-licensed highway drivers assigned to your fleet vehicles.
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
          {showAdd ? 'Close Form' : 'Add Driver'}
        </Button>
      </div>

      {addedName ? (
        <div
          role="status"
          className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 flex items-center gap-2.5 text-sm text-[#5EEAD4]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-medium">
            Driver {addedName} added to your verified roster.
          </span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg">
          <form onSubmit={handleAddDriver} noValidate className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">
              Add Fleet Driver
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                id="drv-name"
                label="Full Name"
                placeholder="e.g., Rashid Mehmood"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({...p, name: ''}));
                }}
                error={errors.name}
              />
              <Input
                id="drv-phone"
                label="Mobile Number"
                placeholder="0300-1234567"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((p) => ({...p, phone: ''}));
                }}
                error={errors.phone}
              />
              <Select
                id="drv-veh"
                label="Assigned Vehicle"
                options={vehicles.map((v) => v.registration)}
                placeholder="Select vehicle"
                value={assignedVehicle}
                onChange={(e) => setAssignedVehicle(e.target.value)}
              />
              <Select
                id="drv-city"
                label="Base City"
                required
                options={SHIPPER_CITIES}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (errors.city) setErrors((p) => ({...p, city: ''}));
                }}
                error={errors.city}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent">
                Save Driver
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {drivers.map((driver) => (
          <Card key={driver.id} hoverable padding="md">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-lg bg-[#172231] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center shrink-0">
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-[#F5F7FA]">
                    {driver.name}
                  </h2>
                  <p className="text-xs text-[#8A99AD]">{driver.city}</p>
                </div>
              </div>
              <span
                className={[
                  'text-xs font-semibold',
                  driver.status === 'Available' ? 'text-[#5EEAD4]' : 'text-[#7DD3FC]',
                ].join(' ')}
              >
                {driver.status}
              </span>
            </div>

            <div className="mt-4 pt-4 border-t border-[#2D3B4D] space-y-2 text-xs text-[#AAB6C5]">
              <p className="flex items-center gap-2 font-mono tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[#8A99AD]" aria-hidden="true" />
                <span>{driver.phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-[#8A99AD]" aria-hidden="true" />
                <span>Assigned: {driver.assignedVehicle}</span>
              </p>
              <p className="flex items-center gap-2 text-[#5EEAD4] font-medium">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{driver.licenseType}</span>
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
