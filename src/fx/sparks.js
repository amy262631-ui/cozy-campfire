import * as THREE from 'three';

/**
 * ✨ 小亮片（作者 11/29：月票調色釣竿的特效——甩竿的光尾巴、釣到魚時亮片爆開）
 * ⚡ 作者 11/29「注意卡頓」：改成一個 InstancedMesh（原本每顆一個物件、各自一個材質；現在整組只畫一次）
 *   emit(pos, colors, n, { speed, up, life, size })：在 pos（parent 的座標）噴 n 顆
 *   update(dt)：每幀呼叫；沒有亮片在飛的時候什麼都不做
 */
export function makeSparks(parent, max = 60) {
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), max);
  mesh.frustumCulled = false; // 亮片會飛來飛去，不要因為原本的邊界被裁掉
  mesh.renderOrder = 6;
  mesh.visible = false;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < max; i++) {
    mesh.setMatrixAt(i, zero);
    mesh.setColorAt(i, new THREE.Color(0xffffff));
  }
  parent.add(mesh);
  const P = Array.from({ length: max }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0, max: 1, size: 0.03 }));
  const col = new THREE.Color();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  let next = 0;
  let alive = 0;
  return {
    emit(pos, colors = [0xffffff], n = 10, { speed = 1.2, up = 1, life = 0.9, size = 0.03 } = {}) {
      for (let i = 0; i < n; i++) {
        const j = next;
        next = (next + 1) % max;
        const u = P[j];
        if (u.life <= 0) alive++;
        u.p.copy(pos);
        const a = Math.random() * Math.PI * 2;
        const e = (Math.random() - 0.3) * Math.PI * 0.5;
        u.v.set(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.6 + up * 0.5, Math.sin(a) * Math.cos(e)).multiplyScalar(speed * (0.4 + Math.random() * 0.8));
        u.life = u.max = life * (0.7 + Math.random() * 0.6);
        u.size = size * (0.7 + Math.random() * 0.7);
        u.r.set(Math.random() * 3, Math.random() * 3, 0);
        mesh.setColorAt(j, col.setHex(colors[(Math.random() * colors.length) | 0]));
      }
      mesh.instanceColor.needsUpdate = true;
      mesh.visible = true;
    },
    update(dt) {
      if (!alive) return;
      alive = 0;
      for (let j = 0; j < max; j++) {
        const u = P[j];
        if (u.life <= 0) continue;
        u.life -= dt;
        if (u.life <= 0) {
          mesh.setMatrixAt(j, zero);
          continue;
        }
        alive++;
        u.v.y -= 1.6 * dt;
        u.p.addScaledVector(u.v, dt);
        u.r.x += dt * 4;
        u.r.y += dt * 3;
        const k = u.life / u.max;
        mesh.setMatrixAt(j, m4.compose(u.p, q.setFromEuler(u.r), sc.setScalar(u.size * (0.3 + k * 0.7))));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (!alive) mesh.visible = false;
    },
  };
}
