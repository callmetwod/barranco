// Sons do Barranco: quais gravações tocam em cada momento (créditos em assets/sons/CREDITOS.md).
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { play, loop } from '../audio.js';
import { rnd } from '../util.js';

export const FILES = [
  ...[0, 1, 2, 3, 4].flatMap(i => [`picareta-${i}`, `passo-${i}`]),
  'tosse-1', 'tosse-2', 'tosse-longa',
  'arrasto', 'respiracao-morto', 'coracao', 'folego', 'susto', 'gotas', 'fosforo', 'virar',
];

const pickOne = (name, first, count) => `${name}-${first + Math.floor(Math.random() * count)}`;

// a gravação do fôlego é de voz aguda; um pouco mais lenta, soa mais grave
const BREATH_RATE = .82;

export const sfx = {
  pick() { play(pickOne('picareta', 0, 5), { volume: .8, rate: rnd(.92, 1.05) }); },
  step(delay) { play(pickOne('passo', 0, 5), { volume: .45, rate: rnd(.8, .95), delay }); },
  turn() { play('virar', { volume: .5 }); },
  lighter(seconds) {   // dois riscos da pedra e a chama pegando
    for (const at of [.28, .45]) play('picareta-0', { volume: .16, rate: 2.7, delay: at * seconds });
    play('fosforo', { volume: .7, delay: .48 * seconds });
  },
  creatureSteps(volume, pan) {   // um passo pesado, depois o outro pé arrastando
    play(pickOne('passo', 0, 5), { volume: volume * 2.5, pan, rate: rnd(.5, .58) });
    play('arrasto', { volume: volume * 2, pan, rate: rnd(.62, .75), delay: .42 });
  },
  intoEarth() {   // terra cedendo
    [0, .45, 1, 1.5].forEach((delay, k) => play(`passo-${k}`, { volume: .8, rate: rnd(.4, .55), delay }));
    play('arrasto', { volume: .9, rate: .5, delay: .2 });
  },
  cough(heavy) { play(heavy ? 'tosse-longa' : pickOne('tosse', 1, 2), { volume: .8 }); },
  breathe(volume = .5) { play('folego', { volume, rate: BREATH_RATE }); },
  scream() { play('susto', { volume: 1 }); },
  undeadBreath() { return loop('respiracao-morto'); },
  heartbeat() { return loop('coracao'); },
  ambience() { return loop('gotas'); },
};
