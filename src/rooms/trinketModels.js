import * as THREE from 'three';
import { parts } from './lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';
import { kit } from './plantModels.js';

/**
 * 🪨🐚✨ 石頭 16、貝殼 16、寶藏 16 種各自的樣子（作者 12/24「整體圖鑑幫我檢視」「可以」照順序做）
 *   約 0.3 大、放在地上（y 0）、正面朝 +z；整個合成一塊，玻璃的（瓶子、水晶球）另外一塊半透明
 *   buildTrinket(id, 亮度) → { obj, glow }；不認得回傳 null
 */
const { C, mix, V, hash, mat, blade, ring, ball, geo, stem, face, leafAt, lathe, LOW, TINY, TAU } = kit;
const T3 = (pts, M) => pts.map((q) => V(...q).applyMatrix4(M).toArray());
const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** 每個點自己算顏色 */
function paint(T, M, g0, fn, flat = false) {
  let g = g0.index && flat ? g0.toNonIndexed() : g0;
  if (flat) g.computeVertexNormals();
  const [q, n] = [g.attributes.position, g.attributes.normal];
  const K = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) { const c = fn(q.getX(i), q.getY(i), q.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i); const k = c.isColor ? c : C(c); K.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  T.own(g.applyMatrix4(M));
}
/** 圓潤的石頭：微微凹凸 */
function rockGeo(sx, sy, sz, seed = 1, amp = 0.07, n = 26) {
  const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.65));
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
    const k = 1 + amp * (Math.sin(x * 2.3 + seed) + Math.sin(y * 2.9 + seed * 2.1) + Math.sin(z * 2.6 + seed * 3.3)) * 0.6;
    q.setXYZ(i, x * k * sx, y * k * sy, z * k * sz);
  }
  g.computeVertexNormals();
  return g;
}
const rock = (T, M, s, seed, c, amp, n) => paint(T, M, rockGeo(...s, seed, amp, n), typeof c === 'function' ? c : (x, y) => mix(c, 0xffffff, smooth(-s[1], s[1], y) * 0.22));
/** 六角水晶柱：尖頭、一面一面的 */
function crystal(T, M, r, h, c1, c2, n = 6) {
  const g = new THREE.LatheGeometry([[0.0005, 0], [r * 0.82, 0], [r, h * 0.62], [0.0005, h]].map(([a, b]) => new THREE.Vector2(a, b)), n).toNonIndexed();
  g.computeVertexNormals();
  paint(T, M, g, (x, y, z, nx, ny, nz, i) => mix(c1, c2, y / h).lerp(C(0xffffff), (hash(Math.floor(i / 6), 3) - 0.3) * 0.35));
}
/** 平面形狀做成胖胖的（愛心、星星） */
const puffy = (S, d, b) => new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b * 1.1, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, -d / 2);
const heartS = (k) => { const s = new THREE.Shape(); s.moveTo(0, -0.95 * k); s.bezierCurveTo(-0.35 * k, -0.6 * k, -1.05 * k, -0.15 * k, -1.0 * k, 0.35 * k); s.bezierCurveTo(-0.95 * k, 0.9 * k, -0.2 * k, 0.95 * k, 0, 0.42 * k); s.bezierCurveTo(0.2 * k, 0.95 * k, 0.95 * k, 0.9 * k, 1.0 * k, 0.35 * k); s.bezierCurveTo(1.05 * k, -0.15 * k, 0.35 * k, -0.6 * k, 0, -0.95 * k); return s; };
const starS = (R, k = 0.5, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + Math.PI / 2; const r = i % 2 ? R * k : R; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; };
const star = (T, M, R, c, d = 0.008) => geo(T, M, new THREE.ExtrudeGeometry(starS(R), { depth: d, bevelEnabled: true, bevelSize: R * 0.12, bevelThickness: R * 0.12, bevelSegments: 1 }).translate(0, 0, -d / 2), c);
const moonGeo = (R, d) => { const m = new THREE.Shape(); m.absarc(0, 0, R, 0.75, 5.53, false); m.absarc(R * 0.55, 0, R * 0.76, 5.1, 1.18, true); return new THREE.ExtrudeGeometry(m, { depth: d, bevelEnabled: true, bevelSize: R * 0.06, bevelThickness: R * 0.06, bevelSegments: 2 }).translate(0, 0, -d / 2); };

/**
 * 一片貝殼：從底下的尖點往上張開成扇子，外面鼓起來
 *   rib 幾條凸紋、edge 邊邊波浪、cup 鼓多高；cOut／cIn (u 0 底～1 邊, v -1～1) → 顏色
 */
