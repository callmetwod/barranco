// O que o personagem segura: picareta e lampião, presos à câmera.
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

const solid = color => new THREE.MeshLambertMaterial({ color });

// halo suave em volta da chama
function createGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
}

function createLamp() {
  const lamp = new THREE.Group();
  const iron = solid(0x4a3a28), brass = solid(0x8a6a2e);
  iron.emissive.setHex(0x120c06);
  brass.emissive.setHex(0x1c1206);
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd0e0, transparent: true, opacity: .07, depthWrite: false });

  lamp.add(
    box(.11, .022, .11, brass, 0, -.085),
    box(.092, .032, .092, iron, 0, -.06),
    box(.04, .014, .04, brass, 0, -.038),
    box(.082, .11, .082, glass, 0, .012),
    box(.108, .018, .108, brass, 0, .076),
    box(.072, .022, .072, iron, 0, .096),
    box(.04, .016, .04, brass, 0, .115),
    box(.007, .062, .007, iron, -.045, .128),
    box(.007, .062, .007, iron, .045, .128),
    box(.097, .007, .007, iron, 0, .159),
  );
  for (const x of [-.044, .044]) for (const z of [-.044, .044]) lamp.add(box(.007, .12, .007, iron, x, .012, z));

  const flame = new THREE.Group();
  flame.position.y = -.032;
  const outer = new THREE.MeshBasicMaterial(), core = new THREE.MeshBasicMaterial();
  flame.add(
    box(.036, .034, .02, outer, 0, .017),
    box(.026, .026, .02, outer, 0, .045),
    box(.012, .022, .02, outer, .003, .067),
    box(.016, .03, .004, core, 0, .019, .012),
  );
  const glow = createGlow();
  glow.position.set(0, 0, .05);
  lamp.add(flame, glow);
  return { lamp, flame, outer, core, glow };
}

export function createHands(camera) {
  const pickaxe = new THREE.Group();
  pickaxe.add(
    box(.035, .42, .035, solid(0x7a4a22)),
    box(.28, .045, .045, solid(0x9a9da4), 0, .21),
    box(.08, .1, .09, solid(0x8a5436), 0, -.13, .01),
  );

  const { lamp, flame, outer, core, glow } = createLamp();
  lamp.position.set(-.125, -.27, -.6);
  camera.add(pickaxe, lamp);

  const good = { outer: new THREE.Color(0xff9a2a), core: new THREE.Color(0xfff0b0) };
  const bad = { outer: new THREE.Color(0x2440e0), core: new THREE.Color(0x8fb0ff) };
  const weak = { outer: new THREE.Color(0xd8d2a8), core: new THREE.Color(0xffffff) };   // meio do caminho: pálida

  // quality: 1 = ar bom, 0 = sem ar. height: 0 = apagada, ~1 = acesa.
  function updateLamp({ quality, height, time }) {
    flame.visible = glow.visible = height > 0;
    const [from, to, mix] = quality > .5 ? [weak, good, quality * 2 - 1] : [bad, weak, quality * 2];
    outer.color.copy(from.outer).lerp(to.outer, mix);
    core.color.copy(from.core).lerp(to.core, mix);
    flame.scale.set(.6 + .4 * quality, Math.max(.001, (.25 + .75 * quality) * height), 1);
    flame.rotation.z = Math.sin(time * 9) * .06;
    glow.material.color.copy(outer.color);
    glow.scale.setScalar(Math.max(.001, (.06 + .2 * quality) * height));
  }

  return { pickaxe, lamp, updateLamp };
}
