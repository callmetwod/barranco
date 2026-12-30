// Sons do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { noise, tone, play } from '../audio.js';
import { rnd } from '../util.js';

export const FILES = [
  ...[0, 1, 2, 3, 4].flatMap(i => [`picareta-${i}`, `passo-${i}`]),
  'arrasto-1', 'arrasto-2', 'arrasto-3', 'tosse-1', 'tosse-2', 'tosse-longa',
];

const pickOne = (name, first, count) => `${name}-${first + Math.floor(Math.random() * count)}`;

export const sfx = {
  pick() { play(pickOne('picareta', 0, 5), { volume: .8, rate: rnd(.92, 1.05) }); },
  step(delay) { play(pickOne('passo', 0, 5), { volume: .45, rate: rnd(.8, .95), delay }); },
  turn() { noise(.3, 500, 1, .07); },
  scrape(volume, pan) { play(pickOne('arrasto', 1, 3), { volume: volume * 2, pan, rate: rnd(.6, .8) }); },
  creatureSteps(volume, pan) {   // passos pesados e lentos, do lado de onde ele vem
    for (const delay of [0, .38]) play(pickOne('passo', 0, 5), { volume: volume * 2.5, pan, rate: rnd(.5, .6), delay });
  },
  rattle(volume, pan) { for (let i = 0; i < 7; i++) noise(.05, 1800 + rnd(-500, 900), 8, volume * .8, pan, 'bandpass', i * rnd(.05, .08)); },
  heart(volume) { tone(65, 40, .14, 'sine', volume); tone(58, 36, .16, 'sine', volume * .8, 0, .2); },
  gasp() { noise(.7, 1100, 1.5, .5); noise(.4, 700, 2, .3, 0, 'bandpass', .35); },
  cough(heavy) { play(heavy ? 'tosse-longa' : pickOne('tosse', 1, 2), { volume: .8 }); },
  inhale() { noise(.35, 900, 2, .09); },
  drip() { tone(rnd(900, 1600), 400, .09, 'sine', .06, rnd(-.8, .8)); },
  scream() { tone(420, 900, .9, 'sawtooth', .28); tone(437, 180, 1.1, 'square', .2); noise(1.2, 1500, .7, .6); },
};
