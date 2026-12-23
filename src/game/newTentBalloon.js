import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 🎈 熱氣球小屋（作者 12/23 定案，大家都能買 1,500 🌰，2/3 開賣，有二樓）
 *   外面：藤編圓籃小屋＋綠葉屋頂，上面一顆有笑臉的大熱氣球（紅黃綠白條紋），輕輕上下飄
 *   屋裡：圓角的方形籃子（格子、樓梯、二樓跟雙層小木屋一樣），屋頂中間有圓洞，抬頭看進氣球裡面
 *   互動：🔥 拉繩（火變大、窗外的雲往下跑，營地裡的氣球也會飛高）、💺 二樓雙人看星座位（坐下後氣球變透明，看到滿天星星）
 *   營地裡氣球是另外一組（buildBalloonTop），鏡頭被擋住時會變半透明，不擋後面的鄰居
 */
const { PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FLY = 10; // 飛幾秒
const STRIPE = [0xe0685c, 0xf5c451, 0x7fb37a, 0xfff3dc];
const FLAG = [0xe0685c, 0xf5c451, 0x7fb37a, 0xfff3dc, 0x7fb0cf];
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k));
const flying = (t) => (t < 0 ? 0 : ease(clamp(t / 1.5)) * (1 - ease(clamp((t - FLY + 2) / 2))));

const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const shape = (f) => {
  const s = new THREE.Shape();
  f(s);
  s.closePath();
  return s;
};
const arch = (w, h) => shape((s) => (s.moveTo(-w, 0), s.lineTo(w, 0), s.lineTo(w, h), s.absarc(0, h, w, 0, PI, false)));
const heart = (k) =>
  shape((s) => {
    s.moveTo(0, -k);
    s.bezierCurveTo(-k * 1.7, k * 0.1, -k * 0.9, k * 1.25, 0, k * 0.45);
    s.bezierCurveTo(k * 0.9, k * 1.25, k * 1.7, k * 0.1, 0, -k);
  });
const flagGeo = (k) => new THREE.ShapeGeometry(shape((s) => (s.moveTo(-k, 0), s.lineTo(0, -k * 1.9), s.lineTo(k, 0))));
const slab = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 });
const uvTimes = (geo, u, v) => {
  const a = geo.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v);
  return geo;
};
const rope = (a, b, r) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 5);

let wick = null;
/** 藤編的花紋（一格直、一格橫） */
function wickTex() {
  if (wick) return wick;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#a87443';
  x.fillRect(0, 0, 128, 128);
  const bar = (a, b, w, h, col) => ((x.fillStyle = col), x.beginPath(), x.roundRect ? x.roundRect(a, b, w, h, 7) : x.rect(a, b, w, h), x.fill());
  for (let i = 0; i < 4; i++) {
    const X = (i % 2) * 64;
    const Y = (i >> 1) * 64;
    const flat = (i + (i >> 1)) % 2;
    for (let k = 0; k < 3; k++) {
      const o = 3 + k * 20.5;
      flat ? bar(X + 2, Y + o, 60, 18, ['#dcae70', '#e6bd82', '#d4a464'][k]) : bar(X + o, Y + 2, 18, 60, ['#dcae70', '#e6bd82', '#d4a464'][k]);
      flat ? bar(X + 12, Y + o + 3, 40, 5, 'rgba(255,236,196,.4)') : bar(X + o + 3, Y + 12, 5, 40, 'rgba(255,236,196,.4)');
    }
  }
  wick = new THREE.CanvasTexture(c);
  wick.colorSpace = THREE.SRGBColorSpace;
  wick.wrapS = wick.wrapT = THREE.RepeatWrapping;
  return wick;
}

