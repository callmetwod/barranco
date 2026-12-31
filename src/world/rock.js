// Rocha e madeira no mesmo voxel do bicho: a parede é um relevo de cubinhos com sombra nos cantos.
import { voxelize, mesh, hash } from '../voxel.js';

export const CELL = 0.085; // lado de cada cubinho de rocha

const smooth = k => k * k * (3 - 2 * k);
function noise(x, y, seed) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = smooth(x - i),
    b = smooth(y - j);
  const top = hash(i, j, seed) * (1 - a) + hash(i + 1, j, seed) * a;
  const bottom = hash(i, j + 1, seed) * (1 - a) + hash(i + 1, j + 1, seed) * a;
  return top * (1 - b) + bottom * b;
}

// Um pedaço de parede. `at(u, v, d)` leva a célula para o mundo (d = quanto salta para dentro do túnel).
// `relief(u, v)` devolve quantos cubinhos salta e `paint(u, v, d)` a cor.
export function relief({ u0, u1, v0, v1, at, relief: height, paint, step = CELL, skip }) {
  const positions = [],
    colors = [],
    color = new THREE.Color();

  function quad(corners, shades) {
    const [a, b, c, d] = corners;
    const order = [a, b, c, a, c, d],
      tone = [0, 1, 2, 0, 2, 3];
    order.forEach((point, k) => {
      positions.push(...at(...point));
      const shade = shades[tone[k]];
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    });
  }

  for (let u = u0; u < u1; u++) {
    for (let v = v0; v < v1; v++) {
      if (skip && skip(u, v)) continue;
      const h = height(u, v);
      color.setHex(paint(u, v, h)).multiplyScalar(0.9 + hash(u, v, 31) * 0.2);
      // canto com vizinho mais alto fica na sombra
      const corner = (du, dv) => {
        const higher = (height(u + du, v) > h) + (height(u, v + dv) > h) + (height(u + du, v + dv) > h);
        return 1 - higher * 0.17;
      };
      const depth = (h * step) / CELL;
      quad(
        [
          [u, v, depth],
          [u + 1, v, depth],
          [u + 1, v + 1, depth],
          [u, v + 1, depth],
        ],
        [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)],
      );
      // laterais do degrau até o vizinho mais baixo
      for (const [du, dv, a, b] of [
        [1, 0, [1, 0], [1, 1]],
        [-1, 0, [0, 1], [0, 0]],
        [0, 1, [1, 1], [0, 1]],
        [0, -1, [0, 0], [1, 0]],
      ]) {
        const next = height(u + du, v + dv);
        if (next >= h && !(skip && skip(u + du, v + dv))) continue;
        const low = skip && skip(u + du, v + dv) ? depth - 4 : (next * step) / CELL;
        const side = dv < 0 ? 0.45 : dv > 0 ? 0.85 : 0.62;
        quad(
          [
            [u + a[0], v + a[1], low],
            [u + b[0], v + b[1], low],
            [u + b[0], v + b[1], depth],
            [u + a[0], v + a[1], depth],
          ],
          [side * 0.7, side * 0.7, side, side],
        );
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export const rockHeight = (seed, amount) => (u, v) =>
  Math.floor(noise(u / 7, v / 6, seed) * amount + noise(u / 2.3, v / 2.3, seed + 1) * amount * 0.45);
export const rockNoise = noise;

// viga de madeira em voxel, com veios; medidas em cubinhos de 5,5 cm
const WOOD_CELL = 0.055;
const woodMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

export function beamGeometry(w, h, d) {
  const size = [w, h, d].map(n => Math.max(1, Math.round(n / WOOD_CELL)));
  const long = size.indexOf(Math.max(...size));
  const box = (min, max, col, paint) => ({
    col,
    min,
    max,
    paint,
    f: (x, y, z) => x > min[0] && x < max[0] && y > min[1] && y < max[1] && z > min[2] && z < max[2],
  });
  const shapes = [box([0, 0, 0], size, 0x6a4522)];
  for (let i = 0; i < 26; i++) {
    // veios, nós e lascas ao longo do comprimento
    const min = size.map((n, axis) => Math.floor(hash(i, axis, (w * 10) | 0) * n * (axis === long ? 0.8 : 1)));
    const max = min.map((m, axis) => m + (axis === long ? 3 + Math.floor(hash(i, 9, 2) * 8) : 1));
    shapes.push(box(min, max, [0x4a2e16, 0x7d552c, 0x3a2412][i % 3], true));
  }
  const geometry = mesh(voxelize(shapes, 100), 100, woodMaterial).geometry;
  geometry.translate(-size[0] / 2, -size[1] / 2, -size[2] / 2);
  geometry.scale(WOOD_CELL, WOOD_CELL, WOOD_CELL);
  return { geometry, material: woodMaterial };
}
