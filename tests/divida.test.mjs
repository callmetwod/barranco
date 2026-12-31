// A conta do atravessador: pagar, abater, ser cobrado.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { debt, startDescent, endDescent } from '../src/debt.js';
import { DEBT_FIRST, DEBT_STEP, DEBT_RUNS } from '../src/config.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const descend = gold => { startDescent(); return endDescent(gold); };
// zera a conta: gasta todas as descidas sem trazer nada
beforeEach(() => { while (descend(0).result !== 'collected'); });

test('o ouro que sai abate a dívida', () => {
  const account = descend(40);
  assert.deepEqual([account.result, account.debt, account.left], ['owing', DEBT_FIRST - 40, DEBT_RUNS - 1]);
});

test('pagar aumenta a próxima, e o que sobra já abate', () => {
  const account = descend(DEBT_FIRST + 20);
  assert.deepEqual([account.result, account.debt, account.left], ['paid', DEBT_FIRST + DEBT_STEP - 20, DEBT_RUNS]);
});

test('sem descidas, ele cobra e a conta recomeça', () => {
  for (let i = 1; i < DEBT_RUNS; i++) assert.equal(descend(1).result, 'owing');
  assert.equal(descend(1).result, 'collected');
  assert.equal(debt().debt, DEBT_FIRST);
});

test('recarregar a página não devolve a descida', () => {
  startDescent();
  assert.equal(debt().left, DEBT_RUNS - 1);
});
