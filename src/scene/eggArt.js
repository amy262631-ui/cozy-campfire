import * as THREE from 'three';
import { EG_PATTERNS, EG_COLORS } from '../game/eggFest.js';

/**
 * 🥚 彩蛋的花紋和形狀（彩蛋節；原始檔 docs/設計_3月彩蛋節.js.txt）
 *   ⚡ 用到哪一種才畫哪一種（256×128 小圖），同一種的蛋共用；蛋的形狀只有一份
 */
const TAU = Math.PI * 2;
const PI = Math.PI;
const hx = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** 畫一張包在蛋上的圖 */
function paint(k, ci, W) {
  const [c1, c2, c3] = Array.isArray(ci) ? ci : EG_COLORS[ci].c;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = W / 2;
  const c = cv.getContext('2d');
  c.scale(W / 1024, W / 1024);
  const f = (q) => (c.fillStyle = hx(q));
  f(c1);
  c.fillRect(0, 0, 1024, 512);
  const wide = (y, min) => Math.max(min, Math.sin((y / 512) * PI)); // 靠近頭尾的地方要畫寬一點，包上去才不會扁
  const dot = (x, y, r, q) => {
    f(q);
    for (const d of [-1024, 0, 1024]) c.beginPath(), c.ellipse(x + d, y, r / wide(y, 0.5), r * 0.9, 0, 0, TAU), c.fill();
  };
  const shape = (x, y, s, q, fn) => {
    f(q);
    for (const d of [-1024, 0, 1024]) c.save(), c.translate(x + d, y), c.scale(s / wide(y, 0.55), s * 0.92), c.beginPath(), fn(), c.fill(), c.restore();
  };
  const heart = () => (c.moveTo(0, 0.9), c.bezierCurveTo(-1.5, -0.2, -0.8, -1.3, 0, -0.45), c.bezierCurveTo(0.8, -1.3, 1.5, -0.2, 0, 0.9));
  const star = () => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2;
      const r = i % 2 ? 0.5 : 1;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
  };
  const wave = (y, h, q, a) => {
    f(q);
    c.beginPath();
    for (let x = 0; x <= 1024; x += 8) c.lineTo(x, y + Math.sin((x / 1024) * 9 * TAU) * a);
    for (let x = 1024; x >= 0; x -= 8) c.lineTo(x, y + h + Math.sin((x / 1024) * 9 * TAU) * a);
    c.fill();
  };
  const rows = (L, fn) => L.forEach(([y, n, o], r) => Array.from({ length: n }, (_, i) => fn(((i + o) / n) * 1024, y, i, r)));
  const DRAW = {
    dot: () => rows([[110, 7, 0], [190, 10, 0.5], [270, 11, 0], [350, 10, 0.5], [425, 7, 0]], (x, y, i, r) => dot(x, y, 25, (i + r) % 3 ? c2 : c3)),
    stripe: () => [[130, 44, c2], [215, 20, c3], [262, 52, c2], [345, 20, c3], [390, 36, c2]].forEach(([y, h, q]) => (f(q), c.fillRect(0, y, 1024, h))),
    flower: () =>
      rows([[135, 6, 0], [245, 8, 0.5], [355, 7, 0]], (x, y, i) => {
        for (let j = 0; j < 5; j++) {
          const a = (j / 5) * TAU - PI / 2;
          dot(x + (Math.cos(a) * 23) / wide(y, 0.5), y + Math.sin(a) * 21, 17, i % 2 ? c2 : c3);
        }
        dot(x, y, 11, 0xffc94a);
      }),
    heart: () => rows([[140, 6, 0], [245, 8, 0.5], [350, 7, 0]], (x, y, i) => shape(x, y, 36, i % 2 ? c2 : c3, heart)),
    wave: () => (wave(135, 30, c3, 15), wave(205, 42, c2, 20), wave(300, 30, c3, 20), wave(370, 38, c2, 15)),
    star: () => rows([[135, 6, 0], [240, 8, 0.5], [345, 8, 0], [425, 6, 0.5]], (x, y, i) => shape(x, y, 37, i % 2 ? c2 : c3, star)),
    check: () => {
      c.globalAlpha = 0.6;
      f(c2);
      for (let i = 0; i < 12; i++) c.fillRect((i / 12) * 1024, 0, 42, 512);
      for (let j = 0; j < 6; j++) c.fillRect(0, 60 + j * 74, 1024, 37);
      c.globalAlpha = 1;
      f(c3);
      for (let j = 0; j < 6; j++) c.fillRect(0, 76 + j * 74, 1024, 6);
      for (let i = 0; i < 12; i++) c.fillRect((i / 12) * 1024 + 18, 0, 6, 512);
    },
    leaf: () =>
      rows([[150, 7, 0], [255, 9, 0.5], [360, 8, 0]], (x, y, i) => {
        const g = 0x5c934a;
        f(g);
        c.fillRect(x - 4, y - 18, 8, 54);
        for (const s of [-1, 1]) c.save(), c.translate(x + s * 17, y - 2), c.rotate(s * 0.75), c.beginPath(), c.ellipse(0, 0, 10, 22, 0, 0, TAU), c.fill(), c.restore();
        dot(x, y - 30, 13, i % 2 ? c3 : 0xffb45e);
      }),
  };
  DRAW[EG_PATTERNS[k].id]();
  return cv;
}

