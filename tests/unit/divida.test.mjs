// O caderno do atravessador: juros, parcela paga à mão ou cobrada no prazo, e o recomeço.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { account, gear, demoDone, startDescent, endDescent, payParcel, pending, charge, collect } from '../../src/debt.js';
import { wallet, buy, levels, bag, useItem } from '../../src/wallet.js';
import { DEBT_TOTAL, DEBT_GROWTH, PARCEL_FIRST, PARCEL_STEP, PARCEL_RUNS, PRICES } from '../../src/config.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const descend = gold => {
  startDescent();
  return endDescent(gold);
};
// gasta o prazo inteiro sem trazer nada e deixa ele cobrar
const miss = () => {
  while (!pending()) descend(0);
  return collect();
};
beforeEach(() => store.set('barranco.save', '{"version":1}')); // ilegível como conta: começa do zero

test('o ouro que sai vai para o bolso e não abate sozinho', () => {
  const d = descend(40);
  assert.deepEqual([d.result, d.total, d.due, wallet()], ['owing', DEBT_TOTAL + DEBT_GROWTH, PARCEL_FIRST, 40]);
});

test('pagar usa o bolso e abre a próxima parcela, maior', () => {
  descend(PARCEL_FIRST + 20);
  const d = payParcel();
  assert.deepEqual([d.result, d.due, d.left, wallet()], ['paid', PARCEL_FIRST + PARCEL_STEP, PARCEL_RUNS, 20]);
});

test('sem ouro suficiente não se paga', () => {
  descend(PARCEL_FIRST - 1);
  assert.equal(payParcel(), null);
  assert.equal(wallet(), PARCEL_FIRST - 1);
});

test('no fim do prazo a cobrança fica esperando o jogador', () => {
  descend(PARCEL_FIRST);
  for (let i = 1; i < PARCEL_RUNS; i++) descend(0);
  assert.deepEqual([pending(), wallet(), account().left], [true, PARCEL_FIRST, 0]);
  assert.equal(charge().short, false);
  assert.deepEqual([collect().result, wallet(), pending()], ['paid', 0, false]);
});

test('faltando ouro no prazo, ele leva o que houver e uma coisa', () => {
  descend(30);
  for (let i = 1; i < PARCEL_RUNS; i++) descend(0);
  assert.deepEqual([charge().short, charge().item, charge().have], [true, 'picareta', 30]);
  collect();
  assert.deepEqual([wallet(), account().total], [0, DEBT_TOTAL + PARCEL_RUNS * DEBT_GROWTH - 30]);
  assert.deepEqual(gear(), { rustyPick: true, weakLamp: false });
});

test('primeira falta leva a picareta, a segunda o lampião, a terceira recomeça', () => {
  descend(PRICES.remedio);
  buy('remedio');
  assert.equal(miss().result, 'seized');
  assert.equal(charge().item, 'lampiao');
  assert.equal(miss().result, 'seized');
  assert.deepEqual(gear(), { rustyPick: true, weakLamp: true });
  assert.equal(charge().item, 'tudo');
  assert.equal(miss().result, 'collected');
  assert.deepEqual([account().total, bag().remedio], [DEBT_TOTAL, 0]);
});

test('pagar em dia devolve o que foi tomado', () => {
  miss();
  descend(PARCEL_FIRST);
  assert.equal(payParcel().result, 'paid');
  assert.equal(gear().rustyPick, false);
});

test('recarregar a página não devolve a descida', () => {
  startDescent();
  assert.equal(account().left, PARCEL_RUNS - 1);
});

test('a loja cobra, entrega e não vende a mesma melhoria duas vezes', () => {
  assert.equal(buy('lampiao'), false);
  descend(PRICES.lampiao * 2 + PRICES.bombinha);
  assert.equal(buy('lampiao'), true);
  assert.equal(buy('lampiao'), false);
  assert.equal(buy('bombinha'), true);
  assert.deepEqual([levels().lampiao, bag().bombinha, wallet()], [2, 1, PRICES.lampiao]);
  assert.equal(useItem('bombinha'), true);
  assert.equal(useItem('bombinha'), false);
});

test('a demo acaba na terceira parcela paga', () => {
  for (let i = 0; i < 3; i++) {
    assert.equal(demoDone(), false);
    descend(PARCEL_FIRST + i * PARCEL_STEP);
    payParcel();
  }
  assert.equal(demoDone(), true);
});
