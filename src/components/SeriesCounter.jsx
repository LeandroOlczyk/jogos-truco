import { useId } from 'react';
import { SERIES_GAMES } from '../engine/game.js';

// Contador da melhor de 3: um copo de cerveja para cada partida.
// Os copos começam cheios; quando uma partida termina, o copo dela é bebido (fica vazio)
// e embaixo aparece quem venceu.
// `labels` = [rótulo da dupla 0, rótulo da dupla 1], ex.: ['Você', 'Ele'].
export default function SeriesCounter({ games, labels, myTeam }) {
  return (
    <section className="series" aria-label="Melhor de 3">
      <h2 className="series-title">Melhor de 3</h2>
      <ol className="glasses">
        {Array.from({ length: SERIES_GAMES }, (_, i) => {
          const winner = games[i];
          const done = winner !== undefined;
          let className = 'glass';
          if (done) className += winner === myTeam ? ' drunk won' : ' drunk lost';
          else if (i === games.length) className += ' current';
          return (
            <li key={i} className={className} title={done ? `${i + 1}ª partida: ${labels[winner]}` : `${i + 1}ª partida`}>
              <BeerGlass />
              <span className="glass-label">{done ? labels[winner] : `${i + 1}ª`}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// Copo de chope em SVG. A cerveja e a espuma ficam juntas no grupo .beer; quando o <li>
// ganha a classe "drunk", o CSS desce esse grupo para baixo do fundo do copo (o clipPath
// esconde o que sai do vidro) e mostra as marcas de espuma (.lacing) que ficam na parede.
function BeerGlass() {
  // useId() gera ids únicos: há 3 copos na tela e cada um precisa do seu clipPath e gradiente.
  const id = useId();
  return (
    <svg viewBox="0 0 40 56" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-dentro`}>
          <path d="M6.3 6.5 L10.4 46 L29.6 46 L33.7 6.5 Z" />
        </clipPath>
        <linearGradient id={`${id}-cerveja`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd45c" />
          <stop offset="0.55" stopColor="#f0a821" />
          <stop offset="1" stopColor="#c5720c" />
        </linearGradient>
      </defs>
      <ellipse cx="20" cy="52.5" rx="14" ry="2.4" fill="#000" opacity=".45" />
      <g clipPath={`url(#${id}-dentro)`}>
        <g className="lacing" fill="#fff8e6">
          <path d="M8 17 q4 2 8 0 t8 0 t9 0 v1.2 q-4 2 -8 0 t-8 0 t-9 0 z" opacity=".55" />
          <path d="M9 28 q5 1.6 10 0 t13 0 v1 q-6 1.6 -12 0 t-11 0 z" opacity=".4" />
          <path d="M9.6 37 q4 1.4 9 0 t11 0 v.9 q-5 1.4 -10 0 t-10 0 z" opacity=".3" />
        </g>
        <g className="beer">
          <rect x="0" y="12" width="40" height="36" fill={`url(#${id}-cerveja)`} />
          <circle cx="14" cy="38" r=".8" fill="#fff" opacity=".7" />
          <circle cx="17" cy="30" r=".6" fill="#fff" opacity=".6" />
          <circle cx="24" cy="34" r=".7" fill="#fff" opacity=".6" />
          <circle cx="21" cy="22" r=".6" fill="#fff" opacity=".6" />
          <circle cx="26" cy="41" r=".6" fill="#fff" opacity=".5" />
          {/* colarinho de espuma, com a borda de cima ondulada */}
          <rect x="0" y="6" width="40" height="7" fill="#fffaf0" />
          <circle cx="9" cy="6" r="2.6" fill="#fffaf0" />
          <circle cx="14.5" cy="5.2" r="3" fill="#fffaf0" />
          <circle cx="20.5" cy="5.6" r="2.8" fill="#fffaf0" />
          <circle cx="26" cy="5" r="3.1" fill="#fffaf0" />
          <circle cx="31.5" cy="6" r="2.6" fill="#fffaf0" />
          <rect x="0" y="12" width="40" height="1.2" fill="#e8c98a" opacity=".6" />
        </g>
      </g>
      {/* vidro: corpo, fundo grosso, borda e reflexo */}
      <path d="M3.6 4 L8.4 46.5 Q8.9 50 12.2 50 L27.8 50 Q31.1 50 31.6 46.5 L36.4 4" fill="#fff" fillOpacity=".06" stroke="#fff" strokeOpacity=".8" strokeWidth="1.2" />
      <path d="M10.4 46 L29.6 46 L29.2 49 Q20 50.6 10.8 49 Z" fill="#fff" opacity=".28" />
      <ellipse cx="20" cy="4" rx="16.4" ry="2" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.2" />
      <path d="M7.2 9 L10.6 42" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
