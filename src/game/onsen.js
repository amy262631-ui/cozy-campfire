/**
 * ♨️ 迷霧溫泉谷（作者 12/24 定案；前端、伺服器共用）。設計 docs/設計_溫泉谷.md
 *   1/4 起樹屋旁邊多一個門口，走進去是溫泉谷（先是工地），全營地一起捐：松果 1 顆＝1 格，用不到的東西也能丟進去；集滿 10,000 格開幕，沒集滿就繼續集
 *   🔁 閉環：松果和用不到的東西從玩家身上「收掉」，換來大家一起用的地方（不發松果）
 */
import { isOpen } from './dailySpecial.js';
import { materialOf } from './materials.js';
import { priceCap, isHandmade } from './market.js';
import { CATALOG_BY_ID } from './furnitureCatalog.js';

export const ONSEN_FROM = '2027-01-04';
export const ONSEN_STEPS = [3000, 6500, 10000]; // 清碎石 → 挖池子 → 蓋湯屋（滿了就開幕）
export const ONSEN_TOTAL = ONSEN_STEPS[ONSEN_STEPS.length - 1];
export const ONSEN_CAP = 100; // 每人每天最多幾格
export const onsenOn = (now) => isOpen({ from: ONSEN_FROM }, now);
/** 完成幾段了（0～3；3＝開幕） */
export const onsenStage = (n) => ONSEN_STEPS.filter((x) => n >= x).length;

/**
 * 門口：營火廣場，樹屋和帳篷營地中間（作者 12/24「要注意跟擺攤位衝突」「多一個工地門口，進去另外一區」）
 *   離緣日攤位、熊老闆的推車、小遊戲的東西、樹屋都 3 公尺以上；裡面是獨立的一區（房間 id：onsen）
 */
const polar = (a, r) => ({ x: +(Math.sin(a) * r).toFixed(2), z: +(Math.cos(a) * r).toFixed(2) });
export const ONSEN_GATE = { a: -2.47, ...polar(-2.47, 18.7), trigger: polar(-2.47, 17.2), back: polar(-2.47, 14.5) }; // 12/24 作者：門口退後一點，跑步、找金松果才不會卡到（原本 16.3）
/** 溫泉谷裡面：多大、捐贈箱前面站哪裡 */
export const ONSEN_R = 11.5;
export const ONSEN_BOX = { x: 0.6, z: 4.2 };

/** ♨️ 開幕以後（12/24 第 3 批）：蛋籃、牛奶攤在哪裡；要站在旁邊才能用 */
export const ONSEN_EGG = { x: -0.45, z: -1.75 };
export const ONSEN_MILK = { x: -7, z: 1.6, ry: 0.85 };
export const MILK_PRICE = 3;
export const MILKS = { plain: { icon: '🥛', zh: '牛奶', color: 0xfffdf5 }, coffee: { icon: '🤎', zh: '咖啡牛奶', color: 0xc08a5c }, berry: { icon: '🍓', zh: '草莓牛奶', color: 0xffc3d0 } };
/** 🥚 溫泉蛋：作者「雞蛋，因為身上很多」「金蛋、鴨蛋也設計吧，不然玩家很煩」→ 三種都收、可以混著放，越稀有效果越好 */
export const EGG_TO = { egg: 'onsen_egg', duck_egg: 'onsen_duck', gold_egg: 'onsen_gold' };
/** 可以倒進大池子的入浴劑（2/1 浴室的手作，同一種） */
export const SALTS_OK = new Set(['salt_flower', 'salt_fruit', 'salt_sea']);
/** 入浴劑開賣了沒（2/1 浴室系列一起開）；還沒開就不給倒的按鈕 */
export const saltOn = () => isOpen(CATALOG_BY_ID.salt_flower ?? {});
export const EGG_MAX = 10; // 一次最多放幾顆
export const EGG_MS = 5 * 60e3;
export const BATH_MS = 10 * 60e3; // 🧴 入浴劑變色多久
export const WARM_MS = 5 * 60e3; // 離開池子後身上冒熱氣多久（純好看）

const BY_RARITY = [0, 1, 2, 4, 6, 6];
/**
 * 一個東西算幾格（0＝不收：限定的、釣竿、造型、魚王、月票贊助的）
 *   kind：bk 採集籃、fk 保冷箱的魚（id＝魚的編號，要給 fish 那條魚的資料）、dish 料理、furn 背包裡的家具
 */
export function onsenWorth(kind, id, { c = 0, fish = null, dish = null } = {}) {
  if (kind === 'bk') {
    const m = materialOf(id);
    return m ? BY_RARITY[Math.min(5, m.rarity ?? 1)] || 1 : 0; // 緣日限量材料（祭典紅布、金箔紙）不在材料表裡 → 0
  }
  if (kind === 'fk') return !fish || fish.junk || fish.legend ? 0 : BY_RARITY[Math.min(5, fish.rarity ?? 1)] || 1;
  if (kind === 'dish') return !dish ? 0 : dish.dark ? 1 : 3;
  if (kind === 'furn') {
    const cap = priceCap(id, c);
    if (!cap) return 0;
    return Math.min(ONSEN_CAP, Math.max(1, Math.floor((isHandmade(id) ? cap : CATALOG_BY_ID[id].price) / 2)));
  }
  return 0;
}
/** 比較捨不得的：捐之前再問一次 */
export const onsenRare = (kind, id, o = {}) => {
  if (kind === 'furn') return onsenWorth(kind, id, o) >= 20;
  if (kind === 'bk') return (materialOf(id)?.rarity ?? 1) >= 3;
  return kind === 'fk' && (o.fish?.rarity ?? 1) >= 3;
};
