import { aquaOpen } from './aquatic.js';

/**
 * 🎣 湖畔釣蝦場（作者 12/12；2027/1/15（五）開）
 *   作者定的：不開新地圖（湖畔碼頭岸上的一角）；隨時都能釣、也能自己開一場比賽；釣法要跟釣魚不一樣（像台灣釣蝦場：移動餌、看浮標）；
 *            旁邊有告示牌教學、餌料攤買餌、烤蝦爐；週冠軍只拿稱號、自由比賽不給東西；搞笑稱號（常辦比賽、常做蝦料理）
 *
 *   釣法（前端 ui/ShrimpGame.js）：掛餌 → 在池底慢慢拖著餌找「蝦窩」 → 浮標輕點（試探）→ 連點（在吃）→ 整個沉下去才拉
 *     太早拉蝦跑掉、太晚餌被吃光；每次掛的餌用一次（拉了、跑了、被吃光都算用掉）
 *     餌放久會不新鮮（剛掛上去最好，越久越少蝦理，不新鮮就要換）
 *   伺服器（server/handlers/shrimpPond.js）決定釣到什麼、多大：看餌的種類、新不新鮮（伺服器自己算掛上去多久）、池邊一起釣的人數
 */
export const SHRIMP_FROM = '2027-01-08'; // 作者 12/12 14:54：原本 1/15，提早到 1/8
const tpDay = (now) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
/** 開了沒（本機測試：網址 ?shrimp=1、伺服器 SHRIMP_TEST=1） */
export function shrimpOpen(now = new Date()) {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('shrimp') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  if (globalThis.process?.env?.SHRIMP_TEST === '1') return true;
  return aquaOpen(now) && tpDay(now) >= SHRIMP_FROM;
}

// ---------- 場地（湖畔碼頭岸上，右後方的空地） ----------
export const POND = { x: 5.6, z: 6.05, w: 8.4, d: 3.6 }; // 🦐 12/19 作者「池子寬一點，10 人浮標太近」：6.4×2.2 → 8.4×3.6，每個座位前面一格自己的釣區（SEAT_LANE） // 池子中心、寬（x）、深（z）（作者 12/12「池子有點小」2.6×1.6 → 3.4×2.2；「再長一點，10 個人餌太近」「10 人比例不合理」→ 6.4×2.2，座位只排在長邊，一邊 5 個、間隔 1.45 公尺）
export const BAIT_STALL = { x: 10.9, z: 5.0 }; // 🏪 餌料攤（12/19 池子變大，搬到池子右邊）
export const POND_SIGN = { x: 10.6, z: 3.3 }; // 🪧 告示牌（教學、排行榜）
export const POND_GRILL = { x: 10.9, z: 7.0 }; // 🔥 烤蝦爐
export const NEAR_STALL = 1.3;
/**
 * 🪑 作者 12/12：池邊固定 10 個座位（坐滿要等人走）
 *   長邊兩排：前面（靠岸上）5、後面（靠湖）5，間隔 1.45 公尺；每個位子：坐的地方（池邊往外 0.45）、面向池子
 */
const SEAT_DX = [-3.4, -1.7, 0, 1.7, 3.4]; // 12/19 池子變大：間隔 1.45 → 1.7
export const POND_SEATS = (() => {
  const hd = POND.d / 2;
  const out = 0.45;
  const list = [];
  for (const dx of SEAT_DX) list.push({ x: POND.x + dx, z: POND.z + hd + out });
  for (const dx of SEAT_DX) list.push({ x: POND.x + dx, z: POND.z - hd - out });
  return list.map((p, s) => ({ s, ...p, face: p.z > POND.z ? Math.PI : 0 })); // 兩排都正對池子
})();
export const SEAT_REACH = 1.3; // 離座位多近可以坐
/** 離自己最近的座位（不管有沒有人）→ null＝離池子太遠 */
export function pondSeat(x, z) {
  let best = null;
  let bd = SEAT_REACH;
  for (const p of POND_SEATS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < bd) [best, bd] = [p, d];
  }
  return best;
}
/** 依距離排好的座位（伺服器找空位用） */
export const seatsByDist = (x, z) => POND_SEATS.map((p) => [p, Math.hypot(x - p.x, z - p.z)]).filter(([, d]) => d < SEAT_REACH + 0.6).sort((a, b) => a[1] - b[1]).map(([p]) => p);
export const nearPond = (x, z, r = 5) => Math.hypot(x - POND.x, z - POND.z) <= r; // 12/19 池子變大 2.6 → 5
/**
 * 🦐 12/19 每個座位自己的釣區（浮標只能在這格裡移動，10 個人一起釣也不會疊在一起）：
 *   x＝座位左右各 0.85（相鄰座位剛好分界）、z＝靠自己這一半的池子；回傳 0～1 的池子座標範圍 { x0, x1, y0, y1 }
 */
