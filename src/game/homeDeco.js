import * as THREE from 'three';

/**
 * 🎨 屋裡的地板、牆壁（作者 12/2）：基本顏色免費換；花色用松果買，買了永久
 *   只改「屋裡看到的」（外面看到的帳篷還是「🎨 花色」那一套）。伺服器 server/index.js homeEdit op 'fl'／'wl' 照這裡的 id、price
 *   ''＝照帳篷花色原本的樣子。id 只能往後加
 *   花色（作者 12/2）：🌰 松果 或 🧺 採集的東西（need）二選一（作者 12/2：材料多一些沒關係，本來東西沒地方去 → 150 🌰 ≈ 2～3 輪採集、300 🌰 ≈ 4 輪）；有 tint 的花色買了之後可以從 DECO_COLORS 8 色免費換顏色
 */
export const FLOOR_OPTS = [
  { id: '', icon: '🪵', zh: '原本的', color: null },
  { id: 'f_light', icon: '🟫', zh: '淺色木頭', color: 0xc49a6c, planks: true },
  { id: 'f_dark', icon: '🟤', zh: '深色木頭', color: 0x5e4030, planks: true },
  { id: 'f_cream', icon: '🤍', zh: '奶油白', color: 0xe8dcc4 },
  { id: 'f_stone', icon: '🪨', zh: '灰石', color: 0x8a8a86 },
  { id: 'f_grass', icon: '🌿', zh: '草地綠', color: 0x7a9a5a },
  // 花色（松果）
  { id: 'f_check', icon: '🏁', zh: '格子', pattern: 'check', a: '#e8dcc4', b: '#c8564a', tint: 'b', price: 150, need: [{ type: 'flower', n: 25 }, { type: 'fruit', n: 15 }] },
  { id: 'f_tile', icon: '🔲', zh: '磁磚', pattern: 'tile', a: '#f2f0ea', b: '#c9c4b8', tint: 'a', price: 150, need: [{ type: 'stone', n: 25 }, { type: 'shell', n: 15 }] },
  { id: 'f_herring', icon: '🪵', zh: '人字拼木地板', pattern: 'herring', a: '#b88a5a', b: '#8a6240', price: 200, need: [{ id: 'driftwood', n: 10 }, { type: 'stone', n: 25 }] },
  { id: 'f_star', icon: '🌌', zh: '星空地板', pattern: 'star', a: '#1e2a52', b: '#ffe9a8', tint: 'b', price: 300, need: [{ type: 'bug', n: 30 }, { type: 'shell', n: 25 }] },
];
export const WALL_OPTS = [
  { id: '', icon: '⛺', zh: '原本的', style: null },
  { id: 'w_cream', icon: '🤍', zh: '奶油白', style: { canvas: '#f3ead8' } },
  { id: 'w_mint', icon: '🌿', zh: '薄荷綠', style: { canvas: '#bfe3cf' } },
  { id: 'w_sky', icon: '🩵', zh: '天空藍', style: { canvas: '#bcd8ee' } },
  { id: 'w_pink', icon: '🩷', zh: '淡粉紅', style: { canvas: '#f6d2da' } },
  { id: 'w_grey', icon: '🩶', zh: '霧灰', style: { canvas: '#c8c6c2' } },
  // 花色（松果）：借用帳篷花樣的畫法（tentStyles.js tentTexture）
  { id: 'w_stripe', icon: '🧵', zh: '條紋', style: { canvas: '#f6efe2', pattern: 'stripe', ink: '#9cc7e8' }, tint: 'ink', price: 150, need: [{ type: 'flower', n: 20 }, { type: 'shell', n: 15 }] },
  { id: 'w_flower', icon: '🌸', zh: '小碎花', style: { canvas: '#fff0f3', pattern: 'dots', ink: '#f29ab2' }, tint: 'ink', price: 150, need: [{ type: 'flower', n: 35 }] },
  { id: 'w_patch', icon: '🧩', zh: '拼布', style: { canvas: '#d9b98c', pattern: 'patch' }, price: 200, need: [{ type: 'fruit', n: 25 }, { type: 'flower', n: 20 }] },
  { id: 'w_star', icon: '✨', zh: '星空', style: { canvas: '#2e3d6b', pattern: 'stars', ink: '#ffe9a8' }, tint: 'ink', price: 300, need: [{ type: 'bug', n: 30 }, { type: 'stone', n: 25 }] },
];
/** 🎨 花色可以換的 8 個顏色（'' ＝原本的配色） */
export const DECO_COLORS = [
  { id: '', icon: '🎨', zh: '原本的', hex: null },
  { id: 'red', icon: '🔴', zh: '紅', hex: '#c8564a' },
  { id: 'pink', icon: '🩷', zh: '粉紅', hex: '#ee9ab4' },
  { id: 'yellow', icon: '🟡', zh: '黃', hex: '#e8c44a' },
  { id: 'green', icon: '🟢', zh: '綠', hex: '#6ab86a' },
  { id: 'blue', icon: '🔵', zh: '藍', hex: '#5a8ad0' },
  { id: 'purple', icon: '🟣', zh: '紫', hex: '#8a6ad0' },
  { id: 'brown', icon: '🟤', zh: '咖啡', hex: '#8a6240' },
  { id: 'grey', icon: '⚪', zh: '灰白', hex: '#d8d4cc' },
];
export const DECO_COLOR_BY_ID = Object.fromEntries(DECO_COLORS.map((x) => [x.id, x]));
/** 套上顏色後的花色（地板：改 a 或 b；牆壁：改 style 的 ink 或 canvas） */
export function tinted(opt, cid) {
  const c = DECO_COLOR_BY_ID[cid]?.hex;
  if (!opt?.tint || !c) return opt;
  if (opt.style) return { ...opt, id: `${opt.id}~${cid}`, style: { ...opt.style, [opt.tint]: c } };
  return { ...opt, id: `${opt.id}~${cid}`, [opt.tint]: c };
}
/** 🪵 12/28 作者「2F 跟 1F 可以選，獨立分開」：每一種換法存在 home.deco 的哪一格（顏色＝後面加 c）；fl2＝二樓地板 */
export const DECO_OPS = { fl: 'f', fl2: 'f2', wl: 'w' };
/** 二樓地板「原本的」顏色 */
export const LOFT_COLOR = 0x8a5e3a;
export const FLOOR_BY_ID = Object.fromEntries(FLOOR_OPTS.map((x) => [x.id, x]));
export const WALL_BY_ID = Object.fromEntries(WALL_OPTS.map((x) => [x.id, x]));

