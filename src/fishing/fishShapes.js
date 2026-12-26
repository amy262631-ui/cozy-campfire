import * as THREE from 'three';
import { parts } from '../rooms/lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🐟 每一種魚自己的樣子（作者 12/24「魚類圖鑑都很簡單」「可以」）
 *   長度約 1、頭朝 +X（跟以前一樣）；顏色照 fishData.js 的 color／patch／glow → ✨ 異色魚自動跟著變
 *   身體是一片一片畫的：形狀（頭到尾每一段多高多寬）＋花紋（每個點算顏色）；鰭、鬍鬚、小裝飾另外加
 *   整條合成一塊（尾巴分開，會擺動），每種只做一次大家共用
 *   buildFish(index, f, shiny) → { body, tail, tailX, op } 或 null（沒有列的照舊用 fishModel.js 原本的）
 */
const C = (h) => new THREE.Color(h);
const mix = (a, b, k) => C(a).lerp(C(b), Math.max(0, Math.min(1, k)));
const DARK = 0x1a1420;
const PINK = 0xff9aa8;
const st = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
/** 一塊一塊的斑紋（0～1） */
const blot = (u, v, k = 5, seed = 0) => {
  const [x, y] = [u * k + seed, v * k * 0.8 + seed * 1.7];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(hash(i, j), hash(i + 1, j), fx), L(hash(i, j + 1), hash(i + 1, j + 1), fx), fy);
};

/** 身體的側面：[位置 0 頭～1 尾, 上緣, 下緣, 半寬] */
const BODY = {
  carp: [[0, 0, -0.01, 0.01], [0.05, 0.08, -0.07, 0.075], [0.16, 0.155, -0.13, 0.12], [0.36, 0.215, -0.18, 0.145], [0.58, 0.18, -0.15, 0.12], [0.8, 0.1, -0.09, 0.065], [1, 0.06, -0.055, 0.025]],
  slim: [[0, 0, -0.01, 0.01], [0.06, 0.055, -0.05, 0.05], [0.2, 0.105, -0.1, 0.08], [0.42, 0.13, -0.125, 0.09], [0.66, 0.1, -0.095, 0.07], [0.85, 0.055, -0.055, 0.04], [1, 0.04, -0.04, 0.018]],
  deep: [[0, 0.0, -0.02, 0.01], [0.06, 0.1, -0.09, 0.07], [0.2, 0.22, -0.18, 0.11], [0.42, 0.29, -0.24, 0.125], [0.64, 0.23, -0.2, 0.1], [0.84, 0.1, -0.1, 0.05], [1, 0.065, -0.065, 0.022]],
  trout: [[0, 0.01, -0.02, 0.012], [0.05, 0.06, -0.07, 0.06], [0.18, 0.125, -0.115, 0.095], [0.42, 0.165, -0.15, 0.11], [0.66, 0.125, -0.115, 0.085], [0.86, 0.065, -0.065, 0.045], [1, 0.055, -0.055, 0.02]],
  round: [[0, 0, -0.01, 0.02], [0.06, 0.13, -0.11, 0.12], [0.2, 0.235, -0.2, 0.2], [0.42, 0.28, -0.255, 0.225], [0.64, 0.23, -0.21, 0.18], [0.84, 0.115, -0.105, 0.08], [1, 0.055, -0.05, 0.028]],
  ball: [[0, 0.02, -0.02, 0.03], [0.07, 0.19, -0.19, 0.19], [0.24, 0.31, -0.32, 0.3], [0.48, 0.35, -0.37, 0.34], [0.72, 0.27, -0.28, 0.25], [0.89, 0.11, -0.11, 0.09], [1, 0.045, -0.045, 0.03]],
  eel: [[0, 0, -0.01, 0.015], [0.04, 0.055, -0.05, 0.05], [0.14, 0.08, -0.075, 0.072], [0.4, 0.082, -0.08, 0.07], [0.7, 0.068, -0.066, 0.05], [0.9, 0.052, -0.052, 0.03], [1, 0.045, -0.045, 0.016]],
  cat: [[0, 0.005, -0.03, 0.05], [0.04, 0.07, -0.08, 0.13], [0.17, 0.125, -0.12, 0.175], [0.36, 0.14, -0.145, 0.14], [0.62, 0.1, -0.1, 0.075], [0.85, 0.065, -0.065, 0.035], [1, 0.055, -0.055, 0.018]],
  goby: [[0, 0.0, -0.03, 0.03], [0.06, 0.11, -0.09, 0.12], [0.2, 0.17, -0.125, 0.15], [0.42, 0.13, -0.11, 0.11], [0.7, 0.08, -0.075, 0.06], [0.9, 0.055, -0.055, 0.035], [1, 0.05, -0.05, 0.018]],
  belly: [[0, 0.01, -0.01, 0.012], [0.07, 0.09, -0.08, 0.075], [0.22, 0.135, -0.17, 0.125], [0.42, 0.125, -0.235, 0.145], [0.6, 0.095, -0.14, 0.085], [0.82, 0.06, -0.06, 0.04], [1, 0.05, -0.05, 0.018]],
  whale: [[0, 0.04, -0.06, 0.07], [0.05, 0.16, -0.15, 0.17], [0.2, 0.25, -0.225, 0.235], [0.42, 0.255, -0.235, 0.23], [0.66, 0.17, -0.155, 0.145], [0.88, 0.07, -0.06, 0.06], [1, 0.035, -0.035, 0.032]],
  long: [[0, 0, -0.012, 0.012], [0.05, 0.075, -0.065, 0.07], [0.15, 0.115, -0.095, 0.1], [0.36, 0.105, -0.1, 0.095], [0.62, 0.085, -0.085, 0.075], [0.85, 0.06, -0.06, 0.045], [1, 0.045, -0.045, 0.02]],
  stalk: [[0, -0.005, -0.02, 0.012], [0.05, 0.085, -0.085, 0.085], [0.14, 0.108, -0.105, 0.1], [0.4, 0.106, -0.104, 0.1], [0.7, 0.092, -0.09, 0.086], [0.92, 0.07, -0.068, 0.064], [1, 0.045, -0.045, 0.04]],
  ray: [[0, 0.0, -0.02, 0.04], [0.05, 0.05, -0.04, 0.17], [0.16, 0.095, -0.055, 0.27], [0.34, 0.115, -0.06, 0.42], [0.52, 0.1, -0.05, 0.68], [0.66, 0.07, -0.035, 0.86], [0.74, 0.055, -0.03, 0.62], [0.86, 0.04, -0.025, 0.22], [1, 0.02, -0.02, 0.03]],
  seal: [[0, 0.02, -0.03, 0.03], [0.06, 0.14, -0.1, 0.13], [0.17, 0.2, -0.13, 0.175], [0.3, 0.175, -0.16, 0.17], [0.5, 0.165, -0.2, 0.205], [0.72, 0.105, -0.155, 0.15], [0.9, 0.05, -0.085, 0.075], [1, 0.02, -0.045, 0.04]],
};
const X0 = 0.5; // 頭
const X1 = -0.36; // 尾巴根
function prof(body, u) {
  const P = BODY[body];
  let i = 1;
  while (i < P.length - 1 && P[i][0] < u) i++;
  const [a, b] = [P[i - 1], P[i]];
  const k = (u - a[0]) / (b[0] - a[0]);
  // 滑順一點：Catmull
  const p0 = P[Math.max(0, i - 2)];
  const p3 = P[Math.min(P.length - 1, i + 1)];
  return [1, 2, 3].map((c) => {
    const [y0, y1, y2, y3] = [p0[c], a[c], b[c], p3[c]];
    const t1 = (y2 - y0) * 0.5 * ((b[0] - a[0]) / Math.max(0.03, b[0] - p0[0])) * 1.4;
    const t2 = (y3 - y1) * 0.5 * ((b[0] - a[0]) / Math.max(0.03, p3[0] - a[0])) * 1.4;
    const k2 = k * k;
    const k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * y1 + (k3 - 2 * k2 + k) * t1 + (-2 * k3 + 3 * k2) * y2 + (k3 - k2) * t2;
  });
}
/** 身體曲線（龍、泥鰍彎彎的） */
const wave = (o, u) => (o.wave ? Math.sin(u * Math.PI * 2 * (o.waveN ?? 1) - 0.4) * o.wave * st(0.05, 0.5, u) : 0);

