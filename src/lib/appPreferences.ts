import {
  detectInternationalDefaults,
  getCountryPreset,
  getLanguageMeta,
  INTERNATIONAL_CURRENCIES,
  isSupportedLanguage,
  type AppLanguage,
} from './i18n.ts';

export type AppTheme = 'light' | 'dark' | 'system';

export interface AppPreferences {
  language: AppLanguage;
  theme: AppTheme;
  countryCode: string;
  defaultCurrency: string;
}

const PREFS_STORAGE_KEY = 'rdvpro_app_preferences_v1';

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

export function isValidAppTheme(value: unknown): value is AppTheme {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function isValidCurrencyCode(code: unknown): code is string {
  if (typeof code !== 'string') return false;
  const trimmed = code.trim();
  return (
    trimmed.length >= 3 &&
    trimmed.length <= 6 &&
    INTERNATIONAL_CURRENCIES.some((c) => c.code === trimmed)
  );
}

export function getDefaultAppPreferences(): AppPreferences {
  const detected = detectInternationalDefaults();
  return {
    language: detected.language,
    theme: 'light',
    countryCode: detected.countryCode,
    defaultCurrency: detected.defaultCurrency,
  };
}

export function loadAppPreferences(): AppPreferences {
  const fallback = getDefaultAppPreferences();
  const storage = getSafeStorage();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      language: isSupportedLanguage(parsed.language) ? parsed.language : fallback.language,
      theme: isValidAppTheme(parsed.theme) ? parsed.theme : fallback.theme,
      countryCode:
        typeof parsed.countryCode === 'string' && parsed.countryCode.trim().length >= 2
          ? getCountryPreset(parsed.countryCode).code
          : fallback.countryCode,
      defaultCurrency: isValidCurrencyCode(parsed.defaultCurrency)
        ? parsed.defaultCurrency
        : fallback.defaultCurrency,
    };
  } catch {
    return fallback;
  }
}

export function saveAppPreferences(prefs: AppPreferences): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveEffectiveTheme(
  theme: AppTheme,
  systemPrefersDark: boolean,
): 'light' | 'dark' {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export function getActiveStoredLocale(): string {
  const prefs = loadAppPreferences();
  return getLanguageMeta(prefs.language).locale;
}

export function getActiveStoredLanguage(): AppLanguage {
  return loadAppPreferences().language;
}

export function getActiveStoredCurrency(): string {
  return loadAppPreferences().defaultCurrency;
}

export function applyDocumentPreferences(prefs: AppPreferences): 'light' | 'dark' {
  const effectiveTheme = resolveEffectiveTheme(prefs.theme, getSystemPrefersDark());
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const meta = getLanguageMeta(prefs.language);
    root.lang = meta.code;
    root.dir = meta.dir;
    root.classList.toggle('dark', effectiveTheme === 'dark');
    root.style.colorScheme = effectiveTheme;
  }
  return effectiveTheme;
}
