import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🎫 月票家具第一批重做（作者 12/27 16:14「看起來可以優化的」、16:17「先改 可以就一起」；模擬圖 123）
 *   eu_piano 小鋼琴、pass_canopybed 四柱紗帳床、jp_sakura 室內櫻花樹、xm_sleighchair 聖誕雪橇椅
 *   大小、位置、座位都跟以前一樣；⚡ 同一種材質合成一塊、形狀只做一次大家共用
 *   換顏色（只有紗帳床）：棉被和蝴蝶結是 A、抱枕是 B，木頭和紗帳不換
 */
const { PI, sin, cos, abs } = Math;
const TAU = PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GOLD = 0xe0b45c;
const CREAM = 0xfff5e6;
export const lathe = (k, p, c, x = 0, y = 0, z = 0, seg = 12, o = {}) => k.add(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), seg), c, x, y, z, o);
export const rbox = (k, w, h, d, r, c, x, y, z, o = {}) => k.add(new RoundedBoxGeometry(w, h, d, o.q ?? 2, r), c, x, y, z, o);
export const tube = (k, pts, r, c, n = 16, m = 6, closed = false) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p))), closed), n, r, m, closed), c);
/** 用格子點做一片布：f(u 0～1, v 0～1) → [x, y, z] */
export function cloth(k, c, nu, nv, f) {
  const P = [];
  const I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      P.push(...f(i / nu, j / nv));
      if (i < nu && j < nv) ((q) => I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1))(j * (nu + 1) + i);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  k.add(g, c);
}
/** 方方鼓鼓的枕頭 */
export function pillow(k, c, w, h, d, x, y, z, r = [0, 0, 0]) {
  const e = new THREE.SphereGeometry(1, 14, 9);
  const p = e.attributes.position;
  const f = (v) => Math.sign(v) * abs(v) ** 0.6;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w, f(p.getY(i)) * h, p.getZ(i) * d * (1 - 0.5 * abs(p.getX(i) * p.getY(i))));
  e.computeVertexNormals();
  k.add(e, c, x, y, z, { r });
}
export const flower = (k, c, x, y, z, s, r = [0, 0, 0]) => {
  const at = { p: [x, y, z], r };
  for (let a = 0; a < 5; a++) {
    const w = a * 1.2566;
    k.add(new THREE.ConeGeometry(0.052 * s, 0.026 * s, 6, 1, true), c, cos(w) * 0.056 * s, sin(w) * 0.056 * s, 0.006 * s, { r: [PI / 2, 0, 0], at }); // 一瓣＝中間鼓起來的小圓片
  }
  k.ball(0.024 * s, 0xffd977, 0, 0, 0.022 * s, { seg: 5, seg2: 3, at });
};

