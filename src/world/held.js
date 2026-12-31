// Mãos do garimpeiro: sólidos traçados na imagem de referência, com a pele projetada por cima.
import { LEFT_HAND, RIGHT_HAND } from '../content/hand-shapes.js';

const DEPTH = 0.62; // distância da câmera em que foram traçadas
const PX = (2 * DEPTH * Math.tan((36 * Math.PI) / 180)) / 1345; // tamanho, no mundo, de um ponto da imagem
export const RIGHT_GRIP = [548, 1166],
  LEFT_GRIP = [128, 1164]; // onde fica o punho na imagem
const FACES = [
  [0, 1, 2, 3],
  [4, 5, 1, 0],
  [1, 5, 6, 2],
  [4, 0, 3, 7],
  [3, 2, 6, 7],
  [5, 4, 7, 6],
];
const FACE_LIGHT = [1, 1, 1, 0.8, 0.62, 0.6]; // frente, topo, direita, esquerda, baixo, costas
const SHIRT = [0.3, 0.22, 0.13];

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const middle = points => points[0].map((_, i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);

// ponto da imagem -> posição em volta do punho, já descontando a perspectiva
function place([x, y, z], grip) {
  const near = 1 - (z * PX) / DEPTH;
  const left = (grip[0] - 336) * PX,
    top = (747.5 - grip[1]) * PX;
  return [(x - 336) * PX * near - left, (747.5 - y) * PX * near - top, z * PX];
}

// as cores da imagem já estão iluminadas; a cor de `lightHands` é quanto da chama está chegando.
// `gain` compensa a borda escura da tela, que já aparecia na imagem e o jogo aplica de novo
const materials = [];
function litMaterial(map, gain = 1) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, map: map || null });
  materials.push({ material, gain });
  return material;
}
export function lightHands(color) {
  for (const { material, gain } of materials)
    material.color.setRGB((color.r / 0.95) * gain, (color.g / 0.8) * gain, (color.b / 0.633) * gain);
}

