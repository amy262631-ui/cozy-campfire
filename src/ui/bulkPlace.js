import { CATALOG_BY_ID, stackAt, canAddTo, roomFor, gridOf, hasLoft, LOFT_Z, loftRows } from '../game/furnitureCatalog.js';

/**
 * 🖌️📋 12/13 一次放很多件（BuildStamp 連續畫、BuildBulk 複製貼上共用）
 *   伺服器那邊用 homeEdit 'setFloor' 整間一次檢查（跟一鍵布置、復原同一條路），這裡先照同樣的規則算一遍：
 *   放不下的格子畫紅色、送出去的時候跳過，伺服器就不會整包退回
 */

/** 背包裡這件（這個顏色）還有幾個沒擺出來（跟 BuildStamp 的算法一樣） */
export function leftOf(home, i, c = 0) {
  const items = home?.items ?? [];
  if (c) return (home?.cinv?.[`${i}~${c}`] ?? 0) - items.filter((x) => x.i === i && x.c === c).length;
  const colored = Object.entries(home?.cinv ?? {}).reduce((a, [k, n]) => (k.startsWith(`${i}~`) ? a + n : a), 0);
  return (home?.inv?.[i] ?? 0) - colored - items.filter((x) => x.i === i && !x.c).length;
}

const cellOk = (home, x, z) => {
  const g = gridOf(home);
  return Number.isInteger(x) && Number.isInteger(z) && x >= 0 && x < g && ((z >= 0 && z < g) || (hasLoft(home) && z >= LOFT_Z && z < LOFT_Z + loftRows(g)));
};

/**
 * 照順序一件一件試放：adds＝[{ i, c, r, x, z }]
 * 回傳 { items（放得下的都加進去以後整間的樣子）, marks（每一件 ok 不 ok，給影子上色）, placed, need（背包不夠的：{ 'id~c': 差幾件 }） }
 */
export function simulate(home, adds) {
  const items = (home?.items ?? []).map((it) => ({ ...it }));
  const used = new Map();
  const need = {};
  const marks = [];
  let placed = 0;
  for (const a of adds) {
    const key = `${a.i}~${a.c ?? 0}`;
    const stack = stackAt(items, a.x, a.z);
    const f = CATALOG_BY_ID[a.i];
    const sameWall = f?.kind === 'wall' && stack.some((o) => CATALOG_BY_ID[o.i]?.kind === 'wall' && (o.r ?? 0) === (a.r ?? 0));
    let ok = !!f && cellOk(home, a.x, a.z) && !sameWall && canAddTo(stack, a.i) && roomFor({ ...home, items }, a.i);
    if (ok && (used.get(key) ?? 0) >= leftOf(home, a.i, a.c ?? 0)) {
      ok = false;
      need[key] = (need[key] ?? 0) + 1; // 位置放得下，只是背包不夠
    }
    marks.push({ ...a, ok });
    if (!ok) continue;
    used.set(key, (used.get(key) ?? 0) + 1);
    const it = { i: a.i, x: a.x, z: a.z, r: a.r ?? 0, l: stack.length };
    if (a.c) it.c = a.c;
    items.push(it);
    placed++;
  }
  return { items, marks, placed, need };
}

/** 兩格之間經過的格子（拖太快也不會漏格） */
export function cellsBetween(a, b) {
  const out = [];
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.z - a.z));
  for (let k = 1; k <= n; k++) out.push({ x: Math.round(a.x + ((b.x - a.x) * k) / n), z: Math.round(a.z + ((b.z - a.z) * k) / n) });
  return out;
}
