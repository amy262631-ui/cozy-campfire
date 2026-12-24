import * as THREE from 'three';
import { GATHER_SPOTS, GATHER_R, BUG_WANDER, BUG_CATCH_R, isNight, SPOT_OPEN, spotXZ } from '../game/gathering.js';
import { shrimpOpen } from '../game/shrimpPond.js';
SPOT_OPEN.pond = shrimpOpen; // 🦐 蝦池開了，池子那邊的採集點搬家
import { t } from '../i18n/i18n.js';
import { makeRadialTexture } from '../scene/textures.js';
import { buildClamSpot } from './aquaModels.js';
import { wadeOn, bedY } from './lakeWade.js';
import { aquaOpen } from '../game/aquatic.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildLampBug } from './lampBugModels.js';
import { buildMush } from './mushModels.js';
import { buildPlant } from './plantModels.js';
import { buildTrinket } from './trinketModels.js';

/** 螢火蟲光暈：圓形漸層（沒有貼圖的 Sprite 會變成四方形） */
let haloTex = null;
const haloMap = () =>
  (haloTex ??= makeRadialTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,255,255,0.45)'],
    [1, 'rgba(255,255,255,0)'],
  ]));

/**
 * 採集點（迷霧森林、湖邊共用）：
 * - 蘑菇、果實、野花、石頭、貝殼：走到旁邊按 E（手機按「🧺 採摘」），蹲下去拔起來
 * - 蟲蟲在空中飛：要有捕蟲網，走近按 E（手機按「🦋 捕捉」）
 * 每個人的採集點各自分開（伺服器記錄每個點長回來的時間）。
 */
const soft = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...extra });
const EYE = new THREE.MeshBasicMaterial({ color: 0x2a1a14 });
const BLUSH = new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.85 });
const SPARK = new THREE.MeshBasicMaterial({ color: 0xffffff });

/** 小臉：兩顆豆豆眼＋腮紅（貼在 z 正面） */
function addFace(parent, y, z, s = 1) {
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.014 * s, 8, 6), EYE);
    e.position.set(sx * 0.026 * s, y, z);
    parent.add(e);
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.014 * s, 10), BLUSH);
    b.position.set(sx * 0.046 * s, y - 0.016 * s, z + 0.001);
    parent.add(b);
  }
}

/** 一叢圓滾滾的小蘑菇（傘蓋有白點點、菇柄上有小臉） */
function buildMushSpot(rand) {
  const g = new THREE.Group();
  const caps = [0xe5544a, 0xb07a52, 0xf2c14e, 0xc9a0dc, 0xf3a6c0];
  const dot = soft(0xfff6ea);
  const stemMat = soft(0xfff3e2);
  const n = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const s = i === 0 ? 1.25 : 0.7 + rand() * 0.3;
    const m = new THREE.Group();
    m.position.set(i === 0 ? 0 : (rand() - 0.5) * 0.45, 0, i === 0 ? 0 : (rand() - 0.5) * 0.45);
    m.rotation.y = (rand() - 0.5) * 0.8;
    m.scale.setScalar(s);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.13, 12), stemMat);
    stem.position.y = 0.065;
    m.add(stem);
    addFace(m, 0.07, 0.058);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), soft(caps[Math.floor(rand() * caps.length)]));
    cap.position.y = 0.12;
    cap.scale.y = 0.85;
    m.add(cap);
    for (let k = 0; k < 4; k++) {
      const a = rand() * Math.PI * 2;
      const r = 0.05 + rand() * 0.04;
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), dot);
      d.position.set(Math.sin(a) * r, 0.12 + Math.sqrt(Math.max(0, 0.0144 - r * r)) * 0.85, Math.cos(a) * r);
      d.scale.y = 0.5;
      m.add(d);
    }
    g.add(m);
  }
  return { group: g, ripe: g };
}

