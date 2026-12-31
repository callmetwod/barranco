// Corpo-seco do Barranco. Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
// Da lenda: ruim demais, nem a terra o aceitou. O corpo secou, e unhas e cabelo nunca pararam de crescer.
import { ell, cap, paint, hash } from '../voxel.js';
import { rig } from '../models/rig.js';
import { createAnimation } from './corpo-seco-anim.js';

const SKIN = 0x6e5a45,
  DEEP = 0x3b2c22,
  BONE = 0xb5a585,
  NAIL = 0x9c8a5e;
const HAIR = 0x17110d,
  CLAY = 0x7a3118,
  ROOT = 0x3d2815,
  CLOTH = 0x2c2a26,
  DARK = 0x0a0605;

const EYE = { x: 3.6, y: 65.5, z: 33 };
const HEAD = [0, 66, 14]; // pivô da cabeça

// Os olhos não recebem luz nem neblina: aparecem mesmo no breu.
function addEyes(head, scale) {
  const geometry = new THREE.BoxGeometry(2 * scale, 1.6 * scale, scale);
  const material = new THREE.MeshBasicMaterial({ color: 0xff2a14, fog: false });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geometry, material);
    eye.position.set(side * EYE.x * scale, (EYE.y - HEAD[1]) * scale, (EYE.z - HEAD[2]) * scale);
    head.add(eye);
  }
}

// Mecha de cabelo: fios finos que caem, cada um de um tamanho.
function hair(x, y, z, length, seed) {
  const drop = length * (0.6 + hash(seed, 3, 7) * 0.7);
  return cap([x, y, z], [x * 1.25, y - drop, z - 3 + hash(seed, 5, 1) * 5], 1.3, 0.8, HAIR);
}

// Dedos compridos terminando em unhas que arrastam no chão.
function hand(x, y, z, side) {
  const shapes = [ell([x, y, z], [3, 2.6, 3], DEEP)];
  for (let k = -1; k <= 1; k++) {
    const knuckle = [x + side * k * 3.2, y - 6, z + 4 + (k ? 0 : 1.5)];
    const tip = [x + side * k * 4.8, Math.max(1, y - 17 + Math.abs(k) * 2), z + 8 + (k ? 0 : 3)];
    shapes.push(cap([x, y, z], knuckle, 1.5, 1.1, SKIN), cap(knuckle, tip, 1.2, 0.7, NAIL));
  }
  return shapes;
}

// Um braço é mais comprido que o outro: nada nele está no lugar.
function arm(side, reach, name) {
  const shoulder = [side * 10, 66, 5],
    elbow = [side * 20, 41 - reach, -1],
    wrist = [side * 17, 20 - reach, 13];
  return {
    [`arm${name}`]: [shoulder, [cap(shoulder, elbow, 3.2, 1.8, SKIN), ell(elbow, [2.6, 2.6, 2.6], BONE)], 'body'],
    [`fore${name}`]: [elbow, [cap(elbow, wrist, 2, 1.4, SKIN), paint(ell(wrist, [4, 8, 6], DEEP)), ...hand(...wrist, side)], `arm${name}`],
  };
}

// Perna dobrada como de quem morreu encolhido, com barro vermelho até a canela.
function leg(side, name) {
  const hip = [side * 5.5, 37, -3],
    knee = [side * 10, 23, 9],
    heel = [side * 8, 9, -6],
    foot = [side * 9, 2, 3];
  return {
    [`leg${name}`]: [
      hip,
      [
        cap(hip, knee, 3.4, 2.2, SKIN),
        ell(knee, [2.8, 2.8, 2.8], BONE),
        cap(hip, [side * 9, 26, 6], 4.2, 3, CLOTH), // o que sobrou da calça
      ],
    ],
    [`shin${name}`]: [
      knee,
      [
        cap(knee, heel, 2.2, 1.5, SKIN),
        cap(heel, foot, 1.7, 2, SKIN),
        cap(foot, [side * 12, 1, 11], 1.3, 0.6, NAIL),
        cap(foot, [side * 6, 1, 11], 1.3, 0.6, NAIL),
        paint(ell([side * 9, 4, 0], [9, 11, 14], CLAY)),
      ],
      `leg${name}`,
    ],
  };
}

