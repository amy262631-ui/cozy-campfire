/**
 * 帳篷前的小菜園（前端、伺服器共用的資料）。
 *
 * - 每頂帳篷前一塊菜園，一開始 3 格，可以用松果開墾到 6 格；種子用松果買（seed：一包幾顆松果，越慢長的越貴，收成一定比種子划算）
 * - 種下去幾小時後可以收成，不會枯死（放著不收也沒關係）
 * - 朋友路過可以幫忙澆水：每次澆水少等 30 分鐘（每格最多 3 位朋友）
 * - 收成的蔬菜放進採集籃，拿到營火旁煮料理、或當手作家具的材料
 *
 * - night：只能晚上收成（晚上的定義跟採集一樣，gathering.js 的 isNight）
 *
 * ⚠️ id 存檔用，不能改。
 */
import { isOpen } from './dailySpecial.js';
import { FERT_MS } from './fishCraft.js';

export const CROPS = [
  { id: 'carrot', icon: '🥕', zh: '紅蘿蔔', hours: 2, seed: 1, yield: [2, 3], color: 0xf08a3c },
  { id: 'tomato', icon: '🍅', zh: '番茄', hours: 3, seed: 2, yield: [2, 4], color: 0xe0443c },
  { id: 'potato', icon: '🥔', zh: '馬鈴薯', hours: 3, seed: 2, yield: [2, 4], color: 0xc8a06a },
  { id: 'pepper', icon: '🫑', zh: '甜椒', hours: 3, seed: 2, yield: [2, 3], color: 0x5fae4a },
  { id: 'corn', icon: '🌽', zh: '玉米', hours: 4, seed: 2, yield: [2, 3], color: 0xf2c94e },
  { id: 'cabbage', icon: '🥬', zh: '高麗菜', hours: 4, seed: 2, yield: [1, 2], color: 0x8ac96a },
  { id: 'sweetpotato', icon: '🍠', zh: '地瓜', hours: 5, seed: 3, yield: [2, 3], color: 0xa8506a },
  { id: 'pumpkin', icon: '🎃', zh: '南瓜', hours: 6, seed: 3, yield: [1, 2], color: 0xe0782a },
  // ---- 11/06 擴充（加在最後面）----
  { id: 'garden_strawberry', icon: '🍓', zh: '草莓', hours: 3, seed: 2, yield: [3, 5], color: 0xe0443c }, // 不能和採集的「野草莓 strawberry」撞名
  { id: 'watermelon', icon: '🍉', zh: '西瓜', hours: 8, seed: 4, yield: [1, 2], color: 0x3f8f3a }, // 種最久的
  { id: 'onion', icon: '🧅', zh: '洋蔥', hours: 3, seed: 2, yield: [2, 3], color: 0xd8a868 },
  { id: 'edamame', icon: '🫛', zh: '毛豆', hours: 2, seed: 1, yield: [2, 4], color: 0x7ac95a },
  { id: 'cucumber', icon: '🥒', zh: '小黃瓜', hours: 2, seed: 1, yield: [2, 3], color: 0x4a8a3a },
  { id: 'eggplant', icon: '🍆', zh: '茄子', hours: 4, seed: 2, yield: [2, 3], color: 0x5a2a6a },
  { id: 'chili', icon: '🌶️', zh: '辣椒', hours: 4, seed: 2, yield: [3, 5], color: 0xd2282a },
  { id: 'moon_radish', icon: '🌙', zh: '月光白蘿蔔', hours: 6, seed: 3, yield: [1, 2], color: 0xeef6ff, night: true }, // 只能晚上收成
  // 🌾 11/19 作者：煮菜用的新蔬菜（11/27 開）
  { id: 'rice', icon: '🌾', zh: '稻米', hours: 4, seed: 2, yield: [3, 5], color: 0xe8d27a, from: '2026-11-22' },
  { id: 'garlic', icon: '🧄', zh: '大蒜', hours: 3, seed: 2, yield: [2, 4], color: 0xf4efe6, from: '2026-11-22' },
  { id: 'scallion', icon: '🌿', zh: '青蔥', hours: 2, seed: 1, yield: [2, 4], color: 0x5fae4a, from: '2026-11-22' },
  // 🥒 12/18 作者：苦瓜三種＋絲瓜（12/19 開）。vine＝爬藤：那一格要先蓋 🎋 竹瓜棚才能種；放太久會熟透（見 OVERRIPE_MS）
  { id: 'bitter_green', icon: '🍈', zh: '綠苦瓜', hours: 5, seed: 3, yield: [2, 3], color: 0x5c9a3a, vine: 'bitter', from: '2026-12-19' },
  { id: 'bitter_white', icon: '🤍', zh: '白玉苦瓜', hours: 5, seed: 3, yield: [2, 3], color: 0xeef2dc, vine: 'bitter', from: '2026-12-19' },
  { id: 'bitter_wild', icon: '☘️', zh: '山苦瓜', hours: 4, seed: 3, yield: [3, 4], color: 0x3e7a2a, vine: 'bitter', from: '2026-12-19' },
  { id: 'loofah', icon: '🟢', zh: '絲瓜', hours: 5, seed: 3, yield: [2, 3], color: 0x6aa84a, vine: 'loofah', from: '2026-12-19' },
];
/**
 * 🎋 竹瓜棚（作者 12/18：要先買瓜棚才能種苦瓜、絲瓜；瓜棚會壞，拆掉換新的）
 *   蓋在一格菜園上（那格也能種一般蔬菜）；每收成一次爬藤的瓜少 1 次，用完就壞了 → 拆除（拿回 1 根竹子）→ 再蓋新的
 */
