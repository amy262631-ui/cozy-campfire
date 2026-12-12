import * as THREE from 'three';
import { t } from '../i18n/i18n.js';

/**
 * ♨️ 1/15 暖桌（被爐）：縮在棉被裡的人，頭上偶爾飄出「呼～」（自己、別人看到的都一樣）
 *   借用 ZzzBubbles 的清單和動畫（飄上去、變大、淡掉、清掉材質）；貼圖每種語言做一次就一直用
 */
const texByText = new Map();
function huuTex() {
  const txt = t('呼～');
  if (texByText.has(txt)) return texByText.get(txt);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.font = 'bold 44px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 7;
  g.strokeStyle = 'rgba(120, 60, 30, 0.85)';
  g.strokeText(txt, 64, 66);
  g.fillStyle = '#fff4e2';
  g.fillText(txt, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texByText.set(txt, tex);
  return tex;
}

const HUU_OFF = new THREE.Vector3(-0.12, 0.3, 0);

/** 下一次要等幾秒（8～15 秒一次，不會一直冒） */
export const huuWait = () => 8 + Math.random() * 7;

/** 在頭上飄一個「呼～」（zzz：main.js 的 ZzzBubbles） */
export function spawnHuu(zzz, headPos) {
  if (!zzz?.scene || typeof document === 'undefined') return;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: huuTex(), transparent: true, depthWrite: false, fog: false }));
  sprite.position.copy(headPos).add(HUU_OFF);
  sprite.scale.setScalar(0.01);
  zzz.scene.add(sprite);
  zzz.items.push({ sprite, life: 0, dur: 2.4, base: sprite.position.clone(), size: 0.3 });
}
