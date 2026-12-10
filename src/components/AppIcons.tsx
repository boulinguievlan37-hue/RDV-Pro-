import type { ComponentType } from 'react';

export interface AppIconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
  accentColor?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}

export type AppIconComponent = ComponentType<AppIconProps>;

/**
 * Maison avec cœur centré — icône Accueil bicolore (structure currentColor + cœur accent vert RDV Pro).
 */
export function AppHomeHeartIcon({
  size = 20,
  strokeWidth = 1.75,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      {/* Toit marqué aux extrémités arrondies */}
      <path
        d="M2.8 11.4L12 3.6L21.2 11.4"
        stroke={primary}
        strokeWidth={Math.max(strokeWidth + 0.9, 2.5)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Corps de la maison sous le toit */}
      <path
        d="M5.6 11.8L12 6.5L18.4 11.8V19.6C18.4 19.95 18.1 20.25 17.75 20.25H6.25C5.9 20.25 5.6 19.95 5.6 19.6V11.8Z"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cœur plein centré en couleur d'accent */}
      <path
        d="M12 17.6C12 17.6 8.85 15.65 8.85 13.45C8.85 12.42 9.65 11.65 10.62 11.65C11.24 11.65 11.78 11.98 12 12.45C12.22 11.98 12.76 11.65 13.38 11.65C14.35 11.65 15.15 12.42 15.15 13.45C15.15 15.65 12 17.6 12 17.6Z"
        fill={accent}
      />
    </svg>
  );
}

/**
 * Enveloppe arrondie avec rabat courbe bicolore — icône Messages / E-mail.
 */
export function AppEnvelopeIcon({
  size = 20,
  strokeWidth = 1.75,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      <rect
        x="2.5"
        y="4.5"
        width="19"
        height="15"
        rx="2.6"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.4 18.6L9.75 12.55M20.6 18.6L14.25 12.55"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.4 5.4L10.65 11.75C11.42 12.42 12.58 12.42 13.35 11.75L20.6 5.4"
        stroke={accent}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Calendrier bicolore à anneaux, bandeau plein, coin inférieur gauche plié et grille de jours.
 */
export function AppCalendarIcon({
  size = 20,
  strokeWidth = 1.7,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      {/* Cadre principal avec coin inférieur gauche plié */}
      <path
        d="M3 5.8H21V20.5H6.8L3 16.7V5.8Z"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pli du coin inférieur gauche */}
      <path
        d="M3 16.7H6.8V20.5"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bandeau d'en-tête plein en couleur d'accent */}
      <rect x="4" y="6.8" width="16" height="3.2" fill={accent} />
      {/* Deux anneaux supérieurs avec découpe nette */}
      <rect
        x="7.4"
        y="2.7"
        width="1.9"
        height="4.6"
        rx="0.95"
        fill={primary}
        stroke="var(--background, #ffffff)"
        strokeWidth="0.65"
      />
      <rect
        x="14.7"
        y="2.7"
        width="1.9"
        height="4.6"
        rx="0.95"
        fill={primary}
        stroke="var(--background, #ffffff)"
        strokeWidth="0.65"
      />
      {/* Grille de jours (3 rangées de carrés en accent) */}
      {/* Rangée 1 (décalée à droite) */}
      <rect x="9.6" y="11.5" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="12.3" y="11.5" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="15" y="11.5" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="17.7" y="11.5" width="1.7" height="1.7" rx="0.25" fill={accent} />
      {/* Rangée 2 (complète) */}
      <rect x="4.6" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="6.9" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="9.6" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="12.3" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="15" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="17.7" y="14.1" width="1.7" height="1.7" rx="0.25" fill={accent} />
      {/* Rangée 3 */}
      <rect x="9.6" y="16.7" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="12.3" y="16.7" width="1.7" height="1.7" rx="0.25" fill={accent} />
      <rect x="15" y="16.7" width="1.7" height="1.7" rx="0.25" fill={accent} />
    </svg>
  );
}

/**
 * Profil utilisateur bicolore avec engrenage de paramètres en couleur d'accent.
 */
