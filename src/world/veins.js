// Veio de ouro: quartzo branco rasgando a parede, com pepitas cravadas (é assim que ele aparece na rocha).
import { ell, voxelize, mesh, hash } from '../voxel.js';
import { SEGMENTS, segmentZ } from '../config.js';
import { rnd } from '../util.js';

const rock = new THREE.MeshLambertMaterial({ vertexColors: true });

function stone(side) {
  const shapes = [];
  // em centímetros: x sai da parede (para o lado do túnel), z corre ao longo dela
  for (let i = 0; i < 7; i++) {
    const y = -30 + i * 10,
      z = -26 + i * 9;
    shapes.push(ell([-side * rnd(-8, -4), y + rnd(-4, 4), z + rnd(-5, 5)], [14, rnd(10, 15), rnd(11, 16)], 0x3c2a1e));
  }
  for (let i = 0; i < 10; i++) {
    // o filete de quartzo, na diagonal
    const y = -28 + i * 6.3,
      z = -25 + i * 5.6;
    shapes.push(ell([-side * rnd(5, 8), y + rnd(-2, 2), z + rnd(-2, 2)], [6, rnd(4.5, 7), rnd(5, 8)], i % 3 ? 0xa89c88 : 0x7d7060));
  }
  const part = mesh(voxelize(shapes, 40), 64, rock); // cubinhos de 2,5 cm
  part.scale.setScalar(0.01);
  return part;
}

// O ouro pega a luz do lampião de longe: um risco em cruz, no mesmo grão do resto
function glintMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 9;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(255,190,60,.55)';
  g.fillRect(4, 0, 1, 9);
  g.fillRect(0, 4, 9, 1);
  g.fillRect(3, 3, 3, 3);
  g.fillStyle = '#fff3c4';
  g.fillRect(4, 2, 1, 5);
  g.fillRect(2, 4, 5, 1);
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  return map;
}

export function buildVeins(scene) {
  const star = glintMap();
  const gold = new THREE.MeshLambertMaterial({ color: 0xd9a328, emissive: 0x3a2600 });
  const nugget = new THREE.BoxGeometry(1, 1, 1);
  const veins = [];
  for (let i = 1; i <= SEGMENTS; i++) {
    const side = i % 2 ? 1 : -1;
    const group = new THREE.Group();
    group.add(stone(side));
    // pepitas miúdas acompanhando o filete, num desenho só
    const nuggets = new THREE.InstancedMesh(nugget, gold, 18),
      dummy = new THREE.Object3D();
    for (let k = 0; k < 18; k++) {
      const t = k / 17;
      dummy.position.set(-side * rnd(0.12, 0.145), -0.27 + t * 0.55 + rnd(-0.035, 0.035), -0.24 + t * 0.49 + rnd(-0.045, 0.045));
      dummy.scale.setScalar(0.018 + hash(k, i, 3) * 0.03);
      dummy.rotation.set(rnd(0, 1), rnd(0, 1), rnd(0, 1));
      dummy.updateMatrix();
      nuggets.setMatrixAt(k, dummy.matrix);
    }
    nuggets.frustumCulled = false;
    group.add(nuggets);
    group.position.set(side * 1.17, 1.15, segmentZ(i) - 3.1);
    scene.add(group);
    const glint = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: star,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    glint.position.set(side * 0.98, 1.2, group.position.z + 0.1);
    glint.visible = false;
    scene.add(glint);
    veins.push({ group, glint, hits: 3, side });
  }
  return { veins, gold };
}
