import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, gameReducer } from '../engine/game.js';
import { PERFIL_PADRAO } from './perfis.js';
import { decideBotAction, decideEleven, garantidas, strongCards } from './simpleBot.js';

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

// Mão de onze com o bot (jogador 1) em 11. Vira = 7, manilha = Q.
// O NEXT_HAND só vale depois de uma mão terminada, por isso o phase: 'handOver'.
function maoDeOnze(botHand, score = [9, 11]) {
  const deck = [[card('4', 'ouros'), card('5', 'ouros'), card('6', 'ouros')], botHand, card('7', 'copas')].flat();
  return gameReducer({ ...createGame(deck), score, phase: 'handOver' }, { type: 'NEXT_HAND', deck });
}

test('mão de onze: o bot com duas cartas fortes joga, com a mão fraca corre', () => {
  assert.deepEqual(decideBotAction(maoDeOnze(forte), 1, sempre(0.99)), { type: 'PLAY_ELEVEN', player: 1 });
  assert.deepEqual(decideBotAction(maoDeOnze(fraca), 1, sempre(0.99)), { type: 'RUN', player: 1 });
});

test('mão de onze: com o adversário longe, o bot arrisca com uma carta forte só', () => {
  const umaForte = [card('3', 'espadas'), card('5', 'copas'), card('6', 'paus')];
  assert.equal(decideBotAction(maoDeOnze(umaForte, [9, 11]), 1, sempre(0.99)).type, 'RUN');
  assert.equal(decideBotAction(maoDeOnze(umaForte, [5, 11]), 1, sempre(0.99)).type, 'PLAY_ELEVEN');
});

test('mão de onze: o adversário espera a decisão sem jogar', () => {
  // O bot (1) é "mão", mas quem está com 11 é você (0): ele espera a sua decisão.
  const state = maoDeOnze(forte, [11, 9]);
  assert.equal(state.decidingTeam, 0);
  assert.equal(decideBotAction(state, 1, sempre(0)), null);
});

test('2x2: na mão de onze o bot conta as cartas fortes do parceiro', () => {
  // Bots 1 e 3 com 11. O bot 1 tem uma carta forte só; o parceiro (3) tem mais duas.
  const nada = [card('4', 'paus'), card('5', 'paus'), card('6', 'paus')];
  const hands = [
    nada,
    [card('3', 'espadas'), card('4', 'copas'), card('5', 'copas')],
    nada.map((c) => ({ ...c, suit: 'ouros' })),
    [card('Q', 'paus'), card('2', 'copas'), card('6', 'copas')],
  ];
  const deck = [...hands.flat(), card('7', 'copas')];
  const state = gameReducer({ ...createGame(deck, 4), score: [9, 11], phase: 'handOver' }, { type: 'NEXT_HAND', deck });
  assert.equal(decideEleven(state, 1, sempre(0.99)).type, 'PLAY_ELEVEN');
  // Sem as cartas do parceiro, o mesmo bot correria.
  const semParceiro = { ...state, hands: [hands[0], hands[1], hands[2], nada] };
  assert.equal(decideEleven(semParceiro, 1, sempre(0.99)).type, 'RUN');
});

// Carta coberta. Você (0) tem zap, 3 e 4; o bot (1) tem K, A e 5. Vira = 7, manilha = Q.
const inicio = () =>
  createGame([...forte.slice(0, 2), card('4', 'ouros'), card('K', 'espadas'), card('A', 'copas'), card('5', 'copas'), card('7', 'ouros')]);
const jogar = (state, player, cardIndex, covered = false) =>
  gameReducer(state, { type: 'PLAY_CARD', player, cardIndex, covered });
// Na 1ª rodada você joga o zap e o bot descarta o 5. Na 2ª, você abre.
const segundaRodada = () => jogar(jogar(inicio(), 0, 0), 1, 2);

test('na 1ª rodada o bot descarta aberto (coberta só da 2ª em diante)', () => {
  const state = jogar(inicio(), 0, 0); // zap
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99)), { type: 'PLAY_CARD', player: 1, cardIndex: 2 });
});

