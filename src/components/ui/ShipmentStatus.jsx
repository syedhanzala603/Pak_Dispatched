import {CheckCircle2, Clock, Gavel, Truck, XCircle} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tStatus} from '../../i18n/domainLabels.js';

const STATUS_STYLES = {
  'Open for Bids': {
    icon: Gavel,
    classes: 'text-[#B45309]',
  },
  'Pending Pickup': {
    icon: Clock,
    classes: 'text-[#475569]',
  },
  'In Transit': {
    icon: Truck,
    classes: 'text-[#0369A1]',
  },
  Delivered: {
    icon: CheckCircle2,
    classes: 'text-[#0F766E]',
  },
  Cancelled: {
    icon: XCircle,
    classes: 'text-[#B91C1C]',
  },
};

export function ShipmentStatus({status = 'Open for Bids', className = ''}) {
  const {language} = useLanguage();
  const config = STATUS_STYLES[status] || STATUS_STYLES['Open for Bids'];
  const Icon = config.icon;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0',
        config.classes,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{tStatus(status, language)}</span>
    </span>
  );
}

