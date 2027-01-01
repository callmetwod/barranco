// Volume e vibração, guardados no aparelho. A mesma janela é a pausa (na mina) e os ajustes (na tela inicial).
import { load, store } from './save.js';
import { setVolume } from './audio.js';
import { SETTINGS, HOWTO, HOWTO_TITLE, HOME, WARNING } from './content/textos.js';

const STEPS = 5;

export function prefs() {
  const saved = load().prefs || {};
  const volume = Number.isInteger(saved.volume) ? Math.max(0, Math.min(STEPS, saved.volume)) : STEPS;
  return { volume, vibrate: saved.vibrate !== false };
}

// o ouvido não é linear: ao quadrado, cada degrau parece do mesmo tamanho
const apply = () => setVolume((prefs().volume / STEPS) ** 2);

export function tremer(pattern) {
  if (!navigator.vibrate || !prefs().vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch (e) {
    /* sem vibração */
  }
}

export function createAjustes(root, { replay, closed }) {
  let where = 'home';
  apply();

  function change(part) {
    store({ prefs: { ...prefs(), ...part } });
    apply();
    render();
  }

  function render() {
    const { volume, vibrate } = prefs(),
      inMine = where === 'mine',
      howto = !!root.querySelector('details[open]');
    const blocks = Array.from({ length: STEPS }, (_, i) => `<i class="${i < volume ? 'cheio' : ''}"></i>`).join('');
    root.innerHTML = `<h2>${inMine ? SETTINGS.pause : SETTINGS.open}</h2>
      <div class="opcao">${SETTINGS.volume}<div class="volume" data-nivel="${volume}">
        <button class="menos" aria-label="${SETTINGS.less}">−</button>${blocks}<button class="mais" aria-label="${SETTINGS.more}">+</button></div></div>
      ${navigator.vibrate ? `<div class="opcao">${SETTINGS.vibration}<button class="vibra${vibrate ? '' : ' nao'}">${vibrate ? SETTINGS.on : SETTINGS.off}</button></div>` : ''}
      <details${howto ? ' open' : ''}><summary>${HOWTO_TITLE}</summary><ul>${HOWTO.map(l => `<li>${l}</li>`).join('')}</ul><p>${WARNING}</p></details>
      ${inMine ? '' : `<button class="rever">${HOME.replay}</button>`}
      <button class="main">${inMine ? SETTINGS.resume : SETTINGS.back}</button>`;
    const on = (selector, action) => {
      const button = root.querySelector(selector);
      if (button) button.onclick = action;
    };
    on('.menos', () => change({ volume: Math.max(0, volume - 1) }));
    on('.mais', () => change({ volume: Math.min(STEPS, volume + 1) }));
    on('.vibra', () => {
      change({ vibrate: !vibrate });
      tremer(30);
    });
    on('.rever', replay);
    on('.main', close);
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    root.replaceChildren();
    closed();
  }

  return {
    open(from) {
      where = from;
      root.replaceChildren();
      render();
      root.hidden = false;
    },
    close,
  };
}
