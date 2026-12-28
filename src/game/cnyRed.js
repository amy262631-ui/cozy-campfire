/**
 * 🧧 2027 新春紅包（作者 12/15 定案、12/23「做」）。前端、伺服器共用的設定；伺服器在 server/handlers/cnyRed.js、畫面在 ui/cnyRedUI.js
 *   ① 每天第一次進來：壓歲錢 8／18／28 🌰，初一固定 66（除夕～初六，一天一包，錯過那天就沒有）
 *   ② 除夕 23:59 倒數、0 點煙火（沿用 newYear.js），天上掉紅包：每人最多撿 3 個，一個 6 🌰
 *   ③ 好友拜年：雙方各 6 🌰；每天最多 5 位；同一位好友 7 天只能一次（作者 12/23）；同網路也算（12/28）
 *   ④ 初五迎財神：熊老闆戴財神帽整天待在營火廣場，每人抽一支好運籤（1 小時小加成，不送松果）
 */
export const HB_DAYS = ['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11'];
export const HB_NAMES = ['除夕', '初一', '初二', '初三', '初四', '初五', '初六'];
export const HB_FIRST = 66; // 初一
/** 其他天：[幾顆, 機會] */
export const HB_ROLL = [[8, 0.3], [18, 0.45], [28, 0.25]];
export const hbRoll = (day, r = Math.random()) => {
  if (day === HB_DAYS[1]) return HB_FIRST;
  for (const [n, p] of HB_ROLL) if ((r -= p) < 0) return n;
  return HB_ROLL[0][0];
};
/** 除夕跨到初一的 0 點煙火（newYear.js 的 tick 一起放） */
export const HB_SHOW = { id: 'cny', at: '2027-02-06T00:00', zh: '新春', gain: 6, item: 'cnyred' };
/** 拜年時自動留的密頻（存中文，顯示時換成看的人的語言：ui/dmView.js） */
export const HB_DM = '🧧 新年快樂！恭喜發財 🙇';
export const BAI = { gain: 6, day: 5 };
/** 🎋 好運籤 */
export const GOD_DAY = HB_DAYS[5];
export const GOD_HAT = 'cny_godhat';
export const LOT_MS = 60 * 60000;
export const LOT_BIG = 0.3; // 大吉的機會（效果高一級）
export const LOTS = [
  { k: 'fish', zh: '「魚兒今天特別喜歡你」' },
  { k: 'gather', zh: '「低頭走路，處處有寶」' },
  { k: 'speed', zh: '「腳步輕輕，好事快快來」' },
  { k: 'idle', zh: '「坐著也會有松果掉下來」' },
];
