import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🎠 3 月月票家具：櫻花旋轉木馬音樂盒（作者 12/25 10:21「樣子可以、可以改顏色的設計、坐上去還是玩家就可以」；原始檔 docs/設計_櫻花旋轉木馬.js.txt）
 *   佔 2×2 格、2 人坐。坐上去（或按 E 上發條）轉 40 秒：剛好轉 6 圈回到原位，所以座位永遠對得上
 *   大家用同一個開始時間（CAR.t0）算現在轉到哪，不用一直傳位置
 *   換顏色：A 主色（傘、馬的鬃毛）、B 第二色（傘邊、馬鞍）是單獨的材質，其他奶油白、金色不換
 *   ⚡ 形狀、材質只做一次大家共用；每幀只轉不 new
 */
export const CAR_SEC = 40;
const TURNS = 6;
const TAU = Math.PI * 2;
const H = Math.PI / 2;
const GOLD = 0xe9be6c;
const CREAM = 0xfff5e8;
const PET = [0xffd3df, 0xffb9cd, 0xffe6ec];
/** 現在有沒有在轉（performance.now 的毫秒；一間屋子一起轉） */
export const CAR = { t0: -1e9 };
export const carLeft = () => Math.max(0, CAR_SEC - (performance.now() - CAR.t0) / 1000);
/** 開始轉；ago：已經轉了幾毫秒（後來才進門的人） */
export const carStart = (ago = 0) => (CAR.t0 = performance.now() - ago);
/** 轉到哪（0～1 圈數比例）：慢慢起步、慢慢停 */
const IN = 3;
const OUT = 5;
const FULL = CAR_SEC - (IN + OUT) / 2;
const turned = (s) => (s < IN ? (s * s) / (2 * IN) : s < CAR_SEC - OUT ? s - IN / 2 : FULL - (CAR_SEC - s) ** 2 / (2 * OUT)) / FULL;

