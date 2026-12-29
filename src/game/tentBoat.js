import * as THREE from 'three';

/**
 * ⛵ 船屋「從外面看」精緻版（作者 12/29 10:54「私人樹屋與船屋優化就好」、11:08「船屋可以」；圖 217）
 *   樣子、比例、顏色、大小、門口位置都跟本來一樣，只是變精緻；屋裡不動。只有一樓甲板從藍色變淺木板
 */
const { PI, sin, cos, abs, min, max, hypot, atan2, round } = Math;
const TAU = PI * 2;
const V = (p) => new THREE.Vector3(...p);
const GLOW = 0xffdca0;
/** 曲面直接放進 k（單色） */
const patch = (o, c, nu, nv, f) => { const L = []; o.surf(L, nu, nv, f); o.k.add(L[0], c); };

export function houseboat(o, { loftFront = 0.2 } = {}) {
  const [W, D] = [3.4, 3.4];
  const [lift, WALL, UP, ZF] = [0.45, 2.4, 2.1, loftFront];
  const [DOOR, DOOR_H] = [0.7, 2.0];
  const [WHITE, WHITE2, BLUE, BLUE2, HULL, HULL2] = [0xfffdf8, 0xeef0f0, 0x7fb8e6, 0x5f9bcf, 0x6a9fd0, 0x5585b8];
  const [WOOD, WOOD2, PALE, BRASS] = [0x8a5f3c, 0x6b462c, 0xe8dcc4, 0xe0b050];
  const k = o.k;
  // 白色橫木板牆：一片疊一片（下緣有一條淡淡的影子）
  const siding = (x0, z0, x1, z1, y0, y1) => {
    const len = hypot(x1 - x0, z1 - z0);
    const ry = atan2(-(z1 - z0), x1 - x0);
    const rows = round((y1 - y0) / 0.24);
    const h = (y1 - y0) / rows;
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (let i = 0; i < rows; i++) {
      const y = y0 + (i + 0.5) * h;
      k.add(new THREE.BoxGeometry(len, h * 0.86, 0.07), i % 2 ? WHITE : 0xfbf8f1, [mx, y + h * 0.05, mz], [0, ry, 0]);
      }
    k.add(new THREE.BoxGeometry(len, y1 - y0, 0.045), 0xcfd8dd, [mx, (y0 + y1) / 2, mz], [0, ry, 0]);
  };
  const y1 = lift + WALL;
  const y2 = y1 + 0.16;
  const [zb, zl] = [-D, ZF];
  siding(W, D, W, -D, lift, y1); siding(-W, -D, -W, D, lift, y1); siding(W, -D, -W, -D, lift, y1);
  siding(-W, D, -DOOR, D, lift, y1); siding(DOOR, D, W, D, lift, y1); siding(-DOOR, D, DOOR, D, lift + DOOR_H, y1);
  const w2 = W - 0.15;
  siding(w2, zl, w2, zb, y2, y2 + UP); siding(-w2, zb, -w2, zl, y2, y2 + UP); siding(w2, zb + 0.15, -w2, zb + 0.15, y2, y2 + UP); siding(-w2, zl, w2, zl, y2, y2 + UP);
  for (const s of [-1, 1]) { for (const z of [-D, D]) k.box(BLUE, [0.17, WALL, 0.17], [s * W, lift + WALL / 2, z], undefined, 0.02); for (const z of [zb + 0.12, zl]) k.box(BLUE, [0.15, UP, 0.15], [s * w2, y2 + UP / 2, z], undefined, 0.02); }
  // 一樓屋頂＝甲板：粉藍邊、一條一條木板
  k.box(BLUE, [W * 2 + 0.4, 0.13, D * 2 + 0.4], [0, y1 + 0.03, 0], undefined, 0.04).box(WHITE, [W * 2 + 0.3, 0.05, D * 2 + 0.3], [0, y1 + 0.115, 0]);
  for (let i = 0; i < 15; i++) k.add(new THREE.BoxGeometry((W * 2 + 0.2) / 15 - 0.03, 0.04, D - zl + 0.1), i % 2 ? 0xead7b6 : 0xdfc9a4, [-W - 0.1 + ((i + 0.5) * (W * 2 + 0.2)) / 15, y2 + 0.0, (D + zl) / 2]);
  // 圓弧屋頂：粉藍白條紋的布，前後扇形的邊
  const RW = W + 0.15;
  const arc = (a, r = RW) => [-cos(a) * r, y2 + UP + sin(a) * r * 0.42];
  const [r0, r1] = [zb - 0.15, zl + 0.35];
  const ST = 16;
  for (let i = 0; i < ST; i++) {
    const c = i % 2 ? WHITE : BLUE;
    const [a0, a1] = [(i / ST) * PI, ((i + 1) / ST) * PI];
    patch(o, c, 3, 6, (u, v) => { const [x, y] = arc(a0 + (a1 - a0) * u); return [x, y + 0.02 * sin(v * PI * 3), r1 - (r1 - r0) * v]; });
    patch(o, c, 5, 1, (u, v) => { const [x, y] = arc(a0 + (a1 - a0) * u); return [x, y - v * (0.09 + 0.1 * sin(u * PI)), r1 + 0.01]; });
  }
  for (const [z, r] of [[r1 - 0.02, 0.045], [r0 + 0.02, 0.045]]) o.tube(WHITE2, Array.from({ length: 17 }, (_, i) => [...arc((i / 16) * PI, RW + 0.01), z]), r, 32, 5);
  const half = new THREE.Shape();
  half.absellipse(0, 0, w2, w2 * 0.42, 0, PI, false);
  half.closePath();
  for (const [z, ry] of [[zl + 0.03, 0], [zb + 0.12, PI]]) k.add(new THREE.ShapeGeometry(half, 24), WHITE, [0, y2 + UP, z], [0, ry, 0]);
  for (let i = -5; i <= 5; i++) { const x = i * 0.55; const hh = w2 * 0.42 * Math.sqrt(max(0, 1 - (x / w2) ** 2)); if (hh > 0.12) k.box(0xdfe6ea, [0.035, hh - 0.05, 0.03], [x, y2 + UP + hh / 2, zl + 0.045]); }
  k.box(BLUE, [w2 * 2, 0.11, 0.1], [0, y2 + UP, zl + 0.05], undefined, 0.02);
  // 圓圓的船窗：黃銅框、鉚釘、窗簾、亮亮的玻璃
  const port = (x, y, z, ry, r = 0.36) => {
    const Yx = new THREE.Vector3(0, 1, 0);
    const at = (a, b, c) => { const v = V([a, b, c]).applyAxisAngle(Yx, ry); return [x + v.x, y + v.y, z + v.z]; };
    const Q = [0, ry, 0];
    k.add(new THREE.CircleGeometry(r, 16), 0xbfe4f4, at(0, 0, 0.05), Q, 1, true);
    k.add(new THREE.CircleGeometry(r * 0.62, 18, PI * 0.55, PI * 0.8), 0xe9f8fd, at(-r * 0.12, r * 0.12, 0.054), Q, 1, true);
    k.add(new THREE.TorusGeometry(r + 0.03, 0.065, 5, 18), BRASS, at(0, 0, 0.06), Q).add(new THREE.TorusGeometry(r - 0.04, 0.022, 3, 16), 0xf3d58c, at(0, 0, 0.075), Q);
    for (let i = 0; i < 6; i++) { const a = i * (TAU / 6) + 0.26; k.add(new THREE.TetrahedronGeometry(0.034), 0xf7e3ac, at(cos(a) * (r + 0.03), sin(a) * (r + 0.03), 0.12), Q); }
  };
  for (const z of [-1.8, 0, 1.8]) { port(W, lift + 1.4, z, PI / 2); port(-W, lift + 1.4, z, -PI / 2); }
  for (const x of [-2.1, 2.1]) port(x, lift + 1.55, D, 0);
  for (const z of [-2.3, -0.9]) { port(w2, y2 + 1.05, z, PI / 2, 0.3); port(-w2, y2 + 1.05, z, -PI / 2, 0.3); }
  for (const x of [-1.7, 1.7]) port(x, y2 + 1.15, zl, 0, 0.3);
  // 門：直木板、白框、圓窗、門把、門口燈
  const door = (x, y, z, w, hh) => {
    const n = 5;
    for (let i = 0; i < n; i++) k.box(i % 2 ? BLUE : 0x8cc2ec, [w / n - 0.012, hh, 0.09], [x - w / 2 + ((i + 0.5) * w) / n, y + hh / 2, z], undefined, 0.012);
    for (const s of [-1, 1]) k.box(WHITE, [0.13, hh + 0.08, 0.17], [x + s * (w / 2 + 0.05), y + hh / 2 + 0.04, z + 0.01], undefined, 0.02);
    k.box(WHITE, [w + 0.24, 0.14, 0.19], [x, y + hh + 0.07, z + 0.01], undefined, 0.02);
    const py = y + hh * 0.72;
    k.add(new THREE.CircleGeometry(w * 0.19, 20), GLOW, [x, py, z + 0.05], undefined, 1, true).add(new THREE.TorusGeometry(w * 0.2, 0.035, 6, 20), BRASS, [x, py, z + 0.055]);
    for (const q of [0.2, 0.52]) k.box(BLUE2, [w * 0.86, 0.06, 0.03], [x, y + hh * q, z + 0.055]);
    k.ball(BRASS, 0.055, [x + w * 0.36, y + hh * 0.46, z + 0.1]);
  };
  door(0, lift, D + 0.02, DOOR * 2 - 0.16, DOOR_H - 0.1);
  door(0, y2 + 0.02, zl + 0.05, 0.86, 1.62);
  k.box(0x4a3a30, [0.05, 0.05, 0.2], [1.08, lift + 2.12, D + 0.12]);
  o.lantern(1.08, lift + 1.72, D + 0.24, 1.2);
  // 屋頂甲板：欄杆、兩張躺椅、條紋遮陽傘
  const rail = (pts, y, h2 = 0.56) => {
    for (const [x, z] of pts) k.cyl(WHITE, [0.032, 0.036, h2, 7], [x, y + h2 / 2, z]).ball(WHITE2, 0.05, [x, y + h2 + 0.03, z]);
    for (const [t, r] of [[1, 0.034], [0.5, 0.018]]) o.tube(t === 1 ? WHITE : BLUE, pts.map(([x, z]) => [x, y + h2 * t, z]), r, pts.length * 2, 5);
  };
  const seg = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  rail(seg([-W, D], [W, D], 8), y2 + 0.02); for (const s of [-1, 1]) rail(seg([s * W, zl + 0.35], [s * W, D], 4), y2 + 0.02);
  for (const s of [-1, 1]) {
    const x = s * 1.7;
    for (const q of [-0.27, 0.27]) { o.tube(WHITE, [[x + q, y2 + 0.2, 2.4], [x + q, y2 + 0.24, 1.55], [x + q, y2 + 0.68, 1.22]], 0.026, 10, 5); k.cyl(WHITE2, [0.022, 0.022, 0.22, 6], [x + q, y2 + 0.11, 2.3]).cyl(WHITE2, [0.022, 0.022, 0.24, 6], [x + q, y2 + 0.12, 1.55]); }
    for (let i = 0; i < 5; i++) k.box(i % 2 ? WHITE : BLUE, [0.5, 0.06, 0.18], [x, y2 + 0.25 + i * 0.006, 2.33 - i * 0.18], undefined, 0.02);
    for (let i = 0; i < 3; i++) k.box(i % 2 ? WHITE : BLUE, [0.5, 0.06, 0.18], [x, y2 + 0.36 + i * 0.14, 1.46 - i * 0.105], [0.93, 0, 0], 0.02);
  }
  const uy = y2 + 1.62;
  k.cyl(WHITE, [0.035, 0.035, 1.75, 8], [0, y2 + 0.88, 1.9]).ball(BRASS, 0.06, [0, uy + 0.24, 1.9]).cyl(WHITE2, [0.2, 0.22, 0.07, 14], [0, y2 + 0.05, 1.9]);
  for (let i = 0; i < 8; i++) {
    const c = i % 2 ? WHITE : BLUE;
    const f = (u) => ((i + u) / 8) * TAU;
    patch(o, c, 4, 3, (u, v) => { const r = v * 1.0; return [cos(f(u)) * r, uy + 0.2 - 0.36 * v ** 1.4 - 0.03 * sin(u * PI) * v, 1.9 + sin(f(u)) * r]; });
    patch(o, c, 5, 1, (u, v) => [cos(f(u)), uy - 0.16 - 0.03 * sin(u * PI) - v * (0.05 + 0.07 * sin(u * PI)), 1.9 + sin(f(u))]);
  }
  // 船身：圓圓的船頭、往下收、木板接縫、白腰線、一圈粗繩
  const HW = W + 0.9;
  const HL = D + 1.0;
  const plan = (() => {
    const pts = [];
    const Q = (a, b, c, t) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
    pts.push([0, -HL], [HW * 0.5, -HL], [HW * 0.9, -HL], [HW, -HL + 0.16]);
    for (let i = 1; i <= 8; i++) pts.push([HW, -HL + 0.16 + ((HL * 2 - 0.36) * i) / 8]);
    for (let i = 1; i <= 10; i++) pts.push([Q(HW, HW * 0.62, 0, i / 10), Q(HL - 0.2, HL + 1.7, HL + 2.2, i / 10)]);
    return [...pts, ...pts.slice(1, -1).reverse().map(([x, z]) => [-x, z]), pts[0]].map(([x, z]) => [x, -z]); // 跟本來一樣：平的那頭朝碼頭，尖的船頭在後面
  })();
  const NP = plan.length - 1;
  const HP = [[0.02, 0.86], [0.14, 0.93], [0.26, 0.975], [0.38, 1.0], [0.47, 1.008]];
  const hullAt = (u, y) => { const i = min(NP - 1, Math.floor(u * NP)); const t = u * NP - i; const x = plan[i][0] + (plan[i + 1][0] - plan[i][0]) * t; const z = plan[i][1] + (plan[i + 1][1] - plan[i][1]) * t; let s = 1; for (let q = 0; q < HP.length - 1; q++) if (y >= HP[q][0] && y <= HP[q + 1][0]) s = HP[q][1] + ((HP[q + 1][1] - HP[q][1]) * (y - HP[q][0])) / (HP[q + 1][0] - HP[q][0]); return [x * s, y, z * s]; };
  for (const [a, b, c] of [[0.02, 0.15, HULL2], [0.15, 0.27, HULL], [0.27, 0.375, WHITE], [0.375, 0.47, HULL]]) patch(o, c, NP, 1, (u, v) => hullAt(u, a + (b - a) * v));
  o.tube(0xe6cf9c, Array.from({ length: NP + 1 }, (_, i) => { const p = hullAt(i / NP, 0.47); return [p[0] * 1.008, 0.47, p[2] * 1.008]; }), 0.055, NP * 2, 6);
  // 甲板：一條一條木板，照船頭的形狀裁
  const zAt = (x) => { for (let i = 13; i < 23; i++) { const [a, b] = [plan[i - 1], plan[i]]; if (a && b && abs(x) <= a[0] && abs(x) >= b[0]) return -(a[1] + ((b[1] - a[1]) * (a[0] - abs(x))) / (a[0] - b[0] || 1)); } return HL - 0.2; };
  const nd = 22;
  for (let i = 0; i < nd; i++) { const w = (HW * 2 - 0.1) / nd; const x = -HW + 0.05 + (i + 0.5) * w; const e = zAt(abs(x) + w / 2) - 0.04; k.add(new THREE.BoxGeometry(w - 0.02, 0.05, e + HL - 0.04), i % 2 ? PALE : 0xdccdb0, [x, lift, (HL - e) / 2]); }
  k.add(new THREE.ShapeGeometry(new THREE.Shape(plan.slice(0, -1).map(([x, z]) => new THREE.Vector2(x * 0.995, -z * 0.995)))), 0xe2d5b9, [0, lift + 0.018, 0], [-PI / 2, 0, 0]);
  // 甲板欄杆、救生圈、船舵、捲繩、船錨
  for (const s of [-1, 1]) rail(seg([s * (HW - 0.07), -HL + 0.2], [s * (HW - 0.07), HL - 0.12], 9), lift + 0.02, 0.54);
  for (const s of [-1, 1]) {
    const P = [s * 2.1, lift + 0.72, D + 0.13];
    for (let i = 0; i < 8; i++) k.add(new THREE.TorusGeometry(0.27, 0.085, 6, 3, TAU / 8), i % 2 ? WHITE : 0xf26b3a, P, [0, 0, (i / 8) * TAU]);
    k.add(new THREE.TorusGeometry(0.365, 0.014, 4, 22), 0xe6cf9c, [P[0], P[1], P[2] + 0.03]);
  }
  const [wx, wz] = [-1.7, HL - 0.35];
  k.cyl(WOOD, [0.07, 0.1, 0.85, 10], [wx, lift + 0.44, wz]).cyl(WOOD2, [0.17, 0.19, 0.06, 14], [wx, lift + 0.05, wz]).cyl(BRASS, [0.075, 0.075, 0.18, 14], [wx, lift + 1.0, wz + 0.06], [PI / 2, 0, 0]);
  k.add(new THREE.TorusGeometry(0.36, 0.045, 5, 18), WOOD, [wx, lift + 1.0, wz + 0.1]).add(new THREE.TorusGeometry(0.36, 0.018, 3, 18), BRASS, [wx, lift + 1.0, wz + 0.145]);
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; o.rod(WOOD2, [wx, lift + 1.0, wz + 0.1], [wx + cos(a) * 0.5, lift + 1.0 + sin(a) * 0.5, wz + 0.1], 0.02, 5); k.ball(WOOD, 0.036, [wx + cos(a) * 0.52, lift + 1.0 + sin(a) * 0.52, wz + 0.1]); }
  for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.22 - i * 0.02, 0.05, 6, 18), i % 2 ? 0xd9c08a : 0xe6cf9c, [2.6, lift + 0.08 + i * 0.075, HL - 0.3], [PI / 2, 0, 0]);
  // 側邊小梯子
  for (const z of [-0.25, 0.25]) o.rod(WOOD, [W + 0.32, lift, 1.2 + z], [W + 0.22, y2 + 0.55, 1.2 + z], 0.035, 7);
  for (let i = 0; i < 7; i++) { const y = lift + 0.35 + i * 0.35; const x = W + 0.32 - (0.1 * (y - lift)) / 3; o.rod(0xb98a58, [x, y, 0.95], [x, y, 1.45], 0.026, 6); }
  // 桅桿、小旗子（隨風鼓起來）、拉繩
  const my = y2 + UP + RW * 0.42;
  const mz = zb + 0.7;
  k.cyl(WOOD, [0.045, 0.075, 1.9, 9], [-0.9, my + 0.5, mz]).ball(BRASS, 0.07, [-0.9, my + 1.48, mz]).cyl(WOOD2, [0.12, 0.14, 0.12, 12], [-0.9, my - 0.03, mz]);
  patch(o, 0xffd166, 10, 4, (u, v) => [-0.86 + u * 0.95, my + 0.78 + 0.3 * u + v * 0.58 * (1 - u), mz + 0.07 * sin(u * 6) * u]);
  o.tube(0xe6cf9c, [[-0.9, my + 1.25, mz], [0.6, my + 0.35, mz + 1.2], [1.4, y2 + UP + 0.95, zl + 0.2]], 0.012, 8, 4);
  // 木頭小碼頭＋斜坡
  const dz0 = HL + 0.15;
  const dz1 = HL + 3.9;
  const np = 15;
  for (let i = 0; i < np; i++) k.box([0x9a6a45, 0x8a5a3a, 0xa8764e][i % 3], [1.5 + ((i * 5) % 3) * 0.05, 0.09, (dz1 - dz0) / np - 0.03], [0, lift + 0.03, dz0 + ((i + 0.5) * (dz1 - dz0)) / np], undefined, 0.012);
  for (const s of [-1, 1]) {
    o.rod(WOOD2, [s * 0.55, lift - 0.07, dz0], [s * 0.55, lift - 0.07, dz1], 0.05, 6);
    const zs = [dz0 + 0.6, (dz0 + dz1) / 2, dz1 - 0.3];
    for (const z of zs) { k.cyl(WOOD, [0.075, 0.085, lift + 0.55, 9], [s * 0.72, (lift + 0.55) / 2 - 0.03, z]).cyl(0xd9ad78, [0.077, 0.077, 0.015, 9], [s * 0.72, lift + 0.525, z]); k.add(new THREE.TorusGeometry(0.085, 0.02, 4, 12), 0xe6cf9c, [s * 0.72, lift + 0.38, z], [PI / 2, 0, 0]); }
    for (let i = 0; i < 2; i++) o.tube(0xe6cf9c, [[s * 0.72, lift + 0.38, zs[i]], [s * 0.74, lift + 0.2, (zs[i] + zs[i + 1]) / 2], [s * 0.72, lift + 0.38, zs[i + 1]]], 0.02, 8, 4);
  }
  for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; k.box([0x9a6a45, 0x8a5a3a, 0xa8764e][i % 3], [1.5, 0.08, 0.23], [0, lift * (1 - t) + 0.02, dz1 + t * 1.25], [atan2(lift, 1.25), 0, 0], 0.012); }
}
/** 🌊 船下面的水：一圈深、一圈淺，幾道細細的波紋（半透明，另外一塊） */
export function boatWater(add, pm) {
  const W = 3.4;
  const m = pm('boatWater2', () => new THREE.MeshStandardMaterial({ color: 0x4fa3c9, transparent: true, opacity: 0.86, roughness: 0.18 }));
  const m2 = pm('boatFoam', () => new THREE.MeshBasicMaterial({ color: 0xd8f1fa, transparent: true, opacity: 0.4, depthWrite: false }));
  add(new THREE.CircleGeometry(W * 2.3, 40), m, 0, 0.03, 0.6).rotation.x = -PI / 2;
  for (const [r, a, l] of [[5.4, 0.3, 1.1], [5.9, 2.2, 0.9], [6.5, 1.0, 0.8], [6.2, 3.6, 1.2], [6.9, 4.9, 0.7], [5.6, 5.3, 0.9], [7.2, 2.7, 0.6]]) add(new THREE.RingGeometry(r, r + 0.09, 18, 1, a, l), m2, 0, 0.045, 0.6).rotation.x = -PI / 2;
}