// ---------- 🎹 小鋼琴（兩格寬，中間在 x 0.4；凳子在 z 0.62） ----------
const BLK = 0x33262a;
const BLK2 = 0x453439;
const LEG = [[0.0, 0], [0.026, 0], [0.03, 0.02], [0.02, 0.05], [0.024, 0.1], [0.036, 0.3], [0.04, 0.44], [0.028, 0.48], [0.044, 0.52], [0.044, 0.6], [0, 0.6]];
const piano = {
  gloss(k) {
    rbox(k, 1.0, 0.94, 0.32, 0.03, BLK, 0.4, 0.57, -0.2);
    rbox(k, 1.08, 0.05, 0.4, 0.022, BLK, 0.4, 1.06, -0.19);
    rbox(k, 1.06, 0.07, 0.4, 0.03, BLK, 0.4, 0.09, -0.19);
    rbox(k, 1.02, 0.085, 0.3, 0.03, BLK, 0.4, 0.635, 0.1); // 鍵盤台
    for (const s of [-1, 1]) {
      rbox(k, 0.055, 0.13, 0.28, 0.022, BLK, 0.4 + s * 0.485, 0.7, 0.1);
      lathe(k, LEG, BLK, 0.4 + s * 0.46, 0, 0.19, 10);
      rbox(k, 0.4, 0.34, 0.02, 0.008, BLK2, 0.4 + s * 0.23, 0.36, -0.035, { q: 1 }); // 下面兩塊門板
    }
    rbox(k, 0.88, 0.2, 0.02, 0.008, BLK2, 0.4, 0.92, -0.035, { q: 1 });
    // 琴凳
    rbox(k, 0.52, 0.055, 0.32, 0.022, BLK, 0.4, 0.385, 0.62);
    for (const x of [-0.21, 0.21]) for (const z of [-0.11, 0.11]) lathe(k, LEG.map(([r, h]) => [r * 0.7, h * 0.62]), BLK, 0.4 + x, 0, 0.62 + z, 7);
  },
  gold(k) {
    for (const s of [-1, 1]) for (const [w, h, x, y] of [[0.36, 0.008, 0, 0.17], [0.36, 0.008, 0, -0.17], [0.008, 0.34, 0.176, 0], [0.008, 0.34, -0.176, 0]]) k.box(w, h, 0.008, GOLD, 0.4 + s * 0.23 + x, 0.36 + y * 0.88, -0.024);
    // 上面板的藤蔓花紋
    for (const s of [-1, 1]) {
      tube(k, [[0.4 + s * 0.05, 0.92, -0.022], [0.4 + s * 0.15, 0.965, -0.022], [0.4 + s * 0.25, 0.89, -0.022], [0.4 + s * 0.35, 0.94, -0.022], [0.4 + s * 0.385, 0.91, -0.022], [0.4 + s * 0.36, 0.895, -0.022]], 0.005, GOLD, 18, 4);
      for (const [x, y, a] of [[0.13, 0.985, 0.6], [0.21, 0.895, -0.7], [0.3, 0.945, 0.7]]) k.ball(0.022, GOLD, 0.4 + s * x, y, -0.022, { s: [1, 0.42, 0.25], r: [0, 0, s * a], seg: 7, seg2: 4 });
      k.ring(0.047, 0.006, GOLD, 0.4 + s * 0.46, 0.5, 0.19, { r: [PI / 2, 0, 0], seg: 12 });
      // 燭台
      tube(k, [[0.4 + s * 0.44, 0.86, -0.03], [0.4 + s * 0.44, 0.835, 0.05], [0.4 + s * 0.44, 0.88, 0.075]], 0.007, GOLD, 8, 5);
      lathe(k, [[0, 0], [0.028, 0.004], [0.032, 0.014], [0.014, 0.018], [0.014, 0.03], [0, 0.03]], GOLD, 0.4 + s * 0.44, 0.88, 0.075, 10);
    }
    for (const x of [-0.06, 0, 0.06]) k.ball(0.022, GOLD, 0.4 + x, 0.085, 0.045, { s: [0.75, 0.3, 1.7], seg: 8, seg2: 5 });
    k.box(1.0, 0.007, 0.007, GOLD, 0.4, 1.03, -0.036);
  },
  matte(k) {
    // 琴鍵：一顆一顆
    for (let i = 0; i < 15; i++) k.box(0.0535, 0.026, 0.2, 0xfffaf0, 0.4 - 0.413 + i * 0.059, 0.69, 0.125);
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box(0.03, 0.03, 0.12, 0x2a2024, 0.4 - 0.413 + (i + 0.5) * 0.059, 0.715, 0.087);
    k.box(0.9, 0.012, 0.014, 0xb8485a, 0.4, 0.705, 0.02); // 絨布條
    // 翻開的琴譜
    for (const s of [-1, 1]) {
      cloth(k, 0xfffaee, 6, 3, (u, v) => [0.4 + s * u * 0.19, 0.735 + v * 0.235 + 0.012 * sin(u * PI), 0.035 - v * 0.05 - 0.018 * sin(u * PI * 0.9) + 0.02]);
      for (let r = 0; r < 3; r++) {
        const y = 0.785 + r * 0.063;
        const z = (yy) => 0.055 - ((yy - 0.735) / 0.235) * 0.05 + 0.002;
        for (const l of [0, 0.012, 0.024]) k.box(0.13, 0.0022, 0.002, 0x9a8a80, 0.4 + s * 0.1, y + l, z(y + l) - 0.012, {});
        for (let i = 0; i < 4; i++) {
          const x = 0.4 + s * 0.1 - 0.05 + i * 0.033;
          const h = ((i * 5 + r * 3 + (s > 0 ? 2 : 0)) % 4) * 0.007;
          k.ball(0.007, 0x33262a, x, y + h, z(y + h) - 0.009, { s: [1.2, 0.85, 0.5], seg: 5, seg2: 3 });
          k.box(0.002, 0.026, 0.002, 0x33262a, x + 0.007, y + h + 0.013, z(y + h) - 0.01);
        }
      }
    }
    k.box(0.44, 0.02, 0.05, BLK, 0.4, 0.735, 0.05);
    // 蠟燭
    for (const s of [-1, 1]) k.cyl(0.011, 0.011, 0.07, 0xfff3dc, 0.4 + s * 0.44, 0.945, 0.075, { seg: 8 });
    // 絨布琴凳：釘扣
    pillow(k, 0xb8485a, 0.25, 0.15, 0.045, 0.4, 0.425, 0.62, [PI / 2, 0, 0]);
    for (const x of [-0.12, 0, 0.12]) for (const z of [-0.05, 0.05]) k.ball(0.011, 0xe8909c, 0.4 + x, 0.462, 0.62 + z, { s: [1, 0.5, 1], seg: 6, seg2: 4 });
    // 琴蓋上：小桌巾、花瓶、節拍器
    rbox(k, 0.34, 0.008, 0.26, 0.004, 0xfff3e4, 0.13, 1.09, -0.19, { q: 1 });
    lathe(k, [[0, 0], [0.035, 0], [0.05, 0.03], [0.045, 0.07], [0.022, 0.1], [0.03, 0.125], [0.022, 0.12]], 0x9cc4d8, 0.13, 1.092, -0.19, 14);
    for (const [x, y, z, c, s] of [[0, 0.21, 0.02, 0xf6a8bc, 0.75], [-0.06, 0.18, 0.02, 0xfff0f4, 0.62], [0.06, 0.18, 0.01, 0xffd3a8, 0.62], [0.01, 0.16, 0.06, 0xf6c0d0, 0.55]]) {
      tube(k, [[0.13, 1.2, -0.19], [0.13 + x * 0.6, 1.2 + (y - 0.1) * 0.6, -0.19 + z * 0.5], [0.13 + x, 1.09 + y, -0.19 + z - 0.01]], 0.004, 0x7fae5a, 5, 4);
      flower(k, c, 0.13 + x, 1.09 + y, -0.19 + z, s, [-0.25, x * 5, 0]);
    }
    for (const a of [-0.8, 0.9]) k.ball(0.035, 0x8fbf6a, 0.13 + sin(a) * 0.05, 1.225, -0.17, { s: [0.45, 1, 0.2], r: [0, 0, -a], seg: 7, seg2: 5 });
    k.add(new THREE.CylinderGeometry(0.022, 0.055, 0.15, 4), 0x9a5a38, 0.72, 1.16, -0.19, { r: [0, PI / 4, 0] });
    k.box(0.05, 0.1, 0.004, 0xfff3dc, 0.72, 1.15, -0.158, { r: [-0.2, 0, 0] });
    k.box(0.005, 0.12, 0.005, GOLD, 0.73, 1.165, -0.148, { r: [-0.2, 0, -0.25] });
  },
  flame: (k) => [-1, 1].forEach((s) => k.ball(0.012, 0xffd27a, 0.4 + s * 0.44, 1.0, 0.075, { s: [0.8, 1.7, 0.8], seg: 7, seg2: 5 })),
};

