import * as THREE from 'three';

/**
 * 🍰 奶油臉（作者 12/24 13:55「更奶油形狀一點」）：驚喜箱噴到的人，1 分鐘
 *   一整片奶油從頭頂流到額頭（不蓋眼睛）、頭頂一球擠花插一顆草莓、臉頰兩小坨
 *   戴帽子、頭套（capped）：頭頂那些放不下 → 只有臉頰和額頭各一坨
 *   ⚡ 形狀做一次，大家共用
 */
const HEAD = [0.407, 0.3515, 0.37];
const TAU = Math.PI * 2;
let S = null;
function sheet(fn, nu, nv) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...fn(i / nu, j / nv));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const dirOf = (side, up) => new THREE.Vector3(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up));
/** 一灘奶油貼著頭：邊緣一瓣一瓣、往下流幾條（drips：[角度, 多長, 多寬]） */
function splat(side, up, R0, lobes, drips, thick, nu, nv, rip = 0.14) {
  const c = dirOf(side, up);
  const ux = new THREE.Vector3(0, 1, 0).cross(c).normalize();
  const uy = c.clone().cross(ux);
  return sheet(
    (u, v) => {
      const a = u * TAU;
      let L = R0 * (1 + 0.065 * Math.sin(a * lobes + 0.6) + 0.025 * Math.sin(a * (lobes * 2 - 3)));
      let tip = 0;
      for (const [da, dl, dw] of drips) {
        const x = Math.atan2(Math.sin(a - da), Math.cos(a - da));
        const k = Math.exp(-((x / dw) ** 2));
        L += dl * k;
        tip = Math.max(tip, k);
      }
      const r = v * L;
      const d = c.clone().multiplyScalar(Math.cos(r)).addScaledVector(ux, Math.cos(a) * Math.sin(r)).addScaledVector(uy, Math.sin(a) * Math.sin(r));
      const h = thick * Math.sqrt(Math.max(0, 1 - v ** 5)) * (0.82 + rip * Math.sin(r * 20 - a * 3) * Math.sin(Math.PI * Math.min(1, v * 1.15)) + (0.18 + tip * 0.45) * v ** 4) - 0.006;
      return [d.x * (HEAD[0] + h), d.y * (HEAD[1] + h), d.z * (HEAD[2] + h)];
    },
    nu,
    nv,
  );
}
/** 擠花：一圈一圈轉上去、尖尖歪一邊 */
const swirl = (r, hgt) =>
  sheet(
    (u, v) => {
      const a = u * TAU;
      const rr = r * ((1 - v) ** 0.72 + 0.09 * Math.sin(v * Math.PI * 7) * (1 - v)) * (1 + 0.17 * Math.cos((a - v * 5.2) * 6) * (1 - v * 0.5));
      return [Math.cos(a) * rr + v ** 3 * r * 0.55, v * hgt - v ** 6 * hgt * 0.06, Math.sin(a) * rr];
    },
    60,
    30,
  );
function shared() {
  if (S) return S;
  const D = -Math.PI / 2;
  const m = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
  return (S = {
    white: m(0xfffaf0, 0.42),
    red: m(0xe2374a, 0.3),
    leaf: m(0x5fae5a, 0.6),
    pool: splat(0, 0.98, 0.72, 7, [[D + 0.02, 0.17, 0.2], [D - 0.62, 0.06, 0.2], [D + 0.72, 0.2, 0.19], [D - 1.2, 0.24, 0.17], [D + 1.45, 0.1, 0.2]], 0.052, 96, 18),
    left: splat(-0.52, -0.42, 0.13, 3, [[D, 0.06, 0.5]], 0.03, 28, 8, 0),
    right: splat(0.6, -0.36, 0.09, 3, [[D, 0.05, 0.5]], 0.026, 28, 8, 0),
    brow: splat(0.1, 0.24, 0.13, 4, [[D + 0.5, 0.05, 0.4]], 0.045, 32, 8, 0),
    swirl: swirl(0.16, 0.22),
    berry: new THREE.SphereGeometry(0.055, 14, 10),
    cone: new THREE.ConeGeometry(0.05, 0.075, 14),
    leafG: new THREE.SphereGeometry(0.024, 8, 6),
  });
}
export function buildCream(capped) {
  const s = shared();
  const g = new THREE.Group();
  const add = (p, geo, mat) => {
    const e = new THREE.Mesh(geo, mat);
    p.add(e);
    return e;
  };
  add(g, s.left, s.white);
  add(g, s.right, s.white);
  if (capped) {
    add(g, s.brow, s.white);
    return g;
  }
  add(g, s.pool, s.white);
  const d = dirOf(0.05, 1.2);
  const t = new THREE.Group();
  t.position.set(d.x * HEAD[0], d.y * HEAD[1], d.z * HEAD[2]).addScaledVector(d, 0.035);
  t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().lerp(new THREE.Vector3(0, 1, 0), 0.5).normalize());
  add(t, s.swirl, s.white);
  const b = new THREE.Group();
  b.position.set(-0.13, 0.05, 0.07);
  b.rotation.set(0.3, 0, 0.5);
  add(b, s.berry, s.red).position.y = 0.03;
  const c = add(b, s.cone, s.red);
  c.position.y = -0.025;
  c.rotation.x = Math.PI;
  for (let i = 0; i < 5; i++) {
    const l = add(b, s.leafG, s.leaf);
    l.position.set(Math.cos(i * 1.257) * 0.03, 0.078, Math.sin(i * 1.257) * 0.03);
    l.scale.set(1.2, 0.4, 0.7);
  }
  t.add(b);
  g.add(t);
  return g;
}
