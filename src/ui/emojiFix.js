/**
 * 🔤 比較新的小圖案（🪼 🫧 🩷…，2021～2022 才有）在 Windows 10 會變成框框（12/27 作者回報「挖到前面沒有圖案」那種）
 *   → 進遊戲先試畫一個，畫不出來才下載 49KB 的小字型（public/fonts，Noto Color Emoji，OFL 授權）；畫得出來的裝置什麼都不做
 *   ⚠️ 2024 年以後的圖案（Unicode 16，例如鏟子）連新手機都還沒有，不要用；npm run check 會擋
 *   蘋果的瀏覽器不吃這種字型，跳過（iOS 16.4 起本來就有）
 */
export function missingEmoji(ch) {
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const g = c.getContext('2d', { willReadFrequently: true });
  const draw = (s) => {
    g.clearRect(0, 0, 24, 24);
    g.font = '18px sans-serif';
    g.textBaseline = 'top';
    g.fillText(s, 0, 2);
    return g.getImageData(0, 0, 24, 24).data;
  };
  const d = draw(ch);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 24) return false; // 有顏色＝畫得出來（框框是單色的）
  return true;
}
export function fixEmoji() {
  try {
    const safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent) || /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (safari || !(missingEmoji('\u{1FABC}') || missingEmoji('\u{1FAE7}'))) return;
    const s = document.createElement('style');
    s.textContent = "@font-face{font-family:CozyEmoji;src:url(/fonts/emoji-new.woff2) format('woff2');font-display:swap;unicode-range:U+1F6DD-1F6DF,U+1FA75-1FA77,U+1FAA9,U+1FAB7-1FABC,U+1FAD7-1FADB,U+1FAE0-1FAE7,U+1FAF6}html,body{font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',system-ui,CozyEmoji,sans-serif}";
    document.head.appendChild(s);
  } catch {
    /* 畫不出來就算了，不影響玩 */
  }
}
