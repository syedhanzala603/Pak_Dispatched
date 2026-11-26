import {CheckCircle2, Clock, Gavel, Truck, XCircle} from 'lucide-react';

const STATUS_STYLES = {
  'Open for Bids': {
    icon: Gavel,
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  'Pending Pickup': {
    icon: Clock,
    classes: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
  },
  'In Transit': {
    icon: Truck,
    classes: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  },
  Delivered: {
    icon: CheckCircle2,
    classes: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  },
  Cancelled: {
    icon: XCircle,
    classes: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  },
};

export function ShipmentStatus({status = 'Open for Bids', className = ''}) {
  const config = STATUS_STYLES[status] || STATUS_STYLES['Open for Bids'];
  const Icon = config.icon;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0',
        config.classes,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
