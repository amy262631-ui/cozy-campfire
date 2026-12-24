import * as THREE from 'three';
import { parts } from './lampBugModels.js';
import { kit } from './plantModels.js';
import { craftKit } from '../game/furnitureCraft.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🌲 迷霧森林的佈景（作者 12/24 23:46「可」）：大樹樁、灌木、裝飾小蘑菇、草叢，跟採集物同一種畫法
 *   形狀每種只做一次、大家共用；草叢、灌木很多棵 → 一次畫完（InstancedMesh）
 */
const { C, mix, hash, mat, blade, face, TAU } = kit;
const { ball, lathe, rockGeo, leaf, bloom, moss, shroom, pebbles, paint, LOW, TINY, DAISY, PINK, PURP, BLUE } = craftKit;
const H2 = Math.PI / 2;

const D = {
  /** 🪵 中央大樹樁：樹根、樹皮、年輪、青苔、小蘑菇（大小跟舊的一樣：半徑 0.9～1.1、高 0.74） */
  stump(T, L) {
    const N = 46;
    const rows = [[0, 1.0], [0.08, 0.98], [0.22, 0.93], [0.45, 0.89], [0.66, 0.9], [0.735, 0.88]];
    const [P, K, I] = [[], [], []];
    rows.forEach(([y, r], i) => {
      for (let j = 0; j <= N; j++) {
        const a = (j / N) * TAU;
        const root = Math.max(0, Math.cos(a * 6 + 0.5)) ** 2 * 0.3 * Math.max(0, 1 - y / 0.42) ** 1.6;
        const bark = 0.018 * Math.sin(a * 23) + 0.012 * Math.sin(a * 41 + y * 6);
        const q = r + root + bark;
        P.push(Math.sin(a) * q, y, Math.cos(a) * q);
        const c = mix(0x5e3f2a, 0xa27850, 0.45 + 0.35 * Math.sin(a * 23) + 0.2 * Math.sin(a * 9 + y * 11)).lerp(C(0x4f8a3e), Math.max(0, 0.75 - y * 3) * Math.max(0, Math.sin(a * 3 + 1)) * 0.8);
        K.push(c.r, c.g, c.b);
        if (i && j) { const b = i * (N + 1) + j; I.push(b - N - 2, b - N - 1, b - 1, b - 1, b - N - 1, b); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    T.own(g);
    paint(T, mat(0, 0.738, 0), new THREE.RingGeometry(0.001, 0.885, 28, 13).rotateX(-H2), (x, y, z) => { const r = Math.hypot(x, z) + 0.02 * Math.sin(Math.atan2(x, z) * 3); return r > 0.82 ? C(0x7a5434) : mix(0xc89a68, 0xf0d2a0, 0.5 + 0.5 * Math.sin(r * 46)); });
    for (const [a, r, y, s, w] of [[0.5, 0.7, 0.735, 0.24, 0.05], [2.7, 0.76, 0.735, 0.2, 0.04], [4.4, 0.74, 0.735, 0.16, 0.035], [1.5, 1.1, 0.04, 0.24, 0.1], [3.6, 1.12, 0.03, 0.2, 0.09], [5.5, 1.1, 0.04, 0.22, 0.1]]) moss(T, mat(Math.sin(a) * r, y, Math.cos(a) * r, 0, a), s, w, s * 0.75);
    shroom(T, mat(0.4, 0.75, 0.56), 2.6, 0xe0483e, { dots: 8, smile: true, seg: 15 });
    shroom(T, mat(0.62, 0.74, 0.36, 0, 0.5, -0.08), 1.6, 0xe0483e, { dots: 5, smile: true, seg: 13 });
    shroom(T, mat(-0.62, 0.74, -0.42, 0, 0, 0.06), 1.8, 0xf0a83a, { dots: 0, seg: 13 });
    for (let i = 0; i < 3; i++) { const a = -0.55 + i * 0.2; paint(T, mat(Math.sin(a) * 0.93, 0.3 + (i % 2) * 0.13, Math.cos(a) * 0.93, 0, a), new THREE.SphereGeometry(0.15, 12, 5, 0, TAU, 0, H2).scale(1, 0.35, 0.85), (x, y, z) => mix(0xb87a48, 0xffe8c4, Math.hypot(x, z) * 6)); } // 樹舌
    for (const [a, o] of [[2.2, DAISY], [2.45, PURP], [4.9, BLUE]]) { const x = Math.sin(a) * 1.28; const z = Math.cos(a) * 1.28; kit.stem(T, [[x, 0, z], [x, 0.08, z], [x, 0.16, z]], 0.01, 0x5fa04f, 3); bloom(T, mat(x, 0.17, z, 0.6, a), 0.085, o); for (let i = 0; i < 3; i++) leaf(T, mat(x, 0.01, z, 0, i * 2.1).multiply(mat(0, 0, 0, -0.7)), 0.13, 0.05); }
    pebbles(T, [[Math.sin(0.2) * 1.3, 0.03, Math.cos(0.2) * 1.3, 0.09, 0x9a9a94], [Math.sin(0.33) * 1.34, 0.02, Math.cos(0.33) * 1.34, 0.055, 0xc8b8a0]]);
    // 發光小蘑菇圈
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const s = 0.95 + hash(i) * 0.5; const M = mat(Math.sin(a) * 1.62, 0, Math.cos(a) * 1.62, 0, a, (hash(i, 3) - 0.5) * 0.25); paint(T, M, lathe([[0.0005, 0], [0.018 * s, 0], [0.013 * s, 0.075 * s]], 7, 3), () => C(0xe8fff6)); paint(L, M.clone().multiply(mat(0, 0.066 * s, 0)), new THREE.SphereGeometry(0.052 * s, 10, 4, 0, TAU, 0, H2).scale(1, 0.85, 1), (x, y) => mix(0x7ce8d4, 0xe4fffa, y * 16)); }
  },
};
/** 🌳 灌木：圓圓的葉叢＋一片片葉子＋果子（藍莓、紅莓、橘莓、小白花） */
const bush = (c, seed, flower) => (T) => {
  const G = [0x3f7a42, 0x6aac54];
  const O = [[0, 0.17, 0, 0.23], [0.17, 0.12, 0.05, 0.165], [-0.17, 0.13, 0.03, 0.17], [0.02, 0.12, 0.15, 0.17], [-0.04, 0.13, -0.15, 0.165]];
  for (const [x, y, z, r] of O) paint(T, mat(x, y, z), rockGeo(r, r * 0.92, r, seed + x * 9, 0.1, 10), (a, b) => mix(G[0], G[1], 0.25 + (b / r) * 0.45));
  for (let i = 0; i < 96; i++) { // 葉子貼著葉叢、尖端微微翹起來
    const [x, y, z, r] = O[i % 5];
    const a = i * 2.4 + seed;
    const e = -0.35 + hash(i, seed) * 1.75;
    if (O.some(([X, Y, Z, R], k) => k !== i % 5 && Math.hypot(x + Math.sin(a) * Math.cos(e) * r - X, y + Math.sin(e) * r - Y, z + Math.cos(a) * Math.cos(e) * r - Z) < R * 0.9)) continue; // 埋在裡面看不到的不做
    leaf(T, mat(x + Math.sin(a) * Math.cos(e) * r * 0.97, y + Math.sin(e) * r * 0.92, z + Math.cos(a) * Math.cos(e) * r * 0.97, 0, a).multiply(mat(0, 0, 0, H2 - e)).multiply(mat(0, 0, 0, 0, (hash(i, 7) - 0.5) * 2.2)).multiply(mat(0, 0, -0.045, -0.3)), 0.13, 0.078, hash(i) > 0.5 ? 0x4f9a4a : 0x3f8844, hash(i, 2) > 0.45 ? 0xa4e082 : 0x7cc860, 0.1);
  }
  for (let i = 0; i < 9; i++) {
    const [x, y, z, r] = O[i % 5];
    const a = i * 2.1 + seed * 2;
    const e = 0.2 + hash(i, seed + 4) * 0.8;
    const M = mat(x + Math.sin(a) * Math.cos(e) * r * 1.06, y + Math.sin(e) * r, z + Math.cos(a) * Math.cos(e) * r * 1.06, 0, a);
    if (flower) bloom(T, M.multiply(mat(0, 0, 0, H2 - e)), 0.05, c);
    else { ball(T, M, 0.034, mix(c, 0xffffff, hash(i) * 0.12), 0, 0, 0, 1, 1, 1, LOW); ball(T, M, 0.0095, 0xffffff, 0.012, 0.016, 0.026, 1, 1, 0.5, TINY); if (i === 0) face(T, M.multiply(mat(0, -0.004, 0.031)), 0.5); }
  }
};
D.bush_blue = bush(0x5a7ae0, 1);
D.bush_red = bush(0xe8485a, 2);
D.bush_orange = bush(0xf49a3a, 3);
D.bush_flower = bush({ ...DAISY }, 4, true);
/** 🍄 裝飾小蘑菇 */
const trio = (a, b, seed) => (T) => {
  paint(T, mat(0, 0, 0), rockGeo(0.21, 0.035, 0.18, 2, 0.12, 22), (x, y, z) => mix(0x4f8a3e, 0x94c860, 0.35 + y * 12 + hash(Math.round(x * 60), Math.round(z * 60)) * 0.25));
  shroom(T, mat(0, 0.02, 0, 0, seed), 1.9, a, { dots: 6, smile: true, seg: 15 });
  shroom(T, mat(0.15, 0.01, 0.06, 0, 0.4 + seed, -0.12), 1.15, b, { dots: 4, seg: 12 });
  shroom(T, mat(-0.13, 0.01, 0.07, 0, -0.3, 0.12), 0.85, a, { dots: 3, seg: 11 });
  for (let i = 0; i < 4; i++) leaf(T, mat(-0.05, 0.01, -0.1, 0, i * 1.2 + seed).multiply(mat(0, 0, 0, -0.8)), 0.14, 0.035, 0x4f8f45, 0x9ad070, -0.35);
};
D.shroom_pink = trio(0xf08ab4, 0xc49ae8, 0);
D.shroom_gold = trio(0xf4b840, 0xe0563e, 1);
D.shroom_choco = trio(0xa8714a, 0xf4c878, 2);
/** 🌿 草叢三種：蕨、長草、幸運草 */
D.fern = (T) => { for (let k = 0; k < 8; k++) blade(T, mat(0, 0, 0, 0, k * 0.785 + 0.2).multiply(mat(0, 0, 0, -1.0 + (k % 2) * 0.28)), { len: 0.4 - (k % 3) * 0.05, w: 0.14, prof: 'dent', c1: 0x2f7a40, c2: k % 2 ? 0x8ad474 : 0xa8e488, mid: 0xc4f0a0, cup: 0.12, bend: -0.55, nl: 14, nw: 2 }); };
D.grass = (T) => { for (let i = 0; i < 15; i++) blade(T, mat(Math.sin(i * 2.4) * 0.045, 0, Math.cos(i * 2.4) * 0.045, 0, i * 2.4).multiply(mat(0, 0, 0, -1.2 + hash(i) * 0.35)), { len: 0.24 + hash(i, 2) * 0.2, w: 0.035, prof: 'lance', c1: 0x3a7a40, c2: i % 3 ? 0x86c866 : 0xb4e08a, cup: 0.25, bend: -0.45, nl: 4, nw: 2 }); };
D.clover = (T) => { for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 0.05 + (i % 4) * 0.045; const h = 0.09 + hash(i) * 0.07; const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]; T.tube([[x * 0.4, 0, z * 0.4], [x * 0.8, h * 0.6, z * 0.8], [x, h, z]], 0.005, 0x5fa04f, 3); for (let k = 0; k < 3; k++) blade(T, mat(x, h, z, 0, k * 2.094 + i).multiply(mat(0, 0, 0.004, -0.18)), { len: 0.06, w: 0.066, prof: 'round', c1: 0xbce8a0, c2: 0x5aa850, cup: 0.15, notch: 0.25, nl: 3, nw: 2 }); } bloom(T, mat(0.03, 0.2, 0.02, 0.3), 0.042, DAISY); T.tube([[0.01, 0, 0], [0.02, 0.1, 0.01], [0.03, 0.195, 0.02]], 0.005, 0x5fa04f, 3); };

/** 🌼 裝飾小花叢 */
const posy = (o, o2) => (T) => {
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.4; const r = i % 2 ? 0.05 : 0.115; const [x, z, h] = [Math.sin(a) * r, Math.cos(a) * r, 0.17 + hash(i) * 0.13]; T.tube([[x * 0.4, 0, z * 0.4], [x * 0.8, h * 0.6, z * 0.8], [x, h, z]], 0.006, 0x5fa04f, 3); bloom(T, mat(x, h, z, 0.55, a), 0.062 + hash(i, 2) * 0.016, i % 3 === 2 ? o2 : o); }
  for (let i = 0; i < 7; i++) leaf(T, mat(0, 0.005, 0, 0, i * 0.9).multiply(mat(0, 0, 0.02, -0.55)), 0.17, 0.05, 0x4f8f45, 0x9ad070, -0.35);
};
D.posy_pink = posy(PINK, DAISY);
D.posy_blue = posy(BLUE, PURP);
D.posy_white = posy(DAISY, BLUE);