function skinTexture(hand) {
  const texture = new THREE.TextureLoader().load(hand.skin);
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

// paint(bloco, face, ponto) devolve { color } ou { uv }
function build(blocks, grip, steps, material, paint) {
  const positions = [],
    colors = [],
    uvs = [];
  blocks.forEach((corners, index) =>
    FACES.forEach((quad, face) => {
      const [a, b, c, d] = quad.map(i => corners[i]);
      const at = (u, v) => mix(mix(a, b, u), mix(d, c, u), v);
      for (let i = 0; i < steps; i++)
        for (let j = 0; j < steps; j++) {
          const cell = [
            at(i / steps, j / steps),
            at((i + 1) / steps, j / steps),
            at((i + 1) / steps, (j + 1) / steps),
            at(i / steps, (j + 1) / steps),
          ];
          for (const corner of [0, 3, 2, 0, 2, 1]) {
            const { color, uv } = paint(corners, face, cell[corner], index);
            positions.push(...place(cell[corner], grip));
            colors.push(...color);
            uvs.push(...(uv || [0, 0]));
          }
        }
    }),
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return new THREE.Mesh(geometry, material);
}

function skinPainter({ box: [x0, y0, x1, y1] }, fold) {
  return (corners, face, point) => {
    const center = mix(middle(corners.slice(0, 4)), middle(corners.slice(4)), 0.3);
    const [x, y] = fold ? fold(point) : mix(point, center, 0.035);
    return { color: [0, 0, 0].fill(FACE_LIGHT[face]), uv: [(x - x0) / (x1 - x0), 1 - (y - y0) / (y1 - y0)] };
  };
}

// Só um pedaço do antebraço aparece na imagem. O resto repete esse pedaço, indo e voltando,
// em vez de puxar o último ponto (que vira um borrão esticado).
function armFold(wrist, elbow, visible) {
  const axis = [elbow[0] - wrist[0], elbow[1] - wrist[1]],
    size = axis[0] ** 2 + axis[1] ** 2;
  return ([x, y]) => {
    const t = ((x - wrist[0]) * axis[0] + (y - wrist[1]) * axis[1]) / size;
    let k = Math.abs(t) % (visible * 2);
    if (k > visible) k = visible * 2 - k;
    k = visible * 0.12 + k * 0.8;
    return [x - axis[0] * (t - k), y - axis[1] * (t - k)];
  };
}

// manga: continua o antebraço até fora da tela (só se vê em tela larga)
function sleeve(arm, near, far, reach) {
  const wide = near.map(i => {
    const out = mix(arm[i], middle(far.map(j => arm[j])), 0);
    return mix(middle(near.map(j => arm[j])), out, 1.12);
  });
  const step = mix(
    [0, 0, 0],
    middle(near.map(i => arm[i])).map((v, i) => v - middle(far.map(j => arm[j]))[i]),
    reach,
  );
  return { wide, end: wide.map(p => p.map((v, i) => v + step[i])) };
}

function createArm(hand, grip, material, near, far, visible) {
  const arm = hand.blocks[0],
    wrist = middle(near.map(i => arm[i])),
    elbow = middle(far.map(i => arm[i]));
  const group = new THREE.Group();
  group.add(build([arm], grip, 16, material, skinPainter(hand, armFold(wrist, elbow, visible))));
  const { wide, end } = sleeve(arm, far, near, 1.6),
    cloth = [];
  far.forEach((i, n) => {
    cloth[i] = wide[n];
  });
  near.forEach((i, n) => {
    cloth[i] = end[n];
  });
  group.add(build([cloth], grip, 1, litMaterial(), (_, face) => ({ color: SHIRT.map(v => v * FACE_LIGHT[face]) })));
  return { group, wrist: new THREE.Vector3(...place(wrist, grip)), elbow: new THREE.Vector3(...place(elbow, grip)) };
}

// mão direita sem o antebraço: ele é uma peça à parte, presa no punho
export function createRightHand() {
  const material = litMaterial(skinTexture(RIGHT_HAND), 1.5);
  const hand = build(RIGHT_HAND.blocks.slice(1), RIGHT_GRIP, 6, material, skinPainter(RIGHT_HAND));
  const { group, wrist, elbow } = createArm(RIGHT_HAND, RIGHT_GRIP, material, [0, 3, 7, 4], [1, 2, 6, 5], 0.3);
  // o antebraço gira em volta do punho
  const arm = new THREE.Group();
  group.position.copy(wrist).negate();
  arm.add(group);
  arm.position.copy(wrist);
  return { hand, arm, wrist, elbow };
}

export function createLeftHand() {
  const material = litMaterial(skinTexture(LEFT_HAND), 1.08),
    group = new THREE.Group();
  group.add(build(LEFT_HAND.blocks.slice(1), LEFT_GRIP, 6, material, skinPainter(LEFT_HAND)));
  group.add(createArm(LEFT_HAND, LEFT_GRIP, material, [1, 2, 6, 5], [0, 3, 7, 4], 0.16).group);
  return group;
}

// cabo da picareta: um pau oitavado, que fica inteiro de qualquer lado que se olhe
export function createHandle() {
  const top = new THREE.Vector3(...place([510, 838, -2], RIGHT_GRIP)),
    end = new THREE.Vector3(...place([579, 1366, -2], RIGHT_GRIP));
  const axis = top.clone().sub(end);
  const geometry = new THREE.CylinderGeometry(0.0125, 0.0142, axis.length(), 8, 1).toNonIndexed();
  geometry.applyMatrix4(
    new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())),
  );
  geometry.translate(...top.clone().add(end).multiplyScalar(0.5).toArray());
  const normal = geometry.attributes.normal,
    colors = [];
  for (let i = 0; i < normal.count; i += 3) {
    // uma cor por face; a luz vem de cima e da esquerda, onde está o lampião
    const nx = (normal.getX(i) + normal.getX(i + 1) + normal.getX(i + 2)) / 3,
      nz = (normal.getZ(i) + normal.getZ(i + 1) + normal.getZ(i + 2)) / 3;
    const k = 0.72 - nx * 0.3 + Math.max(0, nz) * 0.22;
    for (let v = 0; v < 3; v++) colors.push(0.46 * k, 0.235 * k, 0.085 * k);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(normal.count * 2), 2));
  return new THREE.Mesh(geometry, litMaterial(null, 1.2));
}
export const HEAD_POSITION = place([507, 838, 0], RIGHT_GRIP);
export const LAMP_SCALE = 0.6 / DEPTH; // o lampião fica um pouco mais perto
