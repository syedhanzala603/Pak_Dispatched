export function SectionHeading({
  number,
  title,
  description,
  align = 'left',
  className = '',
}) {
  const alignment = align === 'center' ? 'text-center mx-auto' : 'text-left';

  return (
    <div className={['max-w-2xl', alignment, className].filter(Boolean).join(' ')}>
      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA] leading-tight">
        {number ? (
          <span className="font-mono text-[#F4B942] mr-2.5 tabular-nums">{number}</span>
        ) : null}
        <span>{title}</span>
      </h2>
      {description ? (
        <p className="mt-3 text-base text-[#AAB6C5] leading-relaxed">{description}</p>
      ) : null}
    </div>
  );
}
