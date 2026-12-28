import * as THREE from 'three';
import { cropModel } from './cropModels.js';
import { CROP_BY_ID, slotLocal } from '../game/garden.js';

/** 小菜園的 3D：一格土＋依生長階段變化的作物（1 剛發芽、2 長大中、3 可以收成） */
const mats = new Map();
const m = (c, extra) => {
  const k = `${c}|${extra ? JSON.stringify(extra) : ''}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...extra }));
  return mats.get(k);
};
/** 菜園：開墾了幾格就有幾塊土（兩排，每排 3 格），還沒開墾的是草地 */
export function buildSoil(n = 3) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const p = slotLocal(i, n);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, n > 6 ? 0.36 : 0.4), m(0x6a4a32));
    soil.position.set(p.x, 0.03, p.z);
    g.add(soil);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, n > 6 ? 0.29 : 0.32), m(0x5a3c26));
    top.position.set(p.x, 0.07, p.z);
    g.add(top);
  }
  return g;
}

/** 一株作物（模型在 cropModels.js） */
export function buildCrop(id, stage) {
  const c = CROP_BY_ID[id];
  return c && stage ? cropModel(id, stage, c.color) : new THREE.Group();
}

/**
 * 🎋 12/18 竹瓜棚（蓋在一格菜園上）：兩個 A 字竹架＋上面一根橫的
 *   left：還能用幾次（剩 1 次 → 竹子變黃、有一根歪；0 → 壞了：一邊倒下來）
 */
export function buildTrellis(left) {
  const g = new THREE.Group();
  const old = left <= 1;
  const broke = left <= 0;
  const bam = m(old ? 0xc8b06a : 0x8ab04a);
  const knot = m(old ? 0xa08a4a : 0x6a8a3a);
  const H = 0.5;
  const pole = (x0, z0, x1, y1, z1) => {
    const len = Math.hypot(x1 - x0, y1, z1 - z0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, len, 5), bam);
    p.position.set((x0 + x1) / 2, y1 / 2 + 0.06, (z0 + z1) / 2);
    p.lookAt(new THREE.Vector3(x1, y1 + 0.06, z1).add(g.position));
    p.rotateX(Math.PI / 2);
    g.add(p);
    for (const f of [0.33, 0.66]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 5), knot); // 竹節
      k.position.set(x0 + (x1 - x0) * f, 0.06 + y1 * f, z0 + (z1 - z0) * f);
      k.quaternion.copy(p.quaternion);
      g.add(k);
    }
  };
  for (const z of [-0.13, 0.13]) {
    const fallen = broke && z > 0;
    if (fallen) {
      // 壞掉：這一邊倒在土上
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.5, 5), bam);
      p.rotation.z = Math.PI / 2 - 0.15;
      p.position.set(0.02, 0.1, z + 0.04);
      g.add(p);
      continue;
    }
    pole(-0.16, z, -0.02, H, z + (old && z < 0 ? 0.04 : 0));
    pole(0.16, z, 0.02, H, z);
  }
  if (!broke) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 5), bam);
    top.rotation.x = Math.PI / 2;
    top.position.set(0, H + 0.05, 0);
    if (old) top.rotation.z = 0.08;
    g.add(top);
    for (const y of [0.22, 0.36]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.34, 4), bam);
      bar.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) {
        const b2 = bar.clone();
        b2.position.set(sx * (0.16 - (0.14 * (y - 0.06)) / H), y, 0);
        g.add(b2);
      }
    }
  } else {
    // 壞了：上面掛一個小 ⚠️ 牌子
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.01), m(0xf2c94e));
    sign.position.set(-0.1, 0.42, -0.13);
    sign.rotation.z = 0.2;
    g.add(sign);
  }
  return g;
}
