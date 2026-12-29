import { DISC_COLORS } from './furnitureCatalog.js';
import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { mirrorMat } from './furnitureJan15.js';
import { lathe, rbox, tube, cloth, flower } from './furniturePass2.js';

/**
 * 🎫 月票家具第三批重做（作者 12/27 16:38「可」；模擬圖 126）
 *   pass_sink 洗手台、pass_gramophone 唱片機、pass_tv 大電視、pass_speaker 木頭喇叭、pass_coffee 咖啡機、
 *   pass_bathtub 泡泡浴缸、pass_vanity 化妝台、pass_jelly 水母燈、pass_bouncebed 彈簧床
 *   大小、位置、座位、按 E 的功能都跟以前一樣；⚡ 同一種材質合成一塊、形狀和材質大家共用
 */
const { PI, sin, cos, abs } = Math;
const TAU = PI * 2;
const GOLD = 0xe0b45c;
const SILVER = 0xd5dae0;
const CREAM = 0xfff6e8;
const W = 0xffffff;
const seg = (a, b) => ({ seg: a, seg2: b });
const around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
const hoop = (k, rx, rz, y, r, c, n = 40, m = 6) => tube(k, around(n, (a) => [cos(a) * rx, typeof y === 'function' ? y(a) : y, sin(a) * rz]), r, c, n + 8, m, true);
const face = (k, x, y, z, s, o = {}) => {
  for (const q of [-1, 1]) {
    k.ball(0.013 * s, 0x3a2822, x + q * 0.042 * s, y, z, { s: [0.85, 1.1, 0.4], ...seg(8, 6) });
    k.ball(0.0045 * s, W, x + q * 0.042 * s + 0.004 * s, y + 0.005 * s, z + 0.005 * s, seg(5, 3));
    k.ball(0.017 * s, 0xffa9b2, x + q * 0.076 * s, y - 0.02 * s, z - (o.b ?? 0), { s: [1, 0.6, 0.25], ...seg(7, 4) });
  }
  tube(k, [[x - 0.014 * s, y - 0.013 * s, z], [x, y - 0.022 * s, z + 0.001], [x + 0.014 * s, y - 0.013 * s, z]], 0.003 * s, 0x6a4236, 6, 4);
};
const leafy = (k, x, y, z, s) => {
  lathe(k, [[0, 0], [0.026 * s, 0], [0.036 * s, 0.05 * s], [0.032 * s, 0.05 * s], [0, 0.044 * s]], 0xf3e3cd, x, y, z, 12);
  for (let i = 0; i < 9; i++) k.ball(0.036 * s, i % 2 ? 0x7fae5a : 0x9cc872, x + cos(i * 2.4) * 0.022 * s, y + (0.07 + (i % 3) * 0.016) * s, z + sin(i * 2.4) * 0.022 * s, { s: [0.42, 0.95, 0.2], r: [sin(i * 2.4) * 0.8, -i * 2.4, -cos(i * 2.4) * 0.8], ...seg(6, 5) });
};
const heart = (r, d) => {
  const s = new THREE.Shape();
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.7, r * 0.1, -r * 0.75, r * 1.25, 0, r * 0.45);
  s.bezierCurveTo(r * 0.75, r * 1.25, r * 1.7, r * 0.1, 0, -r);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
};

// ---------- 🚰 洗手台 ----------
const sink = {
  mint(k) {
    rbox(k, 0.5, 0.42, 0.32, 0.025, W, 0, 0.305, 0);
    for (const s of [-1, 1]) {
      rbox(k, 0.215, 0.34, 0.02, 0.012, 0xf4f4f4, s * 0.118, 0.3, 0.163);
      rbox(k, 0.15, 0.265, 0.012, 0.008, 0xdcdcdc, s * 0.118, 0.3, 0.172, { q: 1 });
    }
  },
  base(k) {
    for (const x of [-0.2, 0.2]) for (const z of [-0.11, 0.11]) lathe(k, [[0, 0], [0.016, 0], [0.02, 0.02], [0.03, 0.09], [0.03, 0.1], [0, 0.1]], 0xb98554, x, 0, z, 10);
    rbox(k, 0.57, 0.04, 0.38, 0.016, 0xfbf7f0, 0, 0.535, 0); // 白石檯面
    for (const p of [[[-0.2, 0.05], [-0.1, 0.1], [-0.05, 0.16]], [[0.1, 0.17], [0.17, 0.09], [0.25, 0.1]]]) tube(k, p.map(([x, z]) => [x, 0.5545, z]), 0.0016, 0xd6cfc6, 8, 3);
    for (const s of [-1, 1]) k.ball(0.014, GOLD, s * 0.03, 0.34, 0.186, seg(9, 7));
    // 貝殼一樣有波浪邊的瓷盆
    cloth(k, W, 48, 7, (u, v) => {
      const a = u * TAU;
      const [r, y] = [[0.05, 0.555], [0.095, 0.575], [0.128, 0.61], [0.142, 0.648], [0.136, 0.654], [0.122, 0.635], [0.1, 0.6], [0.0, 0.592]][Math.round(v * 7)];
      return [cos(a) * r * (1 + 0.035 * cos(a * 12)), y, 0.03 + sin(a) * r * (1 + 0.035 * cos(a * 12))];
    });
    k.cyl(0.117, 0.117, 0.004, 0xa9d8ea, 0, 0.626, 0.03, { seg: 24 });
    for (const [x, z, r] of [[-0.05, 0.05, 0.018], [-0.028, 0.072, 0.012], [-0.066, 0.025, 0.013], [0.055, 0.075, 0.012]]) k.ball(r, W, x, 0.63, z, seg(8, 5));
    // 彎彎的金水龍頭
    tube(k, [[0, 0.55, -0.125], [0, 0.7, -0.125], [0, 0.745, -0.09], [0, 0.735, -0.045], [0, 0.705, -0.035]], 0.011, GOLD, 18, 8);
    k.cyl(0.022, 0.026, 0.02, GOLD, 0, 0.565, -0.125);
    for (const s of [-1, 1]) {
      k.cyl(0.012, 0.014, 0.04, GOLD, s * 0.07, 0.575, -0.125, { seg: 9 });
      for (const r of [0, PI / 2]) k.add(new THREE.CapsuleGeometry(0.006, 0.032, 2, 6), GOLD, s * 0.07, 0.602, -0.125, { r: [PI / 2, r, 0] });
    }
    // 小熊耳朵圓鏡
    k.add(new THREE.TorusGeometry(0.155, 0.016, 8, 36), GOLD, 0, 0.93, -0.155);
    k.cyl(0.157, 0.157, 0.012, 0xb98554, 0, 0.93, -0.168, { r: [PI / 2, 0, 0], seg: 28 });
    for (const s of [-1, 1]) {
      k.cyl(0.042, 0.042, 0.016, 0xb98554, s * 0.115, 1.065, -0.166, { r: [PI / 2, 0, 0], seg: 16 });
      k.add(new THREE.TorusGeometry(0.042, 0.009, 6, 18), GOLD, s * 0.115, 1.065, -0.155);
      k.box(0.018, 0.26, 0.012, 0xb98554, s * 0.06, 0.68, -0.17);
    }
    // 牙刷杯、洗手乳、小盆栽、毛巾
    lathe(k, [[0, 0], [0.027, 0], [0.031, 0.065], [0.027, 0.065], [0, 0.055]], 0xffc9d0, 0.205, 0.555, 0.06, 14);
    for (const [d, c] of [[-0.012, 0xff8aa0], [0.012, 0x6ab4ee]]) {
      k.cyl(0.0045, 0.0045, 0.12, c, 0.205 + d * 1.5, 0.64, 0.06, { seg: 6, r: [0, 0, -d * 12] });
      k.box(0.014, 0.026, 0.012, W, 0.205 + d * 2.3, 0.695, 0.065, { r: [0, 0, -d * 12] });
    }
    k.cyl(0.026, 0.028, 0.065, 0xf5d79a, -0.21, 0.588, 0.09);
    k.cyl(0.007, 0.007, 0.03, W, -0.21, 0.632, 0.09, { seg: 7 });
    k.box(0.012, 0.01, 0.04, W, -0.21, 0.648, 0.1);
    leafy(k, -0.215, 0.555, -0.06, 1);
    k.cyl(0.006, 0.006, 0.2, GOLD, 0.283, 0.44, 0.0, { r: [PI / 2, 0, 0], seg: 6 });
    for (const z of [-0.09, 0.09]) k.box(0.035, 0.012, 0.012, GOLD, 0.265, 0.44, z);
    for (const [x, h] of [[0.273, 0.13], [0.295, 0.21]]) rbox(k, 0.012, h, 0.14, 0.005, 0xffd9cf, x, 0.448 - h / 2, 0, { q: 1 });
    k.box(0.026, 0.012, 0.14, 0xffd9cf, 0.284, 0.449, 0);
    for (const y of [0.275, 0.3]) k.box(0.0135, 0.009, 0.142, W, 0.295, y, 0);
  },
};

