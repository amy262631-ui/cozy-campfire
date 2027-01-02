import * as THREE from 'three';
import { C, F, R, TAU, add, bodyR, bow, grp, lat, line, mix, on, regWear, skin, sleeve, sp } from './outfitPass.js';

/**
 * 💐 5 月花店造型（作者 2027/1/2 看過模擬圖都「可以」；原始檔 docs/設計_5月*.js.txt）
 *   一般：花店圍裙裝 florist、會長大的盆栽帽 pot（第幾色＝長到哪：0 種子、1 發芽、2 長葉、3 花苞、4～6 開花；規則 game/potHat.js）、手提花籃 fbasket
 *   月票：花束洋裝 bouquet、花匠吊帶褲 gardener、康乃馨緞帶夾 ribClip
 */
const LEAF = 0x7fb069, LEAF2 = 0x5f9455;
/** 小花的花瓣：很小，切少一點面（一件衣服有二十幾朵） */
const dot = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => add(g, new THREE.SphereGeometry(r, 6, 4), m, x, y, z, sx, sy, sz);
/** 康乃馨（朝 +z 或 +y） */
function carn(g, x, y, z, s, c, up) {
  const k = grp(g, x, y, z, s); if (!up) k.rotation.x = F;
  const l = mix(c, 0xffffff, .35);
  for (const [r, yy, n, q, col] of [[.05, 0, 9, .027, c], [.033, .02, 7, .025, l], [.0, .036, 1, .026, c]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + yy * 30; const e = (s > 1.2 ? sp : dot)(k, q, C(col), Math.cos(a) * r, yy, Math.sin(a) * r, 1, .72, 1); e.rotation.set(Math.sin(a) * .6, 0, -Math.cos(a) * .6); }
  return k;
}
/* 花店圍裙裝 */
function florist(g, o) {
  const cr = C(0xfffaf0, { roughness: .95 }), m = C(o.c1, { roughness: .9 }), d = C(mix(o.c1, 0, .14)), w = C(0xfffdf8);
  skin(g, cr, .6, 1.8, 0, TAU, .014); // 上衣
  for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) line(g, [.56, .5, .44, .38].map((y) => on(i * .3, y, .016)), .0035, C(0xeaddc6));
  // 裙子（上衣同色）＋圍裙蓋住前面三分之二
  const sk = (k, c, y1, n, amp, p0 = 0, pl = TAU, top = .33) => {
    const geo = new THREE.BufferGeometry(), P = [], I = [], V = 7, U = Math.round(90 * pl / TAU);
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = p0 + pl * i / U, t = j / V, y = top + (y1 - top) * t, r = bodyR(top) + k + (.425 - bodyR(top)) * t ** .85 + Math.cos(a * n) * amp * t; P.push(Math.sin(a) * r, y, Math.cos(a) * r / 1.02); }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const e = j * (U + 1) + i; I.push(e, e + U + 1, e + 1, e + 1, e + U + 1, e + U + 2); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); return add(g, geo, c); };
  sk(.014, C(o.sk, { side: THREE.DoubleSide }), .112, 20, .012);
  sk(.03, C(o.c1, { side: THREE.DoubleSide }), .135, 14, .005, -2.1, 4.2);
  const edge = (y, a0, k, r, c, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = -a0 + 2 * a0 * i / n, rr = .425 + k + Math.cos(a * 14) * .005; pts.push([Math.sin(a) * rr, y, Math.cos(a) * rr / 1.02]); } line(g, pts, r, C(c), n * 2); };
  for (let i = 0; i < 27; i++) { const a = -2.08 + 4.16 * i / 26; const e = sp(g, .034, w, Math.sin(a) * .458, .135, Math.cos(a) * .449, 1, .85, .42); e.rotation.y = a; } // 荷葉邊
  edge(.153, 2.08, .032, .009, mix(o.c1, 0, .14), 40);
  // 胸前圍兜＋肩帶
  const bib = new THREE.BufferGeometry(), P = [], I = [], U = 16, V = 8;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const y = .325 + .185 * j / V, hw = .66 - .1 * j / V; P.push(...on(-hw + 2 * hw * i / U, y, .028)); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const e = j * (U + 1) + i; I.push(e, e + 1, e + U + 1, e + 1, e + U + 2, e + U + 1); }
  bib.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bib.setIndex(I); bib.computeVertexNormals(); add(g, bib, C(o.c1, { side: THREE.DoubleSide }));
  line(g, Array.from({ length: 15 }, (_, i) => on(-.56 + 1.12 * i / 14, .508, .032)), .012, w, 30);
  for (const s of [-1, 1]) {
    line(g, [on(s * .5, .5, .034), on(s * .52, .56, .03), [s * .175, .612, .03], [s * .16, .6, -.11], on(Math.PI - s * .35, .5, .03), on(Math.PI + s * .1, .36, .032)], .0185, m, 30);
    const [x, y, z] = on(s * .5, .488, .042); sp(g, .018, C(0xe8b85a, { roughness: .35 }), x, y, z, 1, 1, .5);
  }
  // 腰帶＋背後大蝴蝶結
  const belt = []; for (let i = 0; i <= 40; i++) belt.push(on(i / 40 * TAU, .33, .034)); line(g, belt, .02, d, 60);
  const bb = bow(g, 0, .335, -.39, 2.1, o.bow); bb.rotation.y = Math.PI;
  // 兩個大口袋：左邊插花、右邊插剪刀
  for (const s of [-1, 1]) {
    const a = s * .5, k = grp(g, Math.sin(a) * .434, .228, Math.cos(a) * .428, 1, a); k.rotation.order = 'YXZ'; k.rotation.x = -.34;
    add(k, new THREE.CapsuleGeometry(.056, .03, 5, 16), C(mix(o.c1, 0xffffff, .22)), 0, 0, 0, 1.18, .92, .24);
    add(k, new THREE.CapsuleGeometry(.0105, .105, 4, 8), w, 0, .052, .01).rotation.z = F;
    if (s < 0) { for (const [dx, dy, c, q] of [[-.034, .098, o.f1, .62], [.026, .112, o.f2, .68], [-.002, .078, 0xfffdf8, .5]]) carn(k, dx, dy, .012, q, c); for (const q of [-1, 1]) sp(k, .026, C(LEAF), q * .058, .078, .004, .55, 1.3, .3).rotation.z = -q * .6; }
    else { for (const q of [-1, 1]) { const t = add(k, new THREE.TorusGeometry(.021, .0068, 7, 18), C(0xe9788f), q * .02, .088, .008, .85, 1.1, 1); t.rotation.z = -q * .3; line(k, [[q * .012, .066, .008], [0, .045, .008]], .006, C(0xcfd6da), 3); } }
  }
  // 圓領＋康乃馨別針
  for (const s of [-1, 1]) { const e = sp(g, .075, w, s * .078, .588, .2, 1.15, .24, .7); e.rotation.set(.75, s * .3, s * -.28); }
  carn(g, 0, .562, .268, .8, o.f1).rotation.x = 1.15;
}
const FL = [ // 奶油黃、鼠尾草綠、奶油藍
  { c1: 0xf5cf72, sk: 0xfff6e6, bow: 0xf5cf72, f1: 0xff9f86, f2: 0xffffff },
  { c1: 0x9dbb8c, sk: 0xfff3e2, bow: 0x9dbb8c, f1: 0xff9f86, f2: 0xfbd0d8 },
  { c1: 0x9db9dc, sk: 0xfff3e2, bow: 0x9db9dc, f1: 0xf5a3b4, f2: 0xffdf8a } ];
