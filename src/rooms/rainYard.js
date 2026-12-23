import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { HY, hydBush } from '../scene/hydrangea.js';

/**
 * 💠 門口繡球花小徑（作者 12/23 看過模擬圖說可；4/1 開賣 1,050，買了永久）
 *   正面朝 +z：石頭小路 → 紙傘下的長椅坐兩個人，旁邊的小雨雲一直下毛毛雨，水窪一圈一圈
 *   ⚡ 花、長椅、紙傘一塊；雲、雨滴、水波各一塊；形狀整個營地共用
 */
const { PI } = Math;
const INK = 0x4a3426;
const WOOD = 0x8d5f3a;
const N = 16;
const CLOUD = [-1.1, 2.75, 0.55];
let GEO = null;
let MAT = null;

/** 🐌 小蝸牛（門口小徑用） */
function snail(k, x, y, z, s, ry) {
  const c = Math.cos(ry);
  const n = Math.sin(ry);
  const b = (r, col, px, py, pz, sc = [1, 1, 1], seg = 10) => k.ball(r * s, col, x + (px * c + pz * n) * s, y + py * s, z + (-px * n + pz * c) * s, { s: sc, r: [0, ry, 0], seg, seg2: 7 });
  b(0.16, 0xf6dfb8, 0.02, 0.06, 0, [2, 0.55, 0.9]);
  b(0.13, 0xf6dfb8, 0.34, 0.2, 0, [0.9, 1.1, 0.9]);
  for (const q of [-1, 1]) {
    k.cyl(0.014 * s, 0.014 * s, 0.16 * s, 0xf6dfb8, x + (0.36 * c + q * 0.05 * n) * s, y + 0.38 * s, z + (-0.36 * n + q * 0.05 * c) * s, { seg: 5 });
    b(0.032, INK, 0.36, 0.47, q * 0.05, [1, 1, 1], 7);
    b(0.03, 0xffa6a0, 0.4, 0.18, q * 0.1, [1, 1, 1], 7);
  }
  // 殼：圓圓的一顆，兩面各畫一圈漩渦
  b(0.27, 0xb39ae6, -0.08, 0.33, 0, [1, 1, 0.62], 18);
  for (const q of [-1, 1]) {
    const pts = Array.from({ length: 20 }, (_, i) => {
      const r = 0.225 * (1 - i / 21);
      const a = i * 0.62 + 0.4;
      return new THREE.Vector3((-0.08 + Math.cos(a) * r) * s, (0.33 + Math.sin(a) * r) * s, q * 0.62 * Math.sqrt(0.0745 - r * r) * s);
    });
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02 * s, 5), 0xe6dafc, 0, 0, 0, { at: { p: [x, y, z], r: [0, ry, 0] } });
  }
}

