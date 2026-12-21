import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）
/**
 * 🐙🦑 湖中間的章魚壺＋夜釣小管（作者 12/12 定：划船到湖中間抓、拔河節奏、2027/1/8（五）0:00 開；
 *   12/12 13:24「章魚 魷魚 透抽 小管（夜釣）想要增加變化」→ 晚上多一種：集魚燈下釣小管、透抽、魷魚，玩法是按住收線看張力）
 *   這個檔不 import 任何東西：gathering.js（採集籃、圖鑑）、伺服器 handlers/octopus.js、前端都會用
 *
 *   玩法：
 *     ① 坐船（自己的船、租的船、朋友的船都可以）划到湖中間的章魚壺浮標旁邊
 *        壺裡有章魚的時候，浮標旁邊會冒泡泡、偶爾有一隻觸手探出水面
 *     ② 按 F 抓住繩子開始拉 → 拔河節奏：圈圈縮到中間的那一下按「拉！」
 *        完美／不錯：章魚被拉上來一點；太快：觸手吸更緊（往下滑一點）；太慢：章魚縮回去（往下滑一點）
 *        連續 3 次沒拉好 → 章魚噴墨跑掉；拍子用完還沒拉上來 → 章魚縮回壺裡（還在，可以再拉）
 *     ③ 大章魚拍子比較快，巨大章魚越拉越快
 *   同一區大家看到同一批壺；有人在拉的壺別人不能拉；抓走以後過幾分鐘才會再有章魚住進去
 *   湖上的人越多，章魚回來得越快，稀有的也比較常出現
 */
export const OCTO_FROM = '2027-01-01'; // 作者 12/12 14:54：原本 1/8，提早到 1/1
const tpDay = (now) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
/** 開了沒（本機測試：網址 ?octo=1、伺服器 OCTO_TEST=1；Render 不要設） */
export function octoOpen(now = new Date()) {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('octo') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  if (globalThis.process?.env?.OCTO_TEST === '1') return true;
  return tpDay(now) >= OCTO_FROM;
}

/**
 * 7 種章魚
 *   beat：一拍幾秒（越小越快）；need：要拉好幾下才上來；fast：每拍再快多少（巨大章魚越拉越快）
 */
export const OCTO = [
  { id: 'oc_baby', icon: '🐙', zh: '小章魚', rarity: 1, color: 0xe0907a, beat: 0.95, need: 5, hint: '小小一隻，觸手捲成一團' },
  { id: 'oc_short', icon: '🐙', zh: '短爪章魚', rarity: 1, color: 0xb8705a, beat: 0.9, need: 6, hint: '腳短短的，吸得特別緊' },
  { id: 'oc_common', icon: '🐙', zh: '真章魚', rarity: 2, color: 0xc8604a, beat: 0.8, need: 7, hint: '最常見的大章魚，力氣很大' },
  { id: 'oc_white', icon: '🤍', zh: '白章魚', rarity: 2, color: 0xf2e4dc, beat: 0.8, need: 7, hint: '白白透透的，一緊張就整隻變紅' },
  { id: 'oc_bluedot', icon: '💙', zh: '藍點章魚', rarity: 3, color: 0xe8c070, beat: 0.7, need: 8, hint: '身上一圈一圈的藍色光點，很少見' },
  { id: 'oc_dumbo', icon: '🐘', zh: '小飛象章魚', rarity: 3, color: 0xf2a8c0, rare: true, beat: 0.75, need: 7, hint: '頭上兩片耳朵，在水裡拍啊拍' },
  { id: 'oc_giant', icon: '🐙', zh: '巨大章魚', rarity: 3, color: 0x9a3a2a, rare: true, beat: 0.78, need: 10, fast: 0.035, hint: '觸手比船槳還長，越拉越用力' },
];
export const OCTO_BY_ID = Object.fromEntries(OCTO.map((x) => [x.id, x]));

/** 章魚壺的位置（湖中間，離碼頭、划船比賽的浮標都有一段距離）；只能往後加（伺服器用第幾個記） */
export const OCTO_POTS = [
  { x: -8.2, z: -8.6 },
  { x: -4.6, z: -12.6 },
  { x: 4.2, z: -10.6 },
  { x: 9.0, z: -7.6 },
  { x: -12.4, z: -12.2 },
  { x: 12.6, z: -12.8 },
];
export const OCTO_NEAR = 2.6; // 船上的人離浮標多近可以拉
export const OCTO_BACK = [180, 360]; // 抓走以後幾秒會有新的章魚住進去（一個人的時候）
export const OCTO_INK_BACK = [60, 120]; // 噴墨跑掉：比較快回來
export const OCTO_LOCK = 50; // 拉一次最多佔住幾秒（斷線、關掉也會放開）
/** 湖畔有 n 個人：回來得多快（×）、稀有的 × 幾 */
export const octoSpeed = (n) => Math.min(1 + 0.3 * Math.max(0, n - 1), 2.5);
export const octoRareMul = (n) => Math.min(1 + 0.4 * Math.max(0, n - 1), 2.5);

/** 壺裡住了哪一種 */
export function octoPick(n = 1, rand = Math.random) {
  const mul = octoRareMul(n);
  const w = (x) => (x.rare ? 0.35 : [0, 14, 4.5, 0.9][x.rarity]) * (x.rarity >= 3 ? mul : 1);
  let r = rand() * OCTO.reduce((a, x) => a + w(x), 0);
  for (const x of OCTO) if ((r -= w(x)) <= 0) return x;
  return OCTO[0];
}

