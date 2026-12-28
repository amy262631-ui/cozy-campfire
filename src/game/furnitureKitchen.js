import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe, rbox as rbox0, tube as tube0, cloth } from './furniturePass2.js';
import { puff } from './furnitureSoft.js';

/**
 * 🍳 一般大件家具優化第 2 批「廚房」（作者 12/28 09:08「可」）
 *   k_dtable_l 大餐桌、k_dtable_s 小餐桌、k_hearth 磚造灶台、k_counter 流理台、k_gasstove 瓦斯爐、k_oven 小烤箱、fridge 小冰箱
 *   大小、桌面高度、椅子位置、可以換的顏色都跟以前一樣；⚡ 同一個顏色合成一塊、形狀和材質大家共用
 */
const { PI, sin, cos, abs, sign } = Math;
const TAU = PI * 2;
const W = 0xffffff;
const DIM = 0xd8d8d8; // 會換色的部分：凹線、把手＝同色深一點
const GOLD = 0xe8b84a;
const SILVER = 0xc8ced4;
const IRON = 0x3a3a40;
// ⚡ 作者 12/28 09:12「都要不卡頓」：圓角、圓球、管子用看不出差別的最少面數
const rbox = (k, w, h, d, r, c, x, y, z, o = {}) => rbox0(k, w, h, d, r, c, x, y, z, { ...o, q: r >= 0.045 ? 3 : r >= 0.018 ? 2 : 1 });
const tube = (k, p, r, c, n = 16, m = 6, closed = false) => tube0(k, p, r, c, Math.max(p.length > 2 ? 5 : 1, Math.round(n * 0.65)), Math.min(m, r < 0.006 ? 3 : r < 0.012 ? 5 : 6), closed);
const seg = (a, b) => ({ seg: Math.max(6, Math.round(a * 0.75)), seg2: Math.max(4, Math.round(b * 0.75)) });
/** 圓角方形（w×h）；hole＝當成洞 */
const roundRect = (w, h, r, x = 0, y = 0, S = THREE.Shape) => {
  const s = new S();
  const [a, b] = [w / 2, h / 2];
  s.moveTo(x - a + r, y - b);
  s.lineTo(x + a - r, y - b).quadraticCurveTo(x + a, y - b, x + a, y - b + r);
  s.lineTo(x + a, y + b - r).quadraticCurveTo(x + a, y + b, x + a - r, y + b);
  s.lineTo(x - a + r, y + b).quadraticCurveTo(x - a, y + b, x - a, y + b - r);
  s.lineTo(x - a, y - b + r).quadraticCurveTo(x - a, y - b, x - a + r, y - b);
  return s;
};
const plate = (k, c, shape, depth, x, y, z, o = {}) => k.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 6, ...o.ex }), c, x, y, z, o);
/** 有框的門板：外框凸、中間凹 */
const door = (k, w, h, x, y, z, c = W, c2 = DIM) => {
  rbox(k, w - 0.03, h - 0.03, 0.008, 0.003, c2, x, y, z, { q: 1 });
  const s = roundRect(w - 0.008, h - 0.008, 0.02);
  s.holes.push(roundRect(w - 0.085, h - 0.085, 0.015, 0, 0, THREE.Path));
  plate(k, c, s, 0.01, x, y, z + 0.001);
};

