// Passagem entre telas: escurece chegando perto do que foi tocado, troca no breu e clareia.
import { $ } from './util.js';

let busy = false;

// `foco` é o elemento tocado: a tela se aproxima dele enquanto apaga
export async function passar(sai, trocar, foco) {
  if (busy) return;
  busy = true;
  const veu = $('veu');
  veu.classList.add('ativo');
  let zoom;
  if (foco) {
    const a = sai.getBoundingClientRect(),
      b = foco.getBoundingClientRect();
    sai.style.transformOrigin = `${b.left + b.width / 2 - a.left}px ${b.top + b.height / 2 - a.top}px`;
    zoom = sai.animate([{ scale: 1 }, { scale: 1.5 }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
  }
  const escuro = veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
  await escuro.finished;
  zoom?.cancel();
  sai.style.transformOrigin = '';
  trocar();
  const claro = veu.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 90, easing: 'ease-out', fill: 'both' });
  escuro.cancel();
  await claro.finished;
  claro.cancel();
  veu.classList.remove('ativo');
  busy = false;
}
