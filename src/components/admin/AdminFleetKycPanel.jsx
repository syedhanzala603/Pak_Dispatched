import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  RotateCcw,
  Search,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { Button, Card, Textarea, VerificationBadge } from '../ui/index.js';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected', 'Unverified'];

function isSafeImageDoc(doc) {
  return (
    doc &&
    typeof doc.mimeType === 'string' &&
    doc.mimeType.startsWith('image/') &&
    typeof doc.dataUrl === 'string' &&
    doc.dataUrl.startsWith('data:image/')
  );
}

function isSafePdfDoc(doc) {
  return (
    doc &&
    doc.mimeType === 'application/pdf' &&
    typeof doc.dataUrl === 'string' &&
    doc.dataUrl.startsWith('data:application/pdf')
  );
}

function DocumentPreviewBox({ title, doc, altText }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-[#0B192C]">{title}</p>
      {doc ? (
        <div className="rounded-[4px] border border-[#D8E0E8] bg-[#F4F6F8] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B192C] truncate">
              <FileText className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
              <span className="truncate">{doc.name}</span>
              <span className="font-mono text-[#64748B] shrink-0 tabular-nums">
                ({doc.sizeKb} KB)
              </span>
            </span>
            {doc.dataUrl ? (
              <a
                href={doc.dataUrl}
                download={doc.name}
                className="inline-flex items-center gap-1 font-semibold text-[#B47B14] hover:text-[#0B192C] shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download</span>
              </a>
            ) : null}
          </div>

          {isSafeImageDoc(doc) ? (
            <img
              src={doc.dataUrl}
              alt={altText}
              className="max-h-52 w-auto rounded-[4px] border border-[#D8E0E8] bg-white object-contain"
            />
          ) : isSafePdfDoc(doc) ? (
            <iframe
              src={doc.dataUrl}
              title={altText}
              className="w-full h-52 rounded-[4px] border border-[#D8E0E8] bg-white"
            />
          ) : (
            <p className="text-xs text-[#64748B]">
              Document metadata recorded ({doc.mimeType}).
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-[4px] border border-[#D8E0E8] bg-[#F4F6F8] px-3.5 py-3 text-xs text-[#64748B]">
          No file uploaded yet.
        </div>
      )}
    </div>
  );
}

export function AdminFleetKycPanel({ fleetKyc, loading, onItemUpdated }) {
  const [entityType, setEntityType] = useState('drivers');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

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
    }
  }, [selectedItem?.kind, selectedItem?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDecision(nextStatus) {
    if (!selectedItem) return;
    setActionError('');
    setActionSuccess('');

    const trimmedNotes = reviewNotes.trim();
    if (nextStatus === 'Rejected' && trimmedNotes.length < 5) {
      setActionError(
        'Please enter a short rejection reason (at least 5 characters) before rejecting.'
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
      setActionSuccess(`${label} KYC updated to ${updated.kycStatus}.`);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update KYC decision.'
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
            <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-[4px] border border-[#D8E0E8]">
              <button
                type="button"
                onClick={() => {
                  setEntityType('drivers');
                  setActionSuccess('');
                  setActionError('');
                }}
                className={[
                  'px-3 py-1 rounded-[3px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  entityType === 'drivers'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1]'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                Drivers ({driversList.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntityType('vehicles');
                  setActionSuccess('');
                  setActionError('');
                }}
                className={[
                  'px-3 py-1 rounded-[3px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  entityType === 'vehicles'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1]'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                Vehicles ({vehiclesList.length})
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
                      'px-3 py-1.5 rounded-[4px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border',
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-[#F4F6F8] text-[#475569] border-[#D8E0E8] hover:text-[#0B192C]',
                    ].join(' ')}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                entityType === 'drivers'
                  ? 'Search driver, CNIC, license...'
                  : 'Search plate, permit, carrier...'
              }
              aria-label="Search fleet KYC records"
              className="h-9 w-full sm:w-64 rounded-[4px] border border-[#CBD5E1] bg-white pl-8 pr-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] focus:border-[#0B192C] focus:outline-none"
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue */}
        <Card padding="none" className="lg:col-span-5 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[#0B192C]">
              {entityType === 'drivers' ? 'Driver KYC Queue' : 'Vehicle KYC Queue'} ({filteredItems.length})
            </span>
            <span className="text-[11px] text-[#64748B]">Select to inspect docs</span>
          </div>

          {loading && !fleetKyc ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              Loading fleet KYC documents from Cloud SQL...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B192C]">
                No {entityType} KYC submissions found
              </p>
              <p className="text-xs text-[#64748B]">
                When carrier companies add drivers or trucks with mandatory documents, they appear here for review.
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
                      'w-full text-left px-4 py-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3',
                      isSelected
                        ? 'bg-[#FEF9EC]/60 ring-1 ring-inset ring-[#E0A82E]'
                        : 'bg-white hover:bg-[#F8FAFC]',
                    ].join(' ')}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-mono font-semibold text-[#B47B14] tabular-nums">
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

                      <p className="font-display text-sm font-bold text-[#0B192C] truncate">
                        {item.kind === 'driver' ? item.name : item.registration}
                      </p>

                      <p className="text-xs text-[#475569] font-mono tabular-nums truncate">
                        {item.kind === 'driver'
                          ? `CNIC: ${item.cnicNumber || 'Missing'} · Lic: ${item.licenseNumber || 'Missing'}`
                          : `Permit: ${item.routePermitNumber || 'Missing'} · Fitness: ${item.fitnessExpiry || 'Missing'}`}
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
              Select a driver or vehicle from the queue to inspect KYC documents and approve or reject.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-bold text-[#B47B14] tabular-nums">
                      {selectedItem.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0B192C] capitalize">
                      {selectedItem.kind} KYC
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedItem.carrierCompany}</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#0B192C]">
                    {selectedItem.kind === 'driver'
                      ? selectedItem.name
                      : selectedItem.registration}
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {selectedItem.kind === 'driver'
                      ? `${selectedItem.city} · Phone: ${selectedItem.phone} · Assigned: ${selectedItem.assignedVehicle}`
                      : `${selectedItem.truckType} · ${selectedItem.capacityTons} Tons · Hub: ${selectedItem.homeHub}`}
                  </p>
                </div>

                <VerificationBadge status={selectedItem.kycStatus || 'Unverified'} />
              </div>

              {selectedItem.kind === 'driver' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[4px] border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">CNIC Number</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {selectedItem.cnicNumber || 'Not provided'}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">HTV License No.</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {selectedItem.licenseNumber || 'Not provided'}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">License Expiry</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0F766E] tabular-nums">
                      {selectedItem.licenseExpiry || 'Not provided'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[4px] border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">Route Permit No.</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums">
                      {selectedItem.routePermitNumber || 'Not provided'}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[#D8E0E8] p-3">
                    <p className="text-[11px] font-semibold text-[#64748B]">Fitness Expiry</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0F766E] tabular-nums">
                      {selectedItem.fitnessExpiry || 'Not provided'}
                    </p>
                  </div>
                </div>
              )}

              {(selectedItem.kycSubmittedAt || selectedItem.kycReviewedAt) ? (
                <div className="text-xs text-[#475569] space-y-1 border-t border-b border-[#E2E8F0] py-3">
                  {selectedItem.kycSubmittedAt ? (
                    <p>
                      Submitted:{' '}
                      <span className="font-mono text-[#0B192C]">
                        {selectedItem.kycSubmittedAt}
                      </span>
                    </p>
                  ) : null}
                  {selectedItem.kycReviewedAt ? (
                    <p>
                      Last Reviewed:{' '}
                      <span className="font-mono text-[#0B192C]">
                        {selectedItem.kycReviewedAt}
                      </span>
                      {selectedItem.kycReviewedBy ? ` by ${selectedItem.kycReviewedBy}` : ''}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Uploaded Document Previews */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedItem.kind === 'driver' ? (
                  <>
                    <DocumentPreviewBox
                      title="Driver CNIC Document"
                      doc={selectedItem.cnicDoc}
                      altText={`CNIC document for ${selectedItem.name}`}
                    />
                    <DocumentPreviewBox
                      title="HTV Driving License Document"
                      doc={selectedItem.licenseDoc}
                      altText={`Driving license for ${selectedItem.name}`}
                    />
                  </>
                ) : (
                  <>
                    <DocumentPreviewBox
                      title="Registration Book / Smart Card"
                      doc={selectedItem.registrationDoc}
                      altText={`Registration document for ${selectedItem.registration}`}
                    />
                    <DocumentPreviewBox
                      title="Fitness & Route Permit Certificate"
                      doc={selectedItem.fitnessDoc}
                      altText={`Fitness certificate for ${selectedItem.registration}`}
                    />
                  </>
                )}
              </div>

              {/* Decision Controls */}
              <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                {actionError ? (
                  <div
                    role="alert"
                    className="rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#B91C1C]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{actionError}</span>
                  </div>
                ) : null}

                {actionSuccess ? (
                  <div
                    role="status"
                    className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0F766E]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#0B192C]">{actionSuccess}</span>
                  </div>
                ) : null}

                <Textarea
                  id="admin-fleet-kyc-notes"
                  label="Compliance Review Notes"
                  rows={2}
                  placeholder="Enter KYC review notes or rejection reason (required when rejecting)..."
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
                    Approve &amp; Verify KYC
                  </Button>

                  <Button
                    type="button"
                    variant="danger"
                    size="md"
                    leftIcon={XCircle}
                    disabled={submittingDecision}
                    onClick={() => handleDecision('Rejected')}
                  >
                    Reject KYC
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    leftIcon={RotateCcw}
                    disabled={submittingDecision}
                    onClick={() => handleDecision('Pending')}
                  >
                    Mark Pending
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
