import { Clock, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

const VERIFICATION_CONFIG = {
  Verified: {
    icon: ShieldCheck,
    classes: 'text-[#0F766E] bg-[#F0FDFA] border-[#99F6E4]',
    inlineClasses: 'text-[#0F766E]',
  },
  Pending: {
    icon: Clock,
    classes: 'text-[#B45309] bg-[#FEF9EC] border-[#F3D78B]',
    inlineClasses: 'text-[#B45309]',
  },
  Rejected: {
    icon: ShieldAlert,
    classes: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]',
    inlineClasses: 'text-[#B91C1C]',
  },
  Unverified: {
    icon: Shield,
    classes: 'text-[#475569] bg-[#F4F6F8] border-[#CBD5E1]',
    inlineClasses: 'text-[#475569]',
  },
};

export function VerificationBadge({
  status = 'Unverified',
  compact = false,
  variant = 'box',
  className = '',
}) {
  const { t } = useLanguage();
  const key = VERIFICATION_CONFIG[status] ? status : 'Unverified';
  const config = VERIFICATION_CONFIG[key];
  const Icon = config.icon;
  const text = compact
    ? t(`verificationBadge.${key}.short`)
    : t(`verificationBadge.${key}.label`);

  if (variant === 'inline') {
    return (
      <span
        className={[
          'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0',
          config.inlineClasses,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{text}</span>
      </span>
    );
  }

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150',
        config.classes,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

