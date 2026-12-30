// Sons do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { noise, tone } from '../audio.js';
import { rnd } from '../util.js';

export const sfx = {
  pick() { tone(1400, 500, .12, 'square', .07); noise(.18, 2600, 1, .25); noise(.5, 400, 1, .05, 0, 'lowpass', .1); },
  step(delay) { noise(.16, 260, 1, .3, 0, 'lowpass', delay); },
  turn() { noise(.3, 500, 1, .07); },
  scrape(volume, pan) { noise(.7, 900 + rnd(-300, 300), 6, volume, pan); tone(70, 45, .6, 'sawtooth', volume * .35, pan); },
  rattle(volume, pan) { for (let i = 0; i < 7; i++) noise(.05, 1800 + rnd(-500, 900), 8, volume * .8, pan, 'bandpass', i * rnd(.05, .08)); },
  heart(volume) { tone(65, 40, .14, 'sine', volume); tone(58, 36, .16, 'sine', volume * .8, 0, .2); },
  gasp() { noise(.7, 1100, 1.5, .5); noise(.4, 700, 2, .3, 0, 'bandpass', .35); },
  cough() { noise(.18, 700, 1.2, .4); noise(.14, 500, 1.5, .28, 0, 'bandpass', .22); },
  inhale() { noise(.35, 900, 2, .09); },
  drip() { tone(rnd(900, 1600), 400, .09, 'sine', .06, rnd(-.8, .8)); },
  scream() { tone(420, 900, .9, 'sawtooth', .28); tone(437, 180, 1.1, 'square', .2); noise(1.2, 1500, .7, .6); },
};
