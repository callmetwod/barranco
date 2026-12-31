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

const SHIRT = 0x8d7d5e;
const BRASS = 0x8a6a2e, DARK = 0x4a3a28, WOOD = 0x7c4618, IRON = 0x6d7078, EDGE = 0xb9bcc4, RUST = 0x7a3c1c;

// As mãos são blocos soltos, traçados em cima da referência do David. Cada bloco é
// [x, y, largura, altura, giro, z, fundura], em pontos da imagem; x,y são o centro na tela.
const SKIN = 0xc4845a, SKIN_TIP = 0xd29468, SKIN_BACK = 0xb0744e;

function blocks(list, [ox, oy], px) {
  const group = new THREE.Group();
  for (const [x, y, w, h, turn, z, d, col = SKIN, yaw = .3] of list) {
    const geometry = new THREE.BoxGeometry(w * px, h * px, d * px).toNonIndexed();
    const normal = geometry.attributes.normal, base = new THREE.Color(col), colors = [];
    for (let i = 0; i < normal.count; i++) {
      // sombra pintada por face: topo claro, frente cheia, lados e fundo escuros
      const k = .86 + normal.getY(i) * .24 - normal.getX(i) * .2 + Math.max(0, normal.getZ(i)) * .1;
      colors.push(base.r * k, base.g * k, base.b * k);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const block = new THREE.Mesh(geometry, paintMaterial);
    block.position.set((x - ox) * px, (oy - y) * px, z * px);
    block.rotation.set(0, yaw, turn);
    group.add(block);
  }
  return group;
}

// mão direita: quatro dedos separados do lado de cá do cabo, polegar fechando por cima,
// palma do outro lado e o antebraço saindo para o canto
function rightHand() {
  return blocks([
    // indicador (ponta e junta subindo por cima do cabo)
    [505, 1119, 34, 42, -.3, 32, 34, SKIN_TIP], [535, 1102, 36, 28, .25, 32, 34],
    // médio, anelar e mindinho, cada um com a ponta e o resto, com vão entre eles
    [508, 1162, 34, 24, .08, 32, 34, SKIN_TIP], [542, 1164, 28, 22, .08, 24, 28],
    [513, 1197, 33, 24, .08, 32, 34, SKIN_TIP], [546, 1199, 28, 22, .08, 24, 28],
    [518, 1232, 32, 24, .08, 30, 32, SKIN_TIP], [548, 1233, 26, 22, .08, 22, 26],
    // polegar: do alto do cabo descendo até a palma
    [559, 1103, 46, 32, -.4, 34, 36, SKIN_TIP], [584, 1125, 36, 40, -.65, 30, 40],
    // palma e calcanhar da mão
    [596, 1154, 48, 82, .6, 6, 52], [618, 1172, 40, 60, .6, 0, 46, SKIN_BACK],
    [608, 1204, 62, 70, .75, -2, 50],
    [577, 1166, 44, 86, .3, -20, 36, SKIN_BACK],                // fecha o vão atrás do cabo
    // antebraço
    [668, 1250, 150, 84, -.72, -4, 62], [758, 1338, 150, 106, -.77, -8, 74, SKIN_BACK],
    [830, 1425, 110, 122, -.8, -12, 84, SHIRT],
  ], [548, 1175], .00067);
}

// mão esquerda, vista de lado: dorso chato subindo até as juntas, dedos curvados por baixo
// da alça e o antebraço reto saindo pela borda
function leftHand() {
  return blocks([
    // dorso, chato, subindo de leve até as juntas
    [88, 870, 156, 46, .25, -6, 62, SKIN_TIP, .18], [66, 898, 96, 40, .25, -8, 56, SKIN, .18],
    [100, 896, 100, 28, .1, 4, 40, SKIN, .18], [52, 916, 66, 46, .3, 6, 46, SKIN_BACK, .18],
    // juntas na ponta, em degraus
    [155, 862, 30, 34, .15, -4, 54, SKIN, .18], [172, 884, 26, 34, -.1, -4, 50, SKIN_BACK, .18],
    [112, 900, 70, 14, .12, 26, 20, SKIN_TIP, .18], [70, 906, 40, 14, .2, 22, 20, SKIN, .18],
    // os dedos, do indicador ao mindinho: curtos, lado a lado, em escada até a ponta
    [173, 912, 38, 34, -.08, 24, 36, SKIN_TIP, .25], [138, 923, 31, 34, .06, 30, 36, SKIN, .25],
    [106, 927, 30, 34, .03, 30, 36, SKIN_TIP, .25], [74, 926, 31, 32, 0, 28, 36, SKIN, .25],
    // a ponta de cada dedo dobra para dentro
    [172, 933, 28, 12, -.08, 16, 30, SKIN_BACK, .25], [137, 944, 24, 12, .06, 20, 30, SKIN_BACK, .25],
    [105, 948, 23, 12, .03, 20, 30, SKIN_BACK, .25], [73, 946, 24, 12, 0, 18, 30, SKIN_BACK, .25],
    // antebraço
    [2, 942, 150, 92, .66, -6, 66, SKIN, .22], [-92, 1018, 150, 108, .7, -10, 76, SKIN_BACK, .22],
    [-170, 1095, 110, 124, .75, -14, 86, SHIRT, .22],
    [-265, 1180, 170, 136, .75, -18, 94, SHIRT, .22], [-400, 1300, 210, 150, .75, -22, 104, SHIRT, .22],
  ], [128, 1164], .000648);
}

// o grupo nasce no punho: balanço e golpe giram em volta da mão, não do meio do cabo
function createPickaxe() {
  const pickaxe = new THREE.Group(), tool = new THREE.Group();
  tool.add(sculpt([
    cap([0, -27, 0], [0, 38, 0], 2.8, 2.6, WOOD),
    paint(slab([-.8, 6, 2.6], [1.6, 68, 2], 0x5a3010)),         // veio da madeira
  ]));
  const head = sculpt([
    slab([0, 42.5, 0], [6.4, 8, 6.4], IRON),                    // olho, envolve a ponta do cabo
    ell([0, 42, 0], [4, 4.5, 3.6], IRON),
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
  tool.add(pivot);
  tool.rotation.set(-.05, -.15, .13);
  pickaxe.add(tool, rightHand());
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
    cap([-9, 15, 0], [-10, 28, 0], 1.7, 1.7, IRON), cap([-10, 28, 0], [-7, 36, 0], 1.7, 1.7, IRON),
    cap([-7, 36, 0], [7, 36, 0], 1.7, 1.7, IRON), cap([7, 36, 0], [10, 28, 0], 1.7, 1.7, IRON), cap([10, 28, 0], [9, 15, 0], 1.7, 1.7, IRON),
  ];
  for (const x of [-7, 7]) for (const z of [-5, 5]) metal.push(cap([x, -8, z], [x, 14, z], 1.2, 1.2, DARK));
  lamp.add(sculpt(metal), new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .1, 10, 1, true), glass));
  lamp.children[1].position.y = .012;

  lamp.add(leftHand());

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
    const x = -Math.min(.3, .235 * camera.aspect);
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
