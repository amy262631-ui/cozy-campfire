import { BUG_SIZE } from '../game/lampBugs.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { TRASH_BY_ID } from '../game/trash.js';
import { CROPS } from '../game/garden.js';
import { EGGS, GARDEN_EXTRAS, FISH_FOODS, DRIED } from '../game/materials.js';

/**
 * 🖼️ 採集、水中生物的實物圖（public/pics/b，scripts/pics/run.py 拍的；作者 12/24「圖鑑都很簡單」）
 *   picUrl(x)：有圖回傳網址、沒有回傳 ''（照舊用小圖示）。12/24 22:06 作者「圖鑑都要統一風格」：全部直接換，不等 2/22
 *   ♻️ 垃圾沒有日期，直接換
 *   sh：✨ 異色蟲
 */
/** 🏛️ 標本櫃的魚拓、異色、垃圾、手作（作者 12/24「圖樣都要優化過的樣子」） */
const museumPic = (x) => (!x ? '' : x.trash && x.type === 'trash' ? `/pics/b/tr_${x.trash}.webp` : x.craft ? `/pics/f/${x.craft}.webp` : ['fish', 'shiny', 'bfish'].includes(x.type) && x.fish >= 0 ? `/pics/b/fish${x.fish}${x.type === 'shiny' ? '~s' : ''}.webp` : '');
const PLANT = new Set(['mush', 'flower', 'fruit', 'stone', 'shell', 'treasure']);
/** 🥕🥚 蔬菜、蛋、瓜棚、加工食材（作者 12/28 18:49；模型在 scripts/pics/produce.js，只拍照用） */
const FOOD = new Set([...CROPS, ...EGGS, ...GARDEN_EXTRAS, ...FISH_FOODS, ...DRIED].map((x) => x.id));
export const picUrl = (x, sh = false) => museumPic(x) || (x && FOOD.has(x.id) ? `/pics/b/${x.id}.webp` : '') || (x && TRASH_BY_ID[x.id] ? `/pics/b/tr_${x.id}.webp` : x && (x.aq || BUG_SIZE[x.id] || (PLANT.has(x.type) && GATHER_BY_ID[x.id])) ? `/pics/b/${x.id}${sh ? '~s' : ''}.webp` : '');
/** 圖鑑卡片用的大圖 */
export const dexIcon = (x) => (picUrl(x) ? `<img class="dex-pic" src="${picUrl(x)}" alt="" loading="lazy">` : `<i class="dex-emoji">${x.icon}</i>`);
/** 背包、選單小格子用的圖 */
export const smallIcon = (x) => (picUrl(x) ? `<img class="mini-pic" src="${picUrl(x)}" alt="" loading="lazy">` : x.icon);
