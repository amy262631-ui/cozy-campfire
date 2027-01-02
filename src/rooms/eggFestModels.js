import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { eggMesh } from '../scene/eggArt.js';

/** 🥚 彩蛋節的小桌子、藏蛋的草叢、彩蛋展示架（⚡ 木頭那些合成一塊，蛋共用形狀和花紋） */
const TAU = Math.PI * 2;
const PI = Math.PI;
const W = 0xd9ad74;
const W2 = 0xb98a54;
const CREAM = 0xfff6ea;
const LEAF = [0x7fb069, 0x5f9455];
const MAT = () => (MAT.m ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
const tube = (k, pts, r, c, n = 12) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6), c);
const tuft = (k, x, z, s, n = 6) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    k.ball(1, LEAF[i % 2], x + Math.cos(a) * 0.07 * s, 0.07 * s, z + Math.sin(a) * 0.06 * s, { s: [0.028 * s, 0.11 * s, 0.02 * s], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], seg: 6, seg2: 5 });
  }
};
const GEO = {};
const once = (id, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    GEO[id] = k.geo();
  }
  const m = new THREE.Mesh(GEO[id], MAT());
  m.userData.keepGeo = true;
  return m;
};
/** 藏蛋用的一叢草：蛋後面高、前面矮，看得到花紋 */
export const eggTuft = () =>
  once('tuft', (k) => {
    for (const [x, z, s] of [[-0.15, -0.06, 1.35], [0.14, -0.08, 1.5], [0.17, 0.1, 0.8], [-0.12, 0.13, 0.62]]) tuft(k, x, z, s);
  });

/** 🎨 畫蛋小桌子：正面 +z */
export function buildEggTable() {
  const g = new THREE.Group();
  g.add(
    once('table', (k) => {
      k.box(1.25, 0.06, 0.68, W, 0, 0.62, 0);
      k.box(1.15, 0.1, 0.58, W2, 0, 0.56, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.035, 0.03, 0.56, W, x * 0.52, 0.28, z * 0.25, { seg: 9 });
      for (let i = 0; i < 9; i++) {
        const x = -0.52 + i * 0.13;
        const c = i % 2 ? CREAM : 0xa9d3f0;
        k.box(0.13, 0.012, 0.72, c, x, 0.656, 0);
        k.box(0.13, 0.1, 0.012, c, x, 0.605, 0.362);
        k.ball(0.016, CREAM, x, 0.55, 0.364, { seg: 6, seg2: 5 });
      }
      // 白蛋籃
      k.cyl(0.17, 0.13, 0.13, W, -0.4, 0.73, -0.08, { seg: 20 });
      for (const y of [0.03, 0.07, 0.11]) k.ring(0.137 + y * 0.27, 0.012, W2, -0.4, 0.665 + y, -0.08, { r: [PI / 2, 0, 0], seg: 20 });
      for (const [x, z, y] of [[-0.07, 0.05, 0.17], [0.075, 0.05, 0.17], [0, -0.075, 0.17], [0, 0.02, 0.23]]) k.ball(0.07, 0xfff8ec, -0.4 + x, 0.665 + y, -0.08 + z, { s: [1, 1.25, 1], r: [0.5, 0, x * 4], seg: 12, seg2: 9 });
      // 顏料、畫筆
      [0xffd05e, 0xf58a8a, 0x8fc3ea, 0x8fcf8a].forEach((c, i) => {
        const [x, z] = [0.12 + (i % 2) * 0.15, -0.2 + (i > 1 ? 0.15 : 0)];
        k.cyl(0.055, 0.05, 0.085, 0xffffff, x, 0.7075, z, { seg: 12 });
        k.cyl(0.047, 0.047, 0.012, c, x, 0.748, z, { seg: 12 });
      });
      k.cyl(0.055, 0.05, 0.12, 0xf6c95a, 0.47, 0.725, -0.14, { seg: 12 });
      for (const [x, z, c] of [[-0.02, 0, 0xf58a8a], [0.02, 0.015, 0x8fc3ea], [0, -0.02, 0x8fcf8a]]) {
        const at = { p: [0.47 + x, 0.765, -0.14 + z], r: [z * 9, 0, -x * 9] };
        k.cyl(0.008, 0.008, 0.2, W2, 0, 0.08, 0, { at, seg: 5 });
        k.ball(0.018, c, 0, 0.2, 0, { at, s: [0.8, 1.6, 0.8], seg: 7, seg2: 5 });
      }
      for (const [x, z] of [[-0.13, 0.17], [0.1, 0.2], [0.34, 0.17]]) k.cyl(0.056, 0.036, 0.055, 0xffffff, x, 0.692, z, { seg: 14 });
      for (const x of [-0.56, 0.56]) k.cyl(0.018, 0.018, 1.35, W, x, 0.68, -0.28, { seg: 7 });
      tube(k, [[-0.56, 1.34, -0.28], [-0.28, 1.22, -0.28], [0, 1.18, -0.28], [0.28, 1.22, -0.28], [0.56, 1.34, -0.28]], 0.008, W2);
      tuft(k, -0.66, 0.3, 0.9);
      tuft(k, 0.68, 0.22, 0.9);
    }),
  );
  const egg = (k, c, r, x, y, z) => {
    const e = eggMesh(k, c, r);
    e.position.set(x, y, z);
    g.add(e);
  };
  egg(2, 2, 0.078, -0.13, 0.695, 0.17), egg(0, 0, 0.078, 0.1, 0.695, 0.2), egg(5, 5, 0.078, 0.34, 0.695, 0.17);
  [[0, 0], [1, 1], [3, 3], [2, 2], [4, 4], [6, 6], [5, 5]].forEach(([k, c], i) => {
    const u = (i + 0.7) / 7.4;
    egg(k, c, 0.055, -0.56 + 1.12 * u, 1.34 - 0.16 * (1 - (2 * u - 1) ** 2) - 0.15, -0.27);
  });
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}

