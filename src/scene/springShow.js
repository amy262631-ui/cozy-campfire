import * as THREE from 'three';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';
import { Kit } from '../rooms/kit.js';
import { createBits } from './outfitBits.js';
import { shade } from './sweetShow.js';
import { shapes as wafuShapes, LEAF } from './wafuShow.js';

/**
 * 🌸 3 月月票造型的小特效（作者 12/29 20:50「珍珠人魚裝 也要有點特效」）
 *   櫻花齊胸襦裙：坐下＝身邊落一圈櫻花，在地上停一下
 *   青竹書生長衫：坐下（看星星也算）＝右手拿著（作者 12/30 19:18），展開一把摺扇，慢慢搧、飄出竹葉
 *   珍珠人魚裝：釣到魚＝冒一圈泡泡和小珍珠；走路尾巴後面偶爾一顆泡泡
 */
const TAU = Math.PI * 2;
const FAN = 6.5; // 扇子出來幾秒
const RIB = 11;
const SPREAD = 2.5;
const SEAT = new Set(['sofa', 'eat', 'sit', 'roast', 'swing', 'stargaze', 'blanket', 'fish', 'boat']);
const FAN_SEAT = new Set(['sofa', 'sit', 'stargaze']); // 手上沒有別的東西才拿扇子
const HOLD = FAN - 0.9; // 坐著就停在「打開」一直搧（作者 12/30 19:56），站起來才往下走收起來
const ease = (u) => ((u = Math.max(0, Math.min(1, u))), u * u * (3 - 2 * u));

