import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { tCity, tPriority, tStatus, tTruckType } from '../../i18n/domainLabels.js';
import { Button, Card, Textarea, VerificationBadge } from '../ui/index.js';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected', 'Unverified'];

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_PDF_DATA_URL_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/;

function isSafeImageDoc(doc) {
  return (
    doc &&
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
      String(doc.mimeType || '').toLowerCase()
    ) &&
    typeof doc.dataUrl === 'string' &&
    SAFE_IMAGE_DATA_URL_RE.test(doc.dataUrl)
  );
}

function isSafePdfDoc(doc) {
  return (
    doc &&
    String(doc.mimeType || '').toLowerCase() === 'application/pdf' &&
    typeof doc.dataUrl === 'string' &&
    SAFE_PDF_DATA_URL_RE.test(doc.dataUrl)
  );
}

function isSafeDownloadDoc(doc) {
  return isSafeImageDoc(doc) || isSafePdfDoc(doc);
}

function DocumentPreviewBox({ title, doc, altText }) {
  const { pick } = useLanguage();
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-[#0B192C]">{title}</p>
      {doc ? (
        <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B192C] truncate">
              <FileText className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
              <span className="truncate ltr-isolate">{doc.name}</span>
              <span className="font-mono text-[#64748B] shrink-0 tabular-nums ltr-isolate">
                ({doc.sizeKb} KB)
              </span>
            </span>
            {isSafeDownloadDoc(doc) ? (
              <a
                href={doc.dataUrl}
                download={doc.name}
                className="inline-flex items-center gap-1 font-semibold text-[#B47B14] hover:text-[#0B192C] shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{pick('Download', 'ڈاؤن لوڈ')}</span>
              </a>
            ) : null}
          </div>

          {isSafeImageDoc(doc) ? (
            <img
              src={doc.dataUrl}
              alt={altText}
              className="max-h-52 w-auto rounded-lg border border-[#D8E0E8] bg-white object-contain"
            />
          ) : isSafePdfDoc(doc) ? (
            <iframe
              src={doc.dataUrl}
              sandbox=""
              title={altText}
              className="w-full h-52 rounded-lg border border-[#D8E0E8] bg-white"
            />
          ) : (
            <p className="text-xs text-[#64748B]">
              {pick(
                `Document metadata recorded (${doc.mimeType}).`,
                `دستاویز کا میٹا ڈیٹا محفوظ ہے (${doc.mimeType})۔`
              )}
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] px-3.5 py-3 text-xs text-[#64748B]">
          {pick('No file uploaded yet.', 'ابھی تک کوئی فائل اپلوڈ نہیں کی گئی۔')}
        </div>
      )}
    </div>
  );
}

export function AdminFleetKycPanel({ fleetKyc, loading, onItemUpdated }) {
  const { language, pick } = useLanguage();
  const [entityType, setEntityType] = useState('drivers');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const [aiReports, setAiReports] = useState({});
  const [runningAi, setRunningAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const driversList = fleetKyc?.drivers || [];
  const vehiclesList = fleetKyc?.vehicles || [];

  const activeList = entityType === 'drivers' ? driversList : vehiclesList;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeList.filter((item) => {
      if (statusFilter !== 'All' && item.kycStatus !== statusFilter) return false;
      if (!q) return true;
      if (entityType === 'drivers') {
        return (
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.carrierCompany.toLowerCase().includes(q) ||
          item.cnicNumber.toLowerCase().includes(q) ||
          item.licenseNumber.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q)
        );
      }
      return (
        item.code.toLowerCase().includes(q) ||
        item.registration.toLowerCase().includes(q) ||
        item.carrierCompany.toLowerCase().includes(q) ||
        item.routePermitNumber.toLowerCase().includes(q) ||
        item.homeHub.toLowerCase().includes(q)
      );
    });
  }, [activeList, entityType, statusFilter, searchQuery]);

  const selectedItem = useMemo(() => {
    if (filteredItems.length === 0) return null;
    return (
      filteredItems.find((item) => `${item.kind}-${item.id}` === selectedKey) ||
      filteredItems[0] ||
      null
    );
  }, [filteredItems, selectedKey]);

  useEffect(() => {
    if (selectedItem) {
      setReviewNotes(selectedItem.kycNotes || '');
      setActionError('');
      setAiError('');
    }
  }, [selectedItem?.kind, selectedItem?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentAiKey = selectedItem ? `${selectedItem.kind}-${selectedItem.id}` : '';
  const currentAiReport = currentAiKey ? aiReports[currentAiKey] || null : null;

  async function handleRunAiFleetCheck() {
    if (!selectedItem) return;
    const targetKey = `${selectedItem.kind}-${selectedItem.id}`;
    setAiError('');
    setRunningAi(true);
    try {
      const data = await apiFetch(
        `/api/admin/fleet-kyc/${encodeURIComponent(selectedItem.kind)}/${encodeURIComponent(selectedItem.id)}/ai-verify`,
        { method: 'POST' }
      );
      setAiReports((prev) => ({
        ...prev,
        [targetKey]: {
          duplicateFlags: data.duplicateFlags || [],
          analysis: data.analysis,
        },
      }));
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : pick('Unable to run AI fleet KYC check.', 'AI فلیٹ KYC چیک نہیں ہو سکا۔')
      );
    } finally {
      setRunningAi(false);
    }
  }

  async function handleDecision(nextStatus) {
    if (!selectedItem) return;
    setActionError('');
    setActionSuccess('');

    const trimmedNotes = reviewNotes.trim();
    if (nextStatus === 'Rejected' && trimmedNotes.length < 5) {
      setActionError(
        pick(
          'Please enter a short rejection reason (at least 5 characters) before rejecting.',
          'مسترد کرنے سے پہلے براہ کرم کم از کم 5 حروف کی مختصر وجہ درج کریں۔'
        )
      );
      return;
    }

    setSubmittingDecision(true);
    try {
      const endpoint =
        selectedItem.kind === 'driver'
          ? `/api/admin/drivers/${encodeURIComponent(selectedItem.id)}/kyc`
          : `/api/admin/vehicles/${encodeURIComponent(selectedItem.id)}/kyc`;

      const data = await apiFetch(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          notes: trimmedNotes,
        }),
      });

      const updated = selectedItem.kind === 'driver' ? data.driver : data.vehicle;
      onItemUpdated?.(selectedItem.kind, updated);
      const label = selectedItem.kind === 'driver' ? updated.name : updated.registration;
      setActionSuccess(
        pick(
          `${label} KYC updated to ${updated.kycStatus}.`,
          `${label} کا KYC اسٹیٹس "${tStatus(updated.kycStatus, language)}" کر دیا گیا۔`
        )
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : pick('Unable to update KYC decision.', 'KYC فیصلہ اپ ڈیٹ نہیں ہو سکا۔')
      );
    } finally {
      setSubmittingDecision(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <Card padding="sm" surface="white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-lg border border-[#D8E0E8]">
              <button
                type="button"
                onClick={() => {
                  setEntityType('drivers');
                  setActionSuccess('');
                  setActionError('');
                }}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  entityType === 'drivers'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                {pick('Drivers', 'ڈرائیورز')} <span className="ltr-isolate">({driversList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntityType('vehicles');
                  setActionSuccess('');
                  setActionError('');
                }}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  entityType === 'vehicles'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                {pick('Vehicles', 'گاڑیاں')} <span className="ltr-isolate">({vehiclesList.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={[
                      'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border',
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                        : 'bg-[#F4F6F8] text-[#475569] border-[#D8E0E8] hover:text-[#0B192C] hover:bg-white',
                    ].join(' ')}
                  >
                    {tab === 'All' ? pick('All', 'تمام') : tStatus(tab, language)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                entityType === 'drivers'
                  ? pick('Search driver, CNIC, license...', 'ڈرائیور، شناختی کارڈ یا لائسنس تلاش کریں...')
                  : pick('Search plate, permit, carrier...', 'نمبر پلیٹ، پرمٹ یا کیریئر تلاش کریں...')
              }
              aria-label={pick('Search fleet KYC records', 'فلیٹ KYC ریکارڈ تلاش کریں')}
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue */}
        <Card padding="none" className="lg:col-span-5 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[#0B192C]">
              {entityType === 'drivers'
                ? pick('Driver KYC Queue', 'ڈرائیور KYC قطار')
                : pick('Vehicle KYC Queue', 'گاڑی KYC قطار')}{' '}
              <span className="ltr-isolate">({filteredItems.length})</span>
            </span>
            <span className="text-[11px] text-[#64748B]">
              {pick('Select to inspect docs', 'دستاویزات دیکھنے کے لیے منتخب کریں')}
            </span>
          </div>

          {loading && !fleetKyc ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              {pick('Loading fleet KYC documents...', 'فلیٹ KYC دستاویزات لوڈ ہو رہی ہیں...')}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B192C]">
                {entityType === 'drivers'
                  ? pick('No driver KYC submissions found', 'کوئی ڈرائیور KYC اندراج نہیں ملا')
                  : pick('No vehicle KYC submissions found', 'کوئی گاڑی KYC اندراج نہیں ملا')}
              </p>
              <p className="text-xs text-[#64748B]">
                {pick(
                  'When carrier companies add drivers or trucks with mandatory documents, they appear here for review.',
                  'جب کیریئر کمپنیاں لازمی دستاویزات کے ساتھ ڈرائیور یا ٹرک شامل کرتی ہیں تو وہ یہاں جائزے کے لیے آتے ہیں۔'
                )}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] max-h-[680px] overflow-y-auto">
              {filteredItems.map((item) => {
                const key = `${item.kind}-${item.id}`;
                const isSelected = selectedItem && `${selectedItem.kind}-${selectedItem.id}` === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedKey(key);
                      setActionSuccess('');
                      setActionError('');
                    }}
                    className={[
                      'w-full text-start px-4 py-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3',
                      isSelected
                        ? 'bg-[#FEF9EC]/60 ring-1 ring-inset ring-[#E0A82E]'
                        : 'bg-white hover:bg-[#F8FAFC]',
                    ].join(' ')}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-mono font-semibold text-[#B47B14] tabular-nums ltr-isolate">
                          {item.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#0B192C] truncate">
                          {item.kind === 'driver' ? (
                            <User className="h-3 w-3 text-[#64748B] shrink-0" aria-hidden="true" />
                          ) : (
                            <Truck className="h-3 w-3 text-[#64748B] shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{item.carrierCompany}</span>
                        </span>
                      </div>

                      <p
                        className={[
                          'font-display text-sm font-bold text-[#0B192C] truncate',
                          item.kind === 'vehicle' ? 'ltr-isolate inline-block' : '',
                        ].join(' ')}
                      >
                        {item.kind === 'driver' ? item.name : item.registration}
                      </p>

                      <p className="text-xs text-[#475569] font-mono tabular-nums truncate">
                        {item.kind === 'driver' ? (
                          <>
                            CNIC:{' '}
                            <span className="ltr-isolate">
                              {item.cnicNumber || pick('Missing', 'موجود نہیں')}
                            </span>{' '}
                            · {pick('Lic:', 'لائسنس:')}{' '}
                            <span className="ltr-isolate">
                              {item.licenseNumber || pick('Missing', 'موجود نہیں')}
                            </span>
                          </>
                        ) : (
                          <>
                            {pick('Permit:', 'پرمٹ:')}{' '}
                            <span className="ltr-isolate">
                              {item.routePermitNumber || pick('Missing', 'موجود نہیں')}
                            </span>{' '}
                            · {pick('Fitness:', 'فٹنس:')}{' '}
                            <span className="ltr-isolate">
                              {item.fitnessExpiry || pick('Missing', 'موجود نہیں')}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      <VerificationBadge status={item.kycStatus || 'Unverified'} compact />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Inspection Panel */}
        <Card padding="lg" className="lg:col-span-7">
          {!selectedItem ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              {pick(
                'Select a driver or vehicle from the queue to inspect KYC documents and approve or reject.',
                'KYC دستاویزات کی جانچ اور منظوری یا مسترد کرنے کے لیے قطار میں سے ڈرائیور یا گاڑی منتخب کریں۔'
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-bold text-[#B47B14] tabular-nums ltr-isolate">
                      {selectedItem.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0B192C]">
                      {selectedItem.kind === 'driver'
                        ? pick('Driver KYC', 'ڈرائیور KYC')
                        : pick('Vehicle KYC', 'گاڑی KYC')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedItem.carrierCompany}</span>
                  </div>
                  <h2
                    className={[
                      'mt-1 font-display text-xl font-bold text-[#0B192C]',
                      selectedItem.kind === 'vehicle' ? 'ltr-isolate inline-block' : '',
                    ].join(' ')}
                  >
                    {selectedItem.kind === 'driver'
                      ? selectedItem.name
                      : selectedItem.registration}
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {selectedItem.kind === 'driver' ? (
                      <>
                        {tCity(selectedItem.city, language)} · {pick('Phone:', 'فون:')}{' '}
                        <span className="ltr-isolate font-mono">{selectedItem.phone}</span> ·{' '}
                        {pick('Assigned:', 'تفویض شدہ:')}{' '}
                        <span className="ltr-isolate font-mono">{selectedItem.assignedVehicle}</span>
                      </>
                    ) : (
                      <>
                        {tTruckType(selectedItem.truckType, language)} ·{' '}
                        <span className="ltr-isolate">
                          {selectedItem.capacityTons} {pick('Tons', 'ٹن')}
                        </span>{' '}
                        · {pick('Hub:', 'حب:')} {tCity(selectedItem.homeHub, language)}
                      </>
                    )}
                  </p>
                </div>

                <VerificationBadge status={selectedItem.kycStatus || 'Unverified'} />
              </div>

              {selectedItem.kind === 'driver' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('CNIC Number', 'شناختی کارڈ نمبر')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {selectedItem.cnicNumber || pick('Not provided', 'درج نہیں')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('HTV License No.', 'HTV لائسنس نمبر')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {selectedItem.licenseNumber || pick('Not provided', 'درج نہیں')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('License Expiry', 'لائسنس کی میعاد')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0F766E] tabular-nums ltr-isolate inline-block">
                      {selectedItem.licenseExpiry || pick('Not provided', 'درج نہیں')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('Route Permit No.', 'روٹ پرمٹ نمبر')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {selectedItem.routePermitNumber || pick('Not provided', 'درج نہیں')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('Fitness Expiry', 'فٹنس سرٹیفکیٹ میعاد')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0F766E] tabular-nums ltr-isolate inline-block">
                      {selectedItem.fitnessExpiry || pick('Not provided', 'درج نہیں')}
                    </p>
                  </div>
                </div>
              )}

              {(selectedItem.kycSubmittedAt || selectedItem.kycReviewedAt) ? (
                <div className="text-xs text-[#475569] space-y-1 border-t border-b border-[#E2E8F0] py-3">
                  {selectedItem.kycSubmittedAt ? (
                    <p>
                      {pick('Submitted:', 'جمع کرایا گیا:')}{' '}
                      <span className="font-mono text-[#0B192C] ltr-isolate inline-block">
                        {selectedItem.kycSubmittedAt}
                      </span>
                    </p>
                  ) : null}
                  {selectedItem.kycReviewedAt ? (
                    <p>
                      {pick('Last Reviewed:', 'آخری جائزہ:')}{' '}
                      <span className="font-mono text-[#0B192C] ltr-isolate inline-block">
                        {selectedItem.kycReviewedAt}
                      </span>
                      {selectedItem.kycReviewedBy
                        ? ` ${pick('by', 'از')} ${selectedItem.kycReviewedBy}`
                        : ''}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Uploaded Document Previews */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedItem.kind === 'driver' ? (
                  <>
                    <DocumentPreviewBox
                      title={pick('Driver CNIC Document', 'ڈرائیور کا شناختی کارڈ')}
                      doc={selectedItem.cnicDoc}
                      altText={`CNIC document for ${selectedItem.name}`}
                    />
                    <DocumentPreviewBox
                      title={pick('HTV Driving License Document', 'HTV ڈرائیونگ لائسنس')}
                      doc={selectedItem.licenseDoc}
                      altText={`Driving license for ${selectedItem.name}`}
                    />
                  </>
                ) : (
                  <>
                    <DocumentPreviewBox
                      title={pick('Registration Book / Smart Card', 'رجسٹریشن بک / سمارٹ کارڈ')}
                      doc={selectedItem.registrationDoc}
                      altText={`Registration document for ${selectedItem.registration}`}
                    />
                    <DocumentPreviewBox
                      title={pick('Fitness & Route Permit Certificate', 'فٹنس اور روٹ پرمٹ سرٹیفکیٹ')}
                      doc={selectedItem.fitnessDoc}
                      altText={`Fitness certificate for ${selectedItem.registration}`}
                    />
                  </>
                )}
              </div>

              {/* AI Fleet KYC Audit & Official Lookup Links */}
              <div className="rounded-xl border border-[#E0A82E]/70 bg-[#FEF9EC]/60 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                      <Sparkles className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                      {selectedItem.kind === 'driver'
                        ? pick('AI Driver CNIC & HTV Audit', 'AI ڈرائیور شناختی کارڈ اور HTV آڈٹ')
                        : pick('AI Vehicle & Fitness Audit', 'AI گاڑی اور فٹنس آڈٹ')}
                    </p>
                    <p className="text-[11px] text-[#475569] mt-0.5">
                      {pick(
                        'Inspects uploaded docs for mismatches, expiry dates, tampering clues, and DB duplicates.',
                        'اپلوڈ دستاویزات میں عدم مطابقت، میعاد ختم ہونے، ردوبدل اور ڈپلیکیٹ ریکارڈ کی جانچ کرتا ہے۔'
                      )}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    leftIcon={Sparkles}
                    disabled={runningAi}
                    onClick={handleRunAiFleetCheck}
                  >
                    {runningAi
                      ? pick('Inspecting Docs...', 'دستاویزات کی جانچ جاری...')
                      : pick('Run AI KYC Check', 'AI KYC چیک چلائیں')}
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] pt-1 border-t border-[#E0A82E]/30">
                  <span className="font-semibold text-[#475569]">
                    {pick('Official Cross-Check:', 'سرکاری ریکارڈ سے تصدیق:')}
                  </span>
                  {selectedItem.kind === 'driver' ? (
                    <>
                      <a
                        href="https://dlims.punjab.gov.pk/verify"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                      >
                        <span>{pick('DLIMS Punjab Verify', 'DLIMS پنجاب تصدیق')}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <a
                        href="https://dls.gos.pk/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                      >
                        <span>{pick('Sindh Driving License', 'سندھ ڈرائیونگ لائسنس')}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </>
                  ) : (
                    <>
                      <a
                        href="https://mtmis.excise.punjab.gov.pk/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                      >
                        <span>{pick('Punjab Excise MTMIS', 'پنجاب ایکسائز MTMIS')}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <a
                        href="https://excise.gos.pk/vehicle/vehicle_search"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                      >
                        <span>{pick('Sindh Excise Lookup', 'سندھ ایکسائز تلاش')}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </>
                  )}
                </div>

                {aiError ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-start gap-2 text-xs text-[#B91C1C]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{aiError}</span>
                  </div>
                ) : null}

                {currentAiReport?.analysis ? (
                  <div className="rounded-xl border border-[#D8E0E8] bg-white p-3.5 space-y-3 text-xs animate-pd-enter">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={[
                            'px-2 py-0.5 rounded-md font-bold border',
                            currentAiReport.analysis.riskLevel === 'Low'
                              ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                              : currentAiReport.analysis.riskLevel === 'Medium'
                              ? 'bg-[#FEF9EC] text-[#B47B14] border-[#E0A82E]'
                              : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
                          ].join(' ')}
                        >
                          {pick('Risk:', 'خطرہ:')}{' '}
                          {tPriority(currentAiReport.analysis.riskLevel, language)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F4F6F8] border border-[#D8E0E8] font-semibold text-[#0B192C]">
                          {pick('Expiry:', 'میعاد:')} {currentAiReport.analysis.expiryStatus}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F4F6F8] border border-[#D8E0E8] font-semibold text-[#0B192C]">
                          {pick('Match:', 'مطابقت:')} {currentAiReport.analysis.formMatchStatus}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#0B192C] text-white font-semibold">
                          {pick('Suggested:', 'تجویز:')}{' '}
                          {currentAiReport.analysis.recommendedAdminAction}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setReviewNotes(
                            `AI KYC Audit (${currentAiReport.analysis.riskLevel} Risk · ${currentAiReport.analysis.formMatchStatus}): ${currentAiReport.analysis.reasoning}`
                          )
                        }
                        className="text-[11px] font-semibold text-[#B47B14] hover:text-[#0B192C] cursor-pointer"
                      >
                        {pick('Copy Summary to Notes', 'خلاصہ نوٹس میں کاپی کریں')}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
                      <div>
                        <span className="text-[#64748B]">{pick('Detected:', 'شناخت:')} </span>
                        <span className="font-semibold text-[#0B192C]">
                          {currentAiReport.analysis.documentTypeDetected}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B]">{pick('Read ID:', 'پڑھا گیا نمبر:')} </span>
                        <span className="font-mono font-bold text-[#0B192C] ltr-isolate inline-block">
                          {currentAiReport.analysis.extractedIdentifier}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B]">{pick('Read Expiry:', 'پڑھی گئی میعاد:')} </span>
                        <span className="font-mono font-bold text-[#0B192C] ltr-isolate inline-block">
                          {currentAiReport.analysis.extractedExpiryDate}
                        </span>
                      </div>
                    </div>

                    {currentAiReport.duplicateFlags?.length > 0 ? (
                      <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-2.5 space-y-1 text-[#B91C1C]">
                        <p className="font-bold">
                          {pick(
                            'Cross-Account Database Duplicates Found:',
                            'دیگر اکاؤنٹس میں مماثل ڈپلیکیٹ ریکارڈ ملے:'
                          )}
                        </p>
                        <ul className="list-disc ps-4 space-y-0.5">
                          {currentAiReport.duplicateFlags.map((dup, idx) => (
                            <li key={`${dup.field}-${idx}`}>
                              {dup.field} (<span className="ltr-isolate">{dup.matchedValue}</span>){' '}
                              {pick('matches', 'مماثل ہے')}{' '}
                              <span className="ltr-isolate">{dup.matchedRecordCode}</span> —{' '}
                              {dup.matchedOwnerLabel}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {currentAiReport.analysis.redFlags?.length > 0 ? (
                      <div className="space-y-1">
                        <p className="font-semibold text-[#B91C1C]">
                          {pick('Detected Red Flags:', 'نشان زدہ خدشات:')}
                        </p>
                        <ul className="list-disc ps-4 space-y-0.5 text-[#475569]">
                          {currentAiReport.analysis.redFlags.map((flag, idx) => (
                            <li key={idx}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <p className="text-[#334155] leading-relaxed">
                      {currentAiReport.analysis.reasoning}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Decision Controls */}
              <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                {actionError ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#B91C1C]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{actionError}</span>
                  </div>
                ) : null}

                {actionSuccess ? (
                  <div
                    role="status"
                    className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0F766E]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#0B192C]">{actionSuccess}</span>
                  </div>
                ) : null}

                <Textarea
                  id="admin-fleet-kyc-notes"
                  label={pick('Compliance Review Notes', 'کمپلائنس جائزہ نوٹس')}
                  rows={2}
                  placeholder={pick(
                    'Enter KYC review notes or rejection reason (required when rejecting)...',
                    'KYC جائزہ نوٹس یا مسترد کرنے کی وجہ درج کریں (مسترد کرتے وقت لازمی)...'
                  )}
                  value={reviewNotes}
                  onChange={(e) => {
                    setReviewNotes(e.target.value);
                    if (actionError) setActionError('');
                  }}
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    leftIcon={CheckCircle2}
                    disabled={submittingDecision}
                    onClick={() => handleDecision('Verified')}
                    className="bg-[#0F766E] border-[#0F766E] hover:bg-[#0D625B]"
                  >
                    {pick('Approve & Verify KYC', 'منظور اور KYC تصدیق کریں')}
                  </Button>

                  <Button
                    type="button"
                    variant="danger"
                    size="md"
                    leftIcon={XCircle}
                    disabled={submittingDecision}
                    onClick={() => handleDecision('Rejected')}
                  >
                    {pick('Reject KYC', 'KYC مسترد کریں')}
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    leftIcon={RotateCcw}
                    disabled={submittingDecision}
                    onClick={() => handleDecision('Pending')}
                  >
                    {pick('Mark Pending', 'زیر غور رکھیں')}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
