import * as THREE from 'three';
import { parts, buildLampBug } from '../rooms/lampBugModels.js';
import { kit } from '../rooms/plantModels.js';
import { kit2 } from '../rooms/trinketModels.js';
import { slimGeo } from '../scene/slimGeo.js';
import { markShared } from './furniture.js';

/**
 * 🔨 用採集物做的手作家具（作者 12/24 22:52「全部家具可放採集，圖樣都要優化過的樣子」、23:00「先執行」）
 *   花、貝殼、蘑菇跟圖鑑同一種畫法；大小、位置跟舊的一樣（玩家擺好的不會跑掉）
 *   ⚡ 每款：主體一塊＋玻璃一塊＋發光一塊，只做一次、大家共用（清家具時留著）
 */
const { C, mix, hash, mat, ring, blade, ball, geo, stem, face, lathe, LOW, TINY, TAU } = kit;
const { paint, rockGeo, T3 } = kit2;
const DRIFT = [0xa58c72, 0xd2bfa4];
const WOOD = [0x7a4e30, 0xa87448];
const H2 = Math.PI / 2;

/** 木紋：沿著長的方向一條一條深淺 */
const grain = ([a, b], ax, k = 60) => (x, y, z) => {
  const [p, q] = ax === 'y' ? [x, z] : ax === 'x' ? [y, z] : [x, y];
  const l = ax === 'y' ? y : ax === 'x' ? x : z;
  return mix(a, b, 0.45 + 0.35 * Math.sin(p * k * 1.7 + q * k + Math.sin(l * 9) * 1.4) + 0.2 * Math.sin(l * 13 + p * 40));
};
/** 圓角木條 */
function bar(T, M, w, h, d, c, ax = 'x') {
  const r = Math.min(w, h, d) * 0.16;
  const s = new THREE.Shape();
  const [x, y] = [w / 2 - r, h / 2 - r];
  s.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).lineTo(-x, -y);
  paint(T, M, new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2 }).translate(0, 0, -d / 2 + r), typeof c === 'number' ? () => C(c) : grain(c, ax));
}
/** 漂流木：彎彎的、粗細不一 */
function drift(T, pts, r, c = DRIFT, n = 14) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(cv, n, r, 9);
  const q = g.attributes.position;
  for (let i = 0; i <= n; i++) {
    const o = cv.getPointAt(i / n);
    const k = 0.9 + 0.16 * Math.sin(i * 1.9 + pts[0][0] * 20);
    for (let j = 0; j <= 9; j++) { const e = i * 10 + j; q.setXYZ(e, o.x + (q.getX(e) - o.x) * k, o.y + (q.getY(e) - o.y) * k, o.z + (q.getZ(e) - o.z) * k); }
  }
  g.computeVertexNormals();
  paint(T, mat(), g, (x, y, z, nx, ny, nz) => mix(c[0], c[1], 0.45 + 0.3 * Math.sin(nx * 5 + ny * 7 + nz * 3) + 0.25 * Math.sin((x + y) * 30)));
  for (const e of [pts[0], pts[pts.length - 1]]) ball(T, mat(...e), r * 0.93, mix(c[0], c[1], 0.8), 0, 0, 0, 1, 1, 1, LOW);
}
/** 立架：圓底座＋直桿＋橫桿（橫桿往 +x） */
function hanger(T, h, arm, c = DRIFT) {
  paint(T, mat(), lathe([[0.0005, 0], [0.15, 0], [0.158, 0.02], [0.145, 0.045], [0.06, 0.055], [0.0005, 0.056]], 18, 12), grain(c, 'y', 30));
  drift(T, [[0, 0.03, 0], [0.012, h * 0.35, 0.004], [-0.006, h * 0.7, 0], [0, h, 0]], 0.03, c, 12);
  drift(T, [[-0.05, h - 0.03, 0], [arm * 0.5, h - 0.015, 0.004], [arm + 0.03, h - 0.03, 0]], 0.022, c, 8);
  T.tube([[0.0, h * 0.8, 0], [arm * 0.18, h * 0.88, 0], [arm * 0.32, h - 0.03, 0]], 0.013, c[0], 6);
  geo(T, mat(arm, h - 0.03, 0, 0, H2), new THREE.TorusGeometry(0.026, 0.006, 5, 12), 0xf0e4cc); // 綁繩
}

