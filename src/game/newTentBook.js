import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 📚 書本屋（作者 12/23 定案，450 🌰）
 *   外面：藍、黃、粉三本躺著的大書疊成房子，屋頂是一本打開倒扣的紫色大書，山牆有戴圓框眼鏡的臉，垂一條紅書籤
 *   屋裡：整面書牆、小木梯、兩本大書疊的凳子（能坐）、📖 大故事書（翻一頁、一句小故事）、🕊️ 會飛的書
 *   kit＝newTents.js 給的共用工具
 */
const { PI } = Math;
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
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
const slab = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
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
const arch = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, PI, false);
  s.closePath();
  return s;
};
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const COVERS = [0x4f86a0, 0xe9b64f, 0xe08f92, 0x7a5fa0, 0x6b8f5e, 0xd8574f, 0xf0d9b0, 0x86bfc0];

export function buildBookHouse(sh, add, outside, g, kit) {
  if (outside) bookOutside(sh, g, kit);
  else bookInside(sh, g, kit);
}

function bookOutside(sh, g, { mat, glow }) {
  const page = mat('bkPage', 0xfff6e2);
  const line = mat('bkLine', 0xe3d3b2);
  const gold = mat('bkGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('bkWood', 0xb98a58);
  const woodD = mat('bkWoodD', 0x8d5f3a);
  const ink = mat('bkInk', 0x4a3426);
  const purple = mat('bkPurple', 0x7a5fa0, { roughness: 0.6 });
  const win = glow('bkWin', 0xffdc92);
  const cover = (i) => mat(`bkCover${i}`, COVERS[i], { roughness: 0.6 });
  const root = new THREE.Group();
  root.position.z = sh.D - 3.1; // 門的前面剛好在門口
  g.add(root);
  const put = (geo, m, x, y, z, p = root) => {
    const o = mesh(geo, m, x, y, z);
    p.add(o);
    return o;
  };
  const box = (w, h, d, m, x, y, z, p) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  box(7.4, 0.14, 6.0, wood, 0, 0.07, 0);
  // 一本躺著的大書：書背朝前（圓的），左右和後面看得到書頁
  const book = (w, d, h, y, m, dx, rot, deco) => {
    const b = new THREE.Group();
    b.position.set(dx, y, 0);
    b.rotation.y = rot;
    root.add(b);
    const T = 0.11;
    box(w * 2, T, d * 2, m, 0, T / 2, 0, b);
    box(w * 2, T, d * 2, m, 0, h - T / 2, 0, b);
    box(w * 2 - 0.24, h - T * 2, d * 2 - 0.25, page, 0, h / 2, -0.06, b);
    for (let i = 1; i < Math.floor((h - 0.2) / 0.13); i++) {
      for (const s of [-1, 1]) box(0.012, 0.016, d * 2 - 0.3, line, s * (w - 0.115), T + i * 0.13, -0.06, b);
      box(w * 2 - 0.3, 0.016, 0.012, line, 0, T + i * 0.13, -d + 0.062, b);
    }
    const spine = (r, len, mm, x) => {
      const o = put(new THREE.CylinderGeometry(r, r, len, 20, 1, false), mm, x, h / 2, d - 0.02, b);
      o.rotation.z = PI / 2;
      o.scale.z = 0.62;
    };
    spine(h / 2, w * 2, m, 0);
    for (const x of [-w + 0.35, w - 0.35]) spine(h / 2 + 0.012, 0.1, gold, x);
    deco(b, d + (h / 2) * 0.62);
  };
  book(3.35, 2.45, 1.12, 0.14, cover(0), 0, 0, (b, z) => {
    for (const s of [-1, 1]) put(slab(star(0.2), 0.04), gold, s * 2.3, 0.55, z - 0.02, b);
  });
  book(3.1, 2.35, 1.02, 1.26, cover(1), -0.08, 0.025, (b, z) => {
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(s * 1.9, 0.52, z - 0.1);
      b.add(w);
      put(slab(rr(1.0, 0.84, 0.22), 0.12), woodD, 0, 0, 0, w);
      put(slab(rr(0.82, 0.66, 0.16), 0.03), win, 0, 0, 0.11, w);
      box(0.05, 0.66, 0.04, woodD, 0, 0, 0.15, w);
      box(0.82, 0.05, 0.04, woodD, 0, 0, 0.15, w);
    }
  });
  book(3.22, 2.4, 0.66, 2.28, cover(2), 0.08, -0.02, (b, z) => {
    for (const s of [-1, 1]) {
      box(1.2, 0.05, 0.03, gold, s * 1.95, 0.42, z - 0.02, b);
      box(0.8, 0.05, 0.03, gold, s * 1.95, 0.27, z - 0.02, b);
    }
  });
  // 屋頂：打開倒扣的書
  const Y = 2.94;
  const HW = 3.85;
  const RI = 1.75;
  const L = Math.hypot(HW, RI);
  const an = Math.atan2(RI, HW);
  const tri = new THREE.Shape();
  tri.moveTo(-3.15, 0);
  tri.lineTo(3.15, 0);
  tri.lineTo(0, 1.43);
  tri.closePath();
  put(slab(tri, 4.7), page, 0, Y, -2.35);
  for (const s of [-1, 1]) {
    const p = new THREE.Group();
    p.position.set(0, Y + RI, 0);
    p.rotation.z = s > 0 ? -an : PI + an;
    root.add(p);
    box(L - 0.15, 0.2, 5.5, page, (L - 0.15) / 2, -0.1 * s, 0, p);
    for (let i = 0; i < 3; i++) box(L - 0.14, 0.014, 5.52, line, (L - 0.14) / 2, (-0.05 - i * 0.055) * s, 0, p);
    box(L + 0.1, 0.1, 5.8, purple, (L + 0.1) / 2, 0.05 * s, 0, p);
    for (const z of [-2.55, 2.55]) box(L - 0.7, 0.02, 0.07, gold, L / 2, 0.115 * s, z, p);
    box(0.07, 0.02, 5.1, gold, L - 0.15, 0.115 * s, 0, p);
  }
  put(new THREE.CylinderGeometry(0.24, 0.24, 5.85, 18), purple, 0, Y + RI - 0.02, 0).rotation.x = PI / 2;
  // 紅書籤
  const rb = new THREE.Shape();
  rb.moveTo(-0.2, 0);
  rb.lineTo(0.2, 0);
  rb.lineTo(0.2, -1.35);
  rb.lineTo(0, -1.13);
  rb.lineTo(-0.2, -1.35);
  rb.closePath();
  put(slab(rb, 0.05), cover(5), 2.75, 3.42, 2.87);
  put(slab(star(0.11), 0.03), gold, 2.75, 2.75, 2.91);
  // 臉：圓框眼鏡
  const F = 2.36;
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.1, 12, 8), ink, s * 0.42, Y + 0.58, F).scale.z = 0.4;
    put(new THREE.TorusGeometry(0.25, 0.03, 8, 24), gold, s * 0.42, Y + 0.58, F + 0.05);
    put(new THREE.CircleGeometry(0.17, 18), mat('bkBlush', 0xf4a9a4), s * 0.84, Y + 0.42, F + 0.01);
  }
  put(new THREE.BoxGeometry(0.34, 0.035, 0.03), gold, 0, Y + 0.62, F + 0.05);
  put(new THREE.TorusGeometry(0.14, 0.035, 6, 14, PI), ink, 0, Y + 0.55, F + 0.01).rotation.z = PI;
  // 門
  const dz = 2.62;
  put(slab(arch(0.9, 1.2), 0.42), page, 0, 0.14, dz);
  put(slab(arch(0.7, 1.2), 0.05), cover(4), 0, 0.14, dz + 0.4);
  put(new THREE.TorusGeometry(0.8, 0.09, 8, 22, PI), woodD, 0, 1.34, dz + 0.43);
  for (const x of [-0.8, 0.8]) put(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 10), woodD, x, 0.74, dz + 0.43);
  put(new THREE.CircleGeometry(0.2, 18), win, 0, 1.5, dz + 0.47);
  put(new THREE.TorusGeometry(0.2, 0.035, 6, 18), gold, 0, 1.5, dz + 0.47);
  put(new THREE.SphereGeometry(0.065, 10, 8), gold, 0.46, 0.9, dz + 0.5);
  for (const y of [0.45, 0.62, 0.79]) box(0.7, 0.035, 0.02, gold, -0.05, y, dz + 0.46);
  box(1.9, 0.14, 0.5, wood, 0, 0.07, 3.3);
  // 門口兩疊小書：小燈、墨水瓶和羽毛筆
  const pile = (x, list) =>
    list.forEach((c, i) => {
      for (const [w, h, d, m] of [[0.72, 0.17, 0.5, cover(c)], [0.66, 0.11, 0.52, page]]) box(w, h, d, m, x, 0.09 + i * 0.18, 3.35).rotation.y = i * 0.25 - 0.2;
    });
  pile(-1.7, [0, 2, 1]);
  pile(1.7, [3, 4]);
  put(new THREE.SphereGeometry(0.15, 12, 10), glow('bkLamp', 0xffd58a), -1.7, 0.75, 3.35);
  put(new THREE.CylinderGeometry(0.07, 0.12, 0.1, 12), gold, -1.7, 0.6, 3.35);
  put(new THREE.CylinderGeometry(0.13, 0.17, 0.24, 14), mat('bkInkPot', 0x384a63, { roughness: 0.2 }), 1.7, 0.48, 3.35);
  const quill = put(new THREE.SphereGeometry(0.13, 10, 8), mat('bkQuill', 0xffffff), 1.87, 0.95, 3.35);
  quill.scale.set(0.5, 2.6, 0.2);
  quill.rotation.z = -0.35;
  mergeStatic(root, undefined, { thin: true });
}

