// A card, as printed: bone paper, a ruled frame, the engraving, the rules. The same face is used
// in your hand, on the table (compact), in the botánica and when you hold a card to read it.
import { memo } from 'react';
import { card } from '../content/cards';
import { Backdrop, INK, PAPER, RED } from '../art/kit';
import { EXTRAS, extraSpots, motif } from '../art/motifs';
import type { CardDef, Kw, Suit } from '../engine/types';

export const KW_TEXT: Record<Kw, [string, string]> = {
  guard: ['Guard', 'Strikes at your reader from the lanes beside this hit it instead.'],
  reach: ['Reach', 'Strikes from the back space too.'],
  pierce: ['Pierce', 'Strikes past the front: hits the back unit, or the reader.'],
  restless: ['Restless', 'The first time it dies, it gets back up with 1 Hold.'],
  drown: ['Drown', 'A unit it damages can’t strike on its next turn.'],
  marker: ['Marks', 'Marked units take double damage from strikes.'],
};

const SUIT_NAME: Record<Suit, string> = { cups: 'Cups', wands: 'Wands', swords: 'Swords', pentacles: 'Pentacles', major: 'Major Arcana', none: '' };

export function SuitGlyph({ suit, size = '1em' }: { suit: Suit; size?: string }) {
  const s = { width: size, height: size };
  switch (suit) {
    case 'cups':
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <path d="M4 3 H16 Q16 11 10 12 Q4 11 4 3 Z M10 12 V16 M6 17 H14" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case 'wands':
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <path d="M5 17 L14 4 M12 3 Q16 2 16 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M14 4 C12 1 16 0 15 3" fill="currentColor" />
        </svg>
      );
    case 'swords':
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <path d="M10 2 L12 12 H8 Z M5 12 H15 M10 12 V18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'pentacles':
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 3.5 L13.8 15 L4 8 H16 L6.2 15 Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );
    case 'major':
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <path d="M2 10 Q10 2 18 10 Q10 18 2 10 Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="10" cy="10" r="3" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" style={s} aria-hidden>
          <path d="M5 9 Q5 3 10 3 Q15 3 15 9 Q15 11 13 12 V15 H7 V12 Q5 11 5 9 Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="8" cy="9" r="1.3" fill="currentColor" />
          <circle cx="12" cy="9" r="1.3" fill="currentColor" />
        </svg>
      );
  }
}

export function Engraving({ d, className }: { d: CardDef; className?: string }) {
  const draw = motif(d.art.motif);
  const extras = (d.art.extra ?? []).filter((e) => EXTRAS[e]);
  return (
    <svg className={className} viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="100" height="80" fill={PAPER} />
      <Backdrop kind={d.art.bg} />
      {draw(d.art.red)}
      {extras.map((e, i) => (
        <g key={e}>{EXTRAS[e](extraSpots[i % extraSpots.length][0], extraSpots[i % extraSpots.length][1])}</g>
      ))}
    </svg>
  );
}

export interface FaceProps {
  def: string;
  up?: boolean;
  raised?: boolean;
  compact?: boolean;
  power?: number;
  hold?: number;
  maxHold?: number;
  cost?: number; // what it costs now (shown in red when it's changed)
  cash?: number;
  evidence?: number; // Lorraine's cards: Evidence it costs
  fare?: number; // Birdie's cards: clicks of the meter it costs
  heat?: number; // Teo's cards: heat out of the boiler
  className?: string;
}

