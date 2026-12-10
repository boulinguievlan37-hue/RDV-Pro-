import { useEffect, useState } from 'react';
import { AppCompanyBuildingIcon, AppUserSettingsIcon } from './AppIcons.tsx';
import { isValidAvatarImageUrl } from '../lib/imageUpload.ts';

export function AvatarMedia({
  src,
  alt,
  kind = 'user',
  sizeClass = 'size-10',
  roundedClass = 'rounded-full',
  iconSize = 18,
  fallbackClassName,
}: {
  src?: string | null;
  alt: string;
  kind?: 'user' | 'company';
  sizeClass?: string;
  roundedClass?: string;
  iconSize?: number;
  fallbackClassName?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const validSrc = isValidAvatarImageUrl(src) ? src : null;

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (validSrc && !imgError) {
    return (
      <img
        src={validSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} ${roundedClass} shrink-0 border border-border/80 bg-white object-cover`}
      />
    );
  }

  const defaultFallback =
    kind === 'company'
      ? 'bg-[#e8f0e4] text-[#181b18] [--icon-accent:#2f6f1d]'
      : 'bg-[#edf9df] text-[#181b18] [--icon-accent:#2f6f1d]';

  return (
    <span
      role="img"
      aria-label={alt}
      className={`grid ${sizeClass} ${roundedClass} shrink-0 place-items-center ${
        fallbackClassName ?? defaultFallback
      }`}
    >
      {kind === 'company' ? (
        <AppCompanyBuildingIcon size={iconSize} aria-hidden={true} />
      ) : (
        <AppUserSettingsIcon size={iconSize} aria-hidden={true} />
      )}
    </span>
  );
}
