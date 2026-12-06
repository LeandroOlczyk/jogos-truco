import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canAskTruco,
  canCover,
  canDecideEleven,
  canPlayCard,
  canRun,
  createGame,
  gameReducer,
  isAwaitingResponse,
  NOBODY,
  resolveHand,
  seriesWinner,
  seriesWins,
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
const cover = (state, player, cardIndex = 0) =>
  gameReducer(state, { type: 'PLAY_CARD', player, cardIndex, covered: true });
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

// ---------------------------------------------------------------------------
// Melhor de 3
// ---------------------------------------------------------------------------

// Faz a dupla 0 ganhar a mão atual partindo de 11 pontos (fecha a partida).
const winGame = (state) => {
  state = { ...state, ...strongVsWeak(), series: state.series, handNumber: state.handNumber, score: [11, 0] };
  state = play(play(state, 0), 1);
  return play(play(state, 0), 1);
};
const anyDeck = () => strongVsWeak().hands.flat().concat(card('7', 'ouros'));

test('ao chegar em 12, a partida vencida entra na série', () => {
  const state = winGame(strongVsWeak());
  assert.equal(state.phase, 'gameOver');
  assert.deepEqual(state.series.games, [0]);
  assert.deepEqual(seriesWins(state.series), [1, 0]);
  assert.equal(seriesWinner(state), null);
  assert.deepEqual(state.log.at(-1), { type: 'game', team: 0 });
});

test('NEXT_GAME zera o placar, mantém a série e passa o "pé" adiante', () => {
  const over = winGame(strongVsWeak());
  const next = gameReducer(over, { type: 'NEXT_GAME', deck: anyDeck() });
  assert.equal(next.phase, 'playing');
  assert.deepEqual(next.score, [0, 0]);
  assert.deepEqual(next.series.games, [0]);
  assert.equal(next.handStarter, 1);
});

test('NEXT_GAME só funciona quando uma partida acabou', () => {
  const state = strongVsWeak();
  assert.equal(gameReducer(state, { type: 'NEXT_GAME', deck: anyDeck() }), state);
});

test('quem vence 2 partidas leva a série', () => {
  let state = winGame(strongVsWeak());
  state = gameReducer(state, { type: 'NEXT_GAME', deck: anyDeck() });
  state = winGame(state);
  assert.deepEqual(state.series.games, [0, 0]);
  assert.equal(seriesWinner(state), 0);
  assert.deepEqual(state.log.slice(-2), [
    { type: 'game', team: 0 },
    { type: 'series', team: 0 },
  ]);
  // série encerrada: não há próxima partida; NEW_GAME começa uma série nova
  assert.equal(gameReducer(state, { type: 'NEXT_GAME', deck: anyDeck() }), state);
  const fresh = gameReducer(state, { type: 'NEW_GAME', deck: anyDeck() });
  assert.deepEqual(fresh.series.games, []);
  assert.deepEqual(fresh.score, [0, 0]);
});

// ---------------------------------------------------------------------------
// Mão de onze e escurinha
// ---------------------------------------------------------------------------

// Distribui uma mão nova com o placar escolhido (o NEXT_HAND só vale depois de uma mão terminada).
// Com anyDeck(), o jogador 0 tem zap, 3 e 4; o jogador 1 tem K, A e 5, e é ele quem começa.
const dealAt = (score) => gameReducer({ ...strongVsWeak(), score, phase: 'handOver' }, { type: 'NEXT_HAND', deck: anyDeck() });

test('mão de onze: com alguém em 11 pontos, ninguém pode pedir truco', () => {
  const minha = dealAt([11, 9]);
  assert.equal(minha.turn, 1);
  assert.equal(minha.escurinha, false);
  assert.equal(canAskTruco(minha, 1), false);
  assert.equal(act(minha, 'ASK_TRUCO', 1), minha); // o pedido é ignorado
  assert.equal(canAskTruco(dealAt([9, 11]), 1), false); // o 11 do outro lado também bloqueia
  assert.equal(canAskTruco(dealAt([10, 9]), 1), true); // com 10, o truco volta
});

