import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { tentDoor, tentWindow } from './newTentCloud.js';

/**
 * 🌙 月亮屋（作者 12/23 看過模擬圖「都喜歡」，星空月票 600 🌰，4/1 開賣）
 *   外面：小圓屋靠在睡著的大月亮懷裡，月亮尖端掛著星星
 *   屋裡：矮牆上面整片都是星空，慢慢轉；有真的星座連線，一進來是現在這個季節的
 *   互動：⭐ 拉星星繩（月亮燈變亮、劃過一顆流星）、🔭 星象儀（轉一下，星空換下一個季節）；只好看，沒有加成
 */
const { PI } = Math;
const V = (...a) => new THREE.Vector3(...a);
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);
const star = (r, d = 0.08, bevel = 0) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5;
    const q = i % 2 ? r * 0.5 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
};
/** 彎彎的月亮：中間胖、兩頭尖 */
function crescent(R0, thick, nu = 64, kv = 16) {
  const p = [];
  const ix = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const a = 0.95 + u * 4.5;
    const w = Math.sin(PI * u) ** 0.62 * thick + 0.02;
    for (let k = 0; k <= kv; k++) {
      const b = (k / kv) * PI * 2;
      const r = R0 + Math.cos(b) * w;
      p.push(Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * w * 0.8);
    }
  }
  for (let i = 0; i < nu; i++)
    for (let k = 0; k < kv; k++) {
      const a = i * (kv + 1) + k;
      const b = a + kv + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** 睡著的臉：彎彎的眼睛、腮紅、微笑 */
function sleepFace(kit, k, dx = 0.36) {
  const f = new THREE.Group();
  const ink = kit.mat('tfInk', 0x4a3426, { roughness: 0.4 });
  const blush = kit.mat('tfBlush', 0xffb3b0);
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.TorusGeometry(0.15 * k, 0.034 * k, 6, 14, PI), ink, s * dx * k, 0, 0);
    e.rotation.z = PI;
    f.add(e);
    const b = mesh(new THREE.SphereGeometry(0.12 * k, 10, 7), blush, s * (dx + 0.24) * k, -0.17 * k, -0.02 * k);
    b.scale.set(1.25, 0.7, 0.35);
    f.add(b);
  }
  const sm = mesh(new THREE.TorusGeometry(0.1 * k, 0.027 * k, 6, 12, PI), ink, 0, -0.1 * k, 0.01);
  sm.rotation.z = PI;
  f.add(sm);
  return f;
}
const GOLD = { metalness: 0.35, roughness: 0.4 };

export function buildMoon(sh, add, outside, g, kit) {
  if (outside) moonOutside(g, kit);
  else moonInside(sh, g, kit);
}

