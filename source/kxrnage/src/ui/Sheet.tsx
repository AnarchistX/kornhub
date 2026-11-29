// A contact sheet of every card, for checking the art.
import { allCards } from '../content/cards';
import { CardFace } from './CardFace';

export function Sheet() {
  const compact = new URLSearchParams(location.search).has('compact');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${compact ? 110 : 210}px, 1fr))`, gap: 18, padding: 18, background: '#1a1416' }}>
      {allCards().map((d) => (
        <div key={d.id}>
          <CardFace def={d.id} compact={compact} raised={d.rarity === 'enemy' && d.id.length % 3 === 0} />
          <div style={{ color: '#888', font: '11px monospace', marginTop: 4 }}>{d.id}</div>
        </div>
      ))}
    </div>
  );
}
