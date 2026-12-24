import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { makeRadialTexture } from '../scene/textures.js';
import { GlowLight } from '../scene/GlowLight.js';
import { ONSEN_STEPS, ONSEN_TOTAL } from '../game/onsen.js';
import { t } from '../i18n/i18n.js';

/**
 * ♨️ 溫泉谷裡的工地（作者 12/24 看過模擬圖）：大家捐到哪一段，樣子就跟著變
 *   0 清碎石（一堆石頭、地上冒煙）→ 1 挖池子（坑裡開始有水）→ 2 蓋湯屋（池子好了、木屋骨架）→ 3 開幕（大門）
 *   ⚡ 每一段合成一塊，換段才重蓋；熱氣最多 9 朵；走進來才蓋、離開就全部丟掉（rooms/onsenRoom.js）
 */
/** 工地在溫泉谷裡的位置、大小 */
const SC = 1;
const SX = 0;
const SZ = 0.4;
const WOOD = 0xa9754a;
const WOODD = 0x7a5236;
const WOODL = 0xcf9f6c;
const ROCK = [0x8d9096, 0x7b7f87, 0xa3a5a8, 0x6f737c];

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
/** 一塊有稜有角的石頭 */
export function rockGeo(rnd, r) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  const p = g.attributes.position;
  const m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!m.has(k)) m.set(k, 0.84 + rnd() * 0.3);
    p.setXYZ(i, p.getX(i) * m.get(k), p.getY(i) * m.get(k), p.getZ(i) * m.get(k));
  }
  g.computeVertexNormals();
  return g;
}
const rock = (k, rnd, x, y, z, r, sy = 0.75) => k.add(rockGeo(rnd, r), ROCK[Math.floor(rnd() * 4)], x, y, z, { s: [1 + rnd() * 0.3, sy, 1], r: [0, rnd() * 6, 0] });
/** 池子的外形（有點歪的圓） */
export const poolR = (a, r) => r * (1 + 0.1 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5));
function disc(r, sx = 1.25, n = 36) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * poolR(a, r) * sx, Math.sin(a) * poolR(a, r));
  }
  return new THREE.ShapeGeometry(s);
}

