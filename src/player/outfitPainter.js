import * as THREE from 'three';
import { C, F, R, TAU, add, bodyR, grp, lat, line, mix, on, regWear, skin, sp } from './outfitPass.js';
import { DS, surf } from './outfitFlower.js';

/** 🎨 2027/4 月票第 3 套：小畫家套裝（作者 2027/1/2 16:49 看過模擬圖「可以」；原始檔 docs/設計_4月小畫家套裝.js.txt） */
/** 顏料點：很小，切少一點面 */
const dot = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => add(g, new THREE.SphereGeometry(r, 8, 5), m, x, y, z, sx, sy, sz);
const PAINT = [0xff6f61, 0xffc640, 0x5fb878, 0x4f9fe0, 0xa884dc, 0xff9f5a];
/* 貼在身體表面 */
const st = (g, a, y, k, s = 1) => { const q = grp(g, ...on(a, y, k), s); q.rotation.set(-Math.atan2(bodyR(y - .03) - bodyR(y + .03), .06), a, 0, 'YXZ'); return q; };
function painter(g, o) {
  const m = C(o.c1, { roughness: .95, ...DS }), d = C(mix(o.c1, 0, .16)), lt = C(mix(o.c1, 0xffffff, .5));
  // 條紋上衣
  skin(g, C(0xfffaf0), .58, 1.8, 0, TAU, .012); for (const y of [.35, .39, .43, .47, .51, .55]) line(g, Array.from({ length: 41 }, (_, i) => on(i / 40 * TAU, y, .0125)), .0082, C(o.st), 60);
  line(g, Array.from({ length: 31 }, (_, i) => { const a = i / 30 * TAU; return [Math.sin(a) * .262, .588, Math.cos(a) * .256]; }), .015, C(0xfffaf0), 48);
  // 短背心：前面打開，看得到條紋
  surf(g, C(o.vest, { roughness: .95, ...DS }), 50, 9, (u, t) => { const y = .575 - .215 * t, op = .36 + .2 * Math.pow(Math.abs(t - .35), 1.3) + (t > .8 ? (t - .8) * .9 : 0); return on(op + (TAU - 2 * op) * u, y, .024 + .006 * t); });
  const vd = C(mix(o.vest, 0, .16)); for (const s of [-1, 1]) line(g, Array.from({ length: 12 }, (_, i) => { const t = i / 11, op = .36 + .2 * Math.pow(Math.abs(t - .35), 1.3) + (t > .8 ? (t - .8) * .9 : 0); return on(s * op, .575 - .215 * t, .03 + .006 * t); }), .0085, vd, 22); line(g, Array.from({ length: 41 }, (_, i) => { const a = .6 + (TAU - 1.2) * i / 40; return on(a, .36, .031); }), .0085, vd, 60);
  { const q = st(g, .74, .455, .046); const e = surf(q, C(mix(o.vest, 0xffffff, .2), DS), 12, 8, (u, t) => { const x = u * 2 - 1; return [x * .046, .03 - .066 * t + (t > .6 ? .02 * ((t - .6) / .4) * x * x : 0), -.006 * x * x]; }); line(q, [[-.047, .03, 0], [0, .031, .003], [.047, .03, 0]], .005, vd, 8); for (const [x, h, c, rz] of [[-.018, .05, 0, .12], [.016, .06, 3, -.1]]) { const b = grp(q, x, .02, -.006); b.rotation.z = rz; add(b, new THREE.CylinderGeometry(.006, .0065, h, 8), C(0xe9a95e), 0, h * .3, 0); add(b, new THREE.CylinderGeometry(.0085, .0065, .018, 8), C(0xd5dadd), 0, h * .8 + .006, 0); sp(b, .0115, C(PAINT[c], { roughness: .4 }), 0, h * .8 + .026, 0, .9, 1.5, .9); } }
  // 短褲：捲褲管、口袋車線
  surf(g, m, 48, 14, (u, t) => { const a = u * TAU, p = 1.64 + 1.5 * t, k = R + .022 + .042 * Math.min(1, t * 1.6); return [Math.sin(a) * Math.sin(p) * k * 1.02, .36 + Math.cos(p) * k * .87, Math.cos(a) * Math.sin(p) * k]; });
  line(g, [.3, .25, .2, .15, .11].map((y) => { const c = (y - .36) / (.87 * (R + .064)); return [0, y, Math.sqrt(1 - c * c) * (R + .066)]; }), .0045, d, 12);
  for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.168, .168, .12, 28, 1, true), m, s * .156, .118, .02); const c = add(g, new THREE.TorusGeometry(.162, .024, 9, 32), lt, s * .156, .07, .02); c.rotation.x = F; line(g, [[.46, .3], [.56, .262], [.74, .245]].map(([a, y]) => on(s * a, y, .062 - (y - .245) * .5)), .005, lt, 10); }
  // 皮帶＋扣子
  line(g, Array.from({ length: 41 }, (_, i) => on(i / 40 * TAU, .332, .031)), .0165, C(0xb07a4a), 60); { const q = st(g, 0, .332, .05); add(q, new THREE.TorusGeometry(.022, .0062, 6, 4), C(0xf0c25a, { roughness: .35 }), 0, 0, 0, 1.15, .95, 1).rotation.z = Math.PI / 4; }
  // 右邊腰包插畫筆、左邊小調色盤
  { const k = st(g, .72, .27, .058); k.rotation.z = -.08; add(k, new THREE.CapsuleGeometry(.048, .038, 6, 18), C(0xc78f58), 0, -.008, 0, 1.05, .86, .52); add(k, new THREE.CapsuleGeometry(.0095, .082, 4, 8), C(0x9c6a3c), 0, .034, .008).rotation.z = F; sp(k, .0125, C(0xf0c25a), 0, -.004, .026, 1, 1, .5);
    for (const [x, rz, h, c, f] of [[-.03, .2, .1, 0xe9a95e, 1], [.0, -.02, .125, 0xfff3dc, 2], [.03, -.24, .095, 0x8fc4b0, 4]]) { const q = grp(k, x, .03, -.004); q.rotation.z = rz; add(q, new THREE.CylinderGeometry(.007, .0085, h, 9), C(c), 0, h * .36, 0); add(q, new THREE.CylinderGeometry(.0105, .008, .024, 9), C(0xd5dadd, { roughness: .35 }), 0, h * .86 + .01, 0); sp(q, .0155, C(PAINT[f], { roughness: .4 }), 0, h * .86 + .038, 0, .9, 1.5, .9); } }
  { const q = st(g, -.74, .262, .06, .92); q.rotation.z = .2; sp(q, .088, C(0xd9a869), 0, 0, 0, 1.12, .86, .13); sp(q, .082, C(0xe6bd82), 0, 0, .004, 1.1, .84, .13); sp(q, .019, C(0x9a6f3e), .052, -.032, .0105, 1, 1, .25); PAINT.slice(0, 5).forEach((c, i) => { const a = 1.0 + i * .68; sp(q, .0185, C(c, { roughness: .3 }), Math.cos(a) * .062, Math.sin(a) * .046, .014, 1, 1, .5); }); line(q, [[0, .066, 0], [.004, .09, -.006]], .006, C(0xb07a4a), 4); }
  // 領巾：打在前面
  line(g, Array.from({ length: 31 }, (_, i) => { const a = i / 30 * TAU; return [Math.sin(a) * .276, .572 - Math.cos(a) * .012, Math.cos(a) * .27]; }), .02, C(o.bow), 48); for (const s of [-1, 1]) { const e = sp(g, .05, C(o.bow), s * .034, .508, .332, .56, 1, .26); e.rotation.z = s * .42; } sp(g, .0235, C(mix(o.bow, 0, .12)), 0, .552, .302, 1, .9, .7);
  // 褲子和背心沾到一點顏料
  for (const [a, y, k, s, c] of [[.28, .2, .072, .62, 3], [-.3, .165, .08, .7, 1], [1.25, .2, .072, .7, 0], [-1.3, .18, .078, .75, 2], [2.2, .23, .066, .7, 5], [-2.4, .2, .072, .7, 4], [2.5, .46, .032, .7, 3], [-2.6, .42, .034, .62, 0], [-.95, .5, .03, .5, 1]]) { let K = R + .064; for (let n = 0; n < 4; n++) K = R + .022 + .042 * Math.min(1, ((Math.acos(Math.max(-1, (y - .36) / (.87 * K))) - 1.64) / 1.5) * 1.6); const cs = (y - .36) / (.87 * K), rr = Math.sqrt(1 - cs * cs) * K + .002; let q; if (y < .32) { q = grp(g, Math.sin(a) * rr * 1.02, y, Math.cos(a) * rr, s); q.rotation.set(Math.atan2(-cs * .87, Math.sqrt(1 - cs * cs)), a, 0, 'YXZ'); } else q = st(g, a, y, k, s); const mm = C(PAINT[c], { roughness: .35 }); dot(q, .036, mm, 0, 0, 0, 1, .95, .16); for (const [b, r, z] of [[.5, .024, .62], [1.9, .026, .5], [3.3, .025, .66], [4.5, .026, .48], [5.6, .028, .4]]) dot(q, .034, mm, Math.cos(b) * r, Math.sin(b) * r, 0, z, z, .15); dot(q, .0105, mm, .066, .03, 0, 1, 1, .4); }
}
/** 短袖：跟外套同色、從肩膀垂下來，袖口捲出一小圈條紋，手掌露在外面（作者 1/2 20:51「袖子好像特別低跟明顯」） */
const arm = (g, o) => {
  lat(g, [[0.084, 0.03], [0.087, 0.045], [0.084, 0.08], [0.071, 0.12], [0.044, 0.15], [0, 0.162]], C(o.vest, { roughness: 0.95, ...DS }), 1);
  lat(g, [[0.083, 0.0], [0.0915, 0.003], [0.0925, 0.016], [0.0915, 0.031], [0.083, 0.035]], C(0xfffaf0, DS), 1);
  add(g, new THREE.TorusGeometry(0.0925, 0.0036, 6, 24), C(o.st), 0, 0.0165, 0).rotation.x = F;
};
regWear('painter', painter, [
  { c1: 0x7f9fc8, st: 0x5b7fae, vest: 0xf2d9a8, bow: 0xf08a5c },
  { c1: 0xc9a06c, st: 0x7fae8a, vest: 0x8fb98c, bow: 0xffcf5a },
  { c1: 0x6f7f9a, st: 0xe08a5a, vest: 0xf5c65c, bow: 0x5f9fd8 } ], arm);
