import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { petal, profile } from '../scene/petal.js';
import { markShared } from './furniture.js';

/**
 * 💐 5/1 花店家具（作者 2027/1/2 看過模擬圖「可以」；原始檔 docs/設計_5月家具.js.txt；買了永久）
 *   flo_shelf 花店木架、flo_bucket 花束桶、flo_vase 康乃馨花瓶（都能澆水）、flo_can 澆水壺（點一下澆水，旁邊的花晃一晃、開出小花）
 *   月票：flo_chair 花瓣搖椅（坐著會搖）、flo_lamp 押花小夜燈（可以開關）
 *   ⚡ 先用小零件拼，再整件合成一塊（顏色寫在頂點）；形狀只算一次，擺很多個共用
 */
const { PI } = Math;
const TAU = PI * 2;
const mat = (c, o) => ({ c, ...o }); // 只記顏色；t＝另外放哪一塊（glass 玻璃、glow 燈泡）
const v3 = (p) => new THREE.Vector3(...p);
const put = (g, geo, m, x = 0, y = 0, z = 0, r, s) => {
  const o = new THREE.Mesh(geo);
  o.userData.m = typeof m === 'number' ? { c: m } : m;
  o.position.set(x, y, z);
  if (r) o.rotation.set(...r);
  if (s) o.scale.set(...s);
  g.add(o);
  return o;
};
/** 球：越小的切越少面 */
const ball = (g, r, m, x, y, z, s, rot) => put(g, new THREE.SphereGeometry(r, ...(r < 0.022 ? [4, 3] : r < 0.042 ? [5, 4] : r < 0.06 ? [7, 5] : r < 0.13 ? [14, 9] : [20, 13])), m, x, y, z, rot, s);
const cyl = (g, a, b, h, m, x, y, z, rot, n = Math.max(a, b) < 0.03 ? 6 : Math.max(a, b) < 0.1 ? 14 : 24) => put(g, new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, rot);
const tube = (g, pts, r, m, n = 30) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3)), Math.min(n, r < 0.012 ? 4 : 20), r, r < 0.012 ? 3 : 7), m);
const W = 0xd9ad74, W2 = 0xb98a54, CR = 0xfff6ea, LF = 0x7fb069, LF2 = 0x5f9455;
const mixc = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const box = (g, w, h, d, m, x, y, z, r) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, r);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const k = new THREE.Group(); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.scale.setScalar(s); g.add(k); return k; };
/* 花（朝 +y） */
const carn = (g, c, s = 1) => { const l = mixc(c, 0xffffff, .35); for (const [r, y, n, q, col] of [[.05, 0, 9, .028, c], [.033, .02, 7, .025, l], [0, .036, 1, .026, c]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + y * 30; ball(g, q * s, col, Math.cos(a) * r * s, y * s, Math.sin(a) * r * s, [1, .75, 1]); } };
const daisy = (g, c = 0xffffff, s = 1) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ball(g, .032 * s, c, Math.cos(a) * .043 * s, 0, Math.sin(a) * .043 * s, [1, .25, .55], [0, -a, 0]); } ball(g, .024 * s, 0xffc94a, 0, .008 * s, 0, [1, .6, 1]); };
const tul = (g, c, s = 1) => { ball(g, .036 * s, c, 0, .025 * s, 0, [1, 1.3, 1]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ball(g, .027 * s, mixc(c, 0xffffff, .28), Math.cos(a) * .019 * s, .038 * s, Math.sin(a) * .019 * s, [.85, 1.6, .85]); } };
const sun = (g, s = 1) => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ball(g, .04 * s, i % 2 ? 0xffb52e : 0xffd250, Math.cos(a) * .065 * s, 0, Math.sin(a) * .065 * s, [1, .2, .45], [0, -a, 0]); } ball(g, .045 * s, 0x8a5a34, 0, .01 * s, 0, [1, .45, 1]); };
const lav = (g, c, s = 1) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + i; ball(g, (.018 - i * .0016) * s, c, Math.cos(a) * .014 * s, (i * .024 - .03) * s, Math.sin(a) * .014 * s); } };
const FL = { c: carn, d: daisy, t: tul, l: lav, s: (g, c, s) => sun(g, s) };
/* 一支花：從底下長到頂，往外歪 */
const stem = (g, t, c, ax, az, h, s = 1, r0 = .25) => { const x = ax * h, z = az * h; tube(g, [[x * r0, 0, z * r0], [x * .6, h * .55, z * .6], [x, h, z]], .007 * s, LF2, 10); const k = at(g, x, h, z, az * .9, 0, -ax * .9); FL[t](k, c, s); if (t !== 'l') ball(g, .05 * s, LF, x * .62 + .03, h * .55, z * .62, [1, .2, .45], [0, 0, .7]); };

