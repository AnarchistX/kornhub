// Ja'Monte's Major Arcana: the same printed card as the rest of the deck, but instead of one set of
// words it carries three, one for each place it can lie in the spread.
import { card } from '../content/cards';
import { POSITIONS, tarot } from '../content/tarot';
import { Engraving, SuitGlyph } from './CardFace';

export function TarotArt({ id }: { id: string }) {
  const t = tarot(id);
  return <Engraving d={{ ...card('runner'), art: { motif: t.motif, red: t.red, bg: 'stars' } }} />;
}

/** The whole card. With `pos`, the words for that place are lit and the others dim. */
export function TarotFace({ id, pos }: { id: string; pos?: 0 | 1 | 2 }) {
  const t = tarot(id);
  const readings = [t.past, t.present, t.future];
  return (
    <div className="kcard suit-major kind-rite tarot">
      <div className="kc-frame">
        <div className="kc-head">
          <span className={`kc-name${t.name.length > 14 ? ' long' : ''}`}>
            <span className="kc-numeral">{t.numeral}</span>
            {t.name}
          </span>
        </div>
        <div className="kc-art">
          <TarotArt id={id} />
        </div>
        <div className="kc-text tarot-lines">
          {readings.map((rd, i) => (
            <p key={i} className={pos === undefined ? '' : pos === i ? 'on' : 'off'}>
              <b>{POSITIONS[i]}.</b> {rd.text}
            </p>
          ))}
        </div>
        <div className="kc-foot">
          <span className="kc-type wide">
            <SuitGlyph suit="major" />
            <span>{t.place}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
