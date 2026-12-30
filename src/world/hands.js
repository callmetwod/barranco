// O que o personagem segura: picareta e lampião, presos à câmera.
function box(w, h, d, color, x, y, z, unlit) {
  const Material = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new Material({ color }));
  mesh.position.set(x, y, z);
  return mesh;
}

export function createHands(camera) {
  const pickaxe = new THREE.Group();
  pickaxe.add(
    box(.035, .42, .035, 0x7a4a22, 0, 0, 0),
    box(.28, .045, .045, 0x9a9da4, 0, .21, 0),
    box(.08, .1, .09, 0x8a5436, 0, -.13, .01),
  );
  const flame = box(.035, .06, .035, 0xffd27a, -.13, -.33, -.62, true);
  camera.add(pickaxe, flame, box(.09, .02, .09, 0x3a2e22, -.13, -.28, -.62), box(.09, .02, .09, 0x3a2e22, -.13, -.38, -.62));
  return { pickaxe, flame };
}
