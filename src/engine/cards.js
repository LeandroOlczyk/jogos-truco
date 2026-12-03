// Baralho de truco: 40 cartas (sem 8, 9, 10 e coringas).

// Ordem dos naipes, do mais fraco para o mais forte.
// Só faz diferença entre manilhas: ouros < espadas < copas < paus (zap).
export const SUITS = ['ouros', 'espadas', 'copas', 'paus'];

// Ordem das cartas comuns, da mais fraca para a mais forte.
export const RANKS = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];

export function createDeck() {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
}

// Embaralhamento de Fisher–Yates. Devolve um baralho novo, sem alterar o original.
// `random` pode ser substituído nos testes para gerar sempre o mesmo resultado.
export function shuffle(deck, random = Math.random) {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A manilha é a carta seguinte à vira. Depois do 3, volta para o 4.
export function getManilhaRank(vira) {
  const index = RANKS.indexOf(vira.rank);
  return RANKS[(index + 1) % RANKS.length];
}

export function isManilha(card, vira) {
  return card.rank === getManilhaRank(vira);
}

// Converte a carta num número: quanto maior, mais forte.
// Cartas comuns valem de 0 a 9 (o naipe não importa, então podem empatar).
// Manilhas valem de 10 a 13, conforme o naipe.
export function cardStrength(card, vira) {
  if (isManilha(card, vira)) {
    return RANKS.length + SUITS.indexOf(card.suit);
  }
  return RANKS.indexOf(card.rank);
}
