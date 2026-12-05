import {
  canAskTruco,
  canRaise,
  canRun,
  isAwaitingResponse,
  isMaoDeOnze,
  nextValue,
  otherTeam,
  seriesWinner,
  teamOf,
  VALUE_NAMES,
} from '../engine/game.js';

// Mensagem de status + os botões que fazem sentido no momento.
// `busy` fica true enquanto as cartas estão sendo recolhidas ou distribuídas (animação).
export default function Actions({ state, me, names, teamNames, dispatch, busy, onNextGame, onNewGame }) {
  const send = (type) => () => dispatch({ type, player: me });

  if (state.phase === 'gameOver') {
    const champion = seriesWinner(state);
    return (
      <section className="actions">
        <p className="status">
          {champion === null
            ? `${teamNames[state.handWinner]} venceu a ${state.series.games.length}ª partida! A próxima começa em instantes…`
            : `${teamNames[champion]} venceu a melhor de 3!`}
        </p>
        {champion === null ? (
          <button onClick={onNextGame} disabled={busy}>
            Próxima partida
          </button>
        ) : (
          <button onClick={onNewGame} disabled={busy}>
            Jogar outra melhor de 3
          </button>
        )}
      </section>
    );
  }

  // Fim da mão: quem fala é a frase no meio da mesa (HandMessage) e a próxima mão vem sozinha.
  // A seção continua aqui, invisível e do mesmo tamanho (uma linha de texto e uma de botão),
  // para a mesa não encolher e depois crescer de novo, fazendo as cartas pularem.
  if (state.phase === 'handOver') {
    return (
      <section className="actions placeholder" aria-hidden="true">
        <p className="status">&nbsp;</p>
        <button tabIndex={-1}>&nbsp;</button>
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
    status = state.escurinha ? 'Sua vez: escolha uma carta, no escuro.' : 'Sua vez: escolha uma carta.';
  } else {
    status = `Vez de ${names[state.turn]}…`;
  }
  const next = nextValue(state.handValue);
  // Regra do truco: quem pediu (ou aumentou) por último não pode aumentar de novo;
  // a vez de aumentar é da outra dupla. Explicamos isso em vez de só bloquear o botão.
  const myTeam = teamOf(me);
  const blockedByRule = next && !state.truco && state.lastRaiseTeam === myTeam;
  const blockedHint = `${teamNames[myTeam]} pediu por último: agora só ${teamNames[otherTeam(myTeam)]} pode pedir ${VALUE_NAMES[next]}.`;
  // Regras do fim da partida, que valem a mão inteira: avisamos o tempo todo, até na distribuição.
  let ruleHint = null;
  if (state.escurinha) {
    ruleHint = 'Escurinha! 11 a 11: ninguém vê as cartas, e quem ganhar a mão leva a partida.';
  } else if (isMaoDeOnze(state)) {
    ruleHint = 'Mão de onze: ninguém pode pedir truco.';
  }

  return (
    <section className="actions">
      <p className="status">{status}</p>
      {next && (
        <button
          onClick={send('ASK_TRUCO')}
          disabled={busy || !canAskTruco(state, me)}
          title={ruleHint ?? (blockedByRule ? blockedHint : undefined)}
        >
          Pedir {VALUE_NAMES[next]}
        </button>
      )}
      <button
        className="danger"
        onClick={send('RUN')}
        disabled={busy || !canRun(state, me)}
        title={
          state.escurinha
            ? 'Na escurinha ninguém corre.'
            : `Desistir da mão: a outra dupla ganha ${state.handValue} ponto${state.handValue > 1 ? 's' : ''}`
        }
      >
        Correr
      </button>
      {ruleHint ? (
        <p className="hint rule">{ruleHint}</p>
      ) : (
        blockedByRule && !busy && <p className="hint">{blockedHint}</p>
      )}
    </section>
  );
}
