// A garden to solve: the board, the sun dial, the stones to place.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { solved, type Layout, type Puzzle, type Tile } from '../engine/garden';
import { GardenView, type Piece } from '../game/view';
import { sound } from '../game/audio';
import { clock } from './store';

export interface PlayProps {
  puzzle: Puzzle;
  palette: number;
  title: string;
  kicker: string;
  lesson?: string;
  initial?: Layout;
  onBack: () => void;
  onSolved: (time: number, hints: number) => void;
  onProgress: (l: Layout) => void;
  next?: { label: string; go: () => void } | null;
  share?: (time: number, hints: number) => string;
  streak?: number;
}

const TIMES = ['Morning', 'Noon', 'Evening', 'Night'];

function StoneGlyph({ h }: { h: number }) {
  const top = 30 - h * 7;
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden>
      <ellipse cx="20" cy="35" rx="11" ry="3.2" fill="rgba(40,40,70,0.18)" />
      <path d={`M11 35 L11.6 ${top + 6} Q12.5 ${top} 20 ${top} Q27.5 ${top} 28.4 ${top + 6} L29 35 Z`} fill="#e3cfa9" stroke="#b49c76" strokeWidth="1" />
      {Array.from({ length: h }, (_, i) => (
        <rect key={i} x="15" y={31 - i * 4.2} width="10" height="1.6" rx="0.8" fill="#a48a64" />
      ))}
    </svg>
  );
}

function LanternGlyph() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden>
      <ellipse cx="20" cy="35" rx="9" ry="3" fill="rgba(40,40,70,0.18)" />
      <rect x="13" y="31" width="14" height="3.5" rx="1" fill="#d9c49d" />
      <rect x="18" y="22" width="4" height="9" fill="#d9c49d" />
      <rect x="14" y="14" width="12" height="9" rx="1" fill="#efe0c2" />
      <rect x="17" y="16" width="6" height="5" fill="#f6c56a" />
      <path d="M11 14.5 L20 8 L29 14.5 Z" fill="#b49c76" />
    </svg>
  );
}

