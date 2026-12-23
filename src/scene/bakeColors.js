import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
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
      c.set(color);
      const n = g.attributes.position.count;
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) (a[i * 3] = c.r), (a[i * 3 + 1] = c.g), (a[i * 3 + 2] = c.b);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      parts.push(g);
    },
    ball: (r, color, x, y, z, opt = {}) => api.add(new THREE.SphereGeometry(r, opt.seg ?? 16, opt.seg2 ?? 11), color, x, y, z, opt),
    cyl: (a, b, h, color, x, y, z, opt = {}) => api.add(new THREE.CylinderGeometry(a, b, h, opt.seg ?? 14), color, x, y, z, opt),
    box: (w, h, d, color, x, y, z, opt) => api.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, opt),
    ring: (R, r, color, x, y, z, opt = {}) => api.add(new THREE.TorusGeometry(R, r, 7, opt.seg ?? 26), color, x, y, z, opt),
    /** 一圈毛球：fn(0～1) 回傳 [x, y, z] */
    fur(n, r, color, fn, opt) {
      for (let i = 0; i < n; i++) api.ball(r, color, ...fn(i / n), { seg: 6, seg2: 5, ...opt });
    },
    done(mat) {
      const m = new THREE.Mesh(mergeGeometries(parts, false), mat);
      for (const p of parts) p.dispose();
      parts.length = 0;
      return m;
    },
  };
  return api;
}
