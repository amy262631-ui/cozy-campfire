import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe, rbox, tube, cloth, pillow, flower } from './furniturePass2.js';

/**
 * 🎫 月票家具第二批重做（作者 12/27 16:24「第2批後續可以接續」；模擬圖 125）
 *   pass_glowtree 發光室內小樹、xm_snowman 揮手雪人、xm_reindeer 麋鹿搖搖馬、cn_moongate 月洞門、pass_bunny 巨大兔兔抱枕、pass_moonhammock 月亮吊床
 *   大小、位置、座位、會動的地方都跟以前一樣；⚡ 同一種材質合成一塊、形狀只做一次大家共用
 *   換顏色：小樹＝葉子、兔兔＝毛和蝴蝶結、吊床＝軟墊和小被子；其他固定
 */
const { PI, sin, cos, abs } = Math;
const TAU = PI * 2;
const GOLD = 0xe0b45c;
const seg = (a, b) => ({ seg: a, seg2: b });
const cone = (k, r, h, c, x, y, z, o = {}) => k.add(new THREE.ConeGeometry(r, h, o.seg ?? 8), c, x, y, z, o);
const eyes = (k, x, y, z, r, o = {}) => {
  for (const s of [-1, 1]) {
    k.ball(r, 0x2e2220, s * x, y, z, { s: [0.85, 1.1, 0.5], r: [0, s * (o.turn ?? 0.3), 0], ...seg(9, 7) });
    k.ball(r * 0.32, 0xffffff, s * x + r * 0.25, y + r * 0.4, z + r * 0.42, seg(5, 4));
    if (o.blush) k.ball(o.blush, 0xffa9b2, s * (o.bx ?? x * 1.6), y - r * 1.5, z - (o.bz ?? 0.02), { s: [1, 0.62, 0.35], r: [0, s * 0.6, 0], ...seg(8, 5) });
  }
};

// ---------- 🌳 發光室內小樹 ----------
const CROWN = [[0.06, 1.05, 0, 0.29], [-0.2, 0.96, 0.05, 0.22], [0.26, 0.93, -0.04, 0.2], [0, 1.27, -0.04, 0.2], [0.05, 0.95, 0.2, 0.19], [0.02, 0.98, -0.2, 0.2], [-0.14, 1.18, 0.07, 0.17], [0.2, 1.15, 0.09, 0.17]];
/** 從樹冠中間往某個方向看，最外面那一片葉子在哪（燈泡、電線剛好貼在上面，不會飄在半空） */
const onCrown = (a, v, out = 0.012) => {
  const q = Math.sqrt(Math.max(0, 1 - v * v));
  const d = [cos(a) * q, v, sin(a) * q];
  const o = [0.03, 1.07, 0];
  let far = 0;
  for (const [x, y, z, R] of CROWN) {
    const e = [(o[0] - x) / R, (o[1] - y) / (R * 0.86), (o[2] - z) / R];
    const f = [d[0] / R, d[1] / (R * 0.86), d[2] / R];
    const A = f[0] ** 2 + f[1] ** 2 + f[2] ** 2;
    const B = e[0] * f[0] + e[1] * f[1] + e[2] * f[2];
    const D = B * B - A * (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - 1);
    if (D > 0) far = Math.max(far, (-B + Math.sqrt(D)) / A);
  }
  return o.map((c, i) => c + d[i] * (far + out));
};
const BULB = Array.from({ length: 30 }, (_, i) => onCrown(i * 2.39996, -0.62 + (((i * 37) % 100) / 100) * 1.45, 0.015));
const glowtree = {
  base(k) {
    // 陶盆：奶油色圓盆＋笑臉、小盤子
    lathe(k, [[0, 0], [0.2, 0], [0.225, 0.012], [0.21, 0.03], [0, 0.03]], 0xd9a878, 0, 0, 0, 20);
    lathe(k, [[0, 0.03], [0.14, 0.03], [0.195, 0.08], [0.215, 0.16], [0.205, 0.225], [0.222, 0.235], [0.222, 0.265], [0.19, 0.268], [0.185, 0.24], [0, 0.24]], 0xf7ecdb, 0, 0, 0, 22);
    k.add(new THREE.TorusGeometry(0.212, 0.006, 4, 24), 0xe8a886, 0, 0.205, 0, { r: [PI / 2, 0, 0] });
    eyes(k, 0.05, 0.135, 0.208, 0.014, { blush: 0.02, bx: 0.087, bz: 0.012, turn: 0.2 });
    tube(k, [[-0.016, 0.122, 0.213], [0, 0.112, 0.214], [0.016, 0.122, 0.213]], 0.0032, 0x6a4236, 6, 4);
    k.ball(0.185, 0x86a95e, 0, 0.225, 0, { s: [1, 0.24, 1], ...seg(16, 6) });
    // 麻花樹幹
    for (const s of [0, PI]) tube(k, Array.from({ length: 9 }, (_, i) => [cos(s + i * 0.95) * 0.034 + sin(i * 0.4) * 0.03, 0.22 + i * 0.09, sin(s + i * 0.95) * 0.034]), 0.03, s ? 0x7a5638 : 0x8d6644, 26, 6);
    for (const [x, y, z] of [[-0.18, 0.95, 0.04], [0.24, 0.92, -0.03], [0.04, 0.95, 0.18]]) tube(k, [[0.02, 0.68, 0], [x * 0.5, 0.8, z * 0.5], [x, y, z]], 0.018, 0x7a5638, 8, 5);
    // 小蘑菇、小石頭、小鳥屋
    for (const [x, z, s] of [[0.11, 0.09, 1], [0.145, 0.045, 0.7], [-0.12, 0.08, 0.85]]) {
      k.cyl(0.009 * s, 0.012 * s, 0.045 * s, 0xfff3e2, x, 0.262, z, { seg: 7 });
      k.ball(0.028 * s, 0xe06a5a, x, 0.285, z, { s: [1, 0.68, 1], ...seg(10, 6) });
      k.ball(0.006 * s, 0xffffff, x + 0.008, 0.302, z + 0.012, seg(4, 3));
    }
    k.ball(0.026, 0xc9c4ba, -0.08, 0.265, 0.12, { s: [1.3, 0.7, 1], ...seg(7, 5) });
    k.cyl(0.003, 0.003, 0.14, 0xcbb089, -0.21, 0.77, 0.12, { seg: 4 });
    rbox(k, 0.09, 0.085, 0.075, 0.01, 0xf3c9a0, -0.21, 0.66, 0.12, { q: 1 });
    for (const s of [-1, 1]) k.box(0.075, 0.01, 0.1, 0xc8665a, -0.21 + s * 0.026, 0.717, 0.12, { r: [0, 0, -s * 0.75] });
    k.ball(0.019, 0x5a3a28, -0.21, 0.665, 0.157, { s: [1, 1, 0.25], ...seg(10, 6) });
    // 燈串的電線
    for (const [v0, w] of [[-0.42, 0.09], [0.05, 0.09], [0.55, 0.05]]) tube(k, Array.from({ length: 22 }, (_, i) => onCrown((i / 22) * TAU, v0 + (i % 2 ? -w : w * 0.3), 0.004)), 0.0035, 0x6b8a55, 44, 3, true);
  },
  leaf(k) {
    CROWN.forEach(([x, y, z, r], i) => k.ball(r, [0xf4fbef, 0xe2efd8, 0xffffff][i % 3], x, y, z, { s: [1, 0.86, 1], ...seg(12, 8) }));
    // 一片一片的小葉子，邊邊才會蓬蓬的
    for (let i = 0; i < 90; i++) {
      const [bx, by, bz, r] = CROWN[i % 8];
      const h = -0.75 + ((i * 29) % 90) / 52;
      const q = Math.sqrt(Math.max(0, 1 - h * h));
      const a = i * 2.39996;
      const p = [bx + cos(a) * q * r, by + h * r * 0.86, bz + sin(a) * q * r];
      if (CROWN.some(([x, y, z, R], j) => j !== i % 8 && (p[0] - x) ** 2 + ((p[1] - y) / 0.86) ** 2 + (p[2] - z) ** 2 < (R * 0.93) ** 2)) continue;
      k.ball(0.05, [0xffffff, 0xe6f2dc, 0xd2e4c6][i % 3], ...p, { s: [0.62, 0.24, 1.15], r: [h * 0.6 + 0.35, PI / 2 - a, 0], ...seg(5, 4) });
    }
  },
};

