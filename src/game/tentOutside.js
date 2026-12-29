import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from '../rooms/kit.js';
import { houseboat, boatWater } from './tentBoat.js'; // ⛵ 船屋
import { treehouse } from './tentTree.js'; // 🌳 私人樹屋

/**
 * 🏕️ 帳篷換新外型第 3 批（作者 12/28 20:51「照建議」）：只有「從外面看」的樣子換，屋裡、大小、門口位置都不變
 *   帆布＝mats.canvas（玩家選的花色）、收邊＝mats.accent；其他小東西合成一塊（顏色寫在頂點，不會多畫很多次）
 */
const { PI, sin, cos, abs, min, max, hypot } = Math;
const TAU = PI * 2;
const V = (p) => new THREE.Vector3(...p);
const WOOD = 0x9a6b43;
const WOOD2 = 0x7a5236;
const PALE = 0xc99a66;
const CREAM = 0xfdf4e2;
const LEAF = 0x7fae6c;
const LEAF2 = 0x5f9459;
const GOLD = 0xf0c25a;
const GLOW = 0xffdca0;
const FLOWERS = [0xf49ab0, 0xfff0a8, 0xf6f2ff, 0xf2a468, 0xc9b0f0];
const ST = [0xc9c2b4, 0xb3ab9d, 0xd8d2c6, 0xa49c90];

const mats2 = {};
const pm = (k, f) => (mats2[k] ??= f());

/** 一次建一頂：C＝帆布、A＝收邊（各合成一塊），k＝其他 */
export class Out {
  constructor(mats) {
    this.m = mats;
    this.C = [];
    this.A = [];
    // ⚡ 帳篷在營地裡縮成一半大、一區 32 頂：小零件用直角方塊、球少切幾刀，看不出差別但省很多
    const k = (this.k = new Kit());
    const round = k.box.bind(k);
    k.box = (c, d, p, r, b = 0.02) => (b >= 0.04 ? round(c, d, p, r, b) : k.add(new THREE.BoxGeometry(...d), c, p, r));
    k.ball = (c, r0, p, s = 1, lit = false) => k.add(new THREE.SphereGeometry(r0, ...(r0 < 0.07 ? [6, 4] : r0 < 0.13 ? [7, 5] : r0 < 0.28 ? [10, 7] : [16, 11])), c, p, [0, 0, 0], s, lit);
    this.extra = [];
  }
  geo(list, g, p, r, s) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    q.applyMatrix4(new THREE.Matrix4().compose(V(p ?? [0, 0, 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r ?? [0, 0, 0]))), V(s ?? [1, 1, 1])));
    list.push(q);
    return this;
  }
  /** 曲面：fn(u, v) → [x, y, z]，uv(u, v) → 貼圖座標 */
  surf(list, nu, nv, fn, uv = (u, v) => [u, v]) {
    const P = [];
    const T = [];
    const I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...fn(i / nu, j / nv)), T.push(...uv(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return this.geo(list, g);
  }
  /** 繞一圈的布：fn(a, t) → [半徑, 高度]；a＝離門口的角度；gap＝門口留多寬 */
  wrap(list, fn, { gap = 0, nu = 84, nv = 8, v0 = 0, v1 = 1 } = {}) {
    return this.surf(list, nu, nv, (u, t) => { const a = gap + u * (TAU - gap * 2); const [r, y] = fn(a, t); return [sin(a) * r, y, cos(a) * r]; }, (u, t) => [(gap + u * (TAU - gap * 2)) / TAU, v0 + t * (v1 - v0)]);
  }
  tube(c, pts, r, n = 16, seg = 6, list = null) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, seg);
    if (list) this.geo(list, g);
    else this.k.add(g, c);
    return this;
  }
  rod(c, a, b, r, seg = 8, list = null) {
    const [A, B] = [V(a), V(b)];
    const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    const m = A.add(B).multiplyScalar(0.5);
    if (list) this.geo(list, g, [m.x, m.y, m.z]);
    else this.k.add(g, c, [m.x, m.y, m.z]);
    return this;
  }
  /** 營繩＋營釘 */
  rope(a, r0, y0, r1) {
    const p = [sin(a) * r1, 0.05, cos(a) * r1];
    this.rod(0xf3e7cf, [sin(a) * r0, y0, cos(a) * r0], p, 0.016, 4);
    this.k.cyl(WOOD2, [0.035, 0.02, 0.26, 6], [p[0], 0.08, p[2]], [cos(a) * 0.35, 0, -sin(a) * 0.35]);
  }
  /** 小旗子串（a、b 兩端，垂下來 sag） */
  flags(a, b, sag, n, cols, ry = 0, s = 1) {
    const P = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * sin(u * PI), a[2] + (b[2] - a[2]) * u];
    this.tube(0xf3e7cf, Array.from({ length: 9 }, (_, i) => P(i / 8)), 0.012, 18, 4);
    for (let i = 0; i < n; i++) this.k.shape(cols[i % cols.length], [[-0.1 * s, 0], [0.1 * s, 0], [0, -0.2 * s]], 0.01, P((i + 0.5) / n), [0, ry, 0]);
  }
  /** 小燈泡串 */
  bulbs(a, b, sag, n, r = 0.05) {
    const P = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * sin(u * PI), a[2] + (b[2] - a[2]) * u];
    this.tube(0x6a5644, Array.from({ length: 7 }, (_, i) => P(i / 6)), 0.01, 14, 4);
    for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n); this.k.ball(GLOW, r, [p[0], p[1] - r, p[2]], 1, true); }
  }
  pot(x, z, s = 1, seed = 0) {
    this.k.lathe(0xd58a5e, [[0, 0], [0.17 * s, 0], [0.23 * s, 0.32 * s], [0.26 * s, 0.32 * s], [0.26 * s, 0.4 * s], [0.2 * s, 0.4 * s], [0, 0.36 * s]], [x, 0, z], undefined, 14);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; this.k.ball(i % 2 ? LEAF : LEAF2, 0.13 * s, [x + cos(a) * 0.13 * s, 0.48 * s + (i % 3) * 0.04, z + sin(a) * 0.13 * s]); }
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed + 0.4; this.flower(x + cos(a) * 0.16 * s, 0.62 * s + (i % 2) * 0.05, z + sin(a) * 0.16 * s, FLOWERS[(i + seed) % 5 | 0], 0.055 * s); }
  }
  flower(x, y, z, c, r) {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; this.k.add(new THREE.SphereGeometry(r * 0.62, 4, 3), c, [x + cos(a) * r * 0.75, y, z + sin(a) * r * 0.75]); }
    this.k.add(new THREE.SphereGeometry(r * 0.45, 4, 3), 0xffd36a, [x, y + r * 0.3, z]);
  }
  grass(x, z, s = 1) {
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; this.k.add(new THREE.ConeGeometry(0.028 * s, 0.3 * s, 4), i % 2 ? LEAF : LEAF2, [x + cos(a) * 0.06 * s, 0.13 * s, z + sin(a) * 0.06 * s], [sin(a) * 0.3, 0, -cos(a) * 0.3]); }
  }
  /** 小掛燈 */
  lantern(x, y, z, s = 1) {
    this.k.cyl(0x4a3a30, [0.09 * s, 0.1 * s, 0.03 * s, 10], [x, y, z]).cyl(GLOW, [0.07 * s, 0.07 * s, 0.17 * s, 10], [x, y + 0.1 * s, z], undefined, true).cyl(0x4a3a30, [0.03 * s, 0.11 * s, 0.08 * s, 10], [x, y + 0.225 * s, z]).add(new THREE.TorusGeometry(0.05 * s, 0.01 * s, 4, 10), 0x4a3a30, [x, y + 0.3 * s, z]);
  }
  /** 圓拱形狀（寬 w、直的部分高 h） */
  arch(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI, false); s.closePath();
    return s;
  }
  /** 門洞裡暖暖的光 */
  warm(w, h, z, c = 0xf3c78c, flat = false) {
    if (flat) return void this.k.add(new THREE.PlaneGeometry(w * 2, h), c, [0, h / 2 + 0.01, z], undefined, 1, true);
    this.k.add(new THREE.ShapeGeometry(this.arch(w, h), 14), c, [0, 0.02, z], [0, 0, 0], 1, true);
    return this;
  }
  /** 圓窗／拱窗（貼在圓牆上：a 角度、r 半徑） */
  win(a, r, y, w, h, frame = WOOD, tilt = 0) {
    const g = h ? new THREE.ShapeGeometry(this.arch(w, h), 10) : new THREE.CircleGeometry(w, 20);
    const P = [sin(a) * r, y, cos(a) * r];
    const R = [0, a, 0];
    const at = (x, yy, d) => { const e = new THREE.Euler(tilt, a, 0, 'YXZ'); const v = V([x, yy, d]).applyEuler(e); return [P[0] + v.x, P[1] + v.y, P[2] + v.z]; };
    const E = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a, 0, 'YXZ')));
    const Q = [E.x, E.y, E.z];
    void R;
    this.k.add(g, GLOW, at(0, 0, 0.02), Q, 1, true);
    if (h) {
      this.k.add(new THREE.TorusGeometry(w, 0.05, 6, 16, PI), frame, at(0, h, 0.03), Q);
      for (const s of [-1, 1]) this.k.add(new THREE.BoxGeometry(0.1, h, 0.09), frame, at(s * w, h / 2, 0.03), Q);
      this.k.add(new THREE.BoxGeometry(w * 2 + 0.24, 0.09, 0.18), frame, at(0, -0.04, 0.06), Q).add(new THREE.BoxGeometry(0.045, h + w, 0.04), frame, at(0, (h + w) / 2, 0.03), Q).add(new THREE.BoxGeometry(w * 2, 0.045, 0.04), frame, at(0, h * 0.8, 0.03), Q);
    } else {
      this.k.add(new THREE.TorusGeometry(w, 0.06, 7, 24), frame, at(0, 0, 0.03), Q).add(new THREE.BoxGeometry(0.045, w * 2, 0.04), frame, at(0, 0, 0.03), Q).add(new THREE.BoxGeometry(w * 2, 0.045, 0.04), frame, at(0, 0, 0.03), Q);
    }
  }
  /** 綁起來的門簾（左右各一片，上寬下窄） */
  drapes(w, h, z, list = this.C, tie = GOLD) {
    for (const s of [-1, 1]) {
      const X = (t) => (t > 0.45 ? 0.2 + 0.8 * ((t - 0.45) / 0.55) ** 1.4 : 0.2 + 0.16 * ((0.45 - t) / 0.45)); // 布的寬度：上面寬、中間綁起來、下面散開
      this.surf(list, 14, 12, (u, t) => [s * (w - u * w * 0.94 * X(t)), 0.03 + t * h, z + 0.05 * sin(u * 16) * (0.6 + 0.4 * t)], (u, t) => [u * 0.045, t * 0.5]);
      this.k.add(new THREE.TorusGeometry(0.13, 0.03, 5, 14), tie, [s * (w - 0.11), h * 0.45 + 0.02, z], [PI / 2, 0, 0], [1.1, 0.9, 1]);
    }
  }
  /** 繞一圈的細邊（門口留 gap） */
  ring(list, r, y, w, gap = 0, c = 0) {
    return this.tube(c, Array.from({ length: 41 }, (_, i) => { const a = gap + (i / 40) * (TAU - gap * 2); return [sin(a) * r, y, cos(a) * r]; }), w, 84, 5, list);
  }
  /** 門口的小腳踏墊 */
  mat(w, z, c = 0xc98f6a) {
    this.k.box(c, [w, 0.035, 0.62], [0, 0.02, z + 0.36]);
    for (const s of [-1, 1]) this.k.box(CREAM, [w, 0.037, 0.04], [0, 0.021, z + 0.36 + s * 0.22]);
  }
  /** 圓帳篷的布門：兩邊滾邊、綁起來的門簾、裡面暖暖的光 */
  clothDoor(R, h, list = this.C) {
    const z = R * cos(0.3);
    this.warm(1.1, h, z - 0.28, 0xb98553, true);
    this.drapes(1.1, h, z + 0.02, list);
    for (const s of [-1, 1]) this.rod(0, [s * 1.12, 0, z], [s * 1.12, h + 0.08, z], 0.055, 8, this.A);
    this.mat(1.5, z + 0.2);
  }
  /** 木頭小平台＋腳踏墊 */
  deck(w, z0, d, mat = 0xd98a76) {
    const n = Math.round(w / 0.32);
    for (let i = 0; i < n; i++) this.k.box(i % 2 ? PALE : 0xbd8d5a, [w / n - 0.02, 0.09, d], [-w / 2 + ((i + 0.5) * w) / n, 0.075, z0 + d / 2], undefined, 0.015);
    this.k.box(mat, [w * 0.44, 0.025, d * 0.5], [0, 0.135, z0 + d * 0.5], undefined, 0.01);
    for (const s of [-1, 1]) this.k.box(CREAM, [w * 0.44, 0.027, 0.04], [0, 0.136, z0 + d * (0.5 + s * 0.2)], undefined, 0.005);
  }
  build(add) {
    if (this.C.length) add(mergeGeometries(this.C), this.m.canvas);
    if (this.A.length) add(mergeGeometries(this.A), this.m.accentDouble ?? this.m.accent);
    if (this.k.solid.length) for (const m of this.k.build().children) add(m.geometry, m.material).castShadow = true;
    for (const f of this.extra) f(add);
  }
}

