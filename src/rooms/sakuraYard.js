import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { PINKS } from '../game/furnitureSakura.js';

/**
 * 🌸 門口櫻花樹（作者 12/23 看過模擬圖；3/1 開賣，買了永久）：正面朝 +z，樹下長椅坐兩個人，花瓣一直飄
 *   ⚡ 樹幹、長椅一塊，樹冠（微微發光）一塊，飄的花瓣一塊；形狀整個營地共用
 */
const BARK = 0x6a4636;
const N = 12;
let GEO = null;
let MAT = null;
function shared() {
  if (GEO) return;
  const v = (...a) => new THREE.Vector3(...a);
  const b = kit();
  const K = 0.8;
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0, 0), v(0.1, 0.64, 0), v(-0.04, 1.2, 0), v(0.08, 1.68, 0)]), 14, 0.12, 9), BARK);
  for (const [x, y, z] of [[0.95, 2.1, 0.1], [-0.95, 2, 0.1], [0.3, 2.2, -0.7]]) b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0.96, 0), v(x * 0.4, 1.32, z * 0.4), v(x * K, y * K, z * K)]), 9, 0.056, 7), BARK);
  b.cyl(0.85, 0.9, 0.1, 0x8fbf7f, 0, 0.05, 0, { seg: 26 });
  b.box(1.5, 0.08, 0.4, 0xc99a66, 0, 0.42, 0.95);
  for (const x of [-0.55, 0.55]) b.box(0.1, 0.38, 0.32, BARK, x, 0.19, 0.95);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + Math.sin(i * 7);
    const d = 0.25 + ((i * 37) % 26) / 26;
    const onGrass = d < 0.82;
    b.ball(0.045, PINKS[i % 5], Math.sin(a) * d, onGrass ? 0.105 : 0.012, Math.cos(a) * d, { s: [1, 0.12, 0.65], r: [0, i, 0], seg: 6, seg2: 4 });
  }
  for (const [x, y] of [[-0.62, 1.45], [0.75, 1.5]]) b.cyl(0.01, 0.01, 0.3, BARK, x, y + 0.25, 0.35, { seg: 5 });
  const c = kit();
  [[0, 2.75, 0, 0.95], [1, 2.35, 0.15, 0.75], [-1, 2.3, 0.1, 0.78], [0.2, 3.25, -0.3, 0.68], [-0.45, 2.95, 0.55, 0.66], [0.5, 2.7, 0.7, 0.6], [-0.2, 2.5, -0.8, 0.7], [1.45, 2.05, 0.1, 0.45], [-1.5, 2, 0.2, 0.42]].forEach(([x, y, z, r], i) => c.ball(r * K, PINKS[i % 5], x * K, y * K, z * K, { s: [1, 0.9, 1], seg: 16, seg2: 11 }));
  const l = kit();
  for (const [x, y] of [[-0.62, 1.45], [0.75, 1.5]]) l.ball(0.13, 0xffd9a8, x, y, 0.35, { s: [1, 0.85, 1], seg: 12, seg2: 8 });
  const p = kit();
  p.ball(0.045, 0xffc4da, 0, 0, 0, { s: [1, 0.12, 0.65], seg: 6, seg2: 4 });
  GEO = { base: b.geo(), crown: c.geo(), lamp: l.geo(), petal: p.geo() };
  MAT = {
    base: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    crown: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0x7a4258, emissiveIntensity: 0.45 }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
}

export function buildSakuraTree(g) {
  shared();
  const part = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.keepGeo = true; // 整個營地共用，帳篷收起來時不要丟掉
    g.add(m);
    return m;
  };
  part(GEO.base, MAT.base);
  part(GEO.crown, MAT.crown);
  part(GEO.lamp, MAT.lamp);
  const fall = new THREE.InstancedMesh(GEO.petal, MAT.lamp, N);
  fall.userData.keepGeo = true;
  fall.frustumCulled = false;
  g.add(fall);
  const o = new THREE.Object3D();
  g.userData.tick = (_dt, t) => {
    for (let i = 0; i < N; i++) {
      const f = (t * (0.11 + (i % 3) * 0.02) + i / N) % 1;
      const a = i * 2.4;
      const r = 0.45 + ((i * 5) % 7) * 0.12;
      o.position.set(Math.sin(a) * r + Math.sin(t * 0.9 + i) * 0.12, 1.75 * (1 - f) + 0.03, Math.cos(a) * r + 0.15);
      o.rotation.set(t * 1.3 + i, t * 0.8 + i * 2, Math.sin(t + i));
      o.updateMatrix();
      fall.setMatrixAt(i, o.matrix);
    }
    fall.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0, 0);
}
