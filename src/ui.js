import { $ } from './util.js';
import { WARNING, ENTER, grams } from './content/textos.js';

let messageTime = 0;

export function say(text, seconds = 3) {
  $('msg').textContent = text;
  messageTime = seconds;
}

export function updateHud(dt, state) {
  messageTime -= dt;
  if (messageTime <= 0) $('msg').textContent = '';
  $('gold').textContent = 'Ouro ' + grams(state.gold);
  $('air').style.opacity = state.holding || state.air < 1 ? 1 : 0;
  $('air').firstElementChild.style.width = state.air * 100 + '%';
}

export function clearHud() {
  $('msg').textContent = '';
  $('air').style.opacity = 0;
}

export function hideMenu() {
  $('panel').style.display = 'none';
}

export function showMenu(title, lines, onStart) {
  clearHud();
  const panel = $('panel');
  panel.style.display = 'flex';
  panel.innerHTML = `<h1>${title}</h1>${lines.map(l => `<p>${l}</p>`).join('')}
    <ul>
      <li><b>Toque no ouro</b> para cavar</li>
      <li><b>Toque no fundo escuro</b> para avançar</li>
      <li><b>Arraste para o lado</b> para olhar para trás</li>
      <li><b>Toque no lampião</b> para apagar. No escuro, toque no mesmo canto: o isqueiro demora um instante</li>
      <li><b>Segure o dedo</b> para prender a respiração</li>
    </ul>
    <p>${WARNING}</p>`;
  const button = document.createElement('button');
  button.textContent = ENTER;
  button.onclick = onStart;
  panel.appendChild(button);
}
