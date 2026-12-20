/**
 * 🏛️ 營地標本櫃（前端、伺服器共用的資料）。
 *
 * - 大家一起把東西捐進標本櫃，每一格寫上「第一個捐的人」
 * - 每個人每天只能捐一件（慢慢一起填滿，不會一下子就滿了）
 * - 分類：迷霧森林的蘑菇、果實、野花、蟲蟲，湖邊的石頭、貝殼，營火寶藏，還有魚拓（釣過的魚）
 *   採集品捐出去會從採集籃拿走一個；魚拓只要釣過那種魚就能捐（魚都放回湖裡了）
 * - 11/19 作者：快滿了 → 擴充（11/20 開）：🥕 菜園蔬菜（捐 1 個收成的）、✨ 異色魚拓（釣過那種的異色魚）、♻️ 怪東西展（捐 1 件垃圾）
 *   🍳 料理展示（捐 1 份煮好的料理）、🌟 傳說目擊牆（森林傳說經過時，第一個遇見的人自動寫上，不用捐）：作者排 11/28 做，跟 11/27 那批一起開
 */
import { GATHER_ITEMS, GATHER_TYPES } from './gathering.js';
import { FISH } from '../fishing/fishData.js';
import { CROPS } from './garden.js';
import { GARDEN_EXTRAS } from './materials.js';
import { TRASH } from './trash.js';
import { isOpen } from './dailySpecial.js';
import { DISHES } from './cooking.js';
import { POT_RECIPES, DARK } from './potCooking.js';
import { LEGENDS } from './legendRules.js';
import { RECIPES } from './crafting.js';
import { CATALOG_BY_ID } from './furnitureCatalog.js';
import { AQUA_FROM } from './aquatic.js';

/** 每個人每天能捐幾件 */
export const DONATE_PER_DAY = 1;
/** 11/22 擴充的分類哪天打開 */
export const MUSEUM_MORE = '2026-11-19'; // 作者 11/19：改成跟 11/20 更新一起開

const fishIcon = (f) => (f.legend ? '🐉' : f.rarity >= 5 ? '🐠' : f.rarity >= 4 ? '🐡' : '🐟');
export const MUSEUM_FISH = FISH.map((f, i) => ({ f, i }))
  .filter(({ f }) => !f.junk && !f.boat && !f.fire && !f.coop) // ⛵ 船釣、🔥 營火河畔限定的不放
  .map(({ f, i }) => ({ id: `fish_${i}`, fish: i, type: 'fish', icon: fishIcon(f), name: f.name, rarity: Math.min(3, Math.max(1, Math.ceil((f.rarity || 1) / 2))) }));
const MORE = { from: MUSEUM_MORE };
/** 🥕 菜園蔬菜（id 就是蔬菜的 id，捐了從採集籃拿走一個） */
const MUSEUM_VEG = [
  ...CROPS.map((c) => ({ id: c.id, type: 'veg', icon: c.icon, zh: c.zh, rarity: c.seed <= 1 ? 1 : c.seed <= 2 ? 2 : 3, ...MORE, ...(c.from ? { from: c.from } : {}) })),
  // 🎋 12/18 作者「新的東西標本也要跟上」：熟透苦瓜的紅色苦瓜籽、老絲瓜做的菜瓜布（捐 1 個，12/19 開）
  ...GARDEN_EXTRAS.filter((x) => x.id !== 'bamboo').map((x) => ({ id: x.id, type: 'veg', icon: x.icon, zh: x.zh, rarity: 3, from: '2026-12-19' })),
];
/** ✨ 異色魚拓（每月限定的魚沒有算） */
const MUSEUM_SHINY = FISH.map((f, i) => ({ f, i }))
  .filter(({ f }) => !f.junk && !f.month && !f.boat && !f.fire && !f.coop)
  .map(({ f, i }) => ({ id: `shiny_${i}`, fish: i, type: 'shiny', icon: '✨', name: f.name, rarity: 3, ...MORE }));
