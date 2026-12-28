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
  skin(g, C(mix(o.c1, o.c2, 0.3)), 1.5, 2.75, 0, TAU, 0.003); // 魚尾裡面墊一層同色的底，不會透出毛色
  // ② 腰：一圈珍珠＋垂下來的珍珠鍊
  lat(g, [[prof(0.385) + 0.002, 0.392], [prof(0.375) + 0.013, 0.378], [prof(0.36) + 0.002, 0.362]], C(o.trim), 1 / 1.02);
  for (const [a0, a1, d] of [[-1.05, 0, 0.055], [0, 1.05, 0.055]]) for (let i = 0; i <= 8; i++) { const q = i / 8; if (abs(a0 + (a1 - a0) * q) < 0.05) continue; const a = a0 + (a1 - a0) * q, y = 0.372 - d * sin(q * PI); pearl(g, i % 8 ? 0.0115 : 0.017, pt(a, prof(y) + 0.026, y)); }
}
/**
 * 魚尾：從腰到尾巴尖是同一塊皮，沒有接縫（作者 12/28「魚尾的銜接要順」）
 *   一圈一圈的橢圓：腰那圈是平的，往下慢慢轉成往後，接著收細、翹起來；每圈 [x, y, z, 仰角, 轉向, 半寬, 半高]
 */
