import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe } from './furniturePass2.js';
import { puff, board, rbox, tube, seg } from './furnitureSoft.js';
import { roundRect, plate, brickGeo } from './furnitureKitchen.js';

/**
 * 📚 一般大件家具優化第 3 批「櫃子書房」（作者 12/28 09:18「可」）
 *   bookshelf 書架、showcase 展示收納櫃、q_cabinet 獎盃展示牆、desk 小書桌、eu_clock 落地擺鐘、rocking 小搖椅、hatrack 衣帽架
 *   大小、層板高度、坐的高度、可以換的顏色都跟以前一樣；⚡ 同一個顏色合成一塊、形狀和材質大家共用
 */
const { PI, sin, cos, abs } = Math;
const TAU = PI * 2;
const W = 0xffffff;
const DIM = 0xd4d4d4; // 會換色的部分：木紋、凹線＝同色深一點
const GOLD = 0xc8a050;
/** 櫃子格子上面兩個角的小弧形托架 */
const corner = (r) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(r, 0);
  s.quadraticCurveTo(r * 0.25, -r * 0.25, 0, -r);
  s.lineTo(0, 0);
  return s;
};
const brackets = (k, c, x0, x1, y, z, r = 0.05) => {
  for (const q of [0, 1]) k.add(new THREE.ExtrudeGeometry(corner(r), { depth: 0.018, bevelEnabled: false, curveSegments: 5 }).scale(q ? -1 : 1, 1, 1), c, q ? x1 : x0, y, z);
};

// ---------- 📚 書架（頂面 0.915，上面可以放東西） ----------
const DK = 0x7a5236;
const LT = 0x9a6e4a;
const BOOKS = [0xd85a5a, 0x5a8ad8, 0xe8c45a, 0x6ab07a, 0xb07ad8, 0xe08a4a];
const bookList = [];
for (let sh = 0; sh < 2; sh++) {
  let x = -0.275;
  for (let i = 0; i < 7; i++) {
    const w = [0.06, 0.05, 0.068, 0.055, 0.062, 0.05, 0.058][(i + sh * 3) % 7];
    const h = 0.185 + ((i * 7 + sh * 3) % 5) * 0.013;
    const lean = i === 6 ? 0.2 : 0; // 最後一本斜斜靠著
    bookList.push({ c: (i + sh * 2) % 6, w, h, x: x + w / 2 + (lean ? 0.03 : 0), y: 0.036 + sh * 0.3 + h / 2 + (lean ? 0.003 : 0), z: 0.005 + ((i * 5) % 3) * 0.008, lean });
    x += w + 0.006;
  }
}
const book = (n) => (k) => bookList.forEach((b) => b.c === n && k.add(brickGeo(b.w, b.h, 0.24), W, b.x, b.y, b.z, { r: [0, 0, b.lean] }));
const shelf = {
  base(k) {
    rbox(k, 0.62, 0.88, 0.02, 0.006, LT, 0, 0.45, -0.17);
    for (const x of [-0.15, 0, 0.15]) k.box(0.006, 0.86, 0.004, DK, x, 0.45, -0.159);
    for (const s of [-1, 1]) rbox(k, 0.042, 0.885, 0.355, 0.012, DK, s * 0.306, 0.4425, 0);
    for (const y of [0.02, 0.32, 0.62]) rbox(k, 0.58, 0.03, 0.34, 0.01, y === 0.02 ? DK : LT, 0, y, 0);
    rbox(k, 0.68, 0.036, 0.375, 0.016, DK, 0, 0.897, 0); // 頂板
    brackets(k, DK, -0.286, 0.286, 0.879, 0.15);
    for (const b of bookList) for (const q of [0.3, -0.34]) {
      const [dx, dy] = [0, b.h * q];
      k.box(b.w * 0.86, 0.009, 0.002, 0xfff0c8, b.x + dx * cos(b.lean) - dy * sin(b.lean), b.y + dy * cos(b.lean), b.z + 0.1205, { r: [0, 0, b.lean] });
    }
    // 最上層：躺著兩本書、小盆栽
    k.add(brickGeo(0.2, 0.036, 0.15), 0xe8dcc6, -0.15, 0.654, 0.03, { r: [0, 0.1, 0] });
    k.add(brickGeo(0.17, 0.03, 0.135), 0x8fb0a0, -0.155, 0.687, 0.03, { r: [0, -0.12, 0] });
    lathe(k, [[0, 0], [0.036, 0], [0.05, 0.07], [0.054, 0.072], [0.05, 0.078], [0, 0.07]], 0xd98a62, 0.15, 0.635, 0.03, 14);
    for (let i = 0; i < 7; i++) k.ball(0.04, i % 2 ? 0x7fae5a : 0x9cc872, 0.15 + cos(i * 2.4) * 0.03, 0.75 + (i % 3) * 0.018, 0.03 + sin(i * 2.4) * 0.03, { s: [0.42, 1.05, 0.2], r: [sin(i * 2.4) * 0.8, -i * 2.4, -cos(i * 2.4) * 0.8], ...seg(8, 6) });
  },
  b0: book(0), b1: book(1), b2: book(2), b3: book(3), b4: book(4), b5: book(5),
};

