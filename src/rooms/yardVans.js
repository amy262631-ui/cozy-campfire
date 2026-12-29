import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit as Kit0 } from './kit.js';

/** 薄的、小的看不出圓角 → 用最省的方塊 */
class Kit extends Kit0 {
  ball(c, r0, p, s = 1, lit = false) {
    return this.add(new THREE.SphereGeometry(r0, ...(r0 < 0.03 ? [5, 3] : r0 < 0.07 ? [7, 5] : [12, 8])), c, p, [0, 0, 0], s, lit);
  }
  box(c, [w, h, d], p, r, bevel = 0.02) {
    const lo = Math.min(w, h, d);
    if (lo < 0.075) return this.add(new THREE.BoxGeometry(w, h, d), c, p, r);
    return this.add(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 1.6 ? 2 : 1, Math.min(bevel, lo / 2.1)), c, p, r);
  }
}

/**
 * 🚐🚃 露營車、銀色拖車屋新外型（作者 12/29 10:49「外型有需要優化 或者互動功能」、10:50「可以模擬」）
 *   大小、位置、坐的高度跟舊的一樣；打開互動（小餐車開窗／露台亮燈）只是換兩塊顯示，形狀做一次、每台共用
 */
const { PI, sin, cos, sign, abs, min, max } = Math;
const TAU = PI * 2;
const TYRE = 0x35313a;
const DARK = 0x6d4629;
const WOOD = 0xb98252;
const PALE = 0xe3bd8c;
const LEAF = [0x6f9f5a, 0x86b56a, 0x5c8c4e];
const CHROME = 0xe4e6e6;
const BULB = [0xffdf94, 0xffb09c, 0xb4e0ff];

/** 曲面：f(i, j) → [x, y, z]；col(i, j) → 那一格的顏色（null＝挖洞） */
function skin(k, nu, nv, f, col, loop = false) {
  const g = new THREE.BufferGeometry();
  const p = [];
  const idx = [];
  const W = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i, j));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) idx.push(i * W + j, i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j, i * W + j + 1, (i + 1) * W + j + 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (loop) for (let j = 0; j <= nv; j++) {
    const v = new THREE.Vector3(n.getX(j), n.getY(j), n.getZ(j)).add(new THREE.Vector3(n.getX(nu * W + j), n.getY(nu * W + j), n.getZ(nu * W + j))).normalize();
    n.setXYZ(j, v.x, v.y, v.z);
    n.setXYZ(nu * W + j, v.x, v.y, v.z);
  }
  const by = new Map();
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const c = col(i, j);
    if (c == null) continue;
    if (!by.has(c)) by.set(c, []);
    by.get(c).push(...idx.slice((i * nv + j) * 6, (i * nv + j) * 6 + 6));
  }
  for (const [c, q] of by) {
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', g.attributes.position);
    h.setAttribute('normal', n);
    h.setIndex(q);
    k.add(h, c);
  }
}
const tube = (k, c, pts, r, seg = 24, n = 6, closed = false, lit = false) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), closed, 'catmullrom', 0.2), Math.max(3, Math.ceil(seg * 0.5)), r, Math.min(n, r < 0.01 ? 3 : 5), closed), c, [0, 0, 0], [0, 0, 0], 1, lit);
/** 圓角方框（在 x-y 平面，z 朝外） */
const rrect = (w, h, r, n = 3) => {
  const o = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) o.push([cx + cos(((a0 + i / n) * PI) / 2) * r, cy + sin(((a0 + i / n) * PI) / 2) * r]);
  return o;
};
function wheel(k, x, y, z, s, r = 0.36, rim = 0xf6efe2) {
  k.cyl(TYRE, [r, r, 0.2, 20], [x, y, z], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(r - 0.035, 0.04, 5, 14), TYRE, [x, y, z + s * 0.09]);
  k.cyl(rim, [r * 0.64, r * 0.64, 0.23, 18], [x, y, z], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(r * 0.6, 0.016, 4, 12), CHROME, [x, y, z + s * 0.118]);
  k.add(new THREE.SphereGeometry(r * 0.32, 12, 5, 0, TAU, 0, PI / 2), CHROME, [x, y, z + s * 0.112], [(s * PI) / 2, 0, 0], [1, 0.45, 1]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.cyl(0xb9ada0, [0.018, 0.018, 0.012, 5], [x + cos(a) * r * 0.47, y + sin(a) * r * 0.47, z + s * 0.117], [PI / 2, 0, 0]); }
}
/** 扇形邊的條紋遮陽棚：x0→x1、從 [y, z] 往外伸 d、往下斜 drop */
function awning(k, x0, x1, y, z, d, drop, colors) {
  const n = Math.round((x1 - x0) / 0.24);
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const c = colors[i % 2];
    const X = x0 + w * i;
    skin(k, 1, 4, (a, b) => { const u = b / 4; return [X + a * w, y - drop * u - sin(u * PI) * -0.03, z + d * u]; }, () => c);
    skin(k, 6, 1, (a, b) => [X + (a / 6) * w, y - drop - b * (0.055 + 0.075 * sin((a / 6) * PI)), z + d + 0.004], () => c);
  }
}
function garland(k, a, b, dip, n, lit) {
  const P = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sin(u * PI) * dip, a[2] + (b[2] - a[2]) * u];
  tube(k, 0x5a4a40, [0, 0.25, 0.5, 0.75, 1].map(P), 0.007, 18, 4);
  for (let i = 0; i < n; i++) { const q = P((i + 0.5) / n); k.cyl(0x5a4a40, [0.014, 0.018, 0.03, 5], [q[0], q[1] - 0.018, q[2]]); k.add(new THREE.SphereGeometry(lit ? 0.043 : 0.036, 6, 4), lit ? BULB[i % 3] : 0xf3e2bd, [q[0], q[1] - 0.062, q[2]], [0, 0, 0], [1, 1.15, 1], lit); }
}
function plant(k, x, y, z, s = 1, flower = 0) {
  k.lathe(0xd08a5e, [[0, 0], [0.1 * s, 0], [0.135 * s, 0.2 * s], [0.15 * s, 0.2 * s], [0.15 * s, 0.24 * s], [0.12 * s, 0.24 * s], [0.11 * s, 0.2 * s], [0, 0.2 * s]], [x, y, z], undefined, 12);
  for (let i = 0; i < 14; i++) { const a = i * 2.4; const r = 0.13 * s * Math.sqrt((i + 1) / 14); k.add(new THREE.SphereGeometry(0.1 * s, 6, 4), LEAF[i % 3], [x + cos(a) * r, y + (0.32 + 0.12 * (1 - r / 0.13)) * s, z + sin(a) * r], [sin(a) * 0.7, a, cos(a) * 0.7], [0.55, 1.05, 0.28]); }
  if (flower) for (let i = 0; i < 6; i++) { const a = i * 1.05; k.ball(flower, 0.032 * s, [x + cos(a) * 0.11 * s, y + (0.42 + (i % 2) * 0.05) * s, z + sin(a) * 0.11 * s]); k.ball(0xffe08a, 0.013 * s, [x + cos(a) * 0.135 * s, y + (0.43 + (i % 2) * 0.05) * s, z + sin(a) * 0.135 * s]); }
}
const glassMat = (op = 0.22) => { const m = new THREE.MeshStandardMaterial({ color: 0xe6f4f2, emissive: 0xffd890, emissiveIntensity: 0.18, transparent: true, opacity: op, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide }); return m; };

