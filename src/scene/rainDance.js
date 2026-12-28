import * as THREE from 'three';
import { kit } from './bakeColors.js';

/**
 * 🌧️💃 雨中跳舞（作者 12/28 19:31「雨衣 動作增加雨中跳舞特效」、19:32「照你的建議」）
 *   穿青蛙連帽雨衣按「跳舞」：頭上一朵小烏雲下雨 → 左右踩水 → 轉一圈 → 再踩 → 大跳一下 → 雨停、雲變白、小彩虹；一輪 LOOP 秒
 *   腳邊有水窪、漣漪、水花，一隻小青蛙跟著跳；拿雨傘的人雨滴從傘邊甩出去
 *   ⚡ 雨滴、水花、漣漪各一組 InstancedMesh（一次畫完），形狀材質大家共用；數量固定，每幀不 new
 */
export const LOOP = 11;
export const RAIN_END = 8;
const { PI, sin, cos, abs, max, min, floor, hypot } = Math;
// ☂️ 雨傘（outfitRain.js 的 brolly）：傘頂在手的座標裡哪裡、8 根傘骨的尖端
const TOP = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, 0, -0.17)).setPosition(0, 0, 0.03).multiply(new THREE.Matrix4().makeTranslation(0, 1, 0));
const RIM = 0.56;
const MI = new THREE.Matrix4();
const MB = new THREE.Matrix4();
const BC = new THREE.Vector3();
const TIP = Array.from({ length: 8 }, () => new THREE.Vector3());
const TAU = PI * 2;
const BEAT = 0.5; // 踩一下幾秒
const JUMP = [7.0, 7.75]; // 最後大跳
const ease = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x));

/** 舞步：t 秒時身體要怎麼動（ProceduralFox 的 dance 用） */
export function rainStep(t) {
  t %= LOOP;
  const o = { lean: 0, up: 0, head: 0, feet: [0, 0], arms: [[-0.42, 0.56, 0.1], [0.42, 0.56, 0.1]], spin: 0, foot: -1 };
  if (t >= RAIN_END) { // 雨停了：抬頭看彩虹、輕輕搖
    const k = sin((t - RAIN_END) * 3);
    return Object.assign(o, { lean: k * 0.06, head: k * 0.08, look: -0.22 * ease((t - RAIN_END) * 2), arms: [[-0.3, 0.6, 0.24], [0.3, 0.6, 0.24]] });
  }
  if (t >= JUMP[0] - 0.25) {
    if (t < JUMP[0]) return Object.assign(o, { up: -0.06 * sin(((t - JUMP[0] + 0.25) / 0.25) * PI * 0.5) });
    const k = min(1, (t - JUMP[0]) / (JUMP[1] - JUMP[0]));
    const h = sin(k * PI) * 0.4;
    return Object.assign(o, { up: h, feet: [h, h], arms: [[-0.44, 0.6 + h * 0.5, 0.1], [0.44, 0.6 + h * 0.5, 0.1]] });
  }
  const i = floor(t / BEAT);
  const u = (t % BEAT) / BEAT;
  const s = i % 2 ? 1 : -1;
  const lift = sin(min(1, u / 0.72) * PI) ** 0.8;
  o.foot = i % 2;
  o.feet[i % 2] = lift * 0.15;
  o.up = lift * 0.045;
  o.lean = -s * lift * 0.17;
  o.head = s * lift * 0.12;
  o.arms = [[-0.42, 0.54 + (s < 0 ? lift : -lift) * 0.13, 0.12], [0.42, 0.54 + (s > 0 ? lift : -lift) * 0.13, 0.12]];
  if (t > 3 && t < 5) o.spin = ease((t - 3) / 2) * TAU;
  return o;
}

