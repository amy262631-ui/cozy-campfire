import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { add, C, mix, regWear } from './outfitPass.js';

/**
 * 🦜 鸚鵡連帽斗篷（月票；作者 12/31 看過模擬圖「可以」；原始檔 docs/設計_鸚鵡斗篷.js.txt）
 *   斗篷掛在外套那格；連帽、手上的翅膀羽毛由 parrotCapeWear 另外掛（帽子要跟著頭動）
 *   有戴帽子 → 連帽收起來（只剩斗篷）；沒戴帽子 → 戴上連帽，耳朵、假髮、髮夾先藏起來
 *   5 色＝5 隻鸚鵡（game/parrots.js 的順序），第幾色不能改順序
 *   學舌：說話後帽子上的鸚鵡學最後幾個字（main.js 叫 echoOf）
 *   ⚡ 顏色寫在頂點、每件合成一塊、形狀大家共用
 */
const TAU = Math.PI * 2;
const H = Math.PI / 2;
const PAL = [
  { hood: 0x7cc84a, face: 0xffe45e, row: [0xa4dc62, 0x7cc84a, 0x4f9e3c], tip: 0x3a8ac0, beak: 0xf0bd62, cheek: 0xff9db0, lin: 0xffe98a, crest: [0x8fd65a, 0x7cc84a, 0x5aa83c], small: 1 },
  { hood: 0x2f86d8, face: 0xfff8ec, row: [0xffc62e, 0x3f98e8, 0x1f62b8], tip: 0xffc62e, beak: 0x3a343c, cheek: 0xffa8a8, lin: 0xffdc7a, crest: [0x8ccf5a, 0x2f86d8, 0x1f62b8], small: 1 },
  { hood: 0xe23c34, face: 0xfff4ea, row: [0xe23c34, 0xffc93a, 0x2f7fd0], tip: 0x2f7fd0, beak: 0xf6e6c4, cheek: 0xffa0a0, lin: 0xffd9c0, crest: [0xf0554a, 0xe23c34, 0xc22f2a], small: 1 },
  { hood: 0xffe97e, face: 0xfff3b0, row: [0xf4f4f2, 0xb4bac4, 0x8a909c], tip: 0xffec8a, beak: 0xc8b8b4, cheek: 0xff8a3a, lin: 0xfff6cf, crest: [0xffe25a, 0xf4d23a, 0xffd23c] },
  { hood: 0xfffdf8, face: 0xffffff, row: [0xffffff, 0xfff6d0, 0xffe88a], tip: 0xffdc3a, beak: 0x4a4448, cheek: 0xffb4b4, lin: 0xfff3b8, crest: [0xffdc3a, 0xffe76a, 0xffc91e] },
];
const GOLD = 0xf0c25a;

