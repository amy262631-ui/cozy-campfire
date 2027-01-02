import * as THREE from 'three';
import { kit as paint } from '../scene/bakeColors.js';
import { patch, profile } from '../scene/petal.js';

/**
 * 🐝 蜂巢小屋（作者 1/2 看過模擬圖「可以」，月票 480 🌰，5/1 開賣；原始檔 docs/設計_5月兩間小屋.js.txt）
 *   外面：一圈一圈疊起來的蜂巢，屋頂的蜂蜜自然流下來（整片是同一塊曲面），小蜜蜂繞著飛
 *   屋裡：六角形房間、牆是一格一格的蜂巢；🍯 大蜂蜜桶（按 E 接蜂蜜水，同一間屋子裡的人一起喝）
 *   ⚡ 不會動的全部合成一塊，顏色寫在頂點
 */
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const CREAM = 0xfff3da;
const WOOD = 0xb9793f;
const WOODD = 0x99602e;
const HONEY = 0xf09c1e;
const COMB = [0xf3c15c, 0xf7cf78];
const INK = 0x5a3a2c;
const PINK = 0xf3a0a8;

const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);
const V3 = (p) => new THREE.Vector3(...p);
const tube = (k, pts, r, c, n = 8, opt) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), n, r, 6), c, 0, 0, 0, opt);
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, PI, false);
  s.closePath();
  return s;
};
const hexa = (r) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](cos((i / 6) * TAU + PI / 6) * r, sin((i / 6) * TAU + PI / 6) * r);
  s.closePath();
  return s;
};
const hexRing = (r, t) => new THREE.TorusGeometry(r, t, 5, 6);
const lit = (kit) => Object.assign(kit.glow('hvLit', 0xffffff), { vertexColors: true });
const skin = (kit) => kit.mat('hvSkin', 0xffffff, { vertexColors: true, roughness: 0.8 });
const honeyM = (kit) => kit.mat('hvHoney', 0xffffff, { vertexColors: true, roughness: 0.2, side: THREE.DoubleSide, emissive: HONEY, emissiveIntensity: 0.12 });
const room = (kit) => {
  const m = kit.mat('hvRoom', 0xffffff, { vertexColors: true, roughness: 0.8 });
  m.color.setScalar(1.2);
  return m;
};

/** 🐝 一隻圓滾滾的小蜜蜂（身體、翅膀分開，翅膀會拍） */
let BEE = null;
function beeGeo() {
  if (BEE) return BEE;
  const k = paint();
  k.ball(0.2, 0xffcf4a, 0, 0, 0, { s: [0.95, 0.9, 1.15], seg: 14, seg2: 10 });
  for (const q of [-0.11, 0.02]) k.add(new THREE.TorusGeometry(0.182 - Math.abs(q + 0.03) * 0.25, 0.03, 6, 18), 0x4a3426, 0, 0, q, { s: [0.97, 0.92, 1] });
  for (const q of [-1, 1]) {
    k.ball(0.028, 0x3a281e, q * 0.075, 0.035, 0.205, { seg: 7, seg2: 5 });
    k.ball(0.033, 0xff9d8f, q * 0.12, -0.03, 0.18, { s: [1.1, 0.7, 0.5], seg: 7, seg2: 5 });
    tube(k, [[q * 0.05, 0.16, 0.12], [q * 0.08, 0.26, 0.17]], 0.009, 0x4a3426, 2);
    k.ball(0.026, 0x4a3426, q * 0.08, 0.27, 0.175, { seg: 6, seg2: 4 });
  }
  const w = paint();
  w.ball(0.15, 0xf4fbff, 0, 0.13, 0, { s: [0.55, 1, 0.16], seg: 9, seg2: 6 });
  return (BEE = { body: k.geo(), wing: w.geo() });
}
function bee(kit, s = 1) {
  const { body, wing } = beeGeo();
  const g = new THREE.Group();
  g.add(mesh(body, skin(kit)));
  const ws = [-1, 1].map((q) => {
    const w = mesh(wing, skin(kit), q * 0.08, 0.1, -0.05);
    g.add(w);
    return w;
  });
  g.scale.setScalar(s);
  g.userData.flap = (t) => ws.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.55 + sin(t * 38) * 0.38)));
  g.userData.flap(0);
  return g;
}

