import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';
import { lathe, cloth } from './furniturePass2.js';
import { puff, rbox, tube, seg } from './furnitureSoft.js';
import { buildParts, cup } from './furnitureTables.js';
import { egg, face, on, tail, slab, star } from './furnitureDolls.js';

/**
 * 🏕️ 還沒上架的家具優化（作者 12/28 18:46「九件都做 鹹鴨蛋跟曬魚乾那個也是優化」）
 *   1/1：aq_octolamp 章魚燈、aq_octopot 章魚壺、aq_squidlamp 集魚燈
 *   1/15：jan_campchair 折疊椅、jan_cot 行軍床、jan_lights 燈串、jan_wavymirror 波浪鏡、pass_towel 浴巾架、pass_kotatsu 暖桌
 *   已經在賣：pickle_jar 醃鹹蛋陶缸、dry_tray 竹篩曬盤
 *   大小、坐躺高度、可以換的顏色、功能都跟以前一樣
 */
const { PI, sin, cos, abs, sign, min, max, hypot } = Math;
const TAU = PI * 2;
const W = 0xffffff;
const DIM = 0xd6d6d6; // 會換色的部分：同色深一點
const WOOD = 0x8a5e3c;
const WOOD2 = 0x6f4a30;
const ROPE = 0xd9b987;
/** 軟墊：先做鼓鼓的方墊，再照 fn 彎（椅面往下陷、毯子垂下來） */
function pad(k, c, w, h, d, fn, { e = 0.22, ey = 0.6, a = 28, b = 12 } = {}) {
  const t = kit();
  puff(t, c, w, h, d, 0, 0, 0, { e, ey, a, b });
  const g = t.geo();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i)));
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  k.add(g, c);
}
const ringY = (k, R, r, c, x, y, z, n = 28, m = 6) => k.add(new THREE.TorusGeometry(R, r, m, n), c, x, y, z, { r: [PI / 2, 0, 0] });

const T = {};

// ---------- 🐙 章魚（頭一塊、腳一條，八條腳共用） ----------
const octoHead = (e) => ({
  skin(k) {
    egg(k, W, 0, 0, 0, e, {}, 34, 24);
    egg(k, W, 0, -e[1] * 0.72, 0, [e[0] * 0.78, e[1] * 0.5, e[2] * 0.78], {}, 26, 14); // 腳上面的裙邊
  },
  base(k) {
    face(k, 0, -e[1] * 0.08, 0, e, { s: e[0] * 11, ex: 0.36, ey: 0.02, by: -0.24, bx: 0.6, smile: false });
    const m = [-1, -0.5, 0, 0.5, 1].map((q) => {
      const [x, y] = [q * e[0] * 0.13, e[1] * (-0.3 + 0.07 * q * q)];
      return [x, y, on(e, x, y) + 0.001];
    });
    tube(k, m, e[0] * 0.022, 0x7a3a34, 10, 5);
  },
});
T.octo_head = [octoHead([0.128, 0.128, 0.12]), { skin: 0xea7460 }];
T.octo_leg = [{
  skin: (k) => tail(k, W, [[0, 0, 0.05], [0, -0.055, 0.098], [0, -0.103, 0.135], [0, -0.113, 0.18], [0, -0.086, 0.212], [0, -0.058, 0.2]], [0.038, 0.034, 0.028, 0.021, 0.015, 0.0105], 18, 12),
  base(k) {
    for (const [y, z, r] of [[-0.102, 0.206, 0.0068], [-0.083, 0.2235, 0.006], [-0.062, 0.2165, 0.005]]) k.ball(r, 0xffd9c8, 0, y, z, { s: [1.2, 1, 0.7], ...seg(9, 6) }); // 尖端捲上來看得到的吸盤
  },
}, { skin: 0xea7460 }];
T.octo_arm = [{ skin: (k) => tail(k, W, [[0.07, -0.05, 0.03], [0.135, 0.0, 0.05], [0.155, 0.08, 0.045], [0.125, 0.15, 0.03], [0.092, 0.185, 0.02]], [0.032, 0.028, 0.023, 0.018, 0.013], 18, 12) }, { skin: 0xea7460 }];
T.baby_head = [octoHead([0.088, 0.084, 0.083]), { skin: 0xf4a090 }];
T.baby_leg = [{ skin: (k) => tail(k, W, [[0, 0, 0.034], [0, -0.04, 0.068], [0, -0.066, 0.1], [0, -0.064, 0.135], [0, -0.042, 0.153], [0, -0.026, 0.143]], [0.026, 0.023, 0.019, 0.0145, 0.0105, 0.008], 15, 10) }, { skin: 0xf4a090 }];
const part = (id) => {
  const g = new THREE.Group();
  buildParts(T, id, g, { still: false });
  return g;
};
/** 一隻章魚：頭微微上下、腳輕輕擺 */
function octo(kind, legs, y) {
  const o = new THREE.Group();
  const head = part(`${kind}_head`);
  o.add(head);
  const L = legs.map((a) => {
    const l = part(`${kind}_leg`);
    l.position.y = y;
    l.rotation.y = a;
    o.add(l);
    return l;
  });
  o.userData.sway = (t, k = 1) => {
    head.scale.y = 1 + sin(t * 1.6) * 0.022;
    L.forEach((l, i) => (l.rotation.y = legs[i] + sin(t * 1.3 + i * 1.7) * 0.07 * k));
  };
  return o;
}
// 章魚燈：木頭底座＋頭上頂著、兩隻手扶著的圓燈
T.aq_octolamp = [{
  base(k) {
    lathe(k, [[0, 0], [0.178, 0], [0.19, 0.01], [0.188, 0.034], [0.172, 0.052], [0.16, 0.057], [0, 0.057]], WOOD, 0, 0, 0, 40);
    ringY(k, 0.189, 0.0075, ROPE, 0, 0.021, 0, 40);
    for (const [a, r, c] of [[0.5, 0.017, 0xfff0dc], [2.5, 0.013, 0xffc8b4], [4.1, 0.015, 0xbfe0e4]]) egg(k, c, cos(a) * 0.155, 0.062, sin(a) * 0.155, [r, r * 0.55, r * 0.8], { r: [0, a, 0] }, 11, 7); // 小石頭
    lathe(k, [[0, 0.383], [0.05, 0.383], [0.056, 0.39], [0.05, 0.401], [0, 0.401]], 0xe0b45c, 0, 0, 0, 24);
  },
  lit: (k) => k.ball(0.083, 0xffe2a0, 0, 0.472, 0, { seg: 26, seg2: 18 }),
}];
// 章魚壺：圓滑的陶壺躺著，壺口綁麻繩
const POT = { p: [0.2, 0.158, 0], r: [0, 0, PI / 2 - 0.12] };
T.aq_octopot = [{
  base(k) {
    const P = [[0, 0], [0.09, 0.002], [0.128, 0.022], [0.154, 0.07], [0.158, 0.125], [0.146, 0.185], [0.115, 0.24], [0.088, 0.272], [0.082, 0.29], [0.092, 0.312], [0.107, 0.326], [0.108, 0.336], [0.098, 0.339], [0.08, 0.32], [0.07, 0.29]];
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(34), 36), 0xc07850, 0, 0, 0, { at: POT });
    k.cyl(0.074, 0.074, 0.004, 0x4a2a1c, 0, 0.292, 0, { at: POT, seg: 26 });
    for (const [y, r] of [[0.276, 0.0885], [0.287, 0.086]]) k.add(new THREE.TorusGeometry(r, 0.0085, 7, 30), ROPE, 0, y, 0, { r: [PI / 2, 0, 0], at: POT });
    for (const [y, r] of [[0.09, 0.1566], [0.15, 0.1545]]) k.add(new THREE.TorusGeometry(r, 0.0035, 5, 40), 0xe0a078, 0, y, 0, { r: [PI / 2, 0, 0], at: POT });
    egg(k, 0xe8d8b4, 0.12, 0.004, 0, [0.29, 0.016, 0.17], {}, 34, 8); // 壺底下一小片沙，不會滾
    for (const [x, z, r, c] of [[0.3, 0.13, 0.02, 0xffc8b4], [0.03, 0.135, 0.014, 0xfff6ea], [0.36, -0.06, 0.015, 0xbfe0e4]]) egg(k, c, x, 0.015, z, [r, r * 0.6, r * 0.8], { r: [0, x * 9, 0] }, 11, 7);
  },
}];

