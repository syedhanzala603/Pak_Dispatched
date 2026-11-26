import {AlertCircle, ChevronDown} from 'lucide-react';

const BASE_INPUT_CLASSES =
  'w-full rounded-lg bg-[#101722] border px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder:text-[#7E8EA3] transition-colors duration-150 focus:outline-none';

function getBorderState(error) {
  return error
    ? 'border-[#F87171] focus:border-[#F87171]'
    : 'border-[#2D3B4D] hover:border-[#43566E] focus:border-[#F4B942]';
}

function FieldWrapper({id, label, required, hint, error, children}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#F5F7FA] flex items-center gap-1"
        >
          <span>{label}</span>
          {required ? (
            <span className="text-[#F4B942]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#FCA5A5] flex items-center gap-1.5" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-xs text-[#AAB6C5]">{hint}</p>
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
            className="h-4 w-4 text-[#AAB6C5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
          <option value="" className="bg-[#111C2A] text-[#AAB6C5]">
            {placeholder}
          </option>
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const text = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value} className="bg-[#111C2A] text-[#F5F7FA]">
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown
          className="h-4 w-4 text-[#AAB6C5] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
        'inline-flex items-center gap-2.5 text-sm text-[#AAB6C5] hover:text-[#F5F7FA] cursor-pointer select-none min-h-[36px] transition-colors',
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
        className="h-4 w-4 rounded border-[#2D3B4D] bg-[#101722] text-[#F4B942] accent-[#F4B942] cursor-pointer"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
