import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe, cloth } from './furniturePass2.js';
import { rbox, tube, seg } from './furnitureSoft.js';
import { roundRect, plate } from './furnitureKitchen.js';

/**
 * 🐟 一般大件家具優化第 4 批「魚缸」（作者 12/28 09:31「可」）
 *   tank_wall 整面牆、tank_l 巨型、tank_tube 圓柱、tank_round 圓形、aquarium 大魚缸、tank_plant 水草造景、tank_wood 木框復古
 *   大小、疊放的高度、魚游的範圍都跟以前一樣（魚在 furniture.js tankFish）
 *   🌿 水草會飄、圓柱缸的氣泡會往上冒：在顯示卡上動，不用每一缸每一幀算（手機不卡）；形狀和材質大家共用
 */
const { PI, sin, cos, abs } = Math;
const TAU = PI * 2;
const W = 0xffffff;
const SAND = 0xecdcb0;
const G = [0x4f9a4a, 0x6fb552, 0x3a8458, 0x8cc860];
const ROCK = [0xa8a294, 0x8f8a80, 0xbab4a6];
const GOLD = 0xc8a050;

// ---------- 缸底的小東西（不會動） ----------
/** 有高低的沙子（方缸） */
const sand = (k, w, d, y, x0 = 0, z0 = 0, c = SAND) => {
  cloth(k, c, 14, 6, (u, v) => {
    const e = u === 0 || u === 1 || v === 0 || v === 1;
    const [x, z] = [(u - 0.5) * w, (0.5 - v) * d];
    return [x0 + x, e ? y - 0.05 : y + 0.012 * sin(x * 13 + z * 5) + 0.008 * sin(z * 19 - x * 7), z0 + z];
  });
};
const rock = (k, x, y, z, r, i = 0) => k.ball(r, ROCK[i % 3], x, y + r * 0.45, z, { s: [1.25, 0.8, 1], r: [0.2 * i, i * 1.3, 0.15], ...seg(12, 8) });
const coral = (k, c, x, y, z, s) => {
  for (const [a, l, t] of [[0, 0.17, 0], [1.2, 0.13, 0.5], [2.9, 0.14, 0.45], [4.4, 0.11, 0.6], [5.4, 0.12, 0.35]]) {
    const p = (q) => [x + cos(a) * sin(t) * l * q * s, y + cos(t) * l * q * s, z + sin(a) * sin(t) * l * q * s * 0.7];
    tube(k, [p(0), p(0.5), p(1)], 0.013 * s, c, 6, 6);
    k.ball(0.019 * s, c, ...p(1), seg(9, 7));
  }
};
const star = (k, c, x, y, z, s) => {
  for (let i = 0; i < 5; i++) k.ball(0.022 * s, c, x + cos(i * 1.2566) * 0.022 * s, y, z + sin(i * 1.2566) * 0.022 * s, { s: [1.3, 0.4, 0.6], r: [0, -i * 1.2566, 0], ...seg(8, 5) });
};
const log = (k, pts, r) => {
  tube(k, pts, r, 0x8a6242, 12, 7);
  for (const p of [pts[0], pts[pts.length - 1]]) k.ball(r * 1.02, 0x9c7250, ...p, seg(9, 7));
};
const castle = (k, x, y, z) => {
  const c = 0xd8ccc0;
  for (const [dx, h, r] of [[-0.055, 0.1, 0.026], [0.055, 0.1, 0.026], [0, 0.135, 0.032]]) {
    k.cyl(r * 0.92, r, h, c, x + dx, y + h / 2, z, { seg: 14 });
    k.add(new THREE.ConeGeometry(r * 1.3, r * 1.9, 14), 0xf08a9a, x + dx, y + h + r * 0.9, z);
  }
  rbox(k, 0.11, 0.055, 0.04, 0.006, c, x, y + 0.0275, z);
  k.cyl(0.013, 0.013, 0.004, 0x5a4a44, x, y + 0.03, z + 0.033, { r: [PI / 2, 0, 0], seg: 12 });
  k.box(0.026, 0.03, 0.004, 0x5a4a44, x, y + 0.015, z + 0.033);
};

