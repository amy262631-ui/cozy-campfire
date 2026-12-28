/** 📸 要拍哪些實物圖（資料夾/檔名）：page.js 拍、check-pics.mjs 檢查，共用這份 */
import { OUTFITS } from '../../src/game/outfits.js';
import { FURNITURE_CATALOG } from '../../src/game/furnitureCatalog.js';
import { PASS_MONTH_FURN } from '../../src/game/pass.js';
import { YARD_ITEMS } from '../../src/game/yardCatalog.js';
import { TENT_SHAPES, PASS_SHAPES } from '../../src/game/tentShapes.js';
import { GATHER_ITEMS } from '../../src/game/gathering.js';
import { BUG_SIZE } from '../../src/game/lampBugs.js';
import { FISH } from '../../src/fishing/fishData.js';
import { TRASH } from '../../src/game/trash.js';
import { ROD_SHOP } from '../../src/game/rods.js';
import { CROPS } from '../../src/game/garden.js';
import { EGGS, GARDEN_EXTRAS, FISH_FOODS, DRIED } from '../../src/game/materials.js';
import { GIFT_TOOL_IDS } from '../../src/game/gifts.js';
import { DISHES } from '../../src/game/cooking.js';
import { DISH_PIC } from '../../src/ui/itemPic.js';
import { PARROTS } from '../../src/game/parrots.js';

const month = new Set(Object.values(PASS_MONTH_FURN).flatMap((o) => Object.keys(o)));
export const picKeys = () => [
  ...OUTFITS.filter((o) => !o.hold).flatMap((o) => [`o/${o.id}`, ...(o.colors ?? []).slice(1).map((_, i) => `o/${o.id}~${i + 1}`)]),
  ...FURNITURE_CATALOG.filter((f) => f.id !== 'tent' && (f.price > 0 || f.id.startsWith('mer_') || f.craft || f.quest || month.has(f.id))).map((f) => `f/${f.id}`),
  ...YARD_ITEMS.map((y) => `y/${y.id}`),
  ...[...TENT_SHAPES, ...PASS_SHAPES].map((x) => `t/${x.id}`),
  ...Object.keys(BUG_SIZE).flatMap((id) => [`b/${id}`, `b/${id}~s`]), // 🦋 21 種蟲：圖鑑、標本櫃用
  ...GATHER_ITEMS.filter((x) => ['mush', 'flower', 'fruit', 'stone', 'shell', 'treasure'].includes(x.type) || x.aq).map((x) => `b/${x.id}`), // 🍄🌼🍓 蘑菇、野花、果實
  ...FISH.flatMap((f, i) => [`b/fish${i}`, ...(f.junk ? [] : [`b/fish${i}~s`])]), // 🐟 魚圖鑑（第幾種＝fishData.js 的順序）
  ...[...CROPS, ...EGGS, ...GARDEN_EXTRAS, ...FISH_FOODS, ...DRIED].map((x) => `b/${x.id}`), // 🥕🥚🎋🍢 蔬菜、蛋、瓜棚、加工食材
  ...TRASH.map((x) => `b/tr_${x.id}`), // ♻️ 垃圾
  ...PARROTS.map((x) => `b/prt_${x.id}`), // 🦜 鸚鵡
  ...new Set([...DISHES.map((d) => `d/${d.id}`), ...[...DISH_PIC].map((id) => `d/${id}`)]), // 🍲 料理
  ...GIFT_TOOL_IDS.map((id) => `d/gt_${id}`), // 🎁 送禮清單的釣具、調味料
  'r/wood', ...ROD_SHOP.map((r) => `r/${r.id}`),
];
picKeys.shape = (id) => [...TENT_SHAPES, ...PASS_SHAPES].find((x) => x.id === id);
