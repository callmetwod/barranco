// Um dedo: toque, arrasto para o lado ou segurar.
import { HOLD_DELAY_MS, SWIPE_PX } from './config.js';

export function createInput(element, { onTap, onSwipe, onToggleLamp, onStep }) {
  let pointer = null,
    spaceHeld = false;

  element.addEventListener('contextmenu', e => e.preventDefault());
  element.addEventListener('pointerdown', e => {
    if (pointer) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now(), used: false, held: false };
    element.setPointerCapture(e.pointerId);
  });
  element.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id || pointer.used || pointer.held) return;
    if (Math.abs(e.clientX - pointer.x) > SWIPE_PX) {
      pointer.used = true;
      onSwipe();
    }
  });
  const release = e => {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (!pointer.held && !pointer.used && e.type === 'pointerup') onTap(e.clientX, e.clientY);
    pointer = null;
  };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);

  // teclado, para testar no computador
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.key === 'l') onToggleLamp();
    if (e.key === 's') onSwipe();
    if (e.key === 'w') onStep();
    if (e.key === ' ') spaceHeld = true;
  });
  addEventListener('keyup', e => {
    if (e.key === ' ') spaceHeld = false;
  });

  return {
    holding() {
      if (pointer && !pointer.used && performance.now() - pointer.time > HOLD_DELAY_MS) pointer.held = true;
      return spaceHeld || !!(pointer && pointer.held && !pointer.used);
    },
    // o ar acabou: este toque não vale mais
    cancelHold() {
      spaceHeld = false;
      if (pointer) pointer.used = true;
    },
  };
}
