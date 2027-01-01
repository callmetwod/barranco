// Os modelos em voxel da tela inicial e da loja: objetos, balcão e o vendeiro.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { ell, cap, paint, hash } from '../voxel.js';

const DARK = 0x0c0706;

const slab = ([x, y, z], [w, h, d], col) => {
  const min = [x - w / 2, y - h / 2, z - d / 2],
    max = [x + w / 2, y + h / 2, z + d / 2];
  return { col, min, max, f: (a, b, c) => a >= min[0] && a <= max[0] && b >= min[1] && b <= max[1] && c >= min[2] && c <= max[2] };
};
const drum = (y0, y1, r, col) => ({
  col,
  min: [-r, y0, -r],
  max: [r, y1, r],
  f: (x, y, z) => y >= y0 && y <= y1 && x * x + z * z <= r * r,
});
// sujeira: manchas por cima do que já existe
const grime = (col, seed, k, scale = 4) => ({
  col,
  paint: true,
  min: [-60, -80, -40],
  max: [60, 110, 40],
  f: (x, y, z) => hash(Math.floor(x / scale) + seed, Math.floor(y / scale), Math.floor(z / scale)) < k,
});

const face = (y, skin, shade, { w = 11, h = 13, d = 11 } = {}) => [
  ell([0, y, 0], [w, h, d], skin),
  paint(ell([-w * 0.38, y + 2, d], [3.4, 3, 5], shade)),
  paint(ell([w * 0.38, y + 2, d], [3.4, 3, 5], shade)),
  slab([-4.2, y + 2, d - 1.2], [3.4, 3, 3], DARK),
  slab([4.2, y + 2, d - 1.2], [3.4, 3, 3], DARK),
  cap([0, y + 3, d - 1], [0, y - 3, d + 2.5], 1.8, 2.4, skin),
];
/* ---------- objetos: cubo de 0,76 cm, o mesmo das mãos e do lampião. Unidades de 5 mm ---------- */
const BRASS = 0x8a6a2e,
  DK = 0x4a3a28,
  IRON = 0x6d7078,
  EDGE = 0xb9bcc4,
  RUST = 0x7a3c1c,
  CORK = 0x6b4526,
  PAPER = 0xc9bc98,
  WOOD = 0x6a4222,
  WOOD2 = 0x4a2c16;
