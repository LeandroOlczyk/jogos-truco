// Nomes dos bots. A cada jogo começado do zero, sorteamos nomes novos.
// (Todos masculinos de propósito: os textos dizem "venceu", "é campeão", "Ele".)
export const BOT_NAMES = [
  'João do Pneu',
  'Zé do Fusca',
  'Armando Pinto',
  'Jacinto Leite',
  'Tomaz Turbando',
  'Paulinho',
  'Zelador Osvaldo',
  'Tonhão',
  'Seu Severino',
  'Zeca do trator',
  'Kiko',
  'Zé Ruela',
  'Tião Copo Sujo',
];

// Sorteia `count` nomes diferentes (embaralhamento de Fisher-Yates e pega os primeiros).
export function sortearNomes(count, random = Math.random) {
  const lista = [...BOT_NAMES];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista.slice(0, count);
}
