import * as THREE from 'three';
import { rbox } from './furnitureSoft.js';
import { brickGeo } from './furnitureKitchen.js';
import { slab } from './furnitureDolls.js';
import { buildParts } from './furnitureTables.js';
import { W, DIM, GOLD, E, dec, ringRect, heartS } from './furnitureDecor.js';

/**
 * 🧱 其他家具優化第 3 批（作者 12/28 10:36「IJK接續」）：I 隔間牆 8 種
 *   ⚡ 迷宮一次會排 360 片 → 最常排的原木牆 600 面、其他 1,500 面以下；左右剛好一格寬，接起來沒有縫；前後兩面都好看
 *   高度、門洞寬度、可以換的顏色都跟以前一樣
 */
const { PI } = Math;
const T = {};
/** 兩面都做 */
const both = (f) => {
  for (const s of [1, -1]) f(s, { at: { p: [0, 0, E], r: [0, s > 0 ? 0 : PI, 0] } });
};
/** 薄薄一圈方框（角不磨圓，面數少） */
const rim = (k, c, w, h, t, d, x, y, z, o) => k.add(new THREE.ExtrudeGeometry(ringRect(w, h, t, 0.004), { depth: d, bevelEnabled: false, curveSegments: 1 }), c, x, y, z, o);
T.wall_log = [{
  base(k) {
    const C = [0xa8764a, 0x96663c, 0x9e6e44, 0x8f6038];
    for (let i = 0; i < 7; i++) {
      const y = 0.088 + i * 0.165;
      k.add(new THREE.CylinderGeometry(0.0865, 0.0865, 0.82, 10, 1, true), C[(i * 3) % 4], 0, y, E, { r: [0, 0, PI / 2] });
      for (const s of [-1, 1]) {
        k.add(new THREE.CircleGeometry(0.0865, 10), 0xe0b888, s * 0.41, y, E, { r: [0, (s * PI) / 2, 0] }); // 兩頭的年輪
        k.add(new THREE.RingGeometry(0.04, 0.05, 10), 0xc0905e, s * 0.4108, y, E, { r: [0, (s * PI) / 2, 0] });
      }
    }
    both((s, o) => {
      for (const [x, i] of [[-0.21, 1], [0.24, 3], [-0.05, 5]]) k.add(new THREE.CircleGeometry(0.02, 8), 0x7a4e2c, x, 0.088 + i * 0.165, 0.0872, { s: [1.5, 0.8, 1], ...o }); // 木節
    });
  },
}];
T.wall_plank = [{
  white(k) {
    for (let i = 0; i < 5; i++) k.add(brickGeo(0.1595, 1.86, 0.07), [W, 0xf2f2f2, 0xfafafa][i % 3], -0.32 + i * 0.16, 0.94, E);
  },
  trim(k) {
    rbox(k, 0.82, 0.05, 0.1, 0.01, W, 0, 1.905, E);
    k.box(0.8, 0.03, 0.084, DIM, 0, 1.866, E);
    rbox(k, 0.81, 0.13, 0.086, 0.01, W, 0, 0.065, E);
    rbox(k, 0.808, 0.035, 0.084, 0.008, W, 0, 0.8, E);
  },
}, { white: 0xf6eedd, trim: 0xded0b4 }];
T.wall_low = [{
  panel(k) {
    k.box(0.8, 0.84, 0.076, DIM, 0, 0.425, E);
    both((s, o) => {
      for (const x of [-0.195, 0.195]) {
        k.add(new THREE.ExtrudeGeometry(ringRect(0.385, 0.62, 0.05, 0.004), { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 1 }), W, x, 0.5, 0.038, o);
        rbox(k, 0.22, 0.45, 0.01, 0.004, W, x, 0.5, 0.041, o);
      }
    });
  },
  cap(k) {
    rbox(k, 0.84, 0.05, 0.16, 0.014, W, 0, 0.884, E);
    k.box(0.81, 0.022, 0.124, DIM, 0, 0.852, E);
    rbox(k, 0.812, 0.13, 0.108, 0.01, W, 0, 0.065, E);
  },
}, { panel: 0xd8b888, cap: 0x9a6a42 }];
T.wall_door = [{
  frame(k) {
    const s = new THREE.Shape(); // 門洞上面兩個角圓圓的
    s.moveTo(-0.4, 0);
    s.lineTo(-0.27, 0).lineTo(-0.27, 1.46).quadraticCurveTo(-0.27, 1.595, -0.13, 1.595).lineTo(0.13, 1.595).quadraticCurveTo(0.27, 1.595, 0.27, 1.46).lineTo(0.27, 0);
    s.lineTo(0.4, 0).lineTo(0.4, 1.9).lineTo(-0.4, 1.9).closePath();
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 5 }), W, 0, 0, E - 0.035);
  },
  dark(k) {
    rbox(k, 0.82, 0.045, 0.1, 0.01, W, 0, 1.9, E);
    for (const x of [-0.335, 0.335]) rbox(k, 0.134, 0.13, 0.092, 0.01, W, x, 0.065, E);
    both((q, o) => { // 門框一圈線條、上面一顆小愛心
      const P = (w, h, r, S) => {
        const t = new S();
        t.moveTo(-w, 0.13);
        t.lineTo(-w, h - r).quadraticCurveTo(-w, h, -w + r, h).lineTo(w - r, h).quadraticCurveTo(w, h, w, h - r).lineTo(w, 0.13);
        return t;
      };
      const a = P(0.31, 1.635, 0.14, THREE.Shape);
      const b = P(0.27, 1.595, 0.135, THREE.Path).getPoints(5).reverse();
      for (const p of b) a.lineTo(p.x, p.y);
      a.closePath();
      k.add(new THREE.ExtrudeGeometry(a, { depth: 0.01, bevelEnabled: false, curveSegments: 5 }), W, 0, 0, 0.034, o);
      slab(k, W, heartS(0.04), 0.012, 0, 1.755, 0.036, 0.003, o);
    });
  },
}, { frame: 0xc09a6c, dark: 0x7e5436 }];
T.wall_glass = [{
  base(k) {
    const F = 0x8a5e3e;
    const D = 0x6e482e;
    k.box(0.8, 0.44, 0.056, F, 0, 0.29, E);
    rbox(k, 0.81, 0.1, 0.08, 0.008, D, 0, 0.05, E);
    rbox(k, 0.82, 0.04, 0.13, 0.012, D, 0, 0.525, E); // 窗台
    rbox(k, 0.82, 0.07, 0.09, 0.01, D, 0, 1.87, E);
    for (const x of [-0.373, 0, 0.373]) rbox(k, x ? 0.055 : 0.04, 1.32, 0.07, 0.008, F, x, 1.19, E);
    k.box(0.75, 0.034, 0.056, F, 0, 1.2, E);
    both((s, o) => {
      for (const x of [-0.2, 0.2]) {
        rim(k, D, 0.35, 0.33, 0.028, 0.012, x, 0.305, 0.026, o);
        for (const q of [-1, 1]) k.box(0.4, 0.022, 0.008, D, x, 0.305, 0.031 + q * 0.001, { r: [0, 0, q * 0.74], ...o });
      }
    });
  },
  gem: (k) => k.box(0.74, 1.31, 0.014, 0xcfeeff, 0, 1.19, E),
}, { gem: 0.3 }];
T.jp_lattice = [{
  base(k) {
    const wd = 0x5a3a26;
    k.box(0.8, 0.62, 0.05, 0x7e563a, 0, 0.36, E);
    rbox(k, 0.81, 0.07, 0.076, 0.008, wd, 0, 0.035, E);
    rbox(k, 0.82, 0.05, 0.096, 0.01, wd, 0, 0.7, E);
    rbox(k, 0.82, 0.06, 0.084, 0.01, wd, 0, 1.895, E);
    for (const x of [-0.386, 0.386]) rbox(k, 0.03, 1.16, 0.064, 0.008, wd, x, 1.3, E);
    for (let i = 1; i < 8; i++) k.box(0.018, 1.15, 0.034, wd, -0.386 + i * 0.0965, 1.295, E);
    for (const y of [0.83, 0.88, 1.295, 1.71, 1.76]) k.box(0.76, 0.012, 0.038, wd, 0, y, E);
    both((s, o) => {
      for (const x of [-0.2, 0, 0.2]) k.box(0.006, 0.6, 0.004, wd, x, 0.37, 0.026, o);
    });
  },
  gem: (k) => k.box(0.75, 1.14, 0.008, 0xf6ecd2, 0, 1.295, E),
}, { gem: 0.55 }];
T.eu_arch = [{
  base(k) {
    const w = 0xf6f1e6;
    const c = 0xe2d8c6;
    const s = new THREE.Shape();
    s.moveTo(-0.4, 0);
    s.lineTo(-0.262, 0).lineTo(-0.262, 1.45);
    s.absellipse(0, 1.45, 0.262, 0.235, PI, 0, true);
    s.lineTo(0.262, 0).lineTo(0.4, 0).lineTo(0.4, 1.9).lineTo(-0.4, 1.9).closePath();
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 9 }), w, 0, 0, E - 0.05);
    rbox(k, 0.82, 0.045, 0.15, 0.012, c, 0, 1.9, E);
    k.box(0.8, 0.022, 0.126, w, 0, 1.868, E);
    for (const x of [-0.331, 0.331]) {
      rbox(k, 0.168, 0.09, 0.15, 0.012, c, x, 0.045, E);
      k.box(0.152, 0.03, 0.13, w, x, 0.104, E);
      rbox(k, 0.16, 0.036, 0.138, 0.01, c, x, 1.44, E); // 柱頭
      both((q, o) => rim(k, c, 0.086, 1.16, 0.008, 0.005, x, 0.78, 0.05, o));
    }
    both((q, o) => {
      const a = new THREE.Shape();
      a.absellipse(0, 0, 0.302, 0.275, 0, PI, false);
      a.absellipse(0, 0, 0.262, 0.235, PI, 0, true);
      k.add(new THREE.ExtrudeGeometry(a, { depth: 0.012, bevelEnabled: false, curveSegments: 9 }), c, 0, 1.455, 0.049, o);
      k.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.028, 0], [0.028, 0], [0.042, 0.1], [-0.042, 0.1]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.022, bevelEnabled: false }), w, 0, 1.668, 0.05, o); // 拱心石
    });
  },
}];
T.eu_french = [{
  base(k) {
    const w = 0xfaf6ee;
    const c = 0xe6ddcd;
    for (const x of [-0.373, 0.373]) rbox(k, 0.054, 1.6, 0.076, 0.01, w, x, 0.8, E);
    for (const x of [-0.026, 0.026]) k.box(0.046, 1.56, 0.052, x < 0 ? w : 0xf4efe6, x, 0.82, E);
    for (const [y, h, d] of [[0.04, 0.08, 0.084], [1.6, 0.05, 0.08]]) rbox(k, 0.8, h, d, 0.01, w, 0, y, E);
    k.box(0.7, 0.2, 0.034, w, 0, 0.17, E);
    for (const y of [0.29, 0.72, 1.15]) k.box(0.7, y < 0.3 ? 0.036 : 0.022, 0.04, w, 0, y, E);
    for (const x of [-0.2, 0.2]) k.box(0.018, 1.3, 0.032, w, x, 0.93, E);
    const a = new THREE.Shape();
    a.absarc(0, 0, 0.4, 0, PI, false);
    a.absarc(0, 0, 0.35, PI, 0, true);
    k.add(new THREE.ExtrudeGeometry(a, { depth: 0.07, bevelEnabled: false, curveSegments: 12 }), w, 0, 1.61, E - 0.035);
    const b = new THREE.Shape();
    b.absarc(0, 0, 0.13, 0, PI, false);
    b.absarc(0, 0, 0.108, PI, 0, true);
    k.add(new THREE.ExtrudeGeometry(b, { depth: 0.034, bevelEnabled: false, curveSegments: 8 }), w, 0, 1.61, E - 0.017);
    for (const t of [PI / 4, PI / 2, (3 * PI) / 4]) k.box(0.236, 0.02, 0.032, w, Math.cos(t) * 0.238, 1.61 + Math.sin(t) * 0.238, E, { r: [0, 0, t] });
    both((s, o) => {
      for (const x of [-0.2, 0.2]) dec(k, c, ringRect(0.27, 0.13, 0.008, 0.01), x, 0.17, 0.0178, { n: 2, ...o, r: [0, 0, 0] });
      for (const x of [-0.026, 0.026]) {
        rbox(k, 0.016, 0.1, 0.006, 0.003, GOLD, x, 0.83, 0.028, o);
        rbox(k, 0.05, 0.011, 0.012, 0.004, GOLD, x + Math.sign(x) * 0.02, 0.84, 0.04, o);
      }
    });
  },
  gem(k) {
    k.box(0.7, 1.28, 0.012, 0xcfeeff, 0, 0.93, E);
    k.add(new THREE.CylinderGeometry(0.355, 0.355, 0.012, 20, 1, false, PI / 2, PI), 0xcfeeff, 0, 1.61, E, { r: [PI / 2, 0, 0] });
  },
}, { gem: 0.3 }];
export const buildWall = (id, g) => buildParts(T, id, g) && (g.userData.flat = true);
