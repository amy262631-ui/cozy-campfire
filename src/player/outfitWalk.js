import * as THREE from 'three';
import { C, F, R, TAU, add, bodyR, bow, grp, lat, line, mix, on, regWear, skin, sleeve, sp } from './outfitPass.js';

/**
 * 👕 2、3 月一般造型（大家都能買；作者 12/23 看過模擬圖選的；原始檔 docs/設計_一般造型2月3月.js.txt、設計_毛線帽3款.js.txt）
 *   2 月 冬日牛角扣：牛角扣大衣、麻花大毛球帽（往後戴、露出瀏海）、格紋翻領短靴
 *   3 月 春日散步：針織外套、報童帽、👜 側背包 2 款（玩家 12/21 建議的；斜背，跟外套、帽子一起穿）
 *   ⚡ 跟月票造型一樣：整件烤成一塊、同一件同一色大家共用
 */
/* ── 牛角扣大衣 ── */
function duffel(g, o) {
  const m = C(o.c1, { roughness: 0.95 }),
    d = C(mix(o.c1, 0, 0.16)),
    ln = C(o.lin);
  skin(g, m, 0.62, 1.75, 0, TAU, 0.02);
  lat(
    g,
    [
      [bodyR(0.34) + 0.021, 0.345],
      [bodyR(0.29) + 0.035, 0.29],
      [0.4, 0.19],
      [0.412, 0.125],
    ],
    m,
    1 / 1.02,
  );
  lat(
    g,
    [
      [0.405, 0.14],
      [0.414, 0.12],
      [0.402, 0.113],
    ],
    d,
    1 / 1.02,
  );
  // 前面的門襟、下擺開口露出格紋內裡
  const cz = (y) =>
    y > 0.33
      ? bodyR(y) / 1.02 + 0.024
      : [
          [0.33, 0.372],
          [0.29, 0.378],
          [0.19, 0.396],
          [0.12, 0.408],
        ].reduce((a, b, k, L) => (k && y <= L[k - 1][0] && y >= b[0] ? L[k - 1][1] + ((b[1] - L[k - 1][1]) * (L[k - 1][0] - y)) / (L[k - 1][0] - b[0]) : a), 0.372);
  line(
    g,
    [0.56, 0.47, 0.38, 0.3, 0.2, 0.122].map((y) => [0.028, y, cz(y) + 0.002]),
    0.0075,
    d,
  );
  // 大口袋（有蓋子）
  for (const s2 of [-1, 1]) {
    const a = s2 * 0.72,
      r = 0.395;
    const k = grp(g, Math.sin(a) * r, 0.225, Math.cos(a) * r * 0.985, 1, a);
    k.rotation.x = 0;
    add(k, new THREE.CapsuleGeometry(0.05, 0.035, 5, 14), d, 0, -0.012, 0, 1.05, 0.8, 0.22);
    add(k, new THREE.BoxGeometry(0.118, 0.036, 0.02), m, 0, 0.032, 0.012);
    sp(k, 0.009, C(o.horn), 0, 0.024, 0.026);
  }
  // 牛角扣三組：皮繩＋牛角
  for (const y of [0.485, 0.4, 0.315]) {
    const z = cz(y) + 0.012;
    for (const s2 of [-1, 1]) {
      const p = add(g, new THREE.BoxGeometry(0.03, 0.034, 0.01), C(o.strap), s2 * 0.088, y, z - 0.012 - (y > 0.45 ? 0.012 : 0.004));
      p.rotation.set(-(y - 0.36) * 1.5, s2 * 0.25, Math.PI / 4);
      line(
        g,
        [
          [s2 * 0.088, y + 0.007, z - 0.004],
          [s2 * 0.045, y + 0.009, z + 0.006],
          [s2 * 0.012, y, z + 0.006],
          [s2 * 0.045, y - 0.009, z + 0.006],
          [s2 * 0.088, y - 0.007, z - 0.004],
        ],
        0.0042,
        C(o.rope),
      );
    }
    const h = add(g, new THREE.CapsuleGeometry(0.0115, 0.055, 5, 12), C(o.horn, { roughness: 0.35 }), 0, y, z + 0.012);
    h.rotation.z = F + 0.12;
    for (const s2 of [-1, 1]) sp(g, 0.0078, C(0xf6ead2), s2 * 0.036, y + s2 * 0.0045, z + 0.012);
  }
  // 立領＋後面的連帽（垂下來）
  lat(
    g,
    [
      [0.232, 0.565],
      [0.238, 0.6],
      [0.215, 0.635],
      [0.2, 0.63],
    ],
    m,
    1,
  );
  lat(
    g,
    [
      [0.2, 0.63],
      [0.188, 0.59],
    ],
    ln,
    1,
  );
  const hd = grp(g, 0, 0.545, -0.245);
  const h1 = sp(hd, 0.19, m, 0, -0.005, -0.02, 1.15, 0.72, 0.62);
  h1.rotation.x = 0.35;
  const op = add(hd, new THREE.SphereGeometry(0.165, 24, 12, 0, TAU, 0, F), ln, 0, 0.055, 0.02, 1.12, 0.45, 0.62);
  op.rotation.x = 0.15;
  const rim = add(hd, new THREE.TorusGeometry(0.178, 0.028, 10, 30), C(o.fur, { roughness: 1 }), 0, 0.065, 0.015, 1.12, 0.68, 1.5);
  rim.rotation.x = F + 0.12;
}
/* ── 格紋翻領短靴 ── */
function boots(g, o) {
  const m = C(o.c1, { roughness: 0.6 });
  sp(g, 0.115, m, 0, -0.012, 0.034, 1.04, 0.56, 1.46);
  add(g, new THREE.CylinderGeometry(0.088, 0.097, 0.085, 22), m, 0, 0.045, -0.012);
  add(g, new THREE.CylinderGeometry(0.121, 0.124, 0.028, 24), C(o.sole), 0, -0.056, 0.034, 1.04, 1, 1.46);
  // 翻下來的格紋：寬寬一圈往外張，穿上後才不會整圈被肚子擋住（作者 12/23 說可以）
  const k = grp(g, 0, 0.069, 0.012);
  k.rotation.x = -0.05;
  const r0 = 0.112;
  const r1 = 0.14;
  const H = 0.062;
  add(k, new THREE.CylinderGeometry(r0, r1, H, 28, 1, true), C(o.plaid));
  const at = (t, u = 0.002) => r1 + (r0 - r1) * t + u;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.31;
    line(k, [[Math.sin(a) * at(0), -H / 2, Math.cos(a) * at(0)], [Math.sin(a) * at(0.5), 0, Math.cos(a) * at(0.5)], [Math.sin(a) * at(1), H / 2, Math.cos(a) * at(1)]], 0.0062, C(o.p2), 2);
  }
  add(k, new THREE.TorusGeometry(at(0.5), 0.006, 5, 28), C(o.p2), 0, 0, 0).rotation.x = F;
  for (const t of [0.24, 0.76]) add(k, new THREE.TorusGeometry(at(t), 0.003, 5, 28), C(o.p3), 0, (t - 0.5) * H, 0).rotation.x = F;
  add(k, new THREE.TorusGeometry(r1 - 0.002, 0.0125, 7, 28), C(o.fur, { roughness: 1 }), 0, -H / 2, 0).rotation.x = F; // 翻領邊一圈絨毛
  add(k, new THREE.TorusGeometry(0.1, 0.018, 7, 24), C(o.fur, { roughness: 1 }), 0, H / 2 + 0.004, 0).rotation.x = F;
  bow(g, 0, 0.066, 0.15, 0.5, o.lace, true);
}
/* ── 針織開襟外套 ── */
function cardi(g, o) {
  skin(g, C(0xfffdf8), 0.6, 1.8, F - 0.6, 1.2, 0.004);
  for (let i = 0; i < 5; i++) {
    const y = 0.53 - i * 0.055;
    line(
      g,
      [-0.45, -0.22, 0, 0.22, 0.45].map((a) => on(a, y, 0.006)),
      0.004,
      C(o.tee),
    );
  }
  // 粗針織：一條一條的紋路
  const p0 = F + 0.42,
    pl = TAU - 0.84;
  const geo = new THREE.SphereGeometry(R + 0.022, 138, 9, p0, pl, 0.62, 1.3),
    P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i);
    const a = Math.atan2(z, x),
      k = 1 + 0.011 * Math.sin(a * 46);
    P.setX(i, x * k);
    P.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  add(g, geo, C(o.c1, { roughness: 1 }), 0, 0.36, 0, 1.02, 0.88, 1);
  // 領口到下擺一圈羅紋＋下擺
  for (const s2 of [-1, 1])
    line(g, [[s2 * 0.1, 0.612, -0.15], [s2 * 0.185, 0.6, 0.02], on(s2 * 0.6, 0.545, 0.024), on(s2 * 0.42, 0.45, 0.03), on(s2 * 0.41, 0.33, 0.03), on(s2 * 0.44, 0.2, 0.03)], 0.0215, C(o.rib), 26);
  {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = 0.44 + (i / 30) * (TAU - 0.88);
      pts.push(on(a, 0.178, 0.028));
    }
    line(g, pts, 0.026, C(o.rib), 60);
  }
  for (const y of [0.42, 0.35, 0.28, 0.215]) {
    const [x, yy, z] = on(-0.41, y, 0.052);
    sp(g, 0.0145, C(o.btn, { roughness: 0.35 }), x, yy, z, 1, 1, 0.55);
  }
  // 口袋＋刺繡小鬱金香
  for (const s2 of [-1, 1]) {
    const a = s2 * 0.86;
    const [x, y, z] = on(a, 0.265, 0.026);
    const k = grp(g, x, y, z, 1, a);
    k.rotation.order = 'YXZ';
    k.rotation.x = 0.28;
    add(k, new THREE.CapsuleGeometry(0.045, 0.03, 5, 14), C(o.c1, { roughness: 1 }), 0, 0, 0, 1.1, 0.85, 0.2);
    add(k, new THREE.CapsuleGeometry(0.009, 0.085, 4, 8), C(o.rib), 0, 0.047, 0.006).rotation.z = F;
    for (const [dx, c] of [
      [-0.02, o.t1],
      [0.02, o.t2],
    ]) {
      line(
        k,
        [
          [dx, -0.03, 0.013],
          [dx, 0.0, 0.014],
        ],
        0.003,
        C(0x6aa05a),
      );
      for (const q of [-1, 0, 1]) sp(k, 0.0105, C(c), dx + q * 0.0075, 0.008, 0.014, 0.75, 1.35, 0.5).rotation.z = -q * 0.3;
      sp(k, 0.009, C(0x6aa05a), dx + 0.009, -0.018, 0.013, 0.5, 1.2, 0.4).rotation.z = -0.6;
    }
  }
}
/* ── 報童帽（12/25 作者「不夠服貼」：帽圈貼著頭、帽身小一點、帽簷往下彎） ── */
function newsboy(g0, o) {
  const g = grp(g0, 0, 0.03, -0.03);
  g.rotation.set(-0.37, 0, -0.05); // 往後戴：瀏海露出來
  const a = new THREE.Color(o.c1),
    b = new THREE.Color(o.c2),
    c = new THREE.Color();
  const geo = new THREE.SphereGeometry(0.425, 96, 20, 0, TAU, 0, Math.PI * 0.64),
    P = geo.attributes.position,
    col = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      q = Math.atan2(z, x);
    const k = 1 + 0.02 * Math.abs(Math.cos(q * 4)) * Math.min(1, (1 - y / 0.425) * 2) - 0.02;
    P.setX(i, x * k);
    P.setZ(i, z * k);
    const s1 = ((((q / TAU) * 32) % 1) + 1) % 1 < 0.16,
      s2 = (Math.acos(y / 0.425) * 9) % 1 < 0.17;
    c.copy(a);
    if (s1) c.lerp(b, 0.5);
    if (s2) c.lerp(b, 0.5);
    c.toArray(col, col.length);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  add(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), 0, 0.215, -0.01, 1.07, 0.5, 1);
  add(g, new THREE.CylinderGeometry(0.352, 0.366, 0.075, 48, 1, true), C(o.band, { side: THREE.DoubleSide }), 0, 0.15, 0, 1.1, 1, 1.02);
  // 帽簷：從帽圈前面長出來，往前往下彎
  const [nu, nv] = [6, 26];
  const [vp, vi, rim] = [[], [], []];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const t = (j / nv) * 2 - 1;
      const w = t * 1.02;
      const u = i / nu;
      const r = u * 0.15 * Math.sqrt(Math.max(0, 1 - t * t));
      const p = [Math.sin(w) * (0.39 + r * 0.7), 0.14 - 0.095 * u ** 1.3 * Math.sqrt(Math.max(0, 1 - t * t)) - 0.02 * t * t, Math.cos(w) * (0.362 + r)];
      vp.push(...p);
      if (i === nu) rim.push(p);
      if (i && j) {
        const e = i * (nv + 1) + j;
        vi.push(e - nv - 2, e - 1, e - nv - 1, e - 1, e, e - nv - 1);
      }
    }
  const vg = new THREE.BufferGeometry();
  vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  vg.setIndex(vi);
  vg.computeVertexNormals();
  add(g, vg, C(o.band, { side: THREE.DoubleSide }));
  line(g, rim, 0.011, C(o.band), 40);
  sp(g, 0.03, C(o.band), 0, 0.43, -0.01, 1, 0.6, 1);
  sp(g, 0.012, C(o.btn), 0.3, 0.155, 0.272);
}
/* ── 側背包 ── */
/** 👜 側背包掛的位置：貼著身體側前方（作者 12/23「離身體有點太遠」），穿大裙子時高一點、貼著裙子；fitTo：'wide' 大裙子、'bare' 沒穿衣服、不給＝一般衣服外面 */
const BAG_A = 1.22;
const bagAt = (fitTo) => (fitTo === 'wide' ? { r: 0.445, y: 0.27, tilt: -0.22, k: 0.034 } : fitTo === 'bare' ? { r: 0.352, y: 0.2, tilt: 0.16, k: -0.006 } : { r: 0.372, y: 0.2, tilt: 0.16, k: 0.034 });
const bagGrp = (g, fitTo) => {
  const k = bagAt(fitTo);
  const b = grp(g, Math.sin(BAG_A) * k.r, k.y, Math.cos(BAG_A) * k.r, BAG_A, 1.18);
  b.rotation.order = 'YXZ';
  b.rotation.x = k.tilt;
  return b;
};
const strap = (g, o, fitTo) => {
  // 斜背：右肩（-x）→ 左腰（+x），前後各一條
  for (const z of [1, -1]) {
    const L = [
      [-0.17, 0.625, 0.04 * z],
      [-0.2, 0.585, 0.14 * z],
    ];
    for (const [a, y] of [
      [-0.42, 0.52],
      [-0.1, 0.44],
      [0.3, 0.36],
      [0.62, fitTo === 'wide' ? 0.35 : 0.315],
      ...(z < 0 ? [[1.05, fitTo === 'wide' ? 0.34 : 0.295], [1.4, fitTo === 'wide' ? 0.34 : 0.285]] : []),
    ]) {
      const p = on(a, y, bagAt(fitTo).k - (fitTo === 'bare' && y > 0.42 ? 0.026 : 0));
      L.push([p[0], p[1], p[2] * z]);
    }
    // 接到包包上緣的兩個角（前面那條接前角、後面那條接後角）
    const k = bagAt(fitTo);
    L.push([Math.sin(BAG_A) * k.r - Math.cos(BAG_A) * 0.085 * z, k.y + 0.082, Math.cos(BAG_A) * k.r + Math.sin(BAG_A) * 0.085 * z]);
    const cu = new THREE.CatmullRomCurve3(L.map((p) => new THREE.Vector3(...p))),
      n = 22,
      vv = [],
      ix = [];
    for (let i = 0; i <= n; i++) {
      const p = cu.getPoint(i / n),
        t = cu.getTangent(i / n),
        nn = new THREE.Vector3(p.x, (p.y - 0.36) * 1.2, p.z).normalize(),
        bb = new THREE.Vector3().crossVectors(t, nn).normalize().multiplyScalar(0.017);
      for (const [e, k] of [
        [-1, 0.003],
        [-1, 0.012],
        [1, 0.012],
        [1, 0.003],
      ])
        vv.push(p.x + bb.x * e + nn.x * k, p.y + bb.y * e + nn.y * k, p.z + bb.z * e + nn.z * k);
      if (i < n)
        for (let j = 0; j < 3; j++) {
          const u = i * 4 + j;
          ix.push(u, u + 4, u + 1, u + 1, u + 4, u + 5);
        }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3));
    q.setIndex(ix);
    q.computeVertexNormals();
    add(g, q, C(o.strap));
  }
};
function bagA(g, o, fitTo) {
  strap(g, o, fitTo);
  const b = bagGrp(g, fitTo);
  const s = new THREE.Shape(),
    w = 0.092,
    h = 0.068,
    r = 0.026;
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h);
  s.lineTo(-w, h);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  const e = add(b, new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.012, bevelSegments: 3 }), C(o.c1, { roughness: 0.6 }), 0, 0, -0.03);
  const fl = new THREE.Shape();
  fl.moveTo(-w - 0.006, h + 0.012);
  fl.lineTo(w + 0.006, h + 0.012);
  fl.lineTo(w + 0.006, 0.012);
  fl.quadraticCurveTo(w, -0.03, w - 0.045, -0.032);
  fl.lineTo(-w + 0.045, -0.032);
  fl.quadraticCurveTo(-w, -0.03, -w - 0.006, 0.012);
  add(b, new THREE.ExtrudeGeometry(fl, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 }), C(mix(o.c1, 0xffffff, 0.12), { roughness: 0.55 }), 0, 0, 0.044);
  add(b, new THREE.BoxGeometry(w * 2 + 0.02, 0.016, 0.1), C(mix(o.c1, 0xffffff, 0.12)), 0, h + 0.012, 0.004);
  const gd = C(0xf2c14e, { metalness: 0.5, roughness: 0.3 });
  sp(b, 0.015, gd, 0, -0.014, 0.066, 1, 1, 0.6);
  // 車線
  line(
    b,
    [
      [-w + 0.004, 0.05, 0.0625],
      [-w + 0.004, 0.012, 0.0625],
      [-w + 0.048, -0.023, 0.0625],
      [w - 0.048, -0.023, 0.0625],
      [w - 0.004, 0.012, 0.0625],
      [w - 0.004, 0.05, 0.0625],
    ],
    0.0022,
    C(o.stitch),
    40,
  );
  // 小鈴蘭吊飾
  line(
    b,
    [
      [0.07, 0.07, 0.05],
      [0.088, 0.02, 0.075],
      [0.085, -0.02, 0.08],
    ],
    0.003,
    C(0x6aa05a),
  );
  for (const [x, y] of [
    [0.083, -0.03],
    [0.099, -0.012],
    [0.074, -0.052],
  ]) {
    sp(b, 0.0145, C(0xfffdf6), x, y, 0.083, 1, 1.05, 1);
  }
  for (const k of [-1, 1]) add(b, new THREE.TorusGeometry(0.014, 0.004, 6, 14), gd, k * (w + 0.004), h + 0.02, 0).rotation.y = F;
}
function bagB(g, o, fitTo) {
  strap(g, o, fitTo);
  const b = bagGrp(g, fitTo);
  // 小雛菊圓包：花瓣一圈、中間黃黃的臉
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const p = sp(b, 0.044, C(o.c1, { roughness: 0.95 }), Math.cos(a) * 0.073, Math.sin(a) * 0.073, -0.004, 1.15, 0.8, 0.72);
    p.rotation.z = a;
  }
  sp(b, 0.071, C(o.c2, { roughness: 0.9 }), 0, 0, 0.006, 1, 1, 0.62);
  for (const k of [-1, 1]) {
    sp(b, 0.0075, C(0x4a3426), k * 0.022, 0.008, 0.049);
    sp(b, 0.0095, C(0xf59a7a), k * 0.038, -0.008, 0.044, 1.2, 0.8, 0.5);
  }
  add(b, new THREE.TorusGeometry(0.0085, 0.0026, 6, 12, Math.PI), C(0x4a3426), 0, -0.004, 0.0505).rotation.z = Math.PI;
  line(
    b,
    [
      [-0.05, 0.088, -0.002],
      [0, 0.1, -0.002],
      [0.05, 0.088, -0.002],
    ],
    0.0045,
    C(o.strap),
  );
}

