import { t } from '../i18n/i18n.js';

/** 🎆 12/6 跨年：拍照分享卡套 2027 相框（金色雙框＋四角星星＋上方「2027 新年快樂」緞帶） */
export function drawNYFrame(g, W, H) {
  g.save();
  const gold = g.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#fff2b0');
  gold.addColorStop(0.5, '#e8b84a');
  gold.addColorStop(1, '#fff2b0');
  g.strokeStyle = gold;
  g.lineWidth = 14;
  g.strokeRect(22, 22, W - 44, H - 44);
  g.lineWidth = 3;
  g.strokeRect(44, 44, W - 88, H - 88);
  // 四角星星
  const star = (x, y, r) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  g.fillStyle = '#ffd24a';
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) star(x, y, 26);
  // 上方緞帶
  const bw = 520;
  const bx = (W - bw) / 2;
  g.fillStyle = '#c8302a';
  g.beginPath();
  g.moveTo(bx - 30, 40);
  g.lineTo(bx + bw + 30, 40);
  g.lineTo(bx + bw + 6, 76);
  g.lineTo(bx + bw + 30, 112);
  g.lineTo(bx - 30, 112);
  g.lineTo(bx - 6, 76);
  g.closePath();
  g.fill();
  g.strokeStyle = gold;
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#fff2b0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 44px "Noto Sans TC", "PingFang TC", "Hiragino Sans", "Malgun Gothic", "Microsoft JhengHei", sans-serif';
  g.fillText(t('🎆 2027 新年快樂'), W / 2, 78);
  g.restore();
}
