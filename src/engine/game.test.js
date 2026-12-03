import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canAskTruco,
  createGame,
  gameReducer,
  isAwaitingResponse,
  NOBODY,
  resolveHand,
  TIE,
} from './game.js';

const card = (rank, suit) => ({ rank, suit });

// Monta um baralho na ordem em que createGame distribui:
// 3 cartas do jogador 0, 3 do jogador 1, (3 do 2, 3 do 3) e por último a vira.
function stackedDeck(...handsAndVira) {
  return handsAndVira.flat();
}

// Vira = 7, então a manilha é a dama (Q).
// Jogador 0 tem o zap e um 3; jogador 1 só tem cartas médias.
const strongVsWeak = () =>
  createGame(
    stackedDeck(
      [card('Q', 'paus'), card('3', 'copas'), card('4', 'ouros')],
      [card('K', 'espadas'), card('A', 'espadas'), card('5', 'copas')],
      card('7', 'ouros'),
    ),
  );

const play = (state, player, cardIndex = 0) =>
  gameReducer(state, { type: 'PLAY_CARD', player, cardIndex });
const act = (state, type, player) => gameReducer(state, { type, player });

test('resolveHand cobre as regras de empate', () => {
  assert.equal(resolveHand([0]), null);
  assert.equal(resolveHand([0, 0]), 0);
  assert.equal(resolveHand([0, 1]), null);
  assert.equal(resolveHand([TIE, 1]), 1);
  assert.equal(resolveHand([1, TIE]), 1);
  assert.equal(resolveHand([TIE, TIE]), null);
  assert.equal(resolveHand([0, 1, 1]), 1);
  assert.equal(resolveHand([0, 1, TIE]), 0);
  assert.equal(resolveHand([TIE, TIE, 0]), 0);
  assert.equal(resolveHand([TIE, TIE, TIE]), NOBODY);
});

test('ganhar duas rodadas vale 1 ponto', () => {
  let state = strongVsWeak();
  state = play(state, 0); // zap
  state = play(state, 1); // K
  assert.equal(state.tricks[0].winner, 0);
  assert.equal(state.turn, 0); // quem ganhou começa

  state = play(state, 0); // 3
  state = play(state, 1); // A
  assert.equal(state.phase, 'handOver');
  assert.equal(state.handWinner, 0);
  assert.deepEqual(state.score, [1, 0]);
});

test('não dá para jogar fora da vez', () => {
  const state = strongVsWeak();
  assert.equal(play(state, 1), state);
});

test('truco aceito faz a mão valer 3', () => {
  let state = strongVsWeak();
  state = act(state, 'ASK_TRUCO', 0);
  assert.equal(play(state, 0), state); // não joga com pedido pendente
  state = act(state, 'ACCEPT', 1);
  state = play(play(state, 0), 1);
  state = play(play(state, 0), 1);
  assert.deepEqual(state.score, [3, 0]);
});

test('quem corre do truco entrega 1 ponto', () => {
  let state = act(strongVsWeak(), 'ASK_TRUCO', 0);
  state = act(state, 'RUN', 1);
  assert.equal(state.phase, 'handOver');
  assert.deepEqual(state.score, [1, 0]);
});

test('quem corre do seis entrega 3 pontos', () => {
  let state = act(strongVsWeak(), 'ASK_TRUCO', 0);
  state = act(state, 'RAISE', 1); // pede seis
  assert.deepEqual(state.truco, { requestedBy: 1, value: 6 });
  state = act(state, 'RUN', 0);
  assert.deepEqual(state.score, [0, 3]);
});

test('quem pediu truco não pode pedir de novo em seguida', () => {
  let state = act(strongVsWeak(), 'ASK_TRUCO', 0);
  state = act(state, 'ACCEPT', 1);
  assert.equal(act(state, 'ASK_TRUCO', 0), state);
});

test('a partida termina ao chegar em 12 pontos', () => {
  let state = { ...strongVsWeak(), score: [11, 0] };
  state = play(play(state, 0), 1);
  state = play(play(state, 0), 1);
  assert.equal(state.phase, 'gameOver');
  assert.deepEqual(state.score, [12, 0]);
});

test('na próxima mão, o outro jogador começa', () => {
  let state = act(act(strongVsWeak(), 'ASK_TRUCO', 0), 'RUN', 1);
  const deck = stackedDeck(
    [card('4', 'paus'), card('5', 'paus'), card('6', 'paus')],
    [card('4', 'copas'), card('5', 'copas'), card('6', 'copas')],
    card('A', 'ouros'),
  );
  state = gameReducer(state, { type: 'NEXT_HAND', deck });
  assert.equal(state.turn, 1);
  assert.equal(state.handValue, 1);
  assert.deepEqual(state.score, [1, 0]);
});

test('jogar uma carta registra o evento "play" no log (usado pelos sons)', () => {
  const state = play(strongVsWeak(), 0);
  assert.deepEqual(state.log.at(-1), { type: 'play', player: 0, card: card('Q', 'paus') });
});

test('dá para correr na sua vez, sem pedido de truco', () => {
  const state = act(strongVsWeak(), 'RUN', 0);
  assert.equal(state.phase, 'handOver');
  assert.equal(state.handWinner, 1);
  assert.deepEqual(state.score, [0, 1]);
});

test('correr depois de aceitar o truco entrega 3 pontos', () => {
  let state = act(strongVsWeak(), 'ASK_TRUCO', 0);
  state = act(state, 'ACCEPT', 1);
  state = play(state, 0); // agora é a vez do jogador 1
  state = act(state, 'RUN', 1);
  assert.deepEqual(state.score, [3, 0]);
});

