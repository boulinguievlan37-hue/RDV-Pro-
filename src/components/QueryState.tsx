import { AppCalendarIcon } from './AppIcons.tsx';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';

export function QueryState({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDetail,
  onRetry,
}: {
  loading?: boolean;
  error?: string | boolean | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyDetail?: string;
  onRetry?: () => void;
}) {
  const { t } = useAppPreferences();

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t('query.loading')}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-xl border border-border bg-muted/60"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-center">
        <p className="font-semibold text-foreground">{t('query.errorTitle')}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {typeof error === 'string' ? error : t('query.errorDetail')}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center justify-center rounded-full bg-[#a3eb58] px-5 py-2 text-sm font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
          >
            {t('query.retry')}
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <div className="mx-auto mb-3 line-icon-badge size-12 text-[#181b18]">
          <AppCalendarIcon size={20} aria-hidden={true} />
        </div>
        <p className="font-semibold text-foreground">{emptyTitle ?? t('query.emptyTitle')}</p>
        <p className="mt-1 text-sm text-muted-foreground">{emptyDetail ?? t('query.emptyDetail')}</p>
      </div>
    );
  }

  return null;
}
