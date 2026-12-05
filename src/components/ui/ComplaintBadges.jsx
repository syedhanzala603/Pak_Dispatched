import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  MessageSquareMore,
  Wrench,
} from 'lucide-react';
import {useLanguage} from '../../context/LanguageContext.jsx';
import {tPriority, tStatus} from '../../i18n/domainLabels.js';

const COMPLAINT_STATUS_STYLES = {
  Submitted: {
    icon: Clock,
    classes: 'text-[#B45309]',
  },
  'Under Review': {
    icon: Eye,
    classes: 'text-[#475569]',
  },
  'In Progress': {
    icon: Wrench,
    classes: 'text-[#0369A1]',
  },
  'Waiting for User': {
    icon: MessageSquareMore,
    classes: 'text-[#C2410C]',
  },
  Resolved: {
    icon: CheckCircle2,
    classes: 'text-[#0F766E]',
  },
  Closed: {
    icon: Lock,
    classes: 'text-[#64748B]',
  },
};

const PRIORITY_STYLES = {
  Low: 'text-[#64748B]',
  Medium: 'text-[#B45309]',
  High: 'text-[#B91C1C]',
};

export function ComplaintStatusBadge({status = 'Submitted', className = ''}) {
  const {language} = useLanguage();
  const config = COMPLAINT_STATUS_STYLES[status] || COMPLAINT_STATUS_STYLES.Submitted;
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

export function ComplaintPriorityBadge({priority = 'Medium', className = ''}) {
  const {language} = useLanguage();
  const colorClass = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0',
        colorClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {priority === 'High' ? (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{tPriority(priority, language)}</span>
    </span>
  );
}