/** 一片圓圓的大羽毛（中間一條淺色的梗） */
function feather(k, c, x, y, z, a, w, h, tilt, tip) {
  const at = { p: [x, y, z], r: [0, a, 0] };
  k.ball(1, c, 0, -h * 0.5, 0, { s: [w, h * 0.62, 0.02], r: [-tilt, 0, 0], seg: 9, seg2: 6, at });
  if (tip) k.ball(1, tip, 0, -h * 0.9, h * tilt * 0.42 + 0.006, { s: [w * 0.62, h * 0.24, 0.019], r: [-tilt, 0, 0], seg: 7, seg2: 5, at });
  k.ball(1, mix(c, 0xffffff, 0.28), 0, -h * 0.42, h * tilt * 0.2 + 0.012, { s: [w * 0.1, h * 0.42, 0.012], r: [-tilt, 0, 0], seg: 5, seg2: 3, at });
}
/** 斗篷：內襯＋三層羽毛＋尾羽＋金色扣子 */
function cape(g, p) {
  const k = kit();
  const open = 0.62; // 前面打開多寬
  const pts = [[0.225, 0.585], [0.29, 0.53], [0.345, 0.43], [0.372, 0.32], [0.395, 0.2], [0.41, 0.15]].map((q) => new THREE.Vector2(...q));
  k.add(new THREE.LatheGeometry(pts, 26, open, TAU - open * 2), p.lin);
  const rows = [[0.31, 0.412, 0.2, 12], [0.425, 0.375, 0.3, 11], [0.545, 0.29, 0.62, 9]]; // [高, 離中心, 往外斜, 幾片]
  rows.forEach(([y, r, tilt, n], i) => {
    for (let j = 0; j < n; j++) {
      const a = open + 0.05 + (j + 0.5) * ((TAU - open * 2 - 0.1) / n);
      feather(k, p.row[2 - i], Math.sin(a) * r, y, Math.cos(a) * r, a, 0.092, 0.195, tilt, i === 0 ? p.tip : 0);
    }
  });
  for (const [x, l, c] of [[-0.085, 0.25, p.row[2]], [0.085, 0.25, p.row[2]], [0, 0.33, p.tip]]) k.ball(1, c, x, 0.13 - l * 0.12, -0.43 - l * 0.3, { s: [0.052, 0.018, l * 0.5], r: [-0.42, x * 2.4, 0], seg: 12, seg2: 8 });
  k.add(new THREE.TorusGeometry(0.232, 0.032, 7, 26, TAU - open * 1.1), p.hood, 0, 0.575, 0, { r: [H, 0, H + open * 0.55] });
  for (const s of [-1, 1]) k.ball(0.024, GOLD, s * 0.052, 0.522, 0.292, { s: [1, 1, 0.6] });
  k.ball(1, GOLD, 0, 0.522, 0.3, { s: [0.05, 0.009, 0.009], seg: 8, seg2: 6 });
  add(g, k.geo(), C(0xffffff));
}
/** 手上的翅膀羽毛：揮手時張開（s：-1 左手、1 右手） */
function wing(p, s) {
  const k = kit();
  for (let i = 0; i < 4; i++) k.ball(1, i > 1 ? p.row[2] : p.row[1], s * (0.03 + i * 0.012), -0.035 - i * 0.012, 0.03 - i * 0.042, { s: [0.022, 0.1 + i * 0.012, 0.04], r: [0.25 + i * 0.14, 0, s * 0.42], seg: 9, seg2: 7 });
  k.ball(1, p.hood, s * 0.018, 0.02, 0, { s: [0.05, 0.05, 0.07], seg: 12, seg2: 8 });
  return k.geo();
}
/** 粗細會變的彎管（嘴、翹毛） */
function horn(k, P, W, T, c, n = 9, m = 12) {
  const pos = [];
  const I = [];
  const e = new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0);
  const N = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const q = P(u);
    e.set(...P(Math.min(1, u + 0.01))).sub(new THREE.Vector3(...P(Math.max(0, u - 0.01)))).normalize();
    N.crossVectors(X, e).normalize();
    for (let j = 0; j <= m; j++) {
      const t = (j / m) * TAU;
      pos.push(q[0] + Math.cos(t) * W(u), q[1] + N.y * Math.sin(t) * T(u), q[2] + N.z * Math.sin(t) * T(u));
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j;
      I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  k.add(g, c);
}
const R = 0.415;
/** 連帽：鸚鵡臉在額頭上，自己的臉露在下面（作者：頭部後方不要有羽毛） */
function hood(p) {
  const k = kit();
  const tilt = 0.3;
  const a0 = 0.86; // 露出臉的開口多大
  const S = [1.06, 1, 1.02];
  const shell = new THREE.SphereGeometry(R, 30, 16, 0, TAU, a0, Math.PI - a0);
  shell.rotateX(H + tilt);
  k.add(shell, p.hood, 0, 0.012, -0.012, { s: S });
  const rim = new THREE.TorusGeometry(R * Math.sin(a0), 0.02, 6, 30);
  rim.translate(0, 0, R * Math.cos(a0));
  rim.rotateX(tilt);
  k.add(rim, p.small ? p.face : mix(p.hood, 0xffffff, 0.45), 0, 0.012, -0.012, { s: S });
  const on = (a, e, r = R + 0.004) => [Math.sin(a) * Math.cos(e) * r * 1.06, Math.sin(e) * r + 0.012, Math.cos(a) * Math.cos(e) * r * 1.02 - 0.012];
  for (const s of [-1, 1]) {
    const at = { p: on(s * 0.46, 0.86), r: [-0.8, s * 0.46, 0] };
    k.ball(0.078, p.face, 0, 0, -0.016, { s: [1, 1, 0.4], seg: 16, seg2: 10, at });
    k.ball(0.043, 0x1c1512, 0, 0.002, 0.014, { s: [1, 1.1, 0.5], seg: 14, seg2: 9, at });
    k.ball(0.012, 0xffffff, -0.011, 0.016, 0.034, { seg: 8, seg2: 6, at });
    k.ball(0.036, p.cheek, ...on(s * 0.86, 0.66), { s: [1, 0.75, 0.32], r: [-0.62, s * 0.86, 0], seg: 12, seg2: 8 });
  }
  const [, by, bz] = on(0, 0.76, R);
  const w = (u) => 0.062 * Math.sqrt(Math.max(0, 1 - u ** 2.2)) + 0.002;
  horn(k, (u) => [0, by + 0.035 - (1 - Math.cos(u * 1.75)) * 0.085, bz - 0.02 + Math.sin(u * 1.75) * 0.092], w, (u) => w(u) * 0.8, p.beak);
  k.ball(0.032, mix(p.beak, 0xffffff, 0.25), 0, by + 0.052, bz + 0.005, { s: [1.2, 0.55, 0.8] });
  const T = p.small ? [[0, 0.62, 0], [-0.035, 0.5, 1], [0.035, 0.5, 1]] : [[0, 1, 0], [-0.03, 0.9, 1], [0.03, 0.9, 1], [-0.06, 0.7, 2], [0.06, 0.7, 2]];
  for (const [x, l, q] of T) {
    const L = 0.26 * l;
    const f = (u) => Math.sin(Math.PI * (0.2 + u * 0.8)) ** 0.75;
    horn(k, (u) => [x * (1 + u * 1.6), R - 0.01 + u * L * 0.86, -0.03 - u * L * 0.55 + u * u * L * 0.6], (u) => (p.small ? 0.036 : 0.034) * f(u) + 0.001, (u) => 0.02 * f(u) + 0.001, p.crest[q], 8, 9);
  }
  return k.geo();
}
regWear('parrotCape', cape, PAL);

