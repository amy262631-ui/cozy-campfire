/**
 * 🐙 湖中間的章魚壺（2027/1/8 開；規則在 src/game/octopus.js）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   每一區（分流）的湖畔一份：c.op = [{ next（幾點會有章魚，0＝現在就有）, sp（住了哪一種）, lock: { sid, tok, until, t0 } }]
 *   tick()                       每 5 秒：時間到的壺住進章魚、拉太久的放開；有變化就廣播 'octoPots'
 *   view(c)                      { on, pots: [0 空的／1 有章魚／2 有人在拉] }
 *   start(c, sid, p, i)          → { err } 或 { tok, sp, beat, need, fast }（伺服器先決定是哪一種，前端照牠的節奏拉）
 *   end(c, wal, vid, sid, d)     d：{ tok, ok, ink, pf（全部完美） } → { err } 或 { caught, id, count, first, gain, ink }
 *   drop(sid)                    斷線、離開湖畔：放開正在拉的壺
 *
 *   🦑 夜釣（12/12 作者「魷魚 透抽 小管（夜釣）想要增加變化」）：晚上湖面冒出幾團集魚燈光 c.sq = [{ k, x, z, exp, left }]
 *   sqStart(c, sid, p)           船在燈光裡 → { tok, sp, dist, power, every }（同一團好幾艘船可以一起釣）
 *   sqEnd(c, wal, vid, sid, d)   d：{ tok, ok, ink } → 跟章魚一樣
 */
import { octoOpen, octoPick, octoMinSec, sqPick, sqSpot, sqMax, sqMinSec, SQ_R, SQ_LIFE, SQ_EVERY, SQ_FISH, SQUID_BY_ID, OCTO_POTS, OCTO_NEAR, OCTO_BACK, OCTO_INK_BACK, OCTO_LOCK, OCTO_BY_ID, octoSpeed } from '../../src/game/octopus.js';
import { AQUA_FIRST_GAIN } from '../../src/game/aquatic.js';
import { isNight } from '../../src/game/gathering.js';

/** 🦑 現在能夜釣嗎（1/8 起的晚上；測試開關 OCTO_TEST＝一直是晚上） */
export const squidOn = (now = new Date()) => octoOpen(now) && (process.env.OCTO_TEST === '1' || isNight(now));

