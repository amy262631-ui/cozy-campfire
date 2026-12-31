import { t } from '../i18n/i18n.js';
import { monthOn } from '../game/season.js';

/**
 * 魚的種類。前端與伺服器共用索引（伺服器只檢查索引範圍與尺寸上限）。
 *   rarity  0 = 垃圾，1~5 = 星等
 *   weight  出現機率權重
 *   pull    需要連點幾下才拉得上來
 *   fight   魚掙扎時，進度每秒倒退多少
 *   window  咬鉤後有幾秒可以拉竿
 */
export const FISH = [
  { name: t('小溪哥'), rarity: 1, min: 10, max: 22, color: 0xa9c3d3, weight: 30, pull: 7, fight: 0.05, window: 1.6, shiny: { color: 0xc9a8ff } },
  { name: t('吳郭魚'), rarity: 1, min: 15, max: 38, color: 0x8a9a78, weight: 26, pull: 9, fight: 0.06, window: 1.5, shiny: { color: 0xff9ec4 } },
  { name: t('香魚'), rarity: 2, min: 14, max: 28, color: 0xcdbb73, weight: 15, pull: 10, fight: 0.07, window: 1.4 },
  { name: t('鯽魚'), rarity: 2, min: 18, max: 42, color: 0xb59c66, weight: 12, pull: 11, fight: 0.07, window: 1.4, shiny: { color: 0xffd34d, glow: 0xffb000 } },
  { name: t('錦鯉'), rarity: 3, min: 35, max: 78, color: 0xf7f2ea, patch: 0xe8642c, weight: 6, pull: 15, fight: 0.09, window: 1.25, shiny: { color: 0x2a2a33, patch: 0xffc83a } },
  { name: t('櫻花鉤吻鮭'), rarity: 4, min: 25, max: 48, color: 0xe9adb9, weight: 3, pull: 18, fight: 0.11, window: 1.15, note: t('台灣的國寶魚'), shiny: { color: 0x9fd8ff, glow: 0x7fc0ff } },
  { name: t('月光魚'), rarity: 4, min: 30, max: 62, color: 0xc4e6ff, glow: 0x5fb0ff, weight: 2.2, pull: 19, fight: 0.11, window: 1.1, note: t('只在月光下出現') },
  { name: t('黃金鯉魚王'), rarity: 5, min: 70, max: 120, color: 0xffd04d, glow: 0xffa000, weight: 0.6, pull: 26, fight: 0.14, window: 1.0, note: t('傳說中的湖之王'), shiny: { color: 0xf4f6ff, glow: 0xc8d8ff } },
  { name: t('舊靴子'), rarity: 0, junk: 'boot', min: 26, max: 30, color: 0x5a4030, weight: 2, pull: 5, fight: 0.02, window: 1.6 },
  { name: t('寶特瓶'), rarity: 0, junk: 'bottle', min: 20, max: 25, color: 0xbfe8e0, weight: 2, pull: 4, fight: 0.02, window: 1.6 },
  // ---- 圖鑑追加：特殊魚（where：只在某個水域；when：只在某個時段）----
  { name: t('竹葉魚'), rarity: 2, min: 15, max: 30, color: 0x9ccf7a, weight: 10, pull: 10, fight: 0.07, window: 1.4 },
  { name: t('溪哥王'), rarity: 3, min: 25, max: 45, color: 0x7fb6d6, patch: 0xff8a50, weight: 4, pull: 14, fight: 0.09, window: 1.25 },
  { name: t('螢光燈籠魚'), rarity: 3, min: 18, max: 36, color: 0xe8ffcf, glow: 0xb8ff7a, weight: 6, pull: 13, fight: 0.08, window: 1.25, where: 'pond', note: t('只在營火河畔出現') },
  { name: t('彩虹鱒'), rarity: 3, min: 28, max: 55, color: 0xd9a3ff, patch: 0x6fd0ff, weight: 6, pull: 14, fight: 0.09, window: 1.25, where: 'lake', note: t('只在湖畔碼頭出現') },
  { name: t('星空鯉'), rarity: 4, min: 40, max: 80, color: 0x2b3a7a, glow: 0x9fb8ff, weight: 5, pull: 18, fight: 0.11, window: 1.15, when: 'event', note: t('只在早晚 9:30 營火時間出現') },
  { name: t('營火紅鯉'), rarity: 4, min: 35, max: 70, color: 0xff6a3a, patch: 0xffd08a, weight: 1.6, pull: 18, fight: 0.11, window: 1.15, note: t('鱗片像火光一樣') },
  { name: t('雪白龍鯉'), rarity: 5, min: 80, max: 128, color: 0xf6fbff, glow: 0xcfe8ff, weight: 2, pull: 26, fight: 0.14, window: 1.0, when: 'contest', note: t('只在釣魚大賽時出現') },
  // ---- 圖鑑擴充到 50 種 ----
  { name: t('石斑仔'), rarity: 1, min: 12, max: 24, color: 0x8c8f80, patch: 0x5a5d50, weight: 14, pull: 7, fight: 0.05, window: 1.6 },
  { name: t('小蝦虎'), rarity: 1, min: 6, max: 14, color: 0xb8a07a, weight: 14, pull: 6, fight: 0.05, window: 1.6 },
  { name: t('泥鰍'), rarity: 1, min: 12, max: 25, color: 0x7a6a4e, weight: 12, pull: 7, fight: 0.05, window: 1.6 },
  { name: t('大肚魚'), rarity: 1, min: 4, max: 8, color: 0x9fb0a8, weight: 12, pull: 5, fight: 0.04, window: 1.6 },
  { name: t('苦花'), rarity: 2, min: 16, max: 32, color: 0x6f7f8a, weight: 8, pull: 10, fight: 0.07, window: 1.4 },
  { name: t('鯰魚'), rarity: 2, min: 30, max: 70, color: 0x5e5a50, weight: 7, pull: 12, fight: 0.08, window: 1.4 },
  { name: t('七星鱧'), rarity: 2, min: 25, max: 50, color: 0x4e5a48, patch: 0x2a2a20, weight: 6, pull: 11, fight: 0.07, window: 1.4 },
  { name: t('金魚'), rarity: 2, min: 8, max: 18, color: 0xff9a3a, weight: 6, pull: 8, fight: 0.06, window: 1.4, where: 'pond', note: t('只在營火河畔出現') },
  { name: t('藍鰓太陽魚'), rarity: 2, min: 12, max: 24, color: 0x5f88b0, patch: 0xffb050, weight: 6, pull: 10, fight: 0.07, window: 1.4 },
  { name: t('銀鱗白條'), rarity: 2, min: 12, max: 26, color: 0xdfe8ef, weight: 7, pull: 9, fight: 0.07, window: 1.4, where: 'lake', note: t('只在湖畔碼頭出現') },
  { name: t('抹茶鯉'), rarity: 2, min: 20, max: 40, color: 0x8fb070, weight: 6, pull: 11, fight: 0.07, window: 1.4 },
  { name: t('鱸魚'), rarity: 3, min: 30, max: 65, color: 0x7c8a6a, weight: 4, pull: 14, fight: 0.09, window: 1.25 },
  { name: t('鱘龍魚'), rarity: 3, min: 60, max: 120, color: 0x8a8d90, weight: 2.5, pull: 16, fight: 0.1, window: 1.25, where: 'lake', note: t('只在湖畔碼頭出現') },
  { name: t('河豚寶寶'), rarity: 3, min: 8, max: 18, color: 0xf2e3a0, patch: 0x6a5a3a, weight: 3, pull: 12, fight: 0.08, window: 1.25, note: t('一緊張就鼓起來') },
  { name: t('薄荷鯉'), rarity: 3, min: 25, max: 50, color: 0xbff5dc, weight: 3.5, pull: 13, fight: 0.09, window: 1.25 },
  { name: t('櫻桃燈魚'), rarity: 3, min: 6, max: 12, color: 0xff4d6a, glow: 0xff8aa0, weight: 3, pull: 12, fight: 0.08, window: 1.25, where: 'pond', note: t('只在營火河畔出現') },
  { name: t('栗子鯽'), rarity: 3, min: 20, max: 38, color: 0xa86b3a, weight: 3.5, pull: 13, fight: 0.09, window: 1.25 },
  { name: t('晚霞鯉'), rarity: 3, min: 30, max: 60, color: 0xff9e7a, patch: 0xb07aff, weight: 3, pull: 14, fight: 0.09, window: 1.25, where: 'lake', note: t('只在湖畔碼頭出現') },
  { name: t('蜂蜜鱒'), rarity: 4, min: 30, max: 55, color: 0xffc25a, weight: 1.4, pull: 18, fight: 0.11, window: 1.15 },
  { name: t('森林鱷雀鱔'), rarity: 4, min: 60, max: 110, color: 0x6d7a55, weight: 1, pull: 20, fight: 0.12, window: 1.1, where: 'lake', note: t('長得像小恐龍') },
  { name: t('雲朵魚'), rarity: 4, min: 25, max: 50, color: 0xffffff, glow: 0xe8f2ff, weight: 1.2, pull: 18, fight: 0.11, window: 1.15, note: t('摸起來軟綿綿的'), shiny: { color: 0xffd0e8, glow: 0xffb0d8 } },
  { name: t('極光魚'), rarity: 4, min: 30, max: 60, color: 0x7affd0, glow: 0x7ab0ff, weight: 3, pull: 18, fight: 0.11, window: 1.15, when: 'event', note: t('只在早晚 9:30 營火時間出現') },
  { name: t('琥珀鯰'), rarity: 4, min: 50, max: 95, color: 0xd99a3a, glow: 0xffc070, weight: 1, pull: 19, fight: 0.11, window: 1.1, where: 'pond', note: t('只在營火河畔出現') },
  { name: t('熊貓魚'), rarity: 4, min: 20, max: 40, color: 0xffffff, patch: 0x222222, weight: 1, pull: 18, fight: 0.11, window: 1.15, note: t('黑白配色超可愛'), shiny: { color: 0xffd6e8, patch: 0x7a4a3a } },
  { name: t('松果魚'), rarity: 4, min: 15, max: 30, color: 0x8a5a30, patch: 0xc88a50, weight: 1.2, pull: 18, fight: 0.11, window: 1.15, note: t('營地的吉祥物？'), shiny: { color: 0xffd34d, patch: 0xfff2b0, glow: 0xffb000 } },
  { name: t('銀河鯨鯉'), rarity: 5, min: 90, max: 128, color: 0x1a2050, glow: 0xc8a0ff, weight: 1.2, pull: 26, fight: 0.14, window: 1.0, when: 'event', note: t('只在早晚 9:30 營火時間出現') },
  { name: t('鳳凰鯉'), rarity: 5, min: 80, max: 125, color: 0xff5030, glow: 0xffd060, weight: 1.2, pull: 26, fight: 0.14, window: 1.0, when: 'contest', note: t('只在釣魚大賽時出現') },
  { name: t('彩虹獨角魚'), rarity: 5, min: 50, max: 90, color: 0xffb0e0, glow: 0xa0e0ff, weight: 0.25, pull: 26, fight: 0.14, window: 1.0, note: t('看過的人都說會帶來好運') },
  { name: t('漂流瓶'), rarity: 0, junk: 'bottle', glass: true, min: 18, max: 22, color: 0xd8f0ff, weight: 1.5, pull: 4, fight: 0.02, window: 1.6, note: t('有時候裡面會有一封信') },
  { name: t('生鏽罐頭'), rarity: 0, junk: 'can', min: 10, max: 12, color: 0x9a8a7a, weight: 1.5, pull: 4, fight: 0.02, window: 1.6 },
  // ---- 🐉 傳說之魚：超大、超稀有，釣到時整個伺服器都會看到公告 ----
  { name: t('遠古湖神鯨'), rarity: 5, legend: true, min: 180, max: 299, color: 0x2d4a6a, glow: 0x7ad8ff, weight: 0.12, pull: 34, fight: 0.17, window: 0.95, where: 'lake', note: t('傳說中住在湖底最深處') },
  { name: t('熔岩火龍魚'), rarity: 5, legend: true, min: 160, max: 260, color: 0xff4a1a, glow: 0xffb000, weight: 0.12, pull: 34, fight: 0.17, window: 0.95, where: 'pond', note: t('被營火的光吸引而來') },
  { name: t('星河龍王'), rarity: 5, legend: true, min: 220, max: 320, color: 0x241a5a, glow: 0xffe28a, weight: 0.25, pull: 38, fight: 0.18, window: 0.9, when: 'event', note: t('只在早晚 9:30，從星空游下來') },
  // 每晚 9:30 營火時間限定的魚王：湖畔、營火河畔各一隻
  { name: t('流星劍魚王'), rarity: 5, legend: true, min: 200, max: 300, color: 0xdfe8ff, glow: 0x9fd0ff, weight: 0.22, pull: 37, fight: 0.18, window: 0.9, when: 'event', where: 'lake', note: t('只在早晚 9:30，追著流星衝進湖裡') },
  { name: t('螢光幽靈魚王'), rarity: 5, legend: true, min: 150, max: 240, color: 0xc8fff0, glow: 0x7affc8, weight: 0.22, pull: 36, fight: 0.18, window: 0.9, when: 'event', where: 'pond', note: t('只在早晚 9:30，在營火河畔若隱若現') },
  // ---- 🗓️ 每月限定（作者 11/15）：那個月才釣得到；不算進全收集，圖鑑「🗓️ 限定」；隔年同一個月會再出現 ----
  { name: t('楓葉魚'), rarity: 3, min: 18, max: 40, color: 0xe8642c, patch: 0xffb347, fin: 0xb8401c, weight: 5, pull: 13, fight: 0.08, window: 1.25, month: 11, note: t('11 月限定：秋天的楓葉落進湖裡變成的') },
  { name: t('雪花魚'), rarity: 3, min: 15, max: 35, color: 0xeaf6ff, glow: 0x9fd8ff, patch: 0xbfe4ff, weight: 5, pull: 13, fight: 0.08, window: 1.25, month: 12, note: t('12 月限定：冷冷的水裡才游出來') },
  { name: t('聖誕紅鰭魚'), rarity: 3, min: 20, max: 42, color: 0x3f8f4f, patch: 0xffffff, fin: 0xe23a3a, weight: 5, pull: 13, fight: 0.08, window: 1.25, month: 12, note: t('12 月限定：紅紅的鰭像聖誕裝飾') },
  // ---- ⛵ 船釣限定（作者 11/19，11/27 開）：只有坐在租來的船上才釣得到；不算進全收集，圖鑑「🗓️ 限定」 ----
  //   time：day 白天（6～18 點）、night 晚上；keep: false＝放回湖裡（不進保冷箱、不能煮）
  { name: t('大白鯊'), rarity: 5, min: 150, max: 260, color: 0x8a96a6, fin: 0x6a7686, weight: 1, /* 作者 11/27：船上 ★5 太容易 → 2 調到 1 */ pull: 30, fight: 0.16, window: 0.95, where: 'boat', boat: true, shape: 'shark', from: '2026-11-27', keep: false, note: t('⛵ 船釣限定：湖裡怎麼會有鯊魚？！') },
  { name: t('翻車魚'), rarity: 4, min: 80, max: 180, color: 0xb8c4cc, patch: 0x9aa8b2, weight: 4, pull: 20, fight: 0.12, window: 1.1, where: 'boat', boat: true, shape: 'mola', time: 'day', from: '2026-11-27', keep: false, note: t('⛵ 船釣限定：白天浮在水面曬太陽') },
  { name: t('皇帶魚'), rarity: 5, min: 200, max: 320, color: 0xdfe6ee, fin: 0xe2483c, weight: 1, /* 作者 11/27：船上 ★5 太容易 → 2 調到 1 */ pull: 30, fight: 0.16, window: 0.95, where: 'boat', boat: true, shape: 'ribbon', time: 'night', from: '2026-11-27', keep: false, note: t('⛵ 船釣限定：晚上才從深水游上來') },
  { name: t('鬼頭刀'), rarity: 3, min: 50, max: 110, color: 0x3fb87a, patch: 0xf2d23a, fin: 0x2a8ad0, weight: 11, pull: 15, fight: 0.1, window: 1.2, where: 'boat', boat: true, shape: 'mahi', from: '2026-11-27', note: t('⛵ 船釣限定：顏色超鮮豔') },
  { name: t('湖裡的小海豹'), rarity: 4, min: 60, max: 95, color: 0xb8b2aa, weight: 4, pull: 18, fight: 0.11, window: 1.15, where: 'boat', boat: true, shape: 'seal', from: '2026-11-27', keep: false, note: t('⛵ 船釣限定：拍拍手就游走了') },
  { name: t('藍鯨寶寶'), rarity: 5, legend: true, min: 300, max: 399, color: 0x4a7fc8, glow: 0x9fd0ff, weight: 0.14, /* 作者 11/27：第一天就 3 頂帳篷 → 0.55 調到約 1/4 */ pull: 40, fight: 0.18, window: 0.9, where: 'boat', boat: true, shape: 'whale', from: '2026-11-27', keep: false, note: t('⛵ 船釣傳說：釣到送 🐳 藍鯨帳篷') },
  // ---- 🔥 營火河畔限定（作者 11/20，11/27 開）：不算進全收集，圖鑑「🗓️ 限定」 ----
  //   fire：營火超旺（75% 以上）才游出來；coop：河神大鯉魚，一個人拉不動，要附近的人按「🤝 幫忙拉」
  { name: t('火光魚'), rarity: 4, min: 25, max: 50, color: 0xff7a2a, glow: 0xffb030, fin: 0xffd060, weight: 3, pull: 18, fight: 0.11, window: 1.15, where: 'pond', fire: true, from: '2026-11-22', note: t('🔥 營火超旺的時候才游出來') },
  { name: t('河神大鯉魚'), rarity: 5, legend: true, min: 150, max: 220, color: 0xd8a03a, glow: 0xffe08a, patch: 0xc8402a, weight: 1.4, pull: 60, fight: 0.06, window: 1.1, where: 'pond', coop: true, from: '2026-11-22', keep: false, note: t('🤝 一個人拉很吃力，大家一起拉就輕鬆') },
  // ---- 🎣 釣竿限定（作者 12/1 定案，12/4 跟新釣竿一起開）：rod＝要第幾級以上的釣竿（rods.js 的 ROD_TIER：1 竹、2 碳纖、3 黃金、4 星河）----
  //   高級竿也釣得到低級竿的魚；不算進圖鑑全收集；不出現在釣魚大賽（大賽時釣竿加成也都關掉，比較公平）
  //   難度只用原本的 pull／fight／window 調（作者：不改整體機制）；機率照 12/1 估：竹節魚約 60 竿 1 條、銀光刀魚營火時間約 40 竿 1 條、
  //   燈籠鮟鱇（晚上＋營火超旺）約 150 竿 1 條、星河魟魚（晚上坐船）約 1,200 竿 1 條、馴鹿角魚約 120 竿 1 條
  { name: t('竹節魚'), rarity: 3, min: 70, max: 120, color: 0x8fd07a, fin: 0x3f9a4a, weight: 4, pull: 15, fight: 0.1, window: 1.2, rod: 1, shape: 'bamboo', from: '2026-12-04', note: t('🎋 竹釣竿以上才釣得到') },
  { name: t('銀光刀魚'), rarity: 4, min: 120, max: 200, color: 0xd8e2ec, fin: 0xa8b8c8, glow: 0x6f8fb0, weight: 6, pull: 20, fight: 0.14, window: 1.0, rod: 2, where: 'lake', when: 'event', shape: 'blade', from: '2026-12-04', note: t('⚪ 碳纖維釣竿以上・湖畔・早晚 9:30 營火時間') },
  { name: t('黃金燈籠鮟鱇'), rarity: 4, min: 90, max: 150, color: 0xd9a034, fin: 0xa8701c, glow: 0x8a5a10, weight: 1.7, pull: 24, fight: 0.12, window: 1.05, rod: 3, where: 'pond', time: 'night', fire: true, shape: 'angler', from: '2026-12-04', note: t('🌟 黃金釣竿以上・營火河畔・晚上而且營火超旺') },
  { name: t('星河魟魚'), rarity: 5, min: 200, max: 320, color: 0x2c3a7a, glow: 0x3a2a90, under: 0xf3e6cc, fin: 0x2c3a7a, weight: 0.22, pull: 36, fight: 0.17, window: 0.92, rod: 4, where: 'boat', boat: true, time: 'night', shape: 'ray', from: '2026-12-04', keep: false, note: t('🌌 星河釣竿・晚上坐在船上') },
  { name: t('馴鹿角魚'), rarity: 4, min: 80, max: 140, color: 0xb5835a, patch: 0xf2e3c8, fin: 0x8a5a32, weight: 2, pull: 20, fight: 0.12, window: 1.1, rodFish: true, shape: 'antler', from: '2026-12-04', to: '2026-12-26', note: t('🦌 12/4～12/25 限定・任何釣竿') },
];
/** 第一次釣到某種魚（收進圖鑑）送的松果，依星等（伺服器 server/index.js 的 DEX_GAIN 相同） */
export const DEX_GAIN = [1, 2, 3, 5, 10, 20];
export const DEX_BONUS = 100; // 圖鑑全部收集完
export const LEGEND_DEX_GAIN = 50; // 第一次釣到傳說之魚
/** 第一次釣到這種魚送幾顆松果 */
/** 🗓️ 每月限定的魚（不算進全收集） */
export const isMonthFish = (f) => !!f?.month;
/** 🗓️ 限定魚（每月限定、⛵ 船釣限定）：不算進全收集、異色全收集、標本櫃 */
export const isLimitedFish = (f) => !!(f?.month || f?.boat || f?.fire || f?.coop || f?.rod || f?.rodFish);
/** 🎣 釣竿限定那一頁的魚（要釣竿的＋12 月的馴鹿角魚） */
export const isRodFish = (f) => !!(f?.rod || f?.rodFish);
/** 算進魚類圖鑑全收集的魚 */
/** 作者 11/29：釣到的雜物（舊靴子、寶特瓶、漂流瓶、生鏽罐頭）不放魚類圖鑑（放進垃圾袋、垃圾圖鑑） */
export const isDexFish = (f) => !!f && !isLimitedFish(f) && !f.junk;
export const DEX_TOTAL = FISH.filter(isDexFish).length;
/** 台北時間現在是幾月（1～12） */
export const fishMonth = (now = new Date()) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric' }).format(now));

