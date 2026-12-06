// Um bot propositalmente simples. Ele só olha as próprias cartas e a mesa,
// nunca a mão dos outros jogadores (state.hands[outro]), senão estaria roubando.
// A única exceção é a da regra: na mão de onze, a dupla com 11 vê as cartas do parceiro.

import { cardStrength } from '../engine/cards.js';
import {
  canAskTruco,
  canCover,
  canDecideEleven,
  canPlayCard,
  canRaise,
  isAwaitingResponse,
  otherTeam,
  playStrength,
  teamOf,
  WINNING_SCORE,
} from '../engine/game.js';

const MAX_STRENGTH = 13; // zap
const STRONG = 8; // a partir do 2 (2, 3 e as manilhas): veja cardStrength em cards.js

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

const countStrong = (cards, vira) => cards.filter((card) => cardStrength(card, vira) >= STRONG).length;

// Quantas "cartas fortes" o bot tem: 2, 3 e manilhas na mão, mais as rodadas que a
// dupla dele já ganhou nesta mão (uma rodada ganha vale como uma carta forte garantida).
export function strongCards(state, me) {
  const inHand = countStrong(state.hands[me], state.vira);
  const tricksWon = state.tricks.filter((trick) => trick.winner === teamOf(me)).length;
  return inHand + tricksWon;
}

// Mão de onze: joga ou corre? O bot soma as cartas fortes da dupla inteira (no 2 contra 2
// a regra deixa olhar as cartas do parceiro) e joga com 2 fortes no 1 contra 1, ou 3 na dupla.
// Se o adversário ainda está longe (até 8), perder os 3 pontos não entrega a partida:
// aí ele arrisca com uma carta forte a menos. E às vezes arrisca com uma a menos, só para variar.
export function decideEleven(state, me, random = Math.random) {
  const team = teamOf(me);
  const partners = state.hands.map((_, player) => player).filter((player) => teamOf(player) === team);
  const strong = partners.reduce((sum, player) => sum + countStrong(state.hands[player], state.vira), 0);

  let needed = partners.length === 1 ? 2 : 3;
  if (state.score[otherTeam(team)] + 3 < WINNING_SCORE) needed -= 1;

  const play = strong >= needed || (strong === needed - 1 && random() < 0.3);
  return { type: play ? 'PLAY_ELEVEN' : 'RUN', player: me };
}

// Devolve a ação que o bot quer fazer agora, ou null se não for a vez dele.
export function decideBotAction(state, me, random = Math.random) {
  if (canDecideEleven(state, me)) return decideEleven(state, me, random);

  const strong = strongCards(state, me);

  if (isAwaitingResponse(state, me)) {
    // Confiante em duas cartas: aumenta (truco → seis → nove → doze).
    // De vez em quando só aceita, para não ficar previsível.
    if (strong >= 2 && canRaise(state, me) && random() < 0.85) return { type: 'RAISE', player: me };
    if (strong >= 1 || confidence(state, me) > 0.5 || random() < 0.2) return { type: 'ACCEPT', player: me };
    return { type: 'RUN', player: me };
  }

  if (!canPlayCard(state, me)) return null;

  // Escurinha: as cartas estão viradas e o bot também não sabe o que tem na mão.
  // Joga uma qualquer, no escuro, sem olhar a força (a mesa só mostra depois de jogada).
  if (state.escurinha) {
    return { type: 'PLAY_CARD', player: me, cardIndex: Math.floor(random() * state.hands[me].length) };
  }

  // Na própria vez: pede truco (ou seis, nove...) quando está confiante em duas cartas,
  // e às vezes blefa com uma só.
  if (canAskTruco(state, me) && random() < (strong >= 2 ? 0.7 : strong === 1 ? 0.12 : 0)) {
    return { type: 'ASK_TRUCO', player: me };
  }

  const options = state.hands[me]
    .map((card, index) => ({ index, strength: cardStrength(card, state.vira) }))
    .sort((a, b) => a.strength - b.strength);
  const weakest = options[0];
  const strongest = options[options.length - 1];

  // Abre a rodada com a carta mais forte.
  if (state.table.length === 0) return { type: 'PLAY_CARD', player: me, cardIndex: strongest.index };

  // playStrength, e não cardStrength: uma carta coberta na mesa vale zero, e o bot não sabe qual é.
  const strengths = state.table.map((play) => playStrength(play, state.vira));
  const best = Math.max(...strengths);
  const rivalHasBest = state.table.some(
    (play, i) => strengths[i] === best && teamOf(play.player) !== teamOf(me),
  );
  // Se o parceiro já está ganhando, não gasta carta boa: descarta a pior.
  // Senão, tenta ganhar com a carta mais fraca possível; se não der, descarta a pior.
  const choice = rivalHasBest ? (options.find((o) => o.strength > best) ?? weakest) : weakest;

  // Uma carta mais fraca que a melhor da mesa não muda a rodada (ou perde, ou o parceiro já
  // está ganhando). Da 2ª rodada em diante, o bot joga essa carta coberta: o resultado é o
  // mesmo e o adversário fica sem saber o que ele tinha.
  const covered = choice.strength < best && canCover(state, me);
  return { type: 'PLAY_CARD', player: me, cardIndex: choice.index, ...(covered && { covered: true }) };
}
