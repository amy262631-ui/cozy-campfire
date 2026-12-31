/**
 * ☕ 請新朋友喝熱可可（規則 src/game/cocoa.js、畫面 src/ui/CocoaUI.js）；index.js 只接線
 *   wal.ccOn＝第一趟還沒結束、wal.ccOff＝什麼時候離開的、wal.cc＝這一趟被誰請過 [玩家編號⋯]；第一趟結束就只留 wal.ccEnd
 */
import { COCOA_BACK, COCOA_NEAR } from '../../src/game/cocoa.js';

export function createCocoa({ io, players, dayKey, save, bump }) {
  const first = (w) => !!w?.fd && w.fd === dayKey();
  /** 1＝第一次來的這一趟，可以被請 */
  const left = (w) => (w?.ccOn ? 1 : 0);
  /** 進來時：第一趟開始／斷線回來接著算／離開太久就結束 */
  function join(w) {
    if (!w) return;
    const go = w.ccOn ? !w.ccOff || Date.now() - w.ccOff < COCOA_BACK : first(w) && !w.ccEnd;
    if (go) w.ccOn = 1;
    else if (w.ccOn) {
      delete w.ccOn;
      delete w.cc;
      w.ccEnd = 1;
    }
    delete w.ccOff;
  }
  /** 離開時（這個人已經沒有別的連線才叫） */
  function leave(w) {
    if (!w?.ccOn) return;
    w.ccOff = Date.now();
    save();
  }
  const ctx = (id) => io.sockets.sockets.get(id)?.data.handCtx?.() ?? null; // 跟牽手共用：{ player, rkey⋯ }

  function wire(socket) {
    let last = 0;
    /** 老朋友的畫面第一次看到某個新朋友時問一次：我還能不能請他（重新整理後才不會又冒出來） */
    socket.on('cocoaCan', (d = {}, ack) => {
      const me = ctx(socket.id)?.player?.vid;
      const w = players[ctx(String(d.to ?? '').slice(0, 40))?.player?.vid];
      ack?.({ ok: !!me && !!left(w) && !w.cc?.includes(me) && !left(players[me]) && !first(players[me]) });
    });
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
      if (left(players[me]) || first(players[me])) return ack?.({ ok: false, reason: 'new' });
      const w = players[him];
      if (w?.cc?.includes(me)) return ack?.({ ok: false, reason: 'again' });
      if (!left(w)) return ack?.({ ok: false, reason: 'end' });
      (w.cc ??= []).push(me);
      save();
      bump?.('cocoa');
      io.to(A.rkey).emit('cocoa', { from: socket.id, to, fn: A.player.name, tn: B.player.name});
      ack?.({ ok: true });
    });
  }
  return { wire, left, join, leave };
}
