import { buildFruitTub } from './fruitTreeModels.js'; // 🌳 3/15 木桶果樹
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildFurniture } from '../game/furniture.js';
import { nyText } from '../game/furnitureNY27.js';
import { buildRainPath } from './rainYard.js'; // 💠 繡球花小徑
import { buildSakuraTree } from './sakuraYard.js'; // 🌸 門口櫻花樹
import { buildSurprise } from './surpriseYard.js'; // 🎁 愚人節驚喜箱
import { buildLion } from './lionYard.js'; // 🦁 舞獅門口擺飾
import { buildYardSmall } from './yardSmall.js';
import { buildYardBig } from './yardBig.js';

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
  const nu = buildYardSmall(id) ?? buildYardBig(id); // 🎨 12/28 新外型（作者「門口擺飾優化」）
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
    case 'camper': {
      // 11/07 重新設計：圓角的復古小巴（紅色下半身＋奶油色上半身＋可愛的圓燈），原本是方盒子加半圓柱，作者覺得醜
      const cream = mat(0xf6ecd8);
      const red = mat(0x8a5a3c); // 11/07 作者：下半身改咖啡色
      const teal = mat(0xd9b07a); // 車頂掀頂：奶茶色，跟咖啡色比較搭
      const rbox = (w, h, d, r, m, x, y, z = 0) => add(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
      rbox(4.3, 0.95, 1.9, 0.28, red, 0, 0.82); // 下半身
      rbox(4.3, 1.25, 1.88, 0.42, cream, 0, 1.78); // 上半身（圓圓的車頂）
      rbox(4.34, 0.12, 1.92, 0.05, mat(0xfff8ec), 0, 1.25); // 中間的白色腰線
      rbox(2.6, 0.22, 1.7, 0.1, teal, -0.35, 2.47); // 車頂的掀頂
      // 車頭（+x）：大擋風玻璃、兩顆圓燈、小保險桿
      rbox(0.04, 0.6, 1.45, 0.02, glowMat(0xbfe6ff), 2.155, 1.82); // 擋風玻璃（貼在車頭上）
      for (const z of [-0.6, 0.6]) {
        add(new THREE.CircleGeometry(0.15, 16), glowMat(0xfff3c8), 2.161, 0.9, z).rotation.y = Math.PI / 2;
        add(new THREE.TorusGeometry(0.15, 0.025, 6, 16), mat(0xe8e2d6), 2.165, 0.9, z).rotation.y = Math.PI / 2;
      }
      add(new THREE.CircleGeometry(0.2, 3), mat(0xfff8ec), 2.162, 1.25, 0).rotation.y = Math.PI / 2; // 車頭的小 V 標
      rbox(0.18, 0.16, 1.95, 0.06, mat(0xe8e2d6), 2.2, 0.42);
      rbox(0.18, 0.16, 1.95, 0.06, mat(0xe8e2d6), -2.2, 0.42);
      // 側面：圓角小窗（亮著暖暖的燈）、門（門上一個圓窗）
      for (const sz of [1, -1]) {
        for (const x of [-1.5, -0.55]) {
          const w = rbox(0.75, 0.55, 0.04, 0.12, glowMat(0xffd98a), x, 1.85, sz * 0.95);
          w.scale.z = 1;
        }
      }
      rbox(0.75, 1.5, 0.05, 0.12, mat(0xe9dcc4), 1.2, 1.25, 0.955); // 門
      add(new THREE.CircleGeometry(0.17, 16), glowMat(0xffd98a), 1.2, 1.72, 0.985);
      for (const [x, z] of [[-1.35, 0.9], [1.35, 0.9], [-1.35, -0.9], [1.35, -0.9]]) wheel(x, z, 0.36);
      // 條紋遮陽棚（門那一側）＋兩根細柱＋小燈串
      // 短短的條紋遮陽棚（不會伸到隔壁帳篷）＋小燈串
      for (let i = 0; i < 6; i++) {
        const st = box(0.42, 0.04, 0.6, mat(i % 2 ? 0xfff3e2 : 0xe0a83a), -1.3 + i * 0.42, 2.32, 1.22);
        st.rotation.x = 0.22;
      }
      for (let i = 0; i < 7; i++) add(new THREE.IcosahedronGeometry(0.055, 0), glowMat([0xffd98a, 0xff9a8a, 0x9ad8ff][i % 3]), -1.4 + i * 0.37, 2.16 - Math.sin((i / 6) * Math.PI) * 0.16, 1.5);
      break;
    }
    case 'airstream': {
      // 11/07 改版（最貴的擺設，要看起來高級）：拋光鋁殼＋一圈圈鉚釘接縫、車頭環繞式車窗、
      // 薄荷色細腰線、輪罩、扇形邊遮陽棚＋燈串、車尾木頭露台（兩張躺椅、小桌燈、盆栽）
      const silver = mat(0xe8ecf0, { metalness: 0.22, roughness: 0.3 });
      const seam = mat(0xb8c0c8, { metalness: 0.3, roughness: 0.35 });
      const shell = add(new THREE.CapsuleGeometry(1.05, 2.8, 10, 24), silver, 0, 1.45, 0);
      shell.rotation.z = Math.PI / 2;
      shell.scale.set(1, 1, 0.85);
      // 鉚釘接縫（直的一圈一圈）
      for (const x of [-1.05, -0.35, 0.35, 1.05]) {
        const ring = add(new THREE.TorusGeometry(1.055, 0.012, 4, 32), seam, x, 1.45, 0);
        ring.rotation.y = Math.PI / 2;
        ring.scale.set(0.85, 1, 1);
      }
      // 薄荷色細腰線（左右兩側）
      for (const sz of [1, -1]) box(3.6, 0.07, 0.02, mat(0x6fc2b0), 0, 1.08, sz * 0.9);
      // 車頭環繞式車窗（深色玻璃帶）
      const wrap = add(new THREE.SphereGeometry(1.06, 24, 8, -Math.PI / 2.6, Math.PI / 1.3, 1.15, 0.38), glowMat(0x9fc4d8), 1.4, 1.45, 0);
      wrap.scale.set(1, 1, 0.86);
      // 側窗：圓角、有鉻框
      for (const sz of [1, -1]) {
        for (const x of [-1.15, -0.2]) {
          add(new RoundedBoxGeometry(0.62, 0.42, 0.05, 2, 0.12), seam, x, 1.75, sz * 0.875);
          add(new RoundedBoxGeometry(0.54, 0.34, 0.06, 2, 0.1), glowMat(0xffd98a), x, 1.75, sz * 0.88);
        }
      }
      // 門：鉻框＋圓窗
      add(new RoundedBoxGeometry(0.72, 1.5, 0.06, 2, 0.14), seam, 0.75, 1.2, 0.87);
      add(new RoundedBoxGeometry(0.62, 1.4, 0.07, 2, 0.12), mat(0xdfe5ea, { metalness: 0.2, roughness: 0.3 }), 0.75, 1.2, 0.875);
      add(new THREE.CircleGeometry(0.13, 16), glowMat(0xffd98a), 0.75, 1.62, 0.912);
      // 底盤、輪罩（輪子半藏起來比較有質感）
      box(4.2, 0.22, 1.5, mat(0x5a5f66), 0, 0.48);
      for (const z of [0.72, -0.72]) {
        wheel(-0.15, z, 0.36);
        // 輪罩：側面半圓的鋁板蓋住輪子上半部
        add(new THREE.CircleGeometry(0.44, 16, 0, Math.PI), mat(0xe8ecf0, { metalness: 0.22, roughness: 0.3, side: THREE.DoubleSide }), -0.15, 0.5, z * 1.24);
      }
      box(0.9, 0.08, 0.08, mat(0x3a3a3a), 2.75, 0.55); // 拖桿
      // 扇形邊遮陽棚（門那一側，短短的，不會伸到隔壁）＋燈串
      for (let i = 0; i < 7; i++) {
        const c = i % 2 ? 0xfff6ea : 0x6fc2b0;
        const st = box(0.42, 0.04, 0.55, mat(c), -1.0 + i * 0.42, 2.25, 1.15);
        st.rotation.x = 0.25;
        const sc = add(new THREE.CircleGeometry(0.21, 10, Math.PI, Math.PI), mat(c, { side: THREE.DoubleSide }), -1.0 + i * 0.42, 2.17, 1.42);
        sc.rotation.x = -0.1;
      }
      for (let i = 0; i < 9; i++) add(new THREE.IcosahedronGeometry(0.055, 0), glowMat([0xffd98a, 0xff9a8a, 0x9ad8ff][i % 3]), -1.0 + i * 0.32, 2.0 - Math.sin((i / 8) * Math.PI) * 0.18, 1.45);
      // 🪵 車尾木頭露台：兩張躺椅（兩個人坐也不擠）、小桌＋燈、盆栽
      box(1.5, 0.12, 2.5, wood, -2.75, 0.06, 0.15);
      for (let i = 0; i < 6; i++) box(0.02, 0.005, 2.5, dark, -3.45 + i * 0.28, 0.123, 0.15);
      // 躺椅並排、背靠拖車、面向車尾外面（兩張中間隔 1.4，兩個人坐不會撞）
      const lounge = (z) => {
        box(0.75, 0.1, 0.5, mat(0xf3ead8), -2.85, 0.35, z);
        const back = box(0.08, 0.5, 0.5, mat(0xf3ead8), -2.47, 0.6, z);
        back.rotation.z = -0.35;
        box(0.7, 0.06, 0.52, wood, -2.85, 0.27, z);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.025, 0.2, dark, -2.85 + sx * 0.3, 0.2, z + sz * 0.2, 5);
      };
      lounge(-0.55);
      lounge(0.85);
      cyl(0.17, 0.04, wood, -2.95, 0.5, 0.15, 12); // 兩張中間的小圓桌
      cyl(0.03, 0.36, dark, -2.95, 0.3, 0.15, 6);
      add(new THREE.SphereGeometry(0.07, 10, 8), glowMat(0xffe0a0), -2.95, 0.6, 0.15); // 桌燈
      g.userData.glow = { x: -2.95, y: 0.7, z: 0.15, color: 0xffd090 };
      for (const z of [-1.0, 1.3]) {
        cyl(0.13, 0.22, mat(0xc98a5a), -3.35, 0.23, z, 10);
        add(new THREE.IcosahedronGeometry(0.2, 0), mat(0x5f9a4f), -3.35, 0.48, z);
      }
      break;
    }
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
export const yardRadius = (id) => ({ jeep: 1.6, camper: 2.2, airstream: 2.4, tarp: 1.6, hammock: 1.4, canoe: 1.3, picnic: 1.0, bench: 0.95, bistro: 0.95, firestool: 0.9, swing: 1.35, jp_garden: 1.25, jp_fence: 0.9, jp_lantern: 0.4, jp_torii: 0.05, eu_lamp: 0.25, eu_planter: 0.45, eu_rosearch: 0.05, eu_fountain: 1.1, cn_redlanterns: 0.1, cn_lions: 0.8, cny_lion: 0.62, prank_box: 0.42, fruit_tub: 0.5, sakura_tree: 1.0, rain_path: 1.0, cn_bamboo: 0.7, cn_pavilion: 1.15, enn_yatai: 1.1, enn_mikoshi: 1.0 })[id] ?? 0.6; // ⛩️ 小鳥居中間走得過去