regWear('florist', florist, FL, (g, o) => { sleeve(g, 0xfffaf0, o.c1); });
/* 會長大的盆栽帽 st 0 種子、1 發芽、2 長葉、3 花苞、4 開花 */
function pot(g0, o) {
  const g = grp(g0, 0, .285, -.02); g.rotation.set(-.1, 0, .06);
  const t = C(0xdb946d, { roughness: .9 }), t2 = C(0xe9ab86), dk = C(0xc27a55);
  lat(g, [[.0, .0], [.128, .0], [.137, .012], [.17, .165], [.168, .17]], t, 1);
  lat(g, [[.168, .15], [.19, .153], [.194, .165], [.194, .2], [.188, .208], [.168, .208], [.164, .2]], t2, 1);
  lat(g, [[.165, .192], [.1, .198], [0, .203]], C(0x7a5238), 1);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .14 * Math.sqrt((i + .5) / 9); sp(g, .014, C(i % 2 ? 0x8f6344 : 0x66432d), Math.cos(a) * r, .202, Math.sin(a) * r, 1, .6, 1); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; sp(g, .032, C(i % 2 ? LEAF : 0x95c47d), Math.sin(a) * .135, .008, Math.cos(a) * .135, 1, .45, 1); } // 底下一圈青苔，貼著頭
  // 盆子的小臉：瞇眼微笑
  for (const s of [-1, 1]) { line(g, [[s * .066, .082, .1445], [s * .05, .092, .148], [s * .034, .083, .1495]], .0055, C(0x5a3626), 8); sp(g, .015, C(0xf7b7a6), s * .083, .062, .131, 1.2, .7, .4); }
  line(g, [[-.014, .066, .149], [0, .058, .149], [.014, .066, .149]], .005, C(0x5a3626), 8);
  const leaf = (k, a, l, y, up = .5, c = LEAF) => { const q = grp(k, 0, y, 0, 1, a); const e = sp(q, l, C(c), 0, l * up, l * .85, .5, .16, 1); e.rotation.x = -up; const v = sp(q, l * .9, C(mix(c, 0xffffff, .3)), 0, l * up + l * .05, l * .85, .07, .15, .95); v.rotation.x = -up; };
  const s = o.st;
  if (s === 0) { const k = grp(g, .07, .2, .04); add(k, new THREE.CylinderGeometry(.006, .006, .12, 6), C(0xd9b083), 0, .05, 0); add(k, new THREE.BoxGeometry(.085, .055, .01), C(0xfff6e6), 0, .125, 0); sp(k, .012, C(0xe9788f), 0, .128, .006, 1, 1.25, .5); sp(g, .021, C(0xc99a5c), -.045, .212, .05, .8, 1, .8); }
  if (s === 1) { line(g, [[0, .2, 0], [.004, .235, 0], [0, .262, 0]], .011, C(0x95c47d), 8); for (const q of [-1, 1]) { const e = sp(g, .04, C(0x95c47d), q * .037, .28, 0, 1, .32, .62); e.rotation.z = q * .5; } }
  if (s >= 2) {
    const h = [0, 0, .1, .17, .2][s]; line(g, [[0, .2, 0], [.008, .2 + h * .55, 0], [0, .2 + h, 0]], .012, C(LEAF2), 10);
    const n = s === 2 ? 5 : 6; for (let i = 0; i < n; i++) leaf(g, i / n * TAU + .3, s === 2 ? .075 : .088, .205 + (i % 2) * .018, .55, i % 2 ? LEAF : LEAF2);
    if (s === 2) for (const q of [-1, 1]) { const e = sp(g, .034, C(0x95c47d), q * .03, .312, 0, 1, .34, .6); e.rotation.z = q * .6; }
  }
  if (s === 3) { const y = .385; sp(g, .05, C(LEAF2), 0, y, 0, 1, .95, 1); sp(g, .043, C(o.f), 0, y + .032, 0, .92, 1.25, .92); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; sp(g, .024, C(LEAF), Math.cos(a) * .035, y + .022, Math.sin(a) * .035, .8, 1.7, .8); } }
  if (s === 4) {
    const k = grp(g, 0, .405, .012); k.rotation.x = .72;
    if (o.k === 'sun') { for (const [r, n, l, c, yy] of [[.115, 16, .056, 0xffb52e, 0], [.098, 14, .05, 0xffd250, .014]]) for (let i = 0; i < n; i++) { const a = (i + yy * 30) / n * TAU; const e = sp(k, l, C(c), Math.cos(a) * r, yy, Math.sin(a) * r, 1, .18, .42); e.rotation.y = -a; } sp(k, .082, C(0x8a5a34), 0, .016, 0, 1, .42, 1); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = .066 * Math.sqrt(i / 20); sp(k, .0095, C(i % 2 ? 0x6e4527 : 0xa87343), Math.cos(a) * r, .046 - r * .2, Math.sin(a) * r); } }
    else if (o.k === 'carn') carn(k, 0, 0, 0, 2.15, o.f, true);
    else if (o.k === 'tulip') { k.rotation.x = .22; sp(k, .082, C(o.f), 0, .05, 0, 1, 1.25, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sp(k, .058, C(i % 2 ? mix(o.f, 0xffffff, .25) : o.f), Math.cos(a) * .044, .072 , Math.sin(a) * .044, .8, 1.6, .8); } }
  }
}
regWear('pot', pot, [{ st: 0 }, { st: 1 }, { st: 2 }, { st: 3, f: 0xf5a3b4 }, { st: 4, k: 'carn', f: 0xef8ba0 }, { st: 4, k: 'sun' }, { st: 4, k: 'tulip', f: 0xffb36b }]);