// ---------- 📀 唱片機 ----------
const gram = {
  horn(k) {
    // 牽牛花形的大喇叭：沿著彎彎的脖子一路變大，邊邊一瓣一瓣
    const C = new THREE.CatmullRomCurve3([[0.15, 0.53, -0.12], [0.15, 0.68, -0.15], [0.15, 0.83, -0.1], [0.15, 0.93, 0.0], [0.15, 1.0, 0.11]].map((p) => new THREE.Vector3(...p)));
    const T = new THREE.Vector3();
    const P = new THREE.Vector3();
    for (const d of [0, 0.006]) cloth(k, d ? W : 0xd8d0c0, 48, 16, (u, v) => {
      C.getPointAt(v, P);
      C.getTangentAt(v, T);
      const a = u * TAU;
      const r = (0.017 + 0.205 * v ** 3.2) * (1 + 0.07 * abs(cos(a * 4)) * v ** 3) - d;
      const x = cos(a) * r;
      const n = sin(a) * r;
      return [P.x + x, P.y + n * -T.z, P.z + n * T.y];
    });
  },
  base(k) {
    const wood = 0x8f5a34;
    const dark = 0x6b3f24;
    for (const x of [-0.22, 0.22]) for (const z of [-0.15, 0.15]) lathe(k, [[0, 0], [0.018, 0], [0.026, 0.015], [0.016, 0.035], [0.03, 0.08], [0, 0.08]], dark, x, 0, z, 9);
    rbox(k, 0.55, 0.36, 0.42, 0.02, wood, 0, 0.255, 0);
    rbox(k, 0.61, 0.035, 0.47, 0.015, dark, 0, 0.45, 0);
    // 左邊唱片格、右邊小門
    rbox(k, 0.235, 0.28, 0.012, 0.005, 0x4a2a18, -0.13, 0.255, 0.206, { q: 1 });
    for (let i = 0; i < 9; i++) k.box(0.014, 0.21 + (i % 3) * 0.012, 0.02, [0xe58a7a, 0xf3d08a, 0x86b8a8, 0xf4e6d2, 0xa898cc][i % 5], -0.222 + i * 0.0225, 0.232, 0.212, { r: [0, 0, i === 8 ? 0.09 : 0] });
    rbox(k, 0.235, 0.28, 0.014, 0.006, 0xa56b40, 0.13, 0.255, 0.212, { q: 1 });
    k.add(heart(0.042, 0.006), GOLD, 0.13, 0.262, 0.219);
    k.ball(0.012, GOLD, 0.035, 0.255, 0.224, seg(8, 6));
    // 轉盤
    rbox(k, 0.42, 0.055, 0.36, 0.015, 0xb67a4a, -0.055, 0.495, 0.01);
    k.cyl(0.158, 0.158, 0.012, GOLD, -0.075, 0.527, 0.02, { seg: 32 });
    k.cyl(0.02, 0.02, 0.003, 0xfff0d8, -0.075, 0.545, 0.02);
    k.ball(0.007, GOLD, -0.075, 0.55, 0.02, seg(7, 5));
    k.cyl(0.018, 0.02, 0.05, GOLD, 0.11, 0.54, 0.1, { seg: 12 });
    tube(k, [[0.11, 0.567, 0.1], [0.07, 0.572, 0.11], [0.015, 0.557, 0.075]], 0.007, GOLD, 10, 6);
    rbox(k, 0.026, 0.02, 0.034, 0.005, SILVER, 0.012, 0.553, 0.07, { q: 1, r: [0, 0.8, 0] });
    k.cyl(0.032, 0.036, 0.025, GOLD, 0.15, 0.533, -0.12);
    // 搖桿、花瓶
    tube(k, [[0.28, 0.33, 0], [0.32, 0.33, 0], [0.325, 0.27, 0]], 0.007, GOLD, 8, 5);
    k.ball(0.018, 0xb67a4a, 0.328, 0.262, 0, seg(8, 6));
    lathe(k, [[0, 0], [0.022, 0], [0.028, 0.025], [0.014, 0.06], [0.019, 0.07], [0, 0.065]], 0xf4e6d2, -0.26, 0.467, -0.17, 12);
    for (const [x, z, y, c] of [[-0.285, -0.17, 0.6, 0xffb8c4], [-0.245, -0.155, 0.625, 0xffd98a], [-0.26, -0.195, 0.59, 0xffffff]]) {
      tube(k, [[-0.26, 0.53, -0.17], [x, y - 0.01, z]], 0.0028, 0x7fae5a, 3, 4);
      flower(k, c, x, y, z + 0.005, 0.36, [-0.5, 0, 0]);
    }
  },
};

/** 唱盤本身：顏色主人可以選（DISC_COLORS） */
const disc = ([a, b, c]) => (k) => {
  k.cyl(0.15, 0.15, 0.012, a, -0.075, 0.535, 0.02, { seg: 32 });
  for (const r of [0.07, 0.095, 0.12, 0.14]) k.add(new THREE.TorusGeometry(r, 0.0016, 3, 32), b, -0.075, 0.541, 0.02, { r: [PI / 2, 0, 0] });
  k.cyl(0.05, 0.05, 0.004, c, -0.075, 0.5425, 0.02, { seg: 20 });
};