// ---------- 🦑 集魚燈 ----------
T.aq_squidlamp = [{
  base(k) {
    lathe(k, [[0, 0], [0.15, 0], [0.16, 0.01], [0.156, 0.03], [0.12, 0.046], [0.05, 0.056], [0.038, 0.075], [0, 0.075]], WOOD2, 0, 0, 0, 34);
    lathe(k, [[0.03, 0.05], [0.027, 0.3], [0.025, 1.14], [0.031, 1.15], [0.031, 1.165], [0.018, 1.182], [0, 1.186]], WOOD, 0, 0, 0, 16);
    tube(k, [[-0.325, 1.085, 0], [-0.16, 1.1, 0], [0, 1.104, 0], [0.16, 1.1, 0], [0.325, 1.085, 0]], 0.02, WOOD, 16, 10);
    for (const s of [-1, 1]) k.ball(0.026, WOOD2, s * 0.327, 1.085, 0, seg(14, 10));
    for (let i = 0; i < 4; i++) ringY(k, 0.029, 0.0065, ROPE, 0, 1.055 + i * 0.012, 0, 18, 5); // 綁起來的麻繩
    for (const s of [-1, 1]) tube(k, [[s * 0.022, 0.93, 0], [s * 0.075, 1.0, 0], [s * 0.15, 1.092, 0]], 0.0095, WOOD2, 8, 7);
    for (const x of LAMPX) { // 電線＋白鐵燈罩
      k.cyl(0.0045, 0.0045, 0.05, 0x4a4a50, x, 1.066, 0, { seg: 6 });
      lathe(k, [[0.0, 0.055], [0.014, 0.053], [0.018, 0.035], [0.04, 0.014], [0.058, 0], [0.055, -0.002], [0.036, 0.01], [0, 0.02]], 0xf2f4f2, x, 0.993, 0, 20);
    }
    // 麻繩圈掛在桿子上
    for (const [r, a] of [[0.05, 0.1], [0.056, -0.06], [0.046, 0.02]]) k.add(new THREE.TorusGeometry(r, 0.006, 6, 24), ROPE, 0, 0.62 - r, 0.032, { r: [0.08, a, a], s: [0.85, 1.15, 1] });
    k.ball(0.01, WOOD2, 0, 0.64, 0.028, seg(9, 6));
    k.ball(0.036, 0xe85a48, -0.075, 0.085, 0.075, seg(18, 12)); // 紅白浮球
    k.ball(0.0365, W, -0.075, 0.085, 0.075, { s: [1, 0.36, 1], ...seg(18, 8) });
  },
  lit: (k) => LAMPX.forEach((x) => egg(k, 0xf2fbff, x, 0.968, 0, [0.036, 0.044, 0.036], {}, 20, 14)),
}];
const LAMPX = [-0.265, -0.115, 0.055, 0.285];
// 掛在旁邊的小管（原點在繩子頂端）
T.squid_hang = [{
  base(k) {
    k.cyl(0.0035, 0.0035, 0.17, ROPE, 0, -0.085, 0, { seg: 6 });
    lathe(k, new THREE.SplineCurve([[0, 0], [0.016, -0.008], [0.036, -0.06], [0.05, -0.13], [0.0515, -0.17], [0.043, -0.195], [0, -0.2]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(18).map((p) => [max(0, p.x), p.y]).reverse(), 0xffe6de, 0, -0.165, 0, 26);
    for (const s of [-1, 1]) egg(k, 0xffd2c8, s * 0.034, -0.205, -0.004, [0.036, 0.03, 0.006], { r: [0, 0, s * 0.75] }, 16, 8); // 鰭
    egg(k, 0xffe6de, 0, -0.372, 0, [0.04, 0.034, 0.037], {}, 22, 14); // 頭
    for (const [x, y, r] of [[0.018, -0.25, 0.0055], [-0.02, -0.28, 0.0065], [0.008, -0.3, 0.0045], [-0.006, -0.225, 0.004]]) k.ball(r, 0xf4a898, x, y, sqrtz(x, y), { s: [1, 1, 0.4], ...seg(9, 5) });
    face(k, 0, -0.372, 0, [0.04, 0.034, 0.037], { s: 0.72, ex: 0.42, ey: 0.06, by: -0.26, bx: 0.66, my: -0.34 });
  },
}];
const sqrtz = (x, y) => Math.sqrt(max(0, (0.036 + (abs(y + 0.165) - 0.06) * 0.2) ** 2 - x * x)) + 0.0005;
T.squid_legs = [{
  base(k) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      const l = i % 4 === 1 ? 0.115 : 0.07;
      tail(k, 0xffd2c8, [[cos(a) * 0.018, 0.004, sin(a) * 0.018], [cos(a) * 0.028, -l * 0.5, sin(a) * 0.028], [cos(a) * 0.024, -l * 0.85, sin(a) * 0.024], [cos(a) * 0.036, -l, sin(a) * 0.036]], [0.0095, 0.0085, 0.0065, 0.005], 8, 7);
    }
  },
}];

