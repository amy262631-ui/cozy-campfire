import * as THREE from 'three';
import { once, vmat, put, head, paw, blossom, player } from './furnitureMerFeb.js';

/**
 * 🐻 熊老闆 3 月本週新貨（作者 12/25 09:09 看過模擬圖說「可」；模擬圖原始檔 docs/設計_熊老闆3月.js.txt）
 *   mer_honey  頭卡在蜂蜜罐（3/5）：平常兩隻腳踢呀踢；按 E 啵一聲拔出來，滿臉蜂蜜
 *   mer_garden 熊老闆的小花圃（3/12）：按 E 澆水，三朵花長大，開 40 秒再慢慢收起來
 *   mer_juice  現榨果汁攤（3/19）：按 E 壓拉桿，果汁流進杯子
 *   mer_egg    兔耳熊孵彩蛋（3/26）：按 E 蛋搖一搖，小雞探頭
 *   mer_belly  大肚肚睡墊（收齊 4 件送）：佔 2×2 格，躺在肚子上睡，跟著呼吸一起一伏
 * ⚡ 跟 2 月一樣：不會動的合成一塊、形狀共用、每幀只改位置和大小，不 new
 */
export const MER_MAR_IDS = new Set(['mer_honey', 'mer_garden', 'mer_juice', 'mer_egg', 'mer_belly']);
const TAU = Math.PI * 2;
const H = Math.PI / 2;
const BEAR = 0xa8784a;
const CREAM = 0xf0d8b8;
const DARK = 0x2a1a12;
const PINK = 0xe8b8a0;
const WOOD = 0x9a6a40;
const RED = 0xd2392f;
const HONEY = 0xffb52e;
const lathe = (a, n = 30) => new THREE.LatheGeometry(a.map((p) => new THREE.Vector2(...p)), n);
const tube = (k, pts, r, c, n = 10, at) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, r, 7), c, 0, 0, 0, at ? { at } : {});
const group = (g, x = 0, y = 0, z = 0) => {
  const o = new THREE.Group();
  o.position.set(x, y, z);
  g.add(o);
  return o;
};
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

