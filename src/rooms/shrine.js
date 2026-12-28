import * as THREE from 'three';
import { GlowLight } from '../scene/GlowLight.js'; // 裝飾小燈用光暈代替真的光源（效能）
import { makeSign } from './shared.js';
import { shrineModel } from './campSacred.js';
import { t } from '../i18n/i18n.js';

/** 一塊繪馬（五角形的小木牌＋紅繩） */
const EMA_SHAPE = new THREE.Shape([
  new THREE.Vector2(-0.11, -0.08),
  new THREE.Vector2(0.11, -0.08),
  new THREE.Vector2(0.11, 0.04),
  new THREE.Vector2(0, 0.1),
  new THREE.Vector2(-0.11, 0.04),
]);
const EMA_GEO = new THREE.ExtrudeGeometry(EMA_SHAPE, { depth: 0.015, bevelEnabled: false });
const EMA_MAT = new THREE.MeshStandardMaterial({ color: 0xe2c597, roughness: 1 });
const EMA_INK = new THREE.MeshBasicMaterial({ color: 0x8a3a2a });
// 🎆 12/6 跨年：活動期間第一張繪馬＝紅繩金邊（伺服器在那張繪馬記 ny: 1）
const EMA_GOLD_GEO = new THREE.ExtrudeGeometry(EMA_SHAPE, { depth: 0.01, bevelEnabled: false });
const EMA_GOLD = new THREE.MeshStandardMaterial({ color: 0xf2c14a, metalness: 0.6, roughness: 0.3, emissive: 0x4a3000 });
const EMA_ROPE_GEO = new THREE.TorusGeometry(0.035, 0.007, 6, 14);
const EMA_ROPE = new THREE.MeshStandardMaterial({ color: 0xd2392f, roughness: 0.6 });
function emaNY(e, on) {
  let d = e.userData.ny;
  if (on && !d) {
    d = new THREE.Group();
    const edge = new THREE.Mesh(EMA_GOLD_GEO, EMA_GOLD);
    edge.scale.set(1.18, 1.18, 1);
    edge.position.z = -0.004;
    d.add(edge);
    const rope = new THREE.Mesh(EMA_ROPE_GEO, EMA_ROPE);
    rope.position.set(0, 0.12, 0.008);
    d.add(rope);
    e.add(d);
    e.userData.ny = d;
  }
  if (d) d.visible = !!on;
}

/**
 * 地藏祈福處：石鳥居、三尊地藏、石燈籠、賽錢箱、繪馬架、供花。
 * 放在森林裡（不用換房間）。
 * @returns {{ group, colliders, front: THREE.Vector3, ringBell(), setWishes(list), update(dt, t) }}
 */
export function buildShrine() {
  const { group, bell, wheels } = shrineModel(); // 🎨 12/28 新外型（campSacred.js）
  // 石燈籠的光
  const lights = [-1.75, 1.75].map((x) => {
    const l = new GlowLight(0xffb866, 2.6, 6);
    l.position.set(x, 1.05, 0.5);
    l.castShadow = false;
    group.add(l);
    return l;
  });
  // 繪馬掛在右後方的架子上（兩根橫木高 0.85、1.25）
  const bars = [0.85, 1.25];
  const emaHolder = new THREE.Group();
  emaHolder.position.set(2.0, 0.1, -0.6);
  emaHolder.rotation.y = -0.6;
  group.add(emaHolder);
  const sign = makeSign(t('⛩️ 地藏祈福處'), { height: 0.26 });
  sign.position.set(0, 2.75, 0.9);
  group.add(sign);
  // 擋鏡頭用的方塊（看不到；拿整個模型去算太花效能）：地藏、鳥居上面、兩座燈籠、繪馬架
  const blocks = [[0, 0.75, -1.05, 2.3, 1.5, 0.7], [0, 2.05, 0.9, 2.5, 0.4, 0.26], [-1.75, 0.8, 0.5, 0.5, 1.4, 0.5], [1.75, 0.8, 0.5, 0.5, 1.4, 0.5], [2.0, 1.0, -0.6, 1.8, 1.5, 0.4, -0.6]].map(([x, y, z, w, h, d, ry = 0]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.visible = false;
    group.add(m);
    return m;
  });

  let bellSwing = 0;
  const emas = [];

  return {
    group,
    blocks,
    // 碰撞（相對於祈福處中心）：地藏、賽錢箱、鳥居柱、燈籠、繪馬架
    colliders: [
      { x: 0, z: -1.0, r: 1.0 },
      { x: 0, z: -0.2, r: 0.42 },
      { x: -0.85, z: 0.9, r: 0.18 },
      { x: 0.85, z: 0.9, r: 0.18 },
      { x: -1.75, z: 0.5, r: 0.3 },
      { x: 1.75, z: 0.5, r: 0.3 },
      { x: 2.0, z: -0.6, r: 0.5 },
    ],
    /** 參拜的位置（鳥居前） */
    front: new THREE.Vector3(0, 0, 1.6),

    ringBell() {
      bellSwing = 1;
    },

    /** 依願望數量掛上繪馬（最多 24 塊） */
    setWishes(list) {
      const n = Math.min(24, list.length);
      while (emas.length < n) {
        const i = emas.length;
        const e = new THREE.Group();
        const plaque = new THREE.Mesh(EMA_GEO, EMA_MAT);
        plaque.castShadow = true;
        e.add(plaque);
        // 木牌上的幾筆「字」
        for (let k = 0; k < 2; k++) {
          const ink = new THREE.Mesh(new THREE.PlaneGeometry(0.12 - k * 0.04, 0.012), EMA_INK);
          ink.position.set(0, 0.0 - k * 0.03, 0.017);
          e.add(ink);
        }
        const row = i % 2;
        const col = Math.floor(i / 2);
        e.position.set(-0.68 + (col % 12) * 0.124, bars[row] - 0.12, 0.04);
        e.rotation.z = (Math.random() - 0.5) * 0.2;
        e.userData.phase = Math.random() * 6;
        emaHolder.add(e);
        emas.push(e);
      }
      while (emas.length > n) emaHolder.remove(emas.pop());
      const last = list.slice(-n);
      emas.forEach((e, i) => emaNY(e, !!last[i]?.ny));
    },

    update(dt, t) {
      bellSwing *= Math.exp(-1.5 * dt);
      bell.rotation.z = Math.sin(t * 9) * 0.22 * bellSwing;
      lights.forEach((l, i) => (l.intensity = 2.6 * (0.9 + Math.sin(t * 3.1 + i * 2) * 0.06)));
      wheels.forEach((w, i) => (w.rotation.z -= dt * (0.9 + 0.8 * Math.sin(t * 0.5 + i * 1.7)))); // 風車跟著風忽快忽慢
      for (const e of emas) e.rotation.x = Math.sin(t * 1.3 + e.userData.phase) * 0.12; // 隨風輕輕晃
    },
  };
}
