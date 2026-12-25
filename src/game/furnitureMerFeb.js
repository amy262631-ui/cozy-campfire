import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🐻 熊老闆 1/29～2/26 本週新貨（作者 12/23 看過模擬圖定案；模擬圖原始檔 docs/設計_熊老闆2月.js.txt）
 *   mer_tanghulu 糖葫蘆架（1/29）：按 E 抽一串起來轉一圈、閃糖光
 *   mer_treasure 聚寶盆財神熊（2/5）：按 E 金幣跳起來
 *   mer_tangyuan 小熊湯圓鍋（2/12）：湯圓浮浮沉沉、冒熱氣；按 E 攪一攪
 *   mer_yam      烤地瓜桶（2/19）：炭火亮、冒煙；按 E 翻地瓜
 *   mer_petalpile 櫻花堆裡的熊老闆（2/26）、mer_leafpile 落葉堆裡的熊老闆（10/1）：平常只露出耳朵；按 E 蹦出來、葉子（花瓣）飛；同一個模型換顏色
 *   mer_rocker   熊老闆搖椅（收齊 5 件送）：可以坐、會搖；椅背是補實的（作者：「不要沒有支撐簍空」）
 * ⚡ 不會動的合成一塊、顏色寫在頂點；形狀做過一次就記住，擺第二個不用再算；每幀只改位置、角度，不 new
 */
export const MER_FEB_IDS = new Set(['mer_tanghulu', 'mer_treasure', 'mer_tangyuan', 'mer_yam', 'mer_petalpile', 'mer_leafpile', 'mer_rocker']);
const TAU = Math.PI * 2;
const BEAR = 0xa8784a;
const CREAM = 0xf0d8b8;
const DARK = 0x2a1a12;
const PINK = 0xe8b8a0;
const RED = 0xd2392f;
const GOLD = 0xf2c14e;
const WOOD = 0x9a6a40;
const WOOD_D = 0x5e3a22;
const LEAF = [0xe0662f, 0xd8432f, 0xf0a33a, 0xe88a35, 0xc93a35];
const PETAL = [0xffc4da, 0xffafcd, 0xffdce9, 0xf79ac0, 0xffeef5];

const GEO = {};
export const once = (id, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    markShared((GEO[id] = k.geo()));
  }
  return GEO[id];
};
export const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
const gold = () => vmat({ metalness: 0.5, roughness: 0.3, emissive: 0x6a4400, emissiveIntensity: 0.3 });
export const put = (g, id, make, mat) => {
  const m = new THREE.Mesh(once(id, make), mat);
  g.add(m);
  return m;
};
const group = (g, x = 0, y = 0, z = 0) => {
  const o = new THREE.Group();
  o.position.set(x, y, z);
  g.add(o);
  return o;
};

