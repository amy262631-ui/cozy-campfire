/**
 * 🎁 送禮給好友（11/07 作者確認，前端、伺服器共用）
 *
 * - 互為好友才能送；送的人要有帳號、玩滿 7 天（防止開小帳洗東西）；同一個網路也可以送
 * - 每個人每天「收到」的禮物，總價值最多 50 松果（價值照下面的 value 算；🍲 料理不算，作者 11/28）
 * - 依「分類」設計：採集、蔬菜、回收材料、料理、家具。圖鑑之後新加的東西自動可以送，不用另外登記
 * - 送出的東西會從自己身上拿走，直接放進對方的採集籃／料理／帳篷背包，並在密頻留一句「🎁 送你⋯」
 */
import { GATHER_BY_ID } from './gathering.js';
import { CROP_BY_ID } from './garden.js';
import { TRASH_BY_ID } from './trash.js';
import { DISH_BY_ID, dishName } from './cooking.js';
import { CATALOG_BY_ID } from './furnitureCatalog.js';
import { materialOf } from './materials.js';
import { FISH } from '../fishing/fishData.js';
import { LURES, LURE_BAG_MAX } from './lures.js';
import { SEASONINGS, SEASON_USES, SEASON_CAP, FISH_KEEP_CAP } from './potCooking.js';
import { FERT_MAX, DOUGH_MAX } from './fishCraft.js';

/** 🐟 12/20 作者：保冷箱的魚也能送（價值照星等）；鯊魚、海豹這種放回湖裡的不能送 */
const FISH_VALUE = [0, 1, 2, 4, 8, 15];
const fishOk = (i) => Number.isInteger(i) && FISH[i] && !FISH[i].junk && FISH[i].keep !== false;
/**
 * 🎣 12/20 作者：魚餌、調味料也能送（「釣具和調味料」一類）。unit＝送一份是身上的幾次（調味料、蝦粉團一包＝5 次）
 * get／set 讀寫玩家身上的數量（前端、伺服器共用同一份規則）
 */
const GIFT_TOOLS = {
  feed: { icon: '🪱', zh: '魚飼料', value: 7, cap: 20, get: (w) => w.bait ?? 0, set: (w, v) => (w.bait = v) },
  ...Object.fromEntries(Object.values(LURES).map((l) => [l.id, { icon: l.icon, zh: l.zh, value: Math.round(l.price / 2), cap: LURE_BAG_MAX, get: (w) => w.lures?.[l.id] ?? 0, set: (w, v) => (w.lures = { ...(w.lures ?? {}), [l.id]: v }) }])),
  fert: { icon: '🌱', zh: '魚肥', value: 3, cap: FERT_MAX, get: (w) => w.fert ?? 0, set: (w, v) => (w.fert = v) },
  dough: { icon: '🦐', zh: '蝦粉團（5 次）', value: 3, unit: 5, cap: DOUGH_MAX, get: (w) => w.sbait?.dough ?? 0, set: (w, v) => ((w.sbait ??= {}).dough = v) },
  ...Object.fromEntries(SEASONINGS.map((s) => [`sea_${s.id}`, { icon: s.icon, zh: `${s.zh}（一包 ${SEASON_USES} 次）`, value: 5, unit: SEASON_USES, cap: SEASON_CAP, get: (w) => w.sea?.[s.id] ?? 0, set: (w, v) => ((w.sea ??= {})[s.id] = v) }])),
};
export const GIFT_TOOL_IDS = Object.keys(GIFT_TOOLS);
/**
 * 魚、釣具調味料：身上有幾份、對方還放得下幾份、拿走／放進 n 份（其他分類回傳 null，照原本的方法）
 */
export function giftBag(w, cat, id) {
  if (cat === 'fish') {
    const i = Number(id);
    if (!fishOk(i)) return null;
    return { have: w?.fk?.[i] ?? 0, room: FISH_KEEP_CAP - (w?.fk?.[i] ?? 0), add: (n) => { w.fk ??= {}; w.fk[i] = (w.fk[i] ?? 0) + n; if (w.fk[i] <= 0) delete w.fk[i]; } };
  }
  const T = cat === 'tool' && GIFT_TOOLS[id];
  if (!T) return null;
  const u = T.unit ?? 1;
  const raw = T.get(w ?? {});
  return { have: Math.floor(raw / u), room: Math.floor((T.cap - raw) / u), add: (n) => T.set(w, Math.max(0, T.get(w) + n * u)) };
}
/** 自己身上這一類能送的（魚、釣具調味料）：[{ id, n }] */
export function giftOwn(w, cat) {
  if (cat === 'fish') return Object.entries(w?.fk ?? {}).filter(([i, n]) => n > 0 && fishOk(Number(i))).map(([id, n]) => ({ id, n }));
  if (cat === 'tool') return GIFT_TOOL_IDS.map((id) => ({ id, n: giftBag(w, 'tool', id).have })).filter((o) => o.n > 0);
  return [];
}

