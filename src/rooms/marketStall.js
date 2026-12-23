import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildFurniture } from '../game/furniture.js';

/**
 * 🛍️ 週末市集的小攤（作者 12/23 看過示意圖）：木櫃台、綠白條紋棚子、一排小燈泡，櫃台上擺著正在賣的東西
 *   ⚡ 攤子本身只做一次、大家共用；上面的東西走近才做出來，而且合成一塊畫
 */
export const STALL_SCALE = 0.72;
let base = null;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });

function buildBase() {
  const g = new THREE.Group();
  const put = (geo, m, x, y, z) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  const wood = M(0xb98a58);
  const front = M(0xcfa06c);
  const dark = M(0x8d5f3a);
  const green = M(0x7fb39a, { side: THREE.DoubleSide, emissive: 0x7fb39a, emissiveIntensity: 0.18 });
  const cream = M(0xfff6e6, { side: THREE.DoubleSide, emissive: 0xfff6e6, emissiveIntensity: 0.18 });
  put(new THREE.BoxGeometry(2.5, 0.1, 1.0), wood, 0, 0.82, 0);
  put(new THREE.BoxGeometry(2.4, 0.72, 0.08), front, 0, 0.42, 0.42);
  for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(0.03, 0.72, 0.02), dark, -1.0 + i * 0.4, 0.42, 0.47);
  for (const x of [-1.15, 1.15]) {
    put(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), dark, x, 1.1, 0.42);
    put(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), dark, x, 1.25, -0.42);
  }
  // 棚子：一條綠一條白，前面一排圓圓的布邊
  const W = 2.75 / 8;
  for (let i = 0; i < 8; i++) {
    const m = i % 2 ? cream : green;
    const p = put(new THREE.PlaneGeometry(W, 1.35), m, -1.375 + W * (i + 0.5), 2.36, 0.12);
    p.rotation.x = -1.25;
    put(new THREE.CircleGeometry(W / 2, 12, Math.PI, Math.PI), m, -1.375 + W * (i + 0.5), 2.15, 0.765);
  }
  const bulbs = [0xffd98a, 0xffb7a0, 0xbfe6c8].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 7; i++) put(new THREE.SphereGeometry(0.055, 8, 6), bulbs[i % 3], -1.15 + i * 0.383, 2.0 - 0.07 * Math.sin((i / 6) * Math.PI), 0.79);
  mergeStatic(g);
  return g;
}

/** 一攤：items＝[[家具, 顏色, 價格]…]；userData.near(true) 才把東西擺上去 */
export function buildStall(items) {
  base ??= buildBase();
  const g = new THREE.Group();
  for (const o of base.children) g.add(new THREE.Mesh(o.geometry, o.material)); // 形狀、材質共用，不要跟著丟掉
  let goods = null;
  g.userData.near = (on) => {
    if (on && !goods) {
      goods = new THREE.Group();
      items.forEach(([id, c], i) => {
        const o = buildFurniture(id, { color: c });
        const b = new THREE.Box3().setFromObject(o);
        const s = b.getSize(new THREE.Vector3());
        const k = Math.min(0.36 / Math.max(s.x, s.z, 0.01), 0.52 / Math.max(s.y, 0.01), 1.1);
        const m = b.getCenter(new THREE.Vector3());
        o.scale.setScalar(k);
        o.position.set(-1.0 + i * 0.4 - m.x * k, 0.87 - b.min.y * k, 0.12 - m.z * k);
        goods.add(o);
      });
      mergeStatic(goods);
      goods.traverse((o) => o.isMesh && ((o.userData.ownGeo = true), (o.castShadow = false)));
      g.add(goods);
    }
    if (goods) goods.visible = on;
  };
  return g;
}