test('escurinha só no 11 a 11', () => {
  assert.equal(dealAt([11, 10]).escurinha, false);
  assert.equal(dealAt([11, 11]).escurinha, true);
  assert.equal(strongVsWeak().escurinha, false);
});

test('escurinha: sem truco, sem correr, e quem ganhar a mão leva a partida', () => {
  let state = dealAt([11, 11]);
  assert.equal(canAskTruco(state, 1), false);
  assert.equal(canRun(state, 1), false);
  assert.equal(act(state, 'RUN', 1), state);
  state = play(state, 1); // K
  state = play(state, 0); // zap: o jogador 0 ganha a rodada
  state = play(state, 0); // 3
  state = play(state, 1); // A
  assert.equal(state.phase, 'gameOver');
  assert.deepEqual(state.score, [12, 11]);
  assert.equal(state.escurinha, true); // continua marcada até a próxima distribuição
});

test('mão de onze: só a dupla com 11 decide, e ninguém joga antes da decisão', () => {
  const state = dealAt([11, 9]); // o jogador 1 é "mão", mas quem decide é o jogador 0
  assert.equal(state.decidingTeam, 0);
  assert.equal(canDecideEleven(state, 0), true);
  assert.equal(canDecideEleven(state, 1), false);
  assert.equal(canPlayCard(state, 1), false);
  assert.equal(play(state, 1), state); // a primeira carta espera a decisão
  assert.equal(canRun(state, 1), false); // o adversário não recusa nada
  assert.equal(act(state, 'RUN', 1), state);
  assert.equal(act(state, 'PLAY_ELEVEN', 1), state);
  assert.equal(dealAt([9, 11]).decidingTeam, 1);
  assert.equal(dealAt([10, 9]).decidingTeam, null);
  assert.equal(dealAt([11, 11]).decidingTeam, null); // escurinha: ninguém decide
});

test('mão de onze: correr entrega 1 ponto e quem correu continua com 11', () => {
  let state = act(dealAt([11, 4]), 'RUN', 0);
  assert.equal(state.phase, 'handOver');
  assert.equal(state.handWinner, 1);
  assert.deepEqual(state.score, [11, 5]);
  assert.equal(state.decidingTeam, null);
  // Na próxima mão a dupla com 11 decide de novo.
  state = gameReducer(state, { type: 'NEXT_HAND', deck: anyDeck() });
  assert.equal(state.decidingTeam, 0);
});

test('mão de onze: correr com o adversário em 10 leva à escurinha', () => {
  let state = act(dealAt([11, 10]), 'RUN', 0);
  assert.deepEqual(state.score, [11, 11]);
  state = gameReducer(state, { type: 'NEXT_HAND', deck: anyDeck() });
  assert.equal(state.escurinha, true);
  assert.equal(state.decidingTeam, null);
});

test('mão de onze: aceitou, a mão vale 3 e quem ganhar leva os 3', () => {
  let state = act(dealAt([11, 4]), 'PLAY_ELEVEN', 0);
  assert.equal(state.handValue, 3);
  assert.equal(state.decidingTeam, null);
  assert.deepEqual(state.log.at(-1), { type: 'eleven', player: 0, value: 3 });
  assert.equal(canAskTruco(state, 1), false); // continua sem truco
  state = play(state, 1); // K
  state = play(state, 0); // zap
  state = play(state, 0); // 3
  state = play(state, 1); // A
  assert.equal(state.phase, 'gameOver');
  assert.deepEqual(state.score, [12, 4]);
});

test('mão de onze: aceitou e perdeu, o adversário ganha 3', () => {
  // Aqui quem está com 11 é o jogador 1, que tem as cartas fracas.
  let state = act(dealAt([4, 11]), 'PLAY_ELEVEN', 1);
  state = play(state, 1); // K
  state = play(state, 0); // zap
  state = play(state, 0); // 3
  state = play(state, 1); // A
  assert.equal(state.phase, 'handOver');
  assert.deepEqual(state.score, [7, 11]);
});