/** 表面上的點：u 頭→尾、a 角度（0 右側面 +z、π/2 背、-π/2 肚） */
function at(o, u, a, out = 0) {
  const [t, b, w] = prof(o.body, u);
  const cy = (t + b) / 2;
  const h = (t - b) / 2;
  const L = o.len ?? 1;
  const z = Math.cos(a) * (w + out) * (o.w ?? 1);
  // sweep／lift：🌌 魟魚的翅膀往後彎、兩邊往上翹
  return new THREE.Vector3((X0 + (X1 - X0) * u) * L - (o.sweep ?? 0) * z * z, cy + Math.sin(a) * (h + out) * (o.h ?? 1) + wave(o, u) + (o.lift ?? 0) * z * z, z);
}
function skin(p, o, paint) {
  const N = o.seg ?? 28;
  const K = 18;
  const pos = [];
  const col = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) ** 1.12;
    for (let k = 0; k <= K; k++) {
      const a = (k / K) * Math.PI * 2 - Math.PI / 2;
      const v = at(o, u, a, o.bump ? o.bump(u, a) : 0);
      pos.push(v.x, v.y, v.z);
      const c = paint(u, Math.sin(a), Math.cos(a), a);
      const q = c.isColor ? c : C(c);
      col.push(q.r, q.g, q.b);
    }
  }
  for (let i = 0; i < N; i++)
    for (let k = 0; k < K; k++) {
      const a = i * (K + 1) + k;
      idx.push(a, a + K + 1, a + 1, a + 1, a + K + 1, a + K + 2);
    }
  // 頭尾兩端封起來（嘴巴前面才不會看到一個洞）
  for (const i of [0, N]) {
    const b = i * (K + 1);
    const c = pos.length / 3;
    const m = [0, 0, 0];
    for (let k = 0; k < K; k++) for (let q = 0; q < 3; q++) m[q] += pos[(b + k) * 3 + q] / K;
    pos.push(m[0] + (i ? 0 : 0.004), m[1], m[2]);
    const q = b + (i ? 0 : K >> 1);
    col.push(col[q * 3], col[q * 3 + 1], col[q * 3 + 2]);
    for (let k = 0; k < K; k++) i ? idx.push(b + k + 1, b + k, c) : idx.push(b + k, b + k + 1, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // 接縫（肚子正下方）兩邊的法線平均，才不會看到一條線
  const n = g.attributes.normal;
  for (let i = 0; i <= N; i++) {
    const [a, b] = [i * (K + 1), i * (K + 1) + K];
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  p.own(g);
}
/** 一片鰭：外框點（x 往後是負的），兩種顏色（根部→邊緣），fold 波浪 */
function finGeo(pts, c1, c2, { fold = 0, thick = 0.012, base = 0 } = {}) {
  const s = new THREE.Shape();
  const P = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(pts.length * (pts.length > 7 ? 2 : 3));
  P.forEach((q, i) => (i ? s.lineTo(q.x, q.y) : s.moveTo(q.x, q.y)));
  if (base) { const [a, b] = [pts[pts.length - 1], pts[0]]; for (let i = 1; i < base; i++) s.lineTo(a[0] + ((b[0] - a[0]) * i) / base, a[1] + ((b[1] - a[1]) * i) / base); } // 底邊切細，才能跟著魚背彎
  const g0 = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
  const g = g0.index ? g0.toNonIndexed() : g0;
  const q = g.attributes.position;
  const [ox, oy] = pts[0];
  let R = 0;
  for (const [x, y] of pts) R = Math.max(R, Math.hypot(x - ox, y - oy));
  const col = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) {
    const d = Math.hypot(q.getX(i) - ox, q.getY(i) - oy) / R;
    if (fold) q.setZ(i, q.getZ(i) + Math.sin(d * 7 + q.getY(i) * 9) * fold * d);
    const c = mix(c1, c2, d * 1.05);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const TAILS = {
  fork: [[0.03, 0.03], [-0.1, 0.1], [-0.25, 0.21], [-0.2, 0.07], [-0.15, 0], [-0.2, -0.07], [-0.25, -0.21], [-0.1, -0.1], [0.03, -0.03]],
  fan: [[0.03, 0.03], [-0.1, 0.12], [-0.21, 0.18], [-0.25, 0.09], [-0.24, 0], [-0.25, -0.09], [-0.21, -0.18], [-0.1, -0.12], [0.03, -0.03]],
  round: [[0.03, 0.035], [-0.08, 0.09], [-0.18, 0.1], [-0.235, 0.05], [-0.25, 0], [-0.235, -0.05], [-0.18, -0.1], [-0.08, -0.09], [0.03, -0.035]],
  veil: [[0.03, 0.03], [-0.12, 0.2], [-0.36, 0.3], [-0.46, 0.16], [-0.36, 0.05], [-0.42, -0.06], [-0.46, -0.26], [-0.28, -0.3], [-0.1, -0.13], [0.03, -0.03]],
  moon: [[0.03, 0.025], [-0.07, 0.1], [-0.2, 0.29], [-0.16, 0.12], [-0.115, 0], [-0.16, -0.12], [-0.2, -0.29], [-0.07, -0.1], [0.03, -0.025]],
  flame: [[0.03, 0.03], [-0.1, 0.16], [-0.3, 0.27], [-0.24, 0.12], [-0.4, 0.08], [-0.27, 0], [-0.42, -0.08], [-0.24, -0.11], [-0.3, -0.26], [-0.1, -0.15], [0.03, -0.03]],
  leaf: [[0.03, 0.015], [-0.08, 0.1], [-0.22, 0.1], [-0.34, 0], [-0.22, -0.1], [-0.08, -0.1], [0.03, -0.015]],
  shark: [[0.03, 0.03], [-0.12, 0.14], [-0.32, 0.29], [-0.22, 0.09], [-0.16, 0], [-0.2, -0.1], [-0.08, -0.07], [0.03, -0.03]],
  rag: [[0.03, 0.05], [-0.14, 0.17], [-0.32, 0.17], [-0.26, 0.08], [-0.42, 0.05], [-0.3, -0.01], [-0.46, -0.07], [-0.28, -0.1], [-0.3, -0.18], [-0.12, -0.15], [0.03, -0.05]],
};
const DORSAL = {
  tri: [[0.14, 0], [0.08, 0.1], [-0.02, 0.17], [-0.08, 0.14], [-0.1, 0.05], [-0.14, 0]],
  sail: [[0.17, 0], [0.13, 0.12], [0.02, 0.18], [-0.12, 0.13], [-0.22, 0.09], [-0.24, 0]],
  round: [[0.12, 0], [0.09, 0.1], [0, 0.135], [-0.1, 0.1], [-0.13, 0]],
  flow: [[0.17, 0], [0.14, 0.16], [0.0, 0.25], [-0.2, 0.22], [-0.33, 0.13], [-0.22, 0.05], [-0.2, 0]],
  spiky: [[0.2, 0], [0.17, 0.12], [0.13, 0.08], [0.09, 0.15], [0.05, 0.1], [0.0, 0.155], [-0.04, 0.1], [-0.09, 0.14], [-0.13, 0.085], [-0.2, 0.09], [-0.23, 0]],
  small: [[0.07, 0], [0.04, 0.075], [-0.03, 0.09], [-0.06, 0.03], [-0.07, 0]],
};

/** 一整條 */
function make(f, o) {
  const p = parts();
  const c = f.color;
  const belly = o.belly ?? mix(c, 0xffffff, 0.62).getHex();
  const back = o.back ?? mix(c, 0x20203a, 0.22).getHex();
  const fin = o.fin ?? mix(c, 0x30304a, 0.12).getHex();
  const fin2 = o.fin2 ?? mix(fin, 0xffffff, 0.45).getHex();
  const base = (u, y) => (y > 0.1 ? mix(c, back, st(0.25, 1, y)) : mix(c, belly, st(-0.05, -0.62, y)));
  skin(p, o, (u, y, z, a) => {
    let q = base(u, y);
    if (o.paint) q = o.paint(q, u, y, z, a) ?? q;
    if (o.scales) { // 鱗片：一格一格微微深淺
      const row = Math.floor(a * 4.2);
      const s = ((u * 15 + (row % 2) * 0.5) % 1 + 1) % 1;
      if (u > 0.24 && u < 0.92 && s < 0.24 && y > -0.75) q = q.clone().lerp(C(o.scaleC ?? back), o.scales);
    }
    return q;
  });
  const L = o.len ?? 1;
  const topAt = (u) => at(o, u, Math.PI / 2);
  const add = (g, x, y, z, rx = 0, ry = 0, rz = 0) => p.own(g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))));
  /** 背上（side 1）／肚子下（side -1）的鰭：底邊順著身體的弧度彎，前後兩端都插進身體裡，不會翹起來懸空 */
  const ride = (pts, u0, side, c1, c2, opt = {}) => {
    const g = finGeo(pts, c1, c2, { base: 8, ...opt });
    const q = g.attributes.position;
    const x0 = at(o, u0, Math.PI / 2).x;
    for (let i = 0; i < q.count; i++) {
      const x = x0 + q.getX(i);
      const u = Math.max(0.02, Math.min(0.98, (X0 - x / L) / (X0 - X1)));
      q.setXYZ(i, x, at(o, u, (side * Math.PI) / 2).y + side * (q.getY(i) - 0.022), q.getZ(i));
    }
    if (side < 0) for (const n of ['position', 'color']) { const a = g.attributes[n]; for (let i = 0; i < a.count; i += 3) { const t = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...t); } }
    g.computeVertexNormals();
    p.own(g);
  };
  const kit = {
    p, soft: parts(), o, f, c, belly, back, fin1: fin, fin2, at: (u, a, out) => at(o, u, a, out), add,
    ride,
    fin: (pts, u, a, opt = {}) => { const v = at(o, u, a, -0.012); add(finGeo(pts, opt.c1 ?? fin, opt.c2 ?? fin2, opt), v.x, v.y, v.z, opt.rx ?? 0, opt.ry ?? 0, opt.rz ?? 0); },
    ball: (r, col, v, sx = 1, sy = 1, sz = 1) => p.ball(r, col, v.x, v.y, v.z, sx, sy, sz),
    tube: (pts, r, col, n = 8) => p.tube(pts, r, col, n),
    /** 貼在身體表面的小圓點 */
    dot: (u, a, r, col, flat = 0.35) => { const v = at(o, u, a, 0.002); const n = new THREE.Vector3(0, Math.sin(a), Math.cos(a)); const g = new THREE.SphereGeometry(r, 6, 4).scale(1, 1, flat).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(v.x, v.y, v.z); p.geo(g, col); },
    star: (u, a, r, col) => { const v = at(o, u, a, 0.006); const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const e = (i / 10) * Math.PI * 2 + Math.PI / 2; const R = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(e) * R, Math.sin(e) * R) : s.moveTo(Math.cos(e) * R, Math.sin(e) * R); } const n = new THREE.Vector3(0, Math.sin(a), Math.cos(a)); p.geo(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(v.x, v.y, v.z), col); },
  };
  // 背鰭、臀鰭、腹鰭、胸鰭
  if (o.dorsal !== null) { const d = o.dorsal ?? 'tri'; const k = o.dorsalK ?? 1; ride(DORSAL[d].map(([x, y]) => [x * k * L, y * k]), o.dorsalU ?? 0.42, 1, fin, o.finTip ?? fin2, { fold: d === 'flow' ? 0.012 : 0 }); }
  if (o.anal !== null) { const k = o.analK ?? 0.62; ride(DORSAL[o.anal ?? 'round'].map(([x, y]) => [x * k * L, y * k]), o.analU ?? 0.7, -1, fin, o.finTip ?? fin2, { fold: o.anal === 'flow' ? 0.012 : 0 }); }
  const pk = o.pec ?? 1;
  if (pk) for (const s of [-1, 1]) {
    const v = at(o, o.pecU ?? 0.27, s > 0 ? -0.35 : Math.PI + 0.35, -0.006);
    const g = finGeo([[0.07, 0.03], [-0.06, 0.055], [-0.15, 0.04], [-0.17, -0.03], [-0.1, -0.07], [0.05, -0.035]].map(([x, y]) => [x * pk, y * pk]), fin, o.finTip ?? fin2, { thick: 0.008 });
    add(g, v.x, v.y, v.z, s * 0.5, s * 0.62, 0.35);
    const w = at(o, 0.46, s > 0 ? -1.15 : Math.PI + 1.15, -0.01);
    add(finGeo([[0.03, 0.035], [-0.04, -0.06], [-0.1, -0.08], [-0.09, -0.02], [-0.05, 0.035]].map(([x, y]) => [x * pk, y * pk]), fin, o.finTip ?? fin2, { thick: 0.008 }), w.x, w.y, w.z, -s * 0.35);
  }
  // 眼睛、腮紅、嘴巴
  const eu = o.eyeU ?? 0.13;
  const ea = o.eyeA ?? 0.32;
  const er = o.eyeR ?? 0.04;
  for (const s of [-1, 1]) {
    const v = at(o, eu, s > 0 ? ea : Math.PI - ea, -er * 0.35);
    if (o.eyeRing) p.ball(er * 1.34, o.eyeRing, v.x, v.y, v.z - s * er * 0.16, 1, 1, 0.55);
    p.ball(er, o.eyeC ?? DARK, v.x, v.y, v.z, 1, 1.06, 0.8);
    p.ball(er * 0.36, 0xffffff, v.x + er * 0.32, v.y + er * 0.42, v.z + s * er * 0.66);
    p.ball(er * 0.17, 0xffffff, v.x - er * 0.25, v.y - er * 0.3, v.z + s * er * 0.74);
    if (o.blush !== 0) { const b = at(o, eu + 0.035, s > 0 ? -0.22 : Math.PI + 0.22, -0.004); p.ball(er * 0.62, o.blush ?? PINK, b.x, b.y, b.z, 1.15, 0.7, 0.35); }
  }
  if (o.mouth !== null) {
    const m = o.mouth ?? 1;
    const ma = { ball: 0.12, round: 0.35, deep: 0.45, stalk: 0.35 }[o.body] ?? 0.9; // 圓的魚嘴角要高一點，才是笑的
    const v = [0.35, 0, -0.35].map((k) => at(o, 0.018 + Math.abs(k) * 0.055 * m, k > 0 ? -ma : k < 0 ? Math.PI + ma : -Math.PI / 2, 0.004));
    p.tube(v.map((q) => [q.x + 0.004, q.y, q.z]), 0.0062, mix(c, DARK, 0.75).getHex(), 6);
  }
  if (o.whisk) for (const s of [-1, 1]) for (let i = 0; i < (o.whisk.n ?? 1); i++) {
    const v = at(o, 0.05 + i * 0.025, s > 0 ? -0.5 : Math.PI + 0.5);
    const l = (o.whisk.l ?? 0.16) * (i ? 0.62 : 1);
    p.tube([[v.x, v.y, v.z], [v.x + l * 0.45, v.y - l * 0.3 * (i ? 1.6 : 1), v.z + s * l * 0.5], [v.x + l * (o.whisk.fwd ?? 0.35), v.y - l * (o.whisk.down ?? 0.9), v.z + s * l * 0.85]], o.whisk.r ?? 0.008, o.whisk.c ?? back, 8);
  }
  o.extra?.(kit);
  // 尾巴（分開，會擺）
  const t = parts();
  const tk = o.tailK ?? 1;
  const tp = TAILS[o.tail ?? 'fork'].map(([x, y]) => [x * tk, y * tk]);
  t.own(finGeo(tp, o.tailC ?? fin, o.tailTip ?? o.finTip ?? fin2, { fold: ['veil', 'flame', 'rag'].includes(o.tail) ? 0.018 : 0.004, thick: 0.014 }));
  o.tailExtra?.({ ...kit, p: t });
  return { body: p.done(), soft: o.soft ? kit.soft.done() : null, tail: t.done(), tailX: X1 * L + 0.02, tailY: wave(o, 1) };
}

