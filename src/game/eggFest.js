/**
 * 🥚 3 月彩蛋節（作者 2027/1/2「要」「可以」；3/26～3/28）。前端、伺服器共用。設計：docs/設計_3月彩蛋節.md
 *   ① 營火旁的小桌子畫蛋：1 顆雞蛋＋1 朵野花，選花紋、底色（沒有雞蛋的人每天送 1 顆白蛋）
 *   ② 走到喜歡的地方藏起來，一天最多 3 顆；下線了蛋還在
 *   ③ 別人走近蛋會晃，撿起來記下花紋，一天最多 10 顆；藏的人信箱收到通知。人少時熊老闆會補藏
 *   ④ 8 種花紋集滿送彩蛋展示架（不賣）；不送松果
 * 存檔：wal.eg = { d 哪一天, p 今天畫幾顆, f 今天找幾顆, free 今天的白蛋用掉了, b 手上還沒藏的 [[花紋, 底色]], g 找過哪幾種（位元）, n 總共找幾顆 }
 *       totals.eg = { y, n 全營地找到幾顆, seq, list: [{ i, r 第幾張地圖, x, z, k 花紋, c 底色, v 誰藏的（空＝熊老闆） }] }
 */
import { tzFmt } from './tzFmt.js';

export const EG_FROM = '2027-03-26';
export const EG_TO = '2027-03-28';
/** 本機先看：網址 ?eg=1（?eg=2 已經孵出來）；伺服器 EG_TEST=同一個數字 */
const T = (() => {
  try {
    if (typeof location !== 'undefined') return Number(new URLSearchParams(location.search).get('eg')) || 0;
  } catch {
    /* 伺服器 */
  }
  return Number(globalThis.process?.env?.EG_TEST) || 0;
})();
export const egOn = (now = new Date()) => {
  if (T) return true;
  const d = tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
  return d >= EG_FROM && d <= EG_TO;
};
export const EG_PAINT = 3; // 一天畫幾顆（藏幾顆）
export const EG_FIND = 10; // 一天找幾顆
export const EG_GOAL = 300; // 全營地一起
export const EG_ROOMS = ['forest_main', 'mist_forest', 'lake_dock'];
export const EG_BEAR = 6; // 每張地圖最少有幾顆（不夠熊老闆補）
export const EG_MAX = 40; // 每張地圖最多幾顆
export const EG_NEAR = 1.5; // 多近撿得到
export const EG_GAP = 1.2; // 兩顆蛋離多遠
/** 畫蛋的小桌子：營火後面，正面朝營火（4/6 起同一個位置住松鼠） */
export const EG_TABLE = { x: 2, z: -6.1, ry: -0.3 };
/** 🪺 大彩蛋：營火後面偏左 */
export const EG_BIG = { x: -2.5, z: -5, ry: 0.42 };
export const EG_HATCH = Date.parse('2027-03-28T20:15:00+08:00'); // 3/28 晚上 8:15 孵出來（作者 1/2 19:04：8 點整跟晚上小活動撞在一起；沒到 300 顆一樣孵）
/** 孵出來幾秒了（負的＝還沒） */
export const egAgo = (now = Date.now()) => (T === 2 ? 600 : (now - EG_HATCH) / 1000);
/** 裂到哪：每 100 顆多裂一點 */
export const egStage = (n = 0) => Math.min(3, Math.floor((n / EG_GOAL) * 3));
/** 不能藏的地方：營火邊、桌子邊、大彩蛋邊 */
export const egBad = (room, x, z) => room === 'forest_main' && (Math.hypot(x, z) < 2.4 || Math.hypot(x - EG_BIG.x, z - EG_BIG.z) < 1.7 || Math.hypot(x - EG_TABLE.x, z - EG_TABLE.z) < 1.9);

/** 花紋、底色：順序不能改（存檔、連線用第幾個） */
export const EG_PATTERNS = [
  { id: 'dot', zh: '點點' },
  { id: 'stripe', zh: '條紋' },
  { id: 'flower', zh: '小花' },
  { id: 'heart', zh: '愛心' },
  { id: 'wave', zh: '波浪' },
  { id: 'star', zh: '星星' },
  { id: 'check', zh: '格子' },
  { id: 'leaf', zh: '小草' },
];
/** c＝[底色, 花紋色, 第二個花紋色] */
export const EG_COLORS = [
  { zh: '奶油黃', c: [0xffdf8a, 0xffffff, 0xff9f6b] },
  { zh: '天空藍', c: [0xa9d3f0, 0xffffff, 0x5f9fd8] },
  { zh: '薄荷綠', c: [0xbfe0b4, 0xffffff, 0xf7a3b4] },
  { zh: '牛奶白', c: [0xfff1dc, 0xe9667f, 0xf7a3b4] },
  { zh: '薰衣草', c: [0xcbb9f0, 0xffffff, 0x8f78d0] },
  { zh: '星空藍', c: [0x5c78b8, 0xffe08a, 0xffffff] },
  { zh: '蜜桃橘', c: [0xffc9a3, 0xf58a5c, 0xffffff] },
  { zh: '草莓粉', c: [0xf9c3cd, 0xffffff, 0xe9788f] },
];
export const egOk = (k, c) => !!EG_PATTERNS[k] && !!EG_COLORS[c];
export const egKinds = (g = 0) => EG_PATTERNS.filter((_, i) => g & (1 << i)).length;