/** 氣球側面的曲線：h 0（底）～1（頂）→ 半徑比例 */
const MID = 0.56;
const fat = (h) => (h > MID ? Math.sqrt(Math.max(0, 1 - ((h - MID) / (1 - MID)) ** 2)) : 0.36 + 0.64 * Math.sin(((h / MID) * PI) / 2) ** 0.95);
/** 一瓣一瓣的氣球布：回傳 4 種顏色各一塊 */
function gores(R, H, mats, puff = 0.035) {
  const N = 16;
  const ROW = 22;
  const W = 4;
  const hs = [];
  for (let i = 0; i <= ROW; i++) hs.push(i < 10 ? (MID * i) / 10 : MID + (1 - MID) * Math.sin(((i - 10) / (ROW - 10)) * (PI / 2)));
  return mats.map((m, c) => {
    const pos = [];
    const idx = [];
    for (let k = c; k < N; k += 4) {
      const base = pos.length / 3;
      for (const h of hs)
        for (let w = 0; w <= W; w++) {
          const a = ((k - 0.5 + w / W) * PI * 2) / N;
          const r = R * fat(h) * (1 + puff * Math.sin((w / W) * PI));
          pos.push(Math.sin(a) * r, H * h, Math.cos(a) * r);
        }
      for (let i = 0; i < ROW; i++)
        for (let w = 0; w < W; w++) {
          const q = base + i * (W + 1) + w;
          idx.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return mesh(geo, m);
  });
}

export function buildBalloon(sh, add, outside, g, kit, { noTower = false } = {}) {
  if (!outside) return balloonInside(sh, g, kit);
  hut(sh, g, kit);
  if (!noTower) {
    const t = buildBalloonTop();
    g.add(t);
    kit.tickersOf(g).push((dt, time) => t.userData.tick(dt, time));
  }
}

const HC = 0.42; // 圓籃小屋中心往門口挪
function sandbag(root, mat, x, y, z, k = 1) {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.scale.setScalar(k);
  const sand = mat('hbSand', 0xd9b981);
  const body = mesh(new THREE.SphereGeometry(0.2, 12, 9), sand);
  body.scale.y = 1.2;
  const tie = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), mat('hbRed', 0xd9574f), 0, 0.24, 0);
  tie.rotation.x = PI / 2;
  b.add(body, mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.1, 10), sand, 0, 0.27, 0), tie);
  root.add(b);
}