// ---------- ⛄ 揮手雪人 ----------
const SNOW = 0xfafdff;
const PINE = 0x2f7a4a;
const snowman = {
  base(k) {
    k.ball(0.27, SNOW, 0, 0.0, 0, { s: [1.05, 0.2, 1], ...seg(18, 6) });
    k.ball(0.2, SNOW, 0, 0.2, 0, { s: [1, 0.95, 1], ...seg(20, 13) });
    k.ball(0.152, SNOW, 0, 0.47, 0, { s: [1, 0.96, 1], ...seg(20, 13) });
    eyes(k, 0.052, 0.5, 0.14, 0.018, { blush: 0.025, bx: 0.092, bz: 0.022, turn: 0.35 });
    cone(k, 0.02, 0.1, 0xf08a3c, 0, 0.472, 0.19, { r: [PI / 2, 0, 0], seg: 9 });
    k.ball(0.02, 0xf08a3c, 0, 0.472, 0.143, seg(8, 6));
    for (let i = 0; i < 5; i++) k.ball(0.0068, 0x3a2a24, -0.034 + i * 0.017, 0.432 - [0, 0.008, 0.011, 0.008, 0][i], 0.142 + [0, 0.004, 0.006, 0.004, 0][i], seg(5, 4));
    // 毛線帽：反摺邊＋大毛球
    k.add(new THREE.SphereGeometry(0.148, 18, 7, 0, TAU, 0, PI / 2), 0xd8453c, 0, 0.545, -0.012, { s: [1, 0.95, 1], r: [-0.12, 0, 0] });
    for (let i = 0; i < 28; i++) k.add(new THREE.CapsuleGeometry(0.0165, 0.035, 2, 5), 0xfff4e6, sin((i / 28) * TAU) * 0.147, 0.553 + cos((i / 28) * TAU) * 0.018, cos((i / 28) * TAU) * 0.147 - 0.012);
    k.fur(26, 0.021, 0xffffff, (u) => {
      const i = u * 26;
      const h = -0.95 + (i / 26) * 1.9;
      const q = Math.sqrt(1 - h * h);
      return [cos(i * 2.4) * q * 0.032, 0.712 + h * 0.032, sin(i * 2.4) * q * 0.032 - 0.03];
    });
    // 圍巾：格紋、兩條垂下來
    for (let i = 0; i < 20; i++) k.ball(0.036, i % 4 === 0 ? 0xf3e7d2 : PINE, sin((i / 20) * TAU) * 0.118, 0.352, cos((i / 20) * TAU) * 0.118, { s: [0.72, 0.85, 1], r: [0, (i / 20) * TAU, 0], ...seg(6, 5) });
    for (const [x, l, rz] of [[0.055, 0.17, 0.16], [0.095, 0.13, 0.42]]) {
      const at = { p: [x, 0.345, 0.148], r: [0.18, 0.1, rz] };
      for (let i = 0; i < 5; i++) k.box(0.055, l / 5 + 0.001, 0.018, i % 2 ? 0xf3e7d2 : PINE, 0, -(i + 0.5) * (l / 5), 0, { at });
      for (let i = 0; i < 4; i++) k.cyl(0.004, 0.005, 0.03, 0xf3e7d2, -0.02 + i * 0.0135, -l - 0.012, 0, { at, seg: 4 });
    }
    k.ball(0.034, PINE, 0.06, 0.352, 0.148, { s: [1, 0.9, 0.7], ...seg(8, 6) });
    for (const y of [0.25, 0.185, 0.12]) k.ball(0.0145, 0xc8433c, -0.012, y, 0.2 * Math.sqrt(1 - ((y - 0.2) / 0.19) ** 2), { s: [1, 1, 0.6], ...seg(8, 5) });
    // 腳邊：小禮物、冬青、提燈
    rbox(k, 0.11, 0.09, 0.1, 0.012, 0x5b8fc4, -0.2, 0.075, 0.13, { q: 1, r: [0, 0.4, 0] });
    for (const r of [0.4, 0.4 + PI / 2]) k.box(0.014, 0.093, 0.114, 0xffe2a8, -0.2, 0.075, 0.13, { r: [0, r, 0] });
    for (const s of [-1, 1]) k.ball(0.024, 0xffe2a8, -0.2 + s * 0.02, 0.128, 0.13 - s * 0.008, { s: [1, 0.6, 0.5], r: [0, 0.4, s * 0.4], ...seg(8, 5) });
    for (const a of [-0.6, 0.6, 2.6]) k.ball(0.042, 0x3f8f55, 0.17 + sin(a) * 0.035, 0.05, 0.17 + cos(a) * 0.03, { s: [0.45, 0.25, 1], r: [0, a, 0], ...seg(6, 4) });
    for (const [x, z] of [[0.165, 0.175], [0.182, 0.162], [0.172, 0.155]]) k.ball(0.0125, 0xd8433a, x, 0.062, z, seg(7, 5));
  },
  /** 樹枝手＋毛線手套（s 1 右、-1 左；繞著肩膀轉） */
  arm(k) {
    tube(k, [[0, 0, 0], [0.06, 0.03, 0.005], [0.125, 0.06, 0]], 0.011, 0x7a5638, 7, 5);
    tube(k, [[0.055, 0.028, 0], [0.075, 0.062, 0.008]], 0.006, 0x7a5638, 3, 4);
    k.ball(0.037, 0xd8453c, 0.165, 0.083, 0, { s: [1, 1.12, 0.62], r: [0, 0, -0.6], ...seg(10, 7) });
    k.ball(0.017, 0xd8453c, 0.143, 0.108, 0.012, { s: [0.8, 1.3, 0.8], r: [0, 0, 0.3], ...seg(7, 5) });
    k.cyl(0.026, 0.026, 0.022, 0xfff4e6, 0.131, 0.064, 0, { r: [0, 0, -1.05], seg: 10 });
  },
};