/** 桌上缸的迷你小屋 */
const castle2 = (k, x, y, z) => {
  k.cyl(0.021, 0.024, 0.045, 0xe4d8cc, x, y + 0.022, z, { seg: 16 });
  k.add(new THREE.ConeGeometry(0.032, 0.036, 16), 0xf08a9a, x, y + 0.062, z);
  k.cyl(0.0075, 0.0075, 0.003, 0x5a4a44, x, y + 0.03, z + 0.022, { r: [PI / 2, 0, 0], seg: 12 });
};

// ---------- 🌿 會飄的水草 ----------
/** 葉子不能飄出玻璃：[左右一半, 前後一半] */
let LIM = [9, 9];
const keep = (v, l) => Math.max(-l, Math.min(l, v));
/** 一片軟軟的長葉子 */
const blade = (k, c, x, y, z, h, w, a, bend) => cloth(k, c, 2, 7, (u, v) => {
  const q = (u - 0.5) * w * (0.35 + 0.9 * sin(PI * Math.min(1, v * 0.85 + 0.12)));
  const off = bend * v * v * h + sin(v * 5 + a * 3) * 0.012 * v;
  const e = 0.008 + 0.075 * v * h; // 留一點飄的空間
  return [keep(x + cos(a) * off, LIM[0] - e - w * 0.5) + cos(a + PI / 2) * q, y + v * h - (u === 0.5 ? 0 : 0.004), keep(z + sin(a) * off * 0.6, LIM[1] - e * 0.5 - w * 0.3) + sin(a + PI / 2) * q * 0.6];
});
/** 一叢長葉子 */
const kelp = (k, x, y, z, h, n = 5, w = 0.036, i0 = 0) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + i0;
    blade(k, G[(i + i0) % 4], x + cos(a) * 0.022, y - 0.01, z + sin(a) * 0.016, h * (1 - (i % 4) * 0.17), w, a, 0.1 + (i % 3) * 0.05);
  }
};
/** 一根莖、兩邊圓葉子 */
const bushy = (k, x, y, z, h, c, r = 0.02) => {
  k.cyl(0.004, 0.005, h, 0x5a8a4a, x, y + h / 2, z, { seg: 5 });
  const n = Math.max(4, Math.round(h / 0.036));
  for (let i = 0; i < n; i++) {
    const [a, t] = [i * 2.2, (i + 1) / n];
    k.ball(r * (1.25 - t * 0.5), i % 3 ? c : 0xa8d878, x + cos(a) * r * 0.95, y + t * h, z + sin(a) * r * 0.8, { s: [1.15, 0.35, 0.75], r: [0, -a, 0.45], ...seg(8, 5) });
  }
};

