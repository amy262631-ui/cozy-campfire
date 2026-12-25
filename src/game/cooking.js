/**
 * 🍲 營火料理：把菜園的蔬菜、採集品拿到營火旁的料理鍋煮。
 * 料理可以吃（頭上冒出料理的小圖示）、送給同一區的朋友。前端、伺服器共用。
 * ⚠️ id 存檔用，不能改。
 */
import { RESERVED, materialOf } from './materials.js';
import { potDish, potName, parseToken } from './potCooking.js';
import { monthOn } from './season.js';
import { aquaItemOpen } from './aquatic.js';
import { isOpen } from './dailySpecial.js';

export const DISHES = [
  { id: 'roast_corn', icon: '🌽', zh: '烤玉米', need: [{ id: 'corn', n: 1 }] },
  { id: 'roast_sweetpotato', icon: '🍠', zh: '烤地瓜', need: [{ id: 'sweetpotato', n: 1 }] },
  { id: 'veg_skewer', icon: '🍢', zh: '蔬菜串燒', need: [{ type: 'veg', n: 3 }] },
  { id: 'pumpkin_soup', icon: '🎃', zh: '南瓜濃湯', need: [{ id: 'pumpkin', n: 1 }, { id: 'potato', n: 1 }] },
  { id: 'mush_soup', icon: '🍄', zh: '蘑菇濃湯', need: [{ type: 'mush', n: 2 }, { id: 'potato', n: 1 }] },
  { id: 'tomato_stew', icon: '🍅', zh: '番茄燉菜', need: [{ id: 'tomato', n: 2 }, { id: 'cabbage', n: 1 }] },
  { id: 'mush_stirfry', icon: '🥘', zh: '野菇炒時蔬', need: [{ type: 'mush', n: 1 }, { id: 'pepper', n: 1 }, { id: 'carrot', n: 1 }] },
  { id: 'cabbage_roll', icon: '🥬', zh: '高麗菜捲', need: [{ id: 'cabbage', n: 1 }, { type: 'mush', n: 1 }, { id: 'carrot', n: 1 }] },
  { id: 'berry_pie', icon: '🥧', zh: '莓果派', need: [{ type: 'fruit', n: 3 }] },
  { id: 'carrot_cake', icon: '🍰', zh: '紅蘿蔔蛋糕', need: [{ id: 'carrot', n: 2 }, { type: 'fruit', n: 1 }] },
  { id: 'flower_tea', icon: '🍵', zh: '野花草茶', need: [{ type: 'flower', n: 2 }] },
  { id: 'big_pot', icon: '🍲', zh: '營火大鍋菜', need: [{ type: 'veg', n: 5 }, { type: 'mush', n: 2 }], big: true },
  // ---- 11/06 擴充（加在最後面）----
  { id: 'summer_salad', icon: '🥗', zh: '夏日沙拉', need: [{ id: 'cucumber', n: 1 }, { id: 'tomato', n: 1 }, { id: 'cabbage', n: 1 }] },
  { id: 'melon_smoothie', icon: '🍉', zh: '西瓜冰沙', need: [{ id: 'watermelon', n: 1 }, { type: 'fruit', n: 1 }] },
  { id: 'berry_daifuku', icon: '🍡', zh: '草莓栗子大福', need: [{ id: 'garden_strawberry', n: 2 }, { id: 'chestnut', n: 1 }] },
  { id: 'onion_rings', icon: '🧅', zh: '洋蔥圈', need: [{ id: 'onion', n: 2 }] },
  { id: 'salted_edamame', icon: '🫛', zh: '鹽水毛豆', need: [{ id: 'edamame', n: 2 }] },
  { id: 'roast_eggplant', icon: '🍆', zh: '烤茄子', need: [{ id: 'eggplant', n: 1 }, { id: 'chili', n: 1 }] },
  { id: 'forest_curry', icon: '🍛', zh: '森林咖哩', need: [{ id: 'potato', n: 1 }, { id: 'carrot', n: 1 }, { id: 'onion', n: 1 }, { type: 'mush', n: 1 }] },
  { id: 'roast_chestnut', icon: '🌰', zh: '糖炒栗子', need: [{ id: 'chestnut', n: 2 }] },
  { id: 'honey_cookie', icon: '🍪', zh: '榛果蜂蜜餅乾', need: [{ id: 'hazelnut', n: 2 }, { type: 'flower', n: 1 }] },
  { id: 'lavender_tea', icon: '🍵', zh: '薰衣草奶茶', need: [{ id: 'lavender', n: 2 }] },
  { id: 'petal_jelly', icon: '🌸', zh: '花瓣果凍', need: [{ type: 'flower', n: 3 }, { type: 'fruit', n: 1 }] },
  { id: 'lions_mane_soup', icon: '🍲', zh: '猴頭菇燉湯', need: [{ id: 'lions_mane', n: 1 }, { id: 'potato', n: 1 }, { id: 'onion', n: 1 }] },
  { id: 'star_pudding', icon: '🍮', zh: '星砂布丁', need: [{ id: 'star_sand', n: 1 }, { type: 'fruit', n: 2 }] },
  { id: 'gold_tart', icon: '🥧', zh: '金色漿果塔', need: [{ id: 'gold_berry', n: 1 }, { type: 'fruit', n: 2 }] },
  { id: 'moon_soup', icon: '🌙', zh: '月光蘿蔔湯', need: [{ id: 'moon_radish', n: 1 }, { id: 'glow_mush', n: 1 }] },
  { id: 'spicy_pot', icon: '🌶️', zh: '營火麻辣鍋', need: [{ id: 'chili', n: 2 }, { type: 'veg', n: 3 }, { type: 'mush', n: 1 }], big: true }, // 大菜：像大鍋菜一樣分給附近的人
  // 🍖 只能用自家門口的烤肉爐做（grill）
  { id: 'camp_skewer', icon: '🍢', zh: '營地烤肉串', need: [{ type: 'veg', n: 2 }, { type: 'mush', n: 2 }], grill: true },
  { id: 'grill_platter', icon: '🔥', zh: '炭烤拼盤', need: [{ id: 'corn', n: 1 }, { id: 'sweetpotato', n: 1 }, { id: 'onion', n: 1 }], grill: true },
  // ---- 🗓️ 每月限定（month：那個月才煮得出來；不算進全收集）----
  { id: 'popcorn', icon: '🍿', zh: '爆米花', need: [{ id: 'corn', n: 2 }], month: 11 }, // 11 月：露營電影夜
  { id: 'gingerbread', icon: '🍪', zh: '薑餅人', need: [{ type: 'fruit', n: 2 }, { id: 'sweetpotato', n: 1 }], month: 12 }, // 🎄 12 月（作者 11/16）
  // ---- 🦐 12/18 水產（aq：12/18 開；跟每月限定一樣不算進全收集、標本櫃、熊老闆收料理）----
  { id: 'salt_shrimp', icon: '🍤', zh: '鹽烤溪蝦', need: [{ type: 'shrimp', n: 2 }], aq: true },
  { id: 'clam_soup', icon: '🥣', zh: '蜆仔湯', need: [{ type: 'clam', n: 3 }], aq: true },
  { id: 'garlic_clam', icon: '🧄', zh: '蒜炒蜆仔', need: [{ type: 'clam', n: 2 }, { id: 'garlic', n: 1 }], aq: true },
  { id: 'shrimp_egg', icon: '🍳', zh: '蝦仁炒蛋', need: [{ type: 'shrimp', n: 2 }, { id: 'egg', n: 1 }], aq: true },
  { id: 'steam_crab', icon: '🦀', zh: '清蒸溪蟹', need: [{ type: 'crab', n: 2 }], aq: true, from: '2026-12-13' }, // 🔦 12/25 夜間照水
  // ---- 🎣 1/15 釣蝦場 ----
  { id: 'grill_tshrimp', icon: '🍢', zh: '鹽烤泰國蝦', need: [{ type: 'pondshrimp', n: 1 }], aq: true, from: '2027-01-08', pond: true }, // 只在釣蝦場的烤蝦爐烤
  { id: 'pepper_shrimp', icon: '🧂', zh: '胡椒蝦', need: [{ type: 'pondshrimp', n: 2 }, { id: 'garlic', n: 1 }], aq: true, from: '2027-01-08', pondOk: true }, // 台式熱炒風味：營火、烤蝦爐都能煮
  { id: 'crab_corn_soup', icon: '🌽', zh: '蟹肉玉米濃湯', need: [{ type: 'crab', n: 1 }, { id: 'corn', n: 1 }, { id: 'potato', n: 1 }], aq: true, from: '2026-12-13' },
  // ---- 🐙🦑 1/8 章魚壺、夜釣 ----
  { id: 'takoyaki', icon: '🐙', zh: '章魚燒', need: [{ type: 'octo', n: 1 }, { id: 'egg', n: 1 }, { id: 'onion', n: 1 }], aq: true, from: '2027-01-01' },
  { id: 'sanbei_octo', icon: '🍲', zh: '三杯章魚', need: [{ type: 'octo', n: 1 }, { id: 'garlic', n: 1 }, { id: 'chili', n: 1 }], aq: true, from: '2027-01-01' },
  { id: 'grill_tentacle', icon: '🍢', zh: '烤章魚腳', need: [{ type: 'octo', n: 1 }], aq: true, from: '2027-01-01' },
  { id: 'sanbei_squid', icon: '🦑', zh: '三杯小管', need: [{ type: 'squid', n: 2 }, { id: 'garlic', n: 1 }], aq: true, from: '2027-01-01' },
  { id: 'squid_rings', icon: '⭕', zh: '炸魷魚圈', need: [{ type: 'squid', n: 1 }, { id: 'egg', n: 1 }], aq: true, from: '2027-01-01' },
  { id: 'squid_noodle', icon: '🍜', zh: '透抽米粉', need: [{ id: 'sq_neritic', n: 1 }, { id: 'onion', n: 1 }, { id: 'cabbage', n: 1 }], aq: true, from: '2027-01-01' },
  // ---- 🦆 12/15 作者：鹹鴨蛋料理（duck：跟限定料理一樣不算進全收集；鹹鴨蛋要用醃缸醃） ----
  { id: 'salt_pumpkin', icon: '🎃', zh: '鹹蛋炒南瓜', need: [{ id: 'pumpkin', n: 1 }, { id: 'salt_egg', n: 1 }], duck: true },
  { id: 'gold_corn', icon: '🌽', zh: '金沙玉米', need: [{ id: 'corn', n: 2 }, { id: 'salt_egg', n: 1 }], duck: true },
  { id: 'salt_rice', icon: '🍚', zh: '鹹蛋炒飯', need: [{ id: 'rice', n: 1 }, { id: 'scallion', n: 1 }, { id: 'salt_egg', n: 1 }], duck: true },
  { id: 'gold_eggplant', icon: '🍆', zh: '金沙茄子', need: [{ id: 'eggplant', n: 1 }, { id: 'salt_egg', n: 1 }], duck: true },
  { id: 'gold_shrimp', icon: '🦐', zh: '金沙蝦', need: [{ type: 'pondshrimp', n: 1 }, { id: 'salt_egg', n: 1 }], duck: true, aq: true, from: '2027-01-08', pondOk: true },
  // ---- 🥒 12/18 作者：苦瓜、絲瓜料理（12/19 開；鹹蛋苦瓜用鹹鴨蛋 → duck） ----
  { id: 'salt_bitter', icon: '🥚', zh: '鹹蛋苦瓜', need: [{ id: 'bitter_green', n: 1 }, { id: 'salt_egg', n: 1 }], duck: true, from: '2026-12-19' },
  { id: 'bitter_egg', icon: '🍳', zh: '苦瓜炒蛋', need: [{ id: 'bitter_green', n: 1 }, { id: 'egg', n: 1 }], from: '2026-12-19' },
  { id: 'white_bitter_salad', icon: '🥗', zh: '涼拌白玉苦瓜', need: [{ id: 'bitter_white', n: 1 }, { id: 'garlic', n: 1 }], from: '2026-12-19' },
  { id: 'bitter_apple_juice', icon: '🧃', zh: '苦瓜蘋果汁', need: [{ id: 'bitter_white', n: 1 }, { id: 'wild_apple', n: 1 }], from: '2026-12-19' },
  { id: 'wild_bitter_tea', icon: '🍵', zh: '山苦瓜茶', need: [{ id: 'bitter_wild', n: 2 }], from: '2026-12-19' },
  { id: 'loofah_egg', icon: '🍳', zh: '絲瓜炒蛋', need: [{ id: 'loofah', n: 1 }, { id: 'egg', n: 1 }], from: '2026-12-19' },
  // ---- 🦪 12/18 作者：潮間帶料理（12/25 開，aq：跟水產料理一樣） ----
  { id: 'oyster_omelet', icon: '🍳', zh: '蚵仔煎', need: [{ type: 'oyster', n: 2 }, { id: 'egg', n: 1 }, { id: 'cabbage', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'oyster_misua', icon: '🍜', zh: '蚵仔麵線', need: [{ type: 'oyster', n: 2 }, { id: 'garlic', n: 1 }, { id: 'scallion', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'fried_oyster', icon: '🍤', zh: '炸牡蠣', need: [{ id: 'tl_bigoyster', n: 1 }, { id: 'egg', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'hamaguri_soup', icon: '🥣', zh: '文蛤湯', need: [{ id: 'aq_hamaguri', n: 2 }, { id: 'scallion', n: 1 }], aq: true, from: '2026-12-21' }, // 🐛 12/21 作者：文蛤 12/13 就摸得到，料理卻鎖到 12/25 → 提早開；12/22 編號原本跟蜆仔湯一樣（clam_soup），蜆仔湯被蓋掉煮不出來 → 換新編號
  { id: 'loofah_clam', icon: '🥒', zh: '絲瓜蛤蜊', need: [{ id: 'loofah', n: 1 }, { id: 'tl_asari', n: 2 }, { id: 'garlic', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'miso_clam', icon: '🍲', zh: '味噌蛤蜊湯', need: [{ id: 'tl_asari', n: 2 }, { id: 'scallion', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'garlic_razor', icon: '🥢', zh: '蒜蓉蒸竹蟶', need: [{ id: 'tl_razor', n: 2 }, { id: 'garlic', n: 1 }], aq: true, from: '2026-12-25' },
  // ---- 🫧 12/18 作者：挖貝小遊戲改版一起加的料理（12/25 開）；sea＝要用掉幾次調味料（🧂 鹽在「自由料理鍋 → 調味料」買） ----
  { id: 'bitter_clam_soup', icon: '🥣', zh: '苦瓜蛤蜊湯', need: [{ id: 'bitter_green', n: 1 }, { id: 'tl_asari', n: 2 }, { id: 'scallion', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'gold_clam_soup', icon: '🌟', zh: '黃金文蛤湯', need: [{ id: 'tl_goldclam', n: 1 }, { id: 'scallion', n: 1 }], aq: true, from: '2026-12-25' },
  { id: 'salt_razor', icon: '🧂', zh: '鹽烤竹蟶', need: [{ id: 'tl_razor', n: 2 }], sea: { salt: 1 }, aq: true, from: '2026-12-25' },
  { id: 'scallion_octo', icon: '🐙', zh: '蔥爆小章魚', need: [{ id: 'tl_octopus', n: 1 }, { id: 'scallion', n: 1 }, { id: 'garlic', n: 1 }], aq: true, from: '2026-12-25' },  // ---- 🏮 12/19 營地緣日的祭典小吃：煮不出來，只能在緣日看板用 🎫 祭典券換（enn: true）；換到放進「我的料理」，可以吃、請客、捐博物館 ----
  { id: 'apple_candy', icon: '🍎', zh: '蘋果糖', need: [], enn: true, from: '2027-01-14' },
  { id: 'cotton_candy', icon: '🍭', zh: '棉花糖', need: [], enn: true, from: '2027-01-14' },
  { id: 'yakisoba', icon: '🍜', zh: '炒麵', need: [], enn: true, from: '2027-01-14' },
  { id: 'fest_corn', icon: '🌽', zh: '醬烤玉米', need: [], enn: true, from: '2027-01-14' },
  { id: 'tangyuan', icon: '🥣', zh: '彩色湯圓', need: [], enn: true, lan: true, from: '2027-02-12' }, // 🏮 元宵猜燈謎送的
  // ♨️ 12/24 溫泉谷的竹籃泡 5 分鐘（spa：不能在鍋子煮；enn＝不進營火鍋、熊老闆不收，跟緣日小吃一樣）
  { id: 'onsen_egg', icon: '🥚', zh: '溫泉蛋', need: [], enn: true, spa: true, from: '2027-01-04' },
  { id: 'onsen_duck', icon: '🪺', zh: '香濃鴨溫泉蛋', need: [], enn: true, spa: true, from: '2027-01-04' },
  { id: 'onsen_gold', icon: '🌟', zh: '黃金溫泉蛋', need: [], enn: true, spa: true, long: true, from: '2027-01-04' },
  // 🥚 12/24 作者「照你說的吧」：溫泉蛋入菜（spaEgg＝要用掉幾顆泡好的溫泉蛋，三種都可以，先用最普通的）
  { id: 'spa_curry', icon: '🍛', zh: '溫泉蛋咖哩飯', need: [{ id: 'rice', n: 1 }, { id: 'potato', n: 1 }, { id: 'carrot', n: 1 }], spaEgg: 1, from: '2027-01-18' },
  { id: 'spa_rice', icon: '🍚', zh: '溫泉蛋蔥花拌飯', need: [{ id: 'rice', n: 1 }, { id: 'scallion', n: 1 }], spaEgg: 1, from: '2027-01-18' },
  // 🟠 3/15 枇杷料理（作者 12/25）
  { id: 'loquat_syrup', icon: '🍮', zh: '冰糖枇杷', need: [{ id: 'loquat', n: 2 }], sea: { sugar: 1 }, from: '2027-03-15' },
  { id: 'loquat_juice', icon: '🧃', zh: '枇杷蘋果汁', need: [{ id: 'loquat', n: 1 }, { id: 'wild_apple', n: 1 }], from: '2027-03-15' },
];
/** 🥚 泡好的溫泉蛋（普通的排前面，煮菜先用掉） */
export const SPA_EGGS = ['onsen_egg', 'onsen_duck', 'onsen_gold'];
export const spaEggN = (dishes) => SPA_EGGS.reduce((a, id) => a + (dishes?.[id] ?? 0), 0);
export const spaEggOk = (d, dishes, times = 1) => !d?.spaEgg || spaEggN(dishes) >= d.spaEgg * times;
/** 煮一份用掉的溫泉蛋（會改 dishes） */
export function takeSpaEgg(d, dishes) {
  for (let k = d.spaEgg ?? 0; k > 0; k--) {
    const id = SPA_EGGS.find((x) => dishes[x] > 0);
    if (!id) return;
    if (--dishes[id] <= 0) delete dishes[id];
  }
}
/** 現在煮得出來嗎（每月限定看月份、水產看 12/18） */
export const dishOn = (d) => (!d.month || monthOn(d.month)) && (!d.aq || aquaItemOpen(d)) && (d.aq || !d.from || isOpen(d)); // 🥒 12/18 一般料理有 from 也照日期開
/** 限定料理（不算進全收集） */
export const dishLimited = (d) => !!(d.month || d.aq || d.duck || d.spa || d.spaEgg);
const BASE_BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]));
/** 🥧 12/20 作者：這幾道用家裡的小烤箱烤有出爐小遊戲（營火鍋照樣能做普通版）；烤得剛好＝「⭐ 金黃版」，id 是「原本 id.g」，效果時間長一半 */
export const OVEN_GAME = new Set(['berry_pie', 'carrot_cake', 'star_pudding', 'gold_tart', 'gingerbread']);
export const goldId = (id) => `${id}.g`;
const goldCache = new Map();
const goldDish = (k) => {
  if (!k.endsWith('.g')) return null;
  const b = BASE_BY_ID[k.slice(0, -2)];
  if (!b || !OVEN_GAME.has(b.id)) return null;
  if (!goldCache.has(k)) goldCache.set(k, { ...b, id: k, base: b.id, gold: true, long: true });
  return goldCache.get(k);
};
/** 🍳 自由料理鍋煮出來的料理（id 是 p. 開頭）也查得到 */
export const DISH_BY_ID = new Proxy(BASE_BY_ID, { get: (o, k) => (typeof k === 'string' ? o[k] ?? goldDish(k) ?? potDish(k) ?? undefined : o[k]) });
/** 料理的名字（tr 是翻譯函式）：一般料理就是 tr(zh)；料理鍋的會帶魚名、口味 */
export const dishName = (d, tr) => (!d ? '' : d.pot ? (tr ? potName(d, tr) : potName(d)) : d.gold ? (tr ? tr('⭐ 金黃{name}', { name: tr(d.zh) }) : `⭐ 金黃${d.zh}`) : tr ? tr(d.zh) : d.zh);
/** 背包裡有的料理（原本的排前面，料理鍋的照 id 排） */
export const myDishes = (dishes = {}) => [
  ...DISHES.flatMap((d) => [d, ...(OVEN_GAME.has(d.id) ? [goldDish(goldId(d.id))] : [])]).filter((d) => dishes[d.id] > 0),
  ...Object.keys(dishes).filter((id) => id.startsWith('p.') && dishes[id] > 0).sort().map(potDish).filter(Boolean),
];
/** 🥧 11/14：帳篷裡的「小烤箱」只能做這些（甜點、烤的）；瓦斯爐、灶台做烤肉爐限定以外的全部 */
export const BAKE_DISHES = new Set(['roast_sweetpotato', 'roast_corn', 'berry_pie', 'carrot_cake', 'berry_daifuku', 'roast_chestnut', 'honey_cookie', 'petal_jelly', 'star_pudding', 'gold_tart', 'popcorn', 'gingerbread']);
/** 在家的哪種爐子能不能做這道（at：stove／oven） */
// 🥧 12/20 作者「有些特殊料理得要家裡烤爐」：料理寫 bake: true ＝只有帳篷裡的小烤箱能做（營火鍋、瓦斯爐、烤肉爐都不行）
export const homeCanCook = (d, at) => !!d && !d.grill && (at === 'oven' ? BAKE_DISHES.has(d.id) || !!d.bake : at === 'stove' && !d.bake);
/** 第一次煮出某道料理送的松果（大鍋菜特別多） */
export const dishFirstGain = (d) => (d.big ? 10 : 3);
/** 🧂 12/18 有的料理要用調味料（sea: { salt: 1 }）：sea＝玩家有的調味料次數 { salt: 5 } */
export const seaOk = (d, sea, times = 1) => Object.entries(d?.sea ?? {}).every(([k, n]) => (sea?.[k] ?? 0) >= n * times);
for (const d of DISHES) for (const s of d.need) if (s.id && materialOf(s.id)?.type !== 'veg') RESERVED.add(s.id); // 蔬菜不保留：「任意蔬菜」都可以用

/**
 * 😋 吃料理的「飽飽」小效果（11/06 作者確認：10 分鐘）。一次只有一種，吃新的就換掉舊的。
 *   v：[第 1 級, 第 2 級] 的數值（簡單的料理第 1 級，難的料理第 2 級）
 *   speed 走路變快（倍數，騎腳踏車時取比較快的那個，不會疊加）
 *   gather 採集時多拿一個的機率
 *   fish 稀有魚（★★★ 以上）出現的機率倍數
 *   idle 掛機撿松果的間隔（分鐘，原本 5 分鐘；每天上限不變）
 */
export const BUFF_MS = 10 * 60 * 1000;
export const BUFFS = {
  speed: { icon: '👟', zh: '腳步輕快', v: [1.2, 1.35], desc: '走路變快' },
  gather: { icon: '🧺', zh: '採集達人', v: [0.3, 0.5], desc: '採集時有機會多拿一個' },
  fish: { icon: '🎣', zh: '釣魚好運', v: [1.5, 2], desc: '比較容易釣到稀有魚' },
  idle: { icon: '🌰', zh: '掛機加速', v: [4, 3], desc: '掛機撿松果變快' },
  // 💀 黑暗料理、🥾 求生料理吃了：臉焦黑、頭髮炸開、頭上冒煙（大家看得到），走路慢一點（作者 11/19）
  burnt: { icon: '😵', zh: '黑暗料理後遺症', v: [0.85, 0.85], desc: '臉焦黑、走路慢一點' },
};
/** 每道料理的效果：[種類, 等級 1～2] */
const BASE_FX = {
  roast_corn: ['speed', 1],
  roast_sweetpotato: ['speed', 1],
  veg_skewer: ['speed', 1],
  onion_rings: ['speed', 1],
  salted_edamame: ['speed', 1],
  summer_salad: ['speed', 2],
  melon_smoothie: ['speed', 2],
  camp_skewer: ['speed', 2],
  grill_platter: ['speed', 2],
  spicy_pot: ['speed', 2],
  flower_tea: ['gather', 1],
  lavender_tea: ['gather', 1],
  roast_chestnut: ['gather', 1],
  honey_cookie: ['gather', 2],
  petal_jelly: ['gather', 2],
  berry_daifuku: ['gather', 2],
  carrot_cake: ['gather', 2],
  mush_soup: ['fish', 1],
  pumpkin_soup: ['fish', 1],
  salt_pumpkin: ['fish', 2],
  oyster_omelet: ['speed', 2], // 🦪 12/25 潮間帶料理
  oyster_misua: ['idle', 2],
  fried_oyster: ['fish', 2],
  hamaguri_soup: ['fish', 1],
  loofah_clam: ['gather', 2],
  miso_clam: ['gather', 1],
  garlic_razor: ['speed', 2],
  apple_candy: ['speed', 1], // 🏮 緣日小吃
  cotton_candy: ['idle', 1],
  yakisoba: ['gather', 1],
  fest_corn: ['speed', 1],
  tangyuan: ['gather', 2], // 🏮 元宵
  onsen_egg: ['idle', 1], // ♨️ 溫泉蛋：泡湯、掛機撿松果變快（每天上限不變）
  onsen_duck: ['idle', 2],
  spa_curry: ['fish', 2],
  spa_rice: ['gather', 1],
  onsen_gold: ['idle', 2], // 時間多一半
  bitter_clam_soup: ['fish', 2], // 🫧 12/18 挖貝改版料理
  gold_clam_soup: ['fish', 2],
  salt_razor: ['speed', 2],
  scallion_octo: ['gather', 2],
  salt_bitter: ['fish', 2], // 🥒 12/18 苦瓜、絲瓜料理
  bitter_egg: ['speed', 1],
  white_bitter_salad: ['speed', 2],
  loquat_syrup: ['idle', 2], // 🟠 枇杷
  loquat_juice: ['gather', 2],
  bitter_apple_juice: ['gather', 2],
  wild_bitter_tea: ['idle', 1],
  loofah_egg: ['gather', 1], // 🦆 12/15 鹹鴨蛋料理（要醃一天，效果給第 2 級）
  gold_corn: ['speed', 2],
  salt_rice: ['idle', 2],
  gold_eggplant: ['gather', 2],
  gold_shrimp: ['fish', 2],
  tomato_stew: ['fish', 1],
  mush_stirfry: ['fish', 1],
  cabbage_roll: ['fish', 1],
  roast_eggplant: ['fish', 1],
  lions_mane_soup: ['fish', 2],
  moon_soup: ['fish', 2],
  forest_curry: ['fish', 2],
  berry_pie: ['idle', 1],
  star_pudding: ['idle', 2],
  gold_tart: ['idle', 2],
  big_pot: ['idle', 2],
  popcorn: ['speed', 1],
  gingerbread: ['gather', 1],
  salt_shrimp: ['speed', 1],
  clam_soup: ['fish', 1],
  garlic_clam: ['fish', 2],
  shrimp_egg: ['gather', 2],
  steam_crab: ['fish', 1],
  crab_corn_soup: ['idle', 2],
  grill_tshrimp: ['speed', 2],
  pepper_shrimp: ['gather', 2],
  takoyaki: ['idle', 2],
  sanbei_octo: ['fish', 2],
  grill_tentacle: ['speed', 1],
  sanbei_squid: ['fish', 1],
  squid_rings: ['speed', 2],
  squid_noodle: ['gather', 2],
};
export const DISH_FX = new Proxy(BASE_FX, { get: (o, k) => (typeof k === 'string' ? o[k] ?? (goldDish(k) && o[goldDish(k).base]) ?? potDish(k)?.fx ?? undefined : o[k]) });
/** 現在的效果（沒有或過期回傳 null）：{ k, lv, until, v, ...BUFFS[k] } */
export function activeBuff(b, now = Date.now()) {
  if (!b || !BUFFS[b.k] || !(b.until > now)) return null;
  return { ...BUFFS[b.k], k: b.k, lv: b.lv, until: b.until, d: b.d, v: BUFFS[b.k].v[(b.lv ?? 1) - 1] };
}

/**
 * 🍳 12/20 作者：自由料理丟的材料「剛好」是食譜上的一道（例：綠苦瓜＋鹹鴨蛋＝鹹蛋苦瓜）→ 自動認出來做那一道
 * tokens＝自由料理鍋的材料（'m:id'）；只看材料、數量要剛好一樣
 * 12/22：回傳全部對得上的食譜，指定材料越多的排越前面（番茄燉菜要贏過蔬菜串燒）；鴨蛋也算蛋（跟自由料理一樣）
 */
const exactOf = (d) => d.need.reduce((a, x) => a + (x.id ? x.n : 0), 0);
export function bookMatches(tokens) {
  const its = tokens.map(parseToken);
  if (!its.length || its.some((x) => !x || x.k !== 'm')) return [];
  const fits = (d) => {
    if (d.enn || d.spaEgg || !d.need?.length || d.need.reduce((s, x) => s + x.n, 0) !== its.length || !dishOn(d)) return false;
    const left = [...its];
    const need = [...d.need].sort((a, b) => (a.id ? 0 : 1) - (b.id ? 0 : 1)); // 先對指定的材料，再對「某一類」
    return need.every((nd) => {
      for (let i = 0; i < nd.n; i++) {
        let j = left.findIndex((x) => (nd.id ? x.id === nd.id : x.type === nd.type));
        if (j < 0 && nd.id === 'egg') j = left.findIndex((x) => x.id === 'duck_egg');
        if (j < 0) return false;
        left.splice(j, 1);
      }
      return true;
    });
  };
  return DISHES.filter(fits).sort((a, b) => exactOf(b) - exactOf(a));
}
/** 這組材料要不要改做食譜上的料理：r＝potResult 的結果；回傳要依序試的食譜（空的＝照自由料理煮）。伺服器開煮、圖鑑「再煮一次」共用 */
export function bookOver(tokens, r) {
  const exact = (r.recipe?.need ?? []).filter((x) => !String(x).startsWith('@')).length;
  return bookMatches(tokens).filter((d) => r.dark || r.recipe?.basic || (!r.recipe?.kind && exactOf(d) > exact));
}
