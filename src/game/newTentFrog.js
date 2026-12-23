import * as THREE from 'three';
import { kit as paint } from '../scene/bakeColors.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { HY, hydBush } from '../scene/hydrangea.js';
import { teruDoll } from './furnitureRain.js';

/**
 * 🐸 荷葉青蛙屋（作者 12/23 看過模擬圖說可，大家都能買 450 🌰，4/1 開賣）
 *   外面：大青蛙撐著荷葉傘坐在小池塘上，門開在肚子上
 *   屋裡：圓圓的雨窗，窗外一直下雨
 *   互動：🐸 青蛙合唱團（三隻輪流唱、一起唱）、☀️ 晴天娃娃（拉一下，雨停、出彩虹）；只好看，沒有加成
 *   ⚡ 不會動的全部合成一塊，顏色寫在頂點
 */
const { PI } = Math;
const TAU = PI * 2;
const GREEN = 0x6fb36a;
const LEAF = 0x7cc47a;
const LEAFD = 0x5a9c62;
const PALE = 0x8fd08a;
const BELLY = 0xf4f6d8;
const INK = 0x4a3426;
const BLUSH = 0xffa6a0;
const CREAM = 0xfff6e4;
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);
const V3 = (p) => new THREE.Vector3(...p);
const tube = (k, pts, r, c, n = 14, opt) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3)), n, r, 7), c, 0, 0, 0, opt);
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, PI, false);
  s.closePath();
  return s;
};
const slab = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 });
/** 荷葉：圓圓的、缺一角 */
function pad(k, x, y, z, r, ry = 0, c = LEAF) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, r, 0.22, TAU - 0.22, false);
  s.closePath();
  k.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 22 }), c, x, y, z, { r: [-PI / 2, 0, ry] });
  for (let i = 1; i < 9; i++) {
    const a = 0.22 + ((TAU - 0.44) * i) / 9 + ry;
    k.box(r * 0.8, 0.012, 0.02, LEAFD, x + Math.cos(a) * r * 0.45, y + 0.055, z - Math.sin(a) * r * 0.45, { r: [0, a, 0] });
  }
}

export function buildFrog(sh, add, outside, g, kit) {
  if (outside) frogOutside(g, kit);
  else frogInside(sh, g, kit);
}

const skinMat = (kit) => kit.mat('frSkin', 0xffffff, { vertexColors: true, roughness: 0.78 });
const roomMat = (kit) => {
  const m = kit.mat('frRoom', 0xffffff, { vertexColors: true, roughness: 0.78 });
  m.color.setScalar(1.35); // 屋裡的燈黃黃的，花和青蛙亮一點顏色才漂亮
  return m;
};
const litMat = (kit) => {
  const m = kit.glow('frLit', 0xffffff);
  m.vertexColors = true;
  return m;
};