export const DECOR_IDS = Object.keys(D);
const made = new Map();
/** 形狀（共用）：{ body, light } */
export function decorGeo(id) {
  if (!made.has(id)) {
    const [T, L] = [parts(), parts()];
    let lit = false;
    D[id](T, new Proxy(L, { get: (o, k) => ((lit = true), o[k]) }));
    made.set(id, { body: slimGeo(T.done()), light: lit ? slimGeo(L.done()) : null });
  }
  return made.get(id);
}

/** 一種佈景很多棵：一次畫完 */
export class DecorField {
  constructor() {
    this.at = new Map();
    this.body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
    this.light = new THREE.MeshBasicMaterial({ vertexColors: true });
  }
  add(id, x, z, ry = 0, s = 1) {
    if (!this.at.has(id)) this.at.set(id, []);
    this.at.get(id).push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)));
  }
  /**
   * 第一次走進森林才做，一張畫面做一種（約十幾張畫面，那時候畫面還是黑的）→ 遊戲打開不會變慢
   * 分成四個方向：鏡頭看不到的那一邊就不畫（很少棵的不分）
   */
  step(group) {
    for (const [id, all] of this.at) {
      this.at.delete(id);
      const d = decorGeo(id);
      const parts4 = all.length < 5 ? [all] : [0, 1, 2, 3].map((q) => all.filter((m) => (m.elements[12] > 0 ? 1 : 0) + (m.elements[14] > 0 ? 2 : 0) === q));
      for (const L of parts4) {
        if (!L.length) continue;
        for (const [g, m] of [[d.body, this.body], [d.light, this.light]]) {
          if (!g) continue;
          const o = new THREE.InstancedMesh(g, m, L.length);
          L.forEach((t, i) => o.setMatrixAt(i, t));
          o.castShadow = id === 'stump' && m === this.body;
          o.computeBoundingSphere();
          group.add(o);
        }
      }
      return;
    }
  }
}