/** ✨ 異色魚（作者 11/15）：每條 1%；第一次釣到某種異色 +10；全部收集完 +500。垃圾沒有異色 */
export const SHINY_CHANCE = 0.01;
export const SHINY_DEX_GAIN = 10;
export const SHINY_BONUS = 500;
export const canShiny = (f) => !!f && !f.junk;
/** 算進異色全收集的魚（每月限定的不算） */
export const SHINY_TOTAL = FISH.filter((f) => !f.junk && !isLimitedFish(f)).length;

export const dexGain = (f) => (f.legend ? LEGEND_DEX_GAIN : DEX_GAIN[f.rarity] ?? 1);
/** 每釣一次送的松果（傳說之魚特別多） */
export const catchGain = (f) => (f.legend ? 30 : [0, 1, 2, 3, 6, 15][f.rarity] ?? 0);
/** 伺服器檢查尺寸用 */
export const FISH_MAX_CM = Math.max(...FISH.map((f) => f.max));

/** 這個水域、這個時段釣得到嗎 */
// ⛵ 船上（ctx.boat）：湖畔的魚＋船釣限定；time：day／night（ctx.night）；from：開放日（ctx.open 判斷，沒給就當還沒開）
export const fishAvailable = (f, ctx = {}) =>
  (!f.where || f.where === ctx.place || (f.where === 'boat' && !!ctx.boat)) &&
  (!f.month || (ctx.month != null ? f.month === ctx.month : monthOn(f.month))) && // 11/27～11/30 也算 12 月
  (!f.when || (f.when === 'event' && ctx.event) || (f.when === 'contest' && ctx.contest)) &&
  (!f.time || (f.time === 'night') === !!ctx.night) &&
  (!f.fire || !!ctx.fire) &&
  (!f.rod || ((ctx.rod ?? 0) >= f.rod && !ctx.contest)) && // 🎣 釣竿限定：要那一級以上的釣竿；釣魚大賽不出現
  (!f.to || !ctx.open?.({ from: f.to })) && // to：這天起就沒有了
  (!f.from || !!ctx.open?.(f));

