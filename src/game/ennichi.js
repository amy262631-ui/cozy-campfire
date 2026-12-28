import { RACE_POOL } from './miniSpots.js';
import { tzFmt } from './tzFmt.js';

/**
 * 🏮 營地緣日（作者 12/19；設計在 docs/設計_營地緣日.md）。純資料，前端和伺服器都讀這個檔。
 *   地點：森林樹屋那一側、大湖後面，邊界往外推，叫「緣日廣場」（作者 12/19 09:46：平常也開著，金松果也會跑到那邊）
 *   時間：每月 2 場，一場兩晚（週五＋週六），晚上 6 點～12 點
 */
export { ENNICHI_FROM, ENNICHI_DATES, ENNICHI_HOURS, ennLampId, isLongEnn } from './ennichiDates.js'; // 日期另放小檔（家具目錄也要用，不要拖一串進來）
import { ENNICHI_FROM, ENNICHI_DATES, ENNICHI_HOURS } from './ennichiDates.js';

const TP = { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' };
function tpNow(now) {
  const p = Object.fromEntries(tzFmt('en-CA', TP).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
/** 測試：網址 ?ennichi=1（只有自己的畫面）、伺服器 ENNICHI_TEST=1（Render 不要設） */
function testOn() {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('ennichi') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  return globalThis.process?.env?.ENNICHI_TEST === '1';
}
/** 現在是不是緣日的晚上；回傳 { on, day, night: 0 起（第幾晚）, set: 第幾場 } */
export function ennichiNow(now = new Date()) {
  const { day, hour } = tpNow(now);
  if (testOn()) return { on: true, day, night: 0, set: 0, test: true };
  if (day < ENNICHI_FROM) return { on: false, day };
  const set = ENNICHI_DATES.findIndex((d) => d.includes(day));
  const on = set >= 0 && hour >= ENNICHI_HOURS[0] && hour < ENNICHI_HOURS[1];
  return { on, day, set, night: set >= 0 ? ENNICHI_DATES[set].indexOf(day) : -1 };
}
export const ennichiOn = (now) => ennichiNow(now).on;
/** 下一場（看板、預告用）：那一場的每一天，或 null */
export function nextEnnichi(now = new Date()) {
  const { day } = tpNow(now);
  return ENNICHI_DATES.find((d) => d.at(-1) >= day) ?? null;
}

// ---------- 緣日廣場的位置（角度＝從營火看出去的方向，跟 forestRoom 的入口一樣：x = sin(a)·r、z = cos(a)·r） ----------
const polar = (a, r) => ({ x: +(Math.sin(a) * r).toFixed(2), z: +(Math.cos(a) * r).toFixed(2) });
/** 廣場範圍：往樹屋那條路（−2.2）的北邊、大湖後面 */
export const ENNICHI_ZONE = { a0: -2.05, a1: -1.15, rIn: 13.2, rOut: 23.5 };
const BASE_R = 18; // 原本的邊界（World.js PLAY_RADIUS）
const EDGE = 0.14; // 廣場兩側邊界慢慢變寬（不要一步從 18 跳到 23.5）
const angOf = (x, z) => Math.atan2(x, z);
/** 這個方向最遠能走到哪（World.js 擋邊界用） */
export function zoneMaxR(x, z) {
  const a = angOf(x, z);
  const { a0, a1, rOut } = ENNICHI_ZONE;
  const out = a < a0 ? a0 - a : a > a1 ? a - a1 : 0;
  if (out >= EDGE) return BASE_R;
  const k = 1 - out / EDGE;
  return BASE_R + (rOut - BASE_R) * k * k * (3 - 2 * k);
}
/** 廣場裡不長樹、不放石頭（多留 1 公尺） */
export function inEnnichiZone(x, z, pad = 0) {
  const r = Math.hypot(x, z);
  const a = angOf(x, z);
  const { a0, a1, rIn, rOut } = ENNICHI_ZONE;
  return r > rIn - 1 - pad && r < rOut + 1.2 + pad && a > a0 - 0.1 && a < a1 + 0.1;
}
/** 從營火繞過湖北邊到廣場的新小路（幾個轉折點） */
export const ENNICHI_PATH = [{ x: -3.2, z: 1.6 }, { x: -8.0, z: 4.2 }, { x: -12.6, z: 3.4 }, { x: -15.2, z: 1.0 }];

/** 攤位（面向營火那一側，玩家站在攤位前面靠營火那邊玩）；front＝站哪裡按 E */
export const ENNICHI_STALLS = [
  { id: 'goldfish', a: -1.42, r: 19.6 },
  { id: 'shoot', a: -1.78, r: 19.6 },
].map((s) => ({ ...s, ...polar(s.a, s.r), front: polar(s.a, s.r - 1.8) }));
/** 📸 探頭拍照看板：兩排燈籠中間、兩間攤位中間；正面朝營火，人站到後面把臉放進洞裡（洞離中心左右 0.5） */
export const ENNICHI_PHOTO = { a: -1.6, ...polar(-1.6, 18.0), holes: [-0.5, 0.5], holeY: 0.86 };
/** 緣日看板：新小路走進廣場的地方 */
export const ENNICHI_BOARD = { a: -1.2, ...polar(-1.2, 14.4) };

/**
 * 紅燈籠：兩排（內 16、外 21.8 公尺），作者 12/19 09:42「注意金松果跑步阻擋」
 *   → 金松果／燈籠賽跑可能放的點（RACE_POOL）2.4 公尺內不放燈籠
 */
export const ENNICHI_LANTERNS = [16.0, 21.8]
  .flatMap((r, row) => Array.from({ length: 8 }, (_, i) => ({ row, i, ...polar(-1.25 + (-1.92 + 1.25) * (i / 7), r) })))
  .filter((p) => !RACE_POOL.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.4))
  .filter((p) => !ENNICHI_STALLS.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 2.2))
  .filter((p) => !(p.row === 0 && ENNICHI_STALLS.some((s) => Math.abs(angOf(p.x, p.z) - s.a) * 16 < 0.6))) // 12/28 攤位正前方不插燈籠（柱子剛好擋在畫面中間）
  .filter((p) => Math.hypot(ENNICHI_PHOTO.x - p.x, ENNICHI_PHOTO.z - p.z) > 1.8);

// ---------- 🐠 撈金魚（第 2 批：作者 12/19 09:53「繼續」） ----------
/** 金魚 4 種：w＝出現的比例、tk＝換幾張祭典券、hard＝要多準（越大越難，網子中心多近才撈得到）、sp＝游多快、hurt＝撈起來傷網多少 */
export const GOLDFISH = [
  { id: 'gf_red', icon: '🐠', zh: '紅金魚', w: 60, tk: 1, hard: 0, sp: 1, hurt: 16, color: '#ff6a2a' },
  { id: 'gf_kohaku', icon: '🐠', zh: '紅白金魚', w: 25, tk: 2, hard: 0.1, sp: 1.1, hurt: 19, color: '#fff3ea', spot: '#ff5a2a' },
  { id: 'gf_black', icon: '🐟', zh: '黑出目金', w: 12, tk: 3, hard: 0.2, sp: 0.85, hurt: 24, color: '#2a2a32' },
  { id: 'gf_gold', icon: '✨', zh: '金色金魚', w: 3, tk: 10, hard: 0.35, sp: 1.5, hurt: 28, color: '#ffd34a', rare: true },
];
export const GOLDFISH_BY_ID = Object.fromEntries(GOLDFISH.map((g) => [g.id, g]));
export const GF_FREE = 3; // 每晚免費幾次（作者：每場免費 3 次 → 一場兩晚，每晚 3 次）
export const GF_PRICE = 5; // 之後一次幾顆松果
export const GF_TANK = 12; // 水槽裡一次幾條
export const GF_MAX = 8; // 一次最多撈幾條（伺服器再擋一次）
export const GF_IN_TANK = 5; // 🐟 金魚缸裡游幾條（作者 12/19 10:16「金魚可以放 3～5 隻」→ 最新帶回家的 5 條）
export const GF_NEAR = 3.2; // 離攤位前面多近才能玩
/** 伺服器出這一局水槽裡有哪些金魚 */
export function gfRoll(rand = Math.random) {
  const tot = GOLDFISH.reduce((a, g) => a + g.w, 0);
  return Array.from({ length: GF_TANK }, () => {
    let r = rand() * tot;
    for (const g of GOLDFISH) if ((r -= g.w) <= 0) return g.id;
    return GOLDFISH[0].id;
  });
}

// ---------- ✅ 每晚 3 題任務、🐟 全營地目標 ----------
/** 任務題庫（ev＝伺服器記哪件事；射的的題目第 3 批再加進來） */
export const ENN_TASKS = [
  { id: 'gf3', zh: '撈到 3 條金魚', ev: 'gf', need: 3 },
  { id: 'gf6', zh: '撈到 6 條金魚', ev: 'gf', need: 6 },
  { id: 'gfRare', zh: '撈到一條黑出目金或金色金魚', ev: 'gfRare', need: 1 },
  { id: 'gfPlay2', zh: '玩 2 次撈金魚', ev: 'gfPlay', need: 2 },
  { id: 'wood3', zh: '幫營火添柴 3 次', ev: 'wood', need: 3 },
  { id: 'keep1', zh: '帶一條金魚回家', ev: 'keep', need: 1 },
  { id: 'trade1', zh: '用金魚換一次祭典券', ev: 'trade', need: 1 },
  // 🎯 12/19 第 3 批：射的、小吃
  { id: 'shoot2', zh: '玩 2 局射的', ev: 'shootPlay', need: 2 },
  { id: 'shootWin', zh: '射的打倒一樣獎品', ev: 'shootWin', need: 1 },
  { id: 'snack1', zh: '換一份祭典小吃', ev: 'snack', need: 1 },
];
export const ENN_TASK_TK = 2; // 每題幾張祭典券
export const ENN_ALL_TK = 3; // 3 題全做完再加幾張
/** 這一晚的 3 題（同一天大家一樣；至少一題不是撈金魚） */
export function ennTasksOf(day) {
  let h = 7;
  for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
  const pool = [...ENN_TASKS];
  const pick = [];
  while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  if (pick.every((x) => x.ev.startsWith('gf'))) pick[2] = ENN_TASKS.find((x) => !x.ev.startsWith('gf') && !pick.includes(x));
  return pick;
}
/** 🐟 全營地目標：一場兩晚，大家一起撈到幾條（作者還沒定人數，先 300；伺服器 ENN_GOAL 可以改） */
export const ENN_GOAL = 300;
export const ENN_GOAL_LONG = 900; // 🧧 新春緣日連開 7 晚：目標放大
export const ENN_GOAL_TK = 5; // 達成時，有撈過的人每人幾張

// ---------- 🛒 緣日商店（第 4 批：作者 12/19 10:24；1/14 起在緣日看板買，平常也買得到） ----------
/** 工具（買一次永久）：職人撈網＝撈金魚紙網耐用 40%；強光手電筒＝夜間照水光圈變大（2 月照蟲也用這支） */
export const ENN_TOOLS = [
  { id: 'gf_net', icon: '🐠', zh: '職人撈網', price: 300, how: '撈金魚的紙網耐用 40%（永久）' },
  { id: 'torch2', icon: '🔦', zh: '強光手電筒', price: 500, how: '夜間照水的光照得更遠更寬（2 月照蟲也用得到）' },
];
export const ENN_TOOL_BY_ID = Object.fromEntries(ENN_TOOLS.map((x) => [x.id, x]));
export const GF_NET_K = 0.6; // 職人撈網：紙網變弱的速度 ×0.6

// ---------- 🛠️ 緣日手作（作者 12/19 10:22「材料盡量用大家身上的垃圾，熊老闆每日有限量」） ----------
/** 🐻 熊老闆 1/14 起多賣的兩樣材料（每人每天各 2 個） */
export const ENN_MATS = [
  { id: 'enn_cloth', icon: '🧵', zh: '祭典紅布', price: 15 },
  { id: 'enn_gold', icon: '✨', zh: '金箔紙', price: 30 },
];
export const ENN_MAT_BY_ID = Object.fromEntries(ENN_MATS.map((x) => [x.id, x]));
export const ENN_MAT_DAY = 2;
/**
 * 手作清單：need＝[材料 id, 幾個]（垃圾先從垃圾袋拿、再從採集籃拿；🧵✨ 從熊老闆買的材料拿）；pc＝還要加多少松果
 *   kind 'furn'＝家具（放進帳篷背包）；'yard'＝門口擺設
 */
export const ENN_CRAFTS = [
  { id: 'enn_pinwheel', kind: 'furn', icon: '🎐', zh: '寶特瓶風車', need: [['pet_bottle', 3], ['straw', 2]], pc: 0 },
  { id: 'enn_canlamps', kind: 'furn', icon: '🥫', zh: '鋁罐燈籠串', need: [['can', 4], ['fishing_line', 1]], pc: 0 },
  { id: 'enn_tirepond', kind: 'furn', icon: '🛞', zh: '輪胎金魚盆', need: [['tire', 1], ['plastic_bag', 2]], pc: 0 },
  { id: 'enn_yatai', kind: 'yard', icon: '🏮', zh: '屋台攤位', need: [['chopsticks', 6], ['lunchbox', 2], ['enn_cloth', 1]], pc: 100 },
  { id: 'enn_mikoshi', kind: 'yard', icon: '⛩️', zh: '小神轎', need: [['chopsticks', 10], ['can', 6], ['enn_gold', 2], ['enn_cloth', 2]], pc: 1000 },
];
export const ENN_CRAFT_BY_ID = Object.fromEntries(ENN_CRAFTS.map((x) => [x.id, x]));
/** 身上有幾個（垃圾袋＋採集籃＋熊老闆材料） */
export const ennHave = (wal, id) => (wal?.tbag?.[id] ?? 0) + (wal?.bk?.[id] ?? 0) + (wal?.emat?.[id] ?? 0);

// ---------- 🎯 射的、🎐 抽籤、🎁 兌換架、🍡 小吃（第 3 批：作者 12/19 10:22「都執行」、10:24 祭典券用法可以） ----------
/** 🎁 緣日限定小物（家具；射的獎品、抽籤、兌換架都出這些）：hard＝射的時要幾發才會倒（1～3）、tk＝兌換架幾張 */
export const ENN_PRIZES = [
  { id: 'enn_yoyo', icon: '🎈', zh: '水風船溜溜球', tk: 10, hard: 1, w: 34 },
  { id: 'enn_ramune', icon: '🫧', zh: '彈珠汽水擺飾', tk: 12, hard: 1, w: 28 },
  { id: 'enn_daruma', icon: '🔴', zh: '迷你達摩', tk: 15, hard: 2, w: 20 },
  { id: 'enn_gflamp', icon: '🐠', zh: '金魚提燈', tk: 20, hard: 2, w: 12 },
  { id: 'enn_foxdoll', icon: '🦊', zh: '小狐狸公仔', tk: 30, hard: 3, w: 6 },
];
export const ENN_PRIZE_BY_ID = Object.fromEntries(ENN_PRIZES.map((x) => [x.id, x]));
export const SHOOT_FREE = 3; // 射的每晚免費幾局
export const SHOOT_PRICE = 5;
export const SHOOT_SHOTS = 3; // 一局 3 發
/** 🍡 祭典小吃（用祭典券換；放進「我的料理」，也在料理圖鑑裡，cooking.js 有同 id 的料理） */
export const ENN_SNACKS = [
  { id: 'apple_candy', icon: '🍎', zh: '蘋果糖', tk: 1, color: 0xd8262a },
  { id: 'cotton_candy', icon: '🍭', zh: '棉花糖', tk: 1, color: 0xffc8dc },
  { id: 'yakisoba', icon: '🍜', zh: '炒麵', tk: 2, color: 0xa86a3a },
  { id: 'fest_corn', icon: '🌽', zh: '醬烤玉米', tk: 2, color: 0xe8b830 },
];
export const ENN_SNACK_BY_ID = Object.fromEntries(ENN_SNACKS.map((x) => [x.id, x]));
export const ENN_LOT_TK = 3; // 🎐 抽籤一次幾張
/** 抽籤：60% 小吃（放進我的料理）、40% 小物（照 w 比例，小狐狸最少） */
export function ennLotRoll(rand = Math.random) {
  if (rand() < 0.6) return { snack: ENN_SNACKS[Math.floor(rand() * ENN_SNACKS.length)].id };
  const tot = ENN_PRIZES.reduce((a, x) => a + x.w, 0);
  let r = rand() * tot;
  for (const x of ENN_PRIZES) if ((r -= x.w) <= 0) return { prize: x.id };
  return { prize: ENN_PRIZES[0].id };
}
/** 射的架子：伺服器每局排 5 格（三樣小的＋一樣中的＋一樣大的，位置打亂） */
export function shootShelf(rand = Math.random) {
  const pick = (ids) => ids[Math.floor(rand() * ids.length)];
  const list = [pick(['enn_yoyo', 'enn_ramune']), pick(['enn_yoyo', 'enn_ramune']), pick(['enn_ramune', 'enn_yoyo']), pick(['enn_daruma', 'enn_gflamp']), rand() < 0.5 ? 'enn_foxdoll' : pick(['enn_daruma', 'enn_gflamp'])];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
