import type { ReactNode } from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

function SvgBase({
  size = 20,
  className = '',
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ? `icon ${className}` : 'icon'}
    >
      {children}
    </svg>
  );
}

export function IconPaw({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12 13c-2.6 0-4.6 1.7-4.6 4.1 0 1.7 1.3 2.9 2.9 2.9.8 0 1.2-.3 1.7-.3s.9.3 1.7.3c1.6 0 2.9-1.2 2.9-2.9C16.6 14.7 14.6 13 12 13Z" />
      <circle cx="6.2" cy="11.2" r="1.65" />
      <circle cx="9.6" cy="7.3" r="1.65" />
      <circle cx="14.4" cy="7.3" r="1.65" />
      <circle cx="17.8" cy="11.2" r="1.65" />
    </SvgBase>
  );
}

export function IconHome({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-5.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V21h3.5a1 1 0 0 0 1-1V9.5" />
    </SvgBase>
  );
}

export function IconHeart({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M19.5 13.1 12 20.5l-7.5-7.4a4.9 4.9 0 0 1 6.9-7l.6.6.6-.6a4.9 4.9 0 0 1 6.9 7Z" />
    </SvgBase>
  );
}

export function IconBook({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z" />
      <path d="M9 8h7" />
      <path d="M9 12h5" />
    </SvgBase>
  );
}

export function IconCompass({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
    </SvgBase>
  );
}

export function IconChart({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M3 20h18" />
      <rect x="5.5" y="11" width="3" height="6" rx="0.8" />
      <rect x="10.5" y="7" width="3" height="10" rx="0.8" />
      <rect x="15.5" y="4" width="3" height="13" rx="0.8" />
    </SvgBase>
  );
}

export function IconPlay({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="currentColor" />
    </SvgBase>
  );
}

export function IconPause({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <rect x="6.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="3.5" height="14" rx="1" fill="currentColor" />
    </SvgBase>
  );
}

export function IconRotateCcw({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3.5V8h4.5" />
    </SvgBase>
  );
}

export function IconCheck({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polyline points="5 12.5 9.8 17.3 19 7.5" />
    </SvgBase>
  );
}

export function IconCheckCircle({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="8.5 12.4 11 14.9 15.8 9.6" />
    </SvgBase>
  );
}

export function IconPlus({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </SvgBase>
  );
}

export function IconEdit({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </SvgBase>
  );
}

export function IconTrash({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </SvgBase>
  );
}

export function IconClose({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </SvgBase>
  );
}

export function IconChevronRight({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polyline points="9 6 15 12 9 18" />
    </SvgBase>
  );
}

export function IconChevronLeft({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polyline points="15 6 9 12 15 18" />
    </SvgBase>
  );
}

export function IconChevronDown({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polyline points="6 9 12 15 18 9" />
    </SvgBase>
  );
}

export function IconVolume({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </SvgBase>
  );
}

export function IconVolumeOff({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5" />
      <path d="m16 9 5 6" />
      <path d="m21 9-5 6" />
    </SvgBase>
  );
}

export function IconFlame({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12.2 3c.5 2.8-1.4 4.7-2.8 6.4-1.2 1.5-2.4 3-2.4 5.1A5 5 0 0 0 12 20a5 5 0 0 0 5-5c0-3.3-2.1-5.5-2.8-8.2-.4 1.2-1.4 2-2.2 2.4.4-2 .5-4.1.2-6.2Z" />
    </SvgBase>
  );
}

export function IconClock({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </SvgBase>
  );
}

export function IconTarget({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </SvgBase>
  );
}

export function IconSparkles({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3Z" />
      <path d="M18.5 16.5v3" />
      <path d="M17 18h3" />
    </SvgBase>
  );
}

export function IconDownload({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12 4v11" />
      <polyline points="7.5 10.5 12 15 16.5 10.5" />
      <path d="M4 18.5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1" />
    </SvgBase>
  );
}

export function IconUpload({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M12 15V4" />
      <polyline points="7.5 8.5 12 4 16.5 8.5" />
      <path d="M4 18.5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1" />
    </SvgBase>
  );
}

export function IconSearch({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </SvgBase>
  );
}

export function IconAlert({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M10.3 3.9 2.4 17.5A1.8 1.8 0 0 0 4 20h16a1.8 1.8 0 0 0 1.6-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9.5v4" />
      <circle cx="12" cy="16.5" r="0.6" fill="currentColor" />
    </SvgBase>
  );
}

export function IconCamera({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M4 8.5A2 2 0 0 1 6 6.5h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z" />
      <circle cx="12" cy="13" r="3.2" />
    </SvgBase>
  );
}

export function IconAward({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <circle cx="12" cy="9" r="5.5" />
      <path d="m9 14-1 7 4-2 4 2-1-7" />
    </SvgBase>
  );
}

export function IconSliders({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <path d="M4 7h16" />
      <circle cx="9" cy="7" r="2" fill="var(--bg-surface, #FFFEFA)" />
      <path d="M4 12h16" />
      <circle cx="15" cy="12" r="2" fill="var(--bg-surface, #FFFEFA)" />
      <path d="M4 17h16" />
      <circle cx="10" cy="17" r="2" fill="var(--bg-surface, #FFFEFA)" />
    </SvgBase>
  );
}

export function IconClicker({ size = 20, className = '' }: IconProps) {
  return (
    <SvgBase size={size} className={className}>
      <rect x="6.5" y="7.5" width="11" height="13.5" rx="4" />
      <circle cx="12" cy="13.5" r="2.5" />
      <path d="M8 4.2a6 6 0 0 1 8 0" />
      <path d="M10 2.5a3.5 3.5 0 0 1 4 0" />
    </SvgBase>
  );
}
