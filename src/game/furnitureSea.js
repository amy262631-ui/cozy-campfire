import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * 🐚🧽 2027/2/3 貝殼、菜瓜布手作（作者 12/23 看過模擬圖；小綿羊：「身體應該要捲捲QQ的毛」）
 *   shell_mirror 貝殼圓鏡、oyster_pot 蚵殼花盆、loofah_sheep 菜瓜布小綿羊、loofah_lamp 菜瓜布吊燈
 *   ⚡ 每一件都合成一塊（顏色寫在頂點），鏡面、燈罩另外一塊
 */
const IDS = new Set(['shell_mirror', 'oyster_pot', 'loofah_sheep', 'loofah_lamp']);
const TAU = Math.PI * 2;
/** ⚡ 形狀做過一次就記住，擺第二個、重新進帳篷都不用再算（清家具時 markShared 的會留著） */
const GEO = {};
const once = (id, k, make) => {
  if (!GEO[id]) {
    make(k);
    markShared((GEO[id] = k.geo()));
  }
  return GEO[id];
};
const vmat = (rough = 0.75) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });
const WOOD = 0xb98a58;
const WOOD_D = 0x8d5f3a;

/** 扇貝：五～七片合成扇形 */
function scallop(k, r, c, at) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 1.9;
    k.ball(r * 0.5, c, Math.sin(a) * r * 0.45, Math.cos(a) * r * 0.5, 0, { s: [0.38, 1.05, 0.32], r: [0, 0, -a], seg: 7, seg2: 6, at });
  }
  k.ball(r * 0.22, c, 0, 0.02 * r, 0, { s: [1.3, 0.6, 0.5], seg: 7, seg2: 5, at });
}
function snail(k, r, c, at) {
  for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(r * (0.5 - 0.11 * i), r * 0.18 * (1 - 0.13 * i), 5, 12), c, 0, 0, r * 0.18 * i, { at });
}
function starfish(k, r, c, at) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 2;
    k.ball(r * 0.55, c, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0, { s: [1, 0.42, 0.4], r: [0, 0, a], seg: 8, seg2: 6, at });
  }
}
function flower(k, x, y, z, c, r = 0.034) {
  for (let q = 0; q < 5; q++) k.ball(r, c, x + Math.cos(q * 1.2566) * r * 1.25, y, z + Math.sin(q * 1.2566) * r * 1.25, { seg: 7, seg2: 5 });
  k.ball(r * 0.7, 0xf0b43c, x, y + r * 0.65, z, { seg: 7, seg2: 5 });
}

function mirror(g) {
  const SH = [0xf3e3cf, 0xffd0c0, 0xe8b99a, 0xfffaf2, 0xbfd6d2];
  const lean = [-0.08, 0, 0];
  const shape = once('mirror', kit(), (k) => {
  const on = (x, y, z, rz = 0) => ({ p: [x, 0.62 + y * Math.cos(-0.08) - z * Math.sin(-0.08), z * Math.cos(-0.08) + y * Math.sin(-0.08)], r: [-0.08, 0, rz] });
  k.cyl(0.4, 0.4, 0.05, WOOD, 0, 0, 0, { r: [Math.PI / 2, 0, 0], seg: 34, at: on(0, 0, -0.02) });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.1;
    const at = on(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.035, a - Math.PI / 2);
    if (i % 4 === 1) snail(k, 0.1, SH[(i + 1) % 5], at);
    else if (i % 4 === 3) starfish(k, 0.11, 0xf0a06a, at);
    else scallop(k, 0.13, SH[i % 5], at);
    const b = a + TAU / 28;
    k.ball(0.022, 0xffffff, 0, 0, 0, { seg: 8, seg2: 6, at: on(Math.cos(b) * 0.3, Math.sin(b) * 0.3, 0.03) });
  }
  for (const s of [-1, 1]) {
    k.cyl(0.028, 0.035, 0.36, WOOD_D, s * 0.2, 0.17, -0.02, { r: [0, 0, s * 0.25], seg: 8 });
    k.cyl(0.025, 0.03, 0.36, WOOD_D, s * 0.12, 0.17, -0.16, { r: [0.5, 0, 0], seg: 8 });
  }
  k.box(0.56, 0.05, 0.2, WOOD, 0, 0.235, 0.02);
  });
  g.add(new THREE.Mesh(shape, vmat(0.55)));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.29, 34), new THREE.MeshStandardMaterial({ color: 0xb9dbe6, roughness: 0.15, metalness: 0.35, emissive: 0x8fbccb, emissiveIntensity: 0.3 }));
  glass.position.set(0, 0.62, 0.012);
  glass.rotation.set(...lean);
  g.add(glass);
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
  shine.position.set(-0.07, 0.65, 0.016);
  shine.rotation.set(-0.08, 0, -0.6);
  g.add(shine);
}

