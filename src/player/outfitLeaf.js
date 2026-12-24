import * as THREE from 'three';

/**
 * 🍃 葉子披風（12/24 22:28 作者「葉子很死板很不像，像一塊浮板」）：一片真的大葉子披在背上
 *   順著背包起來（不是平板）、中間凹下去、鋸齒邊、葉尖往外翹；葉脈和深淺畫在顏色裡；肩膀兩片小葉子當領子、脖子後面一小段葉柄
 *   整片一塊形狀、一種材質，不會多花效能
 */
const { PI } = Math;
const NU = 40;
const NV = 60;
/** at(u −1～1, v 0～1) → [x, y, z]；wv(v)＝半寬 */
function leaf(at, c1, c2, n = 6) {
  const base = new THREE.Color(c1);
  const dark = new THREE.Color(c2);
  const light = base.clone().lerp(new THREE.Color(0xe8f0a8), 0.42);
  const P = [];
  const C = [];
  const I = [];
  const q = new THREE.Color();
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i <= NU; i++) {
      const v = j / NV;
      const u = (i / NU) * 2 - 1;
      P.push(...at(u, v));
      // 葉脈：中間一條、兩邊斜斜的往下
      const a = Math.abs(u);
      const mid = Math.max(0, 1 - a / (0.07 * (1.2 - v * 0.7)));
      const s = (v - a * 0.2) * n;
      const side = Math.max(0, 1 - Math.abs(s - Math.round(s)) / 0.17) * (1 - a * 0.55) * (v < 0.93 ? 1 : 0);
      q.copy(base).lerp(dark, 0.1 + a * a * 0.4 + v * 0.12).lerp(light, Math.min(1, mid + side * side * 0.8) * 0.85);
      C.push(q.r, q.g, q.b);
      if (i < NU && j < NV) {
        const k = j * (NU + 1) + i;
        I.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const saw = (v, k) => 1 + 0.075 * ((v * k) % 1) - 0.03; // 鋸齒邊
const wide = (v) => Math.sin(PI * Math.min(1, 0.13 + v * 0.87) ** 0.82) ** 0.72;

export function buildLeafCape(add, o) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
  // 大葉子：上寬下尖，包著背
  add(
    leaf((u, v) => {
      const w = 0.37 * wide(v) * saw(v, 9);
      const r = 0.315 + 0.13 * Math.sin(Math.min(1, v * 1.15) * PI * 0.62) + 0.07 * Math.max(0, v - 0.78) * 4.2; // 肚子那邊鼓、葉尖翹
      const a = (u * w) / r;
      const cup = (1 - Math.abs(u)) * 0.028 * Math.sin(PI * v) - 0.012 * Math.sin((v - Math.abs(u) * 0.2) * 6 * PI * 2) * Math.abs(u) * (1 - v); // 中間凹、葉脈之間微微鼓起
      const R = r - cup;
      return [Math.sin(a) * R, 0.665 - v * 0.57 + Math.abs(u) * 0.035 * (1 - v), -0.02 - Math.cos(a) * R];
    }, o.c1, o.c2),
    m,
    0,
    0,
    0,
  );
  // 肩膀兩片小葉子（領子）
  for (const s of [-1, 1])
    add(
      leaf((u, v) => {
        const w = 0.1 * Math.sin(PI * Math.min(1, 0.1 + v * 0.9)) ** 0.7 * saw(v, 5);
        const a = PI - s * (0.12 + v * 1.25); // 從脖子後面往前繞
        const r = 0.33 + 0.02 * Math.sin(PI * v) + (1 - Math.abs(u)) * 0.012;
        return [Math.sin(a) * r, 0.625 + u * w - v * 0.05, -0.02 + Math.cos(a) * r];
      }, o.c1, o.c2, 4),
      m,
      0,
      0,
      0,
    );
  // 葉柄
  const stem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.64, -0.325), new THREE.Vector3(0.01, 0.7, -0.385), new THREE.Vector3(0.04, 0.735, -0.45)]), 10, 0.014, 7);
  add(stem, new THREE.MeshStandardMaterial({ color: new THREE.Color(o.c2).lerp(new THREE.Color(0xc8d080), 0.35), roughness: 0.7 }), 0, 0, 0);
}
