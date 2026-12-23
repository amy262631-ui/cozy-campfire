import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）
/**
 * 🎄 季節活動（前端、伺服器共用）。
 * 聖誕：台北時間 11/27～隔年 1/6 自動換上，1/7 自動換回（作者 11/10 同意；11/19 改成從 11/27 開始）。
 * 測試：網址加 ?xmas=1 強制打開、?xmas=0 強制關掉（只影響自己的畫面）。
 */
/** 🎄 聖誕從幾號開始（作者 11/19：原本 12/1 的全部提早到 11/27） */
export const XMAS_FROM = { m: 11, d: 27 };
const inXmasStart = (m, d) => (m === XMAS_FROM.m && d >= XMAS_FROM.d) || m === 12;
const taipeiMD = (now = new Date()) => {
  const p = tzFmt('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric' }).formatToParts(now);
  return { m: Number(p.find((x) => x.type === 'month').value), d: Number(p.find((x) => x.type === 'day').value) };
};
/**
 * 🗓️ 現在算哪幾個月（每月限定、冬天限定用）。作者 11/27：聖誕從 11/27 開始，12 月限定的魚、採集物、料理也一起開
 *   → 11/27～11/30 同時算 11 月和 12 月（11 月的不會提早收掉）
 */
export function seasonMonths(now = new Date()) {
  const { m, d } = taipeiMD(now);
  return m === XMAS_FROM.m && d >= XMAS_FROM.d ? [m, 12] : [m];
}
/** 這個月份限定的東西現在拿得到嗎 */
export const monthOn = (month, now = new Date()) => seasonMonths(now).includes(month);

export function isXmas(now = new Date()) {
  try {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('xmas') : null;
    if (q === '1') return true;
    if (q === '0') return false;
  } catch {
    /* 伺服器沒有 location */
  }
  const { m, d } = taipeiMD(now);
  return inXmasStart(m, d) || (m === 1 && d <= 6);
}
/** 'YYYY-MM-DD'（台北日期）是不是聖誕期間（11/27～1/6）；伺服器、前端算每日造型用，跟網址參數無關 */
export function isXmasDay(dayKey) {
  const [, m, d] = String(dayKey).split('-').map(Number);
  return inXmasStart(m, d) || (m === 1 && d <= 6);
}

/** 🛒 聖誕商品賣到幾號（作者 11/16：直接賣到 1/15；造景、音樂、聖誕造型還是 1/6 結束） */
export const XMAS_SHOP_END = 15;
/** 'YYYY-MM-DD' 是不是聖誕商品還在賣（11/27～1/15） */
export function isXmasShopDay(dayKey) {
  const [, m, d] = String(dayKey).split('-').map(Number);
  return inXmasStart(m, d) || (m === 1 && d <= XMAS_SHOP_END);
}
/** 前端：現在聖誕商品還在賣嗎（網址 ?xmas=1／0 一樣有用） */
export function isXmasShop(now = new Date()) {
  try {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('xmas') : null;
    if (q === '1') return true;
    if (q === '0') return false;
  } catch {
    /* 伺服器 */
  }
  const { m, d } = taipeiMD(now);
  return inXmasStart(m, d) || (m === 1 && d <= XMAS_SHOP_END);
}

/**
 * 🧧 12/6 作者：1 月「農曆新年＆正月包」→ 季節表通用化（家具、門口擺飾的 season 欄位）
 *   xmas：聖誕（照上面的規則，賣到 1/15）
 *   cny ：新年（2027/1/1～2/20 才賣，買了永久；月票限定的也是 1/1 自動上架）
 *   測試：網址 ?cny=1／?cny=0（只影響自己的畫面）；伺服器 CNY_TEST=1（Render 不要設）
 */