// ---------------------------------------------------------------- 🚐 露營車
const HX = 2.14;
const RC = 0.5; // 四個角的圓角
/** 周圍一圈的點（從 +x 車頭中間開始，往 +z 側走）：[x, z, 法線角度] */
const ring = (() => {
  const o = [];
  const hz = 1;
  const zs = [-0.5, -0.46, -0.24, -0.03, 0.03, 0.24, 0.46, 0.5];
  const xs = [1.64, 1.56, 1.46, 1.2, 0.94, 0.84, 0.5, 0.16, 0.02, -0.02, -0.1, -0.2, -0.55, -0.9, -0.98, -1.06, -1.4, -1.72, -1.8, -1.9];
  for (const z of zs) o.push([HX, z * hz]);
  for (let i = 1; i < 8; i++) { const a = (i / 8) * (PI / 2); o.push([HX - RC + cos(a) * RC, 0.5 + sin(a) * RC]); }
  for (const x of xs.filter((x) => x > -HX + RC)) o.push([x, 1]);
  for (let i = 0; i < 8; i++) { const a = PI / 2 + (i / 8) * (PI / 2); o.push([-HX + RC + cos(a) * RC, 0.5 + sin(a) * RC]); }
  for (const z of [...zs].reverse()) o.push([-HX, z]);
  for (let i = 1; i < 8; i++) { const a = PI + (i / 8) * (PI / 2); o.push([-HX + RC + cos(a) * RC, -0.5 + sin(a) * RC]); }
  for (const x of xs.filter((x) => x > -HX + RC).reverse()) o.push([x, -1]);
  for (let i = 0; i < 8; i++) { const a = PI * 1.5 + (i / 8) * (PI / 2); o.push([HX - RC + cos(a) * RC, -0.5 + sin(a) * RC]); }
  o.push([HX, -0.5]);
  return o;
})();
/** 每個高度的寬度、車頭往後斜 */
const camZ = (y) => (y < 0.5 ? 0.89 + (y - 0.34) * 0.3 : y < 1.35 ? 0.94 + 0.012 * sin(((y - 0.5) / 0.85) * PI) : 0.94 - (y - 1.35) * 0.075);
const smooth = (t) => { const u = min(1, max(0, t)); return u * u * (3 - 2 * u); };
const camLean = (y) => max(0, y - 1.3) * 0.2;
function camperParts() {
  const k = new Kit();
  const shut = new Kit(); // 平常：窗戶關著
  const on = new Kit(); // ☕ 小餐車打開
  const CREAM = 0xfbf1de;
  const BROWN = 0x946040;
  const pt = (i, y, inset = 0) => { const [x, z] = ring[i]; const w = camZ(y) - inset; return [x * (1 - inset / HX) - camLean(y) * (x > 0 ? smooth((x - 0.9) / 1.2) : -0.4 * smooth((-x - 1.2) / 0.9)), y, z * w]; };
  const N = ring.length - 1;
  const Y = [0.36, 0.42, 0.52, 0.72, 0.95, 1.16, 1.24];
  // 下半身（咖啡色）；輪拱另外蓋
  skin(k, N, Y.length - 1, (i, j) => pt(i, Y[j]), () => BROWN, true);
  skin(k, N, 3, (i, j) => { const p = pt(i, 1.24 + j * 0.03); const b = [0.012, 0.028, 0.028, 0.01][j]; return [p[0] * (1 + b / HX), p[1], p[2] * (1 + b)]; }, () => 0xfffaf0, true);
  skin(k, N, 2, (i, j) => pt(i, 1.33 + j * 0.035), () => CREAM, true);
  // 窗戶那一圈：只有柱子
  const isWin = (i) => {
    const [x, z] = [(ring[i][0] + ring[i + 1][0]) / 2, (ring[i][1] + ring[i + 1][1]) / 2];
    if (abs(z) > 0.98) return (x > -1.72 && x < -0.98) || (x > -0.9 && x < -0.1) || (x > 0.02 && x < 0.84 && z < 0) || (x > 0.94 && x < 1.46) || (x > 0.16 && x < 0.84 && z > 0 && false);
    if (x > 1.7) return abs(z) > 0.03 && abs(z) < 0.86;
    if (x < -2.05) return abs(z) < 0.46;
    return false;
  };
  const hatch = (i) => ring[i][1] > 0.98 && ring[i][0] > -1.75 && ring[i][0] < -0.05 && ring[i + 1][0] > -1.75 && ring[i + 1][0] < -0.05;
  skin(k, N, 5, (i, j) => pt(i, 1.4 + j * 0.13), (i) => (isWin(i) || hatch(i) ? null : CREAM), true);
  skin(shut, N, 5, (i, j) => pt(i, 1.4 + j * 0.13), (i) => (hatch(i) && !isWin(i) ? CREAM : null), true);
  // 車頂：圓圓收上去
  const RY = [[2.05, 0], [2.13, 0.012], [2.22, 0.05], [2.3, 0.12], [2.36, 0.22], [2.4, 0.36], [2.42, 0.55], [2.43, 0.8]];
  skin(k, N, RY.length - 1, (i, j) => { const [y, inset] = RY[j]; const p = pt(i, min(y, 2.1)); return [p[0] * (1 - inset / HX), y, p[2] * (1 - inset / 0.93)]; }, () => CREAM, true);
  k.box(CREAM, [3.0, 0.02, 0.5], [-0.05, 2.422, 0]);
  tube(k, 0xe9dcc4, ring.filter((_, i) => i % 2 === 0 && i < N).map((_, q) => pt(q * 2, 2.1)).map(([x, y, z]) => [x * 1.006, y, z * 1.012]), 0.014, 120, 6, true); // 雨溝
  // 窗框（白色圓角）
  const side = (x0, x1, s, y0 = 1.43, y1 = 2.02, k2 = k) => { const c = [(x0 + x1) / 2, (y0 + y1) / 2]; tube(k2, 0xfffaf0, rrect(x1 - x0, y1 - y0, 0.09).map(([x, y]) => [c[0] + x, c[1] + y, s * (camZ(c[1] + y) + 0.006)]), 0.02, 60, 6, true); };
  for (const s of [-1, 1]) { const q = s > 0 ? shut : k; side(-1.74, -0.96, s, 1.43, 2.02, q); side(-0.92, -0.08, s, 1.43, 2.02, q); side(0.92, 1.48, s); }
  side(0, 0.86, -1);
  const front = (z0, z1) => tube(k, 0xfffaf0, (() => { const o = []; const n = 10; const F = (z, y) => { const a = min(1, max(0, (abs(z) - 0.5) / 0.5)); const x = HX - RC + Math.sqrt(max(0, 1 - a * a)) * RC; return [x - camLean(y) + 0.01, y, z * camZ(y) * 1.01]; }; for (let i = 0; i <= n; i++) o.push(F(z0 + ((z1 - z0) * i) / n, 2.02)); for (let i = 0; i <= n; i++) o.push(F(z1 - ((z1 - z0) * i) / n, 1.43)); return o; })(), 0.02, 70, 6, true);
  front(0.035, 0.86); front(-0.86, -0.035);
  tube(k, 0xfffaf0, rrect(0.96, 0.58, 0.1).map(([z, y]) => [-HX - 0.006 + 0.13 * 0.3, 1.72 + y, z]), 0.02, 50, 6, true);
  // 車頭：奶油色 V 字、圓徽章、圓燈、方向燈、保險桿、雨刷、後照鏡
  const V = (z, y) => { const a = max(0, (abs(z) - 0.5) / 0.44); return [HX - RC + Math.sqrt(max(0, 1 - a * a)) * RC + 0.006, y, z * 0.95]; };
  skin(k, 20, 3, (i, j) => { const z = -0.9 + (i / 20) * 1.8; const lo = 1.245 - 0.62 * (1 - (abs(z) / 0.9) ** 0.8); return V(z, lo + (1.245 - lo) * (j / 3)); }, () => CREAM);
  tube(k, 0xfffaf0, Array.from({ length: 19 }, (_, i) => { const z = -0.9 + (i / 18) * 1.8; const q = V(z, 1.245 - 0.62 * (1 - (abs(z) / 0.9) ** 0.8)); q[0] += 0.004; return q; }), 0.014, 60, 6);
  k.cyl(0xfffaf0, [0.15, 0.15, 0.03, 28], [HX + 0.02, 1.02, 0], [0, 0, PI / 2]).cyl(BROWN, [0.125, 0.125, 0.036, 28], [HX + 0.02, 1.02, 0], [0, 0, PI / 2]);
  for (const [dy, dz, r] of [[-0.012, 0, 0.05], [0.045, 0.045, 0.026], [0.045, -0.045, 0.026], [0.012, 0.075, 0.022], [0.012, -0.075, 0.022]]) k.ball(0xfffaf0, r, [HX + 0.036, 1.02 + dy, dz], [0.3, 1, 1]); // 小熊掌徽章
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.155, 0.026, 5, 20), CHROME, [HX + 0.0, 0.84, s * 0.6], [0, PI / 2, 0]);
    k.add(new THREE.SphereGeometry(0.15, 14, 6, 0, TAU, 0, PI / 2), 0xfff3cf, [HX - 0.015, 0.84, s * 0.6], [0, 0, -PI / 2], [1, 0.5, 1], true);
    k.box(0xffa65a, [0.03, 0.055, 0.12], [HX - 0.02, 1.1, s * 0.66], [0, -s * 0.2, 0]);
    k.box(0xd9503f, [0.03, 0.2, 0.1], [-HX + 0.03, 0.95, s * 0.68], [0, s * 0.35, 0]);
    tube(k, CHROME, [[1.72, 1.5, s * 0.93], [1.8, 1.54, s * 1.05], [1.8, 1.62, s * 1.1]], 0.012, 10, 6);
    k.cyl(CHROME, [0.085, 0.085, 0.03, 18], [1.8, 1.7, s * 1.1], [0, 0, PI / 2]).cyl(0xcfe6ee, [0.07, 0.07, 0.034, 18], [1.8, 1.7, s * 1.1], [0, 0, PI / 2]);
    tube(k, 0x4a4550, [[2.03, 1.42, s * 0.12], [2.0, 1.6, s * 0.36]], 0.008, 6, 5);
  }
  for (const s of [-1, 1]) {
    tube(k, 0xf2ece0, [[s * 2.02, 0.47, -0.93], [s * 2.2, 0.47, -0.72], [s * 2.25, 0.47, 0], [s * 2.2, 0.47, 0.72], [s * 2.02, 0.47, 0.93]], 0.055, 34, 9);
    for (const z of [-0.4, 0.4]) k.box(0xf2ece0, [0.06, 0.2, 0.07], [s * 2.27, 0.49, z], undefined, 0.02);
  }
  // 輪拱＋輪子
  for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) {
    k.cyl(0x3b3540, [0.44, 0.44, 0.03, 30], [x, 0.4, s * 0.935], [PI / 2, 0, 0]);
    k.add(new THREE.TorusGeometry(0.445, 0.032, 5, 18, PI * 1.02), BROWN, [x, 0.4, s * 0.945]);
    wheel(k, x, 0.36, s * 0.86, s);
  }
  k.box(0x3b3540, [3.9, 0.12, 1.5], [0, 0.36, 0]);
  // 車門（門那一側）：門縫、把手、踏板
  for (const s of [-1, 1]) {
    tube(k, 0x7a4e33, [[0.88, 1.24, s * 0.958], [0.88, 0.5, s * 0.948]], 0.007, 8, 4);
    if (s > 0) tube(k, 0x7a4e33, [[1.52, 1.24, s * 0.958], [1.52, 0.88, s * 0.952]], 0.007, 6, 4);
    k.box(CHROME, [0.13, 0.026, 0.03], [1.02, 1.12, s * 0.975], undefined, 0.01);
  }
  k.box(0x5a4a40, [0.6, 0.04, 0.22], [0.86, 0.34, 1.02], undefined, 0.015);
  // 屋頂：掀頂帳篷罩＋衝浪板
  k.box(0xdcb583, [2.3, 0.12, 1.24], [-0.5, 2.48, 0], undefined, 0.055).box(0xc99c66, [2.34, 0.03, 1.28], [-0.5, 2.435, 0], undefined, 0.012);
  for (const x of [-1.2, 0.2]) k.box(0x8a5a3c, [0.07, 0.135, 1.29], [x, 2.482, 0], undefined, 0.02);
  k.add(new THREE.SphereGeometry(1, 16, 6), 0x8fcfc0, [-0.45, 2.585, -0.22], [0, 0, 0], [1.02, 0.028, 0.2]).add(new THREE.SphereGeometry(1, 16, 6), 0xfffaf0, [-0.45, 2.592, -0.22], [0, 0, 0], [0.98, 0.027, 0.045]);
  // 車裡：木地板、床、格子窗簾、小廚房
  k.box(PALE, [3.7, 0.05, 1.6], [-0.1, 0.62, 0]);
  k.box(0xb98252, [1.35, 0.3, 1.5], [-1.2, 0.8, 0], undefined, 0.03).box(0xfff6ea, [1.33, 0.14, 1.46], [-1.2, 1.0, 0], undefined, 0.06).box(0xe79a86, [0.95, 0.08, 1.5], [-0.98, 1.075, 0], undefined, 0.035);
  for (const z of [-0.36, 0.36]) k.box(0xfffaf0, [0.32, 0.13, 0.5], [-1.68, 1.14, z], [0, 0, -0.25], 0.06);
  k.box(0xf4ead8, [1.0, 0.72, 0.42], [0.35, 1.0, -0.62], undefined, 0.03).box(WOOD, [1.04, 0.045, 0.46], [0.35, 1.375, -0.62], undefined, 0.015);
  for (const x of [0.12, 0.58]) k.box(0xe6d8bf, [0.4, 0.5, 0.02], [x, 0.98, -0.4]).ball(0xc99c66, 0.02, [x + 0.12, 1.1, -0.38]);
  k.lathe(0xe8715c, [[0, 0], [0.09, 0], [0.1, 0.06], [0.07, 0.13], [0.03, 0.15], [0, 0.17]], [0.2, 1.4, -0.62]);
  tube(k, 0xe8715c, [[0.29, 1.45, -0.62], [0.35, 1.5, -0.62], [0.37, 1.54, -0.62]], 0.012, 8, 6);
  for (const x of [1.25]) for (const z of [-0.42, 0.42]) k.box(0xc98a62, [0.5, 0.16, 0.55], [x, 0.86, z], undefined, 0.06).box(0xc98a62, [0.14, 0.62, 0.55], [x - 0.25, 1.2, z], [0, 0, 0.1], 0.06);
  k.add(new THREE.TorusGeometry(0.17, 0.02, 5, 17), 0x5a3c2a, [1.72, 1.32, -0.42], [0, PI / 2, 0.5]);
  k.box(0xb98252, [0.3, 0.16, 1.6], [1.86, 1.24, 0], undefined, 0.05);
  // 窗簾：兩邊束起來
  const curtain = (x, s, d) => skin(s > 0 ? shut : k, 6, 4, (i, j) => { const u = i / 6; const v = j / 4; const w = 0.2 * (0.55 + 0.45 * abs(cos(v * 2.2))); return [x + d * u * w, 2.02 - v * 0.56, s * (0.875 + 0.012 * sin(u * 15)) * (1 - 0)]; }, (i) => (i % 2 ? 0xf6c9a6 : 0xfdeedd));
  for (const s of [-1, 1]) for (const [x, d] of [[-1.72, 1], [-0.98, -1], [-0.9, 1], [-0.1, -1]]) curtain(x, s, d);
  // 遮陽棚＋燈串
  awning(k, -1.84, 0.56, 2.24, 0.86, 0.66, 0.1, [0xe8b04a, 0xfff6e6]);
  for (const x of [-1.82, 0.54]) tube(k, 0xf2ece0, [[x, 2.13, 1.51], [x, 1.9, 0.95]], 0.012, 6, 6);
  garland(shut, [-1.8, 2.09, 1.5], [0.52, 2.09, 1.5], 0.1, 10, false);
  garland(on, [-1.8, 2.09, 1.5], [0.52, 2.09, 1.5], 0.1, 10, true);
  // 門口的小凳子（原本的座位）、盆栽
  k.cyl(0xe79a86, [0.22, 0.22, 0.07, 20], [1.2, 0.23, 1.28]).cyl(WOOD, [0.2, 0.2, 0.03, 20], [1.2, 0.185, 1.28]);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; k.cyl(DARK, [0.018, 0.022, 0.18, 7], [1.2 + cos(a) * 0.14, 0.09, 1.28 + sin(a) * 0.14]); }
  plant(k, -1.98, 0, 1.18, 0.95, 0xf6a9b8);
  {
    const k = on;
    // ☕ 小餐車打開：窗板往上掀、木頭檯面伸出來，擺熱可可壺、杯子、吐司
    k.box(CREAM, [1.7, 0.04, 0.62], [-0.91, 2.0, 1.22], [-0.1, 0, 0], 0.015);
    for (const x of [-1.72, -0.1]) tube(k, CHROME, [[x, 2.0, 1.45], [x, 1.62, 0.95]], 0.011, 6, 6);
    k.box(WOOD, [1.78, 0.05, 0.5], [-0.91, 1.39, 1.08], undefined, 0.018).box(0xa87142, [1.7, 0.08, 0.03], [-0.91, 1.34, 1.3]);
    for (const x of [-1.6, -0.22]) tube(k, DARK, [[x, 1.36, 1.24], [x, 1.1, 0.97]], 0.016, 6, 6);
    k.lathe(0x6fb7a6, [[0, 0], [0.11, 0], [0.12, 0.05], [0.1, 0.19], [0.085, 0.22], [0.09, 0.235], [0.03, 0.27], [0, 0.275]], [-1.42, 1.415, 1.08]).ball(0xfffaf0, 0.022, [-1.42, 1.7, 1.08]);
    tube(k, 0x6fb7a6, [[-1.33, 1.5, 1.1], [-1.24, 1.55, 1.13], [-1.21, 1.62, 1.14]], 0.016, 10, 7);
    [[-1.02, 1.14, 0xfff6ea], [-0.84, 1.05, 0xf4b9a4], [-0.68, 1.16, 0xbfe0d4]].forEach(([x, z, c]) => {
      k.lathe(c, [[0, 0], [0.05, 0], [0.056, 0.095], [0.048, 0.095], [0.046, 0.075], [0, 0.075]], [x, 1.415, z]).cyl(0x7a4a30, [0.047, 0.047, 0.008, 16], [x, 1.492, z]);
      k.add(new THREE.TorusGeometry(0.028, 0.008, 5, 10), c, [x + 0.06, 1.46, z]);
      for (const [a, b] of [[0.012, 0.01], [-0.016, -0.008]]) k.box(0xfffaf4, [0.026, 0.018, 0.024], [x + a, 1.503, z + b], [0, a * 40, 0], 0.006);
    });
    k.box(0xd9a86c, [0.42, 0.022, 0.26], [-0.36, 1.426, 1.1], undefined, 0.01);
    for (const [x, r] of [[-0.45, 0.1], [-0.36, -0.12], [-0.27, 0.06]]) k.box(0xc9864a, [0.036, 0.13, 0.15], [x, 1.5, 1.1], [0, r, -0.2], 0.014).box(0xf9e2b0, [0.04, 0.105, 0.125], [x, 1.5, 1.1], [0, r, -0.2], 0.012);
    k.add(new THREE.SphereGeometry(0.07, 14, 10), 0xffe2a0, [-0.9, 1.93, 0.62], [0, 0, 0], 1, true).add(new THREE.CylinderGeometry(0.05, 0.15, 0.11, 20, 1, true), 0x6fb7a6, [-0.9, 1.97, 0.62]);
  }
  // 玻璃（合成一塊）
  const pane = (test) => { const q = new Kit(); skin(q, N, 2, (i, j) => pt(i, 1.42 + j * 0.31, 0.012), (i) => (test(i) ? 0xffffff : null), true); return q; };
  return { k, shut, on, glass: pane((i) => isWin(i) && !hatch(i)), glassShut: pane((i) => isWin(i) && hatch(i)), steam: [[-1.21, 1.68, 1.14], [-0.85, 1.55, 1.1]], glow: { x: -0.9, y: 1.75, z: 1.45, s: 3.2 } };
}

