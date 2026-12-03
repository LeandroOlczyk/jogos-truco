import { THEMES } from '../themes/index.js';

// Tela inicial: escolhe quantas pessoas vão jogar e o tema da mesa.
export default function Menu({ theme, onThemeChange, onStart }) {
  return (
    <main className="menu">
      <h1 className="menu-title">Truco</h1>
      <p className="menu-subtitle">Truco Paulista · partida até 12 pontos</p>

      <h2 className="menu-heading">Quantas pessoas vão jogar?</h2>
      <div className="menu-modes">
        <button onClick={() => onStart(2)}>
          <strong>2 jogadores</strong>
          <span>Você contra o bot</span>
        </button>
        <button onClick={() => onStart(4)}>
          <strong>4 jogadores</strong>
          <span>Você e um parceiro contra dois bots</span>
        </button>
      </div>

      <h2 className="menu-heading">Tema da mesa</h2>
      <div className="menu-themes" role="radiogroup" aria-label="Tema da mesa">
        {THEMES.map((option) => (
          <button
            key={option.id}
            role="radio"
            aria-checked={option.id === theme}
            className={option.id === theme ? 'selected' : ''}
            onClick={() => onThemeChange(option.id)}
          >
            <strong>{option.name}</strong>
            <span>{option.description}</span>
          </button>
        ))}
      </div>
    </main>
  );
}
