/**
 * 🛒 熊老闆（作者 11/30）：推著小攤車到處走的收購商。
 *   - 每 15～20 分鐘換一個地方（營火森林、湖畔碼頭、迷霧森林），大家要去找他
 *   - 每天收 5 樣東西（魚、菜園作物、採集物、料理各 1 樣＋雞蛋；垃圾不收，已經有回收桶），每天換、全伺服器一樣（作者 11/30：「魚、蔬菜、垃圾、雞蛋，各種類都能收」）
 *   - 賣東西換松果，每天最多換 MER_CAP 顆（不會讓松果暴增）
 * 前後端共用（伺服器也會讀，只放純資料和計算）。
 */
import { CROPS } from './garden.js';
import { GATHER_ITEMS, isLimited } from './gathering.js';
import { DISHES } from './cooking.js';
import { taipeiDay, open1204 } from './dailySpecial.js';
import { MIST_HUNT_SPOTS } from './miniSpots.js';
import { ENTRANCE_POS } from './entrances.js';
import { FISH } from '../fishing/fishData.js';
import { AQUA_ITEMS, AQUA_FROM, aquaOpen, aquaItemOpen } from './aquatic.js';

/** 🔒 作者 11/30：熊老闆要等以物易物＋限定擺飾做好再一起開 → 先關著（改成 true 才會出現） */
export const MER_ON = !!globalThis.process?.env?.MER_ON; // 本機測試：提早開
/** 🐻 作者 12/3「熊老闆也想本週一起推」：12/4 00:00（台北）開張 */
export const merOn = () => MER_ON || open1204();
export const MER_CAP = 30; // 每天最多換幾顆松果
export const MER_NEAR = 3.2; // 走到多近可以賣
export const MER_STAY = [15, 20]; // 每個地方待幾分鐘（不含走進來、走出去的時間）
export const MER_NAME = '熊老闆';

const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const CROP_POOL = CROPS.filter((c) => !c.night && !c.from);
const GATHER_POOL = GATHER_ITEMS.filter((x) => ['mush', 'fruit', 'flower'].includes(x.type) && x.rarity <= 2 && !x.night && !isLimited(x) && !x.from);
// 🪲🪨🐚 作者 12/2「蟲蟲、石頭、貝殼的用法」：熊老闆每天也收一種蟲、一種石頭、一種貝殼，偶爾收營火寶藏
const BUG_POOL = GATHER_ITEMS.filter((x) => x.type === 'bug' && x.rarity <= 2 && !isLimited(x) && !x.from);
const STONE_POOL = GATHER_ITEMS.filter((x) => x.type === 'stone' && x.rarity <= 2 && !isLimited(x) && !x.from);
const SHELL_POOL = GATHER_ITEMS.filter((x) => x.type === 'shell' && x.rarity <= 2 && !isLimited(x) && !x.from);
const TREASURE_POOL = GATHER_ITEMS.filter((x) => x.type === 'treasure' && x.rarity <= 2 && !isLimited(x) && !x.from);
// 🦐 12/18 水產：每天多收一種蜆仔／蝦子（★1～★2）
const AQUA_POOL = AQUA_ITEMS.filter((x) => x.rarity <= 2 && !x.rare && x.type !== 'jelly'); // 水母是拿來看的，不收
const DISH_POOL = DISHES.filter((d) => !d.month && !d.aq && !d.grill && !d.big && !d.enn && !['moon_soup', 'star_pudding', 'gold_tart', 'lions_mane_soup'].includes(d.id)); // 要稀有材料的不收
/** 🐟 一般的魚（哪裡都釣得到、不是垃圾或魚王、★1～★3）；魚簍用魚的編號存 */
const FISH_POOL = FISH.map((f, i) => i).filter((i) => {
  const f = FISH[i];
  return !f.where && !f.when && !f.month && !f.junk && !f.legend && f.keep !== false && f.rarity <= 3;
});


/** 一個多少松果 */
const cropPrice = (c) => c.seed + 1; // 種子 1 → 2 顆、種子 4 → 5 顆
const gatherPrice = (x) => (x.rarity >= 2 ? 4 : 2);
const DISH_PRICE = 6;
const fishPrice = (f) => [0, 2, 3, 5][f.rarity] ?? 2;
const EGG_PRICE = 2;
const DUCK_FROM = '2027-02-03';
const DUCK_PRICE = 3; // 一天最多撿 1 顆，比雞蛋少見
const SALT_PRICE = 5; // 要醃 24 小時
const TREASURE_PRICE = 10;

