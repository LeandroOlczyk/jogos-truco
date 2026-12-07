import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOTS, sortearBots } from './perfis.js';

test('sorteia bots diferentes entre si, todos da lista', () => {
  for (let i = 0; i < 50; i++) {
    const bots = sortearBots(3);
    assert.equal(bots.length, 3);
    assert.equal(new Set(bots.map((bot) => bot.nome)).size, 3);
    for (const bot of bots) assert.ok(BOTS.includes(bot));
  }
});

test('os nomes cabem na plaquinha do jogador e não se repetem', () => {
  for (const { nome } of BOTS) assert.ok(nome.length > 0 && nome.length <= 20, nome);
  assert.equal(new Set(BOTS.map((bot) => bot.nome)).size, BOTS.length);
});

test('todo bot tem números válidos', () => {
  for (const bot of BOTS) {
    for (const chave of ['blefe', 'coragem', 'manha']) {
      assert.ok(bot[chave] >= 0 && bot[chave] <= 1, `${bot.nome}.${chave} = ${bot[chave]}`);
    }
    assert.equal(typeof bot.memoria, 'boolean');
    assert.ok(bot.ritmo >= 0.5 && bot.ritmo <= 2, `${bot.nome}.ritmo = ${bot.ritmo}`);
    assert.ok(bot.jeito.length <= 40, `jeito comprido demais: ${bot.jeito}`);
  }
});

test('não tem dois bots com o mesmo jeito de jogar', () => {
  const jeitos = BOTS.map(({ blefe, coragem, manha, memoria }) => JSON.stringify({ blefe, coragem, manha, memoria }));
  assert.equal(new Set(jeitos).size, BOTS.length);
  assert.equal(new Set(BOTS.map((bot) => bot.jeito)).size, BOTS.length);
});
