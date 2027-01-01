// A abertura: cinco cenas antes da primeira partida.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh, ell, cap, paint } from '../voxel.js';
import { slab, grime, itens, nivel1 } from './modelos.js';
import { createVendeiro } from './vendeiro.js';
import { play, speak, loadSounds, initAudio } from '../audio.js';
import { ABERTURA, ABERTURA_VOZES } from './sons.js';
import { OPENING, TITLE } from './textos.js';

const V = THREE.Vector3;
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pick = (l, a, b) => l[Math.floor(hash(a, b) * l.length)];
const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const basic = color => new THREE.MeshBasicMaterial({ color, fog: false });

function put(parent, list, size, pos = [0, 0, 0]) {
  const m = mesh(voxelize(list, 100 / size), 64, mat);
  m.position.set(...pos);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function box(parent, w, h, d, material, pos) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  b.position.set(...pos);
  parent.add(b);
  return b;
}
function newScene(bg, near, far) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  s.fog = new THREE.Fog(bg, near, far);
  return s;
}
const shadowLight = l => {
  l.castShadow = true;
  l.shadow.mapSize.set(1024, 1024);
  l.shadow.bias = -0.003;
  return l;
};
function flame(parent, pos, size = 2, power = 0.9, dist = 90) {
  const a = box(parent, size, size * 1.8, size, basic(0xffb040), pos),
    b = box(parent, size * 0.5, size, size * 0.5, basic(0xfff0b0), [pos[0], pos[1] - size * 0.2, pos[2] + size * 0.4]);
  const light = new THREE.PointLight(0xff9a3c, power, dist, 2);
  light.position.set(pos[0], pos[1] + 3, pos[2] + 3);
  parent.add(light);
  return (t, k = 1) => {
    const f = 1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 7.3) * 0.12;
    a.scale.set(k, f * k, k);
    b.scale.set(k, k, k);
    a.visible = b.visible = k > 0.01;
    light.intensity = power * f * k;
  };
}
function stars(s, y0, z) {
  for (let i = 0; i < 70; i++)
    box(s, 0.8, 0.8, 0.8, basic(i % 5 ? 0x3c4560 : 0x8792b4), [(hash(i, 1) - 0.5) * 260, y0 + hash(i, 2) * 120, z]);
}
function ground(s, colors, size = 3.2) {
  const list = [];
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++)
      list.push(slab([-100 + i * 13.4, -5 - hash(i, j) * 1.4, -110 + j * 13.4], [13.6, 8, 13.6], pick(colors, i + 3, j)));
  list.push(grime(0x0e0906, 6, 0.2, 5));
  put(s, list, size);
}