export function createOctopus({ channels, io, key, players, saveJson, discover, giveTo }) {
  const ROOM = 'lake_dock';
  let seq = 0;
  const lakeN = (c) => c.rooms.get(ROOM)?.players.size ?? 0;
  const pots = (c) => (c.op ??= OCTO_POTS.map((_, i) => ({ next: Date.now() + i * 20000, sp: null, lock: null }))); // 一開始錯開一點
  const sqLock = new Map(); // sid → { tok, t0, sp, k }
  const view = (c) => ({ on: octoOpen(), pots: pots(c).map((o) => (o.lock ? 2 : o.sp ? 1 : 0)), night: squidOn(), sq: (c.sq ?? []).map((x) => [x.k, x.x, x.z]) });
  const send = (c) => io.to(key(c.ch, ROOM)).emit('octoPots', view(c));
  const later = ([a, b], n) => Date.now() + ((a + Math.random() * (b - a)) * 1000) / octoSpeed(n);

  function tick() {
    if (!octoOpen()) return;
    const now = Date.now();
    const night = squidOn();
    for (const c of channels.values()) {
      const n = lakeN(c);
      if (!n && !c.op) continue; // 沒人來過的分流不用建
      let changed = false;
      // 🦑 集魚燈光：晚上、湖畔有人才冒；過期的散掉
      const sq = (c.sq ??= []);
      if ((!night || !n) && sq.length) (c.sq = []), (c.sqNext = 0), (changed = true);
      else if (night && n) {
        const keep = sq.filter((x) => x.exp > now && x.left > 0);
        if (keep.length !== sq.length) (c.sq = keep), (changed = true);
        if (!c.sqNext) c.sqNext = now + 4000 + Math.random() * 8000;
        else if (c.sq.length < sqMax(n) && now >= c.sqNext) {
          const p = sqSpot(c.sq);
          if (p) {
            c.sq.push({ k: ++seq, ...p, exp: now + (SQ_LIFE[0] + Math.random() * (SQ_LIFE[1] - SQ_LIFE[0])) * 1000, left: SQ_FISH[0] + Math.floor(Math.random() * (SQ_FISH[1] - SQ_FISH[0] + 1)) });
            changed = true;
          }
          c.sqNext = later(SQ_EVERY, n);
        }
      }
      for (const o of pots(c)) {
        if (o.lock && o.lock.until < now) (o.lock = null), (changed = true);
        if (!o.sp && n && now >= o.next) (o.sp = octoPick(n).id), (changed = true);
      }
      if (changed && n) send(c);
    }
  }

  function start(c, sid, p, i) {
    if (!octoOpen()) return { err: 'soon' };
    const o = pots(c)[i];
    const at = OCTO_POTS[i];
    if (!o || !at) return { err: 'gone' };
    if (!(Math.hypot(p.x - at.x, p.z - at.z) <= OCTO_NEAR + 1.5)) return { err: 'far' }; // 還沒送過位置（NaN）也算太遠
    if (o.lock && o.lock.sid !== sid) return { err: 'busy' };
    if (!o.sp) return { err: 'empty' };
    for (const q of pots(c)) if (q.lock?.sid === sid) q.lock = null; // 一次只拉一個
    o.lock = { sid, tok: ++seq, until: Date.now() + OCTO_LOCK * 1000, t0: Date.now() };
    send(c);
    const sp = OCTO_BY_ID[o.sp];
    return { tok: o.lock.tok, i, sp: sp.id, beat: sp.beat, need: sp.need, fast: sp.fast ?? 0 };
  }

  function end(c, wal, vid, sid, d = {}) {
    const i = pots(c).findIndex((o) => o.lock?.sid === sid && o.lock.tok === Number(d.tok));
    if (i < 0) return { err: 'gone' };
    const o = pots(c)[i];
    const sp = OCTO_BY_ID[o.sp];
    const sec = (Date.now() - o.lock.t0) / 1000;
    o.lock = null;
    const n = lakeN(c);
    if (d.ink) {
      // 噴墨跑掉：這個壺空了，過一陣子才有新的
      o.sp = null;
      o.next = later(OCTO_INK_BACK, n);
      send(c);
      return { caught: false, ink: true, id: sp.id };
    }
    if (!d.ok || sec < octoMinSec(sp)) {
      send(c); // 縮回壺裡：章魚還在，可以再拉
      return { caught: false, id: sp.id };
    }
    o.sp = null;
    o.next = later(OCTO_BACK, n);
    send(c);
    const first = discover(wal, sp.id); // 先記圖鑑再放進籃子（順序反了第一次就不算）
    wal.bk ??= {};
    wal.bk[sp.id] = (wal.bk[sp.id] ?? 0) + 1;
    let gain = 0;
    if (first) {
      gain = AQUA_FIRST_GAIN[sp.rarity] ?? 2;
      giveTo(vid, gain, 'aqua');
    }
    saveJson('players.json', players);
    return { caught: true, id: sp.id, count: wal.bk[sp.id], first, gain };
  }

  function sqStart(c, sid, p) {
    if (!squidOn()) return { err: 'day' };
    const x = (c.sq ?? []).find((o) => o.left > 0 && Math.hypot(p.x - o.x, p.z - o.z) <= SQ_R + 1.5);
    if (!x) return { err: 'far' };
    const sp = sqPick(lakeN(c));
    const tok = ++seq;
    sqLock.set(sid, { tok, t0: Date.now(), sp: sp.id, k: x.k });
    return { tok, sp: sp.id, dist: sp.dist, power: sp.power, every: sp.every };
  }

  function sqEnd(c, wal, vid, sid, d = {}) {
    const L = sqLock.get(sid);
    if (!L || L.tok !== Number(d.tok)) return { err: 'gone' };
    sqLock.delete(sid);
    const sp = SQUID_BY_ID[L.sp];
    const sec = (Date.now() - L.t0) / 1000;
    if (d.ink) return { caught: false, ink: true, id: sp.id };
    if (!d.ok || sec < sqMinSec(sp) || sec > 180) return { caught: false, id: sp.id };
    const x = (c.sq ?? []).find((o) => o.k === L.k);
    if (x && --x.left <= 0) (c.sq = c.sq.filter((o) => o !== x)), send(c); // 這團釣完了：燈光散掉
    const first = discover(wal, sp.id);
    wal.bk ??= {};
    wal.bk[sp.id] = (wal.bk[sp.id] ?? 0) + 1;
    let gain = 0;
    if (first) {
      gain = AQUA_FIRST_GAIN[sp.rarity] ?? 2;
      giveTo(vid, gain, 'aqua');
    }
    saveJson('players.json', players);
    return { caught: true, id: sp.id, count: wal.bk[sp.id], first, gain };
  }

  function drop(c, sid) {
    sqLock.delete(sid);
    if (!c?.op) return;
    let changed = false;
    for (const o of c.op) if (o.lock?.sid === sid) (o.lock = null), (changed = true);
    if (changed) send(c);
  }

  return { tick, view, start, end, drop, sqStart, sqEnd };
}
