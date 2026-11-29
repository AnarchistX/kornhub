// The race on television: the broadcast, the graphics, the call, the map, your horses.
import { useEffect, useMemo, useRef, useState } from 'react';
import { FURLONG, LENGTH_M } from '../../engine/race';
import type { CallLine } from '../../engine/commentary';
import { raceById, ticketsFor } from '../../engine/state';
import { venueOf } from '../../content/venues';
import { Broadcast, type Snapshot } from '../../game/broadcast';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Cloth, Icon, ordinal } from '../kit';
import { MiniMap } from '../MiniMap';
import { furlongs, marginShort, raceTime, raceTitle } from '../fmt';

const FRACTION_NAMES = ['¼', '½', '¾', 'Mile', '1¼', '1½'];

export function Watch({ id, replay }: { id: string; replay?: boolean }) {
  const g = useGame();
  const s = g.save!;
  const spec = raceById(s, id)!;
  const off = g.official.get(id);
  const venue = venueOf(spec.venue);
  const ref = useRef<HTMLCanvasElement>(null);
  const bcRef = useRef<Broadcast | null>(null);
  const snap = useRef<Snapshot | null>(null);
  const [view, setView] = useState<Snapshot | null>(null);
  const [line, setLine] = useState<CallLine | null>(null);
  const [lineN, setLineN] = useState(0);
  const [history, setHistory] = useState<CallLine[]>([]);
  const mine = useMemo(() => new Set(ticketsFor(s, id).flatMap((t) => t.picks.flat())), [s, id]);
  const names = useMemo(() => {
    const m: Record<number, string> = {};
    for (const e of spec.entries) m[e.post] = s.world.horses[e.horse].name;
    return m;
  }, [s, spec]);
  const caller = g.settings.caller;

  useEffect(() => {
    if (!off) {
      g.go({ s: 'result', id }, true);
      return;
    }
    const cv = ref.current!;
    const wet = spec.going === 'sloppy' || spec.going === 'muddy' || spec.going === 'soft';
    const horses = spec.entries.map((e) => s.world.horses[e.horse]);
    let lastUi = 0;
    let exciteT = 0;
    audio.enter(venue.id, spec.weather);
    if (!replay) setTimeout(() => audio.bugle(), 250);
    const bc = new Broadcast(cv, spec, venue, off.run, off.call, horses, {
      mine,
      gateHold: replay ? 0 : 4.4,
      onBell: () => {
        audio.gate();
        audio.setExcite(0.4);
        exciteT = performance.now();
      },
      onStep: (pan, gain) => audio.footfall(pan, gain, spec.surface, wet),
      onCall: (l) => {
        setLine(l);
        setLineN((n) => n + 1);
        setHistory((h) => [...h.slice(-3), l]);
        if (caller && l.speak) audio.say(l.text, l.kind === 'finish' || l.kind === 'photo');
      },
      onWire: (photo) => {
        audio.roar();
        if (photo) setTimeout(() => audio.shutter(), 120);
      },
      fireworks: !replay && spec.name === 'The Crown Derby',
      onBurst: (pan) => audio.firework(pan),
      onFrame: (f) => {
        snap.current = f;
        const now = performance.now();
        if (f.phase === 'race' && now - exciteT > 2500) {
          const k = Math.max(0, Math.min(1, 1 - f.toGo / 700));
          audio.setExcite(0.1 + 0.9 * Math.pow(k, 1.6));
        }
        if (now - lastUi > 120) {
          lastUi = now;
          setView(f);
        }
      },
      onDone: () => {
        if (replay) g.back();
        else g.go({ s: 'result', id }, true);
      },
    });
    bcRef.current = bc;
    if (replay) bc.replay();
    else bc.start();
    const onResize = () => bc.resize();
    addEventListener('resize', onResize);
    return () => {
      removeEventListener('resize', onResize);
      bc.destroy();
      audio.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, replay]);

  if (!off) return null;
  const phase = view?.phase ?? (replay ? 'replay' : 'gate');
  const order = view?.order ?? spec.entries.map((e) => e.post);
  const toGo = view?.toGo ?? spec.dist * FURLONG;
  const fl = toGo / FURLONG;
  const toGoText = phase === 'gate' ? furlongs(spec.dist) : toGo < 1 ? 'Finish' : fl >= 1 ? `${Math.ceil(fl - 0.05)}F to go` : `${Math.round(toGo)}m to go`;
  const fr = off.run.fractions.slice(0, -1).filter((t) => (view?.t ?? 0) >= t);
  const myRows = [...mine].slice(0, g.wide ? 5 : 3).map((post) => ({ post, pos: order.indexOf(post) + 1 }));

  return (
    <div className="screen watch">
      <div className="screen-tv">
        <canvas ref={ref} />
        <div className="lower-third">
          <span className="rn">R{spec.num}</span>
          <span className="nm">{raceTitle(spec)}</span>
        </div>
        {phase !== 'gate' && (
          <div className="clock">
            <div className="t">{raceTime(view?.t ?? 0)}</div>
            <div className="tg">{toGoText}</div>
          </div>
        )}
        {fr.length > 0 && phase !== 'photo' && (
          <div className="fractions">
            {fr.map((t, i) => (
              <span key={i}>
                {FRACTION_NAMES[i] ?? `${(i + 1) * 2}f`} {raceTime(t)}
              </span>
            ))}
          </div>
        )}
        {phase === 'gate' && (
          <div className="gate-card">
            <div className="kicker">
              {venue.name} · Race {spec.num}
            </div>
            <h3>The field is in the gate</h3>
            <div className="muted" style={{ fontSize: 13, marginTop: 3 }}>
              {spec.entries.length} runners · {furlongs(spec.dist)} on the {spec.surface}
            </div>
          </div>
        )}
        {phase !== 'gate' && (
          <div className="order-strip">
            <span className="lead-tag">{phase === 'out' || phase === 'done' ? 'FINISH' : 'ORDER'}</span>
            {order.map((p) => (
              <Cloth key={p} post={p} size="sm" mine={mine.has(p)} />
            ))}
          </div>
        )}
      </div>
      <div className="watch-side">
        <div className="callbox">
          <div className="who">The call</div>
          {g.wide &&
            history.slice(0, -1).map((h, i) => (
              <p key={`${lineN}-${i}`} className="past">
                {h.text}
              </p>
            ))}
          <p key={lineN}>{line?.text ?? (replay ? 'Here’s another look at the stretch run.' : `The horses have reached the gate for the ${raceTitle(spec)}.`)}</p>
        </div>
        {g.wide && (
          <div className="order-list">
            <div className="kicker">{phase === 'out' || phase === 'done' ? 'At the wire' : 'Running order'}</div>
            {order.map((p, k) => {
              const lead = view ? Math.max(...view.x) : 0;
              const behind = view ? (lead - view.x[p - 1]) / LENGTH_M : 0;
              return (
                <div key={p} className={`ol-row${mine.has(p) ? ' mine' : ''}`}>
                  <span className="ol-pos">{k + 1}</span>
                  <Cloth post={p} size="sm" mine={mine.has(p)} />
                  <span className="ol-name">{names[p]}</span>
                  <span className="ol-gap">{k === 0 || phase === 'gate' ? '' : behind < 0.05 ? 'nose' : marginShort(behind)}</span>
                </div>
              );
            })}
          </div>
        )}
        <div className="watch-lower">
          <div className="minimap">
            <MiniMap course={off.run.course} surface={spec.surface} mine={mine} snap={snap} />
          </div>
          <div className="my-runners">
            {myRows.length ? (
              myRows.map((r) => (
                <div key={r.post} className="my-runner">
                  <Cloth post={r.post} size="sm" mine />
                  <span className="n">{names[r.post]}</span>
                  <span className="p">{r.pos > 0 && phase !== 'gate' ? ordinal(r.pos) : ''}</span>
                </div>
              ))
            ) : (
              <div className="muted" style={{ fontSize: 13, padding: 6 }}>
                No tickets on this one. Enjoy the race.
              </div>
            )}
            <div className="my-runner" style={{ opacity: 0.85 }}>
              <span className="kicker" style={{ fontSize: 11 }}>
                Leader
              </span>
              <Cloth post={order[0]} size="sm" />
              <span className="n">{names[order[0]]}</span>
            </div>
          </div>
        </div>
        <div className="watch-bar">
          <button
            className="btn small"
            onClick={() => {
              g.setSettings({ sound: !g.settings.sound });
              audio.unlock();
            }}
            aria-label={g.settings.sound ? 'Mute' : 'Sound on'}
          >
            <Icon name={g.settings.sound ? 'sound' : 'mute'} />
          </button>
          <button className="btn small" onClick={() => bcRef.current?.skip()}>
            <Icon name="skip" /> {replay ? 'Done' : phase === 'out' || phase === 'photo' ? 'Results' : 'Skip to result'}
          </button>
        </div>
      </div>
    </div>
  );
}
