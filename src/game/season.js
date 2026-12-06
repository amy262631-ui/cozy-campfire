/**
 * 🎄 季節活動（前端、伺服器共用）。
 * 聖誕：台北時間 11/27～隔年 1/6 自動換上，1/7 自動換回（作者 11/10 同意；11/19 改成從 11/27 開始）。
 * 測試：網址加 ?xmas=1 強制打開、?xmas=0 強制關掉（只影響自己的畫面）。
 */
/** 🎄 聖誕從幾號開始（作者 11/19：原本 12/1 的全部提早到 11/27） */
export const XMAS_FROM = { m: 11, d: 27 };
const inXmasStart = (m, d) => (m === XMAS_FROM.m && d >= XMAS_FROM.d) || m === 12;
const taipeiMD = (now = new Date()) => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric' }).formatToParts(now);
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
const taipeiDayKey = (now = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(now);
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
