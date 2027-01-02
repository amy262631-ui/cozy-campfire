import * as THREE from 'three';

/**
 * 🌷 花瓣曲面、會變粗細的曲面（5 月花店：鬱金香小屋、蜂巢小屋的蜂蜜）
 *   做出來的形狀已經上好顏色（頂點顏色），直接 kit.add(geo, null) 就能跟其他零件合成一塊
 */
/** 把格子點變成上好顏色的形狀：at(u, v) → [x, y, z]、col(u, v) → THREE.Color；closed＝左右相接 */
export function patch(U, V, at, col, { flip = false } = {}) {
  const P = [];
  const I = [];
  const c = [];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= U; i++) {
      P.push(...at(i / U, j / V));
      const q = col(i / U, j / V);
      c.push(q.r, q.g, q.b);
    }
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      const b = a + U + 1;
      if (flip) I.push(a, b, a + 1, a + 1, b, b + 1);
      else I.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  s.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  s.setIndex(I);
  s.computeVertexNormals();
  const g = s.toNonIndexed();
  s.dispose();
  // 跟 bakeColors 的 kit 一樣的格式（顏色、方向用小格子存，省記憶體）
  const n = g.attributes.position.count;
  const A = new Uint8Array(n * 4);
  const N = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    A.set([g.attributes.color.getX(i) * 255, g.attributes.color.getY(i) * 255, g.attributes.color.getZ(i) * 255, 255].map(Math.round), i * 4);
    N.set([g.attributes.normal.getX(i) * 127, g.attributes.normal.getY(i) * 127, g.attributes.normal.getZ(i) * 127].map(Math.round), i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(A, 4, true));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  return g;
}

/** 側面輪廓 [[半徑, 高度]…] → 某個高度的半徑 */
export function profile(pts, n = 200) {
  const c = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n);
  return (y) => {
    for (let i = 1; i < c.length; i++)
      if (c[i].y >= y) {
        const a = c[i - 1];
        const b = c[i];
        return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
      }
    return c[c.length - 1].x;
  };
}

const mixed = (a, b, e) => {
  const A = new THREE.Color(a);
  const B = new THREE.Color(b);
  const E = new THREE.Color(e);
  return (u, v) => {
    const x = Math.abs(u * 2 - 1);
    return A.clone().lerp(B, Math.min(1, v * 1.5)).lerp(E, Math.min(1, x ** 3 * 0.55 + v ** 5 * 0.6));
  };
};
/** 一片包在圓身上的花瓣：a0 朝哪、W 半寬（弧度）、H 高、R(y) 半徑、c＝[底, 中, 邊] */
export function petal({ a0, W, H, R, out = 0, y0 = 0, tip = 0.35, pw = 1.7, flare = 0, c, U = 14, V = 15 }) {
  return patch(
    U,
    V,
    (i, v) => {
      const u = i * 2 - 1;
      const y = y0 + v * H * (1 - tip * Math.abs(u) ** pw);
      const th = a0 + u * W * (1 - 0.1 * v);
      const r = R(Math.min(y, y0 + H)) + out * (1 - 0.55 * Math.abs(u) ** 3) * Math.min(1, v * 5) + flare * v ** 6 + 0.035 * Math.exp(-u * u * 60) * (1 - v);
      return [Math.sin(th) * r, y, Math.cos(th) * r];
    },
    mixed(...c),
  );
}
