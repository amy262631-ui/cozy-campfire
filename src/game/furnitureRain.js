import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { HY, hydrangea, leafAt } from '../scene/hydrangea.js';
import { markShared } from './furniture.js';

/**
 * 🌧️ 4/1 春雨系列（作者 12/23 看過模擬圖說可）
 *   rain_teru   晴天娃娃：按 E 搖一搖
 *   rain_vase   繡球花瓶：按 E 換花的顏色
 *   rain_boots  雨靴花盆：可以澆水
 *   rain_snail  蝸牛小凳：可以坐
 *   ⚡ 不會動的合成一塊、顏色寫在頂點；形狀做過一次就記住，擺第二個不用再算
 */
const { PI } = Math;
const INK = 0x4a3426;
const WOOD = 0x8d5f3a;
const SKIN = 0xf6dfb8;
const BLUSH = 0xffa6a0;
const GEO = {};
const once = (id, make) => {
  if (!GEO[id]) {
    const k = kit();
    make(k);
    markShared((GEO[id] = k.geo()));
  }
  return GEO[id];
};
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
const put = (g, id, make, mat) => {
  const m = new THREE.Mesh(once(id, make), mat);
  g.add(m);
  return m;
};
const lathe = (k, pts, c, opt, seg = 26) => k.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), c, 0, 0, 0, opt);
const smile = (k, r, t, x, y, z) => k.add(new THREE.TorusGeometry(r, t, 5, 10, PI), INK, x, y, z, { r: [0, 0, PI] });
const tube = (k, pts, r, c, n = 20) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 7), c);

/** ☀️ 晴天娃娃本人（帳篷裡、小擺飾共用）：吊點在 0,0,0，往下掛 */
export function teruDoll(k, len = 0.26) {
  const y = -len - 0.1;
  k.cyl(0.006, 0.006, len, 0xf0889a, 0, -len / 2, 0, { seg: 5 });
  k.ball(0.12, 0xffffff, 0, y, 0, { seg: 20, seg2: 14 });
  lathe(k, [[0.158, -0.325], [0.166, -0.32], [0.15, -0.28], [0.1, -0.16], [0.075, -0.08]].map(([a, b]) => [a, b + y]), 0xffffff, { s: [1, 1, 1] });
  k.cyl(0.155, 0.155, 0.004, 0xe9eef6, 0, y - 0.318, 0, { seg: 26 });
  k.ring(0.08, 0.017, 0xf0889a, 0, y - 0.086, 0, { r: [PI / 2, 0, 0], seg: 20 });
  for (const s of [-1, 1]) {
    k.ball(0.03, 0xf0889a, s * 0.032, y - 0.09, 0.085, { seg: 8, seg2: 6 });
    k.ball(0.015, INK, s * 0.043, y + 0.01, 0.113, { seg: 8, seg2: 6 });
    k.ball(0.019, 0xffb3b0, s * 0.075, y - 0.025, 0.099, { s: [1.2, 0.7, 0.4], seg: 8, seg2: 6 });
  }
  smile(k, 0.022, 0.0052, 0, y - 0.014, 0.118);
}

function teru(g) {
  put(g, 'teru_base', (k) => {
    k.cyl(0.2, 0.23, 0.05, 0xc99a66, 0, 0.025, 0, { seg: 26 });
    tube(k, [[0, 0.04, 0], [-0.02, 0.6, 0], [-0.02, 1.15, 0], [0.12, 1.3, 0], [0.32, 1.24, 0]], 0.02, WOOD);
    hydrangea(k, -0.12, 0.12, 0.06, 0.09, HY[0], 2, 26);
    leafAt(k, -0.03, 0.07, 0.12, 0.5, 0.8, 0.3, undefined, 16);
  }, vmat());
  const d = put(g, 'teru_doll', (k) => teruDoll(k), vmat({ emissive: 0xffffff, emissiveIntensity: 0.08 }));
  d.position.set(0.32, 1.24, 0);
  let swing = 0;
  g.userData.play = () => (swing = 1);
  g.userData.tick = (dt, time) => {
    if (swing > 0) swing = Math.max(0, swing - dt / 2.6);
    d.rotation.z = Math.sin(time * 1.3) * 0.05 + Math.sin(swing * 22) * swing * 0.6;
    d.rotation.y = Math.sin(time * 0.7) * 0.25 + swing * swing * 6.28;
  };
}

