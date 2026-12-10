import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';

export function PWAInstallButton({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useAppPreferences();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        data-testid="button-pwa-install"
        title={t('pwa.installTooltip')}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#cbe8a6] bg-[#edf9df] font-semibold text-[#267213] shadow-2xs transition-colors hover:bg-[#ddf5c1] ${
          compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[38px] px-3.5 text-xs'
        }`}
      >
        <Download size={14} aria-hidden="true" />
        <span>{t('pwa.installBtn')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          data-testid="button-pwa-install-ios"
          title={t('pwa.installTooltip')}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#cbe8a6] bg-[#edf9df] font-semibold text-[#267213] shadow-2xs transition-colors hover:bg-[#ddf5c1] ${
            compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[38px] px-3.5 text-xs'
          }`}
        >
          <Download size={14} aria-hidden="true" />
          <span>{t('pwa.installIosBtn')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-ios-guide-title"
          >
            <div className="w-full max-w-sm rounded-[28px] border border-border bg-card p-6 text-foreground shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3
                  id="pwa-ios-guide-title"
                  className="display text-lg font-bold text-foreground"
                >
                  {t('pwa.iosGuideTitle')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('header.close')}
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  1. <Share size={14} className="text-[#267213]" aria-hidden="true" />
                </span>{' '}
                {t('pwa.iosStep1')}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">2.</span> {t('pwa.iosStep2')}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-full bg-[#1c1f1d] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2c312e]"
              >
                {t('header.close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
