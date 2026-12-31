// O que os garimpeiros deixaram para trás: bateia, pá, caneca, garrafa, saco, oratório, fitas e placa.
import { ell, cap, paint, voxelize, mesh } from '../voxel.js';
import { SEGMENTS, segmentZ } from '../config.js';

const CM = 0.01;
// um fio de luz própria: sem ele, os objetos somem a três passos
const material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x100a05 });

function model(shapes, x, y, z, turn = 0, lean = 0) {
  const part = mesh(voxelize(shapes, 40), 40, material); // cubinhos de 2,5 cm
  part.scale.setScalar(CM * 1.25);
  part.position.set(x, y, z);
  part.rotation.set(0, turn, lean);
  return part;
}

// cilindro no eixo y; `hole` é o raio do oco
function drum(y0, y1, r0, r1, col, hole = 0) {
  const r = Math.max(r0, r1);
  return {
    col,
    min: [-r, y0, -r],
    max: [r, y1, r],
    f: (x, y, z) => {
      if (y < y0 || y > y1) return false;
      const radius = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0),
        d = Math.hypot(x, z);
      return d <= radius && d >= (hole ? radius - hole : 0);
    },
  };
}

const bateia = () => [drum(0, 3, 14, 17, 0x6b5a4a), drum(3, 9, 17, 27, 0x7d6a55, 4), drum(8, 10, 27, 28, 0x8a4a2a, 3)];
const caneca = () => [
  drum(0, 14, 6, 6, 0xd8d4c4),
  drum(13, 15, 6.5, 6.5, 0x2c4a80, 2.5),
  cap([6, 11, 0], [11, 8, 0], 1.6, 1.6, 0xd8d4c4),
  cap([11, 8, 0], [6, 4, 0], 1.6, 1.6, 0xd8d4c4),
];
const garrafa = () => [
  drum(0, 20, 5.5, 5.5, 0x2f5a34),
  drum(20, 27, 5.5, 2.2, 0x2f5a34),
  drum(27, 33, 2.2, 2.2, 0x2f5a34),
  drum(33, 36, 2.6, 2.6, 0x8a6a3a),
  paint(drum(6, 15, 6, 6, 0xc8b070)),
];
const pa = () => [
  cap([0, 12, 0], [0, 92, 0], 2.6, 2.4, 0x7a4a22),
  cap([-7, 94, 0], [7, 94, 0], 2.4, 2.4, 0x7a4a22),
  ell([0, 0, 0], [12, 15, 2.5], 0x565860),
  paint(ell([3, -8, 0], [7, 6, 4], 0x7a3c1c)),
];
const saco = () => [
  ell([0, 16, 0], [19, 19, 15], 0x9a8256),
  ell([3, 34, 0], [8, 8, 7], 0x8a744c),
  drum(30, 33, 6.5, 6.5, 0x4a3018),
  paint(ell([-8, 8, 10], [10, 9, 8], 0x6b5332)),
];
// oratório: caixinha de madeira com cruz e uma vela ainda acesa
const oratorio = () => [
  cap([-13, 0, 0], [-13, 34, 0], 2.4, 2.4, 0x6a4522),
  cap([13, 0, 0], [13, 34, 0], 2.4, 2.4, 0x6a4522),
  cap([-14, 0, 0], [14, 0, 0], 3, 3, 0x6a4522),
  cap([-14, 35, 0], [0, 46, 0], 3, 3, 0x4a2e16),
  cap([0, 46, 0], [14, 35, 0], 3, 3, 0x4a2e16),
  cap([0, 12, -3], [0, 34, -3], 1.8, 1.8, 0xb9a070),
  cap([-7, 27, -3], [7, 27, -3], 1.8, 1.8, 0xb9a070),
  cap([8, 3, 4], [8, 12, 4], 2.2, 2.2, 0xe8e0c8),
];

function textPlate(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  return new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.3 });
}

// riscos de giz na viga: um por trecho, para saber o quanto já se desceu
function tally(count) {
  return textPlate(64, 16, g => {
    g.fillStyle = '#e8dfc8';
    const start = 32 - count * 4;
    for (let i = 0; i < count; i++) {
      if (i === 4) {
        for (let k = 0; k < 16; k++) g.fillRect(start - 2 + k * 1.2, 12 - k * 0.5, 2, 2);
        continue;
      }
      g.fillRect(start + (i > 4 ? i - 4 + 3 : i) * 8, 3, 2, 11);
    }
  });
}

function sign() {
  return textPlate(48, 20, g => {
    g.fillStyle = '#6a4522';
    g.fillRect(0, 0, 48, 20);
    g.fillStyle = '#4a2e16';
    g.fillRect(0, 6, 48, 1);
    g.fillRect(0, 14, 48, 1);
    g.fillStyle = '#d8c890';
    g.font = 'bold 11px monospace';
    g.textAlign = 'center';
    g.fillText('PERIGO', 24, 14);
  });
}

export function buildProps(scene) {
  const add = (...parts) => scene.add(...parts);
  // encostados perto do trilho: a tela em pé só enxerga o meio do túnel
  add(
    model(bateia(), -0.82, 0.3, -2.9, 0.5, -1.05),
    model(pa(), 0.98, 0.2, -3.1, -1.2, 0.2),
    model(saco(), 0.8, 0, -6.6, 0.4),
    model(oratorio(), 0.98, 0.62, -10.6, -Math.PI / 2.6),
    model(caneca(), -0.7, 0.04, -14.2, 0.8),
    model(garrafa(), -0.82, 0.04, -14.5),
    model(bateia(), 0.76, 0.04, -18.4, 1),
    model(saco(), -0.82, 0, -22.3, -0.6),
    model(garrafa(), 0.72, 0.08, -22.8, 0, 1.5),
  );
  // a prateleira e a chama do oratório
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.4), new THREE.MeshLambertMaterial({ color: 0x4a2e16 }));
  shelf.position.set(1.04, 0.59, -10.6);
  shelf.scale.set(1.4, 1, 1);
  const flame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 0.022), new THREE.MeshBasicMaterial({ color: 0xffc060 }));
  flame.position.set(0.93, 0.8, -10.5);
  const glow = new THREE.PointLight(0xff9a40, 0.7, 1.6, 1.5);
  glow.position.set(0.8, 0.9, -10.45);
  const candle = new THREE.Group();
  candle.add(flame, glow);
  add(shelf, candle);

  for (let i = 1; i <= SEGMENTS; i++) {
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), tally(i));
    chalk.position.set(0, 2.45, segmentZ(i) - 0.4 + 0.125);
    add(chalk);
  }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.21), sign());
  plate.position.set(-0.82, 1.95, -3.95);
  plate.rotation.z = -0.09;
  add(plate);

  // fitas amarradas na escora, pedindo proteção
  [0xc23a3a, 0xd8b040, 0x3a6ac2, 0xd8d4c4, 0x3a9a5a].forEach((color, i) => {
    const length = 0.22 + (i % 3) * 0.07;
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.028, length), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
    ribbon.position.set(0.45 + i * 0.07, 2.34 - length / 2, -7.98 + (i % 2) * 0.01);
    ribbon.rotation.z = (i - 2) * 0.05;
    add(ribbon);
  });
  return candle;
}