const DAISY = { n: 11, len: 0.62, w: 0.24, prof: 'oval', c1: 0xffffff, c2: 0xfff4e4, core: 0xffc93a };
const PINK = { n: 5, len: 0.6, w: 0.56, prof: 'round', c1: 0xff8fb0, c2: 0xffd0de, core: 0xffe08a };
const BLUE = { n: 5, len: 0.58, w: 0.52, prof: 'round', c1: 0xd8f0ff, c2: 0x6fb4f4, core: 0xffd84a };
const PURP = { n: 5, len: 0.62, w: 0.5, prof: 'round', c1: 0xffe8a0, c2: 0x9a6ad8, core: 0xffb83a };
const SUN = { n: 13, len: 0.58, w: 0.26, prof: 'point', c1: 0xffb020, c2: 0xffdc4a, core: 0x7a4a26, cr: 0.36 };
/** 一朵花（M 的 +y 是花面；s 半徑） */
function bloom(T, M, s, o, lift = 0.28) {
  ring(T, M, o.n, { len: s * o.len, w: s * o.w, prof: o.prof, c1: o.c1, c2: o.c2, cup: 0.12, nl: 5, nw: 2 }, { r0: s * 0.24, lift });
  if (o.n > 9) ring(T, M, o.n, { len: s * o.len * 0.82, w: s * o.w, prof: o.prof, c1: o.c1, c2: mix(o.c2, 0xffffff, 0.3), cup: 0.12, nl: 4, nw: 2 }, { r0: s * 0.22, lift: lift + 0.25, a0: 0.28, y: s * 0.03 });
  ball(T, M, s * (o.cr ?? 0.27), o.core, 0, s * 0.05, 0, 1, 0.6, 1, LOW);
  for (let i = 0; i < 6; i++) ball(T, M, s * 0.055, mix(o.core, 0xffffff, 0.45), Math.sin(i * 1.05) * s * 0.15, s * 0.2, Math.cos(i * 1.05) * s * 0.15, 1, 0.8, 1, TINY);
}
const leaf = (T, M, len, w, c1 = 0x4f8f45, c2 = 0x9ad070, bend = -0.1) => blade(T, M, { len, w, prof: 'oval', c1, c2, mid: 0xb8e090, cup: 0.2, bend, nl: 6, nw: 4 });
/** 扇貝（尖端在下、開口朝 +y、鼓起來那面朝 +z） */
function fan(T, M, r, c1, c2, rib = 6) {
  const [nu, nv] = [6, rib * 3];
  const [P, K, I] = [[], [], []];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [u, v] = [i / nu, (j / nv) * 2 - 1];
    const w = Math.cos(v * rib * Math.PI);
    const q = r * u * (1 - 0.12 * Math.abs(v) ** 2.5 + 0.045 * w * u * u);
    P.push(Math.sin(v * 1.12) * q, Math.cos(v * 1.12) * q, 0.42 * r * Math.sin(Math.min(1, u * 0.96 + 0.04) * Math.PI * 0.92) ** 0.8 * Math.sqrt(Math.max(0, 1 - (v * 0.96) ** 2)) + 0.05 * r * w * u);
    const c = mix(c1, c2, u * 0.9 + 0.12 * w).lerp(C(0xffffff), Math.sin(u * 15) > 0.7 ? 0.25 : 0);
    K.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; I.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  T.own(g.applyMatrix4(M));
  for (const s of [-1, 1]) ball(T, M, r * 0.13, c1, s * r * 0.13, r * 0.05, r * 0.03, 1.3, 0.8, 0.7, TINY);
}
/** 小海螺（尖端朝 +y） */
function conch(T, M, r, c1, c2) {
  for (let i = 0; i < 5; i++) { const k = 1 - i * 0.19; ball(T, M, r * 0.62 * k, mix(c1, c2, i / 4), r * 0.05 * (i % 2 ? 1 : -1), r * (0.1 + i * 0.3 - i * i * 0.018), 0, 1, 0.62, 0.95, LOW); }
  ball(T, M, r * 0.3, mix(c2, 0xffffff, 0.5), r * 0.2, -r * 0.05, r * 0.42, 0.7, 1.1, 0.5, LOW);
}
/** 海星 */
function starfish(T, M, r, c) {
  const g = new THREE.ExtrudeGeometry(kit2.starS(r, 0.42), { depth: r * 0.12, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 2 });
  paint(T, M, g, (x, y) => mix(c, 0xffffff, 0.45 - (Math.hypot(x, y) / r) * 0.4));
  for (let i = 0; i < 5; i++) ball(T, M, r * 0.07, mix(c, 0xffffff, 0.7), Math.cos(i * 1.2566 + H2) * r * 0.45, Math.sin(i * 1.2566 + H2) * r * 0.45, r * 0.25, 1, 1, 0.6, TINY);
}
/** 蘑菇：圓傘、菌褶、柄、（大朵的）小臉。cap 畫在 T2（要發光的另外放） */
function shroom(T, M, s, cap, { T2 = T, dots = 0, dotC = 0xffffff, smile = false, stalk = 0xfff4e0, h = 1 } = {}) {
  const y = 0.1 * s * h;
  paint(T, M, lathe([[0.0005, 0], [0.026 * s, 0], [0.024 * s, y * 0.4], [0.017 * s, y * 0.85], [0.018 * s, y * 1.05]], 12, 8), (a, b) => mix(stalk, 0xe8d0b0, 0.35 - (b / y) * 0.35));
  paint(T2, M.clone().multiply(mat(0, y * 0.9, 0)), lathe([[0.07 * s, 0.0], [0.077 * s, 0.01 * s], [0.07 * s, 0.032 * s], [0.045 * s, 0.056 * s], [0.0005, 0.066 * s]], 20, 12), (a, b) => mix(cap, 0xffffff, (b / (0.066 * s)) * 0.3));
  paint(T2, M.clone().multiply(mat(0, y * 0.9, 0)), lathe([[0.012 * s, 0.012 * s], [0.045 * s, 0.006 * s], [0.07 * s, 0.0]], 20, 4), (a, b, z) => mix(0xfff0d8, 0xe0c090, Math.sin(Math.atan2(a, z) * 20) > 0 ? 0.5 : 0));
  for (let i = 0; i < dots; i++) { const a = i * 2.4 + 0.3; const q = i ? 0.028 + (i % 3) * 0.012 : 0; ball(T2, M, (0.0105 - (i % 3) * 0.002) * s, dotC, Math.sin(a) * q * s, y * 0.9 + Math.sqrt(Math.max(0, 1 - (q / 0.079) ** 2)) * 0.064 * s, Math.cos(a) * q * s, 1, 0.55, 1, LOW); }
  if (smile) face(T, M.clone().multiply(mat(0, y * 0.52, 0.0215 * s)), 0.42 * s);
}
const moss = (T, M, rx, ry, rz, c1 = 0x4f8a3e, c2 = 0x9ccc66) => paint(T, M, rockGeo(rx, ry, rz, 2, 0.16, 18), (x, y, z) => mix(c1, c2, 0.35 + (y / ry) * 0.4 + hash(Math.round(x * 160), Math.round(z * 160)) * 0.25));
const pebbles = (T, L) => { for (const [x, y, z, r, c] of L) paint(T, mat(x, y, z), rockGeo(r, r * 0.62, r * 0.85, x * 90, 0.12, 10), (a, b) => mix(c, 0xffffff, 0.15 + (b / r) * 0.25)); };
/** 相框（中心 y；開口 w×h；面向 +z；後面有支架） */
function frame(T, w, h, t, y, c, paper) {
  for (const s of [-1, 1]) {
    bar(T, mat(0, y + s * (h / 2 + t / 2), 0), w + t * 2, t, 0.03, c, 'x');
    bar(T, mat(s * (w / 2 + t / 2), y, 0), t, h, 0.028, c, 'y');
  }
  paint(T, mat(0, y, 0), new THREE.PlaneGeometry(w + 0.004, h + 0.004, 6, 6).translate(0, 0, 0.004), (a, b) => mix(paper[0], paper[1], hash(Math.round(a * 60), Math.round(b * 60)) * 0.5 + 0.2));
  geo(T, mat(0, y, -0.012), new THREE.BoxGeometry(w + t, h + t, 0.006), c[0]);
  bar(T, mat(0, y * 0.52, -0.062, 0.36), 0.05, y * 1.12, 0.012, c, 'y');
}
const cord = (T, pts, r = 0.0035, c = 0xe8dcc4) => T.tube(pts, r, c, 6);

