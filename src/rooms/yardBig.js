import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './kit.js';

/**
 * 🚙⛲ 12/28 作者「門口擺飾優化」第 2 批：野餐桌、腳踏車、拱門、大型擺飾 15 件的新外型
 *   大小、位置、坐的高度、會亮會動的地方跟舊的一樣（座位在 yardCatalog.js 的 YARD_USES）
 */
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const WOOD = 0xb98252;
const WOOD2 = 0xa87142;
const PALE = 0xe3bd8c;
const DARK = 0x6d4629;
const CREAM = 0xf8efdf;
const LEAF = [0x6f9f5a, 0x86b56a, 0x5c8c4e];
const TYRE = 0x35313a;
const STONE = [0xb4b0a6, 0x9d998f, 0x88847b];

const leaf = (k, x, y, z, l, a, c, ry = 0) => k.add(new THREE.SphereGeometry(l * 0.5, 6, 4), c, [x + cos(a) * l * 0.4 * cos(ry), y + sin(a) * l * 0.4, z - cos(a) * l * 0.4 * sin(ry)], [0, ry, a], [1, 0.42, 0.22]);
function tuft(k, x, z, s = 1, y = 0) {
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.012 * s, 0.1 * s, 4), LEAF[i % 3], [x + (i - 2) * 0.018 * s, y + 0.045 * s, z + (i % 2) * 0.02 * s], [0, 0, (2 - i) * 0.22]);
}
/** 🌹 玫瑰：外圈五瓣＋中間捲起來的花心（朝 +z，ry 轉向） */
function rose(k, x, y, z, r, c, ry = 0) {
  const [dx, dz] = [sin(ry), cos(ry)];
  const d = new THREE.Color(c).multiplyScalar(0.86);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x * 7; k.add(new THREE.SphereGeometry(r * 0.56, 6, 4), c, [x + cos(a) * r * 0.48 * cos(ry), y + sin(a) * r * 0.48, z - cos(a) * r * 0.48 * sin(ry)], [0, ry, 0], [1, 1, 0.6]); }
  k.add(new THREE.SphereGeometry(r * 0.44, 7, 5), d, [x + dx * r * 0.28, y, z + dz * r * 0.28]).add(new THREE.TorusGeometry(r * 0.2, r * 0.07, 4, 8), c, [x + dx * r * 0.66, y, z + dz * r * 0.66], [0, ry, 0]);
}
/** 從 A 到 B 的一根圓棒 */
function rod(k, c, r, a, b, n = 8, lit = false) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  const m = p.clone().add(q).multiplyScalar(0.5);
  return k.add(g, c, [m.x, m.y, m.z], [0, 0, 0], 1, lit);
}
const tube = (k, c, pts, r, seg = 24, n = 6, lit = false) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, n), c, [0, 0, 0], [0, 0, 0], 1, lit);
/** 一片布：f(u, v) → [x, y, z]；stripe(u, v)＝那一格的顏色 */
function cloth(k, nu, nv, f, stripe) {
  const by = new Map();
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = stripe((i + 0.5) / nu, (j + 0.5) / nv);
    if (!by.has(c)) by.set(c, []);
    const [a, b, d, e] = [f(i / nu, j / nv), f((i + 1) / nu, j / nv), f(i / nu, (j + 1) / nv), f((i + 1) / nu, (j + 1) / nv)];
    by.get(c).push(...a, ...d, ...b, ...b, ...d, ...e);
  }
  for (const [c, p] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); k.add(g, c); }
}
/** 🪨 圓圓的石頭 */
function rock(k, c, r, p, s, seed = 1) {
  const g = new THREE.SphereGeometry(r, 14, 9);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const [a, b, d] = [q.getX(i) / r, q.getY(i) / r, q.getZ(i) / r]; const n = 1 + 0.07 * sin(a * 4 + seed) + 0.06 * sin(b * 5 + seed * 2) + 0.05 * sin(d * 5 + seed * 3); q.setXYZ(i, a * r * n, b * r * n, d * r * n); }
  g.computeVertexNormals();
  k.add(g, c, p, [0, seed, 0], s);
}

// ---------- 🚲 腳踏車：停著和騎的時候同一台（作者 12/28 21:18「騎的時候也要好看」） ----------
const METAL = 0xd9d4cc;
const MINT = 0x9bd6c3;
const MINT2 = 0x7fc0ac;
const BIKE_R = 0.29; // 小輪子，圓滾滾的角色騎起來才不會把車整個蓋住
const WHEEL = [-0.54, 0.56];
const PEDAL = [0.16, 0.3]; // 大齒盤的位置
/** 車架、座墊、把手、菜籃；seat＝座墊高度（騎的時候低一點，剛好在屁股下面） */
function bikeFrame(k, seat) {
  const T = (a, b, r = 0.022, c = MINT) => rod(k, c, r, a, b, 9);
  const [R, F] = WHEEL;
  const y = BIKE_R;
  // 低低彎彎的車架
  tube(k, MINT, [[0.42, 0.62, 0], [0.34, 0.42, 0], [0.24, 0.31, 0], [PEDAL[0], PEDAL[1], 0], [0, 0.29, 0], [-0.12, 0.3, 0]], 0.027, 22, 9);
  tube(k, MINT, [[0.41, 0.69, 0], [0.31, 0.46, 0], [0.18, 0.38, 0], [0, 0.36, 0], [-0.13, 0.38, 0]], 0.018, 18, 8);
  T([-0.12, 0.29, 0], [-0.17, seat - 0.05, 0], 0.024);
  for (const z of [-0.055, 0.055]) { T([R, y, z], [-0.1, 0.3, z * 0.4], 0.014); T([R, y, z], [-0.155, Math.min(seat - 0.08, 0.5), z * 0.4], 0.012); T([F, y, z], [0.47, 0.6, z * 0.7], 0.016); }
  T([0.475, 0.57, 0], [0.4, 0.84, 0], 0.028); T([0.4, 0.83, 0], [0.375, 0.925, 0], 0.015, METAL);
  // 擋泥板、鏈蓋
  k.add(new THREE.TorusGeometry(BIKE_R + 0.045, 0.02, 5, 16, PI * 0.72), MINT2, [R, y, 0], [0, 0, PI * 0.36], [1, 1, 1.9]).add(new THREE.TorusGeometry(BIKE_R + 0.045, 0.02, 5, 16, PI * 0.62), MINT2, [F, y, 0], [0, 0, PI * 0.2], [1, 1, 1.9]);
  k.cyl(MINT2, [0.075, 0.075, 0.016, 20], [PEDAL[0], PEDAL[1], 0.045], [PI / 2, 0, 0]).box(MINT2, [0.62, 0.075, 0.014], [-0.17, 0.295, 0.05], undefined, 0.007);
  // 座墊（心形的感覺：後面寬、前面窄）、後座軟墊
  k.ball(0xa9683f, 0.1, [-0.2, seat, 0], [1.05, 0.34, 1.05]).ball(0xa9683f, 0.055, [-0.085, seat - 0.002, 0], [1.6, 0.45, 0.65]);
  k.box(METAL, [0.34, 0.014, 0.15], [-0.56, 0.66, 0], undefined, 0.005).box(0xe39a7c, [0.27, 0.05, 0.17], [-0.56, 0.69, 0], undefined, 0.022);
  for (const z of [-0.065, 0.065]) rod(k, METAL, 0.007, [-0.6, 0.655, z], [R, y, z], 5);
  k.ball(0xe0503f, 0.026, [-0.75, 0.65, 0], [0.6, 1, 1]);
  // 把手（手握的地方剛好在這裡）、鈴鐺、車燈
  tube(k, METAL, [[0.32, 0.905, -0.27], [0.4, 0.935, -0.2], [0.415, 0.93, -0.09], [0.38, 0.92, 0], [0.415, 0.93, 0.09], [0.4, 0.935, 0.2], [0.32, 0.905, 0.27]], 0.0115, 26, 7);
  for (const s of [-1, 1]) rod(k, 0xa9683f, 0.019, [0.375, 0.928, s * 0.225], [0.295, 0.895, s * 0.285], 8);
  k.add(new THREE.SphereGeometry(0.028, 10, 6, 0, TAU, 0, PI / 2), 0xe8c060, [0.41, 0.94, 0.12]);
  k.cyl(METAL, [0.04, 0.03, 0.05, 14], [0.575, 0.61, 0], [0, 0, -PI / 2]).cyl(0xfff0c0, [0.034, 0.034, 0.012, 14], [0.603, 0.61, 0], [0, 0, PI / 2], true);
  // 藤編菜籃＋小花＋麵包
  const [cx, cy] = [0.63, 0.785];
  k.add(new THREE.CylinderGeometry(0.165, 0.125, 0.19, 18, 1, true), 0xcfa06a, [cx, cy, 0], [0, 0, 0], [0.92, 1, 1.15]).cyl(0xb98a52, [0.125, 0.125, 0.012, 18], [cx, cy - 0.09, 0]);
  for (const q of [-0.055, 0, 0.055]) k.add(new THREE.TorusGeometry(0.146 + q * 0.2, 0.009, 4, 20), 0xb98a52, [cx, cy + q, 0], [PI / 2, 0, 0], [0.92, 1.15, 1]);
  k.add(new THREE.TorusGeometry(0.167, 0.014, 5, 22), 0xa87a45, [cx, cy + 0.095, 0], [PI / 2, 0, 0], [0.92, 1.15, 1]);
  k.add(new THREE.CapsuleGeometry(0.03, 0.22, 4, 10), 0xe0a458, [cx + 0.02, cy + 0.1, -0.08], [-0.35, 0, -0.35]);
  for (let i = 0; i < 9; i++) k.ball(LEAF[i % 3], 0.045, [cx + cos(i * 0.7) * 0.075, cy + 0.085 + (i % 2) * 0.02, 0.03 + sin(i * 0.7) * 0.085], [1, 0.8, 1]);
  for (const [x, z, c] of [[0.02, 0.1, 0xf6b3c4], [-0.06, 0.04, 0xffe08a], [0.08, 0.03, 0xfff6e8], [0.0, -0.01, 0xf3a07a]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.add(new THREE.SphereGeometry(0.022, 6, 4), c, [cx + x + cos(a) * 0.026, cy + 0.145, z + sin(a) * 0.026], [0, 0, 0], [1, 0.5, 1]); } k.ball(0xf0b040, 0.014, [cx + x, cy + 0.153, z]); }
}
function bikeWheel(k, x, y) {
  k.add(new THREE.TorusGeometry(BIKE_R - 0.03, 0.032, 7, 26), TYRE, [x, y, 0]).add(new THREE.TorusGeometry(BIKE_R - 0.066, 0.012, 5, 24), CREAM, [x, y, 0]);
  for (let i = 0; i < 6; i++) k.cyl(METAL, [0.004, 0.004, (BIKE_R - 0.066) * 2, 4], [x, y, 0], [0, 0, (i / 6) * PI]);
  k.cyl(METAL, [0.024, 0.024, 0.13, 10], [x, y, 0], [PI / 2, 0, 0]);
  k.ball(0xf0a07c, 0.018, [x + 0.12, y, 0.012]); // 輪子上一顆小珠子，轉的時候看得出來
}
const CRANK = 0.056;
function bikeCrank(k, x, y, a) {
  k.cyl(METAL, [0.016, 0.016, 0.2, 8], [x, y, 0], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const [dx, dy] = [cos(a) * CRANK * s, sin(a) * CRANK * s]; rod(k, METAL, 0.009, [x, y, s * 0.095], [x + dx, y + dy, s * 0.105], 6); k.box(TYRE, [0.1, 0.022, 0.09], [x + dx, y + dy, s * 0.165], undefined, 0.007); }
}
/** 🚲 騎的時候用的：輪子、踏板另外做，會轉；回傳 Group，userData.ride(輪子角度, 踏板角度) */
export function buildRideBike() {
  const f = new Kit();
  bikeFrame(f, 0.43);
  const g = f.build();
  const wk = new Kit();
  bikeWheel(wk, 0, 0);
  const w0 = wk.build();
  const wheels = WHEEL.map((x, i) => { const w = i ? w0.clone() : w0; w.position.set(x, BIKE_R, 0); g.add(w); return w; });
  const ck = new Kit();
  bikeCrank(ck, 0, 0, 0);
  const crank = ck.build();
  crank.position.set(PEDAL[0], PEDAL[1], 0);
  g.add(crank);
  g.userData.ride = (w, p) => { for (const q of wheels) q.rotation.z = -w; crank.rotation.z = -p; };
  return g;
}
/** 騎的時候兩隻腳踩在踏板上的位置（腳踏車縮 0.8、往前 0.06）：i 0 左腳、1 右腳 → [高, 前後] */
export const rideFoot = (i, p) => { const s = i ? -1 : 1; return [(PEDAL[1] + sin(-p) * CRANK * s) * 0.8 + 0.052, (PEDAL[0] + cos(-p) * CRANK * s) * 0.8 + 0.06 + 0.015]; };

