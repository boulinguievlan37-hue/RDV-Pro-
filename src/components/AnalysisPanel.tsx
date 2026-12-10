import { Check, ClipboardList, Copy, Loader2, Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';
import type { AppointmentAnalysis } from '../types.ts';
import { dateLabel, timeLabel } from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { formatTpl, translateUrgency } from '../lib/i18n.ts';

export function AnalysisPanel({
  analysis,
  compact = false,
  onSave,
  actionPending = false,
}: {
  analysis: AppointmentAnalysis;
  compact?: boolean;
  onSave?: () => void;
  actionPending?: boolean;
}) {
  const { locale, language, t } = useAppPreferences();
  const [copiedReply, setCopiedReply] = useState(false);

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(analysis.suggestedReply);
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#cbe8a6] bg-card ${compact ? 'p-4' : 'p-5'}`}
      data-testid="analysis-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-[#a3eb58] text-[#181b18]">
            <Sparkles size={14} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#2f6f1d]">
              {t('modals.aiPanelTitle')}
            </p>
            <h3 className="mt-0.5 display text-lg font-bold text-foreground">{analysis.service}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{analysis.summary}</p>
          </div>
        </div>
        <span className="rounded-full bg-[#edf9df] px-2.5 py-1 font-mono text-xs font-bold text-[#2f6f1d] tabular-nums">
          {formatTpl(t('modals.confidenceLabel'), { pct: Math.round(analysis.confidence * 100) })}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">{t('modals.priorityLabel')}</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">
            {translateUrgency(analysis.urgency, language)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t('modals.estDurationLabel')}</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
            {analysis.durationMinutes} {t('modals.minutesUnit')}
          </p>
        </div>
        {analysis.recommendedStaffName && (
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-muted-foreground">{t('modals.staffLabel')}</p>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-foreground">
              <UserCheck size={13} className="text-[#2f6f1d]" aria-hidden="true" />
              <span className="truncate">{analysis.recommendedStaffName}</span>
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-[#cbe8a6] bg-[#edf9df]/80 p-3.5">
        <p className="text-xs font-bold text-[#2f6f1d]">{t('modals.recommendedSlotLabel')}</p>
        <p className="mt-1 font-mono text-sm font-bold text-foreground tabular-nums">
          {dateLabel(analysis.recommendation.date, locale)} · {timeLabel(analysis.recommendation.time)} –{' '}
          {timeLabel(analysis.recommendation.endTime)}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#42523f]">
          {analysis.recommendation.reason}
        </p>
      </div>

      {analysis.preparationChecklist && analysis.preparationChecklist.length > 0 && (
        <div className="mt-4 border-t border-border pt-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <ClipboardList size={13} className="text-[#2f6f1d]" aria-hidden="true" />
            <span>{t('modals.prepLabel')}</span>
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
            {analysis.preparationChecklist.map((item, idx) => (
              <li key={idx}>• {item}</li>
            ))}
          </ul>
        </div>
      )}

      {!compact && analysis.suggestedReply && (
        <div className="mt-4 rounded-xl border border-border bg-background p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">{t('modals.suggestedReplyLabel')}</p>
            <button
              type="button"
              onClick={() => void handleCopyReply()}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2f6f1d] hover:underline"
            >
              <Copy size={12} aria-hidden="true" />
              <span>{copiedReply ? t('modals.copied') : t('modals.copy')}</span>
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {analysis.suggestedReply}
          </p>
        </div>
      )}

      {onSave && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onSave}
            disabled={actionPending}
            data-testid="button-save-ai-recommendation"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1f1d] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2c312e] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {actionPending ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Check size={15} />
            )}
            <span>{t('modals.saveProposalBtn')}</span>
          </button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {t('modals.saveProposalHint')}
          </p>
        </div>
      )}
    </div>
  );
}
