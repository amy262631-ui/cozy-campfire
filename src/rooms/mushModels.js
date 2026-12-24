import * as THREE from 'three';
import { parts } from './lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🍄 16 種蘑菇各自的樣子（作者 12/24「香菇圖鑑是否也要建立」「蘑菇可以」）
 *   每一種一叢（2～3 朵，稀有的 1 朵大的），整叢合成一塊、大家共用；會發光的那幾顆另外一塊
 *   buildMush(id) → { obj, fx }（fx：glow 晚上發光、puff 採的時候噗煙、bubble 飄泡泡）
 */
const TAU = Math.PI * 2;
/** 傘面：剖面轉一圈 [[半徑, 高], …] */
const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const dome = (r, h) => [[0.001, 0], ...[0.35, 0.68, 0.9, 1].map((k) => [r * k, h * 0.02]), ...[0.18, 0.4, 0.62, 0.8, 0.93, 1].map((k) => [Math.max(0.001, r * Math.cos((k * Math.PI) / 2)), h * Math.sin((k * Math.PI) / 2)])];

const DEFS = {};
/** 一叢：把一朵畫在好幾個位置 [x, z, 大小, 轉] */
const spots3 = [[0, 0, 1.25, 0], [0.19, 0.07, 0.8, 0.5], [-0.17, 0.1, 0.68, -0.4]];
const spots2 = [[-0.05, 0, 1.2, 0], [0.18, 0.08, 0.78, 0.5]];
const def = (id, list, draw, fx) => (DEFS[id] = { list, draw, fx });

/** 在 p 上畫一朵（會先縮放、轉、移動） */
function one(p, [ox, oz, s, ry], draw) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(ox, 0, oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
  const m = {
    raw: (geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, rY = 0) => {
      const g = geo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, rY, rz)), new THREE.Vector3(sx, sy, sz))).applyMatrix4(M);
      p.geo(g, color);
    },
    ball: (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => m.raw(BALL, c, x, y, z, r * sx, r * sy, r * sz),
    stem: (r, h, c = 0xfff3e2) => m.raw(new THREE.CylinderGeometry(r * 0.8, r, h, 12), c, 0, h / 2, 0),
    cap: (r, h, y, c, under = 0xf6e4cc) => (m.raw(lathe(dome(r, h)), c, 0, y, 0), m.raw(new THREE.CircleGeometry(r * 0.96, 16), under, 0, y - 0.001, 0, 1, 1, 1, Math.PI / 2)),
    /** 傘上的點點：順著圓頂貼 */
    dots: (r, h, y, c, list) => {
      for (const [a, e, q] of list) m.ball(q, c, Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * h, Math.cos(a) * Math.cos(e) * r, 1, 0.6, 1);
    },
    /** 小臉 */
    face: (y, z, k = 1) => {
      for (const s of [-1, 1]) {
        m.ball(0.0092 * k, 0x2a1a14, s * 0.024 * k, y, z);
        m.ball(0.0034 * k, 0xffffff, s * 0.024 * k - 0.003 * k, y + 0.004 * k, z + 0.007 * k);
        m.ball(0.0105 * k, 0xff9aa8, s * 0.041 * k, y - 0.017 * k, z - 0.009 * k, 1, 0.65, 0.6);
      }
      m.raw(new THREE.TorusGeometry(0.0075 * k, 0.0022 * k, 5, 8, Math.PI), 0x2a1a14, 0, y - 0.008 * k, z + 0.002 * k, 1, 1, 1, 0, Math.PI);
    },
    tube: (pts, r, c, n = 8) => m.raw(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, r, 7), c),
  };
  draw(m);
}
const BALL = new THREE.SphereGeometry(1, 12, 9);
const DOTS = [[0, 0.55, 0.017], [1.1, 0.75, 0.014], [2.2, 0.5, 0.016], [3.4, 0.7, 0.015], [4.4, 0.45, 0.017], [5.4, 0.8, 0.013], [0.2, 1.35, 0.016]];

