import { WINNING_SCORE } from '../engine/game.js';

// Placar por dupla (no 1 contra 1, cada "dupla" é um jogador só).
export default function Scoreboard({ score, teamNames, handValue }) {
  return (
    <section className="scoreboard">
      <h2 className="scoreboard-title">Placar</h2>
      {teamNames.map((name, team) => (
        <div key={name} className="score">
          <span className="score-name">{name}</span>
          <span className="score-points">{score[team]}</span>
        </div>
      ))}
      <div className="score meta">
        <span>Até {WINNING_SCORE}</span>
        <span>Mão valendo {handValue}</span>
      </div>
    </section>
  );
}