// ---------- 共用的形狀、材質 ----------
let G = null;
const shared = (x) => ((x.userData ??= {}).shared = true, x);
function gear() {
  if (G) return G;
  const c = kit();
  // 雲：一整朵圓圓的，底下平平
  const P = [[0, 0, 0, 0.27], [-0.25, -0.03, 0.02, 0.2], [0.26, -0.02, 0, 0.21], [-0.12, 0.1, -0.05, 0.2], [0.13, 0.13, -0.02, 0.19], [0.02, -0.02, 0.15, 0.2], [-0.42, -0.07, 0, 0.12], [0.44, -0.07, 0.01, 0.13]];
  const g0 = new THREE.SphereGeometry(1, 56, 34);
  const p = g0.attributes.position;
  for (let i = 0; i < p.count; i++) { // 從中間往外找最外面那顆球的表面，邊邊揉順
    const d = [p.getX(i), p.getY(i), p.getZ(i)];
    let R = 0.1;
    for (const [x, y, z, r] of P) {
      const b = d[0] * x + d[1] * y + d[2] * z;
      const q = b * b - (x * x + y * y + z * z) + r * r;
      if (q > 0) R = max(R, b + Math.sqrt(q));
    }
    p.setXYZ(i, d[0] * R, max(-0.13, d[1] * R), d[2] * R);
  }
  g0.computeVertexNormals();
  c.add(g0, 0xffffff);
  const f = kit(); // 🐸 小青蛙
  f.ball(0.075, 0x86cf5e, 0, 0.06, 0, { s: [1.08, 0.82, 1], seg: 20, seg2: 14 });
  f.ball(0.056, 0xeaf6c8, 0, 0.045, 0.027, { s: [1.05, 0.72, 0.95], seg: 18, seg2: 12 });
  for (const s of [-1, 1]) {
    f.ball(0.027, 0x86cf5e, s * 0.04, 0.118, 0.022, { seg: 14, seg2: 10 });
    f.ball(0.017, 0xffffff, s * 0.041, 0.122, 0.037, { seg: 12, seg2: 8 });
    f.ball(0.0105, 0x2a1a14, s * 0.041, 0.122, 0.048, { seg: 10, seg2: 8 });
    f.ball(0.012, 0xffa8b0, s * 0.056, 0.076, 0.06, { s: [1, 0.6, 0.4], seg: 10, seg2: 6 });
    f.ball(0.03, 0x74bd4e, s * 0.07, 0.024, -0.012, { s: [0.8, 0.8, 1.35], seg: 14, seg2: 9 });
    f.ball(0.018, 0x86cf5e, s * 0.052, 0.011, 0.062, { s: [1.25, 0.5, 1.2], seg: 12, seg2: 7 });
  }
  f.add(new THREE.TorusGeometry(0.019, 0.0032, 5, 12, PI), 0x4a7a34, 0, 0.088, 0.072, { r: [0, 0, PI] });
  const r = kit(); // 🌈 小彩虹
  [0xff8a8a, 0xffc070, 0xfff08a, 0x9ae08a, 0x8ac8ff, 0xc8a8ff].forEach((q, i) => r.add(new THREE.TorusGeometry(0.62 - i * 0.042, 0.022, 7, 40, PI), q));
  const M = (o) => shared(new THREE.MeshStandardMaterial({ roughness: 0.8, ...o }));
  G = {
    cloud: shared(c.geo()), frog: shared(f.geo()), bow: shared(r.geo()),
    drop: shared(drop()), ring: shared(new THREE.TorusGeometry(1, 0.045, 5, 34).rotateX(PI / 2)), pud: shared(puddle()),
    frogM: M({ vertexColors: true }),
    dropM: shared(new THREE.MeshBasicMaterial({ vertexColors: true })),
    ringM: shared(new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.6, depthWrite: false })),
  };
  return G;
}
/** 💧 胖胖的水滴（作者 12/28 19:38「雨滴形狀可以可愛點嗎」）：上面尖尖、下面圓圓，淺到深的粉藍＋白色反光；半徑約 1、高約 3 */
function drop() {
  const k = kit();
  const P = [[0, -1], [0.55, -0.84], [0.93, -0.38], [1, 0], [0.86, 0.5], [0.52, 1.05], [0.2, 1.6], [0, 1.95]].map(([a, b]) => new THREE.Vector2(a, b));
  k.add(new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(11).map((v) => new THREE.Vector2(max(0, v.x), v.y)), 14), 0xffffff);
  for (const a of [0.5, 2.6, 4.7]) k.ball(0.27, 0xffffff, sin(a) * 0.76, 0.32, cos(a) * 0.76, { s: [0.75, 1.35, 0.75], r: [0, a, 0.25], seg: 8, seg2: 6 });
  const g = k.geo();
  const [p, c] = [g.attributes.position, g.attributes.color];
  const A = new THREE.Color(0xc8ecff);
  const B = new THREE.Color(0x6cb8f6);
  const C = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (hypot(x, z) > 0.985 && y > 0.02 && y < 0.72 && hypot(x, y, z) > 1.02) continue; // 反光留白
    C.copy(B).lerp(A, max(0, min(1, (y + 1) / 2.6)));
    c.setXYZ(i, C.r, C.g, C.b);
  }
  return g;
}
/** 水窪：邊邊彎彎的一片 */
function puddle() {
  const s = new THREE.Shape();
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU;
    const r = 0.62 * (1 + 0.07 * sin(a * 3 + 1) + 0.05 * sin(a * 5));
    s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r * 0.84);
  }
  return new THREE.ShapeGeometry(s, 1).rotateX(-PI / 2);
}
const NR = 34;
const NS = 26;
const NC = 6;
const X = new THREE.Object3D();
const hide = (m, i) => (X.scale.setScalar(0), X.updateMatrix(), m.setMatrixAt(i, X.matrix));
const CA = new THREE.Color(0x7f8ba6);
const CB = new THREE.Color(0xffffff);

