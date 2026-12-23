import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 🚃 森林小火車（作者 12/23 定案，380 🌰）：停在鐵軌上的一節復古車廂
 *   外面：森林綠＋奶油白窗帶＋金邊、圓頂、煙囪冒煙、門上有臉、右邊車尾小陽台（只當造型）
 *   屋裡：對坐座位（真的能坐）、🚂 發車拉桿（窗外風景往後跑 10 秒）、🎫 剪票機
 *   kit＝newTents.js 給的共用工具
 */
const { PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
/** 圓角長方形 */
const rr = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, PI / 2, PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, PI, PI * 1.5);
  return s;
};
const slab = (s, depth, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
const star = (r) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return s;
};
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));

export function buildTrain(sh, add, outside, g, kit) {
  if (outside) trainOutside(sh, g, kit);
  else trainInside(sh, g, kit);
}

function trainOutside(sh, g, { mat, glow, tickersOf }) {
  const green = mat('trGreen', 0x4f8468, { roughness: 0.5 });
  const roof = mat('trRoof', 0x6fa386, { roughness: 0.55 });
  const cream = mat('trCream', 0xfff3dc, { roughness: 0.6 });
  const gold = mat('trGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('trWood', 0xb98a58);
  const woodD = mat('trWoodD', 0x8d5f3a);
  const iron = mat('trIron', 0x5b5550, { metalness: 0.3, roughness: 0.55 });
  const red = mat('trRed', 0xc9584c);
  const ink = mat('trInk', 0x3f2c1d);
  const win = glow('trWin', 0xffdc92);
  const root = new THREE.Group();
  g.add(root);
  const { W, D } = sh;
  const DZ = 2.2; // 車廂半深；車頭這一面貼齊門口（z＝D）
  const car = new THREE.Group();
  car.position.z = D - DZ - 0.07;
  root.add(car);
  const put = (geo, m, x, y, z) => {
    const o = mesh(geo, m, x, y, z);
    car.add(o);
    return o;
  };
  const box = (w, h, d, m, x, y, z) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (a, b, h, m, x, y, z, n = 14) => put(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const Y0 = 0.62;
  const H = 2.3;
  // 鐵軌、輪子
  for (let i = 0; i < 12; i++) box(0.3, 0.09, 3.5, woodD, -3.75 + i * 0.73, 0.05, 0);
  for (const z of [-1.25, 1.25]) box(8.5, 0.1, 0.13, iron, 0.3, 0.14, z);
  for (const x of [-2.45, -1.6, 1.6, 2.45])
    for (const z of [-1.35, 1.35]) {
      cyl(0.32, 0.32, 0.16, iron, x, 0.48, z, 20).rotation.x = PI / 2;
      cyl(0.22, 0.22, 0.18, red, x, 0.48, z, 16).rotation.x = PI / 2;
      cyl(0.07, 0.07, 0.22, gold, x, 0.48, z, 10).rotation.x = PI / 2;
    }
  box(7.75, 0.16, DZ * 2 - 0.3, woodD, 0.45, Y0 - 0.06, 0);
  // 車身：綠色下半、奶油白窗帶、金邊
  const lay = (s, depth, bevel, m, y) => (put(slab(s, depth, bevel), m, 0, y, 0).rotation.x = -PI / 2);
  lay(rr(W * 2 - 0.2, DZ * 2 - 0.2, 0.28), 1.0, 0.1, green, Y0 + 0.05);
  lay(rr(W * 2 - 0.06, DZ * 2 - 0.06, 0.3), H - 1.0, 0.03, cream, Y0 + 1.02);
  for (const y of [Y0 + 1.0, Y0 + 2.18, Y0 + 0.16]) lay(rr(W * 2 + 0.03, DZ * 2 + 0.03, 0.3), 0.05, 0.02, gold, y);
  // 圓頂
  const rs = new THREE.Shape();
  rs.moveTo(-DZ - 0.2, 0);
  rs.bezierCurveTo(-DZ - 0.18, 0.75, -1.1, 0.98, 0, 0.98);
  rs.bezierCurveTo(1.1, 0.98, DZ + 0.18, 0.75, DZ + 0.2, 0);
  rs.closePath();
  put(new THREE.ExtrudeGeometry(rs, { depth: W * 2 + 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 12 }), roof, -W - 0.1, Y0 + H + 0.05, 0).rotation.y = PI / 2;
  // 煙囪
  const CH = V(-2.3, Y0 + H + 1.5, 0);
  cyl(0.17, 0.2, 0.55, iron, CH.x, CH.y - 0.33, 0);
  cyl(0.27, 0.2, 0.13, gold, CH.x, CH.y - 0.02, 0);
  const Z = DZ + 0.05;
  // 門
  put(slab(rr(1.5, 2.1, 0.25), 0.09), gold, 0, Y0 + 1.1, Z);
  put(slab(rr(1.32, 1.93, 0.2), 0.11), woodD, 0, Y0 + 1.08, Z);
  for (const x of [-0.33, 0.33]) {
    put(slab(rr(0.48, 0.78, 0.12), 0.02), win, x, Y0 + 1.48, Z + 0.11);
    put(slab(rr(0.48, 0.6, 0.08), 0.03), wood, x, Y0 + 0.6, Z + 0.11);
  }
  box(0.03, 1.9, 0.03, ink, 0, Y0 + 1.08, Z + 0.12);
  for (const x of [-0.09, 0.09]) put(new THREE.SphereGeometry(0.05, 8, 6), gold, x, Y0 + 1.0, Z + 0.16);
  // 窗、窗簾（前後兩面都有，從小路後面看也不會是一片空白）
  for (const s of [1, -1])
    for (const x of s > 0 ? [-2.62, -1.5, 1.5, 2.62] : [-2.4, -0.8, 0.8, 2.4]) {
      const w = new THREE.Group();
      w.position.set(x, Y0 + 1.6, s * Z);
      if (s < 0) w.rotation.y = PI;
      car.add(w);
      w.add(mesh(slab(rr(0.92, 0.92, 0.2), 0.06), gold));
      w.add(mesh(slab(rr(0.78, 0.78, 0.15), 0.03), win, 0, 0, 0.05));
      for (const k of [-1, 1]) {
        const c = mesh(new THREE.ConeGeometry(0.2, 0.62, 8), red, k * 0.27, 0.07, 0.09);
        c.scale.z = 0.2;
        w.add(c);
      }
      w.add(mesh(new THREE.BoxGeometry(0.92, 0.07, 0.16), wood, 0, -0.5, 0.08));
    }
  for (const s of [-1, 1]) put(new THREE.ExtrudeGeometry(star(0.2), { depth: 0.04, bevelEnabled: false }), gold, s * 2.05, Y0 + 0.6, Z);
  // 臉牌：門上方
  const FY = Y0 + H + 0.42;
  put(slab(rr(2.02, 0.74, 0.33), 0.05), gold, 0, FY, DZ + 0.2);
  put(slab(rr(1.88, 0.6, 0.28), 0.09), cream, 0, FY, DZ + 0.2);
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.085, 12, 8), ink, s * 0.33, FY + 0.05, DZ + 0.29).scale.z = 0.4;
    put(new THREE.CircleGeometry(0.12, 16), mat('trBlush', 0xf4a9a4), s * 0.62, FY - 0.05, DZ + 0.3);
  }
  put(new THREE.TorusGeometry(0.12, 0.03, 6, 14, PI), ink, 0, FY + 0.03, DZ + 0.3).rotation.z = PI;
  // 車尾小陽台（右邊）
  for (const z of [1.6, 0.55, -0.55, -1.6]) cyl(0.04, 0.04, 0.85, gold, 4.2, Y0 + 0.45, z, 8);
  box(0.07, 0.07, 3.3, gold, 4.2, Y0 + 0.88, 0);
  for (const z of [-1.6, 1.6]) box(0.8, 0.07, 0.07, gold, 3.82, Y0 + 0.88, z);
  for (const z of [-1.55, 1.55]) cyl(0.05, 0.05, 2.4, gold, 4.2, Y0 + 1.2, z, 8);
  box(1.05, 0.09, 3.7, roof, 3.85, Y0 + 2.42, 0).rotation.z = -0.08;
  cyl(0.02, 0.02, 0.25, iron, 3.95, Y0 + 2.25, 1.2, 6);
  cyl(0.12, 0.14, 0.24, glow('trLamp', 0xffcf78), 3.95, Y0 + 2.05, 1.2, 12);
  // 木台階、花箱
  box(1.8, 0.16, 0.5, wood, 0, 0.42, DZ + 0.35);
  box(1.8, 0.16, 0.5, wood, 0, 0.18, DZ + 0.7);
  for (const x of [-1.5, 1.5]) {
    box(0.7, 0.26, 0.32, wood, x, 0.14, DZ + 0.55);
    for (let i = 0; i < 8; i++) put(new THREE.SphereGeometry(0.09, 8, 6), mat(`trFl${i % 3}`, [0x7fb36e, 0xf7a9bd, 0xf6cf74][i % 3]), x - 0.26 + (i % 4) * 0.17, 0.33 + (i % 2) * 0.08, DZ + 0.5 + (i % 3) * 0.05);
  }
  // 車廂後面的空地：號誌燈、行李堆
  const bz = -DZ - 1.0;
  cyl(0.06, 0.09, 2.3, iron, -2.3, 1.15, bz, 10);
  box(0.36, 0.7, 0.2, ink, -2.3, 2.3, bz);
  put(new THREE.SphereGeometry(0.11, 10, 8), glow('trSigG', 0x8ff0a0), -2.3, 2.45, bz).scale.z = 1.3;
  put(new THREE.SphereGeometry(0.11, 10, 8), red, -2.3, 2.15, bz).scale.z = 1.3;
  [[1.2, 0.25, 0.9, 0.5, wood], [2.05, 0.2, 0.6, 0.4, mat('trBagB', 0x86a9b8)], [1.35, 0.66, 0.6, 0.32, red]].forEach(([x, y, w, h, m]) => box(w, h, 0.5, m, x, y, bz));
  mergeStatic(root, undefined, { thin: true });
  // 煙
  const smoke = mat('trSmoke', 0xffffff, { roughness: 1, transparent: true, opacity: 0.7, depthWrite: false });
  const puffs = [0, 1, 2, 3].map(() => {
    const p = mesh(new THREE.SphereGeometry(0.18, 10, 8), smoke);
    g.add(p);
    return p;
  });
  const place = (time) =>
    puffs.forEach((p, i) => {
      const k = (time * 0.3 + i / puffs.length) % 1;
      p.position.set(CH.x - k * 0.9, CH.y + 0.2 + k * 1.3, car.position.z + Math.sin(k * 5 + i) * 0.1);
      p.scale.setScalar(0.6 + k * 1.4);
    });
  place(0.4);
  tickersOf(g).push((dt, time) => place(time));
}