/**
 * 今天收什麼：[{ id, kind, icon, zh, price }]（台北日期決定，大家一樣）
 *   kind：fish（魚簍 fk，id 是 f＋魚的編號）、crop／gather／egg（採集籃 bk）、dish（料理 dish）
 */
export function merchantWants(day = taipeiDay().key) {
  const h = hash(`mer-${day}`);
  const c = CROP_POOL[h % CROP_POOL.length];
  const g = GATHER_POOL[(h >>> 8) % GATHER_POOL.length];
  const d = DISH_POOL[(h >>> 16) % DISH_POOL.length];
  const fi = FISH_POOL[(h >>> 4) % FISH_POOL.length];
  return [
    { id: `f${fi}`, kind: 'fish', icon: '🐟', zh: FISH[fi].zh ?? FISH[fi].name, price: fishPrice(FISH[fi]) },
    { id: c.id, kind: 'crop', icon: c.icon, zh: c.zh, price: cropPrice(c) },
    { id: g.id, kind: 'gather', icon: g.icon, zh: g.zh, price: gatherPrice(g) },
    { id: d.id, kind: 'dish', icon: d.icon, zh: d.zh, price: DISH_PRICE },
    { id: 'egg', kind: 'egg', icon: '🥚', zh: '雞蛋', price: EGG_PRICE },
    // 🪺🧂 2027/2/3 起（作者 12/15 規劃）：鴨蛋、鹹鴨蛋每天都收；每天最多換 MER_CAP 顆照舊，不會多發松果
    ...(day >= DUCK_FROM ? [{ id: 'duck_egg', kind: 'egg', icon: '🪺', zh: '鴨蛋', price: DUCK_PRICE }, { id: 'salt_egg', kind: 'egg', icon: '🧂', zh: '鹹鴨蛋', price: SALT_PRICE }] : []),
    ...[BUG_POOL[(h >>> 3) % BUG_POOL.length], STONE_POOL[(h >>> 11) % STONE_POOL.length], SHELL_POOL[(h >>> 19) % SHELL_POOL.length]].map((x) => ({ id: x.id, kind: 'gather', icon: x.icon, zh: x.zh, price: gatherPrice(x) })),
    ...(day >= AQUA_FROM || aquaOpen() ? [AQUA_POOL.filter((x) => day >= x.from || aquaItemOpen(x))].map((p) => p[(h >>> 13) % p.length]).map((x) => ({ id: x.id, kind: 'gather', icon: x.icon, zh: x.zh, price: gatherPrice(x) })) : []),
    ...(h % 3 === 0 ? [TREASURE_POOL[(h >>> 7) % TREASURE_POOL.length]].map((x) => ({ id: x.id, kind: 'gather', icon: x.icon, zh: x.zh, price: TREASURE_PRICE })) : []), // 🏮 營火寶藏：大約 3 天收 1 次
  ];
}
/** 這一樣東西放在哪一個袋子、用什麼鍵（伺服器扣東西、算我有幾個用） */
export function merBag(w, wal) {
  if (w.kind === 'fish') return [(wal.fk ??= {}), w.id.slice(1)];
  if (w.kind === 'dish') return [(wal.dish ??= {}), w.id];
  return [(wal.bk ??= {}), w.id];
}

/**
 * 熊老闆會去的地方：房間 → 擺攤的位置（推車在他右手邊）。
 *   gate：他從哪裡推著車走進來、離開時走回哪裡（作者 11/30：走進來再停下）
 *   營火森林的路線都檢查過：直線不會穿過營火圓木、營火河畔
 */
const fg = (id) => ENTRANCE_POS[id](-2.4);
const MIST_GATE = { x: 0, z: 12.6 };
export const MER_ROOMS = {
  forest_main: {
    zh: '營火廣場',
    spots: [
      { x: 10.5, z: 0, gate: fg('lake_dock') },
      { x: 7.7, z: 13.4, gate: fg('mist_forest') },
      { x: -12.3, z: 9.4, gate: fg('tent_social') },
      { x: 12, z: -5, gate: fg('tent_focus') },
      { x: -7.7, z: -13.4, gate: fg('campground') },
    ],
  },
  lake_dock: { zh: '湖畔碼頭', spots: [{ x: -4.5, z: 5.6, gate: { x: 0, z: 7.6 } }, { x: 4.5, z: 5.6, gate: { x: 0, z: 7.6 } }] },
  mist_forest: { zh: '迷霧森林', spots: MIST_HUNT_SPOTS.slice(0, 6).map((p) => ({ ...p, gate: MIST_GATE })) },
};
export const MER_SPEED = 0.9; // 推車走路的速度（公尺／秒）

