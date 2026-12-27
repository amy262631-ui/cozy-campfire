import * as THREE from 'three';
import { makeSign, lowpoly } from './shared.js';
import { t } from '../i18n/i18n.js';
import { MAZE_STAGES, MAZE_MEADOW, MAZE_PLAZA, MAZE_REST, MAZE_CS, MAZE_HINT_SEC, makeMistMaze, mazeWalls, starGate, cellPos, stageRect, mazeDay } from '../game/mistMaze.js';

/**
 * 🧭 迷霧迷宮（maze）：迷霧森林深處的木拱門進來，週末才開（作者 12/20）
 *   1️⃣ 迷霧樹籬（矮、發光蘑菇指路）→ 休息點 → 2️⃣ 螢火蟲森林（高、霧濃，螢火蟲聚在對的路上）
 *   → 休息點 → 3️⃣ 星光小徑（最暗，要碰到 2 顆星星石才開門）→ 🌳 終點草原（明亮的大樹、花、小溪、吊床，可以休息）
 *   路線每週一換（src/game/mistMaze.js）；碰撞用長方形牆（不是圓的）
 */
const FOGS = [
  { z: 10, color: 0x22303a, d: 0.035 }, // 入口廣場
  { z: -27, color: 0x1d2b33, d: 0.04 }, // 1️⃣
  { z: -70, color: 0x15222a, d: 0.042 }, // 2️⃣（12/26 鏡頭拉高後霧調淡一點，才看得到路）
  { z: -119, color: 0x0d1420, d: 0.045 }, // 3️⃣
  { z: -125, color: 0x4a6488, d: 0.012 }, // 🌳 終點（亮）
];

/** 📜 死路裡的小紙條（作者 12/20）：一句提示或冷笑話 */
const NOTES = [
  '這裡是死路喔～回頭看看吧 🙈',
  '前一個旅人也在這裡迷路了，留下這張紙條 📜',
  '小提示：卡住的時候，試試一直靠著同一邊的牆走',
  '為什麼迷宮不會感冒？因為它到處都是「出口」……咦，這裡不是 🤧',
  '螢火蟲聚在一起的地方，通常是對的路 ✨',
  '休息一下吧，迷霧不會跑掉的 🍵',
  '傳說最裡面那棵大樹，會記住每個走到它面前的人 🌳',
  '這張紙條沒有用，但你找到它了，很厲害 👍',
  '星星石會發藍光，靠近就會亮起來 ⭐',
  '迷路也是冒險的一部分 🧭',
];

