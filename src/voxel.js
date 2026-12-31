// Modelagem em voxel: formas simples viram blocos, e só as faces visíveis viram malha.
// Cada modelo tem 100 unidades de altura; `res` é quantos blocos cabem nela.

export const ell = (c, r, col) => ({
  col,
  min: [c[0] - r[0], c[1] - r[1], c[2] - r[2]],
  max: [c[0] + r[0], c[1] + r[1], c[2] + r[2]],
  f: (x, y, z) => {
    const a = (x - c[0]) / r[0],
      b = (y - c[1]) / r[1],
      d = (z - c[2]) / r[2];
    return a * a + b * b + d * d <= 1;
  },
});
export const cap = (a, b, ra, rb, col) => {
  const m = Math.max(ra, rb),
    d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return {
    col,
    min: [0, 1, 2].map(i => Math.min(a[i], b[i]) - m),
    max: [0, 1, 2].map(i => Math.max(a[i], b[i]) + m),
    f: (x, y, z) => {
      let t = ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = ra + (rb - ra) * t,
        u = x - a[0] - d[0] * t,
        v = y - a[1] - d[1] * t,
        w = z - a[2] - d[2] * t;
      return u * u + v * v + w * w <= r * r;
    },
  };
};
/* pintura: só muda a cor de blocos que já existem */
export const paint = p => ((p.paint = true), p);

export const hash = (a, b, c) => {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h >>> 16) & 255) / 255;
};

export function voxelize(list, res) {
  const s = 100 / res,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const p of list)
    if (!p.paint)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], p.min[k]);
        hi[k] = Math.max(hi[k], p.max[k]);
      }
  const i0 = lo.map(v => Math.floor(v / s) - 1),
    n = lo.map((v, k) => Math.ceil(hi[k] / s) + 2 - i0[k]);
  const [nx, ny, nz] = n,
    g = new Int32Array(nx * ny * nz);
  for (const p of list) {
    const a = [0, 1, 2].map(k => Math.max(0, Math.floor(p.min[k] / s) - i0[k])),
      b = [0, 1, 2].map(k => Math.min(n[k] - 1, Math.ceil(p.max[k] / s) - i0[k]));
    for (let k = a[2]; k <= b[2]; k++)
      for (let j = a[1]; j <= b[1]; j++)
        for (let i = a[0]; i <= b[0]; i++) {
          const id = i + nx * (j + ny * k);
          if (p.paint && !g[id]) continue;
          if (p.f((i + i0[0] + 0.5) * s, (j + i0[1] + 0.5) * s, (k + i0[2] + 0.5) * s)) g[id] = p.col + 1;
        }
  }
  return { g, n, i0, s };
}

const DIRS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const FACES = DIRS.map(d => {
  const a = d.findIndex(v => v),
    u = (a + 1) % 3,
    w = (a + 2) % 3;
  let q = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  if (d[a] < 0) q = q.slice().reverse();
  return q.map(([p, r]) => {
    const c = [0, 0, 0];
    c[a] = d[a] > 0 ? 1 : 0;
    c[u] = p;
    c[w] = r;
    return { c, u, w, su: p ? 1 : -1, sw: r ? 1 : -1, a };
  });
});

export function mesh(v, res, material) {
  const { g, n, i0, s } = v,
    [nx, ny, nz] = n,
    pos = [],
    nor = [],
    col = [],
    idx = [];
  let vc = 0;
  const at = (i, j, k) => (i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && g[i + nx * (j + ny * k)] ? 1 : 0);
  const c = new THREE.Color(),
    grain = res >= 256 ? 0.11 : res >= 128 ? 0.08 : res >= 64 ? 0.055 : 0;
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const val = g[i + nx * (j + ny * k)];
        if (!val) continue;
        for (let f = 0; f < 6; f++) {
          const d = DIRS[f];
          if (at(i + d[0], j + d[1], k + d[2])) continue;
          c.setHex(val - 1);
          const t = 1 + (hash(i + i0[0], j + i0[1], k + i0[2]) - 0.5) * grain * 2;
          const ao = [];
          for (const q of FACES[f]) {
            const b = [i + d[0], j + d[1], k + d[2]],
              p1 = b.slice(),
              p2 = b.slice(),
              p3 = b.slice();
            p1[q.u] += q.su;
            p2[q.w] += q.sw;
            p3[q.u] += q.su;
            p3[q.w] += q.sw;
            const s1 = at(...p1),
              s2 = at(...p2),
              o = s1 && s2 ? 0 : 3 - s1 - s2 - at(...p3);
            ao.push(o);
            const sh = t * (0.58 + 0.14 * o);
            pos.push((i + i0[0] + q.c[0]) * s, (j + i0[1] + q.c[1]) * s, (k + i0[2] + q.c[2]) * s);
            nor.push(...d);
            col.push(c.r * sh, c.g * sh, c.b * sh);
          }
          if (ao[0] + ao[2] > ao[1] + ao[3]) idx.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
          else idx.push(vc + 1, vc + 2, vc + 3, vc + 1, vc + 3, vc);
          vc += 4;
        }
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, material);
}
