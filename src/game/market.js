/**
 * 🛍️ 週末市集（作者 12/23 定案；前端、伺服器共用）
 *   每週五 18:00～週日 24:00（台北），在自己帳篷門口擺攤，人不用在線上
 *   🔁 閉環：撿材料 → 做手作 → 擺攤 → 松果從一個玩家流到另一個玩家；上架費和抽成會收掉一點松果
 */
import { CATALOG_BY_ID, ALL_COLORS } from './furnitureCatalog.js';

export const MARKET_FROM = '2027-02-05'; // 第一場（週五）
export const STALL_MAX = 6; // 一次最多擺幾件
export const STALL_WEEK = 12; // 一個週末最多上架幾次（賣掉可以再補）
export const LIST_FEE = 2; // 每件上架費
export const FURN_RATE = 0.7; // 家具最多賣原價幾成
export const TAKE_RATE = 0.9; // 賣掉拿到幾成（市集收 1 成）
export const MARKET_MIN_DAYS = 7; // 帳號要滿幾天

/** ✋ 手作最高賣多少：沒寫的都是 20（作者 12/23：只有月光珍珠燈到 80） */
const HAND_CAP = { pearl_lamp: 40, meteor_lamp: 40, crystal_sun: 40, glowmush_lamp: 40, tire_swing: 40, enn_tirepond: 40, moon_pearl_lamp: 80 };
export const isHandmade = (id) => !!CATALOG_BY_ID[id]?.craft || CATALOG_BY_ID[id]?.gift === 'enncraft';

/** 這件最高能賣多少（0＝不能賣：月票、贊助、活動限定、送的、任務獎勵、熊老闆換的） */
export function priceCap(id, c = 0) {
  const f = CATALOG_BY_ID[id];
  if (!f || id === 'tent') return 0;
  if (isHandmade(id)) return HAND_CAP[id] ?? 20;
  if (f.pass || f.box || f.gift || f.mer || f.quest || f.season || !(f.price > 0)) return 0;
  if (c && (!ALL_COLORS[c] || ALL_COLORS[c].pass)) return 0; // 月票限定配色不能賣
  return Math.max(1, Math.floor(f.price * FURN_RATE));
}
/** 賣掉實際拿到多少 */
export const netOfSale = (p) => Math.max(1, Math.round(p * TAKE_RATE));

/** 現在有沒有市集：{ open, key（那個週五的日期）, end（結束的時間） }；key 用台北日期 */
export function marketAt(now = Date.now()) {
  const d = new Date(now + 8 * 3600e3); // 用 UTC 的欄位讀台北時間
  const day = d.getUTCDay();
  const back = { 5: 0, 6: 1, 0: 2 }[day];
  if (back == null || (day === 5 && d.getUTCHours() < 18)) return { open: false, key: '', end: 0 };
  const fri = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back);
  const key = new Date(fri).toISOString().slice(0, 10);
  return { open: key >= MARKET_FROM, key, end: fri + 3 * 86400e3 - 8 * 3600e3 };
}