// ---------- 🪑 餐桌的小椅子（side＝1 在 +z、-1 在 -z；坐的那面 0.24，椅背在身體後面） ----------
const chairWood = (k, x, z, side) => {
  const at = { p: [x, 0, z], r: [0, side > 0 ? 0 : PI, 0] };
  rbox(k, 0.31, 0.04, 0.52, 0.018, W, 0, 0.22, 0.09, { at, q: 3 });
  for (const [dx, dz] of [[-0.12, -0.13], [0.12, -0.13], [-0.12, 0.3], [0.12, 0.3]]) k.cyl(0.019, 0.013, 0.2, W, dx, 0.1, dz, { at, seg: 10 });
  for (const s of [-1, 1]) k.cyl(0.015, 0.017, 0.27, W, s * 0.125, 0.37, 0.335, { at, seg: 10 });
  const rail = (y, h, r) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((q) => new THREE.Vector3(q * 0.135, y + h * (1 - q * q), 0.335 + 0.012 * (1 - q * q)))), 8, r, 6), W, 0, 0, 0, { at });
  rail(0.5, 0.022, 0.024);
  for (const q of [-1, 1]) k.ball(0.024, W, q * 0.135, 0.5, 0.335, { at, ...seg(10, 7) });
  for (const q of [-0.06, 0, 0.06]) k.cyl(0.009, 0.009, 0.28, DIM, q, 0.37, 0.34, { at, seg: 8 });
};
const chairPad = (k, x, z, side) => puff(k, W, 0.27, 0.042, 0.3, x, 0.247, z + side * 0.05, { e: 0.5, ey: 0.7, a: 16, b: 6 });
/** 橫過桌面、前後垂下來的桌巾 */
const runner = (k, c, { x0, x1, hw, top, drop }, lift = 0, nu = 24) => {
  const r = 0.018;
  const flat = hw - r;
  const arc = (PI / 2) * r;
  const L = flat + arc + drop - r;
  cloth(k, c, nu, 18, (u, v) => {
    const x = x0 + (x1 - x0) * u;
    const s = (1 - v * 2) * L;
    const q = abs(s) - flat;
    const [z, d] = q <= 0 ? [abs(s), 0] : q < arc ? [flat + sin(q / r) * r, r - cos(q / r) * r] : [hw, r + q - arc];
    const w = (d / drop) * 0.007 * (1 + sin(x * 30));
    return [x, top - d + (d < r ? lift : 0), sign(s) * (z + w + (d > 0 ? lift : 0))];
  });
};
const RUN = { x0: -0.1, x1: 0.9, hw: 0.2, top: 0.436, drop: 0.1 };
const SEATS_L = [[0, 0.5, 1], [0, -0.5, -1], [0.8, 0.5, 1], [0.8, -0.5, -1]];
const SEATS_S = [[0, 0.5, 1], [0, -0.5, -1]];

const tableL = {
  wood(k) {
    rbox(k, 1.36, 0.05, 0.38, 0.022, W, 0.4, 0.4, 0, { q: 4 });
    rbox(k, 1.24, 0.05, 0.27, 0.01, DIM, 0.4, 0.355, 0, { q: 1 });
    for (const x of [-0.21, 1.01]) for (const z of [-0.13, 0.13]) lathe(k, [[0, 0], [0.016, 0], [0.024, 0.02], [0.018, 0.05], [0.022, 0.2], [0.034, 0.27], [0.026, 0.3], [0.032, 0.32], [0.032, 0.38], [0, 0.38]], W, x, 0, z, 12);
  },
  chairs: (k) => SEATS_L.forEach((s) => chairWood(k, ...s)),
  pads: (k) => SEATS_L.forEach((s) => chairPad(k, ...s)),
  red: (k) => runner(k, W, RUN),
  base(k) {
    for (let i = 0; i < 5; i++) runner(k, W, { ...RUN, x0: -0.02 + i * 0.2, x1: 0.02 + i * 0.2 }, 0.002, 2); // 白條紋
    for (const z of [-0.09, 0.09]) rbox(k, 0.98, 0.002, 0.016, 0.001, 0xfff4f0, 0.4, 0.4378, z, { q: 1 });
  },
};
const tableS = {
  chairs: (k) => SEATS_S.forEach((s) => chairWood(k, ...s)),
  pads: (k) => SEATS_S.forEach((s) => chairPad(k, ...s)),
  cream(k) {
    // 圓桌巾：桌面平平的，邊邊一圈波浪垂下來
    const P = [[0, 0.422], [0.1, 0.422], [0.185, 0.422], [0.199, 0.418], [0.205, 0.405], [0.21, 0.375], [0.217, 0.34], [0.223, 0.315]];
    cloth(k, W, 60, P.length - 1, (u, v) => {
      const [r, y] = P[Math.round(v * (P.length - 1))];
      const f = Math.max(0, (0.405 - y) / 0.09);
      const a = u * TAU;
      const R = r + f * 0.012 * cos(a * 10);
      return [cos(a) * R, y - f * 0.006 * cos(a * 10), sin(a) * R];
    });
  },
  base(k) {
    k.cyl(0.19, 0.19, 0.03, 0xb98a5e, 0, 0.398, 0, { seg: 28 });
    lathe(k, [[0, 0.03], [0.05, 0.03], [0.045, 0.06], [0.024, 0.1], [0.034, 0.17], [0.024, 0.25], [0.03, 0.34], [0.07, 0.385], [0, 0.385]], 0x8a5a36, 0, 0, 0, 16);
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      tube(k, [[cos(a) * 0.02, 0.08, sin(a) * 0.02], [cos(a) * 0.08, 0.055, sin(a) * 0.08], [cos(a) * 0.135, 0.016, sin(a) * 0.135]], 0.016, 0x8a5a36, 10, 8);
      k.ball(0.02, 0x8a5a36, cos(a) * 0.137, 0.017, sin(a) * 0.137, { s: [1, 0.8, 1], ...seg(10, 6) });
    }
    // 桌巾下緣一圈粉紅滾邊
    tube(k, Array.from({ length: 60 }, (_, i) => ((a) => [cos(a) * (0.223 + 0.012 * cos(a * 10)), 0.316 - 0.006 * cos(a * 10), sin(a) * (0.223 + 0.012 * cos(a * 10))])((i / 60) * TAU)), 0.004, 0xf2b0b8, 100, 4, true);
  },
};

