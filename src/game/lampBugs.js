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
];
export const LAMP_MAX = 6;
export const LAMP_NIGHT = 15; // 一個晚上最多抓幾隻
export const LAMP_BACK = [180, 420]; // 抓走以後，幾秒後別棵樹再來一隻
export const LAMP_FLEE = [15, 35]; // 嚇跑的，幾秒後出現在別棵樹
export const LAMP_NEAR = 1.7; // 多近抓得到
export const LAMP_PATIENCE = 8; // 照著超過幾秒沒抓就飛走
/** 燈照多遠、多寬（cos）：一般的燈／強光手電筒（緣日商店） */
export const LAMP_BEAM = { far: 3.4, cos: 0.68 };
export const LAMP_BEAM_STRONG = { far: 5.4, cos: 0.5 };

/** 選一隻蟲、一棵沒有蟲的樹 */
export function lampPick(used, rand = Math.random) {
  const free = LAMP_TREES.map((_, i) => i).filter((i) => !used.includes(i));
  const tr = free[Math.floor(rand() * free.length)];
  const pool = LAMP_BUGS.filter((b) => GATHER_BY_ID[b.id]);
  let r = rand() * pool.reduce((a, b) => a + b.w, 0);
  const b = pool.find((x) => (r -= x.w) <= 0) ?? pool[0];
  const [x, z] = LAMP_TREES[tr];
  // 趴在朝森林中間的那一面（左右各 70 度內），不會躲在走不到的邊界後面
  const a = Math.atan2(-x, -z) + (rand() - 0.5) * 2.4;
  return { id: b.id, tr, a: Math.round(a * 100) / 100, y: Math.round((b.y[0] + rand() * (b.y[1] - b.y[0])) * 100) / 100 };
}
