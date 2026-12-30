// Todos os sons são sintetizados na hora (WebAudio), sem arquivos.
import { rnd } from './util.js';

let ac = null, noiseBuffer = null, master = null;

export function initAudio() {
  if (ac) { ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ac.createGain();
  master.connect(ac.destination);
  noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const hum = ac.createOscillator(), gain = ac.createGain();
  hum.frequency.value = 47;
  gain.gain.value = .025;
  hum.connect(gain);
  gain.connect(master);
  hum.start();
}

function output(pan) {
  if (!ac.createStereoPanner) return master;
  const panner = ac.createStereoPanner();
  panner.pan.value = pan || 0;
  panner.connect(master);
  return panner;
}

function noise(duration, frequency, q, volume, pan, type, delay) {
  if (!ac) return;
  const t = ac.currentTime + (delay || 0);
  const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
  source.buffer = noiseBuffer;
  filter.type = type || 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = q;
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(.03, duration / 3));
  gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(output(pan));
  source.start(t, Math.random());
  source.stop(t + duration);
}

export function tone(from, to, duration, type, volume, pan, delay) {
  if (!ac) return;
  const t = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + .02);
  gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
  osc.connect(gain);
  gain.connect(output(pan));
  osc.start(t);
  osc.stop(t + duration);
}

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