/* ---------- 1 e 4: o túmulo da mãe ---------- */
function grave() {
  const s = newScene(0x070a14, 130, 330);
  ground(s, [0x241b12, 0x2b2016, 0x1d1710, 0x28241a]);
  const wood = [0x6b4a2a, 0x5a3c20];
  // cruz da mãe, amarrada com pano
  const cross = [
    slab([0, 22, 0], [6, 44, 4.5], wood[0]),
    slab([0, 32, 0.6], [26, 6, 4.5], wood[1]),
    slab([0, 32, 2.6], [8, 8, 2], 0x8a7a5a),
    cap([-2, 30, 4], [-6, 20, 4], 1.3, 0.8, 0x8a3028),
    grime(0x2c1a0c, 3, 0.22, 2.5),
    grime(0x4a5a30, 9, 0.07, 2),
  ];
  put(s, cross, 1.1, [0, 0, -18]).rotation.z = 0.035;
  // monte de terra, pedras e flores secas
  const mound = [ell([0, 0, 10], [17, 7, 30], 0x3a2718), grime(0x24170d, 4, 0.3, 2.5), grime(0x584028, 7, 0.1, 2)];
  put(s, mound, 1.4, [0, 0, -14]);
  const stones = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    stones.push(
      ell(
        [Math.cos(a) * 20, 1, Math.sin(a) * 33 - 4],
        [2.4 + hash(i, 5) * 2, 2, 2.4 + hash(i, 6) * 2],
        pick([0x6a625a, 0x524a44, 0x7a7064], i, 3),
      ),
    );
  }
  put(s, stones, 1.1);
  const flowers = [];
  for (let i = 0; i < 9; i++) {
    const x = -6 + hash(i, 11) * 12,
      z = -2 + hash(i, 12) * 7;
    flowers.push(
      cap([x, 6, z], [x + 3, 7.5, z + 6], 0.6, 0.6, 0x4a4a24),
      ell([x, 7.5, z - 0.5], [1.5, 1.3, 1.5], pick([0x9a7a3a, 0x8a5a40, 0xb09a70], i, 4)),
    );
  }
  put(s, flowers, 0.8);
  // vela derretida num pires
  put(
    s,
    [ell([0, 0.6, 0], [5, 1, 5], 0x6a4a3a), slab([0, 4.5, 0], [3.2, 8, 3.2], 0xd8ccaa), ell([1, 1.6, 1], [3, 1.4, 3], 0xc8bc9a)],
    0.8,
    [13, 5, 2],
  );
  const candle = flame(s, [13, 14.4, 2], 1.5, 1.3, 80);
  // lampião apagado encostado
  const lamp = mesh(voxelize(nivel1.lampiao, 66), 48, mat);
  lamp.scale.setScalar(0.42);
  lamp.position.set(-22, 8, 6);
  lamp.castShadow = true;
  s.add(lamp);
  // outras cruzes, tortas, ao longe
  [
    [-42, -62, -0.2],
    [36, -50, 0.16],
    [60, -86, -0.1],
    [-66, -34, 0.24],
    [14, -92, 0.06],
    [-18, -84, -0.08],
  ].forEach(([x, z, r], i) => {
    const h = 22 + hash(i, 40) * 10;
    put(s, [slab([0, h / 2, 0], [4, h, 3], 0x3a2a1a), slab([0, h * 0.72, 0], [15, 4, 3], 0x32241a), grime(0x1c120a, i + 2, 0.25, 2)], 1.4, [
      x,
      0,
      z,
    ]).rotation.z = r;
  });
  // árvore seca
  const t = 0x21160e,
    limb = (a, b, r1, r2) => cap(a, b, r1, r2, t);
  put(
    s,
    [
      limb([0, 0, 0], [4, 46, 0], 7, 4),
      limb([4, 46, 0], [-16, 78, 2], 4, 1.4),
      limb([4, 46, 0], [22, 70, -3], 3.4, 1),
      limb([-7, 64, 1], [-28, 68, 0], 2, 0.8),
      limb([14, 60, -2], [16, 88, 0], 2, 0.8),
      grime(0x0e0906, 2, 0.25, 3),
    ],
    1.6,
    [-52, 0, -78],
  );
  put(s, [ell([0, 0, 0], [13, 13, 2], 0xcfd4e4), paint(ell([5, 3, 2], [10, 11, 4], 0x8f96b0))], 1.6, [30, 105, -140]);
  s.children[s.children.length - 1].material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  stars(s, 55, -160);
  const moon = shadowLight(new THREE.DirectionalLight(0x7c96dc, 0.95));
  moon.position.set(60, 110, 40);
  Object.assign(moon.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90 });
  s.add(new THREE.AmbientLight(0x2c3252, 1), moon);
  const motes = Array.from({ length: 26 }, (_, i) =>
    box(s, 0.6, 0.6, 0.6, basic(0x8a90a0), [(hash(i, 51) - 0.5) * 80, 4 + hash(i, 52) * 40, (hash(i, 53) - 0.5) * 60]),
  );
  return {
    scene: s,
    tick(t) {
      motes.forEach((m, i) => {
        m.position.x += Math.sin(t * 0.6 + i) * 0.03;
        m.position.y += Math.cos(t * 0.4 + i * 2) * 0.02;
      });
    },
    candle,
  };
}