export function AppUserSettingsIcon({
  size = 20,
  strokeWidth = 1.75,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      {/* Tête utilisateur */}
      <circle
        cx="10.4"
        cy="6.6"
        r="3.8"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Épaule gauche arrondie s'arrêtant devant l'engrenage */}
      <path
        d="M11.6 13.4H8.6A5.6 5.6 0 0 0 3 19C3 19.65 3.55 20.15 4.2 20.15H11.5"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Engrenage 8 dents en bas à droite (couleur d'accent) */}
      <path
        d="M16.25 12.15H17.95L18.28 13.45C18.62 13.58 18.93 13.76 19.22 13.98L20.48 13.52L21.33 14.98L20.28 15.84C20.34 16.19 20.34 16.56 20.28 16.91L21.33 17.77L20.48 19.23L19.22 18.77C18.93 18.99 18.62 19.17 18.28 19.3L17.95 20.6H16.25L15.92 19.3C15.58 19.17 15.27 18.99 14.98 18.77L13.72 19.23L12.87 17.77L13.92 16.91C13.86 16.56 13.86 16.19 13.92 15.84L12.87 14.98L13.72 13.52L14.98 13.98C15.27 13.76 15.58 13.58 15.92 13.45L16.25 12.15Z"
        stroke={accent}
        strokeWidth={Math.max(strokeWidth - 0.15, 1.45)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="17.1"
        cy="16.38"
        r="1.55"
        stroke={accent}
        strokeWidth={Math.max(strokeWidth - 0.15, 1.45)}
      />
    </svg>
  );
}

/**
 * Immeuble symétrique bicolore à 3 corps avec fenêtres, doubles portes et étages latéraux en accent.
 */
export function AppCompanyBuildingIcon({
  size = 20,
  strokeWidth = 1.65,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      {/* Socle inférieur */}
      <rect
        x="2.5"
        y="19.5"
        width="19"
        height="1.8"
        rx="0.5"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {/* Tour centrale */}
      <path
        d="M8 19.5V3.4H16V19.5"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Contours des ailes latérales */}
      <path
        d="M3.6 19.5V8.6H8M20.4 19.5V8.6H16"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Lignes d'étages des ailes en couleur d'accent */}
      <path
        d="M3.6 11.4H8M3.6 14.1H8M3.6 16.8H8M16 11.4H20.4M16 14.1H20.4M16 16.8H20.4"
        stroke={accent}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 2x3 fenêtres de la tour centrale en couleur d'accent */}
      <rect x="9.4" y="4.9" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      <rect x="12.7" y="4.9" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      <rect x="9.4" y="8.0" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      <rect x="12.7" y="8.0" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      <rect x="9.4" y="11.1" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      <rect x="12.7" y="11.1" width="1.9" height="1.9" stroke={accent} strokeWidth={Math.max(strokeWidth - 0.3, 1.25)} />
      {/* Doubles portes d'entrée en couleur d'accent */}
      <path
        d="M9.8 19.5V14.7H14.2V19.5M12 14.7V19.5"
        stroke={accent}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Icône Planning financier bicolore — consultant pointant vers une courbe de croissance, barres montantes et pièce $.
 */
export function AppFinancialPlanningIcon({
  size = 20,
  strokeWidth = 1.65,
  className = '',
  accentColor,
  'aria-hidden': ariaHidden = true,
}: AppIconProps) {
  const primary = 'var(--icon-primary, currentColor)';
  const accent = accentColor ?? 'var(--icon-accent, #2f6f1d)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      {/* Tête du consultant / planificateur */}
      <circle
        cx="6.1"
        cy="5.4"
        r="2"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Épaules, bras gauche et bras droit pointant vers la croissance */}
      <path
        d="M3.4 14.3V10.7C3.4 9.35 4.4 8.6 5.8 8.6H7.25C8.1 8.6 8.9 8.15 9.65 7.35L11.2 5.7"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Silhouette verticale du corps / jambes */}
      <path
        d="M4.9 12.2V20.4M7.5 10.6V20.4"
        stroke={primary}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 3 barres croissantes de planification */}
      <rect
        x="10.4"
        y="16.5"
        width="2.4"
        height="3.9"
        rx="0.45"
        stroke={primary}
        strokeWidth={Math.max(strokeWidth - 0.1, 1.45)}
        strokeLinejoin="round"
      />
      <rect
        x="14.1"
        y="14.1"
        width="2.4"
        height="6.3"
        rx="0.45"
        stroke={primary}
        strokeWidth={Math.max(strokeWidth - 0.1, 1.45)}
        strokeLinejoin="round"
      />
      <rect
        x="17.8"
        y="11.5"
        width="2.4"
        height="8.9"
        rx="0.45"
        stroke={primary}
        strokeWidth={Math.max(strokeWidth - 0.1, 1.45)}
        strokeLinejoin="round"
      />
      {/* Flèche de progression ascendante en couleur d'accent */}
      <path
        d="M9.8 13.7C11.7 13.1 13.1 11.7 14 9.4"
        stroke={accent}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 9.8L14.1 9.2L14.6 11.1"
        stroke={accent}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pièce / Cercle financier avec symbole $ en couleur d'accent */}
      <circle
        cx="17.8"
        cy="5.8"
        r="3.4"
        stroke={accent}
        strokeWidth={Math.max(strokeWidth - 0.1, 1.45)}
      />
      <path
        d="M17.8 3.65V7.95M18.85 4.6C18.85 4.18 18.38 3.92 17.8 3.92C17.2 3.92 16.75 4.22 16.75 4.65C16.75 5.12 17.22 5.34 17.8 5.5C18.38 5.66 18.88 5.9 18.88 6.42C18.88 6.92 18.4 7.22 17.8 7.22C17.18 7.22 16.7 6.92 16.7 6.5"
        stroke={accent}
        strokeWidth={Math.max(strokeWidth - 0.35, 1.25)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
