// O caderno do atravessador: a dívida do pai, a parcela com prazo e o que ele toma. Só regra, sem tela.
import { DEBT_TOTAL, DEBT_GROWTH, PARCEL_FIRST, PARCEL_STEP, PARCEL_RUNS, STRIKES_LIMIT } from './config.js';
import { load, store } from './save.js';
import { wallet, setWallet, emptyPockets } from './wallet.js';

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

// paga a parcela inteira com o ouro guardado, e abre a próxima
function settle(d) {
  const paid = Math.min(d.due, d.total);
  setWallet(wallet() - paid);
  const total = d.total - paid;
  if (total <= 0) {
    save(fresh());
    return { result: 'free' };
  }
  const cycle = d.cycle + 1;
  const due = Math.min(parcel(cycle), total);
  const next = save({ total, cycle, left: PARCEL_RUNS, due, quota: due, strikes: Math.max(0, d.strikes - 1) });
  return { result: 'paid', returned: d.strikes, ...next };
}

// o jogador resolve pagar antes do prazo
export function payParcel() {
  const d = account();
  return wallet() >= Math.min(d.due, d.total) ? settle(d) : null;
}

// `gold` é o que saiu da mina (0 se morreu lá dentro). Vai para o bolso; no fim do prazo, ele cobra.
export function endDescent(gold) {
  setWallet(wallet() + gold);
  const d = stored();
  if (d.left > 0) return { result: 'owing', ready: wallet() >= d.due, ...d };
  if (wallet() >= d.due) return settle(d);
  // não deu: leva o que houver, abate da dívida e toma uma coisa
  const taken = wallet();
  setWallet(0);
  const total = d.total - taken;
  const strikes = d.strikes + 1;
  if (strikes >= STRIKES_LIMIT) {
    save(fresh());
    emptyPockets();
    return { result: 'collected' };
  }
  return { result: 'seized', taken, ...save({ ...d, total, left: PARCEL_RUNS, due: parcel(d.cycle), quota: parcel(d.cycle), strikes }) };
}