const B = {
  picnic(k) {
    for (let i = 0; i < 5; i++) k.box(i % 2 ? WOOD2 : WOOD, [1.82, 0.05, 0.116], [0, 0.762, -0.24 + i * 0.12], undefined, 0.014);
    // 格子桌巾（中間一塊、兩邊垂下來）
    const [r, w] = [0xe2705f, 0xfff5e4];
    const M = 0xf0a596;
    const N = 10;
    cloth(k, N, 14, (u, v) => { const x = -0.45 + u * 0.9; const s = (v - 0.5) * 0.94; const o = Math.max(0, Math.abs(s) - 0.31); return [x, 0.793 - o - (o > 0 ? 0.008 * sin(x * 22) : 0), Math.sign(s) * Math.min(Math.abs(s), 0.31 + o * 0.12)]; }, (u, v) => { const [a, b] = [Math.floor(u * N) % 2, Math.floor(v * 14) % 2]; return a && b ? r : a || b ? M : w; });
    for (const z of [-0.8, 0.8]) for (let i = 0; i < 2; i++) k.box(i ? WOOD2 : WOOD, [1.82, 0.045, 0.145], [0, 0.427, z - 0.076 + i * 0.152], undefined, 0.014);
    for (const x of [-0.68, 0.68]) {
      for (const s of [-1, 1]) { rod(k, DARK, 0.034, [x, 0.02, s * 0.44], [x, 0.735, s * 0.17], 10); k.box(DARK, [0.055, 0.39, 0.055], [x, 0.2, s * 0.86], undefined, 0.012); }
      k.box(DARK, [0.05, 0.055, 1.9], [x, 0.375, 0], undefined, 0.012).box(DARK, [0.05, 0.05, 0.56], [x, 0.715, 0], undefined, 0.012);
    }
    // 野餐籃（編織）、三明治、果汁、蘋果
    const [bx, by] = [0.3, 0.8];
    k.box(0xc79a62, [0.36, 0.17, 0.25], [bx, by + 0.085, -0.03], undefined, 0.035);
    for (let i = 0; i < 4; i++) k.box(i % 2 ? 0xa87a45 : 0xd9b27c, [0.368, 0.02, 0.258], [bx, by + 0.03 + i * 0.038, -0.03], undefined, 0.008);
    k.box(0xb98a52, [0.38, 0.03, 0.27], [bx, by + 0.18, -0.03], undefined, 0.012).add(new THREE.TorusGeometry(0.14, 0.014, 6, 18, PI), 0xa87a45, [bx, by + 0.18, -0.03]);
    k.box(0xe2705f, [0.13, 0.018, 0.1], [bx + 0.1, by + 0.2, -0.0], [0, 0.4, 0.04], 0.006);
    k.cyl(CREAM, [0.1, 0.08, 0.014, 20], [-0.18, 0.806, 0.1]);
    for (const [dx, a] of [[-0.03, 0.2], [0.035, -0.5]]) { const g = new THREE.CylinderGeometry(0.055, 0.055, 0.016, 3); k.add(g, 0xf0d9a8, [-0.18 + dx, 0.822, 0.1], [0, a, 0]).add(g, 0x86b56a, [-0.18 + dx, 0.835, 0.1], [0, a, 0], [1.06, 0.5, 1.06]).add(g, 0xe2705f, [-0.18 + dx, 0.843, 0.1], [0, a, 0], [0.96, 0.4, 0.96]).add(g, 0xf0d9a8, [-0.18 + dx, 0.855, 0.1], [0, a, 0]); }
    k.cyl(0xf6b04a, [0.03, 0.026, 0.09, 14], [-0.36, 0.845, -0.05]).cyl(0xfff5e4, [0.004, 0.004, 0.1, 5], [-0.35, 0.91, -0.05], [0, 0, -0.2]);
    k.ball(0xd9463c, 0.036, [-0.02, 0.83, -0.12]).cyl(DARK, [0.003, 0.003, 0.025, 4], [-0.02, 0.87, -0.12]);
    leaf(k, -0.015, 0.875, -0.12, 0.04, 0.5, LEAF[1]);
  },
  bike(k) {
    bikeFrame(k, 0.74);
    for (const x of WHEEL) bikeWheel(k, x, BIKE_R);
    bikeCrank(k, PEDAL[0], PEDAL[1], 0.6);
    rod(k, METAL, 0.009, [-0.02, 0.27, 0.05], [-0.1, 0.01, 0.17], 6); // 停車架
  },
  hammock(k) {
    for (const s of [-1, 1]) {
      const x = s * 1.3;
      k.cyl(WOOD, [0.075, 0.095, 1.6, 14], [x, 0.8, 0]).add(new THREE.SphereGeometry(0.085, 14, 8, 0, TAU, 0, PI / 2), WOOD2, [x, 1.59, 0]).cyl(DARK, [0.17, 0.2, 0.05, 18], [x, 0.025, 0]);
      for (const y of [1.33, 1.36, 1.39]) k.add(new THREE.TorusGeometry(0.083, 0.012, 5, 18), 0xe8dcc0, [x, y, 0], [PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) { const z = (i - 3) * 0.125; rod(k, 0xe8dcc0, 0.007, [x - s * 0.08, 1.36, 0], [s * 1.02, 1.17 + Math.abs(z) * 0.1, z], 4); }
      k.cyl(WOOD, [0.024, 0.024, 0.9, 10], [s * 1.02, 1.185, 0], [PI / 2, 0, 0]);
      tuft(k, x + 0.16, 0.12, 1.7); tuft(k, x - 0.18, -0.05, 1.4);
    }
    // 條紋布：長的方向和寬的方向都會往下垂
    const C = [0xe87f6c, 0xfff1dc, 0x8fc1b4, 0xfff1dc];
    cloth(k, 22, 12, (u, v) => { const x = -1.02 + u * 2.04; const a = (v - 0.5) * PI * 0.86; const d = 1 - (x / 1.02) ** 2; const w = 0.3 + 0.13 * d; const z = sin(a) * 0.44; return [x, 1.18 - cos(a) * w * (0.32 + 0.78 * d) + (1 - cos(a)) * 0.02, z]; }, (u) => C[Math.floor(u * 11) % 4]);
    // 兩邊的小流蘇
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const x = -0.92 + i * 0.115; const d = 1 - (x / 1.02) ** 2; const a = PI * 0.43; k.add(new THREE.ConeGeometry(0.017, 0.07, 5), 0xfff1dc, [x, 1.145 - cos(a) * (0.3 + 0.13 * d) * (0.32 + 0.78 * d) + 0.02 - 0.0, s * 0.435]); }
    k.box(0xffe3a0, [0.3, 0.1, 0.44], [-0.62, 0.92, 0], [0, 0, -0.3], 0.048);
  },
  canoe(k) {
    for (const x of [-0.9, 0.9]) { for (const s of [-1, 1]) rod(k, WOOD, 0.036, [x, 0, s * 0.4], [x, 1.06, s * -0.12], 10); k.cyl(WOOD2, [0.024, 0.024, 0.56, 8], [x, 0.4, 0], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.045, 0.014, 5, 14), 0xe8dcc0, [x, 0.83, 0], [0, PI / 2, 0]); }
    // 船身：兩頭翹起來
    const at = (u, v, o = 0) => { const x = (u - 0.5) * 3.36; const e = Math.abs(u - 0.5) * 2; const w = (0.38 - o) * Math.sqrt(Math.max(0, 1 - e ** 2.4)); const up = 0.2 * e ** 4; const a = (v - 0.5) * PI; return [x * (1 - o * 0.35), 1.27 + up - cos(a) * (0.35 - o) * (1 - 0.32 * e ** 3), sin(a) * w]; };
    cloth(k, 26, 10, (u, v) => at(u, v), (u, v) => (Math.abs(v - 0.5) > 0.4 ? 0xe8c08a : Math.abs(v - 0.5) > 0.3 ? 0xd98a56 : 0xc97642));
    cloth(k, 26, 8, (u, v) => at(u, v, 0.022), () => 0xe0ac74);
    for (const s of [0, 1]) tube(k, 0x8a4f2c, Array.from({ length: 15 }, (_, i) => { const p = at(i / 14, s); return [p[0], p[1] + 0.004, p[2]]; }), 0.021, 30, 6);
    for (const x of [-1.15, -0.8, -0.28, 0.0, 0.28, 0.8, 1.15]) { const u = x / 3.36 + 0.5; tube(k, 0xa8693c, Array.from({ length: 9 }, (_, i) => at(u, 0.06 + (i / 8) * 0.88, 0.032)), 0.009, 12, 4); }
    for (const x of [-0.55, 0.55]) k.box(PALE, [0.17, 0.028, 0.62], [x, 1.2, 0], undefined, 0.01);
    k.cyl(WOOD, [0.016, 0.016, 0.7, 8], [0, 1.27, 0], [PI / 2, 0, 0]);
    // 靠在架子旁的船槳
    rod(k, PALE, 0.017, [-0.55, 0.02, 0.62], [0.42, 1.0, 0.46], 8);
    k.add(new THREE.SphereGeometry(0.1, 14, 8), 0xe2705f, [0.55, 1.13, 0.44], [0, 0, -0.78], [0.8, 1.9, 0.2]).add(new THREE.SphereGeometry(0.1, 14, 8), CREAM, [0.6, 1.18, 0.437], [0, 0, -0.78], [0.62, 1.05, 0.22]);
    tuft(k, -0.86, 0.42, 1.6); tuft(k, 0.95, -0.4, 1.5);
  },
  tarp(k) {
    const [c1, c2] = [0xeab55c, 0xfff1dc];
    const P = [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]];
    for (const [x, z] of P) {
      const h = z < 0 ? 2.06 : 1.82;
      k.cyl(WOOD, [0.028, 0.034, h, 12], [x, h / 2, z]).ball(DARK, 0.04, [x, h + 0.01, z]).cyl(DARK, [0.07, 0.08, 0.03, 12], [x, 0.015, z]);
      rod(k, 0xf4ead8, 0.006, [x, h - 0.02, z], [x * 1.26, 0.02, z * 1.42], 4).cyl(DARK, [0.012, 0.018, 0.12, 5], [x * 1.26, 0.05, z * 1.42], [z * 0.4, 0, -x * 0.3]);
    }
    // 布中間高高的、四邊往內彎
    cloth(k, 16, 12, (u, v) => { const [a, b] = [u * 2 - 1, v * 2 - 1]; const x = a * (1.4 - 0.1 * (1 - b * b)); const z = b * (1.14 - 0.08 * (1 - a * a)); return [x, 1.94 - b * 0.12 + 0.16 * (1 - a * a) * (1 - b * b) - 0.0, z]; }, (u) => (Math.abs(u - 0.5) > 0.44 || Math.abs(u - 0.5) < 0.065 ? c2 : c1));
    // 前面一串小三角旗＋兩顆小燈
    const F = [0xe87f6c, 0xffe08a, 0x8fc1b4, 0xf6b3c4];
    const L = (u) => [-1.27 + u * 2.54, 1.8 - 0.15 * sin(u * PI), 1.03];
    tube(k, 0xf4ead8, Array.from({ length: 9 }, (_, i) => L(i / 8)), 0.005, 24, 4);
    for (let i = 0; i < 11; i++) { const [x, y, z] = L((i + 0.5) / 11); k.shape(F[i % 4], [[-0.07, 0], [0.07, 0], [0, -0.13]], 0.006, [x, y, z]); }
    // 兩張木架帆布椅
    for (const x of [-0.62, 0.62]) {
      const c = x < 0 ? 0x7fae8f : 0xe39a7c;
      for (const s of [-1, 1]) { rod(k, WOOD, 0.017, [x + s * 0.24, 0.0, 0.42], [x + s * 0.24, 0.95, -0.12], 8); rod(k, WOOD, 0.017, [x + s * 0.22, 0.0, -0.06], [x + s * 0.22, 0.46, 0.44], 8); k.box(PALE, [0.05, 0.025, 0.4], [x + s * 0.255, 0.62, 0.17], undefined, 0.01); }
      cloth(k, 6, 12, (u, v) => { const X = x - 0.225 + u * 0.45; const sag = 0.02 * sin(u * PI); return v < 0.5 ? [X, 0.435 - sag - 0.015 * sin(v * TAU), 0.42 - v * 0.84] : [X, 0.435 + (v - 0.5) * 1.02, -0.0 - (v - 0.5) * 0.25 - sag]; }, (u) => (Math.abs(u - 0.5) < 0.17 ? c2 : c));
      for (const [y, z] of [[0.94, -0.125], [0.44, 0.42]]) k.cyl(WOOD2, [0.014, 0.014, 0.5, 8], [x, y, z], [0, 0, PI / 2]);
    }
    // 中間：小木箱桌＋保溫壺＋兩個杯子＋營燈
    k.box(WOOD, [0.34, 0.03, 0.3], [0, 0.3, 0.55], undefined, 0.01);
    for (const [x, z] of [[-0.14, 0.43], [0.14, 0.43], [-0.14, 0.67], [0.14, 0.67]]) k.box(WOOD2, [0.035, 0.29, 0.035], [x, 0.145, z], undefined, 0.006);
    k.cyl(0xd9574a, [0.045, 0.05, 0.16, 16], [-0.08, 0.395, 0.52]).cyl(CREAM, [0.034, 0.042, 0.05, 14], [-0.08, 0.5, 0.52]);
    for (const [x, z] of [[0.03, 0.64], [-0.06, 0.65]]) k.cyl(CREAM, [0.026, 0.022, 0.045, 12], [x, 0.338, z]);
    k.cyl(0x3f6f62, [0.05, 0.055, 0.025, 14], [0.1, 0.328, 0.5]).cyl(0xffd98a, [0.036, 0.036, 0.075, 12], [0.1, 0.378, 0.5], undefined, true).cyl(0x3f6f62, [0.02, 0.05, 0.035, 14], [0.1, 0.432, 0.5]).add(new THREE.TorusGeometry(0.04, 0.004, 4, 14, PI), 0x3f6f62, [0.1, 0.44, 0.5]);
    k.glow = { x: 0.1, y: 0.42, z: 0.52, s: 1.1 }; // 光小一點，才不會被地面切一刀
  },
  jeep(k, drive) {
    // 車頂封閉（作者 12/28 21:18）；車廂做高一點、窗戶透明，坐在裡面看得到人、頭也不會穿出車頂
    const [g1, g2, m] = [0x6f9468, 0x5b7d55, 0xd9d4cc];
    const Z = 0.76;
    k.box(TYRE, [2.9, 0.14, 1.1], [0, 0.42, 0], undefined, 0.03).box(g2, [2.86, 0.1, 1.4], [0, 0.53, 0], undefined, 0.02);
    // 下半身、引擎蓋
    for (const s of [-1, 1]) k.box(g1, [2.32, 0.56, 0.07], [-0.36, 0.83, s * (Z - 0.02)], undefined, 0.028);
    k.box(g1, [0.07, 0.56, 1.5], [-1.49, 0.83, 0], undefined, 0.028).box(g1, [0.78, 0.5, 1.3], [1.12, 0.8, 0], undefined, 0.09).box(g2, [0.66, 0.05, 1.06], [1.12, 1.055, 0], undefined, 0.024).box(g1, [0.08, 0.58, 1.46], [0.8, 0.83, 0], undefined, 0.02);
    for (const s of [-1, 1]) k.box(CREAM, [2.3, 0.055, 0.02], [-0.36, 1.03, s * (Z + 0.018)], undefined, 0.006).box(CREAM, [0.68, 0.055, 0.02], [1.14, 0.92, s * 0.655], undefined, 0.006);
    // 車廂：柱子、上緣、車頂（奶油色圓角）
    for (const s of [-1, 1]) {
      const z = s * (Z - 0.03);
      for (const x of [-1.47, -0.72, 0.02]) k.box(g1, [0.075, 0.94, 0.06], [x, 1.54, z], undefined, 0.018);
      rod(k, g1, 0.038, [0.8, 1.08, z], [0.68, 1.98, z], 8);
      k.box(g1, [2.18, 0.07, 0.06], [-0.4, 1.975, z], undefined, 0.02).box(g1, [2.26, 0.05, 0.065], [-0.36, 1.115, z], undefined, 0.018);
      // 門縫、門把、後照鏡
      for (const x of [-0.7, 0.04, 0.72]) k.box(g2, [0.014, 0.5, 0.012], [x, 0.85, s * (Z + 0.013)], undefined, 0.002);
      for (const x of [-0.56, 0.18]) k.box(m, [0.13, 0.032, 0.03], [x, 0.94, s * (Z + 0.03)], undefined, 0.012);
      rod(k, m, 0.012, [0.76, 1.2, s * Z], [0.8, 1.25, s * (Z + 0.14)], 5); k.box(g2, [0.04, 0.17, 0.12], [0.8, 1.29, s * (Z + 0.19)], undefined, 0.018);
    }
    k.box(g1, [0.06, 0.07, 1.42], [-1.47, 1.975, 0], undefined, 0.02).box(g1, [0.06, 0.07, 1.42], [0.68, 1.975, 0], undefined, 0.02).box(g1, [0.06, 0.05, 1.42], [-1.47, 1.115, 0], undefined, 0.018);
    k.box(CREAM, [2.36, 0.11, 1.62], [-0.4, 2.045, 0], undefined, 0.05);
    k.panes = [[[-1.095, 1.545], [0.68, 0.82]], [[-0.35, 1.545], [0.68, 0.82]], [[0.385, 1.545], [0.66, 0.82]]];
    // 水箱罩、圓車燈、方向燈、保險桿
    for (let i = 0; i < 7; i++) k.box(TYRE, [0.02, 0.24, 0.045], [1.515, 0.84, -0.21 + i * 0.07], undefined, 0.006);
    for (const z of [-0.45, 0.45]) k.cyl(m, [0.13, 0.13, 0.04, 20], [1.505, 0.88, z], [0, 0, PI / 2]).cyl(0xfff0c0, [0.102, 0.102, 0.03, 20], [1.525, 0.88, z], [0, 0, PI / 2], true).cyl(0xf6a04a, [0.036, 0.036, 0.03, 12], [1.505, 0.69, z], [0, 0, PI / 2], true);
    for (const x of [-1.59, 1.59]) k.box(m, [0.1, 0.12, 1.5], [x, 0.5, 0], undefined, 0.04);
    for (const z of [-0.58, 0.58]) k.box(0xe0503f, [0.03, 0.12, 0.1], [-1.535, 0.92, z], undefined, 0.01);
    // 輪胎（有胎紋）＋輪眉
    for (const x of [-0.98, 1.02]) for (const s of [-1, 1]) {
      const z = s * 0.74;
      if (!drive) jeepWheel(k, x, 0.38, z, s); // 開著走的那台輪子另外做，才會轉
      k.add(new THREE.TorusGeometry(0.46, 0.055, 6, 18, PI * 0.92), g2, [x, 0.38, z * 0.97], [0, 0, PI * 0.04], [1, 1, 2.1]);
    }
    // 裡面：方向盤、座椅
    rod(k, TYRE, 0.02, [0.76, 1.0, -0.35], [0.66, 1.06, -0.35], 6); k.add(new THREE.TorusGeometry(0.15, 0.018, 6, 20), 0x7a4d30, [0.64, 1.08, -0.35], [0, PI / 2, -0.6]);
    for (const x of [0.2, -0.83]) for (const z of [-0.35, 0.35]) k.box(0xc98a5c, [0.5, 0.12, 0.54], [x, 0.58, z], undefined, 0.05).box(0xc98a5c, [0.1, 0.5, 0.52], [x - 0.36, 0.86, z], [0, 0, 0.1], 0.045);
    // 車頂架＋行李：紅皮箱、黃袋子、睡袋、營燈
    for (const z of [-0.6, 0.6]) { rod(k, DARK, 0.022, [-1.4, 2.2, z], [0.5, 2.2, z], 8); for (const x of [-1.3, -0.45, 0.4]) rod(k, DARK, 0.018, [x, 2.08, z], [x, 2.2, z], 6); }
    for (const x of [-1.4, -1.0, -0.6, -0.2, 0.2, 0.5]) rod(k, DARK, 0.018, [x, 2.2, -0.6], [x, 2.2, 0.6], 6);
    k.box(0xd9574a, [0.62, 0.27, 0.46], [-0.95, 2.35, 0.25], undefined, 0.05); for (const x of [-1.1, -0.8]) k.box(CREAM, [0.06, 0.276, 0.466], [x, 2.35, 0.25], undefined, 0.012);
    k.add(new THREE.TorusGeometry(0.06, 0.012, 5, 12, PI), DARK, [-0.95, 2.48, 0.25]);
    k.box(0xe8b45a, [0.5, 0.24, 0.42], [-0.3, 2.33, -0.22], [0, 0.12, 0], 0.07).cyl(0x8fc1b4, [0.12, 0.12, 0.5, 18], [-0.95, 2.33, -0.3], [PI / 2, 0, 0]);
    for (const z of [-0.44, -0.16]) k.add(new THREE.TorusGeometry(0.122, 0.012, 5, 18), CREAM, [-0.95, 2.33, z]);
    k.cyl(0x3f6f62, [0.06, 0.066, 0.03, 14], [0.22, 2.235, 0.24]).cyl(0xffd98a, [0.045, 0.045, 0.09, 12], [0.22, 2.295, 0.24], undefined, true).cyl(0x3f6f62, [0.025, 0.06, 0.045, 14], [0.22, 2.36, 0.24]);
    // 車尾備胎（中間一顆星星）
    k.cyl(TYRE, [0.34, 0.34, 0.17, 24], [-1.61, 1.02, 0], [0, 0, PI / 2]).cyl(CREAM, [0.24, 0.24, 0.185, 22], [-1.61, 1.02, 0], [0, 0, PI / 2]);
    k.shape(0xe8b45a, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + PI / 2; const r = i % 2 ? 0.075 : 0.16; return [cos(a) * r, sin(a) * r]; }), 0.012, [-1.716, 1.02, 0], [0, -PI / 2, 0]);
  },
  xm_doorarch(k) {
    for (const s of [-1, 1]) k.cyl(WOOD, [0.02, 0.026, 0.92, 9], [s * 0.36, 0.46, 0]).cyl(DARK, [0.05, 0.058, 0.03, 12], [s * 0.36, 0.015, 0]);
    k.add(new THREE.TorusGeometry(0.36, 0.021, 7, 26, PI), WOOD, [0, 0.9, 0]);
    // 松枝：沿著拱門一片一片，兩邊垂到底
    const at = (u) => { const L = 0.75; const A = PI * 0.36; const T = L * 2 + A; const d = u * T; if (d < L) return [-0.36, 0.15 + d, PI / 2]; if (d > L + A) return [0.36, 0.15 + (T - d), -PI / 2]; const a = PI - (d - L) / 0.36; return [cos(a) * 0.36, 0.9 + sin(a) * 0.36, a - PI / 2]; };
    const G = [0x3f8a58, 0x2f7348, 0x58a06c];
    for (let i = 0; i < 74; i++) { const [x, y, a] = at((i + 0.5) / 74); const t = i * 2.4; k.add(new THREE.SphereGeometry(0.05, 6, 4), G[i % 3], [x + cos(t) * 0.02, y + sin(t) * 0.02, sin(t * 1.3) * 0.028], [0, t, a + (i % 2 ? 0.75 : -0.75)], [1.2, 0.42, 0.5]); }
    for (let i = 0; i < 11; i++) { const [x, y] = at((i + 0.7) / 11.4); for (const d of [-0.012, 0.012]) k.ball(0xd9463c, 0.014, [x + d, y + 0.01, 0.052]); }
    // 頂上的蝴蝶結＋金鈴鐺
    for (const d of [-1, 1]) k.ball(0xd9463c, 0.05, [d * 0.052, 1.275, 0.05], [1.15, 0.7, 0.5]).box(0xd9463c, [0.028, 0.1, 0.012], [d * 0.03, 1.2, 0.052], [0, 0, d * 0.3], 0.005);
    k.ball(0xb8352c, 0.022, [0, 1.27, 0.07]).lathe(0xf0c860, [[0, 0.04], [0.012, 0.036], [0.02, 0.012], [0.028, 0], [0, 0]], [0, 1.18, 0.065], undefined, 12);
    k.bulbs = Array.from({ length: 13 }, (_, i) => { const [x, y] = at((i + 0.5) / 13); return [x, y - 0.02, 0.062, [0xffd27a, 0xff9a9a, 0xb8e4ff, 0xa8f0b0][i % 4]]; });
  },
  jp_garden(k) {
    k.box(0xf0ebdd, [2.24, 0.06, 1.54], [0, 0.03, 0], undefined, 0.01);
    for (const [w, d, x, z] of [[2.36, 0.09, 0, 0.79], [2.36, 0.09, 0, -0.79], [0.09, 1.5, 1.135, 0], [0.09, 1.5, -1.135, 0]]) k.box(0x9a7350, [w, 0.13, d], [x, 0.065, z], undefined, 0.02);
    for (const x of [-1.135, 1.135]) for (const z of [-0.79, 0.79]) k.box(0x7d5a3c, [0.11, 0.15, 0.11], [x, 0.075, z], undefined, 0.02);
    // 耙出來的波紋：碰到石頭就繞過去
    const S = [[-0.52, -0.14, 0.36], [0.42, 0.18, 0.4]];
    for (let j = 0; j < 12; j++) {
      const z0 = -0.68 + j * 0.124;
      tube(k, 0xd6cfbb, Array.from({ length: 23 }, (_, i) => { const x = -1.06 + i * 0.0964; let z = z0; for (const [sx, sz, r] of S) { const d = Math.hypot((x - sx) * 0.85, z0 - sz); z += Math.sign(z0 - sz || 1) * Math.max(0, r - d) * 0.75; } return [x, 0.061, Math.max(-0.72, Math.min(0.72, z))]; }), 0.0085, 44, 3);
    }
    for (const [sx, sz, r] of S) for (const q of [0.0, 0.055]) k.add(new THREE.TorusGeometry(r - 0.045 + q, 0.008, 3, 30), 0xd6cfbb, [sx, 0.062, sz], [PI / 2, 0, 0], [1.05, 0.9, 1]);
    rock(k, 0x8f8b84, 0.25, [-0.56, 0.17, -0.16], [1.1, 0.95, 0.9], 2);
    rock(k, 0xa39e95, 0.14, [-0.3, 0.1, -0.04], [1.15, 0.8, 1], 4);
    rock(k, 0x7f7b75, 0.27, [0.42, 0.24, 0.16], [0.86, 1.25, 0.8], 5);
    rock(k, 0x98948c, 0.12, [0.63, 0.09, 0.28], [1.1, 0.8, 1], 7);
    for (const [x, y, z, s] of [[-0.62, 0.075, 0.05, 1], [-0.42, 0.07, 0.12, 0.6], [0.3, 0.075, 0.4, 0.9], [-0.6, 0.36, -0.16, 0.5], [0.88, 0.07, -0.46, 1.5]]) k.ball(0x86a865, 0.13 * s, [x, y, z], [1.4, 0.32, 1.05]);
    // 彎彎的小松樹：一層一層的雲朵葉
    tube(k, 0x7d5a3c, [[0.88, 0.06, -0.5], [0.8, 0.22, -0.48], [0.9, 0.38, -0.5], [0.84, 0.55, -0.48], [0.9, 0.7, -0.5]], 0.032, 18, 7);
    rod(k, 0x7d5a3c, 0.017, [0.85, 0.35, -0.5], [0.62, 0.45, -0.46], 6); rod(k, 0x7d5a3c, 0.016, [0.86, 0.5, -0.49], [1.05, 0.57, -0.42], 6);
    for (const [x, y, z, r] of [[0.6, 0.48, -0.46, 0.13], [1.04, 0.61, -0.42, 0.11], [0.9, 0.76, -0.5, 0.17]]) for (let i = 0; i < 6; i++) { const a = (i / 5) * TAU; const c = i === 5; k.ball([0x4f8a55, 0x5f9c60, 0x457a4b][i % 3], r * (c ? 0.72 : 0.52), [x + (c ? 0 : cos(a) * r * 0.75), y + (c ? 0.035 : 0), z + (c ? 0 : sin(a) * r * 0.6)], [1.15, 0.55, 1]); }
    // 小石燈＋竹耙
    k.cyl(STONE[1], [0.075, 0.085, 0.04, 6], [-0.88, 0.08, 0.52]).cyl(STONE[0], [0.03, 0.036, 0.15, 10], [-0.88, 0.175, 0.52]).cyl(STONE[1], [0.075, 0.05, 0.03, 6], [-0.88, 0.265, 0.52]).cyl(0xffdb94, [0.046, 0.046, 0.075, 6], [-0.88, 0.315, 0.52], undefined, true).lathe(STONE[2], [[0, 0.09], [0.025, 0.07], [0.105, 0.012], [0.105, 0], [0, 0]], [-0.88, 0.352, 0.52], undefined, 6).ball(STONE[0], 0.02, [-0.88, 0.45, 0.52]);
    rod(k, 0xc6b46c, 0.011, [-0.2, 0.09, 0.62], [0.6, 0.1, 0.66], 6); k.box(0xa99650, [0.02, 0.02, 0.2], [-0.2, 0.088, 0.62], undefined, 0.004);
    for (let i = 0; i < 6; i++) k.cyl(0xc6b46c, [0.005, 0.005, 0.07, 4], [-0.235, 0.078, 0.54 + i * 0.032], [0, 0, 1.2]);
  },
  jp_torii(k) {
    const [r, r2, b] = [0xe05a3e, 0xc94c33, 0x4a3f3d];
    for (const s of [-1, 1]) { k.cyl(r, [0.082, 0.098, 2.0, 20], [s * 0.8, 1.02, 0], [0, 0, s * 0.028]).cyl(b, [0.115, 0.13, 0.22, 20], [s * 0.83, 0.12, 0]).cyl(STONE[1], [0.18, 0.21, 0.05, 20], [s * 0.83, 0.025, 0]).cyl(b, [0.1, 0.1, 0.04, 18], [s * 0.775, 1.95, 0]); }
    k.box(r, [2.06, 0.13, 0.12], [0, 1.66, 0], undefined, 0.02);
    for (const s of [-1, 1]) k.box(b, [0.03, 0.14, 0.13], [s * 1.03, 1.66, 0], undefined, 0.01).box(r2, [0.1, 0.06, 0.16], [s * 0.66, 1.69, 0], undefined, 0.012);
    // 上面兩層：中間平、兩邊往上翹
    const beam = (w, y, h, d, lift, c) => { const N = 14; const p = (i, o) => { const u = (i / N) * 2 - 1; return [u * w, y + lift * Math.abs(u) ** 2.6 + o]; }; const pts = [...Array.from({ length: N + 1 }, (_, i) => p(i, 0)), ...Array.from({ length: N + 1 }, (_, i) => p(N - i, h))]; k.shape(c, pts, d, [0, 0, -d / 2]); };
    beam(1.16, 1.985, 0.13, 0.17, 0.09, r); beam(1.25, 2.115, 0.075, 0.25, 0.1, b);
    k.box(r, [0.1, 0.27, 0.1], [0, 1.85, 0], undefined, 0.015).box(b, [0.25, 0.26, 0.035], [0, 1.86, 0.075], undefined, 0.012).box(0xf0c868, [0.2, 0.21, 0.035], [0, 1.86, 0.082], undefined, 0.01);
    // 牌子上的小葉子（不寫字）
    k.shape(r2, [[0, -0.06], [0.045, 0], [0, 0.065], [-0.045, 0]], 0.008, [0, 1.86, 0.1]);
    // 注連繩：粗麻繩＋白紙垂
    const R = (u, o = 0) => [-0.7 + u * 1.4, 1.52 - 0.11 * sin(u * PI) + cos(u * 46 + o) * 0.012, 0.1 + sin(u * 46 + o) * 0.012];
    for (const o of [0, PI]) tube(k, o ? 0xe0c78c : 0xd0b372, Array.from({ length: 60 }, (_, i) => R(i / 59, o)), 0.019, 90, 5);
    for (const u of [0.2, 0.4, 0.6, 0.8]) { const y = 1.5 - 0.11 * sin(u * PI); for (let i = 0; i < 3; i++) k.box(0xfffdf6, [0.055, 0.06, 0.006], [-0.7 + u * 1.4 + (i % 2 ? 0.02 : -0.012), y - 0.045 - i * 0.05, 0.104], [0, 0, i % 2 ? 0.2 : -0.2], 0.001); }
    for (const [x, z] of [[-0.98, 0.14], [1.0, 0.12], [-0.66, -0.14]]) tuft(k, x, z, 1.7);
  },
  eu_rosearch(k) {
    const w = 0xfbf6ea;
    for (const x of [-0.8, 0.8]) { for (const z of [-0.2, 0.2]) k.box(w, [0.055, 1.62, 0.055], [x, 0.81, z], undefined, 0.012).box(w, [0.085, 0.06, 0.085], [x, 0.03, z], undefined, 0.015); for (let i = 0; i < 5; i++) { rod(k, w, 0.011, [x, 0.22 + i * 0.27, -0.19], [x, 0.49 + i * 0.27, 0.19], 5); rod(k, w, 0.011, [x, 0.22 + i * 0.27, 0.19], [x, 0.49 + i * 0.27, -0.19], 5); } }
    for (const z of [-0.2, 0.2]) k.add(new THREE.TorusGeometry(0.8, 0.03, 7, 30, PI), w, [0, 1.6, z], [0, 0, 0], [1, 0.55, 1]);
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; k.box(w, [0.022, 0.022, 0.42], [cos(a) * 0.8, 1.6 + sin(a) * 0.44, 0], undefined, 0.005); }
    // 藤蔓一路爬上去，兩面都有玫瑰
    const at = (u) => { const L = 1.45; const A = 2.02; const T = L * 2 + A; const d = u * T; if (d < L) return [-0.8, 0.15 + d]; if (d > L + A) return [0.8, 0.15 + T - d]; const a = PI - ((d - L) / A) * PI; return [cos(a) * 0.8, 1.6 + sin(a) * 0.44]; };
    for (const s of [-1, 1]) tube(k, 0x5c8c4e, Array.from({ length: 34 }, (_, i) => { const [x, y] = at(i / 33); return [x + sin(i * 1.7) * 0.045, y + cos(i * 1.1) * 0.02, s * (0.225 + 0.02 * sin(i))]; }), 0.012, 90, 4);
    for (let i = 0; i < 96; i++) { const [x, y] = at((i + 0.5) / 96); const s = i % 2 ? 1 : -1; const t = i * 2.4; leaf(k, x + cos(t) * 0.075, y + sin(t) * 0.055, s * (0.235 + (i % 3) * 0.02), 0.14, t, LEAF[i % 3]); }
    const C = [0xe8677a, 0xf6b3c4, 0xfff3ea, 0xf08ba2];
    for (let i = 0; i < 34; i++) { const [x, y] = at((i + 0.3) / 34); const s = i % 2 ? 1 : -1; rose(k, x + sin(i * 2.1) * 0.06, y + cos(i * 1.7) * 0.05, s * 0.285, [0.075, 0.058, 0.066][i % 3], C[(i * 3) % 4], s > 0 ? 0 : PI); }
    for (const x of [-0.8, 0.8]) for (const z of [-0.2, 0.2]) tuft(k, x + 0.05, z + 0.05, 1.5);
  },
  eu_fountain(k) {
    const [a, b, c] = [0xe9e3d4, 0xd6cfbe, 0xc4bca9];
    k.lathe(a, [[0.0, 0.05], [1.02, 0.05], [1.05, 0.0], [1.08, 0.0], [1.08, 0.07], [0.99, 0.11], [0.97, 0.3], [1.03, 0.35], [1.05, 0.41], [0.98, 0.43], [0.9, 0.41], [0.88, 0.3], [0.86, 0.1]], [0, 0, 0], undefined, 40);
    for (let i = 0; i < 16; i++) { const t = (i / 16) * TAU; k.add(new THREE.SphereGeometry(0.075, 8, 6), b, [cos(t) * 0.975, 0.21, sin(t) * 0.975], [0, -t, 0], [0.35, 1.05, 1]); }
    k.lathe(a, [[0.2, 0.1], [0.22, 0.2], [0.13, 0.26], [0.09, 0.4], [0.13, 0.52], [0.09, 0.66], [0.12, 0.82], [0.2, 0.9]], [0, 0, 0], undefined, 24);
    k.lathe(b, [[0.12, 0.86], [0.26, 0.9], [0.4, 0.98], [0.44, 1.07], [0.4, 1.075], [0.34, 1.0], [0, 0.98]], [0, 0, 0], undefined, 32);
    for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU; k.ball(c, 0.034, [cos(t) * 0.36, 0.95, sin(t) * 0.36], [1, 1.1, 1]); }
    k.lathe(a, [[0.05, 1.0], [0.07, 1.08], [0.04, 1.14], [0.06, 1.2], [0.1, 1.24], [0.12, 1.29], [0.09, 1.295], [0, 1.27]], [0, 0, 0], undefined, 18);
    // 頂上一朵小鬱金香石雕、池裡睡蓮
    k.lathe(c, [[0, 1.27], [0.035, 1.28], [0.045, 1.32], [0.028, 1.36], [0, 1.385]], [0, 0, 0], undefined, 12);
    for (const [t, r, f] of [[0.6, 0.68, 0xf6b3c4], [2.5, 0.62, 0], [3.4, 0.72, 0xfff6e8], [5.2, 0.64, 0]]) { const [x, z] = [cos(t) * r, sin(t) * r]; k.add(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 16, 1, false, 0, TAU * 0.88), LEAF[1], [x, 0.4, z], [0, t, 0]); if (f) { for (let i = 0; i < 7; i++) { const q = (i / 7) * TAU; k.add(new THREE.SphereGeometry(0.026, 6, 4), f, [x + cos(q) * 0.026, 0.424, z + sin(q) * 0.026], [0, -q, 0.7], [1.2, 0.5, 0.7]); } k.ball(0xffd769, 0.013, [x, 0.434, z]); } }
    for (const [x, z] of [[0.8, 0.74], [-0.95, 0.52], [0.2, -1.1]]) tuft(k, x, z, 1.8);
    k.water = [[0.89, 0.385], [0.38, 1.05]];
  },
  cn_bamboo(k) {
    const C = [0x7fb35c, 0x6ea14e, 0x93c46f];
    k.ball(0x86a865, 0.5, [0, 0.0, 0.02], [1.35, 0.12, 0.85]);
    for (let i = 0; i < 9; i++) {
      const [x, z] = [sin(i * 2.3) * 0.45, cos(i * 1.7) * 0.28];
      const h = 1.6 + (i % 3) * 0.35;
      const t = sin(i * 1.3) * 0.09;
      const n = 6;
      for (let j = 0; j < n; j++) { const [y0, y1] = [(j / n) * h, ((j + 1) / n) * h]; const X = (y) => x + t * (y / h) ** 2 * h * 0.6; rod(k, C[i % 3], 0.042 - j * 0.0028, [X(y0), y0, z], [X(y1), y1 - 0.008, z], 9); k.cyl(0xc9dd9c, [0.045 - j * 0.0028, 0.045 - j * 0.0028, 0.014, 9], [X(y1), y1 - 0.004, z]); }
      const X = (y) => x + t * (y / h) ** 2 * h * 0.6;
      for (let q = 0; q < 5; q++) { const y = h * (0.62 + q * 0.09); const s = q % 2 ? 1 : -1; const ry = i * 1.1 + q; const [ex, ez] = [cos(ry) * s * 0.17, -sin(ry) * s * 0.17]; rod(k, C[1], 0.006, [X(y), y, z], [X(y) + ex, y + 0.09, z + ez], 4); for (let m = 0; m < 3; m++) k.add(new THREE.SphereGeometry(0.095, 6, 4), LEAF[(q + m) % 3], [X(y) + ex * 1.3, y + 0.07 - m * 0.025, z + ez * 1.3 + (m - 1) * 0.06], [(m - 1) * 0.5, ry, s * (-0.5 - m * 0.2)], [1.15, 0.1, 0.24]); }
    }
    for (const [x, z, h] of [[-0.62, 0.22, 0.24], [0.3, 0.34, 0.17]]) { k.lathe(0xb98f5c, [[0.05, 0], [0.055, h * 0.3], [0.035, h * 0.7], [0, h]], [x, 0.02, z], undefined, 10); for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(0.03, h * 0.45, 4), 0x9a7444, [x + cos(i * 1.6) * 0.036, 0.05 + i * h * 0.13, z + sin(i * 1.6) * 0.036], [0, i, 0], [1, 1, 0.5]); }
    rock(k, STONE[1], 0.24, [0.62, 0.14, 0.26], [1.25, 0.75, 0.95], 3); rock(k, STONE[0], 0.14, [0.88, 0.09, 0.04], [1.1, 0.85, 1], 6);
    k.ball(0x86a865, 0.1, [0.56, 0.3, 0.27], [1.3, 0.35, 1]);
    for (const [x, z] of [[-0.35, 0.4], [0.86, 0.3], [-0.7, -0.12]]) tuft(k, x, z, 1.8);
  },
  cn_pavilion(k) {
    const [red, green, gold, tile, tile2] = [0xc4503f, 0x4f8f7c, 0xe8bd5c, 0x5a6470, 0x6c7783];
    k.box(STONE[1], [2.3, 0.07, 2.3], [0, 0.035, 0], undefined, 0.02).box(STONE[0], [2.12, 0.07, 2.12], [0, 0.095, 0], undefined, 0.02);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) k.box(0xc9c5ba, [0.5, 0.008, 0.5], [-0.78 + i * 0.52, 0.133, -0.78 + j * 0.52], undefined, 0.002);
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) k.cyl(red, [0.062, 0.066, 1.86, 16], [x, 1.06, z]).lathe(STONE[1], [[0.12, 0], [0.13, 0.04], [0.09, 0.09], [0.07, 0.1]], [x, 0.13, z], undefined, 16).cyl(gold, [0.072, 0.072, 0.03, 16], [x, 1.72, z]);
    // 欄杆（前後留空可以走進去）、彩繪橫樑、花格
    for (const s of [-1, 1]) {
      for (const y of [0.3, 0.56]) k.box(red, [0.045, 0.04, 1.62], [s * 0.85, y, 0], undefined, 0.01);
      for (let i = 0; i < 8; i++) k.box(red, [0.028, 0.24, 0.028], [s * 0.85, 0.43, -0.7 + i * 0.2], undefined, 0.006);
      for (const [q, ry] of [[0, 0], [1, PI / 2]]) { const P = (a, y, o) => (q ? [o, y, a] : [a, y, o]); const o = s * 0.85; k.box(red, [1.8, 0.1, 0.08], P(0, 1.9, o), [0, ry, 0], 0.015).box(green, [1.62, 0.09, 0.05], P(0, 1.79, o), [0, ry, 0], 0.012); for (let i = 0; i < 5; i++) k.ball(gold, 0.028, P(-0.6 + i * 0.3, 1.79, o + Math.sign(o) * 0.03), q ? [0.4, 1, 1] : [1, 1, 0.4]); for (const d of [-1, 1]) k.shape(green, [[0, 0], [0.2, 0], [0.13, -0.06], [0.05, -0.1], [0, -0.2]], 0.03, P(d * -0.79, 1.74, o), [0, q ? (d > 0 ? -PI / 2 : PI / 2) : d > 0 ? 0 : PI, 0]); }
    }
    // 屋頂：四面往上收、角往上翹、一條一條瓦
    const N = 12;
    const M = 7;
    const face = (u, v) => { const e = 1 - v; const w = 1.42 * e + 0.05; const a = u * 2 - 1; return [a * w, 2.02 + 0.86 * v ** 1.35 + 0.24 * Math.abs(a) ** 3.4 * e ** 3, w]; };
    const turn = ([x, y, z], r) => (r === 0 ? [x, y, z] : r === 1 ? [z, y, -x] : r === 2 ? [-x, y, -z] : [-z, y, x]);
    for (let r = 0; r < 4; r++) {
      cloth(k, N, M, (u, v) => turn(face(u, v), r), (u) => (Math.floor(u * N) % 2 ? tile : tile2));
      for (let i = 1; i < N; i += 1) tube(k, tile, Array.from({ length: 5 }, (_, j) => { const p = face(i / N, (j / 4) * 0.9); return turn([p[0], p[1] + 0.012, p[2]], r); }), 0.014, 6, 4);
      tube(k, 0x47505b, Array.from({ length: 8 }, (_, j) => { const p = face(1, j / 7); return turn([p[0], p[1] + 0.02, p[2]], r); }), 0.034, 12, 6);
      const p = turn(face(1, 0), r); k.ball(gold, 0.05, [p[0], p[1] + 0.03, p[2]]).cyl(0xd9463c, [0.012, 0.024, 0.12, 8], [p[0] * 0.98, p[1] - 0.14, p[2] * 0.98]).ball(gold, 0.03, [p[0] * 0.98, p[1] - 0.07, p[2] * 0.98]);
      tube(k, gold, Array.from({ length: 9 }, (_, j) => { const q = face(j / 8, 0); return turn([q[0], q[1] - 0.012, q[2]], r); }), 0.016, 18, 4);
    }
    k.cyl(0x8a4a38, [1.2, 1.2, 0.02, 4], [0, 1.985, 0], [0, PI / 4, 0]);
    k.lathe(gold, [[0.1, 0], [0.06, 0.04], [0.09, 0.09], [0.1, 0.14], [0.05, 0.2], [0.03, 0.24], [0.02, 0.3], [0, 0.33]], [0, 2.85, 0], undefined, 16);
    // 石桌、鼓凳、茶具
    k.lathe(STONE[0], [[0.2, 0.13], [0.2, 0.17], [0.1, 0.24], [0.08, 0.45], [0.13, 0.64], [0.33, 0.7], [0.36, 0.73], [0.36, 0.765], [0, 0.775]], [0, 0, 0], undefined, 26);
    for (const x of [-0.6, 0.6]) { k.lathe(STONE[0], [[0.14, 0.13], [0.17, 0.2], [0.185, 0.31], [0.17, 0.42], [0.145, 0.485], [0, 0.49]], [x, 0, 0], undefined, 20); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.ball(STONE[2], 0.012, [x + cos(a) * 0.168, 0.43, sin(a) * 0.168]).ball(STONE[2], 0.012, [x + cos(a) * 0.168, 0.2, sin(a) * 0.168]); } }
    k.lathe(0x6fa0bd, [[0, 0], [0.045, 0.005], [0.062, 0.035], [0.05, 0.065], [0.024, 0.075], [0.01, 0.09], [0, 0.092]], [0.08, 0.775, 0.04], undefined, 16).add(new THREE.TorusGeometry(0.03, 0.006, 5, 12, PI * 1.2), 0x6fa0bd, [0.14, 0.815, 0.04], [0, 0, -1.8]); rod(k, 0x6fa0bd, 0.008, [0.03, 0.8, 0.04], [-0.005, 0.838, 0.04], 6);
    for (const [x, z] of [[-0.11, 0.1], [-0.06, -0.12]]) k.cyl(0xfdf8ec, [0.026, 0.018, 0.034, 12], [x, 0.792, z]);
    k.cyl(CREAM, [0.055, 0.045, 0.01, 16], [0.12, 0.78, -0.14]); for (const [x, z] of [[0.1, -0.13], [0.14, -0.125], [0.12, -0.165]]) k.ball(0xf6b3c4, 0.021, [x, 0.795, z], [1, 0.8, 1]);
  },
  enn_yatai(k) {
    k.box(0x9b6b43, [2.24, 0.06, 0.7], [0, 0.03, 0.22], undefined, 0.015);
    for (let i = 0; i < 11; i++) k.box(i % 2 ? WOOD : WOOD2, [0.195, 0.72, 0.045], [-0.98 + i * 0.196, 0.43, 0.52], undefined, 0.012);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(i % 2 ? WOOD : WOOD2, [0.045, 0.72, 0.19], [s * 1.06, 0.43, 0.42 - i * 0.19], undefined, 0.012);
    k.box(PALE, [2.3, 0.06, 0.68], [0, 0.83, 0.24], undefined, 0.025).box(DARK, [2.16, 0.06, 0.055], [0, 0.1, 0.54], undefined, 0.012);
    for (const x of [-1.05, 1.05]) for (const z of [-0.5, 0.52]) { const h = z < 0 ? 2.34 : 2.14; k.cyl(DARK, [0.04, 0.045, h, 12], [x, h / 2, z]); }
    // 屋頂（一片片木板）、紅白布簾（下緣波浪）
    for (let i = 0; i < 6; i++) k.box(i % 2 ? 0x7d5236 : 0x8a5c3e, [2.56, 0.045, 0.272], [0, 2.385 - i * 0.0425, -0.62 + i * 0.262], [0.16, 0, 0], 0.012);
    k.box(DARK, [2.6, 0.07, 0.06], [0, 2.145, 0.82], undefined, 0.015);
    cloth(k, 32, 4, (u, v) => { const x = -1.12 + u * 2.24; return [x, 2.1 - v * (0.4 + 0.045 * Math.abs(sin(u * PI * 8))), 0.79 + 0.02 * sin(u * PI * 16) * v]; }, (u) => (Math.floor(u * 8) % 2 ? 0xfff6e6 : 0xe4694c));
    // 招牌、紙燈籠、一排燈泡
    k.cyl(DARK, [0.015, 0.015, 0.2, 6], [-0.4, 2.35, 0.7]).cyl(DARK, [0.015, 0.015, 0.2, 6], [0.4, 2.35, 0.7]).box(DARK, [1.2, 0.47, 0.05], [0, 2.6, 0.7], undefined, 0.03);
    for (const x of [-1.2, 1.2]) { k.cyl(DARK, [0.02, 0.02, 0.24, 6], [x * 0.96, 2.02, 0.78], [0, 0, PI / 2]).lathe(0xf06a4a, [[0.06, -0.14], [0.115, -0.09], [0.13, 0], [0.115, 0.09], [0.06, 0.14]], [x * 1.04, 1.8, 0.78], undefined, 18).lit.push(k.solid.pop()); for (const y of [-0.145, 0.145]) k.cyl(DARK, [0.065, 0.065, 0.025, 16], [x * 1.04, 1.8 + y, 0.78]); for (const y of [-0.05, 0, 0.05]) k.add(new THREE.TorusGeometry(y ? 0.126 : 0.131, 0.004, 4, 20), 0xc94c33, [x * 1.04, 1.8 + y, 0.78], [PI / 2, 0, 0]); }
    tube(k, DARK, Array.from({ length: 13 }, (_, i) => [-1.02 + i * 0.17, 1.6 + (i % 2 ? -0.05 : 0.02), 0.84]), 0.006, 40, 4);
    for (let i = 0; i < 6; i++) k.ball(0xffdc92, 0.042, [-0.85 + i * 0.34, 1.51, 0.84], 1, true).cyl(DARK, [0.018, 0.018, 0.03, 8], [-0.85 + i * 0.34, 1.555, 0.84]);
    // 櫃台：蘋果糖架、棉花糖、醬料瓶、一盤章魚燒
    k.box(CREAM, [0.62, 0.07, 0.2], [-0.62, 0.895, 0.32], undefined, 0.02);
    for (let i = 0; i < 4; i++) { const x = -0.84 + i * 0.147; k.cyl(0xe8d6a8, [0.006, 0.006, 0.16, 5], [x, 0.99, 0.32]).ball(0xd9332f, 0.062, [x, 1.09, 0.32]).ball(0xff9a8a, 0.014, [x - 0.022, 1.12, 0.37]); leaf(k, x, 1.155, 0.32, 0.05, 0.6, LEAF[1]); }
    for (const [x, c, c2] of [[0.5, 0xffc8dc, 0xffb3cf], [0.82, 0xe2ecff, 0xcfdcff]]) { k.cyl(0xe8d6a8, [0.008, 0.008, 0.24, 5], [x, 0.98, 0.32]); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball(i % 2 ? c : c2, i ? 0.085 : 0.12, [x + (i ? cos(a) * 0.07 : 0), 1.17 + (i ? sin(i * 2.2) * 0.06 : 0), 0.32 + (i ? sin(a) * 0.05 : 0)]); } }
    k.cyl(CREAM, [0.13, 0.1, 0.02, 20], [0.1, 0.872, 0.36]); for (let i = 0; i < 6; i++) k.ball(0xc98a4a, 0.035, [0.045 + (i % 3) * 0.055, 0.905, 0.335 + Math.floor(i / 3) * 0.055]).ball(0x7a4326, 0.02, [0.045 + (i % 3) * 0.055, 0.932, 0.335 + Math.floor(i / 3) * 0.055], [1.2, 0.5, 1.2]);
    for (const [x, c] of [[0.27, 0xd9463c], [0.33, 0xf2c14e]]) k.cyl(c, [0.02, 0.026, 0.1, 10], [x, 0.91, 0.2]).add(new THREE.ConeGeometry(0.014, 0.04, 8), CREAM, [x, 0.98, 0.2]);
    k.sign = [[0, 2.6, 0.73], [1.12, 0.4]];
  },
  enn_mikoshi(k) {
    const [bk, red, gold, gold2] = [0x4b3a3c, 0xcf4a3a, 0xf0c24c, 0xd9a236];
    for (const z of [-0.45, 0.45]) { k.cyl(PALE, [0.042, 0.042, 2.6, 14], [0, 0.44, z], [0, 0, PI / 2]); for (const x of [-1.28, 1.28]) k.cyl(gold, [0.047, 0.047, 0.06, 14], [x, 0.44, z], [0, 0, PI / 2]); for (const x of [-1.05, 1.05]) k.add(new THREE.TorusGeometry(0.047, 0.012, 5, 14), red, [x, 0.44, z], [0, PI / 2, 0]); }
    for (const x of [-0.9, 0.9]) { k.box(WOOD, [0.08, 0.05, 1.08], [x, 0.375, 0], undefined, 0.014); for (const z of [-0.4, 0.4]) rod(k, WOOD2, 0.032, [x, 0, z * 1.18], [x, 0.36, z], 8); k.box(WOOD2, [0.045, 0.04, 0.86], [x, 0.14, 0], undefined, 0.01); }
    k.box(bk, [1.0, 0.13, 1.0], [0, 0.535, 0], undefined, 0.025).box(gold, [1.05, 0.035, 1.05], [0, 0.615, 0], undefined, 0.012).box(red, [0.92, 0.04, 0.92], [0, 0.65, 0], undefined, 0.012);
    // 小欄杆
    for (const s of [-1, 1]) for (const q of [0, 1]) { const P = (a, y, o) => (q ? [o, y, a] : [a, y, o]); k.box(red, [0.9, 0.022, 0.022], P(0, 0.77, s * 0.44), [0, q ? PI / 2 : 0, 0], 0.005); for (let i = 0; i < 6; i++) k.cyl(red, [0.01, 0.01, 0.12, 6], P(-0.4 + i * 0.16, 0.715, s * 0.44)); }
    for (const x of [-0.44, 0.44]) for (const z of [-0.44, 0.44]) k.cyl(red, [0.018, 0.018, 0.17, 8], [x, 0.735, z]).ball(gold, 0.026, [x, 0.835, z]);
    k.box(bk, [0.6, 0.56, 0.6], [0, 0.94, 0], undefined, 0.02);
    for (const x of [-0.31, 0.31]) for (const z of [-0.31, 0.31]) k.cyl(red, [0.032, 0.032, 0.58, 12], [x, 0.95, z]).cyl(gold, [0.038, 0.038, 0.03, 12], [x, 1.19, z]).cyl(gold, [0.038, 0.038, 0.03, 12], [x, 0.7, z]);
    // 四面：雙開小門（金框、圓花紋）
    for (let r = 0; r < 4; r++) { const a = (r * PI) / 2; const P = (x, y, z) => [x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a)]; for (const s of [-1, 1]) k.box(gold2, [0.17, 0.4, 0.02], P(s * 0.09, 0.93, 0.305), [0, a, 0], 0.008).box(red, [0.13, 0.35, 0.02], P(s * 0.09, 0.93, 0.312), [0, a, 0], 0.006); k.add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 18).rotateX(PI / 2), gold, P(0, 0.95, 0.325), [0, a, 0]); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; k.ball(gold, 0.018, P(cos(t) * 0.06, 0.95 + sin(t) * 0.06, 0.324)); } }
    k.box(gold, [0.76, 0.04, 0.76], [0, 1.25, 0], undefined, 0.012).box(bk, [0.9, 0.035, 0.9], [0, 1.285, 0], undefined, 0.012);
    // 金色屋頂：往上收、四個角翹起來
    const N = 10;
    const face = (u, v) => { const e = 1 - v; const w = 0.62 * e + 0.05; const a = u * 2 - 1; return [a * w, 1.31 + 0.48 * v ** 1.5 + 0.15 * Math.abs(a) ** 3 * e ** 3, w]; };
    const turn = ([x, y, z], r) => (r === 0 ? [x, y, z] : r === 1 ? [z, y, -x] : r === 2 ? [-x, y, -z] : [-z, y, x]);
    for (let r = 0; r < 4; r++) {
      cloth(k, N, 6, (u, v) => turn(face(u, v), r), (u) => (Math.floor(u * N) % 2 ? gold : 0xe8b440));
      tube(k, bk, Array.from({ length: 7 }, (_, j) => { const p = face(1, j / 6); return turn([p[0], p[1] + 0.008, p[2]], r); }), 0.02, 10, 6);
      tube(k, red, Array.from({ length: 9 }, (_, j) => { const p = face(j / 8, 0); return turn([p[0], p[1] - 0.006, p[2]], r); }), 0.015, 16, 5);
      const p = turn(face(1, 0), r); k.add(new THREE.TorusGeometry(0.04, 0.014, 6, 12, PI * 1.3), gold, [p[0], p[1] + 0.045, p[2]], [0, r * (PI / 2) + PI / 4, 0]);
      const [bx, bz] = [p[0] * 0.95, p[2] * 0.95]; k.cyl(red, [0.006, 0.006, 0.1, 5], [bx, p[1] - 0.06, bz]).ball(gold, 0.032, [bx, p[1] - 0.12, bz]).cyl(red, [0.01, 0.024, 0.11, 8], [bx, p[1] - 0.2, bz]);
      const f = turn([0, 1.5, 0.43], r); k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16).rotateX(PI / 2 - 0.75), red, f, [0, r * (PI / 2), 0]);
    }
    // 頂上的金色小鳥（圓圓的、翅膀張開、三根長尾巴）
    const y = 1.93;
    k.cyl(gold2, [0.05, 0.07, 0.06, 12], [0, 1.81, 0]).ball(gold, 0.075, [0, y, 0], [1.25, 1, 0.95]).ball(gold, 0.05, [0.095, y + 0.075, 0]).add(new THREE.ConeGeometry(0.016, 0.045, 6), red, [0.155, y + 0.072, 0], [0, 0, -PI / 2]);
    for (const s of [-1, 1]) { k.ball(0x3a2a20, 0.008, [0.125, y + 0.09, s * 0.03]); for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.075, 7, 5), i % 2 ? gold2 : gold, [-0.02 - i * 0.028, y + 0.05 + i * 0.022, s * (0.095 + i * 0.03)], [s * -0.7, 0, 0.5 + i * 0.25], [1.0, 0.24, 0.75]); }
    for (const s of [-1, 0, 1]) { tube(k, s ? gold2 : gold, [[-0.07, y, 0], [-0.16, y + 0.06, s * 0.035], [-0.24, y + 0.15, s * 0.07], [-0.29, y + 0.13, s * 0.09]], 0.014, 10, 5); k.ball(s ? red : gold, 0.024, [-0.29, y + 0.13, s * 0.09]); }
    for (const [i, c] of [[-1, gold], [0, red], [1, gold]]) k.ball(c, 0.011, [0.085 + i * 0.012, y + 0.13 - Math.abs(i) * 0.006, 0], [0.8, 1.8, 0.8]);
    k.shine = 1;
  },
};
/** 🚙 一個輪胎（中心在 x, y, z；s＝哪一側朝外） */
function jeepWheel(k, x, y, z, s) {
  const m = 0xd9d4cc;
  k.cyl(TYRE, [0.36, 0.36, 0.24, 24], [x, y, z], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.335, 0.045, 6, 24), TYRE, [x, y, z + s * 0.1]);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.add(new THREE.BoxGeometry(0.05, 0.03, 0.25), 0x45414b, [x + cos(a) * 0.365, y + sin(a) * 0.365, z], [0, 0, a + PI / 2]); }
  k.cyl(CREAM, [0.2, 0.2, 0.27, 20], [x, y, z], [PI / 2, 0, 0]).cyl(m, [0.075, 0.075, 0.3, 14], [x, y, z], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.ball(TYRE, 0.02, [x + cos(a) * 0.13, y + sin(a) * 0.13, z + s * 0.135]); }
}
const CAR_W = 1.2;
export const BIG_NEW = Object.keys(B);

