import * as THREE from 'three';

/**
 * 💠 繡球花（4/1 春雨系列共用：帳篷、門口小徑、花瓶、雨靴花盆）
 *   k＝bakeColors.js 的 kit()；一朵小花只有 21 個面，一整球幾百面，手機不會卡
 */
export const HY = [0x8fb4f0, 0xb39ae6, 0xf4a6c6, 0x9fd0f2, 0xcdb4f2, 0xf9c6d8];
const LEAF = 0x5a9c62;
const GREEN = 0x6fb36a;
const UP = new THREE.Vector3(0, 0, 1);
const c1 = new THREE.Color();
const q1 = new THREE.Quaternion();
const e1 = new THREE.Euler();
const d1 = new THREE.Vector3();
/** 四片花瓣的小花：中間鼓一點 */
function floret(r, R) {
  const p = [0, 0, r * 0.22];
  const ix = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const q = r * [0.42, 0.9, 1, 0.9][i % 4];
    p.push(Math.cos(a) * q, Math.sin(a) * q, (-q * q) / (1.7 * R)); // 花瓣順著球往後彎，邊邊才不會翹起來
    ix.push(0, i + 1, ((i + 1) % 16) + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** 一球花：r 半徑、c 顏色、n 小花的數量 */
export function hydrangea(k, x, y, z, r, c, seed = 1, n = 30) {
  k.ball(r * 0.88, c1.set(c).multiplyScalar(0.72).getHex(), x, y, z, { seg: 12, seg2: 8 });
  const size = r * Math.min(0.42, 1.75 / Math.sqrt(n));
  const top = 0.93 + (size / r) * 0.225;
  for (let i = 0; i < n; i++) {
    const v = 1 - (2 * (i + 0.5)) / n;
    if (v < -0.6) continue;
    const s = Math.sqrt(1 - v * v);
    const a = i * 2.39996 + seed;
    d1.set(Math.cos(a) * s, v, Math.sin(a) * s);
    e1.setFromQuaternion(q1.setFromUnitVectors(UP, d1));
    const rot = [e1.x, e1.y, e1.z];
    const col = c1.set(c).offsetHSL((((i * 7) % 5) - 2) * 0.006, 0, (((i * 3) % 5) - 2) * 0.032).getHex();
    k.add(floret(size, r), col, x + d1.x * r * 0.93, y + d1.y * r * 0.93, z + d1.z * r * 0.93, { r: rot });
    k.add(new THREE.CircleGeometry(size * 0.15, 5), 0xfff6d8, x + d1.x * r * top, y + d1.y * r * top, z + d1.z * r * top, { r: rot });
  }
}
/** 一片葉子（從中心往外斜斜張開） */
export function leafAt(k, x, y, z, s, ry, rx = 0.5, c = LEAF, seg = 8) {
  e1.set(rx, ry, 0, 'YXZ');
  e1.reorder('XYZ');
  k.ball(0.16 * s, c, x, y, z, { s: [1, 0.14, 1.6], r: [e1.x, e1.y, e1.z], seg, seg2: Math.round(seg * 0.75) });
}
const SPOTS = [[0, 0.72, 0.05, 0.25], [-0.34, 0.55, 0.18, 0.22], [0.34, 0.56, 0.14, 0.23], [-0.12, 0.5, 0.4, 0.2], [0.2, 0.46, 0.42, 0.18], [-0.3, 0.62, -0.22, 0.2], [0.26, 0.64, -0.24, 0.2]];
/** 一叢繡球花：cs 三種顏色、s 大小；many＝幾球 */
export function hydBush(k, x, z, s, cs, seed = 0, { y = 0, many = 7, n = 24 } = {}) {
  k.ball(0.42 * s, 0x4f8c57, x, y + 0.3 * s, z, { s: [1.25, 0.8, 1.1], seg: 12, seg2: 8 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed;
    leafAt(k, x + Math.cos(a) * 0.5 * s, y + (0.2 + (i % 3) * 0.07) * s, z + Math.sin(a) * 0.44 * s, 1.15 * s, -a + Math.PI / 2, 0.35, i % 2 ? LEAF : GREEN);
  }
  SPOTS.slice(0, many).forEach(([a, b, c, r], i) => hydrangea(k, x + a * s, y + b * s, z + c * s, r * s, cs[i % cs.length], i + seed, n));
}
