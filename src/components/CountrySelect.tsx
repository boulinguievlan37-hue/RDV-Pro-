import { useMemo } from 'react';
import { Globe2 } from 'lucide-react';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  getCountryDisplayName,
  getSortedCountryPresets,
  resolveCountryPreset,
  type InternationalCountryPreset,
} from '../lib/i18n.ts';

export function CountrySelect({
  value,
  onChange,
  required = false,
  disabled = false,
  testId,
  className = '',
  iconClassName = 'text-muted-foreground',
  ariaLabel,
}: {
  value?: string | null;
  onChange: (nextCountryName: string, preset: InternationalCountryPreset | null) => void;
  required?: boolean;
  disabled?: boolean;
  testId?: string;
  className?: string;
  iconClassName?: string;
  ariaLabel?: string;
}) {
  const { language, countryPreset } = useAppPreferences();

  const sortedCountries = useMemo(
    () => getSortedCountryPresets(language),
    [language],
  );

  const trimmedValue = (value ?? '').trim();
  const matchedPreset = resolveCountryPreset(trimmedValue);
  const customFallbackValue =
    !matchedPreset && trimmedValue ? `__custom__:${trimmedValue}` : null;
  const selectValue = matchedPreset
    ? matchedPreset.code
    : customFallbackValue ?? countryPreset.code;

  return (
    <div className="relative">
      <Globe2
        size={16}
        className={`pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 ${iconClassName}`}
        aria-hidden="true"
      />
      <select
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        value={selectValue}
        onChange={(e) => {
          const nextVal = e.target.value;
          if (nextVal.startsWith('__custom__:')) {
            const raw = nextVal.slice('__custom__:'.length);
            onChange(raw, null);
            return;
          }
          const chosen = resolveCountryPreset(nextVal);
          if (chosen) {
            onChange(getCountryDisplayName(chosen, language), chosen);
          }
        }}
        data-testid={testId}
        className={
          className ||
          'h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal text-foreground outline-none focus:border-[#2f6f1d]'
        }
      >
        {customFallbackValue && (
          <option value={customFallbackValue}>{trimmedValue}</option>
        )}
        {sortedCountries.map((c) => (
          <option key={c.code} value={c.code}>
            {getCountryDisplayName(c, language)}
          </option>
        ))}
      </select>
    </div>
  );
}
