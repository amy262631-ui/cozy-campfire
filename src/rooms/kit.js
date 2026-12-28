import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * 🧰 拼模型的小工具：一塊一塊加，最後合成一整塊（顏色寫在頂點上，材質大家共用）→ 再細緻也只畫 1～2 次
 *   add／box／cyl／ball／lathe／shape(顏色, 尺寸, [位置], [旋轉])；lit＝會發亮的部分；build() → Group
 */
let solidMat = null;
let litMat = null;
export class Kit {
  constructor() {
    this.solid = [];
    this.lit = [];
  }
  add(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1, lit = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const v = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v));
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (lit ? this.lit : this.solid).push(g);
    return this;
  }
  box(c, [w, h, d], p, r, bevel = 0.02) {
    const m = Math.max(w, h, d);
    if (m < 0.05 || Math.min(w, h, d) < 0.008) return this.add(new THREE.BoxGeometry(w, h, d), c, p, r); // 很小、很薄的看不出圓角
    return this.add(new RoundedBoxGeometry(w, h, d, m > 0.5 ? 2 : 1, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1)), c, p, r);
  }
  cyl(c, [a, b, h, n = 14], p, r, lit = false) {
    return this.add(new THREE.CylinderGeometry(a, b, h, n), c, p, r, 1, lit);
  }
  ball(c, r0, p, s = 1, lit = false) {
    return this.add(new THREE.SphereGeometry(r0, ...(r0 < 0.025 ? [6, 4] : r0 < 0.06 ? [9, 6] : r0 < 0.12 ? [12, 8] : [16, 12])), c, p, [0, 0, 0], s, lit);
  }
  lathe(c, pts, p, r, n = 18, s = 1) {
    return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), c, p, r, s);
  }
  shape(c, pts, depth, p, r) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), c, p, r);
  }
  /** 把另一個 Kit 整組放進來（位置、轉向、縮放） */
  place(other, [x, y, z], ry = 0, sc = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sc, sc, sc));
    for (const g of other.solid) this.solid.push(g.applyMatrix4(m));
    for (const g of other.lit) this.lit.push(g.applyMatrix4(m));
    return this;
  }
  build() {
    const g = new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.solid), (solidMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide })));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    if (this.lit.length) g.add(new THREE.Mesh(mergeGeometries(this.lit), (litMat ??= new THREE.MeshBasicMaterial({ vertexColors: true }))));
    for (const q of [...this.solid, ...this.lit]) q.dispose();
    return g;
  }
}
