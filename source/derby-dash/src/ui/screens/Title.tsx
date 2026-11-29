// The title: the logo over a live race at the season's next venue.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Broadcast } from '../../game/broadcast';
import { buildCard } from '../../engine/cards';
import { runRace } from '../../engine/odds';
import { venueToday, type Save } from '../../engine/state';
import { newWorld, type World } from '../../engine/world';
import { venueOf } from '../../content/venues';
import { audio } from '../../game/audio';
import { useGame } from '../game';
import { Icon, money } from '../kit';

function demoRace(world: World, season: number, day: number) {
  const card = buildCard(world, season, day, 0);
  const spec = card[card.length - 1];
  const run = runRace(world, spec, spec.seed ^ 0x5bd1, { record: true });
  return { spec, run, horses: spec.entries.map((e) => world.horses[e.horse]) };
}

export function Title() {
  const { save, newGame, go } = useGame();
  const ref = useRef<HTMLCanvasElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const demo = useMemo(() => {
    const s: Save | null = save;
    const w = s ? s.world : newWorld(7);
    return demoRace(w, s?.season ?? 1, s?.day ?? 0);
    // the backdrop doesn't follow every change to the save
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save?.season, save?.day]);

  useEffect(() => {
    const cv = ref.current!;
    const bc = new Broadcast(cv, demo.spec, venueOf(demo.spec.venue), demo.run, [], demo.horses, { demo: true });
    const onResize = () => bc.resize();
    addEventListener('resize', onResize);
    return () => {
      removeEventListener('resize', onResize);
      bc.destroy();
    };
  }, [demo]);

  const start = () => {
    audio.unlock();
    audio.tick();
    if (save && !confirm) return setConfirm(true);
    // building the roster and a season of form takes a moment: let the screen say so first
    setBusy(true);
    setTimeout(() => {
      newGame();
      go({ s: 'card' }, true);
    }, 60);
  };

  const venue = save ? venueToday(save) : null;
  return (
    <div className="title-screen screen">
      <canvas ref={ref} className="bg" />
      <div className="shade" />
      <a className="home-link" href="/">
        ← KXRNAGE
      </a>
      <div className="logo">
        <span className="l1">Derby</span>
        <span className="l2">Dash</span>
        <div className="rule">The Crown Circuit</div>
      </div>
      <div className="title-menu">
        {busy && (
          <div className="save-line" role="status">
            Drawing up the season…
          </div>
        )}
        {save && venue && !confirm && (
          <>
            <div className="save-line">
              Season {save.season} · Day {save.day + 1} of 12 · {venue.name} · {money(save.bankroll - save.debt)}
            </div>
            <button
              className="btn primary block"
              onClick={() => {
                audio.unlock();
                audio.tick();
                go({ s: 'card' }, true);
              }}
            >
              Continue
            </button>
          </>
        )}
        {confirm ? (
          <>
            <div className="save-line">Start over? Your current season and bankroll will be replaced. Records and the hall of fame go too.</div>
            <div className="minor">
              <button className="btn" onClick={() => setConfirm(false)}>
                Keep playing
              </button>
              <button className="btn primary" onClick={start}>
                New season
              </button>
            </div>
          </>
        ) : (
          <button className={`btn block${save ? '' : ' primary'}`} onClick={start} disabled={busy}>
            {save ? 'New season' : 'Start the season'}
          </button>
        )}
        <div className="minor">
          <button className="btn" onClick={() => go({ s: 'help' })}>
            How to bet
          </button>
          <button className="btn" onClick={() => go({ s: 'hall' })} disabled={!save}>
            Hall of fame
          </button>
          <button className="btn sq" onClick={() => go({ s: 'settings' })} aria-label="Settings">
            <Icon name="gear" />
          </button>
        </div>
      </div>
    </div>
  );
}
