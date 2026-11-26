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
  User,
} from 'lucide-react';
import {Button, Card, Checkbox, Input, Select} from '../../components/ui/index.js';
import {SHIPPER_CITIES} from '../../data/shipperData.js';

export function ShipperProfilePage() {
  const [searchParams] = useSearchParams();
  const {profile, updateProfile} = useOutletContext();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const [prefs, setPrefs] = useState({
    bidAlerts: true,
    checkpointSms: true,
    biltyEmailCopy: true,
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
    if (!form.businessName.trim()) nextErrors.businessName = 'Enter business name.';
    if (!form.contactPerson.trim()) nextErrors.contactPerson = 'Enter contact person.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid business email.';
    }
    const digits = form.phone.replace(/[\s\-+()]/g, '');
    if (!form.phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = 'Enter a valid Pakistani phone number.';
    }
    if (!form.city) nextErrors.city = 'Select city.';
    if (!form.businessAddress.trim()) nextErrors.businessAddress = 'Enter business address.';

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
          Business Profile
        </h1>
        <p className="mt-1 text-sm text-[#AAB6C5]">
          Manage your shipper contact details, default dispatch address, and workspace settings.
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
                Shipper profile updated in local workspace state.
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              id="profile-business-name"
              label="Business Name"
              required
              leftIcon={Building2}
              value={form.businessName}
              onChange={(e) => updateField('businessName', e.target.value)}
              error={errors.businessName}
            />

            <Input
              id="profile-contact-person"
              label="Contact Person"
              required
              leftIcon={User}
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              error={errors.contactPerson}
            />

            <Input
              id="profile-email"
              type="email"
              label="Email"
              required
              leftIcon={Mail}
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <Input
              id="profile-phone"
              type="tel"
              label="Phone Number"
              required
              leftIcon={Phone}
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              error={errors.phone}
            />

            <Select
              id="profile-city"
              label="Primary City"
              required
              options={SHIPPER_CITIES}
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              error={errors.city}
            />

            <Input
              id="profile-address"
              label="Business Address"
              required
              leftIcon={MapPin}
              value={form.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              error={errors.businessAddress}
            />
          </div>

          <div className="pt-6 border-t border-[#2D3B4D] flex justify-end">
            <Button type="submit" variant="accent" leftIcon={Save}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* Workspace & Notification Settings */}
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
                Workspace &amp; Notification Settings
              </h2>
              <p className="text-xs text-[#AAB6C5] mt-0.5">
                Configure dispatch notifications and digital bilty preferences for your team.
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
                <span className="font-medium">Workspace preferences saved for this session.</span>
              </div>
            ) : null}

            <Checkbox
              id="pref-bid-alerts"
              label="Notify me immediately when a verified carrier submits a bid on an open load"
              checked={prefs.bidAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, bidAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="pref-checkpoint-sms"
              label="Show toll plaza & highway checkpoint updates in the top notification bell"
              checked={prefs.checkpointSms}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, checkpointSms: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="pref-bilty-copy"
              label="Include digital bilty summary automatically on delivered consignments"
              checked={prefs.biltyEmailCopy}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, biltyEmailCopy: e.target.checked}));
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