function daisy(g, x, y, z, s, c = 0xffffff, rx = 0, rz = 0) { const k = grp(g, x, y, z, s); k.rotation.set(rx, 0, rz); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, e = dot(k, .03, C(c), Math.cos(a) * .042, 0, Math.sin(a) * .042, 1, .28, .55); e.rotation.y = -a; } dot(k, .023, C(0xffc94a), 0, .01, 0, 1, .6, 1); return k; }
function tulip(g, x, y, z, s, c, rx = 0, rz = 0) { const k = grp(g, x, y, z, s); k.rotation.set(rx, 0, rz); dot(k, .036, C(c), 0, .03, 0, 1, 1.3, 1); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; dot(k, .026, C(mix(c, 0xffffff, .28)), Math.cos(a) * .019, .042, Math.sin(a) * .019, .85, 1.6, .85); } return k; }
/* 手提花籃：原點＝提把頂端 */
function basket(g0, o) {
  const g = grp(g0, 0, -.2, 0), w = C(0xd9ad74, { roughness: .95 }), d = C(0xb98a54);
  lat(g, [[0, -.075], [.072, -.075], [.084, -.06], [.108, .03], [.104, .034], [0, .02]], w, .82);
  for (const y of [-.055, -.03, -.005, .02]) { const r = .0845 + (y + .06) * .265; const t = add(g, new THREE.TorusGeometry(r, .0075, 6, 30), y === -.03 ? C(0xe7c692) : d, 0, y, 0, 1, .82, 1); t.rotation.x = F; }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; line(g, [[Math.sin(a) * .08, -.07, Math.cos(a) * .066], [Math.sin(a) * .109, .028, Math.cos(a) * .0895]], .0042, d, 2); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; sp(g, .021, C(0xfffdf8), Math.sin(a) * .112, .024, Math.cos(a) * .092, 1, .75, .8); } // 蕾絲布邊
  const H = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; H.push([Math.cos(a) * .1, .03 + Math.sin(a) * .17, 0]); } line(g, H, .0105, w, 26); line(g, H.map(([x, y]) => [x * 1.02, y * 1.01, .009]), .004, d, 26);
  for (const s of [-1, 1]) sp(g, .026, C(o.rb), .1 + s * .004, .052 + s * .018, .018, .6, .8, .5); sp(g, .012, C(mix(o.rb, 0, .18)), .104, .052, .03);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const e = sp(g, .032, C(i % 2 ? LEAF : LEAF2), Math.sin(a) * .082, .042, Math.cos(a) * .066, .5, .35, 1.25); e.rotation.set(.3, a, 0); }
  const L = [['c', 0, .078, .01, o.f1], ['d', -.055, .062, .035, 0xffffff], ['c', .055, .064, .03, o.f2], ['t', -.045, .07, -.03, o.f3], ['d', .012, .062, .056, 0xffffff], ['t', .05, .072, -.03, o.f1], ['c', -.008, .07, -.04, o.f2], ['d', -.084, .05, 0, 0xfbd0d8], ['t', .086, .052, 0, o.f3]];
  for (const [t, x, y, z, c] of L) { const rx = z * 9, rz = -x * 7; if (t === 'c') { const q = carn(g, x, y, z, .62, c, true); q.rotation.set(rx, 0, rz); } else (t === 'd' ? daisy : tulip)(g, x, y, z, t === 'd' ? .72 : .78, c, rx, rz); }
}
regWear('fbasket', basket, [{ rb: 0xe9788f, f1: 0xe9788f, f2: 0xf9c3cd, f3: 0xffdf8a }, { rb: 0xffb45e, f1: 0xff9f86, f2: 0xffe2a0, f3: 0xffb36b }, { rb: 0xa990de, f1: 0xb79ae6, f2: 0xe2d6fa, f3: 0xf5a3b4 }]);
export const DS = { side: THREE.DoubleSide };
export const surf = (g, m, U, V, f) => { const P = [], I = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) P.push(...f(i / U, j / V)); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const e = j * (U + 1) + i; I.push(e, e + U + 1, e + 1, e + 1, e + U + 1, e + U + 2); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); return add(g, geo, m); };
const tri = (x) => 2 * Math.abs(2 * (x - Math.floor(x + .5))) - 1; // 摺紙的尖角
/** 💐 花束洋裝：人就是一束花，脖子一圈花、身體是包裝紙、腰上綁緞帶 */
function bouquet(g, o) {
  const pap = C(o.c1, { roughness: .85, ...DS }), pap2 = C(o.c2, { roughness: .9, ...DS }), lace = C(0xfffdf8, DS);
  skin(g, C(mix(o.c1, 0xffffff, .25)), 1.2, 1.85, 0, TAU, .014);
  // 裙子三層：白薄紙、淺色紙、包裝紙（摺痕、下緣一片一片的圓邊）
  const sk = (m, top, y1, k, n, amp, wave) => surf(g, m, n * 6, 7, (u, t) => { const a = u * TAU, w = Math.pow(Math.abs(Math.cos(a * n / 2)), .7), yb = y1 - wave * w, y = top + (yb - top) * t, r = bodyR(top) + k + (.445 + k - bodyR(top)) * t ** .8 + amp * t * tri(a * n / TAU * 1); return [Math.sin(a) * r, y, Math.cos(a) * r / 1.02]; });
  sk(lace, .33, .12, .006, 16, .01, .035); sk(pap2, .33, .165, .024, 14, .012, .03); sk(pap, .345, .205, .042, 12, .014, .03);
  // 上身交叉的包裝紙（平口，露出脖子和肩膀）
  for (const s of [-1, 1]) surf(g, s > 0 ? pap : C(mix(o.c1, 0, .05), DS), 14, 8, (u, t) => { const y = .33 + .14 * t, a0 = s * (-.3 + .6 * t), a1 = s * 2.2; return on(a0 + (a1 - a0) * u, y, .024 + (s > 0 ? .006 : 0)); });
  for (const s of [-1, 1]) line(g, Array.from({ length: 12 }, (_, i) => on(s * (-.3 + .6 * i / 11), .33 + .14 * i / 11, .034)), .0075, lace, 22);
  // 腰：緞帶＋前面大蝴蝶結＋垂下的帶子
  const belt = (y, r, k, m) => line(g, Array.from({ length: 41 }, (_, i) => on(i / 40 * TAU, y, k)), r, m, 60);
  belt(.342, .021, .034, C(o.rb, { roughness: .45 })); belt(.342, .006, .054, C(mix(o.rb, 0xffffff, .5)));
  for (const s of [-1, 1]) surf(g, C(o.rb, { roughness: .45, ...DS }), 4, 10, (u, t) => { const x = s * (.018 + .05 * t) + (u - .5) * (.036 + .018 * t), y = .335 - .17 * t - (t > .95 ? .018 * Math.abs(u - .5) * 2 : 0); return [x, y, .415 + .105 * Math.pow(t, .5)]; });
  bow(g, 0, .345, .405, 1.75, o.rb, false); carn(g, 0, .348, .435, .62, o.f1);
  // 領口：一圈薄紙花邊＋小花，貼在胸口，往上是脖子
  surf(g, lace, 112, 3, (u, t) => { const a = u * TAU, r = bodyR(.478) + .012 + .05 * t, y = .482 - .045 * t + .009 * t * Math.cos(a * 16); return [Math.sin(a) * r, y, Math.cos(a) * r / 1.02]; });
  const L = 'cdtcdcdtcdcdtcdcdt'.split(''), col = [o.f1, o.f2, o.f4, o.f1, o.f3];
  L.forEach((k, i) => { const a = i / L.length * TAU, big = Math.cos(a) * .12, p = on(a, .476, .03), q = grp(g, ...p, 1); q.rotation.set(1.05, a, 0, 'YXZ'); for (const e of [-1, 1]) dot(q, .03, C(e > 0 ? LEAF : LEAF2), e * .046, -.006, .004, 1, .22, .5).rotation.y = e * .5; if (k === 'c') carn(q, 0, .0, 0, .62 + big, i ? col[i % 5] : o.f1, true); else if (k === 'd') daisy(q, 0, .012, 0, .62 + big, 0xffffff); else tulip(q, 0, -.012, 0, .58 + big, o.f3); });
  // 裙子上別幾朵小花
  for (let i = 0; i < 9; i++) { const a = .62 + i * .63, y = .245 + (i % 2) * .03, rr = y > .26 ? .452 : .475, q = grp(g, Math.sin(a) * rr, y, Math.cos(a) * rr / 1.02, 1); q.rotation.set(.75, a, 0, 'YXZ'); for (const e of [-1, 1]) dot(q, .026, C(LEAF), e * .036, .002, .004, 1, .25, .5).rotation.y = e * .5; i % 3 ? (i % 3 > 1 ? daisy(q, 0, .012, 0, .62, 0xffffff) : carn(q, 0, .006, 0, .58, o.f2, true)) : carn(q, 0, .006, 0, .62, o.f1, true); }
}
const BQ = [
  { c1: 0xa9cdf0, c2: 0xe3f0fc, rb: 0xf6c95a, f1: 0xffd466, f2: 0xfff6e0, f3: 0xffb36b, f4: 0xffe9a8 },
  { c1: 0xe3c79f, c2: 0xfff1d6, rb: 0x86a873, f1: 0xff9f86, f2: 0xffe6b8, f3: 0xffb36b, f4: 0xffe29a },
  { c1: 0xc5b4ea, c2: 0xece4fb, rb: 0xf7a877, f1: 0xffa479, f2: 0xfff1de, f3: 0xffd27a, f4: 0xa990de } ];
