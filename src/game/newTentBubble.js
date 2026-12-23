import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { tentFace, tentDoor } from './newTentCloud.js';

/**
 * 🫧 湖底泡泡屋（作者 12/23 看過模擬圖「都喜歡」，兩種月票 500 🌰，3/1 開賣）
 *   外面：一顆裝著湖水的大玻璃泡泡，門口是貝殼小門廊（有臉）、珊瑚、水草
 *   屋裡：四周都是水，玻璃外面游的是主人自己釣過的魚（伺服器給 home.fd；沒釣過就放三條小魚）
 *   互動：🫧 泡泡機（吹一串泡泡）、🦪 珍珠貝（打開，魚群游過來繞一圈）；只好看，沒有加成
 *   魚的模型由 homeRoom 傳進來（userData.setFish(魚, 做魚的函式, 丟掉的函式)），魚離開畫面不用算
 */
const { PI } = Math;
const FISH_C = [0xff9a5c, 0x6cc4e8, 0xffd45e, 0xf58fb0, 0x8fd694];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
const clamp = (k) => Math.max(0, Math.min(1, k));
const ease = (k) => k * k * (3 - 2 * k);

/** 扇貝：波浪邊的扇形＋幾條紋路，底在原點、往上長，正面朝 +z */
function scallop(r, m, line) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const n = 7;
  const aw = 1.12;
  const pt = (k) => {
    const a = -aw + (2 * aw * k) / n;
    return [Math.sin(a) * r, Math.cos(a) * r * 0.95 + 0.08 * r];
  };
  s.moveTo(-r * 0.16, 0);
  s.lineTo(...pt(0));
  for (let k = 0; k < n; k++) {
    const am = -aw + (2 * aw * (k + 0.5)) / n;
    s.quadraticCurveTo(Math.sin(am) * r * 1.17, Math.cos(am) * r * 1.12 + 0.08 * r, ...pt(k + 1));
  }
  s.lineTo(r * 0.16, 0);
  s.closePath();
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: r * 0.12, bevelEnabled: true, bevelSize: r * 0.06, bevelThickness: r * 0.06, bevelSegments: 2, curveSegments: 5 }), m, 0, 0, -r * 0.06));
  for (let k = 1; k < n; k++) {
    const a = -aw + (2 * aw * k) / n;
    const q = mesh(new THREE.CylinderGeometry(r * 0.012, r * 0.028, r * 0.8, 5), line, Math.sin(a) * r * 0.52, Math.cos(a) * r * 0.5 + 0.04 * r, r * 0.13);
    q.rotation.z = -a;
    g.add(q);
  }
  g.add(mesh(new THREE.BoxGeometry(r * 0.5, r * 0.16, r * 0.2), m));
  return g;
}
const weed = (g, m, x, z, h) => {
  for (const o of [-0.12, 0.1]) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x + o, 0, z), V(x + o + 0.14, h * 0.35, z), V(x + o - 0.1, h * 0.7, z), V(x + o + 0.08, h, z)]), 12, 0.055, 6), m));
};
const coral = (g, m, x, z, k) => {
  for (const [dx, h, t] of [[0, 0.9, 0], [-0.16, 0.6, 0.45], [0.17, 0.68, -0.4], [-0.05, 0.5, -0.7]]) {
    const q = mesh(new THREE.CapsuleGeometry(0.075 * k, h * k, 4, 8), m, x + dx * k, h * k * 0.55, z);
    q.rotation.z = t;
    g.add(q);
  }
};
/** 簡單的小魚（外面看、還沒釣過魚時用），頭朝 +x */
function toyFish(kit, i) {
  const g = new THREE.Group();
  const c = kit.mat(`bbFish${i}`, FISH_C[i % 5], { roughness: 0.45 });
  const ink = kit.mat('tfInk', 0x4a3426, { roughness: 0.4 });
  const b = mesh(new THREE.SphereGeometry(0.3, 14, 10), c);
  b.scale.set(1.35, 0.9, 0.6);
  const t = mesh(new THREE.ConeGeometry(0.22, 0.34, 4), c, -0.5, 0, 0);
  t.rotation.z = -PI / 2;
  t.scale.z = 0.35;
  const w = mesh(new THREE.SphereGeometry(0.302, 12, 9), kit.mat('bbStripe', 0xffffff, { roughness: 0.5 }), 0.08, 0, 0);
  w.scale.set(0.3, 0.9, 0.61);
  g.add(b, t, w);
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.05, 7, 5), ink, 0.27, 0.05, s * 0.13));
  return g;
}

