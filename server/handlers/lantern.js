/**
 * 🏮 2027 元宵花燈（伺服器）。規則在 src/game/lantern.js
 * 存檔：wal.lan = { d: 日期, ok: 今天猜對幾題, t: { 哪一盞: 1 對／0 錯 }, got: 1 今天拿過湯圓 }；h.lanN = { d, n }（今天幾個人來猜）
 */
import { LAN_BY_ID, LAN_MAX, LAN_NEED, LAN_DISH, LAN_PUB, riddleFor, lanOn, skyOn, isLantern, SKY, WISHES } from '../../src/game/lantern.js';
import { canMake, takeMaterials } from '../../src/game/materials.js';
import { normYard } from '../../src/game/yardCatalog.js';

export function createLantern(api) {
  const rec = (w) => (w.lan?.d === api.dayKey() ? w.lan : (w.lan = { d: api.dayKey(), ok: 0, t: {} }));
  const skyAt = new Map();
  let sky = 0;
  const info = (wal) => {
    const day = api.dayKey();
    const r = wal?.lan?.d === day ? wal.lan : { ok: 0, t: {} };
    return { ok: true, on: lanOn(day), n: r.ok, got: !!r.got, sky: skyOn(), skyN: sky };
  };
  /** 做一盞：不佔格子，還有空位就直接掛出來 */
  function craft(wal, vid, id) {
    const x = Object.hasOwn(LAN_BY_ID, id) ? LAN_BY_ID[id] : null;
    const h = api.homes[vid];
    if (!wal || !x || !lanOn(api.dayKey())) return { ok: false, reason: 'later' };
    if (!h?.tent) return { ok: false, reason: 'noTent' };
    h.yard = normYard(h.yard ?? { own: [], on: null, sm: [] });
    if (h.yard.own.includes(id)) return { ok: false, reason: 'have' };
    if (!canMake((wal.bk ??= {}), x.need)) return { ok: false, reason: 'need' };
    takeMaterials(wal.bk, x.need);
    h.yard.own.push(id);
    const hung = h.yard.dc.filter(isLantern).length < LAN_MAX;
    if (hung) h.yard.dc.push(id);
    api.save();
    api.bump('lanMake');
    return { ok: true, hung, basket: wal.bk, home: api.publicHome(h) };
  }
  /** 這一盞掛在誰家（公用的回 'pub'）；沒掛就 null */
  const spotOf = (d) => {
    const hid = String(d?.hid ?? '');
    const id = String(d?.id ?? '');
    if (hid === 'pub') return /^[0-9]$/.test(id) && Number(id) < LAN_PUB ? { key: `pub|${id}` } : null;
    const v = api.vidOf(hid);
    const h = v && api.homes[v];
    return h?.plot && isLantern(id) && normYard(h.yard)?.dc.includes(id) ? { key: `${hid}|${id}`, v, h } : null;
  };
  function ask(wal, vid, d) {
    const day = api.dayKey();
    const s = spotOf(d);
    if (!wal || !vid || !s) return { ok: false };
    const n = s.h?.lanN?.d === day ? s.h.lanN.n : 0;
    if (s.v === vid) return { ok: true, own: true, n };
    if (!lanOn(day)) return { ok: true, off: true };
    const r = rec(wal);
    return { ok: true, ...info(wal), did: r.t[s.key] ?? null, ...riddleFor(vid, s.key, day) };
  }
  function answer(wal, vid, d) {
    const day = api.dayKey();
    const s = spotOf(d);
    if (!wal || !vid || !s || s.v === vid || !lanOn(day)) return { ok: false };
    const r = rec(wal);
    if (r.t[s.key] != null) return { ok: false, reason: 'did' };
    const right = Number(d.k) === 1;
    r.t[s.key] = right ? 1 : 0;
    if (right) r.ok++;
    let gift = null;
    if (r.ok >= LAN_NEED && !r.got) {
      r.got = 1;
      wal.dish ??= {};
      wal.dish[LAN_DISH] = (wal.dish[LAN_DISH] ?? 0) + 1;
      gift = LAN_DISH;
      api.bump('lanSoup');
    }
    if (s.h) s.h.lanN = { d: day, n: (s.h.lanN?.d === day ? s.h.lanN.n : 0) + 1 };
    api.save();
    api.bump('lanAns');
    return { ...info(wal), right, gift, dishes: gift ? wal.dish : undefined };
  }
  /** 放一盞天燈：回傳要給大家看的內容 */
  function release(vid, p, k) {
    if (!vid || !p || !skyOn()) return { ok: false, reason: 'later' };
    if (!Number.isInteger(k) || !WISHES[k]) return { ok: false };
    if (Date.now() - (skyAt.get(vid) ?? 0) < SKY.gap) return { ok: false, reason: 'tooFast' };
    skyAt.set(vid, Date.now());
    sky++;
    api.bump('lanSky');
    return { ok: true, n: sky, show: { x: p.x, z: p.z, k, name: p.name, n: sky } };
  }
  return { info, craft, ask, answer, release };
}
