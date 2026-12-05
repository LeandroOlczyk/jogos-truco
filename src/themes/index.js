import { useEffect, useState } from 'react';
import { CARD_SETS } from '../cardSets.js';

// Cada tema muda o fundo, a mesa e o baralho.
// As cores e superfícies ficam em themes.css; os desenhos, nas pastas de cada tema.
export const THEMES = [
  {
    id: 'vegas',
    name: 'Vegas Cassino',
    description: 'Feltro verde clássico de cassino',
    cards: CARD_SETS.classico,
  },
  {
    id: 'rock',
    name: 'Motorcycle Club',
    description: 'Garagem de motoclube: couro, chapa de aço e neon',
    cards: CARD_SETS.dourado, // baralho preto com dourado
  },
  {
    id: 'boteco',
    name: 'Boteco do Zé',
    description: 'Mesa de madeira manchada e baralho espanhol',
    cards: CARD_SETS.espanhol, // baralho espanhol: oros, copas, espadas e bastos
  },
  {
    id: 'natal',
    name: 'Natal',
    description: 'Veludo vermelho, neve caindo e baralho natalino',
    cards: CARD_SETS.natal, // Papai Noel, Mamãe Noel e quebra-nozes; verso com árvore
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
