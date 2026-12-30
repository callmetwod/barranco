// O túnel: paredes em blocos (um único desenho), escoras, saída e veios de ouro.
import { hash } from '../voxel.js';
import { rnd } from '../util.js';
import { pixelTexture } from './blocks.js';
import { SEGMENT_LENGTH, SEGMENTS, END_WALL_Z, segmentZ } from '../config.js';

const BLOCK = .25;

function buildWalls(scene) {
  const blocks = [];
  const zEnd = END_WALL_Z - BLOCK;
  for (let z = 2; z > zEnd; z -= BLOCK) {
    for (let y = 0; y < 2.75; y += BLOCK) {
      for (const side of [-1, 1]) {
        const j = hash(Math.round(z / BLOCK), Math.round(y / BLOCK), side + 3);
        blocks.push([side * (1.5 + (j > .7 ? -.13 : j > .35 ? 0 : .1)), y, z, j, y > .4 ? 0x4e2e1a : 0x3a2415]);
      }
    }
    for (let x = -1.375; x < 1.4; x += BLOCK) {
      const a = hash(Math.round(x / BLOCK), Math.round(z / BLOCK), 1);
      const b = hash(Math.round(x / BLOCK), Math.round(z / BLOCK), 2);
      blocks.push([x, -.14 + (a > .85 ? .07 : 0), z, a, 0x39261a]);
      blocks.push([x, 2.7 + (b > .7 ? -.14 : 0), z, b, 0x332014]);
    }
  }
  // o fundo: barranco cru, com terra desmoronada no pé
  for (let x = -1.625; x < 1.7; x += BLOCK) {
    for (let y = 0; y < 2.9; y += BLOCK) {
      const a = hash(Math.round(x / BLOCK), Math.round(y / BLOCK), 7);
      // manchas grandes de pedra saltada, para não parecer parede de tijolo
      const lump = hash(Math.floor((x + y * .6) / .75), Math.floor((y - x * .3) / .6), 9);
      const bulge = lump * .45 + a * .12;
      blocks.push([x, y, END_WALL_Z + bulge, a * .5 + lump * .5, lump > .6 ? 0x6a3520 : 0x3f2416]);
      if (y < .8 && a + (.8 - y) > .95) blocks.push([x, y, END_WALL_Z + BLOCK + bulge, a, 0x5a2c18]);
    }
  }
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), new THREE.MeshLambertMaterial({ map: pixelTexture() }), blocks.length);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  blocks.forEach(([x, y, z, shade, base], i) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
    walls.setColorAt(i, color.setHex(base).multiplyScalar(.75 + shade * .55));
  });
  walls.frustumCulled = false;
  scene.add(walls);
}

function buildSupports(scene) {
  const wood = new THREE.MeshLambertMaterial({ color: 0x6a4522, map: pixelTexture() });
  const beam = (w, h, d, x, y, z) => {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const uv = geometry.attributes.uv;   // repete a textura no comprimento, sem esticar os pixels
    const long = Math.max(w, h) / BLOCK;
    for (let i = 0; i < uv.count; i++) {
      if (w > h) uv.setX(i, uv.getX(i) * long); else uv.setY(i, uv.getY(i) * long);
    }
    const mesh = new THREE.Mesh(geometry, wood);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  for (let i = 0; i <= SEGMENTS + 1; i++) {
    const z = segmentZ(i) - .4 + (i === 0 ? 0 : 2) - 2;
    beam(.22, 2.6, .22, -1.28, 1.2, z);
    beam(.22, 2.6, .22, 1.28, 1.2, z);
    beam(2.8, .22, .22, 0, 2.45, z);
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
  const wood = new THREE.MeshLambertMaterial({ color: 0x55361b });
  for (const [length, x, y, tilt] of [[2.6, -.15, .95, .62], [1.7, .7, .5, -.95]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(length, .18, .18), wood);
    beam.position.set(x, y, END_WALL_Z + .7);
    beam.rotation.z = tilt;
    scene.add(beam);
  }
}

export function buildMine(scene) {
  buildWalls(scene);
  buildCaveIn(scene);
  buildSupports(scene);
  return { exit: buildExit(scene), ...buildVeins(scene) };
}
