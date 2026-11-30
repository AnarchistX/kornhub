// What each card shows. Every motif is cut for the 100 × 80 picture window; `red` names the part
// picked out in blood red.
import type { ReactElement } from 'react';
import { Blank, cross, dots, Figure, Ground, Gouge, hands, hatch, hatchLight, hlines, Ink, INK, Line, PAPER, RED, RED_DARK, Red, redHatch, Shade } from './kit';

type M = (red?: string) => ReactElement;

const skull = (x: number, y: number, s = 1, eye = INK) => (
  <g>
    <path d={`M ${x - 6 * s} ${y} Q ${x - 6 * s} ${y - 8 * s} ${x} ${y - 8 * s} Q ${x + 6 * s} ${y - 8 * s} ${x + 6 * s} ${y} Q ${x + 6 * s} ${y + 3 * s} ${x + 3.5 * s} ${y + 4 * s} L ${x + 3 * s} ${y + 7 * s} L ${x - 3 * s} ${y + 7 * s} L ${x - 3.5 * s} ${y + 4 * s} Q ${x - 6 * s} ${y + 3 * s} ${x - 6 * s} ${y} Z`} fill={PAPER} stroke={INK} strokeWidth={1.1} />
    <ellipse cx={x - 2.4 * s} cy={y - 0.5 * s} rx={1.8 * s} ry={2 * s} fill={eye} />
    <ellipse cx={x + 2.4 * s} cy={y - 0.5 * s} rx={1.8 * s} ry={2 * s} fill={eye} />
    <path d={`M ${x} ${y + 1.5 * s} l ${-1 * s} ${2 * s} h ${2 * s} Z`} fill={INK} />
    <path d={`M ${x - 2 * s} ${y + 5 * s} v ${2 * s} M ${x} ${y + 5 * s} v ${2 * s} M ${x + 2 * s} ${y + 5 * s} v ${2 * s}`} stroke={INK} strokeWidth={0.5} />
  </g>
);

const coin = (x: number, y: number, r = 6, red = false) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={red ? RED : PAPER} stroke={INK} strokeWidth="1.1" />
    <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={red ? PAPER : INK} strokeWidth="0.5" />
    <path d={`M ${x} ${y - r * 0.55} l ${r * 0.16} ${r * 0.42} h ${r * 0.44} l ${-r * 0.36} ${r * 0.28} l ${r * 0.14} ${r * 0.44} l ${-r * 0.38} ${-r * 0.26} l ${-r * 0.38} ${r * 0.26} l ${r * 0.14} ${-r * 0.44} l ${-r * 0.36} ${-r * 0.28} h ${r * 0.44} Z`} fill={red ? PAPER : INK} />
  </g>
);

const phoneHandset = (x: number, y: number, s = 1, rot = 0, cordRed = false) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -16 -6 Q -18 -12 -12 -13 L -8 -13 Q -5 -12 -6 -8 L -7 -4 Q 0 -1 7 -4 L 6 -8 Q 5 -12 8 -13 L 12 -13 Q 18 -12 16 -6 Q 12 4 0 5 Q -12 4 -16 -6 Z" fill={INK} />
    <Gouge d="M -12 -9 Q -10 -6 -8 -9 M 12 -9 Q 10 -6 8 -9 M -9 0 Q 0 3 9 0" w={0.7} />
    <path d="M 0 5 q 3 4 0 6 q -3 2 0 5 q 3 3 0 6 q -3 3 0 6 q 3 3 1 8" fill="none" stroke={cordRed ? RED : INK} strokeWidth="1.3" />
  </g>
);

