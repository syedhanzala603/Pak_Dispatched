import { Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function LanguageToggle({ compact = false, dark = false, className = '' }) {
  const { language, setLanguage } = useLanguage();
  const hasDisplayClass = /\b(hidden|block|flex|inline-flex|inline-block|grid)\b/.test(className);
  const showIcon = compact !== true;
  const iconResponsiveClass = compact === 'responsive' ? 'hidden lg:inline-flex' : 'inline-flex';

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={[
        hasDisplayClass ? '' : 'inline-flex',
        'items-center rounded-lg border p-0.5 shrink-0 select-none',
        dark
          ? 'bg-[#071220] border-[#223650]'
          : 'bg-[#F4F6F8] border-[#CBD5E1]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showIcon ? (
        <span
          className={[
            'px-1.5 items-center',
            iconResponsiveClass,
            dark ? 'text-[#94A3B8]' : 'text-[#64748B]',
          ].join(' ')}
          aria-hidden="true"
        >
          <Languages className="h-3.5 w-3.5" />
        </span>
      ) : null}

      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={[
          'px-2 py-1 rounded-md text-[11px] font-bold tracking-wide transition-all duration-150 cursor-pointer leading-none min-h-[26px]',
          language === 'en'
            ? dark
              ? 'bg-[#E0A82E] text-[#0B192C] shadow-xs'
              : 'bg-[#0B192C] text-white shadow-xs'
            : dark
            ? 'text-[#CBD5E1] hover:text-white'
            : 'text-[#475569] hover:text-[#0B192C]',
        ].join(' ')}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => setLanguage('ur')}
        aria-pressed={language === 'ur'}
        dir="rtl"
        lang="ur"
        className={[
          'px-2.5 py-1 rounded-md text-[12px] font-bold transition-all duration-150 cursor-pointer leading-none min-h-[26px]',
          language === 'ur'
            ? 'bg-[#E0A82E] text-[#0B192C] shadow-xs'
            : dark
            ? 'text-[#CBD5E1] hover:text-white'
            : 'text-[#475569] hover:text-[#0B192C]',
        ].join(' ')}
      >
        اردو
      </button>
    </div>
  );
}
