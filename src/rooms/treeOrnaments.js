import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🎀 心願大樹的 9 種吊飾（作者 1/2「其實都不太像，模型優化」→ 圓滑、放大 3 成；只有小魚和螢火蟲有眼睛）
 *   每種合成一塊（顏色寫在頂點），整棵樹每種只畫一次。掛繩頂端在 y＝0.2，正面朝 +z
 */
const { PI, sin, cos, sqrt, abs, max, min } = Math;
const TAU = PI * 2;
const SCALE = 1.3;
const TOP = 0.2;
const GOLD = 0xf2c463;

const surface = (pos, idx) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** 照外框鼓起來的胖片（愛心、星星）：out(角度) 回傳外框的 [x, y]；h＝多厚 */
function puffy(out, h, n = 20, rings = 3) {
  const pos = [];
  const idx = [];
  const m = rings * 2;
  for (let j = 0; j <= m; j++) {
    const p = (j / m) * PI; // 前面中心 → 邊 → 後面中心
    for (let i = 0; i < n; i++) {
      const [x, y] = out((i / n) * TAU);
      const s = sin(p) ** 0.8;
      pos.push(x * s, y * s, cos(p) * h);
    }
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  return surface(pos, idx);
}
const starOut = (R, r, rot = 0) => (a) => {
  const k = (cos(5 * (a - PI / 2 - rot)) + 1) / 2;
  const q = r + (R - r) * k ** 1.35;
  return [cos(a) * q, sin(a) * q];
};
/** 沿著線、粗細會變的管子（彎月、流星尾巴）：at(t) 回傳 [x, y, z]、rad(t) 粗細 */
function taper(at, rad, n = 14, seg = 7, flat = 1) {
  const pos = [];
  const idx = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n;
    const [x, y, z] = at(t);
    const [x0, y0] = at(max(0, t - 0.01));
    const [x1, y1] = at(min(1, t + 0.01));
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU;
      const r = rad(t);
      pos.push(x - ((y1 - y0) / l) * cos(a) * r, y + ((x1 - x0) / l) * cos(a) * r, z + sin(a) * r * flat);
    }
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * seg + i;
      const b = j * seg + ((i + 1) % seg);
      idx.push(a, b, a + seg, b, b + seg, a + seg);
    }
  return surface(pos, idx);
}
/** 薄片（緞帶尾巴、魚鰭、紙條）：點照順序圍一圈 */
const sheet = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))));
const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);

