import * as THREE from 'three';
import { foilMesh } from './balloonModels.js';

/**
 * 🎈 造型氣球怎麼飄（手拿的造型，kind 'foil'；st＝形狀，'trio'＝一束 3 顆）
 *   氣球在身體右邊的上方：走路、跑步往後拖，跳一下會往上彈，跳舞跟著左右搖；屋裡屋外都一樣
 *   線從右手往身體外面走再往上，不會穿過頭（跟風箏一樣的作法）
 */
const NO = new Set(['sleep', 'ride', 'pillion', 'drive', 'carpool', 'hug', 'carry']);
const HAND = new THREE.Vector3(0.46, 0.5, 0.16);
const N = 10;
/** 一束 3 顆：每一色的組合 [形狀, 色號] */
const TRIO = [
  [['heart', 0], ['star', 0], ['bunny', 0]],
  [['heart', 1], ['star', 1], ['bear', 1]],
  [['heart', 2], ['star', 2], ['whale', 0]],
];
const SPOT = [[0, 0, 0, 1], [0.34, 0.3, -0.1, 0.9], [-0.03, 0.52, -0.16, 0.9]]; // 三顆的位置、大小
let lineMat = null;
/** 圖鑑、小舖拍照、衣帽架用：氣球＋一小段線 */
export function buildFoilShow(st, c = 0) {
  const g = new THREE.Group();
  const list = st === 'trio' ? TRIO[c] ?? TRIO[0] : [[st, c]];
  list.forEach(([k, ci], i) => {
    const [x, y, z, s] = SPOT[i];
    const m = foilMesh(k, ci);
    m.position.set(x, y, z);
    m.scale.setScalar(s * 1.1);
    m.rotation.z = -x * 0.5;
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.05, -0.45, 0.05), new THREE.Vector3(x * 0.6 - 0.04, y * 0.5 - 0.25, z), new THREE.Vector3(x, y - 0.015, z)), 14, 0.004, 5), new THREE.MeshBasicMaterial({ color: 0xc9a98c }));
    g.add(m, line);
  });
  return g;
}
export function balloonOff(fox) {
  const b = fox.balloon;
  if (!b) return;
  for (const o of b.list) o.m.removeFromParent(), o.line.removeFromParent(), o.line.geometry.dispose();
  fox.balloon = null;
}
export function balloonOn(fox, key, st, c) {
  lineMat ??= Object.assign(new THREE.LineBasicMaterial({ color: 0xf0e2d0, transparent: true, opacity: 0.9 }), { userData: { shared: true } });
  const list = (st === 'trio' ? TRIO[c] ?? TRIO[0] : [[st, c]]).map(([k, ci]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const line = new THREE.Line(geo, lineMat);
    line.frustumCulled = false;
    const m = foilMesh(k, ci);
    fox.root.add(m, line);
    return { m, line };
  });
  fox.balloon = { key, list, p: new THREE.Vector3(0.62, 1.25, -0.05), v: new THREE.Vector3(), seed: Math.random() * 6, out: false };
}
export const balloonHand = (fox) => (fox.balloon?.out ? HAND : null);

const T = new THREE.Vector3();
const A = new THREE.Vector3();
export function balloonTick(fox, dt, t) {
  const b = fox.balloon;
  if (!b) return;
  b.out = !!fox.outfit?.hand?.visible && !fox._pupa && !NO.has(fox.pose);
  for (const o of b.list) o.m.visible = o.line.visible = b.out;
  if (!b.out) return void b.p.set(0.62, 1.15, -0.05);
  const P = fox.pose;
  const s = t * 1.1 + b.seed;
  const back = P === 'run' ? 0.5 : P === 'walk' ? 0.24 : 0;
  T.set(0.64 + Math.sin(s) * 0.035, 1.22 + Math.sin(s * 1.6) * 0.03 - back * 0.22, -0.06 - back + Math.cos(s * 0.8) * 0.03);
  if (P === 'dance') T.x += Math.sin(t * 5) * 0.09, (T.y += Math.abs(Math.sin(t * 5)) * 0.08);
  if (P === 'jump') T.y += 0.22;
  // 像彈簧一樣慢慢跟上，停下來會多晃一下
  const h = Math.min(dt, 0.05);
  b.v.addScaledVector(A.copy(T).sub(b.p), 26 * h).multiplyScalar(Math.exp(-4.2 * h));
  b.p.addScaledVector(b.v, h);
  b.p.x = Math.max(0.52, b.p.x);
  A.copy(fox.arms[1].position).applyMatrix4(fox.torso.matrix);
  const [x0, y0, z0] = [A.x + 0.02, A.y + 0.03, A.z + 0.04];
  b.list.forEach((o, i) => {
    const [dx, dy, dz, k] = SPOT[i];
    const w = Math.sin(s * 1.3 + i * 2) * 0.02 * (i ? 1 : 0);
    const [x2, y2, z2] = [b.p.x + dx + w, b.p.y + dy, b.p.z + dz];
    o.m.position.set(x2, y2, z2);
    o.m.scale.setScalar(k * 1.1);
    o.m.rotation.set((z0 - z2) * -0.35, Math.sin(s * 0.7 + i) * 0.22, -dx * 0.45 - b.v.x * 0.25 + Math.sin(s * 1.2 + i) * 0.05);
    const q = o.line.geometry.attributes.position;
    for (let j = 0; j < N; j++) {
      const u = j / (N - 1);
      const out = Math.sin(u * Math.PI) * 0.09; // 往身體外面彎，不碰到頭
      q.setXYZ(j, x0 + (x2 - x0) * u + out, y0 + (y2 - y0) * u, z0 + (z2 - z0) * u);
    }
    q.needsUpdate = true;
  });
}