// ---------- 🛏️ 四柱紗帳床（中心 z -0.3；四根柱子 x ±0.43、z 0.42／-1.02） ----------
const H = 1.85;
const Z0 = -0.3;
const POST = [[-0.43, 0.42], [0.43, 0.42], [-0.43, -1.02], [0.43, -1.02]];
const WOOD = 0xf3e3cc;
const WOOD2 = 0xe2cba8;
/** 一束紗簾：上面散開、中間綁起來、下面又散開 */
function drape(k, x, z) {
  const sx = -Math.sign(x);
  const sz = z > Z0 ? -1 : 1;
  const nu = 24;
  cloth(k, 0xffffff, nu, 8, (u, v) => {
    const y = H - 0.07 - v * (H - 0.13);
    const tie = Math.exp(-(((y - 0.92) / 0.24) ** 2)); // 綁起來的地方
    const spread = y > 0.92 ? 0.05 + 0.17 * ((y - 0.92) / 0.85) ** 1.3 : 0.05 + 0.09 * ((0.92 - y) / 0.8);
    const w = spread * (1 - tie * 0.35);
    const a = u * TAU;
    const f = 1 + 0.2 * sin(a * 6) * (1 - tie * 0.6); // 皺褶
    return [x + sx * (0.045 + w * 0.55) + cos(a) * w * f, y, z + sz * (0.045 + w * 0.55) + sin(a) * w * f];
  });
}
const bed = {
  wood(k) {
    for (const [x, z] of POST) {
      lathe(k, [[0, 0], [0.045, 0], [0.05, 0.03], [0.034, 0.07], [0.04, 0.12], [0.04, 0.3], [0.028, 0.34], [0.044, 0.38], [0.026, 0.43], [0.024, 1.1], [0.028, 1.5], [0.04, 1.54], [0.026, 1.58], [0.026, H], [0, H]], WOOD, x, 0, z, 9);
      lathe(k, [[0, 0], [0.036, 0.002], [0.036, 0.014], [0.014, 0.024], [0.034, 0.055], [0.03, 0.082], [0, 0.1]], GOLD, x, H, z, 9);
    }
    for (const z of [0.42, -1.02]) rbox(k, 0.88, 0.045, 0.045, 0.014, WOOD, 0, H - 0.03, z, { q: 1 });
    for (const x of [-0.43, 0.43]) {
      rbox(k, 0.045, 0.045, 1.46, 0.014, WOOD, x, H - 0.03, Z0, { q: 1 });
      rbox(k, 0.05, 0.15, 1.42, 0.02, WOOD, x, 0.17, Z0, { q: 1 });
    }
    rbox(k, 0.86, 0.19, 0.05, 0.02, WOOD, 0, 0.19, 0.42);
    k.box(0.8, 0.06, 1.38, WOOD2, 0, 0.16, Z0);
    // 床頭板：圓拱＋雕邊
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0);
    s.lineTo(-0.42, 0.5);
    s.bezierCurveTo(-0.3, 0.5, -0.25, 0.74, 0, 0.74);
    s.bezierCurveTo(0.25, 0.74, 0.3, 0.5, 0.42, 0.5);
    s.lineTo(0.42, 0);
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }), WOOD, 0, 0.18, -1.055);
    tube(k, [[-0.41, 0.69, -1.02], [-0.3, 0.715, -1.02], [-0.18, 0.87, -1.02], [0, 0.925, -1.02], [0.18, 0.87, -1.02], [0.3, 0.715, -1.02], [0.41, 0.69, -1.02]], 0.018, WOOD2, 22, 6);
    k.ball(0.036, GOLD, 0, 0.945, -1.015, { s: [1, 1, 0.5], seg: 10, seg2: 7 });
  },
  soft(k) {
    rbox(k, 0.8, 0.13, 1.38, 0.05, 0xfffaf0, 0, 0.255, Z0, { q: 2 });
    // 床頭軟墊
    for (let i = 0; i < 5; i++) rbox(k, 0.142, 0.34 + [0, 0.12, 0.2, 0.12, 0][i], 0.05, 0.024, 0xffe9dc, -0.29 + i * 0.145, 0.49 + [0, 0.06, 0.1, 0.06, 0][i], -1.005, { q: 1 });
    for (const x of [-0.19, 0.19]) pillow(k, 0xffffff, 0.17, 0.12, 0.07, x, 0.42, -0.84, [-0.75, 0, x * 0.3]);
    // 棉被反摺的白邊
    cloth(k, 0xfffaf0, 18, 3, (u, v) => [(u - 0.5) * 0.87, 0.355 - 0.12 * abs(u * 2 - 1) ** 8 + 0.02 * sin(v * PI) + 0.004 * sin(u * 30), -0.46 + v * 0.15]);
    // 上面一圈波浪布邊
    for (const [ax, c, L] of [['x', 0.425, 1], ['x', -1.025, 1], ['z', -0.435, 1], ['z', 0.435, 1]])
      cloth(k, 0xfffaf4, ax === 'x' ? 30 : 40, 2, (u, v) => {
        const n = ax === 'x' ? 5 : 8;
        const s = (ax === 'x' ? 0.86 : 1.44) * (u - 0.5);
        const y = H - 0.03 - v * (0.075 + 0.075 * abs(sin(u * n * PI)) ** 0.8) * L;
        const o = c + Math.sign(ax === 'x' ? c - Z0 : c) * (0.026 + 0.008 * sin(u * n * TAU * 2) * v);
        return ax === 'x' ? [s, y, o] : [o, y, Z0 + s];
      });
  },
  veil(k) {
    for (const [x, z] of POST) drape(k, x, z);
    cloth(k, 0xffffff, 6, 8, (u, v) => [(u - 0.5) * 0.86, H - 0.035 - 0.09 * sin(u * PI) * sin(v * PI), Z0 + (v - 0.5) * 1.44]);
  },
  quiltA(k) {
    // 蓬蓬的格子棉被，兩邊垂下來
    cloth(k, 0xffffff, 36, 20, (u, v) => {
      const s = (u - 0.5) * 1.12;
      const over = Math.max(0, abs(s) - 0.4);
      const puff = 0.024 * abs(sin(u * 6 * PI) * sin(v * 5 * PI)) ** 0.6;
      const end = Math.max(0, v - 0.93) / 0.07;
      const drop = over > 0 ? 0.03 * Math.min(1, over / 0.04) + over * 0.98 : 0;
      return [Math.sign(s) * (Math.min(abs(s), 0.4) + Math.min(0.03, over * 0.7) + (over ? puff : 0)), 0.345 - drop - end * 0.12 + (over ? 0 : puff), -0.33 + Math.min(v, 0.95) * 0.735 + (end ? 0.012 : 0)];
    });
    for (const [x, z] of POST) {
      // 綁紗簾的緞帶＋蝴蝶結
      const X = x * 0.86;
      const Z = z + (z > Z0 ? -0.075 : 0.075);
      k.ring(0.048, 0.013, 0xffffff, X, 0.92, Z, { r: [PI / 2, 0, 0], seg: 14 });
      const f = z > Z0 ? 1 : -1;
      for (const s of [-1, 1]) {
        k.ball(0.042, 0xffffff, X + s * 0.045, 0.925, Z + f * 0.05, { s: [1, 0.66, 0.4], r: [0, 0, s * 0.35], seg: 9, seg2: 6 });
        k.add(new THREE.ConeGeometry(0.024, 0.13, 4), 0xffffff, X + s * 0.026, 0.86, Z + f * 0.05, { r: [0, 0, s * 0.25], s: [1, 1, 0.3] });
      }
      k.ball(0.017, 0xffffff, X, 0.925, Z + f * 0.062, { seg: 7, seg2: 5 });
    }
  },
  cushB(k) {
    // 愛心抱枕
    const s = new THREE.Shape();
    s.moveTo(0, -0.085);
    s.bezierCurveTo(-0.05, -0.045, -0.105, -0.005, -0.095, 0.04);
    s.bezierCurveTo(-0.085, 0.085, -0.025, 0.09, 0, 0.05);
    s.bezierCurveTo(0.025, 0.09, 0.085, 0.085, 0.095, 0.04);
    s.bezierCurveTo(0.105, -0.005, 0.05, -0.045, 0, -0.085);
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.024, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 }), 0xffffff, 0, 0.455, -0.73, { r: [-0.55, 0, 0] });
  },
  flame(k) {
    for (let i = 0; i < 11; i++) k.ball(0.012, 0xffe2a0, -0.38 + i * 0.076, H - 0.1 - 0.035 * abs(sin(((i + 0.5) / 11) * 3 * PI)), 0.462, { seg: 7, seg2: 5 });
  },
};

