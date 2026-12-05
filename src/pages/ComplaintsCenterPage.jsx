import {useMemo, useRef, useState} from 'react';
import {Link, useOutletContext} from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Paperclip,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
  Input,
  Select,
  Textarea,
} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../data/complaintsData.js';

const OPEN_STATUSES = new Set([
  'Submitted',
  'Under Review',
  'In Progress',
  'Waiting for User',
]);

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.pdf', '.txt', '.doc', '.docx'];
const MAX_ATTACHMENT_BYTES = 1536 * 1024; // 1.5 MB max upload size

const INITIAL_FORM = {
  category: '',
  subject: '',
  description: '',
  relatedShipmentId: '',
  priority: 'Medium',
};

function isAllowedFile(file) {
  const nameLower = String(file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => nameLower.endsWith(ext));
  const hasValidMime =
    file.type.startsWith('image/') ||
    file.type === 'application/pdf' ||
    file.type === 'text/plain' ||
    file.type === 'application/msword' ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return hasValidExt || hasValidMime;
}

export function ComplaintsCenterPage({accountType = 'shipper'}) {
  const {user} = useAuth();
  const outlet = useOutletContext() || {};
  const {
    complaints = [],
    addComplaint,
    loads = [],
    activeBookings = [],
    completedDeliveries = [],
  } = outlet;

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [attachment, setAttachment] = useState(null);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef(null);

  const basePath =
    accountType === 'carrier' ? '/dashboard/carrier' : '/dashboard/shipper';

  const suggestedShipmentIds = useMemo(() => {
    const ids = new Set();
    loads.forEach((item) => {
      if (item?.id) ids.add(item.id);
    });
    activeBookings.forEach((item) => {
      if (item?.id) ids.add(item.id);
      if (item?.loadId) ids.add(item.loadId);
    });
    completedDeliveries.forEach((item) => {
      if (item?.loadId) ids.add(item.loadId);
    });
    return Array.from(ids).slice(0, 5);
  }, [loads, activeBookings, completedDeliveries]);

  const totalCount = complaints.length;
  const openCount = complaints.filter((c) => OPEN_STATUSES.has(c.status)).length;
  const inProgressCount = complaints.filter(
    (c) => c.status === 'In Progress' || c.status === 'Under Review'
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;

  const summaryItems = [
    {label: 'Total Complaints', value: totalCount, detail: 'Recorded for this account'},
    {label: 'Open Complaints', value: openCount, detail: 'Submitted, review, or awaiting reply'},
    {label: 'In Progress', value: inProgressCount, detail: 'Under active review'},
    {label: 'Resolved', value: resolvedCount, detail: 'Resolved & closed tickets'},
  ];

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.relatedShipmentId && item.relatedShipmentId.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [complaints, statusFilter, searchQuery]);

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) {
      setErrors((prev) => ({...prev, [field]: ''}));
    }
    if (bannerError) setBannerError('');
  }

  function clearAttachment() {
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (errors.attachment) {
      setErrors((prev) => ({...prev, attachment: ''}));
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!isAllowedFile(file)) {
      setErrors((prev) => ({
        ...prev,
        attachment:
          'Unsupported file format. Upload PNG, JPG, WebP, PDF, TXT, or Word documents.',
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setErrors((prev) => ({
        ...prev,
        attachment:
          'File is larger than 1.5 MB. Please select a smaller screenshot or document.',
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      setAttachment({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: file.type || 'application/octet-stream',
        dataUrl,
      });
      setErrors((prev) => ({...prev, attachment: ''}));
    };
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        attachment: 'Could not read the selected file. Please try another file.',
      }));
    };
    reader.readAsDataURL(file);
  }

  function validateForm() {
    const nextErrors = {};
    if (!form.category) {
      nextErrors.category = 'Please choose a complaint category.';
    }

    const cleanSubject = form.subject.trim();
    if (!cleanSubject) {
      nextErrors.subject = 'Please enter a short summary subject.';
    } else if (cleanSubject.length < 5) {
      nextErrors.subject = 'Subject must be at least 5 characters long.';
    } else if (cleanSubject.length > 120) {
      nextErrors.subject = 'Subject cannot exceed 120 characters.';
    }

    const cleanDescription = form.description.trim();
    if (!cleanDescription) {
      nextErrors.description = 'Please describe the issue in detail.';
    } else if (cleanDescription.length < 15) {
      nextErrors.description =
        'Detailed description must be at least 15 characters so support can review it.';
    }

    if (!COMPLAINT_PRIORITIES.includes(form.priority)) {
      nextErrors.priority = 'Select a valid priority level.';
    }

    const cleanShipment = form.relatedShipmentId.trim();
    if (cleanShipment && !/^[A-Za-z0-9-]+$/.test(cleanShipment)) {
      nextErrors.relatedShipmentId =
        'Shipment ID may only include letters, numbers, and hyphens (e.g., LD-9405).';
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateForm();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setBannerError('Please fix the highlighted fields before submitting your complaint.');
      return;
    }

    if (!addComplaint) return;

    setSubmitting(true);
    setBannerError('');
    try {
      const created = await addComplaint({
        category: form.category,
        subject: form.subject.trim(),
        description: form.description.trim(),
        relatedShipmentId: form.relatedShipmentId.trim().toUpperCase(),
        priority: form.priority,
        attachment,
      });

      setCreatedComplaint(created);
      setForm(INITIAL_FORM);
      clearAttachment();
      setErrors({});
      setBannerError('');
      setShowForm(false);
      setStatusFilter('All');
    } catch (err) {
      setBannerError(err.message || 'Unable to submit complaint right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Prominent CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B192C]">
            Complaints &amp; Support Center
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Log shipment disputes, billing inquiries, or platform issues for{' '}
            {user?.companyName || user?.name || 'your account'}.
          </p>
        </div>

        <Button
          type="button"
          variant={showForm ? 'secondary' : 'accent'}
          size="md"
          leftIcon={showForm ? X : Plus}
          onClick={() => {
            setShowForm((prev) => !prev);
            setBannerError('');
            setErrors({});
          }}
        >
          {showForm ? 'Close Complaint Form' : 'Submit New Complaint'}
        </Button>
      </div>

      {/* Support Desk Guidance Banner */}
      <div
        role="note"
        className="rounded-xl bg-white border border-[#D8E0E8] px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#475569]"
      >
        <AlertCircle className="h-4 w-4 text-[#B47B14] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-bold text-[#0B192C]">Support Desk:</span> Complaints, uploaded
          attachments, and follow-up replies are recorded directly under your {accountType} account
          for corridor review and resolution tracking.
        </p>
      </div>

      {/* Compact 4-Column Operational Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D8E0E8] rounded-xl bg-white shadow-[0_1px_2px_rgba(11,25,44,0.03)] overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#D8E0E8]">
        {summaryItems.map((item) => (
          <div key={item.label} className="px-5 py-4 transition-colors hover:bg-[#FAFBFD]">
            <p className="text-xs font-semibold text-[#64748B]">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0B192C] tabular-nums">
              {item.value}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Submission Success Banner */}
      {createdComplaint ? (
        <div
          role="status"
          className="rounded-xl bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pd-enter"
        >
          <div className="flex items-start gap-3 text-sm text-[#0F766E]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#0B192C]">
                Complaint {createdComplaint.id} Submitted
              </p>
              <p className="mt-0.5 text-xs text-[#475569]">
                {createdComplaint.category} · {createdComplaint.subject}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link to={`${basePath}/complaints/${createdComplaint.id}`}>
              <Button type="button" variant="accent" size="sm" rightIcon={ArrowRight}>
                View Complaint Details
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => setCreatedComplaint(null)}
              aria-label="Dismiss confirmation"
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#64748B] hover:bg-white hover:text-[#0B192C] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* New Complaint Form */}
      {showForm ? (
        <Card padding="lg" surface="white" className="animate-pd-enter border-[#94A3B8]">
          <div className="pb-4 mb-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                Submit a New Complaint
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Provide complete details so the issue can be tracked cleanly in your history.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#B47B14] self-start sm:self-auto">
              Account: {accountType === 'carrier' ? 'Carrier' : 'Shipper'}
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {bannerError ? (
              <div
                role="alert"
                className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C] animate-pd-enter"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{bannerError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Select
                id="complaint-category"
                label="Complaint Category"
                required
                options={COMPLAINT_CATEGORIES}
                placeholder="Select issue category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                error={errors.category}
              />

              <div>
                <p className="text-[13px] font-semibold text-[#1E293B] mb-1.5">
                  Priority <span className="text-[#B45309]">*</span>
                </p>
                <div
                  role="radiogroup"
                  aria-label="Complaint priority"
                  className="grid grid-cols-3 gap-2"
                >
                  {COMPLAINT_PRIORITIES.map((level) => {
                    const selected = form.priority === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateField('priority', level)}
                        className={[
                          'min-h-[40px] rounded-lg border text-xs font-bold transition-all duration-150 cursor-pointer active:scale-[0.98]',
                          selected
                            ? 'bg-[#0B192C] border-[#0B192C] text-[#E0A82E] shadow-[0_1px_2px_rgba(11,25,44,0.12)]'
                            : 'bg-white border-[#CBD5E1] text-[#475569] hover:text-[#0B192C] hover:border-[#94A3B8]',
                        ].join(' ')}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
                {errors.priority ? (
                  <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">{errors.priority}</p>
                ) : null}
              </div>

              <Input
                id="complaint-subject"
                label="Subject"
                required
                placeholder="e.g., Delayed unloading gate approval at Karachi terminal"
                value={form.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                error={errors.subject}
              />

              <div>
                <Input
                  id="complaint-shipment-id"
                  label="Related Shipment ID (Optional)"
                  placeholder="e.g., LD-9405 or BK-3301"
                  value={form.relatedShipmentId}
                  onChange={(e) => updateField('relatedShipmentId', e.target.value)}
                  error={errors.relatedShipmentId}
                />
                {suggestedShipmentIds.length > 0 ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#64748B]">Quick fill:</span>
                    {suggestedShipmentIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateField('relatedShipmentId', id)}
                        className="px-2 py-0.5 rounded-md border border-[#D8E0E8] bg-[#F4F6F8] hover:border-[#0B192C] text-[11px] font-mono text-[#475569] hover:text-[#0B192C] transition-colors cursor-pointer"
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="md:col-span-2">
                <Textarea
                  id="complaint-description"
                  label="Detailed Description"
                  required
                  rows={4}
                  placeholder="Include dates, cities, shipment references, or exact steps so the issue is clearly documented..."
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  error={errors.description}
                />
              </div>

              {/* Optional Attachment Upload */}
              <div className="md:col-span-2">
                <p className="text-[13px] font-semibold text-[#1E293B] mb-1.5">
                  Attachment (Optional Screenshots or Documents)
                </p>

                {!attachment ? (
                  <label
                    htmlFor="complaint-attachment"
                    className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6F8] hover:bg-[#EEF2F6] hover:border-[#0B192C] p-4 cursor-pointer transition-all duration-200"
                  >
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                        <Paperclip className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0B192C]">
                          Attach screenshot, bilty copy, or document
                        </p>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          PNG, JPG, WebP, PDF, TXT, DOC/DOCX · Max 1.5 MB
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center justify-center min-h-[36px] px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0B192C] whitespace-nowrap shrink-0">
                      Choose File
                    </span>
                    <input
                      ref={fileInputRef}
                      id="complaint-attachment"
                      type="file"
                      accept={ALLOWED_EXTENSIONS.join(',')}
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pd-enter">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {typeof attachment.dataUrl === 'string' &&
                      /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(
                        attachment.dataUrl
                      ) ? (
                        <img
                          src={attachment.dataUrl}
                          alt={`Preview of ${attachment.name}`}
                          className="h-14 w-18 rounded-lg object-cover border border-[#D8E0E8] shrink-0"
                        />
                      ) : (
                        <span className="h-12 w-12 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B192C] truncate">
                          {attachment.name}
                        </p>
                        <p className="font-mono text-xs text-[#64748B] tabular-nums mt-0.5">
                          {attachment.sizeKb} KB · Attached
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={Trash2}
                      onClick={clearAttachment}
                    >
                      Remove
                    </Button>
                  </div>
                )}

                {errors.attachment ? (
                  <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                    {errors.attachment}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                disabled={submitting}
                onClick={() => {
                  setForm(INITIAL_FORM);
                  clearAttachment();
                  setErrors({});
                  setBannerError('');
                }}
              >
                Reset
              </Button>
              <Button type="submit" variant="accent" size="md" rightIcon={ArrowRight} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* My Complaints List */}
      <Card padding="none" surface="white" className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                My Complaints
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Showing tickets submitted under your {accountType} account
              </p>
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
                placeholder="Search ID, subject, shipment..."
                aria-label="Search complaints"
                className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-[#F4F6F8] pl-8 pr-3 text-sm text-[#0F1E33] placeholder:text-[#64748B] transition-all duration-150 focus:bg-white focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 focus:outline-none"
              />
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div
            role="group"
            aria-label="Filter complaints by status"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F6F8] border border-[#D8E0E8] rounded-lg self-start"
          >
            {['All', ...COMPLAINT_STATUSES].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={[
                  'min-h-[32px] px-2.5 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                  statusFilter === tab
                    ? 'bg-[#0B192C] text-[#E0A82E] shadow-[0_1px_2px_rgba(11,25,44,0.12)]'
                    : 'text-[#475569] hover:text-[#0B192C] hover:bg-white',
                ].join(' ')}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredComplaints.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display text-base font-bold text-[#0B192C]">
              No matching complaints found
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              Try another status filter or submit a new support complaint.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
              >
                Reset Filters
              </Button>
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={() => setShowForm(true)}
              >
                Submit New Complaint
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D8E0E8] bg-[#F4F6F8] text-xs font-bold text-[#0B192C]">
                    <th className="py-2.5 px-4 whitespace-nowrap">Complaint ID</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Subject</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Submission Date</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {filteredComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="hover:bg-[#F4F6F8]/70 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs font-bold text-[#0B192C] whitespace-nowrap tabular-nums">
                        {complaint.id}
                      </td>
                      <td className="py-2.5 px-4 max-w-[300px]">
                        <Link
                          to={`${basePath}/complaints/${complaint.id}`}
                          className="font-semibold text-[#0F1E33] hover:text-[#B47B14] transition-colors line-clamp-1"
                        >
                          {complaint.subject}
                        </Link>
                        {complaint.relatedShipmentId ? (
                          <span className="mt-0.5 inline-block font-mono text-[11px] text-[#64748B]">
                            Shipment: {complaint.relatedShipmentId}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                        {complaint.category}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#475569] whitespace-nowrap tabular-nums">
                        {complaint.submittedAt}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <ComplaintPriorityBadge priority={complaint.priority} />
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <ComplaintStatusBadge status={complaint.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`${basePath}/complaints/${complaint.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C] hover:text-[#B47B14]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View Details</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {filteredComplaints.map((complaint) => (
                <div key={complaint.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0B192C]">
                      {complaint.id}
                    </span>
                    <ComplaintStatusBadge status={complaint.status} />
                  </div>

                  <div>
                    <Link
                      to={`${basePath}/complaints/${complaint.id}`}
                      className="text-sm font-bold text-[#0B192C] hover:text-[#B47B14]"
                    >
                      {complaint.subject}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#475569]">{complaint.category}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <ComplaintPriorityBadge priority={complaint.priority} />
                      {complaint.relatedShipmentId ? (
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {complaint.relatedShipmentId}
                        </span>
                      ) : null}
                    </div>
                    <Link
                      to={`${basePath}/complaints/${complaint.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0B192C]"
                    >
                      <span>View Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <p className="font-mono text-[11px] text-[#64748B]">
                    Submitted: {complaint.submittedAt}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
