import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * ⚡ 把一堆不同顏色的小零件合成「一塊」（顏色寫進頂點），一次畫完，手機才不會卡
 *   const k = kit(); k.ball(r, 顏色, x, y, z, {s:[寬,高,深], r:[轉]}); … const mesh = k.done(材質)
 */
export function kit() {
  const parts = [];
  const c = new THREE.Color();
  const o = new THREE.Object3D();
  const api = {
    /** p：在哪個群組位置下（{ p:[x,y,z], r:[rx,ry,rz] }），做耳朵這種「一組一起轉」用 */
    add(geo, color, x = 0, y = 0, z = 0, { s, r, at } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      geo.dispose();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(color == null && k === 'color')) g.deleteAttribute(k);
      o.position.set(x, y, z);
      o.rotation.set(...(r ?? [0, 0, 0]));
      o.scale.set(...(s ?? [1, 1, 1]));
      o.updateMatrix();
      g.applyMatrix4(o.matrix);
      if (at) {
        o.position.set(...at.p);
        o.rotation.set(...(at.r ?? [0, 0, 0]));
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        g.applyMatrix4(o.matrix);
      }
      if (color == null) return void parts.push(g); // 已經上好顏色的（別的 kit 做的）直接放進來
      c.set(color);
      const n = g.attributes.position.count;
      // ⚡ 顏色、方向用小格子存，記憶體少一半以上
      const a = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) (a[i * 4] = Math.round(c.r * 255)), (a[i * 4 + 1] = Math.round(c.g * 255)), (a[i * 4 + 2] = Math.round(c.b * 255)), (a[i * 4 + 3] = 255);
      g.setAttribute('color', new THREE.BufferAttribute(a, 4, true));
      const nm = g.attributes.normal;
      const b = new Int8Array(n * 4);
      for (let i = 0; i < n; i++) (b[i * 4] = Math.round(nm.getX(i) * 127)), (b[i * 4 + 1] = Math.round(nm.getY(i) * 127)), (b[i * 4 + 2] = Math.round(nm.getZ(i) * 127));
      g.setAttribute('normal', new THREE.BufferAttribute(b, 4, true));
      parts.push(g);
    },
    ball: (r, color, x, y, z, opt = {}) => api.add(new THREE.SphereGeometry(r, opt.seg ?? 12, opt.seg2 ?? 8), color, x, y, z, opt),
    cyl: (a, b, h, color, x, y, z, opt = {}) => api.add(new THREE.CylinderGeometry(a, b, h, opt.seg ?? 14), color, x, y, z, opt),
    box: (w, h, d, color, x, y, z, opt) => api.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, opt),
    ring: (R, r, color, x, y, z, opt = {}) => api.add(new THREE.TorusGeometry(R, r, 7, opt.seg ?? 26), color, x, y, z, opt),
    /** 一圈毛球：fn(0～1) 回傳 [x, y, z] */
    fur(n, r, color, fn, opt) {
      for (let i = 0; i < n; i++) api.ball(r, color, ...fn(i / n), { seg: 5, seg2: 4, ...opt });
    },
    done(mat) {
      return new THREE.Mesh(api.geo(), mat);
    },
    /** 只要形狀（要給很多個共用時）：重複的點合在一起，記憶體再少一大截 */
    geo() {
      const all = mergeGeometries(parts, false);
      parts.length = 0;
      return mergeVertices(all, 1e-4);
    },
  };
  return api;
}

/** 圓角方塊（鼻頭、毛巾） */
export function softBox(a, b, c, e = 0.6, seg = 20) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = (Math.abs(x) ** (2 / e) + Math.abs(y) ** (2 / e) + Math.abs(z) ** (2 / e)) ** (-e / 2);
    p.setXYZ(i, x * n * a, y * n * b, z * n * c);
  }
  g.computeVertexNormals();
  return g;
}