function body() {
  const shapes = [
    ell([0, 38, -3], [8, 5, 5.5], DEEP),
    cap([0, 38, -3], [0, 50, -2], 3.2, 3.2, DEEP), // cintura só de espinha
    ell([0, 58, 1], [11, 12, 8], SKIN),
    ell([0, 67, 2], [12, 7, 9], SKIN), // corcunda
    paint(ell([0, 52, 10], [6, 11, 6], DARK)), // o oco do peito
  ];
  for (let k = 0; k < 4; k++) {
    // costelas
    const y = 49 + k * 4.6;
    shapes.push(cap([-10, y + 1.5, 4], [-3, y, 9], 1.1, 0.9, BONE), cap([10, y + 1.5, 4], [3, y, 9], 1.1, 0.9, BONE));
  }
  for (let k = 0; k < 7; k++) {
    // vértebras saltadas
    const y = 44 + k * 4.6,
      z = -4 - Math.sin((k / 6) * Math.PI) * 4.5;
    shapes.push(cap([0, y, z], [0, y + 2.5, z - 3.5], 1.7, 0.8, BONE));
  }
  // raízes que saem das costas: a terra tentou engolir e cuspiu
  shapes.push(
    cap([-6, 66, -5], [-17, 80, -11], 2, 0.8, ROOT),
    cap([-12, 74, -8], [-13, 85, -6], 1.1, 0.7, ROOT),
    cap([7, 62, -6], [16, 72, -15], 1.8, 0.7, ROOT),
    cap([3, 70, -5], [6, 83, -13], 1.4, 0.7, ROOT),
    paint(ell([-9, 57, 0], [6, 7, 9], CLAY)),
    paint(ell([8, 40, -3], [5, 6, 6], CLAY)),
  );
  return [[0, 38, -3], shapes];
}

// A cabeça pende para a frente, abaixo dos ombros, com o queixo solto.
function head() {
  const shapes = [
    cap([0, 67, 8], [0, 65, 22], 3, 2.6, DEEP), // pescoço esticado
    ell([0, 66, 25], [7.5, 8, 7.5], SKIN),
    paint(ell([0, 69, 31], [7, 5, 4], BONE)), // o osso aparecendo na testa e na face
    paint(ell([-EYE.x, EYE.y, 32], [2.8, 2.6, 4], DARK)),
    paint(ell([EYE.x, EYE.y, 32], [2.8, 2.6, 4], DARK)),
    paint(ell([0, 62, 32], [1.3, 1.8, 3], DARK)), // nariz que não há
    ell([0, 55, 25], [4, 5, 3], DARK), // goela
    ell([0, 72, 23], [8.2, 4.5, 8], HAIR),
  ];
  for (const x of [-3.2, -1.1, 1.1, 3.2]) {
    // dentes
    shapes.push(cap([x, 60, 31], [x, 57.5, 31], 0.8, 0.6, BONE));
  }
  const locks = [
    [-7.5, 70, 27, 22],
    [-8, 71, 22, 34],
    [-6, 73, 18, 40],
    [-2, 74, 17, 38],
    [2.5, 74, 17, 42],
    [6, 73, 18, 36],
    [8, 71, 23, 30],
    [7.5, 69, 28, 17],
    [-5, 72, 30, 11],
    [-1.8, 73, 31, 7],
  ];
  locks.forEach(([x, y, z, length], i) => shapes.push(hair(x, y, z, length, i)));
  return [HEAD, shapes, 'body'];
}

// O queixo, solto: é o que abre quando ele respira e quando te pega.
function jaw() {
  const shapes = [
    cap([-4.5, 58, 24], [0, 53, 30], 1.8, 1.6, SKIN),
    cap([4.5, 58, 24], [0, 53, 30], 1.8, 1.6, SKIN),
    cap([-2.5, 54, 29], [2.5, 54, 29], 1.4, 1.4, DEEP),
  ];
  for (const x of [-2, -0.7, 0.7, 2]) shapes.push(cap([x, 54, 31], [x, 56.5, 31.5], 0.7, 0.5, BONE));
  return [[0, 59, 23], shapes, 'head'];
}

export const SCALE = 1.6; // maior que o garimpeiro

export function createCorpoSeco() {
  const model = rig(
    {
      ...leg(-1, 'L'),
      ...leg(1, 'R'),
      body: body(),
      ...arm(-1, 3, 'L'),
      ...arm(1, 0, 'R'),
      head: head(),
      jaw: jaw(),
    },
    64,
  );
  addEyes(model.G.head, 0.0135);
  model.root.scale.setScalar(SCALE);
  model.animate = createAnimation(model.G, model.root);
  return model;
}