// ---------- 🌸 室內櫻花樹 ----------
const PK = [0xffc9dc, 0xffb3cf, 0xffdce8, 0xf79fc2, 0xffe9f1];
const BARK = 0x6a4636;
const TIPS = [[0.34, 1.38, 0.12], [-0.36, 1.32, 0.02], [0.08, 1.3, 0.34], [-0.06, 1.42, -0.32], [0.05, 1.6, 0]];
const BLOB = [[0, 1.6, 0, 0.27], [0.33, 1.42, 0.1, 0.23], [-0.34, 1.38, 0.02, 0.24], [0.08, 1.34, 0.32, 0.21], [-0.08, 1.46, -0.3, 0.22], [0.2, 1.68, -0.1, 0.19], [-0.2, 1.65, 0.12, 0.2], [-0.42, 1.2, 0.12, 0.13], [0.46, 1.26, 0.04, 0.14], [0.24, 1.3, -0.24, 0.17], [-0.2, 1.3, 0.24, 0.16]];
const tree = {
  base(k) {
    lathe(k, [[0, 0.02], [0.17, 0.02], [0.2, 0.0], [0.23, 0.03], [0.285, 0.1], [0.3, 0.17], [0.285, 0.21], [0.3, 0.225], [0.3, 0.245], [0.27, 0.245], [0.26, 0.2], [0, 0.2]], 0x5f86a8, 0, 0, 0, 20);
    for (let i = 0; i < 16; i++) k.ball(0.021, 0xf3f7fa, sin((i / 16) * TAU) * 0.292, 0.14 + (i % 2) * 0.028, cos((i / 16) * TAU) * 0.292, { s: [1, 0.6, 1], seg: 6, seg2: 4 }); // 盆子上的小花點
    k.ball(0.265, 0x8fb86a, 0, 0.195, 0, { s: [1, 0.26, 1], seg: 16, seg2: 6 });
    for (const [x, z, s, c] of [[0.17, 0.12, 0.05, 0xb8b4ac], [0.21, 0.04, 0.035, 0xd0ccc2], [-0.18, 0.1, 0.04, 0xc4bfb4]]) k.ball(s, c, x, 0.235, z, { s: [1.2, 0.7, 1], seg: 8, seg2: 6 });
    tube(k, [[0.0, 0.2, 0], [0.07, 0.5, 0.02], [-0.04, 0.82, 0], [0.03, 1.12, 0], [0.02, 1.5, 0]], 0.052, BARK, 18, 8);
    for (const a of [0.4, 2.3, 4.4]) tube(k, [[0, 0.32, 0], [sin(a) * 0.07, 0.24, cos(a) * 0.07], [sin(a) * 0.15, 0.225, cos(a) * 0.15]], 0.026, BARK, 6, 6);
    for (const [x, y, z] of TIPS) tube(k, [[0, 0.88, 0], [x * 0.45, 1.05, z * 0.45], [x, y, z]], 0.024, BARK, 9, 6);
    k.cyl(0.004, 0.004, 0.2, BARK, 0.4, 1.06, 0.13, { seg: 5 });
    tube(k, [[0.0, 0.98, 0.0], [0.25, 1.13, 0.09], [0.42, 1.16, 0.14]], 0.014, BARK, 8, 5);
    k.cyl(0.03, 0.03, 0.012, 0x4a3228, 0.4, 0.965, 0.13, { seg: 10 });
    k.cyl(0.03, 0.03, 0.012, 0x4a3228, 0.4, 0.84, 0.13, { seg: 10 });
    for (let i = 0; i < 12; i++) k.ball(0.028, PK[i % 5], sin(i * 2.4) * (0.1 + (i % 4) * 0.045), 0.262 - (i % 4) * 0.007, cos(i * 2.4) * (0.1 + (i % 4) * 0.045), { s: [1, 0.15, 0.65], r: [0, i, 0], seg: 6, seg2: 4 });
  },
  crown(k) {
    BLOB.forEach(([x, y, z, r], i) => k.ball(r, PK[i % 5], x, y, z, { s: [1, 0.84, 1], seg: 12, seg2: 7 }));
    // 小花團：邊邊蓬蓬的，不會像一顆一顆球
    BLOB.forEach(([bx, by, bz, r], b) => {
      const spot = (i, m) => {
        const a = i * 2.4 + b * 1.3 + m;
        const h = -0.6 + ((i * 7 + b * 3 + m * 5) % 13) * 0.12;
        const q = Math.sqrt(Math.max(0, 1 - h * h));
        const p = [bx + sin(a) * q * r, by + h * r * 0.84, bz + cos(a) * q * r];
        return BLOB.some(([x, y, z, R], j) => j !== b && (p[0] - x) ** 2 + ((p[1] - y) / 0.84) ** 2 + (p[2] - z) ** 2 < (R * 0.95) ** 2) ? null : { p, a, h };
      };
      for (let i = 0; i < 5; i++) {
        const o = spot(i, 1);
        if (o) k.ball(0.062 + ((i + b) % 3) * 0.014, PK[(b + i) % 5], ...o.p, { s: [1, 0.85, 1], seg: 7, seg2: 5 });
      }
      for (let i = 0; i < 11; i++) {
        const o = spot(i, 0);
        if (o) flower(k, PK[[4, 2, 0, 4, 1][(b + i) % 5]], bx + (o.p[0] - bx) * 1.04, by + (o.p[1] - by) * 1.04, bz + (o.p[2] - bz) * 1.04, 0.52 + ((i * 3) % 4) * 0.08, [-Math.asin(Math.max(-1, Math.min(1, o.h))) * 0.9, o.a, 0]);
      }
    });
  },
  flame: (k) => k.ball(0.055, 0xffd9a8, 0.4, 0.902, 0.13, { s: [1, 1.05, 1], seg: 12, seg2: 8 }),
};

