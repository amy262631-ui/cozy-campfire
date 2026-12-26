import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { slimGeo } from '../scene/slimGeo.js';
import { SQ_THINGS } from '../game/squirrel.js';

/**
 * 🐿️ 松鼠、紅包袱、偷走的 8 樣東西、小樹樁屋（作者 12/26 看過模擬圖「可」）
 *   先用很多小零件排好，再合成一塊（顏色畫在形狀裡）：一隻松鼠＝身體一塊＋尾巴一塊，每個姿勢只做一次、大家共用
 *   ⚠️ 形狀、材質都是共用的，用的人只要從場景拿掉，不要 dispose
 */
const [FUR, FUR2, CREAM, DARK, LEAF, RED] = [0xb5713c, 0x8a4f28, 0xf8e6c8, 0x2c1d18, 0x6aa35a, 0xd9534f];
const V = (p) => new THREE.Vector3(...p);
const col = new THREE.Color();

const put = (g, geo, color, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo);
  m.userData.c = color;
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const ball = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const [a, b] = r < 0.03 ? [8, 6] : r < 0.135 ? [12, 9] : [20, 14];
  const m = put(g, new THREE.SphereGeometry(r, a, b), c, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const tube = (g, p, r, c, n = 8) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(V)), n, r, r > 0.015 ? 8 : 5), c);
const ring = (g, R, r, c, y, z = 0, n = 20) => {
  const m = put(g, new THREE.TorusGeometry(R, r, 7, n), c, 0, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
};
const cyl = (g, a, b, h, c, x, y, z, n = 16) => put(g, new THREE.CylinderGeometry(a, b, h, n), c, x, y, z);

/** 很多零件 → 一塊 */
function bake(g) {
  g.updateMatrixWorld(true);
  const out = [];
  g.traverse((m) => {
    if (!m.isMesh) return;
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    m.geometry.dispose();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k);
    q.applyMatrix4(m.matrixWorld);
    if (!q.attributes.color) {
      col.set(m.userData.c);
      const a = new Float32Array(q.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) (a[i] = col.r), (a[i + 1] = col.g), (a[i + 2] = col.b);
      q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    out.push(q);
  });
  return slimGeo(mergeGeometries(out, false));
}

/** 粗細會變的蓬尾巴（rs＝每一點的粗細）：底部深、尾尖淺，背面中間一條淺色 */
function sweep(g, p, rs, flat) {
  const [N, K] = [30, 16];
  const C = new THREE.CatmullRomCurve3(p.map(V));
  const [a, b, c] = [FUR2, FUR, 0xf0c48c].map((x) => new THREE.Color(x));
  const [pos, cs, idx] = [[], [], []];
  const X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const P = C.getPointAt(u);
    const Y = new THREE.Vector3().crossVectors(C.getTangentAt(u), X).normalize();
    const k = u * (rs.length - 1);
    const j = Math.min(rs.length - 2, Math.floor(k));
    const f = k - j;
    let r = rs[j] + (rs[j + 1] - rs[j]) * f * f * (3 - 2 * f);
    if (u > 0.9) r *= Math.sqrt(Math.max(0, 1 - ((u - 0.9) / 0.1) ** 2));
    for (let q = 0; q <= K; q++) {
      const t = (q / K) * Math.PI * 2;
      pos.push(P.x + Math.cos(t) * r * flat, P.y + Y.y * Math.sin(t) * r, P.z + Y.z * Math.sin(t) * r);
      const w = a.clone().lerp(b, Math.min(1, u * 1.6)).lerp(c, Math.max(0, (u - 0.62) / 0.38) * 0.75).lerp(c, Math.max(0, -Math.sin(t)) ** 6 * 0.35);
      cs.push(w.r, w.g, w.b);
      if (i < N && q < K) {
        const A = i * (K + 1) + q;
        idx.push(A, A + 1, A + K + 1, A + 1, A + K + 2, A + K + 1);
      }
    }
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  G.setIndex(idx);
  G.computeVertexNormals();
  put(g, G, null);
}

const nutParts = (g, x, y, z, s = 1) => {
  const a = new THREE.Group();
  ball(a, 0.05, 0xc98a4a, 0, 0, 0, 1, 1.18, 1);
  ball(a, 0.054, 0x7a4f2c, 0, 0.032, 0, 1, 0.55, 1);
  tube(a, [[0, 0.05, 0], [0.004, 0.07, 0], [0.008, 0.085, 0]], 0.008, 0x5a3a20, 3);
  a.position.set(x, y, z);
  a.scale.setScalar(s);
  g.add(a);
};
const bundleParts = (g, x, y, z, s = 1) => {
  const b = new THREE.Group();
  ball(b, 0.17, RED, 0, 0, 0, 1.05, 0.95, 1);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const h = -0.1 + (i % 5) * 0.05;
    const r = 0.172 * Math.sqrt(1 - (h / 0.17) ** 2);
    ball(b, 0.02, 0xfff3e2, Math.cos(a) * r * 1.03, h, Math.sin(a) * r);
  }
  for (const q of [-1, 1]) ball(b, 0.055, RED, q * 0.055, 0.18, 0, 0.55, 1.25, 0.5).rotation.z = -q * 0.6;
  ball(b, 0.042, RED, 0, 0.15, 0);
  b.position.set(x, y, z);
  b.scale.setScalar(s);
  g.add(b);
};

