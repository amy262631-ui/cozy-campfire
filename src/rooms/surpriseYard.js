import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🎁 愚人節驚喜箱（作者 12/24 13:55 看模擬圖說可；4/1 開賣；原始檔 docs/設計_4月紙箱機器人驚喜箱.js.txt）
 *   按 E 打開（userData.prank(k)）：0 彈簧松果丑、1 彩帶紙花、2 噴奶油（臉上的奶油在 player/cream.js）
 *   ⚡ 形狀、材質全部共用；跳出來的東西平常藏著，玩完再收起來
 */
const TEAL = 0x3fa8a0;
const RED = 0xe8685a;
const GOLD = 0xf3c84a;
const W = 0.62;
const DUR = 4.4;
const N = 34;
const TAU = Math.PI * 2;
let S = null;
function shared() {
  if (S) return S;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#f3c84a';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#e8685a';
  for (let i = -1; i < 4; i++) {
    c.beginPath();
    c.moveTo(i * 21.33, 64), c.lineTo(i * 21.33 + 10.7, 64), c.lineTo(i * 21.33 + 42.7, 0), c.lineTo(i * 21.33 + 32, 0);
    c.fill();
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const v = (...a) => new THREE.Vector3(...a);
  // 箱子框、底、問號（四面都有，從哪邊走過來都看得到）
  const b = kit();
  b.box(W, 0.03, W, 0x6b4030, 0, 0.02, 0);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.05, 0.52, 0.05, TEAL, (s * W) / 2, 0.255, (k * W) / 2);
  for (let i = 0; i < 4; i++) {
    const at = { p: [0, 0, 0], r: [0, (i * Math.PI) / 2, 0] };
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-0.07, 0.1, 0), v(-0.045, 0.16, 0), v(0.02, 0.175, 0), v(0.07, 0.13, 0), v(0.055, 0.07, 0), v(0.005, 0.03, 0), v(0, -0.02, 0)]), 18, 0.022, 7), 0xffffff, 0, 0.24, W / 2 + 0.03, { at });
    b.ball(0.026, 0xffffff, 0, 0.15, W / 2 + 0.03, { seg: 10, at });
  }
  // 蓋子（轉軸在後面）
  const l = kit();
  l.box(W + 0.1, 0.07, W + 0.1, TEAL, 0, 0.035, W / 2);
  for (const s of [-1, 1]) l.ring(0.075, 0.026, 0xf6efe0, s * 0.08, 0.13, W / 2, { s: [1.2, 0.8, 1], r: [0, 0, s * 0.5], seg: 18 });
  l.ball(0.036, 0xf6efe0, 0, 0.105, W / 2);
  // 彈簧（高 1，用的時候再壓扁）
  const sp = kit();
  sp.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 61 }, (_, i) => v(Math.sin((i / 60) * 6 * TAU) * 0.1, i / 60, Math.cos((i / 60) * 6 * TAU) * 0.1))), 110, 0.014, 5), 0xc8d0d8);
  // 松果丑：松果臉、雙尖帽、一圈領子
  const j = kit();
  j.ball(0.19, 0xb9824c, 0, 0, 0, { s: [1.05, 0.95, 0.95], seg: 16, seg2: 11 });
  j.ball(0.14, 0xf6dcb6, 0, -0.02, 0.075, { s: [1.05, 0.9, 0.9], seg: 16, seg2: 11 });
  j.ball(0.036, 0xe23a3a, 0, -0.025, 0.205, { seg: 10 });
  j.add(new THREE.TorusGeometry(0.055, 0.009, 6, 12, Math.PI), 0x7a3a2a, 0, -0.05, 0.19, { r: [0, 0, Math.PI] });
  for (const s of [-1, 1]) {
    j.ball(0.02, 0x2a1c14, s * 0.06, 0.02, 0.198, { seg: 8, seg2: 6 });
    j.ball(0.028, 0xf08a8a, s * 0.1, -0.04, 0.172, { s: [1, 0.7, 0.5], seg: 8, seg2: 6 });
    const cu = new THREE.CatmullRomCurve3([v(0, 0.12, 0), v(s * 0.12, 0.27, 0), v(s * 0.25, 0.27, 0), v(s * 0.31, 0.15, 0)]);
    for (let i = 0; i < 12; i++) {
      const p = cu.getPointAt(i / 11);
      j.ball(0.125 * (1 - (i / 11) * 0.82), s < 0 ? RED : TEAL, p.x + s * 0.03, p.y, p.z - 0.01, { seg: 10, seg2: 7 });
    }
    j.ball(0.036, GOLD, s * 0.345, 0.12, 0, { seg: 8, seg2: 6 });
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    j.add(new THREE.ConeGeometry(0.055, 0.13, 4), i % 2 ? GOLD : TEAL, Math.sin(a) * 0.13, -0.2, Math.cos(a) * 0.13, { r: [Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9] });
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x3a2412, emissiveIntensity: 0.3 });
  return (S = {
    mat,
    wrap: new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0x3a2412, emissiveIntensity: 0.3 }),
    paper: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    cream: new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.45 }),
    walls: (() => {
      const g = new THREE.BoxGeometry(W + 0.02, 0.5, W + 0.02);
      g.setIndex([...g.index.array].filter((_, i) => i < 12 || i >= 24)); // 上下兩面不要（打開看得到裡面）
      return g.translate(0, 0.25, 0);
    })(),
    base: b.geo(),
    lid: l.geo(),
    spring: sp.geo(),
    clown: j.geo(),
    bit: new THREE.PlaneGeometry(0.045, 0.028),
    blob: new THREE.SphereGeometry(0.07, 12, 9),
  });
}
const mesh = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.userData.keepGeo = true;
  return m;
};
const ease = (k) => k * k * (3 - 2 * k);
const step = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

