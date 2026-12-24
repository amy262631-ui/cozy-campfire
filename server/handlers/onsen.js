/**
 * ♨️ 溫泉谷捐贈（伺服器）。規則在 src/game/onsen.js
 *   totals.onsen = { n: 總格數, who: { vid: 捐了幾格 }, d: { k: 今天, v: { vid: 1 } }, open: 開幕那天 }
 *   玩家身上：wal.osD = { d: 哪天, n: 今天捐幾格 }
 */
import { FISH } from '../../src/fishing/fishData.js';
import { DISH_BY_ID } from '../../src/game/cooking.js';
import { ONSEN_CAP, ONSEN_STEPS, ONSEN_TOTAL, onsenOn, onsenStage, onsenWorth } from '../../src/game/onsen.js';

export function createOnsen(api) {
  const st = () => (api.totals.onsen ??= { n: 0, who: {}, d: { k: '', v: {} } });
  const today = () => {
    const s = st();
    if (s.d?.k !== api.dayKey()) s.d = { k: api.dayKey(), v: {} };
    return s.d.v;
  };
  /** 大家都一樣的（廣播用） */
  const view = () => {
    if (!onsenOn()) return { on: false };
    const s = st();
    return { on: true, n: Math.min(s.n, ONSEN_TOTAL), stage: onsenStage(s.n), who: Object.keys(s.who).length, today: Object.keys(today()).length };
  };
  const leftOf = (w) => Math.max(0, ONSEN_CAP - (w?.osD?.d === api.dayKey() ? w.osD.n : 0));
  const mine = (vid, w) => ({ left: leftOf(w), mine: st().who[vid] ?? 0 });
  const info = (vid, w) => (onsenOn() ? { ok: true, ...view(), ...mine(vid, w), pc: w?.pc ?? 0, bk: w?.bk ?? {}, fk: w?.fk ?? {}, dish: w?.dish ?? {} } : { ok: false, reason: 'later' });

  let timer = null;
  let sentAt = 0;
  /** 進度送給在溫泉谷裡的人（最多 2 秒一次，省流量） */
  function send(now = false) {
    const go = () => ((sentAt = Date.now()), (timer = null), api.toRoom('onsen', view()));
    if (now) return clearTimeout(timer), go();
    timer ??= setTimeout(go, Math.max(0, 2000 - (Date.now() - sentAt)));
  }

  /** 捐：d = { k: 'pc' | 'bk' | 'fk' | 'dish' | 'furn', id, c, n } */
  function give(vid, w, d = {}) {
    if (!onsenOn()) return { ok: false, reason: 'later' };
    const s = st();
    if (s.n >= ONSEN_TOTAL) return { ok: false, reason: 'done', ...view() };
    const k = String(d.k ?? '');
    const id = String(d.id ?? '');
    const c = Number.isInteger(d.c) ? d.c : 0;
    const want = Math.floor(Number(d.n));
    if (!(want >= 1)) return { ok: false, reason: 'bad' };
    const left = Math.min(leftOf(w), ONSEN_TOTAL - s.n);
    if (!leftOf(w)) return { ok: false, reason: 'cap', ...mine(vid, w) };
    let each = 1;
    let have = 0;
    const h = api.homes[vid];
    const bag = k === 'bk' ? w.bk : k === 'fk' ? w.fk : k === 'dish' ? w.dish : null;
    if (k === 'pc') have = w.pc ?? 0;
    else if (bag) {
      have = Object.hasOwn(bag, id) ? bag[id] : 0;
      each = onsenWorth(k, id, { fish: k === 'fk' ? FISH[id] : null, dish: k === 'dish' ? DISH_BY_ID[id] : null });
    } else if (k === 'furn' && h) {
      each = onsenWorth('furn', id, { c });
      have = each ? api.available(h, id, c) : 0;
    } else each = 0;
    if (!each) return { ok: false, reason: 'no' };
    if (!(have > 0)) return { ok: false, reason: k === 'pc' ? 'poor' : 'none' };
    // 今天剩的格數不夠放一整個：最後一個照樣收，算剩下的格數（不然剩 1～3 格永遠捐不完）
    const n = Math.min(want, have, Math.ceil(left / each));
    const add = Math.min(left, n * each);
    if (k === 'pc') w.pc -= n;
    else if (bag) (bag[id] -= n) > 0 || delete bag[id];
    else {
      h.inv[id] = (h.inv[id] ?? 0) - n;
      if (h.inv[id] <= 0) delete h.inv[id];
      if (c) (h.cinv[`${id}~${c}`] -= n) > 0 || delete h.cinv[`${id}~${c}`];
      api.saveHomes();
    }
    if (w.osD?.d !== api.dayKey()) w.osD = { d: api.dayKey(), n: 0 };
    w.osD.n += add;
    const was = onsenStage(s.n);
    s.n += add;
    s.who[vid] = (s.who[vid] ?? 0) + add;
    today()[vid] = 1;
    const now = onsenStage(s.n);
    if (now > was) {
      if (now >= ONSEN_STEPS.length) s.open = api.dayKey();
      api.toAll('onsenStep', { stage: now, who: Object.keys(s.who).length });
      api.log(`[溫泉谷] ♨️ 第 ${now} 段完成（${Object.keys(s.who).length} 人、${s.n} 格）`);
    }
    send(now > was);
    api.save();
    api.bump('onsenGive');
    return { ...info(vid, w), gave: n, add, ...(k === 'furn' ? { home: api.publicHome(h) } : {}) };
  }
  return { view, info, give };
}