// ---------- 🪑 露營折疊椅（坐 0.28） ----------
const FRAME = 0x3a3c42;
T.jan_campchair = [{
  canvas(k) {
    pad(k, W, 0.4, 0.036, 0.36, (x, y, z) => [x, y + 0.268 - 0.026 * (1 - (x / 0.2) ** 2) * (1 - (z / 0.2) ** 2) + 0.012 * max(0, z / 0.18), z + 0.02]);
    pad(k, W, 0.4, 0.42, 0.034, (x, y, z) => {
      const q = 1 - (x / 0.21) ** 2;
      return [x * (1 - 0.05 * (y / 0.21)), y + 0.505 + 0.018 * q * max(0, y / 0.21), z - 0.165 - 0.2 * y - 0.028 * q];
    }, { ey: 0.24, a: 28, b: 18 });
    pad(k, DIM, 0.25, 0.1, 0.036, (x, y, z) => [x, y + 0.625, z - 0.162 - 0.2 * (y + 0.12)], { e: 0.35, ey: 0.5 }); // 頭枕
    for (const s of [-1, 1]) pad(k, DIM, 0.052, 0.022, 0.29, (x, y, z) => [x + s * 0.215, y + 0.388, z + 0.005], { e: 0.4 }); // 軟扶手
  },
  base(k) {
    for (const s of [-1, 1]) {
      const x = s * 0.213;
      tube(k, [[x, 0.012, 0.175], [x * 0.99, 0.2, 0.0], [x, 0.376, -0.13]], 0.0115, FRAME, 10, 8);
      tube(k, [[x * 0.95, 0.012, -0.185], [x * 0.95, 0.2, 0.01], [x, 0.376, 0.13]], 0.0115, FRAME, 10, 8);
      tube(k, [[x * 0.95, 0.27, -0.12], [x * 0.95, 0.48, -0.163], [x * 0.9, 0.71, -0.212]], 0.0115, FRAME, 10, 8);
      k.ball(0.0165, 0x5a5e66, x * 1.03, 0.198, 0.004, { s: [0.7, 1, 1], ...seg(12, 8) });
      k.ball(0.017, 0x5a5e66, x * 0.9, 0.712, -0.212, seg(12, 8));
      for (const [q, z] of [[1, 0.175], [0.95, -0.185]]) lathe(k, [[0, 0], [0.02, 0], [0.022, 0.008], [0.015, 0.026], [0, 0.028]], 0x2a2b30, x * q, 0, z, 14);
    }
    for (const [y, z] of [[0.06, 0.13], [0.06, -0.142]]) tube(k, [[-0.208, y, z], [0.208, y, z]], 0.0085, FRAME, 2, 7);
    k.add(new THREE.TorusGeometry(0.0365, 0.006, 7, 24), FRAME, 0.215, 0.394, 0.178, { r: [PI / 2, 0, 0] }); // 杯架
    cup(k, 0xf4ead6, 0.215, 0.35, 0.178, 0.0325, 0.082, 0x7a4a2c);
    for (const [x, z] of [[-0.009, 0.004], [0.011, -0.005]]) rbox(k, 0.014, 0.009, 0.014, 0.004, W, 0.215 + x, 0.4225, 0.178 + z, { r: [0, x * 60, 0] }); // 棉花糖
  },
}, { canvas: 0x4a6e46 }];

