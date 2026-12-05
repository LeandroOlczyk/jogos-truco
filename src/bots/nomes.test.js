import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_NAMES, sortearNomes } from './nomes.js';

test('sorteia nomes diferentes entre si, todos da lista', () => {
  for (let i = 0; i < 50; i++) {
    const nomes = sortearNomes(3);
    assert.equal(nomes.length, 3);
    assert.equal(new Set(nomes).size, 3);
    for (const nome of nomes) assert.ok(BOT_NAMES.includes(nome));
  }
});

test('os nomes cabem na plaquinha do jogador', () => {
  for (const nome of BOT_NAMES) assert.ok(nome.length <= 20, nome);
});