// ---------- 🧱 磚造灶台（灶口在前面偏左） ----------
const BR = [0xb5553f, 0xc0634a, 0xa94c38, 0xbb5b45];
const MORTAR = 0xe8d6c0;
const HX = -0.14;
/** 一塊磚（只有前面有斜邊；面數是圓角方塊的四分之一） */
const brickGeo = (w, h, d) => {
  const e = 0.008;
  const s = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector2(a * (w / 2 - e), b * (h / 2 - e))));
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 1 }).translate(0, 0, e - d / 2);
};
const hearth = {
  base(k) {
    // 前面那片水泥挖一個拱門洞，裡面真的凹進去
    const s = roundRect(0.7, 0.49, 0.01, 0, 0.255);
    const h = new THREE.Path();
    h.moveTo(HX - 0.11, 0.03);
    h.lineTo(HX + 0.11, 0.03);
    h.lineTo(HX + 0.11, 0.14);
    h.absarc(HX, 0.14, 0.11, 0, PI, false);
    h.lineTo(HX - 0.11, 0.03);
    s.holes.push(h);
    for (const [c, d, z] of [[MORTAR, 0.03, 0.215], [0x3a241a, 0.13, 0.085]]) k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 }), c, 0, 0, z);
    k.box(0.704, 0.49, 0.33, MORTAR, 0, 0.255, -0.0815);
    for (const q of [-1, 1]) k.box(0.004, 0.49, 0.16, MORTAR, q * 0.351, 0.255, 0.164);
    k.box(0.24, 0.02, 0.15, 0x2a1a14, HX, 0.028, 0.165);
    k.box(0.24, 0.24, 0.004, 0x1e120e, HX, 0.14, 0.087);
    const RH = 0.1225;
    const brick = (x0, x1, y, z, side, i) => {
      if (x1 - x0 < 0.03) return;
      const g = 0.006;
      const [c, m] = [BR[(i * 7) % 4], (x0 + x1) / 2];
      if (side) k.add(brickGeo(x1 - x0 - 2 * g, RH - 2 * g, 0.03), c, side * 0.349, y, m, { r: [0, PI / 2, 0] });
      else if (z < 0) k.box(x1 - x0 - 2 * g, RH - 2 * g, 0.03, c, m, y, z); // 背面看不太到：方塊就好
      else k.add(brickGeo(x1 - x0 - 2 * g, RH - 2 * g, 0.03), c, m, y, z);
    };
    let n = 0;
    for (let r = 0; r < 4; r++) {
      const y = 0.01 + RH * (r + 0.5);
      for (const z of [0.246, -0.246]) {
        for (let i = -1; i < 5; i++) {
          let a = Math.max(-0.364, -0.36 + i * 0.18 + (r % 2 ? 0.09 : 0));
          let b = Math.min(0.364, -0.36 + (i + 1) * 0.18 + (r % 2 ? 0.09 : 0));
          n++;
          const [l, q] = [HX - 0.145, HX + 0.145];
          if (z > 0 && r < 2 && b > l && a < q) {
            brick(a, Math.min(b, l), y, z, 0, n);
            a = Math.max(a, q);
          }
          brick(a, b, y, z, 0, n);
        }
      }
      for (const sd of [-1, 1]) for (let i = -1; i < 3; i++) brick(Math.max(-0.23, -0.23 + i * 0.17 + (r % 2 ? 0.085 : 0)), Math.min(0.23, -0.23 + (i + 1) * 0.17 + (r % 2 ? 0.085 : 0)), y, 0, sd, ++n);
    }
    // 灶口一圈拱磚
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) / 7) * PI;
      rbox(k, 0.052, 0.054, 0.05, 0.01, i % 2 ? 0xd07a5c : 0xc66f52, HX + cos(a) * 0.134, 0.14 + sin(a) * 0.134, 0.25, { r: [0, 0, a - PI / 2], q: 1 });
    }
    for (const s1 of [-1, 1]) for (const y of [0.04, 0.104]) rbox(k, 0.052, 0.058, 0.05, 0.01, y > 0.1 ? 0xd07a5c : 0xc66f52, HX + s1 * 0.134, y, 0.25, { q: 1 });
    // 柴
    for (const [x, y, r] of [[-0.045, 0.045, 0.1], [0.045, 0.045, -0.12], [0, 0.082, 0.05]]) {
      k.cyl(0.021, 0.021, 0.15, 0x7a4e30, HX + x, y, 0.185, { r: [PI / 2, 0, r], seg: 10 });
      k.cyl(0.016, 0.016, 0.004, 0xdcb488, HX + x + sin(r) * 0.0, y, 0.2615, { r: [PI / 2, 0, 0], seg: 10 });
    }
    rbox(k, 0.76, 0.05, 0.56, 0.018, 0xf0e2cf, 0, 0.525, 0, { q: 3 });
    // 大鐵鍋（埋在灶台裡）＋木鍋蓋
    k.add(new THREE.TorusGeometry(0.165, 0.013, 8, 36), IRON, 0.12, 0.555, 0.02, { r: [PI / 2, 0, 0] });
    lathe(k, [[0.155, 0], [0.152, 0.014], [0.1, 0.028], [0, 0.034]], 0xb98a5e, 0.12, 0.555, 0.02, 32);
    rbox(k, 0.17, 0.02, 0.03, 0.008, 0x946a44, 0.12, 0.598, 0.02);
    // 煙囪
    k.box(0.106, 0.48, 0.106, MORTAR, -0.26, 0.78, -0.18);
    for (let r = 0; r < 5; r++) for (const s1 of [-1, 1]) {
      const w = r % 2 ? [0.052, 0.12] : [0.12, 0.052];
      k.add(brickGeo(w[0], 0.084, w[1]), BR[(r * 3 + (s1 > 0 ? 1 : 0)) % 4], -0.26 + (r % 2 ? s1 * 0.034 : 0), 0.598 + r * 0.094, -0.18 + (r % 2 ? 0 : s1 * 0.034));
    }
    rbox(k, 0.155, 0.03, 0.155, 0.01, 0xf0e2cf, -0.26, 1.035, -0.18);
    k.cyl(0.036, 0.036, 0.004, 0x2a1a14, -0.26, 1.051, -0.18, { seg: 14 });
  },
};
const flame = (k) => {
  const P = [[0, 0], [0.026, 0.008], [0.034, 0.03], [0.024, 0.06], [0.009, 0.088], [0, 0.1]];
  const one = (c, x, z, s) => lathe(k, P.map(([a, b]) => [a * s, b * s]), c, x, 0, z, 10);
  one(0xff7a30, -0.032, 0, 1);
  one(0xff8a3c, 0.034, 0, 0.92);
  one(0xff9a40, 0, 0.006, 1.25);
  one(0xffd76a, 0, 0.03, 0.68);
};