// ---------- 🗄️ 展示收納櫃（層板 0.06／0.54／0.99、頂 1.455） ----------
const SD = 0x8a6644;
const showcase = {
  board(k) {
    rbox(k, 0.72, 1.4, 0.026, 0.006, W, 0, 0.73, -0.19);
    for (const x of [-0.18, 0, 0.18]) k.box(0.007, 1.34, 0.003, DIM, x, 0.73, -0.1762);
    for (const y of [0.52, 0.97]) rbox(k, 0.71, 0.035, 0.37, 0.012, W, 0, y, -0.002);
  },
  base(k) {
    rbox(k, 0.78, 0.045, 0.42, 0.018, SD, 0, 0.0225, 0);
    rbox(k, 0.72, 0.03, 0.38, 0.008, SD, 0, 0.045, 0);
    for (const s of [-1, 1]) rbox(k, 0.042, 1.4, 0.39, 0.014, SD, s * 0.368, 0.73, 0);
    rbox(k, 0.74, 0.03, 0.4, 0.012, SD, 0, 1.408, 0);
    rbox(k, 0.79, 0.034, 0.425, 0.016, SD, 0, 1.438, 0);
    for (const y of [0.502, 0.952, 1.394]) brackets(k, SD, -0.348, 0.348, y, 0.16, 0.06);
  },
};

// ---------- 🏆 獎盃展示牆（3×3 格，中間在 x 0.4） ----------
const QX = 0.4;
const FR = 0x6a4a32;
const cabinet = {
  base(k) {
    rbox(k, 1.55, 0.05, 0.36, 0.018, FR, QX, 0.025, 0);
    k.box(1.46, 0.02, 0.32, FR, QX, 0.05, 0);
    k.box(1.48, 1.56, 0.02, 0xe8d6b8, QX, 0.82, -0.16);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { // 每格背板一圈淡淡的邊框
      const s = roundRect(0.38, [0.42, 0.42, 0.42][j], 0.03);
      s.holes.push(roundRect(0.355, 0.395, 0.02, 0, 0, THREE.Path));
      k.add(new THREE.ShapeGeometry(s, 4), 0xd6bf98, QX + (i - 1) * 0.495, 0.31 + j * 0.52, -0.1485);
    }
    for (const y of [0.56, 1.08]) rbox(k, 1.46, 0.032, 0.32, 0.012, 0x8a6644, QX, y, 0);
    for (const x of [-0.75, -0.24, 0.24, 0.75]) {
      const o = abs(x) > 0.5;
      rbox(k, o ? 0.05 : 0.032, 1.55, 0.335, 0.012, FR, QX + x, 0.82, 0);
    }
    for (const y of [0.543, 1.063, 1.588]) for (const [a, b] of [[-0.725, -0.256], [-0.224, 0.224], [0.256, 0.725]]) brackets(k, FR, QX + a, QX + b, y, 0.13, 0.055);
    rbox(k, 1.56, 0.062, 0.37, 0.02, FR, QX, 1.62, 0);
    for (const y of [0.538, 1.058, 1.582]) for (const x of [-0.49, 0, 0.49]) k.cyl(0.03, 0.022, 0.012, GOLD, QX + x, y, -0.09, { seg: 12 }); // 小燈座
    // 金色小牌子＋小獎盃
    plate(k, 0xd2a84e, roundRect(0.36, 0.062, 0.02), 0.004, QX, 1.62, 0.186);
    lathe(k, [[0, -0.018], [0.012, -0.018], [0.004, -0.01], [0.004, -0.004], [0.014, 0.004], [0.016, 0.018], [0, 0.018]], 0xfff0b8, QX, 1.62, 0.197, 10);
    for (const s of [-1, 1]) k.ball(0.006, 0xfff0b8, QX + s * 0.1, 1.62, 0.195, seg(8, 5));
  },
};
const lamps = (k) => {
  for (const y of [0.53, 1.05, 1.574]) for (const x of [-0.49, 0, 0.49]) k.ball(0.019, 0xffe9b0, QX + x, y, -0.09, { s: [1, 0.6, 1], ...seg(12, 7) });
};

