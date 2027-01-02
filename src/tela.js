// No computador a tela é larga: as cenas ocupam tudo e a interface cresce junto.
const midia = q => typeof matchMedia === 'function' && matchMedia(q).matches;
export const PC = midia('(pointer: fine)');

export function ajustarTela() {
  const medir = () => {
    const larga = innerWidth >= 700 && innerWidth > innerHeight && innerHeight > 520;
    document.body.classList.toggle('larga', larga);
    const z = larga ? Math.min(1.5, Math.max(1, innerHeight / 720)) : 1;
    document.documentElement.style.setProperty('--z', z.toFixed(3));
  };
  addEventListener('resize', medir);
  medir();
}
