/**
 * 🕸️ 蜘蛛小窩（規則 src/game/spiders.js；作者 12/30；2/22 開）
 *   規範 14：新功能放這裡；index.js 只接線（扣籃子、存檔、通知同一頂帳篷的人）
 *   act(h, wal, d) → { err } 或 { ok, nest, grew }
 *     d = { i: 小窩的號碼（it.n）, a: 'put'（id, sh, nm）｜'feed'（id 拿哪一種蟲餵）｜'name'（nm）｜'out' }
 */
import { isSpider, isSpiderFood, NEST_MAX, NEST_NAME, WEB_PAT, webLevel } from '../../src/game/spiders.js';
import { GATHER_BY_ID } from '../../src/game/gathering.js';
import { lampOpen } from '../../src/game/lampBugs.js';
import { cleanNameText } from '../../src/game/nameRules.js';

const PATS = ['heart', 'star', 'moon', 'flower', 'fish'];
const name = (s) => cleanNameText(s).slice(0, NEST_NAME);

export function spiderNestAct(h, wal, d, today, rand = Math.random) {
  if (!lampOpen()) return { err: 'later' };
  const i = Math.floor(Number(d.i));
  if (!(i >= 0 && i < Math.min(NEST_MAX, h.inv?.spider_nest ?? 0))) return { err: 'slot' };
  const list = [...(h.spN ?? [])];
  while (list.length <= i) list.push(null);
  const cur = list[i];
  wal.bk ??= {};
  const has = (id) => wal.bk[id] > 0;
  const back = () => cur && (wal.bk[cur.id] = (wal.bk[cur.id] ?? 0) + 1);
  const use = (id) => --wal.bk[id] <= 0 && delete wal.bk[id];
  let grew = 0;
  if (d.a === 'put') {
    const id = String(d.id ?? '');
    if (!isSpider(id) || !has(id)) return { err: 'none' };
    use(id);
    back();
    list[i] = { id, ...(d.sh === true && wal.bugS?.[id] > 0 ? { sh: 1 } : {}), ...(name(d.nm) ? { nm: name(d.nm) } : {}), n: 0, d: '' };
  } else if (!cur) return { err: 'empty' };
  else if (d.a === 'feed') {
    const id = String(d.id ?? '');
    if (cur.d === today) return { err: 'full' };
    if (!isSpiderFood(GATHER_BY_ID[id]) || !has(id)) return { err: 'none' };
    use(id);
    const n = cur.n + 1;
    grew = webLevel(n) - webLevel(cur.n);
    list[i] = { ...cur, n, d: today, ...(n >= WEB_PAT && !cur.p ? { p: PATS[Math.floor(rand() * PATS.length)] } : {}) };
  } else if (d.a === 'name') {
    const { nm: _old, ...rest } = cur;
    list[i] = name(d.nm) ? { ...rest, nm: name(d.nm) } : rest;
  } else if (d.a === 'out') {
    back();
    list[i] = null;
  } else return { err: 'bad' };
  while (list.length && !list.at(-1)) list.pop();
  h.spN = list;
  return { ok: true, nest: list[i] ?? null, grew };
}
