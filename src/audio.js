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
