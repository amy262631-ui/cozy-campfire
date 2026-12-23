import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🌸 3/1 櫻花系列（作者 12/23 看過模擬圖說可）
 *   hanami_mat   賞花野餐墊：兩格寬、兩個人坐，中間小圓桌有三色糰子、便當、茶
 *   sakura_lamp  櫻花枝立燈：按 E 開關，花瓣燈罩會亮
 *   dango_pillow 三色糰子抱枕：按 E 抱抱，中間那顆眨眼
 *   ⚡ 不會動的合成一塊、顏色寫在頂點；形狀做過一次就記住，擺第二個不用再算
 */
const IDS = new Set(['hanami_mat', 'sakura_lamp', 'dango_pillow']);
const TAU = Math.PI * 2;
export const PINKS = [0xffc9dc, 0xffb3cf, 0xffdce8, 0xf79fc2, 0xffe9f1];
const BARK = 0x6a4636;
const TWIG = 0xc99a66;
const MATCHA = 0xa9d69a;
const MILK = 0xfffaf2;
const GEO = {};
const once = (id, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    markShared((GEO[id] = k.geo()));
  }
  return GEO[id];
};
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
const put = (g, id, make, mat) => {
  const m = new THREE.Mesh(once(id, make), mat);
  g.add(m);
  return m;
};
/** 五瓣小櫻花 */
export function blossom(k, x, y, z, s, i = 0, r = [0, 0, 0]) {
  const at = { p: [x, y, z], r };
  for (let a = 0; a < 5; a++) k.ball(0.05 * s, PINKS[i % 5], Math.cos(a * 1.2566) * 0.055 * s, Math.sin(a * 1.2566) * 0.055 * s, 0, { s: [1, 1, 0.35], seg: 8, seg2: 6, at });
  k.ball(0.026 * s, 0xffd977, 0, 0, 0.014 * s, { seg: 7, seg2: 5, at });
}
const tube = (k, pts, r, c, n = 14) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 7), c);

function mat(g) {
  const o = new THREE.Group();
  o.position.x = 0.4; // 兩格寬：放在兩格中間
  g.add(o);
  put(o, 'hanami', (k) => {
    k.box(1.52, 0.014, 0.76, 0xf7a9c0, 0, 0.007, 0);
    for (let i = 0; i < 5; i++) k.box(0.13, 0.016, 0.76, MILK, -0.6 + i * 0.3, 0.008, 0);
    for (let i = 0; i < 3; i++) k.box(1.52, 0.018, 0.09, 0xfbd3df, 0, 0.009, -0.24 + i * 0.24);
    // 兩個坐墊
    for (const s of [-1, 1]) {
      k.ball(0.2, s < 0 ? 0xffc9dc : 0xcfe8c4, s * 0.4, 0.05, 0, { s: [1, 0.32, 1], seg: 20, seg2: 10 });
      blossom(k, s * 0.62, 0.022, 0.27, 0.85, s < 0 ? 3 : 1, [-Math.PI / 2, 0, 0]);
    }
    // 小圓桌：糰子、便當、茶
    k.cyl(0.19, 0.19, 0.028, TWIG, 0, 0.13, 0.08, { seg: 26 });
    for (const a of [0.4, 2.5, 4.6]) k.cyl(0.016, 0.016, 0.12, BARK, Math.cos(a) * 0.13, 0.065, 0.08 + Math.sin(a) * 0.13, { seg: 7 });
    for (const z of [0.13, 0.19]) {
      k.cyl(0.005, 0.005, 0.2, 0xe8c890, 0, 0.17, z, { r: [0, 0, Math.PI / 2], seg: 5 });
      [0xffb3cf, MILK, MATCHA].forEach((c, i) => k.ball(0.027, c, -0.05 + i * 0.05, 0.172, z, { seg: 12, seg2: 8 }));
    }
    k.box(0.15, 0.045, 0.09, 0xb8443c, 0.045, 0.167, 0.0);
    [MILK, 0xffd45e, 0x9fcf8f].forEach((c, i) => k.ball(0.022, c, 0.0 + i * 0.045, 0.192, 0.0, { seg: 10, seg2: 7 }));
    k.cyl(0.028, 0.022, 0.05, 0x9fcf8f, -0.09, 0.169, 0.0, { seg: 14 });
    for (let i = 0; i < 12; i++) k.ball(0.022, PINKS[i % 5], Math.sin(i * 5.1) * 0.7, 0.02, Math.cos(i * 3.3) * 0.33, { s: [1, 0.12, 0.65], r: [0, i, 0], seg: 6, seg2: 4 });
  }, vmat());
}

