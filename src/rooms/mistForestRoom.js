import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { makeResolver, makeSign, lowpoly } from './shared.js';
import { buildMiniLayer } from './miniLayer.js';
import { seededRandom } from '../scene/textures.js';
import { GATHER_SPOTS, MIST_R } from '../game/gathering.js';
import { createGatherLayer } from './gatherLayer.js';
import { DecorField } from './forestDecor.js'; // 🌲 12/24 佈景新樣子
import { t } from '../i18n/i18n.js';
import { buildSnowfall, buildXmasExtras } from './xmasDecor.js';
import { buildSeasonDecor } from './seasonDecor.js';
import { mazeOpen } from '../game/mistMaze.js';
import { lampOpen, LAMP_TREES } from '../game/lampBugs.js';
import { createMistFog, FOG_COLOR, FOG_DENSITY } from './mistFog.js';
import { createLampBugLayer } from './lampBugLayer.js';
import { fruitOpen, FRUIT_SPOTS } from '../game/fruitTrees.js';
import { createFruitTreeLayer } from './fruitTreeLayer.js';

const MIST_COLOR = 0x1c2a33;

/**
 * 迷霧森林（mist_forest）：從中央營火走進來的獨立區域。
 * 地上有蘑菇、果實、野花，晚上還有螢火蟲和甲蟲；走近就自動採進採集籃。
 * 每個人的採集點各自分開（伺服器記錄），採過的幾小時後長回來。
 */
