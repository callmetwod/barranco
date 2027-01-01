// Ícones: o retrato do próprio modelo em voxel, com uma luz dura de um lado só.
import { voxelize, mesh } from '../voxel.js';
import { itens, nivel1 } from './modelos.js';

let cache = null;

export function icones(material) {
  if (cache) return cache;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(192, 192, false);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(22, 1, 1, 2000);
  const warm = new THREE.DirectionalLight(0xffc078, 1.6),
    cold = new THREE.DirectionalLight(0x8090b8, 0.8);
  warm.position.set(-1, 0.8, 0.7);
  cold.position.set(1.2, 0.5, -0.4);
  scene.add(new THREE.AmbientLight(0x6a5850, 1), warm, cold);
  const lists = {
    remedio: itens.remedio,
    bombinha: itens.bombinha,
    lampiao: itens.lampiao,
    picareta: itens.picareta,
    lampiao1: nivel1.lampiao,
    picareta1: nivel1.picareta,
  };
  cache = {};
  for (const [id, list] of Object.entries(lists)) {
    const model = mesh(voxelize(list, 66), 48, material),
      group = new THREE.Group();
    model.rotation.y = 0.4;
    group.add(model);
    if (id.startsWith('picareta')) group.rotation.z = -0.75;
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group),
      center = box.getCenter(new THREE.Vector3()),
      size = box.getSize(new THREE.Vector3()),
      distance = Math.max(size.x, size.y) / 2 / Math.tan((11 * Math.PI) / 180) + size.z / 2;
    camera.position.set(center.x, center.y + distance * 0.18, center.z + distance);
    camera.lookAt(center);
    renderer.render(scene, camera);
    cache[id] = renderer.domElement.toDataURL();
    scene.remove(group);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return cache;
}
