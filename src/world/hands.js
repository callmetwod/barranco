// O que o personagem segura: picareta numa mão, lampião na outra, e o isqueiro para reacender.
// Tudo preso à câmera. `rules` dizem só se o lampião está aceso; aqui é a encenação.
import { ell, cap, paint, voxelize, mesh } from '../voxel.js';
import { rnd } from '../util.js';
import { createHandle, createLeftHand, createRightHand, lightHands, HEAD_POSITION, LAMP_SCALE } from './held.js';
import { LIGHT_SECONDS, SNUFF_SECONDS } from '../config.js';

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

const clamp = k => Math.max(0, Math.min(1, k));
const smooth = k => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};

// Mesmo tamanho de cubinho que o bicho aparenta na tela: 1 cm aqui, perto da câmera.
// As formas são medidas em unidades de 5 mm e cada cubinho ocupa duas.
const UNIT = 0.005,
  RESOLUTION = 66;
// as mãos ficam coladas na câmera, de costas para o lampião: a sombra é pintada e o brilho vem de `update`
const paintMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
function sculpt(shapes) {
  const part = mesh(voxelize(shapes, RESOLUTION), 48, paintMaterial); // sem grão: de perto ele suja a forma
  const color = part.geometry.attributes.color,
    normal = part.geometry.attributes.normal;
  for (let i = 0; i < color.count; i++) {
    const k = 0.94 + normal.getY(i) * 0.2 - normal.getX(i) * 0.14 + Math.max(0, normal.getZ(i)) * 0.06;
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
  const min = [x - w / 2, y - h / 2, z - d / 2],
    max = [x + w / 2, y + h / 2, z + d / 2];
  return { col, min, max, f: (a, b, c) => a >= min[0] && a <= max[0] && b >= min[1] && b <= max[1] && c >= min[2] && c <= max[2] };
}

const BRASS = 0x8a6a2e,
  DARK = 0x4a3a28,
  IRON = 0x6d7078,
  EDGE = 0xb9bcc4,
  RUST = 0x7a3c1c;

// Ajuste do David na página de escolha: cabo quase em pé e a cabeça virada para a frente.
const HANDLE_LEAN = 0.13; // o cabo foi traçado tombado assim na imagem
const TILT = (6 * Math.PI) / 180,
  HEAD_TURN = (-41 * Math.PI) / 180;

// o grupo nasce no punho: balanço e golpe giram em volta da mão, não do meio do cabo
function createPickaxe() {
  // a picareta 2: duas pontas iguais e cinta de latão
  const doubleHead = sculpt([
    slab([0, 0, 0], [8, 11, 9], DARK),
    cap([0, 1, 0], [-12, 1, 0], 3.6, 3, IRON),
    cap([-12, 1, 0], [-22, -4, 0], 3, 2, IRON),
    cap([-22, -4, 0], [-28, -13, 0], 2, 1, EDGE),
    cap([0, 1, 0], [12, 1, 0], 3.6, 3, IRON),
    cap([12, 1, 0], [22, -4, 0], 3, 2, IRON),
    cap([22, -4, 0], [28, -13, 0], 2, 1, EDGE),
    paint(slab([0, 0, 0], [3, 14, 12], BRASS)),
  ]);
  const pickaxe = new THREE.Group(),
    grip = new THREE.Group(),
    axis = new THREE.Group(),
    tool = new THREE.Group();
  const head = sculpt([
    slab([0, 0, 0], [6, 8.6, 7], IRON),
    slab([0, 5, 0], [3.6, 2.4, 3.6], IRON), // olho
    // um lado afiado e curvo, o outro curto
    cap([0, 1, 0], [-10, 0, 0], 2.9, 2.3, IRON),
    cap([-10, 0, 0], [-18, -5, 0], 2.3, 1.7, IRON),
    cap([-18, -5, 0], [-23, -12, 0], 1.7, 1, EDGE),
    cap([0, 1, 0], [10, 2, 0], 3, 2.6, IRON),
    cap([10, 2, 0], [19, -1, 0], 2.6, 2.2, IRON),
    paint(ell([20, -1, 0], [2.6, 5, 5], EDGE)),
    paint(slab([7.5, 1.4, 2], [5.6, 4.4, 6], RUST)),
    paint(slab([-10.5, -0.6, 1], [3.4, 4, 7], RUST)),
  ]);
  head.scale.multiplyScalar(0.9);
  head.rotation.set(0.05, -0.12, HANDLE_LEAN);
  head.position.set(...HEAD_POSITION);
  doubleHead.scale.multiplyScalar(0.8);
  doubleHead.rotation.copy(head.rotation);
  doubleHead.position.copy(head.position);
  tool.add(createHandle(), head, doubleHead);
  // a ferramenta gira em volta do próprio cabo, dentro da mão fechada
  tool.rotation.z = -HANDLE_LEAN;
  axis.rotation.z = HANDLE_LEAN;
  axis.rotateY(HEAD_TURN);
  axis.add(tool);

  const { hand, arm, wrist, elbow } = createRightHand();
  grip.add(axis, hand);
  grip.rotation.z = TILT - HANDLE_LEAN;
  pickaxe.add(grip);

  // O antebraço não acompanha o giro da picareta: liga o punho a um cotovelo quase parado.
  // Se girasse junto, no golpe ele viria para cima da câmera e pareceria esticar.
  const rest = elbow.clone().sub(wrist).normalize(),
    from = new THREE.Vector3(),
    to = new THREE.Vector3();
  function settle(home) {
    arm.visible = pickaxe.visible;
    grip.updateMatrix();
    pickaxe.updateMatrix();
    from.copy(wrist).applyMatrix4(grip.matrix).applyMatrix4(pickaxe.matrix);
    to.copy(pickaxe.position).sub(home).multiplyScalar(0.6).add(home).add(elbow).sub(from).normalize();
    arm.position.copy(from);
    arm.quaternion.setFromUnitVectors(rest, to);
  }
  return { pickaxe, head, doubleHead, arm, settle };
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
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
}

function createFlame() {
  const flame = new THREE.Group();
  const outer = new THREE.MeshBasicMaterial(),
    core = new THREE.MeshBasicMaterial();
  flame.add(
    box(0.04, 0.03, 0.02, outer, 0, 0.015),
    box(0.03, 0.02, 0.02, outer, 0, 0.04),
    box(0.01, 0.02, 0.02, outer, 0.005, 0.06),
    box(0.02, 0.02, 0.004, core, 0, 0.015, 0.012),
  );
  return { flame, outer, core };
}

function createLamp() {
  const lamp = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd0e0, transparent: true, opacity: 0.07, depthWrite: false });

  const metal = [
    drum(-20, -17, 9, DARK), // pé
    ell([0, -13, 0], [11, 5, 11], BRASS),
    drum(-9, -7, 8, DARK), // tanque de querosene
    drum(13, 16, 10, BRASS),
    ell([0, 17, 0], [8, 5, 8], DARK),
    drum(20, 24, 4, BRASS), // chapéu
    paint(ell([6, -12, 7], [5, 4, 5], RUST)),
    // alça de arame: sobe por fora, atravessa o punho fechado e desce do outro lado
    cap([-9, 15, 0], [-10, 28, 0], 1.7, 1.7, IRON),
    cap([-10, 28, 0], [-8, 31.6, -1.4], 1.7, 1.7, IRON),
    cap([-8, 31.6, -1.4], [8.4, 33.4, -1.4], 1.6, 1.6, IRON),
    cap([8.4, 33.4, -1.4], [10, 28, 0], 1.7, 1.7, IRON),
    cap([10, 28, 0], [9, 15, 0], 1.7, 1.7, IRON),
  ];
  for (const x of [-7, 7]) for (const z of [-5, 5]) metal.push(cap([x, -8, z], [x, 14, z], 1.2, 1.2, DARK));
  lamp.add(sculpt(metal), new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 10, 1, true), glass));
  lamp.children[1].position.y = 0.012;

  // o lampião 2: tanque mais largo e cintas de latão
  const extra = sculpt([
    drum(-22, -18, 12, DARK),
    ell([0, -13, 0], [13, 6, 13], BRASS),
    drum(-8, -6, 10, BRASS),
    drum(4, 6, 9.5, BRASS),
    drum(16, 20, 11, BRASS),
  ]);
  extra.visible = false;
  lamp.add(extra);

  const hand = createLeftHand();
  hand.scale.setScalar(LAMP_SCALE);
  lamp.add(hand);

  const { flame, outer, core } = createFlame();
  flame.position.y = -0.032;
  const glow = createGlow();
  glow.position.set(0, 0, 0.05);
  lamp.add(flame, glow);
  return { lamp, flame, outer, core, glow, extra };
}