export function buildHive(sh, add, outside, g, kit) {
  if (outside) hiveOutside(g, kit);
  else hiveInside(sh, g, kit);
}

/** 屋頂的蜂蜜：整片是同一塊曲面，邊緣自然往下流（不是一條一條接上去） */
function honeyCap(HIV) {
  const TOP = 4.86;
  const hp = [2.3, 2.6, 2.9, 3.2, 3.5].map((y) => [HIV(y) + 0.14, y]);
  hp.push([2.06, 3.82], [1.72, 4.16], [1.22, 4.5], [0.62, 4.76], [0, TOP]);
  const R = profile(hp, 260);
  const D = [[0, 0.62, 0.105], [0.42, 0.3, 0.1], [0.8, 0.95, 0.115], [1.22, 0.42, 0.1], [1.62, 0.78, 0.11], [2.05, 0.28, 0.1], [2.45, 0.7, 0.11], [2.9, 0.4, 0.1], [3.35, 0.85, 0.11], [3.8, 0.35, 0.1], [4.2, 0.66, 0.105], [4.62, 0.3, 0.1], [5.0, 0.74, 0.11], [5.42, 0.98, 0.115], [5.84, 0.36, 0.1]]; // [在哪, 流多長, 多粗]
  const near = (a, c) => Math.abs(((a - c + PI * 3) % TAU) - PI);
  const drip = (a) => D.reduce((v, [c, l, w]) => v + l / (1 + (near(a, c) / w) ** 4), 0);
  const edge = (a) => 3.72 + 0.05 * sin(a * 5 + 1) - drip(a);
  const col = new THREE.Color(HONEY);
  return patch(
    132,
    15,
    (u, t) => {
      const a = u * TAU;
      const e = edge(a);
      const y = e + (TOP - e) * (t < 0.34 ? (t / 0.34) ** 1.6 * 0.16 : 0.16 + 0.84 * (1 - (1 - (t - 0.34) / 0.66) ** 1.5)); // 邊緣那一段切細一點，圓邊才漂亮
      const sl = (edge(a + 0.006) - edge(a - 0.006)) / 0.012 / 2.5;
      const q = Math.min(1, (y - e) / Math.sqrt(1 + sl * sl) / 0.2);
      const th = 0.17 * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2)) + 0.075 * Math.min(1, drip(a) / 0.45) * Math.exp(-(((y - e - 0.17) / 0.15) ** 2)) * q;
      const up = Math.sqrt(clamp((TOP - y) / 0.5));
      const r = R(Math.min(y, TOP)) + th * up;
      return [sin(a) * r, y + 0.13 * (1 - up), cos(a) * r];
    },
    () => col,
  );
}

