import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * 🏪🏛️ 12/28 作者「商店小舖模型優化、標本櫃外型優化」：營火廣場兩個大家每天看的東西換新外型
 *   位置、大小、正面方向、互動都不變；全部零件合成一塊（顏色寫在頂點上），比舊的一塊一塊拼還省
 */
class Kit {
  constructor() {
    this.solid = [];
    this.lit = [];
  }
  add(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1, lit = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const v = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v));
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (lit ? this.lit : this.solid).push(g);
    return this;
  }
  box(c, [w, h, d], p, r, bevel = 0.02) {
    return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1)), c, p, r);
  }
  cyl(c, [a, b, h, n = 14], p, r, lit = false) {
    return this.add(new THREE.CylinderGeometry(a, b, h, n), c, p, r, 1, lit);
  }
  ball(c, r0, p, s = 1, lit = false) {
    return this.add(new THREE.SphereGeometry(r0, 16, 12), c, p, [0, 0, 0], s, lit);
  }
  lathe(c, pts, p, r, n = 18, s = 1) {
    return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), c, p, r, s);
  }
  shape(c, pts, depth, p, r) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), c, p, r);
  }
  build() {
    const g = new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.solid), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    if (this.lit.length) g.add(new THREE.Mesh(mergeGeometries(this.lit), new THREE.MeshBasicMaterial({ vertexColors: true })));
    for (const q of [...this.solid, ...this.lit]) q.dispose();
    return g;
  }
}
const { PI, sin, cos } = Math;

/** 🏮 吊著的小油燈（燈罩、玻璃會亮） */
function lantern(k, x, y, z, s = 1) {
  k.cyl(0x4a3a2c, [0.006, 0.006, 0.16 * s, 5], [x, y + 0.2 * s, z]);
  k.lathe(0x3f6f62, [[0, 0.12], [0.035, 0.115], [0.07, 0.075], [0.075, 0.06], [0.02, 0.06]], [x, y, z], undefined, 14, s);
  k.lathe(0xffd98a, [[0.02, -0.055], [0.052, -0.035], [0.056, 0], [0.045, 0.045], [0.03, 0.06]], [x, y, z], undefined, 14, s).lit.push(k.solid.pop());
  k.lathe(0x3f6f62, [[0, -0.085], [0.06, -0.085], [0.066, -0.06], [0.02, -0.05]], [x, y, z], undefined, 14, s);
}
/** 🌰 松果（一片一片往上疊） */
function cone(k, x, y, z, s = 1) {
  k.lathe(0x8a5a34, [[0, 0], [0.05, 0.012], [0.042, 0.035], [0.062, 0.04], [0.05, 0.065], [0.06, 0.07], [0.042, 0.095], [0.048, 0.1], [0.024, 0.125], [0, 0.14]], [x, y, z], undefined, 10, s);
}

