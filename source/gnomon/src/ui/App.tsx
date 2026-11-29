// Screens: the title over a living garden, the chapters, a garden to solve, today's garden, settings.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTERS, DAILY_PALETTE, daily, dayIndex, ROMAN } from '../content';
import { spareStones, type Layout, type Puzzle } from '../engine/garden';
import { GardenView } from '../game/view';
import { sound } from '../game/audio';
import { Play, spareLine } from './Play';
import { clock, load, save, streak, type Saved } from './store';
import './app.css';

type Route = { s: 'title' } | { s: 'chapters'; open: number } | { s: 'play'; ch: number; lv: number } | { s: 'daily' } | { s: 'settings' };

const LESSONS: Record<string, string> = {
  'first-light-1': 'Drag the stone onto the garden. The sun rises in the east, so morning shadows fall west. This flower wants shade in the morning: its first bead is blue.',
  'first-light-2': 'In the evening the sun is in the west and shadows fall east. Tap the times of day below to watch the shadows move.',
  'first-light-3': 'At noon the sun is high. Shadows are half as long, and fall toward you.',
  'first-light-4': 'Taller stones cast longer shadows. Gold beads want sun. A bead fills in when the flower has what it wants.',
  'high-sun-1': 'This flower wants shade in the morning and the evening, but sun at noon. One stone can’t be on both sides.',
  'long-day-1': 'Old ruins cast shadows too, and can’t be moved. Nothing stands in a pond. A fern wants shade all day.',
  'lichen-1': 'Lichen only counts. It wants shade exactly that many times a day, in any order. The pips show how many it has.',
  'nightfall-1': 'After dark only lanterns give light, two tiles each way. Stones stop the light. Moonflowers want lantern light at night.',
  'fallow-1': 'You won’t always need every stone. A garden is finished the moment every plant is happy, whatever is left in the basket.',
};

const unlocked = (sv: Saved, ch: number) => ch === 0 || CHAPTERS[ch - 1].levels.filter((l) => sv.solved[l.id]).length >= 6;

