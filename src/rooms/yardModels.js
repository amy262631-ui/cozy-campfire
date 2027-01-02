import { buildFruitTub } from './fruitTreeModels.js'; // 🌳 3/15 木桶果樹
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildFurniture } from '../game/furniture.js';
import { nyText } from '../game/furnitureNY27.js';
import { buildRainPath } from './rainYard.js'; // 💠 繡球花小徑
import { buildSakuraTree } from './sakuraYard.js'; // 🌸 門口櫻花樹
import { buildFlowerCart } from './flowerCart.js'; // 💐 復古花車（5/1）
import { buildBeeGarden } from './beeGarden.js'; // 🐝 小蜂箱花圃（5/1）
import { buildSurprise } from './surpriseYard.js'; // 🎁 愚人節驚喜箱
import { buildLion } from './lionYard.js'; // 🦁 舞獅門口擺飾
import { buildYardSmall } from './yardSmall.js';
import { buildYardBig } from './yardBig.js';
import { buildVan } from './yardVans.js'; // 🚐🚃 露營車、銀色拖車屋

/**
 * 🚙 門口擺設的 3D 模型（原尺寸；營地裡會跟帳篷一起縮小）。
 * 中心在原點、底部貼地，長的一邊沿著 x。
 */
const cache = new Map();
const mat = (color, extra) => {
  const key = extra ? `${color}|${JSON.stringify(extra)}` : color;
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra }));
  return cache.get(key);
};
const glowMat = (color) => {
  const key = `g${color}`;
  if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ color }));
  return cache.get(key);
};

export function buildYard(id) {
  const nu = buildVan(id) ?? buildYardSmall(id) ?? buildYardBig(id); // 🎨 12/28 新外型（作者「門口擺飾優化」）
  if (nu) return nu;
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const box = (w, h, d, m, x = 0, y = h / 2, z = 0) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (r, h, m, x = 0, y = h / 2, z = 0, seg = 10) => add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z);
  const wheel = (x, z, r = 0.32) => {
    const w = add(new THREE.CylinderGeometry(r, r, 0.22, 14), mat(0x2a2522), x, r, z);
    w.rotation.x = Math.PI / 2;
    const hub = add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.24, 10), mat(0xd8d2c8), x, r, z);
    hub.rotation.x = Math.PI / 2;
  };
  const win = (w, h, x, y, z, ry = 0) => {
    const m = add(new THREE.PlaneGeometry(w, h), glowMat(0xffd98a), x, y, z);
    m.rotation.y = ry;
    return m;
  };
  const wood = mat(0x9a6a40);
  const dark = mat(0x5a3c26);

  switch (id) {
    // ---- 🪑 門口桌椅 ----
    // ---- 🏮 日系風門口（作者 11/19） ----
    // ---- 🏰 歐風門口（作者 11/19） ----
    case 'sakura_tree':
      buildSakuraTree(g);
      break;
    case 'rain_path':
      buildRainPath(g);
      break;
    case 'fruit_tub':
      buildFruitTub(g);
      break;
    case 'flower_cart':
      buildFlowerCart(g);
      break;
    case 'bee_garden':
      buildBeeGarden(g);
      break;
    case 'prank_box':
      buildSurprise(g);
      break;
    case 'cny_lion':
      buildLion(g);
      break;
    // ---- 🐉 古風門口（作者 11/19） ----
    case 'ny_couplet': {
      // 🧨 喜氣門框春聯組（2027/1 新年，作者規劃）：紅木小門框，兩邊直的春聯「福星高照」「萬事如意」、上面橫批「新年快樂」，
      //   門框上掛一串鞭炮、兩顆小燈籠；人可以從中間走過去
      const wd = mat(0x7a1e16);
      for (const x of [-0.72, 0.72]) {
        box(0.12, 2.0, 0.12, wd, x, 1.0);
        box(0.22, 0.1, 0.22, mat(0x3a120c), x, 0.05);
      }
      box(1.66, 0.14, 0.16, wd, 0, 2.04);
      const roof = box(2.2, 0.05, 0.4, mat(0x2a2a2a), 0, 2.16);
      roof.rotation.x = 0.04;
      for (const x of [-1.1, 1.1]) add(new THREE.ConeGeometry(0.05, 0.16, 6), mat(0x2a2a2a), x, 2.2, 0).rotation.z = x > 0 ? -0.9 : 0.9;
      const lines = [['福星高照', -0.55], ['萬事如意', 0.55]];
      for (const [txt, x] of lines) {
        const p = nyText(txt, { w: 0.2, h: 1.1, vertical: true, font: 'bold 50px serif' });
        p.position.set(x, 1.12, 0.075);
        g.add(p);
      }
      const top = nyText('新年快樂', { w: 0.9, h: 0.2, font: 'bold 50px serif' });
      top.position.set(0, 1.8, 0.09);
      g.add(top);
      // 鞭炮串（右邊柱子垂下來）
      for (let k = 0; k < 7; k++) {
        const fc = add(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), mat(0xd8302a), 0.82 + (k % 2 ? 0.035 : -0.035), 1.85 - k * 0.09, 0.08);
        fc.rotation.z = k % 2 ? 0.5 : -0.5;
      }
      box(0.012, 0.7, 0.012, mat(0xe8c25a), 0.82, 1.6, 0.08);
      for (const x of [-0.98, 0.98]) {
        // 燈籠掛在門框外側的屋簷下（不要擋到橫批）
        box(0.01, 0.12, 0.01, mat(0x2a2a2a), x, 2.06, 0.1);
        const l = add(new THREE.SphereGeometry(0.11, 12, 8), glowMat(0xe8402a), x, 1.9, 0.1);
        l.scale.y = 0.85;
        for (const y of [1.99, 1.81]) cyl(0.05, 0.025, mat(0xe8c25a), x, y, 0.1, 10);
      }
      g.userData.glow = { x: 0, y: 1.8, z: 0.2, color: 0xff7050 };
      break;
    }
    default:
      box(0.5, 0.5, 0.5, mat(0xffffff), 0, 0.25);
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}

/** 擺設佔多大（營地裡擋路用，原尺寸的半徑） */
export const yardRadius = (id) => ({ jeep: 1.6, camper: 2.2, airstream: 2.4, tarp: 1.6, hammock: 1.4, canoe: 1.3, picnic: 1.0, bench: 0.95, bistro: 0.95, firestool: 0.9, swing: 1.35, jp_garden: 1.25, jp_fence: 0.9, jp_lantern: 0.4, jp_torii: 0.05, eu_lamp: 0.25, eu_planter: 0.45, eu_rosearch: 0.05, eu_fountain: 1.1, cn_redlanterns: 0.1, cn_lions: 0.8, cny_lion: 0.62, prank_box: 0.42, fruit_tub: 0.5, sakura_tree: 1.0, flower_cart: 1.05, bee_garden: 0.85, rain_path: 1.0, cn_bamboo: 0.7, cn_pavilion: 1.15, enn_yatai: 1.1, enn_mikoshi: 1.0 })[id] ?? 0.6; // ⛩️ 小鳥居中間走得過去
