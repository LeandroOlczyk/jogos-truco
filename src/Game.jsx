import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { COLLECT_MS, DEFAULT_DEAL_MS, dealTiming, HAND_MESSAGE_DELAY_MS, HAND_MESSAGE_MS } from './animation.js';
import { sortearBots } from './bots/perfis.js';
import { decideBotAction } from './bots/simpleBot.js';
import Actions from './components/Actions.jsx';
import GameOverBanner from './components/GameOverBanner.jsx';
import HandMessage from './components/HandMessage.jsx';
import Scoreboard from './components/Scoreboard.jsx';
import Seat from './components/Seat.jsx';
import SeriesCounter from './components/SeriesCounter.jsx';
import Table from './components/Table.jsx';
import ThemePicker from './components/ThemePicker.jsx';
import { createDeck, shuffle } from './engine/cards.js';
import {
  canCover,
  canDecideEleven,
  canPlayCard,
  createGame,
  gameReducer,
  isAwaitingResponse,
  NOBODY,
  seriesWinner,
  teamOf,
} from './engine/game.js';
import { playSound, soundDuration } from './sound/sounds.js';
import { useGameSounds } from './sound/useGameSounds.js';
import { useShouts } from './sound/useShouts.js';

const HUMAN = 0;

// Onde cada jogador senta, na ordem da vez. Com 4, o parceiro fica à sua frente.
const SEATS = { 2: ['bottom', 'top'], 4: ['bottom', 'right', 'top', 'left'] };
// Os bots (nome e jeito de jogar, em src/bots/perfis.js) são sorteados a cada jogo começado do zero.
// Com 4, a ordem da vez é: você, rival da direita, parceiro (à sua frente), rival da esquerda.
// Você é o jogador 0 (HUMAN) e não tem perfil: só o nome.
const seatPlayers = (bots) => [{ nome: 'Você' }, ...bots];
const buildTeamNames = (players, names) => (players === 2 ? names : ['Sua dupla', 'Dupla rival']);
// Nos copos da melhor de 3 cabe pouco texto: só quem ganhou, do seu ponto de vista.
const SERIES_LABELS = { 2: ['Você', 'Ele'], 4: ['Nós', 'Eles'] };

const BOT_DELAY_MS = 900;
const AFTER_TRICK_DELAY_MS = 1600; // tempo para ver quem ganhou a rodada
const ANSWER_TRUCO_DELAY_MS = 1800; // dá tempo de ouvir o grito e ler o balão antes da resposta
const NEXT_GAME_DELAY_MS = 6000; // quanto tempo o letreiro de fim de partida fica na mesa

// O embaralhamento fica fora do reducer, porque o reducer precisa ser puro.
const newDeck = () => shuffle(createDeck());