/** 窗外風景：一張左右接得起來的小圖，所有窗戶共用；往旁邊捲就像車在跑 */
let scenery = null;
function sceneryTex() {
  if (scenery) return scenery;
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#a9d8ee');
  sky.addColorStop(1, '#f7ead0');
  x.fillStyle = sky;
  x.fillRect(0, 0, w, h);
  const hill = (color, base, amp, n, ph) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i <= w; i += 4) x.lineTo(i, base - amp * Math.sin((i / w) * PI * 2 * n + ph));
    x.lineTo(w, h);
    x.fill();
  };
  hill('#b9d3c0', 74, 14, 2, 0);
  hill('#9cc48b', 92, 9, 3, 1);
  x.fillStyle = '#5f8f66';
  for (let i = 0; i < 15; i++) {
    const cx = 14 + i * 34 + ((i * 13) % 9);
    const s = 12 + ((i * 7) % 5) * 3;
    for (const [dy, k] of [[0, 1], [-s * 0.6, 0.75]]) {
      x.beginPath();
      x.moveTo(cx - s * 0.55 * k, 112 + dy);
      x.lineTo(cx, 112 + dy - s * 1.3 * k);
      x.lineTo(cx + s * 0.55 * k, 112 + dy);
      x.fill();
    }
  }
  // 小屋、雲
  x.fillStyle = '#fff6e2';
  x.fillRect(300, 92, 26, 18);
  x.fillStyle = '#d9776a';
  x.beginPath();
  x.moveTo(294, 93);
  x.lineTo(313, 78);
  x.lineTo(332, 93);
  x.fill();
  x.fillStyle = 'rgba(255,255,255,.85)';
  for (const [a, b, r] of [[90, 26, 9], [104, 22, 12], [119, 27, 9], [390, 36, 8], [402, 32, 11], [416, 37, 8]]) {
    x.beginPath();
    x.arc(a, b, r, 0, PI * 2);
    x.fill();
  }
  hill('#86b377', 118, 3, 4, 2);
  scenery = new THREE.CanvasTexture(c);
  scenery.wrapS = THREE.RepeatWrapping;
  scenery.colorSpace = THREE.SRGBColorSpace;
  return scenery;
}

