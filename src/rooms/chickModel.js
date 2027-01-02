import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { eggShell } from '../scene/eggArt.js';
import { patch } from '../scene/petal.js';

/**
 * 🐣 彩蛋節的小雞（作者 2027/1/2「可以」；營火旁大彩蛋孵出來的那隻、家裡養的都用這個）
 *   g.userData：head 頭（啄地板、點頭）、wings 兩隻翅膀；wear：'shell' 蛋殼、'wreath' 小花圈、'straw' 小草帽、'scarf' 小圍巾、'' 什麼都沒戴
 *   ⚡ 身體、頭、翅膀、戴的東西各合成一塊，形狀共用；拿掉時不要 dispose
 */
const TAU = Math.PI * 2;
const PI = Math.PI;
const Y = 0xffdc62;
const O = 0xff9c3f;
const HEAD_Y = 0.3; // 頭的轉軸（脖子）
const GEO = {};
let MAT = null;
const once = (id, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    GEO[id] = k.geo();
  }
  MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const m = new THREE.Mesh(GEO[id], MAT);
  m.userData.keepGeo = true;
  m.castShadow = true;
  return m;
};
const ball = (k, r, c, x, y, z, s, rot) => k.ball(1, c, x, y, z, { s: (s ?? [1, 1, 1]).map((q) => q * r), r: rot, seg: r > 0.1 ? 22 : r > 0.04 ? 12 : 8, seg2: r > 0.1 ? 15 : r > 0.04 ? 8 : 6 });
const flower = (k, at, c, r) => {
  for (let j = 0; j < 6; j++) k.ball(1, c, Math.cos((j / 6) * TAU) * r, 0.01, Math.sin((j / 6) * TAU) * r, { at, s: [r * 0.92, r * 0.45, r * 0.72], r: [0, (-j / 6) * TAU, 0], seg: 6, seg2: 4 });
  k.ball(r * 0.66, 0xffc94a, 0, 0.018, 0, { at, seg: 7, seg2: 5 });
};
/** 肚子表面上的一點（圍巾尾巴貼著肚子往下垂） */
const belly = (x, y, out) => 0.2035 * Math.sqrt(Math.max(0, 1 - ((y - 0.2) / 0.19) ** 2 - (x / 0.207) ** 2)) + out;

const WEAR = {
  shell: () => {
    const g = eggShell(0.187, { v0: 0.6, zig: 0.055, U: 44, V: 8 });
    g.deleteAttribute('uv');
    return (k) => {
      k.add(g, 0xfff8ec, 0.012, 0.425 - HEAD_Y - 0.2375, 0, { r: [-0.06, 0.4, -0.09] });
      // 蛋殼上的小點點
      for (const [a, v, c] of [[0.1, 0.74, 0xa9d3f0], [0.9, 0.7, 0xffb45e], [1.8, 0.76, 0xa9d3f0], [2.7, 0.7, 0xa9d3f0], [3.6, 0.75, 0xffb45e], [4.5, 0.7, 0xa9d3f0], [5.4, 0.76, 0xa9d3f0], [0.5, 0.86, 0xffb45e], [2.3, 0.87, 0xa9d3f0], [4.1, 0.86, 0xa9d3f0]]) {
        const r = Math.sin(v * PI) * (1 + 0.13 * Math.cos(v * PI)) * 0.187;
        const y = (1.27 - Math.cos(v * PI) * 1.27) * 0.187;
        k.ball(1, c, Math.sin(a) * r * 0.925, y * 0.985, Math.cos(a) * r * 0.925, { at: { p: [0.012, 0.425 - HEAD_Y - 0.2375, 0], r: [-0.06, 0.4, -0.09] }, s: [0.02, 0.022, 0.02], seg: 8, seg2: 6 });
      }
    };
  },
  wreath: () => (k) => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      flower(k, { p: [Math.sin(a) * 0.15, 0.19 - Math.cos(a) * 0.014, 0.012 + Math.cos(a) * 0.142], r: [Math.cos(a) * 0.7 + 0.1, 0, -Math.sin(a) * 0.7] }, [0xffffff, 0xf7a3b4, 0xffb36b][i % 3], 0.023);
      const l = ((i + 0.5) / 11) * TAU;
      ball(k, 0.034, i % 2 ? 0x7fb069 : 0x5f9455, Math.sin(l) * 0.153, 0.182 - Math.cos(l) * 0.014, 0.012 + Math.cos(l) * 0.146, [1, 0.35, 0.55], [0, l, 0]);
    }
  },
  straw: () => (k) => {
    const at = { p: [0, 0.215, -0.005], r: [-0.12, 0, -0.07] };
    k.cyl(0.215, 0.225, 0.016, 0xe7c27e, 0, 0, 0, { at, seg: 30 });
    k.ring(0.218, 0.011, 0xd6ab63, 0, 0, 0, { at, r: [PI / 2, 0, 0], seg: 30 });
    k.add(new THREE.SphereGeometry(0.13, 22, 9, 0, TAU, 0, PI / 2), 0xefd29a, 0, 0.004, 0, { at, s: [1, 0.8, 1] });
    k.cyl(0.131, 0.133, 0.03, 0xf58a5c, 0, 0.018, 0, { at, seg: 26 });
    flower(k, { p: [0.095, 0.26, 0.095], r: [1.0, 0.6, 0] }, 0xffffff, 0.03);
  },
};
const tie = (k) => {
  for (const q of [-1, 1]) ball(k, 0.05, 0x8fbf7c, q * 0.048, 0.262, 0.178, [1.1, 0.75, 0.45], [-0.25, 0, q * 0.3]);
  ball(k, 0.02, 0x6fa35a, 0, 0.262, 0.19);
};
const scarf = (k) => {
  k.add(new THREE.TorusGeometry(0.15, 0.034, 9, 30), 0x8fc3ea, 0, 0.284, 0.008, { r: [PI / 2 - 0.05, 0, 0], s: [1, 1, 0.8] });
  const [blue, cream] = [new THREE.Color(0x8fc3ea), new THREE.Color(0xfff6ea)];
  for (const [x0, dx, len] of [[0.045, 0.14, 0.15], [0.093, 0.26, 0.1]])
    k.add(
      patch(3, 9, (u, v) => {
        const y = 0.275 - v * len;
        const x = x0 + v * len * dx + (u - 0.5) * 0.046;
        return [x, y, belly(x, y, 0.011)];
      }, (_u, v) => (v > 0.7 && v < 0.86 ? cream : blue)),
      null,
    );
};

