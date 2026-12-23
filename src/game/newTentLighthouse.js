import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 🗼 燈塔小屋（作者 12/23 定案，星空月票 600 🌰）
 *   外面：白色圓屋＋藍色尖屋頂，右後方紅白條紋高塔（有臉），塔頂的燈慢慢轉
 *   屋裡：圓形一樓擺家具，後牆中間通到高塔：旋轉樓梯真的可以爬到瞭望台（走法在 homeRoom.js 的「塔」）
 *   擴建：只有一樓變大，塔大小不變、一直貼著後牆
 *   營地裡塔是另外一組（buildLighthouseTower），鏡頭被擋住時會變半透明，不擋後面的鄰居
 */
const { PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 屋裡的塔：中心在後牆外面 back 公尺；樓梯從 phi0 開始（0＝朝門口，往右、往後轉），走 sweep 弧度到 H 高的瞭望台 */
export const TOWER = { back: 0.75, r: 1.55, walk: 0.95, phi0: 0.75, sweep: 2 * PI + 1.25, H: 3.9, deck0: 2.0, deck1: 4.35, open: 1.3 };

const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, PI, false);
  s.closePath();
  return s;
};
const slab = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k));

/** 紅白救生圈 */
function buoy(mat, R) {
  const b = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const t = mesh(new THREE.TorusGeometry(R, R * 0.3, 8, 6, PI / 4 + 0.01), i % 2 ? mat('lhRed', 0xd9574f, { roughness: 0.55 }) : mat('lhWhite', 0xfffaf0, { roughness: 0.55 }));
    t.rotation.z = (i * PI) / 4;
    b.add(t);
  }
  return b;
}
/** 往兩邊照的淡光 */
function beams(len, r, opacity) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const g = new THREE.Group();
  for (const d of [-1, 1]) {
    const c = mesh(new THREE.ConeGeometry(r, len, 20, 1, true), m, d * (len / 2 + 0.2), 0, 0);
    c.rotation.z = (d * PI) / 2;
    g.add(c);
  }
  g.userData.beam = m;
  return g;
}

export function buildLighthouse(sh, add, outside, g, kit, { noTower = false } = {}) {
  if (!outside) return lighthouseInside(sh, g, kit);
  hut(sh, g, kit);
  if (!noTower) {
    const t = buildLighthouseTower(kit);
    g.add(t);
    kit.tickersOf(g).push((dt, time) => t.userData.tick(dt, time));
  }
}

