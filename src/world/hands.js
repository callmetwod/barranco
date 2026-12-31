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

const clamp = k => Math.max(0, Math.min(1, k));
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };

// Mesmo tamanho de cubinho que o bicho aparenta na tela: 1 cm aqui, perto da câmera.
// As formas são medidas em unidades de 5 mm e cada cubinho ocupa duas.
const UNIT = .005, RESOLUTION = 66;
// as mãos ficam coladas na câmera, de costas para o lampião: a sombra é pintada e o brilho vem de `update`
const paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
function sculpt(shapes) {
  const part = mesh(voxelize(shapes, RESOLUTION), 48, paintMaterial);   // sem grão: de perto ele suja a forma
  const color = part.geometry.attributes.color, normal = part.geometry.attributes.normal;
  for (let i = 0; i < color.count; i++) {
    const k = .94 + normal.getY(i) * .2 - normal.getX(i) * .14 + Math.max(0, normal.getZ(i)) * .06;
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
  part.scale.setScalar(UNIT);
  return part;
}

// cilindro deitado no eixo y, em unidades: altura de y0 a y1, raio r
function drum(y0, y1, r, col) {
  return { col, min: [-r, y0, -r], max: [r, y1, r], f: (x, y, z) => y >= y0 && y <= y1 && x * x + z * z <= r * r };
}
// bloco reto (centro e tamanho)
function slab([x, y, z], [w, h, d], col) {
  const min = [x - w / 2, y - h / 2, z - d / 2], max = [x + w / 2, y + h / 2, z + d / 2];
  return { col, min, max, f: (a, b, c) => a >= min[0] && a <= max[0] && b >= min[1] && b <= max[1] && c >= min[2] && c <= max[2] };
}

const BONY = 0xbd8256, SHIRT = 0x8d7d5e, FOLD = 0x65573f, SKIN = 0x9a6440, KNUCKLE = 0x7c4a2e, DIRT = 0x5a3320, SLEEVE = 0x4a4436, CUFF = 0x2f2b22;
const BRASS = 0x8a6a2e, DARK = 0x4a3a28, WOOD = 0x6e421f, IRON = 0x6d7078, EDGE = 0xb9bcc4, RUST = 0x7a3c1c;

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

// punho fechado num cabo vertical: quatro dedos grossos abraçando pela frente, com vão fundo
// entre eles, a palma por trás e o polegar apontando para cima, encostado no cabo
function fist() {
  const shapes = [cap([5, 5, -1], [5, -9, -1], 5, 4.4, SKIN)];          // palma
  [[6, 2.5], [.6, 2.6], [-4.8, 2.5], [-10, 2.1]].forEach(([y, r]) => {
    shapes.push(
      cap([6, y, 2], [1, y, 5.5], r, r, SKIN),                            // primeira falange
      cap([1, y, 5.5], [-4, y, 3.5], r, r * .9, BONY),                    // dobra
      cap([-4, y, 3.5], [-4, y, -1], r * .9, r * .8, KNUCKLE),            // ponta, voltando para a palma
    );
  });
  shapes.push(cap([7, 6, 1], [3.5, 11, 3], 3.2, 2.5, SKIN), cap([3.5, 11, 3], [1, 15, 2], 2.5, 1.8, BONY));
  return sculpt(shapes);
}

// antebraço: vem do canto de baixo, por isso não acompanha a inclinação do cabo
function forearm() {
  return sculpt([
    cap([5, -9, 0], [8, -18, 4], 4, 3.6, SKIN),                     // pulso fino
    cap([8, -18, 4], [13, -32, 10], 3.8, 5.8, SKIN),
    cap([13, -32, 10], [26, -72, 26], 7.6, 9.5, SHIRT),             // manga arregaçada
    paint(ell([13.5, -33, 10], [9, 3.5, 9], FOLD)),
    paint(ell([18, -47, 16], [9, 2.5, 9], FOLD)),
  ]);
}

// o grupo nasce no punho: balanço e golpe giram em volta da mão, não do meio do cabo
function createPickaxe() {
  const pickaxe = new THREE.Group(), tool = new THREE.Group();
  tool.add(sculpt([
    cap([0, -12, 0], [0, 40, 0], 2.8, 2.6, WOOD),
    ell([0, 41, 0], [4, 4.5, 3.6], IRON),
    // um lado afiado e curvo, o outro chato
    cap([0, 42, 0], [-10, 41, 0], 2.9, 2.3, IRON), cap([-10, 41, 0], [-18, 37, 0], 2.3, 1.7, IRON), cap([-18, 37, 0], [-24, 31, 0], 1.7, 1, EDGE),
    cap([0, 42, 0], [9, 41, 0], 2.9, 2.5, IRON), cap([9, 41, 0], [15, 38, 0], 2.5, 2.3, IRON),
    paint(ell([16, 37, 0], [2, 4, 4], EDGE)),
    paint(ell([5, 40, 2], [3, 3, 3], RUST)), paint(ell([-10, 39, -1], [3, 3, 3], RUST)),
  ]), fist());
  tool.rotation.set(-.3, -.35, .46);
  pickaxe.add(tool, forearm());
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
    box(.04, .03, .02, outer, 0, .015),
    box(.03, .02, .02, outer, 0, .04),
    box(.01, .02, .02, outer, .005, .06),
    box(.02, .02, .004, core, 0, .015, .012),
  );
  return { flame, outer, core };
}

