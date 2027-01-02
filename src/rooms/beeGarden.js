import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🐝 小蜂箱花圃（作者 2027/1/2「可以 好看」；5/1 開賣，門口小型擺設；原始檔 docs/設計_5月花籃蜂箱.js.txt）
 *   三層蜂箱、一圈花、5 隻小蜜蜂繞著花飛；⚡ 花圃一塊、蜜蜂一塊，整個營地共用
 */
const { PI } = Math, TAU = PI * 2;
const C = { wood: 0xe0b57a, wood2: 0xc08a50, dark: 0x8a5f3c, cream: 0xfff6e6, pink: 0xf5a3b4, deep: 0xe9788f, pale: 0xfbd0d8, butter: 0xffdf8a, leaf: 0x7fb069, leaf2: 0x5f9455, honey: 0xf0a830, lilac: 0xc3aee6, ink: 0x4a3426, stone: 0xcfc4b2 };
/** 球切少一點面：一直畫在營地裡，遠看一樣 */
const thin = (k) => ({ ...k, ball: (r, c, x, y, z, o = {}) => { const q = r * Math.max(...(o.s ?? [1])); k.ball(r, c, x, y, z, { ...o, seg: q < 0.025 ? 4 : q < 0.05 ? 5 : q < 0.1 ? 7 : 12, seg2: q < 0.05 ? 3 : q < 0.1 ? 5 : 8 }); } });
function fl(k, t, x, z, h, c, s = 1, ax = 0, az = 0) {
  const hx = x + Math.sin(ax) * h, hz = z + Math.sin(az) * h, at = { p: [hx, h, hz], r: [az + .35, 0, -ax] };
  k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, h * .6, z), new THREE.Vector3(hx, h, hz)), 3, .009, 3), C.leaf2);
  for (const q of [0, 1, 2]) { const a = q * 2.1 + x * 9; k.ball(1, q % 2 ? C.leaf : C.leaf2, x + Math.cos(a) * .05, h * .32, z + Math.sin(a) * .05, { s: [.085, .016, .028], r: [0, -a, .6], seg: 8, seg2: 5 }); }
  if (t === 'd') { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.ball(1, c, Math.cos(a) * .062 * s, 0, Math.sin(a) * .062 * s, { s: [.04 * s, .011, .021 * s], r: [0, -a, 0], seg: 8, seg2: 5, at }); } k.ball(.032 * s, 0xffc94a, 0, .008, 0, { s: [1, .6, 1], at }); }
  if (t === 'c') { const l = new THREE.Color(c).lerp(new THREE.Color(0xffffff), .35).getHex(); for (const [r, y, n, q, col] of [[.062, 0, 10, .034, c], [.04, .026, 7, .031, l], [0, .046, 1, .032, c]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + y * 30; k.ball(q * s, col, Math.cos(a) * r * s, y * s, Math.sin(a) * r * s, { s: [1, .75, 1], seg: 8, seg2: 6, at }); } }
  if (t === 't') { k.ball(.05 * s, c, 0, .035, 0, { s: [1, 1.3, 1], at }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.ball(.036 * s, new THREE.Color(c).lerp(new THREE.Color(0xffffff), .28).getHex(), Math.cos(a) * .027, .052, Math.sin(a) * .027, { s: [.85, 1.6, .85], at }); } }
  if (t === 'l') for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + i; k.ball(.02 - i * .0016, c, Math.cos(a) * .016, i * .027 - .05, Math.sin(a) * .016, { seg: 6, seg2: 5, at }); }
}
function garden() {
  const k = thin(kit()), at = { p: [-.12, 0, -.28], r: [0, .16, 0] };
  // 石頭圍邊＋泥土
  k.cyl(1, 1.02, .05, 0x8f6748, 0, .03, 0, { s: [1.18, 1, .86], seg: 36 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.ball(1, [C.stone, 0xddd3c2, 0xbfb3a0][i % 3], Math.cos(a) * 1.2, .05, Math.sin(a) * .88, { s: [.115, .085, .095], r: [0, -a, 0], seg: 9, seg2: 7 }); }
  // 蜂箱：三層木箱＋斜屋頂
  for (const s of [-1, 1]) for (const z of [-1, 1]) k.cyl(.03, .035, .22, C.dark, s * .28, .14, z * .2, { at, seg: 9 });
  k.box(.8, .05, .64, C.wood2, 0, .255, .02, { at });
  const H = [[.4, C.cream, .28], [.66, C.butter, .24], [.89, C.cream, .22]];
  for (const [y, c, h] of H) { k.box(.68, h - .018, .52, c, 0, y + .01, 0, { at }); k.box(.72, .024, .56, C.wood, 0, y + .01 - h / 2, 0, { at }); k.box(.17, .035, .03, C.wood2, 0, y + .02, .272, { at }); for (const s of [-1, 1]) k.box(.03, .035, .15, C.wood2, s * .352, y + .02, 0, { at }); }
  for (const s of [-1, 1]) { k.box(.84, .035, .41, C.pink, 0, 1.12, s * .175, { at, r: [s * .42, 0, 0] }); for (let i = -2; i <= 2; i++) k.box(.012, .012, .41, C.deep, i * .17, 1.14, s * .179, { at, r: [s * .42, 0, 0] }); }
  const tri = new THREE.Shape(); tri.moveTo(-.28, 0); tri.lineTo(.28, 0); tri.lineTo(0, .13); tri.closePath();
  for (const s of [-1, 1]) k.add(new THREE.ExtrudeGeometry(tri, { depth: .02, bevelEnabled: false }), C.cream, s * .33, 1.0, 0, { at, r: [0, PI / 2, 0] });
  k.cyl(.028, .028, .86, C.deep, 0, 1.215, 0, { at, r: [0, 0, PI / 2], seg: 10 });
  // 蜜蜂的門＋笑臉
  k.add(new THREE.CylinderGeometry(.062, .062, .02, 22), C.ink, 0, .345, .262, { at, r: [PI / 2, 0, 0] }); k.add(new THREE.TorusGeometry(.064, .012, 7, 24), C.wood2, 0, .345, .27, { at });
  // 蜂蜜滴＋蜂蜜罐
  for (const [x, l] of [[-.27, .1], [-.2, .15], [-.13, .07], [.22, .12], [.28, .06]]) { k.cyl(.022, .022, l, C.honey, x, .535 - l / 2, .268, { at, seg: 9 }); k.ball(.026, C.honey, x, .535 - l, .27, { at, s: [1, 1.15, .9] }); }
  k.box(.66, .03, .03, C.honey, 0, .54, .262, { at });
  k.cyl(.085, .08, .15, 0xf6bd4c, .66, .135, .42, { seg: 18 }); k.cyl(.07, .085, .03, 0xfbe0a0, .66, .222, .42, { seg: 18 }); k.cyl(.084, .084, .03, C.cream, .66, .25, .42, { seg: 18 }); k.box(.085, .055, .01, C.cream, .66, .135, .502); k.ball(.014, C.deep, .66, .137, .508, { s: [1.2, 1, .5] });
  // 花
  const F = [['d', -1.0, .1, .42, 0xffffff, 1.1], ['c', -.86, .38, .36, C.pink, 1.1], ['l', -1.02, -.24, .56, C.lilac, 1], ['l', -.9, -.36, .62, 0xa88fd8, 1], ['t', -.62, .56, .32, C.butter, 1.1], ['d', -.36, .64, .28, C.pale, 1], ['c', -.1, .66, .26, C.deep, 1], ['d', .17, .66, .29, 0xffffff, 1.05], ['t', .4, .6, .32, C.pink, 1.1], ['c', .95, .22, .4, C.butter, 1.1], ['t', .82, -.02, .5, C.deep, 1.15], ['l', .98, -.2, .6, C.lilac, 1], ['d', .72, -.32, .56, 0xffffff, 1.1], ['c', .55, -.5, .5, C.pale, 1.1], ['l', -.7, -.55, .6, C.lilac, 1], ['d', -.62, .3, .34, 0xffffff, .95], ['c', .62, .14, .36, C.pink, .95]];
  for (const [t, x, z, h, c, s] of F) fl(k, t, x, z, h, c, s, x * .12, z * .12);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 46); const x = Math.cos(a) * r * 1.06, z = Math.sin(a) * r * .74; if (Math.abs(x + .12) < .42 && Math.abs(z + .28) < .34) continue; k.ball(1, i % 2 ? C.leaf : C.leaf2, x, .09, z, { s: [.085, .055, .085], seg: 8, seg2: 6 }); }
  return k.geo();
}
function bee(k, x, y, z, ry, s = 1) {
  const at = { p: [x, y, z], r: [.12, ry, 0] }, b = (r, c, X, Y, Z, sc, o = {}) => k.ball(r * s, c, X * s, Y * s, Z * s, { s: sc, at, seg: 14, seg2: 10, ...o });
  b(.085, 0xffc83a, 0, 0, 0, [.92, .88, 1.12]); for (const q of [-.045, .012]) k.add(new THREE.TorusGeometry((.0775 - Math.abs(q) * .18) * s, .0125 * s, 7, 24), C.ink, 0, 0, (q - .025) * s, { at, s: [.95, .9, 1] });
  for (const q of [-1, 1]) { b(.012, C.ink, q * .032, .014, .088, [1, 1.1, .6]); b(.014, 0xff9d8f, q * .052, -.012, .077, [1.1, .7, .5]); b(.062, 0xf2fbff, q * .062, .088, -.02, [.55, 1, .2], { r: [.2, 0, -q * .6] }); k.cyl(.0035 * s, .0035 * s, .05 * s, C.ink, q * .022 * s, .09 * s, .062 * s, { at, r: [.5, 0, -q * .3], seg: 5 }); b(.011, C.ink, q * .03, .113, .075, [1, 1, 1]); }
}

