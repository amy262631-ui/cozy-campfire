import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe, rbox as rbox0, tube as tube0, cloth } from './furniturePass2.js';

/**
 * 🛋️ 一般大件家具優化第 1 批「軟的」（作者 12/28 09:01「可」）
 *   bed 睡鋪、sofa 雙人小沙發、eu_sofa 絨布長沙發、eu_armchair 絨布扶手椅、jp_futon 日式被褥、bigbear 大熊抱枕、beanbag 懶骨頭
 *   大小、位置、坐的高度、可以換的顏色都跟以前一樣；⚡ 同一個顏色合成一塊、形狀和材質大家共用
 */
const { PI, sin, cos, abs, sign } = Math;
const W = 0xffffff;
const SEAM = 0xd2d2d2; // 會換色的部分：縫線、釦子＝同色深一點
const WOOD = 0x8a6a4a;
const GOLD = 0xc8a050;
// ⚡ 作者 12/28 09:12「都要不卡頓」：圓角、圓球、管子用看不出差別的最少面數
export const rbox = (k, w, h, d, r, c, x, y, z, o = {}) => rbox0(k, w, h, d, r, c, x, y, z, { ...o, q: r >= 0.045 ? 3 : r >= 0.018 ? 2 : 1 });
export const tube = (k, p, r, c, n = 16, m = 6, closed = false) => tube0(k, p, r, c, Math.max(p.length > 2 ? 5 : 1, Math.round(n * 0.65)), Math.min(m, r < 0.006 ? 3 : r < 0.012 ? 5 : 6), closed);
export const seg = (a, b) => ({ seg: Math.max(6, Math.round(a * 0.75)), seg2: Math.max(4, Math.round(b * 0.75)) });

