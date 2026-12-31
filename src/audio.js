// Motor de som (WebAudio). Toca somente gravações de `assets/sons/`.
let ac = null,
  master = null;

export function initAudio() {
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return;
  }
  master = ac.createGain();
  master.connect(ac.destination);
  // saiu da aba ou apagou a tela: o som para junto
  document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
}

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