function hut(sh, g, { mat, glow }) {
  const white = mat('lhWhite', 0xfffaf0, { roughness: 0.55 });
  const blue = mat('lhBlue', 0x4d86b8, { roughness: 0.5 });
  const blueD = mat('lhBlueD', 0x35648f);
  const gold = mat('lhGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('lhWood', 0xb98a58);
  const woodD = mat('lhWoodD', 0x8d5f3a);
  const win = glow('lhWin', 0xffdc92);
  const root = new THREE.Group();
  g.add(root);
  const put = (geo, m, x, y, z) => {
    const o = mesh(geo, m, x, y, z);
    root.add(o);
    return o;
  };
  const cyl = (a, b, h, m, x, y, z, n = 14) => put(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const C = 0.45; // 圓屋中心往門口挪
  cyl(3.5, 3.65, 0.16, mat('lhSand', 0xd9c8a4), 0, 0.08, 0, 36);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    if (Math.cos(a) > 0.85) continue;
    const r = 0.24 + 0.08 * (i % 3);
    put(new THREE.IcosahedronGeometry(r, 1), mat(`lhRock${i % 3}`, [0xa9a79f, 0xbdb9ae, 0x96978f][i % 3], { flatShading: true }), Math.sin(a) * 3.5, 0.14, Math.cos(a) * 3.5).scale.y = 0.7;
  }
  cyl(2.8, 2.9, 2.3, white, 0, 1.3, C, 40);
  cyl(2.92, 2.95, 0.38, blue, 0, 0.35, C, 40);
  cyl(2.85, 2.85, 0.09, blue, 0, 2.3, C, 40);
  put(new THREE.ConeGeometry(3.35, 1.95, 40), blue, 0, 3.4, C);
  cyl(3.37, 3.31, 0.13, blueD, 0, 2.44, C, 40);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    put(new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.sin(a) * 3.33, 2.5, C + Math.cos(a) * 3.33), V(Math.sin(a) * 0.35, 4.2, C + Math.cos(a) * 0.35)), 1, 0.025, 5), blueD, 0, 0, 0);
  }
  // 門
  const dz = sh.R - 0.55;
  put(slab(arch(0.84, 1.1), 0.5), white, 0, 0.16, dz);
  put(slab(arch(0.66, 1.1), 0.05), blue, 0, 0.16, dz + 0.48);
  put(new THREE.TorusGeometry(0.75, 0.08, 8, 22, PI), woodD, 0, 1.26, dz + 0.52);
  for (const x of [-0.75, 0.75]) cyl(0.08, 0.08, 1.1, woodD, x, 0.71, dz + 0.52, 10);
  for (const x of [-0.3, 0, 0.3]) put(new THREE.BoxGeometry(0.025, 1.35, 0.02), blueD, x, 0.85, dz + 0.54);
  put(new THREE.CircleGeometry(0.2, 18), win, 0, 1.35, dz + 0.56);
  put(new THREE.TorusGeometry(0.2, 0.04, 6, 18), gold, 0, 1.35, dz + 0.56);
  put(new THREE.SphereGeometry(0.06, 8, 6), gold, 0.44, 0.8, dz + 0.57);
  put(new THREE.BoxGeometry(1.8, 0.16, 0.5), wood, 0, 0.08, sh.R + 0.2);
  // 圓窗、救生圈
  for (const k of [-0.88, 0.88]) {
    const w = new THREE.Group();
    w.position.set(Math.sin(k) * 2.88, 1.42, C + Math.cos(k) * 2.88);
    w.rotation.y = k;
    root.add(w);
    w.add(mesh(new THREE.CircleGeometry(0.42, 22), win));
    w.add(mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), blueD, 0, 0, 0.02));
    w.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.04), white, 0, 0, 0.02));
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.8, 0.04), white, 0, 0, 0.02));
  }
  const b = buoy(mat, 0.27);
  b.position.set(Math.sin(-0.42) * 2.97, 1.45, C + Math.cos(-0.42) * 2.97);
  b.rotation.y = -0.42;
  root.add(b);
  // 船錨、木樁
  const am = mat('lhAnchor', 0x55697e, { metalness: 0.3 });
  const an = new THREE.Group();
  an.scale.setScalar(0.8);
  an.position.set(-1.6, 0.47, sh.R + 0.05);
  an.rotation.set(-0.2, -0.2, 0.18);
  an.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 8), am));
  const hook = mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16, PI), am, 0, -0.12, 0);
  hook.rotation.z = PI;
  an.add(hook, mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), am, 0, 0.32, 0), mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 14), am, 0, 0.6, 0));
  root.add(an);
  for (const [x, h] of [[2.3, 0.6], [2.62, 0.42]]) cyl(0.13, 0.14, h, wood, x, h / 2, 3.0, 12);
  mergeStatic(root, undefined, { thin: true });
}