export function buildBubble(sh, add, outside, g, kit) {
  if (outside) bubbleOutside(g, kit);
  else bubbleInside(sh, g, kit);
}
const shells = (kit) => ({
  pink: kit.mat('bbShell', 0xffb7a6, { roughness: 0.4, emissive: 0xff9f98, emissiveIntensity: 0.28 }),
  line: kit.mat('bbShellLine', 0xe39a8b, { roughness: 0.5 }),
  sand: kit.mat('bbSand', 0xf2dfb6, { roughness: 0.95 }),
  gold: kit.mat('bbGold', 0xe2b457, { metalness: 0.35, roughness: 0.4 }),
  wood: kit.mat('bbWood', 0xc99a66),
  weed: kit.mat('bbWeed', 0x58a97c),
  c1: kit.mat('bbCoral1', 0xff8f86),
  c2: kit.mat('bbCoral2', 0xf6a6c8),
});

function bubbleOutside(g, kit) {
  const { mat } = kit;
  const m = shells(kit);
  const root = new THREE.Group();
  root.scale.setScalar(1.08);
  g.add(root);
  root.add(mesh(new THREE.CylinderGeometry(3.1, 3.35, 0.4, 40), m.sand, 0, 0.2, 0));
  root.add(mesh(new THREE.CylinderGeometry(2.35, 2.3, 0.12, 32), m.wood, 0, 0.8, 0));
  // 泡泡裡的小魚
  for (const [x, y, z, k, i, ry] of [[-1.55, 3.6, 1.7, 0.85, 0, 0.2], [1.45, 4.05, 1.3, 0.75, 3, 2.8], [1.75, 2.5, 1.75, 0.62, 2, 3.0], [-1.95, 2.1, 1.55, 0.55, 4, 0.3], [0.1, 4.55, 1.15, 0.5, 1, 0.1]]) {
    const f = toyFish(kit, i);
    f.position.set(x, y, z);
    f.rotation.y = ry;
    f.scale.setScalar(k);
    root.add(f);
  }
  // 貝殼門廊
  const pr = new THREE.Group();
  pr.position.set(0, 0.35, 2.5);
  root.add(pr);
  pr.add(mesh(new THREE.CylinderGeometry(1.0, 1.05, 1.9, 28), mat('bbPorch', 0xfff1e2), 0, 0.9, -0.15));
  const dm = mesh(new THREE.SphereGeometry(1.05, 24, 14), mat('bbPorchTop', 0xffc9b8, { roughness: 0.45 }), 0, 1.8, -0.15);
  dm.scale.y = 0.62;
  pr.add(dm);
  const d = tentDoor(kit, 0.54, 0.96, mat('bbDoor', 0x3f9fb5), m.gold);
  d.position.set(0, 0.02, 0.86);
  pr.add(d);
  const sc = scallop(1.1, m.pink, m.line);
  sc.position.set(0, 1.75, 0.93);
  pr.add(sc);
  const f = tentFace(kit, 0.75, 0.34);
  f.position.set(0, 2.32, 1.13);
  pr.add(f);
  for (const [x, z, k, mm] of [[-1.7, 2.7, 0.45, 'c2'], [1.95, 2.55, 0.4, 'pink']]) {
    const o = scallop(k, m[mm], m.line);
    o.position.set(x, 0.42, z);
    o.rotation.x = -0.45;
    root.add(o);
  }
  coral(root, m.c1, -2.55, 1.9, 1.2);
  coral(root, m.c2, 2.6, 1.75, 1.05);
  weed(root, m.weed, -2.95, 1.1, 1.7);
  weed(root, m.weed, 2.95, 0.9, 1.45);
  weed(root, m.weed, -2.1, 2.5, 0.95);
  // 反光、浮在上面的小泡泡
  const hi = kit.glow('bbHi', 0xffffff);
  const arc = [];
  for (let k = 0; k <= 8; k++) arc.push(V(Math.cos(2.15 + k * 0.094) * 2.3, 2.65 + Math.sin(2.15 + k * 0.094) * 2.3, 1.86));
  root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 14, 0.06, 6), hi));
  mergeStatic(root, undefined, { thin: true });
  // 透明的放最後、不跟別的合（先畫裡面的水、再畫玻璃）
  const water = mesh(new THREE.SphereGeometry(2.78, 32, 20), mat('bbWater', 0x7fd6f2, { emissive: 0x3fa8d8, emissiveIntensity: 0.6, transparent: true, opacity: 0.5, depthWrite: false }), 0, 2.65, 0);
  const small = mat('bbSmall', 0xd6f6ff, { emissive: 0x6fb8d8, emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false });
  root.add(water, mesh(new THREE.SphereGeometry(2.95, 32, 20), mat('bbGlass', 0xcdf3ff, { roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false }), 0, 2.65, 0));
  for (const [x, y, z, r] of [[2.2, 5.4, 0.5, 0.24], [2.5, 5.95, 0.2, 0.15], [-2.3, 5.2, 0.4, 0.16], [-2.0, 5.75, 0.2, 0.1]]) root.add(mesh(new THREE.SphereGeometry(r, 12, 9), small, x, y, z));
}

