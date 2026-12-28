import * as THREE from 'three';
import { Kit } from './kit.js';
import { stoneLantern } from './yardSmall.js';

/**
 * 📌⛩️ 12/28 21:20 作者「布告欄、祈福區模型優化」：營火告示牌、地藏祈福處的新外型
 *   位置、大小、擋路的地方、互動都不變；便條紙畫面在 forestRoom.js、繪馬在 shrine.js
 */
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const WOOD = 0xb98252;
const WOOD2 = 0xa87142;
const DARK = 0x6d4629;
const CREAM = 0xf8efdf;
const LEAF = [0x6f9f5a, 0x86b56a, 0x5c8c4e];
const ST = [0xbcb8ae, 0xa8a499, 0x928e84, 0xcbc7bd];
const MOSS = 0x86a865;
const RED = 0xd4554a;

function rod(k, c, r, a, b, n = 8) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  const m = p.clone().add(q).multiplyScalar(0.5);
  return k.add(g, c, [m.x, m.y, m.z]);
}
const tube = (k, c, pts, r, seg = 24, n = 6) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, n), c);
function tuft(k, x, z, s = 1, y = 0) {
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.012 * s, 0.1 * s, 4), LEAF[i % 3], [x + (i - 2) * 0.018 * s, y + 0.045 * s, z + (i % 2) * 0.02 * s], [0, 0, (2 - i) * 0.22]);
}
/** 小花（朝 +z 上方）；h＝莖多高 */
function bloom(k, x, y, z, r, c, h = 0.12) {
  k.cyl(LEAF[0], [0.006, 0.006, h, 4], [x, y + h / 2, z]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x * 9; k.add(new THREE.SphereGeometry(r * 0.52, 6, 4), c, [x + cos(a) * r * 0.55, y + h + sin(a) * r * 0.45, z + 0.01 - sin(a) * r * 0.25], [-0.5, 0, 0], [1, 1, 0.5]); }
  k.add(new THREE.SphereGeometry(r * 0.32, 6, 4), 0xffd769, [x, y + h + 0.004, z + 0.016]);
}

