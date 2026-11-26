import {AlertCircle, CheckCircle2, Clock} from 'lucide-react';

const STATUS_MAP = {
  Active: {
    icon: CheckCircle2,
    textClass: 'text-[#5EEAD4]',
    label: 'Active',
  },
  Verified: {
    icon: CheckCircle2,
    textClass: 'text-[#5EEAD4]',
    label: 'Verified',
  },
  Scheduled: {
    icon: Clock,
    textClass: 'text-[#F4B942]',
    label: 'Scheduled',
  },
  Delayed: {
    icon: AlertCircle,
    textClass: 'text-[#FCA5A5]',
    label: 'Delayed',
  },
};

export function StatusText({status = 'Active', className = ''}) {
  const config = STATUS_MAP[status] || STATUS_MAP.Active;
  const Icon = config.icon;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0',
        config.textClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