export function buildSurprise(g) {
  const s = shared();
  const walls = mesh(s.walls, s.wrap);
  const base = mesh(s.base, s.mat);
  const lid = mesh(s.lid, s.mat);
  walls.castShadow = lid.castShadow = true;
  lid.position.set(0, 0.51, -W / 2);
  g.add(walls, base, lid);
  // 跳出來的：第一次打開才做
  let fx = null;
  const make = () => {
    const box = new THREE.Group();
    const spring = mesh(s.spring, s.mat);
    const clown = mesh(s.clown, s.mat);
    const bits = new THREE.InstancedMesh(s.bit, s.paper, N);
    bits.frustumCulled = false;
    bits.userData.keepGeo = true;
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) bits.setColorAt(i, c.set([RED, GOLD, TEAL, 0x8a78d8, 0xf49ab8][i % 5]));
    const blobs = Array.from({ length: 4 }, (_, i) => {
      const m = mesh(s.blob, s.cream);
      m.userData.k = [1.5, 0.8, 0.6, 0.45][i];
      box.add(m);
      return m;
    });
    box.add(spring, clown, bits);
    g.add(box);
    return { box, spring, clown, bits, blobs };
  };
  const o = new THREE.Object3D();
  const u = g.userData;
  let at = -99;
  let now = 0;
  let kind = 0;
  /** k：0 小丑、1 彩帶、2 奶油；還在演就不理（回傳 false） */
  u.prank = (k) => {
    if (now - at < DUR) return false;
    kind = k;
    at = now;
    fx ??= make();
    return true;
  };
  u.lion = true; // 很遠的時候不用動（campgroundRoom）
  u.tick = (_dt, time) => {
    now = time;
    const p = time - at;
    if (p > DUR + 0.2 || p < 0) {
      if (fx?.box.visible) fx.box.visible = false;
      // 平常偶爾自己抖一下，好像裡面有東西
      const q = (time * 0.17 + (g.id % 7) * 0.13) % 1;
      lid.rotation.x = q < 0.05 ? -Math.abs(Math.sin((q / 0.05) * Math.PI * 3)) * 0.09 : 0;
      return;
    }
    fx.box.visible = true;
    const open = step(p, 0.05, 0.22) * (1 - step(p, DUR - 0.5, DUR));
    lid.rotation.x = -1.95 * open - Math.sin(p * 26) * 0.12 * Math.exp(-p * 5);
    // 小丑：彈出來晃一晃，最後縮回去
    const on = kind === 0;
    fx.spring.visible = fx.clown.visible = on;
    if (on) {
      const up = step(p, 0.08, 0.26) * (1 - step(p, DUR - 1, DUR - 0.45));
      const boing = 1 + Math.sin(p * 15) * 0.38 * Math.exp(-p * 1.5);
      const h = Math.max(0.05, 0.74 * up * boing);
      const sway = Math.sin(p * 6.5) * 0.3 * Math.exp(-p * 0.55) * up;
      fx.spring.scale.set(1, h, 1);
      fx.spring.position.set(0, 0.04, 0);
      fx.spring.rotation.z = -sway * 0.5;
      fx.clown.position.set(Math.sin(sway * 0.5) * h, 0.06 + h + 0.12 * up, 0);
      fx.clown.rotation.z = -sway;
      fx.clown.scale.setScalar(0.55 + 0.6 * up);
    }
    // 彩帶：往上噴、慢慢飄下來（小丑也撒一點）
    fx.bits.visible = kind < 2;
    if (kind < 2) {
      const n = kind ? N : 14;
      fx.bits.count = n;
      for (let i = 0; i < n; i++) {
        const q = Math.max(0, p - 0.1 - (i % 5) * 0.03);
        const a = i * 2.4;
        const sp = 0.45 + ((i * 37) % 50) / 60;
        const fly = 1 - Math.exp(-q * 2.6);
        const y = 0.4 + (1.1 + ((i * 53) % 40) / 40) * fly - Math.max(0, q - 0.45) * 0.42;
        o.position.set(Math.sin(a) * sp * fly + Math.sin(q * 3 + i) * 0.06, Math.max(0.03, y), Math.cos(a) * sp * fly);
        o.rotation.set(q * (3 + (i % 4)) + i, i, q * 2 + i);
        o.scale.setScalar(q > 0 ? 1.15 * (1 - step(p, DUR - 0.8, DUR - 0.1)) + 0.001 : 0.001);
        o.updateMatrix();
        fx.bits.setMatrixAt(i, o.matrix);
      }
      fx.bits.instanceMatrix.needsUpdate = true;
    }
    // 奶油：一團往前面噴
    for (const [i, m] of fx.blobs.entries()) {
      const q = (p - 0.18 - i * 0.05) / 0.38;
      m.visible = kind === 2 && q > 0 && q < 1;
      if (!m.visible) continue;
      m.position.set(Math.sin(i * 2.1) * 0.12 * q, 0.42 + Math.sin(q * 2.2) * 0.62, q * 0.95);
      m.scale.setScalar(m.userData.k);
      m.scale.z *= 1.4;
    }
  };
}
