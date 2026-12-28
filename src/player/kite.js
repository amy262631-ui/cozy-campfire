import * as THREE from 'three';
import { createFishMesh, disposeFishMesh } from '../fishing/fishModel.js';
import { kiteFish } from '../game/kite.js';

/**
 * 🪁 我的魚風箏（作者 12/24 18:40「概念很好 風箏注意線不要卡頭部」；3/1 開賣 275；設計 docs/設計_3月毛毛蟲裝_魚風箏.md）
 *   手拿的造型（kind 'kite'）；選哪一條魚塞在「第幾色」那個數字裡（game/kite.js）→ 朋友自動看得到，不用另外傳資料
 *   線不碰到頭：右手伸到身體外側拿線，線先往外、往上走一段（跟著身體，不會晃）再接到風箏；風箏永遠在身體右邊的天上
 *   湖邊、營火廣場、帳篷營地飛起來；室內（帳篷裡）縮小拿在手上
 *   跑步＝飛高、跳一下＝翻圈、旁邊有人也在放（fox.kitePal，scene/kitePals.js）＝兩隻一起繞圈追
 */
export const kiteSky = { on: false }; // 這裡是不是放得了風箏（換房間時 main.js 設）
const NO = new Set(['sleep', 'ride', 'pillion', 'drive', 'carpool', 'hug', 'carry']); // 躺平、騎車⋯：先拿在手上
const HAND = new THREE.Vector3(0.5, 0.56, 0.16); // 放風箏時右手的位置（比頭、比身體都外面）
const OUT = [0.13, 0.62, 0.02]; // 線離開手之後先經過這裡（頭最寬 0.41、大帽子 0.6 也碰不到）
const N = 14;
const RIB = [0xff8a7a, 0xffd060, 0x7ad0ff];
let boneGeo = null;
let boneMat = null;
let ribGeo = null;
let ribMat = null;
let lineMat = null;
/** 三條彩帶（大家共用） */
function ribbons() {
  if (!ribGeo) {
    const P = [];
    const K = [];
    const I = [];
    RIB.forEach((c, k) => {
      const q = new THREE.Color(c);
      const b = P.length / 3;
      for (let j = 0; j <= 14; j++) {
        const u = j / 14;
        const x = -u * 1.15;
        const y = (k - 1) * 0.06 + Math.sin(u * 7 + k) * 0.05 * u - u * 0.05;
        const w = 0.032 * (1 - u * 0.5);
        const z = Math.cos(u * 6 + k * 1.3) * 0.05 * u;
        for (const s of [1, -1]) P.push(x, y + s * w, z), K.push(q.r, q.g, q.b);
        if (j) I.push(b + j * 2 - 2, b + j * 2 - 1, b + j * 2, b + j * 2, b + j * 2 - 1, b + j * 2 + 1);
      }
    });
    ribGeo = new THREE.BufferGeometry();
    ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    ribGeo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    ribGeo.setIndex(I);
    ribMat = Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }), { userData: { shared: true } });
    lineMat = Object.assign(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), { userData: { shared: true } });
  }
  const m = new THREE.Mesh(ribGeo, ribMat);
  m.name = 'pass';
  m.userData.shared = true;
  return m;
}
/** 風箏本體：魚（壓扁一點）＋彩帶；長度約 1（魚頭朝 +x） */
export function buildKite(c) {
  const [i, sh] = kiteFish(c);
  const g = new THREE.Group();
  const m = createFishMesh(i, sh);
  const b = new THREE.Box3().setFromObject(m);
  const s = 1 / Math.max(b.max.x - b.min.x, (b.max.y - b.min.y) * 0.95);
  m.scale.set(s, s, s * 0.55);
  m.position.set((-(b.max.x + b.min.x) / 2) * s, (-(b.max.y + b.min.y) / 2) * s, 0);
  const r = ribbons();
  r.position.x = ((b.min.x - b.max.x) / 2) * s + 0.04;
  // 🎋 竹骨：直的一支（上下露一點頭）、尾巴接彩帶的一小支
  boneGeo ??= new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
  boneMat ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0xd9b36a, roughness: 0.8 }), { userData: { shared: true } });
  const h = (b.max.y - b.min.y) * s;
  const bone = new THREE.Mesh(boneGeo, boneMat);
  bone.name = 'pass';
  bone.userData.shared = true;
  bone.position.set(0.06, 0, 0);
  bone.scale.y = h + 0.16;
  g.add(m, r, bone);
  g.userData = { fish: m, rib: r };
  return g;
}
export function kiteOff(fox) {
  const k = fox.kite;
  if (!k) return;
  k.g.removeFromParent();
  k.line.removeFromParent();
  k.reel.removeFromParent();
  k.line.geometry.dispose();
  disposeFishMesh(k.g.userData.fish);
  fox.kite = null;
}
let reelGeo = null;
let reelMat = null;
export function kiteOn(fox, c) {
  const g = buildKite(c);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const line = new THREE.Line(geo, lineMat);
  line.frustumCulled = false;
  reelGeo ??= new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14).rotateZ(Math.PI / 2);
  reelMat ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0xe8a050, roughness: 0.7 }), { userData: { shared: true } });
  const reel = new THREE.Mesh(reelGeo, reelMat);
  reel.name = 'pass';
  reel.userData.shared = true;
  fox.root.add(g, line, reel);
  fox.kite = { c, g, line, reel, p: new THREE.Vector3(1.5, 1.2, -0.2), v: 0, roll: 0, up: 0, seed: Math.random() * 6, out: false };
}
/** 手要伸到哪裡（ProceduralFox 的手用）；沒在放就 null */
export const kiteHand = (fox) => (fox.kite?.out ? HAND : null);

