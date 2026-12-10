import {
  BarChart3,
  Check,
  Clock3,
  Loader2,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AppCalendarIcon } from './AppIcons.tsx';
import type {
  Appointment,
  AvailabilityAnalysis,
  AvailabilitySlotSuggestion,
  TimeSlot,
} from '../types.ts';
import type { AvailabilitySnapshotMetrics } from '../lib/availabilityMetrics.ts';
import { dateLabel } from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { formatTpl } from '../lib/i18n.ts';
import { RdvProAiBotOrb } from './RdvProBrandMark.tsx';

export function AvailabilityAnalyzerCard({
  snapshot,
  analysis,
  analyzing,
  error,
  existingSlots,
  publishingKey,
  pendingRequests,
  onRunAnalysis,
  onPublishSlot,
  onProposeToAppointment,
}: {
  snapshot: AvailabilitySnapshotMetrics;
  analysis: AvailabilityAnalysis | null;
  analyzing: boolean;
  error: string | null;
  existingSlots: TimeSlot[];
  publishingKey: string | null;
  pendingRequests: Appointment[];
  onRunAnalysis: () => void;
  onPublishSlot: (slot: AvailabilitySlotSuggestion) => void;
  onProposeToAppointment: (apt: Appointment, slot: AvailabilitySlotSuggestion) => void;
}) {
  const { locale, t } = useAppPreferences();
  const firstPending = pendingRequests[0] ?? null;

  return (
    <section
      className="rounded-2xl border border-border bg-card"
      data-testid="card-availability-analyzer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-5">
        <div className="flex items-center gap-3">
          <RdvProAiBotOrb size="sm" />
          <div>
            <h2 className="display text-base font-bold text-foreground">
              {t('avail.title')}
            </h2>
            <p className="text-xs text-muted-foreground">
              {formatTpl(t('avail.historyForDate'), { date: dateLabel(snapshot.targetDate, locale) })}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#edf9df] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2f6f1d]">
          <TrendingUp size={11} aria-hidden="true" />
          Gemini Capacity
        </span>
      </div>

      <div className="space-y-4 p-5">
        {/* Live Snapshot Metrics */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-border bg-background/70 px-2 py-2.5">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Users size={11} />
              <span>{t('avail.capacity')}</span>
            </p>
            <p className="mt-1 font-mono text-sm font-extrabold text-[#181b18] tabular-nums">
              {snapshot.activeStaffCount} {t('avail.staffShort')}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 px-2 py-2.5">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <BarChart3 size={11} />
              <span>{t('avail.dayLoad')}</span>
            </p>
            <p className="mt-1 font-mono text-sm font-extrabold text-amber-700 tabular-nums">
              {snapshot.targetDateOccupancyPct} %
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 px-2 py-2.5">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Clock3 size={11} />
              <span>{t('avail.history')}</span>
            </p>
            <p className="mt-1 font-mono text-sm font-extrabold text-[#2f6f1d] tabular-nums">
              {snapshot.totalHistoricalAppointments} {t('avail.aptsShort')}
            </p>
          </div>
        </div>

        {/* Historical Pattern Strip */}
        <div className="rounded-xl border border-border bg-background/60 p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">{t('avail.historySplit')}</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {formatTpl(t('avail.morningAfternoon'), {
                m: snapshot.morningSharePct,
                a: snapshot.afternoonSharePct,
              })}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              {t('avail.peaks')}{' '}
              <strong className="font-mono text-foreground">
                {snapshot.peakHours.length > 0 ? snapshot.peakHours.join(', ') : '—'}
              </strong>
            </span>
            <span>
              {t('avail.quietHours')}{' '}
              <strong className="font-mono text-[#2f6f1d]">
                {snapshot.quietHours.length > 0 ? snapshot.quietHours.join(', ') : '—'}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={analyzing}
          data-testid="button-analyze-availability"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#a3eb58] px-4 py-2.5 text-xs font-bold text-[#181b18] shadow-xs transition-colors hover:bg-[#93df46] disabled:opacity-55"
        >
          {analyzing ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Sparkles size={15} />
          )}
          <span>
            {analyzing
              ? t('avail.analyzing')
              : `${t('avail.suggestOptimal')} (${dateLabel(snapshot.targetDate, locale)})`}
          </span>
        </button>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-destructive">
            {error}
          </p>
        )}

        {analysis && (
          <div className="space-y-3 pt-1 animate-rise" data-testid="availability-analysis-results">
            <div className="rounded-xl border border-[#cbe8a6] bg-[#edf9df] p-3.5 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#2f6f1d]">{t('avail.aiSummary')}</span>
                <span className="font-mono font-bold text-[#181b18] tabular-nums">
                  {t('avail.estOccupancy')} {analysis.occupancyRatePercent} %
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#2f6f1d] transition-all"
                  style={{ width: `${analysis.occupancyRatePercent}%` }}
                />
              </div>
              <p className="leading-relaxed text-foreground">{analysis.capacitySummary}</p>
              <p className="leading-relaxed text-muted-foreground">{analysis.historicalInsight}</p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                {t('avail.recommendedSlotsTitle')}
              </p>

              {analysis.recommendedSlots.map((slot) => {
                const slotKey = `${slot.date}_${slot.startTime}_${slot.endTime}`;
                const alreadyPublished = existingSlots.some(
                  (s) =>
                    s.active &&
                    s.date === slot.date &&
                    s.startTime === slot.startTime &&
                    s.endTime === slot.endTime,
                );
                const isPublishing = publishingKey === slotKey;

                return (
                  <div
                    key={slotKey}
                    className="rounded-xl border border-border bg-background p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#181b18] tabular-nums">
                          {slot.startTime} – {slot.endTime}
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          {slot.label}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#edf9df] px-2 py-0.5 font-mono text-[11px] font-bold text-[#2f6f1d] tabular-nums">
                        {slot.score} %
                      </span>
                    </div>

                    {slot.recommendedStaffName && (
                      <p className="text-[11px] font-medium text-[#2f6f1d]">
                        {t('avail.suggestedStaff')} {slot.recommendedStaffName}
                      </p>
                    )}

                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {slot.rationale}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {alreadyPublished ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-2.5 py-1 text-[11px] font-bold text-[#2f6f1d]">
                          <Check size={12} />
                          <span>{t('avail.openToClients')}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPublishSlot(slot)}
                          disabled={isPublishing}
                          data-testid={`button-publish-slot-${slot.startTime}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#a3eb58] px-3 py-1 text-[11px] font-bold text-[#181b18] hover:bg-[#93df46] disabled:opacity-55"
                        >
                          {isPublishing ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <AppCalendarIcon size={12} />
                          )}
                          <span>{t('avail.publishToClients')}</span>
                        </button>
                      )}

                      {firstPending && (
                        <button
                          type="button"
                          onClick={() => onProposeToAppointment(firstPending, slot)}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-[#181b18] hover:bg-muted"
                        >
                          <Send size={11} />
                          <span>{formatTpl(t('avail.proposeTo'), { name: firstPending.clientName.split(' ')[0] })}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
