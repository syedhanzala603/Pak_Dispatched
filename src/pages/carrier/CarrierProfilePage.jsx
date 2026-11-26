import {useEffect, useState} from 'react';
import {useOutletContext} from 'react-router-dom';
import {Building2, CheckCircle2, Mail, MapPin, Phone, Save, Truck, User} from 'lucide-react';
import {Button, Card, Input, Select} from '../../components/ui/index.js';
import {TRANSPORT_TYPES} from '../../data/freightData.js';
import {SHIPPER_CITIES} from '../../data/shipperData.js';

export function CarrierProfilePage() {
  const {profile, updateProfile} = useOutletContext();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) setErrors((prev) => ({...prev, [field]: ''}));
    if (saved) setSaved(false);
  }

  function handleSave(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.companyName.trim()) nextErrors.companyName = 'Enter company name.';
    if (!form.contactPerson.trim()) nextErrors.contactPerson = 'Enter contact person.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid company email.';
    }
    const digits = form.phone.replace(/[\s\-+()]/g, '');
    if (!form.phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = 'Enter a valid Pakistani phone number.';
    }
    if (!form.city) nextErrors.city = 'Select city.';
    if (!form.businessAddress.trim()) nextErrors.businessAddress = 'Enter address.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    updateProfile(form);
    setSaved(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
          Company Profile
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Manage your transport company details, fleet specialization, and primary terminal.
        </p>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSave} noValidate className="space-y-6">
          {saved ? (
            <div
              role="status"
              className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] p-3.5 flex items-center gap-2.5 text-sm text-[#0F766E]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-medium">
                Carrier company profile updated in local workspace state.
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id="carrier-profile-company"
              label="Company Name"
              required
              leftIcon={Building2}
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              error={errors.companyName}
            />

            <Input
              id="carrier-profile-contact"
              label="Contact Person"
              required
              leftIcon={User}
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              error={errors.contactPerson}
            />

            <Input
              id="carrier-profile-email"
              type="email"
              label="Email"
              required
              leftIcon={Mail}
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <Input
              id="carrier-profile-phone"
              type="tel"
              label="Phone Number"
              required
              leftIcon={Phone}
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              error={errors.phone}
            />

            <Select
              id="carrier-profile-city"
              label="Primary Hub City"
              required
              options={SHIPPER_CITIES}
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              error={errors.city}
            />

            <Input
              id="carrier-profile-address"
              label="Terminal / Office Address"
              required
              leftIcon={MapPin}
              value={form.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              error={errors.businessAddress}
            />

            <Select
              id="carrier-profile-transport"
              label="Primary Transport Type"
              options={TRANSPORT_TYPES}
              value={form.transportType}
              onChange={(e) => updateField('transportType', e.target.value)}
            />

            <Input
              id="carrier-profile-count"
              type="number"
              min="1"
              label="Number of Vehicles"
              leftIcon={Truck}
              value={form.vehicleCount}
              onChange={(e) => updateField('vehicleCount', e.target.value)}
            />
          </div>

          <div className="pt-6 border-t border-[#E2E8F0] flex justify-end">
            <Button type="submit" variant="primary" leftIcon={Save}>
              Save Company Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
