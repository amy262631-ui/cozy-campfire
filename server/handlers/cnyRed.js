/**
 * 🧧 2027 新春紅包（伺服器）。規則和數字在 src/game/cnyRed.js
 * 存檔：wal.hb = { d: { 日期: 拿幾顆 }, b: { d: 日期, n: 今天跟幾位拜年 }, w: [拜過年的好友 vid], lot: { k, lv } }
 */
import { HB_DAYS, hbRoll, BAI, GOD_DAY, LOTS, LOT_BIG, LOT_MS } from '../../src/game/cnyRed.js';

export function createCnyRed(api) {
  const rec = (w) => (w.hb ??= {});
  const baiToday = (w) => (w?.hb?.b?.d === api.dayKey() ? w.hb.b.n : 0);

  function info(wal) {
    const day = api.dayKey();
    const i = HB_DAYS.indexOf(day);
    if (!wal) return { ok: false };
    return {
      ok: true,
      on: i >= 0,
      i,
      got: HB_DAYS.map((d) => wal.hb?.d?.[d] ?? null),
      left: Math.max(0, BAI.day - baiToday(wal)),
      who: (wal.hb?.w ?? []).map(api.homeId),
      god: day === GOD_DAY,
      lot: wal.hb?.lot ?? null,
    };
  }

  /** ① 打開今天的壓歲錢 */
  function open(wal, vid) {
    const day = api.dayKey();
    if (!wal || !vid || !HB_DAYS.includes(day)) return { ok: false, reason: 'later' };
    const h = rec(wal);
    h.d ??= {};
    if (h.d[day]) return { ...info(wal), ok: false, reason: 'have' };
    const gain = (h.d[day] = hbRoll(day));
    api.giveTo(vid, gain, 'cny');
    api.bump('hbOpen');
    return { ...info(wal), gain };
  }

  /** ③ 跟好友拜年 */
  function bai(me, to, net) {
    const day = api.dayKey();
    const [a, b] = [api.players[me], api.players[to]];
    if (!HB_DAYS.includes(day)) return { ok: false, reason: 'later' };
    if (!a || !b || me === to || !api.isFriend(me, to)) return { ok: false, reason: 'notFriend' };
    if (a.hb?.w?.includes(to) || b.hb?.w?.includes(me)) return { ok: false, reason: 'again' };
    if (net && b.nk === net) return { ok: false, reason: 'net' };
    if (baiToday(a) >= BAI.day) return { ok: false, reason: 'full' };
    if (baiToday(b) >= BAI.day) return { ok: false, reason: 'full2' };
    for (const [w, other] of [[a, to], [b, me]]) {
      const h = rec(w);
      h.b = { d: day, n: baiToday(w) + 1 };
      (h.w ??= []).push(other);
    }
    api.giveTo(me, BAI.gain, 'cny');
    api.giveTo(to, BAI.gain, 'cny');
    api.dm(me, to, '🧧 新年快樂！恭喜發財 🙇');
    for (const s of api.socketsOf(to)) s.emit('cnyBai', { name: api.nameOf(me), gain: BAI.gain });
    api.bump('hbBai');
    return { ...info(a), gain: BAI.gain };
  }

  /** ④ 初五抽好運籤 */
  function lot(wal, near) {
    if (!wal || api.dayKey() !== GOD_DAY) return { ok: false, reason: 'later' };
    if (!near) return { ok: false, reason: 'far' };
    if (wal.hb?.lot) return { ok: false, reason: 'have' };
    const x = LOTS[Math.floor(Math.random() * LOTS.length)];
    const lv = Math.random() < LOT_BIG ? 2 : 1;
    rec(wal).lot = { k: x.k, lv };
    wal.buff = { k: x.k, lv, until: Date.now() + LOT_MS, d: 'lot' };
    api.save();
    api.bump('hbLot');
    return { ...info(wal), buff: wal.buff };
  }

  return { info, open, bai, lot, god: () => api.dayKey() === GOD_DAY };
}