function hut(sh, g, { mat, glow }) {
  const wicker = mat('hbWick', 0xffffff, { map: wickTex() });
  const rim = mat('hbRim', 0xa8713f);
  const wood = mat('hbWood', 0xb98a58);
  const woodD = mat('hbWoodD', 0x8d5f3a);
  const cream = mat('hbCream', 0xfff3dc);
  const gold = mat('hbGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const ropeM = mat('hbRope', 0xe6cfa0);
  const win = glow('hbWin', 0xffdc92);
  const root = new THREE.Group();
  root.position.z = HC;
  g.add(root);
  const put = (geo, m, x = 0, y = 0, z = 0) => {
    const o = mesh(geo, m, x, y, z);
    root.add(o);
    return o;
  };
  const v2 = (list) => list.map(([a, b]) => new THREE.Vector2(a, b));
  put(uvTimes(new THREE.LatheGeometry(v2([[2.5, 0.1], [2.66, 0.55], [2.78, 1.1], [2.86, 1.7], [2.9, 2.3]]), 44), 17, 2.6), wicker);
  for (const [y, r, t] of [[0.18, 2.56, 0.12], [2.3, 2.92, 0.14]]) put(new THREE.TorusGeometry(r, t, 8, 44), rim, 0, y, 0).rotation.x = PI / 2;
  // 綠葉屋頂
  put(new THREE.LatheGeometry(v2([[3.18, 2.36], [3.2, 2.5], [2.55, 2.95], [1.75, 3.3], [1.0, 3.5]]), 40), mat('hbLeaf0', 0x6f9f62, { side: THREE.DoubleSide }));
  [[2.98, 2.62, 24], [2.38, 3.0, 19], [1.66, 3.32, 13]].forEach(([R, y, n], r) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + (r % 2) * 0.5) / n) * PI * 2;
      const e = put(new THREE.SphereGeometry(0.4, 9, 6), mat(`hbLeaf${(i * 2 + r) % 3}`, [0x6f9f62, 0x7bab6c, 0x86b577][(i * 2 + r) % 3]), Math.sin(a) * R, y, Math.cos(a) * R);
      e.scale.set(1, 0.28, 1);
      e.rotation.set(0.52, a, 0, 'YXZ');
    }
  });
  put(new THREE.CylinderGeometry(1.05, 1.12, 0.2, 28), woodD, 0, 3.55, 0);
  put(new THREE.CylinderGeometry(0.3, 0.4, 0.3, 16), mat('hbIron', 0x3f4550, { metalness: 0.3 }), 0, 3.77, 0);
  // 小旗
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * PI * 2;
    const f = put(flagGeo(0.17), mat(`hbFlag${i % 5}`, FLAG[i % 5], { side: THREE.DoubleSide }), Math.sin(a) * 3.22, 2.35, Math.cos(a) * 3.22);
    f.rotation.y = a;
  }
  // 門
  const dz = 2.58;
  put(slab(arch(0.84, 1.05), 0.4), rim, 0, 0.14, dz - 0.1);
  put(slab(arch(0.66, 1.05), 0.05), cream, 0, 0.14, dz + 0.29);
  for (const x of [-0.33, 0, 0.33]) put(new THREE.BoxGeometry(0.02, 1.3, 0.02), mat('hbLine', 0xe0c79c), x, 0.82, dz + 0.35);
  put(new THREE.ShapeGeometry(heart(0.18)), win, 0, 1.2, dz + 0.365);
  put(new THREE.SphereGeometry(0.065, 8, 6), gold, 0.43, 0.76, dz + 0.38);
  put(new THREE.BoxGeometry(1.7, 0.14, 0.5), wood, 0, 0.07, 3.15);
  // 圓窗＋花台
  for (const k of [-0.84, 0.84]) {
    const w = new THREE.Group();
    w.position.set(Math.sin(k) * 2.84, 1.4, Math.cos(k) * 2.84);
    w.rotation.y = k;
    root.add(w);
    w.add(mesh(new THREE.CircleGeometry(0.42, 22), win, 0, 0, 0.03));
    w.add(mesh(new THREE.TorusGeometry(0.42, 0.085, 7, 24), woodD, 0, 0, 0.04));
    w.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.04), cream, 0, 0, 0.05), mesh(new THREE.BoxGeometry(0.05, 0.8, 0.04), cream, 0, 0, 0.05));
    w.add(mesh(new THREE.BoxGeometry(0.95, 0.16, 0.24), woodD, 0, -0.6, 0.08));
    for (let i = 0; i < 5; i++) {
      w.add(mesh(new THREE.SphereGeometry(0.1, 7, 5), mat(`hbFlower${i % 3}`, [0xf3a6c0, 0xf5c451, 0xffffff][i % 3]), -0.36 + i * 0.18, -0.46, 0.13));
      w.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), mat('hbStem', 0x4d7a48), -0.28 + i * 0.16, -0.53, 0.18));
    }
  }
  // 掛著的沙包
  for (const a of [-0.46, 0.46, -1.3, 1.3, -1.55, 1.55]) {
    const x = Math.sin(a) * 3.08;
    const z = Math.cos(a) * 3.08;
    put(rope(V(x, 2.3, z), V(x, 1.0, z), 0.02), ropeM);
    sandbag(root, mat, x, 0.75, z);
  }
  sandbag(root, mat, -1.55, 0.24, 3.0, 1.15);
  sandbag(root, mat, -1.98, 0.2, 2.72, 0.95);
  mergeStatic(root, undefined, { thin: true });
}