const remedio = [
  () => [
    drum(0, 26, 10, 0x5a2410),
    ell([0, 26, 0], [10, 5, 10], 0x5a2410),
    drum(28, 35, 4, 0x5a2410),
    drum(35, 40, 5, CORK),
    paint(drum(6, 20, 11, PAPER)),
    paint(slab([0, 13, 9], [3, 10, 4], 0x8a1c12)),
    paint(slab([0, 13, 9], [10, 3, 4], 0x8a1c12)),
    grime(0x3a2a18, 2, 0.12, 3),
  ],
  () => [
    slab([0, 13, 0], [22, 26, 11], 0x24492f),
    slab([0, 28, 0], [12, 5, 8], 0x24492f),
    drum(30, 36, 4.5, 0x8a8f96),
    paint(slab([0, 12, 5], [15, 14, 3], PAPER)),
    paint(slab([0, 16, 6], [11, 2, 3], DK)),
    paint(slab([0, 11, 6], [11, 2, 3], DK)),
    paint(slab([0, 7, 6], [7, 2, 3], 0x8a1c12)),
    grime(0x14261a, 5, 0.15, 3),
  ],
  () => [
    drum(0, 14, 14, 0x8a8f96),
    drum(14, 18, 15, IRON),
    paint(drum(3, 11, 15, 0x8a1c12)),
    paint(ell([0, 19, 0], [8, 3, 8], PAPER)),
    paint(ell([9, 10, 10], [6, 7, 6], RUST)),
    paint(ell([-11, 4, 6], [6, 5, 8], RUST)),
  ],
];
const alca = (a, b) => [
  cap([-a, 15, 0], [-a - 1, b - 4, 0], 1.7, 1.7, IRON),
  cap([-a - 1, b - 4, 0], [-a + 1, b, 0], 1.7, 1.7, IRON),
  cap([-a + 1, b, 0], [a - 1, b, 0], 1.6, 1.6, IRON),
  cap([a - 1, b, 0], [a + 1, b - 4, 0], 1.7, 1.7, IRON),
  cap([a + 1, b - 4, 0], [a, 15, 0], 1.7, 1.7, IRON),
];
const chama = h => [ell([0, -2, 0], [3, h, 3], 0xffb030), ell([0, -4, 0], [1.8, h * 0.5, 1.8], 0xfff0b0)];
const lampiao = [
  () => [
    drum(-20, -17, 9, DK),
    ell([0, -13, 0], [11, 5, 11], BRASS),
    drum(-9, -7, 8, DK),
    drum(13, 16, 10, BRASS),
    ell([0, 17, 0], [8, 5, 8], DK),
    drum(20, 24, 4, BRASS),
    ...alca(9, 32),
    ...[-7, 7].flatMap(x => [-5, 5].map(z => cap([x, -8, z], [x, 14, z], 1.2, 1.2, DK))),
    ...chama(6),
    paint(ell([6, -12, 7], [5, 4, 5], RUST)),
  ],
  () => [
    drum(-22, -18, 13, DK),
    ell([0, -13, 0], [15, 6, 15], BRASS),
    drum(-8, -6, 11, DK),
    drum(17, 21, 13, BRASS),
    ell([0, 22, 0], [11, 6, 11], DK),
    drum(26, 32, 5, BRASS),
    drum(32, 34, 8, DK),
    ...alca(12, 42),
    ...[-10, 10].flatMap(x => [-6, 6].map(z => cap([x, -7, z], [x, 18, z], 1.4, 1.4, BRASS))),
    drum(4, 6, 12, BRASS),
    ...chama(9),
    paint(ell([-10, -12, 10], [6, 5, 6], 0xb08a3a)),
  ],
  () => [
    slab([0, -18, 0], [24, 5, 18], DK),
    slab([0, 17, 0], [26, 5, 20], IRON),
    slab([0, 22, 0], [16, 5, 12], DK),
    drum(24, 28, 4, IRON),
    ...alca(9, 36),
    ...[-10, 10].flatMap(x => [-7, 7].map(z => slab([x, 0, z], [2.6, 32, 2.6], IRON))),
    cap([-10, -15, 8], [10, 14, 8], 0.9, 0.9, IRON),
    cap([10, -15, 8], [-10, 14, 8], 0.9, 0.9, IRON),
    ell([0, -13, 0], [6, 4, 6], BRASS),
    ...chama(8),
    paint(ell([9, 18, 8], [8, 4, 8], RUST)),
  ],
];
const cabo = (col = WOOD) => [cap([0, -72, 0], [0, 0, 0], 3, 2.6, col), paint(cap([0, -71, 0], [0, -54, 0], 3.8, 3.8, WOOD2))];
const picareta = [
  () => [
    ...cabo(),
    slab([0, 0, 0], [6, 8.6, 7], IRON),
    slab([0, 5, 0], [3.6, 2.4, 3.6], IRON),
    cap([0, 1, 0], [-10, 0, 0], 2.9, 2.3, IRON),
    cap([-10, 0, 0], [-18, -5, 0], 2.3, 1.7, IRON),
    cap([-18, -5, 0], [-23, -12, 0], 1.7, 1, EDGE),
    cap([0, 1, 0], [10, 2, 0], 3, 2.6, IRON),
    cap([10, 2, 0], [19, -1, 0], 2.6, 2.2, IRON),
    paint(ell([20, -1, 0], [2.6, 5, 5], EDGE)),
    paint(slab([7.5, 1.4, 2], [5.6, 4.4, 6], RUST)),
    paint(slab([-10.5, -0.6, 1], [3.4, 4, 7], RUST)),
  ],
  () => [
    ...cabo(WOOD2),
    slab([0, 0, 0], [8, 11, 9], DK),
    cap([0, 1, 0], [-12, 1, 0], 3.6, 3, IRON),
    cap([-12, 1, 0], [-22, -4, 0], 3, 2, IRON),
    cap([-22, -4, 0], [-28, -13, 0], 2, 1, EDGE),
    cap([0, 1, 0], [12, 1, 0], 3.6, 3, IRON),
    cap([12, 1, 0], [22, -4, 0], 3, 2, IRON),
    cap([22, -4, 0], [28, -13, 0], 2, 1, EDGE),
    paint(slab([0, 0, 0], [3, 14, 12], BRASS)),
    paint(cap([0, -12, 0], [0, -7, 0], 4, 4, 0x8a1c12)),
  ],
  () => [
    ...cabo(),
    slab([0, 0, 0], [9, 11, 9], IRON),
    cap([0, 1, 0], [-11, 0, 0], 3, 2.4, IRON),
    cap([-11, 0, 0], [-24, -9, 0], 2.4, 0.9, EDGE),
    slab([10, 1, 0], [14, 10, 10], IRON),
    slab([18, 1, 0], [3, 12, 12], DK),
    cap([0, -6, 0], [0, -20, 0], 3, 3, 0x2a2420),
    paint(ell([9, 4, 4], [7, 5, 6], RUST)),
    grime(0x3a2a20, 21, 0.18, 3),
  ],
];

