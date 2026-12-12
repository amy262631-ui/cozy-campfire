/**
 * 🎣 釣蝦場的 10 種蝦（2027/1/15 開；規則在 shrimpPond.js）
 *   這個檔不 import 任何東西：gathering.js（採集籃、圖鑑）和 shrimpPond.js 都會用
 */
/** cm：大小範圍；w：被不同的餌吸引的程度 { liver 雞肝, worm 紅蟲, dough 蝦粉團, bug 自己的蟲 } */
export const POND_SHRIMP = [
  { id: 'sp_thai', icon: '🦐', zh: '泰國蝦', rarity: 1, color: 0x6a8a9a, cm: [11, 18], w: { liver: 10, worm: 4, dough: 7, bug: 6 }, hint: '釣蝦場的主角，鉗子長長的' },
  { id: 'sp_river', icon: '🦐', zh: '沼蝦', rarity: 1, color: 0x8a9a7a, cm: [6, 10], w: { liver: 3, worm: 9, dough: 6, bug: 7 }, hint: '小小一隻，很會搶餌' },
  { id: 'sp_white', icon: '🦐', zh: '白蝦', rarity: 1, color: 0xe8e4d8, cm: [9, 14], w: { liver: 4, worm: 7, dough: 8, bug: 5 }, hint: '白白透透的，煮了會變紅' },
  { id: 'sp_kuruma', icon: '🦐', zh: '斑節蝦', rarity: 2, color: 0xa88a5a, cm: [12, 20], w: { liver: 3, worm: 2, dough: 5, bug: 2 }, hint: '身上一節一節的花紋' },
  { id: 'sp_bluecl', icon: '💙', zh: '藍螯蝦', rarity: 2, color: 0x4a7ad8, cm: [13, 21], w: { liver: 5, worm: 1, dough: 2, bug: 1 }, hint: '一對藍色的大鉗子，公蝦才有' },
  { id: 'sp_redcl', icon: '🦞', zh: '紅螯蝦', rarity: 2, color: 0xd8503a, cm: [10, 16], w: { liver: 2, worm: 2, dough: 5, bug: 2 }, hint: '紅色鉗子，很兇' },
  { id: 'sp_longarm', icon: '🦐', zh: '長臂公蝦', rarity: 2, color: 0x5a6a5a, cm: [14, 22], w: { liver: 4, worm: 1, dough: 2, bug: 1 }, hint: '手臂比身體還長' },
  { id: 'sp_sakura', icon: '🌸', zh: '櫻花蝦', rarity: 2, color: 0xff9ab0, cm: [3, 5], w: { liver: 0.5, worm: 4, dough: 1.5, bug: 2 }, hint: '小到要瞇著眼睛看，但真的是一隻蝦' },
  { id: 'sp_gold', icon: '✨', zh: '金色泰國蝦', rarity: 3, color: 0xf2c040, cm: [14, 22], w: { liver: 0.6, worm: 0.9, dough: 0.6, bug: 0.3 }, hint: '亮晶晶的，聽說會帶來好運' },
  { id: 'sp_giant', icon: '🦞', zh: '巨無霸泰國蝦', rarity: 3, color: 0x3a5a7a, rare: true, cm: [22, 30], w: { liver: 0.5, worm: 0.1, dough: 0.2, bug: 0.1 }, hint: '比手掌還大，拉起來竿子都彎了' },
];
