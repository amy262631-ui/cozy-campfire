import * as THREE from 'three';
import { C, F, TAU, add, bake, bodyR, grp, lat, mix, on, skin, regWear } from './outfitPass.js';

/**
 * 🧜‍♀️ 2027/3 月票造型：珍珠人魚裝＋珍珠貝殼髮夾（玩家願望；作者 12/28 看過模擬圖：胸前兩個大貝殼、魚尾平常甩在旁邊、坐下圍到前面）
 *   自己設計的，不照任何卡通；跟 🫧 湖底泡泡屋同一天開賣
 *   衣服本身登記到 outfitPass（整件烤成一塊）；魚尾另外一塊，掛在身體上會擺動，依姿勢換 3 種方向：
 *     0 平常：側身甩尾　1 坐著：圍到前面　2 躺著：順著身體往下
 *   穿的時候動物自己的尾巴、腳（和鞋子）藏起來，脫掉就回來
 */
const { sin, cos, abs, PI, sqrt } = Math;
/** 一片布：f(u,v) → [x,y,z] */
const surf = (g, m, nu, nv, f) => {
  const P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    P.push(...f(i / nu, j / nv));
    if (i < nu && j < nv) { const q = j * (nu + 1) + i; I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); }
  }
  const e = new THREE.BufferGeometry();
  e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  e.setIndex(I);
  e.computeVertexNormals();
  return add(g, e, m);
};
const prof = (y) => { const t = Math.min(1, Math.max(0, (0.33 - y) / 0.2)), b = Math.max(0, (0.17 - y) / 0.13); return (bodyR(0.33) + 0.009) * (1 - t * t * (3 - 2 * t) * 0.09 - b * b * 0.17) - (y > 0.33 ? bodyR(0.33) - bodyR(y) : 0); }; // 腰最寬、往下慢慢收窄
const pt = (a, r, y) => { const q = r + 0.024 * Math.max(0, cos(a)) ** 3 * Math.min(1, Math.max(0, (0.36 - y) / 0.1)); return [sin(a) * q, y, (cos(a) * q) / 1.02]; }; // 前面多一點，肚子才不會穿出來
/** 扇貝：7 條紋路、鼓鼓的，中心在貝殼底部的小把手 */
function shell(g, x, y, z, s, c, edge, ry = 0, rz = 0, rx = 0) {
  const o = grp(g, x, y, z, s);
  o.rotation.set(rx, ry, rz, 'YXZ');
  const f = (k) => (u, v) => {
    const a = -1.32 + u * 2.64;
    const rib = abs(cos(u * PI * 7));
    const r = v * (0.94 + 0.06 * rib ** 0.5) * (1 - 0.1 * abs(a / 1.32) ** 3);
    return [sin(a) * r * 0.98, cos(a) * r * 1.02 - 0.42, 0.36 * sin(Math.min(1, v * 1.02) * PI * 0.72 + 0.12) - 0.02 + 0.03 * rib * v + k];
  };
  surf(o, C(c), 42, 5, (u, v) => f(0)(u, v * 0.82));
  surf(o, C(edge), 42, 1, (u, v) => f(0.004)(u, 0.81 + v * 0.19));
  for (const q of [-1, 1]) add(o, new THREE.SphereGeometry(0.17, 8, 6), C(edge), q * 0.17, -0.44, 0.07, 1, 0.62, 0.62);
  add(o, new THREE.SphereGeometry(0.13, 10, 7), C(0xfffaf4), 0, -0.42, 0.17);
  return o;
}
const pearl = (g, r, p, c = 0xfffaf4) => add(g, new THREE.SphereGeometry(r, 8, 6), C(c), ...p);
function starfish(g, x, y, z, s, c, ry, rz) {
  const o = grp(g, x, y, z, s);
  o.rotation.set(0, ry, rz, 'YXZ');
  const sh = new THREE.Shape();
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, r = 0.64 + 0.36 * cos(a * 5); sh[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); }
  add(o, new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.12, bevelSegments: 2 }), C(c));
  for (let i = 0; i < 5; i++) add(o, new THREE.SphereGeometry(0.07, 7, 5), C(0xfff2dc), sin((i / 5) * TAU) * 0.42, cos((i / 5) * TAU) * 0.42, 0.24);
  return o;
}
function mermaid(g, o) {
  // ① 上身：薄薄一圈打底布（前後都包住），胸前兩個大貝殼
  skin(g, C(o.top), 0.93, 1.5, 0, TAU, 0.006);
  lat(g, [[bodyR(0.545) + 0.01, 0.553], [bodyR(0.535) + 0.017, 0.545], [bodyR(0.525) + 0.01, 0.533]], C(o.trim), 1 / 1.02);
  for (const s of [-1, 1]) {
    const [x, y, z] = on(s * 0.375, 0.462, -0.004);
    shell(g, x, y, z, 0.148, o.shell, o.edge, s * 0.375, s * -0.13, -0.16);
  }
  starfish(g, 0, 0.374, prof(0.374) / 1.02 + 0.014, 0.036, o.star, 0, 0);
  // ② 腰：一圈珍珠＋垂下來的珍珠鍊
  lat(g, [[prof(0.385) + 0.002, 0.392], [prof(0.375) + 0.013, 0.378], [prof(0.36) + 0.002, 0.362]], C(o.trim), 1 / 1.02);
  for (const [a0, a1, d] of [[-1.05, 0, 0.055], [0, 1.05, 0.055]]) for (let i = 0; i <= 8; i++) { const q = i / 8; if (abs(a0 + (a1 - a0) * q) < 0.05) continue; const a = a0 + (a1 - a0) * q, y = 0.372 - d * sin(q * PI); pearl(g, i % 8 ? 0.0115 : 0.017, pt(a, prof(y) + 0.026, y)); }
  // ③ 魚鱗裙：四層大鱗片，上面深、下面淺
  const rows = [[0.372, 0.3], [0.322, 0.242], [0.264, 0.184], [0.206, 0.128], [0.15, 0.078]];
  const N = 15;
  rows.forEach(([yt, yb], j) => {
    const c = mix(o.c1, o.c2, j / 4.6);
    for (const [k, col, v0, v1] of [[0, c, 0, 0.88], [0.0015, mix(c, 0xffffff, 0.42), 0.86, 1]]) surf(g, C(col), N * 6, k ? 1 : 2, (u, w) => {
      const v = v0 + (v1 - v0) * w;
      const a = u * TAU;
      const drop = 0.034 * sqrt(abs(sin((a * N) / 2 + (j % 2) * F)));
      const y = Math.max(0.045, yt + (yb - 0.004 - drop - yt) * v);
      return pt(a, prof(y) + 0.004 + 0.013 * v + k, y);
    });
  });
  // ④ 下緣收邊
  lat(g, [[prof(0.06) + 0.004, 0.066], [prof(0.05) + 0.02, 0.05], [prof(0.04) + 0.004, 0.036]].map(([r, y]) => [r, y]), C(mix(o.c2, 0xffffff, 0.35)), 1);
}
/** 魚尾：形狀跟著一條曲線走；o.v＝哪一種方向 */
function tailMake(g, o) {
  const V = TAILS[o.v];
  const K = V.k;
  const cv = new THREE.CatmullRomCurve3(K.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const rad = (t, k) => { const q = Math.min(0.9999, Math.max(0, t)) * (K.length - 1), n = Math.floor(q), f = q - n; return K[n][k] + (K[n + 1][k] - K[n][k]) * f; };
  // 每一小段的方向（一路接著轉，不會扭到）
  const FR = [];
  let N0 = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= 480; i++) {
    const T = cv.getTangent(i / 480);
    N0 = N0.clone().addScaledVector(T, -N0.dot(T)).normalize();
    FR.push({ c: cv.getPoint(i / 480), T, N: N0, B: new THREE.Vector3().crossVectors(T, N0) });
  }
  const at = (t, a, k = 0) => {
    const f = FR[Math.round(Math.min(1, Math.max(0, t)) * 480)];
    const [p, q] = [cos(a) * (rad(t, 3) + k), sin(a) * (rad(t, 4) + k)];
    return [f.c.x + f.B.x * p + f.N.x * q, Math.max(V.low ?? 0.008, f.c.y + f.B.y * p + f.N.y * q), f.c.z + f.B.z * p + f.N.z * q];
  };
  const M = 9, n2 = 11;
  for (let j = 0; j < M; j++) {
    const t0 = 0.1 + (j * 0.9) / M, t1 = t0 + 0.9 / M;
    const c = mix(o.c1, o.c2, 0.25 + (j / M) * 0.65);
    for (const [k, col, v0, v1] of [[0, c, 0, 0.88], [0.0015, mix(c, 0xffffff, 0.42), 0.86, 1]]) surf(g, C(col), n2 * 6, k ? 1 : 3, (u, w) => {
      const v = v0 + (v1 - v0) * w, a = u * TAU;
      return at(t0 - 0.015 + (t1 - t0 + 0.015 + (j < M - 1 ? 0.042 * sqrt(abs(sin((a * n2) / 2 + (j % 2) * F))) : 0)) * v, a, 0.002 + 0.011 * v + k);
    });
  }
  // 尾鰭：兩片光滑的葉形，尾端尖尖往外彎，像真的魚尾
  const e = FR[480], U = e.T.clone();
  const S = V.face ? new THREE.Vector3(...V.face).cross(U).normalize().negate() : e.B.clone();
  const Z = new THREE.Vector3().crossVectors(S, U).normalize();
  const L = 0.37;
  const lobe = (s, col, k0, k1, sc, th, lift) => surf(g, C(col), 20, 14, (u, w) => {
    const v = k0 + (k1 - k0) * w;
    const ax = (q) => [L * sc * (0.1 * q + 0.86 * q ** 1.55), L * sc * (1.12 * q - 0.34 * q * q)]; // 往外、往上
    const [x, y] = ax(v), [x2, y2] = ax(v + 0.01);
    const m = Math.hypot(x2 - x, y2 - y), nx = (y2 - y) / m, ny = -(x2 - x) / m;
    const wd = L * sc * 0.255 * sin(PI * Math.min(1, 0.1 + 0.9 * v) ** 0.72) ** 0.85 * (1 - 0.12 * v);
    const a = u * TAU, q = cos(a) * wd, h = sin(a) * th * (1 - 0.8 * v) - 0.1 * v * v + lift;
    const X = s * (x + nx * q), Y = y + ny * q;
    return [e.c.x + S.x * X + U.x * Y + Z.x * h, Math.max(V.low ?? 0.01, e.c.y - 0.012 + S.y * X + U.y * Y + Z.y * h), e.c.z + S.z * X + U.z * Y + Z.z * h];
  });
  const f1 = mix(o.c1, o.c2, 0.5), f2 = mix(o.fin, 0xffffff, 0.3);
  for (const s of [-1, 1]) {
    const m = lobe(s, 0xffffff, 0, 1, 1, 0.022, 0);
    // 由深到淺的平滑漸層，中間幾條很淡的紋路
    const [A, B] = [new THREE.Color(f1), new THREE.Color(f2)];
    const n = m.geometry.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = Math.floor(i / 21) / 14, u = (i % 21) / 20;
      const c = A.clone().lerp(B, v ** 0.85).multiplyScalar(1 - 0.07 * Math.max(0, cos(cos(u * TAU) * PI * 3.4)) ** 6 * (1 - v));
      col.set([c.r, c.g, c.b], i * 3);
    }
    m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const put = (r, x, y, z, c) => { const p = e.c.clone().addScaledVector(S, x).addScaledVector(U, y).addScaledVector(Z, z); pearl(g, r, [p.x, p.y, p.z], c); };
  for (let i = 0; i < 10; i++) put(0.0125, cos((i / 10) * TAU) * 0.058, -0.004, sin((i / 10) * TAU) * 0.052); // 尾巴尖一圈珍珠
}
/** 尾巴的方向：k＝[x, y, z, 左右胖瘦, 上下胖瘦]、face＝尾鰭正面朝哪裡 */
const TAILS = [
  { k: [[0, 0.2, 0, 0.29, 0.21], [0.07, 0.175, -0.15, 0.25, 0.18], [0.22, 0.138, -0.28, 0.17, 0.132], [0.4, 0.122, -0.33, 0.112, 0.098], [0.555, 0.18, -0.29, 0.075, 0.069], [0.63, 0.31, -0.24, 0.055, 0.048], [0.64, 0.39, -0.23, 0.048, 0.04]], face: [0.15, 0, 1] },
  { k: [[0, 0.2, 0, 0.29, 0.21], [0.13, 0.175, -0.11, 0.24, 0.18], [0.33, 0.138, -0.14, 0.165, 0.132], [0.5, 0.118, -0.01, 0.11, 0.098], [0.535, 0.112, 0.17, 0.075, 0.07], [0.47, 0.15, 0.32, 0.055, 0.048], [0.42, 0.2, 0.38, 0.048, 0.04]], face: [0.1, 0.75, 0.65] },
  { low: -9, k: [[0, 0.24, 0, 0.29, 0.29], [0, 0.08, 0.01, 0.27, 0.25], [0, -0.1, 0.03, 0.19, 0.17], [0, -0.28, 0.05, 0.125, 0.112], [0, -0.45, 0.075, 0.082, 0.074], [0, -0.58, 0.09, 0.057, 0.05], [0, -0.65, 0.095, 0.049, 0.042]], face: [0, 0, 1] },
];
/** 髮夾：大貝殼、珍珠、海星、兩片小魚鰭 */
function clip(h, o) {
  const p = new THREE.Vector3(-0.255, 0.215, 0.2), g = new THREE.Group();
  h.add(g);
  g.position.copy(p);
  g.lookAt(p.clone().multiplyScalar(2));
  g.scale.setScalar(1.2);
  for (const [a, L] of [[0.75, 0.105], [0.25, 0.12], [-0.25, 0.095]]) surf(g, C(o.fin, { transparent: true, opacity: 0.78 }), 10, 4, (u, v) => { const t = a + (u - 0.5) * 0.5, r = v * L * (0.86 + 0.14 * cos(u * PI * 4)); return [-sin(t) * r - 0.01, cos(t) * r, -0.004 + 0.012 * sin(u * PI * 3) * v]; });
  shell(g, 0, 0, 0.004, 0.062, o.shell, o.edge, 0, 0.12, 0);
  starfish(g, 0.058, -0.03, 0.01, 0.026, o.star, 0, 0.3);
  for (const [x, y, r] of [[-0.05, -0.042, 0.0135], [-0.028, -0.056, 0.0105], [0.026, -0.052, 0.012]]) pearl(g, r, [x, y, 0.012]);
}
const PAL3 = [
  { c1: 0x3fb6b4, c2: 0xa6e6da, fin: 0xb4ecec, top: 0xdcf5f1, shell: 0xffb9c8, edge: 0xffe2e6, star: 0xffb65c, trim: 0xfff3e2 },
  { c1: 0xf08bab, c2: 0xffd0dc, fin: 0xffd3e2, top: 0xffe9ea, shell: 0xfff0d8, edge: 0xffd9a8, star: 0xffa86a, trim: 0xfff3e2 },
  { c1: 0x8a7ad2, c2: 0xcfc4f6, fin: 0xd8ccfa, top: 0xece6fd, shell: 0xa8dcf0, edge: 0xe0f6fc, star: 0xffc46a, trim: 0xfff3e2 },
];
regWear('mermaid', mermaid, PAL3);
regWear('mermaidClip', clip, PAL3);

