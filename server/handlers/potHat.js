/** 🪴 會長大的盆栽帽（5/1；規則 src/game/potHat.js）：每分鐘長一點、開花後換種子。存檔 wal.pot＝{ m 戴了幾分鐘, k 哪種花 } */
import { POT_ID, POT_STEP, potCode } from '../../src/game/potHat.js';
import { GATHER_ITEMS } from '../../src/game/gathering.js';

const FLOWERS = GATHER_ITEMS.filter((x) => x.type === 'flower');
const MAX = POT_STEP.at(-1);

export function createPotHat({ rnd = Math.random } = {}) {
  const put = (w) => {
    const c = potCode(w.pot);
    w.wearC = { ...(w.wearC ?? {}), [POT_ID]: c };
    if (!c) delete w.wearC[POT_ID];
    return c;
  };
  /** 戴著過了一分鐘 → 換階段了回傳新的第幾色，不然 null */
  function minute(w) {
    if (w.wear?.head !== POT_ID) return null;
    w.pot ??= { m: 0, k: Math.floor(rnd() * 3) };
    if (w.pot.m >= MAX) return null;
    const was = potCode(w.pot);
    w.pot.m++;
    const c = put(w);
    return c === was ? null : c;
  }
  /** 換種子：開花了才能換，用掉 1 朵野花（最常見、最多的那種） */
  function swap(w) {
    if (!w.outfits?.includes(POT_ID)) return { err: 'none' };
    if ((w.pot?.m ?? 0) < MAX) return { err: 'grow' };
    const f = FLOWERS.filter((x) => (w.bk?.[x.id] ?? 0) > 0).sort((a, b) => a.rarity - b.rarity || w.bk[b.id] - w.bk[a.id])[0];
    if (!f) return { err: 'flower' };
    if (--w.bk[f.id] <= 0) delete w.bk[f.id];
    const was = w.pot.k;
    w.pot = { m: 0, k: (was + 1 + Math.floor(rnd() * 2)) % 3 }; // 這次開不一樣的花
    put(w);
    return { used: f.id };
  }
  return { minute, swap, view: (w) => (w?.outfits?.includes(POT_ID) ? { m: w.pot?.m ?? 0 } : undefined) };
}
