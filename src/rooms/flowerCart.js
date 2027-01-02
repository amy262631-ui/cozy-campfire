import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { patch } from '../scene/petal.js';

/**
 * 💐 門口復古花車（作者 1/2 看過模擬圖「超美」；1,050 🌰，5/1 開賣；原始檔 docs/設計_5月花車.js.txt）
 *   路過的朋友每天可以拿一朵野花（規則 server/handlers/flowerCart.js）；userData.pick()＝有人拿花，小籃子跳一下、飄花瓣
 *   ⚡ 模擬圖 6 萬面 → 這裡減到 1 萬多：花頭用省面的形狀，整台合成一塊、大家共用
 */
const { PI, sin, cos, sqrt } = Math;
const TAU = PI * 2;
const C = { wood: 0xd9b083, wood2: 0xb98756, dark: 0x8a5f3c, cream: 0xfff6e6, pink: 0xf5a3b4, deep: 0xe9788f, pale: 0xfbd0d8, coral: 0xff9f86, butter: 0xffdf8a, leaf: 0x7fb069, leaf2: 0x5f9455, tin: 0xcfe0dc, tin2: 0xa9c6c0, lilac: 0xc3aee6, gold: 0xe8b85a, clay: 0xd98f6a };
const lighter = (c, k = 0.35) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();

