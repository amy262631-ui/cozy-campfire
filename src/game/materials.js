/**
 * 採集籃裡的材料（手作家具、營火料理共用的規則；前端、伺服器共用）。
 *
 * 材料寫法：
 *   { id: 'corn', n: 2 }        指定某一種（玉米 2 根）
 *   { type: 'flower', n: 3 }    某一類都可以（任意野花 3 朵）
 * 用「某一類」的材料時：先用數量最多、最常見的；稀有（★★★）的和配方裡會指定的材料（例如南瓜、漂流木）不會被拿去用。
 */
import { GATHER_BY_ID, GATHER_TYPES } from './gathering.js';
import { CROPS, CROP_BY_ID } from './garden.js';
import { TRASH, TRASH_BY_ID } from './trash.js';

/** ♻️ 回收材料（11/07）：回收桶選「留著做手作」，垃圾就放進採集籃，可以做回收手作家具 */
export const MATERIAL_TYPES = [...GATHER_TYPES, { id: 'veg', icon: '🥕', zh: '蔬菜' }, { id: 'trash', icon: '♻️', zh: '回收材料' }, { id: 'egg', icon: '🥚', zh: '雞蛋' }, { id: 'food', icon: '🍢', zh: '加工食材' }, { id: 'dried', icon: '🦐', zh: '乾貨' }];
/** 🐔 小肥雞下的蛋（11/27 起） */
export const EGGS = [
  { id: 'egg', icon: '🥚', zh: '雞蛋', type: 'egg', rarity: 1 },
  { id: 'gold_egg', icon: '🌟', zh: '金蛋', type: 'egg', rarity: 3 },
  // 🦆 12/15 作者：餵小鴨偶爾下鴨蛋；放進醃缸 24 小時變鹹鴨蛋（pickle.js）
  { id: 'duck_egg', icon: '🪺', zh: '鴨蛋', type: 'egg', rarity: 2 },
  { id: 'salt_egg', icon: '🧂', zh: '鹹鴨蛋', type: 'egg', rarity: 2 },
];
const EGG_BY_ID = Object.fromEntries(EGGS.map((x) => [x.id, x]));
/** 🎋 12/18 瓜棚來的東西：熟透苦瓜的籽（種苦瓜時抵 1 包種子）、老絲瓜做的菜瓜布、拆瓜棚拿回的竹子（手作材料） */
export const GARDEN_EXTRAS = [
  { id: 'bitter_seed', icon: '🔴', zh: '紅色苦瓜籽', type: 'seed', rarity: 2, hint: '種苦瓜時會自動用掉，一顆抵一包種子' },
  { id: 'loofah_sponge', icon: '🧽', zh: '菜瓜布', type: 'trash', rarity: 2, hint: '老絲瓜曬乾做的，手作家具的材料' },
  { id: 'bamboo', icon: '🎋', zh: '竹子', type: 'trash', rarity: 1, hint: '拆瓜棚拿回來的，手作家具的材料' },
];
/** 🍢 12/19 打魚漿小遊戲做的魚丸（3 條魚 → 1 份；打得好＝Q 彈魚丸 2 顆，煮出來效果時間長一半） */
export const FISH_FOODS = [
  { id: 'fishball', icon: '🍢', zh: '魚丸', type: 'food', rarity: 1, hint: '保冷箱的魚打成漿做的，可以煮魚丸料理' },
  { id: 'fishball_q', icon: '⭐', zh: 'Q彈魚丸', type: 'food', rarity: 2, hint: '打得很好的魚丸，煮出來的料理效果時間長一半' },
];
/** 🧺 12/19 竹篩曬盤曬出來的乾貨（seafood.js） */
export const DRIED = [
  { id: 'dried_shrimp', icon: '🦐', zh: '蝦米', type: 'dried', rarity: 1, hint: '竹篩曬盤曬乾的小蝦，煮菜很香' },
  { id: 'dried_scallop', icon: '🟤', zh: '干貝', type: 'dried', rarity: 2, hint: '竹篩曬盤曬乾的貝類，熬粥最鮮' },
];
const EXTRA_BY_ID = Object.fromEntries([...GARDEN_EXTRAS, ...FISH_FOODS, ...DRIED].map((x) => [x.id, x]));
export const MATERIAL_TYPE_BY_ID = Object.fromEntries(MATERIAL_TYPES.map((x) => [x.id, x]));