export function App() {
  const [sv, setSv] = useState<Saved>(load);
  const [route, setRoute] = useState<Route>({ s: 'title' });
  const [today, setToday] = useState<Puzzle | null>(null);
  const todayIx = dayIndex();

  useEffect(() => {
    sound.configure(sv.settings.sound, sv.settings.music, sv.settings.volume);
    document.documentElement.dataset.reduced = sv.settings.reduced ? '1' : '';
  }, [sv.settings]);

  const update = (f: (s: Saved) => Saved) =>
    setSv((s) => {
      const n = f(s);
      save(n);
      return n;
    });

  useEffect(() => {
    if (route.s !== 'play' && route.s !== 'daily') sound.end();
    if (route.s === 'daily' && !today) void daily(todayIx).then(setToday);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.s]);

  // the next garden to play: the first unsolved one in order
  const nextUp = useMemo(() => {
    for (let ch = 0; ch < CHAPTERS.length; ch++) {
      if (!unlocked(sv, ch)) break;
      const lv = CHAPTERS[ch].levels.findIndex((l) => !sv.solved[l.id]);
      if (lv >= 0) return { ch, lv };
    }
    return { ch: 0, lv: 0 };
  }, [sv]);

  const go = (r: Route) => {
    sound.unlock();
    sound.tap();
    setRoute(r);
  };

  if (route.s === 'play') {
    const chapter = CHAPTERS[route.ch];
    const pz = chapter.levels[route.lv];
    const nextLv = route.lv + 1 < chapter.levels.length ? { ch: route.ch, lv: route.lv + 1 } : route.ch + 1 < CHAPTERS.length ? { ch: route.ch + 1, lv: 0 } : null;
    return (
      <Play
        key={pz.id}
        puzzle={pz}
        palette={route.ch}
        kicker={`${ROMAN[route.ch]} · ${chapter.title} · ${route.lv + 1} of ${chapter.levels.length}`}
        title={pz.name ?? `Garden ${route.lv + 1}`}
        lesson={LESSONS[pz.id]}
        initial={sv.wip[pz.id]}
        onBack={() => setRoute({ s: 'chapters', open: route.ch })}
        onProgress={(l: Layout) => update((s) => ({ ...s, wip: { ...s.wip, [pz.id]: l } }))}
        onSolved={(time, hints) =>
          update((s) => {
            const prev = s.solved[pz.id];
            const wip = { ...s.wip };
            delete wip[pz.id];
            return { ...s, wip, solved: { ...s.solved, [pz.id]: !prev || time < prev.time ? { time, hints, at: new Date().toISOString() } : prev } };
          })
        }
        next={
          nextLv && (nextLv.ch === route.ch || unlocked({ ...sv, solved: { ...sv.solved, [pz.id]: { time: 0, hints: 0, at: '' } } }, nextLv.ch))
            ? { label: 'Next garden', go: () => setRoute({ s: 'play', ...nextLv }) }
            : null
        }
      />
    );
  }

  if (route.s === 'daily') {
    if (!today) return <div className="screen center muted">Opening today’s garden…</div>;
    const st2 = streak({ ...sv, daily: { ...sv.daily, [todayIx]: { time: 0, hints: 0 } } }, todayIx);
    const date = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    return (
      <Play
        key={today.id}
        puzzle={today}
        palette={DAILY_PALETTE}
        kicker={`Today’s garden · №${todayIx + 1}`}
        title={date}
        lesson={spareStones(today) ? `${spareLine(spareStones(today))} today: the garden won’t need every one.` : undefined}
        initial={sv.wip[today.id]}
        onBack={() => setRoute({ s: 'title' })}
        onProgress={(l: Layout) => update((s) => ({ ...s, wip: { ...s.wip, [today.id]: l } }))}
        onSolved={(time, hints) =>
          update((s) => {
            const wip = { ...s.wip };
            delete wip[today.id];
            return { ...s, wip, daily: s.daily[todayIx] ? s.daily : { ...s.daily, [todayIx]: { time, hints } } };
          })
        }
        streak={st2}
        share={(time, hints, spare) =>
          `Gnomon №${todayIx + 1} — the garden is content in ${clock(time)}${hints ? `, ${hints} hint${hints > 1 ? 's' : ''}` : ', no hints'}${spare ? `, ${spareLine(spare).toLowerCase()}` : ''}${st2 > 1 ? ` · ${st2}-day streak` : ''} 🌿\nkxrnage.com/gnomon`
        }
      />
    );
  }

  if (route.s === 'chapters')
    return <Chapters sv={sv} open={route.open} onOpen={(i) => setRoute({ s: 'chapters', open: i })} onPlay={(ch, lv) => go({ s: 'play', ch, lv })} onBack={() => go({ s: 'title' })} />;

  if (route.s === 'settings') return <Settings sv={sv} update={update} onBack={() => go({ s: 'title' })} />;

  if (new URLSearchParams(location.search).has('og'))
    return (
      <div className="og">
        <LiveGarden fixed={0.35} />
        <div className="og-text">
          <h1 className="logo">Gnomon</h1>
          <p className="tag">Master the light</p>
        </div>
      </div>
    );

  const doneToday = !!sv.daily[todayIx];
  const st = streak(sv, todayIx);
  const solvedCount = Object.keys(sv.solved).length;
  return (
    <div className="screen title">
      <LiveGarden />
      <a className="home" href={import.meta.env.VITE_HOME ?? '/'}>
        ← KXRNAGE
      </a>
      <div className="title-block">
        <h1 className="logo">Gnomon</h1>
        <p className="tag">Master the light</p>
      </div>
      <div className="title-menu">
        <button className="btn primary big" onClick={() => go({ s: 'play', ...nextUp })}>
          {solvedCount ? 'Continue' : 'Begin'}
          <span className="sub">
            {ROMAN[nextUp.ch]} · {CHAPTERS[nextUp.ch].title} · {nextUp.lv + 1}
          </span>
        </button>
        <button className="btn big daily" onClick={() => go({ s: 'daily' })}>
          Today’s garden
          <span className="sub">
            {doneToday ? `Done · ${clock(sv.daily[todayIx].time)}${st > 1 ? ` · ${st}-day streak` : ''}` : st ? `${st}-day streak · keep it going` : `№${todayIx + 1} · a new one every day`}
          </span>
        </button>
        <div className="row">
          <button className="btn" onClick={() => go({ s: 'chapters', open: nextUp.ch })}>
            Chapters
          </button>
          <button className="btn" onClick={() => go({ s: 'settings' })}>
            Settings
          </button>
        </div>
      </div>
    </div>
  );
}

/** The title's backdrop: a finished garden as the days go by. */
function LiveGarden({ fixed }: { fixed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const pz = CHAPTERS[2].levels[4];
    const v = new GardenView(ref.current!, pz);
    v.setPuzzle(pz, 1);
    v.setLayout(pz.solution!);
    if (fixed !== undefined) {
      v.shiftX = 0.19;
      v.refit();
    }
    let t = 0;
    v.setTime(fixed ?? 0, true);
    const id = setInterval(() => {
      if (fixed !== undefined) return;
      t = (t + 1) % 3;
      v.setTime(t);
    }, 3800);
    const onResize = () => v.resize();
    addEventListener('resize', onResize);
    return () => {
      clearInterval(id);
      removeEventListener('resize', onResize);
      v.destroy();
    };
  }, []);
  return <canvas ref={ref} className="live" />;
}

