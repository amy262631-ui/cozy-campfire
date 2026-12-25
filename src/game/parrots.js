/**
 * 🦜 鸚鵡（作者 12/25 09:42「樣子可以、可以自己教、可以」；12/25 10:12「跟果樹一起開放」→ 3/15 開）。前端、伺服器共用的規則
 *   陪伴型：不產松果。第一隻 800、之後每種 600；站頭頂或肩膀；主人自己教牠說話；一天餵 3 次水果，越親學會越多句
 *   存檔：players[vid].prt = { b: { green: { xp, w: ['句子'], f: { d 日期, n 餵幾次 } } }, on 帶哪一隻, pos, q 安靜 }
 *         homes[vid].prt = [沒帶出門的，站在棲木、鳥籠上]
 *   別人看到的（pt）：[哪一種, 站哪裡, 親密等級, [句子]]
 *   ⚠️ id 存檔用，不能改；只能往後加
 */
import { isOpen } from './dailySpecial.js';

export const PARROT_FROM = '2027-03-15';
export const parrotOpen = () => isOpen({ from: PARROT_FROM });
/** fav：最愛的水果，親密度加倍 */
export const PARROTS = [
  { id: 'green', zh: '綠色小鸚鵡', fav: 'strawberry' },
  { id: 'blue', zh: '藍黃金剛鸚鵡', fav: 'wild_apple' },
  { id: 'red', zh: '紅色金剛鸚鵡', fav: 'wild_cherry' },
  { id: 'tiel', zh: '玄鳳鸚鵡', fav: 'mulberry' },
  { id: 'too', zh: '白色鳳頭鸚鵡', fav: 'wild_grape' },
];
export const PARROT_BY_ID = Object.fromEntries(PARROTS.map((x) => [x.id, x]));
export const PARROT_FIRST = 800;
export const PARROT_NEXT = 600;
export const parrotPrice = (n) => (n ? PARROT_NEXT : PARROT_FIRST);
/** auto：沒戴帽子站頭頂、戴帽子站肩膀 */
export const PARROT_POS = ['auto', 'head', 'shoulder'];
export const FEED_DAY = 3;
export const FEED_XP = 1;
export const FEED_FAV_XP = 2;
/** 熟透苦瓜的紅籽也能餵 */
export const FEED_EXTRA = ['bitter_seed'];
/** 親密等級：到幾分升一級；等級 1 能教 3 句，每升一級多 1 句，最多 8 句 */
export const LEVELS = [0, 9, 21, 39, 63, 90];
export const levelOf = (xp = 0) => LEVELS.filter((x) => xp >= x).length;
export const wordsMax = (lv) => 2 + lv;
export const WORD_LEN = 16;
/** 還沒教的時候會說的（各國語言自己翻） */
export const BASE_WORDS = ['你好！', '啾啾～', '一起玩！'];

const hash = (s) => {
  let h = 7;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
/** 多久說一句（毫秒）：越親越愛說話 */
export const talkEvery = (lv) => (80 - lv * 6) * 1000;
/** 現在輪到第幾次說話、說哪一句：大家用同一個算法，不用伺服器廣播 */
export function talkAt(id, lv, n, now = Date.now()) {
  const every = talkEvery(lv);
  const k = Math.floor((now + (hash(id) % every)) / every);
  return { k, i: n ? hash(`${id}-${k}`) % n : 0 };
}
