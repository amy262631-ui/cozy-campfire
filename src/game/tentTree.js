import * as THREE from 'three';

/**
 * 🌳 私人樹屋「從外面看」精緻版（作者 12/29 10:54「私人樹屋與船屋優化就好」；圖 216、葉子 11:16 選 218 的 C）
 *   樣子、比例、顏色、大小、門口、陽台座位、鞦韆的位置都跟本來一樣，只是變精緻；屋裡不動
 */
const { PI, sin, cos, abs, min, max, hypot, atan2, round } = Math;
const TAU = PI * 2;
const V = (p) => new THREE.Vector3(...p);
const GLOW = 0xffdca0;
const LEAFS = [0x4f8a3c, 0x5f9c45, 0x3f7533, 0x6aa84f];

/** 曲面直接放進 k（單色） */
const patch = (o, c, nu, nv, f) => { const L = []; o.surf(L, nu, nv, f); o.k.add(L[0], c); };
/** 一根圓木，花色的貼圖沿著木頭走（跟雙層小木屋同一招） */
const logOn = (o, h, scale) => (a, b, y, r = h * 0.55) => {
  const logs = o.m.canvas.map?.repeat.x === 1;
  const [A, B] = [V(a), V(b)];
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, len, 9, 1, true);
  for (let i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, logs ? u.getY(i) * (len / 2) : (u.getY(i) * len) / 24 + a[0] * 0.01, logs ? 0.25 * (abs(((u.getX(i) + 0.25) % 1) - 0.5) * 2) : y / scale + u.getX(i) * 0.05);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  o.geo(o.C, g, [m.x, y, m.z]);
};