const MAKE = {
  ribbon(k, c) {
    const dark = 0xb32c38;
    for (const s of [-1, 1]) {
      k.ball(0.058, c, s * 0.066, 0.016, 0, { s: [1.18, 0.86, 0.5], r: [0, 0, s * 0.32], seg: 12, seg2: 8 }); // 緞帶圈
      k.ball(0.03, dark, s * 0.072, 0.018, 0.018, { s: [1.15, 0.6, 0.5], r: [0, 0, s * 0.32], seg: 9, seg2: 6 }); // 圈圈裡面
      k.add(sheet([[-0.017, 0], [0.017, 0], [0.025, -0.145], [0, -0.118], [-0.025, -0.145]]), c, s * 0.012, -0.01, -0.006, { r: [0.08, s * 0.25, s * 0.34] }); // 剪叉的帶子
    }
    k.ball(0.027, dark, 0, 0.008, 0.012, { s: [0.95, 1.15, 0.9], seg: 10, seg2: 7 });
  },
  heart(k, c) {
    const out = (a) => {
      const t = PI / 2 - a;
      return [0.0064 * 16 * sin(t) ** 3, 0.0064 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + 0.005];
    };
    k.add(puffy(out, 0.05, 26), c, 0, -0.01, 0);
    k.ball(0.015, 0xffe3ec, -0.05, 0.035, 0.036, { s: [1.3, 0.8, 0.5], r: [0, 0, 0.6], seg: 8, seg2: 5 }); // 亮點
  },
  lantern(k) {
    const body = lathe([[0.045, -0.075], [0.078, -0.055], [0.096, -0.02], [0.098, 0.01], [0.085, 0.045], [0.045, 0.07]], 14);
    k.add(body, 0xff8a4a, 0, 0, 0);
    for (const [r, y] of [[0.08, -0.052], [0.0985, 0], [0.083, 0.048]]) k.add(new THREE.TorusGeometry(r, 0.005, 3, 14), 0xe0562c, 0, y, 0, { r: [PI / 2, 0, 0] }); // 骨架
    for (const y of [0.076, -0.082]) k.cyl(0.048, 0.048, 0.02, GOLD, 0, y, 0, { seg: 10 });
    k.ball(0.014, 0xd8443a, 0, -0.102, 0, { seg: 7, seg2: 5 });
    k.cyl(0.01, 0.022, 0.075, 0xd8443a, 0, -0.145, 0, { seg: 8 }); // 流蘇
  },
  fish(k, c) {
    const light = 0xcfeaff;
    k.ball(0.085, c, 0.012, 0, 0, { s: [1.15, 0.82, 0.55], seg: 12, seg2: 8 });
    k.ball(0.06, light, 0.012, -0.034, 0, { s: [1.22, 0.64, 0.78], seg: 12, seg2: 8 }); // 白肚子
    k.add(sheet([[0, 0.014], [-0.05, 0.06], [-0.078, 0.05], [-0.062, 0], [-0.078, -0.05], [-0.05, -0.06], [0, -0.014]]), 0x4fa3ec, -0.074, 0, 0); // 扇形尾巴
    k.add(sheet([[-0.04, 0], [-0.03, 0.045], [0.005, 0.05], [0.045, 0]]), 0x4fa3ec, 0.005, 0.055, 0); // 背鰭
    for (const s of [-1, 1]) {
      k.ball(0.022, 0x4fa3ec, -0.012, -0.018, s * 0.046, { s: [1.2, 0.65, 0.3], r: [0, 0, 0.5], seg: 8, seg2: 5 });
      k.ball(0.0165, 0xffffff, 0.068, 0.016, s * 0.033, { s: [1, 1, 0.5], seg: 9, seg2: 6 });
      k.ball(0.01, 0x2b2b38, 0.071, 0.016, s * 0.04, { s: [1, 1, 0.5], seg: 8, seg2: 5 });
    }
  },
  star(k, c) {
    k.add(puffy(starOut(0.112, 0.06), 0.042, 30), c, 0, 0, 0);
    k.add(puffy(starOut(0.062, 0.034), 0.03, 20, 2), 0xfff0a8, 0, 0, 0.019); // 中間亮一點
  },
  bell(k, c) {
    k.add(lathe([[0.072, -0.045], [0.08, -0.035], [0.084, 0], [0.072, 0.038], [0.042, 0.065], [0, 0.073]], 14), c, 0, 0.01, 0);
    k.add(new THREE.TorusGeometry(0.074, 0.006, 4, 14), 0x8fc4ee, 0, -0.035, 0, { r: [PI / 2, 0, 0] });
    for (const a of [-0.75, 0.15, 1.05]) // 玻璃上的小花
      for (let i = 0; i < 5; i++) k.ball(0.0105, a > 0.5 ? 0x7fb8f0 : 0xff8fa8, sin(a) * 0.084 + cos((i / 5) * TAU) * 0.013, 0.012 + sin((i / 5) * TAU) * 0.013, cos(a) * 0.084, { s: [1, 1, 0.5], seg: 5, seg2: 3 });
    k.cyl(0.003, 0.003, 0.085, 0xe8e0d0, 0, -0.075, 0, { seg: 4 });
    k.ball(0.014, 0x8fc4ee, 0, -0.06, 0, { seg: 8, seg2: 5 });
    k.add(new THREE.BoxGeometry(0.046, 0.105, 0.003), 0xfff3dc, 0, -0.165, 0, { r: [0, 0.25, 0.06] }); // 紙條
    k.add(new THREE.BoxGeometry(0.046, 0.016, 0.005), 0xff8fa8, 0.006, -0.205, 0, { r: [0, 0.25, 0.06] });
  },
  moon(k, c) {
    const A = 2.15;
    k.add(taper((t) => { const a = PI - A + 2 * A * t; return [cos(a) * 0.082 + 0.022, sin(a) * 0.088, 0]; }, (t) => 0.002 + 0.044 * sin(t * PI) ** 0.9, 16, 8, 0.8), c, 0, 0, 0, { r: [0, 0, -0.3] });
    k.add(puffy(starOut(0.036, 0.019), 0.015, 20, 1), 0xffdc6e, 0.062, 0.002, 0.004); // 旁邊一顆小星星
  },
  firefly(k, c) {
    k.ball(0.056, c, 0, -0.052, 0, { s: [0.95, 1.12, 0.95], seg: 11, seg2: 8 }); // 發亮的屁股
    k.ball(0.03, 0xf2ffd0, 0, -0.056, 0.032, { s: [1, 1.1, 0.8], seg: 9, seg2: 6 });
    k.ball(0.043, 0x7a5a44, 0, 0.014, 0, { s: [1, 0.8, 0.95], seg: 10, seg2: 6 });
    k.ball(0.041, 0x94705a, 0, 0.056, 0.004, { s: [1.08, 0.92, 1], seg: 10, seg2: 7 }); // 頭
    for (const s of [-1, 1]) {
      k.ball(0.05, 0xe6f7ff, s * 0.064, 0.006, -0.02, { s: [1.15, 0.62, 0.16], r: [0, s * 0.3, s * 0.55], seg: 8, seg2: 5 }); // 翅膀
      k.ball(0.0115, 0xffffff, s * 0.019, 0.06, 0.038, { s: [1, 1.1, 0.5], seg: 6, seg2: 4 });
      k.ball(0.0068, 0x2e2018, s * 0.019, 0.06, 0.0435, { seg: 6, seg2: 4 });
      k.add(taper((t) => [s * (0.014 + 0.028 * t), 0.09 + 0.03 * sin(t * 1.9), 0.006], () => 0.0032, 5, 4), 0x7a5a44, 0, 0, 0);
      k.ball(0.007, 0x7a5a44, s * 0.042, 0.118, 0.006, { seg: 6, seg2: 4 });
    }
  },
  meteor(k) {
    for (const [x, y, l, r, c] of [[0.0, 0.03, 0.2, 0.02, 0xffffff], [0.018, 0.0, 0.16, 0.0145, 0xa9d8ff], [-0.016, 0.048, 0.15, 0.0145, 0xffe48a]])
      k.add(taper((t) => [x + 0.05 + l * t * 0.82, y + l * (0.35 * t + 0.42 * t * t), -0.008], (t) => r * (1 - t) ** 0.8 + 0.0015, 7, 5, 0.6), c, -0.035, -0.005, 0); // 三條彎彎的尾巴
    k.add(puffy(starOut(0.082, 0.044, 0.25), 0.032, 30), 0xffe48a, 0, -0.01, 0.006);
    k.add(puffy(starOut(0.045, 0.024, 0.25), 0.022, 20, 1), 0xfffbe0, 0, -0.01, 0.022);
  },
};

/** 發亮的吊飾不受燈光照（晚上才亮），所以自己先把亮暗畫進顏色，看起來才是立體的 */
function shade(g) {
  const c = g.attributes.color;
  const n = g.attributes.normal;
  for (let i = 0; i < c.count; i++) {
    const k = min(1, max(0.5, 0.76 + 0.16 * n.getY(i) + 0.2 * n.getZ(i)));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
}

export function buildOrnamentGeometry(def) {
  const k = kit();
  MAKE[def.id]?.(k, def.color);
  if (def.id !== 'firefly') k.add(new THREE.TorusGeometry(0.01, 0.0028, 3, 8), GOLD, 0, def.id === 'meteor' ? 0.078 : 0.088, 0); // 小吊環
  k.cyl(0.0032, 0.0032, 0.11, 0xf2e6cc, 0, 0.145, 0, { seg: 4 }); // 掛繩
  const g = k.geo();
  if (def.glow) shade(g);
  g.translate(0, -TOP, 0).scale(SCALE, SCALE, SCALE).translate(0, TOP, 0); // 從掛繩頂端放大，樹上的位置不變
  return g;
}
