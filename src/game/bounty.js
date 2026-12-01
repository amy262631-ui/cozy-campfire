import { FISH, isDexFish } from '../fishing/fishData.js';

/**
 * 🎯 每週懸賞魚（作者 12/1，12/4 開）：每週一換 3 條（前端、伺服器共用，用週的日期算，大家看到的一樣）
 *   從一般圖鑑裡挑 ★2、★3、★4 各一條；釣到「指定公分以上」那條就達成，每條送 1 個任務章（集章本），不送松果
 *   指定公分＝最小到最大之間 70%（比皇冠容易很多，但也要挑大的）
 */
export const BOUNTY_FROM = '2026-12-04';
export const BOUNTY_STAMP = 1;
/** 'YYYY-MM-DD'（那週的星期一）→ 一個數字 */
const seedOf = (wk) => [...String(wk)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const bountyCm = (f) => Math.ceil(f.min + 0.7 * (f.max - f.min));
/** 這週的 3 條：[{ fish: 索引, cm }] */
export function bountyOf(wk) {
  let h = seedOf(wk);
  const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
  return [2, 3, 4].map((r) => {
    const pool = FISH.map((f, i) => [f, i]).filter(([f]) => isDexFish(f) && f.rarity === r && !f.when);
    const [f, i] = pool[Math.floor(rnd() * pool.length)];
    return { fish: i, cm: bountyCm(f) };
  });
}