/**
 * 依權重隨機挑一種
 * @param {{ place?: 'pond' | 'lake', event?: boolean, contest?: boolean }} ctx 在哪裡釣、是不是營火時間或釣魚大賽
 */
export function rollFish(ctx = {}) {
  // luck：吃了「釣魚好運」料理時，★★★ 以上的魚權重乘上這個倍數
  // boost：📅 今天特別好釣的那種魚（dailySpecial.js），權重 ×3
  let ok = FISH.map((f, i) => (fishAvailable(f, ctx) ? f.weight * (f.rarity >= 3 ? ctx.luck ?? 1 : 1) * (i === ctx.boost ? 3 : 1) : 0));
  // 🍀 保底（作者 12/2）：minRarity＝這一竿只抽這個星等以上的魚（這裡沒有的話就照平常抽）
  if (ctx.minRarity) {
    const hi = ok.map((w, i) => (FISH[i].rarity >= ctx.minRarity && !FISH[i].junk ? w : 0));
    if (hi.some((w) => w > 0)) ok = hi;
  }
  // 🌱 12/31 新手的第一條：只抽 ★1 的魚（好拉，不會是垃圾、河神大鯉魚）
  if (ctx.first) {
    const easy = ok.map((w, i) => (FISH[i].rarity === 1 && !FISH[i].junk ? w : 0));
    if (easy.some((w) => w > 0)) ok = easy;
  }
  const total = ok.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < FISH.length; i++) {
    r -= ok[i];
    if (ok[i] && r <= 0) return i;
  }
  return 0;
}

