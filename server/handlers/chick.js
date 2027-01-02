/** 🐣 彩蛋節的小雞（規則 src/game/chick.js）；index.js 只接線 */
import { CK_GROW, CK_NAME, CK_WEAR, ckFood } from '../../src/game/chick.js';
import { egAgo } from '../../src/game/eggFest.js';

export function createChick({ io, players, homes, newHome, saveJson, dayKey, homeId, publicHome, clean, bump }) {
  /** 有參加、孵出來了、還沒領 → 送一隻（在線的人每 10 秒看一次；當晚不在的下次進來就有） */
  function tick() {
    if (egAgo() < 0) return;
    for (const s of io.sockets.sockets.values()) {
      const vid = s.data.vid;
      const w = vid && players[vid];
      if (!w?.eg?.j) continue;
      delete w.eg.j;
      const h = (homes[vid] ??= newHome());
      if (h.ck) continue;
      h.ck = { nm: '', n: 0, d: '', w: '' };
      saveJson('homes.json', homes), saveJson('players.json', players);
      bump('chickGot');
      for (const q of io.sockets.sockets.values()) if (q.data.vid === vid) q.emit('chickGot', { home: publicHome(h) });
    }
  }
  const view = (h) => (h.ck ? { nm: h.ck.nm, n: h.ck.n, w: h.ck.w, fed: h.ck.d === dayKey() } : undefined);

  /** getCtx() → { player, wal, rkey, roomId } */
  function wire(socket, getCtx) {
    const me = () => {
      const c = getCtx();
      const h = c.player?.vid && c.wal ? homes[c.player.vid] : null;
      return h?.ck ? { ...c, h, ck: h.ck } : null;
    };
    const done = (c, ack, more) => {
      saveJson('homes.json', homes);
      io.to(`home:${c.player.vid}`).emit('homeUpdate', { owner: homeId(c.player.vid), home: publicHome(c.h) });
      ack?.({ ok: true, home: publicHome(c.h), ...more });
    };
    socket.on('chickFeed', (_d, ack) => {
      const c = me();
      if (!c) return ack?.({ ok: false });
      if (c.ck.d === dayKey()) return ack?.({ ok: false, reason: 'fed' });
      const f = ckFood(c.wal.bk);
      if (!f) return ack?.({ ok: false, reason: 'food' });
      if (--c.wal.bk[f.id] <= 0) delete c.wal.bk[f.id];
      c.ck.d = dayKey();
      c.ck.n++;
      saveJson('players.json', players);
      bump('chickFeed');
      done(c, ack, { basket: c.wal.bk, food: f.id });
    });
    socket.on('chickName', (d = {}, ack) => {
      const c = me();
      if (!c) return ack?.({ ok: false });
      c.ck.nm = clean(String(d?.nm ?? '')).slice(0, CK_NAME);
      done(c, ack);
    });
    socket.on('chickWear', (d = {}, ack) => {
      const c = me();
      if (!c || c.ck.w || c.ck.n < CK_GROW || !CK_WEAR.some((x) => x.id === d?.w)) return ack?.({ ok: false });
      c.ck.w = d.w;
      bump(`chick_${d.w}`);
      done(c, ack);
    });
    // 🫶 抱起來、放下：只有主人、在自己家裡；同屋的人看得到
    socket.on('chickHold', (d = {}) => {
      const c = me();
      if (!c || c.roomId !== 'home' || c.rkey !== `home:${c.player.vid}`) return;
      socket.to(c.rkey).emit('chickHold', { id: socket.id, on: !!d?.on });
    });
  }
  return { tick, wire, view };
}