const N = 5;
let GEO = null;
let MAT = null;
export function buildBeeGarden(g0) {
  if (!GEO) {
    const k = thin(kit());
    bee(k, 0, 0, 0, 0, 1);
    GEO = { body: garden(), bee: k.geo() };
    MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  }
  const g = new THREE.Group();
  g.scale.setScalar(0.72);
  g0.add(g);
  const body = new THREE.Mesh(GEO.body, MAT);
  const bees = new THREE.InstancedMesh(GEO.bee, MAT, N);
  bees.frustumCulled = false;
  for (const m of [body, bees]) (m.userData.keepGeo = true), g.add(m);
  const o = new THREE.Object3D();
  // 每隻自己一圈：繞著花飛、偶爾停一下
  let dance = 0; // 跳圓圈舞：排成一圈轉
  const fly = (t) => {
    const k = Math.min(1, dance * 1.5, (5 - dance) * 1.5);
    for (let i = 0; i < N; i++) {
      const a = t * (0.55 + i * 0.07) * (i % 2 ? -1 : 1) + i * 1.9 + Math.sin(t * 0.7 + i) * 0.5;
      const r = 0.75 + Math.sin(t * 0.5 + i * 2.1) * 0.22;
      const b = t * 2.6 + (i / N) * TAU;
      const mix = (x, y) => x + (y - x) * k;
      o.position.set(mix(Math.cos(a) * r * 1.15, Math.cos(b) * 0.62 - 0.1), mix(0.8 + i * 0.13 + Math.sin(t * 2.3 + i) * 0.07, 1.5 + Math.sin(b * 2) * 0.1), mix(0.1 + Math.sin(a) * r * 0.8, Math.sin(b) * 0.62));
      o.rotation.set(0, k > 0.5 ? -b + PI : i % 2 ? -a : -a + PI, Math.sin(t * 9 + i) * 0.12);
      o.updateMatrix();
      bees.setMatrixAt(i, o.matrix);
    }
    bees.instanceMatrix.needsUpdate = true;
  };
  fly(0);
  g0.userData.buzz = () => dance <= 0 && ((dance = 5), true);
  g0.userData.tick = (dt, t) => {
    dance = Math.max(0, dance - dt);
    fly(t);
  };
}
