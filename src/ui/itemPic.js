import { BUG_SIZE } from '../game/lampBugs.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { TRASH_BY_ID } from '../game/trash.js';
import { CROPS } from '../game/garden.js';
import { DISHES } from '../game/cooking.js';
import { DARK, POT_RECIPES } from '../game/potCooking.js';
import { EGGS, GARDEN_EXTRAS, FISH_FOODS, DRIED, materialOf, ALL_MATERIAL_IDS } from '../game/materials.js';
import { basketCat, giftInfo, GIFT_TOOL_IDS } from '../game/gifts.js';
import { FURNITURE_CATALOG } from '../game/furnitureCatalog.js';
import { FISH } from '../fishing/fishData.js';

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

/**
 * 💌 密頻的送禮卡（作者 12/29 07:44 貼圖）：卡片只存了中文名字 → 用名字找回是哪一樣東西的圖（以前送的也看得到）
 *   自由料理的名字帶魚名、口味（吳郭魚飯糰（韓式甜辣口味）），用食譜的寫法去對
 */
let byName = null;
export function giftPicByName(zh) {
  if (!byName) {
    byName = new Map();
    const put = (n, u) => n && u && !byName.has(n) && byName.set(n, u);
    for (const c of ['gather', 'veg', 'food', 'trash']) for (const id of ALL_MATERIAL_IDS) if (basketCat(id) === c) put(materialOf(id)?.zh, giftPic(c, id));
    for (const id of GIFT_TOOL_IDS) put(giftInfo('tool', id)?.zh, giftPic('tool', id));
    FISH.forEach((f, i) => !f.junk && put(f.zh ?? f.name, giftPic('fish', i)));
    for (const d of DISHES) put(d.zh, dishPicUrl(d.id));
    for (const r of [...POT_RECIPES, ...DARK.map((d) => ({ ...d, id: `d_${d.id}` }))]) if (r.zh && !r.zh.includes('{')) put(r.zh, dishPicUrl(`p.${r.id}`));
    for (const f of FURNITURE_CATALOG) put(f.zh, giftPic('furn', f.id));
  }
  const nm = zh.replace(/（[^（）]*）$/u, '');
  const hit = byName.get(zh) ?? byName.get(nm);
  if (hit) return hit;
  for (const r of POT_RECIPES) {
    const [a, b] = (r.zh ?? '').split('{fish}');
    if (b != null && nm.length > a.length + b.length && nm.startsWith(a) && nm.endsWith(b) && FISH.some((f) => f.name === nm.slice(a.length, nm.length - b.length))) return dishPicUrl(`p.${r.id}`);
  }
  return '';
}
