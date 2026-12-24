import * as THREE from 'three';
import { parts } from './lampBugModels.js';

/**
 * 🦐 水中生物各自的樣子（作者 12/24「蝦池 章魚 圖鑑都很簡單」「可以」）：蝦、龍蝦、螃蟹、蜆貝、牡蠣、竹蟶、寄居蟹、海蝸牛、彈塗魚
 *   湖上抓章魚、小管的動作照舊用 octoModels.js（腳會扭），這裡的給圖鑑、水族缸；水母在 aquaModels.js
 *   每一種整隻合成一塊（顏色寫在頂點裡）、只做一次大家共用；大小、方向跟以前一樣：
 *     蝦 頭朝 +x、約 0.17 長；螃蟹 正面朝 +z、約 0.12 寬；貝 開口朝 +z、約 0.09 寬
 *   buildSea(item) → Group（userData.legs：螃蟹的腳，走路時擺動）；不認得回傳 null
 */
const K = 0.1; // 下面用 10 倍大畫，最後縮小
const DARK = 0x1a1210;
const PINK = 0xff9aa8;

/** 眼睛：黑眼珠＋亮點（朝 dir 那一側） */
const eye = (p, x, y, z, r, hx = 0.35, hy = 0.4, hz = 0.75) => (p.ball(r, DARK, x, y, z), p.ball(r * 0.36, 0xffffff, x + r * hx, y + r * hy, z + r * hz));

// ---------- 🦐 蝦 ----------
function shrimp({ c, dark, belly = 0xfff0e0, stripe, dots, claw = 0, clawC, arm = 0.35, fat = 1, long = 1, ant = 1, rainbow }) {
  const p = parts();
  const d = dark ?? new THREE.Color(c).multiplyScalar(0.72).getHex();
  // 頭胸：大大圓圓一顆，尖尖的額劍
  p.ball(0.3 * fat, c, 0.36, 0.36, 0, 1.4, 0.95, 0.88);
  p.ball(0.26 * fat, belly, 0.36, 0.29, 0, 1.35, 0.8, 0.82);
  p.tube([[0.5, 0.6, 0], [0.76, 0.6, 0], [0.98, 0.68, 0]], 0.022, d, 5);
  // 肚子：一節一節，尾巴往下彎
  const N = 6;
  const seg = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const x = 0.02 - i * 0.165 * long;
    const y = 0.38 + Math.sin(u * 1.7) * 0.07 - u * u * 0.27;
    const r = (0.255 - u * 0.125) * fat;
    seg.push([x, y, r]);
    p.ball(r, rainbow ? rainbow[i % rainbow.length] : c, x, y, 0, 0.72, 1, 0.9);
    if (stripe) p.ball(r * 1.02, stripe, x - 0.05 * long, y, 0, 0.3, 1, 0.9);
    p.ball(r * 0.86, belly, x, y - r * 0.24, 0, 0.7, 0.9, 0.86);
    for (const s of [-1, 1]) if (i < 5) p.ball(0.05, belly, x, y - r * 0.95, s * r * 0.4, 0.7, 1.5, 0.35);
  }
  const [tx, ty] = seg[N - 1];
  for (const [a, k, w] of [[0, 0.23, 0.055], [0.5, 0.21, 0.06], [-0.5, 0.21, 0.06], [0.95, 0.17, 0.05], [-0.95, 0.17, 0.05]]) p.geo(new THREE.SphereGeometry(1, 10, 6).scale(k, 0.026, w * 1.5).translate(-k * 0.8, 0, 0).rotateY(a).rotateZ(0.42), a ? c : d, tx - 0.07, ty - 0.02, 0);
  if (dots) for (let i = 0; i < 14; i++) { const [x, y, r] = i < 6 ? [0.2 + (i % 3) * 0.17, 0.37, 0.28 * fat] : seg[(i - 6) % 5]; const a = (i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.32); p.ball(0.028, dots, x, y + Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.88); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) p.tube([[0.52 - i * 0.13, 0.18, s * 0.15], [0.56 - i * 0.15, 0.1, s * 0.27], [0.5 - i * 0.16, 0.0, s * 0.32]], 0.02, d, 5);
    // 觸角：兩長兩短
    p.tube([[0.68, 0.47, s * 0.08], [1.0, 0.62 * 1.05, s * 0.2], [1.12, 0.86, s * 0.34], [0.95 - ant * 0.3, 1.02 + ant * 0.06, s * 0.46]], 0.0135, d, 12);
    p.tube([[0.7, 0.42, s * 0.05], [0.94, 0.46, s * 0.12], [1.08, 0.56, s * 0.15]], 0.012, d, 6);
    p.ball(0.045, d, 0.6, 0.5, s * 0.16);
    eye(p, 0.64, 0.53, s * 0.2, 0.082, 0.45, 0.45, s * 0.6);
    p.ball(0.042, PINK, 0.62, 0.37, s * 0.232, 1, 0.65, 0.4);
    if (claw) {
      const cc = clawC ?? c;
      const L = arm;
      p.tube([[0.5, 0.24, s * 0.17], [0.66, 0.2, s * 0.36], [0.72 + L * 0.5, 0.17, s * (0.4 + L * 0.1)], [0.78 + L, 0.17, s * 0.36]], 0.032 + claw * 0.05, cc, 12);
      const [x, z] = [0.8 + L, s * 0.36];
      p.ball(0.17 * claw, cc, x + 0.1 * claw, 0.18, z, 1.5, 0.62, 0.72);
      for (const q of [-1, 1]) p.tube([[x + 0.24 * claw, 0.18, z + q * 0.07 * claw], [x + 0.42 * claw, 0.18, z + q * 0.13 * claw], [x + 0.6 * claw, 0.18, z + q * 0.035 * claw]], 0.045 * claw, cc, 6);
    }
  }
  p.tube([[0.755, 0.33, -0.045], [0.785, 0.312, 0], [0.755, 0.33, 0.045]], 0.0095, DARK, 5);
  return p.done();
}

