import * as THREE from 'three';
import { parts } from './lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🌼🍓 18 種野花、17 種果實各自的樣子（作者 12/24「整體圖鑑幫我檢視」「可以」照順序做）
 *   每一株分兩塊：base 葉子、枝條（採完會留著）、ripe 花或果實（採走的）；每種只做一次大家共用
 *   大小照森林的採集點：半徑約 0.3、高約 0.3～0.45；正面朝 +z
 *   buildPlant(id) → { base, ripe, glow }（兩塊模型＋晚上發光的顏色）；不認得回傳 null
 */
const TAU = Math.PI * 2;
const C = (h) => new THREE.Color(h);
const mix = (a, b, k) => C(a).lerp(C(b), Math.max(0, Math.min(1, k)));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G = 0x5fa04f;
const G2 = 0x9ccc6a;
const DG = 0x3f7a42;
const hash = (a, b = 1) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s));

/** 葉子、花瓣的寬度（u 0 根部～1 尖端） */
const PROF = {
  oval: (u) => Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.75,
  lance: (u) => Math.sin(Math.PI * u ** 0.7) ** 0.9,
  round: (u) => (u < 0.55 ? 0.22 + 0.78 * Math.sin((u / 0.55) * 1.57) : Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2))),
  point: (u) => (u < 0.45 ? 0.35 + 0.65 * Math.sin((u / 0.45) * 1.57) : Math.cos(((u - 0.45) / 0.55) * 1.57) ** 0.8),
  strap: (u) => (u < 0.8 ? 0.75 + 0.25 * Math.sin(u * 2) : Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.2) ** 2))),
  tooth: (u) => Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)) ** 0.7 * (0.8 + 0.2 * Math.abs(Math.sin(u * 22))),
  lobe: (u) => Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) ** 0.6 * (0.62 + 0.38 * Math.abs(Math.sin(u * 10.5))),
  dent: (u) => Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)) ** 0.5 * (0.45 + 0.55 * Math.abs(Math.cos(u * 13))),
};
/** 一片葉子或花瓣：往 +z 長、正面朝上；cup 兩邊翹、bend 尖端往上（負的往下垂）、notch 尖端凹進去（愛心） */
function blade(T, M, { len, w, prof = 'oval', c1 = G, c2 = G2, mid, cup = 0.15, bend = 0, notch = 0, nl = 10, nw = 4 }) {
  const P = [];
  const K = [];
  const I = [];
  const f = PROF[prof];
  for (let i = 0; i <= nl; i++)
    for (let j = 0; j <= nw; j++) {
      const u = i / nl;
      const v = (j / nw) * 2 - 1;
      const ww = f(u) * w * 0.5;
      P.push(v * ww, bend * len * u * u + Math.abs(v) ** 1.5 * cup * w * f(u), len * (u - notch * u ** 4 * (1 - Math.abs(v)) + notch * 0.25 * u ** 4));
      let c = mix(c1, c2, u);
      if (mid && Math.abs(v) < 0.2) c = c.lerp(C(mid), 0.7);
      K.push(c.r, c.g, c.b);
    }
  for (let i = 0; i < nl; i++) for (let j = 0; j < nw; j++) { const a = i * (nw + 1) + j; I.push(a, a + nw + 1, a + 1, a + 1, a + nw + 1, a + nw + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  T.own(g.applyMatrix4(M));
}
/** 一圈花瓣：M 是花的位置（花面朝 +y） */
const ring = (T, M, n, o, { r0 = 0.012, lift = 0.25, a0 = 0, y = 0 } = {}) => { for (let i = 0; i < n; i++) blade(T, M.clone().multiply(mat(0, y, 0, 0, a0 + (i / n) * TAU)).multiply(mat(0, 0, r0, -lift)), typeof o === 'function' ? o(i) : o); };
const SPH = new THREE.SphereGeometry(1, 10, 7);
const LOW = new THREE.SphereGeometry(1, 6, 5);
const TINY = new THREE.SphereGeometry(1, 5, 4);
const BIG = new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, 1.7); // 雪堆、青苔
const ball = (T, M, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, g0 = SPH) => T.geo(g0.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(r * sx, r * sy, r * sz)))), c);
const geo = (T, M, g, c) => T.geo(g.applyMatrix4(M), c);
const stem = (T, pts, r = 0.0085, c = G, n = 7) => T.tube(pts, r, c, n);
/** 小臉：M 的 +z 是正面 */
const face = (T, M, k = 1) => {
  for (const s of [-1, 1]) {
    ball(T, M, 0.0085 * k, 0x2a1a14, s * 0.02 * k, 0, 0, 1, 1.1, 0.6);
    ball(T, M, 0.0032 * k, 0xffffff, s * 0.02 * k - 0.002 * k, 0.0038 * k, 0.005 * k, 1, 1, 1, LOW);
    ball(T, M, 0.0085 * k, 0xff9aa8, s * 0.034 * k, -0.012 * k, -0.002 * k, 1, 0.65, 0.5, LOW);
  }
  geo(T, M.clone().multiply(mat(0, -0.006 * k, 0.002 * k, 0, 0, Math.PI)), new THREE.TorusGeometry(0.0065 * k, 0.0019 * k, 4, 7, Math.PI), 0x2a1a14);
};
/** 花面朝 +y → 小臉貼在花心上（花往前傾，臉朝人） */
const faceOn = (T, M, y, k) => face(T, M.clone().multiply(mat(0, y, 0, -Math.PI / 2)), k);
/** 地上一圈葉子 */
const rosette = (b, n, o, { r = 0.02, lift = 0.35, a0 = 0.3, x = 0, z = 0 } = {}) => ring(b, mat(x, 0.012, z), n, (i) => ({ ...o, len: o.len * (0.82 + hash(i, 3) * 0.3) }), { r0: r, lift, a0 });
/** 花莖：從地上 [x,z] 長到 [x2,y,z2]，回傳花的位置（往前傾 tilt） */
function stalk(b, x, z, x2, y, z2, tilt = 0.95, yaw = 0, s = 1, r = 0.0085, c = G) {
  stem(b, [[x, 0, z], [(x + x2) / 2 + (x2 - x) * 0.1, y * 0.55, (z + z2) / 2 - 0.01], [x2, y, z2]], r, c);
  return mat(x2, y, z2, tilt, yaw, 0, s);
}
/** 樹枝＋葉子：果實掛在上面 */
const twig = (b, pts, r = 0.013, c = 0x7a5636) => b.tube(pts, r, c, 9);
const leafAt = (b, x, y, z, yaw, lift, o) => blade(b, mat(x, y, z, 0, yaw).multiply(mat(0, 0, 0, 0.55 * Math.cos(yaw) - lift)).multiply(mat(0, 0, 0, 0, 0, 0.75 * Math.sin(yaw))), o); // 葉面稍微轉向前面，看得到葉子的樣子
const flatLeaf = (b, x, y, z, yaw, lift, o) => blade(b, mat(x, y, z, 0, yaw).multiply(mat(0, 0, 0, -lift)), o);
/** 轉一圈的形狀（先把線條變滑順，才不會有稜角） */
const lathe = (pts, n = 18, m = 14) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, c]) => new THREE.Vector2(a, c))).getPoints(m).map((v) => v.setX(Math.max(0.0005, v.x))), n);

