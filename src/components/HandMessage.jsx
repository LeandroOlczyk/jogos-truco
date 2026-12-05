import { useState } from 'react';
import { HAND_MESSAGE_DELAY_MS, HAND_MESSAGE_MS } from '../animation.js';
import { MENSAGENS } from '../mensagens.js';
import { sortear } from '../sound/falas.js';

// Frase no meio da mesa no fim de cada mão: comemoração quando você ganha, zoeira quando perde.
// `outcome` é 'vitoria', 'derrota' ou 'empate'.
// O Game usa o número da mão como `key`: a cada mão o componente nasce de novo e sorteia outra frase.
export default function HandMessage({ outcome }) {
  // useState com uma função: o sorteio roda uma vez só, quando o componente aparece,
  // e não a cada renderização (senão a frase trocaria no meio da animação).
  const [text] = useState(() => sortear(MENSAGENS[outcome]));

  // Os tempos vêm do JavaScript (animation.js) para o CSS por variáveis: assim a animação
  // e o timer que distribui a próxima mão nunca ficam diferentes.
  const style = { '--delay': `${HAND_MESSAGE_DELAY_MS}ms`, '--duration': `${HAND_MESSAGE_MS}ms` };

  return (
    <div className={`hand-message ${outcome}`} role="status" style={style}>
      <strong>{text}</strong>
    </div>
  );
}