function shared() {
  if (GEO) return;
  const k = kit();
  for (const [x, z, r] of [[0, 1.25, 0.3], [0.12, 0.72, 0.27], [-0.08, 0.2, 0.29]]) k.cyl(r, r + 0.03, 0.06, 0xc9bfae, x, 0.03, z, { seg: 9 });
  hydBush(k, -1.0, 0.75, 0.9, [HY[0], HY[3], HY[1]], 1, { many: 5 });
  hydBush(k, 1.02, 0.8, 0.85, [HY[2], HY[5], HY[2]], 2, { many: 5 });
  hydBush(k, -1.15, -0.35, 1.1, [HY[1], HY[4], HY[0]], 3, { many: 5 });
  hydBush(k, 1.2, -0.3, 1.05, [HY[4], HY[2], HY[5]], 4, { many: 5 });
  hydBush(k, 0, -1.0, 1.0, [HY[3], HY[0], HY[4]], 5, { many: 5 });
  // 長椅
  k.box(1.15, 0.08, 0.4, 0xc99a66, 0, 0.42, -0.35);
  for (const x of [-0.45, 0.45]) k.box(0.09, 0.38, 0.32, WOOD, x, 0.2, -0.35);
  // 紙傘：柄斜斜的，傘面兩種紫色一格一格
  const at = { p: [0.42, 0, -0.72], r: [0, 0, 0.13] };
  k.cyl(0.032, 0.032, 2.8, WOOD, 0, 1.4, 0, { seg: 8, at });
  const n = 16;
  const r = 1.15;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const b = ((i + 1) / n) * PI * 2;
    const g = new THREE.BufferGeometry();
    const P = [0, 0.42, 0, Math.cos(b) * r, 0, Math.sin(b) * r, Math.cos(a) * r, 0, Math.sin(a) * r];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...P, P[0], P[1] - 0.012, P[2], P[6], P[7] - 0.012, P[8], P[3], P[4] - 0.012, P[5]], 3)); // 上下兩面
    g.computeVertexNormals();
    k.add(g, i % 2 ? 0xb39ae6 : 0xc7b2f0, 0, 2.68, 0, { at });
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * r, -0.42, Math.sin(a) * r).normalize()));
    k.cyl(0.008, 0.008, 1.22, WOOD, (Math.cos(a) * r) / 2, 2.68 + 0.215, (Math.sin(a) * r) / 2, { r: [e.x, e.y, e.z], seg: 4, at });
  }
  k.ball(0.07, 0xe2b457, 0, 3.14, 0, { seg: 10, seg2: 7, at });
  k.ring(0.72, 0.026, 0xfff6fb, 0, 2.845, 0, { r: [PI / 2, 0, 0], seg: 32, at });
  // 水窪、蝸牛
  k.cyl(0.36, 0.36, 0.014, 0x9fd2ee, -0.55, 0.009, 1.32, { s: [1.25, 1, 0.9], seg: 26 });
  snail(k, 0.62, 0.02, 1.38, 0.55, -0.5);
  // 小雨雲
  const c = kit();
  for (const [x, y, q] of [[0, 0, 0.33], [-0.32, -0.06, 0.23], [0.32, -0.06, 0.24], [0.08, 0.17, 0.24]]) c.ball(q, 0xe6eefb, x, y, 0, { seg: 16, seg2: 11 });
  for (const s of [-1, 1]) {
    c.ball(0.032, INK, s * 0.11, 0, 0.32, { seg: 8, seg2: 6 });
    c.ball(0.036, 0xffb3b0, s * 0.19, -0.06, 0.3, { s: [1.2, 0.7, 0.4], seg: 8, seg2: 6 });
  }
  c.add(new THREE.TorusGeometry(0.036, 0.01, 5, 10, PI), INK, 0, -0.03, 0.332, { r: [0, 0, PI] });
  const d = kit();
  d.ball(0.018, 0x8fc8f2, 0, 0, 0, { s: [0.8, 2.6, 0.8], seg: 6, seg2: 5 });
  GEO = { base: k.geo(), cloud: c.geo(), drop: d.geo(), wave: new THREE.RingGeometry(0.88, 1, 24).rotateX(-PI / 2) };
  MAT = {
    base: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    cloud: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: 0x5a6a90, emissiveIntensity: 0.35 }),
    drop: new THREE.MeshBasicMaterial({ vertexColors: true }),
    wave: new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.7, depthWrite: false }),
  };
}

export function buildRainPath(g) {
  shared();
  const part = (m) => {
    m.userData.keepGeo = true; // 整個營地共用，帳篷收起來時不要丟掉
    g.add(m);
    return m;
  };
  part(new THREE.Mesh(GEO.base, MAT.base));
  const cloud = part(new THREE.Mesh(GEO.cloud, MAT.cloud));
  cloud.position.set(...CLOUD);
  const rain = part(new THREE.InstancedMesh(GEO.drop, MAT.drop, N));
  const wave = part(new THREE.InstancedMesh(GEO.wave, MAT.wave, 2));
  rain.frustumCulled = wave.frustumCulled = false;
  const o = new THREE.Object3D();
  g.userData.tick = (_dt, t) => {
    cloud.position.y = CLOUD[1] + Math.sin(t * 0.9) * 0.04;
    for (let i = 0; i < N; i++) {
      const f = (t * (0.62 + (i % 3) * 0.06) + i * 0.381) % 1;
      o.position.set(CLOUD[0] + Math.sin(i * 5) * 0.42, 2.5 - f * 2.45, CLOUD[2] + Math.cos(i * 3) * 0.26);
      o.scale.setScalar(1);
      o.updateMatrix();
      rain.setMatrixAt(i, o.matrix);
    }
    rain.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) {
      const f = (t * 0.45 + i * 0.5) % 1;
      const s = 0.05 + f * 0.25;
      o.position.set(-0.55 + (i ? 0.08 : -0.06), 0.02, 1.32 + (i ? 0.05 : -0.03));
      o.scale.set(s * 1.2, 1, s * 0.9);
      o.updateMatrix();
      wave.setMatrixAt(i, o.matrix);
    }
    wave.instanceMatrix.needsUpdate = true;
  };
  g.userData.tick(0, 0);
}
