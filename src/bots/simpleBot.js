// O bot. Ele joga com regras simples, mas com jeito de gente: mente de vez em quando, olha o
// placar, lembra das cartas que já saíram, empata quando empatar resolve e às vezes esconde a
// carta boa. Quanto ele mente ou arrisca depende do perfil de cada um (veja perfis.js).
//
// Ele só olha as próprias cartas e a mesa, nunca a mão dos outros jogadores
// (state.hands[outro]), senão estaria roubando. A única exceção é a da regra: na mão de onze,
// a dupla com 11 vê as cartas do parceiro.

import { cardStrength, createDeck } from '../engine/cards.js';
import {
  canAskTruco,
  canCover,
  canDecideEleven,
  canPlayCard,
  canRaise,
  isAwaitingResponse,
  nextValue,
  otherTeam,
  playStrength,
  resolveHand,
  teamOf,
  TIE,
  WINNING_SCORE,
} from '../engine/game.js';
import { PERFIL_PADRAO } from './perfis.js';

const MAX_STRENGTH = 13; // zap
const STRONG = 8; // a partir do 2 (2, 3 e as manilhas): veja cardStrength em cards.js

// ---------------------------------------------------------------------------
// O que o bot sabe da própria mão
// ---------------------------------------------------------------------------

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

const sameCard = (a, b) => a.rank === b.rank && a.suit === b.suit;

// Cartas que já não estão em jogo: as da mão do bot, a vira e as das rodadas que já
// terminaram. As cobertas dos outros ele não sabe quais são; as que ele mesmo cobriu, sabe.
// As cartas da rodada atual continuam contando, porque ainda podem ganhar dele.
function deadCards(state, me) {
  const finished = state.tricks.flatMap((trick) => trick.plays);
  const known = finished.filter((play) => !play.covered || play.player === me).map((play) => play.card);
  return [...state.hands[me], state.vira, ...known];
}

// Cartas garantidas: nenhuma carta que ainda pode aparecer ganha delas.
// Com memória, o bot percebe quando o 3 de copas vira a maior porque o zap já saiu.
// Sem memória, só tem essa certeza com o zap na mão.
export function garantidas(state, me, perfil = PERFIL_PADRAO) {
  const { vira } = state;
  const hand = state.hands[me];
  if (!perfil.memoria) return hand.filter((card) => cardStrength(card, vira) === MAX_STRENGTH);
  const dead = deadCards(state, me);
  const alive = createDeck().filter((card) => !dead.some((d) => sameCard(card, d)));
  return hand.filter((card) => alive.every((other) => cardStrength(other, vira) <= cardStrength(card, vira)));
}

// Mão ganha: a próxima rodada que a dupla do bot ganhar fecha a mão, e ele tem uma carta
// garantida para ganhar essa rodada.
function maoGanha(state, me, perfil) {
  const team = teamOf(me);
  const fecha = resolveHand([...state.tricks.map((trick) => trick.winner), team]) === team;
  return fecha && garantidas(state, me, perfil).length > 0;
}

// O placar do ponto de vista do bot. `atras` vai de 0 (empatado ou na frente) a 1 (perdendo
// de 12 a 0): quem está perdendo a partida mente e arrisca mais.
function placar(state, me) {
  const mine = state.score[teamOf(me)];
  const theirs = state.score[otherTeam(teamOf(me))];
  return { theirs, atras: Math.max(0, theirs - mine) / WINNING_SCORE };
}

// ---------------------------------------------------------------------------
// Decisões
// ---------------------------------------------------------------------------