export default function Game({ players, theme, onThemeChange, onExit }) {
  const [state, dispatch] = useReducer(gameReducer, players, (n) => createGame(newDeck(), n));
  const [muted, setMuted] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [bots, setBots] = useState(() => sortearBots(players - 1));

  // A distribuição dura o mesmo tempo que o som de embaralhar (lido do arquivo de áudio).
  // Recalcula a cada mão: na primeira, o som pode ainda não ter terminado de carregar.
  const timing = useMemo(
    () => dealTiming(players, soundDuration('shuffle', DEFAULT_DEAL_MS)),
    [players, state.handNumber],
  );

  // Enquanto as cartas estão chegando, ninguém joga: nem você, nem os bots.
  const [dealtHand, setDealtHand] = useState(0);
  const dealing = dealtHand !== state.handNumber;
  useEffect(() => {
    const timer = setTimeout(() => setDealtHand(state.handNumber), timing.totalMs);
    return () => clearTimeout(timer);
  }, [state.handNumber, timing]);

  const seats = SEATS[players];
  // Cada bot joga do seu jeito (src/bots/perfis.js): uns mentem mais, outros arriscam mais.
  const perfis = seatPlayers(bots);
  const names = perfis.map((jogador) => jogador.nome);
  const teams = buildTeamNames(players, names);

  useGameSounds(state.log, HUMAN, muted);

  // useRef guarda uma referência ao elemento <main> da mesa, que treme a cada murro.
  const boardRef = useRef(null);
  const shout = useShouts(state.log, HUMAN, muted, boardRef);
  const shoutOf = (player) => (shout?.player === player ? shout : null);

  // Toda vez que o estado muda, perguntamos aos bots se algum quer agir.
  // O cleanup cancela o timer se o estado mudar antes de ele disparar.
  useEffect(() => {
    if (collecting || dealing) return;
    const action = nextBotAction(state, perfis);
    if (!action) return;
    const timer = setTimeout(() => dispatch(action), botDelay(state, perfis[action.player]));
    return () => clearTimeout(timer);
  }, [state, collecting, dealing]);

  // Fim da mão: primeiro as cartas voam para fora da tela (classe "collecting"),
  // depois a nova mão é distribuída. As cartas novas entram com a animação "dealt".
  function collectThen(action) {
    setCollecting(true);
    if (!muted) playSound('collect');
    setTimeout(() => {
      dispatch({ ...action, deck: newDeck() });
      setCollecting(false);
    }, COLLECT_MS);
  }

  // Fim de uma partida (alguém chegou a 12) sem fim da melhor de 3: depois de alguns
  // segundos de comemoração, a próxima partida começa sozinha (ou antes, pelo botão).
  // Se o botão for clicado, `collecting` vira true, waitingNextGame vira false e o
  // cleanup cancela este timer: a partida não é pulada duas vezes.
  const seriesOver = seriesWinner(state) !== null;
  const waitingNextGame = state.phase === 'gameOver' && !seriesOver && !collecting;
  useEffect(() => {
    if (!waitingNextGame) return;
    const timer = setTimeout(() => collectThen({ type: 'NEXT_GAME' }), NEXT_GAME_DELAY_MS);
    return () => clearTimeout(timer);
  }, [waitingNextGame]);

  // Fim da mão: aparece a frase no meio da mesa (HandMessage) e, quando ela some, as cartas
  // são recolhidas e a próxima mão é distribuída sozinha, sem botão de "Próxima mão".
  // Quando `collecting` vira true, handEnded vira false e a frase sai da tela.
  const handEnded = state.phase === 'handOver' && !collecting;
  useEffect(() => {
    if (!handEnded) return;
    const timer = setTimeout(() => collectThen({ type: 'NEXT_HAND' }), HAND_MESSAGE_DELAY_MS + HAND_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [handEnded]);

  const isActive = (player) => canPlayCard(state, player);

  // "Jogar coberta": o botão arma a próxima carta que você clicar. Fica armado só na rodada em
  // que foi clicado (a chave junta a mão e a rodada), então nunca sobra para a rodada seguinte.
  const roundKey = `${state.handNumber}:${state.tricks.length}`;
  const [coverRound, setCoverRound] = useState(null);
  const covering = coverRound === roundKey && canCover(state, HUMAN);
  const toggleCover = () => setCoverRound(covering ? null : roundKey);
  function playMyCard(cardIndex) {
    dispatch({ type: 'PLAY_CARD', player: HUMAN, cardIndex, covered: covering });
    setCoverRound(null);
  }

  // Mão de onze com a sua dupla em 11: a regra deixa olhar as cartas do parceiro antes de decidir.
  // Elas aparecem depois de distribuídas e voltam a ficar viradas assim que você decide.
  const showPartnerCards = canDecideEleven(state, HUMAN) && !dealing && !collecting;

  return (
    <div className="game">
      <main ref={boardRef} className={`board players-${players}${collecting ? ' collecting' : ''}`}>
        {seats.map((position, player) =>
          player === HUMAN ? null : (
            <Seat
              key={position}
              state={state}
              timing={timing}
              player={player}
              position={position}
              name={names[player]}
              nameHint={perfis[player].jeito}
              active={isActive(player)}
              shout={shoutOf(player)}
              faceDown={!(showPartnerCards && teamOf(player) === teamOf(HUMAN))}
            />
          ),
        )}

        <Table state={state} timing={timing} seats={seats} myTeam={teamOf(HUMAN)} />

        <Seat
          state={state}
          timing={timing}
          player={HUMAN}
          position="bottom"
          name={names[HUMAN]}
          active={isActive(HUMAN)}
          shout={shoutOf(HUMAN)}
          faceDown={state.escurinha} // na escurinha (11 a 11) nem você vê as suas cartas
          covering={covering}
          disabled={!canPlayCard(state, HUMAN) || collecting || dealing}
          onPlay={playMyCard}
        />

        <Actions
          state={state}
          me={HUMAN}
          names={names}
          teamNames={teams}
          dispatch={dispatch}
          busy={collecting || dealing}
          covering={covering}
          onToggleCover={toggleCover}
          onNextGame={() => collectThen({ type: 'NEXT_GAME' })}
          onNewGame={() => {
            setBots(sortearBots(players - 1)); // jogo novo, adversários novos
            collectThen({ type: 'NEW_GAME' });
          }}
        />

        {handEnded && <HandMessage key={state.handNumber} outcome={handOutcome(state.handWinner, teamOf(HUMAN))} />}

        {state.phase === 'gameOver' && !collecting && (
          <GameOverBanner state={state} teamNames={teams} myTeam={teamOf(HUMAN)} />
        )}
      </main>

      <aside className="sidebar">
        <div className="toolbar">
          <button className="tool" onClick={onExit}>
            ☰ Menu
          </button>
          <button
            className="tool mute"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Ligar som' : 'Desligar som'}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
        <ThemePicker theme={theme} onChange={onThemeChange} />
        <Scoreboard
          score={state.score}
          teamNames={teams}
          gameNumber={state.series.games.length + (state.phase === 'gameOver' ? 0 : 1)}
        />
        {/* Copos de cerveja da melhor de 3, logo abaixo do placar */}
        <SeriesCounter games={state.series.games} labels={SERIES_LABELS[players]} myTeam={teamOf(HUMAN)} />
      </aside>
    </div>
  );
}

// A mão foi boa ou ruim para você? (com 4 jogadores, para a sua dupla)
function handOutcome(winner, myTeam) {
  if (winner === NOBODY) return 'empate';
  return winner === myTeam ? 'vitoria' : 'derrota';
}

// Procura o primeiro bot que tem algo a fazer agora. Cada um decide com o seu perfil.
function nextBotAction(state, perfis) {
  for (let player = 0; player < state.players; player++) {
    if (player === HUMAN) continue;
    // Quando a sua dupla precisa responder a um truco, ou decidir se joga a mão de onze,
    // quem decide é você, não o parceiro.
    if (teamOf(player) === teamOf(HUMAN) && (isAwaitingResponse(state, player) || canDecideEleven(state, player))) {
      continue;
    }
    const action = decideBotAction(state, player, Math.random, perfis[player]);
    if (action) return action;
  }
  return null;
}

// Quanto tempo o bot "pensa" antes de agir (a espera da distribuição já foi feita antes).
// Cada bot tem o seu ritmo (perfil.ritmo) e, como gente, nunca demora sempre o mesmo tanto.
// Depois de um grito ou do fim de uma rodada, nem o mais apressado responde antes do tempo de
// ouvir o grito e ver quem ganhou: ali o ritmo só serve para deixar o bot mais lento.
function botDelay(state, perfil) {
  const answering = state.truco || state.decidingTeam !== null;
  const trickJustEnded = state.table.length === 0 && state.tricks.length > 0;
  if (answering || trickJustEnded) {
    const base = answering ? ANSWER_TRUCO_DELAY_MS : AFTER_TRICK_DELAY_MS;
    return base * Math.max(1, perfil.ritmo) * (1 + Math.random() * 0.3);
  }
  return BOT_DELAY_MS * perfil.ritmo * (0.8 + Math.random() * 0.4);
}
