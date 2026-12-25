/**
 * 🌳 搖樹掉水果＋自己種果樹（作者 12/25 08:25「做」；3/15 開）。前端、伺服器共用的規則
 *   迷霧森林 8 棵果樹（每種 2 棵）：每人每種一天搖 1 次（台北日期），掉 2～3 顆果子；偶爾掉種子、睡著的瓢蟲
 *   種子 → 門口的「木桶果樹」（小型擺設）→ 4 天長大 → 之後每 20 小時結一次果；不會枯
 *   朋友澆水：每一輪最多 3 位，每位一次；長大前少等 6 小時、結果前少等 2 小時
 *   存檔：players[vid].ft = { d 日期, s: [搖過第幾種], ms 連續幾次沒種子, got 拿過種子 }、players[vid].seeds = { apple: n }
 *         homes[vid].ft = { k 哪一種, rd 什麼時候熟, w: [澆過水的人], g 長大了沒 }
 *   ⚠️ id、順序存檔用，只能往後加
 */
import { isOpen } from './dailySpecial.js';

export const FRUIT_FROM = '2027-03-15';
export const fruitOpen = () => isOpen({ from: FRUIT_FROM });
export const FRUIT_TREES = [
  { id: 'apple', fruit: 'wild_apple', icon: '🍎', zh: '蘋果樹' },
  { id: 'cherry', fruit: 'wild_cherry', icon: '🍒', zh: '櫻桃樹' },
  { id: 'mulberry', fruit: 'mulberry', icon: '🫐', zh: '桑葚樹' },
  { id: 'loquat', fruit: 'loquat', icon: '🟠', zh: '枇杷樹' },
];
/** 森林裡的 8 棵（作者 12/25 08:55「八」）：每種 2 棵，k＝第幾種；同一種一天只能搖 1 次，搖哪一棵都可以 */
export const FRUIT_SPOTS = [
  { k: 0, x: -2.5, z: -2.5, ry: 0.4 }, { k: 1, x: 9.5, z: 8.5, ry: 1.9 }, { k: 2, x: -10.75, z: 6.75, ry: 0 }, { k: 3, x: 8.25, z: -9.75, ry: 0.8 },
  { k: 0, x: 11.75, z: -4.5, ry: 2.6 }, { k: 1, x: -11.5, z: -5.5, ry: 0.9 }, { k: 2, x: 2.5, z: -12.5, ry: 1.4 }, { k: 3, x: -4.5, z: 6, ry: 2.2 },
].map((p) => ({ ...FRUIT_TREES[p.k], ...p }));
export const FRUIT_BY_ID = Object.fromEntries(FRUIT_TREES.map((x) => [x.id, x]));
/** 站多近可以搖、撿得到掉在地上的東西 */
export const SHAKE_R = 1.7;
export const DROP_R = 0.8;
export const SEED_CHANCE = 0.08;
/** 第一顆種子：第一天 4 種都搖過一定有；之後連續 9 次沒有，第 10 次一定有 */
export const SEED_FIRST = 4;
export const SEED_SURE = 10;
export const BUG_CHANCE = 0.08;
export const SLEEPY_BUG = 'ladybug';

const H = 3600e3;
export const GROW_MS = 96 * H;
export const REFRUIT_MS = 20 * H;
export const TUB_WATER_MAX = 3;
export const TUB_WATER_MS = { grow: 6 * H, fruit: 2 * H };
export const TUB_YIELD = 3; // 有朋友澆過水多 1 顆
/** 木桶果樹長到哪：0 空的 1 發芽 2 小樹苗 3 開花 4 結果 */
export function tubStage(ft, now = Date.now()) {
  if (!ft?.k) return 0;
  const left = ft.rd - now;
  if (left <= 0) return 4;
  if (ft.g) return 3;
  return left > 72 * H ? 1 : left > 24 * H ? 2 : 3;
}
