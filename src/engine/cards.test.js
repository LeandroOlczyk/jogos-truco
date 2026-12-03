import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardStrength, createDeck, getManilhaRank, shuffle } from './cards.js';

const card = (rank, suit) => ({ rank, suit });

test('o baralho tem 40 cartas diferentes', () => {
  const deck = createDeck();
  assert.equal(deck.length, 40);
  assert.equal(new Set(deck.map((c) => c.rank + c.suit)).size, 40);
});

test('embaralhar não altera o baralho original', () => {
  const deck = createDeck();
  const shuffled = shuffle(deck);
  assert.equal(shuffled.length, 40);
  assert.deepEqual(deck, createDeck());
});

test('a manilha é a carta seguinte à vira', () => {
  assert.equal(getManilhaRank(card('7', 'ouros')), 'Q');
  assert.equal(getManilhaRank(card('K', 'copas')), 'A');
  assert.equal(getManilhaRank(card('3', 'paus')), '4'); // dá a volta
});

test('ordem das manilhas: ouros < espadas < copas < paus', () => {
  const vira = card('7', 'ouros'); // manilha = Q
  const s = (suit) => cardStrength(card('Q', suit), vira);
  assert.ok(s('ouros') < s('espadas'));
  assert.ok(s('espadas') < s('copas'));
  assert.ok(s('copas') < s('paus'));
});

test('a manilha mais fraca ganha do 3', () => {
  const vira = card('7', 'ouros');
  assert.ok(cardStrength(card('Q', 'ouros'), vira) > cardStrength(card('3', 'paus'), vira));
});

test('cartas comuns de mesmo valor empatam, mesmo com naipes diferentes', () => {
  const vira = card('7', 'ouros');
  assert.equal(cardStrength(card('3', 'ouros'), vira), cardStrength(card('3', 'paus'), vira));
});
