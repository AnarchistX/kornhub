// The game shell: the save, settings, navigation, the odds worker and toasts, shared through context.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { estimate, type Chances } from '../engine/odds';
import { advanceDay, load, newSave, nextRace, openRace, runOfficial, store, type Official, type Save } from '../engine/state';
import type { DaySummary } from './screens/dayEnd';
import { audio } from '../game/audio';

export type Route =
  | { s: 'title' }
  | { s: 'card' }
  | { s: 'race'; id: string }
  | { s: 'watch'; id: string; replay?: boolean }
  | { s: 'result'; id: string }
  | { s: 'dayEnd'; sum: DaySummary }
  | { s: 'season' }
  | { s: 'hall' }
  | { s: 'settings' }
  | { s: 'help' };

export interface Settings {
  sound: boolean;
  volume: number; // 0..1
  caller: boolean; // spoken race call
  reduced: boolean; // reduced motion
}

const SETTINGS_KEY = 'kxrnage.derby.settings.v1';
const DEFAULTS: Settings = { sound: true, volume: 0.8, caller: false, reduced: false };

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
  } catch {
    return { ...DEFAULTS };
  }
}

interface Game {
  save: Save | null;
  ver: number;
  commit: () => void;
  newGame: (seed?: number) => Save;
  route: Route;
  go: (r: Route, replace?: boolean) => void;
  back: () => void;
  settings: Settings;
  setSettings: (p: Partial<Settings>) => void;
  toast: (msg: string) => void;
  /** Races run this session, kept for the broadcast and the replay. */
  official: Map<string, Official>;
  /** Make sure the tote is open for this race (worker odds); resolves when it is. */
  ensureOdds: (id: string) => Promise<void>;
  oddsReady: (id: string) => boolean;
  /** When the betting windows opened for each race this session (for the moving board). */
  opened: Map<string, number>;
  /** Widescreen layout (desktop) rather than portrait (phones). */
  wide: boolean;
}

const Ctx = createContext<Game | null>(null);

/** Desktop-shaped screens get the widescreen layout; phones and portrait tablets get the portrait one. */
const WIDE = '(min-width: 980px) and (min-aspect-ratio: 5/4)';

function useWide() {
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const m = matchMedia(WIDE);
    const f = () => setWide(m.matches);
    f();
    m.addEventListener?.('change', f);
    return () => m.removeEventListener?.('change', f);
  }, []);
  return wide;
}
export const useGame = () => useContext(Ctx)!;