/** 鼓鼓的墊子：寬高深、e 越小越方 */
export function puff(k, c, w, h, d, x, y, z, o = {}) {
  const e = o.e ?? 0.42;
  let g = new THREE.SphereGeometry(1, o.a ?? 20, o.b ?? 10);
  const p = g.attributes.position;
  const f = (v, q) => sign(v) * abs(v) ** q;
  for (let i = 0; i < p.count; i++) {
    const [X, Y, Z] = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setXYZ(i, (f(X, e) * w) / 2, (f(Y, o.ey ?? 0.7) * h) / 2, (f(Z, e) * d) / 2);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  k.add(g, c, x, y, z, o);
}
/** 蓋在床上的被子：左右和腳那頭垂下來；a～b 只畫其中一段（條紋、反摺） */
function quilt(k, c, { hw, z0, z1, top, drop, r = 0.05, quilted = 0, wave = 0.008 }, { a = z0, b = 9, lift = 0, foot = true, nu = 36, nv = 20 } = {}) {
  const L = drop - r + (PI / 2) * r; // 轉彎＋垂下來的長度
  const path = (s, flat) => {
    if (s <= flat) return [s, 0];
    const q = s - flat;
    const arc = (PI / 2) * r;
    if (q < arc) return [flat + sin(q / r) * r, r - cos(q / r) * r];
    return [flat + r, r + q - arc];
  };
  const zEnd = z1 - r + (foot ? L : 0);
  const [za, zb] = [a, Math.min(b, zEnd)];
  cloth(k, c, nu, nv, (u, v) => {
    const sx = (u * 2 - 1) * (hw - r + L);
    const [px, dx] = path(abs(sx), hw - r);
    const s = zb + (za - zb) * v;
    const [pz, dz] = path(s - z0, z1 - r - z0);
    const d = Math.min(drop, Math.hypot(dx, dz));
    const f = d / drop;
    const puffy = quilted * abs(sin((px / hw) * PI * 1.5 + PI / 2) * sin(((s - z0) / 0.26) * PI)) ** 0.5 * (1 - f);
    const w = wave * f * (1 + sin(sx * 9 + s * 31));
    return [sign(sx) * (px + (dx > 0 ? w + lift : 0)), top - d + lift * (1 - f) + puffy, z0 + pz + (dz > 0 ? wave * f * (1 + sin(sx * 26)) + lift : 0)];
  });
}
/** 有弧度的板子（床頭、沙發背），上緣 f(x) */
export function board(k, c, x0, x1, y0, f, d, x, z, o = {}) {
  const s = new THREE.Shape();
  const b = o.b ?? 0.018;
  s.moveTo(x0 + b, y0 + b);
  s.lineTo(x1 - b, y0 + b);
  const n = o.n ?? 20;
  for (let i = 0; i <= n; i++) {
    const X = x1 - b + (x0 - x1 + 2 * b) * (i / n);
    s.lineTo(X, f(X) - b);
  }
  let g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
  g.deleteAttribute('uv');
  k.add(g, c, x, 0, z - d / 2 + b, o);
}
const leg = (k, x, z, h, c, s = 1) => lathe(k, [[0, 0], [0.013 * s, 0], [0.019 * s, 0.015], [0.014 * s, 0.035], [0.02 * s, h * 0.55], [0.03 * s, h * 0.82], [0.024 * s, h * 0.9], [0.03 * s, h], [0, h]], c, x, 0, z, 12);

// ---------- 🛏️ 睡鋪（床頭在 z -1.0、腳在 z 0.4） ----------
const BQ = { hw: 0.394, z0: -0.36, z1: 0.41, top: 0.236, drop: 0.13, quilted: 0.017 };
const bed = {
  base(k) {
    rbox(k, 0.78, 0.09, 1.4, 0.03, WOOD, 0, 0.085, -0.3);
    for (const x of [-0.33, 0.33]) for (const z of [-0.93, 0.33]) k.cyl(0.034, 0.026, 0.06, 0x6f4a30, x, 0.03, z, { seg: 12 });
    puff(k, 0xf6efe0, 0.75, 0.13, 1.36, 0, 0.158, -0.3, { e: 0.2, ey: 0.45, a: 24 });
    const arch = (x) => 0.43 + 0.075 * cos((x / 0.4) * (PI / 2));
    board(k, 0x7a5236, -0.4, 0.4, 0, arch, 0.08, 0, -1.0);
    board(k, 0x946a48, -0.31, 0.31, 0.2, (x) => arch(x) - 0.06, 0.03, 0, -0.963, { b: 0.01 }); // 床頭淺一點的木板
    for (const x of [-0.105, 0.105]) rbox(k, 0.008, 0.2, 0.004, 0.002, 0x7a5236, x, 0.33, -0.947, { q: 1 });
    puff(k, W, 0.5, 0.15, 0.29, 0, 0.27, -0.81, { e: 0.55, ey: 0.8, r: [0.12, 0, 0] }); // 枕頭
    quilt(k, 0xfffaf0, { ...BQ, quilted: 0 }, { a: -0.375, b: -0.24, lift: 0.021, nv: 4 }); // 反摺的一條
    tube(k, Array.from({ length: 15 }, (_, i) => [-0.35 + i * 0.05, 0.254, -0.243]), 0.0035, 0xe4d9c4, 20, 4);
  },
  blue: (k) => quilt(k, W, BQ, { nu: 40, nv: 26 }),
};

// ---------- 🛏️ 日式被褥 ----------
const FQ = { hw: 0.384, z0: -0.4, z1: 0.425, top: 0.17, drop: 0.13, r: 0.06 };
const futon = {
  base(k) {
    puff(k, 0xf6f1e6, 0.73, 0.11, 1.36, 0, 0.055, -0.3, { e: 0.2, ey: 0.45, a: 24 });
    for (let i = 0; i < 4; i++) quilt(k, 0xf6f1e6, FQ, { a: -0.2 + i * 0.17, b: -0.165 + i * 0.17, lift: 0.004, nv: 3 }); // 白條紋
    quilt(k, 0xfffaf0, FQ, { a: -0.415, b: -0.29, lift: 0.014, nv: 4 }); // 反摺
    puff(k, 0xfffaf0, 0.44, 0.13, 0.26, 0, 0.165, -0.81, { e: 0.55, ey: 0.8 });
    // 枕頭上一小枝櫻花
    tube(k, [[-0.13, 0.215, -0.77], [-0.07, 0.227, -0.775], [-0.01, 0.23, -0.76]], 0.003, 0x9a6a4a, 8, 4);
    for (const [x, z] of [[-0.12, -0.785], [-0.055, -0.755], [0.0, -0.765]]) for (let j = 0; j < 5; j++) k.ball(0.011, 0xf7b8c8, x + cos(j * 1.2566) * 0.012, 0.226, z + sin(j * 1.2566) * 0.012, { s: [1, 0.4, 1], ...seg(6, 4) });
  },
  navy: (k) => quilt(k, W, FQ, { nu: 36, nv: 20 }),
};

// ---------- 🛋️ 雙人小沙發（兩格寬，中間在 x 0.4） ----------
const sofa = {
  rose(k) {
    rbox(k, 1.44, 0.2, 0.48, 0.05, W, 0.4, 0.15, -0.04, { q: 4 });
    for (const s of [-1, 1]) puff(k, W, 0.14, 0.36, 0.5, 0.4 + s * 0.725, 0.245, -0.03, { e: 0.4, ey: 0.5 }); // 圓圓的扶手
    for (const s of [-1, 1]) puff(k, W, 0.7, 0.42, 0.17, 0.4 + s * 0.345, 0.39, -0.235, { e: 0.36, ey: 0.45, r: [-0.08, 0, 0] });
    for (const s of [-1, 1]) for (const q of [-0.16, 0.16]) k.ball(0.013, SEAM, 0.4 + s * 0.345 + q, 0.47, -0.156, { s: [1, 1, 0.5], ...seg(8, 5) }); // 釦子
  },
  blush(k) {
    for (const x of [0, 0.8]) {
      const c = 0.4 + (x - 0.4) * 0.825;
      puff(k, W, 0.65, 0.125, 0.42, c, 0.262, 0.01, { e: 0.28, ey: 0.6, a: 24 });
      tube(k, Array.from({ length: 28 }, (_, i) => ((a) => [c + sign(cos(a)) * abs(cos(a)) ** 0.28 * 0.326, 0.262, 0.01 + sign(sin(a)) * abs(sin(a)) ** 0.28 * 0.211])((i / 28) * PI * 2)), 0.005, SEAM, 56, 4, true); // 滾邊
    }
  },
  base(k) {
    for (const s of [-1, 1]) for (const z of [-0.22, 0.14]) k.cyl(0.03, 0.02, 0.06, 0x8a5a36, 0.4 + s * 0.64, 0.03, z, { seg: 12 });
    for (const [x, r] of [[0.02, 0.3], [0.78, -0.3]]) {
      const at = { p: [x, 0.415, -0.105], r: [-0.12, 0, r] };
      k.ball(0.092, 0xfff3c8, 0, 0, 0, { s: [1, 1, 0.45], at, ...seg(20, 12) });
      k.add(new THREE.TorusGeometry(0.091, 0.005, 5, 28), 0xf2dc9c, 0, 0, 0, { at });
      const h = new THREE.Shape();
      h.moveTo(0, -0.034);
      h.bezierCurveTo(-0.058, 0.004, -0.026, 0.043, 0, 0.015);
      h.bezierCurveTo(0.026, 0.043, 0.058, 0.004, 0, -0.034);
      k.add(new THREE.ExtrudeGeometry(h, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 8 }), 0xf58aa8, 0, 0, 0.034, { at });
    }
  },
};