function lamp(g) {
  put(g, 'sk_lamp', (k) => {
    k.cyl(0.16, 0.19, 0.065, MILK, 0, 0.032, 0, { seg: 24 });
    tube(k, [[0, 0.04, 0], [0.04, 0.44, 0], [-0.05, 0.84, 0], [0.09, 1.2, 0], [0.31, 1.34, 0]], 0.022, BARK, 24);
    tube(k, [[-0.032, 0.8, 0], [-0.18, 1.0, 0.04], [-0.31, 1.04, 0.06]], 0.014, BARK);
    [[0.08, 1.18, 0.03], [0.2, 1.3, 0.03], [0.32, 1.345, 0.02], [-0.16, 0.96, 0.05], [-0.31, 1.04, 0.07], [-0.048, 0.86, 0.04], [0.024, 0.58, 0.03], [-0.24, 1.02, 0.06], [0.14, 1.26, -0.025]].forEach(([x, y, z], i) => blossom(k, x, y, z, 0.92, i, [0, i % 2 ? 0.35 : -0.3, 0]));
    for (const [x, y, l] of [[0.3, 1.33, 0.27], [-0.3, 1.03, 0.2], [0.13, 1.24, 0.17]]) k.cyl(0.005, 0.005, l, BARK, x, y - l / 2, 0.015, { seg: 5 });
  }, vmat());
  // 花瓣燈罩、燈泡（按 E 開關時一起亮、一起暗）
  put(g, 'sk_shade', (k) => {
    for (const [x, y, l, s] of [[0.3, 1.33, 0.27, 0.8], [-0.3, 1.03, 0.2, 0.66], [0.13, 1.24, 0.17, 0.54]]) {
      const cy = y - l - 0.07 * s;
      for (let i = 0; i < 5; i++) k.ball(0.1 * s, 0xffc4d8, x + Math.cos(i * 1.2566) * 0.055 * s, cy, 0.015 + Math.sin(i * 1.2566) * 0.055 * s, { s: [0.75, 1.15, 0.75], seg: 10, seg2: 8 });
      k.ball(0.05 * s, 0xfff0b8, x, cy - 0.11 * s, 0.015, { seg: 9, seg2: 6 });
    }
  }, vmat({ emissive: 0xff8fb8, emissiveIntensity: 0.7, roughness: 0.6 }));
}

function dango(g) {
  put(g, 'dango', (k) => {
    k.cyl(0.018, 0.018, 0.74, TWIG, 0, 0.13, 0, { r: [0, 0, Math.PI / 2], seg: 8 });
    [0xffb3cf, MILK, MATCHA].forEach((c, i) => k.ball(0.145, c, (i - 1) * 0.225, 0.137, 0, { s: [0.95, 0.94, 0.95], seg: 22, seg2: 14 }));
    for (const s of [-1, 1]) k.ball(0.018, 0xffa9b4, s * 0.08, 0.125, 0.115, { s: [1.2, 0.8, 0.5], seg: 8, seg2: 6 });
    k.add(new THREE.TorusGeometry(0.014, 0.0045, 5, 10, Math.PI), 0x4a3426, 0, 0.142, 0.138, { r: [0, 0, Math.PI] });
    blossom(k, -0.225, 0.25, 0.065, 0.8, 4, [-0.85, 0, 0]);
  }, vmat({ roughness: 0.92 }));
  // 眼睛：平常偶爾眨一下；按 E 開心地眨兩下
  const eyes = put(g, 'dango_eyes', (k) => {
    for (const s of [-1, 1]) k.ball(0.0155, 0x4a3426, s * 0.046, 0, 0, { s: [0.9, 1.1, 0.5], seg: 9, seg2: 7 });
  }, vmat({ roughness: 0.4 }));
  eyes.position.set(0, 0.158, 0.13);
  let wink = 0;
  g.userData.play = () => (wink = 1);
  g.userData.tick = (dt, time) => {
    if (wink > 0) wink = Math.max(0, wink - dt / 0.9);
    const shut = wink > 0 ? Math.sin(wink * TAU * 2) > 0 : (time + 1) % 4.5 < 0.13;
    eyes.scale.y = shut ? 0.12 : 1;
    g.children[0].scale.y = 1 - Math.sin(wink * Math.PI) * 0.12;
  };
}

export function buildSakura(id, g) {
  if (!IDS.has(id)) return false;
  ({ hanami_mat: mat, sakura_lamp: lamp, dango_pillow: dango })[id](g);
  return true;
}