// ---------- 🛏️ 行軍床（躺 0.3；床頭在 z -0.98） ----------
const CZ = -0.3;
const ALU = 0xb8bec4;
T.jan_cot = [{
  canvas(k) {
    pad(k, W, 0.68, 0.045, 1.4, (x, y, z) => [x, y + 0.27 - 0.014 * (1 - (x / 0.34) ** 2), z + CZ], { e: 0.13, a: 32, b: 10 });
  },
  // 床頭捲起來的睡袋
  roll(k) {
    const P = [[0, -0.27], [0.06, -0.27], [0.086, -0.262], [0.096, -0.235], [0.097, -0.17], [0.085, -0.145], [0.098, -0.12], [0.101, 0]];
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve([...P, ...P.slice(0, -1).reverse().map(([r, y]) => [r, -y])].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 28), W, 0, 0.376, -0.87, { r: [0, 0, PI / 2] });
    for (const s of [-1, 1]) tube(k, Array.from({ length: 26 }, (_, i) => ((a, r) => [s * 0.272, 0.376 + cos(a) * r, -0.87 + sin(a) * r])(i * 0.6, 0.074 - i * 0.0026)), 0.0045, DIM, 60, 5);
  },
  // 腳邊摺好的毯子
  blanket(k) {
    for (const [y, w, c] of [[0.308, 0.52, W], [0.341, 0.5, 0xf0f0f0]]) puff(k, c, w, 0.044, 0.29, 0, y, 0.17, { e: 0.24, ey: 0.55, a: 26 });
    tube(k, [[-0.22, 0.3625, 0.24], [0, 0.364, 0.24], [0.22, 0.3625, 0.24]], 0.004, DIM, 8, 5);
    tube(k, [[-0.22, 0.3625, 0.255], [0, 0.364, 0.255], [0.22, 0.3625, 0.255]], 0.004, DIM, 8, 5);
  },
  base(k) {
    for (const s of [-1, 1]) {
      tube(k, [[s * 0.335, 0.268, CZ - 0.71], [s * 0.335, 0.268, CZ + 0.71]], 0.0165, ALU, 2, 10);
      for (const z of [-0.715, 0.715]) k.ball(0.02, 0x4a4e56, s * 0.335, 0.268, CZ + z, { s: [1, 1, 0.8], ...seg(14, 10) });
    }
    for (const dz of [-0.58, 0, 0.58]) {
      for (const s of [-1, 1]) {
        tube(k, [[s * 0.325, 0.262, CZ + dz + s * 0.012], [-s * 0.29, 0.015, CZ + dz + s * 0.012]], 0.0115, ALU, 2, 8);
        lathe(k, [[0, 0], [0.019, 0], [0.021, 0.008], [0.014, 0.024], [0, 0.026]], 0x4a4e56, -s * 0.295, 0, CZ + dz + s * 0.012, 12);
      }
      k.ball(0.017, 0x4a4e56, 0, 0.14, CZ + dz, { s: [1, 1, 1.4], ...seg(12, 8) });
    }
    for (const x of [-0.145, 0.145]) { // 睡袋的帶子＋扣子
      k.add(new THREE.TorusGeometry(0.0865, 0.0085, 6, 30), 0x54463c, x, 0.376, -0.87, { r: [0, PI / 2, 0], s: [1, 1, 2] });
      rbox(k, 0.036, 0.024, 0.01, 0.004, 0xe0b45c, x, 0.4, -0.7755, { r: [-0.27, 0, 0] });
    }
  },
}, { canvas: 0xc2aa78, roll: 0xe07a4a, blanket: 0x86a8d0 }];

// ---------- 💡 露營燈串（兩根桿子在 z -0.3，中間走得過去） ----------
const LH = 1.08;
const sag = (u, d = 0.17) => LH - 0.035 - sin(u * PI) * d;
const LX = 0.36;
T.jan_lights = [{
  base(k) {
    for (const s of [-1, 1]) {
      const x = s * LX;
      lathe(k, [[0, 0.03], [0.024, 0.03], [0.021, 0.3], [0.019, LH - 0.02], [0.027, LH - 0.008], [0.027, LH + 0.008], [0.014, LH + 0.03], [0, LH + 0.034]], WOOD, x, 0, -0.3, 14);
      lathe(k, [[0, 0], [0.062, 0], [0.074, 0.03], [0.081, 0.085], [0.086, 0.092], [0.082, 0.102], [0.07, 0.1], [0.066, 0.088], [0, 0.088]], 0xd88a62, x, 0, -0.3, 26); // 插在小花盆裡
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + s;
        egg(k, i % 2 ? 0x7fb765 : 0x6aa556, x + cos(a) * 0.05, 0.112, -0.3 + sin(a) * 0.05, [0.012, 0.034, 0.022], { r: [sin(a) * 0.6, -a, -cos(a) * 0.6] }, 10, 7);
      }
      for (const [a, c] of [[0.9 + s, 0xfff2c8], [2.4 + s, 0xffb8c4]]) for (let j = 0; j < 5; j++) k.ball(0.0085, c, x + cos(a) * 0.055 + cos(j * 1.2566) * 0.0105, 0.14, -0.3 + sin(a) * 0.055 + sin(j * 1.2566) * 0.0105, { s: [1, 0.5, 1], ...seg(8, 5) });
      for (let i = 0; i < 3; i++) ringY(k, 0.0215, 0.005, ROPE, x, LH - 0.052 + i * 0.0095, -0.3, 16, 5);
    }
    tube(k, Array.from({ length: 13 }, (_, i) => [-LX + (i / 12) * LX * 2, sag(i / 12), -0.3]), 0.0055, 0x4a4038, 40, 6);
    // 小三角旗（兩顆燈中間一面）
    BU.slice(0, -1).forEach((u, i) => {
      const v = (u + BU[i + 1]) / 2;
      const sh = new THREE.Shape();
      sh.moveTo(-0.03, 0);
      sh.lineTo(0.03, 0);
      sh.quadraticCurveTo(0.008, -0.05, 0, -0.058);
      sh.quadraticCurveTo(-0.008, -0.05, -0.03, 0);
      slab(k, [0xf4a4a0, 0xf8dc9a, 0xa8d4c4, 0xb8c8ec, 0xf8c8a0][i % 5], sh, 0.006, -LX + v * LX * 2, sag(v), -0.303, 0.002, { r: [0, 0, -cos(v * PI) * 0.35] });
    });
    for (const u of BU) lathe(k, [[0, 0], [0.013, 0], [0.0155, -0.006], [0.0155, -0.026], [0, -0.028]].reverse(), 0x5a4c40, -LX + u * LX * 2, sag(u) + 0.002, -0.3, 12);
  },
  lit: (k) => BU.forEach((u) => lathe(k, [[0, -0.092], [0.012, -0.0905], [0.025, -0.08], [0.0295, -0.064], [0.024, -0.045], [0.014, -0.03], [0.013, -0.024]], 0xffd894, -LX + u * LX * 2, sag(u), -0.3, 18)),
}];
const BU = [0.1, 0.26, 0.42, 0.58, 0.74, 0.9];

