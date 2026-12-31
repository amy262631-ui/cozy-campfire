/** ☕ 熱可可杯：奶油色杯子、可可、兩顆棉花糖合成一塊，加兩縷熱氣；形狀和材質大家共用（不要 dispose） */
import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

let geo = null;
let mat = null;
let puff = null;
let puffMat = null;

export function buildCocoaMug() {
  if (!geo) {
    const k = kit();
    k.cyl(0.056, 0.048, 0.088, 0xfff1d8, 0, 0, 0, { seg: 18 }); // 杯身
    k.ring(0.054, 0.0055, 0xffe0b0, 0, 0.045, 0, { r: [Math.PI / 2, 0, 0], seg: 18 }); // 杯口
    k.cyl(0.049, 0.049, 0.004, 0x6a3f26, 0, 0.0455, 0, { seg: 18 }); // 可可
    k.ring(0.026, 0.008, 0xffe0b0, 0.066, -0.002, 0, { seg: 14 }); // 把手
    k.cyl(0.015, 0.015, 0.017, 0xffffff, -0.014, 0.053, 0.01, { seg: 10, r: [0.2, 0, 0.15] }); // 棉花糖
    k.cyl(0.014, 0.014, 0.016, 0xffe3ea, 0.017, 0.052, -0.008, { seg: 10, r: [-0.15, 0, -0.2] });
    geo = k.geo();
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
    puff = new THREE.SphereGeometry(1, 8, 6);
    puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
  }
  const g = new THREE.Group();
  const cup = new THREE.Mesh(geo, mat);
  cup.userData.keepGeo = true;
  g.add(cup);
  const steam = [0, 1].map(() => {
    const m = new THREE.Mesh(puff, puffMat);
    m.userData.keepGeo = true;
    g.add(m);
    return m;
  });
  /** 熱氣慢慢往上飄、變小 */
  g.userData.tick = (t) => {
    steam.forEach((m, i) => {
      const k = (t * 0.55 + i * 0.5) % 1;
      const s = Math.sin(k * Math.PI);
      m.position.set(Math.sin(t * 2 + i * 3) * 0.012, 0.07 + k * 0.13, 0);
      m.scale.set(0.017 * s + 0.001, 0.034 * s + 0.001, 0.017 * s + 0.001);
    });
  };
  g.visible = false;
  return g;
}
