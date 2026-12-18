/**
 * 🧧 撒松果（搶紅包）：作者 12/1 定的規則（伺服器、畫面、常見問題共用這份數字）
 *   撒：一次至少 20 顆（12/18 作者：不設一次上限）、每天最多撒 900 顆、不限次數（作者 12/16；原本每天 3 次）、玩滿 3 天、有帳號；松果先扣，全部分給搶的人；沒人搶才退回
 *   集合：設定好後全營地（同分流）公告「○○ 要在營火區撒松果，請 1 分鐘內抵達」＋倒數
 *   搶：時間到在營火廣場，先看 3 秒金主撒的特效、再 3 秒倒數，然後狂按 8 秒，照按的次數全部分完；
 *       12/5 施工區 1：沒有單包 4 成、每天 50 顆的上限，第 1 天來的新朋友也能搶；零頭照手速每人補 1 顆；沒人按就全部退回；每秒最多算 12 下
 *   金主：撒的時候身上噴金松果＋亮片；撒完戴 1 小時金冠、當天名字前 🧧；累積撒滿 3000 顆送永久金冠
 */
export const RP = {
  min: 20,
  max: 900, // 🧧 12/18 作者：一次不設上限（只看每天 900 顆）
  dayMax: 900, // 作者 12/16：不限次數，改成每天最多撒 900 顆（原本每天 3 次 × 一次最多 300）
  ageMin: 3, // 撒的人要玩滿幾天
  gatherMs: 60000, // 作者 12/1：設定好先全營地公告「1 分鐘內到營火區」，倒數完才開始
  showMs: 3000, // 作者 12/1：先讓大家看金主噴松果的特效，再倒數（畫面不要一開始就被按鈕擋住）
  countdownMs: 3000,
  grabMs: 8000,
  tapsPerSec: 12,
  crownMs: 60 * 60000, // 撒完戴多久
  permAt: 3000, // 累積撒滿幾顆送永久冠
  needOthers: 0, // 有 1 分鐘集合時間，設定時不用有人在
};
export const RP_OUTFIT = 'gold_pine_crown';

/**
 * 分松果（12/5 施工區 1）：taps＝[{ k, taps }] → 回傳 Map(k → 拿到幾顆)
 *   1. 照按的次數比例分（無條件捨去），沒有單人上限、沒有每日上限
 *   2. 剩下的零頭照手速（按的次數多的先）每人補 1 顆，一輪一輪補到全部分完
 *   3. 沒有人按：回傳空的（伺服器全部退回給撒的人）
 */
export function splitPack(total, list) {
  const out = new Map();
  const ok = list.filter((x) => x.taps > 0).sort((a, b) => b.taps - a.taps);
  const sum = ok.reduce((a, x) => a + x.taps, 0);
  if (!sum || total <= 0) return out;
  let left = total;
  for (const x of ok) {
    const n = Math.floor((total * x.taps) / sum);
    if (n > 0) {
      out.set(x.k, n);
      left -= n;
    }
  }
  for (let i = 0; left > 0; i = (i + 1) % ok.length) {
    out.set(ok[i].k, (out.get(ok[i].k) ?? 0) + 1);
    left--;
  }
  return out;
}

/**
 * 🧧 撒松果稱號（作者 12/7：讓常撒松果的人被看見；不花松果、不排名次）
 *   累積撒的顆數到了就有：公告、搶松果的橫幅、搶完的結果卡、撒松果的視窗都會寫在名字前面
 *   3,000 顆跟永久金冠（RP.permAt）同一個門檻
 */
export const RP_TITLES = [
  { at: 1000, k: 1, zh: '🧧 營地好心人' },
  { at: 3000, k: 2, zh: '👑 營地財神' },
  { at: 10000, k: 3, zh: '🌟 營地大財神' },
];
/** 累積撒了 tot 顆 → 現在的稱號（沒有就 null） */
export const rpTitle = (tot) => RP_TITLES.filter((x) => (tot ?? 0) >= x.at).at(-1) ?? null;
/** 下一個稱號（都拿到了就 null） */
export const rpNextTitle = (tot) => RP_TITLES.find((x) => (tot ?? 0) < x.at) ?? null;
export const RP_TITLE_BY_K = Object.fromEntries(RP_TITLES.map((x) => [x.k, x]));
/** 這週最大方的人：列幾個名字（不寫顆數、不排名次） */
export const RP_WEEK_N = 5;
