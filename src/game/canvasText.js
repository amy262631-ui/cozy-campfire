/**
 * 🔤 畫布上寫「中文＋表情符號」（12/10 作者平板截圖：帳篷名牌「🚪 開放參觀」左邊空白、右邊被切掉；稱號緞帶「營火教…」也被切）
 *   原因：iPad 的 Safari 量表情符號的寬度跟真的畫出來不一樣（表情用另一套字型），整串置中時位置就跑掉
 *   做法：把字切成「表情」「一般字」一段一段，每段用自己的字型量、自己畫，加起來的寬度才準
 *   measureRich(g, text, font) → 寬度；fillRich(g, text, cx, y, font) → 以 cx 為中心畫（textBaseline 用呼叫的人設的）
 */
const EMO = /(\p{Extended_Pictographic}(?:️|⃣|[\u{1F3FB}-\u{1F3FF}]|‍\p{Extended_Pictographic}️?)*)/u;
const emojiFont = (font) => `${(font.match(/(\d+(?:\.\d+)?)px/) ?? [0, 32])[1]}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
const runs = (text) =>
  String(text)
    .split(EMO)
    .filter(Boolean)
    .map((s) => ({ s, emo: EMO.test(s) && s.replace(EMO, '') === '' }));

export function measureRich(g, text, font) {
  let w = 0;
  for (const r of runs(text)) {
    g.font = r.emo ? emojiFont(font) : font;
    w += g.measureText(r.s).width;
  }
  g.font = font;
  return w;
}

export function fillRich(g, text, cx, y, font) {
  const total = measureRich(g, text, font);
  const align = g.textAlign;
  g.textAlign = 'left';
  let x = cx - total / 2;
  for (const r of runs(text)) {
    g.font = r.emo ? emojiFont(font) : font;
    g.fillText(r.s, x, y);
    x += g.measureText(r.s).width;
  }
  g.font = font;
  g.textAlign = align;
}
