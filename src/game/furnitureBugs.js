import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildLampBug } from '../rooms/lampBugModels.js';
import { makeRadialTexture } from '../scene/textures.js';
import { buildWeb } from '../rooms/spiderModels.js';
import { isSpider } from './spiders.js';

/**
 * 🦋 蟲屋（作者 12/24 看過模擬圖「可以」；2/22 開）：木頭小屋＋玻璃，裡面青苔、樹枝、蘑菇；放 5 隻抓到的蟲
 *   不會動的合成幾塊；蟲跟森林裡用同一份形狀（不會越放越多）；螢火蟲、幼蟲會發光
 *   buildBugHouse(g, bugs, markShared)：bugs = [{ id, sh } | null] × 5
 */
const W = 0.74;
const D = 0.46;
const H = 0.5;
const Y = 0.1;
/** 飛的、停在樹枝上的、在地上爬的：各自的位置 [x, y, z, 轉] */
const AIR = [[0.05, 0.33, 0.07, 0], [-0.2, 0.36, 0.08, 0.25], [0.22, 0.24, 0.11, -0.25], [-0.03, 0.18, 0.13, 0.15], [0.2, 0.4, 0.02, -0.2]];
const BRANCH = [[-0.17, 0.175, 0.0, -0.95], [0.21, 0.375, 0.0, -0.95], [-0.2, 0.36, 0.015, 0.75], [0.03, 0.255, -0.02, -1.2], [-0.29, 0.1, 0.0, -0.9]];
const FLOOR = [[-0.2, 0.05, 0.12, 2.1], [0.12, 0.05, 0.14, 2.6], [-0.02, 0.05, 0.05, 1.2], [0.25, 0.05, -0.02, 4], [-0.27, 0.05, -0.05, 0.6]];
/** 🕷️ 蜘蛛：正面看著你；角落的（第 5 個是 1）有一張小網 */
const SPI = [[-0.22, 0.34, 0.04, 0.15, 1], [0.16, 0.07, 0.09, -0.3, 0], [0.24, 0.27, 0.06, -0.15, 1], [-0.03, 0.07, 0.12, 0.1, 0], [-0.25, 0.07, 0.1, 0.35, 0]];
const FLY = new Set(['luna_moth', 'atlas_moth', 'blue_morpho', 'honeybee', 'firefly', 'winter_firefly']);
const WALK = new Set(['snail', 'cricket', 'grasshopper', 'katydid', 'firefly_larva']);
const GLOW = { firefly: 0xd8ff7a, winter_firefly: 0x9fd8ff, firefly_larva: 0xb8ff60 };
let glowTex = null;