// ---------- 📌 告示牌 ----------
/** 木板 1.42×0.94 中心在 y 1.1（畫便條紙的那片由 forestRoom 放）；屋簷的右端給貓頭鷹停 */
export function boardModel(owlSide = 0.55, owlY = 1.66) {
  const k = new Kit();
  for (const s of [-1, 1]) {
    const x = s * 0.74;
    k.cyl(WOOD, [0.052, 0.062, 1.56, 12], [x, 0.78, -0.01]).cyl(DARK, [0.085, 0.1, 0.05, 14], [x, 0.025, -0.01]);
    rod(k, WOOD2, 0.026, [x - s * 0.02, 0.26, -0.01], [x - s * 0.24, 0.5, -0.01]);
    for (const y of [0.52, 0.545, 0.57]) k.add(new THREE.TorusGeometry(0.06, 0.009, 5, 16), 0xe8dcc0, [x, y, -0.01], [PI / 2, 0, 0]);
  }
  // 木框、背板
  k.box(WOOD2, [1.42, 0.96, 0.045], [0, 1.1, -0.018], undefined, 0.012);
  for (const s of [-1, 1]) k.box(WOOD, [1.52, 0.075, 0.09], [0, 1.1 + s * 0.475, 0.008], undefined, 0.022).box(WOOD, [0.075, 0.98, 0.09], [s * 0.705, 1.1, 0.008], undefined, 0.022);
  for (const x of [-1, 1]) for (const y of [-1, 1]) k.ball(0xe0b25c, 0.018, [x * 0.705, 1.1 + y * 0.475, 0.056], [1, 1, 0.5]);
  // 下面一格小架子：筆筒、便條紙、松果
  k.box(WOOD, [1.0, 0.03, 0.15], [0, 0.505, 0.09], undefined, 0.01);
  for (const x of [-0.42, 0.42]) k.box(WOOD2, [0.03, 0.09, 0.1], [x, 0.45, 0.07], undefined, 0.01);
  k.cyl(0x8fc1b4, [0.035, 0.03, 0.08, 14], [-0.32, 0.56, 0.1]);
  for (const [dx, c, a] of [[-0.012, 0xe8677a, 0.12], [0.01, 0xf2c14e, -0.14], [0.0, 0x6fa3d8, 0.02]]) k.cyl(c, [0.0055, 0.0055, 0.1, 6], [-0.32 + dx, 0.615, 0.1], [0.05, 0, a]).add(new THREE.ConeGeometry(0.0055, 0.018, 6), 0xf0d9b4, [-0.32 + dx - sin(a) * 0.058, 0.673, 0.103], [0, 0, a]);
  [0xfff3b0, 0xffd6dc, 0xd6e6ff].forEach((c, i) => k.box(c, [0.1, 0.012, 0.09], [-0.12, 0.527 + i * 0.012, 0.1], [0, i * 0.12 - 0.1, 0], 0.002));
  k.lathe(0x8a5a34, [[0, 0], [0.032, 0.008], [0.027, 0.022], [0.04, 0.026], [0.032, 0.042], [0.036, 0.046], [0.024, 0.066], [0.013, 0.082], [0, 0.09]], [0.28, 0.52, 0.1], undefined, 10);
  // 小屋頂：一片片紅瓦、屋脊平平的（貓頭鷹停在這裡）
  const ridge = owlY - 0.02;
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
    const x = -0.825 + i * 0.165 + (r % 2 ? 0.0 : 0);
    const c = [0xd2685a, 0xc45a4d, 0xdc7768][(i * 2 + r) % 3];
    k.box(c, [0.158, 0.022, 0.115], [x, ridge - 0.02 - r * 0.043, s * (0.055 + r * 0.082)], [s * 0.48, 0, 0], 0.009);
  }
  k.cyl(0xa84a3e, [0.028, 0.028, 1.86, 10], [0, ridge, 0], [0, 0, PI / 2]);
  for (const s of [-1, 1]) k.ball(0xa84a3e, 0.034, [s * 0.94, ridge, 0]).shape(WOOD, [[-0.2, -0.1], [0.2, -0.1], [0, 0.0]], 0.03, [s * 0.76 - 0.015, ridge - 0.02, 0], [0, PI / 2, 0]);
  // 小燈籠掛在左邊、腳邊花草
  k.cyl(DARK, [0.01, 0.01, 0.16, 5], [-0.86, 1.46, 0.0], [0, 0, PI / 2]).cyl(0x4a3a2c, [0.004, 0.004, 0.08, 4], [-0.92, 1.42, 0]);
  k.lathe(0x3f6f62, [[0, 0.09], [0.03, 0.085], [0.052, 0.055], [0.052, 0.045], [0, 0.045]], [-0.92, 1.29, 0], undefined, 12).cyl(0xffdc92, [0.034, 0.04, 0.085, 12], [-0.92, 1.293, 0], undefined, true).cyl(0x3f6f62, [0.045, 0.048, 0.016, 12], [-0.92, 1.244, 0]);
  for (const [x, z, c, h] of [[-0.72, 0.13, 0xffe08a, 0.13], [-0.58, 0.1, 0xfff6e8, 0.09], [0.6, 0.12, 0xf6b3c4, 0.12], [0.76, 0.13, 0xffe08a, 0.09], [0.86, 0.06, 0xb99aea, 0.14]]) bloom(k, x, 0, z, 0.045, c, h);
  for (const [x, z] of [[-0.78, 0.1], [-0.64, 0.14], [0.68, 0.1], [0.82, 0.12], [0.74, -0.1], [-0.76, -0.11]]) tuft(k, x, z, 1.4);
  return k.build();
}

