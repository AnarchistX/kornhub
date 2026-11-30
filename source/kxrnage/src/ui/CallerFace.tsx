// Whoever's calling Orion, held up like a card: who they were, what they say, what they'll do for
// you while they're on the line.
import { card } from '../content/cards';
import { caller } from '../content/callers';
import { Engraving, SuitGlyph } from './CardFace';

export function CallerFace({ id }: { id: string }) {
  const k = caller(id);
  return (
    <div className={`kcard suit-${k.suit} kind-dead caller-card`}>
      <div className="kc-frame">
        <div className="kc-head">
          <span className={`kc-name${k.name.length > 19 ? ' longer' : k.name.length > 14 ? ' long' : ''}`}>{k.name}</span>
        </div>
        <div className="kc-art">
          <Engraving d={{ ...card('runner'), art: { motif: k.motif, red: 'x', bg: 'rays' } }} />
        </div>
        <div className="kc-text">
          <p className="kc-kw">
            <b>On the line.</b>
          </p>
          <p>{k.gift}</p>
          <p className="kc-flavor">“{k.says}”</p>
        </div>
        <div className="kc-foot">
          <span className="kc-type wide">
            <SuitGlyph suit={k.suit} />
            <span>{k.who}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