// Mão de onze: joga ou corre? O bot soma as cartas fortes da dupla inteira (no 2 contra 2
// a regra deixa olhar as cartas do parceiro) e joga com 2 fortes no 1 contra 1, ou 3 na dupla.
// Se o adversário ainda está longe (até 8), perder os 3 pontos não entrega a partida:
// aí ele arrisca com uma carta forte a menos. O corajoso arrisca com menos ainda; o medroso
// quer uma a mais. E às vezes ele arrisca com uma a menos, mais ou menos conforme a coragem.
export function decideEleven(state, me, random = Math.random, perfil = PERFIL_PADRAO) {
  const team = teamOf(me);
  const partners = state.hands.map((_, player) => player).filter((player) => teamOf(player) === team);
  const strong = partners.reduce((sum, player) => sum + countStrong(state.hands[player], state.vira), 0);

  let needed = partners.length === 1 ? 2 : 3;
  if (placar(state, me).theirs + 3 < WINNING_SCORE) needed -= 1;
  if (perfil.coragem >= 0.75) needed -= 1;
  if (perfil.coragem <= 0.25) needed += 1;

  const play = strong >= needed || (strong === needed - 1 && random() < 0.1 + perfil.coragem * 0.4);
  return { type: play ? 'PLAY_ELEVEN' : 'RUN', player: me };
}

// Responder a um pedido de truco (ou seis, nove, doze): aumentar, aceitar ou correr.
function respondTruco(state, me, random, perfil) {
  const raise = { type: 'RAISE', player: me };
  const accept = { type: 'ACCEPT', player: me };
  const run = { type: 'RUN', player: me };
  const { value } = state.truco;
  const { theirs, atras } = placar(state, me);
  const strong = strongCards(state, me);

  // Com a mão ganha, não tem o que pensar: aumenta, se ainda der.
  if (maoGanha(state, me, perfil)) return canRaise(state, me) ? raise : accept;

  if (canRaise(state, me)) {
    // Mão boa: aumenta. Quem esconde o jogo (manha) estava esperando justamente esse pedido.
    if (strong >= 2 && random() < 0.55 + perfil.coragem * 0.25 + perfil.manha * 0.2) return raise;
    // Blefe em cima de blefe: aumenta sem ter mão, para o outro correr.
    if (strong < 2 && random() < perfil.blefe * (strong === 1 ? 0.2 : 0.08) * (1 + atras)) return raise;
  }

  // Correr entrega o valor que já estava aceito. Se isso já fecha a partida para o adversário,
  // correr não adianta nada: melhor aceitar e tentar a sorte.
  if (strong >= 2 || theirs + state.handValue >= WINNING_SCORE) return accept;

  // Uma carta forte segura um truco ou um seis. No nove e no doze, só quem tem coragem.
  if (strong === 1) return value <= 6 || random() < perfil.coragem ? accept : run;

  // Sem nada: só paga pra ver quem é corajoso, e mais ainda se estiver perdendo a partida.
  // Se perder esse pedido entrega a partida, pensa duas vezes.
  let chance = perfil.coragem * 0.4 * (1 + atras);
  if (theirs + value >= WINNING_SCORE) chance *= 0.5;
  if (confidence(state, me) > 0.5) chance += 0.3;
  return random() < chance ? accept : run;
}

// Pedir truco (ou seis, nove...) na própria vez?
function wantsTruco(state, me, random, perfil) {
  const strong = strongCards(state, me);

  // Mão ganha: pede quase sempre. O malandro às vezes fica quieto, esperando o outro pedir.
  if (maoGanha(state, me, perfil)) return random() < 0.95 - perfil.manha * 0.5;

  // Mão boa: pede. Na 1ª rodada, quem tem manha segura o pedido para não espantar o adversário.
  if (strong >= 2) return random() < (state.tricks.length === 0 ? 0.85 - perfil.manha * 0.6 : 0.9);

  // Blefe: com uma carta forte só, ou sem nenhuma. Quem está perdendo a partida mente mais;
  // se perder esse truco entrega a partida, mente menos.
  const { theirs, atras } = placar(state, me);
  let chance = perfil.blefe * (strong === 1 ? 0.35 : 0.2);
  chance *= 1 + atras;
  if (theirs + nextValue(state.handValue) >= WINNING_SCORE) chance *= 0.5;
  return random() < chance;
}