function pot(g) {
  const shape = once('pot', kit(), (k) => {
  k.add(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.25, 0.15], [0.29, 0.36], [0.27, 0.37], [0.24, 0.33]].map((p) => new THREE.Vector2(...p)), 24), 0xd9c6ab);
  k.cyl(0.25, 0.25, 0.02, 0x5a4030, 0, 0.33, 0, { seg: 22 });
  const OY = [0xb9b5ab, 0xd6d1c6, 0x98948d];
  // 12/28 作者：太密 → 30 片改 14 片大一點的，中間看得到盆子
  k.add(new THREE.TorusGeometry(0.272, 0.013, 6, 36), 0xc6ae8c, 0, 0.2, 0, { r: [Math.PI / 2, 0, 0], s: [0.97, 0.97, 1] });
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + r * 0.449;
      const R = 0.232 + r * 0.038;
      const at = { p: [Math.cos(a) * R, 0.105 + r * 0.175, Math.sin(a) * R], r: [0, -a + Math.PI / 2, 0] };
      const tilt = [0, 0, (((i * 7) % 5) - 2) * 0.24];
      k.ball(0.085, OY[(i + r) % 3], 0, 0, 0, { s: [0.72, 1.06, 0.28], r: tilt, seg: 14, seg2: 9, at });
      k.ball(0.062, 0xf8f3f0, 0, 0, 0.014, { s: [0.66, 1.04, 0.24], r: tilt, seg: 14, seg2: 8, at });
      k.ball(0.014, i % 3 ? 0xf6e4ea : 0xffffff, 0.012, -0.012, 0.028, { seg: 9, seg2: 7, at }); // 小珍珠
    }
  const FL = [0xf7a8b8, 0xfff3f0, 0xf6c667];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const r = 0.05 + 0.017 * i;
    k.ball(0.075, 0x79a86a, Math.cos(a) * r * 1.1, 0.42 + 0.05 * (i % 3), Math.sin(a) * r * 1.1, { s: [0.5, 1.4, 0.28], r: [Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6], seg: 8, seg2: 6 });
    if (i >= 5) continue;
    const top = 0.52 + 0.14 * Math.sin(i * 1.7) + (0.2 - r * 0.5);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    k.cyl(0.008, 0.008, top - 0.33, 0x79a86a, x, (top + 0.33) / 2, z, { seg: 5 });
    flower(k, x, top, z, FL[i % 3], 0.04);
  }
  });
  g.add(new THREE.Mesh(shape, vmat(0.6)));
}