/** 熊頭（臉朝 +Z）；hat＝熊老闆的深藍貝雷帽 */
export function head(k, x, y, z, r, { hat = true } = {}) {
  const at = { p: [x, y, z] };
  k.ball(r, BEAR, 0, 0, 0, { s: [1.1, 0.95, 1], seg: 20, seg2: 14, at });
  for (const s of [-1, 1]) {
    k.ball(r * 0.3, BEAR, s * r * 0.8, r * 0.72, -r * 0.05, { at });
    k.ball(r * 0.17, PINK, s * r * 0.8, r * 0.74, r * 0.18, { s: [1, 1, 0.6], seg: 9, seg2: 6, at });
    k.ball(r * 0.095, DARK, s * r * 0.36, r * 0.12, r * 0.92, { seg: 9, seg2: 6, at });
    k.ball(r * 0.03, 0xffffff, s * r * 0.36 - r * 0.03, r * 0.16, r, { seg: 5, seg2: 4, at });
    k.ball(r * 0.14, 0xf3a6a0, s * r * 0.6, -r * 0.12, r * 0.8, { s: [1, 0.7, 0.4], seg: 9, seg2: 6, at });
  }
  k.ball(r * 0.34, CREAM, 0, -r * 0.2, r * 0.84, { s: [1.1, 0.8, 0.7], at });
  k.ball(r * 0.1, DARK, 0, -r * 0.08, r * 1.07, { s: [1.2, 0.85, 1], seg: 9, seg2: 6, at });
  if (hat) {
    k.ball(r * 0.88, 0x2a3a6a, r * 0.16, r * 0.82, -r * 0.08, { s: [1.15, 0.36, 1.1], r: [0, 0, -0.2], seg: 18, at });
    k.ball(r * 0.11, 0x2a3a6a, r * 0.24, r * 1.14, -r * 0.08, { seg: 7, seg2: 5, at });
  }
}
export const paw = (k, x, y, z, s = 1) => {
  k.ball(0.06 * s, BEAR, x, y, z);
  k.ball(0.032 * s, PINK, x, y, z + 0.05 * s, { s: [1, 1, 0.4], seg: 9, seg2: 6 });
};
/** 楓葉（薄薄一片） */
function maple() {
  const p = [[0, 1], [0.16, 0.55], [0.42, 0.68], [0.36, 0.28], [0.92, 0.36], [0.72, 0.05], [0.86, -0.12], [0.36, -0.36], [0.4, -0.56], [0.06, -0.46], [0.04, -0.95]];
  const s = new THREE.Shape();
  s.moveTo(0, 1);
  for (const [a, b] of p.slice(1)) s.lineTo(a, b);
  for (const [a, b] of [...p].reverse().slice(0, -1)) s.lineTo(-a, b);
  return s;
}
/** 花瓣（水滴形、前面一個小缺口） */
function petalShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.8);
  s.quadraticCurveTo(-0.85, 0, -0.3, 0.8);
  s.lineTo(0, 0.55);
  s.lineTo(0.3, 0.8);
  s.quadraticCurveTo(0.85, 0, 0, -0.8);
  return s;
}
const leaf = (k, x, y, z, s, i, r = [0, 0, 0], pink = false) => k.add(new THREE.ShapeGeometry(pink ? petalShape() : maple(), 3), (pink ? PETAL : LEAF)[i % 5], x, y, z, { s: [s, s, s], r });
/** 五瓣小櫻花（黃花心） */
export function blossom(k, x, y, z, s, c, r) {
  const at = { p: [x, y, z], r };
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    k.ball(s * 0.42, c, Math.sin(a) * s * 0.5, Math.cos(a) * s * 0.5, 0, { s: [1, 1, 0.35], seg: 9, seg2: 6, at });
  }
  k.ball(s * 0.2, 0xffd45e, 0, 0, s * 0.12, { seg: 7, seg2: 5, at });
}
/** 會飛的小東西（金幣、葉子、亮片）：建好藏著，要用才出來 */
function burst(g, geo, mats, n) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.visible = false;
    m.castShadow = false;
    g.add(m);
    list.push(m);
  }
  /** t：0～1；從 (y0) 往外噴、掉下來 */
  return (t, y0, r = 0.42, h = 0.5) => {
    for (let i = 0; i < n; i++) {
      const m = list[i];
      m.visible = t > 0 && t < 1;
      if (!m.visible) continue;
      const a = i * 2.4;
      const v = 0.6 + (i % 3) * 0.2;
      m.position.set(Math.sin(a) * r * t * v, y0 + (4 * t * (1 - t) * h - t * 0.12) * v, Math.cos(a) * r * t * v);
      m.rotation.set(t * 9 + i, t * 7, i);
    }
  };
}
/** 熱氣：3 顆白球一直往上飄（共用一個材質，飄到頂縮小不見） */
function steam(g, x, y, z, h = 0.38, size = 0.05) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false });
  const geo = once('puff', (k) => k.ball(1, 0xffffff, 0, 0, 0, { seg: 9, seg2: 7 }));
  const list = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.noShadow = true;
    g.add(m);
    return m;
  });
  return (time) => {
    for (let i = 0; i < 3; i++) {
      const u = (time * 0.32 + i / 3) % 1;
      list[i].position.set(x + Math.sin(time * 1.2 + i * 2) * 0.03, y + u * h, z);
      list[i].scale.setScalar(size * Math.sin(Math.min(1, u * 1.15) * Math.PI) + 0.001);
    }
  };
}
/** 圖上的字（地瓜招牌） */
function sign(text, w, h) {
  const c = document.createElement('canvas');
  c.width = 125;
  c.height = 100;
  const x = c.getContext('2d');
  x.fillStyle = '#fff3dc';
  x.fillRect(0, 0, 125, 100);
  x.fillStyle = '#8a4a2c';
  x.font = 'bold 40px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 62, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}
/** 按 E 的動作：play() 從頭開始，tick 裡拿 0～1（沒在動＝-1） */
export function player(g, sec) {
  let t = -1;
  g.userData.play = () => (t = 0);
  return (dt) => {
    if (t < 0) return -1;
    t += dt / sec;
    if (t >= 1) return (t = -1), 1;
    return t;
  };
}

function tanghulu(g) {
  put(g, 'th', (k) => {
    k.cyl(0.2, 0.24, 0.05, WOOD_D, 0, 0.025, 0, { seg: 24 });
    k.cyl(0.026, 0.03, 0.62, WOOD, 0, 0.34, 0);
    k.cyl(0.125, 0.125, 0.36, 0xe3bd72, 0, 0.72, 0, { seg: 24 });
    for (const y of [0.57, 0.72, 0.87]) k.ring(0.127, 0.012, RED, 0, y, 0, { r: [Math.PI / 2, 0, 0] });
    head(k, 0, 1.03, 0, 0.15);
    k.ring(0.1, 0.025, RED, 0, 0.9, 0, { r: [Math.PI / 2, 0, 0], seg: 20 });
  }, vmat());
  const FR = [0xd8261f, 0xf59a2f, 0x7fb84a];
  const candy = vmat({ roughness: 0.14, emissive: 0x2a0500, emissiveIntensity: 0.4 });
  const stick = (k, i, at) => {
    k.cyl(0.006, 0.006, 0.34, 0xf0dcae, 0, 0.17, 0, { seg: 6, at });
    for (let q = 0; q < 4; q++) k.ball(0.036, FR[i % 4 === 2 ? (q % 2 ? 1 : 2) : 0], 0, 0.13 + q * 0.062, 0, { seg: 12, seg2: 9, at });
  };
  // 插在草把上的 12 串合成一塊（轉法：先往外倒再轉一圈）
  const e = new THREE.Euler();
  put(g, 'th_sticks', (k) => {
    for (let i = 0; i < 13; i++) {
      if (i === 5) continue; // 這一串會被抽起來，分開做
      const a = i * 2.4;
      e.setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, a, 0, 'YXZ')), 'XYZ');
      stick(k, i, { p: [Math.sin(a) * 0.1, 0.6 + (i % 5) * 0.065, Math.cos(a) * 0.1], r: [e.x, e.y, e.z] });
    }
  }, candy);
  const one = put(g, 'th_one', (k) => stick(k, 0), candy);
  const spark = burst(g, once('spark', (k) => k.add(new THREE.OctahedronGeometry(0.014), 0xfff0a0)), [new THREE.MeshBasicMaterial({ color: 0xffe88a })], 8);
  const rest = () => (one.position.set(0.02, 0.7, 0.11), one.rotation.set(0.95, 0.15, 0, 'YXZ'));
  rest();
  const step = player(g, 1.8);
  g.userData.tick = (dt) => {
    const t = step(dt);
    if (t < 0) return;
    if (t >= 1) return rest(), spark(1, 0);
    const u = Math.sin(t * Math.PI);
    one.position.set(0.02, 0.7 + u * 0.12, 0.11 + Math.min(1, u * 2) * 0.16);
    one.rotation.set(0.95 * (1 - Math.min(1, u * 2)), 0.15 + t * TAU * 2, 0, 'YXZ');
    spark(t < 0.25 ? 0 : (t - 0.25) / 0.6, 0.95, 0.3, 0.2);
  };
}

