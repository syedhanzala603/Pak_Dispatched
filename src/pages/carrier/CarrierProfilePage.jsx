import {useEffect, useRef, useState} from 'react';
import {useOutletContext, useSearchParams} from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Save,
  Settings,
  Truck,
  User,
} from 'lucide-react';
import {Button, Card, Checkbox, Input, Select} from '../../components/ui/index.js';
import {TRANSPORT_TYPES} from '../../data/freightData.js';
import {SHIPPER_CITIES} from '../../data/shipperData.js';

export function CarrierProfilePage() {
  const [searchParams] = useSearchParams();
  const {profile, updateProfile} = useOutletContext();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const [prefs, setPrefs] = useState({
    loadMatchAlerts: true,
    bidStatusUpdates: true,
    corridorBackhaulAlerts: true,
  });
  const [prefsSaved, setPrefsSaved] = useState(false);
  const settingsRef = useRef(null);
  const isSettingsFocus = searchParams.get('section') === 'settings';

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  useEffect(() => {
    if (isSettingsFocus && settingsRef.current) {
      settingsRef.current.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }, [isSettingsFocus]);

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

  function handleSavePreferences(event) {
    event.preventDefault();
    setPrefsSaved(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Company Profile
        </h1>
        <p className="mt-1 text-sm text-[#AAB6C5]">
          Manage your transport company details, fleet specialization, primary terminal, and
          workspace settings.
        </p>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSave} noValidate className="space-y-6">
          {saved ? (
            <div
              role="status"
              className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 flex items-center gap-2.5 text-sm text-[#5EEAD4]"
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

          <div className="pt-6 border-t border-[#2D3B4D] flex justify-end">
            <Button type="submit" variant="accent" leftIcon={Save}>
              Save Company Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Fleet & Notification Settings */}
      <div ref={settingsRef}>
        <Card
          padding="lg"
          className={isSettingsFocus ? 'border-[#F4B942] ring-1 ring-[#F4B942]/40' : ''}
        >
          <div className="flex items-start gap-3 pb-5 border-b border-[#2D3B4D]">
            <span className="h-10 w-10 rounded-lg bg-[#172231] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center shrink-0">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                Fleet &amp; Notification Settings
              </h2>
              <p className="text-xs text-[#AAB6C5] mt-0.5">
                Customize corridor alerts and bid notifications for your dispatch desk.
              </p>
            </div>
          </div>

          <form onSubmit={handleSavePreferences} className="mt-5 space-y-4">
            {prefsSaved ? (
              <div
                role="status"
                className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 flex items-center gap-2.5 text-sm text-[#5EEAD4]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-medium">Fleet preferences saved for this session.</span>
              </div>
            ) : null}

            <Checkbox
              id="carrier-pref-loads"
              label="Highlight new open loads matching my home hub and primary truck type"
              checked={prefs.loadMatchAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, loadMatchAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="carrier-pref-bids"
              label="Show shipper bid acceptance and booking updates in the top notification bell"
              checked={prefs.bidStatusUpdates}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, bidStatusUpdates: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="carrier-pref-backhaul"
              label="Suggest return-corridor backhaul loads along M-2 and M-5 routes"
              checked={prefs.corridorBackhaulAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, corridorBackhaulAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <div className="pt-4 border-t border-[#2D3B4D] flex justify-end">
              <Button type="submit" variant="primary" leftIcon={Save}>
                Save Preferences
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
