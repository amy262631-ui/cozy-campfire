/**
 * 🧠 12/18 記憶體爆掉的真正原因（用正式備份資料在本機重現）：
 *   以前每次算「台北今天幾號、現在幾點」都 new 一個 Intl.DateTimeFormat。這個東西在底層（C++）配置記憶體，
 *   要等 JS 大掃除才會放掉 → 人一多、一群人進場（每人進場要整理房間裡每個玩家的資料，每個玩家算好幾次日期），
 *   底層記憶體 2 分鐘內爬 300MB，被 Render 砍掉（12/18 07:58 Killed）。
 *   → 同一種格式只做一次，之後重複用（格式、結果完全一樣）。
 *   ⚠️ 之後寫新程式：要用 Intl.DateTimeFormat 一律改用 tzFmt(語系, 選項)，不要 new
 */
const cache = new Map();
export function tzFmt(locale, opts) {
  const k = `${locale}|${JSON.stringify(opts ?? {})}`;
  let f = cache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, opts);
    cache.set(k, f);
  }
  return f;
}
