import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import { App } from './ui/App';
import { Lab } from './ui/Lab';
import { BroadcastLab } from './ui/BroadcastLab';

const q = new URLSearchParams(location.search);

createRoot(document.getElementById('root')!).render(
  <StrictMode>{q.has('broadcast') ? <BroadcastLab /> : q.has('lab') ? <Lab /> : <App />}</StrictMode>,
);