function frogOutside(g, kit) {
  const k = paint();
  const lit = paint();
  // 池塘、石頭、荷葉
  k.cyl(3.2, 3.35, 0.22, 0x7fc3e0, 0, 0.11, 0, { seg: 40 });
  k.ring(3.25, 0.12, 0xcdbb9a, 0, 0.16, 0, { r: [PI / 2, 0, 0], seg: 40 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    if (Math.abs(a - PI / 2) < 0.34) continue;
    k.ball(0.24 + (i % 3) * 0.05, i % 2 ? 0xd8cbb0 : 0xbfb39a, Math.cos(a) * 3.27, 0.18, Math.sin(a) * 3.27, { s: [1.1, 0.7, 1], seg: 9, seg2: 6 });
  }
  pad(k, 0, 0.2, -0.1, 2.75, -PI / 2);
  pad(k, -2.4, 0.21, 1.8, 0.6, 1, PALE);
  pad(k, 2.45, 0.21, 1.55, 0.5, 2.2, PALE);
  // 青蛙身體（基準點 0, 0.25, -0.2）
  const B = (r, c, x, y, z, s, seg = 16) => k.ball(r, c, x, y + 0.25, z - 0.2, { s, seg, seg2: Math.round(seg * 0.68) });
  B(2.05, LEAF, 0, 1.45, 0, [1.12, 0.9, 1.02], 34);
  B(1.62, BELLY, 0, 1.12, 0.62, [1.05, 0.78, 0.92], 28);
  for (const s of [-1, 1]) {
    B(0.8, LEAF, s * 1.72, 0.5, 0.5, [1, 0.7, 1.15], 18);
    for (const q of [-1, 0, 1]) B(0.2, PALE, s * 1.72 + q * 0.3, 0.16, 1.4, [0.9, 0.5, 1.2], 10);
    const x = s * 0.95;
    B(0.52, LEAF, x, 3.12, 0.55, [1, 1, 1], 20);
    B(0.374, 0xffffff, x, 3.146, 0.768, [1, 1, 1], 18);
    B(0.218, INK, x * 0.97, 3.146, 1.07, [1, 1.12, 0.5], 14);
    B(0.068, 0xffffff, x * 0.97 - 0.062, 3.235, 1.174, [1, 1, 1], 8);
    B(0.175, BLUSH, s * 1.107, 2.185, 1.72, [1.25, 0.7, 0.35], 10);
    B(0.045, INK, s * 0.13, 2.62, 1.72, [1, 0.8, 0.5], 7);
  }
  tube(k, [[-0.62, 2.67, 1.52], [-0.3, 2.45, 1.73], [0, 2.38, 1.78], [0.3, 2.45, 1.73], [0.62, 2.67, 1.52]], 0.045, INK, 18);
  for (const [x, y, z, r] of [[-1.5, 2.2, 0.95, 0.14], [1.55, 2.1, 0.9, 0.12], [1.25, 2.65, 0.72, 0.1]]) B(r, GREEN, x, y, z, [1, 1, 0.5], 9);
  // 門（肚子上）
  k.add(slab(arch(0.73, 1.0), 0.12), 0xe2b457, 0, 0.3, 1.92);
  k.add(slab(arch(0.6, 0.98), 0.1), 0xf0889a, 0, 0.32, 2.03);
  for (const x of [-0.3, 0, 0.3]) k.box(0.022, 1.35 - Math.abs(x) * 0.5, 0.02, 0xc96478, x, 1.02, 2.14);
  lit.add(new THREE.CircleGeometry(0.2, 20), 0xffe2a0, 0, 1.38, 2.155);
  k.ball(0.055, 0xf2c14e, 0.4, 0.92, 2.17, { seg: 8, seg2: 6 });
  // 荷葉傘：斜斜撐在頭上
  const u = { p: [1.35, 0.3, -0.55], r: [0, 0, 0.1] };
  tube(k, Array.from({ length: 9 }, (_, i) => [Math.sin((i / 8) * 2) * 0.16, (i / 8) * 5.1, 0]), 0.09, LEAFD, 18, { at: u });
  const N = 48;
  const pos = [];
  const ix = [];
  for (const under of [0, 1])
    for (let r = 0; r <= 6; r++)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU;
        const q = r / 6;
        pos.push(Math.cos(a) * 2.65 * q, 0.42 * (1 - q * q) + Math.sin(a * 8) * 0.13 * q * q - 0.28 * q * q - under * 0.05, Math.sin(a) * 2.65 * q);
      }
  for (let r = 0; r < 6; r++)
    for (let i = 0; i < N; i++) {
      const a = r * (N + 1) + i;
      const b = a + N + 1;
      const m = 7 * (N + 1);
      ix.push(a, a + 1, b, b, a + 1, b + 1, a + m, b + m, a + 1 + m, b + m, b + 1 + m, a + 1 + m);
    }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lg.setIndex(ix);
  lg.computeVertexNormals();
  const top = { p: [0.29, 5.36, -0.45], r: [0, 0, 0.26] };
  k.add(lg, 0x66b06a, 0, 0, 0, { at: top });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    tube(k, [[0, 0.44, 0], [Math.cos(a) * 1.2, 0.35, Math.sin(a) * 1.2], [Math.cos(a) * 2.35, -0.05, Math.sin(a) * 2.35]], 0.022, 0x9ad59a, 7, { at: top });
  }
  for (const [x, z] of [[-1.2, 1.2], [0.6, 1.7], [1.4, -0.2], [-0.5, -0.6]]) k.ball(0.11, 0xdff4ff, x, 0.4 - (x * x + z * z) * 0.07, z, { s: [1, 0.7, 1], seg: 10, seg2: 6, at: top });
  // 繡球花、荷花、門前小台階
  hydBush(k, -2.5, 0.75, 0.95, [HY[0], HY[1], HY[3]], 1, { y: 0.15, many: 5 });
  hydBush(k, 2.6, 0.55, 0.9, [HY[2], HY[5], HY[4]], 2, { y: 0.15, many: 5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const e = new THREE.Euler(0.55, -a + PI / 2, 0, 'YXZ').reorder('XYZ');
    k.ball(0.17, 0xf9b8cc, -2.4 + Math.cos(a) * 0.14, 0.42, 1.8 + Math.sin(a) * 0.14, { s: [0.55, 1.1, 0.3], r: [e.x, e.y, e.z], seg: 9, seg2: 6 });
  }
  k.ball(0.09, 0xffd977, -2.4, 0.4, 1.8, { seg: 8, seg2: 6 });
  for (const i of [0, 1]) k.cyl(0.8 - 0.16 * i, 0.85 - 0.16 * i, 0.16 + 0.1 * i, 0xd8cbb0, 0, 0.08 + 0.05 * i, 3.25 - 0.28 * i, { seg: 24 });
  const root = new THREE.Group();
  root.scale.setScalar(0.94);
  g.add(root);
  root.add(k.done(skinMat(kit)), lit.done(litMat(kit)));
  mergeStatic(root);
}