export function buildChick(wear = '') {
  const g = new THREE.Group();
  g.add(
    once('body', (k) => {
      ball(k, 0.2, Y, 0, 0.2, 0, [1.02, 0.94, 1]);
      k.add(new THREE.SphereGeometry(0.2035, 24, 12, 0, TAU, 0, 0.88), 0xffe994, 0, 0.2, 0, { r: [PI / 2 + 0.12, 0, 0], s: [1.02, 1, 0.94] });
      for (const q of [-0.55, 0, 0.55]) ball(k, 0.05, Y, Math.sin(q) * 0.05, 0.25, -0.19, [0.55, 0.9, 1], [-0.7, q * 0.5, 0]);
      for (const q of [-1, 1]) {
        k.cyl(0.012, 0.012, 0.05, O, q * 0.075, 0.03, 0.07, { seg: 6 });
        for (const f of [-1, 0, 1]) ball(k, 0.026, O, q * 0.075 + f * 0.022, 0.014, 0.11 + (f ? 0 : 0.012), [0.55, 0.5, 1.35], [0, f * 0.45, 0]);
      }
    }),
  );
  const head = new THREE.Group();
  head.position.y = HEAD_Y;
  const bare = wear !== 'shell' && wear !== 'straw';
  head.add(
    once(bare ? 'head' : 'head0', (k) => {
      const y = (v) => v - HEAD_Y;
      ball(k, 0.175, Y, 0, y(0.395), 0.02, [1.06, 0.96, 1]);
      for (const q of [-1, 1]) {
        ball(k, 0.0235, 0x3a2a22, q * 0.078, y(0.41), 0.172, [1, 1.15, 0.6]);
        ball(k, 0.0078, 0xffffff, q * 0.078 + 0.007, y(0.42), 0.1855);
        ball(k, 0.03, 0xffa98a, q * 0.122, y(0.366), 0.147, [1.15, 0.7, 0.35], [0, q * 0.6, 0]);
      }
      ball(k, 0.034, O, 0, y(0.382), 0.193, [1.15, 0.55, 0.95]);
      ball(k, 0.027, 0xf0862c, 0, y(0.368), 0.188, [1, 0.45, 0.85]);
      if (bare) for (const [a, l] of [[-0.5, 0.05], [0, 0.066], [0.5, 0.05]]) ball(k, l * 0.6, Y, Math.sin(a) * 0.035, y(0.565) + Math.cos(a) * 0.014, 0, [0.5, 1.35, 0.5], [0, 0, -a]);
    }),
  );
  if (WEAR[wear]) head.add(once(`w_${wear}`, WEAR[wear]()));
  g.add(head);
  if (wear === 'wreath' || wear === 'straw') g.add(once('tie', tie));
  if (wear === 'scarf') g.add(once('scarf', scarf));
  const wings = [-1, 1].map((q) => {
    const p = new THREE.Group();
    p.position.set(q * 0.18, 0.28, 0);
    const m = once(`wing${q}`, (k) => ball(k, 0.088, 0xffcf45, q * 0.02, -0.065, 0, [0.42, 0.92, 1.15], [0.35, 0, q * 0.32]));
    p.add(m);
    g.add(p);
    return p;
  });
  g.userData = { head, wings };
  return g;
}