const T = new THREE.Vector3();
const A = new THREE.Vector3();
const M4 = new THREE.Matrix4();
export function kiteTick(fox, dt, t) {
  const k = fox.kite;
  if (!k) return;
  const show = !!fox.outfit?.hand?.visible; // 釣魚、舉魚、騎車…手上忙的時候跟提包一樣先收起來
  const out = show && kiteSky.on && !!fox.inWorld && !fox._pupa && !NO.has(fox.pose); // inWorld：拍照、比賽台上的分身只拿在手上
  if (out && !k.out) k.p.set(1.2, 1.1, 0), (k.up = 0);
  k.out = out;
  k.g.visible = show && !fox._pupa;
  k.line.visible = out;
  k.reel.visible = k.g.visible;
  if (!k.g.visible) return;
  const fish = k.g.userData.fish;
  const rib = k.g.userData.rib;
  if (fish.userData.tail) fish.userData.tail.rotation.y = Math.sin(t * 5 + k.seed) * 0.35;
  if (!out) {
    // 室內：縮小拿在手邊
    const a = fox.arms[1].position;
    A.copy(a).applyMatrix4(fox.torso.matrix);
    k.reel.position.set(A.x + 0.05, A.y + 0.02, A.z + 0.04);
    k.g.position.set(A.x + 0.27, A.y + 0.16, A.z + 0.1);
    k.g.scale.setScalar(0.5);
    k.g.rotation.set(0, -0.5, 0.5);
    rib.scale.set(0.5, 1, 1);
    k.p.set(1.2, 1.1, 0);
    return;
  }
  const run = fox.pose === 'run';
  k.up += ((run ? 1 : 0) - k.up) * Math.min(1, dt * 1.6);
  // 翻圈：跳一下
  if (fox.pose === 'jump' && k.roll <= 0) k.roll = 1;
  if (k.roll > 0) k.roll = Math.max(0, k.roll - dt / 1.1);
  const loop = k.roll > 0 ? (1 - k.roll) * Math.PI * 2 : 0;
  const s = t * 0.8 + k.seed;
  T.set(1.3 + Math.sin(s) * 0.2, 2.5 + k.up * 0.5 + Math.sin(s * 1.7) * 0.14, -0.35 + Math.cos(s * 0.7) * 0.25);
  // 旁邊有人也在放：兩隻繞著中間轉、你追我跑；但一定在自己右邊的天上（線才不會越過頭）
  const pal = fox.kitePal;
  if (pal) {
    M4.copy(fox.root.matrixWorld).invert();
    A.copy(pal.at).applyMatrix4(M4);
    const w = pal.t * 1.5 + (pal.first ? 0 : Math.PI);
    T.x = Math.max(1.05, T.x * 0.6 + A.x * 0.4) + Math.cos(w) * 0.5;
    T.y = 2.75 + Math.sin(w) * 0.5;
    T.z = T.z * 0.6 + A.z * 0.4;
  }
  if (loop) (T.x += Math.sin(loop) * 0.45), (T.y += (1 - Math.cos(loop)) * 0.4);
  T.x = Math.max(0.95, T.x);
  const e = 1 - Math.exp(-(loop ? 9 : 2.6) * dt);
  const vx = T.x - k.p.x;
  k.p.lerp(T, e);
  k.g.position.copy(k.p);
  k.g.scale.setScalar(1.0);
  k.g.rotation.set(0, Math.sin(s * 1.3) * 0.25, 0.32 + Math.sin(s * 2.1) * 0.12 + (loop ? loop : 0) + Math.max(-0.4, Math.min(0.4, vx * 0.3)));
  rib.scale.set(1, 1 + Math.sin(t * 6) * 0.25, 1);
  rib.rotation.z = -0.25 + Math.sin(t * 4 + k.seed) * 0.16;
  // 線：手 → 身體外側（固定）→ 風箏肚子
  A.copy(fox.arms[1].position).applyMatrix4(fox.torso.matrix);
  k.reel.position.set(A.x + 0.03, A.y + 0.03, A.z + 0.05);
  const [x0, y0, z0] = [k.reel.position.x, k.reel.position.y, k.reel.position.z];
  const [x1, y1, z1] = [x0 + OUT[0], y0 + OUT[1], z0 + OUT[2]];
  const [x2, y2, z2] = [k.p.x, k.p.y - 0.06, k.p.z];
  const q = k.line.geometry.attributes.position;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    if (u < 0.25) {
      const v = u / 0.25;
      q.setXYZ(i, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v);
    } else {
      const v = (u - 0.25) / 0.75;
      const sag = Math.sin(v * Math.PI) * 0.12;
      q.setXYZ(i, x1 + (x2 - x1) * v + sag * 0.6, y1 + (y2 - y1) * v - sag, z1 + (z2 - z1) * v);
    }
  }
  q.needsUpdate = true;
}
