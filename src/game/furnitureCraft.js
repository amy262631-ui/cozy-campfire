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
const { C, mix, hash, mat, ring, blade, ball: ball0, geo, stem, face, lathe: lathe0, TAU } = kit;
/** 📱 作者 12/24 23:25「直接調輕」：小顆的用面數很少、但光影一樣圓的球；舊手機帳篷擺很多也順 */
const LOW = new THREE.SphereGeometry(1, 6, 4);
const TINY = new THREE.OctahedronGeometry(1, 0);
TINY.setAttribute('normal', TINY.attributes.position.clone());
const NUT = new THREE.SphereGeometry(1, 5, 3); // 編織、玉米粒
const BIG = new THREE.SphereGeometry(1, 12, 8);
const MID = new THREE.SphereGeometry(1, 8, 6);
const ball = (T, M, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, g = r < 0.02 ? LOW : r < 0.045 ? MID : undefined) => ball0(T, M, r, c, x, y, z, sx, sy, sz, g);
const { paint, rockGeo: rock0, T3 } = kit2;
const lathe = (pts, n = 18, m = 14) => lathe0(pts, Math.min(n, 20), m > 24 ? m : Math.ceil(m * 0.72));
const rockGeo = (a, b, c, seed, amp, n) => rock0(a, b, c, seed, amp, Math.max(8, Math.round(n * 0.75)));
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
  paint(T, M, new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 1 }).translate(0, 0, -d / 2 + r), typeof c === 'number' ? () => C(c) : grain(c, ax));
}
/** 漂流木：彎彎的、粗細不一 */
function drift(T, pts, r, c = DRIFT, n = 14) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(cv, n, r, 7);
  const q = g.attributes.position;
  for (let i = 0; i <= n; i++) {
    const o = cv.getPointAt(i / n);
    const k = 0.9 + 0.16 * Math.sin(i * 1.9 + pts[0][0] * 20);
    for (let j = 0; j <= 7; j++) { const e = i * 8 + j; q.setXYZ(e, o.x + (q.getX(e) - o.x) * k, o.y + (q.getY(e) - o.y) * k, o.z + (q.getZ(e) - o.z) * k); }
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
  ring(T, M, o.n, { len: s * o.len, w: s * o.w, prof: o.prof, c1: o.c1, c2: o.c2, cup: 0.12, nl: 3, nw: 2 }, { r0: s * 0.24, lift });
  if (o.n > 9) ring(T, M, o.n, { len: s * o.len * 0.82, w: s * o.w, prof: o.prof, c1: o.c1, c2: mix(o.c2, 0xffffff, 0.3), cup: 0.12, nl: 2, nw: 2 }, { r0: s * 0.22, lift: lift + 0.25, a0: 0.28, y: s * 0.03 });
  ball(T, M, s * (o.cr ?? 0.27), o.core, 0, s * 0.05, 0, 1, 0.6, 1, LOW);
  for (let i = 0; i < 4; i++) ball(T, M, s * 0.06, mix(o.core, 0xffffff, 0.45), Math.sin(i * 1.57) * s * 0.14, s * 0.2, Math.cos(i * 1.57) * s * 0.14, 1, 0.8, 1, TINY);
}
const leaf = (T, M, len, w, c1 = 0x4f8f45, c2 = 0x9ad070, bend = -0.1) => blade(T, M, { len, w, prof: 'oval', c1, c2, cup: 0.2, bend, nl: 4, nw: 2 });
/** 扇貝（尖端在下、開口朝 +y、鼓起來那面朝 +z） */
function fan(T, M, r, c1, c2, rib = 6) {
  const [nu, nv] = [4, rib * 2];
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
  const g = new THREE.ExtrudeGeometry(kit2.starS(r, 0.42), { depth: r * 0.12, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 1 });
  paint(T, M, g, (x, y) => mix(c, 0xffffff, 0.45 - (Math.hypot(x, y) / r) * 0.4));
  for (let i = 0; i < 5; i++) ball(T, M, r * 0.07, mix(c, 0xffffff, 0.7), Math.cos(i * 1.2566 + H2) * r * 0.45, Math.sin(i * 1.2566 + H2) * r * 0.45, r * 0.25, 1, 1, 0.6, TINY);
}
/** 蘑菇：圓傘、菌褶、柄、（大朵的）小臉。cap 畫在 T2（要發光的另外放） */
function shroom(T, M, s, cap, { T2 = T, dots = 0, dotC = 0xffffff, smile = false, stalk = 0xfff4e0, h = 1, seg = 20 } = {}) {
  const y = 0.1 * s * h;
  paint(T, M, lathe([[0.0005, 0], [0.026 * s, 0], [0.024 * s, y * 0.4], [0.017 * s, y * 0.85], [0.018 * s, y * 1.05]], Math.min(12, seg), seg < 16 ? 4 : 8), (a, b) => mix(stalk, 0xe8d0b0, 0.35 - (b / y) * 0.35));
  paint(T2, M.clone().multiply(mat(0, y * 0.9, 0)), lathe([[0.07 * s, 0.0], [0.077 * s, 0.01 * s], [0.07 * s, 0.032 * s], [0.045 * s, 0.056 * s], [0.0005, 0.066 * s]], seg, seg < 16 ? 9 : 12), (a, b) => mix(cap, 0xffffff, (b / (0.066 * s)) * 0.3));
  paint(T2, M.clone().multiply(mat(0, y * 0.9, 0)), lathe([[0.012 * s, 0.012 * s], [0.045 * s, 0.006 * s], [0.07 * s, 0.0]], seg, seg < 16 ? 2 : 4), (a, b, z) => mix(0xfff0d8, 0xe0c090, Math.sin(Math.atan2(a, z) * 20) > 0 ? 0.5 : 0));
  for (let i = 0; i < dots; i++) { const a = i * 2.4 + 0.3; const q = i ? 0.028 + (i % 3) * 0.012 : 0; ball(T2, M, (0.0105 - (i % 3) * 0.002) * s, dotC, Math.sin(a) * q * s, y * 0.9 + Math.sqrt(Math.max(0, 1 - (q / 0.079) ** 2)) * 0.064 * s, Math.cos(a) * q * s, 1, 0.55, 1, LOW); }
  if (smile) face(T, M.clone().multiply(mat(0, y * 0.52, 0.0215 * s)), 0.42 * s);
}
const moss = (T, M, rx, ry, rz, c1 = 0x4f8a3e, c2 = 0x9ccc66) => paint(T, M, rockGeo(rx, ry, rz, 2, 0.16, 12), (x, y, z) => mix(c1, c2, 0.35 + (y / ry) * 0.4 + hash(Math.round(x * 160), Math.round(z * 160)) * 0.25));
const pebbles = (T, L) => { for (const [x, y, z, r, c] of L) paint(T, mat(x, y, z), rockGeo(r, r * 0.62, r * 0.85, x * 90, 0.12, 10), (a, b) => mix(c, 0xffffff, 0.15 + (b / r) * 0.25)); };
/** 相框（中心 y；開口 w×h；面向 +z；後面有支架） */
function frame(T, w, h, t, y, c, paper) {
  for (const s of [-1, 1]) {
    bar(T, mat(0, y + s * (h / 2 + t / 2), 0), w + t * 2, t, 0.03, c, 'x');
    bar(T, mat(s * (w / 2 + t / 2), y, 0), t, h, 0.028, c, 'y');
  }
  paint(T, mat(0, y, 0), new THREE.PlaneGeometry(w + 0.004, h + 0.004, 3, 3).translate(0, 0, 0.004), (a, b) => mix(paper[0], paper[1], hash(Math.round(a * 60), Math.round(b * 60)) * 0.5 + 0.2));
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
        ball(L, M, 0.0105, 0xe4ff8a, fx, fy, fz, 1, 0.9, 1, MID);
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
    face(T, mat(0.002, 0.0665, 0.0965, -0.8), 0.64);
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
    const B = mat(0.027, 0.1, 0.012, 0, 0, 0.2);
    ball(T, B, 0.0125, 0xe8443c, 0, 0, 0, 1, 1.12, 0.6, MID);
    ball(T, B, 0.0075, 0x2a2428, 0, 0.0145, 0, 1.2, 0.8, 0.7);
    geo(T, B.clone().multiply(mat(0, -0.001, 0.0075)), new THREE.BoxGeometry(0.0013, 0.023, 0.001), 0x2a2428);
    for (const [x, y] of [[0.0055, 0.004], [-0.0055, 0.004], [0.006, -0.006], [-0.006, -0.006]]) ball(T, B, 0.0024, 0x2a2428, x, y, 0.0058, 1, 1, 0.5, TINY);
    for (const s of [-1, 1]) for (const y of [0.006, -0.001, -0.008]) T.tube([[0.027 + s * 0.011, 0.1 + y, 0.009], [0.027 + s * 0.019, 0.1 + y * 1.4, 0.007]], 0.0011, 0x2a2428, 1);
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
  // ---------- 第二批（作者 12/24 23:17「一起做」） ----------
  /** 🪨 小石塔：一顆一顆圓石頭，最上面一顆愛心石 */
  stonetower(T) {
    let y = 0;
    [[0.135, 0x8c8c88], [0.112, 0xb8a894], [0.092, 0x7a8c7e], [0.07, 0xdcd8ce], [0.05, 0xc89080]].forEach(([r, c], k) => {
      const h = r * 0.52;
      paint(T, mat(k % 2 ? 0.01 : -0.008, y + h, 0, 0, k * 1.3, (k % 2 ? 1 : -1) * 0.04), rockGeo(r, h, r * 0.88, k * 3 + 1, 0.07, 20), (x, yy, z) => mix(c, 0xffffff, 0.08 + Math.max(0, yy / h) * 0.2 + (Math.abs(yy / h + Math.sin(x * 26) * 0.12 - 0.15) < 0.09 && k % 2 === 0 ? 0.3 : 0)));
      y += h * 1.86;
    });
    paint(T, mat(0.004, y + 0.03, 0, -0.1), kit2.puffy(kit2.heartS(0.026), 0.012, 0.008), (a, b) => mix(0xf07a8a, 0xffc4cc, 0.5 + b * 14));
    moss(T, mat(-0.075, 0.095, 0.055, 0.5, 0, 0.5), 0.045, 0.014, 0.036);
    moss(T, mat(0.09, 0.018, 0.075), 0.04, 0.018, 0.03, 0x5a9a48, 0xb0d878);
    for (let i = 0; i < 5; i++) leaf(T, mat(0.1, 0.012, 0.075, 0, i * 1.2).multiply(mat(0, 0, 0, -0.9)), 0.05, 0.013, 0x4f8f45, 0x9ad070, -0.4);
    bloom(T, mat(-0.11, 0.045, 0.085, 0.5), 0.022, DAISY);
    stem(T, [[-0.11, 0, 0.08], [-0.112, 0.025, 0.08], [-0.11, 0.043, 0.085]], 0.003, 0x5fa04f, 3);
  },
  /** 🫙 莓果果醬罐：看得到一顆顆莓果、格子布蓋、小標籤 */
  jam(T, g) {
    paint(T, mat(), lathe([[0.0005, 0.006], [0.07, 0.006], [0.078, 0.02], [0.078, 0.13], [0.066, 0.142], [0.0005, 0.144]], 22, 14), (x, y) => mix(0x8a1430, 0xd8344e, y * 7));
    for (let i = 0; i < 16; i++) { const a = i * 2.4; const y = 0.03 + (i % 5) * 0.023; ball(T, mat(Math.sin(a) * 0.075, y, Math.cos(a) * 0.075), 0.0135, [0xe8405a, 0x6a4ab0, 0xf0607a, 0xc02848][i % 4], 0, 0, 0, 1, 1, 0.8, LOW); }
    geo(g, mat(), new THREE.LatheGeometry([[0.0005, 0], [0.082, 0], [0.088, 0.012], [0.088, 0.14], [0.074, 0.16], [0.072, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 26), 0xf4fbff);
    // 格子布：外圈波浪
    const [P, K, I] = [[], [], []];
    for (let i = 0; i <= 7; i++) for (let j = 0; j <= 48; j++) {
      const [u, a] = [i / 7, (j / 48) * TAU];
      const r = u < 0.6 ? (u / 0.6) * 0.078 : 0.078 + ((u - 0.6) / 0.4) * (0.03 + 0.008 * Math.cos(a * 12));
      const y = u < 0.6 ? 0.2 - u * u * 0.012 : 0.195 - ((u - 0.6) / 0.4) ** 1.4 * 0.034 + 0.004 * Math.cos(a * 12);
      P.push(Math.sin(a) * r, y, Math.cos(a) * r);
      const q = mix(0xe8485a, 0xfff6ee, (i % 2 ? 0.45 : 0) + (Math.floor(j / 2) % 2 ? 0.45 : 0.05));
      K.push(q.r, q.g, q.b);
    }
    for (let i = 0; i < 7; i++) for (let j = 0; j < 48; j++) { const a = i * 49 + j; I.push(a, a + 49, a + 1, a + 1, a + 49, a + 50); }
    const cl = new THREE.BufferGeometry();
    cl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    cl.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    cl.setIndex(I);
    cl.computeVertexNormals();
    T.own(cl);
    const lab = new THREE.CylinderGeometry(0.0895, 0.0895, 0.058, 14, 1, true, -0.5, 1.0).translate(0, 0.074, 0);
    paint(T, mat(), lab, () => C(0xfff8ec));
    ball(T, mat(0, 0.078, 0.091), 0.0125, 0xe8405a, 0, 0, 0, 1, 1.1, 0.35);
    for (let i = 0; i < 3; i++) leaf(T, mat(0, 0.09, 0.092, 0, 0, (i - 1) * 0.9).multiply(mat(0, 0, 0, -H2 + 0.2)), 0.014, 0.008, 0x4f8f45, 0x8ac060, 0);
  },
  /** 🎃 南瓜燈：一瓣一瓣的南瓜、笑臉會發光 */
  pumpkinlamp(T, g, L) {
    const G = new THREE.SphereGeometry(1, 44, 18);
    const q = G.attributes.position;
    for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; const a = Math.atan2(x, z); const k = (0.9 + 0.1 * Math.abs(Math.cos(a * 4.5))) * 0.15; const dip = 1 - 0.16 * Math.max(0, Math.abs(y) - 0.7) / 0.3; q.setXYZ(i, x * k, y * 0.115 * dip * (0.9 + 0.1 * Math.abs(Math.cos(a * 4.5))) + 0.112, z * k); }
    G.computeVertexNormals();
    paint(T, mat(), G, (x, y, z) => mix(0xd8661c, 0xffa840, 0.25 + 0.55 * Math.abs(Math.cos(Math.atan2(x, z) * 4.5)) + (y - 0.11) * 1.2));
    T.tube([[0, 0.2, 0], [0.004, 0.235, 0], [0.026, 0.262, 0.004]], 0.0145, 0x5a7a34, 6);
    leaf(T, mat(0.012, 0.218, 0.01, 0, 0.9).multiply(mat(0, 0, 0, -0.15)), 0.085, 0.06, 0x4f8f45, 0x9ad070, -0.3);
    T.tube([[-0.005, 0.215, 0.01], [-0.045, 0.235, 0.03], [-0.07, 0.215, 0.04], [-0.06, 0.2, 0.06], [-0.085, 0.195, 0.05]], 0.0035, 0x7aa84a, 14);
    const on = (x, y) => [x, y, Math.sqrt(Math.max(0, 1 - (x / 0.147) ** 2 - ((y - 0.112) / 0.113) ** 2)) * 0.15 - 0.002];
    for (const s of [-1, 1]) { ball(L, mat(...on(s * 0.05, 0.138)), 0.0185, 0xffe67a, 0, 0, 0, 1, 1.15, 0.45, BIG); ball(T, mat(...on(s * 0.083, 0.106)), 0.0145, 0xff8a7a, 0, 0, 0, 1.1, 0.65, 0.4, LOW); }
    const m = [];
    for (let i = -4; i <= 4; i++) m.push(on(i * 0.0135, 0.093 + Math.abs(i / 4) ** 2 * 0.021).map((v, j) => (j === 2 ? v + 0.004 : v)));
    L.tube(m, 0.008, 0xffe67a, 14);
  },
  /** 🌽 玉米吊飾：立桿上掛三支乾玉米、麻繩蝴蝶結 */
  cornhang(T) {
    paint(T, mat(), lathe([[0.0005, 0], [0.17, 0], [0.18, 0.02], [0.165, 0.045], [0.06, 0.056], [0.0005, 0.057]], 20, 12), grain(WOOD, 'y', 30));
    drift(T, [[0, 0.03, 0], [0.008, 0.45, 0], [-0.004, 0.85, 0], [0, 1.2, 0]], 0.032, WOOD, 12);
    ball(T, mat(0, 1.21, 0), 0.042, 0xa87448, 0, 0, 0);
    T.tube([[0, 1.08, 0.03], [0, 1.085, 0.075], [0, 1.06, 0.095]], 0.008, 0x8a5a34, 5);
    [[-0.075, -0.24, 0xffcf4a], [0.0, 0, 0xf4a83a], [0.075, 0.24, 0xffdc6a]].forEach(([x, rz, c], k) => {
      const M = mat(x * 0.35, 1.045, 0.095 + (k === 1 ? 0.022 : 0), 0, 0, rz);
      ball(T, M, 0.036, mix(c, 0xb87820, 0.35), 0, -0.19, 0, 1, 2.75, 1);
      for (let r = 0; r < 10; r++) for (let j = 0; j < 9; j++) { const u = r / 9; const rr = 0.037 * Math.sqrt(Math.max(0.12, 1 - (u * 1.86 - 0.93) ** 2)); const a = ((j + (r % 2) * 0.5) / 9) * TAU; ball(T, M, 0.0105, mix(c, 0xffffff, hash(r, j + k) * 0.35), Math.sin(a) * rr, -0.105 - u * 0.17, Math.cos(a) * rr, 1, 0.85, 0.8, TINY); }
      for (let i = 0; i < 5; i++) leaf(T, M.clone().multiply(mat(0, -0.04, 0, 0, i * 1.26 + k)).multiply(mat(0, 0, 0.01, H2 - 0.35)), 0.13, 0.05, 0xc8b070, 0xf0e4b0, 0.35);
      for (let i = 0; i < 3; i++) leaf(T, M.clone().multiply(mat(0, -0.03, 0, 0, i * 2.1)).multiply(mat(0, 0, 0, -1.1)), 0.075, 0.028, 0xc8b070, 0xf4ecc4, -0.2);
    });
    geo(T, mat(0, 1.03, 0.1, H2), new THREE.TorusGeometry(0.03, 0.009, 6, 16), 0xd84a4a);
    for (const s of [-1, 1]) { ball(T, mat(s * 0.032, 1.034, 0.13, 0, 0, s * 0.3), 0.025, 0xe85a5a, 0, 0, 0, 1.2, 0.72, 0.45); blade(T, mat(s * 0.008, 1.025, 0.135, 1.4).multiply(mat(0, 0, 0, 0, s * 0.3)), { len: 0.085, w: 0.022, prof: 'strap', c1: 0xe85a5a, c2: 0xff8a8a, cup: 0, nl: 4, nw: 2, notch: 0.2 }); }
    ball(T, mat(0, 1.032, 0.136), 0.012, 0xc83a3a, 0, 0, 0, 1, 1, 0.8, LOW);
  },
  /** 🧺 蔬菜籃：編織籃＋番茄、高麗菜、紅蘿蔔、馬鈴薯 */
  vegbasket(T) {
    for (let r = 0; r < 6; r++) for (let j = 0; j < 22; j++) { const u = r / 5; const R = 0.128 + u * 0.044; const a = ((j + (r % 2) * 0.5) / 22) * TAU; ball(T, mat(Math.sin(a) * R, 0.012 + r * 0.0215, Math.cos(a) * R, 0, a), 0.0215, (j + r) % 2 ? 0xc89a62 : 0xa87844, 0, 0, 0, 1.15, 0.58, 0.45, NUT); }
    paint(T, mat(), lathe([[0.0005, 0.001], [0.12, 0.001], [0.125, 0.01], [0.164, 0.115], [0.0005, 0.1]], 22, 10), () => C(0x7a5232));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; ball(T, mat(Math.sin(a) * 0.175, 0.134, Math.cos(a) * 0.175, 0, a, 0.5), 0.022, i % 2 ? 0xd8ac74 : 0xb88850, 0, 0, 0, 1.1, 0.6, 0.7, NUT); }
    T.tube([[-0.172, 0.13, 0], [-0.14, 0.24, 0], [0, 0.3, 0], [0.14, 0.24, 0], [0.172, 0.13, 0]], 0.0115, 0xb88850, 20);
    for (const s of [-1, 1]) bloom(T, mat(s * 0.17, 0.16, 0.012, H2, 0, 0), 0.022, DAISY);
    paint(T, mat(-0.062, 0.15, 0.062), rockGeo(0.052, 0.044, 0.052, 3, 0.03, 18), (x, y) => mix(0xd8342c, 0xff7a5a, 0.3 + y * 7));
    ring(T, mat(-0.062, 0.189, 0.062), 5, { len: 0.026, w: 0.011, prof: 'point', c1: 0x4f8f45, c2: 0x7ab850, cup: 0.1, nl: 4, nw: 2 }, { r0: 0.002, lift: -0.1 });
    const cb = mat(0.065, 0.152, -0.03);
    paint(T, cb, rockGeo(0.056, 0.052, 0.056, 5, 0.05, 16), (x, y) => mix(0x9ad070, 0xe4f4b8, 0.5 + y * 7));
    for (let i = 0; i < 8; i++) blade(T, cb.clone().multiply(mat(0, -0.03, 0, 0, i * 0.785)).multiply(mat(0, 0, 0.036, -1.15)), { len: 0.082, w: 0.075, prof: 'round', c1: 0xc8e8a0, c2: i % 2 ? 0x7ac05a : 0x94d070, mid: 0xe8f8d0, cup: 0.25, bend: 0.35, nl: 4, nw: 2 });
    for (const [x, z, r] of [[0.03, 0.098, 0.9], [0.078, 0.082, 0.5]]) { const M = mat(x, 0.142, z, 0, r, 0).multiply(mat(0, 0, 0, 0, 0, H2 - 0.25)); paint(T, M, lathe([[0.0005, -0.075], [0.012, -0.045], [0.022, 0.0], [0.026, 0.035], [0.018, 0.046], [0.0005, 0.048]], 12, 14), (a, b) => mix(0xf07a28, 0xffa850, 0.5 + 0.4 * Math.sin(b * 260))); for (let i = 0; i < 5; i++) leaf(T, M.clone().multiply(mat(0, 0.045, 0, 0, i * 1.26)).multiply(mat(0, 0, 0, -1.15)), 0.055, 0.014, 0x4f8f45, 0x9ad070, -0.1); }
    for (const [x, y, z, r] of [[-0.06, 0.142, -0.06, 0.044], [-0.005, 0.148, -0.095, 0.038]]) { paint(T, mat(x, y, z, 0, x * 20), rockGeo(r * 1.15, r * 0.85, r, r * 100, 0.08, 14), (a, b) => mix(0xb88a50, 0xe4c08a, 0.5 + b * 9)); for (let i = 0; i < 4; i++) ball(T, mat(x, y, z), 0.004, 0x8a6238, Math.sin(i * 1.7) * r * 0.85, r * 0.5, Math.cos(i * 1.7) * r * 0.65, 1, 0.5, 1, TINY); }
    face(T, mat(-0.062, 0.15, 0.1135), 0.55);
  },
  /** 🪵 漂流木小架：上面放得了東西（高度不變） */
  driftshelf(T) {
    for (const [x, z] of [[-0.31, 0.1], [0.31, 0.1], [-0.31, -0.1], [0.31, -0.1]]) drift(T, [[x * 1.03, 0, z * 1.1], [x * 0.98, 0.17, z], [x, 0.33, z * 1.04], [x * 0.98, 0.462, z]], 0.026, DRIFT, 10);
    for (let i = 0; i < 3; i++) { bar(T, mat(0, 0.475, -0.1 + i * 0.1), 0.75 - (i % 2) * 0.02, 0.05, 0.094, [mix(0xa58c72, 0xffffff, i * 0.06).getHex(), 0xd8c6aa], 'x'); bar(T, mat(0, 0.2, -0.085 + i * 0.085), 0.67 + (i % 2) * 0.02, 0.034, 0.08, DRIFT, 'x'); }
    for (const s of [-1, 1]) { drift(T, [[s * 0.31, 0.17, -0.12], [s * 0.312, 0.175, 0], [s * 0.31, 0.17, 0.12]], 0.018, DRIFT, 6); for (const z of [-0.1, 0.1]) for (let i = 0; i < 2; i++) geo(T, mat(s * 0.305, 0.17 + i * 0.012, z, H2), new THREE.TorusGeometry(0.03, 0.005, 4, 10), 0xf0e4cc); }
    pebbles(T, [[-0.2, 0.243, 0.02, 0.046, 0x9a9a94], [-0.13, 0.236, 0.055, 0.03, 0xc8b8a0], [-0.15, 0.237, -0.03, 0.034, 0x7a8c8e]]);
    fan(T, mat(0.12, 0.222, 0.03, -0.95, 0.3), 0.085, 0xf48fae, 0xffe0ea);
    conch(T, mat(0.215, 0.245, -0.01, 0.2, 0.5, 1.1), 0.042, 0x8ac4d8, 0xecfaff);
    starfish(T, mat(0.02, 0.228, 0.06, -H2 + 0.1, 0, 0.5), 0.034, 0xf49a5a);
  },
  /** 🛞 輪胎鞦韆：木架＋麻繩＋有胎紋的舊輪胎（坐的高度不變） */
  tire_swing(T) {
    for (const s of [-1, 1]) { drift(T, [[s * 0.42, 0, 0], [s * 0.392, 0.5, 0.006], [s * 0.372, 1.0, 0], [s * 0.35, 1.5, 0]], 0.038, DRIFT, 12); for (const z of [-1, 1]) drift(T, [[s * 0.42, 0.016, z * 0.17], [s * 0.41, 0.12, z * 0.085], [s * 0.4, 0.25, 0]], 0.02, DRIFT, 6); for (let i = 0; i < 4; i++) geo(T, mat(s * 0.355, 1.42 + i * 0.016, 0, H2 + s * 0.25), new THREE.TorusGeometry(0.042, 0.007, 4, 12), 0xf0e4cc); }
    drift(T, [[-0.46, 1.44, 0], [-0.15, 1.462, 0.006], [0.15, 1.448, 0], [0.46, 1.465, 0]], 0.036, DRIFT, 12);
    const tire = mat(0, 0.42, 0, H2);
    paint(T, tire, new THREE.TorusGeometry(0.2, 0.07, 10, 28), (x, y, z) => { const r = Math.hypot(x, y); return Math.abs(r - 0.2) < 0.034 && Math.abs(z) > 0.05 ? C(0x6a6a72) : mix(0x34343c, 0x52525c, 0.5 + z * 6); });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; for (const s of [-1, 1]) geo(T, mat(Math.sin(a) * 0.266, 0.42 + s * 0.022, Math.cos(a) * 0.266, 0, a, s * 0.5), new THREE.BoxGeometry(0.036, 0.018, 0.014), 0x2a2a32); }
    for (const s of [-1, 1]) { T.tube([[s * 0.12, 1.45, 0], [s * 0.13, 1.0, 0], [s * 0.185, 0.52, 0]], 0.0095, 0xe4d2a8, 10); for (let i = 0; i < 3; i++) geo(T, mat(s * 0.12, 1.445, -0.014 + i * 0.014, 0, H2), new THREE.TorusGeometry(0.044, 0.007, 4, 12), 0xe4d2a8), geo(T, mat(s * 0.2, 0.42, -0.014 + i * 0.014, 0, 0), new THREE.TorusGeometry(0.078, 0.0075, 4, 16), 0xe4d2a8); ball(T, mat(s * 0.187, 0.51, 0), 0.02, 0xd8c090, 0, 0, 0, 1, 1.1, 1, LOW); }
    for (let i = 0; i < 8; i++) { const x = -0.3 + i * 0.086; leaf(T, mat(x, 1.47, 0.02, 0.4, (i % 2 ? 1 : -1) * 0.8), 0.06, 0.03, i % 2 ? 0x4f8f45 : 0x6aa85a, 0x9ad070, -0.4); }
    for (const [x, o] of [[-0.24, DAISY], [0.02, PINK], [0.27, BLUE]]) bloom(T, mat(x, 1.478, 0.042, 1.0), 0.03, o);
  },
  /** 🍾 漂流瓶吊飾：玻璃瓶裡有沙、貝殼、一封小信 */
  bottle_charm(T, g) {
    hanger(T, 1.0, 0.24);
    const O = mat(0.24, 0.655, 0);
    geo(g, O, lathe([[0.0005, 0.002], [0.05, 0.002], [0.058, 0.014], [0.058, 0.1], [0.046, 0.128], [0.022, 0.15], [0.021, 0.178], [0.026, 0.184]], 22, 30), 0xb8f0d8);
    paint(T, O, lathe([[0.0005, 0.005], [0.048, 0.006], [0.054, 0.018], [0.052, 0.034], [0.03, 0.04], [0.0005, 0.042]], 18, 10), (x, y, z) => mix(0xe8d09a, 0xfff0cc, hash(Math.round(x * 160), Math.round(z * 160))));
    fan(T, O.clone().multiply(mat(-0.016, 0.04, 0.018, -0.35, 0.2, 0.2)), 0.042, 0xf48fae, 0xffe0ea, 5);
    starfish(T, O.clone().multiply(mat(0.024, 0.05, 0.02, -0.3, 0, 0.3)), 0.018, 0xf49a5a);
    geo(T, O.clone().multiply(mat(0.008, 0.085, -0.01, 0, 0, -0.5)), new THREE.CylinderGeometry(0.0125, 0.0125, 0.075, 10), 0xfff4da);
    geo(T, O.clone().multiply(mat(0.008, 0.085, -0.01, 0, 0, -0.5)).multiply(mat(0, 0, 0, H2)), new THREE.TorusGeometry(0.0135, 0.0035, 4, 10), 0xe85a5a);
    geo(T, O, new THREE.CylinderGeometry(0.0215, 0.018, 0.034, 12).translate(0, 0.19, 0), 0xc89a68);
    for (let i = 0; i < 3; i++) geo(T, O.clone().multiply(mat(0, 0.156 + i * 0.008, 0, H2)), new THREE.TorusGeometry(0.0235, 0.004, 4, 14), 0xe8d8b4);
    for (const s of [-1, 1]) T.tube([[0.24 + s * 0.023, 0.815, 0], [0.24 + s * 0.018, 0.87, 0], [0.24, 0.945, 0]], 0.0035, 0xe8d8b4, 5);
    for (const [y, c] of [[0.62, 0xfffaf0], [0.6, 0x8ac4d8]]) ball(T, mat(0.24, y, 0), 0.01, c, 0, 0, 0, 1, 1, 1, LOW);
    fan(T, mat(0.24, 0.592, 0, 0, 0, Math.PI), 0.045, 0xf0a088, 0xffe8d8, 5);
    cord(T, [[0.24, 0.66, 0], [0.24, 0.625, 0], [0.24, 0.585, 0]]);
  },
  /** ☂️ 雨傘吊燈：小花傘當燈罩、下面一串燈泡 */
  umbrella_lamp(T, g, L) {
    paint(T, mat(), lathe([[0.0005, 0], [0.17, 0], [0.18, 0.018], [0.165, 0.042], [0.05, 0.056], [0.0005, 0.057]], 22, 12), grain(WOOD, 'y', 30));
    geo(T, mat(0, 0.68, 0), new THREE.CylinderGeometry(0.0165, 0.02, 1.27, 10), 0x8a5a38);
    const N = 8;
    const [P, K, I] = [[], [], []];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= N * 6; j++) {
      const [u, a] = [i / 8, (j / (N * 6)) * TAU];
      const f = Math.abs(Math.cos((a * N) / 2)); // 1 在傘骨、0 在兩根中間
      const r = 0.31 * Math.sin(u * 1.32) / Math.sin(1.32) * (0.93 + 0.07 * f);
      P.push(Math.sin(a) * r, 1.22 + 0.2 * Math.cos(u * 1.45) - 0.022 * (1 - f) * u * -1, Math.cos(a) * r);
      const c = u > 0.86 ? C(0xfff4e0) : mix(0x4a5a9a, 0x7a90d0, 0.3 + u * 0.4 + (Math.floor((a / TAU) * N + 0.5) % 2) * 0.3);
      K.push(c.r, c.g, c.b);
    }
    const w = N * 6 + 1;
    for (let i = 0; i < 8; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    s.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    s.setIndex(I);
    s.computeVertexNormals();
    T.own(s);
    ball(T, mat(0, 1.432, 0), 0.02, 0xe8c070, 0, 0, 0, 1, 1.4, 1);
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU; const [x, z] = [Math.sin(a), Math.cos(a)]; T.tube([[x * 0.02, 1.4, z * 0.02], [x * 0.17, 1.355, z * 0.17], [x * 0.302, 1.25, z * 0.302]], 0.004, 0xc8ccd4, 5); ball(T, mat(x * 0.31, 1.243, z * 0.31), 0.0105, 0xe8c070, 0, 0, 0, 1, 1, 1, LOW); cord(T, [[x * 0.305, 1.24, z * 0.305], [x * 0.305, 1.21, z * 0.305], [x * 0.305, 1.19, z * 0.305]], 0.0025); ball(L, mat(x * 0.305, 1.176, z * 0.305), 0.018, i % 2 ? 0xffe08a : 0xffc8a0, 0, 0, 0, 1, 1.15, 1, LOW); }
    ball(L, mat(0, 1.2, 0), 0.055, 0xffe9a8, 0, 0, 0);
    geo(T, mat(0, 1.255, 0), new THREE.CylinderGeometry(0.03, 0.036, 0.03, 12), 0xe8c070);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.39; bloom(T, mat(Math.sin(a) * 0.19, 1.365, Math.cos(a) * 0.19, 0.55, a, 0, 1), 0.034, [DAISY, PINK][i % 2]); }
  },
  /** 🎐 浮標風鈴：釣魚浮球＋貝殼 */
  float_chime(T) {
    for (const s of [-1, 1]) drift(T, [[s * 0.29, 0, 0], [s * 0.265, 0.38, 0.008], [s * 0.272, 0.75, -0.006], [s * 0.26, 1.12, 0]], 0.032);
    drift(T, [[-0.34, 1.07, 0], [-0.1, 1.09, 0.008], [0.12, 1.075, 0], [0.34, 1.095, 0]], 0.03);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) geo(T, mat(s * 0.265, 1.065 + i * 0.013, 0, H2 + s * 0.3), new THREE.TorusGeometry(0.036, 0.006, 4, 12), 0xf0e4cc);
    for (const [x, y, r, c] of [[-0.14, 0.76, 0.062, 0xf08a3c], [0.14, 0.74, 0.062, 0x4a9ad0], [0, 0.64, 0.054, 0xe85a5a]]) {
      cord(T, [[x, 1.07, 0], [x + 0.003, 0.92, 0], [x, y - 0.13, 0]], 0.004);
      paint(T, mat(x, y, 0), new THREE.SphereGeometry(r, 20, 14), (a, b) => (Math.abs(b) < r * 0.16 ? C(0xffffff) : b > 0 ? mix(c, 0xffffff, 0.08 + b * 3) : C(0xfff8ee)));
      geo(T, mat(x, y + r, 0), new THREE.CylinderGeometry(0.0095, 0.0125, 0.022, 10), 0x3a3a44);
      ball(T, mat(x, y + r + 0.045, 0), 0.0125, 0xfffaf0, 0, 0, 0, 1, 1, 1, LOW);
      fan(T, mat(x, y - r - 0.018, 0, 0, 0, Math.PI), 0.052, 0xf48fae, 0xffe0ea, 5);
      face(T, mat(x, y - r * 0.32, r * 0.94, 0.3), 0.62);
    }
    for (const [x, y, a, b] of [[-0.07, 0.88, 0xf0a088, 0xffe8d8], [0.07, 0.9, 0x8ac4d8, 0xecfaff]]) { cord(T, [[x, 1.07, 0], [x, 1.0, 0], [x, y, 0]]); conch(T, mat(x, y - 0.03, 0), 0.04, a, b); starfish(T, mat(x, y - 0.1, 0), 0.03, 0xf4c04a); cord(T, [[x, y - 0.03, 0], [x, y - 0.05, 0], [x, y - 0.075, 0]]); }
  },
  /** 🪵 原木長凳（坐的高度不變）：剖半的樹幹、年輪、石頭腳、青苔 */
  log_bench(T) {
    const L0 = 0.75;
    const G = new THREE.CylinderGeometry(0.125, 0.125, L0, 26, 8, true).rotateZ(H2);
    const q = G.attributes.position;
    for (let i = 0; i < q.count; i++) { const [y, z] = [q.getY(i), q.getZ(i)]; const a = Math.atan2(z, y); const k = 1 + 0.035 * Math.sin(a * 7 + q.getX(i) * 6); q.setY(i, Math.min(y * k, 0.055)); q.setZ(i, z * k * 0.98); }
    G.computeVertexNormals();
    paint(T, mat(0, 0.3 - 0.055, 0), G, (x, y, z) => (y > 0.05 ? mix(0xd0a878, 0xecd0a4, 0.5 + 0.5 * Math.sin(z * 120 + Math.sin(x * 9) * 1.5)) : mix(0x74502f, 0xa87a50, 0.5 + 0.5 * Math.sin(Math.atan2(z, y) * 17 + Math.sin(x * 14)))));
    for (const s of [-1, 1]) {
      const c = new THREE.CircleGeometry(0.122, 30).rotateY((s * Math.PI) / 2);
      const e = c.attributes.position;
      for (let i = 0; i < e.count; i++) e.setY(i, Math.min(e.getY(i), 0.055));
      paint(T, mat((s * L0) / 2, 0.245, 0), c, () => C(0xe8cca0));
      for (const r of [0.03, 0.06, 0.09]) geo(T, mat((s * L0) / 2 + s * 0.001, 0.215, 0, 0, H2), new THREE.TorusGeometry(r * 0.85, 0.0032, 3, 22), 0xb88a5c);
      paint(T, mat(s * 0.25, 0.075, 0, 0, s), rockGeo(0.115, 0.085, 0.12, s * 3, 0.1, 20), (x, y) => mix(0x82827e, 0xb8b6ae, 0.5 + y * 5));
      pebbles(T, [[s * 0.25 + 0.1, 0.018, 0.1, 0.032, 0xa8a49c], [s * 0.25 - 0.1, 0.014, 0.11, 0.024, 0xc8b8a0]]);
      moss(T, mat(s * 0.27, 0.12, 0.09, 0.8), 0.05, 0.016, 0.035);
    }
    moss(T, mat(-0.3, 0.235, 0.118, H2 - 0.2), 0.07, 0.016, 0.04);
    shroom(T, mat(0.31, 0.17, 0.108, 0.5), 0.5, 0xe0483e, { dots: 5, smile: true });
    shroom(T, mat(0.345, 0.16, 0.098, 0.6, 0, -0.2), 0.34, 0xe0483e, { dots: 3 });
    for (let i = 0; i < 4; i++) leaf(T, mat(-0.34, 0.06, 0.1, 0, i * 0.8 - 0.8).multiply(mat(0, 0, 0, -1.0)), 0.08, 0.02, 0x4f8f45, 0x9ad070, -0.3);
  },
  /** 💎 水晶窗飾：木圈裡吊著水晶柱、湖玻璃 */
  crystal_sun(T, g, L) {
    paint(T, mat(), lathe([[0.0005, 0], [0.145, 0], [0.155, 0.018], [0.14, 0.042], [0.05, 0.055], [0.0005, 0.056]], 20, 12), grain(WOOD, 'y', 30));
    drift(T, [[0, 0.03, 0], [0.008, 0.4, 0], [-0.004, 0.8, 0], [0, 0.915, 0]], 0.026, WOOD, 10);
    const P = [];
    for (let k = 0; k < 2; k++) { P.length = 0; for (let i = 0; i <= 36; i++) { const a = (i / 36) * TAU; const b = a * 8 + k * Math.PI; P.push([Math.cos(a) * (0.185 + Math.cos(b) * 0.008), 1.1 + Math.sin(a) * (0.185 + Math.cos(b) * 0.008), Math.sin(b) * 0.008]); } T.tube(P.map((x) => [...x]), 0.0085, k ? 0xe8d49a : 0xc8a860, 48); }
    for (let i = 0; i < 7; i++) { const a = 3.5 + i * 0.4; leaf(T, mat(Math.cos(a) * 0.19, 1.1 + Math.sin(a) * 0.19, 0.012, 0, 0, a - H2 + 0.8).multiply(mat(0, 0, 0, -H2 + 0.4)), 0.055, 0.024, 0x5a9450, 0xa8d880, 0.1); }
    bloom(T, mat(-0.075, 0.935, 0.026, H2 - 0.15), 0.032, DAISY);
    bloom(T, mat(0.0, 0.915, 0.03, H2 - 0.15), 0.036, PURP);
    bloom(T, mat(0.075, 0.935, 0.026, H2 - 0.15), 0.03, BLUE);
    const gem = (x, y, r, h, a, b) => { for (const s of [1, -1]) { const G = new THREE.ConeGeometry(r, h * (s > 0 ? 0.35 : 0.65), 6).toNonIndexed(); if (s < 0) G.rotateX(Math.PI); G.translate(0, s > 0 ? h * 0.175 : -h * 0.325, 0); G.computeVertexNormals(); paint(L, mat(x, y, 0), G, (X, Y, Z, nx) => mix(a, b, 0.5 + nx * 0.5)); } cord(T, [[x, y + h * 0.33, 0], [x, y + h * 0.33 + 0.02, 0], [x, 1.1 + Math.sqrt(0.185 ** 2 - x * x), 0]], 0.0025); ball(T, mat(x, y + h * 0.36, 0), 0.0085, 0xe8c060, 0, 0, 0, 1, 1, 1, LOW); };
    gem(0, 1.1, 0.036, 0.13, 0xe4e8ff, 0xffffff);
    gem(-0.085, 1.12, 0.026, 0.09, 0x7accc4, 0xd0fff4);
    gem(0.085, 1.12, 0.026, 0.09, 0x9ab4f4, 0xe4ecff);
  },
  /** ☄️ 流星吊燈：發光的流星＋長尾巴、星星、月亮 */
  meteor_lamp(T, g, L) {
    const D2 = [0x3c3c5a, 0x6a6a90];
    paint(T, mat(), lathe([[0.0005, 0], [0.165, 0], [0.175, 0.018], [0.16, 0.042], [0.05, 0.056], [0.0005, 0.057]], 22, 12), (x, y, z) => mix(D2[0], D2[1], 0.4 + 0.3 * Math.sin(Math.atan2(x, z) * 3)));
    for (let i = 0; i < 9; i++) ball(L, mat(Math.sin(i * 2.4) * 0.05 * (1 + (i % 3) * 0.8), 0.05 - (i % 3) * 0.004, Math.cos(i * 2.4) * 0.05 * (1 + (i % 3) * 0.8)), 0.005, 0xfff2b8, 0, 0, 0, 1, 0.6, 1, TINY);
    T.tube([[0, 0.04, 0], [0, 0.7, 0], [0, 1.22, 0], [0.06, 1.36, 0], [0.18, 1.4, 0], [0.29, 1.365, 0]], 0.017, 0x5a5a80, 26);
    ball(T, mat(0.295, 1.362, 0), 0.02, 0xe8c070, 0, 0, 0, 1, 1, 1, LOW);
    cord(T, [[0.297, 1.35, 0], [0.297, 1.3, 0], [0.297, 1.21, 0]], 0.003, 0xc8c8e0);
    paint(L, mat(0.297, 1.13, 0), rockGeo(0.078, 0.076, 0.076, 7, 0.1, 14), (x, y, z) => mix(0xffd880, 0xfff8dc, 0.5 + Math.sin(x * 60) * Math.sin(y * 70) * 0.5));
    for (const [dx, dy, l, c, w] of [[0, 0, 0.27, 0xffe6a0, 0.07], [-0.02, 0.035, 0.2, 0xbfe0ff, 0.045], [0.03, -0.03, 0.2, 0xffc4d8, 0.045]]) blade(L, mat(0.297 + dx + 0.03, 1.13 + dy + 0.03, dx * 0.5, 0, H2, 0).multiply(mat(0, 0, 0, -0.75)), { len: l, w, prof: 'lance', c1: 0xfffbe8, c2: c, cup: 0.2, bend: 0.12, nl: 8, nw: 3 });
    const st = (x, y, r, c) => { geo(L, mat(x, y, 0, 0, 0, 0.2), new THREE.ExtrudeGeometry(kit2.starS(r, 0.5), { depth: r * 0.3, bevelEnabled: true, bevelSize: r * 0.14, bevelThickness: r * 0.14, bevelSegments: 1 }).translate(0, 0, -r * 0.15), c); };
    st(0.19, 1.13, 0.028, 0xa8f4e4); cord(T, [[0.19, 1.39, 0], [0.19, 1.25, 0], [0.19, 1.16, 0]], 0.0025, 0xc8c8e0);
    st(0.11, 1.22, 0.022, 0xffe08a); cord(T, [[0.11, 1.375, 0], [0.11, 1.3, 0], [0.11, 1.245, 0]], 0.0025, 0xc8c8e0);
    face(T, mat(0.297, 1.13, 0.079), 0.85);
  },
  /** ✨ 蘑菇夜燈（粉紅）：柄另外放，換色照舊 */
  mushlamp(T, g, L) {
    paint(L, mat(0, 0.128, 0), lathe([[0.138, 0], [0.15, 0.018], [0.138, 0.058], [0.09, 0.104], [0.0005, 0.122]], 30, 16), (x, y) => mix(0xff94ba, 0xffc4da, y * 8));
    paint(T, mat(0, 0.128, 0), lathe([[0.03, 0.022], [0.09, 0.012], [0.138, 0]], 30, 4), (x, y, z) => mix(0xffe8d8, 0xf0b8b8, Math.sin(Math.atan2(x, z) * 24) > 0 ? 0.55 : 0));
    for (const [a, q, r] of [[0, 0, 0.026], [0.5, 0.078, 0.021], [1.8, 0.09, 0.017], [3.0, 0.075, 0.021], [4.2, 0.088, 0.018], [5.4, 0.08, 0.02]]) ball(L, mat(Math.sin(a) * q, 0.128 + 0.122 * Math.sqrt(Math.max(0, 1 - (q / 0.152) ** 2)) - 0.004, Math.cos(a) * q), r, 0xffffff, 0, 0, 0, 1, 0.42, 1, LOW);
    face(T, mat(0, 0.078, 0.052), 1.15);
    for (let i = 0; i < 5; i++) leaf(T, mat(0.045, 0.002, 0.02, 0, i * 0.8 + 0.4).multiply(mat(0, 0, 0, -0.7)), 0.045, 0.018, 0x4f8f45, 0x9ad070, -0.3);
    bloom(T, mat(-0.062, 0.02, 0.035, 0.5), 0.02, DAISY);
  },
  /** 🫙 螢火蟲燈罐：草地、小花，真的螢火蟲發著光 */
  jar(T, g, L) {
    geo(g, mat(), lathe([[0.0005, 0.002], [0.098, 0.002], [0.108, 0.018], [0.108, 0.17], [0.095, 0.2], [0.084, 0.21], [0.084, 0.226]], 28, 30), 0xeafaff);
    paint(T, mat(), lathe([[0.0005, 0.215], [0.09, 0.215], [0.094, 0.225], [0.092, 0.25], [0.082, 0.258], [0.0005, 0.259]], 24, 14), grain(WOOD, 'y', 40));
    for (let i = 0; i < 2; i++) geo(T, mat(0, 0.198 + i * 0.008, 0, H2), new THREE.TorusGeometry(0.095, 0.0045, 4, 26), 0xe8d4a4);
    for (const s of [-1, 1]) ball(T, mat(s * 0.018, 0.202, 0.1, 0, 0, s * 0.35), 0.016, 0xf0e0b4, 0, 0, 0, 1.15, 0.65, 0.5, LOW);
    moss(T, mat(0, 0.022, 0), 0.094, 0.02, 0.094);
    for (let i = 0; i < 11; i++) leaf(T, mat(Math.sin(i * 2.4) * 0.05, 0.03, Math.cos(i * 2.4) * 0.05, 0, i * 1.1).multiply(mat(0, 0, 0, -1.15)), 0.06 + (i % 3) * 0.02, 0.014, 0x4f8f45, 0xa8dc7a, -0.35);
    for (const [x, z, o] of [[0.04, 0.05, DAISY], [-0.045, 0.04, PINK]]) { stem(T, [[x, 0.03, z], [x, 0.05, z], [x, 0.068, z]], 0.003, 0x5fa04f, 3); bloom(T, mat(x, 0.07, z, 0.7), 0.02, o); }
    for (let i = 0; i < 6; i++) {
      const a = i * 2.2 + 0.4;
      const r = 0.035 + (i % 3) * 0.013;
      const M = mat(Math.sin(a) * r, 0.085 + i * 0.019, Math.cos(a) * r, 0, a, 0, 1);
      ball(L, M, 0.0145, 0xe0ff8a, 0, -0.006, 0, 1, 0.9, 1.15, MID);
      ball(T, M, 0.0095, 0x3a3434, 0, 0.006, 0.008, 1, 0.8, 1.2, LOW);
      ball(T, M, 0.0055, 0xf09a5a, 0, 0.007, 0.018, 1, 0.9, 0.9, TINY);
      for (const s of [-1, 1]) ball(T, M, 0.0105, 0xf4fbff, s * 0.012, 0.012, 0, 1.25, 0.25, 0.75, TINY);
    }
  },
  /** 🍄 蘑菇小夜燈（任務） */
  q_mushlamp(T, g, L) {
    paint(T, mat(0.01, 0, 0), lathe([[0.0005, 0], [0.142, 0], [0.15, 0.008], [0.144, 0.02], [0.0005, 0.024]], 26, 10), grain(WOOD, 'y', 34));
    moss(T, mat(0.0, 0.024, 0.0), 0.11, 0.016, 0.1);
    shroom(T, mat(-0.04, 0.03, 0), 1.28, 0xf4805c, { T2: L, dots: 8, smile: true, stalk: 0xfff6e4 });
    shroom(T, mat(0.066, 0.03, 0.03, 0, 0.3, -0.08), 0.82, 0xf8c45a, { T2: L, dots: 5, smile: true, stalk: 0xfff6e4 });
    shroom(T, mat(0.05, 0.03, -0.06, 0, 0, 0.05), 0.5, 0xf4805c, { T2: L, dots: 3 });
    for (let i = 0; i < 6; i++) leaf(T, mat(-0.09, 0.028, 0.045, 0, i * 0.9).multiply(mat(0, 0, 0, -0.95)), 0.05, 0.014, 0x4f8f45, 0x9ad070, -0.4);
    bloom(T, mat(0.0, 0.046, 0.088, 0.6), 0.02, DAISY);
    pebbles(T, [[0.1, 0.034, 0.07, 0.016, 0xa8a49c], [0.082, 0.032, 0.09, 0.011, 0xd0c0a8]]);
  },
  /** 🪨 打水漂石頭罐（任務） */
  q_stonejar(T, g) {
    geo(g, mat(), lathe([[0.0005, 0.002], [0.076, 0.002], [0.084, 0.014], [0.084, 0.165], [0.074, 0.19], [0.07, 0.202]], 26, 28), 0xeafaff);
    paint(T, mat(), lathe([[0.0005, 0.196], [0.08, 0.196], [0.086, 0.204], [0.084, 0.226], [0.074, 0.233], [0.0005, 0.234]], 24, 14), grain([0xa87844, 0xd8ac70], 'y', 40));
    const sc = [0x8a9aa6, 0xd0d2cc, 0x6e7e8a, 0xbca894, 0xa4b6be, 0xd8b8a4];
    for (let i = 0; i < 12; i++) { const a = i * 2.4; paint(T, mat(Math.cos(a) * 0.034, 0.02 + i * 0.0135, Math.sin(a) * 0.034, Math.sin(i * 5) * 0.18, i * 1.3, Math.cos(i * 3) * 0.18), rockGeo(0.041, 0.013, 0.034, i + 1, 0.06, 14), (x, y) => (i % 3 === 0 && Math.abs(x + Math.sin(y * 90) * 0.002) < 0.006 ? C(0xffffff) : mix(sc[i % 6], 0xffffff, 0.1 + Math.max(0, y) * 12))); }
    geo(T, mat(0, 0.185, 0, H2), new THREE.TorusGeometry(0.0765, 0.0045, 4, 24), 0xe8d4a4);
    paint(T, mat(), new THREE.CylinderGeometry(0.0855, 0.0855, 0.042, 12, 1, true, -0.42, 0.84).translate(0, 0.088, 0), () => C(0xfff8ec));
    for (let i = 0; i < 3; i++) geo(T, mat(0, 0.083, 0.0868).multiply(new THREE.Matrix4().makeScale(1, 0.45, 1)), new THREE.TorusGeometry(0.008 + i * 0.008, 0.0016, 3, 18), 0x5aa8d8); // 水波
    ball(T, mat(0, 0.094, 0.087), 0.0075, 0x7a8a94, 0, 0, 0, 1.4, 0.6, 0.4, LOW);
  },
};