/** 拔河節奏：判定（秒） */
export const OCTO_PERFECT = 0.09;
export const OCTO_GOOD = 0.2;
export const OCTO_LEAD = 1.4; // 開始後第一拍前的準備時間
export const OCTO_INK_AT = 3; // 連續幾次沒拉好就噴墨
/** 最多幾拍（用完還沒上來 → 縮回壺裡） */
export const octoMaxBeats = (sp) => sp.need * 2 + 3;
/** 第 i 拍（從 0 算）的長度 */
export const octoBeatLen = (sp, i) => Math.max(0.5, sp.beat - (sp.fast ?? 0) * i);
/** 最快要多久才拉得上來（伺服器檢查用：全部完美也要這麼久） */
export function octoMinSec(sp) {
  let s = OCTO_LEAD;
  for (let i = 0; i < sp.need; i++) s += octoBeatLen(sp, i);
  return s - OCTO_GOOD - 0.4; // 留一點網路誤差
}

// ---------- 🦑 夜釣（晚上 6 點～早上 6 點）----------
/**
 * 湖面冒出幾團「集魚燈光」（一群小管、透抽、魷魚在燈下），把船划進光裡按 F 放下透抽鉤
 *   按住「收線」：線慢慢收回來、張力往上；牠突然往下衝（畫面跳「！」）的時候要放手，不然張力爆表 → 斷線、噴墨跑掉
 *   一直不收：張力掉到底太久 → 脫鉤（沒噴墨）
 *   張力在綠色那段收線最快；收到 0 公尺就上來了
 *   dist：一開始離船幾公尺；power：衝的力氣（0～1）；every：幾秒衝一次
 */
export const SQUID = [
  { id: 'sq_small', icon: '🦑', zh: '小管', rarity: 1, color: 0xf0d8c8, dist: 6, power: 0.5, every: [2.6, 3.8], hint: '晚上集魚燈下一大群，小小一隻' },
  { id: 'sq_neritic', icon: '🦑', zh: '透抽', rarity: 2, color: 0xeac8b0, dist: 8, power: 0.7, every: [2.0, 3.2], hint: '身體透透的，燈一照看得到裡面' },
  { id: 'sq_squid', icon: '🦑', zh: '魷魚', rarity: 2, color: 0xd89070, dist: 8, power: 0.75, every: [2.0, 3.0], hint: '長長的身體，力氣不小' },
  { id: 'sq_bigfin', icon: '🦑', zh: '軟絲', rarity: 3, color: 0xd8c0a0, dist: 10, power: 0.85, every: [1.8, 2.8], hint: '兩邊的鰭像裙擺，很會衝' },
  { id: 'sq_firefly', icon: '✨', zh: '螢火魷', rarity: 3, color: 0x5a7ad8, rare: true, dist: 7, power: 0.6, every: [2.2, 3.4], hint: '身上一點一點的藍光，非常少見' },
  { id: 'sq_giant', icon: '🦑', zh: '大王魷魚', rarity: 3, color: 0xb8402a, rare: true, dist: 14, power: 1, every: [1.6, 2.4], hint: '傳說中的大傢伙，拉上來船都斜了' },
];
export const SQUID_BY_ID = Object.fromEntries(SQUID.map((x) => [x.id, x]));
/** 🐙🦑 12/21 舉在頭上給別人看：網路上傳這個清單的位置（章魚在前、小管在後；只能往後加） */
export const HELD_AQUA = [...OCTO.map((x) => ['octo', x]), ...SQUID.map((x) => ['squid', x])];
/** 集魚燈光：一團幾公尺、待多久、同時幾團 */
export const SQ_R = 2.4;
export const SQ_LIFE = [240, 420];
export const SQ_EVERY = [40, 80];
export const sqMax = (n) => 1 + Math.min(Math.max(n, 1), 3);
export const SQ_FISH = [3, 6]; // 一團裡有幾隻
/** 冒在哪裡：湖中間到深處，離章魚壺、碼頭遠一點 */
export function sqSpot(live = [], rand = Math.random) {
  for (let k = 0; k < 20; k++) {
    const p = { x: (rand() - 0.5) * 26, z: -6 - rand() * 18 };
    if (OCTO_POTS.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 3.2) && live.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 5)) return p;
  }
  return null;
}
export function sqPick(n = 1, rand = Math.random) {
  const mul = octoRareMul(n);
  const w = (x) => (x.rare ? 0.3 : [0, 14, 4.5, 0.9][x.rarity]) * (x.rarity >= 3 ? mul : 1);
  let r = rand() * SQUID.reduce((a, x) => a + w(x), 0);
  for (const x of SQUID) if ((r -= w(x)) <= 0) return x;
  return SQUID[0];
}
/** 收線 */
export const SQ_REEL = 1.15; // 綠色區收線每秒幾公尺
export const SQ_GREEN = [0.3, 0.78];
export const SQ_SLACK_SEC = 2.6; // 張力掉到底多久會脫鉤
/** 最快要多久才拉得上來（伺服器檢查） */
export const sqMinSec = (sp) => (sp.dist / SQ_REEL) * 0.75;