/* ---------- 2: o seco na porta de meia folha ---------- */
function door() {
  const s = newScene(0x030202, 220, 460);
  const v = createVendeiro(s);
  const counter = s.children[7];
  s.updateMatrixWorld(true);
  const cb = new THREE.Box3().setFromObject(counter);
  s.remove(counter); // no lugar do balcão, a folha de baixo da porta
  s.children.filter(c => c.isLight).forEach(l => s.remove(l));
  const top = cb.max.y,
    front = cb.max.z - 4;
  const half = [];
  for (let i = 0; i < 6; i++) half.push(slab([-22.5 + i * 9, (top - 60) / 2, 0], [8.6, top + 60, 4], i % 2 ? 0x3a2412 : 0x46301a));
  half.push(
    slab([0, top - 2, 1.5], [58, 5, 7], 0x5a3a1c),
    slab([0, top - 22, 2.4], [54, 6, 2], 0x2a1a0c),
    grime(0x1c1008, 6, 0.24, 3),
    grime(0x6a4a2a, 9, 0.05, 2),
  );
  put(s, half, 1.4, [0, 0, front]);
  box(s, 66, 190, 2, basic(0x14223e), [0, 40, -62]);
  stars(s, 20, -60);
  const wall = [];
  for (const side of [-1, 1]) wall.push(slab([side * 57, 35, 0], [60, 190, 5], 0x4a3322));
  wall.push(slab([0, 122, 0], [60, 24, 5], 0x42301f), grime(0x2a1c10, 5, 0.22, 5), grime(0x6a5036, 8, 0.07, 4));
  put(s, wall, 2.2, [0, 0, front - 6]);
  put(
    s,
    [
      slab([-30, 30, 0], [6, 170, 5], 0x2e1c0e),
      slab([30, 30, 0], [6, 170, 5], 0x2a1a0c),
      slab([0, 111, 0], [68, 7, 5], 0x34210f),
      grime(0x170d06, 2, 0.25, 3),
    ],
    1.5,
    [0, 0, front - 1],
  );
  // luar por trás (recorte) e a vela de dentro, por baixo do chapéu
  for (const [x, y, z, col, i, d] of [
    [26, 96, -40, 0x6f92e0, 2.4, 170],
    [-26, 70, -36, 0x4a6ac0, 1.2, 140],
    [30, 34, front + 34, 0xff8a30, 1.6, 200],
    [-34, 50, front + 30, 0x7a70a0, 0.6, 150],
    [6, top - 6, front + 24, 0xb06030, 0.9, 80],
  ]) {
    const l = new THREE.PointLight(col, i, d, 2);
    l.position.set(x, y, z);
    s.add(l);
  }
  s.add(new THREE.AmbientLight(0x201a28, 0.6));
  return {
    scene: s,
    tick(t) {
      v.pose('olha', Math.min(t, 5.9));
    },
  };
}