const D = {
  /** 🎐 貝殼風鈴：漂流木＋一串串貝殼 */
  shellchime(T) {
    for (const s of [-1, 1]) { drift(T, [[s * 0.3, 0, 0], [s * 0.275, 0.38, 0.008], [s * 0.285, 0.75, -0.006], [s * 0.27, 1.12, 0]], 0.032); pebbles(T, [[s * 0.3 + 0.04, 0.012, 0.03, 0.03, 0xa8a49c], [s * 0.3 - 0.035, 0.01, 0.035, 0.022, 0xc8b8a0]]); }
    drift(T, [[-0.36, 1.07, 0], [-0.12, 1.095, 0.008], [0.12, 1.075, 0], [0.36, 1.1, 0]], 0.03);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) geo(T, mat(s * 0.275, 1.065 + i * 0.013, 0, H2 + s * 0.3), new THREE.TorusGeometry(0.036, 0.006, 4, 12), 0xf0e4cc);
    const c = [[0xf0a088, 0xffe4d4], [0xf48fae, 0xffdce6], [0xd8a878, 0xfff0d8], [0x9ac8d8, 0xf0fcff]];
    for (let k = 0; k < 5; k++) {
      const x = -0.2 + k * 0.1;
      const n = [3, 4, 3, 4, 3][k];
      cord(T, [[x, 1.07, 0], [x + 0.004, 0.85, 0], [x, 0.99 - n * 0.1, 0]]);
      for (let j = 0; j < n; j++) {
        const y = 0.98 - j * 0.1;
        const [a, b] = c[(k + j) % 4];
        const M = mat(x, y, 0.004, 0, (hash(k, j) - 0.5) * 0.9, (hash(j, k) - 0.5) * 0.3);
        if ((k + j) % 4 === 3) conch(T, M.multiply(mat(0, -0.03, 0)), 0.04, a, b);
        else if (j === n - 1 && k % 2 === 0) starfish(T, M.multiply(mat(0, -0.02, 0)), 0.036, [0xf49a5a, 0xf47a8a, 0xf4c04a][k / 2]);
        else fan(T, M.multiply(mat(0, 0.03, 0, 0, 0, Math.PI)), 0.066, a, b);
        ball(T, mat(), 0.0085, 0xfffaf0, x, y + 0.045, 0, 1, 1, 1, LOW);
      }
    }
  },
  /** 💐 野花花圈：藤圈＋葉子＋五種野花＋緞帶 */
  wreath(T) {
    const O = mat(0, 0.205, 0, -0.28);
    for (let k = 0; k < 3; k++) { const P = []; for (let i = 0; i <= 36; i++) { const a = (i / 36) * TAU; const b = a * 7 + (k * TAU) / 3; P.push([Math.cos(a) * (0.145 + Math.cos(b) * 0.012), Math.sin(a) * (0.145 + Math.cos(b) * 0.012), Math.sin(b) * 0.012]); } T.tube(T3(P, O), 0.0085, [0x8a6240, 0xa87a50, 0x74502f][k], 60); }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; const out = i % 2 ? 1 : -1; leaf(T, O.clone().multiply(mat(Math.cos(a) * (0.145 + out * 0.008), Math.sin(a) * (0.145 + out * 0.008), 0.012, 0, 0, a - H2)).multiply(mat(0, 0, 0, -H2 + 0.35, 0)).multiply(mat(0, 0, 0, 0, out > 0 ? 2.3 + (i % 3) * 0.25 : 0.6)), 0.062, 0.03, i % 3 ? 0x4f8f45 : 0x6aa85a, i % 3 ? 0x9ad070 : 0xc4e49a, 0.15); }
    const F = [[SUN, 0.05], [DAISY, 0.042], [PINK, 0.042], [BLUE, 0.034], [PURP, 0.042], [DAISY, 0.036], [PINK, 0.036], [SUN, 0.04], [BLUE, 0.036], [PURP, 0.036]];
    F.forEach(([o, s], i) => { const a = 2.0 + i * 0.52; bloom(T, O.clone().multiply(mat(Math.cos(a) * 0.147, Math.sin(a) * 0.147, 0.026, H2 - 0.12, 0, 0)).multiply(mat(0, 0, 0, 0, i * 0.7)), s, o); });
    for (const [a, r] of [[1.1, 0.012], [1.25, 0.01], [1.42, 0.011], [6.95, 0.01]]) ball(T, O, r, 0xd8404a, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.028, 1, 1, 1, LOW);
    const B = O.clone().multiply(mat(0.02, 0.148, 0.032)); // 緞帶蝴蝶結
    for (const s of [-1, 1]) { ball(T, B.clone().multiply(mat(s * 0.026, 0.006, 0, 0, 0, s * 0.3)), 0.024, 0xf0708c, 0, 0, 0, 1.15, 0.7, 0.45); blade(T, B.clone().multiply(mat(s * 0.006, -0.004, 0, 1.35, 0, 0)).multiply(mat(0, 0, 0, 0, s * 0.35)), { len: 0.075, w: 0.022, prof: 'strap', c1: 0xf0708c, c2: 0xffa0b4, cup: 0, nl: 4, nw: 2, notch: 0.2 }); }
    ball(T, B, 0.0115, 0xd8506e, 0, 0.004, 0.006, 1, 1, 0.8, LOW);
    for (const s of [-1, 1]) T.tube([[s * 0.055, 0.0, 0.07], [s * 0.05, 0.035, 0.035], [s * 0.045, 0.06, -0.02]], 0.009, 0x7a5236, 8); // 小畫架
    T.tube([[0, 0.006, -0.13], [0, 0.2, -0.085], [0, 0.34, -0.052]], 0.009, 0x7a5236, 6);
    T.tube([[-0.07, 0.045, 0.05], [0.07, 0.045, 0.05]], 0.009, 0x8a6240, 3);
  },
  /** 🍄 蘑菇生態瓶：玻璃罩裡的小森林 */
  terrarium(T, g) {
    paint(T, mat(), lathe([[0.0005, 0], [0.142, 0], [0.15, 0.014], [0.146, 0.034], [0.132, 0.044], [0.0005, 0.045]], 28, 14), grain(WOOD, 'y', 34));
    geo(T, mat(0, 0.046, 0, H2), new THREE.TorusGeometry(0.133, 0.0055, 6, 30), 0xe8c070);
    paint(T, mat(0, 0.045, 0), new THREE.SphereGeometry(1, 22, 6, 0, TAU, 0, H2).scale(0.124, 0.03, 0.124), (x, y, z) => mix(0x5a4030, 0x7a5a40, hash(Math.round(x * 120), Math.round(z * 120))));
    moss(T, mat(-0.045, 0.066, -0.02), 0.07, 0.03, 0.065);
    moss(T, mat(0.055, 0.062, 0.02), 0.055, 0.024, 0.055, 0x5a9a48, 0xb0d878);
    moss(T, mat(0.01, 0.062, -0.07), 0.05, 0.028, 0.035);
    pebbles(T, [[0.0, 0.075, 0.085, 0.017, 0xa8a49c], [0.026, 0.072, 0.09, 0.012, 0xd0c0a8], [-0.075, 0.07, 0.058, 0.014, 0x8a94a0]]);
    shroom(T, mat(-0.04, 0.088, 0.0), 1.05, 0xe0483e, { dots: 8, smile: true });
    shroom(T, mat(0.055, 0.08, 0.035, 0, 0.3, -0.1), 0.62, 0xf0a83a, { dots: 0, smile: true });
    shroom(T, mat(0.03, 0.082, -0.05, 0, 0, 0.05), 0.72, 0xc89a78, { dots: 0 });
    shroom(T, mat(-0.088, 0.076, 0.04, 0, 0, 0.15), 0.4, 0xe0483e, { dots: 4 });
    for (let i = 0; i < 7; i++) { const a = i * 0.9; leaf(T, mat(0.088, 0.078, -0.025, 0, a).multiply(mat(0, 0, 0, -0.9)), 0.05, 0.012, 0x4f8f45, 0x9ad070, -0.5); }
    for (const [x, z] of [[-0.01, 0.065], [0.09, 0.062]]) bloom(T, mat(x, 0.094, z, 0.3), 0.015, DAISY);
    geo(g, mat(0, 0.046, 0), new THREE.LatheGeometry([[0.13, 0], [0.131, 0.09], [0.12, 0.14], [0.088, 0.183], [0.045, 0.203], [0.0005, 0.207]].map(([a, b]) => new THREE.Vector2(a, b)), 30), 0xe6f8ff);
    ball(T, mat(0, 0.262, 0), 0.015, 0xe8c070, 0, 0, 0, 1, 1, 1);
  },
  /** 🖼️ 貝殼相框：木框一圈貝殼，中間是湖畔的小畫 */
  shellframe(T) {
    const [w, h, y] = [0.18, 0.24, 0.175];
    frame(T, w, h, 0.042, y, [0xd8c4a4, 0xf6ead2], [0xbfe6f4, 0xd8f2fa]);
    const F = (x, yy, z = 0.008) => mat(x, y + yy, z);
    paint(T, F(0, 0, 0.0055), new THREE.PlaneGeometry(w, 0.1).translate(0, -0.07, 0), (a, b) => mix(0x4fa8c8, 0x8ad4e4, (b + 0.12) * 10)); // 湖
    ball(T, F(0.045, 0.07), 0.02, 0xffe08a, 0, 0, 0, 1, 1, 0.12);
    for (const [x, q, s] of [[-0.05, 0.075, 1], [-0.03, 0.07, 0.8], [-0.068, 0.068, 0.75]]) ball(T, F(x, q), 0.017 * s, 0xffffff, 0, 0, 0, 1.3, 0.7, 0.12, LOW);
    for (const [x, r, c] of [[-0.06, 0.05, 0x7ab86a], [0.01, 0.036, 0x94cc7e], [0.07, 0.044, 0x6aa85e]]) ball(T, F(x, -0.022, 0.006), r, c, 0, 0, 0, 1, 0.75, 0.05);
    paint(T, F(0, -0.1, 0.0075), new THREE.PlaneGeometry(w, 0.045), () => C(0xf4e2b8)); // 沙灘
    stem(T, [[0.05, y - 0.105, 0.012], [0.052, y - 0.06, 0.016], [0.046, y - 0.025, 0.018]], 0.004, 0x5fa04f, 5);
    leaf(T, F(0.05, -0.08, 0.014).multiply(mat(0, 0, 0, -H2 + 0.3, 0.9)), 0.04, 0.016);
    bloom(T, F(0.046, -0.02, 0.02).multiply(mat(0, 0, 0, H2 - 0.1)), 0.03, SUN);
    const c = [[0xf48fae, 0xffe0ea], [0xf0a088, 0xffe8d8], [0xe0b080, 0xfff4e0], [0x8ac4d8, 0xecfaff]];
    const at = [];
    for (let i = 0; i < 5; i++) at.push([-0.088 + i * 0.044, 0.142, 0], [-0.088 + i * 0.044, -0.142, Math.PI]);
    for (let i = 0; i < 5; i++) at.push([-0.112, -0.096 + i * 0.048, H2], [0.112, -0.096 + i * 0.048, -H2]);
    at.forEach(([x, q, r], i) => {
      const [a, b] = c[(i * 3 + (i >> 1)) % 4];
      if (i === 0 || i === 3) starfish(T, F(x - 0.012 * Math.sign(-x), q, 0.022).multiply(mat(0, 0, 0, 0, 0, 0.3)), 0.032, i ? 0xf47a8a : 0xf49a5a);
      else if (i % 5 === 4) conch(T, F(x * 0.97, q * 0.97, 0.024).multiply(mat(0, 0, 0, 0, 0, r + 0.4)), 0.026, a, b);
      else fan(T, F(x, q, 0.014).multiply(mat(0, 0, 0, 0, 0, r + (hash(i) - 0.5) * 0.5)).multiply(mat(0, -0.02, 0)), 0.042, a, b, 5);
    });
    for (let i = 0; i < 14; i++) { const a = hash(i, 5) * TAU; ball(T, F(Math.sign(Math.cos(a)) * (0.098 + hash(i) * 0.02), Math.sin(a) * 0.13, 0.02), 0.0055, 0xfffaf0, 0, 0, 0, 1, 1, 1, TINY); }
  },
  /** 💡 寶特瓶小燈：兩個瓶子，裡面有葉子、螢火蟲 */
  bottle_lamp(T, g, L) {
    [[-0.062, 0, 0.2], [0.062, 0.018, -0.3]].forEach(([x, z, r], k) => {
      const M = mat(x, 0, z, 0, r);
      geo(g, M, lathe([[0.0005, 0.004], [0.042, 0.004], [0.05, 0.018], [0.046, 0.05], [0.05, 0.075], [0.046, 0.1], [0.05, 0.13], [0.045, 0.155], [0.02, 0.188], [0.0185, 0.205]], 20, 26), 0xb8e4ff);
      geo(T, M, new THREE.CylinderGeometry(0.023, 0.023, 0.024, 14).translate(0, 0.215, 0), k ? 0xf08a6a : 0x4a8ad8);
      geo(T, M.clone().multiply(mat(0, 0.204, 0, H2)), new THREE.TorusGeometry(0.022, 0.003, 5, 16), 0xffffff);
      geo(T, M.clone().multiply(mat(0, 0.158, 0, H2)), new THREE.TorusGeometry(0.044, 0.0045, 5, 20), 0xe8d0a0); // 麻繩
      ball(T, M, 0.009, 0xe8d0a0, 0, 0.156, 0.048, 1.6, 0.8, 0.8, LOW);
      moss(T, M.clone().multiply(mat(0, 0.018, 0)), 0.04, 0.016, 0.04);
      for (let i = 0; i < 4; i++) leaf(T, M.clone().multiply(mat(0, 0.022, 0, 0, i * 1.7 + k)).multiply(mat(0, 0, 0, -1.0)), 0.06, 0.018, 0x4f8f45, 0x9ad070, -0.4);
      for (let i = 0; i < 4; i++) {
        const a = i * 2.1 + k * 1.3;
        const [fx, fy, fz] = [Math.sin(a) * 0.022, 0.05 + i * 0.03, Math.cos(a) * 0.022];
        ball(L, M, 0.0105, 0xe4ff8a, fx, fy, fz, 1, 0.9, 1, LOW);
        ball(T, M, 0.0075, 0x3a3030, fx, fy + 0.011, fz, 1, 0.8, 1, LOW);
        for (const s of [-1, 1]) ball(T, M, 0.007, 0xf0f8ff, fx + s * 0.009, fy + 0.014, fz, 1.2, 0.3, 0.8, TINY);
      }
    });
  },
  /** 🥫 鋁罐小盆栽 */
  can_planter(T) {
    [[-0.052, -0.005, 0xd8483e, 0], [0.062, 0.01, 0x4a7ec8, 1]].forEach(([x, z, c, k]) => {
      const M = mat(x, 0, z, 0, k ? -0.35 : 0.25);
      paint(T, M, lathe([[0.0005, 0], [0.037, 0], [0.042, 0.008], [0.042, 0.038], [0.042, 0.042], [0.042, 0.078], [0.042, 0.082], [0.042, 0.108], [0.038, 0.12], [0.041, 0.125]], 24, 28), (a, b, d) => (b < 0.01 || b > 0.112 ? C(0xdfe5ea) : Math.abs(b - 0.06) < 0.02 ? C(0xfff8ec) : mix(c, 0xffffff, 0.08)));
      geo(T, M.clone().multiply(mat(0, 0.124, 0, H2)), new THREE.TorusGeometry(0.0405, 0.0035, 5, 24), 0xeef2f6);
      face(T, M.clone().multiply(mat(0, 0.062, 0.0425)), 0.62);
      ball(T, M, 0.038, 0x5a4030, 0, 0.115, 0, 1, 0.3, 1);
      const fl = k ? [[0, 0.205, 0, PINK, 0.036], [0.03, 0.175, 0.012, PURP, 0.026], [-0.028, 0.168, 0.014, PINK, 0.024]] : [[0, 0.21, 0, SUN, 0.04], [0.03, 0.17, 0.014, DAISY, 0.026], [-0.03, 0.178, 0.008, DAISY, 0.028]];
      for (const [fx, fy, fz, o, s] of fl) {
        stem(T, T3([[fx * 0.3, 0.115, 0], [fx * 0.5, (fy + 0.115) / 2, fz * 0.4], [fx, fy, fz]], M), 0.0036, 0x5fa04f, 5);
        bloom(T, M.clone().multiply(mat(fx, fy, fz, 0.85, fx * 8)), s, o);
      }
      for (let i = 0; i < 6; i++) leaf(T, M.clone().multiply(mat(0, 0.118, 0, 0, i * 1.05 + 0.3)).multiply(mat(0, 0, 0.008, -0.55)), 0.05, 0.022, 0x4f8f45, 0x9ad070, -0.35);
    });
  },
  /** 🧺 漁網吊籃：網子編的籃子，裡面裝滿貝殼 */
  net_basket(T) {
    hanger(T, 1.2, 0.3);
    const O = mat(0.3, 0.86, 0);
    const R = 0.155;
    const wall = (u) => [R * Math.sin(u * H2) ** 0.75, -0.13 * Math.cos(u * H2)];
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const P = []; for (let j = 0; j <= 7; j++) { const u = 0.12 + (j / 7) * 0.88; const a = (i / 12) * TAU + s * u * 0.9; const [r, y] = wall(u); P.push([Math.sin(a) * r, y, Math.cos(a) * r]); } T.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(T3(P, O).map((p) => new THREE.Vector3(...p))), 7, 0.0036, 4), i % 3 ? 0x5fa08a : 0x88c4ae); }
    geo(T, O.clone().multiply(mat(0, 0.002, 0, H2)), new THREE.TorusGeometry(R, 0.011, 7, 30), 0xc8a070);
    for (let i = 0; i < 10; i++) geo(T, O.clone().multiply(mat(Math.sin(i * 0.628) * R, 0.002, Math.cos(i * 0.628) * R, 0, i * 0.628 + H2)), new THREE.TorusGeometry(0.0135, 0.0035, 4, 8), 0xf0e4cc);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; cord(T, T3([[Math.sin(a) * R, 0.004, Math.cos(a) * R], [Math.sin(a) * R * 0.45, 0.17, Math.cos(a) * R * 0.45], [0, 0.285, 0]], O), 0.0045, 0xe8dcc4); }
    ball(T, O, 0.016, 0xe8dcc4, 0, 0.275, 0, 1, 1.2, 1, LOW);
    for (const [a, c] of [[0.9, 0xe8604a], [-0.7, 0xf4f0e8]]) ball(T, O, 0.027, c, Math.sin(a) * (R + 0.012), -0.032, Math.cos(a) * (R + 0.012), 1, 1.1, 1);
    const S = [[0, 0, 0xf48fae, 0xffe0ea], [0.07, 0.03, 0xf0a088, 0xffe8d8], [-0.07, 0.04, 0xe0b080, 0xfff4e0], [0.03, -0.07, 0x8ac4d8, 0xecfaff], [-0.05, -0.05, 0xf0a088, 0xffe8d8], [0.02, 0.085, 0x8ac4d8, 0xecfaff]];
    paint(T, O.clone().multiply(mat(0, -0.05, 0)), new THREE.SphereGeometry(1, 16, 8).scale(0.115, 0.045, 0.115), (x, y, z) => mix(0xe8d4a8, 0xfff0d0, hash(Math.round(x * 99), Math.round(z * 99))));
    S.forEach(([x, z, a, b], i) => (i % 3 === 2 ? conch(T, O.clone().multiply(mat(x, -0.005, z, 0.5, i, 0.9)), 0.05, a, b) : fan(T, O.clone().multiply(mat(x, -0.022, z, -0.75, i * 1.1)), 0.085, a, b)));
    starfish(T, O.clone().multiply(mat(-0.02, 0.022, 0.05, -0.9, 0, 0.3)), 0.042, 0xf49a5a);
  },
  /** 🩴 拖鞋花盆：藍白拖裡長出小花 */
  slipper_pot(T) {
    const S = new THREE.Shape();
    S.moveTo(-0.042, -0.13);
    S.bezierCurveTo(-0.062, -0.06, -0.045, 0, -0.062, 0.06);
    S.bezierCurveTo(-0.075, 0.15, 0.06, 0.165, 0.066, 0.07);
    S.bezierCurveTo(0.068, 0.0, 0.045, -0.04, 0.05, -0.105);
    S.bezierCurveTo(0.045, -0.16, -0.03, -0.16, -0.042, -0.13);
    const E = (d, c, y, k) => geo(T, mat(0, y, 0, H2).multiply(mat(0, 0, 0, 0, 0, 0)), new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: true, bevelSize: k, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 10 }), c);
    E(0.014, 0xf6f2e6, 0.02, 0.005);
    E(0.008, 0x4a86d0, 0.036, 0.001);
    // 鞋面：一條寬寬的帶子（前面 1/3），拱起來
    const [P, I] = [[], []];
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 5; j++) { const a = (i / 12) * Math.PI; const w = j / 5; P.push(-Math.cos(a) * 0.071 * (1 - 0.42 * w ** 3) + 0.002, 0.026 + Math.sin(a) ** 0.8 * 0.056 * (1 - 0.72 * w ** 2.2), -0.005 + w * 0.128 + Math.sin(a) * 0.012); }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; I.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); }
    for (const k of [1, 0.93]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); paint(T, mat(0, (1 - k) * 0.02, 0).multiply(new THREE.Matrix4().makeScale(k, k, 1)), g, (x, y, z, nx, ny, nz, i) => (i % 6 === 1 ? C(0xfff8ec) : mix(0x3f78c4, 0x7ab0ea, y * 9))); }
    face(T, mat(0.002, 0.0605, 0.0975, -0.8), 0.62);
    paint(T, mat(0.0, 0.036, -0.058), rockGeo(0.047, 0.026, 0.064, 4, 0.1, 16), (x, y, z) => mix(0x5a4030, 0x8a6448, hash(Math.round(x * 150), Math.round(z * 150))));
    moss(T, mat(0.012, 0.052, -0.03), 0.036, 0.014, 0.026);
    for (const [x, y, z, o, s] of [[-0.022, 0.16, -0.05, SUN, 0.036], [0.03, 0.135, -0.085, DAISY, 0.03], [0.02, 0.12, -0.025, PINK, 0.027], [-0.028, 0.108, -0.1, BLUE, 0.022]]) {
      stem(T, [[x * 0.5, 0.05, z], [x * 0.7, y * 0.7, z - 0.004], [x, y, z]], 0.0036, 0x5fa04f, 5);
      bloom(T, mat(x, y, z, 0.75, x * 9), s, o);
    }
    for (let i = 0; i < 9; i++) leaf(T, mat(Math.sin(i * 2.2) * 0.022, 0.054, -0.06 + Math.cos(i * 2.2) * 0.034, 0, i * 0.8).multiply(mat(0, 0, 0, -0.7)), 0.048, 0.019, 0x4f8f45, 0x9ad070, -0.35);
  },
  /** 🍄 發光蘑菇燈：月光小菇長在木頭上 */
  glowmush_lamp(T, g, L) {
    paint(T, mat(), lathe([[0.0005, 0], [0.112, 0], [0.108, 0.02], [0.1, 0.05], [0.094, 0.06]], 22, 12), (x, y, z) => mix(0x6a4630, 0x9a6c46, 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 17 + y * 30))); // 樹皮
    paint(T, mat(0, 0.0605, 0), new THREE.RingGeometry(0.0005, 0.096, 26, 9).rotateX(-H2), (x, y, z) => mix(0xd8b088, 0xf0d4ac, 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 380))); // 年輪
    moss(T, mat(-0.05, 0.06, -0.035), 0.05, 0.016, 0.042);
    moss(T, mat(0.02, 0.06, 0.066), 0.034, 0.012, 0.022);
    const o = { T2: L, stalk: 0xe8fff6, dots: 6, dotC: 0xeafffa };
    shroom(T, mat(0, 0.058, -0.005), 1.25, 0x7ce8d4, { ...o, smile: true });
    shroom(T, mat(0.066, 0.056, 0.035, 0, 0.3, -0.12), 0.68, 0x8af0dc, { ...o, dots: 4, smile: true });
    shroom(T, mat(-0.062, 0.058, 0.035, 0, -0.3, 0.12), 0.58, 0x9af0e4, { ...o, dots: 3 });
    for (let i = 0; i < 4; i++) leaf(T, mat(0.03, 0.06, -0.06, 0, i * 0.9 + 2.2).multiply(mat(0, 0, 0, -0.8)), 0.045, 0.014, 0x4f8f45, 0x9ad070, -0.4);
  },
  /** 🖼️ 昆蟲標本框：藍蝶（翅膀另外放）＋獨角仙＋瓢蟲、小標籤 */
  bug_frame(T) {
    frame(T, 0.25, 0.19, 0.03, 0.14, WOOD, [0xf6ecd6, 0xfffaee]);
    for (const [x, w] of [[-0.05, 0.05], [0.088, 0.036], [0.028, 0.026]]) {
      geo(T, mat(x, x > 0.05 ? 0.062 : x > 0 ? 0.075 : 0.068, 0.006), new THREE.BoxGeometry(w, 0.013, 0.002), 0xffffff);
      geo(T, mat(x, x > 0.05 ? 0.062 : x > 0 ? 0.075 : 0.068, 0.0074), new THREE.BoxGeometry(w * 0.7, 0.0026, 0.001), 0x8a7a6a);
    }
    for (const s of [-1, 1]) for (const q of [-1, 1]) ball(T, mat(s * 0.14, 0.14 + q * 0.11, 0.016), 0.007, 0xe8c070, 0, 0, 0, 1, 1, 0.6, LOW);
  },
  /** 🌸 押花畫：壓平的野花、葉子、和紙 */
  pressed_flower(T) {
    frame(T, 0.216, 0.276, 0.032, 0.18, DRIFT, [0xf8f0de, 0xfffcf2]);
    const Z = 0.0075;
    const flat = (x, y, s, o) => bloom(T, mat(x, y, Z + 0.001, H2).multiply(new THREE.Matrix4().makeScale(1, 0.35, 1)), s, o, 0.05);
    const L = (x, y, a, len, w, c1, c2) => leaf(T, mat(x, y, Z, 0, 0, a).multiply(mat(0, 0, 0, -H2 + 0.03)), len, w, c1, c2, 0);
    for (const [x, y, o, s, b] of [[-0.052, 0.262, PINK, 0.036, -0.018], [0.05, 0.235, SUN, 0.036, 0.012], [0.0, 0.196, PURP, 0.032, 0], [-0.062, 0.175, DAISY, 0.03, -0.01], [0.066, 0.168, BLUE, 0.026, 0.016], [0.006, 0.285, BLUE, 0.022, 0.0]]) {
      T.tube([[b, 0.075, Z], [(x + b) / 2 + b, (y + 0.075) / 2, Z], [x, y, Z]], 0.0026, 0x6a9a52, 8);
      flat(x, y, s, o);
    }
    for (const [x, y, a] of [[-0.028, 0.12, 0.9], [0.024, 0.125, -0.8], [-0.04, 0.15, 0.7], [0.042, 0.145, -0.9], [-0.01, 0.15, 0.3], [0.036, 0.19, -0.6], [-0.03, 0.215, 0.8]]) L(x, y, a, 0.045, 0.018, 0x5f9450, 0xa8cc80);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) L(0.085 - i * 0.0015, 0.066 + i * 0.012, s * 1.0 + 0.15, 0.022 - i * 0.002, 0.007, 0x8a9a5a, 0xc0c88a); // 小蕨葉
    geo(T, mat(0, 0.078, Z + 0.002), new THREE.BoxGeometry(0.044, 0.007, 0.004), 0xe890a4); // 小緞帶
    for (const s of [-1, 1]) ball(T, mat(s * 0.012, 0.079, Z + 0.004, 0, 0, s * 0.4), 0.0105, 0xf4a4b6, 0, 0, 0, 1.2, 0.65, 0.3, LOW);
    for (let i = 0; i < 5; i++) ball(T, mat([-0.085, 0.09, 0.03, -0.03, 0.082][i], [0.21, 0.275, 0.262, 0.24, 0.205][i], Z), 0.006, [0xffb8c8, 0xffe08a, 0xc8a8f0, 0xffb8c8, 0xffffff][i], 0, 0, 0, 1, 0.7, 0.15, TINY);
  },
  /** 🦪 珍珠貝殼燈：打開的大貝殼、軟墊上一顆發光的珍珠 */
  pearl_lamp(T, g, L) {
    const V2 = (M, out) => kit2.valve(T, M, { R: 0.2, open: 1.16, rib: 8, amp: 0.034, edge: 0.03, cup: 0.36, cOut: (u, v, w) => mix(0xf4a8b0, 0xfff0e6, u * 0.8 + w * 0.12), cIn: (u) => mix(0xffe0e8, 0xfffaf4, u).lerp(C(0xd8e8ff), out ? 0.15 : 0.3) });
    V2(mat(0, 0.074, -0.1, H2 + 0.0).multiply(mat(0, 0, 0, 0, 0, 0)), 1); // 下殼：鼓起來那面朝下
    V2(mat(0, 0.076, -0.1, -0.32).multiply(mat(0, 0, 0, 0, Math.PI)), 0); // 上殼：往後掀開，裡面朝前
    ball(T, mat(0, 0.076, -0.1), 0.022, 0xe89aa4, 0, 0, 0, 2.2, 0.8, 0.8);
    ball(T, mat(0, 0.062, -0.012), 0.1, 0xffc4d2, 0, 0, 0, 1.05, 0.22, 0.72); // 軟軟的墊子
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; ball(T, mat(Math.sin(a) * 0.105, 0.072, -0.02 + Math.cos(a) * 0.072), 0.021, i % 2 ? 0xffd4de : 0xffb8c8, 0, 0, 0, 1, 0.6, 1, LOW); }
    ball(L, mat(0, 0.12, -0.015), 0.05, 0xfff8ec, 0, 0, 0);
    ball(L, mat(0, 0.12, -0.015), 0.012, 0xffffff, -0.018, 0.024, 0.036, 1, 1, 0.6, LOW);
    for (const [x, y, z, r] of [[-0.066, 0.094, 0.034, 0.014], [0.07, 0.092, 0.03, 0.012], [0.05, 0.09, 0.052, 0.009]]) ball(T, mat(x, y, z), r, 0xfff4f0, 0, 0, 0);
    paint(T, mat(), new THREE.SphereGeometry(1, 24, 5, 0, TAU, 0, H2).scale(0.17, 0.016, 0.15), (x, y, z) => mix(0xe8d4a8, 0xfff2d4, hash(Math.round(x * 90), Math.round(z * 90))));
    starfish(T, mat(0.125, 0.02, 0.075, -H2 + 0.15, 0, 0.4), 0.034, 0xf49a5a);
    conch(T, mat(-0.125, 0.026, 0.07, 0.3, 0.4, 1.1), 0.032, 0x8ac4d8, 0xecfaff);
  },
};

