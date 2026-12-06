import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACEITES, FALAS, MURROS, ONZE, sortear } from './falas.js';

test('todo pedido tem falas e murros', () => {
  for (const value of [3, 6, 9, 12]) {
    assert.ok(FALAS[value].length > 1);
    assert.ok(MURROS[value] >= 1);
  }
});

test('as falas cabem no balão', () => {
  for (const fala of [...Object.values(FALAS).flat(), ...ACEITES, ...ONZE]) {
    assert.ok(fala.length <= 60, `fala comprida demais: ${fala}`);
  }
});

test('sortear não repete a mesma fala duas vezes seguidas', () => {
  const lista = ['a', 'b', 'c'];
  const sempreZero = () => 0;
  assert.equal(sortear(lista, sempreZero), 'a');
  assert.equal(sortear(lista, sempreZero), 'b');
  assert.equal(sortear(lista, sempreZero), 'a');
});
