import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, gameReducer } from '../engine/game.js';
import { decideBotAction, strongCards } from './simpleBot.js';

const card = (rank, suit) => ({ rank, suit });
const sempre = (n) => () => n; // "sorteio" fixo, para o teste não depender da sorte

// Vira = 7, então a manilha é a dama (Q). O jogador 0 (você) pede truco logo no começo.
function pediuTruco(botHand) {
  const deck = [[card('4', 'ouros'), card('5', 'ouros'), card('6', 'ouros')], botHand, card('7', 'copas')].flat();
  return gameReducer(createGame(deck, 2), { type: 'ASK_TRUCO', player: 0 });
}
const forte = [card('Q', 'paus'), card('3', 'espadas'), card('4', 'copas')]; // zap + 3
const fraca = [card('4', 'espadas'), card('5', 'copas'), card('6', 'paus')];

test('2, 3 e manilhas contam como cartas fortes', () => {
  assert.equal(strongCards(pediuTruco(forte), 1), 2);
  assert.equal(strongCards(pediuTruco(fraca), 1), 0);
});

test('com duas cartas fortes, o bot responde ao truco pedindo seis', () => {
  assert.deepEqual(decideBotAction(pediuTruco(forte), 1, sempre(0)), { type: 'RAISE', player: 1 });
});

test('você pede nove e o bot confiante manda doze', () => {
  let state = gameReducer(pediuTruco(forte), { type: 'RAISE', player: 1 }); // seis
  state = gameReducer(state, { type: 'RAISE', player: 0 }); // nove
  assert.equal(state.truco.value, 9);
  assert.deepEqual(decideBotAction(state, 1, sempre(0)), { type: 'RAISE', player: 1 });
  state = gameReducer(state, { type: 'RAISE', player: 1 });
  assert.equal(state.truco.value, 12);
});

test('com a mão fraca, o bot corre (quando não está blefando)', () => {
  assert.deepEqual(decideBotAction(pediuTruco(fraca), 1, sempre(0.99)), { type: 'RUN', player: 1 });
});

test('depois de aceitar o truco, o bot confiante pede seis na vez dele', () => {
  let state = pediuTruco(forte);
  state = gameReducer(state, { type: 'ACCEPT', player: 1 });
  state = gameReducer(state, { type: 'PLAY_CARD', player: 0, cardIndex: 0 });
  assert.deepEqual(decideBotAction(state, 1, sempre(0)), { type: 'ASK_TRUCO', player: 1 });
});

test('na escurinha o bot joga no escuro: a carta sai do sorteio, não da força', () => {
  // O bot (jogador 0) começa com zap, 3 e 4. Normalmente abriria com o zap (índice 0).
  const normal = createGame([...forte, ...fraca, card('7', 'ouros')]);
  assert.deepEqual(decideBotAction(normal, 0, sempre(0.99)), { type: 'PLAY_CARD', player: 0, cardIndex: 0 });
  // Na escurinha ele nem pede truco nem escolhe: o sorteio 0.99 pega a última carta (o 4).
  const escurinha = { ...normal, escurinha: true };
  assert.deepEqual(decideBotAction(escurinha, 0, sempre(0.99)), { type: 'PLAY_CARD', player: 0, cardIndex: 2 });
});
