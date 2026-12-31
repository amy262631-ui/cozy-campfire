import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🦜 鸚鵡模型（作者 12/25 看過模擬圖；原始檔 docs/設計_鸚鵡棲木鳥籠.js.txt）
 *   buildParrot(kind) → { obj, head, wings: [左, 右], pose({ flap, tilt, nod, open }) }；高約 0.33，腳在 y = 0、臉朝 +Z
 *   ⚡ 身體、頭、兩片翅膀各一塊，每種只做一次大家共用（keepGeo），材質也共用
 */
const TAU = Math.PI * 2;
const DARK = 0x1c1512;
const GOLD = 0xe8bf6a;
const WOOD = 0x9a6a40;
const WOOD2 = 0xb98352;
// prettier-ignore
const SP = {
 green:{body:0x7cc84a,belly:0xa4dc62,head:0x7cc84a,face:0xffe45e,wing:[0x5aa83c,0x7cc84a,0x4a8a3a],tail:[0x3a8ac0,0x5aa83c],beak:0xe8b45a,cheek:0xff9db0,bar:0x3a4a2a,spot:0x4a78d8},
 blue:{body:0x2f86d8,belly:0xffc62e,head:0x2f86d8,face:0xfff8ec,wing:[0x1f62b8,0x2f86d8,0x1a4a94],tail:[0x1f62b8,0xffc62e],beak:0x2e2a2e,cheek:0xffa8a8,front:0x8ccf5a,lines:1,bib:0x2e2a2e},
 red:{body:0xe23c34,belly:0xee5248,head:0xe23c34,face:0xfff4ea,wing:[0xe23c34,0xffc93a,0x2f7fd0],tail:[0xe23c34,0x2f7fd0],beak:0xf6e6c4,tip:0x3a3030,cheek:0xffa0a0,lines:1},
 tiel:{body:0xa9aeb8,belly:0xc2c6ce,head:0xffec8a,face:0xffec8a,wing:[0x8a909c,0xf6f6f6,0x747a86],tail:[0x8a909c,0xffec8a],beak:0xc8b8b4,cheek:0xff8a3a,big:1,crest:[0xffe25a,0xf4d23a,0xa9aeb8]},
 too:{body:0xffffff,belly:0xfffdf4,head:0xffffff,face:0xffffff,wing:[0xf4f4f0,0xffffff,0xe9e9e4],tail:[0xf4f4f0,0xfff0a0],beak:0x3a3638,cheek:0xffb4b4,crest:[0xffdc3a,0xffe76a,0xffc91e]},
};
export const PARROT_KINDS = Object.keys(SP);
/** 一根粗細會變的彎管（嘴、冠羽）：P(u) 位置、W(u) 半寬、T(u) 半厚 */
function horn(k, P, W, T, c, n = 8, m = 9) {
  const pos = [];
  const I = [];
  const e = new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0);
  const N = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = P(u);
    e.set(...P(Math.min(1, u + 0.01))).sub(new THREE.Vector3(...P(Math.max(0, u - 0.01)))).normalize();
    N.crossVectors(X, e).normalize();
    for (let j = 0; j <= m; j++) {
      const t = (j / m) * TAU;
      pos.push(p[0] + Math.cos(t) * W(u), p[1] + N.y * Math.sin(t) * T(u), p[2] + N.z * Math.sin(t) * T(u));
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
const made = new Map();
function shape(kind) {
  if (made.has(kind)) return made.get(kind);
  const c = SP[kind];
  let k = kit();
  k.ball(0.105, c.body, 0, 0.125, 0, { s: [1, 1.12, 0.95], seg: 18, seg2: 13 });
  k.ball(0.08, c.belly, 0, 0.115, 0.05, { s: [0.95, 1.14, 0.72], seg: 18, seg2: 13 });
  for (const [x, l, q] of [[-0.028, 0.15, 0], [0.028, 0.15, 0], [0, 0.19, 1]]) k.ball(0.03, c.tail[q], x, 0.05 - l * 0.1, -0.1 - l * 0.36, { s: [0.85, 0.35, (l / 0.034) * 0.62], r: [-0.3, x * 2.5, 0], seg: 8, seg2: 6 });
  for (const s of [-1, 1]) for (const a of [-0.45, 0, 0.45]) k.ball(0.013, 0xd8a08a, s * 0.036 + Math.sin(a) * 0.02, 0.008, 0.028 + Math.cos(a) * 0.016, { s: [0.75, 0.7, 1.6], r: [0, a, 0], seg: 6, seg2: 4 });
  const body = k.geo();
  k = kit();
  k.ball(0.112, c.head, 0, 0.045, 0, { s: [1.06, 0.98, 0.98], seg: 20, seg2: 14 });
  if (c.front) k.ball(0.07, c.front, 0, 0.105, 0.048, { s: [1.05, 0.55, 0.7], r: [-0.6, 0, 0], seg: 16, seg2: 9 });
  if (kind === 'green') k.ball(0.094, c.face, 0, 0.036, 0.032, { s: [1, 0.92, 0.88], seg: 18, seg2: 13 });
  if (c.lines) for (const s of [-1, 1]) k.ball(0.05, c.face, s * 0.062, 0.04, 0.066, { s: [0.85, 1.02, 0.62], r: [0, s * 0.62, 0], seg: 14, seg2: 10 });
  if (c.bib) k.ball(0.05, c.bib, 0, -0.02, 0.07, { s: [1.05, 0.4, 0.7], seg: 10, seg2: 7 });
  for (const s of [-1, 1]) {
    const at = { p: [s * 0.056, 0.053, 0.0925 + (kind === 'green' ? 0.004 : 0) + (c.lines ? 0.003 : 0)], r: [0, s * 0.5, 0] };
    k.ball(0.0225, DARK, 0, 0, 0, { s: [1, 1.12, 0.5], seg: 12, seg2: 8, at });
    k.ball(0.0078, 0xffffff, -0.006, 0.009, 0.0105, { seg: 6, seg2: 5, at });
    k.ball(0.004, 0xffffff, 0.007, -0.007, 0.0115, { seg: 5, seg2: 4, at });
    k.ball(c.big ? 0.024 : 0.017, c.cheek, s * 0.077, 0.013, c.big ? 0.072 : 0.076, { s: [1, c.big ? 1 : 0.72, 0.35], r: [0, s * 0.75, 0], seg: 10, seg2: 6 });
    if (c.lines) for (const i of [0, 1]) k.ball(0.006, kind === 'blue' ? 0x3a3a3a : 0xd86a5a, s * (0.064 + i * 0.008), 0.022 - i * 0.013, 0.0945 - i * 0.004, { s: [2, 0.32, 0.4], r: [0, s * 0.6, 0], seg: 5, seg2: 4 });
    if (c.spot) k.ball(0.008, c.spot, s * 0.05, -0.012, 0.1, { s: [1, 1.2, 0.5], seg: 6, seg2: 4 });
  }
  const B = (u) => [0, 0.052 - (1 - Math.cos(u * 1.8)) * 0.041, 0.088 + Math.sin(u * 1.8) * 0.037];
  const w = (u) => 0.031 * Math.sqrt(Math.max(0, 1 - u ** 2.2)) + 0.0012;
  horn(k, B, w, (u) => w(u) * 0.8, c.beak, 9, 10);
  if (c.tip) horn(k, (u) => B(0.68 + u * 0.32), (u) => w(0.68 + u * 0.32) + 0.0012, (u) => w(0.68 + u * 0.32) * 0.8 + 0.0012, c.tip, 4, 10);
  k.ball(0.017, c.tip ?? c.beak, 0, 0, 0.098, { s: [1.05, 0.62, 0.95], seg: 8, seg2: 5 });
  for (const s of [-1, 1]) k.ball(0.0035, 0x6a4a3a, s * 0.012, 0.052, 0.118, { seg: 5, seg2: 4 });
  if (c.crest) {
    const big = kind === 'too';
    const T = big ? [[0, 1, 0], [-0.02, 0.92, 1], [0.02, 0.92, 1], [-0.036, 0.76, 2], [0.036, 0.76, 2], [0, 0.7, 2]] : [[0, 0.86, 0], [-0.014, 0.74, 1], [0.014, 0.74, 1], [0, 0.55, 2]];
    T.forEach(([x, l, q], n) => {
      const L = (big ? 0.15 : 0.125) * l;
      const b = n === T.length - 1;
      const f = (u) => Math.sin(Math.PI * (0.2 + u * 0.8)) ** 0.75;
      horn(k, (u) => [x * (1 + u * (big ? 1.7 : 1)), 0.118 + u * L * (big ? 0.86 : 0.9) - (b ? 0.012 : 0), 0.03 - u * L * 0.6 + u * u * L * (big ? 0.55 : 0.3) - (b ? 0.03 : 0)], (u) => (big ? 0.021 : 0.0165) * f(u) + 0.0008, (u) => (big ? 0.01 : 0.008) * f(u) + 0.0006, c.crest[q], 6, 6);
    });
  }
  const head = k.geo();
  const wings = [-1, 1].map((s) => {
    k = kit();
    k.ball(0.075, c.wing[0], s * 0.006, -0.052, 0, { s: [0.34, 1.05, 0.82], r: [0.18, 0, s * 0.12], seg: 12, seg2: 9 });
    for (let i = 0; i < 4; i++) k.ball(0.03, c.wing[i > 1 ? 2 : 1], s * 0.014, -0.07 - i * 0.013, 0.034 - i * 0.026, { s: [0.42, 1.75 + i * 0.12, 0.72], r: [0.24, 0, s * 0.1], seg: 7, seg2: 6 });
    if (c.bar) for (let i = 0; i < 4; i++) k.ball(0.022, c.bar, s * 0.0285, -0.028 - i * 0.017, 0.012 - i * 0.004, { s: [0.2, 0.16, 1.25], r: [0.2, 0, 0], seg: 6, seg2: 4 });
    return k.geo();
  });
  const r = { body, head, wings };
  made.set(kind, r);
  return r;
}
let MAT = null;
const mesh = (g) => {
  const m = new THREE.Mesh(g, (MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide })));
  m.userData.keepGeo = true;
  return m;
};
export function buildParrot(kind) {
  if (!SP[kind]) return null;
  const S = shape(kind);
  const obj = new THREE.Group();
  const body = mesh(S.body);
  body.castShadow = true;
  const head = new THREE.Group();
  head.position.set(0, 0.215, 0.005);
  const hm = mesh(S.head);
  hm.castShadow = true;
  head.add(hm);
  const wings = S.wings.map((g, i) => {
    const w = mesh(g);
    w.position.set((i ? 1 : -1) * 0.093, 0.175, -0.008);
    return w;
  });
  obj.add(body, head, ...wings);
  return {
    obj,
    head,
    wings,
    pose({ flap = 0, tilt = 0, nod = 0, turn = 0 } = {}) {
      head.rotation.set(nod, turn + tilt * 0.5, tilt);
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
    },
  };
}
/** 平常的小動作：歪頭、左右看、偶爾拍翅膀；talk＝正在說話（點頭）、fly＝主人在跑（一直拍） */
export function idleParrot(b, time, ph = 0, { talk = false, fly = 0 } = {}) {
  const u = time + ph * 7.3;
  const s = Math.floor(u / 2.6);
  const r = Math.sin(s * 127.1 + ph * 31) * 43758.5;
  const a = r - Math.floor(r);
  const e = Math.min(1, (u / 2.6 - s) * 5);
  b._t = (b._t ?? 0) + (((a - 0.5) * 0.75) - (b._t ?? 0)) * e * 0.2;
  const flutter = a > 0.8 && u / 2.6 - s < 0.32 ? Math.abs(Math.sin(u * 22)) * 0.95 : 0;
  b.pose({ tilt: b._t, turn: Math.sin(u * 0.7) * 0.25, nod: talk ? Math.sin(u * 13) * 0.16 : Math.sin(u * 1.9) * 0.03, flap: Math.max(flutter, fly * (0.35 + Math.abs(Math.sin(u * 15)) * 0.7)) });
}