function treasure(g) {
  const lathe = [[0, 0.05], [0.2, 0.05], [0.3, 0.13], [0.36, 0.26], [0.35, 0.33], [0.38, 0.36], [0.35, 0.38], [0.3, 0.34], [0.29, 0.28]].map((p) => new THREE.Vector2(...p));
  put(g, 'tr', (k) => {
    k.add(new THREE.LatheGeometry(lathe, 32), 0xc8362c);
    k.ball(0.19, BEAR, 0, 0.45, -0.02, { s: [1, 0.95, 0.9], seg: 18, seg2: 12 });
    k.ball(0.12, CREAM, 0, 0.45, 0.1, { s: [1, 1, 0.5] });
    head(k, 0, 0.74, 0, 0.165, { hat: false });
    paw(k, 0.2, 0.6, 0.08);
    paw(k, -0.17, 0.46, 0.14);
    // 財神帽
    k.cyl(0.11, 0.135, 0.1, RED, 0, 0.89, -0.01, { seg: 20 });
    for (const s of [-1, 1]) k.ball(0.05, RED, s * 0.17, 0.87, -0.01, { s: [1.35, 0.55, 0.5], r: [0, 0, s * 0.25] });
  }, vmat({ roughness: 0.6 }));
  put(g, 'tr_gold', (k) => {
    k.cyl(0.17, 0.2, 0.05, GOLD, 0, 0.03, 0, { seg: 24 });
    k.ring(0.365, 0.022, GOLD, 0, 0.37, 0, { r: [Math.PI / 2, 0, 0], seg: 36 });
    k.cyl(0.33, 0.3, 0.02, GOLD, 0, 0.33, 0, { seg: 26 });
    for (const a of [0, 0.9, -0.9]) k.add(new THREE.TorusGeometry(0.05, 0.017, 6, 4), GOLD, Math.sin(a) * 0.345, 0.21, Math.cos(a) * 0.345, { r: [0, a, 0] });
    for (let i = 0; i < 15; i++) { // 金元寶
      const a = i * 2.4;
      const d = 0.24 + 0.03 * (i % 2);
      const at = { p: [Math.sin(a) * d, 0.375 + (i % 3) * 0.018, Math.cos(a) * d], r: [((i * 7) % 5) * 0.08 - 0.16, a, ((i * 3) % 5) * 0.1 - 0.2] };
      k.cyl(0.062, 0.04, 0.045, GOLD, 0, 0, 0, { s: [1.45, 1, 0.8], seg: 12, at });
      k.ball(0.037, GOLD, 0, 0.026, 0, { seg: 9, seg2: 6, at });
    }
    k.ring(0.135, 0.014, GOLD, 0, 0.85, -0.01, { r: [Math.PI / 2, 0, 0], seg: 22 });
    for (const s of [-1, 1]) k.ball(0.014, GOLD, s * 0.235, 0.89, -0.01, { seg: 7, seg2: 5 });
    k.ball(0.03, GOLD, 0, 0.91, 0.115, { s: [1, 1, 0.4] });
    k.ball(0.03, GOLD, 0, 0.955, -0.01);
    k.cyl(0.05, 0.05, 0.014, GOLD, 0.21, 0.72, 0.09, { r: [Math.PI / 2, 0, 0], seg: 18 });
  }, gold());
  const fly = burst(g, once('coin', (k) => k.cyl(0.034, 0.034, 0.012, GOLD, 0, 0, 0, { seg: 14 })), [gold()], 12);
  const step = player(g, 1.5);
  g.userData.tick = (dt) => {
    const t = step(dt);
    if (t >= 0) fly(t, 0.45, 0.42, 0.62);
  };
}

