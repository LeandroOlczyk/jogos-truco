import assert from 'node:assert/strict';
import test from 'node:test';
import { MENSAGENS } from './mensagens.js';

test('há pelo menos 30 frases de vitória e 30 de derrota, e ao menos uma de empate', () => {
  assert.ok(MENSAGENS.vitoria.length >= 30);
  assert.ok(MENSAGENS.derrota.length >= 30);
  assert.ok(MENSAGENS.empate.length >= 1);
});

test('as frases pedidas estão nas listas', () => {
  for (const frase of ['Essa foi sua!', 'Mandou bem!', 'É assim que se faz!', 'Nunca duvidei...', 'Aprendeu com o pai.', 'Seguuuura!']) {
    assert.ok(MENSAGENS.vitoria.includes(frase), frase);
  }
  for (const frase of ['Vacilou...', 'Receba!', 'Kakakaka', 'Vai ter que melhorar muito...', 'Esperava mais de você']) {
    assert.ok(MENSAGENS.derrota.includes(frase), frase);
  }
});

test('nenhuma frase se repete (nem entre as listas) e todas cabem na mesa', () => {
  const todas = Object.values(MENSAGENS).flat();
  assert.equal(new Set(todas).size, todas.length);
  for (const frase of todas) assert.ok(frase.length <= 34, `frase longa demais: ${frase}`);
});
