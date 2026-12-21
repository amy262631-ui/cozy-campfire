/**
 * 🦀 12/19 海鮮的去處（作者：水母、海岸邊生物抓多了沒地方用 → 選 1～5 都做，12/20 凌晨 4 點上線）
 *   1 🧺 竹篩曬盤（帳篷裡的家具，跟醃缸一樣）：蝦、蟹 → 蝦米；蜆、牡蠣 → 干貝（4 小時），煮新料理
 *   2 🪼 水母夜光燈：手作（3 隻水母），crafting.js
 *   3 🌊 晚上在湖畔放生水母 → 湖面多一顆會飄的小光點，同分流大家都看得到，天亮消失（一晚最多 GLOW_MAX 顆）
 *   4 🦐 蜆仔、溪蝦這類 ★1～★2 → 蝦粉團（釣蝦場用 5 次），fishCraft 的 sdough
 *   5 🧺 熊老闆「海鮮箱」：每週一次，交任意 10 樣海鮮 → 第一次送 🦀 螃蟹浮球網架，之後送魚餌
 *   前後端共用（伺服器也讀）
 */
export const DRY_MS = 4 * 60 * 60 * 1000;
export const DRY_CAP = 6; // 一個曬盤放幾樣
export const DRY_TRAYS_MAX = 3;
export const dryCap = (h) => DRY_CAP * Math.min(DRY_TRAYS_MAX, h?.inv?.dry_tray ?? 0);
/** 什麼曬成什麼 */
export const DRY_OUT = { shrimp: 'dried_shrimp', crab: 'dried_shrimp', clam: 'dried_scallop', oyster: 'dried_scallop', pondshrimp: 'dried_shrimp' }; // 🦐 12/21 釣蝦場的蝦也能曬
const okSea = (m, id) => m && !m.rare && (m.rarity ?? 1) <= 2 && id !== 'tl_pearl';
/** 採集籃裡能曬的：[[id, 個數]]，最多的先放 */
export const dryable = (bk, materialOf) =>
  Object.entries(bk ?? {})
    .filter(([id, n]) => n > 0 && DRY_OUT[materialOf(id)?.type] && okSea(materialOf(id), id))
    .sort((a, b) => b[1] - a[1]);
/** 曬好的、還在曬的（list：[[放進去的時間, 會變成什麼]]） */
export function dryState(list = [], now = Date.now()) {
  const ready = list.filter(([t]) => now - t >= DRY_MS).map(([, out]) => out);
  const wait = list.filter(([t]) => now - t < DRY_MS).map(([t]) => DRY_MS - (now - t)).sort((a, b) => a - b);
  return { ready, wait };
}

// ---- 3 🌊 放生水母 ----
export const GLOW_MAX = 30;
export const JELLY_GLOW = { aq_peachjelly: 0xff9ccc, aq_starjelly: 0x8fd4ff, aq_aurorajelly: 0x7dffc8 };

// ---- 4 🦐 蜆蝦做蝦粉團 ----
export const SDOUGH_TYPES = ['clam', 'shrimp'];
export const sdoughable = (bk, materialOf) =>
  Object.entries(bk ?? {})
    .filter(([id, n]) => n > 0 && SDOUGH_TYPES.includes(materialOf(id)?.type) && okSea(materialOf(id), id))
    .sort((a, b) => b[1] - a[1]);

// ---- 5 🧺 熊老闆海鮮箱 ----
export const SEABOX_N = 10;
export const SEABOX_TYPES = ['clam', 'shrimp', 'crab', 'oyster', 'pondshrimp', 'octo', 'squid']; // 🐙 12/21 作者：釣蝦場的蝦、章魚、小管也收（★1～★2）
export const SEABOX_FURN = 'mer_crabnet';
export const seaBoxItems = (bk, materialOf) =>
  Object.entries(bk ?? {})
    .filter(([id, n]) => n > 0 && SEABOX_TYPES.includes(materialOf(id)?.type) && okSea(materialOf(id), id))
    .sort((a, b) => b[1] - a[1]);
/** 從 list（[[id, n]]）拿走 k 個，回傳真的拿了幾個 */
export function takeFrom(bk, list, k) {
  let left = k;
  for (const [id] of list) {
    if (left <= 0) break;
    const take = Math.min(left, bk[id] ?? 0);
    bk[id] -= take;
    if (!bk[id]) delete bk[id];
    left -= take;
  }
  return k - left;
}