/** Odds off the main thread when the browser allows it. */
class OddsService {
  private worker: Worker | null = null;
  private waiting = new Map<string, ((ch: Chances) => void)[]>();
  private sentWorld: unknown = null;
  constructor() {
    try {
      this.worker = new Worker(new URL('../engine/oddsWorker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<{ id: string; ch: Chances }>) => {
        const cbs = this.waiting.get(e.data.id) ?? [];
        this.waiting.delete(e.data.id);
        cbs.forEach((cb) => cb(e.data.ch));
      };
      this.worker.onerror = () => {
        this.worker = null;
      };
    } catch {
      this.worker = null;
    }
  }
  request(save: Save, id: string): Promise<Chances | null> {
    const spec = save.card.find((r) => r.id === id);
    if (!spec) return Promise.resolve(null);
    return new Promise((res) => {
      const list = this.waiting.get(id);
      if (list) return void list.push(res);
      this.waiting.set(id, [res]);
      if (this.worker) {
        const key = `${save.seed}-${save.season}-${save.day}`;
        if (this.sentWorld !== key) {
          this.worker.postMessage({ type: 'world', world: save.world });
          this.sentWorld = key;
        }
        this.worker.postMessage({ type: 'race', spec });
      } else {
        setTimeout(() => {
          const ch = estimate(save.world, spec);
          const cbs = this.waiting.get(id) ?? [];
          this.waiting.delete(id);
          cbs.forEach((cb) => cb(ch));
        }, 30);
      }
    });
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<Save | null>(() => load());
  const [ver, setVer] = useState(0);
  const [route, setRoute] = useState<Route>({ s: 'title' });
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const stack = useRef<Route[]>([{ s: 'title' }]);
  const official = useRef(new Map<string, Official>()).current;
  const opened = useRef(new Map<string, number>()).current;
  const odds = useRef<OddsService | null>(null);
  const storeTimer = useRef(0);
  const wide = useWide();
  const saveRef = useRef(save);
  saveRef.current = save;

  const commit = useCallback(() => {
    setVer((v) => v + 1);
    clearTimeout(storeTimer.current);
    storeTimer.current = window.setTimeout(() => saveRef.current && store(saveRef.current), 250);
  }, []);

  const newGame = useCallback((seed?: number) => {
    const s = newSave(seed);
    official.clear();
    opened.clear();
    setSave(s);
    saveRef.current = s;
    store(s);
    setVer((v) => v + 1);
    return s;
  }, [official, opened]);

  const go = useCallback((r: Route, replace = false) => {
    if (replace) stack.current[stack.current.length - 1] = r;
    else {
      stack.current.push(r);
      try {
        history.pushState({ n: stack.current.length }, '');
      } catch {
        /* sandboxed */
      }
    }
    setRoute(r);
    window.scrollTo(0, 0);
  }, []);

  const back = useCallback(() => {
    if (stack.current.length > 1) {
      stack.current.pop();
      setRoute(stack.current[stack.current.length - 1]);
    } else setRoute({ s: 'title' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      const cur = stack.current[stack.current.length - 1];
      if (cur.s === 'watch') {
        try {
          history.pushState({ n: stack.current.length }, '');
        } catch {
          /* ignore */
        }
        return;
      }
      back();
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [back]);

  const setSettings = useCallback((p: Partial<Settings>) => {
    setSettingsState((s) => {
      const n = { ...s, ...p };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(n));
      } catch {
        /* ignore */
      }
      return n;
    });
  }, []);

  useEffect(() => {
    audio.configure(settings.sound, settings.volume);
  }, [settings.sound, settings.volume]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-1), { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2500);
  }, []);

  const oddsReady = useCallback((id: string) => !!saveRef.current?.totes[id], []);

  const ensureOdds = useCallback(
    async (id: string) => {
      const s = saveRef.current;
      if (!s || s.totes[id] || !s.card.some((r) => r.id === id)) return;
      if (!odds.current) odds.current = new OddsService();
      const ch = await odds.current.request(s, id);
      const cur = saveRef.current;
      if (!ch || cur !== s || cur.totes[id] || cur.results[id] || !cur.card.some((r) => r.id === id)) return;
      openRace(cur, id, ch);
      commit();
    },
    [commit],
  );

  // open every tote on the card in the background, the next race first
  useEffect(() => {
    if (!save) return;
    const ids = save.card.filter((r) => !save.totes[r.id] && !save.results[r.id] && r.entries.length >= 2).map((r) => r.id);
    let cancelled = false;
    (async () => {
      for (const id of ids) {
        if (cancelled) return;
        await ensureOdds(id);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save, save?.day, save?.season]);

  // ?debug: fast-forward helpers for testing (window.__dd.simDay())
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('debug')) return;
    (window as unknown as { __dd: unknown }).__dd = {
      save: () => saveRef.current,
      simDay: (close = true) => {
        const sv = saveRef.current;
        if (!sv) return;
        for (let r = nextRace(sv); r; r = nextRace(sv)) {
          openRace(sv, r.id);
          runOfficial(sv, r.id);
        }
        if (close) advanceDay(sv);
        setVer((v) => v + 1);
        store(sv);
      },
      bank: (x: number) => {
        if (saveRef.current) saveRef.current.bankroll = x;
        setVer((v) => v + 1);
      },
    };
  }, []);

  const value = useMemo<Game>(
    () => ({ save, ver, commit, newGame, route, go, back, settings, setSettings, toast, official, ensureOdds, oddsReady, opened, wide }),
    [save, ver, commit, newGame, route, go, back, settings, setSettings, toast, official, ensureOdds, oddsReady, opened, wide],
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      {toasts.map((t) => (
        <div key={t.id} className="toast" role="status">
          {t.msg}
        </div>
      ))}
    </Ctx.Provider>
  );
}
