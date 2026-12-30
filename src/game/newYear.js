/**
 * 🎆 2027 跨年活動（作者 12/6：先做這個）。前端、伺服器共用的設定。伺服器在 server/handlers/newYear.js
 *
 * 活動期間 12/31 00:00 ～ 1/3 23:59（台北時間）：
 *   ① 雙時區煙火秀：12/31 23:00 日韓場（日本、韓國的 0 點）、1/1 00:00 台灣場
 *      前 5 分鐘公告 → 前 10 秒倒數 → 3 分鐘煙火（營火廣場＋湖畔碼頭的天空）＋彩虹營火
 *      營火廣場灑小禮物盒：每一場每人最多撿 3 個、每個 +5 🌰（作者 12/6：每場各 3 個）
 *   ② 心願大樹下免費領「2027 立體彈簧髮箍」（12/30 就可以領）
 *   ③ 營火旁的木箱拿「手持仙女棒」：走動、跳舞拖出金色火花（作者 12/6：大家都看得到）
 *   ④ 活動期間第一張繪馬變成紅繩金邊版，送「🎆 迷你桌面煙火筒」小家具（按 E 噴小火花）
 *   ⑤ 拍照分享卡套 2027 相框
 * 測試：伺服器 NY_TEST='2026-12-31T22:54'（假裝現在是那個時間，台北時間；Render 不要設）
 *       前端網址加 ?ny=1：活動的東西先看得到（只影響自己的畫面）
 */
export const NY_FROM = '2026-12-31';
export const NY_TO = '2027-01-03';
export const NY_HAT_FROM = '2026-12-30'; // 2027 髮箍早一天領（作者 12/28 06:52），跨年那晚大家才能一起戴
export const NY_YEAR = 2027;

/** 兩場煙火：at＝台北時間 */
export const NY_SHOWS = [
  { id: 'jk', at: '2026-12-31T23:00', zh: '日韓場' },
  { id: 'tw', at: '2027-01-01T00:00', zh: '台灣場' },
];
export const NY_SHOW = {
  warnMin: 5, // 前 5 分鐘公告
  countSec: 10, // 前 10 秒倒數
  ms: 180000, // 煙火 3 分鐘
  rooms: ['forest_main', 'lake_dock'], // 天空放煙火的地方（作者 12/6：營火廣場＋湖畔碼頭）
  boxN: [20, 30], // 每個分流的營火廣場最少灑幾個禮物盒
  boxMax: 60, // 人多時每人準備 boxCap 個，最多灑這麼多（作者 12/30 14:18）
  boxAt: 15000, // 煙火開始後幾毫秒灑下來
  boxGain: 5, // 撿一個 +5 🌰
  boxCap: 3, // 每一場每人最多撿 3 個
  keepMin: 30, // 沒人撿的 30 分鐘後收起來
};

export const NY_HAT = 'ny_2027'; // 2027 立體彈簧髮箍（outfits.js）
export const NY_FURN = 'ny_firework'; // 🎆 迷你桌面煙火筒（furnitureCatalog.js，gift）
export const NY_SPARK_R = 1.8; // 離木箱多近可以拿仙女棒
/** 營火旁拿仙女棒的木箱：圓木座位那圈外面、跟營火料理鍋子相反那一側 */
export const NY_BOX_XZ = { x: Math.sin(-0.78) * 3.9, z: Math.cos(-0.78) * 3.9 }; // 12/6 檢查時移過：原本離外圈圓木只有 0.9 公尺，按 E 常常變成坐下

/** 台北時間 'YYYY-MM-DDTHH:MM' → 毫秒 */
export const taipeiMs = (s) => Date.parse(`${s.length === 16 ? s + ':00' : s}+08:00`); // 秒可以省略
/** 'YYYY-MM-DD' 在不在活動期間 */
export const nyOn = (day) => day >= NY_FROM && day <= NY_TO;
/** 'YYYY-MM-DD' 可不可以領 2027 髮箍 */
export const nyHatOn = (day) => day >= NY_HAT_FROM && day <= NY_TO;
/** 前端：網址加 ?ny=1 就當作活動期間（測試用） */
export const nyForce = () => {
  try {
    return typeof location !== 'undefined' && new URLSearchParams(location.search).get('ny') === '1';
  } catch {
    return false;
  }
};
/** 下一場（或正在放的那一場）；都結束了回傳 null */
export function nextShow(now = Date.now()) {
  for (const s of NY_SHOWS) {
    const t = taipeiMs(s.at);
    if (now < t + NY_SHOW.ms) return { ...s, t };
  }
  return null;
}