/** 🏪 營地小舖（正面 +z；櫃台前緣 z 0.72、寬 2.15、棚子高 2.3，跟舊的一樣） */
export function shopModel() {
  const k = new Kit();
  const oak = 0xb98252;
  const oak2 = 0xa87142;
  const dark = 0x6d4629;
  const cream = 0xf6ecd8;
  const red = 0xd9604f;
  // 地台
  k.box(0x8d6440, [2.3, 0.07, 1.25], [0, 0.035, 0.18]);
  // 櫃台：直木板（兩種木色）＋圓角檯面＋踢腳
  for (let i = 0; i < 9; i++) k.box(i % 2 ? oak : oak2, [0.215, 0.78, 0.05], [-0.88 + i * 0.22, 0.48, 0.66], undefined, 0.012);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.box(i ? oak : oak2, [0.05, 0.78, 0.28], [s * 0.97, 0.48, 0.5 - i * 0.29], undefined, 0.012);
  k.box(dark, [2.04, 0.08, 0.07], [0, 0.12, 0.68]);
  k.box(0xd9a871, [2.15, 0.07, 0.62], [0, 0.915, 0.42], undefined, 0.03);
  // 正面：圓形小木牌（松果）＋兩邊小葉子
  k.cyl(cream, [0.2, 0.2, 0.03, 28], [0, 0.5, 0.7], [PI / 2, 0, 0]);
  k.add(new THREE.TorusGeometry(0.2, 0.018, 8, 28), dark, [0, 0.5, 0.71]);
  cone(k, 0, 0.42, 0.72, 1.15);
  for (const s of [-1, 1]) k.ball(0x6f9a58, 0.05, [s * 0.09, 0.45, 0.73], [1.3, 0.55, 0.4]);
  // 柱子（圓木）＋後牆層架
  for (const x of [-1, 1]) for (const z of [-0.32, 0.62]) k.cyl(dark, [0.045, 0.055, 2.16, 10], [x, 1.1, z]);
  for (let i = 0; i < 8; i++) k.box(i % 2 ? 0x9b6b43 : 0x92633d, [0.24, 1.9, 0.035], [-0.84 + i * 0.24, 1.0, -0.34], undefined, 0.01);
  for (const y of [1.14, 1.52]) k.box(0xc99460, [1.86, 0.04, 0.24], [0, y, -0.21]);
  // 上層架：小帳篷、玩偶熊、盆栽、檯燈
  k.add(new THREE.ConeGeometry(0.17, 0.24, 4), 0x7fae9a, [-0.68, 1.66, -0.2], [0, PI / 4, 0]);
  k.shape(0x3f5f55, [[-0.05, 0], [0.05, 0], [0, 0.13]], 0.01, [-0.68, 1.545, -0.075], [-0.35, 0, 0]);
  k.ball(0xc98f5c, 0.085, [-0.26, 1.61, -0.2], [1, 1, 0.85]).ball(0xc98f5c, 0.07, [-0.26, 1.735, -0.19]).ball(0xf0d8b4, 0.03, [-0.26, 1.72, -0.125], [1, 0.8, 0.6]);
  for (const s of [-1, 1]) k.ball(0xc98f5c, 0.026, [-0.26 + s * 0.052, 1.79, -0.19]).ball(0xc98f5c, 0.03, [-0.26 + s * 0.085, 1.6, -0.15]).ball(0x2a2018, 0.008, [-0.26 + s * 0.025, 1.745, -0.125]);
  k.cyl(0xe0a07a, [0.07, 0.05, 0.1, 14], [0.2, 1.59, -0.2]);
  for (let i = 0; i < 7; i++) k.ball(i % 2 ? 0x6f9f5a : 0x86b56a, 0.055, [0.2 + cos(i * 0.9) * 0.05, 1.68 + (i % 3) * 0.035, -0.2 + sin(i * 0.9) * 0.05], [0.8, 1.3, 0.8]);
  k.cyl(0xb98252, [0.012, 0.03, 0.12, 8], [0.62, 1.6, -0.2]).add(new THREE.CylinderGeometry(0.045, 0.085, 0.1, 16), 0xffe2a4, [0.62, 1.71, -0.2], [0, 0, 0], 1, true);
  // 下層架：捲起來的毯子、果醬罐、書
  [0xd98a7c, 0xe8c98a, 0x7fa3b8].forEach((c, i) => { k.cyl(c, [0.06, 0.06, 0.2, 16], [-0.78 + (i % 2) * 0.13 + (i === 2 ? -0.065 : 0), i === 2 ? 1.325 : 1.22, -0.2], [PI / 2, 0, 0]); if (i < 2 || 1) k.add(new THREE.TorusGeometry(0.03, 0.006, 5, 14), 0xfdf4e4, [-0.78 + (i % 2) * 0.13 + (i === 2 ? -0.065 : 0), i === 2 ? 1.325 : 1.22, -0.098]); });
  [0xc9483f, 0xe8a63c, 0x8a5aa0].forEach((c, i) => k.cyl(c, [0.05, 0.05, 0.1, 14], [-0.28 + i * 0.14, 1.21, -0.18]).cyl(cream, [0.053, 0.053, 0.025, 14], [-0.28 + i * 0.14, 1.27, -0.18]));
  [[0x6f8fb0, 0.2], [0xd9826a, 0.23], [0x8fae78, 0.18], [0xe6c67c, 0.21]].forEach(([c, h], i) => k.box(c, [0.05, h, 0.15], [0.36 + i * 0.056, 1.16 + h / 2, -0.2], [0, 0, i === 3 ? -0.14 : 0], 0.008));
  k.box(0xe9d5b4, [0.2, 0.15, 0.15], [0.76, 1.235, -0.19]).box(0xc9483f, [0.03, 0.153, 0.153], [0.76, 1.235, -0.19], undefined, 0.004);
  // 檯面：秤、松果碗、小盆花、收銀木盒
  k.lathe(0xd8b48a, [[0, 0], [0.1, 0], [0.15, 0.07], [0.14, 0.07], [0.09, 0.015], [0, 0.015]], [0.02, 0.95, 0.44], undefined, 22);
  for (const [x, z] of [[-0.05, 0], [0.05, 0.02], [0, -0.06], [0.01, 0.06]]) cone(k, 0.02 + x, 0.965, 0.44 + z, 0.62);
  cone(k, 0.02, 1.02, 0.44, 0.62);
  k.box(0x9a5f3a, [0.3, 0.15, 0.22], [-0.7, 1.03, 0.42], [0, 0.12, 0]).box(0xe8c070, [0.1, 0.03, 0.02], [-0.69, 1.03, 0.535], [0, 0.12, 0], 0.008).box(cream, [0.2, 0.09, 0.02], [-0.7, 1.15, 0.4], [-0.35, 0.12, 0], 0.006);
  k.cyl(0x7fa3b8, [0.06, 0.05, 0.1, 16], [0.56, 1.0, 0.5]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.cyl(0x6f9a58, [0.005, 0.005, 0.12, 4], [0.56 + cos(a) * 0.025, 1.09, 0.5 + sin(a) * 0.025]).ball([0xf2a0a8, 0xfbe3a0, 0xf6f0ff][i % 3], 0.03, [0.56 + cos(a) * 0.045, 1.16 + (i % 2) * 0.03, 0.5 + sin(a) * 0.045], [1, 0.7, 1]); }
  k.box(cream, [0.17, 0.13, 0.17], [0.84, 1.015, 0.42], [0, -0.3, 0]).box(red, [0.035, 0.133, 0.174], [0.84, 1.015, 0.42], [0, -0.3, 0], 0.004).ball(red, 0.035, [0.84, 1.095, 0.42], [1.4, 0.6, 0.8]);
  // 遮雨棚：一條一條弧形布＋前面半圓垂邊
  const N = 8;
  const sw = 2.4 / N;
  for (let i = 0; i < N; i++) {
    const c = i % 2 ? cream : red;
    const x = -1.2 + sw * (i + 0.5);
    let [py, pz] = [2.42, -0.42];
    for (let j = 1; j <= 5; j++) {
      const u = j / 5;
      const [y, z] = [2.42 - 0.34 * u * u - 0.02 * u, -0.42 + 1.42 * u];
      k.add(new THREE.BoxGeometry(sw, 0.03, Math.hypot(y - py, z - pz) + 0.012), c, [x, (y + py) / 2, (z + pz) / 2], [Math.atan2(py - y, z - pz), 0, 0]);
      [py, pz] = [y, z];
    }
    k.box(c, [sw, 0.08, 0.028], [x, 2.03, 1.0], undefined, 0.004);
    k.add(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.028, 18, 1, false, 0, PI), c, [x, 1.995, 1.0], [PI / 2, -PI / 2, 0]);
  }
  k.cyl(dark, [0.03, 0.03, 2.5, 8], [0, 2.4, -0.42], [0, 0, PI / 2]);
  k.cyl(dark, [0.022, 0.022, 2.42, 8], [0, 2.06, 0.94], [0, 0, PI / 2]);
  for (const s of [-1, 1]) k.cyl(dark, [0.02, 0.02, 0.36, 6], [s, 1.92, 0.75], [0.72, 0, 0]);
  // 掛燈三盞、小三角旗
  lantern(k, -0.62, 1.64, 0.72);
  lantern(k, 0.62, 1.64, 0.72);
  // 旁邊：木箱裝松果、小黑板、滾著的帳篷袋
  k.box(0xb07d4e, [0.42, 0.05, 0.34], [1.32, 0.05, 0.5]);
  for (const z of [0.34, 0.66]) for (const y of [0.12, 0.23]) k.box(0xc99460, [0.44, 0.08, 0.025], [1.32, y, z], undefined, 0.006);
  for (const x of [1.11, 1.53]) for (const y of [0.12, 0.23]) k.box(0xb98252, [0.025, 0.08, 0.32], [x, y, 0.5], undefined, 0.006);
  for (let i = 0; i < 9; i++) cone(k, 1.2 + (i % 3) * 0.12, 0.17 + (i > 5 ? 0.02 : 0), 0.4 + Math.floor(i / 3) * 0.1, 0.85);
  for (const s of [-1, 1]) k.box(oak, [0.035, 0.62, 0.035], [-1.33 + s * 0.17, 0.33, 0.62], [-0.16, 0, 0], 0.008);
  k.box(0x2f4a42, [0.32, 0.42, 0.025], [-1.33, 0.4, 0.62], [-0.16, 0, 0], 0.006).box(oak, [0.4, 0.035, 0.04], [-1.33, 0.62, 0.585], [-0.16, 0, 0], 0.008).box(oak, [0.4, 0.035, 0.04], [-1.33, 0.18, 0.655], [-0.16, 0, 0], 0.008);
  k.shape(cream, [[-0.08, 0], [0.08, 0], [0, 0.12]], 0.004, [-1.33, 0.4, 0.634], [-0.16, 0, 0]);
  for (let i = 0; i < 2; i++) k.box(0xe9dcc0, [0.18 - i * 0.05, 0.014, 0.006], [-1.33, 0.34 - i * 0.045, 0.645 + i * 0.007], [-0.16, 0, 0], 0.002);
  return k.build();
}