// ---------- 📺 LED 大電視（螢幕 1.14×0.64、中心高 0.73） ----------
const tv = {
  wood(k) {
    rbox(k, 1.32, 0.22, 0.38, 0.03, W, 0, 0.19, 0);
    for (const s of [-1, 1]) {
      rbox(k, 0.4, 0.165, 0.016, 0.01, 0xefefef, s * 0.43, 0.19, 0.187, { q: 1 });
      for (let i = 0; i < 9; i++) rbox(k, 0.024, 0.145, 0.014, 0.006, W, s * 0.43 - 0.168 + i * 0.042, 0.19, 0.196, { q: 1 }); // 格柵門
    }
  },
  base(k) {
    for (const x of [-0.56, 0.56]) for (const z of [-0.12, 0.12]) k.cyl(0.018, 0.012, 0.09, 0xa8784c, x, 0.045, z, { r: [z * 1.2, 0, -Math.sign(x) * 0.15], seg: 9 });
    rbox(k, 0.4, 0.165, 0.01, 0.005, 0x5a4334, 0, 0.19, 0.186, { q: 1 }); // 中間開放格
    k.box(0.39, 0.01, 0.02, 0xc9a072, 0, 0.19, 0.194);
    rbox(k, 0.17, 0.035, 0.02, 0.008, 0xf4f4f6, -0.08, 0.133, 0.196, { q: 1 }); // 遊戲機
    k.ball(0.005, 0x7af0a0, -0.015, 0.133, 0.207, seg(6, 4));
    for (const [x, c] of [[0.07, 0xff9aa8], [0.115, 0x8ac8f0], [0.147, 0xf3d08a], [0.1, 0xb8a4e0], [-0.13, 0x9ad0a8], [-0.1, 0xffc48a]]) k.box(0.02, 0.06, 0.02, c, x, x === 0.1 ? 0.232 : x < 0 ? 0.232 : 0.14, 0.196);
    // 電視：超薄圓角黑框＋腳架
    rbox(k, 1.2, 0.7, 0.03, 0.014, 0x24222a, 0, 0.73, -0.018);
    rbox(k, 0.34, 0.016, 0.15, 0.007, 0x3a3842, 0, 0.308, -0.03);
    rbox(k, 0.08, 0.09, 0.022, 0.008, 0x3a3842, 0, 0.35, -0.035);
    // 前面：聲霸、遙控器、遊戲手把
    rbox(k, 0.52, 0.045, 0.06, 0.02, 0x4a4650, 0, 0.325, 0.09, { q: 3 });
    for (let i = 0; i < 16; i++) k.ball(0.005, 0x8a8494, -0.21 + i * 0.028, 0.325, 0.121, seg(5, 3));
    rbox(k, 0.075, 0.03, 0.045, 0.014, 0xffd0d8, 0.38, 0.316, 0.11, { q: 3, r: [0, 0.4, 0] });
    for (const s of [-1, 1]) {
      k.ball(0.021, 0xffd0d8, 0.38 + s * 0.032, 0.314, 0.128 - s * 0.012, { s: [0.8, 0.75, 1.25], ...seg(9, 6) });
      k.ball(0.008, 0x5a5060, 0.38 + s * 0.017, 0.334, 0.112 - s * 0.006, seg(7, 5));
    }
    leafy(k, -0.52, 0.3, 0.09, 1.25);
    // 招手小貓
    const c = 0xfff3e0;
    k.ball(0.036, c, 0.53, 0.333, 0.09, { s: [1, 1.05, 0.9], ...seg(12, 8) });
    k.ball(0.035, c, 0.53, 0.388, 0.09, { s: [1.12, 0.92, 0.95], ...seg(12, 8) });
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.014, 0.024, 5), s > 0 ? 0xf0a860 : c, 0.53 + s * 0.024, 0.421, 0.09, { r: [0, 0, -s * 0.3] });
    k.ball(0.013, c, 0.563, 0.395, 0.105, { s: [0.8, 1.7, 0.8], ...seg(7, 5) });
    face(k, 0.53, 0.391, 0.122, 0.36);
  },
};

// ---------- 🔊 木頭喇叭（一對，會一縮一放） ----------
const spk = {
  wood(k) {
    for (const s of [-1, 1]) {
      rbox(k, 0.245, 0.46, 0.21, 0.045, W, s * 0.22, 0.265, 0, { q: 4 });
      for (const q of [-1, 1]) k.cyl(0.042, 0.042, 0.05, W, s * 0.22 + q * 0.078, 0.505, 0, { r: [PI / 2, 0, 0], seg: 18 }); // 小熊耳朵
    }
  },
  base(k) {
    for (const s of [-1, 1]) {
      const x = s * 0.22;
      for (const q of [-1, 1]) {
        for (const z of [-0.06, 0.06]) k.cyl(0.013, 0.009, 0.045, 0x8d6644, x + q * 0.08, 0.02, z, { seg: 8 });
        k.cyl(0.026, 0.026, 0.052, 0xffc4c0, x + q * 0.078, 0.505, 0, { r: [PI / 2, 0, 0], seg: 14 });
      }
      rbox(k, 0.2, 0.39, 0.012, 0.005, 0xf3e7d4, x, 0.262, 0.103, { q: 1 }); // 米色布網
      k.add(new THREE.TorusGeometry(0.081, 0.01, 7, 30), GOLD, x, 0.178, 0.112);
      k.cyl(0.079, 0.079, 0.01, 0x3a3236, x, 0.178, 0.107, { r: [PI / 2, 0, 0], seg: 26 });
      face(k, x, 0.37, 0.112, 0.95); // 上面是小臉
      for (let i = 0; i < 3; i++) k.ball(0.009, [0xe58a7a, GOLD, 0x86b8a8][i], x - 0.03 + i * 0.03, 0.302, 0.111, { s: [1, 1, 0.5], ...seg(8, 5) });
    }
    tube(k, [[-0.13, 0.05, -0.1], [-0.05, 0.012, -0.12], [0.05, 0.012, -0.12], [0.13, 0.05, -0.1]], 0.005, 0x5a4a44, 12, 4);
  },
};
const cone = (k) => {
  k.add(new THREE.CylinderGeometry(0.066, 0.026, 0.02, 24, 1, true), 0x6a5a60, 0, 0, 0.002, { r: [PI / 2, 0, 0] });
  k.add(new THREE.TorusGeometry(0.062, 0.008, 6, 26), 0x5a4a50, 0, 0, 0.01);
  k.ball(0.03, GOLD, 0, 0, 0.0, { s: [1, 1, 0.55], ...seg(14, 8) });
};
const note = (k) => {
  for (const s of [-1, 1]) {
    k.ball(0.02, W, s * 0.026, 0, 0, { s: [1.25, 0.9, 0.6], r: [0, 0, 0.3], ...seg(9, 6) });
    k.cyl(0.004, 0.004, 0.08, W, s * 0.026 + 0.02, 0.043, 0, { seg: 5 });
  }
  k.box(0.06, 0.014, 0.008, W, 0.02, 0.08, 0);
};

