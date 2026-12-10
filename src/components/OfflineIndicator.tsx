import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = useAppPreferences();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="banner-pwa-offline"
      className="fixed bottom-20 start-4 z-50 flex items-center gap-2 rounded-full border border-amber-300 bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg md:bottom-4"
    >
      <WifiOff size={14} aria-hidden="true" />
      <span>{t('pwa.offlineBanner')}</span>
    </div>
  );
}
