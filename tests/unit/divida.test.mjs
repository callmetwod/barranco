// O caderno do atravessador: juros, parcela, o que ele toma e o recomeço.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { account, gear, startDescent, endDescent } from '../../src/debt.js';
import { DEBT_TOTAL, DEBT_GROWTH, PARCEL_FIRST, PARCEL_STEP, PARCEL_RUNS } from '../../src/config.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const descend = gold => {
  startDescent();
  return endDescent(gold);
};
const miss = () => {
  let result;
  for (let i = 0; i < PARCEL_RUNS; i++) result = descend(0);
  return result;
};
beforeEach(() => store.set('barranco.save', '{"version":1}')); // ilegível como conta: começa do zero

test('cada descida soma juros, e o ouro que sai abate', () => {
  const d = descend(40);
  assert.deepEqual([d.result, d.total, d.due], ['owing', DEBT_TOTAL + DEBT_GROWTH - 40, PARCEL_FIRST - 40]);
});

test('parcela em dia abre a próxima, maior, e o que sobra já abate', () => {
  const d = descend(PARCEL_FIRST + 20);
  assert.deepEqual([d.result, d.due, d.left], ['paid', PARCEL_FIRST + PARCEL_STEP - 20, PARCEL_RUNS]);
});

test('primeira falta leva a picareta, a segunda o lampião, a terceira recomeça', () => {
  assert.equal(miss().result, 'seized');
  assert.deepEqual(gear(), { rustyPick: true, weakLamp: false });
  assert.equal(miss().result, 'seized');
  assert.deepEqual(gear(), { rustyPick: true, weakLamp: true });
  assert.equal(miss().result, 'collected');
  assert.equal(account().total, DEBT_TOTAL);
});

test('pagar em dia devolve o que foi tomado', () => {
  miss();
  assert.equal(descend(PARCEL_FIRST).result, 'paid');
  assert.equal(gear().rustyPick, false);
});

test('recarregar a página não devolve a descida', () => {
  startDescent();
  assert.equal(account().left, PARCEL_RUNS - 1);
});