/** 圓嘟嘟的小樹叢，掛著亮晶晶的果實（採過只剩樹叢） */
function buildFruitSpot(rand) {
  const g = new THREE.Group();
  const leaf = soft(0x4f8a4a);
  for (const [x, y, z, r] of [[0, 0.24, 0, 0.27], [0.2, 0.16, 0.06, 0.18], [-0.19, 0.16, -0.03, 0.19], [0.02, 0.14, 0.2, 0.15]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), leaf);
    b.position.set(x, y, z);
    g.add(b);
  }
  const ripe = new THREE.Group();
  const color = [0xe0443c, 0x5a6fd0, 0xe0457a, 0xf2a03a][Math.floor(rand() * 4)];
  const berry = soft(color, { roughness: 0.25, emissive: color, emissiveIntensity: 0.12 });
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const h = 0.14 + rand() * 0.24;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), berry);
    const r = 0.24 + rand() * 0.05;
    m.position.set(Math.sin(a) * r, h, Math.cos(a) * r);
    ripe.add(m);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), SPARK);
    sp.position.copy(m.position).add(new THREE.Vector3(0.016, 0.018, 0.02));
    ripe.add(sp);
  }
  g.add(ripe);
  return { group: g, ripe };
}

/** 一小片野花：五片圓花瓣＋黃色花心（採過剩下葉子） */
function buildFlowerSpot(rand) {
  const g = new THREE.Group();
  const green = soft(0x5fa04f);
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), green);
    l.position.set((rand() - 0.5) * 0.36, 0.03, (rand() - 0.5) * 0.36);
    l.scale.set(1, 0.3, 1.8);
    l.rotation.y = rand() * 3;
    g.add(l);
  }
  const ripe = new THREE.Group();
  const colors = [0xffd84a, 0xb98ae0, 0xffffff, 0x8ec5f2, 0xf3a6c0, 0xff9a6a];
  const center = soft(0xffc23a);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    const h = 0.18 + rand() * 0.12;
    f.position.set((rand() - 0.5) * 0.36, h, (rand() - 0.5) * 0.36);
    f.rotation.set(-0.5 + rand() * 0.3, rand() * 6, 0);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, h, 5), green);
    st.position.y = -h / 2;
    f.add(st);
    const pm = soft(colors[Math.floor(rand() * colors.length)]);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6), pm);
      p.position.set(Math.sin(a) * 0.035, 0, Math.cos(a) * 0.035);
      p.scale.set(1, 0.35, 1);
      f.add(p);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), center);
    c.position.y = 0.008;
    f.add(c);
    ripe.add(f);
  }
  g.add(ripe);
  return { group: g, ripe };
}

/** 湖邊的一小堆圓圓的石頭 */
function buildStoneSpot(rand) {
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), soft(0x8a7a5e));
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = 0.012;
  g.add(sand);
  const ripe = new THREE.Group();
  const cs = [0xb8b8b0, 0x9a8a7a, 0xe8e8e0, 0x7ab0a8, 0xd8a090];
  for (let i = 0; i < 4; i++) {
    const r = 0.06 + rand() * 0.05;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), soft(cs[Math.floor(rand() * cs.length)], { roughness: 0.4 }));
    m.position.set((rand() - 0.5) * 0.45, r * 0.5, (rand() - 0.5) * 0.45);
    m.scale.y = 0.6;
    ripe.add(m);
  }
  // 最大那顆有小臉
  const big = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), soft(0xc8c0b0, { roughness: 0.4 }));
  big.position.y = 0.06;
  big.scale.y = 0.65;
  ripe.add(big);
  addFace(ripe, 0.07, 0.098, 1.1);
  g.add(ripe);
  return { group: g, ripe };
}

