export function Card({
  children,
  hoverable = false,
  padding = 'md',
  surface = 'white',
  className = '',
  onClick,
  ...props
}) {
  const paddingClasses = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  const surfaceClasses = {
    white: 'bg-white text-[#0F1E33] border border-[#D8E0E8]',
    grey: 'bg-[#F4F6F8] text-[#0F1E33] border border-[#D8E0E8]',
    navy: 'bg-[#0B192C] text-white border border-[#223650]',
  };

  const hoverClasses =
    surface === 'navy'
      ? 'hover:border-[#3A5A84] hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-10px_rgba(7,18,32,0.45)]'
      : 'hover:border-[#94A3B8] hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-10px_rgba(11,25,44,0.13)]';

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-xl shadow-[0_1px_2px_rgba(11,25,44,0.04)]',
        surfaceClasses[surface] || surfaceClasses.white,
        paddingClasses[padding] || paddingClasses.md,
        hoverable
          ? `transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${hoverClasses}`
          : 'transition-colors duration-150',
        onClick ? 'cursor-pointer' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({children, tone = 'light', className = ''}) {
  return (
    <div
      className={[
        'pb-3.5 mb-4 border-b flex items-start justify-between gap-4',
        tone === 'dark' ? 'border-[#223650]' : 'border-[#E2E8F0]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export function CardTitle({children, tone = 'light', className = ''}) {
  return (
    <h3
      className={[
        'font-display text-base font-semibold tracking-tight',
        tone === 'dark' ? 'text-white' : 'text-[#0F1E33]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </h3>
  );
}

export function CardDescription({children, tone = 'light', className = ''}) {
  return (
    <p
      className={[
        'text-sm leading-relaxed',
        tone === 'dark' ? 'text-[#CBD5E1]' : 'text-[#475569]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </p>
  );
}

export function CardBody({children, className = ''}) {
  return (
    <div className={['space-y-3', className].filter(Boolean).join(' ')}>{children}</div>
  );
}

export function CardFooter({children, tone = 'light', className = ''}) {
  return (
    <div
      className={[
        'pt-3.5 mt-4 border-t flex items-center justify-between gap-4',
        tone === 'dark' ? 'border-[#223650]' : 'border-[#E2E8F0]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