/** 身體：sneak 扛包袱跑、eat 啃堅果、sorry 低頭道歉、idle 站著 */
function bodyGeo(pose, scarf) {
  const g = new THREE.Group();
  const B = new THREE.Group();
  g.add(B);
  const run = pose === 'sneak';
  ball(B, 0.17, FUR, 0, 0.2, 0, 0.98, 1.12, 0.92);
  ball(B, 0.13, CREAM, 0, 0.19, 0.066, 0.86, 1.08, 0.8);
  for (const q of [-1, 1]) {
    ball(B, 0.088, FUR, q * 0.105, 0.105, 0.02, 0.85, 1, 1.1);
    ball(B, 0.05, FUR2, q * 0.095, 0.035, run ? (q > 0 ? 0.13 : -0.03) : 0.1, 0.85, 0.55, 1.5).rotation.y = q * 0.15;
  }
  const H = new THREE.Group();
  H.position.set(0, 0.445, 0.035);
  B.add(H);
  ball(H, 0.172, FUR, 0, 0, 0, 1.08, 0.96, 0.98);
  ball(H, 0.06, CREAM, 0, -0.062, 0.128, 1, 0.8, 0.75);
  const shut = pose === 'eat' || pose === 'sorry';
  for (const q of [-1, 1]) {
    ball(H, 0.078, CREAM, q * 0.066, -0.05, 0.112, 1, 0.84, 0.72);
    ball(H, 0.062, FUR, q * 0.108, 0.15, -0.02, 0.72, 1.2, 0.5).rotation.z = -q * 0.28;
    ball(H, 0.04, 0xf2b8a0, q * 0.109, 0.145, 0.006, 0.62, 1.15, 0.35).rotation.z = -q * 0.28;
    // 耳朵尖尖的毛
    for (const [a, l] of [[0, 0.1], [0.3, 0.075], [-0.3, 0.07]]) put(H, new THREE.ConeGeometry(0.021, l, 7), FUR2, q * (0.13 + a * 0.045), 0.212 + l * 0.42, -0.024).rotation.z = -q * (0.18 + a);
    if (shut) {
      const d = pose === 'sorry' ? -0.012 : 0.016;
      tube(H, [[q * 0.046, 0.01 - d / 3, 0.163], [q * 0.072, 0.008 + d, 0.157], [q * 0.098, 0.01 - d / 3, 0.143]], 0.0075, DARK, 6);
    } else {
      ball(H, 0.032, DARK, q * 0.074, 0.012, 0.146, 0.9, 1.12, 0.6);
      ball(H, 0.011, 0xffffff, q * 0.074 + 0.009, 0.026, 0.166);
    }
    ball(H, 0.027, 0xf49a86, q * 0.116, -0.042, 0.122, 1, 0.62, 0.5);
    for (const a of [-0.02, 0.012]) tube(H, [[q * 0.075, -0.045 + a, 0.165], [q * 0.14, -0.045 + a * 2.2, 0.15], [q * 0.19, -0.055 + a * 3, 0.12]], 0.0032, 0xfff6e6, 3);
  }
  ball(H, 0.018, 0x4a2c22, 0, -0.024, 0.178, 1.15, 0.8, 0.8);
  tube(H, [[-0.028, -0.055, 0.172], [-0.014, -0.065, 0.177], [0, -0.054, 0.18], [0.014, -0.065, 0.177], [0.028, -0.055, 0.172]], 0.0045, 0x6a4030, 8);
  put(H, new THREE.BoxGeometry(0.024, 0.026, 0.012), 0xffffff, 0, -0.077, 0.172);
  // 領巾
  ring(B, 0.115, 0.024, scarf, 0.325, 0.02, 24).rotation.x = Math.PI / 2 + 0.12;
  ball(B, 0.026, scarf, 0, 0.312, 0.14);
  for (const q of [-1, 1]) ball(B, 0.03, scarf, q * 0.022, 0.268, 0.145, 0.55, 1.35, 0.32).rotation.z = q * 0.3;
  const arm = (q, p) => {
    tube(B, p.map(([x, y, z]) => [q * x, y, z]), 0.034, FUR, 7);
    const e = p.at(-1);
    ball(B, 0.036, FUR2, q * e[0], e[1], e[2]);
  };
  const both = (p) => [-1, 1].forEach((q) => arm(q, p));
  if (pose === 'eat') {
    both([[0.13, 0.28, 0.03], [0.13, 0.24, 0.13], [0.05, 0.275, 0.19]]);
    nutParts(B, 0, 0.3, 0.215, 1.25);
  } else if (pose === 'sorry') {
    both([[0.13, 0.28, 0.03], [0.15, 0.2, 0.13], [0.1, 0.19, 0.22]]);
    H.rotation.x = 0.3;
    H.position.z += 0.02;
  } else if (run) {
    arm(1, [[0.13, 0.28, 0.03], [0.17, 0.31, 0.06], [0.115, 0.37, 0.02]]);
    arm(-1, [[0.13, 0.28, 0.03], [0.19, 0.25, 0.1], [0.21, 0.29, 0.18]]);
    tube(B, [[0.115, 0.37, 0.14], [0.115, 0.4, -0.1], [0.115, 0.46, -0.34]], 0.011, 0x8a5f38, 5);
    bundleParts(B, 0.115, 0.36, -0.36, 0.95);
    B.rotation.x = 0.16;
    B.position.y = 0.03;
    H.rotation.x = -0.12;
  } else both([[0.13, 0.28, 0.03], [0.16, 0.2, 0.08], [0.14, 0.15, 0.12]]);
  return bake(g);
}
const tailGeo = (run) => {
  const g = new THREE.Group();
  if (run) sweep(g, [[-0.03, 0.16, -0.12], [-0.09, 0.2, -0.3], [-0.14, 0.38, -0.42], [-0.16, 0.59, -0.4], [-0.15, 0.74, -0.5], [-0.14, 0.76, -0.68], [-0.13, 0.64, -0.76]], [0.05, 0.1, 0.145, 0.16, 0.155, 0.125, 0.06], 0.88);
  else sweep(g, [[0, 0.1, -0.12], [0, 0.1, -0.28], [0, 0.27, -0.4], [0, 0.5, -0.36], [0, 0.69, -0.36], [0, 0.8, -0.5], [0, 0.74, -0.66], [0, 0.6, -0.66]], [0.05, 0.1, 0.15, 0.165, 0.165, 0.155, 0.125, 0.06], 0.88);
  return bake(g);
};

