import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 🎫 2～4 月月票造型（作者 12/23 看過模擬圖「很好看」；模擬圖原始檔 docs/設計_月票造型2到4月.js.txt）
 *   2 月 🍓 草莓蛋糕洋裝、草莓吊帶褲、奶油草莓髮夾
 *   3 月 🌸 櫻花齊胸襦裙、青竹書生長衫、櫻花珍珠髮簪（跟 2/21～3/31 的櫻花造景一起）
 *   4 月 ⚓ 水手服百褶裙、學院西裝外套、學院蝴蝶結髮夾（日本 4 月開學季）
 *   座標：身體半徑 0.352、中心 y 0.36、前面 +z；頭、手的中心在 0
 *   ⚡ 每一件整件合成一塊（顏色寫在頂點）；同一件同一色只算一次，很多人穿也共用（name＝'pass' 的不會再被合併、也不要丟掉）
 */
const C = (color, o = {}) => ({ color, ...o }); // 只記顏色，最後一起烤進頂點
const R = 0.352,
  TAU = Math.PI * 2,
  F = Math.PI / 2;

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const bodyR = (y) => R * 1.02 * Math.sqrt(Math.max(0, 1 - ((y - 0.36) / (R * 0.88)) ** 2));
const add = (g, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
  const e = new THREE.Mesh(geo, m);
  e.position.set(x, y, z);
  e.scale.set(sx, sy, sz);
  g.add(e);
  return e;
};
const sp = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) =>
  add(g, r < 0.008 ? new THREE.OctahedronGeometry(r) : new THREE.SphereGeometry(r, ...(r < 0.018 ? [6, 4] : r < 0.026 ? [8, 5] : r < 0.04 ? [10, 7] : [14, 10])), m, x, y, z, sx, sy, sz);
const lat = (g, pts, m, sz = 0.95) =>
  add(
    g,
    new THREE.LatheGeometry(
      pts.map((p) => new THREE.Vector2(...p)),
      40,
    ),
    m,
    0,
    0,
    0,
    1,
    1,
    sz,
  );
const skin = (g, m, t0, t1, p0 = 0, pl = TAU, k = 0) => add(g, new THREE.SphereGeometry(R + k, 36, 12, p0, pl, t0, t1 - t0), m, 0, 0.36, 0, 1.02, 0.88, 1);
/** 身體表面上的一點：a 左右角度（0＝正前）、y 高度 */
const on = (a, y, k = 0.006) => {
  const r = bodyR(y) + k;
  return [Math.sin(a) * r, y, (Math.cos(a) * r) / 1.02];
};
const line = (g, pts, r, m, n = 14) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 5), m);
const grp = (g, x, y, z, s = 1, ry = 0) => {
  const o = new THREE.Group();
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  o.rotation.y = ry;
  g.add(o);
  return o;
};
function bow(g, x, y, z, s, c, tail = true) {
  const o = grp(g, x, y, z, s),
    m = C(c),
    d = C(mix(c, 0, 0.18));
  for (const k of [-1, 1]) {
    const e = sp(o, 0.05, m, k * 0.052, 0.006, 0, 1.15, 0.8, 0.45);
    e.rotation.z = k * 0.3;
    if (tail) {
      const t = add(o, new THREE.BoxGeometry(0.026, 0.075, 0.01), m, k * 0.024, -0.055, -0.004);
      t.rotation.z = k * 0.32;
    }
  }
  sp(o, 0.02, d, 0, 0, 0.012, 1, 1.1, 0.8);
  return o;
}
function berry(g, x, y, z, s, ry = 0, c = 0xe2374a) {
  const o = grp(g, x, y, z, s, ry);
  const p = [
    [0, -0.06],
    [0.018, -0.054],
    [0.036, -0.03],
    [0.046, 0],
    [0.044, 0.022],
    [0.03, 0.038],
    [0, 0.042],
  ];
  add(
    o,
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      10,
    ),
    C(c, { roughness: 0.4 }),
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      yy = 0.02 - 0.0078 * i,
      r = yy > -0.01 ? 0.046 : 0.046 + (yy + 0.01) * 0.62;
    sp(o, 0.0042, C(0xffe08a), Math.sin(a) * r, yy, Math.cos(a) * r, 0.8, 1.3, 0.8);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const l = sp(o, 0.018, C(0x5fae57), Math.sin(a) * 0.021, 0.042, Math.cos(a) * 0.021, 0.62, 0.3, 1.35);
    l.rotation.y = a;
  }
  add(o, new THREE.CylinderGeometry(0.004, 0.005, 0.022, 6), C(0x5fae57), 0, 0.054, 0);
  return o;
}
function puff(g, x, y, z, s, c = 0xfffaf0) {
  const o = grp(g, x, y, z, s),
    m = C(c, { roughness: 0.6 });
  for (let i = 0; i < 3; i++) add(o, new THREE.TorusGeometry(0.028 - 0.009 * i, 0.017 - 0.002 * i, 5, 10), m, 0, 0.006 + i * 0.017, 0).rotation.x = F;
  sp(o, 0.012, m, 0, 0.058, 0, 0.8, 1.4, 0.8);
  return o;
}

