import * as THREE from 'three';
import { kit as paint } from '../scene/bakeColors.js';
import { petal, patch, profile } from '../scene/petal.js';
import { isNight } from './gathering.js';

/**
 * 🌷 鬱金香小屋（作者 1/2 看過模擬圖「整體很可愛」，大家都能買 450 🌰，5/1 開賣；原始檔 docs/設計_5月兩間小屋.js.txt）
 *   外面：一朵粉紅大鬱金香，有笑臉、綠色圓門、窗台小花
 *   屋裡：大鬱金香燈（按 E 花打開，屋頂的花瓣跟著打開：白天看天空、晚上看星星；再按一次合起來，不按的話 25 秒後自己合）
 *   ⚡ 不會動的全部合成一塊，顏色寫在頂點
 */
const { PI, sin, cos } = Math;
const TAU = PI * 2;
const CREAM = 0xfff6ea;
const LEAF = 0x7fb069;
const LEAF2 = 0x6aa35a;
const LEAF3 = 0x94c47c;
const WOOD = 0xc99a66;
const INK = 0x5a3a2c;
const PINK = [0xf6dc94, 0xf0748f, 0xfcc3cd];
const DEEP = [0xefcf80, 0xe0587a, 0xf59db0];
const OPEN = 25; // 花開幾秒自己合起來

