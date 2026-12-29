import * as THREE from 'three';
import { Kit } from './kit.js';

/**
 * 🪧📮 12/28 作者「門口擺飾與門牌優化」第 1 批：門牌 7 款＋空地牌、小型門口擺飾 13 件的新外型
 *   大小、位置、坐的高度、會亮的地方、會動的部分都跟舊的一樣；回傳 null＝還是用舊的
 */
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const WOOD = 0xb98252;
const WOOD2 = 0xa87142;
const DARK = 0x6d4629;
const CREAM = 0xf8efdf;
const LEAF = [0x6f9f5a, 0x86b56a, 0x5c8c4e];
const IRON = 0x3c3a40;

/** 🌼 小花（五片花瓣＋花心，面向 +z） */
function flower(k, x, y, z, r, c, ry = 0, core = 0xffd769) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + x * 9;
    k.add(new THREE.SphereGeometry(r * 0.52, 6, 4), c, [x + cos(a) * r * 0.55 * cos(ry), y + sin(a) * r * 0.55, z - cos(a) * r * 0.55 * sin(ry)], [0, ry, 0], [1, 1, 0.45]);
  }
  k.add(new THREE.SphereGeometry(r * 0.32, 6, 4), core, [x + sin(ry) * r * 0.2, y, z + cos(ry) * r * 0.2]);
}
/** 🍃 一片葉子（面向 +z，a＝往哪邊指） */
const leaf = (k, x, y, z, l, a, c, t = 0) => k.add(new THREE.SphereGeometry(l * 0.5, 6, 4), c, [x + cos(a) * l * 0.4, y + sin(a) * l * 0.4, z], [t, 0, a], [1, 0.42, 0.2]);
/** 🌿 地上一小叢草 */
function tuft(k, x, z, s = 1) {
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.012 * s, 0.1 * s, 4), LEAF[i % 3], [x + (i - 2) * 0.018 * s, 0.045 * s, z + (i % 2) * 0.02 * s], [0, 0, (2 - i) * 0.22]);
}
/** 蝴蝶結（面向 +z） */
function bow(k, x, y, z, s, c) {
  for (const d of [-1, 1]) {
    k.add(new THREE.SphereGeometry(0.06 * s, 12, 8), c, [x + d * 0.062 * s, y + 0.008 * s, z], [0, 0, d * 0.35], [1.15, 0.72, 0.5]);
    k.box(c, [0.034 * s, 0.13 * s, 0.014 * s], [x + d * 0.04 * s, y - 0.09 * s, z - 0.004], [0, 0, d * 0.32], 0.006 * s);
  }
  k.ball(new THREE.Color(c).multiplyScalar(0.82), 0.026 * s, [x, y, z + 0.018 * s]);
}