function sakura(g, x, y, z, s, c, a = 0, b = 0) {
  const o = grp(g, x, y, z, s);
  o.rotation.set(b, a, 0, 'YXZ');
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * TAU + F;
    const p = sp(o, 0.022, C(c, { roughness: 0.6 }), Math.cos(q) * 0.024, Math.sin(q) * 0.024, 0, 0.9, 1.1, 0.35);
    p.rotation.z = q - F;
  }
  sp(o, 0.009, C(0xffd45e), 0, 0, 0.007);
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * TAU + 0.3;
    sp(o, 0.0032, C(0xe0587e), Math.cos(q) * 0.016, Math.sin(q) * 0.016, 0.009);
  }
  return o;
}
const beltR = (g, y, h, c, k = 0.008) =>
  lat(
    g,
    [
      [bodyR(y - h / 2) + k, y - h / 2],
      [bodyR(y) + k + 0.004, y],
      [bodyR(y + h / 2) + k, y + h / 2],
    ],
    C(c),
    1 / 1.02,
  );

/* ───── 2 月 草莓 ───── */
function strawDress(g, o) {
  skin(g, C(o.top), 0.62, 1.87);
  const w = 0.285,
    rw = bodyR(w) + 0.005;
  lat(
    g,
    [
      [rw, 0.2],
      [0.45, 0.125],
      [0.485, 0.092],
      [0.482, 0.084],
    ],
    C(o.sponge),
  ); // 海綿蛋糕
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU;
    sp(g, 0.022, C(o.cream), Math.cos(a) * 0.478, 0.09, Math.sin(a) * 0.455, 1.15, 0.7, 1);
  }
  lat(
    g,
    [
      [rw, 0.25],
      [0.42, 0.17],
      [0.462, 0.135],
      [0.462, 0.128],
    ],
    C(o.cream),
  );
  lat(
    g,
    [
      [rw, w],
      [rw + 0.045, 0.245],
      [0.415, 0.195],
      [0.437, 0.17],
      [0.437, 0.163],
    ],
    C(o.c1, { roughness: 0.55 }),
  );
  // 往下滴的草莓醬
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU,
      l = [0.03, 0.052, 0.036, 0.06, 0.028][i % 5];
    sp(g, 0.03, C(o.c1, { roughness: 0.55 }), Math.cos(a) * 0.436, 0.17 - l * 0.35, Math.sin(a) * 0.415, 0.95, 0.6 + l * 13, 0.55).lookAt(Math.cos(a) * 3, 0.17, Math.sin(a) * 3);
  }
  // 裙子上一圈奶油＋草莓
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU,
      x = Math.sin(a) * 0.405,
      z = Math.cos(a) * 0.385;
    const p = puff(g, x, 0.212, z, 0.95, o.cream);
    p.rotation.set(Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6);
    berry(g, Math.sin(a) * 0.44, 0.262, Math.cos(a) * 0.42, 0.82, a, o.berry);
  }
  beltR(g, w + 0.005, 0.035, o.berry);
  // 奶油領＋胸前草莓蝴蝶結
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    sp(g, 0.036, C(o.cream), Math.sin(a) * 0.178, 0.592 + Math.cos(a) * -0.016, Math.cos(a) * 0.178 + 0.012, 1.1, 0.7, 1);
  }
  for (let i = 0; i < 3; i++) sp(g, 0.011, C(o.berry), ...on(0, 0.43 - i * 0.045, 0.004), 1, 1, 0.6);
  const b = bow(g, ...on(0, 0.505, 0.022), 1.45, o.c1);
  berry(b, 0, -0.002, 0.03, 0.62, 0, o.berry);
  bow(g, 0, 0.3, -0.37, 2.1, o.c1);
  for (const s of [-1, 1]) {
    sp(g, 0.098, C(o.c1, { roughness: 0.6 }), s * 0.3, 0.475, 0.01, 1, 0.82, 1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      sp(g, 0.02, C(o.cream), s * (0.335 + Math.cos(a) * 0.02 * 0) + s * Math.cos(a) * 0.052, 0.41 + Math.cos(a) * -0.026, 0.01 + Math.sin(a) * 0.068);
    }
  }
}
function strawOver(g, o) {
  skin(g, C(o.top), 0.62, 1.75);
  for (let i = 0; i < 5; i++) beltR(g, 0.585 - i * 0.062, 0.02, o.stripe, 0.002);
  const m = C(o.c1, { roughness: 0.9 });
  skin(g, m, 1.62, 2.9, 0, TAU, 0.03);
  skin(g, m, 2.05, 3.14, 0, TAU, 0.05); // 褲襠：包住圓圓的肚子
  skin(g, m, 1.08, 1.7, F - 0.62, 1.24, 0.01);
  skin(g, m, 1.32, 1.7, -F - 0.5, 1, 0.01);
  beltR(g, 0.335, 0.034, mix(o.c1, 0, 0.12), 0.026);
  for (const s of [-1, 1]) {
    line(g, [on(s * 0.52, 0.47, 0.014), on(s * 0.62, 0.56, 0.014), [s * 0.2, 0.64, 0.06], [s * 0.2, 0.645, -0.06], on(Math.PI - s * 0.55, 0.55, 0.014), on(Math.PI - s * 0.38, 0.4, 0.014)], 0.017, m);
    const [x, y, z] = on(s * 0.52, 0.465, 0.026);
    sp(g, 0.02, C(0xf2c14e, { metalness: 0.4, roughness: 0.3 }), x, y, z, 1, 1, 0.6);
    // 褲管
    add(g, new THREE.CylinderGeometry(0.13, 0.145, 0.1, 24, 1, true), m, s * 0.15, 0.085, 0.02);
    add(g, new THREE.TorusGeometry(0.146, 0.016, 8, 26), C(o.top), s * 0.15, 0.04, 0.02).rotation.x = F;
  }
  // 胸前草莓口袋
  const k = grp(g, ...on(0, 0.405, 0.018), 1);
  add(k, new THREE.CapsuleGeometry(0.05, 0.06, 6, 16), C(o.cream), 0, -0.005, -0.008, 1.15, 0.72, 0.28);
  berry(k, 0, 0.012, 0.018, 1.05, 0, o.berry);
  for (const s of [-1, 1]) {
    const [x, y, z] = on(s * 0.95, 0.24, 0.036);
    const p = add(g, new THREE.TorusGeometry(0.05, 0.008, 6, 18, Math.PI), C(o.cream), x, y, z);
    p.rotation.set(0, s * 0.95, Math.PI);
  }
  for (let i = 0; i < 7; i++) {
    const a = 0.9 + i * 0.75;
    if (a > 5.4) break;
    const [x, y, z] = on(a, 0.2 + (i % 2) * 0.06, 0.034);
    berry(g, x, y, z, 0.55, a, o.berry);
  }
}
function sleeve(g, c, cuffC) {
  add(g, new THREE.SphereGeometry(0.094, 14, 8, 0, TAU, 0, 2), C(c));
  const t = add(g, new THREE.TorusGeometry(0.086, 0.015, 6, 16), C(cuffC), 0, 0.094 * Math.cos(2), 0);
  t.rotation.x = F;
}
function wide(g, c, edge, len = 0.1, rad = 0.13) {
  add(g, new THREE.SphereGeometry(0.092, 14, 6, 0, TAU, 0, 1.45), C(c));
  lat(
    g,
    [
      [0.09, 0.015],
      [rad * 0.82, -len * 0.5],
      [rad, -len],
    ],
    C(c),
    1,
  );
  const t = add(g, new THREE.TorusGeometry(rad, 0.011, 8, 30), C(edge), 0, -len, 0);
  t.rotation.x = F;
}
function strawClip(h, o) {
  const p = new THREE.Vector3(-0.25, 0.225, 0.2),
    g = new THREE.Group();
  h.add(g);
  g.position.copy(p);
  g.lookAt(p.clone().multiplyScalar(2));
  g.scale.setScalar(1.25);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    sp(g, 0.022, C(o.cream), Math.cos(a) * 0.036, Math.sin(a) * 0.032 - 0.012, 0, 1, 1, 0.6);
  }
  berry(g, -0.012, 0.012, 0.03, 1, 0, o.berry).rotation.z = 0.35;
  const l = berry(g, 0.045, -0.02, 0.022, 0.62, 0, o.berry);
  l.rotation.z = -0.5;
  const b = bow(g, 0, -0.052, 0.012, 0.62, o.c1, false);
}