let signTex = null;
function yataiSign() {
  if (signTex) return signTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 92;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf1d8';
  g.beginPath();
  g.roundRect(0, 0, 256, 92, 14);
  g.fill();
  g.fillStyle = '#d2452f';
  g.font = '900 56px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('屋　台', 128, 49);
  signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  return signTex;
}
export function buildYardBig(id, drive) {
  if (!B[id]) return null;
  const k = new Kit();
  B[id](k, drive);
  // 🏯⛱️ 坐著的人頭、耳朵會碰到屋簷和布 → 上半部整個抬高（柱子跟著變長）
  const up = { cn_pavilion: 0.36, tarp: 0.36 }[id];
  if (up) for (const q of [...k.solid, ...k.lit]) for (let i = 0, y = q.attributes.position; i < y.count; i++) if (y.getY(i) > 1.2) y.setY(i, y.getY(i) + up);
  if (id === 'jeep') for (const q of [...k.solid, ...k.lit]) q.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, CAR_W)); // 🚙 加寬，坐得下四個人
  const g = k.build();
  if (k.glow) g.userData.glow = k.glow;
  if (k.panes) {
    // 🚙 透明窗戶（合成一塊）：旁邊各 3 片、前後各 1 片
    const list = [];
    const pane = (w, h, x, y, z, ry, rz = 0) => list.push(new THREE.PlaneGeometry(w, h).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'ZYX')), new THREE.Vector3(1, 1, 1))));
    for (const s of [-1, 1]) for (const [[x, y], [w, h]] of k.panes) pane(w, h, x, y, s * 0.73, s > 0 ? 0 : PI);
    pane(1.4, 0.88, 0.75, 1.54, 0, PI / 2, 0.13);
    pane(1.4, 0.84, -1.47, 1.545, 0, -PI / 2);
    for (const q of list) q.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, CAR_W));
    const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color: 0xe6f4f2, emissive: 0xffd890, emissiveIntensity: 0.16, transparent: true, opacity: 0.24, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
    m.userData.ownMat = true;
    g.add(m);
  }
  if (k.sign) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...k.sign[1]), new THREE.MeshBasicMaterial({ map: yataiSign(), transparent: true }));
    m.position.set(...k.sign[0]);
    g.add(m);
  }
  if (k.bulbs) {
    // 💡 小燈慢慢變亮變暗（合成一塊，每顆的顏色寫在頂點上）
    const geo = new THREE.SphereGeometry(0.021, 8, 6);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), k.bulbs.length);
    const o = new THREE.Matrix4();
    k.bulbs.forEach(([x, y, z], i) => m.setMatrixAt(i, o.makeTranslation(x, y, z)));
    const base = k.bulbs.map((b) => new THREE.Color(b[3]));
    const c = new THREE.Color();
    base.forEach((b, i) => m.setColorAt(i, b));
    m.userData.ownMat = true;
    g.add(m);
    g.userData.tick = (_dt, t) => {
      base.forEach((b, i) => m.setColorAt(i, c.copy(b).multiplyScalar(0.55 + 0.45 * (0.5 + 0.5 * sin(t * 1.2 + i * 0.9)))));
      m.instanceColor.needsUpdate = true;
    };
  }
  if (k.water) {
    // ⛲ 兩層水面＋一直往上噴的水珠（合成一塊）
    const wm = new THREE.MeshStandardMaterial({ color: 0x8fd0ea, transparent: true, opacity: 0.78, roughness: 0.15 });
    k.water.forEach(([r, y], i) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-PI / 2), wm);
      m.position.y = y;
      m.userData.ownMat = !i;
      g.add(m);
    });
    const n = 34;
    const d = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 7, 5), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.9 }), n);
    d.frustumCulled = false;
    d.userData.ownMat = true;
    const o = new THREE.Object3D();
    g.add(d);
    g.userData.tick = (_dt, t) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4;
        const f = (t * 0.7 + i * 0.37) % 1;
        const low = i % 2; // 一半從頂上噴、一半從第二層的邊流下去
        const r = low ? 0.42 + f * 0.24 : 0.04 + f * 0.31;
        o.position.set(cos(a) * r, low ? 1.06 - f * f * 0.66 : 1.36 + sin(f * PI) * 0.34 - f * 0.3, sin(a) * r);
        o.scale.set(1, low ? 1.5 : 1.15, 1);
        o.updateMatrix();
        d.setMatrixAt(i, o.matrix);
      }
      d.instanceMatrix.needsUpdate = true;
    };
    g.userData.tick(0, 0.3);
  }
  if (k.shine) {
    // ⛩️ 晚上金色微微發亮
    const m = g.children[0];
    m.material = m.material.clone();
    m.material.emissive = new THREE.Color(0x3a2400);
    m.userData.ownMat = true;
    g.userData.tick = (_dt, t) => (m.material.emissiveIntensity = 0.5 + sin(t * 1.6) * 0.25);
  }
  return g;
}

