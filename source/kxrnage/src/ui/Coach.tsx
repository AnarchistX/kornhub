// Grandma on screen: an index card in her hand, a light on whatever she's talking about while the
// rest of the room goes dark, and, when she's teaching you to read, one card held up big with its
// parts named.
import { useEffect, useLayoutEffect, useState } from 'react';
import { TIPS, type Focus } from '../content/tips';
import { CardFace } from './CardFace';
import { sfx } from '../audio/sfx';

/** One note: from the lesson, from her box of notes, or her answer when you ask. */
export interface Note {
  id: string;
  text: string;
  /** 'read' waits for "Okay, Grandma"; 'do' waits for you to do it; 'hint' offers to do it for you. */
  mode: 'read' | 'do' | 'hint';
  focus?: string[];
  anatomy?: string;
  doText?: string; // the line under a 'do' note
}

const SEL: Record<Focus | 'undo' | 'ask' | 'anatomy', string> = {
  evidence: '.me-stats .evid, .side-me .evid-row',
  interrogate: '.interrogate-btn',
  meter: '.me-stats .meter, .side-me .meter-row',
  boiler: '.me-stats .boiler, .side-me .boiler-row',
  sweep: '.sweep-btn',
  harvest: '.hazard-pill, .side-me .hazard-row',
  drive: '.drive-btn',
  flood: '.lane-mid.flood, .lane-mid.flood-soon',
  phone: '.phone-btn',
  reading: '.reading-btn, .side-spread',
  table: '.table',
  hand: '.hand-card .kcard',
  end: '.end-wrap .end',
  tells: '.space.tell, .rite-tell, .side-tells',
  corpses: '.lane-mid .corpses:not(:empty)',
  cash: '.me-stats .cash, .side-me .cash-row',
  nerve: '.me-stats .nerve, .side-me .nerve-row',
  breath: '.me-stats .breath',
  foe: '.foe-bar, .side-foe',
  undo: '.undo-btn',
  ask: '.ask-btn',
  anatomy: '.anat-card',
};
// these read as one thing, so they get one light around the lot
const UNION = new Set(['hand']);