/** 湖邊的貝殼和一小段漂流木 */
function buildShellSpot(rand) {
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), soft(0x8a7a5e));
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = 0.012;
  g.add(sand);
  const ripe = new THREE.Group();
  const cs = [0xffd6e0, 0xfff0d8, 0xf3c8a8];
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Group();
    const mat = soft(cs[i % 3], { roughness: 0.3, emissive: 0x332018, emissiveIntensity: 0.2 });
    for (let k = 0; k < 5; k++) {
      const rib = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat);
      rib.position.set((k - 2) * 0.022, 0.012, -Math.abs(k - 2) * 0.008);
      rib.scale.set(0.6, 0.45, 1.6);
      rib.rotation.y = (k - 2) * 0.3;
      sh.add(rib);
    }
    sh.position.set((rand() - 0.5) * 0.45, 0, (rand() - 0.5) * 0.45);
    sh.rotation.y = rand() * 6;
    ripe.add(sh);
  }
  const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.45, 8), soft(0xc8b098));
  wood.rotation.set(0, rand() * 3, Math.PI / 2);
  wood.position.y = 0.04;
  ripe.add(wood);
  g.add(ripe);
  return { group: g, ripe };
}

/** 飛來飛去的蟲蟲：白天是蝴蝶，晚上是會發光的螢火蟲 */
function buildBugSpot(rand) {
  const g = new THREE.Group();
  const ripe = new THREE.Group();
  const wingColors = [0xffb46b, 0x8ec5f2, 0xf3a6c0, 0xffe08a, 0xb98ae0];
  const wingMat = new THREE.MeshStandardMaterial({ color: wingColors[Math.floor(rand() * wingColors.length)], roughness: 0.5, side: THREE.DoubleSide, emissive: 0x111111 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), soft(0x3a2a1a));
  body.rotation.x = Math.PI / 2;
  ripe.add(body);
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group();
    const up = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), wingMat);
    up.position.set(sx * 0.06, 0, 0.015);
    up.scale.set(1, 1.15, 1);
    const low = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), wingMat);
    low.position.set(sx * 0.045, 0, -0.045);
    w.add(up, low);
    w.rotation.x = -Math.PI / 2;
    ripe.add(w);
    wings.push({ w, sx });
  }
  // 晚上：屁股的光點＋光暈
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8ff7a, fog: false }));
  glow.position.z = -0.05;
  ripe.add(glow);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: 0xd8ff7a, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
  halo.scale.setScalar(0.35);
  halo.position.z = -0.05;
  ripe.add(halo);
  g.add(ripe);
  return { group: g, ripe, bug: { wings, glow, halo, wingMat, phase: rand() * 6, speed: 0.35 + rand() * 0.25, r: 0.8 + rand() * (BUG_WANDER - 0.8) } };
}

/** 🦋 2/22 這個點現在是哪一種蟲（作者 12/24：看到什麼就抓到什麼）：換掉示意的蝴蝶；不會飛的放在草地上 */
const GROUND = { cricket: 'hop', grasshopper: 'hop', katydid: 'hop', snail: 'crawl', mantis: 'crawl', stick_insect: 'crawl' };
const GLOWS = { firefly: 0xd8ff7a, winter_firefly: 0x9fd8ff };
const AIR_WING = new THREE.CircleGeometry(0.1, 12).scale(0.62, 1.5, 1).translate(0.075, -0.03, 0);
const AIR_MAT = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
function setSpecies(s, id, sh) {
  const b = s.bug;
  if (b.id === id && b.sh === sh) return;
  if (b.model) {
    s.ripe.remove(b.pivot);
    for (const m of b.model.mats) m.dispose();
  }
  const model = buildLampBug(id, sh);
  if (!model) return;
  for (const c of s.ripe.children) if (c !== b.halo) c.visible = false; // 示意的蝴蝶收起來
  const pivot = new THREE.Group();
  pivot.rotation.y = Math.PI;
  if (!GROUND[id]) pivot.rotation.x = -0.6; // 飛的時候頭抬高一點，看得到背上的花紋
  pivot.scale.setScalar(model.wings.length > 0 && id !== 'honeybee' ? 1.05 : 1.55); // 小隻的放大一點，遠遠看得出是什麼
  model.obj.rotation.x = -Math.PI / 2; // 趴著：頭朝前、背朝上
  pivot.add(model.obj);
  b.airWings = [];
  if (!model.wings.length && !GROUND[id])
    for (const x of [-1, 1]) {
      const w = new THREE.Group(); // 甲蟲飛的時候：兩片薄薄的翅膀
      const m = new THREE.Mesh(AIR_WING, AIR_MAT);
      m.scale.x = x;
      w.position.set(x * 0.03, 0.05, 0.1);
      w.rotation.z = x * -1.1;
      w.add(m);
      model.obj.add(w);
      b.airWings.push({ w, x });
    }
  s.ripe.add(pivot);
  for (const m of model.mats) m.color.setScalar(2); // 森林暗，亮一點看得到顏色
  Object.assign(b, { id, sh, model, pivot, ground: GROUND[id] ?? null });
  b.halo.position.set(0, GROUND[id] ? 0.16 : 0.02, GROUND[id] ? 0 : -0.05);
  b.halo.material.color.setHex(sh ? 0xffe9a0 : (GLOWS[id] ?? 0xe8f4ff));
  b.halo.scale.setScalar(GLOWS[id] ? 0.4 : 0.55);
  b.glowK = GLOWS[id] ? 1 : sh ? 0.9 : 0.42;
}

