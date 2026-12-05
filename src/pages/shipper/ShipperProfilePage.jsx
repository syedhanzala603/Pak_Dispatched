import {useEffect, useRef, useState} from 'react';
import {useOutletContext, useSearchParams} from 'react-router-dom';
import {CheckCircle2, Save} from 'lucide-react';
import {Button, Card, Checkbox, Input, Select} from '../../components/ui/index.js';
import {AccountPasswordCard} from '../../components/auth/AccountPasswordCard.jsx';
import {CompanyVerificationPanel} from '../../components/verification/CompanyVerificationPanel.jsx';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {getShipperCityOptions} from '../../i18n/domainLabels.js';

export function ShipperProfilePage() {
  const [searchParams] = useSearchParams();
  const {language, pick} = useLanguage();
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
  const cityOptions = getShipperCityOptions(language);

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
    if (!form.businessName.trim()) {
      nextErrors.businessName = pick('Enter business name.', 'کاروبار کا نام درج کریں۔');
    }
    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson = pick('Enter contact person.', 'رابطہ کار کا نام درج کریں۔');
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = pick('Enter a valid business email.', 'درست کاروباری ای میل درج کریں۔');
    }
    const digits = form.phone.replace(/[\s\-+()]/g, '');
    if (!form.phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = pick('Enter a valid Pakistani phone number.', 'درست پاکستانی فون نمبر درج کریں۔');
    }
    if (!form.city) nextErrors.city = pick('Select city.', 'شہر منتخب کریں۔');
    if (!form.businessAddress.trim()) {
      nextErrors.businessAddress = pick('Enter business address.', 'کاروباری پتہ درج کریں۔');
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
          {pick('Business Profile', 'کاروباری پروفائل')}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          {pick(
            'Manage your shipper contact details, default dispatch address, and workspace settings.',
            'اپنے شپر رابطے کی تفصیلات، بنیادی ڈسپیچ پتہ اور ورک اسپیس سیٹنگز منظم کریں۔'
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
                {pick('Shipper profile saved to your account.', 'شپر پروفائل آپ کے اکاؤنٹ میں محفوظ ہو گئی ہے۔')}
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              id="profile-business-name"
              label={pick('Business Name', 'کاروبار کا نام')}
              required
              value={form.businessName}
              onChange={(e) => updateField('businessName', e.target.value)}
              error={errors.businessName}
            />

            <Input
              id="profile-contact-person"
              label={pick('Contact Person', 'رابطہ کار')}
              required
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
              error={errors.contactPerson}
            />

            <Input
              id="profile-email"
              type="email"
              dir="ltr"
              label={pick('Email', 'ای میل')}
              required
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <Input
              id="profile-phone"
              type="tel"
              dir="ltr"
              label={pick('Phone Number', 'فون نمبر')}
              required
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              error={errors.phone}
            />

            <Select
              id="profile-city"
              label={pick('Primary City', 'بنیادی شہر')}
              required
              options={cityOptions}
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              error={errors.city}
            />

            <Input
              id="profile-address"
              label={pick('Business Address', 'کاروباری پتہ')}
              required
              value={form.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              error={errors.businessAddress}
            />
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] flex justify-end">
            <Button type="submit" variant="accent" disabled={savingProfile} leftIcon={Save}>
              {savingProfile
                ? pick('Saving...', 'محفوظ ہو رہا ہے...')
                : pick('Save Profile Changes', 'پروفائل تبدیلیاں محفوظ کریں')}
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
              {pick('Workspace & Notification Settings', 'ورک اسپیس اور اطلاعات کی سیٹنگز')}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {pick(
                'Configure dispatch notifications and digital bilty preferences for your team.',
                'اپنی ٹیم کے لیے ڈسپیچ اطلاعات اور ڈیجیٹل بلٹی کی ترجیحات سیٹ کریں۔'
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
                  {pick('Workspace preferences saved to your account.', 'ورک اسپیس کی ترجیحات محفوظ ہو گئیں۔')}
                </span>
              </div>
            ) : null}

            <Checkbox
              id="pref-bid-alerts"
              label={pick(
                'Notify me when a carrier submits a bid on an open load',
                'جب کوئی کیریئر کھلے لوڈ پر بولی جمع کروائے تو مجھے مطلع کریں'
              )}
              checked={prefs.bidAlerts}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, bidAlerts: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="pref-checkpoint-sms"
              label={pick(
                'Show toll plaza & highway checkpoint updates in the top notification bell',
                'اوپری نوٹیفکیشن بیل میں ٹول پلازہ اور ہائی وے چیک پوائنٹ اپ ڈیٹس دکھائیں'
              )}
              checked={prefs.checkpointSms}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, checkpointSms: e.target.checked}));
                setPrefsSaved(false);
              }}
            />

            <Checkbox
              id="pref-bilty-copy"
              label={pick(
                'Include digital bilty summary automatically on delivered consignments',
                'ڈیلیور شدہ شپمنٹس کے ساتھ ڈیجیٹل بلٹی کا خلاصہ خودکار شامل کریں'
              )}
              checked={prefs.biltyEmailCopy}
              onChange={(e) => {
                setPrefs((prev) => ({...prev, biltyEmailCopy: e.target.checked}));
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