// ---------- 🛋️ 絨布沙發（w 總寬、cx 中間、n 背上幾個弧） ----------
const velvet = (w, cx, n, back, cush) => ({
  vel(k) {
    const h = w / 2;
    rbox(k, w - 0.06, 0.15, 0.58, 0.045, W, cx, 0.3, -0.02, { q: 4 });
    const top = (x) => back - 0.075 + 0.075 * abs(sin(((x + h - 0.05) / (w - 0.1)) * PI * n)) ** 0.7;
    board(k, W, -h + 0.05, h - 0.05, 0.25, top, 0.14, cx, -0.285, { b: 0.045, n: 14 * n });
    for (const s of [-1, 1]) {
      const x = cx + s * (h - 0.065);
      rbox(k, 0.09, 0.22, 0.52, 0.035, W, x, 0.38, -0.02, { q: 3 });
      k.cyl(0.062, 0.062, 0.48, W, x, 0.505, -0.005, { r: [PI / 2, 0, 0], seg: 22 }); // 捲捲的扶手
      for (const z of [-0.245, 0.235]) k.ball(0.062, W, x, 0.505, z, { s: [1, 1, 0.32], ...seg(20, 10) });
      tube(k, Array.from({ length: 22 }, (_, i) => ((a, r) => [x + cos(a) * r * s, 0.505 + sin(a) * r, 0.257])(i * 0.5, 0.046 - i * 0.0019)), 0.0035, SEAM, 40, 4);
    }
    // 背上一顆一顆的釦子
    for (let i = 0; i < n; i++) {
      const c = cx - h + 0.05 + ((w - 0.1) / n) * (i + 0.5);
      for (const [a, b] of [[-0.1, back - 0.17], [0.1, back - 0.17], [0, back - 0.1], [0, back - 0.24]]) k.ball(0.012, SEAM, c + a, b, -0.214, { s: [1, 1, 0.5], ...seg(8, 5) });
    }
  },
  cushion(k) {
    for (const [x, cw] of cush) puff(k, W, cw, 0.09, 0.5, x, 0.375, 0.03, { e: 0.26, ey: 0.6, a: 24 });
  },
  base(k) {
    const h = w / 2;
    for (const s of [-1, 1]) for (const z of [-0.24, 0.21]) leg(k, cx + s * (h - 0.09), z, 0.235, GOLD, 1.15);
    tube(k, [[cx - h + 0.07, 0.245, 0.27], [cx, 0.245, 0.272], [cx + h - 0.07, 0.245, 0.27]], 0.008, GOLD, 8, 6);
    for (const s of [-1, 1]) k.ball(0.013, 0xe0bc6c, cx + s * (h - 0.065), 0.505, 0.257, seg(10, 6));
  },
});
const euSofa = velvet(1.56, 0.4, 3, 0.77, [[0.07, 0.65], [0.73, 0.65]]);
const euChair = velvet(0.72, 0, 1, 0.87, [[0, 0.48]]);

