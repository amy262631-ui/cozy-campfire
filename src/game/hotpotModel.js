import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { once, vmat } from './furnitureMerFeb.js';
import { markShared } from './furniture.js';

/** 🍲 團圓大圓桌中間的鴛鴦火鍋（作者 12/29 08:50「桌子中間有火鍋 熱騰騰」；模擬圖 207、08:55「互動可」）
 *   userData.people＝幾個人圍著坐（煙、泡泡變多）、pop()＝有人夾菜，湯滾一下、party()＝坐滿 6 人飄小紅紙花
 *   會動的一開始就建好，每幀只改位置 */
const { PI, sin, cos } = Math;
const R = 0.15;
const IN = 0.138;
const Y = 0.074; // 湯面
/** 太極的彎線：從上到下 */
const S = (n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * 2;
  return a <= 1 ? [sin(a * PI) * IN * 0.5, -IN * 0.5 - cos(a * PI) * IN * 0.5] : [-sin((a - 1) * PI) * IN * 0.5, IN * 0.5 - cos((a - 1) * PI) * IN * 0.5];
});
/** 這個位置是紅湯（1）還是白湯（0） */
const side = (x, z) => (x > (z < 0 ? 1 : -1) * sin(Math.min(1, Math.abs(z) / IN) * PI) * IN * 0.5 ? 1 : 0);
const half = (side) => {
  const s = new THREE.Shape();
  S().forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  for (let i = 1; i <= 24; i++) {
    const a = PI / 2 - (i / 24) * PI * side;
    s.lineTo(cos(a) * IN * 1, -sin(a) * IN);
  }
  return new THREE.ShapeGeometry(s, 1).rotateX(-PI / 2);
};
/** 曲面：fn(u, v) → [x, y, z] */
const surf = (nu, nv, fn) => {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i) + 0.5, p.getY(i) + 0.5));
  g.computeVertexNormals();
  return g;
};
/** 肉片：摺了幾摺的薄片，邊邊一條白色油花 */
const meat = (k, x, z, a) => {
  const fold = (w0, w1, up) => surf(26, 2, (u, v) => {
    const w = w0 + (w1 - w0) * v;
    return [(u - 0.5) * 0.046 + sin(u * 15) * 0.0035, 0.009 + cos(u * 15) * 0.0068 + up, w * (0.8 + 0.2 * sin(u * PI)) + sin(u * 5) * 0.003];
  });
  const at = { p: [x, Y, z], r: [0, a, 0] };
  k.add(fold(-0.014, 0.008, 0), 0xb5564a, 0, 0, 0, { at });
  k.add(fold(-0.004, -0.001, 0.0006), 0xf6d8ca, 0, 0, 0, { at });
  k.add(fold(0.008, 0.013, 0), 0xf9e6da, 0, 0, 0, { at });
};
/** 蝦子：彎彎一條、越到尾巴越細，幾道橘紅紋、扇形尾巴 */
const shrimp = (k, x, z, a) => {
  const at = { p: [x, Y + 0.008, z], r: [0, a, 0] };
  const C = 0.0145;
  const T = (u) => u * PI * 1.35;
  const rr = (u) => 0.0098 * Math.sqrt(Math.min(1, u * 9 + 0.05)) * (1 - u * 0.55);
  k.add(surf(22, 12, (u, v) => [cos(T(u)) * (C + cos(v * PI * 2) * rr(u)), sin(v * PI * 2) * rr(u), sin(T(u)) * (C + cos(v * PI * 2) * rr(u))]), 0xffa883, 0, 0, 0, { at });
  for (const u of [0.22, 0.4, 0.57, 0.73]) k.add(new THREE.TorusGeometry(rr(u) + 0.0003, 0.0011, 5, 16), 0xee6a44, cos(T(u)) * C, 0, sin(T(u)) * C, { r: [0, -T(u), 0], at });
  for (const q of [-0.4, 0.4]) k.ball(0.0055, 0xe8583a, cos(T(1.1) + q * 0.5) * (C + q * 0.006), 0, sin(T(1.1) + q * 0.5) * (C + q * 0.006), { s: [0.7, 0.35, 1.2], r: [0, -T(1.1) + q, 0], seg: 8, seg2: 5, at });
};
const cabbage = (k, x, z, a) => {
  const g = new THREE.SphereGeometry(0.03, 16, 8, 0, PI * 2, 0, PI * 0.42);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) - 0.02) * 0.75 + sin(Math.atan2(p.getZ(i), p.getX(i)) * 6) * 0.0022);
  g.computeVertexNormals();
  k.add(g, 0xbfe08e, x, Y + 0.006, z, { r: [0.12, a, 0.1], s: [1, 1, 0.72] });
  k.ball(0.008, 0xf6f7dc, x - cos(a) * 0.012, Y + 0.0155, z + sin(a) * 0.012, { s: [2.1, 0.45, 0.8], r: [0, a, 0], seg: 10, seg2: 6 });
};

