// The screens around the game: the title, the HUD, charm picks, the end of a window and of a chapel, the gallery,
// marble styles, settings and how to play.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Game, type ClearResult, type Hud, type TipId } from '../game/Game';
import { music } from '../game/music';
import { freshSave, loadSave, loadSettings, storeSave, storeSettings, type SaveData, type Settings } from '../game/save';
import { STYLES, styleById } from '../game/styles';
import { CHARMS, CHARM_IDS, lvl, offer, type CharmId } from '../engine/charms';
import { CHAPELS, WINDOWS_PER_CHAPEL, baseMarbles, chapelName } from '../engine/chapels';
import { windowKey, windowName } from '../engine/glass';
import { Rng } from '../engine/rng';
import { CharmIcon, SparkleIcon } from './icons';
import { thumb } from './thumb';

type Screen = 'title' | 'play' | 'gallery' | 'marbles' | 'settings' | 'howto';
type Overlay = null | 'pick' | 'clear' | 'chapel' | 'pause';

const TIPS: Record<TipId, string> = {
  goal: 'Break all the glass to finish the window.',
  line: "Don't let the glass touch the dotted line!",
  slip: 'It touched the line, so it slid back up. Broken glass stays broken.',
  fade: 'Each marble glows for a few hits, then it fades.',
  seed: "A golden seed! That's one more marble.",
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

interface Result {
  r: ClearResult;
  bonus: number;
  chapel: number;
  index: number;
  clean: boolean;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);
  const [save, setSave] = useState<SaveData>(loadSave);
  const saveRef = useRef(save);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [screen, setScreen] = useState<Screen>('title');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const overlayRef = useRef<Overlay>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const [tipId, setTipId] = useState<TipId | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [info, setInfo] = useState<CharmId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [playing, setPlaying] = useState({ chapel: save.chapel, index: save.window });
  const tipTimer = useRef(0);

  const commit = useCallback((s: SaveData) => {
    saveRef.current = s;
    setSave(s);
    storeSave(s);
  }, []);

  const showOverlay = (o: Overlay) => {
    overlayRef.current = o;
    setOverlay(o);
  };

  const showTip = useCallback(
    (id: TipId) => {
      const s = saveRef.current;
      if (s.tips.includes(id)) return;
      // the fading marble tip waits until the second window, so the first one isn't crowded
      if (id === 'fade' && s.stats.windows < 1) return;
      commit({ ...s, tips: [...s.tips, id] });
      setTip(TIPS[id]);
      setTipId(id);
      window.clearTimeout(tipTimer.current);
      tipTimer.current = window.setTimeout(() => setTip(null), 5200);
    },
    [commit],
  );

  // ---- the game ----

  useEffect(() => {
    const g = new Game(canvasRef.current!, {
      hud: (h) => setHud(h),
      cleared: (r) => onCleared.current(r),
      tip: (id) => showTip(id),
      fired: () => {
        const s = saveRef.current;
        if (!s.started) commit({ ...s, started: true });
      },
    });
    g.style = styleById(saveRef.current.style);
    g.setReduced(settings.reduced);
    g.idle(saveRef.current.chapel);
    gameRef.current = g;
    (window as unknown as { __shatter: unknown }).__shatter = g.debug();
    const vis = () => {
      if (document.hidden) music.suspend();
      else music.resume();
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      g.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    music.setVolumes(settings.music, settings.sfx);
    gameRef.current?.setReduced(settings.reduced);
  }, [settings]);

  useEffect(() => {
    if (gameRef.current) gameRef.current.style = styleById(save.style);
  }, [save.style]);

  // keep the field clear of the bars
  useLayoutEffect(() => {
    const measure = () => {
      const g = gameRef.current;
      if (!g) return;
      if (screen === 'play') g.setInsets(topRef.current?.offsetHeight ?? 0, botRef.current?.offsetHeight ?? 0);
      else g.setInsets(0, 0);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [screen, overlay]);

  useEffect(() => {
    gameRef.current?.setPaused(screen !== 'play' || overlay === 'pause');
  }, [screen, overlay]);

  const beginWindow = useCallback(() => {
    const g = gameRef.current!;
    let s = saveRef.current;
    setPlaying({ chapel: s.chapel, index: s.window });
    if (s.pick) {
      if (!s.offer || !s.offer.length) {
        s = { ...s, offer: offer(s.charms, new Rng((Math.random() * 1e9) | 0)) };
        commit(s);
      }
      g.idle(s.chapel);
      showOverlay('pick');
      return;
    }
    showOverlay(null);
    g.load(s.chapel, s.window, s.marbles, s.charms, (Math.random() * 1e9) | 0);
  }, [commit]);

  const onCleared = useRef<(r: ClearResult) => void>(() => {});
  onCleared.current = (r: ClearResult) => {
    const s = saveRef.current;
    const chapel = s.chapel;
    const index = s.window;
    const clean = r.slips === 0;
    const bonus = (500 + 250 * chapel) * (clean ? 2 : 1);
    const key = windowKey(chapel, index);
    const prev = s.gallery[key];
    let next: SaveData = {
      ...s,
      glitter: s.glitter + r.score + bonus,
      gallery: { ...s.gallery, [key]: { clean: (prev?.clean ?? false) || clean, best: Math.max(prev?.best ?? 0, r.score + bonus) } },
      stats: {
        windows: s.stats.windows + 1,
        clean: s.stats.clean + (clean ? 1 : 0),
        bestCombo: Math.max(s.stats.bestCombo, r.bestCombo),
        breaks: s.stats.breaks + r.breaks,
        volleys: s.stats.volleys + r.volleys,
      },
      offer: null,
      pick: true,
    };
    if (index < WINDOWS_PER_CHAPEL - 1) next = { ...next, window: index + 1, marbles: r.marbles };
    else next = { ...next, chapel: chapel + 1, window: 0, marbles: baseMarbles(chapel + 1), charms: {} };
    commit(next);
    setResult({ r, bonus, chapel, index, clean });
    showOverlay('clear');
    music.ui('open');
  };

  const choose = (id: CharmId) => {
    const s = saveRef.current;
    music.ui('pick');
    commit({ ...s, charms: { ...s.charms, [id]: lvl(s.charms, id) + 1 }, marbles: s.marbles + (id === 'handful' ? 3 : 0), pick: false, offer: null });
    beginWindow();
  };

  const play = () => {
    music.init();
    music.ui('tap');
    setScreen('play');
    beginWindow();
  };

  const toTitle = () => {
    music.ui('back');
    music.stopPad();
    gameRef.current?.idle(saveRef.current.chapel);
    showOverlay(null);
    setScreen('title');
    setTip(null);
  };

  const restart = () => {
    music.ui('tap');
    const s = saveRef.current;
    showOverlay(null);
    setPlaying({ chapel: s.chapel, index: s.window });
    gameRef.current?.load(s.chapel, s.window, s.marbles, s.charms, (Math.random() * 1e9) | 0);
  };

  const setS = (p: Partial<Settings>) => {
    const n = { ...settings, ...p };
    setSettings(n);
    storeSettings(n);
  };

  // ---- pieces ----

  /** Tips sit in the open space between the glass and the line. */
  const tipTop = () => gameRef.current?.tipSpot(tipId === 'slip' ? 'slip' : undefined) ?? window.innerHeight * 0.6;

  const charmsOwned = CHARM_IDS.filter((id) => lvl(save.charms, id) > 0);
  const winLabel = `${chapelName(save.chapel)} · window ${save.window + 1} of ${WINDOWS_PER_CHAPEL}`;
  const fresh = !save.started && save.glitter === 0;

  const settingsPanel = (
    <div className="settings">
      <label className="slider">
        <span>Music</span>
        <input type="range" min={0} max={1} step={0.05} value={settings.music} onChange={(e) => setS({ music: Number(e.target.value) })} />
      </label>
      <label className="slider">
        <span>Sounds</span>
        <input type="range" min={0} max={1} step={0.05} value={settings.sfx} onChange={(e) => setS({ sfx: Number(e.target.value) })} />
      </label>
      <label className="toggle">
        <input type="checkbox" checked={settings.reduced} onChange={(e) => setS({ reduced: e.target.checked })} />
        <span>Fewer flashes and no shaking</span>
      </label>
    </div>
  );

  return (
    <div className={`app screen-${screen}`}>
      <canvas ref={canvasRef} className="game" />

      {screen === 'title' && (
        <div className="title">
          <h1 className="logo" aria-label="Shatter">
            {'SHATTER'.split('').map((c, i) => (
              <span key={i} className={`l l${i}`}>
                {c}
              </span>
            ))}
          </h1>
          <p className="tagline">Break the glass. Make the music.</p>
          <div className="menu">
            <button className="btn primary big" onClick={play}>
              {fresh ? 'Play' : 'Continue'}
              {!fresh && <small>{winLabel}</small>}
            </button>
            <div className="row">
              <button className="btn" onClick={() => (music.init(), music.ui('tap'), setScreen('gallery'))}>
                Gallery
              </button>
              <button className="btn" onClick={() => (music.init(), music.ui('tap'), setScreen('marbles'))}>
                Marbles
              </button>
            </div>
            <div className="row">
              <button className="btn" onClick={() => (music.init(), music.ui('tap'), setScreen('howto'))}>
                How to play
              </button>
              <button className="btn" onClick={() => (music.init(), music.ui('tap'), setScreen('settings'))}>
                Settings
              </button>
            </div>
          </div>
          {save.glitter > 0 && (
            <p className="total">
              <SparkleIcon /> {fmt(save.glitter)} glitter
            </p>
          )}
          <a className="home" href="/">
            ← kxrnage.com
          </a>
        </div>
      )}

      {screen === 'play' && (
        <>
          <div className="topbar" ref={topRef}>
            <button className="icon-btn" aria-label="Pause" onClick={() => (music.ui('tap'), showOverlay('pause'))}>
              <svg width="18" height="18" viewBox="0 0 18 18">
                <rect x="3" y="2" width="4" height="14" rx="1.5" fill="currentColor" />
                <rect x="11" y="2" width="4" height="14" rx="1.5" fill="currentColor" />
              </svg>
            </button>
            <div className="where">
              <b>{windowName(playing.chapel, playing.index)}</b>
              <span>
                {chapelName(playing.chapel)} · {playing.index + 1} of {WINDOWS_PER_CHAPEL}
              </span>
            </div>
            <div className="score">
              <SparkleIcon />
              <b>{fmt(save.glitter + (hud && !hud.cleared && overlay === null ? hud.score : 0))}</b>
            </div>
          </div>
          <div className="bottombar" ref={botRef}>
            <div className="charms">
              {charmsOwned.map((id) => (
                <button key={id} className="charm-chip" onClick={() => setInfo(info === id ? null : id)} aria-label={CHARMS[id].name}>
                  <CharmIcon id={id} size={34} level={lvl(save.charms, id)} />
                </button>
              ))}
              {hud && hud.slips === 0 && hud.alive < hud.total && <span className="clean-chip">Clean</span>}
            </div>
            {hud?.flying && (
              <button className="btn speed" onClick={() => gameRef.current?.pressSpeed()}>
                {hud.fast ? 'Call home' : 'Faster'}
              </button>
            )}
          </div>
          {info && (
            <div className="charm-info" onClick={() => setInfo(null)}>
              <CharmIcon id={info} size={40} level={lvl(save.charms, info)} />
              <div>
                <b>{CHARMS[info].name}</b>
                <span>{CHARMS[info].text.slice(0, lvl(save.charms, info)).join(' ')}</span>
              </div>
            </div>
          )}
          {overlay === null && hud?.ready && !save.started && (
            <div className="aim-hint" style={{ bottom: (botRef.current?.offsetHeight ?? 60) + 70 }}>
              <div className="hand" />
              <span>Drag to aim, let go to throw</span>
            </div>
          )}
          {tip && overlay === null && (
            <button className="tip" style={{ top: tipTop() }} onClick={() => setTip(null)}>
              {tip}
            </button>
          )}
        </>
      )}

      {screen === 'play' && overlay === 'pick' && (
        <div className="overlay">
          <div className="sheet pick">
            <p className="kicker">
              {chapelName(save.chapel)} · window {save.window + 1} of {WINDOWS_PER_CHAPEL}
            </p>
            <h2>Choose a charm</h2>
            {save.stats.windows === 0 && Object.keys(save.charms).length === 0 && <p className="sub">Charms make your marbles stronger until the end of the chapel.</p>}
            <div className="cards">
              {(save.offer ?? []).map((id) => {
                const l = lvl(save.charms, id);
                return (
                  <button key={id} className="card" onClick={() => choose(id)}>
                    <CharmIcon id={id} size={56} level={l + 1} />
                    <b>{CHARMS[id].name}</b>
                    <small className={l ? 'up' : 'new'}>{l ? `Level ${l + 1}` : 'New'}</small>
                    <span>{CHARMS[id].text[l]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {screen === 'play' && overlay === 'clear' && result && (
        <div className="overlay">
          <div className="sheet done">
            <p className="kicker">
              {chapelName(result.chapel)} · window {result.index + 1} of {WINDOWS_PER_CHAPEL}
            </p>
            <h2>{result.index === WINDOWS_PER_CHAPEL - 1 ? 'The rose window!' : 'Window complete!'}</h2>
            <img className="thumb big" src={thumb(result.chapel, result.index, 150)} alt={windowName(result.chapel, result.index)} />
            <p className="name">{windowName(result.chapel, result.index)}</p>
            <div className="tally">
              <div>
                <span>Glitter</span>
                <b>{fmt(result.r.score)}</b>
              </div>
              <div>
                <span>{result.clean ? 'Clean bonus' : 'Window bonus'}</span>
                <b>{fmt(result.bonus)}</b>
              </div>
              <div>
                <span>Best chain</span>
                <b>{result.r.bestCombo}</b>
              </div>
              <div>
                <span>Marbles</span>
                <b>{result.r.marbles}</b>
              </div>
            </div>
            {result.clean ? <p className="clean">Clean! The glass never touched the line.</p> : <p className="sub">Finish a window without the glass touching the line for a Clean bonus.</p>}
            <button
              className="btn primary big"
              onClick={() => {
                music.ui('tap');
                if (result.index === WINDOWS_PER_CHAPEL - 1) showOverlay('chapel');
                else beginWindow();
              }}
            >
              {result.index === WINDOWS_PER_CHAPEL - 1 ? 'Finish the chapel' : 'Next window'}
            </button>
          </div>
        </div>
      )}

      {screen === 'play' && overlay === 'chapel' && result && (
        <div className="overlay">
          <div className="sheet done">
            <p className="kicker">Chapel complete</p>
            <h2>The {chapelName(result.chapel)} chapel is finished!</h2>
            <div className="strip">
              {Array.from({ length: WINDOWS_PER_CHAPEL }, (_, i) => (
                <img key={i} className="thumb" src={thumb(result.chapel, i, 64)} alt={windowName(result.chapel, i)} />
              ))}
            </div>
            <p className="sub">Your charms stay behind. The next chapel starts fresh, with {baseMarbles(result.chapel + 1)} marbles and a new charm.</p>
            <button className="btn primary big" onClick={() => (music.ui('tap'), beginWindow())}>
              On to {chapelName(result.chapel + 1)}
            </button>
          </div>
        </div>
      )}

      {screen === 'play' && overlay === 'pause' && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && showOverlay(null)}>
          <div className="sheet pause">
            <h2>Paused</h2>
            <button className="btn primary big" onClick={() => (music.ui('tap'), showOverlay(null))}>
              Keep playing
            </button>
            {settingsPanel}
            <div className="row">
              <button className="btn" onClick={restart}>
                Start this window again
              </button>
              <button className="btn" onClick={toTitle}>
                Title screen
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'gallery' && (
        <div className="page">
          <h2>Gallery</h2>
          <p className="sub">
            {Object.keys(save.gallery).length} windows finished · {Object.values(save.gallery).filter((w) => w.clean).length} clean
          </p>
          {Array.from({ length: Math.max(CHAPELS.length, save.chapel + 1) }, (_, c) => (
            <section key={c} className="chapel-row">
              <h3>{chapelName(c)}</h3>
              <div className="grid">
                {Array.from({ length: WINDOWS_PER_CHAPEL }, (_, i) => {
                  const rec = save.gallery[windowKey(c, i)];
                  return (
                    <figure key={i} className={rec ? 'got' : 'locked'}>
                      <img className="thumb" src={thumb(c, i, 84, !rec)} alt="" />
                      <figcaption>{rec ? windowName(c, i).replace('The ', '') : '?'}</figcaption>
                      {rec?.clean && <span className="star" title="Clean">★</span>}
                    </figure>
                  );
                })}
              </div>
            </section>
          ))}
          <button className="btn back" onClick={() => (music.ui('back'), setScreen('title'))}>
            Back
          </button>
        </div>
      )}

      {screen === 'marbles' && (
        <div className="page">
          <h2>Marbles</h2>
          <p className="sub">Glitter you collect unlocks new marbles.</p>
          <div className="styles">
            {STYLES.map((st) => {
              const open = save.glitter >= st.need;
              return (
                <button
                  key={st.id}
                  className={`style ${save.style === st.id ? 'on' : ''} ${open ? '' : 'shut'}`}
                  disabled={!open}
                  onClick={() => (music.ui('pick'), commit({ ...save, style: st.id }))}
                >
                  <span
                    className="ball"
                    style={{
                      background:
                        st.glow === 'rainbow'
                          ? 'conic-gradient(from 20deg, #ff5a7a, #ffc23f, #6be675, #4fc3ff, #a66bff, #ff5a7a)'
                          : `radial-gradient(circle at 36% 32%, #ffffff 0%, ${st.core} 35%, ${st.glow} 100%)`,
                      boxShadow: open ? `0 0 18px ${st.glow === 'rainbow' ? '#ffffff' : st.glow}` : 'none',
                    }}
                  />
                  <b>{st.name}</b>
                  {!open && (
                    <small>
                      <SparkleIcon size={11} /> {fmt(st.need)}
                    </small>
                  )}
                </button>
              );
            })}
          </div>
          <button className="btn back" onClick={() => (music.ui('back'), setScreen('title'))}>
            Back
          </button>
        </div>
      )}

      {screen === 'settings' && (
        <div className="page">
          <h2>Settings</h2>
          {settingsPanel}
          <div className="danger">
            {!confirmReset ? (
              <button className="btn" onClick={() => setConfirmReset(true)}>
                Start over from the beginning
              </button>
            ) : (
              <div className="confirm">
                <span>Forget all windows, glitter and marbles?</span>
                <div className="row">
                  <button
                    className="btn"
                    onClick={() => {
                      commit(freshSave());
                      setConfirmReset(false);
                      gameRef.current?.idle(0);
                    }}
                  >
                    Yes, start over
                  </button>
                  <button className="btn" onClick={() => setConfirmReset(false)}>
                    Keep it
                  </button>
                </div>
              </div>
            )}
          </div>
          <button className="btn back" onClick={() => (music.ui('back'), setScreen('title'))}>
            Back
          </button>
        </div>
      )}

      {screen === 'howto' && (
        <div className="page howto">
          <h2>How to play</h2>
          <ol>
            <li>
              <b>Drag to aim, let go to throw.</b> Your marbles fly along the dotted line and bounce off everything.
            </li>
            <li>
              <b>Break all the glass</b> to finish the window. Every hit plays a note, and every break climbs higher.
            </li>
            <li>
              <b>The glass slides down</b> a little after each throw. If it touches the dotted line, it slides back up. Broken glass stays broken.
            </li>
            <li>
              <b>Glowing studs</b> show how many hits a pane needs. Each marble glows for a few hits, then fades.
            </li>
            <li>
              <b>Golden seeds</b> give you more marbles. After every window you pick a charm. Charms last until the end of the chapel.
            </li>
          </ol>
          <button className="btn back" onClick={() => (music.ui('back'), setScreen('title'))}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