/** What a focus name means on screen. */
function selector(key: string): string {
  if (key in SEL) return SEL[key as keyof typeof SEL];
  const [kind, arg] = key.split(':');
  switch (kind) {
    case 'card':
      return `.hand-card[data-def="${arg}"] .kcard`;
    case 'iid':
      return `.hand-card[data-iid="${arg}"] .kcard`;
    case 'unit':
      return `.space.full[data-def="${arg}"]`;
    case 'uid':
      return `.space[data-uid="${arg}"]`;
    case 'space':
      return `.space[data-at="${arg}"]`;
    case 'lane':
      return `.lane-mid[data-lane="${arg}"]`;
    default:
      return key;
  }
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the things a note points at are on screen right now (they move as the table animates). */
function useBoxes(foci: string[]): Box[] {
  const key = foci.join('|');
  const [boxes, setBoxes] = useState<Box[]>([]);
  useLayoutEffect(() => {
    if (!key) {
      setBoxes([]);
      return;
    }
    const measure = () => {
      const out: Box[] = [];
      for (const f of key.split('|')) {
        const found: Box[] = [];
        document.querySelectorAll(selector(f)).forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) found.push({ x: r.left, y: r.top, w: r.width, h: Math.min(r.height, innerHeight - r.top) });
        });
        if (UNION.has(f) && found.length) {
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
    const id = setInterval(measure, 300);
    addEventListener('resize', measure);
    return () => {
      clearInterval(id);
      removeEventListener('resize', measure);
    };
  }, [key]);
  return boxes;
}

/** On a desktop the notes say click; on a phone, tap. */
export const verbed = (text: string) => {
  const click = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (click) return text.replace(/\b([Tt])ap\b/g, (_, t: string) => (t === 'T' ? 'Click' : 'click'));
  return text.replace(/\bHover over\b/g, 'Tap').replace(/\bhover over\b/g, 'tap');
};

/**
 * Her note on the table. 'read' notes darken the room and wait for you; 'do' notes leave the room
 * lit and wait for you to do the thing; 'hint' notes point at a play and offer to make it.
 */
export function Coach({
  note,
  onGot,
  onSkip,
  skipLabel = 'Skip her notes',
  onDo,
  hidden,
  elder = 'Grandma',
}: {
  note: Note | null;
  onGot: (id: string) => void;
  onSkip?: () => void;
  skipLabel?: string;
  onDo?: () => void;
  hidden?: boolean;
  /** Who's teaching: Kaz's Grandma, or Ja'Monte's Nana on the phone. */
  elder?: Elder;
}) {
  const foci = !note || hidden ? [] : [...(note.focus ?? []), ...(note.anatomy ? ['anatomy'] : [])];
  const boxes = useBoxes(foci);
  useEffect(() => {
    if (note && !hidden && note.mode !== 'hint') sfx('note');
  }, [note?.id, hidden]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!note || hidden) return null;
  const dim = note.mode === 'read';

  // put the card where it covers the least of what it's pointing at
  const H = Math.min(250, innerHeight * 0.4);
  const slots: { at: 'top' | 'bottom' | 'middle' | 'floor'; y0: number }[] = [
    { at: 'top', y0: Math.max(56, innerHeight * 0.1) },
    { at: 'bottom', y0: innerHeight * 0.74 - H },
    { at: 'middle', y0: innerHeight / 2 - H / 2 },
    { at: 'floor', y0: innerHeight - H - 12 },
  ];
  const cover = (y0: number) => boxes.reduce((a, b) => a + Math.max(0, Math.min(y0 + H, b.y + b.h) - Math.max(y0, b.y)) * b.w, 0);
  const at = note.anatomy ? 'floor' : boxes.length ? slots.reduce((best, s) => (cover(s.y0) < cover(best.y0) - 1 ? s : best), slots[0]).at : 'middle';

  return (
    <>
      <svg className={`spot${dim ? ' dim' : ''}`} width="100%" height="100%" aria-hidden>
        <defs>
          <mask id="kx-spot-mask">
            <rect width="100%" height="100%" fill="white" />
            {boxes.map((b, i) => (
              <rect key={i} x={b.x - 6} y={b.y - 6} width={b.w + 12} height={b.h + 12} rx="10" fill="black" />
            ))}
          </mask>
        </defs>
        {dim && <rect width="100%" height="100%" className="spot-shade" mask="url(#kx-spot-mask)" />}
        {boxes.map((b, i) => (
          <rect key={i} className={`spot-ring${note.mode === 'hint' ? ' advice' : ''}`} x={b.x - 6} y={b.y - 6} width={b.w + 12} height={b.h + 12} rx="10" />
        ))}
      </svg>
      {note.anatomy && <Anatomy def={note.anatomy} />}
      <div className={`gnote at-${at} m-${note.mode}`} data-note={note.id} role="dialog" aria-label="A note from Grandma">
        <NoteCard note={note} onGot={onGot} onSkip={onSkip} skipLabel={skipLabel} onDo={onDo} elder={elder} />
      </div>
    </>
  );
}

export type Elder = 'Grandma' | 'Nana' | 'Eddie' | 'Marv' | 'Gus';

/** Who teaches each reader. */
export const elderOf = (hero: string): Elder => (hero === 'jamonte' ? 'Nana' : hero === 'lorraine' ? 'Eddie' : hero === 'birdie' ? 'Marv' : hero === 'teo' ? 'Gus' : 'Grandma');

function NoteCard({ note, onGot, onSkip, skipLabel, onDo, elder = 'Grandma' }: { note: Note; onGot: (id: string) => void; onSkip?: () => void; skipLabel?: string; onDo?: () => void; elder?: Elder }) {
  return (
    <div className={`gnote-card${note.mode === 'hint' ? ' advice' : ''}`} key={note.id + note.text}>
      <div className="gnote-kicker">
        <span>{note.mode === 'hint' ? `${elder} says` : elder === 'Nana' ? 'Nana, on the line' : elder === 'Eddie' ? 'Eddie, from the back seat' : elder === 'Marv' ? 'Marv, on the radio' : elder === 'Gus' ? 'Gus, in the pipes' : 'In Grandma’s hand'}</span>
        {onSkip && note.mode !== 'hint' && (
          <button className="gnote-skip" onClick={onSkip}>
            {skipLabel}
          </button>
        )}
      </div>
      <p>{verbed(note.text)}</p>
      {note.mode === 'read' && (
        <button className="btn primary gnote-ok" onClick={() => onGot(note.id)} autoFocus>
          {elder === 'Marv' ? 'Ten-four, Marv' : `Okay, ${elder}`}
        </button>
      )}
      {note.mode === 'do' && note.doText && <div className="gnote-do">{verbed(note.doText)}</div>}
      {note.mode === 'hint' && (
        <div className="gnote-row">
          <button className="btn gnote-no" onClick={() => onGot(note.id)}>
            I’ll think about it
          </button>
          {onDo && (
            <button className="btn primary gnote-ok" onClick={onDo} autoFocus>
              Do that
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** One card held up big, every part named: the first thing she teaches. */
function Anatomy({ def }: { def: string }) {
  const parts: { at: [number, number]; side: 'l' | 'r'; label: string; sub: string }[] = [
    { at: [11, 8], side: 'l', label: 'Cost', sub: 'Breath to play it' },
    { at: [90, 8], side: 'r', label: 'Name', sub: '' },
    { at: [92, 72], side: 'r', label: 'Its words', sub: 'what else it does' },
    { at: [11, 93], side: 'l', label: 'Power', sub: 'how hard it hits' },
    { at: [89, 93], side: 'r', label: 'Hold', sub: 'how much it can take' },
  ];
  return (
    <div className="anatomy" aria-hidden>
      <div className="anat-card">
        <CardFace def={def} />
        {parts.map((p) => (
          <div key={p.label} className="anat-dot" style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }} />
        ))}
        {parts.map((p) => (
          <div key={p.label} className={`anat-label ${p.side}`} style={{ top: `${p.at[1]}%` }}>
            <b>{p.label}</b>
            {p.sub && <span>{p.sub}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A note on any other screen: the first time you reach a kind of stop. */
export function StopNote({ id, seen, onSeen, elder }: { id: string; seen: string[]; onSeen: (id: string) => void; elder?: Elder }) {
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
      <div className="gnote at-middle m-read">
        <NoteCard note={{ id: tip.id, text: tip.text, mode: 'read' }} onGot={onSeen} elder={elder} />
      </div>
    </div>
  );
}

/** Every note there is, for "skip her notes". */
export const ALL_TIPS = Object.keys(TIPS);
