// Closing a race day: gather what happened before the save turns the page.
import { advanceDay, DAYS, isOfficial, type DayEnd, type Save } from '../../engine/state';
import type { BetType } from '../../engine/types';
import { venueOf } from '../../content/venues';
import { raceTitle } from '../fmt';

export interface DaySummary {
  season: number;
  day: number;
  venue: string;
  derbyDay: boolean;
  wagered: number;
  returned: number;
  hits: { race: string; type: BetType; picks: string; amount: number; cost: number }[];
  winners: { race: string; horse: string; post: number; odds: number }[];
  leaders: { name: string; points: number }[];
  end: DayEnd;
  nextVenue: string | null;
}

export function summarize(s: Save): Omit<DaySummary, 'end' | 'nextVenue'> {
  const tickets = s.tickets.filter((t) => isOfficial(s, t.race));
  const name = (id: string) => {
    const r = s.card.find((x) => x.id === id);
    return r ? `R${r.num} ${raceTitle(r)}` : id;
  };
  return {
    season: s.season,
    day: s.day,
    venue: venueOf(s.card[0]?.venue ?? 'bellwater').name,
    derbyDay: s.day === DAYS - 1,
    wagered: tickets.reduce((a, t) => a + t.cost, 0),
    returned: tickets.reduce((a, t) => a + (t.payout ?? 0), 0),
    hits: tickets
      .filter((t) => (t.payout ?? 0) > 0)
      .map((t) => ({ race: name(t.race), type: t.type, picks: t.box ? `${t.picks.flat().join(', ')} box` : t.picks.map((l) => l.join(',')).join(' / '), amount: t.payout ?? 0, cost: t.cost }))
      .sort((a, b) => b.amount - a.amount),
    winners: s.card
      .filter((r) => s.results[r.id])
      .map((r) => {
        const f = s.results[r.id].order[0];
        return { race: name(r.id), horse: s.world.horses[f.horse].name, post: f.post, odds: s.results[r.id].odds[f.post] };
      }),
    leaders: Object.values(s.world.horses)
      .filter((h) => !h.retired && h.age === 3 && h.points > 0)
      .sort((a, b) => b.points - a.points)
      .slice(0, 6)
      .map((h) => ({ name: h.name, points: h.points })),
  };
}

/** Close the day on the save and show the summary. */
export function closeDay(g: { save: Save | null; commit: () => void; go: (r: { s: 'dayEnd'; sum: DaySummary }, replace?: boolean) => void }) {
  const s = g.save!;
  const base = summarize(s);
  const end = advanceDay(s);
  g.commit();
  g.go({ s: 'dayEnd', sum: { ...base, end, nextVenue: end.seasonOver ? null : venueOf(s.card[0]?.venue ?? 'bellwater').name } }, true);
}