// ---------- 🧸 大熊抱枕 ----------
const bear = {
  fur(k) {
    k.ball(0.27, W, 0, 0.262, -0.03, { s: [1, 0.97, 0.9], ...seg(36, 24) });
    k.ball(0.2, W, 0, 0.63, 0, { s: [1.04, 0.95, 0.97], ...seg(28, 18) });
    for (const s of [-1, 1]) {
      k.ball(0.072, W, s * 0.15, 0.795, -0.015, { s: [1, 1, 0.7], ...seg(18, 12) });
      k.ball(0.085, W, s * 0.235, 0.33, 0.08, { s: [0.78, 1.35, 0.85], r: [-0.35, 0, s * 0.5], ...seg(18, 12) });
      k.ball(0.098, W, s * 0.145, 0.085, 0.17, { s: [1, 0.86, 1.25], ...seg(20, 12) });
    }
    k.ball(0.05, W, 0, 0.16, -0.28, seg(12, 8)); // 小尾巴
  },
  light(k) {
    k.ball(0.15, W, 0, 0.24, 0.135, { s: [1, 1.1, 0.72], ...seg(36, 24) });
    k.ball(0.074, W, 0, 0.592, 0.157, { s: [1.2, 0.86, 0.75], ...seg(20, 12) });
    for (const s of [-1, 1]) {
      k.ball(0.045, W, s * 0.15, 0.795, 0.018, { s: [1, 1, 0.55], ...seg(14, 9) });
      k.ball(0.05, W, s * 0.147, 0.085, 0.275, { s: [1, 0.9, 0.42], ...seg(14, 9) }); // 腳底
      for (const q of [-1, 0, 1]) k.ball(0.014, W, s * 0.147 + q * 0.03, 0.14 - abs(q) * 0.012, 0.264, { s: [1, 1, 0.6], ...seg(8, 5) });
    }
  },
  bow(k) {
    for (const s of [-1, 1]) {
      k.ball(0.052, W, s * 0.055, 0.468, 0.168, { s: [1, 0.72, 0.42], r: [0, -s * 0.25, s * 0.25], ...seg(14, 9) });
      rbox(k, 0.036, 0.085, 0.014, 0.006, W, s * 0.03, 0.42, 0.21, { r: [0.12, 0, s * 0.35] });
    }
    k.ball(0.022, SEAM, 0, 0.468, 0.186, { s: [1, 1.1, 0.7], ...seg(10, 7) });
  },
  base(k) {
    for (const s of [-1, 1]) {
      k.ball(0.021, 0x2a1a14, s * 0.075, 0.66, 0.178, { s: [0.9, 1.1, 0.5], ...seg(12, 8) });
      k.ball(0.0065, W, s * 0.075 + 0.006, 0.669, 0.188, seg(6, 4));
      k.ball(0.028, 0xf7a0a8, s * 0.132, 0.6, 0.148, { s: [1, 0.65, 0.3], r: [0, s * 0.75, 0], ...seg(10, 6) });
    }
    k.ball(0.021, 0x3a2822, 0, 0.622, 0.211, { s: [1.2, 0.8, 0.6], ...seg(10, 7) });
    tube(k, [[-0.026, 0.578, 0.206], [-0.013, 0.569, 0.211], [0, 0.584, 0.214], [0.013, 0.569, 0.211], [0.026, 0.578, 0.206]], 0.0034, 0x5a3a2c, 16, 5);
  },
};

