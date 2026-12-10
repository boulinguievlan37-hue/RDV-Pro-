import { useId } from 'react';

export function RdvProLogoIcon({
  size = 40,
  variant = 'mint',
}: {
  size?: number;
  variant?: 'mint' | 'inverted' | 'splash';
}) {
  const maskId = useId();
  const calendarColor = variant === 'inverted' ? '#ffffff' : '#267213';
  const accentColor = '#7be328';
  const handsColor = '#141814';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="64" height="64" fill="white" />
          <circle cx="46.5" cy="45.5" r="13" fill="black" />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`}>
        {/* Two top rounded binding pill tabs */}
        <rect x="20" y="7.5" width="5.2" height="10.5" rx="2.6" fill={calendarColor} />
        <rect x="36.8" y="7.5" width="5.2" height="10.5" rx="2.6" fill={calendarColor} />

        {/* Outer rounded green calendar frame */}
        <rect
          x="9"
          y="12.5"
          width="44"
          height="40"
          rx="8.5"
          stroke={calendarColor}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />

        {/* Horizontal header bar */}
        <path d="M10.5 23.5H51.5" stroke={calendarColor} strokeWidth="3.8" strokeLinecap="round" />

        {/* 2 rows of bright lime rounded day squares */}
        <rect x="17" y="29" width="6.5" height="6" rx="1.6" fill={accentColor} />
        <rect x="27.5" y="29" width="6.5" height="6" rx="1.6" fill={accentColor} />
        <rect x="38" y="29" width="6.5" height="6" rx="1.6" fill={accentColor} />

        <rect x="17" y="38.5" width="6.5" height="6" rx="1.6" fill={accentColor} />
        <rect x="27.5" y="38.5" width="6.5" height="6" rx="1.6" fill={accentColor} />
        <rect x="38" y="38.5" width="6.5" height="6" rx="1.6" fill={accentColor} />
      </g>

      {/* Overlapping solid bright lime clock badge with crisp dark hands */}
      <circle cx="46.5" cy="45.5" r="10.5" fill={accentColor} />
      <path
        d="M45.2 39.8L46.3 46.1L50.8 48.7"
        stroke={handsColor}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RdvProSplashIcon({ size = 84 }: { size?: number }) {
  return <RdvProLogoIcon size={size} variant="splash" />;
}

export function RdvProBrandMark({
  size = 'lg',
  variant = 'splash',
}: {
  size?: 'md' | 'lg';
  variant?: 'framed' | 'splash';
}) {
  const iconSize = size === 'lg' ? 84 : 62;
  const textClass =
    size === 'lg'
      ? 'mt-4 text-[32px] sm:text-4xl font-extrabold tracking-tight'
      : 'mt-3 text-2xl font-extrabold tracking-tight';

  return (
    <div className="flex flex-col items-center select-none" data-variant={variant}>
      <RdvProLogoIcon size={iconSize} variant={variant === 'splash' ? 'splash' : 'mint'} />
      <span className={`font-sans ${textClass} leading-none text-[#141814] dark:text-[#eef5ec]`}>
        RDV <span className="text-[#267213] dark:text-[#7be328]">PRO</span>
      </span>
    </div>
  );
}

/**
 * Glowing lime-mint AI robot orb with crisp monoline bot icon.
 */
export function RdvProAiBotOrb({
  size = 'lg',
}: {
  size?: 'sm' | 'md' | 'lg';
}) {
  const outerClass =
    size === 'sm'
      ? 'size-9 p-1'
      : size === 'md'
        ? 'size-16 p-2'
        : 'size-32 p-3.5';
  const middleClass =
    size === 'sm'
      ? 'size-full p-0.5'
      : size === 'md'
        ? 'size-full p-1.5'
        : 'size-full p-3';
  const botSize = size === 'sm' ? 18 : size === 'md' ? 28 : 50;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#a3eb58]/22 ring-1 ring-[#a3eb58]/40 ${outerClass}`}
      aria-hidden="true"
    >
      <div
        className={`flex items-center justify-center rounded-full bg-[#a3eb58]/45 ${middleClass}`}
      >
        <div className="flex size-full items-center justify-center rounded-full bg-[#a3eb58] shadow-sm">
          <svg
            width={botSize}
            height={botSize}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Monoline antenna */}
            <path
              d="M24 12.5V7.5"
              stroke="#181b18"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle
              cx="24"
              cy="6"
              r="2.2"
              stroke="#181b18"
              strokeWidth="2.4"
              fill="#a3eb58"
            />
            {/* Monoline side ears */}
            <path
              d="M7.5 22.5V27.5M40.5 22.5V27.5"
              stroke="#181b18"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Monoline rounded bot head */}
            <rect
              x="11"
              y="13"
              width="26"
              height="22"
              rx="8"
              stroke="#181b18"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Eyes */}
            <path
              d="M19 22V24.5M29 22V24.5"
              stroke="#181b18"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Friendly monoline smile */}
            <path
              d="M20.5 29.2C21.8 30.6 26.2 30.6 27.5 29.2"
              stroke="#181b18"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
