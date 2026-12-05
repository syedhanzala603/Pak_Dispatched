import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { Button, Card, Input, VerificationBadge } from '../ui/index.js';

const MAX_DOC_BYTES = Math.floor(1.5 * 1024 * 1024);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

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

export function CompanyVerificationPanel({ roleLabel = 'Organization', onSubmitted }) {
  const { user, submitCompanyVerification } = useAuth();
  const { pick, t } = useLanguage();
  const fileInputRef = useRef(null);

  const [ntnNumber, setNtnNumber] = useState(user?.ntnNumber || '');
  const [registrationNumber, setRegistrationNumber] = useState(user?.registrationNumber || '');
  const [pendingUploadDoc, setPendingUploadDoc] = useState(undefined);
  const [previewDoc, setPreviewDoc] = useState(user?.verificationDoc || null);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setNtnNumber(user.ntnNumber || '');
    setRegistrationNumber(user.registrationNumber || '');
    setPreviewDoc(user.verificationDoc || null);
    setPendingUploadDoc(undefined);
  }, [user]);

  const status = user?.verificationStatus || 'Unverified';
  const localizedRole =
    roleLabel.toLowerCase() === 'carrier'
      ? pick('carrier', 'کیریئر')
      : roleLabel.toLowerCase() === 'shipper'
      ? pick('shipper', 'شپر')
      : pick('organization', 'ادارہ');

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBannerError('');
    setSuccessMsg('');

    const mime = (file.type || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime)) {
      setErrors((prev) => ({
        ...prev,
        doc: pick(
          'Upload a PNG, JPG, WebP, or PDF certificate only.',
          'صرف PNG، JPG، WebP یا PDF سرٹیفکیٹ اپ لوڈ کریں۔'
        ),
      }));
      event.target.value = '';
      return;
    }

    if (file.size > MAX_DOC_BYTES) {
      setErrors((prev) => ({
        ...prev,
        doc: pick('Document size must be 1.5 MB or smaller.', 'فائل کا سائز 1.5 MB یا اس سے کم ہونا چاہیے۔'),
      }));
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const docObj = {
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
        dataUrl,
      };
      setPendingUploadDoc(docObj);
      setPreviewDoc(docObj);
      setErrors((prev) => ({ ...prev, doc: '' }));
    };
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        doc: pick('Unable to read selected file.', 'منتخب کردہ فائل پڑھی نہیں جا سکی۔'),
      }));
    };
    reader.readAsDataURL(file);
  }

  function handleClearNewFile() {
    setPendingUploadDoc(null);
    setPreviewDoc(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBannerError('');
    setSuccessMsg('');

    const cleanNtn = ntnNumber.trim();
    const cleanReg = registrationNumber.trim();
    const nextErrors = {};

    if (cleanNtn.length < 5 || cleanNtn.length > 30 || !/^[A-Za-z0-9-]+$/.test(cleanNtn)) {
      nextErrors.ntnNumber = pick(
        'Enter a valid FBR NTN (e.g., 1948271-6).',
        'درست FBR NTN نمبر درج کریں (مثلاً 1948271-6)۔'
      );
    }
    if (cleanReg.length < 3 || cleanReg.length > 50 || !/^[A-Za-z0-9-/.\s]+$/.test(cleanReg)) {
      nextErrors.registrationNumber = pick(
        'Enter a valid SECP, Chamber, or Transport Permit number.',
        'درست SECP، چیمبر یا ٹرانسپورٹ پرمٹ نمبر درج کریں۔'
      );
    }

    if (!pendingUploadDoc && !previewDoc) {
      nextErrors.doc = pick(
        'Attach your FBR NTN or company registration certificate (PNG, JPG, WebP, or PDF).',
        'اپنا FBR NTN یا کمپنی رجسٹریشن سرٹیفکیٹ (PNG، JPG، WebP یا PDF) منسلک کریں۔'
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ntnNumber: cleanNtn,
        registrationNumber: cleanReg,
      };
      if (pendingUploadDoc !== undefined) {
        payload.verificationDoc = pendingUploadDoc;
      }
      const updatedUser = await submitCompanyVerification(payload);
      setPendingUploadDoc(undefined);
      setSuccessMsg(
        pick(
          'Company verification details submitted. Status is now Pending Administrator Review.',
          'کمپنی کی تصدیقی تفصیلات جمع ہو گئی ہیں۔ اب یہ ایڈمنسٹریٹر کے جائزے کے لیے زیر التواء ہیں۔'
        )
      );
      onSubmitted?.(updatedUser);
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : pick('Unable to submit company verification.', 'کمپنی کی تصدیق جمع نہیں ہو سکی۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card padding="lg" id="company-verification">
      <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0B192C]">
            {pick('Company Verification & NTN Compliance', 'کمپنی کی تصدیق اور NTN تعمیل')}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {pick(
              `Submit your FBR NTN and business registration details for ${localizedRole} verification by Pak Dispatched Admin.`,
              `پاک ڈسپیچڈ ایڈمن سے ${localizedRole} تصدیق کے لیے اپنا FBR NTN اور کاروباری رجسٹریشن نمبر جمع کروائیں۔`
            )}
          </p>
        </div>

        <VerificationBadge status={status} />
      </div>

      {/* Status Notice Banner */}
      <div className="mt-4">
        {status === 'Verified' ? (
          <div className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3 flex items-start gap-3 text-xs text-[#0F766E]">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold text-[#0B192C]">
                {pick('Organization Verified for Marketplace Operations', 'ادارہ مارکیٹ پلیس کاروبار کے لیے تصدیق شدہ ہے')}
              </p>
              <p>
                {pick(
                  `Approved ${user?.verificationReviewedAt ? `on ${user.verificationReviewedAt}` : ''}${user?.verificationReviewedBy ? ` by ${user.verificationReviewedBy}` : ''}.${user?.verificationNotes ? ` Note: ${user.verificationNotes}` : ''}`,
                  `منظور شدہ${user?.verificationReviewedAt ? ` بتاریخ ${user.verificationReviewedAt}` : ''}${user?.verificationReviewedBy ? ` از ${user.verificationReviewedBy}` : ''}۔${user?.verificationNotes ? ` نوٹ: ${user.verificationNotes}` : ''}`
                )}
              </p>
            </div>
          </div>
        ) : status === 'Pending' ? (
          <div className="rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-4 py-3 flex items-start gap-3 text-xs text-[#854D0E]">
            <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold text-[#0B192C]">
                {pick('Verification Under Administrator Review', 'تصدیق ایڈمنسٹریٹر کے جائزے میں ہے')}
              </p>
              <p>
                {pick(
                  `Submitted ${user?.verificationSubmittedAt || 'recently'}. An administrator is reviewing your NTN and registration certificate. You may update details below if needed.`,
                  `جمع کرایا گیا: ${user?.verificationSubmittedAt || 'حال ہی میں'}۔ ایڈمنسٹریٹر آپ کے NTN اور رجسٹریشن سرٹیفکیٹ کا جائزہ لے رہا ہے۔ ضرورت ہو تو نیچے تفصیلات اپ ڈیٹ کر سکتے ہیں۔`
                )}
              </p>
            </div>
          </div>
        ) : status === 'Rejected' ? (
          <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-start gap-3 text-xs text-[#B91C1C]">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold text-[#0B192C]">
                {pick('Verification Returned — Action Required', 'تصدیق واپس کر دی گئی — تصحیح درکار ہے')}
              </p>
              <p>
                {user?.verificationNotes ||
                  pick(
                    'Your previous submission requires corrected NTN or registration documentation.',
                    'آپ کی پچھلی درخواست میں درست NTN یا رجسٹریشن دستاویز درکار ہے۔'
                  )}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-[#F4F6F8] border border-[#D8E0E8] px-4 py-3 flex items-start gap-3 text-xs text-[#475569]">
            <FileText className="h-4 w-4 shrink-0 mt-0.5 text-[#0B192C]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-bold text-[#0B192C]">
                {pick('Verification Not Yet Submitted', 'تصدیق ابھی جمع نہیں کرائی گئی')}
              </p>
              <p>
                {pick(
                  'Provide your FBR NTN and SECP / Chamber / Transport registration number below to request a Verified Company badge.',
                  'تصدیق شدہ کمپنی کا بیج حاصل کرنے کے لیے نیچے اپنا FBR NTN اور SECP / چیمبر / ٹرانسپورٹ رجسٹریشن نمبر درج کریں۔'
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        {bannerError ? (
          <div
            role="alert"
            className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{bannerError}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div
            role="status"
            className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2.5 text-sm text-[#0F766E]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#0B192C]">{successMsg}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            id="verification-ntn"
            label={pick('FBR NTN Number', 'FBR NTN نمبر')}
            placeholder="e.g., 1948271-6"
            required
            value={ntnNumber}
            onChange={(e) => {
              setNtnNumber(e.target.value);
              if (errors.ntnNumber) setErrors((prev) => ({ ...prev, ntnNumber: '' }));
              setSuccessMsg('');
            }}
            error={errors.ntnNumber}
            hint={pick('National Tax Number registered with FBR.', 'ایف بی آر کے ساتھ رجسٹرڈ نیشنل ٹیکس نمبر۔')}
          />

          <Input
            id="verification-reg-number"
            label={pick('SECP / Chamber / Fleet Permit No.', 'SECP / چیمبر / فلیٹ پرمٹ نمبر')}
            placeholder="e.g., SECP-0084912 or LHR-TPT-4821"
            required
            value={registrationNumber}
            onChange={(e) => {
              setRegistrationNumber(e.target.value);
              if (errors.registrationNumber) {
                setErrors((prev) => ({ ...prev, registrationNumber: '' }));
              }
              setSuccessMsg('');
            }}
            error={errors.registrationNumber}
            hint={pick(
              'Company incorporation, chamber membership, or carrier route permit.',
              'کمپنی رجسٹریشن، چیمبر ممبرشپ یا کیریئر روٹ پرمٹ۔'
            )}
          />
        </div>

        {/* Document Upload */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="verification-doc-input"
              className="block text-xs font-semibold text-[#0F1E33]"
            >
              {pick('NTN / Registration Certificate', 'NTN / رجسٹریشن سرٹیفکیٹ')}{' '}
              <span className="text-[#B91C1C]">*</span>
            </label>
            <span className="text-[11px] text-[#64748B]">
              {pick('PNG, JPG, WebP, or PDF · Max 1.5 MB', 'PNG، JPG، WebP یا PDF · زیادہ سے زیادہ 1.5 MB')}
            </span>
          </div>

          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F4F6F8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:border-[#94A3B8]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-9 w-9 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
                <Upload className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B192C] truncate">
                  {previewDoc
                    ? previewDoc.name
                    : pick('Upload scanned NTN or registration document', 'اسکین شدہ NTN یا رجسٹریشن دستاویز اپ لوڈ کریں')}
                </p>
                <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                  {previewDoc
                    ? `${previewDoc.sizeKb} KB · ${previewDoc.mimeType}`
                    : pick('Helps administrators verify your company faster', 'ایڈمنسٹریٹرز کو آپ کی کمپنی جلد تصدیق کرنے میں مدد ملتی ہے')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                id="verification-doc-input"
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                {previewDoc
                  ? pick('Replace File', 'فائل تبدیل کریں')
                  : pick('Choose File', 'فائل منتخب کریں')}
              </Button>
              {previewDoc ? (
                <button
                  type="button"
                  onClick={handleClearNewFile}
                  aria-label={pick('Remove verification document', 'تصدیقی دستاویز ہٹائیں')}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#B91C1C] hover:border-[#FECACA] transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {errors.doc ? (
            <p className="text-xs font-medium text-[#B91C1C]">{errors.doc}</p>
          ) : null}

          {previewDoc && (isSafeImageDoc(previewDoc) || isSafePdfDoc(previewDoc)) ? (
            <div className="rounded-xl border border-[#D8E0E8] bg-white p-3 space-y-2.5 animate-pd-enter">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0B192C] truncate">
                  {pick('Attached Preview:', 'منسلک فائل:')} {previewDoc.name}
                </span>
                <a
                  href={previewDoc.dataUrl}
                  download={previewDoc.name}
                  className="inline-flex items-center gap-1 font-semibold text-[#B47B14] hover:text-[#0B192C] shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('common.download')}</span>
                </a>
              </div>
              {isSafeImageDoc(previewDoc) ? (
                <img
                  src={previewDoc.dataUrl}
                  alt={pick('Uploaded company verification certificate', 'اپ لوڈ کردہ کمپنی تصدیقی سرٹیفکیٹ')}
                  className="max-h-56 w-auto rounded-lg border border-[#E2E8F0] object-contain"
                />
              ) : (
                <iframe
                  src={previewDoc.dataUrl}
                  sandbox=""
                  title="Verification PDF Preview"
                  className="w-full h-56 rounded-lg border border-[#E2E8F0]"
                />
              )}
            </div>
          ) : null}
        </div>

        <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#64748B]">
            {pick(
              'Submitting or updating compliance details marks your status as Pending Review.',
              'تفصیلات جمع کرانے یا اپ ڈیٹ کرنے سے آپ کا اسٹیٹس جائزے کے لیے زیر التواء ہو جاتا ہے۔'
            )}
          </p>
          <Button type="submit" variant="accent" disabled={submitting} leftIcon={ShieldCheck}>
            {submitting
              ? pick('Submitting Verification...', 'تصدیق جمع ہو رہی ہے...')
              : status === 'Unverified'
              ? pick('Submit for Admin Verification', 'ایڈمن تصدیق کے لیے جمع کروائیں')
              : pick('Update & Resubmit Verification', 'تفصیلات اپ ڈیٹ کر کے دوبارہ جمع کروائیں')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

