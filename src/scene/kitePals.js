/**
 * 🪁 旁邊（6 公尺內）有人也在放風箏 → 兩隻繞在一起追（最近的那一位）。每 0.5 秒看一次，沒人放就什麼都不做
 */
const NEAR = 6;
export function initKitePals({ me, others }) {
  let wait = 0;
  let clock = 0;
  return (dt) => {
    clock += dt;
    for (const f of live) if (f.kitePal) f.kitePal.t = clock;
    if ((wait -= dt) > 0) return;
    wait = 0.5;
    const L = [me(), ...others()].filter((p) => p.fox?.kite?.out && p.at);
    for (const f of live) if (!L.some((p) => p.fox === f)) (f.kitePal = null), live.delete(f);
    for (const p of L) {
      live.add(p.fox);
      let best = null;
      let bd = NEAR;
      for (const q of L) {
        if (q === p) continue;
        const d = Math.hypot(q.at.x - p.at.x, q.at.z - p.at.z);
        if (d < bd) (bd = d), (best = q);
      }
      // 誰先誰後：用位置比，兩邊算出來一樣
      p.fox.kitePal = best ? { at: best.at, t: clock, first: p.at.x + p.at.z * 0.01 < best.at.x + best.at.z * 0.01 } : null;
    }
  };
}
const live = new Set();