// ---------- ✏️ 小書桌（桌面 0.56） ----------
const desk = {
  wood(k) {
    rbox(k, 0.69, 0.04, 0.45, 0.018, W, 0, 0.54, 0);
    for (const z of [-0.1, 0.02, 0.14]) k.box(0.5, 0.0012, 0.004, DIM, z * 0.3, 0.5604, z);
    for (const x of [-0.295, 0.295]) for (const z of [-0.175, 0.175]) lathe(k, [[0, 0], [0.013, 0], [0.018, 0.02], [0.016, 0.1], [0.026, 0.36], [0.028, 0.44], [0.028, 0.52], [0, 0.52]], W, x, 0, z, 10);
    rbox(k, 0.57, 0.075, 0.018, 0.006, W, 0, 0.485, -0.18);
    rbox(k, 0.018, 0.075, 0.32, 0.006, W, -0.295, 0.485, 0);
    rbox(k, 0.26, 0.075, 0.018, 0.006, W, -0.145, 0.485, 0.18);
    k.add(new THREE.CylinderGeometry(0.013, 0.013, 0.58, 8), W, 0, 0.14, -0.175, { r: [0, 0, PI / 2] }); // 踩腳的橫桿
  },
  cream(k) {
    rbox(k, 0.27, 0.13, 0.37, 0.012, W, 0.15, 0.457, 0);
    const s = roundRect(0.255, 0.115, 0.014);
    s.holes.push(roundRect(0.205, 0.068, 0.01, 0, 0, THREE.Path));
    plate(k, W, s, 0.007, 0.15, 0.457, 0.186);
  },
  blue: (k) => rbox(k, 0.16, 0.012, 0.12, 0.005, W, -0.19, 0.5665, 0.06, { r: [0, 0.2, 0] }),
  pen: (k) => k.add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.11, 6), W, -0.045, 0.568, 0.1, { r: [0, 0.35, PI / 2] }),
  base(k) {
    k.ball(0.019, 0x9a6a40, 0.15, 0.457, 0.208, seg(14, 10));
    // 筆記本的紙和小標籤、鉛筆的橡皮和筆尖
    const at = { p: [-0.19, 0.5665, 0.06], r: [0, 0.2, 0] };
    k.box(0.075, 0.0016, 0.034, 0xfffaf0, 0.01, 0.0064, -0.015, { at });
    k.box(0.006, 0.0014, 0.12, 0xfffaf0, -0.062, 0.0063, 0, { at });
    const p = { p: [-0.045, 0.568, 0.1], r: [0, 0.35, 0] };
    k.add(new THREE.CylinderGeometry(0.0078, 0.0078, 0.014, 6), 0xf4a0a8, -0.062, 0, 0, { r: [0, 0, PI / 2], at: p });
    k.add(new THREE.ConeGeometry(0.0075, 0.022, 6), 0xf2d8b0, 0.066, 0, 0, { r: [0, 0, -PI / 2], at: p });
    // 小筆筒
    lathe(k, [[0, 0], [0.03, 0], [0.033, 0.06], [0.029, 0.062], [0.027, 0.012], [0, 0.012]], 0xf6c8b8, 0.24, 0.56, -0.12, 14);
    for (const [x, z, c, r] of [[0.012, 0, 0xe86a6a, -0.18], [-0.01, 0.008, 0x6ab07a, 0.16], [0, -0.012, 0x7a9ae0, 0.02]]) k.cyl(0.0055, 0.0055, 0.095, c, 0.24 + x, 0.62, -0.12 + z, { r: [0, 0, r], seg: 6 });
  },
};

