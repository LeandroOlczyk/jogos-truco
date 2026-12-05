// Tempos das animações de distribuir e recolher as cartas.
// As durações de cada voo também aparecem no CSS (styles.css, seção "Animações").

// Quem pediu ao sistema operacional para reduzir animações não vê nenhuma.
export const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const CARD_FLIGHT_MS = 450; // duração do voo de cada carta (igual ao "deal-in" do CSS)
export const COLLECT_MS = reduceMotion ? 0 : 800; // tempo para recolher tudo
export const DEFAULT_DEAL_MS = 3000; // usado se o som ainda não tiver carregado

// Frase do fim da mão (HandMessage.jsx): espera a última carta pousar na mesa,
// fica 2 segundos na tela e então as cartas são recolhidas para a próxima mão.
export const HAND_MESSAGE_DELAY_MS = reduceMotion ? 0 : 400;
export const HAND_MESSAGE_MS = 2000;

// Ordem da distribuição: uma carta para cada jogador por vez, começando por quem é "mão".
function dealOrder(cardIndex, player, starter, players) {
  return cardIndex * players + ((player - starter + players) % players);
}

// Calcula os atrasos para que a distribuição inteira dure `totalMs`:
// a primeira carta sai no início e a vira (a última) pousa exatamente no fim.
// O Game passa aqui a duração do som de embaralhar, para animação e som terminarem juntos.
export function dealTiming(players, totalMs) {
  if (reduceMotion) {
    return { totalMs: 0, cardDelay: () => 0, viraDelay: 0 };
  }
  const lastCard = players * 3; // as cartas dos jogadores vão de 0 a players*3 - 1; a vira é a última
  const step = Math.max(0, totalMs - CARD_FLIGHT_MS) / lastCard;
  return {
    totalMs: Math.max(totalMs, CARD_FLIGHT_MS),
    cardDelay: (cardIndex, player, starter) =>
      Math.round(dealOrder(cardIndex, player, starter, players) * step),
    viraDelay: Math.round(lastCard * step),
  };
}
