// Motor de som (WebAudio): tudo é sintetizado na hora, sem arquivos.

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

export function noise(duration, frequency, q, volume, pan, type, delay) {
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

// Sons gravados. `window.SOUND_DATA` (base64) é usado na versão de um arquivo só.
const buffers = {};

async function bytes(file) {
  const inline = window.SOUND_DATA && window.SOUND_DATA[file];
  if (inline) return Uint8Array.from(atob(inline), c => c.charCodeAt(0)).buffer;
  const response = await fetch(`assets/sons/${file}.mp3`);
  if (!response.ok) throw new Error(file);
  return response.arrayBuffer();
}

export function loadSounds(files) {
  if (!ac) return;
  for (const file of files) {
    if (file in buffers) continue;
    buffers[file] = null;
    bytes(file)
      .then(data => new Promise((ok, fail) => ac.decodeAudioData(data, ok, fail)))
      .then(buffer => { buffers[file] = buffer; })
      .catch(() => { delete buffers[file]; });
  }
}

export function play(file, { volume = 1, pan = 0, rate = 1, delay = 0 } = {}) {
  if (!ac || !buffers[file]) return;
  const source = ac.createBufferSource(), gain = ac.createGain();
  source.buffer = buffers[file];
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(output(pan));
  source.start(ac.currentTime + delay);
}

// Cria um som a partir de uma função de amostras (t em segundos).
export function synth(seconds, sample) {
  if (!ac) return null;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = sample(i / ac.sampleRate, 1 / ac.sampleRate);
  return buffer;
}

export function playBuffer(buffer, { volume = 1, pan = 0, rate = 1, delay = 0 } = {}) {
  if (!ac || !buffer) return;
  const source = ac.createBufferSource(), gain = ac.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(output(pan));
  source.start(ac.currentTime + delay);
}

// Som em repetição com volume ajustável: as mudanças entram e saem suaves (fade).
export function loop(buffer) {
  if (!ac || !buffer) return null;
  const source = ac.createBufferSource(), gain = ac.createGain();
  const panner = ac.createStereoPanner ? ac.createStereoPanner() : null;
  source.buffer = buffer;
  source.loop = true;
  gain.gain.value = 0;
  source.connect(gain);
  if (panner) { gain.connect(panner); panner.connect(master); } else gain.connect(master);
  source.start();
  return {
    set(volume, pan) {
      gain.gain.setTargetAtTime(volume, ac.currentTime, .35);
      if (panner) panner.pan.setTargetAtTime(pan, ac.currentTime, .2);
    },
    stop() {
      gain.gain.setTargetAtTime(0, ac.currentTime, .12);
      source.stop(ac.currentTime + .8);
    },
  };
}