function hiveOutside(g, kit) {
  const { tickersOf } = kit;
  const k = paint();
  const L = paint();
  const HIV = profile([[2.75, 0], [3.15, 0.5], [3.28, 1.2], [3.15, 2.0], [2.78, 2.8], [2.15, 3.55], [1.25, 4.15], [0.35, 4.45]]);
  const R = (y) => HIV(y) + 0.16;
  const on = (a, y, out = 0) => {
    const e = 0.06;
    const r = R(y) + out;
    return { p: [sin(a) * r, y, cos(a) * r], r: new THREE.Euler(Math.atan2(R(y + e) - R(y - e), 2 * e), a, 0, 'YXZ').reorder('XYZ').toArray().slice(0, 3) };
  };
  k.cyl(3.2, 3.35, 0.16, 0xb98a58, 0, 0.08, 0, { seg: 36 });
  for (let i = 0; i < 8; i++) {
    const y = 0.42 + i * 0.475;
    k.add(new THREE.TorusGeometry(HIV(y) - 0.18, 0.33, 8, 36), COMB[i % 2], 0, y, 0, { r: [PI / 2, 0, 0], s: [1, 1, 0.86] });
  }
  // 頂上的小花
  for (let i = 0; i < 9; i++) k.ball(0.17, 0xffffff, cos((i / 9) * TAU) * 0.25, 5.03, sin((i / 9) * TAU) * 0.25, { s: [1.2, 0.3, 0.62], r: [0, (-i / 9) * TAU, 0], seg: 7, seg2: 5 });
  k.ball(0.15, 0xffc94a, 0, 5.07, 0, { s: [1, 0.6, 1], seg: 9, seg2: 6 });
  // 門
  const F = 3.62;
  k.add(new THREE.ExtrudeGeometry(arch(0.84, 1.05), { depth: 1.1, bevelEnabled: false, curveSegments: 10 }), CREAM, 0, 0.16, F - 1.1);
  k.add(new THREE.ShapeGeometry(arch(0.7, 1.05), 12), WOOD, 0, 0.16, F + 0.012);
  k.add(new THREE.TorusGeometry(0.76, 0.085, 7, 18, PI), CREAM, 0, 1.21, F + 0.02);
  for (const x of [-0.76, 0.76]) k.cyl(0.085, 0.085, 1.05, CREAM, x, 0.685, F + 0.02, { seg: 9 });
  for (const x of [-0.35, 0, 0.35]) k.box(0.025, 1.45, 0.02, WOODD, x, 0.88, F + 0.02);
  k.ball(0.065, 0xf2c14e, 0.47, 0.95, F + 0.07, { seg: 8, seg2: 6 });
  L.add(new THREE.ShapeGeometry(hexa(0.24)), 0xffe19a, 0, 1.42, F + 0.035);
  k.add(hexRing(0.24, 0.04), CREAM, 0, 1.42, F + 0.04, { r: [0, 0, PI / 6] });
  k.box(1.9, 0.14, 0.6, WOOD, 0, 0.07, F + 0.3);
  for (const s of [-1, 1]) {
    // 六角窗
    const at = on(s * 0.66, 1.7, 0.06);
    L.add(new THREE.ShapeGeometry(hexa(0.52)), 0xffe19a, 0, 0, 0.03, { at });
    k.add(hexRing(0.52, 0.095), CREAM, 0, 0, 0.05, { r: [0, 0, PI / 6], at });
    for (const r of [PI / 6, PI / 2, (PI * 5) / 6]) k.box(0.95, 0.045, 0.05, CREAM, 0, 0, 0.04, { r: [0, 0, r], at });
    // 旁邊幾格小蜂巢
    for (const [x, y, r] of [[0.95, -0.42, 0.22], [0.95, 0.05, 0.2], [1.32, -0.2, 0.17]]) {
      const q = on(s * (0.66 + x / 3.3), 1.7 + y, 0.07);
      k.add(new THREE.CylinderGeometry(r, r * 1.12, 0.12, 6), 0xe59a2c, 0, 0, 0.04, { r: [PI / 2, 0, 0], at: q });
      L.add(new THREE.ShapeGeometry(hexa(r * 0.7)), 0xffd98a, 0, 0, 0.105, { at: q });
    }
    // 臉
    k.ball(0.125, INK, 0, 0, 0, { s: [1, 1.1, 0.45], seg: 12, seg2: 8, at: on(s * 0.188, 2.6, 0.02) });
    L.ball(0.037, 0xffffff, 0.037, 0.05, 0.05, { seg: 7, seg2: 5, at: on(s * 0.188, 2.6, 0.02) });
    k.ball(0.2, PINK, 0, 0, 0, { s: [1.1, 0.65, 0.22], seg: 12, seg2: 6, at: on(s * 0.3625, 2.4, 0.02) });
    // 蜂蜜罐小燈
    tube(k, [[s * 1.0, 1.6, 3.5], [s * 1.18, 2.0, 3.72], [s * 1.2, 1.9, 3.98]], 0.03, WOODD, 7);
    L.cyl(0.13, 0.12, 0.22, 0xffc45a, s * 1.2, 1.68, 3.98, { seg: 10 });
    k.cyl(0.135, 0.135, 0.05, CREAM, s * 1.2, 1.815, 3.98, { seg: 10 });
  }
  k.add(new THREE.TorusGeometry(0.1375, 0.0375, 6, 12, PI), INK, 0, 0, 0, { r: [0, 0, PI], at: on(0, 2.51, 0.04) });
  // 門口大蜂蜜罐
  const J = { p: [2.15, 0, 3.3], r: [0, 0, 0] };
  k.cyl(0.42, 0.38, 0.62, 0xf3a62c, 0, 0.33, 0, { seg: 18, at: J });
  k.cyl(0.36, 0.42, 0.1, 0xf9c66a, 0, 0.69, 0, { seg: 18, at: J });
  k.cyl(0.4, 0.4, 0.1, CREAM, 0, 0.78, 0, { seg: 18, at: J });
  k.box(0.4, 0.26, 0.03, CREAM, 0, 0.34, 0.4, { at: J });
  k.ball(0.07, 0xe9788f, 0, 0.34, 0.42, { s: [1, 1, 0.4], seg: 8, seg2: 6, at: J });
  tube(k, [[0.1, 0.8, 0], [0.25, 1.2, 0.05]], 0.03, WOOD, 2, { at: J });
  for (let i = 0; i < 4; i++) k.ball(0.1, 0xc98a4a, 0.25 + i * 0.017, 1.2 + i * 0.06, 0.05, { s: [1, 0.4, 1], seg: 9, seg2: 5, at: J });
  // 門口的雛菊
  for (const [x, z, h, c] of [[-1.55, 3.7, 0.5, 0xffffff], [-1.95, 3.4, 0.7, 0xffe29a], [-2.35, 3.15, 0.45, 0xffffff], [2.95, 2.7, 0.6, 0xffe29a], [-3.25, 1.9, 0.55, 0xffffff]]) {
    k.cyl(0.025, 0.03, h, 0x6aa35a, x, h / 2, z, { seg: 5 });
    for (let i = 0; i < 9; i++) k.ball(0.1, c, x + cos((i / 9) * TAU) * 0.13, h, z + sin((i / 9) * TAU) * 0.13, { s: [1, 0.25, 0.55], r: [0, (-i / 9) * TAU, 0], seg: 6, seg2: 4 });
    k.ball(0.075, 0xffc94a, x, h + 0.02, z, { s: [1, 0.6, 1], seg: 7, seg2: 5 });
    for (let i = 0; i < 4; i++) k.ball(0.13, i % 2 ? 0x7fb069 : 0x6aa35a, x + cos(i * 1.9) * 0.11, 0.07, z + sin(i * 1.9) * 0.1, { s: [1, 0.75, 1], seg: 7, seg2: 5 });
  }
  const cap = paint();
  cap.add(honeyCap(HIV), null);
  g.add(k.done(skin(kit)), cap.done(honeyM(kit)), L.done(lit(kit)));
  // 兩隻蜜蜂繞著飛
  const bees = [1.25, 1.05].map((s, i) => {
    const b = bee(kit, s);
    g.add(b);
    return { b, r: 3.2 + i * 0.25, y: 3.5 + i * 1.3, v: i ? -0.32 : 0.38, o: i * 2.2 + 0.7 };
  });
  const fly = (time) =>
    bees.forEach(({ b, r, y, v, o }, i) => {
      const a = time * v + o;
      b.position.set(sin(a) * r, y + sin(time * 1.7 + i * 2) * 0.22, cos(a) * r);
      b.rotation.y = a + (v > 0 ? PI / 2 : -PI / 2);
      b.userData.flap(time + i);
    });
  fly(0.4);
  tickersOf(g).push((dt, time) => fly(time));
}

function hiveInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const WALL = 2.9;
  const side = (R * 2) / Math.sqrt(3); // 六角形一面牆多寬（離中心 R）
  const k = paint();
  const L = paint();
  // 六面牆都只有朝裡面那一面（鏡頭在外面看得進來）；後面三面有一格一格的蜂巢
  const r = 0.335;
  for (let i = 0; i < 6; i++) {
    const a = PI + (i * PI) / 3;
    const at = { p: [sin(a) * R, 0, cos(a) * R], r: [0, a + PI, 0] };
    k.add(new THREE.PlaneGeometry(side, WALL), i % 3 ? 0xf0b95a : 0xedb250, 0, WALL / 2, 0, { at });
    if (i > 1 && i < 5) continue; // 靠鏡頭的三面不用做
    k.box(side, 0.14, 0.14, WOOD, 0, 0.07, 0.05, { at });
    k.box(side + 0.05, 0.15, 0.16, WOOD, 0, WALL, 0.05, { at });
    for (let c = -4; c <= 4; c++)
      for (let q = 0; q < 5; q++) {
        const x = c * r * 1.74 + (q % 2 ? r * 0.87 : 0);
        const y = 0.5 + q * r * 1.53;
        if (Math.abs(x) > side / 2 - 0.3) continue;
        const h = (c * 5 + q * 3 + i * 2 + 60) % 7;
        k.add(new THREE.TorusGeometry(r * 0.93, 0.055, 4, 6), 0xf5c463, x, y, 0.05, { r: [0, 0, PI / 6], at });
        (h ? k : L).add(new THREE.ShapeGeometry(hexa(r * 0.9)), h === 0 ? 0xffd070 : h === 3 ? HONEY : [0xfbe3ac, 0xf7d58e][h % 2], x, y, 0.02, { at });
        if (h === 3) k.ball(0.05, HONEY, x + 0.08, y - r * 0.72, 0.06, { s: [1, 2, 0.7], seg: 7, seg2: 5, at });
      }
  }
  // 六個角落的地板（圓地板蓋不到的地方）
  k.add(new THREE.CircleGeometry(side, 6), 0xe3b25e, 0, -0.012, 0, { r: [-PI / 2, 0, 0] });
  // 天花板：六角形的蜂巢頂
  const rc = new THREE.Color(0xf7d58e);
  const rd = new THREE.Color(0xe9a93e);
  const roofM = mat('hvRoof', 0xffffff, { vertexColors: true, side: THREE.BackSide, flatShading: true, emissive: 0xf7c860, emissiveIntensity: 0.15 });
  g.add(mesh(patch(6, 4, (u, v) => { const a = u * TAU + PI / 6; const q = side * (1 - v ** 1.6); return [sin(a) * q, WALL + sin((v * PI) / 2) * 1.2, cos(a) * q]; }, (u, v) => rd.clone().lerp(rc, v)), roofM));
  // 六角吊燈
  for (const [x, y, z, s] of [[-1.15, 2.55, -1.5, 0.28], [1.2, 2.4, -1.4, 0.24]]) {
    k.cyl(0.01, 0.01, 1.3, WOODD, x, y + 0.75, z, { seg: 4 });
    L.cyl(s, s, s * 1.1, 0xffdf9a, x, y, z, { seg: 6 });
    for (const q of [-1, 1]) k.cyl(s * 1.08, s * 1.08, 0.05, WOOD, x, y + q * s * 0.58, z, { seg: 6 });
  }
  g.add(k.done(room(kit)), L.done(lit(kit)));
  const door = new THREE.Group();
  door.position.set(0, 0, R - 0.02);
  door.rotation.y = PI;
  door.add(mesh(new THREE.ShapeGeometry(arch(0.84, 1.05), 12), mat('hvCream', CREAM)), mesh(new THREE.ShapeGeometry(arch(0.7, 1.05), 12), mat('hvDoor', WOOD), 0, 0, 0.01), mesh(new THREE.ShapeGeometry(hexa(0.24)), glow('hvWin', 0xffe19a), 0, 1.3, 0.02));
  g.add(door);

  // 🍯 大蜂蜜桶（後牆正中間）
  const Z = -R + 0.75;
  const tap = new THREE.Group();
  tap.position.set(0, 0, Z);
  tap.userData.fix = true;
  g.add(tap);
  const b = paint();
  for (const s of [-1, 1]) for (const z of [-0.25, 0.25]) b.cyl(0.06, 0.07, 0.5, WOODD, s * 0.45, 0.25, z, { seg: 8 });
  b.box(1.25, 0.1, 0.9, WOOD, 0, 0.5, 0);
  b.cyl(0.5, 0.5, 0.12, CREAM, 0, 1.87, 0, { seg: 22 });
  b.ball(0.12, 0xe9788f, 0, 1.98, 0, { seg: 10, seg2: 7 });
  b.cyl(0.07, 0.07, 0.3, 0xf2c14e, 0, 0.74, 0.62, { r: [PI / 2, 0, 0], seg: 10 });
  b.cyl(0.05, 0.05, 0.14, 0xf2c14e, 0, 0.69, 0.76, { seg: 9 });
  b.cyl(0.2, 0.22, 0.1, WOOD, 0, 0.05, 0.76, { seg: 14 }); // 放杯子的小木墩
  tap.add(b.done(room(kit)));
  const jar = mat('hvJar', 0xfff8e4, { transparent: true, opacity: 0.32, roughness: 0.08, depthWrite: false });
  const inside = paint();
  inside.cyl(0.5, 0.48, 1, HONEY, 0, 0.5, 0, { seg: 22 });
  const honey = inside.done(honeyM(kit));
  honey.position.y = 0.56;
  tap.add(honey, mesh(new THREE.CylinderGeometry(0.56, 0.54, 1.18, 24, 1, true), jar, 0, 1.14, 0), mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.1, 24, 1, true), jar, 0, 1.78, 0));
  const lever = mesh(new THREE.BoxGeometry(0.28, 0.05, 0.05), mat('hvLever', 0xe9788f), 0, 0.86, 0.68);
  tap.add(lever);
  const cupM = mat('hvCup', 0xffffff, { transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const cup = mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 16, 1, true), cupM, 0, 0.215, 0.76);
  const fillG = paint();
  fillG.cyl(0.105, 0.082, 1, 0xf7b84a, 0, 0.5, 0, { seg: 14 });
  const fill = fillG.done(honeyM(kit));
  fill.position.set(0, 0.11, 0.76);
  const sG = paint();
  sG.cyl(0.017, 0.022, 1, HONEY, 0, 0.5, 0, { seg: 7 });
  const stream = sG.done(honeyM(kit));
  stream.position.set(0, 0.12, 0.76);
  fill.visible = stream.visible = false;
  tap.add(cup, fill, stream);
  const buzz = bee(kit, 0.72);
  tap.add(buzz);
  let t = -1;
  lever.userData.pop = () => {
    if (t >= 0) return false;
    t = 0;
    return true;
  };
  (g.userData.solids ??= []).push({ x: 0, z: Z, dx: -0.35, dz: 0, r: 0.4 }, { x: 0, z: Z, dx: 0.35, dz: 0, r: 0.4 });
  gadget(g, 'honeytap', 0, Z + 1.35, lever, true);
  tickersOf(g).push((dt, time) => {
    if (t >= 0 && (t += dt) > 5.5) t = -1;
    // 扳手壓下去 → 蜂蜜流 1.6 秒 → 杯子滿 → 5 秒後喝完
    const press = t < 0 ? 0 : ease(clamp(t / 0.25)) * (1 - ease(clamp((t - 1.9) / 0.3)));
    lever.rotation.x = press * 0.6;
    lever.position.y = 0.86 - press * 0.04;
    stream.visible = t > 0.25 && t < 2.1;
    if (stream.visible) {
      const s = clamp((t - 0.25) / 0.25);
      const e = clamp((t - 1.85) / 0.25);
      stream.scale.y = Math.max(0.02, 0.52 * (s - e));
      stream.position.y = 0.12 + 0.52 * (1 - s);
    }
    const full = t < 0 ? 0 : clamp((t - 0.5) / 1.4) * (1 - clamp((t - 3.4) / 1.6));
    fill.visible = full > 0.02;
    fill.scale.y = Math.max(0.01, full * 0.17);
    honey.scale.y = 0.86 - press * 0.03 + sin(time * 1.3) * 0.004;
    const a = time * (t >= 0 ? 2.4 : 0.9);
    buzz.position.set(sin(a) * 0.95, 1.75 + sin(time * 2.1) * 0.12, 0.25 + cos(a) * 0.45);
    buzz.rotation.y = a + PI / 2;
    buzz.userData.flap(time);
  });
}
