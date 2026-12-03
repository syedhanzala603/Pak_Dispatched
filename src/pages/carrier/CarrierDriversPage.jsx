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
import { SHIPPER_CITIES } from '../../data/shipperData.js';

function normalizeCnicInput(raw) {
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(digits)) return null;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function CarrierDriversPage() {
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

  async function handleAddDriver(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter driver full name.';
    const digits = phone.replace(/[\s\-+()]/g, '');
    if (!phone.trim() || !/^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits)) {
      nextErrors.phone = 'Enter valid Pakistani mobile number.';
    }
    if (!city) nextErrors.city = 'Select base city.';
    const normalizedCnic = normalizeCnicInput(cnicNumber);
    if (!normalizedCnic) {
      nextErrors.cnicNumber = 'Enter valid 13-digit CNIC (e.g., 35202-1234567-1).';
    }
    if (!licenseNumber.trim() || licenseNumber.trim().length < 4) {
      nextErrors.licenseNumber = 'Enter HTV driving license number.';
    }
    if (!licenseExpiry) {
      nextErrors.licenseExpiry = 'Select license expiry date.';
    }
    if (!cnicDoc) {
      nextErrors.cnicDoc = 'Driver CNIC copy upload is mandatory.';
    }
    if (!licenseDoc) {
      nextErrors.licenseDoc = 'HTV driving license copy upload is mandatory.';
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
      setAddedName(`${driverName} (KYC submitted for review)`);
      setShowAdd(false);
    } catch (err) {
      setSubmitError(err.message || 'Unable to add driver right now.');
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
      nextErrors.cnicNumber = 'Enter valid 13-digit CNIC (e.g., 35202-1234567-1).';
    }
    if (!kycLicenseNumber.trim() || kycLicenseNumber.trim().length < 4) {
      nextErrors.licenseNumber = 'Enter HTV driving license number.';
    }
    if (!kycLicenseExpiry) {
      nextErrors.licenseExpiry = 'Select license expiry date.';
    }
    if (!kycCnicDoc && !driver.cnicDocName) {
      nextErrors.cnicDoc = 'Driver CNIC copy upload is required.';
    }
    if (!kycLicenseDoc && !driver.licenseDocName) {
      nextErrors.licenseDoc = 'HTV driving license copy upload is required.';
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
      setAddedName(`${driver.name} KYC documents updated and submitted for review`);
      setEditingDriverId(null);
    } catch (err) {
      setKycSubmitError(err.message || 'Unable to update driver KYC right now.');
    } finally {
      setKycSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Drivers &amp; Mandatory KYC
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Carrier companies must submit each driver&apos;s CNIC and valid HTV license documents for compliance verification.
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
          {showAdd ? 'Close Form' : 'Add Driver & KYC'}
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
                Register Fleet Driver &amp; Upload Mandatory KYC Documents
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Both CNIC copy and valid HTV driving license are required before submitting.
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
                label="Full Name"
                placeholder="e.g., Rashid Mehmood"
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
                label="Mobile Number"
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
                  if (errors.city) setErrors((p) => ({ ...p, city: '' }));
                }}
                error={errors.city}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                id="drv-cnic"
                label="CNIC Number"
                placeholder="35202-1234567-1"
                required
                value={cnicNumber}
                onChange={(e) => {
                  setCnicNumber(e.target.value);
                  if (errors.cnicNumber) setErrors((p) => ({ ...p, cnicNumber: '' }));
                }}
                error={errors.cnicNumber}
                hint="13-digit Pakistani CNIC"
              />
              <Input
                id="drv-license-no"
                label="HTV License Number"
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
                label="License Expiry Date"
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
                label="Driver CNIC Copy (Front/Back)"
                hint="Upload scanned CNIC image or PDF"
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
                label="HTV Driving License Copy"
                hint="Upload valid HTV license image or PDF"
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
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={submitting}>
                {submitting ? 'Uploading & Saving...' : 'Save Driver & Submit KYC'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {drivers.length === 0 ? (
        <Card padding="lg" className="text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0B192C]">
            No Drivers Registered Yet
          </p>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Add your company&apos;s HTV-licensed drivers along with their CNIC and driving license documents to qualify for verified B2B dispatch.
          </p>
          <div className="pt-2">
            <Button variant="accent" size="sm" leftIcon={Plus} onClick={() => setShowAdd(true)}>
              Add First Driver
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
                        {driver.id} · {driver.city} · {driver.status}
                      </p>
                    </div>
                  </div>
                  <VerificationBadge status={driver.kycStatus || 'Unverified'} compact />
                </div>

                <dl className="pt-3.5 border-t border-[#E2E8F0] grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Contact</dt>
                    <dd className="font-mono text-[#0F1E33] tabular-nums">{driver.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Assigned Vehicle</dt>
                    <dd className="font-mono text-[#475569]">{driver.assignedVehicle}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">CNIC Number</dt>
                    <dd className="font-mono font-semibold text-[#0B192C] tabular-nums">
                      {driver.cnicNumber || 'Pending upload'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">HTV License</dt>
                    <dd className="font-mono text-[#0F766E] font-semibold tabular-nums">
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
                        ? `Docs: ${driver.cnicDocName}, ${driver.licenseDocName}`
                        : 'Missing CNIC / License documents'}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openKycEditor(driver)}
                  >
                    {isEditing ? 'Close' : 'Update KYC Docs'}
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
                        label="CNIC Number"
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
                        label="HTV License No."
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
                        label="License Expiry"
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
                        label="Driver CNIC Copy"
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
                        label="HTV License Copy"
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
                        Cancel
                      </Button>
                      <Button type="submit" variant="accent" size="sm" disabled={kycSubmitting}>
                        {kycSubmitting ? 'Resubmitting...' : 'Submit KYC Update'}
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
