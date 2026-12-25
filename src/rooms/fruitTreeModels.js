import * as THREE from 'three';
import { kit as K } from './plantModels.js';
import { parts } from './lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';
import { kit } from '../scene/bakeColors.js';

/**
 * 🌳 果樹、木桶、掉在地上的果子（作者 12/25 看模擬圖說「做」；規則 game/fruitTrees.js）
 *   buildFruitTree(kind, { small, flower, fruit, bright }) → { group, up（會搖的那一塊）, ripe（果子或花） }
 *   small：門口木桶用的，面數少一半（整個營地可能有 24 棵）
 *   ⚡ 每一種形狀只做一次、大家共用（keepGeo）
 */
const { V, C, mix, hash, mat, blade, stem, TAU } = K;
const SP = { 0: new THREE.SphereGeometry(1, 10, 7), 1: new THREE.SphereGeometry(1, 7, 5), 2: new THREE.SphereGeometry(1, 5, 4) };
const KIND = {
  apple: { g: [0x3f7d3a, 0x7cbc52], l: { len: 0.2, w: 0.13, prof: 'oval' }, bark: 0x7a5438, c: [[0, 1.95, 0, 0.72], [0.62, 1.72, 0.12, 0.5], [-0.6, 1.7, 0.1, 0.52], [0.1, 1.72, -0.5, 0.52], [0.05, 1.66, 0.5, 0.48], [0.28, 2.3, -0.05, 0.46], [-0.3, 2.26, 0.1, 0.44]] },
  cherry: { g: [0x4a8a44, 0x9ccc62], l: { len: 0.22, w: 0.1, prof: 'tooth' }, bark: 0x8a4f42, c: [[0, 2.05, 0, 0.66], [0.55, 1.86, 0, 0.46], [-0.5, 1.95, 0.12, 0.48], [0.1, 1.8, -0.48, 0.48], [0, 1.8, 0.48, 0.44], [0.12, 2.45, 0, 0.44], [-0.72, 1.62, 0.05, 0.3], [0.78, 1.62, 0.12, 0.28]] },
  mulberry: { g: [0x2f6f42, 0x68b06a], l: { len: 0.26, w: 0.2, prof: 'point' }, bark: 0x6a5a44, c: [[0, 1.75, 0, 0.78], [0.72, 1.55, 0.05, 0.54], [-0.72, 1.52, 0.08, 0.54], [0.15, 1.5, -0.6, 0.52], [0, 1.48, 0.58, 0.5], [0, 2.1, 0, 0.5]] },
  loquat: { g: [0x3a6a3e, 0x86b45a], l: { len: 0.34, w: 0.11, prof: 'lance' }, bark: 0x86694a, c: [[0, 2, 0, 0.6], [0.5, 1.8, 0.1, 0.46], [-0.52, 1.84, 0.05, 0.46], [0.05, 1.75, -0.45, 0.46], [0, 1.74, 0.45, 0.44], [0.05, 2.38, 0, 0.42]] },
};
const at = (M, ...p) => V(...p).applyMatrix4(M).toArray();
function paint(g, col) {
  const p = g.attributes.position;
  const k = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const q = col(p.getX(i), p.getY(i), p.getZ(i), i);
    k.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(k, 3));
  g.deleteAttribute('uv');
  return g;
}
/** lv：0 近看用、1 掛在樹上、2 木桶小樹 */
function ball(T, M, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, lv = 1) {
  const q = C(c);
  T.own(paint(SP[lv].clone(), () => q).applyMatrix4(M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).scale(V(r * sx, r * sy, r * sz))));
}
const shine = (T, M, r, x, y, z, c = 0xfff0e8) => ball(T, M, r, c, x, y, z, 0.8, 1.3, 0.55, 2);
const FRUIT = {
  apple(T, M, s, lv) {
    const R = 0.105 * s;
    const g = SP[lv].clone().scale(R, R * 0.92, R);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) - (1 - Math.min(1, (Math.hypot(p.getX(i), p.getZ(i)) / R) * 1.6)) * 0.028 * s);
    T.own(paint(g, (x) => mix(0xd8362f, 0xffc860, Math.max(0, x / R - 0.25) * 0.7)).applyMatrix4(M));
    stem(T, [at(M, 0, 0.06 * s, 0), at(M, 0.01, 0.12 * s, 0), at(M, 0.02, 0.17 * s, 0)], 0.009, 0x6a4a30, 3);
    if (lv < 2) shine(T, M, 0.02 * s, -0.04 * s, 0.045 * s, 0.08 * s);
  },
  cherry(T, M, s, lv) {
    for (const d of [-1, 1]) {
      const y = -0.02 * s - (d > 0 ? 0.03 * s : 0);
      stem(T, [at(M, 0, 0.2 * s, 0), at(M, d * 0.03 * s, 0.12 * s, 0), at(M, d * 0.065 * s, 0.03 * s, 0)], 0.008, 0x8aa84a, 3);
      ball(T, M, 0.066 * s, d > 0 ? 0xb81e30 : 0xdc3444, d * 0.065 * s, y, 0, 1, 1, 1, lv);
      if (lv < 2) shine(T, M, 0.015 * s, d * 0.065 * s - 0.026 * s, y + 0.03 * s, 0.05 * s, 0xffd0d0);
    }
  },
  mulberry(T, M, s, lv) {
    const n = lv ? 10 : 20;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const r = Math.sin(Math.PI * (u * 0.86 + 0.1)) * 0.05 * s;
      ball(T, M, (lv ? 0.038 : 0.029) * s, i % 3 ? 0x5a2c6c : 0xa04a8c, Math.sin(i * 2.4) * r, (0.09 - u * 0.18) * s, Math.cos(i * 2.4) * r, 1, 1, 1, 2);
    }
    stem(T, [at(M, 0, 0.08 * s, 0), at(M, 0, 0.12 * s, 0), at(M, 0, 0.16 * s, 0)], 0.008, 0x8aa84a, 3);
  },
  loquat(T, M, s, lv) {
    for (const [x, y, z] of [[-0.075, 0, 0.02], [0.075, 0.01, 0.03], [0, -0.1, 0.05], [0.01, 0.05, -0.06]].slice(0, lv === 2 ? 3 : 4)) {
      ball(T, M, 0.078 * s, 0xf6a63a, x * s, y * s, z * s, 0.92, 1.12, 0.92, lv);
      if (lv < 2) shine(T, M, 0.016 * s, (x - 0.03) * s, (y + 0.035) * s, (z + 0.06) * s, 0xfff0c0);
      if (!lv) ball(T, M, 0.018 * s, 0x7a5a34, x * s, (y - 0.084) * s, z * s, 1, 0.6, 1, 2);
    }
  },
};
function tube(T, pts, r0, r1, c, n, m) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
  const g = new THREE.TubeGeometry(cv, n, 1, m);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / (m + 1)) / n;
    const o = cv.getPointAt(u);
    const r = (r0 + (r1 - r0) * u) * (1 + 0.1 * Math.sin(((i % (m + 1)) % m) * 2.1 + u * 9));
    p.setXYZ(i, o.x + (p.getX(i) - o.x) * r, o.y + (p.getY(i) - o.y) * r, o.z + (p.getZ(i) - o.z) * r);
  }
  g.computeVertexNormals();
  T.own(paint(g, (x, y, z, i) => mix(c, 0xc89a6c, 0.18 * (1 + Math.sin((i % (m + 1)) * 2.6)))));
}
const made = new Map();
function shape(kind, small) {
  const key = kind + (small ? 's' : '');
  if (made.has(key)) return made.get(key);
  const o = KIND[kind];
  const [T, F, W] = [parts(), parts(), parts()];
  const n = o.c.length;
  const inside = (p, s) => o.c.some(([x, y, z, r], i) => i !== s && Math.hypot(p.x - x, (p.y - y) / 0.85, p.z - z) < r * 0.88);
  tube(T, [[0, -0.02, 0], [0.05, 0.45, 0], [-0.03, 0.95, 0.02], [0.02, 1.6, 0]], 0.17, 0.09, o.bark, small ? 4 : 8, small ? 6 : 8);
  if (!small)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      tube(T, [[Math.sin(a) * 0.04, 0.2, Math.cos(a) * 0.04], [Math.sin(a) * 0.16, 0.05, Math.cos(a) * 0.16], [Math.sin(a) * 0.34, -0.03, Math.cos(a) * 0.34]], 0.075, 0.02, o.bark, 3, 5);
    }
  for (const [x, y, z] of o.c.slice(1, small ? 3 : 5)) tube(T, [[0, 0.9, 0], [x * 0.45, 1.2, z * 0.45], [x * 0.9, y, z * 0.9]], 0.075, 0.035, o.bark, 3, 5);
  // 樹冠：幾團圓圓的葉子（底）＋外面一片一片的葉子
  for (const [x, y, z, r] of o.c) {
    const g = new THREE.SphereGeometry(r, small ? 9 : 14, small ? 6 : 9);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      const b = r * (1 + 0.05 * Math.sin(v.x * 7 + x * 9) * Math.sin(v.y * 8 + y * 5) + 0.05 * Math.sin(v.z * 9 + v.x * 5));
      p.setXYZ(i, x + v.x * b * 0.93, y + v.y * b * 0.85, z + v.z * b * 0.93);
    }
    g.computeVertexNormals();
    T.own(paint(g, (px, py) => mix(o.g[0], o.g[1], 0.12 + 0.55 * Math.max(0, ((py - y) / r) * 0.7 + 0.4) + (y - 1.6) * 0.2)));
  }
  const spot = (i, h, seed, k = 1) => {
    const [x, y, z, r] = o.c[i % n];
    const a = hash(i, seed) * TAU;
    const e = Math.sqrt(Math.max(0, 1 - h * h));
    const d = V(Math.sin(a) * e, h, Math.cos(a) * e);
    return { d, p: V(x + d.x * r * 0.93 * k, y + d.y * r * 0.8 * k, z + d.z * r * 0.93 * k), s: i % n };
  };
  // 每一團都平均長滿葉子（一圈一圈轉上去），才不會有一塊禿禿的
  const lv = (small ? 170 : 330) / o.c.reduce((a, b) => a + b[3] ** 2, 0);
  o.c.forEach(([x, y, z, r], s) => {
    const m = Math.round(lv * r * r);
    for (let j = 0; j < m; j++) {
      const i = s * 60 + j;
      const h = 0.98 - (1.75 * (j + 0.5)) / m;
      const a = j * 2.39996 + s * 1.3;
      const e = Math.sqrt(1 - h * h);
      const d = V(Math.sin(a) * e, h, Math.cos(a) * e);
      const p = V(x + d.x * r * 0.98, y + d.y * r * 0.88, z + d.z * r * 0.98);
      if (inside(p, s)) continue;
      const dir = d.clone().multiplyScalar(0.85).add(V((hash(i, 1) - 0.5) * 0.8, -0.5 - 0.35 * hash(i, 2), (hash(i, 4) - 0.5) * 0.8)).normalize();
      const M = new THREE.Matrix4().lookAt(dir, V(0, 0, 0), d).setPosition(p);
      const sz = (0.85 + 0.45 * hash(i, 9)) * (small ? 1.45 : 1.2);
      const t = Math.max(0, Math.min(1, (p.y - 1.3) / 1.3));
      blade(T, M, { len: o.l.len * sz, w: o.l.w * sz, prof: o.l.prof, c1: mix(o.g[0], o.g[1], 0.3 + t * 0.35).getHex(), c2: mix(o.g[1], 0xe4f0a0, 0.15 + 0.35 * hash(i, 5)).getHex(), bend: -0.2, nl: small ? 2 : 3, nw: 2 });
    }
  });
  const got = [];
  for (let i = 0; got.length < (small ? 8 : 10) && i < 300; i++) {
    const { p, s } = spot(i, -0.6 + hash(i, 22) * 0.95, 21, 1.2);
    if (inside(p, s) || got.some((q) => q.distanceTo(p) < 0.42)) continue;
    got.push(p);
    FRUIT[kind](F, mat(p.x, p.y - 0.05, p.z, 0, hash(i, 21) * TAU, 0), small ? 1.45 : 1.2, small ? 2 : 1);
  }
  if (small)
    for (let i = 0, m = 0; m < 26 && i < 300; i++) {
      const { d, p, s } = spot(i, -0.4 + hash(i, 32) * 1.3, 31, 1.08);
      if (inside(p, s)) continue;
      m++;
      const Q = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1.5, 1.5, 1.5));
      for (let j = 0; j < 5; j++) blade(W, Q.clone().multiply(mat(0, 0, 0, 0, (j / 5) * TAU, 0)), { len: 0.075, w: 0.066, prof: 'round', c1: kind === 'loquat' ? 0xffe9b8 : 0xffb8c8, c2: 0xffffff, bend: 0.2, nl: 2, nw: 2 });
      ball(W, Q, 0.02, 0xffd24a, 0, 0.012, 0, 1, 0.7, 1, 2);
    }
  const r = { body: slimGeo(T.done()), fruit: slimGeo(F.done()), flower: small ? slimGeo(W.done()) : null };
  made.set(key, r);
  return r;
}
const MATS = {};
const matOf = (b) => (MATS[b] ??= new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(b), vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
const mesh = (g, b = 1) => {
  const m = new THREE.Mesh(g, matOf(b));
  m.userData.keepGeo = true;
  return m;
};
export function buildFruitTree(kind, { small = false, flower = false, fruit = true, bright = 1 } = {}) {
  const s = shape(kind, small);
  const group = new THREE.Group();
  const up = new THREE.Group();
  const body = mesh(s.body, bright);
  body.castShadow = true;
  up.add(body);
  const ripe = flower && s.flower ? mesh(s.flower, bright) : mesh(s.fruit, bright);
  ripe.visible = flower || fruit;
  up.add(ripe);
  group.add(up);
  return { group, up, ripe };
}
/** 掉在地上的：果子（近看的樣子）、種子 */
const small = new Map();
export function buildDrop(kind, bright = 1) {
  if (!small.has(kind)) {
    const T = parts();
    if (kind === 'seed') {
      // 胖胖的水滴種子，頂上冒一片小葉子
      const g = SP[0].clone().scale(0.085, 0.12, 0.08);
      T.own(paint(g, (x, y) => mix(0x7a4a26, 0xe8b468, (y + 0.12) / 0.24)));
      ball(T, mat(), 0.017, 0xfff0d0, -0.03, 0.04, 0.066, 0.8, 1.4, 0.5, 2);
      for (const a of [-1.2, 1.3]) blade(T, mat(0, 0.11, 0, -0.7, a, 0), { len: 0.12, w: 0.075, c1: 0x6ab04a, c2: 0xb4dc7a, bend: -0.15, nl: 5, nw: 2 });
    } else FRUIT[kind](T, mat(), 1.25, 0);
    small.set(kind, slimGeo(T.done()));
  }
  return mesh(small.get(kind), bright);
}
/** 🟠 圖鑑、標本櫃的枇杷（plantModels 的 loquat 用同一顆果子） */
export const LEAF_GEO = () => {
  const T = parts();
  blade(T, mat(), { len: 0.13, w: 0.08, c1: 0x5a9a44, c2: 0xb0d870, nl: 3, nw: 2 });
  return slimGeo(T.done());
};

/** 🪵 木桶果樹：userData.setTree(哪一種, 階段)、userData.shake()、userData.tick */
let TUB = null;
function tubGeo() {
  if (TUB) return TUB;
  const k = kit();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    k.box(0.2, 0.42, 0.05, [0xb98352, 0xa8744a, 0xc49160][i % 3], Math.sin(a) * 0.46, 0.21, Math.cos(a) * 0.46, { r: [0, a, 0] });
  }
  for (const y of [0.1, 0.33]) k.cyl(0.497, 0.497, 0.04, 0x8a7a68, 0, y, 0, { seg: 24 });
  k.cyl(0.44, 0.44, 0.03, 0x5f4230, 0, 0.415, 0, { seg: 20 });
  k.box(0.3, 0.17, 0.03, 0xf2ddb4, 0, 0.22, 0.505);
  const T = parts();
  stem(T, [[0, 0.4, 0], [0.012, 0.56, 0], [0, 0.68, 0]], 0.016, 0x7ab04a, 4);
  for (const [a, y] of [[-1.4, 0.62], [1.6, 0.62], [0.2, 0.68]]) blade(T, mat(0, y, 0, -0.5, a, 0), { len: 0.2, w: 0.12, c1: 0x6ab04a, c2: 0xb4dc7a, bend: -0.2, nl: 5, nw: 2 });
  return (TUB = { tub: k.geo(), sprout: slimGeo(T.done()) });
}
export function buildFruitTub(g) {
  const G = tubGeo();
  const tub = mesh(G.tub);
  tub.castShadow = true;
  g.add(tub);
  let tree = null;
  let up = null;
  let tag = null;
  let t = 9;
  const u = g.userData;
  u.setTree = (kind, st = 4) => {
    if (tree) g.remove(tree);
    if (tag) g.remove(tag);
    tree = up = tag = null;
    if (!kind || !st) return;
    if (st === 1) tree = up = mesh(G.sprout);
    else {
      const b = buildFruitTree(kind, { small: true, flower: st === 3, fruit: st === 4 });
      tree = b.group;
      up = b.up;
      tree.scale.setScalar(st === 2 ? 0.42 : 0.68);
      tree.position.y = 0.41;
    }
    tag = buildDrop(kind); // 木桶上的小牌子：畫著種的是哪一種
    tag.scale.set(0.5, 0.5, 0.2);
    tag.position.set(0, 0.215, 0.53);
    g.add(tree, tag);
  };
  u.shake = () => (t = 0);
  u.tick = (dt) => {
    if (t > 1.2 || !up) return;
    t += dt;
    up.rotation.z = t > 1.2 ? 0 : Math.sin(t * 24) * 0.07 * (1 - t / 1.2);
  };
  u.setTree('apple', 4);
  return g;
}
