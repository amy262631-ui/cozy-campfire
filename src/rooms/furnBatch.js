/**
 * ⚡ 12/22 作者「平板去家具很多的帳篷會被重整」：不會動的家具合起來畫（只有手機、平板用；電腦照舊）
 *   340 件家具原本一個畫面要畫 2,800 多次 → 同一種質感的合成一塊，顏色寫進每個點裡，樣子不變
 *   會動的（tick）、可以互動的（gadgetKind）：不跟別件合，只把自己裡面不會動的零件合起來（compactItem）
 *   不合的：透明的、有貼圖的
 *   分成一格格 4 公尺的區塊，鏡頭看不到的區塊不用畫；二樓另外一組（站在二樓底下時要整組藏起來）
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { share } from '../game/furniture.js';

const TILE = 4;
const MOVING = ['swim', 'sway', 'spSwing', 'homeSpirit', 'tick'];
/** 這一件整件都不會動、不會變嗎 */
export function isStill(m) {
  if (m.userData.tick || m.userData.spSpot) return false;
  let ok = true;
  m.traverse((o) => ok && MOVING.some((k) => o.userData[k]) && (ok = false));
  return ok;
}
const MAPS = ['map', 'alphaMap', 'normalMap', 'bumpMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'envMap', 'displacementMap'];
/** 質感一樣的才合在一起（顏色可以不同）；不能合回傳 null */
function lookKey(mt, vc = false) {
  if (!mt || Array.isArray(mt)) return null;
  const basic = mt.type === 'MeshBasicMaterial';
  if (!basic && mt.type !== 'MeshStandardMaterial') return null;
  if (mt.transparent || mt.opacity < 1 || mt.alphaTest || (mt.vertexColors && !vc) || mt.wireframe || !mt.visible || !mt.depthWrite || !mt.depthTest || mt.polygonOffset) return null;
  if (MAPS.some((k) => mt[k])) return null;
  if (basic) return `B|${mt.side}|${mt.fog ? 1 : 0}|${mt.toneMapped ? 1 : 0}`;
  const em = mt.emissive.getHex() && mt.emissiveIntensity ? `${mt.emissive.getHex()}x${mt.emissiveIntensity}` : '';
  return `${mt.flatShading ? 1 : 0}|${mt.side}|${mt.roughness}|${mt.metalness}|${em}|${mt.fog ? 1 : 0}`;
}
const mats = new Map();
function matFor(key, like) {
  if (!mats.has(key)) {
    const m = like.clone();
    m.color.set(0xffffff);
    m.vertexColors = true;
    mats.set(key, share(m)); // 大家共用，收家具時不要丟掉
  }
  return mats.get(key);
}

/** 可以合的零件 */
function partsOf(list) {
  const out = [];
  for (const m of list) {
    if (!isStill(m)) continue;
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.renderOrder && o.geometry.attributes.position && o.geometry.attributes.normal && !o.geometry.morphAttributes.position && o.geometry.drawRange.count === Infinity) {
        const key = lookKey(o.material, m.userData.flat); // 🧱 新的牆、地墊：顏色寫在點裡也可以合
        if (key) out.push({ o, m, key });
      }
      for (const c of o.children) walk(c);
    };
    walk(m);
  }
  return out;
}

