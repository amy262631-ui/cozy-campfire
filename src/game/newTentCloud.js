import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * ☁️ 雲朵屋（作者 12/23 看過模擬圖「都喜歡」，大家都能買 550 🌰，3/1 開賣）
 *   外面：飄在半空的胖胖雲朵（有臉）、後面一道彩虹、踩彩虹階梯進門
 *   屋裡：天空藍的圓房間，牆腳和天花板一圈雲、後牆彩虹窗
 *   互動：🌧️ 小雨雲（下一場雨 → 盆栽開花）、☁️ 雲朵床（躺上去會輕輕飄起來，大家都看得到）；只好看，沒有加成
 *   kit＝newTents.js 給的共用工具；userData.fix：擴建後離牆的距離不變
 */
const { PI } = Math;
export const RAINBOW = [0xf28b82, 0xf9b26b, 0xfde38a, 0x9bd8a0, 0x8fc4f0, 0xb9a3e6];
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
const star = (r) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5;
    const q = i % 2 ? r * 0.5 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);

/** 小臉：眼睛、腮紅、微笑（跟其他新帳篷同一個系列）；k＝大小、dx＝眼睛離中間多遠 */
export function tentFace(kit, k, dx) {
  const f = new THREE.Group();
  const ink = kit.mat('tfInk', 0x4a3426, { roughness: 0.4 });
  const blush = kit.mat('tfBlush', 0xffb3b0);
  const shine = kit.mat('tfShine', 0xffffff, { roughness: 0.3 });
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.105 * k, 12, 9), ink, s * dx * k, 0, 0);
    e.scale.set(0.85, 1.15, 0.45);
    f.add(e, mesh(new THREE.SphereGeometry(0.033 * k, 6, 5), shine, (s * dx - 0.03) * k, 0.045 * k, 0.045 * k));
    const b = mesh(new THREE.SphereGeometry(0.12 * k, 10, 7), blush, s * (dx + 0.24) * k, -0.17 * k, -0.02);
    b.scale.set(1.25, 0.7, 0.35);
    f.add(b);
  }
  const sm = mesh(new THREE.TorusGeometry(0.1 * k, 0.027 * k, 6, 14, PI), ink, 0, -0.1 * k, 0.01);
  sm.rotation.z = PI;
  f.add(sm);
  return f;
}
/** 圓拱門（含門框、門上的小圓窗、門把），門底在 y＝0，正面朝 +z */
export function tentDoor(kit, w, h, doorM, frameM) {
  const o = new THREE.Group();
  o.add(mesh(new THREE.ExtrudeGeometry(arch(w + 0.13, h), { depth: 0.12, bevelEnabled: false, curveSegments: 14 }), frameM, 0, 0, -0.06));
  o.add(mesh(new THREE.ExtrudeGeometry(arch(w, h - 0.02), { depth: 0.1, bevelEnabled: false, curveSegments: 14 }), doorM, 0, 0.02, 0.0));
  for (const i of [-0.5, 0, 0.5]) o.add(mesh(new THREE.BoxGeometry(0.022, h + w * (i ? 0.75 : 0.45), 0.02), kit.mat('tfLine', 0x6d4a30), i * w, (h + w * (i ? 0.75 : 0.45)) / 2 + 0.03, 0.105));
  o.add(mesh(new THREE.CircleGeometry(w * 0.33, 18), kit.glow('tfWin', 0xffe2a0), 0, h + 0.05, 0.125));
  o.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), kit.mat('tfKnob', 0xf2c14e), w * 0.66, h * 0.62, 0.13));
  return o;
}
/** 圓窗（晚上會亮） */
export function tentWindow(kit, r, frameM) {
  const w = new THREE.Group();
  w.add(mesh(new THREE.CircleGeometry(r, 22), kit.glow('tfWin', 0xffe2a0), 0, 0, 0.03));
  w.add(mesh(new THREE.TorusGeometry(r, r * 0.19, 8, 24), frameM, 0, 0, 0.05));
  w.add(mesh(new THREE.BoxGeometry(r * 1.9, 0.05, 0.04), frameM, 0, 0, 0.06), mesh(new THREE.BoxGeometry(0.05, r * 1.9, 0.04), frameM, 0, 0, 0.06));
  return w;
}