function valve(T, M, { R = 0.13, open = 1.15, rib = 0, amp = 0.05, edge = 0, cup = 0.4, cOut, cIn, wide = 1 }) {
  const [nu, nv] = [12, rib ? Math.max(26, rib * 4) : 24];
  for (const side of [0, 1]) {
    const [P, K, I] = [[], [], []];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu;
      const v = (j / nv) * 2 - 1;
      const w = rib ? Math.cos(v * rib * Math.PI) : 0;
      const r = R * u * (1 - 0.13 * Math.abs(v) ** 2.5 + edge * w * u * u);
      const a = v * open;
      const z = cup * R * Math.sin(Math.min(1, u * 0.98 + 0.02) * Math.PI * 0.93) ** 0.8 * Math.sqrt(Math.max(0, 1 - (v * 0.97) ** 2)) + amp * R * w * u * 0.6 - side * 0.006;
      P.push(Math.sin(a) * r * wide, Math.cos(a) * r, z);
      const c = (side ? cIn : cOut)(u, v, w);
      const k = c.isColor ? c : C(c);
      K.push(k.r, k.g, k.b);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; side ? I.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2) : I.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    T.own(g.applyMatrix4(M));
  }
}
/** 螺旋的殼：管子一圈一圈越來越大往下 */
function whorl(T, M, { turns = 4, r0 = 0.006, r1 = 0.055, R1 = 0.05, H = 0.17, c, knob = 0, squash = 1 }) {
  const [N, K0] = [Math.round(turns * 18), 12];
  const [P, K, I] = [[], [], []];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const e = u ** 1.5;
    const a = u * turns * TAU;
    const [R, r] = [R1 * e, r0 + (r1 - r0) * e];
    const y = H * (1 - e ** 0.85);
    const kb = knob ? 1 + knob * Math.max(0, Math.cos(a * 4)) ** 4 * u : 1;
    for (let j = 0; j <= K0; j++) {
      const b = (j / K0) * TAU;
      const rr = r * (Math.sin(b) > 0.3 ? kb : 1);
      const q = R + Math.cos(b) * rr;
      P.push(Math.sin(a) * q, y + Math.sin(b) * rr * squash, Math.cos(a) * q);
      const k = c(u, b, a);
      const w = k.isColor ? k : C(k);
      K.push(w.r, w.g, w.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < K0; j++) { const a = i * (K0 + 1) + j; I.push(a, a + 1, a + K0 + 1, a + 1, a + K0 + 2, a + K0 + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  T.own(g.applyMatrix4(M));
  // 開口
  const a = turns * TAU;
  return M.clone().multiply(mat(Math.sin(a) * R1, 0, Math.cos(a) * R1, 0, a + Math.PI / 2));
}
const RB = [0xff9ab0, 0xffd08a, 0xfff2a0, 0xa8f0b8, 0x9ad8ff, 0xc8b0ff];
const rainbow = (t) => { const x = (((t % 1) + 1) % 1) * 5.999; const i = Math.floor(x); return mix(RB[i], RB[(i + 1) % 6], x - i); };
const bed = (T, c = 0xe8d4a8, r = 0.17) => paint(T, mat(0, -0.004, 0), new THREE.SphereGeometry(1, 22, 6, 0, TAU, 0, Math.PI / 2).scale(r, 0.022, r * 0.8), (x, y, z) => mix(c, 0xffffff, hash(Math.round(x * 90), Math.round(z * 90)) * 0.25)); // 一小片沙
const feather = (T, M, L, W, c1, c2, tip) => {
  blade(T, M, { len: L, w: W, prof: 'oval', c1, c2, cup: 0.12, bend: 0.14, nl: 16, nw: 6 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = 0.2 + i * 0.08; blade(T, M.clone().multiply(mat(0, 0.14 * L * u * u + 0.003, u * L, -0.12, s * 0.62)), { len: W * 0.62 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.6, w: 0.02, prof: 'oval', c1: mix(c1, c2, u), c2: tip && u > 0.62 ? tip : mix(c1, c2, u + 0.25), nl: 4, nw: 2 }); }
  T.tube(T3([[0, 0, -L * 0.2], [0, 0.002, 0], [0, 0.14 * L * 0.25 + 0.004, L * 0.5], [0, 0.14 * L * 0.85 + 0.004, L * 0.93]], M), 0.0036, 0xfff6e4, 12);
};
const cork = (T, M, r, y) => geo(T, M.clone().multiply(mat(0, y, 0)), new THREE.CylinderGeometry(r * 1.06, r * 0.9, 0.034, 12), 0xc89a68);

const D = {
  // ---------- 🪨 石頭 ----------
  pebble(T) { rock(T, mat(-0.02, 0.06, 0), [0.125, 0.066, 0.1], 1, 0x9a9a94); rock(T, mat(0.005, 0.145, 0.005, 0, 0.4), [0.086, 0.045, 0.07], 3, 0xb4b0a6); rock(T, mat(-0.008, 0.2, 0, 0, 0.9), [0.05, 0.03, 0.042], 5, 0xd0ccc0); rock(T, mat(0.15, 0.028, 0.06), [0.045, 0.03, 0.04], 7, 0xc0b8a8); face(T, mat(-0.02, 0.068, 0.104, -0.12), 1.2); },
  striped_stone(T) { rock(T, mat(0, 0.095, 0, 0, 0, 0.3), [0.145, 0.1, 0.11], 2, (x, y) => (Math.sin((y + x * 0.12) * 105) > 0.45 ? C(0xfaf4e8) : mix(0x7a6a5a, 0xa89680, smooth(-0.1, 0.1, y)))); face(T, mat(0.005, 0.085, 0.118, -0.05), 1.2); rock(T, mat(0.15, 0.03, 0.07, 0, 0, 0.6), [0.05, 0.035, 0.045], 6, (x, y) => (Math.sin(y * 190) > 0.4 ? C(0xfaf4e8) : C(0x9a8a78))); },
  moss_stone(T) {
    rock(T, mat(0, 0.085, 0), [0.14, 0.095, 0.115], 4, 0x8a8a80);
    const g = rockGeo(0.15, 0.106, 0.125, 4, 0.07, 30);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const k = y > 0.012 + Math.sin(x * 38) * 0.018 + Math.cos(z * 31) * 0.014 ? 1 + 0.045 * Math.abs(Math.sin(x * 95) * Math.cos(z * 88)) : 0.88; q.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals();
    paint(T, mat(0, 0.085, 0), g, (x, y, z) => mix(0x4f8a3a, 0x9ad05a, hash(Math.round(x * 70), Math.round(z * 70)) * 0.6 + y * 2.5));
    for (const [x, z, h] of [[-0.05, 0.02, 0.07], [0.03, -0.02, 0.09], [0.07, 0.03, 0.055]]) { stem(T, [[x, 0.17, z], [x + 0.006, 0.17 + h * 0.6, z], [x + 0.012, 0.17 + h, z]], 0.0035, 0x7ab84a, 3); for (const d of [-1, 1]) blade(T, mat(x + 0.012, 0.168 + h, z, 0, d * 1.5).multiply(mat(0, 0, 0, -0.4)), { len: 0.036, w: 0.026, c1: 0x6ab04a, c2: 0xb8e878, nl: 5 }); }
    face(T, mat(0, 0.058, 0.121, 0.08), 1.2);
  },
  quartz(T) { rock(T, mat(0, 0.022, 0), [0.14, 0.04, 0.105], 3, 0xa8a49c, 0.12, 18); for (const [x, z, r, h, rx, rz] of [[0, 0, 0.042, 0.25, 0, 0.04], [-0.06, 0.02, 0.033, 0.18, 0.1, 0.38], [0.062, 0.01, 0.034, 0.19, 0.05, -0.36], [0.02, 0.055, 0.028, 0.13, 0.42, -0.1], [-0.03, 0.06, 0.02, 0.09, 0.5, 0.25], [0.1, 0.035, 0.019, 0.09, 0.2, -0.75], [-0.1, 0.03, 0.018, 0.085, 0.2, 0.8]]) crystal(T, mat(x, 0.02, z, rx, 0.3, rz), r, h, 0xd8dce8, 0xffffff); },
  lake_glass(T, g) { bed(T); for (const [x, y, z, a, c, s] of [[-0.05, 0.055, 0, 0.25, 0x5ac8b8, [0.088, 0.05, 0.062]], [0.082, 0.042, 0.04, -0.4, 0x6ab0e8, [0.06, 0.038, 0.048]], [0.0, 0.033, 0.095, 0.1, 0x9ae08a, [0.045, 0.029, 0.036]], [0.035, 0.1, -0.02, 0.9, 0xf0c8d8, [0.045, 0.03, 0.036]]]) { rock(g, mat(x, y, z, 0, a, a * 0.4), s, c % 7, (q, w) => mix(c, 0xffffff, smooth(-0.04, 0.06, w) * 0.5), 0.1, 18); ball(T, mat(x - s[0] * 0.35, y + s[1] * 0.7, z + s[2] * 0.55), 0.0085, 0xffffff, 0, 0, 0, 1.6, 0.7, 0.8, LOW); } },
  heart_stone(T) { paint(T, mat(0, 0.128, 0, -0.12, 0.12), puffy(heartS(0.098), 0.03, 0.034), (x, y) => mix(0xb87868, 0xe8b0a0, smooth(-0.12, 0.12, y))); face(T, mat(0, 0.13, 0.058, -0.12, 0.12), 1.4); },
  skip_stone(T) { for (const [x, r] of [[-0.12, 0.062], [0.03, 0.085]]) for (const k of [1, 0.6]) geo(T, mat(x, 0.004, 0.03, Math.PI / 2), new THREE.TorusGeometry(r * k, 0.0046, 5, 26), k === 1 ? 0xa8d8e8 : 0xd8f0f8); rock(T, mat(0.1, 0.15, 0, 0.15, 0, 0.28), [0.115, 0.032, 0.09], 2, 0x8f9aa0); for (const [x, y] of [[-0.045, 0.045], [-0.075, 0.075], [-0.02, 0.075], [-0.145, 0.04]]) ball(T, mat(x, y, 0.03), 0.0095, 0xc8e8f4, 0, 0, 0, 1, 1.3, 1, LOW); face(T, mat(0.112, 0.152, 0.094, 0.05, 0, 0.28), 1.05); },
  swirl_stone(T) { rock(T, mat(0, 0.105, 0), [0.13, 0.11, 0.075], 2, 0x7a8a9a, 0.04); const P = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const a = u * TAU * 2.7; const r = 0.006 + u * 0.086; const [x, y] = [Math.cos(a) * r, Math.sin(a) * r * 0.86]; P.push([x, 0.107 + y, 0.077 * Math.sqrt(Math.max(0, 1 - (x / 0.132) ** 2 - (y / 0.112) ** 2)) + 0.0015]); } T.tube(P, 0.0072, 0xdceaf6, 80); rock(T, mat(0.14, 0.03, 0.05), [0.042, 0.03, 0.036], 5, 0x98a8b8); },
  obsidian(T) { const g = new THREE.IcosahedronGeometry(1, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const h = 1 + 0.2 * Math.sin(x * 5 + y * 3 + z * 7); q.setXYZ(i, x * 0.105 * h * (1 - y * 0.35), y * 0.145 * h, z * 0.075 * h * (1 - y * 0.35)); } paint(T, mat(0, 0.125, 0, 0, 0.3, 0.16), g, (x, y, z, nx, ny, nz) => mix(0x14101c, 0x8a7ab8, Math.max(0, nx * 0.35 + ny * 0.45 + nz * 0.5) ** 2.6 * 1.1), true); crystal(T, mat(0.12, 0, 0.055, 0.1, 0.4, -0.55), 0.03, 0.09, 0x1c1628, 0x6a5a98, 5); },
  red_jasper(T) { rock(T, mat(0, 0.095, 0, 0, 0, -0.2), [0.135, 0.098, 0.1], 5, (x, y, z) => { const w = Math.sin(x * 30 + Math.sin(y * 42) * 1.5 + z * 14); return w > 0.72 ? C(0xf0a888) : w < -0.7 ? C(0x7a2420) : mix(0xb03a30, 0xd8584a, smooth(-0.1, 0.1, y)); }, 0.05, 34); ball(T, mat(-0.05, 0.15, 0.062), 0.02, 0xffd8cc, 0, 0, 0, 1.4, 0.6, 0.5); face(T, mat(0, 0.085, 0.108, -0.04), 1.2); },
  trilobite(T) {
    rock(T, mat(0, 0.12, -0.03, -0.15), [0.17, 0.14, 0.05], 3, 0xb8a888, 0.08, 24);
    const M = mat(0, 0.122, 0.022, -0.15);
    ball(T, M, 1, 0x7a6a50, 0, 0.052, 0.004, 0.062, 0.042, 0.024); // 頭
    for (const s of [-1, 1]) { ball(T, M, 0.012, 0x4a3e2c, s * 0.03, 0.062, 0.022); ball(T, M, 0.004, 0xffffff, s * 0.03 - 0.003, 0.067, 0.032, 1, 1, 1, LOW); T.tube(T3([[s * 0.05, 0.05, 0.008], [s * 0.074, 0.01, 0.006], [s * 0.066, -0.04, 0.004]], M), 0.0065, 0x7a6a50, 6); }
    for (let i = 0; i < 9; i++) { const w = 0.056 * (1 - (i / 9.6) ** 2); const y = 0.024 - i * 0.0125; ball(T, M, 1, i % 2 ? 0x8a7a5c : 0x6a5a42, 0, y, 0.008, 0.0155 * (1 - i * 0.05), 0.0078, 0.018); for (const s of [-1, 1]) ball(T, M, 1, i % 2 ? 0x94846a : 0x74644c, s * (w * 0.58 + 0.004), y - 0.002, 0.004, w * 0.5, 0.0072, 0.0125); }
    ball(T, M, 1, 0x7a6a50, 0, -0.09, 0.004, 0.022, 0.012, 0.012);
  },
  moonstone(T) { rock(T, mat(0, 0.105, 0), [0.115, 0.108, 0.095], 2, (x, y, z) => mix(0xb8ccf8, 0xffffff, smooth(-0.1, 0.09, y + x * 0.4)).lerp(C(0x9ab8ff), Math.max(0, Math.sin(x * 26 + y * 18)) * 0.25), 0.03); geo(T, mat(0.0, 0.12, 0.097, -0.1, 0, 0.35), moonGeo(0.036, 0.005), 0xfff4b8); for (const [x, y, s] of [[-0.14, 0.18, 0.014], [0.145, 0.2, 0.011], [0.14, 0.07, 0.009]]) star(T, mat(x, y, 0.03), s, 0xfff6c8, 0.004); face(T, mat(0, 0.066, 0.092, 0.2), 0.95); T.glow = 0xcfe0ff; },
  dot_stone(T) { rock(T, mat(0, 0.09, 0), [0.135, 0.092, 0.105], 6, 0xb8aa98); const cs = [0x7a6656, 0xfaf4e8, 0xd89a78]; for (let i = 0; i < 40; i++) { const y = 1 - ((i + 0.5) / 40) * 1.5; const q = Math.sqrt(1 - y * y); const a = i * 2.4; const [x, z] = [Math.sin(a) * q, Math.cos(a) * q]; if (z > 0.72 && Math.abs(x) < 0.42 && y < 0.4) continue; ball(T, mat(x * 0.134, 0.09 + y * 0.09, z * 0.104), 0.009 + hash(i) * 0.008, cs[i % 3], 0, 0, 0, 1, 0.55 + Math.abs(q) * 0.45, 0.6, LOW); } face(T, mat(0, 0.085, 0.112, -0.04), 1.25); },
  star_stone(T) { paint(T, mat(0, 0.13, 0, -0.12, 0.1), puffy(starS(0.105, 0.55), 0.024, 0.026), (x, y) => mix(0xd0b878, 0xfff0c0, smooth(-0.1, 0.12, y))); for (let i = 0; i < 12; i++) { const a = hash(i, 3) * TAU; const r = 0.055 + hash(i, 6) * 0.02; ball(T, mat(0, 0.13, 0, -0.12, 0.1), 0.0045, 0xb89a5a, Math.cos(a) * r, Math.sin(a) * r, 0.041, 1, 1, 0.4, LOW); } face(T, mat(0, 0.128, 0.045, -0.12, 0.1), 1.2); },
  purple_quartz(T) {
    const M = mat(0, 0.125, 0, -0.2);
    const g = new THREE.SphereGeometry(0.135, 26, 12, 0, TAU, 0.95, Math.PI - 0.95).rotateX(Math.PI / 2).scale(1.05, 0.9, 0.85);
    paint(T, M, g, (x, y, z) => mix(0x8a8078, 0xb0a698, hash(Math.round(x * 50), Math.round(y * 50))));
    geo(T, M.clone().multiply(mat(0, 0, 0.066)), new THREE.TorusGeometry(0.106, 0.013, 7, 30).scale(1.05, 0.9, 1), 0xf0e8f8);
    for (let i = 0; i < 30; i++) { const r = Math.sqrt((i + 0.3) / 30) * 0.09; const a = i * 2.4; const h = 0.055 + hash(i, 4) * 0.045 - r * 0.2; crystal(T, M.clone().multiply(mat(Math.cos(a) * r, Math.sin(a) * r * 0.86, -0.012, Math.PI / 2 - Math.sin(a) * r * -3.4, 0, 0)).multiply(mat(0, 0, 0, 0, 0, Math.cos(a) * r * 3.4)), 0.015 + hash(i, 8) * 0.006, h, 0x6a3ab8, i % 3 ? 0xc8a0ff : 0xf0dcff); }
  },
  ice_crystal(T, g) { paint(T, mat(0, -0.004, 0), new THREE.SphereGeometry(1, 24, 8, 0, TAU, 0, Math.PI / 2).scale(0.17, 0.045, 0.13), () => C(0xf4faff)); for (const [x, z, r, h, rx, rz] of [[0, 0, 0.045, 0.24, 0, -0.06], [-0.068, 0.015, 0.034, 0.17, 0.1, 0.42], [0.066, 0.02, 0.034, 0.18, 0.1, -0.4], [0.0, 0.06, 0.028, 0.11, 0.45, 0.1]]) crystal(g, mat(x, 0.02, z, rx, 0.3, rz), r, h, 0x8ad0ff, 0xf0fcff); for (const [x, y, z] of [[-0.12, 0.2, 0.04], [0.13, 0.22, 0.03], [0.04, 0.275, 0.03]]) for (let i = 0; i < 3; i++) T.tube(T3([[-0.015, 0, 0], [0.015, 0, 0]], mat(x, y, z, 0, 0, (i * Math.PI) / 3)), 0.0022, 0xffffff, 1); face(T, mat(0, 0.032, 0.129, -0.7), 0.9); },
  // ---------- 🐚 貝殼 ----------
  clam_shell(T) { bed(T); for (const [x, z, y, rx, ry, s] of [[-0.045, 0.0, 0.028, -0.95, -0.3, 1], [0.085, 0.06, 0.022, -1.15, 0.7, 0.68]]) valve(T, mat(x, y - 0.02, z + 0.05, rx, ry, 0, s), { R: 0.155, open: 1.3, cup: 0.36, wide: 1.1, cOut: (u) => mix(0x4a3c2c, 0xb09a70, u * 0.8).lerp(C(0x2c2218), Math.max(0, Math.sin(u * 42)) * 0.5), cIn: () => C(0xf4ecf8) }); },
  snail_shell(T) { bed(T); const O = whorl(T, mat(0, 0.075, 0, 0.2, 0, 0.75, 1.05), { turns: 4.5, r1: 0.06, R1: 0.05, H: 0.165, c: (u, b) => mix(0x6a5a3e, 0xb8a478, 0.4 + Math.sin(b) * 0.4).lerp(C(0x4a3c28), Math.abs(Math.sin(u * 60)) ** 8 * 0.4) }); ball(T, O, 0.05, 0x3a2e20, 0, 0, 0.004, 1, 1, 0.12); },
  driftwood(T) { const c = (k) => mix(0xa08870, 0xd8c8b0, k).getHex(); T.tube([[-0.19, 0.04, 0.02], [-0.06, 0.055, 0], [0.07, 0.05, 0.02], [0.19, 0.075, -0.01]], 0.036, c(0.55), 14); T.tube([[0.0, 0.06, 0], [0.04, 0.13, -0.01], [0.03, 0.19, 0]], 0.0165, c(0.7), 8); T.tube([[-0.09, 0.06, 0], [-0.13, 0.12, 0.02], [-0.19, 0.14, 0.03]], 0.013, c(0.8), 8); T.tube([[0.11, 0.05, 0.03], [0.16, 0.03, 0.08], [0.2, 0.025, 0.09]], 0.012, c(0.75), 6); for (const [x, y, z, r, k] of [[-0.19, 0.04, 0.02, 0.036, 0.9], [0.19, 0.075, -0.01, 0.036, 0.9], [0.03, 0.19, 0, 0.0165, 1], [-0.19, 0.14, 0.03, 0.013, 1]]) ball(T, mat(x, y, z), r, c(k)); for (const [x, y] of [[-0.11, 0.065], [0.09, 0.07]]) geo(T, mat(x, y - 0.01, 0.036, 0, 0, 0), new THREE.TorusGeometry(0.0115, 0.0036, 5, 14).scale(1.3, 0.9, 1), 0x7a6450); for (const [x0, x1, y, z] of [[-0.05, 0.05, 0.07, 0.03], [-0.03, 0.08, 0.045, 0.045], [-0.17, -0.13, 0.05, 0.046]]) T.tube([[x0, y, z], [(x0 + x1) / 2, y - 0.004, z + 0.003], [x1, y, z + 0.002]], 0.0026, 0x8a7258, 6); face(T, mat(0.025, 0.053, 0.0465), 1.0); },
  fan_shell(T) { valve(T, mat(0, 0.02, 0, -0.22), { R: 0.225, open: 1.0, rib: 9, amp: 0.1, edge: 0.05, cup: 0.3, cOut: (u, v, w) => mix(0xd8a078, 0xfff0dc, u * 0.55 + w * 0.22 + 0.15).lerp(C(0xc07a58), Math.max(0, Math.sin(u * 19)) ** 3 * 0.4), cIn: () => C(0xfff4ea) }); for (const s of [-1, 1]) blade(T, mat(0, 0.022, 0.012, 0, 0).multiply(mat(0, 0, 0, 0, s * 1.57)), { len: 0.06, w: 0.05, prof: 'point', c1: 0xe0b088, c2: 0xf8e0c8, nl: 4 }); face(T, mat(0, 0.12, 0.092, -0.3), 1.45); },
  pink_shell(T) { bed(T); const o = { R: 0.165, open: 1.2, rib: 0, cup: 0.32, wide: 1.05, cOut: (u) => mix(0xf08aa8, 0xffe0ea, u).lerp(C(0xe87a9a), Math.max(0, Math.sin(u * 26)) * 0.35), cIn: (u, v) => mix(0xffb8d0, 0xfff4fa, Math.sin(u * 5 + v * 2) * 0.5 + 0.5) }; valve(T, mat(0, 0.06, -0.06, -0.35, Math.PI), o); valve(T, mat(0, 0.062, -0.05, 1.35, Math.PI, Math.PI), o); ball(T, mat(0.05, 0.17, -0.07), 0.0095, 0xffffff, 0, 0, 0, 1.6, 0.8, 0.5, LOW); },
  pearl_mussel(T) { bed(T); const o = { R: 0.185, open: 1.15, cup: 0.3, wide: 1.18, cOut: (u) => mix(0x2c3040, 0x5a6070, u).lerp(C(0x1a1c28), Math.max(0, Math.sin(u * 34)) * 0.5), cIn: (u, v) => mix(0xe8e0f4, rainbow(u * 0.8 + v * 0.3), 0.4) }; valve(T, mat(0, 0.066, -0.075, -0.4, Math.PI), o); valve(T, mat(0, 0.068, -0.07, 1.42, Math.PI, Math.PI), o); ball(T, mat(), 1, 0xf4c8c8, 0, 0.062, 0.035, 0.1, 0.018, 0.062); ball(T, mat(), 0.042, 0xfffaf4, 0, 0.108, 0.035); ball(T, mat(), 0.01, 0xffffff, -0.015, 0.128, 0.068, 1, 1, 0.6, LOW); face(T, mat(0, 0.102, 0.077), 1.0); T.glow = 0xfff0e0; },
  crab_shell(T) { bed(T); const M = mat(0, 0.062, 0, 0.18); ball(T, M, 1, 0xd2703a, 0, 0, 0, 0.115, 0.055, 0.08); for (let i = 0; i < 7; i++) ball(T, M, 0.009, 0xf0a878, (i - 3) * 0.028, 0.036 - Math.abs(i - 3) * 0.004, 0.048 - (i % 2) * 0.03, 1, 0.6, 1, LOW); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) geo(T, M.clone().multiply(mat(s * (0.098 + i * 0.004), 0.008, 0.05 - i * 0.03, 0, 0, s * -1.5)), new THREE.ConeGeometry(0.009, 0.026, 5), 0xe08a50); T.tube([[s * 0.08, 0.055, 0.055], [s * 0.145, 0.05, 0.09], [s * 0.13, 0.05, 0.13]], 0.013, 0xc8602e, 6); ball(T, mat(s * 0.118, 0.056, 0.14), 1, 0xe08248, 0, 0, 0, 0.034, 0.021, 0.026); for (const q of [-1, 1]) T.tube([[s * 0.11, 0.056 + q * 0.008, 0.155], [s * 0.095, 0.056 + q * 0.016, 0.175], [s * 0.075, 0.056 + q * 0.005, 0.186]], 0.0075, 0xf0a070, 4); for (let i = 0; i < 3; i++) T.tube([[s * 0.095, 0.05, 0.02 - i * 0.035], [s * 0.165, 0.07 - i * 0.004, 0.02 - i * 0.05], [s * 0.2, 0.012, 0.03 - i * 0.06]], 0.0075, 0xc8602e, 6); geo(T, mat(s * 0.035, 0.082, 0.077), new THREE.TorusGeometry(0.0135, 0.004, 5, 12), 0x9a4a24); ball(T, mat(s * 0.035, 0.082, 0.076), 0.012, 0x5a2a18, 0, 0, 0, 1, 1, 0.3); } T.tube([[-0.018, 0.058, 0.0855], [0, 0.052, 0.088], [0.018, 0.058, 0.0855]], 0.0028, 0x6a2a18, 5); },
  bird_feather(T) { bed(T); feather(T, mat(-0.05, 0.05, 0.02, 0, 0, Math.PI - 0.32).multiply(mat(0, 0, 0, Math.PI / 2)), 0.27, 0.11, 0xffffff, 0xd8d4cc, 0x8a94a4); feather(T, mat(0.03, 0.045, 0.05, 0, 0, Math.PI - 1.0, 0.62).multiply(mat(0, 0, 0, Math.PI / 2)), 0.25, 0.1, 0xf4f0e8, 0xc8d0d8, 0x7a8a9a); },
  reed(T) { for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 0.012 * Math.sqrt(i); const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; const k = 1 + r * 2; const [tx, tz] = [x * 5.2, z * 3.4]; const h = 0.27 + hash(i, 3) * 0.07; stem(T, [[x * 1.8, 0, z * 1.8], [x, 0.1, z], [tx * 0.6, h * 0.8, tz * 0.6], [tx, h, tz]], 0.0048, i % 2 ? 0xc8b07a : 0xa8a860, 8); for (let j = 0; j < 15; j++) { const u = j / 15; const b = j * 2.4; blade(T, mat(tx * (1 + u * 0.4), h - 0.02 + u * 0.085, tz * (1 + u * 0.4), 0, b).multiply(mat(0, 0, 0, -0.95)), { len: 0.04 * (1 - u * 0.4), w: 0.013, prof: 'lance', c1: 0xc8a068, c2: 0xf4e0b8, nl: 2, nw: 2 }); } void k; } for (const s of [-1, 1]) blade(T, mat(0, 0.06, 0, 0, s * 1.3).multiply(mat(0, 0, 0, -0.95)), { len: 0.2, w: 0.022, prof: 'strap', c1: 0x7aa04a, c2: 0xc8d080, bend: -0.5, nl: 8, nw: 2 }); for (let i = 0; i < 3; i++) geo(T, mat(0, 0.092 + i * 0.009, 0, Math.PI / 2), new THREE.TorusGeometry(0.034, 0.0055, 5, 18), 0xe0c090); for (const s of [-1, 1]) geo(T, mat(s * 0.017, 0.104, 0.042, 0, 0, s * 0.4), new THREE.TorusGeometry(0.0135, 0.0042, 5, 12).scale(1.2, 0.8, 1), 0xe0c090); },
  spiral_shell(T) { bed(T); const O = whorl(T, mat(-0.045, 0.045, 0.02, 0.1, 0.1, -0.78, 1), { turns: 7, r1: 0.044, R1: 0.03, H: 0.26, c: (u, b) => mix(0xe8b888, 0xfff6e8, 0.5 + Math.sin(b) * 0.5).lerp(C(0xf0a0a0), Math.max(0, Math.cos(b * 2)) ** 6 * 0.35) }); ball(T, O, 0.036, 0xffdcc8, 0, 0, 0.004, 1, 1, 0.12); },
  heart_drift(T) { const P = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; P.push([0.0092 * 16 * Math.sin(a) ** 3 * 0.98, 0.135 + 0.0092 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.95, Math.sin(a * 3) * 0.006]); } T.tube(P, 0.0195, 0xb89a7a, 54); T.tube(P.map(([x, y, z]) => [x * 0.93, 0.135 + (y - 0.135) * 0.93, z + 0.0125]), 0.0085, 0xd8c0a0, 54); T.tube([[0.1, 0.23, 0], [0.14, 0.26, 0], [0.155, 0.3, 0]], 0.0085, 0xa88a6a, 5); blade(T, mat(0.155, 0.295, 0, 0, 1.2).multiply(mat(0, 0, 0, -0.5)), { len: 0.05, w: 0.03, c1: 0x6ab04a, c2: 0xb0e080, nl: 5 }); for (const [x, y] of [[-0.128, 0.19], [0.075, 0.08]]) geo(T, mat(x, y, 0.02), new THREE.TorusGeometry(0.008, 0.0026, 5, 10), 0x7a5c40); T.tube([[-0.06, 0.02, 0.02], [-0.1, 0.012, 0.05]], 0.0085, 0xc8b090, 3); },
  rainbow_shell(T) { valve(T, mat(0, 0.03, 0.02, -0.28, Math.PI), { R: 0.235, open: 1.12, rib: 0, cup: 0.32, wide: 1.1, cOut: (u) => mix(0x6a7a8a, 0xb8c4d0, u), cIn: (u, v) => rainbow(u * 1.5 + v * 0.35 + 0.1).lerp(C(0xffffff), 0.22 + 0.25 * Math.max(0, Math.sin(u * 22 + v * 4))) }); bed(T, 0xe8d4a8, 0.15); for (const [x, y, s] of [[-0.18, 0.2, 0.013], [0.17, 0.24, 0.016]]) star(T, mat(x, y, 0.02), s, 0xffffff, 0.003); face(T, mat(0, 0.125, -0.012, -0.2), 1.4); T.glow = 0xe8e0ff; },
  film_shell(T) { valve(T, mat(-0.02, 0.02, -0.01, -0.22), { R: 0.205, open: 1.0, rib: 7, amp: 0.09, edge: 0.04, cup: 0.3, cOut: (u, v, w) => (u > 0.8 && u < 0.93 && w < 0.2 ? C(0xfaf4e4) : mix(0x2c2c34, 0x6a6a78, u * 0.5 + w * 0.2)), cIn: () => C(0xd8d8e0) }); const P = []; for (let i = 0; i <= 16; i++) P.push([-0.08 + i * 0.0185, 0.022 + Math.abs(Math.sin(i * 0.42)) * 0.035, 0.105 + Math.sin(i * 0.3) * 0.012]); for (let i = 0; i < 16; i++) { const [a, b] = [P[i], P[i + 1]]; const M = mat((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); geo(T, M, new THREE.BoxGeometry(0.022, 0.004, 0.066), 0x2a2a32); if (i % 2) geo(T, M.clone().multiply(mat(0, 0.0025, 0)), new THREE.BoxGeometry(0.0165, 0.002, 0.034), [0xffd08a, 0xff9a9a, 0x9ad0ff, 0xb0e8a0][(i >> 1) % 4]); for (const s of [-1, 1]) geo(T, M.clone().multiply(mat(0, 0.0025, s * 0.026)), new THREE.BoxGeometry(0.0078, 0.002, 0.0065), 0xfaf4e4); } face(T, mat(-0.02, 0.115, 0.075, -0.3), 1.35); },
  hermit_shell(T) { bed(T); const O = whorl(T, mat(0.02, 0.078, 0, 0.25, 0.2, 0.45, 1.1), { turns: 3.3, r1: 0.075, R1: 0.055, H: 0.12, knob: 0.18, c: (u, b, a) => (Math.sin(a * 5) > 0.35 ? mix(0xd87a48, 0xf0a070, Math.sin(b) * 0.5 + 0.5) : mix(0xe8b88a, 0xfff0dc, Math.sin(b) * 0.5 + 0.5)) }); ball(T, O, 0.062, 0x6a3a28, 0, 0, 0.006, 1, 1, 0.14); geo(T, O.clone().multiply(mat(0, 0, 0.004)), new THREE.TorusGeometry(0.07, 0.0085, 6, 20), 0xfff0e0); for (const [x, z] of [[-0.13, 0.08], [-0.16, 0.05], [-0.1, 0.11]]) ball(T, mat(x, 0.018, z), 0.0065, 0xb89a70, 0, 0, 0, 1.5, 0.5, 1, LOW); },
  boat_drift(T) { const g = new THREE.SphereGeometry(1, 22, 10, 0, TAU, Math.PI / 2, Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, x * 0.175, y * 0.068 + x * x * 0.03, z * 0.07 * (1 - Math.abs(x) ** 3 * 0.55)); } g.computeVertexNormals(); paint(T, mat(0, 0.085, 0, 0.1), g, (x, y) => mix(0x7a5c40, 0xb89870, Math.sin(y * 260) * 0.25 + 0.45)); paint(T, mat(0, 0.082, 0, 0.1), new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2).scale(0.155, 1, 0.054), () => C(0x6a4c34)); T.tube([[-0.01, 0.06, 0], [-0.005, 0.18, 0], [0, 0.31, 0]], 0.0075, 0x9a7a5a, 5); blade(T, mat(0.004, 0.1, 0, 0, 0, 0).multiply(mat(0, 0, 0, -Math.PI / 2, 0, 0)).multiply(mat(0, 0, 0, 0, 0, 0)), { len: 0.19, w: 0.17, prof: 'point', c1: 0x7ab84a, c2: 0xc0e880, mid: 0xe8f8c0, cup: 0.2, nl: 12 }); for (const [x, k] of [[-0.12, 1], [0.13, 0.8]]) T.tube([[x - 0.05, 0.01, 0.08], [x, 0.016 * k, 0.085], [x + 0.05, 0.01, 0.08]], 0.005, 0xb8e0f0, 6); face(T, mat(0.0, 0.055, 0.072, 0.35), 1.05); },
  gold_conch(T) { bed(T); const O = whorl(T, mat(0.0, 0.088, -0.01, 0.2, 0.35, -0.5, 1.05), { turns: 4, r1: 0.07, R1: 0.05, H: 0.17, knob: 0.5, c: (u, b) => mix(0xd8961a, 0xfff0a0, Math.sin(b) * 0.5 + 0.5) }); geo(T, O.clone().multiply(mat(0, 0, 0.004)), new THREE.TorusGeometry(0.066, 0.011, 7, 22), 0xffe89a); ball(T, O, 0.062, 0xffb8a0, 0, 0, 0.006, 1, 1, 0.12); for (const [x, y, z, s] of [[-0.15, 0.2, 0.05, 0.016], [0.16, 0.22, 0.04, 0.02], [0.15, 0.07, 0.1, 0.012]]) star(T, mat(x, y, z), s, 0xfff6c0, 0.004); T.glow = 0xffd86a; },
  // ---------- ✨ 寶藏 ----------
  meteor_shard(T) { const g = new THREE.IcosahedronGeometry(1, 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const h = 1 + 0.13 * Math.sin(x * 6 + z * 4) * Math.cos(y * 5); q.setXYZ(i, x * 0.12 * h, y * 0.105 * h, z * 0.095 * h); } paint(T, mat(0, 0.1, 0, 0, 0.2), g, (x, y, z) => (Math.abs(Math.sin(x * 34 + y * 22) + Math.cos(z * 30 - y * 20)) < 0.27 ? C(0xa8f0ff) : mix(0x3a4468, 0x6a7aa8, smooth(-0.1, 0.1, y))), true); for (const [x, z, rx, rz, h] of [[0.05, 0.03, 0.2, -0.45, 0.14], [0.0, 0.0, 0, 0.05, 0.17], [-0.05, 0.03, 0.2, 0.5, 0.12]]) crystal(T, mat(x, 0.13, z, rx, 0.2, rz), 0.024, h, 0x6ad0ff, 0xf0fdff); for (let i = 0; i < 6; i++) star(T, mat(-0.13 - i * 0.012 + (i % 2) * 0.03, 0.17 + i * 0.026, 0.02), 0.017 - i * 0.0018, i % 2 ? 0xfff2a8 : 0xd8f4ff, 0.004); face(T, mat(0, 0.085, 0.1, -0.02), 1.15); T.glow = 0xbfe0ff; },
  star_sand(T, g) { const M = mat(0, 0, 0); jar(g, M, 0.082, 0.19, 0.04); for (const [y, h, c] of [[0.012, 0.03, 0x8a7ad8], [0.042, 0.026, 0xf0a0c8], [0.068, 0.03, 0xffd88a], [0.098, 0.016, 0xfff4d0]]) geo(T, M.clone().multiply(mat(0, y + h / 2, 0)), new THREE.CylinderGeometry(0.0745, 0.0745, h, 24), c); for (let i = 0; i < 12; i++) { const a = i * 2.4; const r = 0.018 * Math.sqrt(i); star(T, mat(Math.cos(a) * r, 0.118 + (i % 3) * 0.01, Math.sin(a) * r, i, i * 2), 0.0125, i % 2 ? 0xffe07a : 0xffffff, 0.003); } cork(T, M, 0.04, 0.222); for (const y of [0.2, 0.206]) geo(T, M.clone().multiply(mat(0, y, 0, Math.PI / 2)), new THREE.TorusGeometry(0.044, 0.004, 5, 20), 0xd8b080); star(T, mat(0.025, 0.175, 0.088, 0, 0.2), 0.024, 0xffc83a); stem(T, [[0.02, 0.2, 0.045], [0.03, 0.198, 0.07], [0.026, 0.19, 0.086]], 0.0024, 0xd8b080, 4); T.glow = 0xffe08a; },
  moon_feather(T) { feather(T, mat(-0.1, 0.05, 0.02, 0, 0, Math.PI - 0.38).multiply(mat(0, 0, 0, Math.PI / 2)), 0.31, 0.125, 0xffffff, 0xb8ccff, 0x8aa8f8); geo(T, mat(0.105, 0.075, 0.07, 0, 0, 0.4), moonGeo(0.05, 0.012), 0xfff0a0); face(T, mat(0.078, 0.066, 0.083), 0.7); for (const [x, y, s] of [[-0.13, 0.19, 0.016], [-0.08, 0.28, 0.011], [0.17, 0.2, 0.013]]) star(T, mat(x, y, 0.03), s, 0xfff6c8, 0.004); T.glow = 0xc8d8ff; },
  fire_amber(T, g) { const s = lathe([[0.0005, -0.1], [0.06, -0.085], [0.1, -0.03], [0.088, 0.035], [0.045, 0.09], [0.0005, 0.135]], 24, 22).scale(1, 1, 0.72); paint(g, mat(0, 0.105, 0), s, (x, y) => mix(0xf07a1a, 0xffd878, smooth(-0.1, 0.12, y))); const F = (k, c, y) => geo(T, mat(0, y, 0.0), lathe([[0.0005, -0.03], [0.024, -0.02], [0.028, 0.0], [0.014, 0.03], [0.0005, 0.06]], 12, 12).scale(k, k * 1.15, k * 0.7), c); F(1.25, 0xff5a2a, 0.09); F(0.75, 0xffe87a, 0.085); geo(T, mat(0, 0.236, 0, 0, 0), new THREE.TorusGeometry(0.013, 0.0045, 6, 16), 0xd8a848); T.tube([[-0.0, 0.246, 0], [-0.07, 0.275, -0.01], [-0.12, 0.21, -0.02], [-0.135, 0.08, -0.01], [-0.11, 0.01, 0.03]], 0.0045, 0x8a5a34, 14); ball(T, mat(-0.04, 0.15, 0.06), 0.012, 0xffffff, 0, 0, 0, 0.7, 1.7, 0.4, LOW); face(T, mat(0, 0.055, 0.073, 0.1), 1.1); T.glow = 0xffa040; },
  old_coin(T) { const coin = (M, big) => { geo(T, M, new THREE.CylinderGeometry(0.1, 0.1, 0.022, 34).rotateX(Math.PI / 2), 0xb08840); for (const s of [1, -1]) geo(T, M.clone().multiply(mat(0, 0, s * 0.011)), new THREE.TorusGeometry(0.092, 0.0085, 6, 34), 0xe0b860); if (!big) return; for (const [y, w] of [[-0.02, 0.05], [0.008, 0.04], [0.034, 0.028]]) { const S = new THREE.Shape(); S.moveTo(-w, 0); S.lineTo(w, 0); S.lineTo(0, 0.04); geo(T, M.clone().multiply(mat(0, y, 0.0105)), new THREE.ExtrudeGeometry(S, { depth: 0.005, bevelEnabled: false }), 0xe8c878); } geo(T, M.clone().multiply(mat(0, -0.031, 0.013)), new THREE.BoxGeometry(0.014, 0.024, 0.005), 0xe8c878); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ball(T, M, 0.0044, 0xe8c878, Math.cos(a) * 0.078, Math.sin(a) * 0.078, 0.0115, 1, 1, 0.6, LOW); } for (const [x, y, r] of [[-0.055, -0.045, 0.014], [0.06, 0.03, 0.011]]) ball(T, M, r, 0x6aa890, x, y, 0.0115, 1.3, 0.9, 0.18, LOW); }; coin(mat(0, 0.115, 0, -0.18, 0.22), true); coin(mat(0.09, 0.013, 0.09, Math.PI / 2, 0, 0, 0.75)); coin(mat(-0.1, 0.012, 0.07, Math.PI / 2 - 0.05, 0, 0, 0.66)); coin(mat(0.1, 0.031, 0.08, Math.PI / 2 + 0.12, 0, 0, 0.7)); },
  paper_crane(T) { const tri = (pts, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); geo(T, mat(0, 0.03, 0, 0, -0.5), g, c); }; const [N, S, U, L, R0, B] = [[0.09, 0.05, 0], [-0.09, 0.05, 0], [0, 0.13, 0], [0, 0.05, 0.045], [0, 0.05, -0.045], [0, 0.0, 0]]; for (const [m, s] of [[L, 1], [R0, -1]]) { tri([N, U, m], 0xffffff); tri([U, S, m], 0xe8ecf8); tri([N, m, B], 0xdce2f2); tri([m, S, B], 0xd0d8ec); const W = [-0.03, 0.215, s * 0.18]; tri([[0.05, 0.085, s * 0.012], W, [0, 0.12, s * 0.004]], 0xffffff); tri([[0, 0.12, s * 0.004], W, [-0.055, 0.082, s * 0.012]], 0xffe0ea); tri([[0.05, 0.08, s * 0.02], [-0.055, 0.078, s * 0.02], W], 0xf4f4fc); } for (const s of [1, -1]) { tri([[0.075, 0.045, s * 0.008], [0.165, 0.2, 0], [0.05, 0.075, s * 0.008]], 0xf8f8ff); tri([[-0.075, 0.045, s * 0.008], [-0.185, 0.18, 0], [-0.05, 0.075, s * 0.008]], 0xf0f2fc); } tri([[0.165, 0.2, 0], [0.148, 0.168, 0.007], [0.215, 0.165, 0]], 0xff9ab0); tri([[0.165, 0.2, 0], [0.148, 0.168, -0.007], [0.215, 0.165, 0]], 0xff9ab0); for (const [x, y, z] of [[0.02, 0.02, 0.13], [-0.13, 0.05, 0.08]]) star(T, mat(x, y, z), 0.016, 0xffe07a, 0.004); for (const s of [1, -1]) ball(T, mat(0, 0.03, 0, 0, -0.5), 0.0052, 0x2a2a3a, 0.158, 0.18, s * 0.006, 1, 1, 0.6, LOW); },
  glow_crystal(T) { rock(T, mat(0, 0.025, 0), [0.13, 0.04, 0.1], 6, 0x4a5a68, 0.1, 18); for (const [x, z, r, h, rx, rz] of [[0, 0, 0.05, 0.27, 0, 0.05], [-0.068, 0.02, 0.036, 0.17, 0.12, 0.42], [0.066, 0.015, 0.038, 0.19, 0.08, -0.38], [0.022, 0.06, 0.028, 0.12, 0.45, -0.12], [-0.04, 0.062, 0.021, 0.08, 0.5, 0.3]]) crystal(T, mat(x, 0.025, z, rx, 0.25, rz), r, h, 0x2ac8b0, 0xe0fff8); for (const [x, y, z] of [[-0.12, 0.2, 0.05], [0.13, 0.23, 0.04], [0.1, 0.1, 0.1], [-0.02, 0.3, 0.03]]) ball(T, mat(x, y, z), 0.0065, 0xd8fff4, 0, 0, 0, 1, 1, 1, LOW); T.glow = 0x9ff0e0; },
  fox_mask(T) { const M = mat(0, 0.125, 0, -0.12, 0.15); const g = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const w = y < 0 ? 1 + y * 0.42 : 1; const sn = Math.exp(-((x / 0.32) ** 2) - ((y + 0.32) / 0.3) ** 2) * 0.42 * z; q.setXYZ(i, x * 0.12 * w, y * 0.112, (z + sn) * 0.062); } g.computeVertexNormals(); paint(T, M, g, (x, y, z) => (y < -0.012 - Math.abs(x) * -0.28 && y < 0.03 ? C(0xfffaf0) : mix(0xe07428, 0xffa050, smooth(-0.05, 0.1, y)))); for (const s of [-1, 1]) { const E = M.clone().multiply(mat(s * 0.074, 0.075, 0.008, 0, 0, s * -0.32)); geo(T, E, new THREE.ConeGeometry(0.042, 0.105, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.42).translate(0, 0.04, 0), 0xf08a3c); geo(T, E.clone().multiply(mat(0, 0.0, 0.0085)), new THREE.ConeGeometry(0.024, 0.066, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.42).translate(0, 0.034, 0), 0xffe4d8); T.tube(T3([[s * 0.022, 0.012, 0.0655], [s * 0.046, 0.026, 0.057], [s * 0.072, 0.034, 0.043]], M), 0.0052, 0x2a1a14, 8); for (const [y0, a] of [[-0.022, 0], [-0.038, 0.12]]) T.tube(T3([[s * 0.055, y0, 0.047], [s * 0.075, y0 + 0.004 + a * 0.05, 0.036], [s * 0.09, y0 + 0.012, 0.024]], M), 0.0035, 0xd8303a, 5); T.tube(T3([[s * 0.108, 0.0, 0.006], [s * 0.15, -0.03, 0.02], [s * 0.145, -0.1, 0.03]], M), 0.0042, 0xd8303a, 8); ball(T, M, 0.0085, 0xffd24a, s * 0.145, -0.104, 0.03); } ball(T, M, 0.013, 0x2a1a14, 0, -0.028, 0.0905, 1.2, 0.85, 0.8); geo(T, M.clone().multiply(mat(0, 0.062, 0.0535, -0.45)), new THREE.SphereGeometry(1, 10, 6).scale(0.0085, 0.02, 0.004), 0xd8303a); T.tube(T3([[-0.022, -0.046, 0.078], [-0.008, -0.053, 0.083], [0.008, -0.053, 0.083], [0.022, -0.046, 0.078]].map(([x, y, z]) => [x, y - 0.004, z]), M), 0.0028, 0x6a2a1a, 6); },
  firefly_jar(T, g) { jar(g, mat(), 0.088, 0.18, 0.058); geo(T, mat(0, 0.008, 0), new THREE.CylinderGeometry(0.081, 0.078, 0.012, 22), 0x6a9a4a); for (let i = 0; i < 9; i++) { const a = i * 2.4; blade(T, mat(Math.cos(a) * 0.04, 0.012, Math.sin(a) * 0.04, 0, a).multiply(mat(0, 0, 0, -1.25)), { len: 0.06 + hash(i) * 0.03, w: 0.011, prof: 'lance', c1: 0x5a9a4a, c2: 0xb0e070, nl: 4, nw: 2 }); } for (const [x, y, z] of [[-0.03, 0.09, 0.03], [0.035, 0.125, 0.015], [0.0, 0.15, -0.02], [0.03, 0.065, 0.035], [-0.045, 0.14, 0]]) { ball(T, mat(x, y, z), 0.0115, 0xf0ff8a, 0, -0.006, 0); ball(T, mat(x, y, z), 0.0085, 0x3a3428, 0, 0.006, 0); for (const s of [-1, 1]) ball(T, mat(x, y, z), 0.009, 0xffffff, s * 0.01, 0.008, -0.002, 1, 0.5, 0.7, LOW); } geo(T, mat(0, 0.205, 0), new THREE.CylinderGeometry(0.063, 0.066, 0.03, 20), 0xe8a060); geo(T, mat(0, 0.192, 0), new THREE.CylinderGeometry(0.064, 0.086, 0.018, 20, 1, true), 0xf0b878); for (let i = 0; i < 12; i++) { const a = i * 0.524; ball(T, mat(Math.cos(a) * 0.052, 0.221, Math.sin(a) * 0.052), 0.0062, 0xfff0d8, 0, 0, 0, 1, 0.5, 1, LOW); } geo(T, mat(0, 0.196, 0, Math.PI / 2), new THREE.TorusGeometry(0.066, 0.0046, 5, 24), 0xd84a4a); T.glow = 0xd8ff8a; },
  old_compass(T) { const M = mat(0, 0.108, 0, -0.35, 0.12); geo(T, M, new THREE.CylinderGeometry(0.105, 0.105, 0.032, 34).rotateX(Math.PI / 2), 0xb08838); geo(T, M.clone().multiply(mat(0, 0, 0.0165)), new THREE.TorusGeometry(0.099, 0.0105, 7, 36), 0xe8c060); geo(T, M.clone().multiply(mat(0, 0, 0.0168)), new THREE.CircleGeometry(0.092, 32), 0xfff4dc); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; geo(T, M.clone().multiply(mat(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.0175, 0, 0, a)), new THREE.BoxGeometry(i % 4 ? 0.009 : 0.017, i % 4 ? 0.0024 : 0.0048, 0.002), 0x7a5a34); } geo(T, M.clone().multiply(mat(0, 0, 0.0178)), new THREE.ShapeGeometry(starS(0.06, 0.28, 4)), 0xf0d8a8); for (const [s, c] of [[1, 0xe0403a], [-1, 0x4a6aa8]]) { const S = new THREE.Shape(); S.moveTo(-0.0125, 0); S.lineTo(0.0125, 0); S.lineTo(0, 0.068 * s); geo(T, M.clone().multiply(mat(0, 0, 0.021, 0, 0, -0.5)), new THREE.ExtrudeGeometry(S, { depth: 0.004, bevelEnabled: false }), c); } ball(T, M, 0.0098, 0xe8c060, 0, 0, 0.026); geo(T, M.clone().multiply(mat(0, 0.125, 0)), new THREE.TorusGeometry(0.017, 0.0055, 6, 18), 0xe8c060); geo(T, M.clone().multiply(mat(0, 0.108, 0)), new THREE.CylinderGeometry(0.0105, 0.0125, 0.02, 10), 0xb08838); T.tube(T3([[0.012, 0.138, 0], [0.09, 0.15, -0.01], [0.15, 0.06, 0.01], [0.145, -0.06, 0.06]], M), 0.0042, 0xd8b058, 14); },
  star_map(T) { const M = mat(0, 0.12, 0, -0.35, 0.1); const g = new THREE.PlaneGeometry(0.27, 0.19, 18, 4); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.cos(q.getX(i) * 9) * -0.008 + 0.006); g.computeVertexNormals(); paint(T, M, g, (x, y) => (Math.abs(x) > 0.124 || Math.abs(y) > 0.08 ? C(0xe8c890) : mix(0x24306a, 0x4a5aa8, smooth(-0.1, 0.1, y)))); for (const s of [-1, 1]) { geo(T, M.clone().multiply(mat(s * 0.139, 0, 0.012)), new THREE.CylinderGeometry(0.0165, 0.0165, 0.2, 14), 0xf0d8a8); for (const e of [-1, 1]) ball(T, M, 0.0135, 0xb87a48, s * 0.139, e * 0.108, 0.012); } const P = [[-0.095, 0.035], [-0.055, 0.052], [-0.02, 0.03], [0.012, 0.012], [0.02, -0.035], [0.07, -0.045], [0.08, 0.0], [0.012, 0.012]]; const z = (x) => Math.cos(x * 9) * -0.008 + 0.0095; for (let i = 0; i < 7; i++) T.tube(T3([[...P[i], z(P[i][0])], [...P[i + 1], z(P[i + 1][0])]], M), 0.0018, 0xc8d8ff, 2); for (let i = 0; i < 7; i++) star(T, M.clone().multiply(mat(...P[i], z(P[i][0]))), i % 2 ? 0.01 : 0.0135, 0xffe88a, 0.002); for (let i = 0; i < 12; i++) { const [x, y] = [(hash(i, 2) - 0.5) * 0.22, (hash(i, 7) - 0.5) * 0.145]; ball(T, M, 0.0024, 0xffffff, x, y, z(x), 1, 1, 1, TINY); } geo(T, M.clone().multiply(mat(-0.078, -0.04, 0.008, 0, 0, 0.4)), moonGeo(0.02, 0.002), 0xfff0a0); T.glow = 0xbfd8ff; },
  tiny_lantern(T, g) { geo(T, mat(0, 0.016, 0), new THREE.CylinderGeometry(0.075, 0.086, 0.032, 18), 0xb8482e); geo(T, mat(0, 0.04, 0), new THREE.CylinderGeometry(0.064, 0.074, 0.018, 18), 0xd8603a); geo(g, mat(0, 0.11, 0), lathe([[0.055, -0.062], [0.073, -0.03], [0.076, 0.012], [0.052, 0.062]], 22, 12), 0xfff0c0); geo(T, mat(0, 0.095, 0), lathe([[0.0005, -0.04], [0.022, -0.026], [0.026, -0.006], [0.012, 0.024], [0.0005, 0.05]], 12, 12), 0xffb02a); geo(T, mat(0, 0.085, 0.008), lathe([[0.0005, -0.026], [0.012, -0.016], [0.013, 0], [0.0005, 0.03]], 10, 10), 0xfff6b0); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; T.tube([[Math.cos(a) * 0.066, 0.045, Math.sin(a) * 0.066], [Math.cos(a) * 0.084, 0.11, Math.sin(a) * 0.084], [Math.cos(a) * 0.058, 0.175, Math.sin(a) * 0.058]], 0.0045, 0x8a3420, 6); } geo(T, mat(0, 0.192, 0), new THREE.ConeGeometry(0.078, 0.052, 18), 0xd8603a); geo(T, mat(0, 0.171, 0), new THREE.CylinderGeometry(0.08, 0.075, 0.011, 18), 0xb8482e); ball(T, mat(0, 0.222, 0), 0.0125, 0xf0c060); T.tube([[-0.075, 0.175, 0], [-0.085, 0.24, 0], [0, 0.295, 0], [0.085, 0.24, 0], [0.075, 0.175, 0]], 0.0048, 0x6a4a3a, 16); face(T, mat(0, 0.022, 0.0875, -0.15), 0.85); T.glow = 0xffb060; },
  bottle_letter(T, g) { bed(T, 0xe8d4a8, 0.19); const M = mat(0.02, 0.068, 0.0, 0, 0.35, 1.32); geo(g, M, lathe([[0.0005, -0.14], [0.056, -0.138], [0.062, -0.11], [0.062, 0.02], [0.05, 0.055], [0.026, 0.08], [0.024, 0.13], [0.03, 0.135]], 22, 30), 0x9fe0cc); cork(T, M, 0.024, 0.138); geo(T, M.clone().multiply(mat(0, -0.045, 0, 0, 0, 0.06)), new THREE.CylinderGeometry(0.029, 0.029, 0.15, 16), 0xfff2d4); for (const y of [-0.12, 0.03]) geo(T, M.clone().multiply(mat(0.0, y, 0, Math.PI / 2)), new THREE.TorusGeometry(0.0225, 0.0075, 5, 16), 0xe8d0a0); geo(T, M.clone().multiply(mat(0, -0.045, 0, Math.PI / 2)), new THREE.TorusGeometry(0.0305, 0.0045, 5, 18), 0xe04a5a); paint(T, M.clone().multiply(mat(0.0, -0.045, 0.034)), puffy(heartS(0.0115), 0.003, 0.003), () => C(0xe04a5a)); for (const [x, z, s] of [[0.15, 0.09, 0.7], [-0.14, 0.1, 0.55]]) valve(T, mat(x, 0.014, z, -0.95, x * 3, 0, s * 0.42), { R: 0.13, rib: 6, amp: 0.1, edge: 0.05, cOut: (u) => mix(0xf0a898, 0xfff0e8, u), cIn: () => C(0xffffff) }); },
  music_box(T) { const w = 0.115; geo(T, mat(0, 0.05, 0), new THREE.BoxGeometry(w * 2, 0.088, 0.15), 0xf0a8c8); geo(T, mat(0, 0.011, 0), new THREE.BoxGeometry(w * 2 + 0.02, 0.018, 0.168), 0xfff0d8); geo(T, mat(0, 0.092, 0), new THREE.BoxGeometry(w * 2 + 0.012, 0.012, 0.16), 0xffe0a0); geo(T, mat(0, 0.099, 0), new THREE.BoxGeometry(w * 2 - 0.03, 0.004, 0.125), 0xfff4fa); geo(T, mat(0, 0.158, -0.092, -0.32), new THREE.BoxGeometry(w * 2, 0.13, 0.022), 0xf0a8c8); geo(T, mat(0, 0.16, -0.0795, -0.32), new THREE.BoxGeometry(w * 2 - 0.035, 0.1, 0.004), 0xb8dcff); geo(T, mat(0, 0.104, 0.0), new THREE.CylinderGeometry(0.042, 0.047, 0.012, 20), 0xffd878); /* 小熊在跳舞 */ const B = mat(0, 0.112, 0, 0, 0.1); geo(T, B, new THREE.ConeGeometry(0.036, 0.05, 16).translate(0, 0.028, 0), 0xff8ab0); ball(T, B, 0.0275, 0xc89068, 0, 0.069, 0); for (const s of [-1, 1]) { ball(T, B, 0.0105, 0xc89068, s * 0.021, 0.09, 0); T.tube(T3([[s * 0.012, 0.045, 0], [s * 0.034, 0.06, 0.006], [s * 0.026, 0.094 + 0.012, 0.004]], B), 0.0055, 0xc89068, 6); } ball(T, B, 0.012, 0xf4dcc0, 0, 0.062, 0.02, 1.1, 0.85, 0.7); face(T, B.clone().multiply(mat(0, 0.072, 0.0255)), 0.55); star(T, mat(0, 0.05, 0.078), 0.022, 0xffe27a, 0.004); for (const s of [-1, 1]) ball(T, mat(s * 0.07, 0.05, 0.076), 0.0085, 0xffffff, 0, 0, 0, 1, 1, 0.4, LOW); T.tube([[0.115, 0.05, 0], [0.145, 0.05, 0], [0.145, 0.078, 0]], 0.0048, 0xd8a848, 6); ball(T, mat(0.145, 0.082, 0), 0.0105, 0xffe27a); for (const [x, y, c] of [[-0.15, 0.19, 0xff8ab0], [0.16, 0.22, 0x8ab8ff], [-0.12, 0.26, 0xffc85a]]) { ball(T, mat(x, y, 0.02, 0, 0, 0.4), 0.0135, c, 0, 0, 0, 1.25, 0.9, 0.5); T.tube([[x + 0.0125, y, 0.02], [x + 0.0125, y + 0.045, 0.02], [x + 0.03, y + 0.033, 0.02]], 0.0032, c, 5); } T.glow = 0xffd0e8; },
  gold_acorn(T) {
    const M = mat(0, 0.125, 0);
    const R = (u) => 0.108 * Math.sin(Math.PI * Math.min(1, (u * 0.86 + 0.14) ** 0.72)) ** 0.8 + 0.006; // 下面胖、上面尖
    geo(T, M, lathe([0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((u) => [Math.max(0.0005, R(u) * 0.72), -0.1 + u * 0.215]), 18, 14), 0xc8861a);
    for (let r = 0; r < 10; r++) {
      const u = r / 9;
      const n = Math.max(4, Math.round(R(u) * 100));
      for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * TAU; if (Math.cos(a) > 0.7 && r > 1 && r < 5) continue; blade(T, M.clone().multiply(mat(0, -0.1 + u * 0.215, 0, 0, a)).multiply(mat(0, 0, R(u) * 0.55, -0.12 - u * 0.75)), { len: R(u) * 0.62 + 0.014, w: 0.066 * (0.55 + R(u) * 5), prof: 'round', c1: 0xc07a14, c2: 0xffe88a, cup: -0.2, bend: 0.25, nl: 5 }); }
    }
    ball(T, M, 1, 0xffd860, 0, -0.03, 0.045, 0.058, 0.048, 0.052);
    face(T, M.clone().multiply(mat(0, -0.028, 0.097)), 1.25);
    stem(T, [[0, 0.225, 0], [0.004, 0.255, 0], [0.02, 0.275, 0]], 0.008, 0x8a5a24, 4);
    for (const [x, y, q] of [[-0.14, 0.21, 0.018], [0.145, 0.18, 0.015], [0.15, 0.06, 0.012]]) star(T, mat(x, y, 0.05), q, 0xfff6c0, 0.004);
    T.glow = 0xffd24a;
  },
  snow_globe(T, g) { geo(T, mat(0, 0.026, 0), lathe([[0.0005, -0.026], [0.108, -0.026], [0.105, -0.006], [0.088, 0.012], [0.082, 0.03], [0.0005, 0.03]], 26, 20), 0x8a5a3a); geo(T, mat(0, 0.03, 0, Math.PI / 2), new THREE.TorusGeometry(0.0965, 0.0055, 5, 28), 0xe8c060); star(T, mat(0, 0.026, 0.108, -0.25), 0.017, 0xffe27a, 0.004); geo(g, mat(0, 0.146, 0), new THREE.SphereGeometry(0.104, 28, 18, 0, TAU, 0, 2.55), 0xe0f4ff); paint(T, mat(0, 0.07, 0), new THREE.SphereGeometry(1, 24, 6, 0, TAU, 0, Math.PI / 2).scale(0.082, 0.024, 0.082), () => C(0xffffff)); /* 小帳篷、小樹 */ geo(T, mat(-0.02, 0.118, 0.012, 0, 0.6), new THREE.ConeGeometry(0.043, 0.062, 4), 0xf0803c); { const S = new THREE.Shape(); S.moveTo(-0.0135, 0); S.lineTo(0.0135, 0); S.lineTo(0, 0.036); geo(T, mat(-0.0035, 0.089, 0.0335, -0.42, 0.6 - Math.PI / 4 + 0.35), new THREE.ShapeGeometry(S), 0xffe8a0); } for (const [x, z, k] of [[0.04, -0.012, 1], [0.022, -0.045, 0.75]]) { for (let i = 0; i < 3; i++) geo(T, mat(x, 0.098 + i * 0.024 * k, z), new THREE.ConeGeometry((0.032 - i * 0.008) * k, 0.036 * k, 10), i === 2 ? 0xf0fff4 : 0x3f8a54); } for (let i = 0; i < 22; i++) { const a = i * 2.4; const y = 0.1 + hash(i, 3) * 0.12; const r = 0.08 * Math.sqrt(hash(i, 5)) * Math.sqrt(Math.max(0.1, 1 - ((y - 0.146) / 0.1) ** 2)); ball(T, mat(Math.cos(a) * r, y, Math.sin(a) * r), 0.0038, 0xffffff, 0, 0, 0, 1, 1, 1, TINY); } ball(T, mat(-0.048, 0.2, 0.072), 0.012, 0xffffff, 0, 0, 0, 0.8, 1.6, 0.4, LOW); T.glow = 0xe0f4ff; },
};
/** 玻璃瓶 */
function jar(g, M, R, H, neck) {
  geo(g, M, lathe([[0.0005, 0.002], [R * 0.93, 0.002], [R, 0.018], [R, H * 0.72], [R * 0.9, H * 0.88], [neck, H], [neck, H + 0.018], [neck + 0.005, H + 0.022]], 26, 34), 0xdff4ff);
}

