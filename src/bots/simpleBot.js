// Um bot propositalmente simples. Ele só olha as próprias cartas e a mesa,
// nunca a mão dos outros jogadores (state.hands[outro]), senão estaria roubando.

import { cardStrength } from '../engine/cards.js';
import {
  canAskTruco,
  canPlayCard,
  canRaise,
  isAwaitingResponse,
  teamOf,
} from '../engine/game.js';

const MAX_STRENGTH = 13; // zap

// Nota de 0 a 1 para a confiança do bot na mão atual.
function confidence(state, me) {
  const hand = state.hands[me];
  const average = hand.length
    ? hand.reduce((sum, card) => sum + cardStrength(card, state.vira), 0) /
      (hand.length * MAX_STRENGTH)
    : 0;
  const tricksWon = state.tricks.filter((trick) => trick.winner === teamOf(me)).length;
  return average + tricksWon * 0.2;
}

// Devolve a ação que o bot quer fazer agora, ou null se não for a vez dele.
export function decideBotAction(state, me, random = Math.random) {
  if (isAwaitingResponse(state, me)) {
    const conf = confidence(state, me);
    if (conf > 0.8 && canRaise(state, me)) return { type: 'RAISE', player: me };
    if (conf > 0.5 || random() < 0.2) return { type: 'ACCEPT', player: me };
    return { type: 'RUN', player: me };
  }

  if (!canPlayCard(state, me)) return null;

  if (canAskTruco(state, me) && confidence(state, me) > 0.7 && random() < 0.5) {
    return { type: 'ASK_TRUCO', player: me };
  }

  const options = state.hands[me]
    .map((card, index) => ({ index, strength: cardStrength(card, state.vira) }))
    .sort((a, b) => a.strength - b.strength);
  const weakest = options[0];
  const strongest = options[options.length - 1];

  let choice;
  if (state.table.length === 0) {
    // Abre a rodada com a carta mais forte.
    choice = strongest;
  } else {
    const strengths = state.table.map((play) => cardStrength(play.card, state.vira));
    const best = Math.max(...strengths);
    const rivalHasBest = state.table.some(
      (play, i) => strengths[i] === best && teamOf(play.player) !== teamOf(me),
    );
    // Se o parceiro já está ganhando, não gasta carta boa: descarta a pior.
    // Senão, tenta ganhar com a carta mais fraca possível; se não der, descarta a pior.
    choice = rivalHasBest ? (options.find((o) => o.strength > best) ?? weakest) : weakest;
  }

  return { type: 'PLAY_CARD', player: me, cardIndex: choice.index };
}
