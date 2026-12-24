import { BUG_SIZE, lampOpen } from '../game/lampBugs.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { TRASH_BY_ID } from '../game/trash.js';

/**
 * 🖼️ 採集、水中生物的實物圖（public/pics/b，scripts/pics/run.py 拍的；作者 12/24「圖鑑都很簡單」）
 *   picUrl(x)：有圖回傳網址、沒有回傳 ''（照舊用小圖示）。蟲、蘑菇、野花、果實、石頭、貝殼、寶藏 2/22 才換
 *   ♻️ 垃圾沒有日期，直接換
 *   sh：✨ 異色蟲
 */
const PLANT = new Set(['mush', 'flower', 'fruit', 'stone', 'shell', 'treasure']);
export const picUrl = (x, sh = false) => (x && TRASH_BY_ID[x.id] ? `/pics/b/tr_${x.id}.webp` : x && (x.aq || (lampOpen() && (BUG_SIZE[x.id] || (PLANT.has(x.type) && GATHER_BY_ID[x.id])))) ? `/pics/b/${x.id}${sh ? '~s' : ''}.webp` : '');
/** 圖鑑卡片用的大圖 */
export const dexIcon = (x) => (picUrl(x) ? `<img class="dex-pic" src="${picUrl(x)}" alt="" loading="lazy">` : `<i class="dex-emoji">${x.icon}</i>`);
/** 背包、選單小格子用的圖 */
export const smallIcon = (x) => (picUrl(x) ? `<img class="mini-pic" src="${picUrl(x)}" alt="" loading="lazy">` : x.icon);
