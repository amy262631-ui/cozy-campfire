/**
 * 👥 大家一起做同一個表情的彩蛋（規範第 14 條：新功能放獨立檔案）
 *   12/5 作者：營火旁 3 個人一起 🙏 拜拜 → 地上浮出魔法陣（跟「3 人跳舞 → 彩虹營火」一樣的判定）
 *   12/24 作者「拜拜的計算動作不能太嚴苛、下個魔法陣不能延遲等待」：
 *     8 秒 → 20 秒內有 3 個人拜過就算（不用同時）、7 → 9 公尺；觸發後不用等 30 秒，再拜一次馬上又有
 *
 * 判定：營火廣場（forest_main）、離營火 radius 公尺內
 *   tick(…)      ＝ state 每次送來，還在做這個表情就每秒重新記一次
 *   tick(…, true)＝ 按了表情按鈕（動作還沒做完再按也算）
 *   觸發過的那一次拜拜不會再算第二次（要放下手、或再按一次），不然 3 個人站著就會一直觸發
 *   countGap：稱號（營火教）的次數每人 30 秒最多算 1 次，跟以前一樣，不會因為不用等就刷很快
 * （彩虹營火還在 index.js 的 rainbowDanceTick，之後搬家時可以改用這個）
 */
export function createGroupEmote({ io, bump, ev, stat, need = 3, win = 20000, gap = 2500, countGap = 30000, ms = 30000, radius = 9, onFire }) {
  const seen = new Map(); // rkey → Map(socket.id → 最後一次看到的時間)
  const firedAt = new Map(); // rkey → 上次觸發的時間

  /** state 送來、而且玩家正在做這個表情時叫；press＝剛按了按鈕 */
  function tick(socket, player, rkey, roomId, press = false) {
    const now = Date.now();
    const me = ((socket.data.ge ??= {})[ev] ??= { at: 0, used: 0, count: 0 });
    if (press) me.used = 0;
    else if (now - me.used < 2500) return void (me.used = now); // 已經算過的那一次還沒放下手
    if (!press && now - me.at < 1000) return; // 一個人每秒最多算一次
    me.at = now;
    if (!rkey || roomId !== 'forest_main' || !player || Math.hypot(player.x, player.z) >= radius) return;
    const m = seen.get(rkey) ?? new Map();
    seen.set(rkey, m);
    m.set(socket.id, now);
    for (const [k, at] of m) if (now - at > win || !io.sockets.sockets.has(k)) m.delete(k); // 太久、離線的不算
    if (m.size < need || now - (firedAt.get(rkey) ?? 0) < gap) return;
    firedAt.set(rkey, now);
    const count = [];
    for (const k of m.keys()) {
      const g = ((io.sockets.sockets.get(k).data.ge ??= {})[ev] ??= { at: 0, used: 0, count: 0 });
      g.used = now;
      if (now - g.count > countGap) (g.count = now), count.push(k);
    }
    m.clear();
    if (count.length) onFire?.(count); // 🏅 12/7：有份的人（socket id）
    io.to(rkey).emit(ev, { ms });
    if (stat) bump(stat);
  }

  return { tick };
}