// ---------- ☕ 義式咖啡機 ----------
const coffee = {
  cream(k) {
    rbox(k, 0.35, 0.065, 0.31, 0.022, W, 0, 0.035, 0.02, { q: 3 });
    rbox(k, 0.32, 0.4, 0.15, 0.035, W, 0, 0.25, -0.075, { q: 3 });
    rbox(k, 0.35, 0.13, 0.29, 0.045, W, 0, 0.435, 0.005, { q: 4 });
    for (const s of [-1, 1]) k.cyl(0.018, 0.018, 0.025, W, s * 0.12, 0.0125, 0.02);
  },
  base(k) {
    rbox(k, 0.27, 0.012, 0.18, 0.005, SILVER, 0, 0.07, 0.075, { q: 1 });
    for (let i = 0; i < 9; i++) k.box(0.012, 0.004, 0.15, 0x8a8f96, -0.112 + i * 0.028, 0.077, 0.075);
    rbox(k, 0.24, 0.26, 0.012, 0.005, 0xe4e7ea, 0, 0.225, 0.003, { q: 1 });
    // 壓力表、按鈕、燈
    k.cyl(0.032, 0.032, 0.012, GOLD, 0, 0.44, 0.15, { r: [PI / 2, 0, 0], seg: 22 });
    k.cyl(0.026, 0.026, 0.014, W, 0, 0.44, 0.1505, { r: [PI / 2, 0, 0], seg: 22 });
    for (let i = 0; i < 5; i++) k.box(0.002, 0.006, 0.002, 0x7a6a60, sin(-1.4 + i * 0.7) * 0.02, 0.44 + cos(-1.4 + i * 0.7) * 0.02, 0.158, { r: [0, 0, 1.4 - i * 0.7] });
    k.box(0.0028, 0.02, 0.002, 0xe0564a, 0.005, 0.447, 0.159, { r: [0, 0, -0.55] });
    for (const [x, c] of [[-0.115, 0x8fdcb8], [-0.07, 0xffa9a0], [0.07, 0xffdf9a], [0.115, 0xc3b2f2]]) {
      k.cyl(0.015, 0.015, 0.012, GOLD, x, 0.44, 0.149, { r: [PI / 2, 0, 0], seg: 14 });
      k.ball(0.0115, c, x, 0.44, 0.154, { s: [1, 1, 0.5], ...seg(9, 6) });
    }
    // 沖煮頭＋木把手
    k.cyl(0.042, 0.038, 0.04, SILVER, 0, 0.355, 0.075, { seg: 20 });
    k.cyl(0.036, 0.03, 0.03, 0xb8bec6, 0, 0.322, 0.075, { seg: 20 });
    for (const s of [-1, 1]) k.cyl(0.006, 0.006, 0.025, SILVER, s * 0.012, 0.298, 0.075, { seg: 7 });
    k.cyl(0.008, 0.008, 0.04, SILVER, -0.03, 0.325, 0.112, { r: [PI / 2, 0, -0.8], seg: 7 });
    k.add(new THREE.CapsuleGeometry(0.016, 0.075, 4, 10), 0x8f5a34, -0.075, 0.32, 0.155, { r: [PI / 2, 0, 0.8] });
    // 蒸氣管、側邊旋鈕、奶泡壺
    tube(k, [[0.115, 0.375, 0.09], [0.122, 0.34, 0.13], [0.118, 0.25, 0.14], [0.105, 0.2, 0.13]], 0.0058, SILVER, 12, 6);
    k.cyl(0.032, 0.036, 0.03, 0x8f5a34, 0.185, 0.43, -0.02, { r: [0, 0, PI / 2], seg: 16 });
    k.cyl(0.012, 0.012, 0.034, GOLD, 0.186, 0.43, -0.02, { r: [0, 0, PI / 2] });
    lathe(k, [[0, 0], [0.034, 0], [0.036, 0.03], [0.026, 0.06], [0.031, 0.072], [0.027, 0.072], [0, 0.06]], SILVER, 0.095, 0.079, 0.11, 16);
    k.add(new THREE.TorusGeometry(0.02, 0.0045, 5, 12, PI), SILVER, 0.128, 0.115, 0.11, { r: [0, 0, -PI / 2] });
    // 咖啡杯：愛心拉花
    k.cyl(0.056, 0.045, 0.008, 0xffc9d0, -0.015, 0.083, 0.08, { seg: 24 });
    lathe(k, [[0, 0], [0.026, 0], [0.042, 0.03], [0.045, 0.058], [0.041, 0.058], [0.038, 0.05], [0, 0.05]], 0xffe3e4, -0.015, 0.087, 0.08, 22);
    k.cyl(0.0395, 0.0395, 0.004, 0xa86a3e, -0.015, 0.139, 0.08, { seg: 20 });
    k.add(heart(0.02, 0.003), 0xfff3e0, -0.015, 0.141, 0.082, { r: [-PI / 2, 0, 0] });
    k.add(new THREE.TorusGeometry(0.016, 0.0045, 5, 12, PI), 0xffe3e4, -0.057, 0.117, 0.08, { r: [0, 0, PI / 2] });
    // 頂上欄杆＋疊好的杯子
    tube(k, [[-0.15, 0.525, -0.11], [-0.15, 0.525, 0.11], [0.15, 0.525, 0.11], [0.15, 0.525, -0.11]], 0.0045, GOLD, 30, 5, true);
    for (const x of [-0.145, 0.145]) for (const z of [-0.1, 0.1]) k.cyl(0.004, 0.004, 0.03, GOLD, x, 0.51, z, { seg: 5 });
    for (const [x, z, c, y] of [[-0.08, 0.02, 0xffe0a8, 0], [-0.08, 0.02, 0xbfe3d2, 0.028], [0.0, -0.04, 0xffc9d0, 0], [0.085, 0.02, 0xc9d8f4, 0]]) lathe(k, [[0, 0.046], [0.026, 0.046], [0.034, 0.02], [0.037, 0], [0.033, 0]], c, x, 0.5 + y, z, 16);
    // 後面水箱
    rbox(k, 0.2, 0.32, 0.075, 0.02, 0xcfe6f0, 0, 0.24, -0.18);
    k.box(0.19, 0.008, 0.077, 0x9cc8dc, 0, 0.33, -0.18);
  },
};