function tangyuan(g) {
  const pot = [[0, 0.17], [0.24, 0.17], [0.31, 0.23], [0.33, 0.36], [0.35, 0.38]].map((p) => new THREE.Vector2(...p));
  put(g, 'ty', (k) => {
    for (const a of [0.5, 2.6, 4.7]) k.box(0.05, 0.12, 0.05, WOOD_D, Math.sin(a) * 0.22, 0.06, Math.cos(a) * 0.22);
    k.cyl(0.25, 0.2, 0.07, 0x8a5a44, 0, 0.13, 0, { seg: 22 });
    k.add(new THREE.LatheGeometry(pot, 32), 0x4d86b8);
    k.ring(0.345, 0.018, 0xfff6e4, 0, 0.38, 0, { r: [Math.PI / 2, 0, 0], seg: 34 });
    for (const s of [-1, 1]) k.ring(0.055, 0.017, 0x35648f, s * 0.36, 0.33, 0, { seg: 14 });
    k.cyl(0.33, 0.33, 0.01, 0xf3dba0, 0, 0.345, 0, { seg: 28 });
    for (let i = 0; i < 6; i++) k.ball(0.013, [0xf0a53a, 0xd8432f][i % 2], Math.sin(i * 2.1) * 0.27, 0.352, Math.cos(i * 2.1) * 0.27, { seg: 6, seg2: 5 });
  }, vmat({ roughness: 0.4, side: THREE.DoubleSide }));
  const fire = new THREE.Mesh(once('ember', (k) => k.ball(0.05, 0xffb04a, 0, 0, 0, { s: [1.6, 1, 0.5] })), new THREE.MeshBasicMaterial({ color: 0xffb04a }));
  fire.position.set(0, 0.12, 0.2);
  g.add(fire);
  const dm = vmat({ roughness: 0.35 });
  const ball = (c) => once(`ty_${c}`, (k) => {
    k.ball(0.085, c, 0, 0, 0, { s: [1.05, 0.85, 1], seg: 18, seg2: 12 });
    for (const s of [-1, 1]) {
      k.ball(0.027, c, s * 0.058, 0.06, -0.005);
      k.ball(0.0095, DARK, s * 0.028, 0.036, 0.067, { seg: 7, seg2: 5 });
      k.ball(0.012, 0xf39a98, s * 0.05, 0.018, 0.066, { s: [1, 0.7, 0.5], seg: 7, seg2: 5 });
    }
    k.ball(0.022, 0xfff3e2, 0, 0.012, 0.074, { s: [1.2, 0.8, 0.6] });
    k.ball(0.008, DARK, 0, 0.022, 0.09, { seg: 7, seg2: 5 });
  });
  const list = [[-0.13, 0.1, 0xc79b6e], [0.12, 0.13, 0xfffaf2], [0, -0.06, 0xf6b8c4], [-0.2, -0.08, 0xfffaf2], [0.2, -0.06, 0xc79b6e]].map(([x, z, c]) => {
    const m = new THREE.Mesh(ball(c), dm);
    g.add(m);
    return { m, a: Math.atan2(x, z), r: Math.hypot(x, z) };
  });
  const ladle = group(g, 0.2, 0.36, -0.14);
  ladle.rotation.z = -0.5;
  ladle.add(new THREE.Mesh(once('ladle', (k) => k.cyl(0.014, 0.014, 0.42, WOOD, 0, 0.21, 0, { seg: 8 })), vmat()));
  const puff = steam(g, 0, 0.5, -0.05, 0.4, 0.07);
  const step = player(g, 2);
  let turn = 0;
  let sp = 0;
  g.userData.tick = (dt, time) => {
    const t = step(dt);
    sp += ((t >= 0 && t < 1 ? 4.5 : 0) - sp) * Math.min(1, dt * 3);
    turn = (turn + sp * dt) % TAU;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const a = b.a + turn;
      b.m.position.set(Math.sin(a) * b.r, 0.385 + Math.sin(time * 1.8 + i * 1.7) * 0.012, Math.cos(a) * b.r);
      b.m.rotation.z = Math.sin(time * 1.3 + i) * 0.08;
    }
    const q = 2.2 + turn * 2;
    ladle.position.set(Math.sin(q) * 0.24, 0.36, Math.cos(q) * 0.24);
    puff(time);
  };
  g.userData.tick(0, 0);
}