/** 外面的高塔：材質自己一份（營地裡可以單獨變半透明）；userData.tick、userData.flash()、userData.fade(0～1) */
export function buildLighthouseTower() {
  const own = {};
  const mat = (k, color, extra = {}) => (own[k] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, ...extra }));
  const white = mat('w', 0xfffaf0);
  const red = mat('r', 0xd9574f);
  const blue = mat('b', 0x4d86b8);
  const iron = mat('i', 0x3f4550, { metalness: 0.3 });
  const ink = mat('k', 0x4a3426);
  const lamp = (own.lamp = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true }));
  const win = (own.win = new THREE.MeshBasicMaterial({ color: 0xffdc92, transparent: true }));
  const T = new THREE.Group();
  T.position.set(1.5, 0, -1.75);
  const body = new THREE.Group();
  T.add(body);
  const put = (geo, m, x, y, z) => {
    const o = mesh(geo, m, x, y, z);
    body.add(o);
    return o;
  };
  const cyl = (a, b, h, m, x, y, z, n = 28) => put(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
  const H = 5.75;
  const r = (y) => 1.3 - 0.38 * (y / H);
  const n = 7;
  for (let i = 0; i < n; i++) cyl(r(((i + 1) * H) / n), r((i * H) / n), H / n, i % 2 ? red : white, 0, ((i + 0.5) * H) / n, 0);
  cyl(1.35, 1.0, 0.22, iron, 0, H + 0.1, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    cyl(0.025, 0.025, 0.5, iron, Math.sin(a) * 1.28, H + 0.45, Math.cos(a) * 1.28, 5);
  }
  for (const y of [0.45, 0.7]) put(new THREE.TorusGeometry(1.28, 0.03, 6, 30), iron, 0, H + y, 0).rotation.x = PI / 2;
  cyl(0.66, 0.7, 0.28, white, 0, H + 0.34, 0, 22);
  const LY = H + 0.88;
  cyl(0.38, 0.38, 0.8, lamp, 0, LY, 0, 18);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    cyl(0.03, 0.03, 0.85, iron, Math.sin(a) * 0.62, LY, Math.cos(a) * 0.62, 5);
  }
  cyl(0.8, 0.8, 0.09, blue, 0, H + 1.33, 0, 22);
  put(new THREE.ConeGeometry(0.8, 0.7, 24), blue, 0, H + 1.7, 0);
  put(new THREE.SphereGeometry(0.12, 10, 8), mat('g', 0xe2b457), 0, H + 2.1, 0);
  // 臉、小圓窗（貼在塔的正面）
  const stick = (o, x, y, out) => {
    const R = r(y);
    const a = Math.asin(x / R);
    const h = new THREE.Group();
    h.position.set(Math.sin(a) * (R + out), y, Math.cos(a) * (R + out));
    h.rotation.y = a;
    h.add(o);
    body.add(h);
  };
  const fy = (H / n) * 4.52; // 白色那一段
  for (const k of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.085, 10, 8), ink);
    e.scale.z = 0.4;
    stick(e, k * 0.27, fy, 0.01);
    stick(mesh(new THREE.CircleGeometry(0.12, 16), mat('p', 0xf4a9a4)), k * 0.52, fy - 0.13, 0.03);
  }
  const sm = mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 12, PI), ink);
  sm.rotation.z = PI;
  stick(sm, 0, fy - 0.03, 0.02);
  stick(mesh(new THREE.CircleGeometry(0.2, 18), win), 0, fy - 0.82, 0.04);
  stick(mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 18), blue), 0, fy - 0.82, 0.04);
  mergeStatic(body, undefined, { thin: true });
  const beam = beams(6, 0.9, 0.13);
  beam.position.y = LY;
  T.add(beam);
  let flash = 0;
  let spin = 0.6;
  let alpha = 1;
  T.userData.flash = () => (flash = 8);
  T.userData.fade = (want, dt) => {
    if (Math.abs(alpha - want) < 0.01) return;
    alpha += (want - alpha) * Math.min(1, dt * 6);
    for (const m of Object.values(own)) (m.opacity = alpha), (m.depthWrite = alpha > 0.9);
  };
  T.userData.tick = (dt) => {
    flash = Math.max(0, flash - dt);
    const k = clamp(flash);
    spin += dt * (0.35 + k * 1.6);
    beam.rotation.y = spin;
    beam.userData.beam.opacity = (0.13 + k * 0.22) * alpha;
  };
  beam.rotation.y = spin;
  T.userData.free = () => {
    T.traverse((o) => !o.userData.keepGeo && o.geometry?.dispose()); // 大家共用的形狀留著
    for (const m of [...Object.values(own), beam.userData.beam]) m.dispose();
  };
  return T;
}

