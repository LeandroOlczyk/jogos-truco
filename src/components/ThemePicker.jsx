import { useEffect, useRef, useState } from 'react';
import { getTheme, THEMES } from '../themes/index.js';

// Botão que abre a lista de temas.
export default function ThemePicker({ theme, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Fecha a lista ao clicar em qualquer lugar fora dela.
  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (event) => {
      if (!ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeIfOutside);
    return () => document.removeEventListener('pointerdown', closeIfOutside);
  }, [open]);

  return (
    <div className="theme-picker" ref={ref}>
      <button
        className="tool"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        🎨 <span className="theme-label">Tema: </span>{getTheme(theme).name}
      </button>
      {open && (
        <ul className="theme-list" role="listbox" aria-label="Tema da mesa">
          {THEMES.map((option) => (
            <li key={option.id}>
              <button
                role="option"
                aria-selected={option.id === theme}
                onClick={() => {
                  onChange(option.id);
                  setOpen(false);
                }}
              >
                <strong>{option.name}</strong>
                <span>{option.description}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
