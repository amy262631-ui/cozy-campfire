const NOTE_COLORS = ['#fff3b0', '#ffd6dc', '#d4f0d0', '#d6e6ff'];
const TAPE = ['#f3a5b1', '#8fc1e4', '#ffd36a', '#b9a4e6'];
const FONT = '"Noto Sans TC", "PingFang TC", "Hiragino Sans", "Malgun Gothic", sans-serif';
/** 文字太長就截斷，畫成最多兩行 */
function wrap(c, text, width) {
  const lines = [''];
  for (const ch of String(text)) {
    const cur = lines[lines.length - 1];
    if (c.measureText(cur + ch).width > width) {
      if (lines.length === 2) {
        lines[1] = lines[1].slice(0, -1) + '…';
        break;
      }
      lines.push(ch);
    } else lines[lines.length - 1] = cur + ch;
  }
  return lines;
}
/** 📌 軟木板＋最新四張便條（字放大、紙膠帶、摺角）；empty＝還沒有人留言時寫的字 */
export function drawBoard(canvas, notes = [], empty = '') {
  const c = canvas.getContext('2d');
  const [W, H] = [canvas.width, canvas.height];
  c.fillStyle = '#d9b07c';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 1300; i++) {
    c.fillStyle = i % 3 ? `rgba(${150 + ((i * 53) % 50)}, ${100 + ((i * 31) % 40)}, 60, 0.28)` : 'rgba(255, 236, 200, 0.3)';
    c.beginPath();
    c.arc((i * 97.3) % W, (i * 61.7) % H, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
    c.fill();
  }
  // 四角小裝飾：葉子、星星
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const shown = notes.slice(-4).reverse();
  if (!shown.length) {
    c.fillStyle = '#5a3a22';
    c.font = `900 36px ${FONT}`;
    c.fillText(empty, W / 2, H / 2);
  }
  shown.forEach((n, i) => {
    const [w, h] = [252, 158];
    c.save();
    c.translate(W * (i % 2 ? 0.745 : 0.255), H * (i > 1 ? 0.755 : 0.265));
    c.rotate([-0.035, 0.03, 0.025, -0.03][i]);
    c.fillStyle = 'rgba(80, 45, 15, 0.25)';
    c.fillRect(-w / 2 + 5, -h / 2 + 7, w, h);
    // 右下角摺起來
    c.fillStyle = NOTE_COLORS[n.color | 0] ?? NOTE_COLORS[0];
    c.beginPath();
    c.moveTo(-w / 2, -h / 2);
    c.lineTo(w / 2, -h / 2);
    c.lineTo(w / 2, h / 2 - 24);
    c.lineTo(w / 2 - 24, h / 2);
    c.lineTo(-w / 2, h / 2);
    c.fill();
    c.fillStyle = 'rgba(120, 80, 40, 0.18)';
    c.beginPath();
    c.moveTo(w / 2, h / 2 - 24);
    c.lineTo(w / 2 - 24, h / 2 - 24);
    c.lineTo(w / 2 - 24, h / 2);
    c.fill();
    // 紙膠帶
    c.save();
    c.translate(0, -h / 2 + 2);
    c.rotate(i % 2 ? 0.06 : -0.05);
    c.globalAlpha = 0.85;
    c.fillStyle = TAPE[i];
    c.fillRect(-38, -11, 76, 22);
    c.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let k = 0; k < 4; k++) c.fillRect(-32 + k * 19, -11, 7, 22);
    c.restore();
    c.fillStyle = '#4a3222';
    c.textAlign = 'left';
    c.font = `700 32px ${FONT}`;
    const lines = wrap(c, n.text, w - 28);
    lines.forEach((line, li) => c.fillText(line, -w / 2 + 15, (lines.length > 1 ? -28 : -10) + li * 39));
    c.font = `700 21px ${FONT}`;
    c.fillStyle = '#8a6a50';
    c.textAlign = 'right';
    c.fillText(`— ${String(n.name).slice(0, 8)}`, w / 2 - 30, h / 2 - 19);
    c.restore();
  });
}
