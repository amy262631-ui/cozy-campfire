/**
 * 🦪 湖畔潮間帶（作者 12/18 設計稿 docs/設計_潮間帶_瓜棚.md；12/25 開、高級工具 1/1）
 *   退水：台北時間每天 06、11、16、19、21 點，每次 40 分鐘；前 5 分鐘先提醒。退水時水邊往外退，露出濕沙：
 *     🪵 撬木樁牡蠣（左邊 8 根木樁，要 🔪 蚵刀）、⛏️ 挖貝（濕沙上冒泡的小洞，每次退水換位置，要耙子）、🪨 翻石頭（右邊 12 顆，不用工具）
 *   每人每次退水：每根木樁、每個洞、每顆石頭各一次；牡蠣最多 6、貝最多 8（防刷）
 *   👥 附近一起挖的人越多，稀有的越容易出現（跟摸蜆仔一樣）
 *   工具會磨損：基本蚵刀 30 松果／20 次、基本耙子 40／25 次；不鏽鋼蚵刀 300／200 次（大顆牡蠣＋5%）、黃金耙 1000 永久（黃金文蛤＋5%）
 *   前後端共用（伺服器也讀這份）：只放資料和計算
 */
import { tzFmt } from './tzFmt.js';

export const TIDE_FROM = '2026-12-25';
export const TOOL2_FROM = '2027-01-01'; // 高級工具（潮間帶開一週後）
export const TIDE_HOURS = [6, 11, 16, 19, 21]; // 12/19 作者：加一場晚上 7 點（下班、放學後）
export const TIDE_MIN = 40;
export const TIDE_WARN_MIN = 5;
export const TIDE_CAP = { oyster: 6, dig: 8 };
export const TIDE_R = 1.4; // 離多近才能撬／挖／翻
export const FLAT_Z = [-1.5, 1.0]; // 退水露出來的濕沙（z 範圍；x 跟岸邊一樣 ±14）
export const TIDE_NEAR_R = 6; // 附近幾公尺內算「一起挖」

/** 🔪⛏️ 工具（wal.tl[id]＝還能用幾次；黃金耙 -1＝永久） */
export const TIDE_TOOLS = [
  { id: 'knife', icon: '🔪', zh: '基本蚵刀', use: 'oyster', price: 30, uses: 20, from: TIDE_FROM },
  { id: 'rake', icon: '⛏️', zh: '基本耙子', use: 'dig', price: 40, uses: 25, from: TIDE_FROM },
  { id: 'knife2', icon: '🔪', zh: '不鏽鋼蚵刀', use: 'oyster', price: 300, uses: 200, from: TOOL2_FROM, luck: 0.05 },
  { id: 'rake2', icon: '⛏️', zh: '黃金耙', use: 'dig', price: 1000, uses: -1, from: TOOL2_FROM, luck: 0.05 },
];
export const TIDE_TOOL_BY_ID = Object.fromEntries(TIDE_TOOLS.map((x) => [x.id, x]));
/** 撬牡蠣／挖貝要用哪一把（好的先用）；沒有就回 null */
export function toolFor(tl, use) {
  for (const id of use === 'oyster' ? ['knife2', 'knife'] : ['rake2', 'rake']) if ((tl?.[id] ?? 0) !== 0) return TIDE_TOOL_BY_ID[id];
  return null;
}

