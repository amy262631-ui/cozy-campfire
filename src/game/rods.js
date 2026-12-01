/**
 * 🎣 釣竿收藏（作者 11/29：給愛釣魚、松果很多、不想課金的玩家）
 * 小舖「🎣 釣具」用松果買，買了永久是你的，隨時在「造型 → 🎣 釣竿」換（跟聖誕竿一樣）。
 * 外觀在 src/player/props.js 的 ROD_LOOKS。
 * 🎁 小加成（作者 11/29：那麼貴要有加成才會想存；🎣 釣魚大賽期間全部沒有；買之前卡片上寫清楚）
 *   wait：等魚上鉤的時間少幾 %　perfect：「完美拉竿」的時機寬幾 %　shiny：異色魚機率倍數
 *   不加松果收入（不然大家松果漲更快）
 */
export const ROD_SHOP = [
  { id: 'bamboo', icon: '🎋', zh: '竹釣竿', price: 500, wait: 0.05 },
  { id: 'carbon', icon: '⚪', zh: '銀灰碳纖維釣竿', price: 1500, wait: 0.1, perfect: 0.15 },
  { id: 'gold', icon: '🌟', zh: '黃金釣竿', price: 4000, wait: 0.15, perfect: 0.25 },
  { id: 'star', icon: '🌌', zh: '星河釣竿', price: 8000, wait: 0.2, perfect: 0.3, shiny: 1.3 },
];
/**
 * 🎨 月票調色款（作者 11/29：月票專屬，可以自己調色、漸層、有色盤）：兩種月票都能用松果買；黃金款、星河款的價格和加成都跟一般版一樣
 *   顏色存在 wal.rodPaint＝[頭的顏色, 尾的顏色]（數字）；畫的時候皮膚 id 寫成 'paint~RRGGBB~RRGGBB'（別人看得到同一個漸層）
 *   月票到期：買過的照樣保留（跟月票家具一樣）
 */
// 作者 11/29：3,000 的不要，改成「黃金的月票調色款」：價格、加成都跟黃金釣竿一樣（4,000），差別是能自己調色
export const PAINT_ROD = { id: 'paint', icon: '🌟', zh: '月票調色黃金釣竿', price: 4000, pass: 1, wait: 0.15, perfect: 0.25 };
/** 🌌 月票調色星河釣竿（作者 11/29：星河釣竿也出月票版、自己調顏色，價格跟一般星河一樣）：加成跟星河一樣，外觀有星星會閃、竿尖發光 */
export const PAINT_STAR = { id: 'pstar', icon: '🌌', zh: '月票調色星河釣竿', price: 8000, pass: 1, wait: 0.2, perfect: 0.3, shiny: 1.3, star: true };
export const PAINT_RODS = [PAINT_ROD, PAINT_STAR];
export const isPaintRod = (id) => id === 'paint' || id === 'pstar';
export const ROD_PALETTE = [
  0xff4d6d, 0xff8fab, 0xffb3c6, 0xff9a3c, 0xffd166, 0xfff3b0,
  0x9ee493, 0x52b788, 0x2d6a4f, 0x8ed8ff, 0x4d96ff, 0x3a0ca3,
  0xc77dff, 0x7b2cbf, 0xffffff, 0xd9d9d9, 0x6c757d, 0x1b1b1e,
];
export const PAINT_DEFAULT = [0xff8fab, 0x8ed8ff];
/** 還沒調過的時候：黃金款金色→橘、星河款深紫→粉紫 */
export const PAINT_DEFAULTS = { paint: [0xffd166, 0xff9a3c], pstar: [0x3a0ca3, 0xc77dff] };
const hex6 = (n) => (Number(n) >>> 0 & 0xffffff).toString(16).padStart(6, '0');
/** 'paint' ＋ 兩個顏色 → 畫釣竿用的皮膚 id */
export const paintSkin = (cols = PAINT_DEFAULT, id = 'paint') => `${id}~${hex6(cols[0] ?? PAINT_DEFAULT[0])}~${hex6(cols[1] ?? PAINT_DEFAULT[1])}`;
/** 皮膚 id → 兩個顏色（不是調色釣竿＝null） */
export const paintCols = (skin) => {
  const m = /^(?:paint|pstar)~([0-9a-f]{6})~([0-9a-f]{6})$/i.exec(String(skin ?? ''));
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16)] : null;
};
/** 檢查玩家傳來的顏色（0～0xffffff 的整數） */
export const okColor = (n) => Number.isInteger(n) && n >= 0 && n <= 0xffffff;
/** 🎣 釣竿等級（作者 12/1：釣竿限定魚要哪一級以上；調色款跟同價位的一般款同一級） */
export const ROD_TIER = { bamboo: 1, carbon: 2, gold: 3, paint: 3, star: 4, pstar: 4 };
export const rodTier = (id) => ROD_TIER[id] ?? 0;
/** 每一級的名字（圖鑑「要哪支竿」） */
export const ROD_TIER_NAME = ['', '🎋 竹釣竿', '⚪ 碳纖維釣竿', '🌟 黃金釣竿', '🌌 星河釣竿'];
export const ROD_SHOP_BY_ID = Object.fromEntries([...ROD_SHOP, ...PAINT_RODS].map((r) => [r.id, r]));
/** 這支調色釣竿的顏色（wal.rodPaints[id]；舊的 wal.rodPaint 是 paint 的） */
export const paintColsOf = (w, id) => w?.rodPaints?.[id] ?? (id === 'paint' ? w?.rodPaint : null) ?? PAINT_DEFAULTS[id] ?? PAINT_DEFAULT;

/** 這支釣竿的加成（沒有＝null）；contest：釣魚大賽中 → 全部沒有 */
export const rodPerk = (id, contest = false) => (contest ? null : ROD_SHOP_BY_ID[id] ?? null);
/** 卡片、確認畫面上的加成說明（給 t() 翻譯用的中文＋參數） */
export const rodPerkLines = (r) => [
  r.wait ? ['⏱️ 魚上鉤快 {n}%', { n: Math.round(r.wait * 100) }] : null,
  r.perfect ? ['🎯 完美拉竿時機寬 {n}%', { n: Math.round(r.perfect * 100) }] : null,
  r.shiny ? ['✨ 異色魚 ×{n}', { n: r.shiny }] : null,
].filter(Boolean);
