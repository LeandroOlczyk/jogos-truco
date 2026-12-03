import { useEffect, useState } from 'react';
import { CARD_SETS } from '../cardSets.js';
import vegasProps from './vegas/acessorios.svg';
import rockProps from './rock/acessorios.svg';
import botecoProps from './boteco/acessorios.svg';

// Cada tema muda o fundo, a mesa, os objetos ao lado do placar e o baralho.
// As cores e superfícies ficam em themes.css; os desenhos, nas pastas de cada tema.
export const THEMES = [
  {
    id: 'vegas',
    name: 'Vegas Cassino',
    description: 'Feltro verde clássico, fichas de pôquer e whisky',
    props: vegasProps,
    cards: CARD_SETS.classico,
  },
  {
    id: 'rock',
    name: 'Rock Bar',
    description: 'Mesa preta com caveira, cerveja e punk rock',
    props: rockProps,
    cards: CARD_SETS.dourado, // baralho preto com dourado
  },
  {
    id: 'boteco',
    name: 'Boteco do Zé',
    description: 'Mesa de madeira manchada, cinzeiro sujo e cigarro aceso',
    props: botecoProps,
    cards: CARD_SETS.espanhol, // baralho espanhol: oros, copas, espadas e bastos
  },
];

const STORAGE_KEY = 'truco:tema';

export function getTheme(id) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

// Guarda o tema escolhido no navegador (localStorage) e aplica no <html data-theme="...">,
// que é o que o CSS usa para trocar as cores.
export function useTheme() {
  const [theme, setTheme] = useState(() => getTheme(localStorage.getItem(STORAGE_KEY)).id);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  return [theme, setTheme];
}