function honey(g) {
  put(g, 'hn', (k) => {
    k.add(lathe([[0, 0], [0.2, 0], [0.27, 0.06], [0.3, 0.2], [0.28, 0.36], [0.21, 0.44], [0.2, 0.47], [0.235, 0.5], [0.235, 0.53], [0.19, 0.53], [0.18, 0.46]], 34), 0xd98a3a);
    k.ring(0.236, 0.02, 0xf4dcae, 0, 0.515, 0, { r: [H, 0, 0], seg: 32 });
    k.cyl(0.19, 0.19, 0.01, 0xe89a24, 0, 0.47, 0, { seg: 26 });
    for (const [a, l] of [[0.35, 0.2], [-0.5, 0.13], [1.3, 0.12], [2.4, 0.17], [-1.7, 0.2], [3.6, 0.12]]) {
      const P = [0, 0.25, 0.5, 0.75, 1].map((u) => {
        const y = 0.53 - u * l;
        const r = y > 0.44 ? 0.246 : 0.246 + (0.44 - y) * 0.4;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      });
      tube(k, P, 0.024, HONEY, 8);
      k.ball(0.034, HONEY, ...P[4], { s: [1, 1.15, 1], seg: 10, seg2: 7 });
      k.ball(0.028, HONEY, ...P[0], { seg: 9, seg2: 6 });
    }
    const at = { p: [0, 0.24, 0.292], r: [-0.08, 0, 0] };
    k.ball(0.105, 0xfff3dc, 0, 0, 0, { s: [1, 0.85, 0.16], seg: 20, at });
    k.ball(0.036, BEAR, 0, -0.018, 0.016, { s: [1.15, 0.85, 0.35], at });
    for (const x of [-0.042, 0, 0.042]) k.ball(0.015, BEAR, x, 0.03 + (x ? 0 : 0.012), 0.016, { s: [1, 1, 0.4], seg: 8, seg2: 6, at });
    for (const [x, z, s] of [[-0.32, 0.2, 0.05], [0.3, 0.26, 0.035]]) k.ball(s, HONEY, x, 0.008, z, { s: [1.5, 0.25, 1] });
  }, vmat({ roughness: 0.42 }));
  // 倒栽蔥：屁股＋兩隻會踢的腳
  const butt = group(g, 0, 0.5, 0);
  put(butt, 'hn_butt', (k) => {
    k.ball(0.18, 0x2f4a86, 0, 0.03, 0, { s: [1, 0.95, 0.95], seg: 20, seg2: 12 });
    k.ball(0.185, BEAR, 0, 0.12, -0.01, { s: [1, 0.8, 0.95], seg: 20, seg2: 12 });
    k.ball(0.05, BEAR, 0, 0.24, -0.15);
  }, vmat());
  const legs = [-1, 1].map((s) => {
    const o = group(butt, s * 0.09, 0.2, 0.02);
    put(o, `hn_leg${s}`, (k) => {
      tube(k, [[0, -0.02, 0], [s * 0.04, 0.12, 0.01], [s * 0.062, 0.205, 0.075]], 0.062, BEAR);
      k.ball(0.075, BEAR, s * 0.065, 0.215, 0.085, { s: [1, 0.7, 1.2] });
      k.ball(0.04, PINK, s * 0.065, 0.268, 0.095, { s: [1.1, 0.35, 1] });
      for (const q of [-0.032, 0, 0.032]) k.ball(0.014, PINK, s * 0.065 + q, 0.26, 0.153, { s: [1, 0.5, 1], seg: 7, seg2: 5 });
    }, vmat());
    return o;
  });
  // 拔出來：滿臉蜂蜜
  const bear = group(g);
  put(bear, 'hn_bear', (k) => {
    k.cyl(0.165, 0.165, 0.2, 0x2f4a86, 0, -0.04, 0, { seg: 22 });
    head(k, 0, 0.2, 0.02, 0.19);
    for (const s of [-1, 1]) paw(k, s * 0.17, 0.055, 0.13, 1);
    const at = { p: [0, 0.2, 0.02] };
    k.ball(0.06, HONEY, -0.1, 0.09, 0.135, { s: [1.2, 0.5, 0.8], at });
    k.ball(0.03, HONEY, 0.09, -0.07, 0.17, { s: [1, 0.7, 0.5], at });
    k.ball(0.024, HONEY, 0, -0.075, 0.19, { at });
    k.ball(0.018, HONEY, -0.13, 0.03, 0.145, { s: [0.8, 1.5, 0.6], at });
  }, vmat());
  bear.visible = false;
  const bees = [0, 1, 2].map((i) => {
    const o = group(g);
    put(o, 'hn_bee', (k) => {
      k.ball(0.036, 0xffc83a, 0, 0, 0, { s: [0.9, 0.9, 1.3], seg: 10, seg2: 7 });
      for (const q of [-0.012, 0.018]) k.ring(0.031, 0.008, 0x3a2418, 0, 0, q, { seg: 12 });
      for (const s of [-1, 1]) {
        k.ball(0.03, 0xf4fbff, s * 0.03, 0.036, -0.005, { s: [0.9, 0.25, 0.65], r: [0, 0, s * 0.6], seg: 8, seg2: 5 });
        k.ball(0.007, DARK, s * 0.014, 0.008, 0.044, { seg: 6, seg2: 5 });
      }
    }, vmat());
    o.userData.i = i;
    return o;
  });
  const step = player(g, 6);
  let stay = false;
  const pose = (u, time) => {
    // u：0 倒栽蔥 → 1 整個頭冒出來
    const a = Math.min(1, u * 2.2);
    butt.visible = a < 1;
    butt.position.y = 0.5 - a * 0.34;
    butt.scale.setScalar(1 - a * 0.25);
    bear.visible = u > 0.4;
    bear.position.y = 0.17 + ease((u - 0.4) / 0.6) * 0.33;
    bear.scale.setScalar(0.6 + 0.4 * ease((u - 0.55) / 0.45)); // 在罐子裡縮一點，才不會穿出來
    bear.rotation.z = Math.sin(time * 5) * 0.05;
  };
  g.userData.show = () => ((stay = true), pose(1, 0));
  g.userData.tick = (dt, time) => {
    const t = step(dt);
    if (stay) pose(1, time);
    else if (t >= 0 && t < 1) pose(t < 0.09 ? t / 0.09 : t > 0.88 ? (1 - t) / 0.12 : 1, time);
    else pose(0, time);
    const w = t >= 0 && t < 0.05 ? 3 : 1;
    legs.forEach((l, i) => l.rotation.set(Math.sin(time * 5.2 * w + i * 2.4) * 0.22, 0, Math.sin(time * 3.7 + i * 1.7) * 0.1));
    for (const o of bees) {
      const i = o.userData.i;
      const a = time * (0.55 + i * 0.12) + i * 2.1;
      o.position.set(Math.sin(a) * 0.36, 0.78 + i * 0.13 + Math.sin(time * 2.3 + i) * 0.05, Math.cos(a) * 0.32);
      o.rotation.y = a + H;
    }
  };
  g.userData.tick(0, 0);
}