function yam(g) {
  const o = group(g, -0.09);
  put(o, 'ym', (k) => {
    const T = 0x7d6f66;
    k.cyl(0.27, 0.25, 0.5, T, 0, 0.31, 0, { seg: 26 });
    for (const [y, r] of [[0.1, 0.258], [0.31, 0.264], [0.53, 0.272]]) k.ring(r, 0.014, 0x5c5049, 0, y, 0, { r: [Math.PI / 2, 0, 0], seg: 30 });
    for (const a of [0.6, 2.6, 4.6]) k.box(0.05, 0.08, 0.05, 0x4a403a, Math.sin(a) * 0.2, 0.04, Math.cos(a) * 0.2);
    k.box(0.2, 0.15, 0.03, 0x4a403a, 0, 0.2, 0.245);
    for (const x of [-0.045, 0, 0.045]) k.box(0.012, 0.11, 0.04, 0x4a403a, x, 0.2, 0.25);
    k.cyl(0.25, 0.25, 0.02, 0x3a322d, 0, 0.555, 0, { seg: 24 });
    k.cyl(0.035, 0.035, 0.42, T, -0.16, 0.72, -0.2);
    k.cyl(0.06, 0.06, 0.02, T, -0.16, 0.95, -0.2);
    k.box(0.024, 0.62, 0.024, WOOD_D, 0.36, 0.31, 0.1);
    k.box(0.25, 0.2, 0.025, WOOD, 0.36, 0.62, 0.11);
    head(k, 0.36, 0.8, 0.1, 0.075);
    for (let i = 0; i < 13; i++) if (i % 3) k.ball(0.05, 0x3f3632, Math.sin(i * 2.4) * 0.06 * Math.sqrt(i), 0.56, Math.cos(i * 2.4) * 0.06 * Math.sqrt(i), { s: [1, 0.6, 1], seg: 7, seg2: 5 });
  }, vmat({ roughness: 0.6 }));
  put(o, 'ym_leaf', (k) => {
    leaf(k, 0.27, 0.53, 0.14, 0.045, 1, [0, 0, 0.5]);
    leaf(k, 0.45, 0.7, 0.14, 0.04, 2, [0, 0, -0.4]);
    for (let i = 0; i < 6; i++) leaf(k, -0.24 + i * 0.1, 0.012 + i * 0.001, 0.31 + (i % 2) * 0.04, 0.045, i, [-1.5, 0, i]);
  }, vmat({ side: THREE.DoubleSide }));
  const ember = new THREE.MeshBasicMaterial({ color: 0xffa23c });
  put(o, 'ym_fire', (k) => {
    k.box(0.15, 0.1, 0.034, 0xffffff, 0, 0.2, 0.247);
    for (let i = 0; i < 13; i += 3) k.ball(0.05, 0xffffff, Math.sin(i * 2.4) * 0.06 * Math.sqrt(i), 0.56, Math.cos(i * 2.4) * 0.06 * Math.sqrt(i), { s: [1, 0.6, 1], seg: 7, seg2: 5 });
  }, ember);
  const lbl = sign('🍠', 0.23, 0.18);
  lbl.position.set(0.36, 0.62, 0.125);
  o.add(lbl);
  const sweet = (cut) => once(cut ? 'yam_cut' : 'yam', (k) => {
    k.ball(0.062, 0x9c4f63, 0, 0, 0, { s: [2, 1, 1], seg: 14, seg2: 9 });
    for (const s of [-1, 1]) k.ball(0.025, 0x9c4f63, s * 0.125, 0, 0, { s: [1.3, 1, 1], seg: 7, seg2: 5 });
    if (cut) k.ball(0.05, 0xf5b13d, 0, 0.028, 0.012, { s: [1.9, 0.85, 0.95], seg: 14, seg2: 9 });
  });
  const ym = vmat({ roughness: 0.6 });
  const list = [[-0.09, 0.1, 0.4, 1], [0.11, 0.06, -0.5, 0], [0, -0.12, 0.1, 0]].map(([x, z, a, cut]) => {
    const m = new THREE.Mesh(sweet(cut), ym);
    m.position.set(x, 0.62, z);
    m.rotation.set(0, a, 0.08);
    o.add(m);
    return m;
  });
  const puff = steam(o, -0.15, 0.98, -0.18, 0.34, 0.055);
  const step = player(g, 1.4);
  g.userData.tick = (dt, time) => {
    puff(time);
    ember.color.setRGB(1, 0.36 + Math.sin(time * 3.1) * 0.05 + Math.sin(time * 7.3) * 0.03, 0.06);
    const t = step(dt);
    if (t < 0) return;
    for (let i = 0; i < 3; i++) {
      const u = Math.max(0, Math.min(1, (t - i * 0.15) / 0.65));
      list[i].position.y = 0.62 + Math.sin(u * Math.PI) * 0.2;
      list[i].rotation.x = t >= 1 ? 0 : u * TAU;
    }
  };
}

