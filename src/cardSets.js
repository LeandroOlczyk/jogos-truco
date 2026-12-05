// Os baralhos disponíveis. Cada tema escolhe um (veja themes/index.js).
//
// - folder: pasta das imagens, dentro de public/ (uma imagem `{rank}-{suit}.webp`
//   por carta, mais o verso em `verso.svg`).
// - ext: extensão das imagens das cartas, se não for webp (o baralho de Natal é em SVG).
// - rankNames / suitNames: como as cartas se chamam nesse baralho. O motor do jogo
//   (engine/) continua usando sempre Q, J, K, A e ouros/espadas/copas/paus; só o
//   nome mostrado na tela muda. Quem não aparece aqui usa o próprio valor.
//
// A proporção (largura/altura) das cartas fica no CSS, na variável --card-ratio.
export const CARD_SETS = {
  classico: { folder: '/cards' },
  dourado: { folder: '/cards/dourado' },
  // Baralho espanhol: 1 a 7, sota (10), cavalo (11) e rei (12).
  // Na ordem do truco, sota faz o papel da dama, cavalo do valete e rei do rei.
  espanhol: {
    folder: '/cards/espanhol',
    rankNames: { A: 'Ás', Q: 'Sota', J: 'Cavalo', K: 'Rei' },
    suitNames: { paus: 'bastos' },
  },
  // Desenhado para o projeto: gerado por tools/natal/baralho.mjs.
  natal: { folder: '/cards/natal', ext: 'svg' },
};

export const rankName = (set, rank) => set.rankNames?.[rank] ?? rank;
export const suitName = (set, suit) => set.suitNames?.[suit] ?? suit;
export const cardName = (set, card) => `${rankName(set, card.rank)} de ${suitName(set, card.suit)}`;