/** 🍄 2/22 這個點現在是哪一種蘑菇：換掉示意的；會發光、飄泡泡的加一點點效果 */
const BUB = new THREE.SphereGeometry(0.016, 8, 6);
const BUB_MAT = new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.6, depthWrite: false });
function setMush(s, id) {
  if (s.mushId === id) return;
  const m = buildMush(id);
  if (!m) return;
  for (const c of [...s.ripe.children]) c === s.mushObj ? s.ripe.remove(c) : (c.visible = false);
  for (const c of s.mushObj?.children ?? []) if (c.isSprite) c.material.dispose();
  Object.assign(s, { mushId: id, mushObj: m.obj, mfx: m.fx });
  m.obj.children[0].castShadow = true;
  if (m.fx === 'glow' || m.fx === 'glow2') {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: m.fx === 'glow' ? 0x8af0dc : 0xffd8f0, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    h.scale.setScalar(0.75);
    h.position.y = 0.17;
    m.obj.add(h);
    s.mglow = h;
  } else s.mglow = null;
  s.bubs = [];
  if (m.fx === 'bubble')
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(BUB, BUB_MAT);
      m.obj.add(b);
      s.bubs.push(b);
    }
  s.ripe.add(m.obj);
}

/** 🌼🍓 2/22 這個點現在是哪一種花、果實：換掉示意的；採完葉子會留著 */
function setPlant(s, id) {
  if (s.plantId === id) return;
  const m = buildPlant(id, 1.7); // 森林暗，亮一點看得到顏色
  if (!m) return;
  if (s.mglow) s.mglow.material.dispose();
  for (const c of [...s.ripe.children]) c === s.plantRipe || c === s.mglow ? s.ripe.remove(c) : (c.visible = false);
  for (const c of [...s.group.children]) c === s.plantBase ? s.group.remove(c) : c !== s.ripe && (c.visible = false);
  Object.assign(s, { plantId: id, plantRipe: m.ripe, plantBase: m.base, mglow: null });
  s.ripe.add(m.ripe);
  s.group.add(m.base);
  s.group.rotation.y = Math.sin(s.i * 2.7) * 0.5; // 花面大致朝入口，走進來看得到
  s.group.scale.setScalar(1.25);
  if (m.glow) {
    // 月見草、銀河花、雪花草、金色漿果、星星莓：晚上微微發亮
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: m.glow, transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
    h.scale.setScalar(0.7);
    h.position.y = 0.25;
    s.ripe.add(h);
    s.mglow = h;
  }
}