test('mão de onze: correr depois de aceitar entrega os 3 pontos', () => {
  let state = act(dealAt([11, 4]), 'PLAY_ELEVEN', 0);
  state = act(state, 'RUN', 1); // o jogador 1 é "mão" e vai pro baralho na vez dele
  assert.equal(state.phase, 'gameOver');
  assert.deepEqual(state.score, [12, 4]);
});

test('2x2: na mão de onze qualquer um da dupla com 11 decide', () => {
  const deck = fourPlayers().hands.flat().concat(card('7', 'ouros'));
  const state = gameReducer({ ...fourPlayers(), score: [3, 11], phase: 'handOver' }, { type: 'NEXT_HAND', deck });
  assert.equal(state.decidingTeam, 1);
  assert.equal(canDecideEleven(state, 1), true);
  assert.equal(canDecideEleven(state, 3), true);
  assert.equal(canDecideEleven(state, 0), false);
  assert.equal(canDecideEleven(state, 2), false);
  assert.equal(act(state, 'PLAY_ELEVEN', 3).handValue, 3);
  assert.deepEqual(act(state, 'RUN', 3).score, [4, 11]);
});

// ---------------------------------------------------------------------------
// Carta coberta
// ---------------------------------------------------------------------------

// Primeira rodada de strongVsWeak: o jogador 0 ganha com o zap e abre a 2ª.
// Sobram para o jogador 0: 3 e 4; para o jogador 1: A e 5.
const secondTrick = () => play(play(strongVsWeak(), 0), 1);

test('carta coberta: não vale na primeira rodada', () => {
  const state = strongVsWeak();
  assert.equal(canCover(state, 0), false);
  assert.equal(cover(state, 0), state);
  assert.equal(canCover(secondTrick(), 0), true);
  assert.equal(canCover(secondTrick(), 1), false); // fora da vez, nem coberta
});

test('carta coberta vale zero: até o 4 ganha dela', () => {
  let state = cover(secondTrick(), 0, 0); // o jogador 0 cobre o 3
  assert.deepEqual(state.table, [{ player: 0, card: card('3', 'copas'), covered: true }]);
  assert.deepEqual(state.log.at(-1), { type: 'play', player: 0, card: card('3', 'copas'), covered: true });
  state = play(state, 1, 1); // 5
  assert.equal(state.tricks[1].winner, 1);
  assert.equal(state.tricks[1].plays[0].covered, true); // continua coberta na rodada já jogada

  // E o contrário: o jogador 1 cobre o A e perde para o 4.
  state = play(secondTrick(), 0, 1); // 4
  state = cover(state, 1, 0); // A coberto
  assert.equal(state.tricks[1].winner, 0);
  assert.equal(state.phase, 'handOver');
  assert.deepEqual(state.score, [1, 0]);
});

test('carta coberta: duas cobertas empatam, e vale quem ganhou a primeira', () => {
  let state = cover(cover(secondTrick(), 0), 1);
  assert.equal(state.tricks[1].winner, TIE);
  assert.equal(state.phase, 'handOver');
  assert.equal(state.handWinner, 0);
});

test('carta coberta: na escurinha ninguém cobre', () => {
  let state = dealAt([11, 11]);
  state = play(play(state, 1), 0); // 1ª rodada
  assert.equal(canCover(state, state.turn), false);
  assert.equal(cover(state, state.turn), state);
});

test('2x2: carta coberta do parceiro não atrapalha a carta boa da dupla', () => {
  let state = playRound(fourPlayers()); // o jogador 2 ganha a 1ª com o zap e abre a 2ª
  state = play(state, 2); // 6♣
  state = play(state, 3); // 4♥
  state = cover(state, 0); // o jogador 0 cobre o 4♣
  state = play(state, 1); // 4♦
  assert.equal(state.tricks[1].winner, 0); // o 6 do parceiro ganha
  assert.equal(state.phase, 'handOver');
});