// ---------- 7 個缸：b 缸底和櫃子、p 水草、w 水 [寬, 高, 深, x, y, z]、lit 燈 ----------
const lidDoor = (k, w, h, x, y, z, c, c2) => {
  rbox(k, w - 0.02, h - 0.02, 0.008, 0.003, c2, x, y, z);
  const s = roundRect(w - 0.006, h - 0.006, 0.018);
  s.holes.push(roundRect(w - 0.07, h - 0.07, 0.012, 0, 0, THREE.Path));
  plate(k, c, s, 0.008, x, y, z + 0.001);
};
const T = {
  aquarium: {
    b(k) {
      rbox(k, 0.72, 0.35, 0.47, 0.02, 0x7a5236, 0, 0.18, 0);
      rbox(k, 0.75, 0.034, 0.5, 0.014, 0x5a3c26, 0, 0.375, 0);
      for (const s of [-1, 1]) {
        lidDoor(k, 0.325, 0.28, s * 0.17, 0.185, 0.234, 0x8f6644, 0x7a5236);
        k.ball(0.015, GOLD, s * 0.036, 0.2, 0.256, seg(12, 8));
      }
      k.box(0.68, 0.045, 0.44, SAND, 0, 0.408, 0);
      sand(k, 0.676, 0.436, 0.438);
      castle(k, -0.13, 0.432, -0.09);
      rock(k, 0.17, 0.43, 0.1, 0.038, 0);
      rock(k, 0.225, 0.43, 0.06, 0.026, 1);
      rock(k, -0.26, 0.43, 0.12, 0.028, 2);
      star(k, 0xf6a45a, 0.03, 0.45, 0.15, 1);
      rbox(k, 0.74, 0.034, 0.49, 0.014, 0x5a3c26, 0, 0.823, 0);
    },
    p(k) {
      kelp(k, 0.25, 0.435, -0.12, 0.27, 6);
      kelp(k, -0.285, 0.435, -0.13, 0.23, 5, 0.034, 1);
      bushy(k, 0.1, 0.435, -0.15, 0.13, 0x7cbc5a);
    },
    w: [0.68, 0.4, 0.44, 0, 0.608, 0],
    lit: [0.5, 0.3, 0, 0.803, 0],
    base: 0.435,
    c: 0x6ab8e8,
  },
  tank_l: {
    b(k) {
      rbox(k, 0.79, 0.3, 0.61, 0.02, 0x3e2c1e, 0, 0.15, 0);
      lidDoor(k, 0.7, 0.21, 0, 0.15, 0.304, 0x553c28, 0x3e2c1e);
      rbox(k, 0.13, 0.026, 0.01, 0.005, GOLD, 0, 0.15, 0.318);
      k.box(0.76, 0.05, 0.58, SAND, 0, 0.325, 0);
      sand(k, 0.756, 0.576, 0.36);
      // 石頭拱門
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * PI;
        k.ball(0.062, ROCK[i % 3], 0.1 + cos(a) * 0.13, 0.37 + sin(a) * 0.15, -0.14, { s: [1, 0.9, 0.85], r: [i, i * 2, 0], ...seg(11, 8) });
      }
      coral(k, 0xf58a9a, -0.2, 0.355, 0.02, 1.1);
      coral(k, 0xffb45a, -0.1, 0.355, 0.12, 0.75);
      rock(k, 0.26, 0.355, 0.14, 0.055, 0);
      rock(k, 0.18, 0.355, 0.2, 0.034, 1);
      star(k, 0xf58a5a, 0.02, 0.375, 0.2, 1.25);
      rbox(k, 0.81, 0.044, 0.63, 0.016, 0x3e2c1e, 0, 1.278, 0);
    },
    p(k) {
      kelp(k, -0.3, 0.355, -0.18, 0.62, 7, 0.046);
      kelp(k, 0.31, 0.355, -0.19, 0.5, 6, 0.044, 1);
      kelp(k, -0.17, 0.355, -0.21, 0.36, 5, 0.04, 2);
      bushy(k, 0.33, 0.355, 0.02, 0.2, 0x7cbc5a, 0.026);
    },
    w: [0.76, 0.9, 0.58, 0, 0.805, 0],
    lit: [0.6, 0.4, 0, 1.253, 0],
    base: 0.355,
    c: 0x4a9ad8,
  },
  tank_wall: {
    x: 0.4,
    z: -0.18,
    b(k) {
      rbox(k, 1.52, 0.3, 0.43, 0.02, 0x352c28, 0, 0.15, 0);
      for (const x of [-0.495, 0, 0.495]) {
        lidDoor(k, 0.47, 0.21, x, 0.15, 0.214, 0x4c403a, 0x352c28);
        rbox(k, 0.1, 0.02, 0.01, 0.004, GOLD, x, 0.2, 0.228);
      }
      k.box(1.46, 0.05, 0.4, SAND, 0, 0.325, 0);
      sand(k, 1.456, 0.396, 0.36);
      // 珊瑚礁
      for (const [x, z, r, i] of [[-0.16, -0.06, 0.11, 0], [-0.03, -0.09, 0.15, 1], [0.13, -0.07, 0.1, 2], [0.03, 0.04, 0.07, 0], [0.42, 0.08, 0.06, 1], [-0.45, 0.09, 0.05, 2], [0.5, 0.05, 0.035, 0]]) rock(k, x, 0.35, z, r, i);
      coral(k, 0xf58a9a, -0.16, 0.44, -0.05, 1.3);
      coral(k, 0xffb45a, 0.13, 0.42, -0.05, 1.15);
      coral(k, 0xc89ae8, -0.02, 0.5, -0.07, 1.05);
      coral(k, 0xff9a7a, 0.33, 0.355, -0.03, 1);
      star(k, 0xf6a45a, -0.3, 0.378, 0.12, 1.3);
      star(k, 0xf08aa0, 0.27, 0.378, 0.14, 1);
      rbox(k, 1.54, 0.062, 0.44, 0.018, 0x352c28, 0, 1.588, 0);
    },
    p(k) {
      kelp(k, -0.64, 0.355, -0.08, 0.85, 8, 0.05);
      kelp(k, -0.51, 0.355, -0.11, 0.55, 6, 0.046, 1);
      kelp(k, 0.63, 0.355, -0.08, 0.95, 8, 0.05, 2);
      kelp(k, 0.5, 0.355, -0.11, 0.6, 6, 0.046, 3);
      kelp(k, -0.34, 0.355, -0.11, 0.36, 5, 0.04, 1);
      bushy(k, 0.6, 0.355, 0.08, 0.17, 0x7cbc5a, 0.026);
      bushy(k, -0.6, 0.355, 0.09, 0.14, 0xe08a9a, 0.024);
    },
    w: [1.46, 1.2, 0.4, 0, 0.955, 0],
    lit: [1.2, 0.26, 0, 1.553, 0],
    base: 0.355,
    c: 0x3f8fd0,
  },
  tank_plant: {
    b(k) {
      rbox(k, 0.78, 0.35, 0.43, 0.02, 0x35432f, 0, 0.18, 0);
      for (const s of [-1, 1]) {
        lidDoor(k, 0.35, 0.28, s * 0.185, 0.18, 0.214, 0x4a5c42, 0x35432f);
        k.ball(0.014, GOLD, s * 0.036, 0.2, 0.236, seg(12, 8));
      }
      k.box(0.76, 0.045, 0.42, 0x6a5638, 0, 0.383, 0);
      sand(k, 0.756, 0.416, 0.412, 0, 0, 0x7a6442);
      log(k, [[-0.2, 0.42, 0.06], [-0.09, 0.47, 0.03], [0.04, 0.56, -0.02], [0.13, 0.62, -0.05]], 0.02);
      log(k, [[-0.05, 0.49, 0.02], [0.0, 0.55, 0.06], [0.01, 0.62, 0.08]], 0.011);
      rock(k, 0.05, 0.4, 0.07, 0.06, 1);
      rock(k, -0.15, 0.4, 0.13, 0.036, 0);
      rock(k, 0.2, 0.4, 0.1, 0.042, 2);
      for (const [x, z, r] of [[-0.28, 0.1, 0.03], [0.29, 0.08, 0.034], [0.12, 0.13, 0.02]]) k.ball(r, 0x5a9a48, x, 0.41 + r * 0.7, z, seg(12, 9)); // 毬藻
      rbox(k, 0.81, 0.044, 0.45, 0.016, 0x35432f, 0, 0.848, 0);
    },
    p(k) {
      kelp(k, -0.31, 0.405, -0.11, 0.35, 7, 0.036);
      kelp(k, 0.31, 0.405, -0.11, 0.37, 7, 0.036, 2);
      kelp(k, 0.0, 0.405, -0.15, 0.25, 6, 0.032, 1);
      for (const [x, z, h, c] of [[-0.2, -0.12, 0.3, 0x7cbc5a], [-0.13, -0.14, 0.23, 0x5aa84a], [0.13, -0.13, 0.2, 0xe08a8a], [0.2, -0.11, 0.28, 0x7cbc5a], [-0.33, 0.03, 0.13, 0x9cd06a], [0.33, 0.0, 0.14, 0xe08a8a]]) bushy(k, x, 0.405, z, h, c, 0.022);
      // 前面矮矮的草皮
      for (let i = 0; i < 16; i++) blade(k, G[i % 4], -0.34 + i * 0.045, 0.405, 0.165 + (i % 3) * 0.009, 0.045 + (i % 4) * 0.008, 0.013, i * 1.7, 0.25);
    },
    w: [0.76, 0.42, 0.42, 0, 0.617, 0],
    lit: [0.6, 0.3, 0, 0.823, 0],
    base: 0.405,
    c: 0x6fc8b8,
  },
  tank_wood: {
    b(k) {
      const wd = 0x8a5a32;
      for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) lathe(k, [[0, 0], [0.018, 0], [0.026, 0.02], [0.02, 0.06], [0.026, 0.2], [0.034, 0.3], [0.026, 0.33], [0.034, 0.36], [0.034, 0.41], [0, 0.41]], wd, x, 0, z, 10);
      rbox(k, 0.67, 0.045, 0.47, 0.016, wd, 0, 0.42, 0);
      for (const z of [-0.2, 0.2]) rbox(k, 0.56, 0.05, 0.02, 0.006, wd, 0, 0.375, z);
      for (const x of [-0.3, 0.3]) rbox(k, 0.02, 0.05, 0.36, 0.006, wd, x, 0.375, 0);
      k.box(0.6, 0.035, 0.4, SAND, 0, 0.458, 0);
      sand(k, 0.596, 0.396, 0.48);
      for (const x of [-0.31, 0.31]) for (const z of [-0.21, 0.21]) rbox(k, 0.042, 0.45, 0.042, 0.012, wd, x, 0.67, z);
      rbox(k, 0.68, 0.045, 0.48, 0.016, wd, 0, 0.9, 0);
      for (const x of [-0.31, 0.31]) for (const z of [-0.21, 0.21]) k.ball(0.011, GOLD, x, 0.9, z + Math.sign(z) * 0.03, { s: [1, 1, 0.5], ...seg(9, 6) });
      // 躺著的小陶甕、沉木
      const at = { p: [0.13, 0.515, 0.05], r: [0, -0.5, 1.35] };
      k.add(new THREE.LatheGeometry([[0, -0.07], [0.03, -0.07], [0.052, -0.02], [0.046, 0.03], [0.026, 0.05], [0.034, 0.07], [0.026, 0.066], [0.018, 0.05], [0, 0.045]].map(([r, y]) => new THREE.Vector2(r, y)), 16), 0xd07a52, 0, 0, 0, { at });
      log(k, [[-0.18, 0.485, 0.08], [-0.1, 0.5, 0.02], [-0.02, 0.555, -0.06]], 0.016);
      rock(k, -0.2, 0.472, -0.02, 0.036, 0);
      rock(k, 0.23, 0.472, 0.12, 0.028, 1);
    },
    p(k) {
      kelp(k, -0.21, 0.475, -0.12, 0.3, 6);
      kelp(k, 0.22, 0.475, -0.12, 0.2, 5, 0.032, 2);
      bushy(k, 0.05, 0.475, -0.14, 0.17, 0x7cbc5a);
    },
    w: [0.6, 0.4, 0.4, 0, 0.678, 0],
    base: 0.475,
    c: 0x6ab8e8,
  },
  // ---- 放桌上的小魚缸 ----
  tank_s: {
    b(k) {
      rbox(k, 0.35, 0.03, 0.23, 0.01, 0x5a3c26, 0, 0.015, 0);
      k.box(0.32, 0.022, 0.2, SAND, 0, 0.041, 0);
      sand(k, 0.317, 0.197, 0.056);
      castle2(k, -0.095, 0.052, -0.045);
      rock(k, 0.09, 0.052, 0.045, 0.019, 0);
      rock(k, 0.12, 0.052, 0.02, 0.013, 2);
      star(k, 0xf6a45a, -0.02, 0.066, 0.065, 0.5);
      for (const z of [-1, 1]) rbox(k, 0.332, 0.011, 0.011, 0.004, 0x5a3c26, 0, 0.27, z * 0.1);
      for (const x of [-1, 1]) rbox(k, 0.011, 0.011, 0.2, 0.004, 0x5a3c26, x * 0.16, 0.27, 0);
    },
    p(k) {
      kelp(k, 0.105, 0.055, -0.055, 0.15, 5, 0.017);
      kelp(k, -0.02, 0.055, -0.07, 0.09, 4, 0.015, 2);
    },
    w: [0.32, 0.218, 0.2, 0, 0.16, 0],
    base: 0.055,
    c: 0x8ac8f0,
  },
  tank_cube: {
    b(k) {
      rbox(k, 0.31, 0.03, 0.31, 0.01, 0x3e2c1e, 0, 0.015, 0);
      k.box(0.28, 0.022, 0.28, 0x7a6442, 0, 0.041, 0);
      sand(k, 0.277, 0.277, 0.056, 0, 0, 0x7a6442);
      log(k, [[-0.075, 0.062, 0.05], [-0.01, 0.085, 0.01], [0.055, 0.135, -0.045]], 0.0105);
      rock(k, 0.07, 0.052, 0.06, 0.024, 1);
      rock(k, -0.075, 0.052, -0.02, 0.019, 0);
      for (const [x, z, r2] of [[0.1, 0.02, 0.0145], [-0.1, 0.085, 0.0165], [0.02, 0.095, 0.011]]) k.ball(r2, 0x5a9a48, x, 0.056 + r2 * 0.7, z, seg(12, 9)); // 毬藻
    },
    p(k) {
      kelp(k, -0.09, 0.055, -0.085, 0.18, 6, 0.018);
      bushy(k, 0.085, 0.055, -0.09, 0.14, 0x7cbc5a, 0.012);
      bushy(k, 0.02, 0.055, -0.1, 0.1, 0xe08a8a, 0.011);
    },
    w: [0.28, 0.25, 0.28, 0, 0.176, 0],
    base: 0.055,
    c: 0x7ec4ee,
  },
  tank_jar: {
    b(k) {
      lathe(k, [[0, 0], [0.11, 0], [0.116, 0.005], [0.114, 0.015], [0.104, 0.02], [0, 0.02]], 0x8a6a48, 0, 0, 0, 30);
      lathe(k, [[0, 0.02], [0.099, 0.02], [0.1, 0.034], [0.07, 0.04], [0, 0.043]], SAND, 0, 0, 0, 26);
      for (const [x, z, r2, c] of [[0.045, 0.045, 0.0105, 0xf6b0b8], [0.015, 0.06, 0.0085, 0x9ad0e8], [-0.025, 0.055, 0.0095, 0xffe08a], [0.065, 0.012, 0.0085, 0xc8b0ec]]) k.ball(r2, c, x, 0.044, z, { s: [1.2, 0.75, 1], ...seg(9, 6) });
      k.ball(0.0165, 0x5a9a48, -0.05, 0.05, 0.015, seg(12, 9));
      lathe(k, [[0, 0.214], [0.072, 0.214], [0.074, 0.222], [0.084, 0.226], [0.086, 0.25], [0.08, 0.258], [0, 0.26]], 0xc89a62, 0, 0, 0, 26); // 軟木塞
      // 瓶頸綁一條繩子＋小吊牌
      k.add(new THREE.TorusGeometry(0.0775, 0.0032, 5, 30), 0xe8d8b4, 0, 0.21, 0, { r: [PI / 2, 0, 0] });
      rbox(k, 0.028, 0.02, 0.003, 0.0012, 0xfff6e2, 0.028, 0.184, 0.0965, { r: [-0.3, 0.28, 0.12] });
    },
    p(k) {
      kelp(k, 0.045, 0.04, -0.035, 0.12, 4, 0.0125);
      bushy(k, -0.04, 0.04, -0.045, 0.085, 0x7cbc5a, 0.0095);
    },
    jar: 1,
    base: 0.04,
    c: 0x9ad4f2,
  },
  tank_tube: {
    b(k) {
      lathe(k, [[0, 0], [0.32, 0], [0.33, 0.02], [0.325, 0.045], [0.305, 0.06], [0.3, 0.2], [0.31, 0.225], [0.32, 0.24], [0.315, 0.275], [0.28, 0.285], [0, 0.285]], 0x3e2c1e, 0, 0, 0, 36);
      k.add(new THREE.TorusGeometry(0.306, 0.007, 5, 40), GOLD, 0, 0.065, 0, { r: [PI / 2, 0, 0] });
      k.add(new THREE.TorusGeometry(0.306, 0.007, 5, 40), GOLD, 0, 0.215, 0, { r: [PI / 2, 0, 0] });
      cloth(k, SAND, 30, 5, (u, v) => {
        const a = u * TAU;
        const r = (1 - v) * 0.266;
        return [cos(-a) * r, v === 0 ? 0.28 : 0.318 + 0.012 * sin(a * 2 + 1) * (1 - v) - v * 0.004, sin(-a) * r];
      });
      coral(k, 0xf58a9a, -0.08, 0.31, 0.08, 1);
      coral(k, 0xc89ae8, 0.03, 0.31, -0.02, 0.8);
      rock(k, 0.07, 0.31, 0.13, 0.04, 0);
      rock(k, -0.15, 0.31, 0.0, 0.036, 1);
      star(k, 0xf6a45a, -0.01, 0.33, 0.18, 0.95);
      lathe(k, [[0.0, 0], [0.285, 0], [0.305, 0.012], [0.305, 0.04], [0.28, 0.062], [0.1, 0.072], [0, 0.074]], 0x3e2c1e, 0, 1.398, 0, 36);
      k.ball(0.022, GOLD, 0, 1.482, 0, seg(12, 9));
    },
    p(k) {
      kelp(k, -0.12, 0.31, -0.1, 0.78, 7, 0.042);
      kelp(k, 0.1, 0.31, -0.13, 0.5, 6, 0.038, 1);
      bushy(k, 0.16, 0.31, 0.0, 0.2, 0x7cbc5a);
    },
    r: 0.27,
    w: [0, 1.09, 0, 0, 0.855, 0],
    base: 0.31,
    c: 0x5aaee6,
  },
  tank_round: {
    b(k) {
      lathe(k, [[0, 0], [0.28, 0], [0.3, 0.02], [0.295, 0.05], [0.24, 0.075], [0.2, 0.13], [0.2, 0.2], [0.235, 0.26], [0.25, 0.3], [0.235, 0.325], [0.19, 0.335], [0, 0.335]], 0x7a5236, 0, 0, 0, 32);
      k.add(new THREE.TorusGeometry(0.203, 0.009, 5, 34), GOLD, 0, 0.165, 0, { r: [PI / 2, 0, 0] });
      cloth(k, SAND, 26, 5, (u, v) => {
        const a = u * TAU;
        const r = (1 - v) * 0.193;
        return [cos(-a) * r, v === 0 ? 0.385 : 0.392 + 0.01 * sin(a * 2) * (1 - v), sin(-a) * r];
      });
      lathe(k, [[0, 0.33], [0.1, 0.335], [0.15, 0.36], [0.192, 0.387]], SAND, 0, 0, 0, 26);
      // 彩色小石頭、毬藻、小貝殼
      for (const [x, z, r, c] of [[0.09, 0.08, 0.022, 0xf6b0b8], [0.05, 0.11, 0.018, 0x9ad0e8], [0.12, 0.03, 0.016, 0xffe08a], [-0.1, 0.09, 0.018, 0xc8b0ec], [-0.06, 0.12, 0.014, 0xf6b0b8], [0.0, 0.13, 0.015, 0xb8e0b0]]) k.ball(r, c, x, 0.398, z, { s: [1.2, 0.75, 1], ...seg(10, 7) });
      k.ball(0.036, 0x5a9a48, -0.06, 0.42, 0.04, seg(14, 10));
      rock(k, 0.02, 0.385, -0.05, 0.034, 2);
    },
    p(k) {
      kelp(k, 0.09, 0.39, -0.07, 0.24, 6, 0.026);
      bushy(k, -0.1, 0.39, -0.07, 0.15, 0x7cbc5a, 0.017);
    },
    ball: 1,
    base: 0.39,
    c: 0x7ac0ea,
  },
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
/** 顯示卡上的時鐘：畫到才更新 */
const clock = { value: 0 };
const now = () => (clock.value = (performance.now() / 1000) % 3600);
const moving = (m, name, code) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock;
    s.vertexShader = `uniform float uT;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`)}`;
  };
  m.customProgramCacheKey = () => name;
  return markShared(m);
};
/** 🌿 每個點的「透明度」格子拿來記離缸底多高（不透明材質用不到）：越上面飄越多 */
const plants = (id, t) => {
  const key = `${id}:p`;
  if (!GEO[key]) {
    LIM = t.r ? [t.r * 0.8, t.r * 0.8] : t.ball ? [0.2, 0.2] : t.jar ? [0.08, 0.08] : [t.w[0] / 2, t.w[2] / 2];
    const g = once(key, t.p);
    const [p, c] = [g.attributes.position, g.attributes.color];
    for (let i = 0; i < p.count; i++) c.setW(i, Math.max(0, Math.min(1, p.getY(i) - t.base)));
  }
  return GEO[key];
};
/** 💧 水：上面亮、下面深一點，最上面有一層水面 */
const water = (id, t) => once(`${id}:w`, (k) => {
  if (t.ball) {
    k.add(new THREE.SphereGeometry(0.3, 26, 16, 0, TAU, 0.3, PI - 0.3), W, 0, 0.62, 0);
    k.cyl(0.236, 0.236, 0.002, W, 0, 0.8, 0, { seg: 28 });
    return;
  }
  if (t.jar) {
    lathe(k, [[0.1, 0.02], [0.105, 0.06], [0.1055, 0.16], [0.095, 0.19], [0.0765, 0.208], [0.077, 0.226]], W, 0, 0, 0, 32);
    k.cyl(0.103, 0.103, 0.0015, W, 0, 0.168, 0, { seg: 28 });
    return;
  }
  const [w, h, d, x, y, z] = t.w;
  if (t.r) {
    k.add(new THREE.CylinderGeometry(t.r, t.r, h, 36, 1, true), W, x, y, z);
    k.cyl(t.r - 0.004, t.r - 0.004, 0.002, W, x, y + h / 2 - 0.05, z, { seg: 30 });
  } else {
    k.add(new THREE.BoxGeometry(w, h, d), W, x, y, z);
    k.box(w - 0.008, 0.002, d - 0.008, W, x, y + h / 2 - 0.035, z);
  }
});
export function buildTank(id, g) {
  const t = T[id];
  if (!t) return false;
  const put = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(t.x ?? 0, 0, t.z ?? 0);
    g.add(o);
    return o;
  };
  MAT.base ??= markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  MAT.lit ??= markShared(new THREE.MeshBasicMaterial({ color: 0xdff4ff }));
  MAT.plant ??= moving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, emissive: 0x16301a }), 'tankPlant', `
    float sw = color.a * color.a * 0.6 + color.a * 0.4;
    transformed.x += sin(uT * 1.2 + position.x * 7.0 + position.y * 5.0) * 0.075 * sw;
    transformed.z += cos(uT * 0.9 + position.x * 5.0 + position.y * 4.0) * 0.03 * sw;`);
  put(once(`${id}:b`, t.b), MAT.base);
  put(plants(id, t), MAT.plant).onBeforeRender = now;
  const wk = `w${t.c}`;
  MAT[wk] ??= markShared(new THREE.MeshStandardMaterial({ color: t.c, emissive: t.c, emissiveIntensity: 0.3, transparent: true, opacity: 0.24, roughness: 0.15, depthWrite: false }));
  put(water(id, t), MAT[wk]);
  if (t.lit) put(once(`${id}:l`, (k) => rbox(k, t.lit[0], 0.016, t.lit[1], 0.007, W, t.lit[2], t.lit[3], t.lit[4])), MAT.lit);
  if (id === 'tank_tube') {
    put(once('tube:ring', (k) => k.add(new THREE.TorusGeometry(0.235, 0.014, 6, 36), W, 0, 1.385, 0, { r: [PI / 2, 0, 0] })), MAT.lit);
    // 🫧 氣泡一直往上冒（作者 12/28：不要太密 → 7 顆、大小不一）
    MAT.bub ??= moving(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xf0fbff, emissive: 0x9ad8f8, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, roughness: 0.1, depthWrite: false }), 'tankBub', `
    float f = fract(uT * 0.11 + color.a);
    transformed.y += f * 0.96;
    transformed.x += sin(uT * 2.0 + color.a * 20.0) * 0.012;`);
    if (!GEO['tube:bub']) {
      const gs = Array.from({ length: 7 }, (_, i) => {
        const e = new THREE.SphereGeometry(0.011 + (i % 3) * 0.005, 8, 6).translate(0.13 + (i % 2) * 0.03, 0.37, 0.07 + ((i * 3) % 4) * 0.015);
        const c = new Uint8Array(e.attributes.position.count * 4).fill(255);
        for (let j = 3; j < c.length; j += 4) c[j] = Math.round((i / 7) * 255); // 每顆從不同高度開始冒
        e.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
        return e;
      });
      GEO['tube:bub'] = markShared(mergeGeometries(gs, false));
    }
    put(GEO['tube:bub'], MAT.bub).onBeforeRender = now;
  }
  if (t.ball) put(once('round:rim', (k) => k.add(new THREE.TorusGeometry(0.092, 0.013, 8, 30), W, 0, 0.905, 0, { r: [PI / 2, 0, 0] })), (MAT.rim ??= markShared(new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false }))));
  return true;
}
