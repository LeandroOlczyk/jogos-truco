import { SERIES_GAMES } from '../engine/game.js';

// Placar por dupla (no 1 contra 1, cada "dupla" é um jogador só).
// O número ganha uma `key` com o próprio valor: quando o placar muda, o React troca o
// <span> por um novo, e a animação CSS "score-bump" roda de novo nele.
export default function Scoreboard({ score, teamNames, gameNumber }) {
  return (
    <section className="scoreboard">
      <h2 className="scoreboard-title">
        Placar <span className="scoreboard-game">Partida {gameNumber} de {SERIES_GAMES}</span>
      </h2>
      {teamNames.map((name, team) => (
        <div key={name} className="score">
          <span className="score-name">{name}</span>
          <span key={score[team]} className={`score-points${score[team] > 0 ? ' bump' : ''}`}>
            {score[team]}
          </span>
        </div>
      ))}
    </section>
  );
}