/** ♻️ 怪東西展（捐了從垃圾袋拿走一件） */
const MUSEUM_TRASH = TRASH.map((x) => ({ id: `trash_${x.id}`, trash: x.id, type: 'trash', icon: x.icon, zh: x.zh, rarity: x.rarity, ...MORE }));

/** 🍳 料理展示、🌟 傳說目擊牆哪天打開 */
export const MUSEUM_DISH_FROM = '2026-11-27';
const MORE2 = { from: MUSEUM_DISH_FROM };
/** 🍳 料理展示：營火料理（每月限定的不算）＋自由料理鍋的一般／隱藏食譜（求生、家常、黑暗料理不算）。捐 1 份那道料理（哪種魚、什麼口味都可以） */
const later = (a, b) => (a && b ? (a > b ? a : b) : a || b);
const MUSEUM_DISH = [
  ...DISHES.filter((d) => !d.month && !d.aq).map((d) => ({ id: `dish_${d.id}`, dish: d.id, type: 'dish', icon: d.icon, zh: d.zh, rarity: d.need?.length >= 3 ? 2 : 1, from: later(MUSEUM_DISH_FROM, d.from) })), // 🥒 12/18 苦瓜絲瓜料理：跟著那道菜開的那天出現
  // 🦐 12/13 作者「有新的物品就一起新增」：水中生物料理也放，跟著那道菜開放的那天一起出現
  ...DISHES.filter((d) => !d.month && d.aq).map((d) => ({ id: `dish_${d.id}`, dish: d.id, type: 'dish', icon: d.icon, zh: d.zh, rarity: d.need?.length >= 3 ? 2 : 1, from: later(MUSEUM_DISH_FROM, d.from ?? AQUA_FROM) })),
  ...POT_RECIPES.filter((r) => !r.basic && !r.alias && r.kind !== 'survival').map((r) => ({ id: `pdish_${r.id}`, pot: r.id, type: 'dish', icon: r.icon, zh: r.zh, fishT: r.need.includes('F'), rarity: r.kind ? 3 : 2, from: later(MUSEUM_DISH_FROM, r.from) })),
];
/** 💀 黑暗料理展（作者 11/30）：捐 1 份那道黑暗料理，跟標本牆一起 12/4 開 */
export const MUSEUM_DARK_FROM = '2026-12-04';
const MUSEUM_DARK = DARK.map((d) => ({ id: `dark_${d.id}`, dark: d.id, type: 'dark', icon: d.icon, zh: d.zh, rarity: 1, from: MUSEUM_DARK_FROM }));
/**
 * 🏛️ 12/10 作者「標本快集完了」「加新的＋集滿有慶祝，兩個都要」→ 12/11（五）開兩個新分類：
 *   ⛵ 河畔・船釣魚拓：營火河畔、船上才釣得到的魚（釣過就能捐魚拓）
 *   🔨 手作展：手作家具（捐 1 件收在背包、沒擺出來的）
 */
export const MUSEUM_1211 = '2026-12-11';
const MUSEUM_BFISH = FISH.map((f, i) => ({ f, i }))
  .filter(({ f }) => !f.junk && (f.boat || f.fire) && !f.coop)
  .map(({ f, i }) => ({ id: `bfish_${i}`, fish: i, type: 'bfish', icon: fishIcon(f), name: f.name, rarity: 3, from: MUSEUM_1211 }));
const MUSEUM_CRAFT = RECIPES.filter((r) => CATALOG_BY_ID[r.id]).map((r) => ({ id: `craft_${r.id}`, craft: r.id, type: 'craft', icon: CATALOG_BY_ID[r.id].icon ?? '🔨', zh: CATALOG_BY_ID[r.id].zh ?? r.id, rarity: (r.need?.length ?? 0) >= 4 ? 3 : 2, from: CATALOG_BY_ID[r.id].from && CATALOG_BY_ID[r.id].from > MUSEUM_1211 ? CATALOG_BY_ID[r.id].from : MUSEUM_1211 })); // 🫧 12/18 新手作照自己的開放日
/**
 * 🦐 12/13 作者「標本櫃自動打開，只要有新的物品就一起新增」：水中生物一個分類，
 *   每一隻照自己開放的日子出現（蝦蜆蟹水母 12/13、章魚小管 1/1、釣蝦場 1/8⋯⋯之後加新的也會自己跟上）
 *   捐 1 隻採集籃裡的（跟蘑菇、石頭一樣）
 */