// ---------------------------------------------------------------- 🌳 私人樹屋
export function treehouse(o, { noSwing = false } = {}) {
  const [P, W, D, WALL, RH] = [1.6, 2.7, 2.4, 2.6, 1.4];
  const [WOOD, WOOD2, PALE] = [0x8a5f3c, 0x6b462c, 0xa87a4e];
  const [BARK, BARK2] = [0x5e4029, 0x4c3321];
  // 樹幹：有粗細、有一條一條樹皮的紋，底下長開成樹根
  const [TX, TZ, TH] = [-3.5, 1.6, P + WALL + RH + 1.5];
  const cx = (y) => TX + 0.14 * sin(y * 0.6) - 0.05 * y * 0.3;
  const cz = (y) => TZ + 0.1 * sin(y * 0.8 + 1);
  const ridge = (a, y) => 1 + 0.07 * sin(a * 7) + 0.02 * sin(y * 1.7 + a);
  const R = (y) => 0.52 + 0.17 * (1 - y / TH) + 0.55 * Math.exp(-y * 1.7);
  const NA = 28;
  for (const [c, on] of [[BARK, 1], [BARK2, 0]]) {
    const L = [];
    o.surf(L, NA, 16, (u, v) => { const a = u * TAU; const y = v * TH; const r = R(y) * ridge(a, y); return [cx(y) + cos(a) * r, y, cz(y) + sin(a) * r]; });
    const g = L[0];
    const [p, n] = [g.attributes.position, g.attributes.normal];
    const [P2, N2] = [[], []];
    for (let i = 0; i < p.count; i += 3) {
      const [x, y, z] = [0, 1, 2].map((d) => (p.getComponent(i, d) + p.getComponent(i + 1, d) + p.getComponent(i + 2, d)) / 3);
      const a = atan2(z - cz(y), x - cx(y));
      if ((sin(a * 7) > 0 ? 1 : 0) !== on) continue;
      for (let q = 0; q < 3; q++) P2.push(p.getX(i + q), p.getY(i + q), p.getZ(i + q)), N2.push(n.getX(i + q), n.getY(i + q), n.getZ(i + q));
    }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3));
    h.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3));
    o.k.add(h, c);
  }
  const limb = (c, pts, r0, r1, nu = 8, nv = 7) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(V));
    patch(o, c, nu, nv, (u, v) => {
      const q = cv.getPointAt(v);
      const t = cv.getTangentAt(v);
      const s = new THREE.Vector3(-t.z, 0, t.x);
      if (s.lengthSq() < 1e-4) s.set(1, 0, 0);
      s.normalize();
      const b = new THREE.Vector3().crossVectors(t, s);
      const r = r0 + (r1 - r0) * v;
      return [q.x + (s.x * cos(u * TAU) + b.x * sin(u * TAU)) * r, q.y + (s.y * cos(u * TAU) + b.y * sin(u * TAU)) * r, q.z + (s.z * cos(u * TAU) + b.z * sin(u * TAU)) * r];
    });
  };
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; const l = 1.5 + (i % 3) * 0.28; limb(i % 2 ? BARK : BARK2, [[TX + cos(a) * 0.6, 0.62, TZ + sin(a) * 0.6], [TX + cos(a) * 1.0, 0.24, TZ + sin(a) * 1.0], [TX + cos(a + 0.12) * l, 0.03, TZ + sin(a + 0.12) * l]], 0.27, 0.05); }
  // 平台：一片一片木板、外圈橫樑、四根柱子＋斜撐
  const n = 15;
  const pw = (W * 2 + 0.6) / n;
  const [z0, z1] = [0.35 - D - 0.7, 0.35 + D + 0.7];
  for (let i = 0; i < n; i++) o.k.box([PALE, 0x9c7046, 0xb08355][i % 3], [pw - 0.025, 0.1, z1 - z0 + ((i * 7) % 3) * 0.04], [-W - 0.3 + (i + 0.5) * pw, P + 0.06, 0.35], undefined, 0.01);
  for (const z of [z0 + 0.12, 0.35, z1 - 0.12]) o.rod(WOOD2, [-W - 0.38, P - 0.07, z], [W + 0.38, P - 0.07, z], 0.085, 8);
  for (const [x, z] of [[W, D + 0.9], [-W, D + 0.9], [W, -D], [-W, -D]]) {
    const s = Math.sign(x);
    const t = Math.sign(z);
    limb(BARK, [[x, 0, z], [x + 0.02, P * 0.5, z], [x, P - 0.02, z]], 0.16, 0.12, 8, 4);
    o.rod(WOOD2, [x, P * 0.45, z], [x - s * 0.72, P - 0.06, z], 0.055, 6).rod(WOOD2, [x, P * 0.45, z], [x, P - 0.06, z - t * 0.72], 0.055, 6);
    for (const y of [-0.05, 0.03]) o.k.add(new THREE.TorusGeometry(0.145, 0.026, 4, 12), 0xd9b983, [x, P - 0.2 + y, z], [PI / 2, 0, 0]);
  }
  // 牆：一根一根圓木，四個角交叉露出木頭切面
  const N = 9;
  const h = WALL / N;
  const Y0 = P + 0.11;
  const log = logOn(o, h, 9);
  const E = 0.24;
  const cap = (x, y, z, ry) => o.k.add(new THREE.CircleGeometry(h * 0.52, 8), 0xd9ad78, [x, y, z], [0, ry, 0]).add(new THREE.CircleGeometry(h * 0.27, 6), 0xb98350, [x + sin(ry) * 0.004, y, z + cos(ry) * 0.004], [0, ry, 0]);
  for (let i = 0; i < N; i++) {
    const y = Y0 + (i + 0.5) * h;
    for (const s of [-1, 1]) { log([s * W, 0, -D - E], [s * W, 0, D + E], y); cap(s * W, y, D + E + 0.004, 0); cap(s * W, y, -D - E - 0.004, PI); }
    log([-W - E, 0, -D], [W + E, 0, -D], y);
    if (y < Y0 + 1.85) { log([-W - E, 0, D], [-0.62, 0, D], y); log([0.62, 0, D], [W + E, 0, D], y); } else log([-W - E, 0, D], [W + E, 0, D], y);
    for (const s of [-1, 1]) for (const z of [-D, D]) cap(s * (W + E + 0.004), y, z, (s * PI) / 2);
  }
  const top = Y0 + WALL;
  for (let i = 0; i < 4; i++) { const y = top + (i + 0.5) * h; const x = W * (1 - (y - top + h * 0.5) / RH); if (x > 0.1) for (const z of [-D, D]) log([-x, 0, z], [x, 0, z], y); }
  for (const s of [-1, 1]) o.k.shape(WOOD2, [[-W, 0], [W, 0], [0, RH]], 0.04, [0, top, s * D - 0.02]);
  // 屋頂：木瓦一排蓋一排
  const O = 0.5;
  const OZ = 0.45;
  const sl = atan2(RH, W);
  const L = hypot(W + O, ((W + O) * RH) / W);
  for (const s of [-1, 1]) {
    o.geo(o.A, new THREE.BoxGeometry(L, 0.07, D * 2 + OZ * 2), [(s * (W + O)) / 2, top + RH - (((W + O) / 2) * RH) / W + 0.12, 0], [0, 0, -s * sl]);
    const at = (d, up) => [s * (d * cos(sl) + up * sin(sl)), top + RH + 0.12 - d * sin(sl) + up * cos(sl)];
    const rows = 8;
    const h0 = (L + 0.05) / rows;
    const m = 13;
    const w = (D * 2 + OZ * 2) / m;
    for (let j = 0; j < rows; j++) for (let i = 0; i < m + (j % 2); i++) {
      const half = j % 2 && (i === 0 || i === m);
      const z = -D - OZ + (j % 2 ? i * w + (i === 0 ? w / 4 : i === m ? -w / 4 : 0) : (i + 0.5) * w);
      const ln = h0 + 0.1 + ((i * 5 + j * 3) % 4) * 0.022;
      const [x, y] = at(j * h0 + ln / 2 - 0.02, 0.075);
      o.geo(o.A, new THREE.BoxGeometry(ln, 0.05, (half ? w / 2 : w) - 0.035), [x, y, z], [0, 0, -s * (sl - 0.13)]);
    }
    for (const z of [-D - OZ, D + OZ]) o.k.box(WOOD2, [L + 0.05, 0.17, 0.08], [(s * (W + O)) / 2, top + RH - (((W + O) / 2) * RH) / W + 0.09, z], [0, 0, -s * sl]);
  }
  o.rod(0, [0, top + RH + 0.23, -D - OZ], [0, top + RH + 0.23, D + OZ], 0.11, 9, o.A);
  // 門：直的木板、門框、小圓窗、鐵片、把手
  const zd = D + 0.06;
  for (let i = 0; i < 4; i++) o.k.box(i % 2 ? 0x8a5a36 : 0x7d5030, [0.275, 1.82, 0.08], [-0.42 + i * 0.28, Y0 + 0.91, zd], undefined, 0.012);
  for (const s of [-1, 1]) o.k.box(WOOD2, [0.13, 1.96, 0.24], [s * 0.64, Y0 + 0.98, zd + 0.02], undefined, 0.015);
  o.k.box(WOOD2, [1.44, 0.14, 0.26], [0, Y0 + 1.95, zd + 0.02], undefined, 0.015);
  for (const y of [0.4, 1.42]) o.k.box(0x4a3a30, [0.4, 0.045, 0.02], [-0.33, Y0 + y, zd + 0.05]);
  o.k.add(new THREE.CircleGeometry(0.15, 18), GLOW, [0.0, Y0 + 1.46, zd + 0.052], undefined, 1, true).add(new THREE.TorusGeometry(0.16, 0.032, 5, 18), WOOD2, [0, Y0 + 1.46, zd + 0.055]);
  o.k.ball(0xf0c25a, 0.055, [0.4, Y0 + 0.92, zd + 0.09]);
  // 圓窗：木框、十字、窗簾、窗台小花
  const win = (x, y, z, ry, r = 0.36, box = true) => {
    const Yx = new THREE.Vector3(0, 1, 0);
    const at = (a, b, c) => { const v = V([a, b, c]).applyAxisAngle(Yx, ry); return [x + v.x, y + v.y, z + v.z]; };
    const Q = [0, ry, 0];
    o.k.add(new THREE.CircleGeometry(r, 22), GLOW, at(0, 0, 0.16), Q, 1, true).add(new THREE.TorusGeometry(r + 0.02, 0.065, 6, 22), WOOD2, at(0, 0, 0.17), Q);
    o.k.box(WOOD2, [0.04, r * 2, 0.04], at(0, 0, 0.18), Q).box(WOOD2, [r * 2, 0.04, 0.04], at(0, 0, 0.18), Q);
    if (r > 0.3) for (const s of [-1, 1]) o.k.shape(0xf6d9cf, [[s * r * 0.96, 0.06], [s * r * 0.7, r * 0.7], [s * 0.05, r * 0.95], [s * r * 0.42, r * 0.35], [s * r * 0.72, -r * 0.5]], 0.012, at(0, 0, 0.165), Q);
    if (!box) return;
    o.k.box(WOOD, [r * 2.3, 0.13, 0.19], at(0, -r - 0.14, 0.24), Q, 0.02);
    for (let i = 0; i < 5; i++) { const q = at((i - 2) * r * 0.45, -r - 0.03, 0.26); o.k.ball(i % 2 ? 0x7fae6c : 0x5f9459, 0.085, q); if (i % 2 === 0) o.flower(q[0], q[1] + 0.08, q[2], [0xf49ab0, 0xfff0a8, 0xf6f2ff][i / 2], 0.05); }
  };
  win(-1.75, Y0 + 1.4, D, 0);
  win(1.75, Y0 + 1.4, D, 0, 0.36, false); // 這邊有小桌椅
  win(W, Y0 + 1.45, 0.6, PI / 2);
  win(-W, Y0 + 1.45, -0.7, -PI / 2);
  win(0, top + 0.5, D, 0, 0.25, false);
  // 小陽台欄杆：圓木柱、一根一根細木條（中間留給繩梯）
  const fz = D + 0.95;
  const F = P + 0.11;
  for (const s of [-1, 1]) {
    for (const x of [0.62, W + 0.18]) o.k.cyl(WOOD2, [0.065, 0.07, 0.92, 8], [s * x, F + 0.46, fz]).ball(0xd9ad78, 0.085, [s * x, F + 0.95, fz]);
    o.rod(WOOD, [s * 0.62, F + 0.76, fz], [s * (W + 0.18), F + 0.76, fz], 0.045, 7).rod(WOOD, [s * 0.62, F + 0.16, fz], [s * (W + 0.18), F + 0.16, fz], 0.032, 6);
    for (let i = 1; i < 9; i++) o.rod(PALE, [s * (0.62 + (i * (W - 0.44)) / 9), F + 0.16, fz], [s * (0.62 + (i * (W - 0.44)) / 9), F + 0.76, fz], 0.022, 5);
  }
  // 繩梯：兩條粗繩、圓木踏階、每一階綁繩結
  for (const s of [-1, 1]) o.tube(0xd9b983, [[s * 0.33, F + 0.02, fz + 0.06], [s * 0.33, P * 0.98, fz + 0.2], [s * 0.34, P * 0.5, fz + 0.3], [s * 0.35, 0.03, fz + 0.42]], 0.03, 12, 5);
  for (let i = 0; i < 6; i++) { const y = 0.2 + i * (P / 6.2); const z = fz + 0.4 - (y / P) * 0.2; o.rod(PALE, [-0.42, y, z], [0.42, y, z], 0.045, 7); for (const s of [-1, 1]) o.k.ball(0xc9a46a, 0.05, [s * 0.34, y, z]); }
  // 陽台小桌子＋兩張椅子（位置照舊，坐得到）
  const [tx, tz] = [2.0, D + 0.55];
  o.k.cyl(PALE, [0.32, 0.32, 0.05, 18], [tx, F + 0.51, tz]).cyl(WOOD2, [0.335, 0.335, 0.025, 18], [tx, F + 0.475, tz]).cyl(WOOD2, [0.045, 0.06, 0.46, 8], [tx, F + 0.24, tz]).cyl(WOOD2, [0.2, 0.22, 0.04, 14], [tx, F + 0.02, tz]);
  for (const s of [-1, 1]) {
    const x = tx + s * 0.62;
    o.k.box(PALE, [0.38, 0.055, 0.38], [x, P + 0.37, tz], undefined, 0.02).box(0xe39a7c, [0.33, 0.045, 0.33], [x, P + 0.405, tz], undefined, 0.02);
    for (const y of [0.56, 0.7, 0.84]) o.k.box(PALE, [0.04, 0.085, 0.36], [x + s * 0.185, P + y, tz], undefined, 0.012);
    for (const z of [-0.15, 0.15]) { o.rod(WOOD2, [x + s * 0.17, F, tz + z], [x + s * 0.195, P + 0.9, tz + z], 0.022, 6); o.rod(WOOD2, [x - s * 0.15, F, tz + z], [x - s * 0.15, P + 0.36, tz + z], 0.022, 6); }
  }
  o.k.lathe(0xf6efe2, [[0, 0], [0.05, 0], [0.06, 0.1], [0.05, 0.1], [0, 0.09]], [tx, F + 0.54, tz], undefined, 12);
  for (let i = 0; i < 5; i++) o.k.ball([0xf49ab0, 0xfff0a8, 0x7fae6c][i % 3], 0.035, [tx + cos(i * 1.26) * 0.05, F + 0.68 + (i % 2) * 0.03, tz + sin(i * 1.26) * 0.05]);
  // 小燈籠（位置照舊）＋屋簷一串小燈
  o.rod(0xc9a46a, [-1.0, top - 0.02, D + 0.42], [-1.0, top - 0.42, D + 0.42], 0.012, 4);
  o.lantern(-1.0, top - 0.78, D + 0.42, 1.25);
  // 粗樹枝（掛鞦韆的位置照舊）
  const [bx, by] = [TX - 2.3, P + WALL - 0.2];
  limb(BARK, [[TX + 0.1, by - 0.25, TZ + 0.1], [TX - 0.8, by + 0.1, TZ + 0.45], [bx - 0.1, by + 0.06, TZ + 0.6], [bx - 0.75, by + 0.32, TZ + 0.65]], 0.25, 0.08, 8, 9);
  for (const dx of [-0.3, 0.3]) o.k.add(new THREE.TorusGeometry(0.145, 0.028, 4, 12), 0xd9b983, [bx + dx, by + 0.07, TZ + 0.6], [0, PI / 2, 0]);
  limb(BARK2, [[cx(5.2), 5.0, cz(5.2)], [-2.6, 6.1, 0.8], [-1.6, 6.9, 0.2]], 0.22, 0.1, 7, 6);
  // 樹冠：照原本的多角形葉團，每一團多切幾刀、上面亮下面暗，邊邊冒出幾片小葉子
  const TOP = P + WALL + RH;
  // 葉子（作者 12/29 11:16 選 C）：每一團由 6 個大小不同的多角形擠成一朵蓬蓬的，上面亮、下面暗；包在別團裡面看不到的面不畫
  const crown = [
    [-1.6, TOP + 1.5, -1.2, 2.0], [0.4, TOP + 1.2, -1.0, 1.6], [-0.4, TOP + 2.6, -0.8, 1.5], [1.9, TOP + 0.75, -0.8, 1.3],
    [-3.3, TOP + 0.9, 1.2, 1.4], [-2.8, TOP - 0.5, 0.9, 1.0], [-3.0, TOP + 1.6, -1.9, 1.3], [0.8, TOP + 2.3, 0.6, 1.1],
    [-1.4, TOP + 1.05, 1.2, 1.0], [3.0, TOP - 0.3, 0.2, 0.9], [-2.4, TOP - 0.3, 2.0, 0.75], [1.6, TOP + 1.6, -2.0, 1.2], [bx - 0.6, by + 0.5, TZ + 0.65, 0.85],
  ];
  const lumps = [];
  crown.forEach(([x, y, z, r], n) => {
    const i = n === 12 ? 3 : n;
    [[0, 0, 0, 0.82], [0.52, -0.08, 0.3, 0.56], [-0.5, -0.05, 0.34, 0.54], [0.05, 0.42, 0.1, 0.6], [0.1, -0.1, -0.55, 0.56], [-0.2, 0.05, 0.62, 0.46]].forEach(([a, b, c, q], e) => {
      const [cs, sn] = [cos(i * 1.3), sin(i * 1.3)];
      lumps.push({ x: x + (a * cs + c * sn) * r, y: y + b * r * 0.9, z: z + (c * cs - a * sn) * r, q: r * q, r, e, i, cy: y });
    });
  });
  const inside = (p, me) => lumps.some((l) => l !== me && ((p[0] - l.x) / l.q) ** 2 + ((p[1] - l.y) / (l.q * 0.84)) ** 2 + ((p[2] - l.z) / l.q) ** 2 < 0.8);
  for (const l of lumps) {
    const g = new THREE.IcosahedronGeometry(l.q, 1);
    const u = g.index ? g.toNonIndexed() : g;
    u.scale(1, 0.84, 1);
    u.rotateY(l.i * 1.3);
    u.translate(l.x, l.y, l.z);
    u.computeVertexNormals();
    const [pp, nn] = [u.attributes.position, u.attributes.normal];
    const by = [[], [], [], []];
    for (let q = 0; q < pp.count; q += 3) {
      const m = [0, 1, 2].map((d) => (pp.getComponent(q, d) + pp.getComponent(q + 1, d) + pp.getComponent(q + 2, d)) / 3);
      if (inside(m, l)) continue;
      const s = nn.getY(q) * 0.7 + ((m[1] - l.cy) / l.r) * 1.2;
      by[s > 0.6 ? 0 : s > 0.12 ? 1 : s > -0.4 ? 2 : 3].push(q);
    }
    const base = new THREE.Color(LEAFS[l.i % 4]).multiplyScalar(0.95 + ((l.e * 3) % 4) * 0.045);
    by.forEach((list, t) => {
      if (!list.length) return;
      const [A, B] = [[], []];
      for (const q of list) for (let e = 0; e < 3; e++) A.push(pp.getX(q + e), pp.getY(q + e), pp.getZ(q + e)), B.push(nn.getX(q + e), nn.getY(q + e), nn.getZ(q + e));
      const m = new THREE.BufferGeometry();
      m.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
      m.setAttribute('normal', new THREE.Float32BufferAttribute(B, 3));
      o.k.add(m, base.clone().multiplyScalar([1.16, 1.04, 0.92, 0.8][t]));
    });
  }
  if (noSwing) return; // 營地裡：鞦韆另外做（會盪、可以坐）
  for (const d of [-0.3, 0.3]) o.rod(0xd9b983, [bx + d, by, TZ + 0.6], [bx + d, 0.5, TZ + 0.6], 0.02, 5);
  o.k.box(PALE, [0.78, 0.07, 0.36], [bx, 0.5, TZ + 0.6], undefined, 0.03);
}

