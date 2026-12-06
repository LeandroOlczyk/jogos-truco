// Regras do Truco Paulista para 2 jogadores (1 contra 1) ou 4 (2 contra 2).
//
// Os jogadores são numerados a partir de 0, na ordem em que jogam.
// Com 4 jogadores, os parceiros ficam frente a frente: a dupla 0 é formada
// pelos jogadores 0 e 2, e a dupla 1 pelos jogadores 1 e 3.
// Com 2 jogadores, cada um é a sua própria "dupla" (jogador 0 → dupla 0).
//
// Tudo aqui é "puro": as funções recebem o estado atual e devolvem um estado NOVO,
// sem alterar o antigo e sem usar Math.random. Isso facilita os testes e combina
// com o useReducer do React.

import { cardStrength } from './cards.js';

export const WINNING_SCORE = 12;
// Uma série é "melhor de 3": quem vencer 2 partidas de 12 pontos leva.
export const SERIES_GAMES = 3;
export const GAMES_TO_WIN = 2;
export const TIE = 'tie'; // rodada empatada ("cangou")
export const NOBODY = 'nobody'; // mão em que ninguém pontua
export const PLAYER_COUNTS = [2, 4];
const CARDS_PER_HAND = 3;

// Mão de onze aceita: quem está com 11 resolveu jogar, e a mão vale 3.
export const MAO_DE_ONZE_VALUE = 3;

// Valor da mão depois de cada pedido: 1 → truco (3) → seis → nove → doze.
const NEXT_VALUE = { 1: 3, 3: 6, 6: 9, 9: 12 };
export const VALUE_NAMES = { 3: 'Truco', 6: 'Seis', 9: 'Nove', 12: 'Doze' };

export function nextValue(value) {
  return NEXT_VALUE[value] ?? null;
}

// Jogadores pares são da dupla 0; ímpares, da dupla 1.
export const teamOf = (player) => player % 2;
export const otherTeam = (team) => 1 - team;
const nextPlayer = (state, player) => (player + 1) % state.players;

// ---------------------------------------------------------------------------
// Criação da partida e distribuição das cartas
// ---------------------------------------------------------------------------

export function createGame(deck, players = 2) {
  return startGame(deck, players, 0);
}

// `handNumber` só cresce, mesmo entre partidas: a tela usa esse número para
// saber que as cartas são novas e precisam ser distribuídas com animação.
// `series.games` guarda quem venceu cada partida já terminada: [0, 1] = 1 a 1.
function startGame(deck, players, handNumber, series = { games: [] }) {
  if (!PLAYER_COUNTS.includes(players)) {
    throw new Error(`Número de jogadores inválido: ${players}`);
  }
  // Cada partida começa por um jogador diferente (o "pé" passa adiante).
  const starter = series.games.length % players;
  return dealHand({ players, score: [0, 0], handNumber, series, log: [] }, deck, starter);
}

// Quantas partidas cada dupla venceu na série: [dupla 0, dupla 1].
export function seriesWins(series) {
  return [0, 1].map((team) => series.games.filter((winner) => winner === team).length);
}

// A dupla que já venceu a série (2 partidas), ou null se ela ainda não acabou.
export function seriesWinner(state) {
  const wins = seriesWins(state.series);
  const team = wins.findIndex((count) => count >= GAMES_TO_WIN);
  return team === -1 ? null : team;
}

// Escurinha (ou "mão de ferro"): 11 a 11. As cartas vêm viradas para baixo, ninguém vê
// as próprias cartas, não tem truco nem correr, e quem ganhar a mão leva a partida.
const isElevenAll = (score) => score.every((points) => points === WINNING_SCORE - 1);

// Mão de onze: a dupla que está sozinha com 11. No 11 a 11 é escurinha, e ninguém decide nada.
function elevenTeam(score) {
  if (isElevenAll(score)) return null;
  const team = score.findIndex((points) => points === WINNING_SCORE - 1);
  return team === -1 ? null : team;
}