function garden(g) {
  put(g, 'gd', (k) => {
    k.box(0.86, 0.05, 0.46, WOOD, 0, 0.025, 0);
    for (const z of [-0.235, 0.235]) k.box(0.9, 0.13, 0.04, 0xc08a58, 0, 0.075, z);
    for (const x of [-0.44, 0.44]) k.box(0.04, 0.13, 0.46, 0xb07c4c, x, 0.075, 0);
    k.box(0.82, 0.06, 0.44, 0x6a4630, 0, 0.085, 0);
    k.ball(0.15, BEAR, -0.27, 0.25, -0.02, { s: [1, 1.05, 0.95], seg: 18, seg2: 12 });
    k.ball(0.152, 0x5aa06a, -0.27, 0.225, 0, { s: [1.02, 0.82, 1], seg: 20, seg2: 12 });
    k.box(0.1, 0.09, 0.02, 0x7fc08a, -0.27, 0.24, 0.148);
    for (const s of [-1, 1]) {
      k.box(0.024, 0.14, 0.03, 0x5aa06a, -0.27 + s * 0.07, 0.33, 0.125, { r: [-0.22, 0, 0] });
      k.ball(0.065, BEAR, -0.27 + s * 0.085, 0.13, 0.12, { s: [1, 0.8, 1.2] });
    }
    head(k, -0.27, 0.5, 0, 0.155, { hat: false });
    k.cyl(0.225, 0.235, 0.02, 0xf0cf86, -0.27, 0.62, -0.02, { seg: 26, r: [-0.12, 0, 0] });
    k.ball(0.13, 0xf0cf86, -0.27, 0.63, -0.03, { s: [1, 0.72, 1], seg: 18 });
    k.ring(0.128, 0.014, RED, -0.27, 0.645, -0.03, { r: [H - 0.12, 0, 0], seg: 22 });
    for (const [x, z] of [[0.12, 0], [0.27, -0.08], [0.36, 0.11]])
      for (const s of [-1, 1]) k.ball(0.05, 0x7cc05a, x + s * 0.045, 0.125, z, { s: [0.55, 0.18, 1.1], r: [0, s * 1.4, s * 0.4], seg: 8, seg2: 6 });
  }, vmat());
  const can = group(g, -0.06, 0.34, 0.13);
  put(can, 'gd_can', (k) => {
    k.cyl(0.08, 0.09, 0.13, 0x6fb7d8, 0, 0, 0, { seg: 20 });
    k.ring(0.082, 0.01, 0xe8f6fc, 0, 0.062, 0, { r: [H, 0, 0], seg: 20 });
    tube(k, [[0.07, -0.03, 0], [0.14, 0.01, 0], [0.2, 0.085, 0]], 0.017, 0x6fb7d8);
    k.cyl(0.042, 0.02, 0.03, 0xe8f6fc, 0.213, 0.1, 0, { r: [0, 0, -0.95], seg: 14 });
    tube(k, [[-0.075, 0.05, 0], [-0.14, 0.05, 0], [-0.13, -0.03, 0], [-0.08, -0.045, 0]], 0.012, 0xe8f6fc);
    k.ball(0.055, BEAR, -0.12, 0.01, 0.02);
  }, vmat());
  const COL = [0xff8fb0, 0xffd45e, 0xc79af0];
  const F = [[0.12, 0, 0.24], [0.27, -0.08, 0.33], [0.36, 0.11, 0.27]].map(([x, z, h], i) => {
    const o = group(g, x, 0.1, z);
    const st = put(o, 'gd_stem', (k) => {
      k.cyl(0.01, 0.012, 1, 0x5a9a44, 0, 0.5, 0, { seg: 6 });
    }, vmat());
    const bud = put(o, `gd_bud${i}`, (k) => k.ball(0.03, COL[i], 0, 0.03, 0, { s: [0.8, 1.3, 0.8], seg: 10, seg2: 8 }), vmat());
    const fl = put(o, `gd_fl${i}`, (k) => {
      const at = { p: [0, 0.03, 0.01], r: [-0.35, 0, 0] };
      if (i === 1) {
        for (let q = 0; q < 10; q++) k.ball(0.038, COL[i], Math.sin((q / 10) * TAU) * 0.066, Math.cos((q / 10) * TAU) * 0.066, 0, { s: [0.62, 1.15, 0.3], r: [0, 0, (-q / 10) * TAU], seg: 8, seg2: 6, at });
        k.ball(0.044, 0x8a5230, 0, 0, 0.008, { s: [1, 1, 0.5], at });
      } else {
        for (let q = 0; q < 6; q++) k.ball(0.04, COL[i], Math.sin((q / 6) * TAU) * 0.045, Math.cos((q / 6) * TAU) * 0.045, 0, { s: [0.9, 1, 0.4], seg: 9, seg2: 6, at });
        k.ball(0.024, i ? 0xfff2b0 : 0xffe27a, 0, 0, 0.016, { at });
      }
    }, vmat());
    return { st, bud, fl, h };
  });
  const dm = new THREE.MeshBasicMaterial({ color: 0x8fd4f4 });
  const drops = Array.from({ length: 9 }, () => {
    const m = new THREE.Mesh(once('gd_drop', (k) => k.ball(0.011, 0xffffff, 0, 0, 0, { s: [0.8, 1.6, 0.8], seg: 6, seg2: 5 })), dm);
    m.userData.noShadow = true;
    m.visible = false;
    g.add(m);
    return m;
  });
  const step = player(g, 3.4);
  let open = 0;
  let hold = 0;
  const bloom = (u, time) =>
    F.forEach((f, i) => {
      const e = ease(Math.max(0, Math.min(1, u * 1.5 - i * 0.22)));
      const h = 0.05 + (f.h - 0.05) * e;
      f.st.scale.y = h;
      f.bud.position.y = f.fl.position.y = h;
      f.bud.scale.setScalar(Math.max(0.001, 1 - e * 1.4));
      f.bud.visible = e < 0.7;
      f.fl.visible = e > 0.05;
      f.fl.scale.setScalar(Math.max(0.001, e));
      f.fl.rotation.z = Math.sin(time * 1.6 + i * 1.3) * 0.08;
    });
  g.userData.show = () => ((hold = 1e9), bloom((open = 1), 0));
  g.userData.tick = (dt, time) => {
    const t = step(dt);
    const on = t >= 0 && t < 1;
    const tilt = on ? ease(Math.min(1, t * 6)) * ease(Math.min(1, (1 - t) * 6)) : 0;
    can.rotation.z = -0.05 - tilt * 0.57;
    can.position.y = 0.34 + tilt * 0.05;
    drops.forEach((m, i) => {
      m.visible = tilt > 0.9;
      if (!m.visible) return;
      const u = (time * 1.9 + i / 9) % 1;
      m.position.set(0.14 + (i % 3) * 0.035 + u * 0.07, 0.36 - u * 0.25, 0.13 + (((i * 3) % 4) - 1.5) * 0.028);
    });
    if (on && t > 0.25) (open = Math.min(1, open + dt * 0.8)), (hold = Math.max(hold, 40));
    else if ((hold -= dt) < 0) open = Math.max(0, open - dt * 0.35);
    bloom(open, time);
  };
  g.userData.tick(0, 0);
}

