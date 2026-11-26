import {AlertCircle, ChevronDown} from 'lucide-react';

const BASE_INPUT_CLASSES =
  'w-full rounded-lg bg-white border px-3.5 py-2.5 text-sm text-[#0B1F3A] placeholder:text-[#64748B] transition-colors duration-150 focus:outline-none';

function getBorderState(error) {
  return error
    ? 'border-[#DC2626] focus:border-[#DC2626]'
    : 'border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#0B1F3A]';
}

function FieldWrapper({id, label, required, hint, error, children}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#0B1F3A] flex items-center gap-1"
        >
          <span>{label}</span>
          {required ? (
            <span className="text-[#D97706]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#DC2626] flex items-center gap-1.5" role="alert">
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
            className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        ) : null}
        <input
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            BASE_INPUT_CLASSES,
            'min-h-[44px]',
            LeftIcon ? 'pl-10' : '',
            rightElement ? 'pr-11' : '',
            getBorderState(error),
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {rightElement ? (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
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
  placeholder = 'Select an option',
  className = '',
  ...props
}) {
  return (
    <FieldWrapper id={id} label={label} required={required} hint={hint} error={error}>
      <div className="relative">
        <select
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            BASE_INPUT_CLASSES,
            'min-h-[44px] appearance-none pr-10 cursor-pointer',
            getBorderState(error),
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const text = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown
          className="h-4 w-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
        className={[BASE_INPUT_CLASSES, 'resize-y', getBorderState(error), className]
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
        'inline-flex items-center gap-2.5 text-sm text-[#475569] cursor-pointer select-none min-h-[36px]',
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
        className="h-4 w-4 rounded border-[#CBD5E1] text-[#0B1F3A] accent-[#0B1F3A] cursor-pointer"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