// ---------- 🚰 流理台 ----------
const counter = {
  cream(k) {
    rbox(k, 0.7, 0.5, 0.48, 0.018, W, 0, 0.31, 0, { q: 3 });
  },
  top(k) {
    const s = roundRect(0.732, 0.532, 0.03);
    s.holes.push(roundRect(0.26, 0.24, 0.045, 0.14, 0, THREE.Path));
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.044, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 6 }), W, 0, 0.568, 0, { r: [-PI / 2, 0, 0] });
    for (const z of [-0.13, 0.05, 0.19]) rbox(k, z > 0.1 ? 0.6 : 0.3, 0.0016, 0.004, 0.0008, 0xb8b8b8, z > 0.1 ? 0 : -0.18, 0.6202, z, { q: 1 }); // 木紋
  },
  mint(k) {
    for (const x of [-0.172, 0.172]) door(k, 0.325, 0.4, x, 0.31, 0.24);
  },
  base(k) {
    rbox(k, 0.64, 0.07, 0.42, 0.01, 0x8a7460, 0, 0.035, 0, { q: 1 });
    // 凹下去的水槽
    rbox(k, 0.27, 0.01, 0.25, 0.004, 0xb4c0c8, 0.14, 0.566, 0, { q: 1 });
    const s = roundRect(0.285, 0.265, 0.055);
    s.holes.push(roundRect(0.244, 0.224, 0.038, 0, 0, THREE.Path));
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.052, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 8 }), 0xdde4e8, 0.14, 0.571, 0, { r: [-PI / 2, 0, 0] });
    k.cyl(0.02, 0.02, 0.004, 0x8a969e, 0.14, 0.572, 0, { seg: 14 });
    // 彎彎的水龍頭
    tube(k, [[0.14, 0.62, -0.175], [0.14, 0.72, -0.175], [0.14, 0.77, -0.145], [0.14, 0.768, -0.09], [0.14, 0.735, -0.068]], 0.012, SILVER, 20, 8);
    k.cyl(0.022, 0.026, 0.018, SILVER, 0.14, 0.628, -0.175, { seg: 16 });
    for (const s1 of [-1, 1]) {
      k.cyl(0.011, 0.013, 0.028, SILVER, 0.14 + s1 * 0.07, 0.634, -0.175, { seg: 10 });
      k.ball(0.016, s1 < 0 ? 0xf0827a : 0x7ab8e8, 0.14 + s1 * 0.07, 0.655, -0.175, { s: [1, 0.7, 1], ...seg(10, 7) });
    }
    for (const s1 of [-1, 1]) {
      k.cyl(0.008, 0.008, 0.02, GOLD, s1 * 0.032, 0.38, 0.258, { r: [PI / 2, 0, 0], seg: 8 });
      k.ball(0.017, GOLD, s1 * 0.032, 0.38, 0.27, seg(12, 8));
    }
  },
};