export const CardFace = memo(function CardFace({ def, up, raised, compact, power, hold, maxHold, cost, cash, evidence, fare, heat, className }: FaceProps) {
  const d = card(def);
  const baseCost = up && d.up?.cost !== undefined ? d.up.cost : d.cost;
  const showCost = cost ?? baseCost;
  const showCash = cash ?? (up && d.up?.cash !== undefined ? d.up.cash : d.cash);
  const p = power ?? (d.power ?? 0) + (up ? (d.up?.power ?? 0) : 0);
  const h = hold ?? (d.hold ?? 0) + (up ? (d.up?.hold ?? 0) : 0);
  const mh = maxHold ?? h;
  const kws = [...(d.kw ?? []), ...(up ? (d.up?.kw ?? []) : [])];
  const text = up && d.upText ? d.upText : d.text;
  // how much the card has to say, not counting its flavor line (a grown card in hand hides that)
  const rules = (text?.length ?? 0) + 12 * (kws.length + ((d.feed ?? 0) > 0 ? 1 : 0));
  const cls = ['kcard', `suit-${d.suit}`, `kind-${d.kind}`, up ? 'up' : '', raised ? 'raised' : '', compact ? 'compact' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <div className="kc-frame">
        <div className="kc-head">
          {d.kind !== 'curse' && (
            <span className={`kc-cost${showCost !== baseCost ? ' changed' : ''}`} title="Breath">
              {showCost}
            </span>
          )}
          <span className={`kc-name${d.name.length > 19 ? ' longer' : d.name.length > 14 ? ' long' : ''}`}>
            {d.numeral && <span className="kc-numeral">{d.numeral}</span>}
            {d.name}
            {up && <span className="kc-plus">+</span>}
          </span>
          {!!showCash && <span className="kc-cash">${showCash}</span>}
          {!!(evidence ?? d.evidence) && (
            <span className="kc-evid" title="Evidence">
              <svg viewBox="0 0 12 12" aria-hidden>
                <path d="M1.5 3 H5 L6 4.2 H10.5 V10 H1.5 Z" fill="currentColor" />
              </svg>
              {evidence ?? d.evidence}
            </span>
          )}
          {!!(fare ?? (up && d.up?.fare !== undefined ? d.up.fare : d.fare)) && (
            <span className="kc-fare" title="Clicks off the meter">
              <svg viewBox="0 0 12 12" aria-hidden>
                <rect x="1.5" y="2.5" width="9" height="7" rx="1" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <path d="M3.5 5 H8.5 M3.5 7 H6.5" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              {fare ?? (up && d.up?.fare !== undefined ? d.up.fare : d.fare)}
            </span>
          )}
          {!!(heat ?? (up && d.up?.heat !== undefined ? d.up.heat : d.heat)) && (
            <span className="kc-heat" title="Heat out of the boiler">
              <svg viewBox="0 0 12 12" aria-hidden>
                <path d="M6 1 Q9.5 4.5 8.8 7.6 Q8.2 10.6 6 11 Q3.8 10.6 3.2 7.6 Q2.8 5.6 4.6 3.6 Q4.8 5.6 6 6 Q5.2 3.4 6 1 Z" fill="currentColor" />
              </svg>
              {heat ?? (up && d.up?.heat !== undefined ? d.up.heat : d.heat)}
            </span>
          )}
        </div>
        <div className="kc-art">
          <Engraving d={d} />
          {(d.feed ?? 0) > 0 && (
            <span className="kc-feed" title={`Feed ${d.feed}: eats ${d.feed} corpses`}>
              {Array.from({ length: d.feed! }, (_, i) => (
                <svg key={i} viewBox="0 0 12 12" aria-hidden>
                  <path d="M2 6 Q2 1.5 6 1.5 Q10 1.5 10 6 Q10 7.5 8.5 8 V10 H3.5 V8 Q2 7.5 2 6 Z" fill={PAPER} stroke={INK} strokeWidth="1" />
                  <circle cx="4.6" cy="5.6" r="1" fill={INK} />
                  <circle cx="7.4" cy="5.6" r="1" fill={INK} />
                </svg>
              ))}
            </span>
          )}
        </div>
        {!compact && (
          <div className={`kc-text${rules + (d.flavor?.length ?? 0) >= 120 ? ' dense' : rules <= 70 ? ' brief' : ''}`}>
            {kws.map((k) => (
              <p key={k} className="kc-kw">
                <b>{KW_TEXT[k][0]}</b>
                {k === 'marker' ? '' : '.'}
              </p>
            ))}
            {(d.feed ?? 0) > 0 && (
              <p className="kc-kw">
                <b>Feed {d.feed}.</b>
              </p>
            )}
            {text && <p>{text}</p>}
            {d.flavor && <p className="kc-flavor">{d.flavor}</p>}
          </div>
        )}
        {compact && kws.length > 0 && (
          <div className="kc-kws">
            {kws.map((k) => (
              <span key={k}>{KW_TEXT[k][0]}</span>
            ))}
          </div>
        )}
        <div className="kc-foot">
          {d.kind === 'dead' ? (
            <>
              <span className="kc-power" title="Power">
                <svg viewBox="0 0 12 12" aria-hidden>
                  <path d="M6 0.5 L7.4 7.5 H4.6 Z M3 7.5 H9 M6 7.5 V11.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                {p}
              </span>
              <span className="kc-type">
                <SuitGlyph suit={d.suit} />
                {!compact && <span>{SUIT_NAME[d.suit] || 'The Dead'}</span>}
              </span>
              <span className={`kc-hold${h < mh ? ' hurt' : ''}`} title="Hold">
                {h}
                <svg viewBox="0 0 12 12" aria-hidden>
                  <path d="M6 11 C1 7.5 0.5 4.5 2.5 2.7 C4 1.4 5.5 2 6 3.4 C6.5 2 8 1.4 9.5 2.7 C11.5 4.5 11 7.5 6 11 Z" fill="currentColor" />
                </svg>
              </span>
            </>
          ) : (
            <span className="kc-type wide">
              <SuitGlyph suit={d.suit} />
              <span>{d.kind === 'curse' ? 'Curse' : d.suit === 'major' ? 'Major Arcana' : `Rite${SUIT_NAME[d.suit] ? ' · ' + SUIT_NAME[d.suit] : ''}`}</span>
            </span>
          )}
        </div>
        {raised && <span className="kc-raised" aria-label="Raised" />}
      </div>
    </div>
  );
});

export const RED_INK = RED;
