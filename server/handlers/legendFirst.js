/**
 * 🐉 魚王「全營地第幾位」（作者 12/7：魚王機率不改，保留很難追的魚；釣到的人變成傳說）
 *   第一次釣到某種魚王 → 記下是全營地第幾位釣到的人，大公告寫「第 N 位」
 *   totals.lgn[魚] = 已經有幾個人釣到過；第一次用到時從所有人的圖鑑數一遍（舊玩家誰先誰後不知道，只補人數）
 *   totals.lgf[魚] = 之後釣到的人照順序（最多 20 位）{ n 名字, v, at }
 */
import { METEOR_FISH } from '../../src/game/titles.js';

/** 🌠 作者 12/7 08:47：流星劍魚王「第幾位從 0 開始算」（後台那 2 筆作者說營地裡沒人真的釣到）→ 12/11 後第一個釣到的就是第 1 位、拿 No.1 殺手 */
const FROM_ZERO = new Set([METEOR_FISH]);

export function createLegendFirst({ totals, players, saveJson }) {
  /** vid 第一次釣到魚王 fish（圖鑑還沒寫進去前叫）→ 回傳第幾位 */
  function mark(vid, name, fish) {
    totals.lgn ??= {};
    if (totals.lgn[fish] == null && FROM_ZERO.has(fish)) totals.lgn[fish] = 0;
    if (totals.lgn[fish] == null) {
      let n = 0;
      for (const [k, w] of Object.entries(players)) if (k !== vid && w?.dex && fish in w.dex) n++;
      totals.lgn[fish] = n;
    }
    const nth = ++totals.lgn[fish];
    const w = players[vid];
    if (w) (w.lgn ??= {})[fish] = nth; // 🏅 稱號「🌠 流星的第 N 位」用
    totals.lgf ??= {};
    const list = (totals.lgf[fish] ??= []);
    if (list.length < 20) list.push({ n: String(name ?? '').slice(0, 20), v: vid, at: Date.now(), k: nth });
    saveJson('totals.json', totals);
    return nth;
  }
  return { mark };
}