/** 🪨🐚 2/22 湖邊這個點現在是哪一種石頭、貝殼：換掉示意的（底下的沙子留著） */
function setTrinket(s, id) {
  if (s.trinketId === id) return;
  const m = buildTrinket(id, 1.8);
  if (!m) return;
  for (const c of [...s.ripe.children]) c === s.trinket ? s.ripe.remove(c) : (c.visible = false);
  m.obj.scale.setScalar(1.3);
  m.obj.position.y = 0.012;
  s.group.rotation.y = Math.sin(s.i * 2.7) * 0.5;
  s.ripe.add(m.obj);
  Object.assign(s, { trinketId: id, trinket: m.obj });
}

const BUILDERS = { mush: buildMushSpot, fruit: buildFruitSpot, flower: buildFlowerSpot, bug: buildBugSpot, stone: buildStoneSpot, shell: buildShellSpot, clam: buildClamSpot }; // 🐚 12/11 摸蜆仔（aquaModels.js）

/** 造景用（不能採）：跟採集點長得一樣，但沒有發光的圈圈 */
export function buildDecor(type, rand) {
  return BUILDERS[type](rand).group;
}

/** ⚡ 效能（11/27）：採集點的小零件合起來（地上的部分一塊、會被拔起來的部分一塊）；蟲蟲會拍翅膀，不合 */
function mergeSpot(b) {
  if (b.bug) return;
  const inRipe = (o) => {
    for (let p = o; p; p = p.parent) if (p === b.ripe) return true;
    return false;
  };
  mergeStatic(b.group, inRipe, { keepShadow: true });
  mergeStatic(b.ripe, undefined, { keepShadow: true });
}