let MT = null;
const mats = () => {
  if (MT) return MT;
  const M = (o) => markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, ...o }));
  return (MT = { V: M(), A: M({ color: 0xf7a8bf }), B: M({ color: 0xf07fa3 }), G: M({ metalness: 0.4, roughness: 0.35 }), P: M({ emissive: 0xff9ab8, emissiveIntensity: 0.4 }), L: M({ emissive: 0xffd98a, emissiveIntensity: 0.8 }) });
};
const GEO = {};
const put = (g, id, mt, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    markShared((GEO[id] = k.geo()));
    if (id === 'cr_top' || id === 'cr_topB') brighten(GEO[id]);
  }
  const m = new THREE.Mesh(GEO[id], mats()[mt]);
  if (mt !== 'A' && mt !== 'B') m.userData.noTint = true;
  g.add(m);
  return m;
};
/** 傘邊、花串的法線往上轉：屋裡的燈在中間，外面那一面才不會黑黑的 */
function brighten(g) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (!(y > 2.03 && y < 2.36 && Math.hypot(p.getX(i), p.getZ(i)) > 0.92)) continue;
    v.set(n.getX(i) * 0.4, 1, n.getZ(i) * 0.4).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
}
const lathe = (k, p, c, n = 40, cuts = 12) => k.add(new THREE.LatheGeometry(new THREE.SplineCurve(p.map((q) => new THREE.Vector2(...q))).getPoints(cuts), n), c);
/** 五瓣小花：薄薄一片＋黃花心 */
function flower(k, x, y, z, s, c, r) {
  const sh = new THREE.Shape();
  for (let i = 0; i <= 25; i++) {
    const a = (i / 25) * TAU;
    const q = s * (0.62 + 0.36 * Math.abs(Math.cos(a * 2.5)) ** 0.6);
    i ? sh.lineTo(Math.sin(a) * q, Math.cos(a) * q) : sh.moveTo(Math.sin(a) * q, Math.cos(a) * q);
  }
  const at = { p: [x, y, z], r };
  k.add(new THREE.ShapeGeometry(sh, 1), c, 0, 0, 0, { at });
  k.ball(s * 0.22, 0xffd45e, 0, 0, s * 0.05, { s: [1, 1, 0.7], seg: 6, seg2: 4, at });
}
/** 傘頂一片，中間微微鼓 */
function gore(k, a0, a1, prof) {
  const pos = [];
  const I = [];
  const n = 7;
  const seg = 4;
  new THREE.SplineCurve(prof.map((p) => new THREE.Vector2(...p))).getPoints(n).forEach((p) => {
    for (let j = 0; j <= seg; j++) {
      const u = j / seg;
      const a = a0 + (a1 - a0) * u;
      const b = Math.sin(Math.PI * u);
      pos.push(Math.sin(a) * p.x * (1 + 0.035 * b), p.y + 0.012 * b, Math.cos(a) * p.x * (1 + 0.035 * b));
    }
  });
  for (let i = 0; i < n; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  k.add(g, 0xffffff);
}
const MANE = [[0.79, 0.33, 0.05], [0.79, 0.24, 0.058], [0.72, 0.17, 0.06], [0.64, 0.125, 0.058], [0.56, 0.085, 0.054], [0.49, 0.04, 0.047]];
const mane = (k, c) => MANE.forEach(([y, z, r], i) => k.ball(r, c, (i % 2 ? -1 : 1) * 0.018, y, z, { s: [0.92, 1, 1.05], seg: 8, seg2: 6 }));
const hoof = (k, c) => {
  for (const s of [-1, 1]) for (const [z, a] of [[0.17, s > 0 ? -0.75 : -0.35], [-0.17, s > 0 ? 0.7 : 0.35]]) k.ball(0.055, c, s * 0.088, 0.225 - Math.cos(a) * 0.115, z - Math.sin(a) * 0.175, { s: [1, 0.75, 1.1], seg: 10, seg2: 7 });
};
const saddle = (k, c) => {
  k.ball(0.168, c, 0, 0.415, -0.02, { s: [0.98, 0.74, 0.82], seg: 16, seg2: 10 });
  k.ring(0.128, 0.014, c, 0, 0.5, 0.215, { r: [-1, 0, 0], seg: 18 });
};
function pony(g, fox) {
  const b = fox ? 0xf2a765 : 0xfffaf4;
  const b2 = fox ? 0xfff3e2 : 0xffe2ea;
  const id = fox ? 'cr_fox' : 'cr_bun';
  put(g, id, 'V', (k) => {
    k.ball(0.19, b, 0, 0.36, 0, { s: [0.88, 0.84, 1.32], seg: 15, seg2: 10 });
    k.add(new THREE.CapsuleGeometry(0.105, 0.17, 3, 12), b, 0, 0.51, 0.2, { r: [0.5, 0, 0], s: [0.92, 1, 1] });
    k.ball(0.135, b, 0, 0.665, 0.29, { s: [0.95, 0.95, 1.02], seg: 15, seg2: 10 });
    k.ball(0.088, b2, 0, 0.625, 0.4, { s: [1, 0.82, 0.95], seg: 12, seg2: 8 });
    for (const s of [-1, 1]) {
      k.ball(0.021, 0x3a2620, s * 0.103, 0.69, 0.368, { s: [0.6, 1.25, 0.8], r: [0, s * 0.75, 0], seg: 10, seg2: 7 });
      k.ball(0.0075, 0xffffff, s * 0.111, 0.7, 0.381, { seg: 5, seg2: 4 });
      k.ball(0.026, 0xff9db0, s * 0.108, 0.638, 0.36, { s: [0.4, 0.62, 1], r: [0, s * 0.6, 0], seg: 8, seg2: 6 });
      k.ball(0.0075, 0xc07a72, s * 0.028, 0.645, 0.472, { seg: 5, seg2: 4 });
      if (fox) {
        k.add(new THREE.ConeGeometry(0.056, 0.14, 12), b, s * 0.075, 0.82, 0.265, { r: [-0.08, 0, -s * 0.24], s: [1, 1, 0.6] });
        k.add(new THREE.ConeGeometry(0.034, 0.09, 10), 0xffd9c4, s * 0.076, 0.808, 0.286, { r: [-0.08, 0, -s * 0.24], s: [1, 1, 0.5] });
      } else k.ball(0.047, b, s * 0.062, 0.87, 0.255, { s: [0.85, 2.6, 0.55], r: [-0.16, 0, -s * 0.2], seg: 10, seg2: 7 });
      for (const [z, a] of [[0.17, s > 0 ? -0.75 : -0.35], [-0.17, s > 0 ? 0.7 : 0.35]]) k.add(new THREE.CapsuleGeometry(0.05, 0.13, 2, 8), b, s * 0.088, 0.225, z - Math.sin(a) * 0.06, { r: [a, 0, 0] });
    }
    k.ball(0.13, CREAM, 0, 0.466, -0.02, { s: [0.9, 0.62, 0.86], seg: 14, seg2: 8 }); // 坐墊
    if (!fox) return;
    k.ball(0.085, b, 0, 0.42, -0.31, { s: [0.9, 1, 1.35], r: [0.7, 0, 0], seg: 10, seg2: 7 });
    k.ball(0.07, 0xfff0dc, 0, 0.5, -0.4, { s: [0.9, 1, 1.15], r: [0.7, 0, 0], seg: 10, seg2: 7 });
    mane(k, 0xfff0dc);
    hoof(k, 0x9a5a34);
    saddle(k, 0x8fc3b4);
  });
  put(g, 'cr_bit', 'G', (k) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 2.7;
      k.ball(0.014, GOLD, Math.sin(a) * 0.168, 0.415 + Math.cos(a) * 0.125 - 0.02, 0.118 - Math.abs(a) * 0.004, { seg: 6, seg2: 5 });
    }
    k.ring(0.093, 0.011, GOLD, 0, 0.632, 0.375, { r: [-0.12, 0, 0], seg: 18 });
  });
  if (fox) return;
  put(g, 'cr_bunA', 'A', (k) => {
    mane(k, 0xffffff);
    k.ball(0.075, 0xffffff, 0, 0.41, -0.27, { seg: 10, seg2: 7 });
    k.ball(0.055, 0xffffff, 0, 0.36, -0.335, { seg: 10, seg2: 8 });
    for (const s of [-1, 1]) k.ball(0.03, 0xffffff, s * 0.064, 0.872, 0.277, { s: [0.85, 2.5, 0.4], r: [-0.16, 0, -s * 0.2], seg: 10, seg2: 7 });
  });
  put(g, 'cr_bunB', 'B', (k) => (saddle(k, 0xffffff), hoof(k, 0xffffff)));
}
const N = 12;
const SP = 1.25; // 小馬放大：玩家原本大小坐上去也看得到馬
const petals = [];
export function buildCarousel(id, g) {
  if (id !== 'pass_carousel') return false;
  const o = new THREE.Group();
  o.position.set(0.4, 0, -0.4); // 2×2 格的中間
  g.add(o);
  put(o, 'cr_base', 'V', (k) => {
    lathe(k, [[0.02, 0], [0.86, 0], [0.88, 0.02], [0.85, 0.05], [0.83, 0.1], [0.85, 0.15], [0.88, 0.18], [0.86, 0.2], [0.02, 0.2]], CREAM, 36, 12);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      flower(k, Math.sin(a) * 0.868, 0.1, Math.cos(a) * 0.868, 0.042, PET[i % 2], [0, a, 0]);
    }
  });
  put(o, 'cr_baseA', 'A', (k) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      k.ball(0.06, i % 2 ? 0xffffff : 0xfff0f4, Math.sin(a) * 0.83, 0.1, Math.cos(a) * 0.83, { s: [1.3, 0.62, 0.3], r: [0, a, 0], seg: 8, seg2: 6 });
    }
  });
  put(o, 'cr_baseG', 'G', (k) => {
    for (const y of [0.025, 0.18]) k.ring(0.868, 0.014, GOLD, 0, y, 0, { r: [H, 0, 0], seg: 36 });
    const a = 0.12; // 🔑 發條鑰匙在正面
    const at = { p: [Math.sin(a) * 0.83, 0.12, Math.cos(a) * 0.83], r: [0, a, 0] };
    k.cyl(0.02, 0.02, 0.16, GOLD, 0, 0, 0.08, { r: [H, 0, 0], at, seg: 8 });
    for (const s of [-1, 1]) k.ring(0.066, 0.022, GOLD, s * 0.076, 0, 0.17, { at, seg: 16 });
    k.ball(0.034, GOLD, 0, 0, 0.17, { at, seg: 8, seg2: 6 });
  });
  const t = new THREE.Group();
  o.add(t);
  put(t, 'cr_top', 'V', (k) => {
    k.cyl(0.8, 0.8, 0.024, 0xf3c9a8, 0, 0.206, 0, { seg: 40 });
    k.cyl(0.52, 0.52, 0.006, 0xffe9ee, 0, 0.223, 0, { seg: 32 });
    lathe(k, [[0.17, 0.22], [0.16, 0.27], [0.1, 0.34], [0.085, 0.6], [0.085, 1.85], [0.11, 2.06], [0.2, 2.2]], 0xffe6ec, 18, 14);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      flower(k, Math.sin(a) * 0.105, 2.0, Math.cos(a) * 0.105, 0.04, PET[1], [0, a, 0]);
      const b = a + 0.52;
      k.ball(0.07, 0xffffff, Math.sin(b) * 0.078, 1.3, Math.cos(b) * 0.078, { s: [0.46, 2.2, 0.28], r: [0, b, 0], seg: 10, seg2: 8 });
    }
    for (let i = 0; i < N; i += 2) gore(k, (i / N) * TAU, ((i + 1) / N) * TAU, ROOF);
    for (let i = 0; i < N * 2; i++) if ((i >> 1) % 2) scallop(k, i, CREAM);
    // 花串一段一段垂下
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const a = ((i + j / 6) / 6) * TAU;
        flower(k, Math.sin(a) * 0.985, 2.29 - Math.sin((Math.PI * j) / 6) * 0.12, Math.cos(a) * 0.985, j === 0 ? 0.058 : j % 2 ? 0.032 : 0.04, PET[(i + j) % 3], [-0.1, a, j]);
      }
  });
  put(t, 'cr_crown', 'P', (k) => {
    for (const q of [0, Math.PI]) flower(k, 0, 2.93, q ? -0.012 : 0.012, 0.11, PET[1], [0, q, 0]);
  });
  put(t, 'cr_topA', 'A', (k) => {
    for (let i = 1; i < N; i += 2) gore(k, (i / N) * TAU, ((i + 1) / N) * TAU, ROOF);
    k.add(new THREE.RingGeometry(0.52, 0.56, 36), 0xffffff, 0, 0.221, 0, { r: [-H, 0, 0] });
  });
  put(t, 'cr_topB', 'B', (k) => {
    for (let i = 0; i < N * 2; i++) if (!((i >> 1) % 2)) scallop(k, i, 0xffffff);
  });
  put(t, 'cr_topG', 'G', (k) => {
    k.ring(0.945, 0.02, GOLD, 0, 2.245, 0, { r: [H, 0, 0], seg: 36 });
    k.ball(0.045, GOLD, 0, 2.79, 0, { seg: 12, seg2: 8 });
    k.cyl(0.01, 0.01, 0.08, GOLD, 0, 2.84, 0, { seg: 6 });
    for (const y of [0.36, 1.86]) k.ring(0.097, 0.012, GOLD, 0, y, 0, { r: [H, 0, 0], seg: 18 });
    for (const s of [-1, 1]) {
      k.cyl(0.016, 0.016, 2.02, GOLD, 0, 1.23, s * 0.5, { seg: 8 });
      k.ball(0.03, GOLD, 0, 0.23, s * 0.5, { seg: 8, seg2: 6 });
    }
  });
  put(t, 'cr_lamp', 'L', (k) => {
    for (let i = 0; i < 20; i++) k.ball(0.018, 0xfff0b8, Math.sin((i / 20) * TAU) * 0.89, 2.18, Math.cos((i / 20) * TAU) * 0.89, { seg: 5, seg2: 3 });
  });
  // 🐰🦊 兩匹小馬：面向轉的方向；坐的人跟著 seat 這個點走（homeRoom 的 rideAt）
  const riders = [];
  const ponies = [1, -1].map((s) => {
    const p = new THREE.Group();
    p.position.set(-0.12 * s, 0.13, 0.5 * s);
    p.rotation.y = H * s;
    const b = new THREE.Group();
    b.scale.setScalar(SP);
    pony(b, s < 0);
    const seat = new THREE.Group();
    seat.position.set(0, SP * 0.5, -0.05);
    p.add(b, seat);
    t.add(p);
    riders.push(seat);
    return p;
  });
  g.userData.riders = riders;
  // 🌸 轉的時候飄的花瓣
  if (!petals.length) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.03);
    s.quadraticCurveTo(-0.034, 0, -0.011, 0.03);
    s.lineTo(0, 0.02);
    s.lineTo(0.011, 0.03);
    s.quadraticCurveTo(0.034, 0, 0, -0.03);
    petals.push(markShared(new THREE.ShapeGeometry(s, 3)), markShared(new THREE.MeshStandardMaterial({ color: 0xffc4d6, side: THREE.DoubleSide, roughness: 0.8 })));
  }
  const PN = 16;
  const pm = new THREE.InstancedMesh(petals[0], petals[1], PN);
  pm.userData.noTint = true;
  pm.frustumCulled = false;
  pm.visible = false;
  o.add(pm);
  const d = new THREE.Object3D();
  g.userData.tick = (_dt, time) => {
    const s = (performance.now() - CAR.t0) / 1000;
    const on = s >= 0 && s < CAR_SEC;
    if (!on && !pm.visible && t.rotation.y === 0) return;
    pm.visible = on;
    const amp = on ? Math.min(1, s / IN, (CAR_SEC - s) / OUT) : 0;
    t.rotation.y = on ? turned(s) * TURNS * TAU : 0;
    ponies.forEach((p, i) => (p.position.y = 0.13 + (0.055 - Math.cos(s * 2.2 + i * Math.PI) * 0.055) * amp));
    if (!on) return;
    for (let i = 0; i < PN; i++) {
      const u = (s * 0.16 + i * 0.618) % 1;
      const a = i * 2.4 + u * 2.2 + time * 0.1;
      const r = 0.95 + ((i * 37) % 30) / 100 + Math.sin(u * 9 + i) * 0.06;
      d.position.set(Math.sin(a) * r, 2.2 - u * 2.15, Math.cos(a) * r);
      d.rotation.set(u * 9 + i, a * 2, i);
      d.scale.setScalar(Math.min(1, amp, u * 8, (1 - u) * 8));
      d.updateMatrix();
      pm.setMatrixAt(i, d.matrix);
    }
    pm.instanceMatrix.needsUpdate = true;
  };
  return true;
}
const ROOF = [[0.945, 2.23], [0.77, 2.35], [0.48, 2.46], [0.23, 2.6], [0.05, 2.77]];
const scallop = (k, i, c) => {
  const a = ((i + 0.5) / (N * 2)) * TAU;
  k.ball(0.123, c, Math.sin(a) * 0.945, 2.2, Math.cos(a) * 0.945, { s: [1, 0.95, 0.16], r: [0, a, 0], seg: 10, seg2: 6 });
};
