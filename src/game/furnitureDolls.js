import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe } from './furniturePass2.js';
import { puff, rbox, tube, seg } from './furnitureSoft.js';

/**
 * 🧸 其他家具優化第 1 批「玩偶、獎盃」（作者 12/28 09:40「可以」；頭上、身上不加線條）
 *   玩偶 10 件：login_foxpillow、whale、dino、bunny、teddy、penguin、chick、frog、catbed、enn_foxdoll
 *   獎盃 22 座：q_trophy、q_tro_*（杯子、底座大家共用同一份，只有顏色和上面的小圖案不同）
 *   大小、方向、可以換的顏色都跟以前一樣
 */
const { PI, sin, cos, sqrt } = Math;
const W = 0xffffff;
const INK = 0x2a1a14;
const PINK = 0xffa3ad;
/** 橢圓球表面上的點：中心 c、三個半徑 e，正面（+z）看 (x, y) 那裡的 z */
export const on = (e, x, y) => e[2] * sqrt(Math.max(0, 1 - (x / e[0]) ** 2 - (y / e[1]) ** 2));
/** 橢圓球 */
export const egg = (k, c, x, y, z, e, o = {}, a = 20, b = 14) => k.ball(1, c, x, y, z, { ...o, s: e, ...seg(a, b) });
/** 貼在橢圓球正面的一塊毛色（肚子、臉頰）：邊邊是平滑的橢圓，不會鋸齒 */
export function patch(k, c, [x, y, z], e, cx, cy, rx, ry, { lift = 0.004, tilt = 0, at, n = 30 } = {}) {
  const P = [];
  const I = [];
  const R = 5;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) {
    const [a, q] = [(i / n) * PI * 2, j / R];
    const [u, v] = [cos(a) * rx * q, sin(a) * ry * q];
    const [X, Y] = [cx + u * cos(tilt) - v * sin(tilt), cy + u * sin(tilt) + v * cos(tilt)];
    P.push(x + X, y + Y, z + on(e, X, Y) + lift * sqrt(1 - q * q) + 0.0016);
    if (j < R && i < n) ((b) => I.push(b, b + n + 1, b + 1, b + 1, b + n + 1, b + n + 2))(j * (n + 1) + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  k.add(g, c, 0, 0, 0, { at });
}
/** 眼睛＋亮點＋腮紅＋小嘴巴，貼在頭上 */
export function face(k, x, y, z, e, { s = 1, ex = 0.36, ey = 0.1, smile = true, by = -0.18, bx = 0.62, my = -0.32, at } = {}) {
  for (const q of [-1, 1]) {
    const [X, Y] = [q * e[0] * ex, e[1] * ey];
    k.ball(0.0135 * s, INK, x + X, y + Y, z + on(e, X, Y), { s: [0.9, 1.15, 0.5], ...seg(12, 8), at });
    k.ball(0.0042 * s, W, x + X + 0.004 * s, y + Y + 0.0055 * s, z + on(e, X, Y) + 0.0062 * s, { ...seg(8, 5), at });
    const [A, B] = [q * e[0] * bx, e[1] * by];
    k.ball(0.016 * s, PINK, x + A, y + B, z + on(e, A, B) - 0.001, { s: [1.05, 0.65, 0.35], r: [0, q * 0.65, 0], ...seg(10, 6), at });
  }
  if (smile) {
    const p = [-0.016, -0.008, 0, 0.008, 0.016].map((v, i) => {
      const Y = e[1] * my - [0, 0.006, 0, 0.006, 0][i] * s;
      return new THREE.Vector3(x + v * s, y + Y, z + on(e, v * s, Y) + 0.0012);
    });
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 10, 0.0021 * s, 4), 0x5a3a2c, 0, 0, 0, { at });
  }
}
/** 滑順的尾巴：沿著 pts，粗細照 rs */
export function tail(k, c, pts, rs, N = 14, M = 14) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const f = cv.computeFrenetFrames(N, false);
  const P = [];
  const I = [];
  for (let j = 0; j <= N; j++) {
    const o = cv.getPoint(j / N);
    const q = (j / N) * (rs.length - 1);
    const i0 = Math.min(rs.length - 2, Math.floor(q));
    const R = rs[i0] + (rs[i0 + 1] - rs[i0]) * (q - i0);
    for (let i = 0; i <= M; i++) {
      const a = (i / M) * PI * 2;
      const [u, v] = [cos(a) * R, sin(a) * R];
      P.push(o.x + f.normals[j].x * u + f.binormals[j].x * v, o.y + f.normals[j].y * u + f.binormals[j].y * v, o.z + f.normals[j].z * u + f.binormals[j].z * v);
      if (j < N && i < M) ((b) => I.push(b, b + 1, b + M + 1, b + 1, b + M + 2, b + M + 1))(j * (M + 1) + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  k.add(g, c);
  k.ball(rs[rs.length - 1], c, ...pts[pts.length - 1], seg(14, 10));
}
/** 圓圓的尖角（耳朵、頭毛） */
export const horn = (k, c, x, y, z, r, h, o = {}) => k.add(new THREE.LatheGeometry([[0, 0], [r, 0], [r * 0.92, h * 0.3], [r * 0.62, h * 0.66], [r * 0.28, h * 0.92], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 14), c, x, y, z, o);

const foxP = { p: [0, 0.225, 0], r: [-0.12, 0, 0] };
const FE = [0.25, 0.215, 0.14];
const D = {
  login_foxpillow: [{
    or(k) {
      egg(k, W, 0, 0, 0, FE, { at: foxP }, 28, 18);
      for (const q of [-1, 1]) horn(k, W, q * 0.145, 0.12, -0.005, 0.082, 0.165, { s: [1, 1, 0.55], r: [0, 0, -q * 0.32], at: foxP });
    },
    base(k) {
      for (const q of [-1, 1]) {
        horn(k, 0x4a2e22, q * 0.15, 0.142, 0.022, 0.05, 0.1, { s: [1, 1, 0.5], r: [0, 0, -q * 0.32], at: foxP });
        patch(k, 0xfaf3e6, [0, 0, 0], FE, q * 0.128, -0.075, 0.082, 0.062, { tilt: q * 0.45, lift: 0.012, at: foxP });
      }
      face(k, 0, 0, 0.004, FE, { s: 1.7, ex: 0.34, ey: 0.12, smile: false, bx: 0.68, by: -0.1, at: foxP });
      egg(k, INK, 0, -0.035, 0.142, [0.022, 0.016, 0.014], { at: foxP }, 12, 8);
    },
  }, { or: 0xf08a3c }],
  whale: [{
    bl(k) {
      egg(k, W, 0, 0.152, 0, [0.25, 0.142, 0.175], {}, 28, 18);
      for (const [x, y, r] of [[-0.2, 0.172, 0.075], [-0.25, 0.19, 0.05], [-0.285, 0.21, 0.034]]) egg(k, W, x, y, 0, [r * 1.3, r * 0.9, r], {}, 14, 10);
      for (const q of [-1, 1]) {
        egg(k, W, -0.325, 0.232, q * 0.052, [0.036, 0.016, 0.072], { r: [q * 0.35, q * 0.45, 0.25] }, 14, 8);
        egg(k, W, 0.02, 0.09, q * 0.175, [0.058, 0.014, 0.05], { r: [q * 0.55, -q * 0.5, 0] }, 14, 8);
      }
    },
    base(k) {
      k.add(new THREE.SphereGeometry(1, 34, 8, 0, PI * 2, PI * 0.64, PI * 0.36), 0xeef7ff, 0.003, 0.1505, 0, { s: [0.2565, 0.1475, 0.1815], r: [0, 0, 0.07] });
      for (const q of [-1, 1]) {
        k.ball(0.0165, INK, 0.158, 0.178, q * 0.137, { s: [0.9, 1.1, 0.6], r: [0, -q * 0.75, 0], ...seg(12, 8) });
        k.ball(0.0055, W, 0.166, 0.185, q * 0.143, seg(8, 5));
        k.ball(0.021, PINK, 0.178, 0.142, q * 0.125, { s: [0.55, 0.62, 0.9], ...seg(10, 6) });
      }
    },
    lit(k) {
      for (const [x, y, r, a] of [[0.03, 0.325, 0.013, 0], [-0.005, 0.355, 0.0165, 0.6], [0.068, 0.36, 0.0165, -0.6]]) k.ball(r, 0xbfe6ff, x, y, 0, { s: [0.9, 1.25, 0.9], r: [0, 0, a], ...seg(12, 9) });
    },
  }, { bl: 0x7ab0e0 }],
  dino: [{
    gr(k) {
      egg(k, W, 0, 0.152, -0.02, [0.132, 0.14, 0.145], {}, 24, 16);
      egg(k, W, 0, 0.335, 0.05, [0.108, 0.1, 0.108], {}, 24, 16);
      egg(k, W, 0, 0.312, 0.128, [0.066, 0.052, 0.055], {}, 18, 12); // 鼻頭
      egg(k, W, 0, 0.25, 0.015, [0.075, 0.07, 0.075], {}, 16, 10);
      tail(k, W, [[0, 0.115, -0.09], [0.006, 0.085, -0.18], [0.02, 0.062, -0.26], [0.04, 0.062, -0.33]], [0.088, 0.066, 0.04, 0.014]);
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.082, 0.045, 0.06, [0.05, 0.044, 0.066], {}, 16, 10);
        egg(k, W, q * 0.115, 0.185, 0.075, [0.024, 0.024, 0.046], { r: [0.5, q * 0.4, 0] }, 12, 8);
      }
    },
    light: (k) => patch(k, W, [0, 0.152, -0.02], [0.132, 0.14, 0.145], 0, -0.015, 0.082, 0.1, { lift: 0.007 }),
    spike(k) {
      for (const [y, z, r, a] of [[0.425, 0.035, 0.026, -0.15], [0.375, -0.05, 0.028, -0.95], [0.275, -0.085, 0.029, -1.25], [0.19, -0.155, 0.027, -1.1], [0.15, -0.215, 0.021, -0.6]]) horn(k, W, 0, y, z, r, r * 1.9, { s: [0.55, 1, 1], r: [a, 0, 0] });
    },
    base(k) {
      face(k, 0, 0.335, 0.05, [0.108, 0.1, 0.108], { s: 1.05, ex: 0.56, ey: 0.16, smile: false, bx: 0.76, by: -0.2 });
      for (const q of [-1, 1]) k.ball(0.0045, 0x5a8a4e, q * 0.017, 0.33, 0.1755, seg(8, 5));
      tube(k, [[-0.026, 0.299, 0.17], [0, 0.291, 0.181], [0.026, 0.299, 0.17]], 0.0024, 0x4a6a40, 8, 4);
    },
  }, { gr: 0x9ad08a, light: 0xe8f6c8, spike: 0xffa860 }],
  bunny: [{
    w(k) {
      egg(k, W, 0, 0.145, 0, [0.145, 0.142, 0.135], {}, 24, 16);
      egg(k, W, 0, 0.342, 0.01, [0.126, 0.115, 0.115], {}, 26, 17);
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.054, 0.52, -0.01, [0.036, 0.108, 0.026], { r: [0, 0, -q * 0.14] }, 16, 12);
        egg(k, W, q * 0.078, 0.036, 0.085, [0.046, 0.034, 0.062], {}, 16, 10);
        egg(k, W, q * 0.105, 0.18, 0.085, [0.033, 0.03, 0.05], { r: [0.7, q * 0.5, 0] }, 14, 9);
      }
      egg(k, W, 0, 0.115, -0.145, [0.046, 0.044, 0.042], {}, 14, 10);
    },
    inner(k) {
      for (const q of [-1, 1]) egg(k, W, q * 0.054, 0.522, 0.008, [0.02, 0.08, 0.0155], { r: [0, 0, -q * 0.14] }, 14, 10);
    },
    base(k) {
      face(k, 0, 0.342, 0.01, [0.126, 0.115, 0.115], { s: 1.1, my: -0.3 });
      egg(k, 0xff8a9a, 0, 0.329, 0.1245, [0.011, 0.0075, 0.006], {}, 10, 7);
      for (const q of [-1, 1]) egg(k, 0xffd3da, q * 0.078, 0.036, 0.139, [0.022, 0.017, 0.012], {}, 10, 7);
    },
  }, { w: 0xfff4f4, inner: 0xffc0cc }],
  teddy: [{
    fur(k) {
      egg(k, W, 0, 0.165, -0.005, [0.158, 0.158, 0.145], {}, 26, 17);
      egg(k, W, 0, 0.415, 0, [0.138, 0.125, 0.125], {}, 26, 17);
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.1, 0.52, -0.005, [0.047, 0.047, 0.032], {}, 14, 10);
        egg(k, W, q * 0.142, 0.21, 0.055, [0.04, 0.066, 0.045], { r: [-0.4, 0, q * 0.55] }, 14, 10);
        egg(k, W, q * 0.09, 0.055, 0.105, [0.055, 0.05, 0.066], {}, 16, 11);
      }
      egg(k, W, 0, 0.1, -0.145, [0.034, 0.034, 0.03], {}, 10, 8);
    },
    light(k) {
      patch(k, W, [0, 0.165, -0.005], [0.158, 0.158, 0.145], 0, -0.02, 0.09, 0.105, { lift: 0.007 });
      egg(k, W, 0, 0.392, 0.1, [0.052, 0.038, 0.038], {}, 16, 11);
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.1, 0.52, 0.013, [0.028, 0.028, 0.02], {}, 12, 8);
        egg(k, W, q * 0.092, 0.055, 0.16, [0.031, 0.029, 0.0145], {}, 12, 8);
      }
    },
    base(k) {
      face(k, 0, 0.415, 0, [0.138, 0.125, 0.125], { s: 1.15, ey: 0.14, smile: false, by: -0.22 });
      egg(k, 0x3a2822, 0, 0.405, 0.1335, [0.0145, 0.01, 0.0085], {}, 10, 7);
      tube(k, [[-0.014, 0.384, 0.136], [-0.007, 0.379, 0.1375], [0, 0.386, 0.138], [0.007, 0.379, 0.1375], [0.014, 0.384, 0.136]], 0.0022, 0x5a3a2c, 10, 4);
    },
  }, { fur: 0xc08a5a, light: 0xf2d6b8 }],
  penguin: [{
    nv(k) {
      egg(k, W, 0, 0.178, 0, [0.152, 0.176, 0.142], {}, 28, 19);
      for (const q of [-1, 1]) egg(k, W, q * 0.152, 0.155, 0.005, [0.02, 0.072, 0.045], { r: [0.1, 0, q * 0.38] }, 14, 11);
      egg(k, W, 0, 0.06, -0.135, [0.04, 0.02, 0.035], { r: [0.5, 0, 0] }, 12, 8);
    },
    red(k) {
      k.add(new THREE.TorusGeometry(0.143, 0.024, 9, 34), W, 0, 0.2, 0, { r: [PI / 2, 0, 0], s: [1, 0.95, 1] });
      rbox(k, 0.046, 0.095, 0.02, 0.009, W, 0.068, 0.15, 0.142, { r: [-0.12, 0.35, 0.18] });
      rbox(k, 0.044, 0.075, 0.018, 0.008, W, 0.1, 0.162, 0.125, { r: [-0.1, 0.6, 0.45] });
    },
    base(k) {
      patch(k, W, [0, 0.178, 0], [0.152, 0.176, 0.142], 0, -0.052, 0.112, 0.112, { lift: 0.006 });
      for (const q of [-1, 1]) patch(k, W, [0, 0.178, 0], [0.152, 0.176, 0.142], q * 0.046, 0.09, 0.05, 0.045, { lift: 0.003 }); // 白白的臉
      for (const q of [-1, 1]) {
        k.ball(0.0135, INK, q * 0.045, 0.279, 0.1155, { s: [0.9, 1.15, 0.5], ...seg(12, 8) });
        k.ball(0.0043, W, q * 0.045 + 0.004, 0.285, 0.1215, seg(8, 5));
        k.ball(0.014, PINK, q * 0.084, 0.253, 0.1075, { s: [1, 0.65, 0.4], r: [0, q * 0.6, 0], ...seg(10, 6) });
        egg(k, 0xf0a03a, q * 0.062, 0.016, 0.085, [0.042, 0.016, 0.056], { r: [0, q * 0.25, 0] }, 14, 8);
      }
      egg(k, 0xf0a03a, 0, 0.257, 0.13, [0.022, 0.0125, 0.024], {}, 12, 8);
    },
  }, { nv: 0x2c3a5a, red: 0xe85a5a }],
  chick: [{
    ye(k) {
      egg(k, W, 0, 0.15, 0, [0.155, 0.146, 0.148], {}, 28, 18);
      for (const q of [-1, 1]) egg(k, W, q * 0.15, 0.135, -0.005, [0.022, 0.042, 0.056], { r: [0.3, 0, q * 0.35] }, 14, 10);
      egg(k, W, 0, 0.14, -0.155, [0.03, 0.026, 0.036], { r: [0.6, 0, 0] }, 12, 8);
      for (const [x, a, h] of [[0, 0, 0.055], [-0.012, 0.55, 0.042], [0.012, -0.55, 0.042]]) horn(k, W, x, 0.285, 0, 0.0135, h, { r: [0, 0, a] });
    },
    base(k) {
      face(k, 0, 0.15, 0, [0.155, 0.146, 0.148], { s: 1.25, ey: 0.2, smile: false, by: -0.02 });
      egg(k, 0xf08a3a, 0, 0.158, 0.152, [0.024, 0.0135, 0.024], {}, 14, 9);
      for (const q of [-1, 1]) {
        egg(k, 0xf08a3a, q * 0.058, 0.014, 0.075, [0.034, 0.014, 0.045], {}, 14, 8);
        for (const a of [-0.5, 0, 0.5]) egg(k, 0xf08a3a, q * 0.058 + sin(a) * 0.036, 0.011, 0.082 + cos(a) * 0.034, [0.013, 0.01, 0.022], { r: [0, a, 0] }, 10, 6);
      }
    },
  }, { ye: 0xffd84a }],
  frog: [{
    gr(k) {
      egg(k, W, 0, 0.135, 0, [0.182, 0.128, 0.158], {}, 28, 18);
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.083, 0.245, 0.035, [0.056, 0.054, 0.054], {}, 18, 12);
        egg(k, W, q * 0.102, 0.03, 0.085, [0.058, 0.03, 0.074], { r: [-0.08, q * 0.4, 0] }, 20, 12); // 圓圓扁扁的腳
      }
    },
    light: (k) => patch(k, W, [0, 0.135, 0], [0.182, 0.128, 0.158], 0, -0.052, 0.108, 0.062, { lift: 0.005 }),
    base(k) {
      for (const q of [-1, 1]) {
        egg(k, W, q * 0.083, 0.253, 0.058, [0.041, 0.041, 0.038], {}, 16, 11);
        egg(k, INK, q * 0.08, 0.255, 0.0905, [0.0185, 0.021, 0.01], {}, 12, 8);
        k.ball(0.0062, W, q * 0.08 + 0.006, 0.264, 0.099, seg(8, 5));
        k.ball(0.021, PINK, q * 0.125, 0.155, 0.112, { s: [1, 0.62, 0.4], r: [0, q * 0.75, 0], ...seg(10, 6) });
      }
      tube(k, [-0.05, -0.025, 0, 0.025, 0.05].map((x) => [x, 0.176 - (1 - (x / 0.05) ** 2) * 0.016, 0.001 + on([0.182, 0.128, 0.158], x, 0.041 - (1 - (x / 0.05) ** 2) * 0.016)]), 0.0032, 0x3f6a38, 12, 5);
    },
  }, { gr: 0x7cc46a, light: 0xd8f0b0 }],
  catbed: [{
    pink: (k) => puff(k, W, 0.52, 0.07, 0.52, 0, 0.142, 0, { e: 1, ey: 0.75, a: 26 }),
    fur(k) {
      egg(k, W, -0.035, 0.225, -0.025, [0.178, 0.088, 0.142], {}, 26, 16);
      egg(k, W, 0.125, 0.243, 0.065, [0.098, 0.086, 0.088], {}, 24, 15);
      for (const q of [-1, 1]) horn(k, W, 0.125 + q * 0.052, 0.302, 0.06, 0.034, 0.066, { s: [1, 1, 0.6], r: [0, 0, -q * 0.22] });
      tube(k, [[-0.19, 0.2, -0.04], [-0.2, 0.19, 0.06], [-0.13, 0.185, 0.145], [-0.03, 0.185, 0.165], [0.05, 0.188, 0.15]], 0.029, W, 20, 9);
      k.ball(0.0292, W, -0.19, 0.2, -0.04, seg(12, 9));
      egg(k, W, 0.055, 0.183, 0.125, [0.045, 0.024, 0.032], {}, 12, 8); // 小手手
    },
    base(k) {
      // 原本的木頭盆（作者 12/28 09:49：本來木頭看起來比較好看）：一片一片的木板、厚木邊
      const flat = (g) => {
        const f = g.toNonIndexed();
        f.computeVertexNormals();
        return f;
      };
      k.add(flat(new THREE.CylinderGeometry(0.3, 0.27, 0.15, 14)), 0xc89a5a, 0, 0.075, 0);
      k.add(flat(new THREE.TorusGeometry(0.29, 0.04, 6, 18)), 0xb08048, 0, 0.15, 0, { r: [PI / 2, 0, 0] });
      k.ball(0.03, 0xfff0dc, 0.055, 0.188, 0.15, seg(12, 9)); // 白白的尾巴尖
      egg(k, 0xfff0dc, 0.125, 0.223, 0.128, [0.042, 0.03, 0.026], {}, 14, 9);
      egg(k, 0xff8a9a, 0.125, 0.238, 0.153, [0.0095, 0.0065, 0.006], {}, 10, 6);
      for (const q of [-1, 1]) {
        horn(k, 0xffc0cc, 0.125 + q * 0.053, 0.309, 0.073, 0.02, 0.043, { s: [1, 1, 0.5], r: [0, 0, -q * 0.22] });
        const X = q * 0.04;
        tube(k, [[-0.014, 0.004], [0, -0.004], [0.014, 0.004]].map(([a, b]) => [0.125 + X + a, 0.258 + b, 0.0665 + on([0.098, 0.086, 0.088], X + a, 0.015 + b)]), 0.003, 0x4a2e22, 8, 5);
        k.ball(0.014, PINK, 0.125 + q * 0.064, 0.234, 0.127, { s: [1, 0.6, 0.4], r: [0, q * 0.7, 0], ...seg(10, 6) });
      }
    },
  }, { pink: 0xf8d6e2, fur: 0xf2a860 }],
  enn_foxdoll: [{
    base(k) {
      const O = 0xf2a24a;
      const C = 0xfbf6ec;
      egg(k, O, 0, 0.076, 0, [0.07, 0.072, 0.066], {}, 22, 15);
      egg(k, O, 0, 0.182, 0.008, [0.068, 0.06, 0.06], {}, 24, 16);
      patch(k, C, [0, 0.076, 0], [0.07, 0.072, 0.066], 0, -0.004, 0.038, 0.05, { lift: 0.004 });
      for (const q of [-1, 1]) {
        patch(k, C, [0, 0.182, 0.008], [0.068, 0.06, 0.06], q * 0.034, -0.02, 0.0235, 0.018, { tilt: q * 0.45, lift: 0.005, n: 22 });
        horn(k, O, q * 0.04, 0.218, 0.002, 0.025, 0.056, { s: [1, 1, 0.6], r: [0, 0, -q * 0.3] });
        horn(k, 0x4a2e22, q * 0.041, 0.226, 0.01, 0.0145, 0.034, { s: [1, 1, 0.5], r: [0, 0, -q * 0.3] });
        egg(k, C, q * 0.035, 0.018, 0.055, [0.021, 0.017, 0.028], {}, 12, 8);
      }
      face(k, 0, 0.182, 0.0095, [0.068, 0.06, 0.06], { s: 0.62, ex: 0.42, ey: 0.14, smile: false, bx: 0.7, by: -0.02 });
      egg(k, INK, 0, 0.174, 0.0665, [0.0075, 0.0055, 0.005], {}, 10, 7);
      tail(k, O, [[0.03, 0.034, -0.035], [0.068, 0.04, -0.05], [0.1, 0.058, -0.05], [0.128, 0.088, -0.041]], [0.018, 0.031, 0.034, 0.0225]);
      egg(k, C, 0.133, 0.092, -0.039, [0.0225, 0.027, 0.0225], { r: [0, 0, -0.5] }, 12, 9);
    },
  }, {}],
};

