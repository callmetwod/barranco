// O túnel: paredes em relevo de voxel e escoras. Saída, veios e objetos ficam nos arquivos ao lado.
import { CELL, relief, rockHeight, rockNoise, beamGeometry } from './rock.js';
import { buildExit, MOUTH_Z } from './exit.js';
import { buildVeins } from './veins.js';
import { buildProps } from './props.js';
import { SEGMENT_LENGTH, SEGMENTS, END_WALL_Z, segmentZ } from '../config.js';

const HALF = 1.46,
  ROOF = 2.66;

function buildWalls(scene) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = options => scene.add(new THREE.Mesh(relief(options), material));
  const cells = length => Math.round(length / CELL);
  const first = cells(END_WALL_Z - 0.2),
    last = cells(MOUTH_Z);
  const chunk = cells(SEGMENT_LENGTH); // em pedaços, para o aparelho só desenhar o que está perto

  for (let u0 = first; u0 < last; u0 += chunk) {
    const u1 = Math.min(last, u0 + chunk);
    for (const side of [-1, 1]) {
      add({
        u0,
        u1,
        v0: -2,
        v1: cells(ROOF) + 2,
        at: (u, v, d) => [side * (HALF - d * CELL), v * CELL, u * CELL],
        relief: rockHeight(side + 4, 2.3),
        paint: (u, v) => (rockNoise(u / 11, v / 3, 6) > 0.58 ? 0x51321f : v < 6 ? 0x362316 : 0x432b1b),
      });
    }
    add({
      // chão batido, quase liso
      u0,
      u1,
      v0: -18,
      v1: 18,
      step: CELL / 4,
      at: (u, v, d) => [v * CELL, -0.03 + d * CELL, u * CELL],
      relief: rockHeight(11, 1.7),
      paint: (u, v) => (rockNoise(u / 5, v / 5, 8) > 0.6 ? 0x3f2d1f : 0x34251a),
    });
    add({
      u0,
      u1,
      v0: -18,
      v1: 18,
      at: (u, v, d) => [v * CELL, ROOF - d * CELL, u * CELL],
      relief: rockHeight(21, 2.4),
      paint: () => 0x332014,
    });
  }
  // o fundo: barranco cru, com terra desmoronada no pé
  const lumps = rockHeight(31, 4);
  add({
    u0: -18,
    u1: 18,
    v0: -1,
    v1: cells(ROOF) + 2,
    at: (u, v, d) => [u * CELL, v * CELL, END_WALL_Z + d * CELL],
    relief: (u, v) => lumps(u, v) + Math.max(0, Math.floor((10 - v) * 0.45 + rockNoise(u / 3, v / 3, 41) * 2 - 1)),
    paint: (u, v) => (v < 8 ? 0x432618 : rockNoise(u / 6, v / 5, 33) > 0.52 ? 0x4a2d1d : 0x3b2618),
  });
}

function beam(scene, shape, x, y, z, tilt = 0) {
  const mesh = new THREE.Mesh(shape.geometry, shape.material);
  mesh.position.set(x, y, z);
  mesh.rotation.z = tilt;
  scene.add(mesh);
}

function buildSupports(scene) {
  const post = beamGeometry(0.22, 2.6, 0.22),
    top = beamGeometry(2.8, 0.22, 0.22);
  for (let i = 0; i <= SEGMENTS + 1; i++) {
    const z = segmentZ(i) - 0.4 + (i === 0 ? 0 : 2) - 2;
    beam(scene, post, -1.28, 1.2, z);
    beam(scene, post, 1.28, 1.2, z);
    beam(scene, top, 0, 2.45, z);
  }
}

// escora caída no fundo: ninguém passou daqui
function buildCaveIn(scene) {
  beam(scene, beamGeometry(2.6, 0.18, 0.18), -0.15, 0.95, END_WALL_Z + 0.75, 0.62);
  beam(scene, beamGeometry(1.7, 0.18, 0.18), 0.7, 0.5, END_WALL_Z + 0.8, -0.95);
}

export function buildMine(scene) {
  buildWalls(scene);
  buildCaveIn(scene);
  buildSupports(scene);
  const candle = buildProps(scene);
  return { candle, exit: buildExit(scene), ...buildVeins(scene) };
}
