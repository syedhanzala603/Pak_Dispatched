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
    md: 'p-6',
    lg: 'p-8',
  };

  const surfaceClasses = {
    white: 'bg-white border border-[#E2E8F0]',
    grey: 'bg-[#F1F5F9] border border-[#E2E8F0]',
    navy: 'bg-[#0B1F3A] text-white border border-[#1C3E6E]',
  };

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-xl',
        surfaceClasses[surface] || surfaceClasses.white,
        paddingClasses[padding] || paddingClasses.md,
        hoverable
          ? 'transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#CBD5E1]'
          : '',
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

export function CardHeader({children, className = ''}) {
  return (
    <div
      className={[
        'pb-4 mb-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}

export function CardTitle({children, className = ''}) {
  return (
    <h3
      className={[
        'font-display text-lg font-semibold tracking-tight text-[#0B1F3A]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </h3>
  );
}

export function CardDescription({children, className = ''}) {
  return (
    <p className={['text-sm text-[#475569] leading-relaxed', className].filter(Boolean).join(' ')}>
      {children}
    </p>
  );
}

export function CardBody({children, className = ''}) {
  return (
    <div className={['space-y-3', className].filter(Boolean).join(' ')}>{children}</div>
  );
}

export function CardFooter({children, className = ''}) {
  return (
    <div
      className={[
        'pt-4 mt-5 border-t border-[#E2E8F0] flex items-center justify-between gap-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