/** 熱氣用的柔邊圓點（大家共用一張小圖） */
let smoke = null;
function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,.9)');
  q.addColorStop(0.5, 'rgba(255,255,255,.35)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = q;
  x.fillRect(0, 0, 64, 64);
  return markShared(new THREE.CanvasTexture(c));
}

const BITS = 36;
const FALL = 5;
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export function buildHotpot() {
  const g = new THREE.Group();
  const add = (id, make, mat) => {
    const m = new THREE.Mesh(once(`hp_${id}`, make), mat);
    g.add(m);
    return m;
  };
  // 爐子＋鍋子：黑色小爐、紅銅鍋、金色鍋邊、兩個把手、太極隔板
  add('pot', (k) => {
    k.cyl(0.085, 0.1, 0.022, 0x3a3436, 0, 0.011, 0, { seg: 28 });
    k.add(new THREE.LatheGeometry([[0.07, 0.022], [0.115, 0.026], [0.14, 0.045], [R, 0.075], [R + 0.002, 0.086], [R + 0.006, 0.089], [R + 0.006, 0.094], [IN + 0.002, 0.094], [IN, 0.088], [IN, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 48), 0xc8743c);
    for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(0.024, 0.006, 8, 18, PI), 0xe8c25a, q * (R + 0.002), 0.08, 0, { r: [PI / 2, 0, -q * PI / 2] });
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(S(20).map(([x, z]) => new THREE.Vector3(x, 0.082, z))), 40, 0.0045, 7), 0xe8c25a);
  }, vmat({ metalness: 0.35, roughness: 0.35, side: THREE.DoubleSide }));
  add('soup', (k) => (k.add(half(1), 0xd63a20, 0, Y, 0), k.add(half(-1), 0xfbeccb, 0, Y, 0)), vmat({ roughness: 0.18, side: THREE.DoubleSide }));
  // 爐火：鍋底一圈暖光
  const fire = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.006, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffa03c }));
  fire.rotation.x = PI / 2;
  fire.position.y = 0.026;
  g.add(fire);
  const food = vmat({ roughness: 0.55, side: THREE.DoubleSide });
  // 紅湯：蝦子、肉捲、高麗菜、豆皮、辣椒片
  const hot = add('hot', (k) => {
    cabbage(k, 0.1, -0.05, 0.6);
    shrimp(k, 0.098, 0.01, 0.4);
    shrimp(k, 0.012, 0.05, 2.9);
    meat(k, 0.052, 0.012, 0.5);
    meat(k, 0.035, 0.103, -0.3);
    meat(k, 0.092, 0.062, 1.2);
    for (const [x, z, a] of [[-0.018, 0.085, 0.6], [0.056, 0.062, 0.2]]) k.add(new RoundedBoxGeometry(0.026, 0.015, 0.026, 2, 0.004), 0xe0a452, x, Y + 0.007, z, { r: [0.1, a, 0] });
    for (const [x, z, a] of [[0.07, 0.092, 0.4], [-0.03, 0.055, 1.6], [0.112, 0.036, 2.6], [0.012, 0.012, 1]]) k.add(new THREE.TorusGeometry(0.005, 0.0022, 6, 12), 0x9c1410, x, Y + 0.004, z, { r: [PI / 2 + 0.2, 0, a] });
  }, food);
  // 白湯：高麗菜、豆腐、香菇、玉米、魚丸、紅蘿蔔花
  const mild = add('mild', (k) => {
    cabbage(k, -0.1, 0.045, 3.6);
    for (const [x, z, a] of [[-0.07, 0.012, 0.4], [-0.094, -0.018, 1]]) k.add(new RoundedBoxGeometry(0.026, 0.019, 0.026, 2, 0.003), 0xfffdf4, x, Y + 0.009, z, { r: [0.08, a, 0.06] });
    for (const [x, z, a] of [[-0.098, -0.055, 0.2], [-0.04, -0.103, 1.2]]) {
      k.ball(0.019, 0x8a5636, x, Y + 0.005, z, { s: [1, 0.72, 1], seg: 16, seg2: 10 });
      for (const q of [0, PI / 2]) k.box(0.024, 0.0022, 0.0042, 0xf6e2c4, x, Y + 0.0178, z, { r: [0, a + q, 0] });
    }
    for (const [x, z, a] of [[-0.052, -0.052, 0.5], [0.004, -0.1, 2]]) {
      const q = { p: [x, Y + 0.012, z], r: [0.35, a, 0.2] };
      k.cyl(0.0165, 0.0165, 0.018, 0xffd04a, 0, 0, 0, { seg: 18, at: q });
      k.cyl(0.0095, 0.0095, 0.0195, 0xfff0b4, 0, 0, 0, { seg: 12, at: q });
      for (let i = 0; i < 12; i++) k.ball(0.0042, 0xffdf74, cos((i * PI) / 6) * 0.0162, 0.003, sin((i * PI) / 6) * 0.0162, { s: [1, 1.7, 1], seg: 6, seg2: 5, at: q });
    }
    for (const [x, z] of [[-0.022, -0.06], [-0.016, -0.036], [-0.07, -0.086]]) k.ball(0.0118, 0xfff8ec, x, Y + 0.006, z, { seg: 14, seg2: 10 });
    for (const [x, z] of [[0.034, -0.062], [-0.06, -0.012]]) {
      for (let i = 0; i < 5; i++) k.ball(0.0062, 0xff8a3c, x + cos(i * 1.257) * 0.0068, Y + 0.005, z + sin(i * 1.257) * 0.0068, { s: [1, 0.5, 1], seg: 9, seg2: 6 });
      k.ball(0.004, 0xffb060, x, Y + 0.008, z, { s: [1, 0.5, 1], seg: 8, seg2: 5 });
    }
  }, food);
  // 冒泡、熱氣：一開始就建好，每幀只改位置
  const bub = [[0.072, -0.018], [0.112, 0.045], [0.032, 0.075], [-0.012, 0.118], [-0.118, 0.012], [0.03, -0.03]].map(([x, z], i) => {
    const m = new THREE.Mesh(once(`hp_b${side(x, z)}`, (k) => k.ball(0.007, side(x, z) ? 0xff8a5a : 0xfffaf0, 0, 0, 0, { s: [1, 0.6, 1], seg: 9, seg2: 6 })), food);
    m.position.set(x, Y, z);
    m.userData.i = i;
    g.add(m);
    return m;
  });
  smoke ??= markShared(new THREE.SpriteMaterial({ map: softDot(), transparent: true, opacity: 0.34, depthWrite: false }));
  const puff = Array.from({ length: 7 }, () => {
    const m = new THREE.Sprite(smoke);
    m.userData.noShadow = true;
    g.add(m);
    return m;
  });
  const paper = new THREE.InstancedMesh(once('hp_paper', (k) => k.add(new THREE.PlaneGeometry(0.036, 0.024), 0xffffff)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS);
  for (let i = 0; i < BITS; i++) paper.setColorAt(i, tint.setHex([0xe2382e, 0xf2645a, 0xffd36a][i % 3]));
  paper.frustumCulled = false;
  paper.visible = false;
  paper.userData.noShadow = true;
  g.add(paper);
  const U = g.userData;
  U.people = 0;
  let boil = 0; // 有人夾菜：湯滾一下
  let fall = 9; // 紙花飄了幾秒
  let time = 0;
  let sim = 0;
  U.pop = () => (boil = 1.4);
  U.party = () => (fall = 0);
  U.tick = (dt) => {
    time += dt;
    boil = Math.max(0, boil - dt);
    const amp = 0.0014 + Math.min(1, boil) * 0.0035;
    sim += dt * (1 + U.people * 0.12 + Math.min(1, boil) * 1.5);
    hot.position.y = sin(time * (boil ? 13 : 5)) * amp;
    mild.position.y = sin(time * (boil ? 12 : 4.2) + 1) * amp;
    for (const m of bub) {
      const u = (sim * 1.1 + m.userData.i * 0.37) % 1;
      m.scale.setScalar(u < 0.85 ? (0.3 + u) * (1 + U.people * 0.06 + Math.min(1, boil) * 0.5) : 0.001);
    }
    const big = 1 + U.people * 0.1 + Math.min(1, boil) * 0.35;
    puff.forEach((m, i) => {
      const u = (time * 0.26 + i / 7) % 1;
      m.position.set(sin(i * 2.4) * 0.05 + sin(time + i * 2) * 0.012, Y + 0.04 + u * 0.32 * (1 + U.people * 0.05), cos(i * 2.4) * 0.04);
      m.scale.setScalar((0.11 + u * 0.13) * big * sin(Math.min(1, u * 1.1) * PI) + 0.001);
    });
    if (fall < FALL) {
      fall += dt;
      paper.visible = fall < FALL;
      for (let i = 0; i < BITS; i++) {
        const u = Math.min(1, Math.max(0, fall - (i % 7) * 0.12) / (FALL - 1));
        const a = i * 2.4 + sin(fall * 1.6 + i) * 0.25;
        const r = 0.12 + ((i * 37) % 23) / 23 * 0.55;
        dummy.position.set(sin(a) * r, 0.95 - u * 1.05 + sin(i * 5) * 0.06, cos(a) * r);
        dummy.rotation.set(fall * 3 + i, i, fall * 2.2 + i * 2);
        dummy.scale.setScalar(u <= 0 || u > 0.97 ? 0.001 : 1);
        dummy.updateMatrix();
        paper.setMatrixAt(i, dummy.matrix);
      }
      paper.instanceMatrix.needsUpdate = true;
    }
  };
  return g;
}
