// Lascas de quartzo e ouro que saltam a cada picaretada.
import { rnd } from '../util.js';

export function createChips(scene) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const materials = [new THREE.MeshBasicMaterial({ color: 0xffd24a }), new THREE.MeshLambertMaterial({ color: 0xc9bda8 })];
  const chips = Array.from({ length: 28 }, (_, i) => {
    const mesh = new THREE.Mesh(geometry, materials[i % 2]);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, speed: new THREE.Vector3(), life: 0 };
  });
  return {
    burst(at, side) {
      for (const chip of chips) {
        chip.life = rnd(0.35, 0.7);
        chip.mesh.visible = true;
        chip.mesh.position.set(at.x - side * 0.15, at.y + rnd(-0.15, 0.15), at.z + rnd(-0.15, 0.15));
        chip.mesh.scale.setScalar(rnd(0.012, 0.035));
        chip.speed.set(-side * rnd(0.3, 1.3), rnd(-0.3, 1.3), rnd(-0.7, 0.7));
      }
    },
    update(dt) {
      for (const chip of chips) {
        if (chip.life <= 0) continue;
        chip.life -= dt;
        chip.mesh.visible = chip.life > 0;
        chip.speed.y -= 6 * dt;
        chip.mesh.position.addScaledVector(chip.speed, dt);
        chip.mesh.rotation.x += dt * 9;
        chip.mesh.rotation.y += dt * 7;
      }
    },
  };
}