/* ---------- 3: Nina ---------- */
function nina() {
  const s = newScene(0x060406, 170, 400);
  ground(s, [0x22170e, 0x2a1d12, 0x1c130b]);
  put(s, [slab([0, 55, 0], [220, 130, 5], 0x3a2c24), grime(0x22150c, 5, 0.22, 5), grime(0x584030, 8, 0.07, 4)], 2.4, [0, 0, -36]);
  box(s, 24, 26, 1, basic(0x2a3e6a), [16, 68, -32.5]);
  put(
    s,
    [
      slab([0, 14, 0], [28, 3, 3], 0x24160b),
      slab([0, -14, 0], [28, 3, 3], 0x24160b),
      slab([-13, 0, 0], [3, 30, 3], 0x24160b),
      slab([13, 0, 0], [3, 30, 3], 0x24160b),
      slab([0, 0, 0], [2, 26, 2], 0x24160b),
    ],
    1.2,
    [16, 68, -31],
  );
  const wood = 0x4a2e18;
  put(
    s,
    [
      slab([2, 11, -6], [86, 6, 38], wood),
      slab([-42, 26, -6], [5, 48, 40], 0x3e2614),
      slab([45, 15, -6], [5, 26, 40], 0x3e2614),
      slab([2, 17, -6], [82, 7, 34], 0x8a7c5e),
      grime(0x4a3a22, 3, 0.16, 3),
    ],
    1.4,
  );
  put(s, [slab([0, 0, 0], [18, 6, 28], 0xb4aa92), slab([0, 3, 0], [14, 2, 24], 0xbcb29a), grime(0x8a7c60, 3, 0.1, 2)], 0.9, [-29, 23, -7]);
  // ela, encolhida de costas: só o volume na coberta e o cabelo no travesseiro
  const hair = 0x140b07,
    cover = 0x5a2c28;
  const blanket = put(
    s,
    [
      ell([-14, 25, -8], [10, 11, 11], cover),
      ell([-2, 24, -7], [17, 9, 12], cover),
      ell([10, 23, -6], [16, 10, 12], cover),
      ell([26, 20, -5], [16, 7, 9], cover),
      ell([39, 21, -6], [5, 6, 8], cover),
      slab([8, 20, -5], [70, 4, 37], 0x4e2622),
      slab([8, 13, 13], [70, 13, 3], 0x42201e),
      cap([-22, 31, -14], [-20, 28, 5], 2, 2, cover),
      paint(slab([6, 31, 2], [9, 8, 9], 0x6e4030)),
      grime(0x2a1210, 4, 0.18, 2.5),
    ],
    1.1,
  );
  const head = new THREE.Group();
  put(
    head,
    [
      ell([0, 0, 0], [6.4, 6, 6.6], hair),
      cap([0, -2, 3], [6, -4, 9], 2.6, 1.2, hair),
      cap([-2, -2, -2], [-9, -4, -5], 2.4, 1.2, hair),
      grime(0x2a1a10, 2, 0.25, 1.5),
    ],
    0.75,
  );
  head.position.set(-27, 30, -8);
  s.add(head);
  // mesinha na frente: água, remédios, colher e vela
  const table = new THREE.Group();
  table.position.set(-9, 0, 30);
  s.add(table);
  put(
    table,
    [
      slab([0, 16, 0], [34, 3, 20], 0x5c3c1e),
      slab([-14, 8, -7], [3, 16, 3], wood),
      slab([14, 8, -7], [3, 16, 3], wood),
      slab([-14, 8, 7], [3, 16, 3], wood),
      slab([14, 8, 7], [3, 16, 3], wood),
      grime(0x2a1a0c, 2, 0.2, 2),
    ],
    0.9,
  );
  // copo d'água (vidro) e a água dentro
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 2.6, 9, 8, 1, true),
    new THREE.MeshPhongMaterial({
      color: 0xbfd8e8,
      transparent: true,
      opacity: 0.28,
      shininess: 90,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  glass.position.set(-1, 22, 2);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.4, 5.4, 8),
    new THREE.MeshPhongMaterial({ color: 0x6aa0c8, emissive: 0x0e2434, transparent: true, opacity: 0.75, shininess: 120 }),
  );
  water.position.set(-1, 20.4, 2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3, 0.22, 4, 8), basic(0x8aa4b8));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-1, 26.5, 2);
  table.add(water, glass, rim);
  const bottle = mesh(voxelize(itens.remedio, 66), 48, mat);
  bottle.scale.setScalar(0.24);
  const fallen = bottle.clone();
  fallen.rotation.set(0, 0.4, Math.PI / 2);
  // cada vidro assentado no tampo, medido pelo próprio modelo
  for (const [model, x, z] of [
    [bottle, 8, -2],
    [fallen, 8, 6],
  ]) {
    model.position.set(x, 0, z);
    model.position.y = 17.5 - new THREE.Box3().setFromObject(model).min.y;
    table.add(model);
  }
  put(
    table,
    [
      cap([-3, 18, 7.5], [3, 18, 7], 0.5, 0.5, 0x8a8478),
      ell([4, 18, 7], [1.6, 0.6, 1.1], 0x9a948a),
      ell([1.5, 18.2, -5], [1.2, 0.7, 1.2], 0xd8d0c0),
      ell([4.5, 18.2, -3.5], [1.2, 0.7, 1.2], 0xd8d0c0),
    ],
    0.6,
  );
  put(table, [ell([0, 0.4, 0], [4, 0.9, 4], 0x6a4a3a), slab([0, 4, 0], [2.6, 7, 2.6], 0xd8ccaa)], 0.7, [-11, 17.5, -1]);
  const candle = flame(table, [-11, 26.5, -1], 1.2, 1.15, 130);
  const moon = new THREE.PointLight(0x6f92e0, 1.3, 170, 2);
  moon.position.set(12, 68, 0);
  const warm = new THREE.PointLight(0xd8704a, 0.8, 90, 2);
  warm.position.set(-6, 50, 18);
  s.add(moon, warm, new THREE.AmbientLight(0x343048, 0.85));
  return {
    scene: s,
    candle,
    tick(t) {
      const breath = Math.sin(t * 1.8) * 0.012;
      let c = 0;
      for (const at of [2.3, 2.75, 5.4]) if (t > at && t < at + 0.35) c = Math.sin(((t - at) / 0.35) * Math.PI);
      blanket.scale.y = 1 + breath + c * 0.09;
      head.position.y = 30 + c * 2;
    },
  };
}

