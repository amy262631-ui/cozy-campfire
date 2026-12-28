import { BUG_SIZE } from '../game/lampBugs.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { TRASH_BY_ID } from '../game/trash.js';
import { CROPS } from '../game/garden.js';
import { DISHES } from '../game/cooking.js';
import { DARK, POT_RECIPES } from '../game/potCooking.js';
import { EGGS, GARDEN_EXTRAS, FISH_FOODS, DRIED, materialOf } from '../game/materials.js';

/**
 * 🖼️ 採集、水中生物的實物圖（public/pics/b，scripts/pics/run.py 拍的；作者 12/24「圖鑑都很簡單」）
 *   picUrl(x)：有圖回傳網址、沒有回傳 ''（照舊用小圖示）。12/24 22:06 作者「圖鑑都要統一風格」：全部直接換，不等 2/22
 *   ♻️ 垃圾沒有日期，直接換
 *   sh：✨ 異色蟲
 */
/**
 * 🍲 料理的實物圖（public/pics/d；作者 12/29「料理圖鑑模型設計」）：食譜 80、自由料理 112、黑暗料理 13，共 205 道；自由料理一道一張，不分魚種、口味（p.steam.40~s_soy → steam）
 *   圖是透明底，底色在 style.css 的 .dish-pic
 */
export const DISH_PIC = new Set([...DISHES.map((d) => d.id), ...POT_RECIPES.filter((r) => !r.alias).map((r) => r.id), ...DARK.map((d) => `d_${d.id}`)]);
export const dishPicUrl = (id) => {
  const k = id?.startsWith('p.') ? id.slice(2).split('~')[0].split('.')[0] : id;
  return DISH_PIC.has(k) ? `/pics/d/${k}.webp` : '';
};
/** 料理的圖（d：料理資料，或自由料理的食譜）；沒圖＝小圖示 */
export const dishIcon = (d, none = '🍲') => {
  const u = d && dishPicUrl(d.need && !d.pot && !DISH_PIC.has(d.id) ? `p.${d.id}` : d.id);
  return u ? `<img class="dish-pic" src="${u}" alt="" loading="lazy">` : d?.icon ?? none;
};
/** 🏛️ 標本櫃的魚拓、異色、垃圾、手作（作者 12/24「圖樣都要優化過的樣子」） */
const museumPic = (x) => (!x ? '' : x.type === 'dish' ? dishPicUrl(x.dish ?? `p.${x.pot}`) : x.type === 'dark' ? dishPicUrl(`p.d_${x.dark}`) : x.trash && x.type === 'trash' ? `/pics/b/tr_${x.trash}.webp` : x.craft ? `/pics/f/${x.craft}.webp` : ['fish', 'shiny', 'bfish'].includes(x.type) && x.fish >= 0 ? `/pics/b/fish${x.fish}${x.type === 'shiny' ? '~s' : ''}.webp` : '');
const PLANT = new Set(['mush', 'flower', 'fruit', 'stone', 'shell', 'treasure']);
/** 🥕🥚 蔬菜、蛋、瓜棚、加工食材（作者 12/28 18:49；模型在 scripts/pics/produce.js，只拍照用） */
const FOOD = new Set([...CROPS, ...EGGS, ...GARDEN_EXTRAS, ...FISH_FOODS, ...DRIED].map((x) => x.id));
export const picUrl = (x, sh = false) => museumPic(x) || (x && FOOD.has(x.id) ? `/pics/b/${x.id}.webp` : '') || (x && TRASH_BY_ID[x.id] ? `/pics/b/tr_${x.id}.webp` : x && (x.aq || BUG_SIZE[x.id] || (PLANT.has(x.type) && GATHER_BY_ID[x.id])) ? `/pics/b/${x.id}${sh ? '~s' : ''}.webp` : '');
/** 圖鑑卡片用的大圖 */
export const dexIcon = (x) => (picUrl(x) ? `<img class="dex-pic" src="${picUrl(x)}" alt="" loading="lazy">` : `<i class="dex-emoji">${x.icon}</i>`);
/** 背包、選單小格子用的圖 */
export const smallIcon = (x) => (picUrl(x) ? `<img class="mini-pic" src="${picUrl(x)}" alt="" loading="lazy">` : x.icon);
/** 🎁 送禮清單的圖（作者 12/29「送禮物給好友 圖示要變成模型」）：分類、id → 網址；沒有圖回傳 '' */
export const giftPic = (cat, id) => (cat === 'dish' ? dishPicUrl(String(id)) : cat === 'furn' ? `/pics/f/${id}.webp` : cat === 'fish' ? `/pics/b/fish${id}.webp` : cat === 'tool' ? `/pics/d/gt_${id}.webp` : picUrl(materialOf(id)));
/** 清單左邊的小格：圖載不到就換回小圖示 */
export const giftIcon = (cat, id, icon) => {
  const u = giftPic(cat, id);
  return u ? `<img class="dish-pic" src="${u}" alt="" loading="lazy" data-ic="${icon}" onerror="this.replaceWith(this.dataset.ic)">` : icon;
};
