import { taipeiDay } from './dailySpecial.js';
import { weekKey } from './quests.js';

/**
 * 🧭 迷霧迷宮（作者 12/20：週末都有；三個階段越來越難、越來越美；終點一棵明亮的大樹可以休息）
 *   伺服器、畫面共用：路線每天換（週六、週日不一樣；同一天大家走同一張）、三關的位置、寶箱獎勵（每週一次）
 *
 *   地圖由南往北（-z）：入口廣場 → 1️⃣ 迷霧樹籬 → 休息點 → 2️⃣ 螢火蟲森林 → 休息點 → 3️⃣ 星光小徑 → 🌳 終點草原
 */
export const MAZE_FROM = '2026-12-26'; // 作者：也許 12/26 就打開（推了才會有；這天之後的週末）
export const MAZE_CS = 3; // 一格幾公尺
export const MAZE_WALL = 0.55; // 樹籬厚度
export const MAZE_STAGES = [
  { n: 9, z0: 0, h: 1.5, loops: 0.15, min: 20 }, // 1️⃣ 迷霧樹籬：矮、路比較多（簡單）
  { n: 11, z0: -37, h: 2.7, loops: 0.1, min: 30 }, // 2️⃣ 螢火蟲森林：高、霧濃
  { n: 13, z0: -80, h: 3.1, loops: 0.04, min: 40 }, // 3️⃣ 星光小徑：最難，要找到 2 顆星星石才開門
];
export const MAZE_MEADOW = { x: 0, z: -137, r: 16 }; // 🌳 終點草原
export const MAZE_PLAZA = { minX: -6, maxX: 6, minZ: 0, maxZ: 10 }; // 入口廣場
export const MAZE_REST = [
  { minX: -18, maxX: 18, minZ: -37, maxZ: -27 },
  { minX: -21, maxX: 21, minZ: -80, maxZ: -70 },
];
export const MAZE_CHEST_PC = 30; // 寶箱：每人每週一次 30 顆（作者：松果可以）
export const MAZE_PRIZE = 'mz_sapling'; // 第一次走完送的限定小物：發光小樹苗
export const MAZE_BOARD_N = 10; // 排行榜顯示前幾名

/** 現在開不開（週六、週日；?maze=1 本機測試；伺服器 MAZE_TEST=1） */
export function mazeOpen(now = new Date()) {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('maze') === '1') return true;
  } catch {}
  if (globalThis.process?.env?.MAZE_TEST === '1') return true;
  const d = taipeiDay(now);
  return d.key >= MAZE_FROM && (d.wd === 6 || d.wd === 0);
}
/**
 * 這週的鑰匙（星期一的日期）：寶箱每週一次照這個
 *   🐛 12/26 週日半夜 12 點還在裡面的人：走完、開寶箱要算「剛過完的這個週末」，不然會用掉下週的寶箱 → 星期一～五都算上個週末
 */
export const mazeWeek = (now = new Date()) => {
  const d = taipeiDay(now);
  if (d.wd === 6 || d.wd === 0) return weekKey(d.key);
  return weekKey(new Date(Date.parse(`${d.key}T00:00:00Z`) - d.wd * 86400e3).toISOString().slice(0, 10));
};
/** 🗺️ 12/20 作者「週六、週日地圖盡量不要一樣」：路線、排行榜、大樹名牌每天換（照台北日期） */
export const mazeDay = (now = new Date()) => taipeiDay(now).key;
export const MAZE_NAMES_N = 12; // 大樹名牌：今天最先走到的幾位
/** 🎁 12/26 補給：修好之前走完、寶箱卻說「要先走完三關」的人（沒有紀錄查得到是誰）→ 這個週末可以直接到大樹下開 */
export const mazeMakeup = (now = new Date()) => mazeWeek(now) === '2026-12-21';
/** 走太久的足跡提示：每一關待超過幾秒，就出現一段發光足跡（之後每 60 秒再一次） */
export const MAZE_HINT_SEC = [90, 150, 200];

const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * 產生一關的迷宮：n×n 格，h[y][x]＝格子 (x,y) 下面（南邊）有沒有牆，v[y][x]＝右邊（東邊）有沒有牆
 *   y＝0 是最北邊那排；入口在最南排、出口在最北排
 */
