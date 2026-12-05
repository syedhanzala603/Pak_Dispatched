import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Plus,
  ShieldAlert,
  User,
} from 'lucide-react';
import { Button, Card, Input, Select, VerificationBadge } from '../../components/ui/index.js';
import { KycDocumentUpload } from '../../components/verification/KycDocumentUpload.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { getShipperCityOptions, tCity, tStatus } from '../../i18n/domainLabels.js';

function normalizeCnicInput(raw) {
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(digits)) return null;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function CarrierDriversPage() {
  const { language, pick } = useLanguage();
  const { drivers, vehicles, addDriver, updateDriverKyc } = useOutletContext();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [assignedVehicle, setAssignedVehicle] = useState('');
  const [city, setCity] = useState('');
  const [cnicNumber, setCnicNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [cnicDoc, setCnicDoc] = useState(null);
  const [licenseDoc, setLicenseDoc] = useState(null);
  const [errors, setErrors] = useState({});
  const [addedName, setAddedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Per-driver KYC update state
  const [editingDriverId, setEditingDriverId] = useState(null);
  const [kycCnic, setKycCnic] = useState('');
  const [kycLicenseNumber, setKycLicenseNumber] = useState('');
  const [kycLicenseExpiry, setKycLicenseExpiry] = useState('');
  const [kycCnicDoc, setKycCnicDoc] = useState(null);
  const [kycLicenseDoc, setKycLicenseDoc] = useState(null);
  const [kycErrors, setKycErrors] = useState({});
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSubmitError, setKycSubmitError] = useState('');

  const cityOptions = getShipperCityOptions(language);

  async function handleAddDriver(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = pick('Enter driver full name.', 'ڈرائیور کا پورا نام درج کریں۔');
    const digits = phone.replace(/[\s\-+()]/g, '');
    if (!phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = pick('Enter valid Pakistani mobile number.', 'درست پاکستانی موبائل نمبر درج کریں۔');
    }
    if (!city) nextErrors.city = pick('Select base city.', 'بنیادی شہر منتخب کریں۔');
    const normalizedCnic = normalizeCnicInput(cnicNumber);
    if (!normalizedCnic) {
      nextErrors.cnicNumber = pick(
        'Enter valid 13-digit CNIC (e.g., 35202-1234567-1).',
        'درست 13 ہندسوں کا شناختی کارڈ نمبر درج کریں (مثلاً 35202-1234567-1)۔'
      );
    }
    if (!licenseNumber.trim() || licenseNumber.trim().length < 4) {
      nextErrors.licenseNumber = pick('Enter HTV driving license number.', 'HTV ڈرائیونگ لائسنس نمبر درج کریں۔');
    }
    if (!licenseExpiry) {
      nextErrors.licenseExpiry = pick('Select license expiry date.', 'لائسنس کی میعاد کی تاریخ منتخب کریں۔');
    }
    if (!cnicDoc) {
      nextErrors.cnicDoc = pick('Driver CNIC copy upload is mandatory.', 'ڈرائیور کے شناختی کارڈ کی کاپی اپ لوڈ کرنا لازمی ہے۔');
    }
    if (!licenseDoc) {
      nextErrors.licenseDoc = pick(
        'HTV driving license copy upload is mandatory.',
        'HTV ڈرائیونگ لائسنس کی کاپی اپ لوڈ کرنا لازمی ہے۔'
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const driverName = name.trim();
    setSubmitting(true);
    setSubmitError('');
    try {
      await addDriver({
        name: driverName,
        phone: phone.trim(),
        assignedVehicle: assignedVehicle || 'Unassigned',
        city,
        cnicNumber: normalizedCnic,
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiry,
        cnicDoc,
        licenseDoc,
      });

      setName('');
      setPhone('');
      setAssignedVehicle('');
      setCity('');
      setCnicNumber('');
      setLicenseNumber('');
      setLicenseExpiry('');
      setCnicDoc(null);
      setLicenseDoc(null);
      setErrors({});
      setAddedName(
        pick(
          `${driverName} (KYC submitted for review)`,
          `${driverName} (KYC جائزے کے لیے جمع کر دی گئی)`
        )
      );
      setShowAdd(false);
    } catch (err) {
      setSubmitError(
        err.message || pick('Unable to add driver right now.', 'اس وقت ڈرائیور شامل نہیں ہو سکا۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openKycEditor(driver) {
    if (editingDriverId === driver.id) {
      setEditingDriverId(null);
      return;
    }
    setEditingDriverId(driver.id);
    setKycCnic(driver.cnicNumber || '');
    setKycLicenseNumber(driver.licenseNumber || '');
    setKycLicenseExpiry(driver.licenseExpiry || '');
    setKycCnicDoc(null);
    setKycLicenseDoc(null);
    setKycErrors({});
    setKycSubmitError('');
  }

  async function handleUpdateKyc(event, driver) {
    event.preventDefault();
    const nextErrors = {};
    const normalizedCnic = normalizeCnicInput(kycCnic);
    if (!normalizedCnic) {
      nextErrors.cnicNumber = pick(
        'Enter valid 13-digit CNIC (e.g., 35202-1234567-1).',
        'درست 13 ہندسوں کا شناختی کارڈ نمبر درج کریں (مثلاً 35202-1234567-1)۔'
      );
    }
    if (!kycLicenseNumber.trim() || kycLicenseNumber.trim().length < 4) {
      nextErrors.licenseNumber = pick('Enter HTV driving license number.', 'HTV ڈرائیونگ لائسنس نمبر درج کریں۔');
    }
    if (!kycLicenseExpiry) {
      nextErrors.licenseExpiry = pick('Select license expiry date.', 'لائسنس کی میعاد کی تاریخ منتخب کریں۔');
    }
    if (!kycCnicDoc && !driver.cnicDocName) {
      nextErrors.cnicDoc = pick('Driver CNIC copy upload is required.', 'ڈرائیور کے شناختی کارڈ کی کاپی درکار ہے۔');
    }
    if (!kycLicenseDoc && !driver.licenseDocName) {
      nextErrors.licenseDoc = pick('HTV driving license copy upload is required.', 'HTV ڈرائیونگ لائسنس کی کاپی درکار ہے۔');
    }

    if (Object.keys(nextErrors).length > 0) {
      setKycErrors(nextErrors);
      return;
    }

    setKycSubmitting(true);
    setKycSubmitError('');
    try {
      const payload = {
        cnicNumber: normalizedCnic,
        licenseNumber: kycLicenseNumber.trim().toUpperCase(),
        licenseExpiry: kycLicenseExpiry,
      };
      if (kycCnicDoc) payload.cnicDoc = kycCnicDoc;
      if (kycLicenseDoc) payload.licenseDoc = kycLicenseDoc;

      await updateDriverKyc(driver.id, payload);
      setAddedName(
        pick(
          `${driver.name} KYC documents updated and submitted for review`,
          `${driver.name} کی KYC دستاویزات اپ ڈیٹ کر کے جائزے کے لیے جمع کر دی گئیں`
        )
      );
      setEditingDriverId(null);
    } catch (err) {
      setKycSubmitError(
        err.message || pick('Unable to update driver KYC right now.', 'اس وقت ڈرائیور کی KYC اپ ڈیٹ نہیں ہو سکی۔')
      );
    } finally {
      setKycSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            {pick('Drivers & Mandatory KYC', 'ڈرائیورز اور لازمی KYC')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              "Carrier companies must submit each driver's CNIC and valid HTV license documents for compliance verification.",
              'تعمیل کی تصدیق کے لیے کیریئر کمپنیوں کو ہر ڈرائیور کا شناختی کارڈ اور درست HTV لائسنس جمع کرانا ضروری ہے۔'
            )}
          </p>
        </div>

        <Button
          variant="accent"
          leftIcon={Plus}
          onClick={() => {
            setShowAdd((prev) => !prev);
            setErrors({});
            setSubmitError('');
          }}
        >
          {showAdd ? pick('Close Form', 'فارم بند کریں') : pick('Add Driver & KYC', 'ڈرائیور اور KYC شامل کریں')}
        </Button>
      </div>

      {addedName ? (
        <div
          role="status"
          className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E] animate-pd-enter"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#0B192C]">{addedName}</span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg" className="animate-pd-enter">
          <form onSubmit={handleAddDriver} noValidate className="space-y-5">
            <div className="pb-3 border-b border-[#E2E8F0]">
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                {pick(
                  'Register Fleet Driver & Upload Mandatory KYC Documents',
                  'فلیٹ ڈرائیور رجسٹر کریں اور لازمی KYC دستاویزات اپ لوڈ کریں'
                )}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {pick(
                  'Both CNIC copy and valid HTV driving license are required before submitting.',
                  'جمع کرانے سے پہلے شناختی کارڈ کی کاپی اور درست HTV ڈرائیونگ لائسنس دونوں لازمی ہیں۔'
                )}
              </p>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-sm text-[#B91C1C] animate-pd-enter"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                id="drv-name"
                label={pick('Full Name', 'مکمل نام')}
                placeholder={pick('e.g., Rashid Mehmood', 'مثلاً راشد محمود')}
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                }}
                error={errors.name}
              />
              <Input
                id="drv-phone"
                dir="ltr"
                label={pick('Mobile Number', 'موبائل نمبر')}
                placeholder="0300-1234567"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                }}
                error={errors.phone}
              />
              <Select
                id="drv-veh"
                label={pick('Assigned Vehicle', 'تفویض شدہ گاڑی')}
                options={vehicles.map((v) => v.registration)}
                placeholder={pick('Select vehicle', 'گاڑی منتخب کریں')}
                value={assignedVehicle}
                onChange={(e) => setAssignedVehicle(e.target.value)}
              />
              <Select
                id="drv-city"
                label={pick('Base City', 'بنیادی شہر')}
                required
                options={cityOptions}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (errors.city) setErrors((p) => ({ ...p, city: '' }));
                }}
                error={errors.city}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                id="drv-cnic"
                dir="ltr"
                label={pick('CNIC Number', 'شناختی کارڈ نمبر (CNIC)')}
                placeholder="35202-1234567-1"
                required
                value={cnicNumber}
                onChange={(e) => {
                  setCnicNumber(e.target.value);
                  if (errors.cnicNumber) setErrors((p) => ({ ...p, cnicNumber: '' }));
                }}
                error={errors.cnicNumber}
                hint={pick('13-digit Pakistani CNIC', '13 ہندسوں کا پاکستانی شناختی کارڈ')}
              />
              <Input
                id="drv-license-no"
                dir="ltr"
                label={pick('HTV License Number', 'HTV لائسنس نمبر')}
                placeholder="e.g., HTV-LHR-88412"
                required
                value={licenseNumber}
                onChange={(e) => {
                  setLicenseNumber(e.target.value);
                  if (errors.licenseNumber) setErrors((p) => ({ ...p, licenseNumber: '' }));
                }}
                error={errors.licenseNumber}
              />
              <Input
                id="drv-license-exp"
                type="date"
                dir="ltr"
                label={pick('License Expiry Date', 'لائسنس کی میعاد کی تاریخ')}
                required
                value={licenseExpiry}
                onChange={(e) => {
                  setLicenseExpiry(e.target.value);
                  if (errors.licenseExpiry) setErrors((p) => ({ ...p, licenseExpiry: '' }));
                }}
                error={errors.licenseExpiry}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <KycDocumentUpload
                id="drv-cnic-doc"
                label={pick('Driver CNIC Copy (Front/Back)', 'ڈرائیور کے شناختی کارڈ کی کاپی (فرنٹ/بیک)')}
                hint={pick('Upload scanned CNIC image or PDF', 'اسکین شدہ شناختی کارڈ تصویر یا PDF اپ لوڈ کریں')}
                required
                value={cnicDoc}
                error={errors.cnicDoc}
                onChange={(doc) => {
                  setCnicDoc(doc);
                  if (errors.cnicDoc) setErrors((p) => ({ ...p, cnicDoc: '' }));
                }}
                onError={(msg) => setErrors((p) => ({ ...p, cnicDoc: msg }))}
              />
              <KycDocumentUpload
                id="drv-license-doc"
                label={pick('HTV Driving License Copy', 'HTV ڈرائیونگ لائسنس کی کاپی')}
                hint={pick('Upload valid HTV license image or PDF', 'درست HTV لائسنس تصویر یا PDF اپ لوڈ کریں')}
                required
                value={licenseDoc}
                error={errors.licenseDoc}
                onChange={(doc) => {
                  setLicenseDoc(doc);
                  if (errors.licenseDoc) setErrors((p) => ({ ...p, licenseDoc: '' }));
                }}
                onError={(msg) => setErrors((p) => ({ ...p, licenseDoc: msg }))}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
              <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                {pick('Cancel', 'منسوخ کریں')}
              </Button>
              <Button type="submit" variant="accent" disabled={submitting}>
                {submitting
                  ? pick('Uploading & Saving...', 'اپ لوڈ اور محفوظ ہو رہا ہے...')
                  : pick('Save Driver & Submit KYC', 'ڈرائیور محفوظ کریں اور KYC جمع کروائیں')}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {drivers.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0B192C]">
            {pick('No Drivers Registered Yet', 'ابھی کوئی ڈرائیور رجسٹرڈ نہیں ہے')}
          </p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {pick(
              "Add your company's HTV-licensed drivers along with their CNIC and driving license documents to qualify for verified B2B dispatch.",
              'تصدیق شدہ B2B ڈسپیچ کے لیے اپنی کمپنی کے HTV لائسنس یافتہ ڈرائیورز کے شناختی کارڈ اور لائسنس دستاویزات شامل کریں۔'
            )}
          </p>
          <div className="pt-2">
            <Button variant="accent" size="sm" leftIcon={Plus} onClick={() => setShowAdd(true)}>
              {pick('Add First Driver', 'پہلا ڈرائیور شامل کریں')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {drivers.map((driver) => {
            const isEditing = editingDriverId === driver.id;
            return (
              <Card key={driver.id} hoverable padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-9 w-9 rounded-lg bg-[#F4F6F8] border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#0B192C] truncate">
                        {driver.name}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        <span className="ltr-isolate">{driver.id}</span> · {tCity(driver.city, language)} ·{' '}
                        {tStatus(driver.status, language)}
                      </p>
                    </div>
                  </div>
                  <VerificationBadge status={driver.kycStatus || 'Unverified'} compact />
                </div>

                <dl className="pt-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">{pick('Contact', 'رابطہ نمبر')}</dt>
                    <dd className="font-mono text-[#0F1E33] tabular-nums ltr-isolate inline-block">
                      {driver.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Assigned Vehicle', 'تفویض شدہ گاڑی')}</dt>
                    <dd className="font-mono text-[#475569]">
                      {driver.assignedVehicle === 'Unassigned'
                        ? pick('Unassigned', 'غیر تفویض شدہ')
                        : <span className="ltr-isolate">{driver.assignedVehicle}</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('CNIC Number', 'شناختی کارڈ نمبر')}</dt>
                    <dd className="font-mono font-semibold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {driver.cnicNumber || pick('Pending upload', 'اپ لوڈ زیر التواء')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('HTV License', 'HTV لائسنس')}</dt>
                    <dd className="font-mono text-[#0F766E] font-semibold tabular-nums ltr-isolate inline-block">
                      {driver.licenseNumber
                        ? `${driver.licenseNumber} (${driver.licenseExpiry})`
                        : driver.licenseType}
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#475569] truncate">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {driver.cnicDocName && driver.licenseDocName
                        ? `${pick('Docs:', 'دستاویزات:')} ${driver.cnicDocName}, ${driver.licenseDocName}`
                        : pick('Missing CNIC / License documents', 'شناختی کارڈ / لائسنس دستاویزات نامکمل ہیں')}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openKycEditor(driver)}
                  >
                    {isEditing ? pick('Close', 'بند کریں') : pick('Update KYC Docs', 'KYC دستاویزات اپ ڈیٹ کریں')}
                  </Button>
                </div>

                {driver.kycStatus === 'Rejected' && driver.kycNotes ? (
                  <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-start gap-2 text-xs text-[#B91C1C] animate-pd-enter">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{driver.kycNotes}</span>
                  </div>
                ) : null}

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleUpdateKyc(e, driver)}
                    noValidate
                    className="pt-4 border-t border-[#D8E0E8] space-y-4 animate-pd-enter"
                  >
                    {kycSubmitError ? (
                      <div
                        role="alert"
                        className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#B91C1C] animate-pd-enter"
                      >
                        {kycSubmitError}
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Input
                        id={`kyc-cnic-${driver.id}`}
                        dir="ltr"
                        label={pick('CNIC Number', 'شناختی کارڈ نمبر')}
                        required
                        value={kycCnic}
                        onChange={(e) => {
                          setKycCnic(e.target.value);
                          if (kycErrors.cnicNumber) setKycErrors((p) => ({ ...p, cnicNumber: '' }));
                        }}
                        error={kycErrors.cnicNumber}
                      />
                      <Input
                        id={`kyc-lic-${driver.id}`}
                        dir="ltr"
                        label={pick('HTV License No.', 'HTV لائسنس نمبر')}
                        required
                        value={kycLicenseNumber}
                        onChange={(e) => {
                          setKycLicenseNumber(e.target.value);
                          if (kycErrors.licenseNumber) {
                            setKycErrors((p) => ({ ...p, licenseNumber: '' }));
                          }
                        }}
                        error={kycErrors.licenseNumber}
                      />
                      <Input
                        id={`kyc-exp-${driver.id}`}
                        type="date"
                        dir="ltr"
                        label={pick('License Expiry', 'لائسنس کی میعاد')}
                        required
                        value={kycLicenseExpiry}
                        onChange={(e) => {
                          setKycLicenseExpiry(e.target.value);
                          if (kycErrors.licenseExpiry) {
                            setKycErrors((p) => ({ ...p, licenseExpiry: '' }));
                          }
                        }}
                        error={kycErrors.licenseExpiry}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <KycDocumentUpload
                        id={`kyc-cnic-doc-${driver.id}`}
                        label={pick('Driver CNIC Copy', 'ڈرائیور کے شناختی کارڈ کی کاپی')}
                        required={!driver.cnicDocName}
                        value={kycCnicDoc}
                        existingFileName={driver.cnicDocName}
                        error={kycErrors.cnicDoc}
                        onChange={(doc) => {
                          setKycCnicDoc(doc);
                          if (kycErrors.cnicDoc) setKycErrors((p) => ({ ...p, cnicDoc: '' }));
                        }}
                        onError={(msg) => setKycErrors((p) => ({ ...p, cnicDoc: msg }))}
                      />
                      <KycDocumentUpload
                        id={`kyc-lic-doc-${driver.id}`}
                        label={pick('HTV License Copy', 'HTV لائسنس کی کاپی')}
                        required={!driver.licenseDocName}
                        value={kycLicenseDoc}
                        existingFileName={driver.licenseDocName}
                        error={kycErrors.licenseDoc}
                        onChange={(doc) => {
                          setKycLicenseDoc(doc);
                          if (kycErrors.licenseDoc) setKycErrors((p) => ({ ...p, licenseDoc: '' }));
                        }}
                        onError={(msg) => setKycErrors((p) => ({ ...p, licenseDoc: msg }))}
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingDriverId(null)}
                      >
                        {pick('Cancel', 'منسوخ کریں')}
                      </Button>
                      <Button type="submit" variant="accent" size="sm" disabled={kycSubmitting}>
                        {kycSubmitting
                          ? pick('Resubmitting...', 'دوبارہ جمع ہو رہا ہے...')
                          : pick('Submit KYC Update', 'KYC اپ ڈیٹ جمع کروائیں')}
                      </Button>
                    </div>
                  </form>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
