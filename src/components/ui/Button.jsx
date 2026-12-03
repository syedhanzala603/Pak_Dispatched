import {Loader2} from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#0B192C] text-white border border-[#0B192C] shadow-[0_1px_2px_rgba(11,25,44,0.12)] hover:bg-[#152D4B] hover:border-[#152D4B] hover:shadow-[0_4px_12px_-4px_rgba(11,25,44,0.28)] active:bg-[#071220]',
  accent:
    'bg-[#E0A82E] text-[#0B192C] font-semibold border border-[#E0A82E] shadow-[0_1px_2px_rgba(11,25,44,0.1)] hover:bg-[#EBBA4D] hover:border-[#EBBA4D] hover:shadow-[0_6px_14px_-4px_rgba(224,168,46,0.4)] active:bg-[#C9931E]',
  secondary:
    'bg-white text-[#0F1E33] border border-[#CBD5E1] shadow-[0_1px_2px_rgba(11,25,44,0.04)] hover:bg-[#F4F6F8] hover:border-[#94A3B8] active:bg-[#E9EEF2]',
  darkSecondary:
    'bg-[#10243E]/90 text-white border border-[#334F74] hover:bg-[#173254] hover:border-[#4D709E] active:bg-[#0B192C]',
  ghost:
    'bg-transparent text-[#475569] border border-transparent hover:bg-[#F4F6F8] hover:text-[#0F1E33] active:bg-[#E9EEF2]',
  ghostDark:
    'bg-transparent text-[#CBD5E1] border border-transparent hover:bg-[#152D4B] hover:text-white active:bg-[#0F233C]',
  danger:
    'bg-[#B91C1C] text-white border border-[#B91C1C] shadow-[0_1px_2px_rgba(185,28,28,0.15)] hover:bg-[#991B1B] hover:border-[#991B1B] hover:shadow-[0_4px_12px_-4px_rgba(185,28,28,0.3)] active:bg-[#7F1D1D]',
};

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs gap-1.5',
  md: 'min-h-[40px] px-4 py-2 text-sm gap-2',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  fullWidth = false,
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  onClick,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={[
        'group inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0',
        'transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98]',
        'cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : LeftIcon ? (
        <LeftIcon className="h-4 w-4 shrink-0 transition-transform duration-150" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && RightIcon ? (
        <RightIcon
          className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-disabled:translate-x-0"
          aria-hidden="true"
        />
      ) : null}
    </button>
  );
}