/* ───── 3 月 櫻花漢服 ───── */
function hanfu(g, o) {
  skin(g, C(o.top), 0.6, 1.7);
  // 齊胸長裙：上面深、下面淺（漸層），一道一道的褶子
  const pts = [
    [bodyR(0.475) + 0.012, 0.478],
    [bodyR(0.42) + 0.018, 0.42],
    [bodyR(0.34) + 0.032, 0.34],
    [0.42, 0.22],
    [0.452, 0.12],
    [0.462, 0.07],
  ];
  const geo = new THREE.LatheGeometry(
      new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0))).getPoints(10).map((p) => new THREE.Vector2(p.x, p.y)),
      72,
    ),
    P = geo.attributes.position,
    col = [],
    a = new THREE.Color(o.c1),
    b = new THREE.Color(o.c2),
    c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      q = Math.atan2(z, x),
      d = (0.48 - y) / 0.41;
    const k = 1 + Math.sin(q * 24) * 0.016 * d;
    P.setX(i, x * k);
    P.setZ(i, z * k * 0.95);
    c.copy(a).lerp(b, Math.pow(Math.min(1, d * 1.05), 1.1));
    c.toArray(col, col.length);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  add(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
  // 裙襬櫻花
  for (let i = 0; i < 15; i++) {
    const q = i * 2.4,
      y = 0.1 + ((i * 7) % 5) * 0.03,
      r = 0.468 - (y - 0.07) * 0.28;
    sakura(g, Math.sin(q) * r, y, Math.cos(q) * r * 0.95, 0.62 + (i % 3) * 0.2, o.fl[i % 3], q, -0.25);
  }
  // 交領
  for (const s of [1, -1]) {
    const top = s > 0 ? 0.02 : 0.012;
    line(g, [[s * 0.17, 0.6, -0.06], [s * 0.16, 0.585, 0.12], on(s * 0.3, 0.53, 0.01 + top), on(-s * 0.12, 0.475, 0.012 + top)], 0.02, C(s > 0 ? o.edge : mix(o.edge, 0xffffff, 0.35)));
  }
  // 胸前繫帶＋長長的帶子
  beltR(g, 0.462, 0.036, o.edge, 0.018);
  const bw = bow(g, ...on(0.0, 0.462, 0.045), 1.05, o.edge, false);
  for (const s of [-1, 1]) {
    line(
      g,
      [
        [s * 0.012, 0.455, bodyR(0.46) + 0.03],
        [s * 0.03, 0.36, 0.395],
        [s * 0.045, 0.24, 0.425],
        [s * 0.055, 0.13, 0.462],
      ],
      0.011,
      C(o.edge),
    );
    sakura(g, s * 0.057, 0.125, 0.475, 0.6, o.fl[1], 0, 0);
  }
  // 披帛（薄紗）
  const V = C(o.veil, { transparent: true, opacity: 0.72, roughness: 0.5 });
  const cu = new THREE.CatmullRomCurve3(
      [
        [-0.43, 0.16, 0.24],
        [-0.45, 0.27, 0.15],
        [-0.42, 0.4, 0.02],
        [-0.28, 0.44, -0.25],
        [0, 0.38, -0.41],
        [0.28, 0.44, -0.25],
        [0.42, 0.4, 0.02],
        [0.45, 0.27, 0.15],
        [0.43, 0.16, 0.24],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    n = 36,
    vv = [],
    ix = [];
  for (let i = 0; i <= n; i++) {
    const p = cu.getPoint(i / n);
    const w = 0.02 + 0.036 * Math.sin(Math.PI * Math.min(1, Math.min(i, n - i) / 5.4) * 0.5);
    vv.push(p.x, p.y + w, p.z, p.x * 1.03, p.y - w, p.z * 1.03);
    if (i < n) {
      const k = i * 2;
      ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const vg = new THREE.BufferGeometry();
  vg.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3));
  vg.setIndex(ix);
  vg.computeVertexNormals();
  add(g, vg, V);
}
function robe(g, o) {
  skin(g, C(o.c1), 0.6, 1.75);
  lat(
    g,
    [
      [bodyR(0.33) + 0.004, 0.335],
      [0.385, 0.24],
      [0.418, 0.13],
      [0.43, 0.062],
    ],
    C(o.c1),
  );
  lat(
    g,
    [
      [0.4315, 0.09],
      [0.4345, 0.06],
    ],
    C(o.edge),
  );
  // 內襯白領＋交領
  for (const s of [1, -1]) line(g, [[s * 0.15, 0.605, -0.05], [s * 0.142, 0.59, 0.12], on(s * 0.2, 0.535, 0.01), on(-s * 0.06, 0.48, 0.01)], 0.016, C(0xfffaf2));
  for (const s of [-1, 1]) {
    const k = s < 0 ? 0.026 : 0.014;
    line(g, [[s * 0.19, 0.598, -0.07], [s * 0.18, 0.575, 0.13], on(s * 0.36, 0.52, k), on(s * 0.06, 0.44, k), on(-s * 0.24, 0.35, k)], 0.021, C(o.edge));
  }
  line(
    g,
    [
      [-0.105, 0.33, 0.37],
      [-0.13, 0.22, 0.405],
      [-0.14, 0.075, 0.418],
    ],
    0.012,
    C(o.edge),
  );
  beltR(g, 0.335, 0.062, o.belt, 0.014);
  beltR(g, 0.335, 0.018, o.gold, 0.022);
  // 玉佩＋流蘇
  const p = grp(g, 0.13, 0.29, 0.385, 1, 0.3);
  add(p, new THREE.CylinderGeometry(0.003, 0.003, 0.05, 6), C(o.gold), 0, 0.02, 0);
  add(p, new THREE.TorusGeometry(0.022, 0.0095, 10, 24), C(0x9fe0c4, { roughness: 0.2, emissive: 0x3c8f6c, emissiveIntensity: 0.2 }), 0, -0.028, 0);
  for (let i = -2; i < 3; i++) add(p, new THREE.CylinderGeometry(0.0028, 0.0034, 0.075, 5), C(o.gold), i * 0.006, -0.095, 0);
  sp(p, 0.009, C(o.gold), 0, -0.056, 0);
  // 竹葉刺繡
  for (const [a, y, r] of [
    [-0.62, 0.2, 0.5],
    [-0.5, 0.225, -0.1],
    [-0.72, 0.165, 0.9],
    [-0.58, 0.15, 0.2],
    [2.4, 0.2, 0.4],
    [2.6, 0.17, -0.3],
    [1.2, 0.14, 0.3],
    [1.35, 0.17, -0.4],
  ]) {
    const q = 0.428 - (y - 0.062) * 0.3;
    const l = sp(g, 0.034, C(o.leaf), Math.sin(a) * q, y, Math.cos(a) * q * 0.95, 0.24, 1.15, 0.14);
    l.rotation.set(0, a, r, 'YXZ');
  }
}
function sakuraPin(h, o) {
  const p = new THREE.Vector3(-0.265, 0.2, 0.19),
    g = new THREE.Group();
  h.add(g);
  g.position.copy(p);
  g.lookAt(p.clone().multiplyScalar(2));
  g.scale.setScalar(1.3);
  const st = add(g, new THREE.CylinderGeometry(0.005, 0.005, 0.19, 8), C(0xe2b457, { metalness: 0.5, roughness: 0.3 }), 0, 0.01, -0.004);
  st.rotation.z = 1.1;
  sakura(g, 0, 0, 0.012, 1.5, o.pk[0]);
  sakura(g, 0.062, 0.03, 0.008, 1, o.pk[1]);
  sakura(g, -0.05, 0.036, 0.006, 0.85, o.pk[2]);
  for (const [x, l] of [
    [-0.03, 0.075],
    [0, 0.1],
    [0.03, 0.075],
  ]) {
    add(g, new THREE.CylinderGeometry(0.0018, 0.0018, l, 5), C(0xe2b457), x, -0.03 - l / 2, 0.012);
    sp(g, 0.0085, C(0xfff3f6, { roughness: 0.2 }), x, -0.045, 0.012);
    sp(g, 0.011, C(o.pk[2]), x, -0.034 - l, 0.012, 0.8, 1.35, 0.8);
  }
}

/* ───── 4 月 學院 ───── */
const pleat = (g, o, n = 20) => {
  const pts = [
    [bodyR(0.29) + 0.006, 0.292],
    [bodyR(0.29) + 0.03, 0.26],
    [0.43, 0.17],
    [0.452, 0.112],
  ];
  const geo = new THREE.LatheGeometry(
      pts.map((p) => new THREE.Vector2(...p)),
      n * 5,
    ),
    P = geo.attributes.position,
    col = [],
    a = new THREE.Color(o.c1),
    d = new THREE.Color(mix(o.c1, 0, 0.35)),
    w = new THREE.Color(o.line),
    c = new THREE.Color();
  const ug = geo.toNonIndexed(),
    Q = ug.attributes.position;
  for (let i = 0; i < Q.count; i++) {
    const x = Q.getX(i),
      y = Q.getY(i),
      z = Q.getZ(i),
      q = ((Math.atan2(z, x) / TAU + 1) * n) % 1,
      k = 1 + (0.292 - y) * 0.38 * (q - 0.5);
    Q.setX(i, x * k);
    Q.setZ(i, z * k * 0.95);
    c.copy(q > 0.86 || q < 0.02 ? d : a);
    c.toArray(col, col.length);
  }
  ug.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  ug.computeVertexNormals();
  add(g, ug, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  for (const y of [0.135])
    lat(
      g,
      [
        [0.4655, y - 0.007],
        [0.458, y + 0.007],
      ],
      C(o.line),
      0.95,
    );
};
function sailor(g, o) {
  skin(g, C(o.top), 0.6, 1.87);
  pleat(g, o);
  beltR(g, 0.292, 0.026, mix(o.c1, 0, 0.15), 0.01);
  // 水手領：前面 V、後面方形
  const cl = (p0, pl, t0, t1, k, m) => skin(g, m, t0, t1, p0, pl, k);
  const n = C(o.c1),
    v = C(o.line);
  {
    const vv = [],
      ix = [];
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const a = -Math.PI + (i / N) * TAU,
        b = Math.abs(a);
      let lo;
      if (b > 1.95) lo = 0.44;
      else if (b > 1.2) lo = 0.44 + ((1.95 - b) / 0.75) * 0.055;
      else lo = 0.495 - ((1.2 - b) / 1.2) * 0.075;
      if (b < 0.1) lo = 0.42;
      const f0 = Math.max(0.0, (0.55 - b) / 0.55);
      const hi = 0.592 - f0 * 0.14;
      for (const y of [hi, (hi + lo) / 2, lo]) {
        const r = bodyR(y) + 0.018;
        const x0 = Math.sin(a) * r,
          z0 = (Math.cos(a) * r) / 1.02;
        vv.push(x0, y, z0);
      }
      if (i < N) {
        const k = i * 3;
        for (const j of [0, 1]) ix.push(k + j, k + j + 1, k + j + 3, k + j + 1, k + j + 4, k + j + 3);
      }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(vv, 3));
    q.setIndex(ix);
    q.computeVertexNormals();
    add(g, q, n);
    const L = [[], []];
    for (let i = 0; i <= 80; i++) {
      const a = -Math.PI + (i / 80) * TAU,
        b = Math.abs(a);
      if (b < 0.1) continue;
      let lo;
      if (b > 1.95) lo = 0.44;
      else if (b > 1.2) lo = 0.44 + ((1.95 - b) / 0.75) * 0.055;
      else lo = 0.495 - ((1.2 - b) / 1.2) * 0.075;
      for (const j of [0, 1]) {
        L[j].push(on(a, lo + 0.012 + j * 0.014, 0.021));
      }
    }
    for (const j of [0, 1]) line(g, L[j], 0.0032, v, 80);
  }
  bow(g, ...on(0, 0.43, 0.03), 1.35, o.tie);
  for (const s of [-1, 1]) {
    sp(g, 0.09, C(o.top), s * 0.3, 0.47, 0.01, 1, 0.82, 1);
    const c = add(g, new THREE.TorusGeometry(0.064, 0.015, 8, 22), n, s * 0.338, 0.415, 0.01);
    c.rotation.set(F, 0, s * 0.5);
    const c2 = add(g, new THREE.TorusGeometry(0.067, 0.004, 6, 22), v, s * 0.338, 0.418, 0.01);
    c2.rotation.set(F, s * 0, s * 0.5);
    c2.scale.setScalar(1.18);
  }
  const [x, y, z] = on(-0.62, 0.38, 0.008);
  const an = grp(g, x, y, z, 0.9, -0.62);
  line(
    an,
    [
      [0, 0.03, 0],
      [0, -0.03, 0],
    ],
    0.0045,
    C(o.c1),
  );
  add(an, new THREE.TorusGeometry(0.01, 0.004, 6, 14), C(o.c1), 0, 0.036, 0);
  add(an, new THREE.TorusGeometry(0.028, 0.005, 6, 16, Math.PI), C(o.c1), 0, -0.006, 0).rotation.z = Math.PI;
  add(an, new THREE.BoxGeometry(0.034, 0.007, 0.006), C(o.c1), 0, 0.016, 0);
}
function blazer(g, o) {
  skin(g, C(0xfffdf8), 0.6, 1.35);
  skin(g, C(o.knit), 0.95, 1.8, 0, TAU, 0.003);
  skin(g, C(0xfffdf8), 0.6, 1.18, F - 0.34, 0.68, 0.006);
  for (const s of [-1, 1]) line(g, [on(s * 0.36, 0.53, 0.01), on(s * 0.16, 0.455, 0.012), on(0, 0.41, 0.013)], 0.009, C(o.line));
  // 領帶
  const t = C(o.tie);
  const kn = grp(g, ...on(0, 0.545, 0.012), 1);
  add(kn, new THREE.CylinderGeometry(0.02, 0.015, 0.032, 4), t, 0, 0, 0.006, 1, 1, 0.7).rotation.y = Math.PI / 4;
  const tp = [
    [0.553, 0.0],
    [0.5, 0.0],
    [0.43, 0],
    [0.36, 0],
    [0.33, 0],
  ];
  for (let i = 0; i < 5; i++) {
    const y = 0.515 - i * 0.034;
    const [x, yy, z] = on(0, y, 0.018);
    const b = add(g, new THREE.BoxGeometry(0.034 + i * 0.0045, 0.036, 0.008), i % 2 ? C(o.line) : t, x, yy, z);
    b.rotation.x = -(y - 0.36) * 1.5;
  }
  // 領子
  for (const s of [-1, 1]) {
    const c = add(g, new THREE.BoxGeometry(0.085, 0.045, 0.012), C(0xffffff), s * 0.075, 0.565, 0.165 + 0.045);
    c.rotation.set(-0.75, s * 0.45, s * -0.45);
  }
  const n = C(o.c1, { roughness: 0.88 });
  skin(g, n, 0.63, 1.86, F + 0.36, TAU - 0.72, 0.016);
  lat(
    g,
    [
      [bodyR(0.29) + 0.02, 0.3],
      [0.372, 0.2],
      [0.388, 0.15],
    ],
    n,
    1 / 1.02,
  );
  for (const s of [-1, 1]) {
    line(g, [on(s * 0.36, 0.555, 0.022), on(s * 0.36, 0.45, 0.024), on(s * 0.36, 0.33, 0.026), on(s * 0.33, 0.24, 0.036), [s * 0.12, 0.16, 0.367]], 0.0065, C(o.line));
    line(g, [on(s * 0.37, 0.56, 0.02), on(s * 0.4, 0.47, 0.026), on(s * 0.37, 0.36, 0.024)], 0.019, C(mix(o.c1, 0, 0.22)));
  }
  const gd = C(0xf2c14e, { metalness: 0.5, roughness: 0.3 });
  for (const y of [0.33, 0.28])
    for (const s of [-1, 1]) {
      const [x, yy, z] = on(s * 0.5, y, 0.026);
      sp(g, 0.0125, gd, x, yy, z, 1, 1, 0.5);
    }
  // 校徽（自己設計的帳篷星星）
  const [x, y, z] = on(0.78, 0.44, 0.028);
  const k = grp(g, x, y, z, 1, 0.78);
  const sh = new THREE.Shape();
  sh.moveTo(-0.034, 0.034);
  sh.lineTo(0.034, 0.034);
  sh.lineTo(0.034, -0.005);
  sh.quadraticCurveTo(0.03, -0.035, 0, -0.046);
  sh.quadraticCurveTo(-0.03, -0.035, -0.034, -0.005);
  k.rotation.x = -0.2;
  add(k, new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.002 }), C(o.line));
  const te = new THREE.Shape();
  te.moveTo(0, 0.016);
  te.lineTo(0.02, -0.02);
  te.lineTo(-0.02, -0.02);
  add(k, new THREE.ExtrudeGeometry(te, { depth: 0.004, bevelEnabled: false }), C(o.tie), 0, -0.002, 0.006);
  sp(k, 0.005, gd, 0, 0.024, 0.008);
  skin(g, C(o.pants), 2.12, 2.9, 0, TAU, 0.02);
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.128, 0.138, 0.1, 24, 1, true), C(o.pants), s * 0.15, 0.08, 0.02);
}
function schoolClip(h, o) {
  const p = new THREE.Vector3(-0.255, 0.215, 0.2),
    g = new THREE.Group();
  h.add(g);
  g.position.copy(p);
  g.lookAt(p.clone().multiplyScalar(2));
  g.scale.setScalar(1.25);
  bow(g, 0, 0, 0.004, 1.25, o.c1);
  bow(g, 0, 0, 0.02, 0.72, o.line, false);
  const gd = C(0xf2c14e, { metalness: 0.5, roughness: 0.3 });
  add(g, new THREE.TorusGeometry(0.017, 0.0045, 8, 20), gd, 0, 0, 0.042);
  sp(g, 0.008, gd, 0, 0, 0.044, 1, 1, 0.6);
  line(
    g,
    [
      [0, 0.016, 0.043],
      [0, -0.016, 0.043],
    ],
    0.003,
    gd,
  );
  line(
    g,
    [
      [-0.016, 0, 0.043],
      [0.016, 0, 0.043],
    ],
    0.003,
    gd,
  );
}

