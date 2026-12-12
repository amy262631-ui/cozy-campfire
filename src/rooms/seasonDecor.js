import * as THREE from 'three';
import { isCnyDecor, isAutumn } from '../game/season.js';
import { underRoof } from './xmasDecor.js';

/**
 * 🧧🍁 季節場景（作者 12/12：聖誕後保留下雪、拿掉聖誕裝飾；1/1～元宵新年；元宵後楓葉秋天）
 *   日期規則在 game/season.js（isCnyDecor、isAutumn）；每 30 秒看一次日期，跨日不用重新整理
 *
 *   buildSeasonDecor({
 *     spots,      [{x,z,s}]：本來放小聖誕樹的地方 → 新年放燈籠柱、秋天種楓樹
 *     strings,    [{x0,z0,x1,z1,y,n}]：本來的聖誕燈串 → 新年換成一串紅燈籠
 *     hangs,      [{x,y,z,s}]：直接掛一顆紅燈籠的地方（柱子上、拱門下）
 *     leafArea,   (rand) => {x,z} | null：地上落葉撒在哪（回傳 null 就不放）
 *     recolor,    [{ inst: InstancedMesh } | { mat: Material }]：秋天變紅橘色的樹
 *     shelters,   [{x0,x1,z0,z1,y,on?}]：有屋頂的地方，飄楓葉落到屋頂就收掉
 *     y,          (x,z) => 地面高度
 *   }) → { group, update(dt, time, center, calm) }
 *
 *   效能：燈籠、楓樹的葉子、落葉都用 InstancedMesh；飄楓葉是一團 Points 跟著鏡頭（跟下雪一樣）
 */
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const AUTUMN = [0xc8401e, 0xd8641e, 0xe89a2a, 0xb8301a, 0xd87a1a, 0x9a3a1a];

function leafTex() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.fillStyle = '#fff';
  x.beginPath();
  // 楓葉：五個尖角
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 ? 12 : 28;
    x.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r);
  }
  x.fill();
  x.fillRect(31, 40, 2, 20);
  return new THREE.CanvasTexture(cv);
}

/** 一堆紅燈籠（InstancedMesh：燈籠身、上下金蓋、流蘇） */
function lanternSet(list) {
  const g = new THREE.Group();
  if (!list.length) return { group: g, bodies: null };
  const n = list.length;
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshLambertMaterial({ color: 0xe0281e, emissive: 0x7a0c08 }), n);
  const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), lam(0xe8b83a), n * 2);
  const tassel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.02, 0.18, 5), lam(0xf2c84a), n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  list.forEach((l, i) => {
    const k = l.s ?? 1;
    body.setMatrixAt(i, m.compose(p.set(l.x, l.y, l.z), q, s.set(k, k * 0.82, k)));
    cap.setMatrixAt(i * 2, m.compose(p.set(l.x, l.y + 0.145 * k, l.z), q, s.setScalar(k)));
    cap.setMatrixAt(i * 2 + 1, m.compose(p.set(l.x, l.y - 0.145 * k, l.z), q, s.setScalar(k)));
    tassel.setMatrixAt(i, m.compose(p.set(l.x, l.y - 0.26 * k, l.z), q, s.setScalar(k)));
  });
  g.add(body, cap, tassel);
  return { group: g, bodies: body };
}

/** 一棵楓樹（樹幹＋幾團紅橘色的葉子；葉子是 InstancedMesh 一次畫完） */
function maples(spots, y) {
  const g = new THREE.Group();
  if (!spots.length) return g;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1.8, 6).translate(0, 0.9, 0), lam(0x5a3a26), spots.length);
  const blobs = [];
  spots.forEach((p, i) => {
    const k = p.s ?? 1;
    for (const [dx, dy, dz, r] of [[0, 2.3, 0, 0.95], [0.55, 2.0, 0.2, 0.7], [-0.5, 2.05, -0.15, 0.72], [0.1, 2.75, -0.35, 0.6], [-0.2, 2.6, 0.45, 0.62]]) blobs.push({ x: p.x + dx * k, y: y(p.x, p.z) + dy * k, z: p.z + dz * k, r: r * k, c: AUTUMN[(i * 3 + blobs.length) % AUTUMN.length] });
  });
  const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), lam(0xffffff), blobs.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  spots.forEach((sp, i) => trunk.setMatrixAt(i, m.compose(p.set(sp.x, y(sp.x, sp.z), sp.z), q, s.setScalar(sp.s ?? 1))));
  blobs.forEach((b, i) => {
    q.setFromEuler(new THREE.Euler(b.x, b.z, 0));
    leaf.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q, s.setScalar(b.r)));
    leaf.setColorAt(i, c.setHex(b.c));
  });
  q.identity();
  trunk.castShadow = leaf.castShadow = true;
  g.add(trunk, leaf);
  return g;
}

