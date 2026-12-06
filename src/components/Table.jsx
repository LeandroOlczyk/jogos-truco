import { useContext } from 'react';
import { rankName } from '../cardSets.js';
import { getManilhaRank } from '../engine/cards.js';
import { TIE } from '../engine/game.js';
import Card, { CardSetContext } from './Card.jsx';

const ORDINALS = ['1ª', '2ª', '3ª'];

// O centro da mesa: o monte com a vira, as cartas jogadas na frente de cada
// jogador e as bolinhas com o resultado de cada rodada.
export default function Table({ state, timing, seats, myTeam }) {
  const cardSet = useContext(CardSetContext);
  // Enquanto ninguém abriu a rodada seguinte, a última rodada continua visível.
  const inProgress = state.table.length > 0;
  const shown = inProgress ? { plays: state.table, winningPlayer: null } : state.tricks.at(-1);
  const finished = !inProgress && shown !== undefined;

  return (
    <section className="table">
      {/* A chave muda a cada mão, para o monte e a vira também serem distribuídos de novo. */}
      <div className="deck" key={state.handNumber}>
        <div className="pile">
          {[0, 1, 2].map((i) => (
            <Card key={i} faceDown className="dealt" />
          ))}
        </div>
        <Card
          card={state.vira}
          small
          className="dealt vira-card"
          style={{ '--deal-delay': `${timing.viraDelay}ms` }}
        />
        {/* A manilha só aparece depois que a vira pousa na mesa. */}
        <span className="label" style={{ '--deal-delay': `${timing.viraDelay + 450}ms` }}>
          Manilha: {rankName(cardSet, getManilhaRank(state.vira))}
        </span>
      </div>

      {seats.map((position, player) => {
        const play = shown?.plays.find((p) => p.player === player);
        let status = '';
        if (finished && shown.winningPlayer !== null) {
          status = player === shown.winningPlayer ? ' winner' : ' loser';
        }
        return (
          <div key={position} className={`slot slot-${position}`}>
            {play && (
              <Card
                key={`${state.handNumber}-${play.card.rank}-${play.card.suit}`}
                card={play.card}
                vira={state.vira}
                faceDown={play.covered} // carta coberta: ninguém vê qual é, nem você
                small
                className={`played${status}`}
              />
            )}
          </div>
        );
      })}

      <ol className="trick-pills" aria-label="Rodadas desta mão">
        {ORDINALS.map((ordinal, i) => {
          const winner = state.tricks[i]?.winner;
          let result = 'pending';
          let text = 'ainda não jogada';
          if (winner === TIE) [result, text] = ['tie', 'empatou'];
          else if (winner === myTeam) [result, text] = ['win', 'ganhamos'];
          else if (winner !== undefined) [result, text] = ['loss', 'perdemos'];
          return <li key={ordinal} className={`pill ${result}`} title={`${ordinal} rodada: ${text}`} />;
        })}
      </ol>
    </section>
  );
}