/** 外面的熱氣球：材質自己一份（營地裡可以單獨變半透明）；userData.tick、flash()、fade(0～1)、free() */
export function buildBalloonTop() {
  const own = {};
  const mat = (k, color, extra = {}) => (own[k] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, emissive: color, emissiveIntensity: 0.12, ...extra }));
  const basic = (k, color) => (own[k] ??= new THREE.MeshBasicMaterial({ color, transparent: true }));
  const T = new THREE.Group();
  T.position.z = HC;
  const up = new THREE.Group(); // 會上下飄的
  T.add(up);
  const body = new THREE.Group();
  up.add(body);
  const R = 2.75;
  const H = 4.5;
  const Y = 4.3;
  const B = new THREE.Group();
  B.position.y = Y;
  body.add(B);
  B.add(...gores(R, H, STRIPE.map((c, i) => mat(`s${i}`, c))));
  const gold = mat('gold', 0xe2b457);
  const cream = mat('s3', 0xfff3dc);
  const red = mat('s0', 0xe0685c);
  const ink = mat('ink', 0x4a3426, { emissiveIntensity: 0 });
  const hoop = (y, r, t, m) => {
    const o = mesh(new THREE.TorusGeometry(r, t, 6, 44), m, 0, y, 0);
    o.rotation.x = PI / 2;
    B.add(o);
  };
  hoop(0.02, R * 0.38, 0.08, red);
  const at = (y) => R * fat(y / H) * 1.045;
  // 奶油色腰帶＋笑臉
  const y0 = H * 0.42;
  const y1 = H * 0.7;
  const belt = [];
  for (let i = 0; i <= 8; i++) belt.push(new THREE.Vector2(at(y0 + ((y1 - y0) * i) / 8), y0 + ((y1 - y0) * i) / 8));
  B.add(mesh(new THREE.LatheGeometry(belt, 48), cream));
  hoop(y0, at(y0), 0.05, gold);
  hoop(y1, at(y1), 0.05, gold);
  const on = (o, a, y, out) => {
    const r = at(y) + out;
    const p = new THREE.Group();
    p.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    p.rotation.y = a;
    p.add(o);
    B.add(p);
  };
  const fy = H * 0.575;
  for (const k of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.15, 12, 9), ink);
    e.scale.z = 0.4;
    on(e, k * 0.21, fy, 0);
    on(mesh(new THREE.CircleGeometry(0.045, 10), basic('hi', 0xffffff)), k * 0.21 + 0.015, fy + 0.065, 0.075);
    on(mesh(new THREE.CircleGeometry(0.2, 18), mat('pink', 0xf4a9a4)), k * 0.38, fy - 0.24, 0.05);
    on(mesh(slab(heart(0.28), 0.05), red), k * 1.02, fy - 0.1, 0.01);
  }
  const smile = mesh(new THREE.TorusGeometry(0.17, 0.042, 6, 14, PI), ink);
  smile.rotation.z = PI;
  on(smile, 0, fy - 0.08, 0.03);
  // 繩子
  const ropeM = mat('rope', 0xe6cfa0);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * PI * 2;
    const r1 = R * fat(0.9 / H);
    body.add(mesh(rope(V(Math.sin(a) * 2.95, 2.5, Math.cos(a) * 2.95), V(Math.sin(a) * r1, Y + 0.9, Math.cos(a) * r1), 0.035), ropeM));
  }
  mergeStatic(body, undefined, { thin: true });
  const fire = new THREE.Group();
  fire.position.y = 3.88;
  fire.add(mesh(new THREE.ConeGeometry(0.24, 0.62, 14), basic('fire', 0xffb347), 0, 0.31, 0), mesh(new THREE.ConeGeometry(0.13, 0.4, 12), basic('fireIn', 0xfff1b0), 0, 0.22, 0.12));
  const halo = mesh(new THREE.SphereGeometry(0.75, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffc56a, transparent: true, opacity: 0.2, depthWrite: false }), 0, 0.4, 0);
  fire.add(halo);
  T.add(fire);
  let t = -1;
  let alpha = 1;
  T.userData.flash = () => (t = 0);
  T.userData.fade = (want, dt) => {
    if (Math.abs(alpha - want) < 0.01) return;
    alpha += (want - alpha) * Math.min(1, dt * 6);
    for (const m of Object.values(own)) (m.opacity = alpha), (m.depthWrite = alpha > 0.9);
  };
  T.userData.wide = 2.3; // 鏡頭離中心多近算「擋住」
  T.userData.low = 3.6; // 視線比這個高才會碰到氣球
  T.userData.tick = (dt, time) => {
    if (t >= 0 && (t += dt) > FLY) t = -1;
    const k = flying(t);
    up.position.y = Math.sin(time * 1.1) * 0.06 + k * 0.32; // 繩子下端埋在屋頂的葉子裡，飄起來不會露出縫
    up.rotation.z = Math.sin(time * 0.7) * 0.012 * (1 + k * 2);
    const f = 0.85 + Math.sin(time * 11) * 0.09 + k * 0.6;
    fire.scale.set(1 + k * 0.25, f, 1 + k * 0.25);
    halo.material.opacity = (0.2 + k * 0.2) * alpha;
  };
  T.userData.free = () => {
    T.traverse((o) => !o.userData.keepGeo && o.geometry?.dispose()); // 大家共用的形狀留著
    for (const m of [...Object.values(own), halo.material]) m.dispose();
  };
  return T;
}

