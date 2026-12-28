import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 🎈 造型氣球（作者 12/28 19:33「風箏之外也能有造型氣球」；5 月一般商品 5 款各 150、一束 3 顆 5 月月票 200）
 *   鋁箔氣球：鼓鼓的、有一圈壓邊、會反光；foilMesh(形狀, 色號) → Mesh（下面的小尾巴在原點，線從這裡接）
 *   ⚡ 一顆合成一塊、同款同色大家共用；拿在手上怎麼飄在 balloon.js
 */
export const FOILS = {
  bear: [0xe2b184, 0xf4b6c4, 0xbfa8e0],
  bunny: [0xfaf0e6, 0xf7bccb, 0xa9d3ea],
  star: [0xffd76a, 0xf6a9bd, 0x9cc4f2],
  heart: [0xf28a9c, 0xf9c4a4, 0xc3a5e6],
  whale: [0x8fc3ea, 0xf5b5c6, 0x9adcc8],
};
const foil = (c) => new THREE.MeshBasicMaterial({ color: c }); // 只用來記顏色，最後合成一塊
const flat = (c) => new THREE.MeshBasicMaterial({ color: c });

/** 把平面外框吹鼓：中間厚、邊緣薄（像真的鋁箔氣球），外圍留一圈壓邊 */
function puff(outline, depth, rings = 9) {
  const n = outline.length;
  const c = outline.reduce((a, [x, y]) => [a[0] + x / n, a[1] + y / n], [0, 0]);
  const pos = [];
  const idx = [];
  for (const s of [1, -1]) {
    const o = pos.length / 3;
    for (let j = 0; j <= rings; j++) {
      const r = j / rings;
      for (let i = 0; i < n; i++) {
        const wr = 1 + 0.012 * Math.sin(i * 1.9) * r * r; // 邊緣一點點皺
        pos.push(c[0] + (outline[i][0] - c[0]) * r * wr, c[1] + (outline[i][1] - c[1]) * r * wr, s * depth * Math.sqrt(Math.max(0, 1 - r ** 2.6)));
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
      const [a, b, d, e] = [o + j * n + i, o + j * n + ((i + 1) % n), o + (j + 1) * n + i, o + (j + 1) * n + ((i + 1) % n)];
      s > 0 ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** 這個外框吹鼓以後，(x, y) 那一點的表面有多凸（眼睛、腮紅剛好貼在上面） */
function surf(outline, depth, x, y) {
  const n = outline.length;
  const c = outline.reduce((a, [p, q]) => [a[0] + p / n, a[1] + q / n], [0, 0]);
  const a = Math.atan2(y - c[1], x - c[0]);
  let best = null;
  for (const [p, q] of outline) { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(q - c[1], p - c[0]) - a), Math.cos(Math.atan2(q - c[1], p - c[0]) - a))); if (!best || d < best[0]) best = [d, Math.hypot(p - c[0], q - c[1])]; }
  return depth * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.hypot(x - c[0], y - c[1]) / best[1]) ** 2.6));
}
const { PI, sin, cos } = Math;
const N = 72;
const curve = (f) => Array.from({ length: N }, (_, i) => f((i / N) * PI * 2));
const oval = (w, h, x = 0, y = 0, tilt = 0) => curve((a) => { const [p, q] = [cos(a) * w, sin(a) * h]; return [x + p * cos(tilt) - q * sin(tilt), y + p * sin(tilt) + q * cos(tilt)]; });
const HEART = curve((a) => [0.0142 * 16 * sin(a) ** 3, 0.0142 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))]).reverse();
const STAR = curve((a) => { const r = 0.205 + 0.062 * cos(5 * (a - PI / 2)) + 0.012 * cos(10 * (a - PI / 2)); return [cos(a) * r * 1.08, sin(a) * r * 1.08]; });