/* ---------- 5: a boca do barranco ---------- */
function mine() {
  const s = newScene(0x040406, 120, 300);
  ground(s, [0x2a1c12, 0x23170f, 0x332316, 0x1f150e]);
  const list = [];
  for (let i = 0; i < 280; i++) {
    const u = hash(i, 1) * 2 - 1,
      x = u * 96,
      y = hash(i, 2) * (116 - Math.abs(u) * 46);
    if (Math.abs(x) < 31 && y < 64) continue;
    list.push(
      ell(
        [x, y, hash(i, 3) * 10 - 8 - y * 0.12],
        [8 + hash(i, 4) * 11, 6 + hash(i, 5) * 9, 7 + hash(i, 6) * 7],
        pick([0x3c2e26, 0x2f241e, 0x4d3c2e, 0x241b16, 0x352a28], i, 7),
      ),
    );
  }
  list.push(grime(0x17100c, 2, 0.2, 5), grime(0x2c3620, 11, 0.06, 4));
  put(s, list, 3, [0, 0, -22]);
  [
    [0, 1],
    [-30, 0.86],
    [-58, 0.74],
  ].forEach(([z, k], n) => {
    put(
      s,
      [
        slab([-27 * k, 29 * k, 0], [7, 60 * k, 7], 0x4a2c14),
        slab([27 * k, 29 * k, 0], [7, 60 * k, 7], 0x432812),
        slab([0, 62 * k, 0], [68 * k, 8, 9], 0x553419),
        grime(0x1c1008, 8 + n, 0.22, 3),
      ],
      1.7,
      [0, 0, z - 8],
    );
  });
  box(s, 90, 90, 2, basic(0), [0, 30, -100]);
  const rail = [];
  for (let z = -80; z <= 100; z += 11) rail.push(slab([0, 0, z], [25, 1.6, 4.5], pick([0x3a2412, 0x2e1c0e], z, 1)));
  rail.push(slab([-8, 1.6, 10], [1.8, 1.8, 180], 0x6a625a), slab([8, 1.6, 10], [1.8, 1.8, 180], 0x6a625a), grime(0x6a3214, 4, 0.14, 3));
  put(s, rail, 1.3);
  const light = new THREE.PointLight(0xff9a3c, 0, 300, 2);
  s.add(light);
  const moon = new THREE.DirectionalLight(0x6c86cc, 0.5);
  moon.position.set(70, 140, 70);
  s.add(new THREE.AmbientLight(0x2c2c46, 1), moon);
  return {
    scene: s,
    tick(t, cam) {
      const on = ease((t - 1.2) / 0.35) * (t < 1.9 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 22)) : 1);
      light.position.set(-4, cam.position.y + 4, cam.position.z - 62);
      light.intensity = 3.2 * on * (1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 17) * 0.05);
    },
  };
}

/* ---------- roteiro ---------- */
// `say` é o tempo mínimo da fala; com a voz gravada, a cena espera ela terminar
const SHOTS = [
  {
    build: grave,
    dur: 8,
    cam: [
      [10, 46, 118],
      [4, 34, 92],
    ],
    look: [
      [0, 22, -14],
      [0, 20, -16],
    ],
    lines: [
      { at: 0.8, id: 'mae', say: 3.4 },
      { at: 4.4, id: 'pai', say: 3 },
    ],
  },
  {
    build: door,
    dur: 6,
    cam: [
      [0, 56, 205],
      [0, 64, 150],
    ],
    look: [
      [0, 44, 0],
      [0, 58, 0],
    ],
    lines: [{ at: 1.8, id: 'divida', say: 3, seco: true }],
    sound: [
      [0.1, 'ranger-0', 0.9, 0.7],
      [1.2, 'passo-0', 0.9, 0.55],
    ],
  },
  {
    build: nina,
    dur: 7,
    cam: [
      [6, 72, 150],
      [-8, 52, 104],
    ],
    look: [
      [-6, 26, 0],
      [-10, 27, 8],
    ],
    lines: [
      { at: 0.8, id: 'nina', say: 2.2 },
      { at: 3.4, id: 'remedio', say: 2.6 },
    ],
    sound: [
      [2.3, 'tosse-1', 0.5, 1.45],
      [5.4, 'tosse-2', 0.4, 1.45],
    ],
  },
  {
    build: grave,
    dur: 9,
    cam: [
      [-16, 30, 74],
      [-6, 30, 58],
    ],
    look: [
      [0, 24, -18],
      [0, 27, -18],
    ],
    lines: [
      { at: 0.6, id: 'prometi', say: 3.4 },
      { at: 4.2, id: 'jeito', say: 2 },
      { at: 6.6, id: 'perdoa', say: 1.6 },
    ],
  },
  {
    build: mine,
    dur: 10,
    cam: [
      [0, 40, 168],
      [0, 32, 70],
    ],
    look: [
      [0, 34, 0],
      [0, 30, -50],
    ],
    walk: 3,
    lines: [{ at: 2.4, id: 'encontrar', say: 3 }],
    sound: [[1.2, 'fosforo', 0.9, 1]],
    title: 6.6,
  },
];