/** 圓棍從 a 接到 b（手臂跟著拉桿動） */
const UP = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();
function reach(m, a, b) {
  dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = dir.length();
  m.position.set(...a);
  m.scale.set(1, l, 1);
  m.quaternion.setFromUnitVectors(UP, dir.divideScalar(l));
}
function juice(g) {
  const G = 0x8cc66a;
  const W = 0xfff4e0;
  put(g, 'jc', (k) => {
    k.box(0.78, 0.05, 0.42, 0xc99a66, 0, 0.36, 0);
    k.box(0.72, 0.32, 0.36, 0xf3dcb4, 0, 0.18, 0);
    for (let i = 0; i < 7; i++) {
      k.box(0.103, 0.3, 0.012, i % 2 ? W : G, (i - 3) * 0.103, 0.18, 0.186);
      k.box(0.118, 0.02, 0.36, i % 2 ? W : G, (i - 3) * 0.118, 1.14, -0.01, { r: [0.3, 0, 0] });
      k.ball(0.059, i % 2 ? W : G, (i - 3) * 0.118, 1.09, 0.165, { s: [1, 0.8, 0.18], seg: 12 });
    }
    for (const s of [-1, 1]) k.cyl(0.016, 0.016, 0.8, WOOD, s * 0.36, 0.76, -0.15, { seg: 8 });
    k.ball(0.16, 0xfff6e8, 0.13, 0.44, -0.12, { s: [1, 0.9, 0.8], seg: 16, seg2: 10 });
    head(k, 0.13, 0.66, -0.1, 0.15, { hat: false });
    k.ball(0.13, G, 0.13, 0.79, -0.12, { s: [1.05, 0.45, 1], seg: 18 });
    k.ball(0.1, G, 0.13, 0.775, -0.01, { s: [1.1, 0.18, 0.9] });
    k.ball(0.03, 0xff9a3a, 0.13, 0.81, -0.005);
    for (const [x, c, z] of [[0.29, 0xff9a3a, 0.12], [0.17, 0xd8405a, 0.15]]) {
      k.cyl(0.04, 0.032, 0.1, c, x, 0.435, z, { seg: 16 });
      k.ring(0.04, 0.006, 0xffffff, x, 0.485, z, { r: [H, 0, 0], seg: 16 });
      tube(k, [[x, 0.42, z], [x + 0.012, 0.52, z], [x + 0.04, 0.56, z]], 0.006, 0xff6f8f, 6);
      k.ball(0.022, 0x7cc05a, x - 0.03, 0.495, z + 0.012, { s: [1, 0.3, 0.6], seg: 8, seg2: 5 });
    }
    for (const [x, y, z, c] of [[-0.3, 0.425, 0.13, 0xd8362f], [-0.345, 0.425, 0.05, 0xf6a63a], [-0.25, 0.425, 0.05, 0xf6a63a], [-0.3, 0.495, 0.08, 0xd8362f]]) {
      k.ball(0.044, c, x, y, z);
      k.cyl(0.004, 0.004, 0.03, 0x6a4a30, x, y + 0.05, z, { seg: 5 });
    }
    // 壓榨機（墊高一點，杯子才放得進去）
    k.cyl(0.03, 0.05, 0.08, 0xb85a34, -0.08, 0.425, 0.0, { seg: 16 });
    k.cyl(0.078, 0.088, 0.035, 0xe07a4a, -0.08, 0.48, 0.02, { seg: 22 });
    k.cyl(0.078, 0.078, 0.03, 0xe07a4a, -0.08, 0.735, 0.02, { seg: 22 });
    k.box(0.03, 0.3, 0.03, 0xb85a34, -0.08, 0.61, -0.07);
    tube(k, [[-0.08, 0.48, 0.09], [-0.08, 0.485, 0.125], [-0.08, 0.465, 0.135]], 0.012, 0xe8e0d0, 6);
    k.ring(0.034, 0.005, 0xffffff, -0.08, 0.455, 0.135, { r: [H, 0, 0], seg: 16 });
    k.cyl(0.03, 0.03, 0.006, 0xffffff, -0.08, 0.388, 0.135, { seg: 14 });
  }, vmat());
  const orange = vmat({ roughness: 0.3, emissive: 0x5a2400, emissiveIntensity: 0.35 });
  const fruit = put(g, 'jc_fruit', (k) => {
    for (const [x, y, z, c] of [[-0.03, 0, 0.012, 0xd8362f], [0.03, 0, -0.01, 0xf6a63a], [0, 0.055, 0.012, 0xf6a63a], [0.01, 0, 0.04, 0xd8362f]]) k.ball(0.031, c, x, y, z, { seg: 10, seg2: 7 });
  }, vmat());
  const liquid = put(g, 'jc_liq', (k) => k.cyl(0.07, 0.07, 1, 0xffa53a, 0, 0.5, 0, { seg: 20 }), orange);
  liquid.position.set(-0.08, 0.498, 0.02);
  const cup = put(g, 'jc_cup', (k) => k.cyl(0.03, 0.026, 1, 0xffa53a, 0, 0.5, 0, { seg: 14 }), orange);
  cup.position.set(-0.08, 0.39, 0.135);
  const stream = put(g, 'jc_str', (k) => k.cyl(0.006, 0.006, 0.07, 0xffb54a, 0, 0, 0, { seg: 6 }), orange);
  stream.position.set(-0.08, 0.425, 0.135);
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
  for (const [id, r0, r1, h, y, z] of [['jc_g1', 0.076, 0.076, 0.23, 0.61, 0.02], ['jc_g2', 0.034, 0.028, 0.068, 0.421, 0.135]]) {
    const m = put(g, id, (k) => k.add(new THREE.CylinderGeometry(r0, r1, h, 22, 1, true), 0xffffff), glass);
    m.position.set(-0.08, y, z);
    m.renderOrder = 3;
    m.userData.noShadow = true;
  }
  const lever = group(g, -0.08, 0.75, -0.02);
  put(lever, 'jc_lev', (k) => (k.cyl(0.012, 0.012, 0.2, 0xe8e0d0, 0, 0.1, 0, { seg: 9 }), k.ball(0.03, RED, 0, 0.21, 0)), vmat());
  const arm = put(g, 'jc_arm', (k) => k.cyl(0.036, 0.044, 1, BEAR, 0, 0.5, 0, { seg: 12 }), vmat());
  const hand = put(g, 'jc_hand', (k) => k.ball(0.05, BEAR, 0, 0, 0), vmat());
  const SH = [0.03, 0.5, -0.07];
  const REST = [0.0, 0.42, 0.06];
  const to = [0, 0, 0];
  const step = player(g, 4.2);
  let stay = false;
  let full = 0;
  const pose = (t) => {
    // t：0～0.12 手伸上去、0.12～0.5 壓下去、之後流果汁、最後放手
    const up = ease(t / 0.12) * ease((1 - t) / 0.1);
    const press = ease((t - 0.14) / 0.3) * ease((0.92 - t) / 0.14);
    lever.rotation.x = -0.35 + press * 1.25;
    const a = lever.rotation.x;
    const tip = [-0.08, 0.75 + Math.cos(a) * 0.21, -0.02 + Math.sin(a) * 0.21];
    for (let i = 0; i < 3; i++) to[i] = REST[i] + (tip[i] - REST[i]) * up;
    reach(arm, SH, to);
    hand.position.set(...to);
    const m = ease((t - 0.18) / 0.25);
    fruit.visible = m < 0.95;
    fruit.position.set(-0.08, 0.53, 0.02);
    fruit.scale.set(1, Math.max(0.05, 1 - m), 1);
    const out = ease((t - 0.45) / 0.4);
    liquid.scale.y = Math.max(0.001, 0.03 + m * 0.14 - out * 0.14);
    stream.visible = t > 0.45 && t < 0.85;
    return out;
  };
  g.userData.show = () => ((stay = true), pose(0.6), (cup.scale.y = 0.04));
  g.userData.tick = (dt) => {
    if (stay) return;
    const t = step(dt);
    if (t >= 0 && t < 1) full = Math.max(t < 0.4 ? full * (1 - dt * 6) : 0, pose(t));
    else pose(0);
    cup.scale.y = 0.004 + full * 0.052;
  };
  g.userData.tick(0);
}