// ---------- 🍳 瓦斯爐 ----------
const stove = {
  pink: (k) => rbox(k, 0.66, 0.47, 0.5, 0.03, W, 0, 0.27, 0, { q: 4 }),
  pot(k) {
    lathe(k, [[0, 0], [0.078, 0], [0.09, 0.012], [0.098, 0.06], [0.1, 0.108], [0.105, 0.114], [0.098, 0.116], [0, 0.112]], W, 0.16, 0.578, 0, 28);
    for (const s of [-1, 1]) tube(k, [[0.16 + s * 0.092, 0.655, -0.028], [0.16 + s * 0.13, 0.66, -0.02], [0.16 + s * 0.13, 0.66, 0.02], [0.16 + s * 0.092, 0.655, 0.028]], 0.0085, DIM, 14, 7);
  },
  base(k) {
    for (const x of [-0.26, 0.26]) for (const z of [-0.18, 0.18]) k.cyl(0.026, 0.02, 0.05, 0x6a5a54, x, 0.025, z, { seg: 12 });
    rbox(k, 0.68, 0.05, 0.52, 0.02, 0xf2eee6, 0, 0.525, 0, { q: 4 });
    for (const x of [-0.16, 0.16]) {
      k.cyl(0.098, 0.104, 0.008, 0x55555c, x, 0.553, 0, { seg: 28 });
      k.cyl(0.036, 0.042, 0.016, IRON, x, 0.561, 0, { seg: 18 });
      k.add(new THREE.TorusGeometry(0.088, 0.0075, 6, 30), IRON, x, 0.571, 0, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4;
        rbox(k, 0.058, 0.012, 0.011, 0.004, IRON, x + cos(a) * 0.066, 0.571, sin(a) * 0.066, { r: [0, -a, 0], q: 1 });
      }
    }
    // 旋鈕一排、烤箱門
    rbox(k, 0.58, 0.075, 0.012, 0.005, 0xfffaf4, 0, 0.445, 0.25);
    for (const x of [-0.21, -0.07, 0.07, 0.21]) {
      k.cyl(0.024, 0.026, 0.022, IRON, x, 0.445, 0.265, { r: [PI / 2, 0, 0], seg: 18 });
      rbox(k, 0.006, 0.03, 0.006, 0.002, 0xf6f2ea, x, 0.449, 0.277, { q: 1 });
    }
    rbox(k, 0.54, 0.28, 0.022, 0.01, 0xfffaf4, 0, 0.235, 0.25, { q: 3 });
    plate(k, 0x4a4248, roundRect(0.38, 0.15, 0.025), 0.004, 0, 0.215, 0.26);
    for (const [x, w] of [[-0.09, 0.02], [-0.055, 0.008]]) rbox(k, w, 0.12, 0.002, 0.001, 0x7a727a, x, 0.215, 0.2695, { r: [0, 0, -0.45], q: 1 }); // 玻璃反光
    tube(k, [[-0.2, 0.335, 0.262], [-0.19, 0.335, 0.29], [0, 0.335, 0.294], [0.19, 0.335, 0.29], [0.2, 0.335, 0.262]], 0.0095, SILVER, 24, 8);
    // 鍋蓋
    lathe(k, [[0.102, 0], [0.098, 0.01], [0.06, 0.024], [0, 0.03]], 0xfffdf8, 0.16, 0.694, 0, 28);
    k.ball(0.014, 0x8a5a36, 0.16, 0.732, 0, seg(12, 8));
  },
};
const blue = (k) => {
  k.add(new THREE.TorusGeometry(0.046, 0.007, 6, 26), 0x6ab0ff, -0.16, 0.566, 0, { r: [PI / 2, 0, 0] });
  k.add(new THREE.TorusGeometry(0.05, 0.007, 6, 26), 0x6ab0ff, 0.16, 0.566, 0, { r: [PI / 2, 0, 0] });
};