function buildFoil(kind, colorI = 0) {
  const g = new THREE.Group();
  const c = new THREE.Color(FOILS[kind][colorI]);
  const main = foil(c);
  const lite = foil(c.clone().lerp(new THREE.Color(0xffffff), 0.62));
  const deep = foil(c.clone().lerp(new THREE.Color(0xf08aa0), 0.45));
  const body = new THREE.Group();
  g.add(body);
  const rim = (o, k, m) => { const e = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x, y)))), foil(c.clone().multiplyScalar(0.9))); const cx = o.reduce((a, p) => a + p[0], 0) / o.length; const cy = o.reduce((a, p) => a + p[1], 0) / o.length; e.scale.setScalar(k); e.position.set(cx * (1 - k), cy * (1 - k), m); body.add(e); };
  const add = (o, d, m, z = 0, edge = true) => { const q = new THREE.Mesh(puff(o, d), m); q.position.z = z; body.add(q); if (edge) rim(o, 1.055, z); return q; };
  const dot = (x, y, z, r, col, sx = 1, sy = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), flat(col)); q.position.set(x, y, z); q.scale.set(sx, sy, 0.35); body.add(q); };
  const face = (o, d, y, w = 0.075, s = 1) => {
    for (const k of [-1, 1]) dot(k * w, y, surf(o, d, k * w, y) + 0.002, 0.021 * s, 0x3a2a28, 0.85, 1.1), dot(k * w + 0.006, y + 0.008, surf(o, d, k * w, y) + 0.008, 0.007 * s, 0xffffff), dot(k * (w + 0.048), y - 0.045, surf(o, d, k * (w + 0.048), y - 0.045), 0.026 * s, 0xf48fa0, 1, 0.65);
  };
  if (kind === 'bear') {
    for (const k of [-1, 1]) add(oval(0.075, 0.075, k * 0.15, 0.36), 0.045, main, -0.01), add(oval(0.042, 0.042, k * 0.15, 0.36), 0.022, lite, 0.03, false);
    add(oval(0.225, 0.195, 0, 0.21), 0.125, main);
    add(oval(0.078, 0.058, 0, 0.165), 0.032, lite, 0.108, false);
    face(oval(0.225, 0.195, 0, 0.21), 0.125, 0.24, 0.088);
    dot(0, 0.186, 0.142, 0.019, 0x5a3a30, 1.2, 0.8);
  } else if (kind === 'bunny') {
    for (const k of [-1, 1]) add(oval(0.052, 0.135, k * 0.085, 0.47, -k * 0.16), 0.036, main, -0.01), add(oval(0.027, 0.095, k * 0.085, 0.47, -k * 0.16), 0.02, deep, 0.02, false);
    add(oval(0.215, 0.18, 0, 0.2), 0.12, main);
    face(oval(0.215, 0.18, 0, 0.2), 0.12, 0.215, 0.085);
    dot(0, 0.178, 0.122, 0.015, 0xf0849a, 1.3, 0.85);
  } else if (kind === 'star') {
    add(STAR.map(([x, y]) => [x, y + 0.24]), 0.1, main);
    face(STAR.map(([x, y]) => [x, y + 0.24]), 0.1, 0.25, 0.052, 0.95);
  } else if (kind === 'heart') {
    add(HEART.map(([x, y]) => [x, y + 0.25]), 0.115, main);
  } else {
    add([...oval(0.24, 0.165, 0, 0.19)], 0.125, main);
    add(oval(0.19, 0.085, 0.015, 0.105), 0.1, lite, 0.022, false);
    for (const k of [-1, 1]) add(oval(0.082, 0.04, -0.255 + k * 0.035, 0.335, k > 0 ? 0.55 : 2.35), 0.03, main, 0);
    add(oval(0.035, 0.085, -0.18, 0.25, 0.5), 0.03, main, 0);
    dot(0.11, 0.205, 0.112, 0.018, 0x2f2a38); dot(0.116, 0.212, 0.12, 0.006, 0xffffff); dot(0.075, 0.16, 0.122, 0.022, 0xf59aa8, 1, 0.65);
    for (const k of [-1, 0, 1]) dot(0.05 + k * 0.045, 0.415 + (k ? 0 : 0.035), 0, 0.017, 0xd8f0ff, 0.8, 1.4);
  }
  // 反光：左上一道白白的亮
  const gl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), foil(c.clone().lerp(new THREE.Color(0xffffff), 0.82)));
  const G = { bear: [-0.13, 0.305, 0.083], bunny: [-0.12, 0.29, 0.082], star: [-0.075, 0.325, 0.058], heart: [-0.11, 0.335, 0.083], whale: [-0.06, 0.29, 0.098] }[kind];
  gl.position.set(...G);
  gl.rotation.z = 0.7;
  gl.scale.set(1.35, 0.42, 0.3);
  body.add(gl);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.045, 8), main);
  knot.position.y = 0.0;
  g.add(knot);
  body.position.y = kind === 'heart' ? -0.02 : kind === 'star' ? -0.05 : 0;
  return g;
}

const cache = new Map();
let mat = null;
/** 一顆氣球（共用形狀和材質，不用丟） */
export function foilMesh(kind, colorI = 0) {
  const key = `${kind}~${colorI}`;
  if (!cache.has(key)) {
    const g = buildFoil(kind, colorI);
    g.updateMatrixWorld(true);
    const list = [];
    g.traverse((o) => {
      if (!o.isMesh) return;
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(q.attributes)) if (!['position', 'normal'].includes(k)) q.deleteAttribute(k);
      q.applyMatrix4(o.matrixWorld);
      const a = new Float32Array(q.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) o.material.color.toArray(a, i);
      q.setAttribute('color', new THREE.BufferAttribute(a, 3));
      list.push(q);
      o.geometry.dispose();
    });
    cache.set(key, mergeGeometries(list));
  }
  mat ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.05, side: THREE.DoubleSide }), { userData: { shared: true } });
  mat.onBeforeCompile = (sh) => (sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.22;')); // 晚上也看得到顏色
  const m = new THREE.Mesh(cache.get(key), mat);
  m.castShadow = true;
  m.name = 'pass';
  m.userData.shared = true;
  return m;
}