function trainInside(sh, g, { mat, glow, tickersOf, gadget }) {
  const { W, D } = sh;
  const WALL = 2.25;
  const RISE = 0.95;
  const cream = mat('trCreamIn', 0xfff0d6);
  const panel = mat('trPanel', 0x7fae93);
  const gold = mat('trGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('trWood', 0xb98a58);
  const woodD = mat('trWoodD', 0x8d5f3a);
  const velvet = mat('trVelvet', 0xb9594d);
  const red = mat('trRed', 0xc9584c);
  const green = mat('trGreen', 0x4f8468, { roughness: 0.5 });
  const pot = mat('trCup', 0xfffaf0);
  const deco = new THREE.Group();
  g.add(deco);
  // 四面牆、圓頂：每一片都只有朝屋裡的那面看得到（鏡頭在外面也看得進來）
  const plane = (w, h, m, x, y, z, ry = 0) => {
    const o = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z);
    o.rotation.y = ry;
    deco.add(o);
    return o;
  };
  for (const [ry, w, x, z] of [[0, W * 2, 0, -D], [PI, W * 2, 0, D], [PI / 2, D * 2, -W, 0], [-PI / 2, D * 2, W, 0]]) {
    plane(w, WALL, cream, x, WALL / 2, z, ry);
    const nx = Math.sin(ry) * 0.012;
    const nz = Math.cos(ry) * 0.012;
    plane(w, 0.92, panel, x + nx, 0.46, z + nz, ry);
    plane(w, 0.06, gold, x + nx * 2, 0.94, z + nz * 2, ry);
  }
  const arc = [];
  for (let i = 0; i <= 14; i++) arc.push([Math.cos((i / 14) * PI) * D, WALL + Math.sin((i / 14) * PI) * RISE]);
  const vault = new THREE.BufferGeometry();
  const vp = [];
  const uv = [];
  for (let i = 0; i < 14; i++) {
    const [z0, y0] = arc[i];
    const [z1, y1] = arc[i + 1];
    vp.push(-W, y0, z0, -W, y1, z1, W, y1, z1, -W, y0, z0, W, y1, z1, W, y0, z0);
    uv.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
  }
  vault.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  vault.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vault.computeVertexNormals();
  deco.add(mesh(vault, mat('trVault', 0xf6e3c0)));
  const end = new THREE.Shape();
  arc.forEach(([z, y], i) => end[i ? 'lineTo' : 'moveTo'](z, y));
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.ShapeGeometry(end), cream, s * W, 0, 0);
    e.rotation.y = -s * (PI / 2);
    deco.add(e);
  }
  // 門（屋裡這一面）
  const din = mesh(new THREE.ShapeGeometry(rr(1.35, 2.05, 0.2)), woodD, 0, 1.04, D - 0.03);
  din.rotation.y = PI;
  deco.add(din);
  // 窗：後牆 4 扇，外面的風景共用一張圖
  const tex = sceneryTex();
  const view = mat('trView', 0xffffff, {});
  view.map = tex;
  view.emissive.set(0xffffff);
  view.emissiveMap = tex;
  view.emissiveIntensity = 0.55;
  for (const x of [-2.4, -0.8, 0.8, 2.4]) {
    const w = new THREE.Group();
    w.position.set(x, 1.55, -D + 0.03);
    deco.add(w);
    const p = new THREE.PlaneGeometry(1.06, 0.84);
    const a = p.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, (x + (a.getX(i) - 0.5) * 1.06) / 3.4, a.getY(i));
    w.add(mesh(p, view));
    for (const s of [-1, 1]) {
      w.add(mesh(new THREE.BoxGeometry(0.07, 0.98, 0.06), gold, s * 0.56, 0, 0.02));
      w.add(mesh(new THREE.BoxGeometry(1.19, 0.07, 0.06), gold, 0, s * 0.455, 0.02));
      const c = mesh(new THREE.ConeGeometry(0.19, 0.95, 8), red, s * 0.5, 0.02, 0.07);
      c.scale.z = 0.3;
      w.add(c);
    }
    w.add(mesh(new THREE.BoxGeometry(1.35, 0.035, 0.035), gold, 0, 0.53, 0.1));
  }
  // 行李架
  for (const x of [-1.95, 1.95]) {
    deco.add(mesh(new THREE.BoxGeometry(1.9, 0.04, 0.42), gold, x, 2.3, -D + 0.22));
    [[-0.5, 0.55, wood], [0.12, 0.4, mat('trBagB', 0x86a9b8)], [0.6, 0.36, velvet]].forEach(([o, w, m]) => deco.add(mesh(new THREE.BoxGeometry(w, 0.28, 0.28), m, x + o, 2.46, -D + 0.2)));
  }
  mergeStatic(deco);

  // 💺 對坐座位（靠左後角）：中間一張小桌
  const bay = new THREE.Group();
  const BX = -W + 1.4;
  const BZ = -D + 0.55;
  bay.position.set(BX, 0, BZ);
  bay.userData.fix = true;
  g.add(bay);
  const bb = (w, h, d, m, x, y, z) => bay.add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));
  for (const s of [-1, 1]) {
    bb(0.58, 0.18, 0.92, woodD, s * 0.86, 0.1, 0);
    bb(0.62, 0.14, 0.96, velvet, s * 0.86, 0.25, 0);
    bb(0.14, 0.82, 0.96, velvet, s * 1.17, 0.6, 0);
    bb(0.18, 0.06, 1.0, gold, s * 1.17, 1.03, 0);
    (g.userData.seats ??= []).push({ x: BX, z: BZ, dx: s * 0.82, dz: 0.05, y: 0.3, a: -s * (PI / 2) });
    (g.userData.solids ??= []).push({ x: BX, z: BZ, dx: s * 0.95, dz: 0, r: 0.35 });
  }
  bb(0.5, 0.05, 0.6, wood, 0, 0.62, -0.18);
  bay.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 8), gold, 0, 0.3, -0.18));
  bay.add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 12), pot, -0.1, 0.7, -0.05));
  bay.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10), gold, 0.12, 0.7, -0.28));
  bay.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), glow('trLamp', 0xffcf78), 0.12, 0.83, -0.28));
  mergeStatic(bay);

  // 兩盞吊燈（開車時會晃）
  const lamps = [-1.1, 1.1].map((x) => {
    const l = new THREE.Group();
    l.position.set(x, WALL + RISE * 0.86, -1.6);
    l.userData.fix = 'size'; // 只固定大小，位置照著放大
    l.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 6), gold, 0, -0.2, 0));
    l.add(mesh(new THREE.SphereGeometry(0.15, 12, 10), glow('trLamp', 0xffcf78), 0, -0.52, 0));
    g.add(l);
    return l;
  });

  // 🚂 發車拉桿
  const desk = new THREE.Group();
  const DX = 0.85;
  const DZ = -D + 0.5;
  desk.position.set(DX, 0, DZ);
  desk.userData.fix = true;
  g.add(desk);
  const base = new THREE.Group();
  desk.add(base);
  base.add(mesh(new THREE.BoxGeometry(0.95, 0.78, 0.5), green, 0, 0.41, 0));
  base.add(mesh(new THREE.BoxGeometry(1.05, 0.07, 0.6), wood, 0, 0.83, 0));
  const dial = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), pot, -0.2, 0.56, 0.26);
  dial.rotation.x = PI / 2;
  base.add(dial);
  base.add(mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20), gold, -0.2, 0.56, 0.28));
  base.add(mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.15, 14), gold, -0.24, 0.94, 0));
  mergeStatic(base);
  const needle = new THREE.Group();
  needle.position.set(-0.2, 0.56, 0.3);
  needle.add(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.015), red, 0, 0.05, 0));
  desk.add(needle);
  const lever = new THREE.Group();
  lever.position.set(0.2, 0.86, 0);
  lever.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 8), gold, 0, 0.26, 0));
  lever.add(mesh(new THREE.SphereGeometry(0.08, 12, 8), red, 0, 0.54, 0));
  desk.add(lever);
  (g.userData.solids ??= []).push({ x: DX, z: DZ, dx: 0, dz: 0, r: 0.4 });
  const RUN = 10; // 跑幾秒
  let go = -1;
  lever.userData.pop = () => {
    if (go >= 0) return false;
    go = 0;
    return true;
  };
  const idle = (sp, time) => {
    lever.rotation.z = 0.45 - sp * 0.9;
    needle.rotation.z = 1.1 - sp * 2.2 + (sp > 0.2 ? Math.sin(time * 22) * 0.04 : 0);
    lamps.forEach((l, i) => (l.rotation.z = Math.sin(time * 3.2 + i) * 0.14 * sp));
  };
  idle(0, 0);
  tickersOf(g).push((dt, time) => {
    if (go < 0) return;
    go += dt;
    const sp = ease(clamp(go / 1.6)) * (1 - ease(clamp((go - RUN + 1.8) / 1.8)));
    tex.offset.x = (tex.offset.x + dt * sp * 0.24) % 1;
    idle(sp, time);
    if (go >= RUN) (go = -1), idle(0, time);
  });
  gadget(g, 'trainlever', DX, DZ + 0.8, lever, true);

  // 🎫 剪票機（靠右後角）
  const punch = new THREE.Group();
  const KX = W - 0.65;
  punch.position.set(KX, 0, DZ);
  punch.userData.fix = true;
  g.add(punch);
  const pb = new THREE.Group();
  punch.add(pb);
  pb.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.74, 18), mat('trPost', 0xf3e3c6), 0, 0.37, 0));
  pb.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 18), gold, 0, 0.77, 0));
  mergeStatic(pb);
  const head = new THREE.Group();
  head.position.set(0, 0.94, 0);
  head.add(mesh(new THREE.BoxGeometry(0.36, 0.28, 0.28), red));
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), mat('trInk', 0x3f2c1d), s * 0.08, 0.05, 0.145));
  head.add(mesh(new THREE.BoxGeometry(0.28, 0.025, 0.02), mat('trInk', 0x3f2c1d), 0, -0.05, 0.142));
  punch.add(head);
  const ticket = new THREE.Group();
  ticket.add(mesh(new THREE.BoxGeometry(0.22, 0.012, 0.36), mat('trTicket', 0xfff3c8)));
  ticket.add(mesh(new THREE.BoxGeometry(0.22, 0.014, 0.05), red, 0, 0, 0.1));
  ticket.visible = false;
  punch.add(ticket);
  let clip = -1;
  head.userData.pop = () => {
    if (clip >= 0) return false;
    clip = 0;
    return true;
  };
  tickersOf(g).push((dt) => {
    if (clip < 0) return;
    clip += dt;
    // 喀嚓：機器往下壓一下 → 吐出車票 → 車票飛起來消失
    head.scale.y = 1 - Math.sin(clamp(clip / 0.3) * PI) * 0.25;
    const out = ease(clamp((clip - 0.25) / 0.45));
    const fly = clamp((clip - 1.7) / 0.7);
    ticket.visible = clip > 0.25 && fly < 1;
    ticket.position.set(0, 0.89 + fly * 0.7, 0.02 + out * 0.3);
    ticket.rotation.set(0.3 * out + fly * 1.0, fly * 2.5, 0);
    ticket.scale.setScalar(1 - fly * 0.6);
    if (clip > 2.6) clip = -1;
  });
  gadget(g, 'ticketpunch', KX - 0.1, DZ + 0.8, head, true);
}