// ---------- 🥧 小烤箱 ----------
const oven = {
  cream: (k) => rbox(k, 0.57, 0.49, 0.46, 0.06, W, 0, 0.275, 0, { q: 5 }),
  honey(k) {
    rbox(k, 0.6, 0.045, 0.5, 0.02, W, 0, 0.532, 0, { q: 4 });
    const s = roundRect(0.41, 0.3, 0.045);
    s.holes.push(roundRect(0.33, 0.2, 0.03, 0, -0.012, THREE.Path));
    plate(k, W, s, 0.016, -0.045, 0.3, 0.226);
  },
  base(k) {
    for (const x of [-0.21, 0.21]) for (const z of [-0.16, 0.16]) k.cyl(0.027, 0.02, 0.035, 0x9a6a40, x, 0.0175, z, { seg: 12 });
    // 窗裡的烤架和三個小麵包
    for (const y of [0.225, 0.355]) k.cyl(0.004, 0.004, 0.33, 0x9a6438, -0.045, y, 0.238, { r: [0, 0, PI / 2], seg: 6 });
    rbox(k, 0.27, 0.012, 0.014, 0.005, 0x7a5236, -0.045, 0.237, 0.238, { q: 1 });
    for (const x of [-0.13, -0.045, 0.04]) {
      k.ball(0.036, 0xc97a3a, x, 0.262, 0.236, { s: [1.05, 0.85, 0.4], ...seg(14, 9) });
      for (const q of [-0.012, 0.012]) rbox(k, 0.005, 0.026, 0.004, 0.002, 0xf6d9a4, x + q, 0.272, 0.2495, { r: [0, 0, -0.5], q: 1 });
    }
    tube(k, [[-0.19, 0.432, 0.245], [-0.18, 0.432, 0.272], [-0.045, 0.432, 0.276], [0.09, 0.432, 0.272], [0.1, 0.432, 0.245]], 0.0095, 0xb98a5e, 24, 8);
    for (const y of [0.42, 0.34, 0.26]) {
      k.cyl(0.024, 0.027, 0.022, 0x9a6a40, 0.222, y, 0.24, { r: [PI / 2, 0, 0], seg: 18 });
      rbox(k, 0.006, 0.028, 0.005, 0.002, 0xfff1d0, 0.222, y + 0.004, 0.2525, { q: 1 });
    }
  },
};
const ovenWin = (k) => plate(k, 0xffb45a, roundRect(0.35, 0.22, 0.03), 0.002, -0.045, 0.288, 0.228);

