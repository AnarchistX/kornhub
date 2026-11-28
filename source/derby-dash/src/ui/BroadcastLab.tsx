// Development view: one race on the broadcast, any day of the calendar.
// ?broadcast&day=N&race=N&seed=N&weather=rain&going=sloppy&t=SECONDS (hold at a moment)
import { useEffect, useRef } from 'react';
import { Broadcast, type Phase } from '../game/broadcast';
import { buildCard } from '../engine/cards';
import { writeCall } from '../engine/commentary';
import { runRace } from '../engine/odds';
import { newWorld } from '../engine/world';
import { venueOf } from '../content/venues';
import type { Going, Weather } from '../engine/types';

export function BroadcastLab() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const world = newWorld(Number(q.get('seed') ?? 42));
    const day = Number(q.get('day') ?? 0);
    const card = buildCard(world, 1, day, day);
    const spec = card[Math.min(card.length - 1, Number(q.get('race') ?? 6) - 1)];
    if (q.get('weather')) spec.weather = q.get('weather') as Weather;
    if (q.get('going')) spec.going = q.get('going') as Going;
    const run = runRace(world, spec, spec.seed, { record: true });
    const names: Record<number, string> = {};
    for (const e of spec.entries) names[e.post] = world.horses[e.horse].name;
    const call = writeCall(run, names, spec.seed);
    const horses = spec.entries.map((e) => world.horses[e.horse]);
    const bc = new Broadcast(ref.current!, spec, venueOf(spec.venue), run, call, horses, {
      mine: new Set([2, 5]),
      onCall: (l) => console.log(`[${l.t.toFixed(1)}] ${l.text}`),
      onDone: () => console.log('done'),
    });
    (window as unknown as { __bc: Broadcast }).__bc = bc;
    const t = q.get('t');
    if (t !== null) bc.seek(Number(t), true, (q.get('phase') as Phase) ?? undefined);
    else bc.start();
    console.log(spec.name, spec.dist + 'f', spec.surface, spec.going, spec.weather, 'win', run.runs[0].time.toFixed(2), 'photo', run.photo);
    const onResize = () => bc.resize();
    addEventListener('resize', onResize);
    return () => {
      removeEventListener('resize', onResize);
      bc.destroy();
    };
  }, []);
  return <canvas ref={ref} style={{ display: 'block', width: '100vw', height: '56vh', imageRendering: 'pixelated', background: '#000' }} />;
}
