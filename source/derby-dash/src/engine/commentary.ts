// The race call: lines written from what happens in the race, timed in race seconds.
import { FURLONG, LENGTH_M, segment, type RaceRun } from './race';
import { mix, pick, rng, type Rng } from './rng';

export interface CallLine {
  t: number; // race seconds
  text: string;
  kind: 'start' | 'call' | 'move' | 'stretch' | 'finish' | 'photo';
  speak: boolean;
  /** A shorter line for the spoken caller, who has to keep up with the race. */
  spoken?: string;
}

export function marginText(lengths: number): string {
  if (lengths < 0.05) return 'a nose';
  if (lengths < 0.15) return 'a head';
  if (lengths < 0.3) return 'a neck';
  if (lengths < 0.6) return 'half a length';
  if (lengths < 0.85) return 'three-quarters of a length';
  if (lengths < 1.25) return 'a length';
  const whole = Math.floor(lengths);
  const frac = lengths - whole;
  const f = frac < 0.125 ? '' : frac < 0.375 ? ' and a quarter' : frac < 0.625 ? ' and a half' : frac < 0.875 ? ' and three-quarters' : '';
  const n = frac >= 0.875 ? whole + 1 : whole;
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  return `${n <= 10 ? words[n] : n}${f} lengths`;
}

const gapWords = (l: number) => (l < 0.6 ? 'a head' : l < 1.2 ? 'a length' : l < 2.5 ? 'a couple of lengths' : l < 4.5 ? 'three or four lengths' : 'daylight');

