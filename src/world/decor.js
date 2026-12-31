// Coisas largadas na mina (trilho, pedras, raízes), poeira no ar e a sombra debaixo do bicho.
import { hash } from '../voxel.js';
import { rnd } from '../util.js';
import { END_WALL_Z } from '../config.js';

// muitas caixas num desenho só, para pesar pouco no celular
function boxes(scene, list) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), list.length);
  const dummy = new THREE.Object3D(),
    color = new THREE.Color();
  list.forEach(([position, size, hex, turn = [0, 0, 0]], i) => {
    dummy.position.set(...position);
    dummy.scale.set(...size);
    dummy.rotation.set(...turn);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHex(hex));
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
}

export function buildDecor(scene) {
  const list = [];
  for (let z = 2; z > END_WALL_Z + 1.2; z -= 0.55) {
    // dormentes e trilhos
    const k = Math.round(z * 10);
    list.push([[rnd(-0.04, 0.04), 0.01, z], [1, 0.045, 0.14], 0x3a2414, [0, rnd(-0.09, 0.09), 0]]);
    for (const x of [-0.34, 0.34]) {
      if (hash(k, x > 0 ? 1 : 0, 4) > 0.1) list.push([[x, 0.055, z], [0.055, 0.05, 0.56], 0x6b4a3a]);
    }
  }
  for (let i = 0; i < 230; i++) {
    // pedregulho encostado nas paredes
    const side = i % 2 ? 1 : -1,
      size = rnd(0.06, 0.24);
    list.push([
      [side * rnd(0.95, 1.4), size * 0.25, rnd(END_WALL_Z, 1.5)],
      [size, size * rnd(0.5, 0.9), size],
      [0x4a2a18, 0x5e3420, 0x33241c][i % 3],
      [rnd(-0.4, 0.4), rnd(0, 3), rnd(-0.4, 0.4)],
    ]);
  }
  for (let i = 0; i < 46; i++) {
    // raízes penduradas no teto
    const x = rnd(-1.25, 1.25),
      z = rnd(END_WALL_Z, 0),
      length = rnd(0.15, Math.abs(x) > 0.7 ? 0.9 : 0.35);
    list.push([[x, 2.6 - length / 2, z], [0.022, length, 0.022], 0x4a3018, [rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2)]]);
  }
  boxes(scene, list);
}

// poeira parada no ar da mina (presa no lugar: quem anda passa por ela)
export function createDust(scene) {
  const count = 420;
  const seeds = Array.from({ length: count }, () => [rnd(-1.2, 1.2), rnd(0.3, 2.4), rnd(END_WALL_Z + 0.6, 0), rnd(0, 6)]);
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xc89870,
    size: 0.008,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  return {
    update(time, lit) {
      points.visible = lit;
      if (!lit) return;
      seeds.forEach(([x, y, z, phase], i) => {
        positions[i * 3] = x + Math.sin(time * 0.12 + phase) * 0.06;
        positions[i * 3 + 1] = y + Math.sin(time * 0.09 + phase * 2) * 0.08;
        positions[i * 3 + 2] = z;
      });
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

// manchas escuras onde ele toca o chão: sem elas, parece que flutua
export function createShadow(scene, creature) {
  const geometry = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5, depthWrite: false });
  const spots = Array.from({ length: creature.animate.limbs.length + 1 }, () => {
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  });
  return function update() {
    const on = creature.root.visible && creature.root.position.y > -0.3;
    spots.forEach(spot => {
      spot.visible = on;
    });
    if (!on) return;
    creature.animate.limbs.forEach((limb, i) => {
      spots[i].position.set(limb.pos.x, 0.075, limb.pos.z);
      spots[i].scale.setScalar(Math.max(0.04, 0.17 - limb.pos.y * 0.35));
    });
    const body = spots[spots.length - 1];
    body.position.set(creature.root.position.x, 0.07, creature.root.position.z);
    body.scale.setScalar(0.45);
  };
}