// ---------------------------------------------------------------- 🚃 銀色拖車屋
const AX = 2.16;
/** 車身橫切面（超橢圓）：u＝前後 0～1，a＝繞一圈 */
const air = (u, a) => {
  const t = u * 2 - 1;
  const q = abs(t) < 0.5 ? 1 : (1 - ((abs(t) - 0.5) / 0.5) ** 2.6) ** 0.5;
  const c = cos(a);
  const s = sin(a);
  const e = 0.8;
  const y = 1.46 + 1.0 * sign(s) * abs(s) ** e * q;
  return [t * AX, max(0.62, y), 0.93 * sign(c) * abs(c) ** e * q];
};
function airstreamParts() {
  const k = new Kit();
  const shut = new Kit(); // 平常：燈串沒亮
  const on = new Kit(); // ✨ 露台亮燈
  const NU = 36;
  const NV = 44;
  const U = (i) => i / NU;
  const A = (j) => (j / NV) * TAU;
  const seams = [4, 8, 13, 18, 23, 28, 32];
  // 拋光鋁板：上面映天空、中間映樹影、下面映草地，一片一片深淺不同
  const tone = [[0xf4f8fb, 0xe9f0f5], [0xdfe7ee, 0xd5dee6], [0xc3ccd4, 0xb8c2cb], [0xd3d9dc, 0xc9d0d3], [0xe3e6e2, 0xd9ddd8], [0xc9cfc6, 0xbfc6bc]];
  const col = (i, j) => { const p = seams.filter((s) => s <= i).length % 2; const h = sin(A(j + 0.5)); return tone[h > 0.86 ? 0 : h > 0.6 ? 1 : h > 0.42 ? 2 : h > 0.08 ? 3 : h > -0.5 ? 4 : 5][p]; };
  skin(k, NU, NV, (i, j) => air(U(i), A(j)), col);
  // 接縫＋鉚釘
  for (const s of seams) {
    tube(k, 0xaab4bd, Array.from({ length: 33 }, (_, q) => { const [x, y, z] = air(U(s), (q / 32) * TAU); return [x, 1.46 + (y - 1.46) * 1.004, z * 1.005]; }), 0.009, 64, 3);
    for (let q = 1; q < 20; q++) { const a = -0.35 + (q / 20) * (PI + 0.7); for (const d of [0.035]) { const [x, y, z] = air(U(s) + d / (AX * 2), a); if (y > 0.75) k.add(new THREE.TetrahedronGeometry(0.014), 0xf7fafc, [x, 1.46 + (y - 1.46) * 1.006, z * 1.008]); } }
  }
  for (const a of [0.62, PI - 0.62]) tube(k, 0xaab4bd, Array.from({ length: 41 }, (_, q) => { const [x, y, z] = air(0.03 + (q / 40) * 0.94, a); return [x, y * 1.002, z * 1.006]; }), 0.008, 56, 3);
  // 薄荷色腰線
  for (const s of [0, 1]) { const a = s ? PI + 0.42 : -0.42; skin(k, 36, 2, (i, j) => { const [x, y, z] = air(0.03 + (i / 36) * 0.94, a + (s ? 1 : -1) * (j / 2) * 0.09); return [x, y, z * 1.008]; }, () => 0x6fc2b0); }
  // 窗戶：圓角鉻框、暖光玻璃、窗簾、窗台小盆栽剪影
  const win = (x, y, w, h, s, r = 0.12) => {
    const zAt = (Y) => { let best = 0; for (let j = 0; j < 200; j++) { const q = air((x / AX + 1) / 2, ((j / 200) * PI) - PI / 2); if (abs(q[1] - Y) < 0.02) best = max(best, abs(q[2])); } return best; };
    const [z0, z1] = [zAt(y - h / 2), zAt(y + h / 2)];
    const tilt = Math.atan2(z0 - z1, h);
    const P = (X, Yy, o = 0) => [x + X, y + Yy, s * ((z0 + z1) / 2 - (Yy / h) * (z0 - z1) + 0.022 + o)];
    const sh = new THREE.Shape(rrect(w, h, r).map(([a, b]) => new THREE.Vector2(a, b)));
    const fl = (c, sc, o, lit) => { const g = new THREE.ShapeGeometry(sh, 6); g.scale(sc[0], sc[1], 1); k.add(g, c, P(0, 0, o), [s > 0 ? -tilt : tilt, s > 0 ? 0 : PI, 0], 1, lit); };
    fl(0xffd98e, [1, 1], 0.0, true);
    fl(0xfff0c4, [0.72, 0.6], 0.004, true);
    for (const d of [-1, 1]) skin(k, 6, 5, (i, j) => { const v = j / 5; const wd = w * 0.24 * (0.5 + 0.5 * abs(cos(v * 2.3))); return P(d * (w / 2 - 0.02 - (i / 6) * wd), h / 2 - 0.02 - v * (h - 0.04), 0.012 + 0.006 * sin(i * 2)); }, (i) => (i % 2 ? 0x9fd4c6 : 0xe9f6f1));
    tube(k, CHROME, rrect(w + 0.03, h + 0.03, r).map(([a, b]) => P(a, b, 0.014)), 0.026, 60, 7, true);
    k.box(CHROME, [w + 0.12, 0.03, 0.06], P(0, -h / 2 - 0.03, 0.02), undefined, 0.012);
  };
  for (const s of [1, -1]) { win(-1.12, 1.72, 0.62, 0.42, s); win(-0.26, 1.72, 0.62, 0.42, s); }
  win(0.8, 1.72, 0.9, 0.42, -1);
  // 車頭大彎窗
  const wrap = (a0, a1, y0, y1, c, o, lit) => skin(k, 16, 3, (i, j) => { const th = a0 + ((a1 - a0) * i) / 16; const y = y0 + ((y1 - y0) * j) / 3; let lo = 0.5; let hi = 1; for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2; let z = 0; for (let e = 0; e < 40; e++) { const p = air(m, (e / 40) * (PI / 2)); if (p[1] <= y) z = p[2]; } if (z > abs(sin(th)) * 0.9 / 1.0) lo = m; else hi = m; } const x = (lo * 2 - 1) * AX; return [x + o, y, sin(th) * 0.9 * (1 + o)]; }, () => c);
  wrap(-1.0, 1.0, 1.5, 1.9, 0x54707e, 0.012);
  // 門：圓角、圓窗、把手、踏階
  const door = (w, h, c, o) => skin(k, 8, 16, (i, j) => { const Y = 1.36 + (j / 16 - 0.5) * h; const xx = (i / 8 - 0.5) * w * (j === 0 || j === 16 ? 0.86 : 1); let z = 0; for (let e = 0; e < 90; e++) { const p = air(((0.78 + xx) / AX + 1) / 2, (e / 90) * PI - PI / 2); if (p[1] <= Y) z = max(z, p[1] > Y - 0.06 ? p[2] : 0); } return [0.78 + xx, Y, (z || 0.9) + o]; }, () => c);
  door(0.72, 1.16, 0xaab4bd, 0.012);
  door(0.64, 1.08, 0xeef3f6, 0.026);
  k.cyl(CHROME, [0.17, 0.17, 0.03, 26], [0.78, 1.66, 0.945], [PI / 2 - 0.12, 0, 0]).cyl(0xffdc94, [0.135, 0.135, 0.036, 26], [0.78, 1.66, 0.948], [PI / 2 - 0.12, 0, 0], true);
  k.box(CHROME, [0.05, 0.16, 0.035], [0.55, 1.22, 0.985], undefined, 0.014);
  k.box(0x6d7680, [0.66, 0.05, 0.26], [0.78, 0.42, 1.0], undefined, 0.015).box(0x6d7680, [0.66, 0.05, 0.26], [0.78, 0.2, 1.14], undefined, 0.015);
  // 門上掛花圈
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.add(new THREE.SphereGeometry(0.036, 5, 3), LEAF[i % 3], [0.78 + cos(a) * 0.09, 1.3 + sin(a) * 0.09, 0.975], [0, 0, a], [1.3, 0.7, 0.5]); }
  for (const a of [0.6, 2.2, 4]) k.ball(0xf2a0a8, 0.024, [0.78 + cos(a) * 0.09, 1.3 + sin(a) * 0.09, 0.995]);
  // 底盤、輪罩、雙輪、拖桿、瓦斯桶
  k.box(0x59606a, [3.7, 0.2, 1.4], [0, 0.55, 0], undefined, 0.05);
  for (const s of [1, -1]) {
    for (const x of [-0.42, 0.18]) wheel(k, x - 0.05, 0.33, s * 0.74, s, 0.33, 0xf4f1ea);
    k.add(new THREE.TorusGeometry(0.4, 0.06, 5, 14, PI / 2), 0xdfe6ec, [0.13, 0.36, s * 0.86]).add(new THREE.TorusGeometry(0.4, 0.06, 5, 14, PI / 2), 0xdfe6ec, [-0.47, 0.36, s * 0.86], [0, 0, PI / 2]).box(0xdfe6ec, [0.62, 0.12, 0.12], [-0.17, 0.76, s * 0.86], undefined, 0.05);
  }
  tube(k, 0x4b515a, [[1.9, 0.52, 0.42], [2.5, 0.5, 0.06], [3.1, 0.5, 0]], 0.035, 10, 7); tube(k, 0x4b515a, [[1.9, 0.52, -0.42], [2.5, 0.5, -0.06], [3.1, 0.5, 0]], 0.035, 10, 7);
  k.cyl(0x4b515a, [0.03, 0.03, 0.5, 8], [2.62, 0.25, 0]).cyl(TYRE, [0.08, 0.08, 0.05, 14], [2.62, 0.08, 0], [PI / 2, 0, 0]).ball(CHROME, 0.06, [3.14, 0.52, 0]);
  for (const z of [-0.12, 0.12]) k.cyl(0xf4f1ea, [0.1, 0.1, 0.3, 16], [2.3, 0.68, z]).add(new THREE.SphereGeometry(0.1, 10, 4, 0, TAU, 0, PI / 2), 0xf4f1ea, [2.3, 0.83, z], [0, 0, 0], [1, 0.6, 1]).cyl(0x6fc2b0, [0.103, 0.103, 0.06, 16], [2.3, 0.7, z]);
  // 屋頂：圓天窗、小天線
  k.lathe(0xf4f7f9, [[0, 0.12], [0.16, 0.11], [0.24, 0.06], [0.26, 0]], [-0.6, 2.44, 0]).box(0xe9eef2, [0.5, 0.1, 0.42], [0.55, 2.48, 0], undefined, 0.04);
  // 遮陽棚＋燈串
  awning(k, -1.56, 1.32, 2.2, 0.72, 0.72, 0.16, [0x6fc2b0, 0xfffaf0]);
  for (const x of [-1.54, 1.3]) tube(k, CHROME, [[x, 2.02, 1.43], [x, 1.5, 0.94]], 0.012, 6, 6);
  for (const q of [shut, on]) garland(q, [-1.5, 1.98, 1.44], [1.26, 1.98, 1.44], 0.12, 11, q === on);
  // 🪵 露台：木板一條一條、圍欄、兩張躺椅、小圓桌＋燈、毯子、地毯
  for (let i = 0; i < 9; i++) k.box([0xc08a58, 0xb67f4d, 0xc99565][i % 3], [0.155, 0.05, 2.5], [-3.42 + i * 0.167, 0.12, 0.15], undefined, 0.012);
  for (const z of [-0.95, 0.15, 1.25]) k.box(DARK, [1.46, 0.09, 0.09], [-2.75, 0.05, z]);
  const post = (x, z) => k.cyl(0xf6efe2, [0.03, 0.034, 0.62, 9], [x, 0.44, z]).ball(0xf6efe2, 0.045, [x, 0.77, z]);
  for (const z of [-1.06, 1.36]) { for (const x of [-3.45, -2.78, -2.1]) post(x, z); for (const y of [0.42, 0.68]) k.box(0xf6efe2, [1.35, 0.035, 0.03], [-2.78, y, z], undefined, 0.012); }
  const T = (x) => [x, 1.62, 1.36];
  for (const z of [-1.06, 1.36]) k.cyl(0xa87142, [0.026, 0.032, 1.55, 9], [-3.45, 0.92, z]).ball(0xe8c060, 0.036, [-3.45, 1.71, z]);
  for (const q of [shut, on]) garland(q, [-3.45, 1.66, 1.36], [-1.75, 2.02, 0.7], 0.16, 7, q === on);
  for (const q of [shut, on]) garland(q, [-3.45, 1.66, -1.06], [-1.75, 2.02, -0.6], 0.16, 7, q === on);
  for (const q of [shut, on]) garland(q, [-3.45, 1.66, -1.06], [-3.45, 1.66, 1.36], 0.22, 9, q === on);
  k.cyl(0xf3e4cc, [0.62, 0.62, 0.012, 30], [-2.82, 0.152, 0.15]).add(new THREE.TorusGeometry(0.5, 0.018, 4, 24), 0x6fc2b0, [-2.82, 0.156, 0.15], [PI / 2, 0, 0], [1, 1, 0.4]);
  const lounge = (z, c, c2) => {
    // 木框＋軟墊（坐的高度照舊 0.4）：腳朝車尾外面、背靠拖車
    for (const s of [-1, 1]) { tube(k, 0xa87142, [[-3.3, 0.3, z + s * 0.25], [-2.7, 0.3, z + s * 0.25], [-2.42, 0.46, z + s * 0.25], [-2.26, 0.86, z + s * 0.25]], 0.024, 18, 7); for (const x of [-3.2, -2.55]) k.cyl(0xa87142, [0.02, 0.024, 0.17, 7], [x, 0.22, z + s * 0.25]); }
    for (let i = 0; i < 3; i++) k.box(c, [0.28, 0.1, 0.48], [-3.15 + i * 0.27, 0.36, z], undefined, 0.045);
    for (let i = 0; i < 2; i++) k.box(c, [0.1, 0.27, 0.48], [-2.44 + i * 0.1, 0.52 + i * 0.24, z], [0, 0, -0.42], 0.045);
    k.box(0xfffaf0, [0.1, 0.16, 0.36], [-2.39, 0.8, z], [0, 0, -0.42], 0.05);
    k.box(c2, [0.4, 0.05, 0.52], [-3.02, 0.42, z], undefined, 0.02).box(c2, [0.38, 0.2, 0.02], [-3.02, 0.33, z + 0.265], undefined, 0.008);
    for (const q of [-0.12, 0, 0.12]) k.box(0xfffaf0, [0.03, 0.053, 0.525], [-3.02 + q, 0.421, z]);
  };
  lounge(-0.55, 0xf7ecd9, 0x6fc2b0);
  lounge(0.85, 0xf7ecd9, 0xf0a58e);
  k.cyl(WOOD, [0.2, 0.2, 0.035, 24], [-2.95, 0.5, 0.15]).cyl(0xa87142, [0.028, 0.05, 0.34, 10], [-2.95, 0.31, 0.15]);
  k.lathe(0xc99c66, [[0, 0], [0.05, 0], [0.05, 0.02], [0.03, 0.03]], [-2.99, 0.518, 0.08]).add(new THREE.SphereGeometry(0.062, 10, 7), 0xffe4a8, [-2.99, 0.6, 0.08], [0, 0, 0], 1, true);
  // 📀 黑膠機（露台亮燈時會放音樂）
  k.box(0xe58f78, [0.17, 0.06, 0.14], [-2.89, 0.548, 0.22], [0, 0.3, 0], 0.018).cyl(0x2f2b33, [0.056, 0.056, 0.01, 22], [-2.895, 0.584, 0.218]).cyl(0xffd27a, [0.018, 0.018, 0.012, 12], [-2.895, 0.585, 0.218]);
  plant(k, -3.32, 0.145, -0.98, 0.9, 0xffffff);
  plant(k, -2.02, 0.145, 1.2, 1.05, 0xf6a9b8);
  return { k, shut, on, glow: { x: -2.85, y: 1.3, z: 0.15, s: 3 } };
}