/** 魚尾做一次大家共用（顏色 × 方向） */
const CACHE = {};
const tailMeshes = (ci, v) => (CACHE[`${ci}|${v}`] ??= bake(tailMake, { ...(PAL3[ci] ?? PAL3[0]), v })).map(({ geo, mat }) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = 'pass';
  m.castShadow = true;
  return m;
});
/** 穿上（ci＝第幾色）、脫掉（ci＝-1）：ProceduralFox.setOutfit 呼叫 */
export function mermaidWear(fox, ci) {
  if (fox.merm) {
    fox.merm.g.removeFromParent();
    fox.merm = null;
    for (const o of [fox.tail, ...fox.feet]) o.visible = true;
  }
  if (ci < 0) return;
  const g = new THREE.Group();
  fox.torso.add(g);
  fox.merm = { g, ci, v: -1, on: {}, s: 0 };
  for (const o of [fox.tail, ...fox.feet]) o.visible = false;
  mermaidTick(fox, 0, 0, false);
}
const FRONT = new Set(['sit', 'blanket', 'lookUp', 'eat']); // 坐著沒在忙的：尾巴圍到前面
export function mermaidTick(fox, dt, t, moving) {
  const m = fox.merm;
  const v = fox.pose === 'sleep' ? 2 : FRONT.has(fox.pose) ? 1 : 0;
  if (m.v !== v) {
    m.v = v;
    if (!m.on[v]) m.g.add((m.on[v] = new THREE.Group().add(...tailMeshes(m.ci, v))));
    for (const [k, o] of Object.entries(m.on)) o.visible = Number(k) === v;
  }
  // 輕輕擺：走路時擺大一點、快一點，像在游泳
  m.s += dt * (moving ? 7 : 1.7);
  const o = m.on[v];
  o.rotation.y = sin(m.s) * (v === 1 ? 0.03 : moving ? 0.2 : 0.07);
  o.position.y = fox._sitNow && v < 2 ? 0.1 : 0; // 坐下時身體會低 0.1：尾巴還是貼著地
  o.rotation.x = fox._sitNow && v < 2 ? 0.12 : 0;
}
