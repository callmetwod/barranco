// Sons do Barranco: quais gravações tocam em cada momento (créditos em assets/sons/CREDITOS.md).
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { play, loop } from '../audio.js';
import { rnd } from '../util.js';

// a cobrança e as telas fora da mina: fundo, balança, ouro e o saquinho
export const CENA = [
  'batida',
  'breu',
  'saco',
  'ranger-0',
  'ranger-1',
  'arrasto',
  'passo-0',
  'picareta-2',
  ...[0, 1, 2, 3].map(i => `pepita-${i}`),
];

// a abertura e a narração
export const ABERTURA = ['breu', 'ranger-0', 'passo-0', 'tosse-1', 'tosse-2', 'fosforo'];
export const ABERTURA_VOZES = [
  ...['mae', 'pai', 'prometi', 'nina', 'remedio', 'jeito', 'perdoa', 'encontrar'].map(id => `fala-${id}`),
  'seco-divida',
];

export const FILES = [
  ...[0, 1, 2, 3, 4].flatMap(i => [`picareta-${i}`, `passo-${i}`]),
  'tosse-1',
  'tosse-2',
  'tosse-longa',
  'arrasto',
  'respiracao-morto',
  'coracao',
  'folego',
  'susto',
  'gotas',
  'fosforo',
  'virar',
  'vidro',
];

// as falas do seco (voz gerada por IA, créditos em assets/sons/CREDITOS.md)
export const VOICE = ['venceu', 'adiantado', 'pesar', 'picareta', 'lampiao', 'tudo', 'feito'].map(id => `seco-${id}`);

const pickOne = (name, first, count) => `${name}-${first + Math.floor(Math.random() * count)}`;

// a gravação do fôlego é de voz aguda; um pouco mais lenta, soa mais grave
const BREATH_RATE = 0.82;

export const sfx = {
  pick() {
    play(pickOne('picareta', 0, 5), { volume: 0.8, rate: rnd(0.92, 1.05) });
  },
  step(delay) {
    play(pickOne('passo', 0, 5), { volume: 0.45, rate: rnd(0.8, 0.95), delay });
  },
  turn() {
    play('virar', { volume: 0.5 });
  },
  lighter(seconds) {
    // dois riscos da pedra e a chama pegando
    for (const at of [0.28, 0.45]) play('picareta-0', { volume: 0.16, rate: 2.7, delay: at * seconds });
    play('fosforo', { volume: 0.7, delay: 0.48 * seconds });
  },
  creatureSteps(volume, pan) {
    // um passo pesado, depois o outro pé arrastando
    play(pickOne('passo', 0, 5), { volume: volume * 2.5, pan, rate: rnd(0.5, 0.58) });
    play('arrasto', { volume: volume * 2, pan, rate: rnd(0.62, 0.75), delay: 0.42 });
  },
  intoEarth() {
    // terra cedendo
    [0, 0.45, 1, 1.5].forEach((delay, k) => play(`passo-${k}`, { volume: 0.8, rate: rnd(0.4, 0.55), delay }));
    play('arrasto', { volume: 0.9, rate: 0.5, delay: 0.2 });
  },
  cough(heavy) {
    play(heavy ? 'tosse-longa' : pickOne('tosse', 1, 2), { volume: 0.8 });
  },
  breathe(volume = 0.5) {
    play('folego', { volume, rate: BREATH_RATE });
  },
  smash() {
    play('vidro', { volume: 0.9 });
  },
  scream() {
    play('susto', { volume: 1 });
  },
  undeadBreath() {
    return loop('respiracao-morto');
  },
  heartbeat() {
    return loop('coracao');
  },
  ambience() {
    return loop('gotas');
  },
};

let bed = null;
// o clima de fundo fora da mina; chamado a cada quadro, só muda quando precisa
export function clima(on) {
  if (on && !bed) {
    bed = loop('breu');
    bed?.set(0.55);
  } else if (!on && bed) {
    bed.stop();
    bed = null;
  }
}

export const cena = {
  knock() {
    play('batida', { volume: 1 });
  },
  slam() {
    play('passo-0', { volume: 1, rate: 0.55 });
  },
  pouch(volume = 0.7) {
    play('saco', { volume, rate: rnd(0.85, 0.95) });
  },
  drag() {
    play('arrasto', { volume: 0.7, rate: 0.75 });
    play('ranger-0', { volume: 0.5, rate: 0.9 });
  },
  creak(i = 0) {
    play(`ranger-${i}`, { volume: 0.8, rate: rnd(0.85, 1) });
  },
  nugget() {
    play(pickOne('pepita', 0, 4), { volume: 0.45, rate: rnd(0.7, 0.95) });
  },
  drop() {
    play('picareta-2', { volume: 0.7, rate: 0.55 });
  },
};
