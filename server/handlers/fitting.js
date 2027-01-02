/**
 * 👒 試衣間（作者 12/23「造型改成像衣櫃，能搭配帽子、頭髮、衣服再去買」）
 *   buyLooks：試穿的整套一起買（先全部檢查過、松果夠，才一次扣；有一件不行就都不扣）
 *   wearAll ：一次換整套（上一步、全脫、我的搭配）；沒有的東西自動略過
 *   wearSet ：💾 我的搭配（6 格，作者 12/31；存在帳號上，換裝置也在）
 */
import { okC, WEAR_SETS } from '../../src/game/outfits.js';
import { kiteMine } from '../../src/game/kite.js';

export function createFitting(api) {
  const { OUTFIT_BY_ID, OUTFIT_SLOTS } = api;

  /** 一件要多少：{ o, c, price, pearl, had }，不能買就 { reason } */
  function quote(wal, vid, it) {
    const o = OUTFIT_BY_ID[String(it?.id ?? '')];
    if (!o || o.gone || o.hold) return { reason: 'unknown' };
    const c = okC(o, Math.floor(Number(it.c) || 0)) ? Math.floor(Number(it.c) || 0) : 0;
    const had = !!wal.outfits?.includes(o.id);
    if (o.fishPick && !kiteMine(c, wal.dex, wal.shiny)) return { reason: 'unknown' }; // 🪁 只能放自己釣過的魚
    if (o.src === 'fish') {
      if (!(o.price > 0) || !(api.isOpen(o) || api.isAuthor(wal, vid))) return { reason: 'later' };
      if (had && (!o.colors || api.colsOf(wal, o.id).includes(c))) return { reason: 'have' };
      return { o, c, had, price: o.price, pearl: o.pearl ?? 0 };
    }
    // 🎫 月票造型：買一次全部顏色都能換
    const p = api.passLooks().find((x) => x.id === o.id);
    if (!p) return { reason: 'notNow' };
    if (had) return { reason: 'have' };
    if (!api.hasPass(wal, vid)) return { reason: 'needPass' };
    return { o, c, had, price: p.price, pearl: 0, pass: 1 };
  }

  function buyLooks(wal, vid, items) {
    const list = [];
    for (const it of (Array.isArray(items) ? items : []).slice(0, OUTFIT_SLOTS.length)) {
      const q = quote(wal, vid, it);
      if (q.reason) return { ok: false, reason: q.reason, id: String(it?.id ?? '') };
      if (list.some((x) => x.o.slot === q.o.slot)) return { ok: false, reason: 'unknown' }; // 同一格只能一件
      list.push(q);
    }
    if (!list.length) return { ok: false, reason: 'unknown' };
    const total = list.reduce((s, q) => s + q.price, 0);
    const pearl = list.reduce((s, q) => s + q.pearl, 0);
    if (wal.pc < total) return { ok: false, reason: 'poor', pc: wal.pc };
    if (pearl && (wal.bk?.tl_pearl ?? 0) < pearl) return { ok: false, reason: 'pearl', have: wal.bk?.tl_pearl ?? 0 };
    if (pearl && (wal.bk.tl_pearl -= pearl) <= 0) delete wal.bk.tl_pearl;
    wal.pc -= total;
    wal.outfits ??= [];
    wal.wear = { ...(wal.wear ?? {}) };
    for (const { o, c, had, pass } of list) {
      if (o.colors || o.paint || o.fishPick) {
        if (!pass && !o.fishPick) wal.oc = { ...(wal.oc ?? {}), [o.id]: [...new Set([...(had ? api.colsOf(wal, o.id) : []), c])].sort((a, b) => a - b) };
        wal.wearC = { ...(wal.wearC ?? {}), [o.id]: c };
        if (!c) delete wal.wearC[o.id];
      }
      if (!had) wal.outfits.push(o.id);
      wal.wear[o.slot] = o.id;
      api.bought(o, !!pass);
    }
    return { ok: true, total, names: list.map((q) => q.o.zh), pc: wal.pc };
  }

  /** 只留自己有的（顏色也是） */
  function cleanWear(wal, d) {
    const wear = {};
    const wearC = {};
    for (const s of OUTFIT_SLOTS) {
      const o = OUTFIT_BY_ID[String(d?.wear?.[s] ?? '')];
      if (!o || o.slot !== s || !wal.outfits?.includes(o.id)) continue;
      wear[s] = o.id;
      if (o.grow) {
        if (wal.wearC?.[o.id]) wearC[o.id] = wal.wearC[o.id]; // 🪴 長到哪是伺服器算的
        continue;
      }
      const c = Math.floor(Number(d?.wearC?.[o.id]) || 0);
      if (c > 0 && okC(o, c) && (o.fishPick ? kiteMine(c, wal.dex, wal.shiny) : o.src !== 'fish' || api.colsOf(wal, o.id).includes(c))) wearC[o.id] = c;
    }
    return { wear, wearC };
  }
  function wearAll(wal, d) {
    const r = cleanWear(wal, d);
    wal.wear = r.wear;
    wal.wearC = { ...(wal.wearC ?? {}) };
    for (const id of Object.values(r.wear)) if (r.wearC[id]) wal.wearC[id] = r.wearC[id]; else delete wal.wearC[id];
    return { ok: true };
  }
  function wearSet(wal, d) {
    const i = Math.floor(Number(d?.i));
    if (!(i >= 0 && i < WEAR_SETS)) return { ok: false };
    const sets = Array.from({ length: WEAR_SETS }, (_, k) => wal.wsets?.[k] ?? null);
    if (d.del) sets[i] = null;
    else {
      const r = cleanWear(wal, { wear: wal.wear, wearC: wal.wearC });
      if (!Object.keys(r.wear).length) return { ok: false, reason: 'empty' };
      sets[i] = r;
    }
    wal.wsets = sets;
    return { ok: true, sets };
  }
  return { buyLooks, wearAll, wearSet, hasPass: api.hasPass };
}
