import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/chango/latin.css';
import '@fontsource-variable/bricolage-grotesque/wght.css';
import './estilos.css';
import { App } from './App.tsx';
import { guardar } from './guardado.ts';

createRoot(document.getElementById('raiz')!, {
  // Si una partida guardada quedó incompatible, se borra para que al recargar el juego vuelva a abrir.
  onUncaughtError: (error) => {
    console.error(error);
    guardar(null);
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