/** 一個人的雨。update 的選項：big 雲多大（一起跳的人越多越大）、cloud 雲是不是由我畫、cx cz 雲在大家中間、fade 提早不跳了就淡掉 */
export function createRain() {
  const S = gear();
  const g = new THREE.Group();
  g.name = 'pass';
  const own = (geo, o) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, ...o }));
  const cloud = own(S.cloud, { vertexColors: true, emissive: 0x8a94b0, emissiveIntensity: 0.18 });
  const bow = new THREE.Mesh(S.bow, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  const pud = own(S.pud, { color: 0x86b8dc, roughness: 0.12, metalness: 0.15, opacity: 0, depthWrite: false });
  const frog = new THREE.Mesh(S.frog, S.frogM);
  const rain = new THREE.InstancedMesh(S.drop, S.dropM, NR);
  const spl = new THREE.InstancedMesh(S.drop, S.dropM, NS);
  const ring = new THREE.InstancedMesh(S.ring, S.ringM, NC);
  for (const m of [rain, spl, ring]) m.frustumCulled = false;
  pud.position.y = 0.012;
  g.add(cloud, bow, pud, frog, rain, spl, ring);
  const D = Array.from({ length: NR }, (_, i) => ({ a: i * 2.39996, q: Math.sqrt((i + 0.5) / NR), o: (sin(i * 127.1) * 43758.5453) % 1 }));
  for (const d of D) d.o = abs(d.o);
  const P = Array.from({ length: NS }, () => ({ t: 9, x: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }));
  const C = Array.from({ length: NC }, () => ({ t: 9, x: 0, z: 0, k: 1 }));
  let ip = 0;
  let ic = 0;
  let last = -1;
  const splash = (x, z, n, k) => {
    Object.assign(C[ic++ % NC], { t: 0, x, z, k });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ip;
      Object.assign(P[ip++ % NS], { t: 0, x, z, vx: cos(a) * 0.75 * k, vz: sin(a) * 0.75 * k, vy: (1.25 + (i % 3) * 0.3) * k, s: 0.6 + (i % 3) * 0.25 });
    }
  };
  /** @returns 這一刻踩到水了嗎（播聲音用）：0 沒有、1 踩水、2 大跳落地 */
  const update = (t, dt, { top = 1.5, brolly = null, big = 1, cloud: mine = true, cx = 0, cz = 0, fade = 1 } = {}) => {
    if (t < last) last = -1;
    const w = t % LOOP;
    const wet = ease(w / 0.6) * (1 - ease((w - RAIN_END + 0.4) / 0.8)); // 雨下多大
    const dry = ease((w - RAIN_END) / 1.1); // 放晴
    const out = ease((LOOP - w) / 0.7) * fade;
    let hit = 0;
    // 踩水：每一拍落地的那一下
    const land = (x) => last >= 0 && last < x && w >= x;
    for (let i = 0; i < 13; i++) if (land(i * BEAT + BEAT * 0.72) && i * BEAT + BEAT < JUMP[0] - 0.2) splash(i % 2 ? 0.14 : -0.14, 0.16, 7, 0.8), (hit = 1);
    if (land(JUMP[1])) splash(0, 0.05, 20, 1.45), splash(0.3, 0.1, 0, 1), (hit = 2);
    last = w;
    cloud.position.set(sin(w * 0.9) * 0.05, top + 0.42 + sin(w * 1.7) * 0.03 + dry * 0.22, -0.02);
    cloud.visible = mine; // 站在一起的人共用一朵
    cloud.position.x += cx;
    cloud.position.z += cz;
    cloud.scale.setScalar(max(0.001, ease(w / 0.45) * big * (1 + dry * 0.08) * fade));
    cloud.material.color.copy(CA).lerp(CB, dry);
    cloud.material.opacity = 0.97 * out;
    bow.visible = mine && dry > 0.02;
    bow.position.set(cx, top - 0.32, cz - 0.42);
    bow.scale.setScalar((0.75 + 0.55 * dry) * big);
    bow.material.opacity = 0.8 * dry * out;
    pud.material.opacity = 0.62 * ease(w / 1.4) * out;
    pud.scale.setScalar(0.55 + 0.45 * ease(w / 2));
    // 雨滴：從雲底下掉到地上；撐傘的人，中間的沿著傘邊滑下去
    const base = top + 0.28;
    const sx = brolly ? 0.22 : 0; // 撐傘的人：雲往傘那邊一點
    cloud.position.x += sx;
    if (w >= JUMP[0] && w < JUMP[1] + 0.2) cloud.position.y += sin(min(1, (w - JUMP[0]) / (JUMP[1] - JUMP[0] + 0.2)) * PI) * (brolly ? 0.48 : 0.2); // 大跳：雲被頂得往上彈一下，不會撞到傘
    if (brolly) { // 真正的傘現在在哪裡（brolly＝手上那把傘）
      brolly.updateWorldMatrix(true, false);
      MB.copy(MI.copy(g.matrixWorld).invert()).multiply(brolly.matrixWorld).multiply(TOP);
      BC.set(0, 0, 0).applyMatrix4(MB);
      TIP.forEach((v, k) => v.set(cos((k / 8) * TAU) * RIM, -0.03, sin((k / 8) * TAU) * RIM).applyMatrix4(MB));
    }
    const sp = w > 3 && w < 5 ? sin(((w - 3) / 2) * PI) : 0; // 轉圈：甩出去
    for (let i = 0; i < NR; i++) {
      const d = D[i];
      if (i / NR > wet * fade) { hide(rain, i); continue; }
      let [x, y, z, z0] = [0, 0, 0, 0.024 + (i % 4) * 0.0035];
      if (brolly && i % 2) { // 傘骨尖端：水珠慢慢長大 → 直直滴下來
        const k = i >> 1;
        const u = (d.o + w * 0.72) % 1;
        const v = max(0, (u - 0.42) / 0.58);
        const T = TIP[k % 8];
        const q = 1 + sp * v * 0.7;
        (x = BC.x + (T.x - BC.x) * q), (z = BC.z + (T.z - BC.z) * q), (y = (T.y - 0.03) * (1 - v * v));
        z0 *= min(1, u / 0.36);
        if (hypot(x, z) < 0.5 && y < top) { hide(rain, i); continue; } // 不滴在自己臉上
      } else {
        const u = (d.o + w * 1.5) % 1;
        const q = 0.5 * d.q;
        (x = sx + cos(d.a) * q), (z = sin(d.a) * q * 0.85);
        const c = brolly ? hypot(x - BC.x, z - BC.z) / RIM : 9;
        const roof = c < 1 ? BC.y + 0.24 * (1 - c * c) + 0.02 : hypot(x, z) < 0.42 ? top - 0.12 : 0; // 掉在傘上、頭上就停住
        y = base - u * (base - roof);
      }
      X.position.set(x, y, z);
      X.scale.set(z0, z0 * 1.05, z0);
      X.updateMatrix();
      rain.setMatrixAt(i, X.matrix);
    }
    X.rotation.set(0, 0, 0);
    for (let i = 0; i < NS; i++) {
      const q = P[i];
      if ((q.t += dt) > 0.62) { hide(spl, i); continue; }
      X.position.set(q.x + q.vx * q.t, max(0.02, 0.03 + q.vy * q.t - 3.6 * q.t * q.t), q.z + q.vz * q.t);
      X.scale.setScalar(0.03 * q.s * (1 - q.t / 0.8));
      X.updateMatrix();
      spl.setMatrixAt(i, X.matrix);
    }
    for (let i = 0; i < NC; i++) {
      const q = C[i];
      if ((q.t += dt) > 0.85) { hide(ring, i); continue; }
      const u = q.t / 0.85;
      X.position.set(q.x, 0.02 + i * 0.0006, q.z);
      X.scale.set((0.06 + u * 0.34) * q.k, (0.05 + 0.1 * (1 - u)) * 1, (0.06 + u * 0.34) * q.k);
      X.updateMatrix();
      ring.setMatrixAt(i, X.matrix);
    }
    for (const m of [rain, spl, ring]) m.instanceMatrix.needsUpdate = true;
    // 🐸 跟著拍子跳；最後一起大跳、看彩虹
    const show = ease((w - 0.7) * 2.5) * out;
    const h = w >= JUMP[0] && w < JUMP[1] ? sin(((w - JUMP[0]) / (JUMP[1] - JUMP[0])) * PI) * 0.34 : w < RAIN_END ? abs(sin((w / BEAT) * PI)) * 0.1 : 0;
    frog.position.set(0.52, 0.012 + h, 0.3);
    frog.rotation.set(0, -0.35 + (w > 3 && w < 5 ? ease((w - 3) / 2) * TAU : 0), 0);
    const sq = h < 0.02 ? 0.92 : 1.05;
    frog.scale.set(show * 1.15 / sq, show * 1.15 * sq, show * 1.15 / sq);
    frog.visible = show > 0.01;
    return hit;
  };
  const dispose = () => {
    g.removeFromParent();
    for (const m of [cloud, bow, pud]) m.material.dispose();
    for (const m of [rain, spl, ring]) m.dispose();
  };
  return { group: g, update, dispose };
}
