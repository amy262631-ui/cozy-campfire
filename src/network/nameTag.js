import * as THREE from 'three';
import { t, lang } from '../i18n/i18n.js';
import { parseTitleCode, tTitle } from '../game/titles.js';
import { measureRich, fillRich } from '../game/canvasText.js'; // 🔤 12/10 平板稱號緞帶被切掉

/**
 * 🏅 頭上名牌多一行稱號（作者 12/7「能顯示在頭上，變成一個標誌，很邱條」；稱號櫃 src/game/titles.js）
 *   上面一條緞帶寫稱號，下面照舊是名字
 *   名字那一行的位置跟沒有稱號時一樣（sprite.center 對準名字那行），稱號往上長，不會蓋到頭
 *   code：titleCode（'dex'、'rp2'、'meteor#3'⋯），空的＝不畫
 */
/** 稱號的字：「🌠 流星的第 3 位」 */
export function titleLabel(code) {
  const p = parseTitleCode(code);
  if (!p) return '';
  return `${p.x.icon} ${p.n && p.x.nth ? t(p.x.nth, { n: p.n }) : tTitle(p.x, 'zh', t, lang)}`; // ✏️ 自己做的稱號用翻譯好的
}

const FONT = '600 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const TFONT = '800 28px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const NAME_H = 56;
const TITLE_H = 44;
/** 緞帶顏色：[上, 下, 字]。撒松果越高級越亮（好心人紅、財神紅金、大財神金）；作者頒發的紫底金字 */
const RIBBON = {
  rp1: ['#c8231c', '#9a1712', '#ffe9b0'],
  rp2: ['#d8321f', '#a81b12', '#ffe07a'],
  rp3: ['#f4c24a', '#c9861a', '#5a1a08'],
  fish: ['#3a86c8', '#1f5a94', '#eef8ff'],
  fire: ['#e8782e', '#b5501a', '#fff2dc'],
  gather: ['#5aa352', '#33722f', '#f2ffe8'],
  camp: ['#3c4f8f', '#232f63', '#ffe9a8'],
  boat: ['#2a9d9a', '#1b6e6c', '#eafffb'],
  game: ['#c2416e', '#8c2450', '#fff0f5'],
  food: ['#d99a2b', '#a86b12', '#fff6dc'],
  eco: ['#4aa37a', '#2b7352', '#eafff3'],
  social: ['#5b8fd6', '#3a66a8', '#f0f6ff'],
  play: ['#e07ab8', '#a84a86', '#fff0f8'],
  fun: ['#8a6a4e', '#5c4532', '#ffecd0'],
  grant: ['#8a5ad8', '#5a2f9e', '#fff1a8'],
};
const ribbonOf = (code) => {
  const p = parseTitleCode(code);
  return RIBBON[p?.x.secret ? 'rp3' : p?.x.rp ? `rp${p.x.rp}` : p?.x.cat] ?? RIBBON.fun; // secret（隱藏稱號）用金色
};

export function makeTitledTag(name, code, npc = false) {
  const title = titleLabel(code);
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = FONT;
  const nw = Math.ceil(measureRich(g, name, FONT)) + 40;
  const tw = Math.ceil(measureRich(g, title, TFONT)) + 34;
  const w = Math.max(nw, tw);
  const H = NAME_H + TITLE_H;
  c.width = w;
  c.height = H;
  // 上：稱號緞帶
  const [top, bot, ink] = ribbonOf(code);
  const grad = g.createLinearGradient(0, 2, 0, TITLE_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bot);
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect((w - tw) / 2, 2, tw, TITLE_H - 4, 18);
  g.fill();
  g.strokeStyle = 'rgba(255, 224, 122, 0.9)';
  g.lineWidth = 2;
  g.stroke();
  g.font = TFONT;
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fillRich(g, title, w / 2, TITLE_H / 2 + 1, TFONT);
  // 下：名字（跟一般名牌一樣）
  g.font = FONT;
  g.fillStyle = npc ? 'rgba(40, 70, 45, 0.7)' : 'rgba(15, 18, 30, 0.55)';
  g.beginPath();
  g.roundRect((w - nw) / 2, TITLE_H + 4, nw, 48, 24);
  g.fill();
  g.fillStyle = npc ? '#d8f5c8' : '#fff3e0';
  fillRich(g, name, w / 2, TITLE_H + 29, FONT);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  const h = 0.2 * (H / NAME_H); // 名字那行跟一般名牌一樣大
  sprite.scale.set((h * w) / H, h, 1);
  sprite.center.set(0.5, 28 / H); // 名字那行的中間對準原本的位置
  sprite.renderOrder = 10;
  return sprite;
}