/** 康乃馨花頭：一塊有皺褶的圓頂，中間深、往外淺 */
const CARN = new Map();
function carn(c) {
  if (!CARN.has(c)) {
    const a = new THREE.Color(c);
    const b = new THREE.Color(lighter(c));
    CARN.set(
      c,
      patch(
        12,
        4,
        (u, v) => {
          const w = u * TAU;
          const e = (v * PI) / 2;
          const r = 0.076 * sin(e) * (1 + 0.16 * cos(w * 6 + v * 3) * v);
          return [sin(w) * r, cos(e) * 0.07 + 0.012 * cos(w * 6) * sin(v * PI), cos(w) * r];
        },
        (u, v) => a.clone().lerp(b, Math.round(v * 4) % 2 ? 0.9 : 0),
      ),
    );
  }
  return CARN.get(c).clone();
}
/** 一支花：頭往 (ax, az) 歪 */
function flower(k, t, x, y, z, h, ax, az, c, s = 1) {
  const hx = x + sin(ax) * h;
  const hz = z + sin(az) * h;
  const hy = y + h;
  k.cyl(0.008, 0.01, h * 1.05, C.leaf2, (x + hx) / 2, y + h / 2, (z + hz) / 2, { r: [az * 0.9, 0, -ax * 0.9], seg: 3 });
  const at = { p: [hx, hy, hz], r: [az * 1.1 + 0.25, 0, -ax * 1.1] };
  if (t === 'carn') k.add(carn(c), null, 0, 0, 0, { s: [s, s, s], at });
  else if (t === 'tulip') {
    k.ball(0.042 * s, c, 0, 0.035, 0, { s: [1, 1.3, 1], seg: 6, seg2: 5, at });
    for (let i = 0; i < 3; i++) k.ball(0.03, lighter(c, 0.25), cos((i / 3) * TAU) * 0.024, 0.05, sin((i / 3) * TAU) * 0.024, { s: [0.87, 1.75, 0.87], seg: 5, seg2: 4, at });
  } else if (t === 'daisy') {
    for (let i = 0; i < 8; i++) k.ball(0.03, c, cos((i / 8) * TAU) * 0.045, 0.01, sin((i / 8) * TAU) * 0.045, { s: [1, 0.3, 0.55], r: [0, (-i / 8) * TAU, 0], seg: 4, seg2: 3, at });
    k.ball(0.024, 0xffc94a, 0, 0.016, 0, { s: [1, 0.6, 1], seg: 6, seg2: 4, at });
  } else for (let i = 0; i < 5; i++) k.ball(0.023 - i * 0.0026, c, cos(i * 2.2) * 0.008, i * 0.028 - 0.03, sin(i * 2.2) * 0.008, { seg: 5, seg2: 4, at });
}
/** 一桶花 */
function bucket(k, x, y, z, r, h, col, list, seed, { n = 9, tall = 0.2, band } = {}) {
  k.cyl(r, r * 0.78, h, col, x, y + h / 2, z, { seg: 14 });
  k.add(new THREE.TorusGeometry(r, 0.012, 4, 16), band ?? C.cream, x, y + h, z, { r: [PI / 2, 0, 0] });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + seed;
    k.ball(1, i % 2 ? C.leaf : C.leaf2, x + cos(a) * r * 0.8, y + h + 0.035, z + sin(a) * r * 0.8, { s: [0.045, 0.075, 0.02], r: [sin(a) * 0.7, -a, -cos(a) * 0.7], seg: 5, seg2: 4 });
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const q = sqrt((i + 0.4) / n);
    const [t, c] = list[i % list.length];
    flower(k, t, x + cos(a) * r * 0.55 * q, y + h - 0.02, z + sin(a) * r * 0.55 * q, tall * (1.12 - q * 0.35) + ((i * 7) % 5) * 0.006, cos(a) * q * 0.62, sin(a) * q * 0.62, c, 1.2);
  }
}
function wheel(k, x, y, z, R) {
  k.add(new THREE.TorusGeometry(R, 0.038, 6, 26), C.dark, x, y, z);
  k.add(new THREE.TorusGeometry(R * 0.93, 0.022, 4, 24), C.pale, x, y, z);
  for (let i = 0; i < 10; i++) k.cyl(0.014, 0.02, R * 0.86, C.wood, x + cos((i / 10) * TAU) * R * 0.46, y + sin((i / 10) * TAU) * R * 0.46, z, { r: [0, 0, (i / 10) * TAU - PI / 2], seg: 4 });
  k.cyl(0.075, 0.075, 0.09, C.wood2, x, y, z, { r: [PI / 2, 0, 0], seg: 12 });
  k.ball(0.04, C.gold, x, y, z + 0.045, { s: [1, 1, 0.6], seg: 7, seg2: 5 });
}
const BASKET = { x: 0.98, z: 0.62 }; // 免費拿一朵的小籃子
let S = null;
function shared() {
  if (S) return S;
  const k = kit();
  const W = 1.62;
  const D = 0.78;
  const Y = 0.56;
  // 車身
  k.box(W, 0.07, D, C.wood2, 0, Y, 0);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(W / 9 - 0.012, 0.25, 0.03, i % 2 && s > 0 ? 0xe2bd92 : C.wood, -W / 2 + W / 18 + (i * W) / 9, Y + 0.15, (s * D) / 2);
  for (const s of [-1, 1]) {
    k.box(0.03, 0.25, D, C.wood, (s * W) / 2, Y + 0.15, 0);
    k.box(W + 0.07, 0.035, 0.06, C.cream, 0, Y + 0.285, (s * D) / 2);
    k.box(0.06, 0.035, D, C.cream, (s * W) / 2, Y + 0.285, 0);
    wheel(k, -0.36, 0.41, s * (D / 2 + 0.075), 0.37);
    k.cyl(0.03, 0.024, 0.55, C.wood2, 0.62, 0.275, s * 0.3, { seg: 7 });
    k.cyl(0.024, 0.02, 0.5, C.wood2, 1.0, 0.78, s * 0.26, { r: [0, 0, -1.15], seg: 6 });
  }
  k.cyl(0.022, 0.022, D + 0.2, C.dark, -0.36, 0.41, 0, { r: [PI / 2, 0, 0], seg: 6 });
  k.cyl(0.024, 0.024, 0.6, C.dark, 1.225, 0.88, 0, { r: [PI / 2, 0, 0], seg: 6 });
  // 階梯花架
  k.box(W - 0.12, 0.05, 0.3, C.cream, 0, Y + 0.34, -0.2);
  k.box(W - 0.14, 0.28, 0.02, C.wood, 0, Y + 0.2, -0.06);
  // 條紋篷子
  const TOP = 1.98;
  for (const x of [-0.74, 0.74]) for (const z of [0.34, -0.34]) k.cyl(0.022, 0.022, TOP - Y - (z > 0 ? 0.12 : 0), C.cream, x, (TOP + Y) / 2 - (z > 0 ? 0.06 : 0), z, { seg: 6 });
  const n = 11;
  const w = 1.82 / n;
  const prof = [[-0.5, 1.98], [-0.2, 2.12], [0.1, 2.1], [0.38, 1.98], [0.6, 1.8]];
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? C.cream : C.pink;
    const x = -0.91 + w * (i + 0.5);
    for (let j = 0; j < 4; j++) {
      const [z0, y0] = prof[j];
      const [z1, y1] = prof[j + 1];
      k.box(w, 0.03, Math.hypot(z1 - z0, y1 - y0) + 0.035, c, x, (y0 + y1) / 2, (z0 + z1) / 2, { r: [Math.atan2(y0 - y1, z1 - z0), 0, 0] });
    }
    k.cyl(w / 2, w / 2, 0.03, c, x, 1.77, 0.612, { r: [PI / 2, 0, 0], seg: 12, s: [1, 1, 1.35] });
    k.cyl(w / 2, w / 2, 0.03, c, x, 1.96, -0.51, { r: [PI / 2, 0, 0], seg: 10 });
  }
  // 招牌：車身前面的大康乃馨
  const SG = { p: [0.4, -0.79, -0.1], r: [0, 0, 0] };
  for (const [r, d, c] of [[0.17, 0.035, C.wood2], [0.148, 0.042, C.cream]]) k.cyl(r, r, d, c, 0, 1.5, 0.52, { r: [PI / 2, 0, 0], s: [1.2, 1, 1], seg: 20, at: SG });
  for (const [r, m, q, c] of [[0.062, 9, 0.032, C.deep], [0.034, 6, 0.03, C.pink], [0, 1, 0.027, C.pale]])
    for (let i = 0; i < m; i++) k.ball(q, c, cos((i / m) * TAU) * r, 1.525 + sin((i / m) * TAU) * r, 0.552 + (0.062 - r) * 0.25, { at: SG, s: [1, 1, 0.5], seg: 6, seg2: 4 });
  for (const s of [-1, 1]) k.ball(0.05, C.leaf, s * 0.055, 1.43, 0.55, { at: SG, s: [1, 0.36, 0.2], r: [0, 0, s * 0.5], seg: 6, seg2: 4 });
  // 花：上層四桶、下層四桶
  bucket(k, -0.56, Y + 0.365, -0.2, 0.125, 0.2, C.tin, [['carn', C.pink], ['carn', C.deep], ['carn', C.pale]], 3, { tall: 0.27, n: 10 });
  bucket(k, -0.19, Y + 0.365, -0.2, 0.125, 0.2, C.cream, [['tulip', C.butter], ['tulip', C.coral]], 5, { tall: 0.3, n: 8, band: C.pink });
  bucket(k, 0.19, Y + 0.365, -0.2, 0.125, 0.2, C.tin, [['lav', C.lilac], ['lav', 0xa88fd8], ['daisy', 0xffffff]], 7, { tall: 0.31, n: 10 });
  bucket(k, 0.56, Y + 0.365, -0.2, 0.125, 0.2, C.pale, [['carn', C.cream], ['carn', C.coral], ['daisy', 0xffffff]], 9, { tall: 0.27, n: 9 });
  bucket(k, -0.6, Y + 0.13, 0.16, 0.115, 0.2, C.clay, [['daisy', 0xffffff], ['daisy', C.pale]], 11, { tall: 0.17, n: 7 });
  bucket(k, -0.3, Y + 0.13, 0.18, 0.12, 0.2, C.tin2, [['tulip', C.pink], ['tulip', C.cream]], 13, { tall: 0.18, n: 7 });
  bucket(k, 0.02, Y + 0.13, 0.16, 0.12, 0.2, C.cream, [['carn', C.deep], ['carn', C.pink]], 15, { tall: 0.16, n: 9, band: C.deep });
  bucket(k, 0.33, Y + 0.13, 0.18, 0.115, 0.2, C.clay, [['carn', C.butter], ['daisy', 0xffffff]], 17, { tall: 0.17, n: 8 });
  // 包好的花束（右前角）
  k.cyl(0.12, 0.035, 0.24, 0xf7e8d2, 0.63, Y + 0.36, 0.2, { seg: 9, r: [0.25, 0, -0.2] });
  for (let i = 0; i < 6; i++) flower(k, i % 3 ? 'carn' : 'daisy', 0.655 + cos(i * 2.4) * 0.05, Y + 0.4, 0.23 + sin(i * 2.4) * 0.05, 0.11, cos(i * 2.4) * 0.45, sin(i * 2.4) * 0.45 + 0.15, i % 3 ? [C.pink, C.deep][i % 2] : 0xffffff, 1.1);
  for (const s of [-1, 1]) k.ball(0.042, C.deep, 0.635 + s * 0.04, Y + 0.3, 0.275, { s: [1, 0.62, 0.38], r: [0, 0, s * 0.4], seg: 7, seg2: 5 });
  // 地上：澆水壺、小盆栽
  const wx = -1.08;
  const wz = 0.5;
  k.cyl(0.1, 0.12, 0.2, C.tin2, wx, 0.1, wz, { seg: 14 });
  k.add(new THREE.TorusGeometry(0.1, 0.012, 4, 14), C.cream, wx, 0.2, wz, { r: [PI / 2, 0, 0] });
  k.cyl(0.015, 0.024, 0.27, C.tin2, wx - 0.18, 0.18, wz, { r: [0, 0, 0.85], seg: 6 });
  k.cyl(0.05, 0.02, 0.04, C.cream, wx - 0.295, 0.275, wz, { r: [0, 0, 0.85], seg: 9 });
  k.add(new THREE.TorusGeometry(0.085, 0.013, 4, 12, PI * 1.1), C.tin2, wx + 0.08, 0.17, wz, { r: [0, 0, -PI * 0.55] });
  bucket(k, -1.02, 0, -0.05, 0.14, 0.2, C.clay, [['carn', C.pale], ['carn', C.coral]], 21, { tall: 0.17, n: 8 });
  for (const s of [-1, 1]) {
    k.cyl(0.006, 0.006, 0.1, C.dark, s * 0.58, 1.68, 0.48, { seg: 3 });
    k.cyl(0.03, 0.045, 0.03, C.gold, s * 0.58, 1.645, 0.48, { seg: 9 });
  }
  // 小籃子（自己一塊：有人拿花會跳一下）
  const b = kit();
  b.cyl(0.19, 0.15, 0.2, 0xcf9f66, 0, 0.12, 0, { seg: 16 });
  for (const y of [0.06, 0.12, 0.18]) b.add(new THREE.TorusGeometry(0.165 + y * 0.13, 0.014, 4, 18), y === 0.12 ? 0xe5bf8a : 0xb98a54, 0, y, 0, { r: [PI / 2, 0, 0] });
  b.add(new THREE.TorusGeometry(0.18, 0.014, 5, 16, PI), 0xb98a54, 0, 0.22, 0);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const q = sqrt(i / 10);
    flower(b, ['daisy', 'carn', 'tulip'][i % 3], cos(a) * 0.1 * q, 0.18, sin(a) * 0.1 * q, 0.13, cos(a) * q * 0.5, sin(a) * q * 0.5, [0xffffff, C.pink, C.butter][i % 3], 1.1);
  }
  const L = kit();
  for (const s of [-1, 1]) L.ball(0.055, 0xffe9a8, s * 0.58, 1.59, 0.48, { s: [1, 1.15, 1], seg: 9, seg2: 7 });
  const p = kit();
  p.ball(0.045, 0xffffff, 0, 0, 0, { s: [1, 0.12, 0.7], seg: 6, seg2: 3 });
  return (S = {
    cart: k.geo(),
    basket: b.geo(),
    lamp: L.geo(),
    petal: p.geo(),
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true }),
    pm: [C.pink, C.butter, 0xffffff].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide })),
  });
}