// ---------- 🕰️ 落地擺鐘（靠後 z -0.1；鐘擺真的在裡面擺） ----------
const CW = 0x6a3a22;
const CL = 0x874e30;
const clock = {
  base(k) {
    rbox(k, 0.44, 0.06, 0.31, 0.018, CW, 0, 0.03, -0.1);
    rbox(k, 0.4, 0.2, 0.28, 0.014, CW, 0, 0.15, -0.1);
    const pn = roundRect(0.3, 0.13, 0.02);
    pn.holes.push(roundRect(0.25, 0.08, 0.012, 0, 0, THREE.Path));
    plate(k, CL, pn, 0.006, 0, 0.15, 0.041);
    // 鐘身：前面挖一個拱形的長窗
    const s = roundRect(0.35, 0.86, 0.01, 0, 0.68);
    const h = new THREE.Path();
    h.moveTo(-0.115, 0.34);
    h.lineTo(0.115, 0.34);
    h.lineTo(0.115, 0.94);
    h.absarc(0, 0.94, 0.115, 0, PI, false);
    h.lineTo(-0.115, 0.34);
    s.holes.push(h);
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }), CW, 0, 0, 0);
    for (const q of [-1, 1]) k.box(0.05, 0.86, 0.22, CW, q * 0.15, 0.68, -0.11);
    k.box(0.35, 0.86, 0.02, 0x4a2616, 0, 0.68, -0.21);
    tube(k, [[-0.115, 0.34, 0.031], [-0.115, 0.6, 0.031], [-0.115, 0.94, 0.031], ...Array.from({ length: 7 }, (_, i) => [-cos(((i + 1) / 8) * PI) * 0.115, 0.94 + sin(((i + 1) / 8) * PI) * 0.115, 0.031]), [0.115, 0.94, 0.031], [0.115, 0.6, 0.031], [0.115, 0.34, 0.031]], 0.007, GOLD, 50, 5);
    tube(k, [[-0.115, 0.34, 0.031], [0, 0.34, 0.031], [0.115, 0.34, 0.031]], 0.007, GOLD, 4, 5);
    // 鐘頭：圓拱頂
    rbox(k, 0.42, 0.035, 0.3, 0.012, CW, 0, 1.11, -0.1);
    const top = (x) => 1.5 + 0.13 * Math.sqrt(Math.max(0, 1 - (x / 0.2) ** 2));
    board(k, CW, -0.2, 0.2, 1.12, top, 0.28, 0, -0.1, { b: 0.012, n: 22 });
    tube(k, Array.from({ length: 13 }, (_, i) => ((a) => [-cos(a) * 0.205, 1.5 + sin(a) * 0.137, 0.035])((i / 12) * PI)), 0.013, CL, 28, 6);
    for (const q of [-1, 1]) k.ball(0.02, GOLD, q * 0.205, 1.5, 0.035, seg(10, 7));
    k.ball(0.028, GOLD, 0, 1.66, -0.1, seg(12, 8));
    lathe(k, [[0, 0], [0.012, 0], [0.004, 0.03], [0, 0.05]], GOLD, 0, 1.68, -0.1, 8);
    // 鐘面
    k.cyl(0.135, 0.135, 0.012, 0xfaf3e0, 0, 1.36, 0.045, { r: [PI / 2, 0, 0], seg: 32 });
    k.add(new THREE.TorusGeometry(0.135, 0.012, 6, 36), GOLD, 0, 1.36, 0.05);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      k.box(i % 3 ? 0.006 : 0.01, i % 3 ? 0.014 : 0.024, 0.003, 0x4a3024, sin(a) * 0.108, 1.36 + cos(a) * 0.108, 0.0525, { r: [0, 0, -a] });
    }
    for (const [a, l, w] of [[-0.95, 0.055, 0.012], [0.9, 0.082, 0.008]]) k.box(w, l, 0.004, 0x3a2a22, sin(a) * l * 0.42, 1.36 + cos(a) * l * 0.42, 0.056, { r: [0, 0, -a] });
    k.ball(0.011, GOLD, 0, 1.36, 0.058, { s: [1, 1, 0.5], ...seg(10, 6) });
  },
};
const pend = (k) => {
  k.cyl(0.005, 0.005, 0.4, 0xd8b060, 0, -0.2, 0, { seg: 6 });
  k.cyl(0.05, 0.05, 0.014, 0xe0b45c, 0, -0.43, 0, { r: [PI / 2, 0, 0], seg: 22 });
  k.add(new THREE.TorusGeometry(0.036, 0.004, 5, 22), 0xf2d890, 0, -0.43, 0.008);
};