/** 每一段都有的：圍籬、鷹架、推車、招牌柱子、捐贈箱 */
function common(k, rnd) {
  k.add(disc(3.5, 1.25, 26), 0x8a6c4c, 0, 0.012, -1.1, { r: [-Math.PI / 2, 0, 0] });
  for (const [a, b] of [[-5.1, -1.6], [1.7, 5.2]]) {
    const n = Math.round((b - a) / 0.42);
    for (let i = 0; i <= n; i++) k.box(0.2, 0.95 + rnd() * 0.12, 0.06, i % 2 ? WOODL : 0xc08e5c, a + ((b - a) * i) / n, 0.5, 1.35, { r: [0, 0, (rnd() - 0.5) * 0.08] });
    for (const y of [0.32, 0.74]) k.box(b - a + 0.2, 0.09, 0.05, WOODD, (a + b) / 2, y, 1.31);
  }
  const rope = new THREE.CatmullRomCurve3([[-1.5, 0.9, 1.35], [-0.65, 0.7, 1.38], [0.05, 0.66, 1.4], [0.8, 0.7, 1.38], [1.6, 0.9, 1.35]].map((p) => new THREE.Vector3(...p)));
  k.add(new THREE.TubeGeometry(rope, 14, 0.035, 5), 0xffc93c);
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.13, 0.24, 3), i % 2 ? 0xffffff : 0xe8604a, -1.05 + i * 0.55, 0.66 - Math.sin(((i + 0.5) / 5) * Math.PI) * 0.08, 1.42, { r: [Math.PI, 0, 0], s: [1, 1, 0.15] });
  for (const x of [-1.9, 2.1]) {
    k.add(new THREE.ConeGeometry(0.2, 0.62, 12), 0xf47a2a, x, 0.33, 2.0);
    k.cyl(0.125, 0.15, 0.12, 0xffffff, x, 0.34, 2.0, { seg: 12 });
    k.box(0.46, 0.05, 0.46, 0xf47a2a, x, 0.025, 2.0);
  }
  // 招牌（左）、進度板（右）
  for (const s of [-1, 1]) k.cyl(0.06, 0.07, 1.9, WOODD, -3.35 + s * 0.75, 0.95, 1.7, { seg: 8 });
  k.box(2.05, 1.0, 0.08, WOODL, -3.35, 1.45, 1.75);
  for (const s of [-1, 1]) k.cyl(0.06, 0.07, 2.1, WOODD, 3.4 + s * 0.95, 1.05, 1.75, { seg: 8 });
  k.box(2.5, 1.5, 0.09, 0xf6ead2, 3.4, 1.55, 1.8);
  for (const y of [2.32, 0.78]) k.box(2.62, 0.1, 0.13, WOOD, 3.4, y, 1.8);
  // 捐贈箱
  k.box(0.95, 0.62, 0.7, WOOD, 1.35, 0.33, 2.75);
  k.box(1.04, 0.1, 0.78, WOODD, 1.35, 0.68, 2.75);
  k.box(0.5, 0.03, 0.12, 0x2a1a12, 1.35, 0.735, 2.75);
  for (const [a, b, c] of [[-0.62, 0.12, 0.25], [-0.75, 0.1, -0.05], [0.66, 0.1, 0.3]]) k.ball(0.12, 0x8a5a36, 1.35 + a, b, 2.75 + c, { s: [1, 1.15, 1], seg: 9 });
  // 鏟子
  k.cyl(0.03, 0.03, 1.15, WOODL, 0.56, 0.75, 2.5, { r: [0, 0, -0.12], seg: 6 });
  k.box(0.26, 0.32, 0.04, 0x9aa0a8, 0.49, 0.17, 2.5, { r: [0, 0, -0.12] });
}
function scaffold(k, x, z) {
  for (const a of [-1, 1]) for (const b of [-0.45, 0.45]) k.cyl(0.05, 0.05, 3, WOODL, x + a, 1.5, z + b, { seg: 6 });
  for (const y of [1.1, 2.2]) k.box(2.2, 0.07, 1.05, WOOD, x, y, z);
  for (const s of [-1, 1]) k.cyl(0.04, 0.04, 2.4, WOODL, x, 1.6, z + s * 0.47, { r: [0, 0, s * 0.95], seg: 6 });
  k.box(0.9, 0.16, 0.3, WOODL, x - 0.2, 2.32, z);
  k.box(0.9, 0.16, 0.3, WOODD, x - 0.1, 2.48, z + 0.05);
}
function cart(k, rnd, full) {
  const at = { p: [-1.75, 0, 0.3], r: [0, 0.7, 0] };
  k.box(0.95, 0.4, 0.65, 0x5d8fb0, 0, 0.52, 0, { at });
  k.ring(0.18, 0.06, 0x2a2522, 0.62, 0.2, 0, { seg: 14, at });
  for (const s of [-1, 1]) k.box(1.5, 0.05, 0.05, WOODD, -0.35, 0.42, s * 0.3, { at });
  if (full) for (let i = 0; i < 5; i++) k.add(rockGeo(rnd, 0.18), ROCK[i % 4], -0.28 + i * 0.14, 0.75, ((i % 2) - 0.5) * 0.24, { at });
}
/** 一圈石頭圍起來的池子 */
function rim(k, rnd, x, z, r, n, rs) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    rock(k, rnd, x + Math.cos(a) * poolR(a, r) * 1.25, 0.1, z - Math.sin(a) * poolR(a, r), rs * (0.8 + rnd() * 0.45));
  }
}
const STAGE = [
  // 0 清碎石
  (k, rnd) => {
    common(k, rnd);
    cart(k, rnd, true);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.28;
      const d = Math.sqrt(rnd()) * 2;
      const h = Math.max(0, 1 - d / 2.1);
      rock(k, rnd, 0.4 + Math.cos(a) * d * 1.25, h * 0.75 * rnd() + 0.12, -1.7 + Math.sin(a) * d * 0.8, 0.3 + rnd() * 0.34);
    }
    for (let i = 0; i < 6; i++) rock(k, rnd, -3.4 + rnd() * 1.2, 0.15, -2.9 + rnd() * 0.9, 0.24 + rnd() * 0.2);
  },
  // 1 挖池子
  (k, rnd) => {
    common(k, rnd);
    cart(k, rnd, true);
    scaffold(k, 3.3, -3);
    k.add(disc(1.55), 0x5f4636, 0.4, 0.03, -1.7, { r: [-Math.PI / 2, 0, 0] });
    for (let i = 0; i < 15; i++) {
      if (i % 5 === 4) continue;
      const a = (i / 15) * Math.PI * 2;
      rock(k, rnd, 0.4 + Math.cos(a) * 2.05, 0.12, -1.7 - Math.sin(a) * 1.6, 0.3 + rnd() * 0.16);
    }
    for (const [a, b, r] of [[-3.3, -2.6, 0.75], [-2.7, -3.1, 0.55], [-3.7, -3.2, 0.6], [-3.1, -2.1, 0.35], [-2.5, -2.4, 0.3]]) rock(k, rnd, a, r * 0.5, b, r);
  },
  // 2 蓋湯屋
  (k, rnd) => {
    common(k, rnd);
    cart(k, rnd, false);
    rim(k, rnd, 1.35, -1.5, 1.5, 17, 0.3);
    scaffold(k, 3.9, -3.3);
    const x = -2.7;
    const z = -2.6;
    k.box(3.4, 0.24, 2.3, 0x8b8f96, x, 0.12, z);
    for (const a of [-1.55, -0.55, 0.55, 1.55]) for (const b of [-1, 1]) k.box(0.15, 1.8, 0.15, WOODD, x + a, 1.1, z + b);
    for (const b of [-1, 1]) k.box(3.4, 0.14, 0.17, WOODD, x, 2.0, z + b);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.1, 0.1, 1.45, WOODL, x - 1.6 + i * 0.8, 2.42, z + s * 0.6, { r: [s * 0.62, 0, 0] });
    k.box(3.6, 0.13, 0.13, WOODD, x, 2.84, z);
    k.box(1.7, 0.08, 1.4, 0x46536b, x - 0.85, 2.47, z + 0.62, { r: [0.62, 0, 0] }); // 屋頂蓋一半
    k.box(1.0, 1.2, 0.08, 0xf3e6cf, x - 1.05, 0.95, z + 0.98);
    for (let i = 0; i < 4; i++) k.box(1.5, 0.08, 0.2, i % 2 ? WOODL : WOOD, x + 0.9, 0.3 + i * 0.09, z + 1.45, { r: [0, 0.1 * (i % 2), 0] });
  },
  // 3 開幕：大門（第 2 批再接溫泉谷裡面）
  (k, rnd) => {
    for (const s of [-1, 1]) k.cyl(0.13, 0.16, 3, WOOD, s * 1.45, 1.5, 0, { seg: 10 });
    k.box(3.7, 0.18, 0.26, WOODD, 0, 3.02, 0);
    k.box(3.2, 0.14, 0.18, WOODD, 0, 2.55, 0);
    k.box(1.9, 0.62, 0.1, WOODL, 0, 2.78, 0.14);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.cyl(0.07, 0.07, 1.1 + rnd() * 0.12, i % 4 ? 0xc9b36a : 0xb59d52, s * (1.95 + i * 0.25), 0.56, -0.05 - i * 0.05, { seg: 6 });
    for (let i = 0; i < 7; i++) k.cyl(0.36, 0.4, 0.08, ROCK[i % 3], Math.sin(i * 1.7) * 0.25, 0.03, 2.6 - i * 0.8, { seg: 7, s: [1, 1, 0.78] });
    for (let i = 0; i < 8; i++) rock(k, rnd, (i % 2 ? 1 : -1) * (2.3 + rnd() * 1.6), 0.14, 0.7 + rnd() * 0.6, 0.22 + rnd() * 0.2);
  },
];
const WATER = [null, { r: 0.85, x: 0.5, z: -1.6, y: 0.05 }, { r: 1.42, x: 1.35, z: -1.5, y: 0.2 }, null];

