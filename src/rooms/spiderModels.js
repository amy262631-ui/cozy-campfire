import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 🕷️ 蜘蛛 3 種＋蜘蛛網（作者 12/30 看過模擬圖：小跳蛛選絨毛玩偶；2/22 開）
 *   身體交給 lampBugModels.js 一起做（SPIDER_DEFS，用同一套 parts），這裡只放形狀；這個檔不要 import lampBugModels（會繞圈）
 *   面朝外（+z）、頭上 +y，背後貼著網（z = 0）
 *   buildWeb(o)：一張網合成一塊；形狀共用，用完只要丟材質
 */
const K = 0.3; // 模擬圖 → 遊戲裡的大小
const Z0 = 0.66 * K;
const P = (x, y, z) => [x * K, y * K, z * K + Z0];
const FINE = new THREE.SphereGeometry(1, 20, 14);
const COL = { jump: [0xa8764c, 0xe2bd90, 0x7a5236], dew: [0xa9d8c8, 0xe6f7ee, 0x6fb0a0], star: [0x3a4c9c, 0x6a80d4, 0x2a3870] };
const HEAD = [0, 0.06, 0.1];
const BACK = [0, 0.2, -0.28];

function body(p, k) {
  const [c, lite, leg] = COL[k];
  const ell = (color, [x, y, z], [rx, ry, rz]) => p.geo(FINE.clone().scale(rx * K, ry * K, rz * K), color, ...P(x, y, z));
  const h = (x, y, z) => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
  const fur = k === 'jump' ? 0.03 : 0; // 有絨毛的裡面小一點
  ell(c, BACK, [0.4 - fur, 0.38 - fur, 0.38 - fur]);
  ell(c, HEAD, [0.34, 0.3, 0.3]);
  ell(lite, h(0, -0.1, 0.16), [0.22, 0.15, 0.16]);
  for (const s of [-1, 1]) {
    ell(0x15100c, h(s * 0.13, 0.05, 0.24), [0.1, 0.112, 0.08]);
    ell(0xffffff, h(s * 0.13 + 0.032, 0.095, 0.312), [0.03, 0.032, 0.014]);
    ell(0xffffff, h(s * 0.13 - 0.03, 0.02, 0.316), [0.014, 0.014, 0.008]);
    ell(0x15100c, h(s * 0.255, 0.12, 0.13), [0.045, 0.05, 0.04]);
    ell(0xff9a9a, h(s * 0.21, -0.06, 0.235), [0.055, 0.032, 0.02]);
    // 4 隻短短胖胖的腳（一邊）
    for (const a of [0.95, 0.35, -0.25, -0.85]) {
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const pts = [[s * 0.2, 0, 0.02 + dz * 0.1], [s * (0.24 + dx * 0.2), 0.16, 0.02 + dz * 0.32], [s * (0.3 + dx * 0.33), 0.02, 0.02 + dz * 0.5], [s * (0.31 + dx * 0.4), -0.2, 0.02 + dz * 0.58]];
      p.tube(pts.map((q) => P(...q)), 0.052 * K, leg, 8);
      p.ball(0.066 * K, lite, ...P(...pts[3]));
      p.ball(0.057 * K, lite, ...P(...pts[1]));
    }
  }
  p.tube([h(-0.04, -0.075, 0.318), h(0, -0.1, 0.326), h(0.04, -0.075, 0.318)].map((q) => P(...q)), 0.009 * K, 0x15100c, 4);
  if (k === 'dew') for (const [x, y, z, r] of [[-0.18, 0.5, -0.16, 0.06], [0.14, 0.54, -0.22, 0.075], [0.02, 0.58, -0.38, 0.05], [0.28, 0.42, -0.24, 0.045]]) ell(0xe8fbff, [x, y, z], [r, r, r]);
  if (k === 'star') {
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 0.42 : 1;
      st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false });
    const o = new THREE.Object3D();
    for (const [a, b, r] of [[0, 0.95, 0.12], [0.8, 0.75, 0.06], [-0.85, 0.7, 0.07], [0.4, 1.3, 0.05], [-0.5, 1.25, 0.055]]) {
      const n = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).normalize();
      o.position.set(...P(BACK[0] + n.x * 0.39, BACK[1] + n.y * 0.37, BACK[2] + n.z * 0.37));
      o.up.set(0, 0, -1);
      o.lookAt(o.position.clone().add(n));
      o.scale.set(r * K, r * K, 0.12 * K);
      o.updateMatrix();
      p.geo(geo.clone().applyMatrix4(o.matrix), 0xffe38a);
    }
  }
  return p.done();
}

