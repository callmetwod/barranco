// A boca da mina: rocha em volta, escoras e, lá fora, o fim de tarde.
import { CELL, relief, rockHeight, rockNoise, beamGeometry } from './rock.js';

export const MOUTH_Z = 2.3;

// céu pintado em poucos pontos, para ficar no mesmo grão do resto
function sky() {
  const canvas = document.createElement('canvas');
  canvas.width = 80; canvas.height = 96;
  const g = canvas.getContext('2d');
  ['#2c3a63', '#47507a', '#6e5f80', '#a4717a', '#d68a62', '#f0ab5c', '#f8cc78'].forEach((color, i) => {
    g.fillStyle = color; g.fillRect(0, i * 10, 80, 11);
  });
  g.fillStyle = '#fff0b8';
  for (let y = -6; y <= 6; y++) { const w = Math.round(Math.sqrt(36 - y * y)); g.fillRect(52 - w, 54 + y, w * 2, 1); }
  const hill = (color, base, amp, phase) => {
    g.fillStyle = color;
    for (let x = 0; x < 80; x++) g.fillRect(x, Math.round(base + Math.sin(x * .09 + phase) * amp + Math.sin(x * .31 + phase) * 2), 1, 96);
  };
  hill('#5a3f52', 64, 5, 1);
  hill('#2a1d26', 73, 4, 3.6);
  // um buriti no morro
  g.fillStyle = '#1a1216';
  g.fillRect(24, 50, 2, 26);
  for (const [dx, dy] of [[-9, 3], [-7, -4], [-2, -8], [4, -7], [9, -2], [8, 5]]) {
    for (let k = 0; k <= 8; k++) g.fillRect(Math.round(24 + dx * k / 8), Math.round(50 + dy * k / 8 + (k / 8) ** 2 * 3), 2, 2);
  }
  g.fillStyle = '#140e10'; g.fillRect(0, 84, 80, 12);
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  return map;
}

export function buildExit(scene) {
  const daylight = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.1), new THREE.MeshBasicMaterial({ map: sky(), fog: false }));
  daylight.position.set(0, 1.3, MOUTH_Z + .55);
  daylight.rotation.y = Math.PI;
  scene.add(daylight);

  const rock = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const lumps = rockHeight(51, 3);
  scene.add(new THREE.Mesh(relief({
    u0: -18, u1: 18, v0: -1, v1: 33,
    at: (u, v, d) => [u * CELL, v * CELL, MOUTH_Z - d * CELL],
    relief: lumps,
    paint: (u, v) => rockNoise(u / 6, v / 5, 53) > .55 ? 0x4a3020 : 0x34231a,
    // o vão: quase um retângulo, de borda roída
    skip: (u, v) => {
      const x = Math.abs(u + .5) * CELL, y = v * CELL, rough = (rockNoise(u / 2.5, v / 2.5, 57) - .5) * .28;
      return x < .72 + rough && y < 1.92 + rough - x * x * .3;
    },
  }), rock));
  const post = beamGeometry(.16, 2.1, .16), top = beamGeometry(1.9, .18, .18);
  for (const [shape, x, y] of [[post, -.82, 1], [post, .82, 1], [top, 0, 2.08]]) {
    const beam = new THREE.Mesh(shape.geometry, shape.material);
    beam.position.set(x, y, MOUTH_Z - .3);
    scene.add(beam);
  }
  return daylight;
}
