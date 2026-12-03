import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { preloadSounds } from './sound/sounds.js';
import './styles.css';
import './themes/themes.css';

// Carrega os sons logo no início: a duração do som de embaralhar define
// o tempo da animação de distribuir as cartas.
preloadSounds();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