/** A five-pointed star, for the sky behind Orion and Madame Zora's ball. */
const starPath = (x: number, y: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.42 : r;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(2)} ${(y + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};

/** A police star, six points with balls on the tips. */
const badgePath = (x: number, y: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 6;
    const rr = i % 2 ? r * 0.55 : r;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(2)} ${(y + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};

const flameShape = (x: number, y: number, h: number, w: number, fill: string = hatch) => (
  <path d={`M ${x} ${y} C ${x - w} ${y - h * 0.3}, ${x - w * 0.3} ${y - h * 0.6}, ${x - w * 0.1} ${y - h} C ${x + w * 0.2} ${y - h * 0.7}, ${x + w * 1.1} ${y - h * 0.45}, ${x + w * 0.4} ${y - h * 0.15} C ${x + w * 0.7} ${y - h * 0.05}, ${x + w * 0.3} ${y}, ${x} ${y} Z`} fill={fill} stroke={INK} strokeWidth="0.8" />
);

export const MOTIFS: Record<string, M> = {
  // ---------------------------------------------------------------- people
  runner: (red) => (
    <g>
      <Ground w={24} />
      <Figure coat="suit" legs="run" arms="swing" red={red} />
      {[
        [16, 22, -20],
        [22, 34, 15],
        [80, 20, 25],
        [74, 34, -10],
      ].map(([x, y, r], i) => (
        <rect key={i} x={x} y={y} width="8" height="5" fill={PAPER} stroke={INK} strokeWidth="0.7" transform={`rotate(${r} ${x + 4} ${y + 2.5})`} />
      ))}
    </g>
  ),
  bagman: (red) => {
    const [, r] = hands(50, 1, 'down');
    return (
      <g>
        <Ground w={22} />
        <Figure coat="coat" hat="fedora" />
        <path d={`M ${r[0] - 7} ${r[1] + 2} h 16 l 2 13 h -20 Z`} fill={red === 'bag' ? RED : INK} stroke={INK} strokeWidth="1" />
        <path d={`M ${r[0] - 2} ${r[1] + 2} q 3 -5 6 0`} fill="none" stroke={INK} strokeWidth="1.2" />
        <Gouge d={`M ${r[0] - 5} ${r[1] + 8} h 16`} w={0.6} />
      </g>
    );
  },
  kaz: (red) => {
    // Teddy Kaczmarek: overcoat, loosened tie, a hand of his grandmother's cards, a cigarette
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        <Ground w={24} />
        <Figure coat="coat" head="hair" arms="hold" red={red} />
        <path d="M 49.2 35 L 50.8 35 L 52.2 45 L 50 47.5 L 48.4 44.5 Z" fill={red === 'tie' ? RED : PAPER} stroke={INK} strokeWidth="0.6" transform="rotate(8 50 35)" />
        {[-24, -8, 8].map((r, i) => (
          <g key={i} transform={`rotate(${r} ${l[0]} ${l[1] + 4})`}>
            <rect x={l[0] - 3.2} y={l[1] - 9} width="6.4" height="10" rx="0.6" fill={PAPER} stroke={INK} strokeWidth="0.7" />
            <path d={`M ${l[0] - 1.6} ${l[1] - 7} h 3.2 M ${l[0]} ${l[1] - 6} v 4`} stroke={i === 2 && red !== 'cig' ? RED : INK} strokeWidth="0.6" />
          </g>
        ))}
        <path d="M 53.5 24.4 L 60 23.2" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="60.4" cy="23.1" r="0.9" fill={red === 'cig' ? RED : INK} />
        <path d="M 61 21.6 q 1.6 -2.2 0 -4.2 q -1.6 -2 0.4 -4.4" fill="none" stroke={INK} strokeWidth="0.45" opacity="0.7" />
      </g>
    );
  },
  oldman: (red) => (
    <g>
      <Ground w={22} />
      <Figure coat="cardigan" head="old" red={red} arms="hold" />
      {phoneHandset(44, 40, 0.42, -30)}
    </g>
  ),
  drowned: (red) => (
    <g>
      <Figure coat="dress" head="hair" red={red} legs="robe" />
      <rect x="0" y="62" width="100" height="18" fill={PAPER} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M -4 ${63 + i * 3} q 7 -2.5 14 0 t 14 0 t 14 0 t 14 0 t 14 0 t 14 0 t 14 0 t 14 0`} fill="none" stroke={INK} strokeWidth={0.6 + i * 0.12} />
      ))}
      {[38, 61, 45, 56].map((x, i) => (
        <path key={i} d={`M ${x} ${44 + i * 4} q 1.4 3 0 4.5 q -1.4 -1.5 0 -4.5 Z`} fill={INK} />
      ))}
    </g>
  ),
  burned: (red) => (
    <g>
      {flameShape(28, 78, 50, 12)}
      {flameShape(72, 78, 44, 11)}
      <Figure coat="rags" head="charred" />
      {red === 'spark' && (
        <path d="M 78 6 L 68 26 L 75 26 L 64 44 L 82 20 L 74 20 L 82 6 Z" fill={RED} stroke={RED_DARK} strokeWidth="0.6" />
      )}
      {red === 'spark' && <Line d="M 64 44 L 58 52" c={RED} w={1.2} />}
    </g>
  ),
  boy: (red) => {
    const [, r] = hands(50, 0.82, 'down');
    return (
      <g>
        <Ground w={20} />
        <Figure s={0.82} coat="jacket" hat="cap" />
        {/* the shovel: a long handle from his hand down to a blade full of coal */}
        <path d={`M ${r[0] - 1} ${r[1] - 16} L ${r[0] + 12} ${r[1] + 12}`} stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d={`M ${r[0] - 4} ${r[1] - 17} h 6`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d={`M ${r[0] + 8} ${r[1] + 10} L ${r[0] + 20} ${r[1] + 9} L ${r[0] + 21} ${r[1] + 15} Q ${r[0] + 14} ${r[1] + 19} ${r[0] + 7} ${r[1] + 15} Z`} fill={INK} />
        {red === 'coal' && (
          <>
            <circle cx={r[0] + 12} cy={r[1] + 9} r="2" fill={RED} />
            <circle cx={r[0] + 16} cy={r[1] + 8.5} r="1.7" fill={RED} />
            <circle cx={r[0] + 14} cy={r[1] + 6.8} r="1.4" fill={RED} />
            <circle cx={r[0] + 14} cy={r[1] + 8} r="9" fill="url(#kx-glow)" />
          </>
        )}
      </g>
    );
  },
  widow: (red) => (
    <g>
      <Figure coat="dress" head="veil" red={red} legs="robe" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={(i * 37) % 100} y={(i * 23) % 70} width="1.6" height="1" fill={INK} transform={`rotate(${i * 40} ${(i * 37) % 100} ${(i * 23) % 70})`} />
      ))}
    </g>
  ),
  fedora: (red) => {
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        <Ground w={22} />
        <Figure coat="coat" hat="fedora" arms="hold" red={red} />
        <path d={`M ${l[0]} ${l[1]} l 13 -8 l 1.5 1.5 l -12 9 Z`} fill={PAPER} stroke={INK} strokeWidth="0.8" />
      </g>
    );
  },
  trader: (red) => (
    <g>
      <Ground w={24} />
      <Figure coat="jacket" arms="up" red={red} />
      <rect x="44" y="37" width="7" height="5" fill={PAPER} stroke={INK} strokeWidth="0.6" />
      <Line d="M 45 39 h 5 M 45 40.5 h 3" w={0.4} />
      {[18, 82].map((x) => (
        <g key={x}>
          <path d={`M ${x - 3} 10 l 0 -5 m 2 5 l 0 -6 m 2 6 l 0 -5`} stroke={INK} strokeWidth="1" />
        </g>
      ))}
    </g>
  ),
  clipboard: (red) => {
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        <Ground w={22} />
        <Figure coat="coat" hat="cap" arms="hold" />
        <rect x={l[0] - 6} y={l[1] - 12} width="13" height="17" fill={PAPER} stroke={INK} strokeWidth="1" transform={`rotate(-12 ${l[0]} ${l[1]})`} />
        <Line d={`M ${l[0] - 3} ${l[1] - 7} h 7 M ${l[0] - 3} ${l[1] - 4} h 7 M ${l[0] - 3} ${l[1] - 1} h 5`} w={0.5} />
        <circle cx="57" cy="40" r="2.2" fill={red === 'button' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      </g>
    );
  },
  butcher: (red) => {
    const [, r] = hands(50, 1, 'up');
    return (
      <g>
        <Ground w={24} />
        <Figure coat="apron" arms="up" red={red} hat="cap" />
        <path d={`M ${r[0] - 2} ${r[1] + 1} l 6 -1 l 3 -12 l -12 -2 l -1 12 Z`} fill={PAPER} stroke={INK} strokeWidth="1" />
        <Line d={`M ${r[0] - 4} ${r[1] - 10} l 10 2`} w={0.5} />
        <rect x={r[0] - 2.5} y={r[1]} width="3" height="7" fill={INK} />
      </g>
    );
  },
  conductor: (red) => {
    const [, r] = hands(50, 1, 'out');
    return (
      <g>
        <Ground w={22} />
        <Figure coat="coat" hat="peaked" arms="out" />
        <path d={`M ${r[0] - 1} ${r[1]} v 3`} stroke={INK} strokeWidth="1" />
        <rect x={r[0] - 4} y={r[1] + 3} width="8" height="10" rx="1" fill={red === 'lamp' ? RED : PAPER} stroke={INK} strokeWidth="1" />
        <circle cx={r[0]} cy={r[1] + 8} r="9" fill="url(#kx-glow)" />
      </g>
    );
  },
  captain: (red) => (
    <g>
      <Ground w={24} />
      <Figure coat="coat" hat="fedora" red={red ?? 'band'} />
      <circle cx="58" cy="40" r="2.4" fill={RED} stroke={INK} strokeWidth="0.6" />
      <path d="M 14 30 h 14 v 18 h -14 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      <Line d="M 16 35 h 10 M 16 38 h 10 M 16 41 h 7" w={0.5} />
      <text x="21" y="34" fontSize="4.2" textAnchor="middle" fill={INK} fontFamily="serif">51</text>
    </g>
  ),
  saint: (red) => (
    <g>
      <rect x="30" y="70" width="40" height="8" fill={hatch} stroke={INK} strokeWidth="1" />
      <Figure coat="robe" hat="halo" legs="robe" arms="hold" />
      {red === 'tears' && (
        <>
          <path d="M 47 22 q 1 3 0 5 q -1 -2 0 -5 Z" fill={RED} />
          <path d="M 53 22 q 1 4 0 6 q -1 -2 0 -6 Z" fill={RED} />
        </>
      )}
    </g>
  ),
  man: (red) => {
    const [, r] = hands(50, 1, 'out');
    return (
      <g>
        <Ground w={22} />
        <Figure coat="suit" arms="out" />
        {red === 'keys' && (
          <g>
            <circle cx={r[0] + 2} cy={r[1] + 3} r="2.6" fill="none" stroke={RED} strokeWidth="1.2" />
            <path d={`M ${r[0] + 3} ${r[1] + 5} l 2 8 m -1 -3 l 2 0 m -1.5 2 l 2 0`} stroke={RED} strokeWidth="1.1" />
            <path d={`M ${r[0]} ${r[1] + 5} l -2 7 m 0.5 -2 l -2 0`} stroke={RED} strokeWidth="1.1" />
          </g>
        )}
      </g>
    );
  },
  skeleton: (red) => (
    <g>
      <Ground w={20} />
      <Figure coat="bones" head="skull" red={red} />
    </g>
  ),
  ceres: (red) => (
    <g>
      {red && <circle cx="50" cy="24" r="22" fill="url(#kx-glow)" />}
      <path d="M 22 80 L 22 62 L 30 62 L 30 56 L 70 56 L 70 62 L 78 62 L 78 80 Z" fill={hatch} stroke={INK} strokeWidth="1" />
      <Line d="M 34 58 v 22 M 42 58 v 22 M 50 58 v 22 M 58 58 v 22 M 66 58 v 22" w={0.5} />
      <g transform="translate(50 56) scale(0.72) translate(-50 -76)">
        <Figure coat="robe" head="blank" legs="robe" arms="out" />
        <path d="M 24 44 l -3 -14 m 3 14 l 0 -15 m 0 15 l 3 -14" stroke={INK} strokeWidth="1.3" />
        <path d="M 19 30 l 1 -4 m 4 4 l 0 -4 m 4 4 l -1 -4" stroke={INK} strokeWidth="1.8" />
        <path d="M 70 40 q 5 -3 10 0 l 1.5 9 q -6 2.5 -12.5 0 Z" fill={PAPER} stroke={INK} strokeWidth="1" />
      </g>
    </g>
  ),

  // ---------------------------------------------------------------- the city
  tower: (red) => (
    <g>
      <rect x="0" y="74" width="100" height="6" fill={hatch} />
      <path d="M 34 76 V 30 H 41 V 18 H 48 V 8 H 55 V 22 H 61 V 36 H 66 V 76 Z" fill={INK} />
      <rect x="47.5" y="0" width="1" height="8" fill={INK} />
      <rect x="53" y="2" width="1" height="6" fill={INK} />
      {Array.from({ length: 22 }, (_, i) => (
        <line key={i} x1="35.5" y1={33 + i * 2} x2="64.5" y2={33 + i * 2} stroke={PAPER} strokeWidth="0.35" />
      ))}
      <path d="M 22 76 V 52 H 30 V 76 Z M 70 76 V 46 H 80 V 76 Z M 8 76 V 60 H 18 V 76 Z M 84 76 V 58 H 94 V 76 Z" fill={hatch} stroke={INK} strokeWidth="0.6" />
      {red === 'lightning' && <path d="M 84 0 L 72 20 L 79 20 L 66 40 L 88 14 L 80 14 L 90 0 Z" fill={RED} stroke={RED_DARK} strokeWidth="0.5" />}
    </g>
  ),
  wheel: (red) => (
    <g>
      <circle cx="50" cy="36" r="30" fill="none" stroke={INK} strokeWidth="1.6" />
      <circle cx="50" cy="36" r="26" fill="none" stroke={INK} strokeWidth="0.5" />
      <circle cx="50" cy="36" r="3" fill={INK} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const x = 50 + Math.cos(a) * 30;
        const y = 36 + Math.sin(a) * 30;
        return (
          <g key={i}>
            <line x1="50" y1="36" x2={x} y2={y} stroke={INK} strokeWidth="0.45" />
            <rect x={x - 3} y={y} width="6" height="4.5" rx="0.8" fill={red === 'cars' && i % 2 === 0 ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
          </g>
        );
      })}
      <path d="M 50 36 L 30 78 M 50 36 L 70 78" stroke={INK} strokeWidth="2.2" />
      <rect x="0" y="76" width="100" height="4" fill={hatch} />
    </g>
  ),
  flood: (red) => (
    <g>
      {red === 'sun' && <circle cx="70" cy="18" r="12" fill={RED} />}
      <path d="M 4 70 V 40 H 14 V 30 H 22 V 70 Z M 26 70 V 22 H 34 V 14 H 38 V 70 Z M 42 70 V 34 H 54 V 70 Z M 58 70 V 26 H 64 V 70 Z M 68 70 V 38 H 80 V 70 Z M 84 70 V 30 H 94 V 70 Z" fill={hatch} stroke={INK} strokeWidth="0.6" />
      <path d="M -2 80 L -2 56 Q 10 40 26 48 Q 34 52 30 60 Q 40 46 56 50 Q 70 54 66 62 Q 78 48 92 52 Q 104 56 102 62 L 102 80 Z" fill={INK} />
      <Gouge d="M 4 62 Q 14 52 24 56 M 36 60 Q 48 52 60 56 M 70 62 Q 82 54 94 58 M 0 72 Q 30 66 60 72 T 102 70" w={0.8} />
      {skull(20, 70, 0.6)}
      {skull(52, 72, 0.55)}
      {skull(82, 70, 0.6)}
    </g>
  ),
  eye: (red) => (
    <g>
      {red === 'iris' && <circle cx="50" cy="32" r="22" fill="url(#kx-glow)" />}
      {[20, 34, 66, 80].map((x, i) => (
        <path key={i} d={`M ${x} 48 C ${x + (i < 2 ? -8 : 8)} 58, ${x + (i < 2 ? 6 : -6)} 66, ${x + (i < 2 ? -4 : 4)} 78`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M 14 32 Q 50 4 86 32 Q 50 60 14 32 Z" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <path d="M 14 32 Q 50 4 86 32 Q 50 18 14 32 Z" fill={hatch} />
      <circle cx="50" cy="32" r="11" fill={red === 'iris' ? RED : hatch} stroke={INK} strokeWidth="1" />
      <ellipse cx="50" cy="32" rx="3" ry="8" fill={INK} />
      <circle cx="46" cy="28" r="1.6" fill={PAPER} />
    </g>
  ),
  hand: (red) => (
    <g>
      <path d="M 38 80 L 38 50 L 34 30 Q 33 26 36 26 Q 39 26 40 30 L 42 44 L 41 18 Q 41 14 44 14 Q 47 14 47 18 L 48 42 L 49 14 Q 49 10 52 10 Q 55 10 55 14 L 55 42 L 57 18 Q 57 14 60 14 Q 63 15 62 19 L 61 46 L 66 36 Q 68 33 70 35 Q 72 37 70 40 L 63 58 L 62 80 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <path d="M 38 80 L 38 50 L 34 30 Q 33 26 36 26 Q 39 26 40 30 L 42 44 L 44 60 L 44 80 Z" fill={hatch} />
      <Line d="M 44 52 q 6 4 14 0 M 46 58 q 5 3 11 0" w={0.6} />
      {red === 'ring' && <rect x="47.6" y="34" width="8" height="3" fill={RED} stroke={RED_DARK} strokeWidth="0.5" />}
      {red === 'line' && <path d="M 22 46 L 80 40" stroke={RED} strokeWidth="1.6" strokeDasharray="3 2" />}
    </g>
  ),
  waves: (red) => (
    <g>
      {red === 'hand' && (
        <path d="M 46 40 L 44 26 Q 44 23 46 23 L 47 32 L 47 20 Q 47 18 49 18 Q 51 18 51 20 L 51 32 L 52 21 Q 52 19 54 19 Q 56 20 55 22 L 54 36 L 57 31 Q 58 29 60 31 L 55 44 Z" fill={RED} stroke={RED_DARK} strokeWidth="0.7" />
      )}
      <path d="M -2 80 L -2 50 Q 8 30 26 34 Q 40 38 36 48 Q 32 42 26 44 Q 30 52 40 54 Q 56 56 60 42 Q 66 28 84 32 Q 100 36 102 50 L 102 80 Z" fill={INK} />
      <Gouge d="M 4 52 Q 14 38 26 40 M 6 60 Q 24 52 42 60 T 80 58 T 102 60 M 0 68 Q 30 62 60 68 T 102 66 M 64 44 Q 74 34 88 38 M 2 74 Q 40 70 70 75 T 102 73" w={0.8} />
    </g>
  ),
  knife: (red) => (
    <g>
      <path d="M 14 66 L 50 34 L 54 38 L 22 70 Q 18 73 15 71 Z" fill={INK} />
      <Gouge d="M 20 66 L 46 40" w={0.7} />
      <path d="M 50 34 L 84 8 L 88 10 L 54 38 Z" fill={red === 'blade' ? PAPER : PAPER} stroke={INK} strokeWidth="1.1" />
      {red === 'blade' && <path d="M 54 38 L 88 10 L 86 9 L 60 30 Z" fill={RED} />}
      {red === 'blade' && <path d="M 62 34 q 1.5 4 0 6 q -1.5 -2 0 -6 Z M 70 28 q 1.2 3 0 4.5 q -1.2 -1.5 0 -4.5 Z" fill={RED} />}
      <circle cx="47" cy="39" r="1.6" fill={PAPER} />
    </g>
  ),
  rat: (red) => (
    <g>
      <Ground w={30} />
      <path d="M 24 72 Q 20 52 44 48 Q 64 46 74 58 L 84 62 Q 86 64 82 66 L 72 68 Q 60 76 36 74 Q 26 74 24 72 Z" fill={INK} />
      <path d="M 26 72 Q 8 70 6 58 Q 5 50 12 48" fill="none" stroke={INK} strokeWidth="1.4" />
      <circle cx="68" cy="52" r="4" fill={hatch} stroke={INK} strokeWidth="0.8" />
      <circle cx="76" cy="60" r="1.4" fill={red === 'eyes' ? RED : PAPER} />
      <Gouge d="M 32 58 Q 44 52 58 56 M 30 64 Q 44 60 60 64" w={0.6} />
      <Line d="M 84 63 l 8 -3 M 84 64 l 8 1 M 84 65 l 7 4" w={0.4} />
    </g>
  ),
  hog: (red) => (
    <g>
      <Ground w={34} />
      <path d="M 18 54 Q 16 36 38 32 Q 62 28 76 38 L 86 42 Q 90 44 88 48 L 84 52 Q 80 58 72 58 L 70 74 L 64 74 L 62 60 L 34 62 L 32 74 L 26 74 L 25 60 Q 18 60 18 54 Z" fill={INK} />
      <path d="M 70 36 L 74 26 L 78 36 Z" fill={INK} />
      <ellipse cx="88" cy="46" rx="3" ry="4.5" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      <circle cx="74" cy="42" r="1.4" fill={red === 'eye' ? RED : PAPER} />
      <Gouge d="M 24 48 Q 40 40 60 42 M 28 54 Q 44 48 62 50 M 22 44 Q 24 38 30 36" w={0.7} />
      <path d="M 18 50 q -6 -2 -4 -8" fill="none" stroke={INK} strokeWidth="1.2" />
    </g>
  ),
  carcass: (red) => (
    <g>
      <rect x="0" y="2" width="100" height="3" fill={INK} />
      <path d="M 50 5 v 6 q -6 2 -2 6" fill="none" stroke={INK} strokeWidth="1.6" />
      <path d="M 50 18 Q 30 22 32 46 Q 34 66 50 76 Q 66 66 68 46 Q 70 22 50 18 Z" fill={red === 'meat' ? RED : hatch} stroke={INK} strokeWidth="1.4" />
      <path d="M 50 22 Q 40 26 40 46 Q 42 62 50 70 Q 58 62 60 46 Q 60 26 50 22 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      {[30, 36, 42, 48, 54].map((y) => (
        <path key={y} d={`M 41 ${y} Q 50 ${y + 3} 59 ${y}`} fill="none" stroke={INK} strokeWidth="1" />
      ))}
      <path d="M 50 24 V 68" stroke={INK} strokeWidth="1.2" />
    </g>
  ),
  hook: (red) => (
    <g>
      <rect x="0" y="2" width="100" height="3" fill={INK} />
      {[8, 14, 20, 26].map((y) => (
        <ellipse key={y} cx="50" cy={y} rx="2.4" ry="3.4" fill="none" stroke={INK} strokeWidth="1.4" />
      ))}
      <path d="M 50 30 L 50 46 Q 50 64 36 64 Q 24 64 24 52 Q 24 44 30 42" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 30 42 l -2 -4 l 6 2 Z" fill={INK} />
      {red === 'drip' && (
        <>
          <path d="M 36 66 q 2 5 0 8 q -2 -3 0 -8 Z" fill={RED} />
          <path d="M 42 64 q 1.4 3 0 5 q -1.4 -2 0 -5 Z" fill={RED} />
          <ellipse cx="36" cy="78" rx="6" ry="1.4" fill={RED} />
        </>
      )}
    </g>
  ),
  cauldron: (red) => (
    <g>
      {flameShape(36, 80, 14, 6)}
      {flameShape(52, 80, 18, 7)}
      {flameShape(66, 80, 13, 6)}
      <path d="M 22 34 H 78 Q 80 62 50 66 Q 20 62 22 34 Z" fill={INK} />
      <ellipse cx="50" cy="34" rx="28" ry="5" fill={red === 'fat' ? RED : hatch} stroke={INK} strokeWidth="1.2" />
      <Gouge d="M 28 44 Q 50 50 72 44 M 30 52 Q 50 58 70 52" w={0.8} />
      {red === 'fat' && [36, 50, 62].map((x, i) => <circle key={x} cx={x} cy={28 - i * 3} r={1.6 + i * 0.4} fill="none" stroke={RED} strokeWidth="0.9" />)}
    </g>
  ),
  candle: (red) => (
    <g>
      {red === 'flame' && <circle cx="50" cy="14" r="14" fill="url(#kx-glow)" />}
      <rect x="38" y="22" width="24" height="54" rx="2" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <rect x="38" y="22" width="6" height="54" fill={hatch} />
      <g transform="translate(50 50) scale(0.32) translate(-50 -48)">
        <Figure coat="robe" hat="halo" legs="robe" />
      </g>
      <path d="M 50 22 v -4" stroke={INK} strokeWidth="1" />
      <path d="M 50 18 C 46 14 48 10 50 4 C 52 10 54 14 50 18 Z" fill={red === 'flame' ? RED : INK} />
      {red === 'flowers' && (
        <g>
          {[20, 28, 72, 80].map((x, i) => (
            <g key={x}>
              <path d={`M ${x} 76 L ${x + (i < 2 ? 2 : -2)} 56`} stroke={INK} strokeWidth="0.8" />
              <circle cx={x + (i < 2 ? 2 : -2)} cy="54" r="3.4" fill={RED} stroke={RED_DARK} strokeWidth="0.5" />
            </g>
          ))}
        </g>
      )}
    </g>
  ),
  salt: (red) => (
    <g>
      <path d="M 30 20 h 26 l 2 34 h -30 Z" fill={INK} />
      <rect x="31" y="30" width="24" height="12" fill={red === 'label' ? RED : PAPER} />
      <text x="43" y="38.5" fontSize="5" textAnchor="middle" fill={PAPER} fontFamily="serif" fontWeight="bold">SALT</text>
      <path d="M 56 22 L 70 34" stroke={INK} strokeWidth="3" />
      <path d="M 70 34 Q 78 50 76 76" fill="none" stroke={INK} strokeWidth="1" strokeDasharray="1 1.4" />
      <path d="M 6 76 H 96" stroke={INK} strokeWidth="2.6" strokeDasharray="1.6 0.8" />
    </g>
  ),
  bottle: (red) => (
    <g>
      <path d="M 44 6 h 12 v 10 q 0 4 6 10 q 6 6 6 14 v 34 q 0 4 -4 4 h -28 q -4 0 -4 -4 V 40 q 0 -8 6 -14 q 6 -6 6 -10 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <path d="M 32 52 V 74 q 0 4 4 4 h 28 q 4 0 4 -4 V 52 Z" fill={hatch} />
      <rect x="33" y="40" width="34" height="14" fill={red === 'label' || red === 'water' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      <Line d="M 37 45 h 26 M 37 49 h 18" c={PAPER} w={0.8} />
      <rect x="43" y="2" width="14" height="5" fill={INK} />
      <Gouge d="M 38 30 q -2 8 -1 20" w={1} />
    </g>
  ),
  rattle: (red) => (
    <g>
      <path d="M 50 48 L 76 78" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="40" cy="34" rx="20" ry="18" fill={INK} />
      <Gouge d="M 26 28 Q 34 18 46 18 M 24 36 Q 30 44 40 46" w={0.8} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={30 + (i % 3) * 9} cy={30 + Math.floor(i / 3) * 8} r="1.4" fill={PAPER} />
      ))}
      {red === 'ribbon' && <path d="M 56 54 q 10 2 14 -6 q 2 8 -6 14 q 10 0 12 8" fill="none" stroke={RED} strokeWidth="2" />}
    </g>
  ),
  shovel: (red) => (
    <g>
      <path d="M 0 66 Q 50 54 100 66 V 80 H 0 Z" fill={red === 'soil' ? redHatch : hatch} stroke={INK} strokeWidth="0.8" />
      <path d="M 70 4 L 52 50" stroke={INK} strokeWidth="3" />
      <path d="M 64 2 h 12" stroke={INK} strokeWidth="3" />
      <path d="M 46 46 L 60 52 L 52 70 Q 44 74 40 66 Z" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      {skull(28, 60, 0.9)}
    </g>
  ),
  'arrow-down': (red) => (
    <g>
      <g opacity="0.4">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={i * 12} y1="0" x2={i * 12} y2="80" stroke={INK} strokeWidth="0.4" />
        ))}
      </g>
      <path d="M 6 14 L 22 22 L 34 18 L 46 34 L 58 30 L 70 52 L 80 50 L 88 66" fill="none" stroke={red === 'arrow' ? RED : INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M 82 70 L 94 72 L 92 60 Z" fill={red === 'arrow' ? RED : INK} />
      {coin(24, 58, 7)}
    </g>
  ),
  cat: (red) => (
    <g>
      <Ground w={20} />
      <path d="M 36 76 Q 30 56 38 44 Q 34 30 40 22 L 42 12 L 48 20 Q 52 19 56 20 L 62 12 L 63 24 Q 68 32 62 44 Q 72 58 64 76 Z" fill={INK} />
      <path d="M 64 76 Q 80 74 82 62 Q 84 54 78 52" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="45" cy="30" rx="2.4" ry="1.6" fill={red === 'eyes' ? RED : PAPER} />
      <ellipse cx="56" cy="30" rx="2.4" ry="1.6" fill={red === 'eyes' ? RED : PAPER} />
      <Line d="M 40 36 l -8 -1 M 40 38 l -8 2 M 61 36 l 8 -1 M 61 38 l 8 2" c={PAPER} w={0.4} />
    </g>
  ),
  puppet: (red) => (
    <g>
      <path d="M 30 4 H 72 L 68 10 H 34 Z" fill={INK} />
      {[[40, 44], [60, 44], [50, 22], [44, 72], [56, 72]].map(([x, y], i) => (
        <line key={i} x1={36 + i * 8} y1="10" x2={x} y2={y} stroke={red === 'strings' ? RED : INK} strokeWidth="0.7" />
      ))}
      <g transform="translate(50 50) scale(0.62) translate(-50 -46)">
        <Figure coat="suit" arms="out" />
      </g>
    </g>
  ),
  ledger: (red) => (
    <g>
      <path d="M 8 24 L 50 30 L 92 24 L 92 72 L 50 78 L 8 72 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <path d="M 50 30 V 78" stroke={INK} strokeWidth="1.2" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <line x1="14" y1={34 + i * 5} x2="46" y2={36 + i * 5} stroke={INK} strokeWidth="0.4" />
          <line x1="54" y1={36 + i * 5} x2="86" y2={34 + i * 5} stroke={INK} strokeWidth="0.4" />
        </g>
      ))}
      <path d="M 30 30 V 75 M 70 30 V 75" stroke={INK} strokeWidth="0.4" />
      <path d="M 70 60 L 92 8 L 95 9 L 74 62 Z" fill={INK} />
      {red === 'ink' && <path d="M 64 62 q 8 -2 10 4 q -2 6 -10 4 q -6 -4 0 -8 Z" fill={RED} />}
    </g>
  ),
  hourglass: (red) => (
    <g>
      <rect x="28" y="6" width="44" height="5" fill={INK} />
      <rect x="28" y="70" width="44" height="5" fill={INK} />
      <path d="M 32 11 H 68 Q 68 30 52 40 Q 68 50 68 70 H 32 Q 32 50 48 40 Q 32 30 32 11 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <path d="M 37 18 H 63 Q 60 30 50 38 Q 40 30 37 18 Z" fill={red === 'sand' ? RED : hatch} />
      <path d="M 50 40 V 60" stroke={red === 'sand' ? RED : INK} strokeWidth="0.8" />
      <path d="M 36 70 Q 38 60 50 58 Q 62 60 64 70 Z" fill={red === 'sand' ? RED : hatch} />
      <path d="M 30 11 V 70 M 70 11 V 70" stroke={INK} strokeWidth="2" />
    </g>
  ),
  envelope: (red) => (
    <g>
      <rect x="20" y="14" width="40" height="22" fill={PAPER} stroke={INK} strokeWidth="1" transform="rotate(-14 40 25)" />
      <text x="38" y="30" fontSize="9" fill={INK} fontFamily="serif" transform="rotate(-14 40 25)">$</text>
      <rect x="14" y="30" width="72" height="44" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <path d="M 14 30 L 50 56 L 86 30" fill="none" stroke={INK} strokeWidth="1.2" />
      <path d="M 14 74 L 42 50 M 86 74 L 58 50" stroke={INK} strokeWidth="0.7" />
      <path d="M 14 30 L 50 56 L 86 30 Z" fill={hatchLight} />
      <circle cx="50" cy="55" r="6" fill={red === 'seal' ? RED : INK} stroke={RED_DARK} strokeWidth="0.6" />
      <path d="M 47 55 h 6 M 50 52 v 6" stroke={PAPER} strokeWidth="0.8" />
    </g>
  ),
  phone: (red) => (
    <g>
      <path d="M 18 74 L 24 46 Q 26 40 32 40 H 68 Q 74 40 76 46 L 82 74 Z" fill={INK} />
      <circle cx="50" cy="58" r="11" fill={PAPER} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 1.6;
        return <circle key={i} cx={50 + Math.cos(a) * 7.5} cy={58 + Math.sin(a) * 7.5} r="1.5" fill={INK} />;
      })}
      {phoneHandset(50, 30, 1.2, 0, red === 'cord')}
    </g>
  ),
  ticker: (red) => (
    <g>
      <path d="M 4 66 Q 20 50 34 60 T 64 52 T 96 30" fill="none" stroke={INK} strokeWidth="6" />
      <path d="M 4 66 Q 20 50 34 60 T 64 52 T 96 30" fill="none" stroke={PAPER} strokeWidth="4.4" />
      <path d="M 8 63 Q 20 52 34 60 T 64 52 T 92 33" fill="none" stroke={INK} strokeWidth="0.9" strokeDasharray="2 1.5 0.6 1.5" />
      <path d="M 58 32 L 74 12 L 90 32 H 80 V 46 H 68 V 32 Z" fill={red === 'arrow' ? RED : INK} stroke={INK} strokeWidth="0.6" />
      <path d="M 14 20 h 8 l -4 -8 Z" fill={INK} />
      <text x="28" y="22" fontSize="8" fill={INK} fontFamily="monospace">+⅛</text>
    </g>
  ),
  ballot: (red) => (
    <g>
      <path d="M 20 50 H 80 V 78 H 20 Z" fill={hatch} stroke={INK} strokeWidth="1.4" />
      <rect x="40" y="48" width="20" height="3" fill={INK} />
      <rect x="34" y="10" width="32" height="42" fill={PAPER} stroke={INK} strokeWidth="1.2" transform="rotate(8 50 30)" />
      <path d="M 40 22 L 58 40 M 58 22 L 40 40" stroke={red === 'x' ? RED : INK} strokeWidth="3.4" strokeLinecap="round" transform="rotate(8 50 30)" />
      {skull(50, 66, 0.7)}
    </g>
  ),
  hotdog: (red) => (
    <g>
      {/* the stand's umbrella */}
      <path d="M 50 14 V 46" stroke={INK} strokeWidth="1.6" />
      <path d="M 14 22 Q 50 2 86 22 Z" fill={INK} />
      <Gouge d="M 26 18 Q 32 10 38 8 M 50 6 V 20 M 62 8 Q 68 10 74 18" w={0.8} />
      <path d="M 14 22 q 6 4 12 0 q 6 4 12 0 q 6 4 12 0 q 6 4 12 0 q 6 4 12 0 q 6 4 12 0" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      {/* the vendor, dead since 1959, behind the counter */}
      <g transform="translate(50 64) scale(0.74) translate(-50 -64)">
        <Figure coat="apron" hat="cap" arms="out" />
      </g>
      {/* the cart */}
      <rect x="12" y="50" width="76" height="20" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <rect x="12" y="50" width="76" height="20" fill={hatchLight} />
      <rect x="18" y="53" width="64" height="9" fill={red === 'sign' ? RED : INK} />
      <text x="50" y="60" fontSize="6.4" textAnchor="middle" fill={PAPER} fontFamily="serif" fontWeight="bold" letterSpacing="0.6">
        NO KETCHUP
      </text>
      <circle cx="24" cy="73" r="5" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <circle cx="76" cy="73" r="5" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <circle cx="24" cy="73" r="1.2" fill={INK} />
      <circle cx="76" cy="73" r="1.2" fill={INK} />
      {/* a Polish with everything, on the counter */}
      <path d="M 60 47 q 9 -3 18 0 q 1 3 -2 3 q -7 -2 -14 0 q -3 0 -2 -3 Z" fill={hatch} stroke={INK} strokeWidth="0.7" />
      <path d="M 61 46.5 q 8 -3 16 0" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  grave: (red) => (
    <g>
      <path d="M 0 70 Q 50 60 100 70 V 80 H 0 Z" fill={hatch} stroke={INK} strokeWidth="0.8" />
      <path d="M 30 72 V 28 Q 30 10 50 10 Q 70 10 70 28 V 72 Z" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <path d="M 34 72 V 28 Q 34 14 50 14" fill="none" stroke={INK} strokeWidth="0.5" />
      <path d="M 62 72 V 30 Q 62 14 50 14 Q 66 14 66 30 V 72 Z" fill={hatch} />
      {skull(50, 36, 1)}
      <Line d="M 40 54 h 20 M 42 59 h 16" w={0.7} />
      {red === 'dust' && Array.from({ length: 14 }, (_, i) => <circle key={i} cx={16 + ((i * 41) % 70)} cy={66 - ((i * 17) % 22)} r="0.9" fill={RED} />)}
    </g>
  ),
  chain: (red) => (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={10 + i * 13} cy={24 + i * 4} rx="7" ry="4.4" fill="none" stroke={INK} strokeWidth="2.6" transform={`rotate(${i % 2 ? 70 : 10} ${10 + i * 13} ${24 + i * 4})`} />
      ))}
      <path d="M 72 52 Q 72 40 80 40 Q 88 40 88 52" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="66" y="50" width="28" height="24" rx="3" fill={red === 'lock' ? RED : INK} stroke={INK} strokeWidth="1" />
      <circle cx="80" cy="60" r="2.2" fill={PAPER} />
      <path d="M 80 61 v 6" stroke={PAPER} strokeWidth="1.6" />
    </g>
  ),
  ghost: (red) => (
    <g>
      <path d="M 26 78 L 30 30 Q 32 8 50 8 Q 68 8 70 30 L 74 78 L 66 70 L 58 78 L 50 70 L 42 78 L 34 70 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      <path d="M 60 12 Q 68 16 70 30 L 74 78 L 66 70 L 62 74 Q 64 40 60 12 Z" fill={hatch} />
      <ellipse cx="42" cy="30" rx="3.6" ry="5" fill={INK} />
      <ellipse cx="58" cy="30" rx="3.6" ry="5" fill={INK} />
      <ellipse cx="50" cy="46" rx="5" ry="8" fill={red === 'mouth' ? RED : INK} />
    </g>
  ),
  tv: (red) => (
    <g>
      <rect x="12" y="12" width="76" height="56" rx="6" fill={INK} />
      <rect x="18" y="18" width="52" height="44" rx="6" fill={PAPER} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1="19" y1={21 + i * 4} x2="69" y2={21 + i * 4} stroke={INK} strokeWidth="0.35" />
      ))}
      <g transform="translate(44 44) scale(0.5) translate(-50 -46)">
        <Figure coat="suit" arms="up" red="tie" />
      </g>
      <circle cx="79" cy="28" r="3" fill={PAPER} />
      <circle cx="79" cy="40" r="3" fill={red ? RED : PAPER} />
      <path d="M 36 12 L 26 2 M 64 12 L 74 2" stroke={INK} strokeWidth="1.2" />
      <rect x="22" y="68" width="8" height="8" fill={INK} />
      <rect x="70" y="68" width="8" height="8" fill={INK} />
    </g>
  ),
  pager: (red) => (
    <g>
      <rect x="22" y="22" width="56" height="38" rx="5" fill={INK} />
      <rect x="28" y="28" width="38" height="16" fill={red ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      <text x="47" y="40" fontSize="8" textAnchor="middle" fill={red ? PAPER : INK} fontFamily="monospace">911</text>
      <circle cx="70" cy="36" r="3" fill={PAPER} />
      <rect x="30" y="50" width="8" height="4" fill={PAPER} />
      <rect x="44" y="50" width="8" height="4" fill={PAPER} />
      <Gouge d="M 26 58 h 48" w={0.6} />
    </g>
  ),
  rosary: (red) => (
    <g>
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2;
        return <circle key={i} cx={50 + Math.cos(a) * 24} cy={30 + Math.sin(a) * 18} r={i % 10 === 0 ? 2.4 : 1.7} fill={i % 10 === 0 && red ? RED : INK} />;
      })}
      {[52, 57, 62].map((y) => (
        <circle key={y} cx="50" cy={y} r="1.7" fill={INK} />
      ))}
      <path d="M 50 64 V 80 M 44 70 H 56" stroke={INK} strokeWidth="3" />
    </g>
  ),
  lighter: (red) => (
    <g>
      <path d="M 40 12 C 34 4 46 -2 48 6 C 52 0 58 6 52 12 Z" fill={red ? RED : INK} />
      <rect x="34" y="12" width="30" height="16" rx="2" fill={hatch} stroke={INK} strokeWidth="1.2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={38 + i * 5} cy="20" r="1.3" fill={PAPER} stroke={INK} strokeWidth="0.4" />
      ))}
      <rect x="32" y="28" width="34" height="44" rx="3" fill={INK} />
      <Gouge d="M 36 34 v 32 M 34 46 h 30" w={0.7} />
      <text x="50" y="62" fontSize="6" textAnchor="middle" fill={PAPER} fontFamily="serif">’68</text>
    </g>
  ),
  ticket: (red) => (
    <g>
      <rect x="16" y="20" width="68" height="42" rx="4" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <rect x="16" y="20" width="68" height="10" fill={INK} />
      <text x="50" y="28" fontSize="6" textAnchor="middle" fill={PAPER} fontFamily="sans-serif" fontWeight="bold">CTA</text>
      <rect x="22" y="44" width="56" height="5" fill={red ? RED : INK} />
      <Line d="M 22 36 h 30 M 22 40 h 20" w={0.6} />
    </g>
  ),
  watch: (red) => (
    <g>
      <rect x="40" y="2" width="20" height="18" fill={hatch} stroke={INK} strokeWidth="1" />
      <rect x="40" y="60" width="20" height="18" fill={hatch} stroke={INK} strokeWidth="1" />
      <circle cx="50" cy="40" r="22" fill={INK} />
      <circle cx="50" cy="40" r="17" fill={PAPER} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <line key={i} x1={50 + Math.cos(a) * 13} y1={40 + Math.sin(a) * 13} x2={50 + Math.cos(a) * 16} y2={40 + Math.sin(a) * 16} stroke={INK} strokeWidth="0.9" />;
      })}
      <path d="M 50 40 L 50 28 M 50 40 L 58 44" stroke={red ? RED : INK} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  card: (red) => (
    <g>
      <rect x="18" y="16" width="64" height="44" rx="3" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <circle cx="34" cy="36" r="9" fill={red ? RED : INK} />
      <text x="34" y="39" fontSize="7" textAnchor="middle" fill={PAPER} fontFamily="serif">1546</text>
      <Line d="M 48 28 h 28 M 48 34 h 24 M 48 40 h 26 M 48 46 h 18" w={0.7} />
    </g>
  ),
  // small extras
  skull: () => <g>{skull(50, 38, 3)}</g>,
  coin: (red) => <g>{coin(50, 40, 24, red === 'coin')}</g>,
  flame: (red) => (
    <g>
      {flameShape(50, 78, 70, 26)}
      {flameShape(50, 76, 40, 14, red === 'ember' ? RED : INK)}
      {flameShape(28, 78, 30, 10, hatchLight)}
      {flameShape(72, 78, 28, 10, hatchLight)}
    </g>
  ),

  // ---------------------------------------------------------------- Night 2
  kid: (red) => (
    <g>
      <Ground w={20} />
      <Figure s={0.82} coat="jacket" hat="cap" red={red === 'jacket' ? 'jacket' : undefined} />
      {red === 'grin' && <path d="M 47.6 26.4 Q 50 28.4 52.4 26.4" fill="none" stroke={RED} strokeWidth="0.9" />}
    </g>
  ),
  caller: (red) => (
    <g>
      <Ground w={22} />
      <Figure coat="coat" head="face" arms="hold" />
      {/* the receiver at his ear, the cord hanging all the way to the phone on the floor */}
      <g transform="translate(58.5 20.5) rotate(78) scale(0.38)">
        <path d="M -16 -6 Q -18 -12 -12 -13 L -8 -13 Q -5 -12 -6 -8 L -7 -4 Q 0 -1 7 -4 L 6 -8 Q 5 -12 8 -13 L 12 -13 Q 18 -12 16 -6 Q 12 4 0 5 Q -12 4 -16 -6 Z" fill={INK} />
      </g>
      <path d="M 60 29 q 6 5 2 11 q -4 6 2 11 q 6 6 2 12 q -2 4 6 9" fill="none" stroke={red === 'cord' ? RED : INK} strokeWidth="1.2" />
      <path d="M 64 77 L 67 71 Q 68 69 71 69 H 79 Q 82 69 83 71 L 86 77 Z" fill={INK} />
      <circle cx="75" cy="73.5" r="2.4" fill={PAPER} stroke={INK} strokeWidth="0.5" />
    </g>
  ),
  record: (red) => (
    <g>
      <circle cx="46" cy="42" r="31" fill={INK} />
      {[27, 23, 19, 15].map((r) => (
        <circle key={r} cx="46" cy="42" r={r} fill="none" stroke={PAPER} strokeWidth="0.35" opacity="0.55" />
      ))}
      <path d="M 28 22 Q 38 15 50 16" fill="none" stroke={PAPER} strokeWidth="1.4" opacity="0.45" />
      <circle cx="46" cy="42" r="9.5" fill={red === 'label' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      <path d="M 40 40 H 52 M 41 44 H 51" stroke={red === 'label' ? PAPER : INK} strokeWidth="0.6" />
      <circle cx="46" cy="42" r="1.3" fill={INK} />
      {/* the tone arm, and the music drifting off */}
      <path d="M 90 8 L 84 12 L 66 40" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <rect x="62" y="38" width="7" height="4" fill={INK} transform="rotate(30 65 40)" />
      <ellipse cx="86" cy="58" rx="3" ry="2.2" fill={INK} transform="rotate(-20 86 58)" />
      <path d="M 88.6 57 V 44 L 94 46" fill="none" stroke={INK} strokeWidth="1" />
      <ellipse cx="10" cy="70" rx="2.6" ry="1.9" fill={INK} transform="rotate(-20 10 70)" />
      <path d="M 12.4 69 V 58" fill="none" stroke={INK} strokeWidth="0.9" />
    </g>
  ),
  orion: (red) => (
    <g>
      <Ground w={24} />
      <Figure coat="jacket" head="hair" arms="hold" />
      {/* the headset: a band over his head, the mic at his mouth */}
      <path d="M 42 18 Q 50 5.5 58 18" fill="none" stroke={INK} strokeWidth="1.6" />
      <rect x="40" y="16" width="4" height="6.5" rx="1" fill={INK} />
      <path d="M 42 22 Q 43 28 49 27.5" fill="none" stroke={INK} strokeWidth="1" />
      <circle cx="49.8" cy="27.4" r="1.3" fill={INK} />
      {/* Orion's belt across his chest; the rest of the hunter in the sky */}
      {[
        [43.5, 45],
        [50, 43],
        [56.5, 41],
      ].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 2.6)} fill={red === 'belt' ? RED : PAPER} stroke={INK} strokeWidth="0.5" />
      ))}
      {[
        [18, 12],
        [82, 10],
        [14, 48],
        [87, 52],
        [27, 28],
        [74, 26],
      ].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 1.7)} fill={INK} />
      ))}
    </g>
  ),
  mannequin: (red) => (
    <g>
      <path d="M 50 66 V 77 M 38 77.5 H 62" stroke={INK} strokeWidth="2.4" />
      <Figure coat="dress" head="blank" legs="robe" arms="down" />
      {/* where the arms come off */}
      <Gouge d="M 40.5 33 l 3 3 M 59.5 33 l -3 3" w={0.7} />
      {red === 'scarf' ? (
        <Red d="M 41 29.5 Q 50 34 59 29.5 L 59 33.5 Q 50 38 41 33.5 Z M 54 33.5 L 58.5 47 L 54.5 48 L 51 35 Z" w={0.5} />
      ) : (
        <Shade d="M 41 29.5 Q 50 34 59 29.5 L 59 33.5 Q 50 38 41 33.5 Z" w={0.6} />
      )}
      {/* a price tag on a string */}
      <path d="M 59 40 Q 66 44 68 50" fill="none" stroke={INK} strokeWidth="0.5" />
      <path d="M 66 50 L 72 50 L 74 56 L 68 58 Z" fill={PAPER} stroke={INK} strokeWidth="0.6" />
    </g>
  ),
  bus: (red) => (
    <g>
      <rect x="18" y="8" width="64" height="62" rx="11" fill={INK} />
      <path d="M 24 24 H 76 V 45 H 24 Z" fill={hatchLight} stroke={PAPER} strokeWidth="0.8" />
      <path d="M 50 24 V 45" stroke={INK} strokeWidth="2.2" />
      <rect x="30" y="12" width="40" height="9" fill={red === 'sign' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      <text x="50" y="19" fontSize="6.6" textAnchor="middle" fill={red === 'sign' ? PAPER : INK} fontFamily="Georgia, serif" letterSpacing="0.6">
        63 OWL
      </text>
      <circle cx="28" cy="57" r="5" fill={PAPER} stroke={INK} strokeWidth="1" />
      <circle cx="72" cy="57" r="5" fill={PAPER} stroke={INK} strokeWidth="1" />
      <path d="M 40 52 H 60 M 40 55.5 H 60 M 40 59 H 60" stroke={PAPER} strokeWidth="0.9" />
      <rect x="14" y="66" width="72" height="5.5" fill={hatch} stroke={INK} strokeWidth="1" />
      <rect x="22" y="71" width="10" height="6" fill={INK} />
      <rect x="68" y="71" width="10" height="6" fill={INK} />
      {/* nobody at the wheel */}
      <circle cx="37" cy="36" r="3" fill="none" stroke={PAPER} strokeWidth="0.7" />
    </g>
  ),
  doctor: (red) => {
    const [l, r] = hands(50, 1, 'down');
    return (
      <g>
        <Ground w={24} />
        <Figure coat="coat" head="face" hat="fedora" />
        <path d="M 45.6 23.8 Q 48 22.6 50 23.8 Q 52 22.6 54.4 23.8 Q 52 25.4 50 24.6 Q 48 25.4 45.6 23.8 Z" fill={INK} />
        <path d={`M ${r[0] - 6} ${r[1] + 2} h 14 l 3 10 h -20 Z`} fill={INK} />
        <path d={`M ${r[0] - 2} ${r[1] + 2} q 3 -4.5 6 0`} fill="none" stroke={INK} strokeWidth="1.1" />
        <Gouge d={`M ${r[0] - 4} ${r[1] + 7} h 14`} w={0.6} />
        <circle cx={l[0]} cy={l[1]} r="2.5" fill={red === 'gloves' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
        <circle cx={r[0]} cy={r[1]} r="2.5" fill={red === 'gloves' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
        {/* the hotel behind him: a turret and too many windows */}
        <path d="M 4 76 V 30 L 12 22 L 20 30 V 76" fill="none" stroke={INK} strokeWidth="0.8" />
        {[36, 46, 56, 66].map((y) => (
          <rect key={y} x="9" y={y} width="6" height="5" fill={hatch} stroke={INK} strokeWidth="0.4" />
        ))}
      </g>
    );
  },
  zora: (red) => (
    <g>
      <Figure coat="dress" head="veil" legs="robe" arms="hold" />
      <path d="M 38 77 L 43 68 H 57 L 62 77 Z" fill={INK} />
      <circle cx="50" cy="57" r="11.5" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <path d="M 42.5 53 Q 44.5 48.5 49 47.5" fill="none" stroke={INK} strokeWidth="0.7" />
      <path d={starPath(51.5, 59, 3.4)} fill={red === 'star' ? RED : INK} />
      {[
        [20, 18],
        [80, 14],
        [14, 44],
        [86, 40],
      ].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 2)} fill={INK} />
      ))}
    </g>
  ),
  guitar: (red) => (
    <g transform="rotate(-32 50 42)">
      <ellipse cx="50" cy="57" rx="16" ry="14" fill={INK} />
      <ellipse cx="50" cy="39" rx="11.5" ry="10.5" fill={INK} />
      <circle cx="50" cy="48" r="4.6" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      <rect x="47.6" y="4" width="4.8" height="33" fill={INK} />
      <rect x="45.6" y="-4" width="8.8" height="10" rx="2" fill={INK} />
      {[-2.4, 2.4].map((dx) =>
        [-1, 3, 7].map((dy) => <circle key={`${dx}${dy}`} cx={50 + dx * 1.8} cy={dy} r="0.9" fill={PAPER} />),
      )}
      {[48.4, 49.5, 50.5, 51.6].map((x) => (
        <path key={x} d={`M ${x} -2 V 66`} stroke={red === 'strings' ? RED : PAPER} strokeWidth="0.35" />
      ))}
      <rect x="44" y="63" width="12" height="2.4" fill={PAPER} />
    </g>
  ),

  // ---------------------------------------------------------------- Night 3
  detective: (red) => {
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        <Ground w={24} />
        <Figure coat="coat" head="hair" arms="hold" />
        {/* the collar up, the belt of the trench coat */}
        <Gouge d="M 43 33 L 47 40 M 57 33 L 53 40 M 40 50 H 60" w={0.8} />
        {/* the badge, held out */}
        <path d={badgePath(l[0], l[1] - 4, 4.4)} fill={red === 'badge' ? RED : PAPER} stroke={INK} strokeWidth="0.7" />
        <circle cx={l[0]} cy={l[1] - 4} r="1.2" fill={INK} />
      </g>
    );
  },
  cop: (red) => (
    <g>
      <Ground w={22} />
      <Figure coat="coat" hat="peaked" />
      <path d={badgePath(44, 40, 3.2)} fill={red === 'badge' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      <Gouge d="M 41 52 H 59" w={1.1} />
      <path d="M 57 52 v 9" stroke={PAPER} strokeWidth="1.4" />
    </g>
  ),
  revolver: (red) => (
    <g transform="rotate(-12 50 40)">
      {/* barrel, cylinder, frame, grip */}
      <rect x="40" y="28" width="44" height="7" rx="1" fill={INK} />
      <rect x="80" y="26" width="3" height="3" fill={INK} />
      <path d="M 26 26 H 44 V 42 H 30 Z" fill={INK} />
      <rect x="34" y="27" width="12" height="13" rx="3" fill={hatch} stroke={INK} strokeWidth="1" />
      <Gouge d="M 36 30 H 44 M 36 33.5 H 44 M 36 37 H 44" w={0.6} />
      <path d="M 24 24 L 28 22 L 31 26 Z" fill={INK} />
      <path d="M 26 40 L 22 66 Q 21 70 26 70 L 34 70 Q 37 69 36 65 L 34 42 Z" fill={INK} />
      <Gouge d="M 25 48 L 27 64 M 29 47 L 31 64" w={0.5} />
      {/* the trigger and guard */}
      <path d="M 34 42 Q 40 52 46 42" fill="none" stroke={INK} strokeWidth="1.6" />
      <path d="M 39 42 L 40 48" stroke={INK} strokeWidth="1.3" />
      {red === 'flash' && <Red d="M 86 31.5 L 96 24 L 93 30 L 99 31.5 L 93 33 L 96 39 Z" w={0.5} />}
    </g>
  ),
  lamp: (red) => (
    <g>
      <path d="M 50 0 V 20" stroke={INK} strokeWidth="1" />
      <path d="M 36 34 L 44 20 H 56 L 64 34 Z" fill={INK} />
      <circle cx="50" cy="36" r="4.4" fill={red === 'bulb' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      {/* the light falling on a table and an empty chair */}
      <path d="M 38 38 L 18 70 H 82 L 62 38 Z" fill={hatchLight} opacity="0.7" />
      <rect x="20" y="68" width="60" height="4" fill={INK} />
      <path d="M 26 72 V 80 M 74 72 V 80" stroke={INK} strokeWidth="2" />
      <path d="M 82 52 V 72 M 82 60 H 94 V 80 M 82 72 V 80" fill="none" stroke={INK} strokeWidth="2" />
    </g>
  ),
  dog: (red) => (
    <g>
      <Ground w={30} />
      {/* a German shepherd, sitting up, ears up */}
      <path d="M 34 76 Q 30 58 38 46 Q 42 40 48 38 L 50 28 Q 51 22 56 20 L 58 12 L 61 19 L 64 13 L 65 21 Q 70 23 74 27 Q 72 30 66 30 Q 63 34 62 40 Q 70 52 68 76 Z" fill={INK} />
      <path d="M 34 76 Q 22 74 18 64" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <Gouge d="M 44 56 Q 48 66 46 76 M 56 50 Q 60 62 58 76" w={0.7} />
      <circle cx="62" cy="24" r="1" fill={PAPER} />
      <path d="M 52 34 Q 58 37 63 33" fill="none" stroke={red === 'collar' ? RED : PAPER} strokeWidth="2" />
    </g>
  ),
  drawer: (red) => (
    <g>
      {/* the wall of drawers, one pulled out with somebody under a sheet */}
      <rect x="6" y="6" width="88" height="40" fill={INK} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={10 + c * 42} y={9 + r * 12.5} width="38" height="10" fill={hatch} stroke={PAPER} strokeWidth="0.5" />),
      )}
      <path d="M 10 46 L 4 72 H 96 L 90 46 Z" fill={PAPER} stroke={INK} strokeWidth="1" />
      <path d="M 14 62 Q 22 50 36 54 Q 52 46 66 54 Q 80 50 88 62 Z" fill={hatchLight} stroke={INK} strokeWidth="0.8" />
      <path d="M 88 62 L 92 66" stroke={INK} strokeWidth="0.6" />
      <rect x="90" y="64" width="7" height="10" fill={red === 'tag' ? RED : PAPER} stroke={INK} strokeWidth="0.6" transform="rotate(14 93 69)" />
      <rect x="4" y="72" width="92" height="3" fill={INK} />
    </g>
  ),
  redjacket: (red) => (
    <g>
      <Ground w={24} />
      <Figure coat="jacket" head="blank" red={red === 'jacket' ? 'jacket' : undefined} arms="out" />
      {/* nothing above the collar: the head is a hole in the picture */}
      <ellipse cx="50" cy="20" rx="7" ry="8.4" fill={PAPER} stroke={INK} strokeWidth="0.6" strokeDasharray="1.2 1.4" />
      {/* the trader's badge, and order slips falling from his hands */}
      <rect x="53" y="36" width="6" height="7" fill={PAPER} stroke={INK} strokeWidth="0.6" />
      <path d="M 54 38.5 h 4 M 54 40.5 h 3" stroke={INK} strokeWidth="0.4" />
      {[
        [18, 52, -20],
        [24, 64, 15],
        [78, 50, 25],
        [84, 63, -10],
        [72, 70, 40],
      ].map(([x, y, r], i) => (
        <rect key={i} x={x} y={y} width="7" height="5" fill={PAPER} stroke={INK} strokeWidth="0.6" transform={`rotate(${r} ${x + 3.5} ${y + 2.5})`} />
      ))}
    </g>
  ),

  // ---------------------------------------------------------------- papers, pills, the vault
  paper: (red) => (
    <g>
      {/* a document, folded once, typed, signed, sealed */}
      <path d="M 26 6 H 66 L 76 16 V 76 H 26 Z" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <path d="M 66 6 V 16 H 76" fill={hatchLight} stroke={INK} strokeWidth="0.9" />
      <path d="M 32 14 H 58" stroke={INK} strokeWidth="1.6" />
      {[22, 27, 32, 37, 42, 47, 52].map((y, i) => (
        <path key={y} d={`M 32 ${y} H ${i % 3 === 2 ? 60 : 70}`} stroke={INK} strokeWidth="0.6" />
      ))}
      <path d="M 34 64 q 4 -6 8 0 t 8 0 t 8 -2" fill="none" stroke={INK} strokeWidth="0.9" />
      <circle cx="64" cy="64" r="7" fill={red === 'seal' ? RED : INK} />
      <circle cx="64" cy="64" r="4.6" fill="none" stroke={red === 'seal' ? RED_DARK : PAPER} strokeWidth="0.7" />
      <path d="M 60 70 L 58 77 L 62 74 L 64 78 L 66 74 L 70 77 L 68 70" fill={red === 'seal' ? RED : INK} />
    </g>
  ),
  pills: (red) => (
    <g>
      {/* an apothecary bottle, tipped over, the pills running out */}
      <g transform="rotate(-24 46 44)">
        <rect x="30" y="20" width="32" height="44" rx="4" fill={INK} />
        <rect x="36" y="12" width="20" height="9" rx="1.5" fill={hatch} stroke={INK} strokeWidth="1" />
        <rect x="33" y="32" width="26" height="18" fill={red === 'label' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
        <path d="M 37 38 H 55 M 37 42 H 52 M 37 46 H 54" stroke={red === 'label' ? PAPER : INK} strokeWidth="0.6" />
      </g>
      {[
        [60, 66],
        [68, 70],
        [76, 68],
        [72, 74],
        [84, 72],
        [64, 74],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="3" ry="1.8" fill={PAPER} stroke={INK} strokeWidth="0.6" transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
      <path d="M 10 78 H 92" stroke={INK} strokeWidth="1.2" />
    </g>
  ),
  vault: (red) => (
    <g>
      {/* an airtight door: the wheel, the bolts, and a gas line nobody asked about */}
      <circle cx="46" cy="42" r="32" fill={INK} />
      <circle cx="46" cy="42" r="26" fill={hatch} stroke={PAPER} strokeWidth="0.8" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={46 + Math.cos(a) * 29} cy={42 + Math.sin(a) * 29} r="1.4" fill={PAPER} />;
      })}
      <circle cx="46" cy="42" r="10" fill="none" stroke={PAPER} strokeWidth="2.4" />
      {[0, 60, 120].map((r) => (
        <path key={r} d="M 46 26 V 58" stroke={PAPER} strokeWidth="2.4" transform={`rotate(${r} 46 42)`} />
      ))}
      <circle cx="46" cy="42" r="3.4" fill={PAPER} />
      <path d="M 80 8 V 60 Q 80 66 86 66 H 98" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="76" y="30" width="8" height="8" fill={red === 'gas' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      <path d="M 72 34 H 88" stroke={INK} strokeWidth="1.4" />
    </g>
  ),

  // ---------------------------------------------------------------- Night 4
  cab: (red) => (
    <g>
      {/* a Checker, head on, on a wet street */}
      {red === 'lights' && (
        <g opacity="0.85">
          <path d="M 19 46 L 2 80 H 34 Z" fill={redHatch} />
          <path d="M 81 46 L 66 80 H 98 Z" fill={redHatch} />
        </g>
      )}
      <ellipse cx="50" cy="75" rx="44" ry="3" fill={hatch} />
      <rect x="39" y="9" width="22" height="8" rx="1.5" fill={red === 'sign' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
      <text x="50" y="15.4" fontSize="5.2" textAnchor="middle" fill={red === 'sign' ? PAPER : INK} fontFamily="Georgia, serif" letterSpacing="0.8">
        TAXI
      </text>
      <path d="M 25 35 L 31 17 H 69 L 75 35 Z" fill={INK} />
      <path d="M 29.5 33.5 L 34 20 H 66 L 70.5 33.5 Z" fill={hatchLight} stroke={PAPER} strokeWidth="0.7" />
      {/* somebody at the wheel, somebody in the back */}
      <path d="M 37 33.5 Q 37 26 41.5 25 Q 46 26 46 33.5 Z" fill={INK} />
      <circle cx="58" cy="27.5" r="2.6" fill="none" stroke={PAPER} strokeWidth="0.6" />
      <rect x="12" y="34" width="76" height="22" rx="4" fill={INK} />
      {/* the checker band */}
      {Array.from({ length: 19 }, (_, i) => (
        <g key={i}>
          <rect x={12 + i * 4} y={i % 2 ? 44 : 46} width="4" height="2" fill={PAPER} />
        </g>
      ))}
      <rect x="37" y="37" width="26" height="12" rx="1" fill={hatch} stroke={PAPER} strokeWidth="0.6" />
      {[40, 44, 48, 52, 56, 60].map((x) => (
        <path key={x} d={`M ${x} 38.5 V 47.5`} stroke={INK} strokeWidth="0.9" />
      ))}
      {[18.5, 81.5].map((x) => (
        <g key={x}>
          <circle cx={x} cy="41" r="4.2" fill={red === 'lights' ? RED : PAPER} stroke={INK} strokeWidth="1" />
          <circle cx={x + (x < 50 ? 8.5 : -8.5)} cy="41" r="3.2" fill={red === 'lights' ? RED : PAPER} stroke={INK} strokeWidth="1" />
        </g>
      ))}
      <rect x="8" y="54" width="84" height="5" rx="2" fill={PAPER} stroke={INK} strokeWidth="1" />
      <rect x="46" y="55" width="8" height="3" fill={INK} />
      <rect x="14" y="58" width="13" height="16" rx="2.5" fill={INK} />
      <rect x="73" y="58" width="13" height="16" rx="2.5" fill={INK} />
    </g>
  ),
  cabbie: (red) => {
    const [l, r] = hands(50, 1, 'hold');
    const wx = (l[0] + r[0]) / 2 - 1;
    const wy = (l[1] + r[1]) / 2;
    return (
      <g>
        <Ground w={24} />
        <Figure coat="jacket" head="old" hat="cap" arms="hold" />
        {/* the cap, with the medallion pinned to it */}
        <path d="M 42.5 13.2 Q 50 5.2 57.5 13.2 L 63 14.6 L 42.5 14.8 Z" fill={red === 'cap' ? RED : INK} stroke={INK} strokeWidth="0.6" />
        <rect x="47" y="9.4" width="4.4" height="3" fill={PAPER} stroke={INK} strokeWidth="0.4" />
        {/* the wheel in her hands */}
        <circle cx={wx} cy={wy} r="10" fill="none" stroke={PAPER} strokeWidth="3.4" />
        <circle cx={wx} cy={wy} r="10" fill="none" stroke={INK} strokeWidth="1.8" />
        <path d={`M ${wx - 10} ${wy} H ${wx + 10} M ${wx} ${wy} V ${wy + 10}`} stroke={INK} strokeWidth="1.3" />
        <circle cx={wx} cy={wy} r="2.4" fill={INK} />
      </g>
    );
  },
  fare: (red) => {
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        {/* the curb, a puddle, the rain still coming off him */}
        <path d="M 6 76 H 94" stroke={INK} strokeWidth="1" />
        <ellipse cx="50" cy="77" rx="28" ry="2.6" fill={hlines} stroke={INK} strokeWidth="0.4" />
        <Figure coat="coat" head="face" hat="fedora" arms="hold" />
        {[
          [36, 70],
          [64, 70],
          [42, 72],
          [59, 73],
          [33, 62],
        ].map(([x, y], i) => (
          <path key={i} d={`M ${x} ${y} q -0.8 2 0 3 q 0.8 -1 0 -3 Z`} fill={INK} />
        ))}
        {/* the slip of paper with the address on it */}
        <g transform={`rotate(-14 ${l[0]} ${l[1]})`}>
          <rect x={l[0] - 3} y={l[1] - 8} width="11" height="8" fill={red === 'slip' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
          <path d={`M ${l[0] - 1} ${l[1] - 5.5} h 7 M ${l[0] - 1} ${l[1] - 3} h 5`} stroke={red === 'slip' ? PAPER : INK} strokeWidth="0.5" />
        </g>
      </g>
    );
  },
  radio: (red) => (
    <g>
      {/* under the dash: the two-way, the dial lit, the handset on its hook */}
      <path d="M 2 64 Q 50 54 98 64 V 80 H 2 Z" fill={hatch} stroke={INK} strokeWidth="1" />
      <rect x="12" y="30" width="58" height="27" rx="2.5" fill={INK} />
      <rect x="16" y="34" width="23" height="13" fill={PAPER} stroke={INK} strokeWidth="0.6" />
      {[18, 21, 24, 27, 30, 33, 36].map((x) => (
        <path key={x} d={`M ${x} 35 V ${x % 2 ? 38 : 37}`} stroke={INK} strokeWidth="0.5" />
      ))}
      <path d="M 29 46 L 26 36" stroke={RED} strokeWidth="0.9" />
      {[35, 38, 41, 44, 47, 50].map((y) => (
        <path key={y} d={`M 44 ${y} H 66`} stroke={PAPER} strokeWidth="0.7" />
      ))}
      <circle cx="20" cy="52" r="2.4" fill={PAPER} stroke={INK} strokeWidth="0.5" />
      <circle cx="29" cy="52" r="2.4" fill={PAPER} stroke={INK} strokeWidth="0.5" />
      <circle cx="64" cy="53" r="1.8" fill={red === 'light' ? RED : PAPER} />
      {/* the voice coming out of it */}
      <path d="M 74 37 q 4 5 0 10 M 78 34 q 6 8 0 16" fill="none" stroke={INK} strokeWidth="0.9" />
      {/* the handset, and its cord curling down to the dash */}
      <g transform="rotate(16 86 20)">
        <rect x="80" y="8" width="12" height="20" rx="5" fill={INK} />
        <Gouge d="M 83 12 H 89 M 83 14.5 H 89 M 83 17 H 89" w={0.6} />
        <rect x="84.5" y="20" width="3" height="4" fill={PAPER} />
      </g>
      <path d="M 84 29 q -4 3 0 5 q 4 2 0 5 q -4 3 0 5 q 4 2 0 5 q -4 3 -10 5" fill="none" stroke={INK} strokeWidth="1.2" />
    </g>
  ),
  sailor: (red) => (
    <g>
      {/* the ice off the end of the pier, in plates */}
      <path d="M 4 76 L 20 72 L 40 75 L 58 71 L 80 74 L 96 71 V 80 H 4 Z" fill={hatchLight} stroke={INK} strokeWidth="0.8" />
      <path d="M 20 72 L 24 80 M 58 71 L 55 80 M 80 74 L 84 80" stroke={INK} strokeWidth="0.6" />
      <Figure coat="jacket" head="face" />
      {/* the white cap, the scarf of a flier, a wet collar */}
      <path d="M 43 13.4 Q 43.5 7.5 50 7.5 Q 56.5 7.5 57 13.4 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" />
      <path d="M 42 13.4 H 58" stroke={INK} strokeWidth="1.6" />
      <path d="M 44 33 L 50 39 L 56 33 L 57 36 L 52 41 L 54 50 L 50 47 L 46 50 L 48 41 L 43 36 Z" fill={red === 'scarf' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      <path d="M 39 40 H 61 M 39.5 46 H 60.5" stroke={INK} strokeWidth="0.6" opacity="0.6" />
      {[
        [38, 58],
        [62, 59],
        [41, 64],
      ].map(([x, y], i) => (
        <path key={i} d={`M ${x} ${y} q -0.8 2 0 3 q 0.8 -1 0 -3 Z`} fill={INK} />
      ))}
    </g>
  ),
  flapper: (red) => (
    <g>
      <Ground w={20} />
      <Figure coat="dress" head="face" arms="down" />
      {/* a cloche hat pulled down to the brows */}
      <path d="M 42.4 17 Q 42 9 50 8.6 Q 58 9 57.6 17 Q 50 15 42.4 17 Z" fill={INK} />
      <path d="M 43 15 Q 50 13 57 15" stroke={PAPER} strokeWidth="0.7" fill="none" />
      <circle cx="56" cy="13" r="1.4" fill={PAPER} />
      {/* the beads, long enough to swing */}
      {Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const x = 44 + t * 12;
        const y = 33 + Math.sin(t * Math.PI) * 18;
        return <circle key={i} cx={x} cy={y} r="1" fill={red === 'beads' ? RED : PAPER} stroke={INK} strokeWidth="0.3" />;
      })}
      {/* the fringe of the hem */}
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M ${33.5 + i * 3} 69 l -0.6 5`} stroke={INK} strokeWidth="0.8" />
      ))}
    </g>
  ),
  doorman: (red) => (
    <g>
      {/* the awning over the door, scalloped */}
      <path d="M 4 4 H 96 V 12 Q 92 16 88 12 Q 84 16 80 12 Q 76 16 72 12 Q 68 16 64 12 Q 60 16 56 12 Q 52 16 48 12 Q 44 16 40 12 Q 36 16 32 12 Q 28 16 24 12 Q 20 16 16 12 Q 12 16 8 12 Q 6 14 4 12 Z" fill={hatch} stroke={INK} strokeWidth="0.8" />
      <Ground w={24} />
      <Figure coat="coat" head="old" hat="peaked" />
      {/* two rows of buttons, the braid on the shoulders */}
      {[38, 43, 48, 53, 58, 63].map((y) => (
        <g key={y}>
          <circle cx="45.5" cy={y} r="1" fill={red === 'buttons' ? RED : PAPER} />
          <circle cx="54.5" cy={y} r="1" fill={red === 'buttons' ? RED : PAPER} />
        </g>
      ))}
      <path d="M 37 34 L 42 33 M 63 34 L 58 33" stroke={PAPER} strokeWidth="1.6" />
      {/* the whistle */}
      <path d="M 50 25.5 L 57 26.5 L 57 29.5 L 52 29" fill={red === 'whistle' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      <path d="M 59 24 l 4 -2 M 59.5 27.5 h 5 M 59 31 l 4 2" stroke={INK} strokeWidth="0.7" />
    </g>
  ),
  hearse: (red) => (
    <g>
      <ellipse cx="50" cy="73" rx="46" ry="3" fill={hatch} />
      {/* a '59 Cadillac hearse in profile: long, low, finned */}
      <path d="M 4 60 L 5 52 Q 7 47 16 46 L 27 45 L 33 31 Q 34 29 37 29 H 84 Q 88 29 89 33 L 92 46 L 95 41 L 96 47 L 95 60 Z" fill={INK} />
      <path d="M 35 44 L 38.5 32 H 48 V 44 Z" fill={hatchLight} stroke={PAPER} strokeWidth="0.6" />
      <path d="M 51 32 H 86 L 88 44 H 51 Z" fill={hatch} stroke={PAPER} strokeWidth="0.6" />
      {/* curtains, and what's behind them */}
      {[54, 58, 62].map((x) => (
        <path key={x} d={`M ${x} 32.5 Q ${x + 1} 38 ${x} 43.5`} fill="none" stroke={PAPER} strokeWidth="0.5" />
      ))}
      <path d="M 66 41.5 L 69 37 H 84 L 86 41.5 Z" fill={red === 'coffin' ? RED : PAPER} stroke={INK} strokeWidth="0.6" />
      {/* the landau bar */}
      <path d="M 70 34 q 6 -3 9 2 q 3 5 8 2" fill="none" stroke={PAPER} strokeWidth="1.2" />
      <path d="M 5 51 H 94" stroke={PAPER} strokeWidth="0.7" />
      <circle cx="9" cy="50" r="1.8" fill={PAPER} />
      {[22, 79].map((x) => (
        <g key={x}>
          <circle cx={x} cy="61" r="8" fill={INK} stroke={PAPER} strokeWidth="0.6" />
          <circle cx={x} cy="61" r="3.4" fill={PAPER} stroke={INK} strokeWidth="0.8" />
        </g>
      ))}
    </g>
  ),
  marketman: (red) => {
    const [l, r] = hands(50, 1, 'out');
    const bx = r[0] - 1;
    return (
      <g>
        <Ground w={28} />
        <Figure coat="apron" head="old" arms="out" />
        {/* a bowler hat, sleeve garters */}
        <ellipse cx="50" cy="13.6" rx="9.5" ry="1.8" fill={INK} />
        <path d="M 43.6 13.6 Q 43.6 5 50 5 Q 56.4 5 56.4 13.6 Z" fill={INK} />
        <path d={`M 26 41.5 l 2.5 4 M 74 41.5 l -2.5 4`} stroke={PAPER} strokeWidth="1.6" />
        {/* the ledger in one hand */}
        <rect x={l[0] - 5} y={l[1] - 9} width="9" height="11" fill={PAPER} stroke={INK} strokeWidth="0.7" transform={`rotate(-8 ${l[0]} ${l[1]})`} />
        <path d={`M ${l[0] - 3} ${l[1] - 6} h 5 M ${l[0] - 3} ${l[1] - 4} h 5 M ${l[0] - 3} ${l[1] - 2} h 4`} stroke={INK} strokeWidth="0.4" transform={`rotate(-8 ${l[0]} ${l[1]})`} />
        {/* the brass scale in the other: a pan of coins, and a pan with somebody in it */}
        <path d={`M ${bx} ${r[1]} V ${r[1] + 6} M ${bx - 12} ${r[1] + 7} L ${bx + 12} ${r[1] + 5}`} stroke={INK} strokeWidth="1.2" />
        <path d={`M ${bx - 12} ${r[1] + 7} L ${bx - 16} ${r[1] + 19} M ${bx - 12} ${r[1] + 7} L ${bx - 8} ${r[1] + 19} M ${bx + 12} ${r[1] + 5} L ${bx + 8} ${r[1] + 17} M ${bx + 12} ${r[1] + 5} L ${bx + 16} ${r[1] + 17}`} stroke={INK} strokeWidth="0.5" />
        <path d={`M ${bx - 18} ${r[1] + 19} Q ${bx - 12} ${r[1] + 24} ${bx - 6} ${r[1] + 19} Z`} fill={INK} />
        <path d={`M ${bx + 6} ${r[1] + 17} Q ${bx + 12} ${r[1] + 22} ${bx + 18} ${r[1] + 17} Z`} fill={INK} />
        <circle cx={bx + 10} cy={r[1] + 15.6} r="1.6" fill={PAPER} stroke={INK} strokeWidth="0.4" />
        <circle cx={bx + 13.5} cy={r[1] + 15.6} r="1.6" fill={PAPER} stroke={INK} strokeWidth="0.4" />
        <g fill={red === 'scale' ? RED : PAPER} stroke={INK} strokeWidth="0.4">
          <circle cx={bx - 12} cy={r[1] + 11.6} r="1.6" />
          <path d={`M ${bx - 14} ${r[1] + 19} L ${bx - 13} ${r[1] + 13.4} H ${bx - 11} L ${bx - 10} ${r[1] + 19} Z`} />
        </g>
      </g>
    );
  },
  girl: (red) => (
    <g>
      {/* the cemetery gate behind her */}
      <path d="M 8 76 V 22 M 92 76 V 22 M 8 22 Q 50 6 92 22" fill="none" stroke={INK} strokeWidth="1.4" />
      {[18, 28, 72, 82].map((x) => (
        <g key={x}>
          <path d={`M ${x} 76 V 22`} stroke={INK} strokeWidth="0.9" />
          <path d={`M ${x - 1.6} 23 L ${x} 18.5 L ${x + 1.6} 23 Z`} fill={INK} />
        </g>
      ))}
      <Ground w={20} />
      <Figure coat="dress" head="hair" red={red === 'lips' ? 'lips' : undefined} />
      {/* the white dress */}
      <path d="M 37 33 L 63 33 L 68 70 L 32 70 Z" fill={PAPER} stroke={INK} strokeWidth="1.1" />
      <path d="M 40 56 Q 50 59 60 56 M 37 66 Q 50 69 63 66" fill="none" stroke={INK} strokeWidth="0.5" />
      <circle cx="56" cy="38" r="2" fill={red === 'flower' ? RED : INK} />
      {/* dancing shoes */}
      <path d="M 40 76 h 7 M 53 76 h 7" stroke={INK} strokeWidth="2.4" />
    </g>
  ),

  // ---------------------------------------------------------------- Night 5
  heaver: (red) => {
    const [l, r] = hands(50, 1, 'swing');
    return (
      <g>
        {/* a steam pipe along the ceiling, and its gauge */}
        <path d="M 0 7 H 100" stroke={INK} strokeWidth="3" />
        <path d="M 14 7 V 14" stroke={INK} strokeWidth="2" />
        <circle cx="14" cy="19" r="6" fill={PAPER} stroke={INK} strokeWidth="1.2" />
        <path d="M 14 19 L 18 15" stroke={red === 'gauge' ? RED : INK} strokeWidth="1.4" />
        <Ground w={26} />
        <Figure coat="apron" head="face" hat="cap" arms="swing" />
        {/* the coal shovel, loaded */}
        <path d={`M ${l[0]} ${l[1]} L ${r[0] + 12} ${r[1] - 3}`} stroke={INK} strokeWidth="2" />
        <path d={`M ${r[0] + 10} ${r[1] - 8} L ${r[0] + 23} ${r[1] - 10} L ${r[0] + 23} ${r[1] + 1} L ${r[0] + 11} ${r[1] + 2} Z`} fill={INK} />
        {[
          [r[0] + 14, r[1] - 10],
          [r[0] + 18, r[1] - 11.5],
          [r[0] + 21, r[1] - 10],
          [r[0] + 16, r[1] - 13.5],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill={red === 'coal' ? RED : INK} stroke={PAPER} strokeWidth="0.4" />
        ))}
      </g>
    );
  },
  watchman: (red) => {
    const [l] = hands(50, 1, 'hold');
    return (
      <g>
        {/* October 1871: the fire behind him */}
        {flameShape(12, 78, 34, 9, hatchLight)}
        {flameShape(86, 78, 40, 10, hatchLight)}
        {flameShape(94, 78, 22, 6, hatch)}
        <Ground w={24} />
        <Figure coat="coat" head="old" hat="peaked" arms="hold" />
        {/* the lantern */}
        <path d={`M ${l[0]} ${l[1]} V ${l[1] + 4}`} stroke={INK} strokeWidth="1" />
        <path d={`M ${l[0] - 3.6} ${l[1] + 4} H ${l[0] + 3.6} L ${l[0] + 3} ${l[1] + 13} H ${l[0] - 3} Z`} fill={red === 'lantern' ? RED : PAPER} stroke={INK} strokeWidth="0.9" />
        <path d={`M ${l[0] - 4.2} ${l[1] + 13.5} H ${l[0] + 4.2}`} stroke={INK} strokeWidth="1.6" />
      </g>
    );
  },
  operator: (red) => (
    <g>
      {/* the floor dial over the doors */}
      <path d="M 26 18 A 20 20 0 0 1 66 18 Z" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = Math.PI - (i / 6) * Math.PI;
        return <path key={i} d={`M ${46 + Math.cos(a) * 16} ${18 - Math.sin(a) * 16} L ${46 + Math.cos(a) * 19} ${18 - Math.sin(a) * 19}`} stroke={INK} strokeWidth="0.8" />;
      })}
      <path d="M 46 18 L 58 8" stroke={red === 'dial' ? RED : INK} strokeWidth="1.8" />
      {/* the gate, folded back */}
      <path d="M 70 22 V 78 M 96 22 V 78" stroke={INK} strokeWidth="1.2" />
      {[24, 34, 44, 54, 64].map((y) => (
        <path key={y} d={`M 70 ${y} L 96 ${y + 10} M 96 ${y} L 70 ${y + 10}`} stroke={INK} strokeWidth="0.7" />
      ))}
      <Ground w={20} x={40} />
      <Figure x={40} coat="suit" head="face" hat="peaked" />
    </g>
  ),
  wrench: (red) => (
    <g transform="rotate(-32 50 44)">
      {/* the handle */}
      <path d="M 6 40 H 64 V 48 H 6 Q 2 44 6 40 Z" fill={INK} />
      <circle cx="10" cy="44" r="1.6" fill={PAPER} />
      <Gouge d="M 16 42.5 H 60" w={0.6} />
      {/* the heel jaw, the hook jaw, the teeth */}
      <path d="M 62 37 H 84 V 44 H 70 V 50 H 62 Z" fill={INK} />
      <path d="M 68 24 H 90 V 31 H 77 V 35 H 68 Z" fill={red === 'jaw' ? RED : INK} />
      {[79, 82, 85, 88].map((x) => (
        <path key={x} d={`M ${x} 31 l 1.2 2 l 1.2 -2`} fill="none" stroke={red === 'jaw' ? RED_DARK : INK} strokeWidth="0.8" />
      ))}
      {[72, 75, 78, 81].map((x) => (
        <path key={x} d={`M ${x} 37 l 1.2 -2 l 1.2 2`} fill="none" stroke={INK} strokeWidth="0.8" />
      ))}
      {/* the knurled nut */}
      <rect x="64" y="33" width="9" height="4" fill={hatch} stroke={INK} strokeWidth="0.6" />
    </g>
  ),
  keyring: (red) => (
    <g>
      <circle cx="46" cy="24" r="14" fill="none" stroke={INK} strokeWidth="2.4" />
      {/* keys off the ring, every shape a building needs */}
      {[-56, -28, 0, 26, 52].map((deg, i) => {
        const a = (deg * Math.PI) / 180 + Math.PI / 2;
        const x = 46 + Math.cos(a) * 14;
        const y = 24 + Math.sin(a) * 14;
        return (
          <g key={i} transform={`rotate(${deg} ${x} ${y})`}>
            <circle cx={x} cy={y + 5} r={i % 2 ? 3 : 3.8} fill={PAPER} stroke={INK} strokeWidth="1.1" />
            <path d={`M ${x} ${y + 8.6} V ${y + 30 - (i % 2) * 6}`} stroke={INK} strokeWidth="2.2" />
            <path d={`M ${x} ${y + 25 - (i % 2) * 6} h 4 M ${x} ${y + 29 - (i % 2) * 6} h ${i % 3 ? 3 : 5}`} stroke={INK} strokeWidth="1.6" />
          </g>
        );
      })}
      {/* the tag */}
      <path d="M 60 14 L 82 8 L 86 21 L 64 27 Z" fill={red === 'tag' ? RED : PAPER} stroke={INK} strokeWidth="0.9" />
      <circle cx="63.5" cy="19" r="1.2" fill={INK} />
      <path d="M 68 17 L 80 13.6 M 69 21 L 78 18.4" stroke={red === 'tag' ? PAPER : INK} strokeWidth="0.6" />
    </g>
  ),
  janitor: (red) => {
    const [l, r] = hands(50, 1, 'hold');
    return (
      <g>
        <Ground w={28} />
        <Figure coat="jacket" head="old" hat="cap" arms="hold" />
        {/* the push broom */}
        <path d={`M ${l[0] - 3} ${l[1] - 15} L ${r[0] + 10} 73`} stroke={INK} strokeWidth="2" />
        <path d={`M ${r[0] - 1} 71 H ${r[0] + 23} V 75 H ${r[0] - 1} Z`} fill={INK} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M ${r[0] + 0.5 + i * 2.7} 75 v 2.6`} stroke={INK} strokeWidth="0.8" />
        ))}
        {/* the keys on his belt */}
        <circle cx="41" cy="55" r="3" fill="none" stroke={red === 'keys' ? RED : PAPER} strokeWidth="1.3" />
        <path d="M 40 58 l -1 5 M 42.5 58 l 1 4" stroke={red === 'keys' ? RED : PAPER} strokeWidth="1.1" />
      </g>
    );
  },
  axe: (red) => (
    <g>
      {/* the glass case, broken */}
      <rect x="16" y="6" width="68" height="70" fill="none" stroke={INK} strokeWidth="1.4" />
      <path d="M 28 6 L 38 28 L 22 42 M 38 28 L 58 20 L 84 28 M 58 20 L 64 6 M 22 62 L 34 76" fill="none" stroke={INK} strokeWidth="0.6" />
      <g transform="rotate(-36 50 44)">
        <rect x="47" y="8" width="6" height="68" rx="2" fill={hatch} stroke={INK} strokeWidth="1.1" />
        <path d="M 53 12 Q 74 8 76 26 Q 66 21 53 25 Z" fill={red === 'blade' ? RED : INK} stroke={INK} strokeWidth="0.8" />
        <path d="M 47 13 L 33 18 L 47 23 Z" fill={INK} />
      </g>
    </g>
  ),
  radiator: (red) => (
    <g>
      {/* steam off the top */}
      {[30, 48, 66].map((x) => (
        <path key={x} d={`M ${x} 22 q -4 -5 0 -9 q 4 -4 0 -9`} fill="none" stroke={INK} strokeWidth="0.8" opacity="0.7" />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <rect x={16 + i * 7} y="24" width="6" height="46" rx="3" fill={INK} />
          <Gouge d={`M ${19 + i * 7} 28 V 66`} w={0.6} />
        </g>
      ))}
      <rect x="14" y="68" width="66" height="4" fill={INK} />
      <path d="M 16 72 v 5 M 76 72 v 5" stroke={INK} strokeWidth="2" />
      {/* the valve and its wheel */}
      <path d="M 80 60 H 92" stroke={INK} strokeWidth="3" />
      <circle cx="90" cy="52" r="5.5" fill="none" stroke={red === 'steam' ? RED : INK} strokeWidth="1.6" />
      <path d="M 90 46.5 V 57.5 M 84.5 52 H 95.5" stroke={red === 'steam' ? RED : INK} strokeWidth="1" />
      <path d="M 90 57.5 V 60" stroke={INK} strokeWidth="1.6" />
    </g>
  ),
  bucket: (red) => (
    <g>
      {/* the mop, leaning in */}
      <path d="M 74 4 L 54 44" stroke={INK} strokeWidth="2.2" />
      <path d="M 24 42 H 76 L 70 74 H 30 Z" fill={INK} />
      <path d="M 26 48 H 74 M 27.5 58 H 72.5" stroke={PAPER} strokeWidth="0.7" />
      <ellipse cx="50" cy="42" rx="26" ry="3.6" fill={red === 'water' ? RED : hatchLight} stroke={INK} strokeWidth="1" />
      {/* the wringer, and its handle */}
      <path d="M 18 30 H 40 V 42 H 18 Z" fill={hatch} stroke={INK} strokeWidth="1" />
      <path d="M 18 34 L 6 24" stroke={INK} strokeWidth="2" />
      {/* the mop head going down into it */}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M ${50 + i * 1.6} 42 q ${i % 2 ? 2 : -2} -4 ${2 + i * 0.4} -6`} fill="none" stroke={INK} strokeWidth="1.1" />
      ))}
      <circle cx="34" cy="76" r="2.5" fill={INK} />
      <circle cx="66" cy="76" r="2.5" fill={INK} />
    </g>
  ),
  ladder: (red) => (
    <g>
      {/* the back wall of the building, its windows, and the iron zig-zagging down it */}
      <rect x="4" y="2" width="92" height="76" fill={hatchLight} stroke={INK} strokeWidth="0.8" />
      {[6, 30, 54].map((y, i) => (
        <g key={y}>
          <rect x="12" y={y} width="12" height="14" fill={i === 1 && red === 'x' ? RED : INK} />
          <rect x="76" y={y} width="12" height="14" fill={INK} />
          <path d={`M 8 ${y + 19} H 92`} stroke={INK} strokeWidth="1.8" />
          <path d={`M 8 ${y + 14} H 92 M 8 ${y + 14} V ${y + 19} M 92 ${y + 14} V ${y + 19}`} stroke={INK} strokeWidth="0.7" />
        </g>
      ))}
      {[
        [32, 25, 68, 49],
        [68, 49, 32, 73],
      ].map(([x0, y0, x1, y1], i) => (
        <g key={i}>
          <path d={`M ${x0} ${y0} L ${x1} ${y1} M ${x0 + 4} ${y0} L ${x1 + 4} ${y1}`} stroke={INK} strokeWidth="1.3" />
          {Array.from({ length: 6 }, (_, k) => {
            const t = (k + 0.5) / 6;
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t;
            return <path key={k} d={`M ${x} ${y} h 4`} stroke={INK} strokeWidth="1" />;
          })}
        </g>
      ))}
    </g>
  ),
  watertower: (red) => (
    <g>
      {flameShape(10, 79, 30, 8, red === 'flame' ? redHatch : hatchLight)}
      {flameShape(90, 79, 26, 7, red === 'flame' ? redHatch : hatchLight)}
      {/* limestone, castellated: the base, four turrets, the tower, the spire */}
      <path d="M 20 78 V 48 H 80 V 78 Z" fill={hatchLight} stroke={INK} strokeWidth="1.2" />
      {[20, 32, 62, 74].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="6" height="10" fill={PAPER} stroke={INK} strokeWidth="0.9" />
          <path d={`M ${x} 40 l 3 -6 l 3 6`} fill={INK} />
        </g>
      ))}
      <path d="M 40 48 V 20 H 60 V 48 Z" fill={hatchLight} stroke={INK} strokeWidth="1.2" />
      {[40, 44, 48, 52, 56].map((x) => (
        <rect key={x} x={x} y="17" width="2.6" height="3" fill={INK} />
      ))}
      <path d="M 44 17 L 50 2 L 56 17 Z" fill={INK} />
      {[
        [47, 26],
        [47, 36],
      ].map(([x, y]) => (
        <path key={y} d={`M ${x} ${y + 7} V ${y + 2} Q ${x + 3} ${y - 1} ${x + 6} ${y + 2} V ${y + 7} Z`} fill={INK} />
      ))}
      <path d="M 44 78 V 64 Q 50 58 56 64 V 78 Z" fill={INK} />
      {[26, 68].map((x) => (
        <path key={x} d={`M ${x} 70 V 60 Q ${x + 3} 56 ${x + 6} 60 V 70 Z`} fill={INK} />
      ))}
    </g>
  ),
  cow: (red) => (
    <g>
      <Ground w={38} />
      {/* the cow, side on, patched */}
      <path d="M 22 40 Q 24 30 36 30 H 68 Q 78 30 78 40 V 52 Q 78 58 72 58 H 30 Q 22 58 22 50 Z" fill={PAPER} stroke={INK} strokeWidth="1.3" />
      <path d="M 40 31 Q 50 40 44 50 Q 36 46 38 34 Z M 60 33 Q 70 36 66 46 Q 58 44 60 33 Z M 70 48 Q 76 50 74 56 L 66 57 Z" fill={INK} />
      <path d="M 24 38 L 10 42 Q 6 44 8 50 L 12 55 Q 16 56 22 50 Z" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <path d="M 18 39 Q 14 32 18 30 M 22 38 Q 24 32 28 32" fill="none" stroke={INK} strokeWidth="1.3" />
      <circle cx="15" cy="44" r="1.2" fill={INK} />
      <ellipse cx="9" cy="51" rx="2.6" ry="2" fill={hatch} stroke={INK} strokeWidth="0.6" />
      {[30, 38, 62, 70].map((x) => (
        <rect key={x} x={x} y="57" width="4.5" height="19" fill={INK} />
      ))}
      <path d="M 78 40 Q 86 46 84 62" fill="none" stroke={INK} strokeWidth="1.2" />
      <path d="M 82 60 l 2 4 l 2 -4 Z" fill={INK} />
      <path d="M 48 58 Q 52 64 56 58" fill={PAPER} stroke={INK} strokeWidth="0.9" />
      {/* the lantern, kicked over, and what it started */}
      <g transform="rotate(68 90 72)">
        <path d="M 86 66 H 94 L 93 76 H 87 Z" fill={red === 'lantern' ? RED : PAPER} stroke={INK} strokeWidth="0.8" />
        <path d="M 86 66 Q 90 61 94 66" fill="none" stroke={INK} strokeWidth="0.8" />
      </g>
      {flameShape(95, 78, 14, 4, red === 'lantern' ? redHatch : hatch)}
    </g>
  ),
  wheat: (red) => (
    <g>
      {/* a sheaf: the stalks, bound at the waist, the ears fanned out on top */}
      {Array.from({ length: 13 }, (_, i) => {
        const t = (i - 6) / 6;
        const tx = 50 + t * 28;
        const ty = 16 + Math.abs(t) * 8;
        const bx = 50 + t * 13;
        return (
          <g key={i}>
            <path d={`M ${bx} 77 Q 50 47 ${tx} ${ty}`} fill="none" stroke={INK} strokeWidth="1" />
            <ellipse cx={tx} cy={ty - 4} rx="2.1" ry="5.2" transform={`rotate(${t * 28} ${tx} ${ty - 4})`} fill={INK} />
            <path d={`M ${tx} ${ty - 9} l ${t * 3} -6`} stroke={INK} strokeWidth="0.5" />
          </g>
        );
      })}
      <path d="M 39 45 Q 50 49 61 45 L 61 51 Q 50 55 39 51 Z" fill={red === 'band' ? RED : PAPER} stroke={INK} strokeWidth="0.9" />
    </g>
  ),
  scythe: (red) => (
    <g>
      {/* the snath and its two grips, and the blade */}
      <path d="M 30 79 Q 38 42 58 10" fill="none" stroke={INK} strokeWidth="2.6" />
      <path d="M 35 58 l 9 2 M 45 33 l 8 3" stroke={INK} strokeWidth="2" />
      <path d="M 57 9 Q 80 4 95 24 Q 79 15 60 17 Z" fill={red === 'blade' ? RED : INK} stroke={INK} strokeWidth="0.8" />
      <Gouge d="M 64 12 Q 78 9 88 18" w={0.6} />
    </g>
  ),
};

