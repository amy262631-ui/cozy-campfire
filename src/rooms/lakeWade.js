import * as THREE from 'three';
import { aquaOpen } from '../game/aquatic.js';
import { DOCK_HALF } from '../game/boats.js';

/**
 * 🌊 湖畔淺灘（作者 12/12「走進淺灘撈」；跟水產一起 12/18 開）
 *   岸邊原本是一段乾的斜坡（z 0～1.6），水邊在 z 0 外面 → 改成真的淺水：
 *     湖底 bedY(z)：z 0.2 以外約 -0.62，往岸邊慢慢變淺，z 1.6 接回草地（水面 -0.35 → 水大約 1.1 的地方上岸）
 *   可以走到 z 0.3（WADE_MIN_Z），角色跟著湖底往下沉 → 水淹到小腿（水面不透明，下半截自然看不到）
 *   走動時腳邊一圈一圈的水花（自己、別人都有；圈圈先做好重複用，不每幀 new）
 *
 *   wadeOn()        今天開了沒（12/18；網址 ?aqua=1）
 *   bedY(z)         湖底高度（岸邊地形、角色高度、水母位置都用這個）
 *   wadeY(x, z)     站在這裡的角色高度（碼頭上、草地上＝0）
 *   createWadeFx(group, waterY) → { update(dt, list) }  list：[{ id, x, z, y }]
 */
export const wadeOn = () => aquaOpen();
export const WADE_MIN_Z = 0.05; // 加上角色半徑大約走到 z 0.35（水深 25 公分左右）
// 🐛 12/13 玩家：岸上走不下去 → 岸邊（z ≥ 1.6）和淺灘（z ≤ 1.8）扣掉角色半徑以後中間有一段缺口（1.45～1.95），
//   只能從碼頭繞下去 → 淺灘往岸上多蓋一段（到 2.6），兩塊重疊，哪裡都能直接走下去
/** 🏖️ 12/18 作者「碼頭海岸線左右都延伸一些，太短」：岸邊、淺灘左右 9 → 14 公尺 */
export const LAKE_HALF = 14;
export const WADE_AREA = { type: 'rect', minX: -LAKE_HALF, maxX: LAKE_HALF, minZ: WADE_MIN_Z, maxZ: 2.6 };

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const bedY = (z) => -0.62 + 0.57 * smooth(0.2, 1.62, z);
export function wadeY(x, z) {
  if (z >= 1.6) return 0;
  if (Math.abs(x) <= DOCK_HALF) return 0; // 碼頭上
  return Math.min(0, bedY(z));
}

export function createWadeFx(group, waterY) {
  const rings = Array.from({ length: 14 }, () => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.14, 20), new THREE.MeshBasicMaterial({ color: 0xd8e8ff, transparent: true, opacity: 0, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    r.visible = false;
    group.add(r);
    return { r, t: 1 };
  });
  const last = new Map(); // id → { x, z, cd }
  const ring = (x, z, big) => {
    const s = rings.find((q) => q.t >= 1) ?? rings[0];
    s.t = big ? -0.2 : 0;
    s.r.visible = true;
    s.r.position.set(x, waterY + 0.012, z);
  };
  return {
    /** list：這一幀湖畔的角色（自己＋別人）；在水裡又有在走 → 每 0.28 秒一圈；剛踩進水裡 → 一圈大的 */
    update(dt, list) {
      for (const p of list) {
        const inWater = p.y < waterY - 0.02;
        const o = last.get(p.id) ?? { x: p.x, z: p.z, cd: 0, w: false };
        const moved = Math.hypot(p.x - o.x, p.z - o.z) > 0.004;
        o.cd -= dt;
        if (inWater && !o.w) ring(p.x, p.z, true);
        else if (inWater && moved && o.cd <= 0) ring(p.x, p.z, false), (o.cd = 0.28);
        o.x = p.x;
        o.z = p.z;
        o.w = inWater;
        last.set(p.id, o);
      }
      if (last.size > list.length + 20) last.clear(); // 走掉的人不要一直留著
      for (const s of rings) {
        if (s.t >= 1) continue;
        s.t = Math.min(1, s.t + dt / 1.1);
        const u = Math.max(0, s.t);
        s.r.scale.setScalar(1 + u * 4);
        s.r.material.opacity = (1 - u) * 0.55;
        if (s.t >= 1) s.r.visible = false;
      }
    },
  };
}