/** 🪵 木樁蚵田（左邊）、🪨 礫石灘（右邊）：固定位置（x, z） */
export const OYSTER_POSTS = [[-13.4, -0.9], [-12.6, -0.2], [-12.2, -1.1], [-11.4, -0.5], [-10.8, -1.2], [-10.2, 0.1], [-9.6, -0.7], [-9.0, -1.3]];
export const TIDE_ROCKS = [[9.4, -0.3], [9.9, -1.1], [10.4, 0.2], [10.8, -0.7], [11.3, -1.3], [11.6, 0.0], [12.1, -0.6], [12.5, -1.2], [12.9, 0.1], [13.3, -0.5], [13.6, -1.1], [10.1, -0.1]];
/** ⛏️ 挖貝的小洞：每次退水換一批（10 個，在中間那一大片濕沙，避開碼頭） */
export function digHoles(tideId) {
  let seed = 0;
  for (const ch of String(tideId)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [];
  while (out.length < 10) {
    const x = (rnd() * 2 - 1) * 8.4;
    const z = FLAT_Z[0] + 0.25 + rnd() * 1.6;
    if (Math.abs(x) < 1.8) continue; // 碼頭
    if (out.some(([a, b]) => Math.hypot(a - x, b - z) < 1.2)) continue;
    out.push([+x.toFixed(2), +z.toFixed(2)]);
  }
  return out;
}

/** 台北時間的日期、小時、分鐘 */
function tp(now) {
  const p = Object.fromEntries(tzFmt('en-GB', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) % 24, m: Number(p.minute) };
}
const testOn = () => {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('tide') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  return globalThis.process?.env?.TIDE_TEST === '1';
};
/** 潮間帶開了沒（12/25；本機測試 ?tide=1、TIDE_TEST=1） */
export const tideOpen = (now = new Date()) => testOn() || tp(now).day >= TIDE_FROM;
/** 高級工具開賣了沒（1/1） */
export const tool2Open = (now = new Date()) => testOn() || tp(now).day >= TOOL2_FROM;

/**
 * 現在潮水：{ low（退水中）, id（這次退水的編號）, leftMs（退水還剩多久）, nextMs（離下次退水多久）, soon（5 分鐘內要退水） }
 *   測試（?tide=1）：一直是退水，每 40 分鐘換一批洞
 */
export function tideNow(now = new Date()) {
  const ms = now.getTime();
  if (!tideOpen(now)) return { low: false, id: null, leftMs: 0, nextMs: Infinity, soon: false };
  if (testOn()) {
    const k = Math.floor(ms / (TIDE_MIN * 60000));
    return { low: true, id: `test-${k}`, leftMs: (k + 1) * TIDE_MIN * 60000 - ms, nextMs: 0, soon: false };
  }
  const { day, h, m } = tp(now);
  const minOfDay = h * 60 + m;
  for (const H of TIDE_HOURS) {
    const st = H * 60;
    if (minOfDay >= st && minOfDay < st + TIDE_MIN) return { low: true, id: `${day}-${H}`, leftMs: (st + TIDE_MIN - minOfDay) * 60000 - (ms % 60000), nextMs: 0, soon: false };
  }
  const next = TIDE_HOURS.map((H) => H * 60).find((st) => st > minOfDay) ?? TIDE_HOURS[0] * 60 + 1440;
  const nextMs = (next - minOfDay) * 60000 - (ms % 60000);
  return { low: false, id: null, leftMs: 0, nextMs, soon: nextMs <= TIDE_WARN_MIN * 60000 };
}

/** 撬到、挖到、翻到什麼（together：附近一起的人數；luck：高級工具加的機率） */
export function tidePick(kind, together = 1, luck = 0, rnd = Math.random) {
  const boost = Math.min(0.08, (together - 1) * 0.02) + luck;
  const r = rnd();
  if (kind === 'oyster') return r < 0.01 + boost * 0.2 ? 'tl_pearl' : r < 0.14 + boost ? 'tl_bigoyster' : 'tl_oyster';
  if (kind === 'dig') return r < 0.04 + boost ? 'tl_goldclam' : r < 0.3 + boost ? 'tl_razor' : 'tl_asari';
  return r < 0.06 + boost ? 'tl_octopus' : r < 0.3 + boost ? 'tl_mudskipper' : r < 0.65 ? 'tl_hermit' : 'tl_snail';
}
/** 一次拿幾個（牡蠣、貝：1～2；翻石頭：1） */
export const tideCount = (kind, rnd = Math.random) => (kind === 'rock' ? 1 : rnd() < 0.35 ? 2 : 1);