// ---------- 🪑 小搖椅（坐的那面 0.37） ----------
const RW = 0.29; // 作者 12/28 09:27「坐下去是否卡太多」：加寬，扶手在圓滾滾的身體外面
const rocking = {
  wood(k) {
    for (const s of [-1, 1]) {
      const x = s * (RW - 0.03);
      tube(k, [-0.34, -0.22, -0.08, 0.06, 0.2, 0.32].map((z) => [x, 0.022 + z * z * 0.75, z]), 0.021, W, 18, 6); // 弧形的腳
      for (const z of [-0.34, 0.32]) k.ball(0.022, W, x, 0.022 + z * z * 0.75, z, seg(10, 7));
      for (const z of [-0.17, 0.17]) k.cyl(0.018, 0.015, 0.24, W, x, 0.15, z, { seg: 9 });
      tube(k, [[s * (RW - 0.02), 0.26, -0.235], [s * (RW - 0.01), 0.54, -0.265], [s * (RW - 0.03), 0.77, -0.31]], 0.019, W, 12, 6); // 靠背兩邊
      k.ball(0.027, W, s * (RW - 0.03), 0.765, -0.309, seg(10, 7));
      tube(k, [[s * (RW - 0.012), 0.44, -0.25], [s * (RW + 0.03), 0.445, -0.06], [s * (RW + 0.025), 0.425, 0.17]], 0.018, W, 12, 6); // 扶手
      k.ball(0.022, W, s * (RW + 0.025), 0.425, 0.17, seg(10, 7));
      k.cyl(0.013, 0.015, 0.17, W, s * (RW + 0.012), 0.345, 0.14, { seg: 8, r: [0, 0, -s * 0.1] });
    }
    rbox(k, RW * 2 + 0.01, 0.04, 0.47, 0.018, W, 0, 0.265, -0.02);
    const e = RW - 0.03;
    tube(k, [[-e, 0.765, -0.309], [-e / 2, 0.805, -0.321], [0, 0.818, -0.324], [e / 2, 0.805, -0.321], [e, 0.765, -0.309]], 0.026, W, 16, 6);
    for (const x of [-0.17, -0.085, 0, 0.085, 0.17]) tube(k, [[x, 0.27, -0.235], [x, 0.56, -0.272], [x, 0.8, -0.321]], 0.01, DIM, 8, 5);
  },
  pink: (k) => puff(k, W, 0.5, 0.075, 0.42, 0, 0.305, -0.01, { e: 0.32, ey: 0.65 }),
  pillow: (k) => puff(k, W, 0.36, 0.24, 0.08, 0, 0.56, -0.238, { e: 0.55, ey: 0.6, r: [-0.16, 0, 0] }),
  base(k) {
    // 抱枕上的小愛心
    const h = new THREE.Shape();
    h.moveTo(0, -0.034);
    h.bezierCurveTo(-0.058, 0.004, -0.026, 0.043, 0, 0.015);
    h.bezierCurveTo(0.026, 0.043, 0.058, 0.004, 0, -0.034);
    k.add(new THREE.ExtrudeGeometry(h, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 6 }), 0xf58aa8, 0, 0.56, -0.2, { r: [-0.16, 0, 0] });
  },
};

