import {
  canAskTruco,
  canRaise,
  canRun,
  isAwaitingResponse,
  nextValue,
  NOBODY,
  VALUE_NAMES,
} from '../engine/game.js';

// Mensagem de status + os botões que fazem sentido no momento.
// `busy` fica true enquanto as cartas estão sendo recolhidas ou distribuídas (animação).
export default function Actions({ state, me, names, teamNames, dispatch, busy, onNextHand, onNewGame }) {
  const send = (type) => () => dispatch({ type, player: me });

  if (state.phase === 'gameOver') {
    return (
      <section className="actions">
        <p className="status">{teamNames[state.handWinner]} venceu a partida!</p>
        <button onClick={onNewGame} disabled={busy}>
          Nova partida
        </button>
      </section>
    );
  }

  if (state.phase === 'handOver') {
    const { handWinner, handValue } = state;
    return (
      <section className="actions">
        <p className="status">
          {handWinner === NOBODY
            ? 'Mão empatada: ninguém pontua.'
            : `${teamNames[handWinner]} fez ${handValue} ponto${handValue > 1 ? 's' : ''}.`}
        </p>
        <button onClick={onNextHand} disabled={busy}>
          Próxima mão
        </button>
      </section>
    );
  }

  if (isAwaitingResponse(state, me)) {
    const { requestedBy, value } = state.truco;
    return (
      <section className="actions">
        <p className="status">
          {names[requestedBy]} pediu {VALUE_NAMES[value]}! O que você faz?
        </p>
        <button onClick={send('ACCEPT')}>Aceitar</button>
        {canRaise(state, me) && (
          <button onClick={send('RAISE')}>Pedir {VALUE_NAMES[nextValue(value)]}</button>
        )}
        <button className="danger" onClick={send('RUN')}>
          Correr
        </button>
      </section>
    );
  }

  let status;
  if (busy) {
    status = 'Embaralhando e distribuindo as cartas…';
  } else if (state.truco) {
    status = `${names[state.truco.requestedBy]} pediu ${VALUE_NAMES[state.truco.value]}. Aguardando resposta…`;
  } else if (state.turn === me) {
    status = 'Sua vez: escolha uma carta.';
  } else {
    status = `Vez de ${names[state.turn]}…`;
  }
  const next = nextValue(state.handValue);

  return (
    <section className="actions">
      <p className="status">{status}</p>
      {next && (
        <button onClick={send('ASK_TRUCO')} disabled={busy || !canAskTruco(state, me)}>
          Pedir {VALUE_NAMES[next]}
        </button>
      )}
      <button
        className="danger"
        onClick={send('RUN')}
        disabled={busy || !canRun(state, me)}
        title={`Desistir da mão: a outra dupla ganha ${state.handValue} ponto${state.handValue > 1 ? 's' : ''}`}
      >
        Correr
      </button>
    </section>
  );
}
