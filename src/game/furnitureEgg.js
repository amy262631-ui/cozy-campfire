import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🪺 月票家具：吊籃椅重做（作者 12/27 16:07「改精緻一點」、16:09「人物上去太卡」、16:10「藤蔓葉子和小毯子要留、軟墊、滾邊和抱枕可換色」；模擬圖 119）
 *   籃子比以前大、上半開口打開，人坐在格子正中間，頭不會卡在藤框裡；下面往前包住坐墊
 *   換顏色：軟墊、滾邊（＋粉色抱枕）、綠抱枕是單獨的三塊；藤編、支架、藤蔓、毯子不換
 *   ⚡ 形狀和材質只做一次大家共用，一張椅子畫 5 次（以前 17 次）
 */
const { PI, sin, cos, max, sqrt } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = PI * 2;
const HOOK = [0, 1.67, -0.14]; // 籃子繞著這裡晃
const DY = -0.725; // 籃子中心在鉤子下面多遠
/** 籃子表面：th＝從最後面往前開（0～開口），ph＝繞一圈 */
const P = (th, ph, k = 1) => V(0.53 * k * sin(th) * cos(ph), 0.69 * k * sin(th) * sin(ph), -0.46 * k * cos(th));
const openAt = (ph) => 1.6 + 0.62 * max(0, -sin(ph)) ** 1.6; // 下面多往前包一點
const rim = (ph) => P(openAt(ph), ph);
const tube = (k, pts, r, c, n, m, closed = false) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, m, closed), c);
const CANE = [0xd9b27a, 0xc09257, 0xa87a45];
const METAL = 0x4a3c34;
const GOLD = 0xd8b060;

function frame(k) {
  k.cyl(0.36, 0.385, 0.03, METAL, 0.04, 0.015, -0.2, { seg: 26 });
  k.cyl(0.29, 0.345, 0.022, 0x9a6a42, 0.04, 0.04, -0.2, { seg: 26 });
  k.cyl(0.06, 0.09, 0.05, METAL, 0.22, 0.07, -0.38, { seg: 10 });
  const arc = [V(0.22, 0.06, -0.38), V(0.42, 0.4, -0.54), V(0.52, 0.9, -0.58), V(0.42, 1.38, -0.46), V(0.2, 1.72, -0.26), V(0.05, 1.8, -0.16), V(-0.012, 1.75, -0.14), V(0, 1.68, -0.14)];
  tube(k, arc, 0.026, METAL, 24, 7);
  k.ball(0.032, GOLD, ...HOOK);
  // 🌿 繞在支架上的小藤蔓
  const cv = new THREE.CatmullRomCurve3(arc);
  const vine = Array.from({ length: 27 }, (_, i) => {
    const p = cv.getPoint(0.1 + (i / 26) * 0.62);
    return V(p.x + cos(i * 1.15) * 0.036, p.y, p.z + sin(i * 1.15) * 0.036);
  });
  tube(k, vine, 0.006, 0x6f8f4e, 34, 3);
  vine.forEach((p, i) => {
    const a = i * 1.9;
    if (i % 2 === 0) k.ball(0.036, i % 4 ? 0x7fae5a : 0x99c46c, p.x + cos(a) * 0.035, p.y + 0.008, p.z + sin(a) * 0.035, { s: [1, 0.28, 0.62], r: [0.5, -a, 0.5], seg: 6, seg2: 4 });
  });
}

