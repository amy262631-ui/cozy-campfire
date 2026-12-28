// 檢查：家具、門口擺設、帳篷造型的 id 不能重複；畫 3D 模型的 switch 裡同一個 case 不能出現兩次
// 用法：npm run check
// 為什麼：12/6「聖誕老人雪橇擺飾」和「聖誕雪橇椅」都叫 xm_sleigh → 目錄拿到椅子、模型畫成擺飾，玩家坐在半空中
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const lists = [
  ['src/game/furnitureCatalog.js', 'FURNITURE_CATALOG', '家具'],
  ['src/game/yardCatalog.js', 'YARD_ITEMS', '門口擺設'],
  ['src/game/tentShapes.js', 'TENT_SHAPES', '帳篷造型'],
  ['src/game/cooking.js', 'DISHES', '料理'], // 12/22 蜆仔湯、文蛤湯都叫 clam_soup → 蜆仔湯煮不出來
  ['src/game/potCooking.js', 'POT_RECIPES', '自由料理'],
];
const bad = [];
for (const [file, name, label] of lists) {
  const m = await import(new URL(file, root));
  const seen = new Map();
  for (const x of m[name] ?? []) {
    if (seen.has(x.id)) bad.push(`${label} id「${x.id}」重複：${seen.get(x.id)}／${x.zh ?? x.name}（${file}）`);
    else seen.set(x.id, x.zh ?? x.name);
  }
}
// 畫模型的 switch：同一個檔案裡 case 'id': 出現兩次，只有第一個會用到
for (const file of ['src/game/furniture.js', 'src/rooms/yardModels.js']) {
  const src = fs.readFileSync(new URL(file, root), 'utf8');
  const seen = new Map();
  for (const m of src.matchAll(/^\s*case '([^']+)':/gm)) {
    const line = src.slice(0, m.index).split('\n').length;
    if (seen.has(m[1])) bad.push(`${file}：case '${m[1]}' 出現兩次（第 ${seen.get(m[1])} 行、第 ${line} 行），後面那個永遠用不到`);
    else seen.set(m[1], line);
  }
}
// 🎁 12/20 採集籃裡每一樣東西都要能送禮（作者：「不能漏」）→ 新東西要分到 gifts.js 的一類
{
  const { ALL_MATERIAL_IDS } = await import(new URL('src/game/materials.js', root));
  const { basketCat, giftInfo } = await import(new URL('src/game/gifts.js', root));
  for (const id of ALL_MATERIAL_IDS) if (!basketCat(id) || !giftInfo(basketCat(id), id)) bad.push(`採集籃的「${id}」不能送禮：請在 src/game/gifts.js 的 GIFT_EXTRA 登記分類和價值`);
}
// 🍳 12/22 每一道食譜、手作都要湊得齊材料（「任意牡蠣」整類被保留 → 蚵仔煎永遠煮不出來）
{
  const { ALL_MATERIAL_IDS, haveOf } = await import(new URL('src/game/materials.js', root));
  const { DISHES } = await import(new URL('src/game/cooking.js', root));
  const { RECIPES } = await import(new URL('src/game/crafting.js', root));
  const all = Object.fromEntries(ALL_MATERIAL_IDS.map((id) => [id, 99]));
  for (const x of [...DISHES, ...RECIPES]) for (const s of x.need ?? []) if (haveOf(all, s) < s.n) bad.push(`「${x.zh ?? x.id}」永遠湊不齊材料：${JSON.stringify(s)}`);
}
// 🥚 12/23 玩家回報「金蛋＋鹹鴨蛋變成家常炒時蔬」：鍋子裡只有蛋，就不能煮出炒時蔬；以後加新的蛋也會檢查到
{
  const { potResult } = await import(new URL('src/game/potCooking.js', root));
  const { ALL_MATERIAL_IDS, materialOf } = await import(new URL('src/game/materials.js', root));
  // 作者 12/23「很多料理很容易變成家常時蔬」：有米、有菇、有蛋的，名字不能是炒時蔬
  const base = ALL_MATERIAL_IDS.filter((id) => ['egg', 'mush', 'veg'].includes(materialOf(id)?.type));
  for (const a of base) for (const b of ['rice', 'brown_mush', 'egg', 'gold_egg', 'duck_egg', 'salt_egg']) if (materialOf(b) && potResult([`m:${a}`, `m:${b}`], {}, {})?.recipe?.id === 'stirfry') bad.push(`${a}＋${b} 會變成家常炒時蔬`);
  const eggs = ALL_MATERIAL_IDS.filter((id) => materialOf(id)?.type === 'egg');
  const go = (pot) => {
    if (pot.length && potResult(pot.map((id) => `m:${id}`), {}, {})?.recipe?.id === 'stirfry') bad.push(`只放蛋（${pot.join('＋')}）會變成家常炒時蔬`);
    if (pot.length < 4) for (const id of eggs) if (!pot.length || id >= pot.at(-1)) go([...pot, id]);
  };
  go([]);
}
{
  // 自由料理和食譜的菜名不能一樣（圖鑑會看起來像重複）
  const { POT_RECIPES, POT_GROUPS } = await import(new URL('src/game/potCooking.js', root));
  const { materialOf } = await import(new URL('src/game/materials.js', root));
  for (const g of Object.values(POT_GROUPS)) for (const id of g.ids) if (!materialOf(id)) bad.push(`料理「${g.zh}」裡沒有這樣材料：${id}`);
  const { DISHES } = await import(new URL('src/game/cooking.js', root));
  const names = new Set(DISHES.map((d) => d.zh));
  for (const r of POT_RECIPES) if (r.basic && names.has(r.zh)) bad.push(`家常菜「${r.zh}」跟食譜重名`);
}
if (bad.length) {
  console.log('❌ 有重複的 id：');
  for (const b of bad) console.log(`   ${b}`);
  process.exit(1);
}
console.log('✅ 家具、門口擺設、帳篷造型、料理的 id 和模型都沒有重複');