const MATS = {};
const made = new Map();
export const TRINKET_IDS = Object.keys(D);
export function buildTrinket(id, bright = 1) {
  if (!D[id]) return null;
  if (!made.has(id)) {
    const [p, g] = [parts(), parts()];
    let glass = false;
    const gp = new Proxy(g, { get: (o, k) => ((glass = true), o[k]) }); // 有畫到玻璃才多一塊
    D[id](p, gp);
    made.set(id, { body: slimGeo(p.done()), glass: glass ? slimGeo(g.done()) : null, glow: p.glow ?? 0 });
  }
  const d = made.get(id);
  const M = (k, o) => (MATS[k + bright] ??= new THREE.MeshStandardMaterial({ color: C(0xffffff).multiplyScalar(bright), vertexColors: true, side: THREE.DoubleSide, ...o }));
  const obj = new THREE.Group();
  const m = new THREE.Mesh(d.body, M('b', { roughness: 0.5 }));
  m.castShadow = true;
  obj.add(m);
  if (d.glass) {
    const gem = ['lake_glass', 'ice_crystal', 'fire_amber'].includes(id); // 石頭類的厚一點，瓶子薄薄透透的
    const g = new THREE.Mesh(d.glass, gem ? M('gem', { roughness: 0.12, transparent: true, opacity: 0.8 }) : M('jar', { roughness: 0.08, transparent: true, opacity: 0.22, side: THREE.FrontSide, depthWrite: false }));
    g.renderOrder = 2;
    obj.add(g);
  }
  return { obj, glow: d.glow };
}

/** 🗑️ trashShapes.js 共用 */
export const kit2 = { paint, rockGeo, puffy, starS, heartS, valve, T3, smooth, jar };
