import Card from './Card.jsx';

// Um lugar à mesa: o nome do jogador e as cartas na mão dele.
// `position` é 'bottom' (você), 'top', 'left' ou 'right'.
// `timing` vem de dealTiming() (animation.js) e diz quando cada carta chega.
// `shout` é o grito de truco desse jogador (veja useShouts.js), mostrado num balão.
// `covering` marca as suas cartas quando a próxima vai ser jogada coberta.
// `nameHint` aparece ao passar o mouse no nome (o jeito de jogar do bot).
export default function Seat({
  state,
  timing,
  player,
  position,
  name,
  nameHint,
  active,
  shout,
  faceDown,
  covering,
  onPlay,
  disabled,
}) {
  const cards = state.hands[player];
  const sideways = position === 'left' || position === 'right';

  return (
    <section className={`seat seat-${position}${active ? ' active' : ''}${covering ? ' covering' : ''}`}>
      <span className="seat-name" title={nameHint}>
        {name}
      </span>
      {shout && (
        // A chave muda a cada grito, para o balão "explodir" de novo mesmo se for o mesmo jogador.
        <p key={shout.id} className={`shout${shout.value >= 9 ? ' shout-big' : ''}`}>
          {shout.text}
        </p>
      )}
      <div className="hand">
        {cards.map((card, i) => (
          <Card
            // O número da mão na chave faz o React criar cartas novas a cada mão,
            // e é isso que dispara a animação de distribuição (classe "dealt").
            key={`${state.handNumber}-${card.rank}-${card.suit}`}
            card={card}
            vira={state.vira}
            faceDown={faceDown}
            small={sideways}
            className="dealt"
            style={{ '--deal-delay': `${timing.cardDelay(i, player, state.handStarter)}ms` }}
            onClick={onPlay ? () => onPlay(i) : undefined}
            disabled={disabled}
          />
        ))}
      </div>
    </section>
  );
}
