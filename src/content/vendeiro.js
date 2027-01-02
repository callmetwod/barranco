// O vendeiro (o seco): peças, braços que se resolvem sozinhos e os gestos dele, atrás do balcão.
// Conteúdo do jogo: não é coberto pela licença MIT (veja LICENSE-CONTEUDO.md).
import { voxelize, mesh } from '../voxel.js';
import { secoParts, balcao } from './modelos.js';
import { cantosDaVenda } from './arredores.js';

const RES = 100 / 1.7,
  V = THREE.Vector3;
export const DUR = { parado: 8, olha: 6, fala: 4, cobra: 4.5 };

export function createVendeiro(scene) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const part = (list, pivot = [0, 0, 0], m = mat, res = RES) => {
    const g = new THREE.Group(),
      o = mesh(voxelize(list, res), 64, m);
    o.castShadow = o.receiveShadow = true;
    o.position.set(-pivot[0], -pivot[1], -pivot[2]);
    g.add(o);
    g.position.set(...pivot);
    g.userData.rest = new V(...pivot);
    return g;
  };
  const P = secoParts();
  const body = new THREE.Group();
  body.position.set(0, 10, -4);
  scene.add(body);
  const inBody = g => {
    g.position.sub(body.position);
    g.userData.rest = g.position.clone();
    body.add(g);
    return g;
  };
  inBody(part(P.torso));
  const head = inBody(part(P.head, [0, 60, 0]));
  const jaw = part(P.jaw, [0, 59, 2]);
  jaw.position.sub(new V(0, 60, 0));
  head.add(jaw);
  const jawRest = jaw.position.clone();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe8e0c0 });
  const eyes = [-3.6, 3.6].map(x => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), eyeMat);
    e.position.set(x, 10, 10.2);
    head.add(e);
    return e;
  });
  const arms = P.arms.map(a => {
    const up = part(a.up, a.sh),
      fore = part(a.fore, a.el),
      hand = part(a.hand, a.wr);
    scene.add(up, fore, hand);
    const fingers = a.fingers.map(f => {
      const g = part(f.list, f.root);
      g.position.sub(new V(...a.wr));
      hand.add(g);
      return g;
    });
    const sh = new V(...a.sh),
      el = new V(...a.el),
      wr = new V(...a.wr);
    return {
      s: a.s,
      up,
      fore,
      hand,
      fingers,
      sh,
      wr,
      L1: sh.distanceTo(el),
      L2: el.distanceTo(wr),
      d1: el.clone().sub(sh).normalize(),
      d2: wr.clone().sub(el).normalize(),
    };
  });
  const counter = part(balcao);
  scene.add(counter);
  cantosDaVenda(scene, mat);
  scene.add(new THREE.HemisphereLight(0x35405e, 0x0a0402, 0.25));
  const key = new THREE.SpotLight(0xffa552, 2.5, 420, 0.75, 0.6, 1);
  key.position.set(-75, 95, 95);
  key.target.position.set(0, 40, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.002;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x5f7fb8, 0.55);
  rim.position.set(1.4, 0.5, -1);
  scene.add(rim);
  const under = new THREE.PointLight(0xff5a1e, 0.45, 150);
  under.position.set(22, 14, 55);
  scene.add(under);
  const cam = new THREE.PerspectiveCamera(34, 1, 1, 600);
  cam.position.set(0, 72, 190);
  cam.lookAt(0, 40, 0);

  /* braço em duas partes: a mão vai para onde mandar, o cotovelo se resolve sozinho, e ela não afunda no balcão */
  function solve(a, target, lift) {
    body.updateMatrixWorld(true);
    const sh = body.localToWorld(a.sh.clone().sub(body.position));
    const to = target.clone().sub(sh);
    let d = to.length();
    const max = a.L1 + a.L2 - 0.5;
    if (d > max) {
      to.multiplyScalar(max / d);
      d = max;
      target = sh.clone().add(to);
    }
    const dir = to.normalize(),
      x = (a.L1 * a.L1 - a.L2 * a.L2 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, a.L1 * a.L1 - x * x));
    const pole = new V(a.s * 1, -0.2, -0.35);
    pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const el = sh.clone().addScaledVector(dir, x).addScaledVector(pole, h);
    a.up.position.copy(sh);
    a.up.quaternion.setFromUnitVectors(a.d1, el.clone().sub(sh).normalize());
    a.fore.position.copy(el);
    a.fore.quaternion.setFromUnitVectors(a.d2, target.clone().sub(el).normalize());
    a.hand.position.copy(target);
    a.hand.rotation.set(-lift, 0, 0);
  }
  const ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const key_ = (t, ks) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++)
      if (t <= ks[i][0]) {
        const [a, va] = ks[i - 1],
          [b, vb] = ks[i];
        return va + (vb - va) * ease((t - a) / (b - a));
      }
    return ks[ks.length - 1][1];
  };
  function pose(mode, t, extra, talk) {
    t %= DUR[mode];
    const br = Math.sin((t * Math.PI) / 2),
      br2 = Math.sin((t * Math.PI) / 2 - 0.7);
    let lean = 0,
      rise = br * 0.7,
      hx = 0.2 + br2 * 0.015,
      hy = Math.sin((t * Math.PI) / 4) * 0.06,
      hz = 0,
      jo = 0,
      eye = 1,
      glow = 0;
    const hands = arms.map(a => ({ p: a.wr.clone(), lift: 0, f: [0, 0, 0] }));
    if (mode === 'parado') {
      // tamborila com a mão direita dele, duas vezes
      for (const t0 of [2.2, 5.6])
        [0, 1, 2].forEach(i => {
          const u = t - t0 - i * 0.16;
          if (u > 0 && u < 0.3) hands[0].f[i] = Math.sin((u / 0.3) * Math.PI) * 0.55;
        });
      if (t > 4 && t < 4.14) eye = 0;
    }
    if (mode === 'olha') {
      hx = key_(t, [
        [0, 0.34],
        [1, 0.34],
        [2.6, -0.02],
        [4.6, -0.02],
        [6, 0.34],
      ]);
      hy = key_(t, [
        [0, 0.1],
        [2.6, 0],
        [6, 0.1],
      ]);
      hz = key_(t, [
        [0, 0],
        [3.4, 0],
        [3.52, 0.3],
        [4.6, 0.3],
        [5.6, 0],
      ]);
      glow = key_(t, [
        [0, 0],
        [2, 0],
        [2.6, 1],
        [4.6, 1],
        [5.4, 0],
      ]);
      jo = key_(t, [
        [0, 0],
        [3.5, 0],
        [3.8, 1.6],
        [4.6, 1.6],
        [5, 0],
      ]);
    }
    if (mode === 'fala') {
      const open = [
        [0, 0],
        [0.15, 3],
        [0.3, 0.6],
        [0.48, 3.4],
        [0.7, 1],
        [0.86, 2.4],
        [1.1, 0],
        [1.5, 0],
        [1.66, 3.6],
        [1.9, 1.2],
        [2.1, 2.8],
        [2.45, 0],
        [4, 0],
      ];
      jo = key_(t, open);
      hx = 0.08 + jo * 0.02;
      hy = key_(t, [
        [0, 0],
        [1.4, -0.1],
        [2.6, 0.06],
        [4, 0],
      ]);
      const g = key_(t, [
        [0, 0],
        [0.3, 0],
        [0.9, 1],
        [2.4, 1],
        [3.3, 0],
      ]);
      hands[1].p.add(new V(5 * g, 14 * g, 3 * g));
      hands[1].lift = 0.5 * g;
      hands[1].f = [-0.25 * g, -0.1 * g, -0.3 * g];
    }
    if (mode === 'cobra') {
      // puxa o ar, sobe a mão, bate no balcão, encara
      lean = key_(t, [
        [0, 0],
        [0.7, -0.07],
        [1.05, 0.2],
        [3.2, 0.2],
        [4.4, 0],
      ]);
      const up = key_(t, [
        [0, 0],
        [0.2, 0],
        [0.8, 1],
        [0.9, 1],
        [1.05, 0],
      ]);
      hands[0].p.add(new V(2 * up, 30 * up, 2 * up));
      hands[0].lift = 0.9 * up;
      const bump = t > 1.05 && t < 1.6 ? Math.sin((t - 1.05) * 38) * (1.6 - t) * 1.8 : 0;
      rise += bump * 0.5;
      hx =
        key_(t, [
          [0, 0.2],
          [0.7, 0.3],
          [1.15, -0.14],
          [3.2, -0.14],
          [4.4, 0.2],
        ]) +
        bump * 0.03;
      glow = key_(t, [
        [0, 0],
        [1, 0],
        [1.15, 1],
        [3.2, 1],
        [4, 0],
      ]);
      jo = key_(t, [
        [0, 0],
        [1, 0],
        [1.2, 4],
        [1.6, 4],
        [1.9, 1],
        [2.2, 3],
        [2.6, 0],
      ]);
      hands[1].f = [0, 1, 2].map(() => 0.14 * glow);
    }
    // pegando o saquinho: a mão pedida vai até lá, e ele se inclina e olha
    if (extra) {
      hands[extra.arm].p.lerp(extra.to, extra.k);
      hands[extra.arm].f = [extra.fingers, extra.fingers, extra.fingers].map(f => f * extra.k);
      lean += 0.16 * extra.k;
      hx += 0.16 * extra.k;
      hy += 0.14 * extra.k;
    }
    body.position.y = 10 + rise * 0.6;
    body.rotation.x = lean;
    head.position.copy(head.userData.rest);
    head.position.y += br2 * 0.4;
    head.rotation.set(hx, hy, hz);
    if (talk !== undefined) jo = talk;
    jaw.position.copy(jawRest);
    jaw.position.y -= jo * 0.7;
    jaw.position.z -= jo * 0.15;
    eyes.forEach(e => e.scale.set(1 + glow * 0.35, eye * (1 + glow * 0.35) || 0.01, 1));
    eyeMat.color.setHex(0x8a8474).lerp(new THREE.Color(0xfff6d0), glow);
    arms.forEach((a, i) => {
      solve(a, hands[i].p, hands[i].lift);
      a.fingers.forEach((f, k) => (f.rotation.x = -(hands[i].f[k] || 0)));
    });
    key.intensity = 2.45 + Math.sin(t * 23) * 0.05 + Math.sin(t * 7.3) * 0.09;
  }
  return { pose, mat, cam };
}