test('sem carta para ganhar a rodada, o bot descarta coberto', () => {
  const state = jogar(segundaRodada(), 0, 0); // o 3
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99)), { type: 'PLAY_CARD', player: 1, cardIndex: 0, covered: true });
});

test('o bot não espia a carta coberta: ganha dela com a carta mais fraca, aberta', () => {
  const state = jogar(segundaRodada(), 0, 0, true); // o 3, coberto
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99)), { type: 'PLAY_CARD', player: 1, cardIndex: 0 });
});

// ---------------------------------------------------------------------------
// Jeito de gente: blefe, placar, memória, empate e esconder o jogo
// ---------------------------------------------------------------------------

// Perfis de teste, montados aqui e não tirados da lista de bots: assim, renomear ou ajustar um
// bot em perfis.js nunca quebra os testes das regras. Só muda o traço que o teste examina.
const comPerfil = (valores) => ({ ...PERFIL_PADRAO, ...valores });
const mentiroso = comPerfil({ blefe: 0.85 });
const honesto = comPerfil({ blefe: 0 });
const kamikaze = comPerfil({ coragem: 0.95 });
const medroso = comPerfil({ coragem: 0.15 });
const malandro = comPerfil({ manha: 0.8 });
const brigao = comPerfil({ manha: 0.1 });
const esquecido = comPerfil({ memoria: false });
const professor = comPerfil({ memoria: true });

// O bot (jogador 0) começa a mão com as cartas dadas. Vira = 7, manilha = Q.
const botComeca = (botHand, score = [0, 0]) =>
  ({ ...createGame([...botHand, ...fraca.map((c) => ({ ...c, suit: 'ouros' })), card('7', 'copas')]), score });

test('o mentiroso pede truco até sem nenhuma carta forte; o honesto nunca', () => {
  const state = botComeca(fraca);
  assert.equal(decideBotAction(state, 0, sempre(0.05), mentiroso).type, 'ASK_TRUCO');
  assert.equal(decideBotAction(state, 0, sempre(0.05), honesto).type, 'PLAY_CARD');
  assert.equal(decideBotAction(state, 0, sempre(0.001), honesto).type, 'PLAY_CARD');
});

test('perdendo a partida, o bot mente mais', () => {
  // Mentiroso sem nada: chance de 17% com o placar empatado, e mais que isso perdendo de 0 a 8.
  assert.equal(decideBotAction(botComeca(fraca, [0, 0]), 0, sempre(0.2), mentiroso).type, 'PLAY_CARD');
  assert.equal(decideBotAction(botComeca(fraca, [0, 8]), 0, sempre(0.2), mentiroso).type, 'ASK_TRUCO');
});

test('o corajoso paga pra ver com a mão fraca; o medroso corre', () => {
  const state = pediuTruco(fraca);
  assert.equal(decideBotAction(state, 1, sempre(0.3), kamikaze).type, 'ACCEPT');
  assert.equal(decideBotAction(state, 1, sempre(0.3), medroso).type, 'RUN');
});

test('se correr já entrega a partida, o bot aceita mesmo com a mão fraca', () => {
  // Truco aceito (vale 3) e você pede seis com 9 pontos: correr daria 9 + 3 = 12.
  const state = { ...pediuTruco(fraca), score: [9, 0], handValue: 3, truco: { requestedBy: 0, value: 6 } };
  assert.equal(decideBotAction(state, 1, sempre(0.99), medroso).type, 'ACCEPT');
  assert.equal(decideBotAction({ ...state, score: [0, 0] }, 1, sempre(0.99), medroso).type, 'RUN');
});

test('com mão boa, o malandro segura o truco na 1ª rodada; o brigão pede na hora', () => {
  const state = botComeca(forte); // zap e 3
  assert.equal(decideBotAction(state, 0, sempre(0.6), malandro).type, 'PLAY_CARD');
  assert.equal(decideBotAction(state, 0, sempre(0.6), brigao).type, 'ASK_TRUCO');
});