const CLOUD = { roughness: 0.95, emissive: 0xb9c8f0, emissiveIntensity: 0.12 };
const puffs = (g, m, list, sg = 20) => {
  for (const [x, y, z, r, sy = 1] of list) {
    const b = mesh(new THREE.SphereGeometry(r, sg, Math.round(sg * 0.65)), m, x, y, z);
    b.scale.y = sy;
    g.add(b);
  }
};

export function buildCloud(sh, add, outside, g, kit) {
  if (outside) cloudOutside(g, kit);
  else cloudInside(sh, g, kit);
}

function cloudOutside(g, kit) {
  const { mat } = kit;
  const white = mat('cdWhite', 0xffffff, CLOUD);
  const shade = mat('cdShade', 0xe9f0ff, { roughness: 0.95 });
  const cream = mat('cdCream', 0xfff6e4, { roughness: 0.6 });
  const gold = mat('cdGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 });
  const root = new THREE.Group();
  root.scale.setScalar(1.08);
  g.add(root);
  const L = 0.75; // 飄在多高
  const up = new THREE.Group();
  up.position.y = L;
  root.add(up);
  RAINBOW.forEach((c, i) => up.add(mesh(new THREE.TorusGeometry(3.05 - 0.2 * i, 0.1, 8, 34, PI), mat(`cdBow${i}`, c, { roughness: 0.5 }), 0.4, 1.7, -1.35)));
  puffs(up, white, [[0, 1.75, -0.1, 2.15, 0.93], [-1.75, 1.35, 0.05, 1.45], [1.8, 1.35, 0.05, 1.45], [-0.95, 2.85, -0.2, 1.3], [0.85, 3.05, -0.25, 1.35], [-2.65, 0.95, 0.1, 0.95], [2.7, 0.95, 0.1, 0.95], [0, 0.75, 0.75, 1.5, 0.75], [-1.55, 0.65, 1.05, 0.95, 0.8], [1.55, 0.65, 1.05, 0.95, 0.8], [2.05, 2.35, -0.2, 0.9], [-2.05, 2.3, -0.2, 0.85]], 24);
  puffs(up, shade, [[-2.1, 0.35, 0.4, 0.75, 0.6], [2.1, 0.35, 0.4, 0.75, 0.6], [0, 0.2, -0.2, 1.6, 0.45]]);
  const d = tentDoor(kit, 0.6, 1.02, mat('cdDoor', 0x8fc4f0, { roughness: 0.5 }), cream);
  d.position.set(0, 0.2, 2.42);
  up.add(d);
  const f = tentFace(kit, 1, 0.5);
  f.position.set(0, 2.62, 1.83);
  f.rotation.x = -0.24;
  up.add(f);
  for (const x of [-1.72, 1.72]) {
    const w = tentWindow(kit, 0.33, cream);
    w.position.set(x, 1.55, 1.46);
    w.rotation.y = x * 0.16;
    up.add(w);
  }
  // 🌈 彩虹階梯
  for (let i = 0; i < 5; i++) root.add(mesh(new THREE.BoxGeometry(1.5 - 0.06 * i, 0.2, 0.42), mat(`cdBow${i}`, RAINBOW[i], { roughness: 0.5 }), 0, 0.12 + i * 0.165, 3.72 - 0.3 * i));
  // 雲底下掛的小雨滴
  for (const [x, l, c] of [[-1.5, 0.32, 4], [-0.95, 0.2, 5], [1.0, 0.22, 4], [1.55, 0.34, 1]]) {
    root.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, l, 5), gold, x, L + 0.05 - l / 2, 1.45));
    const r = mesh(new THREE.SphereGeometry(0.085, 8, 6), mat(`cdBow${c}`, RAINBOW[c], { roughness: 0.5 }), x, L - l - 0.03, 1.45);
    r.scale.y = 1.3;
    root.add(r);
  }
  puffs(root, white, [[-3.2, 0.3, 1.5, 0.5, 0.8], [-2.7, 0.25, 1.85, 0.38, 0.8], [3.2, 0.28, 1.5, 0.46, 0.8], [2.75, 0.2, 1.85, 0.32, 0.8]], 14);
  // 兩支星星路燈
  const lit = kit.glow('cdStar', 0xffe08a);
  for (const x of [-1.6, 1.6]) {
    root.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8), cream, x, 0.57, 2.9));
    root.add(mesh(star(0.2), lit, x, 1.32, 2.86));
  }
  mergeStatic(root, undefined, { thin: true });
}

function cloudInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const H = 2.75;
  const white = mat('cdWhiteIn', 0xffffff, { roughness: 0.95, emissive: 0xc4d2f4, emissiveIntensity: 0.42 }); // 屋裡燈是暖色的，自己亮一點才白白的
  const cream = mat('cdCream', 0xfff6e4, { roughness: 0.6 });
  // 牆、天花板：只畫內側（鏡頭在外面看得進來）
  g.add(mesh(new THREE.CylinderGeometry(R, R, H, 44, 1, true), mat('cdWall', 0xbfe0fb, { side: THREE.BackSide, emissive: 0x7fb4e6, emissiveIntensity: 0.35 }), 0, H / 2, 0));
  const top = mesh(new THREE.SphereGeometry(R, 36, 12, 0, PI * 2, 0, PI / 2), mat('cdTop', 0xa9d3f7, { side: THREE.BackSide, emissive: 0x6fa8e0, emissiveIntensity: 0.4 }), 0, H, 0);
  top.scale.y = 0.42;
  g.add(top);
  const din = mesh(new THREE.ShapeGeometry(arch(0.72, 1.15), 14), mat('cdDoorIn', 0x8fc4f0, { roughness: 0.5 }), 0, 0, R - 0.02);
  din.rotation.y = PI;
  g.add(din);
  // 後半圈：牆腳、天花板邊的雲（貼著牆，不佔走道）
  const deco = new THREE.Group();
  g.add(deco);
  let q = 7;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 17; i++) {
    const a = PI * (0.98 + (i / 16) * 1.04);
    const r = 0.36 + rnd() * 0.18;
    puffs(deco, white, [[Math.cos(a) * (R + 0.12), 0.1 + rnd() * 0.08, Math.sin(a) * (R + 0.12), r]], 14);
    puffs(deco, white, [[Math.cos(a) * (R + 0.05), H + 0.06 + rnd() * 0.1, Math.sin(a) * (R + 0.05), r + 0.06]], 14);
  }
  // 天花板飄幾朵小雲
  for (const [x, y, z, k] of [[-1.5, 3.45, -1.6, 0.26], [1.3, 3.6, -1.9, 0.3], [0.1, 3.9, -0.8, 0.22]]) puffs(deco, white, [[x, y, z, k], [x - k, y - 0.05, z, k * 0.7], [x + k, y - 0.05, z, k * 0.75]], 12);
  mergeStatic(deco);

  // 🌈 彩虹窗（後牆正中間、床的上面）
  const win = new THREE.Group();
  win.position.set(0, 1.28, -R + 0.14);
  win.userData.fix = true;
  g.add(win);
  win.add(mesh(new THREE.ShapeGeometry(arch(0.86, 0.12), 20), glow('cdSky', 0x7db9ee), 0, -0.06, 0));
  RAINBOW.forEach((c, i) => win.add(mesh(new THREE.TorusGeometry(1.28 - 0.085 * i, 0.046, 7, 26, PI), mat(`cdBow${i}`, c, { roughness: 0.5 }), 0, 0.06, 0.05)));
  puffs(win, white, [[-1.12, 0.05, 0.08, 0.24], [-0.86, -0.03, 0.12, 0.19], [1.12, 0.05, 0.08, 0.24], [0.86, -0.03, 0.12, 0.19], [-0.24, 0.3, 0.04, 0.11], [-0.09, 0.35, 0.04, 0.14], [0.09, 0.3, 0.04, 0.1]], 12);
  for (const c of win.children) c.position.multiplyScalar(0.84), c.scale.multiplyScalar(0.84); // 上緣不要被天花板的雲遮到（整組的 scale 留給 fix 用）
  mergeStatic(win);

  // ☁️ 雲朵床：靠後牆橫放，枕頭在左邊；有人躺就慢慢飄起來
  const BZ = -R + 0.72;
  const hold = new THREE.Group();
  hold.position.set(0, 0, BZ);
  hold.userData.fix = true;
  g.add(hold);
  const bed = new THREE.Group();
  hold.add(bed);
  const body = new THREE.Group();
  bed.add(body);
  puffs(body, white, [[-0.72, 0.2, 0.22, 0.27, 0.8], [-0.24, 0.19, 0.3, 0.27, 0.8], [0.26, 0.19, 0.3, 0.27, 0.8], [0.74, 0.2, 0.22, 0.27, 0.8], [-0.72, 0.2, -0.2, 0.27, 0.8], [0.74, 0.2, -0.2, 0.27, 0.8], [0, 0.2, -0.1, 0.62, 0.34], [-0.5, 0.21, 0, 0.42, 0.5], [0.5, 0.21, 0, 0.42, 0.5]], 16);
  puffs(body, mat('cdShade', 0xe9f0ff, { roughness: 0.95 }), [[-0.86, 0.42, 0.14, 0.17, 0.75], [-0.88, 0.45, -0.06, 0.2, 0.75], [-0.86, 0.42, -0.24, 0.16, 0.75]], 12);
  const quilt = mesh(new THREE.SphereGeometry(0.56, 20, 10, 0, PI * 2, 0, PI / 2), mat('cdBow5', RAINBOW[5], { roughness: 0.5 }), 0.32, 0.3, 0.02);
  quilt.scale.set(1.05, 0.24, 0.72);
  body.add(quilt);
  mergeStatic(body);
  const shadow = mesh(new THREE.CircleGeometry(0.75, 24), mat('cdShadow', 0x6b7fa8, { transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.012, 0.03);
  shadow.rotation.x = -PI / 2;
  shadow.scale.y = 0.55;
  hold.add(shadow);
  let lift = 0;
  (g.userData.watch ??= []).push({ x: 0, z: BZ, dx: 0, dz: 0, r: 0.55, on: false }); // homeRoom 每幀看有沒有人躺在這裡
  const seen = g.userData.watch.at(-1);
  tickersOf(g).push((dt, time) => {
    lift += ((seen.on ? 1 : 0) - lift) * Math.min(1, dt * 1.2);
    bed.position.y = lift * (0.34 + Math.sin(time * 1.1) * 0.07);
    bed.rotation.z = lift * Math.sin(time * 0.8) * 0.025;
    shadow.scale.set(1 - lift * 0.2, 0.55 - lift * 0.12, 1);
  });
  (g.userData.seats ??= []).push({ x: 0, z: BZ, dx: 0, dz: 0.02, y: 0.38, a: PI / 2, sleep: true, mover: bed, float: true });
  (g.userData.solids ??= []).push({ x: 0, z: BZ, dx: -0.6, dz: 0, r: 0.42 }, { x: 0, z: BZ, dx: 0, dz: 0, r: 0.42 }, { x: 0, z: BZ, dx: 0.6, dz: 0, r: 0.42 });

  // 🌧️ 小雨雲＋花盆：右邊牆
  const RX = R - 0.6;
  const RZ = -0.35;
  const rain = new THREE.Group();
  rain.position.set(RX, 0, RZ);
  rain.userData.fix = true;
  g.add(rain);
  const pot = new THREE.Group();
  rain.add(pot);
  const potM = mat('cdPot', 0x8fc4f0, { roughness: 0.5 });
  pot.add(mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.3, 18), potM, 0, 0.15, 0), mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 22), cream, 0, 0.3, 0), mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 18), mat('cdSoil', 0x8a6248), 0, 0.29, 0));
  pot.children[1].rotation.x = PI / 2;
  mergeStatic(pot);
  const green = mat('cdStem', 0x6fb87f);
  const FL = [[-0.15, 0.36, 0.06, 0], [0, 0.46, -0.05, 2], [0.15, 0.34, 0.05, 5], [0.03, 0.28, 0.16, 1]];
  const flowers = FL.map(([x, h, z, c]) => {
    const f = new THREE.Group();
    f.position.set(x, 0.3, z);
    f.add(mesh(new THREE.CylinderGeometry(0.012, 0.014, h, 5), green, 0, h / 2, 0));
    const leaf = mesh(new THREE.SphereGeometry(0.05, 6, 5), green, 0.05, h * 0.4, 0);
    leaf.scale.set(1.2, 0.3, 0.6);
    f.add(leaf);
    const head = new THREE.Group();
    head.position.y = h;
    head.rotation.x = -0.5;
    for (let i = 0; i < 5; i++) {
      const p = mesh(new THREE.SphereGeometry(0.045, 7, 5), mat(`cdBow${c}`, RAINBOW[c], { roughness: 0.5 }), 0, Math.sin(i * 1.257) * 0.055, Math.cos(i * 1.257) * 0.055);
      p.position.set(Math.cos(i * 1.257) * 0.055, Math.sin(i * 1.257) * 0.055, 0);
      p.scale.z = 0.4;
      head.add(p);
    }
    head.add(mesh(new THREE.SphereGeometry(0.03, 7, 5), mat('cdHeart', 0xfff0b0), 0, 0, 0.015));
    f.add(head);
    f.userData.head = head;
    mergeStatic(head);
    rain.add(f);
    return f;
  });
  const cloud = new THREE.Group();
  cloud.position.set(0, 1.72, 0);
  cloud.rotation.y = -0.75; // 臉朝房間中間
  rain.add(cloud);
  const cb = new THREE.Group();
  cloud.add(cb);
  puffs(cb, mat('cdRain', 0xe3ebfa, { roughness: 0.95, emissive: 0xaebfe8, emissiveIntensity: 0.12 }), [[0, 0, 0, 0.3], [-0.28, -0.06, 0, 0.21], [0.29, -0.06, 0, 0.22], [0.07, 0.15, -0.03, 0.22]], 14);
  const face = tentFace(kit, 0.32, 0.32);
  face.position.set(0, 0.0, 0.285);
  cb.add(face);
  mergeStatic(cb);
  // 雨滴一次畫完
  const N = 18;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 5).scale(1, 2, 1), mat('cdDrop', 0x6fb4ea, { roughness: 0.2 }), N);
  drops.visible = false;
  drops.frustumCulled = false;
  rain.add(drops);
  const m4 = new THREE.Matrix4();
  // 下完雨，花盆上面有一道迷你彩虹
  const mini = new THREE.Group();
  mini.position.set(0, 0.62, 0);
  mini.rotation.y = -0.75;
  RAINBOW.forEach((c, i) => mini.add(mesh(new THREE.TorusGeometry(0.42 - 0.032 * i, 0.017, 5, 20, PI), mat(`cdBow${i}`, c, { roughness: 0.5 }))));
  mergeStatic(mini);
  mini.visible = false;
  rain.add(mini);
  const RAIN = 4.5;
  const END = 20;
  let t = -1; // -1＝沒在下雨；0～＝下了幾秒
  cloud.userData.pop = () => {
    if (t >= 0 && t < RAIN + 2) return false;
    t = 0;
    return true;
  };
  const pose = (time) => {
    const raining = t >= 0 && t < RAIN;
    cloud.position.y = 1.72 + Math.sin(time * 1.3) * 0.04;
    cb.scale.setScalar(raining ? 1 + Math.sin(time * 9) * 0.03 : 1);
    drops.visible = raining;
    if (raining) {
      for (let i = 0; i < N; i++) {
        const k = (time * 1.5 + i * 0.37) % 1;
        m4.makeTranslation(Math.sin(i * 7.1) * 0.24, 1.5 - k * 1.15, Math.cos(i * 5.3) * 0.2);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
    }
    // 平常是小花苞；下雨時一朵一朵開，20 秒後慢慢收回去
    flowers.forEach((f, i) => {
      const open = t < 0 ? 0 : ease(clamp((t - 1.2 - i * 0.7) / 0.9)) * (1 - ease(clamp((t - END + 2) / 2)));
      f.scale.set(1, 0.45 + open * 0.55, 1);
      f.userData.head.scale.set(0.4 + open * 0.85, (0.4 + open * 0.85) / (0.45 + open * 0.55), 0.4 + open * 0.85);
      f.rotation.z = Math.sin(time * 1.4 + i) * 0.05 * (0.4 + open);
    });
    const bow = t < 0 ? 0 : ease(clamp((t - RAIN) / 0.8)) * (1 - ease(clamp((t - END + 3) / 1)));
    mini.visible = bow > 0.02;
    mini.scale.setScalar(Math.max(0.02, bow));
  };
  pose(0);
  tickersOf(g).push((dt, time) => {
    if (t >= 0 && (t += dt) > END) t = -1;
    pose(time);
  });
  g.userData.solids.push({ x: RX, z: RZ, dx: 0, dz: 0, r: 0.34 });
  gadget(g, 'raincloud', RX - 0.75, RZ, cloud, true);
}