// ---------- 🪞 波浪邊框鏡 ----------
const MY = 0.66;
T.jan_wavymirror = [{
  frame(k) {
    // 一整圈平滑的波浪：框的粗細一圈起伏 12 次
    cloth(k, W, 192, 12, (u, v) => {
      const a = -u * TAU;
      const b = v * TAU;
      const R = 0.04 + 0.0125 * cos(a * 12);
      const n = [cos(a) / 0.24, sin(a) / 0.44];
      const l = hypot(...n);
      return [cos(a) * 0.24 + (n[0] / l) * R * cos(b), MY + sin(a) * 0.44 + (n[1] / l) * R * cos(b), 0.002 - R * 0.62 * sin(b)];
    });
    k.add(new THREE.CylinderGeometry(1, 1, 0.024, 44), DIM, 0, MY, -0.014, { r: [PI / 2, 0, 0], s: [0.235, 1, 0.435] });
  },
  base(k) {
    for (const s of [-1, 1]) {
      tube(k, [[s * 0.1, 0.86, -0.045], [s * 0.145, 0.4, -0.2], [s * 0.165, 0.014, -0.325]], 0.0145, 0xd9bf94, 12, 9);
      k.ball(0.0185, 0xc4a67a, s * 0.165, 0.016, -0.325, { s: [1, 0.8, 1], ...seg(12, 8) });
      tube(k, [[s * 0.12, 0.29, -0.012], [s * 0.15, 0.13, 0.012], [s * 0.165, 0.014, 0.05]], 0.0165, 0xd9bf94, 10, 9); // 前面兩隻腳，不會懸空
      k.ball(0.0205, 0xc4a67a, s * 0.165, 0.017, 0.05, { s: [1, 0.8, 1], ...seg(12, 8) });
    }
    tube(k, [[-0.15, 0.385, -0.205], [0.15, 0.385, -0.205]], 0.009, 0xc4a67a, 2, 7);
  },
  glass(k) {
    for (const [x, y, w, h] of [[-0.062, 0.79, 0.042, 0.27], [0.0, 0.83, 0.018, 0.2]]) k.add(new THREE.CapsuleGeometry(w / 2, h - w, 4, 12), W, x, y, 0.0125, { r: [0, 0, -0.5], s: [1, 1, 0.03] });
  },
}, { frame: 0xf3e6cf }];

// ---------- 🦆 小黃鴨浴巾架 ----------
/** 掛在橫桿上的毛巾：前面長、後面短，下面有一點波浪；a～b 只畫中間一段（條紋） */
function towel(k, c, x, y, z, w, front, back, { a = 0, b = 1, lift = 0, ph = 0 } = {}) {
  const r = 0.021;
  const arc = PI * r;
  const L = front + arc + back;
  const at = (s, o) => { // s：從前面最下面開始量
    if (s < front) return [y - front + s, r + o, (1 - s / front)];
    if (s < front + arc) return [y + sin((s - front) / r) * (r + o), cos((s - front) / r) * (r + o), 0];
    return [y - (s - front - arc), -r - o, (s - front - arc) / back];
  };
  for (const o of [0.006 + lift, lift ? null : -0.004]) if (o != null) cloth(k, c, 20, lift ? 1 : 22, (u, v) => {
    const q = o > 0 ? u : 1 - u;
    const [Y, Z, f] = at(L * (a + (b - a) * v), o);
    const X = (q - 0.5) * w;
    return [x + X * (1 - 0.05 * f), Y - (f ? 0.006 * cos(q * TAU * 1.5 + ph) * f : 0), z + Z + sign(Z) * 0.013 * f * (1 + sin(q * TAU * 2.2 + ph))];
  });
  if (!lift) for (const [s, e] of [[0, 1], [L, -1]]) { // 兩頭的收邊
    const P = Array.from({ length: 15 }, (_, i) => {
      const q = i / 14;
      const [Y, Z, f] = at(s, 0.001);
      return [x + (q - 0.5) * w * (1 - 0.05 * f), Y - 0.006 * cos(q * TAU * 1.5 + ph), z + Z + sign(Z) * 0.013 * (1 + sin(q * TAU * 2.2 + ph))];
    });
    tube(k, e > 0 ? P : P.reverse(), 0.0068, c, 24, 6);
  }
}
const BARS = [[0.36, 0.006], [0.62, 0.022], [0.88, 0.037]];
const TOWELS = [[-0.005, 0.62, 0.022, 0.34, 0.26, 0.17, 0.4], [0.01, 0.88, 0.037, 0.31, 0.185, 0.14, 2.1]];
T.pass_towel = [{
  towel: (k) => TOWELS.forEach(([x, y, z, w, f, b, ph]) => towel(k, W, x, y, z, w, f, b, { ph })),
  base(k) {
    for (const s of [-1, 1]) {
      tube(k, [[s * 0.215, 0.014, -0.015], [s * 0.208, 0.48, 0.013], [s * 0.2, 0.945, 0.041]], 0.0165, WOOD, 10, 10);
      k.ball(0.0225, WOOD2, s * 0.2, 0.95, 0.041, seg(16, 11));
      lathe(k, [[0, 0], [0.024, 0], [0.026, 0.01], [0.018, 0.03], [0, 0.032]], WOOD2, s * 0.215, 0, -0.015, 14);
    }
    for (const [y, z] of BARS) tube(k, [[-0.208, y, z], [0.208, y, z]], 0.013, WOOD, 2, 10);
    for (const [x, y, z, w, f, b, ph] of TOWELS) { // 白條紋
      const L = f + PI * 0.021 + b;
      for (const s of [0.035, 0.068]) towel(k, W, x, y, z, w * 1.002, f, b, { a: s / L, b: (s + (s < 0.05 ? 0.018 : 0.009)) / L, lift: 0.0022, ph });
    }
    // 頂端坐一隻小黃鴨
    const at = { p: [0, 0.8875, 0.037], r: [0, 0.35, 0] };
    const Y = 0xffd94e;
    egg(k, Y, 0, 0.052, -0.004, [0.058, 0.046, 0.07], { at }, 26, 18);
    k.add(new THREE.ConeGeometry(0.024, 0.045, 14), Y, 0, 0.078, -0.068, { r: [-0.95, 0, 0], at });
    egg(k, Y, 0, 0.125, 0.024, [0.045, 0.043, 0.043], { at }, 24, 16);
    for (const s of [-1, 1]) {
      egg(k, 0xf7c936, s * 0.0535, 0.056, -0.014, [0.009, 0.022, 0.036], { r: [0.35, s * 0.15, 0], at }, 14, 9);
      k.ball(0.0066, 0x2a1a14, s * 0.021, 0.134, 0.0615, { s: [0.9, 1.15, 0.55], ...seg(12, 8), at });
      k.ball(0.0021, W, s * 0.021 + 0.002, 0.1368, 0.0652, { seg: 6, seg2: 4, at });
      k.ball(0.0085, 0xffab8a, s * 0.0315, 0.1195, 0.0545, { s: [1, 0.62, 0.4], r: [0, s * 0.65, 0], ...seg(10, 6), at });
    }
    egg(k, 0xff9440, 0, 0.12, 0.069, [0.0165, 0.0062, 0.0145], { at }, 16, 9);
  },
}, { towel: 0x7ab0d8 }];