function basket(k) {
  for (let i = 0; i < 12; i++)
    for (const q of [-1, 1]) {
      const f = (i / 12) * TAU;
      const T = openAt(f + q * 1.1);
      tube(k, Array.from({ length: 13 }, (_, j) => ((th) => P(th, f + q * th * 0.62))(0.16 + ((T - 0.16) * j) / 12)), 0.0085, q > 0 ? CANE[0] : CANE[1], 10, 3);
    }
  for (const th of [0.16, 0.55, 0.92, 1.27]) tube(k, Array.from({ length: 28 }, (_, j) => P(th, (j / 28) * TAU, 1.006)), 0.0095, CANE[2], 26, 3, true);
  // 開口：粗藤圈，外面一圈一圈纏起來
  tube(k, Array.from({ length: 32 }, (_, j) => rim((j / 32) * TAU)), 0.03, CANE[0], 34, 6, true);
  for (let j = 0; j < 26; j++) {
    const a = (j / 26) * TAU;
    const p = rim(a);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), rim(a + 0.01).sub(p).normalize()));
    k.add(new THREE.TorusGeometry(0.031, 0.007, 3, 6), CANE[2], p.x, p.y, p.z, { r: [e.x, e.y, e.z] });
  }
  for (const [x, z] of [[0.135, -0.03], [-0.135, -0.03], [0, -0.138], [0, 0.03]]) tube(k, [V(x, 0.665, z), V(x * 0.4, 0.7, z * 0.4), V(0, 0.725, 0)], 0.009, CANE[2], 4, 3);
  k.ring(0.018, 0.006, GOLD, 0, 0.72, 0, { seg: 10 });
  // 🧣 小毯子：從坐墊拉出來，搭過藤圈垂下去
  const n = 8;
  const m = 10;
  const ps = [];
  const id = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n - 0.5;
      const v = j / m;
      const e = rim(-PI / 2 - 0.42 + u * 0.5);
      const w = v < 0.45 ? v / 0.45 : (v - 0.45) / 0.55;
      if (v < 0.45) ps.push(e.x * (0.62 + 0.38 * w), -0.415 * (1 - w) + (e.y + 0.036) * w, e.z - 0.17 * (1 - w));
      else ps.push(e.x + 0.012 * sin(u * 14), e.y + 0.036 - w * 0.27, e.z + 0.036 + 0.012 * sin(u * 16 + 1) * w);
      if (i < n && j < m) ((q) => id.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2))(j * (n + 1) + i);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
  g.setIndex(id);
  g.computeVertexNormals();
  for (let i = 0; i < 9; i++) {
    const q = (m * (n + 1) + Math.round((i / 8) * n)) * 3;
    k.cyl(0.004, 0.008, 0.045, 0xeeb0b4, ps[q], ps[q + 1] - 0.02, ps[q + 2], { seg: 5 });
  }
  k.add(g, 0xfbe3c4);
}
/** 方方鼓鼓的小抱枕 */
function pillow(k, x, y, z, ry, rz) {
  const e = new THREE.SphereGeometry(1, 12, 8);
  const p = e.attributes.position;
  const f = (v) => Math.sign(v) * Math.abs(v) ** 0.62;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * 0.115, f(p.getY(i)) * 0.115, p.getZ(i) * 0.05 * (1 - 0.5 * Math.abs(p.getX(i) * p.getY(i))));
  e.computeVertexNormals();
  k.add(e, 0xffffff, x, y, z, { r: [-0.35, ry, rz] });
}
const SEAT = { y: -0.52, z: -0.045 };
const BACK = { r: [-0.18, 0, 0] };
const PARTS = {
  frame,
  basket,
  cushion(k) {
    k.ball(0.33, 0xffffff, 0, SEAT.y, SEAT.z, { s: [1, 0.31, 0.9], seg: 18, seg2: 9 });
    k.ball(0.34, 0xffffff, 0, -0.1, -0.335, { s: [1, 0.98, 0.3], ...BACK, seg: 16, seg2: 8 });
  },
  trim(k) {
    k.add(new THREE.TorusGeometry(0.327, 0.011, 4, 28), 0xffffff, 0, SEAT.y + 0.005, SEAT.z, { r: [PI / 2, 0, 0], s: [1, 0.9, 1] });
    k.add(new THREE.TorusGeometry(0.334, 0.01, 4, 28), 0xffffff, 0, -0.1, -0.335, { ...BACK, s: [1, 0.98, 1] });
    for (const [x, z] of [[0, 0.06], [0.13, -0.03], [-0.13, -0.03], [0.07, 0.17], [-0.07, 0.17]]) k.ball(0.014, 0xffffff, x, SEAT.y + 0.102 * sqrt(1 - (x * x + z * z) / 0.109) - 0.004, z + SEAT.z, { s: [1, 0.5, 1], seg: 6, seg2: 3 });
    pillow(k, -0.25, -0.31, -0.17, 0.55, 0.2);
  },
  pillow: (k) => pillow(k, 0.25, -0.32, -0.16, -0.55, -0.18),
};
let MT = null;
const GEO = {};
export function buildEgg(id, g) {
  if (id !== 'pass_eggchair') return false;
  const M = (o) => markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o }));
  MT ??= { frame: M({ roughness: 0.6 }), basket: M({ side: THREE.DoubleSide }), cushion: M({ color: 0xf6ead6 }), trim: M({ color: 0xeba4ac }), pillow: M({ color: 0xa8bf9a }) };
  const sw = new THREE.Group(); // homeRoom 讓它繞鉤子輕輕晃，坐著的人跟著動
  sw.position.set(...HOOK);
  sw.userData.sway = true;
  for (const key of Object.keys(PARTS)) {
    if (!GEO[key]) {
      const k = kit();
      PARTS[key](k);
      GEO[key] = markShared(k.geo());
      if (key !== 'frame') GEO[key].translate(0, DY, 0);
    }
    const m = new THREE.Mesh(GEO[key], MT[key]);
    if (key === 'frame' || key === 'basket') m.userData.noTint = true;
    (key === 'frame' ? g : sw).add(m);
  }
  g.add(sw);
  return true;
}