/* 🌸 花瓣搖椅（月票 80）：木頭搖椅＋五瓣小花椅背（第一版像蓮花座，作者 1/2 說像宗教 → 重畫） */
function chair() {
  const g = new THREE.Group(), PK = 0xf7b3c0, PL = 0xfcd3d9;
  for (const s of [-1, 1]) { tube(g, [[s * .36, .16, .5], [s * .36, .055, .28], [s * .36, .03, 0], [s * .36, .06, -.32], [s * .36, .17, -.58]], .032, W, 30); for (const z of [.5, -.58]) ball(g, .034, W, s * .36, z > 0 ? .16 : .17, z); // 搖腳
    tube(g, [[s * .36, .05, .25], [s * .36, .35, .24], [s * .37, .6, .24]], .027, W, 12); tube(g, [[s * .36, .05, -.24], [s * .36, .4, -.27], [s * .35, .8, -.37], [s * .33, .98, -.44]], .028, W, 16); ball(g, .042, W, s * .33, 1.0, -.445); // 前腳、後柱
    tube(g, [[s * .37, .615, .3], [s * .385, .63, .1], [s * .36, .62, -.3]], .032, 0xe7c692, 14); ball(g, .034, 0xe7c692, s * .37, .615, .3); // 扶手
    for (const z of [.1, -.06]) cyl(g, .015, .015, .24, W2, s * .37, .5, z); }
  for (const [y, z] of [[.17, .245], [.17, -.25], [.34, .24]]) cyl(g, .021, .021, .7, W2, 0, y, z, [0, 0, PI / 2]); cyl(g, .025, .025, .66, W, 0, .95, -.43, [0, 0, PI / 2]);
  box(g, .72, .045, .58, W, 0, .365, 0);
  // 圓胖坐墊＋車線＋荷葉邊
  ball(g, .34, CR, 0, .43, .01, [1.0, .25, .84]); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; ball(g, .046, PL, Math.cos(a) * .325, .405, .01 + Math.sin(a) * .272, [1, .55, 1]); } ball(g, .024, PK, 0, .516, .01, [1, .4, 1]);
  // 椅背：五瓣圓圓的小花抱墊，中間是奶油黃的笑臉
  const k = at(g, 0, .77, -.335, -.14); for (let i = 0; i < 5; i++) { const a = PI / 2 + i / 5 * TAU; ball(k, .165, i % 2 ? PK : PK, Math.cos(a) * .178, Math.sin(a) * .178, 0, [1, 1, .42]); ball(k, .1, PL, Math.cos(a) * .19, Math.sin(a) * .19, .038, [1, 1, .4]); }
  cyl(k, .118, .118, .07, 0xffe09a, 0, 0, .04, [PI / 2, 0, 0]); ball(k, .118, 0xffe09a, 0, 0, .075, [1, 1, .28]); for (const s of [-1, 1]) { ball(k, .0125, 0x5a3a2c, s * .042, .012, .105, [1, 1.15, .5]); ball(k, .018, 0xf5a3b4, s * .07, -.018, .097, [1.2, .7, .4]); } put(k, new THREE.TorusGeometry(.016, .0042, 6, 12, PI), 0x5a3a2c, 0, -.008, .109, [0, 0, PI]);
  // 扶手上搭一條小毯子
  for (let i = 0; i < 4; i++) { const c = [PL, CR][i % 2]; box(g, .012, .3, .055, c, .418, .49, .11 - i * .055); box(g, .075, .012, .055, c, .382, .655, .11 - i * .055); cyl(g, .008, .012, .04, CR, .418, .325, .11 - i * .055, null, 8); }
  return g;
}
/* 🌼 押花小夜燈（月票 80） */
function lamp() {
  const g = new THREE.Group(), gl = mat(0xfff4d6, { t: 'glass' });
  cyl(g, .19, .215, .06, W, 0, .03, 0); cyl(g, .175, .19, .03, CR, 0, .075, 0); put(g, new THREE.TorusGeometry(.192, .012, 8, 40), W2, 0, .06, 0, [PI / 2, 0, 0]);
  ball(g, .07, mat(0xffe2a0, { t: 'glow' }), 0, .24, 0, [1, 1.35, 1]); cyl(g, .03, .04, .1, 0xe8b85a, 0, .13, 0);
  const prs = (a, y, t, c, s = 1) => { const k = at(g, Math.sin(a) * .168, y, Math.cos(a) * .168, PI / 2, 0, 0); k.rotation.set(PI / 2, 0, -a, 'YXZ'); k.rotation.set(0, a, 0); const q = at(k, 0, 0, 0, PI / 2); q.scale.set(s, s * .35, s); FL[t](q, c, 1); };
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .1, t = 'dctdcd'[i], c = [0xffffff, 0xf28aa0, 0xffb36b, 0xc3aee6, 0xffdf8a, 0xfbd0d8][i], y = .34 + (i % 2) * .065; tube(g, [[Math.sin(a + .1) * .168, .12, Math.cos(a + .1) * .168], [Math.sin(a + .06) * .17, .23, Math.cos(a + .06) * .17], [Math.sin(a) * .168, y, Math.cos(a) * .168]], .0048, LF2, 10); for (const [dy, s] of [[.19, 1], [.25, -1]]) { const b = a + .06 + s * .13; const k = at(g, Math.sin(b) * .17, dy, Math.cos(b) * .17, 0, b); ball(k, .032, LF, 0, 0, 0, [1, .5, .14], [0, 0, s * .6]); } prs(a, y, t, c, t === 'c' ? .85 : .95); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4; ball(g, .008, i % 2 ? 0xffc94a : 0xf5a3b4, Math.sin(a) * .17, .14 + ((i * 7) % 14) / 14 * .28, Math.cos(a) * .17); }
  cyl(g, .182, .182, .39, gl, 0, .285, 0); cyl(g, .19, .19, .025, W, 0, .487, 0); put(g, new THREE.SphereGeometry(.18, 28, 12, 0, TAU, 0, PI / 2), CR, 0, .497, 0, null, [1, .5, 1]);
  tube(g, [[-.178, .5, 0], [-.165, .66, 0], [-.1, .765, 0], [0, .8, 0], [.1, .765, 0], [.165, .66, 0], [.178, .5, 0]], .0125, W2, 30); const t = at(g, 0, .575, 0); { // 小玫瑰花苞：圓邊花瓣一圈一圈捲起來（不要尖瓣，會像蓮花）
    cyl(t, .012, .014, .05, LF2, 0, .02, 0); const q = at(t, 0, .04, 0, .22, 0, 0, 1.15);
    const lay = (n, off, H, pts, W, fl, c1, c2, c3) => { const R = profile(pts); for (let i = 0; i < n; i++) put(q, petal({ a0: i / n * TAU + off, W, H, R, out: .003 * (i % 2), tip: .16, pw: 3.4, flare: fl, c: [c1, c2, c3], U: 8, V: 8 }), mat(null)); };
    ball(q, .024, 0xd9607c, 0, .078, 0, [1, 1.1, 1]);
    lay(2, .2, .104, [[.012, 0], [.03, .03], [.03, .07], [.017, .11]], 1.75, .003, 0xd9607c, 0xe26a86, 0xf08ba0);
    lay(3, .9, .098, [[.014, 0], [.044, .025], [.05, .06], [.038, .1]], 1.3, .01, 0xe0708a, 0xee8499, 0xf8aab8);
    lay(4, .3, .084, [[.016, 0], [.054, .018], [.066, .048], [.06, .09]], 1.0, .017, 0xe98098, 0xf598a9, 0xfcc4cd);
    ball(q, .034, LF2, 0, .0, 0, [1, .42, 1]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; ball(q, .026, LF, Math.sin(a) * .038, .006, Math.cos(a) * .038, [.55, .22, 1.1], [-.25, a, 0]); }
    for (const e of [-1, 1]) ball(t, .046, e > 0 ? LF : 0x94c47c, e * .07, .016, .014, [1, .24, .6], [0, e * -.3, e * .16]); }
  for (const s of [-1, 1]) ball(g, .045, 0xe9788f, s * .045, .49, .196, [1.1, .75, .4], [0, 0, s * .3]); ball(g, .018, 0xc95a72, 0, .488, .21);
  return g;
}
const pot = (g, x, y, z, c, t, fc, s = 1) => { const k = at(g, x, y, z, 0, x * 2, 0, s); cyl(k, .085, .062, .13, c, 0, .065, 0); cyl(k, .095, .095, .035, mixc(c, 0xffffff, .25), 0, .135, 0); cyl(k, .08, .08, .01, 0x7a5238, 0, .15, 0); const q = at(k, 0, .145, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; stem(q, t, Array.isArray(fc) ? fc[i % fc.length] : fc, Math.cos(a) * .42, Math.sin(a) * .42, .15 + (i % 2) * .05, .95); ball(q, .05, i % 2 ? LF : LF2, Math.cos(a) * .05, .025, Math.sin(a) * .05, [1, .6, 1]); } };
/* 🪵 花店木架（150） */
function shelf() {
  const g = new THREE.Group(), D = [[.24, .56], [.62, .42], [1.0, .28]];
  for (const s of [-1, 1]) { box(g, .055, 1.5, .055, W, s * .62, .74, -.3, [0, 0, 0]); tube(g, [[s * .62, .03, .36], [s * .62, .62, .13], [s * .62, 1.2, -.24]], .03, W, 12); }
  D.forEach(([y, d], i) => { box(g, 1.3, .045, d, CR, 0, y, -.3 + d / 2); box(g, 1.34, .085, .035, W, 0, y + .035, -.3 + d + .01); for (let q = 0; q < 5; q++) box(g, .006, .003, d * .96, 0xe6d6bb, -.52 + q * .26, y + .024, -.3 + d / 2); });
  box(g, 1.3, 1.0, .025, mixc(W, 0xffffff, .28), 0, .74, -.325); for (let q = -2; q <= 2; q++) box(g, .008, 1.0, .005, W2, q * .22, .74, -.31);
  // 條紋小遮棚
  for (let i = 0; i < 9; i++) { const x = -.64 + i * .16, c = i % 2 ? CR : 0xf5a3b4; box(g, .16, .024, .4, c, x, 1.53, -.14, [.42, 0, 0]); put(g, new THREE.CylinderGeometry(.08, .08, .02, 18, 1, false, -PI / 2, PI), c, x, 1.445, .045, [PI / 2, 0, 0]); } cyl(g, .025, .025, 1.48, W2, 0, 1.615, -.325, [0, 0, PI / 2]);
  // 花
  pot(g, -.44, .265, .06, 0xdb946d, 't', [0xf28aa0, 0xffdf8a], 1.15); pot(g, 0, .265, .09, 0xfff3e2, 'c', [0xe9788f, 0xfcd0d6], 1.15); pot(g, .44, .265, .06, 0x9dbb8c, 'd', 0xffffff, 1.15);
  pot(g, -.42, .645, -.06, 0xa9c8e6, 'l', [0xa990de, 0xc3aee6], 1.1); pot(g, .02, .645, -.05, 0xdb946d, 'd', [0xffffff, 0xfbd0d8], 1.1); pot(g, .44, .645, -.06, 0xfff3e2, 't', [0xffb36b, 0xffdf8a], 1.1);
  pot(g, -.4, 1.025, -.16, 0xf5b9c4, 'c', [0xffe2a0, 0xffffff]); pot(g, .42, 1.025, -.16, 0xfff3e2, 's', 0);
  cyl(g, .06, .05, .12, 0xcfd9dc, 0, 1.085, -.16); for (const s of [-1, 1]) tube(g, [[s * .05, 1.1, -.16], [s * .03, 1.2, -.16]], .008, W2, 4); cyl(g, .05, .05, .03, 0xf5a3b4, .15, 1.04, -.14, [PI / 2, 0, 0]);
  { const k = at(g, .0, .045, .395, -.18); box(k, .36, .2, .025, 0x5d7a5a, 0, .13, 0); box(k, .4, .03, .035, W, 0, .235, 0); box(k, .4, .03, .035, W, 0, .025, 0); for (const s of [-1, 1]) box(k, .03, .24, .035, W, s * .185, .13, 0); const q = at(k, 0, .13, .02, PI / 2); daisy(q, 0xffffff, 1.1); for (const s of [-1, 1]) { ball(k, .02, 0xffdf8a, s * .1, .13, .014, [1, 1, .3]); } }
  return g;
}
/* 💐 花束桶（60） */
function bucket() {
  const g = new THREE.Group(), T = mat(0xbfd3d0, { roughness: .35, metalness: .25 });
  put(g, new THREE.LatheGeometry([[0, 0], [.15, 0], [.158, .02], [.215, .38], [.222, .385], [.2, .385], [.19, .33], [0, .33]].map((p) => new THREE.Vector2(...p)), 36), T); for (const [y, r] of [[.1, .17], [.3, .203], [.385, .218]]) put(g, new THREE.TorusGeometry(r, .009, 7, 40), 0xa9c0bd, 0, y, 0, [PI / 2, 0, 0]);
  for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(.05, .011, 7, 18), W2, s * .225, .29, 0, [0, 0, 0]);
  { const k = at(g, 0, .2, .187, -.15); box(k, .17, .11, .008, CR, 0, 0, .006); const q = at(k, 0, 0, .014, PI / 2); carn(q, 0xe9788f, .62); }
  const P = [['c', 0xe9788f], ['d', 0xffffff], ['t', 0xffb36b], ['c', 0xfcd0d6], ['l', 0xa990de], ['d', 0xfbd0d8], ['t', 0xffdf8a], ['c', 0xffe2a0], ['s', 0], ['l', 0xc3aee6], ['d', 0xffffff], ['c', 0xf28aa0], ['t', 0xf28aa0], ['c', 0xffffff], ['d', 0xffffff], ['t', 0xffdf8a]];
  const k = at(g, 0, .3, 0); P.forEach(([t, c], i) => { const a = i * 2.4, r = Math.sqrt((i + .4) / 16); stem(k, t, c, Math.cos(a) * r * .72, Math.sin(a) * r * .72, .44 - r * .13 + (t === 'l' ? .09 : 0), 1.35, .6); }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; ball(k, .085, i % 2 ? LF : LF2, Math.cos(a) * .17, .1, Math.sin(a) * .17, [.4, 1.1, .2], [0, -a + PI / 2, 0]); }
  return g;
}
/* 🌹 康乃馨花瓶（50） */
function vase() {
  const g = new THREE.Group(); put(g, new THREE.LatheGeometry(new THREE.SplineCurve([[.06, 0], [.1, .03], [.125, .1], [.1, .18], [.055, .235], [.05, .265], [.072, .29]].map((p) => new THREE.Vector2(...p))).getPoints(30), 36), mat(0xfff8ee, { roughness: .25, side: 2 })); cyl(g, .06, .06, .01, 0xfff8ee, 0, .005, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ball(g, .012, i % 2 ? 0xf5a3b4 : 0xffdf8a, Math.sin(a) * .116, .06, Math.cos(a) * .116, [1, 1, .6]); }
  for (const s of [-1, 1]) { ball(g, .0105, 0x5a3a2c, s * .032, .138, .113, [1, 1.1, .6]); ball(g, .013, 0xf5a3b4, s * .056, .118, .108, [1.2, .7, .4]); } put(g, new THREE.TorusGeometry(.0115, .0032, 6, 12, PI), 0x5a3a2c, 0, .127, .1215, [0, 0, PI]);
  put(g, new THREE.TorusGeometry(.055, .01, 7, 26), 0xe9788f, 0, .242, 0, [PI / 2, 0, 0]); for (const s of [-1, 1]) ball(g, .03, 0xe9788f, s * .032, .242, .06, [1.1, .75, .45], [0, 0, s * .3]); ball(g, .013, 0xc95a72, 0, .242, .07);
  const k = at(g, 0, .25, 0); stem(k, 'c', 0xe9667f, .0, .18, .36, 1.75, .1); stem(k, 'c', 0xf7a3b4, -.42, .05, .3, 1.6, .1); stem(k, 'c', 0xfcd0d6, .42, .08, .29, 1.6, .1); stem(k, 'd', 0xffffff, .2, .5, .22, 1.1, .1); stem(k, 'd', 0xffffff, -.25, .45, .2, 1.0, .1); stem(k, 'l', 0xfffdf8, .2, -.35, .38, .9, .1); stem(k, 'l', 0xfffdf8, -.25, -.3, .37, .9, .1);
  for (const [a, l] of [[.5, .11], [2.4, .12], [3.8, .11], [5.5, .12]]) ball(k, l, LF, Math.cos(a) * .09, .09, Math.sin(a) * .09, [.9, .14, .36], [0, -a, .75]);
  return g;
}
/* 🚿 澆水壺（40） */
function can() {
  const g = new THREE.Group(), T = mat(0x9dc3b2, { roughness: .35 }), L = 0xfff3dc; put(g, new THREE.LatheGeometry([[0, 0], [.14, 0], [.15, .015], [.135, .24], [.14, .25], [.13, .255]].map((p) => new THREE.Vector2(...p)), 36), T); put(g, new THREE.SphereGeometry(.132, 28, 10, -PI / 2, PI, 0, PI / 2), T, 0, .25, 0, [0, PI / 2, 0], [1, .55, 1]); for (const [y, r] of [[.03, .149], [.25, .137]]) put(g, new THREE.TorusGeometry(r, .0095, 7, 40), L, 0, y, 0, [PI / 2, 0, 0]);
  tube(g, [[.12, .07, 0], [.2, .12, 0], [.27, .25, 0], [.33, .33, 0]], .024, T, 20); { const k = at(g, .335, .335, 0, 0, 0, -.85); cyl(k, .062, .026, .06, T, 0, .03, 0); ball(k, .06, L, 0, .058, 0, [1, .35, 1]); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i < 6 ? .036 : 0; ball(k, .0055, 0x6f9788, Math.cos(a) * r, .078 - r * .15, Math.sin(a) * r); } }
  tube(g, [[-.13, .215, 0], [-.24, .24, 0], [-.27, .15, 0], [-.2, .06, 0], [-.135, .06, 0]], .016, W, 24); tube(g, [[-.07, .29, 0], [-.05, .4, 0], [.06, .4, 0], [.1, .27, 0]], .015, W, 24);
  { const k = at(g, 0, .135, .142, PI / 2 - .05); daisy(k, 0xffffff, 1.35); for (const s of [-1, 1]) { ball(k, .035, LF, s * .085, 0, .02, [1, .2, .5], [0, s * .5, 0]); } } for (const s of [-1, 1]) { const k = at(g, Math.sin(s * .95) * .143, .1, Math.cos(s * .95) * .143, PI / 2 - .05, 0, 0); k.rotation.set(0, s * .95, 0); const q = at(k, 0, 0, 0, PI / 2); tul(q, 0xf28aa0, .5); }
  return g;
}