// ---------- 🦌 麋鹿搖搖馬（座位高 0.34） ----------
const FUR = 0xb5834f;
const FUR2 = 0xf6e6cc;
const HORN = 0xe3c595;
const reindeer = {
  body(k) {
    const wood = 0xc99058;
    // 弧形底座：前後翹起來、收圓
    for (const s of [-1, 1]) {
      tube(k, Array.from({ length: 11 }, (_, i) => ((a) => [s * 0.165, 0.735 - cos(a) * 0.71, sin(a) * 0.71])(-0.56 + (i / 10) * 1.12)), 0.022, wood, 22, 6);
      for (const e of [-1, 1]) k.ball(0.03, wood, s * 0.165, 0.735 - cos(0.56) * 0.71, e * sin(0.56) * 0.71, seg(9, 7));
    }
    for (const [z, y] of [[-0.19, 0.052], [0.19, 0.052], [0.0, 0.03]]) rbox(k, 0.36, 0.026, 0.05, 0.01, 0xb57c48, 0, y + 0.012, z, { q: 1 });
    // 身體、肚子、脖子、頭
    k.add(new THREE.CapsuleGeometry(0.135, 0.18, 5, 16), FUR, 0, 0.3, -0.01, { r: [PI / 2, 0, 0], s: [1, 1, 0.96] });
    k.add(new THREE.CapsuleGeometry(0.105, 0.16, 4, 12), FUR2, 0, 0.268, -0.005, { r: [PI / 2, 0, 0] });
    k.add(new THREE.CapsuleGeometry(0.07, 0.12, 4, 12), FUR, 0, 0.415, 0.185, { r: [0.55, 0, 0] });
    k.ball(0.08, FUR2, 0, 0.375, 0.215, { s: [0.92, 1.25, 0.8], r: [0.4, 0, 0], ...seg(12, 8) });
    k.ball(0.115, FUR, 0, 0.53, 0.245, { s: [1, 0.96, 0.98], ...seg(16, 11) });
    k.ball(0.068, FUR2, 0, 0.495, 0.335, { s: [1.02, 0.8, 0.85], ...seg(12, 8) });
    eyes(k, 0.058, 0.548, 0.335, 0.0165, { blush: 0.022, bx: 0.09, bz: 0.025, turn: 0.5 });
    tube(k, [[-0.022, 0.478, 0.388], [0, 0.469, 0.393], [0.022, 0.478, 0.388]], 0.0035, 0x6a4236, 6, 4);
    for (const s of [-1, 1]) {
      // 耳朵、鹿角
      k.ball(0.042, FUR, s * 0.125, 0.59, 0.215, { s: [1.35, 0.55, 0.42], r: [0, s * 0.35, s * 0.35], ...seg(9, 6) });
      k.ball(0.026, 0xf3b8a4, s * 0.128, 0.59, 0.228, { s: [1.3, 0.5, 0.3], r: [0, s * 0.35, s * 0.35], ...seg(7, 5) });
      tube(k, [[s * 0.045, 0.62, 0.215], [s * 0.075, 0.69, 0.2], [s * 0.125, 0.73, 0.2], [s * 0.14, 0.8, 0.205]], 0.0135, HORN, 12, 6);
      tube(k, [[s * 0.078, 0.695, 0.2], [s * 0.06, 0.755, 0.205]], 0.0105, HORN, 4, 5);
      tube(k, [[s * 0.122, 0.727, 0.2], [s * 0.178, 0.75, 0.205]], 0.0105, HORN, 4, 5);
      for (const [x, y] of [[0.14, 0.8], [0.06, 0.755], [0.178, 0.75]]) k.ball(0.0135, HORN, s * x, y, 0.205, seg(7, 5));
      // 腿和蹄
      for (const z of [-0.15, 0.15]) {
        k.add(new THREE.CapsuleGeometry(0.033, 0.11, 3, 9), FUR, s * 0.105, 0.165, z, { r: [z > 0 ? -0.2 : 0.2, 0, s * 0.18] });
        k.ball(0.036, 0x6b4a34, s * 0.12, 0.092, z * 1.13, { s: [1, 0.75, 1.15], ...seg(9, 6) });
      }
      for (const [y, z] of [[0.4, -0.13], [0.385, -0.17], [0.365, -0.13]]) k.ball(0.013, FUR2, s * (0.095 + (0.4 - y) * 0.6), y, z, { s: [0.6, 1, 1], ...seg(6, 4) });
      k.cyl(0.013, 0.013, 0.06, 0xc99058, s * 0.115, 0.545, 0.16, { r: [0, 0, PI / 2], seg: 8 }); // 扶手
    }
    k.ball(0.042, FUR2, 0, 0.355, -0.255, { s: [0.8, 1.1, 0.9], r: [0.5, 0, 0], ...seg(9, 7) });
    // 毯子、鞍、鈴鐺項圈
    cloth(k, 0xc8413a, 16, 6, (u, v) => {
      const a = (u - 0.5) * 3.5;
      return [sin(a) * 0.146, 0.3 + cos(a) * 0.146, -0.125 + v * 0.23];
    });
    for (const z of [-0.128, 0.108]) tube(k, Array.from({ length: 11 }, (_, i) => ((a) => [sin(a) * 0.149, 0.3 + cos(a) * 0.149, z])((i / 10 - 0.5) * 3.5)), 0.008, GOLD, 16, 5);
    k.ball(0.09, 0xa9342e, 0, 0.42, -0.01, { s: [0.95, 0.42, 1.05], ...seg(14, 8) });
    for (let i = 0; i < 16; i++) k.ball(0.02, i % 2 ? 0x3f8f55 : 0xc8413a, sin((i / 16) * TAU) * 0.086, 0.425 + cos((i / 16) * TAU) * -0.032, 0.2 + cos((i / 16) * TAU) * 0.068, seg(6, 4));
    for (const a of [-0.55, 0, 0.55]) k.ball(0.02, GOLD, sin(a) * 0.09, 0.378, 0.205 + cos(a) * 0.085, seg(8, 6));
  },
  nose: (k) => k.ball(0.03, 0xff5a4a, 0, 0.52, 0.397, seg(12, 8)),
};

