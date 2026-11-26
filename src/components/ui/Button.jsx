import {Loader2} from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#25364A] text-[#F5F7FA] border border-[#364960] hover:bg-[#2E4259] hover:border-[#475F7A] active:bg-[#1C2A3A] shadow-xs',
  accent:
    'bg-[#F4B942] text-[#101722] font-semibold border border-transparent hover:bg-[#F7C762] active:bg-[#DFA229] shadow-xs',
  secondary:
    'bg-[#172231] text-[#F5F7FA] border border-[#2D3B4D] hover:bg-[#1C2A3A] hover:border-[#3E5168] active:bg-[#111C2A]',
  ghost:
    'bg-transparent text-[#AAB6C5] border border-transparent hover:bg-[#172231] hover:text-[#F5F7FA] active:bg-[#1C2A3A]',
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
