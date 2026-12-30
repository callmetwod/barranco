// Torrões que caem quando alguma coisa entra na terra.
import { rnd } from '../util.js';

const COUNT = 60;

export function createDirt(scene) {
  const geometry = new THREE.BoxGeometry(.07, .07, .07);
  const material = new THREE.MeshLambertMaterial({ color: 0x8a4422 });
  const bits = Array.from({ length: COUNT }, () => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, speed: new THREE.Vector3(), life: 0 };
  });
  let next = 0, wait = 0;

  return {
    spill(dt, x, z) {
      wait -= dt;
      while (wait <= 0) {
        wait += .03;
        const bit = bits[next++ % COUNT];
        bit.mesh.position.set(x + rnd(-.6, .6), rnd(.2, 1.9), z + rnd(0, .2));
        bit.mesh.scale.setScalar(rnd(.5, 1.6));
        bit.speed.set(rnd(-.4, .4), rnd(-.2, .6), rnd(.1, .8));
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
        if (bit.mesh.position.y < .03) { bit.mesh.position.y = .03; bit.speed.set(0, 0, 0); }
        if (bit.life <= 0) bit.mesh.visible = false;
      }
    },
    reset() { for (const bit of bits) bit.mesh.visible = false; },
  };
}