// ---------- 🪧 門牌 ----------
/** 每一款字要貼在哪裡：[寬, 高, x, y, z]（campgroundRoom 用 signModels.js 的 plate 貼上去） */
export const SIGN_PLATE = { wood: [0.62, 0.31, 0, 0.74, 0.062], stone: [0.66, 0.33, 0, 0.34, 0.238], mailbox: [0.6, 0.3, 0, 0.62, 0.082], lantern: [0.6, 0.3, 0.05, 0.75, 0.05], wreath: [0.62, 0.31, 0, 0.78, 0.045], star: [0.56, 0.28, -0.02, 0.95, 0.045], galaxy: [0.66, 0.33, 0, 0.7, 0.045], empty: [0.46, 0.22, 0, 0.62, 0.06] };
export function buildSignModel(style) {
  const k = new Kit();
  let glow = null;
  const twinkle = [];
  if (style === 'stone') {
    const rock = (x, y, z, r, s, c, seed) => {
      const g = new THREE.SphereGeometry(r, 22, 14);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [a, b, d] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r];
        const n = 1 + 0.05 * sin(a * 5 + seed) + 0.045 * sin(b * 6 + seed * 2) + 0.03 * sin(d * 7 + a * 4);
        p.setXYZ(i, a * r * n, b * r * n, d * r * n);
      }
      g.computeVertexNormals();
      k.add(g, c, [x, y, z], [0, 0, 0], s);
    };
    rock(0, 0.3, -0.03, 0.44, [1.12, 0.82, 0.48], 0xa9a69f, 1);
    k.box(0xc9c5bb, [0.72, 0.37, 0.07], [0, 0.34, 0.2], [0, 0, 0], 0.04);
    rock(0.45, 0.09, 0.1, 0.15, [1.1, 0.8, 0.9], 0x8f8b84, 3);
    rock(-0.46, 0.07, 0.13, 0.11, [1.2, 0.75, 1], 0xb5b1a8, 5);
    for (const [x, y, z, s] of [[-0.3, 0.6, 0.02, 1], [-0.18, 0.645, 0, 0.8], [0.36, 0.53, 0.03, 0.7], [0.47, 0.19, 0.12, 0.6]]) k.ball(0x86a865, 0.075 * s, [x, y, z], [1.5, 0.45, 1.1]);
    tuft(k, -0.3, 0.24, 1.3);
    tuft(k, 0.26, 0.25, 1.1);
    flower(k, -0.4, 0.17, 0.23, 0.045, 0xfff6e8);
    flower(k, 0.32, 0.13, 0.27, 0.04, 0xf5b5c4);
  } else if (style === 'mailbox') {
    k.cyl(DARK, [0.045, 0.052, 1.02, 12], [0, 0.51, 0]);
    k.cyl(0x8d6440, [0.09, 0.11, 0.05, 14], [0, 0.025, 0]);
    k.box(0xd65a4c, [0.44, 0.24, 0.3], [0, 1.1, 0], undefined, 0.03);
    k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 22, 1, false, 0, PI), 0xd65a4c, [0, 1.21, 0], [PI / 2, 0, PI / 2].map((v, i) => (i === 0 ? 0 : i === 2 ? PI / 2 : 0)));
    k.box(CREAM, [0.26, 0.022, 0.012], [0, 1.2, 0.152], undefined, 0.005).box(0xb8463a, [0.32, 0.17, 0.014], [0, 1.115, 0.149], undefined, 0.02);
    k.ball(0xf2c14e, 0.018, [0, 1.09, 0.165]);
    k.box(0xf2c14e, [0.02, 0.2, 0.03], [0.232, 1.22, 0.08], undefined, 0.006).box(0xf2c14e, [0.022, 0.08, 0.1], [0.233, 1.3, 0.045], undefined, 0.01);
    for (const x of [-0.24, 0.24]) k.cyl(0xb9a68a, [0.007, 0.007, 0.2, 6], [x, 0.86, 0.045]);
    k.box(DARK, [0.56, 0.035, 0.05], [0, 0.955, 0.04], undefined, 0.012);
    k.box(0xe2bd8c, [0.7, 0.37, 0.045], [0, 0.62, 0.045], undefined, 0.04).box(CREAM, [0.64, 0.31, 0.02], [0, 0.62, 0.066], undefined, 0.03);
    tuft(k, -0.12, 0.06, 1.2);
    flower(k, 0.13, 0.11, 0.06, 0.04, 0xf6c3d0);
    k.cyl(LEAF[0], [0.005, 0.005, 0.1, 4], [0.13, 0.05, 0.055]);
  } else if (style === 'lantern') {
    k.cyl(DARK, [0.042, 0.05, 1.32, 12], [-0.36, 0.66, 0]).ball(DARK, 0.05, [-0.36, 1.33, 0]);
    k.cyl(DARK, [0.022, 0.026, 0.52, 10], [-0.12, 1.24, 0], [0, 0, PI / 2]).cyl(DARK, [0.016, 0.016, 0.22, 8], [-0.27, 1.15, 0], [0, 0, -PI / 4]);
    k.box(DARK, [0.76, 0.42, 0.045], [0.05, 0.75, 0], undefined, 0.03).box(WOOD, [0.69, 0.35, 0.036], [0.05, 0.75, 0.015], undefined, 0.025);
    k.cyl(0x4a3a2c, [0.005, 0.005, 0.09, 5], [0.1, 1.2, 0]);
    k.cyl(0x3a2a22, [0.058, 0.066, 0.03, 16], [0.1, 1.15, 0]).cyl(0x3a2a22, [0.066, 0.058, 0.03, 16], [0.1, 0.945 + 0.02, 0]);
    k.add(new THREE.LatheGeometry([[0.055, -0.085], [0.1, -0.055], [0.118, 0], [0.1, 0.055], [0.055, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)), 20), 0xffa65c, [0.1, 1.058, 0], [0, 0, 0], 1, true);
    for (const y of [-0.055, -0.02, 0.02, 0.055]) k.add(new THREE.TorusGeometry(y === -0.055 || y === 0.055 ? 0.101 : 0.116, 0.004, 5, 24), 0xc2602e, [0.1, 1.058 + y, 0], [PI / 2, 0, 0]);
    k.cyl(0xd94f3c, [0.006, 0.016, 0.08, 8], [0.1, 0.91, 0]);
    tuft(k, -0.42, 0.06, 1.2);
    glow = { x: 0.1, y: 1.05, z: 0, color: 0xff9a50 };
  } else if (style === 'wreath') {
    for (const x of [-0.27, 0.27]) k.cyl(0xe9dcc6, [0.032, 0.038, 0.62, 12], [x, 0.31, -0.01]);
    k.box(0xfffaf0, [0.76, 0.44, 0.045], [0, 0.78, 0], undefined, 0.09);
    const C = [0xf5a9ba, 0xffd77a, 0xcdb0f2, 0xffffff, 0xf58f8f];
    const at = (i, n) => { const a = (i / n) * TAU; const e = 0.72; return [Math.sign(cos(a)) * Math.abs(cos(a)) ** e * 0.41, 0.78 + Math.sign(sin(a)) * Math.abs(sin(a)) ** e * 0.245]; };
    for (let i = 0; i < 34; i++) { const [x, y] = at(i + 0.4, 34); leaf(k, x, y, 0.03, 0.085, Math.atan2(y - 0.78, x) + (i % 2 ? 1 : -1), LEAF[i % 3]); }
    for (let i = 0; i < 15; i++) { const [x, y] = at(i + (i % 2) * 0.12, 15); flower(k, x, y, 0.055, i % 3 === 0 ? 0.056 : 0.043, C[i % 5]); }
    bow(k, 0, 0.545, 0.075, 0.85, 0xf08ba2);
  } else if (style === 'star') {
    k.cyl(DARK, [0.042, 0.05, 1.4, 12], [-0.44, 0.7, 0]).ball(DARK, 0.05, [-0.44, 1.41, 0]);
    k.cyl(DARK, [0.022, 0.026, 0.68, 10], [-0.12, 1.33, 0], [0, 0, PI / 2]).ball(DARK, 0.03, [0.23, 1.33, 0]);
    for (const x of [-0.24, 0.2]) k.cyl(0xe2d8c4, [0.006, 0.006, 0.2, 5], [x, 1.23, 0]);
    k.box(0xe8c878, [0.68, 0.36, 0.035], [-0.02, 0.95, 0], undefined, 0.05).box(0x33466f, [0.63, 0.31, 0.033], [-0.02, 0.95, 0.014], undefined, 0.04);
    const S = (x, y, z, r, c = 0xffe07a) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + PI / 2; const q = i % 2 ? r * 0.52 : r; return new THREE.Vector2(cos(a) * q, sin(a) * q); })), { depth: r * 0.25, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.16, bevelSegments: 3 }); g.translate(0, 0, -r * 0.12); k.add(g, c, [x, y, z], [0, 0, 0], 1, true); twinkle.push([x, y, z]); };
    S(0.1, 1.47, 0, 0.1);
    S(-0.31, 1.13, 0.03, 0.038, 0xfff0b0);
    S(0.3, 1.1, 0.03, 0.032, 0xfff0b0);
    S(0.27, 0.8, 0.05, 0.036, 0xfff0b0);
    S(-0.34, 0.79, 0.05, 0.026, 0xfff0b0);
    glow = { x: 0.1, y: 1.47, z: 0, color: 0xffe08a };
  } else if (style === 'galaxy') {
    for (const x of [-0.29, 0.29]) k.cyl(0x8f9cc8, [0.03, 0.036, 0.56, 12], [x, 0.28, -0.012]).ball(0xe8cf8a, 0.042, [x, 0.03, 0], [1.2, 0.6, 1.2]);
    const half = (r, dy = 0) => { const p = [[-r, 0.0 - dy], [r, 0.0 - dy]]; for (let i = 0; i <= 28; i++) { const a = (i / 28) * PI; p.push([cos(a) * r, 0.2 + sin(a) * r * 0.86]); } return p; };
    // 每一層的背面要錯開，貼齊會閃（作者 12/29 19:56）
    k.shape(0xe8cf8a, half(0.465, 0.022), 0.045, [0, 0.475, -0.025]);
    k.shape(0x222c5e, half(0.435), 0.067, [0, 0.48, -0.036]);
    k.shape(0x2f3d7c, half(0.33).map(([x, y]) => [x, y * 0.94 + 0.02]), 0.035, [0, 0.49, 0]);
    // 小月亮＋土星＋一圈會亮的星星
    // 🌙 標準彎月：大圓挖掉一個小圓，兩端尖尖的（作者 12/28 21:04）
    const [R, r, d] = [0.064, 0.053, 0.029];
    const mx = (R * R - r * r + d * d) / (2 * d);
    const my = Math.sqrt(R * R - mx * mx);
    const [p, q] = [Math.atan2(my, mx), Math.atan2(my, mx - d)];
    const moon = new THREE.Shape();
    for (let i = 0; i <= 28; i++) { const a = p + (i / 28) * (TAU - p * 2); moon[i ? 'lineTo' : 'moveTo'](cos(a) * R, sin(a) * R); }
    for (let i = 1; i < 24; i++) { const a = TAU - q - (i / 24) * (TAU - q * 2); moon.lineTo(d + cos(a) * r, sin(a) * r); }
    k.add(new THREE.ExtrudeGeometry(moon, { depth: 0.012, bevelEnabled: false }), 0xfff0b8, [-0.205, 0.925, 0.034], [0, 0, 0.45], 1, true);
    k.add(new THREE.SphereGeometry(0.034, 12, 10), 0xf6b8d0, [0.21, 0.93, 0.088], [0, 0, 0], 1, true).add(new THREE.TorusGeometry(0.056, 0.006, 6, 28), 0xffe6a8, [0.21, 0.93, 0.088], [1.2, 0.3, 0], 1, true);
    for (let i = 0; i < 11; i++) { const a = PI * (0.03 + (i / 10) * 0.94); const [x, y] = [cos(a) * 0.45, 0.68 + sin(a) * 0.39]; k.add(new THREE.OctahedronGeometry(0.018 + (i % 3) * 0.008, 0), i % 2 ? 0xcfe6ff : 0xfff2b0, [x, y, 0.045], [0, 0, 0], [1, 1.35, 0.6], true); twinkle.push([x, y, 0.045]); }
    glow = { x: 0, y: 0.9, z: 0.05, color: 0x9ab8ff };
  } else if (style === 'empty') {
    k.cyl(DARK, [0.03, 0.04, 0.74, 10], [0, 0.37, 0]).box(WOOD, [0.54, 0.28, 0.035], [0, 0.62, 0.02], undefined, 0.03).box(0xe6cba0, [0.49, 0.235, 0.028], [0, 0.62, 0.033], undefined, 0.025);
    tuft(k, 0.05, 0.05, 1.1);
  } else {
    k.cyl(DARK, [0.042, 0.052, 0.98, 12], [0, 0.49, 0]);
    for (let i = 0; i < 3; i++) k.box(i % 2 ? WOOD2 : WOOD, [0.7 - (i % 2) * 0.02, 0.118, 0.045], [(i % 2) * 0.012, 0.625 + i * 0.118, 0.032], undefined, 0.014);
    for (const x of [-0.28, 0.28]) k.box(DARK, [0.03, 0.37, 0.03], [x, 0.742, -0.002], undefined, 0.008);
    // 小屋頂
    for (const s of [-1, 1]) k.box(0xc9664f, [0.45, 0.034, 0.17], [s * 0.198, 0.985, 0.02], [0, 0, -s * 0.36], 0.012);
    k.cyl(0xa84e3b, [0.02, 0.02, 0.18, 8], [0, 1.062, 0.02], [PI / 2, 0, 0]);
    tuft(k, -0.1, 0.05, 1.3);
    tuft(k, 0.11, 0.03, 1);
    flower(k, 0.16, 0.1, 0.05, 0.036, 0xffe08a, 0, 0xe0a040);
  }
  const g = k.build();
  if (glow) g.userData.glow = glow;
  if (twinkle.length) {
    // ✨ 會亮的部分輕輕閃（自己一份材質，拆掉時一起丟）
    const m = g.children[1];
    m.material = m.material.clone();
    m.userData.ownMat = true;
    g.userData.tick = (_dt, t) => m.material.color.setScalar(0.86 + 0.2 * sin(t * 2.4) * sin(t * 1.1 + 1));
  }
  return g;
}