// ---------- 🛁 泡泡浴缸（中心在原點；人靠在 -x 那邊、面向 +x） ----------
const TX = 0.653;
const TZ = 0.459;
const lift = (a) => 0.13 * Math.max(0, -cos(a)) ** 2.2; // 背後那邊高起來好靠
const wall = (k, c, d, prof) => cloth(k, c, 56, prof.length - 1, (u, v) => {
  const a = u * TAU;
  const [r, y] = prof[Math.round(v * (prof.length - 1))];
  const h = (y - 0.08) / 0.4;
  return [cos(a) * Math.max(0, TX * r - d), y + lift(a) * h * h, sin(a) * Math.max(0, TZ * r - d)];
});
const tub = {
  shell: (k) => wall(k, W, 0, [[0, 0.045], [0.74, 0.045], [0.86, 0.07], [0.93, 0.14], [0.96, 0.25], [0.975, 0.37], [1, 0.48]]),
  base(k) {
    wall(k, 0xfffcf6, 0.022, [[1, 0.48], [0.975, 0.37], [0.96, 0.25], [0.92, 0.14], [0, 0.07]]);
    tube(k, around(44, (a) => [cos(a) * TX, 0.48 + lift(a), sin(a) * TZ]), 0.031, 0xfffaf2, 60, 8, true);
    tube(k, around(44, (a) => [cos(a) * TX * 0.972, 0.31 + lift(a) * 0.33, sin(a) * TZ * 0.972]), 0.008, GOLD, 60, 5, true);
    // 金色貓腳
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      tube(k, [[x * 0.44, 0.15, z * 0.31], [x * 0.5, 0.1, z * 0.35], [x * 0.49, 0.05, z * 0.35], [x * 0.51, 0.026, z * 0.37]], 0.03, GOLD, 10, 8);
      for (const q of [-1, 0, 1]) k.ball(0.021, GOLD, x * 0.522 + q * 0.021, 0.018, z * 0.385 - abs(q) * 0.006, { s: [1, 0.85, 1.25], ...seg(8, 5) });
    }
    // 水龍頭：在腳那一頭
    tube(k, [[0.665, 0.47, 0], [0.668, 0.63, 0], [0.63, 0.69, 0], [0.565, 0.685, 0], [0.545, 0.64, 0]], 0.0165, GOLD, 20, 8);
    k.cyl(0.021, 0.019, 0.022, GOLD, 0.545, 0.637, 0, { r: [0, 0, -0.3] });
    for (const s of [-1, 1]) {
      const at = { p: [0.645, 0.51, s * 0.105], r: [0, 0, 0] };
      k.cyl(0.014, 0.018, 0.055, GOLD, 0, 0.02, 0, { at, seg: 10 });
      for (const r of [0, PI / 2]) k.add(new THREE.CapsuleGeometry(0.0085, 0.05, 2, 7), GOLD, 0, 0.055, 0, { r: [PI / 2, r, 0], at });
      k.ball(0.011, s > 0 ? 0xff8a80 : 0x7ab8f0, 0, 0.066, 0, { at, ...seg(8, 5) });
    }
    // 掛在前面的毛巾
    const f = (u, v) => {
      const a = 0.72 + u * 0.42;
      const w = v * 0.36 - 0.07;
      const [q, y] = w < 0 ? [1 + w * 0.6, 0.52] : [1 + 0.075 - 0.025 * (w / 0.29), 0.512 - w];
      return [cos(a) * TX * q, y + 0.004 * sin(u * 16), sin(a) * TZ * q + 0.006 * sin(u * 16)];
    };
    cloth(k, 0xffc9cf, 12, 12, f);
    for (const v of [0.8, 0.88]) tube(k, Array.from({ length: 7 }, (_, i) => ((p) => [p[0], p[1], p[2] + 0.003])(f(i / 6, v))), 0.006, W, 12, 4);
    // 小木架：蠟燭、香皂
    rbox(k, 0.13, 0.02, 0.2, 0.008, 0xc99a68, 0.43, 0.515, -0.27, { r: [0, 0.55, 0] });
    k.cyl(0.026, 0.026, 0.055, 0xfff0d8, 0.42, 0.55, -0.245, { seg: 14 });
    k.ball(0.011, 0xffc04a, 0.42, 0.592, -0.245, { s: [0.75, 1.5, 0.75], ...seg(8, 6) });
    k.ball(0.028, 0xc9b6f2, 0.455, 0.537, -0.315, { s: [1.2, 0.55, 0.85], r: [0, 0.5, 0], ...seg(10, 6) });
  },
  water: (k) => k.cyl(1, 1, 0.02, 0xa6dcf0, 0, 0.42, 0, { s: [TX * 0.945, 1, TZ * 0.93], seg: 40 }),
};
// 泡沫：幾朵平滑的「雲」，不要用一顆一顆的小球（作者 12/28：太密集會噁心）
const FOAM = [ // [x, z, 半徑, 高, 花邊幾瓣, 轉多少, 第幾組]
  [0.31, -0.11, 0.19, 0.095, 5, 0.4, 0],
  [0.2, 0.25, 0.165, 0.075, 5, 1.3, 1],
  [-0.3, 0.27, 0.13, 0.06, 4, 0.2, 0],
  [-0.12, -0.3, 0.125, 0.055, 4, 2.1, 1],
];
const foam = (h) => (k) => {
  for (const [x, z, r, up, n, ph, g] of FOAM) {
    if (g !== h) continue;
    cloth(k, W, 48, 10, (u, v) => {
      const a = -u * TAU;
      const q = cos(v * PI * 0.5); // 1＝邊邊、0＝正中間
      const wave = cos(a * n + ph) * q ** 4; // 花邊只在外圈，中間才不會有摺痕
      const w = r * q * (1 + 0.12 * wave);
      const [px, pz] = [x + cos(a) * w * 1.12, z + sin(a) * w * 0.9];
      const in1 = Math.min(1, 0.9 / Math.hypot(px / TX, pz / TZ)); // 不穿出浴缸
      return [px * in1, 0.422 + up * Math.sqrt(1 - q * q) * (1 + 0.14 * wave), pz * in1];
    });
  }
};
const duck = (k) => {
  const Y = 0xffd84a;
  k.ball(0.058, Y, 0, 0.01, 0, { s: [1.25, 0.8, 0.95], ...seg(14, 9) });
  k.ball(0.03, Y, -0.065, 0.035, 0, { s: [1.1, 0.7, 0.8], r: [0, 0, -0.6], ...seg(8, 6) });
  k.ball(0.041, Y, 0.045, 0.072, 0, seg(14, 10));
  k.ball(0.019, 0xff9440, 0.088, 0.066, 0, { s: [1, 0.45, 1.05], ...seg(9, 6) });
  for (const s of [-1, 1]) {
    k.ball(0.0065, 0x33241f, 0.076, 0.085, s * 0.022, seg(7, 5));
    k.ball(0.009, 0xffab8a, 0.072, 0.066, s * 0.033, { s: [0.7, 0.6, 0.5], ...seg(6, 4) });
    k.ball(0.03, 0xffc93a, -0.012, 0.022, s * 0.05, { s: [1.2, 0.65, 0.4], ...seg(8, 5) });
  }
};