/** 一撮捲毛：像蝸牛一樣繞兩圈半，最中間凸起來（QQ 的） */
class Curl extends THREE.Curve {
  constructor(r, flip) {
    super();
    this.r = r;
    this.flip = flip;
  }
  getPoint(t, v = new THREE.Vector3()) {
    const a = t * TAU * 1.45 * this.flip;
    const R = this.r * (0.74 - t * 0.64);
    return v.set(Math.cos(a) * R, Math.sin(a) * R, this.r * 0.42 * t);
  }
}
function curl(k, r, c, x, y, z, nx, ny, nz, flip) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(nx, ny, nz).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const at = { p: [x, y, z], r: [e.x, e.y, e.z] };
  k.add(new THREE.TubeGeometry(new Curl(r, flip), 13, r * 0.32, 7), c, 0, 0, 0, { at });
  k.ball(r * 0.31, c, r * 0.74, 0, 0, { seg: 6, seg2: 4, at }); // 兩頭圓圓的，不要像水管切口
  k.ball(r * 0.36, c, 0, 0, r * 0.42, { seg: 9, seg2: 7, at });
}
function sheep(g) {
  const FACE = 0xf6dcc0;
  const PINK = 0xf6a9a4;
  const DARK = 0x2a1c18;
  const WOOL = [0xfaeac6, 0xf5dfb0, 0xfff3da];
  const shape = once('sheep', kit(), (k) => {
  // 圓滾滾的身體，外面一撮一撮捲毛（菜瓜布的米黃色）
  k.ball(0.238, 0xf7e4ba, 0, 0.34, -0.05, { s: [1, 0.95, 1.22], seg: 26, seg2: 18 });
  const N = 21; // 12/28 作者：太密 → 38 撮改大撮一點、少一半
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 1.6; // 肚子下面看不到，不做
    const a = i * 2.39996;
    const q = Math.sqrt(Math.max(0, 1 - y * y));
    const n = [Math.cos(a) * q, y, Math.sin(a) * q];
    if (n[2] > 0.72 || (n[2] > 0.4 && n[1] < -0.25)) continue; // 前面是臉和胸口
    curl(k, 0.098, WOOL[i % 3], n[0] * 0.228, 0.34 + n[1] * 0.216, -0.05 + n[2] * 0.28, n[0], n[1], n[2] * 0.8, i % 2 ? 1 : -1);
  }
  for (const [x, z] of [[-0.1, 0.08], [0.1, 0.08], [-0.1, -0.17], [0.1, -0.17]]) k.cyl(0.036, 0.042, 0.18, 0x8a6242, x, 0.09, z, { seg: 10 });
  // 臉
  const HY = 0.47;
  const HZ = 0.24;
  k.ball(0.135, FACE, 0, HY, HZ + 0.02, { s: [1, 0.95, 0.9], seg: 20, seg2: 14 });
  for (const s of [-1, 1]) {
    k.ball(0.05, FACE, s * 0.155, HY + 0.01, HZ - 0.02, { s: [1.35, 0.6, 0.5], r: [0, 0, -s * 0.35], seg: 10 });
    k.ball(0.018, DARK, s * 0.055, HY + 0.005, HZ + 0.135, { seg: 8, seg2: 6 });
    k.ball(0.006, 0xffffff, s * 0.055 - 0.005, HY + 0.012, HZ + 0.151, { seg: 5, seg2: 4 });
    k.ball(0.022, PINK, s * 0.09, HY - 0.035, HZ + 0.115, { s: [1, 1, 0.4], seg: 8, seg2: 6 });
  }
  k.ball(0.014, PINK, 0, HY - 0.025, HZ + 0.143, { seg: 7, seg2: 5 });
  // 頭頂也是捲毛
  for (const [x, y, z, r] of [[0, 0.115, 0.075, 0.066], [-0.08, 0.1, 0.05, 0.062], [0.08, 0.1, 0.05, 0.062], [-0.045, 0.13, -0.02, 0.07], [0.045, 0.13, -0.02, 0.07], [-0.11, 0.06, -0.04, 0.06], [0.11, 0.06, -0.04, 0.06], [0, 0.09, -0.08, 0.07]])
    curl(k, r, WOOL[Math.round((x + z) * 40 + 9) % 3], x, HY + y, HZ + z, x * 4, 0.7, z * 5 + 0.15, x > 0 ? 1 : -1);
  // 紅圍巾＋鈴鐺、頭上小花、尾巴
  k.ring(0.15, 0.026, 0xe0655c, 0, 0.375, 0.185, { r: [1.05, 0, 0] });
  k.ball(0.032, 0xf4b93a, 0, 0.33, 0.3, { seg: 10, seg2: 8 });
  flower(k, 0.075, HY + 0.158, HZ + 0.055, 0xf58ca6, 0.024);
  curl(k, 0.07, WOOL[2], 0, 0.4, -0.33, 0, 0.3, -1, 1);
  });
  const m = vmat(1);
  m.emissive.set(0x5a4a30); // 毛茸茸的，暗的地方不要黑黑的
  m.emissiveIntensity = 0.35;
  g.add(new THREE.Mesh(shape, m));
}