// ---------- 🌼 野花 ----------
const D = {
  dandelion(r, b) {
    rosette(b, 8, { len: 0.2, w: 0.075, prof: 'dent', c1: DG, c2: 0x7ab85a, mid: 0xc8e0a0 });
    for (const [x2, y, z2, s, t, ya] of [[-0.07, 0.25, 0.05, 1.15, 0.85, -0.25], [0.02, 0.16, 0.13, 0.85, 0.7, 0.2]]) {
      const M = stalk(b, x2 * 0.3, 0, x2, y, z2, t, ya, s, 0.0085, 0x9cc07a);
      for (const [n, l, li, y0] of [[20, 0.078, 0.12, 0], [16, 0.06, 0.45, 0.006], [12, 0.042, 0.85, 0.01]]) ring(r, M, n, { len: l, w: 0.017, prof: 'strap', c1: 0xffb41e, c2: 0xffe45a, nl: 3, nw: 2 }, { lift: li, y: y0, a0: n });
      ball(r, M, 0.024, 0xffc02a, 0, 0.014, 0, 1, 0.75, 1);
      if (s > 1) faceOn(r, M, 0.034, 0.85);
    }
    const M = stalk(b, 0.03, -0.02, 0.12, 0.33, -0.02, 0, 0, 1, 0.0075, 0x9cc07a); // 白絨球
    ball(r, M, 0.014, 0xb8a078, 0, 0.0, 0);
    for (let i = 0; i < 46; i++) { const y = 1 - ((i + 0.5) / 46) * 1.75; const q = Math.sqrt(Math.max(0, 1 - y * y)); const a = i * 2.4; const d = V(Math.cos(a) * q, y, Math.sin(a) * q); const R = 0.062; ball(r, M, 0.0125, 0xffffff, d.x * R, d.y * R, d.z * R, 1, 1, 1, LOW); }
    for (const [x, y, z] of [[0.22, 0.4, 0.02], [0.27, 0.33, 0.05]]) ball(r, mat(), 0.012, 0xffffff, x, y, z, 1, 0.6, 1, LOW), stem(r, [[x, y, z], [x - 0.008, y - 0.03, z]], 0.0022, 0xd8d0c0, 1);
  },
  violet(r, b) {
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.2; blade(b, mat(Math.sin(a) * 0.03, 0.02 + (i % 2) * 0.03, Math.cos(a) * 0.03 - 0.02, 0, a).multiply(mat(0, 0, 0.05, -0.35)), { len: 0.12, w: 0.125, prof: 'round', c1: DG, c2: 0x6fae5a, mid: 0x9ccc7a, notch: 0 }); }
    for (const [x, y, z, s, ya] of [[-0.05, 0.23, 0.07, 1.2, -0.2], [0.09, 0.19, 0.06, 1, 0.35], [0.01, 0.13, 0.15, 0.85, 0.05], [-0.13, 0.15, 0.03, 0.8, -0.5]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, 1.25, ya, s, 0.0065);
      const P = (a, l, w, c2 = 0x7a4ac8) => blade(r, M.clone().multiply(mat(0, 0, 0, 0, a)).multiply(mat(0, 0, 0.004, -0.2)), { len: l, w, prof: 'round', c1: 0xd8b8f8, c2, nl: 6 });
      P(Math.PI - 0.42, 0.06, 0.05, 0x8a5ad8); P(Math.PI + 0.42, 0.06, 0.05, 0x8a5ad8); P(1.25, 0.055, 0.048); P(-1.25, 0.055, 0.048); P(0, 0.066, 0.062, 0x6a3ab8);
      ball(r, M, 0.0105, 0xffd84a, 0, 0.012, 0);
      for (const a of [-0.25, 0, 0.25]) stem(r, [[0, 0.014, 0.012], [Math.sin(a) * 0.035, 0.022, 0.036]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.0016, 0x4a2080, 2);
    }
  },
  daisy(r, b) {
    rosette(b, 7, { len: 0.14, w: 0.06, prof: 'tooth', c1: DG, c2: 0x7ab85a });
    for (const [x, y, z, s, t, ya] of [[-0.04, 0.28, 0.04, 1.2, 0.95, -0.12], [0.14, 0.2, 0.05, 0.9, 0.9, 0.4], [-0.16, 0.17, 0.04, 0.78, 0.9, -0.5]]) {
      const M = stalk(b, x * 0.35, 0, x, y, z, t, ya, s);
      ring(r, M, 14, { len: 0.075, w: 0.027, prof: 'strap', c1: 0xf4f0ff, c2: 0xffffff, nl: 5, nw: 2 }, { lift: 0.12, r0: 0.02 });
      ring(r, M, 14, { len: 0.066, w: 0.025, prof: 'strap', c1: 0xece8f8, c2: 0xffffff, nl: 5, nw: 2 }, { lift: 0.3, r0: 0.018, a0: 0.22 });
      ball(r, M, 0.033, 0xffc42e, 0, 0.008, 0, 1, 0.62, 1);
      if (s > 0.85) faceOn(r, M, 0.029, 0.95);
    }
  },
  forget_me_not(r, b) {
    rosette(b, 7, { len: 0.15, w: 0.05, prof: 'lance', c1: DG, c2: G2, mid: 0xb8dc9a });
    const L = [[-0.12, 0.19, 0.05], [-0.06, 0.25, 0.03], [0.01, 0.28, 0.05], [0.08, 0.24, 0.05], [0.14, 0.18, 0.06], [-0.03, 0.18, 0.12], [0.06, 0.16, 0.13], [-0.1, 0.12, 0.12], [0.0, 0.21, 0.09]];
    L.forEach(([x, y, z], i) => {
      const M = stalk(b, x * 0.2, 0, x, y, z, 1.0, x * 3, 1, 0.0055);
      ring(r, M, 5, { len: 0.036, w: 0.036, prof: 'round', c1: 0xffffff, c2: i % 4 === 3 ? 0xf0b0d8 : 0x5aa8f0, nl: 6 }, { r0: 0.003, lift: 0.1 });
      geo(r, M.clone().multiply(mat(0, 0.007, 0, Math.PI / 2)), new THREE.TorusGeometry(0.0075, 0.0035, 5, 10), 0xffd23a);
    });
  },
  lily_valley(r, b) {
    for (const [a, l, li] of [[-0.75, 0.32, 1.05], [0.85, 0.34, 1.1], [2.9, 0.28, 1.0]]) blade(b, mat(0, 0.01, -0.02, 0, a).multiply(mat(0, 0, 0, -li)), { len: l, w: 0.13, prof: 'lance', c1: 0x3f8a4a, c2: 0x7cc06a, mid: 0xa8d890, cup: 0.28, bend: -0.12, nl: 12 });
    for (const [x, s, h] of [[0.03, 1, 0.38], [-0.07, -1, 0.27]]) {
      const P = [[0, 0, 0.02], [x * 0.7, h * 0.6, 0.05], [x + s * 0.05, h * 0.96, 0.08], [x + s * 0.17, h * 0.86, 0.11]];
      stem(b, P, 0.007, 0x7cb85a, 12);
      const cv = new THREE.CatmullRomCurve3(P.map((q) => V(...q)));
      for (let i = 0; i < 6; i++) {
        const q = cv.getPoint(0.5 + i * 0.1);
        const o = V(q.x + (i % 2 ? 0.022 : -0.012), q.y - 0.034, q.z + 0.018);
        stem(b, [q.toArray(), [o.x, q.y - 0.003, o.z], [o.x, o.y + 0.02, o.z]], 0.003, 0x9ccc7a, 3);
        bell(r, mat(o.x, o.y, o.z, 0.12, 0, 0, (1.15 - i * 0.09) * 0.95), 0xffffff, 0xf6f4ee, 0.022, 0.03, 6);
      }
    }
  },
  bluebell(r, b) {
    rosette(b, 7, { len: 0.22, w: 0.03, prof: 'strap', c1: DG, c2: G2, bend: -0.3 }, { lift: 0.9 });
    for (const [x, s, h, z] of [[0.05, 1, 0.4, 0.02], [-0.06, -1, 0.31, 0.05]]) {
      const P = [[0, 0, 0], [x * 0.6, h * 0.6, z], [x + s * 0.04, h * 0.97, z + 0.02], [x + s * 0.15, h * 0.84, z + 0.05]];
      stem(b, P, 0.0075, 0x6a8a5a, 12);
      const cv = new THREE.CatmullRomCurve3(P.map((q) => V(...q)));
      for (let i = 0; i < 5; i++) {
        const q = cv.getPoint(0.52 + i * 0.12);
        const o = V(q.x + (i % 2 ? 0.026 : -0.02), q.y - 0.05, q.z + 0.026);
        stem(b, [q.toArray(), [o.x, q.y - 0.002, o.z], [o.x, o.y + 0.034, o.z]], 0.0033, 0x5a6aa8, 3);
        bell(r, mat(o.x, o.y, o.z, 0.15, 0, 0, 1.2 - i * 0.08), 0x4a5ec8, 0xa0b0ff, 0.02, 0.045, 6, 0.55);
      }
    }
  },
  primrose(r, b) {
    rosette(b, 7, { len: 0.17, w: 0.05, prof: 'lance', c1: DG, c2: 0x8ac06a, mid: 0xf0c0b0 });
    for (const [x, y, z, s, t, ya] of [[-0.05, 0.31, 0.05, 1.25, 0.95, -0.15], [0.13, 0.22, 0.06, 0.95, 0.9, 0.4], [-0.15, 0.16, 0.07, 0.7, 0.9, -0.5]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, t, ya, s);
      ring(r, M, 4, { len: 0.082, w: 0.1, prof: 'round', c1: 0xffd83a, c2: 0xfffac0, notch: 0.22, cup: 0.1, nl: 8 }, { r0: 0.004, lift: 0.28 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; stem(r, [[0, 0.005, 0], [Math.sin(a) * 0.016, 0.026, Math.cos(a) * 0.016]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.002, 0xe8d060, 2); ball(r, M, 0.0055, 0xffb02a, Math.sin(a) * 0.017, 0.028, Math.cos(a) * 0.017, 1, 1, 1, LOW); }
    }
    const M = stalk(b, 0.02, -0.02, 0.05, 0.36, -0.04, 0.2, 0, 1); // 花苞
    ball(r, M, 0.018, 0xf6e88a, 0, 0.025, 0, 0.8, 1.8, 0.8);
    r.glow = 0xfff0a0;
  },
  clover4(r, b) {
    const one = (T, M, n, s, c1, c2) => ring(T, M, n, { len: 0.075 * s, w: 0.085 * s, prof: 'round', c1, c2, notch: 0.24, cup: 0.12, mid: 0, nl: 8 }, { r0: 0.003, lift: 0.18, a0: Math.PI / n });
    for (const [x, y, z, s, ya] of [[-0.17, 0.09, 0.06, 0.72, -0.4], [0.17, 0.1, 0.07, 0.75, 0.5], [0.09, 0.07, 0.17, 0.66, 0.2], [-0.09, 0.06, 0.17, 0.62, -0.2], [-0.12, 0.13, -0.08, 0.7, -0.7], [0.12, 0.14, -0.08, 0.7, 0.8]]) one(b, stalk(b, x * 0.4, z * 0.3, x, y, z, 0.6, ya, 1, 0.005), 3, s, 0x4f9a48, 0x86c86a);
    const M = stalk(b, 0, 0, 0, 0.26, 0.05, 0.95, 0, 1.55, 0.0085);
    one(r, M, 4, 1, 0x3fa84a, 0x9ae070);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i / 4) * TAU; blade(r, M.clone().multiply(mat(0, 0.0035, 0, 0, a)).multiply(mat(0, 0, 0.022, -0.2)), { len: 0.022, w: 0.05, prof: 'round', c1: 0xd8f8b8, c2: 0xc8f0a0, nl: 4, cup: 0.12 }); }
    faceOn(r, M, 0.014, 0.8);
  },
  pansy(r, b) {
    rosette(b, 8, { len: 0.12, w: 0.055, prof: 'tooth', c1: DG, c2: 0x7ab85a });
    for (const [x, y, z, s, ya, c, t] of [[-0.06, 0.24, 0.06, 1.25, -0.15, 0x7a48c0, 0xffd23a], [0.13, 0.18, 0.06, 1.05, 0.35, 0xffc23a, 0xfff0a0], [-0.02, 0.1, 0.17, 0.85, 0, 0xffffff, 0xf0e0ff]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, 1.15, ya, s);
      const P = (a, l, w, c1, c2, y0) => blade(r, M.clone().multiply(mat(0, y0, 0, 0, a)).multiply(mat(0, 0, 0.002, -0.06)), { len: l, w, prof: 'round', c1, c2, cup: 0.06, nl: 7 });
      P(Math.PI - 0.38, 0.075, 0.08, mix(c, 0x30105a, 0.25), c, 0); P(Math.PI + 0.38, 0.075, 0.08, mix(c, 0x30105a, 0.25), c, 0.002);
      P(1.2, 0.068, 0.076, 0x3a1450, t, 0.006); P(-1.2, 0.068, 0.076, 0x3a1450, t, 0.008); P(0, 0.074, 0.098, 0x3a1450, t, 0.011);
      ball(r, M, 0.011, 0xffd23a, 0, 0.017, 0, 1, 0.8, 1);
      faceOn(r, M.clone().multiply(mat(0, 0, 0.034)), 0.019, 0.72);
    }
  },
  oxalis(r, b) {
    for (const [x, y, z, s, ya] of [[-0.15, 0.1, 0.05, 0.9, -0.4], [0.15, 0.1, 0.06, 0.95, 0.5], [0.05, 0.08, 0.15, 0.85, 0.2], [-0.07, 0.07, 0.16, 0.8, -0.2], [-0.08, 0.13, -0.08, 0.9, -0.7], [0.09, 0.13, -0.08, 0.9, 0.8]]) ring(b, stalk(b, x * 0.4, z * 0.3, x, y, z, 0.35, ya, s, 0.0045), 3, { len: 0.062, w: 0.075, prof: 'round', c1: 0x4f9a48, c2: 0x8ccc6e, notch: 0.24, cup: 0.18, nl: 7 }, { r0: 0.002, lift: 0.05 });
    for (const [x, y, z, s, ya] of [[-0.05, 0.25, 0.05, 1.1, -0.2], [0.08, 0.22, 0.06, 1, 0.3], [0.0, 0.17, 0.13, 0.85, 0], [-0.13, 0.18, 0.06, 0.8, -0.5]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, 1, ya, s, 0.005);
      ring(r, M, 5, { len: 0.06, w: 0.045, prof: 'round', c1: 0xfff2d8, c2: 0xff8ac0, mid: 0xf06aa8, nl: 8 }, { r0: 0.003, lift: 0.45 });
      ball(r, M, 0.009, 0xfff2a0, 0, 0.012, 0);
    }
  },
  lavender(r, b) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; blade(b, mat(Math.sin(a) * 0.03, 0.01, Math.cos(a) * 0.03, 0, a).multiply(mat(0, 0, 0, -1.0 - (i % 3) * 0.12)), { len: 0.15, w: 0.017, prof: 'strap', c1: 0x7a9a7a, c2: 0xa8c0a0, nl: 4, nw: 2, bend: -0.2 }); }
    [[0, 0.24, 0.02], [-0.08, 0.2, 0.03], [0.08, 0.21, 0.02], [-0.14, 0.15, 0.05], [0.14, 0.15, 0.06], [0.04, 0.16, 0.1], [-0.05, 0.15, 0.1]].forEach(([x, y, z], k) => {
      const d = V(x * 0.55, 1, z * 0.4).normalize();
      stem(b, [[x * 0.25, 0, z * 0.2], [x * 0.7, y * 0.6, z * 0.7], [x, y, z]], 0.0052, 0x8aa87a);
      for (let i = 0; i < 6; i++) { const q = V(x, y, z).addScaledVector(d, i * 0.024 + (i ? 0.004 : -0.012)); const R = 0.0165 * (1 - Math.max(0, i - 2) * 0.17); for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + i * 0.6 + k; ball(r, mat(q.x + Math.sin(a) * R, q.y, q.z + Math.cos(a) * R), 0.0115, mix(0x7a5ac8, 0xc8a8f8, hash(i * 5 + j, k)).getHex(), 0, 0, 0, 1, 1.25, 1, TINY); } }
    });
  },
  bellflower(r, b) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4; leafAt(b, Math.sin(a) * 0.02, 0.03 + i * 0.02, Math.cos(a) * 0.02 - 0.01, a, 0.45, { len: 0.11, w: 0.045, prof: 'tooth', c1: DG, c2: 0x8ac07a }); }
    for (const [x, y, z, s, ya] of [[-0.05, 0.31, 0.05, 1.3, -0.2], [0.12, 0.22, 0.07, 1.0, 0.35]]) {
      const M = stalk(b, 0, 0, x, y, z, 1.0, ya, s);
      ring(r, M, 5, { len: 0.085, w: 0.075, prof: 'point', c1: 0x9aa4f8, c2: 0x5a5cd0, mid: 0x3a3aa8, cup: 0.1, nl: 9 }, { r0: 0.002, lift: 0.35 });
      ring(r, M, 5, { len: 0.03, w: 0.013, prof: 'lance', c1: 0xffffff, c2: 0xf0f0ff, nl: 4, nw: 2 }, { r0: 0.002, lift: 0.7, y: 0.006 });
    }
    const M = stalk(b, 0, 0, 0.07, 0.36, -0.02, 0.25, 0); // 🎈 小氣球花苞
    const g = new THREE.SphereGeometry(0.038, 15, 9);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)); const k = 1 + 0.1 * Math.cos(a * 5); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); if (q.getY(i) > 0.03) q.setY(i, 0.05); }
    g.computeVertexNormals();
    geo(r, M.clone().multiply(mat(0, 0.03, 0)), g, 0x8a90e8);
    face(r, M.clone().multiply(mat(0, 0.028, 0.041, 0)), 0.75);
  },
  snowdrop(r, b) {
    rosette(b, 6, { len: 0.2, w: 0.032, prof: 'strap', c1: 0x4a8a5a, c2: 0x8ab88a, bend: -0.15 }, { lift: 1.05 });
    ball(b, mat(), 0.16, 0xf6faff, 0, -0.02, 0.02, 1.15, 0.28, 0.9, BIG); // 雪
    for (const [x, s, h, z, k] of [[0.02, 1, 0.33, 0.04, 1.35], [-0.06, -1, 0.25, 0.07, 1.1], [0.08, 1, 0.19, 0.1, 0.9]]) {
      const e = [x + s * 0.075, h * 0.9, z + 0.03];
      stem(b, [[x * 0.4, 0, 0], [x * 0.8, h * 0.6, z * 0.7], [x + s * 0.025, h, z], e], 0.0068, 0x6aa06a, 10);
      const M = mat(e[0], e[1] - 0.008, e[2], 0, 0, 0, k);
      ball(r, M, 0.0105, 0x7ab86a, 0, 0, 0, 1, 1.3, 1);
      for (let i = 0; i < 3; i++) blade(r, M.clone().multiply(mat(0, -0.008, 0, 0, (i / 3) * TAU + 0.35)).multiply(mat(0, 0, 0.004, 1.12)), { len: 0.075, w: 0.045, prof: 'oval', c1: 0xffffff, c2: 0xffffff, cup: -0.25, nl: 8 });
      for (let i = 0; i < 3; i++) blade(r, M.clone().multiply(mat(0, -0.008, 0, 0, (i / 3) * TAU + 1.4)).multiply(mat(0, 0, 0.002, 1.35)), { len: 0.045, w: 0.034, prof: 'round', c1: 0xf0fff0, c2: 0x6ac06a, cup: -0.2, nl: 5 });
    }
  },
  poinsettia(r, b) {
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; flatLeaf(b, 0, 0.1, 0, a, 0.05 + (i % 2) * 0.12, { len: 0.21, w: 0.105, prof: 'point', c1: 0x2f6a3a, c2: 0x5a9a54, mid: 0x9ac88a, bend: -0.12 }); }
    stem(b, [[0, 0, 0], [0, 0.1, 0], [0, 0.17, 0.02]], 0.014, 0x5a8a4a);
    const M = mat(0, 0.2, 0.03, 0.72, 0, 0, 1.2);
    ring(r, M, 7, { len: 0.155, w: 0.082, prof: 'point', c1: 0xa81424, c2: 0xe8303a, mid: 0xff7a70, cup: 0.1, bend: -0.06 }, { lift: 0.06 });
    ring(r, M, 6, { len: 0.115, w: 0.066, prof: 'point', c1: 0xc01c2c, c2: 0xf8484a, mid: 0xff8a80 }, { lift: 0.32, a0: 0.4, y: 0.006 });
    ring(r, M, 5, { len: 0.066, w: 0.042, prof: 'point', c1: 0xd82a34, c2: 0xff6a60 }, { lift: 0.65, a0: 0.1, y: 0.01 });
    for (let i = 0; i < 7; i++) { const a = i * 2.4; const q = 0.007 * Math.sqrt(i) * 1.5; ball(r, M, 0.0098, i % 2 ? 0xffd83a : 0xa8d84a, Math.sin(a) * q, 0.028, Math.cos(a) * q, 1, 1.2, 1, LOW); }
  },
  mini_sunflower(r, b) {
    for (const [x, y, z, s, ya, x0] of [[-0.05, 0.36, 0.04, 1.35, -0.12, 0], [0.13, 0.22, 0.07, 0.92, 0.4, 0.06]]) {
      const M = stalk(b, x0, 0, x, y, z, 1.12, ya, s, 0.0125, 0x6a9a48);
      for (const [k, a] of [[0.3, 1.5], [0.42, -1.3], [0.58, 2.4]]) leafAt(b, x0 + (x - x0) * k, y * k, z * k - 0.01, a, 0.25, { len: 0.125 * s, w: 0.095 * s, prof: 'tooth', c1: DG, c2: 0x8ac05a, mid: 0xb8d88a, bend: -0.15 });
      ring(r, M, 16, { len: 0.082, w: 0.036, prof: 'point', c1: 0xff9a1e, c2: 0xffe04a, nl: 5, nw: 2 }, { r0: 0.038, lift: 0.1 });
      ring(r, M, 16, { len: 0.066, w: 0.034, prof: 'point', c1: 0xffa82a, c2: 0xffd83a, nl: 5, nw: 2 }, { r0: 0.036, lift: 0.35, a0: 0.2 });
      ball(r, M, 0.05, 0x7a4a24, 0, 0.004, 0, 1, 0.42, 1);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ball(r, M, 0.0072, 0x5a3014, Math.sin(a) * 0.041, 0.016, Math.cos(a) * 0.041, 1, 1, 1, LOW); }
      faceOn(r, M, 0.0255, 1.15);
    }
  },
  wild_lily(r, b) {
    for (let i = 0; i < 12; i++) { const a = i * 2.4; leafAt(b, 0, 0.03 + i * 0.019, 0, a, 0.35, { len: 0.14 - i * 0.004, w: 0.024, prof: 'lance', c1: DG, c2: 0x8ac07a, bend: -0.2, nl: 6, nw: 2 }); }
    for (const [x, y, z, s, ya] of [[-0.06, 0.34, 0.06, 1.25, -0.35], [0.1, 0.27, 0.07, 1.05, 0.5]]) {
      const M = stalk(b, 0, 0, x, y, z, 1.15, ya, s, 0.0095);
      const T = M.clone().multiply(mat(0, -0.02, 0));
      const g = lathe([[0.01, -0.02], [0.016, 0.01], [0.022, 0.04], [0.034, 0.068]], 12);
      geo(r, T, g, 0xf4f8e8);
      for (let i = 0; i < 6; i++) blade(r, T.clone().multiply(mat(0, 0.062, 0, 0, (i / 6) * TAU)).multiply(mat(0, 0, 0.026, -0.75)), { len: 0.088, w: i % 2 ? 0.05 : 0.04, prof: 'point', c1: 0xf8fbe8, c2: 0xffffff, mid: 0xf8c8d8, bend: -0.5, nl: 9 });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const e = [Math.sin(a) * 0.018, 0.112, Math.cos(a) * 0.018]; stem(r, [[0, 0.03, 0], e].map((q) => V(...q).applyMatrix4(T).toArray()), 0.0022, 0xd8e8a8, 2); ball(r, T, 0.0072, 0xe07a1e, ...e, 1.5, 0.8, 0.9, LOW); }
    }
    const M = stalk(b, 0, 0, 0.0, 0.4, -0.02, 0.35, 0, 1, 0.0075);
    ball(r, M, 0.017, 0xeaf4d8, 0, 0.035, 0, 0.85, 2.4, 0.85);
  },
  galaxy_flower(r, b) {
    rosette(b, 7, { len: 0.17, w: 0.055, prof: 'lance', c1: 0x2a4a6a, c2: 0x5a8ab0, mid: 0x9ac8f0 });
    for (const [x, y, z, s, ya] of [[-0.05, 0.31, 0.05, 1.35, -0.12], [0.14, 0.2, 0.07, 0.9, 0.4], [-0.16, 0.16, 0.06, 0.7, -0.5]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, 1, ya, s, 0.0085, 0x5a6aa8);
      ring(r, M, 6, { len: 0.1, w: 0.062, prof: 'point', c1: 0xf0a0f0, c2: 0x3a2a9a, mid: 0x8a7af8, nl: 9 }, { r0: 0.004, lift: 0.22 });
      ring(r, M, 6, { len: 0.066, w: 0.04, prof: 'point', c1: 0xffd8f8, c2: 0x6a6af0, nl: 7 }, { r0: 0.004, lift: 0.55, a0: 0.52, y: 0.005 });
      for (let i = 0; i < 18; i++) { const a = (Math.floor(hash(i, 2) * 6) / 6) * TAU + (hash(i, 5) - 0.5) * 0.35; const q = 0.035 + hash(i, 7) * 0.055; ball(r, M, 0.0034 + hash(i, 4) * 0.0028, i % 3 ? 0xffffff : 0xfff0a0, Math.sin(a) * q, 0.006 + q * 0.235 + 0.006, Math.cos(a) * q, 1, 1, 1, LOW); }
      ball(r, M, 0.015, 0xfff2b0, 0, 0.018, 0);
    }
    r.glow = 0xb8a0ff;
  },
  frost_flower(r, b) {
    ball(b, mat(), 0.17, 0xf2f9ff, 0, -0.02, 0.02, 1.15, 0.25, 0.9, BIG);
    rosette(b, 7, { len: 0.16, w: 0.03, prof: 'lance', c1: 0x6a9ab0, c2: 0xc8ecf8 }, { lift: 0.7 });
    for (const [x, y, z, s, ya] of [[-0.03, 0.29, 0.05, 1.35, -0.1], [0.15, 0.19, 0.06, 0.85, 0.4], [-0.16, 0.16, 0.07, 0.75, -0.5]]) {
      const M = stalk(b, x * 0.3, 0, x, y, z, 1.05, ya, s, 0.0072, 0x9ac8d8);
      ring(r, M, 6, { len: 0.055, w: 0.045, prof: 'point', c1: 0xffffff, c2: 0x9adcff, nl: 6 }, { r0: 0.003, lift: 0.3, a0: 0.52 });
      for (let i = 0; i < 6; i++) { const F = M.clone().multiply(mat(0, 0.004, 0, 0, (i / 6) * TAU)); const T = (p1, p2, q) => stem(r, [p1, p2].map((v) => V(...v).applyMatrix4(F).toArray()), q, 0xd8f4ff, 1); T([0, 0, 0.01], [0, 0.012, 0.098], 0.0048); for (const [d, l] of [[0.045, 0.026], [0.068, 0.02]]) for (const e of [-1, 1]) T([0, 0.006, d], [e * l, 0.01, d + l], 0.0036); ball(r, F, 0.0075, 0xffffff, 0, 0.013, 0.1, 1, 1, 1, LOW); }
      ball(r, M, 0.015, 0xffffff, 0, 0.016, 0);
    }
    r.glow = 0xbfe8ff;
  },
  // ---------- 🍓 果實 ----------
  strawberry(r, b) {
    for (const [x, y, z, s, ya] of [[0, 0.2, -0.05, 1.1, 0], [-0.15, 0.15, -0.01, 1, -0.7], [0.15, 0.16, -0.01, 1, 0.7], [-0.06, 0.11, 0.12, 0.8, -0.3], [0.17, 0.08, 0.1, 0.75, 0.6]]) ring(b, stalk(b, x * 0.3, z * 0.3, x, y, z, 0.5, ya, s, 0.0065), 3, { len: 0.105, w: 0.09, prof: 'tooth', c1: DG, c2: 0x86c462, mid: 0xb0d890, cup: 0.18, nl: 12 }, { r0: 0.002, lift: 0.12 });
    for (const [x, y, z, s, f] of [[-0.02, 0.09, 0.2, 1.3, 1], [-0.16, 0.075, 0.14, 1.0, 0], [0.11, 0.065, 0.19, 0.95, 0]]) {
      stem(b, [[x * 0.3, 0.04, 0.04], [x * 0.8, y + 0.1, z * 0.75], [x, y + 0.05 * s, z]], 0.0052, 0x8ab86a);
      berryStraw(r, mat(x, y, z, 0.12, x * 0.8, 0, s), f);
    }
    const M = stalk(b, 0.03, 0.02, 0.06, 0.24, 0.05, 0.95, 0.2, 1);
    ring(r, M, 5, { len: 0.036, w: 0.036, prof: 'round', c1: 0xffffff, c2: 0xffffff, nl: 5 }, { r0: 0.006, lift: 0.15 });
    ball(r, M, 0.013, 0xffc83a, 0, 0.005, 0, 1, 0.7, 1);
  },
  blueberry(r, b) {
    shrub(b, { c1: 0x3f7a4a, c2: 0x7ab86a, w: 0.045, len: 0.085 });
    clump(r, b, [[-0.09, 0.2, 0.13], [0.09, 0.24, 0.11], [0.02, 0.13, 0.18]], 7, 0.031, (M, s, i) => {
      ball(r, M, 0.0305, mix(0x3a4a9a, 0x7a8ad8, hash(i, 3)).getHex());
      ring(r, M.clone().multiply(mat(0, 0.0, 0.027, 1.3)), 5, { len: 0.0145, w: 0.011, prof: 'point', c1: 0x1e2458, c2: 0x5a68b8, nl: 2, nw: 2 }, { r0: 0.005, lift: 0.7 });
    });
  },
  raspberry(r, b) {
    canes(b, 0x7ab85a, 0x9a6a4a);
    for (const [x, y, z, s, f] of [[-0.02, 0.17, 0.16, 1.35, 1], [-0.16, 0.2, 0.1, 1.0, 0], [0.14, 0.21, 0.11, 1.1, 0], [0.09, 0.1, 0.18, 0.95, 0]]) drupe(r, b, x, y, z, s, [0xc82a50, 0xf0567a], 0.034, 0.045, f);
  },
  blackberry(r, b) {
    canes(b, 0x4f8a4a, 0x6a4a3a, true);
    for (const [x, y, z, s, f, c] of [[-0.02, 0.17, 0.16, 1.4, 1, [0x2a1a3a, 0x5a3a78]], [-0.16, 0.2, 0.1, 1.1, 0, [0x2a1a3a, 0x5a3a78]], [0.14, 0.21, 0.11, 1.0, 0, [0xa82440, 0xe0506a]], [0.09, 0.09, 0.18, 1.05, 0, [0x2a1a3a, 0x5a3a78]]]) drupe(r, b, x, y, z, s, c, 0.034, 0.05, f);
  },
  mulberry(r, b) {
    twig(b, [[-0.06, 0, -0.03], [-0.05, 0.2, -0.02], [0.02, 0.36, 0], [0.17, 0.4, 0.04]]);
    twig(b, [[-0.045, 0.22, -0.02], [-0.13, 0.32, 0.02], [-0.2, 0.33, 0.05]], 0.009);
    for (const [x, y, z, a, k] of [[-0.18, 0.34, 0.03, -1.2, 1], [-0.06, 0.34, -0.02, -0.4, 1.1], [0.05, 0.4, 0, 0.3, 1], [0.17, 0.41, 0.03, 1.1, 1.05]]) leafAt(b, x, y, z, a, 0.1, { len: 0.15 * k, w: 0.115 * k, prof: 'tooth', c1: 0x4a8f48, c2: 0x8aca68, mid: 0xb8dc98, bend: -0.25 });
    for (const [x, y, z, s, f, c] of [[0.0, 0.26, 0.08, 1.3, 1, [0x2e1a34, 0x6a3a6a]], [0.12, 0.3, 0.08, 1.05, 0, [0x2e1a34, 0x6a3a6a]], [-0.15, 0.22, 0.08, 1.1, 0, [0x8a2444, 0xd8506a]], [0.19, 0.28, 0.05, 0.85, 0, [0x8a2444, 0xd8506a]]]) drupe(r, b, x, y, z, s, c, 0.026, 0.062, f, true);
  },
  acorn(r, b) {
    litter(b, 'lobe', [0xc88a3a, 0xe0b050], 0.19, 0.115);
    for (const [x, z, s, rz, f] of [[-0.05, 0.09, 1.35, 0.12, 1], [0.12, 0.07, 1.05, -0.35, 0], [0.02, 0.2, 0.8, -1.3, 0]]) {
      const M = mat(x, 0.062 * s * (Math.abs(rz) > 1 ? 0.65 : 1), z, 0, 0, rz, s);
      geo(r, M, lathe([[0.001, -0.062], [0.006, -0.056], [0.026, -0.044], [0.042, -0.012], [0.043, 0.02], [0.03, 0.04], [0.001, 0.045]], 16), 0xb87a3e);
      const cap = new THREE.SphereGeometry(0.05, 16, 7, 0, TAU, 0, 1.5).scale(1, 0.72, 1).translate(0, 0.02, 0);
      geo(r, M, cap, 0x7a5030);
      for (let i = 0; i < 26; i++) { const e = 0.12 + (i % 3) * 0.42; const a = i * 2.4; ball(r, M, 0.0108, i % 2 ? 0x8f6240 : 0x6a4426, Math.sin(a) * Math.cos(e) * 0.05, 0.02 + Math.sin(e) * 0.036, Math.cos(a) * Math.cos(e) * 0.05, 1, 0.8, 1, LOW); }
      stem(r, [[0, 0.052, 0], [0.004, 0.066, 0], [0.014, 0.078, 0]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.0055, 0x5a3a20, 3);
      ball(r, M, 0.0085, 0xe8b878, -0.02, 0.0, 0.034, 0.7, 1.8, 0.5, LOW);
      if (f) face(r, M.clone().multiply(mat(0, -0.014, 0.042)), 0.95);
    }
  },
  hazelnut(r, b) {
    litter(b, 'tooth', [0x5a9a4a, 0x9acc6a], 0.17, 0.13);
    for (const [x, y, z, s, ya, f] of [[-0.06, 0.075, 0.11, 1.25, -0.1, 1], [0.09, 0.07, 0.09, 1.1, 0.3, 0], [0.03, 0.06, 0.2, 0.85, 0.2, 0]]) {
      const M = mat(x, y, z, 0.3, ya, 0, s);
      ball(r, M, 0.046, 0xb87840, 0, 0, 0, 1, 1.05, 1);
      ball(r, M, 0.03, 0xe8c898, 0, 0.032, 0, 1, 0.55, 1);
      ring(r, M, 9, { len: 0.082, w: 0.04, prof: 'dent', c1: 0x6fa84a, c2: 0xc0e088, cup: 0.1, nl: 9 }, { r0: 0.024, lift: 1.12, y: -0.044 });
      ring(r, M, 7, { len: 0.07, w: 0.036, prof: 'dent', c1: 0x5f9a42, c2: 0xa8d070, nl: 8 }, { r0: 0.032, lift: 0.72, y: -0.044, a0: 0.3 });
      if (f) face(r, M.clone().multiply(mat(0, 0.016, 0.05, -0.1)), 0.9);
    }
  },
  chestnut(r, b) {
    litter(b, 'tooth', [0xb8783a, 0xe0a850], 0.2, 0.08);
    const M = mat(-0.03, 0.075, 0.05, 0.55, 0, 0, 1.25);
    // 裂開的刺殼
    const shell = new THREE.SphereGeometry(0.088, 18, 9, 0, TAU, 1.12, Math.PI - 1.12);
    geo(r, M, shell, 0x9ab04a);
    geo(r, M, new THREE.SphereGeometry(0.08, 18, 9, 0, TAU, 1.1, Math.PI - 1.1), 0xf4e4b8);
    for (let i = 0; i < 120; i++) { const y = 0.46 - (i / 120) * 1.4; const q = Math.sqrt(Math.max(0, 1 - y * y)); const a = i * 2.39996; const d = V(Math.cos(a) * q, y, Math.sin(a) * q); const g = new THREE.ConeGeometry(0.0048, 0.036, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(d.x * 0.1, d.y * 0.1, d.z * 0.1); geo(r, M, g, i % 3 ? 0xb8cc5a : 0x8aa03e); }
    const nut = (T, x, y, z, k, rz) => { const Q = T.clone().multiply(mat(x, y, z, 0, 0, rz, k)); geo(r, Q, lathe([[0.001, -0.034], [0.03, -0.03], [0.041, -0.01], [0.036, 0.018], [0.014, 0.036], [0.001, 0.044]], 14).scale(1, 1, 0.78), 0x7a3f1c); ball(r, Q, 0.029, 0xd8b088, 0, -0.03, 0, 1, 0.35, 0.8); ball(r, Q, 0.009, 0xc88a58, -0.014, 0.012, 0.024, 0.7, 1.6, 0.5, LOW); return Q; };
    nut(M, -0.036, 0.03, 0, 1, 0.18); nut(M, 0.036, 0.03, 0.004, 1, -0.18);
    const Q = nut(mat(0.17, 0.045, 0.12, 0, 0, 0), 0, 0, 0, 1.3, -0.12);
    face(r, Q.clone().multiply(mat(0, -0.004, 0.034)), 0.95);
  },
  wild_cherry(r, b) {
    twig(b, [[-0.1, 0, -0.04], [-0.1, 0.2, -0.03], [-0.04, 0.35, 0], [0.12, 0.41, 0.03]]);
    for (const [x, y, z, a, k] of [[-0.12, 0.2, -0.02, -1.4, 1], [-0.07, 0.32, 0, -0.9, 1.1], [0.02, 0.38, 0.01, -0.1, 0.9], [0.11, 0.41, 0.03, 1.2, 1.15], [0.04, 0.4, 0, 2.6, 1]]) leafAt(b, x, y, z, a, 0.2, { len: 0.145 * k, w: 0.07 * k, prof: 'tooth', c1: 0x3f8a48, c2: 0x86c866, mid: 0xb8dc98, bend: -0.2 });
    for (const [x, y, z, s, f] of [[0.03, 0.375, 0.02, 1.3, 1], [-0.1, 0.27, 0, 1.0, 0], [0.13, 0.4, 0.04, 0.9, 0]]) for (const d of [-1, 1]) {
      const e = [x + d * 0.04 * s, y - 0.13 * s - (d > 0 ? 0.018 : 0), z + 0.07];
      stem(b, [[x, y, z], [x + d * 0.014, y - 0.05 * s, z + 0.045], [e[0], e[1] + 0.03 * s, e[2]]], 0.0042, 0x8aa84a);
      const M = mat(...e, 0, 0, 0, s);
      ball(r, M, 0.036, d > 0 ? 0xb81e30 : 0xd8303e);
      ball(r, M, 0.0085, 0xffc0c0, -0.014, 0.017, 0.028, 0.8, 1.3, 0.6, LOW);
      if (f) face(r, M.clone().multiply(mat(0, -0.004, 0.034)), 0.75);
    }
  },
  wild_apple(r, b) {
    twig(b, [[-0.08, 0, -0.04], [-0.09, 0.2, -0.03], [0, 0.37, 0], [0.16, 0.42, 0.03]], 0.0155);
    twig(b, [[-0.09, 0.2, -0.03], [-0.17, 0.32, 0.02]], 0.0105);
    for (const [x, y, z, a, k] of [[-0.17, 0.33, 0.02, -1.0, 1], [-0.1, 0.24, -0.02, -2, 0.9], [0.0, 0.38, 0, -0.3, 1], [0.15, 0.42, 0.03, 0.9, 1.1], [0.06, 0.4, 0, 2.5, 1]]) leafAt(b, x, y, z, a, 0.3, { len: 0.125 * k, w: 0.078 * k, prof: 'tooth', c1: 0x4a8a44, c2: 0x8cc864, mid: 0xb8dc98, bend: -0.2 });
    for (const [x, y, z, s, f, c] of [[0.04, 0.24, 0.09, 1.35, 1, 0xd8413a], [-0.16, 0.2, 0.08, 1.0, 0, 0xe0603c], [0.18, 0.3, 0.07, 0.8, 0, 0xc8d04a]]) {
      const M = mat(x, y, z, 0, 0, 0, s);
      const g = lathe([[0.001, -0.042], [0.014, -0.05], [0.036, -0.04], [0.053, -0.004], [0.05, 0.03], [0.032, 0.045], [0.012, 0.04], [0.001, 0.028]], 18);
      const n = g.attributes.position.count;
      const k = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const q = mix(c, 0xffd87a, Math.max(0, (g.attributes.position.getY(i) - 0.005) / 0.05) * 0.55); k.set([q.r, q.g, q.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(k, 3));
      r.own(g.applyMatrix4(M));
      stem(b, [[0, 0.03, 0], [0.004, 0.06, 0], [0.004, 0.1, -0.03]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.0055, 0x6a4a30, 4);
      blade(r, M.clone().multiply(mat(0.004, 0.05, 0, 0, 1.2)).multiply(mat(0, 0, 0, -0.3)), { len: 0.055, w: 0.03, c1: 0x5a9a4a, c2: 0x9ad070, nl: 6 });
      if (f) face(r, M.clone().multiply(mat(0, 0.0, 0.052)), 1.15);
    }
  },
  gold_berry(r, b) {
    twig(b, [[0, 0, -0.03], [-0.02, 0.2, -0.02], [0.03, 0.38, 0]], 0.011, 0x8a6a3a);
    for (let i = 0; i < 9; i++) { const a = i * 2.2; leafAt(b, 0, 0.1 + i * 0.032, -0.01, a, 0.3, { len: 0.13, w: 0.05, prof: 'oval', c1: 0x4a8a58, c2: 0xc8dc7a, mid: 0xf4e08a, bend: -0.15 }); }
    clump(r, b, [[-0.08, 0.24, 0.1], [0.1, 0.29, 0.08], [0.02, 0.14, 0.15]], 5, 0.038, (M, s, i, j) => { ball(r, M, 0.037, i % 2 ? 0xffc83a : 0xffdc6a); ball(r, M, 0.009, 0xfffbe0, -0.013, 0.017, 0.028, 0.8, 1.2, 0.6, LOW); if (!i && !j) face(r, M.clone().multiply(mat(0, -0.003, 0.035)), 0.8); });
    for (const [x, y, z, q] of [[-0.2, 0.36, 0.08, 0.021], [0.22, 0.4, 0.06, 0.017], [0.2, 0.16, 0.14, 0.015]]) geo(r, mat(x, y, z), new THREE.OctahedronGeometry(q).scale(0.55, 1.2, 0.4), 0xfff6c0);
    r.glow = 0xffd56a;
  },
  wild_grape(r, b) {
    twig(b, [[-0.17, 0, -0.03], [-0.15, 0.25, -0.03], [-0.02, 0.41, 0], [0.19, 0.38, 0.03]], 0.0125);
    stem(b, [[0.19, 0.38, 0.03], [0.24, 0.36, 0.05], [0.235, 0.31, 0.06], [0.205, 0.33, 0.06], [0.225, 0.35, 0.065]], 0.0045, 0x8aba5a, 14);
    for (const [x, y, z, a, k] of [[-0.13, 0.31, 0.0, -0.9, 1.1], [0.0, 0.42, 0.0, 0.1, 1.2], [0.17, 0.39, 0.03, 1.0, 1]]) for (const d of [-0.75, 0, 0.75]) leafAt(b, x, y, z, a + d, 0.05, { len: 0.12 * k, w: 0.09 * k, prof: 'tooth', c1: 0x4a8f48, c2: 0x9ad070, mid: 0xc0e0a0, bend: -0.22, nl: 9 });
    stem(b, [[0.02, 0.4, 0], [0.03, 0.34, 0.06], [0.03, 0.3, 0.09]], 0.006, 0x8a9a4a);
    let n = 0;
    [[5, 0.05, 0], [6, 0.052, 0.045], [5, 0.043, 0.09], [4, 0.03, 0.132], [1, 0, 0.17]].forEach(([k, R, dy]) => { for (let i = 0; i < k; i++) { const a = (i / k) * TAU + dy * 14; const M = mat(0.03 + Math.sin(a) * R, 0.285 - dy, 0.095 + Math.cos(a) * R); ball(r, M, 0.031, mix(0x4a2a80, 0x9a6ac8, hash(++n, 6)).getHex()); ball(r, M, 0.0068, 0xe8d8ff, -0.011, 0.014, 0.024, 0.8, 1.2, 0.6, LOW); } });
    face(r, mat(0.03, 0.235, 0.178), 0.95);
  },
  lingonberry(r, b) {
    for (const [x, z, k] of [[0, 0, 0.2], [0.13, 0.07, 0.12], [-0.13, 0.06, 0.13]]) ball(b, mat(), k, 0x7a9a4a, x, -0.015, z, 1, 0.32, 0.9, BIG); // 青苔
    for (const [x, z, h] of [[-0.09, 0.02, 0.19], [0.02, -0.01, 0.24], [0.11, 0.03, 0.18], [-0.03, 0.12, 0.13]]) {
      stem(b, [[x * 0.6, 0.02, z * 0.6], [x, h * 0.6, z], [x * 1.15, h, z + 0.02]], 0.0062, 0x8a5a3a);
      for (let i = 0; i < 8; i++) { const u = 0.35 + i * 0.085; leafAt(b, x * (0.6 + 0.55 * u), h * u, z * 0.6 + (z * 0.4 + 0.02) * u, i * 2.4, 0.45, { len: 0.052, w: 0.03, prof: 'oval', c1: 0x2f6a3a, c2: 0x6aa850, cup: 0.25, nl: 5 }); }
      for (let i = 0; i < 5; i++) { const a = i * 1.3; const M = mat(x * 1.15 + Math.sin(a) * 0.026, h - 0.012 - (i % 2) * 0.024, z + 0.045 + Math.cos(a) * 0.016); ball(r, M, 0.0225, i % 2 ? 0xe0303e : 0xb81e30); ball(r, M, 0.0055, 0xffd0d0, -0.008, 0.01, 0.0175, 0.8, 1.2, 0.6, LOW); }
    }
    for (const [x, z] of [[0.08, 0.17], [-0.14, 0.15]]) ball(r, mat(x, 0.045, z), 0.022, 0xd02a3a);
  },
  loquat(r, b) {
    twig(b, [[-0.1, 0, -0.04], [-0.1, 0.2, -0.03], [-0.02, 0.36, 0], [0.12, 0.42, 0.02]], 0.0155);
    for (const [x, y, z, a, k] of [[-0.1, 0.24, -0.02, -1.9, 0.95], [-0.06, 0.34, 0, -1.1, 1.1], [0.0, 0.38, 0, -0.3, 1], [0.11, 0.42, 0.02, 0.7, 1.05], [0.1, 0.42, 0.02, 1.7, 1], [0.03, 0.4, 0, 2.8, 1]]) leafAt(b, x, y, z, a, 0.25, { len: 0.2 * k, w: 0.066 * k, prof: 'lance', c1: 0x3f7a44, c2: 0x8cbc5c, mid: 0xc4dc98, bend: -0.25 });
    for (const [x, y, z, s, f, c] of [[0.03, 0.2, 0.1, 1.25, 1, 0xf6a63a], [-0.08, 0.26, 0.07, 1.05, 0, 0xf2982e], [0.13, 0.27, 0.07, 1, 0, 0xf8b850]]) {
      const M = mat(x, y, z, 0, 0, 0, s);
      stem(b, [[0.03, 0.39, 0.01], [(x + 0.03) / 2, y + 0.12, z * 0.6], [x, y + 0.05 * s, z]], 0.0055, 0x9a8a5a, 5);
      ball(r, M, 0.052, c, 0, 0, 0, 0.94, 1.12, 0.94);
      ball(r, M, 0.012, 0x7a5a34, 0, -0.057, 0.004, 1, 0.5, 1, LOW);
      ball(r, M, 0.011, 0xfff2cc, -0.02, 0.026, 0.04, 0.8, 1.3, 0.6, LOW);
      if (f) face(r, M.clone().multiply(mat(0, -0.004, 0.049)), 1.05);
    }
  },
  hawthorn(r, b) {
    twig(b, [[0.1, 0, -0.04], [0.09, 0.2, -0.03], [0, 0.35, 0], [-0.16, 0.4, 0.03]]);
    for (const [x, y, d] of [[0.1, 0.12, 1], [0.08, 0.24, -1], [0.03, 0.32, 1]]) geo(b, mat(x + d * 0.022, y + 0.008, -0.03, 0, 0, -d * 1.2), new THREE.ConeGeometry(0.0052, 0.045, 5), 0x9a7a56); // 刺
    for (const [x, y, z, a, k] of [[0.1, 0.22, -0.02, 1.3, 1], [0.02, 0.35, 0, 0.4, 1.05], [-0.08, 0.39, 0.02, -0.3, 1], [-0.15, 0.4, 0.03, -1.2, 1.1], [-0.05, 0.38, 0, 2.8, 1]]) leafAt(b, x, y, z, a, 0.2, { len: 0.125 * k, w: 0.11 * k, prof: 'lobe', c1: 0x3f8040, c2: 0x88c060, mid: 0xb8d890, bend: -0.18, nl: 14 });
    clump(r, b, [[-0.1, 0.25, 0.08], [0.06, 0.24, 0.09]], 4, 0.042, (M, s, i, j) => {
      ball(r, M, 0.04, i % 2 ? 0xd83a30 : 0xb82828, 0, 0, 0, 1, 0.94, 1);
      for (let k = 0; k < 6; k++) ball(r, M, 0.0036, 0xf4c8a0, Math.sin(k * 2.4) * 0.028, Math.cos(k * 2.4) * 0.018, 0.0275, 1, 1, 0.6, LOW);
      ring(r, M.clone().multiply(mat(0, -0.036, 0, Math.PI)), 5, { len: 0.019, w: 0.012, prof: 'point', c1: 0x6a2a1a, c2: 0x9a5a3a, nl: 2, nw: 2 }, { r0: 0.005, lift: 0.5 });
      if (!i) face(r, M.clone().multiply(mat(0, -0.002, 0.041)), 0.85);
    });
  },
  jujube(r, b) {
    twig(b, [[-0.1, 0, -0.04], [-0.08, 0.22, -0.02], [0.02, 0.37, 0], [0.18, 0.37, 0.03]]);
    for (let i = 0; i < 11; i++) { const u = i / 10; leafAt(b, -0.09 + u * 0.27, 0.2 + Math.sin(u * 1.75) * 0.185, -0.01 + u * 0.03, i % 2 ? 0.5 : -0.9 - (i % 3) * 0.4, 0.25, { len: 0.085, w: 0.042, prof: 'oval', c1: 0x4a9048, c2: 0x9ad068, mid: 0xc8e8a8, cup: 0.2, bend: -0.15, nl: 6 }); }
    for (const [x, y, z, s, f, c] of [[0.02, 0.24, 0.08, 1.3, 1, 0xa83c24], [-0.12, 0.17, 0.08, 1.05, 0, 0x8a2e1e], [0.15, 0.25, 0.07, 1.0, 0, 0xc8783a]]) {
      const M = mat(x, y, z, 0, 0, x * 0.5, s);
      ball(r, M, 0.036, c, 0, 0, 0, 1, 1.42, 1);
      ball(r, M, 0.01, 0xf0b890, -0.014, 0.024, 0.026, 0.7, 1.8, 0.5, LOW);
      if (c === 0xc8783a) ball(r, M, 0.024, 0xb8c85a, 0, 0.034, 0, 1, 0.7, 1);
      stem(b, [[0, 0.05, 0], [0, 0.08, -0.02], [0, 0.11, -0.05]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.0045, 0x7a8a4a, 3);
      if (f) face(r, M.clone().multiply(mat(0, -0.004, 0.0355)), 0.9);
    }
    const M = mat(0.08, 0.03, 0.1, 0, 0.3, Math.PI / 2, 1.05); // 曬乾的，皺皺的
    const g = new THREE.SphereGeometry(0.034, 18, 10).scale(1, 1.4, 1);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const k = 1 - 0.13 * Math.abs(Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 4 + q.getY(i) * 40)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
    g.computeVertexNormals();
    geo(r, M, g, 0x7a2418);
  },
  star_berry(r, b) {
    shrub(b, { c1: 0x3f6a7a, c2: 0x8ac8a0, w: 0.05, len: 0.1, n: 16 });
    for (const [x, y, z, s] of [[-0.12, 0.22, 0.13, 1.1], [0.14, 0.24, 0.11, 0.95], [0.04, 0.32, 0.08, 0.85]]) { const M = mat(x, y, z, 0, 0, 0, s); ball(r, M, 0.043, 0xffd23a); ball(r, M, 0.0105, 0xfffbe0, -0.015, 0.02, 0.033, 0.8, 1.2, 0.6, LOW); ring(r, M.clone().multiply(mat(0, 0.04, 0)), 5, { len: 0.03, w: 0.016, prof: 'point', c1: 0x5a9a5a, c2: 0xa0d880, nl: 3, nw: 2 }, { r0: 0.002, lift: 0.1 }); }
    // 切開的那一顆：裡面是一顆小星星
    const M = mat(0.0, 0.1, 0.2, 0, 0, 0, 1.5);
    geo(r, M, new THREE.SphereGeometry(0.05, 18, 10, 0, TAU, 0, Math.PI / 2).rotateX(-Math.PI / 2), 0xffc42a);
    geo(r, M, new THREE.CircleGeometry(0.05, 22), 0xffe88a);
    geo(r, M.clone().multiply(mat(0, 0, 0.0015)), new THREE.CircleGeometry(0.044, 22), 0xfff8d0);
    const S = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2; const R = i % 2 ? 0.017 : 0.037; i ? S.lineTo(Math.cos(a) * R, Math.sin(a) * R) : S.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
    geo(r, M, new THREE.ExtrudeGeometry(S, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), 0xffb81e);
    face(r, M.clone().multiply(mat(0, 0.001, 0.0095)), 0.62);
    r.glow = 0xffe07a;
  },
  holly_berry(r, b) {
    twig(b, [[0, 0, -0.03], [0, 0.18, -0.02], [0.02, 0.34, 0]], 0.0115);
    for (const [y, a, k] of [[0.34, 0, 1], [0.34, 2.1, 1], [0.34, -2.1, 1], [0.27, 1.1, 1.1], [0.27, -1.1, 1.1], [0.2, 0.55, 1.1], [0.2, -0.55, 1.1], [0.2, 1.9, 1], [0.2, -1.9, 1], [0.1, 1.3, 1], [0.1, -1.3, 1]]) leafAt(b, 0.01, y, 0, a, 0.12, { len: 0.17 * k, w: 0.095 * k, prof: 'dent', c1: 0x1f5a34, c2: 0x3f8a4a, mid: 0x9ac88a, cup: 0.28, nl: 14 });
    clump(r, b, [[0.01, 0.35, 0.07], [-0.09, 0.23, 0.13], [0.1, 0.22, 0.13]], 4, 0.033, (M, s, i, j) => { ball(r, M, 0.033, i % 2 ? 0xe83440 : 0xc02030); ball(r, M, 0.0078, 0xffd0d0, -0.011, 0.015, 0.0255, 0.8, 1.2, 0.6, LOW); ball(r, M, 0.0042, 0x3a1a14, 0.003, -0.012, 0.031, 1, 1, 0.6, LOW); });
  },
};
/** 小鈴鐺花：開口朝下、邊邊翹起來 */
function bell(T, M, c1, c2, R, h, n = 6, flare = 0.35) {
  const N = n * 3;
  const g = new THREE.LatheGeometry([[0.002, h * 0.55], [R * 0.6, h * 0.48], [R * 0.95, h * 0.15], [R, -h * 0.2], [R * (1 + flare * 0.5), -h * 0.42], [R * (1 + flare), -h * 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), N);
  const q = g.attributes.position;
  const K = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getX(i), q.getZ(i));
    if (q.getY(i) < -h * 0.4) q.setY(i, q.getY(i) + (Math.cos(a * n) * 0.5 - 0.5) * h * 0.18);
    const c = mix(c1, c2, (h * 0.5 - q.getY(i)) / h);
    K.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  g.computeVertexNormals();
  T.own(g.applyMatrix4(M));
  ball(T, M, R * 0.26, 0xffe08a, 0, -h * 0.42, 0, 1, 1, 1, LOW);
}
/** 草莓：上寬下尖＋籽＋綠帽子 */
function berryStraw(r, M, f) {
  geo(r, M, lathe([[0.001, -0.058], [0.012, -0.052], [0.032, -0.022], [0.043, 0.012], [0.036, 0.034], [0.015, 0.042], [0.001, 0.042]], 16), 0xe8383e);
  for (let i = 0; i < 22; i++) { const y = 0.024 - (i / 22) * 0.068; const R = y > 0.012 ? 0.0405 : 0.0435 * Math.sqrt(Math.max(0.05, 1 - ((0.012 - y) / 0.073) ** 1.6)); const a = i * 2.4; if (f && Math.cos(a) > 0.55 && y > -0.026 && y < 0.018) continue; ball(r, M, 0.0036, 0xffe08a, Math.sin(a) * R, y, Math.cos(a) * R, 0.8, 1.4, 0.8, LOW); }
  ring(r, M, 7, { len: 0.036, w: 0.017, prof: 'point', c1: 0x4a8f3e, c2: 0x9ad068, nl: 4, nw: 2 }, { r0: 0.003, lift: -0.12, y: 0.045 });
  if (f) face(r, M.clone().multiply(mat(0, -0.001, 0.0425)), 0.95);
}
/** 一粒一粒的莓果（覆盆子、黑莓、桑葚） */
function drupe(r, b, x, y, z, s, [c1, c2], R, H, f, long) {
  const M = mat(x, y, z, 0.1, x, 0, s);
  const rows = long ? 6 : 5;
  let n = 0;
  for (let i = 0; i < rows; i++) {
    const u = i / (rows - 1);
    const yy = H * (0.5 - u);
    const q = R * Math.sqrt(Math.max(0.06, 1 - Math.abs((u - 0.35) / 0.72) ** 2.2));
    const k = Math.max(3, Math.round((q / R) * 8));
    for (let j = 0; j < k; j++) { const a = ((j + (i % 2) * 0.5) / k) * TAU; ball(r, M, 0.0133, mix(c1, c2, hash(++n, 8) * 0.8).getHex(), Math.sin(a) * q, yy, Math.cos(a) * q, 1, 1, 1, TINY); if (Math.cos(a) > 0.5 && j % 2 && i % 2) ball(r, M, 0.0032, 0xfff0f4, Math.sin(a) * q - 0.004, yy + 0.006, Math.cos(a) * (q + 0.0115), 1, 1, 0.5, TINY); }
  }
  ball(r, M, R * 0.85, c1, 0, 0, 0, 1, (H / R) * 0.55, 1);
  ring(r, M, 5, { len: 0.034, w: 0.013, prof: 'point', c1: 0x5a9a4a, c2: 0xa8d880, nl: 3, nw: 2 }, { r0: 0.004, lift: 0.05, y: H * 0.5 + 0.012 });
  stem(b, [[0, H * 0.5 + 0.01, 0], [0, H * 0.5 + 0.045, -0.015], [-x * 0.35, H * 0.5 + 0.075, -0.07]].map((q) => V(...q).applyMatrix4(M).toArray()), 0.0042, 0x8aa85a, 4);
  if (f) face(r, M.clone().multiply(mat(0, 0.002, R + 0.0105)), 0.8);
}
/** 覆盆子、黑莓的枝條：拱形的莖＋三片一組的葉子（thorn 有刺） */
function canes(b, c2, c, thorn = false) {
  for (const [x, z, s] of [[-0.05, 0, -1], [0.05, 0.01, 1], [0.0, -0.04, 0.2]]) {
    const P = [[x, 0, z], [x + s * 0.02, 0.2, z], [x + s * 0.09, 0.33, z + 0.03], [x + s * 0.19, 0.28, z + 0.07]];
    twig(b, P, 0.0085, c);
    const cv = new THREE.CatmullRomCurve3(P.map((q) => V(...q)));
    for (const [u, a] of [[0.35, s * 1.8], [0.62, s * -0.6], [0.98, s * 1.1]]) { const q = cv.getPoint(u); for (const d of [-0.85, 0, 0.85]) leafAt(b, q.x, q.y, q.z, a + d, 0.12, { len: d ? 0.085 : 0.11, w: d ? 0.055 : 0.068, prof: 'tooth', c1: 0x3f7a42, c2, mid: 0xb8dc98, bend: -0.15, nl: 8 }); }
    if (thorn) for (let i = 0; i < 6; i++) { const q = cv.getPoint(0.12 + i * 0.12); geo(b, mat(q.x + (i % 2 ? 0.012 : -0.012), q.y, q.z, 0, 0, i % 2 ? -1.3 : 1.3), new THREE.ConeGeometry(0.0038, 0.02, 4), 0x9a6a5a); }
  }
}
/** 小樹叢 */
function shrub(b, { c1, c2, w, len, n = 26 }) {
  for (const [x, z, h] of [[-0.09, 0, 0.27], [0.02, -0.03, 0.34], [0.1, 0.01, 0.29], [0, 0.08, 0.2]]) {
    twig(b, [[x * 0.3, 0, z * 0.3], [x * 0.8, h * 0.5, z * 0.8], [x * 1.3, h, z]], 0.0082, 0x8a6a4a);
    for (let i = 0; i < n / 2; i++) { const u = 0.25 + (i / (n / 2)) * 0.75; leafAt(b, x * (0.3 + u), h * u, z * (0.3 + u * 0.7), i * 2.4 + x * 9, 0.3, { len, w, prof: 'oval', c1, c2, mid: 0xb0d8a0, cup: 0.18, nl: 6 }); }
  }
}
/** 一串一串的圓果子 */
function clump(r, b, L, n, R, draw) {
  L.forEach(([x, y, z], j) => {
    stem(b, [[x * 0.4, y + 0.08, z * 0.2], [x * 0.9, y + 0.07, z * 0.8], [x, y + 0.02, z]], 0.0045, 0x8a9a5a, 4);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + j; const k = i ? 1 : 0; const q = V(k * Math.sin(a) * R * 1.35, k * (Math.cos(a) * R * 1.25 - 0.004), i ? -R * 0.55 + (i % 2) * R * 0.4 : R * 0.55); draw(mat(x + q.x, y + q.y, z + q.z), 1, i, j); }
  });
}
/** 🍂 地上的落葉（橡實、榛果、栗子） */
function litter(b, prof, [c1, c2], len, w) {
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.35; flatLeaf(b, Math.sin(a) * 0.05, 0.014 + (i % 3) * 0.009, 0.05 + Math.cos(a) * 0.05, a, 0.08 + (i % 2) * 0.12, { len: len * (0.85 + hash(i, 2) * 0.3), w, prof, c1: mix(c1, 0x6a4a20, hash(i, 4) * 0.3), c2, mid: mix(c2, 0xffffff, 0.35), cup: 0.12, bend: 0.08, nl: 14 }); }
}

const MATS = {}; // 全部共用（圖鑑一個、森林裡一個比較亮的）
const made = new Map();
export const PLANT_IDS = Object.keys(D);
export function buildPlant(id, bright = 1) {
  if (!D[id]) return null;
  if (!made.has(id)) {
    const [r, b] = [parts(), parts()];
    D[id](r, b);
    made.set(id, { ripe: slimGeo(r.done()), base: slimGeo(b.done()), glow: r.glow ?? 0 });
  }
  const mt = (MATS[bright] ??= new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(bright), vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }));
  const d = made.get(id);
  const base = new THREE.Mesh(d.base, mt);
  base.castShadow = true; // 影子只算葉子（花果面數多，手機省一點）
  return { base, ripe: new THREE.Mesh(d.ripe, mt), glow: d.glow };
}

/** 🪨 石頭、貝殼、寶藏（trinketModels.js）共用的畫法 */
export const kit = { C, mix, V, hash, mat, blade, ring, ball, geo, stem, face, leafAt, lathe, SPH, LOW, TINY, TAU };