const MUSEUM_AQUA = GATHER_ITEMS.filter((x) => x.aq).map((x) => ({ ...x, type: 'aqua', from: later(x.from, AQUA_FROM) }));
/** 集滿判斷：傳說目擊牆不算（不能捐，要剛好遇到） */
export const museumCountable = (x) => x.type !== 'legend';
/** 全部集滿：每個捐過的人送紀念獎盃＋松果 */
export const MUSEUM_ALL_PC = 50;
/** 🌟 傳說目擊牆：不能捐，傳說經過時第一個遇見的人自動寫上 */
const MUSEUM_LEGEND = LEGENDS.map((L) => ({ id: `legend_${L.id}`, legend: L.id, type: 'legend', icon: L.icon, zh: L.zh, rarity: 3, ...MORE2 }));
/** 料理 id（背包裡的）是不是這一格的料理 */
// 🥧 12/20 小烤箱烤出來的 ⭐ 金黃版（id 後面多 .g）也算那一道
export const dishFits = (it, dishId) => (it.dish ? dishId === it.dish || dishId === `${it.dish}.g` : !!it.pot && (dishId === `p.${it.pot}` || dishId.startsWith(`p.${it.pot}.`) || dishId.startsWith(`p.${it.pot}~`)));

const ALL_CATS = [
  ...GATHER_TYPES.filter((x) => !x.aq).map((x) => ({ id: x.id, icon: x.icon, zh: x.zh })), // 🦐 12/11 水中生物先不放標本櫃（不改到總格數）
  { id: 'fish', icon: '🎣', zh: '魚拓' },
  { id: 'veg', icon: '🥕', zh: '菜園蔬菜', ...MORE },
  { id: 'shiny', icon: '✨', zh: '異色魚拓', ...MORE },
  { id: 'trash', icon: '♻️', zh: '怪東西展', ...MORE },
  { id: 'dish', icon: '🍳', zh: '料理展示', ...MORE2 },
  { id: 'dark', icon: '💀', zh: '黑暗料理展', from: MUSEUM_DARK_FROM },
  { id: 'legend', icon: '🌟', zh: '傳說目擊牆', ...MORE2 },
  { id: 'bfish', icon: '⛵', zh: '河畔・船釣魚拓', from: MUSEUM_1211 },
  { id: 'craft', icon: '🔨', zh: '手作展', from: MUSEUM_1211 },
  { id: 'aqua', icon: '🦐', zh: '水中生物', from: AQUA_FROM },
];
const ALL_ITEMS = [...GATHER_ITEMS.filter((x) => !x.aq).map((x) => ({ ...x })), ...MUSEUM_FISH, ...MUSEUM_VEG, ...MUSEUM_SHINY, ...MUSEUM_TRASH, ...MUSEUM_DISH, ...MUSEUM_DARK, ...MUSEUM_LEGEND, ...MUSEUM_BFISH, ...MUSEUM_CRAFT, ...MUSEUM_AQUA];
/** 現在打開的分類、格子（11/22 前不含新的三類） */
export const museumCats = () => ALL_CATS.filter((x) => isOpen(x));
export const museumItems = () => ALL_ITEMS.filter((x) => isOpen(x));
/** 舊的名字：全部（伺服器查 id 用；能不能捐另外看 isOpen） */
export const MUSEUM_ITEMS = ALL_ITEMS;
export const MUSEUM_CATS = ALL_CATS;
export const MUSEUM_BY_ID = Object.fromEntries(ALL_ITEMS.map((x) => [x.id, x]));