const T = {
  // 作者 12/29 00:26「帳篷盡量跟本來差不多只是精緻」：外形、比例、顏色照舊，只加布的弧度、滾邊、縫線、木紋
  bell(o) {
    const R = 3.8;
    const n = 16;
    const rib = (a) => 1 - abs(sin((a * n) / 2)); // 每根營柱的位置＝1
    o.wrap(o.C, (a, t) => [R - 0.05 * (1 - rib(a)) * sin(PI * t) + 0.04 * (1 - t), t * 1.6], { gap: 0.3, v1: 0.3, nv: 4, nu: 128 });
    const roof = (a, t) => [(R + 0.1) * (1 - t) + 0.03, 1.6 + 2.3 * t - 0.09 * (1 - rib(a)) * sin(PI * min(1, t * 0.9 + 0.12)) - 0.08 * sin(PI * t)];
    o.wrap(o.C, roof, { nv: 10, nu: 128, v0: 0.3 });
    o.wrap(o.A, (a, t) => { const [q, y] = roof(a, 0); return [q + 0.015, y + 0.015 - t * (0.1 + 0.09 * abs(sin((a * n) / 2)))]; }, { nu: 160, nv: 1 });
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; o.tube(0, Array.from({ length: 6 }, (_, j) => { const [q, y] = roof(a, (j / 5) * 0.98); return [sin(a) * (q + 0.01), y + 0.012, cos(a) * (q + 0.01)]; }), 0.017, 10, 4, o.A); }
    o.ring(o.A, R + 0.03, 0.05, 0.045, 0.3);
    o.k.cyl(WOOD, [0.1, 0.16, 0.14, 12], [0, 3.88, 0]).ball(GOLD, 0.12, [0, 4.04, 0]);
    for (let i = 1; i < n; i += 2) { const a = (i / n) * TAU; if (abs(sin(a / 2)) > 0.3) o.rope(a, R + 0.08, 1.52, R + 0.62); }
    o.clothDoor(R, 1.5);
  },

  // 🏕️ 野營三角帳：屋脊原木、一格一格微微垂下的布、滾邊、綁起來的門簾
  aframe(o) {
    const [W, D, K, H] = [3.3, 3.4, 0.9, 3.3];
    const y = (x) => K + (H - K) * (1 - abs(x) / W);
    const n = 5; // 布在橫的方向分幾格，格子中間微微垂下
    const dip = (z) => abs(sin(((z / D + 1) / 2) * PI * n));
    for (const s of [-1, 1]) {
      o.surf(o.C, 40, 9, (u, v) => { const z = (u * 2 - 1) * (D + 0.12); return [s * (W + 0.1) * (1 - v), K - 0.07 + (H + 0.05 - K + 0.07) * v - (0.05 + 0.05 * dip(z)) * sin(v * PI), z]; }, (u, v) => [u * 0.3, 0.3 + v * 0.7]);
      o.surf(o.C, 30, 2, (u, v) => { const z = (u * 2 - 1) * D; return [s * (W + 0.05 * (1 - v)), v * K, z]; }, (u, v) => [u * 0.3, v * 0.3]);
      // 屋簷的收邊、縫線
      o.surf(o.A, 40, 1, (u, t) => { const z = (u * 2 - 1) * (D + 0.12); return [s * (W + 0.115), K - 0.05 - t * (0.1 + 0.06 * dip(z)), z]; });
      for (let i = 0; i <= n; i++) { const z = -D - 0.11 + (i / n) * (D + 0.11) * 2; o.tube(0, [0, 0.33, 0.66, 1].map((v) => [s * ((W + 0.1) * (1 - v) + 0.008), K - 0.05 + (H + 0.12 - K) * v - 0.05 * sin(v * PI), z]), 0.02, 8, 4, o.A); }
    }
    o.surf(o.C, 28, 6, (u, v) => { const x = (u * 2 - 1) * W; return [x, v * y(x), -D]; }, (u, v) => [u * 0.28, v * 0.8]);
    // 前面：中間是門（跟本來一樣是方的；作者 12/29 00:45「野營三角門口怪怪的」）
    const DW = 0.95; const DH = 2.2;
    for (const s of [-1, 1]) o.surf(o.C, 21, 6, (u, v) => { const i = Math.round(u * 21); const x = i <= 14 ? W - (W - DW) * (i / 14) : DW - 0.002 - (DW - 0.002) * ((i - 15) / 6); const lo = x < DW - 0.001 ? DH : 0; return [s * x, lo + v * (y(x) - lo), D]; }, (u, v) => [u * 0.14, v * 0.8]);
    o.k.add(new THREE.ShapeGeometry(new THREE.Shape([[-DW, 0.02], [DW, 0.02], [DW, DH], [-DW, DH]].map(([a, b]) => new THREE.Vector2(a, b)))), 0xb98553, [0, 0, D - 0.28], undefined, 1, true);
    for (const s of [-1, 1]) {
      o.rod(0, [s * DW, 0, D + 0.02], [s * DW, DH + 0.03, D + 0.02], 0.04, 6, o.A);
    }
    o.rod(0, [-DW - 0.04, DH + 0.02, D + 0.03], [DW + 0.04, DH + 0.02, D + 0.03], 0.045, 6, o.A);
    o.drapes(DW, DH, D + 0.03);
    const L = (z) => { o.rod(WOOD, [0, 0, z], [0, H + 0.12, z], 0.055, 10); };
    L(-D - 0.05);
    o.rod(WOOD, [0, H + 0.06, -D - 0.32], [0, H + 0.06, D + 0.32], 0.065, 10);
    for (const z of [-1, 1]) o.k.cyl(PALE, [0.066, 0.066, 0.02, 10], [0, H + 0.06, z * (D + 0.33)], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) for (const z of [-D, 0, D]) { o.rod(0xf3e7cf, [s * (W + 0.1), K - 0.06, z], [s * (W + 0.75), 0.06, z * 1.06], 0.015, 4); o.k.cyl(WOOD2, [0.035, 0.02, 0.24, 6], [s * (W + 0.75), 0.08, z * 1.06], [0, 0, -s * 0.35]); }
    o.mat(1.3, D + 0.12);
  },

  // 🥾 登山圓頂帳：交叉營柱、扣環、四片布、紗簾有皺褶
  dome(o) {
    const R = 3.9;
    const HY = 0.72;
    const pan = (a) => abs(sin((a - PI / 4) * 2)); // 四根營柱腳的中間＝1
    const at = (a, th, d = 0) => { const q = R * (1 - 0.035 * pan(a) * sin(th) ** 2) + d; return [sin(th) * q, cos(th) * q * HY]; };
    o.wrap(o.C, (a, t) => at(a, PI / 2 - t * (PI / 2)), { gap: 0.3, nv: 14, nu: 104 });
    // 交叉的兩根營柱（收邊色）＋扣環
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i / 4) * TAU;
      o.tube(0, Array.from({ length: 13 }, (_, j) => { const [q, y] = at(a, (j / 12) * (PI / 2), 0.07); return [sin(a) * q, y, cos(a) * q]; }), 0.05, 20, 7, o.A);
      for (const th of [1.32, 1.02, 0.7]) { const [q, y] = at(a, th, 0.04); o.k.box(0xf4efe4, [0.16, 0.05, 0.1], [sin(a) * q, y, cos(a) * q], [0, a, 0]); }
      o.k.cyl(0x55606e, [0.08, 0.1, 0.1, 10], [sin(a) * (R + 0.07), 0.05, cos(a) * (R + 0.07)]);
      o.rope(a + 0.0, R * 0.9, R * 0.36, R + 0.62);
    }
    // 四片布中間的縫線、底邊、頂帽
    for (const a of [PI / 2, PI, -PI / 2]) o.tube(0, Array.from({ length: 9 }, (_, j) => { const [q, y] = at(a, 0.1 + (j / 8) * (PI / 2 - 0.1), 0.012); return [sin(a) * q, y, cos(a) * q]; }), 0.016, 16, 4, o.A);
    o.ring(o.A, R + 0.02, 0.05, 0.05, 0.3);
    o.wrap(o.A, (a, t) => { const [q, y] = at(a, 0.24 * (1 - t), 0.05); return [q, y]; }, { nv: 2, nu: 28 });
    // 門：跟本來一樣掛半透明紗簾，兩邊有滾邊
    for (const s of [-1, 1]) o.tube(0, Array.from({ length: 9 }, (_, j) => { const [q, y] = at(s * 0.3, PI / 2 - (j / 8) * 1.12, 0.03); return [sin(s * 0.3) * q, y, cos(s * 0.3) * q]; }), 0.045, 16, 6, o.A);
    o.tube(0, Array.from({ length: 7 }, (_, j) => { const a = -0.3 + (j / 6) * 0.6; const [q, y] = at(a, 0.45, 0.03); return [sin(a) * q, y, cos(a) * q]; }), 0.045, 12, 6, o.A);
    o.surf(o.C, 6, 5, (u, t) => { const a = -0.3 + u * 0.6; const [q, y] = at(a, 0.45 * (1 - t)); return [sin(a) * q, y, cos(a) * q]; }, (u, t) => [u * 0.09, 0.7 + t * 0.3]);
    o.extra.push((add) => {
      const L = []; o.surf(L, 40, 10, (u, t) => { const a = -0.3 + u * 0.6; const [q, y] = at(a, PI / 2 - t * 1.12, -0.05 + 0.025 * sin(u * 44)); return [sin(a) * q, y, cos(a) * q]; });
      const m = add(L[0], pm('veil', () => new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffc878, emissiveIntensity: 0.3, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }))); m.renderOrder = 2;
    });
    o.mat(1.3, R + 0.06);
  },

  // 🛖 蒙古包：厚毛氈、兩圈帶子、小菱格、木門框、天窗輻條
  yurt(o) {
    const R = 3.9;
    const wall = 1.6;
    o.wrap(o.C, (a, t) => [R + 0.025 * sin(a * 24) * (1 - t) + 0.03 * sin(t * PI), t * wall], { gap: 0.3, nv: 5, nu: 110, v1: 0.4 });
    const roof = (t) => [(R + 0.25) * (1 - t) + 0.45 * t, wall + 1.2 * t + 0.13 * sin(t * PI)];
    o.wrap(o.C, (a, t) => { const [q, y] = roof(t); return [q, y - 0.03 * abs(sin(a * 8)) * sin(t * PI)]; }, { nv: 8, nu: 96, v0: 0.4 });
    // 屋簷的滾邊、壓線
    o.wrap(o.A, (a, t) => [R + 0.262, wall + 0.02 - t * (0.1 + 0.05 * abs(sin(a * 16)))], { nu: 192, nv: 1 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; o.tube(0, Array.from({ length: 5 }, (_, j) => { const [q, y] = roof(j / 4); return [sin(a) * q, y + 0.015, cos(a) * q]; }), 0.018, 8, 4, o.A); }
    // 牆上兩圈帶子（跟本來一樣）＋中間一圈小菱格
    for (const y of [0.25, 1.4]) o.ring(o.A, R + 0.06, y, 0.05, 0.31);
    for (let i = 0; i < 40; i++) { const a = 0.4 + (i / 39) * (TAU - 0.8); o.geo(o.A, new THREE.CircleGeometry(i % 2 ? 0.045 : 0.09, 4), [sin(a) * (R + 0.075), 1.17, cos(a) * (R + 0.075)], [0, a, 0]); }
    for (const y of [0.55, 0.95]) for (let i = 0; i < 1; i++) o.ring(null, R + 0.05, y, 0.016, 0.31, 0xe9d9b8);
    // 天窗：木圈＋輻條
    o.k.add(new THREE.TorusGeometry(0.47, 0.085, 8, 26), WOOD, [0, 2.86, 0], [PI / 2, 0, 0]).cyl(GLOW, [0.43, 0.43, 0.04, 20], [0, 2.85, 0], undefined, true);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; o.tube(WOOD, [[cos(a) * 0.46, 2.9, sin(a) * 0.46], [0, 3.04, 0], [-cos(a) * 0.46, 2.9, -sin(a) * 0.46]], 0.03, 10, 6); }
    // 木門框（原木色）、綁起來的門簾
    const z = R * cos(0.3);
    for (const s of [-1, 1]) o.k.box(WOOD, [0.17, 1.56, 0.24], [s * 1.12, 0.78, z + 0.06], undefined, 0.04).box(PALE, [0.05, 1.42, 0.02], [s * 1.12, 0.76, z + 0.185]);
    o.k.box(WOOD, [2.5, 0.19, 0.28], [0, 1.52, z + 0.08], undefined, 0.04); for (let i = 0; i < 7; i++) o.k.box(PALE, [0.09, 0.09, 0.02], [-0.84 + i * 0.28, 1.52, z + 0.225], [0, 0, PI / 4]);
    o.warm(1.04, 1.42, z - 0.3, 0xb98553, true); o.drapes(1.03, 1.42, z + 0.02);
    o.mat(1.4, z + 0.3);
  },

  // 🎪 馬戲團大帳：單層尖頂、圓弧布邊、金色小球、紅門簾
  circus(o) {
    const R = 3.8;
    const n = 14; // 跟條紋的數目一樣
    const sag = (a) => abs(sin((a * n) / 2));
    o.wrap(o.C, (a, t) => [R - 0.04 * sag(a) * sin(PI * t), t * 1.9], { gap: 0.3, v1: 0.3, nv: 4, nu: 112 });
    const roof = (a, t) => [(R + 0.12) * (1 - t) + 0.04, 1.9 + 2.8 * t - 0.16 * sin(PI * t) - 0.08 * sag(a) * sin(PI * min(1, t * 0.9 + 0.1))];
    o.wrap(o.C, roof, { nv: 12, nu: 140, v0: 0.3 });
    // 屋簷的圓弧布邊（跟本來一樣一圈 22 個）＋細滾邊、金色小球
    o.wrap(o.A, (a, t) => { const u = ((a * 22) / TAU) % 1; const q = 0.4 * Math.sqrt(max(0, 1 - (2 * u - 1) ** 2)); return [R + 0.14, 1.93 - t * (0.05 + q)]; }, { nu: 264, nv: 1 });
    o.ring(o.A, R + 0.13, 1.93, 0.05, 0);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; o.k.ball(GOLD, 0.055, [sin(a) * (R + 0.17), 1.87, cos(a) * (R + 0.17)]); }
    o.ring(o.A, R + 0.02, 0.05, 0.05, 0.3);
    // 尖頂：金球、旗桿、飄起來的旗子
    o.wrap(o.A, (a, t) => [0.42 * (1 - t) + 0.05, 4.38 + 0.36 * t - (1 - t) * 0.07 * abs(sin(a * 4))], { nu: 48, nv: 2 });
    o.k.ball(GOLD, 0.14, [0, 4.8, 0]); o.rod(WOOD, [0, 4.8, 0], [0, 5.5, 0], 0.028, 8); o.k.ball(GOLD, 0.05, [0, 5.52, 0]);
    o.surf(o.A, 10, 3, (u, t) => [u * 0.72, 5.46 - 0.2 * u * (1 - 0) - t * 0.42 * (1 - u), 0.05 * sin(u * 7)]);
    o.clothDoor(R, 1.86, o.A, true);
  },

  // 🍄 蘑菇小屋：邊邊往內捲的菇傘、菌褶、圓木門、圓窗
  mushroom(o) {
    const R = 3.6;
    const S = [[3.72, 0], [3.66, 0.12], [3.42, 0.5], [3.3, 1.0], [3.34, 1.5], [3.5, 2.0]];
    o.k.add(new THREE.LatheGeometry(new THREE.SplineCurve(S.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(12), 64), 0xf6ead2);
    for (let i = 0; i < 26; i++) { const a = i * 2.4; const y0 = 0.15 + (i % 5) * 0.2; if (abs(sin(a / 2)) < 0.32) continue; const r = (y) => new THREE.SplineCurve(S.map(([x, q]) => new THREE.Vector2(x, q))).getPoint(min(1, y / 2.0)).x + 0.004; o.tube(0xe6d4b2, [0, 1, 2].map((j) => { const y = y0 + j * 0.22; return [sin(a + j * 0.012) * r(y), y, cos(a + j * 0.012) * r(y)]; }), 0.018, 5, 4); }
    // 菇傘：上面圓、邊邊往內捲
    const cap = (_a, t) => { const g = t * 0.5 * PI; const RR = R + 0.9; return [RR * cos(g), 1.9 + 2.7 * sin(g)]; };
    o.wrap(o.C, cap, { nv: 13, nu: 64, v0: 0.12 });
    o.wrap(o.C, (_a, t) => { const g = PI * t; return [R + 0.9 - 0.13 * (1 - cos(g)), 1.9 - 0.17 * sin(g)]; }, { nv: 6, nu: 80, v0: 0, v1: 0.12 });
    // 菌褶
    o.k.add(new THREE.RingGeometry(3.45, 4.16, 64), 0xefdcb8, [0, 1.94, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU; o.k.add(new THREE.BoxGeometry(0.02, 0.1, 0.62), 0xdcc59a, [sin(a) * 3.8, 1.89, cos(a) * 3.8], [0, a, 0]); }
    // 圓木門
    const z = 3.42;
    o.k.add(new THREE.ExtrudeGeometry(o.arch(0.98, 1.02), { depth: 0.5, bevelEnabled: false, curveSegments: 16 }), WOOD2, [0, 0, z - 0.32]);
    for (let i = 0; i < 5; i++) { const x = -0.68 + i * 0.34; const top = 1.02 + Math.sqrt(max(0, 0.72 - x * x * 0.98)); o.k.box(i % 2 ? 0xc98f5a : 0xb97f4c, [0.31, top, 0.08], [x, top / 2 + 0.02, z + 0.2], undefined, 0.02); }
    o.k.add(new THREE.CircleGeometry(0.24, 18), GLOW, [0, 1.35, z + 0.25], undefined, 1, true).add(new THREE.TorusGeometry(0.24, 0.04, 6, 20), WOOD2, [0, 1.35, z + 0.25]).box(WOOD2, [0.035, 0.46, 0.03], [0, 1.35, z + 0.26]).box(WOOD2, [0.46, 0.035, 0.03], [0, 1.35, z + 0.26]).ball(GOLD, 0.06, [0.52, 0.86, z + 0.29]);
    for (const y of [0.42, 1.0]) o.k.box(0x6a5644, [0.55, 0.06, 0.03], [-0.52, y, z + 0.25], undefined, 0.01);
    o.k.add(new THREE.TorusGeometry(1.0, 0.09, 8, 26, PI), WOOD, [0, 1.02, z + 0.19]); for (const q of [-1, 1]) o.k.box(WOOD, [0.18, 1.02, 0.18], [q * 1.0, 0.51, z + 0.19], undefined, 0.04);
    // 圓窗＋花台
    for (const a of [0.86, -0.86, 2.2, -2.2]) { o.win(a, 3.36, 1.15, 0.33, 0); const p = [sin(a) * 3.56, 0.74, cos(a) * 3.56]; void p; }
    // 門口一窩小蘑菇（菇傘跟著花色）
    for (const [x, zz, s] of [[1.95, z + 0.45, 0.7], [2.32, z + 0.28, 0.45]]) { o.k.lathe(0xf6ead2, [[0, 0], [0.17 * s, 0], [0.12 * s, 0.25 * s], [0.13 * s, 0.5 * s]], [x, 0, zz], undefined, 14).cyl(0xefdcb8, [0.36 * s, 0.14 * s, 0.05 * s, 18], [x, 0.49 * s, zz]); const g = new THREE.SphereGeometry(0.4 * s, 20, 8, 0, TAU, 0, PI / 2); for (let i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * 0.24, u.getY(i) * 0.5); o.geo(o.C, g, [x, 0.5 * s, zz], undefined, [1, 0.72, 1]); }
    for (const [x, zz, r] of [[0, z + 0.62, 0.55], [0.28, z + 1.12, 0.42]]) o.k.cyl(ST[2], [r, r * 1.05, 0.07, 9], [x, 0.03, zz], undefined).cyl(ST[0], [r * 0.6, r * 0.6, 0.075, 8], [x - 0.05, 0.032, zz + 0.04]);
    for (let i = 0; i < 7; i++) { const a = 0.6 + i * 0.85; o.grass(sin(a) * 3.85, cos(a) * 3.85, 1.1); }
  },

  // 🌸 花園溫室：紅磚矮牆、白框玻璃、雙開玻璃門，看得到裡面的花、玫瑰爬上屋頂
  greenhouse(o) {
    const [W, D, WALL, RH, BASE] = [3.4, 3.4, 2.3, 1.4, 0.8];
    const F = 0xfbfaf4;
    const BR = [0xc9694d, 0xbd5d44, 0xd47c5e, 0xc26a55];
    // 一塊一塊的磚（每面兩半截交錯）
    const wall = (x0, z0, x1, z1) => {
      const len = hypot(x1 - x0, z1 - z0); const ry = Math.atan2(-(z1 - z0), x1 - x0); const [dx, dz] = [(x1 - x0) / len, (z1 - z0) / len];
      o.k.box(0xe3cbb4, [len, BASE, 0.13], [(x0 + x1) / 2, BASE / 2, (z0 + z1) / 2], [0, ry, 0], 0.005);
      for (let j = 0; j < 4; j++) { const n = max(2, Math.round(len / 0.52)); const w = len / n; for (let i = 0; i < n; i++) { const c = (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * w; const q = min(w - 0.04, 2 * (len - c), 2 * c) ; o.k.add(new THREE.BoxGeometry(max(0.05, q), 0.165, 0.2), BR[(i * 3 + j * 5) % 4], [x0 + dx * c, 0.11 + j * 0.2, z0 + dz * c], [0, ry, 0]); } }
      o.k.box(F, [len + 0.12, 0.07, 0.3], [(x0 + x1) / 2, BASE + 0.03, (z0 + z1) / 2], [0, ry, 0], 0.02);
    };
    wall(W, D, W, -D); wall(W, -D, -W, -D); wall(-W, -D, -W, D); wall(-W, D, -1.0, D); wall(1.0, D, W, D);
    const bar = (w, h, d, x, y, z, r) => o.k.add(new THREE.BoxGeometry(w, h, d), F, [x, y, z], r);
    for (let i = 0; i <= 8; i++) { const z = -D + (i / 8) * D * 2; const t = i % 4 ? 0.045 : 0.1; for (const s of [-1, 1]) bar(t, WALL - BASE, t, s * W, (WALL + BASE) / 2, z); }
    for (let i = 0; i <= 8; i++) { const x = -W + (i / 8) * W * 2; const t = i % 4 ? 0.045 : 0.1; bar(t, WALL - BASE, t, x, (WALL + BASE) / 2, -D); if (abs(x) > 1.1) bar(t, WALL - BASE, t, x, (WALL + BASE) / 2, D); }
    for (const y of [1.62, WALL]) { const t = y === WALL ? 0.12 : 0.045; for (const s of [-1, 1]) bar(t, t, D * 2, s * W, y, 0); bar(W * 2, t, t, 0, y, -D); if (y === WALL) bar(W * 2, t, t, 0, y, D); else for (const s of [-1, 1]) bar(W - 1.0, t, t, s * (W + 1) / 2, y, D); }
    // 屋頂的斜梁、屋脊雕花、尖頂
    const sl = Math.atan2(RH, W); const L = hypot(W, RH);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const t = i % 4 ? 0.045 : 0.1; bar(L, t, t, (s * W) / 2, WALL + RH / 2, -D + (i / 8) * D * 2, [0, 0, -s * sl]); }
    for (const f of [0.36, 0.7]) for (const s of [-1, 1]) bar(0.045, 0.045, D * 2, s * W * (1 - f), WALL + RH * f, 0);
    bar(0.13, 0.13, D * 2 + 0.1, 0, WALL + RH, 0);
    for (let i = 0; i <= 14; i++) { const z = -D + (i / 14) * D * 2; if (i % 14) o.k.add(new THREE.TorusGeometry(0.13, 0.025, 4, 12, PI), F, [0, WALL + RH + 0.07, z], [0, PI / 2, 0]).ball(F, 0.045, [0, WALL + RH + 0.24, z]); else o.k.lathe(F, [[0.12, 0], [0.13, 0.06], [0.05, 0.12], [0.1, 0.2], [0.09, 0.27], [0.03, 0.34], [0.02, 0.6], [0, 0.66]], [0, WALL + RH + 0.05, z], undefined, 12); }
    for (const z of [D, -D]) for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) bar(0.045, RH * (1 - abs(x) / W), 0.045, x, WALL + (RH * (1 - abs(x) / W)) / 2, z);
    o.k.add(new THREE.TorusGeometry(0.36, 0.05, 6, 24), F, [0, WALL + 0.62, D + 0.03]); for (let i = 0; i < 3; i++) bar(0.03, 0.72, 0.03, 0, WALL + 0.62, D + 0.03, [0, 0, (i / 3) * PI]);
    // 玻璃（合成一塊）
    const G = [];
    const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); G.push(g); };
    for (const s of [-1, 1]) { quad([s * W, BASE, D], [s * W, BASE, -D], [s * W, WALL, -D], [s * W, WALL, D]); quad([s * W, WALL, D], [s * W, WALL, -D], [0, WALL + RH, -D], [0, WALL + RH, D]); quad([s * 1.0, BASE, D], [s * W, BASE, D], [s * W, WALL, D], [s * 1.0, WALL, D]); }
    quad([-W, BASE, -D], [W, BASE, -D], [W, WALL, -D], [-W, WALL, -D]); for (const z of [D, -D]) quad([-W, WALL, z], [W, WALL, z], [0, WALL + RH, z], [0, WALL + RH, z]);
    // 雙開門（往外打開一點）
    for (const s of [-1, 1]) {
      const a = s * 0.95; const at = (u) => [s * 1.0 - s * u * cos(0.95), D + 0.04 + u * sin(0.95)];
      for (const u of [0.04, 0.94]) { const [x, z] = at(u); bar(0.08, 2.05, 0.06, x, 1.06, z, [0, a, 0]); }
      for (const y of [0.08, 0.78, 1.42, 2.05]) { const [x, z] = at(0.49); bar(0.96, 0.07, 0.05, x, y, z, [0, a, 0]); }
      const [x0, z0] = at(0.04); const [x1, z1] = at(0.94); quad([x0, 0.1, z0], [x1, 0.1, z1], [x1, 2.05, z1], [x0, 2.05, z0]);
      o.k.ball(GOLD, 0.055, [at(0.86)[0], 1.0, at(0.86)[1] + 0.05]);
      bar(0.11, 2.3, 0.11, s * 1.03, 1.15, D);
    }
    o.extra.push((add) => { const m = add(mergeGeometries(G), pm('ghG', () => new THREE.MeshStandardMaterial({ color: 0xd6f1e6, roughness: 0.05, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }))); m.renderOrder = 2; });
    // 裡面：地上兩排花床、吊籃、一棵檸檬樹
    for (const s of [-1, 1]) { o.k.box(WOOD, [1.2, 0.5, D * 1.75], [s * 2.55, 0.25, 0], undefined, 0.03).box(0x6d4f3a, [1.08, 0.06, D * 1.7], [s * 2.55, 0.5, 0], undefined, 0.01); for (let i = 0; i < 12; i++) { const z = -2.75 + i * 0.5; const x = s * (2.32 + (i % 2) * 0.44); o.k.ball(i % 2 ? LEAF : LEAF2, 0.22, [x, 0.68 + (i % 3) * 0.05, z], [1, 0.85, 1]); for (let j = 0; j < 3; j++) o.flower(x + cos(j * 2.1) * 0.13, 0.9 + (i % 3) * 0.05, z + sin(j * 2.1) * 0.13, FLOWERS[(i + s + 5) % 5], 0.07); } }
    // 屋簷垂下來的小葉子、小花（跟本來一樣）
    for (const q of [-1, 1]) for (let i = 0; i < 20; i++) { const zz = -D + 0.2 + i * 0.35; const y = WALL - 0.1 - (i % 3) * 0.1; o.k.add(new THREE.SphereGeometry(0.12, 6, 4), i % 2 ? LEAF : LEAF2, [q * (W + 0.05), y, zz], [i, 0.3, 0], [0.45, 1, 0.8]); if (i % 4 === 0) o.flower(q * (W + 0.12), y - 0.06, zz, FLOWERS[i % 5], 0.07); }
    o.pot(1.55, D + 0.45, 0.95, 1); o.pot(-1.55, D + 0.45, 0.95, 3);
  },

  // 🏡 雙層小木屋：一根一根圓木、木瓦屋頂、陽台、石頭煙囪
  cabin(o) {
    const [W, D, WALL, RH] = [3.4, 3.4, 4.4, 1.9];
    const logs = o.m.canvas.map?.repeat.x === 1; // 原木花色：一根圓木剛好對到貼圖上的一根
    const N = 12;
    const h = WALL / N;
    const log = (a, b, y, r = h * 0.56) => {
      const [A, B] = [V(a), V(b)]; const len = A.distanceTo(B); const g = new THREE.CylinderGeometry(r, r, len, 9, 1, true);
      for (let i = 0, u = g.attributes.uv; i < u.count; i++) u.setXY(i, logs ? u.getY(i) * (len / 2) : (u.getY(i) * len) / 24 + a[0] * 0.01, logs ? 0.25 * (abs(((u.getX(i) + 0.25) % 1) - 0.5) * 2) : y / 9 + u.getX(i) * 0.05);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(0.5); o.geo(o.C, g, [m.x, y, m.z]);
    };
    const ends = [];
    const E = 0.32;
    for (let i = 0; i < N; i++) {
      const y = (i + 0.5) * h;
      for (const s of [-1, 1]) { log([s * W, 0, -D - E], [s * W, 0, D + E], y); for (const z of [-D - E, D + E]) ends.push([s * W, y, z, 0]); }
      const y2 = y + (i < N - 1 ? h / 2 : 0) * 0.0;
      log([-W - E, 0, -D], [W + E, 0, -D], y2);
      if (y < 2.05) { log([-W - E, 0, D], [-0.78, 0, D], y2); log([0.78, 0, D], [W + E, 0, D], y2); } else log([-W - E, 0, D], [W + E, 0, D], y2);
      for (const s of [-1, 1]) for (const z of [-D, D]) ends.push([s * (W + E), y2, z, 1]);
    }
    for (const [x, y, z, k] of ends) { const s = Math.sign(k ? x : z); const p = k ? [x + s * 0.004, y, z] : [x, y, z + s * 0.004]; const r = k ? [0, (s * PI) / 2, 0] : [0, s > 0 ? 0 : PI, 0]; o.k.add(new THREE.CircleGeometry(h * 0.55, 9), 0xe0bb86, p, r); const q = k ? [p[0] + s * 0.004, y, z] : [x, y, p[2] + s * 0.004]; o.k.add(new THREE.RingGeometry(h * 0.24, h * 0.31, 7), 0xc0905c, q, r); }
    // 山牆：短短的圓木往上疊
    for (let i = 0; i < 5; i++) { const y = WALL + (i + 0.5) * h; const x = W * (1 - (y - WALL + h * 0.4) / RH); if (x > 0.1) for (const z of [-D, D]) log([-x, 0, z], [x, 0, z], y); }
    for (const s of [-1, 1]) o.k.shape(WOOD2, [[-W, 0], [W, 0], [0, RH]], 0.04, [0, WALL, s * D - 0.02]);
    // 木瓦屋頂：一排一排，每片圓圓的下緣
    const O = 0.55; const sl = Math.atan2(RH, W); const L = hypot(W + O, ((W + O) * RH) / W);
    for (const s of [-1, 1]) {
      o.geo(o.A, new THREE.BoxGeometry(L, 0.07, D * 2 + O * 2), [(s * (W + O)) / 2, WALL + RH - (((W + O) / 2) * RH) / W + 0.12, 0], [0, 0, -s * sl]);
      // 木瓦：一排蓋一排，每片下緣翹起一點、長短差一點點，邊邊才看得出一片一片的
      const roofAt = (d, up) => [s * (d * cos(sl) - 0 + up * sin(sl)), WALL + RH + 0.12 - d * sin(sl) + up * cos(sl)];
      const rows = 10; const full = L + 0.05; const h0 = full / rows; const n = 17; const w = (D * 2 + O * 2) / n;
      for (let j = 0; j < rows; j++) for (let i = 0; i < n + (j % 2); i++) {
        const half = j % 2 && (i === 0 || i === n); const z = -D - O + (j % 2 ? i * w + (i === 0 ? w / 4 : i === n ? -w / 4 : 0) : (i + 0.5) * w);
        const ln = h0 + 0.1 + ((i * 5 + j * 3) % 4) * 0.022; const [x, y] = roofAt(j * h0 + ln / 2 - 0.02, 0.075);
        o.geo(o.A, new THREE.BoxGeometry(ln, 0.05, (half ? w / 2 : w) - 0.035), [x, y, z], [0, 0, -s * (sl - 0.13)]);
      }
      for (const z of [-D - O, D + O]) { o.k.box(WOOD2, [L + 0.05, 0.2, 0.09], [(s * (W + O)) / 2, WALL + RH - (((W + O) / 2) * RH) / W + 0.09, z], [0, 0, -s * sl], 0.02); }
    }
    o.rod(0, [0, WALL + RH + 0.24, -D - O], [0, WALL + RH + 0.24, D + O], 0.13, 10, o.A);
    // 窗：木窗框、窗簾、窗板、花台
    const win = (x, y, z, ry, w = 0.86, hh = 0.86, box = true) => {
      const Y = new THREE.Vector3(0, 1, 0); const at = (a, b, c) => { const v = V([a, b, c]).applyAxisAngle(Y, ry); return [x + v.x, y + v.y, z + v.z]; }; const R = [0, ry, 0];
      o.k.add(new THREE.PlaneGeometry(w, hh), GLOW, at(0, 0, 0.23), R, 1, true);
      for (const s of [-1, 1]) { o.k.box(WOOD2, [0.09, hh + 0.12, 0.12], at(s * w * 0.52, 0, 0.24), R, 0.015).box(WOOD2, [w + 0.14, 0.09, 0.12], at(0, s * hh * 0.52, 0.24), R, 0.015); o.k.shape(0xf6d9cf, [[0, hh / 2], [-s * 0.27, hh / 2], [-s * 0.05, -hh * 0.18], [0, -hh * 0.18]], 0.01, at(s * w * 0.48, 0, 0.235), R); }
      o.k.box(WOOD2, [0.045, hh, 0.05], at(0, 0, 0.25), R, 0.005).box(WOOD2, [w, 0.045, 0.05], at(0, 0.05, 0.25), R, 0.005);
      if (box !== null) o.k.box(WOOD, [w + 0.3, 0.09, 0.2], at(0, -hh * 0.52 - 0.07, 0.28), R, 0.02);
    };
    win(-2.1, 1.15, D, 0); win(2.1, 1.15, D, 0); win(-2.15, 3.35, D, 0, 0.7, 0.8); win(2.15, 3.35, D, 0, 0.7, 0.8);
    for (const s of [-1, 1]) for (const z of [-1.5, 1.4]) { win(s * W, 1.3, z, (s * PI) / 2); win(s * W, 3.4, z, (s * PI) / 2, 0.75, 0.75, false); }
    o.k.add(new THREE.CircleGeometry(0.34, 22), GLOW, [0, WALL + 0.72, D + 0.24], undefined, 1, true).add(new THREE.TorusGeometry(0.36, 0.06, 7, 24), WOOD2, [0, WALL + 0.72, D + 0.24]).box(WOOD2, [0.045, 0.68, 0.04], [0, WALL + 0.72, D + 0.25]).box(WOOD2, [0.68, 0.045, 0.04], [0, WALL + 0.72, D + 0.25]);
    // 門、花圈、門廊
    for (let i = 0; i < 4; i++) o.k.box(i % 2 ? 0x8f623c : 0x855834, [0.37, 1.96, 0.08], [-0.57 + i * 0.38, 0.98, D + 0.08], undefined, 0.015);
    for (const s of [-1, 1]) o.k.box(WOOD2, [0.15, 2.12, 0.2], [s * 0.84, 1.06, D + 0.12], undefined, 0.02); o.k.box(WOOD2, [1.84, 0.16, 0.22], [0, 2.1, D + 0.12], undefined, 0.02);
    o.k.ball(GOLD, 0.06, [0.52, 0.95, D + 0.17]); o.k.box(0x6a5644, [0.5, 0.05, 0.03], [-0.46, 0.45, D + 0.135]).box(0x6a5644, [0.5, 0.05, 0.03], [-0.46, 1.5, D + 0.135]);
    // 陽台：板子、欄杆、兩根柱子撐著（也是門口的屋簷）、玻璃門
    const z1 = D + 1.2; for (let i = 0; i < 9; i++) o.k.box(i % 2 ? PALE : 0xbd8d5a, [0.32, 0.12, 1.15], [-1.32 + i * 0.33, 2.36, D + 0.68], undefined, 0.015);
    for (const s of [-1, 1]) { o.k.cyl(WOOD, [0.1, 0.11, 2.36, 12], [s * 1.36, 1.18, z1 - 0.08]); o.k.cyl(WOOD, [0.075, 0.075, 0.95, 10], [s * 1.42, 2.88, z1 - 0.06]).ball(GOLD, 0.085, [s * 1.42, 3.4, z1 - 0.06]); o.rod(WOOD, [s * 1.42, 3.22, D + 0.2], [s * 1.42, 3.22, z1 - 0.06], 0.05); for (let i = 0; i < 3; i++) o.rod(PALE, [s * 1.42, 2.42, D + 0.4 + i * 0.27], [s * 1.42, 3.22, D + 0.4 + i * 0.27], 0.03, 6); }
    o.rod(WOOD, [-1.42, 3.22, z1 - 0.06], [1.42, 3.22, z1 - 0.06], 0.055); for (let i = 1; i < 10; i++) o.rod(PALE, [-1.42 + i * 0.284, 2.42, z1 - 0.06], [-1.42 + i * 0.284, 3.22, z1 - 0.06], 0.03, 6); 
    o.k.add(new THREE.PlaneGeometry(1.3, 1.55), GLOW, [0, 3.2, D + 0.23], undefined, 1, true); for (const x of [-0.68, 0, 0.68]) o.k.box(WOOD2, [0.09, 1.65, 0.1], [x, 3.2, D + 0.25], undefined, 0.015); for (const y of [3.6, 4.02]) o.k.box(WOOD2, [1.42, 0.07, 0.08], [0, y, D + 0.25], undefined, 0.015);
    o.deck(2.9, D + 0.2, 1.0, 0xb98a58);
    // 煙囪（右後）：跟本來一樣方方的米白色，一塊一塊整齊的石磚（作者 12/29 00:45「煙囪有點醜」）
    const [cx, cz] = [1.55, -1.5]; const SB = [0xd9cfbd, 0xcfc4b0, 0xe2d9c8, 0xd4c8b4];
    o.k.box(0xb8ac98, [0.68, 1.9, 0.68], [cx, 5.55, cz]);
    for (let j = 0; j < 7; j++) for (let f = 0; f < 4; f++) { const a = (f * PI) / 2; const y = 4.95 + j * 0.235; for (const [u, w] of j % 2 ? [[-0.18, 0.34], [0.18, 0.34]] : [[-0.27, 0.16], [0, 0.34], [0.27, 0.16]]) o.k.box(SB[(j * 3 + f + (u > 0 ? 1 : 0)) % 4], [w, 0.21, 0.05], [cx + sin(a) * 0.345 + cos(a) * u, y, cz + cos(a) * 0.345 - sin(a) * u], [0, a, 0]); }
    o.k.box(0xe8dfcf, [0.86, 0.1, 0.86], [cx, 6.55, cz], undefined, 0.04).box(0xd9cfbd, [0.98, 0.11, 0.98], [cx, 6.65, cz], undefined, 0.04);
    o.k.lathe(0xc77a58, [[0, 0], [0.2, 0], [0.17, 0.08], [0.16, 0.28], [0.21, 0.3], [0.21, 0.36], [0.14, 0.36], [0.13, 0.2], [0, 0.2]], [cx, 6.7, cz], undefined, 16);
  },

  // 🐳 藍鯨帳篷：圓滾滾、笑咪咪，肚子有一條一條的紋路，尾巴翹起來噴水
  whale(o) {
    const R = 3.8;
    const H = 3.12;
    const [B1, B2, W1, W2] = [0x5b93d8, 0x4a7fc6, 0xf7f8fc, 0xd5e0f0];
    // 身體：前面圓、後面收進尾巴；肚子到背是一條軟軟的波浪線
    const shape = (a, th) => { const back = max(0, -cos(a)); const r = R * sin(th) ** 0.86 * (1 - 0.03 * back); return [sin(a) * r, H * cos(th) ** 0.94, cos(a) * r + back * 0.25 * sin(th) * cos(th)]; };
    const line = (a) => 1.27 - 0.3 * max(0, cos(a)) ** 0.8 - 0.03 * sin(a * 3); // 白肚子從這裡開始（角度）
    const S = (c, n, m, f) => { const g = new Out(o.m); const L = []; g.surf(L, n, m, f); o.k.add(L[0], c); };
    S(B1, 72, 18, (u, t) => shape(u * TAU, 0.0001 + t * line(u * TAU)));
    S(W1, 72, 7, (u, t) => { const a = u * TAU; const l = line(a); const [x, y, z] = shape(a, l + t * (PI / 2 - l)); const f = 1.004; return [x * f, y, z * f]; });
    for (let i = -7; i <= 7; i++) { const a = i * 0.155; if (abs(i) < 2) continue; o.tube(W2, Array.from({ length: 6 }, (_, j) => { const th = line(a) + 0.09 + (j / 5) * (PI / 2 - line(a) - 0.1); const [x, y, z] = shape(a, th); return [x * 1.007, y, z * 1.007]; }), 0.028, 9, 5); }
    const on = (a, th, d) => { const p = V(shape(a, th)); const n = V(shape(a + 0.01, th)).sub(p).cross(V(shape(a, th + 0.01)).sub(p)).normalize(); if (n.dot(p) < 0) n.negate(); return [p.addScaledVector(n, d), n]; };
    const face = (g, c, a, th, d, s = 1, lit = false, roll = 0) => { const [p, n] = on(a, th, d); const m = new THREE.Matrix4().lookAt(n, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); const e = new THREE.Euler().setFromRotationMatrix(m.multiply(new THREE.Matrix4().makeRotationZ(roll))); o.k.add(g, c, [p.x, p.y, p.z], [e.x, e.y, e.z], s, lit); };
    for (const s of [-1, 1]) {
      face(new THREE.SphereGeometry(0.3, 20, 14), 0x2b2a3a, s * 0.56, 0.86, 0.0, [0.85, 1.1, 0.4]);
      face(new THREE.SphereGeometry(0.095, 12, 8), 0xffffff, s * 0.56 - 0.03, 0.82, 0.115, [1, 1, 0.4], true); face(new THREE.SphereGeometry(0.045, 8, 6), 0xffffff, s * 0.56 + 0.03, 0.905, 0.11, [1, 1, 0.4], true);
      face(new THREE.SphereGeometry(0.3, 16, 8), 0xffa8b8, s * 0.86, 1.02, -0.005, [1, 0.62, 0.12]);
      // 胸鰭
      const L = []; new Out(o.m).surf(L, 10, 12, (u, t) => { const g = u * TAU; const w = 0.62 * sin(PI * min(1, t * 0.86 + 0.14)) ** 0.7; return [s * (R * 0.9 + t * 1.45), 0.85 - t * 0.62 + sin(g) * 0.13 * (1 - t * 0.6), 0.45 - t * 0.75 + cos(g) * w]; }); o.k.add(L[0], B2);
    }
    // 微笑（在門的上面）
    o.tube(B2, Array.from({ length: 13 }, (_, i) => { const a = -0.42 + (i / 12) * 0.84; const [p] = on(a, 0.93 + 0.055 * cos((a / 0.42) * PI / 2), 0.012); return [p.x, p.y, p.z]; }), 0.036, 24, 6);
    for (const s of [-1, 1]) { const [p] = on(s * 0.42, 0.93, 0.012); o.k.ball(B2, 0.05, [p.x, p.y, p.z]); }
    // 背上的淺色斑點
    for (const [a, th, r] of [[1.6, 0.6, 0.2], [2.0, 0.5, 0.13], [1.8, 0.82, 0.12], [-1.7, 0.58, 0.18], [-2.1, 0.72, 0.14], [0.2, 0.34, 0.13], [-0.35, 0.42, 0.1], [2.6, 0.7, 0.17]]) face(new THREE.SphereGeometry(r, 12, 6), 0x86b3e6, a, th, -0.01, [1, 1, 0.15]);
    // 尾巴
    const Lt = []; new Out(o.m).surf(Lt, 16, 14, (u, t) => { const g = u * TAU; const r = 1.55 * (1 - t) ** 1.2 + 0.24; return [cos(g) * r, 1.05 + 2.05 * t ** 1.7 + sin(g) * r * 0.72, -R * 0.72 - 1.75 * t + sin(g) * r * 0.5 * t]; }); o.k.add(Lt[0], B1);
    for (const s of [-1, 1]) { const L = []; new Out(o.m).surf(L, 12, 14, (u, t) => { const g = u * TAU; const w = 0.56 * sin(PI * (0.12 + t * 0.88)) ** 0.75; return [s * t * 1.42, 3.2 + 0.62 * t ** 1.4 + sin(g) * 0.12 * (1 - t * 0.7), -4.62 - 0.42 * t + cos(g) * w - 0.25 * t * t]; }); o.k.add(L[0], B2); }
    // 噴水
    const wt = 0xbfe8fb; const y0 = H - 0.04; o.k.cyl(B2, [0.2, 0.26, 0.08, 18], [0, y0 + 0.02, 0.1]);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; o.tube(wt, [[0, y0, 0.1], [cos(a) * 0.12, y0 + 0.75, 0.1 + sin(a) * 0.12], [cos(a) * 0.5, y0 + 1.12, 0.1 + sin(a) * 0.5], [cos(a) * 0.86, y0 + 0.78, 0.1 + sin(a) * 0.86]], 0.07, 14, 6); o.k.add(new THREE.SphereGeometry(0.115, 9, 7), wt, [cos(a) * 0.9, y0 + 0.62, 0.1 + sin(a) * 0.9], undefined, [1, 1.3, 1]); }
    // 門：圓拱小木門＋救生圈＋小星星
    const z = R - 0.02; o.k.add(new THREE.ExtrudeGeometry(o.arch(0.92, 0.98), { depth: 0.28, bevelEnabled: false, curveSegments: 16 }), W1, [0, 0, z - 0.1]);
    o.k.add(new THREE.ShapeGeometry(o.arch(0.76, 0.98), 16), 0xf2f4fa, [0, 0.01, z + 0.19]); for (const x of [-0.38, 0, 0.38]) o.k.box(0xd5dbe8, [0.02, 1.55, 0.02], [x, 0.78, z + 0.195], undefined, 0.002);
    o.k.add(new THREE.CircleGeometry(0.23, 20), GLOW, [0, 1.18, z + 0.21], undefined, 1, true).add(new THREE.TorusGeometry(0.24, 0.045, 7, 22), 0xc9d6ea, [0, 1.18, z + 0.21]).ball(GOLD, 0.055, [0.52, 0.78, z + 0.23]);
    o.mat(1.2, z + 0.24, 0x9cc4ec);
  },

  // 🔭 玻璃星空圓頂屋：8 條黃銅骨架、原木圍牆、望遠鏡、星星燈
  stardome(o, { brass, glass, frost }) {
    const R = 3.8;
    const BASE = 0.75;
    const SY = 0.82;
    o.wrap(o.C, (a, t) => [R + 0.03 * abs(sin(a * 20)), t * BASE], { gap: 0.3, nv: 1, nu: 160, v1: 0.6 });
    for (const y of [0.06, BASE]) o.tube(y > 0.1 ? 0xb98a58 : WOOD2, Array.from({ length: 49 }, (_, i) => { const a = 0.29 + (i / 48) * (TAU - 0.58); return [sin(a) * (R + 0.02), y, cos(a) * (R + 0.02)]; }), y > 0.1 ? 0.13 : 0.1, 120, 7);
    // 黃銅骨架：跟本來一樣 8 條經線、2 圈緯線、頂端小圓環；接點多了小圓扣
    const B = [];
    const P = (a, k) => { const q = Math.sqrt(1 - k * k) * (R + 0.02); return [sin(a) * q, BASE + R * k * SY, cos(a) * q]; };
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; o.tube(0, Array.from({ length: 11 }, (_, j) => P(a, sin((j / 10) * (PI / 2) * 0.975))), 0.045, 22, 6, B); for (const k of [0.45, 0.8]) o.geo(B, new THREE.SphereGeometry(0.085, 9, 7), P(a, k)); o.geo(B, new THREE.CylinderGeometry(0.09, 0.11, 0.12, 10), P(a, 0.0)); }
    for (const k of [0.45, 0.8]) o.geo(B, new THREE.TorusGeometry(Math.sqrt(1 - k * k) * (R + 0.02), 0.036, 6, 56), [0, BASE + R * k * SY, 0], [PI / 2, 0, 0]);
    o.geo(B, new THREE.TorusGeometry(0.36, 0.07, 8, 24), [0, BASE + R * SY, 0], [PI / 2, 0, 0]); o.geo(B, new THREE.SphereGeometry(0.1, 10, 8), [0, BASE + R * SY + 0.06, 0]);
    // 望遠鏡
    const [tx, tz] = [2.35, R + 0.55]; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; o.rod(WOOD, [tx, 1.18, tz], [tx + cos(a) * 0.42, 0, tz + sin(a) * 0.42], 0.032, 7); }
    const tl = (r0, r1, len, d) => { const g = new THREE.CylinderGeometry(r0, r1, len, 16); g.translate(0, d, 0); g.rotateX(0.95); g.rotateY(0.35); o.geo(B, g, [tx, 1.3, tz]); }; tl(0.13, 0.11, 0.75, 0.25); tl(0.09, 0.09, 0.5, -0.32); tl(0.155, 0.155, 0.07, 0.62); tl(0.06, 0.05, 0.14, -0.62); o.k.ball(WOOD2, 0.1, [tx, 1.2, tz]);
    o.extra.push((add) => {
      const m = add(mergeGeometries(B), brass); m.castShadow = true;
      const gl = add(new THREE.SphereGeometry(R, 40, 14, 0, TAU, 0, PI / 2), glass, 0, BASE, 0); gl.scale.y = SY; gl.renderOrder = 2;
      const fr = add(new THREE.SphereGeometry(R + 0.01, 40, 5, 0, TAU, PI / 2 - 0.5, 0.5), frost, 0, BASE, 0); fr.scale.y = SY; fr.renderOrder = 3;
    });
    o.k.add(new THREE.CircleGeometry(R - 0.12, 36), 0xecc68e, [0, BASE + 0.02, 0], [-PI / 2, 0, 0], 1, true);
    // 門：圓拱木門框、玻璃門、星星
    const z = R + 0.06;
    for (const s of [-1, 1]) o.k.box(WOOD, [0.17, 1.5, 0.62], [s * 1.02, 0.75, z - 0.12], undefined, 0.03); o.k.add(new THREE.TorusGeometry(1.02, 0.095, 8, 28, PI), WOOD, [0, 1.5, z + 0.12]).add(new THREE.CylinderGeometry(1.03, 1.03, 0.55, 26, 1, true, PI / 2, PI), 0xc79a68, [0, 1.5, z - 0.12], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0.03, 0); sh.lineTo(0.92, 0); sh.lineTo(0.92, 1.5); sh.absarc(0, 1.5, 0.92, 0, PI / 2 - 0.03, false); sh.closePath(); const g = new THREE.ShapeGeometry(sh, 12); if (s < 0) g.scale(-1, 1, 1); o.k.add(g, 0xffe2ac, [0, 0.02, z + 0.08], s < 0 ? undefined : undefined, 1, true); o.k.box(WOOD2, [0.07, 2.38, 0.06], [s * 0.05, 1.2, z + 0.1], undefined, 0.01).box(WOOD2, [0.88, 0.07, 0.05], [s * 0.48, 0.72, z + 0.1], undefined, 0.01).box(0xb98a58, [0.88, 0.68, 0.05], [s * 0.48, 0.36, z + 0.09], undefined, 0.01).ball(GOLD, 0.05, [s * 0.15, 1.1, z + 0.15]); }
    // 圍牆上的星星燈、木平台、花
    for (let i = 0; i < 22; i++) { const a = 0.5 + (i / 21) * (TAU - 1.0); const p = [sin(a) * (R + 0.18), BASE - 0.1 - 0.06 * (i % 2), cos(a) * (R + 0.18)]; o.k.add(new THREE.OctahedronGeometry(0.085, 0), 0xffe49a, p, [0, a, 0], [1, 1.2, 0.6], true); }
    o.tube(0x6a5644, Array.from({ length: 45 }, (_, i) => { const a = 0.48 + (i / 44) * (TAU - 0.96); return [sin(a) * (R + 0.17), BASE + 0.0 - 0.05 * abs(sin(i * PI / 2)), cos(a) * (R + 0.17)]; }), 0.012, 90, 4);
    o.deck(2.5, z + 0.2, 0.85, 0xb98a58);
  },
};

export const OUTSIDE_NEW = ['bell', 'aframe', 'dome', 'yurt', 'circus', 'mushroom', 'greenhouse', 'cabin', 'whale', 'stardome', 'houseboat', 'treehouse'];
T.houseboat = houseboat;
T.treehouse = treehouse;
/** 蓋一頂（只有外面）；add＝tentShapes 的 add(geo, mat) */
export function buildOutside(id, mats, add, opt = {}) {
  if (!T[id]) return false;
  const o = new Out(mats);
  T[id](o, opt, pm);
  o.build(add);
  if (id === 'houseboat') boatWater(add, pm);
  return true;
}