test('não dá para correr fora da vez', () => {
  const state = strongVsWeak(); // vez do jogador 0
  assert.equal(act(state, 'RUN', 1), state);
});

// ---------------------------------------------------------------------------
// 2 contra 2: duplas 0 (jogadores 0 e 2) e 1 (jogadores 1 e 3)
// ---------------------------------------------------------------------------

// Vira = 7, manilha = Q. O parceiro (jogador 2) tem o zap.
const fourPlayers = () =>
  createGame(
    stackedDeck(
      [card('3', 'copas'), card('4', 'paus'), card('5', 'paus')],
      [card('2', 'espadas'), card('4', 'ouros'), card('5', 'ouros')],
      [card('Q', 'paus'), card('6', 'paus'), card('6', 'ouros')],
      [card('A', 'espadas'), card('4', 'copas'), card('5', 'copas')],
      card('7', 'ouros'),
    ),
    4,
  );

// Joga a primeira carta de cada jogador, na ordem da vez.
const playRound = (state) => {
  for (let i = 0; i < state.players; i++) state = play(state, state.turn);
  return state;
};

test('2x2: cada jogador recebe 3 cartas e a vira é a 13ª', () => {
  const state = fourPlayers();
  assert.equal(state.hands.length, 4);
  assert.ok(state.hands.every((hand) => hand.length === 3));
  assert.deepEqual(state.vira, card('7', 'ouros'));
});

test('2x2: a vez passa 0 → 1 → 2 → 3 e a rodada fecha com 4 cartas', () => {
  let state = fourPlayers();
  state = play(state, 0);
  assert.equal(state.turn, 1);
  state = play(play(state, 1), 2);
  assert.equal(state.turn, 3);
  assert.equal(state.tricks.length, 0);
  state = play(state, 3);
  assert.equal(state.tricks.length, 1);
  assert.equal(state.table.length, 0);
});

test('2x2: a carta do parceiro ganha a rodada para a dupla', () => {
  const state = playRound(fourPlayers()); // 3♥, 2♠, zap, A♠
  assert.equal(state.tricks[0].winner, 0);
  assert.equal(state.tricks[0].winningPlayer, 2);
  assert.equal(state.turn, 2); // quem fez a rodada começa a próxima
});

test('2x2: empate entre duplas diferentes "cangou"', () => {
  const state = playRound(
    createGame(
      stackedDeck(
        [card('3', 'copas'), card('4', 'paus'), card('5', 'paus')],
        [card('3', 'espadas'), card('4', 'ouros'), card('5', 'ouros')],
        [card('A', 'paus'), card('6', 'paus'), card('6', 'ouros')],
        [card('K', 'espadas'), card('4', 'copas'), card('5', 'copas')],
        card('7', 'ouros'),
      ),
      4,
    ),
  ); // 3♥ (dupla 0) e 3♠ (dupla 1) empatam como as mais fortes
  assert.equal(state.tricks[0].winner, TIE);
  assert.equal(state.turn, 0); // no empate, começa quem abriu a rodada
});

test('2x2: empate entre parceiros ainda é vitória da dupla', () => {
  const state = playRound(
    createGame(
      stackedDeck(
        [card('3', 'copas'), card('4', 'paus'), card('5', 'paus')],
        [card('2', 'espadas'), card('4', 'ouros'), card('5', 'ouros')],
        [card('3', 'paus'), card('6', 'paus'), card('6', 'ouros')],
        [card('A', 'espadas'), card('4', 'copas'), card('5', 'copas')],
        card('7', 'ouros'),
      ),
      4,
    ),
  );
  assert.equal(state.tricks[0].winner, 0);
  assert.equal(state.tricks[0].winningPlayer, 0);
});

test('2x2: só a dupla adversária responde ao truco', () => {
  let state = act(fourPlayers(), 'ASK_TRUCO', 0);
  assert.equal(isAwaitingResponse(state, 2), false); // parceiro não responde
  assert.equal(act(state, 'ACCEPT', 2), state);
  assert.equal(isAwaitingResponse(state, 3), true);
  state = act(state, 'ACCEPT', 3);
  assert.equal(state.handValue, 3);
  // A dupla que pediu não pede de novo; a outra dupla pode pedir seis na vez dela.
  state = play(state, 0);
  assert.equal(canAskTruco(state, 1), true);
});

test('2x2: correr entrega os pontos à dupla adversária', () => {
  let state = act(fourPlayers(), 'ASK_TRUCO', 0);
  state = act(state, 'RUN', 1);
  assert.deepEqual(state.score, [1, 0]);
  assert.equal(state.handWinner, 0);
});

test('2x2: a próxima mão começa pelo jogador seguinte', () => {
  let state = act(fourPlayers(), 'RUN', 0);
  const suits = ['ouros', 'espadas', 'copas', 'paus'];
  const hands = suits.map((suit) => [card('4', suit), card('5', suit), card('6', suit)]);
  state = gameReducer(state, { type: 'NEXT_HAND', deck: stackedDeck(...hands, card('K', 'ouros')) });
  assert.equal(state.handStarter, 1);
  assert.equal(state.turn, 1);
});

test('número de jogadores inválido é recusado', () => {
  assert.throws(() => createGame([], 3));
});

test('NEW_GAME mantém o número de jogadores e continua a contagem de mãos', () => {
  const state = fourPlayers();
  const deck = Array.from({ length: 13 }, (_, i) => card(['4', '5', '6', '7'][i % 4], 'paus'));
  const fresh = gameReducer(state, { type: 'NEW_GAME', deck });
  assert.equal(fresh.players, 4);
  assert.equal(fresh.handNumber, state.handNumber + 1);
  assert.deepEqual(fresh.score, [0, 0]);
});
