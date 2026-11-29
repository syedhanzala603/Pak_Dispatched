import {useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {CheckCircle2, Plus, User} from 'lucide-react';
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
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Drivers
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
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
          className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#0B192C]">
            Driver {addedName} added to your driver roster.
          </span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg">
          <form onSubmit={handleAddDriver} noValidate className="space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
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

            <div className="flex justify-end gap-3 pt-1">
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {drivers.map((driver) => (
          <Card key={driver.id} hoverable padding="md">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B192C]">
                    {driver.name}
                  </h2>
                  <p className="text-xs text-[#64748B]">{driver.city}</p>
                </div>
              </div>
              <span
                className={[
                  'text-xs font-semibold',
                  driver.status === 'Available' ? 'text-[#0F766E]' : 'text-[#0369A1]',
                ].join(' ')}
              >
                {driver.status}
              </span>
            </div>

            <dl className="mt-4 pt-3.5 border-t border-[#E2E8F0] space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Contact</dt>
                <dd className="font-mono text-[#0F1E33] tabular-nums">{driver.phone}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Vehicle</dt>
                <dd className="font-mono text-[#475569]">{driver.assignedVehicle}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">License</dt>
                <dd className="text-[#0F766E] font-semibold">{driver.licenseType}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>
    </div>
  );
}