/**
 * 🔄 以物易物（作者 11/30 規劃、12/2 做）：用東西跟熊老闆換 5 款限定擺飾，不用松果、小舖買不到。
 *   每天只擺 1 款出來換（5 款輪流，台北日期決定，大家一樣）；同一款每人只能換 1 個。
 *   need：採集籃（跟手作一樣的寫法）；fish：保冷箱任意魚幾條；dish：任意料理幾份；每款涵蓋魚、菜、雞蛋、料理、蟲石貝
 */
export const MER_TRADES = [
  { id: 'mer_doll', need: [{ id: 'egg', n: 5 }], dish: 3, fish: 0 },
  { id: 'mer_crate', need: [{ type: 'fruit', n: 6 }, { type: 'veg', n: 4 }], dish: 0, fish: 0 },
  { id: 'mer_scale', need: [{ type: 'stone', n: 4 }, { id: 'egg', n: 2 }], dish: 0, fish: 5 },
  { id: 'mer_parasol', need: [{ type: 'shell', n: 4 }, { type: 'flower', n: 4 }, { type: 'bug', n: 2 }], dish: 0, fish: 0 },
  { id: 'mer_cart', need: [{ type: 'veg', n: 3 }, { id: 'driftwood', n: 2 }], dish: 1, fish: 5 },
];
export const MER_TRADE_BY_ID = Object.fromEntries(MER_TRADES.map((x) => [x.id, x]));
/** 今天擺出來換的那一款 */
export function merTradeToday(day = taipeiDay().key) {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
  const pool = merPool(day);
  return pool[((n % pool.length) + pool.length) % pool.length];
}

/** 🏅 5 款都換到送的隱藏獎勵（作者 12/2 選 2） */
export const MER_BONUS = 'mer_sign';
/**
 * 🗓️ 每月限定（作者 12/2 選 1）：那個月每天都能換（每人 1 個），月份過了就加進每天輪流的那幾款。
 *   要加新的月份：在這裡加一行（家具也要在 furnitureCatalog.js 加，id 只能往後加）
 */
export const MER_MONTHLY = {
  '2026-12': { id: 'mer_snowman', need: [{ type: 'stone', n: 2 }, { id: 'egg', n: 3 }], dish: 1, fish: 3 },
};
for (const m of Object.values(MER_MONTHLY)) MER_TRADE_BY_ID[m.id] = m;
/** 這個月的限定（沒有就 null） */
export const merMonthly = (day = taipeiDay().key) => MER_MONTHLY[day.slice(0, 7)] ?? null;
/** 每天輪流的：基本 5 款＋已經過去的每月限定 */
export const merPool = (day = taipeiDay().key) => [...MER_TRADES, ...Object.entries(MER_MONTHLY).filter(([ym]) => ym < day.slice(0, 7)).map(([, x]) => x)];

/**
 * 📋 熊老闆的委託（作者 12/2 選 4）：今天那款已經換過的人，改接每日小委託；完成送 1 包魚餌（不給松果，不會讓松果變多）
 */
const JOBS = [
  { id: 'j_fish', need: [], fish: 6, dish: 0, lure: 'glow' },
  { id: 'j_bugstone', need: [{ type: 'bug', n: 3 }, { type: 'stone', n: 2 }], fish: 0, dish: 0, lure: 'deep' },
  { id: 'j_dish', need: [], fish: 0, dish: 2, lure: 'glow' },
  { id: 'j_eggveg', need: [{ id: 'egg', n: 4 }, { type: 'veg', n: 2 }], fish: 0, dish: 0, lure: 'deep' },
  { id: 'j_shell', need: [{ type: 'shell', n: 4 }], fish: 0, dish: 0, lure: 'glow' },
  { id: 'j_forage', need: [{ type: 'fruit', n: 4 }, { type: 'flower', n: 3 }], fish: 0, dish: 0, lure: 'deep' },
];
export const merJobToday = (day = taipeiDay().key) => JOBS[hash(`job-${day}`) % JOBS.length];