/** 隨機尺寸：大的比較少見 */
export function rollSize(index, pow = 1.6) {
  const f = FISH[index];
  return Math.round(f.min + (f.max - f.min) * Math.pow(Math.random(), pow)); // pow：⚓ 深水餌會傳比較小的數（大魚比較多）
}

/**
 * 👑 皇冠尺寸（作者 12/1）：釣到「最小到最大之間 95% 以上」的大小就戴皇冠（大概每 30 條同種魚才有 1 條）
 *   用最大紀錄算（圖鑑本來就有記），不另外存；垃圾沒有皇冠
 */
export const crownCm = (f) => Math.ceil(f.min + 0.95 * (f.max - f.min));
export const isCrown = (index, size) => {
  const f = FISH[index];
  return !!f && !f.junk && size >= crownCm(f);
};
/** 這些魚（{ 索引: 最大公分 }）裡有幾頂皇冠；only＝只算哪些魚 */
export const crownCount = (dex = {}, only = () => true) => Object.entries(dex).filter(([k, v]) => FISH[k] && only(FISH[k]) && isCrown(Number(k), v)).length;

export const stars = (rarity) => (rarity > 0 ? '★'.repeat(rarity) + '☆'.repeat(5 - rarity) : '');

/** 網路傳輸用：把魚種與尺寸壓成一個整數 */
// ✨ 異色魚 +100000（伺服器狀態封包上限 199999；99999 是頂石頭的旗標）
export const packFish = (index, size, shiny = false) => index * 1000 + Math.min(999, Math.max(0, size)) + (shiny ? 100000 : 0);
export const unpackFish = (code) => ({ index: Math.floor((code % 100000) / 1000), size: code % 1000, shiny: code >= 100000 });
