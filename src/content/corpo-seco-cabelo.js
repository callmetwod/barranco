// Cabelo do Corpo-seco: mechas soltas com gravidade, que balançam quando ele se mexe.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { rnd } from '../util.js';

const U = .0135;
const NODES = 7;
// raiz de cada mecha na cabeça (unidades do modelo, relativas ao pivô) e comprimento
const LOCKS = [
  [-7.5, 3, 13, 24], [-8.2, 5, 8, 36], [-7, 7, 4, 44], [-4, 9, 3, 40], [-1, 10, 2, 46], [2, 10, 3, 38],
  [5, 9, 3, 45], [7.4, 7, 6, 34], [8.2, 5, 10, 40], [7.5, 3, 14, 20], [-5.5, 6, 16, 12], [-2, 8, 17, 9],
  [3, 8, 17, 14], [5.8, 6, 16, 26], [-8, 2, 10, 30], [8, 2, 8, 30], [-3, 9, 8, 34], [3.5, 9, 9, 30],
];

export function createHair(head, scale) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial({ color: 0x1d150f });
  const mesh = new THREE.InstancedMesh(geometry, material, LOCKS.length * (NODES - 1));
  mesh.frustumCulled = false;
  mesh.visible = false;

  const locks = LOCKS.map(([x, y, z, length]) => ({
    root: new THREE.Vector3(x * U, y * U, z * U),
    gap: length * rnd(.8, 1.1) * U * scale / (NODES - 1),
    nodes: Array.from({ length: NODES }, () => ({ p: new THREE.Vector3(), old: new THREE.Vector3() })),
  }));

  const anchor = new THREE.Vector3(), skull = new THREE.Vector3(), move = new THREE.Vector3();
  const direction = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dummy = new THREE.Object3D();
  const SKULL = 7.6 * U * scale;
  let fresh = true;

  function update(dt) {
    head.updateWorldMatrix(true, false);
    head.localToWorld(skull.set(0, 0, 11 * U));
    let i = 0;
    for (const lock of locks) {
      head.localToWorld(anchor.copy(lock.root));
      const { nodes, gap } = lock;
      if (fresh || nodes[0].p.distanceTo(anchor) > .9) {
        nodes.forEach((n, k) => { n.p.copy(anchor).y -= gap * k; n.old.copy(n.p); });
      }
      nodes[0].p.copy(anchor);
      for (let k = 1; k < NODES; k++) {
        const node = nodes[k];
        move.copy(node.p).sub(node.old).multiplyScalar(.9);   // inércia com um pouco de atrito
        node.old.copy(node.p);
        node.p.add(move);
        node.p.y -= 7 * dt * dt;
        direction.copy(node.p).sub(skull);                    // não atravessa o crânio
        if (direction.length() < SKULL) node.p.copy(skull).addScaledVector(direction.normalize(), SKULL);
        if (node.p.y < .02) node.p.y = .02;
        direction.copy(node.p).sub(nodes[k - 1].p).normalize();
        node.p.copy(nodes[k - 1].p).addScaledVector(direction, gap);
        dummy.position.copy(node.p).addScaledVector(direction, -gap / 2);
        dummy.quaternion.setFromUnitVectors(up, direction);
        const width = (.034 - k * .0032) * scale / 1.6;
        dummy.scale.set(width, gap * 1.15, width);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    fresh = false;
  }

  return { mesh, update, reset() { fresh = true; } };
}
