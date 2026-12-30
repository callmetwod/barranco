// Sons do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { noise, tone, play, synth, playBuffer, loop } from '../audio.js';
import { rnd } from '../util.js';

export const FILES = [
  ...[0, 1, 2, 3, 4].flatMap(i => [`picareta-${i}`, `passo-${i}`]),
  'tosse-1', 'tosse-2', 'tosse-longa',
];

const pickOne = (name, first, count) => `${name}-${first + Math.floor(Math.random() * count)}`;

// ruído grave (passa-baixa de um polo)
function lowNoise() {
  let value = 0;
  return (cutoff, dt) => {
    const k = Math.min(1, 2 * Math.PI * cutoff * dt);
    value += k * (Math.random() * 2 - 1 - value);
    return value;
  };
}

// o pé arrastando na terra: chiado grave e irregular, que começa e morre devagar
function makeDrag() {
  const noiseAt = lowNoise();
  let grain = 1, next = 0;
  return synth(.6, (t, dt) => {
    if (t > next) { grain = .35 + Math.random() * .65; next = t + .025; }
    return noiseAt(700, dt) * Math.sin(Math.PI * t / .6) ** 1.5 * grain * 1.6;
  });
}

// respiração de morto-vivo: puxa o ar rouco, para, solta com um ronco na garganta
function makeUndeadBreath() {
  const high = lowNoise(), low = lowNoise();
  const part = (t, start, length) => (t < start || t > start + length ? 0 : Math.sin(Math.PI * (t - start) / length) ** 1.3);
  return synth(3.8, (t, dt) => {
    const inhale = part(t, .1, 1.4), exhale = part(t, 1.8, 1.8);
    const rattle = .25 + .75 * Math.pow(Math.abs(Math.sin(Math.PI * t * (23 + 4 * Math.sin(t * 5)))), 6);
    const air = high(1100, dt) - low(250, dt) * .6;
    return air * inhale * (.6 + .4 * rattle) * .9
      + (low(420, dt) * 3 + Math.sin(2 * Math.PI * 68 * t) * .18) * exhale * rattle;
  });
}

let drag = null, breath = null;

export const sfx = {
  pick() { play(pickOne('picareta', 0, 5), { volume: .8, rate: rnd(.92, 1.05) }); },
  step(delay) { play(pickOne('passo', 0, 5), { volume: .45, rate: rnd(.8, .95), delay }); },
  turn() { noise(.3, 500, 1, .07); },
  creatureSteps(volume, pan) {   // um passo pesado, depois o outro pé arrastando
    drag = drag || makeDrag();
    play(pickOne('passo', 0, 5), { volume: volume * 2.5, pan, rate: rnd(.5, .58) });
    playBuffer(drag, { volume: volume * 1.3, pan, rate: rnd(.85, 1.05), delay: .42 });
  },
  undeadBreath() {
    breath = breath || makeUndeadBreath();
    return loop(breath);
  },
  gasp() { noise(.7, 1100, 1.5, .5); noise(.4, 700, 2, .3, 0, 'bandpass', .35); },
  cough(heavy) { play(heavy ? 'tosse-longa' : pickOne('tosse', 1, 2), { volume: .8 }); },
  inhale() { noise(.35, 900, 2, .09); },
  drip() { tone(rnd(900, 1600), 400, .09, 'sine', .06, rnd(-.8, .8)); },
  scream() { tone(420, 900, .9, 'sawtooth', .28); tone(437, 180, 1.1, 'square', .2); noise(1.2, 1500, .7, .6); },
};