/** 泡泡：透明的圓、邊緣亮、左上一點反光 */
function bubbleTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 14, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,0.14)');
  r.addColorStop(0.68, 'rgba(255,255,255,0.3)');
  r.addColorStop(0.88, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(22, 20, 6.5, 3.8, -0.75, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(43, 45, 2, 0, TAU);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function shapes() {
  const w = wafuShapes();
  const pearl = new Kit().ball(0xfff4ea, 1, [0, 0, 0]).ball(0xffffff, 0.3, [-0.42, 0.55, 0.62]);
  return {
    petal: { ...w.petal, land: true, slow: -0.42, sway: 0.16 },
    leaf: { ...w.leaf, slow: -0.24 },
    bubble: { geo: new THREE.PlaneGeometry(2, 2), face: true, fall: -0.08, slow: -1, drag: 1.6, sway: 0.1, mat: { map: bubbleTex(), transparent: true, depthWrite: false } },
    pearl: { geo: shade(pearl), vc: true, fall: 4, slow: -3, drag: 0.8, sway: 0, bounce: 0.5, spin: 0 },
  };
}
/** 摺扇：一片一片可以打開；扇面畫竹子 */
function makeFan(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const step = SPREAD / (RIB - 1);
  const [a, b] = [new THREE.Color(0xfbf6e8), new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35)];
  const ribs = [];
  for (let i = 0; i < RIB; i++) {
    const k = new Kit().box(i === 0 || i === RIB - 1 ? 0x6b4a30 : 0xb98a58, [0.011, 0.3, 0.005], [0, 0.15, 0], undefined, 0.001);
    if (i < RIB - 1) {
      const s = new THREE.Shape();
      const [r0, r1] = [0.11, 0.305];
      s.moveTo(0, r0);
      s.lineTo(0, r1);
      s.lineTo(Math.sin(step * 0.5) * r1, Math.cos(step * 0.5) * r1);
      s.lineTo(Math.sin(step) * r1, Math.cos(step) * r1);
      s.lineTo(Math.sin(step) * r0, Math.cos(step) * r0);
      k.add(new THREE.ShapeGeometry(s), i % 2 ? a : a.clone().multiplyScalar(0.94), [0, 0, 0.003]);
      const e = new THREE.Shape(); // 外緣一圈顏色
      const r2 = 0.283;
      e.moveTo(0, r2);
      e.lineTo(0, r1);
      e.lineTo(Math.sin(step) * r1, Math.cos(step) * r1);
      e.lineTo(Math.sin(step) * r2, Math.cos(step) * r2);
      for (const z of [0.0055, 0.0005]) k.add(new THREE.ShapeGeometry(e), b, [0, 0, z]);
      if (i > 2 && i < 8) { // 竹葉：兩面都看得到
        const l = new THREE.Shape();
        l.moveTo(0, -0.035);
        l.quadraticCurveTo(-0.013, 0, 0, 0.04);
        l.quadraticCurveTo(0.013, 0, 0, -0.035);
        for (const z of [0.007, -0.001]) k.add(new THREE.ShapeGeometry(l), i % 2 ? 0x4f9b62 : 0x79b46a, [0.028, 0.19 + (i % 3) * 0.022, z], [0, 0, i % 2 ? 0.7 : -0.9]);
      }
    }
    const m = new THREE.Mesh(shade(k), mat);
    ribs.push(m);
    g.add(m);
  }
  const pin = new THREE.Mesh(shade(new Kit().ball(0xe2b457, 0.013, [0, 0.012, 0.006]).cyl(0xc9433c, [0.004, 0.004, 0.1, 5], [0, -0.05, 0]).ball(0xc9433c, 0.013, [0, -0.1, 0], [0.8, 1.9, 0.8])), mat);
  g.add(pin);
  return { g, ribs, mat };
}

export function initSpringShow({ scene, camera, people, low = false }) {
  const bits = createBits({ scene, camera, shapes, max: low ? 26 : 46 });
  const seen = new Map();
  const fans = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const WHITE = new THREE.Color(1, 1, 1);
  const tint = (c, k) => new THREE.Color(c).lerp(WHITE, k);
  function sakura(at) {
    const n = low ? 14 : 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * 2 + Math.random() * 0.5;
      const r = 0.55 + Math.random() * 0.35;
      bits.add('petal', V(at.x + Math.cos(a) * r, at.y + 1.15 + Math.random() * 0.4, at.z + Math.sin(a) * r), V(-Math.sin(a) * 0.35, 0.05, Math.cos(a) * 0.35), 0.045 + Math.random() * 0.02, tint([0xff9fc0, 0xffc4d8, 0xffffff][i % 3], 0.1), 7, (i / n) * 1.5, at.y);
    }
  }
  function pearls(at, ry, o) {
    const n = low ? 14 : 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * 2 + Math.random() * 0.4;
      const r = 0.45 + Math.random() * 0.25;
      bits.add('bubble', V(at.x + Math.cos(a) * r, at.y + 0.1 + Math.random() * 0.35, at.z + Math.sin(a) * r), V(-Math.sin(a) * 0.6, 0.3 + Math.random() * 0.3, Math.cos(a) * 0.6), i % 5 === 0 ? 0.15 : 0.06 + Math.random() * 0.05, tint([o.c1, o.c2, 0xbfeaff][i % 3], 0.35), 2.2 + Math.random() * 0.8, (i / n) * 1.1);
    }
    for (let i = 0; i < 6; i++) {
      const a = ry + (i - 2.5) * 0.5;
      bits.add('pearl', V(at.x + Math.sin(a) * 0.4, at.y + 0.4, at.z + Math.cos(a) * 0.4), V(Math.sin(a) * 0.6, 1.5 + Math.random() * 0.5, Math.cos(a) * 0.6), 0.032 + Math.random() * 0.012, tint(i % 2 ? 0xffffff : o.c2, 0.6), 2.2, 0.15 + i * 0.09, at.y);
    }
  }
  function fan(key, fox, color) {
    const f = makeFan(color);
    fox.torso.add(f.g); // 跟著身體，扇柄貼在右手上
    fans.push({ key, fox, ...f, t: 0, w: 0, n: 0, next: 1.1 });
  }
  const drop = (f) => {
    f.g.removeFromParent();
    f.fox.fanW = null;
    f.g.traverse((o) => o.isMesh && o.geometry.dispose());
    f.mat.dispose();
  };
  function tick(f, dt, still) {
    if (!still) f.t = Math.max(f.t, HOLD); // 站起來就收
    f.t = still && f.t <= HOLD ? Math.min(f.t + dt, HOLD) : f.t + dt;
    f.w += dt;
    const { t } = f;
    const open = ease((t - 0.25) / 0.6) * (1 - ease((t - FAN + 0.8) / 0.5));
    f.ribs.forEach((m, i) => {
      m.rotation.z = (0.5 - i / (RIB - 1)) * SPREAD * open;
      m.position.z = i * 0.0012;
    });
    const wave = open * Math.sin(f.w * 2.9);
    f.fox.fanW = t < FAN - 0.25 ? wave : null; // 右手舉在胸前、跟著搧（ProceduralFox）
    f.g.position.copy(f.fox.arms[1].position);
    f.g.position.y += 0.015;
    f.g.position.z += 0.075;
    f.g.rotation.set(-0.1 + wave * 0.24, -0.12, -0.5 + wave * 0.06);
    f.g.scale.setScalar(Math.max(0.001, ease(t / 0.25) * (1 - ease((t - FAN + 0.25) / 0.25))) * 1.15);
    if (still && f.w > f.next) {
      f.next = f.w + (++f.n < 6 ? 0.42 : 5 + Math.random() * 3); // 剛展開飄幾片，之後偶爾一片
      const p = f.g.localToWorld(V((Math.random() - 0.5) * 0.3, 0.24, 0.05));
      const d = V((Math.random() - 0.3) * 0.7, 0.35, 0.8).transformDirection(f.fox.torso.matrixWorld).multiplyScalar(0.95);
      bits.add('leaf', p, d, 0.045 + Math.random() * 0.016, new THREE.Color(LEAF[f.n % 3]), 2.6);
    }
    return t > FAN;
  }
  return {
    clear() {
      bits.clear();
      fans.splice(0).forEach(drop);
      seen.clear();
    },
    update(dt) {
      const now = performance.now();
      const here = new Map();
      for (const { key, fox, at, state, ry = 0 } of people()) {
        const [id, c] = splitColor(fox?.wearNow?.coat ?? '');
        if (id !== 'hf_dress' && id !== 'hf_robe' && id !== 'mm_dress') continue;
        const s = seen.get(key) ?? { st: state, x: at.x, z: at.z, go: 0, fish: true };
        seen.set(key, s);
        const o = colorOf(OUTFIT_BY_ID[id], c);
        const start = state !== s.st;
        const sit = SEAT.has(state);
        const was = SEAT.has(s.st);
        s.st = state;
        here.set(key, state);
        const ok = now - (s.last ?? -1e9) > 8000; // 站起來又坐下：8 秒內不重複
        if (id === 'hf_dress' && start && sit && !was && ok) (s.last = now), sakura(at);
        if (id === 'hf_robe' && fox.torso && FAN_SEAT.has(state) && !fans.some((f) => f.key === key)) fan(key, fox, o.c2);
        if (id !== 'mm_dress') continue;
        const fish = !!fox.heldFish?.visible;
        if (fish && !s.fish && ok) (s.last = now), pearls(at, ry, o);
        s.fish = fish;
        const d = Math.hypot(at.x - s.x, at.z - s.z);
        (s.x = at.x), (s.z = at.z);
        if (state !== 'free' || d > 1) continue;
        const g0 = s.go;
        s.go += d;
        if (Math.floor(g0 / 1.6) !== Math.floor(s.go / 1.6)) bits.add('bubble', V(at.x - Math.sin(ry) * 0.4, at.y + 0.16, at.z - Math.cos(ry) * 0.4), V((Math.random() - 0.5) * 0.3, 0.42, (Math.random() - 0.5) * 0.3), 0.055 + Math.random() * 0.035, tint(o.c1, 0.35), 2.2);
      }
      for (const k of seen.keys()) if (!here.has(k)) seen.delete(k);
      for (let i = fans.length - 1; i >= 0; i--) if (tick(fans[i], dt, FAN_SEAT.has(here.get(fans[i].key)))) drop(fans[i]), fans.splice(i, 1);
      bits.step(dt);
    },
  };
}