function egg(g) {
  const er = (y) => Math.sqrt(Math.max(0, 1 - ((y - 0.27) / 0.27) ** 2)) * 0.235 * (1.08 - (0.2 * y) / 0.54);
  put(g, 'eg', (k) => {
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4;
      const l = i % 4;
      const d = 0.29 + 0.05 * Math.sin(i);
      k.box(0.3, 0.016, 0.02, [0xe8c878, 0xd6ae5c, 0xf2dc9a, 0xc89a4a][l], Math.sin(a) * d, 0.03 + l * 0.032, Math.cos(a) * d, { r: [0, a + (((i * 7) % 5) - 2) * 0.13, (((i * 3) % 5) - 2) * 0.08] });
    }
    k.cyl(0.3, 0.32, 0.05, 0xd6ae5c, 0, 0.035, 0, { seg: 22 });
    for (const [x, z, c, d] of [[-0.33, 0.2, 0x9ad4e8, 0xffffff], [0.36, 0.13, 0xffb0c4, 0xfff2a8]]) {
      const at = { p: [x, 0.13, z], r: [0.2, 0, x * -0.6] };
      k.ball(0.075, c, 0, 0, 0, { s: [0.85, 1.12, 0.85], seg: 16, at });
      for (let i = 0; i < 7; i++) k.ball(0.013, d, Math.sin((i / 7) * TAU) * 0.062, (i % 2) * 0.028, Math.cos((i / 7) * TAU) * 0.062, { seg: 6, seg2: 5, at });
    }
    blossom(k, -0.22, 0.13, 0.34, 0.07, 0xff9ab8, [-0.6, 0, 0]);
    blossom(k, 0.2, 0.12, 0.36, 0.06, 0xffffff, [-0.6, 0.2, 0]);
  }, vmat());
  const top = group(g, 0, 0.09, 0);
  put(top, 'eg_egg', (k) => {
    k.add(lathe(Array.from({ length: 19 }, (_, i) => { const y = 0.27 - Math.cos((i / 18) * Math.PI) * 0.27; return [er(y), y]; }), 30), 0xfff4e2);
    for (const [y, c] of [[0.17, 0x9ad4e8], [0.37, 0xffb0c4]]) for (let i = 0; i < 18; i++) k.ball(0.021, c, Math.sin((i / 18) * TAU) * er(y), y + (i % 2 ? 0.018 : -0.018), Math.cos((i / 18) * TAU) * er(y), { seg: 7, seg2: 5 });
  }, vmat({ roughness: 0.5 }));
  const crack = group(top, 0, 0.27, 0);
  put(crack, 'eg_crack', (k) => {
    k.ball(0.115, 0x4a3420, 0, 0, 0.165, { s: [1, 0.95, 0.62], seg: 16 });
    for (let i = 0; i < 9; i++) {
      const q = (i / 9) * TAU;
      k.add(new THREE.ConeGeometry(0.034, 0.06, 3), i % 2 ? 0xfff9ee : 0xf0e0c4, Math.sin(q) * 0.112, Math.cos(q) * 0.108, 0.222 - Math.abs(Math.sin(q)) * 0.012, { r: [0.5 * Math.cos(q), 0, -q] });
    }
  }, vmat());
  const chick = group(top, 0, 0.27, 0);
  put(chick, 'eg_chick', (k) => {
    k.ball(0.074, 0xffdc5e, 0, 0, 0.012, { seg: 16 });
    k.ball(0.026, 0xffdc5e, 0, 0.075, 0);
    for (const s of [-1, 1]) {
      k.ball(0.0095, DARK, s * 0.026, 0.017, 0.08, { seg: 7, seg2: 5 });
      k.ball(0.012, 0xffb08a, s * 0.043, -0.006, 0.072, { s: [1, 0.7, 0.4], seg: 7, seg2: 5 });
      k.ball(0.028, 0xffd040, s * 0.07, -0.02, 0.015, { s: [0.5, 1, 0.8], r: [0, 0, s * 0.7] });
    }
    k.add(new THREE.ConeGeometry(0.014, 0.03, 8), 0xff9a3a, 0, -0.002, 0.091, { r: [H, 0, 0] });
  }, vmat());
  const bear = group(top, 0, 0.51, -0.01);
  put(bear, 'eg_bear', (k) => {
    k.ball(0.19, BEAR, 0, 0.06, 0, { s: [1.08, 0.8, 1], seg: 20, seg2: 13 });
    k.ball(0.125, CREAM, 0, 0.05, 0.09, { s: [1, 0.85, 0.7] });
    for (const s of [-1, 1]) {
      k.ball(0.065, BEAR, s * 0.13, -0.045, 0.13, { s: [0.9, 1.25, 0.8] });
      k.ball(0.036, PINK, s * 0.13, -0.07, 0.176, { s: [1, 1.1, 0.35] });
    }
    head(k, 0, 0.31, 0, 0.165, { hat: false });
    k.ring(0.165, 0.014, 0xfff4f6, 0, 0.36, -0.02, { seg: 28 });
    k.ball(0.03, 0xff8fb0, 0.115, 0.475, 0.03, { s: [1.3, 0.9, 0.6] });
    k.ball(0.03, 0xff8fb0, 0.165, 0.445, 0.02, { s: [1.3, 0.9, 0.6] });
    k.ball(0.016, 0xffffff, 0.14, 0.46, 0.045, { seg: 7, seg2: 5 });
  }, vmat());
  const ears = [-1, 1].map((s) => {
    const o = group(bear, s * 0.075, 0.5, -0.02);
    put(o, 'eg_ear', (k) => (k.ball(0.05, 0xffffff, 0, 0.08, 0, { s: [0.85, 2.4, 0.5], seg: 14 }), k.ball(0.03, 0xffb8cc, 0, 0.08, 0.017, { s: [0.8, 2.5, 0.4] })), vmat());
    o.userData.s = s;
    return o;
  });
  const hands = [-1, 1].map((s) => {
    const o = group(bear);
    put(o, 'eg_paw', (k) => paw(k, 0, 0, 0), vmat());
    o.userData.s = s;
    return o;
  });
  const step = player(g, 5.5);
  let stay = false;
  const pose = (open, shake, time) => {
    top.rotation.z = Math.sin(time * 26) * 0.09 * shake + Math.sin(time * 1.1) * 0.012;
    bear.rotation.z = -Math.sin(time * 26 - 0.6) * 0.1 * shake;
    bear.position.y = 0.51 + open * 0.05;
    for (const e of ears) e.rotation.set(-0.1 + Math.sin(time * 1.7 + e.userData.s) * 0.05 - shake * 0.2, 0, -e.userData.s * (0.2 + open * 0.16));
    for (const h of hands) h.position.set(h.userData.s * 0.17, 0.06 + Math.max(open, shake) * 0.13, 0.11);
    crack.visible = chick.visible = open > 0.01;
    crack.scale.setScalar(Math.max(0.01, open));
    chick.scale.setScalar(Math.max(0.01, open));
    chick.position.z = 0.1 + open * 0.12;
    chick.position.y = 0.27 + (open > 0.9 ? Math.abs(Math.sin(time * 5)) * 0.012 : 0);
  };
  g.userData.show = () => ((stay = true), pose(1, 0, 0));
  g.userData.tick = (dt, time) => {
    const t = step(dt);
    if (stay) return pose(1, 0, time);
    if (t < 0 || t >= 1) return pose(0, 0, time);
    pose(ease((t - 0.24) / 0.06) * ease((1 - t) / 0.08), t < 0.26 ? Math.min(1, t * 10) : 0, time);
  };
  g.userData.tick(0, 0);
}

