import * as THREE from 'three';
import { buildSignModel, SIGN_PLATE } from './yardSmall.js';

/**
 * 🪧 營位門牌的 3D 模型：寫「A 區 7 號」＋主人名字。
 * 中心在原點、底部貼地，牌面朝 +z（對著小路）。
 */
/** 牌面的字：第一行營位（大）、第二行主人名字（小） */
function plateTexture(title, name, { bg, fg, sub, w = 256, h = 128, round = 18, border }) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, round);
    g.fill();
  }
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = 5;
    g.stroke();
  }
  const font = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = fg;
  g.font = `900 46px ${font}`;
  g.fillText(title, w / 2, name ? h * 0.38 : h / 2, w - 24);
  if (name) {
    g.fillStyle = sub ?? fg;
    g.font = `700 32px ${font}`;
    g.fillText(name, w / 2, h * 0.74, w - 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 字的顏色：[營位, 主人名字] */
const INK = { wood: ['#fff3dc', '#ffe0b0'], stone: ['#3a342e', '#4a443c'], mailbox: ['#7a2a22', '#5a3c26'], lantern: ['#fff3dc', '#ffe0b0'], wreath: ['#4a2e22', '#6a4434'], star: ['#ffe9a8', '#d8e4ff'], galaxy: ['#fff6c8', '#bfd4ff'], empty: ['#5a3c26', '#7a5a3c'] };

/**
 * @param {string} style 門牌造型 id（signCatalog.js）；模型在 yardSmall.js（作者 12/28 新外型）
 * @param {string} title 例：「A 區 7 號」
 * @param {string} name 主人名字（空的＝空營位）
 */
export function buildSign(style, title, name = '') {
  const id = INK[style] ? style : 'wood';
  const g = buildSignModel(id);
  const [w, h, x, y, z] = SIGN_PLATE[id];
  const [fg, sub] = INK[id];
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: plateTexture(title, name, { fg, sub, h: id === 'empty' ? 112 : 128 }), transparent: true }));
  p.position.set(x, y, z + 0.004);
  p.userData.ownMat = true;
  g.add(p);
  return g;
}