// ---------- 🫘 懶骨頭：前面坐下去的凹、後面靠的高 ----------
const bagAt = (a, b, o = 0) => {
  // a 繞一圈、b 0 底～1 頂
  const t = b * PI;
  const q = sin(t) ** 0.62;
  const up = (1 - cos(t)) / 2; // 0～1
  const bk = Math.max(0, up - 0.4) / 0.6;
  const x = cos(a) * q * (0.33 - 0.05 * bk + o);
  const z = sin(a) * q * (0.315 - 0.05 * bk + o) - 0.15 * bk ** 1.6;
  const back = 1 / (1 + Math.exp((z + 0.05) * 22)); // 後面＝靠背
  const dent = 0.075 * Math.exp(-(x * x) / 0.035 - (z - 0.07) ** 2 / 0.022) * Math.min(1, bk * 3);
  return [x, 0.008 + 0.3 * up ** 0.8 + 0.2 * back * bk ** 0.8 * (1 - 0.5 * (x / 0.33) ** 2) - dent + o, z];
};
const bag = {
  mint(k) {
    cloth(k, W, 32, 20, (u, v) => bagAt(-u * PI * 2, v));
    const [x, y, z] = bagAt(0, 1);
    k.ball(0.022, SEAM, x, y, z, { s: [1, 0.5, 1], ...seg(10, 6) });
    tube(k, [[-0.03, y - 0.01, z - 0.03], [-0.035, y + 0.035, z - 0.05], [0.035, y + 0.035, z - 0.05], [0.03, y - 0.01, z - 0.03]], 0.008, SEAM, 14, 6); // 提把
  },
};

/** 每件：哪一部分、什麼顏色（base 不換色；其他選了顏色會跟著換） */
const PARTS = {
  bed: [bed, { blue: 0x6a8ac8 }],
  jp_futon: [futon, { navy: 0x4a6a9a }],
  sofa: [sofa, { rose: 0xf0a6ae, blush: 0xfbd3d6 }],
  eu_sofa: [euSofa, { vel: 0xb04a5a, cushion: 0xc85a6a }],
  eu_armchair: [euChair, { vel: 0x2f5a6a, cushion: 0x3f7080 }],
  bigbear: [bear, { fur: 0xe0b088, light: 0xf8e0c8, bow: 0xf06a8a }],
  beanbag: [bag, { mint: 0x9ad0c2 }],
};
const GEO = {};
const MAT = {};
export function buildSoft(id, g) {
  const P = PARTS[id];
  if (!P) return false;
  for (const [n, make] of Object.entries(P[0])) {
    const key = `${id}:${n}`;
    if (!GEO[key]) {
      const k = kit();
      make(k);
      GEO[key] = markShared(k.geo());
    }
    const c = P[1][n] ?? W;
    MAT[c] ??= markShared(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.85 }));
    const o = new THREE.Mesh(GEO[key], MAT[c]);
    if (n === 'base') o.userData.noTint = true;
    g.add(o);
  }
  g.userData.still = true; // ⚡ 手機上每件合成一塊（furnBatch.js fuseStill）
  return true;
}