function piece(o, inv) {
  const src = o.geometry;
  const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', src.attributes.position.clone());
  g.setAttribute('normal', src.attributes.normal.clone());
  // 新模型的方向是小格子（Int8 四個一組）→ 換成跟別人一樣的格式才合得起來
  const nm = src.attributes.normal;
  if (!(nm.array instanceof Float32Array) || nm.itemSize !== 3) {
    const a = new Float32Array(nm.count * 3);
    for (let i = 0; i < nm.count; i++) a.set([nm.getX(i), nm.getY(i), nm.getZ(i)], i * 3);
    g.setAttribute('normal', new THREE.BufferAttribute(a, 3));
  }
  const n = src.attributes.position.count;
  const idx = new Uint32Array(src.index ? src.index.count : n);
  for (let i = 0; i < idx.length; i++) idx[i] = src.index ? src.index.getX(i) : i;
  if (mx.determinant() < 0) for (let i = 0; i + 2 < idx.length; i += 3) [idx[i], idx[i + 2]] = [idx[i + 2], idx[i]]; // 左右翻過來的零件：面的方向要跟著翻
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.applyMatrix4(mx);
  const c = o.material.color;
  const col = new Float32Array(n * 3);
  const vc = o.material.vertexColors ? src.attributes.color : null;
  for (let i = 0; i < n; i++) col.set(vc ? [c.r * vc.getX(i), c.g * vc.getY(i), c.b * vc.getZ(i)] : [c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * @param list 要合的家具（furnitureGroup 的小孩）　@param root 它們的爸爸　@param isLoft(m) 是不是二樓的
 * @param old 上一次合好的（家具都沒變就直接拿來用，不重做）
 * @returns { sig, group, loft, hidden } 或 null（零件太少，不用合）
 */
export function mergeFurniture(list, root, isLoft, old = null, min = 60) {
  const parts = partsOf(list);
  if (parts.length < min) return null;
  const hidden = parts.map((p) => p.o);
  const sig = list.map((m) => `${m.userData.reuseKey}@${m.position.x.toFixed(2)},${m.position.y.toFixed(2)},${m.position.z.toFixed(2)},${m.rotation.y.toFixed(2)},${m.visible}`).sort().join(';');
  if (old?.sig === sig) {
    for (const o of hidden) o.visible = false;
    return { ...old, hidden };
  }
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  for (const { o, m, key } of parts) {
    const k = `${isLoft(m) ? 'L' : 'G'}|${Math.floor(m.position.x / TILE)},${Math.floor(m.position.z / TILE)}|${key}`;
    const b = buckets.get(k) ?? { key, like: o.material, loft: isLoft(m), list: [] };
    b.list.push(piece(o, inv));
    buckets.set(k, b);
    o.visible = false;
  }
  const group = new THREE.Group();
  const loft = new THREE.Group();
  group.add(loft);
  for (const b of buckets.values()) {
    const merged = b.list.length === 1 ? b.list[0] : mergeGeometries(b.list, false);
    for (const g of b.list) if (g !== merged) g.dispose();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, matFor(b.key, b.like));
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    (b.loft ? loft : group).add(mesh);
  }
  return { sig, group, loft, hidden };
}
export const showParts = (b) => {
  for (const o of b?.hidden ?? []) o.visible = true;
};
export const dropMerged = (b) => b?.group.traverse((o) => o.isMesh && o.geometry.dispose());

/** 這件家具動起來時，哪些零件會變（位置、大小、顏色、看不看得到）：讓它自己跑一遍 10 秒的動畫，前後比 */
function liveParts(m) {
  const live = new Set();
  const nodes = [];
  m.traverse((o) => {
    if (o === m) return;
    if (Object.keys(o.userData).length) live.add(o); // 有記號的零件（燈泡、鞦韆、魚⋯）都當作會變
    nodes.push(o);
  });
  if (!m.userData.tick) return live;
  const snap = (o) => {
    const k = o.material && !Array.isArray(o.material) ? o.material : null;
    const f = (v) => v.toFixed(4);
    return [o.visible, f(o.position.x), f(o.position.y), f(o.position.z), f(o.quaternion.x), f(o.quaternion.y), f(o.quaternion.z), f(o.quaternion.w), f(o.scale.x), f(o.scale.y), f(o.scale.z), k?.uuid, k?.color?.getHex(), k?.opacity, k?.emissiveIntensity, o.geometry?.uuid, o.geometry?.attributes.position?.version].join();
  };
  const first = nodes.map(snap);
  const { near, bounce, warm } = m.userData;
  for (let i = 0; i < 60; i++) {
    m.userData.near = i % 20 > 9; // 有人走近才動的（揮手雪人）
    m.userData.bounce = i % 20 > 9; // 有人在上面跳才動的（彈簧床）
    warm?.fill?.(i % 20 > 9); // 有人坐才亮的（暖桌）
    m.userData.tick(1 / 6, 0.37 + i * 0.171);
    if (i % 3 === 0) nodes.forEach((o, j) => !live.has(o) && snap(o) !== first[j] && live.add(o));
  }
  m.userData.near = near;
  m.userData.bounce = bounce;
  warm?.fill?.(false);
  return live;
}

/**
 * 一件家具裡面不會動的零件合起來（會動的那塊底下的零件，跟著那塊一起動）。只做一次，合完原本的零件拿掉（會動的家具只藏起來）
 * @param lamp 可以開關的燈：會發光的零件不合（關燈時要變暗）
 */
export function compactItem(m, { lamp = false } = {}) {
  if (m.userData.compact) return;
  m.userData.compact = true;
  const live = liveParts(m);
  m.updateMatrixWorld(true);
  const groups = new Map();
  const walk = (o, frame) => {
    if (o.userData.homeSpirit) return;
    const f = live.has(o) ? o : frame;
    if (o !== m && !live.has(o) && o.visible && !o.children.length && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.renderOrder && o.geometry.attributes.normal && !o.geometry.morphAttributes.position && o.geometry.drawRange.count === Infinity) {
      const key = lookKey(o.material);
      if (key && !(lamp && (key[0] === 'B' || (o.material.emissive?.getHex() && o.material.emissiveIntensity)))) {
        const k = `${f.uuid}|${key}`;
        (groups.get(k) ?? groups.set(k, { f, key, like: o.material, list: [] }).get(k)).list.push(o);
      }
    }
    for (const c of o.children) walk(c, f);
  };
  walk(m, m);
  for (const { f, key, like, list } of groups.values()) {
    if (list.length < 2) continue;
    const inv = new THREE.Matrix4().copy(f.matrixWorld).invert();
    if (!Number.isFinite(inv.elements[0])) continue; // 那一塊剛好縮成 0：不合
    const gs = list.map((o) => piece(o, inv));
    const merged = mergeGeometries(gs, false);
    for (const g of gs) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, matFor(key, like));
    mesh.castShadow = list.some((o) => o.castShadow);
    mesh.receiveShadow = true;
    for (const o of list) {
      if (m.userData.tick) o.visible = false; // 動畫可能要看它在哪裡（小火車的煙要從煙囪冒）→ 只藏起來
      else o.parent.remove(o);
    }
    f.add(mesh);
  }
}

/**
 * ⚡ 12/28 一般大件家具的新模型（userData.still）：顏色寫在每個點裡，上面的合併會跳過它們 → 每件自己合成一塊。
 *   同一款同一色共用一份，擺很多個也不會多吃記憶體；會發亮的、透明的不動
 */
const fused = new Map();
export function fuseStill(m, key) {
  if (!m.userData.still || m.userData.fused) return;
  m.userData.fused = true;
  const looks = new Map();
  for (const o of m.children) {
    const t = o.material;
    if (!o.isMesh || !o.visible || t.type !== 'MeshStandardMaterial' || !t.vertexColors || t.transparent || o.children.length || o.position.lengthSq() || o.userData.live) continue;
    const k = `${t.roughness}|${t.metalness}|${t.emissive.getHex()}|${t.side}`; // 質感一樣的才合（獎盃是金屬、底座是木頭）
    (looks.get(k) ?? looks.set(k, []).get(k)).push(o);
  }
  for (const [k, list] of looks) if (list.length > 1) fuseList(m, list, `${key}|${k}`);
}
function fuseList(m, list, key) {
  if (!fused.has(key)) {
    const gs = list.map((o) => {
      const g = o.geometry.clone();
      const c = g.attributes.color;
      const t = o.material.color;
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b);
      return g;
    });
    const geo = mergeGeometries(gs, false);
    for (const g of gs) g.dispose();
    const mt = list[0].material.clone();
    mt.color.set(0xffffff);
    fused.set(key, geo && { geo: share(geo), mt: share(mt) });
  }
  const f = fused.get(key);
  if (!f) return;
  const mesh = new THREE.Mesh(f.geo, f.mt);
  mesh.castShadow = mesh.receiveShadow = true;
  for (const o of list) m.remove(o);
  m.add(mesh);
}
