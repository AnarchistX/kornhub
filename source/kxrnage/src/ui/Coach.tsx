// Grandma's notes on screen: an index card in her hand, and a light on whatever she's talking
// about while the rest of the room goes dark.
import { useEffect, useLayoutEffect, useState } from 'react';
import { TIPS, type Focus, type Tip } from '../content/tips';
import { sfx } from '../audio/sfx';

const SEL: Record<Focus, string> = {
  table: '.table',
  hand: '.hand-card .kcard',
  end: '.end-wrap',
  tells: '.space.tell, .rite-tell, .side-tells',
  corpses: '.lane-mid .corpses:not(:empty)',
  cash: '.me-stats .cash, .side-me .cash-row',
  nerve: '.me-stats .nerve, .side-me .nerve-row',
  breath: '.me-stats .breath',
  foe: '.foe-bar, .side-foe',
};

const UNION = new Set<Focus>(['hand']);

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const fociOf = (t: Tip | null): Focus[] => (!t?.focus ? [] : Array.isArray(t.focus) ? t.focus : [t.focus]);

/** Where the things a note points at are on screen right now (they move as the table animates). */
function useBoxes(foci: Focus[]): Box[] {
  const key = foci.join(',');
  const [boxes, setBoxes] = useState<Box[]>([]);
  useLayoutEffect(() => {
    if (!key) {
      setBoxes([]);
      return;
    }
    const measure = () => {
      const out: Box[] = [];
      for (const f of key.split(',') as Focus[]) {
        const found: Box[] = [];
        document.querySelectorAll(SEL[f]).forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) found.push({ x: r.left, y: r.top, w: r.width, h: Math.min(r.height, innerHeight - r.top) });
        });
        if (UNION.has(f) && found.length) {
          // one light around the lot (the hand reads as one thing)
          const x0 = Math.min(...found.map((b) => b.x));
          const y0 = Math.min(...found.map((b) => b.y));
          const x1 = Math.max(...found.map((b) => b.x + b.w));
          const y1 = Math.max(...found.map((b) => b.y + b.h));
          out.push({ x: x0, y: y0, w: x1 - x0, h: Math.min(y1, innerHeight) - y0 });
        } else out.push(...found);
      }
      setBoxes((old) => (JSON.stringify(old) === JSON.stringify(out) ? old : out));
    };
    measure();
    const id = setInterval(measure, 350);
    addEventListener('resize', measure);
    return () => {
      clearInterval(id);
      removeEventListener('resize', measure);
    };
  }, [key]);
  return boxes;
}

/** On a desktop the notes say click; on a phone, tap. */
const verbed = (text: string) => {
  const click = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  return click ? text.replace(/\b([Tt])ap\b/g, (_, t: string) => (t === 'T' ? 'Click' : 'click')) : text;
};

/**
 * The note for the table. 'read' notes darken the room and wait for you; 'do' notes leave the
 * room lit and wait for you to do the thing.
 */
export function Coach({ tip, onGot, onSkip, hidden }: { tip: Tip | null; onGot: (id: string) => void; onSkip: () => void; hidden?: boolean }) {
  const foci = fociOf(tip);
  const boxes = useBoxes(hidden ? [] : foci);
  useEffect(() => {
    if (tip && !hidden) sfx('note');
  }, [tip?.id, hidden]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tip || hidden) return null;
  const read = tip.mode === 'read';

  // put the card where it covers the least of what it's pointing at
  const H = Math.min(250, innerHeight * 0.4);
  const slots: { at: 'top' | 'bottom' | 'middle' | 'floor'; y0: number }[] = [
    { at: 'top', y0: Math.max(56, innerHeight * 0.1) },
    { at: 'bottom', y0: innerHeight * 0.74 - H },
    { at: 'middle', y0: innerHeight / 2 - H / 2 },
    { at: 'floor', y0: innerHeight - H - 12 },
  ];
  const cover = (y0: number) => boxes.reduce((a, b) => a + Math.max(0, Math.min(y0 + H, b.y + b.h) - Math.max(y0, b.y)) * b.w, 0);
  const at = boxes.length ? slots.reduce((best, s) => (cover(s.y0) < cover(best.y0) - 1 ? s : best), slots[0]).at : 'middle';

  return (
    <>
      <svg className={`spot${read ? ' dim' : ''}`} width="100%" height="100%" aria-hidden>
        <defs>
          <mask id="kx-spot-mask">
            <rect width="100%" height="100%" fill="white" />
            {boxes.map((b, i) => (
              <rect key={i} x={b.x - 6} y={b.y - 6} width={b.w + 12} height={b.h + 12} rx="10" fill="black" />
            ))}
          </mask>
        </defs>
        {read && <rect width="100%" height="100%" className="spot-shade" mask="url(#kx-spot-mask)" />}
        {boxes.map((b, i) => (
          <rect key={i} className="spot-ring" x={b.x - 6} y={b.y - 6} width={b.w + 12} height={b.h + 12} rx="10" />
        ))}
      </svg>
      <div className={`gnote at-${at} ${tip.mode}`} role="dialog" aria-label="A note from Grandma">
        <NoteCard tip={tip} onGot={onGot} onSkip={onSkip} />
      </div>
    </>
  );
}

function NoteCard({ tip, onGot, onSkip }: { tip: Tip; onGot: (id: string) => void; onSkip?: () => void }) {
  return (
    <div className="gnote-card" key={tip.id}>
      <div className="gnote-kicker">
        <span>In Grandma’s hand</span>
        {onSkip && (
          <button className="gnote-skip" onClick={onSkip}>
            Skip her notes
          </button>
        )}
      </div>
      <p>{verbed(tip.text)}</p>
      {tip.mode === 'read' ? (
        <button className="btn primary gnote-ok" onClick={() => onGot(tip.id)} autoFocus>
          Okay, Grandma
        </button>
      ) : (
        <div className="gnote-do">{verbed(tip.id === 'place' ? 'Tap one of your dead, then tap a lit front space.' : tip.id === 'end' ? 'Press End turn.' : '')}</div>
      )}
    </div>
  );
}

/** A note on any other screen: the first time you reach a kind of stop. */
export function StopNote({ id, seen, onSeen }: { id: string; seen: string[]; onSeen: (id: string) => void }) {
  const tip = TIPS[id];
  const show = !!tip && !seen.includes(id);
  useEffect(() => {
    if (show) sfx('note');
  }, [show]);
  useEffect(() => {
    if (!show) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onSeen(id);
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [show, id, onSeen]);
  if (!show) return null;
  return (
    <div className="stop-note" onClick={(e) => e.target === e.currentTarget && onSeen(id)}>
      <div className="gnote at-middle read">
        <NoteCard tip={tip} onGot={onSeen} />
      </div>
    </div>
  );
}

/** Every note there is, for "skip her notes". */
export const ALL_TIPS = Object.keys(TIPS);
