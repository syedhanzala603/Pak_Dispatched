export function SectionHeading({
  number,
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  className = '',
}) {
  const alignment = align === 'center' ? 'text-center mx-auto' : 'text-start';
  const isDark = tone === 'dark';

  return (
    <div className={['max-w-2xl', alignment, className].filter(Boolean).join(' ')}>
      {eyebrow ? (
        <p
          className={[
            'font-display text-xs font-semibold tracking-[0.01em] mb-2',
            isDark ? 'text-[#E0A82E]' : 'text-[#B47B14]',
          ].join(' ')}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={[
          'font-display text-2xl sm:text-[1.875rem] font-bold tracking-tight leading-snug',
          isDark ? 'text-white' : 'text-[#0B192C]',
        ].join(' ')}
      >
        {number ? (
          <span
            className={[
              'font-mono text-sm font-semibold me-2.5 tabular-nums ltr-isolate',
              isDark ? 'text-[#E0A82E]' : 'text-[#B47B14]',
            ].join(' ')}
          >
            {number}
          </span>
        ) : null}
        <span>{title}</span>
      </h2>
      {description ? (
        <p
          className={[
            'mt-2.5 text-[15px] leading-relaxed',
            isDark ? 'text-[#CBD5E1]' : 'text-[#475569]',
          ].join(' ')}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
