// Torrões que caem quando alguma coisa entra na terra.
import { rnd } from '../util.js';

const COUNT = 60;

export function createDirt(scene) {
  const geometry = new THREE.BoxGeometry(0.07, 0.07, 0.07);
  const material = new THREE.MeshLambertMaterial({ color: 0x8a4422 });
  const bits = Array.from({ length: COUNT }, () => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, speed: new THREE.Vector3(), life: 0 };
  });
  let next = 0,
    wait = 0;

  return {
    // side: 0 = parede do fundo; -1 ou 1 = parede da esquerda ou da direita
    spill(dt, x, z, side = 0) {
      wait -= dt;
      while (wait <= 0) {
        wait += 0.03;
        const bit = bits[next++ % COUNT];
        const along = rnd(-0.6, 0.6),
          out = rnd(0.1, 0.8);
        bit.mesh.position.set(side ? x - side * rnd(0, 0.2) : x + along, rnd(0.2, 1.9), side ? z + along : z + rnd(0, 0.2));
        bit.mesh.scale.setScalar(rnd(0.5, 1.6));
        bit.speed.set(side ? -side * out : rnd(-0.4, 0.4), rnd(-0.2, 0.6), side ? rnd(-0.4, 0.4) : out);
        bit.life = 1.6;
        bit.mesh.visible = true;
      }
    },
    update(dt) {
      for (const bit of bits) {
        if (!bit.mesh.visible) continue;
        bit.life -= dt;
        bit.speed.y -= 5 * dt;
        bit.mesh.position.addScaledVector(bit.speed, dt);
        if (bit.mesh.position.y < 0.03) {
          bit.mesh.position.y = 0.03;
          bit.speed.set(0, 0, 0);
        }
        if (bit.life <= 0) bit.mesh.visible = false;
      }
    },
    reset() {
      for (const bit of bits) bit.mesh.visible = false;
    },
  };
}
