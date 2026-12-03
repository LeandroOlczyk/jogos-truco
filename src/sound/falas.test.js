import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FALAS, MURROS, sortear, speechParts } from './falas.js';

test('todo pedido tem falas e murros', () => {
  for (const value of [3, 6, 9, 12]) {
    assert.ok(FALAS[value].length > 1);
    assert.ok(MURROS[value] >= 1);
  }
});

test('palavra esticada é falada devagar, sem as letras repetidas', () => {
  assert.deepEqual(speechParts('TRUUUUCO, TRUUUUUUCO!!!'), [
    { text: 'truco,', rate: 0.65, pitch: 1.35 },
    { text: 'truco!', rate: 0.65, pitch: 1.35 },
  ]);
});

test('maiúsculas viram grito e o resto é fala normal', () => {
  assert.deepEqual(speechParts('Subi na mesa e caí de costa, TRUCO NESSA BOSTA!!!'), [
    { text: 'subi na mesa e caí de costa,', rate: 1.2, pitch: 1 },
    { text: 'truco nessa bosta!', rate: 1.05, pitch: 1.2 },
  ]);
});

test('reticências e pedaços só de pontuação são ignorados', () => {
  const parts = speechParts('Olha a cara dele... TRUCO NELE!!!');
  assert.deepEqual(
    parts.map((p) => p.text),
    ['olha a cara dele.', 'truco nele!'],
  );
});

test('sortear não repete a mesma fala duas vezes seguidas', () => {
  const lista = ['a', 'b', 'c'];
  const sempreZero = () => 0;
  assert.equal(sortear(lista, sempreZero), 'a');
  assert.equal(sortear(lista, sempreZero), 'b');
  assert.equal(sortear(lista, sempreZero), 'a');
});
