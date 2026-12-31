import { $ } from './util.js';
import { debt } from './debt.js';
import { DEBT, WARNING, ENTER, AGAIN, HOWTO, HOWTO_TITLE, BEST, grams } from './content/textos.js';

let messageTime = 0;
const REARM_MS = 1200;

export function say(text, seconds = 3) {
  $('msg').textContent = text;
  messageTime = seconds;
}

export function updateHud(dt, state) {
  messageTime -= dt;
  if (messageTime <= 0) $('msg').textContent = '';
  $('gold').textContent = 'Ouro ' + grams(state.gold);
  $('debt').textContent = DEBT.hud(state.owe);
  $('air').style.opacity = state.holding || state.air < 1 ? 1 : 0;
  $('air').firstElementChild.style.width = state.air * 100 + '%';
  // prendendo o ar, a vista vai fechando
  $('hold').style.opacity = state.holding ? Math.min(1, .35 + (1 - state.air) * .65) : 0;
}

export function clearHud() {
  $('msg').textContent = '';
  $('air').style.opacity = 0;
  $('hold').style.opacity = 0;
}

export function hideMenu() {
  $('panel').style.display = 'none';
  $('gold').style.display = '';
  $('debt').style.display = '';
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

// o melhor garimpo fica guardado no aparelho (quando o navegador deixa)
export function bestGold(value = 0) {
  let best = 0;
  try {
    best = +localStorage.getItem('barranco.best') || 0;
    if (value > best) localStorage.setItem('barranco.best', best = value);
  } catch (e) { best = value; }
  return best;
}

export function showMenu(title, lines, onStart, ended = false) {
  clearHud();
  $('gold').style.display = 'none';
  $('debt').style.display = 'none';
  const panel = $('panel');
  panel.style.display = 'flex';
  panel.className = ended ? 'ended' : '';
  const best = bestGold();
  panel.innerHTML = `<h1>${title}</h1>${lines.map(l => `<p>${l}</p>`).join('')}
    ${ended ? '' : `<p class="debt">${DEBT.menu(debt())}</p>`}
    ${best ? `<p class="best">${BEST} ${grams(best)}</p>` : ''}
    <button>${ended ? AGAIN : ENTER}</button>
    <details><summary>${HOWTO_TITLE}</summary><ul>${HOWTO.map(l => `<li>${l}</li>`).join('')}</ul></details>
    <p class="warning">${WARNING}</p>`;
  const button = panel.querySelector('button');
  button.onclick = onStart;
  // no fim da partida o botão nasce embaixo do dedo: só vale depois de um respiro
  if (ended) {
    button.disabled = true;
    setTimeout(() => { button.disabled = false; }, REARM_MS);
  }
}