// isqueiro de metal na mão direita, com chama e faíscas
function createLighter() {
  const group = new THREE.Group();
  group.add(
    sculpt([
      slab([0, 0, 0], [6, 10, 4], IRON),
      slab([6, 4, 0], [6, 2, 4], EDGE), // corpo e tampa aberta
      slab([-1, 6, 0], [4, 4, 2], DARK),
    ]),
  );
  const { hand, arm } = createRightHand(),
    fist = new THREE.Group();
  fist.add(hand, arm);
  fist.position.y = -13 * UNIT; // o isqueiro sobra por cima do punho
  group.add(fist);

  const { flame, outer, core } = createFlame();
  outer.color.setHex(0xffa030);
  core.color.setHex(0xfff0b0);
  flame.position.set(-0.004, 0.04, 0);
  flame.scale.setScalar(0.6);
  const glow = createGlow();
  glow.material.color.setHex(0xff9a30);
  glow.scale.setScalar(0.14);
  glow.position.set(-0.004, 0.06, 0.03);

  const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false });
  const sparks = Array.from({ length: 9 }, () => box(0.006, 0.006, 0.006, sparkMaterial));
  group.add(flame, glow, ...sparks);
  group.visible = false;
  return { group, flame, glow, sparks };
}

// fio de fumaça do pavio apagado
function createSmoke() {
  const material = new THREE.MeshBasicMaterial({ color: 0x8a8480, transparent: true, opacity: 0.13, depthWrite: false });
  return Array.from({ length: 6 }, () => box(0.012, 0.012, 0.012, material));
}