def('brown_mush', spots3, (m) => (m.stem(0.055, 0.13), m.cap(0.115, 0.1, 0.12, 0x9a6a44), m.ball(0.05, 0xb88a62, -0.03, 0.2, 0.05, 1, 0.3, 0.7), m.face(0.07, 0.052)));
def('white_mush', [[0, 0, 1.1, 0], [0.12, 0.06, 0.85, 0.4], [-0.12, 0.05, 0.9, -0.4], [0.03, 0.14, 0.62, 0.2], [-0.03, -0.12, 0.8, 0]], (m) => (m.stem(0.034, 0.17, 0xfffaf0), m.cap(0.062, 0.06, 0.16, 0xf3ecdf), m.face(0.1, 0.03, 0.75)));
def('red_mush', spots3, (m) => (m.stem(0.05, 0.14), m.raw(new THREE.TorusGeometry(0.047, 0.01, 6, 14), 0xffffff, 0, 0.108, 0, 1, 1, 1, Math.PI / 2), m.cap(0.13, 0.095, 0.13, 0xe0403a), m.dots(0.13, 0.095, 0.13, 0xfff6ea, DOTS), m.face(0.066, 0.049)));
def('chanterelle', spots3, (m) => {
  // 小喇叭：下細上開、邊邊波浪
  const g = lathe([[0.03, 0], [0.032, 0.05], [0.045, 0.1], [0.08, 0.15], [0.125, 0.185], [0.128, 0.193], [0.08, 0.175], [0.03, 0.14], [0.001, 0.13]], 24);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)];
    const r = Math.hypot(x, z);
    if (r > 0.07) q.setY(i, y + Math.sin(Math.atan2(x, z) * 5) * 0.022 * ((r - 0.07) / 0.055));
  }
  g.computeVertexNormals();
  m.raw(g, 0xf6b040);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.tube([[Math.sin(a) * 0.034, 0.05, Math.cos(a) * 0.034], [Math.sin(a) * 0.052, 0.105, Math.cos(a) * 0.052], [Math.sin(a) * 0.095, 0.158, Math.cos(a) * 0.095]], 0.0045, 0xe0922a, 4); }
  m.face(0.062, 0.036, 0.8);
});
def('coral_mush', [[0, 0, 1.25, 0]], (m) => {
  const c = [0xf3c9d2, 0xffb4c8, 0xffe0e4];
  m.ball(0.06, 0xf3c9d2, 0, 0.03, 0, 1.2, 0.8, 1.2);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = 0.03 + (i / 9) * 0.075;
    const h = 0.21 - (i / 9) * 0.07;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    m.tube([[x * 0.4, 0.03, z * 0.4], [x, h * 0.6, z], [x * 1.15, h, z * 1.15]], 0.017, c[i % 3], 5);
    for (const s of [-1, 1]) { const b = a + s * 1.1; m.tube([[x, h * 0.62, z], [x + Math.sin(b) * 0.032, h * 0.85, z + Math.cos(b) * 0.032], [x + Math.sin(b) * 0.036, h * 1.04, z + Math.cos(b) * 0.036]], 0.0115, c[(i + 1) % 3], 4), m.ball(0.015, 0xfff2f0, x + Math.sin(b) * 0.036, h * 1.05, z + Math.cos(b) * 0.036); }
    m.ball(0.02, 0xfff2f0, x * 1.15, h, z * 1.15);
  }
});
def('morel', spots2, (m) => {
  m.stem(0.045, 0.11, 0xf6e8cc);
  m.ball(0.075, 0x8a6238, 0, 0.185, 0, 1, 1.45, 1);
  // 一格一格的洞：亮色的網子包在外面
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.tube([0.08, 0.13, 0.19, 0.24, 0.288].map((y, k) => { const r = [0.045, 0.071, 0.079, 0.064, 0.022][k]; const b = a + (k % 2) * 0.22; return [Math.sin(b) * r, y, Math.cos(b) * r]; }), 0.0085, 0xd8b078, 10); }
  for (const [y, r] of [[0.118, 0.068], [0.162, 0.079], [0.207, 0.077], [0.25, 0.058]]) m.raw(new THREE.TorusGeometry(r, 0.0075, 5, 20), 0xd8b078, 0, y, 0, 1, 1, 1, Math.PI / 2);
  m.face(0.055, 0.043, 0.9);
});
def('glow_mush', [[0, 0, 1.15, 0], [0.13, 0.06, 0.85, 0.5], [-0.12, 0.09, 0.75, -0.4], [0.04, -0.12, 0.65, 0.2]], (m) => (m.tube([[0, 0, 0], [0.008, 0.09, 0], [0, 0.18, 0]], 0.0165, 0xd8fff4, 6), m.cap(0.066, 0.075, 0.17, 0x8af0dc, 0xe8fff8), m.dots(0.066, 0.075, 0.17, 0xf0fffa, DOTS.map(([a, e, q]) => [a, e, q * 0.6]))), 'glow');
def('puffball', [[0, 0, 1.3, 0], [0.2, 0.08, 0.8, 0.4], [-0.17, 0.11, 0.62, -0.3]], (m) => {
  m.ball(0.095, 0xf4ecd8, 0, 0.09, 0, 1, 0.95, 1);
  m.ball(0.05, 0xe0d2b4, 0, 0.012, 0, 1, 0.4, 1);
  m.raw(new THREE.TorusGeometry(0.014, 0.007, 6, 12), 0xb89a70, 0, 0.179, 0, 1, 1, 1, Math.PI / 2);
  for (let i = 0; i < 16; i++) { const a = i * 2.4; const e = 0.25 + (i % 5) * 0.24; m.ball(0.0075, 0xd8c8a4, Math.sin(a) * Math.cos(e) * 0.095, 0.09 + Math.sin(e) * 0.09, Math.cos(a) * Math.cos(e) * 0.095); }
  m.face(0.088, 0.09, 1.1);
}, 'puff');
def('shiitake', [[0, 0.02, 1, 0]], (m) => {
  // 長在倒木上
  m.raw(new THREE.CylinderGeometry(0.075, 0.08, 0.5, 12), 0x7a5638, 0, 0.065, 0, 1, 1, 1, 0, Math.PI / 2);
  for (const s of [-1, 1]) m.raw(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 14), 0xe0bc8a, s * 0.252, 0.065, 0, 1, 1, 1, 0, Math.PI / 2), m.raw(new THREE.TorusGeometry(0.036, 0.004, 5, 14), 0xb88c5c, s * 0.256, 0.065, 0, 1, 1, 1, 0, 0, Math.PI / 2);
  for (const [x, z, k] of [[-0.13, 0.03, 1], [0.03, 0.045, 1.15], [0.165, 0.02, 0.85]]) {
    m.raw(new THREE.CylinderGeometry(0.02 * k, 0.026 * k, 0.07, 10), 0xf6e6cc, x, 0.155, z);
    m.raw(lathe(dome(0.075 * k, 0.05 * k)), 0x7a4a2a, x, 0.185, z);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; m.ball(0.0085 * k, 0xe8caa0, x + Math.sin(a) * 0.045 * k, 0.185 + 0.041 * k, z + Math.cos(a) * 0.045 * k, 1.5, 0.45, 1); }
  }
});
def('amethyst', spots3, (m) => (m.tube([[0, 0, 0], [0.01, 0.08, 0], [0, 0.16, 0]], 0.024, 0xc0a0ea, 6), m.cap(0.09, 0.05, 0.155, 0x8a5ac9, 0xb490e4), m.ball(0.02, 0x7446b4, 0, 0.206, 0, 1, 0.6, 1), m.face(0.085, 0.026, 0.72)));
def('lions_mane', [[0, 0, 1.3, 0]], (m) => {
  // 毛茸茸：一層一層往下垂的短毛，像小瀑布；臉露出來
  m.ball(0.1, 0xf6efe0, 0, 0.12, 0, 1, 0.98, 1);
  const hair = new THREE.ConeGeometry(0.0155, 0.062, 5).translate(0, -0.024, 0).rotateX(Math.PI).rotateX(Math.PI);
  for (let r = 0; r < 8; r++) {
    const e = 1.2 - r * 0.3;
    const R = 0.1 * Math.cos(e);
    const n = Math.max(5, Math.round(22 * Math.cos(e)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + (r % 2) * 0.14;
      if (Math.cos(a) > 0.68 && e < 0.75 && e > -0.55) continue;
      const g = hair.clone().rotateX(Math.PI).translate(0, -0.012, 0).rotateX(-0.42 - Math.max(0, e) * 0.75).rotateY(a);
      m.raw(g, [0xfffaf0, 0xf0e6d2, 0xf8f0e2][(k + r) % 3], Math.sin(a) * R * 1.03, 0.12 + Math.sin(e) * 0.1, Math.cos(a) * R * 1.03);
    }
  }
  m.face(0.13, 0.1, 1.15);
});
def('earthstar', [[0, 0, 1.3, 0]], (m) => {
  const s = new THREE.Shape();
  s.moveTo(-0.052, 0.02); s.quadraticCurveTo(-0.045, 0.11, 0, 0.19); s.quadraticCurveTo(0.045, 0.11, 0.052, 0.02);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 6 });
    const q = g.attributes.position;
    for (let k = 0; k < q.count; k++) q.setZ(k, q.getZ(k) + 0.03 * Math.sin((q.getY(k) / 0.19) * Math.PI) + 0.004); // 花瓣拱起來、尖端貼地
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2).rotateY((i / 6) * TAU);
    m.raw(g, i % 2 ? 0xb08a62 : 0xcaa67c, 0, 0.012, 0);
  }
  m.ball(0.075, 0xe8d6b4, 0, 0.1, 0, 1, 0.92, 1);
  m.raw(new THREE.ConeGeometry(0.02, 0.03, 8), 0xa88a5c, 0, 0.175, 0);
  m.face(0.1, 0.071, 1);
}, 'puff');
def('marsh_mush', spots3, (m) => (m.stem(0.052, 0.12, 0xfffaf4), m.raw(new THREE.CapsuleGeometry(0.085, 0.045, 5, 16), 0xfbdce8, 0, 0.175, 0, 1, 0.78, 1), m.raw(new THREE.TorusGeometry(0.086, 0.013, 6, 20), 0xffffff, 0, 0.158, 0, 1, 1, 1, Math.PI / 2), m.ball(0.022, 0xffffff, -0.035, 0.228, 0.035, 1.3, 0.5, 1), m.face(0.062, 0.05)));
def('bubble_mush', spots2, (m) => {
  m.stem(0.045, 0.12, 0xf4fcff);
  m.ball(0.075, 0x8accec, 0, 0.165, 0, 1, 0.75, 1);
  for (let i = 0; i < 15; i++) { const a = i * 2.4; const e = 0.05 + (i / 15) * 1.4; const r = 0.03 - (i % 3) * 0.006; const [x, y, z] = [Math.sin(a) * Math.cos(e) * 0.078, 0.165 + Math.sin(e) * 0.066, Math.cos(a) * Math.cos(e) * 0.078]; m.ball(r, [0x9fe0f8, 0xb8ecff, 0x84d0f0][i % 3], x, y, z); m.ball(r * 0.3, 0xffffff, x * 1.12 - r * 0.35, y + r * 0.62, z * 1.12 + r * 0.4); }
  m.face(0.062, 0.044, 0.95);
}, 'bubble');
def('rainbow_mush', [[0, 0, 1.45, 0]], (m) => {
  m.stem(0.05, 0.14, 0xffffff);
  const c = [0xf2607a, 0xff9a4e, 0xffd84e, 0x7ed070, 0x5ab4f0, 0xa87ee8];
  const R = 0.135, H = 0.12;
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6) * (Math.PI / 2), ((i + 1) / 6) * (Math.PI / 2)];
    const P = [0, 0.33, 0.66, 1].map((k) => { const e = a + (b - a) * k; return [Math.max(0.001, R * Math.cos(e)), H * Math.sin(e)]; });
    m.raw(lathe(P, 24), c[i], 0, 0.135, 0);
  }
  m.raw(new THREE.CircleGeometry(R * 0.98, 18), 0xfff0f4, 0, 0.136, 0, 1, 1, 1, Math.PI / 2);
  for (const [a, e] of [[0.5, 0.6], [2.4, 0.8], [4.4, 0.55], [-0.55, 0.35], [0.05, 1.1], [1.3, 0.3], [3.4, 0.4], [5.0, 1.0]]) m.ball(0.0115, 0xffffff, Math.sin(a) * Math.cos(e) * R, 0.135 + Math.sin(e) * H, Math.cos(a) * Math.cos(e) * R);
  m.face(0.072, 0.049);
}, 'glow2');
def('snowcap_mush', spots3, (m) => {
  m.stem(0.052, 0.13);
  m.cap(0.115, 0.085, 0.12, 0x8ab4dc);
  const g = lathe(dome(0.092, 0.062)); // 頭上一團雪，邊邊往下滴
  m.raw(g, 0xffffff, 0, 0.155, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; m.ball(0.026 - (i % 3) * 0.004, 0xffffff, Math.sin(a) * 0.082, 0.157 - (i % 2) * 0.008, Math.cos(a) * 0.082, 1, 0.85, 1); }
  m.ball(0.024, 0xffffff, 0.01, 0.222, 0);
  m.face(0.068, 0.049);
});

export const MUSH_MODELS = Object.keys(DEFS);
const made = new Map();
let mat = null;
let glowMat = null;
export function buildMush(id) {
  const d = DEFS[id];
  if (!d) return null;
  if (!made.has(id)) {
    const p = parts();
    for (const s of d.list) one(p, s, d.draw);
    made.set(id, slimGeo(p.done()));
  }
  mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
  glowMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x3ad8c0, emissiveIntensity: 0.45, side: THREE.DoubleSide }); // 🌙 月光小菇
  const mesh = new THREE.Mesh(made.get(id), d.fx === 'glow' ? glowMat : mat);
  mesh.userData.shared = true;
  const obj = new THREE.Group();
  obj.add(mesh);
  return { obj, fx: d.fx ?? null };
}
