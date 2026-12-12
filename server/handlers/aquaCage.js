/**
 * 🪤 水底籠子（12/11；規則在 src/game/aquatic.js）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   錢包：wal.cg = { own: 1（買過）, list: [{ s: 放籠點, at: 放下去的時間, b: 餌 }] }
 *   info(wal)                    { own, slots, list: [{ s, at, b, readyAt }], now, price }
 *   buy(wal)                     → 錯誤代碼或 null（扣 CAGE_PRICE 松果；呼叫端負責 award／扣款）
 *   put(wal, s, bait)            → 錯誤代碼或 null（從採集籃／保冷箱拿一個餌）
 *   take(wal, vid, s)            → { err } 或 { got: [id...], first: [{ id, gain }] }（放進採集籃）
 */
import { CAGE_SPOTS, CAGE_SLOTS, CAGE_SLOTS_PASS, CAGE_MIN, CAGE_PRICE, BAIT_BY_ID, cageCatch, AQUA_FIRST_GAIN, AQUA_BY_ID, aquaOpen } from '../../src/game/aquatic.js';
import { canMake, takeMaterials } from '../../src/game/materials.js';

export function createAquaCage({ players, saveJson, discover, passTier, isAuthorW, giveTo }) {
  const slotsOf = (wal, vid) => (passTier(wal) || isAuthorW(wal, vid) ? CAGE_SLOTS_PASS : CAGE_SLOTS);
  const cgOf = (wal) => (wal.cg ??= { own: 0, list: [] });
  const CAGE_MS = (Number(process.env.CAGE_TEST_SEC) || CAGE_MIN * 60) * 1000; // 本機測試：CAGE_TEST_SEC=5（Render 不要設）
  const readyAt = (c) => c.at + CAGE_MS;

  function info(wal, vid) {
    const cg = cgOf(wal);
    return { ok: true, open: aquaOpen(), own: !!cg.own, slots: slotsOf(wal, vid), price: CAGE_PRICE, now: Date.now(), list: cg.list.map((c) => ({ s: c.s, at: c.at, b: c.b, readyAt: readyAt(c) })) };
  }

  function buy(wal) {
    if (!aquaOpen()) return 'later';
    const cg = cgOf(wal);
    if (cg.own) return 'owned';
    if ((wal.pc ?? 0) < CAGE_PRICE) return 'poor';
    wal.pc -= CAGE_PRICE;
    cg.own = 1;
    saveJson('players.json', players);
    return null;
  }

  /** 有沒有這種餌（不拿） */
  const hasBait = (wal, b) => (b.fish ? Object.values(wal.fk ?? {}).reduce((a, n) => a + n, 0) >= b.fish : canMake(wal.bk ?? {}, [b.need]));

  function put(wal, vid, s, bait) {
    if (!aquaOpen()) return 'later';
    const cg = cgOf(wal);
    if (!cg.own) return 'noCage';
    if (!CAGE_SPOTS[s]) return 'bad';
    if (cg.list.some((c) => c.s === s)) return 'taken';
    if (cg.list.length >= slotsOf(wal, vid)) return 'full';
    const b = BAIT_BY_ID[bait];
    if (!b) return 'bad';
    if (!hasBait(wal, b)) return 'noBait';
    if (b.fish) {
      // 從最多的那種魚拿一條
      const k = Object.keys(wal.fk).sort((a, c) => wal.fk[c] - wal.fk[a])[0];
      wal.fk[k]--;
      if (!wal.fk[k]) delete wal.fk[k];
    } else takeMaterials((wal.bk ??= {}), [b.need]);
    cg.list.push({ s, at: Date.now(), b: b.id });
    saveJson('players.json', players);
    return null;
  }

  function take(wal, vid, s) {
    const cg = cgOf(wal);
    const c = cg.list.find((x) => x.s === s);
    if (!c) return { err: 'none' };
    if (Date.now() < readyAt(c)) return { err: 'notYet', readyAt: readyAt(c) };
    cg.list = cg.list.filter((x) => x !== c);
    const got = cageCatch(c.b);
    wal.bk ??= {};
    const first = [];
    for (const id of got) {
      const isNew = discover(wal, id); // 先記圖鑑再放進籃子（順序反了，gdex 還沒建的人第一次不算）
      wal.bk[id] = (wal.bk[id] ?? 0) + 1;
      if (isNew) {
        const gain = AQUA_FIRST_GAIN[AQUA_BY_ID[id]?.rarity] ?? 2;
        first.push({ id, gain });
        giveTo(vid, gain, 'aqua');
      }
    }
    saveJson('players.json', players);
    return { got, first };
  }

  return { info, buy, put, take, slotsOf };
}
