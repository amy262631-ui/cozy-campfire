/**
 * 💐 門口復古花車（5/1）：路過的朋友每天可以拿走一朵野花
 *   同一台車一天一朵、一天最多拿 CART_DAY 台（不會逛一圈拿滿籃子）；主人自己不能拿，看得到今天幾位朋友拿了花
 *   規範 14：規則放這裡，index.js 只接線（位置檢查、放進採集籃、廣播）
 */
import { GATHER_ITEMS, isNight } from '../../src/game/gathering.js';

export const CART_DAY = 5;
const FLOWERS = GATHER_ITEMS.filter((x) => x.type === 'flower');

export function createFlowerCart({ dayKey, rnd = Math.random }) {
  const today = (o, key, init) => {
    const d = dayKey();
    if (o[key]?.d !== d) o[key] = { d, ...init() };
    return o[key];
  };
  /** 今天幾位朋友拿過、我拿過了沒、我今天還能拿幾朵 */
  function info(h, me, w) {
    const c = h.fc?.d === dayKey() ? h.fc.v : [];
    const n = w?.fcd?.d === dayKey() ? w.fcd.n : 0;
    return { n: c.length, took: c.includes(me), left: Math.max(0, CART_DAY - n) };
  }
  /** 拿一朵 → { err } 或 { id 哪一種花 }：常見的多、稀有的少 */
  function take(h, me, w) {
    const i = info(h, me, w);
    if (i.took) return { err: 'took' };
    if (!i.left) return { err: 'full' };
    today(h, 'fc', () => ({ v: [] })).v.push(me);
    today(w, 'fcd', () => ({ n: 0 })).n++;
    const r = rnd();
    const rarity = r < 0.7 ? 1 : r < 0.96 ? 2 : 3;
    const night = isNight();
    const pool = FLOWERS.filter((x) => x.rarity === rarity && (!x.night || night) && !x.from && !x.month && !x.months);
    return { id: (pool.length ? pool : FLOWERS)[Math.floor(rnd() * (pool.length || FLOWERS.length))].id };
  }
  return { info, take };
}
