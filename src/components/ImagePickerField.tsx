import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { compressImageFileToDataUrl } from '../lib/imageUpload.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { AvatarMedia } from './AvatarMedia.tsx';

export function ImagePickerField({
  label,
  hint,
  value,
  alt,
  kind = 'user',
  onChange,
  testId,
  disabled = false,
}: {
  label: string;
  hint: string;
  value?: string | null;
  alt: string;
  kind?: 'user' | 'company';
  onChange: (nextDataUrl: string | null) => void;
  testId?: string;
  disabled?: boolean;
}) {
  const { t } = useAppPreferences();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessing(true);
    setError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('imagePicker.errorFallback'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-background/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarMedia
            src={value}
            alt={alt}
            kind={kind}
            sizeClass="size-14"
            roundedClass={kind === 'company' ? 'rounded-xl' : 'rounded-full'}
            iconSize={24}
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground sm:text-sm">{label}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            onChange={(e) => void handleFileChange(e)}
            disabled={disabled || processing}
            data-testid={testId}
            className="sr-only"
          />
          <button
            type="button"
            disabled={disabled || processing}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-[#2f6f1d] hover:bg-muted disabled:opacity-55"
          >
            {processing ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Camera size={14} aria-hidden="true" />
            )}
            <span>{value ? t('imagePicker.change') : t('imagePicker.upload')}</span>
          </button>

          {value && (
            <button
              type="button"
              disabled={disabled || processing}
              onClick={() => {
                setError(null);
                onChange(null);
              }}
              aria-label={`${t('imagePicker.remove')} ${label.toLowerCase()}`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-red-200 bg-card px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-red-50 disabled:opacity-55"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>{t('imagePicker.remove')}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