const THINGS = {
  lantern(g) {
    ball(g, 0.1, 0xffd060, 0, 0.12, 0, 1, 1.15, 1);
    for (const y of [0.02, 0.23]) cyl(g, 0.07, 0.07, 0.035, 0x5a4030, 0, y, 0);
    tube(g, [[-0.06, 0.24, 0], [0, 0.33, 0], [0.06, 0.24, 0]], 0.008, 0x5a4030);
  },
  kettle(g) {
    ball(g, 0.12, 0x6fa8b8, 0, 0.11, 0, 1.1, 0.9, 1);
    ball(g, 0.05, 0x6fa8b8, 0, 0.215, 0, 1, 0.4, 1);
    ball(g, 0.018, 0x3a2c24, 0, 0.245, 0);
    tube(g, [[0.1, 0.1, 0], [0.17, 0.14, 0], [0.2, 0.2, 0]], 0.022, 0x6fa8b8);
    tube(g, [[-0.09, 0.2, 0], [0, 0.34, 0], [0.09, 0.2, 0]], 0.011, 0x3a2c24);
  },
  boot(g) {
    ball(g, 0.075, 0xe8b53c, 0, 0.05, 0.07, 0.9, 0.65, 1.35);
    cyl(g, 0.07, 0.066, 0.2, 0xe8b53c, 0, 0.14, 0);
    ring(g, 0.07, 0.014, 0xfff3e0, 0.24);
  },
  pan(g) {
    cyl(g, 0.14, 0.12, 0.045, 0x3c3c44, 0, 0.03, 0, 22);
    put(g, new THREE.BoxGeometry(0.2, 0.025, 0.04), 0x9a6a40, 0.23, 0.04, 0);
    ball(g, 0.08, 0xffffff, 0, 0.055, 0, 1, 0.14, 1);
    ball(g, 0.035, 0xffb52e, 0, 0.066, 0, 1, 0.45, 1);
  },
  cup(g) {
    cyl(g, 0.065, 0.058, 0.12, 0xf2ece0, 0, 0.06, 0, 18);
    put(g, new THREE.TorusGeometry(0.035, 0.01, 6, 14), 0xf2ece0, 0.075, 0.06, 0);
    cyl(g, 0.066, 0.066, 0.014, 0x4a7ab0, 0, 0.115, 0, 18);
  },
  hat(g) {
    ball(g, 0.12, 0xe0c28a, 0, 0.06, 0, 1, 0.8, 1);
    cyl(g, 0.21, 0.21, 0.018, 0xe0c28a, 0, 0.02, 0, 26);
    ring(g, 0.118, 0.014, RED, 0.045);
  },
  sign(g) {
    for (const q of [-0.1, 0.1]) cyl(g, 0.012, 0.014, 0.26, 0x7a5638, q, 0.13, 0, 8);
    put(g, new THREE.BoxGeometry(0.32, 0.18, 0.03), 0xb98a58, 0, 0.24, 0);
    ball(g, 0.035, 0xe06a4a, 0, 0.25, 0.02, 1, 1.2, 0.3);
  },
  teddy(g) {
    ball(g, 0.08, 0xc8945c, 0, 0.08, 0, 1, 1.05, 0.9);
    ball(g, 0.075, 0xc8945c, 0, 0.2, 0.01);
    for (const q of [-1, 1]) {
      ball(g, 0.027, 0xc8945c, q * 0.055, 0.265, 0);
      ball(g, 0.028, 0xc8945c, q * 0.08, 0.1, 0.04);
      ball(g, 0.032, 0xc8945c, q * 0.045, 0.02, 0.06);
      ball(g, 0.009, DARK, q * 0.028, 0.21, 0.078);
    }
    ball(g, 0.03, 0xf0d8b0, 0, 0.185, 0.066, 1, 0.8, 0.6);
    ball(g, 0.01, DARK, 0, 0.193, 0.088);
  },
};
/** 小樹樁屋：圓圓的門、小窗、葉子屋頂、門口一小堆橡實 */
function houseParts(g) {
  cyl(g, 0.4, 0.47, 0.72, 0x8a5f3c, 0, 0.36, 0, 18);
  for (let i = 0; i < 9; i++) cyl(g, 0.012, 0.02, 0.6, 0x6e4829, Math.sin(i * 0.698 + 0.35) * 0.435, 0.34, Math.cos(i * 0.698 + 0.35) * 0.435, 5);
  for (let i = 0; i < 6; i++) ball(g, 0.13, 0x7a5233, Math.sin(i * 1.047 + 0.52) * 0.44, 0.03, Math.cos(i * 1.047 + 0.52) * 0.44, 1, 0.6, 1);
  ball(g, 0.5, LEAF, 0, 0.76, 0, 1.08, 0.62, 1.08);
  for (let i = 0; i < 11; i++) ball(g, 0.12, i % 2 ? 0x7ab566 : 0x5c944e, Math.sin(i * 0.571) * 0.48, 0.72, Math.cos(i * 0.571) * 0.48, 1, 0.75, 1);
  for (const [a, y, r] of [[0.5, 0.98, 0.3], [2.3, 0.94, 0.36], [4.2, 0.97, 0.32]]) ball(g, 0.05, 0xff9fb8, Math.sin(a) * r, y, Math.cos(a) * r, 1, 0.5, 1);
  put(g, new THREE.CylinderGeometry(0.155, 0.155, 0.04, 22), 0x3a2416, 0, 0.24, 0.455).rotation.x = Math.PI / 2;
  put(g, new THREE.TorusGeometry(0.16, 0.024, 7, 24), 0xc99a68, 0, 0.24, 0.47);
  ball(g, 0.05, 0xffd77a, 0, 0.53, 0.41, 1, 1, 0.4);
  for (const [x, z] of [[0.3, 0.55], [0.38, 0.49], [0.35, 0.58]]) nutParts(g, x, 0.055, z, 0.9);
  nutParts(g, 0.345, 0.12, 0.54, 0.9);
}