const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
function fitText(x, s, cx, cy, size, maxW, color, weight = 700) {
  let q = size;
  do x.font = `${weight} ${q}px ${FONT}`;
  while (x.measureText(s).width > maxW && (q -= 2) > 14);
  x.fillStyle = color;
  x.fillText(s, cx, cy);
}

/** group：放在哪裡；colliders、occluders：房間的（站不過去的地方、會擋鏡頭的東西） */
export function createOnsenSite(group, colliders, occluders, { lowFx = false } = {}) {
  const root = new THREE.Group();
  root.position.set(SX, 0, SZ);
  root.scale.setScalar(SC);
  group.add(root);
  const toWorld = (x, z, r) => ({ x: SX + x * SC, z: SZ + z * SC, r: r * SC });
  let v = { n: 0, stage: 0, today: 0 };
  let shown = -1;
  let capy = null;
  let dead = false;
  const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

  function boards() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 640;
    const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9 });
    // 一張圖放三塊牌子：左上招牌、右上捐贈箱、下面進度板
    const plane = (w, h, px, py, pz, u0, v0, u1, v1) => {
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
      const p = new THREE.Mesh(g, m);
      p.position.set(px, py, pz);
      root.add(p);
      return p;
    };
    const A = plane(1.95, 0.92, -3.35, 1.45, 1.796, 0, 0.64, 0.48, 1);
    const B = plane(0.82, 0.42, 1.35, 0.36, 3.106, 0.52, 0.72, 0.94, 1);
    const C = plane(2.4, 1.42, 3.4, 1.55, 1.85, 0, 0, 0.59, 0.6);
    const G = plane(1.8, 0.56, 0, 2.78, 0.2, 0.62, 0.3, 1, 0.5);
    const draw = () => {
      x.clearRect(0, 0, 1024, 640);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      fitText(x, t('溫泉施工中'), 246, 86, 74, 450, '#5a2f18', 900);
      fitText(x, t('大家一起把它挖出來'), 246, 166, 38, 450, '#7a4a2a');
      fitText(x, t('捐贈箱'), 747, 90, 96, 400, '#fff3dc', 900);
      fitText(x, t('迷霧溫泉谷'), 829, 384, 66, 360, '#5a2f18', 900);
      const X = 30;
      const W = 544;
      const y0 = 256;
      fitText(x, v.stage >= 3 ? t('♨ 開幕了！') : t('♨ 第 {n} 段', { n: v.stage + 1 }), 302, y0 + 54, 56, 540, '#5a2f18', 900);
      const Y = y0 + 122;
      const H = 72;
      const k = Math.min(1, v.n / ONSEN_TOTAL);
      x.fillStyle = '#dcc9a8';
      x.beginPath();
      x.roundRect(X, Y, W, H, 36);
      x.fill();
      x.save();
      x.clip();
      x.fillStyle = '#4fbab3';
      x.fillRect(X, Y, W * k, H);
      x.fillStyle = 'rgba(255,255,255,.3)';
      x.fillRect(X, Y, W * k, H * 0.32);
      x.fillStyle = 'rgba(122,82,54,.55)';
      for (const s of ONSEN_STEPS.slice(0, 2)) x.fillRect(X + (W * s) / ONSEN_TOTAL - 2, Y, 4, H);
      x.restore();
      fitText(x, `${v.n.toLocaleString()}／${ONSEN_TOTAL.toLocaleString()}`, 302, Y + H / 2 + 2, 42, 500, '#3a2416', 900);
      [t('清碎石'), t('挖池子'), t('蓋湯屋')].forEach((s, i) => {
        const done = v.stage > i;
        fitText(x, (done ? '✓ ' : '') + s, X + W * [0.16, 0.48, 0.83][i], y0 + 248, 36, 172, done ? '#2f8a5c' : v.stage === i ? '#c2532a' : '#a08c70', 900);
      });
      fitText(x, v.today ? t('今天 {n} 人幫忙', { n: v.today }) : t('松果、用不到的東西都可以'), 302, y0 + 322, 34, 530, '#7a4a2a');
      tex.needsUpdate = true;
      A.visible = B.visible = C.visible = v.stage < 3;
      G.visible = v.stage >= 3;
    };
    return draw;
  }
  const cols = [[-4.6, 1.35, 0.55], [-3.6, 1.4, 0.6], [-2.6, 1.35, 0.55], [-1.9, 1.5, 0.4], [2.3, 1.4, 0.5], [3.2, 1.5, 0.6], [4.2, 1.5, 0.6], [5, 1.35, 0.5], [1.35, 2.75, 0.62], [0, 1.4, 0.7], [-0.9, 1.4, 0.7], [1.1, 1.4, 0.6], [-0.2, 2.55, 0.42]].map((c) => toWorld(...c));

  const puff = makeRadialTexture([[0, 'rgba(255,255,255,0.5)'], [0.5, 'rgba(255,255,255,0.2)'], [1, 'rgba(255,255,255,0)']], 64);
  const steam = Array.from({ length: lowFx ? 5 : 9 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, fog: true }));
    s.userData.p = i / (lowFx ? 5 : 9);
    root.add(s);
    return s;
  });
  const water = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x86d8d0, roughness: 0.2, transparent: true, opacity: 0.86, emissive: 0x86d8d0, emissiveIntensity: 0.18 }));
  water.rotation.x = -Math.PI / 2;
  root.add(water);
  const glows = [[-4.35, 2.1, 1.85], [-2.35, 2.1, 1.85]].map(([x, y, z]) => {
    const g = new GlowLight(0xffb765, 2.2, 4.5);
    g.position.set(x, y, z);
    root.add(g);
    return g;
  });
  const S = { steam, water, glows, draw: boards(), body: null, puff };
  colliders.push(...cols);
  /** 換到第 s 段的樣子 */
  function setStage(s) {
    if (s === shown) return;
    shown = s;
    if (S.body) {
      const i = occluders.indexOf(S.body);
      if (i >= 0) occluders.splice(i, 1);
      S.body.removeFromParent();
      S.body.geometry.dispose();
      S.body.material.dispose();
    }
    const k = kit();
    const rnd = rng(1224 + s);
    STAGE[s](k, rnd);
    // 燈籠
    for (const [x, y, z] of s < 3 ? [[-4.35, 2.1, 1.85], [-2.35, 2.1, 1.85]] : [[-1.1, 2.2, 0.08], [1.1, 2.2, 0.08]]) {
      k.ball(0.16, 0xffdfa6, x, y, z, { s: [1, 1.2, 1] });
      for (const q of [-1, 1]) k.cyl(0.08, 0.08, 0.04, 0x3a2a22, x, y + q * 0.18, z, { seg: 10 });
    }
    S.glows.forEach((g, i) => g.position.set(...(s < 3 ? [-4.35 + i * 2, 2.1, 1.95] : [-1.1 + i * 2.2, 2.2, 0.2])));
    S.body = k.done(mat());
    S.body.castShadow = S.body.receiveShadow = true;
    root.add(S.body);
    occluders.push(S.body);
    const w = WATER[s];
    S.water.visible = !!w;
    if (w) {
      S.water.geometry.dispose();
      S.water.geometry = disc(w.r);
      S.water.position.set(w.x, w.y, w.z);
    }
    if (s >= 3) for (const c of cols) colliders.includes(c) && colliders.splice(colliders.indexOf(c), 1);
    if (s >= 3 && !S.gate) colliders.push(...(S.gate = [-1.45, 1.45, -2.4, 2.4, -3.3, 3.3].map((x) => toWorld(x, 0, 0.45))));
  }
  /** 🦫 水豚工頭：走進溫泉谷才下載 */
  import('../scene/capybara.js')
    .then(({ buildCapybara }) => {
      if (dead) return;
      capy = buildCapybara({ hat: v.stage >= 3 ? 'bath' : 'helmet' });
      capy.root.scale.setScalar(0.95);
      capy.root.position.set(-0.2, 0, 2.55);
      root.add(capy.root);
    })
    .catch((err) => console.warn('[溫泉谷] 水豚沒有載入', err));
  return {
    /** 伺服器送來的進度 */
    set(nv) {
      const up = nv.stage !== v.stage && shown >= 0;
      v = { ...v, ...nv };
      setStage(v.stage);
      S.draw();
      if (up) capy?.setHat(v.stage >= 3 ? 'bath' : 'helmet'), capy?.cheer(6);
    },
    /** 有人捐：水豚開心一下 */
    cheer: () => capy?.cheer(),
    update(dt, time) {
      if (shown < 0) return;
      capy?.update(dt, time);
      const w = WATER[shown] ?? (shown === 0 ? { x: 0.4, z: -1.6, y: 0.4, r: 0.7 } : { x: 0, z: -1.2, y: 0.1, r: 1.4 });
      for (const s of S.steam) {
        const p = (s.userData.p = (s.userData.p + dt * 0.11) % 1);
        const a = (s.userData.a ??= Math.random() * 6.28);
        if (p < 0.02) s.userData.a = Math.random() * 6.28;
        s.position.set(w.x + Math.cos(a) * w.r * 0.8 + Math.sin(time * 0.5 + a) * 0.12, w.y + p * 2.6, w.z + Math.sin(a) * w.r * 0.6);
        s.scale.setScalar(0.8 + p * 1.7);
        s.material.opacity = Math.sin(p * Math.PI) * 0.34;
      }
      const f = 2 + Math.sin(time * 3.1) * 0.2;
      for (const g of S.glows) g.intensity = f;
      if (S.water.visible) S.water.material.emissiveIntensity = 0.18 + Math.sin(time * 1.3) * 0.04;
    },
    dispose() {
      dead = true;
      capy?.dispose();
      root.removeFromParent();
      root.traverse((o) => {
        if (o.isMesh) o.geometry.dispose(), o.material.map?.dispose(), o.material.dispose();
        else if (o.isSprite) o.material.dispose();
      });
      S.puff.dispose();
    },
  };
}