// ---------- 🪞 化妝台（椅子在 z 0.38，坐高 0.3） ----------
const MIR = around(40, (a) => [cos(a) * 0.2, 0.86 + sin(a) * 0.225, -0.125]);
const vanity = {
  cream(k) {
    rbox(k, 0.72, 0.04, 0.37, 0.018, W, 0, 0.505, 0, { q: 3 });
    for (const s of [-1, 1]) {
      rbox(k, 0.21, 0.21, 0.31, 0.02, W, s * 0.24, 0.385, 0);
      for (const y of [0.435, 0.335]) rbox(k, 0.175, 0.08, 0.016, 0.008, 0xf2f2f2, s * 0.24, y, 0.157, { q: 1 });
      for (const [x, z] of [[0.155, 0.13], [0.325, 0.13], [0.155, -0.13], [0.325, -0.13]]) tube(k, [[s * x, 0.29, z], [s * (x + 0.012), 0.2, z * 1.06], [s * x, 0.09, z], [s * (x + 0.008), 0.012, z * 1.07]], 0.014, W, 12, 7);
    }
    rbox(k, 0.28, 0.07, 0.02, 0.008, W, 0, 0.455, 0.14, { q: 1 });
  },
  pink(k) {
    tube(k, MIR, 0.026, W, 52, 8, true);
    for (const s of [-1, 1]) k.ball(0.052, W, s * 0.055, 1.105, -0.11, { s: [1, 0.72, 0.45], r: [0, 0, s * 0.35], ...seg(12, 8) }); // 蝴蝶結
    k.ball(0.022, W, 0, 1.095, -0.095, seg(9, 7));
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.024, 0.075, 5), W, s * 0.033, 1.053, -0.1, { r: [0, 0, s * 0.35], s: [1, 1, 0.35] });
    // 小圓凳：澎澎坐墊＋一圈荷葉邊
    k.ball(0.168, W, 0, 0.262, 0.38, { s: [1, 0.29, 1], ...seg(22, 9) });
    cloth(k, 0xf0f0f0, 60, 3, (u, v) => {
      const a = u * TAU;
      const r = 0.158 + v * 0.014 + sin(a * 15) * 0.012 * v;
      return [cos(a) * r, 0.258 - v * 0.095, 0.38 + sin(a) * r];
    });
  },
  base(k) {
    k.cyl(0.198, 0.198, 0.01, CREAM, 0, 0.86, -0.137, { r: [PI / 2, 0, 0], s: [1, 1, 1.12], seg: 32 });
    for (const s of [-1, 1]) {
      tube(k, [[s * 0.11, 0.52, -0.13], [s * 0.135, 0.6, -0.13], [s * 0.11, 0.68, -0.13]], 0.011, GOLD, 8, 6);
      for (const y of [0.435, 0.335]) k.add(heart(0.016, 0.008), GOLD, s * 0.24, y, 0.165);
    }
    k.add(heart(0.02, 0.008), GOLD, 0, 0.457, 0.15);
    k.cyl(0.15, 0.15, 0.03, 0xe8d6bb, 0, 0.225, 0.38, { seg: 20 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tube(k, [[x * 0.075, 0.22, 0.38 + z * 0.075], [x * 0.1, 0.1, 0.38 + z * 0.1], [x * 0.095, 0.012, 0.38 + z * 0.095]], 0.0125, GOLD, 8, 6);
    k.ball(0.015, GOLD, 0, 0.312, 0.38, { s: [1, 0.35, 1], ...seg(8, 4) });
    // 桌上：香水、口紅、粉撲盒、刷子筒、項鍊架、小花
    k.ball(0.03, 0xc9b6f2, -0.255, 0.552, 0.07, { s: [1, 0.95, 0.7], ...seg(12, 8) });
    k.cyl(0.009, 0.009, 0.018, GOLD, -0.255, 0.585, 0.07, { seg: 8 });
    k.ball(0.012, 0xffa9b8, -0.23, 0.587, 0.07, seg(8, 6));
    for (const [x, z, c] of [[-0.175, 0.105, 0xe8556a], [-0.14, 0.085, 0xf08a70]]) {
      k.cyl(0.011, 0.011, 0.028, GOLD, x, 0.538, z, { seg: 10 });
      k.cyl(0.0085, 0.0085, 0.02, c, x, 0.56, z, { seg: 9 });
      k.ball(0.0085, c, x, 0.57, z, seg(8, 5));
    }
    k.cyl(0.042, 0.042, 0.022, 0xffd3da, 0.15, 0.536, 0.095, { seg: 20 });
    k.cyl(0.036, 0.036, 0.006, 0xf7dcc4, 0.15, 0.548, 0.095, { seg: 18 });
    k.ball(0.024, 0xffffff, 0.158, 0.56, 0.095, { s: [1, 0.5, 1], ...seg(10, 6) });
    k.cyl(0.026, 0.024, 0.06, 0xbfe3d2, 0.27, 0.555, 0.02, { seg: 14 });
    for (const [dx, dz, c] of [[-0.012, 0, 0xff9aa8], [0.012, 0.004, 0xb98554], [0, -0.012, 0xf3d08a]]) {
      k.cyl(0.004, 0.004, 0.07, GOLD, 0.27 + dx * 1.6, 0.61, 0.02 + dz, { seg: 5, r: [0, 0, -dx * 12] });
      k.ball(0.0125, c, 0.27 + dx * 2.7, 0.652, 0.02 + dz, { s: [0.8, 1.35, 0.8], ...seg(7, 5) });
    }
    lathe(k, [[0, 0], [0.022, 0], [0.03, 0.03], [0.014, 0.065], [0.018, 0.072], [0, 0.068]], W, -0.29, 0.523, -0.07, 12);
    for (const [x, y, z, c] of [[-0.315, 0.665, -0.06, 0xffb8c4], [-0.268, 0.69, -0.07, 0xffffff], [-0.29, 0.645, -0.03, 0xffd98a]]) {
      tube(k, [[-0.29, 0.59, -0.07], [x, y, z]], 0.003, 0x7fae5a, 3, 4);
      flower(k, c, x, y, z + 0.006, 0.4, [-0.25, 0, 0]);
    }
  },
};
const bulbs = (h) => (k) => MIR.forEach(([x, y, z], i) => i % 4 === 0 && (i / 4) % 2 === h && abs(x) + (y < 1.05 ? 1 : 0) > 0.05 && k.ball(0.0165, W, x, y, z + 0.03, seg(9, 6)));

// ---------- 🪼 水母燈 ----------
const jelly = {
  cap(k) {
    lathe(k, [[0, 0], [0.185, 0], [0.195, 0.015], [0.19, 0.04], [0.168, 0.06], [0.165, 0.08], [0, 0.08]], W, 0, 0, 0, 32);
    // 上蓋：扇貝皇冠
    cloth(k, W, 64, 7, (u, v) => {
      const a = u * TAU;
      const r = 0.172 * cos((v * PI) / 2) ** 0.8 * (1 + 0.045 * abs(cos(a * 6)) * (1 - v));
      return [cos(a) * r, 0.715 + sin((v * PI) / 2) * 0.085, sin(a) * r];
    });
  },
  base(k) {
    for (const [y, r] of [[0.082, 0.163], [0.713, 0.163]]) k.add(new THREE.TorusGeometry(r, 0.011, 7, 36), GOLD, 0, y, 0, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) k.ball(0.011, 0xfff4ea, cos((i / 12) * TAU) * 0.188, 0.03, sin((i / 12) * TAU) * 0.188, seg(7, 5));
    k.ball(0.028, 0xfff4ea, 0, 0.82, 0, seg(12, 9));
    // 底下：沙、珊瑚、貝殼、海星、海草
    k.ball(0.147, 0xf6e2bb, 0, 0.085, 0, { s: [1, 0.24, 1], ...seg(20, 6) });
    for (const [x, z, h, c] of [[-0.085, -0.03, 0.12, 0xff9a94], [-0.055, -0.065, 0.085, 0xff9a94], [0.085, -0.05, 0.1, 0xffc27a]]) {
      tube(k, [[x, 0.1, z], [x * 1.05, 0.1 + h * 0.6, z], [x * 0.9, 0.1 + h, z]], 0.0085, c, 6, 6);
      for (const s of [-1, 1]) tube(k, [[x * 1.03, 0.1 + h * 0.4, z], [x + s * 0.024, 0.1 + h * 0.62, z + 0.006], [x + s * 0.022, 0.1 + h * 0.85, z + 0.006]], 0.0065, c, 5, 5);
    }
    for (const [x, z, h, p] of [[0.045, -0.095, 0.24, 0], [0.02, -0.105, 0.18, 1.5], [-0.11, 0.04, 0.15, 3]]) tube(k, Array.from({ length: 6 }, (_, i) => [x + sin(i * 1.3 + p) * 0.01, 0.1 + (i / 5) * h, z]), 0.006, 0x7cc49a, 14, 5);
    for (let i = 0; i < 5; i++) k.ball(0.016, 0xffb45c, 0.03 + cos(i * 1.2566) * 0.015, 0.119, 0.085 + sin(i * 1.2566) * 0.015, { s: [1.2, 0.45, 0.6], r: [0, -i * 1.2566, 0], ...seg(6, 4) });
    for (let i = -2; i <= 2; i++) k.ball(0.014, i % 2 ? 0xffd3da : W, -0.045 + i * 0.008, 0.122, 0.075, { s: [0.45, 1.05, 0.5], r: [0.3, 0, -i * 0.35], ...seg(6, 5) });
  },
};
const medusa = (k) => {
  // 圓圓的傘、波浪裙邊、飄飄的觸手
  cloth(k, W, 40, 9, (u, v) => {
    const a = u * TAU;
    const r = 0.066 * sin(Math.min(1, v * 1.12) * PI * 0.5) * (1 + 0.09 * cos(a * 8) * v ** 4);
    return [cos(a) * r, 0.062 * cos(v * PI * 0.53) - 0.004 * cos(a * 8) * v ** 4, sin(a) * r];
  });
  k.ball(0.03, 0xf0dcf0, 0, 0.012, 0, { s: [1, 0.8, 1], ...seg(10, 6) });
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * TAU;
    tube(k, Array.from({ length: 6 }, (_, i) => [cos(a) * (0.05 - i * 0.003) + sin(i * 1.4 + j) * 0.006, -i * (0.021 + (j % 3) * 0.004), sin(a) * (0.05 - i * 0.003) + cos(i * 1.4 + j) * 0.006]), 0.0028, 0xe8e0f4, 12, 4);
  }
  for (let j = 0; j < 3; j++) tube(k, Array.from({ length: 6 }, (_, i) => [cos(j * 2.1) * 0.014 + sin(i * 1.1 + j * 2) * 0.01, -i * 0.018, sin(j * 2.1) * 0.014 + cos(i * 1.1 + j) * 0.01]), 0.007, W, 12, 5);
};

