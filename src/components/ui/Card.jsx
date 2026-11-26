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
    white: 'bg-[#1C2A3A] text-[#F5F7FA] border border-[#2D3B4D] shadow-sm',
    grey: 'bg-[#172231] text-[#F5F7FA] border border-[#2D3B4D]',
    navy: 'bg-[#111C2A] text-[#F5F7FA] border border-[#2D3B4D]',
  };

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-xl',
        surfaceClasses[surface] || surfaceClasses.white,
        paddingClasses[padding] || paddingClasses.md,
        hoverable
          ? 'transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#3E5168] hover:shadow-md'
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
        'pb-4 mb-4 border-b border-[#2D3B4D] flex items-start justify-between gap-4',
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
        'font-display text-lg font-semibold tracking-tight text-[#F5F7FA]',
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
    <p className={['text-sm text-[#AAB6C5] leading-relaxed', className].filter(Boolean).join(' ')}>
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
        'pt-4 mt-5 border-t border-[#2D3B4D] flex items-center justify-between gap-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