// ---------- 🪵 棲木、鳥籠（家具） ----------
const tube = (k, p, r, c, n = 10, at, m = 6) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, m), c, 0, 0, 0, at ? { at } : {});
const fruits = (k, x, y, z) => {
  k.ball(0.034, 0xd8362f, x, y, z);
  k.ball(0.03, 0xf6a63a, x + 0.045, y - 0.004, z + 0.012);
  k.ball(0.022, 0x5a2c6c, x - 0.012, y + 0.012, z + 0.036);
  k.ball(0.022, 0x5a2c6c, x + 0.018, y + 0.02, z + 0.034);
};
const leaf = (k, x, y, z, a, s = 0.05) => k.ball(s, 0x6ab04a, x, y, z, { s: [0.5, 0.16, 1], r: [0.3, a, 0.2], seg: 8, seg2: 5 });
let FG = null;
function furnGeo() {
  if (FG) return FG;
  let k = kit();
  k.cyl(0.24, 0.27, 0.05, WOOD, 0, 0.025, 0, { seg: 26 });
  k.ring(0.25, 0.014, 0x7cba6a, 0, 0.05, 0, { r: [Math.PI / 2, 0, 0], seg: 28 });
  tube(k, [[0, 0.04, 0], [0.018, 0.35, 0.01], [-0.012, 0.62, 0], [0, 0.93, 0]], 0.034, WOOD2, 12, null, 8);
  tube(k, [[-0.36, 0.9, 0], [-0.12, 0.94, 0.01], [0.12, 0.93, 0], [0.37, 0.97, 0]], 0.027, 0xc49160, 12, null, 8);
  k.ball(0.032, 0xd8b080, -0.37, 0.9, 0);
  k.ball(0.032, 0xd8b080, 0.38, 0.97, 0);
  tube(k, [[0.02, 0.6, 0], [0.1, 0.66, 0.03], [0.17, 0.75, 0.05]], 0.018, WOOD2, 6);
  leaf(k, 0.18, 0.77, 0.05, 0.5);
  leaf(k, 0.13, 0.75, 0.08, -0.6);
  leaf(k, -0.16, 0.9, -0.03, 1);
  k.cyl(0.072, 0.05, 0.05, 0xf4c0b8, -0.27, 0.76, 0.03, { seg: 18 });
  k.ring(0.072, 0.009, 0xfff4e6, -0.27, 0.785, 0.03, { r: [Math.PI / 2, 0, 0], seg: 18 });
  for (const s of [-1, 1]) tube(k, [[-0.27 + s * 0.068, 0.785, 0.03], [-0.27 + s * 0.03, 0.86, 0.015], [-0.27, 0.9, 0]], 0.004, GOLD, 4, null, 4);
  fruits(k, -0.285, 0.797, 0.03);
  tube(k, [[0.28, 0.95, 0], [0.28, 0.84, 0], [0.28, 0.78, 0]], 0.005, 0xe88aa0, 2, null, 4);
  k.ball(0.03, GOLD, 0.28, 0.765, 0);
  k.cyl(0.034, 0.036, 0.012, GOLD, 0.28, 0.748, 0, { seg: 14 });
  k.ball(0.011, 0x8a6a30, 0.28, 0.738, 0, { seg: 6, seg2: 5 });
  const perch = k.geo();

  k = kit();
  k.cyl(0.3, 0.3, 0.05, WOOD2, 0, 0.3, 0, { seg: 28 });
  k.cyl(0.27, 0.27, 0.02, 0xf4e2b8, 0, 0.33, 0, { seg: 26 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.785;
    tube(k, [[Math.sin(a) * 0.24, 0.29, Math.cos(a) * 0.24], [Math.sin(a) * 0.29, 0.14, Math.cos(a) * 0.29], [Math.sin(a) * 0.27, 0.01, Math.cos(a) * 0.27]], 0.02, WOOD, 6);
    k.ball(0.028, WOOD, Math.sin(a) * 0.27, 0.02, Math.cos(a) * 0.27, { seg: 8, seg2: 6 });
  }
  fruits(k, 0.13, 0.37, 0.1);
  k.cyl(0.06, 0.045, 0.03, 0xf4c0b8, 0.14, 0.35, 0.11, { seg: 16 });
  leaf(k, -0.2, 0.35, 0.16, 0.4, 0.045);
  leaf(k, -0.15, 0.35, 0.2, -0.8, 0.045);
  for (const s of [-1, 1]) {
    k.ball(0.05, 0xff9ab4, s * 0.052, 1.0, 0.03, { s: [1.15, 0.72, 0.45], r: [0, 0, s * 0.35] });
    tube(k, [[s * 0.01, 0.99, 0.03], [s * 0.04, 0.93, 0.05], [s * 0.06, 0.88, 0.055]], 0.012, 0xff9ab4, 4);
  }
  k.ball(0.022, 0xff7a9c, 0, 0.998, 0.045);
  const cage = k.geo();

  k = kit();
  const [R, B, T, W, n] = [0.275, 0.34, 0.72, 0.0065, 14];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const P = [[R * 0.86, T + 0.14], [R * 0.5, T + 0.235], [0, T + 0.27]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]);
    const door = i === 0 || i === 1 || i === n - 1;
    tube(k, [...(door ? [] : [[Math.sin(a) * R, B, Math.cos(a) * R], [Math.sin(a) * R, (B + T) / 2, Math.cos(a) * R]]), [Math.sin(a) * R, door ? T - 0.03 : T, Math.cos(a) * R], ...P], W, GOLD, door ? 7 : 10, null, 4);
  }
  k.ring(R, 0.011, GOLD, 0, B + 0.01, 0, { r: [Math.PI / 2, 0, 0], seg: 32 });
  k.ring(R, 0.01, GOLD, 0, T - 0.03, 0, { r: [Math.PI / 2, 0, 0], seg: 32 });
  const arc = [];
  for (let i = 0; i <= 14; i++) {
    const a = 0.62 + (i / 14) * (TAU - 1.24);
    arc.push([Math.sin(a) * R, 0.53, Math.cos(a) * R]);
  }
  tube(k, arc, 0.008, GOLD, 26, null, 4);
  k.ring(0.045, 0.01, GOLD, 0, T + 0.32, 0, { seg: 16 });
  k.ball(0.026, GOLD, 0, T + 0.272, 0);
  // 打開的小門：不是關著牠，想出來就出來
  const at = { p: [0.62 * R, 0, 0.8 * R], r: [0, 0.95, 0] };
  const dr = [[0, B + 0.02, 0], [0, T - 0.06, 0], [0.2, T - 0.06, 0], [0.2, B + 0.02, 0]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [dr[i], dr[(i + 1) % 4]];
    tube(k, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], b], 0.008, GOLD, 2, at, 4);
  }
  for (const x of [0.066, 0.133]) tube(k, [[x, B + 0.02, 0], [x, 0.5, 0], [x, T - 0.06, 0]], 0.006, GOLD, 2, at, 4);
  const wire = k.geo();
  k = kit(); // 籠子裡的鞦韆（轉軸在上面）
  for (const s of [-1, 1]) tube(k, [[s * 0.1, -0.5, 0], [s * 0.09, -0.22, 0], [s * 0.03, 0, 0]], 0.005, GOLD, 5, null, 4);
  k.cyl(0.014, 0.014, 0.24, 0xc49160, 0, -0.505, 0, { r: [0, 0, Math.PI / 2], seg: 8 });
  const swing = k.geo();
  return (FG = { perch, cage, wire, swing });
}
/** birds：站在上面的鸚鵡 [種類]（棲木 2 隻、鳥籠 1 隻） */
export function buildParrotFurn(id, g, birds = []) {
  const G = furnGeo();
  const list = [];
  const add = (kind, parent, x, y, s) => {
    const b = kind && buildParrot(kind);
    if (!b) return;
    b.obj.position.set(x, y, 0);
    b.obj.scale.setScalar(s);
    parent.add(b.obj);
    list.push(b);
  };
  let sw = null;
  if (id === 'prt_perch') {
    g.add(mesh(G.perch));
    add(birds[0], g, birds[1] ? -0.12 : 0.02, 0.955, 1);
    add(birds[1], g, 0.2, 0.962, 0.95);
  } else {
    g.add(mesh(G.cage));
    const w = new THREE.Mesh(G.wire, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.4 }));
    w.userData.keepGeo = true;
    sw = new THREE.Group();
    sw.position.set(0, 0.97, 0);
    sw.add(mesh(G.swing));
    add(birds[0], sw, 0, -0.492, 0.92);
    g.add(w, sw);
  }
  g.userData.birds = list.map((b, i) => ({ k: birds.filter(Boolean)[i], obj: b.obj, b })); // 🦜 按一下會說話（ParrotUI greet）
  g.userData.tick = (dt, time) => {
    list.forEach((b, i) => ((b.talk = Math.max(0, (b.talk ?? 0) - dt)), idleParrot(b, time, i + 1.7, { talk: b.talk > 0, fly: b.talk > 0 ? 0.35 : 0 })));
    if (sw) sw.rotation.x = Math.sin(time * 1.5) * (list.length ? 0.09 : 0.02);
  };
  g.userData.tick(0, 0);
}
