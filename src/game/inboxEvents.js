/**
 * 📬 我的信箱裡的「大活動開始了」（12/27 作者同意：只收大活動，每天、每週固定的不收，不然每天都亮）
 *   加新活動：在 BIG 加一行就好（從 from 那天 0 點出現，過了 to 就不見）；緣日、穿搭比賽照日期自己算
 *   12/28 作者「信箱能有活動提醒」：go＝右邊有「去」按鈕，帶他走過去（main.js goNy 的 kind）；raw＝標題照寫，不加「開始了！」
 */
import { tzFmt } from './tzFmt.js';
import { ENNICHI_DATES, isLongEnn } from './ennichiDates.js';
import { CT_FIRST } from './contest.js';

const BIG = [
  { id: 'xgift26', from: '2026-12-26', to: '2026-12-27', icon: '🎁', zh: '聖誕交換禮物', sub: '早上 10 點到晚上 10 點，任務在「📒 任務 → 🎉 假日」' },
  { id: 'nyhat27', from: '2026-12-30', to: '2027-01-03', icon: '🎀', zh: '2027 彈簧髮箍免費領', sub: '在營火旁的心願大樹下，1/3 前都可以領', go: 'nytree', raw: true },
  { id: 'nywish27', from: '2026-12-31', to: '2027-01-03', icon: '🎋', zh: '掛新年願望，送迷你煙火筒', sub: '到祈福處寫一張繪馬，會變成金邊的', go: 'nywish', raw: true },
  { id: 'ny27', from: '2026-12-31', to: '2027-01-01', icon: '🎆', zh: '跨年煙火', sub: '12/31 晚上 11 點、1/1 凌晨 0 點，營火旁一起看' },
  { id: 'cny27', from: '2027-02-05', to: '2027-02-11', icon: '🧧', zh: '新春紅包＋新春緣日', sub: '每天有壓歲錢，緣日每晚 6 點開' },
  { id: 'lan27', from: '2027-02-12', to: '2027-02-20', icon: '🏮', zh: '元宵花燈', sub: '做花燈、猜燈謎，2/20 晚上 8 點放天燈' },
  { id: 'eg27', from: '2027-03-26', to: '2027-03-28', icon: '🥚', zh: '彩蛋節', sub: '畫彩蛋藏起來給別人找，也找找別人藏的', go: 'egg' },
  { id: 'sq27', from: '2027-04-02', to: '2027-04-05', icon: '🐿️', zh: '松鼠搗蛋', sub: '松鼠偷了營地的東西，大家一起找回來' },
];

/** 今天看得到的大活動：[{ id, at, icon, zh, sub }]（at＝那天台北 0 點，排順序用） */
export function bigEvents(now = new Date()) {
  const day = tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
  const out = BIG.filter((e) => day >= e.from && day <= e.to);
  for (const d of ENNICHI_DATES) if (!isLongEnn(d) && d.includes(day)) out.push({ id: `enn${d[0]}`, from: d[0], icon: '🏮', zh: '營地緣日', sub: '今晚 6 點到 12 點，撈金魚、射的、抽籤、小吃' });
  const [ym, dd] = [day.slice(0, 7), Number(day.slice(8))];
  if (ym >= CT_FIRST && dd <= 7) out.push({ id: `ctA${ym}`, from: `${ym}-01`, icon: '👗', zh: '穿搭比賽報名', sub: '到營火廣場的舞台拍照報名，7 號截止', go: 'stage' });
  if (ym >= CT_FIRST && dd >= 8 && dd <= 11) out.push({ id: `ctV${ym}`, from: `${ym}-08`, icon: '🗳️', zh: '穿搭比賽投票', sub: '到營火廣場的舞台投票，11 號截止', go: 'stage' });
  return out.map((e) => ({ id: e.id, at: Date.parse(`${e.from}T00:00:00+08:00`), icon: e.icon, zh: e.zh, sub: e.sub, go: e.go, raw: e.raw }));
}