// `deck` precisa vir embaralhado de fora, porque o reducer não pode ser aleatório.
function dealHand(state, deck, starter) {
  const hands = Array.from({ length: state.players }, (_, player) =>
    deck.slice(player * CARDS_PER_HAND, (player + 1) * CARDS_PER_HAND),
  );
  const vira = deck[state.players * CARDS_PER_HAND];

  return {
    ...state,
    phase: 'playing', // 'playing' | 'handOver' | 'gameOver' (alguém chegou a 12)
    handNumber: state.handNumber + 1,
    handStarter: starter, // quem é "mão" (joga primeiro nesta mão)
    turn: starter,
    hands,
    vira,
    table: [], // cartas da rodada atual: [{ player, card, covered? }]
    tricks: [], // rodadas já jogadas: [{ plays, winner (dupla), winningPlayer }]
    handValue: 1,
    truco: null, // pedido pendente: { requestedBy, value }
    lastRaiseTeam: null, // a dupla que pediu por último não pode pedir de novo
    handWinner: null, // dupla que ganhou a mão
    // Decidido na distribuição, e não lido do placar a toda hora: no fim da mão o placar muda,
    // mas as cartas que sobraram na mão não podem virar (ou desvirar) por causa disso.
    escurinha: isElevenAll(state.score),
    // Mão de onze: a dupla com 11 decide, antes da primeira carta, se joga (a mão vale 3) ou
    // corre (o adversário ganha 1). Enquanto ela não decide, ninguém joga. null = nada a decidir.
    decidingTeam: elevenTeam(state.score),
    log: [...state.log, { type: 'deal', player: starter, vira }],
  };
}

// ---------------------------------------------------------------------------
// Perguntas sobre o estado (usadas pelo reducer, pela tela e pelo bot)
// ---------------------------------------------------------------------------

export function canPlayCard(state, player) {
  return (
    state.phase === 'playing' &&
    state.truco === null &&
    state.decidingTeam === null &&
    state.turn === player
  );
}

// Carta coberta: jogada virada para baixo, da 2ª rodada em diante, para o adversário não ver
// o que era. Ela vale zero: perde para qualquer carta aberta, até para o 4. Na escurinha não
// faz sentido, porque as cartas já vêm viradas.
export function canCover(state, player) {
  return canPlayCard(state, player) && state.tricks.length > 0 && !state.escurinha;
}

// Força de uma carta jogada na mesa. As cartas abertas valem de 0 (o 4) a 13 (o zap); a coberta
// vale menos que todas. Bots e regras usam esta função, e não cardStrength, para nunca
// "espiarem" uma carta coberta.
const COVERED_STRENGTH = -1;
export function playStrength(play, vira) {
  return play.covered ? COVERED_STRENGTH : cardStrength(play.card, vira);
}

// Mão de onze: uma dupla (ou as duas) está com 11, a 1 ponto de fechar a partida.
// Nessa mão ninguém pode pedir truco: a mão aceita já vale 3.
export function isMaoDeOnze(state) {
  return state.score.some((points) => points === WINNING_SCORE - 1);
}

// Só a dupla que está com 11 decide se joga a mão de onze, e qualquer um dos parceiros
// pode decidir (no 2 contra 2, os dois olham as cartas um do outro antes).
export function canDecideEleven(state, player) {
  return state.phase === 'playing' && state.decidingTeam === teamOf(player);
}

export function canAskTruco(state, player) {
  return (
    canPlayCard(state, player) &&
    !isMaoDeOnze(state) &&
    nextValue(state.handValue) !== null &&
    state.lastRaiseTeam !== teamOf(player)
  );
}

// Qualquer jogador da dupla adversária pode responder a um pedido de truco.
export function isAwaitingResponse(state, player) {
  return (
    state.phase === 'playing' &&
    state.truco !== null &&
    teamOf(state.truco.requestedBy) !== teamOf(player)
  );
}