function Chapters({ sv, open, onOpen, onPlay, onBack }: { sv: Saved; open: number; onOpen: (i: number) => void; onPlay: (ch: number, lv: number) => void; onBack: () => void }) {
  return (
    <div className="screen page">
      <header className="bar-top">
        <button className="icon" onClick={onBack} aria-label="Back">
          <svg viewBox="0 0 24 24">
            <path d="M15 5 L8 12 L15 19" />
          </svg>
        </button>
        <div className="heading">
          <h1>Chapters</h1>
        </div>
      </header>
      <div className="scroll">
        {CHAPTERS.map((c, i) => {
          const done = c.levels.filter((l) => sv.solved[l.id]).length;
          const can = unlocked(sv, i);
          const isOpen = open === i && can;
          return (
            <section key={c.id} className={`chapter p${i}${can ? '' : ' locked'}${isOpen ? ' open' : ''}`}>
              <button className="chapter-head" onClick={() => can && onOpen(i)} disabled={!can}>
                <span className="roman">{ROMAN[i]}</span>
                <span className="ch-title">
                  <b>{c.title}</b>
                  <small>{can ? c.blurb : `Finish six gardens in ${CHAPTERS[i - 1].title} to open.`}</small>
                </span>
                <span className="count">
                  {done}/{c.levels.length}
                </span>
              </button>
              {isOpen && (
                <div className="levels">
                  {c.levels.map((l, j) => {
                    const s = sv.solved[l.id];
                    return (
                      <button key={l.id} className={`lv${s ? ' done' : ''}${sv.wip[l.id] && !s ? ' wip' : ''}`} onClick={() => onPlay(i, j)}>
                        <span className="num">{j + 1}</span>
                        <span className="nm">{l.name}</span>
                        {s && <span className="tm">{clock(s.time)}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
        <p className="foot muted">Every garden has exactly one answer.</p>
      </div>
    </div>
  );
}

function Settings({ sv, update, onBack }: { sv: Saved; update: (f: (s: Saved) => Saved) => void; onBack: () => void }) {
  const st = sv.settings;
  const set = (p: Partial<Saved['settings']>) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  const [wipe, setWipe] = useState(false);
  return (
    <div className="screen page">
      <header className="bar-top">
        <button className="icon" onClick={onBack} aria-label="Back">
          <svg viewBox="0 0 24 24">
            <path d="M15 5 L8 12 L15 19" />
          </svg>
        </button>
        <div className="heading">
          <h1>Settings</h1>
        </div>
      </header>
      <div className="scroll">
        <div className="card">
          <label className="setting">
            <span>Sound</span>
            <input type="checkbox" checked={st.sound} onChange={(e) => set({ sound: e.target.checked })} />
          </label>
          <label className="setting">
            <span>Music</span>
            <input type="checkbox" checked={st.music} onChange={(e) => set({ music: e.target.checked })} />
          </label>
          <label className="setting">
            <span>Volume</span>
            <input type="range" min={0} max={1} step={0.05} value={st.volume} onChange={(e) => set({ volume: Number(e.target.value) })} />
          </label>
          <label className="setting">
            <span>Reduce motion</span>
            <input type="checkbox" checked={st.reduced} onChange={(e) => set({ reduced: e.target.checked })} />
          </label>
        </div>
        <div className="card prose">
          <h2>How to play</h2>
          <p>Place stones so every plant gets the sun and shade it wants through the day. A garden is finished the moment every plant is happy, even if a stone is left in the basket.</p>
          <p>
            <b>Shadows</b> fall away from the sun: west in the morning, toward you at noon, east in the evening. A stone’s shadow is as long as the stone is tall, and half that (rounded up) at noon.
            Count the notches to see how tall a stone is.
          </p>
          <p>
            <b>Beads</b> under a flower show what it wants: morning, noon, evening. Gold wants sun, blue wants shade. A bead fills in when the flower has it.
          </p>
          <p>
            <b>Lichen</b> wants shade exactly that many times a day, in any order. <b>Ruins</b> cast shadows but can’t be moved; nothing stands in a <b>pond</b>. At <b>night</b>, lanterns light two
            tiles each way unless a stone is in the way.
          </p>
          <p>Every garden has exactly one answer. Tap a stone to lift it, and the lightbulb for a hint.</p>
        </div>
        <div className="card">
          <div className="setting">
            <span>Erase progress</span>
            {wipe ? (
              <button
                className="btn danger"
                onClick={() => {
                  try {
                    localStorage.removeItem('kxrnage.gnomon.v1');
                  } catch {
                    /* ignore */
                  }
                  location.reload();
                }}
              >
                Erase
              </button>
            ) : (
              <button className="btn" onClick={() => setWipe(true)}>
                Erase…
              </button>
            )}
          </div>
        </div>
        <p className="foot muted">Gnomon is made for KXRNAGE.</p>
      </div>
    </div>
  );
}
