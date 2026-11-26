import {Loader2} from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#0B1F3A] text-white hover:bg-[#132D52] active:bg-[#061224] border border-transparent shadow-xs',
  accent:
    'bg-[#F59E0B] text-[#0B1F3A] font-semibold hover:bg-[#FBBF24] active:bg-[#D97706] border border-transparent shadow-xs',
  secondary:
    'bg-white text-[#0B1F3A] border border-[#CBD5E1] hover:bg-[#F1F5F9] hover:border-[#94A3B8] active:bg-[#E2E8F0]',
  ghost:
    'bg-transparent text-[#0B1F3A] border border-transparent hover:bg-[#F1F5F9] active:bg-[#E2E8F0]',
};

const SIZE_CLASSES = {
  sm: 'min-h-[40px] px-4 py-2 text-xs gap-1.5',
  md: 'min-h-[44px] px-5 py-2.5 text-sm gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-base gap-2.5',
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
        'inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0',
        'transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]',
        'cursor-pointer disabled:cursor-not-allowed disabled:opacity-55',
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
        <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
      {!loading && RightIcon ? (
        <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
    </button>
  );
}
