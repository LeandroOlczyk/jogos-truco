import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { COLLECT_MS, DEFAULT_DEAL_MS, dealTiming } from './animation.js';
import { decideBotAction } from './bots/simpleBot.js';
import Actions from './components/Actions.jsx';
import Scoreboard from './components/Scoreboard.jsx';
import Seat from './components/Seat.jsx';
import Table from './components/Table.jsx';
import ThemePicker from './components/ThemePicker.jsx';
import { createDeck, shuffle } from './engine/cards.js';
import { canPlayCard, createGame, gameReducer, isAwaitingResponse, teamOf } from './engine/game.js';
import { playSound, soundDuration } from './sound/sounds.js';
import { useGameSounds } from './sound/useGameSounds.js';
import { useShouts } from './sound/useShouts.js';
import { getTheme } from './themes/index.js';

const HUMAN = 0;

// Onde cada jogador senta, na ordem da vez. Com 4, o parceiro fica à sua frente.
const SEATS = { 2: ['bottom', 'top'], 4: ['bottom', 'right', 'top', 'left'] };
const PLAYER_NAMES = { 2: ['Você', 'Bot'], 4: ['Você', 'Rival 1', 'Parceiro', 'Rival 2'] };
const TEAM_NAMES = { 2: ['Você', 'Bot'], 4: ['Sua dupla', 'Dupla rival'] };

const BOT_DELAY_MS = 900;
const AFTER_TRICK_DELAY_MS = 1600; // tempo para ver quem ganhou a rodada
const ANSWER_TRUCO_DELAY_MS = 2600; // deixa o grito do truco terminar antes da resposta

// O embaralhamento fica fora do reducer, porque o reducer precisa ser puro.
const newDeck = () => shuffle(createDeck());

export default function Game({ players, theme, onThemeChange, onExit }) {
  const [state, dispatch] = useReducer(gameReducer, players, (n) => createGame(newDeck(), n));
  const [muted, setMuted] = useState(false);
  const [collecting, setCollecting] = useState(false);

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
  const names = PLAYER_NAMES[players];
  const teamNames = TEAM_NAMES[players];

  useGameSounds(state.log, HUMAN, muted);

  // useRef guarda uma referência ao elemento <main> da mesa, que treme a cada murro.
  const boardRef = useRef(null);
  const shout = useShouts(state.log, muted, boardRef);
  const shoutOf = (player) => (shout?.player === player ? shout : null);

  // Toda vez que o estado muda, perguntamos aos bots se algum quer agir.
  // O cleanup cancela o timer se o estado mudar antes de ele disparar.
  useEffect(() => {
    if (collecting || dealing) return;
    const action = nextBotAction(state);
    if (!action) return;
    const timer = setTimeout(() => dispatch(action), botDelay(state));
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

  const isActive = (player) => state.phase === 'playing' && !state.truco && state.turn === player;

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
              active={isActive(player)}
              shout={shoutOf(player)}
              faceDown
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
          disabled={!canPlayCard(state, HUMAN) || collecting || dealing}
          onPlay={(cardIndex) => dispatch({ type: 'PLAY_CARD', player: HUMAN, cardIndex })}
        />

        <Actions
          state={state}
          me={HUMAN}
          names={names}
          teamNames={teamNames}
          dispatch={dispatch}
          busy={collecting || dealing}
          onNextHand={() => collectThen({ type: 'NEXT_HAND' })}
          onNewGame={() => collectThen({ type: 'NEW_GAME' })}
        />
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
        <Scoreboard score={state.score} teamNames={teamNames} handValue={state.handValue} />
        {/* Decoração do tema (src/themes/<tema>/acessorios.svg) */}
        <img className="props" src={getTheme(theme).props} alt="" aria-hidden="true" />
      </aside>
    </div>
  );
}

// Procura o primeiro bot que tem algo a fazer agora.
function nextBotAction(state) {
  for (let player = 0; player < state.players; player++) {
    if (player === HUMAN) continue;
    // Quando a sua dupla precisa responder a um truco, quem decide é você, não o parceiro.
    if (teamOf(player) === teamOf(HUMAN) && isAwaitingResponse(state, player)) continue;
    const action = decideBotAction(state, player);
    if (action) return action;
  }
  return null;
}

// Quanto tempo o bot "pensa" antes de agir (a espera da distribuição já foi feita antes).
function botDelay(state) {
  if (state.truco) return ANSWER_TRUCO_DELAY_MS;
  const trickJustEnded = state.table.length === 0 && state.tricks.length > 0;
  return trickJustEnded ? AFTER_TRICK_DELAY_MS : BOT_DELAY_MS;
}
