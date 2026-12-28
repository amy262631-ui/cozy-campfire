/**
 * 🎭 作者分身（作者 12/28：「非本尊玩家 綁同帳號 可以切換…測試功能用 1 個分身」）
 *   這台裝置存的東西（代號、名字、看過的小提示…）本尊一份、分身一份，換人就整份對調，才測得到新玩家的感受。
 *   ⚠️ main.js 的第一個 import：要在別的檔案讀 localStorage 之前換好（所以是「記下要換誰 → 重新整理 → 一開頭就換」，
 *      離開頁面時存檔的東西才不會寫進另一個身分）
 *   本尊的代號只留在這台裝置，伺服器不會把它給分身
 */
const P = 'altswap-'; // 不能用 cozy 開頭：「用瀏覽器打開」會把 cozy 開頭的都帶走
const VID = 'cozy-campfire-vid';
const KEEP = ['cozy-campfire-lang', 'cozy-campfire-audio-v2', 'cozy-campfire-staff']; // 語言、音量：兩個身分共用
const mine = (k) => !k.startsWith(P) && !KEEP.includes(k);

/** 對調；做不到就原封不動 → 有沒有換成 */
export function swap(ls) {
  const go = JSON.parse(ls.getItem(`${P}go`) || 'null');
  ls.removeItem(`${P}go`);
  if (!go || (go.to !== 'alt' && go.to !== 'main')) return false;
  const next = JSON.parse(ls.getItem(P + go.to) || '{}');
  if (go.to === 'alt') next[VID] = go.vid;
  if (!next[VID]) return false; // 找不到要換的那個人
  const now = {};
  for (let i = 0; i < ls.length; i++) if (mine(ls.key(i))) now[ls.key(i)] = ls.getItem(ls.key(i));
  const from = go.to === 'alt' ? 'main' : 'alt';
  const s = JSON.stringify(now);
  ls.setItem(P + from, s); // 先收好現在這個人的，確定存進去了才換
  if (ls.getItem(P + from) !== s) return false;
  for (const k of Object.keys(now)) ls.removeItem(k);
  for (const [k, v] of Object.entries(next)) ls.setItem(k, v);
  ls.setItem(`${P}side`, go.to);
  ls.removeItem(P + go.to);
  return true;
}

export let swapped = false; // 剛換過人（進來時說一聲）
try {
  if (localStorage.getItem(`${P}go`)) {
    swapped = swap(localStorage);
    if (swapped) sessionStorage.clear(); // 上次待在哪裡也不要帶過去
  }
} catch {
  /* 無痕模式 */
}

/** 現在是分身嗎（而且本尊還收在這台裝置裡） */
export const isAlt = () => {
  try {
    return localStorage.getItem(`${P}side`) === 'alt' && !!localStorage.getItem(`${P}main`);
  } catch {
    return false;
  }
};
/** 換成分身（vid＝伺服器給的分身代號）或換回本尊（不用 vid）；會重新整理 */
export function switchTo(vid) {
  try {
    localStorage.setItem(`${P}go`, JSON.stringify(vid ? { to: 'alt', vid } : { to: 'main' }));
  } catch {
    return false;
  }
  location.reload();
  return true;
}