const made = new Map();
let MAT = null;
const mesh = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  const m = new THREE.Mesh(made.get(key), (MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide })));
  m.name = 'pass';
  m.userData.keepGeo = true;
  m.castShadow = true;
  return m;
};
/** 穿上／脫掉（ProceduralFox.setOutfit 每次換衣服都叫）；covered＝有戴帽子 */
export function parrotCapeWear(fox, st, ci, covered) {
  for (const o of fox.prtCape ?? []) o.removeFromParent(); // 形狀、材質共用，不用清
  fox.prtCape = null;
  fox.prtHood = null;
  if (st !== 'parrotCape') return;
  const i = PAL[ci] ? ci : 0;
  fox.prtCape = fox.arms.map((a, n) => {
    const g = new THREE.Group();
    g.scale.set(1 / a.scale.x, 1 / a.scale.y, 1 / a.scale.z); // 手是壓扁的球，抵銷壓扁
    g.add(mesh(`w${n}|${i}`, () => wing(PAL[i], n ? 1 : -1)));
    a.add(g);
    return g;
  });
  if (covered) return;
  fox.prtHood = mesh(`h|${i}`, () => hood(PAL[i]));
  fox.prtHood.visible = !fox.blanket?.body.visible;
  fox.head.add(fox.prtHood);
  fox.prtCape.push(fox.prtHood);
  for (const e of fox.ears ?? []) e.visible = false;
  for (const k of ['hair', 'clip']) if (fox.outfit[k]) fox.outfit[k].visible = false;
}
/** 🦜 學舌：最後幾個字（中文 3 個字、英文 1～2 個單字）；太短或只有表情回傳 '' */
export function echoOf(text) {
  const s = String(text ?? '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim();
  if (!s) return '';
  const last = s.split(/\s+/);
  const w = last.at(-1);
  if (/^[\p{Script=Latin}\p{Script=Cyrillic}\p{N}]+$/u.test(w)) {
    const two = last.length > 1 ? `${last.at(-2)} ${w}` : w;
    return `${two.length <= 12 && /^[\p{Script=Latin}\p{Script=Cyrillic}\p{N} ]+$/u.test(two) ? two : w.slice(-12)}~`;
  }
  const c = [...w];
  return `${(c.length <= 4 ? c : c.slice(-3)).join('')}～`; // 4 個字以內整句學
}