/** 蛋的側面：v 0 底～1 頂 → [半徑, 高]（下面胖、上面尖一點） */
export const eggProfile = (v) => [Math.sin(v * PI) * (1 + 0.13 * Math.cos(v * PI)), 1.27 - Math.cos(v * PI) * 1.27];
/** 一圈圈接起來；v0～v1 只取一段（破殼），zig＝鋸齒多深 */
export function eggShell(r, { v0 = 0, v1 = 1, zig = 0, U = 22, V = 15 } = {}) {
  const P = [];
  const T = [];
  const I = [];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= U; i++) {
      const u = i / U;
      const z = zig * ((Math.abs(((u * 11) % 1) * 2 - 1) * 2 - 1) * 0.8 + Math.sin(u * TAU * 3) * 0.35);
      const lo = v0 > 0 ? v0 + z : 0;
      const hi = v1 < 1 ? v1 + z : 1;
      const v = lo + ((hi - lo) * j) / V;
      const [q, y] = eggProfile(v);
      P.push(Math.sin(u * TAU) * q * r, y * r, Math.cos(u * TAU) * q * r);
      T.push(u, v);
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      I.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

let GEO = null;
const MAT = new Map();
export function eggMat(k, c) {
  const key = k * 10 + c;
  if (!MAT.has(key)) {
    const map = new THREE.CanvasTexture(paint(k, c, 256));
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 4;
    MAT.set(key, new THREE.MeshStandardMaterial({ map, roughness: 0.4 }));
  }
  return MAT.get(key);
}
/** 一顆蛋（底部在 0，r＝最胖的半徑）；形狀、材質共用，拿掉時不要 dispose */
export function eggMesh(k, c, r = 0.12) {
  GEO ??= eggShell(1);
  const m = new THREE.Mesh(GEO, eggMat(k, c));
  m.scale.setScalar(r);
  m.userData.keepGeo = true;
  return m;
}
export const eggParts = () => [(GEO ??= eggShell(1)), ...MAT.values()];

/** 營火旁的大彩蛋：圖畫大一點（只有一顆） */
let BIG = null;
export function bigEggMat() {
  if (BIG) return BIG;
  const map = new THREE.CanvasTexture(paint(2, [0xfff1dc, 0xf7a98a, 0xa9d3f0], 1024));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return (BIG = new THREE.MeshStandardMaterial({ map, roughness: 0.42, side: THREE.DoubleSide }));
}

/** 視窗裡的小圖：把花紋貼成一顆圓圓的蛋（回傳圖片網址，同一種只算一次） */
const PIC = new Map();
export function eggPic(k, c) {
  const key = k * 10 + c;
  if (PIC.has(key)) return PIC.get(key);
  const src = paint(k, c, 512);
  const S = src.getContext('2d').getImageData(0, 0, 512, 256).data;
  const [W, H] = [132, 160];
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  const out = x.createImageData(W, H);
  const top = eggProfile(1)[1];
  for (let j = 0; j < H; j++) {
    const y = (1 - j / (H - 1)) * top;
    const v = Math.acos(Math.max(-1, Math.min(1, 1 - y / 1.27))) / PI;
    const R = eggProfile(v)[0] * 62;
    for (let i = 0; i < W; i++) {
      const d = i - W / 2 + 0.5;
      if (Math.abs(d) > R) continue;
      const a = Math.asin(d / R);
      const u = (0.25 + a / TAU + 1) % 1;
      const p = (Math.min(255, Math.floor((1 - v) * 256)) * 512 + Math.floor(u * 512)) * 4;
      const nx = d / 66;
      const ny = (j - H * 0.42) / (H * 0.62);
      const light = 1.07 - 0.34 * Math.max(0, nx * 0.55 + ny * 0.75) - 0.16 * (Math.abs(d) / R) ** 6;
      const shine = Math.max(0, 1 - Math.hypot((d + 22) / 17, (j - 42) / 22)) * 90;
      const q = (j * W + i) * 4;
      for (let n = 0; n < 3; n++) out.data[q + n] = Math.min(255, S[p + n] * light + shine);
      out.data[q + 3] = 255 * Math.min(1, R - Math.abs(d) + 0.3);
    }
  }
  x.putImageData(out, 0, 0);
  const url = cv.toDataURL();
  PIC.set(key, url);
  return url;
}
