import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  Plus,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { Button, Card, Input, Select, VerificationBadge } from '../../components/ui/index.js';
import { KycDocumentUpload } from '../../components/verification/KycDocumentUpload.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  getShipperCityOptions,
  getTruckRequirementOptions,
  tCity,
  tStatus,
  tTruckType,
} from '../../i18n/domainLabels.js';

export function CarrierVehiclesPage() {
  const { language, pick } = useLanguage();
  const { vehicles, addVehicle, updateVehicleKyc } = useOutletContext();
  const [showAdd, setShowAdd] = useState(false);
  const [registration, setRegistration] = useState('');
  const [truckType, setTruckType] = useState('');
  const [capacityTons, setCapacityTons] = useState('');
  const [homeHub, setHomeHub] = useState('');
  const [routePermitNumber, setRoutePermitNumber] = useState('');
  const [fitnessExpiry, setFitnessExpiry] = useState('');
  const [registrationDoc, setRegistrationDoc] = useState(null);
  const [fitnessDoc, setFitnessDoc] = useState(null);
  const [errors, setErrors] = useState({});
  const [addedPlate, setAddedPlate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [kycPermit, setKycPermit] = useState('');
  const [kycFitnessExpiry, setKycFitnessExpiry] = useState('');
  const [kycRegDoc, setKycRegDoc] = useState(null);
  const [kycFitnessDoc, setKycFitnessDoc] = useState(null);
  const [kycErrors, setKycErrors] = useState({});
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycSubmitError, setKycSubmitError] = useState('');

  const cityOptions = getShipperCityOptions(language);
  const truckOptions = getTruckRequirementOptions(language);

  async function handleAddVehicle(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!registration.trim()) {
      nextErrors.registration = pick('Enter plate number (e.g. LHR-9920).', 'نمبر پلیٹ درج کریں (مثلاً LHR-9920)۔');
    }
    if (!truckType) nextErrors.truckType = pick('Select truck type.', 'ٹرک کی قسم منتخب کریں۔');
    const cap = Number(capacityTons);
    if (!capacityTons || Number.isNaN(cap) || cap < 1) {
      nextErrors.capacityTons = pick('Enter valid tonnage capacity.', 'ٹن میں درست گنجائش درج کریں۔');
    }
    if (!homeHub) nextErrors.homeHub = pick('Select home terminal city.', 'بنیادی ٹرمینل شہر منتخب کریں۔');
    if (!routePermitNumber.trim() || routePermitNumber.trim().length < 3) {
      nextErrors.routePermitNumber = pick('Enter valid Route Permit number.', 'درست روٹ پرمٹ نمبر درج کریں۔');
    }
    if (!fitnessExpiry) {
      nextErrors.fitnessExpiry = pick('Select fitness certificate expiry date.', 'فٹنس سرٹیفکیٹ کی میعاد کی تاریخ منتخب کریں۔');
    }
    if (!registrationDoc) {
      nextErrors.registrationDoc = pick(
        'Vehicle registration / smart card upload is mandatory.',
        'گاڑی کی رجسٹریشن / اسمارٹ کارڈ اپ لوڈ کرنا لازمی ہے۔'
      );
    }
    if (!fitnessDoc) {
      nextErrors.fitnessDoc = pick(
        'Vehicle fitness / route permit document upload is mandatory.',
        'گاڑی کا فٹنس / روٹ پرمٹ سرٹیفکیٹ اپ لوڈ کرنا لازمی ہے۔'
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const plate = registration.trim().toUpperCase();
    setSubmitting(true);
    setSubmitError('');
    try {
      await addVehicle({
        registration: plate,
        truckType,
        capacityTons: cap,
        homeHub,
        routePermitNumber: routePermitNumber.trim().toUpperCase(),
        fitnessExpiry,
        registrationDoc,
        fitnessDoc,
      });

      setRegistration('');
      setTruckType('');
      setCapacityTons('');
      setHomeHub('');
      setRoutePermitNumber('');
      setFitnessExpiry('');
      setRegistrationDoc(null);
      setFitnessDoc(null);
      setErrors({});
      setAddedPlate(
        pick(
          `Vehicle ${plate} added and compliance documents submitted for KYC review.`,
          `گاڑی ${plate} شامل کر دی گئی اور دستاویزات KYC جائزے کے لیے جمع ہو گئیں۔`
        )
      );
      setShowAdd(false);
    } catch (err) {
      setSubmitError(
        err.message || pick('Unable to register vehicle right now.', 'اس وقت گاڑی رجسٹر نہیں ہو سکی۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openKycEditor(vehicle) {
    if (editingVehicleId === vehicle.id) {
      setEditingVehicleId(null);
      return;
    }
    setEditingVehicleId(vehicle.id);
    setKycPermit(vehicle.routePermitNumber || '');
    setKycFitnessExpiry(vehicle.fitnessExpiry || '');
    setKycRegDoc(null);
    setKycFitnessDoc(null);
    setKycErrors({});
    setKycSubmitError('');
  }

  async function handleUpdateKyc(event, vehicle) {
    event.preventDefault();
    const nextErrors = {};
    if (!kycPermit.trim() || kycPermit.trim().length < 3) {
      nextErrors.routePermitNumber = pick('Enter valid Route Permit number.', 'درست روٹ پرمٹ نمبر درج کریں۔');
    }
    if (!kycFitnessExpiry) {
      nextErrors.fitnessExpiry = pick('Select fitness certificate expiry date.', 'فٹنس سرٹیفکیٹ کی میعاد کی تاریخ منتخب کریں۔');
    }
    if (!kycRegDoc && !vehicle.registrationDocName) {
      nextErrors.registrationDoc = pick(
        'Registration / Smart Card document is required.',
        'رجسٹریشن / اسمارٹ کارڈ دستاویز درکار ہے۔'
      );
    }
    if (!kycFitnessDoc && !vehicle.fitnessDocName) {
      nextErrors.fitnessDoc = pick(
        'Fitness / Route Permit document is required.',
        'فٹنس / روٹ پرمٹ دستاویز درکار ہے۔'
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setKycErrors(nextErrors);
      return;
    }

    setKycSubmitting(true);
    setKycSubmitError('');
    try {
      const payload = {
        routePermitNumber: kycPermit.trim().toUpperCase(),
        fitnessExpiry: kycFitnessExpiry,
      };
      if (kycRegDoc) payload.registrationDoc = kycRegDoc;
      if (kycFitnessDoc) payload.fitnessDoc = kycFitnessDoc;

      await updateVehicleKyc(vehicle.id, payload);
      setAddedPlate(
        pick(
          `${vehicle.registration} KYC documents updated and submitted for review.`,
          `${vehicle.registration} کی KYC دستاویزات اپ ڈیٹ کر کے جائزے کے لیے جمع کر دی گئیں۔`
        )
      );
      setEditingVehicleId(null);
    } catch (err) {
      setKycSubmitError(
        err.message || pick('Unable to update vehicle KYC right now.', 'اس وقت گاڑی کی KYC اپ ڈیٹ نہیں ہو سکی۔')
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
            {pick('My Vehicles & Fleet KYC', 'میری گاڑیاں اور فلیٹ KYC')}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {pick(
              'Register trucks with mandatory Registration Smart Card and Fitness / Route Permit certificates.',
              'لازمی رجسٹریشن اسمارٹ کارڈ اور فٹنس / روٹ پرمٹ سرٹیفکیٹس کے ساتھ اپنے ٹرک رجسٹر کریں۔'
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
          {showAdd ? pick('Close Form', 'فارم بند کریں') : pick('Add Vehicle & Docs', 'نئی گاڑی اور دستاویزات شامل کریں')}
        </Button>
      </div>

      {addedPlate ? (
        <div
          role="status"
          className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E] animate-pd-enter"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#0B192C]">{addedPlate}</span>
        </div>
      ) : null}

      {showAdd ? (
        <Card padding="lg" className="animate-pd-enter">
          <form onSubmit={handleAddVehicle} noValidate className="space-y-5">
            <div className="pb-3 border-b border-[#E2E8F0]">
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                {pick(
                  'Register Fleet Vehicle & Upload Compliance Documents',
                  'فلیٹ گاڑی رجسٹر کریں اور تعمیلی دستاویزات اپ لوڈ کریں'
                )}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {pick(
                  'Registration smart card and valid commercial fitness / route permit certificate are mandatory.',
                  'رجسٹریشن اسمارٹ کارڈ اور درست کمرشل فٹنس / روٹ پرمٹ سرٹیفکیٹ لازمی ہیں۔'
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
                id="veh-reg"
                dir="ltr"
                label={pick('Registration Plate', 'رجسٹریشن نمبر پلیٹ')}
                placeholder="e.g., LHR-9920"
                required
                value={registration}
                onChange={(e) => {
                  setRegistration(e.target.value);
                  if (errors.registration) setErrors((p) => ({ ...p, registration: '' }));
                }}
                error={errors.registration}
              />
              <Select
                id="veh-type"
                label={pick('Truck Type', 'ٹرک کی قسم')}
                required
                options={truckOptions}
                value={truckType}
                onChange={(e) => {
                  setTruckType(e.target.value);
                  if (errors.truckType) setErrors((p) => ({ ...p, truckType: '' }));
                }}
                error={errors.truckType}
              />
              <Input
                id="veh-cap"
                type="number"
                dir="ltr"
                min="1"
                label={pick('Capacity (Tons)', 'گنجائش (ٹن)')}
                placeholder="e.g., 22"
                required
                value={capacityTons}
                onChange={(e) => {
                  setCapacityTons(e.target.value);
                  if (errors.capacityTons) setErrors((p) => ({ ...p, capacityTons: '' }));
                }}
                error={errors.capacityTons}
              />
              <Select
                id="veh-hub"
                label={pick('Home City Hub', 'بنیادی شہر ہب')}
                required
                options={cityOptions}
                value={homeHub}
                onChange={(e) => {
                  setHomeHub(e.target.value);
                  if (errors.homeHub) setErrors((p) => ({ ...p, homeHub: '' }));
                }}
                error={errors.homeHub}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="veh-permit"
                dir="ltr"
                label={pick('Route Permit Number', 'روٹ پرمٹ نمبر')}
                placeholder="e.g., RTA-PB-44819"
                required
                value={routePermitNumber}
                onChange={(e) => {
                  setRoutePermitNumber(e.target.value);
                  if (errors.routePermitNumber) {
                    setErrors((p) => ({ ...p, routePermitNumber: '' }));
                  }
                }}
                error={errors.routePermitNumber}
              />
              <Input
                id="veh-fitness-exp"
                type="date"
                dir="ltr"
                label={pick('Fitness Certificate Expiry', 'فٹنس سرٹیفکیٹ کی میعاد')}
                required
                value={fitnessExpiry}
                onChange={(e) => {
                  setFitnessExpiry(e.target.value);
                  if (errors.fitnessExpiry) setErrors((p) => ({ ...p, fitnessExpiry: '' }));
                }}
                error={errors.fitnessExpiry}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <KycDocumentUpload
                id="veh-reg-doc"
                label={pick('Vehicle Registration / Smart Card', 'گاڑی کی رجسٹریشن / اسمارٹ کارڈ')}
                hint={pick('Upload excise registration book or smart card', 'ایکسائز رجسٹریشن بک یا اسمارٹ کارڈ اپ لوڈ کریں')}
                required
                value={registrationDoc}
                error={errors.registrationDoc}
                onChange={(doc) => {
                  setRegistrationDoc(doc);
                  if (errors.registrationDoc) setErrors((p) => ({ ...p, registrationDoc: '' }));
                }}
                onError={(msg) => setErrors((p) => ({ ...p, registrationDoc: msg }))}
              />
              <KycDocumentUpload
                id="veh-fitness-doc"
                label={pick('Fitness & Route Permit Certificate', 'فٹنس اور روٹ پرمٹ سرٹیفکیٹ')}
                hint={pick('Upload commercial fitness & route permit scan', 'کمرشل فٹنس اور روٹ پرمٹ کی اسکین کاپی اپ لوڈ کریں')}
                required
                value={fitnessDoc}
                error={errors.fitnessDoc}
                onChange={(doc) => {
                  setFitnessDoc(doc);
                  if (errors.fitnessDoc) setErrors((p) => ({ ...p, fitnessDoc: '' }));
                }}
                onError={(msg) => setErrors((p) => ({ ...p, fitnessDoc: msg }))}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
              <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
                {pick('Cancel', 'منسوخ کریں')}
              </Button>
              <Button type="submit" variant="accent" disabled={submitting}>
                {submitting
                  ? pick('Uploading & Saving...', 'اپ لوڈ اور محفوظ ہو رہا ہے...')
                  : pick('Save Vehicle & Submit KYC', 'گاڑی محفوظ کریں اور KYC جمع کروائیں')}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {vehicles.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0B192C]">
            {pick('No Fleet Vehicles Registered Yet', 'ابھی کوئی گاڑی رجسٹرڈ نہیں ہے')}
          </p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {pick(
              'Add your commercial trucks and trailers along with registration smart cards and fitness certificates to verify your fleet.',
              'اپنے فلیٹ کی تصدیق کے لیے کمرشل ٹرک اور ٹریلر مع رجسٹریشن اسمارٹ کارڈ اور فٹنس سرٹیفکیٹ شامل کریں۔'
            )}
          </p>
          <div className="pt-2">
            <Button variant="accent" size="sm" leftIcon={Plus} onClick={() => setShowAdd(true)}>
              {pick('Register First Vehicle', 'پہلی گاڑی رجسٹر کریں')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vehicles.map((vehicle) => {
            const isEditing = editingVehicleId === vehicle.id;
            return (
              <Card key={vehicle.id} hoverable padding="md" className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="h-9 w-9 rounded-lg bg-[#F4F6F8] border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                      <Truck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                        <span className="ltr-isolate">{vehicle.id}</span> · {tStatus(vehicle.status, language)}
                      </p>
                      <h2 className="font-display text-base font-bold text-[#0B192C] mt-0.5 truncate ltr-isolate">
                        {vehicle.registration}
                      </h2>
                      <p className="text-xs text-[#475569] mt-0.5 truncate">
                        {tTruckType(vehicle.truckType, language)}
                      </p>
                    </div>
                  </div>

                  <VerificationBadge status={vehicle.kycStatus || 'Unverified'} compact />
                </div>

                <dl className="pt-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">{pick('Home Terminal', 'بنیادی ٹرمینل')}</dt>
                    <dd className="font-semibold text-[#0F1E33]">{tCity(vehicle.homeHub, language)}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Max Capacity', 'زیادہ سے زیادہ وزن')}</dt>
                    <dd className="font-mono font-semibold text-[#B47B14] tabular-nums">
                      <span className="ltr-isolate">
                        {vehicle.capacityTons} {pick('Tons', 'ٹن')}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Route Permit', 'روٹ پرمٹ')}</dt>
                    <dd className="font-mono font-semibold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {vehicle.routePermitNumber || pick('Pending upload', 'اپ لوڈ زیر التواء')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Fitness Expiry', 'فٹنس میعاد')}</dt>
                    <dd className="font-mono font-semibold text-[#0F766E] tabular-nums ltr-isolate inline-block">
                      {vehicle.fitnessExpiry || pick('Not set', 'مقرر نہیں')}
                    </dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#475569] truncate">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {vehicle.registrationDocName && vehicle.fitnessDocName
                        ? `${pick('Docs:', 'دستاویزات:')} ${vehicle.registrationDocName}, ${vehicle.fitnessDocName}`
                        : pick('Missing Registration / Fitness docs', 'رجسٹریشن / فٹنس دستاویزات نامکمل ہیں')}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openKycEditor(vehicle)}
                  >
                    {isEditing ? pick('Close', 'بند کریں') : pick('Update KYC Docs', 'KYC دستاویزات اپ ڈیٹ کریں')}
                  </Button>
                </div>

                {vehicle.kycStatus === 'Rejected' && vehicle.kycNotes ? (
                  <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-start gap-2 text-xs text-[#B91C1C] animate-pd-enter">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{vehicle.kycNotes}</span>
                  </div>
                ) : null}

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleUpdateKyc(e, vehicle)}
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        id={`kyc-permit-${vehicle.id}`}
                        dir="ltr"
                        label={pick('Route Permit Number', 'روٹ پرمٹ نمبر')}
                        required
                        value={kycPermit}
                        onChange={(e) => {
                          setKycPermit(e.target.value);
                          if (kycErrors.routePermitNumber) {
                            setKycErrors((p) => ({ ...p, routePermitNumber: '' }));
                          }
                        }}
                        error={kycErrors.routePermitNumber}
                      />
                      <Input
                        id={`kyc-fit-exp-${vehicle.id}`}
                        type="date"
                        dir="ltr"
                        label={pick('Fitness Expiry', 'فٹنس میعاد')}
                        required
                        value={kycFitnessExpiry}
                        onChange={(e) => {
                          setKycFitnessExpiry(e.target.value);
                          if (kycErrors.fitnessExpiry) {
                            setKycErrors((p) => ({ ...p, fitnessExpiry: '' }));
                          }
                        }}
                        error={kycErrors.fitnessExpiry}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <KycDocumentUpload
                        id={`kyc-reg-doc-${vehicle.id}`}
                        label={pick('Registration / Smart Card', 'رجسٹریشن / اسمارٹ کارڈ')}
                        required={!vehicle.registrationDocName}
                        value={kycRegDoc}
                        existingFileName={vehicle.registrationDocName}
                        error={kycErrors.registrationDoc}
                        onChange={(doc) => {
                          setKycRegDoc(doc);
                          if (kycErrors.registrationDoc) {
                            setKycErrors((p) => ({ ...p, registrationDoc: '' }));
                          }
                        }}
                        onError={(msg) => setKycErrors((p) => ({ ...p, registrationDoc: msg }))}
                      />
                      <KycDocumentUpload
                        id={`kyc-fit-doc-${vehicle.id}`}
                        label={pick('Fitness & Route Permit Certificate', 'فٹنس اور روٹ پرمٹ سرٹیفکیٹ')}
                        required={!vehicle.fitnessDocName}
                        value={kycFitnessDoc}
                        existingFileName={vehicle.fitnessDocName}
                        error={kycErrors.fitnessDoc}
                        onChange={(doc) => {
                          setKycFitnessDoc(doc);
                          if (kycErrors.fitnessDoc) {
                            setKycErrors((p) => ({ ...p, fitnessDoc: '' }));
                          }
                        }}
                        onError={(msg) => setKycErrors((p) => ({ ...p, fitnessDoc: msg }))}
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingVehicleId(null)}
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