export const CRAFT_NEW = Object.keys(D);
const made = new Map();
const MATS = {};
const M = (k, make) => (MATS[k] ??= markShared(make()));

/** 把蟲放進標本框：形狀、翅膀貼圖跟森林共用（清家具時留著） */
function pin(g, id, x, y, s, rz = 0) {
  const b = buildLampBug(id);
  b.obj.traverse((o) => o.isMesh && (markShared(o.geometry), o.material.map && markShared(o.material.map)));
  b.obj.position.set(x, y, 0.009);
  b.obj.rotation.z = rz;
  b.obj.scale.setScalar(s);
  for (const w of b.wings) w.w.rotation.y = -w.x * 0.22;
  g.add(b.obj);
}
export function buildCraft(id, g) {
  if (!D[id]) return false;
  if (!made.has(id)) {
    const P = [parts(), parts(), parts()];
    const used = [1, 0, 0];
    D[id](P[0], ...[1, 2].map((i) => new Proxy(P[i], { get: (o, k) => ((used[i] = 1), o[k]) })));
    made.set(id, P.map((p, i) => (used[i] ? markShared(slimGeo(p.done())) : null)));
  }
  const [body, glass, light] = made.get(id);
  g.add(new THREE.Mesh(body, M('body', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }))));
  if (light) g.add(new THREE.Mesh(light, M('light', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  if (glass) g.add(new THREE.Mesh(glass, M('glass', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.24, depthWrite: false }))));
  if (id === 'bug_frame') {
    pin(g, 'blue_morpho', -0.045, 0.146, 0.165, 0.06);
    pin(g, 'rhino', 0.082, 0.142, 0.2, -0.06);
    pin(g, 'ladybug', 0.026, 0.098, 0.09, 0.2);
  }
  return true;
}