/** 澆出來的小花（半徑 1 的一圈，用的時候縮放）、水滴 */
function sprout() {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3;
    const k = at(g, Math.sin(a), 0, Math.cos(a));
    k.scale.set(4, 1, 4); // 外面會縮小成半徑那麼大，先放大補回來
    cyl(k, 0.006, 0.006, 0.09, LF2, 0, 0.045, 0);
    ball(k, 0.026, LF, 0.022, 0.03, 0, [1, 0.25, 0.5], [0, 0, 0.5]);
    (i % 2 ? daisy : tul)(at(k, 0, 0.09, 0, 0.3), [0xf28aa0, 0xffffff, 0xffb36b, 0xfbd0d8, 0xffdf8a, 0xffffff, 0xc3aee6][i], 0.75);
  }
  return g;
}
function drops() {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) ball(g, 0.012, 0xa9def5, 0.46 + (i % 3) * 0.025, 0.1 + i * 0.045, ((i * 2) % 3) * 0.025 - 0.025, [0.8, 1.5, 0.8]);
  return g;
}
const PART = { flo_chair: chair, flo_lamp: lamp, flo_shelf: shelf, flo_bucket: bucket, flo_vase: vase, flo_can: can, sprout, drops };

const GEO = {};
/** 拼好的零件 → 每一塊（一般、玻璃、燈泡）一個共用形狀 */
function baked(id) {
  if (GEO[id]) return GEO[id];
  const g = PART[id]();
  g.updateMatrixWorld(true);
  const ks = {};
  g.traverse((o) => {
    if (!o.isMesh) return;
    const { c, t = 'body' } = o.userData.m ?? {};
    o.geometry.applyMatrix4(o.matrixWorld);
    (ks[t] ??= kit()).add(o.geometry, c ?? null);
  });
  GEO[id] = Object.fromEntries(Object.entries(ks).map(([t, k]) => [t, k.geo()]));
  markShared(...Object.values(GEO[id]));
  return GEO[id];
}
const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, ...o });
const mesh = (g, geo, m) => {
  const e = new THREE.Mesh(geo, m);
  g.add(e);
  return e;
};