test('esconder o jogo: com o zap e outra forte, ele abre com a outra e guarda o zap', () => {
  const state = botComeca(forte); // zap (0), 3 (1), 4 (2)
  // Sorteio 0.99: nem pede truco nem esconde, abre com o zap.
  assert.equal(decideBotAction(state, 0, sempre(0.99), malandro).cardIndex, 0);
  // Sorteio 0.7: o malandro (manha 0,8) não pede truco e guarda o zap, abrindo com o 3.
  assert.deepEqual(decideBotAction(state, 0, sempre(0.7), malandro), { type: 'PLAY_CARD', player: 0, cardIndex: 1 });
});

// 2 contra 2, vira = 7, manilha = Q. O parceiro do bot 1 é o 3.
// Na 1ª rodada: você (0) joga um 4, o bot 1 joga um 5, o 2 joga um 6 e o 3 ganha com o zap.
// Sobra para o bot 1 a dama de copas, que vira a maior carta depois que o zap saiu.
function zapJaSaiu() {
  const hands = [
    [card('4', 'paus'), card('K', 'paus'), card('A', 'paus')],
    [card('5', 'paus'), card('Q', 'copas'), card('4', 'ouros')],
    [card('6', 'paus'), card('K', 'ouros'), card('A', 'ouros')],
    [card('Q', 'paus'), card('5', 'ouros'), card('6', 'ouros')],
  ];
  let state = createGame([...hands.flat(), card('7', 'copas')], 4);
  for (const player of [0, 1, 2, 3]) state = gameReducer(state, { type: 'PLAY_CARD', player, cardIndex: 0 });
  return state;
}

test('memória: quem conta as cartas sabe que a dama de copas virou a maior', () => {
  const state = zapJaSaiu();
  assert.equal(state.tricks[0].winner, 1);
  assert.deepEqual(garantidas(state, 1, professor), [card('Q', 'copas')]);
  assert.deepEqual(garantidas(state, 1, esquecido), []); // sem memória, só confia no zap
});

test('memória: com a mão ganha, quem conta as cartas aumenta sem pensar', () => {
  // A dupla 1 ganhou a 1ª; o bot 1 tem a maior carta que sobrou. Você pede truco.
  let state = zapJaSaiu(); // vez do jogador 3, que ganhou a rodada
  state = gameReducer(state, { type: 'PLAY_CARD', player: 3, cardIndex: 0 });
  state = gameReducer(state, { type: 'ASK_TRUCO', player: 0 });
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99), professor), { type: 'RAISE', player: 1 });
  // O esquecido, com as mesmas cartas, só aceita (o sorteio alto não deixa ele aumentar).
  assert.equal(decideBotAction(state, 1, sempre(0.99), esquecido).type, 'ACCEPT');
});

// Você (0) abre a 1ª rodada com `primeira`; o bot (1) responde com o K. Na 2ª, você abre com
// um 3 e o bot fica com outro 3 (que só empata) e um 4. Vira = 7, manilha = Q.
function segundaComTres(primeira) {
  const deck = [primeira, card('3', 'copas'), card('5', 'copas'), card('K', 'espadas'), card('3', 'espadas'), card('4', 'paus'), card('7', 'ouros')];
  let state = createGame(deck);
  state = gameReducer(state, { type: 'PLAY_CARD', player: 0, cardIndex: 0 });
  state = gameReducer(state, { type: 'PLAY_CARD', player: 1, cardIndex: 0 }); // K
  return gameReducer(state, { type: 'PLAY_CARD', player: 0, cardIndex: 0 }); // você joga o 3
}

test('empate: depois de empatar a 1ª, o bot empata a 2ª em vez de perder a mão', () => {
  const state = segundaComTres(card('K', 'paus')); // K contra K: a 1ª empata
  assert.equal(state.tricks[0].winner, 'tie');
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99)), { type: 'PLAY_CARD', player: 1, cardIndex: 0 }); // o 3
});

test('empate: se a mão já está perdida, o bot não gasta o 3 e descarta coberto', () => {
  const state = segundaComTres(card('A', 'paus')); // você ganhou a 1ª: empatar ou perder dá no mesmo
  assert.equal(state.tricks[0].winner, 0);
  assert.deepEqual(decideBotAction(state, 1, sempre(0.99)), { type: 'PLAY_CARD', player: 1, cardIndex: 1, covered: true });
});