// Correr vale tanto para responder a um pedido de truco quanto na sua vez de jogar
// ("ir pro baralho", quando a mão está ruim). Na escurinha não: ninguém sabe se a mão
// é ruim, e correr no 11 a 11 seria entregar a partida.
// Na mão de onze, antes da primeira carta, só a dupla com 11 pode correr (recusar a mão).
export function canRun(state, player) {
  if (state.escurinha) return false;
  if (state.decidingTeam !== null) return canDecideEleven(state, player);
  return isAwaitingResponse(state, player) || canPlayCard(state, player);
}

export function canRaise(state, player) {
  return isAwaitingResponse(state, player) && nextValue(state.truco.value) !== null;
}

// Decide quem ganhou a mão a partir do resultado das rodadas (por dupla).
// Devolve 0, 1, NOBODY ou null (ainda não dá para saber).
export function resolveHand(results) {
  const [r1, r2, r3] = results;

  if (results.length < 2) return null;

  if (results.length === 2) {
    if (r1 !== TIE && r1 === r2) return r1; // ganhou as duas
    if (r1 === TIE && r2 !== TIE) return r2; // empatou a 1ª, vale a 2ª
    if (r1 !== TIE && r2 === TIE) return r1; // empatou a 2ª, vale a 1ª
    return null; // 1 a 1 ou dois empates: vai para a 3ª
  }

  if (r3 !== TIE) return r3;
  if (r1 !== TIE) return r1; // empatou a 3ª, vale quem ganhou a 1ª
  return NOBODY; // três empates
}

// ---------------------------------------------------------------------------
// Reducer: recebe o estado e uma ação, devolve o próximo estado
// ---------------------------------------------------------------------------

export function gameReducer(state, action) {
  switch (action.type) {
    case 'PLAY_CARD':
      return playCard(state, action.player, action.cardIndex, action.covered === true);
    case 'ASK_TRUCO':
      return askTruco(state, action.player);
    case 'ACCEPT':
      return accept(state, action.player);
    case 'RAISE':
      return raise(state, action.player);
    case 'RUN':
      return run(state, action.player);
    case 'PLAY_ELEVEN':
      return playEleven(state, action.player);
    case 'NEXT_HAND':
      if (state.phase !== 'handOver') return state;
      return dealHand(state, action.deck, nextPlayer(state, state.handStarter));
    // Próxima partida da série: o placar volta a zero, mas as partidas vencidas continuam.
    case 'NEXT_GAME':
      if (state.phase !== 'gameOver' || seriesWinner(state) !== null) return state;
      return startGame(action.deck, state.players, state.handNumber, state.series);
    // Série nova: zera tudo, inclusive as partidas vencidas.
    case 'NEW_GAME':
      return startGame(action.deck, action.players ?? state.players, state.handNumber);
    default:
      return state;
  }
}

// Ações inválidas (fora da vez, carta inexistente...) devolvem o estado sem mudança.

// `covered`: jogar a carta coberta (virada para baixo). Veja canCover.
function playCard(state, player, cardIndex, covered = false) {
  if (!canPlayCard(state, player)) return state;
  if (covered && !canCover(state, player)) return state;
  const card = state.hands[player][cardIndex];
  if (!card) return state;

  const hands = state.hands.map((hand, p) =>
    p === player ? hand.filter((_, i) => i !== cardIndex) : hand,
  );
  // A carta coberta continua no estado (a tela é que não mostra qual é).
  const play = covered ? { player, card, covered: true } : { player, card };
  const table = [...state.table, play];
  const next = { ...state, hands, table, log: [...state.log, { type: 'play', ...play }] };

  if (table.length < state.players) return { ...next, turn: nextPlayer(state, player) };
  return finishTrick(next);
}

