import { useState } from 'react';
import { Check, Plus, Truck, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { TRANSPORT_TYPES } from '../../data/freightData.js';
import { tTruckType } from '../../i18n/domainLabels.js';

export function parseTransportTypes(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value !== 'string') return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function serializeTransportTypes(list) {
  const seen = new Set();
  const clean = [];
  for (const item of list) {
    const trimmed = String(item || '').trim().replace(/,/g, ' ');
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(trimmed);
  }
  return clean.join(', ');
}

export function TransportTypeMultiSelect({
  id = 'transport-types',
  label,
  required = false,
  value = '',
  onChange,
  error = '',
  hint,
}) {
  const { language, pick, t } = useLanguage();
  const [customInput, setCustomInput] = useState('');
  const selected = parseTransportTypes(value);
  const selectedKeys = new Set(selected.map((s) => s.toLowerCase()));

  const standardKeys = new Set(TRANSPORT_TYPES.map((item) => item.toLowerCase()));
  const customSelected = selected.filter((item) => !standardKeys.has(item.toLowerCase()));

  const resolvedLabel =
    label ||
    pick(
      'Fleet Vehicle Types (Select all that apply)',
      'فلیٹ گاڑیوں کی اقسام (تمام متعلقہ منتخب کریں)'
    );
  const resolvedHint =
    hint ||
    pick(
      'Companies operating mixed fleets can select multiple vehicle categories or add custom truck types.',
      'مختلف اقسام کے ٹرک رکھنے والی کمپنیاں متعدد اقسام منتخب کر سکتی ہیں یا نئی قسم شامل کر سکتی ہیں۔'
    );

  function toggleType(option) {
    const key = option.toLowerCase();
    const next = selectedKeys.has(key)
      ? selected.filter((item) => item.toLowerCase() !== key)
      : [...selected, option];
    onChange(serializeTransportTypes(next));
  }

  function handleAddCustom() {
    const clean = customInput.trim().replace(/,/g, ' ');
    if (!clean) return;
    if (!selectedKeys.has(clean.toLowerCase())) {
      onChange(serializeTransportTypes([...selected, clean]));
    }
    setCustomInput('');
  }

  return (
    <div id={id} className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#0F1E33]">
          {resolvedLabel} {required ? <span className="text-[#B91C1C]">*</span> : null}
        </label>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
            {selected.length} {t('common.selected')}
          </span>
          {selected.length < TRANSPORT_TYPES.length ? (
            <button
              type="button"
              onClick={() =>
                onChange(serializeTransportTypes([...TRANSPORT_TYPES, ...customSelected]))
              }
              className="font-semibold text-[#B47B14] hover:text-[#0B192C] cursor-pointer"
            >
              {t('common.selectAll')}
            </button>
          ) : null}
          {selected.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange('')}
              className="font-semibold text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
            >
              {t('common.clear')}
            </button>
          ) : null}
        </div>
      </div>

      <div
        className={[
          'grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl border bg-[#F8FAFC]',
          error ? 'border-[#B91C1C]' : 'border-[#CBD5E1]',
        ].join(' ')}
      >
        {TRANSPORT_TYPES.map((option) => {
          const isChecked = selectedKeys.has(option.toLowerCase());
          return (
            <button
              key={option}
              type="button"
              role="checkbox"
              aria-checked={isChecked}
              onClick={() => toggleType(option)}
              className={[
                'text-start px-3 py-2.5 rounded-lg border transition-all duration-150 cursor-pointer flex items-center justify-between gap-2.5 text-xs active:scale-[0.99]',
                isChecked
                  ? 'bg-[#0B192C] text-white border-[#0B192C] font-semibold shadow-xs'
                  : 'bg-white text-[#0F1E33] border-[#D8E0E8] hover:border-[#0B192C] hover:bg-[#F8FAFC]',
              ].join(' ')}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Truck
                  className={[
                    'h-3.5 w-3.5 shrink-0 transition-colors',
                    isChecked ? 'text-[#E0A82E]' : 'text-[#64748B]',
                  ].join(' ')}
                  aria-hidden="true"
                />
                <span className="truncate">{tTruckType(option, language)}</span>
              </span>
              <span
                className={[
                  'h-4 w-4 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors',
                  isChecked
                    ? 'bg-[#E0A82E] border-[#E0A82E] text-[#0B192C]'
                    : 'bg-white border-[#94A3B8]',
                ].join(' ')}
              >
                {isChecked ? <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" /> : null}
              </span>
            </button>
          );
        })}
      </div>

      {customSelected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {customSelected.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEF9EC] border border-[#E0A82E] text-xs font-semibold text-[#0B192C]"
            >
              <span>{item}</span>
              <button
                type="button"
                aria-label={pick(`Remove ${item}`, `${item} ہٹائیں`)}
                onClick={() => toggleType(item)}
                className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          placeholder={pick(
            'Other fleet type (e.g., Car Carrier, Dumper, Low-Bed Trailer)...',
            'دیگر گاڑی کی قسم (مثلاً کار کیریئر، ڈمپر، لو بیڈ ٹریلر)...'
          )}
          aria-label={pick('Add custom fleet vehicle type', 'گاڑی کی نئی قسم شامل کریں')}
          className="flex-1 min-h-[38px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-xs text-[#0F1E33] placeholder:text-[#64748B] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
        />
        <button
          type="button"
          onClick={handleAddCustom}
          disabled={!customInput.trim()}
          className="min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F4F6F8] disabled:opacity-50 text-xs font-semibold text-[#0B192C] inline-flex items-center gap-1 cursor-pointer shrink-0 transition-all duration-150 active:scale-[0.98]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('common.add')}</span>
        </button>
      </div>

      {error ? (
        <p className="text-xs font-medium text-[#B91C1C]">{error}</p>
      ) : resolvedHint ? (
        <p className="text-xs text-[#64748B]">{resolvedHint}</p>
      ) : null}
    </div>
  );
}