// ---------- 🏆 獎盃 ----------
export const slab = (k, c, shape, d, x, y, z, b = 0.003, o = {}) => k.add(new THREE.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: b < 0.003 ? 1 : 2, curveSegments: shape.curves.length < 6 ? 8 : b < 0.003 ? 2 : 5 }), c, x, y, z - d / 2 + b, o); // 小星星用少一點面（愛心曲線少，不能減，會變三角形）
export const star = (R) => {
  const s = new THREE.Shape();
  const P = Array.from({ length: 10 }, (_, i) => ((r, a) => [sin(a) * r, cos(a) * r])(i % 2 ? R * 0.52 : R, (i * PI) / 5));
  // 尖角磨圓
  P.forEach((p, i) => {
    const [a, b] = [P[(i + 9) % 10], P[(i + 1) % 10]];
    const m = i % 2 ? 0.12 : 0.28;
    const [s0, s1] = [[p[0] + (a[0] - p[0]) * m, p[1] + (a[1] - p[1]) * m], [p[0] + (b[0] - p[0]) * m, p[1] + (b[1] - p[1]) * m]];
    s[i ? 'lineTo' : 'moveTo'](...s0);
    s.quadraticCurveTo(...p, ...s1);
  });
  return s;
};
export const heart = (r) => {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.75, r * 1.25, 0, r * 0.45);
  s.bezierCurveTo(r * 0.75, r * 1.25, r * 1.7, r * 0.1, 0, -r);
  return s;
};
const Y = 0.38; // 小圖案的高度
const TOP = {
  seal(k) {
    k.cyl(0.04, 0.04, 0.014, 0xd8443a, 0, Y, 0, { r: [PI / 2, 0, 0], seg: 26 });
    k.add(new THREE.TorusGeometry(0.04, 0.006, 7, 28), 0xe8604e, 0, Y, 0);
    for (const q of [-1, 1]) slab(k, 0xfff0d8, star(0.022), 0.006, 0, Y, q * 0.0085, 0.0015);
  },
  star: (k, c) => slab(k, c, star(0.054), 0.026, 0, Y + 0.004, 0, 0.006),
  heart: (k) => slab(k, 0xe8506a, heart(0.036), 0.028, 0, Y, 0, 0.007),
  fish(k) {
    egg(k, 0x4a8ad0, 0.005, Y, 0, [0.056, 0.035, 0.024], {}, 20, 13);
    for (const q of [-1, 1]) {
      egg(k, 0x3f78ba, -0.066, Y + q * 0.014, 0, [0.026, 0.0115, 0.008], { r: [0, 0, -q * 0.6] }, 12, 8);
      k.ball(0.006, INK, 0.036, Y + 0.007, q * 0.0185, seg(9, 6));
      egg(k, 0x3f78ba, 0.0, Y - 0.006, q * 0.023, [0.017, 0.009, 0.004], { r: [0, 0, 0.5] }, 10, 6);
    }
    egg(k, 0x3f78ba, 0, Y + 0.034, 0, [0.024, 0.012, 0.006], {}, 10, 7);
    egg(k, 0xe4f2ff, 0.008, Y - 0.011, 0, [0.044, 0.024, 0.0205], {}, 16, 10);
  },
  carrot(k) {
    lathe(k, [[0, -0.062], [0.007, -0.056], [0.018, -0.02], [0.028, 0.02], [0.026, 0.036], [0.012, 0.043], [0, 0.043]], 0xf08a3c, 0, Y - 0.002, 0, 16);
    for (const [x, z, a] of [[-0.014, 0, 0.5], [0.014, 0, -0.5], [0, 0.004, 0]]) egg(k, a ? 0x5aa84a : 0x74bf5c, x, Y + 0.062, z, [0.0095, 0.026, 0.0065], { r: [0, 0, a] }, 10, 7);
  },
  egg: (k) => lathe(k, [[0, -0.042], [0.02, -0.038], [0.033, -0.02], [0.035, -0.002], [0.029, 0.022], [0.016, 0.039], [0, 0.044]], 0xfff8ea, 0, Y, 0, 22),
  leaf(k) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.055);
    s.bezierCurveTo(-0.045, -0.025, -0.036, 0.03, 0, 0.06);
    s.bezierCurveTo(0.036, 0.03, 0.045, -0.025, 0, -0.055);
    slab(k, 0x4f9a44, s, 0.016, 0, Y + 0.004, 0, 0.005, { r: [0, 0, -0.4] });
    for (const q of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.0022, 0.085, 2, 6), 0x8fcf78, 0, Y + 0.002, q * 0.0085, { r: [0, 0, -0.4] });
  },
  duck(k) {
    const c = 0xffd23f;
    egg(k, c, -0.004, Y - 0.012, 0, [0.044, 0.031, 0.034], {}, 20, 13);
    egg(k, c, -0.042, Y - 0.001, 0, [0.017, 0.011, 0.015], { r: [0, 0, -0.6] }, 10, 7);
    k.ball(0.0255, c, 0.026, Y + 0.03, 0, seg(18, 12));
    egg(k, 0xf08a3c, 0.054, Y + 0.026, 0, [0.0135, 0.0058, 0.0115], {}, 12, 7);
    for (const q of [-1, 1]) {
      k.ball(0.004, INK, 0.041, Y + 0.037, q * 0.0165, seg(8, 6));
      egg(k, 0xffc02e, -0.008, Y - 0.008, q * 0.031, [0.022, 0.0145, 0.007], {}, 12, 8);
    }
  },
  pan(k) {
    lathe(k, [[0, 0], [0.036, 0], [0.046, 0.014], [0.05, 0.016], [0.047, 0.018], [0.034, 0.006], [0, 0.006]], 0x3a3a40, -0.008, Y - 0.036, 0, 28);
    tube(k, [[0.036, Y - 0.022, 0], [0.066, Y - 0.014, 0], [0.095, Y - 0.008, 0]], 0.0062, 0x6a4a34, 8, 7);
    k.ball(0.0066, 0x6a4a34, 0.095, Y - 0.008, 0, seg(9, 7));
    egg(k, 0xfffaf0, -0.008, Y - 0.026, 0, [0.03, 0.005, 0.026], {}, 18, 8);
    egg(k, 0xffc62e, -0.005, Y - 0.021, 0.002, [0.012, 0.0085, 0.012], {}, 14, 9);
  },
  flame(k) {
    const P = [[0, 0], [0.024, 0.006], [0.034, 0.026], [0.026, 0.054], [0.01, 0.08], [0, 0.092]];
    lathe(k, P, 0xff8a3c, 0, Y - 0.046, 0, 16);
    lathe(k, P.map(([a, b]) => [a * 0.62, b * 0.62]), 0xffa850, -0.024, Y - 0.046, 0.004, 12);
    lathe(k, P.map(([a, b]) => [a * 0.6, b * 0.55]), 0xffa850, 0.025, Y - 0.046, 0.002, 12);
    for (const q of [-1, 1]) egg(k, 0xffe07a, 0, Y - 0.018, q * 0.022, [0.0165, 0.024, 0.0145], {}, 12, 9);
  },
  broom(k) {
    const at = { p: [0, Y - 0.02, 0], r: [0, 0, 0.35] };
    k.cyl(0.006, 0.006, 0.12, 0x9a6a3a, 0, 0.055, 0, { at, seg: 9 });
    k.ball(0.0075, 0x9a6a3a, 0, 0.115, 0, { at, ...seg(9, 7) });
    k.add(new THREE.LatheGeometry([[0, 0], [0.012, 0], [0.016, -0.01], [0.029, -0.045], [0.026, -0.05], [0, -0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 16), 0xe8c86a, 0, 0, 0, { at, s: [1.15, 1, 0.65] });
    k.add(new THREE.TorusGeometry(0.0135, 0.0045, 6, 18), 0xd8443a, 0, -0.004, 0, { at, r: [PI / 2, 0, 0], s: [1.1, 0.75, 1] });
  },
  rod(k) {
    tube(k, [[-0.045, Y - 0.05, 0], [-0.012, Y + 0.02, 0], [0.026, Y + 0.075, 0], [0.056, Y + 0.09, 0]], 0.0052, 0x9a6a3a, 16, 7);
    k.ball(0.011, 0x5a6a7a, -0.033, Y - 0.02, 0.008, { s: [1, 1, 0.7], ...seg(12, 8) });
    k.cyl(0.0013, 0.0013, 0.066, 0xf4f4f4, 0.056, Y + 0.057, 0, { seg: 4 });
    egg(k, 0xf2a83a, 0.056, Y + 0.008, 0, [0.0165, 0.025, 0.011], {}, 14, 10);
    for (const q of [-1, 1]) {
      egg(k, 0xf6c060, 0.056 + q * 0.01, Y - 0.026, 0, [0.0065, 0.015, 0.004], { r: [0, 0, q * 0.45] }, 9, 7);
      k.ball(0.003, INK, 0.056, Y + 0.02, q * 0.0088, seg(7, 5));
    }
  },
  pot(k) {
    lathe(k, [[0, 0], [0.03, 0], [0.038, 0.008], [0.041, 0.034], [0.044, 0.037], [0.04, 0.039], [0, 0.036]], 0x9aa2aa, 0, Y - 0.043, 0, 24);
    for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(0.0095, 0.003, 6, 12), 0x7a828a, q * 0.045, Y - 0.018, 0, { r: [PI / 2, 0, 0] });
    lathe(k, [[0.039, 0], [0.034, 0.008], [0.015, 0.014], [0, 0.015]], 0xb4bcc4, 0, Y - 0.005, 0, 22);
    k.ball(0.0062, 0x5a4a3a, 0, Y + 0.015, 0, seg(10, 7));
  },
  mush(k) {
    lathe(k, [[0, 0], [0.017, 0], [0.0185, 0.01], [0.0125, 0.03], [0.012, 0.045], [0, 0.045]], 0xf6ead2, 0, Y - 0.052, 0, 16);
    lathe(k, [[0, 0], [0.034, -0.002], [0.043, 0.003], [0.042, 0.012], [0.03, 0.03], [0.013, 0.039], [0, 0.0405]], 0xe8504a, 0, Y - 0.013, 0, 26);
    for (const [x, y, z, r] of [[0.004, 0.026, 0.001, 0.0082], [0.024, 0.009, 0.024, 0.0072], [-0.026, 0.01, 0.02, 0.0066], [-0.01, 0.007, -0.031, 0.0072], [0.03, 0.009, -0.014, 0.006]]) k.ball(r, W, x, Y + y, z, { s: [1, 0.5, 1], r: [z * 25, 0, -x * 25], ...seg(10, 6) });
  },
  stone(k) {
    egg(k, 0x8a9aa4, 0, Y - 0.018, 0, [0.056, 0.019, 0.044], {}, 20, 12);
    egg(k, 0xb8c4cc, 0.006, Y + 0.011, 0, [0.038, 0.015, 0.031], { r: [0, 0.4, 0.06] }, 18, 11);
    egg(k, 0xdfe6ea, 0, Y + 0.033, 0, [0.021, 0.0105, 0.018], { r: [0, 0, -0.08] }, 14, 9);
  },
  dice(k) {
    const at = { p: [0, Y + 0.002, 0], r: [0.4, 0.6, 0.2] };
    puff(k, W, 0.062, 0.062, 0.062, 0, 0, 0, { e: 0.22, ey: 0.22, a: 24, b: 14, at });
    const dot = (c, r, ...p) => k.ball(r, c, ...p, { at, s: p.map((v) => (Math.abs(v) > 0.03 ? 0.25 : 1)), ...seg(9, 6) });
    dot(0xd8443a, 0.0095, 0, 0.0312, 0);
    for (const [a, b] of [[-0.013, -0.013], [0.013, 0.013]]) dot(0x3a3a44, 0.006, a, b, 0.0312);
    for (const [a, b] of [[-0.014, -0.014], [0, 0], [0.014, 0.014]]) dot(0x3a3a44, 0.006, 0.0312, a, b);
    for (const a of [-1, 1]) for (const b of [-1, 1]) dot(0x3a3a44, 0.006, a * 0.013, b * 0.013, -0.0312), dot(0x3a3a44, 0.006, -0.0312, a * 0.013, b * 0.013);
  },
  xtree(k) {
    k.cyl(0.008, 0.009, 0.02, 0x7a5236, 0, Y - 0.05, 0, { seg: 10 });
    for (const [y, r, h] of [[-0.042, 0.043, 0.045], [-0.016, 0.034, 0.04], [0.009, 0.025, 0.038]]) lathe(k, [[0, 0], [r, 0], [r * 1.02, h * 0.1], [r * 0.45, h * 0.62], [0, h]], 0x2f8a4a, 0, Y + y, 0, 18);
    for (let i = 0; i < 7; i++) k.ball(0.0048, [0xf0605a, 0xffd34a, 0x8ad0f0][i % 3], cos(i * 2.4) * (0.036 - i * 0.0036), Y - 0.032 + i * 0.0095, sin(i * 2.4) * (0.036 - i * 0.0036), seg(8, 6));
    slab(k, 0xf2c14a, star(0.017), 0.01, 0, Y + 0.056, 0, 0.0025);
  },
  letter(k) {
    rbox(k, 0.086, 0.058, 0.014, 0.0055, 0xfff4e0, 0, Y, 0);
    for (const q of [-1, 1]) {
      const s = new THREE.Shape([[-0.038, 0.025], [0, -0.006], [0.038, 0.025]].map(([a, b]) => new THREE.Vector2(a, b)));
      k.add(new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), 0xf2ddb8, 0, Y, q > 0 ? 0.0065 : -0.0085);
      slab(k, 0xe8506a, heart(0.0125), 0.006, 0, Y - 0.003, q * 0.0095, 0.0018);
    }
  },
  pegg(k) {
    const P = [[0, -0.042], [0.02, -0.038], [0.033, -0.02], [0.035, -0.002], [0.029, 0.022], [0.016, 0.039], [0, 0.044]];
    lathe(k, P, 0xffc8dc, 0, Y, 0, 22);
    for (const [y0, y1, a, b, c] of [[-0.02, -0.008, 0.0336, 0.0355, 0x8fd0f0], [0.012, 0.022, 0.0325, 0.0298, 0xffe07a]]) lathe(k, [[a, y0], [b + 0.0004, y1]], c, 0, Y, 0, 22);
  },
};
const TRO = {
  q_trophy: [0xf2c14a, 'seal'], q_tro_silver: [0xd4d8de, 'star', 0x6a9ad8], q_tro_wk4: [0xf5c040, 'star', 0xffd24a], q_tro_wk12: [0xc8b4ff, 'star', 0xfff0a0], q_tro_museum: [0x8fc8e8, 'stone'], q_tro_heart: [0xf2a8b4, 'heart'], q_tro_fish: [0x7cc8de, 'fish'],
  q_tro_garden: [0x9ccf72, 'carrot'], q_tro_hen: [0xf6ead2, 'egg'], q_tro_leaf: [0x7fbf6a, 'leaf'], q_tro_duck: [0xf6d84a, 'duck'],
  q_tro_cook: [0xd8935a, 'pan'], q_tro_camp: [0xf2a050, 'flame'], q_tro_clean: [0x8fd0c0, 'broom'], q_tro_eggfest: [0xf3b6d0, 'pegg'], q_tro_fishfest: [0x5a9ad8, 'rod'], q_tro_cookday: [0xf0c070, 'pot'],
  q_tro_forest: [0xa8d088, 'mush'], q_tro_river: [0x9ab8c8, 'stone'], q_tro_game: [0xc8a0e0, 'dice'], q_tro_friend: [0xf8b8a8, 'letter'], q_tro_xmas: [0xe05a4a, 'xtree'],
};
const cup = (k) => {
  lathe(k, [[0, 0.12], [0.052, 0.12], [0.056, 0.128], [0.05, 0.136], [0.026, 0.146], [0.015, 0.164], [0.024, 0.176], [0.024, 0.182], [0.015, 0.194], [0.03, 0.206], [0.066, 0.224], [0.088, 0.254], [0.098, 0.296], [0.1, 0.33], [0.107, 0.336], [0.107, 0.343], [0.098, 0.346], [0.092, 0.338]], W, 0, 0, 0, 32);
  lathe(k, [[0.092, 0.338], [0.085, 0.318], [0, 0.314]], 0xb8b8b8, 0, 0, 0, 32); // 杯子裡面
  for (const q of [-1, 1]) tube(k, [[q * 0.096, 0.32, 0], [q * 0.128, 0.334, 0], [q * 0.147, 0.312, 0], [q * 0.138, 0.274, 0], [q * 0.108, 0.252, 0], [q * 0.082, 0.248, 0]], 0.0095, W, 24, 8);
  k.add(new THREE.TorusGeometry(0.0945, 0.0045, 6, 36), W, 0, 0.278, 0, { r: [PI / 2, 0, 0] });
};
const stand = (k) => {
  rbox(k, 0.25, 0.06, 0.19, 0.018, 0x7a5236, 0, 0.03, 0);
  rbox(k, 0.185, 0.064, 0.136, 0.018, 0x8f6440, 0, 0.09, 0);
  rbox(k, 0.108, 0.03, 0.008, 0.0036, 0xe6c06a, 0, 0.089, 0.0685);
  rbox(k, 0.094, 0.018, 0.008, 0.0034, 0xfaf0d6, 0, 0.089, 0.071);
};
const beads = (k) => {
  for (let i = 0; i < 12; i++) k.ball(0.0145, [0xff6a6a, 0xffa850, 0xffe05a, 0x74dc74, 0x5ab0ff, 0xa87aff][i % 6], cos((i / 12) * PI * 2) * 0.1025, 0.342, sin((i / 12) * PI * 2) * 0.1025, seg(12, 8));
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
const mat = (key, o) => (MAT[key] ??= markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o })));
const lit = () => (MAT.lit ??= markShared(new THREE.MeshBasicMaterial({ vertexColors: true })));
export function buildDoll(id, g) {
  const put = (geo, m, fix) => {
    const o = new THREE.Mesh(geo, m);
    if (fix) o.userData.noTint = true;
    g.add(o);
  };
  if (TRO[id]) {
    const [c, top, tc] = TRO[id];
    const glow = id === 'q_tro_wk12';
    put(once('tro:cup', cup), mat(`c${c}`, { color: c, metalness: 0.25, roughness: 0.35, ...(glow ? { emissive: 0x6a50c0, emissiveIntensity: 0.35 } : {}) }));
    put(once('tro:stand', stand), mat('w'), true);
    put(once(`tro:${top}${tc ?? ''}`, (k) => TOP[top](k, tc)), mat('w'), true);
    if (glow) put(once('tro:beads', beads), lit(), true);
  } else if (D[id]) {
    const [parts, col] = D[id];
    for (const [n, make] of Object.entries(parts)) {
      if (n === 'lit') put(once(`${id}:lit`, make), lit(), true);
      else put(once(`${id}:${n}`, make), col[n] ? mat(`d${col[n]}`, { color: col[n] }) : mat('w'), !col[n]);
    }
  } else return false;
  g.userData.still = true; // ⚡ 手機上每件合成一塊（furnBatch.js fuseStill）
  return true;
}
