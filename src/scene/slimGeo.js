import * as THREE from 'three';

/**
 * 📱 顏色、光影方向改用小格子存；重複的點只存一份（看起來一樣，記憶體少八成）
 *   作者 12/24「直接調輕」：Three.js 內建的整理法太慢（舊手機進森林會頓）→ 自己寫，比較整數很快
 */
export function slimGeo(g) {
  const { position, color, normal } = g.attributes;
  const n = color.count;
  const p = new Float32Array(n * 3);
  const c = new Uint8Array(n * 4);
  const d = new Int8Array(n * 4);
  const C = color.array;
  const N = normal.array;
  const P = position.array;
  const plain = !g.index && color.itemSize === 3 && normal.itemSize === 3 && position.itemSize === 3 && !color.normalized && !normal.normalized && Object.keys(g.attributes).length === 3 && !color.isInterleavedBufferAttribute;
  if (!plain) {
    for (let i = 0; i < n; i++) {
      c.set([color.getX(i) * 255 + 0.5, color.getY(i) * 255 + 0.5, color.getZ(i) * 255 + 0.5, 255], i * 4);
      d.set([normal.getX(i) * 127, normal.getY(i) * 127, normal.getZ(i) * 127, 0], i * 4);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setAttribute('normal', new THREE.BufferAttribute(d, 4, true));
    return g;
  }
  let size = 16;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * 3, m * 4];
    const [x, y, z] = [Math.round(P[a] * 1e4), Math.round(P[a + 1] * 1e4), Math.round(P[a + 2] * 1e4)];
    const col = ((C[a] * 255 + 0.5) & 255) | (((C[a + 1] * 255 + 0.5) & 255) << 8) | (((C[a + 2] * 255 + 0.5) & 255) << 16);
    const nor = ((N[a] * 127) & 255) | (((N[a + 1] * 127) & 255) << 8) | (((N[a + 2] * 127) & 255) << 16);
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(col, 2654435761) ^ Math.imul(nor, 1597334677);
    h = (h ^ (h >>> 15)) & (size - 1);
    let k = table[h];
    while (k >= 0) {
      const q = k * 4;
      const r = k * 3;
      if ((c[q] | (c[q + 1] << 8) | (c[q + 2] << 16)) === col && ((d[q] & 255) | ((d[q + 1] & 255) << 8) | ((d[q + 2] & 255) << 16)) === nor && Math.round(p[r] * 1e4) === x && Math.round(p[r + 1] * 1e4) === y && Math.round(p[r + 2] * 1e4) === z) break;
      h = (h + 1) & (size - 1);
      k = table[h];
    }
    if (k < 0) {
      k = m++;
      table[h] = k;
      p[k * 3] = P[a];
      p[k * 3 + 1] = P[a + 1];
      p[k * 3 + 2] = P[a + 2];
      c[b] = col & 255;
      c[b + 1] = (col >> 8) & 255;
      c[b + 2] = (col >> 16) & 255;
      c[b + 3] = 255;
      d[b] = nor & 255;
      d[b + 1] = (nor >> 8) & 255;
      d[b + 2] = (nor >> 16) & 255;
    }
    idx[i] = k;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p.slice(0, m * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(c.slice(0, m * 4), 4, true));
  g.setAttribute('normal', new THREE.BufferAttribute(d.slice(0, m * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
