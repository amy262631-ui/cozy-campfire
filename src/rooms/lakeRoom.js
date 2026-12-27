import * as THREE from 'three';
import { makeResolver, makeSign, lowpoly, shadowAll } from './shared.js';
import { createLakeGlow } from './lakeGlow.js';
import { seededRandom } from '../scene/textures.js';
import { createGatherLayer } from './gatherLayer.js';
import { createCageLayer } from './cageLayer.js';
import { createNightWaterLayer } from './nightWaterLayer.js';
import { wadeOn, bedY, wadeY, WADE_AREA, LAKE_HALF, createWadeFx } from './lakeWade.js';
import { createTidalLayer, tidePrompt } from './tidalLayer.js'; // 🦪 12/25 潮間帶
import { createShrimpPondLayer } from './shrimpPondLayer.js';
import { createOctoLayer } from './octoLayer.js';
import { buildSeasonDecor } from './seasonDecor.js';
import { shrimpOpen, POND } from '../game/shrimpPond.js';
import { pickHint, pickPrompt, createTrashLayer } from './trashLayer.js';
import { FOG_COLOR } from '../scene/World.js';
import { createFishMesh, disposeFishMesh, fishScale } from '../fishing/fishModel.js';
import { rollFish, rollSize } from '../fishing/fishData.js';
import { t } from '../i18n/i18n.js';
import { buildSnowfall, buildXmasExtras } from './xmasDecor.js';
import { createBoatLayer } from './boatLayer.js';
import { createBoatRaceLayer } from './boatRaceLayer.js';
import { BOAT_FROM, BOATS, DOCK_END, DOCK_HALF } from '../game/boats.js';
import { isOpen } from '../game/dailySpecial.js';

export const LAKE_WATER_Y = -0.35;

const WATER_Y = -0.35;
const MOON_DIR = new THREE.Vector3(-0.5, 0.75, -0.45).normalize(); // 與森林同一顆月亮

function createWater() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoon: { value: MOON_DIR },
      uDeep: { value: new THREE.Color(0x0a1626) },
      uSky: { value: new THREE.Color(0x1d3150) },
      uFog: { value: new THREE.Color(FOG_COLOR) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMoon;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uFog;
      varying vec3 vWorld;

      float wave(vec2 p, vec2 dir, float freq, float speed) {
        return sin(dot(p, dir) * freq + uTime * speed);
      }

      void main() {
        vec2 p = vWorld.xz;
        // 幾組小波浪疊加成法線擾動
        vec2 g = vec2(0.0);
        g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 1.3 + uTime * 0.9) * 0.05;
        g += vec2(-0.5, 0.9) * cos(dot(p, vec2(-0.5, 0.9)) * 2.1 + uTime * 1.3) * 0.035;
        g += vec2(0.3, -1.0) * cos(dot(p, vec2(0.3, -1.0)) * 3.7 + uTime * 1.9) * 0.02;
        g += vec2(1.0, 0.1) * cos(dot(p, vec2(1.0, 0.1)) * 6.3 + uTime * 2.6) * 0.012;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

        vec3 viewDir = normalize(cameraPosition - vWorld);
        vec3 refl = reflect(-viewDir, n);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        vec3 col = mix(uDeep, uSky, clamp(fresnel * 1.4, 0.0, 1.0));

        // 月光倒影：一條碎碎閃爍的光帶
        float m = max(dot(refl, uMoon), 0.0);
        col += vec3(1.0, 0.96, 0.85) * (pow(m, 260.0) * 2.2 + pow(m, 40.0) * 0.18);

        // 手動距離霧
        float dist = length(cameraPosition - vWorld);
        float fog = 1.0 - exp(-pow(dist * 0.032, 2.0));
        col = mix(col, uFog, fog);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(140, 140, 1, 1), mat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_Y, -50);
  return water;
}

/**
 * 湖畔釣魚碼頭（lake_dock）：岸邊草地、木頭碼頭、有月光倒影的湖面。
 * 碼頭上、岸邊靠水的地方都能按 F 坐下釣魚（釣魚流程見 fishing/FishingGame.js）。
 * 湖面上有魚影游來游去，偶爾有魚跳出水面。
 */