// ---------- 🦀 螃蟹 ----------
function crab({ c, dark, belly = 0xffeedd, claw = 1, clawC, fur, spots }) {
  const p = parts();
  const d = dark ?? new THREE.Color(c).multiplyScalar(0.72).getHex();
  p.ball(0.46, c, 0, 0.4, 0, 1.32, 0.62, 0.95);
  p.ball(0.42, belly, 0, 0.33, 0.02, 1.3, 0.55, 0.95);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.geo(new THREE.ConeGeometry(0.045, 0.1, 5), d, s * (0.44 + i * 0.05), 0.44, 0.24 - i * 0.16, -s * 1.3);
  if (spots) for (const [x, z, r] of [[0, -0.05, 0.07], [0.22, 0.08, 0.05], [-0.22, 0.08, 0.05], [0.26, -0.18, 0.042], [-0.26, -0.18, 0.042], [0, -0.26, 0.045]]) p.ball(r, spots, x, 0.4 + 0.285 * Math.sqrt(Math.max(0, 1 - (x / 0.607) ** 2 - (z / 0.437) ** 2)), z, 1, 0.35, 1);
  for (const s of [-1, 1]) {
    p.tube([[s * 0.14, 0.58, 0.24], [s * 0.16, 0.74, 0.3]], 0.034, c, 3);
    eye(p, s * 0.16, 0.8, 0.32, 0.085, -0.3, 0.4, 0.75);
    p.ball(0.05, PINK, s * 0.27, 0.42, 0.395, 1, 0.65, 0.4);
    // 鉗子：舉起來
    const cc = clawC ?? c;
    const [cx, cy, cz] = [s * 0.66, 0.78, 0.42];
    p.tube([[s * 0.44, 0.38, 0.24], [s * 0.72, 0.42, 0.36], [cx, 0.64, cz]], 0.06, d, 8);
    p.ball(0.17 * claw, cc, cx, cy, cz, 0.95, 1.05, 0.75);
    for (const q of [-1, 1]) p.tube([[cx + q * 0.09 * claw, cy + 0.07, cz], [cx + q * 0.15 * claw, cy + 0.24 * claw, cz + 0.02], [cx + q * 0.03, cy + 0.38 * claw, cz + 0.03]], 0.055 * claw, cc, 7);
    if (fur) for (let i = 0; i < 18; i++) { const a = i * 2.4; p.ball(0.055, fur, cx + Math.sin(a) * 0.15, cy - 0.12 + (i % 4) * 0.055, cz + Math.cos(a) * 0.12, 1, 0.8, 1); }
  }
  p.tube([[-0.07, 0.395, 0.425], [0, 0.365, 0.44], [0.07, 0.395, 0.425]], 0.012, DARK, 5);
  // 腳另外兩塊（走路會擺）
  const legs = [-1, 1].map((s) => {
    const q = parts();
    for (let i = 0; i < 4; i++) q.tube([[s * 0.4, 0.02, 0.14 - i * 0.13], [s * 0.72, 0.17, 0.16 - i * 0.19], [s * (0.9 - i * 0.02), 0.0, 0.2 - i * 0.24], [s * (1.0 - i * 0.03), -0.3, 0.22 - i * 0.27]], 0.031, i % 2 ? d : c, 8);
    return q.done();
  });
  return { body: p.done(), legs };
}