// ---------- 小裝飾 ----------
const crown = (k, u = 0.17, col = 0xffd24a, s = 1) => {
  const v = k.at(u, Math.PI / 2);
  k.p.geo(new THREE.CylinderGeometry(0.052 * s, 0.045 * s, 0.03 * s, 14), col, v.x, v.y + 0.012 * s, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.p.geo(new THREE.ConeGeometry(0.016 * s, 0.055 * s, 5), col, v.x + Math.sin(a) * 0.046 * s, v.y + 0.05 * s, Math.cos(a) * 0.046 * s); k.p.ball(0.0105 * s, i % 2 ? 0xff5a7a : 0x6ad0ff, v.x + Math.sin(a) * 0.047 * s, v.y + 0.082 * s, Math.cos(a) * 0.047 * s); }
};
const leafTop = (k, u, col = 0x7cc05a, n = 2, s = 1) => {
  const v = k.at(u, Math.PI / 2, -0.004);
  k.p.tube([[v.x, v.y, 0], [v.x - 0.005, v.y + 0.035 * s, 0]], 0.007 * s, 0x6a8a3a, 2);
  for (let i = 0; i < n; i++) k.p.geo(new THREE.SphereGeometry(1, 10, 7).scale(0.05 * s, 0.009 * s, 0.026 * s).translate(0.045 * s, 0, 0).rotateZ(0.45).rotateY((i / n) * Math.PI * 2 + 0.5), col, v.x, v.y + 0.034 * s, 0);
};
const antlers = (k, u, col, s = 1) => { for (const d of [-1, 1]) { const v = k.at(u, Math.PI / 2 - d * 0.5, -0.004); k.p.tube([[v.x, v.y, v.z], [v.x - 0.05 * s, v.y + 0.09 * s, v.z + d * 0.035 * s], [v.x - 0.13 * s, v.y + 0.15 * s, v.z + d * 0.05 * s]], 0.0095 * s, col, 6); k.p.tube([[v.x - 0.045 * s, v.y + 0.08 * s, v.z + d * 0.03 * s], [v.x + 0.01 * s, v.y + 0.14 * s, v.z + d * 0.055 * s]], 0.0075 * s, col, 2); } };
const ridge = (k, u0, u1, n, h, c1, c2) => { for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * i) / (n - 1); const v = k.at(u, Math.PI / 2, -0.012); const q = Math.sin(((i + 0.8) / (n + 0.6)) * Math.PI); k.add(finGeo([[0.035, 0], [0.01, h * 0.55 * q], [-0.05, h * q], [-0.035, h * 0.4 * q], [-0.04, 0]], c1, c2), v.x, v.y, 0); } };
const stars = (k, n, col, r = 0.016, seed = 1) => { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; const u = 0.24 + hash(i, seed) * 0.66; const a = -0.3 + hash(seed, i) * 1.35; (i % 3 === 0 ? k.star : k.dot)(u, s > 0 ? a : Math.PI - a, i % 3 === 0 ? r * 1.7 : r * (0.45 + hash(i, 9) * 0.4), col); } };
const band = (y, y0, w) => Math.max(0, 1 - Math.abs(y - y0) / w);
const RB = [0xff7a8a, 0xffb060, 0xffe070, 0x8ae08a, 0x70c0ff, 0xb890ff];
const rainbow = (t) => { const x = ((t % 1) + 1) % 1 * 5.999; const i = Math.floor(x); return mix(RB[i], RB[(i + 1) % 6], x - i); };

