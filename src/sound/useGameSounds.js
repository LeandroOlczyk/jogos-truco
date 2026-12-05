import { useEffect, useRef } from 'react';
import { teamOf } from '../engine/game.js';
import { playSound } from './sounds.js';

// Pequena pausa para o som da vitória não tocar por cima do som da última carta.
const WIN_DELAY_MS = 450;
// O brinde espera o letreiro de fim de partida aparecer e o copo de vodka começar a encher.
const TOAST_DELAY_MS = 1100;

// Toca os sons dos eventos que entraram no log desde a última renderização.
// Som é um "efeito colateral", por isso fica num useEffect e não no reducer.
// (Os gritos de truco, com murro na mesa, ficam em useShouts.js.)
export function useGameSounds(log, me, muted) {
  // Começa em 0, e não em log.length: quando o Game aparece, o log já traz a distribuição
  // da primeira mão (o createGame registra o 'deal'), e esse embaralhar também tem que tocar.
  // (No modo de desenvolvimento o StrictMode roda o efeito duas vezes, mas o ref sobrevive:
  // na segunda vez `fresh` vem vazio e o som não repete.)
  const seen = useRef(0);

  useEffect(() => {
    // Numa partida nova o log recomeça do zero.
    if (log.length < seen.current) seen.current = 0;
    const fresh = log.slice(seen.current);
    seen.current = log.length;
    if (muted) return;

    // Rodadas e mãos são ganhas por dupla (no 1 contra 1, a dupla é só você).
    const myTeam = teamOf(me);
    // Se a rodada que acabou de terminar também fechou a mão, toca só o som da mão.
    const wonHand = fresh.some((event) => event.type === 'hand' && event.team === myTeam);
    const later = (name, delay = WIN_DELAY_MS) => setTimeout(() => playSound(name), delay);

    for (const event of fresh) {
      if (event.type === 'deal') {
        playSound('shuffle');
      } else if (event.type === 'play') {
        playSound('card');
      } else if (event.type === 'trick' && event.team === myTeam && !wonHand) {
        later('trickWon');
      } else if (event.type === 'hand' && event.team === myTeam) {
        later('handWon');
      } else if (event.type === 'game') {
        // Alguém chegou a 12: tim-tim, ganhando ou perdendo (o copo enche do mesmo jeito).
        later('brinde', TOAST_DELAY_MS);
      }
    }
  }, [log, me, muted]);
}
