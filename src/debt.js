// O caderno do atravessador: a dívida do pai, a parcela com prazo e o que ele toma. Só regra, sem tela.
import { DEBT_TOTAL, DEBT_GROWTH, PARCEL_FIRST, PARCEL_STEP, PARCEL_RUNS, STRIKES_LIMIT } from './config.js';
import { load, store } from './save.js';

const parcel = cycle => PARCEL_FIRST + cycle * PARCEL_STEP;
const fresh = () => ({ total: DEBT_TOTAL, cycle: 0, left: PARCEL_RUNS, due: parcel(0), quota: parcel(0), strikes: 0 });
const valid = d => d && [d.total, d.cycle, d.left, d.due, d.strikes].every(Number.isInteger) && d.total > 0 && d.due > 0 && d.left >= 0;

function save(ledger) {
  store({ ledger });
  return ledger;
}

function stored() {
  const d = load().ledger;
  return valid(d) ? d : fresh();
}

export function account() {
  const d = stored();
  // fechou a página na última descida do prazo: ele cobra do mesmo jeito
  if (d.left === 0) {
    endDescent(0);
    return stored();
  }
  return d;
}

// o que ele já tomou por falta de pagamento
export const gear = (d = stored()) => ({ rustyPick: d.strikes >= 1, weakLamp: d.strikes >= 2 });

// a descida é gasta (e os juros entram) já na entrada: recarregar a página não devolve
export function startDescent() {
  const d = account();
  return save({ ...d, left: d.left - 1, total: d.total + DEBT_GROWTH });
}

// `gold` é o que saiu da mina (0 se morreu lá dentro)
export function endDescent(gold) {
  const d = stored();
  const total = d.total - gold,
    due = d.due - gold;
  if (total <= 0) {
    save(fresh());
    return { result: 'free', gold };
  }
  if (due <= 0) {
    // parcela em dia: devolve uma coisa e abre a próxima
    const cycle = d.cycle + 1;
    const owed = Math.max(1, parcel(cycle) + due); // o que sobrou já abate
    const next = save({ total, cycle, left: PARCEL_RUNS, due: owed, quota: parcel(cycle), strikes: Math.max(0, d.strikes - 1) });
    return { result: 'paid', returned: d.strikes, ...next };
  }
  if (d.left > 0) return { result: 'owing', ...save({ ...d, total, due }) };
  const strikes = d.strikes + 1;
  if (strikes >= STRIKES_LIMIT) {
    save(fresh());
    return { result: 'collected', due };
  }
  return { result: 'seized', ...save({ ...d, total, left: PARCEL_RUNS, due: parcel(d.cycle), quota: parcel(d.cycle), strikes }) };
}