/* bombinha antiga: pera de borracha, vidro com o remédio e bico de vidro */
const BORR = 0x5e1c14,
  VID = 0x9fb8b0,
  LIQ = 0xd8871c;
const cx = (x0, x1, r, col, y = 0) => ({
  col,
  min: [x0, y - r, -r],
  max: [x1, y + r, r],
  f: (x, yy, z) => x >= x0 && x <= x1 && (yy - y) ** 2 + z * z <= r * r,
});
const bombaAntiga = [
  ell([-15, 3, 0], [9, 8, 8], BORR),
  paint(slab([-15, 3, 0], [1.5, 18, 18], 0x3a100c)),
  cx(-7, -3, 3, 0x2a1208, 3),
  cx(-3, 1, 2.2, BRASS, 3),
  ell([7, 4, 0], [8, 8, 8], VID),
  paint(slab([7, -1, 0], [18, 8, 18], LIQ)),
  drum(11, 16, 3.6, VID),
  drum(16, 19, 4.4, BRASS),
  cap([7, 17, 0], [9, 23, 0], 2, 1.8, VID),
  cap([9, 23, 0], [20, 26, 0], 1.8, 1.5, VID),
  ell([21.5, 26.4, 0], [3, 2.8, 2.8], VID),
  paint(ell([4, 7, 8], [2, 4, 3], 0xe8f0ea)),
  grime(0x2a1a10, 11, 0.06, 3),
];
export function secoParts() {
  const S = 0x8c745a,
    D = 0x2e2019,
    C = 0x2a2622,
    H = 0x0e0a08;
  const sujo = grime(0x17100b, 9, 0.12);
  const acima = (p, y) => ({ ...p, min: [p.min[0], Math.max(p.min[1], y), p.min[2]], f: (x, yy, z) => yy >= y && p.f(x, yy, z) });
  const rosto = face(68, S, D, { w: 9, h: 14, d: 9 });
  const o = {
    torso: [
      cap([0, 0, -4], [0, 34, -4], 12, 14, C),
      cap([-16, 44, -6], [16, 44, -6], 9, 9, C),
      ell([0, 34, -5], [17, 18, 10], C),
      paint(slab([0, 32, 6], [7, 36, 10], 0x9c9078)),
      cap([0, 46, 5], [0, 30, 8], 1.4, 2.2, 0x5e1c14),
      cap([0, 46, -4], [0, 60, 3], 4.5, 4, S),
      sujo,
    ],
    head: [
      acima(rosto[0], 60),
      rosto[1],
      rosto[2],
      rosto[3],
      rosto[4],
      rosto[5],
      paint(ell([-8, 63, 7], [4, 6, 6], D)),
      paint(ell([8, 63, 7], [4, 6, 6], D)),
      slab([0, 58, 4], [10, 7, 5], DARK),
      slab([0, 61, 9], [7, 1.4, 2], 0x6a5a48),
      ell([0, 77, 2], [27, 1.8, 23], H),
      cap([0, 78, 0], [0, 89, -3], 10, 8, H),
      paint(slab([0, 80, 0], [30, 3, 30], 0x4a140e)),
      sujo,
    ],
    jaw: [
      {
        ...ell([0, 59, 2], [6.5, 6, 8.5], S),
        max: [6.5, 59.5, 10.5],
        f: (x, y, z) => y < 59.5 && (x / 6.5) ** 2 + ((y - 59) / 6) ** 2 + ((z - 2) / 8.5) ** 2 <= 1,
      },
      slab([0, 55, 8], [6, 3, 3], S),
      sujo,
    ],
    arms: [-1, 1].map(s => ({
      s,
      sh: [s * 22, 46, -2],
      el: [s * 31, 22, 4],
      wr: [s * 15, 13, 20],
      up: [cap([s * 22, 46, -2], [s * 31, 22, 4], 6, 4.2, C), sujo],
      fore: [cap([s * 31, 22, 4], [s * 15, 13, 20], 3.7, 2.4, S), paint(cap([s * 31, 22, 4], [s * 26, 19, 9], 5, 5, C)), sujo],
      hand: [
        ell([s * 13.5, 12, 22.5], [5, 2.6, 4.6], S),
        ...[-1.5, -0.5, 0.5, 1.5].map(k => ell([s * 13.5 + k * 3, 13.4, 25.5], [1.7, 1.7, 1.7], S)),
        cap([s * 10, 12, 21], [s * 6, 10.6, 25], 1.9, 1.6, S),
        cap([s * 6, 10.6, 25], [s * 5, 9.6, 30], 1.6, 1.2, S),
        paint(ell([s * 5, 10, 31], [1.8, 1.8, 1.8], D)),
        sujo,
      ],
      fingers: [-1.5, -0.5, 0.5, 1.5].map(k => {
        const len = Math.abs(k) > 1 ? -2.5 : 0,
          x = s * 13.5 + k * 3.4,
          x2 = s * 13.5 + k * 4.4;
        return {
          root: [x, 12.5, 25.5],
          list: [
            cap([x, 12.5, 25.5], [x2, 12, 33 + len * 0.5], 1.5, 1.3, S),
            ell([x2, 12.2, 33 + len * 0.5], [1.7, 1.7, 1.7], S),
            cap([x2, 12, 33 + len * 0.5], [x2, 9, 40 + len], 1.3, 1.05, S),
            paint(ell([x2, 9.4, 40.5 + len], [1.6, 1.8, 1.8], D)),
            sujo,
          ],
        };
      }),
    })),
  };
  return o;
}
export const balcao = (() => {
  const W1 = 0x3a2312,
    W2 = 0x2a1809;
  return [
    slab([0, 4.5, 39], [108, 5, 52], W1),
    slab([0, -14, 62], [104, 32, 4], W2),
    ...[-30, -10, 10, 30].map(x => paint(slab([x, -10, 64], [1.6, 46, 6], 0x120a05))),
    ...[27, 41, 55].map(z => paint(slab([0, 6, z], [108, 3, 1.6], 0x120a05))),
    drum(7, 8.5, 0, 0),
    ...[
      [-4, 33],
      [1, 35],
      [5, 32],
    ].map(([x, z]) => slab([x, 8, z], [2.4, 2, 2.4], 0xd9a12c)),
    grime(0x160d06, 31, 0.16),
  ].filter(p => p.col !== 0 || p.paint);
})();
export const itens = { remedio: remedio[0](), bombinha: bombaAntiga, lampiao: lampiao[1](), picareta: picareta[1]() };
export const nivel1 = { lampiao: lampiao[0](), picareta: picareta[0]() };
export { slab, drum, grime, ell, cap, paint };

