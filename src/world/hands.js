// O que o personagem segura: picareta numa mão, lampião na outra, e o isqueiro para reacender.
// Tudo preso à câmera. `rules` dizem só se o lampião está aceso; aqui é a encenação.
import { ell, cap, paint, voxelize, mesh } from '../voxel.js';
import { rnd } from '../util.js';
import { LIGHT_SECONDS, SNUFF_SECONDS } from '../config.js';

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

const solid = color => new THREE.MeshLambertMaterial({ color });
const clamp = k => Math.max(0, Math.min(1, k));
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// peça em voxel miúdo: cada bloco tem 5 mm
const VOXEL = .005;
// as mãos ficam coladas na câmera, de costas para o lampião: a sombra é pintada e o brilho vem de `update`
const paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
function shade(geometry) {
  const color = geometry.attributes.color, normal = geometry.attributes.normal;
  for (let i = 0; i < color.count; i++) {
    const k = .7 + normal.getY(i) * .3 - normal.getX(i) * .18 + Math.max(0, normal.getZ(i)) * .12;
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
}
function sculpt(shapes) {
  const part = mesh(voxelize(shapes, 100), 100, paintMaterial);
  shade(part.geometry);
  part.scale.setScalar(VOXEL);
  return part;
}

const SKIN = 0x9a6440, KNUCKLE = 0x7c4a2e, DIRT = 0x5a3320, SLEEVE = 0x4a4436, CUFF = 0x2f2b22;
const WOOD = 0x6e421f, LEATHER = 0x2e1c10, IRON = 0x6d7078, EDGE = 0xb9bcc4, RUST = 0x7a3c1c;

// mão fechada em volta de um cabo vertical, com o braço saindo para baixo e para o lado
function gripHand(y, side) {
  const shapes = [ell([side * 5, y - 6, 1], [7, 10, 7], SKIN)];
  for (let k = 0; k < 4; k++) {
    const h = y - k * 4.6;
    shapes.push(cap([side * 7, h, -3], [side * -1, h, 6], 2.4, 2.3, SKIN), cap([side * -1, h, 6], [side * -6, h, 0], 2.3, 2, KNUCKLE));
  }
  shapes.push(
    cap([side * 6, y + 2, -2], [side * -4, y + 4, 4], 2.8, 2.2, SKIN),            // polegar
    cap([side * 7, y - 12, 0], [side * 15, y - 25, 5], 6, 6.5, SKIN),             // pulso
    cap([side * 14, y - 23, 5], [side * 40, y - 62, 18], 8, 11, SLEEVE),
    paint(ell([side * 15, y - 25, 5], [9, 4, 9], CUFF)),
    paint(ell([side * 9, y - 14, 4], [6, 7, 6], DIRT)),
  );
  return sculpt(shapes);
}

function createPickaxe() {
  const pickaxe = new THREE.Group();
  const shapes = [
    cap([0, -44, 0], [0, 40, 0], 3.4, 2.9, WOOD),
    paint(ell([0, -30, 0], [6, 13, 6], LEATHER)),
    ell([0, 43, 0], [5.5, 6.5, 5], IRON),
    // um lado afiado e curvo, o outro chato
    cap([0, 45, 0], [-15, 44, 0], 4, 3, IRON), cap([-15, 44, 0], [-26, 39, 0], 3, 2, IRON), cap([-26, 39, 0], [-34, 31, 0], 2, .8, EDGE),
    cap([0, 45, 0], [14, 44, 0], 4, 3.4, IRON), cap([14, 44, 0], [23, 40, 0], 3.4, 3.2, IRON),
    paint(ell([24, 39, 0], [3, 5, 5], EDGE)),
    paint(cap([-2, 49, 0], [-24, 42, 0], 1.4, 1.1, EDGE)),
    paint(ell([7, 43, 3], [5, 4, 3], RUST)), paint(ell([-13, 41, -2], [4, 3, 3], RUST)),
  ];
  pickaxe.add(sculpt(shapes), gripHand(-17, 1));
  return pickaxe;
}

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

function createFlame() {
  const flame = new THREE.Group();
  const outer = new THREE.MeshBasicMaterial(), core = new THREE.MeshBasicMaterial();
  flame.add(
    box(.036, .034, .02, outer, 0, .017),
    box(.026, .026, .02, outer, 0, .045),
    box(.012, .022, .02, outer, .003, .067),
    box(.016, .03, .004, core, 0, .019, .012),
  );
  return { flame, outer, core };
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

  // a mão que segura a alça, com o braço vindo da esquerda
  const hand = [ell([-4, 39, -1], [10, 5.5, 7], SKIN)];
  for (const x of [-9, -4.5, 0, 4.5]) {
    hand.push(cap([x, 39, 1], [x, 33, 6], 2.3, 2.1, SKIN), cap([x, 33, 6], [x, 29, 1], 2.1, 1.7, KNUCKLE));
  }
  hand.push(
    cap([5, 39, -4], [9, 33, -2], 2.6, 2, SKIN),
    cap([-10, 39, -1], [-22, 42, 3], 6, 6.5, SKIN),
    cap([-20, 42, 3], [-60, 40, 20], 8, 11, SLEEVE),
    paint(ell([-21, 42, 3], [5, 9, 9], CUFF)),
    paint(ell([-8, 42, 2], [6, 4, 5], DIRT)),
  );
  const grip = sculpt(hand);
  grip.position.y = -.035;   // os dedos abraçam a alça
  lamp.add(grip);

  const { flame, outer, core } = createFlame();
  flame.position.y = -.032;
  const glow = createGlow();
  glow.position.set(0, 0, .05);
  lamp.add(flame, glow);
  return { lamp, flame, outer, core, glow };
}

// isqueiro de metal na mão direita, com chama e faíscas
function createLighter() {
  const group = new THREE.Group();
  const metal = solid(0x8d8f96), dark = solid(0x35363c);
  metal.emissive.setHex(0x141416);
  group.add(
    box(.032, .048, .018, metal),
    box(.032, .012, .019, metal, .027, .022),   // tampa aberta
    box(.02, .016, .012, dark, -.004, .032),
    box(.009, .009, .016, metal, .006, .034),
  );
  group.add(gripHand(-2, 1));

  const { flame, outer, core } = createFlame();
  outer.color.setHex(0xffa030);
  core.color.setHex(0xfff0b0);
  flame.position.set(-.004, .04, 0);
  flame.scale.setScalar(.6);
  const glow = createGlow();
  glow.material.color.setHex(0xff9a30);
  glow.scale.setScalar(.14);
  glow.position.set(-.004, .06, .03);

  const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false });
  const sparks = Array.from({ length: 9 }, () => box(.006, .006, .006, sparkMaterial));
  group.add(flame, glow, ...sparks);
  group.visible = false;
  return { group, flame, glow, sparks };
}

