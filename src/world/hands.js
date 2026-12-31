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

const PELE = 0xb8835c, DORSO = 0x966242, VINCO = 0x3c2012, UNHA = 0xe0b595;
const BONY = 0xbd8256, SHIRT = 0x8d7d5e, FOLD = 0x65573f, KNUCKLE = 0x7c4a2e;
const BRASS = 0x8a6a2e, DARK = 0x4a3a28, WOOD = 0x54300f, IRON = 0x6d7078, EDGE = 0xb9bcc4, RUST = 0x7a3c1c;

// caixa medida em cubinhos: assim o vão de um cubinho entre dois dedos nunca se fecha
const V = 100 / RESOLUTION;
const vox = (x0, x1, y0, y1, z0, z1, col) =>
  slab([(x0 + x1) / 2 * V, (y0 + y1) / 2 * V, (z0 + z1) / 2 * V], [(x1 - x0) * V, (y1 - y0) * V, (z1 - z0) * V], col);

// punho fechado num cabo vertical (o eixo y): quatro dedos em blocos, separados por um vinco
// escuro, pontas em escada, costas da mão de um lado e o polegar por cima
function fist() {
  const shapes = [
    vox(-1, 5, -7, 5, -3, 2, DORSO),                       // palma atrás do cabo
    vox(3, 7, -7, 5, -3, 4, DORSO),                        // costas da mão, por fora do cabo
    vox(7, 8, -6, 3, -2, 3, DORSO),
    vox(-2, 4, -7, 5, 2, 4, KNUCKLE),                      // entre os dedos: um degrau para dentro
  ];
  // indicador, médio, anelar, mindinho: onde começa e onde a ponta termina
  [[3, -5], [0, -5], [-3, -4], [-6, -3]].forEach(([y, fim]) => {
    shapes.push(
      vox(fim + 1, 5, y, y + 2, 2, 5, PELE),               // dedo cruzando a frente do cabo
      vox(fim, fim + 1, y, y + 2, 1, 4, DORSO),            // ponta dobrando para trás
    );
  });
  shapes.push(
    vox(3, 7, 4, 7, 0, 5, DORSO),                          // base do polegar
    vox(1, 5, 6, 9, 2, 6, PELE),                           // polegar subindo pelo cabo, na diagonal
    vox(-1, 3, 8, 11, 2, 5, PELE),
    vox(-1, 2, 11, 12, 2, 5, BONY),
    vox(0, 2, 9, 12, 5, 6, UNHA),                          // unha
  );
  return sculpt(shapes);
}

// antebraço: vem do canto de baixo, por isso não acompanha a inclinação do cabo
function forearm() {
  return sculpt([
    cap([6, -9, 0], [10, -19, 4], 5.4, 5, DORSO),                   // pulso
    cap([10, -19, 4], [16, -33, 10], 5.2, 7.4, PELE),
    cap([16, -33, 10], [32, -74, 26], 9.6, 12, SHIRT),              // manga arregaçada
    paint(ell([16.5, -34, 10], [11, 3.5, 11], FOLD)),
    paint(ell([22, -48, 16], [11, 2.5, 11], FOLD)),
  ]);
}

// o grupo nasce no punho: balanço e golpe giram em volta da mão, não do meio do cabo
function createPickaxe() {
  const pickaxe = new THREE.Group(), tool = new THREE.Group();
  tool.add(sculpt([
    cap([0, -13, 0], [0, 42, 0], 2.9, 2.6, WOOD),
    slab([0, 43, 0], [8, 9, 7], IRON),                     // olho da picareta
    // cabeça larga de duas pontas, curvada para baixo, com o fio claro
    cap([-3, 44, 0], [-13, 43, 0], 3.6, 2.9, IRON), cap([-13, 43, 0], [-22, 39, 0], 2.9, 2.2, IRON),
    cap([-22, 39, 0], [-30, 32, 0], 2.2, 1.1, EDGE),
    cap([3, 44, 0], [13, 43, 0], 3.6, 2.9, IRON), cap([13, 43, 0], [21, 39, 0], 2.9, 2.2, IRON),
    cap([21, 39, 0], [28, 33, 0], 2.2, 1.1, EDGE),
    paint(cap([-22, 41.5, 0], [-6, 47, 0], 1.6, 1.6, EDGE)), paint(cap([6, 47, 0], [21, 41.5, 0], 1.6, 1.6, EDGE)),
    paint(ell([5, 41, 2], [3, 3, 3], RUST)), paint(ell([-12, 41, -1], [3, 3, 3], RUST)),
  ]));
  const hand = fist();
  hand.rotation.y = .42;                                    // dedos de frente para quem joga
  tool.add(hand);
  tool.rotation.set(-.3, -.35, .46);
  pickaxe.add(tool, forearm());
  pickaxe.scale.setScalar(1.12);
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

  // a mão que segura a alça: punho fechado por cima do arame, dedos pela frente, polegar do lado
  // de dentro e o braço chegando da esquerda
  const palm = [
    vox(-6, 5, 23, 28, -2, 1, KNUCKLE),                    // fundo dos vãos
    vox(-6, 5, 28, 30, -4, 1, DORSO),                      // costas da mão
    vox(-6, 5, 22, 29, 1, 3, KNUCKLE),                     // entre os dedos: um degrau para dentro
  ];
  // quatro dedos de dois cubinhos, um cubinho de vão: passam por cima do arame e voltam por baixo
  [[-6, 21], [-3, 20], [0, 20], [3, 22]].forEach(([x, low]) => {
    palm.push(
      vox(x, x + 2, 27, 30, 0, 4, PELE),                   // junta
      vox(x, x + 2, low, 27, 2, 4, PELE),
      vox(x, x + 2, low, low + 2, -1, 2, DORSO),           // ponta abraçando o arame
    );
  });
  palm.push(
    vox(5, 8, 25, 29, -2, 3, DORSO),                       // polegar, pelo lado de dentro
    vox(5, 7, 20, 26, 1, 5, PELE),
    vox(5, 7, 20, 22, 5, 6, UNHA),
  );
  lamp.add(sculpt(palm), sculpt([
    cap([-7, 41, -3], [-14, 34, -2], 4.8, 5, DORSO),
    cap([-14, 34, -2], [-20, 6, 6], 5.2, 7, PELE),
    cap([-20, 6, 6], [-30, -55, 24], 9, 11, SHIRT),
    paint(ell([-20.5, 5, 6], [10, 4, 10], FOLD)),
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
  const hand = fist(), arm = forearm();
  hand.position.y = arm.position.y = -13 * UNIT;          // o isqueiro sobra por cima do punho
  group.add(hand, arm);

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