// o saquinho de ouro e a mão que entrega (a do garimpeiro, de costas para a tela)
const COURO = 0x4a2c16,
  CORDA = 0xe6d8ac,
  PELE = 0x9a6a48,
  MANGA = 0x4a3a28;
export const saquinho = [
  ell([0, 11, 0], [12, 12, 11], COURO),
  drum(18, 25, 5, COURO),
  ell([0, 27, 0], [7, 4, 6], COURO),
  paint(drum(21, 23, 6, CORDA)),
  cap([4, 22, 5], [9, 13, 10], 0.9, 0.9, CORDA),
  ell([0, 29, 0], [4, 2, 3], 0xe0b02c),
  grime(0x2a180a, 9, 0.18, 3),
  grime(0x6a4424, 4, 0.07, 2),
];
export const maoQueEntrega = [
  ell([2, -5, 2], [12, 6, 11], PELE),
  cap([-9, -3, 0], [-11, 8, 7], 3.4, 2.6, PELE),
  ...[-6, 0, 6].map(x => cap([x + 3, -5, -7], [x + 2, 1, -12], 3, 2.4, PELE)),
  cap([4, -8, 10], [18, -40, 38], 8, 10, PELE),
  cap([12, -27, 28], [26, -62, 54], 11, 12, MANGA),
  grime(0x5a3a24, 15, 0.16, 3),
];
