import {AlertCircle, ChevronDown} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';

const LIGHT_INPUT_CLASSES =
  'w-full rounded-lg bg-white border px-3 py-2 text-sm text-[#0F1E33] placeholder:text-[#94A3B8] transition-all duration-150 focus:outline-none focus:ring-2';

function getBorderState(error) {
  return error
    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
    : 'border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#0B192C] focus:ring-[#0B192C]/10';
}

function FieldWrapper({id, label, required, hint, error, children}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-[13px] font-semibold text-[#1E293B] flex items-center gap-1"
        >
          <span>{label}</span>
          {required ? (
            <span className="text-[#B45309]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#B91C1C] flex items-center gap-1.5" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  id,
  label,
  required = false,
  hint,
  error,
  leftIcon: LeftIcon,
  rightElement,
  className = '',
  ...props
}) {
  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <div className="relative">
        {LeftIcon ? (
          <LeftIcon
            className="h-4 w-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        ) : null}
        <input
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            LIGHT_INPUT_CLASSES,
            'min-h-[40px]',
            LeftIcon ? 'ps-9' : '',
            rightElement ? 'pe-10' : '',
            getBorderState(error),
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {rightElement ? (
          <div className="absolute end-1.5 top-1/2 -translate-y-1/2 flex items-center">
            {rightElement}
          </div>
        ) : null}
      </div>
    </FieldWrapper>
  );
}

export function Select({
  id,
  label,
  required = false,
  hint,
  error,
  options = [],
  placeholder,
  children,
  className = '',
  ...props
}) {
  const {t} = useLanguage();
  const resolvedPlaceholder = placeholder || t('common.selectOption');
  const hasChildren = Boolean(children);

  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <div className="relative">
        <select
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            LIGHT_INPUT_CLASSES,
            'min-h-[40px] appearance-none pe-9 cursor-pointer',
            getBorderState(error),
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {hasChildren ? (
            children
          ) : (
            <>
              <option value="" className="bg-white text-[#64748B]">
                {resolvedPlaceholder}
              </option>
              {options.map((option) => {
                const value = typeof option === 'string' ? option : option.value;
                const text = typeof option === 'string' ? option : option.label;
                return (
                  <option key={value} value={value} className="bg-white text-[#0F1E33]">
                    {text}
                  </option>
                );
              })}
            </>
          )}
        </select>
        <ChevronDown
          className="h-4 w-4 text-[#64748B] absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </FieldWrapper>
  );
}

export function Textarea({
  id,
  label,
  required = false,
  hint,
  error,
  rows = 3,
  className = '',
  ...props
}) {
  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <textarea
        id={id}
        required={required}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={[LIGHT_INPUT_CLASSES, 'resize-y', getBorderState(error), className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Checkbox({id, label, checked, onChange, className = '', ...props}) {
  return (
    <label
      htmlFor={id}
      className={[
        'inline-flex items-center gap-2.5 text-sm text-[#475569] hover:text-[#0F1E33] cursor-pointer select-none min-h-[36px] transition-colors',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded-[5px] border-[#CBD5E1] bg-white text-[#0B192C] accent-[#0B192C] cursor-pointer transition-colors"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}