function leafpile(g, pink = false) {
  const n = pink ? 'pp' : 'lp';
  g.scale.setScalar(0.8);
  put(g, n, (k) => {
    k.add(new THREE.SphereGeometry(0.4, 22, 8, 0, TAU, 0, Math.PI / 2), pink ? 0xf5a3c4 : 0xc8582f, 0, 0, 0, { s: [1, 0.76, 1] }); // 只做上半顆，底部貼地
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // 每片貼著堆的表面、方向隨意（作者 12/23：照螺旋排又朝同一邊斜，看起來像在旋轉）
    const nrm = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const Z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < 230; i++) {
      const a = rnd() * TAU;
      const spin = rnd() * TAU;
      const size = 0.055 + rnd() * 0.03;
      const col = Math.floor(rnd() * 5);
      if (i < 55) { // 散在旁邊地上的
        const d = 0.37 + rnd() * 0.15;
        leaf(k, Math.sin(a) * d, 0.012 + i * 0.0004, Math.cos(a) * d, size, col, [-Math.PI / 2 + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, spin], pink);
        continue;
      }
      const h = rnd() * 0.98;
      const w = Math.sqrt(1 - h * h);
      const out = 1 + rnd() * 0.07;
      nrm.set(Math.sin(a) * w + (rnd() - 0.5), h / 0.76 + (rnd() - 0.5) * 0.6, Math.cos(a) * w + (rnd() - 0.5)).normalize();
      e.setFromQuaternion(q.setFromUnitVectors(Z, nrm).multiply(new THREE.Quaternion().setFromAxisAngle(Z, spin)));
      leaf(k, Math.sin(a) * w * 0.4 * out, h * 0.304 * out + 0.01, Math.cos(a) * w * 0.4 * out, size, col, [e.x, e.y, e.z], pink);
    }
    if (pink) for (const [x, y, z, c] of [[-0.25, 0.17, 0.26, 0], [0.26, 0.15, 0.27, 4], [0.03, 0.09, 0.415, 1], [-0.4, 0.03, 0.27, 4]]) blossom(k, x, y, z, 0.07, PETAL[c], [y < 0.05 ? -1.3 : -0.45, Math.atan2(x, z), 0, 'YXZ']);
  }, vmat({ side: THREE.DoubleSide, ...(pink ? { emissive: 0x5a2c40, emissiveIntensity: 0.35 } : {}) }));
  const bear = group(g);
  put(bear, `${n}_bear`, (k) => {
    k.ball(0.17, BEAR, 0, 0.36, 0, { seg: 16, seg2: 10 });
    head(k, 0, 0.56, 0.02, 0.19, { hat: false });
    paw(k, -0.21, 0.4, 0.17, 1.15);
    paw(k, 0.23, 0.52, 0.12, 1.15);
    k.ring(0.13, 0.036, pink ? 0x8fbf72 : RED, 0, 0.41, 0.02, { r: [Math.PI / 2, 0, 0], seg: 22 });
  }, vmat());
  put(bear, `${n}_leaf`, (k) => {
    if (pink) return blossom(k, 0.1, 0.76, 0.09, 0.085, PETAL[1], [-0.5, 0.2, 0.3]), blossom(k, -0.06, 0.765, 0.07, 0.06, PETAL[4], [-0.5, -0.2, 0]);
    leaf(k, 0.03, 0.765, 0.08, 0.1, 2, [-0.5, 0.2, 0.3]);
    leaf(k, 0.25, 0.66, 0.15, 0.1, 1, [0, 0, -0.25]);
  }, vmat({ side: THREE.DoubleSide }));
  const fm = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ color: (pink ? PETAL : LEAF)[i], side: THREE.DoubleSide, roughness: 0.8 }));
  const fly = burst(g, once(`${n}_fly`, (k) => leaf(k, 0, 0, 0, 0.07, 0, undefined, pink)), fm, 12);
  // 平常躲著：只露出耳朵和頭頂的葉子；蹦出來 4 秒再躲回去
  const HIDE = -0.33;
  let y = HIDE;
  bear.position.y = y;
  const step = player(g, 5);
  let stay = false;
  g.userData.show = () => ((stay = true), (bear.position.y = y = 0)); // 看 3D 模型、拍商品圖時一直露出來
  g.userData.tick = (dt, time) => {
    const t = step(dt);
    const out = stay || (t >= 0 && t < 0.85);
    y += ((out ? 0.03 : HIDE) - y) * Math.min(1, dt * (out ? 14 : 5));
    bear.position.y = y;
    bear.rotation.z = out ? Math.sin(time * 7) * 0.06 : Math.sin(time * 0.9) * 0.02;
    if (t >= 0) fly(Math.min(1, t / 0.3), 0.35, 0.55, 0.6);
  };
}

