import { createContext, useContext } from 'react';
import { CARD_SETS, cardName } from '../cardSets.js';
import { createDeck, isManilha } from '../engine/cards.js';

export const SUIT_SYMBOLS = { ouros: '♦', espadas: '♠', copas: '♥', paus: '♣' };

// Baralho em uso (cada tema escolhe o seu; veja cardSets.js e themes/index.js).
// Um Context deixa qualquer componente ler esse valor sem recebê-lo por props,
// não importa quantos componentes existam entre ele e o App.
export const CardSetContext = createContext(CARD_SETS.classico);

// As imagens ficam em public/cards/ (veja public/cards/LICENSE.txt).
const backImage = (set) => `${set.folder}/verso.svg`;
const cardImage = (set, card) => `${set.folder}/${card.rank}-${card.suit}.${set.ext ?? 'webp'}`;

// Baixa todas as imagens de um baralho, para as cartas não "piscarem"
// na primeira vez que aparecem na mesa.
export function preloadCardImages(set) {
  for (const src of [backImage(set), ...createDeck().map((card) => cardImage(set, card))]) {
    new Image().src = src;
  }
}

// Mostra uma carta. Se receber `onClick`, vira um botão clicável.
// `className` e `style` permitem acrescentar animações (veja styles.css).
export default function Card({
  card,
  vira,
  faceDown = false,
  small = false,
  onClick,
  disabled,
  className = '',
  style,
}) {
  const set = useContext(CardSetContext);
  const classes = ['card', className];
  if (small) classes.push('small');
  if (!faceDown && vira && isManilha(card, vira)) classes.push('manilha');

  const label = faceDown ? 'Carta virada' : cardName(set, card);
  const src = faceDown ? backImage(set) : cardImage(set, card);
  const image = <img src={src} alt="" draggable={false} />;
  const props = { className: classes.join(' ').trim(), style, 'aria-label': label };

  if (onClick) {
    return (
      <button {...props} onClick={onClick} disabled={disabled}>
        {image}
      </button>
    );
  }
  return (
    <div {...props} role="img">
      {image}
    </div>
  );
}