/** 三種顏色（順序跟 outfits.js 的 colors 一樣） */
const PAL = {
  strawDress: [
    { top: 0xfffaf0, sponge: 0xf8dc9a, cream: 0xfffaf0, c1: 0xf79ab0, berry: 0xe2374a },
    { top: 0xfffaf0, sponge: 0x8a5a3c, cream: 0xfff3e0, c1: 0x6b4230, berry: 0xe2374a },
    { top: 0xfffaf0, sponge: 0xf8e8b0, cream: 0xffffff, c1: 0xa9cf8c, berry: 0xe2374a },
  ],
  strawOver: [
    { c1: 0xf28aa2, top: 0xfffaf0, stripe: 0xf6b6c4, cream: 0xfffaf0, berry: 0xe2374a },
    { c1: 0x5f7fa8, top: 0xfffaf0, stripe: 0xe86a7a, cream: 0xfffaf0, berry: 0xe2374a },
    { c1: 0x7a5138, top: 0xfffaf0, stripe: 0xf6b6c4, cream: 0xfff3e0, berry: 0xe2374a },
  ],
  hanfu: [
    { top: 0xfff6f3, c1: 0xf08fb2, c2: 0xfff0f4, edge: 0xd8567f, veil: 0xffd3e2, fl: [0xffffff, 0xffb3cf, 0xf79fc2] },
    { top: 0xf4faf4, c1: 0x7fbfa4, c2: 0xf2fbf3, edge: 0x3f8a70, veil: 0xcdeedd, fl: [0xffffff, 0xffb3cf, 0xf79fc2] },
    { top: 0xfaf6ff, c1: 0x9a86cf, c2: 0xf6f0ff, edge: 0x6a55a8, veil: 0xddd0f6, fl: [0xffffff, 0xe2d2ff, 0xffb3cf] },
  ],
  robe: [
    { c1: 0xcfe4d6, edge: 0x3f7a62, belt: 0x2f5c4a, gold: 0xe2b457, leaf: 0x4f9474 },
    { c1: 0xf4ede0, edge: 0x8a5f4a, belt: 0x6a4636, gold: 0xe2b457, leaf: 0xe59ab4 },
    { c1: 0x3a4468, edge: 0xdfe3f2, belt: 0x20284a, gold: 0xe2b457, leaf: 0x8fa3d8 },
  ],
  sailor: [
    { top: 0xffffff, c1: 0x2c3d6b, line: 0xffffff, tie: 0xd8424c },
    { top: 0xffffff, c1: 0x7a2436, line: 0xf6e2b8, tie: 0x7a2436 },
    { top: 0xf6fbff, c1: 0x7fb2d8, line: 0xffffff, tie: 0xf6c04e },
  ],
  blazer: [
    { c1: 0x2c3d6b, line: 0xf2d28a, tie: 0xb8343f, knit: 0xe9dfc8, pants: 0x8b8f9c },
    { c1: 0x6e2233, line: 0xf2d28a, tie: 0x2c3d6b, knit: 0xe9dfc8, pants: 0x4a4650 },
    { c1: 0x5b7d63, line: 0xf6e8c0, tie: 0x8a5a34, knit: 0xf4ecd8, pants: 0xb39a78 },
  ],
  sakuraPin: [{ pk: [0xffb3cf, 0xffe3ec, 0xf79fc2] }, { pk: [0xfffaf4, 0xd8efdf, 0xffc9dc] }, { pk: [0xcdb8f2, 0xf0e8ff, 0xa58ad8] }],
};
PAL.strawClip = PAL.strawDress;
PAL.schoolClip = PAL.sailor;
const MAKE = { strawDress, strawOver, hanfu, robe, sailor, blazer, strawClip, sakuraPin, schoolClip };
const ARM = {
  strawOver: (g, o) => sleeve(g, o.top, o.stripe),
  hanfu: (g, o) => wide(g, o.top, o.edge, 0.1, 0.135),
  robe: (g, o) => wide(g, o.c1, o.edge, 0.095, 0.13),
  blazer: (g, o) => sleeve(g, o.c1, 0xfffdf8),
};

