import { useEffect, useMemo, useRef } from 'react';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  formatPhoneWithDialCode,
  getCountryDisplayName,
  getCountryPreset,
  getSortedCountryPresets,
  resolveCountryPreset,
  splitPhoneWithDialCode,
  type InternationalCountryPreset,
} from '../lib/i18n.ts';

export function PhoneNumberInput({
  value,
  onChange,
  countryName,
  countryCode,
  onCountryPresetSelect,
  required = false,
  placeholder,
  testId = 'input-phone',
  dialTestId,
  className = '',
  heightClass = 'h-11',
  disabled = false,
}: {
  value: string;
  onChange: (nextFullPhone: string) => void;
  countryName?: string | null;
  countryCode?: string | null;
  onCountryPresetSelect?: (preset: InternationalCountryPreset) => void;
  required?: boolean;
  placeholder?: string;
  testId?: string;
  dialTestId?: string;
  className?: string;
  heightClass?: string;
  disabled?: boolean;
}) {
  const { countryPreset, language, t } = useAppPreferences();
  const resolvedCountry =
    resolveCountryPreset(countryName) ??
    resolveCountryPreset(countryCode) ??
    countryPreset;

  const sortedCountries = useMemo(
    () => getSortedCountryPresets(language),
    [language],
  );

  const parsed = splitPhoneWithDialCode(value, resolvedCountry.code);
  const prevPropCountryCodeRef = useRef<string>(resolvedCountry.code);
  const prevPropValueRef = useRef<string>(value);
  const manualCountryCodeRef = useRef<string | null>(null);

  useEffect(() => {
    const prevPropCountry = prevPropCountryCodeRef.current;
    const prevValue = prevPropValueRef.current;
    prevPropCountryCodeRef.current = resolvedCountry.code;
    prevPropValueRef.current = value;

    if (prevPropCountry === resolvedCountry.code) return;

    // If parent updated BOTH value and country in the same render (e.g. async Firestore profile load),
    // keep the loaded phone prefix instead of overwriting it.
    if (prevValue !== value) {
      if (manualCountryCodeRef.current && getCountryPreset(manualCountryCodeRef.current).phonePrefix !== parsed.prefix) {
        manualCountryCodeRef.current = null;
      }
      return;
    }

    manualCountryCodeRef.current = resolvedCountry.code;
    const nextFormatted = formatPhoneWithDialCode(
      resolvedCountry.phonePrefix,
      parsed.localNumber,
    );
    if (nextFormatted !== value.trim()) {
      onChange(nextFormatted);
    }
  }, [resolvedCountry.code, resolvedCountry.phonePrefix, parsed.localNumber, parsed.prefix, value, onChange]);

  const manualPreset = manualCountryCodeRef.current
    ? getCountryPreset(manualCountryCodeRef.current)
    : null;

  const selectedOptionCountry =
    manualPreset && manualPreset.phonePrefix === parsed.prefix
      ? manualPreset
      : resolvedCountry.phonePrefix === parsed.prefix
        ? resolvedCountry
        : getCountryPreset(parsed.countryCode);

  const resolvedDialTestId = dialTestId ?? `${testId}-dial-code`;

  return (
    <div className={`flex items-center gap-1.5 ${className}`} dir="ltr">
      <select
        aria-label={t('phone.codeLabel')}
        data-testid={resolvedDialTestId}
        disabled={disabled}
        value={selectedOptionCountry.code}
        onChange={(e) => {
          const nextCountry = getCountryPreset(e.target.value);
          manualCountryCodeRef.current = nextCountry.code;
          onChange(formatPhoneWithDialCode(nextCountry.phonePrefix, parsed.localNumber));
          onCountryPresetSelect?.(nextCountry);
        }}
        className={`${heightClass} w-[46%] min-w-[132px] max-w-[195px] shrink-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-semibold text-foreground outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25 disabled:opacity-60`}
      >
        {sortedCountries.map((c) => (
          <option key={c.code} value={c.code}>
            {getCountryDisplayName(c, language)} ({c.phonePrefix})
          </option>
        ))}
      </select>

      <input
        type="tel"
        dir="ltr"
        required={required}
        disabled={disabled}
        value={parsed.localNumber}
        onChange={(e) => {
          const rawInput = e.target.value;
          const trimmed = rawInput.trim();
          if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
            const reparsed = splitPhoneWithDialCode(trimmed, selectedOptionCountry.code);
            manualCountryCodeRef.current = reparsed.countryCode;
            onChange(formatPhoneWithDialCode(reparsed.prefix, reparsed.localNumber));
            onCountryPresetSelect?.(getCountryPreset(reparsed.countryCode));
            return;
          }
          onChange(formatPhoneWithDialCode(selectedOptionCountry.phonePrefix, rawInput));
        }}
        placeholder={placeholder ?? t('phone.numberPlaceholder')}
        data-testid={testId}
        className={`${heightClass} min-w-0 flex-1 rounded-xl border border-border bg-background px-3 font-mono text-sm font-normal text-foreground tabular-nums outline-none focus:border-[#2f6f1d] focus:ring-3 focus:ring-[#a3eb58]/25 disabled:opacity-60`}
      />
    </div>
  );
}
