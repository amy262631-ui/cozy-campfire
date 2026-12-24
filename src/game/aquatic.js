/**
 * 🦐 水中生物（作者 12/7 方向、12/11 定案「少做幾種抓法，每一種感覺不一樣；全部接現有系統」）
 *
 *   第一批（12/18 開）：
 *     🐚 摸蜆仔：湖畔水邊冒泡泡的地方按 E（用採集系統：type 'clam'，gathering.js CLAM_SPOTS）
 *        👥 附近一起摸的人越多，黃金蜆越容易出現（clamPick）
 *     🪤 水底籠子：碼頭兩邊的放籠點按 E 放、掛一個餌，CAGE_MIN 分鐘後回來收（伺服器 handlers/aquaCage.js）
 *        餌：🐛 蟲蟲（多抓一隻）、🐟 任意魚（稀有的比較多）、🥕 蔬菜（普通）
 *     🫧 蝦蟹缸：新家具，放自己抓過的水中生物（furnitureCatalog aq）
 *   第二批（12/25 開）：
 *     🔦 夜間照水：晚上 6 點～早上 6 點，湖畔岸邊冒出發光的螃蟹、岸邊淺水（少數在碼頭兩邊）飄著水母，站在岸上按 E 撈（同一區大家看到同一批，先到先撈）
 *        👥 湖畔的人越多，冒得越快、越多，月光蟹、極光水母也比較常出現（伺服器 handlers/nightWater.js）
 *        幾分鐘沒人撈就自己離開（螃蟹鑽回沙裡、水母沉下去）
 *   之後：1 月中釣蝦場
 *
 *   抓到的都放採集籃（gathering.js 的 aq 種類），料理、熊老闆照舊；圖鑑另外一頁「🦐 水中生物」（AquaDex.js）
 *   前後端共用（伺服器也會讀，只放純資料和計算）
 */
import { GATHER_ITEMS, isNight } from './gathering.js';
import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）

export const AQUA_FROM = '2026-12-13'; // 作者 12/12 14:54：原本 12/18，改成跟 12/13 凌晨 4 點那包一起開
/** 開了沒（本機測試：網址 ?aqua=1、伺服器 AQUA_TEST=1） */
export function aquaOpen(now = new Date()) {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('aqua') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  if (globalThis.process?.env?.AQUA_TEST === '1') return true;
  return tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now) >= AQUA_FROM;
}

export const NIGHT_FROM = '2026-12-13'; // 作者 12/12 14:54：原本 12/25，改成跟 12/13 凌晨 4 點那包一起開
const tpDay = (now) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
const testOn = (q, env) => {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get(q) === '1') return true;
  } catch {
    /* 伺服器 */
  }
  return globalThis.process?.env?.[env] === '1';
};
/** 🔦 夜間照水那一天到了沒（不管白天晚上；本機測試：網址 ?aqnight=1、伺服器 AQNIGHT_TEST=1） */
export const nightDayOpen = (now = new Date()) => testOn('aqnight', 'AQNIGHT_TEST') || tpDay(now) >= NIGHT_FROM;
/** 🔦 現在照得到嗎（12/25 起的晚上 6 點～早上 6 點；測試開關＝一直是晚上） */
export const nightWaterOn = (now = new Date()) => testOn('aqnight', 'AQNIGHT_TEST') || (tpDay(now) >= NIGHT_FROM && isNight(now));
/** 這一隻水中生物開放了沒（圖鑑、熊老闆、蝦蟹缸用） */
const LATER_TEST = { '2026-12-25': ['tide', 'TIDE_TEST'], '2027-01-01': ['octo', 'OCTO_TEST'], '2027-01-08': ['shrimp', 'SHRIMP_TEST'] }; // 🦪 12/25 潮間帶 // 🐙 1/1 章魚、🎣 1/8 釣蝦場的測試開關（作者 12/12 14:54 各提早一週）
export const aquaItemOpen = (x, now = new Date()) =>
  x?.from > NIGHT_FROM ? testOn(...(LATER_TEST[x.from] ?? ['shrimp', 'SHRIMP_TEST'])) || tpDay(now) >= x.from : x?.from === NIGHT_FROM ? nightDayOpen(now) || aquaOpen(now) : aquaOpen(now); // 1/8 之後的：照自己的日期