// ---------- 🏡 小型門口擺飾 ----------
export const SMALL_NEW = ['mailbox', 'bbq', 'bench', 'bistro', 'firestool', 'swing', 'xm_doorwreath', 'jp_lantern', 'jp_fence', 'eu_lamp', 'eu_planter', 'cn_redlanterns', 'cn_lions'];
function cushion(k, c, [w, h, d], p, r, line = CREAM) {
  k.box(c, [w, h, d], p, r, h * 0.48);
  if (line) for (const x of [-0.25, 0.25]) k.ball(line, 0.012, [p[0] + x * w, p[1] + h * 0.5, p[2]], [1, 0.5, 1]);
}
const B = {
  mailbox(k) {
    k.cyl(0x8d6440, [0.12, 0.15, 0.06, 16], [0, 0.03, 0]).cyl(DARK, [0.05, 0.06, 1.0, 12], [0, 0.5, 0]);
    k.cyl(WOOD, [0.022, 0.022, 0.3, 8], [0.09, 0.86, 0], [0, 0, 0.7]).cyl(WOOD, [0.022, 0.022, 0.3, 8], [-0.09, 0.86, 0], [0, 0, -0.7]);
    k.box(WOOD2, [0.46, 0.045, 0.3], [0, 0.975, 0], undefined, 0.015);
    k.box(0xd9574a, [0.52, 0.3, 0.34], [0, 1.15, 0], undefined, 0.035);
    k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.52, 24, 1, false, 0, PI), 0xd9574a, [0, 1.3, 0], [0, 0, PI / 2]);
    // 信箱門（+x 那一頭，圓拱形）
    const arch = (r, h) => [[-r, 0], [r, 0], ...Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * PI; return [cos(a) * r, h + sin(a) * r]; })];
    k.shape(CREAM, arch(0.155, 0.27), 0.012, [0.258, 1.01, 0], [0, PI / 2, 0]).shape(0xc04a3e, arch(0.135, 0.265), 0.02, [0.258, 1.025, 0], [0, PI / 2, 0]);
    k.ball(0xf2c14e, 0.022, [0.295, 1.33, 0]).box(0xf2c14e, [0.012, 0.02, 0.13], [0.28, 1.18, 0], undefined, 0.005);
    // 小旗子、側面白色信封圖案
    k.box(0xf2c14e, [0.03, 0.2, 0.022], [-0.1, 1.34, 0.185], undefined, 0.008).box(0xf2c14e, [0.13, 0.085, 0.024], [-0.05, 1.405, 0.186], undefined, 0.014).cyl(0xd9a23a, [0.02, 0.02, 0.03, 10], [-0.1, 1.25, 0.185], [PI / 2, 0, 0]);
    k.box(CREAM, [0.17, 0.11, 0.01], [0.08, 1.15, 0.172], undefined, 0.012);
    for (const s of [-1, 1]) k.box(0xd9b48a, [0.1, 0.009, 0.006], [0.08 + s * 0.04, 1.17, 0.178], [0, 0, s * 0.62], 0.002);
    k.ball(0xe0705e, 0.013, [0.08, 1.143, 0.18], [1, 1, 0.5]);
    // 腳邊的花草
    for (const [x, z] of [[-0.13, 0.1], [0.14, 0.09], [0.02, 0.16]]) tuft(k, x, z, 1.5);
    for (const [x, z, c] of [[-0.17, 0.13, 0xf6b3c4], [0.18, 0.12, 0xffe08a], [0.05, 0.19, 0xffffff]]) k.cyl(LEAF[0], [0.006, 0.006, 0.14, 4], [x, 0.07, z]), flower(k, x, 0.15, z, 0.045, c);
  },
  // 顏色照舊的黑爐身、深色腳（作者 12/28 21:04「烤肉爐顏色不改，外型可以」）
  bbq(k) {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; k.cyl(0x5a3c26, [0.024, 0.03, 0.72, 10], [cos(a) * 0.25, 0.35, sin(a) * 0.25], [-sin(a) * 0.24, 0, cos(a) * 0.24]); }
    k.add(new THREE.CylinderGeometry(0.275, 0.275, 0.018, 24), 0x8f8a86, [0, 0.27, 0]);
    k.lathe(0x2a2522, [[0, 0.46], [0.16, 0.48], [0.3, 0.57], [0.385, 0.7], [0.4, 0.83], [0.37, 0.83]], [0, 0, 0], undefined, 30);
    k.add(new THREE.TorusGeometry(0.4, 0.016, 8, 36), 0xe9e4dc, [0, 0.84, 0], [PI / 2, 0, 0]);
    k.lathe(0x3a3330, [[0.405, 0.85], [0.395, 0.95], [0.33, 1.06], [0.2, 1.135], [0, 1.16]], [0, 0, 0], undefined, 30);
    k.add(new THREE.TorusGeometry(0.4, 0.011, 8, 36), 0xe9e4dc, [0, 0.862, 0], [PI / 2, 0, 0]);
    // 把手、溫度計、通風孔
    for (const s of [-1, 1]) k.cyl(0xb9b4ac, [0.009, 0.009, 0.06, 6], [s * 0.07, 1.175, 0]);
    k.cyl(WOOD, [0.024, 0.024, 0.2, 12], [0, 1.21, 0], [0, 0, PI / 2]);
    k.cyl(0xf4efe6, [0.045, 0.045, 0.02, 18], [0, 1.0, 0.37], [PI / 2 - 0.6, 0, 0]).box(0xd0574a, [0.006, 0.035, 0.006], [0.006, 1.012, 0.384], [-0.6, 0, -0.5], 0.002);
    k.cyl(0xb9b4ac, [0.05, 0.05, 0.012, 16], [0.2, 1.125, -0.08], [0.3, 0, -0.5]);
    // 旁邊的小木板：夾子＋兩串烤肉
    k.box(0xd9a871, [0.27, 0.03, 0.3], [0.53, 0.8, 0], undefined, 0.012).cyl(0xb9b4ac, [0.01, 0.01, 0.3, 6], [0.5, 0.778, 0.08], [0, 0, PI / 2]).cyl(0xb9b4ac, [0.01, 0.01, 0.3, 6], [0.5, 0.778, -0.08], [0, 0, PI / 2]);
    k.lathe(CREAM, [[0, 0], [0.09, 0], [0.115, 0.018], [0.09, 0.012], [0, 0.01]], [0.54, 0.816, 0.03], undefined, 20);
    for (const z of [-0.0, 0.06]) { k.cyl(0xe6cfa0, [0.004, 0.004, 0.24, 5], [0.54, 0.845, z], [0, 0, PI / 2]); [0xa85a38, 0x86b56a, 0xe8a63c, 0xa85a38].forEach((c, i) => k.box(c, [0.036, 0.034, 0.036], [0.485 + i * 0.04, 0.845, z], [0.2 * i, 0, 0], 0.009)); }
    k.smoke = 1;
  },
  bench(k) {
    // 剖半圓木：樹皮有紋路、切面看得到年輪
    k.add(new THREE.CylinderGeometry(0.22, 0.22, 1.75, 26, 1, false, PI, PI), 0x8a5c3a, [0, 0.4, 0], [0, 0, PI / 2]);
    for (let i = 0; i < 7; i++) { const a = PI * (0.13 + i * 0.123); k.cyl(i % 2 ? 0x74492c : 0x9a6a45, [0.013, 0.013, 1.5 - (i % 3) * 0.18, 6], [(i % 2) * 0.05 - 0.02, 0.4 - sin(a) * 0.216, cos(a) * 0.216], [0, 0, PI / 2]); }
    k.box(0xe3bd8c, [1.76, 0.03, 0.44], [0, 0.4, 0], undefined, 0.012);
    for (const [z, l, x] of [[-0.12, 1.3, 0.05], [0.02, 1.55, 0], [0.13, 1.1, -0.12]]) k.box(0xcfa371, [l, 0.004, 0.009], [x, 0.4165, z], undefined, 0.002);
    for (const s of [-1, 1]) for (const r of [0.06, 0.115, 0.165]) k.add(new THREE.TorusGeometry(r, 0.006, 5, 18, PI), r > 0.1 ? 0xb98757 : 0xc99a68, [s * 0.879, 0.392, 0], [PI, PI / 2, 0]);
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.2, 0.2, 0.006, 24, 1, false, PI, PI), 0xe3bd8c, [s * 0.876, 0.4, 0], [0, 0, PI / 2]);
    for (const x of [-0.6, 0.6]) k.cyl(0x7a4d30, [0.13, 0.15, 0.22, 16], [x, 0.11, 0]).add(new THREE.TorusGeometry(0.135, 0.012, 5, 18), 0x5f3b24, [x, 0.17, 0], [PI / 2, 0, 0]);
    // 一塊格子坐墊、小蘑菇、青苔
    for (const x of [-0.6, 0.6]) { k.box(x < 0 ? 0xe08a78 : 0x8db3a0, [0.4, 0.03, 0.36], [x, 0.424, 0], undefined, 0.014); for (const d of [-0.1, 0.1]) k.box(CREAM, [0.026, 0.004, 0.35], [x + d, 0.4405, 0], undefined, 0.001).box(CREAM, [0.39, 0.004, 0.026], [x, 0.4405, d], undefined, 0.001); }
    for (const [x, z, s] of [[-0.82, 0.2, 1], [-0.74, 0.25, 0.7]]) k.cyl(CREAM, [0.018 * s, 0.024 * s, 0.09 * s, 8], [x, 0.045 * s, z]).add(new THREE.SphereGeometry(0.055 * s, 14, 8, 0, TAU, 0, PI / 2), 0xd9574a, [x, 0.08 * s, z]);
    tuft(k, 0.76, 0.16, 1.5);
  },
  bistro(k) {
    const w = 0xfbf6ea;
    k.cyl(w, [0.2, 0.2, 0.028, 28], [0, 0.746, 0]).add(new THREE.TorusGeometry(0.2, 0.012, 8, 30), 0xe6d8c0, [0, 0.746, 0], [PI / 2, 0, 0]);
    k.lathe(w, [[0.05, 0.02], [0.028, 0.1], [0.035, 0.36], [0.022, 0.42], [0.03, 0.66], [0.07, 0.735]], [0, 0, 0], undefined, 16);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.add(new THREE.TorusGeometry(0.1, 0.014, 6, 14, PI / 2), w, [cos(a) * 0.1, 0.02, -sin(a) * 0.1], [0, a, 0]).ball(w, 0.02, [cos(a) * 0.2, 0.02, -sin(a) * 0.2]); }
    // 茶壺一杯咖啡一杯＋小花
    for (const [x, z, c] of [[0.085, 0.07, 0xe58f80], [-0.09, -0.06, 0x8db3a0]]) k.cyl(0xfffaf0, [0.056, 0.04, 0.008, 18], [x, 0.766, z]).lathe(c, [[0.018, 0], [0.032, 0.012], [0.036, 0.05], [0.031, 0.05]], [x, 0.77, z], undefined, 16).cyl(0x7a4a2c, [0.031, 0.031, 0.004, 14], [x, 0.812, z]).add(new THREE.TorusGeometry(0.014, 0.004, 5, 10), c, [x + 0.043, 0.796, z]);
    k.cyl(0x9fc3d8, [0.018, 0.024, 0.06, 12], [-0.03, 0.79, 0.09]);
    flower(k, -0.03, 0.86, 0.095, 0.03, 0xf6b3c4); k.cyl(LEAF[0], [0.004, 0.004, 0.05, 4], [-0.03, 0.835, 0.09]);
    // 兩張圓背鐵椅（跟舊的一樣的位置、坐高）
    for (const s of [-1, 1]) {
      const x = s * 0.66;
      cushion(k, s < 0 ? 0xe9a79a : 0xa9c9b8, [0.36, 0.045, 0.36], [x, 0.452, 0], undefined);
      k.cyl(w, [0.205, 0.205, 0.02, 24], [x, 0.425, 0]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(w, [0.012, 0.012, 0.43, 8], [x + sx * 0.155, 0.213, sz * 0.155], [sz * 0.07, 0, -sx * 0.07]);
      k.add(new THREE.TorusGeometry(0.15, 0.008, 6, 24), w, [x, 0.2, 0], [PI / 2, 0, 0]);
      const bx = x + s * 0.2;
      k.add(new THREE.TorusGeometry(0.18, 0.014, 8, 24, PI), w, [bx, 0.7, 0], [0, PI / 2, 0]);
      for (const z of [-0.18, 0.18]) k.cyl(w, [0.014, 0.014, 0.28, 8], [bx, 0.565, z]);
      k.add(new THREE.TorusGeometry(0.075, 0.009, 6, 20), w, [bx, 0.71, 0], [0, PI / 2, 0]);
      for (const z of [-0.09, 0.09]) k.cyl(w, [0.008, 0.008, 0.36, 6], [bx, 0.62, z]);
    }
  },
  firestool(k) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.add(new THREE.DodecahedronGeometry(0.062, 1), i % 2 ? 0xa39e96 : 0x8c8780, [cos(a) * 0.225, 0.04, sin(a) * 0.225], [i, i * 2, 0], [1.1, 0.8, 1]); }
    k.lathe(IRON, [[0.13, 0.18], [0.15, 0.2], [0.185, 0.36], [0.2, 0.46], [0.19, 0.475], [0.175, 0.46], [0.14, 0.22], [0, 0.21]], [0, 0, 0], undefined, 24);
    k.add(new THREE.TorusGeometry(0.193, 0.012, 6, 28), 0x5a565c, [0, 0.468, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; k.cyl(IRON, [0.018, 0.024, 0.2, 8], [cos(a) * 0.125, 0.1, sin(a) * 0.125], [sin(a) * 0.2, 0, -cos(a) * 0.2]); }
    for (let i = 0; i < 4; i++) k.cyl(i % 2 ? 0x7a4d30 : 0x9a6a45, [0.028, 0.03, 0.27, 10], [0, 0.44 + i * 0.012, 0], [PI / 2 - 0.22, i * 0.8, 0]);
    k.ball(0xff7a30, 0.1, [0, 0.42, 0], [1.2, 0.4, 1.2], true);
    for (const [x, h, r, c, z] of [[0, 0.3, 0.075, 0xffa040, 0], [0.055, 0.2, 0.05, 0xff8a30, 0.03], [-0.055, 0.22, 0.05, 0xff8a30, -0.02], [0, 0.18, 0.045, 0xffe08a, 0.03]]) k.add(new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.1], [r, h * 0.3], [r * 0.6, h * 0.65], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 12), c, [x, 0.45, z], [0, 0, -x * 2], 1, true);
    for (const s of [-1, 1]) {
      const x = s * 0.64;
      k.cyl(0x8a5c3a, [0.2, 0.215, 0.32, 22], [x, 0.16, 0.1]);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.cyl(i % 2 ? 0x74492c : 0x9a6a45, [0.011, 0.012, 0.26 - (i % 3) * 0.05, 5], [x + cos(a) * 0.208, 0.15, 0.1 + sin(a) * 0.208]); }
      k.cyl(0xe3bd8c, [0.19, 0.198, 0.025, 24], [x, 0.332, 0.1]);
      for (const r of [0.06, 0.11, 0.155]) k.add(new THREE.TorusGeometry(r, 0.005, 5, 24), 0xc99a68, [x, 0.345, 0.1], [PI / 2, 0, 0]);
    }
    k.glow = { x: 0, y: 0.7, z: 0, color: 0xffa050 };
  },
  swing(k) {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) k.cyl(WOOD, [0.045, 0.055, 1.96, 12], [s * 1.15, 0.94, z * 0.28], [-z * 0.21, 0, 0]); k.cyl(WOOD2, [0.03, 0.03, 0.56, 10], [s * 1.15, 0.62, 0], [PI / 2, 0, 0]); }
    k.cyl(WOOD, [0.055, 0.055, 2.5, 14], [0, 1.85, 0], [0, 0, PI / 2]);
    for (const s of [-1, 1]) k.ball(DARK, 0.06, [s * 1.25, 1.85, 0], [0.6, 1, 1]).add(new THREE.TorusGeometry(0.062, 0.014, 6, 18), 0xd8bd8e, [s * 0.85, 1.85, 0], [0, PI / 2, 0]);
    // 橫桿上的藤蔓和小花
    for (let i = 0; i < 26; i++) { const x = -1.12 + i * 0.09; const a = i * 1.7; leaf(k, x, 1.89 + sin(a) * 0.03, 0.05 + cos(a) * 0.02, 0.1, a, LEAF[i % 3]); }
    for (const [x, y, c] of [[-0.98, 1.9, 0xf6b3c4], [-0.55, 1.93, 0xfff6e8], [-0.1, 1.9, 0xf6b3c4], [0.35, 1.93, 0xffe08a], [0.7, 1.9, 0xfff6e8], [1.02, 1.92, 0xf6b3c4]]) flower(k, x, y, 0.085, 0.05, c);
    for (const s of [-1, 1]) tuft(k, s * 1.15, 0.5, 1.5);
    // 會搖的部分另外一塊（以橫桿為軸）
    const r = new Kit();
    const Y = -1.82;
    for (const x of [-0.85, 0.85]) for (const z of [-0.2, 0.2]) r.cyl(0xe8dcc0, [0.012, 0.012, 1.3, 6], [x, 1.17 + Y, z * 0.55], [-z * 0.35 * (z > 0 ? 1 : 1), 0, 0]);
    for (let i = 0; i < 4; i++) r.box(i % 2 ? WOOD2 : WOOD, [1.82, 0.04, 0.105], [0, 0.49 + Y, -0.165 + i * 0.11], undefined, 0.014);
    for (let i = 0; i < 3; i++) r.box(i % 2 ? WOOD2 : WOOD, [1.8, 0.1, 0.035], [0, 0.66 + i * 0.115 + Y, -0.23 - i * 0.017], [-0.15, 0, 0], 0.014);
    for (const x of [-0.8, 0, 0.8]) r.box(DARK, [0.045, 0.42, 0.03], [x, 0.7 + Y, -0.262], [-0.15, 0, 0], 0.01);
    for (const s of [-1, 1]) r.box(WOOD, [0.05, 0.035, 0.42], [s * 0.88, 0.76 + Y, -0.02], undefined, 0.014).cyl(WOOD2, [0.02, 0.02, 0.25, 8], [s * 0.88, 0.63 + Y, 0.16]);
    for (const s of [-1, 1]) cushion(r, 0xeac07a, [0.8, 0.06, 0.38], [s * 0.42, 0.545 + Y, 0.01], undefined);
    r.box(0xe58f80, [0.26, 0.24, 0.09], [-0.68, 0.72 + Y, -0.15], [-0.2, 0.15, 0.1], 0.042).box(0xfbf3e4, [0.24, 0.22, 0.085], [0.7, 0.71 + Y, -0.15], [-0.2, -0.15, -0.12], 0.04);
    k.rocker = [r, 1.82];
  },
  xm_doorwreath(k) {
    const C = [0x3f8a58, 0x2f7348, 0x58a06c];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; const q = [0.145, 0.178, 0.205][i % 3]; k.add(new THREE.SphereGeometry(0.047, 6, 4), C[(i * 7) % 3], [cos(a) * q, sin(a) * q, [0.0, 0.022, 0.0][i % 3]], [0, 0, a + (i % 2 ? 0.8 : -0.8) + PI / 2], [1.15, 0.42, 0.4]); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.75; for (const [d, e] of [[0, 0.016], [0.1, -0.008], [-0.1, -0.008]]) k.ball(0xd9463c, 0.017, [cos(a + d) * (0.182 + e), sin(a + d) * (0.182 + e), 0.045]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.35; k.lathe(0x9a6a45, [[0, 0], [0.022, 0.008], [0.018, 0.02], [0.024, 0.024], [0.016, 0.04], [0, 0.054]], [cos(a) * 0.178, sin(a) * 0.178, 0.028], [PI / 2, 0, 0], 9); }
    bow(k, 0, -0.17, 0.062, 1.05, 0xd9463c);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.1; k.ball(0xffe6a0, 0.011, [cos(a) * 0.17, sin(a) * 0.17, 0.05], 1, true); }
  },
  jp_lantern(k) {
    const [a, b, c] = [0xb4b0a6, 0x9d998f, 0x88847b];
    const hex = (col, r0, r1, h, y) => k.cyl(col, [r0, r1, h, 6], [0, y, 0]);
    hex(b, 0.27, 0.3, 0.09, 0.045); hex(a, 0.2, 0.25, 0.06, 0.115);
    k.lathe(a, [[0.1, 0.14], [0.085, 0.2], [0.075, 0.38], [0.095, 0.4], [0.095, 0.43], [0.075, 0.45], [0.085, 0.62], [0.11, 0.67]], [0, 0, 0], undefined, 18);
    hex(b, 0.25, 0.16, 0.07, 0.705); hex(a, 0.24, 0.25, 0.04, 0.76);
    // 火袋：六根小柱＋亮亮的紙窗
    k.cyl(0xffdb94, [0.128, 0.128, 0.2, 6], [0, 0.885, 0], undefined, true);
    for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; k.box(b, [0.036, 0.22, 0.036], [sin(q) * 0.142, 0.885, cos(q) * 0.142], [0, q, 0], 0.008); }
    for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + PI / 6; k.box(b, [0.012, 0.2, 0.008], [sin(q) * 0.119, 0.885, cos(q) * 0.119], [0, q, 0], 0.002).box(b, [0.12, 0.012, 0.008], [sin(q) * 0.119, 0.885, cos(q) * 0.119], [0, q, 0], 0.002); }
    // 笠：六角、簷角微微翹
    const g = new THREE.LatheGeometry([[0.03, 0.19], [0.1, 0.15], [0.22, 0.075], [0.37, 0.03], [0.375, 0], [0.12, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    k.add(g, c, [0, 1.0, 0]);
    for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; k.ball(c, 0.036, [sin(q) * 0.36, 1.035, cos(q) * 0.36], [1, 0.9, 1]); }
    k.lathe(a, [[0, 0.17], [0.03, 0.15], [0.058, 0.1], [0.05, 0.055], [0.03, 0.04], [0.06, 0.025], [0.06, 0]], [0, 1.18, 0], undefined, 16);
    for (const [x, y, z, s] of [[0.17, 1.12, 0.12, 1], [-0.22, 1.07, -0.08, 0.8], [0.22, 0.1, 0.1, 0.9], [-0.17, 0.12, 0.17, 0.7]]) k.ball(0x86a865, 0.07 * s, [x, y, z], [1.3, 0.42, 1.1]);
    tuft(k, -0.27, 0.12, 1.4);
    tuft(k, 0.25, 0.17, 1.2);
    k.glow = { x: 0, y: 0.92, z: 0, color: 0xffc070 };
  },
  jp_fence(k) {
    const C = [0xc6b46c, 0xb5a45c, 0xd2c17e];
    for (let i = 0; i < 15; i++) {
      const x = -0.78 + i * 0.1114;
      const h = 0.92 + ((i * 5) % 4) * 0.022;
      k.cyl(C[i % 3], [0.034, 0.036, h, 9], [x, h / 2, 0]).cyl(0x8c7c40, [0.026, 0.026, 0.006, 10], [x, h + 0.001, 0]);
      for (const y of [0.22, 0.5, 0.79]) k.cyl(0x9a8848, [0.0395, 0.0395, 0.009, 10], [x, y + (i % 2) * 0.05, 0]);
    }
    for (const y of [0.28, 0.7]) {
      k.cyl(0xa99650, [0.028, 0.028, 1.78, 12], [0, y, 0.06], [0, 0, PI / 2]);
      for (let i = 0; i < 5; i++) { const x = -0.67 + i * 0.334; for (const r of [0.75, -0.75]) k.add(new THREE.TorusGeometry(0.05, 0.0085, 4, 10), 0x4a3a2c, [x, y, 0.03], [0, PI / 2 + r * 0.35, 0], [1, 0.95, 1]); k.box(0x4a3a2c, [0.012, 0.07, 0.01], [x + 0.012, y - 0.055, 0.092], [0, 0, 0.3], 0.003).box(0x4a3a2c, [0.012, 0.06, 0.01], [x - 0.012, y - 0.05, 0.092], [0, 0, -0.35], 0.003); }
    }
    // 爬一點牽牛花
    for (let i = 0; i < 12; i++) leaf(k, 0.5 + sin(i * 1.3) * 0.17, 0.3 + i * 0.058, 0.085, 0.11, i * 2.1, LEAF[i % 3]);
    for (const [x, y, c] of [[0.44, 0.52, 0x8fa8ee], [0.63, 0.72, 0xb79aea], [0.5, 0.9, 0x8fa8ee], [0.38, 0.75, 0xf3aacb]]) k.lathe(c, [[0.012, 0], [0.018, 0.03], [0.055, 0.055]], [x, y, 0.09], [PI / 2, 0, 0], 14).ball(0xfff6d8, 0.012, [x, y, 0.13]);
    tuft(k, -0.6, 0.08, 1.7); tuft(k, 0.1, 0.09, 1.3); tuft(k, 0.72, 0.1, 1.6);
  },
  eu_lamp(k) {
    const I = 0x37413f;
    k.lathe(I, [[0.17, 0], [0.17, 0.05], [0.12, 0.08], [0.1, 0.16], [0.065, 0.2], [0.075, 0.24], [0.042, 0.29], [0.036, 0.9], [0.05, 0.93], [0.05, 0.97], [0.034, 1.0], [0.03, 1.68], [0.055, 1.72], [0.03, 1.76], [0.03, 1.83]], [0, 0, 0], undefined, 18);
    // 兩邊的花捲
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.075, 0.011, 6, 20, PI * 1.35), I, [s * 0.095, 1.62, 0], [0, s > 0 ? 0 : PI, -0.4]).ball(0xd9b45c, 0.02, [s * 0.155, 1.58, 0]);
    k.cyl(I, [0.12, 0.08, 0.04, 6], [0, 1.855, 0]);
    k.cyl(0xffe2a2, [0.122, 0.085, 0.27, 6], [0, 2.01, 0], undefined, true);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.cyl(I, [0.0085, 0.0085, 0.28, 5], [sin(a) * 0.108, 2.01, cos(a) * 0.108], [cos(a) * 0.137, 0, -sin(a) * 0.137]); }
    k.lathe(I, [[0.155, 0], [0.15, 0.022], [0.07, 0.09], [0.05, 0.12], [0.02, 0.135], [0.026, 0.155], [0, 0.185]], [0, 2.145, 0], undefined, 6);
    k.ball(0xd9b45c, 0.02, [0, 2.335, 0]);
    // 掛一小籃花
    k.cyl(I, [0.009, 0.009, 0.24, 6], [0.13, 1.3, 0], [0, 0, PI / 2]).add(new THREE.SphereGeometry(0.095, 16, 8, 0, TAU, PI / 2, PI / 2), 0xa9774a, [0.22, 1.13, 0]);
    for (const d of [-1, 1]) k.cyl(I, [0.004, 0.004, 0.2, 4], [0.22 + d * 0.042, 1.215, 0], [0, 0, d * 0.42]);
    for (let i = 0; i < 9; i++) k.ball(LEAF[i % 3], 0.042, [0.22 + cos(i * 0.7) * 0.075, 1.14 + (i % 2) * 0.02, sin(i * 0.7) * 0.075], [1, 0.8, 1]);
    [[0.0, 0xf6b3c4], [1.3, 0xfff6e8], [2.6, 0xe58f9c], [3.9, 0xf6b3c4], [5.1, 0xffe08a]].forEach(([a, c]) => flower(k, 0.22 + sin(a) * 0.082, 1.175, cos(a) * 0.082, 0.042, c, a));
    k.glow = { x: 0, y: 2.0, z: 0, color: 0xffd080 };
  },
  eu_planter(k) {
    const w = 0x4f6660;
    for (const s of [-1, 1]) { for (const z of [-0.13, 0.13]) k.cyl(w, [0.012, 0.014, 0.92, 8], [s * 0.33, 0.46, z]); k.add(new THREE.TorusGeometry(0.13, 0.011, 6, 18, PI), w, [s * 0.33, 0.92, 0], [0, PI / 2, 0]); for (const y of [0.45, 0.75]) k.add(new THREE.TorusGeometry(0.055, 0.007, 5, 18), w, [s * 0.33, y, 0], [0, PI / 2, 0]); }
    const P = [0xd98a64, 0xf3e2c6, 0x9fc0c8];
    const F = [0xe8677a, 0xf6b3c4, 0xffd769, 0xb99aea, 0xfff6e8];
    [0.3, 0.6, 0.9].forEach((y, i) => {
      for (const z of [-0.09, -0.03, 0.03, 0.09]) k.box(WOOD, [0.68, 0.018, 0.052], [0, y, z], undefined, 0.006);
      k.cyl(w, [0.008, 0.008, 0.66, 6], [0, y + 0.07, 0.135], [0, 0, PI / 2]);
      for (let j = 0; j < 3; j++) {
        const x = -0.21 + j * 0.21;
        const q = (i + j) % 3;
        k.lathe(P[q], [[0.042, 0], [0.058, 0.085], [0.066, 0.085], [0.066, 0.108], [0.054, 0.108]], [x, y + 0.01, 0], undefined, 12);
        const t = (i * 3 + j) % 4;
        const top = y + 0.12;
        if (t === 0) { for (let n = 0; n < 7; n++) k.ball(LEAF[n % 3], 0.036, [x + cos(n) * 0.045, top + 0.01 + (n % 2) * 0.02, sin(n) * 0.045]); for (let n = 0; n < 4; n++) flower(k, x + cos(n * 1.6 + 0.4) * 0.042, top + 0.05 + (n % 2) * 0.012, 0.03 + sin(n * 1.6) * 0.02, 0.031, F[(i + j) % 5]); }
        else if (t === 1) for (let n = 0; n < 5; n++) { const a = n * 1.25; k.cyl(LEAF[0], [0.004, 0.004, 0.09, 4], [x + cos(a) * 0.026, top + 0.03, sin(a) * 0.026]).lathe(F[n % 2 ? 0 : 2], [[0, 0], [0.017, 0.008], [0.02, 0.025], [0.011, 0.045], [0, 0.048]], [x + cos(a) * 0.03, top + 0.07, sin(a) * 0.03], undefined, 8); leaf(k, x + cos(a) * 0.02, top, sin(a) * 0.03, 0.075, PI / 2 + cos(a) * 0.5, LEAF[1]); }
        else if (t === 2) for (let n = 0; n < 9; n++) { const a = n * 0.7; k.cyl(LEAF[0], [0.003, 0.003, 0.1, 4], [x + cos(a) * 0.034, top + 0.03, sin(a) * 0.034], [sin(a) * 0.2, 0, -cos(a) * 0.2]).ball(0xb99aea, 0.012, [x + cos(a) * 0.044, top + 0.09, sin(a) * 0.044], [1, 2.3, 1]); }
        else for (let n = 0; n < 8; n++) { const a = n * 0.8; k.add(new THREE.SphereGeometry(0.03, 7, 5), LEAF[n % 3], [x + cos(a) * 0.038, top + 0.014, sin(a) * 0.038], [0, -a, 0.8], [1.3, 0.5, 0.7]); k.ball(0xa9cf8a, 0.02, [x + cos(a) * 0.012, top + 0.03, sin(a) * 0.012], [1, 1.2, 1]); }
      }
    });
  },
  cn_redlanterns(k) {
    const w = 0x7a2f22;
    const gold = 0xe8bd5c;
    for (const s of [-1, 1]) { k.box(0x9a958b, [0.2, 0.07, 0.2], [s * 0.55, 0.035, 0], undefined, 0.02).cyl(w, [0.045, 0.05, 1.86, 14], [s * 0.55, 0.96, 0]).add(new THREE.TorusGeometry(0.052, 0.012, 6, 18), gold, [s * 0.55, 0.14, 0], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.049, 0.011, 6, 18), gold, [s * 0.55, 1.72, 0], [PI / 2, 0, 0]); }
    k.box(w, [1.42, 0.075, 0.085], [0, 1.89, 0], undefined, 0.022).box(w, [1.12, 0.035, 0.045], [0, 1.74, 0], undefined, 0.012);
    for (const s of [-1, 1]) k.ball(gold, 0.045, [s * 0.73, 1.9, 0], [0.6, 1, 1]).add(new THREE.TorusGeometry(0.07, 0.014, 6, 14, PI / 2), w, [s * 0.44, 1.65, 0], [0, s > 0 ? 0 : PI, 0]);
    // 中間的如意雲
    for (const [x, y, r] of [[0, 1.815, 0.03], [-0.045, 1.81, 0.022], [0.045, 1.81, 0.022]]) k.ball(gold, r, [x, y, 0.02], [1, 0.8, 0.5]);
    for (const x of [-0.28, 0.28]) {
      k.cyl(0x3a2a22, [0.005, 0.005, 0.1, 5], [x, 1.7, 0]);
      k.add(new THREE.LatheGeometry([[0.08, -0.15], [0.15, -0.12], [0.2, -0.05], [0.207, 0], [0.2, 0.05], [0.15, 0.12], [0.08, 0.15]].map(([p, q]) => new THREE.Vector2(p, q)), 24), 0xee4a34, [x, 1.48, 0], [0, 0, 0], 1, true);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.add(new THREE.TorusGeometry(0.152, 0.0042, 4, 16, PI * 0.62), 0xf6b04a, [x + cos(a) * 0.057, 1.48, -sin(a) * 0.057], [0, a, -PI * 0.31]); }
      for (const y of [1.645, 1.315]) k.cyl(gold, [0.085, 0.085, 0.034, 20], [x, y, 0]);
      k.ball(gold, 0.02, [x, 1.28, 0]).cyl(0xf2c14e, [0.014, 0.034, 0.17, 12], [x, 1.18, 0]).cyl(0xd9463c, [0.018, 0.018, 0.02, 10], [x, 1.255, 0]);
    }
    k.glow = { x: 0, y: 1.48, z: 0, color: 0xff7050 };
  },
  cn_lions(k) {
    const [a, b, c, e] = [0xbdb8ad, 0xa39e93, 0x8b867c, 0xcfcabf];
    for (const s of [-1, 1]) {
      const x = s * 0.55;
      k.box(b, [0.46, 0.08, 0.46], [x, 0.04, 0], undefined, 0.02).box(a, [0.38, 0.17, 0.38], [x, 0.16, 0], undefined, 0.02).box(b, [0.44, 0.06, 0.44], [x, 0.27, 0], undefined, 0.02);
      for (const d of [-1, 0, 1]) k.ball(c, 0.03, [x + d * 0.1, 0.16, 0.19], [1.2, 0.8, 0.35]);
      const y = 0.3;
      // 坐著的身體、前腳、尾巴
      k.ball(a, 0.165, [x, y + 0.15, -0.045], [0.95, 1.15, 1.05]).ball(a, 0.12, [x, y + 0.24, 0.05], [1.05, 1.1, 0.85]);
      for (const d of [-1, 1]) {
        k.ball(a, 0.088, [x + d * 0.125, y + 0.07, -0.01], [0.75, 0.85, 1.25]);
        k.cyl(a, [0.042, 0.046, 0.24, 14], [x + d * 0.075, y + 0.12, 0.125]).ball(e, 0.056, [x + d * 0.078, y + 0.03, 0.15], [1, 0.62, 1.15]);
        for (const t of [-1, 0, 1]) k.ball(c, 0.008, [x + d * 0.078 + t * 0.022, y + 0.024, 0.208], [0.6, 1.4, 0.6]);
      }
      for (let i = 0; i < 3; i++) k.ball(b, 0.05 - i * 0.008, [x + (i - 1) * 0.045, y + 0.28 + i * 0.05, -0.2 + i * 0.008], [0.8, 1.3, 0.7]);
      // 頭：圓圓的臉、一圈捲毛、大眼睛、笑嘴
      const hy = y + 0.44;
      const hz = 0.07;
      k.ball(a, 0.15, [x, hy, hz], [1.05, 0.95, 0.95]);
      for (const [n, r, z, q] of [[13, 0.158, 0.035, 0.05], [11, 0.15, -0.045, 0.055], [8, 0.105, -0.115, 0.055]]) for (let i = 0; i < n; i++) { const t = (i / n) * TAU + (n % 2) * 0.2; if (n === 13 && sin(t) < -0.75) continue; k.add(new THREE.SphereGeometry(q, 7, 5), i % 2 ? b : c, [x + cos(t) * r, hy + 0.01 + sin(t) * r, hz + z - 0.01]); }
      for (const d of [-1, 1]) {
        k.ball(0xfbf6ec, 0.034, [x + d * 0.062, hy + 0.035, hz + 0.128], [1, 1.05, 0.6]).ball(0x3a342e, 0.017, [x + d * 0.06, hy + 0.033, hz + 0.147], [1, 1.1, 0.6]);
        k.ball(b, 0.03, [x + d * 0.064, hy + 0.084, hz + 0.125], [1.35, 0.5, 0.6]);
        k.ball(b, 0.034, [x + d * 0.115, hy + 0.12, hz + 0.05], [0.8, 1, 0.5]);
        k.ball(e, 0.05, [x + d * 0.036, hy - 0.05, hz + 0.128], [1, 0.72, 0.75]);
      }
      k.ball(c, 0.03, [x, hy - 0.012, hz + 0.155], [1.35, 0.8, 0.8]);
      k.ball(0x7d5a50, 0.03, [x, hy - 0.088, hz + 0.125], [1.5, 0.5, 0.7]);
      // 脖子的紅繩鈴鐺
      k.add(new THREE.TorusGeometry(0.105, 0.014, 6, 22), 0xc9483c, [x, y + 0.31, 0.075], [PI / 2 - 0.35, 0, 0]).ball(0xe8bd5c, 0.03, [x, y + 0.27, 0.175]);
      // 腳下的繡球
      k.ball(e, 0.07, [x - s * 0.085, y + 0.06, 0.2]).add(new THREE.TorusGeometry(0.07, 0.006, 5, 18), c, [x - s * 0.085, y + 0.06, 0.2], [0.6, 0.4, 0]).add(new THREE.TorusGeometry(0.07, 0.006, 5, 18), c, [x - s * 0.085, y + 0.06, 0.2], [0.6, 1.9, 0]);
    }
  },
};
/** 🏮 石燈籠的零件（祈福處也用同一款） */
export const stoneLantern = () => {
  const k = new Kit();
  B.jp_lantern(k);
  return k;
};
export function buildYardSmall(id) {
  if (!B[id]) return null;
  const k = new Kit();
  B[id](k);
  const g = k.build();
  if (k.glow) g.userData.glow = k.glow;
  if (k.smoke) {
    const puffs = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + i * 0.025, 12, 9), new THREE.MeshStandardMaterial({ color: 0xf2efe8, transparent: true, opacity: 0.45, depthWrite: false }));
      m.position.set(0.05 * i, 1.34 + i * 0.17, 0);
      m.userData.ownMat = true;
      g.add(m);
      puffs.push(m);
    }
    // 煙慢慢往上飄
    g.userData.tick = (_dt, t) => puffs.forEach((m, i) => {
      const f = (t * 0.22 + i / 3) % 1;
      m.position.set(sin(f * 5 + i) * 0.05, 1.24 + f * 0.62, 0);
      m.scale.setScalar(0.5 + f * 0.9);
      m.material.opacity = 0.5 * Math.min(1, f * 6) * (1 - f);
    });
  }
  if (k.rocker) {
    const r = k.rocker[0].build();
    r.position.y = k.rocker[1];
    g.add(r);
    g.userData.rocker = r;
    g.userData.seatAnchors = [-0.6, 0.6].map((x) => {
      const a = new THREE.Object3D();
      a.position.set(x, 0.5 - 1.82, 0);
      r.add(a);
      return a;
    });
  }
  return g;
}