const puff = (g, o) => { add(g, new THREE.SphereGeometry(.101, 18, 10, 0, TAU, 0, 1.9), C(mix(o.c1, 0xffffff, .25))); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; sp(g, .022, C(0xfffdf8), Math.sin(a) * .097, -.036, Math.cos(a) * .097, 1, .7, .7); } };
regWear('bouquet', bouquet, BQ, puff);

/** 🌿 花匠吊帶褲：捲袖格紋襯衫、胸前口袋插花、側邊掛小鏟子、膝蓋補丁、捲褲腳 */
function gardener(g, o) {
  skin(g, C(o.top, { roughness: .95 }), .58, 1.8, 0, TAU, .012);
  for (let i = -7; i <= 7; i++) line(g, [.585, .52, .45, .38, .32].map((y) => on(i * .42, y, .0135)), .0045, C(o.st)); for (const y of [.35, .415, .48, .545]) line(g, Array.from({ length: 37 }, (_, i) => on(i / 36 * TAU, y, .0135)), .0045, C(o.st), 54);
  const m = C(o.c1, { roughness: .95 }), d = C(mix(o.c1, 0, .18)), th = C(mix(o.c1, 0xffffff, .55));
  surf(g, C(o.c1, { roughness: .95, ...DS }), 48, 14, (u, t) => { const a = u * TAU, p = 1.64 + 1.5 * t, k = R + .026 + .04 * Math.min(1, t * 1.6); return [Math.sin(a) * Math.sin(p) * k * 1.02, .36 + Math.cos(p) * k * .87, Math.cos(a) * Math.sin(p) * k]; });
  line(g, [.3, .25, .2, .15, .105].map((y) => { const c = (y - .36) / (.87 * (R + .062)); return [0, y, Math.sqrt(1 - c * c) * (R + .064)]; }), .0045, d, 12); // 中線
  for (const s of [-1, 1]) line(g, [[.42, .3], [.5, .262], [.66, .238], [.8, .24]].map(([a, y]) => on(s * a, y, .074 - (y - .238) * .5)), .006, th, 12); // 斜口袋
  // 胸前圍兜
  surf(g, C(o.c1, DS), 16, 8, (u, t) => on((-.64 + 1.28 * u) * (1 - .16 * t), .325 + .2 * t, .03));
  line(g, Array.from({ length: 15 }, (_, i) => on((-.64 + 1.28 * i / 14) * .84, .522, .033)), .012, d, 30);
  for (const s of [-1, 1]) { line(g, Array.from({ length: 8 }, (_, i) => on(s * .6 * (1 - .16 * i / 7), .34 + .165 * i / 7, .037)), .0032, th, 14); surf(g, C(o.c1, DS), 8, 5, (u, t) => on(Math.PI + s * (.5 * u) * (1 - .3 * t), .325 + .14 * t, .03)); }
  line(g, Array.from({ length: 41 }, (_, i) => on(i / 40 * TAU, .328, .03)), .0125, C(mix(o.c1, 0, .1)), 60);
  for (const s of [-1, 1]) {
    line(g, [on(s * .47, .505, .038), on(s * .54, .565, .03), [s * .185, .622, .03], [s * .165, .61, -.11], on(Math.PI - s * .32, .5, .03), on(Math.PI - s * .2, .44, .034)], .019, m, 30);
    const [x, y, z] = on(s * .47, .495, .052); sp(g, .021, C(0xe8b85a, { roughness: .35, metalness: .3 }), x, y, z, 1, 1, .5);
    add(g, new THREE.CylinderGeometry(.168, .152, .13, 28, 1, true), m, s * .152, .1, .02);
    const cf = add(g, new THREE.TorusGeometry(.146, .024, 9, 30), C(mix(o.c1, 0xffffff, .5)), s * .15, .045, .02); cf.rotation.x = F;
  }
  // 大口袋＋插著的花
  const k = grp(g, ...on(0, .415, .04)); k.rotation.x = -.16;
  for (const [x, y, t] of [[-.045, .088, 'd'], [.042, .092, 't'], [0, .108, 'c']]) { line(k, [[x * .5, .0, .004], [x, y, .006]], .006, C(LEAF2), 4); if (t === 'd') daisy(k, x, y, .014, .62, 0xffffff, F); if (t === 't') tulip(k, x, y - .018, .01, .62, 0xffcf5e); if (t === 'c') carn(k, x, y, .012, .66, 0xe9788f); }
  for (const q of [-1, 1]) sp(k, .03, C(LEAF), q * .07, .055, .002, .5, 1.25, .25).rotation.z = -q * .7;
  add(k, new THREE.CapsuleGeometry(.066, .05, 6, 20), C(mix(o.c1, 0xffffff, .16)), 0, -.008, .004, 1.18, .74, .26); add(k, new THREE.CapsuleGeometry(.0095, .13, 4, 8), th, 0, .05, .019).rotation.z = F; { const q = sp(k, .022, C(LEAF), -.012, -.012, .023, .55, 1.15, .25); q.rotation.z = .6; const e = sp(k, .022, C(LEAF), .012, -.012, .023, .55, 1.15, .25); e.rotation.z = -.6; }
  // 腰側：皮套＋小鏟子、麻繩圈
  { const a = .98, p = on(a, .3, .05), q = grp(g, ...p, 1, a); q.rotation.z = -.12; add(q, new THREE.CapsuleGeometry(.036, .05, 5, 14), C(0xa8703f), 0, -.03, 0, 1, 1, .5); add(q, new THREE.CylinderGeometry(.0125, .0155, .085, 10), C(0xd9a566), 0, .09, .004); sp(q, .0165, C(0xe9788f), 0, .135, .004); add(q, new THREE.CylinderGeometry(.008, .01, .05, 8), C(0xc9d2d6, { metalness: .5, roughness: .35 }), 0, .035, .004); }
  { const a = -.98, q = grp(g, ...on(a, .27, .052), 1, a); for (const [r, z] of [[.036, 0], [.031, .01], [.04, .006]]) add(q, new THREE.TorusGeometry(r, .0075, 7, 22), C(0xd8b884), 0, 0, z); line(q, [[0, .036, .006], [.0, .07, 0]], .006, C(0xa8703f), 4); }
  // 膝蓋補丁
  { const q = grp(g, -.168, .165, .352, 1); q.rotation.set(.62, -.44, .12, 'YXZ'); add(q, new THREE.BoxGeometry(.085, .075, .012), C(o.pt), 0, 0, .008); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { add(q, new THREE.BoxGeometry(.011, .004, .006), th, -.03 + i * .02, s * .037, .014); add(q, new THREE.BoxGeometry(.004, .011, .006), th, s * .042, -.026 + i * .017, .014); } for (const s of [-1, 1]) sp(q, .012, C(0xffffff), s * .008, 0, .016, 1, 1, .4); }
  // 領巾
  line(g, Array.from({ length: 31 }, (_, i) => { const a = i / 30 * TAU; return [Math.sin(a) * .272, .575 - Math.cos(a) * .012, Math.cos(a) * .262]; }), .024, C(o.sc), 48);
}
const GD = [
  { c1: 0x7f9f6b, top: 0xfff6e6, st: 0xe8d9b8, pt: 0xf3c9a0, sc: 0xe9788f },
  { c1: 0x6f93bf, top: 0xfff6ea, st: 0xf3c3c6, pt: 0xffdf8a, sc: 0xffc24a },
  { c1: 0xb98a5c, top: 0xfffaf0, st: 0xc9dcb8, pt: 0x9dbb8c, sc: 0x7fb069 } ];