// ---------- 🧥 衣帽架（掛勾位置跟以前一樣，主人的帽子、背包、圍巾掛在上面） ----------
const hat = {
  base(k) {
    lathe(k, [[0, 0.1], [0.036, 0.1], [0.04, 0.13], [0.028, 0.18], [0.024, 0.3], [0.031, 0.42], [0.022, 0.5], [0.022, 0.95], [0.032, 1.0], [0.022, 1.06], [0.02, 1.15], [0.032, 1.165], [0, 1.17]], DK, 0, 0, 0, 14);
    k.ball(0.042, LT, 0, 1.2, 0, seg(16, 12));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + PI / 6;
      tube(k, [[0.02, 0.2], [0.09, 0.165], [0.16, 0.07], [0.215, 0.026]].map(([r, y]) => [cos(a) * r, y, sin(a) * r]), 0.021, DK, 16, 6);
      k.ball(0.028, DK, cos(a) * 0.215, 0.026, sin(a) * 0.215, { s: [1, 0.85, 1], ...seg(12, 8) });
    }
    for (const [a, y] of [[0, 1.05], [2.1, 0.85], [-2.1, 0.68]]) {
      tube(k, [[0.015, y - 0.045], [0.075, y - 0.05], [0.125, y - 0.015], [0.14, y + 0.045]].map(([r, h]) => [sin(a) * r, h, cos(a) * r]), 0.0125, DK, 16, 6);
      k.ball(0.021, LT, sin(a) * 0.141, y + 0.052, cos(a) * 0.141, seg(10, 7));
    }
  },
};

/** 每件：哪一部分、什麼顏色（base 不換色；其他選了顏色會跟著換） */
const PARTS = {
  bookshelf: [shelf, Object.fromEntries(BOOKS.map((c, i) => [`b${i}`, c]))],
  showcase: [showcase, { board: 0xb08a5e }],
  q_cabinet: [cabinet, {}],
  desk: [desk, { wood: 0xe0bc8e, cream: 0xf4e2c4, blue: 0x8ab8e8, pen: 0xffd23a }],
  eu_clock: [clock, {}],
  rocking: [rocking, { wood: 0xc08a5a, pink: 0xf4a6b6, pillow: 0xfbe0e6 }],
  hatrack: [hat, {}],
};
const GEO = {};
const MAT = {};
const once = (key, make) => {
  if (!GEO[key]) {
    const k = kit();
    make(k);
    GEO[key] = markShared(k.geo());
  }
  return GEO[key];
};
const mat = (c) => (MAT[c] ??= markShared(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.8 })));
export function buildStudy(id, g) {
  const P = PARTS[id];
  if (!P) return false;
  const put = (key, make, m) => {
    const o = new THREE.Mesh(once(`${id}:${key}`, make), m);
    g.add(o);
    return o;
  };
  for (const [n, make] of Object.entries(P[0])) {
    const o = put(n, make, mat(P[1][n] ?? W));
    if (n === 'base') o.userData.noTint = true;
  }
  if (id === 'q_cabinet') put('lamps', lamps, (MAT.lamp ??= markShared(new THREE.MeshBasicMaterial({ vertexColors: true })))).userData.noTint = true;
  if (id === 'eu_clock') {
    const p = put('pend', pend, mat(W));
    p.position.set(0, 1.0, -0.06);
    g.userData.tick = (_dt, t) => (p.rotation.z = sin(t * 2.4) * 0.12);
    const gl = put('glass', (k) => k.box(0.225, 0.71, 0.002, W, 0, 0.697, 0), (MAT.glass ??= markShared(new THREE.MeshStandardMaterial({ color: 0xfff3d8, transparent: true, opacity: 0.14, roughness: 0.2, depthWrite: false }))));
    gl.position.z = 0.012;
    gl.castShadow = false;
  } else if (id !== 'hatrack') g.userData.still = true; // ⚡ 手機上每件合成一塊（furnBatch.js fuseStill）
  return true;
}
