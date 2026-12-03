import {useEffect, useRef, useState} from 'react';
import {useOutletContext, useSearchParams} from 'react-router-dom';
import {CheckCircle2, Save} from 'lucide-react';
import {Button, Card, Checkbox, Input, Select} from '../../components/ui/index.js';
import {AccountPasswordCard} from '../../components/auth/AccountPasswordCard.jsx';
import {CompanyVerificationPanel} from '../../components/verification/CompanyVerificationPanel.jsx';
import {SHIPPER_CITIES} from '../../data/shipperData.js';

export function ShipperProfilePage() {
  const [searchParams] = useSearchParams();
  const {profile, updateProfile} = useOutletContext();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const [prefs, setPrefs] = useState({
    bidAlerts: profile?.preferences?.bidAlerts ?? true,
    checkpointSms: profile?.preferences?.checkpointSms ?? true,
    biltyEmailCopy: profile?.preferences?.biltyEmailCopy ?? true,
  });
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const settingsRef = useRef(null);
  const isSettingsFocus = searchParams.get('section') === 'settings';

  useEffect(() => {
    setForm(profile);
    if (profile?.preferences) {
      setPrefs({
        bidAlerts: profile.preferences.bidAlerts ?? true,
        checkpointSms: profile.preferences.checkpointSms ?? true,
        biltyEmailCopy: profile.preferences.biltyEmailCopy ?? true,
      });
    }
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

  async function handleSave(event) {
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

    setSavingProfile(true);
    try {
      await updateProfile(form);
      setSaved(true);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePreferences(event) {
    event.preventDefault();
    setSavingPrefs(true);
    try {
      await updateProfile({preferences: prefs});
      setPrefsSaved(true);
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
          Business Profile
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Manage your shipper contact details, default dispatch address, and workspace settings.
        </p>
      </div>

      <Card padding="lg">
        <form onSubmit={handleSave} noValidate className="space-y-5">
          {saved ? (
            <div
              role="status"
              className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E] animate-pd-enter"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#0B192C]">
                Shipper profile saved to your account.
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              id="profile-business-name"
              label="Business Name"
              required
              value={form.businessName}
              onChange={(e) => updateField('businessName', e.target.value)}
              error={errors.businessName}
            />

            <Input
              id="profile-contact-person"
              label="Contact Person"
              required
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              error={errors.contactPerson}
            />

            <Input
              id="profile-email"
              type="email"
              label="Email"
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <Input
              id="profile-phone"
              type="tel"
              label="Phone Number"
              required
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
              value={form.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              error={errors.businessAddress}
            />
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex justify-end">
            <Button type="submit" variant="accent" disabled={savingProfile} leftIcon={Save}>
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Company Verification & NTN Compliance */}
      <CompanyVerificationPanel roleLabel="Shipper" />

      {/* Email & Password Login Security */}
      <AccountPasswordCard />

      {/* Workspace & Notification Settings */}
      <div ref={settingsRef}>
        <Card
          padding="lg"
          className={isSettingsFocus ? 'border-[#E0A82E]' : ''}
        >
          <div className="pb-4 border-b border-[#E2E8F0]">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Workspace &amp; Notification Settings
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Configure dispatch notifications and digital bilty preferences for your team.
            </p>
          </div>

          <form onSubmit={handleSavePreferences} className="mt-4 space-y-3.5">
            {prefsSaved ? (
              <div
                role="status"
                className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E] animate-pd-enter"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-[#0B192C]">
                  Workspace preferences saved to your account.
                </span>
              </div>
            ) : null}

            <Checkbox
              id="pref-bid-alerts"
              label="Notify me when a carrier submits a bid on an open load"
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

            <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
              <Button type="submit" variant="primary" disabled={savingPrefs} leftIcon={Save}>
                {savingPrefs ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