export function buildBugHouse(g, bugs = [], markShared = () => {}) {
  const fix = new THREE.Group();
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null) => {
    const e = new THREE.Mesh(geo, m);
    e.position.set(x, y, z);
    e.rotation.set(rx, ry, rz);
    if (s) e.scale.set(...s);
    fix.add(e);
    return e;
  };
  const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 10, r, 6), m);
  const wood = M(0xb07a4c);
  const dark = M(0x8a5a36);
  const moss = M(0x6f9a4a);
  const leafM = M(0x8cc860, { side: THREE.DoubleSide });
  const branch = M(0x8a6440);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const ball = new THREE.SphereGeometry(1, 10, 7);
  add(box(W + 0.08, 0.07, D + 0.08), dark, 0, 0.055, 0);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      add(ball, dark, (x * W) / 2, 0.02, (z * D) / 2, 0, 0, 0, [0.03, 0.03, 0.03]);
      add(new THREE.CylinderGeometry(0.018, 0.018, H, 8), wood, (x * W) / 2, Y + H / 2, (z * D) / 2);
    }
  for (const z of [-1, 1]) add(box(W, 0.032, 0.036), wood, 0, Y + H, (z * D) / 2);
  for (const x of [-1, 1]) add(box(0.036, 0.032, D), wood, (x * W) / 2, Y + H, 0);
  // 屋頂：兩片斜木板、三角牆、葉子把手
  for (const s of [-1, 1]) {
    add(box(W + 0.12, 0.024, D * 0.66), wood, 0, Y + H + 0.09, s * D * 0.265, s * 0.56);
    for (let i = 0; i < 5; i++) add(box(0.012, 0.03, D * 0.66), dark, -W / 2 + 0.03 + (i * (W - 0.06)) / 4, Y + H + 0.092, s * D * 0.265, s * 0.56);
    add(ball, leafM, s * 0.05, Y + H + 0.205, 0, 0, 0, s * 0.5, [0.06, 0.012, 0.03]);
  }
  const tri = new THREE.Shape();
  tri.moveTo(-D / 2, 0);
  tri.lineTo(D / 2, 0);
  tri.lineTo(0, 0.155);
  const cream = M(0xf0ddba, { side: THREE.DoubleSide });
  for (const x of [-1, 1]) {
    add(new THREE.ShapeGeometry(tri), cream, x * (W / 2 + 0.005), Y + H + 0.01, 0, 0, Math.PI / 2);
    add(ball, M(0xffe9a0, { emissive: 0xffd070, emissiveIntensity: 0.7 }), x * (W / 2 + 0.01), Y + H + 0.06, 0, 0, 0, 0, [0.02, 0.03, 0.03]);
  }
  // 裡面：泥土、青苔、樹枝、葉子、小蘑菇、石頭
  add(box(W - 0.03, 0.03, D - 0.03), M(0x7a5a3a), 0, Y + 0.005, 0);
  for (const [x, z, r] of [[-0.24, 0.05, 0.12], [-0.05, -0.1, 0.13], [0.17, 0.06, 0.13], [0.28, -0.12, 0.09], [-0.28, -0.13, 0.08], [0.02, 0.13, 0.09]]) add(ball, moss, x, Y + 0.015, z, 0, 0, 0, [r, 0.035, r * 0.8]);
  tube([[-0.32, Y + 0.02, -0.08], [-0.14, Y + 0.16, -0.04], [0.06, Y + 0.24, -0.06], [0.31, Y + 0.41, -0.05]], 0.022, branch);
  tube([[-0.08, Y + 0.18, -0.05], [-0.16, Y + 0.32, -0.02], [-0.25, Y + 0.41, -0.06]], 0.015, branch);
  tube([[0.1, Y + 0.26, -0.06], [0.2, Y + 0.24, 0.06]], 0.012, branch);
  for (const [x, y, z, rz] of [[0.31, 0.43, -0.05, 0.4], [0.2, 0.36, -0.03, -0.6], [-0.25, 0.43, -0.06, 0.7], [-0.17, 0.35, 0, -0.4], [0.21, 0.25, 0.08, 0.2]]) add(ball, leafM, x, Y + y, z, 0.3, 0, rz, [0.05, 0.007, 0.026]);
  for (const [x, z, s] of [[0.27, 0.13, 1], [0.32, 0.07, 0.7]]) {
    add(new THREE.CylinderGeometry(0.012 * s, 0.016 * s, 0.05 * s, 7), M(0xfff4e0), x, Y + 0.05 * s, z);
    add(new THREE.SphereGeometry(0.036 * s, 12, 6, 0, 7, 0, 1.6), M(0xe8605a), x, Y + 0.068 * s, z);
  }
  add(ball, M(0xa8a8a0), -0.1, Y + 0.03, 0.15, 0, 0, 0, [0.04, 0.025, 0.03]);
  // 小名牌：畫一隻蝴蝶（不寫字，四種語言都看得懂）
  add(box(0.13, 0.055, 0.012), wood, 0, 0.062, D / 2 + 0.045);
  const plate = M(0xf6e6c4);
  add(box(0.115, 0.042, 0.004), plate, 0, 0.062, D / 2 + 0.052);
  for (const s of [-1, 1]) add(ball, M(0x5aa8e8), s * 0.013, 0.066, D / 2 + 0.055, 0, 0, s * -0.5, [0.013, 0.01, 0.002]), add(ball, M(0x5aa8e8), s * 0.01, 0.054, D / 2 + 0.055, 0, 0, s * 0.5, [0.009, 0.007, 0.002]);
  g.add(mergeStatic(fix));
  // 玻璃（一塊透明材質）
  const glassG = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const pane = (w, x, z, ry) => {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(w, H), glass);
    e.position.set(x, Y + H / 2, z);
    e.rotation.y = ry;
    glassG.add(e);
  };
  for (const z of [-1, 1]) pane(W, 0, (z * D) / 2, 0);
  for (const x of [-1, 1]) pane(D, (x * W) / 2, 0, Math.PI / 2);
  mergeStatic(glassG);
  for (const c of glassG.children) (c.castShadow = false), (c.renderOrder = 2);
  g.add(glassG);

  // ---- 裡面的蟲 ----
  const n = { a: 0, b: 0, f: 0, s: 0 };
  const live = [];
  for (const b of bugs.slice(0, 5)) {
    if (!b?.id) continue;
    const m = buildLampBug(b.id, b.sh);
    if (!m) continue;
    m.obj.traverse((o) => o.isMesh && (markShared(o.geometry), o.material.map && markShared(o.material))); // 形狀、翅膀貼圖跟森林共用，清家具時留著
    const p = new THREE.Group();
    const how = isSpider(b.id) ? 's' : FLY.has(b.id) ? 'a' : WALK.has(b.id) ? 'f' : 'b';
    const [x, y, z, r, net] = { a: AIR, b: BRANCH, f: FLOOR, s: SPI }[how][n[how]++];
    if (net) {
      const w = buildWeb({ r: 0.13, rings: 5, spokes: 12 });
      markShared(w.mesh.geometry);
      w.mesh.position.set(x, Y + y + 0.015, z - 0.005);
      g.add(w.mesh);
    }
    p.position.set(x, Y + y, z);
    if (how === 'f') (m.obj.rotation.x = -Math.PI / 2), (p.rotation.y = r);
    else if (how === 's') p.rotation.y = r;
    else p.rotation.set(how === 'a' ? -0.22 : -0.45, 0, r);
    m.obj.scale.setScalar(m.wings.length && b.id !== 'honeybee' ? 0.36 : b.id === 'snail' ? 0.38 : 0.34);
    p.add(m.obj);
    if (GLOW[b.id] || b.sh) {
      glowTex ??= makeRadialTexture([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: GLOW[b.id] ?? 0xffe9a0, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      markShared(s.material); // 光暈很小，貼圖共用不要被清掉
      s.scale.setScalar(GLOW[b.id] ? 0.24 : 0.2);
      s.position.set(0, GLOW[b.id] ? (how === 'f' ? 0.03 : -0.06) : 0, how === 'f' ? -0.05 : 0.05);
      p.add(s);
      m.glow = s;
    }
    g.add(p);
    live.push({ p, m, how, x, y: Y + y, z, r, ph: live.length * 1.9 });
  }
  if (live.length)
    g.userData.tick = (_dt, t) => {
      for (const o of live) {
        const u = t + o.ph;
        if (o.how === 'a') {
          o.p.position.set(o.x + Math.sin(u * 0.7) * 0.025, o.y + Math.sin(u * 1.3) * 0.018, o.z + Math.cos(u * 0.5) * 0.012);
          o.p.rotation.z = o.r + Math.sin(u * 0.6) * 0.15;
        } else if (o.how === 'f') {
          o.p.rotation.y = o.r + Math.sin(u * 0.25) * 0.5;
          o.p.position.x = o.x + Math.sin(u * 0.25) * 0.02;
        } else if (o.how === 's') o.p.rotation.set(0, o.r + Math.sin(u * 0.5) * 0.15, Math.sin(u * 0.8) * 0.09); // 歪頭看你
        else o.p.rotation.z = o.r + Math.sin(u * 0.8) * 0.05;
        for (const w of o.m.wings) w.w.rotation.y = -w.x * (0.3 + Math.sin(u * (o.m.wings.length && o.how === 'a' ? 3 : 1.2)) * 0.32);
        if (o.m.glow) o.m.glow.material.opacity = 0.45 + Math.sin(u * 2.2) * 0.25;
      }
    };
  return g;
}