/**
 * 🥚 12/20 作者：「雞蛋、鹹蛋不能送禮嗎」「檢查一下不能漏」→ 採集籃裡不是採集／蔬菜／垃圾的東西也能送
 * id → [分類, 價值]；之後採集籃加新東西（materials.js）要記得登記這裡（npm run check 會檢查有沒有漏）
 */
export const GIFT_EXTRA = {
  egg: ['food', 2], gold_egg: ['food', 8], duck_egg: ['food', 3], salt_egg: ['food', 5],
  fishball: ['food', 3], fishball_q: ['food', 6], dried_shrimp: ['food', 3], dried_scallop: ['food', 5],
  bitter_seed: ['veg', 3], loofah_sponge: ['trash', 3], bamboo: ['trash', 2],
};

export const GIFT_DAILY_CAP = 50; // 每人每天收禮總價值上限（松果）
export const GIFT_MIN_DAYS = 0; // 送禮的人要玩滿幾天（作者 11/12：加好友就能送，不用等 7 天）
export const GIFT_SEND_MAX = 20; // 每人每天最多送幾次（防洗版）
export const GIFT_MAX_N = 99; // 一次最多送幾個（12/22 作者：不另外限 10 個，照每天收禮的松果價值算；99 只是背包本來的上限）
/** 這次最多能送幾個：自己有幾個、對方今天還能收多少價值（料理不算價值） */
export const giftMaxN = (cat, value, have, left) => Math.max(1, Math.min(GIFT_MAX_N, have || 1, cat === 'dish' || !(value > 0) ? GIFT_MAX_N : Math.floor((left ?? 0) / value)));

export const GIFT_CATS = [
  { id: 'gather', icon: '🍄', zh: '採集' },
  { id: 'veg', icon: '🥕', zh: '蔬菜' },
  { id: 'trash', icon: '♻️', zh: '回收材料' },
  { id: 'food', icon: '🥚', zh: '蛋和食材' },
  { id: 'fish', icon: '🐟', zh: '魚' },
  { id: 'tool', icon: '🎣', zh: '釣具和調味料' },
  { id: 'dish', icon: '🍲', zh: '料理' },
  { id: 'furn', icon: '🪑', zh: '家具' },
];

/** 這個東西能不能送、值多少松果：{ icon, zh, value } 或 null */
export function giftInfo(cat, id) {
  if (cat === 'fish') {
    const i = Number(id);
    return fishOk(i) ? { icon: '🐟', zh: FISH[i].zh ?? FISH[i].name, value: FISH_VALUE[FISH[i].rarity] ?? 1 } : null;
  }
  if (cat === 'tool') {
    const T = GIFT_TOOLS[id];
    return T ? { icon: T.icon, zh: T.zh, value: T.value } : null;
  }
  const ex = GIFT_EXTRA[id];
  if (ex) {
    const m = materialOf(id);
    return ex[0] === cat && m ? { icon: m.icon, zh: m.zh, value: ex[1] } : null;
  }
  if (cat === 'gather') {
    const x = GATHER_BY_ID[id];
    return x ? { icon: x.icon, zh: x.zh, value: [0, 1, 3, 8][x.rarity] ?? 1 } : null;
  }
  if (cat === 'veg') {
    const x = CROP_BY_ID[id];
    return x ? { icon: x.icon, zh: x.zh, value: (x.seed ?? 1) + 1 } : null;
  }
  if (cat === 'trash') {
    const x = TRASH_BY_ID[id];
    return x ? { icon: x.icon, zh: x.zh, value: [0, 1, 2, 5][x.rarity] ?? 1 } : null;
  }
  if (cat === 'dish') {
    const x = DISH_BY_ID[id];
    return x ? { icon: x.icon, zh: x.pot ? dishName(x) : x.zh, value: x.big ? 10 : 5 } : null;
  }
  if (cat === 'furn') {
    const x = CATALOG_BY_ID[id];
    if (!x || x.gift || x.pass || x.box) return null; // 分享禮物家具不能轉送；🎫 月票家具、🎁 限定禮盒家具也不能送（作者 11/09：保持專屬）
    return { icon: x.icon, zh: x.zh, value: x.price ?? 10 }; // 手作家具算 10
  }
  return null;
}

/** 採集籃裡的東西是哪一類（gather／veg／trash） */
export const basketCat = (id) => (GATHER_BY_ID[id] ? 'gather' : CROP_BY_ID[id] ? 'veg' : TRASH_BY_ID[id] ? 'trash' : GIFT_EXTRA[id]?.[0] ?? null);
