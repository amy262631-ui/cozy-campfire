import * as THREE from 'three';

/**
 * ✨ 小亮片（作者 11/29：月票調色釣竿的特效——甩竿的光尾巴、釣到魚時亮片爆開）
 * 一組固定數量的小八面體輪流用（不會一直新增物件，不會卡）
 *   emit(pos, colors, n, { speed, up, life, size })：在 pos（parent 的座標）噴 n 顆
 *   update(dt)：每幀呼叫
 */
export function makeSparks(parent, max = 60) {
  const geo = new THREE.OctahedronGeometry(1, 0);
  const pool = [];
  for (let i = 0; i < max; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 6;
    m.userData = { v: new THREE.Vector3(), life: 0, max: 1, size: 0.03 };
    parent.add(m);
    pool.push(m);
  }
  let next = 0;
  return {
    emit(pos, colors = [0xffffff], n = 10, { speed = 1.2, up = 1, life = 0.9, size = 0.03 } = {}) {
      for (let i = 0; i < n; i++) {
        const m = pool[next];
        next = (next + 1) % pool.length;
        const u = m.userData;
        m.position.copy(pos);
        const a = Math.random() * Math.PI * 2;
        const e = (Math.random() - 0.3) * Math.PI * 0.5;
        u.v.set(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.6 + up * 0.5, Math.sin(a) * Math.cos(e)).multiplyScalar(speed * (0.4 + Math.random() * 0.8));
        u.life = u.max = life * (0.7 + Math.random() * 0.6);
        u.size = size * (0.7 + Math.random() * 0.7);
        m.material.color.setHex(colors[(Math.random() * colors.length) | 0]);
        m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        m.visible = true;
      }
    },
    update(dt) {
      for (const m of pool) {
        const u = m.userData;
        if (!m.visible) continue;
        u.life -= dt;
        if (u.life <= 0) {
          m.visible = false;
          continue;
        }
        u.v.y -= 1.6 * dt;
        m.position.addScaledVector(u.v, dt);
        m.rotation.x += dt * 4;
        m.rotation.y += dt * 3;
        const k = u.life / u.max;
        m.material.opacity = Math.min(1, k * 1.6);
        m.scale.setScalar(u.size * (0.5 + k * 0.5));
      }
    },
  };
}