// `done()` é chamado no fim ou quando o jogador pula
export function createAbertura(root, { done }) {
  root.innerHTML = `<canvas></canvas><div class="sombra"></div><div class="veu"></div>
    <div class="fala"></div><div class="titulo">${TITLE}</div>
    <button class="pular">${OPENING.skip}</button>
    <div class="porta"><h2>${TITLE}</h2><button class="main">${OPENING.start}</button></div>`;
  const $ = selector => root.querySelector(selector);
  let canvas = $('canvas');
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 700);
  let renderer = null,
    sets = [],
    index = -1,
    start = 0,
    current = null,
    state = {};

  function go(i) {
    state.voice?.stop();
    index = i;
    const shot = SHOTS[i];
    current = sets[i] ||= shot.build();
    start = performance.now();
    // quando cada fala entra e quanto a cena dura (esticam conforme a voz)
    state = { sounds: new Set(), next: 0, free: 0, end: shot.dur, voice: null };
    $('.fala').textContent = '';
    $('.titulo').classList.remove('on');
  }

  function say(line, t) {
    const el = $('.fala');
    el.textContent = OPENING.lines[line.id];
    el.className = 'fala' + (line.seco ? ' seco' : '');
    void el.offsetWidth;
    el.classList.add('nova');
    state.voice = speak(`${line.seco ? 'seco' : 'fala'}-${line.id}`);
    const length = state.voice ? state.voice.duration : line.say;
    state.free = t + length + 0.35;
    state.end = Math.max(state.end, t + length + 1.2);
  }

  function frame(now) {
    if (!renderer) return;
    requestAnimationFrame(frame);
    if (!current) return;
    const shot = SHOTS[index],
      t = (now - start) / 1000,
      W = canvas.clientWidth,
      H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const k = ease((t - (shot.walk || 0)) / (shot.dur - (shot.walk || 0)));
    camera.position.fromArray(shot.cam[0]).lerp(new V(...shot.cam[1]), k);
    if (shot.walk && k > 0 && k < 1) camera.position.y += Math.sin(t * 5) * 0.5;
    camera.lookAt(new V(...shot.look[0]).lerp(new V(...shot.look[1]), k));
    // em tela comprida, abre o ângulo para a cena não perder os lados
    camera.fov = (2 * Math.atan(Math.tan((20 * Math.PI) / 180) * Math.max(1, 0.56 / camera.aspect)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    current.tick(t, camera);
    current.candle?.(t);
    const line = shot.lines[state.next];
    if (line && t >= Math.max(line.at, state.free)) {
      state.next++;
      say(line, t);
    }
    for (const [at, file, volume, rate] of shot.sound || [])
      if (t >= at && !state.sounds.has(at)) {
        state.sounds.add(at);
        play(file, { volume, rate });
      }
    if (shot.title && t > shot.title && t >= state.free) {
      $('.fala').textContent = '';
      $('.titulo').classList.add('on');
    }
    const last = index === SHOTS.length - 1;
    let dark = Math.max(1 - ease(t / 0.9), last ? 0 : ease((t - (state.end - 0.7)) / 0.7));
    if (last) dark = Math.max(dark, ease((t - (state.end - 4)) / 2.4) * 0.72);
    $('.veu').style.opacity = dark;
    renderer.render(current.scene, camera);
    if (t > state.end && state.next >= shot.lines.length) {
      if (last) finish();
      else go(index + 1);
    }
  }

  function finish() {
    if (!renderer) return;
    state.voice?.stop();
    // solta o aparelho: a abertura quase nunca é vista de novo
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
    current = null;
    sets = [];
    done();
  }

  $('.porta button').onclick = () => {
    initAudio();
    loadSounds([...ABERTURA, ...ABERTURA_VOZES]);
    $('.porta').hidden = true;
    // um canvas novo a cada vez: um contexto solto não volta
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    canvas.onclick = tap;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    go(0);
    requestAnimationFrame(frame);
  };
  // um toque passa para a próxima cena
  const tap = () => (index < SHOTS.length - 1 ? go(index + 1) : finish());
  $('.titulo').onclick = () => finish();
  $('.pular').onclick = () => {
    if (renderer) finish();
    else done();
  };

  return {
    show() {
      root.hidden = false;
      $('.porta').hidden = false;
      $('.fala').textContent = '';
      $('.titulo').classList.remove('on');
      $('.veu').style.opacity = 0;
      index = -1;
    },
    hide() {
      root.hidden = true;
    },
  };
}