// ---------- ♨️ 暖桌（桌面 0.38；坐在 ±0.54） ----------
/** 棉被表面：u 繞一圈、v 0 桌邊～1 地上；四邊鼓鼓的、下面有波浪 */
/** 圓角方形的一圈（u 照長度平均走，花紋才不會被拉長） */
const ring4 = (u, rc) => {
  const st = 2 * (1 - rc);
  const ar = (PI / 2) * rc;
  const q = (((u % 1) + 1) % 1) * 4;
  const i = Math.floor(q);
  const l = (q - i) * (st + ar);
  const [x, z] = l < st ? [1, -(1 - rc) + l] : [1 - rc + rc * cos((l - st) / rc), 1 - rc + rc * sin((l - st) / rc)];
  return [[x, z], [-z, x], [-x, -z], [z, -x]][i];
};
export const quiltAt = (u, v, o = 0) => {
  const [X, Z] = ring4(-u, 0.13 + 0.12 * v);
  const t = max(0, v - 0.12) / 0.88;
  const h = 0.366 + 0.014 * min(1, v / 0.12) + 0.05 * t ** 0.75 + 0.012 * sin(t * PI) + 0.005 * t * cos(u * TAU * 20) + o;
  const y = v < 0.12 ? 0.35 + 0.012 * sin((v / 0.12) * PI * 0.5) + o : 0.362 * (1 - t) ** 1.02 + 0.014 * t + o * (1 - t);
  return [X * h, y, Z * h];
};
let _qg = null;
/** 貼在棉被外面的花紋（有貼圖座標） */
export const quiltPattern = (shared) => {
  if (_qg) return _qg;
  const [nu, nv] = [96, 12];
  const [P, U, I] = [[], [], []];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    P.push(...quiltAt(i / nu, 0.1 + (0.86 * j) / nv, 0.0016));
    U.push(i / nu, 1 - j / nv);
    if (i < nu && j < nv) ((q) => I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2))(j * (nu + 1) + i);
  }
  _qg = shared(new THREE.BufferGeometry());
  _qg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  _qg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  _qg.setIndex(I);
  _qg.computeVertexNormals();
  return _qg;
};
T.pass_kotatsu = [{
  quilt(k) {
    cloth(k, W, 96, 14, (u, v) => quiltAt(1 - u, v));
    tube(k, Array.from({ length: 72 }, (_, i) => quiltAt(i / 72, 1)), 0.013, DIM, 110, 6, true); // 捲邊
  },
  cushion(k) {
    for (const [x, z] of [[0, 0.575], [0, -0.575], [0.575, 0], [-0.575, 0]]) {
      puff(k, W, 0.33, 0.075, 0.33, x, 0.037, z, { e: 0.34, ey: 0.62, a: 28 });
      k.ball(0.011, DIM, x, 0.0745, z, { s: [1, 0.45, 1], ...seg(12, 6) });
    }
  },
  base(k) {
    rbox(k, 0.73, 0.034, 0.73, 0.016, 0xa06e44, 0, 0.363, 0, { q: 3 });
    for (const z of [-0.18, 0, 0.18]) k.box(0.7, 0.0008, 0.0035, 0x8a5a36, 0, 0.3803, z);
    const Y = 0.38;
    // 卡式爐
    rbox(k, 0.21, 0.034, 0.17, 0.013, 0x4a4c54, 0, Y + 0.02, 0);
    k.cyl(0.0125, 0.0125, 0.012, 0xe8e4da, 0.066, Y + 0.02, 0.089, { r: [PI / 2, 0, 0], seg: 14 });
    for (let i = 0; i < 4; i++) rbox(k, 0.06, 0.01, 0.012, 0.004, 0x33353c, cos(i * 1.5708 + 0.785) * 0.055, Y + 0.041, sin(i * 1.5708 + 0.785) * 0.055, { r: [0, -i * 1.5708 - 0.785, 0] });
    // 陶鍋
    lathe(k, [[0, 0.046], [0.06, 0.046], [0.088, 0.056], [0.104, 0.082], [0.107, 0.108], [0.114, 0.115], [0.113, 0.122], [0.104, 0.124], [0.096, 0.114], [0.094, 0.1]], 0x7a4a34, 0, Y, 0, 34);
    ringY(k, 0.1068, 0.0032, 0xe8d4b4, 0, Y + 0.095, 0, 34, 5);
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.019, 0.0072, 7, 16), 0x7a4a34, s * 0.114, Y + 0.105, 0, { r: [PI / 2, 0, 0], s: [1, 1.35, 1] });
    k.cyl(0.0965, 0.0965, 0.004, 0xdc6a3c, 0, Y + 0.111, 0, { seg: 30 });
    const S = Y + 0.114;
    for (const [x, z] of [[0.05, 0.036], [0.028, 0.06], [0.062, 0.006]]) k.ball(0.0175, 0xf8ecd8, x, S, z, seg(16, 11)); // 丸子
    for (const [x, z, r] of [[-0.052, -0.026, 0.3], [-0.036, -0.056, -0.2]]) rbox(k, 0.032, 0.02, 0.032, 0.005, 0xfffaf0, x, S + 0.002, z, { r: [0, r, 0] }); // 豆腐
    for (const [x, z, a] of [[0.03, -0.055, 0.5], [0.052, -0.036, 1.3], [0.012, -0.066, -0.2]]) egg(k, 0x74b45a, x, S + 0.004, z, [0.026, 0.005, 0.0125], { r: [0.2, a, 0.15] }, 14, 7); // 青菜
    for (const [x, z] of [[-0.05, 0.03], [-0.022, 0.058]]) { // 香菇
      lathe(k, [[0, 0], [0.019, 0], [0.021, 0.005], [0.014, 0.014], [0, 0.017]], 0x8a5a3c, x, S, z, 18);
      for (const a of [0, PI / 2]) rbox(k, 0.021, 0.002, 0.0035, 0.001, 0xf4e2c4, x, S + 0.0165, z, { r: [0, a + 0.4, 0] });
    }
    egg(k, 0xffb080, 0.0, S + 0.002, 0.002, [0.02, 0.009, 0.013], { r: [0, 0.6, 0] }, 14, 8);
  },
}, { quilt: 0xc23a30, cushion: 0x3a5688 }];

