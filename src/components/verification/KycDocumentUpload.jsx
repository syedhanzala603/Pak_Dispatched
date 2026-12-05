import { useRef } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { Button } from '../ui/index.js';

const MAX_DOC_BYTES = Math.floor(1.5 * 1024 * 1024);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
]);

export function KycDocumentUpload({
  id,
  label,
  hint,
  required = false,
  value = null,
  existingFileName = '',
  error = '',
  onChange,
  onError,
}) {
  const { pick } = useLanguage();
  const inputRef = useRef(null);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const mime = (file.type || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime)) {
      onError?.(
        pick(
          'Upload a PNG, JPG, WebP, or PDF file only.',
          'صرف PNG، JPG، WebP یا PDF فائل اپ لوڈ کریں۔'
        )
      );
      event.target.value = '';
      return;
    }

    if (file.size > MAX_DOC_BYTES) {
      onError?.(
        pick(
          'File size must be 1.5 MB or smaller.',
          'فائل کا سائز 1.5 MB یا اس سے کم ہونا چاہیے۔'
        )
      );
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      onChange?.({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
        dataUrl,
      });
      onError?.('');
    };
    reader.onerror = () => {
      onError?.(
        pick('Unable to read the selected file.', 'منتخب کردہ فائل پڑھی نہیں جا سکی۔')
      );
    };
    reader.readAsDataURL(file);
  }

  function handleClear() {
    onChange?.(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  const displayName = value?.name || existingFileName;
  const isImagePreview =
    value &&
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
      String(value.mimeType || '').toLowerCase()
    ) &&
    typeof value.dataUrl === 'string' &&
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.dataUrl);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-semibold text-[#0F1E33]">
          {label}
          {required ? <span className="text-[#B91C1C] ms-0.5">*</span> : null}
        </label>
        <span className="text-[11px] text-[#64748B]">
          {pick('PNG, JPG, WebP, PDF · Max 1.5 MB', 'PNG، JPG، WebP، PDF · حد 1.5 MB')}
        </span>
      </div>

      <div
        className={[
          'rounded-xl border border-dashed bg-[#F4F6F8] p-3 flex items-center justify-between gap-3 transition-colors duration-150',
          error ? 'border-[#FECACA] bg-[#FEF2F2]/40' : 'border-[#CBD5E1] hover:border-[#94A3B8]',
        ].join(' ')}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-8 w-8 rounded-lg bg-white border border-[#D8E0E8] text-[#0B192C] flex items-center justify-center shrink-0">
            {displayName ? (
              <FileText className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0B192C] truncate">
              {displayName || hint || pick('Select compliance document', 'تعمیلی دستاویز منتخب کریں')}
            </p>
            <p className="text-[11px] text-[#64748B] font-mono tabular-nums truncate">
              {value
                ? `${value.sizeKb} KB · ${value.mimeType}`
                : existingFileName
                ? pick('Previously uploaded file on record', 'پہلے سے اپ لوڈ شدہ فائل ریکارڈ میں موجود ہے')
                : pick('Required for fleet compliance', 'فلیٹ کی تصدیق کے لیے لازمی')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            {displayName ? pick('Replace', 'تبدیل کریں') : pick('Upload', 'اپ لوڈ')}
          </Button>
          {value ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label={pick(`Remove ${label}`, `${label} ہٹائیں`)}
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#B91C1C] hover:border-[#FECACA] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {isImagePreview ? (
        <img
          src={value.dataUrl}
          alt={`${label} preview`}
          className="h-24 w-auto rounded-lg border border-[#D8E0E8] bg-white object-contain p-1 animate-pd-enter"
        />
      ) : null}

      {error ? <p className="text-xs font-medium text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}

