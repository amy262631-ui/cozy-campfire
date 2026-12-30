/**
 * 🔦 迷霧森林：晚上照蟲（前端、伺服器共用；作者 12/24「可」；2/22 開）
 *   晚上 6 點～早上 6 點在森林按 E 開燈，照樹幹找蟲。沒照到只看得到眼睛一點點反光。
 *   每個人看到的蟲各自分開（跟採集點一樣），不會被別人搶走、嚇跑。
 *   同時最多 LAMP_MAX 隻、一棵樹最多一隻；一個晚上最多抓 LAMP_NIGHT 隻；不送松果（第一次收進圖鑑照舊）
 */
import { GATHER_BY_ID, isNight } from './gathering.js';
import { tzFmt } from './tzFmt.js';

export const LAMP_FROM = '2027-02-22';
const testOn = () => {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('lamp') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  return globalThis.process?.env?.LAMP_TEST === '1';
};
/** 這個玩法開放了嗎（霧也是同一天開始） */
export const lampOpen = (now = new Date()) => testOn() || tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now) >= LAMP_FROM;
/** 現在可以照蟲嗎 */
export const lampOn = (now = new Date()) => lampOpen(now) && isNight(now);

/** 森林裡面的 14 棵大樹 [x, z, 大小]（跟 mistForestRoom.js 用固定亂數種出來的一樣；改了樹的位置這裡也要改，不一樣時主控台會寫 ❌） */
export const LAMP_TREES = [[2.95, 11.87, 0.81], [5.87, -3.5, 0.85], [10.16, -1.81, 0.92], [10.8, -7.46, 1.15], [-13.05, -1.44, 1.03], [-0.56, -7.66, 0.97], [-10.09, 3.05, 0.94], [7.92, -6.32, 1.2], [-3.12, -11.64, 1.03], [-5.91, -11.73, 1.03], [-6.79, 4.1, 0.85], [12.16, 3.95, 1.05], [4.02, 7.07, 0.81], [-7.91, -5.97, 0.98]];
/** 哪些蟲、多常出現、趴多高 */
export const LAMP_BUGS = [
  { id: 'firefly_larva', w: 10, y: [0.3, 0.6] },
  { id: 'baby_stick', w: 7, y: [0.6, 1.15] },
  { id: 'stag', w: 6, y: [0.6, 1.2] },
  { id: 'rhino', w: 3, y: [0.6, 1.2] },
  { id: 'luna_moth', w: 2.5, y: [0.85, 1.3] },
  { id: 'atlas_moth', w: 1.6, y: [0.9, 1.3] },
  { id: 'longarm', w: 1.6, y: [0.6, 1.2] },
  // 🕷️ 蜘蛛（作者 12/30）：坐在樹幹前面的網上（掛高一點，不會被自己的頭擋住）
  { id: 'spi_jump', w: 7, y: [1.05, 1.35] },
  { id: 'spi_dew', w: 4, y: [1.05, 1.35] },
  { id: 'spi_star', w: 1.4, y: [1.1, 1.4] },
];
export const LAMP_MAX = 6;
export const LAMP_NIGHT = 15; // 一個晚上最多抓幾隻
export const LAMP_BACK = [180, 420]; // 抓走以後，幾秒後別棵樹再來一隻
export const LAMP_FLEE = [15, 35]; // 嚇跑的，幾秒後出現在別棵樹
export const LAMP_NEAR = 1.7; // 多近抓得到
export const LAMP_PATIENCE_STRONG = 14; // 🔦 強光手電筒：蟲比較不怕（作者 12/24「3 可以」）
export const LAMP_PATIENCE = 8; // 照著超過幾秒沒抓就飛走
/** 燈照多遠、多寬（cos）：一般的燈／強光手電筒（緣日商店） */
export const LAMP_BEAM = { far: 3.4, cos: 0.68 };
export const LAMP_BEAM_STRONG = { far: 5.4, cos: 0.5 };

/** 選一隻蟲、一棵沒有蟲的樹 */
export function lampPick(used, rand = Math.random, star = null) {
  const free = LAMP_TREES.map((_, i) => i).filter((i) => !used.includes(i));
  const tr = free[Math.floor(rand() * free.length)];
  const pool = LAMP_BUGS.filter((b) => GATHER_BY_ID[b.id]);
  const w = (x) => (x.id === star ? Math.max(x.w * 4, 12) : x.w); // 🌙 今晚的主角特別多
  let r = rand() * pool.reduce((a, b) => a + w(b), 0);
  const b = pool.find((x) => (r -= w(x)) <= 0) ?? pool[0];
  const [x, z] = LAMP_TREES[tr];
  // 趴在朝森林中間的那一面（左右各 70 度內），不會躲在走不到的邊界後面
  const a = Math.atan2(-x, -z) + (rand() - 0.5) * 2.4;
  return { id: b.id, tr, a: Math.round(a * 100) / 100, y: Math.round((b.y[0] + rand() * (b.y[1] - b.y[0])) * 100) / 100 };
}

/** 晚上 6 點～隔天早上 6 點算同一晚（台北日期） */
export const nightKey = (now = Date.now()) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(now - 6 * 3600000));
/** 🌙 今晚的主角：照蟲的 10 種輪流，一輪 10 晚都不重複 */
export function bugStar(now = Date.now()) {
  const day = Math.round(Date.parse(`${nightKey(now)}T00:00:00Z`) / 86400000);
  const order = [0, 4, 8, 2, 5, 7, 6, 1, 9, 3]; // 常見和稀有錯開
  return LAMP_BUGS[order[((day % 10) + 10) % 10]].id;
}
/** 📏 每一種蟲多大（公分）：[最小, 最大]；越接近最大越少見 */
export const BUG_SIZE = {
  firefly: [0.6, 1.8], ladybug: [0.4, 1.2], scarab: [1.4, 3], stag: [3, 8.5], rhino: [4, 9.5], luna_moth: [8, 14], cricket: [1.5, 3.4], snail: [1.5, 5], katydid: [3, 7], mantis: [4, 10.5], stick_insect: [8, 21], jewel_beetle: [2.4, 4.6], reindeer_beetle: [3, 7],
  grasshopper: [2.5, 6], honeybee: [0.9, 1.7], blue_morpho: [9, 16.5], winter_firefly: [0.7, 2], firefly_larva: [0.8, 3], baby_stick: [2, 6.5], longarm: [4.5, 8], atlas_moth: [17, 30],
  spi_jump: [0.5, 1.6], spi_dew: [0.8, 2.4], spi_star: [1.5, 4],
};
/** 量一隻：回傳公分（一位小數） */
export function rollBug(id, rand = Math.random) {
  const [a, b] = BUG_SIZE[id] ?? [1, 3];
  const u = (rand() + rand() + rand()) / 3; // 大部分是中等
  return Math.round((a + (b - a) * Math.min(1, u * (rand() < 0.08 ? 1.25 : 1))) * 10) / 10;
}
/** ✨ 異色蟲：多少機會 */
export const SHINY_BUG = 1 / 50;
/** 🏠 蟲屋：一間放幾隻、最多幾間（超過的擺著好看，不能再放） */
export const HOUSE_SLOTS = 5;
export const HOUSE_MAX = 3;
/** 🦋 停在身上幾分鐘 */
export const BUG_ON_MIN = 10;