export const CNY_FROM = '2027-01-01';
export const CNY_TO = '2027-02-20';
/** 'YYYY-MM-DD'（台北日期）這一季的東西有沒有在賣 */
export function seasonShopDay(season, dayKey) {
  if (!season) return true;
  if (season === 'xmas') return isXmasShopDay(dayKey);
  if (season === 'cny') return dayKey >= CNY_FROM && dayKey <= CNY_TO;
  return false;
}
const taipeiDayKey = (now = new Date()) => tzFmt('sv-SE', { timeZone: 'Asia/Taipei' }).format(now);
/** 前端：現在這一季的東西有沒有在賣（網址 ?xmas=1／?cny=1 一樣有用） */
export function seasonShop(season, now = new Date()) {
  if (!season) return true;
  if (season === 'xmas') return isXmasShop(now);
  try {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get(season) : null;
    if (q === '1') return true;
    if (q === '0') return false;
  } catch {
    /* 伺服器 */
  }
  return seasonShopDay(season, taipeiDayKey(now));
}

// ---------- 🍁 12/12 作者：整體季節氛圍 ----------
//   聖誕裝飾（場景的聖誕樹、燈串、花圈、雪人）：11/27～12/31（作者：「12/31 跨年後拿掉」；聖誕活動、聖誕造型、聖誕商品照原本日期）
//   下雪：11/27～元宵（2/20）
//   新年裝飾（紅燈籠、燈籠串）：1/1～元宵（2/20）
//   元宵後（2/21～3/31）：🌸 櫻花春天（櫻花樹、飄花瓣、地上花瓣、心願大樹變粉紅；松樹不變色）；4/1 起回到平常的綠色森林
//   秋天（每年 10/1～11/26）：🍁 楓葉（飄楓葉、樹變紅橘色、楓樹、地上落葉），到聖誕開始
//   作者 12/23：2～3 月放楓葉玩家會質疑季節 → 跟台灣實際的季節一樣
//   測試：網址 ?xmas=1／0、?cny=1／0、?autumn=1／0、?sakura=1／0（只影響自己的畫面）
const qp = (k) => {
  try {
    return typeof location !== 'undefined' ? new URLSearchParams(location.search).get(k) : null;
  } catch {
    return null; // 伺服器
  }
};
/** 🎄 場景的聖誕裝飾（11/27～12/31） */
export function isXmasDecor(now = new Date()) {
  const q = qp('xmas');
  if (q === '1') return true;
  if (q === '0' || qp('cny') === '1' || qp('autumn') === '1' || qp('sakura') === '1') return false;
  const { m, d } = taipeiMD(now);
  return inXmasStart(m, d);
}
/** 🧧 新年裝飾（1/1～元宵） */
export function isCnyDecor(now = new Date()) {
  const q = qp('cny');
  if (q === '1') return true;
  if (q === '0' || qp('xmas') === '1' || qp('autumn') === '1' || qp('sakura') === '1') return false;
  const k = taipeiDayKey(now);
  return k >= CNY_FROM && k <= CNY_TO;
}
/** 🌨️ 下雪（11/27～元宵） */
export function isSnowSeason(now = new Date()) {
  if (qp('autumn') === '1' || qp('sakura') === '1') return false;
  if (qp('xmas') === '1' || qp('cny') === '1' || qp('snow') === '1') return true;
  if (qp('xmas') === '0') return false;
  const { m, d } = taipeiMD(now);
  if (inXmasStart(m, d) || m === 1) return true;
  return m === 2 && taipeiDayKey(now) <= CNY_TO;
}
/** 🍁 楓葉秋天（每年 10/1～聖誕前） */
export function isAutumn(now = new Date()) {
  const q = qp('autumn');
  if (q === '1') return true;
  if (q === '0' || qp('xmas') === '1' || qp('cny') === '1' || qp('sakura') === '1') return false;
  const { m, d } = taipeiMD(now);
  return (m === 10 || m === 11) && !inXmasStart(m, d);
}
/** 🌸 櫻花春天（元宵後 2/21～3/31，跟台灣的季節一樣；作者 12/23：楓葉只留在真的秋天） */
export function isSakura(now = new Date()) {
  const q = qp('sakura');
  if (q === '1') return true;
  if (q === '0' || qp('xmas') === '1' || qp('cny') === '1' || qp('autumn') === '1') return false;
  const { m, d } = taipeiMD(now);
  return taipeiDayKey(now) > CNY_TO && ((m === 2 && d > 20) || m === 3);
}