// ---------- 🌕 月洞門（貼牆，前後都看得到） ----------
const E = -0.37;
const gate = {
  body(k) {
    const cy = 0.72;
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0);
    s.lineTo(0.42, 0);
    s.lineTo(0.42, 1.66);
    s.lineTo(-0.42, 1.66);
    s.lineTo(-0.42, 0);
    const h = new THREE.Path();
    h.absellipse(0, cy, 0.372, 0.545, 0, TAU, false);
    s.holes.push(h);
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 20 }), 0xf6f0e2, 0, 0, E - 0.06);
    // 石框：兩層圈＋回紋
    for (const z of [-0.066, 0.066]) {
      tube(k, Array.from({ length: 36 }, (_, i) => [cos((i / 36) * TAU) * 0.375, cy + sin((i / 36) * TAU) * 0.548, E + z]), 0.024, 0x8f9a94, 48, 6, true);
      tube(k, Array.from({ length: 36 }, (_, i) => [cos((i / 36) * TAU) * 0.342, cy + sin((i / 36) * TAU) * 0.512, E + z * 0.9]), 0.011, 0xc9d0c8, 44, 4, true);
      const f = Math.sign(z);
      // 牆腳石磚、門楣小匾
      for (let i = 0; i < 6; i++) k.box(0.133, 0.085, 0.016, [0xa3aaa2, 0x949c95, 0xadb4ab][i % 3], -0.35 + i * 0.14, 0.045, E + z);
      rbox(k, 0.3, 0.12, 0.022, 0.01, 0x7a4630, 0, 1.445, E + f * 0.07, { q: 1 });
      rbox(k, 0.265, 0.088, 0.02, 0.006, 0x35564c, 0, 1.445, E + f * 0.076, { q: 1 });
      // 匾上：小月亮＋雲
      k.ball(0.028, 0xffe6a0, 0, 1.45, E + f * 0.087, { s: [1, 1, 0.3], ...seg(12, 6) });
      for (const q of [-1, 1]) for (const [x, r] of [[0.062, 0.013], [0.078, 0.017], [0.096, 0.012]]) k.ball(r, 0xf3e7c8, q * x, 1.438 + (r - 0.012), E + f * 0.087, { s: [1, 1, 0.35], ...seg(7, 4) });
    }
    for (const x of [-0.18, 0, 0.18]) k.box(0.05, 0.05, 0.24, 0x7a4630, x * 2, 1.68, E); // 椽子
    k.box(0.86, 0.035, 0.2, 0x8a5238, 0, 1.655, E);
    k.box(0.84, 0.13, 0.11, 0xf6f0e2, 0, 1.735, E); // 屋頂底下補滿
    k.box(0.84, 0.08, 0.05, 0xf6f0e2, 0, 1.83, E);
    // 屋頂：一排一排的筒瓦、兩頭翹起來
    for (const q of [-1, 1]) {
      cloth(k, 0x56645f, 12, 4, (u, v) => {
        const x = (u - 0.5) * 0.96;
        return [x, 1.87 - v * 0.17 + 0.035 * (v * v) + 0.075 * (abs(x) / 0.48) ** 5, E + q * (0.01 + v * 0.18)];
      });
      for (let i = 0; i < 9; i++) {
        const x = -0.44 + i * 0.11;
        const up = 0.075 * (abs(x) / 0.48) ** 5;
        tube(k, [[x, 1.878 + up, E + q * 0.015], [x, 1.795 + up, E + q * 0.1], [x, 1.742 + up, E + q * 0.195]], 0.018, 0x6b7a74, 5, 6);
        k.cyl(0.023, 0.023, 0.014, 0x8b9992, x, 1.741 + up, E + q * 0.2, { r: [PI / 2, 0, 0], seg: 10 });
      }
    }
    tube(k, [[-0.52, 2.0, E], [-0.46, 1.925, E], [-0.28, 1.9, E], [0.28, 1.9, E], [0.46, 1.925, E], [0.52, 2.0, E]], 0.026, 0x4b5853, 22, 6);
    k.ball(0.036, 0x4b5853, 0, 1.935, E, { s: [1, 1.25, 1], ...seg(10, 7) });
    // 一叢竹子、一盞小紅燈籠
    for (const [x, z, hh] of [[-0.375, 0.12, 0.95], [-0.335, 0.145, 0.7], [-0.4, 0.15, 0.55]]) {
      for (let i = 0; i < Math.round(hh / 0.16); i++) k.cyl(0.0115, 0.0125, 0.15, 0x86ac58, x + i * 0.004, 0.08 + i * 0.16, E + z, { seg: 6 });
      for (let i = 0; i < 5; i++) k.ball(0.055, i % 2 ? 0x6f9d4c : 0x8fbb62, x + 0.01 + sin(i * 2.2) * 0.05, hh * 0.5 + i * hh * 0.12, E + z + cos(i * 2.2) * 0.02, { s: [0.95, 0.1, 0.24], r: [0, i * 0.9, sin(i * 2.2) * 0.5 - 0.35], ...seg(6, 4) });
    }
    for (const [x, z] of [[-0.31, 0.12], [-0.4, 0.1], [-0.36, 0.19]]) k.ball(0.036, 0xa9afa6, x, 0.022, E + z, { s: [1.2, 0.75, 1], ...seg(8, 5) });
    k.cyl(0.003, 0.003, 0.09, 0x5a3a2a, 0.345, 1.4, E + 0.13, { seg: 4 });
    k.box(0.012, 0.012, 0.1, 0x7a4630, 0.345, 1.445, E + 0.09);
    k.ball(0.052, 0xd84a3c, 0.345, 1.315, E + 0.13, { s: [1, 0.9, 1], ...seg(12, 8) });
    for (const y of [1.36, 1.27]) k.cyl(0.024, 0.024, 0.012, GOLD, 0.345, y, E + 0.13, { seg: 9 });
    k.cyl(0.003, 0.009, 0.06, 0xe8b04a, 0.345, 1.235, E + 0.13, { seg: 6 });
  },
};