// ---------------------------------------------------------------- 共用
const cache = {};
let glass = null;
let puffMat = null;
const puffGeo = new THREE.SphereGeometry(1, 9, 6);
export const VAN_IDS = ['camper', 'airstream'];
/**
 * userData.van(on, now)：打開／收起來（now＝馬上，不演）；userData.open＝現在開著沒
 * 燈串一顆一顆亮、熱氣一直往上飄；收著的時候 tick 什麼都不做
 */
export function buildVan(id) {
  if (!VAN_IDS.includes(id)) return null;
  const c = (cache[id] ??= (() => {
    const p = id === 'camper' ? camperParts() : airstreamParts();
    return { ...p, k: p.k.build(), shut: p.shut.build(), on: p.on.build(), glass: p.glass?.build(), glassShut: p.glassShut?.build() };
  })());
  glass ??= glassMat();
  const g = new THREE.Group();
  const copy = (src, to, mat) => {
    for (const m of src?.children ?? []) {
      const n = new THREE.Mesh(m.geometry, mat ?? m.material);
      n.castShadow = !mat && m.castShadow;
      n.receiveShadow = !mat && m.receiveShadow;
      n.userData.keepGeo = true; // 大家共用同一份形狀，換帳篷時不丟
      to.add(n);
    }
  };
  copy(c.k, g);
  copy(c.glass, g, glass);
  const shut = new THREE.Group();
  const on = new THREE.Group();
  g.add(shut, on);
  copy(c.shut, shut);
  copy(c.glassShut, shut, glass);
  copy(c.on, on);
  on.visible = false;
  // 燈泡（會亮的那一塊）：每台自己數亮到第幾顆 → 形狀共用、只多一份「畫到哪」
  const lit = on.children[1];
  const total = lit.geometry.attributes.position.count;
  const own = new THREE.BufferGeometry();
  for (const [n, a] of Object.entries(lit.geometry.attributes)) own.setAttribute(n, a);
  lit.geometry = own;
  const puffs = [];
  puffMat ??= new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
  for (const [x, y, z] of c.steam ?? []) for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(puffGeo, puffMat);
    m.userData.keepGeo = true;
    puffs.push({ m, x, y, z, i });
    on.add(m);
  }
  const u = g.userData;
  u.vanGlow = c.glow;
  let t0 = 9;
  let time = 0;
  u.open = false;
  u.van = (v, now = false) => {
    if (u.open === v) return;
    u.open = v;
    on.visible = v;
    shut.visible = !v;
    if (u.glowOf) u.glowOf.visible = v;
    t0 = now ? 9 : 0;
    own.setDrawRange(0, now ? Infinity : 0);
  };
  u.tick = (dt) => {
    if (!u.open) return;
    time += dt;
    if (t0 < 2) {
      t0 += dt;
      own.setDrawRange(0, t0 >= 2 ? Infinity : Math.floor(((t0 / 2) * total) / 3) * 3);
    }
    for (const { m, x, y, z, i } of puffs) {
      const q = (time * 0.4 + i / 3) % 1;
      m.position.set(x + sin(time * 1.3 + i * 2) * 0.03, y + q * 0.34, z);
      m.scale.setScalar(0.02 + 0.055 * sin(min(1, q * 1.1) * PI));
    }
  };
  if (id === 'airstream') u.glow = { x: -2.95, y: 0.7, z: 0.15, color: 0xffd090 };
  return g;
}