const cache = new Map();
/** 地板花色貼圖（一張畫 2×2 格） */
export function floorTexture(opt) {
  if (!opt?.pattern || typeof document === 'undefined') return null;
  if (cache.has(opt.id)) return cache.get(opt.id);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = opt.a;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = opt.b;
  if (opt.pattern === 'check') {
    g.fillRect(0, 0, 64, 64);
    g.fillRect(64, 64, 64, 64);
  } else if (opt.pattern === 'tile') {
    g.fillRect(0, 0, 128, 3);
    g.fillRect(0, 62, 128, 3);
    g.fillRect(0, 0, 3, 128);
    g.fillRect(62, 0, 3, 128);
  } else if (opt.pattern === 'herring') {
    // 人字拼：斜斜的木條，一排往左一排往右
    g.lineWidth = 2;
    g.strokeStyle = opt.b;
    for (let row = 0; row < 4; row++)
      for (let i = -2; i < 6; i++) {
        const x = i * 32 + (row % 2) * 16;
        const y = row * 32;
        g.fillStyle = (i + row) % 2 ? opt.a : '#a47a4c';
        g.beginPath();
        if (row % 2) g.moveTo(x, y), g.lineTo(x + 16, y), g.lineTo(x + 48, y + 32), g.lineTo(x + 32, y + 32);
        else g.moveTo(x + 32, y), g.lineTo(x + 48, y), g.lineTo(x + 16, y + 32), g.lineTo(x, y + 32);
        g.closePath();
        g.fill();
        g.stroke();
      }
  } else if (opt.pattern === 'star') {
    for (const [x, y, r] of [[18, 20, 3], [88, 14, 2], [56, 60, 4], [110, 80, 2.5], [26, 100, 2], [80, 112, 1.6], [6, 64, 1.4], [120, 40, 1.4]]) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 ? r * 0.45 : r * 1.4;
        g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
      }
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(opt.id, tex);
  return tex;
}