// Empatar ("cangar") nunca é pior que perder a rodada, mas gasta uma carta que poderia servir
// depois. O bot empata quando isso fecha a mão para a dupla dele, quando perder a rodada
// perderia a mão, ou, na 1ª rodada, quando ainda sobra uma carta forte para a 2ª, que passa
// a decidir tudo.
function tieHelps(state, me, tie, options) {
  const team = teamOf(me);
  const results = state.tricks.map((trick) => trick.winner);
  const withTie = resolveHand([...results, TIE]);
  const withLoss = resolveHand([...results, otherTeam(team)]);
  if (withTie === team) return true;
  if (withLoss === otherTeam(team) && withTie !== otherTeam(team)) return true;
  if (results.length === 0) return options.some((option) => option !== tie && option.strength >= STRONG);
  return false;
}

// Qual carta jogar (e se vai coberta).
function chooseCard(state, me, random, perfil) {
  const options = state.hands[me]
    .map((card, index) => ({ card, index, strength: cardStrength(card, state.vira) }))
    .sort((a, b) => a.strength - b.strength);
  const weakest = options[0];
  const strongest = options[options.length - 1];
  const playCard = (option, covered = false) => ({
    type: 'PLAY_CARD',
    player: me,
    cardIndex: option.index,
    ...(covered && { covered: true }),
  });

  if (state.table.length === 0) {
    // Abrindo a 1ª rodada com uma carta garantida e outra forte, ele pode guardar a garantida
    // para o fim e abrir com a outra ("esconder o jogo"). Quem tem manha faz isso mais.
    if (state.tricks.length === 0 && options.length === 3) {
      const middle = options[1];
      const guarda = garantidas(state, me, perfil).some((card) => sameCard(card, strongest.card));
      if (guarda && middle.strength >= STRONG && random() < 0.3 + perfil.manha * 0.6) return playCard(middle);
    }
    // Senão, abre com a mais forte.
    return playCard(strongest);
  }

  // playStrength, e não cardStrength: uma carta coberta na mesa vale zero, e o bot não sabe qual é.
  const strengths = state.table.map((play) => playStrength(play, state.vira));
  const best = Math.max(...strengths);
  const rivalHasBest = state.table.some(
    (play, i) => strengths[i] === best && teamOf(play.player) !== teamOf(me),
  );

  // Se o parceiro já está ganhando, não gasta carta boa: descarta a pior.
  // Senão, tenta ganhar com a carta mais fraca que ganha; se nenhuma ganha, empata quando
  // empatar ajuda, ou descarta a pior.
  let choice = weakest;
  if (rivalHasBest) {
    const tie = options.find((option) => option.strength === best);
    choice =
      options.find((option) => option.strength > best) ??
      (tie && tieHelps(state, me, tie, options) ? tie : weakest);
  }

  // Uma carta mais fraca que a melhor da mesa não muda a rodada (ou perde, ou o parceiro já
  // está ganhando). Da 2ª rodada em diante, o bot joga essa carta coberta: o resultado é o
  // mesmo e o adversário fica sem saber o que ele tinha.
  return playCard(choice, choice.strength < best && canCover(state, me));
}

// Devolve a ação que o bot quer fazer agora, ou null se não for a vez dele.
// `perfil` é o jeito de jogar dele (perfis.js); `random` pode ser fixado nos testes.
export function decideBotAction(state, me, random = Math.random, perfil = PERFIL_PADRAO) {
  if (canDecideEleven(state, me)) return decideEleven(state, me, random, perfil);
  if (isAwaitingResponse(state, me)) return respondTruco(state, me, random, perfil);
  if (!canPlayCard(state, me)) return null;

  // Escurinha: as cartas estão viradas e o bot também não sabe o que tem na mão.
  // Joga uma qualquer, no escuro, sem olhar a força (a mesa só mostra depois de jogada).
  if (state.escurinha) {
    return { type: 'PLAY_CARD', player: me, cardIndex: Math.floor(random() * state.hands[me].length) };
  }

  if (canAskTruco(state, me) && wantsTruco(state, me, random, perfil)) return { type: 'ASK_TRUCO', player: me };
  return chooseCard(state, me, random, perfil);
}
