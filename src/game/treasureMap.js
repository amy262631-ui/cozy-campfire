/**
 * 🗺️ 每週藏寶圖（作者 12/25：12:42「每週活動」、不另外做家具；12:43 可以提早；14:48 看過模擬圖「可以」；1/25 開）
 *   每週一換一張手繪地圖（public/pics/t/<id>.webp，拿營地真正的角落轉的，做法 docs/設計_藏寶圖手繪.py.txt），全營地都找同一個地方
 *   走到對的地方，地上有 ✕，按 E 挖三下 → 1 片碎片；每人每週一次；集 4 片選一件小舖現有的家具（60 松果以下）
 *   提示：3 朵野花換一句話。不送松果
 */
import { FURNITURE_CATALOG } from './furnitureCatalog.js';
import { isOpen } from './dailySpecial.js';

export const TM_FROM = '2027-01-25';
export const tmOpen = () => isOpen({ from: TM_FROM });
export const TM_NEED = 4; // 幾片換一件
export const TM_DIGS = 3; // 挖幾下
export const TM_R = 1.3; // 多近可以挖
export const TM_SHOW = 5; // 多近看得到 ✕
export const TM_HINT = [{ type: 'flower', n: 3 }];
export const TM_MAX_PC = 60;
/** 照順序輪；只能往後加，不要改前面的順序（圖的 id＝檔名） */
export const TM_SPOTS = [
  { id: 'shrine', room: 'forest_main', x: 1.8, z: 12.4, hint: '拜拜的地方，旁邊有三個圓滾滾的達摩' },
  { id: 'dock', room: 'lake_dock', x: -2.6, z: 6.4, hint: '釣魚的人，都從這條木板路走過去' },
  { id: 'ladder', room: 'forest_main', x: -12.4, z: -9.6, hint: '有梯子的大樹，爬上去就是樹屋' },
  { id: 'stump', room: 'mist_forest', x: 1.6, z: 2.6, hint: '霧霧的森林裡，有一個好大的樹樁' },
  { id: 'bins', room: 'forest_main', x: 1.4, z: -9.6, hint: '垃圾分類的地方，看得到營火' },
  { id: 'bbq', room: 'lake_dock', x: 12.4, z: 7.8, hint: '釣完蝦子，在這裡烤來吃' },
  { id: 'pond', room: 'forest_main', x: -13.2, z: -6.6, hint: '小鴨家的旁邊，靠近樹屋那一頭' },
  { id: 'gate', room: 'mist_forest', x: 0, z: -12.8, hint: '迷霧迷宮的門口，看得到遠遠的樹樁' },
  { id: 'arch', room: 'forest_main', x: -3, z: -11.2, hint: '掛著彩色小旗子的木門，去大家的帳篷要走這裡' },
  { id: 'rocks', room: 'lake_dock', x: -12.4, z: 7.4, hint: '湖邊最左邊，石頭排成一排的地方' },
  { id: 'steps', room: 'forest_main', x: -9.4, z: 5, hint: '小鴨家的另一頭，有一排踏腳石' },
  { id: 'shroom', room: 'forest_main', x: 8.4, z: 9.6, hint: '心願大樹後面，樹下有白白的小蘑菇' },
];
/** 第幾週（1/25 那週是 0）；day＝台北 YYYY-MM-DD */
export const tmWeek = (day) => Math.floor((Date.parse(day) - Date.parse(TM_FROM)) / (7 * 864e5));
export const tmSpot = (w) => TM_SPOTS[((w % TM_SPOTS.length) + TM_SPOTS.length) % TM_SPOTS.length];
/** 這張圖還有幾天（含今天） */
export const tmDaysLeft = (day) => 7 - (Math.floor((Date.parse(day) - Date.parse(TM_FROM)) / 864e5) % 7);
/** 集滿可以選的：小舖一般家具、60 松果以下；月票、季節、手作、禮盒的不行 */
export const tmPickable = (f) => !!f && f.id !== 'tent' && f.price > 0 && f.price <= TM_MAX_PC && !f.pass && !f.box && !f.season && !f.craft && !f.gift && !f.quest && !f.mer && isOpen(f);
export const tmPicks = () => FURNITURE_CATALOG.filter(tmPickable);
