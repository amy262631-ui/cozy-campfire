/**
 * 🧧 撒松果：謝謝金主、這週最大方的人（作者 12/7「可以喔」：常撒松果的玩家要被看見）
 *   規則和稱號在 src/game/redpack.js；index.js 只接線（規範 14）
 *
 *   done(pack, vids)      搶完：記下這包有誰搶到（3 分鐘內可以按謝謝）
 *   thank(socket, player, { id }, ack)
 *                         搶到的人按「💌 謝謝」：每包每人 1 次；撒的人 2.5 秒內收到的謝謝合成一則通知（'rpThanks'）
 *                         撒的人累積收到幾次謝謝 → wal.rp.ty（撒松果視窗顯示）
 *   week()                這週（最近 7 天）撒最多的 5 個人的名字（從 totals.rpLog 算，1 分鐘快取；不列作者）
 */
import { RP_WEEK_N } from '../../src/game/redpack.js';

const KEEP_MS = 3 * 60000;
const BATCH_MS = 2500;

export function createRpThanks({ io, players, totals, saveJson, socketsOf, isAuthorVid = () => false }) {
  const recent = new Map(); // pack.id → { vid, got: Set(vid), done: Set(vid), at }
  const batch = new Map(); // 撒的人 vid → { names: [], t }

  function done(pack, vids) {
    const now = Date.now();
    for (const [k, r] of recent) if (now - r.at > KEEP_MS) recent.delete(k);
    if (vids.length) recent.set(pack.id, { vid: pack.vid, got: new Set(vids), done: new Set(), at: now });
  }

  function flush(vid) {
    const b = batch.get(vid);
    batch.delete(vid);
    if (!b?.names.length) return;
    for (const s of socketsOf(vid)) s.emit('rpThanks', { names: b.names.slice(0, 5), n: b.names.length });
  }

  function thank(socket, player, data = {}, ack) {
    const r = recent.get(String(data.id ?? ''));
    const vid = player?.vid;
    if (!r || !vid || Date.now() - r.at > KEEP_MS) return ack?.({ ok: false, reason: 'late' });
    if (!r.got.has(vid)) return ack?.({ ok: false, reason: 'noGot' });
    if (r.done.has(vid)) return ack?.({ ok: true, again: true });
    r.done.add(vid);
    const w = players[r.vid];
    if (w?.rp) {
      w.rp.ty = (w.rp.ty ?? 0) + 1;
      saveJson('players.json', players);
    }
    const b = batch.get(r.vid) ?? { names: [], t: 0 };
    b.names.push(String(player.name ?? '').slice(0, 20));
    if (!b.t) b.t = setTimeout(() => flush(r.vid), BATCH_MS);
    batch.set(r.vid, b);
    ack?.({ ok: true });
  }

  let cache = null;
  function week() {
    const now = Date.now();
    if (cache && now - cache.at < 60000) return cache.list;
    const sum = new Map(); // vid → { n, name }
    for (const x of totals.rpLog ?? []) {
      if (now - x.at > 7 * 86400e3 || !(x.given > 0) || !x.by || isAuthorVid(x.by)) continue; // 作者 12/7：不列作者
      const s = sum.get(x.by) ?? { n: 0, name: x.name };
      s.n += x.given;
      s.name = x.name ?? s.name; // 用最後一次的名字（改過名也跟著）
      sum.set(x.by, s);
    }
    const list = [...sum.values()].sort((a, b) => b.n - a.n).slice(0, RP_WEEK_N).map((s) => String(s.name ?? '').slice(0, 20));
    cache = { at: now, list };
    return list;
  }

  return { done, thank, week };
}
