import {useState} from 'react';
import {Link, useOutletContext, useParams} from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  Button,
  Card,
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
  Textarea,
} from '../components/ui/index.js';
import {useAuth} from '../context/AuthContext.jsx';

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_PDF_DATA_URL_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/;
const SAFE_DOWNLOAD_DATA_URL_RE =
  /^data:(image\/(png|jpeg|jpg|webp)|application\/pdf|text\/plain|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document);base64,[A-Za-z0-9+/=]+$/;

export function ComplaintDetailsPage({accountType = 'shipper'}) {
  const {complaintId} = useParams();
  const {user} = useAuth();
  const outlet = useOutletContext() || {};
  const {complaints = [], replyToComplaint, updateComplaintStatus} = outlet;

  const [replyMessage, setReplyMessage] = useState('');
  const [replyError, setReplyError] = useState('');
  const [replyFeedback, setReplyFeedback] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const basePath =
    accountType === 'carrier' ? '/dashboard/carrier' : '/dashboard/shipper';
  const backPath = `${basePath}/complaints`;

  const complaint = complaints.find((item) => item.id === complaintId);

  if (!complaint) {
    return (
      <div className="space-y-6">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Complaints &amp; Support</span>
        </Link>

        <Card padding="lg" surface="white" className="text-center py-12">
          <div className="mx-auto h-11 w-11 rounded-xl bg-[#F4F6F8] border border-[#D8E0E8] text-[#B47B14] flex items-center justify-center mb-3.5">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-lg font-bold text-[#0B192C]">
            Complaint Not Found
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] max-w-md mx-auto">
            Ticket <span className="font-mono font-bold text-[#0B192C]">{complaintId}</span> was
            not found under your current {accountType} account.
          </p>
          <div className="mt-5">
            <Link to={backPath}>
              <Button type="button" variant="accent" size="sm">
                Return to My Complaints
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const isClosedOrResolved =
    complaint.status === 'Resolved' || complaint.status === 'Closed';
  const attachment = complaint.attachment;
  const safeDataUrl =
    typeof attachment?.dataUrl === 'string' &&
    SAFE_DOWNLOAD_DATA_URL_RE.test(attachment.dataUrl)
      ? attachment.dataUrl
      : '';
  const isImageAttachment =
    Boolean(safeDataUrl) &&
    SAFE_IMAGE_DATA_URL_RE.test(safeDataUrl) &&
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
      String(attachment?.mimeType || '').toLowerCase()
    );
  const isPdfAttachment =
    Boolean(safeDataUrl) &&
    SAFE_PDF_DATA_URL_RE.test(safeDataUrl) &&
    String(attachment?.mimeType || '').toLowerCase() === 'application/pdf';

  async function handleSendReply(event) {
    event.preventDefault();
    const cleaned = replyMessage.trim();
    if (!cleaned) {
      setReplyError('Please enter additional information or a message before sending.');
      return;
    }
    if (cleaned.length < 5) {
      setReplyError('Reply must be at least 5 characters.');
      return;
    }

    if (!replyToComplaint) return;

    setSubmittingReply(true);
    setReplyError('');
    setReplyFeedback('');
    try {
      await replyToComplaint(complaint.id, cleaned);
      setReplyMessage('');
      setReplyFeedback('Your reply has been saved to this support ticket.');
    } catch (err) {
      setReplyError(err.message || 'Unable to post reply right now.');
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleStatusChange(nextStatus, note) {
    if (!updateComplaintStatus) return;
    setUpdatingStatus(true);
    setReplyError('');
    setReplyFeedback('');
    try {
      await updateComplaintStatus(complaint.id, nextStatus, note);
      setReplyFeedback(`Complaint status updated to "${nextStatus}".`);
    } catch (err) {
      setReplyError(err.message || 'Unable to update ticket status right now.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation & Quick Status Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to={backPath}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors self-start"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Complaints &amp; Support</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isClosedOrResolved ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={CheckCircle2}
                disabled={updatingStatus}
                onClick={() =>
                  handleStatusChange(
                    'Resolved',
                    'Marked resolved by account holder.'
                  )
                }
              >
                Mark as Resolved
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={updatingStatus}
                onClick={() =>
                  handleStatusChange(
                    'Closed',
                    'Ticket closed by account holder.'
                  )
                }
              >
                Close Ticket
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={RotateCcw}
              disabled={updatingStatus}
              onClick={() =>
                handleStatusChange(
                  'Under Review',
                  'Ticket reopened by account holder for additional follow-up.'
                )
              }
            >
              Reopen Complaint
            </Button>
          )}
        </div>
      </div>

      {/* Main Ticket Summary Card */}
      <Card padding="lg" surface="white">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#0B192C]">
                {complaint.id}
              </span>
              <ComplaintStatusBadge status={complaint.status} />
              <ComplaintPriorityBadge priority={complaint.priority} />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0B192C] leading-snug">
              {complaint.subject}
            </h1>
            <p className="text-xs font-medium text-[#475569]">{complaint.category}</p>
          </div>

          <div className="text-left lg:text-right shrink-0 space-y-1">
            <p className="text-xs font-semibold text-[#64748B]">
              Submitted On
            </p>
            <p className="font-mono text-xs font-semibold text-[#0B192C] flex items-center lg:justify-end gap-1.5 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
              <span>{complaint.submittedAt}</span>
            </p>
          </div>
        </div>

        {/* Metadata Grid */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-b border-[#E2E8F0] text-sm">
          <div>
            <dt className="text-xs text-[#64748B]">Submitted By</dt>
            <dd className="mt-1 font-semibold text-[#0B192C] truncate">
              {complaint.submittedBy || user?.name}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#64748B]">
              Organization ({accountType === 'carrier' ? 'Carrier' : 'Shipper'})
            </dt>
            <dd className="mt-1 font-semibold text-[#0B192C] truncate">
              {complaint.organizationName || user?.companyName}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-[#64748B]">Related Shipment ID</dt>
            <dd className="mt-1">
              {complaint.relatedShipmentId ? (
                <Link
                  to={`${basePath}/shipments/${complaint.relatedShipmentId}`}
                  className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#0B192C] hover:text-[#B47B14]"
                >
                  <span>{complaint.relatedShipmentId}</span>
                  <span className="text-xs font-sans font-medium underline">
                    View Shipment
                  </span>
                </Link>
              ) : (
                <span className="text-sm text-[#64748B]">Not specified</span>
              )}
            </dd>
          </div>
        </dl>

        {/* Detailed Description */}
        <div className="pt-4">
          <h2 className="font-display text-xs font-semibold text-[#64748B] mb-2">
            Detailed Description
          </h2>
          <p className="text-sm text-[#0F1E33] leading-relaxed whitespace-pre-line">
            {complaint.description}
          </p>
        </div>
      </Card>

      {/* Split Layout: Attachment + Conversation | Status Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* Uploaded Attachment Preview */}
          <Card padding="lg" surface="white">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-[#B47B14]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0B192C]">
                  Uploaded Attachment
                </h2>
              </div>

              {safeDataUrl ? (
                <a
                  href={safeDataUrl}
                  download={attachment.name}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C] hover:text-[#B47B14]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download File</span>
                </a>
              ) : null}
            </div>

            {!attachment ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6F8] p-5 text-center text-xs text-[#64748B]">
                No screenshot or supporting document was attached to this complaint.
              </div>
            ) : isImageAttachment ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={safeDataUrl}
                    alt={`Attachment ${attachment.name}`}
                    className="max-h-80 w-auto rounded-lg object-contain"
                  />
                </div>
                <p className="font-mono text-xs text-[#475569]">
                  {attachment.name} · {attachment.sizeKb} KB
                </p>
              </div>
            ) : isPdfAttachment ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] overflow-hidden">
                  <iframe
                    src={safeDataUrl}
                    sandbox=""
                    title={`PDF preview ${attachment.name}`}
                    className="w-full h-72 bg-white"
                  />
                </div>
                <p className="font-mono text-xs text-[#475569]">
                  {attachment.name} · {attachment.sizeKb} KB · PDF Document
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-10 w-10 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B192C] truncate">
                      {attachment.name}
                    </p>
                    <p className="font-mono text-xs text-[#64748B]">
                      {attachment.sizeKb} KB · Document attached
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-[#64748B] shrink-0">
                  Inline preview unavailable
                </span>
              </div>
            )}
          </Card>

          {/* Support Team Responses & Reply Thread */}
          <Card padding="lg" surface="white">
            <div className="pb-4 mb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#B47B14]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0B192C]">
                  Support Responses &amp; Follow-Up
                </h2>
              </div>
              <span className="text-[11px] text-[#64748B]">
                Dispatch Support Thread
              </span>
            </div>

            <div className="space-y-3.5">
              {(complaint.replies || []).length === 0 ? (
                <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-4 text-xs text-[#475569]">
                  No support responses logged yet. Add additional details below.
                </div>
              ) : (
                (complaint.replies || []).map((reply) => {
                  const isSupport = reply.senderType === 'support';
                  return (
                    <div
                      key={reply.id}
                      className={[
                        'rounded-xl border p-4 transition-colors',
                        isSupport
                          ? 'bg-[#F4F6F8] border-[#CBD5E1]'
                          : 'bg-white border-[#D8E0E8]',
                      ].join(' ')}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0B192C]">
                            {reply.senderName}
                          </span>
                          <span
                            className={[
                              'text-[11px] font-semibold',
                              isSupport ? 'text-[#B47B14]' : 'text-[#64748B]',
                            ].join(' ')}
                          >
                            · {isSupport ? 'Support Desk' : 'Account Holder'}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                          {reply.time}
                        </span>
                      </div>
                      <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                        {reply.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {replyFeedback ? (
              <div
                role="status"
                className="mt-4 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0F766E] animate-pd-enter"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{replyFeedback}</span>
              </div>
            ) : null}

            {/* Reply Form */}
            <form onSubmit={handleSendReply} noValidate className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-4">
              {replyError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#B91C1C] animate-pd-enter"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{replyError}</span>
                </div>
              ) : null}

              <Textarea
                id="complaint-reply-input"
                label="Add Additional Information / Reply"
                rows={3}
                placeholder="Share bilty numbers, updated driver notes, or follow-up details..."
                value={replyMessage}
                onChange={(e) => {
                  setReplyMessage(e.target.value);
                  if (replyError) setReplyError('');
                  if (replyFeedback) setReplyFeedback('');
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#64748B]">
                  Replies are saved directly to your support ticket record.
                </p>
                <Button type="submit" variant="accent" size="sm" rightIcon={Send} disabled={submittingReply}>
                  {submittingReply ? 'Sending...' : 'Send Reply'}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Status Timeline */}
        <Card padding="lg" surface="white" className="xl:col-span-4">
          <div className="pb-4 mb-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                Complaint Status Timeline
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Audit log of ticket milestones
              </p>
            </div>
            <Clock className="h-4 w-4 text-[#B47B14] shrink-0" aria-hidden="true" />
          </div>

          <ol className="relative space-y-5 pl-6 before:absolute before:left-[8px] before:top-2 before:bottom-2 before:w-px before:bg-[#D8E0E8]">
            {(complaint.timeline || []).map((entry, idx) => {
              const isLatest = idx === (complaint.timeline || []).length - 1;
              return (
                <li key={`${entry.status}-${entry.time}-${idx}`} className="relative">
                  <span
                    className={[
                      'absolute -left-6 top-1 h-4 w-4 rounded-full border-2 flex items-center justify-center',
                      isLatest
                        ? 'bg-[#E0A82E] border-white'
                        : 'bg-[#F4F6F8] border-[#CBD5E1]',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <ComplaintStatusBadge status={entry.status} />
                    <p className="text-xs text-[#0F1E33] leading-relaxed pt-0.5">
                      {entry.note}
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B]">{entry.time}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </div>
  );
}