/** 整組零件烤成一塊（半透明的披帛另外一塊） */
function bake(make, o) {
  const g = new THREE.Group();
  make(g, o);
  g.updateMatrixWorld(true);
  const part = [[], [], []]; // 一般、半透明、有織紋貼圖的
  let opacity = 1;
  let map = null;
  const c = new THREE.Color();
  g.traverse((e) => {
    if (!e.isMesh) return;
    const src = e.geometry;
    const geo = src.clone();
    geo.applyMatrix4(e.matrixWorld);
    const n = geo.attributes.position.count;
    const col = new Uint8Array(n * 4).fill(255);
    const own = geo.attributes.color;
    if (own) for (let i = 0; i < n; i++) ((col[i * 4] = own.getX(i) * 255), (col[i * 4 + 1] = own.getY(i) * 255), (col[i * 4 + 2] = own.getZ(i) * 255));
    else {
      c.set(e.material.color);
      for (let i = 0; i < n; i++) ((col[i * 4] = c.r * 255), (col[i * 4 + 1] = c.g * 255), (col[i * 4 + 2] = c.b * 255));
    }
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && e.material.map)) geo.deleteAttribute(k);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    if (!geo.index) geo.setIndex([...Array(n).keys()]);
    const see = e.material.transparent;
    if (see) opacity = e.material.opacity;
    if (e.material.map) map = e.material.map;
    part[e.material.map ? 2 : see ? 1 : 0].push(geo);
    src.dispose();
  });
  return part
    .map(
      (list, i) =>
        list.length && {
          geo: mergeGeometries(list),
          mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, ...(i === 2 ? { map } : i ? { transparent: true, opacity, depthWrite: false } : {}) }),
        },
    )
    .filter(Boolean);
}
const CACHE = {};
function put(g, key, make, o) {
  for (const { geo, mat } of (CACHE[key] ??= bake(make, o))) {
    const m = new THREE.Mesh(geo, mat);
    m.name = 'pass';
    m.castShadow = true;
    g.add(m);
  }
}
const palOf = (st, i) => PAL[st][i] ?? PAL[st][0];
/** 衣服、髮夾：st＝哪一件、i＝第幾色 */
export function buildPassWear(g, st, i = 0) {
  put(g, `${st}|${i}`, MAKE[st], palOf(st, i));
  g.userData.hatTop = 0;
}
/** 袖子：套在手上（手是壓扁的球，抵銷壓扁）；沒有袖子的回傳 null */
export function buildPassSleeve(st, i, arm) {
  if (!ARM[st]) return null;
  const g = new THREE.Group();
  g.scale.set(1 / arm.scale.x, 1 / arm.scale.y, 1 / arm.scale.z);
  put(g, `${st}|${i}|arm`, ARM[st], palOf(st, i));
  g.userData.wide = st === 'hanfu' || st === 'robe'; // 👘 寬袖：舉手時要另外算長度（ProceduralFox）
  return g;
}

/** 其他檔的造型也用同一套做法（outfitWalk.js 一般造型）：登記做法、3 色、袖子 */
export function regWear(st, make, pal, arm) {
  MAKE[st] = make;
  PAL[st] = pal;
  if (arm) ARM[st] = arm;
}
export { C, F, R, TAU, add, bodyR, bow, grp, lat, line, mix, on, skin, sleeve, sp };
