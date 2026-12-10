import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyDocumentPreferences,
  getSystemPrefersDark,
  loadAppPreferences,
  resolveEffectiveTheme,
  saveAppPreferences,
  type AppPreferences,
  type AppTheme,
} from '../lib/appPreferences.ts';
import {
  getCountryPreset,
  getLanguageMeta,
  getMapsLanguageCode,
  isRtlLanguage,
  resolveCountryPreset,
  translate,
  type AppLanguage,
  type InternationalCountryPreset,
  type TranslationKey,
} from '../lib/i18n.ts';

interface AppPreferencesContextValue {
  prefs: AppPreferences;
  language: AppLanguage;
  theme: AppTheme;
  effectiveTheme: 'light' | 'dark';
  locale: string;
  mapsLanguage: string;
  dir: 'ltr' | 'rtl';
  isRtl: boolean;
  countryPreset: InternationalCountryPreset;
  regionCode: string;
  defaultCurrency: string;
  t: (key: TranslationKey) => string;
  setLanguage: (language: AppLanguage) => void;
  setTheme: (theme: AppTheme) => void;
  setCountryCode: (countryCode: string) => void;
  syncCountryFromName: (countryCodeOrName?: string | null) => InternationalCountryPreset | null;
  setDefaultCurrency: (currency: string) => void;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadAppPreferences());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemPrefersDark(),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'rdvpro_app_preferences_v1') {
        setPrefs(loadAppPreferences());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    saveAppPreferences(prefs);
    applyDocumentPreferences(prefs);
  }, [prefs, systemPrefersDark]);

  const setLanguage = useCallback((language: AppLanguage) => {
    setPrefs((prev) => ({ ...prev, language }));
  }, []);

  const setTheme = useCallback((theme: AppTheme) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const setCountryCode = useCallback((countryCode: string) => {
    const preset = getCountryPreset(countryCode);
    setPrefs((prev) => {
      if (prev.countryCode === preset.code && prev.defaultCurrency === preset.defaultCurrency) {
        return prev;
      }
      return {
        ...prev,
        countryCode: preset.code,
        defaultCurrency: preset.defaultCurrency,
      };
    });
  }, []);

  const syncCountryFromName = useCallback((countryCodeOrName?: string | null) => {
    const preset = resolveCountryPreset(countryCodeOrName);
    if (!preset) return null;
    setPrefs((prev) => {
      if (prev.countryCode === preset.code && prev.defaultCurrency === preset.defaultCurrency) {
        return prev;
      }
      return {
        ...prev,
        countryCode: preset.code,
        defaultCurrency: preset.defaultCurrency,
      };
    });
    return preset;
  }, []);

  const setDefaultCurrency = useCallback((defaultCurrency: string) => {
    setPrefs((prev) => ({ ...prev, defaultCurrency }));
  }, []);

  const effectiveTheme = resolveEffectiveTheme(prefs.theme, systemPrefersDark);
  const meta = getLanguageMeta(prefs.language);
  const countryPreset = getCountryPreset(prefs.countryCode);

  const t = useCallback(
    (key: TranslationKey) => translate(prefs.language, key),
    [prefs.language],
  );

  const value = useMemo<AppPreferencesContextValue>(
    () => ({
      prefs,
      language: prefs.language,
      theme: prefs.theme,
      effectiveTheme,
      locale: meta.locale,
      mapsLanguage: getMapsLanguageCode(prefs.language),
      dir: meta.dir,
      isRtl: isRtlLanguage(prefs.language),
      countryPreset,
      regionCode: countryPreset.code,
      defaultCurrency: prefs.defaultCurrency,
      t,
      setLanguage,
      setTheme,
      setCountryCode,
      syncCountryFromName,
      setDefaultCurrency,
    }),
    [
      prefs,
      effectiveTheme,
      meta.locale,
      meta.dir,
      countryPreset,
      t,
      setLanguage,
      setTheme,
      setCountryCode,
      syncCountryFromName,
      setDefaultCurrency,
    ],
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (ctx) return ctx;
  const fallback = loadAppPreferences();
  const meta = getLanguageMeta(fallback.language);
  const preset = getCountryPreset(fallback.countryCode);
  return {
    prefs: fallback,
    language: fallback.language,
    theme: fallback.theme,
    effectiveTheme: resolveEffectiveTheme(fallback.theme, false),
    locale: meta.locale,
    mapsLanguage: meta.mapsLanguage,
    dir: meta.dir,
    isRtl: isRtlLanguage(fallback.language),
    countryPreset: preset,
    regionCode: preset.code,
    defaultCurrency: fallback.defaultCurrency,
    t: (key) => translate(fallback.language, key),
    setLanguage: () => undefined,
    setTheme: () => undefined,
    setCountryCode: () => undefined,
    syncCountryFromName: () => null,
    setDefaultCurrency: () => undefined,
  };
}