/** 🧸 絨毛：8 層一層比一層疏的殼，合成一塊（顏色的第 4 格＝這一層多疏） */
const SHELLS = 8;
function fur() {
  const list = [];
  const inC = new THREE.Color(0x8a5a38);
  const outC = new THREE.Color(0xdcb282);
  const c = new THREE.Color();
  const ball = new THREE.SphereGeometry(1, 18, 12);
  for (const [at, r] of [[BACK, [0.375, 0.355, 0.355]], [[HEAD[0], HEAD[1] + 0.035, HEAD[2] - 0.06], [0.3, 0.262, 0.245]]])
    for (let i = 1; i <= SHELLS; i++) {
      const u = i / SHELLS;
      const g = ball.clone().scale(...r.map((v) => (v + u * 0.075) * K)).translate(...P(...at));
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 4);
      c.copy(inC).lerp(outC, u);
      for (let j = 0; j < n; j++) a.set([c.r, c.g, c.b, 0.5 / (0.12 + u * 0.7)], j * 4);
      g.setAttribute('color', new THREE.BufferAttribute(a, 4));
      list.push(g);
    }
  return mergeGeometries(list, false);
}
let noise = null;
export function furNoise() {
  if (noise) return noise;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const d = x.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const v = Math.random() * 255;
    d.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(d, 0, 0);
  noise = new THREE.CanvasTexture(cv);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.repeat.set(2.4, 1.5);
  return noise;
}

const eye = P(0.13, HEAD[1] + 0.05, HEAD[2] + 0.32);
export const SPIDER_DEFS = {
  spi_jump: { eye, ramp: 'ice', fur, make: (p) => body(p, 'jump') },
  spi_dew: { eye, ramp: 'pink', make: (p) => body(p, 'dew') },
  spi_star: { eye, ramp: 'gold', make: (p) => body(p, 'star') },
};