export function createMistForestRoom({ lite = false } = {}) {
  const group = new THREE.Group();
  const snowfall = buildSnowfall(); // 🌨️ 聖誕期間飄雪（作者 11/16）
  group.add(snowfall.obj);
  group.name = 'mist_forest';
  const rand = seededRandom(1104);
  const occluders = [];
  const colliders = [];

  // 燈光：淡淡的月光＋霧裡的藍綠色
  group.add(new THREE.HemisphereLight(0x8fb0c8, 0x24301f, 1.25));
  const moon = new THREE.DirectionalLight(0xbfd4ff, 0.85);
  moon.position.set(-10, 20, 8);
  group.add(moon);

  // 地面：長滿青苔的圓形空地
  const ground = new THREE.Mesh(new THREE.CircleGeometry(MIST_R + 14, 48), new THREE.MeshStandardMaterial({ color: 0x2c3f2c, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  const moss = new THREE.Mesh(new THREE.CircleGeometry(MIST_R, 40), new THREE.MeshStandardMaterial({ color: 0x3a5236, roughness: 1 }));
  moss.rotation.x = -Math.PI / 2;
  moss.position.y = 0.005;
  group.add(moss);
  // 入口小徑
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9), new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: 1 }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, MIST_R - 4);
  group.add(path);

  // 樹：外圈一大片（擋住邊界）＋裡面零星幾棵（用 InstancedMesh 省效能）
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2 + rand() * 0.08;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.16) continue; // 入口留空
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.14) continue; // 🧭 12/20 最裡面：迷霧迷宮的木拱門
    trees.push({ x: Math.sin(a) * (MIST_R + 1 + rand() * 6), z: Math.cos(a) * (MIST_R + 1 + rand() * 6), s: 1 + rand() * 0.8 });
  }
  const free = (x, z, r) => GATHER_SPOTS.filter((p) => p.room === 'mist_forest').every((p) => Math.hypot(p.x - x, p.z - z) > r) && Math.hypot(x, z) > 3.2 && !(Math.abs(x) < 1.6 && z > 4);
  for (let i = 0, tries = 0; i < 14 && tries < 400; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 4 + rand() * (MIST_R - 5.5);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (!free(x, z, 1.8) || trees.some((tr) => Math.hypot(tr.x - x, tr.z - z) < 2.5)) continue;
    trees.push({ x, z, s: 0.8 + rand() * 0.5, inner: true });
    colliders.push({ x, z, r: 0.45 });
    i++;
  }
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 4, 7);
  const leafGeo = new THREE.ConeGeometry(1.6, 4.2, 7);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, lowpoly(0x3d2c22), trees.length);
  const leafMesh = new THREE.InstancedMesh(leafGeo, lowpoly(0x1f3a2c), trees.length * 2);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const pos = new THREE.Vector3();
  trees.forEach((tr, i) => {
    sc.setScalar(tr.s);
    m4.compose(pos.set(tr.x, 2 * tr.s, tr.z), q, sc);
    trunkMesh.setMatrixAt(i, m4);
    m4.compose(pos.set(tr.x, 4.6 * tr.s, tr.z), q, sc);
    leafMesh.setMatrixAt(i * 2, m4);
    m4.compose(pos.set(tr.x, 6.6 * tr.s, tr.z), q, sc.setScalar(tr.s * 0.72));
    leafMesh.setMatrixAt(i * 2 + 1, m4);
  });
  trunkMesh.castShadow = leafMesh.castShadow = true;
  group.add(trunkMesh, leafMesh);
  occluders.push(trunkMesh);

  // 🎄 作者 11/18：迷霧森林也有聖誕風，燈少少的、保留安靜的迷霧感
  //   裡面零星的大樹掛暖黃小燈球、綁紅緞帶；步道旁幾棵小聖誕樹
  const xmasTrees = [];
  for (let i = 0, tries = 0; i < 5 && tries < 300; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 3.8 + rand() * (MIST_R - 5);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (!free(x, z, 1.4) || trees.some((tr) => Math.hypot(tr.x - x, tr.z - z) < 2.2) || xmasTrees.some((p) => Math.hypot(p.x - x, p.z - z) < 3.5)) continue;
    xmasTrees.push({ x, z, s: 0.8 + rand() * 0.25 });
    colliders.push({ x, z, r: 0.5 });
    i++;
  }
  const xmasDeco = buildXmasExtras({ trees: xmasTrees, glowTrees: trees.filter((tr) => tr.inner) });
  group.add(xmasDeco.group);
  // 🧧🍁 作者 12/12：1/1～元宵 紅燈籠柱；元宵後楓樹、落葉、飄楓葉、大樹變暗紅橘色（迷霧裡顏色深一點）
  const season = buildSeasonDecor({
    spots: xmasTrees,
    recolor: [{ mat: leafMesh.material, color: 0x7a3a1e }],
    leafArea: (rnd) => {
      const a = rnd() * Math.PI * 2;
      const r = 3.4 + rnd() * 9;
      return { x: Math.sin(a) * r, z: Math.cos(a) * r };
    },
    seed: 77,
  });
  group.add(season.group);

  // 中央：長青苔的大樹墩＋發光小蘑菇圈
  const field = new DecorField();
  field.add('stump', 0, 0);
  colliders.push({ x: 0, z: 0, r: 1.1 });
  // 🌳 3/15 果樹：先佔好位置，佈景才不會長在樹裡
  const fruitTrees = fruitOpen() ? createFruitTreeLayer(group, { lite }) : null;
  if (fruitTrees) for (const f of FRUIT_SPOTS) colliders.push({ x: f.x, z: f.z, r: 0.32 });
  const sign = makeSign(t('🍄 迷霧森林'), { height: 0.3 });
  sign.position.set(0, 1.9, 0);
  group.add(sign);
  const exitSign = makeSign(t('🔥 回營火'), { height: 0.26 });
  exitSign.position.set(1.5, 2.3, MIST_R - 0.2); // 放在小徑旁邊，不要擋住剛進來的鏡頭
  group.add(exitSign);

  // 霧裡飄的光點（晚上變成螢火蟲）
  // ⚡ 40 顆光點用同一個 InstancedMesh 一次畫完
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.5, fog: false });
  const MOTE_N = 40;
  const moteMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 5, 4), moteMat, MOTE_N);
  moteMesh.frustumCulled = false;
  const motes = [];
  for (let i = 0; i < MOTE_N; i++) motes.push({ x: (rand() - 0.5) * MIST_R * 1.8, z: (rand() - 0.5) * MIST_R * 1.8, y: 0.5 + rand() * 2.2, p: rand() * 6 });
  const moteM4 = new THREE.Matrix4();
  group.add(moteMesh);

  // ---------- 造景：到處都是可愛的蘑菇、野花、小樹叢（不能採；能採的地上有發光的圈圈） ----------
  const spotList = GATHER_SPOTS.filter((p) => p.room === 'mist_forest');
  for (let i = 0, tries = 0; i < 46 && tries < 900; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 2.4 + rand() * (MIST_R - 3);
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (spotList.some((p) => Math.hypot(p.x - x, p.z - z) < 1.5) || (Math.abs(x) < 1.3 && z > 4) || colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.6)) continue;
    const k = Math.floor(i / 5);
    field.add([['shroom_pink', 'shroom_gold', 'shroom_choco'][k % 3], ['posy_white', 'posy_pink', 'posy_blue'][k % 3], ['bush_blue', 'bush_red', 'bush_orange', 'bush_flower'][k % 4], ['shroom_choco', 'shroom_pink', 'shroom_gold'][k % 3], ['posy_blue', 'posy_white', 'posy_pink'][k % 3]][i % 5], x, z, rand() * Math.PI * 2, 0.85 + rand() * 0.5);
    i++;
  }
  // 蕨類小草叢
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * (MIST_R - 2.5);
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    if (spotList.some((p) => Math.hypot(p.x - x, p.z - z) < 0.95) || (Math.abs(x) < 1.15 && z > 3)) continue; // 不擋採集點、小路
    field.add(['fern', 'grass', 'grass', 'clover'][i % 4], x, z, rand() * Math.PI * 2, 0.9 + rand() * 0.5);
  }

  // ---------- 採集點（每個人各自的） ----------
  const gather = createGatherLayer(group, 'mist_forest', rand);

  // ✨ 找金松果：迷霧森林也會冒（作者 11/28）
  const mini = buildMiniLayer();
  group.add(mini.group);

  // 🧭 12/20 迷霧迷宮入口（最裡面的木拱門）：週六、週日才開，其他天掛「週末才開」
  const mazeArch = new THREE.Group();
  const archWood = lowpoly(0x6a4a30);
  for (const sx of [-1.3, 1.3]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 3.2, 8), archWood);
    post.position.set(sx, 1.6, 0);
    mazeArch.add(post);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 0.32), archWood);
  archBeam.position.y = 3.2;
  const vine = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 6, 20, Math.PI), lowpoly(0x3f6b3a));
  vine.position.y = 2.9;
  const archGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.25, depthWrite: false }));
  archGlow.position.y = 1.45;
  mazeArch.add(archBeam, vine, archGlow);
  mazeArch.position.set(0, 0, -MIST_R + 0.4);
  group.add(mazeArch);
  const mazeSign = makeSign(t('🧭 迷霧迷宮'), { height: 0.3 });
  mazeSign.position.set(0, 3.8, -MIST_R + 0.4);
  group.add(mazeSign);
  const closedSign = makeSign(t('🔒 週末才開'), { height: 0.22, bg: 'rgba(60, 30, 20, 0.8)' });
  closedSign.position.set(0, 1.7, -MIST_R + 0.6);
  group.add(closedSign);
  let lastClosedTip = 0;

  // 🌫️🔦 2/22 起：淡淡的霧＋晚上照蟲
  const foggy = lampOpen();
  const mist = foggy ? createMistFog({ lite }) : null;
  if (mist) group.add(mist.group);
  const inner = trees.filter((tr) => tr.inner);
  if (foggy && LAMP_TREES.some(([x, z], i) => Math.hypot(x - inner[i]?.x, z - inner[i]?.z) > 0.02 || !inner[i])) console.error('❌ 照蟲的樹跟森林的樹對不上（game/lampBugs.js LAMP_TREES）');
  const lampBugs = foggy ? createLampBugLayer(group, { lite }) : null;

  const resolveCollision = makeResolver(colliders, { type: 'circle', r: MIST_R });

  return {
    id: 'mist_forest',
    label: t('🍄 迷霧森林'),
    group,
    fog: new THREE.FogExp2(foggy ? FOG_COLOR : MIST_COLOR, foggy ? FOG_DENSITY : 0.045),
    background: new THREE.Color(foggy ? FOG_COLOR : MIST_COLOR),
    outdoor: true,
    foggySky: foggy,
    occluders,
    entrances: [
      { to: 'forest_main', x: 0, z: MIST_R - 0.4, r: 0.8, label: t('回到營火') },
      { to: 'maze', x: 0, z: -MIST_R + 0.6, r: 0.9, label: t('🧭 迷霧迷宮'), closed: () => !mazeOpen() },
    ],
    returnSpawn: { maze: { x: 0, z: -MIST_R + 2.6, ry: 0, camYaw: 0, camPitch: 0.4 } },
    spawn: { x: 0, z: MIST_R - 2.4, ry: Math.PI, camYaw: 0, camPitch: 0.42 },
    cameraDistance: 6,
    audio: { fire: 0, wind: 0.7, ambient: 1, water: 0, music: 0.45, song: 0 },
    resolveCollision,
    gather,
    mini,
    lampBugs,
    fruitTrees,
    onHide() {
      fruitTrees?.clear();
      this.onLeaveLamp?.();
    },

    onAction(name, actions) {
      if (actions.state !== 'free') return false;
      if (name === 'roast') {
        actions.hud.toast(t('森林裡不能生火，回營火再烤棉花糖吧 🔥'));
        return true;
      }
      if (name === 'interact') {
        const bug = lampBugs?.near(actions.player.position);
        if (bug) return actions.onLampCatch?.(bug), true;
        if (gather.tryPick(actions)) return true;
        const tree = lampBugs?.torchOn ? -1 : (fruitTrees?.near(actions.player.position) ?? -1); // 🔦 開燈時先照蟲，不會按錯
        if (tree >= 0 && !fruitTrees.isDone(tree) && !fruitTrees.drops.length) return actions.onShakeTree?.(tree), true;
        if (gather.tryCatch(actions)) return true;
        if (lampBugs?.canTorch) return actions.onLampTorch?.(), true;
        actions.hud.toast(t('走到發光圈圈按 E 採摘 🧺　蟲蟲用捕蟲網 🦋'));
        return true;
      }
      return false;
    },

    prompt(actions) {
      const p = actions.player.position;
      if (lampBugs?.near(p)) return lampBugs.prompt(p);
      const tree = lampBugs?.torchOn ? null : fruitTrees?.prompt(p);
      if (tree && !gather.spotNear(actions)) return tree;
      return gather.prompt(actions) ?? lampBugs?.prompt(p);
    },

    /** 手機的互動按鈕：採集點旁邊變「採摘」、蟲蟲在旁邊變「捕捉」 */
    interactHint(actions) {
      if (lampBugs?.near(actions.player.position)) return ['🦋', t('捕捉')];
      if (gather.spotNear(actions)) return ['🧺', t('採摘')];
      const tree = lampBugs?.torchOn ? -1 : (fruitTrees?.near(actions.player.position) ?? -1);
      if (tree >= 0 && !fruitTrees.isDone(tree) && !fruitTrees.drops.length) return ['🌳', t('搖一搖')];
      if (gather.bugNear(actions)) return ['🦋', t('捕捉')];
      return lampBugs?.canTorch ? ['🔦', lampBugs.torchOn ? t('關燈') : t('開燈')] : null;
    },

    update(dt, time, _camera, actions) {
      if (field.at.size) field.step(group); // 🌲 第一次進來才做佈景，一張畫面一種
      snowfall.update(dt, time, _camera?.position);
      // 🧭 迷宮拱門：開的時候發淡淡藍光；關著走近跳一次提示
      const open = mazeOpen();
      archGlow.visible = open;
      closedSign.visible = !open;
      const pp = actions?.player?.position;
      if (!open && pp && Math.hypot(pp.x, pp.z + MIST_R - 0.6) < 1.6 && time - lastClosedTip > 8) {
        lastClosedTip = time;
        actions.hud?.toast(t('🧭 迷霧迷宮週六、週日才開，週末再來吧！'));
      }
      xmasDeco.update(dt, time);
      season.update(dt, time, _camera?.position);
      for (let i = 0; i < MOTE_N; i++) {
        const u = motes[i];
        moteM4.makeTranslation(u.x + Math.sin(time * 0.3 + u.p) * 0.6, u.y + Math.sin(time * 0.7 + u.p) * 0.25, u.z + Math.cos(time * 0.25 + u.p) * 0.6);
        moteMesh.setMatrixAt(i, moteM4);
      }
      moteMesh.instanceMatrix.needsUpdate = true;
      const night = gather.night;
      moteMat.color.setHex(night ? 0xd8ff7a : 0xe8f4ff);
      moteMat.opacity = night ? 0.6 + Math.sin(time * 2) * 0.3 : 0.4;
      gather.update(dt, time, actions);
      mist?.update(time, night);
      if (lampBugs) (lampBugs.running = !!this.lampRunning?.()), lampBugs.update(dt, time, actions?.player);
      fruitTrees?.update(dt, time, actions?.player?.position, _camera?.position);
      mini.update(dt, time);
    },
  };
}
