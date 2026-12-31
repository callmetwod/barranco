// O caderno do atravessador: a dívida do pai, a parcela com prazo e o que ele toma. Só regra, sem tela.
import { DEBT_TOTAL, DEBT_GROWTH, PARCEL_FIRST, PARCEL_STEP, PARCEL_RUNS, STRIKES_LIMIT, LOG_LINES } from './config.js';

const KEY = 'barranco.caderno';
let memory = null;   // quando o navegador não deixa guardar, vale até fechar a página

const parcel = cycle => PARCEL_FIRST + cycle * PARCEL_STEP;
const fresh = () => ({ total: DEBT_TOTAL, cycle: 0, left: PARCEL_RUNS, due: parcel(0), strikes: 0, log: [] });
const valid = d => d && [d.total, d.cycle, d.left, d.due, d.strikes].every(Number.isInteger)
  && d.total > 0 && d.due > 0 && d.left >= 0 && Array.isArray(d.log);

function save(d) {
  memory = d;
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* sem armazenamento */ }
  return d;
}

function stored() {
  let d = memory;
  try { d = JSON.parse(localStorage.getItem(KEY)) || d; } catch (e) { /* ilegível: fica o da memória */ }
  return valid(d) ? d : fresh();
}

// juros seguidos viram uma linha só, para a página contar a história sem repetir
function write(d, entry) {
  const log = [...d.log], last = log[log.length - 1];
  if (entry.juros && last && last.juros) log[log.length - 1] = { juros: last.juros + entry.juros, dias: last.dias + 1 };
  else log.push(entry);
  return log.slice(-LOG_LINES);
}

export function account() {
  const d = stored();
  // fechou a página na última descida do prazo: ele cobra do mesmo jeito
  if (d.left === 0) { endDescent(0); return stored(); }
  return d;
}

// o que ele já tomou por falta de pagamento
export const gear = (d = stored()) => ({ rustyPick: d.strikes >= 1, weakLamp: d.strikes >= 2 });

// a descida é gasta (e os juros entram) já na entrada: recarregar a página não devolve
export function startDescent() {
  const d = account();
  return save({ ...d, left: d.left - 1, total: d.total + DEBT_GROWTH, log: write(d, { juros: DEBT_GROWTH, dias: 1 }) });
}

// `gold` é o que saiu da mina (0 se morreu lá dentro)
export function endDescent(gold) {
  const d = stored();
  const total = d.total - gold, due = d.due - gold;
  const log = gold > 0 ? write(d, { pago: gold }) : d.log;
  if (total <= 0) { save(fresh()); return { result: 'free', gold }; }
  if (due <= 0) {   // parcela em dia: devolve uma coisa e abre a próxima
    const cycle = d.cycle + 1;
    const next = save({ total, cycle, left: PARCEL_RUNS, due: Math.max(1, parcel(cycle) + due), strikes: Math.max(0, d.strikes - 1), log });
    return { result: 'paid', returned: d.strikes, ...next };
  }
  if (d.left > 0) return { result: 'owing', ...save({ ...d, total, due, log }) };
  const strikes = d.strikes + 1;
  if (strikes >= STRIKES_LIMIT) { save(fresh()); return { result: 'collected', due }; }
  return { result: 'seized', ...save({ ...d, total, left: PARCEL_RUNS, due: parcel(d.cycle), strikes, log }) };
}
