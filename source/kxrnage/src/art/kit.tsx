// The engraving kit: inks, hatch patterns, and the pieces figures are cut from. Everything is
// drawn in a 100 × 80 box (the card's picture window), black ink on bone paper, with blood red
// as the only colour. Shading is hatching; highlights are white "gouges" cut into the black.
import type { ReactNode } from 'react';

export const INK = '#17120f';
export const PAPER = '#ebe0c6';
export const RED = '#a4141c';
export const RED_DARK = '#6e0d12';

/** One shared set of patterns, mounted once at the top of the page. */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <pattern id="kx-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="2.4" stroke={INK} strokeWidth="0.9" />
        </pattern>
        <pattern id="kx-hatch-light" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.55" />
        </pattern>
        <pattern id="kx-cross" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="2.4" stroke={INK} strokeWidth="0.85" />
          <line x1="0" y1="0" x2="2.4" y2="0" stroke={INK} strokeWidth="0.85" />
        </pattern>
        <pattern id="kx-hlines" width="3" height="2.2" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1" x2="3" y2="1" stroke={INK} strokeWidth="0.6" />
        </pattern>
        <pattern id="kx-vlines" width="2.2" height="3" patternUnits="userSpaceOnUse">
          <line x1="1" y1="0" x2="1" y2="3" stroke={INK} strokeWidth="0.6" />
        </pattern>
        <pattern id="kx-red-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="2.4" stroke={RED} strokeWidth="1" />
        </pattern>
        <pattern id="kx-dots" width="2.6" height="2.6" patternUnits="userSpaceOnUse">
          <circle cx="1.3" cy="1.3" r="0.45" fill={INK} />
        </pattern>
        <radialGradient id="kx-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={RED} stopOpacity="0.55" />
          <stop offset="1" stopColor={RED} stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export const hatch = 'url(#kx-hatch)';
export const hatchLight = 'url(#kx-hatch-light)';
export const cross = 'url(#kx-cross)';
export const hlines = 'url(#kx-hlines)';
export const vlines = 'url(#kx-vlines)';
export const redHatch = 'url(#kx-red-hatch)';
export const dots = 'url(#kx-dots)';

// ---------------------------------------------------------------- strokes