function moonOutside(g, kit) {
  const { mat, glow } = kit;
  const gold = mat('mnGold', 0xe2b457, GOLD);
  const cream = mat('mnCream', 0xfff6e4, { roughness: 0.6 });
  const lit = glow('mnStar', 0xffe08a);
  const root = new THREE.Group();
  root.scale.setScalar(0.94);
  root.position.x = -0.55; // 門在中間偏右一點，整間不會佔到隔壁
  g.add(root);
  // 🌙 大月亮
  const moon = mesh(crescent(2.55, 0.98), mat('mnMoon', 0xffe08c, { roughness: 0.5, emissive: 0xffc94a, emissiveIntensity: 0.3 }), -0.15, 3.35, -1.0);
  root.add(moon);
  const f = sleepFace(kit, 1);
  f.position.set(-2.62, 3.65, -0.17);
  f.rotation.y = -0.12;
  root.add(f);
  for (const [x, y, r] of [[-1.65, 5.45, 0.2], [-2.45, 2.3, 0.17], [-0.75, 5.85, 0.13]]) {
    const c = mesh(new THREE.SphereGeometry(r, 12, 8), mat('mnPit', 0xf3d488), x, y, -0.27);
    c.scale.z = 0.3;
    root.add(c);
  }
  // 小圓屋
  root.add(mesh(new THREE.CylinderGeometry(1.95, 2.05, 2.0, 32), cream, 0.95, 1.35, -0.2));
  root.add(mesh(new THREE.ConeGeometry(2.4, 1.5, 32), mat('mnRoof', 0x3c4a86, { roughness: 0.6 }), 0.95, 3.08, -0.2));
  const eave = mesh(new THREE.TorusGeometry(2.32, 0.09, 8, 36), gold, 0.95, 2.36, -0.2);
  eave.rotation.x = PI / 2;
  root.add(eave);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * PI * 2;
    const k = 0.28 + (0.5 * ((i * 7) % 5)) / 5;
    const r = 2.4 * (1 - k) + 0.05;
    const s = mesh(star(0.11, 0.02), lit, 0.95 + Math.sin(a) * r, 2.33 + k * 1.5, -0.2 + Math.cos(a) * r);
    s.rotation.set(-0.95, a, 0, 'YXZ');
    root.add(s);
  }
  root.add(mesh(star(0.36, 0.12, 0.03), lit, 0.95, 4.05, -0.24));
  const d = tentDoor(kit, 0.6, 1.02, mat('mnDoor', 0x7d5a9a, { roughness: 0.5 }), gold);
  d.position.set(0.95, 0.38, 1.78);
  root.add(d);
  for (const a of [-0.72, 0.72]) {
    const w = tentWindow(kit, 0.32, gold);
    w.position.set(0.95 + Math.sin(a) * 1.99, 1.5, -0.2 + Math.cos(a) * 1.99);
    w.rotation.y = a;
    root.add(w);
  }
  // 月亮尖端掛的星星
  for (const [x, l] of [[0.95, 0.5], [0.42, 0.72]]) {
    root.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, l + 0.1, 5), gold, x, 5.42 - l / 2, -0.98));
    root.add(mesh(star(0.24, 0.08, 0.02), lit, x, 5.3 - l, -1.02));
  }
  // 地上的月光台、台階、小雲
  root.add(mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.35, 36), mat('mnBase', 0xcfd8f2), 0.3, 0.17, 0));
  for (const i of [0, 1]) root.add(mesh(new THREE.CylinderGeometry(0.9 - 0.2 * i, 0.95 - 0.2 * i, 0.22 + 0.12 * i, 24), cream, 0.95, 0.11 + 0.06 * i, 3.05 - 0.3 * i));
  const white = mat('cdWhite', 0xffffff, { roughness: 0.95, emissive: 0xb9c8f0, emissiveIntensity: 0.12 });
  for (const [x, y, z, r] of [[-2.7, 0.35, 0.9, 0.62], [-2.1, 0.3, 1.5, 0.55], [-1.4, 0.28, 1.9, 0.48], [3.0, 0.32, 0.9, 0.5], [2.6, 0.26, 1.6, 0.4]]) root.add(mesh(new THREE.SphereGeometry(r, 14, 10), white, x, y, z));
  // 門邊的小燈
  root.add(mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.95, 7), mat('mnIron', 0x3f4550), 2.05, 0.6, 2.35), mesh(new THREE.SphereGeometry(0.14, 12, 9), glow('mnLamp', 0xffd08a), 2.05, 1.15, 2.35));
  mergeStatic(root, undefined, { thin: true });
}

/**
 * ✨ 四季的星座（形狀照真的）：st＝每顆星 [左右, 上下]（度，中間是 0,0），ln＝哪兩顆連起來
 */
const SIGNS = {
  dipper: { st: [[-14, 5], [-8, 6], [-3, 3], [2, 1], [3, -5], [11, -6], [12, 1]], ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] }, // 北斗七星
  leo: { st: [[-13, -3], [-7, 2], [-7, -4], [5, 1], [4, 6], [8, 9], [12, 7], [6, -5]], ln: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 5], [5, 6], [3, 7], [7, 2]] }, // 獅子座
  scorpius: { st: [[10, 9], [12, 5], [11, 1], [6, 3], [3, 0], [1, -5], [0, -10], [-4, -12], [-9, -11], [-11, -7], [-8, -5]], ln: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]] }, // 天蠍座
  cygnus: { st: [[0, 11], [0, 4], [0, -3], [1, -11], [-9, 6], [9, 2], [-13, 9]], ln: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5], [6, 4]] }, // 天鵝座
  cassiopeia: { st: [[-11, 4], [-6, -4], [0, 2], [6, -5], [11, 3]], ln: [[0, 1], [1, 2], [2, 3], [3, 4]] }, // 仙后座
  pegasus: { st: [[-6, 6], [6, 7], [7, -5], [-6, -6], [12, -8], [15, -3], [-13, 9]], ln: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [0, 6]] }, // 飛馬座
  orion: { st: [[-6, 10], [6, 9], [-2, 1], [0, 0], [2, -1], [-5, -9], [6, -10], [0, 13]], ln: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [7, 1], [5, 6]] }, // 獵戶座
  gemini: { st: [[-5, 11], [4, 11], [-5, 3], [5, 3], [-7, -5], [-3, -10], [3, -9], [8, -6]], ln: [[0, 1], [0, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]] }, // 雙子座
};
const SEASONS = [['dipper', 'leo'], ['scorpius', 'cygnus'], ['cassiopeia', 'pegasus'], ['orion', 'gemini']];
const nowSeason = () => Math.floor(((new Date(Date.now() + 8 * 3600e3).getUTCMonth() + 10) % 12) / 3); // 3～5 月＝春

function moonInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const WALL = 1.3;
  const gold = mat('mnGold', 0xe2b457, GOLD);
  const cream = mat('mnCream', 0xfff6e4, { roughness: 0.6 });
  // 矮牆、上面整片星空：只畫內側（鏡頭在外面看得進來）
  g.add(mesh(new THREE.CylinderGeometry(R, R, WALL, 44, 1, true), mat('mnWall', 0xf6e8d2, { side: THREE.BackSide, emissive: 0x8a6a4a, emissiveIntensity: 0.18 }), 0, WALL / 2, 0));
  const dg = new THREE.SphereGeometry(R, 40, 16, 0, PI * 2, 0, PI / 2);
  const cl = new Float32Array(dg.attributes.position.count * 3);
  const top = new THREE.Color(0x131a45);
  const mid = new THREE.Color(0x2c3a80);
  const low = new THREE.Color(0x6a5aa6);
  const c = new THREE.Color();
  for (let i = 0; i < cl.length / 3; i++) {
    const k = clamp(dg.attributes.position.getY(i) / R);
    (k < 0.35 ? c.copy(low).lerp(mid, k / 0.35) : c.copy(mid).lerp(top, (k - 0.35) / 0.65)).toArray(cl, i * 3);
  }
  dg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  const skyM = glow('mnSky', 0xffffff);
  Object.assign(skyM, { vertexColors: true, side: THREE.BackSide, fog: false });
  g.add(mesh(dg, skyM, 0, WALL, 0));
  // 後半圈的金邊、牆腳木條
  const trim = new THREE.Group();
  g.add(trim);
  for (const [y, r, m] of [[WALL, 0.055, gold], [0.08, 0.07, mat('mnWood', 0xb98a58)]]) {
    const t = mesh(new THREE.TorusGeometry(R - 0.03, r, 7, 40, PI * 1.1), m, 0, y, 0);
    t.rotation.set(-PI / 2, 0, -PI * 0.05);
    trim.add(t);
  }
  mergeStatic(trim);
  // 門：只畫朝屋裡的那一面
  const flat = (w, h) => {
    const q = new THREE.Shape();
    q.moveTo(-w, 0);
    q.lineTo(w, 0);
    q.lineTo(w, h);
    q.absarc(0, h, w, 0, PI, false);
    return new THREE.ShapeGeometry(q, 14);
  };
  const door = new THREE.Group();
  door.position.set(0, 0, R - 0.02);
  door.rotation.y = PI;
  door.add(mesh(flat(0.73, 1.0), gold), mesh(flat(0.6, 0.98), mat('mnDoor', 0x7d5a9a, { roughness: 0.5 }), 0, 0, 0.01), mesh(new THREE.CircleGeometry(0.2, 18), glow('tfWin', 0xffe2a0), 0, 1.05, 0.02));
  g.add(door);

  // ✨ 星空：全部朝裡面（從外面看不到，不會擋在鏡頭前面）
  const sky = new THREE.Group();
  sky.position.y = WALL;
  g.add(sky);
  const SR = R * 0.97;
  const dir = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(SR);
  const face = (geo, m, p, spin = 0) => {
    const o = mesh(geo, m, p.x, p.y, p.z);
    o.lookAt(0, 0, 0);
    o.rotateZ(spin);
    return o;
  };
  const dots = new THREE.Group();
  sky.add(dots);
  const tiny = [glow('mnDotA', 0xdfe8ff), glow('mnDotB', 0xfff0b8)];
  tiny.forEach((m) => (m.fog = false));
  let q = 11;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) dots.add(face(new THREE.CircleGeometry(0.012 + rnd() ** 2 * 0.032, 6), tiny[rnd() > 0.7 ? 1 : 0], dir(rnd() * PI * 2, Math.asin(0.04 + rnd() * 0.94))));
  mergeStatic(dots);
  const D = PI / 180;
  const M4 = new THREE.Matrix4();
  const starM = glow('mnBig', 0xffe59a);
  starM.fog = false;
  const lineM = glow('mnLine', 0x9fb0ec);
  lineM.fog = false;
  const shape = () => new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.cos(PI / 2 + (i * PI) / 5) * (i % 2 ? 0.035 : 0.075), Math.sin(PI / 2 + (i * PI) / 5) * (i % 2 ? 0.035 : 0.075)))));
  /** 一季的星空：兩個星座，各放兩次（轉到哪裡都看得到） */
  const seasonSky = (k) => {
    const s = new THREE.Group();
    for (let n = 0; n < 4; n++) {
      const { st, ln } = SIGNS[SEASONS[k][n % 2]];
      const az0 = (n * 90 - 32) * D;
      const p = st.map(([x, y]) => dir(az0 + ((x * 1.35) / Math.cos(34 * D)) * D, (34 + y * 1.35) * D));
      for (const v of p) s.add(face(shape(), starM, v));
      for (const [a, b] of ln) {
        const dv = p[b].clone().sub(p[a]);
        const len = dv.length();
        const o = mesh(new THREE.PlaneGeometry(Math.max(0.02, len - 0.16), 0.016), lineM);
        const mid2 = p[a].clone().add(p[b]).multiplyScalar(0.5).multiplyScalar(0.995);
        const x = dv.normalize();
        const z = mid2.clone().negate().normalize();
        const y = z.clone().cross(x).normalize();
        o.quaternion.setFromRotationMatrix(M4.makeBasis(x, y, x.clone().cross(y)));
        o.position.copy(mid2);
        s.add(o);
      }
    }
    mergeStatic(s);
    s.visible = false;
    sky.add(s);
    return s;
  };
  const skies = [null, null, null, null]; // 轉到那一季才做
  let cur = nowSeason();
  const showSky = (k) => {
    skies[k] ??= seasonSky(k);
    skies.forEach((s, i) => s && (s.visible = i === k));
  };
  showSky(cur);

  // 🌙 月亮燈（後牆前面、從天花板垂下來）＋⭐ 星星繩
  const LZ = -R + 1.15;
  const lamp = new THREE.Group();
  lamp.position.set(0, 0, LZ);
  lamp.userData.fix = true;
  g.add(lamp);
  const swing = new THREE.Group();
  swing.position.y = 3.9;
  lamp.add(swing);
  const moonM = mat('mnLampM', 0xffe9a8, { roughness: 0.5, emissive: 0xffcf6a, emissiveIntensity: 0.65 });
  const lm = mesh(crescent(0.44, 0.19, 40, 12), moonM, 0, -1.2, 0);
  lm.rotation.z = 0.12;
  swing.add(lm);
  const lf = sleepFace(kit, 0.32, 0.26);
  lf.position.set(-0.43, -1.15, 0.155);
  lf.rotation.y = -0.1;
  const hang = new THREE.Group();
  hang.add(lf, mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.75, 5), gold, 0.02, -0.38, 0));
  mergeStatic(hang);
  swing.add(hang);
  // 繩子掛在月亮的尖端上
  const cord = new THREE.Group();
  cord.position.set(0.2, -0.83, 0);
  swing.add(cord);
  const cb = new THREE.Group();
  cb.add(mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.15, 5), gold, 0, -0.57, 0), mesh(star(0.15, 0.06, 0.02), glow('mnStar', 0xffe08a), 0, -1.24, -0.03));
  mergeStatic(cb);
  cord.add(cb);
  // ☄️ 流星：一條往後變細的光
  const tail = new THREE.Shape();
  tail.moveTo(0, 0.045);
  tail.lineTo(1.5, 0);
  tail.lineTo(0, -0.045);
  tail.absarc(0, 0, 0.045, -PI / 2, PI / 2, true);
  const met = mesh(new THREE.ShapeGeometry(tail, 6), glow('mnMet', 0xfffbe0));
  met.material.fog = false;
  met.visible = false;
  g.add(met);
  const LONG = 6;
  let t1 = -1;
  let dirX = 1;
  cb.userData.pop = () => {
    if (t1 >= 0 && t1 < 2.4) return false;
    t1 = 0;
    dirX = -dirX;
    return true;
  };
  const path = (k) => dir(dirX * (-0.95 + k * 1.75), (62 - k * 34) * D).add(V(0, WALL, 0)).multiplyScalar(0.99);
  tickersOf(g).push((dt, time) => {
    swing.rotation.z = Math.sin(time * 0.7) * 0.025;
    cord.rotation.z = Math.sin(time * 1.1) * 0.05;
    if (t1 < 0) return;
    t1 += dt;
    cord.position.y = -0.83 - ease(clamp(t1 / 0.18)) * (1 - ease(clamp((t1 - 0.25) / 0.35))) * 0.16;
    moonM.emissiveIntensity = 0.65 + ease(clamp((t1 - 0.2) / 0.5)) * (1 - ease(clamp((t1 - LONG + 1.4) / 1.3))) * 0.75;
    const k = (t1 - 0.5) / 1.3;
    met.visible = k > 0 && k < 1;
    if (met.visible) {
      const a = path(k);
      const back = path(k - 0.05).sub(a).normalize();
      const z = a.clone().sub(V(0, WALL, 0)).negate().normalize();
      const y = z.clone().cross(back).normalize();
      met.position.copy(a);
      met.quaternion.setFromRotationMatrix(M4.makeBasis(back, y, back.clone().cross(y)));
      met.scale.set(Math.min(1, k * 5) * (1 - k * 0.4), 1 - k * 0.5, 1);
    }
    if (t1 > LONG) t1 = -1;
  });
  gadget(g, 'starcord', 0.2, LZ + 0.35, cb, true);

  // 🔭 星象儀：右邊
  const BX = R - 0.62;
  const BZ = -0.4;
  const orr = new THREE.Group();
  orr.position.set(BX, 0, BZ);
  orr.userData.fix = true;
  g.add(orr);
  const base = new THREE.Group();
  orr.add(base);
  base.add(mesh(new THREE.CylinderGeometry(0.22, 0.33, 0.55, 20), mat('mnWoodD', 0x8d5f3a), 0, 0.28, 0), mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.06, 20), gold, 0, 0.57, 0), mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.16, 8), gold, 0, 0.66, 0));
  mergeStatic(base);
  const ball = new THREE.Group();
  ball.position.y = 0.98;
  ball.rotation.z = 0.38;
  orr.add(ball);
  const globe = new THREE.Group();
  globe.add(mesh(new THREE.SphereGeometry(0.27, 24, 16), mat('mnRoof', 0x3c4a86, { roughness: 0.6 }), 0, 0, 0));
  for (let i = 0; i < 26; i++) {
    const y = 1 - (2 * (i + 0.5)) / 26;
    const a = i * 2.4;
    const r = Math.sqrt(1 - y * y);
    globe.add(mesh(new THREE.SphereGeometry(i % 5 ? 0.012 : 0.022, 6, 5), glow('mnStar', 0xffe08a), Math.cos(a) * r * 0.272, y * 0.272, Math.sin(a) * r * 0.272));
  }
  mergeStatic(globe);
  ball.add(globe);
  const rings = [[1.35, 0], [0.45, 0.9]].map(([rx, ry], i) => {
    const o = new THREE.Group();
    o.rotation.set(rx, ry, 0);
    const spin = new THREE.Group();
    spin.add(mesh(new THREE.TorusGeometry(0.38 + i * 0.05, 0.016, 6, 32), gold), mesh(new THREE.SphereGeometry(0.045, 10, 7), i ? mat('mnMoonS', 0xe7ecfb) : glow('mnStar', 0xffe08a), 0.38 + i * 0.05, 0, 0));
    mergeStatic(spin);
    o.add(spin);
    ball.add(o);
    return spin;
  });
  let t2 = -1;
  let swapped = true;
  globe.userData.pop = () => {
    if (t2 >= 0) return false;
    t2 = 0;
    swapped = false;
    return true;
  };
  /** 現在（或正要換成）哪一季：0 春、1 夏、2 秋、3 冬（main.js 說星座的名字用） */
  globe.userData.season = () => (swapped ? cur : (cur + 1) % 4);
  tickersOf(g).push((dt, time) => {
    let sp = 1;
    if (t2 >= 0) {
      t2 += dt;
      const k = clamp(t2 / 2.4);
      sp = 1 + Math.sin(k * PI) * 26; // 轉快 → 換一季 → 慢下來
      if (!swapped && k >= 0.5) {
        swapped = true;
        cur = (cur + 1) % 4;
        showSky(cur);
      }
      if (k >= 1) t2 = -1;
    }
    globe.rotation.y += dt * 0.25 * sp;
    rings[0].rotation.z += dt * 0.5 * Math.min(sp, 12);
    rings[1].rotation.z -= dt * 0.35 * Math.min(sp, 12);
    sky.rotation.y += dt * 0.012 * sp * (sp > 1 ? 4 : 1);
  });
  (g.userData.solids ??= []).push({ x: BX, z: BZ, dx: 0, dz: 0, r: 0.34 });
  gadget(g, 'orrery', BX - 0.75, BZ, globe, true);
}