// ---------- 🐰 巨大兔兔抱枕（坐在牠懷裡：z 0.12、高 0.3） ----------
const bunny = {
  fur(k) {
    k.ball(0.345, 0xffffff, 0, 0.35, -0.11, { s: [1.06, 1, 0.9], ...seg(22, 15) });
    k.ball(0.275, 0xffffff, 0, 0.83, -0.14, { s: [1.08, 0.96, 0.95], ...seg(22, 15) });
    for (const s of [-1, 1]) {
      k.ball(0.135, 0xffffff, s * 0.215, 0.105, 0.17, { s: [0.92, 0.78, 1.4], r: [0, s * 0.18, 0], ...seg(14, 9) }); // 腳
      k.ball(0.1, 0xffffff, s * 0.27, 0.44, 0.11, { s: [0.85, 1.45, 0.95], r: [-0.55, 0, s * 0.35], ...seg(13, 9) }); // 手
      k.ball(0.062, 0xffffff, s * 0.05, 0.765, 0.112, { s: [1.05, 0.82, 0.7], ...seg(10, 7) }); // 嘴邊鼓鼓
    }
    k.ball(0.105, 0xffffff, 0, 0.27, -0.42, seg(12, 8)); // 尾巴
    // 耳朵：一隻立著、一隻折下來
    k.ball(0.095, 0xffffff, -0.115, 1.19, -0.17, { s: [0.8, 2.35, 0.55], r: [0, 0, 0.12], ...seg(13, 10) });
    k.ball(0.095, 0xffffff, 0.135, 1.1, -0.17, { s: [0.8, 1.35, 0.55], r: [0, 0, -0.35], ...seg(13, 9) });
    k.ball(0.092, 0xffffff, 0.27, 1.05, -0.115, { s: [0.8, 1.75, 0.5], r: [-0.2, 0, -2.55], ...seg(13, 9) });
    // 頭頂一撮毛
    for (const [x, r] of [[-0.02, 0.35], [0.015, -0.1], [0.04, -0.5]]) k.ball(0.03, 0xffffff, x, 1.1, -0.06, { s: [0.55, 1.6, 0.55], r: [0.5, 0, r], ...seg(7, 5) });
  },
  pink(k) {
    k.ball(0.055, 0xffffff, -0.12, 1.19, -0.132, { s: [0.7, 2.5, 0.35], r: [0, 0, 0.12], ...seg(10, 7) });
    k.ball(0.052, 0xffffff, 0.28, 1.038, -0.071, { s: [0.7, 1.95, 0.35], r: [-0.2, 0, -2.55], ...seg(10, 7) });
    k.ball(0.022, 0xffffff, 0, 0.808, 0.148, { s: [1.25, 0.8, 0.7], ...seg(9, 6) }); // 鼻子
    for (const s of [-1, 1]) {
      k.ball(0.05, 0xffffff, s * 0.245, 0.095, 0.335, { s: [1.05, 0.9, 0.35], r: [0, s * 0.18, 0], ...seg(10, 6) }); // 腳底肉球
      for (const d of [-0.05, 0, 0.05]) k.ball(0.017, 0xffffff, s * 0.245 + d, 0.158 - abs(d) * 0.35, 0.335 - abs(d) * 0.1, { s: [1, 1, 0.4], ...seg(6, 4) });
      // 脖子的大蝴蝶結
      k.ball(0.085, 0xffffff, s * 0.09, 0.6, 0.135, { s: [1, 0.68, 0.45], r: [0.1, 0, s * 0.3], ...seg(12, 8) });
      k.add(new THREE.ConeGeometry(0.045, 0.16, 5), 0xffffff, s * 0.055, 0.51, 0.165, { r: [-0.2, 0, s * 0.35], s: [1, 1, 0.3] });
    }
    k.ball(0.032, 0xffffff, 0, 0.6, 0.165, { s: [1, 1.05, 0.8], ...seg(9, 6) });
  },
  deco(k) {
    eyes(k, 0.108, 0.862, 0.098, 0.036, { blush: 0.045, bx: 0.17, bz: 0.022, turn: 0.4 });
    for (const s of [-1, 1]) tube(k, [[0, 0.79, 0.158], [s * 0.014, 0.768, 0.16], [s * 0.036, 0.77, 0.158]], 0.0038, 0x9a6a62, 6, 4);
    // 縫線、愛心補丁
    for (let i = 0; i < 9; i++) k.box(0.005, 0.017, 0.004, 0xd9c6b4, 0.01, 0.42 - i * 0.03, 0.2 - (0.42 - 0.38 - i * 0.03) ** 2 * 1.6, {});
    // 抱著的胡蘿蔔
    const at = { p: [0, 0.4, 0.27], r: [0, 0, -0.32] };
    lathe(k, [[0, -0.19], [0.022, -0.17], [0.052, -0.08], [0.07, 0.04], [0.066, 0.1], [0.035, 0.125], [0, 0.128]], 0xff9a48, 0, 0, 0, 14, { r: [0, 0, PI / 2], at });
    for (const [x, a] of [[-0.05, 0.4], [0.02, -0.5], [0.05, 0.9], [-0.1, -0.2]]) k.add(new THREE.TorusGeometry(0.058 - abs(x) * 0.12, 0.004, 3, 7, 1.1), 0xe07e30, -x, 0, 0.004, { r: [a, PI / 2, 0], at });
    for (const r of [-0.5, 0, 0.5]) k.ball(0.07, r ? 0x7cc060 : 0x94d074, -0.18, r * 0.07, 0, { s: [1, 0.32, 0.3], r: [0, 0, r * 0.9], at, ...seg(8, 5) });
  },
};

