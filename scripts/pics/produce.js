/**
 * 🥕🥚 蔬菜、蛋、加工食材的實物圖模型（作者 12/28 18:49「背包內的蛋 蔬果…都用符號代替」）
 *   只給拍照用（page.js），遊戲裡只讀拍好的小圖，不會多載這個檔
 */
import * as THREE from 'three';
import { kit } from '../../src/scene/bakeColors.js';
import { cloth } from '../../src/game/furniturePass2.js';
import { tail, slab, star } from '../../src/game/furnitureDolls.js';

const { PI, sin, cos, abs, max } = Math;
const TAU = PI * 2;
const V2 = (P) => P.map(([r, y]) => new THREE.Vector2(r, y));
/** 圓滑的一圈（剖面用曲線連） */
const spin = (k, P, c, o = {}) => k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2(P)).getPoints(40).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 48), c, ...(o.p ?? [0, 0, 0]), o);
const ball = (k, r, c, x, y, z, s = [1, 1, 1], o = {}) => k.ball(r, c, x, y, z, { seg: 26, seg2: 18, s, ...o });
const rod = (k, P, r, c, n = 24, m = 12) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), n, r, m), c);
/** 葉子：從根部往上長、中間一條凹 */
const leaf = (k, c, w, h, at, bend = 0.3, wavy = 0) => {
  const t = kit();
  for (const s of [1, -1]) cloth(t, c, 10, 18, (u, v) => {
    const q = (u * 2 - 1) * s;
    const W = w * sin(PI * v ** 0.75) ** 0.8;
    return [q * W, v * h, -bend * h * v * v + abs(q) * W * 0.35 + s * 0.002 + wavy * sin(v * 22) * abs(q)];
  });
  k.add(t.geo(), null, 0, 0, 0, { at });
};
/** 一瓣一瓣的瓜（南瓜、甜椒） */
const ribbed = (k, c, R, H, n, dip, o = {}) => cloth(k, c, 120, 36, (u, v) => {
  const a = -u * TAU;
  const t = v * PI;
  const f = 1 - dip * (1 - abs(cos((a * n) / 2)) ** 0.7);
  const r = R * sin(t) ** (o.e ?? 0.8) * f * (o.taper ? 1 - o.taper * (1 - v) : 1);
  return [cos(a) * r, H * (1 - cos(t)) * 0.5 - (o.dent ?? 0) * Math.exp(-((sin(t) / 0.35) ** 2)) * (v > 0.5 ? 1 : -1), sin(a) * r];
});
/** 彎彎的長瓜：沿著 P，粗細照 rs，可以有疙瘩 */
const gourd = (k, c, P, rs, bump = 0, nb = 10) => cloth(k, c, 80, 90, (u, v) => {
  const cv = (gourd.c ??= new Map()).get(P) ?? gourd.c.set(P, new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)))).get(P);
  const o = cv.getPoint(v);
  const T = cv.getTangent(v);
  const N = new THREE.Vector3(0, 0, 1);
  const B = new THREE.Vector3().crossVectors(T, N).normalize();
  const q = v * (rs.length - 1);
  const i = Math.min(rs.length - 2, Math.floor(q));
  const w = (q - i) ** 2 * (3 - 2 * (q - i));
  const a = -u * TAU;
  const R = rs[i] + (rs[i + 1] - rs[i]) * w;
  const r = R * (1 + bump * (abs(cos((a * nb) / 2)) - 0.5) + bump * 0.7 * sin(v * 60 + (Math.floor((u * nb) % nb) % 2) * PI) * abs(cos((a * nb) / 2)));
  return [o.x + B.x * cos(a) * r + N.x * sin(a) * r, o.y + B.y * cos(a) * r, o.z + sin(a) * r];
});
const eggP = (s = 1) => [[0, 0], [0.05, 0.004], [0.11, 0.035], [0.145, 0.1], [0.148, 0.16], [0.125, 0.24], [0.08, 0.31], [0.035, 0.342], [0, 0.35]].map(([a, b]) => [a * s, b * s]);
const tuft = (k, y, n, c, s = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.4; tail(k, i % 2 ? c : 0x6fbf55, [[cos(a) * 0.015, y, sin(a) * 0.015], [cos(a) * 0.05 * s, y + 0.1 * s, sin(a) * 0.05 * s], [cos(a) * 0.11 * s, y + 0.17 * s, sin(a) * 0.11 * s]], [0.011, 0.014, 0.004], 12, 8); } };
const G = 0x5fae4a;
const G2 = 0x4a8f3a;
const M = {
  carrot(k) {
    const P = { p: [0, 0, 0], r: [0, 0, 0.55] };
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0, -0.36], [0.02, -0.33], [0.055, -0.18], [0.085, 0], [0.098, 0.1], [0.075, 0.145], [0, 0.15]])).getPoints(40).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 40), 0xf58a3a, 0, 0, 0, { at: P });
    for (const [y, a, r] of [[-0.16, 0.5, 0.0565], [-0.04, 1.4, 0.079], [0.05, 0.1, 0.0925], [0.02, 2.2, 0.089]]) k.add(new THREE.TorusGeometry(r, 0.0032, 6, 16, 0.9), 0xd96f28, 0, y, 0, { r: [PI / 2, 0, -a - 0.6], at: P });
    const t = kit();
    tuft(t, 0.13, 8, G, 1.1);
    k.add(t.geo(), null, 0, 0, 0, { at: P });
  },
  tomato(k) {
    ribbed(k, 0xe84a3e, 0.19, 0.29, 5, 0.05, { e: 0.72, dent: 0.03 });
    for (let i = 0; i < 5; i++) leaf(k, G2, 0.028, 0.14, { p: [0, 0.279, 0], r: [1.42, i * 1.2566 + 0.3, 0] }, 0.25);
    rod(k, [[0, 0.255, 0], [0.004, 0.3, 0], [0.02, 0.335, 0]], 0.011, G2);
  },
  potato(k) {
    ball(k, 0.17, 0xd0a670, -0.02, 0.13, 0, [1.22, 0.86, 0.95], { r: [0, 0, 0.12] });
    ball(k, 0.12, 0xc4985e, 0.16, 0.085, 0.13, [1.15, 0.85, 0.95], { r: [0, 0.5, -0.1] });
    for (const [x, y, z] of [[-0.1, 0.17, 0.142], [0.02, 0.2, 0.13], [-0.03, 0.08, 0.152], [0.2, 0.1, 0.236], [0.13, 0.07, 0.24]]) ball(k, 0.0085, 0xa07a48, x, y, z, [1.4, 0.8, 0.5]);
  },
  pepper(k) {
    ribbed(k, 0x5db54a, 0.165, 0.33, 4, 0.16, { e: 0.55, dent: 0.045, taper: 0.22 });
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0, 0.31], [0.055, 0.302], [0.045, 0.312], [0.018, 0.325], [0.014, 0.37], [0.018, 0.395], [0, 0.398]])).getPoints(24), 24), 0x3f7f30, 0, -0.01, 0);
  },
  corn(k) {
    const at = { p: [0, 0, 0], r: [0, 0, -0.35] };
    const R = (y) => 0.082 * (1 - max(0, y) ** 2 * 6.5) ** 0.5;
    for (let j = 4; j < 17; j++) for (let i = 0; i < 14; i++) {
      const y = -0.17 + j * 0.0305;
      const r = R(y);
      if (!(r > 0.012)) continue;
      const a = (i / 14) * TAU + (j % 2) * 0.0;
      k.ball(0.0205, (i * 7 + j * 3) % 11 ? 0xf8cf4a : 0xfbe08a, cos(a) * r, y, sin(a) * r, { seg: 9, seg2: 7, s: [0.85, 0.8, 0.85], r: [0, -a, 0], at });
    }
    k.cyl(0.075, 0.05, 0.42, 0xf0c040, 0, 0.0, 0, { at });
    for (const [a, c, w] of [[2.2, G, 0.1], [4.1, 0x7cc25e, 0.1], [0.1, 0x6cb552, 0.095], [5.4, G, 0.08]]) {
      const t = kit();
      for (const s of [1, -1]) cloth(t, c, 14, 18, (u, v) => {
        const q = (u * 2 - 1) * s;
        const W = 1.15 * sin(PI * (0.18 + 0.8 * v)) ** 0.7;
        const r = 0.107 + 0.07 * v ** 3 + s * 0.0015 - 0.065 * (1 - v) ** 3;
        return [sin(q * W * w * 13) * r, -0.25 + v * 0.36, cos(q * W * w * 13) * r];
      });
      k.add(t.geo(), null, 0, 0, 0, { r: [0, a, 0], at });
    }
    k.ball(0.045, 0x9ccf7a, 0, -0.245, 0, { s: [1, 0.7, 1], seg: 18, seg2: 12, at });
  },
  cabbage(k) {
    ball(k, 0.182, 0xc6e8a2, 0, 0.19, 0, [1, 0.95, 1]);
    // 一片一片往上包、葉尖收在頂端
    for (const [n, c, R, top, w, off] of [[4, 0xb4dd90, 0.187, 0.94, 1.0, 0], [5, 0x96cf74, 0.194, 0.8, 0.85, 0.6]]) for (let i = 0; i < n; i++) {
      const at = (q, v, l) => { const f = 0.06 + v * top * 0.86; const z = R + l + 0.004 * sin(q * 14) * v; const g = q * w * sin(PI * (0.16 + 0.72 * v)) ** 0.6; return [sin(g) * z * sin(f * PI), 0.19 - cos(f * PI) * z * 0.95, cos(g) * z * sin(f * PI)]; };
      const t = kit();
      for (const s of [1, -1]) cloth(t, c, 18, 20, (u, v) => at((u * 2 - 1) * s, v, s * 0.0015));
      for (const [q0, q1, v0, rr] of [[0, 0, 0, 0.0075], [0, 0.55, 0.25, 0.0036], [0, -0.55, 0.25, 0.0036], [0, 0.5, 0.48, 0.003], [0, -0.5, 0.48, 0.003]]) rod(t, [0, 0.33, 0.66, 1].map((m) => at(q0 + (q1 - q0) * m, q1 ? v0 + m * 0.3 : m * 0.9, 0.001)), rr, 0xe6f4d0, 14, 6);
      k.add(t.geo(), null, 0, 0, 0, { r: [0, (i / n) * TAU + off, 0] });
    }
    // 最外面兩片張開的深綠葉
    for (const a of [2.5, 4.3, 0.75]) {
      const at = (q, v, l) => { const g = q * 0.95 * sin(PI * (0.14 + 0.74 * v)) ** 0.6; const z = 0.06 + 0.19 * v ** 0.8 + l; return [sin(g) * z, 0.015 + 0.2 * v ** 1.6 + 0.012 * sin(q * 13) * v, cos(g) * z]; };
      const t = kit();
      for (const s of [1, -1]) cloth(t, 0x6db552, 20, 16, (u, v) => at((u * 2 - 1) * s, v, s * -0.0015));
      rod(t, [0, 0.35, 0.7, 0.95].map((v) => at(0, v, -0.003)), 0.007, 0xd4ecb8, 14, 6);
      k.add(t.geo(), null, 0, 0, 0, { r: [0, a, 0] });
    }
  },
  sweetpotato(k) {
    gourd(k, 0xb0506c, [[-0.3, 0.02, 0], [-0.12, 0.1, 0], [0.1, 0.12, 0], [0.3, 0.05, 0]], [0.004, 0.09, 0.122, 0.085, 0.006], 0.025, 5);
    for (const [x, y, z, w] of [[-0.1, 0.13, 0.098, 0.03], [0.04, 0.09, 0.122, 0.035], [0.15, 0.13, 0.09, 0.026]]) ball(k, 0.005, 0x8c3a54, x, y, z, [w * 200, 0.8, 0.6]);
    // 切開的一塊
    const at = { p: [0.13, 0.045, 0.2], r: [0.25, -0.35, 0] };
    k.cyl(0.075, 0.07, 0.045, 0xb0506c, 0, 0, 0, { r: [PI / 2, 0, 0], seg: 36, at });
    k.cyl(0.069, 0.069, 0.006, 0xffb84e, 0, 0, 0.0225, { r: [PI / 2, 0, 0], seg: 36, at });
  },
  pumpkin(k) {
    ribbed(k, 0xf0893a, 0.23, 0.3, 9, 0.17, { e: 0.62, dent: 0.045 });
    tail(k, 0x6a8a3e, [[0, 0.25, 0], [0.004, 0.31, 0], [0.03, 0.355, 0.01], [0.06, 0.365, 0.015]], [0.032, 0.02, 0.017, 0.02], 16, 10);
    leaf(k, G, 0.07, 0.13, { p: [0.0, 0.28, 0.01], r: [0.9, -0.9, 0] }, 0.3);
  },
  garden_strawberry(k) {
    const P = [[0, 0], [0.03, 0.008], [0.085, 0.08], [0.128, 0.17], [0.13, 0.235], [0.09, 0.28], [0, 0.29]];
    spin(k, P, 0xec4450);
    const cv = new THREE.SplineCurve(V2(P));
    for (let j = 0; j < 7; j++) { const p = cv.getPoint(0.16 + j * 0.095); const n = Math.round(4 + p.x * 55); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j * 0.4; k.ball(0.0075, 0xffe08a, cos(a) * p.x, p.y, sin(a) * p.x, { s: [0.8, 1.3, 0.8], seg: 8, seg2: 6 }); } }
    for (let i = 0; i < 7; i++) leaf(k, i % 2 ? G : 0x6fbf55, 0.032, 0.125, { p: [0, 0.284, 0], r: [1.45 + (i % 2) * 0.2, i * 0.8976, 0] }, 0.25);
    rod(k, [[0, 0.28, 0], [0.005, 0.32, 0], [0.025, 0.355, 0]], 0.0095, G2);
  },
  watermelon(k) {
    ball(k, 0.2, 0x5fae4a, -0.05, 0.19, -0.05, [1.05, 0.95, 1.05]);
    for (let i = 0; i < 9; i++) { // 深色條紋
      const a = (i / 9) * TAU;
      cloth(k, 0x2f6f30, 8, 40, (u, v) => {
        const t = 0.08 + v * (PI - 0.16);
        const w = a - (u - 0.5) * (0.24 + 0.09 * sin(v * 26 + i));
        const r = 0.2015;
        return [-0.05 + cos(w) * r * 1.05 * sin(t), 0.19 + cos(PI - t) * r * 0.95, -0.05 + sin(w) * r * 1.05 * sin(t)];
      });
    }
    rod(k, [[-0.05, 0.375, -0.05], [-0.045, 0.405, -0.05], [-0.015, 0.42, -0.045]], 0.0095, 0x7a9a4a);
    // 切片
    const at = { p: [0.13, 0.008, 0.2], r: [-0.12, -0.2, 0] };
    const pie = (r, d, z, c) => { const s = new THREE.Shape(); s.absarc(0, 0, r, PI, TAU, false); s.closePath(); k.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 30 }), c, 0, 0.17, z, { at }); };
    pie(0.17, 0.05, -0.025, 0x4a9a3e); pie(0.158, 0.0512, -0.0256, 0xe4f2c8); pie(0.146, 0.0524, -0.0262, 0xf0505a);
    for (const [x, y] of [[-0.07, 0.125], [0, 0.135], [0.07, 0.125], [-0.036, 0.085], [0.036, 0.085], [0, 0.055]]) k.ball(0.0085, 0x33231c, x, y, 0.027, { s: [0.75, 1.25, 0.4], seg: 10, seg2: 7, at });
  },
  onion(k) {
    spin(k, ONP, 0xe0a860);
    for (let i = 0; i < 14; i++) { const a = i * 0.4488; rod(k, Array.from({ length: 12 }, (_, j) => { const p = ONION.getPoint(0.1 + j * 0.062); return [cos(a) * p.x, p.y, sin(a) * p.x]; }), 0.0022, 0xc88e4a, 30, 5); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; rod(k, [[cos(a) * 0.015, 0.005, sin(a) * 0.015], [cos(a) * 0.04, -0.012, sin(a) * 0.04]], 0.003, 0xf0e0c0, 5, 5); }
  },
  edamame(k) {
    for (const [y, z, r, n] of [[0.06, 0.06, 0.15, 3], [0.17, -0.02, -0.12, 3]]) {
      const at = { p: [0, y, z], r: [0, 0, r] };
      const t = kit();
      const L = 0.23;
      cloth(t, 0x7ecb58, 40, 60, (u, v) => {
        const a = -u * TAU;
        const x = -L + v * 2 * L;
        const e = sin(PI * Math.min(1, Math.max(0, v))) ** 0.45;
        const b = 0.66 + 0.34 * cos((x / 0.145) * PI) ** 2;
        return [x, cos(a) * 0.064 * e * (0.62 + 0.38 * b) + 0.03 * (x / L) ** 2, sin(a) * 0.058 * e * b];
      });
      k.add(t.geo(), null, 0, 0, 0, { at });
      rod2(k, [[L - 0.01, 0.028, 0], [L + 0.03, 0.045, 0]], 0.0085, G2, at);
    }
    for (const [x, z] of [[-0.13, 0.17], [-0.05, 0.2], [0.05, 0.18]]) ball(k, 0.036, 0x9adb70, x, 0.03, z, [1.15, 0.85, 0.95]);
  },
  cucumber(k) {
    gourd(k, 0x4f9a40, [[-0.32, 0.05, 0], [-0.1, 0.085, 0], [0.12, 0.09, 0], [0.32, 0.06, 0]], [0.028, 0.07, 0.076, 0.07, 0.026], 0.035, 9);
    ball(k, 0.029, 0x7fb85e, 0.318, 0.06, 0, [0.7, 1, 1]);
    for (const [x, z, r] of [[-0.08, 0.17, 0.3], [0.09, 0.19, -0.2]]) {
      const at = { p: [x, 0.062, z], r: [-0.35, r, 0] };
      k.cyl(0.068, 0.068, 0.03, 0x4f9a40, 0, 0, 0, { r: [PI / 2, 0, 0], seg: 36, at });
      k.cyl(0.061, 0.061, 0.033, 0xdcf0b8, 0, 0, 0, { r: [PI / 2, 0, 0], seg: 36, at });
      for (let i = 0; i < 9; i++) k.ball(0.0085, 0xf6fbe0, cos(i * 0.698) * 0.032, sin(i * 0.698) * 0.032, 0.0165, { s: [1.5, 0.75, 0.35], r: [0, 0, i * 0.698], seg: 10, seg2: 6, at });
    }
  },
  eggplant(k) {
    gourd(k, 0x6a3a86, [[0.16, 0.38, 0], [0.09, 0.28, 0], [0.0, 0.16, 0], [-0.13, 0.08, 0]], [0.05, 0.072, 0.1, 0.105, 0.012]);
    const at = { p: [0.165, 0.385, 0], r: [0, 0, -0.62] };
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0.062, -0.045], [0.06, -0.01], [0.035, 0.014], [0.015, 0.024], [0.013, 0.07], [0.018, 0.085], [0, 0.087]])).getPoints(24), 24), 0x5d9a48, 0, 0, 0, { at });
    for (let i = 0; i < 5; i++) leaf(k, 0x5d9a48, 0.024, 0.09, { p: [0.165 + cos(i * 1.2566) * 0.045, 0.385 - 0.02 - cos(i * 1.2566) * 0.03, sin(i * 1.2566) * 0.05], r: [PI, -i * 1.2566 + PI / 2, 0.62] }, -0.12);
  },
  chili(k) {
    for (const [z, m, c] of [[0, 1, 0xe03a34], [0.13, -1, 0xec4a3a]]) {
      const o = z ? -0.09 : 0;
      tail(k, c, [[m * 0.2, 0.2 + o, z], [m * 0.09, 0.19 + o, z], [m * -0.05, 0.13 + o, z], [m * -0.17, 0.1 + o, z], [m * -0.26, 0.13 + o, z]], [0.046, 0.05, 0.042, 0.026, 0.004], 40, 22);
      ball(k, 0.046, c, m * 0.2, 0.2 + o, z, [0.6, 1, 1]);
      ball(k, 0.045, 0x5da048, m * 0.21, 0.2 + o, z, [0.55, 0.95, 0.95]);
      rod(k, [[m * 0.215, 0.2 + o, z], [m * 0.26, 0.215 + o, z], [m * 0.295, 0.25 + o, z]], 0.0105, 0x4f8f3e);
    }
  },
  moon_radish(k) {
    const at = { p: [0, 0, 0], r: [0, 0, 0.45] };
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0, -0.33], [0.012, -0.3], [0.05, -0.2], [0.115, -0.08], [0.128, 0.04], [0.1, 0.12], [0.04, 0.15], [0, 0.152]])).getPoints(40).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 40), 0xf4f8ff, 0, 0, 0, { at });
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0.1285, 0.03], [0.119, 0.085], [0.102, 0.121], [0.04, 0.1515]])).getPoints(20), 40), 0xcfe6c4, 0, 0, 0, { s: [1.006, 1.004, 1.006], at });
    const m = new THREE.Shape(); // 旁邊一個小月亮
    m.moveTo(0.012, 0.06);
    m.bezierCurveTo(-0.08, 0.06, -0.08, -0.06, 0.012, -0.06);
    m.bezierCurveTo(-0.032, -0.035, -0.032, 0.035, 0.012, 0.06);
    k.add(new THREE.ExtrudeGeometry(m, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3, curveSegments: 24 }), 0xffe07a, -0.17, -0.1, 0.05, { r: [0, 0.15, 0.35] });
    for (let i = 0; i < 6; i++) { const a = i * 1.047; const t = kit(); leaf(t, i % 2 ? G : 0x74c25a, 0.038, 0.21, { p: [0, 0, 0], r: [0, 0, 0] }, 0.35, 0.006); k.add(t.geo(), null, 0, 0.14, 0, { r: [-0.35, a, 0], at }); }
  },
  rice(k) {
    // 一碗飽滿的白米＋一枝稻穗
    spin(k, [[0, 0], [0.07, 0.0], [0.08, 0.018], [0.13, 0.05], [0.185, 0.12], [0.2, 0.165], [0.192, 0.168], [0.17, 0.14]], 0x5a8ab8);
    k.add(new THREE.TorusGeometry(0.196, 0.0065, 8, 44), 0xf4f0e4, 0, 0.166, 0, { r: [PI / 2, 0, 0] });
    ball(k, 0.185, 0xfffaf0, 0, 0.15, 0, [1, 0.5, 1]);
    for (let i = 0; i < 90; i++) { const a = i * 2.39996; const q = Math.sqrt(i / 90) * 0.95; const r = q * 0.18; k.ball(0.0125, 0xffffff, cos(a) * r, 0.15 + 0.0935 * Math.sqrt(1 - q * q), sin(a) * r, { s: [1.7, 0.8, 0.85], r: [0, a * 3, 0.2], seg: 9, seg2: 6 }); }
    rod(k, [[0.19, 0.015, 0.13], [0.27, 0.2, 0.08], [0.23, 0.36, 0.03], [0.1, 0.4, 0]], 0.0065, 0xd8b850, 30, 7);
    const cv = new THREE.CatmullRomCurve3([[0.255, 0.28, 0.05], [0.2, 0.385, 0.02], [0.09, 0.4, 0], [0.01, 0.35, 0.01]].map((p) => new THREE.Vector3(...p)));
    for (let i = 0; i < 26; i++) { const p = cv.getPoint(i / 25); const s = i % 2 ? 1 : -1; k.ball(0.0165, i % 3 ? 0xf0cc62 : 0xe6bc4c, p.x + s * 0.008, p.y - 0.01, p.z + s * 0.017, { s: [0.75, 1.6, 0.75], r: [s * 0.5, 0, 0.5], seg: 10, seg2: 8 }); }
  },
  garlic(k) {
    cloth(k, 0xfaf4ea, 140, 44, (u, v) => {
      const a = -u * TAU;
      const cv = garlicR(v);
      const f = 1 - 0.13 * (1 - abs(cos(a * 3)) ** 0.6) * sin(PI * Math.min(1, v * 1.25)) ** 1;
      return [cos(a) * cv[0] * f, cv[1], sin(a) * cv[0] * f];
    });
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.12; rod(k, [0.12, 0.25, 0.4, 0.55].map((v) => { const c = garlicR(v); return [cos(a) * c[0] * 1.0, c[1], sin(a) * c[0] * 1.0]; }), 0.0022, 0xe0c8d8, 14, 5); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; rod(k, [[cos(a) * 0.02, 0.006, sin(a) * 0.02], [cos(a) * 0.05, -0.01, sin(a) * 0.05]], 0.0035, 0xd8c4a0, 5, 5); }
    const at = { p: [0.2, 0.05, 0.11], r: [0.1, -0.5, 1.15] }; // 一瓣
    k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2([[0, -0.06], [0.03, -0.055], [0.05, -0.01], [0.034, 0.05], [0.008, 0.09], [0, 0.095]])).getPoints(24).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 24), 0xf4e6ee, 0, 0, 0, { s: [1, 1, 0.85], at });
  },
  scallion(k) {
    for (const [x, z, r] of [[-0.05, 0, 0.1], [0, 0.03, 0], [0.05, 0, -0.1], [0.018, -0.03, -0.04], [-0.022, -0.028, 0.05]]) {
      tail(k, 0xfbfdf2, [[x * 0.8, 0.0, z], [x, 0.09, z], [x * 1.05, 0.2, z]], [0.026, 0.022, 0.0205], 14, 16);
      ball(k, 0.0262, 0xfbfdf2, x * 0.8, 0, z);
      tail(k, 0xb4dc8c, [[x * 1.05, 0.195, z], [x * 1.08, 0.25, z]], [0.0206, 0.021], 6, 16);
      for (const s of [-1, 1]) tail(k, s > 0 ? 0x5fb04c : 0x4f9f42, [[x * 1.08, 0.245, z], [x * 1.2 + s * 0.015, 0.37, z], [x * 1.6 + s * 0.05 - r * 0.2, 0.52, z + s * 0.01]], [0.0185, 0.0175, 0.004], 18, 12);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; rod(k, [[x * 0.8 + cos(a) * 0.01, -0.02, z + sin(a) * 0.01], [x * 0.8 + cos(a) * 0.02, -0.05, z + sin(a) * 0.02]], 0.0024, 0xe8dcc0, 5, 5); }
    }
    for (const y of [0.13, 0.145]) k.add(new THREE.TorusGeometry(0.07, 0.0065, 8, 36), 0xe05a4a, 0, y, 0, { r: [PI / 2, 0, 0], s: [1.12, 0.78, 1] });
  },
  bitter_green: (k) => bitter(k, 0x6aae44, 0x4a7a30, 1),
  bitter_white: (k) => bitter(k, 0xf4f6e2, 0x8ab060, 1),
  bitter_wild(k) {
    bitter(k, 0x4a8a34, 0x3a6a28, 0.72, [-0.07, 0.03, 0]);
    bitter(k, 0x5a9a3e, 0x3a6a28, 0.62, [0.09, 0.0, 0.14]);
  },
  loofah(k) {
    gourd(k, 0x7fbf58, [[-0.34, 0.075, 0], [-0.1, 0.09, 0], [0.12, 0.085, 0], [0.33, 0.1, 0]], [0.03, 0.09, 0.094, 0.072, 0.034], 0.0, 9);
    for (let i = 0; i < 9; i++) { const a = i * 0.698; const P = [[-0.31, 0.077, 0.052], [-0.17, 0.0855, 0.0885], [0, 0.0885, 0.0945], [0.16, 0.087, 0.079], [0.29, 0.096, 0.047]]; rod(k, P.map(([x, y, r]) => [x, y + cos(a) * (r - 0.0015), sin(a) * (r - 0.0015)]), 0.0036, 0x4f8f3a, 30, 6); }
    ball(k, 0.035, 0x5d9a48, 0.33, 0.1, 0, [0.6, 1, 1]);
    rod(k, [[0.33, 0.1, 0], [0.375, 0.11, 0], [0.4, 0.14, 0]], 0.0115, 0x5d9a48);
    for (let i = 0; i < 5; i++) k.ball(0.03, 0xffd84e, -0.355 + 0.0, 0.075 + cos(i * 1.2566) * 0.034, sin(i * 1.2566) * 0.034, { s: [0.35, 1, 1], seg: 14, seg2: 10 }); // 尾巴的小黃花
    k.ball(0.014, 0xf0a830, -0.37, 0.075, 0, { seg: 12, seg2: 8 });
  },
  // ---------- 🥚 蛋 ----------
  egg: (k) => eggs(k, 0xf6d9b4, 0xfff0dc),
  gold_egg(k) {
    spin(k, eggP(1.1), 0xffcb3a);
    for (const [x, y, z, s, r] of [[0.2, 0.31, 0.02, 0.042, 0.2], [-0.19, 0.36, 0.02, 0.03, -0.3], [-0.2, 0.09, 0.09, 0.024, 0.4]]) slab(k, 0xffef9a, star(s), 0.018, x, y, z, 0.005, { r: [0, 0.12, r] });
    k.ball(0.03, 0xfff3b8, 0.02, 0.29, 0.112, { s: [0.8, 1.35, 0.25], r: [-0.5, 0.15, -0.4], seg: 18, seg2: 12 });
  },
  duck_egg(k) {
    nest(k);
    for (const [x, z, r, c] of [[-0.085, 0.0, 0.2, 0xc4e0dc], [0.085, 0.01, -0.25, 0xd2e8e2], [0, -0.09, 0.05, 0xb8d8d6]]) k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2(eggP(0.72))).getPoints(30).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 32), c, x, 0.045, z, { r: [0.12, 0, r] });
  },
  salt_egg(k) {
    spin(k, eggP(0.86), 0xe6eee6, { p: [-0.1, 0, -0.06] });
    // 對切的一半，蛋黃油亮亮
    const at = { p: [0.1, 0.105, 0.12], r: [-0.42, -0.12, 0] };
    k.ball(0.118, 0xe6eee6, 0, 0, -0.004, { s: [0.9, 1.12, 0.62], seg: 36, seg2: 22, at });
    k.cyl(0.112, 0.112, 0.006, 0xfffdf4, 0, 0, 0.0, { r: [PI / 2, 0, 0], s: [1, 1, 1], seg: 40, at: { ...at } });
    k.ball(0.113, 0xfffdf4, 0, 0, 0.0, { s: [0.92, 1.14, 0.66], seg: 36, seg2: 22, at: { p: [0.1, 0.105, 0.121], r: at.r } });
    k.ball(0.057, 0xff9a2e, 0, -0.012, 0.052, { s: [1, 1, 0.55], seg: 26, seg2: 16, at });
    k.ball(0.013, 0xffd08a, -0.018, 0.008, 0.081, { s: [1.2, 0.8, 0.4], seg: 12, seg2: 8, at });
  },
  // ---------- 🎋 瓜棚來的 ----------
  bitter_seed(k) {
    for (const [x, z, r, y] of [[-0.09, 0.02, 0.3, 0.03], [0.07, -0.04, -0.6, 0.03], [0.02, 0.1, 1.2, 0.03], [-0.02, 0.01, 2.0, 0.075]]) {
      const t = kit();
      cloth(t, 0xe8443c, 40, 16, (u, v) => { const a = -u * TAU; const q = sin(v * PI); const R = 0.066 * (1 + 0.07 * cos(a * 6)) * q; return [cos(a) * R * 1.3, -cos(v * PI) * 0.03, sin(a) * R * 0.9]; });
      k.add(t.geo(), null, 0, 0, 0, { at: { p: [x, y, z], r: [y > 0.05 ? 0.2 : 0, r, 0] } });
      k.ball(0.018, 0xff9a86, x - 0.02, y + 0.024, z - 0.008, { s: [1.3, 0.3, 0.6], r: [0, r, 0], seg: 12, seg2: 8 });
    }
  },
  loofah_sponge(k) {
    const at = { p: [0, 0.1, 0], r: [0, 0.35, 0.12] };
    k.cyl(0.082, 0.082, 0.42, 0xe8cf94, 0, 0, 0, { r: [0, 0, PI / 2], seg: 30, at });
    for (let j = 0; j < 13; j++) for (const s of [1, -1]) { // 交錯的纖維
      const P = Array.from({ length: 13 }, (_, i) => ((q) => [-0.212 + q * 0.424, cos(j * 0.4833 + s * q * 3.2) * (0.088 + 0.004 * sin(q * 20 + j)), sin(j * 0.4833 + s * q * 3.2) * (0.088 + 0.004 * cos(q * 20 + j))])(i / 12));
      k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), 36, 0.0062, 6), j % 2 ? 0xf6e4b4 : 0xdcc080, 0, 0, 0, { at });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(0.021, 0xa8854a, s * 0.206, cos(i * 2.094 + 0.5) * 0.04, sin(i * 2.094 + 0.5) * 0.04, { s: [0.5, 1, 1], seg: 14, seg2: 10, at });
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.083, 0.009, 8, 34), 0xf2dca4, s * 0.21, 0, 0, { r: [0, PI / 2, 0], at });
  },
  bamboo(k) {
    for (const [x, z, h, r, c] of [[-0.075, 0, 0.5, 0.045, 0x86bf5a], [0.04, 0.045, 0.42, 0.041, 0x9acb68], [0.05, -0.05, 0.56, 0.038, 0x78b050]]) {
      const n = 3;
      for (let i = 0; i < n; i++) { const L = h / n; k.add(new THREE.LatheGeometry(V2([[0, 0], [r * 1.08, 0], [r * 1.1, L * 0.03], [r, L * 0.09], [r * 0.985, L * 0.5], [r, L * 0.92], [r * 1.08, L * 0.98], [r * 1.02, L], [0, L]]), 28), c, x, i * L, z); if (i) k.add(new THREE.TorusGeometry(r * 1.05, 0.0035, 6, 28), 0xdcebb4, x, i * L, z, { r: [PI / 2, 0, 0] }); }
      k.cyl(r * 0.96, r * 0.96, 0.004, 0xe8f0c0, x, h + 0.001, z, { seg: 26 }); k.cyl(r * 0.66, r * 0.66, 0.005, 0x8a9a5a, x, h + 0.002, z, { seg: 24 });
    }
    for (const [y, a] of [[0.34, 0.5], [0.37, 1.2], [0.33, 0.0]]) leaf(k, a > 1 ? 0x6ab04a : 0x82c25e, 0.02, 0.17, { p: [0.09, y, 0.05], r: [0.9, a, -0.4] }, 0.25);
  },
  // ---------- 🍢 加工食材 ----------
  fishball: (k) => skewer(k, 0xf8ecd6, 0xffffff),
  fishball_q(k) {
    skewer(k, 0xffe9c4, 0xffffff);
    for (const [x, y, s] of [[0.19, 0.42, 0.04], [-0.17, 0.12, 0.03]]) slab(k, 0xffd84e, star(s), 0.018, x, y, 0.04, 0.005, { r: [0, 0.12, 0.2] });
  },
  dried_shrimp(k) {
    for (const [x, y, z, a, s, r] of [[-0.09, 0.03, 0.04, 0.3, 1, 0], [0.1, 0.03, 0.02, 2.6, 1, 0], [0.0, 0.035, 0.14, 4.2, 0.95, 0], [0.01, 0.08, 0.02, 1.4, 1.05, 0.25], [-0.02, 0.03, -0.1, 5.2, 0.95, 0]]) {
      const t = kit();
      const P = Array.from({ length: 9 }, (_, i) => ((q) => [cos(q) * 0.065 * s, 0, sin(q) * 0.065 * s])(-0.6 + i * 0.5));
      tail(t, 0xf59a62, P, [0.034, 0.036, 0.034, 0.03, 0.026, 0.02, 0.013].map((q) => q * s), 40, 18);
      t.ball(0.034 * s, 0xf59a62, ...P[0], { seg: 20, seg2: 14 });
      for (let i = 1; i < 8; i++) { const w = -0.6 + (i + 0.2) * 0.48; t.add(new THREE.TorusGeometry((0.0365 - i * 0.0022) * s, 0.0028, 6, 24), 0xffd8b0, cos(w) * 0.065 * s, 0, sin(w) * 0.065 * s, { r: [0, -w, 0] }); }
      for (const q of [-1, 0, 1]) t.ball(0.02 * s, 0xe8784a, P[8][0] - 0.012, 0, P[8][2] - 0.018 + q * 0.012, { s: [1.3, 0.3, 0.6], r: [0, q * 0.5 + 0.6, 0], seg: 14, seg2: 8 });
      t.ball(0.007, 0x33201a, P[0][0] + 0.004, 0.027 * s, P[0][2] - 0.012, { seg: 12, seg2: 8 });
      k.add(t.geo(), null, 0, 0, 0, { at: { p: [x, y, z], r: [r, a, 0] } });
    }
  },
  dried_scallop(k) {
    for (const [x, y, z, r, q] of [[-0.09, 0, 0.03, 0.095, 0], [0.1, 0, 0.0, 0.088, 0], [0.01, 0, 0.16, 0.085, 0], [0.0, 0.078, 0.04, 0.09, 0.14]]) {
      const at = { p: [x, y, z], r: [q, x * 6, q] };
      const t = kit();
      cloth(t, 0xeebf78, 110, 8, (u, v) => { const a = -u * TAU; const e = v < 0.15 ? 0.93 + v * 0.47 : v > 0.85 ? 0.93 + (1 - v) * 0.47 : 1; const R = r * e * (1 + 0.022 * cos(a * 26)); return [cos(a) * R, v * 0.075, sin(a) * R]; });
      t.cyl(r * 0.935, r * 0.935, 0.004, 0xf8d79a, 0, 0.0735, 0, { seg: 40 });
      for (const w of [0.3, 0.55, 0.78]) t.add(new THREE.TorusGeometry(r * w, 0.0028, 6, 34), 0xdca45c, 0, 0.0755, 0, { r: [PI / 2, 0, 0] });
      k.add(t.geo(), null, 0, 0, 0, { at });
    }
  },
};
const rod2 = (k, P, r, c, at) => k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), 8, r, 8), c, 0, 0, 0, { at });
const ONP = [[0, 0], [0.05, 0.006], [0.14, 0.06], [0.168, 0.135], [0.14, 0.215], [0.07, 0.265], [0.028, 0.305], [0.016, 0.36], [0.02, 0.385], [0, 0.388]];
const ONION = new THREE.SplineCurve(V2(ONP));
const GC = new THREE.SplineCurve(V2([[0.02, 0.004], [0.1, 0.012], [0.165, 0.07], [0.165, 0.14], [0.1, 0.21], [0.04, 0.26], [0.024, 0.32], [0.028, 0.37], [0.0, 0.374]]));
const garlicR = (v) => { const p = GC.getPoint(v); return [max(0, p.x), p.y]; };
/** 苦瓜：一條一條、一顆一顆圓圓的疙瘩 */
function bitter(k, c, stem, s, o = [0, 0, 0]) {
  const t = kit();
  gourd(t, c, [[-0.27, 0.055, 0], [-0.1, 0.1, 0], [0.1, 0.1, 0], [0.27, 0.07, 0]].map((p) => [...p]), [0.006, 0.075, 0.103, 0.085, 0.03], 0.1, 10);
  tail(t, stem, [[0.262, 0.07, 0], [0.3, 0.08, 0], [0.33, 0.115, 0]], [0.026, 0.012, 0.0105], 14, 10);
  t.add(new THREE.LatheGeometry(V2([[0.001, 0.02], [0.034, -0.012], [0.03, -0.014], [0.001, 0.004]]), 16), stem, 0.262, 0.07, 0, { r: [0, 0, -1.4] });
  k.add(t.geo(), null, 0, 0, 0, { s: [s, s, s], at: { p: o, r: [0, 0, 0.12] } });
}
function eggs(k, a, b) {
  for (const [x, z, r, c, s] of [[-0.09, 0, 0.14, a, 0.95], [0.12, 0.04, -0.22, b, 0.88]]) k.add(new THREE.LatheGeometry(new THREE.SplineCurve(V2(eggP(s))).getPoints(36).map((p) => new THREE.Vector2(max(0, p.x), p.y)), 40), c, x, 0, z, { r: [0, 0, r] });
}
/** 稻草小窩 */
function nest(k) {
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996;
    const y = 0.015 + (i % 5) * 0.022;
    const R = 0.165 + (i % 5) * 0.012;
    const P = Array.from({ length: 6 }, (_, j) => ((w) => [cos(w) * (R + 0.012 * sin(j * 2 + i)), y + 0.012 * sin(j * 1.7 + i * 2), sin(w) * (R + 0.012 * sin(j * 2 + i))])(a + j * 0.28));
    rod(k, P, 0.0085, [0xdcb868, 0xc89a4c, 0xecd08a][i % 3], 14, 6);
  }
  k.cyl(0.17, 0.15, 0.03, 0xb88a44, 0, 0.018, 0, { seg: 30 });
}
/** 一串三顆魚丸 */
function skewer(k, c, d) {
  const at = { p: [0, 0.27, 0], r: [0, 0, -0.55] };
  k.cyl(0.011, 0.011, 0.72, 0xd8b078, 0, -0.03, 0, { seg: 12, at });
  for (const y of [-0.13, 0.03, 0.19]) {
    k.ball(0.087, c, 0, y, 0, { s: [1.02, 0.95, 1.02], seg: 30, seg2: 20, at });
    k.ball(0.02, d, -0.03, y + 0.045, 0.062, { s: [1.3, 0.7, 0.3], r: [-0.5, -0.4, 0.5], seg: 14, seg2: 8, at }); // 亮亮的
  }
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
export const PRODUCE_IDS = Object.keys(M);
export function buildProduce(id) {
  const k = kit();
  M[id](k);
  return k.done(mat);
}
/** 拍照角度 */
export const produceView = (id) => ({ yaw: 0.2, up: ['corn', 'bamboo', 'scallion', 'fishball', 'fishball_q', 'chili'].includes(id) ? 0.14 : ['dried_shrimp', 'dried_scallop', 'bitter_seed', 'potato', 'duck_egg', 'edamame'].includes(id) ? 0.62 : 0.32, zoom: ['scallion', 'bamboo', 'chili', 'loofah', 'cucumber', 'bitter_green', 'bitter_white', 'bitter_wild', 'corn', 'moon_radish', 'edamame', 'fishball', 'fishball_q', 'sweetpotato'].includes(id) ? 1.06 : 1.2 });
