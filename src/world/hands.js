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
const paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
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

const SHIRT = 0x8d7d5e;
const BRASS = 0x8a6a2e, DARK = 0x4a3a28, WOOD = 0x7c4618, IRON = 0x6d7078, EDGE = 0xb9bcc4, RUST = 0x7a3c1c;

// Uma única mão 3D, fechada em volta de um cabo no eixo y. A direita segura a picareta; a esquerda
// é o espelho dela, deitada em cima da alça do lampião. Medidas em unidades de 5 mm.
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x35170a, transparent: true, opacity: .5, fog: false });
const SKIN = 0xdc9668, SKIN_TIP = 0xeaa676, SKIN_BACK = 0xc8865c, SHADE = 0x6e3e26;

// barra reta de um ponto a outro (um osso do dedo, um pedaço da palma ou do braço)
function bar(a, b, high, thick, col = SKIN, upright) {
  const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from);
  const geometry = new THREE.BoxGeometry(dir.length() + thick * .25, high, thick).toNonIndexed();
  const axis = dir.clone().normalize();
  // a altura da barra fica na vertical sempre que der
  const up = upright ? new THREE.Vector3(-axis.y, axis.x, 0) : Math.abs(axis.y) > .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(axis, up).normalize();
  const top = new THREE.Vector3().crossVectors(side, axis);
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(axis, top, side).setPosition(from.addScaledVector(dir, .5)));
  const normal = geometry.attributes.normal, base = new THREE.Color(col), colors = [];
  for (let i = 0; i < normal.count; i++) {
    const k = .8 + normal.getY(i) * .34 - normal.getX(i) * .18 + Math.max(0, normal.getZ(i)) * .2;
    colors.push(base.r * k, base.g * k, base.b * k);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const piece = new THREE.Mesh(geometry, paintMaterial);
  // o contorno escuro é o que separa um dedo do outro na tela pequena
  piece.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial));
  return piece;
}

// antebraço: do punho até fora da tela, engrossando, com a manga arregaçada
function arm(wrist, elbow, end) {
  const half = wrist.map((v, i) => v + (elbow[i] - v) * .45);
  const group = new THREE.Group();
  group.add(bar(wrist, half, 7.4, 6.4), bar(half, elbow, 9.4, 8.2, SKIN_BACK), bar(elbow, end, 12, 11, SHIRT));
  return group;
}

// Empunhadura da picareta, peça por peça como na folha de referência do David (vista do jogador):
// três dedos empilhados de um lado do cabo, o polegar passando por cima do indicador e a base dele,
// grande, do outro lado. Cada linha: início, fim, altura, fundura, cor.
const GRIP = [
  // indicador, por baixo do polegar
  [[-6.2, 5.1, 2.8], [-1.8, 5.3, 3.4], 4, 3.4, SKIN_BACK],
  // médio, anelar e mindinho: ponta e meio
  ...[[1.3, 1], [-2.6, .96], [-6.3, .86]].flatMap(([y, reach]) => [
    [[-6.2 * reach, y + .25, 3.4], [-3.4 * reach, y, 4.5], 3, 3.3, SKIN_TIP],
    [[-3.4 * reach, y, 4.5], [-.2, y - .35, 4.3], 2.9, 3.4, SKIN],
    [[-5.6 * reach, y, 1.6], [3.2, y - .6, -3.6], 2.2, 3, SHADE],            // a volta por trás do cabo
  ]),
  // polegar em arco: ponta, meio, base e a junta
  [[-4.8, 3.9, 5.6], [-1.7, 5.5, 6], 3.1, 3.3, SKIN_TIP],
  [[-.5, 6, 5.8], [3.2, 5, 5.2], 3.5, 3.7, SKIN],
  [[3.7, 4, 4], [6.8, -.4, 3.2], 5.2, 4.6, SKIN],
  [[5.4, -.6, 2.4], [8.4, -2.6, 1.6], 3.4, 4, SKIN_TIP],
  // palma atrás do cabo e punho
  [[4.6, -1.6, -.6], [4.8, -8.6, -.8], 4.2, 4.6, SKIN_BACK],
  [[5.4, -3.2, -.4], [9, -5.6, .8], 7.4, 5.2, SKIN_BACK],
];

function rightHand() {
  const group = new THREE.Group();
  group.add(...GRIP.map(piece => bar(...piece)), arm([7.8, -4.8, .2], [18, -12.5, 3], [50, -40, 16]));
  // este lado fica de costas para o lampião: sem um reforço a mão some no escuro
  group.traverse(part => {
    const color = part.geometry && part.geometry.attributes.color;
    if (color) for (let i = 0; i < color.array.length; i++) color.array[i] *= 1.12;
  });
  group.scale.setScalar(UNIT * 1.18);
  return group;
}