regWear('gardener', gardener, GD, (g, o) => { sleeve(g, o.top, o.top); add(g, new THREE.TorusGeometry(.088, .021, 8, 22), C(mix(o.top, o.st, .5)), 0, -.03, 0).rotation.x = F; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; line(g, [[Math.sin(a) * .05, .083, Math.cos(a) * .05], [Math.sin(a) * .086, .042, Math.cos(a) * .086], [Math.sin(a) * .096, 0, Math.cos(a) * .096]], .004, C(o.st), 6); } });

/** 🎀 康乃馨緞帶夾 */
function ribbonClip(h, o) {
  const p = new THREE.Vector3(-.262, .225, .17), g = grp(h, ...p, 1.28); g.lookAt(p.clone().multiplyScalar(2)); const m = C(o.c1, { roughness: .4, ...DS }), e = C(mix(o.c1, 0xffffff, .55), DS);
  const tail = (s, L, bend) => { const f = (w) => (u, t) => { const x = s * (.012 + .05 * t + bend * Math.sin(t * 4) * .012) + (u - .5) * w * (1 + .35 * t), y = -.01 - L * t * (1 - .14 * (1 - Math.abs(u - .5) * 2)); return [x, y, .014 + .006 * Math.sin(t * 6 + s) - .03 * t * t]; }; surf(g, e, 6, 14, f(.05)); const q = f(.036); surf(g, m, 6, 14, (u, t) => { const v = q(u, t); return [v[0], v[1], v[2] + .002]; }); };
  tail(-1, .15, 1); tail(1, .185, -1);
  // 圓鼓鼓的緞帶圈（外圈白邊、中間有摺痕）
  for (const s of [-1, 1]) for (const [a, x, q] of [[-.5, .068, .046], [.24, .084, .058]]) { const k = grp(g, 0, 0, a > 0 ? .012 : 0); k.rotation.z = s * a; sp(k, q * 1.1, e, s * x, 0, -.004, 1.32, .88, .36); sp(k, q, m, s * x, 0, .003, 1.32, .84, .46); for (const y of [-.014, .012]) line(k, [[s * .03, y * .4, .026], [s * x * .9, y, q * .46 + .004], [s * x * 1.25, y * 1.5, q * .36]], .003, C(mix(o.c1, 0, .13)), 8); }
  for (let i = 0; i < 4; i++) { const a = [.5, 2.5, 3.9, 5.6][i], q = sp(g, .038, C(i % 2 ? LEAF : LEAF2), Math.cos(a) * .05, Math.sin(a) * .046, .026, 1, .42, .22); q.rotation.z = a; }
  carn(g, 0, .002, .03, .78, o.f); daisy(g, .052, -.036, .034, .44, 0xffffff, F);
  for (const [x, y, r] of [[.04, .044, .011], [.056, .032, .008], [-.046, -.036, .01]]) sp(g, r, C(0xfff7ec, { roughness: .2 }), x, y, .034);
}
regWear('ribClip', ribbonClip, [{ c1: 0xf08ea2, f: 0xe9667f }, { c1: 0xfff0d2, f: 0xf5a3b4 }, { c1: 0xb39ae0, f: 0xd9c8f7 }]);