export function createHands(camera) {
  const { pickaxe, head, doubleHead, arm, settle } = createPickaxe();
  const rusted = paintMaterial.clone(),
    rust = new THREE.Color(1.25, 0.62, 0.34); // a picareta que ele deixou
  const { lamp, flame, outer, core, glow, extra } = createLamp();
  const lighter = createLighter();
  const smoke = createSmoke();
  lamp.position.set(-0.125, -0.27, -0.6);
  camera.add(pickaxe, arm, lamp, lighter.group, ...smoke);

  const good = { outer: new THREE.Color(0xff9a2a), core: new THREE.Color(0xfff0b0) };
  const bad = { outer: new THREE.Color(0x2440e0), core: new THREE.Color(0x8fb0ff) };
  const weak = { outer: new THREE.Color(0xd8d2a8), core: new THREE.Color(0xffffff) }; // meio do caminho: pálida

  let off = SNUFF_SECONDS,
    wasLit = true;
  const white = new THREE.Color(0xffffff);

  // quality: 1 = ar bom, 0 = sem ar. lighting: segundos que faltam para reacender (0 = parado).
  // Devolve quanto de luz o lampião dá (0 a 1), o clarão das faíscas e se é breu.
  function update(dt, { lit, lighting, quality, flicker, time, rusty, good: levels }) {
    if (lit) off = wasLit ? off : 0;
    else off = wasLit ? 0 : off + dt;
    wasLit = lit;
    const snuffing = !lit && !lighting && off < SNUFF_SECONDS;
    const k = lighting ? 1 - lighting / LIGHT_SECONDS : 0;

    // apagando: a chama encolhe tremendo. reacendendo: pega no fim do gesto
    let height = 1;
    if (!lit) height = snuffing ? (1 - off / SNUFF_SECONDS) * (0.6 + 0.4 * Math.sin(time * 60)) : 0;
    if (lighting) height = smooth((k - 0.68) / 0.32);
    height = Math.max(0, height);

    extra.visible = levels.lampiao === 2;
    flame.visible = glow.visible = height > 0;
    const [from, to, mix] = quality > 0.5 ? [weak, good, quality * 2 - 1] : [bad, weak, quality * 2];
    outer.color.copy(from.outer).lerp(to.outer, mix);
    core.color.copy(from.core).lerp(to.core, mix);
    flame.scale.set(0.6 + 0.4 * quality, Math.max(0.001, (0.25 + 0.75 * quality) * height * flicker), 1);
    flame.rotation.z = Math.sin(time * 9) * 0.06;
    glow.material.color.copy(outer.color);
    glow.scale.setScalar(Math.max(0.001, (0.06 + 0.2 * quality) * height * (extra.visible ? 1.25 : 1)));

    // o pulso vira ao apagar
    const x = -Math.min(0.3, 0.27 * camera.aspect);
    const twist = snuffing ? Math.sin((off / SNUFF_SECONDS) * Math.PI) : 0;
    lamp.position.set(x, -0.27 - twist * 0.025, -0.6);
    lamp.rotation.z = twist * 0.18 + Math.sin(time * 1.4) * 0.012;

    smoke.forEach((puff, i) => {
      const age = off - SNUFF_SECONDS * 0.6 - i * 0.09;
      puff.visible = !lit && !lighting && age > 0 && age < 0.8;
      puff.position.set(x + Math.sin(age * 7 + i) * 0.012, -0.22 + age * 0.16, -0.58);
    });

    // o isqueiro sobe, risca duas vezes, pega fogo, encosta no pavio e desce
    lighter.group.visible = !!lighting;
    let spark = 0;
    if (lighting) {
      const up = smooth(k / 0.25) * (1 - smooth((k - 0.86) / 0.14));
      lighter.group.position.set(x + 0.22 - up * 0.12 - smooth((k - 0.6) / 0.2) * 0.025, -0.55 + up * 0.26, -0.56);
      lighter.group.rotation.z = 0.25 + smooth((k - 0.6) / 0.2) * 0.2;
      const strike = [0.28, 0.45].find(t => k >= t && k < t + 0.08);
      spark = strike ? 1 - (k - strike) / 0.08 : 0;
      lighter.sparks.forEach(s => {
        s.visible = spark > 0;
        s.position.set(rnd(-0.03, 0.025), 0.045 + rnd(-0.008, 0.05), rnd(-0.01, 0.02));
      });
      lighter.flame.visible = lighter.glow.visible = k > 0.5 && k < 0.88;
      lighter.flame.scale.y = 0.6 + Math.sin(time * 40) * 0.08;
    }

    const lighterGlow = lighting && k > 0.5 && k < 0.88 ? 0.35 : 0;
    const power = Math.max(height, lighterGlow, spark * 0.6);
    // cor da luz sobre as mãos e a picareta
    paintMaterial.color
      .copy(outer.color)
      .lerp(white, 0.6)
      .multiplyScalar(0.95 * Math.min(1, power) * (0.55 + 0.45 * quality) * flicker);
    lightHands(paintMaterial.color);
    // a enferrujada é sempre a velha: a boa ele levou
    doubleHead.visible = levels.picareta === 2 && !rusty;
    head.visible = !doubleHead.visible;
    head.material = rusty ? rusted : paintMaterial;
    rusted.color.copy(paintMaterial.color).multiply(rust);
    return { power, dark: !lit && !lighting && !snuffing };
  }

  return { pickaxe, lamp, update, settle };
}