// ---------- 🏺 醃鹹蛋陶缸 ----------
const JARP = new THREE.SplineCurve([[0.125, 0], [0.152, 0.012], [0.196, 0.075], [0.219, 0.165], [0.216, 0.25], [0.188, 0.335], [0.152, 0.385], [0.143, 0.402]].map(([r, y]) => new THREE.Vector2(r, y)));
const jarR = (() => {
  const P = JARP.getPoints(80);
  return (y) => {
    const i = P.findIndex((p) => p.y >= y);
    if (i <= 0) return P[i < 0 ? 80 : 0].x;
    const [a, b] = [P[i - 1], P[i]];
    return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
  };
})();
T.pickle_jar = [{
  base(k) {
    lathe(k, [[0, 0], ...JARP.getPoints(22).map((p) => [p.x, p.y]), [0.158, 0.412], [0.166, 0.424], [0.163, 0.437], [0.15, 0.442], [0, 0.442]], 0x7e4c30, 0, 0, 0, 44);
    // 米白釉：從甕口流下來，下緣一滴一滴圓圓的
    cloth(k, 0xf4ead4, 150, 8, (u, v) => {
      const a = u * TAU;
      const q = 0.5 + 0.5 * sin(a * 8 + 0.9 * sin(a * 2));
      const d = (1 - (1 - q) ** 2) * (0.65 + 0.35 * sin(a * 3 + 2)); // 一滴一滴圓圓的
      const y = 0.398 - v * (0.105 + 0.012 * sin(a * 3 + 1) + 0.085 * d);
      const r = jarR(y) + 0.0045 * (1 - v ** 8) + 0.0006;
      return [cos(a) * r, y, sin(a) * r];
    });
    for (let i = 0; i < 2; i++) ringY(k, 0.1475 + i * 0.002, 0.0075, ROPE, 0, 0.405 - i * 0.012, 0, 40);
    // 麻繩蝴蝶結＋紅紙
    const at = { p: [0.045, 0.398, 0.149], r: [-0.25, 0.29, 0] };
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.02, 0.0052, 6, 18), ROPE, s * 0.022, 0.006, 0.005, { s: [1.15, 0.72, 1], r: [0, 0, s * 0.35], at });
      tube2(k, [[0, 0, 0.004], [s * 0.014, -0.022, 0.012], [s * 0.021, -0.045, 0.026]], 0.0048, ROPE, at);
    }
    k.ball(0.0095, ROPE, 0, 0.002, 0.008, { ...seg(10, 7), at });
    const tg = { p: [-0.045, 0.325, 0.2], r: [-0.42, -0.22, 0.05] };
    rbox(k, 0.092, 0.112, 0.005, 0.002, 0xe04a3a, 0, 0, 0.004, { at: tg });
    egg(k, 0xfff6e4, 0, -0.004, 0.0075, [0.024, 0.031, 0.003], { at: tg }, 22, 10); // 紅紙上一顆切開的鹹蛋
    k.ball(0.0125, 0xffa63c, 0, -0.01, 0.0105, { s: [1, 1, 0.22], ...seg(18, 8), at: tg });
    // 木蓋＋提把＋鵝卵石
    lathe(k, [[0, 0.442], [0.166, 0.442], [0.176, 0.45], [0.176, 0.466], [0.166, 0.474], [0, 0.474]], 0xb27e4c, 0, 0, 0, 40);
    for (const z of [-0.07, 0, 0.07]) k.box(0.3 - abs(z) * 0.6, 0.0008, 0.0035, 0x8e6038, 0, 0.4743, z);
    egg(k, 0xa8aaa8, -0.01, 0.497, 0.005, [0.069, 0.034, 0.055], { r: [0, 0.4, 0.04] }, 24, 16);
    egg(k, 0xc4c2ba, 0.055, 0.488, 0.05, [0.026, 0.0165, 0.021], { r: [0, -0.5, 0] }, 16, 10);
  },
}];
const tube2 = (k, p, r, c, at) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 7, r, 5), c, 0, 0, 0, { at });

