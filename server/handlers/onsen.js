/**
 * ♨️ 溫泉谷捐贈（伺服器）。規則在 src/game/onsen.js
 *   totals.onsen = { n: 總格數, who: { vid: 捐了幾格 }, d: { k: 今天, v: { vid: 1 } }, open: 開幕那天 }
 *   玩家身上：wal.osD = { d: 哪天, n: 今天捐幾格 }
 */
import { FISH } from '../../src/fishing/fishData.js';
import { DISH_BY_ID } from '../../src/game/cooking.js';
import { BATH_MS, EGG_MAX, EGG_MS, EGG_TO, MILKS, MILK_PRICE, ONSEN_EGG, ONSEN_MILK, SALTS_OK, WARM_MS } from '../../src/game/onsen.js';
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
    return { on: true, n: Math.min(s.n, ONSEN_TOTAL), stage: onsenStage(s.n), who: Object.keys(s.who).length, today: Object.keys(today()).length, salt: s.salt?.t > Date.now() ? { k: s.salt.k, ms: s.salt.t - Date.now() } : null };
  };
  const leftOf = (w) => Math.max(0, ONSEN_CAP - (w?.osD?.d === api.dayKey() ? w.osD.n : 0));
  const mine = (vid, w) => ({ left: leftOf(w), mine: st().who[vid] ?? 0 });
  const info = (vid, w) => (onsenOn() ? { ok: true, ...view(), ...mine(vid, w), pc: w?.pc ?? 0, bk: w?.bk ?? {}, fk: w?.fk ?? {}, dish: w?.dish ?? {}, egg: w?.osEgg ? { m: w.osEgg.m, ms: Math.max(0, w.osEgg.t - Date.now()) } : null } : { ok: false, reason: 'later' });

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
      if (now >= ONSEN_STEPS.length) {
        s.open = api.dayKey();
        setTimeout(() => api.online().forEach((v) => claim(v, api.wallet(v))), 7000); // 等「蓋好了」的消息先出來
      }
      api.toAll('onsenStep', { stage: now, who: Object.keys(s.who).length });
      api.log(`[溫泉谷] ♨️ 第 ${now} 段完成（${Object.keys(s.who).length} 人、${s.n} 格）`);
    }
    send(now > was);
    api.save();
    api.bump('onsenGive');
    return { ...info(vid, w), gave: n, add, ...(k === 'furn' ? { home: api.publicHome(h) } : {}) };
  }
  // ---- ♨️ 開幕以後 ----
  const open = () => onsenOn() && onsenStage(st().n) >= ONSEN_STEPS.length;
  const near = (p, o, r) => Math.hypot(p.x - o.x, p.z - o.z) < r;
  /** 🥚 放蛋：d.m = { egg: 3, duck_egg: 1, gold_egg: 0 } */
  function eggPut(vid, w, p, d = {}) {
    if (!open() || !near(p, ONSEN_EGG, 3.2)) return { ok: false, reason: 'far' };
    if (w.osEgg) return { ok: false, reason: 'busy', ...info(vid, w) };
    const m = {};
    let n = 0;
    for (const id of Object.keys(EGG_TO)) {
      const k = Math.min(EGG_MAX - n, Math.floor(Number(d.m?.[id])) || 0, w.bk?.[id] ?? 0);
      if (k > 0) (m[id] = k), (n += k);
    }
    if (!n) return { ok: false, reason: 'none', ...info(vid, w) };
    for (const [id, k] of Object.entries(m)) (w.bk[id] -= k) > 0 || delete w.bk[id];
    w.osEgg = { m, t: Date.now() + EGG_MS };
    api.save();
    return info(vid, w);
  }
  function eggTake(vid, w, p) {
    if (!open() || !near(p, ONSEN_EGG, 3.2)) return { ok: false, reason: 'far' };
    if (!w.osEgg) return { ok: false, reason: 'none', ...info(vid, w) };
    if (w.osEgg.t > Date.now()) return { ok: false, reason: 'wait', ...info(vid, w) };
    const got = {};
    for (const [id, k] of Object.entries(w.osEgg.m)) {
      const dish = EGG_TO[id];
      if (!dish) continue;
      got[dish] = k;
      (w.dish ??= {})[dish] = (w.dish[dish] ?? 0) + k;
      (w.cooked ??= {})[dish] = (w.cooked[dish] ?? 0) + k;
    }
    delete w.osEgg;
    api.save();
    api.bump('onsenEgg');
    return { ...info(vid, w), got };
  }
  function milk(vid, w, p, sid, d = {}) {
    const k = String(d.k ?? '');
    if (!open() || !near(p, ONSEN_MILK, 4)) return { ok: false, reason: 'far' };
    if (!Object.hasOwn(MILKS, k)) return { ok: false };
    if (Date.now() - (p.milkAt ?? 0) < 2600) return { ok: false, reason: 'fast' };
    if (!((w.pc ?? 0) >= MILK_PRICE)) return { ok: false, reason: 'poor', ...info(vid, w) };
    p.milkAt = Date.now();
    w.pc -= MILK_PRICE;
    api.save();
    api.bump('onsenMilk');
    api.toRoom('onsenMilk', { id: sid, k });
    return info(vid, w);
  }
  /** 🧴 倒入浴劑：用掉自己背包裡的一瓶，大池子變色 10 分鐘，大家都看得到 */
  function salt(vid, w, p, d = {}) {
    const k = String(d.k ?? '');
    if (!open() || p.a !== 'sofa' || !SALTS_OK.has(k)) return { ok: false, reason: 'far' };
    const s = st();
    if (s.salt?.k === k && s.salt.t > Date.now()) return { ok: false, reason: 'same' }; // 已經是這一種：不浪費
    const h = api.homes[vid];
    if (!h || api.available(h, k) <= 0) return { ok: false, reason: 'none' };
    if (--h.inv[k] <= 0) delete h.inv[k];
    s.salt = { k, t: Date.now() + BATH_MS };
    api.saveHomes();
    api.save();
    api.bump('onsenSalt');
    send(true);
    return { ok: true, home: api.publicHome(h) };
  }
  /** 🎁 開湯元老：開幕前捐過的人都送稱號＋小木桶（捐多捐少一樣，一人一次）；開幕當下在線上的馬上送，其他人下次來再送 */
  function claim(vid, w) {
    if (!vid || !w || w.osGot || !open() || !st().who[vid]) return;
    w.osGot = 1;
    (w.cnt ??= {}).onsen = 1;
    api.gift(vid);
    api.save();
    api.titles(vid);
  }
  /** 🪵 木牌上的名字（照第一次捐的順序）；名字 1 分鐘整理一次 */
  let nameList = null;
  let nameAt = 0;
  function names(vid) {
    const s = st();
    if (!nameList || Date.now() - nameAt > 60e3) (nameList = Object.keys(s.who).map((v) => [v, String(api.nameOf(v)).slice(0, 16)])), (nameAt = Date.now());
    return { ok: true, list: nameList.slice(0, 1500).map((x) => x[1]), n: nameList.length, me: nameList.findIndex((x) => x[0] === vid) };
  }
  /** 離開池子：身上冒 5 分鐘熱氣（走到別的地方，新遇到的人也看得到） */
  function warm(p) {
    if (open()) p.ow = Date.now() + WARM_MS;
  }
  return { view, info, give, claim, names, eggPut, eggTake, milk, salt, warm };
}
