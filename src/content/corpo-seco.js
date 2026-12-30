// Corpo-seco do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { ell, cap, paint } from '../voxel.js';
import { rig } from '../models/rig.js';

const DRY = 0x7c7360, DRY2 = 0x4e4638, BLOOD = 0x8a0f0c, DARK = 0x140c08;

// Os olhos não recebem luz nem neblina: aparecem mesmo no breu.
function addEyes(head) {
  const geometry = new THREE.BoxGeometry(.05, .035, .02);
  const material = new THREE.MeshBasicMaterial({ color: 0xff2a14, fog: false });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geometry, material);
    eye.position.set(side * .054, .148, .205);
    head.add(eye);
  }
}

export function createCorpoSeco() {
  const model = rig({
  legL:[[-7,38,0],[cap([-6,38,0],[-9,20,4],3.5,2.6,DRY),cap([-9,20,4],[-8,4,0],2.6,2.2,DRY),ell([-8,3,4],[4,3,8],DRY2)]],
  legR:[[7,38,0],[cap([6,38,0],[9,20,4],3.5,2.6,DRY),cap([9,20,4],[8,4,0],2.6,2.2,DRY),ell([8,3,4],[4,3,8],DRY2)]],
  body:[[0,38,0],[cap([0,38,0],[0,58,7],6,10,DRY),ell([0,38,0],[9,6,7],DRY2),paint(ell([0,47,12],[11,1,8],DRY2)),paint(ell([0,52,13],[12,1,8],DRY2)),paint(ell([0,57,15],[12,1,8],DRY2)),paint(ell([6,50,10],[4,7,8],BLOOD))]],
  armL:[[-11,58,6],[cap([-11,58,6],[-18,44,16],2.8,2,DRY),cap([-18,44,16],[-14,36,30],2,1.6,DRY),ell([-14,36,32],[3.5,2,4],DRY2)]],
  armR:[[11,58,6],[cap([11,58,6],[18,44,16],2.8,2,DRY),cap([18,44,16],[14,36,30],2,1.6,DRY),ell([14,36,32],[3.5,2,4],DRY2)]],
  head:[[0,62,9],[ell([0,71,11],[10,11,10],DRY),paint(ell([-4,73,20],[3.4,3,5],DARK)),paint(ell([4,73,20],[3.4,3,5],DARK)),paint(ell([0,64,19],[5,2.5,6],DARK)),paint(ell([2,79,13],[7,4,8],DRY2))]]
});
  addEyes(model.G.head);
  return model;
}