/** 🌸 澆水壺澆到：花旁邊冒出幾朵小花，慢慢縮回去 */
const SPROUT = { flo_bucket: [0.27, 0.02], flo_vase: [0.16, 0.01], flo_shelf: [0.6, 0.02] };
function sprouts(g, id) {
  const [r, y] = SPROUT[id];
  const e = mesh(g, baked('sprout').body, vmat());
  e.visible = false;
  e.position.y = y;
  let left = 0;
  g.userData.bloom = () => ((left = 14), (e.visible = true));
  g.userData.tick = (dt) => {
    if (left <= 0) return;
    left = Math.max(0, left - dt);
    const k = Math.min(1, (14 - left) * 1.6, left / 1.5);
    e.scale.set(r, Math.max(0.001, k), r);
    if (!left) e.visible = false;
  };
}
/** 🚿 澆水壺：往右歪、水滴一直落下來 */
function pour(g, body) {
  const d = mesh(g, baked('drops').body, vmat({ roughness: 0.15, transparent: true, opacity: 0.85 }));
  d.visible = false;
  let t = 0;
  g.userData.pop = () => t <= 0 && ((t = 2.6), true);
  g.userData.tick = (dt) => {
    if (t <= 0) return;
    t = Math.max(0, t - dt);
    const k = Math.min(1, (2.6 - t) * 3, t * 3);
    body.rotation.z = -0.62 * k;
    body.position.y = 0.2 * k;
    d.visible = k > 0.9;
    d.position.y = 0.06 - ((t * 1.9) % 0.11);
  };
}

const IDS = new Set(['flo_chair', 'flo_lamp', 'flo_shelf', 'flo_bucket', 'flo_vase', 'flo_can']);
export function buildFlowerFurn(id, g) {
  if (!IDS.has(id)) return false;
  const p = baked(id);
  const body = mesh(g, p.body, vmat());
  if (p.glow) mesh(g, p.glow, vmat({ emissive: 0xffcf85, emissiveIntensity: 1.1 }));
  if (p.glass) mesh(g, p.glass, new THREE.MeshStandardMaterial({ color: 0xfff4d6, transparent: true, opacity: 0.36, roughness: 0.1, emissive: 0xffd58a, emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false })).renderOrder = 1;
  if (SPROUT[id]) sprouts(g, id);
  if (id === 'flo_shelf') for (const e of g.children) e.position.x = 0.4; // 兩格寬：放在兩格中間
  if (id === 'flo_can') pour(g, body);
  return true;
}