// ---------- ⛩️ 地藏祈福處 ----------
/** 一尊圓圓的地藏：蓮花座、雙手合十、紅圍兜、毛線帽、笑眼 */
function jizo(k0, x, z, s, ry, capC, look = 0) {
  const k = new Kit();
  k.cyl(ST[2], [0.34, 0.37, 0.07, 26], [0, 0.035, 0]).cyl(ST[1], [0.27, 0.3, 0.05, 24], [0, 0.095, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.add(new THREE.SphereGeometry(0.085, 6, 5), i % 2 ? ST[0] : ST[3], [sin(a) * 0.25, 0.145, cos(a) * 0.25], [0.5, a, 0], [0.85, 0.95, 0.42]); }
  // 身體圓滾滾像麻糬（作者 12/28 21:26「石頭神明可以圓滾一點嗎」）、短短的袖子、合十的小手
  k.ball(ST[0], 0.335, [0, 0.42, 0], [1.05, 0.93, 1]);
  for (const d of [-1, 1]) { k.add(new THREE.SphereGeometry(0.115, 14, 10), ST[1], [d * 0.235, 0.47, 0.185], [0.35, 0, d * 0.75], [0.8, 1.15, 0.8]); k.add(new THREE.SphereGeometry(0.055, 10, 8), ST[3], [d * 0.03, 0.485, 0.345], [0.2, 0, d * -0.15], [0.62, 1.1, 0.75]); }
  // 頭：大大圓圓、臉頰鼓鼓的
  const hy = 0.905;
  k.ball(ST[3], 0.27, [0, hy, 0.01], [1.1, 0.95, 1.02]);
  for (const d of [-1, 1]) k.ball(ST[3], 0.115, [d * 0.15, hy - 0.075, 0.115], [1.1, 0.9, 1]).add(new THREE.SphereGeometry(0.046, 8, 6), ST[0], [d * 0.295, hy - 0.04, 0], [0, 0, 0], [0.55, 1.3, 0.85]);
  // 臉：彎彎的笑眼、小嘴、腮紅、額頭一點
  for (const d of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.036, 0.0072, 5, 14, PI), 0x5a5048, [d * 0.098, hy + 0.0 + look, 0.262], [-0.02, d * 0.34, 0]);
    k.add(new THREE.SphereGeometry(0.038, 10, 6), 0xf0a29c, [d * 0.178, hy - 0.062, 0.215], [0, d * 0.62, 0], [1, 0.66, 0.3]);
  }
  k.add(new THREE.TorusGeometry(0.023, 0.0065, 5, 12, PI), 0x5a5048, [0, hy - 0.048, 0.281], [0.1, 0, PI]);
  k.ball(ST[1], 0.013, [0, hy + 0.05, 0.277]);
  // 毛線帽（一圈一圈）、毛球
  k.add(new THREE.SphereGeometry(0.282, 20, 7, 0, TAU, 0, PI * 0.38), capC, [0, hy + 0.012, 0.004], [-0.08, 0, 0], [1.1, 0.98, 1.02]);
  for (const [r, y] of [[0.228, 0.158], [0.165, 0.222], [0.092, 0.262]]) k.add(new THREE.TorusGeometry(r, 0.01, 4, 20), new THREE.Color(capC).multiplyScalar(0.86), [0, hy + 0.012 + y, 0.004 - y * 0.08], [PI / 2 - 0.08, 0, 0], [1.1, 1.02, 1]);
  k.add(new THREE.TorusGeometry(0.268, 0.031, 6, 22), CREAM, [0, hy + 0.105, 0.012], [PI / 2 - 0.08, 0, 0], [1.09, 1.01, 1]);
  for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(i ? 0.042 : 0.058, 6, 5), CREAM, [i ? cos(i) * 0.036 : 0, hy + 0.32 + (i ? sin(i * 2.3) * 0.026 : 0), i ? sin(i) * 0.036 : 0]);
  // 紅圍兜（貼著圓肚子）＋白花邊＋蝴蝶結
  k.add(new THREE.SphereGeometry(0.345, 20, 8, PI / 2 - 0.86, 1.72, 0.62, 0.62), RED, [0, 0.42, 0], [0, 0, 0], [1.05, 0.94, 1]);
  for (let i = 0; i < 11; i++) { const a = -0.84 + i * 0.168; k.add(new THREE.SphereGeometry(0.028, 5, 4), CREAM, [sin(a) * 0.345 * 1.05 * sin(1.25), 0.42 + 0.345 * 0.94 * cos(1.25), cos(a) * 0.345 * sin(1.25)], [0, 0, 0], [1, 0.8, 0.6]); }
  for (const d of [-1, 1]) k.ball(0xb8453b, 0.04, [d * 0.047, 0.675, 0.258], [1.15, 0.7, 0.55]);
  k.ball(0x9c382f, 0.019, [0, 0.675, 0.28]);
  k.ball(MOSS, 0.07, [-0.27, 0.13, 0.2], [1.3, 0.4, 1]).ball(MOSS, 0.06, [0.2, 0.2, -0.2], [1.3, 0.45, 1]);
  k0.place(k, [x, 0.1, z], ry, s);
}
/** 會轉的小風車（地藏旁邊常插著）：回傳葉片 Group，之後每幀轉 */
function pinwheel(cols) {
  const k = new Kit();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const [c, s] = [cos(a), sin(a)]; const g = new THREE.BufferGeometry(); const P = (x, y, z) => [x * c - y * s, x * s + y * c, z]; g.setAttribute('position', new THREE.Float32BufferAttribute([...P(0, 0, 0), ...P(0.125, 0.0, 0.0), ...P(0.1, 0.075, 0.03), ...P(0, 0, 0), ...P(0.1, 0.075, 0.03), ...P(0.02, 0.05, 0.035)], 3)); g.computeVertexNormals(); k.add(g, cols[i % cols.length]); }
  k.ball(0xffe08a, 0.017, [0, 0, 0.03]);
  return k.build();
}
export function shrineModel() {
  const k = new Kit();
  // 石板廣場：三圈扇形石板、縫裡有青苔
  k.cyl(0x7f8f66, [2.6, 2.7, 0.07, 40], [0, 0.035, 0]);
  const wedge = (r0, r1, a0, a1, c, y) => { const sh = new THREE.Shape(); const n = r1 > 2 ? 3 : 4; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; sh[i ? 'lineTo' : 'moveTo'](cos(a) * r1, sin(a) * r1); } for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; sh.lineTo(cos(a) * r0, sin(a) * r0); } k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 1 }), c, [0, y, 0], [-PI / 2, 0, 0]); };
  k.cyl(ST[0], [0.42, 0.43, 0.06, 24], [0, 0.07, 0]);
  [[0.47, 1.1, 7], [1.15, 1.83, 13], [1.88, 2.55, 18]].forEach(([r0, r1, n], q) => { for (let i = 0; i < n; i++) { const w = TAU / n; const g = 0.028 / ((r0 + r1) / 2); const a = i * w + q * 0.23; wedge(r0, r1, a + g, a + w - g, new THREE.Color(ST[(i * 5 + q * 2) % 4]).multiplyScalar(0.94 + ((i * 7) % 5) * 0.018), 0.045 + ((i * 3) % 4) * 0.002); } });
  // 走進來的踏腳石
  for (let i = 0; i < 4; i++) { const x = [0.05, -0.09, 0.08, -0.03][i]; k.add(new THREE.CylinderGeometry(0.33 - i * 0.015, 0.36 - i * 0.015, 0.07, 9), ST[(i + 1) % 4], [x, 0.03, 2.95 + i * 0.55], [0, i * 1.1, 0], [1.12, 1, 0.66]); tuft(k, x + (i % 2 ? 0.42 : -0.42), 2.95 + i * 0.55, 1.6); }
  // 三尊地藏（中間紅帽、左邊鵝黃、右邊薄荷綠）
  jizo(k, 0, -1.1, 1.15, 0, RED);
  jizo(k, -0.84, -0.92, 0.85, 0.16, 0xeec06a);
  jizo(k, 0.86, -0.92, 0.88, -0.14, 0x86b8a6);
  // 石鳥居：弧形的笠木、注連繩、白紙垂
  const tz = 0.9;
  for (const s of [-1, 1]) k.cyl(ST[0], [0.088, 0.108, 1.98, 20], [s * 0.85, 1.09, tz], [0, 0, s * 0.022]).cyl(ST[2], [0.15, 0.17, 0.09, 20], [s * 0.872, 0.145, tz]).cyl(ST[1], [0.125, 0.135, 0.05, 20], [s * 0.868, 0.21, tz]);
  k.box(ST[0], [2.12, 0.12, 0.13], [0, 1.72, tz], undefined, 0.02).box(ST[1], [0.13, 0.3, 0.1], [0, 1.93, tz], undefined, 0.016);
  const beam = (w, y, h, d, lift, c) => { const N = 14; const p = (i, o) => { const u = (i / N) * 2 - 1; return [u * w, y + lift * Math.abs(u) ** 2.6 + o]; }; k.shape(c, [...Array.from({ length: N + 1 }, (_, i) => p(i, 0)), ...Array.from({ length: N + 1 }, (_, i) => p(N - i, h))], d, [0, 0, tz - d / 2]); };
  beam(1.18, 2.07, 0.11, 0.18, 0.09, ST[0]); beam(1.27, 2.175, 0.08, 0.26, 0.1, ST[2]);
  for (const [x, s] of [[-0.6, 1], [0.35, 0.8], [0.95, 0.6]]) k.ball(MOSS, 0.09 * s, [x, 2.27 + 0.08 * Math.abs(x) ** 2.4, tz], [1.7, 0.32, 1.1]);
  for (const o of [0, PI]) tube(k, o ? 0xe6cf98 : 0xd8bb7e, Array.from({ length: 64 }, (_, i) => { const u = i / 63; return [-0.75 + u * 1.5, 1.58 - 0.1 * sin(u * PI) + cos(u * 48 + o) * 0.014, tz + 0.075 + sin(u * 48 + o) * 0.014]; }), 0.022, 72, 4);
  for (const u of [0.14, 0.32, 0.68, 0.86]) { const y = 1.55 - 0.1 * sin(u * PI); for (let i = 0; i < 3; i++) k.box(0xfffdf6, [0.066, 0.068, 0.006], [-0.75 + u * 1.5 + (i % 2 ? 0.022 : -0.014), y - 0.05 - i * 0.056, tz + 0.08], [0, 0, i % 2 ? 0.2 : -0.2], 0.001); }
  // 石燈籠一對
  for (const x of [-1.75, 1.75]) k.place(stoneLantern(), [x, 0.1, 0.5], 0, 1.02);
  // 賽錢箱：斜斜的蓋、木條、銅角、一枚銅錢
  k.box(DARK, [0.82, 0.06, 0.5], [0, 0.13, -0.2], undefined, 0.014).box(WOOD2, [0.72, 0.3, 0.4], [0, 0.31, -0.2], undefined, 0.02).box(WOOD, [0.64, 0.22, 0.02], [0, 0.31, 0.005], undefined, 0.01);
  for (const s of [-1, 1]) k.box(WOOD, [0.05, 0.07, 0.46], [s * 0.36, 0.48, -0.2], undefined, 0.014).box(WOOD, [0.76, 0.07, 0.045], [0, 0.48, -0.2 + s * 0.21], undefined, 0.014);
  k.box(0x3a2a20, [0.66, 0.01, 0.38], [0, 0.452, -0.2], undefined, 0.002); for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 4), WOOD, [0, 0.478, -0.35 + i * 0.06], [PI / 4, 0, PI / 2]);
  for (const x of [-0.345, 0.345]) for (const y of [0.19, 0.42]) k.box(0xe0b25c, [0.05, 0.05, 0.02], [x, y, 0.0], undefined, 0.006);
  k.add(new THREE.TorusGeometry(0.055, 0.017, 6, 22), 0xe8bd5c, [0, 0.31, 0.022]).box(0xe8bd5c, [0.045, 0.045, 0.012], [0, 0.31, 0.018], [0, 0, PI / 4], 0.004);
  // 供花（青瓷瓶）、一盤糰子、疊石
  for (const [x, cs] of [[-0.44, [0xf6b3c4, 0xfff6e8, 0xe8677a]], [0.44, [0xffe08a, 0xfff6e8, 0xb99aea]]]) { k.lathe(0x8fb8c4, [[0, 0], [0.05, 0], [0.066, 0.05], [0.055, 0.11], [0.035, 0.15], [0.05, 0.175]], [x, 0.1, -0.52], undefined, 16); for (let i = 0; i < 6; i++) { const a = i * 1.05; const h = 0.13 + (i % 3) * 0.035; rod(k, LEAF[0], 0.005, [x, 0.25, -0.52], [x + cos(a) * 0.07, 0.25 + h, -0.52 + sin(a) * 0.05], 4); bloom(k, x + cos(a) * 0.075, 0.24 + h, -0.51 + sin(a) * 0.05, 0.042, cs[i % 3], 0.01); k.ball(LEAF[i % 3], 0.036, [x + cos(a + 0.5) * 0.05, 0.3, -0.52 + sin(a + 0.5) * 0.045], [1, 0.6, 1]); } }
  k.cyl(CREAM, [0.1, 0.06, 0.035, 20], [0, 0.535, -0.2]); for (const [x, y, z, c] of [[-0.034, 0, 0.02, 0xfffdf6], [0.036, 0, 0.018, 0xf6b3c4], [0, 0, -0.036, 0xb9d6a0], [0, 0.05, 0.002, 0xfffdf6]]) k.ball(c, 0.034, [x, 0.578 + y, -0.2 + z]);
  [[0.17, 0], [0.13, 0.1], [0.095, 0.18], [0.062, 0.245], [0.038, 0.29]].forEach(([r, y], i) => k.add(new THREE.SphereGeometry(r, 14, 9), ST[(i * 2 + 1) % 4], [1.4 + sin(i * 2) * 0.012, 0.155 + y, -0.42 + cos(i * 3) * 0.01], [0, i, 0], [1.12, 0.46, 0.95]));
  [[0.11, 0], [0.08, 0.075], [0.05, 0.13]].forEach(([r, y], i) => k.add(new THREE.SphereGeometry(r, 12, 8), ST[(i * 3) % 4], [-1.52, 0.14 + y, -0.5], [0, i, 0], [1.15, 0.48, 1]));
  // 繪馬架（右後方）：小瓦屋頂、兩根掛繪馬的橫木（高 0.85、1.25 不變）
  const r = new Kit();
  for (const x of [-0.78, 0.78]) r.box(WOOD2, [0.085, 1.5, 0.085], [x, 0.75, -0.01], undefined, 0.016).box(ST[1], [0.17, 0.08, 0.17], [x, 0.04, -0.01], undefined, 0.02);
  for (const y of [0.85, 1.25]) r.cyl(RED, [0.022, 0.022, 1.66, 10], [0, y, 0], [0, 0, PI / 2]);
  r.box(WOOD, [1.52, 0.05, 0.03], [0, 0.36, -0.02], undefined, 0.01).box(WOOD2, [1.6, 0.07, 0.06], [0, 1.45, -0.01], undefined, 0.014);
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) for (let i = 0; i < 11; i++) r.box([0x5f6b76, 0x6c7883, 0x55616c][(i * 2 + q) % 3], [0.17, 0.022, 0.12], [-0.9 + i * 0.18, 1.585 - q * 0.045, -0.01 + s * (0.055 + q * 0.085)], [s * 0.48, 0, 0], 0.009);
  r.cyl(0x47525c, [0.03, 0.03, 2.02, 10], [0, 1.605, -0.01], [0, 0, PI / 2]);
  for (const s of [-1, 1]) r.ball(0xe0b25c, 0.034, [s * 1.02, 1.605, -0.01]);
  k.place(r, [2.0, 0.1, -0.6], -0.6);
  // 草叢、苔蘚球、小蘑菇
  for (const [x, z, s] of [[-2.3, 0.9, 2], [2.35, 0.75, 1.9], [-1.4, -1.9, 2.1], [0.4, -2.2, 2], [1.35, -1.9, 1.9], [-2.45, -0.4, 1.9], [-1.0, 0.98, 1.5], [1.02, 0.96, 1.5]]) tuft(k, x, z, s, 0.08);
  for (const [x, z, s] of [[-2.1, -0.95, 1.2], [-1.75, -1.4, 0.9], [0.95, -2.0, 1.1], [2.4, 0.1, 0.8]]) k.ball(MOSS, 0.17 * s, [x, 0.1, z], [1.25, 0.6, 1.1]);
  for (const [x, z, s] of [[-1.95, -0.7, 1], [-1.86, -0.62, 0.7]]) k.cyl(CREAM, [0.02 * s, 0.028 * s, 0.1 * s, 8], [x, 0.1 + 0.05 * s, z]).add(new THREE.SphereGeometry(0.06 * s, 14, 8, 0, TAU, 0, PI / 2), RED, [x, 0.1 + 0.09 * s, z]);
  // 風車的竹竿
  const PIN = [[-1.22, 0.86, -0.72, [0xe8677a, 0xfff6e8]], [1.18, 0.92, -0.84, [0x8fc1e4, 0xfff6e8]], [-1.4, 0.66, -0.88, [0xffe08a, 0xf3a07a]]];
  for (const [x, y, z] of PIN) k.cyl(0xc6b46c, [0.009, 0.009, y - 0.1, 6], [x, 0.1 + (y - 0.1) / 2, z]);
  const g = k.build();
  const wheels = PIN.map(([x, y, z, c]) => { const w = pinwheel(c); w.position.set(x, y, z + 0.02); g.add(w); return w; });
  // 會晃的鈴鐺＋紅白繩（掛在鳥居下，整組從上面擺）
  const b = new Kit();
  b.cyl(DARK, [0.012, 0.012, 0.08, 6], [0, -0.02, 0]).ball(0xe8bd5c, 0.095, [0, -0.13, 0], [1, 0.92, 1]).add(new THREE.TorusGeometry(0.094, 0.009, 6, 24), 0xc99a3c, [0, -0.13, 0], [PI / 2, 0, 0]).box(0x6a4a20, [0.09, 0.014, 0.02], [0, -0.215, 0], undefined, 0.004).ball(0x6a4a20, 0.017, [0, -0.2, 0.03]);
  for (const o of [0, 1, 2]) { const c = [0xd4554a, 0xfffaf0, 0xd4554a][o]; tube(b, c, Array.from({ length: 24 }, (_, i) => { const u = i / 23; const a = u * 22 + (o / 3) * TAU; return [cos(a) * 0.017, -0.22 - u * 0.5, 0.03 + sin(a) * 0.017]; }), 0.0165, 36, 4); }
  b.cyl(0xd4554a, [0.034, 0.034, 0.04, 12], [0, -0.735, 0.03]).cyl(0xfffaf0, [0.026, 0.05, 0.12, 12], [0, -0.81, 0.03]);
  const bell = b.build();
  bell.position.set(0, 1.64, tz + 0.02);
  g.add(bell);
  return { group: g, bell, wheels };
}
