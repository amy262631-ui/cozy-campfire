import * as THREE from 'three';

/** 📱 顏色、光影方向改用小格子存（看起來一樣，省將近一半記憶體） */
export function slimGeo(g) {
  const { color, normal } = g.attributes;
  const n = color.count;
  const c = new Uint8Array(n * 4);
  const d = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    c.set([color.getX(i) * 255 + 0.5, color.getY(i) * 255 + 0.5, color.getZ(i) * 255 + 0.5, 255], i * 4);
    d.set([normal.getX(i) * 127, normal.getY(i) * 127, normal.getZ(i) * 127, 0], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
  g.setAttribute('normal', new THREE.BufferAttribute(d, 4, true));
  return g;
}