/** 圓角方形的一圈（從後牆中間開始，逆時針）；in：往屋裡縮多少 */
function around(W, D, c, inset = 0) {
  const pts = [];
  const r = c - inset;
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]])
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (i / 8) * (PI / 2);
      pts.push([sx * (W - c) + Math.cos(a) * r, sz * (D - c) + Math.sin(a) * r]);
    }
  pts.push(pts[0]);
  return pts;
}
/** 圓角方形的地板（homeRoom 的一樓地板用） */
export function roundFloor(W, D, c) {
  const geo = new THREE.ShapeGeometry(shape((s) => around(W, D, c).forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y))));
  const { position: p, uv } = geo.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W / 2 + 0.5, p.getY(i) / D / 2 + 0.5);
  return geo;
}
/** 二樓地板：後面兩個角是圓的 */
export function loftSlab(W, D, c, front, thick) {
  const w = W - 0.01;
  const d = D - 0.01;
  const s = shape((q) => {
    q.moveTo(-w, -front);
    q.lineTo(w, -front);
    q.lineTo(w, d - c);
    q.absarc(w - c, d - c, c, 0, PI / 2, false);
    q.lineTo(-w + c, d);
    q.absarc(-w + c, d - c, c, PI / 2, PI, false);
  });
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 10 });
  geo.rotateX(-PI / 2);
  return geo;
}

let sky = null;
/** 窗外：夜空＋一朵朵雲，上下接得起來（起飛時往下捲） */
function skyTex() {
  if (sky) return sky;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#34527f';
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#fff3c0';
  for (let i = 0; i < 26; i++) x.beginPath(), x.arc((i * 97) % 256, (i * 61 + 13) % 256, 1.6 + (i % 3) * 0.7, 0, PI * 2), x.fill();
  x.fillStyle = '#dfe8f3';
  for (const [a, b, k] of [[60, 50, 1], [190, 118, 0.85], [84, 196, 0.9]]) for (const [dx, dy, r] of [[-26, 4, 13], [-8, -5, 19], [14, -2, 16], [30, 5, 11]]) x.beginPath(), x.arc(a + dx * k, b + dy * k, r * k, 0, PI * 2), x.fill();
  sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.wrapS = sky.wrapT = THREE.RepeatWrapping;
  return sky;
}
let stars = null;
let skyM = null;
/** 看星座位抬頭看到的星空：銀河＋大大小小的圓星星＋月亮 */
function starTex() {
  if (stars) return stars;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#141d44');
  bg.addColorStop(0.6, '#2b3a72');
  bg.addColorStop(1, '#5a5690');
  x.fillStyle = bg;
  x.fillRect(0, 0, 1024, 512);
  // 貼到半圓頂上左右會被拉長 → 先畫扁一點，看起來才是圓的
  const thin = (b) => Math.min(3, 0.5 / Math.sin(Math.max(0.1, (b / 512) * (PI / 2))));
  const dot = (a, b, r, col) => ((x.fillStyle = col), x.beginPath(), x.ellipse(a, b, r * thin(b), r, 0, 0, PI * 2), x.fill());
  const rnd = (i) => ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * 1024;
    const b = 250 + Math.sin((a / 1024) * PI * 2) * 90;
    const g = x.createRadialGradient(a, b, 0, a, b, 70);
    g.addColorStop(0, 'rgba(200,190,255,.07)');
    g.addColorStop(1, 'rgba(200,190,255,0)');
    x.fillStyle = g;
    x.fillRect(a - 70, b - 70, 140, 140);
  }
  for (let i = 0; i < 420; i++) dot(rnd(i) * 1024, rnd(i + 500) * 470, 0.6 + rnd(i + 900) ** 5 * 2.6, ['#ffffff', '#fff3c0', '#d6e4ff'][i % 3]);
  {
    const a = 536; // 正對座位
    const g = x.createRadialGradient(a, 250, 10, a, 250, 80);
    g.addColorStop(0, 'rgba(255,240,190,.5)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = g;
    x.fillRect(a - 90, 160, 180, 180);
    dot(a, 250, 19, '#fff0b8');
  }
  stars = new THREE.CanvasTexture(c);
  stars.colorSpace = THREE.SRGBColorSpace;
  return stars;
}

const WALL = 4.4; // 跟 tentShapes 的 CABIN.wall 一樣
const LOFT = 2.2; // CABIN.loftY