/** Small props drawn beside the main motif. */
export const EXTRAS: Record<string, (x: number, y: number) => ReactElement> = {
  phone: (x, y) => phoneHandset(x, y, 0.5, -20),
  ticket: (x, y) => (
    <g>
      <path d={`M ${x - 7} ${y - 4} h 14 v 3 a 1.4 1.4 0 0 0 0 2.6 v 3 h -14 v -3 a 1.4 1.4 0 0 0 0 -2.6 Z`} fill={PAPER} stroke={INK} strokeWidth="0.7" />
      <path d={`M ${x - 4} ${y - 1.5} h 8 M ${x - 4} ${y + 1} h 6`} stroke={INK} strokeWidth="0.5" />
    </g>
  ),
  eye: (x, y) => (
    <g>
      <path d={`M ${x - 7} ${y} Q ${x} ${y - 6} ${x + 7} ${y} Q ${x} ${y + 6} ${x - 7} ${y} Z`} fill={PAPER} stroke={INK} strokeWidth="0.8" />
      <circle cx={x} cy={y} r="2.4" fill={INK} />
    </g>
  ),
  envelope: (x, y) => (
    <g>
      <rect x={x - 7} y={y - 4.5} width="14" height="9" fill={PAPER} stroke={INK} strokeWidth="0.7" />
      <path d={`M ${x - 7} ${y - 4.5} L ${x} ${y + 1} L ${x + 7} ${y - 4.5}`} fill="none" stroke={INK} strokeWidth="0.7" />
    </g>
  ),
  star: (x, y) => <path d={starPath(x, y, 4)} fill={INK} />,
  flame: (x, y) => flameShape(x, y + 7, 14, 4),
  hand: (x, y) => (
    <path
      d={`M ${x - 4} ${y + 7} V ${y - 1} Q ${x - 4} ${y - 3} ${x - 2.6} ${y - 3} V ${y - 6} Q ${x - 1.4} ${y - 7.6} ${x - 0.2} ${y - 6} V ${y - 7.4} Q ${x + 1} ${y - 9} ${x + 2.2} ${y - 7.4} V ${y - 5.6} Q ${x + 3.4} ${y - 7} ${x + 4.4} ${y - 5.4} V ${y + 1} Q ${x + 6} ${y - 1} ${x + 7} ${y} L ${x + 3} ${y + 7} Z`}
      fill={PAPER}
      stroke={INK}
      strokeWidth="0.7"
    />
  ),
  ghost: (x, y) => (
    <g>
      <path d={`M ${x - 5} ${y + 7} V ${y - 2} Q ${x - 5} ${y - 8} ${x} ${y - 8} Q ${x + 5} ${y - 8} ${x + 5} ${y - 2} V ${y + 7} l -2.5 -2 l -2.5 2 l -2.5 -2 Z`} fill={PAPER} stroke={INK} strokeWidth="0.7" />
      <circle cx={x - 1.8} cy={y - 3} r="1" fill={INK} />
      <circle cx={x + 1.8} cy={y - 3} r="1" fill={INK} />
    </g>
  ),
  grave: (x, y) => (
    <g>
      <path d={`M ${x - 5} ${y + 7} V ${y - 3} Q ${x - 5} ${y - 8} ${x} ${y - 8} Q ${x + 5} ${y - 8} ${x + 5} ${y - 3} V ${y + 7} Z`} fill={hatchLight} stroke={INK} strokeWidth="0.7" />
      <path d={`M ${x} ${y - 5} V ${y + 1} M ${x - 2.2} ${y - 3} H ${x + 2.2}`} stroke={INK} strokeWidth="0.7" />
    </g>
  ),
  badge: (x, y) => (
    <g>
      <path d={badgePath(x, y, 5)} fill={PAPER} stroke={INK} strokeWidth="0.7" />
      <circle cx={x} cy={y} r="1.4" fill={INK} />
    </g>
  ),
  tag: (x, y) => (
    <g>
      <path d={`M ${x} ${y - 7} Q ${x - 3} ${y - 9} ${x - 5} ${y - 6}`} fill="none" stroke={INK} strokeWidth="0.5" />
      <path d={`M ${x - 4} ${y - 4} L ${x + 4} ${y - 4} L ${x + 4} ${y + 6} L ${x - 4} ${y + 6} Z`} fill={PAPER} stroke={INK} strokeWidth="0.6" />
      <circle cx={x} cy={y - 2} r="0.8" fill={INK} />
      <path d={`M ${x - 2.5} ${y + 1} h 5 M ${x - 2.5} ${y + 3} h 4`} stroke={INK} strokeWidth="0.45" />
    </g>
  ),
  bottle: (x, y) => (
    <g>
      <path d={`M ${x - 1.4} ${y - 9} h 2.8 v 4 q 3 1.5 3 5 v 8 h -8.8 v -8 q 0 -3.5 3 -5 Z`} fill={INK} />
      <rect x={x - 3.2} y={y} width="6.4" height="4" fill={PAPER} />
    </g>
  ),
  skull: (x, y) => skull(x, y, 0.8),
  coin: (x, y) => coin(x, y, 5),
  hat: (x, y) => (
    <g>
      <path d={`M ${x - 9} ${y} Q ${x} ${y - 3} ${x + 9} ${y} L ${x + 7} ${y + 1.5} Q ${x} ${y - 1} ${x - 7} ${y + 1.5} Z`} fill={INK} />
      <path d={`M ${x - 5} ${y} L ${x - 4} ${y - 7} Q ${x} ${y - 9} ${x + 4} ${y - 7} L ${x + 5} ${y} Z`} fill={INK} />
    </g>
  ),
  shovel: () => <g />,
  bolt: () => <g />,
  knife: () => <g />,
  cleaver: () => <g />,
  hog: () => <g />,
  nails: (x, y) => (
    <g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${x + i * 4} ${y} l 1 10 M ${x - 1 + i * 4} ${y} h 3`} stroke={INK} strokeWidth="0.9" />
      ))}
    </g>
  ),
  waves: () => <g />,
  pills: (x, y) => (
    <g>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x + i * 5} y={y + (i % 2) * 3} width="4" height="2.2" rx="1.1" fill={i === 1 ? RED : PAPER} stroke={INK} strokeWidth="0.5" />
      ))}
    </g>
  ),
  keys: () => <g />,
  ticker: () => <g />,
  card: () => <g />,
  flowers: () => <g />,
  tentacles: () => <g />,
  paper: () => <g />,
};

export const extraSpots: [number, number][] = [
  [14, 66],
  [84, 66],
  [14, 18],
];

/** A motif that isn't drawn yet still gets something on the card. */
export function motif(name: string): M {
  return MOTIFS[name] ?? ((red?: string) => <Shade d="M 30 76 L 50 10 L 70 76 Z" fill={red ? redHatch : hatch} />);
}

export { Blank, cross, dots, hlines, Ink, Red };
