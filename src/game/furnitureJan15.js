import * as THREE from 'three';

/**
 * 🏕️ 2027/1/15（五）一般家具（作者 12/12 15:42 要；月票是暖桌 furnitureKotatsu.js）
 *   露營風：jan_campchair 露營折疊椅（坐）、jan_cot 行軍床（躺）、jan_lights 露營燈串（燈，按 E 開關）
 *   粉彩圓弧：jan_wavymirror 波浪邊框鏡、jan_cloudtable 雲朵小邊桌（上面可以放小東西）；地墊：jan_wovenrug 編織圓地墊
 *   🎫 月票浴室小物（作者：一般玩家沒有浴缸 → 跟泡泡浴缸湊成月票浴室）：pass_sink 洗手台、pass_towel 小黃鴨浴巾架
 * 規則（規範 11）：靜態模型，沒有每幀動畫。
 */
export const JAN15_IDS = ['jan_campchair', 'jan_cot', 'jan_lights', 'jan_wavymirror', 'jan_cloudtable', 'jan_wovenrug', 'pass_sink', 'pass_towel'];

/**
 * 🪞 鏡面（作者 12/12 選 B）：一張固定的「帳篷裡面」反射貼圖（上面米白天花板、中間奶油色木牆和兩扇亮窗、下面木地板），
 *   金屬＋很光滑 → 鏡面會隨角度映出淡淡的房間；照不出角色（即時反射太吃手機效能）。整個遊戲共用一份。
 */
let _mirror = null;
export function mirrorMat(shared) {
  if (_mirror || typeof document === 'undefined') return _mirror;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#fbf3e4'); // 天花板
  sky.addColorStop(0.38, '#e8d6b8'); // 牆
  sky.addColorStop(0.6, '#d2b68e');
  sky.addColorStop(0.62, '#8a6440'); // 地板
  sky.addColorStop(1, '#5e4228');
  x.fillStyle = sky;
  x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(120, 84, 50, 0.18)'; // 木牆的直紋
  for (let i = 0; i < 256; i += 11) x.fillRect(i, 40, 2, 38);
  x.fillStyle = '#fffaf0'; // 兩扇亮亮的窗
  for (const wx of [40, 168]) x.fillRect(wx, 46, 30, 22);
  x.fillStyle = 'rgba(255, 220, 160, 0.5)'; // 一盞暖色的燈
  x.beginPath();
  x.arc(118, 30, 9, 0, Math.PI * 2);
  x.fill();
  const tex = shared(new THREE.CanvasTexture(c));
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _mirror = shared(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMap: tex, envMapIntensity: 1.1 }));
  return _mirror;
}

/** 做模型；不是這個檔的就回 false（furniture.js 照順序問下去） */
export function buildJan15(id, g, { box, cyl, ball, add, mat, glow, shared }) {
  switch (id) {
    // 🪑🛏️💡🪞 折疊椅、行軍床、燈串、波浪鏡：12/28 換新模型，在 furnitureSoon.js
    case 'jan_cloudtable': {
      // ☁️ 雲朵小邊桌：三團圓圓的雲疊成桌身、上面一片圓桌面（粉白；桌面 0.42 可以放小東西）
      const cloud = mat(0xf6d8e0);
      for (const [x, y, z, r] of [[0, 0.1, 0, 0.17], [-0.1, 0.2, 0.05, 0.12], [0.1, 0.22, -0.04, 0.13], [0.0, 0.3, 0.06, 0.11], [0.02, 0.33, -0.06, 0.1]]) ball(r, cloud, x, y, z, 1, 0.85, 1);
      const top = cyl(0.22, 0.22, 0.04, mat(0xfff4f6), 0, 0.4, 0, 22);
      top.userData.tableTop = true;
      cyl(0.225, 0.225, 0.012, cloud, 0, 0.376, 0, 22);
      return true;
    }
    case 'jan_wovenrug': {
      // 🧶 編織圓地墊：米白和焦糖色一圈一圈、邊緣一圈流蘇（可以走、上面可以擺家具）
      const cream = mat(0xefe4cf, { side: THREE.DoubleSide });
      const cara = mat(0xb9874e, { side: THREE.DoubleSide });
      const rings = [[0, 0.08, cara], [0.08, 0.15, cream], [0.15, 0.21, cara], [0.21, 0.27, cream], [0.27, 0.32, cara], [0.32, 0.37, cream]];
      for (const [r0, r1, m] of rings) {
        const ring = add(r0 ? new THREE.RingGeometry(r0, r1, 32) : new THREE.CircleGeometry(r1, 32), m, 0, 0.016, 0);
        ring.rotation.x = -Math.PI / 2;
      }
      cyl(0.37, 0.37, 0.012, cream, 0, 0.006, 0, 32); // 底
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const f = box(0.012, 0.006, 0.05, cream, Math.cos(a) * 0.395, 0.004, Math.sin(a) * 0.395); // 流蘇
        f.rotation.y = -a + Math.PI / 2;
      }
      return true;
    }
    // 🚰 pass_sink 洗手台搬到 furniturePass4.js（12/27 重做）
    // 🦆 pass_towel 浴巾架：12/28 換新模型，在 furnitureSoon.js
    default:
      return false;
  }
}