export function seatLane(seat, PW = POND.w - 0.35, PD = POND.d - 0.35) {
  const half = 0.85;
  const cx = (seat.x - POND.x) / PW + 0.5;
  const land = seat.z > POND.z;
  return { x0: Math.max(0.03, cx - half / PW), x1: Math.min(0.97, cx + half / PW), y0: land ? 0.53 : 0.04, y1: land ? 0.96 : 0.47 };
}

// ---------- 蝦子（資料在 pondShrimpData.js：採集籃、圖鑑也要用，那個檔不 import 別人，避免互相引用） ----------
import { POND_SHRIMP } from './pondShrimpData.js';
import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）
export { POND_SHRIMP };
export const POND_BY_ID = Object.fromEntries(POND_SHRIMP.map((x) => [x.id, x]));
/** 重量（公克）：比賽比總重；大概照長度的三次方 */
export const shrimpGrams = (cm) => Math.round(0.012 * cm * cm * cm * 10) / 10;

// ---------- 餌 ----------
export const BAIT_PRICE = 2; // 一包幾顆松果
export const BAIT_USES = 5; // 一包用幾次
export const POND_BAITS = [
  { id: 'liver', icon: '🍖', zh: '雞肝', desc: '大隻的泰國蝦最愛' },
  { id: 'worm', icon: '🪱', zh: '紅蟲', desc: '小蝦、櫻花蝦愛吃，偶爾有金色的' },
  { id: 'dough', icon: '🍡', zh: '蝦粉團', desc: '什麼蝦都吃一點，最平均' },
  { id: 'bug', icon: '🐛', zh: '自己的蟲蟲', desc: '採集籃裡的蟲，免費，但很快就不新鮮', own: true },
];
export const POND_BAIT_BY_ID = Object.fromEntries(POND_BAITS.map((b) => [b.id, b]));
/** 新鮮度 0～1：掛上去幾秒（自己的蟲壞得快） */
export function baitFresh(bait, sec) {
  const [keep, gone] = bait === 'bug' ? [8, 80] : [20, 170];
  return Math.max(0, Math.min(1, 1 - (sec - keep) / (gone - keep)));
}
export const HOOK_MIN_SEC = 1.6; // 12/28：2.5 → 1.6（抖兩下逗蝦最快 2 秒就沉下去，原本會被當成太快、白白跑掉）
// // 掛上去最少幾秒才可能釣到（擋太快的請求）

/** 池邊一起釣的人數 → 稀有的、大隻的 × 幾 */
export const pondTogether = (n) => Math.min(1 + 0.4 * Math.max(0, n - 1), 2.2);

/** 釣到哪一種、多大（伺服器用）：fresh 越新鮮越大隻、稀有的越多 */
export function pondCatch(bait, fresh, n = 1, rand = Math.random) {
  const mul = pondTogether(n);
  const fm = 0.6 + fresh * 0.6;
  const wt = (x) => (x.w[bait] ?? 1) * (x.rarity >= 3 ? mul * fm : 1);
  let r = rand() * POND_SHRIMP.reduce((a, x) => a + wt(x), 0);
  let it = POND_SHRIMP[0];
  for (const x of POND_SHRIMP) if ((r -= wt(x)) <= 0) (it = x), (r = Infinity);
  // 大小：新鮮、人多 → 比較容易偏大
  const bias = Math.max(0.35, 1.5 - fresh * 0.7 - (mul - 1) * 0.3);
  const u = Math.pow(rand(), bias);
  const cm = Math.round((it.cm[0] + (it.cm[1] - it.cm[0]) * u) * 10) / 10;
  return { id: it.id, cm, g: shrimpGrams(cm) };
}

// ---------- 比賽 ----------
export const MATCH_SEC = 300; // 一場 5 分鐘
export const MATCH_JOIN_R = 7; // 池子附近多遠可以加入
/** 週排行榜的週（每週五 0 點重算；回傳那個週五的日期） */
const TP_LOCALE = { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' };
export function shrimpWeek(now = new Date()) {
  const d = new Date(tzFmt('en-US', TP_LOCALE).format(new Date(now))); // 🧠 12/18：跟 toLocaleString('en-US', { timeZone }) 一樣的字，但格式只做一次
  const back = (d.getDay() + 2) % 7; // 週五＝0
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