function tailMake(g, o) {
  const V = TAILS[o.v];
  const K = V.k;
  const D = PI / 180;
  const key = (t, k) => { // 平滑地經過每一圈
    const q = Math.min(0.99999, Math.max(0, t)) * (K.length - 1), n = Math.floor(q), f = q - n;
    const [a, b, c, d] = [K[Math.max(0, n - 1)][k], K[n][k], K[n + 1][k], K[Math.min(K.length - 1, n + 2)][k]];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  const FR = Array.from({ length: 481 }, (_, i) => {
    const t = i / 480, P = key(t, 3) * D, Y = key(t, 4) * D;
    const T = new THREE.Vector3(sin(Y) * cos(P), sin(P), -cos(Y) * cos(P));
    const B = new THREE.Vector3(cos(Y), 0, sin(Y));
    return { c: new THREE.Vector3(key(t, 0), key(t, 1), key(t, 2)), T, B, N: new THREE.Vector3().crossVectors(B, T), rx: key(t, 5), ry: key(t, 6) };
  });
  // 照長度分鱗片（以外側那條線為主，正面的鱗片才不會太大片）
  const LEN = [0];
  for (let i = 1; i <= 480; i++) {
    const [a, b] = [FR[i - 1], FR[i]];
    const out = b.c.clone().addScaledVector(b.N, -b.ry).distanceTo(a.c.clone().addScaledVector(a.N, -a.ry));
    LEN.push(LEN[i - 1] + a.c.distanceTo(b.c) * 0.15 + out * 0.85);
  }
  const find = (l) => { let i = LEN.findIndex((x) => x >= l * LEN[480]); return i < 0 ? 480 : i; };
  const M = V.m, n2 = 15;
  const st = (j) => j / M;
  for (let j = 0; j < M; j++) {
    const t0 = st(j), t1 = st(j + 1), h = t1 - t0;
    const c = mix(o.c1, o.c2, (j / M) * 0.85);
    for (const [k, col, v0, v1] of [[0, c, 0, 0.88], [0.0015, mix(c, 0xffffff, 0.42), 0.86, 1]]) surf(g, C(col), n2 * 6, k ? 1 : 2, (u, w) => {
      const v = v0 + (v1 - v0) * w, a = u * TAU;
      const f = FR[find(Math.min(1, t0 - h * 0.15 + (h * 1.15 + (j < M - 1 ? h * 0.55 * sqrt(abs(sin((a * n2) / 2 + (j % 2) * F))) : 0)) * v))];
      const s1 = Math.min(1, f.rx / 0.2), o1 = (0.003 + 0.013 * v) * (0.35 + 0.65 * s1) + k;
      const [p, q] = [cos(a) * (f.rx + o1), sin(a) * (f.ry + o1)];
      return [f.c.x + f.B.x * p + f.N.x * q, Math.max(V.low ?? 0.008, f.c.y + f.B.y * p + f.N.y * q), f.c.z + f.B.z * p + f.N.z * q];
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
/** 尾巴的方向（每圈的位置，看 tailMake）；face＝尾鰭正面朝哪裡 */
const TAILS = [
  { m: 20, k: [[0, 0.372, 0.0, -90, 0, 0.349, 0.342], [0, 0.301, 0.0063, -83, 0, 0.356, 0.361], [0, 0.2357, -0.0097, -76, 1, 0.352, 0.361], [0, 0.1891, -0.0519, -69, 3, 0.338, 0.3375], [0.004, 0.162, -0.1422, -60, 4, 0.316, 0.27], [0.012, 0.1445, -0.2583, -44, 11, 0.285, 0.1925], [0.055, 0.1336, -0.3657, -22, 28, 0.24, 0.145], [0.15, 0.137, -0.43, -2, 62, 0.182, 0.124], [0.3, 0.118, -0.455, 6, 88, 0.143, 0.106], [0.455, 0.14, -0.415, 32, 106, 0.107, 0.088], [0.555, 0.235, -0.35, 62, 115, 0.075, 0.069], [0.59, 0.345, -0.315, 82, 118, 0.055, 0.05], [0.595, 0.42, -0.305, 88, 118, 0.048, 0.042]], face: [0.15, 0, 1] },
  { m: 24, k: [[0, 0.372, 0.0, -90, 0, 0.349, 0.342], [0, 0.301, 0.0063, -83, 0, 0.356, 0.361], [0, 0.2357, -0.0097, -76, 1, 0.352, 0.361], [0, 0.1891, -0.0519, -69, 3, 0.338, 0.3375], [0.006, 0.162, -0.1402, -60, 9, 0.312, 0.27], [0.024, 0.1445, -0.2503, -44, 16, 0.288, 0.1925], [0.08, 0.1336, -0.3357, -22, 42, 0.245, 0.145], [0.225, 0.133, -0.365, -2, 82, 0.185, 0.123], [0.385, 0.118, -0.27, 0, 122, 0.15, 0.108], [0.48, 0.106, -0.1, 0, 160, 0.12, 0.096], [0.49, 0.1, 0.085, 4, 188, 0.09, 0.08], [0.45, 0.13, 0.245, 24, 206, 0.062, 0.056], [0.41, 0.175, 0.32, 38, 210, 0.05, 0.044]], face: [0.1, 0.75, 0.65] },
  { m: 16, low: -9, k: [[0, 0.372, 0, -90, 0, 0.349, 0.343], [0, 0.26, 0.008, -90, 0, 0.36, 0.362], [0, 0.12, 0.012, -90, 0, 0.345, 0.345], [0, -0.03, 0.02, -90, 0, 0.285, 0.27], [0, -0.19, 0.035, -89, 0, 0.205, 0.185], [0, -0.34, 0.05, -87, 0, 0.135, 0.122], [0, -0.47, 0.065, -86, 0, 0.088, 0.08], [0, -0.58, 0.075, -86, 0, 0.06, 0.054], [0, -0.65, 0.08, -86, 0, 0.049, 0.042]], face: [0, 0, 1] },
];
/** 👑 小海王子：白襯衫領＋海軍背心、貝殼扣的短披風、鱗片腰帶；下半身跟人魚一樣是魚尾 */
function prince(g, o) {
  skin(g, C(o.shirt), 0.93, 1.5, 0, TAU, 0.006);
  // 背心：左右兩片、胸口打開露出襯衫，金邊
  for (const s of [-1, 1]) {
    surf(g, C(o.vest), 26, 8, (u, v) => { const y = 0.553 - v * 0.185, a0 = 0.2 + 0.2 * (1 - v) ** 1.4; return on(s * (a0 + u * (PI - a0)), y, 0.017); });
    surf(g, C(o.gold), 2, 10, (u, v) => { const y = 0.553 - v * 0.185, a0 = 0.2 + 0.2 * (1 - v) ** 1.4; return on(s * (a0 - 0.012 + u * 0.05), y, 0.021); });
    for (let i = 0; i < 2; i++) pearl(g, 0.0135, on(s * 0.32, 0.445 - i * 0.045, 0.026), o.gold); // 金扣子
  }
  // 襯衫領子的荷葉邊（領巾）＋藍寶石
  for (let i = 0; i < 3; i++) surf(g, C(i % 2 ? mix(o.shirt, 0x9ab8d0, 0.16) : o.shirt), 18, 3, (u, v) => {
    const w = 0.062 - i * 0.008, p = on((u - 0.5) * w * 6.2, 0.545 - i * 0.036 - v * 0.05, 0.03 - i * 0.003);
    return [p[0], p[1] - 0.012 * abs(sin(u * PI * 4)) * v, p[2] + 0.014 * v + 0.006 * sin(u * PI * 8) * v];
  });
  const [bx, by, bz] = on(0, 0.533, 0.056);
  add(g, new THREE.SphereGeometry(0.027, 14, 10), C(o.gold), bx, by, bz, 1, 1, 0.45);
  add(g, new THREE.SphereGeometry(0.0195, 14, 10), C(o.gem), bx, by, bz + 0.008, 1, 1, 0.55);
  add(g, new THREE.SphereGeometry(0.0055, 6, 5), C(0xffffff), bx - 0.007, by + 0.008, bz + 0.018);
  // 披風：背後到肩膀、下緣像海浪；兩邊用貝殼扣住
  for (const [k, col] of [[0, o.cape], [-0.006, o.lining]]) surf(g, C(col), 48, 9, (u, v) => {
    const a = PI + (u - 0.5) * 3.7;
    const L = 0.2 + 0.07 * (1 - abs(u * 2 - 1) ** 2);
    const y = 0.556 - v * L - 0.012 * abs(sin(u * PI * 8)) * v;
    const rr = bodyR(Math.min(0.556, Math.max(0.36, y))) + 0.028 + k + 0.055 * v ** 1.4 + 0.013 * cos(u * PI * 16) * v;
    return [sin(a) * rr, y, (cos(a) * rr) / 1.02];
  });
  for (const s of [-1, 1]) { const [x, y, z] = on(s * 1.2, 0.538, 0.03); shell(g, x, y, z, 0.066, o.shell, o.edge, s * 1.2, 0, -0.3); }
  skin(g, C(mix(o.c1, o.c2, 0.3)), 1.5, 2.75, 0, TAU, 0.003);
  // 金腰帶＋海星扣
  lat(g, [[prof(0.392) + 0.002, 0.396], [prof(0.38) + 0.016, 0.386], [prof(0.366) + 0.016, 0.366], [prof(0.352) + 0.002, 0.354]], C(o.gold), 1 / 1.02);
  starfish(g, 0, 0.374, prof(0.374) / 1.02 + 0.018, 0.04, o.star, 0, 0);
}
/** 👑 小珊瑚王冠：戴在頭頂中間（髮夾格，不擋帽子和頭髮） */
function crown(h, o) {
  const g = new THREE.Group();
  h.add(g);
  g.position.set(0.012, 0.36, 0.1);
  g.rotation.set(0.2, 0, -0.08);
  g.scale.setScalar(0.92);
  surf(g, C(o.gold), 60, 5, (u, v) => {
    const a = u * TAU, tip = abs(cos((a * 5) / 2)) ** 1.6;
    const r = 0.1 + 0.018 * v;
    return [sin(a) * r, v * (0.038 + 0.062 * tip), cos(a) * r];
  });
  for (const y of [0.004, 0.03]) add(g, new THREE.TorusGeometry(0.102 + y * 0.12, 0.0068, 6, 34), C(mix(o.gold, 0xffffff, 0.25)), 0, y, 0).rotation.x = F;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; pearl(g, 0.0155, [sin(a) * 0.119, 0.106, cos(a) * 0.119]); add(g, new THREE.SphereGeometry(0.0125, 8, 6), C(i % 2 ? o.star : o.gem), sin(a + 0.63) * 0.105, 0.018, cos(a + 0.63) * 0.105, 1, 1, 1); }
  shell(g, 0, 0.034, 0.108, 0.052, o.shell, o.edge, 0, 0, -0.05);
}
const PRI = [
  { c1: 0x2f6fb4, c2: 0x9ad4ee, fin: 0xbfe6f6, shirt: 0xffffff, vest: 0x24427c, gold: 0xeec25a, cape: 0x3f8fd0, lining: 0xcfeaf8, shell: 0xfff0dc, edge: 0xffdca8, star: 0xffb65c, gem: 0x4fd0e0, trim: 0xfff3e2 },
  { c1: 0x2f8a6e, c2: 0xa8e0bc, fin: 0xc8efd6, shirt: 0xffffff, vest: 0x1f5a4a, gold: 0xeec25a, cape: 0x49a888, lining: 0xd6f2e2, shell: 0xffe0d4, edge: 0xffc0ac, star: 0xffb65c, gem: 0xff8a7a, trim: 0xfff3e2 },
  { c1: 0x4a4a78, c2: 0xb0b0dc, fin: 0xd2d2f2, shirt: 0xffffff, vest: 0x2c2c50, gold: 0xe6d8a0, cape: 0x6c68a8, lining: 0xe0def6, shell: 0xe6f0fa, edge: 0xc4d6ee, star: 0xffd27a, gem: 0xa48cf0, trim: 0xfff3e2 },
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
regWear('seaPrince', prince, PRI);
regWear('seaCrown', crown, PRI);
/** 有魚尾的衣服 → 顏色 */
export const FISH_TAIL = { mermaid: PAL3, seaPrince: PRI };

/** 魚尾做一次大家共用（顏色 × 方向） */
const CACHE = {};
const sway = (u) => (sh) => {
  Object.assign(sh.uniforms, u);
  sh.vertexShader = `uniform float mmS; uniform float mmL; uniform vec2 mmT;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
    // 甩尾（從背後看得到）：尾巴立起來的那段左右擺，尾鰭慢半拍跟上
    float mmF = smoothstep(0.36, 0.46, length(position.xz));
    float mmB = mmT.y * mmF * smoothstep(0.36, 0.62, position.y);
    transformed.xy = vec2(0.595, 0.4) + mat2(cos(mmB), sin(mmB), -sin(mmB), cos(mmB)) * (transformed.xy - vec2(0.595, 0.4));
    float mmC = mmT.x * mmF * smoothstep(0.1, 0.36, position.y);
    transformed.xy = vec2(0.45, 0.13) + mat2(cos(mmC), sin(mmC), -sin(mmC), cos(mmC)) * (transformed.xy - vec2(0.45, 0.13));
    float mmW = smoothstep(0.33, 0.8, length(position.xz)); // 離身體越遠擺越多，接的地方不動
    float mmA = mmS * mmW;
    transformed.xz = mat2(cos(mmA), -sin(mmA), sin(mmA), cos(mmA)) * transformed.xz;
    transformed.y += mmL * smoothstep(0.28, 0.46, length(position.xz)) * (1.0 - 1.2 * position.z);`);
};
/** 每隻動物自己一份材質（擺的時間不一樣），形狀大家共用 */
const tailMeshes = (st, ci, v, u) => (CACHE[`${st}|${ci}|${v}`] ??= bake(tailMake, { ...(FISH_TAIL[st][ci] ?? FISH_TAIL[st][0]), v })).map(({ geo, mat }) => {
  const mt = mat.clone();
  mt.onBeforeCompile = sway(u);
  mt.customProgramCacheKey = () => 'mermaidTail';
  const m = new THREE.Mesh(geo, mt);
  m.name = 'pass';
  m.castShadow = true;
  return m;
});
/** 穿上（st＝哪一件、ci＝第幾色）、脫掉（不是有魚尾的衣服）：ProceduralFox.setOutfit 呼叫 */
export function mermaidWear(fox, st, ci) {
  if (fox.merm) {
    fox.merm.g.removeFromParent();
    fox.merm.g.traverse((o) => o.isMesh && o.material.dispose());
    fox.merm = null;
    for (const o of [fox.tail, ...fox.feet]) o.visible = true;
  }
  if (!FISH_TAIL[st]) return;
  const g = new THREE.Group();
  fox.torso.add(g);
  fox.merm = { g, st, ci, v: -1, on: {}, s: 0, u: { mmS: { value: 0 }, mmL: { value: 0 }, mmT: { value: new THREE.Vector2() } } };
  for (const o of [fox.tail, ...fox.feet]) o.visible = false;
  mermaidTick(fox, 0, 0, false);
}
const FRONT = new Set(['sit', 'blanket', 'lookUp', 'eat']); // 坐著沒在忙的：尾巴圍到前面
export function mermaidTick(fox, dt, t, moving) {
  const m = fox.merm;
  const v = fox.pose === 'sleep' ? 2 : FRONT.has(fox.pose) ? 1 : 0;
  if (m.v !== v) {
    m.v = v;
    if (!m.on[v]) m.g.add((m.on[v] = new THREE.Group().add(...tailMeshes(m.st, m.ci, v, m.u))));
    for (const [k, o] of Object.entries(m.on)) o.visible = Number(k) === v;
  }
  // 輕輕擺：走路時擺大一點、快一點，像在游泳
  m.s += dt * (moving ? 7 : 1.7);
  m.u.mmS.value = v === 2 ? 0 : sin(m.s) * (v === 1 ? 0.04 : moving ? 0.26 : 0.09);
  const k = v ? 0 : moving ? 1 : 0.35; // 只有平常側身的尾巴會左右甩；往外甩多一點，不碰到身體
  m.k = (m.k ?? k) + (k - (m.k ?? k)) * Math.min(1, dt * 6);
  if (v) m.k = 0;
  m.u.mmT.value.set((sin(m.s) * 0.26 - 0.07) * m.k, (sin(m.s - 1.1) * 0.34 - 0.06) * m.k);
  m.u.mmL.value = fox._sitNow && v < 2 ? 0.1 : 0; // 坐下時身體會低 0.1：尾巴還是貼著地
}
