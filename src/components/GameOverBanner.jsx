import { seriesWinner } from '../engine/game.js';

// Letreiro que aparece no meio da mesa quando alguém chega a 12 pontos.
// No fim da melhor de 3 ele vira a tela de campeão (com confete, se foi você).
export default function GameOverBanner({ state, teamNames, myTeam }) {
  const champion = seriesWinner(state);
  const team = champion ?? state.handWinner;
  const gameNumber = state.series.games.length;
  const iWon = team === myTeam;
  // "Bot é campeão", mas "Sua dupla é campeã"
  const championWord = teamNames[team].toLowerCase().includes('dupla') ? 'campeã' : 'campeão';

  return (
    <div className={`game-over${champion !== null ? ' champion' : ''}${iWon ? ' won' : ' lost'}`} role="status">
      {champion !== null && iWon && <Confetti />}
      <div className="game-over-card">
        <span className="game-over-kicker">{champion === null ? `Fim da ${gameNumber}ª partida` : 'Fim da melhor de 3'}</span>
        <strong className="game-over-title">
          {champion === null ? `${teamNames[team]} venceu a partida!` : `${teamNames[team]} é ${championWord}!`}
        </strong>
        <span className="game-over-score">
          {state.score[0]} × {state.score[1]}
        </span>
      </div>
    </div>
  );
}

// Confete caindo: 40 papeizinhos com posição, cor, atraso e giro diferentes.
// Os valores saem do índice (e não de Math.random) para não mudarem a cada renderização.
function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => (
        <span
          key={i}
          style={{
            '--x': `${(i * 37) % 100}%`,
            '--delay': `${((i * 53) % 20) / 10}s`,
            '--hue': (i * 47) % 360,
            '--spin': `${((i * 71) % 2 ? 1 : -1) * (360 + ((i * 29) % 360))}deg`,
          }}
        />
      ))}
    </div>
  );
}
