import * as THREE from 'three';

/**
 * ✨ 造型特效共用的小碎片（花瓣、竹葉、草莓、奶油花…）：同一種全部一次畫完，沒有在飄的時候什麼都不畫、不算
 *   shapes()＝第一次用到才做；回傳 { 名字: { geo, vc?（自己有顏色）, fall?（掉多快）, bounce?（會彈）, spin? } }
 */
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const m4 = new THREE.Matrix4();
const s3 = new THREE.Vector3();
export function createBits({ scene, shapes, max }) {
  let kinds = null;
  const make = () => {
    kinds = {};
    for (const [k, S] of Object.entries(shapes())) {
      const m = new THREE.InstancedMesh(S.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, vertexColors: !!S.vc }), max);
      m.count = 0;
      m.visible = m.frustumCulled = m.castShadow = m.receiveShadow = false;
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      kinds[k] = { m, S, list: [] };
      scene.add(m);
    }
  };
  return {
    /** 哪一種、從哪裡、往哪飛、多大、顏色、幾秒、晚幾秒出來、地面高度（會彈的才要） */
    add(k, p, v, size, col, life, wait = 0, floor = 0) {
      if (!kinds) make();
      const L = kinds[k].list;
      if (L.length >= max) L.shift();
      L.push({ p, v, size, col, life, floor, t: -wait, a: Math.random() * Math.PI * 2, b: 0.6 + Math.random() });
    },
    step(dt) {
      if (!kinds) return;
      for (const { m, S, list } of Object.values(kinds)) {
        if (!list.length && !m.visible) continue;
        const { fall = 0.62, slow = -0.28, drag = 1.3, sway = 0.12, spin = 1, bounce = 0 } = S;
        const f = Math.exp(-dt * drag);
        let n = 0;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.t += dt;
          if (p.t > p.life) {
            list.splice(i, 1);
            continue;
          }
          if (p.t < 0) continue;
          p.v.x *= f;
          p.v.z *= f;
          p.v.y = Math.max(slow, p.v.y - dt * fall);
          p.p.x += (p.v.x + Math.sin(p.t * 3 + p.a) * sway) * dt;
          p.p.y += p.v.y * dt;
          p.p.z += (p.v.z + Math.cos(p.t * 2.6 + p.a) * sway) * dt;
          if (bounce && p.p.y < p.floor + p.size && p.v.y < 0) (p.p.y = p.floor + p.size), (p.v.y *= -bounce);
          const k = Math.min(1, p.t / 0.2) * Math.min(1, (p.life - p.t) / 0.5);
          q.setFromEuler(e.set((p.t * 2.3 * p.b + p.a) * spin, p.t * 1.7 + p.a * 2, p.t * p.b * 2 * spin));
          m.setMatrixAt(n, m4.compose(p.p, q, s3.setScalar(p.size * k)));
          m.setColorAt(n++, p.col);
        }
        m.count = n;
        m.visible = n > 0;
        if (n) (m.instanceMatrix.needsUpdate = true), (m.instanceColor.needsUpdate = true);
      }
    },
    clear() {
      for (const k of Object.values(kinds ?? {})) (k.list.length = 0), (k.m.visible = false);
    },
  };
}
