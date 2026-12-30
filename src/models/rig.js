import { voxelize, mesh } from '../voxel.js';

const RESOLUTION = 48;   // altura do boneco em blocos
const SCALE = .0135;     // unidades do modelo -> unidades do mundo

const material = new THREE.MeshLambertMaterial({ vertexColors: true });

// Monta um boneco em peças. Cada peça gira em torno do próprio pivô.
export function rig(definitions, resolution = RESOLUTION) {
  const root = new THREE.Group();
  const G = {};
  for (const name in definitions) {
    const [pivot, shapes] = definitions[name];
    const group = new THREE.Group();
    const part = mesh(voxelize(shapes, resolution), resolution, material);
    part.scale.setScalar(SCALE);
    group.position.set(pivot[0] * SCALE, pivot[1] * SCALE, pivot[2] * SCALE);
    part.position.copy(group.position).negate();
    group.add(part);
    root.add(group);
    G[name] = group;
  }
  return { root, G };
}
