/**
 * 🐻 熊老闆以物易物 1/1 改版（作者 12/7 定案「本週新貨＋舊貨架」、12/11 定 1 月招財熊老闆系列）
 *
 *   原本：每天只擺 1 款（5 款輪流）＋本月限定 → 前 4 天就被換光、新玩家換不到以前的
 *   1/1 起（台北 2027-01-01 0:00 自動切換，之前照舊）：
 *     🆕 本週新貨：每週五上架 1 款新的（MER_NEW），整週（週五～下週四）都換得到
 *     📦 舊貨架：以前出過的全部（基本 5 款、12 月雪人、上過的新貨）一直都在，每人每週最多換 OLD_PER_WEEK 款
 *     每款每人 1 個；🏅 金招牌＝基本 5 款收齊；🏮 金燈籠＝招財熊老闆 4 件收齊
 *   前後端共用（伺服器也會讀，只放純資料和計算）
 */
import { MER_TRADES, MER_MONTHLY, MER_TRADE_BY_ID } from './merchant.js';

export const MER_WEEK_FROM = '2027-01-01';
export const OLD_PER_WEEK = 2;

/** 每週五上架的新貨（from＝那個星期五；要加新的往後加一行，家具也要在 furnitureCatalog.js 加） */
export const MER_NEW = [
  // 🐻 招財熊老闆系列（作者 12/11）：每週換一個重點（雞蛋料理 → 水果海邊 → 菜園 → 石頭森林）
  { from: '2027-01-01', id: 'mer_lucky', need: [{ id: 'egg', n: 4 }, { type: 'flower', n: 3 }], dish: 2, fish: 0 },
  { from: '2027-01-08', id: 'mer_fuku', need: [{ type: 'fruit', n: 5 }, { type: 'shell', n: 3 }], dish: 0, fish: 4 },
  { from: '2027-01-15', id: 'mer_mochi', need: [{ type: 'veg', n: 4 }, { id: 'egg', n: 3 }, { type: 'bug', n: 2 }], dish: 1, fish: 0 },
  { from: '2027-01-22', id: 'mer_kuji', need: [{ type: 'stone', n: 4 }, { id: 'driftwood', n: 2 }, { type: 'flower', n: 2 }], dish: 0, fish: 3 },
  // 🧧🍁 作者 12/23 定案：新春（果子 → 石頭貝殼 → 雞蛋菜園）→ 櫻花（菜園漂流木 → 花和蟲）；落葉堆跟台灣季節不合，留到 10 月
  { from: '2027-01-29', id: 'mer_tanghulu', need: [{ type: 'fruit', n: 6 }, { type: 'flower', n: 2 }], dish: 1, fish: 0 },
  { from: '2027-02-05', id: 'mer_treasure', need: [{ type: 'stone', n: 4 }, { type: 'shell', n: 4 }], dish: 0, fish: 4 },
  { from: '2027-02-12', id: 'mer_tangyuan', need: [{ id: 'egg', n: 4 }, { type: 'veg', n: 4 }], dish: 1, fish: 0 },
  { from: '2027-02-19', id: 'mer_yam', need: [{ type: 'veg', n: 5 }, { id: 'driftwood', n: 3 }], dish: 0, fish: 2 },
  { from: '2027-02-26', id: 'mer_petalpile', need: [{ type: 'flower', n: 5 }, { type: 'bug', n: 3 }], dish: 1, fish: 0 },
  // 🐝🌷🍹🐣 作者 12/25 定案：春天（蘑菇和花 → 菜園漂流木 → 果樹的水果 → 復活節的蛋）
  { from: '2027-03-05', id: 'mer_honey', need: [{ type: 'mush', n: 4 }, { type: 'flower', n: 4 }], dish: 1, fish: 0 },
  { from: '2027-03-12', id: 'mer_garden', need: [{ type: 'veg', n: 5 }, { id: 'driftwood', n: 2 }], dish: 0, fish: 2 },
  { from: '2027-03-19', id: 'mer_juice', need: [{ type: 'fruit', n: 7 }], dish: 1, fish: 0 },
  { from: '2027-03-26', id: 'mer_egg', need: [{ id: 'egg', n: 5 }, { type: 'flower', n: 3 }, { type: 'bug', n: 2 }], dish: 0, fish: 0 },
  // 🍁 秋天
  { from: '2027-10-01', id: 'mer_leafpile', need: [{ type: 'mush', n: 5 }, { id: 'driftwood', n: 3 }], dish: 1, fish: 0 },
];
export const MER_NEW_BY_ID = Object.fromEntries(MER_NEW.map((x) => [x.id, x]));
for (const x of MER_NEW) MER_TRADE_BY_ID[x.id] = x; // 換的時候用同一張表找

/** 收齊一組送的隱藏獎勵 */
export const MER_SETS = [
  { id: 'mer_sign', of: MER_TRADES.map((x) => x.id) }, // 🏅 基本 5 款
  { id: 'mer_lantern', of: ['mer_lucky', 'mer_fuku', 'mer_mochi', 'mer_kuji'] }, // 🏮 招財熊老闆系列
  { id: 'mer_rocker', of: ['mer_tanghulu', 'mer_treasure', 'mer_tangyuan', 'mer_yam', 'mer_petalpile'], from: '2027-01-29' }, // 🐻 新春到櫻花系列（1/29 起才看得到）
  { id: 'mer_belly', of: ['mer_honey', 'mer_garden', 'mer_juice', 'mer_egg'], from: '2027-03-05' }, // 🐻 春天系列（3/5 起才看得到）
];

/** 1/1 起用新規則 */
export const merWeekOn = (day) => day >= MER_WEEK_FROM;

/** 這一週從哪個星期五開始（'YYYY-MM-DD'，台北日期） */
export function merWeekKey(day) {
  const t = Date.parse(`${day}T00:00:00Z`);
  const back = (new Date(t).getUTCDay() - 5 + 7) % 7;
  return new Date(t - back * 86400000).toISOString().slice(0, 10);
}

/** 這週的新貨（這週沒有上新的就空的） */
export const merNews = (day) => MER_NEW.filter((x) => x.from === merWeekKey(day) && x.from <= day);

/** 舊貨架：基本 5 款＋已經過去的每月限定＋以前週的新貨 */
export function merOldShelf(day) {
  const wk = merWeekKey(day);
  return [...MER_TRADES, ...Object.entries(MER_MONTHLY).filter(([ym]) => ym < day.slice(0, 7)).map(([, x]) => x), ...MER_NEW.filter((x) => x.from < wk)];
}

/** 這週還能換幾款舊貨（wal.merOld＝{ w: 週, n: 換了幾款 }） */
export const merOldLeft = (wal, day) => OLD_PER_WEEK - (wal?.merOld?.w === merWeekKey(day) ? wal.merOld.n : 0);