/** 水中生物（圖鑑頁、蝦蟹缸用） */
export const AQUA_ITEMS = GATHER_ITEMS.filter((x) => x.aq);
/**
 * 🪼 12/13 撈水母（作者 12/13「更有特色」）：照到水母按 E → 撈網小遊戲（ui/JellyNet.js）
 *   水母在浮沉條上一上一下，浮到亮的那一段按「撈」；照稀有度要撈中幾次、多快、亮的那段多寬
 *   沒撈中 JELLY_MISS 次、或連點 → 水母散掉消失；同一隻同時只有一個人撈（伺服器 hold）
 *   ★3 極光水母：亮的那段每次換位置，撈到全營地公告
 */
export const JELLY_NET = {
  1: { need: 1, period: 2.2, w: 0.26 },
  2: { need: 2, period: 1.7, w: 0.2 },
  3: { need: 3, period: 1.4, w: 0.16, move: true },
};
export const jellyNet = (id) => JELLY_NET[AQUA_BY_ID[id]?.rarity] ?? JELLY_NET[1];
export const JELLY_MISS = 3;
export const JELLY_HOLD_MS = 25000; // 撈一隻最多多久（伺服器幫你留著，別人不能撈）
export const JELLY_MIN_MS = 300; // 每撈中一次至少要這麼久（伺服器擋太快的）；12/13 檢查：極光水母亮段會換位置，手快的人 3 下可能 1.2 秒內撈完 → 600 會誤判，改 300（前端連點間隔也是 0.3 秒）
export const AQUA_BY_ID = Object.fromEntries(AQUA_ITEMS.map((x) => [x.id, x]));

// ---------- 🐚 摸蜆仔 ----------
/** 摸過的泡泡多久冒回來（1.5～3 小時，比蘑菇快） */
export const clamRegrowMs = () => 1.5 * 3600e3 * (1 + Math.random());
/**
 * 摸到哪一種：附近一起摸的人越多（自己也算），黃金蜆越容易出現
 *   1 人 ×1、2 人 ×2、3 人 ×3.5、4 人以上 ×5
 */
export const CLAM_TOGETHER_R = 6;
export function clamPick(together = 1, rand = Math.random) {
  const pool = AQUA_ITEMS.filter((x) => x.type === 'clam');
  const goldMul = together >= 4 ? 5 : together >= 3 ? 3.5 : together >= 2 ? 2 : 1;
  const w = (x) => [0, 14, 3, 0.4][x.rarity] * (x.id === 'aq_goldclam' ? goldMul : 1);
  let r = rand() * pool.reduce((a, x) => a + w(x), 0);
  for (const x of pool) if ((r -= w(x)) <= 0) return x;
  return pool[0];
}

// ---------- 🪤 水底籠子 ----------
export const CAGE_PRICE = 30;
export const CAGE_MIN = 60; // 放下去幾分鐘可以收
export const CAGE_SLOTS = 2; // 同時放幾個（月票多 1 個）
export const CAGE_SLOTS_PASS = 3;
/** 放籠點：碼頭兩邊（站在碼頭上按 E）；只能往後加（伺服器用第幾個記） */
export const CAGE_SPOTS = [
  { x: -1.45, z: -1.2 }, { x: 1.45, z: -2.4 }, { x: -1.45, z: -3.6 }, { x: 1.45, z: -4.8 }, { x: -1.45, z: -5.6 }, { x: 1.45, z: -0.4 },
];
export const CAGE_NEAR = 1.6;
/** 餌：從採集籃（蟲、蔬菜）或保冷箱（魚）拿一個 */
export const BAITS = [
  { id: 'bug', icon: '🐛', zh: '蟲蟲', desc: '多抓一隻', need: { type: 'bug', n: 1 } },
  { id: 'fish', icon: '🐟', zh: '任意一條魚', desc: '稀有的比較多', fish: 1 },
  { id: 'veg', icon: '🥕', zh: '蔬菜', desc: '普通', need: { type: 'veg', n: 1 } },
];
export const BAIT_BY_ID = Object.fromEntries(BAITS.map((b) => [b.id, b]));
/** 收籠：抓到哪些（2～3 隻；蟲蟲多 1 隻；魚餌稀有的 ×3） */
export function cageCatch(bait, rand = Math.random) {
  const pool = AQUA_ITEMS.filter((x) => x.type === 'shrimp');
  const rareMul = bait === 'fish' ? 3 : 1;
  const w = (x) => (x.rare ? 0.25 : [0, 14, 4, 0.8][x.rarity]) * (x.rarity >= 3 ? rareMul : 1);
  const total = pool.reduce((a, x) => a + w(x), 0);
  const n = 2 + (rand() < 0.4 ? 1 : 0) + (bait === 'bug' ? 1 : 0);
  const out = [];
  for (let k = 0; k < n; k++) {
    let r = rand() * total;
    let got = pool[0];
    for (const x of pool) if ((r -= w(x)) <= 0) {
      got = x;
      break;
    }
    out.push(got.id);
  }
  return out;
}
/** 第一次抓到送的松果（跟採集一樣照稀有度） */
export const AQUA_FIRST_GAIN = [0, 2, 4, 8];

