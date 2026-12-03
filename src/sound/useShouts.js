import { useEffect, useRef, useState } from 'react';
import { reduceMotion } from '../animation.js';
import { ACEITES, FALAS, MURROS, sortear, speechParts } from './falas.js';
import { playSound, speak, stopSpeaking } from './sounds.js';

const SHOW_MS = 2800; // quanto tempo o balão com a fala fica na tela
const MURRO_GAP_MS = 230; // intervalo entre um murro e outro na mesa

// Os gritos de truco: quando alguém pede (ou aceita), sorteia uma fala e
//   1. bate na mesa (som de murro, várias vezes) e a mesa treme;
//   2. a voz do navegador grita a fala;
//   3. devolve { id, player, text, value } para o Game mostrar o balão.
// `boardRef` aponta para o elemento da mesa, que é quem treme.
export function useShouts(log, muted, boardRef) {
  const seen = useRef(log.length);
  const [shout, setShout] = useState(null);

  useEffect(() => {
    // Numa partida nova o log recomeça do zero.
    if (log.length < seen.current) seen.current = 0;
    const fresh = log.slice(seen.current);
    seen.current = log.length;

    const event = fresh.findLast((e) => e.type === 'truco' || e.type === 'accept');
    if (!event) return;

    const isTruco = event.type === 'truco';
    const text = isTruco ? sortear(FALAS[event.value]) : sortear(ACEITES);
    const murros = isTruco ? MURROS[event.value] : 1;
    setShout({ id: log.length, player: event.player, text, value: isTruco ? event.value : null });
    shakeBoard(boardRef.current, murros);
    if (!muted) {
      bangTable(murros, isTruco && event.value >= 9);
      speak(speechParts(text), event.player);
    }
  }, [log, muted, boardRef]);

  // O balão some sozinho depois de um tempo (ou quando chega outro grito).
  useEffect(() => {
    if (!shout) return;
    const timer = setTimeout(() => setShout(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [shout]);

  // Desligou o som ou saiu da partida: ninguém continua gritando.
  useEffect(() => {
    if (muted) stopSpeaking();
  }, [muted]);
  useEffect(() => stopSpeaking, []);

  return shout;
}

// Murros na mesa, com um pouquinho de variação no ritmo para soar humano.
function bangTable(murros, mess) {
  for (let i = 0; i < murros; i++) {
    const delay = i * MURRO_GAP_MS + Math.random() * 40;
    setTimeout(() => playSound('murro', 0.75 + Math.random() * 0.25), delay);
  }
  if (mess) setTimeout(() => playSound('bagunca', 0.6), MURRO_GAP_MS);
}

// A mesa dá um tranco a cada murro. Element.animate() é a Web Animations API:
// a mesma ideia de um @keyframes do CSS, mas disparada pelo JavaScript na hora certa.
function shakeBoard(board, murros) {
  if (!board || reduceMotion) return;
  board.animate(
    [
      { translate: '0 0', rotate: '0deg' },
      { translate: '0 5px', rotate: '0.4deg', offset: 0.15 },
      { translate: '-3px -2px', rotate: '-0.3deg', offset: 0.45 },
      { translate: '2px 1px', rotate: '0.15deg', offset: 0.75 },
      { translate: '0 0', rotate: '0deg' },
    ],
    { duration: MURRO_GAP_MS, iterations: murros, easing: 'ease-out' },
  );
}