// ---------- 🐚 兩片殼的貝 ----------
/** 殼：後面有個尖尖的殼頂，一圈一圈的生長線從那裡長出來 */
function shellHalf(p, up, { c, ring, ringN = 5, zig, w = 0.52, h = 0.24, l = 0.42, tilt }) {
  const g = new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  const q = g.attributes.position;
  const bend = (x, y, z) => { const k = z < 0 ? 1 - 0.42 * z * z : 1; return [x * w * k, y * h * (1 + Math.max(0, -z) * 0.55), z * l - 0.0]; };
  for (let i = 0; i < q.count; i++) q.setXYZ(i, ...bend(q.getX(i), q.getY(i), q.getZ(i)));
  g.computeVertexNormals();
  const M = new THREE.Matrix4().makeTranslation(0, 0.27, -l * 0.9).multiply(new THREE.Matrix4().makeRotationX(up ? -tilt : tilt)).multiply(new THREE.Matrix4().makeScale(1, up ? 1 : -1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, 0, l * 0.9));
  const flip = (geo) => { geo.applyMatrix4(M); if (!up) { const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } geo.computeVertexNormals(); } return geo; };
  p.geo(flip(g), c);
  const on = (x, z) => { const y = Math.sqrt(Math.max(0, 1 - x * x - z * z)); const b = bend(x, y, z); return new THREE.Vector3(b[0], b[1] + 0.004, b[2]); };
  for (let k = 1; k <= ringN; k++) {
    const R = (k / (ringN + 0.35)) * 0.98;
    const pts = [];
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; pts.push(on(Math.sin(a) * R * 0.98, -0.93 * (1 - R) + Math.cos(a) * R * 0.98)); }
    p.geo(flip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 26, 0.0125, 5)), ring);
  }
  if (zig) for (const [x0, s] of [[-0.45, 1], [0, 1.15], [0.45, 1]]) p.geo(flip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.55], [-0.1, -0.2], [0.1, 0.05], [-0.09, 0.32], [0.09, 0.6 * s]].map(([a, z]) => on(x0 * (0.35 + (z + 0.55) * 0.75) + a, z)), false, 'catmullrom', 0.1), 18, 0.026, 5)), zig);
}
function clam(o) {
  const p = parts();
  const t = o.open ?? 0.16;
  shellHalf(p, true, { ...o, tilt: t });
  shellHalf(p, false, { ...o, tilt: t });
  // 從縫裡探出來的小眼睛＋軟軟的身體
  const l = o.l ?? 0.42;
  p.ball(0.3, 0xffe8d4, 0, 0.27, 0.02, 1.25, 0.42, 1.05);
  for (const s of [-1, 1]) eye(p, s * 0.1, 0.295, l * 0.78, 0.05, -0.3, 0.4, 0.75), p.ball(0.035, PINK, s * 0.2, 0.262, l * 0.7, 1, 0.6, 0.5);
  if (o.star) for (const [x, y, z, r] of [[0.5, 0.6, 0.12, 0.05], [-0.46, 0.66, 0, 0.036], [0.1, 0.78, -0.1, 0.03]]) spark(p, x, y, z, r);
  return p.done();
}
/** ✨ 小亮片（稀有的） */
function spark(p, x, y, z, r, c = 0xfff4b8) {
  p.geo(new THREE.OctahedronGeometry(1, 0).scale(r * 0.42, r * 1.7, r * 0.42), c, x, y, z);
  p.geo(new THREE.OctahedronGeometry(1, 0).scale(r * 1.7, r * 0.42, r * 0.42), c, x, y, z);
}
/** 🦪 牡蠣：一層一層粗粗的殼 */
function oyster({ c, big, pearl }) {
  const p = parts();
  const lay = (y, k, col, up) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 0.42 * k * (1 + Math.sin(a * 5 + y * 9) * 0.07 + Math.sin(a * 3 + 1) * 0.06);
      const [x, z] = [Math.sin(a) * r * 0.92, Math.cos(a) * r * 1.18];
      i ? s.lineTo(x, z) : s.moveTo(x, z);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 1 }).rotateX(-Math.PI / 2);
    if (up) g.translate(0, 0, 0.45).rotateX(-up).translate(0, 0, -0.45);
    p.geo(g, col, 0, y, 0);
  };
  const d = new THREE.Color(c).multiplyScalar(0.72).getHex();
  lay(0.02, 0.78, d);
  lay(0.075, 0.93, c);
  lay(0.13, 1.06, d);
  if (big || pearl) {
    // 打開：裡面亮亮的，肥肥的肉
    lay(0.185, 0.94, 0xf8f4ff);
    for (let k = 0; k < 3; k++) lay(0.2 + k * 0.05, 1.04 - k * 0.12, k % 2 ? c : d, 1.15);
    if (pearl) {
      p.ball(0.3, 0xe8dcec, 0, 0.27, 0.05, 1, 0.3, 1.1);
      p.ball(0.17, 0xfffaff, 0, 0.42, 0.06);
      p.ball(0.05, 0xffffff, -0.055, 0.51, 0.16);
      p.ball(0.035, 0xffd8ec, 0.08, 0.36, 0.19);
      for (const [x, y, z, r] of [[0.34, 0.66, 0.1, 0.055], [-0.34, 0.6, 0.15, 0.042]]) spark(p, x, y, z, r, 0xffffff);
    } else {
      p.ball(0.3, 0xf2e6d2, 0, 0.29, 0.06, 1.02, 0.5, 1.2);
      for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; p.ball(0.062, 0x8a7a6a, Math.sin(a) * 0.29, 0.26, 0.08 + Math.cos(a) * 0.34, 1, 0.55, 1); }
      for (const s of [-1, 1]) eye(p, s * 0.09, 0.41, 0.24, 0.045, -0.3, 0.45, 0.7), p.ball(0.036, PINK, s * 0.18, 0.37, 0.25, 1, 0.6, 0.5);
    }
  } else {
    lay(0.185, 0.88, c);
    lay(0.24, 0.62, d);
    lay(0.29, 0.36, 0xd8d4c8);
    for (const s of [-1, 1]) eye(p, s * 0.1, 0.2, 0.52, 0.05, -0.3, 0.4, 0.75), p.ball(0.036, PINK, s * 0.2, 0.165, 0.49, 1, 0.6, 0.5);
  }
  return p.done();
}
/** 🥢 竹蟶：長長兩片殼，一頭探出軟軟的腳 */
function razor({ c, ring, full }) {
  const p = parts();
  const L = full ? 1.5 : 1.25;
  for (const s of [-1, 1]) {
    const g = new THREE.CapsuleGeometry(0.15, L - 0.3, 5, 14).rotateZ(Math.PI / 2).scale(1, 1, 0.42);
    p.geo(g, c, 0, 0.2, s * 0.055);
    for (let i = 0; i < 6; i++) p.tube([[-L * 0.38 + i * L * 0.14, 0.33, s * 0.075], [-L * 0.36 + i * L * 0.14, 0.2, s * 0.123], [-L * 0.38 + i * L * 0.14, 0.07, s * 0.075]], 0.012, ring, 6);
  }
  const x0 = L / 2 - 0.05;
  const e = full ? 0.42 : 0.2;
  p.tube([[x0 - 0.1, 0.2, 0], [x0 + e * 0.6, 0.21, 0], [x0 + e, 0.24, 0]], 0.105, 0xffe6cc, 8);
  p.ball(0.12, 0xfff0dc, x0 + e, 0.24, 0, 1.05, 1, 1);
  for (const s of [-1, 1]) eye(p, x0 + e + 0.05, 0.29, s * 0.075, 0.037, 0.5, 0.45, s * 0.5), p.ball(0.028, PINK, x0 + e + 0.03, 0.225, s * 0.1, 0.8, 0.6, 0.5);
  p.tube([[-x0 + 0.05, 0.22, 0.04], [-x0 - 0.14, 0.26, 0.05]], 0.036, 0xffe6cc, 4);
  p.tube([[-x0 + 0.05, 0.2, -0.04], [-x0 - 0.12, 0.2, -0.05]], 0.032, 0xffe6cc, 4);
  if (full) for (const [x, y, z, r] of [[0.1, 0.52, 0.1, 0.05], [-0.5, 0.48, 0, 0.038]]) spark(p, x, y, z, r);
  return p.done();
}
/** 螺旋殼（寄居蟹、海蝸牛）：越捲越小 */
function spiral(p, { c, ring, x = 0, y = 0, z = 0, r = 0.3, turn = 3.2, tilt = -0.9, tall = 1 }) {
  const N = 26;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const a = u * turn * Math.PI * 2;
    const k = 1 - u;
    const v = new THREE.Vector3(Math.sin(a) * r * 0.55 * k, u * r * 2 * tall, Math.cos(a) * r * 0.55 * k).applyAxisAngle(new THREE.Vector3(0, 0, 1), -tilt);
    p.ball(r * (0.62 * k + 0.06), i % 4 === 0 ? ring : c, x + v.x, y + v.y, z + v.z);
  }
}
function hermit() {
  const p = parts();
  spiral(p, { c: 0xf0c890, ring: 0xc8804a, x: -0.12, y: 0.32, r: 0.4, tilt: -0.75 });
  const c = 0xe8744a;
  p.ball(0.2, c, 0.26, 0.24, 0, 1.15, 0.85, 1);
  for (const s of [-1, 1]) {
    p.tube([[0.36, 0.34, s * 0.07], [0.44, 0.52, s * 0.1]], 0.024, c, 3);
    eye(p, 0.45, 0.57, s * 0.105, 0.066, 0.5, 0.45, s * 0.45);
    for (let i = 0; i < 3; i++) p.tube([[0.28 - i * 0.07, 0.16, s * 0.14], [0.36 - i * 0.12, 0.16, s * 0.34], [0.38 - i * 0.16, 0.0, s * 0.42]], 0.03, i % 2 ? 0xc85a34 : c, 6);
    const k = s > 0 ? 1.25 : 0.9; // 一隻大鉗、一隻小鉗
    p.tube([[0.4, 0.2, s * 0.12], [0.56, 0.17, s * 0.24]], 0.045, c, 4);
    p.ball(0.11 * k, c, 0.63, 0.18, s * 0.23, 1.25, 0.8, 0.8);
    for (const q of [-1, 1]) p.tube([[0.7, 0.18 + q * 0.035, s * 0.23], [0.8 + k * 0.03, 0.18 + q * 0.07 * k, s * 0.22], [0.88 + k * 0.05, 0.18 + q * 0.012, s * 0.21]], 0.032 * k, c, 5);
    p.tube([[0.42, 0.28, s * 0.04], [0.62, 0.42, s * 0.12], [0.8, 0.56, s * 0.2]], 0.01, 0xc85a34, 6);
    p.ball(0.032, PINK, 0.42, 0.27, s * 0.155, 0.7, 0.6, 0.5);
  }
  return p.done();
}
function seaSnail() {
  const p = parts();
  p.ball(0.3, 0xe8d0b0, 0.08, 0.09, 0, 1.75, 0.32, 0.9);
  spiral(p, { c: 0x6a5a4a, ring: 0xa89070, x: -0.06, y: 0.32, r: 0.4, tilt: -0.35, tall: 0.85 });
  p.ball(0.15, 0xe8d0b0, 0.5, 0.2, 0, 1.1, 0.95, 1.05);
  for (const s of [-1, 1]) p.tube([[0.54, 0.28, s * 0.06], [0.62, 0.45, s * 0.1]], 0.024, 0xe8d0b0, 3), eye(p, 0.63, 0.49, s * 0.105, 0.058, 0.5, 0.45, s * 0.4), p.ball(0.032, PINK, 0.6, 0.19, s * 0.125, 0.7, 0.6, 0.5);
  p.tube([[0.655, 0.165, -0.035], [0.67, 0.15, 0], [0.655, 0.165, 0.035]], 0.009, DARK, 4);
  return p.done();
}
/** 🐟 彈塗魚：凸凸的大眼睛、胸鰭像小手撐著、背上一片大帆 */
function mudskipper() {
  const p = parts();
  const c = 0x9a8a62;
  for (let i = 0; i < 9; i++) { const u = i / 8; const r = 0.24 - u * 0.17; p.ball(r, c, 0.4 - u * 1.15, 0.33 - u * 0.12 + Math.sin(u * 3) * 0.03, 0, 1.15, 1, 0.92); p.ball(r * 0.85, 0xe8dcb8, 0.4 - u * 1.15, 0.28 - u * 0.11 + Math.sin(u * 3) * 0.03, 0, 1.15, 0.9, 0.92); }
  p.ball(0.26, c, 0.5, 0.36, 0, 1.05, 0.95, 1.05);
  const fin = (pts, col, x, y, z, ry = 0) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); p.geo(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false }).translate(0, 0, -0.011).rotateY(ry), col, x, y, z); };
  fin([[0.2, 0], [0.26, 0.26], [0.14, 0.4], [0.0, 0.34], [-0.12, 0.38], [-0.22, 0.28], [-0.3, 0.3], [-0.34, 0]], 0x5a8ac8, 0.08, 0.5, 0);
  for (let i = 0; i < 7; i++) p.ball(0.026, 0xc8f0ff, 0.26 - (i % 4) * 0.13, 0.62 + (i > 3 ? 0.13 : 0), (i % 2 ? 1 : -1) * 0.012, 1, 1, 0.5);
  fin([[0.1, 0], [-0.02, 0.17], [-0.24, 0.12], [-0.3, 0]], 0x5a8ac8, -0.38, 0.32, 0);
  fin([[0, -0.05], [-0.2, 0.14], [-0.28, 0], [-0.2, -0.14]], 0x6a9ad0, -0.76, 0.21, 0);
  for (const s of [-1, 1]) {
    p.ball(0.115, c, 0.56, 0.6, s * 0.12);
    eye(p, 0.6, 0.63, s * 0.16, 0.085, 0.55, 0.4, s * 0.5);
    p.tube([[0.3, 0.2, s * 0.2], [0.36, 0.1, s * 0.33], [0.34, 0.01, s * 0.4]], 0.05, c, 5); // 小手
    for (const q of [-1, 0, 1]) p.tube([[0.34, 0.02, s * 0.4], [0.42 + q * 0.06 - Math.abs(q) * 0.03, 0.01, s * (0.47 + (q === 0 ? 0.04 : 0))]], 0.022, c, 2);
    p.ball(0.045, PINK, 0.6, 0.33, s * 0.25, 1, 0.65, 0.4);
  }
  for (let i = 0; i < 7; i++) p.ball(0.022, 0x5f8ad0, 0.36 - i * 0.13, 0.42 - i * 0.02, (i % 2 ? 1 : -1) * (0.19 - i * 0.016), 1, 1, 0.5);
  p.tube([[0.745, 0.32, -0.1], [0.775, 0.29, 0], [0.745, 0.32, 0.1]], 0.012, DARK, 6);
  return p.done();
}