const cache = {};
const geo = (k, make) => (cache[k] ??= make());
const make = (f) => () => {
  const g = new THREE.Group();
  f(g);
  return bake(g);
};
const mat = () => (cache.mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, emissive: 0x3a2412, emissiveIntensity: 0.35 }));
const solid = (g) => Object.assign(new THREE.Mesh(g, mat()), { castShadow: true });

/** 一隻松鼠：{ g, tail, setPose } */
export function buildSquirrel(pose = 'idle', scarf = LEAF) {
  const g = new THREE.Group();
  const body = solid(geo(`b_${pose}_${scarf}`, () => bodyGeo(pose, scarf)));
  const tail = solid(geo(`t_${pose === 'sneak'}`, () => tailGeo(pose === 'sneak')));
  g.add(body, tail);
  let now = pose;
  return {
    g,
    body,
    tail,
    setPose(p) {
      if (p === now) return;
      now = p;
      body.geometry = geo(`b_${p}_${scarf}`, () => bodyGeo(p, scarf));
      tail.geometry = geo(`t_${p === 'sneak'}`, () => tailGeo(p === 'sneak'));
    },
  };
}
export const buildSqThing = (id) => solid(geo(`x_${id}`, make(THINGS[id])));
export const buildNut = () => solid(geo('nut', make((g) => nutParts(g, 0, 0, 0))));
export const buildBundle = () => solid(geo('bundle', make((g) => bundleParts(g, 0, 0.165, 0))));
export const buildSqHouse = () => solid(geo('house', make(houseParts)));
/** 松鼠一家腳邊排好的 8 樣東西（合成一塊） */
export const buildSqLoot = () =>
  solid(geo('loot', make((g) => SQ_THINGS.forEach(({ id }, i) => {
    const q = new THREE.Group();
    THINGS[id](q);
    const a = (i - 3.5) * 0.3;
    q.position.set(Math.sin(a) * 1.62, 0, Math.cos(a) * 1.62);
    q.rotation.y = a;
    g.add(q);
  }))));
