// Screens by route.
import { useEffect } from 'react';
import { audio } from '../game/audio';
import { GameProvider, useGame } from './game';
import { Card } from './screens/Card';
import { DayEnd } from './screens/DayEnd';
import { Hall } from './screens/Hall';
import { Race } from './screens/Race';
import { Result } from './screens/Result';
import { Season } from './screens/Season';
import { Help, Settings } from './screens/Settings';
import { Title } from './screens/Title';
import { Watch } from './screens/Watch';
import './app.css';

function Screens() {
  const g = useGame();
  const r = g.route;
  // unlock audio on the first touch anywhere
  useEffect(() => {
    const k = () => audio.unlock();
    addEventListener('pointerdown', k, { once: true });
    return () => removeEventListener('pointerdown', k);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.reduced = g.settings.reduced ? '1' : '';
  }, [g.settings.reduced]);
  const needSave = r.s !== 'title' && r.s !== 'help' && r.s !== 'settings' && r.s !== 'hall';
  if (needSave && !g.save) return <Title />;
  switch (r.s) {
    case 'title':
      return <Title />;
    case 'card':
      return <Card key={`${g.save!.season}-${g.save!.day}`} />;
    case 'race':
      return <Race key={r.id} id={r.id} />;
    case 'watch':
      return <Watch key={`${r.id}-${r.replay ? 'r' : 'l'}`} id={r.id} replay={r.replay} />;
    case 'result':
      return <Result key={r.id} id={r.id} />;
    case 'dayEnd':
      return <DayEnd sum={r.sum} />;
    case 'season':
      return <Season />;
    case 'hall':
      return <Hall />;
    case 'settings':
      return <Settings />;
    case 'help':
      return <Help />;
  }
}

function Shell() {
  const g = useGame();
  return (
    <div className={`app${g.wide ? ' wide' : ''}`}>
      <Screens />
      <div className="rotate" aria-hidden>
        <b>Turn your phone upright</b>
        <span>Derby Dash plays in portrait.</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <GameProvider>
      <Shell />
    </GameProvider>
  );
}