// fio de fumaça do pavio apagado
function createSmoke() {
  const material = new THREE.MeshBasicMaterial({ color: 0x8a8480, transparent: true, opacity: .3, depthWrite: false });
  return Array.from({ length: 6 }, () => box(.012, .012, .012, material));
}

export function createHands(camera) {
  const pickaxe = createPickaxe();
  const { lamp, flame, outer, core, glow } = createLamp();
  const lighter = createLighter();
  const smoke = createSmoke();
  lamp.position.set(-.125, -.27, -.6);
  camera.add(pickaxe, lamp, lighter.group, ...smoke);

  const good = { outer: new THREE.Color(0xff9a2a), core: new THREE.Color(0xfff0b0) };
  const bad = { outer: new THREE.Color(0x2440e0), core: new THREE.Color(0x8fb0ff) };
  const weak = { outer: new THREE.Color(0xd8d2a8), core: new THREE.Color(0xffffff) };   // meio do caminho: pálida

  let off = SNUFF_SECONDS, wasLit = true;
  const white = new THREE.Color(0xffffff);

  // quality: 1 = ar bom, 0 = sem ar. lighting: segundos que faltam para reacender (0 = parado).
  // Devolve quanto de luz o lampião dá (0 a 1), o clarão das faíscas e se é breu.
  function update(dt, { lit, lighting, quality, flicker, time }) {
    if (lit) off = wasLit ? off : 0;
    else off = wasLit ? 0 : off + dt;
    wasLit = lit;
    const snuffing = !lit && !lighting && off < SNUFF_SECONDS;
    const k = lighting ? 1 - lighting / LIGHT_SECONDS : 0;

    // apagando: a chama encolhe tremendo. reacendendo: pega no fim do gesto
    let height = 1;
    if (!lit) height = snuffing ? (1 - off / SNUFF_SECONDS) * (.6 + .4 * Math.sin(time * 60)) : 0;
    if (lighting) height = smooth((k - .68) / .32);
    height = Math.max(0, height);

    flame.visible = glow.visible = height > 0;
    const [from, to, mix] = quality > .5 ? [weak, good, quality * 2 - 1] : [bad, weak, quality * 2];
    outer.color.copy(from.outer).lerp(to.outer, mix);
    core.color.copy(from.core).lerp(to.core, mix);
    flame.scale.set(.6 + .4 * quality, Math.max(.001, (.25 + .75 * quality) * height * flicker), 1);
    flame.rotation.z = Math.sin(time * 9) * .06;
    glow.material.color.copy(outer.color);
    glow.scale.setScalar(Math.max(.001, (.06 + .2 * quality) * height));

    // o pulso vira ao apagar
    const x = -Math.min(.3, .27 * camera.aspect);
    const twist = snuffing ? Math.sin(off / SNUFF_SECONDS * Math.PI) : 0;
    lamp.position.set(x, -.27 - twist * .025, -.6);
    lamp.rotation.z = twist * .18 + Math.sin(time * 1.4) * .012;

    smoke.forEach((puff, i) => {
      const age = off - SNUFF_SECONDS * .6 - i * .09;
      puff.visible = !lit && !lighting && age > 0 && age < .8;
      puff.position.set(x + Math.sin(age * 7 + i) * .012, -.22 + age * .16, -.58);
    });

    // o isqueiro sobe, risca duas vezes, pega fogo, encosta no pavio e desce
    lighter.group.visible = !!lighting;
    let spark = 0;
    if (lighting) {
      const up = smooth(k / .25) * (1 - smooth((k - .86) / .14));
      lighter.group.position.set(x + .22 - up * .12 - smooth((k - .6) / .2) * .025, -.55 + up * .26, -.56);
      lighter.group.rotation.z = .25 + smooth((k - .6) / .2) * .2;
      const strike = [.28, .45].find(t => k >= t && k < t + .08);
      spark = strike ? 1 - (k - strike) / .08 : 0;
      lighter.sparks.forEach(s => {
        s.visible = spark > 0;
        s.position.set(rnd(-.03, .025), .045 + rnd(-.008, .05), rnd(-.01, .02));
      });
      lighter.flame.visible = lighter.glow.visible = k > .5 && k < .88;
      lighter.flame.scale.y = .6 + Math.sin(time * 40) * .08;
    }

    const lighterGlow = lighting && k > .5 && k < .88 ? .35 : 0;
    const power = Math.max(height, lighterGlow, spark * .6);
    // cor da luz sobre as mãos e a picareta
    paintMaterial.color.copy(outer.color).lerp(white, .6).multiplyScalar(.95 * Math.min(1, power) * (.55 + .45 * quality) * flicker);
    return { power, dark: !lit && !lighting && !snuffing };
  }

  return { pickaxe, lamp, update };
}
