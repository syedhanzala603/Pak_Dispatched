import {CheckCircle2, Clock, Gavel, Truck, XCircle} from 'lucide-react';

const STATUS_STYLES = {
  'Open for Bids': {
    icon: Gavel,
    classes: 'bg-[#2B2415] text-[#F4B942] border-[#59461E]',
  },
  'Pending Pickup': {
    icon: Clock,
    classes: 'bg-[#172231] text-[#AAB6C5] border-[#2D3B4D]',
  },
  'In Transit': {
    icon: Truck,
    classes: 'bg-[#162B47] text-[#7DD3FC] border-[#254B7A]',
  },
  Delivered: {
    icon: CheckCircle2,
    classes: 'bg-[#0F2F2E] text-[#5EEAD4] border-[#1D5B56]',
  },
  Cancelled: {
    icon: XCircle,
    classes: 'bg-[#31181D] text-[#FCA5A5] border-[#692C35]',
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