const VASE = [[HY[0], HY[1], HY[2]], [HY[2], HY[5], 0xfff4f0], [HY[4], HY[1], 0xf6e6ff], [0xfdfaf2, 0xd8efcf, HY[3]]];
function vase(g) {
  put(g, 'rvase', (k) => {
    lathe(k, [[0, 0], [0.12, 0], [0.17, 0.08], [0.17, 0.16], [0.1, 0.26], [0.085, 0.31], [0.105, 0.34], [0.095, 0.34], [0.07, 0.3]], 0xfdfaf2);
    k.ring(0.172, 0.012, HY[0], 0, 0.12, 0, { r: [PI / 2, 0, 0], seg: 28 });
    for (const a of [0.5, 2.2, 3.9, 5.4]) leafAt(k, Math.cos(a) * 0.14, 0.36, Math.sin(a) * 0.14, 0.75, -a + PI / 2, 0.6, undefined, 16);
  }, vmat({ roughness: 0.5 }));
  const flowers = (i) => once(`rvase_f${i}`, (k) => [[0, 0.52, 0, 0.15], [-0.14, 0.44, 0.06, 0.12], [0.14, 0.45, 0.04, 0.125]].forEach(([x, y, z, r], n) => hydrangea(k, x, y, z, r, VASE[i][n], x * 9, 48)));
  const f = new THREE.Mesh(flowers(0), vmat());
  g.add(f);
  let now = 0;
  let pop = 0;
  g.userData.play = () => {
    now = (now + 1) % VASE.length;
    f.geometry = flowers(now);
    pop = 1;
    return now;
  };
  g.userData.tick = (dt) => {
    if (pop <= 0) return;
    pop = Math.max(0, pop - dt / 0.5);
    const s = 1 + Math.sin(pop * PI) * 0.12;
    f.scale.set(s, s, s);
    f.position.y = 0.34 * (1 - s);
  };
}

function boots(g) {
  put(g, 'rboots', (k) => {
    for (const s of [-1, 1]) {
      const at = { p: [s * 0.13, 0, s * 0.03], r: [0, s * 0.12, 0] };
      const c = 0xffd45e;
      lathe(k, [[0.1, 0.09], [0.095, 0.2], [0.105, 0.33], [0.115, 0.335], [0.1, 0.34], [0.085, 0.33]], c, { at });
      k.ball(0.1, c, 0, 0.09, 0.06, { s: [1, 0.8, 1.55], seg: 18, seg2: 12, at });
      k.cyl(0.105, 0.108, 0.035, 0xe8a93a, 0, 0.018, 0.045, { s: [1, 1, 1.5], seg: 20, at });
      k.ring(0.112, 0.013, 0xfff6e4, 0, 0.33, 0, { r: [PI / 2, 0, 0], seg: 22, at });
      hydrangea(k, s * 0.13, 0.44, s * 0.03, 0.13, s < 0 ? HY[1] : HY[5], s * 3, 44);
      for (const a of [0.4, 2.4, 4.4]) leafAt(k, s * 0.13 + Math.cos(a) * 0.1, 0.36, s * 0.03 + Math.sin(a) * 0.1, 0.6, -a + PI / 2, 0.6, undefined, 16);
    }
  }, vmat({ roughness: 0.5 }));
}

function snail(g) {
  put(g, 'rsnail', (k) => {
    k.ball(0.27, SKIN, 0, 0.045, 0.06, { s: [0.95, 0.22, 1.25], seg: 24, seg2: 10 });
    k.ball(0.28, 0xb39ae6, 0, 0.19, 0, { s: [1, 0.66, 1], seg: 28, seg2: 16 });
    [[0.98, 0.03], [0.76, 0.11], [0.5, 0.155]].forEach(([q, y]) => k.ring(0.28 * q, 0.015, 0xe0d2fa, 0, 0.19 + y, 0, { r: [PI / 2, 0, 0], seg: 30 }));
    k.ball(0.21, SKIN, 0, 0.335, 0, { s: [1.05, 0.26, 1.05], seg: 22, seg2: 10 });
    k.ball(0.12, SKIN, 0, 0.12, 0.33, { s: [1, 1.05, 1], seg: 16, seg2: 12 });
    for (const s of [-1, 1]) {
      k.cyl(0.012, 0.012, 0.13, SKIN, s * 0.05, 0.26, 0.34, { r: [0, 0, -s * 0.2], seg: 6 });
      k.ball(0.03, INK, s * 0.064, 0.33, 0.345, { seg: 9, seg2: 7 });
      k.ball(0.024, BLUSH, s * 0.075, 0.105, 0.425, { s: [1.2, 0.7, 0.4], seg: 8, seg2: 6 });
    }
    smile(k, 0.028, 0.006, 0, 0.12, 0.449);
  }, vmat());
}

const MAKE = { rain_teru: teru, rain_vase: vase, rain_boots: boots, rain_snail: snail };
export function buildRain(id, g) {
  if (!MAKE[id]) return false;
  MAKE[id](g);
  return true;
}