// ---------- 🦐 蝦蟹缸（家具 aq_tank：it.fish＝放進去的生物 id）----------
/** 這隻可以放進這個缸嗎（抓過才行）→ 可以就回傳 id */
export const aqTankFish = (tank, id, gdex) => (tank?.aq && AQUA_BY_ID[id] && gdex?.[id] ? id : undefined);

// ---------- 🔦 夜間照水（12/25）----------
export const NW_NEAR = 1.6; // 走到多近可以撈
export const NW_LIFE = [150, 240]; // 冒出來以後待幾秒（沒人撈就離開）
export const NW_EVERY = [35, 65]; // 一個人的時候，幾秒冒一隻
/** 湖畔有 n 個人：冒得多快（×）、同時最多幾隻、稀有的 × 幾 */
export const nwSpeed = (n) => Math.min(1 + 0.35 * Math.max(0, n - 1), 3);
export const nwMax = (n) => 3 + Math.min(Math.max(n, 1), 5);
export const nwRareMul = (n) => Math.min(1 + 0.5 * Math.max(0, n - 1), 3);
/** 冒在哪裡：螃蟹在岸邊沙地（z 1.8～3.2，避開碼頭）；水母大多在岸邊淺水（站在岸上 z 1.6 伸手撈得到），少數在碼頭兩邊 */
export function nwSpot(kind, rand = Math.random, lowTide = false) {
  const side = rand() < 0.5 ? -1 : 1;
  const W = 11.8; // 🏖️ 12/18 海岸線延伸（左右 9 → 14）：螃蟹、水母也冒到新的那兩段（原本 7）
  if (kind === 'crab') return { x: side * (1.8 + rand() * W), z: 1.8 + rand() * 1.4 };
  // 🦪 12/25 潮間帶退水時，岸邊淺水變成濕沙 → 水母只冒在碼頭兩邊、濕沙外面的水裡
  if (lowTide) return { x: side * (1.6 + rand() * 0.55), z: -1.9 - rand() * 3.9 };
  // 作者 12/11「岸邊」：水母大多冒在岸邊淺水（站在岸上伸手撈），少數在碼頭兩邊
  if (rand() < 0.3) return { x: side * (1.6 + rand() * 0.55), z: -0.4 - rand() * 5.4 };
  return { x: side * (1.8 + rand() * W), z: 0.35 + rand() * 0.45 }; // 🌊 淺灘水裡（岸上伸手、或走進水裡撈）
}
/**
 * 作者 12/11「淺灘的動物不要跟垃圾混在一起」：冒出來的位置跟垃圾、石頭貝殼蜆仔點、籠子木樁、其他螃蟹水母保持距離
 *   avoid：{ trash: [{x,z}], spots: [{x,z}], live: [{x,z}] }；試 20 次都太擠就這次先不冒（下一輪再試）
 */
export const NW_GAP = { trash: 2.0, spots: 0.9, live: 1.6 }; // 採集點、木樁只要不疊在一起（按 E 會撈最近的那個）
export function nwSpotFree(kind, avoid, rand = Math.random, lowTide = false) {
  for (let i = 0; i < 20; i++) {
    const p = nwSpot(kind, rand, lowTide);
    if (avoid.block?.(p)) continue; // 🦐 1/8 蝦池開了：岸邊靠池子那段不冒螃蟹（免得擋在湖那側的座位前）
    const ok = Object.entries(NW_GAP).every(([k, r]) => (avoid[k] ?? []).every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= r));
    if (ok) return p;
  }
  return null;
}
/** 冒出什麼：一半螃蟹一半水母；人越多稀有的越多 */
export function nwPick(n = 1, rand = Math.random) {
  const kind = rand() < 0.5 ? 'crab' : 'jelly';
  const pool = AQUA_ITEMS.filter((x) => x.type === kind);
  const mul = nwRareMul(n);
  const w = (x) => (x.rare ? 0.3 : [0, 14, 4, 0.8][x.rarity]) * (x.rarity >= 3 ? mul : 1);
  let r = rand() * pool.reduce((a, x) => a + w(x), 0);
  for (const x of pool) if ((r -= w(x)) <= 0) return x;
  return pool[0];
}