function bookInside(sh, g, { mat, glow, tickersOf, gadget }) {
  const { W, D } = sh;
  const WALL = 2.62;
  const RISE = 1.4;
  const page = mat('bkPage', 0xfff6e2);
  const wall = mat('bkWall', 0xfdeed0);
  const line = mat('bkLine', 0xe3d3b2);
  const gold = mat('bkGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const wood = mat('bkWood', 0xb98a58);
  const woodD = mat('bkWoodD', 0x8d5f3a);
  const cover = (i) => mat(`bkCover${i}`, COVERS[i], { roughness: 0.6 });
  // 牆、斜屋頂：每一片只有朝屋裡的那面看得到
  const deco = new THREE.Group();
  g.add(deco);
  for (const [ry, w, x, z] of [[0, W * 2, 0, -D], [PI, W * 2, 0, D], [PI / 2, D * 2, -W, 0], [-PI / 2, D * 2, W, 0]]) {
    const o = mesh(new THREE.PlaneGeometry(w, WALL), wall, x, WALL / 2, z);
    o.rotation.y = ry;
    deco.add(o);
  }
  const tri = new THREE.Shape();
  tri.moveTo(-W, 0);
  tri.lineTo(W, 0);
  tri.lineTo(0, RISE);
  tri.closePath();
  for (const s of [-1, 1]) {
    const o = mesh(new THREE.ShapeGeometry(tri), wall, 0, WALL, s * D);
    o.rotation.y = s > 0 ? PI : 0;
    deco.add(o);
  }
  // 屋頂的四個點（s＝-1 左、1 右），法線朝下
  const slope = (s, x0, x1, lift, m) => {
    const y = (x) => WALL + RISE * (1 - x / W) - lift;
    const a = [s * x0, y(x0)];
    const b = [s * x1, y(x1)];
    const p = s > 0 ? [a, b] : [b, a];
    const geo = new THREE.BufferGeometry();
    const [[ax, ay], [bx, by]] = p;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([ax, ay, -D, bx, by, -D, bx, by, D, ax, ay, -D, bx, by, D, ax, ay, D], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    geo.computeVertexNormals();
    deco.add(mesh(geo, m));
  };
  for (const s of [-1, 1]) {
    slope(s, 0, W, 0, page);
    for (let i = 1; i < 8; i++) slope(s, (W * i) / 8 - 0.012, (W * i) / 8 + 0.012, 0.012, line);
  }
  const din = mesh(new THREE.ShapeGeometry(arch(0.7, 1.2), 14), cover(4), 0, 0, D - 0.03);
  din.rotation.y = PI;
  deco.add(din);
  const wy = WALL + 0.45;
  deco.add(mesh(new THREE.CircleGeometry(0.36, 24), glow('bkSky', 0xbfe3ff), 0, wy, -D + 0.03));
  deco.add(mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 26), gold, 0, wy, -D + 0.05));
  deco.add(mesh(new THREE.BoxGeometry(0.72, 0.04, 0.04), gold, 0, wy, -D + 0.05));
  deco.add(mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), gold, 0, wy, -D + 0.05));
  mergeStatic(deco);

  // 📚 書牆（靠後牆；同顏色的書合成一塊，不會一本一本畫）
  const shelf = new THREE.Group();
  const SZ = -D + 0.23;
  shelf.position.set(0, 0, SZ);
  shelf.userData.fix = true;
  g.add(shelf);
  const rack = new THREE.Group();
  shelf.add(rack);
  const SW = W * 2 - 0.12;
  const rb = (w, h, d, m, x, y, z) => {
    const o = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
    rack.add(o);
    return o;
  };
  for (let r = 0; r <= 4; r++) rb(SW, 0.06, 0.4, wood, 0, 0.08 + r * 0.6, 0);
  for (let c = 0; c <= 4; c++) rb(0.07, 2.46, 0.4, wood, -SW / 2 + (c * SW) / 4, 1.28, 0);
  rb(SW, 2.4, 0.02, woodD, 0, 1.28, -0.2);
  let k = 0;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const x0 = -SW / 2 + 0.06 + (c * SW) / 4;
      const w0 = SW / 4 - 0.14;
      for (let x = 0; x < w0 - 0.14; ) {
        k++;
        if ((k * 29) % 17 === 0) {
          x += 0.2; // 空一格，才不會太整齊
          continue;
        }
        const w = 0.09 + ((k * 37) % 5) * 0.018;
        const h = 0.35 + ((k * 53) % 7) * 0.021;
        rb(w - 0.008, h, 0.26, cover((k * 7 + r) % 8), x0 + x + w / 2, 0.11 + r * 0.6 + h / 2, 0.02);
        rb(w - 0.006, 0.02, 0.005, gold, x0 + x + w / 2, 0.11 + r * 0.6 + h * 0.78, 0.153);
        x += w;
      }
    }
  // 小木梯
  const ladder = new THREE.Group();
  ladder.position.set(2.45, 0, 0.5);
  ladder.rotation.x = -0.13;
  for (const s of [-1, 1]) ladder.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), woodD, s * 0.25, 1.2, 0));
  for (let i = 0; i < 6; i++) {
    const q = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.5, 6), gold, 0, 0.3 + i * 0.36, 0);
    q.rotation.z = PI / 2;
    ladder.add(q);
  }
  rack.add(ladder);
  mergeStatic(rack);

  // 🕊️ 會飛的書：從書架飛出來繞一圈，再飛回去
  const birds = [5, 0, 1].map((c, i) => {
    const b = new THREE.Group();
    const wings = [-1, 1].map((s) => {
      const w = new THREE.Group();
      w.add(mesh(new THREE.BoxGeometry(0.3, 0.025, 0.38), cover(c), s * 0.15, 0, 0));
      w.add(mesh(new THREE.BoxGeometry(0.27, 0.035, 0.34), page, s * 0.14, 0.03, 0));
      mergeStatic(w);
      b.add(w);
      return w;
    });
    b.visible = false;
    shelf.add(b);
    return { b, wings, home: [-0.35 + i * 0.55, 1.55 + (i % 2) * 0.1, 0.25] };
  });
  let fly = -1;
  const FLY = 7;
  shelf.userData.pop = () => {
    if (fly >= 0) return false;
    fly = 0;
    return true;
  };
  const at = (q, i, u) => {
    // u：0～1 一整圈；頭尾貼著書架，中間在屋子上面繞
    const a = u * PI * 2 - PI / 2 + i * 0.35 * Math.sin(u * PI);
    const m = Math.sin(clamp(u) * PI) ** 0.6;
    const cx = Math.cos(a) * 1.7 * m + q.home[0] * (1 - m);
    const cz = (1.9 + Math.sin(a) * 1.5) * m + q.home[2] * (1 - m);
    return [cx, q.home[1] + m * (0.55 + i * 0.16) + Math.sin(u * 20 + i) * 0.05 * m, cz];
  };
  tickersOf(g).push((dt, time) => {
    if (fly < 0) return;
    fly += dt;
    birds.forEach((q, i) => {
      const u = (fly - i * 0.7) / (FLY - 1.4); // 一本接一本，不要擠在一起
      q.b.visible = u > 0 && u < 1;
      if (!q.b.visible) return;
      const p = at(q, i, u);
      const n = at(q, i, Math.min(1, u + 0.02));
      q.b.position.set(...p);
      q.b.rotation.y = Math.atan2(n[0] - p[0], n[2] - p[2]);
      const flap = Math.sin(time * 13 + i * 2) * 0.55 + 0.15;
      q.wings[0].rotation.z = -flap;
      q.wings[1].rotation.z = flap;
      const s = ease(clamp(Math.min(u, 1 - u) * 9));
      q.b.scale.setScalar(0.3 + s * 0.7);
    });
    if (fly > FLY) fly = -1;
  });
  gadget(g, 'flybooks', 0.4, SZ + 0.95, shelf, true);

  // 📖 大故事書＋書本凳子（靠左牆）
  const nook = new THREE.Group();
  const NX = -W + 0.62;
  nook.position.set(NX, 0, 0);
  nook.userData.fix = true;
  g.add(nook);
  const st = new THREE.Group();
  st.position.set(0, 0, -0.95);
  st.rotation.y = 0.75;
  nook.add(st);
  const foot = new THREE.Group();
  st.add(foot);
  foot.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.08, 20), woodD, 0, 0.04, 0));
  foot.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 10), wood, 0, 0.42, 0));
  mergeStatic(foot);
  const bk = new THREE.Group();
  bk.position.set(0, 0.86, 0);
  bk.rotation.x = 0.5;
  st.add(bk);
  const open = new THREE.Group();
  bk.add(open);
  open.add(mesh(new THREE.BoxGeometry(1.08, 0.045, 0.74), cover(3), 0, -0.03, 0));
  for (const s of [-1, 1]) {
    const p = mesh(new THREE.BoxGeometry(0.5, 0.06, 0.66), page, s * 0.255, 0.02, 0);
    p.rotation.z = s * -0.05;
    open.add(p);
    for (let i = 0; i < 5; i++) open.add(mesh(new THREE.BoxGeometry(0.36, 0.006, 0.018), line, s * 0.27, 0.062, -0.2 + i * 0.1));
  }
  mergeStatic(open);
  const leaf = new THREE.Group(); // 翻的那一頁
  leaf.position.y = 0.06;
  leaf.add(mesh(new THREE.BoxGeometry(0.48, 0.008, 0.64), mat('bkLeaf', 0xffffff), 0.24, 0, 0));
  leaf.visible = false;
  bk.add(leaf);
  const starM = glow('bkStar', 0xffd76a);
  const stars = [0, 1, 2, 3, 4, 5].map((i) => {
    const o = mesh(new THREE.ShapeGeometry(star(0.05 + 0.015 * (i % 3))), starM);
    o.visible = false;
    st.add(o);
    return o;
  });
  let flip = -1;
  bk.userData.pop = () => {
    if (flip >= 0) return false;
    flip = 0;
    return true;
  };
  tickersOf(g).push((dt, time) => {
    if (flip < 0) return;
    flip += dt;
    leaf.visible = flip < 0.8;
    leaf.rotation.z = ease(clamp(flip / 0.75)) * PI;
    stars.forEach((o, i) => {
      const u = clamp((flip - 0.35 - i * 0.07) / 1.5);
      o.visible = u > 0 && u < 1;
      o.position.set((i - 2.5) * 0.15 + Math.sin(time * 3 + i) * 0.04, 1.0 + u * 0.75, 0.05);
      o.rotation.z = time * 1.5 + i;
      o.scale.setScalar(Math.sin(u * PI) * 1.4);
    });
    if (flip > 2.4) flip = -1;
  });
  gadget(g, 'storybook', NX + 0.75, 0, bk, true);
  g.userData.gadgets[g.userData.gadgets.length - 1].dz = -0.45;
  const stool = new THREE.Group();
  stool.position.set(0.05, 0, 0.5);
  nook.add(stool);
  [7, 2].forEach((c, i) => {
    for (const [w, h, d, m] of [[0.7, 0.16, 0.62, cover(c)], [0.65, 0.1, 0.64, page]]) {
      const o = mesh(new THREE.BoxGeometry(w, h, d), m, 0, 0.08 + i * 0.165, 0);
      o.rotation.y = i * 0.28 - 0.1;
      stool.add(o);
    }
  });
  mergeStatic(stool);
  (g.userData.seats ??= []).push({ x: NX, z: 0, dx: 0.05, dz: 0.5, y: 0.32, a: PI / 2 });
  (g.userData.solids ??= []).push({ x: NX, z: 0, dx: 0, dz: -0.95, r: 0.32 }, { x: NX, z: 0, dx: 0.05, dz: 0.5, r: 0.3 });
}
