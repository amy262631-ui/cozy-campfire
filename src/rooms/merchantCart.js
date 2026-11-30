import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 🛒 熊老闆的小攤車（作者 11/30 選 B）：紅白條紋遮陽棚、兩個輪子、車上放著蔬菜水果。
 * ⚡ 作者 11/30「盡量優化、減少卡頓」：
 *   - 整台車合成「一塊」（用頂點顏色上色）→ 畫面上只多畫 1 次
 *   - 不投影子（營火的影子要畫 6 次，車子不需要）
 *   - 形狀只做一次，之後熊老闆換地方都共用同一份（不會每次重做）
 */
let shared = null;

function makeGeometry() {
  const parts = [];
  const put = (geo, color, x, y, z, rx = 0) => {
    const g = (geo.index ? geo.toNonIndexed() : geo).clone();
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const box = (w, h, d, col, x, y, z) => put(new THREE.BoxGeometry(w, h, d), col, x, y, z);
  box(0.7, 0.22, 0.46, 0xa8743f, 0, 0.34, 0); // 車斗
  for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), 0x6b4423, 0, 0.17, s * 0.26, Math.PI / 2); // 輪子
  box(0.5, 0.03, 0.03, 0x7a4f2a, -0.55, 0.5, 0.15); // 把手
  box(0.5, 0.03, 0.03, 0x7a4f2a, -0.55, 0.5, -0.15);
  for (const [x, z] of [[0.33, 0.22], [0.33, -0.22], [-0.33, 0.22], [-0.33, -0.22]]) box(0.03, 0.5, 0.03, 0x7a4f2a, x, 0.7, z);
  box(0.78, 0.04, 0.56, 0xd9534f, 0, 0.95, 0); // 遮陽棚
  for (let i = 0; i < 4; i++) box(0.12, 0.045, 0.57, 0xffffff, -0.29 + i * 0.19, 0.955, 0);
  for (const [x, y, z, col, r] of [[0.15, 0.52, 0.1, 0xe8862a, 0.11], [-0.12, 0.52, -0.08, 0xd94b4b, 0.09], [0.05, 0.5, -0.12, 0x8bc34a, 0.1], [-0.18, 0.5, 0.12, 0xf3d36b, 0.08]]) {
    put(new THREE.SphereGeometry(r, 10, 7), col, x, y, z);
  }
  const geo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return geo;
}

export function buildMerchantCart() {
  shared ??= { geo: makeGeometry(), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }) };
  const m = new THREE.Mesh(shared.geo, shared.mat);
  m.userData.shared = true; // 離開房間時不要把共用的形狀丟掉
  m.castShadow = false;
  m.receiveShadow = false;
  m.scale.setScalar(1.4);
  m.position.set(1.0, 0, -0.1); // 在熊老闆右手邊
  return m;
}
