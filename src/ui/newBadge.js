import { isOpen, taipeiDay } from '../game/dailySpecial.js';

/**
 * 🆕 小舖新品標記（作者 12/12：「以後更新只說造型新上架、家具新上架；玩家進小舖，新品有紅色框、旁邊 NEW，點過就沒了」）
 *   新品＝有 from（開賣日）、已經開賣、開賣 14 天內、這台裝置還沒點過
 *   點過的記在這台裝置（localStorage；讀寫失敗就只記在這次開著的畫面）
 */
const NEW_DAYS = 14;
const KEY = 'cc_shopSeen';
let seen = null;

function load() {
  if (seen) return seen;
  try {
    seen = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    seen = new Set();
  }
  return seen;
}

const dayDiff = (from) => (Date.parse(`${taipeiDay().key}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000; // taipeiDay() 回傳 { key, wd }

/** 這件是不是新品（x：家具或造型的資料，要有 id、from） */
export function isNewItem(x) {
  if (!x?.id || !x.from || !isOpen(x)) return false;
  if (dayDiff(x.from) >= NEW_DAYS) return false;
  return !load().has(x.id);
}

/** 點過了：記下來（14 天後的新品清單自然會變短，舊的 id 留著也不多） */
export function markSeen(id) {
  if (!id || load().has(id)) return;
  seen.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen].slice(-300)));
  } catch {
    // 存不了就算了（這次畫面還是會消失）
  }
}

/** 卡片要加的 class、屬性、NEW 小標（不是新品就都空字串） */
export function newMark(x) {
  if (!isNewItem(x)) return { cls: '', attr: '', tag: '' };
  return { cls: ' is-new', attr: ` data-newid="${x.id}"`, tag: '<span class="si-new">NEW</span>' };
}
