/**
 * 👥 大家一起做同一個表情的彩蛋（規範第 14 條：新功能放獨立檔案）
 *   12/5 作者：營火旁 3 個人一起 🙏 拜拜 → 地上浮出魔法陣（跟「3 人跳舞 → 彩虹營火」一樣的判定）
 *
 * 判定：營火廣場（forest_main）、離營火 radius 公尺內；還在做這個表情就每秒重新記一次（state 每秒送來）
 *       win 毫秒內有 need 個不同的人在做 → 整個分流的營火廣場一起看到；gap 毫秒內同一個營火只觸發一次
 * （彩虹營火還在 index.js 的 rainbowDanceTick，之後搬家時可以改用這個）
 */
export function createGroupEmote({ io, bump, ev, stat, need = 3, win = 8000, gap = 30000, ms = 30000, radius = 7, onFire }) {
  const seen = new Map(); // rkey → Map(socket.id → 最後一次看到的時間)
  const firedAt = new Map(); // rkey → 上次觸發的時間

  /** state 送來、而且玩家正在做這個表情時叫 */
  function tick(socket, player, rkey, roomId) {
    const now = Date.now();
    if ((socket.data.geAt?.[ev] ?? 0) > now - 1000) return; // 一個人每秒最多算一次
    (socket.data.geAt ??= {})[ev] = now;
    if (!rkey || roomId !== 'forest_main' || !player || Math.hypot(player.x, player.z) >= radius) return;
    const m = seen.get(rkey) ?? new Map();
    seen.set(rkey, m);
    m.set(socket.id, now);
    for (const [k, at] of m) if (now - at > win) m.delete(k);
    if (m.size >= need && now - (firedAt.get(rkey) ?? 0) > gap) {
      firedAt.set(rkey, now);
      onFire?.([...m.keys()]); // 🏅 12/7：有份的人（socket id）
      m.clear();
      io.to(rkey).emit(ev, { ms });
      if (stat) bump(stat);
    }
  }

  return { tick };
}
