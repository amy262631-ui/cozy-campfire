/**
 * 🏺 醃鹹蛋陶缸（作者 12/15）：鴨蛋放進去，醃滿 PICKLE_MS 變鹹鴨蛋。前端、伺服器共用。
 *   一個陶缸放 PICKLE_CAP 顆；最多算 PICKLE_JARS_MAX 個陶缸（帳篷資料 h.pickle＝每顆蛋放進去的時間）
 */
export const PICKLE_MS = 24 * 60 * 60 * 1000;
export const PICKLE_CAP = 6;
export const PICKLE_JARS_MAX = 3;
/** 這個帳篷能醃幾顆 */
export const pickleCap = (h) => PICKLE_CAP * Math.min(PICKLE_JARS_MAX, h?.inv?.pickle_jar ?? 0);
/** 醃好的、還在醃的 */
export function pickleState(list = [], now = Date.now()) {
  const ready = list.filter((t) => now - t >= PICKLE_MS).length;
  const wait = list.filter((t) => now - t < PICKLE_MS).map((t) => PICKLE_MS - (now - t)).sort((a, b) => a - b);
  return { ready, wait };
}