// ---------- 🐙 章魚 ----------
/** 頭在 +y；八隻腳往外攤開、尖端捲起來 */
function octo({ c, light, leg = 1, thick = 1, curl = 1, tall = 1, big = 1, rings, ears, white, rock }) {
  const p = parts();
  const li = light ?? new THREE.Color(c).lerp(new THREE.Color(0xfff0e0), 0.6).getHex();
  const y0 = rock ? 0.3 : 0;
  if (rock) for (const [x, y, z, r, k] of [[-0.1, 0.12, -0.1, 0.62, 0x8f8a80], [0.42, 0.1, 0.12, 0.36, 0x9f9a8e], [-0.5, 0.08, 0.2, 0.32, 0x7f7a72]]) p.geo(new THREE.IcosahedronGeometry(1, 1).scale(r, r * 0.55, r * 0.85), k, x, y, z);
  const h = 0.34 * big;
  p.ball(h, c, 0, y0 + 0.36 + h * tall, -0.02, 1, 1.12 * tall, 0.98);
  p.ball(h * 0.86, c, 0, y0 + 0.34, 0, 1.02, 0.78, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const [sx, cz] = [Math.sin(a), Math.cos(a)];
    const L = 0.62 * leg * (i % 2 ? 1 : 0.92);
    const pts = [[0.17, 0.28], [0.17 + L * 0.35, 0.13], [0.17 + L * 0.72, 0.05], [0.17 + L, 0.09], [0.17 + L * 1.04, 0.09 + 0.12 * curl], [0.17 + L * 0.9, 0.09 + 0.16 * curl], [0.17 + L * 0.84, 0.09 + 0.09 * curl]].map(([r, y]) => new THREE.Vector3(sx * r, y0 * (r > 0.4 ? 0.55 : 1) + y, cz * r));
    const cv = new THREE.CatmullRomCurve3(pts);
    const N = 16;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      const q = cv.getPoint(u);
      const rr = (0.088 - u * 0.058) * thick;
      p.ball(rr, c, q.x, q.y, q.z, 1.15, 1, 1.15);
      if (k > 1 && k % 2 === 0 && u < 0.72) p.ball(rr * 0.52, li, q.x + cz * rr * 0.62, q.y - rr * 0.1, q.z - sx * rr * 0.62), p.ball(rr * 0.52, li, q.x - cz * rr * 0.62, q.y - rr * 0.1, q.z + sx * rr * 0.62);
    }
  }
  const [ey, ez] = [y0 + 0.42, h * 0.93];
  for (const s of [-1, 1]) {
    eye(p, s * 0.13 * big, ey, ez * 0.95, 0.075 * big, -0.3, 0.42, 0.75);
    p.ball(0.05 * big, PINK, s * 0.235 * big, ey - 0.085, ez * 0.8, 1, 0.65, 0.5);
    if (ears) p.ball(0.2, c, s * 0.38, y0 + 0.78, -0.02, 1, 0.55, 0.35), p.ball(0.15, li, s * 0.39, y0 + 0.785, 0.035, 0.95, 0.5, 0.2);
  }
  p.geo(new THREE.TorusGeometry(0.042 * big, 0.022 * big, 6, 14), li, 0, ey - 0.095, ez * 1.02); // 嘟嘟嘴
  if (rings) for (const [x, y, z] of [[0, 0.98, 0.23], [0.2, 0.86, 0.26], [-0.2, 0.86, 0.26], [0.3, 0.68, 0.17], [-0.3, 0.68, 0.17], [0.02, 0.75, 0.335], [0.27, 0.9, -0.05], [-0.27, 0.9, -0.05]]) { const n = new THREE.Vector3(x, y - 0.72, z).normalize(); p.geo(new THREE.TorusGeometry(0.045, 0.016, 5, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)), rings, x * 1.03, y0 + y, z * 1.04); p.ball(0.02, 0xbfe6ff, x * 1.03, y0 + y, z * 1.04); }
  if (white) for (const [x, y, z] of [[0.12, 0.98, 0.24], [-0.16, 0.9, 0.27], [0.22, 0.8, 0.25]]) p.ball(0.045, 0xffb8b0, x, y0 + y, z, 1, 1, 0.4);
  return p.done();
}
// ---------- 🦑 小管、魷魚 ----------
/** 身體往 +y（尾鰭在上），腳往下飄 */
function squid({ c, light, spots, fin = 'tri', long = 1, w = 1, tent = 1, dots, big = 1 }) {
  const p = parts();
  const li = light ?? new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5).getHex();
  const H = 0.95 * long;
  const prof = [[0.001, 0], [0.155, 0.015], [0.185, 0.1], [0.19, 0.28], [0.165, 0.55], [0.11, 0.8], [0.045, 0.96], [0.001, 1]].map(([r, y]) => new THREE.Vector2(r * w, y * H + 0.52));
  p.geo(new THREE.LatheGeometry(prof, 18), c);
  p.geo(new THREE.TorusGeometry(0.165 * w, 0.028, 6, 20).rotateX(Math.PI / 2), li, 0, 0.545, 0);
  p.ball(0.165 * w, c, 0, 0.42, 0, 1, 0.92, 0.95);
  const finS = new THREE.Shape();
  if (fin === 'tri') finS.moveTo(0, 0), finS.quadraticCurveTo(0.2, 0.02, 0.3 * w, 0.14), finS.quadraticCurveTo(0.16, 0.3, 0, 0.42);
  else finS.moveTo(0, -0.02), finS.bezierCurveTo(0.24, 0, 0.3, 0.3, 0.24, 0.55), finS.quadraticCurveTo(0.16, 0.8, 0, 0.88);
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(finS, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.015);
    if (s < 0) g.rotateY(Math.PI);
    p.geo(g, li, s * (fin === 'tri' ? 0.07 : 0.13) * w, fin === 'tri' ? 0.52 + H * 0.56 : 0.6, 0);
    eye(p, s * 0.112 * w, 0.44, 0.115, 0.066 * big, -0.3, 0.42, 0.75);
    p.ball(0.036, PINK, s * 0.155 * w, 0.355, 0.085, 1, 0.65, 0.5);
    // 兩條長觸手，尖端一片小槳
    p.tube([[s * 0.06, 0.34, 0.02], [s * 0.16, 0.05, 0.05], [s * 0.12, -0.22 * tent, 0.02], [s * 0.26, -0.44 * tent, 0.04]], 0.02, c, 12);
    p.ball(0.055, li, s * 0.28, -0.48 * tent, 0.045, 0.75, 1.5, 0.45);
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; const [x, z] = [Math.sin(a), Math.cos(a)]; p.tube([[x * 0.09, 0.34, z * 0.09], [x * 0.16, 0.16, z * 0.15], [x * 0.13, 0.0, z * 0.12], [x * 0.22, -0.13, z * 0.2]], 0.026, i % 2 ? c : li, 8); }
  p.tube([[-0.028, 0.362, 0.153], [0, 0.35, 0.158], [0.028, 0.362, 0.153]], 0.007, DARK, 4);
  const R = (y) => { const u = (y - 0.52) / H; return (0.19 - Math.max(0, u - 0.25) * 0.2) * w; };
  if (spots) for (let i = 0; i < 26; i++) { const a = i * 2.4; const y = 0.6 + (i / 26) * H * 0.72; const r = R(y); p.ball(0.017 + (i % 3) * 0.005, spots, Math.sin(a) * r, y, Math.cos(a) * r, 1, 1, 1); }
  if (dots) for (let i = 0; i < 22; i++) { const a = i * 2.4; const y = 0.58 + (i / 22) * H * 0.76; const r = R(y) * 1.02; p.ball(0.026, dots, Math.sin(a) * r, y, Math.cos(a) * r); }
  return p.done();
}

