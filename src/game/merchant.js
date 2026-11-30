/**
 * 🛒 熊老闆（作者 11/30）：推著小攤車到處走的收購商。
 *   - 每 15～20 分鐘換一個地方（營火森林、湖畔碼頭、迷霧森林），大家要去找他
 *   - 每天收 5 樣東西（魚、菜園作物、採集物、料理各 1 樣＋雞蛋；垃圾不收，已經有回收桶），每天換、全伺服器一樣（作者 11/30：「魚、蔬菜、垃圾、雞蛋，各種類都能收」）
 *   - 賣東西換松果，每天最多換 MER_CAP 顆（不會讓松果暴增）
 * 前後端共用（伺服器也會讀，只放純資料和計算）。
 */
import { CROPS } from './garden.js';
import { GATHER_ITEMS, isLimited } from './gathering.js';
import { DISHES } from './cooking.js';
import { taipeiDay } from './dailySpecial.js';
import { MIST_HUNT_SPOTS } from './miniSpots.js';
import { ENTRANCE_POS } from './entrances.js';
import { FISH } from '../fishing/fishData.js';

/** 🔒 作者 11/30：熊老闆要等以物易物＋限定擺飾做好再一起開 → 先關著（改成 true 才會出現） */
export const MER_ON = !!globalThis.process?.env?.MER_ON;
export const MER_CAP = 30; // 每天最多換幾顆松果
export const MER_NEAR = 3.2; // 走到多近可以賣
export const MER_STAY = [15, 20]; // 每個地方待幾分鐘（不含走進來、走出去的時間）
export const MER_NAME = '熊老闆';

const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

const CROP_POOL = CROPS.filter((c) => !c.night && !c.from);
const GATHER_POOL = GATHER_ITEMS.filter((x) => ['mush', 'fruit', 'flower'].includes(x.type) && x.rarity <= 2 && !x.night && !isLimited(x) && !x.from);
const DISH_POOL = DISHES.filter((d) => !d.month && !d.grill && !d.big && !['moon_soup', 'star_pudding', 'gold_tart', 'lions_mane_soup'].includes(d.id)); // 要稀有材料的不收
/** 🐟 一般的魚（哪裡都釣得到、不是垃圾或魚王、★1～★3）；魚簍用魚的編號存 */
const FISH_POOL = FISH.map((f, i) => i).filter((i) => {
  const f = FISH[i];
  return !f.where && !f.when && !f.month && !f.junk && !f.legend && f.keep !== false && f.rarity <= 3;
});


/** 一個多少松果 */
const cropPrice = (c) => c.seed + 1; // 種子 1 → 2 顆、種子 4 → 5 顆
const gatherPrice = (x) => (x.rarity >= 2 ? 4 : 2);
const DISH_PRICE = 6;
const fishPrice = (f) => [0, 2, 3, 5][f.rarity] ?? 2;
const EGG_PRICE = 2;

/**
 * 今天收什麼：[{ id, kind, icon, zh, price }]（台北日期決定，大家一樣）
 *   kind：fish（魚簍 fk，id 是 f＋魚的編號）、crop／gather／egg（採集籃 bk）、dish（料理 dish）
 */
export function merchantWants(day = taipeiDay().key) {
  const h = hash(`mer-${day}`);
  const c = CROP_POOL[h % CROP_POOL.length];
  const g = GATHER_POOL[(h >>> 8) % GATHER_POOL.length];
  const d = DISH_POOL[(h >>> 16) % DISH_POOL.length];
  const fi = FISH_POOL[(h >>> 4) % FISH_POOL.length];
  return [
    { id: `f${fi}`, kind: 'fish', icon: '🐟', zh: FISH[fi].zh ?? FISH[fi].name, price: fishPrice(FISH[fi]) },
    { id: c.id, kind: 'crop', icon: c.icon, zh: c.zh, price: cropPrice(c) },
    { id: g.id, kind: 'gather', icon: g.icon, zh: g.zh, price: gatherPrice(g) },
    { id: d.id, kind: 'dish', icon: d.icon, zh: d.zh, price: DISH_PRICE },
    { id: 'egg', kind: 'egg', icon: '🥚', zh: '雞蛋', price: EGG_PRICE },
  ];
}
/** 這一樣東西放在哪一個袋子、用什麼鍵（伺服器扣東西、算我有幾個用） */
export function merBag(w, wal) {
  if (w.kind === 'fish') return [(wal.fk ??= {}), w.id.slice(1)];
  if (w.kind === 'dish') return [(wal.dish ??= {}), w.id];
  return [(wal.bk ??= {}), w.id];
}

/**
 * 熊老闆會去的地方：房間 → 擺攤的位置（推車在他右手邊）。
 *   gate：他從哪裡推著車走進來、離開時走回哪裡（作者 11/30：走進來再停下）
 *   營火森林的路線都檢查過：直線不會穿過營火圓木、營火河畔
 */
const fg = (id) => ENTRANCE_POS[id](-2.4);
const MIST_GATE = { x: 0, z: 12.6 };
export const MER_ROOMS = {
  forest_main: {
    zh: '營火森林',
    spots: [
      { x: 10.5, z: 0, gate: fg('lake_dock') },
      { x: 7.7, z: 13.4, gate: fg('mist_forest') },
      { x: -12.3, z: 9.4, gate: fg('tent_social') },
      { x: 12, z: -5, gate: fg('tent_focus') },
      { x: -7.7, z: -13.4, gate: fg('campground') },
    ],
  },
  lake_dock: { zh: '湖畔碼頭', spots: [{ x: -4.5, z: 5.6, gate: { x: 0, z: 7.6 } }, { x: 4.5, z: 5.6, gate: { x: 0, z: 7.6 } }] },
  mist_forest: { zh: '迷霧森林', spots: MIST_HUNT_SPOTS.slice(0, 6).map((p) => ({ ...p, gate: MIST_GATE })) },
};
export const MER_SPEED = 0.9; // 推車走路的速度（公尺／秒）
