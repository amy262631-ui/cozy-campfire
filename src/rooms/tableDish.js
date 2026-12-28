import * as THREE from 'three';
import { dishPicUrl } from '../ui/itemPic.js';
import { markShared } from '../game/furniture.js';
import { DINE_SLOTS } from '../game/furnitureCatalog.js';

/**
 * 🍽️ 餐桌上的立體料理（作者 12/29「餐桌上的擺盤也是模型吧」）
 *   簡化過的小檔 public/models/dish/<id>.bin（scripts/pics/dishlow.mjs 做的）：桌上有哪道才載哪道，同一道共用一份形狀
 */
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
markShared(mat); // 清家具時留著（很多道共用）
// 晚上、暗的帳篷裡也看得清楚
mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.16;'); };
const cache = new Map();
/** 桌上一道菜最寬一半、最高（公尺）；大桌子的盤子放大一點（furnitureCatalog 的 DINE_SLOTS 隔得比較開） */
const HALF_W = 0.08;
const MAX_H = 0.13;
const DISH_SCALE = { k_dtable_s: 1, k_dtable_l: 1.06, ny_roundtable: 1.4, pass_kotatsu: 1.3 };

/** 檔案 → 形狀（格式寫在 dishlow.mjs）；縮到桌上的大小、底部貼桌面、中心在原點 */
export function readDish(buf) {
  const d = new DataView(buf);
  const nv = d.getUint16(4, true);
  const nt = d.getUint16(6, true);
  const np = d.getUint8(8);
  const f = (k) => d.getFloat32(12 + k * 4, true);
  const q = new Uint16Array(buf, 36, nv * 3);
  const idx = new Uint16Array(buf, 36 + nv * 6, nt * 3);
  const pal = new Uint8Array(buf, 36 + nv * 6 + nt * 6, np * 3);
  const ci = new Uint8Array(buf, 36 + nv * 6 + nt * 6 + np * 3, nv);
  const s = Math.min((HALF_W * 2) / Math.max(f(3), f(5)), MAX_H / f(4));
  const P = new Float32Array(nv * 3);
  const C = new Uint8Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    P[i * 3] = (q[i * 3] / 65535 - 0.5) * f(3) * s;
    P[i * 3 + 1] = (q[i * 3 + 1] / 65535) * f(4) * s;
    P[i * 3 + 2] = (q[i * 3 + 2] / 65535 - 0.5) * f(5) * s;
    for (let k = 0; k < 3; k++) C[i * 3 + k] = pal[ci[i] * 3 + k];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  g.computeVertexNormals();
  return g;
}

/** 這道菜的立體模型：成功回傳 Mesh；載不到回傳 null（照舊用盤子＋小圖示） */
export async function tableDish(id) {
  const key = dishPicUrl(id).match(/d\/(.+)\.webp/)?.[1];
  if (!key) return null;
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(`/models/dish/${key}.bin`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => markShared(readDish(b))),
    );
  }
  try {
    return new THREE.Mesh(await cache.get(key), mat);
  } catch {
    cache.delete(key);
    return null;
  }
}

/** 第 i 個位置的菜：放大幾倍、轉向坐在那邊的人 */
export function dishPose(table, i) {
  const S = DINE_SLOTS[table];
  const [x, z] = S[i];
  const mid = table === 'k_dtable_l' || table === 'k_dtable_s' ? [x, 0] : [0, 1].map((k) => S.reduce((a, b) => a + b[k], 0) / S.length);
  return { s: DISH_SCALE[table] ?? 1, ry: table === 'k_dtable_s' ? (i % 2 ? Math.PI : 0) : Math.atan2(x - mid[0], z - mid[1]) };
}
