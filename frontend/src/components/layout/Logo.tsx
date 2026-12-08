interface LogoMarkProps {
  size?: number;
  /** 'inverse' for dark backgrounds (the sidebar), 'default' for light ones. */
  tone?: 'default' | 'inverse';
}

/** A capsule split in two halves, set on a square tile. */
export function LogoMark({ size = 32, tone = 'default' }: LogoMarkProps) {
  const tile = tone === 'inverse' ? '#F6F4EF' : '#0F302D';
  const left = tone === 'inverse' ? '#0F302D' : '#F6F4EF';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill={tile} />
      <g transform="rotate(-45 16 16)">
        <path d="M16 11.5h-4.5a4.5 4.5 0 0 0 0 9H16z" fill={left} />
        <path d="M16 11.5h4.5a4.5 4.5 0 0 1 0 9H16z" fill="#8FB5A2" />
      </g>
    </svg>
  );
}

export const PRODUCT_NAME = 'Apotheca';
