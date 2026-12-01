// Little stained-glass medallions for the charms, and a few UI glyphs.
import type { ReactElement } from 'react';
import type { CharmId } from '../engine/charms';
import { CHARMS } from '../engine/charms';

const G: Record<CharmId, ReactElement> = {
  twin: (
    <>
      <circle cx="13" cy="17" r="5" />
      <circle cx="21" cy="12" r="4" opacity="0.75" />
    </>
  ),
  diamond: <path d="M16 6 L24 15 L16 26 L8 15 Z" />,
  kin: (
    <>
      <circle cx="8.5" cy="22" r="3" />
      <circle cx="23.5" cy="10" r="3" />
      <path d="M11 20 L16 15 L14.5 18 L21 12" fill="none" strokeWidth="2.2" />
    </>
  ),
  prism: (
    <>
      <path d="M13 8 L21 22 L5 22 Z" />
      <path d="M17 15 L27 12 M17.5 16 L27 16 M18 17 L27 20" fill="none" strokeWidth="1.6" />
    </>
  ),
  iron: (
    <>
      <circle cx="16" cy="16" r="8" fill="none" strokeWidth="3.5" />
      <circle cx="16" cy="16" r="3.5" />
    </>
  ),
  rain: (
    <>
      <path d="M9 7 L12 12 L6 12 Z" />
      <path d="M18 11 L21 16 L15 16 Z" />
      <path d="M12 19 L15 24 L9 24 Z" />
      <path d="M23 20 L26 25 L20 25 Z" />
    </>
  ),
  springs: <path d="M8 24 L24 24 M10 21 L22 18 L10 15 L22 12 L10 9" fill="none" strokeWidth="2.2" strokeLinejoin="round" />,
  fire: <path d="M16 5 L18.5 12 L26 11 L20 16 L24 23 L16.5 19 L10 25 L12 17 L6 12 L13.5 12 Z" />,
  big: <circle cx="16" cy="16" r="9.5" />,
  bell: (
    <>
      <path d="M9 21 C9 12 11 8 16 8 C21 8 23 12 23 21 Z" />
      <circle cx="16" cy="23.5" r="2" />
    </>
  ),
  gold: (
    <>
      <circle cx="16" cy="16" r="8.5" />
      <path d="M16 11 L17.4 14.6 L21 14.8 L18.2 17.1 L19.2 20.6 L16 18.6 L12.8 20.6 L13.8 17.1 L11 14.8 L14.6 14.6 Z" fill="#fff6d6" />
    </>
  ),
  handful: (
    <>
      <circle cx="11" cy="19" r="4" />
      <circle cx="21" cy="19" r="4" />
      <circle cx="16" cy="11.5" r="4" />
    </>
  ),
  lantern: (
    <>
      <path d="M12 9 L20 9 L22 13 L22 22 L20 25 L12 25 L10 22 L10 13 Z" />
      <path d="M14 6 L18 6" fill="none" strokeWidth="2" />
      <circle cx="16" cy="17" r="3" fill="#fff6d6" />
    </>
  ),
  sight: (
    <>
      <path d="M5 16 C9 9 23 9 27 16 C23 23 9 23 5 16 Z" fill="none" strokeWidth="2" />
      <circle cx="16" cy="16" r="3.8" />
    </>
  ),
};

export function CharmIcon({ id, size = 44, level = 0 }: { id: CharmId; size?: number; level?: number }) {
  const c = CHARMS[id];
  return (
    <svg className="charm-icon" width={size} height={level > 0 ? size * (37 / 32) : size} viewBox={level > 0 ? '0 0 32 37' : '0 0 32 32'} aria-hidden="true">
      <defs>
        <radialGradient id={`cg-${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.45" stopColor={c.color} stopOpacity="0.95" />
          <stop offset="1" stopColor={c.color} stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="15" fill={`url(#cg-${id})`} stroke="#150f1e" strokeWidth="2" />
      <g fill="#2a1838" stroke="#2a1838" strokeLinecap="round">
        {G[id]}
      </g>
      {level > 0 &&
        Array.from({ length: 3 }, (_, i) => (
          <circle key={i} cx={10 + i * 6} cy="34.2" r="2.2" fill={i < level ? '#ffe9a8' : 'rgba(255,255,255,0.14)'} stroke="#150f1e" strokeWidth="0.8" />
        ))}
    </svg>
  );
}

export function SparkleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 0 L9.6 6.4 L16 8 L9.6 9.6 L8 16 L6.4 9.6 L0 8 L6.4 6.4 Z" fill="#ffe4ad" />
    </svg>
  );
}
