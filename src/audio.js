// Motor de som (WebAudio). Toca somente gravações de `assets/sons/`.
let ac = null,
  master = null,
  volume = 1,
  frozen = false; // jogo em pausa: nada retoma o som sozinho

export function initAudio() {
  if (ac) {
    if (!frozen) ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  master = ac.createGain();
  master.gain.value = volume;
  master.connect(ac.destination);
  // saiu da aba ou apagou a tela: o som para junto
  document.addEventListener('visibilitychange', () => (document.hidden || frozen ? ac.suspend() : ac.resume()));
}

export function setVolume(value) {
  volume = value;
  if (master) master.gain.value = value;
}

export function freeze(on) {
  frozen = on;
  if (ac) on ? ac.suspend() : ac.resume();
}

export const audioReady = () => !!ac && ac.state === 'running';
export const hasSound = file => audioReady() && !!buffers[file];

function output(pan) {
  if (!ac.createStereoPanner) return master;
  const panner = ac.createStereoPanner();
  panner.pan.value = pan || 0;
  panner.connect(master);
  return panner;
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
      .then(buffer => {
        buffers[file] = buffer;
      })
      .catch(() => {
        delete buffers[file];
      });
  }
}

export function play(file, { volume = 1, pan = 0, rate = 1, delay = 0 } = {}) {
  if (!ac || !buffers[file]) return;
  const source = ac.createBufferSource(),
    gain = ac.createGain();
  source.buffer = buffers[file];
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(output(pan));
  source.start(ac.currentTime + delay);
}

// Som em repetição com volume ajustável: as mudanças entram e saem suaves (fade).
export function loop(file) {
  if (!ac || !buffers[file]) return null; // ainda carregando: tente de novo depois
  const source = ac.createBufferSource(),
    gain = ac.createGain();
  const panner = ac.createStereoPanner ? ac.createStereoPanner() : null;
  source.buffer = buffers[file];
  source.loop = true;
  source.loopStart = 0.05; // pula o silêncio que o MP3 põe nas pontas
  source.loopEnd = buffers[file].duration - 0.05;
  gain.gain.value = 0;
  source.connect(gain);
  if (panner) {
    gain.connect(panner);
    panner.connect(master);
  } else gain.connect(master);
  source.start();
  return {
    set(volume, pan = 0, rate = 1) {
      gain.gain.setTargetAtTime(volume, ac.currentTime, 0.35);
      source.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.3);
      if (panner) panner.pan.setTargetAtTime(pan, ac.currentTime, 0.2);
    },
    stop() {
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.12);
      source.stop(ac.currentTime + 0.8);
    },
  };
}

// Fala gravada: só começa com o som liberado e a gravação pronta. Devolve null enquanto não dá.
// `level()` é o volume daquele instante (0 a 1), para a boca acompanhar a voz.
export function speak(file, volume = 1) {
  const buffer = ac && buffers[file];
  if (!buffer || ac.state !== 'running') return null;
  const source = ac.createBufferSource(),
    gain = ac.createGain(),
    start = ac.currentTime,
    data = buffer.getChannelData(0),
    size = Math.round(buffer.sampleRate * 0.05);
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(master);
  source.start();
  return {
    duration: buffer.duration,
    level() {
      const at = Math.floor((ac.currentTime - start) * buffer.sampleRate);
      if (at >= data.length) return 0;
      let sum = 0;
      for (let i = at; i < Math.min(at + size, data.length); i++) sum += data[i] * data[i];
      return Math.min(1, Math.sqrt(sum / size) * 5);
    },
    stop() {
      source.stop();
    },
  };
}