// ---------- 🧺 竹篩曬盤 ----------
const TR = 0.285;
const TY = 0.178;
/** 曬乾的小蝦：彎彎的身體、一節一節、小尾巴 */
function shrimp(k, x, z, a, s = 1) {
  const at = { p: [x, TY + 0.021, z], r: [0, a, 0] };
  const C = 0xf58f62;
  const P = Array.from({ length: 8 }, (_, i) => ((t) => [cos(t) * 0.031 * s, 0, sin(t) * 0.031 * s])(-0.5 + i * 0.52));
  const t = kit();
  tail(t, C, P, [0.0155, 0.0162, 0.0152, 0.0135, 0.0112, 0.0085, 0.006].map((r) => r * s), 14, 8);
  k.add(t.geo(), null, 0, 0, 0, { at });
  k.ball(0.0156 * s, C, ...P[0], { ...seg(14, 10), at });
  for (let i = 1; i < 6; i++) {
    const w = -0.5 + (i + 0.35) * 0.5;
    k.add(new THREE.TorusGeometry((0.0166 - i * 0.0014) * s, 0.0013, 3, 10), 0xffd2b4, cos(w) * 0.031 * s, 0, sin(w) * 0.031 * s, { r: [0, -w, 0], at });
  }
  const e = P[7];
  for (const q of [-1, 0, 1]) egg(k, 0xf07a50, e[0] - 0.007 * s, 0.001, e[2] - 0.009 * s + q * 0.005, [0.0125 * s, 0.003, 0.0055 * s], { r: [0, q * 0.55 + 0.6, 0], at }, 10, 6);
  k.ball(0.0034, 0x2a1a14, P[0][0] + 0.002, 0.0125 * s, P[0][2] - 0.007, { ...seg(8, 6), at });
}
T.dry_tray = [{
  base(k) {
    // 小木架
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      tube(k, [[x * 0.205, 0.01, z * 0.205], [x * 0.18, 0.15, z * 0.18]], 0.0165, WOOD, 3, 9);
      k.ball(0.019, WOOD2, x * 0.206, 0.013, z * 0.206, { s: [1, 0.7, 1], ...seg(12, 7) });
    }
    for (const s of [-1, 1]) {
      tube(k, [[-0.225, 0.148, s * 0.18], [0.225, 0.148, s * 0.18]], 0.0125, WOOD, 2, 9);
      tube(k, [[s * 0.195, 0.075, -0.19], [s * 0.195, 0.075, 0.19]], 0.01, WOOD, 2, 8);
    }
    // 竹篩：一條一條交錯編起來
    lathe(k, [[0, TY - 0.012], [TR, TY - 0.012], [TR, TY - 0.007], [0, TY - 0.007]], 0xc09a5c, 0, 0, 0, 40);
    const N = 6;
    const st = 0.0445;
    for (const ax of [0, 1]) for (let i = -N; i <= N; i++) {
      const p = i * st;
      if (abs(p) > TR - 0.01) continue;
      const h = Math.sqrt(TR * TR - p * p);
      const n = max(6, Math.round((h * 2) / 0.0223));
      cloth(k, ax ? 0xe2c488 : 0xd4b070, n, 1, (u, v) => {
        const q = (u * 2 - 1) * h;
        const y = TY - 0.0015 + 0.0032 * cos((q / st) * PI) * ((i + ax) % 2 ? -1 : 1);
        const s = p + (v - 0.5) * st * 0.86 * (ax ? 1 : -1);
        return ax ? [s, y, q] : [q, y, s];
      });
    }
    for (const [r, y, c] of [[TR + 0.006, TY + 0.012, 0xc89a58], [TR + 0.004, TY - 0.004, 0xb4854a]]) ringY(k, r, 0.0125, c, 0, y, 0, 48, 8);
    for (let i = 0; i < 12; i++) k.add(new THREE.TorusGeometry(0.0165, 0.0036, 5, 12), 0xf0d8a4, cos(i * 0.5236) * (TR + 0.005), TY + 0.006, sin(i * 0.5236) * (TR + 0.005), { r: [0, -i * 0.5236, 0], s: [1, 1.15, 1] }); // 綁邊的藤
    for (const [x, z, a, s] of [[-0.13, 0.07, 0.4, 1.15], [0.045, -0.13, 2.2, 1.1], [0.155, 0.075, 4.3, 1.2], [-0.03, 0.17, 5.4, 1.05], [-0.15, -0.1, 1.2, 1.1]]) shrimp(k, x, z, a, s);
    for (const [x, z, r] of [[0.035, 0.03, 0.03], [-0.045, -0.035, 0.027], [0.15, -0.055, 0.028], [0.085, 0.16, 0.025]]) { // 干貝
      lathe(k, [[0, 0], [r * 0.94, 0], [r, 0.005], [r, 0.018], [r * 0.9, 0.0235], [0, 0.0245]], 0xf0cf94, x, TY + 0.003, z, 20);
      for (const q of [0.35, 0.66]) ringY(k, r * q, 0.0014, 0xd9ab68, x, TY + 0.0272, z, 18, 4);
    }
  },
}];
// ✨ 好了：一顆圓圓的小星星
T.ready_star = [{ base: (k) => slab(k, W, star(0.05), 0.022, 0, 0, -0.011, 0.007) }];
const readyMat = {};
function readyStar(g, y) {
  const s = part('ready_star');
  s.children[0].material = readyMat.m ??= markShared(new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffc83a, emissiveIntensity: 0.9, roughness: 0.5 }));
  s.position.y = y;
  g.add(s);
}

export function buildSoon(id, g, { ready = false, mirror } = {}) {
  if (!T[id] || id.includes('_head') || id.startsWith('octo_') || id.startsWith('baby_') || id.startsWith('squid_')) return false;
  const moving = id.startsWith('aq_') || id === 'pass_kotatsu';
  buildParts(T, id, g, { still: !moving });
  if (id === 'aq_octolamp') {
    const o = octo('octo', [0.35, 1.35, 2.35, 3.14, 3.93, 4.93, 5.93], -0.045);
    o.position.y = 0.262;
    for (const s of [1, -1]) {
      const a = part('octo_arm');
      if (s < 0) a.traverse((m) => m.isMesh && (m.geometry = MIRR.g ??= flip(m.geometry)));
      o.add(a);
    }
    g.add(o);
    g.userData.tick = (_dt, t) => o.userData.sway(t);
  } else if (id === 'aq_octopot') {
    const o = octo('baby', [0.5, 1.5, 3.9, 4.75, 5.6], -0.018);
    o.position.set(-0.175, 0.112, 0.03);
    o.rotation.y = -0.45;
    g.add(o);
    g.userData.tick = (_dt, t) => o.userData.sway(t, 1.8);
  } else if (id === 'aq_squidlamp') {
    const o = part('squid_hang');
    const l = part('squid_legs');
    l.position.y = -0.398;
    o.add(l);
    o.position.set(0.17, 1.085, 0.012);
    g.add(o);
    g.userData.tick = (_dt, t) => {
      o.rotation.z = sin(t * 0.9) * 0.1;
      l.rotation.z = sin(t * 1.4 - 0.8) * 0.14;
    };
  }
  if (id === 'jan_wavymirror' && mirror) {
    const f = new THREE.Mesh((MIRR.face ??= markShared(new THREE.CylinderGeometry(1, 1, 0.01, 44).rotateX(PI / 2).scale(0.222, 0.422, 1).translate(0, MY, 0.004))), mirror);
    f.userData.noTint = true;
    g.add(f);
  }
  if (ready) readyStar(g, id === 'pickle_jar' ? 0.61 : 0.35);
  return true;
}
const MIRR = {};
/** 左右翻過來的一份（不用負的縮放，光影才對） */
function flip(src) {
  const g = src.clone();
  const [p, n, ix] = [g.attributes.position, g.attributes.normal, g.index];
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)), n.setX(i, -n.getX(i));
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 2));
    ix.setX(i + 2, a);
  }
  return markShared(g);
}
