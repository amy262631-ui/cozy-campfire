import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）
/**
 * 🌟 森林傳說（作者 11/19）：很少很少才會在背景經過的大大守護神。前端、伺服器共用。
 * 伺服器每 30 秒幫每個有人的房間擲一次骰子；出現時同一區的人一起看到。
 *   rooms  在哪些地方出現    hours  台北時間幾點到幾點（[19, 24]＝晚上 7 點到 12 點；作者 11/20 大龜、雲鯨從深夜 22～5 點改成 19～24 點）
 *   chance 每分鐘出現的機率  dur    經過多久（毫秒）    xmas  只在聖誕期間
 * ⚠️ id 存檔用，不能改。
 */
export const LEGENDS = [
  { id: 'tortoise', icon: '🐢', zh: '星空大龜爺爺', rooms: ['mist_forest'], hours: [19, 24], chance: 0.015, dur: 55000 },
  { id: 'whale', icon: '🐋', zh: '霧中雲鯨', rooms: ['lake_dock'], hours: [19, 24], chance: 0.015, dur: 50000 },
  { id: 'sleigh', icon: '🛷', zh: '聖誕老人雪橇', rooms: ['forest_main', 'campground', 'lake_dock'], hours: [0, 24], chance: 0.003, dur: 30000, xmas: true }, // 作者 11/30：整天都可能出現；12/1 作者「機率改小一點」→ 每 2 小時；12/12 作者「太頻繁」→ 每個地方大約每 5.5 小時 1 次（三個地方走來走去大約 2 小時遇到一次）
];
export const LEGEND_BY_ID = Object.fromEntries(LEGENDS.map((x) => [x.id, x]));
/** 第一次看到送幾顆松果 */
export const LEGEND_GAIN = 20;
/** 台北時間現在幾點（0～23） */
export const taipeiHour = (now = new Date()) => Number(tzFmt('en-GB', { timeZone: 'Asia/Taipei', hour: 'numeric', hourCycle: 'h23' }).format(now));
/** 這個時間在不在出現的時段 */
export const legendHour = (L, h = taipeiHour()) => (L.hours[0] < L.hours[1] ? h >= L.hours[0] && h < L.hours[1] : h >= L.hours[0] || h < L.hours[1]);