/** 屋裡的魚可以在多遠、多高的地方游 */
const LANES = [[0.95, 2.5, 0.16, 0.0], [1.02, 3.2, 0.12, 0.37], [0.98, 1.7, 0.19, 0.62], [1.05, 2.85, 0.14, 0.81], [1.0, 2.1, 0.17, 0.18], [1.03, 1.25, 0.13, 0.5]];

function bubbleInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  const m = shells(kit);
  const OUT = R * 1.32; // 水的那一面在玻璃外面
  // 水：上面亮、下面深（顏色寫在頂點，不用貼圖）；只畫內側，鏡頭在外面看得進來
  const wg = new THREE.SphereGeometry(OUT, 40, 20, 0, PI * 2, 0, PI * 0.56);
  const col = new Float32Array(wg.attributes.position.count * 3);
  const hiC = new THREE.Color(0x8fdcf5);
  const loC = new THREE.Color(0x1f6fa3);
  const c = new THREE.Color();
  for (let i = 0; i < col.length / 3; i++) c.copy(loC).lerp(hiC, clamp(wg.attributes.position.getY(i) / OUT)).toArray(col, i * 3);
  wg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(mesh(wg, glow('bbSea', 0xffffff).vertexColors ? glow('bbSea', 0xffffff) : Object.assign(glow('bbSea', 0xffffff), { vertexColors: true, side: THREE.BackSide, fog: false })));
  // 玻璃外面的沙地
  const sand = mesh(new THREE.RingGeometry(R - 0.02, OUT + 0.05, 44), m.sand, 0, -0.02, 0);
  sand.rotation.x = -PI / 2;
  g.add(sand);
  const deco = new THREE.Group();
  g.add(deco);
  // 玻璃的骨架（後半圈）、底下一圈木邊
  const rib = mat('bbRib', 0xf2e6d0, { roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const a = PI + (i / 4) * PI;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const e = (k / 10) * (PI / 2);
      pts.push(V(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R * 1.08, Math.sin(a) * Math.cos(e) * R));
    }
    deco.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.035, 6), rib));
  }
  const rim = mesh(new THREE.TorusGeometry(R - 0.02, 0.09, 7, 40, PI * 1.1), m.wood, 0, 0.09, 0);
  rim.rotation.set(-PI / 2, 0, -PI * 0.05);
  deco.add(rim);
  // 外面的珊瑚、水草、貝殼
  const at = (a, r) => [Math.cos(a * PI) * R * r, Math.sin(a * PI) * R * r];
  for (const [a, r, h] of [[1.12, 1.12, 1.5], [1.86, 1.12, 1.3], [1.33, 1.18, 0.9], [1.68, 1.16, 1.05]]) weed(deco, m.weed, ...at(a, r), h);
  coral(deco, m.c1, ...at(1.22, 1.13), 1.0);
  coral(deco, m.c2, ...at(1.77, 1.14), 0.9);
  for (const [a, k, mm] of [[1.42, 0.3, 'pink'], [1.6, 0.26, 'c2']]) {
    const s = scallop(k, m[mm], m.line);
    const [x, z] = at(a, 1.1);
    s.position.set(x, 0.05, z);
    s.rotation.x = -0.4;
    deco.add(s);
  }
  // 門：只畫朝屋裡的那一面（站在門口時鏡頭在門外，才不會被門擋住看不到自己）
  const flat = (w, h) => {
    const q = new THREE.Shape();
    q.moveTo(-w, 0);
    q.lineTo(w, 0);
    q.lineTo(w, h);
    q.absarc(0, h, w, 0, PI, false);
    return new THREE.ShapeGeometry(q, 14);
  };
  const door = new THREE.Group();
  door.position.set(0, 0, R - 0.02);
  door.rotation.y = PI;
  door.add(mesh(flat(0.73, 1.1), m.gold), mesh(flat(0.6, 1.08), mat('bbDoor', 0x3f9fb5), 0, 0, 0.01), mesh(new THREE.CircleGeometry(0.2, 18), glow('tfWin', 0xffe2a0), 0, 1.15, 0.02));
  g.add(door);
  mergeStatic(deco);

  // 🐟 游來游去的魚（後半圈來回，不會擋在鏡頭前面）
  const school = new THREE.Group();
  g.add(school);
  let fish = [];
  let gather = 0; // 0＝各游各的、1＝聚在珍珠貝上面繞圈
  g.userData.setFish = (list, make, drop) => {
    for (const f of fish) school.remove(f.o), f.drop?.(f.o);
    const own = make ? (list ?? []).slice(0, LANES.length) : [];
    fish = (own.length ? own : [0, 1, 2]).map((q, i) => {
      const o = own.length ? make(q.f) : mergeStatic(toyFish(kit, i));
      o.scale.setScalar(own.length ? q.k : 0.7);
      o.traverse((x) => x.isMesh && (x.castShadow = false));
      school.add(o);
      return { o, lane: LANES[i], tail: o.userData.tail, s: 0, face: 1, drop: own.length ? drop : null };
    });
  };
  g.userData.setFish([], null);
  // 上下一樣大：擴建時高度放得比較少，魚不要被壓扁
  g.userData.fit = (k, ky) => {
    school.userData.sq = k / ky;
    school.userData.inv = 1 / k;
  };
  const pos = new THREE.Vector3();
  tickersOf(g).push((dt, time) => {
    gather += ((open > 0.5 ? 1 : 0) - gather) * Math.min(1, dt * 1.6);
    const inv = school.userData.inv ?? 1;
    const sq = school.userData.sq ?? 1;
    fish.forEach((f, i) => {
      const [r, y, sp, ph] = f.lane;
      // 來回：-1～1，兩頭慢慢轉身
      const w = Math.sin((time * sp + ph) * PI);
      const dir = Math.cos((time * sp + ph) * PI);
      const a = PI * 1.5 + w * 1.25;
      pos.set(Math.cos(a) * R * (r + 0.13), y + Math.sin(time * 0.9 + i * 2) * 0.12, Math.sin(a) * R * (r + 0.13));
      let yaw = -a + (dir > 0 ? -PI / 2 : PI / 2);
      if (gather > 0.01) {
        const b = time * 1.5 + (i / fish.length) * PI * 2;
        const e = ease(gather);
        pos.x += (Math.cos(b) * 1.25 - pos.x) * e;
        pos.y += (2.35 + Math.sin(b) * 0.55 - pos.y) * e;
        pos.z += (-R * 1.12 - pos.z) * e;
        if (e > 0.5) yaw = Math.sin(b) > 0 ? PI : 0;
      }
      // 水的背景是圓頂：越高越窄，魚不要游出去（不然會被背景切掉一塊，看起來尾巴跟身體分開）
      const far = Math.hypot(pos.x, pos.z);
      const lim = Math.sqrt(Math.max(1, (R * 1.2) ** 2 - pos.y ** 2));
      if (far > lim) (pos.x *= lim / far), (pos.z *= lim / far);
      f.o.position.copy(pos);
      let dy = yaw - f.o.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      f.o.rotation.y += dy * Math.min(1, dt * 3.5);
      const s = (f.k ??= f.o.scale.x) * inv;
      f.o.scale.set(s, s * sq, s);
      if (f.tail) f.tail.rotation.y = Math.sin(time * (gather > 0.4 ? 14 : 7) + i) * 0.35;
    });
  });

  // 🫧 一直往上冒的小泡泡（玻璃外面，一次畫完）
  const bubM = mat('bbTiny', 0xd8f6ff, { emissive: 0x9fdcf2, emissiveIntensity: 0.5, transparent: true, opacity: 0.6, depthWrite: false });
  const N = 24;
  const tiny = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), bubM, N);
  tiny.frustumCulled = false;
  g.add(tiny);
  const m4 = new THREE.Matrix4();
  const rise = (time) => {
    for (let i = 0; i < N; i++) {
      const k = (time * (0.07 + (i % 5) * 0.012) + i * 0.381) % 1;
      const a = PI * (1.05 + ((i * 0.618) % 1) * 0.9);
      const r = R * (1.1 + (i % 3) * 0.05) * Math.cos(k * 1.05);
      const s = 0.4 + (i % 4) * 0.3;
      m4.makeScale(s, s, s).setPosition(Math.cos(a) * r + Math.sin(time + i) * 0.05, 0.2 + k * R * 0.95, Math.sin(a) * r);
      tiny.setMatrixAt(i, m4);
    }
    tiny.instanceMatrix.needsUpdate = true;
  };
  rise(0);
  tickersOf(g).push((dt, time) => rise(time));

  // 🦪 珍珠貝：後牆正中間
  const SZ = -R + 0.62;
  const sh1 = new THREE.Group();
  sh1.position.set(0, 0, SZ);
  sh1.userData.fix = true;
  g.add(sh1);
  const base = new THREE.Group();
  sh1.add(base);
  base.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.5, 16), m.sand, 0, 0.25, 0), mesh(new THREE.SphereGeometry(0.14, 10, 7), m.c2, 0.26, 0.08, 0.12), mesh(new THREE.SphereGeometry(0.1, 9, 6), m.c1, -0.27, 0.06, 0.14));
  const low = scallop(0.62, mat('bbShellIn', 0xffd9cc, { roughness: 0.4 }), m.line);
  low.rotation.x = PI / 2;
  low.position.set(0, 0.55, -0.3);
  base.add(low);
  mergeStatic(base);
  const lid = new THREE.Group();
  lid.position.set(0, 0.6, -0.3);
  lid.add(scallop(0.66, m.pink, m.line));
  mergeStatic(lid);
  sh1.add(lid);
  const pearl = mesh(new THREE.SphereGeometry(0.15, 18, 12), mat('bbPearl', 0xfff6ee, { roughness: 0.15, emissive: 0xffe9d0, emissiveIntensity: 0.55 }), 0, 0.74, 0.02);
  sh1.add(pearl);
  let open = 0;
  let t1 = -1;
  lid.userData.pop = () => {
    if (t1 >= 0) return false;
    t1 = 0;
    return true;
  };
  const lidPose = (time) => {
    open = t1 < 0 ? 0 : ease(clamp(t1 / 0.8)) * (1 - ease(clamp((t1 - 9) / 0.9)));
    lid.rotation.x = 1.28 - open * 1.5; // 平常只開一條縫，看得到珍珠在發光
    pearl.scale.setScalar(0.8 + open * (0.3 + Math.sin(time * 4) * 0.04));
    pearl.position.y = 0.7 + open * 0.08;
  };
  lidPose(0);
  tickersOf(g).push((dt, time) => {
    if (t1 >= 0 && (t1 += dt) > 10) t1 = -1;
    lidPose(time);
  });
  (g.userData.solids ??= []).push({ x: 0, z: SZ, dx: 0, dz: 0, r: 0.42 });
  gadget(g, 'pearlshell', 0, SZ + 0.85, lid, true);

  // 🫧 泡泡機：右邊
  const BX = R - 0.6;
  const BZ = -0.35;
  const mac = new THREE.Group();
  mac.position.set(BX, 0, BZ);
  mac.userData.fix = true;
  g.add(mac);
  const mb = new THREE.Group();
  mac.add(mb);
  mb.add(mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.62, 20), m.pink, 0, 0.31, 0), mesh(new THREE.CylinderGeometry(0.31, 0.29, 0.08, 20), m.gold, 0, 0.65, 0), mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 12), m.gold, 0, 0.76, 0));
  const horn = mesh(new THREE.CylinderGeometry(0.27, 0.07, 0.3, 20, 1, true), mat('bbHorn', 0xf4c95d, { side: THREE.DoubleSide, metalness: 0.2, roughness: 0.5 }), 0, 0.96, 0);
  mb.add(horn);
  const fc = tentFace(kit, 0.42, 0.24);
  const hold = new THREE.Group();
  hold.rotation.y = -0.9; // 臉朝房間中間
  fc.position.set(0, 0.36, 0.335);
  fc.rotation.x = -0.12;
  hold.add(fc);
  mb.add(hold);
  mergeStatic(mb);
  const BN = 22;
  const big = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 12, 9), mat('bbSoap', 0xe9fbff, { emissive: 0xbfeaf8, emissiveIntensity: 0.35, roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false }), BN);
  big.visible = false;
  big.frustumCulled = false;
  mac.add(big);
  const LONG = 7;
  let t2 = -1;
  mb.userData.pop = () => {
    if (t2 >= 0 && t2 < 3) return false;
    t2 = 0;
    return true;
  };
  tickersOf(g).push((dt, time) => {
    if (t2 < 0) return;
    t2 += dt;
    if (t2 > LONG) {
      t2 = -1;
      big.visible = false;
      mb.scale.set(1, 1, 1);
      return;
    }
    big.visible = true;
    const puff = t2 < 3 ? Math.abs(Math.sin(t2 * 7)) * 0.05 : 0;
    mb.scale.set(1 + puff, 1 - puff, 1 + puff);
    for (let i = 0; i < BN; i++) {
      const u = (t2 - i * 0.14) / 3.8; // 一顆一顆吹出來，往房間飄、慢慢變大，最後「啵」不見
      const s = u <= 0 || u >= 1 ? 0.0001 : Math.min(1, u * 5) * (0.45 + (i % 5) * 0.22) * (u > 0.96 ? 1.25 : 1);
      const k = clamp(u);
      m4.makeScale(s, s, s).setPosition(-k * (0.7 + (i % 6) * 0.55) + Math.sin(time * 2 + i) * 0.08, 1.1 + k * (1.0 + (i % 4) * 0.35), k * (((i * 0.618) % 1) - 0.4) * 3.2 + Math.cos(time * 1.7 + i) * 0.06);
      big.setMatrixAt(i, m4);
    }
    big.instanceMatrix.needsUpdate = true;
  });
  g.userData.solids.push({ x: BX, z: BZ, dx: 0, dz: 0, r: 0.35 });
  gadget(g, 'bubblemachine', BX - 0.75, BZ, mb, true);
}
