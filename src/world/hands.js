// O que o personagem segura: picareta numa mão, lampião na outra, e o isqueiro para reacender.
// Tudo preso à câmera. `rules` dizem só se o lampião está aceso; aqui é a encenação.
import { BLOCK_PIXEL, cubes, build } from './blocks.js';
import { rnd } from '../util.js';
import { LIGHT_SECONDS, SNUFF_SECONDS } from '../config.js';

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

const clamp = k => Math.max(0, Math.min(1, k));
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// as mãos ficam coladas na câmera, de costas para o lampião: a sombra é pintada e o brilho vem de `update`
const paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
function sculpt(shapes) {
  const part = build(shapes, paintMaterial);
  const color = part.geometry.attributes.color, normal = part.geometry.attributes.normal;
  for (let i = 0; i < color.count; i++) {
    const k = .72 + normal.getY(i) * .28 - normal.getX(i) * .16 + Math.max(0, normal.getZ(i)) * .1;
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
  return part;
}

const SKIN = [0x9a6440, 0x92603c, 0xa26a45], FINGER = [0x80502f, 0x88572f];
const SLEEVE = [0x4a4436, 0x524b3b, 0x423d30], CUFF = [0x2f2b22, 0x35302a];
const WOOD = [0x6e421f, 0x7d4c24, 0x5e3819], LEATHER = [0x2e1c10, 0x3a2414];
const IRON = [0x74777f, 0x686b73, 0x82858d], EDGE = [0xb9bcc4, 0xa8abb4], BRASS = [0x8a6a2e, 0x7a5c28], DARK = [0x4a3a28, 0x403222];

// braço em bloco: sai do punho (origem) para baixo; `turn` aponta para onde ele vai
function arm(turn) {
  const shapes = cubes([], [-1, 1], [-3, 0], [-1, 1], SKIN);
  cubes(shapes, [-1, 1], [-4, -4], [-1, 1], CUFF);
  cubes(shapes, [-1, 1], [-13, -5], [-1, 1], SLEEVE);
  const group = new THREE.Group();
  group.add(sculpt(shapes));
  group.rotation.z = turn;
  return group;
}

// mão fechada em volta de um cabo em pé que passa em (0, y, 0), com o braço descendo para a direita
function gripHand(y) {
  const shapes = cubes([], [-1, 1], [-1, 1], [-1, -1], SKIN);
  cubes(shapes, [1, 1], [-1, 1], [0, 1], SKIN);
  for (const j of [-1, 1]) cubes(shapes, [-1, 0], [j, j], [1, 1], FINGER);
  cubes(shapes, [-1, 0], [0, 0], [1, 1], SKIN);
  const group = new THREE.Group(), limb = arm(.6);
  limb.position.set(.02, -.035, 0);
  group.add(sculpt(shapes), limb);
  group.position.y = y * BLOCK_PIXEL;
  return group;
}

// picareta em pé, cabeça reta com as pontas descendo em degrau
function createPickaxe() {
  const shapes = cubes([], [0, 0], [-7, 4], [0, 0], WOOD);
  cubes(shapes, [0, 0], [-7, -6], [0, 0], LEATHER);
  cubes(shapes, [-1, 1], [6, 6], [0, 0], IRON);
  cubes(shapes, [-3, 3], [5, 5], [0, 0], IRON);
  for (const side of [-1, 1]) {
    cubes(shapes, [side * 4, side * 4], [4, 5], [0, 0], IRON);
    cubes(shapes, [side * 3, side * 3], [4, 4], [0, 0], IRON);
    cubes(shapes, [side * 4, side * 4], [3, 3], [0, 0], EDGE);
  }
  const pickaxe = new THREE.Group();
  pickaxe.add(sculpt(shapes), gripHand(-3));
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
  const outer = new THREE.MeshBasicMaterial(), core = new THREE.MeshBasicMaterial(), P = BLOCK_PIXEL;
  flame.add(
    box(P * 2, P, P, outer, 0, P * .5),
    box(P, P, P, outer, 0, P * 1.5),
    box(P * .5, P * .5, P * .5, outer, P * .25, P * 2.25),
    box(P, P, P * .2, core, 0, P * .5, P * .55),
  );
  return { flame, outer, core };
}

function createLamp() {
  const lamp = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd0e0, transparent: true, opacity: .07, depthWrite: false });
  const P = BLOCK_PIXEL;

  const shapes = cubes([], [-2, 2], [-4, -4], [-2, 2], BRASS);
  cubes(shapes, [-1, 1], [-3, -3], [-1, 1], DARK);
  for (const x of [-2, 2]) for (const z of [-2, 2]) cubes(shapes, [x, x], [-3, 1], [z, z], DARK);
  cubes(shapes, [-2, 2], [2, 2], [-2, 2], BRASS);
  cubes(shapes, [-1, 1], [3, 3], [-1, 1], DARK);
  for (const x of [-2, 2]) cubes(shapes, [x, x], [3, 4], [0, 0], DARK);
  cubes(shapes, [-2, 2], [5, 5], [0, 0], DARK);   // alça
  lamp.add(sculpt(shapes), box(P * 3, P * 4, P * 3, glass, 0, -P * .5));

  // a mão fechada na alça, com o braço vindo da esquerda
  const hand = cubes([], [-1, 1], [6, 6], [-1, 1], SKIN);
  cubes(hand, [-1, 1], [5, 5], [1, 1], FINGER);
  cubes(hand, [-1, 1], [4, 4], [1, 1], SKIN);
  cubes(hand, [-1, 1], [5, 5], [-1, -1], SKIN);
  const limb = arm(-1.75);
  limb.position.set(-P * 2.5, P * 5.6, 0);
  lamp.add(sculpt(hand), limb);

  const { flame, outer, core } = createFlame();
  flame.position.y = -P * 2.5;
  const glow = createGlow();
  glow.position.set(0, 0, .07);
  lamp.add(flame, glow);
  return { lamp, flame, outer, core, glow };
}

// isqueiro de metal na mão direita, com chama e faíscas
function createLighter() {
  const group = new THREE.Group();
  const shapes = cubes([], [0, 0], [-1, 1], [0, 0], IRON);
  cubes(shapes, [1, 1], [1, 2], [0, 0], EDGE);   // tampa aberta
  group.add(sculpt(shapes), gripHand(-1));

  const { flame, outer, core } = createFlame();
  outer.color.setHex(0xffa030);
  core.color.setHex(0xfff0b0);
  flame.position.set(0, .038, 0);
  flame.scale.setScalar(.7);
  const glow = createGlow();
  glow.material.color.setHex(0xff9a30);
  glow.scale.setScalar(.14);
  glow.position.set(0, .06, .03);

  const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false });
  const sparks = Array.from({ length: 9 }, () => box(.01, .01, .01, sparkMaterial));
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
    const x = -Math.min(.3, .28 * camera.aspect);
    const twist = snuffing ? Math.sin(off / SNUFF_SECONDS * Math.PI) : 0;
    lamp.position.set(x, -.29 - twist * .025, -.6);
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