export function buildFlowerCart(g) {
  const s = shared();
  const m = (geo, mt) => {
    const o = new THREE.Mesh(geo, mt);
    o.userData.keepGeo = true; // 大家共用，收掉帳篷時不要丟
    g.add(o);
    return o;
  };
  m(s.cart, s.mat);
  m(s.lamp, s.lit);
  const basket = m(s.basket, s.mat);
  basket.position.set(BASKET.x, 0, BASKET.z);
  const N = 12;
  const petals = Array.from({ length: N }, (_, i) => Object.assign(m(s.petal, s.pm[i % 3]), { visible: false }));
  let t = -1;
  const DUR = 2.4;
  /** 有人拿了一朵花：籃子跳一下、飄出花瓣 */
  g.userData.pick = () => (t = 0);
  g.userData.tick = (dt) => {
    if (t < 0) return;
    t += dt;
    const k = Math.min(1, t / 0.5);
    basket.scale.set(1 + sin(k * PI) * 0.1, 1 - sin(k * PI * 2) * 0.14, 1 + sin(k * PI) * 0.1);
    petals.forEach((p, i) => {
      const q = Math.min(1, Math.max(0, (t - i * 0.05) / 1.7));
      p.visible = q > 0 && q < 1;
      const a = i * 2.4 + q * 1.4;
      p.position.set(BASKET.x + cos(a) * (0.1 + q * 0.5), 0.35 + sin(q * PI * 0.8) * 0.85, BASKET.z + sin(a) * (0.1 + q * 0.5));
      p.rotation.set(q * 5 + i, q * 4, q * 3);
      p.scale.setScalar(1.2 - q * 0.5);
    });
    if (t < DUR) return;
    t = -1;
    basket.scale.setScalar(1);
    for (const p of petals) p.visible = false;
  };
  g.userData.glow = { x: 0, y: 1.5, z: 0.55, s: 1.9 };
}
