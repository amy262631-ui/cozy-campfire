/**
 * 🗺️ 每週藏寶圖（規則在 src/game/treasureMap.js）；index.js 只接線
 *   存在玩家身上：wal.tm = { w: 上次挖到是第幾週, s: 手上幾片, h: 哪一週換過提示 }、wal.cnt.tm＝一共挖到幾次
 */
import { tmOpen, tmWeek, tmSpot, tmPickable, TM_NEED, TM_R, TM_HINT } from '../../src/game/treasureMap.js';
import { canMake, takeMaterials } from '../../src/game/materials.js';

export function createTreasureMap({ dayKey }) {
  const view = (w) => {
    const wk = tmWeek(dayKey());
    return { ok: true, w: wk, done: w.tm?.w === wk, s: w.tm?.s ?? 0, n: w.cnt?.tm ?? 0, hint: w.tm?.h === wk };
  };
  function hint(w) {
    if (!tmOpen()) return { err: 'later' };
    const wk = tmWeek(dayKey());
    if (w.tm?.h === wk) return {};
    if (!canMake((w.bk ??= {}), TM_HINT)) return { err: 'need' };
    takeMaterials(w.bk, TM_HINT);
    (w.tm ??= {}).h = wk;
    return {};
  }
  function dig(w, p, room) {
    if (!tmOpen()) return { err: 'later' };
    const wk = tmWeek(dayKey());
    const q = tmSpot(wk);
    if (w.tm?.w === wk) return { err: 'done' };
    if (room !== q.room || !(Math.hypot(p.x - q.x, p.z - q.z) <= TM_R + 2)) return { err: 'far' };
    w.tm ??= {};
    w.tm.w = wk;
    w.tm.s = (w.tm.s ?? 0) + 1;
    w.cnt ??= {};
    w.cnt.tm = (w.cnt.tm ?? 0) + 1;
    return {};
  }
  /** 用 4 片選一件；f＝目錄資料、room＝還放得下嗎 */
  function pick(w, f, room) {
    if (!((w.tm?.s ?? 0) >= TM_NEED)) return { err: 'need' };
    if (!tmPickable(f)) return { err: 'unknown' };
    if (!room) return { err: 'tooMany' };
    w.tm.s -= TM_NEED;
    return {};
  }
  return { view, hint, dig, pick };
}