/** 屋裡（樓梯、二樓地板、欄杆由 tentShapes 的 buildLoft 蓋） */
function balloonInside(sh, g, { mat, glow, tickersOf, gadget }) {
  const { W, D, corner: C } = sh;
  const gold = mat('hbGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const woodD = mat('hbWoodD', 0x8d5f3a);
  const wood = mat('hbWood', 0xb98a58);
  const red = mat('hbRed', 0xd9574f);
  const ropeM = mat('hbRope', 0xe6cfa0);
  const cream = mat('hbCream', 0xfff3dc);
  const iron = mat('hbIron', 0x3f4550, { metalness: 0.3 });
  // 一圈牆：只有朝屋裡的那面看得到
  const strip = (inset, y0, y1, u = 1, v = 1) => {
    const pts = around(W, D, C, inset);
    const pos = [];
    const uv = [];
    let len = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const l2 = len + Math.hypot(bx - ax, bz - az);
      pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
      uv.push(len * u, y0 * v, l2 * u, y0 * v, l2 * u, y1 * v, len * u, y0 * v, l2 * u, y1 * v, len * u, y1 * v);
      len = l2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return geo;
  };
  const rim = mat('hbRim', 0xa8713f);
  // 屋裡同時只有一間 → 材質、貼圖共用一份，重蓋時不會越積越多（記憶體）
  const wickIn = mat('hbWickIn', 0xffffff);
  wickIn.map ??= wickTex().clone();
  const deco = new THREE.Group();
  g.add(deco);
  deco.add(mesh(strip(0, 0, WALL, 0.9, 0.9), wickIn));
  for (const [y0, y1] of [[0, 0.16], [LOFT - 0.16, LOFT], [WALL - 0.2, WALL]]) deco.add(mesh(strip(0.02, y0, y1), rim));
  // 門（屋裡這一面）
  const din = mesh(new THREE.ShapeGeometry(arch(0.68, 1.2), 14), cream, 0, 0, D - 0.04);
  din.rotation.y = PI;
  const dh = mesh(new THREE.ShapeGeometry(heart(0.18)), glow('hbWin', 0xffdc92), 0, 1.3, D - 0.06);
  dh.rotation.y = PI;
  const frame = mesh(new THREE.ShapeGeometry(arch(0.8, 1.2), 14), rim, 0, 0, D - 0.025);
  frame.rotation.y = PI;
  deco.add(frame, din, dh);
  mergeStatic(deco);

  // 二樓前緣下面一串小旗（布置一樓時跟扶手一起藏起來）
  for (let c = 0; c < 5; c++) {
    const row = new THREE.Group();
    for (let i = c; i < 17; i += 5) row.add(mesh(flagGeo(0.11), mat(`hbFlag${c}`, FLAG[c], { side: THREE.DoubleSide }), -W + 0.35 + i * 0.33, LOFT - 0.24, 0.225));
    mergeStatic(row);
    row.traverse((o) => o.isMesh && (o.userData.loftRail = true));
    g.add(row);
  }

  // ───── 屋頂的圓洞、氣球裡面（材質自己一份，看星星時會變透明）─────
  const HOLE = 1.75;
  const TOP = WALL + 0.7;
  const soft = [];
  const fadeMat = (color) => {
    const m = mat(`hbSoft${color}`, color, { side: THREE.BackSide, transparent: true, emissive: color, emissiveIntensity: 0.16 });
    m.opacity = 1;
    m.depthWrite = true;
    soft.push(m);
    return m;
  };
  const ceilPos = [];
  const ring = around(W, D, C);
  for (let i = 0; i + 1 < ring.length; i++) {
    const hole = ([x, z]) => [(x / Math.hypot(x, z)) * HOLE, TOP, (z / Math.hypot(x, z)) * HOLE];
    const [a, b] = [ring[i], ring[i + 1]];
    ceilPos.push(b[0], WALL, b[1], a[0], WALL, a[1], ...hole(b), a[0], WALL, a[1], ...hole(a), ...hole(b));
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(ceilPos, 3));
  cg.computeVertexNormals();
  const roof = new THREE.Group();
  g.add(roof);
  roof.add(mesh(cg, fadeMat(0x93b985)));
  const inner = gores(HOLE / 0.36 / 1.45, 4.2, STRIPE.map(fadeMat), 0);
  for (const o of inner) (o.position.y = TOP), (o.scale.x = o.scale.z = 1.45), roof.add(o);
  for (const o of roof.children) o.renderOrder = 1;
  const hoop = mesh(new THREE.TorusGeometry(HOLE, 0.08, 6, 36), gold, 0, TOP, 0);
  hoop.rotation.x = PI / 2;
  g.add(hoop);
  // 星空：平常不畫
  const domeM = (skyM ??= new THREE.MeshBasicMaterial({ map: starTex(), side: THREE.BackSide, transparent: true, fog: false, depthWrite: false }));
  domeM.opacity = 0;
  const dome = new THREE.Group();
  dome.position.y = WALL;
  dome.visible = false;
  const half = mesh(new THREE.SphereGeometry(5.6, 32, 14, -PI / 2, PI * 2, 0, PI * 0.5), domeM);
  dome.add(half);
  const meteorM = new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false, depthWrite: false });
  const meteor = mesh(new THREE.BufferGeometry(), meteorM);
  meteor.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.04, 0, 0, -0.04, 0, 1.1, 0.35, 0], 3));
  meteor.renderOrder = 2;
  dome.add(meteor);
  g.add(dome);

  // 🔥 火爐（掛在圓洞中間）
  const stove = new THREE.Group();
  stove.position.set(0, TOP, 0);
  stove.userData.fix = 'size';
  g.add(stove);
  const pan = new THREE.Group();
  pan.add(mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.26, 16), iron, 0, 0.05, 0));
  for (const s of [-1, 1]) pan.add(mesh(rope(V(s * HOLE, 0, 0), V(s * 0.2, 0.02, 0), 0.035), iron));
  mergeStatic(pan);
  stove.add(pan);
  const fire = new THREE.Group();
  fire.position.y = 0.16;
  fire.add(mesh(new THREE.ConeGeometry(0.24, 0.75, 14), glow('hbFire', 0xffa53d), 0, 0.37, 0), mesh(new THREE.ConeGeometry(0.13, 0.45, 12), glow('hbFireIn', 0xfff1b0), 0, 0.25, 0.13));
  const halo = mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffc56a, transparent: true, opacity: 0.17, depthWrite: false }), 0, 0.35, 0);
  halo.renderOrder = 2;
  fire.add(halo);
  stove.add(fire);
  const light = new THREE.PointLight(0xffc98a, 14, 14, 1.5);
  light.position.set(0, -1.1, 0.9);
  stove.add(light);

  // 圓窗：外面的雲共用一張圖
  const tex = skyTex();
  const view = mat('hbView', 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  view.map = view.emissiveMap = tex;
  [
    [-1.3, 1.3, 0, 0.42], [1.0, 1.3, 0, 0.42], [-2.0, LOFT + 1.25, 0, 0.38], [2.0, LOFT + 1.25, 0, 0.38],
    [-1.6, LOFT + 1.2, 1, 0.38], [-1.6, LOFT + 1.2, -1, 0.38], [-0.9, 1.3, 1, 0.42], [2.3, 1.45, 1, 0.42], [1.3, LOFT + 1.2, -1, 0.42],
  ].forEach(([a, y, side, r], i) => {
    const w = new THREE.Group();
    // side 0＝後牆、1＝左牆、-1＝右牆
    if (side) w.position.set(-side * (W - 0.04), y, a), (w.rotation.y = (side * PI) / 2);
    else w.position.set(a, y, -D + 0.04);
    w.userData.fix = 'size';
    const geo = new THREE.CircleGeometry(r, 24);
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 0.55 + i * 0.37, uv.getY(j) * 0.55 + i * 0.21);
    w.add(mesh(geo, view), mesh(new THREE.TorusGeometry(r, 0.075, 7, 24), gold, 0, 0, 0.02));
    g.add(w);
  });
  // 左後角的沙包
  const bags = new THREE.Group();
  bags.position.set(-W + 0.5, 0, -D + 0.55);
  bags.userData.fix = true;
  sandbag(bags, mat, 0, 0.25, 0, 1.2);
  sandbag(bags, mat, 0.42, 0.22, -0.12, 1.05);
  sandbag(bags, mat, 0.12, 0.2, 0.4, 0.95);
  mergeStatic(bags);
  g.add(bags);

  // 🔥 拉繩（左牆，二樓外面）
  const PX = -W + 0.32;
  const PZ = 1.15;
  const pull = new THREE.Group();
  pull.position.set(PX, 0, PZ);
  pull.userData.fix = true;
  g.add(pull);
  const post = new THREE.Group();
  post.add(mesh(new THREE.BoxGeometry(0.36, 0.09, 0.09), woodD, -0.12, 2.75, 0), mesh(new THREE.BoxGeometry(0.06, 0.5, 0.2), woodD, -0.28, 2.65, 0));
  const wheel = mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 16), gold, 0, 2.62, 0);
  post.add(wheel);
  mergeStatic(post);
  pull.add(post);
  const cord = new THREE.Group();
  const knob = mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 18), red, 0, 1.32, 0);
  knob.rotation.y = PI / 2;
  cord.add(mesh(rope(V(0, 1.45, 0), V(0, 2.6, 0), 0.026), ropeM), knob);
  pull.add(cord);
  let t = -1;
  cord.userData.pop = () => {
    if (t >= 0) return false;
    t = 0;
    return true;
  };
  gadget(g, 'balloonrope', PX + 0.5, PZ, cord, true);

  // 💺 雙人看星座位（二樓靠後牆，不佔格子）
  const sofa = new THREE.Group();
  const SZ = -D + 0.52;
  sofa.position.set(0, LOFT, SZ);
  sofa.userData.fix = true;
  g.add(sofa);
  const coral = mat('hbCoral', 0xe58a7d);
  const back = mesh(slab(heart(0.8), 0.18), coral, 0, 0.78, -0.42);
  back.scale.set(1.15, 0.7, 1);
  sofa.add(back, mesh(new THREE.BoxGeometry(1.72, 0.3, 0.74), coral, 0, 0.21, 0));
  for (const s of [-1, 1]) {
    sofa.add(mesh(new THREE.BoxGeometry(0.74, 0.12, 0.64), mat('hbPad', 0xf6d9b0), s * 0.4, 0.4, 0.03));
    const arm = mesh(new THREE.CapsuleGeometry(0.11, 0.5, 4, 10), coral, s * 0.88, 0.42, 0);
    arm.rotation.x = PI / 2;
    sofa.add(arm);
    for (const z of [-0.28, 0.28]) sofa.add(mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 8), wood, s * 0.72, 0.05, z));
    (g.userData.seats ??= []).push({ x: 0, z: SZ, dx: s * 0.4, dz: 0.04, y: 0.44, a: 0, loft: true, star: true });
    (g.userData.solids ??= []).push({ x: 0, z: SZ, dx: s * 0.42, dz: 0, r: 0.4, loft: true });
  }
  mergeStatic(sofa);
  g.userData.loftStuff = [sofa];

  // 擴建放大：藤編花紋、星空不要被拉寬，燈照得遠一點
  let big = 1;
  let high = TOP;
  g.userData.fit = (k, ky) => {
    big = k ** 1.5;
    high = TOP * ky;
    light.distance = 14 * k;
    wickIn.map.repeat.set(k, ky);
    dome.scale.y = k / ky;
    for (const o of inner) o.scale.y = k / ky; // 氣球跟著長高，才不會被壓扁像飛碟
  };
  let star = 0;
  let mt = 0;
  tickersOf(g).push((dt, time, camera) => {
    if (t >= 0 && (t += dt) > FLY) t = -1;
    const k = flying(t);
    tex.offset.y = (tex.offset.y + dt * (0.006 + k * 0.34)) % 1;
    cord.position.y = t < 0 ? 0 : -Math.sin(clamp(t / 0.7) * PI) * 0.22;
    const f = 0.85 + Math.sin(time * 11) * 0.08 + k * 0.75;
    fire.scale.set(1 + k * 0.4, f, 1 + k * 0.4);
    halo.material.opacity = 0.17 + k * 0.16;
    light.intensity = (14 + k * 8 + Math.sin(time * 13) * 0.4) * big;
    // 鏡頭拉到圓洞上面（布置、二樓往下看）：屋頂和氣球先收起來，才不會擋住屋裡
    const above = !!camera && camera.position.y > high - 0.1;
    roof.visible = !above;
    pan.visible = fire.visible = hoop.visible = !above && star < 0.5; // 看星星時火爐、圓圈也會擋住
    // ⭐ 坐在看星座位：氣球慢慢變透明，換成滿天星星
    const want = g.userData.star ? 1 : 0;
    if (star !== want) {
      star = Math.abs(want - star) < 0.01 ? want : star + (want - star) * Math.min(1, dt * 1.6);
      dome.visible = star > 0;
      domeM.opacity = star;
      for (const m of soft) (m.opacity = 1 - star * 0.88), (m.depthWrite = star < 0.1);
    }
    if (!star) return;
    half.rotation.y = time * 0.006;
    mt = (mt + dt) % 5.5;
    const u = mt / 0.9;
    meteorM.opacity = u < 1 ? Math.sin(u * PI) * star : 0;
    meteor.position.set(1.8 - u * 3.2, 3.3 - u * 1.3, 3.6);
  });
}
