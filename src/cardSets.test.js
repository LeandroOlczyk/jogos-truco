import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CARD_SETS } from './cardSets.js';
import { createDeck } from './engine/cards.js';
import { THEMES } from './themes/index.js';

const exists = (path) => existsSync(new URL(`../public${path}`, import.meta.url));

test('todo baralho tem as 40 cartas do truco e o verso em public/', () => {
  for (const [name, set] of Object.entries(CARD_SETS)) {
    assert.ok(exists(`${set.folder}/verso.svg`), `${name}: falta o verso`);
    for (const { rank, suit } of createDeck()) {
      const file = `${set.folder}/${rank}-${suit}.${set.ext ?? 'webp'}`;
      assert.ok(exists(file), `${name}: falta ${file}`);
    }
  }
});

test('todo tema usa um dos baralhos e tem a estampa da mesa', () => {
  const sets = Object.values(CARD_SETS);
  for (const theme of THEMES) {
    assert.ok(sets.includes(theme.cards), `${theme.id}: baralho desconhecido`);
    assert.ok(existsSync(new URL(`./themes/${theme.id}/mesa.svg`, import.meta.url)), `${theme.id}: falta mesa.svg`);
  }
});
