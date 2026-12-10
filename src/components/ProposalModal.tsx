import { useState, type FormEvent } from 'react';
import { CalendarClock, Check, Loader2, X } from 'lucide-react';
import type { Appointment, StaffMember } from '../types.ts';
import { updateAppointmentDecision } from '../lib/firestoreStore.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { formatTpl } from '../lib/i18n.ts';

export function ProposalModal({
  appointment,
  actorUid,
  initialDate,
  initialTime,
  staffList = [],
  onClose,
  onDone,
}: {
  appointment: Appointment;
  actorUid: string;
  initialDate?: string;
  initialTime?: string;
  staffList?: StaffMember[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useAppPreferences();
  const isConfirmed = appointment.status === 'confirmed';
  const [date, setDate] = useState(
    initialDate ?? appointment.proposedDate ?? appointment.requestedDate,
  );
  const [time, setTime] = useState(
    initialTime ?? appointment.proposedTime ?? appointment.requestedTime ?? '14:30',
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>(() => {
    if (appointment.staffId) return appointment.staffId;
    if (appointment.staffName && staffList.length > 0) {
      const matched = staffList.find(
        (m) => m.displayName.trim().toLowerCase() === appointment.staffName?.trim().toLowerCase(),
      );
      if (matched) return matched.id;
    }
    return '';
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitDecision = async (targetStatus: 'confirmed' | 'proposed') => {
    setPending(true);
    setError(null);
    try {
      const chosenStaff = staffList.find((m) => m.id === selectedStaffId) ?? null;
      await updateAppointmentDecision(appointment, actorUid, 'company', {
        status: targetStatus,
        proposedDate: date,
        proposedTime: time,
        ...(staffList.length > 0
          ? {
              staffId: chosenStaff ? chosenStaff.id : null,
              staffName: chosenStaff ? chosenStaff.displayName : null,
            }
          : {}),
      });
      onDone();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('modals.proposalError'),
      );
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitDecision(isConfirmed ? 'confirmed' : 'proposed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-rise">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#2f6f1d]">
              {isConfirmed ? t('modals.agreedSlot') : t('modals.alternative')}
            </p>
            <h2 id="proposal-modal-title" className="mt-1 display text-xl font-bold text-foreground">
              {isConfirmed ? t('modals.editSlotTitle') : t('modals.proposeSlotTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatTpl(t('modals.forClient'), { name: appointment.clientName })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('header.close')}
            data-testid="button-close-proposal"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-foreground">
            {isConfirmed ? t('modals.agreedDate') : t('modals.proposedDate')}
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              data-testid="input-proposed-date"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
            />
          </label>
          <label className="block text-sm font-semibold text-foreground">
            {isConfirmed ? t('modals.agreedTime') : t('modals.proposedTime')}
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              data-testid="input-proposed-time"
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 font-mono text-sm font-normal tabular-nums outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
            />
          </label>

          {staffList.length > 0 && (
            <label className="block text-sm font-semibold text-foreground">
              {t('modals.assignedStaff')}
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                data-testid="select-proposal-staff"
                className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25"
              >
                <option value="">{t('modals.unassigned')}</option>
                {staffList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} — {m.roleTitle}
                  </option>
                ))}
              </select>
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            data-testid="button-send-proposal"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isConfirmed ? (
              <Check size={16} />
            ) : (
              <CalendarClock size={16} />
            )}
            <span>
              {isConfirmed ? t('modals.saveSlotBtn') : t('modals.sendProposalBtn')}
            </span>
          </button>

          {!isConfirmed && (
            <button
              type="button"
              disabled={pending}
              onClick={() => void submitDecision('confirmed')}
              data-testid="button-confirm-slot-direct"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-4 py-2 text-xs font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Check size={14} />
              <span>{t('modals.acceptBlockBtn')}</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