export function makeMistMaze(stage, week) {
  const S = MAZE_STAGES[stage];
  const n = S.n;
  const r = rng(hash(`${week}#${stage}`));
  const south = Array.from({ length: n + 1 }, () => Array(n).fill(true)); // south[y][x]：第 y 排格子的北邊線（y＝0 最北的外牆、y＝n 最南的外牆）
  const east = Array.from({ length: n }, () => Array(n + 1).fill(true)); // east[y][x]：第 x 條直線（x＝0 最西外牆）
  const seen = Array.from({ length: n }, () => Array(n).fill(false));
  // 走一遍（深度優先）挖出一棵樹：每一格都走得到、只有一條路
  const stack = [[Math.floor(n / 2), n - 1]];
  seen[n - 1][Math.floor(n / 2)] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [
      [x, y - 1, 'n'],
      [x, y + 1, 's'],
      [x - 1, y, 'w'],
      [x + 1, y, 'e'],
    ].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[b][a]);
    if (!nb.length) {
      stack.pop();
      continue;
    }
    const [a, b, d] = nb[Math.floor(r() * nb.length)];
    if (d === 'n') south[y][x] = false;
    else if (d === 's') south[y + 1][x] = false;
    else if (d === 'w') east[y][x] = false;
    else east[y][x + 1] = false;
    seen[b][a] = true;
    stack.push([a, b]);
  }
  // 多打通幾面牆＝多幾條路（第 1 關多、第 3 關少）
  for (let y = 1; y < n; y++) for (let x = 0; x < n; x++) if (south[y][x] && r() < S.loops) south[y][x] = false;
  for (let y = 0; y < n; y++) for (let x = 1; x < n; x++) if (east[y][x] && r() < S.loops) east[y][x] = false;
  // 入口（最南排中間）、出口（第 1 關正北中間，其他關隨機）
  const inX = Math.floor(n / 2);
  const outX = stage === 0 ? Math.floor(n / 2) : Math.floor(r() * n);
  south[n][inX] = false;
  south[0][outX] = false;
  // 第 3 關：兩顆星星石放在離入口最遠的兩個死路
  let stars = [];
  if (stage === 2) {
    const dist = bfs(n, south, east, inX, n - 1);
    const ends = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const open = [!south[y][x] && y > 0, !south[y + 1][x] && y < n - 1, !east[y][x], !east[y][x + 1]].filter(Boolean).length;
        if (open === 1 && !(y === 0 && x === outX)) ends.push({ x, y, d: dist[y][x] });
      }
    ends.sort((a, b) => b.d - a.d);
    stars = ends.slice(0, 2).map(({ x, y }) => ({ x, y }));
  }
  return { stage, n, south, east, inX, outX, stars };
}
function bfs(n, south, east, sx, sy) {
  const d = Array.from({ length: n }, () => Array(n).fill(-1));
  const q = [[sx, sy]];
  d[sy][sx] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    const go = (a, b) => a >= 0 && b >= 0 && a < n && b < n && d[b][a] < 0 && ((d[b][a] = d[y][x] + 1), q.push([a, b]));
    if (!south[y][x]) go(x, y - 1);
    if (!south[y + 1][x]) go(x, y + 1);
    if (!east[y][x]) go(x - 1, y);
    if (!east[y][x + 1]) go(x + 1, y);
  }
  return d;
}

/**
 * 這一關最快幾秒走得完（擋傳送用）：照當天最短的路算，比跑步（5.1 m/s）再快一半都算數
 *   🐛 12/26 玩家「跑完迷宮點禮物說要先通過三關」：以前固定 20／30／40 秒，跟著蘑菇跑 10 秒就走完第 1 關 → 被當成作弊、整趟不算
 */
export function mazeMinSec(stage, day) {
  const m = makeMistMaze(stage, day);
  return (bfs(m.n, m.south, m.east, m.inX, m.n - 1)[0][m.outX] * MAZE_CS) / 8;
}

/** 格子 → 世界座標（格子中心） */
export function cellPos(stage, x, y) {
  const S = MAZE_STAGES[stage];
  const W = S.n * MAZE_CS;
  return { x: -W / 2 + (x + 0.5) * MAZE_CS, z: S.z0 - W + (y + 0.5) * MAZE_CS };
}
/** 這一關的範圍 */
export function stageRect(stage) {
  const S = MAZE_STAGES[stage];
  const W = S.n * MAZE_CS;
  return { minX: -W / 2, maxX: W / 2, minZ: S.z0 - W, maxZ: S.z0 };
}
/** 一關的牆 → 一塊塊長方形 { minX, maxX, minZ, maxZ }（碰撞、畫樹籬共用）；第 3 關出口那格先關一道門 */
export function mazeWalls(m) {
  const S = MAZE_STAGES[m.stage];
  const W = m.n * MAZE_CS;
  const x0 = -W / 2;
  const zN = S.z0 - W;
  const t = MAZE_WALL / 2;
  const out = [];
  // 橫的牆（一段一段合併成長條，少一點方塊）
  for (let y = 0; y <= m.n; y++) {
    const z = zN + y * MAZE_CS;
    let run = -1;
    for (let x = 0; x <= m.n; x++) {
      const on = x < m.n && m.south[y][x];
      if (on && run < 0) run = x;
      if (!on && run >= 0) {
        out.push({ minX: x0 + run * MAZE_CS - t, maxX: x0 + x * MAZE_CS + t, minZ: z - t, maxZ: z + t });
        run = -1;
      }
    }
  }
  for (let x = 0; x <= m.n; x++) {
    const xx = x0 + x * MAZE_CS;
    let run = -1;
    for (let y = 0; y <= m.n; y++) {
      const on = y < m.n && m.east[y][x];
      if (on && run < 0) run = y;
      if (!on && run >= 0) {
        out.push({ minX: xx - t, maxX: xx + t, minZ: zN + run * MAZE_CS - t, maxZ: zN + y * MAZE_CS + t });
        run = -1;
      }
    }
  }
  return out;
}
/** 第 3 關出口的星光門（找到兩顆星星石才打開） */
export function starGate(m) {
  const S = MAZE_STAGES[m.stage];
  const W = m.n * MAZE_CS;
  const cx = -W / 2 + (m.outX + 0.5) * MAZE_CS;
  const z = S.z0 - W;
  return { minX: cx - MAZE_CS / 2, maxX: cx + MAZE_CS / 2, minZ: z - 0.3, maxZ: z + 0.3, cx, z };
}