// ---------- 🌙 月亮吊床（躺的高度 0.72；吊點高 1.45） ----------
const R1 = 0.55;
const R2 = 0.5;
const OFF = 0.2;
const ang = Math.acos((R1 * R1 - R2 * R2 + OFF * OFF) / (2 * R1 * OFF));
const hammock = {
  frame(k) {
    const wood = 0x9a6a44;
    const dark = 0x7d5334;
    for (const s of [-1, 1]) {
      // 兩邊 A 字腳：往前後撐開
      for (const z of [-1, 1]) tube(k, [[s * 0.53, 1.44, z * 0.015], [s * 0.6, 0.75, z * 0.13], [s * 0.645, 0.03, z * 0.27]], 0.029, wood, 12, 7);
      for (const z of [-1, 1]) k.ball(0.042, dark, s * 0.645, 0.025, z * 0.27, { s: [1, 0.6, 1], ...seg(10, 6) });
      tube(k, [[s * 0.615, 0.5, -0.175], [s * 0.615, 0.5, 0.175]], 0.016, dark, 3, 6);
      k.ring(0.034, 0.009, GOLD, s * 0.42, 1.45, 0, { r: [0, PI / 2, 0], seg: 12 });
      k.ball(0.045, GOLD, s * 0.66, 1.46, 0, seg(10, 8));
      // 柱子上繞小藤
      const v = Array.from({ length: 14 }, (_, i) => [s * (0.645 - i * 0.0085) + cos(i * 1.25) * 0.034, 0.1 + i * 0.094, 0.255 - i * 0.0185 + sin(i * 1.25) * 0.034]);
      tube(k, v, 0.0055, 0x6f8f4e, 26, 3);
      v.forEach((p, i) => i % 2 === 0 && k.ball(0.032, i % 4 ? 0x7fae5a : 0x99c46c, p[0] + cos(i) * 0.028, p[1], p[2] + sin(i) * 0.028, { s: [1, 0.28, 0.6], r: [0.4, -i, 0.5], ...seg(6, 4) }));
      flower(k, s > 0 ? 0xc9b6f2 : 0xffd3e0, s * 0.585, 0.9, 0.15, 0.85, [0, s * 0.3, 0]);
    }
    tube(k, [[-0.66, 1.46, 0], [0, 1.475, 0], [0.66, 1.46, 0]], 0.03, wood, 10, 8);
  },
  moon(k) {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, R1, -PI / 2 - (PI - ang), -PI / 2 + (PI - ang), false);
    const a2 = Math.atan2(R1 * sin(-PI / 2 + (PI - ang)) - OFF, R1 * cos(-PI / 2 + (PI - ang)));
    sh.absarc(0, OFF, R2, a2, PI - a2, true);
    k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 24 }), 0xffe9ae, 0, -0.5, -0.15);
    // 坑坑、睡著的臉（正面、背面都有坑）
    for (const f of [-1, 1]) for (const [a, r, q] of [[-2.35, 0.032, 0.462], [-0.62, 0.026, 0.475], [-1.0, 0.02, 0.44]]) k.ball(r, 0xf5d68a, cos(a) * q, -0.5 + sin(a) * q, f * 0.184, { s: [1, 1, 0.18], ...seg(10, 5) });
    for (const x of [-0.075, 0.075]) {
      tube(k, [[-0.1 + x - 0.03, -0.9, 0.186], [-0.1 + x, -0.918, 0.188], [-0.1 + x + 0.03, -0.9, 0.186]], 0.0058, 0x8a6238, 6, 4);
      k.ball(0.027, 0xffab9e, -0.1 + x * 1.75, -0.927, 0.183, { s: [1, 0.6, 0.2], ...seg(9, 5) });
    }
    tube(k, [[-0.118, -0.937, 0.187], [-0.1, -0.947, 0.188], [-0.082, -0.937, 0.187]], 0.0048, 0x8a6238, 5, 4);
    for (const s of [-1, 1]) {
      tube(k, [[s * 0.42, 0, 0], [s * 0.425, -0.2, 0], [s * 0.435, -0.385, 0]], 0.011, 0xf7efe0, 8, 5);
      for (let i = 0; i < 3; i++) k.ball(0.018, 0xe8d6b8, s * (0.42 + i * 0.004), -0.1 - i * 0.1, 0, { s: [1, 0.7, 1], ...seg(7, 5) });
    }
    pillow(k, 0xfff4e8, 0.115, 0.07, 0.045, -0.265, -0.585, 0, [0, PI / 2, -0.68]); // 一顆枕頭（奶油色，不跟著換色）
    // 掛著的小雲
    for (const [x, y, z, r] of [[-0.29, -0.2, 0.17, 0.05], [0.3, -0.33, 0.17, 0.04]]) {
      k.cyl(0.0025, 0.0025, -y - 0.02, 0xf3ead8, x, y / 2, z * 0.6, { seg: 4, r: [Math.atan2(-z * 0.8, -y), 0, 0] });
      for (const [dx, dy, q] of [[0, 0, 1], [-0.85, -0.2, 0.68], [0.85, -0.18, 0.74]]) k.ball(r * q, 0xffffff, x + dx * r, y + dy * r, z, { s: [1, 0.85, 0.7], ...seg(9, 6) });
    }
  },
  soft(k) {
    // 一整條軟墊，順著月亮彎（作者 12/28「枕頭是否有點太多顆」：原本 5 顆圓球擠在一起）
    cloth(k, 0xffffff, 26, 30, (u, v) => {
      const t = (v - 0.5) * 1.62; // 沿著月亮內側的角度
      const e = Math.max(0, 1 - abs(v * 2 - 1) ** 7) ** 0.5; // 兩頭收圓
      const a = u * PI * 2;
      const f = (n, q) => Math.sign(n) * abs(n) ** q;
      const r = 0.455 - f(sin(a), 0.6) * 0.047 * e;
      return [sin(t) * r, -0.3 - cos(t) * r, -f(cos(a), 0.45) * 0.178 * (0.55 + 0.45 * e) * (e ? 1 : 0.6)];
    });
    // 搭在邊邊的小被子
    cloth(k, 0xffffff, 10, 12, (u, v) => {
      const x = 0.05 + u * 0.24;
      const w = v * 0.5;
      const top = -0.8 + 0.5 - Math.sqrt(Math.max(0, 0.25 - x * x)) + 0.095;
      return w < 0.2 ? [x, top + 0.006 * sin(u * 18), w] : [x, top - (w - 0.2) + 0.004, 0.2 + 0.01 * sin(u * 15) + 0.006];
    });
  },
};
const PARTS = { pass_glowtree: glowtree, xm_snowman: snowman, xm_reindeer: reindeer, cn_moongate: gate, pass_bunny: bunny, pass_moonhammock: hammock };
const TINT = new Set(['leaf', 'fur', 'pink', 'soft']);