export const CRAFT_NEW = Object.keys(D);
const made = new Map();
/** 跟舊的一樣大（作者 12/24：換新模型要量大小） */
const GROW = { jar: 1.2 };
const DROP = { pumpkinlamp: -0.018 }; // 貼地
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
    const k = GROW[id] ?? 1;
    made.set(id, P.map((p, i) => (used[i] ? markShared(slimGeo(p.done().scale(k, k, k).translate(0, DROP[id] ?? 0, 0))) : null)));
  }
  const [body, glass, light] = made.get(id);
  g.add(new THREE.Mesh(body, M('body', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }))));
  if (light) g.add(new THREE.Mesh(light, M('light', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  if (glass) g.add(new THREE.Mesh(glass, M('glass', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.24, depthWrite: false }))));
  if (id === 'bug_frame') {
    pin(g, 'blue_morpho', -0.045, 0.146, 0.165, 0.06);
    pin(g, 'rhino', 0.082, 0.142, 0.2, -0.06);
  }
  if (id === 'mushlamp') { // 柄用一般的顏色材質：小舖買的可以換色（跟以前一樣）
    const st = new THREE.Mesh(M('stalkGeo', () => new THREE.LatheGeometry([[0.0005, 0], [0.062, 0], [0.066, 0.01], [0.056, 0.06], [0.045, 0.115], [0.046, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)), 22)), M('stalk', () => new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.8 })));
    g.add(st);
  }
  return true;
}
/** 🌲 森林佈景（forestDecor.js）共用同一套畫法 */
export const craftKit = { ball, lathe, rockGeo, leaf, bloom, moss, shroom, pebbles, paint, LOW, MID, BIG, TINY, DAISY, PINK, BLUE, PURP };