export function createGatherLayer(group, roomId, rand) {
  const spots = [];
  GATHER_SPOTS.forEach((sp0, i) => {
    if (sp0.room !== roomId) return;
    const sp = { ...sp0, ...spotXZ(sp0) }; // 🦐 蝦池開了，池子那邊的採集點搬家
    if (sp.type === 'clam' && !aquaOpen()) return; // 🐚 12/18 才有
    const b = BUILDERS[sp.type](rand);
    mergeSpot(b);
    const gy = sp.type === 'clam' && wadeOn() ? bedY(sp.z) : 0; // 🌊 12/12 淺灘：岸邊變成斜坡，蜆仔點貼著濕沙
    b.group.position.set(sp.x, gy, sp.z);
    if (!b.bug) b.group.rotation.y = rand() * Math.PI * 2;
    group.add(b.group);
    let sparkle = null;
    if (!b.bug) {
      // 可以採的時候：地上一圈淡淡的光
      sparkle = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
      sparkle.rotation.x = -Math.PI / 2;
      sparkle.position.set(sp.x, gy + 0.03, sp.z);
      group.add(sparkle);
    }
    spots.push({ ...sp, i, ...b, sparkle, readyAt: 0, pos: new THREE.Vector3(sp.x, 1.2, sp.z) });
  });

  let night = isNight();
  let clockSkew = 0; // 伺服器時間 − 本機時間
  const now = () => Date.now() + clockSkew;
  const ready = (s) => s.readyAt <= now();
  let online = false;
  let hasNet = false;
  function refresh() {
    for (const s of spots) {
      const r = online && ready(s);
      s.ripe.visible = r;
      if (s.sparkle) s.sparkle.visible = r;
      if (s.bug) {
        s.bug.glow.visible = night && !s.bug.model;
        s.bug.halo.visible = night || !!s.bug.sh;
        s.bug.wingMat.emissive.setHex(night ? 0x223311 : 0x111111);
      }
    }
  }
  refresh();
  let busy = false;
  let checkTimer = 0;

  /** 離玩家最近、可以捕的蟲（水平距離） */
  function bugNear(p, r = BUG_CATCH_R) {
    let best = null;
    let bd = r;
    for (const s of spots) {
      if (!s.bug || !s.ripe.visible || s.anim) continue;
      const d = Math.hypot(p.x - s.pos.x, p.z - s.pos.z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** 離玩家最近、可以採的點 */
  function spotNear(p, r = GATHER_R + 0.35) {
    let best = null;
    let bd = r;
    for (const s of spots) {
      if (s.bug || !s.ripe.visible || s.anim) continue;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** 拔起來的動畫：抖一抖 → 「啵」地拔出來往上跳 → 縮小飛進玩家懷裡 */
  const anims = [];
  const puffs = [];
  function playPull(s, player, isBug) {
    if (s.anim) return;
    s.anim = { t: 0, isBug, player, from: s.ripe.position.clone(), base: s.ripe.scale.clone(), start: isBug ? 0.45 : 0.4 };
    anims.push(s);
    if (s.mfx === 'puff') puffs.push({ t: -0.4, at: s.group.position, list: null }); // 💨 馬勃菇、地星：噗出一團煙
  }

  function pick(s, actions, isBug) {
    busy = true;
    const face = Math.atan2(s.pos.x - actions.player.position.x, s.pos.z - actions.player.position.z);
    actions.perform(isBug ? 'catch' : 'pick', isBug ? 1.0 : 1.25, face);
    playPull(s, actions.player, isBug);
    return Promise.resolve(api.onGather?.(s.i))
      .then((res) => {
        if (res?.ok) {
          if (res.readyAt) s.readyAt = res.readyAt;
          if (res.air) setTimeout(() => api.setAir(res.air), 1500); // 被抓走的收起來以後，再換成下一隻
        } else if (s.anim) {
          s.anim.cancel = true; // 沒採成：放回去
          if (res?.readyAt) s.readyAt = res.readyAt;
        }
        return res;
      })
      .finally(() => {
        busy = false;
      });
  }

  const api = {
    get night() {
      return night;
    },
    get hasNet() {
      return hasNet;
    },
    set hasNet(v) {
      hasNet = !!v;
    },
    /** 除錯用：所有採集點 */
    spots,
    /** main.js 設定：採／捕的時候呼叫，回傳 Promise<伺服器回應> */
    onGather: null,
    /** main.js 設定：沒有捕蟲網時按捕捉 */
    onNoNet: null,
    /** main.js 設定：白天晚上換了，要重新跟伺服器拿蟲 */
    onFlip: null,
    setAir(list) {
      for (const [i, id, sh] of list ?? []) {
        const s = spots.find((x) => x.i === i);
        if (s?.bug && !s.anim) setSpecies(s, id, sh);
        else if (s?.type === 'mush' && !s.anim) setMush(s, id);
        else if ((s?.type === 'flower' || s?.type === 'fruit') && !s.anim) setPlant(s, id);
        else if ((s?.type === 'stone' || s?.type === 'shell') && !s.anim) setTrinket(s, id);
      }
      refresh();
    },
    setState({ ready: list, now: serverNow, night: n, net, air } = {}) {
      online = true;
      if (serverNow) clockSkew = serverNow - Date.now();
      if (typeof n === 'boolean') night = n;
      if (net != null) hasNet = !!net;
      for (const s of spots) s.readyAt = list?.[s.i] || 0;
      if (air) api.setAir(air);
      refresh();
    },
    setOffline() {
      online = false;
      refresh();
    },
    /** 身邊有沒有可以捕的蟲（手機按鈕、提示用） */
    bugNear: (actions) => (online ? bugNear(actions.player.position) : null),
    /** 按 E：捕最近的蟲 */
    tryCatch(actions) {
      const s = online && bugNear(actions.player.position);
      if (!s) return false;
      if (!hasNet) {
        api.onNoNet?.();
        return true;
      }
      if (!busy && actions.state === 'free') pick(s, actions, true);
      return true;
    },
    /** 身邊有沒有可以採的（手機按鈕、提示用） */
    spotNear: (actions) => (online ? spotNear(actions.player.position) : null),
    /** 按 E：採最近的 */
    tryPick(actions) {
      const s = online && spotNear(actions.player.position);
      if (!s) return false;
      if (!busy && actions.state === 'free') pick(s, actions, false);
      return true;
    },
    prompt(actions) {
      const p = actions.player.position;
      const bug = online && bugNear(p, BUG_CATCH_R + 0.6);
      if (bug) return hasNet ? t('<kbd>E</kbd> 🦋 用捕蟲網捕捉') : t('🦋 要有捕蟲網才能捕（按 <kbd>E</kbd> 看看）');
      if (online && spotNear(p)) return spotNear(p).type === 'clam' ? t('<kbd>E</kbd> 🐚 摸蜆仔') : t('<kbd>E</kbd> 🧺 採摘');
      let best = null;
      let bd = 1.8;
      for (const s of spots) {
        if (s.bug) continue;
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      if (!best) return null;
      if (!online) return t('連上伺服器才能採集喔');
      if (!ready(best)) {
        const h = Math.max(1, Math.ceil((best.readyAt - now()) / 3600000));
        return best.type === 'clam' ? t('🐚 這裡剛摸過，等泡泡再冒出來（大約 {h} 小時）', { h }) : t('🌱 這裡剛採過，大約 {h} 小時後長回來', { h });
      }
      return null;
    },
    update(dt, time, actions) {
      for (const s of spots) {
        if (!s.ripe.visible) continue;
        if (s.sparkle) s.sparkle.material.opacity = 0.22 + Math.sin(time * 2.2 + s.i) * 0.12;
        if (s.bug) {
          // 繞著自己的點飄來飄去（8 字形），翅膀拍拍
          const b = s.bug;
          const a = time * b.speed + b.phase;
          // 🦗 草地上的：慢慢繞；會跳的停一下跳一下
          let u = a;
          let hop = 0;
          if (b.ground) {
            const c = time * (b.ground === 'hop' ? 0.45 : 0.16) + b.phase;
            const f = c % 1;
            const k = b.ground === 'hop' ? Math.min(1, f / 0.28) : f;
            u = (Math.floor(c) + (b.ground === 'hop' ? k * k * (3 - 2 * k) : k)) * (b.ground === 'hop' ? 0.42 : 0.2);
            hop = b.ground === 'hop' ? Math.sin(k * Math.PI) * 0.32 : 0;
          }
          const x = s.x + Math.sin(u) * b.r * (b.ground ? 0.6 : 1);
          const z = s.z + Math.sin(u * 2) * b.r * 0.55 * (b.ground ? 0.6 : 1);
          const y = b.ground ? 0.03 + hop : 1.1 + Math.sin(time * 1.7 + b.phase) * 0.35;
          const dx = x - s.pos.x;
          const dz = z - s.pos.z;
          s.pos.set(x, y, z);
          s.group.position.set(x, y, z);
          if (Math.abs(dx) + Math.abs(dz) > 1e-5) s.group.rotation.y = Math.atan2(dx, dz);
          const flap = Math.sin(time * 16 + b.phase) * 0.9;
          for (const w of b.wings) w.w.rotation.z = w.sx * flap;
          for (const w of b.model?.wings ?? []) w.w.rotation.y = -w.x * (0.15 + Math.sin(time * 9 + b.phase) * 0.75);
          for (const w of b.airWings ?? []) w.w.rotation.y = w.x * Math.sin(time * 40 + b.phase) * 0.7;
          if (b.halo.visible) b.halo.material.opacity = (0.3 + Math.sin(time * 3 + b.phase) * 0.2) * (b.glowK ?? 1);
        }
      }
      for (const s of spots) {
        if (!(s.mushObj || s.mglow) || !s.ripe.visible) continue;
        if (s.mglow) s.mglow.material.opacity = (night ? 0.4 : 0.16) + Math.sin(time * 1.6 + s.i) * 0.1;
        for (let i = 0; i < (s.bubs?.length ?? 0); i++) {
          const f = (time * 0.22 + i / 4) % 1;
          s.bubs[i].position.set(Math.sin(f * 7 + i * 2) * 0.06 + (i - 1.5) * 0.045, 0.24 + f * 0.42, Math.cos(f * 5 + i) * 0.05);
          s.bubs[i].scale.setScalar(Math.sin(f * Math.PI) * 1.1 + 0.01);
        }
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.t += dt;
        if (p.t < 0) continue;
        p.list ??= [0, 1, 2, 3, 4].map((k) => {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: 0xe8dcc0, transparent: true, depthWrite: false }));
          sp.userData.d = [Math.sin(k * 1.26), Math.cos(k * 1.26)];
          group.add(sp);
          return sp;
        });
        const e = p.t / 1.1;
        for (const sp of p.list) {
          sp.position.set(p.at.x + sp.userData.d[0] * e * 0.3, 0.22 + e * 0.45, p.at.z + sp.userData.d[1] * e * 0.3);
          sp.scale.setScalar(0.18 + e * 0.5);
          sp.material.opacity = 0.65 * Math.max(0, 1 - e);
        }
        if (e >= 1) p.list.forEach((sp) => (group.remove(sp), sp.material.dispose())), puffs.splice(i, 1);
      }
      // 拔起來的動畫
      for (let i = anims.length - 1; i >= 0; i--) {
        const s = anims[i];
        const a = s.anim;
        if (!a) {
          anims.splice(i, 1);
          continue;
        }
        a.t += dt;
        const u = a.t - a.start; // 蹲下伸手之後才開始拔
        if (a.cancel || u > 0.75) {
          s.ripe.position.copy(a.from);
          s.ripe.scale.copy(a.base);
          s.ripe.rotation.z = 0;
          s.anim = null;
          anims.splice(i, 1);
          if (!a.cancel) s.ripe.visible = false;
          if (s.sparkle) s.sparkle.visible = s.ripe.visible;
          continue;
        }
        if (u < 0) {
          s.ripe.rotation.z = a.isBug ? 0 : Math.sin(a.t * 45) * 0.06 * (a.t / a.start); // 抓住、抖一抖
          continue;
        }
        if (a.isBug) {
          // 被網子罩住：縮小
          s.ripe.scale.copy(a.base).multiplyScalar(Math.max(0.01, 1 - u / 0.4));
          continue;
        }
        s.ripe.rotation.z = 0;
        if (u < 0.3) {
          // 啵！往上彈出來、稍微變大
          const k = u / 0.3;
          s.ripe.position.set(a.from.x, a.from.y + Math.sin(k * Math.PI * 0.5) * 0.45, a.from.z);
          s.ripe.scale.copy(a.base).multiplyScalar(1 + Math.sin(k * Math.PI) * 0.25);
        } else {
          // 飛進玩家懷裡、縮小
          const k = (u - 0.3) / 0.45;
          const pp = a.player.position;
          const lx = (pp.x - s.group.position.x) * k;
          const lz = (pp.z - s.group.position.z) * k;
          const c = Math.cos(-s.group.rotation.y);
          const sn = Math.sin(-s.group.rotation.y);
          s.ripe.position.set(a.from.x + lx * c - lz * sn, a.from.y + 0.45 + k * 0.2, a.from.z + lx * sn + lz * c);
          s.ripe.scale.copy(a.base).multiplyScalar(Math.max(0.01, 1 - k));
        }
      }
      // 每 0.5 秒看一次：白天晚上切換、長回來的點
      checkTimer -= dt;
      if (checkTimer > 0 || !online) return;
      checkTimer = 0.5;
      const n = isNight();
      if (n !== night) {
        night = n;
        refresh();
        api.onFlip?.();
      }
      if (spots.some((s) => !s.anim && !s.ripe.visible && ready(s))) refresh(); // 長回來了
    },
  };
  return api;
}