/** 🧺 彩蛋展示架（集滿 8 種花紋送；家具 egg_stand） */
export function buildEggStand(g) {
  const base = once('stand', (k) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.2, 0), sh.lineTo(0.2, 0), sh.quadraticCurveTo(0.2, 0.16, 0.12, 0.2), sh.quadraticCurveTo(0.06, 0.25, 0.04, 0.4), sh.quadraticCurveTo(0, 0.5, -0.1, 0.48), sh.quadraticCurveTo(-0.2, 0.46, -0.2, 0.36), sh.closePath();
    for (const s of [-1, 1]) k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }), W, s * 0.5 + 0.015, 0, 0, { r: [0, -PI / 2, 0] });
    for (const [y, z, d] of [[0.1, 0.07, 0.19], [0.3, -0.09, 0.17]]) k.box(1, 0.035, d, CREAM, 0, y, z), k.box(1, 0.055, 0.02, W, 0, y, z + d / 2);
    for (let i = 0; i < 8; i++) k.ring(0.046, 0.013, 0xf3d6a2, -0.345 + (i % 4) * 0.23, i < 4 ? 0.132 : 0.332, i < 4 ? 0.07 : -0.09, { r: [PI / 2, 0, 0], seg: 14 });
    tube(k, [[-0.5, 0.43, -0.1], [-0.3, 0.58, -0.1], [0, 0.63, -0.1], [0.3, 0.58, -0.1], [0.5, 0.43, -0.1]].map(([x, y, z]) => [x, y + 0.02, z]), 0.016, W2, 16);
    for (const s of [-1, 1]) k.ball(0.06, 0xf6c95a, s * 0.062, 0.655, -0.08, { s: [1.2, 0.75, 0.42], r: [0, 0, s * 0.3], seg: 12 });
    k.ball(0.024, 0xe0a63a, 0, 0.655, -0.065, { seg: 9, seg2: 7 });
    for (let i = 0; i < 8; i++) {
      const u = ((i + 0.5) / 8) * 2 - 1;
      if (Math.abs(u) > 0.2) k.ball(0.035, LEAF[i % 2], u * 0.46, 0.655 - u * u * 0.19, -0.085, { s: [1, 0.35, 0.5], r: [0, 0, -u * 0.9], seg: 7, seg2: 5 });
    }
  });
  g.add(base);
  for (let i = 0; i < 8; i++) {
    const e = eggMesh(i, i === 7 ? 3 : i, 0.076);
    e.position.set(-0.345 + (i % 4) * 0.23, i < 4 ? 0.122 : 0.322, i < 4 ? 0.07 : -0.09);
    g.add(e);
  }
  return [base.geometry, base.material];
}
