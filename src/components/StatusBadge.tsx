import {
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock3,
  XCircle,
} from 'lucide-react';
import type { AppointmentStatus, AppointmentUrgency } from '../types.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { translateStatus } from '../lib/i18n.ts';

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; classes: string; Icon: typeof Clock3 }
> = {
  pending: {
    label: 'À traiter',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    Icon: Clock3,
  },
  proposed: {
    label: 'Proposition envoyée',
    classes: 'border-teal-200 bg-teal-50 text-teal-800',
    Icon: CalendarClock,
  },
  confirmed: {
    label: 'Confirmé',
    classes: 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]',
    Icon: CheckCircle2,
  },
  completed: {
    label: 'Terminé',
    classes: 'border-slate-200 bg-slate-100 text-slate-700',
    Icon: CheckCheck,
  },
  cancelled: {
    label: 'Annulé',
    classes: 'border-red-200 bg-red-50 text-red-700',
    Icon: XCircle,
  },
};

export const URGENCY_LABELS: Record<AppointmentUrgency, string> = {
  low: 'Flexible',
  normal: 'Normale',
  high: 'Prioritaire',
  emergency: 'Urgente',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { language } = useAppPreferences();
  const item = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  const Icon = item.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-xs font-semibold ${item.classes}`}
      data-testid={`status-${status}`}
    >
      <Icon size={13} aria-hidden="true" />
      <span>{translateStatus(status, language)}</span>
    </span>
  );
}