// ---------- 🕸️ 網 ----------
const TAU = Math.PI * 2;
/** 5 種圖案：0～1 走一圈 → [x, y]（−1～1） */
const poly = (v) => (u) => {
  const q = (u % 1) * v.length;
  const i = Math.floor(q);
  const [a, b] = [v[i % v.length], v[(i + 1) % v.length]];
  return [a[0] + (b[0] - a[0]) * (q - i), a[1] + (b[1] - a[1]) * (q - i)];
};
export const WEB_PATS = {
  heart: { color: 0xff8fb4, f: (u) => ((t) => [Math.sin(t) ** 3 * 0.94, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17])(u * TAU) },
  star: { color: 0xffd257, f: poly(Array.from({ length: 10 }, (_, k) => [Math.sin((k / 10) * TAU) * (k % 2 ? 0.45 : 1), Math.cos((k / 10) * TAU) * (k % 2 ? 0.45 : 1)])) },
  moon: { color: 0xffe59a, f: poly([...Array.from({ length: 25 }, (_, k) => ((a) => [Math.sin(a) * 0.95, Math.cos(a) * 0.95])(-0.6 - (k / 24) * 4.4)), ...Array.from({ length: 19 }, (_, k) => ((a) => [0.36 + Math.sin(a) * 0.7, 0.13 + Math.cos(a) * 0.7])(-4.5 + ((k + 1) / 20) * 3.6))]) },
  flower: { color: 0xc99bff, f: (u) => ((r) => [Math.sin(u * TAU) * r, Math.cos(u * TAU) * r])(0.62 + 0.34 * Math.cos(u * TAU * 5)) },
  fish: { color: 0x7ec8ff, f: poly([...Array.from({ length: 15 }, (_, k) => ((a) => [-0.16 + Math.cos(a) * 0.7, Math.sin(a) * 0.46])(0.42 + (k / 14) * (TAU - 0.84))), [0.98, -0.52], [0.8, 0], [0.98, 0.52]]) },
};
export const WEB_PAT_IDS = Object.keys(WEB_PATS);
const webs = new Map();
/** 線＝細長的三角柱；全部合成一塊 */
function webGeo(r, rings, spokes, th, pat, dew) {
  const list = [];
  const c = new THREE.Color();
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const Y = V(0, 1);
  const paint = (g, color) => {
    c.set(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    list.push(g.toNonIndexed());
  };
  const line = (a, b, w, color = 0xffffff) => {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 1e-5) return;
    const g = new THREE.CylinderGeometry(w, w, len, 3, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    paint(g, color);
  };
  const at = (i, q) => V(Math.sin((i / spokes) * TAU + 0.1) * q, Math.cos((i / spokes) * TAU + 0.1) * q);
  for (let i = 0; i < spokes; i++) line(V(0, 0), at(i, r), th);
  for (let k = 1; k <= rings; k++)
    for (let i = 0; i < spokes; i++) {
      const q = (k / (rings + 0.35)) * r;
      const a = at(i, q);
      const b = at(i + 1, q);
      const m = a.clone().add(b).multiplyScalar(0.485);
      line(a, m, th * 0.75);
      line(m, b, th * 0.75);
      if (dew && (i * 7 + k * 3) % 3 === 0) paint(new THREE.IcosahedronGeometry(dew, 1).translate(m.x, m.y, m.z), 0xbfeaff);
    }
  if (pat) {
    const { f, color } = WEB_PATS[pat];
    const n = 80;
    for (const s of [0.74, 0.64]) for (let i = 0; i < n; i++) line(V(...f(i / n).map((v) => v * r * s), th * 1.6), V(...f((i + 1) / n).map((v) => v * r * s), th * 1.6), th * 1.8, color);
  }
  return mergeGeometries(list, false);
}
/** r 半徑、rings 幾圈、spokes 幾條、th 線多粗、pat 圖案、dew 水珠大小 → { mesh, mat } */
export function buildWeb({ r = 0.2, rings = 6, spokes = 14, th = 0.0018, pat = null, dew = 0, opacity = 0.9 } = {}) {
  const k = [r, rings, spokes, th, pat, dew].join();
  if (!webs.has(k)) webs.set(k, webGeo(r, rings, spokes, th, pat, dew));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(webs.get(k), mat);
  mesh.userData.shared = true;
  mesh.castShadow = false;
  return { mesh, mat };
}
/** 森林裡的：網掛在樹幹前面一枝 V 字小樹枝上 */
let twig = null;
export function buildWildWeb(id) {
  const g = new THREE.Group();
  twig ??= mergeGeometries(
    [-1, 1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.36, -0.06], [s * 0.12, -0.24, 0], [s * 0.3, 0, 0.005], [s * 0.33, 0.27, 0]].map((v) => new THREE.Vector3(...v))), 10, 0.014, 5)),
  );
  const bark = new THREE.MeshLambertMaterial({ color: 0x6a4a34 });
  const t = new THREE.Mesh(twig, bark);
  t.userData.shared = true;
  const w = buildWeb({ r: 0.31, rings: id === 'spi_jump' ? 5 : 6, spokes: 13, th: 0.0026, pat: id === 'spi_star' ? 'star' : null, dew: id === 'spi_dew' ? 0.0075 : 0, opacity: 0.15 });
  w.mesh.position.z = 0.012;
  g.add(t, w.mesh);
  return { obj: g, mat: w.mat, mats: [bark, w.mat] };
}
