// O túnel: paredes em relevo de voxel, escoras, saída e veios de ouro.
import { CELL, relief, rockHeight, rockNoise, beamGeometry } from './rock.js';
import { rnd } from '../util.js';
import { SEGMENT_LENGTH, SEGMENTS, END_WALL_Z, segmentZ } from '../config.js';

const HALF = 1.46, ROOF = 2.66;

function buildWalls(scene) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const add = options => scene.add(new THREE.Mesh(relief(options), material));
  const cells = length => Math.round(length / CELL);
  const first = cells(END_WALL_Z - .2), last = cells(2);
  const chunk = cells(SEGMENT_LENGTH);   // em pedaços, para o aparelho só desenhar o que está perto

  for (let u0 = first; u0 < last; u0 += chunk) {
    const u1 = Math.min(last, u0 + chunk);
    for (const side of [-1, 1]) {
      add({
        u0, u1, v0: -2, v1: cells(ROOF) + 2,
        at: (u, v, d) => [side * (HALF - d * CELL), v * CELL, u * CELL],
        relief: rockHeight(side + 4, 2.6),
        paint: (u, v) => rockNoise(u / 11, v / 3, 6) > .58 ? 0x66361f : v < 6 ? 0x3a2415 : 0x4e2e1a,
      });
    }
    add({   // chão batido, quase liso
      u0, u1, v0: -18, v1: 18, step: CELL / 4,
      at: (u, v, d) => [v * CELL, -.03 + d * CELL, u * CELL],
      relief: rockHeight(11, 1.7),
      paint: (u, v) => rockNoise(u / 5, v / 5, 8) > .6 ? 0x46301f : 0x35241a,
    });
    add({
      u0, u1, v0: -18, v1: 18,
      at: (u, v, d) => [v * CELL, ROOF - d * CELL, u * CELL],
      relief: rockHeight(21, 2.4),
      paint: () => 0x332014,
    });
  }
  // o fundo: barranco cru, com terra desmoronada no pé
  const lumps = rockHeight(31, 4);
  add({
    u0: -18, u1: 18, v0: -1, v1: cells(ROOF) + 2,
    at: (u, v, d) => [u * CELL, v * CELL, END_WALL_Z + d * CELL],
    relief: (u, v) => lumps(u, v) + Math.max(0, Math.floor((10 - v) * .45 + rockNoise(u / 3, v / 3, 41) * 2 - 1)),
    paint: (u, v) => v < 8 ? 0x5a2c18 : rockNoise(u / 6, v / 5, 33) > .52 ? 0x6a3520 : 0x452718,
  });
}

function beam(scene, shape, x, y, z, tilt = 0) {
  const mesh = new THREE.Mesh(shape.geometry, shape.material);
  mesh.position.set(x, y, z);
  mesh.rotation.z = tilt;
  scene.add(mesh);
}

function buildSupports(scene) {
  const post = beamGeometry(.22, 2.6, .22), top = beamGeometry(2.8, .22, .22);
  for (let i = 0; i <= SEGMENTS + 1; i++) {
    const z = segmentZ(i) - .4 + (i === 0 ? 0 : 2) - 2;
    beam(scene, post, -1.28, 1.2, z);
    beam(scene, post, 1.28, 1.2, z);
    beam(scene, top, 0, 2.45, z);
  }
}

function buildExit(scene) {
  const daylight = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), new THREE.MeshBasicMaterial({ color: 0x5c6880, fog: false }));
  daylight.position.set(0, 1.1, 2.3);
  daylight.rotation.y = Math.PI;
  scene.add(daylight);
  return daylight;
}

function buildVeins(scene) {
  const gold = new THREE.MeshLambertMaterial({ color: 0xffc93a, emissive: 0x3a2600 });
  const nugget = new THREE.BoxGeometry(.075, .075, .075);
  const veins = [];
  for (let i = 1; i <= SEGMENTS; i++) {
    const group = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const block = new THREE.Mesh(nugget, gold);
      block.position.set(rnd(-.06, .06), rnd(-.3, .3), rnd(-.35, .35));
      group.add(block);
    }
    group.position.set((i % 2 ? 1 : -1) * 1.12, 1.2, segmentZ(i) - 3.5);
    scene.add(group);
    veins.push({ group, hits: 3 });
  }
  return { veins, gold };
}

// escora caída no fundo: ninguém passou daqui
function buildCaveIn(scene) {
  beam(scene, beamGeometry(2.6, .18, .18), -.15, .95, END_WALL_Z + .75, .62);
  beam(scene, beamGeometry(1.7, .18, .18), .7, .5, END_WALL_Z + .8, -.95);
}

export function buildMine(scene) {
  buildWalls(scene);
  buildCaveIn(scene);
  buildSupports(scene);
  return { exit: buildExit(scene), ...buildVeins(scene) };
}