// ---------- 🛷 聖誕雪橇椅（兩格寬，中間在 x 0.4；坐墊高 0.28） ----------
const RED = 0xc53a35;
const RED2 = 0xa92c2c;
/** 雪橇側面：left 高、中間低、右邊（車頭）往前捲 */
const hull = (mid, l, r) => {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0.13);
  s.lineTo(0.42, 0.13);
  s.bezierCurveTo(0.6, 0.14, 0.64, 0.3, 0.66, r);
  s.bezierCurveTo(0.56, r + 0.01, 0.52, mid + 0.02, 0.36, mid);
  s.lineTo(-0.32, mid);
  s.bezierCurveTo(-0.5, mid + 0.01, -0.52, l, -0.64, l);
  s.bezierCurveTo(-0.62, 0.3, -0.62, 0.15, -0.5, 0.13);
  return s;
};
const ex = (d) => ({ depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });
const edge = (mid, l, r) => [[-0.64, l], [-0.55, l * 0.55 + mid * 0.45], [-0.42, mid + 0.02], [-0.3, mid], [0, mid], [0.34, mid], [0.48, mid + 0.04], [0.57, r * 0.6 + mid * 0.4], [0.66, r]];
const sleigh = {
  body(k) {
    k.add(new THREE.ExtrudeGeometry(hull(0.255, 0.5, 0.46), ex(0.03)), RED, 0.4, 0, 0.2);
    k.add(new THREE.ExtrudeGeometry(hull(0.6, 0.66, 0.5), ex(0.04)), RED, 0.4, 0, -0.27);
    k.box(1.0, 0.03, 0.44, RED2, 0.4, 0.14, -0.02);
    // 兩頭的弧形板
    const end = (pts) => cloth(k, RED2, 10, 2, (u, v) => {
      const p = new THREE.SplineCurve(pts.map((q) => new THREE.Vector2(...q))).getPoint(u);
      return [0.4 + p.x, p.y, -0.24 + v * 0.45];
    });
    end([[-0.47, 0.14], [-0.59, 0.2], [-0.625, 0.36], [-0.64, 0.56]]);
    end([[0.41, 0.14], [0.56, 0.2], [0.625, 0.32], [0.655, 0.47]]);
    // 坐墊、靠背：一格一格鼓起來
    for (const s of [-1, 1]) {
      rbox(k, 0.49, 0.1, 0.38, 0.045, CREAM, 0.4 + s * 0.25, 0.235, -0.01, { q: 2 });
      for (let i = 0; i < 3; i++) {
        rbox(k, 0.165, 0.29, 0.07, 0.034, CREAM, 0.4 + s * (0.085 + i * 0.165), 0.42, -0.2, { q: 1 });
        k.ball(0.011, GOLD, 0.4 + s * (0.085 + i * 0.165), 0.44, -0.163, { seg: 6, seg2: 4 });
      }
    }
    // 毛毯、抱枕、禮物
    cloth(k, 0x3f7f58, 12, 9, (u, v) => {
      const x = 0.4 - 0.46 + u * 0.25;
      const w = v * 0.62;
      return w < 0.36 ? [x, 0.297 + 0.004 * sin(u * 20), -0.14 + w * 1.11] : [x, 0.295 - (w - 0.36), 0.262 + 0.004 * sin(u * 16)];
    });
    for (let i = 0; i < 9; i++) k.cyl(0.004, 0.007, 0.035, 0xfff3dc, 0.4 - 0.455 + i * 0.03, 0.02, 0.262, { seg: 4 });
    for (const v of [0.075, 0.13]) k.box(0.25, 0.012, 0.004, 0xfff3dc, 0.4 - 0.335, v, 0.268);
    pillow(k, 0x3f7f58, 0.1, 0.1, 0.045, 0.4 + 0.42, 0.37, -0.12, [-0.3, -0.35, 0.15]);
    // 松枝花圈邊
    for (let i = 0; i < 34; i++) {
      const u = i / 33;
      const x = -0.56 + u * 1.12;
      const y = 0.612 + 0.035 * abs(sin(u * 3 * PI)) * -1 + (abs(x) > 0.42 ? 0.015 : 0);
      for (const q of [-1, 1]) k.add(new THREE.ConeGeometry(0.02, 0.085, 4), [0x2f7a45, 0x3f8f55, 0x276b3b][(i + (q > 0 ? 1 : 0)) % 3], 0.4 + x, y + 0.012, -0.215 + q * 0.018, { r: [q * 0.9, 0, 0.7 * (i % 2 ? 1 : -1)] });
    }
    for (let i = 0; i < 4; i++) for (const [dx, dy] of [[0, 0], [0.022, 0.012], [0.006, 0.027]]) k.ball(0.014, 0xd8433a, 0.4 - 0.42 + i * 0.28 + dx, 0.6 + dy, -0.18, { seg: 7, seg2: 5 });
    // 中間的蝴蝶結
    for (const s of [-1, 1]) {
      k.ball(0.055, 0xe8574c, 0.4 + s * 0.058, 0.63, -0.17, { s: [1, 0.68, 0.45], r: [0, 0, s * 0.35], seg: 10, seg2: 7 });
      k.add(new THREE.ConeGeometry(0.03, 0.14, 4), 0xd8433a, 0.4 + s * 0.035, 0.555, -0.165, { r: [0, 0, s * 0.3], s: [1, 1, 0.3] });
    }
    k.ball(0.022, 0xf07a6a, 0.4, 0.63, -0.15, { seg: 8, seg2: 6 });
  },
  gold(k) {
    for (const [z, a] of [[0.222, [0.27, 0.51, 0.47]], [-0.25, [0.615, 0.67, 0.51]]]) tube(k, edge(...a).map(([x, y]) => [0.4 + x, y, z]), 0.014, GOLD, 26, 6);
    // 滑軌：前面捲一大圈
    for (const z of [-0.17, 0.19]) {
      tube(k, [[-0.68, 0.05, 0], [-0.6, 0.022, 0], [-0.2, 0.02, 0], [0.35, 0.02, 0], [0.62, 0.045, 0], [0.76, 0.14, 0], [0.79, 0.27, 0], [0.73, 0.36, 0], [0.65, 0.34, 0], [0.645, 0.27, 0], [0.69, 0.255, 0]].map(([x, y]) => [0.4 + x, y, z]), 0.016, GOLD, 44, 6);
      for (const x of [-0.4, 0.0, 0.38]) tube(k, [[0.4 + x - 0.05, 0.022, z], [0.4 + x, 0.09, z], [0.4 + x + 0.01, 0.14, z]], 0.011, GOLD, 6, 5);
    }
    // 側面的雪花、鈴鐺
    for (const [x, y, s] of [[0.52, 0.255, 1], [0.12, 0.19, 0.7], [0.3, 0.2, 0.7], [-0.52, 0.29, 1]]) for (let i = 0; i < 3; i++) k.box(0.085 * s, 0.008, 0.006, 0xffe9b0, 0.4 + x, y, 0.246, { r: [0, 0, (i * PI) / 3 + PI / 6] });
    for (const s of [-1, 1]) k.ball(0.026, GOLD, 0.4 + s * 0.035, 0.47, -0.155, { seg: 9, seg2: 7 });
  },
};
const PARTS = { eu_piano: piano, pass_canopybed: bed, jp_sakura: tree, xm_sleighchair: sleigh };