export function writeCall(run: RaceRun, names: Record<number, string>, seed: number): CallLine[] {
  const r: Rng = rng(mix(seed, 'call'));
  const out: CallLine[] = [];
  const D = run.course.dist;
  const frames = run.frames;
  if (!frames.length) return out;
  const n = frames[0].x.length;
  const nm = (post: number) => names[post] ?? `number ${post}`;
  const say = (t: number, text: string, kind: CallLine['kind'], speak = true, spoken?: string) => out.push({ t, text, kind, speak, spoken });
  const orderAt = (f: (typeof frames)[number]) => [...Array(n).keys()].sort((a, b) => f.x[b] - f.x[a]);
  // frames hold runners by entry index; posts are entry index + 1 in post order
  const post = (i: number) => i + 1;
  const frameAtX = (x: number) => frames.find((f) => Math.max(...f.x) >= x) ?? frames[frames.length - 1];

  // ---------------------------------------------------------------- the break
  say(0, pick(r, ['And they’re off!', 'They’re off and running!', 'And away they go!']), 'start');
  const slow = run.events.filter((e) => e.type === 'slow');
  const stumble = run.events.filter((e) => e.type === 'stumble');
  if (stumble.length) say(1.2, `${nm(stumble[0].post)} stumbles at the start!`, 'start', true, `${nm(stumble[0].post)} stumbles!`);
  else if (slow.length) say(1.4, `${nm(slow[0].post)} is slow away.`, 'start', slow.length === 1, `${nm(slow[0].post)} slow away.`);

  // ---------------------------------------------------------------- the early call
  const early = frameAtX(Math.min(D * 0.22, 2.2 * FURLONG));
  const o1 = orderAt(early);
  const gap1 = (early.x[o1[0]] - early.x[o1[1]]) / LENGTH_M;
  const firstLeg = segment(run.course, run.course.start + early.x[o1[0]]).leg;
  const where1 = firstLeg === 1 || firstLeg === 3 ? 'into the turn' : firstLeg === 2 ? 'down the backstretch' : 'past the stands';
  say(
    early.t,
    gap1 > 1.5
      ? `${nm(post(o1[0]))} goes right to the front ${where1}, ${gapWords(gap1)} clear. ${nm(post(o1[1]))} second, ${nm(post(o1[2]))} third.`
      : `${nm(post(o1[0]))} and ${nm(post(o1[1]))} dispute it ${where1}, ${nm(post(o1[2]))} right with them.`,
    'call',
    true,
    gap1 > 1.5 ? `${nm(post(o1[0]))} goes to the front.` : `${nm(post(o1[0]))} and ${nm(post(o1[1]))} up front.`,
  );
  say(early.t + 2.2, `Next ${nm(post(o1[3]))}, ${n > 5 ? `then ${nm(post(o1[4]))}, ` : ''}and ${nm(post(o1[n - 1]))} trails the field.`, 'call', false);

  // ---------------------------------------------------------------- the half
  const half = frameAtX(D * 0.5);
  const o2 = orderAt(half);
  const gap2 = (half.x[o2[0]] - half.x[o2[1]]) / LENGTH_M;
  const quarterT = run.fractions[0];
  const halfT = run.fractions[1];
  const fr = (s: number) => `${Math.floor(s)} and ${Math.round((s % 1) * 10) === 10 ? 0 : Math.round((s % 1) * 10)}`;
  say(
    half.t,
    `${halfT ? `They go the half in ${fr(halfT)}. ` : quarterT ? `The quarter in ${fr(quarterT)}. ` : ''}${nm(post(o2[0]))} ${gap2 > 1 ? `by ${gapWords(gap2)}` : 'just in front'}, ${nm(post(o2[1]))} tracking, ${nm(post(o2[2]))} third.`,
    'call',
    true,
    `${nm(post(o2[0]))} leads, ${nm(post(o2[1]))} second.`,
  );

  // ---------------------------------------------------------------- moves
  const moves = run.events.filter((e) => e.type === 'move' && e.x > D * 0.4 && e.x < D - 80);
  const seen = new Set<number>();
  for (const m of moves) {
    if (seen.has(m.post) || seen.size >= 2) continue;
    seen.add(m.post);
    const wide = m.x > D * 0.55;
    say(m.t, pick(r, [`${nm(m.post)} is on the move${wide ? ' out wide' : ''}!`, `Here comes ${nm(m.post)}!`, `${nm(m.post)} launching a bid!`]), 'move');
  }

  // ---------------------------------------------------------------- the stretch
  const turnHome = frameAtX(D - run.course.stretch);
  const o3 = orderAt(turnHome);
  const gap3 = (turnHome.x[o3[0]] - turnHome.x[o3[1]]) / LENGTH_M;
  say(
    turnHome.t,
    gap3 > 2
      ? `Into the stretch, ${nm(post(o3[0]))} has ${gapWords(gap3)} on ${nm(post(o3[1]))}!`
      : pick(r, [`Down the stretch they come! ${nm(post(o3[0]))} and ${nm(post(o3[1]))}!`, `Turning for home, ${nm(post(o3[0]))} leads ${nm(post(o3[1]))}, ${nm(post(o3[2]))} coming!`]),
    'stretch',
    true,
    `Down the stretch, ${nm(post(o3[0]))}!`,
  );
  const blocked = run.events.find((e) => e.type === 'blocked' && e.x > D - run.course.stretch - 60 && e.t < run.runs[0].time - 1);
  if (blocked) say(blocked.t, `${nm(blocked.post)} has nowhere to go!`, 'stretch');
  const leads = run.events.filter((e) => e.type === 'lead' && e.x > D - run.course.stretch);
  if (leads.length) {
    const l = leads[leads.length - 1];
    say(l.t, pick(r, [`${nm(l.post)} takes over!`, `${nm(l.post)} hits the front!`, `${nm(l.post)} gets past ${nm(l.other!)}!`]), 'stretch');
  }
  const final = frameAtX(D - 0.5 * FURLONG);
  const o4 = orderAt(final);
  const gap4 = (final.x[o4[0]] - final.x[o4[1]]) / LENGTH_M;
  if (gap4 < 0.8) say(final.t, `${nm(post(o4[0]))} and ${nm(post(o4[1]))}, heads apart!`, 'stretch');
  else {
    const closer = o4.slice(1, 4).find((i) => final.v[i] > final.v[o4[0]] + 0.6);
    if (closer !== undefined) say(final.t, `${nm(post(closer))} flying late!`, 'stretch');
    else say(final.t, `${nm(post(o4[0]))} in command!`, 'stretch');
  }

  // ---------------------------------------------------------------- the wire
  const win = run.runs[0];
  const tWire = win.time;
  if (run.photo) {
    say(tWire, `It’s a photo! ${nm(win.post)} and ${nm(run.runs[1].post)}, too close to call!`, 'photo', true, 'It’s a photo!');
  } else {
    say(tWire, pick(r, [`${nm(win.post)} wins it by ${marginText(run.runs[1].beaten)}!`, `${nm(win.post)}, by ${marginText(run.runs[1].beaten)}!`, `And it’s ${nm(win.post)}!`]), 'finish', true, `${nm(win.post)} wins it!`);
  }
  return out.sort((a, b) => a.t - b.t);
}