let MT = null;
const mats = () => {
  const M = (o) => markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o }));
  const D = { side: THREE.DoubleSide };
  return {
    base: M(D), body: M(D), deco: M(), frame: M(), moon: M({ emissive: 0xffd878, emissiveIntensity: 0.22 }), arm: M(),
    leaf: M({ color: 0xb2d49c, emissive: 0xfff0c0, emissiveIntensity: 0.1 }), fur: M({ color: 0xfbf4ea, roughness: 1 }), pink: M({ color: 0xffb6c4, roughness: 0.95 }), soft: M({ ...D, color: 0xc8b8f0, roughness: 0.95 }),
    nose: markShared(new THREE.MeshBasicMaterial({ vertexColors: true })),
  };
};
const BULBS = [0xffd27a, 0xffb8e0, 0xb8e4ff, 0xfff1a8];
let BM = null;
const GEO = {};
const once = (n, make) => {
  if (!GEO[n]) {
    const k = kit();
    make(k);
    GEO[n] = markShared(k.geo());
  }
  return GEO[n];
};
export function buildPass3(id, g) {
  const P = PARTS[id];
  if (!P) return false;
  MT ??= mats();
  const swing = id === 'pass_moonhammock' ? new THREE.Group() : null;
  for (const key of Object.keys(P)) {
    if (key === 'arm') continue;
    const m = new THREE.Mesh(once(`${id}:${key}`, P[key]), MT[key]);
    if (!TINT.has(key)) m.userData.noTint = true;
    (swing && key !== 'frame' ? swing : g).add(m);
  }
  const small = (n, r, s, i) => {
    BM ??= BULBS.map((c) => markShared(new THREE.MeshBasicMaterial({ color: c })));
    return new THREE.Mesh(once(n, (k) => r.forEach((p) => k.ball(s, 0xffffff, ...p, seg(8, 6)))), BM[i]);
  };
  if (id === 'pass_glowtree') for (let i = 0; i < 4; i++) {
    const b = small(`bulb${i}`, BULB.filter((_, j) => j % 4 === i), 0.027, i);
    b.userData.bulb = i; // 按 E 換顏色用
    g.add(b);
  }
  if (id === 'xm_snowman') {
    const arm = (s) => {
      const a = new THREE.Group();
      a.position.set(s * 0.17, 0.3, 0.02);
      const m = new THREE.Mesh(once('sm:arm', P.arm), MT.arm);
      m.scale.x = s;
      a.add(m);
      g.add(a);
      return a;
    };
    arm(-1);
    const wave = arm(1);
    g.userData.tick = (dt, t) => {
      const want = g.userData.near ? 1 : 0.5; // 作者 11/27「揮手雪人根本沒在揮手」：平常也輕輕揮，有人走近揮更大
      g.userData.w = (g.userData.w ?? 0) + (want - (g.userData.w ?? 0)) * Math.min(1, dt * 4);
      wave.rotation.z = g.userData.w * (0.75 + sin(t * 8) * 0.35);
    };
  }
  if (swing) {
    swing.position.y = 1.45;
    swing.userData.sway = true; // 平常輕輕晃，有人躺著晃大一點（homeRoom）
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) st[i ? 'lineTo' : 'moveTo'](cos(PI / 2 + (i * PI) / 5) * (i % 2 ? 0.021 : 0.045), sin(PI / 2 + (i * PI) / 5) * (i % 2 ? 0.021 : 0.045));
    BM ??= BULBS.map((c) => markShared(new THREE.MeshBasicMaterial({ color: c })));
    const s = new THREE.Mesh(once('hm:star', (k) => {
      for (const [x, y, z, q] of [[-0.13, -0.3, 0.19, 1], [0.12, -0.16, 0.18, 1.15], [0.02, -0.42, 0.2, 0.8]]) {
        k.add(new THREE.ExtrudeGeometry(st, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.007, bevelSegments: 1 }), 0xffffff, x, y, z, { s: [q, q, q] });
        k.cyl(0.0022, 0.0022, -y - 0.05, 0xffffff, x, y / 2, z * 0.6, { seg: 3, r: [Math.atan2(-z * 0.8, -y), 0, 0] });
      }
    }), BM[3]);
    s.userData.noTint = true;
    swing.add(s);
    g.add(swing);
  }
  return true;
}