function lighthouseInside(sh, g, { mat, glow, tickersOf, gadget }) {
  const { R } = sh;
  const WALL = 2.5;
  const back = { side: THREE.BackSide };
  const wallM = mat('lhWallIn', 0xfff6e6, back);
  const blueIn = mat('lhBlueIn', 0x7fb0cf, back);
  const lineIn = mat('lhLineIn', 0xffffff, back);
  const roofIn = mat('lhRoofIn', 0x9cc3dc, back);
  const gold = mat('lhGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('lhWood', 0xb98a58);
  const woodD = mat('lhWoodD', 0x8d5f3a);
  const iron = mat('lhIron', 0x3f4550, { metalness: 0.3, roughness: 0.5 });
  const lampM = (g.userData.lampM = new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  // 一樓的圓牆：後面留一個固定寬度的開口通到塔（擴建放大 k 倍時，開口不要跟著變寬 → 每次照 k 重做）
  const walls = new THREE.Group();
  g.add(walls);
  const fit = (k = 1) => {
    for (const c of walls.children) c.geometry.dispose();
    walls.clear();
    const op = Math.asin(TOWER.open / (R * k));
    const ring = (r0, r1, h, y, gap, m) => walls.add(mesh(new THREE.CylinderGeometry(r1, r0, h, 44, 1, true, PI + gap, PI * 2 - gap * 2), m, 0, y + h / 2, 0));
    ring(R, R, WALL, 0, op, wallM);
    ring(R - 0.02, R - 0.02, 0.8, 0, op, blueIn);
    ring(R - 0.035, R - 0.035, 0.07, 0.8, op, lineIn);
    ring(R + 0.02, 1.8, 1.05, WALL, 0.52, roofIn);
  };
  fit(1);
  g.userData.fit = fit;
  // 門（屋裡這一面）、後面兩扇圓窗、救生圈
  const din = mesh(new THREE.ShapeGeometry(arch(0.66, 1.15), 14), mat('lhBlue', 0x4d86b8, { roughness: 0.5 }), 0, 0, R - 0.02);
  din.rotation.y = PI;
  g.add(din);
  const deco = new THREE.Group();
  g.add(deco);
  const onWall = (o, a, y, gap) => {
    o.position.set(Math.sin(a) * (R - gap), y, Math.cos(a) * (R - gap));
    o.rotation.y = a + PI;
    deco.add(o);
  };
  for (const a of [PI * 0.68, PI * 1.32]) {
    const w = new THREE.Group();
    w.add(mesh(new THREE.CircleGeometry(0.42, 24), glow('lhNight', 0x33506e)));
    w.add(mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 26), gold, 0, 0, 0.02));
    for (let i = 0; i < 4; i++) w.add(mesh(new THREE.CircleGeometry(0.025, 6), glow('lhStar', 0xfff3c0), -0.2 + i * 0.13, 0.1 - ((i * 7) % 3) * 0.12, 0.01));
    onWall(w, a, 1.55, 0.08);
  }
  onWall(buoy(mat, 0.24), PI * 1.17, 1.75, 0.12);
  mergeStatic(deco);

  // ───── 高塔（大小固定，貼著後牆）─────
  const tw = new THREE.Group();
  tw.position.set(0, 0, -R - TOWER.back);
  tw.userData.fix = true;
  g.add(tw);
  const st = new THREE.Group();
  tw.add(st);
  const { r, H, phi0, sweep } = TOWER;
  const TOP = H + 2.1;
  const stripes = [mat('lhStripeA', 0xfff6e6, back), mat('lhStripeB', 0xe78f86, back)];
  for (let i = 0; i < 9; i++) {
    const h = TOP / 9;
    st.add(mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true), stripes[i % 2], 0, h * (i + 0.5), 0));
  }
  const floor = mesh(new THREE.CircleGeometry(r, 32), wood, 0, 0.002, 0);
  floor.rotation.x = -PI / 2;
  st.add(floor);
  st.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, H - 0.06, 14), wood, 0, H / 2 - 0.03, 0));
  // 旋轉樓梯
  const N = 26;
  const at = (phi, rad, y) => V(Math.sin(phi) * rad, y, Math.cos(phi) * rad);
  for (let i = 0; i < N; i++) {
    const phi = phi0 + ((i + 0.5) / N) * sweep;
    const y = ((i + 1) / N) * H;
    const s = mesh(new THREE.BoxGeometry(0.4, 0.07, 1.36), wood);
    s.position.copy(at(phi, 0.78, y - 0.05));
    s.rotation.y = phi;
    st.add(s);
    if (i % 2 === 0) st.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6), gold, ...at(phi, 1.4, y + 0.28).toArray()));
  }
  const rail = [];
  for (let i = 0; i <= 40; i++) rail.push(at(phi0 + (i / 40) * sweep, 1.4, 0.62 + (i / 40) * H));
  st.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 110, 0.03, 6), gold));
  // 瞭望台（後半圈）
  const { deck0, deck1 } = TOWER;
  const deck = new THREE.Shape();
  deck.moveTo(0, 0);
  for (let i = 0; i <= 24; i++) {
    const a = deck0 + (i / 24) * (deck1 + 0.12 - deck0);
    deck.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  deck.closePath();
  const dk = mesh(new THREE.ExtrudeGeometry(deck, { depth: 0.09, bevelEnabled: false }), woodD, 0, H - 0.09, 0);
  dk.rotation.x = -PI / 2;
  st.add(dk);
  for (const rad of [0.25, 0.65, 1.05, 1.42]) st.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), gold, ...at(deck1 + 0.08, rad, H + 0.25).toArray()));
  st.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(at(deck1 + 0.08, 0.12, H + 0.5), at(deck1 + 0.08, 1.45, H + 0.5)), 1, 0.028, 6), gold));
  // 塔頂的燈
  const LP = at(4.0, 1.05, H);
  st.add(mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.32, 18), iron, LP.x, H + 0.16, LP.z));
  st.add(mesh(new THREE.ConeGeometry(0.29, 0.22, 18), mat('lhBlue', 0x4d86b8, { roughness: 0.5 }), LP.x, H + 0.94, LP.z));
  // 望遠鏡
  const TP = at(2.72, 1.02, H);
  const legs = new THREE.Group();
  legs.position.copy(TP);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    const q = mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.6, 6), wood, Math.sin(a) * 0.1, 0.28, Math.cos(a) * 0.1);
    q.rotation.set(-Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32);
    legs.add(q);
  }
  st.add(legs);
  mergeStatic(st);
  const lamp = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 16), lampM, LP.x, H + 0.57, LP.z);
  tw.add(lamp);
  const beam = beams(0.62, 0.24, 0.12);
  beam.position.copy(lamp.position);
  tw.add(beam);
  const light = new THREE.PointLight(0xffd59a, 5, 7, 1.5);
  light.position.set(0, H + 1.3, 0.5);
  tw.add(light);
  // 瞭望台的圓窗：望遠鏡看到的東西會從窗外經過
  const W = new THREE.Group();
  W.position.copy(at(PI * 0.94, r - 0.09, H + 1.12));
  W.rotation.y = PI * 0.94 + PI;
  tw.add(W);
  const frame = new THREE.Group();
  frame.add(mesh(new THREE.CircleGeometry(0.42, 28), glow('lhSea', 0x2c4763)));
  const sea = new THREE.Shape();
  sea.absarc(0, 0, 0.42, PI + 0.25, PI * 2 - 0.25, false);
  sea.closePath();
  frame.add(mesh(new THREE.ShapeGeometry(sea, 20), glow('lhWave', 0x3f6f94), 0, 0, 0.004));
  frame.add(mesh(new THREE.CircleGeometry(0.075, 16), glow('lhMoon', 0xfff0b8), 0.17, 0.2, 0.006));
  for (let i = 0; i < 5; i++) frame.add(mesh(new THREE.CircleGeometry(0.013, 6), glow('lhStar', 0xfff3c0), -0.28 + i * 0.09, 0.06 + ((i * 5) % 3) * 0.09, 0.006));
  frame.add(mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 28), gold, 0, 0, 0.03));
  mergeStatic(frame);
  W.add(frame);
  const flat = (pts, m) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    s.closePath();
    return mesh(new THREE.ShapeGeometry(s), m);
  };
  const boat = new THREE.Group();
  boat.add(flat([[-0.1, 0], [0.1, 0], [0.07, -0.05], [-0.07, -0.05]], glow('lhBoat', 0xd98a5a)), flat([[0.005, 0.01], [0.005, 0.15], [0.09, 0.01]], glow('lhSail', 0xfff6e6)), flat([[-0.01, 0.01], [-0.01, 0.12], [-0.06, 0.01]], glow('lhSailR', 0xe78f86)));
  const whale = new THREE.Group();
  const wb = mesh(new THREE.CircleGeometry(0.1, 18, 0, PI), glow('lhWhale', 0x8fc1dc));
  wb.scale.set(1.3, 0.8, 1);
  whale.add(wb, flat([[-0.12, 0.01], [-0.2, 0.1], [-0.15, 0.09], [-0.12, 0.13], [-0.09, 0.02]], glow('lhWhale', 0x8fc1dc)), mesh(new THREE.CircleGeometry(0.01, 6), glow('lhEye', 0x24384a), 0.07, 0.03, 0.001));
  for (const k of [-1, 0, 1]) whale.add(flat([[k * 0.02 - 0.006, 0.09], [k * 0.05, 0.17], [k * 0.02 + 0.006, 0.09]], glow('lhSpout', 0xe6f6ff)));
  const meteor = new THREE.Group();
  meteor.add(mesh(new THREE.CircleGeometry(0.022, 10), glow('lhMoon', 0xfff0b8)), flat([[0, 0.016], [0, -0.016], [0.2, 0.09]], glow('lhTail', 0xffe9a8)));
  const things = { boat, whale, meteor };
  for (const o of Object.values(things)) (o.visible = false), (o.position.z = 0.012), W.add(o);
  // 望遠鏡筒
  const tube = new THREE.Group();
  tube.position.set(TP.x, H + 0.66, TP.z);
  tube.rotation.y = PI * 0.94 - PI / 2;
  const barrel = mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.55, 14), gold);
  barrel.rotation.z = -PI / 2 + 0.3;
  tube.add(barrel);
  tw.add(tube);
  let see = -1;
  let what = 'boat';
  tube.userData.pop = () => {
    if (see >= 0) return false;
    see = 0;
    what = ['boat', 'whale', 'meteor'][Math.floor(Math.random() * 3)];
    return what;
  };
  // 🛞 舵輪（一樓右後）：轉一圈，塔頂的燈變亮
  const helm = new THREE.Group();
  const HX = 1.95;
  const HZ = -Math.sqrt((R - 0.6) ** 2 - HX * HX);
  helm.position.set(HX, 0, HZ);
  helm.rotation.y = -0.5;
  helm.userData.fix = true;
  g.add(helm);
  const post = new THREE.Group();
  post.add(mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.72, 16), woodD, 0, 0.36, 0));
  mergeStatic(post);
  helm.add(post);
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.98, 0.14);
  wheel.add(mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 26), wood));
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const q = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.48, 6), wood, Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0);
    q.rotation.z = -a;
    wheel.add(q);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 14), gold);
  hub.rotation.x = PI / 2;
  wheel.add(hub);
  mergeStatic(wheel);
  helm.add(wheel);
  let turn = -1;
  wheel.userData.pop = () => {
    if (turn >= 0) return false;
    turn = 0;
    return true;
  };
  tickersOf(g).push((dt, time) => {
    if (turn >= 0) turn += dt;
    const k = turn < 0 ? 0 : ease(clamp((turn - 0.6) / 0.8)) * (1 - ease(clamp((turn - 7) / 1)));
    wheel.rotation.z = turn < 0 ? 0 : -ease(clamp(turn / 1.8)) * PI * 2;
    beam.rotation.y += dt * (0.4 + k * 2.2);
    beam.userData.beam.opacity = 0.1 + k * 0.25;
    lampM.color.setHex(k > 0.3 ? 0xfff2c0 : 0xffd98a);
    light.intensity = 5 + k * 7;
    if (turn > 8) turn = -1;
    if (see >= 0) {
      see += dt;
      const u = clamp(see / 4.5);
      const o = things[what];
      o.visible = u < 1;
      const side = Math.sin(u * PI); // 進出窗框時縮小，不會突然冒出來
      if (what === 'meteor') o.position.set(0.24 - u * 0.5, 0.3 - u * 0.3, 0.012);
      else o.position.set(-0.27 + u * 0.54, (what === 'whale' ? -0.12 : -0.08) + Math.sin(time * 2.4) * 0.012, 0.012);
      o.scale.setScalar(clamp(side * 3));
      if (u >= 1) see = -1;
    }
  });
  const [ha, hr] = [Math.atan2(HX, HZ), Math.hypot(HX, HZ) - 0.75];
  gadget(g, 'lightwheel', Math.sin(ha) * hr, Math.cos(ha) * hr, wheel, true);
  (g.userData.solids ??= []).push({ x: HX, z: HZ, dx: 0, dz: 0, r: 0.25 });
  gadget(g, 'towerscope', 0, -R - TOWER.back, tube, true);
  Object.assign(g.userData.gadgets[g.userData.gadgets.length - 1], { dx: TP.x * 0.75, dz: TP.z * 0.75, loft: true });
}