let MT = null;
const mats = () => {
  const M = (o) => markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o }));
  const D = { side: THREE.DoubleSide };
  const flame = markShared(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const gold = M({ metalness: 0.35, roughness: 0.35 });
  return {
    gloss: M({ roughness: 0.28 }), gold, matte: M(D), flame, wood: M({ roughness: 0.6 }), soft: M({ ...D, roughness: 0.95 }),
    veil: M({ ...D, transparent: true, opacity: 0.62, depthWrite: false, roughness: 1, emissive: 0xfff4ea, emissiveIntensity: 0.12 }),
    quiltA: M({ ...D, color: 0xc4b0e6, roughness: 0.95 }), cushB: M({ color: 0xf2a9bd, roughness: 0.95 }),
    base: M(), crown: M({ emissive: 0x7a4258, emissiveIntensity: 0.4 }), body: M(D),
  };
};
const GEO = {};
const PETALS = 14;
export function buildPass2(id, g) {
  const P = PARTS[id];
  if (!P) return false;
  MT ??= mats();
  for (const key of Object.keys(P)) {
    const n = `${id}:${key}`;
    if (!GEO[n]) {
      const k = kit();
      P[key](k);
      GEO[n] = markShared(k.geo());
    }
    const m = new THREE.Mesh(GEO[n], MT[key]);
    if (key !== 'quiltA' && key !== 'cushB') m.userData.noTint = true;
    if (key === 'veil') m.renderOrder = 2;
    g.add(m);
  }
  if (id === 'jp_sakura') {
    // 花瓣一直慢慢飄下來（一次畫完）
    if (!GEO.petal) {
      const k = kit();
      k.ball(0.026, 0xffc4da, 0, 0, 0, { s: [1, 0.14, 0.65], seg: 6, seg2: 4 });
      GEO.petal = markShared(k.geo());
    }
    const fall = new THREE.InstancedMesh(GEO.petal, MT.crown, PETALS);
    fall.frustumCulled = false;
    fall.userData.noTint = true;
    g.add(fall);
    const o = new THREE.Object3D();
    g.userData.tick = (_dt, t) => {
      for (let i = 0; i < PETALS; i++) {
        const f = (t * (0.12 + (i % 4) * 0.02) + i / PETALS) % 1;
        const a = i * 2.4;
        const r = 0.2 + ((i * 5) % 7) * 0.05;
        o.position.set(sin(a) * r + sin(t * 1.1 + i) * 0.07, 1.25 * (1 - f) + 0.03, cos(a) * r + cos(t * 0.9 + i) * 0.07);
        o.rotation.set(t * 1.5 + i, t + i * 2, sin(t + i));
        o.scale.setScalar(Math.min(1, (1 - f) * 12));
        o.updateMatrix();
        fall.setMatrixAt(i, o.matrix);
      }
      fall.instanceMatrix.needsUpdate = true;
    };
    g.userData.tick(0, 0);
  }
  return true;
}
