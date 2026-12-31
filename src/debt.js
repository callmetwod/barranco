// A dívida com o atravessador: quanto falta, em quantas descidas. Só regra, sem tela.
import { DEBT_FIRST, DEBT_STEP, DEBT_RUNS } from './config.js';

const KEY = 'barranco.divida';
let memory = null;   // quando o navegador não deixa guardar, vale até fechar a página

const owed = level => DEBT_FIRST + level * DEBT_STEP;
const fresh = () => ({ level: 0, debt: owed(0), left: DEBT_RUNS });
const valid = d => d && [d.level, d.debt, d.left].every(Number.isInteger) && d.debt > 0 && d.left >= 0;

function save(d) {
  memory = d;
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* sem armazenamento */ }
  return d;
}

export function debt() {
  let d = memory;
  try { d = JSON.parse(localStorage.getItem(KEY)) || d; } catch (e) { /* ilegível: fica o da memória */ }
  // sem descidas e ainda devendo (fechou a página na última): o atravessador já cobrou
  return valid(d) && d.left > 0 ? d : fresh();
}

// a descida é gasta na entrada: recarregar a página não devolve
export function startDescent() {
  const d = debt();
  save({ ...d, left: d.left - 1 });
}

// `gold` é o que saiu da mina (0 se morreu lá dentro)
export function endDescent(gold) {
  let d = memory;
  try { d = JSON.parse(localStorage.getItem(KEY)) || d; } catch (e) { /* idem */ }
  if (!valid(d)) d = fresh();
  if (gold >= d.debt) {
    const level = d.level + 1, spare = gold - d.debt;   // o que sobra já abate a próxima
    const next = save({ level, debt: Math.max(1, owed(level) - spare), left: DEBT_RUNS });
    return { result: 'paid', gold, ...next };
  }
  const rest = d.debt - gold;
  if (d.left <= 0) {
    save(fresh());
    return { result: 'collected', gold, debt: rest, left: 0 };
  }
  return { result: 'owing', gold, ...save({ ...d, debt: rest }) };
}
