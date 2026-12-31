/**
 * ☕ 請新朋友喝熱可可（規則 src/game/cocoa.js、畫面 src/ui/CocoaUI.js）；index.js 只接線
 *   wal.cc＝第一天被誰請過 [玩家編號⋯]；只有第一天（wal.fd＝今天）能被請，過了就不用管
 */
import { COCOA_MAX, COCOA_NEAR } from '../../src/game/cocoa.js';

export function createCocoa({ io, players, dayKey, save, bump }) {
  const isNew = (w) => !!w?.fd && w.fd === dayKey();
  /** 還能被請幾次（0＝不是今天剛來的、或喝飽了） */
  const left = (w) => (isNew(w) ? Math.max(0, COCOA_MAX - (w.cc?.length ?? 0)) : 0);
  const ctx = (id) => io.sockets.sockets.get(id)?.data.handCtx?.() ?? null; // 跟牽手共用：{ player, rkey⋯ }

  function wire(socket) {
    let last = 0;
    socket.on('cocoaGive', (d = {}, ack) => {
      const to = String(d.to ?? '').slice(0, 40);
      const A = ctx(socket.id);
      const B = ctx(to);
      const now = Date.now();
      if (now - last < 1200) return ack?.({ ok: false, reason: 'tooFast' });
      last = now;
      const me = A?.player?.vid;
      const him = B?.player?.vid;
      if (!me || !him || me === him || !A.rkey || A.rkey !== B.rkey) return ack?.({ ok: false, reason: 'gone' });
      if (Math.hypot(A.player.x - B.player.x, A.player.z - B.player.z) > COCOA_NEAR + 2) return ack?.({ ok: false, reason: 'far' }); // 多 2 公尺：對方正在走
      if (isNew(players[me])) return ack?.({ ok: false, reason: 'new' });
      const w = players[him];
      if (w?.cc?.includes(me)) return ack?.({ ok: false, reason: 'again' });
      if (!left(w)) return ack?.({ ok: false, reason: 'full' });
      (w.cc ??= []).push(me);
      save();
      bump?.('cocoa');
      io.to(A.rkey).emit('cocoa', { from: socket.id, to, fn: A.player.name, tn: B.player.name, left: left(w) });
      ack?.({ ok: true });
    });
  }
  return { wire, left };
}
