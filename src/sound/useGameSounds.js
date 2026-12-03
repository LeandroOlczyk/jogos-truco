import { useEffect, useRef } from 'react';
import { teamOf } from '../engine/game.js';
import { playSound } from './sounds.js';

// Pequena pausa para o som da vitória não tocar por cima do som da última carta.
const WIN_DELAY_MS = 450;

// Toca os sons dos eventos que entraram no log desde a última renderização.
// Som é um "efeito colateral", por isso fica num useEffect e não no reducer.
// (Os gritos de truco, com murro na mesa, ficam em useShouts.js.)
export function useGameSounds(log, me, muted) {
  const seen = useRef(log.length);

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
    const later = (name) => setTimeout(() => playSound(name), WIN_DELAY_MS);

    for (const event of fresh) {
      if (event.type === 'deal') {
        playSound('shuffle');
      } else if (event.type === 'play') {
        playSound('card');
      } else if (event.type === 'trick' && event.team === myTeam && !wonHand) {
        later('trickWon');
      } else if (event.type === 'hand' && event.team === myTeam) {
        later('handWon');
      }
    }
  }, [log, me, muted]);
}
