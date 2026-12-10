import { useEffect, useState } from 'react';
import {
  Check,
  Crosshair,
  Languages,
  Loader2,
  MapPin,
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import type { AppTheme } from '../lib/appPreferences.ts';
import {
  GPS_UPDATED_EVENT,
  loadSavedClientCoords,
  queryGeolocationPermissionState,
  requestDeviceGeolocation,
  type DeviceGeoCoords,
  type GeolocationPermissionState,
} from '../lib/geolocationPermission.ts';
import {
  SUPPORTED_LANGUAGES,
  type AppLanguage,
} from '../lib/i18n.ts';

export function QuickPreferencesBar({ compact = false }: { compact?: boolean }) {
  const { language, theme, setLanguage, setTheme } = useAppPreferences();

  return (
    <div
      data-testid="quick-preferences-bar"
      className={`flex flex-wrap items-center justify-between gap-2 ${
        compact ? '' : 'rounded-2xl border border-border bg-card/85 px-3 py-2 shadow-2xs backdrop-blur-xs'
      }`}
    >
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Language">
        <Languages size={14} className="me-1 text-[#2f6f1d]" aria-hidden="true" />
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              title={lang.nativeLabel}
              data-testid={`quick-lang-${lang.code}`}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                active
                  ? 'bg-[#1c1f1d] text-[#a3eb58]'
                  : 'border border-border bg-background text-foreground hover:bg-[#edf9df]'
              }`}
            >
              {lang.code.toUpperCase()}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1" role="group" aria-label="Theme">
        {(
          [
            { id: 'light' as AppTheme, Icon: Sun, label: 'Light' },
            { id: 'dark' as AppTheme, Icon: Moon, label: 'Dark' },
            { id: 'system' as AppTheme, Icon: Monitor, label: 'System' },
          ] as const
        ).map(({ id, Icon, label }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              aria-label={label}
              title={label}
              data-testid={`quick-theme-${id}`}
              className={`grid size-7 place-items-center rounded-full transition-colors ${
                active
                  ? 'bg-[#a3eb58] text-[#181b18]'
                  : 'border border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon size={13} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AppPreferencesPanel({
  showGpsSection = false,
  onGpsUpdated,
}: {
  showGpsSection?: boolean;
  onGpsUpdated?: (coords: DeviceGeoCoords) => void;
}) {
  const {
    language,
    theme,
    countryPreset,
    t,
    setLanguage,
    setTheme,
  } = useAppPreferences();

  const [draftLanguage, setDraftLanguage] = useState<AppLanguage>(language);
  const [draftTheme, setDraftTheme] = useState<AppTheme>(theme);
  const [savedPrefs, setSavedPrefs] = useState(false);

  useEffect(() => {
    setDraftLanguage(language);
  }, [language]);

  useEffect(() => {
    setDraftTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!savedPrefs) return;
    const timer = window.setTimeout(() => setSavedPrefs(false), 2600);
    return () => window.clearTimeout(timer);
  }, [savedPrefs]);

  const isDirty = draftLanguage !== language || draftTheme !== theme;

  const handleSavePreferences = () => {
    if (draftLanguage !== language) {
      setLanguage(draftLanguage);
    }
    if (draftTheme !== theme) {
      setTheme(draftTheme);
    }
    setSavedPrefs(true);
  };

  const [gpsPerm, setGpsPerm] = useState<GeolocationPermissionState>('unknown');
  const [savedCoords, setSavedCoords] = useState<DeviceGeoCoords | null>(() =>
    loadSavedClientCoords(),
  );
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!showGpsSection) return;
    void queryGeolocationPermissionState().then(setGpsPerm);
    if (typeof window === 'undefined') return;
    const onGpsUpdate = (e: Event) => {
      const detail = (e as CustomEvent<DeviceGeoCoords>).detail;
      if (detail) {
        setSavedCoords(detail);
        setGpsPerm('granted');
        setGpsFeedback(null);
      }
    };
    window.addEventListener(GPS_UPDATED_EVENT, onGpsUpdate);
    return () => window.removeEventListener(GPS_UPDATED_EVENT, onGpsUpdate);
  }, [showGpsSection]);

  const handleRequestGps = async () => {
    setLocatingGps(true);
    setGpsFeedback(null);
    const res = await requestDeviceGeolocation();
    setGpsPerm(res.permission);
    setLocatingGps(false);
    if (res.ok && res.coords) {
      setSavedCoords(res.coords);
      onGpsUpdated?.(res.coords);
    } else if (res.errorCode === 'permission_denied') {
      setGpsFeedback(t('prefs.gpsDeniedHelp'));
    } else if (res.errorCode === 'timeout') {
      setGpsFeedback(t('prefs.gpsTimeout'));
    } else if (res.errorCode === 'position_unavailable') {
      setGpsFeedback(t('prefs.gpsUnavailable'));
    } else if (res.errorCode === 'unsupported') {
      setGpsFeedback(t('prefs.gpsUnsupported'));
    }
  };

  const gpsStatusLabel =
    gpsPerm === 'granted'
      ? t('prefs.gpsGranted')
      : gpsPerm === 'denied'
        ? t('prefs.gpsDenied')
        : gpsPerm === 'unsupported'
          ? t('prefs.gpsUnsupported')
          : gpsPerm === 'prompt'
            ? t('prefs.gpsPrompt')
            : t('prefs.gpsUnknown');

  const themeOptions: Array<{ id: AppTheme; label: string; Icon: typeof Sun }> = [
    { id: 'light', label: t('prefs.themeLight'), Icon: Sun },
    { id: 'dark', label: t('prefs.themeDark'), Icon: Moon },
    { id: 'system', label: t('prefs.themeSystem'), Icon: Monitor },
  ];

  return (
    <div className="space-y-5" data-testid="panel-app-preferences">
      {/* Language Selector (5 required languages) */}
      <div>
        <div className="mb-2.5 flex items-center gap-2">
          <Languages size={15} className="text-[#2f6f1d]" aria-hidden="true" />
          <p className="text-xs font-bold text-foreground sm:text-sm">
            {t('prefs.languageLabel')}
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label={t('prefs.languageLabel')}>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const selected = draftLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setDraftLanguage(lang.code as AppLanguage);
                  setSavedPrefs(false);
                }}
                data-testid={`button-lang-${lang.code}`}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-start transition-colors ${
                  selected
                    ? 'border-[#2f6f1d] bg-[#edf9df] ring-1 ring-[#a3eb58] text-[#181b18]'
                    : 'border-border bg-background text-foreground hover:bg-muted/60'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{lang.nativeLabel}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {lang.code.toUpperCase()} · {lang.dir.toUpperCase()}
                  </p>
                </div>
                {selected && <Check size={14} className="shrink-0 text-[#2f6f1d]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme Selector */}
      <div className="border-t border-border pt-4">
        <div className="mb-2.5 flex items-center gap-2">
          <Sun size={15} className="text-[#2f6f1d]" aria-hidden="true" />
          <p className="text-xs font-bold text-foreground sm:text-sm">
            {t('prefs.themeLabel')}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t('prefs.themeLabel')}>
          {themeOptions.map(({ id, label, Icon }) => {
            const selected = draftTheme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setDraftTheme(id);
                  setSavedPrefs(false);
                }}
                data-testid={`button-theme-${id}`}
                className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  selected
                    ? 'border-[#2f6f1d] bg-[#edf9df] ring-1 ring-[#a3eb58] text-[#181b18]'
                    : 'border-border bg-background text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon size={14} className={selected ? 'text-[#2f6f1d]' : 'text-muted-foreground'} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-xs font-semibold text-[#2f6f1d]">
          {savedPrefs && !isDirty ? t('prefs.saved') : ''}
        </span>
        <button
          type="button"
          onClick={handleSavePreferences}
          data-testid="button-save-app-preferences"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#a3eb58] px-4 py-2 text-xs font-bold text-[#181b18] transition-colors hover:bg-[#93df46]"
        >
          <Check size={14} aria-hidden="true" />
          <span>{t('settings.save')}</span>
        </button>
      </div>

      {/* GPS Permission Management */}
      {showGpsSection && (
        <div className="border-t border-border pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#2f6f1d]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground sm:text-sm">
                  {t('prefs.gpsTitle')}
                </p>
                <p className="text-[11px] text-muted-foreground">{t('prefs.gpsSubtitle')}</p>
              </div>
            </div>

            <span
              data-testid="badge-gps-permission-state"
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                gpsPerm === 'granted'
                  ? 'border-[#cbe8a6] bg-[#edf9df] text-[#2f6f1d]'
                  : gpsPerm === 'denied'
                    ? 'border-red-200 bg-red-50 text-destructive'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {gpsStatusLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-background px-3.5 py-2.5">
            <div className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {savedCoords
                ? `${savedCoords.lat.toFixed(5)}, ${savedCoords.lon.toFixed(5)}`
                : `${countryPreset.defaultCity} (${countryPreset.defaultLat.toFixed(2)}, ${countryPreset.defaultLng.toFixed(2)})`}
            </div>

            <button
              type="button"
              onClick={() => void handleRequestGps()}
              disabled={locatingGps}
              data-testid="button-request-gps-permission"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#a3eb58] px-3.5 text-xs font-bold text-[#181b18] transition-colors hover:bg-[#93df46] disabled:opacity-55"
            >
              {locatingGps ? (
                <Loader2 size={13} className="animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair size={13} aria-hidden="true" />
              )}
              <span>
                {locatingGps
                  ? t('prefs.gpsLocating')
                  : gpsPerm === 'granted'
                    ? t('prefs.gpsRefreshBtn')
                    : t('prefs.gpsRequestBtn')}
              </span>
            </button>
          </div>

          {gpsFeedback && (
            <p className="text-[11px] font-medium text-amber-700">{gpsFeedback}</p>
          )}
        </div>
      )}
    </div>
  );
}
