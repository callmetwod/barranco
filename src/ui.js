import { $ } from './util.js';
import { account, gear } from './debt.js';
import { PARCEL_RUNS } from './config.js';
import { load, store } from './save.js';
import { LEDGER, AGAIN, grams } from './content/textos.js';
import { createSaida } from './content/cena-saida.js';

let messageTime = 0;
const REARM_MS = 1200;

export function say(text, seconds = 3) {
  $('msg').textContent = text;
  messageTime = seconds;
}

export function updateHud(dt, state) {
  messageTime -= dt;
  if (messageTime <= 0) $('msg').textContent = '';
  $('gold').textContent = state.gold ? 'Ouro ' + grams(state.gold) : '';
  // no breu, até o que é da tela quase some
  document.body.classList.toggle('breu', !state.lamp);
  $('air').style.opacity = state.holding || state.air < 1 ? 1 : 0;
  $('air').firstElementChild.style.width = state.air * 100 + '%';
  // prendendo o ar, a vista vai fechando
  $('hold').style.opacity = state.holding ? Math.min(1, 0.35 + (1 - state.air) * 0.65) : 0;
}

// os itens que você levou: um botão para cada, só enquanto tiver
export function showItems(items, names, onUse) {
  const box = $('items');
  box.replaceChildren(
    ...Object.entries(items)
      .filter(([, n]) => n > 0)
      .map(([id, n]) => {
        const button = document.createElement('button');
        button.innerHTML = `${names[id]} <b>${n}</b>`;
        button.onclick = () => onUse(id);
        return button;
      }),
  );
}

export function clearHud() {
  document.body.classList.remove('breu');
  $('items').replaceChildren();
  $('msg').textContent = '';
  $('air').style.opacity = 0;
  $('hold').style.opacity = 0;
}

export function hideMenu() {
  $('panel').style.display = 'none';
  $('gold').style.display = '';
}

export function popGold(value, x, y) {
  const pop = document.createElement('div');
  pop.className = 'pop';
  pop.textContent = '+' + grams(value);
  pop.style.left = x + 'px';
  pop.style.top = y + 'px';
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 900);
}

export function flashScare() {
  const flash = $('flash');
  flash.classList.remove('on');
  void flash.offsetWidth;
  flash.classList.add('on');
}

// o melhor garimpo fica guardado no aparelho
export function bestGold(value = 0) {
  const best = load().best || 0;
  if (value <= best) return best;
  store({ best: value });
  return value;
}

// uma folha do caderno: o que se deve, o que entrou e o que foi tomado
export function ledger(note = '', ended = false) {
  const d = account(),
    { rustyPick, weakLamp } = gear(d);
  const quota = d.quota || d.due; // conta guardada antes de existir a barra
  const filled = Math.max(0, Math.min(1, 1 - d.due / quota));
  const boxes = Array.from({ length: PARCEL_RUNS }, (_, i) => `<i class="${i < PARCEL_RUNS - d.left ? 'used' : ''}"></i>`).join('');
  return `<section class="ledger">
    <h2>${LEDGER.title}</h2>
    <p class="label">${LEDGER.parcel}</p>
    <p class="amount">${grams(d.due)}</p>
    <div class="bar"><i style="width:${filled * 100}%"></i></div>
    <div class="days">${boxes}</div>
    <p class="label">${LEDGER.days(d.left)}</p>
    <p class="total">${LEDGER.total(d.total)}</p>
    ${[rustyPick, weakLamp].map((taken, i) => (taken && !ended ? `<p class="red">${LEDGER.taken[i]}</p>` : '')).join('')}
    ${note ? `<p class="red note">${note}</p>` : ''}
  </section>`;
}

// saiu vivo: as mãos enchendo de ouro, quanto veio e quanto falta
let saida = null;
export function showEnd({ title, brought }, gold, onDone, note = '') {
  openEnd(
    'ended caught out',
    `<h1>${title}</h1><div class="pe"><p>${brought}</p><p class="trouxe">${grams(gold)}</p>
    <p class="conta">${LEDGER.short(account())}</p>
    ${note ? `<p class="recado">${note}</p>` : ''}
    <button>${AGAIN}</button></div>`,
    onDone,
  );
  saida ||= createSaida();
  $('panel').prepend(saida.canvas);
  const total = $('panel').querySelector('.trouxe');
  saida.start(gold, k => (total.textContent = grams(Math.round(gold * k))));
}

// pego: a cena fica à vista e a conta cabe numa linha
export function showCaught(title, cause, line, onDone, note = '') {
  const d = account();
  openEnd(
    'ended caught',
    `<h1>${title}</h1><div class="pe"><p>${cause}</p>
    <p class="conta">${line}${LEDGER.short(d)}</p>
    ${note ? `<p class="recado">${note}</p>` : ''}
    <button>${AGAIN}</button></div>`,
    onDone,
  );
}

// o fim da demo aparece por cima da tela inicial, e só uma vez
export function showDemoEnd({ title, text, left, button }) {
  openEnd(
    'ended caught fim',
    `<h1>${title}</h1><div class="pe"><p>${text}</p><p class="conta">${left(account().total)}</p><button>${button}</button></div>`,
    () => {
      store({ demoEnd: true });
      $('panel').style.display = 'none';
    },
  );
}

function openEnd(kind, html, onDone) {
  clearHud();
  $('gold').style.display = 'none';
  const panel = $('panel');
  panel.style.display = 'flex';
  panel.className = kind;
  panel.innerHTML = html;
  const button = panel.querySelector('button');
  button.onclick = onDone;
  // no fim da partida o botão nasce embaixo do dedo: só vale depois de um respiro
  button.disabled = true;
  setTimeout(() => {
    button.disabled = false;
  }, REARM_MS);
}