/* ── 毛線帽：往後戴、露出瀏海，頭頂蓬蓬的 ── */
const gs = (x, s) => Math.exp((-x * x) / (2 * s * s));
let knitTex = null;
/** 🧶 麻花針織的貼圖：灰階的凹凸（跟帽子顏色相乘），一圈重複 11 條；全部的帽子共用一張 */
function knitMap() {
  if (knitTex) return knitTex;
  const W = 96;
  const H = 256;
  const h = (u, v) => {
    const f = (((u % 1) + 1) % 1) - 0.5;
    const a = 0.15 * Math.sin(v * TAU * 4);
    const front = Math.cos(v * TAU * 4) > 0; // 兩股輪流在上面，看起來才是編的
    const s1 = gs(f - a, 0.085);
    const s2 = gs(f + a, 0.085);
    return Math.max(s1 * (front ? 1 : 0.82), s2 * (front ? 0.82 : 1)) + 0.55 * gs(Math.abs(f) - 0.42, 0.035) + 0.05 * Math.sin(v * TAU * 46 + Math.abs(f - a) * 26);
  };
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  const im = x.createImageData(W, H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = i / W;
      const v = 1 - j / H;
      const k = h(u, v);
      const l = 0.82 + 0.18 * Math.min(1, k) + (h(u + 0.03, v) - h(u - 0.03, v)) * 0.16 - (h(u, v + 0.006) - h(u, v - 0.006)) * 0.14;
      const c = Math.max(0, Math.min(255, l * 255));
      im.data.set([c, 255 - (255 - c) * 1.12, 255 - (255 - c) * 1.35, 255], (j * W + i) * 4); // 凹下去的地方偏暖，淺色帽子才不會灰灰的
    }
  x.putImageData(im, 0, 0);
  knitTex = new THREE.CanvasTexture(cv);
  knitTex.colorSpace = THREE.SRGBColorSpace;
  knitTex.wrapS = THREE.RepeatWrapping;
  knitTex.repeat.x = 11;
  knitTex.anisotropy = 4;
  return knitTex;
}
/** 🧶 毛線球：兩百多條短短的圓頭毛線往外擠成一球（深淺不一、長短不一，光影照整顆球算才會軟軟的） */
function yarnBall(g, x, y, z, R0, col) {
  const N = 230;
  const S = 6;
  const pos = [];
  const nor = [];
  const cl = [];
  const idx = [];
  const rnd = (i) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;
  const lo = new THREE.Color(mix(col, 0x9a7452, 0.5));
  const c = new THREE.Color();
  const d = new THREE.Vector3();
  const u = new THREE.Vector3();
  const w = new THREE.Vector3();
  const q = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const v = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - v * v);
    const a = i * 2.39996;
    d.set(Math.cos(a) * r + (rnd(i) - 0.5) * 0.22, v + (rnd(i + 500) - 0.5) * 0.22, Math.sin(a) * r + (rnd(i + 900) - 0.5) * 0.22).normalize();
    u.set(d.z, 0.31, -d.x).cross(d).normalize();
    w.crossVectors(d, u);
    const L = R0 * (0.95 + 0.11 * rnd(i + 77));
    const hi = new THREE.Color(mix(col, 0xc9a884, 0.22 * rnd(i + 33)));
    const b = pos.length / 3;
    // 一條毛線頭：根部細、頭圓圓的
    for (const [k, wd, t] of [[0.6, 0.075, 0], [0.9, 0.125, 0.75], [0.98, 0.09, 1]])
      for (let m = 0; m < S; m++) {
        const e = (m / S) * TAU;
        n.copy(u).multiplyScalar(Math.cos(e)).addScaledVector(w, Math.sin(e));
        q.copy(d).multiplyScalar(L * k).addScaledVector(n, R0 * wd);
        pos.push(q.x, q.y, q.z);
        n.multiplyScalar(0.55).add(d).normalize();
        nor.push(n.x, n.y, n.z);
        c.lerpColors(lo, hi, t).toArray(cl, cl.length);
      }
    pos.push(d.x * L, d.y * L, d.z * L);
    nor.push(d.x, d.y, d.z);
    hi.toArray(cl, cl.length);
    for (let m = 0; m < S; m++) {
      const e = (m + 1) % S;
      for (const o of [0, S]) idx.push(b + o + m, b + o + e, b + o + S + m, b + o + e, b + o + S + e, b + o + S + m);
      idx.push(b + 2 * S + m, b + 2 * S + e, b + 3 * S);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  geo.setIndex(idx);
  sp(g, R0 * 0.8, C(mix(col, 0x9a7452, 0.4)), x, y, z);
  add(g, geo, C(col, { roughness: 1 }), x, y, z);
}
function knit(g0, o, st = 0) {
  const g = grp(g0, 0, 0.105, -0.055);
  g.rotation.x = -0.44;
  const m = C(o.c1, { roughness: 1 }),
    w = C(o.c2, { roughness: 1 }),
    b = C(o.c3 ?? mix(o.c1, 0xffffff, 0.1), { roughness: 1 });
  const PR = [
      [0.392, 0.0],
      [0.41, 0.06],
      [0.408, 0.13],
      [0.385, 0.21],
      [0.342, 0.29],
      [0.275, 0.365],
      [0.187, 0.425],
      [0.09, 0.458],
      [0, 0.463],
    ],
    cu = new THREE.CatmullRomCurve3(PR.map((p) => new THREE.Vector3(p[0], p[1], 0)));
  const geo = new THREE.LatheGeometry(
      cu.getPoints(16).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
      88,
    ),
    P = geo.attributes.position,
    NC = 11;
  // 麻花的凹凸只做輪廓（一股一股鼓起來），細的織紋用貼圖
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      t = y / 0.463,
      r = Math.hypot(x, z) || 1e-6;
    const u = geo.attributes.uv.getX(i) * NC;
    const h = 0.018 * Math.sin(Math.PI * (u - Math.floor(u))) ** 0.6 * Math.min(1, r / 0.2) * Math.min(1, (1 - t) * 5 + 0.2);
    const k = 1 + h / r;
    P.setXYZ(i, x * k * 1.08, y + h * 0.35 * t, z * k + 0.02 * t * t);
  }
  geo.computeVertexNormals();
  add(g, geo, C(o.c1, { map: knitMap() }), 0, 0.03, 0);
  // 反摺的羅紋帽簷（厚厚一圈）
  const c2 = [
      [0.398, -0.045],
      [0.43, -0.052],
      [0.452, -0.03],
      [0.458, 0.02],
      [0.452, 0.062],
      [0.43, 0.08],
      [0.405, 0.07],
    ].map((p) => new THREE.Vector2(...p)),
    cg = new THREE.LatheGeometry(new THREE.SplineCurve(c2).getPoints(9), 162),
    Q = cg.attributes.position;
  for (let i = 0; i < Q.count; i++) {
    const x = Q.getX(i),
      y = Q.getY(i),
      z = Q.getZ(i),
      q = Math.atan2(z, x),
      r = Math.hypot(x, z);
    const k = 1 + (0.0105 * Math.abs(Math.sin(q * 27)) - 0.004) / r;
    Q.setXYZ(i, x * k * 1.08, y, z * k);
  }
  cg.computeVertexNormals();
  add(g, cg, b, 0, 0.02, 0);
  yarnBall(g, 0, 0.575, 0.03, 0.135, o.c2);
}
const DF = [
  { c1: 0xc79a62, lin: 0xb8453c, strap: 0x6a4630, rope: 0x6a4630, horn: 0x8a5a34, fur: 0xfff4e2 },
  { c1: 0x33405f, lin: 0xc9a24a, strap: 0x8a5a34, rope: 0xe9dcc0, horn: 0xb98a58, fur: 0xf2efe8 },
  { c1: 0xa8485a, lin: 0xf0dcc0, strap: 0x5a3426, rope: 0x5a3426, horn: 0xc79a62, fur: 0xfff4ee },
];
const KN = [
  { c1: 0xf1e3c6, c2: 0xffffff, c3: 0xe6d2ab },
  { c1: 0xb8453c, c2: 0xfff6e8, c3: 0xa53a33 },
  { c1: 0x3a4a6e, c2: 0xfff6e8, c3: 0x33415f },
];
const BT = [
  { c1: 0x8a5a34, sole: 0x4a3222, plaid: 0xc0463c, p2: 0x7a2a2a, p3: 0xf6e2b8, fur: 0xfff4e2, lace: 0xfff0d8 },
  { c1: 0x3a3634, sole: 0x22201f, plaid: 0x33405f, p2: 0x1f2a44, p3: 0xf0d890, fur: 0xf2efe8, lace: 0xf2efe8 },
  { c1: 0xd8b48a, sole: 0x8a6a4a, plaid: 0xe9a9b4, p2: 0xc77a8a, p3: 0xffffff, fur: 0xfffaf6, lace: 0xffffff },
];
const CD = [
  { c1: 0xf3e6c8, rib: 0xe6d2a6, btn: 0x9a6a40, tee: 0x8fb3d0, t1: 0xe8657a, t2: 0xf6b93f },
  { c1: 0xa9c6a0, rib: 0x8fb086, btn: 0xfff6e4, tee: 0xf0b8a0, t1: 0xfff3d6, t2: 0xf39ab0 },
  { c1: 0xb9a7d8, rib: 0xa08bc6, btn: 0xfff6e4, tee: 0xf6d27a, t1: 0xfff3d6, t2: 0xf6a8c0 },
];
const NB = [
  { c1: 0xb08a5c, c2: 0x6e4d30, band: 0x8f6c46, btn: 0xf2c14e },
  { c1: 0x7f9a78, c2: 0x4c6a4a, band: 0x66835f, btn: 0xf2c14e },
  { c1: 0x8d84a8, c2: 0x5c5478, band: 0x756c90, btn: 0xf2c14e },
];
const BA = [
  { c1: 0x9a6238, strap: 0x7a4a2a, stitch: 0xf6dfb4 },
  { c1: 0x5f8560, strap: 0x46684a, stitch: 0xf6ecc8 },
  { c1: 0xc9788a, strap: 0xa85a6e, stitch: 0xffeef2 },
];
const BB = [
  { c1: 0xfffaf0, c2: 0xf8c94e, strap: 0xe0b050 },
  { c1: 0xf8b8c8, c2: 0xfbe08a, strap: 0xd88aa0 },
  { c1: 0xb8d4f0, c2: 0xfbe08a, strap: 0x86a8cc },
];

regWear('duffel', duffel, DF, (g, o) => sleeve(g, o.c1, mix(o.c1, 0, 0.16)));
regWear('knit', knit, KN);
regWear('plaidboots', boots, BT);
regWear('cardi', cardi, CD, (g, o) => sleeve(g, o.c1, o.rib));
regWear('newsboy', newsboy, NB);
regWear('bagA', bagA, BA);
regWear('bagB', bagB, BB);
regWear('bagA_w', (g, o) => bagA(g, o, 'wide'), BA); // 穿大裙子時掛高一點
regWear('bagB_w', (g, o) => bagB(g, o, 'wide'), BB);
regWear('bagA_b', (g, o) => bagA(g, o, 'bare'), BA); // 沒穿衣服時背帶貼著身體
regWear('bagB_b', (g, o) => bagB(g, o, 'bare'), BB);