export function createLakeRoom() {
  const group = new THREE.Group();
  // 🎣 作者 12/12「不要讓雪穿透鐵皮」：釣蝦場棚子底下不下雪、不飄楓葉（棚子比池子各邊大 0.45，高 2.1）
  const PONDROOF = [{ x0: POND.x - POND.w / 2 - 0.45, x1: POND.x + POND.w / 2 + 0.45, z0: POND.z - POND.d / 2 - 0.45, z1: POND.z + POND.d / 2 + 0.45, y: 2.1, on: shrimpOpen }];
  const snowfall = buildSnowfall(undefined, PONDROOF); // 🌨️ 聖誕期間飄雪（作者 11/16）
  group.add(snowfall.obj);
  group.name = 'lake_dock';
  const rand = seededRandom(31);
  const occluders = [];

  group.add(new THREE.HemisphereLight(0x5a74a8, 0x1f2a22, 1.4));
  const moon = new THREE.DirectionalLight(0xa9bfff, 1.0);
  moon.position.copy(MOON_DIR).multiplyScalar(30);
  group.add(moon);

  const water = createWater();
  group.add(water);

  // 岸邊草地（往後延伸、微微往上）
  const wade = wadeOn(); // 🌊 12/12 淺灘（12/18 開）：岸邊變成走得進去的淺水
  const shoreGeo = new THREE.PlaneGeometry(60, 26, 40, wade ? 32 : 16).toNonIndexed();
  shoreGeo.rotateX(-Math.PI / 2);
  const sp = shoreGeo.attributes.position;
  const colors = new Float32Array(sp.count * 3);
  const grassA = new THREE.Color(0x2c4a26);
  const grassB = new THREE.Color(0x3a5c2e);
  const sand = new THREE.Color(0x5e5240);
  const c = new THREE.Color();
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i) + 13; // 平面中心往後移
    sp.setZ(i, z);
    const y = Math.sin(x * 0.7 + z * 0.3) * 0.05 + Math.max(0, z - 10) * 0.18;
    sp.setY(i, wade ? (z < 1.6 ? bedY(z) : y) : z < 1.2 ? WATER_Y + 0.1 + (z - 0) * 0.25 : y);
  }
  for (let i = 0; i < sp.count; i += 3) {
    const z = (sp.getZ(i) + sp.getZ(i + 1) + sp.getZ(i + 2)) / 3;
    c.copy(grassA).lerp(grassB, rand());
    if (z < 2.2) c.lerp(sand, 0.7);
    for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3);
  }
  shoreGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shoreGeo.computeVertexNormals();
  const shore = new THREE.Mesh(shoreGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  shore.receiveShadow = true;
  group.add(shore);

  // 碼頭
  const plank = lowpoly(0x7a5637);
  const dock = new THREE.Group();
  const dockLen = 2.6 - DOCK_END;
  for (let i = 0; i < Math.floor(dockLen / 0.32); i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(DOCK_HALF * 2, 0.06, 0.28), i % 3 === 0 ? lowpoly(0x6e4c30) : plank);
    p.position.set((rand() - 0.5) * 0.04, 0, 2.5 - i * 0.32);
    p.rotation.y = (rand() - 0.5) * 0.03;
    dock.add(p);
  }
  for (let z = 2.2; z > DOCK_END; z -= 2) {
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.5, 6), lowpoly(0x5b3f28));
      post.position.set(side * (DOCK_HALF - 0.03), -0.5, z);
      dock.add(post);
    }
  }
  dock.position.y = -0.03;
  group.add(dock);

  // 🎄 作者 11/18：湖畔釣魚區也有聖誕風：碼頭兩邊一串小燈、岸邊幾棵小聖誕樹
  /** 🎣 作者 12/12「那邊太擠，清出樹木」：釣蝦場開了以後，岸上右後方那一塊不放石頭、小聖誕樹 */
  const pondClear = (x, z) => shrimpOpen() && x > 0.9 && x < 11.8 && z > 3.3 && z < 8.7; // 🦐 12/19 池子變大＋攤位搬到右邊
  const decoStrings = [-1, 1].map((side) => ({ x0: side * (DOCK_HALF + 0.05), z0: 2.5, x1: side * (DOCK_HALF + 0.05), z1: DOCK_END + 0.1, y: 0.07, n: 22 }));
  const decoSpots = [{ x: -2.4, z: 3.6, s: 1 }, { x: 2.6, z: 4.2, s: 0.9 }, { x: -4.6, z: 5.4, s: 1.1 }, { x: 4.8, z: 5.8, s: 1 }].filter((p) => !pondClear(p.x, p.z));
  const xmasDeco = buildXmasExtras({
    strings: decoStrings,
    trees: decoSpots,
    y: (x, z) => Math.sin(x * 0.7 + z * 0.3) * 0.05 + Math.max(0, z - 10) * 0.18,
  });
  group.add(xmasDeco.group);

  // 碼頭盡頭的提燈
  const lanterns = [];
  for (const [x, z] of [[-DOCK_HALF + 0.03, DOCK_END + 0.2], [DOCK_HALF - 0.03, 1.6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 6), lowpoly(0x4d3524));
    pole.position.set(x, 0.6, z);
    group.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), new THREE.MeshBasicMaterial({ color: 0xffcf86 }));
    lamp.position.set(x, 1.3, z);
    group.add(lamp);
    const light = new THREE.PointLight(0xffbe70, 3.2, 7, 1.6);
    light.position.set(x, 1.3, z);
    group.add(light);
    lanterns.push(light);
  }

  // 蘆葦、石頭、後方的樹
  const reedMat = lowpoly(0x5a6a3a);
  for (let i = 0; i < 60; i++) {
    const x = (rand() - 0.5) * 22;
    if (Math.abs(x) < 1.4) continue;
    const reed = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.8 + rand() * 0.7, 4), reedMat);
    reed.position.set(x, WATER_Y + 0.4, 0.4 + rand() * 1.4);
    reed.rotation.z = (rand() - 0.5) * 0.3;
    group.add(reed);
  }
  const rockMat = lowpoly(0x5f5d57);
  const colliders = [];
  for (let i = 0; i < 9; i++) {
    const x = (rand() < 0.5 ? -1 : 1) * (2.4 + rand() * 6);
    const z = 2.5 + rand() * 5;
    const s = 0.2 + rand() * 0.35;
    if (pondClear(x, z)) continue; // 🎣 1/15 釣蝦場那一塊清空（亂數照樣抽，其他石頭的位置不變）
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, s * 0.3, z);
    rock.castShadow = true;
    group.add(rock);
    if (s > 0.3) colliders.push({ x, z, r: s * 0.9 });
  }
  const trunkMat = lowpoly(0x3d2a1c);
  const pineMat = lowpoly(0x1f3b2a);
  for (let i = 0; i < 26; i++) {
    const x = (rand() - 0.5) * 40;
    const z = 9.5 + rand() * 12;
    const s = 0.9 + rand() * 0.8;
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 6), trunkMat);
    trunk.position.y = 0.8;
    tree.add(trunk);
    for (const [r, h, y] of [[1.35, 1.9, 1.3], [1.0, 1.6, 2.25], [0.68, 1.3, 3.1]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
      cone.position.y = y + h / 2;
      tree.add(cone);
    }
    tree.position.set(x, Math.max(0, z - 10) * 0.18, z);
    tree.scale.setScalar(s);
    group.add(tree);
  }

  // 🏖️ 12/18 海岸線延伸（左右 9 → 14）：新的兩段也有蘆葦；最外面用石頭＋矮樹叢圍起來，看起來是自然的盡頭（不用亂數，其他東西的位置不變）
  for (const side of [-1, 1]) {
    for (let k = 0; k < 14; k++) {
      const x = side * (11.2 + ((k * 37) % 29) / 10); // 11.2～14
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.9 + ((k * 13) % 7) / 10, 4), reedMat);
      reed.position.set(x, WATER_Y + 0.4, 0.4 + ((k * 23) % 14) / 10);
      reed.rotation.z = (((k * 17) % 7) - 3) * 0.05;
      group.add(reed);
    }
    const bushMat = lowpoly(0x2e4a2a);
    for (let k = 0; k < 7; k++) {
      const z = 0.6 + k * 1.25;
      const x = side * (LAKE_HALF + 0.55 + (k % 2) * 0.25);
      const big = k % 3 === 0;
      const m = new THREE.Mesh(big ? new THREE.DodecahedronGeometry(0.55, 0) : new THREE.IcosahedronGeometry(0.6, 0), big ? rockMat : bushMat);
      m.position.set(x, big ? 0.15 : 0.3 + Math.max(0, z - 10) * 0.18, z);
      m.scale.set(1, big ? 0.7 : 0.8, 1.2);
      m.castShadow = true;
      group.add(m);
    }
  }

  // 🍁 作者 12/12「碼頭楓樹要考慮釣蝦池位置」：燈籠柱、楓樹、落葉一律不進釣蝦場（含樹冠 1.3 公尺），原本在那塊的兩棵挪到左岸和右邊更外面
  const inPond = (x, z, m = 0) => x > 0.9 - m && x < 11.8 + m && z > 3.3 - m && z < 8.7 + m; // 🦐 12/19 池子變大＋攤位搬到右邊
  const SEASON_SPOTS = [{ x: -2.4, z: 3.6, s: 1 }, { x: -4.6, z: 5.4, s: 1.1 }, { x: -7.2, z: 6.6, s: 1.1 }, { x: -6.2, z: 3.3, s: 0.9 }, { x: -3.2, z: 7.6, s: 1 }, { x: 11.4, z: 4.4, s: 0.9 }].filter((p) => !inPond(p.x, p.z, 1.3));
  // 🧧🍁 作者 12/12：1/1～元宵 碼頭兩邊換成一串紅燈籠、聖誕樹的位置放燈籠柱；元宵後楓樹、落葉、飄楓葉、松樹變紅橘色
  const season = buildSeasonDecor({
    spots: SEASON_SPOTS,
    strings: decoStrings,
    recolor: [{ mat: pineMat, color: 0xa8481e }],
    y: (x, z) => Math.sin(x * 0.7 + z * 0.3) * 0.05 + Math.max(0, z - 10) * 0.18,
    leafArea: (rnd) => {
      const x = (rnd() - 0.5) * 18;
      const z = 1.9 + rnd() * 6.5;
      return Math.abs(x) < DOCK_HALF + 0.25 || inPond(x, z, 0.3) ? null : { x, z };
    },
    shelters: PONDROOF,
    seed: 31,
  });
  group.add(season.group);

  const sign = makeSign(t('🌲 回到營火'), { height: 0.24 });
  sign.position.set(0, 1.6, 7.9);
  group.add(sign);
  const fishSign = makeSign(t('🎣 碼頭和岸邊都能釣魚'), { height: 0.2 });
  fishSign.position.set(2.2, 1.5, 2.6);
  group.add(fishSign);

  // ⛵ 租船（作者 11/19，11/27 開）：碼頭右邊岸上的看板，旁邊停一艘小木船當招牌
  const BOAT_SIGN = { x: 1.9, z: 2.3 }; // 伺服器 server/index.js 一樣
  const boatSign = makeSign(t('⛵ 租船・E'), { height: 0.22 });
  boatSign.position.set(BOAT_SIGN.x - 0.1, 1.05, BOAT_SIGN.z + 0.35);
  const boatSignPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 6), lowpoly(0x5b3f28));
  boatSignPost.position.set(BOAT_SIGN.x - 0.1, 0.5, BOAT_SIGN.z + 0.38);
  const boatSignGroup = new THREE.Group();
  boatSignGroup.add(boatSign, boatSignPost);
  boatSignGroup.visible = false;
  group.add(boatSignGroup);
  fishSign.position.x = 3.6; // 釣魚看板往右挪一點，讓出位置
  const boats = createBoatLayer(group, WATER_Y);
  const boatRace = createBoatRaceLayer(group, WATER_Y); // 🚣 划船競速的浮標、終點線（11/28）
  const boatOpen = () => isOpen({ from: BOAT_FROM });
  const nearBoatSign = (p) => boatOpen() && Math.hypot(p.x - BOAT_SIGN.x, p.z - BOAT_SIGN.z) < 1.6;

  // ---------- 熱鬧的湖面：水下魚影＋跳出水面的魚 ----------
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x02060c, transparent: true, opacity: 0.4, depthWrite: false });
  const shadows = Array.from({ length: 11 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), shadowMat);
    m.rotation.x = -Math.PI / 2;
    const s = 0.5 + rand() * 0.9;
    m.scale.set(s, s * 0.38, 1);
    group.add(m);
    return { m, cx: (rand() - 0.5) * 16, cz: -2 - rand() * 12, r: 1 + rand() * 2.5, speed: (0.15 + rand() * 0.25) * (rand() < 0.5 ? -1 : 1), a: rand() * 6.28 };
  });
  const jumpers = [];
  let nextJump = 2;
  const splashRings = Array.from({ length: 4 }, () => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.16, 24), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    group.add(r);
    return { r, t: 1 };
  });
  const splash = (x, z) => {
    const s = splashRings.find((q) => q.t >= 1) ?? splashRings[0];
    s.t = 0;
    s.r.position.set(x, WATER_Y + 0.012, z);
  };

  shadowAll(dock);
  // ---------- 🐚 岸邊的石頭、貝殼（走近自動撿，每個人各自的） ----------
  const gather = createGatherLayer(group, 'lake_dock', seededRandom(2026));
  const cages = createCageLayer(group, WATER_Y); // 🪤 12/11 水底籠子
  cages.blocked = (p) => boatOpen() && !!boats.boardable(p); // ⛵ 有船可以坐時，籠子讓給上船
  const nightWater = createNightWaterLayer(group, WATER_Y); // 🔦 12/11 夜間照水（12/25 開）
  const octo = createOctoLayer(group, WATER_Y); // 🐙🦑 12/12 湖中間的章魚壺、晚上的集魚燈光（1/8 開）
  /** 🔦 旁邊有螃蟹水母、又比垃圾和採集點近 → 先撈牠（作者 12/11「不要跟垃圾混在一起」：按 E 撈最近的那個） */
  /** 🔦 手電筒還沒開、伸手範圍裡有東西（又比垃圾、採集點近） */
  const darkFirst = (actions) => {
    if (nightWater.torchOn) return null;
    const p = actions.player.position;
    const o = nightWater.nearDark(p);
    if (!o) return null;
    const d = Math.hypot(p.x - o.obj.position.x, p.z - o.obj.position.z);
    const tb = trash.near(p);
    const gs = gather.spotNear(actions);
    return (tb && Math.hypot(p.x - tb.x, p.z - tb.z) < d) || (gs && Math.hypot(p.x - gs.x, p.z - gs.z) < d) ? null : o;
  };
  const torchToggle = (actions, v) => {
    const on = nightWater.toggleTorch(v);
    actions.onTorch?.(on);
    return true;
  };
  /** 🪨 12/24：腳邊就有石頭、貝殼（0.95 步內）→ 先撿，不要被工具箱、釣蝦椅搶走 */
  const pickFirst = (actions) => {
    const p = actions.player.position;
    const gs = gather.spotNear(actions);
    return !!gs && gs.type !== 'clam' && Math.hypot(p.x - gs.x, p.z - gs.z) < 0.95;
  };
  const nwFirst = (actions) => {
    const p = actions.player.position;
    const nw = nightWater.near(p);
    if (!nw) return null;
    const d = Math.hypot(p.x - nw.obj.position.x, p.z - nw.obj.position.z);
    const tb = trash.near(p);
    const gs = gather.spotNear(actions);
    return (tb && Math.hypot(p.x - tb.x, p.z - tb.z) < d) || (gs && Math.hypot(p.x - gs.x, p.z - gs.z) < d) ? null : nw;
  };
  const trash = createTrashLayer(group);
  // 🎣 1/15 釣蝦場（岸上右後方；擋路的圓先加進去）
  const shrimpPond = createShrimpPondLayer(group);
  if (shrimpPond) colliders.push(...shrimpPond.colliders), occluders.push(...shrimpPond.occluders);
  // 可活動區域：岸邊（矩形）＋碼頭（細長矩形）
  const tidal = createTidalLayer(group, WATER_Y); // 🦪 12/25 潮間帶：退水時露出濕沙（可以走的範圍跟著變）
  const landResolve = makeResolver(colliders, [
    tidal.area, // 🦪 退水時往湖裡多一塊
    { type: 'rect', minX: -LAKE_HALF, maxX: LAKE_HALF, minZ: 1.6, maxZ: 8.6 }, // 🏖️ 12/18 作者「海岸線太短」：左右 9 → 14
    { type: 'rect', minX: 0.03 - DOCK_HALF, maxX: DOCK_HALF - 0.03, minZ: DOCK_END, maxZ: 2.6 },
    ...(wade ? [WADE_AREA] : []), // 🌊 淺灘
  ]);
  const wadeFx = wade ? createWadeFx(group, WATER_Y) : null;
  const lakeGlow = createLakeGlow(group, WATER_Y); // 🌊 12/19 放生的水母光點
  const _wl = [];
  const _wp = []; // 水花用的小物件池（每幀不 new）
  const wp = (i, id, x, z, y) => Object.assign((_wp[i] ??= {}), { id, x, z, y });

  /**
   * 這個位置能不能釣魚？可以的話回傳面向水面的方向。
   *   碼頭盡頭 → 面向湖心；碼頭中段 → 面向比較近的那一側；岸邊靠水 → 面向湖
   */
  function fishingSpot(pos) {
    const onDock = Math.abs(pos.x) <= DOCK_HALF + 0.05 && pos.z <= 1.0 && pos.z >= DOCK_END - 0.1;
    if (onDock) {
      if (pos.z < DOCK_END + 1.6) return { dir: [0, -1], face: Math.PI };
      const pull = Math.max(1, DOCK_HALF + 0.3 - Math.abs(pos.x)); // 拉上來的魚停在棧板外面的水裡，不會鑽進木板下
      return pos.x >= 0 ? { dir: [1, 0], face: Math.PI / 2, pull } : { dir: [-1, 0], face: -Math.PI / 2, pull };
    }
    if (wade && wadeY(pos.x, pos.z) < WATER_Y - 0.02) return null; // 🌊 站在水裡不能坐下釣魚（岸邊沙坡上可以）
    if (pos.z <= 2.9 && Math.abs(pos.x) > DOCK_HALF + 0.15) return { dir: [0, -1], face: Math.PI };
    return null;
  }

  return {
    lakeGlow,
    id: 'lake_dock',
    label: t('🎣 湖畔碼頭'),
    group,
    fog: new THREE.FogExp2(FOG_COLOR, 0.03),
    background: new THREE.Color(FOG_COLOR),
    outdoor: true,
    occluders,
    entrances: [{ to: 'forest_main', x: 0, z: 8.3, r: 0.8, label: t('回到營火') }],
    spawn: { x: 0, z: 6.0, ry: Math.PI },
    /** 每日任務「湖邊釣魚」的指引位置：碼頭盡頭 */
    dockEnd: { x: 0, z: DOCK_END + 0.8 },
    cameraDistance: 6,
    audio: { fire: 0, wind: 0.6, ambient: 0.8, water: 1, music: 0.45, song: 7 },
    /** ⛵ 坐在船上：main.js 設 { owner, ry() }；船主的位置交給 boats.steer（湖面上、碰到別的船推開） */
    boat: null,
    boats,
    boatRace,
    resolveCollision(pos, r) {
      if (this.boat) {
        if (this.boat.owner) boats.steer(pos, this.boat.ry());
        return;
      }
      landResolve(pos, r);
      if (wade) pos.y = wadeY(pos.x, pos.z); // 🌊 走進淺灘：跟著湖底往下沉，水淹到小腿
      const fy = tidal.flatAt(pos.x, pos.z); // 🦪 退水：站在濕沙上
      if (fy != null && fy > pos.y) pos.y = fy;
    },
    /** 🌊 別人的角色高度（main 的 setRemoteHeight 用） */
    heightAt: wade ? (x, z) => Math.max(wadeY(x, z), tidal.flatAt(x, z) ?? -9) : undefined,
    remotes: null, // main 給：別人在水裡走也有水花
    fishSpot: null, // 坐下時記錄（ActionStateMachine 用來固定位置與面向）
    fishing: null, // 由 main.js 放入 FishingGame

    onAction(name, actions) {
      const fishingNow = actions.state === 'fish';
      if (fishingNow && name === 'roast') {
        this.fishing?.press(); // F＝拉竿（浮標還沒沉就拉會嚇跑魚）
        return true;
      }
      if (fishingNow && name === 'interact') {
        actions.stop(); // E＝收竿
        return true;
      }
      if (actions.state === 'octo') return actions.onOctoKey?.(name) ?? true; // 🐙🦑 正在拉章魚／夜釣：F＝拉、E＝放手（ui/OctopusGame.js）
      if (this.boat && actions.state === 'free') {
        // 🚣 比賽船：專心划，不能釣魚
        if (this.boat.race && name === 'roast') return true;
        // 🐙 章魚壺旁邊、🦑 集魚燈光裡：F 先拉章魚／夜釣
        const oc = name === 'roast' && this.octoAt(actions.player.position);
        if (oc && (oc.squid != null || oc.st !== 0)) return actions.onOcto?.(oc), true; // 壺空的：照常甩竿
        // ⛵ 在船上：F 甩竿（在哪裡都能釣）、E 下船
        if (name === 'roast') {
          // 往船的旁邊甩（左邊座位往左、其他往右），浮標才不會掉在船裡
          const p = actions.player.position;
          const m = boats.mine();
          const k = BOATS[m?.d.k] ?? BOATS.row;
          const ry = m ? boats.center(m.id).ry : actions.player.rotationY;
          const side = (k.seats[m?.seat ?? 0]?.[0] ?? 0) < 0 ? -1 : 1;
          const dir = [Math.cos(ry) * side, -Math.sin(ry) * side];
          const reach = k.r * 0.8 + 1.4;
          this.fishSpot = { x: p.x, z: p.z, face: Math.atan2(dir[0], dir[1]) };
          actions.start('fish');
          this.fishing?.start(actions, { x: p.x, z: p.z, dir, group, waterY: WATER_Y, place: 'lake', boat: true, reach: [reach, reach + 1.6], side: 1.6, follow: () => {
            const mm = boats.mine();
            const pp = actions.player.position;
            return mm ? { x: pp.x, z: pp.z, ry: boats.center(mm.id)?.ry ?? 0 } : null;
          } });
          return true;
        }
        if (name === 'interact') {
          actions.onBoatLeave?.();
          return true;
        }
        return name === 'blanket'; // 船上不裹毯子
      }
      if (actions.state !== 'free') return false;
      if (name === 'roast') {
        const p = actions.player.position;
        const spot = fishingSpot(p);
        if (!spot) {
          actions.hud.toast(t('走到水邊或碼頭上再釣魚 🎣'));
          return true;
        }
        this.fishSpot = { x: p.x, z: p.z, face: spot.face };
        actions.start('fish');
        this.fishing?.start(actions, { x: p.x, z: p.z, dir: spot.dir, pull: spot.pull, group, waterY: WATER_Y, place: 'lake' });
        return true;
      }
      // 🗑️ 作者 11/27：租船看板旁邊的垃圾撿不到（一直跳租船）→ 旁邊有垃圾、可以撿的石頭貝殼，先撿
      if (name === 'interact') {
        const sk = !pickFirst(actions) && shrimpPond?.near(actions.player.position);
        if (sk) {
          actions.onShrimp?.(sk); // 🎣 餌料攤、告示牌、烤蝦爐、池邊（ui/ShrimpGame.js）
          return true;
        }
        const nw0 = nwFirst(actions);
        if (nw0) {
          actions.onNightCatch?.(nw0);
          return true;
        }
        if (darkFirst(actions)) return torchToggle(actions, true); // 🔦 附近有東西但還沒照到 → 先打開手電筒
        const td = tidal.near(actions.player.position); // 🦪 潮間帶
        const tide = () => ((td.done ? actions.hud.toast(tidePrompt(td)) : actions.onTide?.(td)), true);
        if (td && !td.later && !(td.k === 'shop' && pickFirst(actions))) return tide();
        const tb = trash.near(actions.player.position);
        if (tb) {
          actions.onTrash?.(tb);
          return true;
        }
        if (gather.spotNear(actions) && gather.tryPick(actions)) return true;
        const nw = nightWater.near(actions.player.position);
        if (nw) {
          actions.onNightCatch?.(nw);
          return true;
        }
        const cs = cages.near(actions.player.position);
        if (cs != null) {
          actions.onCage?.(cs);
          return true;
        }
        if (td) return tide(); // 🦪 做過的、撿滿的：旁邊沒有別的東西才說
      }
      if (name === 'interact' && nearBoatSign(actions.player.position)) {
        actions.onBoatSign?.();
        return true;
      }
      if (name === 'interact' && boatOpen()) {
        const b = boats.boardable(actions.player.position);
        if (b) {
          actions.onBoatJoin?.(b);
          return true;
        }
      }
      if (name === 'interact') {
        const tb = trash.near(actions.player.position);
        if (tb) {
          actions.onTrash?.(tb);
          return true;
        }
        if (gather.tryPick(actions)) return true;
        if (nightWater.canTorch) return torchToggle(actions); // 🔦 晚上：E 開關手電筒
        actions.hud.toast(t('水邊按 F 釣魚 🎣　發光的石頭、貝殼按 E 撿 🐚'));
        return true;
      }
      return false;
    },

    gather,
    trash,
    cages,
    nightWater,
    tidal, // 🦪 12/25 潮間帶
    shrimpPond,
    shrimpSpot: null, // 🎣 坐在池邊的位置（ui/ShrimpGame.js 設）
    octo,
    /** 🐙🦑 船上：旁邊的章魚壺（{ pot, st }，壺空的時候 F 照常釣魚）或集魚燈光（{ squid: k }）；比賽船不行 */
    octoAt(pos) {
      if (!this.boat || this.boat.race) return null;
      const p = octo.near(pos);
      if (p) return { pot: p.i, st: p.st };
      const k = octo.nearSchool(pos);
      return k != null ? { squid: k } : null;
    },

    prompt(actions) {
      if (this.boat?.race) return t('🚣 划船競速中：依序繞浮標　<kbd>E</kbd> 下船（放棄）');
      const oc = this.boat && this.octoAt(actions.player.position);
      if (oc) return oc.pot != null ? (oc.st === 2 ? t('🐙 有人正在拉這個章魚壺　<kbd>E</kbd> 下船') : oc.st === 1 ? t('<kbd>F</kbd> 🐙 拉章魚壺　<kbd>E</kbd> 下船') : t('🐙 壺裡空空的，晚點再來　<kbd>F</kbd> 🎣 甩竿　<kbd>E</kbd> 下船')) : t('<kbd>F</kbd> 🦑 夜釣小管　<kbd>E</kbd> 下船');
      if (this.boat) return t('<kbd>F</kbd> 🎣 甩竿釣魚　<kbd>E</kbd> 下船');
      if (!pickFirst(actions) && shrimpPond?.near(actions.player.position)) return shrimpPond.prompt(actions.player.position);
      if (nwFirst(actions)) return nightWater.prompt(actions.player.position);
      if (darkFirst(actions)) return t('<kbd>E</kbd> 🔦 打開手電筒（那邊好像有東西）');
      const td = tidal.near(actions.player.position);
      if (td && !td.later && !(td.k === 'shop' && pickFirst(actions))) return tidePrompt(td, tidal.info?.tl); // 🦪 潮間帶
      if (trash.near(actions.player.position)) return pickPrompt(trash.near(actions.player.position).item);
      if (gather.spotNear(actions)) return gather.prompt(actions);
      if (nightWater.near(actions.player.position)) return nightWater.prompt(actions.player.position);
      if (cages.near(actions.player.position) != null) return cages.prompt(actions.player.position);
      if (td) return tidePrompt(td, tidal.info?.tl);
      if (nearBoatSign(actions.player.position)) return t('<kbd>E</kbd> ⛵ 租船');
      if (boatOpen()) {
        const b = boats.boardable(actions.player.position);
        if (b) return t('<kbd>E</kbd> ⛵ 坐上 {name} 的船', { name: b.on });
      }
      if (trash.near(actions.player.position)) return pickPrompt(trash.near(actions.player.position).item);
      const fp = fishingSpot(actions.player.position) ? t('<kbd>F</kbd> 坐下釣魚') : null;
      const tp = nightWater.canTorch ? (nightWater.torchOn ? t('<kbd>E</kbd> 🔦 關掉手電筒') : t('<kbd>E</kbd> 🔦 打開手電筒')) : null;
      return gather.prompt(actions) ?? ([tp, fp].filter(Boolean).join('　') || null);
    },

    /** 手機的互動按鈕：岸邊的石頭、貝殼旁邊變「撿起來」 */
    interactHint(actions) {
      if (this.boat) return ['⛵', t('下船')];
      if (!pickFirst(actions) && shrimpPond?.near(actions.player.position)) return shrimpPond.hint(actions.player.position);
      if (nwFirst(actions)) return [nwFirst(actions).type === 'crab' ? '🦀' : '🪼', t('撈起來')];
      if (darkFirst(actions)) return ['🔦', t('開燈')];
      const td = tidal.near(actions.player.position);
      const tdHint = td && (td.k === 'shop' ? ['🧰', t('工具')] : td.k === 'oyster' ? ['🔪', t('撬牡蠣')] : td.k === 'dig' ? ['⛏️', t('挖貝')] : ['🪨', t('翻石頭')]); // 🦪 潮間帶
      if (td && !td.later && !(td.k === 'shop' && pickFirst(actions))) return tdHint;
      if (trash.near(actions.player.position)) return pickHint(trash.near(actions.player.position).item);
      if (gather.spotNear(actions)) return ['🧺', t('撿起來')];
      if (nightWater.near(actions.player.position)) return [nightWater.near(actions.player.position).type === 'crab' ? '🦀' : '🪼', t('撈起來')];
      if (cages.near(actions.player.position) != null) return ['🪤', t('籠子')];
      if (td) return tdHint;
      if (nearBoatSign(actions.player.position)) return ['⛵', t('租船')];
      if (boatOpen() && boats.boardable(actions.player.position)) return ['⛵', t('上船')];
      if (trash.near(actions.player.position)) return pickHint(trash.near(actions.player.position).item);
      return gather.spotNear(actions) ? ['🧺', t('撿起來')] : nightWater.canTorch ? ['🔦', nightWater.torchOn ? t('關燈') : t('開燈')] : null;
    },

    /** 手機的 F 按鈕：舉魚時變成「繼續」 */
    roastHint(actions) {
      if (actions.state === 'fish') return this.fishing?.phase === 'show' ? ['🎣', t('繼續')] : ['🎣', t('拉竿')];
      if (this.boat?.race) return false; // 🚣 比賽中不能釣：F 按鈕變淡
      if (actions.state === 'octo') return false; // 🐙🦑 用面板上的大按鈕
      const oc = this.boat && actions.state === 'free' && this.octoAt(actions.player.position);
      if (oc && (oc.pot == null || oc.st === 1)) return oc.pot != null ? ['🐙', t('拉章魚')] : ['🦑', t('夜釣')];
      if (this.boat && actions.state === 'free') return ['🎣', t('釣魚')];
      return null;
    },

    /** 由 RoomManager 每幀呼叫 */
    update(dt, t, _camera, actions) {
      lakeGlow.update(t);
      snowfall.update(dt, t, _camera?.position);
      season.update(dt, t, _camera?.position, actions?.state === 'shrimp');
      octo.update(dt, t, actions?.player?.position);
      xmasDeco.update(dt, t);
      water.material.uniforms.uTime.value = t;
      boats.update(dt, t);
      boatRace.update(dt, t);
      if ((this._bsT = (this._bsT ?? 0) - dt) <= 0) {
        this._bsT = 5;
        boatSignGroup.visible = boatOpen();
      }
      gather.update(dt, t, actions);
      tidal.update(dt, t);
      cages.update(dt, t);
      shrimpPond?.update(dt, t);
      nightWater.update(dt, t, actions?.player);
      if (wadeFx && actions?.player) {
        // 🌊 水花：自己＋別人（陣列重複用）
        _wl.length = 0;
        _wl.push(wp(0, '', actions.player.position.x, actions.player.position.z, actions.player.position.y));
        if (this.remotes) for (const [id, rp] of this.remotes.players) if (!rp.npc && rp.pos.z < 2) _wl.push(wp(_wl.length, id, rp.pos.x, rp.pos.z, wadeY(rp.pos.x, rp.pos.z)));
        wadeFx.update(dt, _wl);
      }
      lanterns.forEach((l, i) => (l.intensity = 3.2 * (0.92 + Math.sin(t * 2.7 + i) * 0.05)));

      // 釣魚：離開釣魚狀態（移動、換房間）就收竿
      if (this.fishing) {
        if (actions?.state !== 'fish' && this.fishing.active) this.fishing.stop();
        this.fishing.update(dt, t);
      }

      // 魚影
      for (const s of shadows) {
        s.a += s.speed * dt;
        const x = s.cx + Math.cos(s.a) * s.r;
        const z = s.cz + Math.sin(s.a) * s.r * 0.6;
        s.m.position.set(x, WATER_Y + 0.008, z);
        s.m.rotation.z = -s.a + (s.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
      }

      // 跳出水面的魚
      nextJump -= dt;
      if (nextJump <= 0) {
        nextJump = 2.5 + Math.random() * 5;
        const idx = rollFish();
        const mesh = createFishMesh(idx);
        mesh.scale.setScalar(fishScale(rollSize(idx)) * 0.9);
        const x = (Math.random() - 0.5) * 14;
        const z = -3 - Math.random() * 12;
        const dir = Math.random() < 0.5 ? 1 : -1;
        mesh.rotation.y = dir > 0 ? 0 : Math.PI;
        group.add(mesh);
        jumpers.push({ mesh, x, z, dir, t: 0, dur: 0.9 + Math.random() * 0.4, h: 0.6 + Math.random() * 0.6 });
        splash(x, z);
        this.onSplash?.();
      }
      for (let i = jumpers.length - 1; i >= 0; i--) {
        const j = jumpers[i];
        j.t += dt;
        const u = j.t / j.dur;
        if (u >= 1) {
          splash(j.x + j.dir * 1.2, j.z);
          group.remove(j.mesh);
          disposeFishMesh(j.mesh); // 🧹 12/24：跳完就清掉，待在湖邊很久也不會越來越重
          jumpers.splice(i, 1);
          continue;
        }
        j.mesh.position.set(j.x + j.dir * 1.2 * u, WATER_Y + Math.sin(u * Math.PI) * j.h, j.z);
        j.mesh.rotation.z = 0.9 - u * 1.8; // 頭先朝上、落水時朝下
        if (j.mesh.userData.tail) j.mesh.userData.tail.rotation.y = Math.sin(t * 30) * 0.4;
      }
      for (const s of splashRings) {
        if (s.t >= 1) continue;
        s.t = Math.min(1, s.t + dt / 1.4);
        s.r.scale.setScalar(1 + s.t * 7);
        s.r.material.opacity = (1 - s.t) * 0.6;
      }
    },
  };
}