/** 🐸 一隻合唱團的青蛙 */
function singer(c) {
  const k = paint();
  k.ball(0.24, c, 0, 0.2, 0, { s: [1.1, 0.9, 1], seg: 18, seg2: 12 });
  k.ball(0.18, BELLY, 0, 0.16, 0.09, { s: [1, 0.85, 0.9], seg: 14, seg2: 10 });
  for (const s of [-1, 1]) {
    k.ball(0.085, c, s * 0.12, 0.41, 0.06, { seg: 12, seg2: 8 });
    k.ball(0.055, 0xffffff, s * 0.12, 0.415, 0.1, { seg: 10, seg2: 7 });
    k.ball(0.032, INK, s * 0.12, 0.415, 0.145, { seg: 8, seg2: 6 });
    k.ball(0.03, BLUSH, s * 0.17, 0.26, 0.19, { s: [1.2, 0.7, 0.5], seg: 8, seg2: 6 });
    k.ball(0.07, c, s * 0.2, 0.05, 0.12, { s: [1, 0.6, 1.4], seg: 9, seg2: 6 });
  }
  k.add(new THREE.TorusGeometry(0.05, 0.009, 5, 12, PI), INK, 0, 0.28, 0.222, { r: [0, 0, PI] });
  return k;
}

function frogInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const WALL = 2.4;
  // 牆、天花板：只畫內側（鏡頭在外面看得進來）
  g.add(mesh(new THREE.CylinderGeometry(R, R, WALL, 44, 1, true), mat('frWall', 0xeaf6d8, { side: THREE.BackSide, emissive: 0xcfe6b0, emissiveIntensity: 0.25 }), 0, WALL / 2, 0));
  const dome = mesh(new THREE.SphereGeometry(R, 40, 12, 0, TAU, 0, PI / 2), mat('frDome', 0xa9dba0, { side: THREE.BackSide, emissive: 0x8fcf8a, emissiveIntensity: 0.25 }), 0, WALL, 0);
  dome.scale.y = 0.5;
  g.add(dome);
  // 天花板的荷葉葉脈（後半圈）、牆上緣、牆腳
  const k = paint();
  for (let i = 0; i < 15; i++) {
    const a = PI + (i / 14) * PI * 1.0;
    tube(k, Array.from({ length: 6 }, (_, n) => {
      const e = ((n / 5) * PI) / 2;
      return [Math.cos(a) * Math.cos(e) * (R - 0.04), WALL + Math.sin(e) * R * 0.49, Math.sin(a) * Math.cos(e) * (R - 0.04)];
    }), 0.028, 0x7fbf7f, 9);
  }
  for (const [y, r, c] of [[WALL, 0.06, 0x7fbf7f], [0.08, 0.07, 0xb98a58]]) k.add(new THREE.TorusGeometry(R - 0.03, r, 7, 40, PI * 1.1), c, 0, y, 0, { r: [-PI / 2, 0, -PI * 0.05] });
  g.add(k.done(roomMat(kit)));
  // 門：只畫朝屋裡的那一面
  const door = new THREE.Group();
  door.position.set(0, 0, R - 0.02);
  door.rotation.y = PI;
  door.add(
    mesh(new THREE.ShapeGeometry(arch(0.73, 1.0), 14), mat('frGold', 0xe2b457)),
    mesh(new THREE.ShapeGeometry(arch(0.6, 0.98), 14), mat('frDoor', 0xf0889a), 0, 0, 0.01),
    mesh(new THREE.CircleGeometry(0.2, 18), glow('tfWin', 0xffe2a0), 0, 1.05, 0.02),
  );
  g.add(door);

  // 🌧️ 雨窗（後牆正中間）
  const win = new THREE.Group();
  win.position.set(0, 1.55, -R + 0.22);
  win.userData.fix = true;
  g.add(win);
  const RAINY = new THREE.Color(0x7fa9c9);
  const SUNNY = new THREE.Color(0xa9defa);
  const skyM = new THREE.MeshBasicMaterial({ color: RAINY.clone(), fog: false }); // 會變色，自己一份
  win.add(mesh(new THREE.CircleGeometry(0.95, 36), skyM));
  const hill = paint();
  for (const [x, y, r] of [[-0.4, -0.45, 0.42], [0.25, -0.55, 0.38], [0.52, -0.42, 0.27]]) hill.add(new THREE.CircleGeometry(r, 22), 0x5f9a7f, x, y, 0.03);
  const hm = hill.done(litMat(kit));
  win.add(hm);
  // 彩虹、太陽：放晴才出現
  const bow = paint();
  [0xf48a8a, 0xf9b870, 0xfbe07a, 0x9fdc8f, 0x8fc4f4, 0xb9a0ea].forEach((c, i) => bow.add(new THREE.RingGeometry(0.72 - i * 0.055 - 0.055, 0.72 - i * 0.055, 32, 1, 0, PI), c, 0, -0.35, 0.02));
  bow.add(new THREE.CircleGeometry(0.15, 20), 0xffdf7a, 0.42, 0.55, 0.02);
  const bowM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const rb = bow.done(bowM);
  rb.visible = false;
  win.add(rb);
  const drop = paint();
  drop.ball(0.016, 0xe6f6ff, 0, 0, 0, { s: [0.75, 2.8, 0.4], seg: 5, seg2: 4 });
  const DN = 22;
  const rain = new THREE.InstancedMesh(drop.geo(), litMat(kit), DN);
  rain.frustumCulled = false;
  win.add(rain);
  const fr = paint();
  fr.ring(0.98, 0.09, CREAM, 0, 0, 0.06, { seg: 40 });
  fr.box(0.05, 1.9, 0.05, CREAM, 0, 0, 0.06);
  fr.box(1.9, 0.05, 0.05, CREAM, 0, 0, 0.06);
  fr.box(1.5, 0.07, 0.24, 0xc99a66, 0, -1.06, 0.12);
  win.add(fr.done(roomMat(kit)));

  // ☀️ 晴天娃娃（窗戶右邊，從天花板垂下來）
  const TX = 1.3;
  const TZ = -R + 0.75;
  const hang = new THREE.Group();
  hang.position.set(TX, 3.2, TZ);
  hang.userData.fix = true;
  g.add(hang);
  const dk = paint();
  teruDoll(dk, 1.0);
  const doll = dk.done(mat('frTeru', 0xffffff, { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.1 }));
  doll.scale.setScalar(1.05);
  hang.add(doll);
  const SUN = 9; // 放晴幾秒
  let t1 = -1;
  doll.userData.pop = () => {
    if (t1 >= 0 && t1 < SUN - 1) return false;
    t1 = 0;
    return true;
  };
  gadget(g, 'terusun', TX - 0.05, TZ + 0.5, doll, true);

  // 🐸 青蛙合唱團：三隻坐在荷葉上
  const CX = 2.3;
  const CZ = -1.3;
  const choir = new THREE.Group();
  choir.position.set(CX, 0, CZ);
  choir.rotation.y = -0.6;
  choir.userData.fix = true;
  g.add(choir);
  const pk = paint();
  pad(pk, 0, 0.02, 0, 0.82, PI / 2, PALE);
  choir.add(pk.done(roomMat(kit)));
  const mouth = paint();
  mouth.ball(0.062, 0xb04a58, 0, 0.25, 0.212, { s: [1, 1, 0.5], seg: 12, seg2: 8 });
  mouth.ball(0.036, 0xf59aa6, 0, 0.222, 0.232, { s: [1, 0.5, 0.5], seg: 8, seg2: 5 });
  const mg = mouth.geo();
  const sac = paint();
  sac.ball(0.13, 0xfdf6d8, 0, 0, 0, { seg: 14, seg2: 10 });
  const sg = sac.geo();
  const nk = paint();
  nk.ball(0.05, 0xf39ab0, 0, 0, 0, { s: [1.2, 0.85, 0.6], r: [0, 0, 0.4], seg: 10, seg2: 7 });
  nk.box(0.016, 0.2, 0.016, 0xf39ab0, 0.05, 0.1, 0);
  nk.box(0.09, 0.03, 0.016, 0xf39ab0, 0.09, 0.19, 0, { r: [0, 0, -0.4] });
  const ng = nk.geo();
  const frogs = [[-0.42, 0.1, 0.85, 0x8ccf6a], [0.04, -0.2, 1.1, LEAF], [0.45, 0.16, 0.74, 0x5fb08a]].map(([x, z, s, c]) => {
    const f = new THREE.Group();
    f.position.set(x, 0.075, z);
    f.scale.setScalar(s);
    const open = mesh(mg, roomMat(kit));
    const puff = mesh(sg, roomMat(kit), 0, 0.12, 0.17);
    const note = mesh(ng, litMat(kit));
    open.visible = puff.visible = note.visible = false;
    f.add(singer(c).done(roomMat(kit)), open, puff, note);
    choir.add(f);
    return { f, s, open, puff, note };
  });
  // 誰在第幾秒唱、唱多久：低音 → 中音 → 高音 → 一起唱
  const SONG = [[1, 0.1, 0.5], [0, 0.75, 0.45], [2, 1.35, 0.4], [1, 1.95, 0.5], [0, 2.55, 0.45], [2, 3.05, 0.4], [0, 3.7, 0.9], [1, 3.7, 0.9], [2, 3.7, 0.9]];
  let t2 = -1;
  frogs[1].f.children[0].userData.pop = () => {
    if (t2 >= 0) return false;
    t2 = 0;
    return true;
  };
  (g.userData.solids ??= []).push({ x: CX, z: CZ, dx: 0, dz: 0, r: 0.62 });
  gadget(g, 'frogchoir', CX - 0.75, CZ + 0.45, frogs[1].f.children[0], true);

  // 左後方：荷葉吊燈、繡球花
  const HX = -2.4;
  const HZ = -1.75;
  const nook = new THREE.Group();
  nook.position.set(HX, 0, HZ);
  nook.userData.fix = true;
  g.add(nook);
  const hk = paint();
  hydBush(hk, 0, 0, 0.8, [HY[0], HY[1], HY[3]], 3);
  hk.cyl(0.012, 0.012, 1.3, LEAFD, 0.8, 3.15, 0.1, { seg: 5 });
  hk.add(new THREE.ConeGeometry(0.5, 0.24, 24, 1, true), 0x66b06a, 0.8, 2.52, 0.1);
  hk.add(new THREE.CircleGeometry(0.49, 24), 0x9ad59a, 0.8, 2.405, 0.1, { r: [PI / 2, 0, 0] });
  nook.add(hk.done(roomMat(kit)), mesh(new THREE.SphereGeometry(0.13, 14, 10), glow('tfWin', 0xffe2a0), 0.8, 2.36, 0.1));
  g.userData.solids.push({ x: HX, z: HZ, dx: 0, dz: 0, r: 0.42 });

  const o = new THREE.Object3D();
  tickersOf(g).push((dt, time) => {
    // 雨、放晴
    let sun = 0;
    if (t1 >= 0) {
      t1 += dt;
      sun = ease(clamp((t1 - 0.5) / 1.2)) * (1 - ease(clamp((t1 - SUN + 1.2) / 1.2)));
      if (t1 > SUN) t1 = -1;
      skyM.color.copy(RAINY).lerp(SUNNY, sun);
      bowM.opacity = sun;
      rb.visible = sun > 0.01;
    }
    const pull = t1 >= 0 && t1 < 2.4 ? 1 - t1 / 2.4 : 0;
    doll.position.y = -Math.sin(clamp(t1 / 0.4) * PI) * 0.12;
    hang.rotation.z = Math.sin(time * 1.2) * 0.03 + Math.sin(t1 * 7) * pull * 0.16;
    doll.rotation.y = Math.sin(time * 0.6) * 0.3;
    rain.visible = sun < 0.95;
    if (rain.visible) {
      for (let i = 0; i < DN; i++) {
        const x = Math.sin(i * 2.4) * 0.84;
        const h = Math.sqrt(0.8 - x * x) + 0.02;
        const q = (time * (0.75 + (i % 4) * 0.09) + i * 0.381) % 1;
        o.position.set(x, h - q * 2 * h, 0.045);
        o.scale.setScalar(i / DN < sun ? 0 : 1); // 雨一滴一滴變少
        o.updateMatrix();
        rain.setMatrixAt(i, o.matrix);
      }
      rain.instanceMatrix.needsUpdate = true;
    }
    // 青蛙：平常慢慢呼吸；唱歌時張嘴、鼓起來、冒音符
    if (t2 >= 0 && (t2 += dt) > 5) t2 = -1;
    frogs.forEach((f, i) => {
      const now = t2 < 0 ? null : SONG.find(([n, a, d]) => n === i && t2 >= a && t2 < a + d);
      const q = now ? (t2 - now[1]) / now[2] : 0;
      const up = Math.sin(q * PI);
      f.open.visible = f.puff.visible = f.note.visible = !!now;
      f.f.scale.set(f.s * (1 + up * 0.05), f.s * (1 + Math.sin(time * 1.8 + i * 2) * 0.012 + up * 0.09), f.s * (1 + up * 0.05));
      if (!now) return;
      f.open.scale.setScalar(0.6 + up * 0.5);
      f.open.position.set(0, 0.25 * (0.4 - up * 0.5), 0.09 * (0.4 - up * 0.5));
      f.puff.scale.setScalar(0.5 + up * 0.65);
      f.note.position.set((i - 1) * 0.12, 0.58 + q * 0.35, 0.1);
      f.note.rotation.z = Math.sin(q * 9) * 0.25;
    });
  });
}
