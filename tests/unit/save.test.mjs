// O registro guardado no aparelho: versão, formato antigo e entrada estragada.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { load, store, VERSION } from '../../src/save.js';

const items = new Map();
globalThis.localStorage = { getItem: k => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)) };
beforeEach(() => items.clear());

test('o que era guardado solto é aproveitado', () => {
  items.set('barranco.best', '42');
  items.set('barranco.caderno', '{"total":4000}');
  assert.deepEqual(load(), { version: VERSION, ledger: { total: 4000 }, best: 42 });
});

test('guarda com a versão, sem apagar o resto', () => {
  store({ best: 7 });
  store({ ledger: { total: 1 } });
  assert.deepEqual(JSON.parse(items.get('barranco.save')), { version: VERSION, best: 7, ledger: { total: 1 } });
});

test('registro estragado não quebra o jogo', () => {
  for (const bad of ['{', '[]', '"oi"', 'null', '{}']) {
    items.clear();
    items.set('barranco.save', bad);
    assert.equal(load().version, VERSION);
  }
});