// ---------- 🤸 彈簧床（站的高度 0.3） ----------
const bounce = {
  pad(k) {
    // 一圈澎澎護墊：一段深一段淺
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * TAU + 0.02;
      tube(k, Array.from({ length: 6 }, (_, j) => ((a) => [cos(a) * 0.495, 0.288, sin(a) * 0.495])(a0 + (j / 5) * (TAU / 12 - 0.04))), 0.05, i % 2 ? W : 0xffe9ee, 7, 9);
      for (const a of [a0, a0 + TAU / 12 - 0.04]) k.ball(0.05, i % 2 ? W : 0xffe9ee, cos(a) * 0.495, 0.288, sin(a) * 0.495, { s: [1, 1, 1], ...seg(9, 6) });
    }
  },
  base(k) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.26;
      tube(k, [[cos(a) * 0.48, 0.27, sin(a) * 0.48], [cos(a) * 0.5, 0.12, sin(a) * 0.5], [cos(a) * 0.525, 0.02, sin(a) * 0.525]], 0.021, W, 7, 8);
      k.ball(0.036, 0xffd977, cos(a) * 0.525, 0.022, sin(a) * 0.525, { s: [1, 0.65, 1], ...seg(10, 6) });
    }
    hoop(k, 0.5, 0.5, 0.115, 0.013, W, 40, 6);
    hoop(k, 0.445, 0.445, 0.272, 0.009, SILVER, 40, 5);
    // 看得到的小彈簧
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      tube(k, Array.from({ length: 13 }, (_, j) => [cos(a) * (0.4 + j * 0.0045) - sin(a) * cos(j * 2.1) * 0.009, 0.276 + sin(j * 2.1) * 0.009, sin(a) * (0.4 + j * 0.0045) + cos(a) * cos(j * 2.1) * 0.009]), 0.0032, 0xb9c0c8, 24, 3);
    }
    // 護墊上的小星星
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      for (let j = 0; j < 5; j++) k.ball(0.011, [0xffd977, 0x9adcc0, 0xffa98f][i % 3], cos(a) * 0.495 + cos(j * 1.2566) * 0.011, 0.337, sin(a) * 0.495 + sin(j * 1.2566) * 0.011, { s: [1.25, 0.45, 0.6], r: [0, -j * 1.2566, 0], ...seg(5, 4) });
    }
  },
};
const net = (k) => k.cyl(0.41, 0.41, 0.018, W, 0, 0, 0, { seg: 40 });
const rings = (k) => {
  // 網面兩圈白邊（作者 12/27 16:52：不用有表情）
  for (const [r, w] of [[0.385, 0.007], [0.3, 0.004]]) k.add(new THREE.TorusGeometry(r, w, 4, 44), W, 0, 0.0095, 0, { r: [PI / 2, 0, 0], s: [1, 1, 0.4] });
};

