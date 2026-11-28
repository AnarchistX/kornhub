// Small shared pieces: saddlecloths, silks, money, icons, sheets.
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { SADDLECLOTH } from '../game/horse';
import type { Horse, Look } from '../engine/types';

export function money(x: number, cents = false): string {
  const neg = x < 0;
  const v = Math.abs(x);
  const s = cents || (v < 100 && Math.round(v) !== v) ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(v).toLocaleString('en-US');
  return `${neg ? '−' : ''}$${s}`;
}

export function signed(x: number): string {
  if (Math.abs(x) < 0.005) return '$0';
  return `${x > 0 ? '+' : '−'}${money(Math.abs(x)).slice(0)}`;
}

export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

export function Cloth({ post, size, mine }: { post: number; size?: 'sm' | 'lg'; mine?: boolean }) {
  const [bg, fg] = SADDLECLOTH[(post - 1) % SADDLECLOTH.length];
  return (
    <span className={`cloth${size ? ' ' + size : ''}${mine ? ' mine' : ''}`} style={{ background: bg, color: fg }}>
      {post}
    </span>
  );
}

/** Racing silks: jacket, sleeves and cap in the owner's colours and pattern. */
export function Silks({ look, size = 34 }: { look: Pick<Look, 'silks' | 'trim' | 'silksPattern' | 'cap'>; size?: number }) {
  const id = useId().replace(/:/g, '');
  const { silks: a, trim: b, silksPattern: p, cap } = look;
  const body = 'M11 16 L15 12.5 L25 12.5 L29 16 L29 37 L11 37 Z';
  const sleeves = 'M15 12.5 L11 16 L5.5 26.5 L10 28.5 L13 22 Z M25 12.5 L29 16 L34.5 26.5 L30 28.5 L27 22 Z';
  let pattern: ReactNode = null;
  switch (p) {
    case 'hoops':
      pattern = [17, 24, 31].map((y) => <rect key={y} x="0" y={y} width="40" height="3.4" fill={b} />);
      break;
    case 'stripes':
      pattern = [13, 18, 23, 28].map((x) => <rect key={x} x={x} y="0" width="2.4" height="40" fill={b} />);
      break;
    case 'sash':
      pattern = <path d="M10 15 L15 12 L31 34 L26 38 Z" fill={b} />;
      break;
    case 'diamonds':
      pattern = [
        [20, 19],
        [15, 27],
        [25, 27],
        [20, 34],
      ].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 3.6} L${x + 3} ${y} L${x} ${y + 3.6} L${x - 3} ${y} Z`} fill={b} />);
      break;
    case 'chevrons':
      pattern = [18, 25, 32].map((y) => <path key={y} d={`M10 ${y} L20 ${y + 5} L30 ${y} L30 ${y + 3} L20 ${y + 8} L10 ${y + 3} Z`} fill={b} />);
      break;
    case 'quarters':
      pattern = (
        <>
          <rect x="20" y="0" width="20" height="24.5" fill={b} />
          <rect x="0" y="24.5" width="20" height="20" fill={b} />
        </>
      );
      break;
    case 'spots':
      pattern = [
        [16, 19],
        [24, 21],
        [19, 27],
        [26, 30],
        [15, 33],
        [22, 35],
      ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" fill={b} />);
      break;
    case 'braces':
      pattern = [14.5, 23.5].map((x) => <rect key={x} x={x} y="0" width="2.5" height="40" fill={b} />);
      break;
    default:
      pattern = null;
  }
  return (
    <svg className="silks" width={size} height={size} viewBox="2 2 36 36" aria-hidden>
      <defs>
        <clipPath id={`b${id}`}>
          <path d={body} />
        </clipPath>
      </defs>
      <path d={sleeves} fill={p === 'sleeves' ? b : a} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <path d={body} fill={a} />
      <g clipPath={`url(#b${id})`}>{pattern}</g>
      <path d={body} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <path d="M17 12.5 L20 16 L23 12.5" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <circle cx="20" cy="8" r="4.6" fill={cap} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      <path d="M20 9.6 Q24.5 9.2 26.4 10.6 L20 11 Z" fill={cap} stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" />
    </svg>
  );
}

export function SilksOf({ horse, size }: { horse: Horse; size?: number }) {
  return <Silks look={horse.look} size={size} />;
}

const ICONS: Record<string, ReactNode> = {
  back: <path d="M15 5 L8 12 L15 19" />,
  close: <path d="M6 6 L18 18 M18 6 L6 18" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  replay: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4 4.5v4h4" />
    </>
  ),
  skip: <path d="M5 6l7 6-7 6zM12.5 6l7 6-7 6z" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 4M12 17.3v.2" />
    </>
  ),
  chev: <path d="M9 5l7 7-7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  ticket: (
    <>
      <path d="M4 7.5h16v3a1.8 1.8 0 0 0 0 3.6v3H4v-3a1.8 1.8 0 0 0 0-3.6z" />
      <path d="M14 7.5v9.5" strokeDasharray="1.6 1.6" />
    </>
  ),
};

export function Icon({ name }: { name: keyof typeof ICONS | string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

export function Sheet({ title, onClose, children, right }: { title: ReactNode; onClose: () => void; children: ReactNode; right?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="grip" />
        <div className="sheet-head">
          <h2>{title}</h2>
          {right}
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A canvas drawn once (and again on resize) by `paint`. */
export function Painted({ paint, deps, className }: { paint: (c: HTMLCanvasElement) => void; deps: unknown[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const go = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      paint(cv);
    };
    go();
    const ro = new ResizeObserver(go);
    ro.observe(cv);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return <canvas ref={ref} className={className} />;
}
