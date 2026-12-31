/**
 * 🚲🚙 載人跨區不掉人（作者 12/31 09:37「開車或腳踏車在跨區域，有機率人員掉下車」）；index.js 只接線
 *   原本只有車主換區的那一下、而且看得到乘客才叫人：車主連過兩區，乘客還在載入第一區 → 沒人叫他 → 5 秒後下車
 *   現在伺服器記「誰坐誰的車」，車主到新的區、乘客到了、乘客說看不到車主，都再對一次，不同區就再叫一次
 */
const KEEP = 15000; // 乘客每 5 秒會說一次坐誰的車，超過這麼久沒說＝下車了

export function createRideCarry({ io }) {
  const on = new Map(); // 乘客 socket.id → { of 車主, at }
  const ctx = (id) => io.sockets.sockets.get(id)?.data.handCtx?.() ?? null; // 跟牽手共用：{ player, rkey, roomId, zone }

  function check(rider, again) {
    const r = on.get(rider);
    if (!r) return;
    if (Date.now() - r.at > KEEP) return void on.delete(rider);
    const a = ctx(rider);
    const b = ctx(r.of);
    if (!a?.rkey || !b?.rkey || (a.rkey === b.rkey && !again) || a.roomId !== 'campground' || b.roomId !== 'campground') return;
    io.sockets.sockets.get(rider).emit('pillionCarry', { from: r.of, zone: b.zone, how: null });
  }
  return {
    /** 乘客說：我坐在 of 的車上 */
    say(id, of) {
      if (id === of) return;
      on.set(id, { of, at: Date.now() });
      check(id);
    },
    /** 有人到了新的一區（車主或乘客） */
    moved(id) {
      const mine = on.get(id);
      if (mine) mine.at = Date.now();
      check(id);
      for (const [r, x] of on) if (x.of === id) (x.at = Math.max(x.at, Date.now() - KEEP + 9000)), check(r, true); // 同一區也說：乘客可能還排著要去別區
    },
    left: (id) => on.delete(id),
  };
}
