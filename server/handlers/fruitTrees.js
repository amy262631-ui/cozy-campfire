/**
 * 🌳 搖樹掉水果＋木桶果樹（規則在 src/game/fruitTrees.js）
 *   規範 14：新功能放這裡；index.js 只接線（位置檢查、第一次收錄的松果、廣播在 index.js）
 */
import { FRUIT_SPOTS, FRUIT_BY_ID, SHAKE_R, SEED_CHANCE, SEED_FIRST, SEED_SURE, BUG_CHANCE, SLEEPY_BUG, GROW_MS, REFRUIT_MS, TUB_WATER_MAX, TUB_WATER_MS, TUB_YIELD, tubStage, fruitOpen } from '../../src/game/fruitTrees.js';

export function createFruitTrees({ dayKey }) {
  const today = (w) => {
    const d = dayKey();
    w.ft ??= { ms: 0 };
    if (w.ft.d !== d) (w.ft.d = d), (w.ft.s = []);
    return w.ft;
  };
  /** 今天搖過哪幾種、有哪些種子 */
  const view = (w) => ({ done: w.ft?.d === dayKey() ? (w.ft.s ?? []) : [], seeds: w.seeds ?? {} });

  /** 搖第 i 棵 → { err } 或 { tree, n, seed, bug } */
  function shake(w, p, i) {
    const tr = FRUIT_SPOTS[i];
    if (!fruitOpen() || !tr) return { err: 'later' };
    if (!(Math.hypot(p.x - tr.x, p.z - tr.z) <= SHAKE_R + 2)) return { err: 'far' };
    const f = today(w);
    if (f.s.includes(tr.k)) return { err: 'done' };
    f.s.push(tr.k);
    f.ms = (f.ms ?? 0) + 1;
    const seed = Math.random() < SEED_CHANCE || f.ms >= (f.got ? SEED_SURE : SEED_FIRST);
    if (seed) {
      f.ms = 0;
      f.got = 1;
      w.seeds ??= {};
      w.seeds[tr.id] = (w.seeds[tr.id] ?? 0) + 1;
    }
    return { tree: tr, n: 2 + Math.floor(Math.random() * 2), seed, bug: !seed && Math.random() < BUG_CHANCE ? SLEEPY_BUG : null };
  }

  /** 木桶果樹給大家看的樣子：[哪一種, 階段] */
  const tubView = (h) => (h?.ft?.k ? [h.ft.k, tubStage(h.ft)] : null);
  const tubInfo = (h, me, mine, w) => {
    const ft = h?.ft?.k ? h.ft : null;
    return { ok: true, mine, k: ft?.k ?? null, st: tubStage(ft), left: ft ? Math.max(0, ft.rd - Date.now()) : 0, grown: !!ft?.g, w: ft?.w?.length ?? 0, iw: !!ft?.w?.includes(me), seeds: mine ? (w?.seeds ?? {}) : undefined };
  };
  /** 種下去（換一種也走這裡：原本那棵會收起來） */
  function plant(h, w, k) {
    if (!fruitOpen() || !FRUIT_BY_ID[k]) return { err: 'later' };
    if (h.ft?.k === k) return { err: 'same' };
    if (!(w.seeds?.[k] > 0)) return { err: 'none' };
    if (--w.seeds[k] <= 0) delete w.seeds[k];
    h.ft = { k, rd: Date.now() + GROW_MS, w: [], g: 0 };
    return {};
  }
  function water(h, me) {
    const ft = h?.ft;
    if (!ft?.k) return { err: 'empty' };
    if (ft.rd <= Date.now()) return { err: 'ready' };
    ft.w ??= [];
    if (ft.w.includes(me)) return { err: 'done' };
    if (ft.w.length >= TUB_WATER_MAX) return { err: 'full' };
    ft.w.push(me);
    ft.rd -= ft.g ? TUB_WATER_MS.fruit : TUB_WATER_MS.grow;
    return { k: ft.k, hours: (ft.g ? TUB_WATER_MS.fruit : TUB_WATER_MS.grow) / 3600e3 };
  }
  function harvest(h) {
    const ft = h?.ft;
    if (!ft?.k) return { err: 'empty' };
    if (ft.rd > Date.now()) return { err: 'notYet' };
    const n = TUB_YIELD + (ft.w?.length ? 1 : 0);
    h.ft = { k: ft.k, rd: Date.now() + REFRUIT_MS, w: [], g: 1 };
    return { tree: FRUIT_BY_ID[ft.k], n };
  }
  return { view, shake, tubView, tubInfo, plant, water, harvest };
}