/** 🏛️ 標本櫃外框（正面 +z；中間 2.4×1.9 的格子畫面照舊，由 campExtras.js 放） */
export const CASE_LIFT = 0.2; // 下面多一排抽屜，格子往上抬一點
export function museumModel(W = 2.6, H = 2.2, D = 0.5) {
  const k = new Kit();
  const wal = 0x8a5836;
  const wal2 = 0x74472b;
  const dark = 0x55331f;
  const brass = 0xe0b25c;
  const y0 = CASE_LIFT;
  const top = H + y0;
  const z1 = D / 2;
  // 櫃身、底座、抽屜
  k.box(wal2, [W - 0.02, top - 0.1, D - 0.06], [0, top / 2 + 0.05, -0.03]);
  k.box(dark, [W + 0.16, 0.1, D + 0.14], [0, 0.05, 0], undefined, 0.03);
  k.box(wal, [W + 0.04, 0.24, D + 0.02], [0, 0.21, 0]);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.6;
    k.box(0xa06c44, [0.54, 0.16, 0.03], [x, 0.215, z1 + 0.012], undefined, 0.012);
    for (const s of [-1, 1]) k.ball(brass, 0.018, [x + s * 0.13, 0.215, z1 + 0.04]);
    k.box(0xf4e8cc, [0.12, 0.05, 0.008], [x, 0.225, z1 + 0.03], undefined, 0.003);
  }
  // 門框：外框、中間一根細框、黃銅把手（只壓到格子的縫）
  const fy = H / 2 + 0.03 + y0;
  for (const s of [-1, 1]) k.box(wal, [0.12, H - 0.24, 0.07], [s * (W / 2 - 0.05), fy, z1 + 0.01], undefined, 0.015);
  for (const s of [-1, 1]) k.box(wal, [W, 0.08, 0.07], [0, fy + s * ((H - 0.3) / 2 + 0.03), z1 + 0.01], undefined, 0.015);
  k.box(wal, [0.026, H - 0.28, 0.03], [0, fy, z1 + 0.012], undefined, 0.008);
  for (const s of [-1, 1]) k.cyl(brass, [0.009, 0.009, 0.16, 8], [s * 0.036, fy, z1 + 0.05]).ball(brass, 0.015, [s * 0.036, fy + 0.08, z1 + 0.045]).ball(brass, 0.015, [s * 0.036, fy - 0.08, z1 + 0.045]);
  // 兩邊車床圓柱
  const col = [[0.05, 0], [0.075, 0.02], [0.075, 0.06], [0.05, 0.08], [0.058, 0.12], [0.046, 0.3], [0.046, 1.55], [0.058, 1.75], [0.05, 1.79], [0.075, 1.81], [0.075, 1.86], [0.05, 1.88]];
  for (const s of [-1, 1]) k.lathe(0xa06c44, col, [s * (W / 2 + 0.035), 0.33, z1 + 0.02], undefined, 14).add(new THREE.TorusGeometry(0.052, 0.008, 6, 16), brass, [s * (W / 2 + 0.035), 0.6, z1 + 0.02], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.052, 0.008, 6, 16), brass, [s * (W / 2 + 0.035), 1.95, z1 + 0.02], [PI / 2, 0, 0]);
  // 屋簷＋圓拱山頭，中間黃銅框放大鏡
  k.box(dark, [W + 0.3, 0.07, D + 0.24], [0, top + 0.0, 0.02], undefined, 0.025);
  k.box(wal, [W + 0.2, 0.07, D + 0.16], [0, top + 0.06, 0.02], undefined, 0.02);
  const arch = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; arch.push([-0.72 + 1.44 * u, 0.36 * sin(PI * u) ** 0.75]); }
  k.shape(wal, [[-0.72, 0], ...arch, [0.72, 0]], 0.14, [0, top + 0.09, z1 - 0.12]);
  for (let i = 0; i < 24; i++) { const [a, b] = [arch[i], arch[i + 1]]; k.add(new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.01, 0.035, 0.19), dark, [(a[0] + b[0]) / 2, top + 0.1 + (a[1] + b[1]) / 2, z1 - 0.05], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]); }
  // 山頭上的蝴蝶標本（藍色，左右兩片大翅膀）
  const cy = top + 0.25;
  const zf = z1 + 0.03;
  for (const s of [-1, 1]) {
    k.ball(0x4f86c6, 0.1, [s * 0.1, cy + 0.03, zf], [1.05, 0.72, 0.14]).ball(0x9fd0f0, 0.055, [s * 0.11, cy + 0.03, zf + 0.012], [1, 0.7, 0.14]);
    k.ball(0x6fa3d8, 0.065, [s * 0.075, cy - 0.055, zf], [0.95, 0.85, 0.16]);
    k.cyl(0x3a2a20, [0.003, 0.003, 0.07, 4], [s * 0.018, cy + 0.09, zf + 0.01], [0, 0, -s * 0.4]);
  }
  k.ball(0x3a2a20, 0.02, [0, cy, zf + 0.012], [0.7, 3.4, 0.7]);
  // 櫃頂：左邊書＋貝殼，右邊玻璃罩裡一顆水晶
  [[0x9a4b3f, 0.3], [0x3f6f62, 0.26], [0xd8a552, 0.22]].forEach(([c, w], i) => k.box(c, [w, 0.05, 0.2], [-1.02, top + 0.125 + i * 0.052, 0], [0, i * 0.18 - 0.1, 0], 0.008).box(0xf6ecd8, [w - 0.02, 0.034, 0.19], [-1.015, top + 0.125 + i * 0.052, 0.006], [0, i * 0.18 - 0.1, 0], 0.004));
  k.lathe(0xf0c8b0, [[0, 0], [0.05, 0.02], [0.06, 0.045], [0.035, 0.08], [0.04, 0.09], [0.018, 0.125], [0, 0.15]], [-1.02, top + 0.255, 0], [0, 0, 0.25], 14);
  k.cyl(dark, [0.13, 0.14, 0.04, 20], [1.02, top + 0.115, 0]);
  for (const [x, h, r, a] of [[0, 0.17, 0.034, 0], [0.05, 0.11, 0.024, -0.35], [-0.045, 0.12, 0.026, 0.3]]) k.add(new THREE.ConeGeometry(r, 0.05, 6), 0xc7a8ee, [1.02 + x - sin(a) * (h + 0.02), top + 0.135 + h + 0.02, 0], [0, 0, a]).cyl(0xb08fe0, [r, r * 0.85, h, 6], [1.02 + x - (sin(a) * h) / 2, top + 0.135 + h / 2, 0], [0, 0, a]);
  // 兩邊壁燈
  for (const s of [-1, 1]) { k.cyl(brass, [0.01, 0.01, 0.16, 6], [s * (W / 2 + 0.12), 2.1, z1 - 0.08], [0, 0, PI / 2]); lantern(k, s * (W / 2 + 0.2), 1.9, z1 - 0.08, 1.15); }
  const g = k.build();
  const dome = new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0], [0.12, 0.17], [0.1, 0.24], [0.05, 0.285], [0, 0.295]].map(([x, y]) => new THREE.Vector2(x, y)), 20), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  dome.position.set(1.02, top + 0.135, 0);
  g.add(dome);
  return g;
}
