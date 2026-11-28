// Runs the Monte Carlo odds off the main thread. The page sends the day's world once, then
// one message per race; each answer carries the race id and its chances.
import { estimate } from './odds';
import type { RaceSpec } from './types';
import type { World } from './world';

let world: World | null = null;

self.onmessage = (e: MessageEvent<{ type: 'world'; world: World } | { type: 'race'; spec: RaceSpec }>) => {
  const m = e.data;
  if (m.type === 'world') world = m.world;
  else if (world && m.spec) (self as unknown as Worker).postMessage({ id: m.spec.id, ch: estimate(world, m.spec) });
};