/** 材料的資料（採集品或蔬菜） */
export const materialOf = (id) =>
  GATHER_BY_ID[id] ?? (CROP_BY_ID[id] ? { ...CROP_BY_ID[id], type: 'veg', rarity: 1 } : TRASH_BY_ID[id] ? { ...TRASH_BY_ID[id], type: 'trash' } : (EGG_BY_ID[id] ?? EXTRA_BY_ID[id] ?? null));
export const ALL_MATERIAL_IDS = [...Object.keys(GATHER_BY_ID), ...CROPS.map((c) => c.id), ...TRASH.map((x) => x.id), ...EGGS.map((x) => x.id), ...GARDEN_EXTRAS.map((x) => x.id), ...FISH_FOODS.map((x) => x.id), ...DRIED.map((x) => x.id)];

/** 這些材料只能被「指定」使用，不會被「某一類」拿走（在 crafting.js、cooking.js 裡登記） */
export const RESERVED = new Set();
/** 🦪 12/22 這幾種雖然有配方會指定，「任意牡蠣／任意貝」還是可以用：不然那一類全部被保留，蚵仔煎、蚵仔麵線、月光珍珠燈永遠湊不齊材料 */
const ANY_OK = new Set(['tl_oyster', 'tl_asari', 'tl_razor']);

/** 某一類材料可以用的有哪些（數量多的、常見的排前面） */
function poolOf(basket, type) {
  return Object.entries(basket ?? {})
    .filter(([id, n]) => n > 0 && (!RESERVED.has(id) || ANY_OK.has(id)) && materialOf(id)?.type === type && (materialOf(id).rarity ?? 1) < 3)
    .sort((a, b) => (materialOf(a[0]).rarity ?? 1) - (materialOf(b[0]).rarity ?? 1) || b[1] - a[1]);
}

/** 採集籃裡有幾個可以當這個材料 */
export function haveOf(basket, spec) {
  if (spec.id) return basket?.[spec.id] ?? 0;
  return poolOf(basket, spec.type).reduce((a, [, n]) => a + n, 0);
}

/** 材料夠不夠 */
export const canMake = (basket, need) => need.every((spec) => haveOf(basket, spec) >= spec.n);

/** 把材料從採集籃拿走（會改 basket）；回傳用掉了哪些 { id: 數量 } */
export function takeMaterials(basket, need) {
  if (!canMake(basket, need)) return null;
  const used = {};
  const use = (id, n) => {
    basket[id] -= n;
    if (basket[id] <= 0) delete basket[id];
    used[id] = (used[id] ?? 0) + n;
  };
  // 先拿指定的，再拿某一類的
  for (const spec of need.filter((s) => s.id)) use(spec.id, spec.n);
  for (const spec of need.filter((s) => !s.id)) {
    let left = spec.n;
    for (const [id, n] of poolOf(basket, spec.type)) {
      const k = Math.min(n, left);
      use(id, k);
      left -= k;
      if (!left) break;
    }
  }
  return used;
}

/** 材料的名字（給畫面用；tr 是翻譯函式） */
export function specLabel(spec, tr = (s) => s) {
  if (spec.id) {
    const m = materialOf(spec.id);
    return `${m?.icon ?? ''} ${tr(m?.zh ?? spec.id)}`;
  }
  const ty = MATERIAL_TYPE_BY_ID[spec.type];
  return `${ty?.icon ?? ''} ${tr('任意{name}', { name: tr(ty?.short ?? ty?.zh ?? spec.type) })}`; // 12/18：有短名就用短名（任意蜆仔）
}