function rocker(g) {
  put(g, 'rk', (k) => {
    const C = 0xe8a55a;
    const arc = new THREE.TorusGeometry(0.62, 0.028, 7, 22, 1.15);
    arc.rotateZ(-Math.PI / 2 - 0.575);
    for (const s of [-1, 1]) {
      k.add(arc.clone(), WOOD, s * 0.24, 0.64, 0, { r: [0, Math.PI / 2, 0] });
      for (const z of [-1, 1]) k.ball(0.03, WOOD, s * 0.24, 0.64 - 0.62 * Math.cos(0.575), z * 0.62 * Math.sin(0.575), { seg: 8, seg2: 6 }); // 兩端補圓
      for (const z of [-0.18, 0.18]) k.cyl(0.022, 0.022, 0.27, WOOD, s * 0.24, 0.17, z, { seg: 9 });
      k.box(0.05, 0.035, 0.42, WOOD, s * 0.29, 0.52, 0);
      k.cyl(0.02, 0.02, 0.2, WOOD, s * 0.29, 0.42, 0.17, { seg: 9 });
    }
    arc.dispose();
    k.box(0.52, 0.06, 0.46, WOOD, 0, 0.31, 0);
    k.ball(0.25, C, 0, 0.37, 0.02, { s: [1, 0.3, 0.92], seg: 20, seg2: 12 });
    // 椅背：實心木板＋靠墊，上面接橢圓熊頭
    k.box(0.46, 0.44, 0.05, WOOD, 0, 0.5, -0.21, { r: [-0.17, 0, 0] });
    k.ball(0.2, C, 0, 0.52, -0.165, { s: [1, 0.95, 0.25], r: [-0.17, 0, 0], seg: 18, seg2: 12 });
    const at = { p: [0, 0.79, -0.215], r: [-0.17, 0, 0] };
    k.ball(0.27, BEAR, 0, 0.02, 0, { s: [1.14, 0.98, 0.32], seg: 24, seg2: 14, at });
    for (const s of [-1, 1]) {
      k.ball(0.085, BEAR, s * 0.215, 0.235, 0, { s: [1, 1, 0.5], at });
      k.ball(0.05, PINK, s * 0.215, 0.235, 0.032, { s: [1, 1, 0.4], at });
      k.ball(0.024, DARK, s * 0.095, 0.06, 0.075, { s: [1, 1, 0.5], seg: 9, seg2: 6, at });
      k.ball(0.035, 0xf3a6a0, s * 0.165, -0.01, 0.066, { s: [1, 0.7, 0.4], seg: 9, seg2: 6, at });
    }
    k.ball(0.08, CREAM, 0, -0.02, 0.075, { s: [1.15, 0.8, 0.5], at });
    k.ball(0.022, DARK, 0, 0.01, 0.115, { seg: 9, seg2: 6, at });
  }, vmat());
}

const BUILD = { mer_tanghulu: tanghulu, mer_treasure: treasure, mer_tangyuan: tangyuan, mer_yam: yam, mer_petalpile: (g) => leafpile(g, true), mer_leafpile: leafpile, mer_rocker: rocker };
export function buildMerFeb(id, g) {
  if (!MER_FEB_IDS.has(id)) return false;
  const o = new THREE.Group(); // 尺寸縮在一格裡（一格 0.8）；g 自己會被拿去轉方向、搖
  g.add(o);
  if (id === 'mer_treasure' || id === 'mer_tangyuan') o.scale.setScalar(0.92);
  BUILD[id](o);
  for (const k of ['tick', 'play', 'show']) if (o.userData[k]) (g.userData[k] = o.userData[k]), delete o.userData[k];
  return true;
}
