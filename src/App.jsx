import { useEffect, useState } from 'react';
import Game from './Game.jsx';
import { CardSetContext, preloadCardImages } from './components/Card.jsx';
import Menu from './components/Menu.jsx';
import { getTheme, useTheme } from './themes/index.js';

// Alterna entre o menu inicial e a partida.
export default function App() {
  const [theme, setTheme] = useTheme();
  const [players, setPlayers] = useState(null); // null = mostrando o menu
  const cardSet = getTheme(theme).cards;

  // Ao trocar de tema, já baixa as imagens do baralho dele.
  useEffect(() => preloadCardImages(cardSet), [cardSet]);

  return (
    <CardSetContext value={cardSet}>
      {players === null ? (
        <Menu theme={theme} onThemeChange={setTheme} onStart={setPlayers} />
      ) : (
        <Game
          players={players}
          theme={theme}
          onThemeChange={setTheme}
          onExit={() => {
            if (window.confirm('Abandonar a partida e voltar ao menu?')) setPlayers(null);
          }}
        />
      )}
    </CardSetContext>
  );
}