/** 🚙 開著走的越野車：車身、4 個會轉的輪子、照在地上的車燈（形狀只做一次，每台車共用）→ { group, wheels } */
let carKit = null;
export function buildDriveCar() {
  if (!carKit) {
    const w = [-1, 1].map((s) => {
      const k = new Kit();
      jeepWheel(k, 0, 0, 0, s);
      const m = k.build().children[0];
      m.geometry.scale(1, 1, CAR_W);
      return m;
    });
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    // 兩道暖暖的光：越遠越寬越淡，邊邊柔柔的
    const g = c.getContext('2d');
    const im = g.createImageData(128, 64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 128; x++) {
        const u = x / 127;
        const w = 0.06 + u * 0.2;
        const q = [-0.2, 0.2].reduce((n, o) => n + Math.exp(-(((y / 63 - 0.5 - o * (1 + u * 0.3)) / w) ** 2)), 0);
        im.data.set([255, 206, 128, 255 * Math.min(1, q) * 0.42 * (1 - u) ** 1.3 * Math.min(1, u * 9) * Math.min(1, Math.min(y, 63 - y) / 9)], (y * 128 + x) * 4);
      }
    g.putImageData(im, 0, 0);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    beam.position.set(3.7, 0.07, 0);
    beam.renderOrder = 2;
    carKit = { body: buildYardBig('jeep', true), w, beam };
  }
  const group = new THREE.Group();
  group.add(carKit.body.clone(), carKit.beam.clone());
  const wheels = [];
  for (const x of [-0.98, 1.02]) for (const i of [0, 1]) {
    const m = carKit.w[i].clone();
    m.position.set(x, 0.38, (i ? 1 : -1) * 0.74 * CAR_W);
    group.add(m);
    wheels.push(m);
  }
  return { group, wheels };
}
