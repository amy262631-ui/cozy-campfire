import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { RP_TITLE_BY_K } from '../game/redpack.js';

/**
 * 🧧 頭上名牌多一行稱號（作者 12/7「能顯示在頭上，變成一個標誌，很邱條」）
 *   上面一條紅色緞帶寫金字「👑 營地財神」，下面照舊是名字
 *   名字那一行的位置跟沒有稱號時一樣（sprite.center 對準名字那行），稱號往上長，不會蓋到頭
 *   rt：稱號等級（src/game/redpack.js RP_TITLES 的 k），0／沒有＝不畫
 */
export const rpTitleText = (rt) => (RP_TITLE_BY_K[rt] ? t(RP_TITLE_BY_K[rt].zh) : '');

const FONT = '600 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const TFONT = '800 28px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const NAME_H = 56;
const TITLE_H = 44;
/** 稱號越高級緞帶越亮：好心人紅、財神紅金、大財神金 */
const RIBBON = {
  1: ['#c8231c', '#9a1712', '#ffe9b0'],
  2: ['#d8321f', '#a81b12', '#ffe07a'],
  3: ['#f4c24a', '#c9861a', '#5a1a08'],
};

export function makeTitledTag(name, rt, npc = false) {
  const title = rpTitleText(rt);
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = FONT;
  const nw = Math.ceil(g.measureText(name).width) + 40;
  g.font = TFONT;
  const tw = Math.ceil(g.measureText(title).width) + 34;
  const w = Math.max(nw, tw);
  const H = NAME_H + TITLE_H;
  c.width = w;
  c.height = H;
  // 上：稱號緞帶
  const [top, bot, ink] = RIBBON[rt] ?? RIBBON[1];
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
  g.fillText(title, w / 2, TITLE_H / 2 + 1);
  // 下：名字（跟一般名牌一樣）
  g.font = FONT;
  g.fillStyle = npc ? 'rgba(40, 70, 45, 0.7)' : 'rgba(15, 18, 30, 0.55)';
  g.beginPath();
  g.roundRect((w - nw) / 2, TITLE_H + 4, nw, 48, 24);
  g.fill();
  g.fillStyle = npc ? '#d8f5c8' : '#fff3e0';
  g.fillText(name, w / 2, TITLE_H + 29);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  const h = 0.2 * (H / NAME_H); // 名字那行跟一般名牌一樣大
  sprite.scale.set((h * w) / H, h, 1);
  sprite.center.set(0.5, 28 / H); // 名字那行的中間對準原本的位置
  sprite.renderOrder = 10;
  return sprite;
}