// Punho fechado na alça do lampião, como na folha de referência: o arame entra na tela (eixo z),
// o braço chega pela esquerda, o dorso fica em cima e os dedos descem pela frente e voltam por baixo.
function leftHand() {
  const hand = new THREE.Group();
  // indicador ao mindinho, lado a lado ao longo do arame: [z, quanto o dedo avança]
  for (const [z, reach] of [[4, 1], [0, 1.08], [-4, 1], [-7.8, .84]]) {
    const joints = [[-2.5, 5.6], [3.2 * reach, 5.4], [6 * reach, 1.6], [4.4 * reach, -3], [0, -3.8]];
    joints.slice(1).forEach(([x, y], i) => hand.add(bar(
      [...joints[i], z], [x, y, z], 3.2 - i * .25, 3.3, [SKIN_BACK, SKIN, SKIN_TIP, SKIN_BACK][i], true)));
  }
  hand.add(
    bar([-11, 4.2, -1.8], [-1.6, 5, -1.8], 6.4, 14.4, SKIN_BACK),            // dorso
    bar([-12, .8, 6], [-6.8, -1.8, 7.6], 5.4, 4.6, SKIN),                        // base do polegar
    bar([-7.4, -1.6, 8], [-3.4, -5, 8.2], 3.8, 4, SKIN_TIP, true),           // polegar
    bar([-3.4, -5, 8.2], [1.6, -5.4, 6.6], 3.2, 3.6, SKIN_TIP, true),
    bar([-13, 4, -1.2], [-10.4, 4, -1.2], 10, 13.4, SKIN),                   // punho
    bar([-12.5, 3.8, -1], [-24, 2, 0], 8.6, 10.4, SKIN),                     // antebraço
    bar([-23, 2.2, 0], [-40, -10, 5], 10.4, 11.4, SKIN_BACK),
    bar([-39, -9, 4.6], [-78, -42, 16], 13, 14, SHIRT),                      // manga
  );
  return hand;
}

// alça e mão giram juntas em volta do eixo do lampião
function createHandle() {
  const wire = sculpt([
    cap([-9, 15, 0], [-10, 28, 0], 1.5, 1.5, IRON), cap([-10, 28, 0], [-7, 36, 0], 1.5, 1.5, IRON),
    cap([-7, 36, 0], [7, 36, 0], 1.5, 1.5, IRON), cap([7, 36, 0], [10, 28, 0], 1.5, 1.5, IRON),
    cap([10, 28, 0], [9, 15, 0], 1.5, 1.5, IRON),
  ]);
  wire.rotation.y = Math.PI / 2;
  const hand = leftHand(), handle = new THREE.Group();
  // este lado pega a chama de frente: um tom abaixo para não estourar
  hand.traverse(part => {
    const color = part.geometry && part.geometry.attributes.color;
    if (color) for (let i = 0; i < color.array.length; i++) color.array[i] *= .9;
  });
  hand.scale.setScalar(UNIT);
  hand.position.y = 36 * UNIT;
  handle.add(wire, hand);
  handle.rotation.y = .1;                                  // de perfil, com um pouco das juntas
  return handle;
}

// o grupo nasce no punho: balanço e golpe giram em volta da mão, não do meio do cabo
function createPickaxe() {
  const pickaxe = new THREE.Group(), tool = new THREE.Group();
  const wood = sculpt([
    cap([0, -27, 0], [0, 39, 0], 2.8, 2.6, WOOD),
    paint(slab([-.8, 6, 2.6], [1.6, 68, 2], 0x5a3010)),         // veio da madeira
  ]);
  const head = sculpt([
    slab([0, 42.5, 0], [6.4, 8, 6.4], IRON),                    // olho, envolve a ponta do cabo
    slab([0, 47.5, 0], [3.6, 2.4, 3.6], IRON),
    // um lado afiado e curvo, o outro curto
    cap([0, 43, 0], [-10, 42, 0], 2.9, 2.3, IRON), cap([-10, 42, 0], [-18, 38, 0], 2.3, 1.7, IRON), cap([-18, 38, 0], [-23, 32, 0], 1.7, 1, EDGE),
    cap([0, 43, 0], [9, 43, 0], 2.9, 2.5, IRON), cap([9, 43, 0], [16, 40, 0], 2.5, 2.3, IRON),
    paint(ell([17, 40, 0], [3, 4, 4], EDGE)),
    paint(ell([5, 43, 2], [3, 3, 3], RUST)), paint(ell([-11, 41, -1], [3, 3, 3], RUST)),
  ]);
  // a cabeça pende um pouco mais que o cabo, girando em volta do olho
  const pivot = new THREE.Group();
  pivot.position.y = 42 * UNIT;
  head.position.y = -42 * UNIT;
  pivot.add(head);
  pivot.rotation.z = .13;
  // picareta e mão no mesmo grupo: viram juntas
  tool.add(wood, pivot, rightHand());
  tool.rotation.set(-.05, -.2, .13);
  pickaxe.add(tool);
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
  ];
  for (const x of [-7, 7]) for (const z of [-5, 5]) metal.push(cap([x, -8, z], [x, 14, z], 1.2, 1.2, DARK));
  lamp.add(sculpt(metal), new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .1, 10, 1, true), glass));
  lamp.children[1].position.y = .012;

  lamp.add(createHandle());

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
  const hand = rightHand();
  hand.position.y = -13 * UNIT;                           // o isqueiro sobra por cima do punho
  group.add(hand);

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