function finishTrick(state) {
  const strengths = state.table.map((play) => playStrength(play, state.vira));
  const best = Math.max(...strengths);
  const bestPlays = state.table.filter((_, i) => strengths[i] === best);
  const bestTeams = new Set(bestPlays.map((play) => teamOf(play.player)));

  // Só empata quando as cartas mais fortes são de duplas diferentes.
  // Se o empate é entre parceiros, a dupla ganha a rodada do mesmo jeito.
  // Se as duas duplas jogaram só cartas cobertas, também empata ("cangou").
  const winner = bestTeams.size > 1 ? TIE : teamOf(bestPlays[0].player);
  const winningPlayer = winner === TIE ? null : bestPlays[0].player;

  const tricks = [...state.tricks, { plays: state.table, winner, winningPlayer }];
  const next = {
    ...state,
    tricks,
    table: [],
    // Quem fez a rodada começa a próxima. No empate, começa quem abriu a rodada.
    turn: winningPlayer ?? state.table[0].player,
    log: [...state.log, { type: 'trick', team: winner, player: winningPlayer }],
  };

  const handWinner = resolveHand(tricks.map((trick) => trick.winner));
  return handWinner === null ? next : finishHand(next, handWinner);
}

function finishHand(state, team) {
  const score = [...state.score];
  if (team !== NOBODY) {
    score[team] = Math.min(WINNING_SCORE, score[team] + state.handValue);
  }
  const gameOver = team !== NOBODY && score[team] >= WINNING_SCORE;

  const log = [...state.log, { type: 'hand', team, value: state.handValue }];
  let series = state.series;
  if (gameOver) {
    series = { games: [...series.games, team] };
    log.push({ type: 'game', team });
    if (seriesWins(series)[team] >= GAMES_TO_WIN) log.push({ type: 'series', team });
  }

  return {
    ...state,
    score,
    series,
    truco: null,
    decidingTeam: null,
    handWinner: team,
    phase: gameOver ? 'gameOver' : 'handOver',
    log,
  };
}

function askTruco(state, player) {
  if (!canAskTruco(state, player)) return state;
  const value = nextValue(state.handValue);
  return {
    ...state,
    truco: { requestedBy: player, value },
    log: [...state.log, { type: 'truco', player, value }],
  };
}

function accept(state, player) {
  if (!isAwaitingResponse(state, player)) return state;
  const { value, requestedBy } = state.truco;
  return {
    ...state,
    handValue: value,
    lastRaiseTeam: teamOf(requestedBy),
    truco: null,
    log: [...state.log, { type: 'accept', player, value }],
  };
}

// Aumentar ("seis!") é aceitar o pedido atual e pedir mais em seguida.
function raise(state, player) {
  if (!canRaise(state, player)) return state;
  const value = nextValue(state.truco.value);
  return {
    ...state,
    handValue: state.truco.value,
    truco: { requestedBy: player, value },
    log: [...state.log, { type: 'truco', player, value }],
  };
}

// Mão de onze: a dupla com 11 aceita jogar. A mão passa a valer 3 e a primeira carta sai.
// (Recusar é correr: a mão ainda vale 1, e é esse 1 ponto que o adversário ganha.)
function playEleven(state, player) {
  if (!canDecideEleven(state, player)) return state;
  return {
    ...state,
    handValue: MAO_DE_ONZE_VALUE,
    decidingTeam: null,
    log: [...state.log, { type: 'eleven', player, value: MAO_DE_ONZE_VALUE }],
  };
}

// Quem corre entrega a mão à dupla adversária pelo valor que já estava aceito.
// Se havia um pedido pendente, ele é descartado: correr do truco vale 1, não 3.
// Na mão de onze, correr antes de decidir entrega 1; depois de aceitar, entrega 3.
function run(state, player) {
  if (!canRun(state, player)) return state;
  const next = { ...state, log: [...state.log, { type: 'run', player }] };
  return finishHand(next, otherTeam(teamOf(player)));
}