const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);
const V3 = (p) => new THREE.Vector3(...p);
const tube = (k, pts, r, c, n = 10, opt) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), n, r, 6), c, 0, 0, 0, opt);
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, PI, false);
  s.closePath();
  return s;
};
const lit = (kit) => Object.assign(kit.glow('tuLit', 0xffffff), { vertexColors: true });
const skin = (kit) => kit.mat('tuSkin', 0xffffff, { vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
const room = (kit) => {
  const m = kit.mat('tuRoom', 0xffffff, { vertexColors: true, roughness: 0.78 });
  m.color.setScalar(1.3);
  return m;
};

/** 寬葉子：沿著線、中間凹下去 */
function leaf(k, pts, w, c) {
  const cv = new THREE.CatmullRomCurve3(pts.map(V3));
  const col = new THREE.Color(c);
  const mid = col.clone().multiplyScalar(0.86);
  k.add(
    patch(
      4,
      11,
      (i, t) => {
        const u = i * 2 - 1;
        const p = cv.getPointAt(t);
        const T = cv.getTangentAt(t);
        const o = new THREE.Vector3(p.x, 0, p.z).normalize();
        const s = new THREE.Vector3().crossVectors(T, o).normalize();
        const n = new THREE.Vector3().crossVectors(s, T).normalize();
        const ww = w * sin(PI * Math.min(1, 0.12 + t * 0.88)) ** 0.75;
        p.addScaledVector(s, u * ww).addScaledVector(n, -(1 - u * u) * ww * 0.34);
        return [p.x, p.y, p.z];
      },
      (i) => (Math.abs(i - 0.5) < 0.1 ? mid : col),
    ),
    null,
  );
}
/** 門前的小鬱金香 */
function tulip(k, x, z, h, c) {
  const light = new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.28).getHex();
  k.cyl(0.03, 0.036, h, LEAF2, x, h / 2, z, { seg: 5 });
  k.ball(0.14, c, x, h + 0.11, z, { s: [1, 1.3, 1], seg: 9, seg2: 6 });
  for (let i = 0; i < 3; i++) k.ball(0.098, light, x + cos((i / 3) * TAU) * 0.07, h + 0.17, z + sin((i / 3) * TAU) * 0.07, { s: [0.85, 1.55, 0.85], seg: 7, seg2: 5 });
  for (const q of [-1, 1]) k.ball(0.23, LEAF, x + q * 0.11, h * 0.4, z, { s: [0.25, 1, 0.1], r: [0, 0, -q * 0.45], seg: 7, seg2: 5 });
  for (let i = 0; i < 4; i++) k.ball(0.13, i % 2 ? LEAF : LEAF2, x + cos(i * 1.9) * 0.11, 0.07, z + sin(i * 1.9) * 0.1, { s: [1, 0.75, 1], seg: 7, seg2: 5 });
}

export function buildTulip(sh, add, outside, g, kit) {
  if (outside) tulipOutside(g, kit);
  else tulipInside(sh, g, kit);
}

function tulipOutside(g, kit) {
  const k = paint();
  const L = paint();
  const BODY = profile([[2.0, 0], [2.85, 0.5], [3.2, 1.35], [3.08, 2.4], [2.62, 3.4], [2.15, 4.2], [1.95, 4.9], [2.0, 5.9]]);
  const R = (y) => BODY(y) + 0.2;
  /** 貼在花瓣表面（a＝0 是正面） */
  const on = (a, y, out = 0) => {
    const e = 0.06;
    const r = R(y) + out;
    return { p: [sin(a) * r, y, cos(a) * r], r: new THREE.Euler(Math.atan2(R(y + e) - R(y - e), 2 * e), a, 0, 'YXZ').reorder('XYZ').toArray().slice(0, 3) };
  };
  k.cyl(3.1, 3.3, 0.16, 0x8fbf6e, 0, 0.08, 0, { seg: 36 });
  for (let i = 0; i < 3; i++) k.add(petal({ a0: (i / 3) * TAU + PI / 3, W: 0.9, H: 5.75, R: (y) => BODY(y) - 0.16, y0: 0.1, tip: 0.5, pw: 1.45, flare: 0.3, c: DEEP }), null);
  for (let i = 0; i < 3; i++) k.add(petal({ a0: (i / 3) * TAU, W: 1.14, H: 5.6, R: BODY, out: 0.2, y0: 0.1, tip: 0.56, pw: 1.3, flare: 0.5, c: PINK, U: 18, V: 18 }), null);
  for (const s of [-1, 1]) {
    leaf(k, [[s * 2.5, 0.05, 0.9], [s * 3.3, 0.9, 1.0], [s * 3.6, 2.1, 0.7], [s * 3.75, 3.15, 0.25]], 0.72, LEAF);
    leaf(k, [[s * 1.9, 0.05, 2.1], [s * 2.5, 0.5, 2.5], [s * 2.85, 1.1, 2.55], [s * 3.3, 1.3, 2.5]], 0.5, LEAF3);
    leaf(k, [[s * 1.6, 0.05, -2.4], [s * 2.4, 1.2, -2.7], [s * 2.8, 2.6, -2.4]], 0.7, LEAF2);
  }
  // 門：奶油白門框＋綠色木門
  const F = 3.62;
  k.add(new THREE.ExtrudeGeometry(arch(0.84, 1.05), { depth: 1.1, bevelEnabled: false, curveSegments: 10 }), CREAM, 0, 0.16, F - 1.1);
  k.add(new THREE.ShapeGeometry(arch(0.7, 1.05), 12), 0x86b573, 0, 0.16, F + 0.012);
  k.add(new THREE.TorusGeometry(0.76, 0.085, 7, 18, PI), CREAM, 0, 1.21, F + 0.02);
  for (const x of [-0.76, 0.76]) k.cyl(0.085, 0.085, 1.05, CREAM, x, 0.685, F + 0.02, { seg: 9 });
  for (const x of [-0.35, 0, 0.35]) k.box(0.025, 1.45, 0.02, 0x6f9f5e, x, 0.88, F + 0.02);
  k.ball(0.065, 0xf2c14e, 0.47, 0.95, F + 0.07, { seg: 8, seg2: 6 });
  L.add(new THREE.CircleGeometry(0.21, 18), 0xffe2a0, 0, 1.42, F + 0.035);
  k.ring(0.21, 0.04, CREAM, 0, 1.42, F + 0.04, { seg: 18 });
  k.box(1.9, 0.14, 0.6, 0x86b573, 0, 0.07, F + 0.3);
  // 兩扇圓窗＋窗台小花
  for (const s of [-1, 1]) {
    const at = on(s * 0.62, 1.75, 0.03);
    L.add(new THREE.CircleGeometry(0.44, 22), 0xffe2a0, 0, 0, 0.03, { at });
    k.ring(0.44, 0.085, CREAM, 0, 0, 0.05, { seg: 24, at });
    k.box(0.86, 0.05, 0.05, CREAM, 0, 0, 0.05, { at });
    k.box(0.05, 0.86, 0.05, CREAM, 0, 0, 0.05, { at });
    k.box(0.9, 0.18, 0.2, WOOD, 0, -0.55, 0.13, { at });
    for (let i = 0; i < 5; i++) k.ball(0.1, [0xffdf8a, 0xffffff, 0xe9788f][i % 3], -0.34 + i * 0.17, -0.42, 0.17, { s: [1, 0.85, 1], seg: 8, seg2: 6, at });
    // 臉
    k.ball(0.125, INK, 0, 0, 0, { s: [1, 1.1, 0.45], seg: 12, seg2: 8, at: on(s * 0.188, 2.72, 0.02) });
    L.ball(0.037, 0xffffff, 0.037, 0.05, 0.05, { seg: 7, seg2: 5, at: on(s * 0.188, 2.72, 0.02) });
    k.ball(0.2, 0xf08c98, 0, 0, 0, { s: [1.1, 0.65, 0.22], seg: 12, seg2: 6, at: on(s * 0.3625, 2.52) });
    // 門口兩盞花苞燈
    tube(k, [[s * 1.02, 1.5, 3.5], [s * 1.12, 1.95, 3.75], [s * 1.16, 1.8, 4.0]], 0.025, LEAF2, 7);
    L.ball(0.14, 0xffd0b8, s * 1.16, 1.66, 4.0, { s: [1, 1.2, 1], seg: 10, seg2: 8 });
  }
  k.add(new THREE.TorusGeometry(0.1375, 0.0375, 6, 12, PI), INK, 0, 0, 0, { r: [0, 0, PI], at: on(0, 2.63, 0.03) });
  // 露珠
  for (const [a, y, r] of [[-0.35, 3.45, 0.09], [0.48, 3.2, 0.07], [0.2, 3.62, 0.06], [-0.9, 2.9, 0.08], [0.95, 2.7, 0.07]]) k.ball(r, 0xeaf8ff, 0, 0, 0, { s: [1, 1.15, 0.7], seg: 8, seg2: 6, at: on(a, y, 0.03) });
  for (const [x, z, h, c] of [[-1.5, 3.75, 0.5, 0xffdf8a], [-1.88, 3.45, 0.72, 0xe9788f], [1.5, 3.75, 0.55, 0xffffff], [1.9, 3.45, 0.74, 0xffb9a0], [-3.2, 1.9, 0.6, 0xffffff], [3.2, 1.9, 0.62, 0xffdf8a]]) tulip(k, x, z, h, c);
  g.add(k.done(skin(kit)), L.done(lit(kit)));
}

function tulipInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const WALL = 2.4;
  // 牆：六片花瓣圍起來（交界顏色深一點），只畫內側
  const A = new THREE.Color(0xfbe7b4);
  const B = new THREE.Color(0xf7a3b4);
  const E = new THREE.Color(0xe6809a);
  const wallCol = (u, v) => {
    const s = Math.abs(((u * 6) % 1) * 2 - 1); // 每片花瓣的中間 0、邊 1
    return A.clone().lerp(B, Math.min(1, v * 1.25)).lerp(E, s ** 5 * 0.5);
  };
  const inM = Object.assign(mat('tuWall', 0xffffff, { vertexColors: true, side: THREE.BackSide, emissive: 0xffb0b8, emissiveIntensity: 0.12 }), {});
  g.add(mesh(patch(72, 5, (u, v) => [sin(u * TAU) * (R + 0.1 * sin(v * PI)), v * WALL, cos(u * TAU) * (R + 0.1 * sin(v * PI))], wallCol), inM));
  // 屋頂：六片花瓣，轉軸在牆上緣；打開時往外倒
  const TOPH = 1.75;
  const roofGeo = patch(
    8,
    9,
    (i, v) => {
      const u = i * 2 - 1;
      const e = (v * PI) / 2;
      const r = cos(e) * R;
      const a = u * (PI / 6) * (1 + 0.14 * sin(v * PI)); // 中間寬一點，跟隔壁的疊在一起
      return [sin(a) * r, sin(e) * TOPH, cos(a) * r - R];
    },
    (u, v) => B.clone().lerp(new THREE.Color(0xfcd3da), v * 0.8).lerp(E, Math.abs(u * 2 - 1) ** 5 * 0.5),
  );
  const roof = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + PI / 6;
    const p = new THREE.Group();
    p.position.set(sin(a) * R, WALL, cos(a) * R);
    p.rotation.y = a;
    const q = mesh(roofGeo, inM);
    q.scale.setScalar(1 + (i % 2) * 0.006); // 疊在一起的地方不閃
    p.add(q);
    g.add(p);
    return { q, front: cos(a) > 0.1 };
  });
  // 天空：花打開才出現
  const sky = new THREE.Group();
  sky.visible = false;
  g.add(sky);
  let night = null;
  let dayG = null;
  const makeSky = (n) => {
    const s = paint();
    const S = R * 2.6;
    const top = new THREE.Color(n ? 0x1c2450 : 0x7cc4f2);
    const low = new THREE.Color(n ? 0x4a4f8e : 0xdff3fb);
    const o = new THREE.Group();
    const dm = glow('tuSky', 0xffffff);
    Object.assign(dm, { vertexColors: true, side: THREE.BackSide, fog: false });
    o.add(mesh(patch(24, 8, (u, v) => [sin(u * TAU) * cos(v * 2.02 - 0.45) * S, 0.6 + sin(v * 2.02 - 0.45) * S, cos(u * TAU) * cos(v * 2.02 - 0.45) * S], (u, v) => low.clone().lerp(top, v)), dm));
    if (n) for (let i = 0; i < 110; i++) {
      const a = i * 2.4;
      const e = 0.3 + (((i * 7) % 110) / 110) * 1.2;
      const r = S * 0.94;
      s.ball(0.05 + (i % 4) * 0.02, i % 5 ? 0xfff6d8 : 0xbfe0ff, sin(a) * cos(e) * r, 0.6 + sin(e) * r, cos(a) * cos(e) * r, { seg: 4, seg2: 3 });
    }
    else for (const [a, e, z] of [[2.6, 0.75, 1], [3.9, 0.95, 0.8], [3.2, 1.25, 0.9], [0.6, 1.0, 0.9], [5.4, 0.8, 0.8]]) {
      const r = S * 0.9;
      const at = { p: [sin(a) * cos(e) * r, 0.6 + sin(e) * r, cos(a) * cos(e) * r], r: [0, a, 0] };
      for (const [x, y, q] of [[0, 0, 0.75], [-0.75, -0.1, 0.52], [0.75, -0.08, 0.56], [0.3, 0.25, 0.5]]) s.ball(q * z, 0xffffff, x * z, y * z, 0, { s: [1.1, 0.75, 0.7], seg: 10, seg2: 7, at });
    }
    const sm = lit(kit);
    sm.fog = false;
    o.add(s.done(sm));
    return o;
  };
  // 牆腳草叢、牆上緣、圓窗
  const k = paint();
  const W = paint();
  k.add(new THREE.TorusGeometry(R - 0.04, 0.05, 6, 40, PI * 1.1), 0xfbd0d8, 0, WALL, 0, { r: [-PI / 2, 0, -PI * 0.05] });
  for (let i = 0; i < 30; i++) {
    const a = PI * 0.48 + (i / 29) * PI * 1.04;
    k.ball(0.19, i % 2 ? 0x8fbf6e : LEAF, sin(a) * (R - 0.08), 0.1, cos(a) * (R - 0.08), { s: [1.1, 0.8, 0.8], seg: 8, seg2: 5 });
  }
  for (const a of [PI * 0.74, PI * 1.26]) {
    const at = { p: [sin(a) * (R - 0.05), 1.5, cos(a) * (R - 0.05)], r: [0, a + PI, 0] };
    W.add(new THREE.CircleGeometry(0.44, 20), 0xcfeaf7, 0, 0, 0, { at });
    k.ring(0.44, 0.075, CREAM, 0, 0, 0.02, { seg: 22, at });
    k.box(0.86, 0.05, 0.04, CREAM, 0, 0, 0.02, { at });
    k.box(0.05, 0.86, 0.04, CREAM, 0, 0, 0.02, { at });
  }
  g.add(k.done(room(kit)), W.done(lit(kit)));
  const door = new THREE.Group();
  door.position.set(0, 0, R - 0.02);
  door.rotation.y = PI;
  door.add(mesh(new THREE.ShapeGeometry(arch(0.84, 1.05), 12), mat('tuCream', CREAM)), mesh(new THREE.ShapeGeometry(arch(0.7, 1.05), 12), mat('tuDoor', 0x86b573), 0, 0, 0.01), mesh(new THREE.CircleGeometry(0.21, 16), glow('tuWin', 0xffe2a0), 0, 1.3, 0.02));
  g.add(door);

  // 🌷 大鬱金香燈（後牆前面）
  const LZ = -R + 0.95;
  const lamp = new THREE.Group();
  lamp.position.set(0, 0, LZ);
  lamp.userData.fix = true;
  g.add(lamp);
  const b = paint();
  b.cyl(0.5, 0.6, 0.16, WOOD, 0, 0.08, 0, { seg: 24 });
  b.ball(0.48, 0x8d5f3a, 0, 0.14, 0, { s: [1, 0.3, 1], seg: 16, seg2: 8 });
  b.cyl(0.065, 0.085, 1.3, LEAF2, 0, 0.8, 0, { seg: 10 });
  leaf(b, [[0.05, 0.2, 0.05], [0.5, 0.6, 0.3], [0.75, 1.15, 0.35]], 0.22, LEAF);
  leaf(b, [[-0.05, 0.2, 0.05], [-0.5, 0.55, 0.3], [-0.8, 1.0, 0.35]], 0.22, LEAF3);
  lamp.add(b.done(kit.mat('tuLeaf', 0xffffff, { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })));
  const head = new THREE.Group();
  head.position.y = 1.42;
  lamp.add(head);
  const bulb = mesh(new THREE.SphereGeometry(0.19, 14, 10), glow('tuBulb', 0xffe9a8), 0, 0.34, 0);
  head.add(bulb);
  const CUP = profile([[0.08, 0], [0.4, 0.2], [0.5, 0.5], [0.3, 1.02]], 80);
  const pGeo = petal({ a0: 0, W: 0.66, H: 1.0, R: CUP, tip: 0.2, pw: 2.6, c: [0xffe2a0, 0xf28aa0, 0xfccad2], U: 8, V: 9 });
  const pM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xff9a8a, emissiveIntensity: 0.25 });
  const cup = Array.from({ length: 6 }, (_, i) => {
    const p = new THREE.Group();
    p.rotation.y = (i / 6) * TAU;
    const q = mesh(pGeo, pM);
    q.scale.setScalar(1 + (i % 2) * 0.05);
    p.add(q);
    head.add(p);
    return q;
  });
  let want = 0; // 1＝打開（花瓣只開一點點，全開會像蓮花）
  let open = 0;
  let left = 0;
  head.userData.pop = () => {
    if (open > 0.02 && open < 0.98) return false; // 還在動
    want = want ? 0 : 1;
    left = OPEN;
    return want ? 'open' : 'close';
  };
  (g.userData.solids ??= []).push({ x: 0, z: LZ, dx: 0, dz: 0, r: 0.5 });
  gadget(g, 'tuliplamp', 0, LZ + 0.95, head, true);

  tickersOf(g).push((dt, time, camera) => {
    if (want && (left -= dt) <= 0) want = 0;
    open = clamp(open + (want ? dt : -dt) / 2.2);
    const e = ease(open);
    cup.forEach((q, i) => (q.rotation.x = e * 0.24 + sin(time * 1.1 + i) * 0.012));
    pM.emissiveIntensity = 0.25 + e * 0.45;
    bulb.scale.setScalar(1 + e * 0.35 + sin(time * 1.6) * 0.03);
    head.rotation.z = sin(time * 0.8) * 0.02;
    sky.visible = e > 0.01;
    if (sky.visible) {
      const n = isNight();
      if (n !== night) {
        night = n;
        if (dayG) sky.remove(dayG);
        sky.add((dayG = makeSky(n)));
      }
      dayG.rotation.y = time * 0.006;
    }
    // 鏡頭在屋子外面時，靠鏡頭那幾片打開會擋住 → 先藏起來；抬頭看天空（鏡頭在屋裡）才畫
    const inside = !camera || Math.hypot(camera.position.x, camera.position.z) < R;
    for (const p of roof) {
      p.q.rotation.x = e * 1.25;
      p.q.visible = e < 0.02 || !p.front || inside;
    }
  });
}