export function Play(props: PlayProps) {
  const { puzzle: p } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<GardenView | null>(null);
  const [layout, setLayoutState] = useState<Layout>(() => props.initial ?? { stones: [], lanterns: [] });
  const history = useRef<Layout[]>([]);
  const [time, setTimeState] = useState(0);
  const [sel, setSel] = useState<Piece | null>(null);
  const [won, setWon] = useState<{ time: number; hints: number } | null>(null);
  const [lessonOpen, setLessonOpen] = useState(!!props.lesson);
  const [copied, setCopied] = useState(false);
  const hints = useRef(0);
  const started = useRef(performance.now());
  const drag = useRef<{ piece: Piece; from: Tile | null; sx: number; sy: number; moved: boolean } | null>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const wonRef = useRef(false);
  const night = p.lanterns > 0;

  // what's left in the tray
  const left = useMemo(() => {
    const stones = new Map<number, number>();
    for (const h of p.stones) stones.set(h, (stones.get(h) ?? 0) + 1);
    for (const s of layout.stones) stones.set(s.h, (stones.get(s.h) ?? 0) - 1);
    return { stones, lanterns: p.lanterns - layout.lanterns.length };
  }, [p, layout]);

  useEffect(() => {
    const v = new GardenView(canvas.current!, p);
    v.setPuzzle(p, props.palette);
    v.setLayout(layout);
    v.setTime(0, true);
    v.onHappyChange = (i, ok) => (ok ? sound.bloom(i) : sound.wilt());
    view.current = v;
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __gv: GardenView }).__gv = v;
    const onResize = () => v.resize();
    addEventListener('resize', onResize);
    sound.begin(props.palette);
    sound.setDay(0);
    return () => {
      removeEventListener('resize', onResize);
      v.destroy();
    };
    // the view is made once per garden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  const commit = useCallback(
    (next: Layout, record = true) => {
      if (record) history.current.push(layoutRef.current);
      layoutRef.current = next;
      setLayoutState(next);
      view.current?.setLayout(next);
      props.onProgress(next);
      if (!wonRef.current && solved(p, next)) {
        wonRef.current = true;
        const secs = (performance.now() - started.current) / 1000;
        setSel(null);
        view.current!.ghost = null;
        view.current!.showFree = false;
        setTimeout(() => {
          view.current?.celebrate();
          sound.solved();
        }, 350);
        setTimeout(() => {
          setWon({ time: secs, hints: hints.current });
          props.onSolved(secs, hints.current);
        }, 3200);
      }
    },
    [p, props],
  );

  const setTime = (t: number) => {
    setTimeState(t);
    view.current?.setTime(t);
    sound.day(t);
  };

  const remaining = (piece: Piece) => (piece.kind === 'stone' ? (left.stones.get(piece.h) ?? 0) : left.lanterns);

  const place = (piece: Piece, at: Tile) => {
    const l = layoutRef.current;
    const next: Layout = piece.kind === 'stone' ? { stones: [...l.stones, { at, h: piece.h }], lanterns: l.lanterns } : { stones: l.stones, lanterns: [...l.lanterns, at] };
    sound.place(at % p.w, p.w);
    commit(next);
  };

  const freeTile = (t: Tile | null, l = layoutRef.current) => {
    if (t === null) return false;
    if (p.fixed.some((f) => f.at === t) || p.plants.some((pl) => pl.at === t)) return false;
    if (l.stones.some((s) => s.at === t) || l.lanterns.includes(t)) return false;
    return true;
  };

  // dragging: pieces from the tray or the garden
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      const v = view.current;
      if (!d || !v) return;
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) d.moved = true;
      const [x, y] = v.toCanvas(e.clientX, e.clientY);
      const t = v.tileAt(e.clientX, e.clientY);
      v.ghost = { piece: d.piece, x, y, tile: freeTile(t) ? t : null };
    };
    const up = (e: PointerEvent) => {
      const d = drag.current;
      const v = view.current;
      if (!d || !v) return;
      drag.current = null;
      v.ghost = null;
      const t = v.tileAt(e.clientX, e.clientY);
      if (d.moved && freeTile(t)) {
        place(d.piece, t!);
        if (remaining(d.piece) <= 1 || d.from !== null) setSel(null);
      } else if (!d.moved && d.from !== null) {
        // a tap on a placed piece lifts it back into your hand
        setSel(d.piece);
        sound.remove();
      } else if (d.moved && d.from !== null) {
        sound.remove();
        setSel(null);
      }
      v.showFree = !!selRef.current;
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, left]);

  const selRef = useRef(sel);
  selRef.current = sel;
  useEffect(() => {
    if (view.current) view.current.showFree = !!sel;
  }, [sel]);

  const onBoardDown = (e: React.PointerEvent) => {
    if (wonRef.current) return;
    sound.unlock();
    const v = view.current!;
    // holding a stone and tapping a free tile: place it, even if a tall stone in front overlaps
    const tile = v.tileAt(e.clientX, e.clientY);
    if (sel && freeTile(tile) && remaining(sel) > 0) {
      place(sel, tile!);
      if (remaining(sel) <= 1) setSel(null);
      return;
    }
    const hit = v.pieceAt(e.clientX, e.clientY);
    if (hit) {
      // pick up a placed piece
      const l = layoutRef.current;
      let piece: Piece;
      let from: Tile;
      let next: Layout;
      if (hit.kind === 'stone') {
        const s = l.stones[hit.index];
        piece = { kind: 'stone', h: s.h };
        from = s.at;
        next = { stones: l.stones.filter((_, i) => i !== hit.index), lanterns: l.lanterns };
      } else {
        piece = { kind: 'lantern' };
        from = l.lanterns[hit.index];
        next = { stones: l.stones, lanterns: l.lanterns.filter((_, i) => i !== hit.index) };
      }
      commit(next);
      sound.pick();
      drag.current = { piece, from, sx: e.clientX, sy: e.clientY, moved: false };
      const [x, y] = v.toCanvas(e.clientX, e.clientY);
      v.ghost = { piece, x, y, tile: from };
      return;
    }
  };

  const onTrayDown = (piece: Piece, e: React.PointerEvent) => {
    if (wonRef.current || remaining(piece) <= 0) return;
    sound.unlock();
    sound.pick();
    setSel(piece);
    drag.current = { piece, from: null, sx: e.clientX, sy: e.clientY, moved: false };
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  };

  const undo = () => {
    const prev = history.current.pop();
    if (!prev || wonRef.current) return;
    sound.remove();
    commit(prev, false);
  };

  const reset = () => {
    if (wonRef.current || (!layout.stones.length && !layout.lanterns.length)) return;
    sound.remove();
    commit({ stones: [], lanterns: [] });
  };

  const hint = () => {
    if (wonRef.current || !p.solution) return;
    const l = layoutRef.current;
    // a piece of the answer that isn't in place yet
    const s = p.solution.stones.find((st) => !l.stones.some((x) => x.at === st.at && x.h === st.h));
    const lt = s ? null : p.solution.lanterns.find((t) => !l.lanterns.includes(t));
    const at = s ? s.at : lt;
    if (at === undefined || at === null) return;
    hints.current++;
    view.current!.hint = { at, until: view.current!.clock + 3.2 };
    setSel(s ? { kind: 'stone', h: s.h } : { kind: 'lantern' });
    sound.tap();
  };

  // keys on a desktop: 1–4 for the time of day, Z to undo, H for a hint, Esc to put a stone down
  const keys = useRef({ setTime, undo, hint });
  keys.current = { setTime, undo, hint };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= (night ? 4 : 3)) keys.current.setTime(n - 1);
      else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') keys.current.undo();
      else if (e.key === 'h' || e.key === 'H') keys.current.hint();
      else if (e.key === 'Escape') setSel(null);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [night]);

  const stoneKinds = [...left.stones.keys()].sort((a, b) => a - b);
  const shareText = won && props.share ? props.share(won.time, won.hints) : null;

  return (
    <div className="screen play">
      <header className="bar-top">
        <button className="icon" onClick={props.onBack} aria-label="Back">
          <svg viewBox="0 0 24 24">
            <path d="M15 5 L8 12 L15 19" />
          </svg>
        </button>
        <div className="heading">
          <div className="kicker">{props.kicker}</div>
          <h1>{props.title}</h1>
        </div>
        <button className="icon" onClick={undo} aria-label="Undo" disabled={!history.current.length}>
          <svg viewBox="0 0 24 24">
            <path d="M9 14 L4 9 L9 4" />
            <path d="M4 9 H15 a5 5 0 0 1 0 10 H11" />
          </svg>
        </button>
        <button className="icon" onClick={reset} aria-label="Clear the garden">
          <svg viewBox="0 0 24 24">
            <path d="M5 12 a7 7 0 1 0 2.1 -5" />
            <path d="M4 4 V8 H8" />
          </svg>
        </button>
        <button className="icon" onClick={hint} aria-label="Hint">
          <svg viewBox="0 0 24 24">
            <path d="M9 18 h6 M10 21 h4 M12 3 a6 6 0 0 1 3.5 10.9 c-.8 .6 -1.5 1.5 -1.5 2.6 h-4 c0 -1.1 -.7 -2 -1.5 -2.6 A6 6 0 0 1 12 3 Z" />
          </svg>
        </button>
      </header>
      <div className="stage">
        <canvas ref={canvas} onPointerDown={onBoardDown} />
        {props.lesson && lessonOpen && !won && (
          <button className="lesson" onClick={() => setLessonOpen(false)}>
            {props.lesson}
            <span className="ok">Got it</span>
          </button>
        )}
        {won && (
          <div className="won">
            <div className="kicker">{props.kicker}</div>
            <h2>The garden is content.</h2>
            <p className="muted">
              {clock(won.time)}
              {won.hints ? ` · ${won.hints} hint${won.hints > 1 ? 's' : ''}` : ''}
              {props.streak ? ` · ${props.streak}-day streak` : ''}
            </p>
            <div className="row">
              {shareText && (
                <button
                  className="btn"
                  onClick={async () => {
                    try {
                      if (navigator.share) await navigator.share({ text: shareText });
                      else await navigator.clipboard.writeText(shareText);
                      setCopied(true);
                    } catch {
                      /* cancelled */
                    }
                  }}
                >
                  {copied ? 'Copied' : 'Share'}
                </button>
              )}
              {props.next ? (
                <button className="btn primary" onClick={props.next.go}>
                  {props.next.label}
                </button>
              ) : (
                <button className="btn primary" onClick={props.onBack}>
                  Done
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="dial" role="radiogroup" aria-label="Time of day">
        {(night ? [0, 1, 2, 3] : [0, 1, 2]).map((t) => (
          <button key={t} className={time === t ? 'on' : ''} onClick={() => setTime(t)} role="radio" aria-checked={time === t}>
            <span className={`sun s${t}`} />
            {TIMES[t]}
          </button>
        ))}
      </div>
      <div className="tray">
        {stoneKinds.map((h) => {
          const n = left.stones.get(h) ?? 0;
          const on = sel?.kind === 'stone' && sel.h === h;
          return (
            <button key={h} className={`piece${on ? ' on' : ''}${n <= 0 ? ' gone' : ''}`} onPointerDown={(e) => onTrayDown({ kind: 'stone', h }, e)} aria-label={`Stone, height ${h}, ${n} left`}>
              <StoneGlyph h={h} />
              <span className="n">{n}</span>
            </button>
          );
        })}
        {p.lanterns > 0 && (
          <button
            className={`piece${sel?.kind === 'lantern' ? ' on' : ''}${left.lanterns <= 0 ? ' gone' : ''}`}
            onPointerDown={(e) => onTrayDown({ kind: 'lantern' }, e)}
            aria-label={`Lantern, ${left.lanterns} left`}
          >
            <LanternGlyph />
            <span className="n">{left.lanterns}</span>
          </button>
        )}
      </div>
    </div>
  );
}