export function buildSeasonDecor({ spots = [], strings = [], hangs = [], leafArea = null, recolor = [], shelters = [], y = () => 0, seed = 7 } = {}) {
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);

  // ---------- 🧧 新年：燈籠柱、燈籠串、掛燈籠 ----------
  const cny = new THREE.Group();
  const poleMat = lam(0x6a4430);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6).translate(0, 1.15, 0);
  const armGeo = new THREE.BoxGeometry(0.5, 0.05, 0.05);
  const lanterns = [...hangs];
  for (const p of spots) {
    const gy = y(p.x, p.z);
    cny.add(Object.assign(new THREE.Mesh(poleGeo, poleMat), { castShadow: true }).translateX(p.x).translateY(gy).translateZ(p.z));
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(p.x + 0.22, gy + 2.2, p.z);
    cny.add(arm);
    lanterns.push({ x: p.x + 0.42, y: gy + 1.9, z: p.z, s: 1.1 }, { x: p.x - 0.02, y: gy + 1.55, z: p.z, s: 0.75 });
  }
  const lineMat = new THREE.LineBasicMaterial({ color: 0x3a2418 });
  for (const l of strings) {
    const pts = [];
    for (let i = 0; i <= l.n; i++) {
      const f = i / l.n;
      const x = l.x0 + (l.x1 - l.x0) * f;
      const z = l.z0 + (l.z1 - l.z0) * f;
      const sag = Math.abs(Math.sin(f * l.n * 0.5 * Math.PI)) * 0.06;
      pts.push(new THREE.Vector3(x, l.y + 0.35 - sag, z));
      if (i % 3 === 1) lanterns.push({ x, y: l.y + 0.2 - sag, z, s: 0.45 });
    }
    cny.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  const lset = lanternSet(lanterns);
  cny.add(lset.group);

  // ---------- 🍁 秋天：楓樹、地上落葉、飄楓葉 ----------
  const autumn = new THREE.Group();
  autumn.add(maples(spots, y));
  if (leafArea) {
    const pts = [];
    for (let i = 0; i < 400 && pts.length < 260; i++) {
      const p = leafArea(rand);
      if (p) pts.push(p);
    }
    const ground = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.13).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, map: leafTex(), alphaTest: 0.4, side: THREE.DoubleSide }), Math.max(1, pts.length));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    pts.forEach((p, i) => {
      q.setFromAxisAngle(up, rand() * Math.PI * 2);
      ground.setMatrixAt(i, m.compose(v.set(p.x, y(p.x, p.z) + 0.02 + i * 0.00002, p.z), q, s.setScalar(0.8 + rand() * 0.7)));
      ground.setColorAt(i, c.setHex(AUTUMN[i % AUTUMN.length]));
    });
    ground.receiveShadow = true;
    autumn.add(ground);
  }
  // 飄楓葉（跟著鏡頭的一團）
  const FALL = 140;
  const fpos = new Float32Array(FALL * 3);
  const fcol = new Float32Array(FALL * 3);
  const c = new THREE.Color();
  for (let i = 0; i < FALL; i++) {
    fpos[i * 3] = (rand() - 0.5) * 26;
    fpos[i * 3 + 1] = rand() * 10;
    fpos[i * 3 + 2] = (rand() - 0.5) * 26;
    c.setHex(AUTUMN[i % AUTUMN.length]);
    fcol.set([c.r, c.g, c.b], i * 3);
  }
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  fgeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  const fall = new THREE.Points(fgeo, new THREE.PointsMaterial({ size: 0.17, map: leafTex(), vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false }));
  fall.frustumCulled = false;
  autumn.add(fall);

  // ---------- 秋天把樹換成紅橘色（記住原本的顏色，季節過了換回來） ----------
  const saved = recolor.map((o) => (o.inst ? { o, arr: o.inst.instanceColor ? o.inst.instanceColor.array.slice() : null } : { o, hex: o.mat.color.getHex() }));
  const paint = (on) => {
    for (const s of saved) {
      if (s.o.inst) {
        const im = s.o.inst;
        for (let i = 0; i < im.count; i++) im.setColorAt(i, on ? c.setHex(AUTUMN[(i * 7) % AUTUMN.length]).multiplyScalar(0.85) : c.fromArray(s.arr ?? [1, 1, 1], s.arr ? i * 3 : 0));
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      } else s.o.mat.color.setHex(on ? (s.o.color ?? 0xa8481e) : s.hex);
    }
  };

  const group = new THREE.Group();
  group.add(cny, autumn);
  let cnyOn = null;
  let autOn = null;
  let check = 0;
  const refresh = () => {
    const a = isCnyDecor();
    const b = isAutumn();
    if (a !== cnyOn) (cnyOn = a), (cny.visible = a);
    if (b !== autOn) {
      autOn = b;
      autumn.visible = b;
      if (saved.length) paint(b);
    }
  };
  refresh();
  return {
    group,
    /** calm＝true（例如正在釣蝦）：飄楓葉先收起來，不要擋到浮標 */
    update(dt, time, center, calm = false) {
      check -= dt;
      if (check < 0) (check = 30), refresh();
      if (cnyOn && lset.bodies) lset.bodies.material.emissiveIntensity = 0.85 + Math.sin(time * 1.3) * 0.15;
      fall.visible = autOn && !calm;
      if (!fall.visible) return;
      // 飄楓葉：慢慢落下、左右飄
      const a = fgeo.attributes.position;
      for (let i = 0; i < FALL; i++) {
        let yy = a.getY(i) - dt * (0.35 + (i % 4) * 0.08);
        const xx = a.getX(i) + Math.sin(time * 0.9 + i) * dt * 0.35;
        if (yy < 0 || (center && underRoof(shelters, xx + center.x, yy, a.getZ(i) + center.z))) yy += 10 - Math.max(0, yy);
        a.setY(i, yy);
        a.setX(i, xx);
      }
      a.needsUpdate = true;
      if (center) fall.position.set(center.x, 0, center.z);
    },
  };
}
