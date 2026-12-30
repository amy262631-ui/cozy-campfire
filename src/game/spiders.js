/**
 * 🕷️ 蜘蛛和 🕸️ 蜘蛛小窩（前端、伺服器共用；作者 12/30 21:48「其他都可以 小窩同時上」；2/22 跟晚上照蟲一起開）
 *   抓：晚上在迷霧森林拿手電筒照（lampBugs.js）；能住蟲屋，也能住自己的小窩
 *   小窩（家具 spider_nest）：住一隻、可以取名字；每天餵 1 隻 ★1～★2 的蟲
 *     餵 WEB_BIG 天網變大、餵 WEB_PAT 天織出圖案（5 種隨機）；忘了餵不會怎樣，只是網先不長；拿出來再放進去要重新織
 *   homes.spN = [{ id, sh?, nm?, n 餵過幾天, d 上次餵的日期, p? 圖案 } | null]（小窩家具自己帶號碼 it.n：0、1、2；收起來再擺、搬動都是原本那隻）
 */
export const SPIDERS = ['spi_jump', 'spi_dew', 'spi_star'];
export const isSpider = (id) => SPIDERS.includes(id);
export const NEST_MAX = 3; // 最多幾個小窩有蜘蛛（超過的擺著好看）
export const WEB_BIG = 3;
export const WEB_PAT = 7;
export const NEST_NAME = 8; // 名字最多幾個字
/** 可以拿來餵的蟲：常見的（★1～★2），不能餵蜘蛛 */
export const isSpiderFood = (x) => x?.type === 'bug' && x.rarity <= 2 && !isSpider(x.id);
/** 網長到哪：0 小小的、1 變大、2 有圖案 */
export const webLevel = (n = 0) => (n >= WEB_PAT ? 2 : n >= WEB_BIG ? 1 : 0);
/** 每個擺出來的小窩給一個固定號碼（it.n）：已經有的不動，沒有的拿最小的空號 → 收起來再擺，牠還是住同一間 */
export function nestSlots(items) {
  const nests = (items ?? []).filter((it) => it.i === 'spider_nest');
  if (!nests.length) return;
  const used = new Set();
  for (const it of nests) if (Number.isInteger(it.n) && it.n >= 0 && !used.has(it.n)) used.add(it.n);
  else delete it.n;
  for (const it of nests) {
    if (it.n != null) continue;
    let k = 0;
    while (used.has(k)) k++;
    used.add((it.n = k));
  }
}
