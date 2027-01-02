// O que só aparece em tela larga (computador): o resto do barraco e do terreiro.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { slab, drum, ell, cap, paint, grime } from './modelos.js';

const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function put(scene, mat, list, size, position) {
  const model = mesh(voxelize(list, 100 / size), 64, mat);
  model.position.set(...position);
  model.castShadow = model.receiveShadow = true;
  scene.add(model);
}

const barril = [drum(0, 30, 11, 0x5a3418), drum(4, 7, 11.8, 0x55585e), drum(23, 26, 11.8, 0x55585e), grime(0x2a180a, 5, 0.2, 3)];
const sacos = [
  ell([0, 9, 0], [12, 10, 10], 0x8a744a),
  ell([15, 6, 5], [9, 7, 8], 0x7a6238),
  ell([2, 22, 0], [8, 6, 7], 0x97825a),
  grime(0x4a3a1e, 9, 0.18, 2),
];
const garrafa = (x, y, cor) => [slab([x, y + 5, 0], [6, 10, 6], cor), slab([x, y + 12, 0], [2.4, 5, 2.4], 0x3a2a1a)];

/* venda: balcão que continua, prateleiras com garrafa, barris e sacos */
export function cantosDaVenda(scene, mat) {
  for (const lado of [-1, 1]) {
    put(
      scene,
      mat,
      [
        slab([0, 4.5, 39], [80, 5, 52], 0x3a2312),
        slab([0, -14, 62], [80, 32, 4], 0x2a1809),
        ...[-26, 0, 26].map(x => paint(slab([x, -10, 64], [1.6, 46, 6], 0x120a05))),
        grime(0x160d06, 31, 0.16),
      ],
      1.7,
      [lado * 95, 0, 0],
    );
    const estante = [];
    [28, 58, 88].forEach((y, andar) => {
      estante.push(slab([0, y, 0], [66, 3, 12], 0x2a1809));
      for (let i = 0; i < 6; i++)
        if (hash(i + lado, andar) > 0.25)
          estante.push(...garrafa(-27 + i * 11, y + 1, [0x2f4a32, 0x6a3a14, 0x4a5a6a, 0x7a1c12][Math.floor(hash(andar, i * lado) * 4)]));
    });
    estante.push(slab([-33, 58, 0], [3, 68, 10], 0x24160b), slab([33, 58, 0], [3, 68, 10], 0x24160b));
    put(scene, mat, estante, 2.2, [lado * 104, 0, -26]);
    put(scene, mat, lado < 0 ? barril : sacos, 1.7, [lado * 82, 8, 24]);
    const luz = new THREE.PointLight(0xff8a30, 0.8, 110);
    luz.position.set(lado * 100, 70, 10);
    scene.add(luz);
  }
}

/* terreiro: árvore seca, carrinho de minério, barril e cerca */
export function cantosDoTerreiro(scene, mat) {
  const arvore = n => [
    cap([0, 0, 0], [n * 2, 42, 0], 4.5, 2.6, 0x2a1c14),
    cap([n * 2, 40, 0], [-12, 60, 2], 2.4, 1, 0x2a1c14),
    cap([n * 2, 34, 0], [16, 52, -2], 2.2, 0.9, 0x2a1c14),
    cap([-12, 60, 2], [-20, 62, 2], 1.2, 0.7, 0x2a1c14),
    cap([n * 2, 42, 0], [4, 70, 0], 2, 0.8, 0x2a1c14),
  ];
  put(scene, mat, arvore(1), 2, [-100, 0, 4]);
  put(scene, mat, arvore(-1), 2.4, [112, 0, -12]);
  put(
    scene,
    mat,
    [
      slab([0, 12, 0], [28, 14, 18], 0x4a4038),
      slab([0, 19.5, 0], [31, 2, 21], 0x6a625a),
      slab([0, 21, 0], [25, 2, 15], 0x2a2018),
      ...[-9, 9].flatMap(x => [-10, 10].map(z => ell([x, 4, z], [4.5, 4.5, 2], 0x2a2a2e))),
      ...[-7, 0, 6].map(x => ell([x, 23, x % 3], [4.5, 3.5, 4], 0x5a4a3a)),
      grime(0x6a3214, 4, 0.2, 3),
    ],
    1.3,
    [68, 0, 34],
  );
  put(
    scene,
    mat,
    [drum(0, 18, 7, 0x5a3418), drum(2, 4, 7.6, 0x55585e), drum(14, 16, 7.6, 0x55585e), grime(0x2a180a, 5, 0.2, 2)],
    1.1,
    [-68, 0, 28],
  );
  const cerca = [];
  for (let x = -40; x <= 40; x += 16) cerca.push(cap([x, 0, 0], [x + hash(x) * 2 - 1, 17 + hash(x, 2) * 5, 0], 2, 1.6, 0x3a2614));
  cerca.push(cap([-42, 12, 1], [42, 14, 1], 1.2, 1.2, 0x2e1e10));
  for (const lado of [-1, 1]) put(scene, mat, cerca, 1.6, [lado * 128, 0, 20]);
  const luz = new THREE.PointLight(0xff8a30, 0.5, 120);
  luz.position.set(78, 30, 60);
  scene.add(luz);
}
