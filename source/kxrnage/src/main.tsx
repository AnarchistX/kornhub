import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/barlow-condensed/400.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/share-tech-mono/400.css';
import '@fontsource/vt323/400.css';
import { ArtDefs } from './art/kit';
import { paperTexture } from './art/paper';
import { App } from './ui/App';
import { Sheet } from './ui/Sheet';
import './ui/card.css';

paperTexture();
const params = new URLSearchParams(location.search);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ArtDefs />
    {params.has('sheet') ? <Sheet /> : <App />}
  </StrictMode>,
);
