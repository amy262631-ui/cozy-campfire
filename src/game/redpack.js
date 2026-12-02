/**
 * 🧧 撒松果（搶紅包）：作者 12/1 定的規則（伺服器、畫面、常見問題共用這份數字）
 *   撒：一次 20～300 顆、每天最多 3 次（作者 12/2 從 1 次改 3 次）、玩滿 3 天、有帳號；松果先扣、不退回（沒被搶完的就消失）
 *   集合：設定好後全營地（同分流）公告「○○ 要在營火區撒松果，請 1 分鐘內抵達」＋倒數
 *   搶：時間到在營火廣場，先看 3 秒金主撒的特效、再 3 秒倒數，然後狂按 8 秒，照按的次數分；一個人最多拿這包 4 成；
 *       每天最多搶到 50 顆（跟收禮分開算）；註冊不到 1 天不能搶；每秒最多算 12 下
 *   金主：撒的時候身上噴金松果＋亮片；撒完戴 1 小時金冠、當天名字前 🧧；累積撒滿 3000 顆送永久金冠
 */
export const RP = {
  min: 20,
  max: 300,
  perDay: 3, // 作者 12/2：每天最多撒幾次（松果多的人可以多撒）
  ageMin: 3, // 撒的人要玩滿幾天
  grabAge: 1, // 搶的人要玩滿幾天
  gatherMs: 60000, // 作者 12/1：設定好先全營地公告「1 分鐘內到營火區」，倒數完才開始
  showMs: 3000, // 作者 12/1：先讓大家看金主噴松果的特效，再倒數（畫面不要一開始就被按鈕擋住）
  countdownMs: 3000,
  grabMs: 8000,
  share: 0.4, // 一個人最多拿這包的幾成
  minTaps: 10, // 按到幾下保證至少 1 顆
  dayCap: 50, // 每人每天最多搶到幾顆
  tapsPerSec: 12,
  crownMs: 60 * 60000, // 撒完戴多久
  permAt: 3000, // 累積撒滿幾顆送永久冠
  needOthers: 0, // 有 1 分鐘集合時間，設定時不用有人在
};
export const RP_OUTFIT = 'gold_pine_crown';

/**
 * 分松果：taps＝[{ k, taps, room（今天還能拿幾顆） }] → 回傳 Map(k → 拿到幾顆)。剩下的不退回。
 *   1. 照按的次數比例分（無條件捨去）
 *   2. 按到 minTaps 下的人至少 1 顆
 *   3. 每人最多 share 成、最多到今天上限
 */
export function splitPack(total, list) {
  const out = new Map();
  const ok = list.filter((x) => x.taps > 0 && x.room > 0);
  const sum = ok.reduce((a, x) => a + x.taps, 0);
  if (!sum) return out;
  const cap = Math.max(1, Math.floor(total * RP.share));
  let left = total;
  for (const x of [...ok].sort((a, b) => b.taps - a.taps)) {
    let n = Math.floor((total * x.taps) / sum);
    if (n < 1 && x.taps >= RP.minTaps) n = 1;
    n = Math.min(n, cap, x.room, left);
    if (n > 0) {
      out.set(x.k, n);
      left -= n;
    }
  }
  return out;
}
