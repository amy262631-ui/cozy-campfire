/**
 * 🛷 12/6 作者「玩家坐空氣」：兩件家具用了同一個 id「xm_sleigh」
 *   聖誕老人雪橇擺飾（11/30，自己遇到聖誕老人湊齊整套才送的紀念品，只能看）
 *   聖誕雪橇椅（月票家具 🌰 70，兩格寬、兩個人可以坐）
 * → 目錄取到「雪橇椅」（座位、兩格寬），模型卻畫「擺飾」（小小一台）→ 第二個座位在半空中；買椅子的人也一直看到小擺飾
 * 修法：雪橇椅改成新 id「xm_sleighchair」。舊存檔：收過紀念品（gifts 有 xm_sleigh）的留 1 件當擺飾，
 *   其他多出來的都是用松果買或月票免費拿的 → 改成雪橇椅；已經擺出來的，擺飾那件留著、多的改成椅子
 * 重複跑也沒關係（改過一次之後就沒有「多出來的」了）。回傳改了幾戶。
 */
export const SLEIGH_CHAIR = 'xm_sleighchair';
export function fixSleigh(homes) {
  let n = 0;
  for (const h of Object.values(homes)) {
    const own = h?.inv?.xm_sleigh ?? 0;
    if (!own) continue;
    const keep = (h.gifts ?? []).includes('xm_sleigh') ? 1 : 0; // 紀念品那件
    const move = own - keep;
    if (move <= 0) continue;
    h.inv[SLEIGH_CHAIR] = (h.inv[SLEIGH_CHAIR] ?? 0) + move;
    if (keep) h.inv.xm_sleigh = keep;
    else delete h.inv.xm_sleigh;
    // 擺出來的：超過留下來的件數，就改成雪橇椅
    let placed = 0;
    for (const it of h.items ?? []) {
      if (it.i !== 'xm_sleigh') continue;
      placed++;
      if (placed > keep) it.i = SLEIGH_CHAIR;
    }
    n++;
  }
  return n;
}
