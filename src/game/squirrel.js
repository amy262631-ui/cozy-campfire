/**
 * 🐿️ 4 月「松鼠搗蛋」（作者 12/26「可」；4/2～4/5）。前端、伺服器共用。
 *   松鼠偷了營地的東西扛著跑，每張地圖同時最多 3 隻，大家看到的是同一隻；靠近就跑走
 *   ① 自己一個人：丟 1 顆堅果（橡實、榛果、栗子都可以），牠停下來吃 → 還 1 樣
 *   ② 兩個人以上：牽著手走過去，牠嚇呆不會跑 → 圍住牠，牽著手的人每人都還 1 樣，不用堅果
 *   每人每天最多拿回 3 樣，8 樣集滿有稱號；不送松果、不做家具
 *   全營地一起找回 SQ_GOAL 樣（沒到也沒關係，最後一天晚上 6 點一樣來）→ 晚上 6 點松鼠一家在迷霧森林大樹樁上道歉
 *   4/6 起一隻留在營火旁邊住，每人每天可以餵 1 顆堅果（不給獎勵）
 * 存檔：wal.sq = { d: 哪一天, n: 今天幾樣, g: 拿過哪幾樣（位元） }、wal.sqf＝哪一天餵過、totals.sq＝{ y, n }
 */
import { tzFmt } from './tzFmt.js';

export const SQ_FROM = '2027-04-02';
export const SQ_TO = '2027-04-05';
/** 本機先看：網址 ?sq=1（活動）、?sq=2（松鼠一家）、?sq=3（留下來的那隻）；伺服器 SQ_TEST=同一個數字 */
const testN = () => {
  try {
    if (typeof location !== 'undefined') return Number(new URLSearchParams(location.search).get('sq')) || 0;
  } catch {
    /* 伺服器 */
  }
  return Number(globalThis.process?.env?.SQ_TEST) || 0;
};
const T = testN();
const day = (now) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
const hour = (now) => new Date(now.getTime() + 8 * 3600e3).getUTCHours();
/** 活動開著嗎 */
export const sqOn = (now = new Date()) => (T ? T < 3 : day(now) >= SQ_FROM && day(now) <= SQ_TO);
/** 留下來的那隻住在營火旁邊了嗎 */
export const sqPetOn = (now = new Date()) => (T ? T === 3 : day(now) > SQ_TO);
export const SQ_GOAL = 300;
/** 松鼠一家在不在大樹樁上（n＝全營地找回幾樣） */
export const sqFamilyOn = (n, now = new Date()) => sqOn(now) && (T === 2 || (hour(now) >= 18 && (n >= SQ_GOAL || day(now) === SQ_TO)));

export const SQ_DAY = 3; // 一個人一天最多拿回幾樣
export const SQ_MAX = 3; // 一張地圖幾隻
export const SQ_FLEE = 3; // 多近牠會跑
export const SQ_THROW = 5.5; // 多遠丟得到堅果
export const SQ_RING = 2.4; // 牽著手走到多近可以圍住
export const SQ_SPEED = 4.6; // 跑多快（公尺／秒）
export const SQ_EAT_MS = 5200; // 吃堅果、還東西多久
export const SQ_BACK = [9, 16]; // 還完東西，幾秒後從別的地方再出來
/** 堅果：先用最常見的 */
export const SQ_NUTS = ['acorn', 'hazelnut', 'chestnut'];
export const sqNut = (bk) => SQ_NUTS.find((k) => (bk?.[k] ?? 0) > 0) ?? null;

/** 偷走的 8 樣（圖 public/pics/sq/<id>.webp；順序不能改，存檔用第幾個） */
export const SQ_THINGS = [
  { id: 'lantern', zh: '營燈' },
  { id: 'kettle', zh: '水壺' },
  { id: 'boot', zh: '雨鞋' },
  { id: 'pan', zh: '平底鍋' },
  { id: 'cup', zh: '馬克杯' },
  { id: 'hat', zh: '草帽' },
  { id: 'sign', zh: '小木牌' },
  { id: 'teddy', zh: '小熊布偶' },
];
export const sqCount = (g = 0) => SQ_THINGS.filter((_, i) => g & (1 << i)).length;