let loofahTex = null;
function loofah() {
  if (loofahTex) return loofahTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#dfc184';
  x.fillRect(0, 0, 128, 128);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    x.strokeStyle = ['#f6e3b2', '#b98f4e', '#cfa964', '#fff0c8'][i % 4];
    x.lineWidth = 0.8 + r() * 1.4;
    const a = r() * 128;
    const b = r() * 128;
    x.beginPath();
    x.moveTo(a, b);
    x.quadraticCurveTo(a + r() * 26 - 13, b + r() * 26 - 13, a + r() * 36 - 18, b + r() * 36 - 18);
    x.stroke();
  }
  loofahTex = new THREE.CanvasTexture(c);
  loofahTex.colorSpace = THREE.SRGBColorSpace;
  loofahTex.wrapS = loofahTex.wrapT = THREE.RepeatWrapping;
  loofahTex.repeat.set(2, 1);
  return loofahTex;
}
function lamp(g) {
  // 木架吊著（跟流星吊燈、雨傘吊燈一樣立在地上，不用天花板）
  const X = 0.2;
  const shape = once('lamp', kit(), (k) => {
  k.cyl(0.026, 0.032, 1.42, WOOD_D, -0.12, 0.71, 0, { seg: 9 });
  k.cyl(0.17, 0.19, 0.045, WOOD_D, -0.12, 0.022, 0, { seg: 18 });
  k.cyl(0.02, 0.02, 0.4, WOOD_D, 0.06, 1.4, 0, { r: [0, 0, Math.PI / 2], seg: 8 });
  k.cyl(0.006, 0.006, 0.12, 0x9a7448, X, 1.34, 0, { seg: 5 });
  k.ring(0.1, 0.014, 0x9a7448, X, 1.27, 0, { r: [Math.PI / 2, 0, 0] });
  k.ring(0.125, 0.014, 0x9a7448, X, 0.87, 0, { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    const x = X + Math.cos(a) * 0.115;
    const z = Math.sin(a) * 0.115;
    const L = 0.08 + 0.05 * (i % 2);
    k.cyl(0.005, 0.005, L, 0x9a7448, x, 0.87 - L / 2, z, { seg: 4 });
    scallop(k, 0.07, i % 2 ? 0xffd0c0 : 0xf3e3cf, { p: [x, 0.8 - L, z], r: [0, -a + Math.PI / 2, 0] });
  }
  });
  g.add(new THREE.Mesh(shape, vmat(0.7)));
  const m = new THREE.MeshStandardMaterial({ map: loofah(), emissiveMap: loofah(), emissive: 0xffb45a, emissiveIntensity: 0.75, roughness: 1, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.LatheGeometry([[0.03, 0.42], [0.1, 0.4], [0.15, 0.3], [0.165, 0.17], [0.145, 0.05], [0.12, 0]].map((p) => new THREE.Vector2(...p)), 26), m);
  shade.position.set(X, 0.87, 0);
  g.add(shade);
}

export function buildSea(id, g) {
  if (!IDS.has(id)) return false;
  ({ shell_mirror: mirror, oyster_pot: pot, loofah_sheep: sheep, loofah_lamp: lamp })[id](g);
  return true;
}