export function createMazeRoom() {
  const group = new THREE.Group();
  group.name = 'maze';
  const fog = new THREE.FogExp2(FOGS[0].color, FOGS[0].d);
  const background = new THREE.Color(FOGS[0].color);

  // 燈光：月光＋第 3 關跟著玩家的小光（腳邊才看得到路）
  const hemi = new THREE.HemisphereLight(0x9ab8d0, 0x22301f, 1.2);
  const moon = new THREE.DirectionalLight(0xc8dcff, 0.7);
  moon.position.set(-8, 20, 6);
  const lantern = new THREE.PointLight(0xbfe3ff, 0, 11, 1.4);
  group.add(hemi, moon, lantern);

  // 地面：長長一條，從入口廣場一路到終點草原
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 190), new THREE.MeshStandardMaterial({ color: 0x2b3d2a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -72);
  group.add(ground);

  // 每一關的地板：比樹籬淺，看得出路（1️⃣ 泥土小路、2️⃣ 青苔、3️⃣ 藍灰石板）
  [0x8a7458, 0x5d6e4a, 0x4a5466].forEach((c, s) => {
    const r = stageRect(s);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(r.maxX - r.minX, r.maxZ - r.minZ), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
    f.rotation.x = -Math.PI / 2;
    f.position.set((r.minX + r.maxX) / 2, 0.005, (r.minZ + r.maxZ) / 2);
    group.add(f);
  });
  const walls = []; // 碰撞用：所有長方形牆
  const mazeGroup = new THREE.Group(); // 每週重蓋的部分
  group.add(mazeGroup);
  let week = '';
  let mazes = [];
  let gate = null;
  let gateMesh = null;
  let stars = []; // 第 3 關的星星石 { x, z, mesh, on }
  let starsOn = 0;
  const glowBits = []; // 會一閃一閃的（蘑菇、螢火蟲）
  const fireflies = { mesh: null, pts: [] };
  let notes = []; // 📜 死路紙條 { x, z, text, read }
  const hedges = []; // 每一關的樹籬 { inst, ghost, list, H, a: 每片多不透明, hold: 幾秒後才變回來 }
  let toExit = []; // 每一關：每一格往出口走的下一格（足跡提示用）
  // 👣 足跡：8 個發光小腳印，平常藏起來
  const pawM = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, depthWrite: false });
  const paws = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), pawM);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(0.8, 1.2, 1);
    m.visible = false;
    group.add(m);
    return m;
  });
  let pawT = 0; // 足跡還亮幾秒
  let stageT = 0; // 在這一關待了幾秒
  let lastHint = -999;
  let atGate = false;

  const HEDGE = [lowpoly(0x58944a), lowpoly(0x3a6a44), lowpoly(0x34465a)];
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  /**
   * 🌿 12/27 作者「牆壁感覺上升下降 不能改透明」：樹籬高度不動，擋到自己的那幾片變半透明
   *   每片一個數字 aA（1＝不透明）。同一批畫兩層：inst 畫不透明的、ghost 只畫半透明的；影子照舊，不會跟著閃
   */
  const fadeMat = (base, ghost) => {
    const m = base.clone();
    if (ghost) Object.assign(m, { transparent: true, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aA;\nvarying float vA;')
        .replace('#include <project_vertex>', `#include <project_vertex>\nvA = aA;\nif (aA ${ghost ? '>' : '<'} 0.995) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <opaque_fragment>', `#include <opaque_fragment>${ghost ? '\ngl_FragColor.a = vA;' : ''}`);
    };
    m.customProgramCacheKey = () => (ghost ? 'mazeGhost' : 'mazeSolid');
    return m;
  };
  const HEDGE_IN = HEDGE.map((m) => fadeMat(m, false));
  const HEDGE_GHOST = HEDGE.map((m) => fadeMat(m, true));

  /** 這一關「對的路」：出口 → 入口一路的格子 */
  function solution(m) {
    const n = m.n;
    const prev = Array.from({ length: n }, () => Array(n).fill(null));
    const q = [[m.inX, n - 1]];
    prev[n - 1][m.inX] = [-1, -1];
    while (q.length) {
      const [x, y] = q.shift();
      const go = (a, b) => a >= 0 && b >= 0 && a < n && b < n && !prev[b][a] && ((prev[b][a] = [x, y]), q.push([a, b]));
      if (!m.south[y][x]) go(x, y - 1);
      if (!m.south[y + 1][x]) go(x, y + 1);
      if (!m.east[y][x]) go(x - 1, y);
      if (!m.east[y][x + 1]) go(x + 1, y);
    }
    const path = [];
    let c = [m.outX, 0];
    while (c && c[0] >= 0) {
      path.push(c);
      c = prev[c[1]][c[0]];
    }
    return path.reverse();
  }

  /** 這一關每一格往出口的下一格（從出口倒著找）；給 to＝往那一格（星星石） */
  function nextToExit(m, to) {
    const n = m.n;
    const nx = Array.from({ length: n }, () => Array(n).fill(null));
    const q = [to ?? [m.outX, 0]];
    if (to) nx[to[1]][to[0]] = [-1, -1]; // 到了
    else nx[0][m.outX] = [m.outX, -1]; // 出口那格：再往北走就出去了
    while (q.length) {
      const [x, y] = q.shift();
      const go = (a, b) => a >= 0 && b >= 0 && a < n && b < n && !nx[b][a] && ((nx[b][a] = [x, y]), q.push([a, b]));
      if (!m.south[y][x]) go(x, y - 1);
      if (!m.south[y + 1][x]) go(x, y + 1);
      if (!m.east[y][x]) go(x - 1, y);
      if (!m.east[y][x + 1]) go(x + 1, y);
    }
    return nx;
  }
  /** 蓋今天的迷宮（每天換；進來的時候檢查） */
  function build(wk) {
    week = wk;
    notes = [];
    mazeGroup.clear();
    const keep = walls.filter((w) => w.fixed); // 廣場、休息點、大樹的牆不會換
    walls.length = 0;
    walls.push(...keep);
    for (const q of hedges) q.inst.geometry.dispose(), q.inst.dispose(), q.ghost.dispose();
    hedges.length = 0;
    for (let i = glowBits.length - 1; i >= 0; i--) if (!glowBits[i].keep) glowBits.splice(i, 1);
    stars = [];
    starsOn = 0;
    mazes = MAZE_STAGES.map((_, s) => makeMistMaze(s, wk));
    const m4 = new THREE.Matrix4();
    mazes.forEach((m, s) => {
      const list = mazeWalls(m);
      walls.push(...list);
      const H = MAZE_STAGES[s].h;
      const geo = boxGeo.clone();
      const a = new Float32Array(list.length).fill(1);
      geo.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 1).setUsage(THREE.DynamicDrawUsage));
      const inst = new THREE.InstancedMesh(geo, HEDGE_IN[s], list.length);
      list.forEach((w, i) => {
        m4.makeScale(w.maxX - w.minX, H, w.maxZ - w.minZ);
        m4.setPosition((w.minX + w.maxX) / 2, H / 2, (w.minZ + w.maxZ) / 2);
        inst.setMatrixAt(i, m4);
      });
      inst.castShadow = s === 0;
      inst.frustumCulled = false;
      const ghost = new THREE.InstancedMesh(geo, HEDGE_GHOST[s], list.length);
      ghost.instanceMatrix = inst.instanceMatrix; // 同一批位置
      ghost.frustumCulled = false;
      ghost.visible = false;
      mazeGroup.add(inst, ghost);
      hedges.push({ inst, ghost, list, H, a, hold: new Float32Array(list.length) });
      const path = solution(m);
      toExit[s] = nextToExit(m);
      // 📜 死路紙條：不在對的路上的死路，每關 2～3 張
      {
        const onPath = new Set(path.map(([x, y]) => `${x},${y}`));
        const ends = [];
        for (let y = 0; y < m.n; y++)
          for (let x = 0; x < m.n; x++) {
            const open = [!m.south[y][x] && y > 0, !m.south[y + 1][x] && y < m.n - 1, !m.east[y][x], !m.east[y][x + 1]].filter(Boolean).length;
            if (open === 1 && !onPath.has(`${x},${y}`) && !m.stars.some((c) => c.x === x && c.y === y)) ends.push([x, y]);
          }
        const pick = ends.filter((_, i) => i % Math.max(1, Math.floor(ends.length / 3)) === 0).slice(0, 3);
        const paperM = lowpoly(0xf4ead2);
        pick.forEach(([x, y], i) => {
          const p = cellPos(s, x, y);
          const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), paperM);
          paper.rotation.set(-Math.PI / 2, 0, (i - 1) * 0.5);
          paper.position.set(p.x, 0.02, p.z);
          const pin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), lowpoly(0xd84a3a));
          pin.position.set(p.x, 0.04, p.z);
          mazeGroup.add(paper, pin);
          notes.push({ x: p.x, z: p.z, text: NOTES[(x * 7 + y * 13 + s * 5 + wk.length) % NOTES.length], read: false });
        });
      }
      if (s === 0) {
        // 1️⃣ 發光蘑菇：對的路上每隔 2 格一朵（迷路的時候跟著蘑菇走）
        const mm = new THREE.MeshBasicMaterial({ color: 0x9ff0e0 });
        path.forEach(([x, y], i) => {
          if (i % 2) return;
          const p = cellPos(0, x, y);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mm);
          cap.position.set(p.x + 0.9, 0.12, p.z + 0.9);
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 5), lowpoly(0xe8e0cc));
          st.position.set(p.x + 0.9, 0.06, p.z + 0.9);
          mazeGroup.add(cap, st);
          glowBits.push({ o: cap, ph: i });
        });
      } else if (s === 1) {
        // 2️⃣ 螢火蟲：聚在對的路上（遠一點的地方也零星幾隻騙人的）
        fireflies.pts = path.map(([x, y], i) => ({ ...cellPos(1, x, y), ph: i * 0.7 }));
        for (let i = 0; i < 10; i++) {
          const x = Math.floor(Math.random() * m.n);
          const y = Math.floor(Math.random() * m.n);
          fireflies.pts.push({ ...cellPos(1, x, y), ph: i * 1.3 });
        }
        const ff = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0xd8ff7a, fog: false }), fireflies.pts.length);
        ff.frustumCulled = false;
        fireflies.mesh = ff;
        mazeGroup.add(ff);
      } else {
        // 3️⃣ 星星石＋星光門
        for (const c of m.stars) {
          const p = cellPos(2, c.x, c.y);
          const g = new THREE.Group();
          g.position.set(p.x, 0, p.z);
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), lowpoly(0x5a6478));
          rock.position.y = 0.3;
          rock.scale.y = 0.75;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0x8ab4ff }));
          star.position.y = 0.95;
          g.add(rock, star);
          mazeGroup.add(g);
          stars.push({ x: p.x, z: p.z, star, on: false, next: nextToExit(m, [c.x, c.y]) });
        }
        gate = starGate(m);
        gateMesh = new THREE.Group();
        const gm = new THREE.MeshBasicMaterial({ color: 0x9fc6ff, transparent: true, opacity: 0.55, depthWrite: false });
        const curtain = new THREE.Mesh(new THREE.PlaneGeometry(MAZE_CS, 2.6), gm);
        curtain.position.y = 1.3;
        gateMesh.add(curtain);
        for (let i = 0; i < 7; i++) {
          const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          s2.position.set(-1.2 + i * 0.4, 0.4 + (i % 3) * 0.8, 0.05);
          gateMesh.add(s2);
        }
        gateMesh.position.set(gate.cx, 0, gate.z);
        mazeGroup.add(gateMesh);
      }
      // 每一關入口的小牌子
      const r = stageRect(s);
      const sg = makeSign([t('1️⃣ 迷霧樹籬'), t('2️⃣ 螢火蟲森林'), t('3️⃣ 星光小徑')][s], { height: 0.28 });
      const ip = cellPos(s, m.inX, m.n - 1);
      sg.position.set(ip.x + 1.6, MAZE_STAGES[s].h + 0.8, r.maxZ + 0.8);
      mazeGroup.add(sg);
    });
  }

  // ---------- 不會換的：入口廣場、休息點、終點草原 ----------
  // 📱 12/26 作者「手機玩家看不到整體 很難走」：鏡頭拉高往下看（VIEW_HIGH）；人跟鏡頭中間擋住的樹籬變半透明，鏡頭不用再貼到後腦勺
  const wood = lowpoly(0x7a5638);
  // 入口拱門（回迷霧森林）
  const arch = new THREE.Group();
  for (const sx of [-1.4, 1.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3, 8), wood);
    post.position.set(sx, 1.5, 0);
    arch.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 0.3), wood);
  beam.position.y = 3;
  arch.add(beam);
  arch.position.set(0, 0, 9.6);
  group.add(arch);
  const title = makeSign(t('🧭 迷霧迷宮'), { height: 0.34 });
  title.position.set(0, 3.6, 9.6);
  group.add(title);
  const back = makeSign(t('🍄 回迷霧森林'), { height: 0.24 });
  back.position.set(2.4, 2.2, 9.2);
  group.add(back);
  // 廣場兩邊、休息點兩邊的樹籬（邊界）
  const sideHedge = (minX, maxX, minZ, maxZ, h, mat) => {
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(maxX - minX, h, maxZ - minZ);
    m.position.set((minX + maxX) / 2, h / 2, (minZ + maxZ) / 2);
    group.add(m);
    walls.push({ minX, maxX, minZ, maxZ, fixed: true });
  };
  // 休息點：長椅＋小燈＋牌子
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  MAZE_REST.forEach((r, i) => {
    const cz = (r.minZ + r.maxZ) / 2;
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), wood);
    seat.position.y = 0.45;
    const backr = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.1), wood);
    backr.position.set(0, 0.75, -0.22);
    bench.add(seat, backr);
    for (const sx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.4), wood);
      leg.position.set(sx, 0.22, 0);
      bench.add(leg);
    }
    bench.position.set(r.minX + 3, 0, cz);
    bench.rotation.y = Math.PI / 2;
    group.add(bench);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), lowpoly(0x2e2a26));
    post.position.set(r.minX + 3, 1.1, cz - 1.4);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lampMat);
    lamp.position.set(r.minX + 3, 2.25, cz - 1.4);
    group.add(post, lamp);
    const sg = makeSign(i === 0 ? t('🪑 休息一下・下一關更暗了') : t('🪑 休息一下・最後一關，加油！'), { height: 0.24 });
    sg.position.set(r.minX + 3, 2.9, cz);
    group.add(sg);
    sideHedge(r.minX - 0.6, r.minX, r.minZ, r.maxZ, 2.4, HEDGE[1]);
    sideHedge(r.maxX, r.maxX + 0.6, r.minZ, r.maxZ, 2.4, HEDGE[1]);
  });
  sideHedge(MAZE_PLAZA.minX - 0.6, MAZE_PLAZA.minX, MAZE_PLAZA.minZ, MAZE_PLAZA.maxZ, 2, HEDGE[0]);
  sideHedge(MAZE_PLAZA.maxX, MAZE_PLAZA.maxX + 0.6, MAZE_PLAZA.minZ, MAZE_PLAZA.maxZ, 2, HEDGE[0]);

  // ---------- 🌳 終點草原：明亮的大樹、花、小溪、石頭、吊床、寶箱 ----------
  const M = MAZE_MEADOW;
  const meadow = new THREE.Group();
  meadow.position.set(M.x, 0, M.z);
  group.add(meadow);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(M.r + 2, 40), new THREE.MeshStandardMaterial({ color: 0x5e8f4e, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = 0.01;
  meadow.add(grass);
  // 大樹：粗樹幹＋分岔＋一團團發暖光的樹冠
  const trunkM = lowpoly(0x6b4a32);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 3.6, 10), trunkM);
  trunk.position.y = 1.8;
  meadow.add(trunk);
  for (const [a, tilt] of [
    [0.4, 0.6],
    [2.4, 0.55],
    [4.3, 0.65],
  ]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 3, 8), trunkM);
    br.position.set(Math.cos(a) * 0.8, 4.1, Math.sin(a) * 0.8);
    br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    meadow.add(br);
  }
  const crownM = new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffc860, emissiveIntensity: 0.55, roughness: 0.9 });
  const crowns = [];
  for (const [x, y, z, r] of [
    [0, 6.2, 0, 2.6],
    [2.2, 5.5, 0.6, 1.9],
    [-2.1, 5.6, -0.4, 2],
    [0.5, 5.3, 2.1, 1.8],
    [-0.6, 5.4, -2.1, 1.9],
    [0, 7.6, 0, 1.5],
  ]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), crownM);
    c.position.set(x, y, z);
    meadow.add(c);
    crowns.push(c);
  }
  const treeLight = new THREE.PointLight(0xffd27a, 2.2, 26, 1.4);
  treeLight.position.set(0, 4.5, 2);
  meadow.add(treeLight);
  // 樹上的小燈籠（垂下來）
  const lanternM = new THREE.MeshBasicMaterial({ color: 0xffc56a });
  const strM = lowpoly(0x3a2c20);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 2.4 + (i % 2) * 0.7;
    const y = 4.1 - (i % 3) * 0.35;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 3), strM);
    s.position.set(Math.cos(a) * r, y + 0.4, Math.sin(a) * r);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lanternM);
    l.scale.y = 1.25;
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    meadow.add(s, l);
    glowBits.push({ o: l, ph: i, keep: true });
  }
  // 飄落的光點
  const MOTE_N = 60;
  const motes = Array.from({ length: MOTE_N }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: 1 + Math.random() * 9, h: Math.random(), sp: 0.04 + Math.random() * 0.05, ph: i }));
  const moteMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false }), MOTE_N);
  moteMesh.frustumCulled = false;
  meadow.add(moteMesh);
  // 花：一片一片小花（InstancedMesh）
  const FLOWER_N = 160;
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshStandardMaterial({ roughness: 0.8 }), FLOWER_N);
  const fc = [0xffb3c7, 0xfff0a0, 0xc9b6ff, 0xffffff, 0xff9aa8];
  const fm = new THREE.Matrix4();
  for (let i = 0; i < FLOWER_N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3.2 + Math.random() * (M.r - 4);
    fm.makeTranslation(Math.cos(a) * r, 0.12, Math.sin(a) * r);
    flowers.setMatrixAt(i, fm);
    flowers.setColorAt(i, new THREE.Color(fc[i % fc.length]));
  }
  meadow.add(flowers);
  // 小溪：一條彎彎的淡藍色（右側），水面會慢慢閃
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(14, 0.03, -10), new THREE.Vector3(9, 0.03, -4), new THREE.Vector3(11, 0.03, 3), new THREE.Vector3(7, 0.03, 10), new THREE.Vector3(9, 0.03, 16)]);
  const streamM = new THREE.MeshStandardMaterial({ color: 0x7fc4e8, emissive: 0x2a6d9a, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.1 });
  const stream = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.8, 6, false), streamM);
  stream.scale.y = 0.04;
  meadow.add(stream);
  // 一圈坐的石頭（看起來像可以坐；躺下看星星照常用「仰望星空」）
  const stoneM = lowpoly(0x8a8f96);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), stoneM);
    s.scale.set(1.1, 0.55, 1);
    s.position.set(Math.cos(a) * 5.2, 0.22, Math.sin(a) * 5.2);
    meadow.add(s);
  }
  // 吊床：兩根柱子＋一條布
  for (const x of [-9.5, -6.3]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.8, 6), wood);
    p.position.set(x, 0.9, 6);
    meadow.add(p);
  }
  const hammock = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 3.1, 12, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf2e3c6, side: THREE.DoubleSide, roughness: 0.9 }));
  hammock.rotation.z = Math.PI / 2;
  hammock.position.set(-7.9, 1.15, 6);
  meadow.add(hammock);
  // 寶箱（樹下前面）＋排行榜木牌
  const chest = new THREE.Group();
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), lowpoly(0x8a5a2b));
  chestBody.position.y = 0.25;
  // 蓋子：圓弧的外殼＋裡面那一面（掀開才不會看穿），從後面的邊掀起來
  const lid = new THREE.Group();
  const lidTop = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI), lowpoly(0x9c6a35));
  lidTop.rotation.z = Math.PI / 2;
  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(0.885, 0.04, 0.59), lowpoly(0x8a5a2b));
  const lidIn = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 0.48), lowpoly(0x3a2414));
  lidRim.position.y = 0.01;
  lidIn.position.y = -0.012;
  for (const m of [lidTop, lidRim, lidIn]) (m.position.z = 0.3), lid.add(m);
  lid.position.set(0, 0.5, -0.3);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.64), lowpoly(0xe0b24a));
  band.position.y = 0.4;
  chest.add(chestBody, lid, band);
  chest.position.set(0, 0, 3.2);
  meadow.add(chest);
  const chestGlow = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  chestGlow.rotation.x = -Math.PI / 2;
  chestGlow.position.set(0, 0.03, 3.2);
  meadow.add(chestGlow);
  // 🎁 12/26 作者「拿過寶藏箱的不該一直亮起」：這週開過 → 蓋子掀開、空空的、不發亮，也不再跳「開寶箱」
  const chestIn = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 0.48), lowpoly(0x3a2414));
  chestIn.position.y = 0.5;
  chestIn.visible = false;
  chest.add(chestIn);
  let chestDone = false;
  const setChest = (done) => {
    chestDone = !!done;
    chestGlow.visible = !chestDone;
    chestIn.visible = chestDone;
    lid.rotation.x = chestDone ? -1.75 : 0;
  };
  const board = new THREE.Group();
  const bp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), wood);
  bp.position.y = 0.8;
  const bb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 0.08), lowpoly(0xa07a50));
  bb.position.y = 1.7;
  board.add(bp, bb);
  board.position.set(3.4, 0, 4.4);
  board.rotation.y = -0.5;
  meadow.add(board);
  const boardSign = makeSign(t('🏆 今天的排行榜'), { height: 0.22 });
  boardSign.position.set(3.4, 2.55, 4.4);
  meadow.add(boardSign);
  const treeSign = makeSign(t('🌳 迷霧的盡頭'), { height: 0.3 });
  treeSign.position.set(0, 2.6, 1.9);
  meadow.add(treeSign);
  // 🪵 大樹名牌：今天最先走到這裡的旅人（作者 12/20）
  const plaqueC = document.createElement('canvas');
  plaqueC.width = 512;
  plaqueC.height = 384;
  const plaqueTex = new THREE.CanvasTexture(plaqueC);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: plaqueTex }));
  plaque.position.set(-1.6, 1.5, 1.05);
  plaque.rotation.y = 0.35;
  meadow.add(plaque);
  const plaquePost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1), wood);
  plaquePost.position.set(-1.6, 0.5, 1);
  meadow.add(plaquePost);
  const drawPlaque = (names = [], total = 0) => {
    const g = plaqueC.getContext('2d');
    g.fillStyle = '#8a5d36';
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = '#5a3a20';
    g.lineWidth = 14;
    g.strokeRect(7, 7, 498, 370);
    g.fillStyle = '#ffe9c0';
    g.font = '700 28px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    g.textAlign = 'center';
    g.fillText(t('🌳 今天走到這裡的旅人'), 256, 52);
    g.font = '500 26px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    if (!names.length) g.fillText(t('（還沒有人，你會是第一個！）'), 256, 200);
    names.slice(0, 12).forEach((n, i) => {
      const col = i < 6 ? 0 : 1;
      g.textAlign = 'left';
      g.fillText(`${i + 1}. ${String(n).slice(0, 8)}`, 30 + col * 234, 104 + (i % 6) * 44, 218); // 名字太長就縮窄，不要疊到右邊那排
    });
    if (total > 12) {
      g.textAlign = 'center';
      g.font = '500 20px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
      g.fillText(t('走近看全部（{n} 位）', { n: total }), 256, 360);
    }
    plaqueTex.needsUpdate = true;
  };
  drawPlaque();
  const exitSign = makeSign(t('🍄 回迷霧森林'), { height: 0.22 });
  exitSign.position.set(-3.2, 2.2, M.r - 1.2);
  meadow.add(exitSign);
  // 草原邊上的樹（外圈）
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.35, 4, 7);
  const leafGeo = new THREE.ConeGeometry(1.5, 4, 7);
  const RING = 36;
  const ringTrunk = new THREE.InstancedMesh(trunkGeo, lowpoly(0x3d2c22), RING);
  const ringLeaf = new THREE.InstancedMesh(leafGeo, lowpoly(0x2f5a3c), RING);
  const rm = new THREE.Matrix4();
  for (let i = 0; i < RING; i++) {
    const a = (i / RING) * Math.PI * 2;
    const r = M.r + 1.5 + (i % 3);
    rm.makeTranslation(Math.cos(a) * r, 2, Math.sin(a) * r);
    ringTrunk.setMatrixAt(i, rm);
    rm.makeTranslation(Math.cos(a) * r, 5, Math.sin(a) * r);
    ringLeaf.setMatrixAt(i, rm);
  }
  meadow.add(ringTrunk, ringLeaf);
  walls.push({ minX: -0.9, maxX: 0.9, minZ: M.z - 0.9, maxZ: M.z + 0.9, fixed: true }); // 大樹幹

  // ---------- 碰撞：長方形牆＋可以走的範圍 ----------
  const areas = () => [
    MAZE_PLAZA,
    ...MAZE_STAGES.map((_, s) => stageRect(s)),
    ...MAZE_REST,
    { minX: -21, maxX: 21, minZ: -124, maxZ: -118.5 }, // 第 3 關出口（每週位置不同）→ 草原
  ];
  const inRect = (r, x, z, pad = 0) => x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;
  function resolveCollision(pos, radius) {
    const list = gate && starsOn < 2 ? [...walls, gate] : walls;
    for (let pass = 0; pass < 2; pass++)
      for (const w of list) {
        // 圓 vs 長方形：推到最近的邊外面
        const cx = Math.max(w.minX, Math.min(pos.x, w.maxX));
        const cz = Math.max(w.minZ, Math.min(pos.z, w.maxZ));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          pos.x = cx + (dx / d) * radius;
          pos.z = cz + (dz / d) * radius;
        } else {
          // 在牆裡面：往最近的一邊推出去
          const opts = [
            [w.minX - radius - pos.x, 0],
            [w.maxX + radius - pos.x, 0],
            [0, w.minZ - radius - pos.z],
            [0, w.maxZ + radius - pos.z],
          ].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          pos.x += opts[0][0];
          pos.z += opts[0][1];
        }
      }
    // 拉回可以走的地方（草原是圓的）
    const dm = Math.hypot(pos.x - M.x, pos.z - M.z);
    if (dm <= M.r - radius) return pos;
    if (areas().some((r) => inRect(r, pos.x, pos.z))) return pos;
    let best = null;
    let bd = Infinity;
    for (const r of areas()) {
      const x = Math.max(r.minX + radius, Math.min(pos.x, r.maxX - radius));
      const z = Math.max(r.minZ + radius, Math.min(pos.z, r.maxZ - radius));
      const d = Math.hypot(x - pos.x, z - pos.z);
      if (d < bd) [bd, best] = [d, { x, z }];
    }
    if (dm - (M.r - radius) < bd) {
      const k = (M.r - radius) / dm;
      best = { x: M.x + (pos.x - M.x) * k, z: M.z + (pos.z - M.z) * k };
    }
    pos.x = best.x;
    pos.z = best.z;
    return pos;
  }

  /** 🌿 人和鏡頭中間的樹籬變半透明，走開 0.4 秒後才慢慢變回來（走在牆邊才不會一直閃） */
  function fadeHedges(p, camera, dt) {
    if (!camera) return;
    const cx = camera.position.x - p.x;
    const cz = camera.position.z - p.z;
    const cy = Math.max(0.2, camera.position.y - 0.9);
    const out = 1 - Math.exp(-9 * dt);
    const back = 1 - Math.exp(-4 * dt);
    hedges.forEach((q) => {
      const S = Math.min(1, (q.H - 0.5) / cy + 0.03); // 視線在這個比例以內都比樹籬低 → 會被擋
      const ex = cx * S;
      const ez = cz * S;
      let ch = false;
      let any = false;
      q.list.forEach((w, i) => {
        // 線段（人 → 視線高過樹籬的地方）有沒有穿過這片（左右各多 0.35，身體才不會被切一半）
        let t0 = 0;
        let t1 = 1;
        for (const [o, d, a, b] of [
          [p.x, ex, w.minX - 0.35, w.maxX + 0.35],
          [p.z, ez, w.minZ - 0.1, w.maxZ + 0.1],
        ]) {
          if (Math.abs(d) < 1e-6) {
            if (o < a || o > b) t1 = -1;
          } else {
            const u = (a - o) / d;
            const v = (b - o) / d;
            t0 = Math.max(t0, Math.min(u, v));
            t1 = Math.min(t1, Math.max(u, v));
          }
        }
        if (t0 <= t1) q.hold[i] = 0.4;
        else if (q.hold[i] > 0) q.hold[i] -= dt;
        const to = q.hold[i] > 0 ? 0.4 : 1;
        if (q.a[i] !== to) {
          q.a[i] += (to - q.a[i]) * (to < 1 ? out : back);
          if (Math.abs(q.a[i] - to) < 0.01) q.a[i] = to;
          ch = true;
        }
        if (q.a[i] < 1) any = true;
      });
      q.ghost.visible = any;
      if (ch) q.inst.geometry.attributes.aA.needsUpdate = true;
    });
  }
  /** ⭐ 點亮一顆星星石（自己碰到，或牽著手的朋友碰到） */
  function lightStar(k, friend = false) {
    const s = stars[k];
    if (!s || s.on) return;
    s.on = true;
    starsOn++;
    s.star.material = new THREE.MeshBasicMaterial({ color: 0xfff2a0 });
    if (starsOn >= 2 && gateMesh) gateMesh.visible = false;
    room.onStar?.(starsOn, k, friend);
  }

  /** 👣 從現在這格亮一段足跡（8 步）：第 3 關還沒找滿星星石 → 帶去最近的那顆；其他 → 帶去出口 */
  function showPaws(p, cur, byGate) {
    lastHint = stageT;
    const S = MAZE_STAGES[cur];
    const W = S.n * MAZE_CS;
    let cx = Math.floor((p.x + W / 2) / MAZE_CS);
    let cy = Math.floor((p.z - (S.z0 - W)) / MAZE_CS);
    let nx = toExit[cur];
    const left = cur === 2 ? stars.filter((q) => !q.on) : [];
    if (left.length) {
      const steps = (f) => {
        let [x, y, n] = [cx, cy, 0];
        while (f[y]?.[x] && f[y][x][0] >= 0 && n < 200) [x, y, n] = [...f[y][x], n + 1];
        return n;
      };
      nx = left.map((q) => [steps(q.next), q.next]).sort((a, b) => a[0] - b[0])[0][1];
    }
    paws.forEach((pw) => (pw.visible = false));
    for (let i = 0; i < paws.length && nx?.[cy]?.[cx]; i++) {
      const [ax, ay] = nx[cy][cx];
      if (ax < 0) break; // 星星石就在這格
      const a = cellPos(cur, cx, cy);
      const b = ay < 0 ? { x: a.x, z: a.z - MAZE_CS } : cellPos(cur, ax, ay);
      const pw = paws[i];
      pw.visible = true;
      pw.position.set((a.x + b.x) / 2 + (i % 2 ? 0.18 : -0.18), 0.03, (a.z + b.z) / 2);
      pw.rotation.z = -Math.atan2(b.x - a.x, -(b.z - a.z));
      if (ay < 0) break;
      [cx, cy] = [ax, ay];
    }
    pawT = 12;
    room.onHint?.(byGate ? 'gate' : left.length ? 'star' : '', starsOn);
  }

  const room = {
    id: 'maze',
    label: t('🧭 迷霧迷宮'),
    group,
    fog,
    background,
    outdoor: true,
    entrances: [
      { to: 'mist_forest', x: 0, z: 9.8, r: 0.9, label: t('回迷霧森林') },
      { to: 'mist_forest', x: -3.2, z: M.z + M.r - 0.6, r: 0.9, label: t('回迷霧森林') },
    ],
    spawn: { x: 0, z: 7.2, ry: Math.PI, camYaw: 0, camPitch: 0.85 },
    cameraDistance: 7,
    audio: { fire: 0, wind: 0.6, ambient: 1, water: 0.15, music: 0.5, song: 0 },
    resolveCollision,
    stage: 0, // 已經走過第幾關（0＝還沒、3＝走完）
    onStage: null, // main 接：走過一關
    onChest: null,
    onBoard: null,
    /** main.js 設定：看今天走到大樹的全部旅人 */
    onNames: null,
    onStar: null,
    get week() {
      return week;
    },
    onNote: null,
    onHint: null,
    setNames: drawPlaque,
    /** 🎁 這週的寶箱開過了嗎 */
    setChest,
    get chestDone() {
      return chestDone;
    },
    /** 🪑 休息點繼續：第 s 個休息點的位置（長椅旁邊） */
    restSpawn(s) {
      const r = MAZE_REST[s - 1];
      return { x: 0, z: (r.minZ + r.maxZ) / 2 + 2, ry: Math.PI };
    },
    lightStar,
    litStars: () => stars.map((s, k) => (s.on ? k : -1)).filter((k) => k >= 0),
    /** 📱 現在該用高鏡頭嗎：三關裡面（廣場、休息點、大樹下用平常的） */
    highView: (p) => MAZE_STAGES.some((_, s) => ((r) => p.z < r.maxZ + 0.5 && p.z > r.minZ - 0.5)(stageRect(s))),
    get starsOn() {
      return starsOn;
    },
    /** 進來時：今天的路線（每天換） */
    ensureWeek(wk = mazeDay()) {
      if (wk !== week) build(wk);
      room.stage = 0;
      stageT = 0;
      lastHint = -999;
      atGate = false;
      for (const nt of notes) nt.read = false;
      starsOn = 0;
      for (const s of stars) {
        s.on = false;
        s.star.material.color.setHex(0x8ab4ff);
      }
      if (gateMesh) gateMesh.visible = true;
    },
    // 寶箱和名牌靠很近：離哪個近就按哪個
    nearChest: (p) => !chestDone && Math.hypot(p.x - M.x, p.z - (M.z + 3.2)) < Math.min(1.6, Math.hypot(p.x - (M.x - 1.6), p.z - (M.z + 1.9)) + 0.01),
    nearNames: (p) => Math.hypot(p.x - (M.x - 1.6), p.z - (M.z + 1.9)) < 1.7,
    nearBoard: (p) => Math.hypot(p.x - (M.x + 3.4), p.z - (M.z + 4.4)) < 1.6,

    onAction(name, actions) {
      if (actions.state !== 'free') return false;
      if (name === 'roast') {
        actions.hud.toast(t('迷宮裡不能生火 🔥'));
        return true;
      }
      if (name === 'interact') {
        const p = actions.player?.position ?? actions.position;
        if (p && room.nearChest(p)) return room.onChest?.(), true;
        if (p && room.nearBoard(p)) return room.onBoard?.(), true;
        if (p && room.nearNames(p)) return room.onNames?.(), true;
      }
      return false;
    },
    prompt(actions) {
      const p = actions.player.position;
      return room.nearChest(p) ? t('<kbd>E</kbd> 🎁 開寶箱') : room.nearBoard(p) ? t('<kbd>E</kbd> 🏆 看排行榜') : room.nearNames(p) ? t('<kbd>E</kbd> 🌳 看全部旅人') : null;
    },
    interactHint(actions) {
      const p = actions?.player?.position;
      if (p && room.nearChest(p)) return ['🎁', t('開寶箱')];
      if (p && room.nearBoard(p)) return ['🏆', t('排行榜')];
      if (p && room.nearNames(p)) return ['🌳', t('看全部')];
      return null;
    },

    update(dt, time, camera, actions) {
      const p = actions?.player?.position;
      if (!p) return;
      // 霧：越往裡面越濃，到了終點草原變亮
      let a = FOGS[0];
      let b = FOGS[0];
      for (let i = 0; i < FOGS.length - 1; i++)
        if (p.z <= FOGS[i].z) {
          a = FOGS[i];
          b = FOGS[i + 1];
        }
      const k = a === b ? 0 : Math.min(1, Math.max(0, (a.z - p.z) / (a.z - b.z)));
      fog.density = a.d + (b.d - a.d) * k;
      fog.color.setHex(a.color).lerp(new THREE.Color(b.color), k);
      background.copy(fog.color);
      const inMeadow = p.z < -121;
      hemi.intensity = inMeadow ? 1.7 : p.z < -80 ? 1.35 : p.z < -37 ? 1.5 : 1.6;
      fadeHedges(p, camera, dt);
      title.visible = beam.visible = !(camera && camera.position.z > 9.4 && p.z < 9.4); // 🧭 鏡頭在拱門後面時，招牌會蓋住自己（12/26 鏡頭拉高以後）→ 先藏起來
      // 3️⃣ 星光小徑：腳邊一圈小光
      lantern.intensity = p.z < -80 && p.z > -120 ? 2.4 : 0;
      lantern.position.set(p.x, 1.6, p.z);
      // 走過一關：過了這關最北邊的線
      for (let s = room.stage; s < 3; s++) {
        const r = stageRect(s);
        if (p.z < r.minZ - 0.6 && s === room.stage) {
          room.stage = s + 1;
          stageT = 0;
          lastHint = -999;
          room.onStage?.(s + 1);
        }
      }
      // 📜 走到死路紙條旁邊：讀一句
      for (const nt of notes)
        if (!nt.read && Math.hypot(p.x - nt.x, p.z - nt.z) < 1.1) {
          nt.read = true;
          room.onNote?.(t(nt.text));
        }
      // 👣 在這一關待太久：亮一段足跡（從現在這格往出口走 8 步），每 60 秒一次
      const cur = room.stage;
      if (cur < 3) {
        const r = stageRect(cur);
        const inside = p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ;
        if (inside) stageT += dt;
        if (inside && stageT > MAZE_HINT_SEC[cur] && stageT - lastHint > 60) showPaws(p, cur);
        // ⭐ 走到關著的星光門：說清楚還差幾顆，足跡馬上帶去找星星石（作者 12/26「腳步引導到透明門出不去」）
        if (cur === 2 && gate && starsOn < 2 && inside && Math.abs(p.x - gate.cx) < 1.6 && p.z - gate.z < 1.3) {
          if (!atGate) showPaws(p, cur, true);
          atGate = true;
        } else if (atGate && Math.hypot(p.x - gate.cx, p.z - gate.z) > 4) atGate = false;
      }
      if (pawT > 0) {
        pawT -= dt;
        pawM.opacity = Math.min(1, pawT / 2) * (0.6 + Math.sin(time * 4) * 0.25);
        if (pawT <= 0) paws.forEach((pw) => (pw.visible = false));
      }
      // 星星石
      stars.forEach((s, k) => !s.on && Math.hypot(p.x - s.x, p.z - s.z) < 1.3 && lightStar(k));
      for (const s of stars) {
        s.star.rotation.y = time * (s.on ? 2 : 0.8);
        s.star.position.y = 0.95 + Math.sin(time * 2) * 0.08;
      }
      if (gateMesh?.visible) gateMesh.children[0].material.opacity = 0.4 + Math.sin(time * 2) * 0.15;
      // 一閃一閃
      for (const g of glowBits) g.o.scale.setScalar(1 + Math.sin(time * 2 + g.ph) * (g.keep ? 0.06 : 0.15));
      if (fireflies.mesh) {
        const m4 = new THREE.Matrix4();
        fireflies.pts.forEach((f, i) => {
          m4.makeTranslation(f.x + Math.sin(time * 0.7 + f.ph) * 0.8, 1.2 + Math.sin(time * 1.3 + f.ph) * 0.5, f.z + Math.cos(time * 0.6 + f.ph) * 0.8);
          fireflies.mesh.setMatrixAt(i, m4);
        });
        fireflies.mesh.instanceMatrix.needsUpdate = true;
      }
      if (inMeadow) {
        const m4 = new THREE.Matrix4();
        motes.forEach((u, i) => {
          const h = (u.h + time * u.sp) % 1;
          m4.makeTranslation(Math.cos(u.a + time * 0.05) * u.r, 7 - h * 7, Math.sin(u.a + time * 0.05) * u.r);
          moteMesh.setMatrixAt(i, m4);
        });
        moteMesh.instanceMatrix.needsUpdate = true;
        crownM.emissiveIntensity = 0.5 + Math.sin(time * 0.8) * 0.08;
        streamM.emissiveIntensity = 0.35 + Math.sin(time * 1.5) * 0.08;
        chestGlow.material.opacity = 0.4 + Math.sin(time * 3) * 0.25;
      }
    },
  };
  build(mazeDay());
  return room;
}
