import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { kit } from '../scene/bakeColors.js';
import { buildFurniture } from '../game/furniture.js';

/**
 * 🛍️ 週末市集的小攤（作者 12/23 看過示意圖）：木櫃台、綠白條紋棚子、一排小燈泡，櫃台上擺著正在賣的東西
 *   ⚡ 攤子本身只做一次、大家共用；上面的東西走近才做出來，而且合成一塊畫
 */
export const STALL_SCALE = 0.72;
let base = null;

/** 顏色相近的合成一塊：櫃台＋棚子一塊、小燈泡一塊（整個攤子只畫 2 次） */
function buildBase() {
  const wood = 0xb98a58;
  const dark = 0x8d5f3a;
  const green = 0x7fb39a;
  const cream = 0xfff6e6;
  const k = kit();
  k.box(2.5, 0.1, 1.0, wood, 0, 0.82, 0);
  k.box(2.4, 0.72, 0.08, 0xcfa06c, 0, 0.42, 0.42);
  for (let i = 0; i < 6; i++) k.box(0.03, 0.72, 0.02, dark, -1.0 + i * 0.4, 0.42, 0.47);
  for (const x of [-1.15, 1.15]) {
    k.cyl(0.05, 0.05, 2.2, dark, x, 1.1, 0.42, { seg: 7 });
    k.cyl(0.05, 0.05, 2.5, dark, x, 1.25, -0.42, { seg: 7 });
  }
  // 棚子：一條綠一條白，前面一排圓圓的布邊
  const W = 2.75 / 8;
  const cloth = kit();
  for (let i = 0; i < 8; i++) {
    const c = i % 2 ? cream : green;
    const x = -1.375 + W * (i + 0.5);
    cloth.add(new THREE.PlaneGeometry(W, 1.35), c, x, 2.36, 0.12, { r: [-1.25, 0, 0] });
    cloth.add(new THREE.CircleGeometry(W / 2, 10, Math.PI, Math.PI), c, x, 2.15, 0.765);
  }
  const b = kit();
  const BULB = [0xffd98a, 0xffb7a0, 0xbfe6c8];
  for (let i = 0; i < 7; i++) b.ball(0.055, BULB[i % 3], -1.15 + i * 0.383, 2.0 - 0.07 * Math.sin((i / 6) * Math.PI), 0.79, { seg: 7, seg2: 5 });
  return [
    [k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })],
    [cloth.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x6f7a70, emissiveIntensity: 0.25 })],
    [b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })],
  ];
}

let goodsMat = null;
/**
 * ⚡ 把擺出來的商品壓成最少塊：不透明、沒貼圖的全部合成一塊（顏色寫進頂點，會發光的亮一點）
 *   玻璃、有貼圖的另外留著（同一種才合）
 */
function squash(group) {
  const k = kit();
  const c = new THREE.Color();
  let n = 0;
  group.updateMatrixWorld(true);
  const gone = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return;
    const m = o.material;
    if (Array.isArray(m) || m.transparent || m.map || m.vertexColors || !o.geometry.attributes.normal) return;
    c.copy(m.color ?? c.set(0xffffff));
    if (m.emissive) c.lerp(m.emissive, Math.min(0.6, (m.emissiveIntensity ?? 0) * 0.6 * Math.max(m.emissive.r, m.emissive.g, m.emissive.b)));
    k.add(o.geometry.clone().applyMatrix4(o.matrixWorld), c.clone(), 0, 0, 0);
    gone.push(o);
    n++;
  });
  for (const o of gone) o.geometry.dispose(), o.parent?.remove(o);
  mergeStatic(group);
  goodsMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  if (n) group.add(k.done(goodsMat));
}

/** 一攤：items＝[[家具, 顏色]…]；userData.near(true) 才把東西擺上去，走遠就收掉、記憶體還回去 */
export function buildStall(items) {
  base ??= buildBase();
  const g = new THREE.Group();
  for (const [geo, m] of base) g.add(new THREE.Mesh(geo, m)); // 大家共用，不要跟著丟掉
  let goods = null;
  const free = () => {
    if (!goods) return;
    g.remove(goods);
    goods.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.map?.dispose(); // 貼圖佔最多；共用的貼圖丟掉也沒關係，下次用會自己再放回去
      o.material.emissiveMap?.dispose();
    });
    goods = null;
  };
  g.userData.free = free;
  g.userData.near = (on) => {
    if (!on) return free();
    if (goods) return;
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
    squash(goods);
    goods.traverse((o) => o.isMesh && (o.castShadow = false));
    g.add(goods);
  };
  return g;
}