function createLamp() {
  const lamp = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd0e0, transparent: true, opacity: .07, depthWrite: false });

  const metal = [
    drum(-20, -17, 9, DARK),                                         // pé
    ell([0, -13, 0], [11, 5, 11], BRASS), drum(-9, -7, 8, DARK),       // tanque de querosene
    drum(13, 16, 10, BRASS), ell([0, 17, 0], [8, 5, 8], DARK), drum(20, 24, 4, BRASS),   // chapéu
    paint(ell([6, -12, 7], [5, 4, 5], RUST)),
    // alça de arame em arco
    cap([-9, 15, 0], [-10, 28, 0], 1.7, 1.7, IRON), cap([-10, 28, 0], [-4, 35, 0], 1.7, 1.7, IRON),
    cap([-4, 35, 0], [4, 35, 0], 1.5, 1.5, IRON), cap([4, 35, 0], [10, 28, 0], 1.7, 1.7, IRON), cap([10, 28, 0], [9, 15, 0], 1.7, 1.7, IRON),
  ];
  for (const x of [-7, 7]) for (const z of [-5, 5]) metal.push(cap([x, -8, z], [x, 14, z], 1.2, 1.2, DARK));
  lamp.add(sculpt(metal), new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .1, 10, 1, true), glass));
  lamp.children[1].position.y = .012;

  // a mão que segura a alça, com o braço vindo da esquerda
  // mão vista por cima do arame: dorso liso, quatro dedos pendurados com vão escuro entre eles
  const palm = [ell([-1, 42, -2], [9.5, 4, 5], SKIN)];
  [-7.5, -2.5, 2.5, 7.5].forEach((x, i) => {
    const low = i === 0 || i === 3 ? 33.5 : 31.5;
    palm.push(cap([x, 42, 1], [x, 39, 5], 2.2, 2.1, BONY), cap([x, 39, 5], [x, low, 3], 1.9, 1.6, SKIN));
  });
  for (const x of [-5, 0, 5]) palm.push(paint(slab([x, 36, 4], [1.6, 11, 10], DIRT)));
  const grip = sculpt(palm);
  lamp.add(grip, sculpt([
    cap([-9, 39, -2], [-15, 30, 0], 3.6, 3.8, SKIN),
    cap([-15, 30, 0], [-27, 4, 8], 4, 6, SKIN),
    cap([-27, 4, 8], [-48, -52, 26], 7.8, 10, SHIRT),
    paint(ell([-27.5, 3, 8], [9, 3.5, 9], FOLD)),
  ]));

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
  group.add(sculpt([
    slab([0, 0, 0], [6, 10, 4], IRON), slab([6, 4, 0], [6, 2, 4], EDGE),   // corpo e tampa aberta
    slab([-1, 6, 0], [4, 4, 2], DARK),
  ]));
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
  const material = new THREE.MeshBasicMaterial({ color: 0x8a8480, transparent: true, opacity: .13, depthWrite: false });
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