// ---------- 組起來 ----------
const PARTS = { pass_sink: sink, pass_gramophone: gram, pass_tv: tv, pass_speaker: spk, pass_coffee: coffee, pass_bathtub: tub, pass_vanity: vanity, pass_jelly: jelly, pass_bouncebed: bounce };
/** 會換顏色的部分（預設顏色） */
const TINT = { mint: 0x9fd6c4, horn: 0xe9bd62, wood: 0xd8b48a, cream: 0xf6ead6, shell: 0xfbf6ee, pink: 0xf5bcc8, cap: 0xf2b4c4, pad: 0xffb0c8, net: 0x86cdea };
let MT = null;
const mats = () => {
  const M = (o) => markShared(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o }));
  const B = (c, o) => markShared(new THREE.MeshBasicMaterial({ color: c, ...o }));
  const out = { base: M({ side: THREE.DoubleSide }), plain: M(), water: M({ transparent: true, opacity: 0.97, roughness: 0.3 }) };
  for (const [n, c] of Object.entries(TINT)) out[n] = M({ color: c, side: n === 'horn' || n === 'shell' || n === 'cap' || n === 'pink' ? THREE.DoubleSide : THREE.FrontSide, ...(n === 'horn' ? { roughness: 0.4, metalness: 0.25 } : {}) });
  out.glass = markShared(new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  out.bubble = markShared(new THREE.MeshStandardMaterial({ color: 0xe4f6ff, transparent: true, opacity: 0.6, roughness: 0.1, depthWrite: false }));
  out.steam = B(0xffffff, { transparent: true, opacity: 0.45, depthWrite: false });
  out.note = B(0xffc85a);
  out.back = B(0xffd9a0);
  out.lamp = [B(0xfff0c0), B(0xfff0c0)];
  out.jelly = [B(0xff9ad8, { vertexColors: true, side: THREE.DoubleSide }), B(0x9ad8ff, { vertexColors: true, side: THREE.DoubleSide })];
  return out;
};
const GEO = {};
const once = (n, make) => {
  if (!GEO[n]) {
    const k = kit();
    make(k);
    GEO[n] = markShared(k.geo());
  }
  return GEO[n];
};
/** 📺 螢幕輪流播營火／小魚／星空（6 秒換一台；作者 11/22） */
function tvScreen(g) {
  if (typeof document === 'undefined') return;
  const scr = document.createElement('canvas');
  scr.width = 192;
  scr.height = 108;
  const tex = new THREE.CanvasTexture(scr);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.65), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(0, 0.732, 0.0);
  m.castShadow = false;
  g.add(m);
  g.userData.on = true;
  const x = scr.getContext('2d');
  const W = 192;
  const H = 108;
  let last = -1;
  g.userData.tick = (_dt, t) => {
    const fr = Math.floor(t * 8);
    if (fr === last) return;
    last = fr;
    g.userData.back.visible = g.userData.on !== false; // 背後一圈柔光跟著開關
    if (!g.userData.on) {
      x.fillStyle = '#101014';
      x.fillRect(0, 0, W, H);
      tex.needsUpdate = true;
      return;
    }
    const ch = Math.floor(t / 6) % 3; // 6 秒換一台
    if (ch === 0) {
      const gr = x.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#1a1036');
      gr.addColorStop(1, '#3a1a3a');
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
      x.fillStyle = '#5a3420';
      x.fillRect(66, 90, 60, 8);
      for (let i = 0; i < 6; i++) {
        const h = 40 + Math.sin(t * 9 + i * 1.7) * 10;
        x.fillStyle = ['#ff6a2a', '#ff9a3a', '#ffd06a'][i % 3];
        x.beginPath();
        x.ellipse(78 + i * 7, 90 - h / 2, 8, h / 2, 0, 0, Math.PI * 2);
        x.fill();
      }
    } else if (ch === 1) {
      const gr = x.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#5ac8f0');
      gr.addColorStop(1, '#1a6aa8');
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        const fx = ((t * (20 + i * 7) + i * 60) % 230) - 20;
        const fy = 22 + i * 22 + Math.sin(t * 2 + i) * 5;
        x.fillStyle = ['#ffb04a', '#ff7aa0', '#ffe06a', '#ffffff'][i];
        x.beginPath();
        x.ellipse(fx, fy, 12, 7, 0, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.moveTo(fx - 11, fy);
        x.lineTo(fx - 20, fy - 7);
        x.lineTo(fx - 20, fy + 7);
        x.fill();
      }
    } else {
      x.fillStyle = '#0e1430';
      x.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) {
        const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.3));
        x.fillStyle = `rgba(255,240,200,${a})`;
        x.fillRect((i * 37) % 188, (i * 23) % 80, 2, 2);
      }
      x.fillStyle = '#ffe9a0';
      x.beginPath();
      x.arc(150, 28, 13, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#0e1430';
      x.beginPath();
      x.arc(157, 24, 12, 0, Math.PI * 2);
      x.fill();
    }
    tex.needsUpdate = true;
  };
}
export function buildPass4(id, g, opts = {}) {
  const P = PARTS[id];
  if (!P) return false;
  MT ??= mats();
  /** fix＝不換色 */
  const put = (geo, m, fix = true, parent = g) => {
    const o = new THREE.Mesh(geo, m);
    if (fix) o.userData.noTint = true;
    parent.add(o);
    return o;
  };
  for (const key of Object.keys(P)) put(once(`${id}:${key}`, P[key]), MT[key], !TINT[key]);
  switch (id) {
    case 'pass_gramophone': {
      const n = DISC_COLORS[opts.disc] ? opts.disc : 0;
      put(once(`gr:disc${n}`, disc(DISC_COLORS[n].c)), MT.base);
      break;
    }
    case 'pass_sink': {
      const m = put(once('sk:mirror', (k) => k.cyl(0.143, 0.143, 0.01, W, 0, 0.93, -0.157, { r: [PI / 2, 0, 0], seg: 32 })), mirrorMat(markShared) ?? MT.plain);
      m.castShadow = false;
      break;
    }
    case 'pass_vanity': {
      put(once('va:mirror', (k) => k.cyl(0.19, 0.19, 0.01, W, 0, 0.86, -0.128, { r: [PI / 2, 0, 0], s: [1, 1, 1.12], seg: 32 })), mirrorMat(markShared) ?? MT.plain);
      for (const h of [0, 1]) put(once(`va:bulb${h}`, bulbs(h)), MT.lamp[h]);
      g.userData.tick = (_dt, t) => MT.lamp.forEach((m, h) => m.color.setRGB(1, 0.86 + 0.08 * sin(t * 2 + h * PI), 0.62 + 0.22 * sin(t * 2 + h * PI)));
      break;
    }
    case 'pass_tv':
      g.userData.back = put(once('tv:back', (k) => rbox(k, 1.24, 0.74, 0.006, 0.003, W, 0, 0.73, -0.036, { q: 1 })), MT.back);
      tvScreen(g);
      break;
    case 'pass_speaker': {
      const cs = [-1, 1].map((s) => {
        const c = put(once('sp:cone', cone), MT.base);
        c.position.set(s * 0.22, 0.178, 0.114);
        return c;
      });
      const ns = [0, 1, 2].map(() => put(once('sp:note', note), MT.note));
      g.userData.on = true;
      g.userData.tick = (_dt, t) => {
        const on = g.userData.on !== false;
        const k = on ? 1 + abs(sin(t * 8)) * 0.14 : 1;
        for (const c of cs) c.scale.set(k, k, 1 + (k - 1) * 4);
        ns.forEach((n, i) => {
          const p = (t * 0.45 + i / 3) % 1;
          n.visible = on;
          n.position.set((i - 1) * 0.22 + sin(t * 2 + i) * 0.05, 0.58 + p * 0.45, 0);
          n.rotation.z = sin(t * 2 + i) * 0.2;
          n.scale.setScalar(p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1);
        });
      };
      break;
    }
    case 'pass_coffee': {
      const st = [0, 1, 2].map(() => put(once('cf:steam', (k) => k.ball(0.018, W, 0, 0, 0, seg(8, 6))), MT.steam));
      for (const s of st) s.castShadow = false;
      g.userData.tick = (_dt, t) => st.forEach((s, i) => {
        const p = (t * 0.5 + i / 3) % 1;
        s.position.set(-0.015 + sin(t * 3 + i) * 0.012, 0.16 + p * 0.13, 0.095 + p * 0.03);
        s.scale.setScalar(p < 0.2 ? p * 4 : (1 - p) * 1.1);
      });
      break;
    }
    case 'pass_bathtub': {
      const fo = [0, 1].map((h) => put(once(`bt:foam${h}`, foam(h)), MT.plain));
      const d = put(once('bt:duck', duck), MT.plain);
      const bs = [0, 1, 2, 3].map(() => put(once('bt:bub', (k) => k.ball(0.026, W, 0, 0, 0, seg(12, 8))), MT.bubble));
      for (const b of bs) b.castShadow = false;
      g.userData.tick = (_dt, t) => {
        fo.forEach((f, h) => (f.position.y = sin(t * 1.6 + h * PI) * 0.008));
        d.position.set(0.33, 0.5 + sin(t * 2) * 0.01, 0.14);
        d.rotation.set(0, sin(t * 0.7) * 0.6 - 0.5, sin(t * 2) * 0.06);
        bs.forEach((b, i) => {
          const p = (t * 0.35 + i / 4) % 1;
          b.position.set(-0.36 + i * 0.24 + sin(t + i) * 0.04, 0.5 + p * 0.6, cos(i) * 0.14);
          b.scale.setScalar(p > 0.85 ? (1 - p) / 0.15 : 0.7 + (i % 2) * 0.4);
        });
      };
      break;
    }
    case 'pass_jelly': {
      const gl = put(once('je:glass', (k) => k.add(new THREE.CylinderGeometry(0.155, 0.155, 0.63, 32, 1, true), W, 0, 0.4, 0)), MT.glass);
      gl.castShadow = false;
      const js = [0, 1].map((i) => put(once('je:medusa', medusa), MT.jelly[i]));
      g.userData.tick = (_dt, t) => js.forEach((j, i) => {
        const s = 1 + sin(t * 3 + i) * 0.1;
        j.position.set((i ? 0.062 : -0.058) + sin(t * 0.5 + i) * 0.01, 0.44 + sin(t * 0.8 + i * 2.6) * 0.13, i ? -0.035 : 0.035);
        j.rotation.set(sin(t * 0.7 + i) * 0.12, t * 0.2, cos(t * 0.6 + i) * 0.12);
        j.scale.set(s, 2 - s, s);
        MT.jelly[i].color.setHSL((t * 0.05 + i * 0.4) % 1, 0.75, 0.75);
      });
      break;
    }
    case 'pass_bouncebed': {
      const s = new THREE.Group();
      put(once('bb:net', net), MT.net, false, s);
      put(once('bb:rings', rings), MT.plain, true, s);
      s.position.y = 0.275;
      g.add(s);
      g.userData.tick = (_dt, t) => {
        const b = g.userData.bounce ? Math.max(0, sin(t * 6)) : 0;
        s.position.y = 0.275 - b * 0.05;
      };
      break;
    }
  }
  g.userData.tick?.(0, 0);
  return true;
}