export const Ink = ({ d, w = 0 }: { d: string; w?: number }) => <path d={d} fill={INK} stroke={INK} strokeWidth={w} strokeLinejoin="round" />;
export const Line = ({ d, w = 1.2, c = INK }: { d: string; w?: number; c?: string }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
export const Gouge = ({ d, w = 0.9 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={PAPER} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
export const Shade = ({ d, fill = hatch, w = 1.1 }: { d: string; fill?: string; w?: number }) => <path d={d} fill={fill} stroke={INK} strokeWidth={w} strokeLinejoin="round" />;
export const Blank = ({ d, w = 1.2 }: { d: string; w?: number }) => <path d={d} fill={PAPER} stroke={INK} strokeWidth={w} strokeLinejoin="round" />;
export const Red = ({ d, w = 0 }: { d: string; w?: number }) => <path d={d} fill={RED} stroke={RED_DARK} strokeWidth={w} strokeLinejoin="round" />;

// ---------------------------------------------------------------- backgrounds

export function Backdrop({ kind }: { kind?: string }): ReactNode {
  switch (kind) {
    case 'rays':
      return (
        <g opacity="0.55">
          {Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2;
            return <line key={i} x1="50" y1="34" x2={50 + Math.cos(a) * 90} y2={34 + Math.sin(a) * 90} stroke={INK} strokeWidth={i % 2 ? 0.35 : 0.8} />;
          })}
        </g>
      );
    case 'water':
      return (
        <g opacity="0.6">
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M -5 ${44 + i * 3} q 6 -2 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0`} fill="none" stroke={INK} strokeWidth={0.5 + (i / 14) * 0.6} />
          ))}
        </g>
      );
    case 'fire':
      return (
        <g opacity="0.5">
          {Array.from({ length: 11 }, (_, i) => {
            const x = i * 10 - 2;
            const h = 26 + ((i * 37) % 17);
            return <path key={i} d={`M ${x} 82 C ${x - 4} ${82 - h * 0.5}, ${x + 6} ${82 - h * 0.7}, ${x + 2} ${82 - h} C ${x + 9} ${82 - h * 0.6}, ${x + 8} ${82 - h * 0.3}, ${x + 6} 82 Z`} fill={hatch} stroke={INK} strokeWidth="0.5" />;
          })}
        </g>
      );
    case 'bars':
      return (
        <g opacity="0.5">
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={4 + i * 11.5} y="-2" width="3.2" height="90" fill={hatch} stroke={INK} strokeWidth="0.4" />
          ))}
          <rect x="-2" y="8" width="110" height="3" fill={INK} opacity="0.7" />
        </g>
      );
    case 'grid':
      return (
        <g opacity="0.35">
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`v${i}`} x1={i * 10} y1="0" x2={i * 10} y2="80" stroke={INK} strokeWidth="0.35" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 10} x2="100" y2={i * 10} stroke={INK} strokeWidth="0.35" />
          ))}
          <path d="M 0 60 L 12 52 L 22 56 L 34 40 L 46 46 L 58 28 L 70 34 L 82 18 L 100 22" fill="none" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    case 'stars':
      return (
        <g opacity="0.7">
          {Array.from({ length: 26 }, (_, i) => {
            const x = (i * 53) % 100;
            const y = (i * 29) % 60;
            const r = i % 5 === 0 ? 1.3 : 0.6;
            return <circle key={i} cx={x} cy={y} r={r} fill={INK} />;
          })}
        </g>
      );
    case 'arch':
      return (
        <g opacity="0.55">
          <path d="M 14 82 L 14 34 Q 14 6 50 4 Q 86 6 86 34 L 86 82" fill="none" stroke={INK} strokeWidth="2.2" />
          <path d="M 20 82 L 20 35 Q 20 12 50 10 Q 80 12 80 35 L 80 82" fill="none" stroke={INK} strokeWidth="0.6" />
          <path d="M 0 0 H 100 V 82 H 86 L 86 34 Q 86 6 50 4 Q 14 6 14 34 L 14 82 H 0 Z" fill={hatchLight} />
        </g>
      );
    case 'moon':
      return (
        <g opacity="0.7">
          <circle cx="76" cy="18" r="11" fill={PAPER} stroke={INK} strokeWidth="0.8" />
          <circle cx="81" cy="15" r="10" fill={hatchLight} />
        </g>
      );
    default:
      return null;
  }
}

/** The ground line figures stand on: a few strokes of shadow. */
export const Ground = ({ y = 76, w = 30, x = 50 }: { y?: number; w?: number; x?: number }) => (
  <g>
    <ellipse cx={x} cy={y} rx={w} ry="2.6" fill={hatch} />
    <line x1={x - w - 6} y1={y + 2} x2={x + w + 6} y2={y + 2} stroke={INK} strokeWidth="0.5" />
  </g>
);

// ---------------------------------------------------------------- figures

export type HeadKind = 'face' | 'skull' | 'blank' | 'hair' | 'old' | 'charred' | 'veil';

export function Head({ x = 50, y = 20, s = 1, kind = 'face', red }: { x?: number; y?: number; s?: number; kind?: HeadKind; red?: string }) {
  const rx = 6.6 * s;
  const ry = 8 * s;
  const eye = red === 'eyes' ? RED : INK;
  switch (kind) {
    case 'skull':
      return (
        <g>
          <path d={`M ${x - rx} ${y} Q ${x - rx} ${y - ry * 1.1} ${x} ${y - ry * 1.1} Q ${x + rx} ${y - ry * 1.1} ${x + rx} ${y} Q ${x + rx} ${y + ry * 0.5} ${x + rx * 0.55} ${y + ry * 0.62} L ${x + rx * 0.5} ${y + ry} L ${x - rx * 0.5} ${y + ry} L ${x - rx * 0.55} ${y + ry * 0.62} Q ${x - rx} ${y + ry * 0.5} ${x - rx} ${y} Z`} fill={PAPER} stroke={INK} strokeWidth="1.3" />
          <ellipse cx={x - rx * 0.42} cy={y - ry * 0.05} rx={rx * 0.3} ry={ry * 0.24} fill={eye} />
          <ellipse cx={x + rx * 0.42} cy={y - ry * 0.05} rx={rx * 0.3} ry={ry * 0.24} fill={eye} />
          <path d={`M ${x} ${y + ry * 0.22} l ${-rx * 0.14} ${ry * 0.24} h ${rx * 0.28} Z`} fill={INK} />
          {[-0.3, -0.1, 0.1, 0.3].map((k) => (
            <line key={k} x1={x + rx * k} y1={y + ry * 0.66} x2={x + rx * k} y2={y + ry * 0.98} stroke={INK} strokeWidth="0.6" />
          ))}
          <path d={`M ${x + rx * 0.5} ${y - ry * 0.8} q ${rx * 0.3} ${ry * 0.3} ${rx * 0.38} ${ry * 0.7}`} fill="none" stroke={INK} strokeWidth="0.5" />
        </g>
      );
    case 'blank':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={PAPER} stroke={INK} strokeWidth="1.3" />
          <path d={`M ${x + rx * 0.25} ${y - ry} A ${rx} ${ry} 0 0 1 ${x + rx * 0.25} ${y + ry} A ${rx * 0.75} ${ry} 0 0 0 ${x + rx * 0.25} ${y - ry}`} fill={hatch} />
        </g>
      );
    case 'charred':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={cross} stroke={INK} strokeWidth="1.3" />
          <circle cx={x - rx * 0.38} cy={y - ry * 0.05} r={1.3 * s} fill={RED} />
          <circle cx={x + rx * 0.38} cy={y - ry * 0.05} r={1.3 * s} fill={RED} />
          <path d={`M ${x - rx * 0.35} ${y + ry * 0.45} q ${rx * 0.35} ${ry * 0.2} ${rx * 0.7} 0`} fill="none" stroke={PAPER} strokeWidth="0.9" />
        </g>
      );
    case 'hair':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={PAPER} stroke={INK} strokeWidth="1.3" />
          <path d={`M ${x - rx * 1.1} ${y + ry * 1.4} Q ${x - rx * 1.2} ${y - ry * 1.2} ${x} ${y - ry * 1.15} Q ${x + rx * 1.2} ${y - ry * 1.2} ${x + rx * 1.1} ${y + ry * 1.4} L ${x + rx * 0.55} ${y + ry * 1.2} L ${x + rx * 0.3} ${y + ry * 1.5} L ${x} ${y + ry * 1.1} L ${x - rx * 0.35} ${y + ry * 1.5} L ${x - rx * 0.6} ${y + ry * 1.15} Z`} fill={INK} />
          {[-0.6, -0.25, 0.1, 0.45].map((k) => (
            <path key={k} d={`M ${x + rx * k} ${y - ry * 0.9} q ${rx * 0.15} ${ry} ${rx * 0.05} ${ry * 2.1}`} fill="none" stroke={PAPER} strokeWidth="0.55" />
          ))}
          {red === 'lips' && <ellipse cx={x + rx * 0.05} cy={y + ry * 0.55} rx={rx * 0.28} ry={ry * 0.12} fill={RED} />}
        </g>
      );
    case 'veil':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={PAPER} stroke={INK} strokeWidth="1.2" />
          <path d={`M ${x - rx * 1.6} ${y + ry * 2.4} Q ${x - rx * 1.3} ${y - ry * 1.4} ${x} ${y - ry * 1.3} Q ${x + rx * 1.3} ${y - ry * 1.4} ${x + rx * 1.6} ${y + ry * 2.4} Z`} fill={red === 'veil' ? redHatch : hatch} stroke={red === 'veil' ? RED_DARK : INK} strokeWidth="0.8" />
          <circle cx={x - rx * 0.35} cy={y} r={0.9 * s} fill={INK} />
          <circle cx={x + rx * 0.35} cy={y} r={0.9 * s} fill={INK} />
        </g>
      );
    case 'old':
    case 'face':
    default:
      return (
        <g>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={PAPER} stroke={INK} strokeWidth="1.3" />
          {kind === 'old' ? (
            <>
              <path d={`M ${x - rx * 0.95} ${y - ry * 0.1} Q ${x - rx} ${y - ry * 0.9} ${x - rx * 0.4} ${y - ry * 0.95}`} fill="none" stroke={INK} strokeWidth="0.6" />
              <path d={`M ${x - rx * 0.5} ${y - ry * 0.45} h ${rx * 0.3} M ${x + rx * 0.2} ${y - ry * 0.45} h ${rx * 0.3}`} stroke={INK} strokeWidth="0.5" />
            </>
          ) : (
            <path d={`M ${x - rx * 1.02} ${y - ry * 0.25} Q ${x - rx * 0.9} ${y - ry * 1.15} ${x} ${y - ry * 1.05} Q ${x + rx * 0.95} ${y - ry * 1.15} ${x + rx * 1.02} ${y - ry * 0.25} Q ${x + rx * 0.4} ${y - ry * 0.75} ${x - rx * 1.02} ${y - ry * 0.25} Z`} fill={INK} />
          )}
          <ellipse cx={x - rx * 0.4} cy={y} rx={rx * 0.16} ry={ry * 0.1} fill={red === 'eyes' ? RED : INK} />
          <ellipse cx={x + rx * 0.4} cy={y} rx={rx * 0.16} ry={ry * 0.1} fill={red === 'eyes' ? RED : INK} />
          <path d={`M ${x} ${y + ry * 0.05} l ${-rx * 0.12} ${ry * 0.32} h ${rx * 0.22}`} fill="none" stroke={INK} strokeWidth="0.6" />
          <path d={`M ${x - rx * 0.32} ${y + ry * 0.55} q ${rx * 0.32} ${ry * 0.08} ${rx * 0.64} 0`} fill="none" stroke={INK} strokeWidth="0.75" />
          <path d={`M ${x + rx * 0.55} ${y - ry * 0.5} q ${rx * 0.35} ${ry * 0.6} ${rx * 0.25} ${ry * 1.2}`} fill="none" stroke={INK} strokeWidth="0.5" opacity="0.8" />
        </g>
      );
  }
}

export type Coat = 'suit' | 'coat' | 'apron' | 'robe' | 'dress' | 'rags' | 'jacket' | 'cardigan' | 'bones';

/** A standing figure (head, body, arms, legs), cut in the same hand every time. */
export function Figure({
  x = 50,
  s = 1,
  coat = 'suit',
  head = 'face',
  hat,
  red,
  arms = 'down',
  legs = 'stand',
  children,
}: {
  x?: number;
  s?: number;
  coat?: Coat;
  head?: HeadKind;
  hat?: 'fedora' | 'cap' | 'halo' | 'peaked' | 'none';
  red?: string;
  arms?: 'down' | 'up' | 'out' | 'hold' | 'swing';
  legs?: 'stand' | 'run' | 'robe';
  children?: ReactNode;
}) {
  const T = (px: number, py: number) => `${x + (px - 50) * s} ${76 - (76 - py) * s}`;
  const body =
    coat === 'coat' || coat === 'robe' || coat === 'dress'
      ? `M ${T(37, 33)} L ${T(63, 33)} L ${T(68, 70)} L ${T(32, 70)} Z`
      : coat === 'apron'
        ? `M ${T(37, 33)} L ${T(63, 33)} L ${T(62, 58)} L ${T(38, 58)} Z`
        : `M ${T(37, 33)} L ${T(63, 33)} L ${T(61, 57)} L ${T(39, 57)} Z`;
  const fill = coat === 'jacket' ? (red === 'jacket' ? RED : hatch) : coat === 'cardigan' ? hlines : coat === 'rags' ? cross : coat === 'bones' ? PAPER : INK;
  const armPath = (side: -1 | 1) => {
    const sx = 50 + side * 13;
    switch (arms) {
      case 'up':
        return `M ${T(sx, 34)} L ${T(sx + side * 9, 10)} L ${T(sx + side * 4, 9)} L ${T(sx - side * 3, 35)} Z`;
      case 'out':
        return `M ${T(sx, 34)} L ${T(sx + side * 17, 40)} L ${T(sx + side * 17, 45)} L ${T(sx - side * 1, 41)} Z`;
      case 'hold':
        return side < 0 ? `M ${T(sx, 34)} L ${T(sx - 3, 50)} L ${T(sx + 9, 52)} L ${T(sx + 9, 47)} L ${T(sx + 3, 46)} L ${T(sx + 4, 36)} Z` : `M ${T(sx, 34)} L ${T(sx + 4, 56)} L ${T(sx - 1, 57)} L ${T(sx - 4, 36)} Z`;
      case 'swing':
        return side < 0 ? `M ${T(sx, 34)} L ${T(sx - 10, 48)} L ${T(sx - 7, 51)} L ${T(sx + 3, 38)} Z` : `M ${T(sx, 34)} L ${T(sx + 9, 44)} L ${T(sx + 12, 41)} L ${T(sx + 3, 33)} Z`;
      default:
        return `M ${T(sx, 34)} L ${T(sx + side * 3, 57)} L ${T(sx - side * 2, 57)} L ${T(sx - side * 4, 36)} Z`;
    }
  };
  const handAt = (side: -1 | 1): [number, number] => {
    const sx = 50 + side * 13;
    const p =
      arms === 'up' ? [sx + side * 7, 9] : arms === 'out' ? [sx + side * 18, 43] : arms === 'hold' ? (side < 0 ? [sx + 10, 49] : [sx + 1, 58]) : arms === 'swing' ? (side < 0 ? [sx - 9, 50] : [sx + 11, 42]) : [sx + side * 1, 58];
    return [x + (p[0] - 50) * s, 76 - (76 - p[1]) * s];
  };
  const legPaths =
    legs === 'run'
      ? [`M ${T(42, 56)} L ${T(30, 66)} L ${T(26, 76)} L ${T(31, 76)} L ${T(36, 67)} L ${T(48, 58)} Z`, `M ${T(52, 56)} L ${T(62, 64)} L ${T(70, 74)} L ${T(74, 71)} L ${T(66, 62)} L ${T(58, 55)} Z`]
      : legs === 'robe'
        ? []
        : [`M ${T(41, 56)} L ${T(40, 76)} L ${T(47, 76)} L ${T(48, 57)} Z`, `M ${T(52, 57)} L ${T(53, 76)} L ${T(60, 76)} L ${T(59, 56)} Z`];
  return (
    <g>
      {legPaths.map((d, i) => (
        <path key={i} d={d} fill={coat === 'bones' ? PAPER : INK} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      ))}
      {legs !== 'robe' && coat !== 'bones' && <path d={`M ${T(39, 76)} h ${9 * s} M ${T(52, 76)} h ${9 * s}`} stroke={INK} strokeWidth="2.2" />}
      <path d={armPath(-1)} fill={fill === PAPER ? PAPER : INK} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d={armPath(1)} fill={fill === PAPER ? PAPER : INK} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d={body} fill={fill} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      {coat === 'suit' && (
        <>
          <path d={`M ${T(46, 33)} L ${T(50, 45)} L ${T(54, 33)}`} fill={PAPER} stroke={INK} strokeWidth="0.6" />
          <path d={`M ${T(49.2, 35)} L ${T(50.8, 35)} L ${T(51.4, 44)} L ${T(50, 46)} L ${T(48.6, 44)} Z`} fill={red === 'tie' ? RED : INK} />
          <Gouge d={`M ${T(40, 40)} L ${T(41, 54)} M ${T(60, 40)} L ${T(59, 54)}`} w={0.6} />
        </>
      )}
      {coat === 'coat' && (
        <>
          <path d={`M ${T(45, 33)} L ${T(50, 50)} L ${T(55, 33)}`} fill="none" stroke={PAPER} strokeWidth="0.8" />
          <Gouge d={`M ${T(50, 50)} L ${T(50, 69)} M ${T(40, 38)} L ${T(37, 68)} M ${T(60, 38)} L ${T(63, 68)}`} w={0.55} />
          <path d={`M ${T(38, 52)} L ${T(62, 52)}`} stroke={PAPER} strokeWidth="1.2" />
        </>
      )}
      {coat === 'robe' && <Gouge d={`M ${T(46, 36)} Q ${T(44, 55)} ${T(41, 69)} M ${T(54, 36)} Q ${T(56, 55)} ${T(59, 69)} M ${T(50, 40)} L ${T(50, 69)}`} w={0.6} />}
      {coat === 'dress' && <Gouge d={`M ${T(42, 45)} Q ${T(50, 48)} ${T(58, 45)} M ${T(40, 56)} Q ${T(50, 59)} ${T(60, 56)} M ${T(37, 66)} Q ${T(50, 69)} ${T(63, 66)}`} w={0.6} />}
      {coat === 'apron' && (
        <>
          <path d={`M ${T(41, 40)} L ${T(59, 40)} L ${T(62, 72)} L ${T(38, 72)} Z`} fill={red === 'apron' ? RED : PAPER} stroke={INK} strokeWidth="1" />
          <path d={`M ${T(41, 40)} L ${T(44, 33)} M ${T(59, 40)} L ${T(56, 33)}`} stroke={INK} strokeWidth="1" />
          {red === 'apron' && <Ink d={`M ${T(45, 50)} q 2 3 0 6 q -2 -3 0 -6 Z M ${T(55, 60)} q 1.6 2.5 0 5 q -1.6 -2.5 0 -5 Z`} />}
        </>
      )}
      {coat === 'bones' && (
        <>
          <path d={`M ${T(50, 33)} L ${T(50, 57)}`} stroke={INK} strokeWidth="1.4" />
          {[37, 41, 45, 49].map((yy) => (
            <path key={yy} d={`M ${T(40, yy)} Q ${T(50, yy - 2)} ${T(60, yy)}`} fill="none" stroke={INK} strokeWidth="1" />
          ))}
        </>
      )}
      <rect x={x - 3 * s} y={76 - (76 - 27) * s} width={6 * s} height={6 * s} fill={coat === 'bones' ? PAPER : INK} stroke={INK} strokeWidth="0.8" />
      <Head x={x} y={76 - (76 - 20) * s} s={s} kind={head} red={red} />
      {hat === 'fedora' && (
        <g>
          <path d={`M ${T(38, 15)} Q ${T(50, 11)} ${T(62, 15)} L ${T(60, 16.5)} Q ${T(50, 13.5)} ${T(40, 16.5)} Z`} fill={INK} />
          <path d={`M ${T(42, 15)} L ${T(43, 6)} Q ${T(50, 3)} ${T(57, 6)} L ${T(58, 15)} Z`} fill={INK} />
          <path d={`M ${T(42.5, 12)} L ${T(57.5, 12)}`} stroke={red === 'band' ? RED : PAPER} strokeWidth={1.6 * s} />
        </g>
      )}
      {hat === 'cap' && <path d={`M ${T(43, 13)} Q ${T(50, 6)} ${T(57, 13)} L ${T(62, 14.5)} L ${T(43, 14.5)} Z`} fill={INK} />}
      {hat === 'peaked' && (
        <g>
          <path d={`M ${T(42, 14)} L ${T(43, 8)} L ${T(57, 8)} L ${T(58, 14)} Z`} fill={INK} />
          <path d={`M ${T(42, 14)} L ${T(62, 15.5)} L ${T(44, 16)} Z`} fill={INK} />
          <circle cx={x} cy={76 - (76 - 10.5) * s} r={1.1 * s} fill={red === 'badge' ? RED : PAPER} />
        </g>
      )}
      {hat === 'halo' && <ellipse cx={x} cy={76 - (76 - 9) * s} rx={11 * s} ry={3 * s} fill="none" stroke={INK} strokeWidth={1.4 * s} />}
      {children && <g data-hands={`${handAt(-1).join(',')} ${handAt(1).join(',')}`}>{children}</g>}
    </g>
  );
}

/** Where a figure's hands are, so props can be put in them. */
export function hands(x = 50, s = 1, arms: 'down' | 'up' | 'out' | 'hold' | 'swing' = 'down'): [[number, number], [number, number]] {
  const at = (side: -1 | 1): [number, number] => {
    const sx = 50 + side * 13;
    const p =
      arms === 'up' ? [sx + side * 7, 9] : arms === 'out' ? [sx + side * 18, 43] : arms === 'hold' ? (side < 0 ? [sx + 10, 49] : [sx + 1, 58]) : arms === 'swing' ? (side < 0 ? [sx - 9, 50] : [sx + 11, 42]) : [sx + side * 1, 58];
    return [x + (p[0] - 50) * s, 76 - (76 - p[1]) * s];
  };
  return [at(-1), at(1)];
}