/** 第幾種 → 樣子（跟 fishData.js 的順序一樣） */
const SPEC = {
  // 小溪哥：細長、銀藍、中間一條亮線
  0: (f) => ({ body: 'slim', dorsal: 'small', dorsalK: 1.2, paint: (q, u, y) => (Math.abs(y - 0.12) < 0.13 && u > 0.2 ? q.lerp(C(0x4f86b8), 0.6) : q), eyeR: 0.036 }),
  // 吳郭魚：高高的身體、直條紋、刺刺的背鰭
  1: (f) => ({ body: 'deep', dorsal: 'spiky', dorsalK: 1.15, dorsalU: 0.45, tail: 'fan', tailK: 0.85, paint: (q, u, y) => (u > 0.24 && Math.sin(u * 42) > 0.35 && y > -0.55 ? q.lerp(C(0x3c4434), 0.42) : q) }),
  // 香魚：腮後面一塊黃斑、鰭黃黃的
  2: (f) => ({ body: 'slim', dorsal: 'sail', dorsalK: 0.9, fin: 0xe8c05a, extra: (k) => { for (const s of [0.05, Math.PI - 0.05]) k.dot(0.27, s, 0.032, 0xffd23a, 0.3); k.ride([[0.045, 0], [-0.01, 0.06], [-0.05, 0.045], [-0.035, 0]], 0.82, 1, 0xff9a4a, 0xffc07a); } }),
  3: (f) => ({ body: 'carp', h: 1.12, dorsal: 'sail', scales: 0.42 }),
  // 錦鯉：白底紅斑、飄飄的鰭
  4: (f) => ({ body: 'carp', belly: f.color, back: f.color, dorsal: 'flow', dorsalK: 0.72, tail: 'fan', fin: 0xffffff, fin2: 0xffe0d0, whisk: { l: 0.1, c: 0xe8c8a0 }, paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.32 + 1, 6.2, 11) > 0.56 && y > -0.35 ? C(f.patch) : u < 0.12 && y > 0.55 ? C(f.patch) : q) }),
  // 櫻花鉤吻鮭：粉紅、身上一排深色橢圓、花瓣
  5: (f) => ({ body: 'trout', dorsal: 'tri', belly: 0xfff4f4, paint: (q, u, y) => { const s = Math.sin(u * 30); return u > 0.24 && u < 0.9 && s > 0.25 && Math.abs(y - 0.05) < 0.42 * Math.sqrt(Math.max(0, (s - 0.25) / 0.75)) ? q.lerp(C(0x8a4a78), 0.62) : q; }, extra: (k) => { for (const [u, a] of [[0.36, 0.95], [0.52, 1.0], [0.68, 0.9]]) for (const s of [a, Math.PI - a]) for (let i = 0; i < 5; i++) { const e = (i / 5) * 6.283; k.dot(u + Math.cos(e) * 0.017, s + Math.sin(e) * 0.1, 0.0115, 0xffffff, 0.4); } const v = k.at(0.01, -Math.PI / 2); k.p.ball(0.018, mix(f.color, 0xff6a8a, 0.4).getHex(), v.x + 0.012, v.y + 0.004, 0, 1.5, 0.8, 1); } }),
  // 月光魚：圓圓的、身上一個彎彎的月亮
  6: (f) => ({ body: 'round', dorsal: 'flow', dorsalK: 0.75, tail: 'veil', tailK: 0.72, fin: 0x8ac0ff, fin2: 0xf0faff, finTip: 0xffffff, extra: (k) => { for (const s of [0.18, Math.PI - 0.18]) { const v = k.at(0.46, s, 0.004); const m = new THREE.Shape(); m.absarc(0, 0, 0.085, 0.75, 5.53, false); m.absarc(0.05, 0, 0.066, 5.1, 1.18, true); const g = new THREE.ExtrudeGeometry(m, { depth: 0.012, bevelEnabled: false }); if (s > 1) g.rotateY(Math.PI); k.p.geo(g, 0xfff2a8, v.x, v.y, v.z); } stars(k, 8, 0xffffff, 0.013, 4); } }),
  // 黃金鯉魚王：金鱗片、皇冠、大鰭
  7: (f) => ({ body: 'carp', h: 1.08, dorsal: 'flow', dorsalK: 0.85, tail: 'veil', tailK: 0.75, back: mix(f.color, 0xd87a10, 0.5).getHex(), belly: 0xfff6c8, scales: 0.6, whisk: { l: 0.2, n: 2, c: mix(f.color, 0xffffff, 0.3).getHex(), down: 0.6 }, fin: mix(f.color, 0xff9a20, 0.5).getHex(), fin2: 0xfff0a0, extra: (k) => crown(k, 0.17, 0xffe27a, 1.15) }),
  // 竹葉魚：葉子的形狀和葉脈
  10: (f) => ({ body: 'slim', w: 0.75, h: 1.15, dorsal: 'round', dorsalK: 0.9, tail: 'leaf', fin: 0x6fb052, fin2: 0xcaf09a, paint: (q, u, y) => (Math.abs(y - 0.06) < 0.07 || (u > 0.2 && Math.abs(((u * 11 - Math.abs(y - 0.06) * 1.1) % 1 + 1) % 1 - 0.5) < 0.09) ? q.lerp(C(0x4f8a3c), 0.6) : q), extra: (k) => leafTop(k, 0.24, 0x8ad060, 2, 0.9) }),
  // 溪哥王：橘色肚子、藍綠直紋
  11: (f) => ({ body: 'slim', h: 1.15, dorsal: 'sail', dorsalK: 1, anal: 'flow', analK: 0.62, belly: f.patch, fin: f.patch, fin2: 0xffd8a0, paint: (q, u, y) => (u > 0.26 && Math.sin(u * 46) > 0.2 && y > -0.2 ? q.lerp(C(0x3a8a9a), 0.5) : q), extra: (k) => crown(k, 0.17, 0xffd24a, 0.7) }),
  // 螢光燈籠魚：頭上掛一盞小燈籠、肚子一排光點
  12: (f) => ({ body: 'round', h: 0.92, dorsal: 'round', tail: 'round', eyeR: 0.052, back: 0x8ac060, extra: (k) => { const v = k.at(0.2, Math.PI / 2); k.p.tube([[v.x, v.y, 0], [v.x + 0.05, v.y + 0.14, 0], [v.x + 0.16, v.y + 0.15, 0], [v.x + 0.185, v.y + 0.09, 0]], 0.009, 0x6a8a4a, 10); k.p.ball(0.045, 0xf6ffb0, v.x + 0.185, v.y + 0.045, 0, 1, 1.1, 1); for (const y of [0.09, 0.0]) k.p.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10), 0x7a9a4a, v.x + 0.185, v.y + y, 0); for (let i = 0; i < 6; i++) for (const s of [-0.75, Math.PI + 0.75]) k.dot(0.3 + i * 0.1, s, 0.014, 0xf0ff8a); } }),
  // 彩虹鱒：側面一道彩虹、背上小點點
  13: (f) => ({ body: 'trout', belly: 0xfaf4ff, paint: (q, u, y) => (Math.abs(y - 0.08) < 0.4 && u > 0.14 ? q.lerp(rainbow((y + 0.32) / 0.82), 0.85) : q), extra: (k) => { for (let i = 0; i < 26; i++) { const a = 0.75 + hash(i, 3) * 0.75; k.dot(0.24 + hash(i, 5) * 0.66, i % 2 ? a : Math.PI - a, 0.0085, 0x5a4a7a); } } }),
  // 星空鯉：深藍夜空、星星
  14: (f) => ({ body: 'carp', belly: mix(f.color, 0x8aa0ff, 0.4).getHex(), back: 0x141a48, dorsal: 'flow', dorsalK: 0.75, tail: 'fan', fin: 0x3a4aa0, fin2: 0xb8c8ff, whisk: { l: 0.1, c: 0x9fb8ff }, eyeRing: 0xdfe8ff, extra: (k) => stars(k, 26, 0xfff2b0, 0.017, 2) }),
  // 營火紅鯉：火焰一樣的顏色和尾巴
  15: (f) => ({ body: 'carp', belly: f.patch, dorsal: 'flow', dorsalK: 0.75, tail: 'flame', tailK: 0.85, fin: 0xff5a2a, fin2: 0xffe07a, scales: 0.35, whisk: { l: 0.1, c: 0xffd08a }, paint: (q, u, y) => (y < 0.35 + Math.sin(u * 24) * 0.32 - u * 0.2 ? q.lerp(C(0xffb84a), 0.6) : q) }),
  // 雪白龍鯉：龍角、長鬍鬚、冰晶背脊
  16: (f) => ({ body: 'carp', h: 0.94, belly: 0xffffff, back: mix(f.color, 0x9ac8f8, 0.55).getHex(), dorsal: null, tail: 'veil', tailK: 0.8, scales: 0.4, scaleC: 0xa8d0f8, fin: 0xb8dcff, fin2: 0xffffff, whisk: { l: 0.32, r: 0.009, c: 0xa8d0f8, fwd: 0.2, down: 0.45 }, extra: (k) => { antlers(k, 0.17, 0xbfe0ff, 1.15); ridge(k, 0.26, 0.9, 9, 0.13, 0xa8d4ff, 0xffffff); } }),
  // 石斑仔：一塊一塊斑、厚嘴唇
  17: (f) => ({ body: 'carp', h: 1.05, dorsal: 'spiky', tail: 'round', eyeA: 0.55, mouth: 1.5, paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 2), y * 0.4, 9, 5) > 0.55 ? q.lerp(C(f.patch), 0.75) : q) }),
  // 小蝦虎：頭大大、眼睛在上面、坐在石頭上的樣子
  18: (f) => ({ body: 'goby', dorsal: 'round', dorsalU: 0.36, tail: 'round', eyeA: 0.95, eyeU: 0.12, eyeR: 0.05, pec: 1.35, pecU: 0.3, paint: (q, u, y) => (blot(u, y * 0.4, 11, 8) > 0.6 && y > -0.3 ? q.lerp(C(0x7a5a3a), 0.6) : q), extra: (k) => { k.ride(DORSAL.round.map(([x, y]) => [x * 0.8, y * 0.75]), 0.62, 1, 0xb8a07a, 0xffe8b0); } }),
  // 泥鰍：細長彎彎的、嘴邊一圈鬍鬚
  19: (f) => ({ body: 'eel', wave: 0.055, waveN: 1.05, len: 1.08, dorsal: 'small', dorsalU: 0.58, tail: 'round', tailK: 0.62, pec: 0.6, eyeR: 0.026, eyeU: 0.09, eyeA: 0.5, whisk: { n: 3, l: 0.11, down: 0.7 }, paint: (q, u, y) => (blot(u, y * 0.3, 16, 3) > 0.62 && y > -0.2 ? q.lerp(C(0x3a3020), 0.6) : q) }),
  // 大肚魚：小小一隻、肚子圓滾滾
  20: (f) => ({ body: 'belly', dorsal: 'small', dorsalU: 0.55, tail: 'round', tailK: 0.95, eyeR: 0.055, eyeU: 0.14, belly: 0xf4f6ee }),
  21: (f) => ({ body: 'trout', h: 1.08, dorsal: 'tri', scales: 0.4, belly: 0xe8e4c8, finTip: 0xf2d27a, paint: (q, u, y) => (y > 0.55 ? q.lerp(C(0x2c3a46), 0.4) : q) }),
  // 鯰魚：扁扁大頭、長鬍鬚
  22: (f) => ({ body: 'cat', dorsal: 'small', dorsalU: 0.36, anal: 'sail', analK: 0.55, tail: 'round', eyeA: 0.8, eyeU: 0.1, eyeR: 0.032, mouth: 2.6, whisk: { n: 2, l: 0.3, r: 0.0095, fwd: 0.25, down: 0.35 }, belly: 0xe8e0cc }),
  // 七星鱧：長長的、人字花紋、尾巴一顆眼點
  23: (f) => ({ body: 'eel', h: 1.35, w: 1.35, dorsal: 'sail', dorsalK: 1.35, dorsalU: 0.52, anal: 'sail', analK: 0.85, analU: 0.66, tail: 'round', mouth: 1.7, paint: (q, u, y) => (u > 0.2 && Math.abs(((u * 9 + Math.abs(y) * 0.9) % 1) - 0.5) < 0.17 ? q.lerp(C(f.patch), 0.8) : q), extra: (k) => { for (let i = 0; i < 7; i++) for (const s of [0.32, Math.PI - 0.32]) k.dot(0.28 + i * 0.093, s, 0.0125, 0xe8f4d8); }, tailExtra: ({ p }) => { for (const s of [-1, 1]) p.ball(0.042, 0x1a1a14, -0.1, 0.02, s * 0.006, 1, 1, 0.25), p.ball(0.018, 0xffd080, -0.1, 0.02, s * 0.012, 1, 1, 0.3); } }),
  // 金魚：圓肚子、大紗裙尾巴、凸眼睛
  24: (f) => ({ body: 'round', len: 0.88, dorsal: 'flow', dorsalK: 0.72, anal: 'flow', analK: 0.5, tail: 'veil', tailK: 0.95, eyeR: 0.058, eyeRing: 0xffd8a0, scales: 0.35, fin: f.gf ? f.color : 0xff7a2a, fin2: f.gf ? mix(f.color, 0xffffff, 0.7).getHex() : 0xffe8c0, belly: f.gf ? mix(f.color, 0xffffff, 0.55).getHex() : 0xfff0d0, ...(f.spot ? { paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.4, 5.5, 4) > 0.52 && y > -0.35 ? C(f.spot) : q) } : {}), tailExtra: ({ add, p }) => { for (const s of [-1, 1]) p.own(finGeo(TAILS.veil.map(([x, y]) => [x * 0.75, y * 0.6 - 0.03]), f.gf ? f.color : 0xff8a3a, f.gf ? mix(f.color, 0xffffff, 0.75).getHex() : 0xfff0d0, { fold: 0.02 }).rotateY(s * 0.5)); } }),
  // 藍鰓太陽魚：圓盤身體、橘肚子、藍腮
  25: (f) => ({ body: 'deep', h: 1.05, dorsal: 'spiky', dorsalU: 0.46, tail: 'fan', tailK: 0.8, belly: f.patch, paint: (q, u, y) => (u < 0.24 && y < 0.15 && y > -0.75 ? q.lerp(C(Math.sin(y * 26) > 0 ? 0x4ad0ff : f.patch), 0.65) : u > 0.28 && Math.sin(u * 36) > 0.5 && y > -0.3 ? q.lerp(C(0x2c4a70), 0.4) : q), extra: (k) => { for (const s of [0.12, Math.PI - 0.12]) k.dot(0.265, s, 0.036, 0x16264a, 0.4); } }),
  26: (f) => ({ body: 'slim', h: 0.86, dorsal: 'small', dorsalU: 0.56, tail: 'fork', tailK: 0.9, belly: 0xffffff, back: 0x7a9ab8, scales: 0.35, scaleC: 0xb0c8dc, eyeR: 0.04, extra: (k) => { for (const [u, a] of [[0.35, 0.5], [0.55, 0.35], [0.74, 0.5]]) for (const s of [a, Math.PI - a]) k.star(u, s, 0.02, 0xffffff); } }),
  // 抹茶鯉：頭上奶泡、小茶葉
  27: (f) => ({ body: 'carp', dorsal: 'sail', tail: 'fan', scales: 0.3, belly: 0xe8f2c8, whisk: { l: 0.09, c: 0xd8e8b0 }, extra: (k) => { for (let i = 0; i < 13; i++) { const u = 0.09 + (i % 5) * 0.048; const a = Math.PI / 2 + ((i % 3) - 1) * 0.5; k.dot(u, a, 0.034, i % 2 ? 0xffffff : 0xfaf6e4, 0.62); } leafTop(k, 0.17, 0x5f9a3a, 2, 1); } }),
  // 鱸魚：大嘴巴、側面一排深色斑
  28: (f) => ({ body: 'trout', h: 1.1, dorsal: 'spiky', dorsalU: 0.36, tail: 'fan', mouth: 2.4, belly: 0xf2f0dc, paint: (q, u, y) => (Math.abs(y - 0.1) < 0.16 + blot(u, 1, 13, 6) * 0.22 && u > 0.18 ? q.lerp(C(0x2e3c26), 0.6) : q), extra: (k) => { k.ride(DORSAL.round.map(([x, y]) => [x * 0.8, y * 0.95]), 0.66, 1, k.back, 0xc8d0a8); } }),
  // 鱘龍魚：長鼻子、背上一排骨板、像鯊魚的尾巴
  29: (f) => ({ body: 'long', len: 1.05, h: 1.15, w: 1.1, dorsal: 'tri', dorsalK: 0.7, dorsalU: 0.82, tail: 'shark', tailK: 0.85, eyeU: 0.12, eyeR: 0.027, mouth: null, belly: 0xf4f0e4, whisk: { n: 2, l: 0.09, fwd: 0.05, down: 1 }, extra: (k) => { const v = k.at(0.02, 0); k.p.geo(new THREE.ConeGeometry(0.05, 0.17, 10).rotateZ(-Math.PI / 2).scale(1, 0.55, 1), f.color, v.x + 0.06, v.y + 0.012, 0); for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.066; const w = k.at(u, Math.PI / 2); k.p.geo(new THREE.ConeGeometry(0.026, 0.045, 4), 0xd8d4c4, w.x, w.y + 0.012, 0); for (const s of [0.12, Math.PI - 0.12]) k.dot(u + 0.02, s, 0.0165, 0xd8d4c4, 0.7); } } }),
  // 河豚寶寶：圓球、小刺、白肚子
  30: (f) => ({ body: 'ball', len: 0.8, dorsal: 'small', dorsalU: 0.76, dorsalK: 0.9, anal: 'small', analK: 0.8, analU: 0.78, tail: 'round', tailK: 0.6, pec: 0.9, pecU: 0.42, eyeR: 0.062, eyeU: 0.16, eyeA: 0.42, belly: 0xffffff, paint: (q, u, y, z) => (y > 0.25 && blot(u + (z > 0 ? 0 : 3), y * 0.6, 8, 4) > 0.58 ? q.lerp(C(f.patch), 0.75) : q), extra: (k) => { for (let i = 0; i < 46; i++) { const u = 0.2 + hash(i, 1) * 0.62; const a = i * 2.4; if (u < 0.32 && Math.cos(a) * Math.cos(a) > 0.4 && Math.sin(a) < 0.75) continue; const v = k.at(u, a, 0); const n = v.clone().sub(k.at(u, a, -0.1)).normalize(); n.x = (0.45 - u) * 0.9; n.normalize(); k.p.geo(new THREE.ConeGeometry(0.0115, 0.055, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)), Math.sin(a) > 0 ? 0xe8c870 : 0xfff6dc, v.x + n.x * 0.02, v.y + n.y * 0.02, v.z + n.z * 0.02); } } }),
  // 薄荷鯉：巧克力碎片、薄荷葉
  31: (f) => ({ body: 'carp', dorsal: 'sail', tail: 'fan', belly: 0xf4fff8, whisk: { l: 0.09, c: 0x8ad8b8 }, extra: (k) => { for (let i = 0; i < 22; i++) { const u = 0.26 + hash(i, 7) * 0.6; const a = -0.35 + hash(7, i) * 1.5; k.dot(u, i % 2 ? a : Math.PI - a, 0.0135 + hash(i, 2) * 0.007, 0x5a3a2a, 0.5); } leafTop(k, 0.17, 0x4ac08a, 2, 1.05); } }),
  // 櫻桃燈魚：小小紅紅、頭上櫻桃梗
  32: (f) => ({ body: 'round', len: 0.9, dorsal: 'round', tail: 'round', eyeR: 0.06, belly: 0xffc0c8, back: 0xc81e40, extra: (k) => { const v = k.at(0.34, Math.PI / 2, -0.004); k.p.tube([[v.x, v.y, 0], [v.x - 0.03, v.y + 0.1, 0], [v.x - 0.11, v.y + 0.18, 0]], 0.0095, 0x7a9a3a, 8); k.p.geo(new THREE.SphereGeometry(1, 10, 7).scale(0.075, 0.011, 0.036).rotateZ(0.35), 0x6fbf4a, v.x - 0.045, v.y + 0.19, 0); for (const s of [0.75, Math.PI - 0.75]) k.dot(0.4, s, 0.026, 0xffffff, 0.35); } }),
  // 栗子鯽：栗子的顏色，下半截淺色、頭上一點尖尖
  33: (f) => ({ body: 'round', len: 0.92, h: 0.95, dorsal: 'round', tail: 'fan', tailK: 0.8, back: 0x6a3a1c, belly: 0xf0d8a8, paint: (q, u, y) => (y < -0.32 ? C(0xf0d8a8).lerp(C(0xd8b478), hash(Math.floor(u * 30), 1) * 0.5) : y > 0.2 ? q.lerp(C(0xffd8a0), band(y, 0.55, 0.32) * band(u, 0.4, 0.16) * 0.6) : q), extra: (k) => { const v = k.at(0.42, Math.PI / 2, -0.01); k.p.geo(new THREE.ConeGeometry(0.03, 0.075, 7), 0x8a5a30, v.x, v.y + 0.145, 0); } }),
  // 晚霞鯉：橘色到紫色漸層
  34: (f) => ({ body: 'carp', dorsal: 'flow', dorsalK: 0.72, tail: 'veil', tailK: 0.7, fin: f.patch, fin2: 0xffd0e0, whisk: { l: 0.09, c: 0xffc8a0 }, scales: 0.22, belly: 0xffe0a8, paint: (q, u, y) => q.lerp(C(f.patch), st(0.3, 0.95, u + y * 0.12) * 0.9), extra: (k) => { for (const s of [0.35, Math.PI - 0.35]) k.dot(0.42, s, 0.062, 0xfff0a0, 0.25); } }),
  // 蜂蜜鱒：頭上淋蜂蜜、蜂窩紋
  35: (f) => ({ body: 'trout', h: 1.08, belly: 0xfff4d0, back: 0xe08a1c, paint: (q, u, y, z, a) => { const x = u * 13; const w = a * 3.1; const r = Math.round(w); const xx = x + (r % 2 ? 0.5 : 0); const d = Math.max(Math.abs(xx - Math.round(xx)) * 1.6, Math.abs(w - r) * 1.5); return u > 0.32 && u < 0.92 && d > 0.62 && y > -0.6 ? q.lerp(C(0xd87a18), 0.55) : q; }, extra: (k) => { for (let i = 0; i < 15; i++) { const u = 0.12 + (i % 5) * 0.052; const a = Math.PI / 2 + ((i % 3) - 1) * 0.62; k.dot(u, a, 0.034, 0xffb01e, 0.5); } for (const [u, l] of [[0.17, 0.5], [0.24, 0.85], [0.31, 0.45]]) for (const s of [-1, 1]) k.tube([0, 0.5, 1].map((t) => { const a = Math.PI / 2 - s * (0.7 + l * t * 0.9); const v = k.at(u, a, 0.006); return [v.x, v.y, v.z]; }), 0.017, 0xffb01e, 5); } }),
  // 森林鱷雀鱔：長嘴巴、牙齒、像小恐龍
  36: (f) => ({ body: 'long', len: 1.05, h: 1.1, dorsal: 'tri', dorsalK: 0.75, dorsalU: 0.84, anal: 'tri', analK: 0.6, analU: 0.84, tail: 'round', eyeU: 0.08, eyeR: 0.03, eyeA: 0.55, mouth: null, belly: 0xe8e8c8, scales: 0.5, extra: (k) => { const v = k.at(0.03, 0); for (const [y, s] of [[0.02, 1], [-0.018, -1]]) k.p.geo(new THREE.CapsuleGeometry(0.03, 0.2, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.55, 1), s > 0 ? f.color : 0xd8d8b0, v.x + 0.09, v.y + y, 0); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.p.geo(new THREE.ConeGeometry(0.0075, 0.022, 4).rotateX(i % 2 ? Math.PI : 0), 0xffffff, v.x + 0.03 + i * 0.028, v.y + 0.001, s * 0.026); for (let i = 0; i < 18; i++) { const a = 0.35 + hash(i, 4) * 0.9; k.dot(0.24 + hash(i, 8) * 0.68, i % 2 ? a : Math.PI - a, 0.0145, 0x3f4a2c); } ridge(k, 0.18, 0.7, 8, 0.055, 0x8a9a5a, 0xc8d890); } }),
  // 雲朵魚：一團一團軟綿綿
  37: (f) => ({ body: 'round', dorsal: null, anal: null, tail: 'round', tailK: 0.01, pec: 0.9, belly: 0xdfeeff, back: f.color, fin: 0xe8f4ff, fin2: 0xffffff, eyeR: 0.05, extra: (k) => { for (const [u, a, r] of [[0.28, 1.57, 0.1], [0.44, 1.35, 0.12], [0.6, 1.7, 0.11], [0.76, 1.5, 0.085], [0.4, 0.55, 0.085], [0.58, 0.3, 0.09], [0.4, 2.6, 0.085], [0.58, 2.85, 0.09], [0.5, -0.75, 0.085], [0.5, 3.9, 0.085], [0.7, -0.5, 0.07], [0.7, 3.65, 0.07], [0.32, -1.3, 0.075], [0.6, -1.57, 0.085]]) { const v = k.at(u, a, -r * 0.35); k.p.ball(r, Math.sin(a) < -0.3 ? mix(f.color, 0xc8dcf4, 0.6).getHex() : f.color, v.x, v.y, v.z); } }, tailExtra: ({ p }) => { for (const [x, y, r] of [[-0.05, 0, 0.055], [-0.12, 0.07, 0.07], [-0.12, -0.07, 0.07], [-0.19, 0.12, 0.05], [-0.19, -0.12, 0.05], [-0.16, 0, 0.055]]) p.ball(r, 0xffffff, x, y, 0, 1, 1, 0.7); } }),
  // 極光魚：綠到紫的光帶、長長的紗鰭
  38: (f) => ({ body: 'trout', dorsal: 'flow', dorsalK: 0.95, anal: 'flow', analK: 0.7, tail: 'veil', tailK: 0.85, fin: 0x5ad8c8, fin2: 0xc8a0ff, belly: 0xe0fff4, paint: (q, u, y) => { const s = Math.sin(u * 13 + y * 3.2) * 0.5 + 0.5; return q.lerp(mix(0x6affc0, 0xa07aff, st(0.1, 0.9, u + s * 0.35)), 0.75); }, extra: (k) => stars(k, 10, 0xffffff, 0.012, 6) }),
  // 琥珀鯰：像琥珀，裡面有小泡泡和葉子
  39: (f) => ({ body: 'cat', h: 1.1, dorsal: 'round', dorsalU: 0.38, dorsalK: 0.8, anal: 'sail', analK: 0.55, tail: 'fan', tailK: 0.85, eyeA: 0.8, eyeU: 0.1, eyeR: 0.035, mouth: 2.6, whisk: { n: 2, l: 0.28, r: 0.0095, fwd: 0.25, down: 0.35, c: 0xffd890 }, belly: 0xffe8b0, back: 0xb0641c, extra: (k) => { for (let i = 0; i < 12; i++) { const a = 0.1 + hash(i, 6) * 0.9; k.dot(0.26 + hash(i, 3) * 0.5, i % 2 ? a : Math.PI - a, 0.011 + hash(i, 1) * 0.013, 0xfff0b8, 0.5); } for (const s of [0.45, Math.PI - 0.45]) { const v = k.at(0.48, s, 0.004); k.p.geo(new THREE.SphereGeometry(1, 10, 6).scale(0.05, 0.022, 0.006).rotateZ(0.5), 0x8a5a20, v.x, v.y, v.z); } } }),
  // 熊貓魚：黑耳朵、黑眼圈、黑鰭
  40: (f) => ({ body: 'round', dorsal: 'round', tail: 'round', belly: 0xffffff, back: f.color, fin: f.patch, fin2: mix(f.patch, 0xffffff, 0.15).getHex(), eyeR: 0.042, eyeA: 0.3, eyeU: 0.15, eyeRing: 0xffffff, paint: (q, u, y, z, a) => { const e = Math.min(Math.hypot((u - 0.155) * 1.15, (a - 0.3) * 0.21), Math.hypot((u - 0.155) * 1.15, (a - Math.PI + 0.3) * 0.21)); return e < 0.088 ? C(f.patch) : u > 0.52 && u < 0.7 ? C(f.patch) : q; }, extra: (k) => { for (const s of [-1, 1]) { const v = k.at(0.17, Math.PI / 2 - s * 0.72, 0.012); k.p.ball(0.058, f.patch, v.x, v.y, v.z, 0.7, 1, 1); } } }),
  // 松果魚：一片一片鱗片像松果
  41: (f) => ({ body: 'round', h: 0.95, dorsal: null, anal: null, tail: 'fan', tailK: 0.75, eyeR: 0.05, eyeU: 0.12, back: 0x6a4220, belly: 0xe0b070, extra: (k) => { for (let r = 0; r < 8; r++) { const u = 0.29 + r * 0.088; const n = 11; for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2; const v = k.at(u, a, 0.004); const n3 = new THREE.Vector3(0, Math.sin(a), Math.cos(a)); const g = new THREE.SphereGeometry(1, 6, 4).scale(0.062, 0.052, 0.016).rotateY(-0.35); g.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -a)); k.p.geo(g, r % 2 ? f.patch : mix(f.patch, f.color, 0.45).getHex(), v.x, v.y + n3.y * 0.006, v.z + n3.z * 0.006); } } leafTop(k, 0.2, 0x5f9a4a, 2, 0.95); } }),
  // 銀河鯨鯉：鯨魚一樣的大身體、整片銀河
  42: (f) => ({ body: 'whale', dorsal: 'small', dorsalU: 0.66, dorsalK: 1.1, anal: null, tail: 'moon', tailK: 0.95, pec: 1.35, pecU: 0.34, eyeR: 0.034, eyeA: 0.05, eyeU: 0.17, eyeRing: 0xd8d0ff, belly: 0x8a7ad8, fin: 0x3a3a90, fin2: 0xc8a0ff, paint: (q, u, y, z) => q.lerp(C(0xc88aff), Math.max(0, blot(u + (z > 0 ? 0 : 4), y * 0.4, 5, 3) - 0.45) * 1.7 * band(y, 0.25, 0.9)), extra: (k) => { stars(k, 34, 0xfff6d0, 0.015, 7); for (const s of [0.3, Math.PI - 0.3]) for (let i = 0; i < 20; i++) { const e = i * 0.5; const r = 0.012 + i * 0.0042; k.dot(0.47 + Math.cos(e) * r * 1.1, s + Math.sin(e) * r * 4.2, 0.0075, i % 3 ? 0xe8d0ff : 0xffffff); } } }),
  // 鳳凰鯉：頭上羽冠、長長的羽毛尾巴
  43: (f) => ({ body: 'carp', h: 0.92, dorsal: 'flow', dorsalK: 0.95, anal: 'flow', analK: 0.7, tail: 'flame', tailK: 0.9, belly: 0xffe08a, back: 0xc81e1e, fin: 0xff6a20, fin2: 0xffe88a, scales: 0.4, scaleC: 0xffc040, whisk: { l: 0.12, c: 0xffd060 }, extra: (k) => { const v = k.at(0.19, Math.PI / 2, -0.004); for (const [d, l] of [[0, 0.19], [-1, 0.15], [1, 0.15]]) k.p.tube([[v.x, v.y, d * 0.012], [v.x - 0.05, v.y + l * 0.62, d * 0.03], [v.x - 0.13, v.y + l, d * 0.045]], 0.0085, 0xffb030, 7), k.p.ball(0.021, d ? 0xff5a3a : 0x5ad0ff, v.x - 0.135, v.y + l, d * 0.046); }, tailExtra: ({ p }) => { for (const [y, l, c] of [[0.1, 0.62, 0xff8a2a], [0, 0.74, 0xffd050], [-0.1, 0.62, 0xff5a30]]) { p.tube([[-0.05, y * 0.4, 0], [-l * 0.55, y * 1.6, 0.02], [-l, y * 2.1 - 0.03, 0]], 0.0115, c, 10); p.ball(0.036, c, -l, y * 2.1 - 0.03, 0, 1.4, 1, 0.4); p.ball(0.017, 0x4ac8ff, -l, y * 2.1 - 0.03, 0, 1.2, 1, 1); } } }),
  // 彩虹獨角魚：獨角、彩虹鬃毛
  44: (f) => ({ body: 'carp', belly: 0xffffff, dorsal: null, tail: 'veil', tailK: 0.75, fin: 0xffc0e8, fin2: 0xc0e8ff, eyeR: 0.046, extra: (k) => { const v = k.at(0.13, Math.PI / 2, -0.01); const g = new THREE.ConeGeometry(0.024, 0.21, 9).translate(0, 0.1, 0).rotateZ(-0.7); k.p.geo(g, 0xffe8a0, v.x, v.y, 0); for (let i = 0; i < 4; i++) { const t = 0.02 + i * 0.042; const r = 0.024 * (1 - t / 0.21) + 0.001; k.p.geo(new THREE.TorusGeometry(r, 0.0042, 5, 12).rotateX(Math.PI / 2 + 0.3).translate(0, t, 0).rotateZ(-0.7), 0xffc040, v.x, v.y, 0); } for (let i = 0; i < 11; i++) { const u = 0.2 + i * 0.062; const w = k.at(u, Math.PI / 2, 0); k.p.ball(0.05 - i * 0.0016, RB[i % 6], w.x, w.y + 0.012, 0, 1.05, 1, 0.75); } stars(k, 6, 0xffffff, 0.014, 5); }, tailExtra: ({ p }) => { for (let i = 0; i < 4; i++) p.tube([[-0.02, 0.03 - i * 0.02, 0.012], [-0.17, 0.14 - i * 0.09, 0.02], [-0.3, 0.2 - i * 0.13, 0.012]], 0.009, RB[i + 1], 6); } }),
  // 🐉 遠古湖神鯨：大鯨魚、水晶角、發光古紋
  47: (f) => ({ body: 'whale', h: 1.05, dorsal: null, anal: null, tail: 'moon', tailK: 1.1, pec: 1.6, pecU: 0.33, eyeR: 0.032, eyeA: 0.05, eyeU: 0.18, eyeRing: 0xbff0ff, belly: 0xc8ecf8, fin: 0x3a6a94, fin2: 0x9ae4ff, blush: 0x7ad8ff, extra: (k) => { for (const [u, h, r] of [[0.16, 0.13, 0.026], [0.24, 0.2, 0.034], [0.33, 0.15, 0.028], [0.45, 0.1, 0.022], [0.56, 0.075, 0.018]]) { const v = k.at(u, Math.PI / 2, -0.01); k.p.geo(new THREE.ConeGeometry(r, h, 5).translate(0, h * 0.42, 0).rotateZ(0.3), 0x9af0ff, v.x, v.y, 0); } for (const s of [1, -1]) { const A = (a) => (s > 0 ? a : Math.PI - a); for (let i = 0; i < 16; i++) k.dot(0.27 + i * 0.038, A(0.35 + Math.sin(i * 0.8) * 0.17), 0.0105, 0x8af4ff); for (let i = 0; i < 12; i++) { const e = i * 0.62; k.dot(0.4 + Math.cos(e) * 0.004 * i, A(-0.08 + Math.sin(e) * 0.02 * i), 0.009, 0xd8fbff); } } for (let i = 0; i < 7; i++) k.tube([0.15, 0.32, 0.5].map((u) => { const v = k.at(u, -Math.PI / 2 + (i - 3) * 0.2, 0.002); return [v.x, v.y, v.z]; }), 0.0045, 0x8ab8d0, 6); } }),
  // 🐉 熔岩火龍魚：龍角、火焰背脊、岩漿裂紋
  48: (f) => ({ body: 'carp', h: 0.95, dorsal: null, anal: 'flow', analK: 0.6, tail: 'flame', tailK: 1.05, belly: 0xffc040, back: 0x7a1c10, fin: 0xff4a1a, fin2: 0xffe070, whisk: { l: 0.3, n: 2, r: 0.0095, c: 0xffc040, fwd: 0.2, down: 0.4 }, paint: (q, u, y, z) => { const b = blot(u + (z > 0 ? 0 : 5), y * 0.45, 8, 2); return Math.abs(b - 0.5) < 0.065 && y > -0.35 ? C(0xffe060) : y > 0.1 && b > 0.5 ? q.lerp(C(0x4a1410), 0.5) : q; }, extra: (k) => { antlers(k, 0.17, 0xffd060, 1.3); ridge(k, 0.24, 0.94, 10, 0.19, 0xff5a1a, 0xffe880); } }),
  // 🐉 星河龍王：長長彎彎的龍、星星、皇冠
  49: (f) => ({ hold: { x: 0, y: 0.1, z: 0 }, body: 'long', len: 1.12, wave: 0.085, waveN: 1.1, h: 1.35, w: 1.25, seg: 40, dorsal: null, anal: null, tail: 'flame', tailK: 0.85, eyeU: 0.1, eyeR: 0.034, eyeRing: 0xfff0b0, belly: 0xc8a8f0, back: 0x140e40, fin: 0x5a48c0, fin2: 0xffe8a0, scales: 0.4, scaleC: 0x8a78e8, whisk: { l: 0.34, n: 2, r: 0.0095, c: 0xffe28a, fwd: 0.25, down: 0.4 }, extra: (k) => { antlers(k, 0.13, 0xffe28a, 1.35); ridge(k, 0.17, 0.95, 13, 0.11, 0x8a6af0, 0xffe8a0); stars(k, 30, 0xfff2b0, 0.0145, 3); for (const u of [0.3, 0.68]) for (const s of [-1, 1]) { const v = k.at(u, s > 0 ? -0.8 : Math.PI + 0.8); k.p.tube([[v.x, v.y, v.z], [v.x + 0.05, v.y - 0.06, v.z + s * 0.05], [v.x + 0.02, v.y - 0.12, v.z + s * 0.05]], 0.017, f.color, 5); for (const d of [-1, 0, 1]) k.p.tube([[v.x + 0.02, v.y - 0.12, v.z + s * 0.05], [v.x + 0.055, v.y - 0.135, v.z + s * 0.05 + d * 0.025]], 0.0075, 0xffe28a, 2); } } }),
  // 🐉 流星劍魚王：長長的劍、流星尾巴
  50: (f) => ({ body: 'trout', h: 1.05, dorsal: 'sail', dorsalK: 1.5, dorsalU: 0.34, tail: 'moon', tailK: 1.05, mouth: null, back: 0x4a78c8, belly: 0xffffff, fin: 0x5a8ae0, fin2: 0xdff0ff, eyeR: 0.036, extra: (k) => { const v = k.at(0.01, 0); k.p.geo(new THREE.ConeGeometry(0.026, 0.42, 8).rotateZ(-Math.PI / 2), 0xffe8a0, v.x + 0.2, v.y + 0.02, 0); crown(k, 0.17, 0xffe27a, 0.8); for (const s of [0.2, Math.PI - 0.2]) { k.star(0.34, s, 0.05, 0xfff2a0); for (let i = 0; i < 9; i++) k.dot(0.41 + i * 0.05, s + (s < 1 ? 1 : -1) * (Math.sin(i * 1.3) * 0.1), 0.017 - i * 0.0013, i % 2 ? 0xffffff : 0xfff2a0); } } }),
  // 🐉 螢光幽靈魚王：半透明、破破的飄尾巴
  51: (f) => ({ body: 'round', h: 0.95, op: 0.82, dorsal: 'flow', dorsalK: 0.8, anal: 'flow', analK: 0.7, tail: 'rag', tailK: 1.15, eyeR: 0.058, belly: 0xffffff, back: 0x9af0d8, fin: 0x9af4dc, fin2: 0xffffff, blush: 0x8affd0, whisk: { l: 0.2, c: 0xa8ffe0 }, extra: (k) => { crown(k, 0.2, 0xd8fff0, 0.9); for (const s of [-1, 1]) { const v = k.at(0.05, -Math.PI / 2); k.p.ball(0.02, 0x2a4a48, v.x + 0.012, v.y + 0.028, 0, 0.6, 1.2, 1); void s; } stars(k, 8, 0xeafff8, 0.012, 9); } }),
  // 🍁 楓葉魚
  52: (f) => ({ body: 'carp', belly: f.patch, dorsal: 'spiky', dorsalK: 0.95, tail: 'flame', tailK: 0.8, fin: f.fin, fin2: f.patch, paint: (q, u, y) => (Math.abs(y - 0.05) < 0.05 || (u > 0.24 && Math.abs(((u * 9 - Math.abs(y) * 0.9) % 1 + 1) % 1 - 0.5) < 0.07) ? q.lerp(C(0xa83a14), 0.55) : q), extra: (k) => { const v = k.at(0.2, Math.PI / 2, 0); const s = new THREE.Shape(); const P = [[0, -0.07], [0.012, -0.02], [0.065, -0.035], [0.05, 0.0], [0.085, 0.03], [0.04, 0.035], [0.035, 0.07], [0.015, 0.05], [0, 0.1], [-0.015, 0.05], [-0.035, 0.07], [-0.04, 0.035], [-0.085, 0.03], [-0.05, 0], [-0.065, -0.035], [-0.012, -0.02]]; P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); k.p.geo(new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }).rotateY(0.5).rotateZ(0.35), 0xffb347, v.x - 0.01, v.y + 0.06, 0); } }),
  // ❄️ 雪花魚
  53: (f) => ({ body: 'round', h: 0.92, dorsal: 'round', tail: 'fan', tailK: 0.85, belly: 0xffffff, back: 0x9ac8f0, fin: 0xa8d8ff, fin2: 0xffffff, eyeR: 0.05, extra: (k) => { for (const [u, s0, r] of [[0.44, 0.3, 0.075], [0.7, 0.45, 0.045]]) for (const s of [s0, Math.PI - s0]) for (let i = 0; i < 6; i++) { const e = (i / 6) * Math.PI * 2; for (let j = 1; j <= 4; j++) k.dot(u + Math.cos(e) * r * j * 0.25 * 1.1, s + Math.sin(e) * r * j * 0.25 * 4.3, 0.0092, 0x6ab0f0, 0.6); } } }),
  // 🎄 聖誕紅鰭魚：綠身體、紅鰭、白毛邊、小聖誕帽
  54: (f) => ({ body: 'carp', belly: 0xffffff, dorsal: 'sail', tail: 'fan', fin: f.fin, fin2: 0xffffff, paint: (q, u, y) => (u > 0.3 && Math.sin((u + y * 0.12) * 40) > 0.45 && y > -0.4 ? C(0xffffff).lerp(q, 0.15) : q), extra: (k) => { const v = k.at(0.17, Math.PI / 2, -0.004); k.p.geo(new THREE.TorusGeometry(0.052, 0.017, 7, 16).rotateX(Math.PI / 2), 0xffffff, v.x, v.y + 0.012, 0); k.p.geo(new THREE.ConeGeometry(0.05, 0.13, 12).translate(0, 0.065, 0).rotateZ(0.35), 0xe23a3a, v.x, v.y + 0.012, 0); k.p.ball(0.024, 0xffffff, v.x - 0.045, v.y + 0.138, 0); } }),
  // 🦈 大白鯊：流線身體、大白肚子、腮裂、尖牙（笑笑的）
  55: (f) => ({ hold: { x: 0, y: 0.08, z: 0 }, body: 'whale', h: 0.82, w: 0.82, dorsal: null, anal: null, tail: 'moon', tailK: 1.15, pec: 0, eyeR: 0.03, eyeA: 0.3, eyeU: 0.14, mouth: null, belly: 0xffffff, back: mix(f.color, 0x30405a, 0.45).getHex(), fin: f.fin, fin2: mix(f.fin, 0xffffff, 0.25).getHex(), paint: (q, u, y) => (y > 0.02 ? mix(f.color, 0x44546c, st(0.1, 1, y) * 0.6) : y < -0.1 ? C(0xffffff) : q), extra: (k) => { k.fin([[0.13, 0], [0.04, 0.17], [-0.06, 0.25], [-0.055, 0.1], [-0.1, 0]], 0.42, Math.PI / 2); k.fin([[0.04, 0], [0, 0.05], [-0.035, 0.05], [-0.04, 0]], 0.82, Math.PI / 2); for (const s of [-1, 1]) { const v = k.at(0.36, s > 0 ? -0.35 : Math.PI + 0.35, -0.01); k.add(finGeo([[0.05, 0], [-0.08, -0.1], [-0.22, -0.2], [-0.16, -0.06], [-0.08, 0]], f.fin, 0xd8e0ea), v.x, v.y, v.z, -s * 0.75); for (let i = 0; i < 4; i++) { const g = [0.34, 0.1, -0.14].map((a) => { const w = k.at(0.27 + i * 0.022, s > 0 ? a : Math.PI - a, 0.002); return [w.x, w.y, w.z]; }); k.p.tube(g, 0.0045, 0x4a5a70, 4); } } const m = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8 - 0.5) * 2.3; const w = k.at(0.075 + Math.abs(i / 8 - 0.5) * 0.09, a, 0.002); m.push([w.x, w.y, w.z]); } k.p.tube(m, 0.0075, 0x8a3a4a, 14); for (let i = 1; i < 8; i++) k.p.geo(new THREE.ConeGeometry(0.0105, 0.026, 4).rotateX(Math.PI), 0xffffff, m[i][0] + 0.003, m[i][1] - 0.008, m[i][2]); const n = k.at(0.01, 0); k.p.ball(0.062, mix(f.color, 0x44546c, 0.35).getHex(), n.x - 0.045, n.y + 0.03, 0, 1.45, 0.8, 1.25); } }),
  // 翻車魚：大圓盤、上下兩片長鰭、荷葉邊的小尾巴
  56: (f) => ({ soft: true, body: 'ball', len: 0.86, h: 0.98, w: 0.42, dorsal: null, anal: null, tail: 'round', tailK: 0.01, pec: 0.8, pecU: 0.44, eyeR: 0.042, eyeU: 0.17, eyeA: 0.35, belly: 0xf4f8fa, fin: f.fin, fin2: mix(f.fin, 0xffffff, 0.4).getHex(), paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.6, 8, 5) > 0.62 ? q.lerp(C(0xffffff), 0.45) : q), extra: (k) => { for (const s of [1, -1]) { const v = k.at(0.76, (s * Math.PI) / 2, -0.012); (s > 0 ? k.p : k.soft).own(finGeo([[0.08, -0.03 * s], [0.03, 0.2 * s], [-0.05, 0.42 * s], [-0.1, 0.38 * s], [-0.09, 0.18 * s], [-0.06, -0.1 * s]], k.fin1, k.fin2).translate(v.x, v.y, 0)); } }, tailExtra: ({ p }) => { for (let i = 0; i < 7; i++) p.ball(0.052, i % 2 ? f.fin : f.color, 0.03 - Math.cos((i - 3) * 0.42) * 0.03, (i - 3) * 0.064, 0, 0.95, 1, 0.42); } }),
  // 皇帶魚：長長的銀帶子、紅色的冠和飄帶
  57: (f) => ({ body: 'eel', len: 1.18, h: 1.05, w: 0.55, wave: 0.045, waveN: 1.3, seg: 38, dorsal: null, anal: null, tail: 'flame', tailK: 0.4, pec: 0.45, eyeR: 0.034, eyeU: 0.07, belly: 0xffffff, fin: f.fin, fin2: 0xffa08a, paint: (q, u, y) => (Math.sin(u * 60) > 0.72 && Math.abs(y) < 0.7 ? q.lerp(C(0x7a9ac0), 0.4) : q), extra: (k) => { ridge(k, 0.1, 0.98, 22, 0.085, f.fin, 0xff9a80); const v = k.at(0.075, Math.PI / 2); for (let i = 0; i < 5; i++) k.p.tube([[v.x - i * 0.014, v.y - 0.01, 0], [v.x + 0.02 - i * 0.035, v.y + 0.15 - i * 0.012, (i % 2 ? 1 : -1) * 0.015], [v.x - 0.05 - i * 0.055, v.y + 0.24 - i * 0.024, 0]], 0.0075, f.fin, 8), k.p.ball(0.015, 0xff8a70, v.x - 0.05 - i * 0.055, v.y + 0.24 - i * 0.024, 0); for (const s of [-1, 1]) { const w = k.at(0.17, s > 0 ? -1.1 : Math.PI + 1.1); k.p.tube([[w.x, w.y, w.z], [w.x - 0.05, w.y - 0.12, w.z + s * 0.03], [w.x - 0.16, w.y - 0.19, w.z + s * 0.04]], 0.0055, f.fin, 8); k.p.ball(0.018, f.fin, w.x - 0.165, w.y - 0.195, w.z + s * 0.04, 1.5, 1, 0.6); } } }),
  // 鬼頭刀：高額頭、藍綠黃漸層、一整條背鰭
  58: (f) => ({ body: 'trout', h: 1.1, dorsal: null, anal: 'sail', analK: 0.55, tail: 'moon', tailK: 1.05, belly: f.patch, back: 0x1a7a9a, fin: f.fin, fin2: 0x8ad8ff, eyeU: 0.16, eyeR: 0.034, bump: (u, a) => (Math.sin(a) > 0 ? Math.sin(a) * 0.075 * Math.exp(-(((u - 0.09) / 0.09) ** 2)) : 0), paint: (q, u, y) => (y < 0.2 && u > 0.2 ? q.lerp(C(f.patch), st(0.2, -0.4, y) * 0.7) : q), extra: (k) => { ridge(k, 0.16, 0.93, 13, 0.13, f.fin, 0x5ac0ff); for (let i = 0; i < 20; i++) { const a = -0.55 + hash(i, 4) * 0.8; k.dot(0.24 + hash(i, 9) * 0.62, i % 2 ? a : Math.PI - a, 0.011, 0x2a6ad0); } } }),
  // 🔥 火光魚
  61: (f) => ({ body: 'carp', dorsal: null, anal: 'flow', analK: 0.6, tail: 'flame', tailK: 1, belly: 0xffe88a, back: 0xe8401a, fin: 0xff6a1a, fin2: 0xfff09a, paint: (q, u, y) => (y < 0.1 + Math.sin(u * 28) * 0.4 ? q.lerp(C(0xffd850), 0.65) : q), extra: (k) => ridge(k, 0.2, 0.9, 9, 0.17, 0xff5a1a, 0xffe870) }),
  // 🐉 河神大鯉魚：長鬍鬚、紅白斑、大皇冠、水波紋
  62: (f) => ({ body: 'carp', h: 1.12, w: 1.1, dorsal: 'flow', dorsalK: 0.95, tail: 'veil', tailK: 0.9, scales: 0.6, belly: 0xfff2d0, back: mix(f.color, 0x8a5210, 0.5).getHex(), fin: f.patch, fin2: 0xffe8b0, whisk: { l: 0.36, n: 2, r: 0.011, c: 0xfff2d0, fwd: 0.18, down: 0.55 }, paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.35, 4.6, 7) > 0.6 && y > 0 ? q.lerp(C(f.patch), 0.85) : q), extra: (k) => { crown(k, 0.17, 0xffe27a, 1.35); for (const s of [-1, 1]) { const v = k.at(0.12, s > 0 ? 0.72 : Math.PI - 0.72, 0.004); k.p.tube([[v.x + 0.03, v.y - 0.005, v.z], [v.x - 0.01, v.y + 0.03, v.z], [v.x - 0.055, v.y + 0.018, v.z - s * 0.004]], 0.0115, 0xffffff, 6); } } }),
  // 🦭 湖裡的小海豹：圓頭、大眼睛、鼻子鬍鬚、斑點、會擺的後腳
  59: (f) => ({ body: 'seal', len: 1.04, dorsal: null, anal: null, tail: 'round', tailK: 0.01, pec: 0, eyeU: 0.085, eyeA: 0.42, eyeR: 0.044, mouth: null, belly: 0xf6f2ea, back: 0x8f8a86, paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.5, 11, 6) > 0.62 && y > -0.1 && u > 0.26 ? q.lerp(C(0x6e6a68), 0.55) : q), extra: (k) => {
    const n = k.at(0.012, 0);
    for (const s of [-1, 1]) {
      k.p.ball(0.046, 0xfffaf2, n.x + 0.004, n.y - 0.026, s * 0.034, 0.95, 0.8, 1);
      for (let i = 0; i < 3; i++) k.p.tube([[n.x + 0.022, n.y - 0.022 - i * 0.012, s * 0.058], [n.x + 0.012, n.y - 0.018 - i * 0.026, s * 0.115], [n.x - 0.02, n.y - 0.026 - i * 0.036, s * 0.165]], 0.0036, 0xffffff, 5);
      const v = k.at(0.4, s > 0 ? -0.55 : Math.PI + 0.55, -0.02);
      k.add(finGeo([[0.06, 0.02], [0.03, -0.09], [-0.05, -0.2], [-0.12, -0.21], [-0.11, -0.1], [-0.07, 0.02]], mix(f.color, 0x5a5654, 0.45).getHex(), mix(f.color, 0x5a5654, 0.25).getHex(), { thick: 0.024 }), v.x, v.y, v.z, -s * 0.85);
    }
    k.p.ball(0.022, 0x3a2e2e, n.x + 0.038, n.y + 0.004, 0, 0.9, 0.75, 1.25);
    k.p.ball(0.006, 0xffffff, n.x + 0.054, n.y + 0.013, 0.008);
    k.p.tube([[n.x + 0.034, n.y - 0.034, -0.03], [n.x + 0.045, n.y - 0.05, -0.014], [n.x + 0.036, n.y - 0.036, 0], [n.x + 0.045, n.y - 0.05, 0.014], [n.x + 0.034, n.y - 0.034, 0.03]], 0.0048, 0x5a4444, 5);
  }, tailExtra: ({ p }) => { for (const s of [-1, 1]) p.own(finGeo([[0.05, 0.02], [-0.07, 0.055], [-0.19, 0.075], [-0.16, 0.025], [-0.2, -0.01], [-0.15, -0.03], [-0.05, -0.03]], mix(f.color, 0x5a5654, 0.4).getHex(), mix(f.color, 0x5a5654, 0.2).getHex(), { thick: 0.022 }).rotateX(Math.PI / 2).rotateY(s * -0.42).translate(0, -0.012, s * 0.02)); } }),
  // 🐳 藍鯨寶寶：圓滾滾、肚子一條條紋、橫的大尾巴、頭上噴水
  60: (f) => ({ body: 'whale', len: 1.02, h: 1.08, w: 1.12, dorsal: 'small', dorsalU: 0.72, dorsalK: 0.75, anal: null, tail: 'moon', tailK: 0.01, pec: 0, eyeU: 0.2, eyeA: 0.02, eyeR: 0.044, mouth: null, belly: 0xf4faff, back: mix(f.color, 0x1c3c88, 0.4).getHex(), fin: mix(f.color, 0x1c3c88, 0.15).getHex(), fin2: mix(f.color, 0xe0f2ff, 0.55).getHex(), paint: (q, u, y) => (y < -0.28 ? C(0xf4faff) : y < -0.16 ? q.lerp(C(0xf4faff), 0.6) : q), extra: (k) => {
    for (let i = 0; i < 9; i++) k.tube([0.1, 0.24, 0.4, 0.54].map((u) => { const v = k.at(u, -Math.PI / 2 + (i - 4) * 0.2, 0.001); return [v.x, v.y, v.z]; }), 0.0052, 0xa8cbea, 7);
    for (const s of [-1, 1]) {
      const v = k.at(0.36, s > 0 ? -0.42 : Math.PI + 0.42, -0.015);
      k.add(finGeo([[0.07, 0.01], [0.0, -0.1], [-0.12, -0.2], [-0.19, -0.2], [-0.14, -0.08], [-0.07, 0.01]], k.fin1, k.fin2, { thick: 0.026 }), v.x, v.y, v.z, -s * 0.8);
    }
    k.p.tube([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((t) => { const w = k.at(0.04 + 0.135 * t * t, -Math.PI / 2 + t * (Math.PI / 2 - 0.3) + Math.sign(t) * (1 - Math.abs(t)) * 0.5, 0.002); return [w.x, w.y, w.z]; }), 0.0068, 0x24457a, 18);
    for (let i = 0; i < 9; i++) { const a = 0.75 + hash(i, 5) * 0.6; k.dot(0.26 + hash(i, 2) * 0.5, i % 2 ? a : Math.PI - a, 0.012 + hash(3, i) * 0.008, 0x9fc8f4); }
    const b = k.at(0.3, Math.PI / 2);
    k.p.tube([[b.x, b.y - 0.01, 0], [b.x, b.y + 0.1, 0]], 0.014, 0xc8efff, 4);
    for (const s of [-1, 1]) { k.p.tube([[b.x, b.y + 0.09, 0], [b.x + s * 0.035, b.y + 0.165, 0], [b.x + s * 0.09, b.y + 0.15, 0]], 0.0125, 0xc8efff, 7); k.p.ball(0.022, 0xe6f8ff, b.x + s * 0.104, b.y + 0.125, 0, 0.9, 1.2, 0.9); }
    for (const s of [-1, 1]) { k.p.tube([[b.x, b.y + 0.09, 0], [b.x, b.y + 0.165, s * 0.035], [b.x, b.y + 0.15, s * 0.09]], 0.0125, 0xc8efff, 7); k.p.ball(0.022, 0xe6f8ff, b.x, b.y + 0.125, s * 0.104, 0.9, 1.2, 0.9); }
  }, tailExtra: ({ p }) => { for (const s of [-1, 1]) p.own(finGeo([[0.05, 0], [-0.03, 0.09], [-0.15, 0.25], [-0.24, 0.27], [-0.2, 0.12], [-0.17, 0.02], [-0.12, -0.01]], mix(f.color, 0x1c3c88, 0.15).getHex(), mix(f.color, 0xe0f2ff, 0.55).getHex(), { thick: 0.03 }).rotateX(s * Math.PI / 2)); } }),
  // 🎋 竹節魚：身體是一節一節的竹子、鰭和尾巴是竹葉、頭上冒新葉（跟 ★2 竹葉魚分得出來）
  63: (f) => { const N = [0.255, 0.45, 0.645, 0.84]; const near = (u) => Math.min(...N.map((n) => Math.abs(u - n))); const leaf = (l, w, c1, c2) => finGeo([[0, 0], [l * 0.22, w * 0.8], [l * 0.55, w], [l, 0], [l * 0.55, -w * 0.72], [l * 0.22, -w * 0.62]], c1, c2, { thick: 0.012 });
    return { body: 'stalk', len: 1.14, h: 0.92, w: 0.92, seg: 60, dorsal: null, anal: null, tail: 'leaf', tailK: 0.01, pec: 0, eyeU: 0.095, eyeA: 0.3, eyeR: 0.042, mouth: 1, belly: mix(f.color, 0xfffad0, 0.62).getHex(), back: mix(f.color, 0x1c5a34, 0.4).getHex(), fin: f.fin, fin2: 0xb4e08a, bump: (u) => 0.0105 * Math.exp(-((near(u) / 0.011) ** 2)) - 0.009 * Math.exp(-(((near(u) - 0.045) / 0.03) ** 2)), paint: (q, u, y) => { const d = near(u); return d < 0.011 ? C(0xe8f4c0) : d < 0.03 ? q.lerp(mix(f.color, 0x10401c, 0.6), 0.65) : Math.sin(y * 34) > 0.86 && u > 0.26 ? q.lerp(mix(f.color, 0x10401c, 0.5), 0.2) : q; }, extra: (k) => {
      const put = (u, a, l, w, rz, ry, c1 = 0x3f9a4a, c2 = 0x9ad876, rx = 0) => { const v = k.at(u, a, -0.006); k.add(leaf(l, w, c1, c2), v.x, v.y, v.z, rx, ry, rz); };
      for (const [u, l, r] of [[0.45, 0.26, 2.5], [0.45, 0.19, 1.95], [0.645, 0.25, 2.55], [0.645, 0.17, 2.0], [0.84, 0.15, 2.5]]) put(u, Math.PI / 2, l, 0.042, r, 0);
      for (const [u, l] of [[0.645, 0.19]]) put(u, -Math.PI / 2, l, 0.034, -2.55, 0);
      for (const s of [-1, 1]) for (const [l, r] of [[0.21, -2.65], [0.16, -2.2]]) put(0.255, s > 0 ? -0.25 : Math.PI + 0.25, l, 0.038, r, s * 0.62, 0x3f9a4a, 0xb4e88a);
      const v = k.at(0.17, Math.PI / 2, -0.01);
      k.p.tube([[v.x, v.y, 0], [v.x - 0.01, v.y + 0.05, 0], [v.x + 0.005, v.y + 0.09, 0]], 0.0085, 0x6aa850, 5);
      for (const [r, ry, l] of [[0.5, 0.45, 0.16], [1.25, -0.2, 0.15], [2.35, 0.35, 0.17]]) k.add(leaf(l, 0.032, 0x7ccf5e, 0xd4f4a0), v.x + 0.005, v.y + 0.085, 0, 0, ry, r);
    }, tailExtra: ({ p }) => { for (const [r, l, z] of [[0, 0.3, 0], [0.42, 0.33, 0.005], [-0.42, 0.33, -0.005], [0.82, 0.21, 0.01], [-0.82, 0.21, -0.01]]) p.own(leaf(l, 0.048, 0x3f9a4a, 0xa8e080).rotateZ(Math.PI + r).translate(0.02, 0, z)); } }; },
  // 銀光刀魚：像一把刀，又長又亮
  64: (f) => ({ body: 'long', len: 1.15, h: 0.9, w: 0.5, dorsal: null, anal: null, tail: 'fork', tailK: 0.75, pec: 0.6, eyeU: 0.09, eyeR: 0.034, mouth: null, back: 0x7a92b0, belly: 0xffffff, fin: f.fin, fin2: 0xffffff, paint: (q, u, y) => (Math.abs(y - 0.25 + u * 0.2) < 0.1 ? C(0xffffff) : q), extra: (k) => { ridge(k, 0.22, 0.95, 14, 0.06, f.fin, 0xf4faff); const v = k.at(0.01, 0); for (const [y, l] of [[0.012, 0.13], [-0.014, 0.17]]) k.p.geo(new THREE.ConeGeometry(0.018, l, 7).rotateZ(-Math.PI / 2).scale(1, 0.7, 0.8), y > 0 ? f.color : 0xeef4fa, v.x + l / 2 - 0.01, v.y + y, 0); for (const [u, a] of [[0.4, 0.4], [0.66, 0.35]]) for (const s of [a, Math.PI - a]) k.star(u, s, 0.022, 0xffffff); } }),
  // 黃金燈籠鮟鱇：大嘴巴、尖牙、頭上一盞燈籠
  65: (f) => ({ body: 'ball', len: 0.9, h: 0.88, dorsal: 'spiky', dorsalU: 0.68, dorsalK: 0.7, anal: 'round', analU: 0.8, tail: 'fan', tailK: 0.85, pec: 1.1, pecU: 0.5, eyeU: 0.24, eyeA: 0.85, eyeR: 0.05, mouth: null, blush: 0, back: 0x9a6410, belly: 0xffe8a8, fin: f.fin, fin2: 0xffd878, paint: (q, u, y, z) => (blot(u + (z > 0 ? 0 : 3), y * 0.5, 9, 3) > 0.63 && y > 0 ? q.lerp(C(0x8a5a14), 0.6) : q), extra: (k) => { const m = []; for (let i = 0; i <= 12; i++) { const t = (i / 12 - 0.5) * 2; const a = t * 1.35; const v = k.at(0.05 + Math.abs(t) ** 2 * 0.14, a > 0 ? 0.1 - a + Math.PI / 2 - 1.75 : 0, 0); void v; const w = k.at(0.045 + t * t * 0.16, t > 0 ? -0.62 + t * 0.62 : Math.PI + 0.62 + t * 0.62, 0.004); m.push([w.x, w.y, w.z]); } k.p.tube(m, 0.021, 0x6a2a20, 18); for (let i = 1; i < 12; i += 1) k.p.geo(new THREE.ConeGeometry(0.0145, i % 3 ? 0.04 : 0.06, 5), 0xffffff, m[i][0] + 0.006, m[i][1] + 0.018, m[i][2]); const v = k.at(0.26, Math.PI / 2); k.p.tube([[v.x, v.y, 0], [v.x + 0.03, v.y + 0.17, 0], [v.x + 0.2, v.y + 0.2, 0], [v.x + 0.27, v.y + 0.1, 0]], 0.0115, 0x7a4a10, 12); k.p.ball(0.062, 0xfff6a8, v.x + 0.272, v.y + 0.035, 0, 1, 1.08, 1); for (const y of [0.1, -0.028]) k.p.geo(new THREE.CylinderGeometry(0.031, 0.031, 0.016, 12), 0xc8301e, v.x + 0.272, v.y + y, 0); for (const s of [-1, 1]) { const w = k.at(0.3, s > 0 ? 0.12 : Math.PI - 0.12, 0); k.p.ball(0.032, PINK, w.x, w.y, w.z, 1, 0.7, 0.35); } } }),
  // 🌌 星河魟魚：往後彎的大翅膀、銀河和星座、奶油色肚子、笑臉、星星尾巴
  66: (f) => ({ body: 'ray', len: 1.0, sweep: 0.16, lift: 0.2, seg: 44, dorsal: null, anal: null, tail: 'leaf', tailK: 0.01, pec: 0, eyeU: 0.13, eyeA: 1.02, eyeR: 0.044, eyeRing: 0x8fa4f0, blush: 0, mouth: null, back: f.color, belly: f.under, paint: (q, u, y, z) => { if (y < -0.12) return C(f.under); const e = Math.abs(z); const w = Math.max(0, 1 - Math.abs(e - 0.42 - Math.sin(u * 9) * 0.12) / 0.26); return mix(f.color, 0x9a6ae8, w * 0.75).lerp(C(0x7ad8ff), st(0.8, 1, e) * 0.75); }, extra: (k) => {
    for (const s of [-1, 1]) {
      const A = (a) => (s > 0 ? a : Math.PI - a);
      const h = k.at(0.05, A(0.25), -0.02);
      k.p.tube([[h.x - 0.02, h.y, h.z], [h.x + 0.06, h.y + 0.005, h.z + s * 0.012], [h.x + 0.115, h.y + 0.012, h.z - s * 0.012]], 0.026, f.color, 7);
      k.p.ball(0.027, 0x8a9af0, h.x + 0.118, h.y + 0.012, h.z - s * 0.013);
      const b = k.at(0.135, A(0.62), -0.002); k.p.ball(0.03, PINK, b.x, b.y, b.z, 1.1, 0.4, 0.9);
      const P = [[0.4, 1.08], [0.47, 0.82], [0.56, 0.72], [0.6, 0.48], [0.68, 0.36]].map(([u, a]) => k.at(u, A(a), 0.005));
      k.p.tube(P.map((v) => [v.x, v.y, v.z]), 0.0042, 0xcfe0ff, 14);
      P.forEach((v, i) => k.p.ball(i % 2 ? 0.014 : 0.02, i % 2 ? 0xffffff : 0xffe88a, v.x, v.y, v.z, 1, 0.5, 1));
      for (let i = 0; i < 22; i++) k.dot(0.3 + hash(i, 3) * 0.44, A(0.25 + hash(5, i) * 1.15), 0.005 + hash(i, 8) * 0.008, i % 4 ? 0xffffff : 0xffe88a);
    }
    k.p.tube([-0.5, -0.27, 0, 0.27, 0.5].map((d) => { const v = k.at(0.075 - (0.5 - Math.abs(d)) * 0.075, Math.PI / 2 + d, 0.005); return [v.x, v.y, v.z]; }), 0.0075, 0xe8ecff, 9);
  }, tailExtra: ({ p }) => {
    p.tube([[0.05, 0, 0], [-0.2, 0.015, 0.02], [-0.45, 0.06, -0.01], [-0.66, 0.13, 0.01]], 0.0145, mix(f.color, 0x9a6ae8, 0.4).getHex(), 14);
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const e = (i / 10) * Math.PI * 2 + Math.PI / 2; const R = i % 2 ? 0.03 : 0.064; i ? s.lineTo(Math.cos(e) * R, Math.sin(e) * R) : s.moveTo(Math.cos(e) * R, Math.sin(e) * R); }
    p.geo(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }).translate(0, 0, -0.009), 0xffe27a, -0.69, 0.15, 0.01);
  } }),
  // 🦌 馴鹿角魚：鹿角、紅鼻子、圍巾
  67: (f) => ({ body: 'carp', dorsal: 'sail', tail: 'fan', belly: f.patch, fin: f.fin, fin2: 0xe8c8a0, eyeR: 0.046, eyeU: 0.15, mouth: 1, extra: (k) => { antlers(k, 0.2, 0x8a5a32, 1.6); const v = k.at(0.005, 0); k.p.ball(0.042, 0xf0342e, v.x + 0.012, v.y + 0.012, 0); k.p.ball(0.012, 0xffc8c0, v.x + 0.03, v.y + 0.032, 0.018); const n = []; for (let i = 0; i <= 16; i++) { const w = k.at(0.315, (i / 16) * Math.PI * 2, 0.008); n.push([w.x, w.y, w.z]); } k.p.tube(n, 0.026, 0xd8343a, 28); for (let i = 0; i < 16; i += 2) k.p.ball(0.0135, 0xffffff, n[i][0] + 0.004, n[i][1] * 1.09, n[i][2] * 1.13); for (const [u, a] of [[0.45, 0.8], [0.55, 0.55], [0.62, 0.9], [0.72, 0.6]]) for (const s of [a, Math.PI - a]) k.dot(u, s, 0.017, 0xffffff); } }),
};
const made = new Map();
const KEEP = 16;
export const FISH_SHAPED = Object.keys(SPEC).map(Number);
/** 📏 12/24 20:49 作者「魚的尺寸是不是變很小 本來很大」：每種放大到跟舊版看起來一樣大（面積相同；細長的最多比舊版長 2 成） */
const GROW = { 0: 1.4, 1: 1.06, 2: 1.36, 3: 1.13, 4: 1.16, 5: 1.31, 7: 1.03, 10: 1.3, 11: 1.23, 12: 1.11, 13: 1.31, 14: 1.15, 15: 1.13, 16: 1.1, 17: 1.18, 18: 1.32, 19: 1.42, 20: 1.38, 21: 1.28, 22: 1.28, 23: 1.19, 25: 1.07, 26: 1.43, 27: 1.14, 28: 1.18, 29: 1.19, 30: 1.11, 31: 1.15, 32: 1.14, 33: 1.16, 34: 1.11, 35: 1.27, 36: 1.15, 37: 1.06, 39: 1.32, 40: 1.09, 41: 1.12, 42: 1.16, 44: 1.1, 47: 1.12, 48: 1.05, 49: 1.17, 50: 1.12, 52: 1.16, 53: 1.13, 54: 1.14, 55: 1.18, 56: 1.2, 57: 1.59, 58: 1.32, 59: 1.15, 60: 1.18, 61: 1.07, 63: 1.32, 64: 1.92, 65: 1.26, 66: 1.1, 67: 1.17 };
/** 這種魚有沒有自己的樣子（npm run check 用） */
export const hasFishShape = (index) => !!SPEC[index];
export function buildFish(index, f, shiny = false) {
  if (!SPEC[index]) return null;
  const k = `${index}${shiny ? '~' : ''}${f.gf ?? ''}`; // gf：🏮 緣日撈到的金魚（顏色不同）
  let r = made.get(k);
  if (!r) {
    const o = SPEC[index](f);
    r = { ...make(f, o), op: o.op, hold: o.hold };
    const big = GROW[index] ?? 1;
    for (const g of [r.body, r.tail, r.soft]) g?.scale(big, big, big);
    r.tailX *= big;
    r.tailY *= big;
    r.body.computeBoundingBox();
    r.low = -r.body.boundingBox.min.y; // 肚子到中間多高（舉在頭上時用，不要蓋到臉）
    for (const g of [r.body, r.tail, r.soft]) if (g) slimGeo(g);
  } else made.delete(k); // 放回最後面＝最近用過
  made.set(k, r);
  if (made.size > KEEP) made.delete(made.keys().next().value); // 📱 只記最近用過的，釣再多種也不會一直變重
  return r;
}
