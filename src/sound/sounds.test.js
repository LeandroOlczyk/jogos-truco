import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { SOUNDS, VOICES } from './sounds.js';

test('todo arquivo de som existe em public/sounds', () => {
  for (const file of Object.values(SOUNDS).flat()) {
    assert.ok(existsSync(new URL(`../../public/sounds/${file}`, import.meta.url)), `falta ${file}`);
  }
});

test('o truco tem grito; os gritos apontam para sons que existem, com os murros em ordem', () => {
  assert.equal(VOICES[3].sound, 'truco');
  for (const value of [3, 6, 9, 12]) {
    const voice = VOICES[value];
    if (voice === null) continue; // pedido sem grito: só murros
    assert.ok(SOUNDS[voice.sound], `som desconhecido: ${voice.sound}`);
    voice.beats.forEach((ms, i) => assert.ok(ms >= 0 && (i === 0 || ms > voice.beats[i - 1])));
  }
});