function belly(g) {
  const BED = 0.72;
  const o = group(g, 0.4, 0, -0.33); // 佔 2×2 格：中心在四格中間
  o.scale.setScalar(BED);
  put(o, 'bl', (k) => {
    const at = { p: [0, 0.24, -0.78], r: [-0.62, 0, 0] };
    k.ball(0.37, BEAR, 0, 0, 0, { s: [1.12, 0.88, 0.95], seg: 26, seg2: 16, at });
    for (const s of [-1, 1]) {
      k.ball(0.12, BEAR, s * 0.31, 0.26, -0.06, { at, seg: 16 });
      k.ball(0.07, PINK, s * 0.31, 0.265, 0.02, { s: [1, 1, 0.6], at });
      for (let i = 0; i < 7; i++) {
        const u = i / 6 - 0.5;
        k.ball(0.0125, DARK, s * 0.135 + u * 0.105, 0.055 - Math.cos(u * 2.9) * 0.028, 0.342 - Math.abs(u) * 0.012, { seg: 6, seg2: 5, at });
      }
      k.ball(0.05, 0xf3a6a0, s * 0.22, -0.03, 0.29, { s: [1, 0.65, 0.4], at });
      k.ball(0.16, BEAR, s * 0.68, 0.13, -0.22, { s: [1.5, 0.75, 0.85], r: [0, s * 0.5, 0], seg: 16 });
      k.ball(0.17, BEAR, s * 0.36, 0.17, 0.82, { s: [0.95, 1, 1.15], seg: 16 });
      k.ball(0.095, PINK, s * 0.36, 0.2, 0.985, { s: [1, 1, 0.35], r: [-0.15, 0, 0] });
      for (const q of [-0.07, 0, 0.07]) k.ball(0.03, PINK, s * 0.36 + q, 0.315 + (q ? 0 : 0.014), 0.965, { s: [1, 1, 0.4], seg: 8, seg2: 6 });
    }
    k.ball(0.125, CREAM, 0, -0.07, 0.3, { s: [1.15, 0.8, 0.65], at, seg: 16 });
    k.ball(0.036, DARK, 0, -0.02, 0.385, { s: [1.25, 0.85, 1], at });
    k.ball(0.33, 0x2a3a6a, 0.05, 0.3, -0.08, { s: [1.15, 0.36, 1.05], r: [0, 0, -0.15], seg: 22, at });
    k.ball(0.04, 0x2a3a6a, 0.09, 0.42, -0.08, { at });
  }, vmat());
  const tum = put(o, 'bl_tum', (k) => {
    k.ball(0.62, BEAR, 0, 0.235, 0.08, { s: [1, 0.378, 1.12], seg: 30, seg2: 18 });
    k.ball(0.47, CREAM, 0, 0.27, 0.12, { s: [1, 0.44, 1.1], seg: 28, seg2: 16 });
    const C = [0xf6b8b0, 0xfdeccf, 0x9cc7b0];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = (i - 2) * 0.15;
        const z = 0.2 + (j - 1.5) * 0.15;
        const y = 0.274 + Math.sqrt(Math.max(0, 1 - (x / 0.47) ** 2 - ((z - 0.12) / 0.517) ** 2)) * 0.47 * 0.44;
        k.ball(0.088, C[(i + j) % 3], x, y, z, { s: [1, 0.2, 1], r: [(z - 0.12) * 0.9, 0, -x * 0.95], seg: 12 });
      }
  }, vmat());
  // 躺在上面的人跟著這一塊走（homeRoom 的 moverOf）
  const ride = group(o);
  ride.userData.ride = true;
  g.userData.tick = (_dt, time) => {
    const b = Math.sin(time * 1.5);
    tum.scale.y = 1 + b * 0.045;
    ride.position.y = b * 0.021;
  };
}

const BUILD = { mer_honey: [honey, 1], mer_garden: [garden, 0.86], mer_juice: [juice, 0.94], mer_egg: [egg, 0.88], mer_belly: [belly, 1] };
export function buildMerMar(id, g) {
  if (!MER_MAR_IDS.has(id)) return false;
  const o = new THREE.Group(); // 尺寸縮在一格裡（一格 0.8）；g 自己會被拿去轉方向
  g.add(o);
  o.scale.setScalar(BUILD[id][1]);
  BUILD[id][0](o);
  for (const k of ['tick', 'play', 'show']) if (o.userData[k]) (g.userData[k] = o.userData[k]), delete o.userData[k];
  return true;
}
