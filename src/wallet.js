// O ouro guardado, as melhorias e os itens. Só regra, sem tela.
import { PRICES, MAX_ITEMS } from './config.js';
import { load, store } from './save.js';

export const UPGRADES = ['lampiao', 'picareta'];
export const ITEMS = ['remedio', 'bombinha'];

const count = n => (Number.isInteger(n) && n > 0 ? n : 0);

export const wallet = () => count(load().wallet);
export const setWallet = value => store({ wallet: Math.max(0, value) });

export function levels() {
  const saved = load().levels || {};
  return Object.fromEntries(UPGRADES.map(id => [id, saved[id] === 2 ? 2 : 1]));
}

export function bag() {
  const saved = load().bag || {};
  return Object.fromEntries(ITEMS.map(id => [id, Math.min(MAX_ITEMS, count(saved[id]))]));
}

export const owned = id => (UPGRADES.includes(id) ? levels()[id] === 2 : bag()[id] >= MAX_ITEMS);

// compra um de cada vez; devolve se deu certo
export function buy(id) {
  const price = PRICES[id];
  if (!price || owned(id) || wallet() < price) return false;
  if (UPGRADES.includes(id)) store({ levels: { ...levels(), [id]: 2 } });
  else store({ bag: { ...bag(), [id]: bag()[id] + 1 } });
  setWallet(wallet() - price);
  return true;
}

export function useItem(id) {
  const items = bag();
  if (!items[id]) return false;
  store({ bag: { ...items, [id]: items[id] - 1 } });
  return true;
}

// ele tomou tudo
export const emptyPockets = () => store({ wallet: 0, levels: {}, bag: {} });
