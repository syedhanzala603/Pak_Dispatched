import {useEffect, useRef, useState} from 'react';
import {useOutletContext, useSearchParams} from 'react-router-dom';
import {CheckCircle2, Save} from 'lucide-react';
import {Button, Card, Checkbox, Input, Select, TransportTypeMultiSelect} from '../../components/ui/index.js';
import {AccountPasswordCard} from '../../components/auth/AccountPasswordCard.jsx';
import {CompanyVerificationPanel} from '../../components/verification/CompanyVerificationPanel.jsx';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {getShipperCityOptions} from '../../i18n/domainLabels.js';

export function CarrierProfilePage() {
  const [searchParams] = useSearchParams();
  const {language, pick} = useLanguage();
  const {profile, updateProfile} = useOutletContext();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const [prefs, setPrefs] = useState({
    loadMatchAlerts: profile?.preferences?.loadMatchAlerts ?? true,
    bidStatusUpdates: profile?.preferences?.bidStatusUpdates ?? true,
    corridorBackhaulAlerts: profile?.preferences?.corridorBackhaulAlerts ?? true,
  });
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const settingsRef = useRef(null);
  const isSettingsFocus = searchParams.get('section') === 'settings';
  const cityOptions = getShipperCityOptions(language);

  useEffect(() => {
    setForm(profile);
    if (profile?.preferences) {
      setPrefs({
        loadMatchAlerts: profile.preferences.loadMatchAlerts ?? true,
        bidStatusUpdates: profile.preferences.bidStatusUpdates ?? true,
        corridorBackhaulAlerts: profile.preferences.corridorBackhaulAlerts ?? true,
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
    if (!form.companyName.trim()) {
      nextErrors.companyName = pick('Enter company name.', 'کمپنی کا نام درج کریں۔');
    }
    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson = pick('Enter contact person.', 'رابطہ کار کا نام درج کریں۔');
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = pick('Enter a valid company email.', 'درست کمپنی ای میل درج کریں۔');
    }
    const digits = form.phone.replace(/[\s\-+()]/g, '');
    if (!form.phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = pick('Enter a valid Pakistani phone number.', 'درست پاکستانی فون نمبر درج کریں۔');
    }
    if (!form.city) nextErrors.city = pick('Select city.', 'شہر منتخب کریں۔');
    if (!form.businessAddress.trim()) {
      nextErrors.businessAddress = pick('Enter address.', 'پتہ درج کریں۔');
    }
    if (!form.transportType || !form.transportType.trim()) {
      nextErrors.transportType = pick(
        'Select at least one fleet vehicle type.',
        'کم از کم ایک فلیٹ گاڑی کی قسم منتخب کریں۔'
      );
    }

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
          {pick('Company Profile', 'کمپنی پروفائل')}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {pick(
            'Manage your transport company details, fleet specialization, primary terminal, and workspace settings.',
            'اپنی ٹرانسپورٹ کمپنی کی تفصیلات، فلیٹ کی اقسام، بنیادی ٹرمینل اور ورک اسپیس سیٹنگز منظم کریں۔'
          )}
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
                {pick('Carrier company profile saved to your account.', 'کیریئر کمپنی پروفائل آپ کے اکاؤنٹ میں محفوظ ہو گئی ہے۔')}
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              id="carrier-profile-company"
              label={pick('Company Name', 'کمپنی کا نام')}
              required
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              error={errors.companyName}
            />

            <Input
              id="carrier-profile-contact"
              label={pick('Contact Person', 'رابطہ کار')}
              required
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              error={errors.contactPerson}
            />

            <Input
              id="carrier-profile-email"
              type="email"
              dir="ltr"
              label={pick('Email', 'ای میل')}
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <Input
              id="carrier-profile-phone"
              type="tel"
              dir="ltr"
              label={pick('Phone Number', 'فون نمبر')}
              required
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              error={errors.phone}
            />

            <Select
              id="carrier-profile-city"
              label={pick('Primary Hub City', 'بنیادی ہب شہر')}
              required
              options={cityOptions}
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              error={errors.city}
            />

            <Input
              id="carrier-profile-address"
              label={pick('Terminal / Office Address', 'ٹرمینل / دفتر کا پتہ')}
              required
              value={form.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              error={errors.businessAddress}
            />

            <div className="md:col-span-2">
              <TransportTypeMultiSelect
                id="carrier-profile-transport"
                label={pick('Fleet Vehicle Types (Select all that apply)', 'فلیٹ گاڑیوں کی اقسام (جو دستیاب ہوں منتخب کریں)')}
                required
                value={form.transportType}
                onChange={(val) => updateField('transportType', val)}
                error={errors.transportType}
              />
            </div>

            <Input
              id="carrier-profile-count"
              type="number"
              dir="ltr"
              min="1"
              label={pick('Total Number of Vehicles', 'گاڑیوں کی کل تعداد')}
              value={form.vehicleCount}
              onChange={(e) => updateField('vehicleCount', e.target.value)}
            />
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex justify-end">
            <Button type="submit" variant="accent" disabled={savingProfile} leftIcon={Save}>
              {savingProfile
                ? pick('Saving...', 'محفوظ ہو رہا ہے...')
                : pick('Save Company Profile', 'کمپنی پروفائل محفوظ کریں')}
            </Button>
          </div>
        </form>
      </Card>

      {/* Company Verification & NTN Compliance */}
      <CompanyVerificationPanel roleLabel="Carrier" />

      {/* Email & Password Login Security */}
      <AccountPasswordCard />

      {/* Fleet & Notification Settings */}
      <div ref={settingsRef}>
        <Card
          padding="lg"
          className={isSettingsFocus ? 'border-[#E0A82E]' : ''}
        >
          <div className="pb-4 border-b border-[#E2E8F0]">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              {pick('Fleet & Notification Settings', 'فلیٹ اور اطلاعات کی سیٹنگز')}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {pick(
                'Customize corridor alerts and bid notifications for your dispatch desk.',
                'اپنے ڈسپیچ ڈیسک کے لیے کوریڈور الرٹس اور بولیوں کی اطلاعات سیٹ کریں۔'
              )}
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
                  {pick('Fleet preferences saved to your account.', 'فلیٹ کی ترجیحات آپ کے اکاؤنٹ میں محفوظ ہو گئیں۔')}
                </span>
              </div>
            ) : null}

            <Checkbox
              id="carrier-pref-loads"
              label={pick(
                'Highlight new open loads matching my home hub and primary truck type',
                'میرے بنیادی شہر اور ٹرک کی قسم سے مطابقت رکھنے والے نئے لوڈز نمایاں کریں'
              )}
              checked={prefs.loadMatchAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, loadMatchAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="carrier-pref-bids"
              label={pick(
                'Show shipper bid acceptance and booking updates in the top notification bell',
                'اوپری نوٹیفکیشن بیل میں شپر کی بولی منظوری اور بکنگ اپ ڈیٹس دکھائیں'
              )}
              checked={prefs.bidStatusUpdates}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, bidStatusUpdates: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="carrier-pref-backhaul"
              label={pick(
                'Suggest return-corridor backhaul loads along M-2 and M-5 routes',
                'M-2 اور M-5 روٹس پر واپسی کے لوڈز کی تجاویز دکھائیں'
              )}
              checked={prefs.corridorBackhaulAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, corridorBackhaulAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <div className="pt-4 border-t border-[#E2E8F0] flex justify-end">
              <Button type="submit" variant="primary" disabled={savingPrefs} leftIcon={Save}>
                {savingPrefs
                  ? pick('Saving...', 'محفوظ ہو رہا ہے...')
                  : pick('Save Preferences', 'ترجیحات محفوظ کریں')}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