// ---------- 🧊 小冰箱 ----------
const fridge = {
  milk(k) {
    rbox(k, 0.46, 0.635, 0.38, 0.05, W, 0, 0.3425, -0.015, { q: 5 });
    rbox(k, 0.44, 0.35, 0.05, 0.024, W, 0, 0.22, 0.185, { q: 4 });
    rbox(k, 0.44, 0.225, 0.05, 0.024, W, 0, 0.525, 0.185, { q: 4 });
  },
  base(k) {
    for (const x of [-0.17, 0.17]) for (const z of [-0.14, 0.12]) k.cyl(0.022, 0.018, 0.03, 0x7a7268, x, 0.015, z, { seg: 12 });
    // 長把手
    for (const [a, b] of [[0.46, 0.59], [0.21, 0.36]]) tube(k, [[0.17, a, 0.205], [0.17, a + 0.012, 0.232], [0.17, (a + b) / 2, 0.236], [0.17, b - 0.012, 0.232], [0.17, b, 0.205]], 0.0095, 0xb4b8bc, 20, 8);
    rbox(k, 0.1, 0.022, 0.006, 0.003, SILVER, -0.13, 0.605, 0.211, { q: 1 });
    // 冰箱貼：愛心、星星、便條紙
    const h = new THREE.Shape();
    h.moveTo(0, -0.03);
    h.bezierCurveTo(-0.05, 0.004, -0.024, 0.038, 0, 0.013);
    h.bezierCurveTo(0.024, 0.038, 0.05, 0.004, 0, -0.03);
    plate(k, 0xe85a5a, h, 0.005, -0.1, 0.535, 0.212, { r: [0, 0, 0.15] });
    rbox(k, 0.09, 0.105, 0.003, 0.001, 0xfff3b8, -0.1, 0.29, 0.212, { r: [0, 0, -0.06], q: 1 });
    for (const y of [0.302, 0.284, 0.266]) rbox(k, 0.055, 0.004, 0.002, 0.001, 0xc8a86a, -0.1, y, 0.2143, { r: [0, 0, -0.06], q: 1 });
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) st[i ? 'lineTo' : 'moveTo'](sin((i * PI) / 5) * (i % 2 ? 0.012 : 0.024), cos((i * PI) / 5) * (i % 2 ? 0.012 : 0.024));
    plate(k, 0x7ac0e8, st, 0.004, -0.097, 0.338, 0.214);
  },
};

/** 每件：哪一部分、什麼顏色（base 不換色；其他選了顏色會跟著換） */
const PARTS = {
  k_dtable_l: [tableL, { wood: 0x9a6a40, chairs: 0xc89668, pads: 0xfbd3d6, red: 0xe86a6a }],
  k_dtable_s: [tableS, { chairs: 0xc89668, pads: 0xfbd3d6, cream: 0xfff6e8 }],
  k_hearth: [hearth, {}],
  k_counter: [counter, { cream: 0xf4ecdc, top: 0xb98a5e, mint: 0xa8d8cc }],
  k_gasstove: [stove, { pink: 0xfbd3d6, pot: 0xe85a5a }],
  k_oven: [oven, { cream: 0xfff1d0, honey: 0xe8c27a }],
  fridge: [fridge, { milk: 0xf2f0e8 }],
};
const GEO = {};
const MAT = {};
let GLOW = null;
const once = (key, make) => {
  if (!GEO[key]) {
    const k = kit();
    make(k);
    GEO[key] = markShared(k.geo());
  }
  return GEO[key];
};
export function buildKitchen(id, g) {
  const P = PARTS[id];
  if (!P) return false;
  for (const [n, make] of Object.entries(P[0])) {
    const c = P[1][n] ?? W;
    MAT[c] ??= markShared(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.8 }));
    const o = new THREE.Mesh(once(`${id}:${n}`, make), MAT[c]);
    if (n === 'base') o.userData.noTint = true;
    g.add(o);
  }
  const lit = { k_hearth: flame, k_gasstove: blue, k_oven: ovenWin }[id];
  if (lit) {
    GLOW ??= markShared(new THREE.MeshBasicMaterial({ vertexColors: true })); // 會發亮的：柴火、藍火、烤箱窗
    const o = new THREE.Mesh(once(`${id}:lit`, lit), GLOW);
    o.userData.noTint = true;
    g.add(o);
    if (id === 'k_hearth') {
      o.position.set(HX, 0.07, 0.19);
      g.userData.tick = (_dt, t) => o.scale.set(1 + sin(t * 7) * 0.05, 1 + sin(t * 9 + 1) * 0.1, 1);
    }
  }
  return true;
}
