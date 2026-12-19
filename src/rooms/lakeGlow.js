import * as THREE from 'three';

/**
 * 🌊 12/19 湖面的水母光點（作者：海鮮的去處 3「放生水母，大家一起看夜景」）
 *   伺服器 chan.lakeGlow：[{ x, z, c, until, at }]（一晚最多 30 顆，早上 6 點消失）
 *   一顆＝一個柔光貼圖（加亮混色）＋水面下一點的小水母影子，慢慢上下浮、往旁邊飄一點
 *   手機不卡：只用 Sprite，沒有真的光源
 */
let tex = null;
const dotTex = () => {
  if (tex || typeof document === 'undefined') return tex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  return tex;
};

export function createLakeGlow(group, waterY = -0.35) {
  const root = new THREE.Group();
  group.add(root);
  let items = [];
  const clear = () => {
    for (const it of items) {
      root.remove(it.sp);
      it.sp.material.dispose();
    }
    items = [];
  };
  return {
    set(list = []) {
      const now = Date.now();
      clear();
      for (const g of list) {
        if (!(g.until > now)) continue;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: g.c ?? 0x8fd4ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        sp.scale.setScalar(0.9);
        sp.position.set(g.x, waterY + 0.12, g.z);
        root.add(sp);
        items.push({ sp, x: g.x, z: g.z, ph: (g.at ?? 0) % 1000 / 160, until: g.until, born: performance.now() });
      }
    },
    update(t) {
      const now = Date.now();
      const p = performance.now();
      for (const it of items) {
        if (now > it.until) {
          it.sp.visible = false;
          continue;
        }
        const grow = Math.min(1, (p - it.born) / 1500); // 剛放生：慢慢亮起來
        const s = (0.85 + Math.sin(t * 1.6 + it.ph) * 0.15) * grow;
        it.sp.scale.setScalar(s);
        it.sp.material.opacity = (0.65 + Math.sin(t * 2.1 + it.ph) * 0.25) * grow;
        it.sp.position.set(it.x + Math.sin(t * 0.25 + it.ph) * 0.4, waterY + 0.42 + Math.sin(t * 0.9 + it.ph) * 0.06, it.z + Math.cos(t * 0.2 + it.ph) * 0.3);
      }
    },
    clear,
  };
}
