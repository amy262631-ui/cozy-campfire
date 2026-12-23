/**
 * 🛍️ 週末市集（伺服器）。規則和數字在 src/game/market.js
 * 存檔（homes.json 每頂帳篷）：
 *   h.mk = { k: 哪一場（週五日期）, n: 這場上架幾次, it: [{ id, i, c, p, by }] }　上架時就從背包拿走，收攤或市集結束放回背包
 *   h.mkPay = [{ i, c, g, n, at }]　不在線上時賣掉的，下次上線領
 *   h.mkBy = [{ i, n }]　買來的手作是誰做的（印章）
 */
import { marketAt, priceCap, isHandmade, netOfSale, STALL_MAX, STALL_WEEK, LIST_FEE, MARKET_MIN_DAYS } from '../../src/game/market.js';
import { CATALOG_BY_ID, ownMax } from '../../src/game/furnitureCatalog.js';

const BY_MAX = 80;
export function createMarket(api) {
  let seq = Date.now() % 1e9;
  const save = () => (api.saveHomes(), api.savePlayers());
  const inv = (h, i, c, n) => {
    h.inv[i] = (h.inv[i] ?? 0) + n;
    if (h.inv[i] <= 0) delete h.inv[i];
    if (!c) return;
    const k = `${i}~${c}`;
    h.cinv ??= {};
    h.cinv[k] = (h.cinv[k] ?? 0) + n;
    if (h.cinv[k] <= 0) delete h.cinv[k];
  };
  const giveBack = (h, x) => {
    inv(h, x.i, x.c, 1);
    if (x.by) (h.mkBy ??= []).push({ i: x.i, n: x.by });
  };
  /** 上一場剩下的放回背包；市集沒開也收攤 */
  function settle(h, now = marketAt()) {
    if (!h?.mk || (now.open && h.mk.k === now.key)) return false;
    for (const x of h.mk.it) giveBack(h, x);
    delete h.mk;
    return true;
  }
  /** 每分鐘看一次：市集結束就全部收回 */
  function tick() {
    const now = marketAt();
    let n = 0;
    for (const h of Object.values(api.homes)) if (h?.mk && settle(h, now)) n++;
    if (n) api.saveHomes(), console.log(`[市集] 收攤 ${n} 攤，沒賣掉的放回背包`);
  }
  const mine = (vid) => {
    const h = api.homes[vid];
    const now = marketAt();
    if (h && settle(h, now)) api.saveHomes();
    // 印章比東西還多（丟掉、送人了）：把多的舊印章拿掉
    if (h?.mkBy?.length) {
      const left = {};
      h.mkBy = h.mkBy.reverse().filter((x) => (left[x.i] = (left[x.i] ?? h.inv?.[x.i] ?? 0) - 1) >= 0).reverse();
      if (!h.mkBy.length) delete h.mkBy;
    }
    return {
      ok: true,
      open: now.open,
      key: now.key,
      left: now.open ? Math.max(0, now.end - Date.now()) : 0,
      tent: !!h?.tent,
      it: h?.mk?.it ?? [],
      n: h?.mk?.n ?? 0,
      pay: h?.mkPay ?? [],
      by: h?.mkBy ?? [],
    };
  };
  /** 營地畫面用：這頂帳篷的攤位擺了什麼 */
  function shelf(h) {
    const now = marketAt();
    return now.open && h?.mk?.k === now.key && h.mk.it.length ? h.mk.it.map((x) => [x.i, x.c]) : undefined;
  }
  const okPlayer = (vid, acc) => {
    const w = api.players[vid];
    if (!w || !api.homes[vid]?.tent) return 'noTent';
    if (!acc) return 'account';
    if (api.walletAge(w) < MARKET_MIN_DAYS) return 'young';
    return null;
  };

  /** 上架一件 */
  function put(vid, acc, d = {}) {
    const now = marketAt();
    if (!now.open) return { ok: false, reason: 'closed' };
    const bad = okPlayer(vid, acc);
    if (bad) return { ok: false, reason: bad };
    const h = api.homes[vid];
    const w = api.players[vid];
    settle(h, now);
    const i = String(d.i ?? '');
    const c = Number.isInteger(d.c) ? d.c : 0;
    const p = Number(d.p);
    const cap = Object.hasOwn(CATALOG_BY_ID, i) ? priceCap(i, c) : 0;
    if (!cap) return { ok: false, reason: 'no' };
    if (!Number.isInteger(p) || p < 1 || p > cap) return { ok: false, reason: 'price' };
    if (api.available(h, i, c) <= 0) return { ok: false, reason: 'none' };
    if ((h.mk?.it.length ?? 0) >= STALL_MAX) return { ok: false, reason: 'full' };
    if ((h.mk?.n ?? 0) >= STALL_WEEK) return { ok: false, reason: 'week' };
    if (w.pc < LIST_FEE) return { ok: false, reason: 'poor' };
    // 手作：自己做的先賣（印章是自己）；只剩買來的，就保留原本做的人
    let by = '';
    if (isHandmade(i)) {
      const got = (h.mkBy ??= []).filter((x) => x.i === i).length;
      if (got && (h.inv[i] ?? 0) <= got) {
        const k = h.mkBy.findIndex((x) => x.i === i);
        by = h.mkBy[k].n;
        h.mkBy.splice(k, 1);
      }
    }
    inv(h, i, c, -1);
    h.mk ??= { k: now.key, n: 0, it: [] };
    h.mk.n++;
    h.mk.it.push({ id: ++seq, i, c, p, ...(by ? { by } : {}) });
    w.pc -= LIST_FEE;
    api.wallet(vid, -LIST_FEE);
    save();
    api.bump('mkPut');
    return { ...mine(vid), home: api.publicHome(h) };
  }
  /** 自己收回一件（上架費不退） */
  function take(vid, id) {
    const h = api.homes[vid];
    const k = h?.mk?.it.findIndex((x) => x.id === Number(id)) ?? -1;
    if (k < 0) return { ok: false, reason: 'gone' };
    giveBack(h, h.mk.it.splice(k, 1)[0]);
    api.saveHomes();
    return { ...mine(vid), home: api.publicHome(h) };
  }
  /** 現在有哪些攤（給「逛市集」的清單）；自己的不列 */
  function list(vid) {
    const now = marketAt();
    const out = []; // 一次最多給 20 攤（每次順序不同），手機不用一口氣畫幾百張小圖
    if (now.open)
      for (const [v, h] of Object.entries(api.homes)) {
        if (v === vid || !h?.plot || h.mk?.k !== now.key || !h.mk.it.length) continue;
        out.push({ hid: api.homeId(v), name: h.name ?? '', z: h.plot.z, n: h.plot.n, it: h.mk.it.map((x) => [x.i, x.c]) });
      }
    // 每次順序不一樣，大家都有機會被看到
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return { ...mine(vid), list: out.slice(0, 20), total: out.length };
  }
  /** 看某一攤 */
  function look(hid) {
    const v = api.vidOf(hid);
    const h = v && api.homes[v];
    const now = marketAt();
    if (!h || !now.open || h.mk?.k !== now.key) return { ok: true, name: h?.name ?? '', it: [] };
    return { ok: true, name: h.name ?? '', it: h.mk.it.map((x) => ({ id: x.id, i: x.i, c: x.c, p: x.p, by: isHandmade(x.i) ? x.by || h.name || '' : '' })) };
  }
  function buy(vid, acc, net, d = {}) {
    const now = marketAt();
    if (!now.open) return { ok: false, reason: 'closed' };
    const v = api.vidOf(String(d.hid ?? ''));
    const h = v && api.homes[v];
    if (!h || h.mk?.k !== now.key) return { ok: false, reason: 'gone' };
    if (v === vid) return { ok: false, reason: 'self' };
    const bad = okPlayer(vid, acc);
    if (bad) return { ok: false, reason: bad };
    if (net && (api.players[v]?.nk === net || api.liveNets(v).includes(net))) return { ok: false, reason: 'net' };
    const k = h.mk.it.findIndex((x) => x.id === Number(d.id));
    const x = h.mk.it[k];
    if (!x) return { ok: false, reason: 'gone' };
    if (x.p !== Number(d.p)) return { ok: false, reason: 'changed' };
    const w = api.players[vid];
    const mh = api.homes[vid];
    if (w.pc < x.p) return { ok: false, reason: 'poor' };
    if ((mh.inv[x.i] ?? 0) >= ownMax(mh, CATALOG_BY_ID[x.i])) return { ok: false, reason: 'max' };
    h.mk.it.splice(k, 1);
    w.pc -= x.p;
    api.wallet(vid, -x.p);
    inv(mh, x.i, x.c, 1);
    const by = isHandmade(x.i) ? x.by || h.name || '' : '';
    if (by) {
      (mh.mkBy ??= []).push({ i: x.i, n: by });
      if (mh.mkBy.length > BY_MAX) mh.mkBy.shift();
    }
    const g = netOfSale(x.p);
    // 🏅 稱號：賣出幾件、手作幾件（不在線上也算）
    const cnt = (api.players[v].cnt ??= {});
    cnt.mkS = (cnt.mkS ?? 0) + 1;
    if (isHandmade(x.i) && !x.by) cnt.mkH = (cnt.mkH ?? 0) + 1;
    const who = api.nameOf(vid);
    const on = api.socketsOf(v);
    if (on.length) {
      api.giveTo(v, g, 'market');
      api.titles(v);
      for (const s of on) s.emit('mkSold', { i: x.i, c: x.c, g, name: who });
    } else {
      (h.mkPay ??= []).push({ i: x.i, c: x.c, g, n: who, at: Date.now() });
    }
    save();
    api.bump('mkBuy');
    console.log(`[市集] ${who} 跟 ${api.nameOf(v)} 買 ${CATALOG_BY_ID[x.i].zh} ${x.p}`);
    return { ok: true, i: x.i, by, home: api.publicHome(mh) };
  }
  /** 領不在線上時賣掉的 */
  function claim(vid) {
    const h = api.homes[vid];
    if (!h?.mkPay?.length) return { ok: false };
    const sum = h.mkPay.reduce((a, x) => a + x.g, 0);
    delete h.mkPay;
    api.saveHomes();
    api.giveTo(vid, sum, 'market');
    return { ok: true, sum };
  }
  return { mine, shelf, put, take, list, look, buy, claim, tick };
}