export const TRELLIS = { price: 30, uses: 5 };
/** 🟠 爬藤的瓜長好後放超過 12 小時沒收 → 熟透：苦瓜變紅色苦瓜籽、絲瓜變菜瓜布（不會壞掉，只是變成別的東西） */
export const OVERRIPE_MS = 12 * 3600 * 1000;
export const OVERRIPE_GET = { bitter: { id: 'bitter_seed', n: [2, 3] }, loofah: { id: 'loofah_sponge', n: [1, 2] } };
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));
/** 菜園的格數：一開始 3 格，可以用松果開墾到 6 格 */
export const GARDEN_BASE = 3;
export const GARDEN_MAX = 9; // 作者 11/19：11/27 起 6 → 9 格（之前還是 6）
/** 現在最多幾格（11/27 前 6 格） */
export const gardenMax = () => (isOpen({ from: '2026-11-22' }) ? 9 : 6);
/** 開墾第 n 格要幾顆松果 */
export const GARDEN_EXPAND = { 4: 10, 5: 15, 6: 20, 7: 30, 8: 40, 9: 50 };
export const gardenSlotsOf = (h) => Math.min(gardenMax(), Math.max(GARDEN_BASE, h?.gslots ?? GARDEN_BASE));
/** 菜園第 i 格在菜園裡的位置（每排 3 格；超過 6 格變三排，排得密一點） */
export const slotLocal = (i, n = 6) => (n > 6 ? { x: ((i % 3) - 1) * 0.5, z: [-0.42, 0, 0.42][Math.floor(i / 3)] } : { x: ((i % 3) - 1) * 0.5, z: i < 3 ? -0.24 : 0.24 });
/** 朋友澆一次水少等多久、每格最多幾位朋友澆 */
export const WATER_MS = 30 * 60 * 1000;
export const WATER_MAX = 3;
/** 第一次收成某種蔬菜送的松果 */
export const CROP_FIRST_GAIN = 3;

/** 這一格什麼時候可以收成（slot：{ c, at, w: [澆過水的人], fz: 施過魚肥 }） */
export const readyAtOf = (slot) => {
  const c = CROP_BY_ID[slot?.c];
  if (!c) return 0;
  const t = slot.at + c.hours * 3600 * 1000 - Math.min(WATER_MAX, slot.w?.length ?? 0) * WATER_MS - (slot.fz ? FERT_MS : 0); // 🌱 12/19 施魚肥少等 1 小時
  return slot.fz ? Math.max(slot.at + 10 * 60 * 1000, t) : t; // 施了肥最快也要 10 分鐘
};
/** 長到哪個階段：0 空、1 剛發芽、2 長大中、3 可以收成、4 熟透（只有爬藤的瓜） */
export function stageOf(slot, now = Date.now()) {
  const c = CROP_BY_ID[slot?.c];
  if (!c) return 0;
  const ready = readyAtOf(slot);
  if (c.vine && now >= ready + OVERRIPE_MS) return 4; // 🟠 熟透
  if (now >= ready) return 3;
  return (now - slot.at) / (ready - slot.at) < 0.4 ? 1 : 2;
}