/** 每張地圖松鼠站的點 S、可以直直跑過去的路 E（12/26 在遊戲裡量過：不會穿過樹、帳篷；改佈景要重量，見 docs/交接說明.md） */
const map = (S, E) => {
  const to = S.map(() => []);
  for (const [a, b] of E) to[a].push(b), to[b].push(a);
  return { S, to };
};
export const SQ_ROOMS = {
  forest_main: map(
    [[-0.4, 6.8], [-4.4, 6], [6, 8.4], [8.4, 3.6], [5.2, 1.2], [1.2, -5.2], [-2.8, -4.4], [-5.2, 1.6], [-0.4, 10.8], [5.2, 13.2], [-5.2, 15.6], [-8.4, 10.8], [8, -3]],
    [[0, 1], [0, 3], [0, 4], [0, 7], [0, 8], [0, 9], [1, 3], [1, 6], [1, 7], [1, 8], [1, 9], [1, 11], [2, 3], [2, 4], [2, 8], [2, 9], [3, 9], [3, 12], [4, 8], [4, 9], [5, 6], [5, 12], [6, 7], [6, 12], [7, 8], [7, 10], [8, 9], [8, 11], [10, 11]],
  ),
  mist_forest: map(
    [[2, 6], [3.6, -2.8], [12.4, 1.2], [10, 4.4], [2, 10.8], [5.2, 8.4], [13.2, -5.2], [-5.2, 2.8], [-6, 12.4], [-8.4, 8.4], [-4, -5]],
    [[0, 1], [0, 2], [0, 3], [0, 4], [0, 7], [0, 8], [0, 9], [1, 2], [1, 3], [1, 4], [1, 5], [1, 10], [2, 3], [2, 5], [2, 6], [3, 4], [3, 5], [3, 6], [4, 5], [4, 7], [4, 8], [4, 9], [5, 8], [5, 9], [7, 8], [7, 9], [7, 10], [8, 9]],
  ),
  campground: map(
    [[0, 18], [8.9, 15.5], [13.8, 8], [17.1, 0.9], [16.5, -6.8], [12.4, -12.9], [7.4, -18.5], [0, -21.4], [-9, -21.6], [-16.8, -16.4], [-16.7, -6.8], [-14, 0.2], [-12.1, 6.7], [-7.7, 13.1]],
    [[0, 1], [0, 13], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]],
  ),
  lake_dock: map(
    [[-4.4, 4.4], [1.2, 3.6], [-8.4, 6.8], [-13.2, 7.6], [5.2, 2.8], [-9.2, 2.8], [9.2, 3.6], [-13.2, 2.8]],
    [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [1, 2], [1, 4], [1, 6], [2, 3], [2, 5], [2, 7], [3, 5], [3, 7], [4, 6], [5, 7]],
  ),
};
/** 松鼠現在在哪：a 從哪個點、b 到哪個點、el 跑了幾毫秒 */
export function sqAt(room, a, b, el, out = {}) {
  const S = SQ_ROOMS[room].S;
  const [x0, z0] = S[a];
  const [x1, z1] = S[b];
  const L = Math.hypot(x1 - x0, z1 - z0);
  const u = L ? Math.min(1, ((el / 1000) * SQ_SPEED) / L) : 1;
  out.x = x0 + (x1 - x0) * u;
  out.z = z0 + (z1 - z0) * u;
  out.run = u < 1;
  return out;
}
/** 從 a 跑去哪個點：別的松鼠不在的、離人最遠的（沒有人就隨便挑） */
export function sqNext(room, a, used, p, rand = Math.random) {
  const { S, to } = SQ_ROOMS[room];
  let L = to[a].filter((i) => !used.includes(i));
  if (!L.length) L = to[a];
  if (!p) return L[Math.floor(rand() * L.length)];
  const [x, z] = S[a];
  const score = (i) => {
    const dx = S[i][0] - x;
    const dz = S[i][1] - z;
    const d = Math.hypot(dx, dz) || 1;
    // 不要從人身上衝過去：跑的方向跟「離開人」的方向越像越好
    const px = x - p.x;
    const pz = z - p.z;
    return (dx * px + dz * pz) / (d * (Math.hypot(px, pz) || 1)) + Math.hypot(S[i][0] - p.x, S[i][1] - p.z) * 0.06 + rand() * 0.3;
  };
  return L.reduce((m, i) => (m == null || score(i) > score(m) ? i : m), null);
}
/** 🐿️ 留下來的那隻：小樹樁屋在營火後面，每 14 秒換一個地方站（大家照時間算，一樣） */
export const SQ_HOME = { x: 2, z: -6.1, ry: -0.3 };
export const SQ_PET_SPOTS = [[1.4, -5.1], [-0.5, -5.3], [2.9, -5], [0.4, -4.5]];