const RAIN = [0xff8ab0, 0xffb46a, 0xffe06a, 0x8ad880, 0x6ac0f0, 0xb48ae8];
const DEFS = {
  aq_rivershrimp: () => shrimp({ c: 0xb0b08c, fat: 0.86, dots: 0x7a7a5a }),
  aq_grassshrimp: () => shrimp({ c: 0x7f9a5e, stripe: 0x3f5236 }),
  aq_crayfish: () => shrimp({ c: 0xd8442c, claw: 1.35, arm: 0.12, fat: 1.12, ant: 0.6, belly: 0xffc8a8 }),
  aq_glassshrimp: { op: 0.62, make: () => shrimp({ c: 0xd8f0ff, dark: 0x9ac8e8, belly: 0xffffff, dots: 0x8ac0f0, fat: 0.95 }) },
  aq_rainbowshrimp: { glow: 0.22, make: () => shrimp({ c: 0xff8ab0, dark: 0x9a6ae0, rainbow: RAIN, dots: 0xffffff }) },
  sp_thai: () => shrimp({ c: 0x6f9ab4, claw: 0.62, clawC: 0x4a7aa8, arm: 0.62 }),
  sp_river: () => shrimp({ c: 0x9ab088, fat: 0.8, claw: 0.32, arm: 0.2 }),
  sp_white: () => shrimp({ c: 0xf4eee2, dark: 0xe0a898, ant: 1.2 }),
  sp_kuruma: () => shrimp({ c: 0xe0b878, stripe: 0x8a4a2a, dark: 0x4a86b8 }),
  sp_bluecl: () => shrimp({ c: 0x7a9ab8, claw: 1.05, clawC: 0x3f78e8, arm: 0.45 }),
  sp_redcl: () => shrimp({ c: 0x6a7a6a, claw: 1.05, clawC: 0xe8442f, arm: 0.4 }),
  sp_longarm: () => shrimp({ c: 0x6f8068, claw: 0.55, arm: 1.25, dark: 0x3f4c3c }),
  sp_sakura: () => shrimp({ c: 0xffa6bc, dark: 0xf0708e, belly: 0xffeef2, dots: 0xff6a92, fat: 0.78, long: 0.9, ant: 1.3 }),
  sp_gold: { glow: 0.12, make: () => shrimp({ c: 0xf6c63c, dark: 0xd8941c, belly: 0xfff2c0, claw: 0.72, clawC: 0xffdc6a, arm: 0.6 }) },
  sp_giant: () => shrimp({ c: 0x41668c, stripe: 0x2c4866, claw: 1.15, clawC: 0x2f5a9a, arm: 0.75, fat: 1.25, belly: 0xc8dcea }),
  aq_rivercrab: () => crab({ c: 0xb46a3e }),
  aq_mittencrab: () => crab({ c: 0x7c6c46, claw: 1.15, fur: 0x43362a, clawC: 0x9a8a5e }),
  aq_mooncrab: { glow: 0.35, make: () => crab({ c: 0xa8d8ff, dark: 0x6aa8ea, belly: 0xf0faff, spots: 0xfff6c8 }) },
  aq_clam: () => clam({ c: 0x6e6248, ring: 0x4a4030, w: 0.44, l: 0.38, h: 0.24 }),
  aq_bigclam: () => clam({ c: 0x5a5240, ring: 0xa8986a, w: 0.54, l: 0.46, h: 0.3, ringN: 7 }),
  aq_hamaguri: () => clam({ c: 0xf0e2c6, ring: 0xd8c09a, zig: 0xa8683e, w: 0.54, l: 0.44 }),
  aq_goldclam: { glow: 0.12, make: () => clam({ c: 0xf6c84a, ring: 0xd8962a, star: 1 }) },
  tl_asari: () => clam({ c: 0xc8b8a0, ring: 0x7a6a56, zig: 0x5a4a3c, ringN: 6, w: 0.5, l: 0.4 }),
  tl_goldclam: { glow: 0.12, make: () => clam({ c: 0xffd45a, ring: 0xe0a030, zig: 0xfff4c0, star: 1, w: 0.56, l: 0.46 }) },
  tl_oyster: () => oyster({ c: 0xb8b4a8 }),
  tl_bigoyster: () => oyster({ c: 0xc4beb0, big: 1 }),
  tl_pearl: { glow: 0.1, make: () => oyster({ c: 0xb8b0b8, pearl: 1 }) },
  tl_razor: () => razor({ c: 0xd8c08a, ring: 0x9a7a4a }),
  tl_razor_big: () => razor({ c: 0xecd092, ring: 0xb08a4a, full: 1 }),
  oc_baby: () => octo({ c: 0xf0a088, big: 1.08, leg: 0.5, thick: 0.95, curl: 1.25, tall: 0.85 }),
  oc_short: () => octo({ c: 0xb8705a, leg: 0.36, thick: 1.5, curl: 0.3 }),
  oc_common: () => octo({ c: 0xd8604a, leg: 1.05, curl: 1.1 }),
  oc_white: () => octo({ c: 0xf8eee6, light: 0xffd0c8, leg: 1, white: 1, tall: 1.12 }),
  oc_bluedot: { glow: 0.08, make: () => octo({ c: 0xf0cc78, leg: 0.85, rings: 0x2f7af0 }) },
  oc_dumbo: () => octo({ c: 0xf8b0c8, light: 0xffe0ea, leg: 0.55, thick: 1.1, curl: 0.5, ears: 1, big: 1.08, tall: 0.95 }),
  oc_giant: () => octo({ c: 0xa83e2c, leg: 1.5, thick: 1.4, curl: 1.8, big: 1.12 }),
  tl_octopus: () => octo({ c: 0xd8644e, leg: 0.8, thick: 0.85, curl: 0.9, big: 0.9, rock: 1 }),
  sq_small: { op: 0.92, make: () => squid({ c: 0xfae6da, light: 0xffffff, spots: 0xd87a6a, long: 0.72, tent: 0.75 }) },
  sq_neritic: { op: 0.86, make: () => squid({ c: 0xf4d6c0, light: 0xfff4ea, spots: 0xc8604a, long: 1.15 }) },
  sq_squid: () => squid({ c: 0xdc8a66, light: 0xffd0b0, long: 1.2, w: 1.05 }),
  sq_bigfin: () => squid({ c: 0xe4cca6, light: 0xfff0d0, fin: 'skirt', spots: 0xa87a50, w: 1.12 }),
  sq_firefly: { glow: 0.14, make: () => squid({ c: 0x5a72d0, light: 0x9ab4f8, dots: 0xaef4ff, long: 0.8, tent: 0.8 }) },
  sq_giant: () => squid({ c: 0xc04a34, light: 0xf09a80, long: 1.35, w: 1.25, tent: 1.5, big: 1.25 }),
  tl_hermit: hermit,
  tl_snail: seaSnail,
  tl_mudskipper: mudskipper,
};
const made = new Map();
export const SEA_MODELS = Object.keys(DEFS);
export function buildSea(item) {
  const id = item?.id;
  const d = DEFS[id];
  if (!d) return null;
  if (!made.has(id)) {
    const r = (d.make ?? d)();
    const o = r.body ? r : { body: r };
    o.body.scale(K, K, K);
    for (const l of o.legs ?? []) l.scale(K, K, K);
    made.set(id, o);
  }
  const s = made.get(id);
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.glow ? 0.35 : 0.5, side: THREE.DoubleSide });
  if (d.op) (m.transparent = true), (m.opacity = d.op);
  if (d.glow) m.emissive.setHex(item.color), (m.emissiveIntensity = d.glow);
  g.add(new THREE.Mesh(s.body, m));
  if (s.legs) {
    g.userData.legs = s.legs.map((x) => {
      const e = new THREE.Mesh(x, m);
      e.position.y = 0.032;
      g.add(e);
      return e;
    });
  }
  return g;
}
