import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 🌰 金松果（作者 12/1 給的參考圖：像 🌰 的橡實——下面圓圓的金色果子、尖尖的底，上面一頂深一點的帽子，頂端一根彎彎的小梗）
 *   果子、帽子、小梗合成一個形狀，用頂點顏色上色，一顆只畫一次（很省）。
 *   撒松果噴出來的、金冠上的都用這一個。
 */
let geo = null;
let mat = null;

const paint = (g, hex) => {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
};

export function goldPineconeGeo() {
  if (geo) return geo;
  // 果子：上面圓、下面收成一個小尖（側面輪廓轉一圈）
  const prof = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12; // 0 底尖 → 1 上緣
    const y = -0.5 + u * 0.72;
    const r = Math.pow(Math.sin(u * Math.PI * 0.62), 0.75) * 0.4;
    prof.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const nut = new THREE.LatheGeometry(prof.filter((_, i) => i % 2 === 0), 9); // ⚡ 噴出來的很小顆：面數少一點（一顆約 200 個點）
  // 帽子：比果子寬一點的扁圓頂，下緣一圈厚邊
  const cap = new THREE.SphereGeometry(0.44, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.62, 1);
  cap.translate(0, 0.2, 0);
  const rim = new THREE.TorusGeometry(0.42, 0.06, 3, 9);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 0.21, 0);
  // 小梗：一小段彎彎的管子
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(0.02, 0.62, 0), new THREE.Vector3(0.14, 0.68, 0));
  const stem = new THREE.TubeGeometry(curve, 3, 0.035, 3, false);
  const parts = [paint(nut.toNonIndexed(), 0xffd650), paint(cap.toNonIndexed(), 0xa8681a), paint(rim.toNonIndexed(), 0x8f5612), paint(stem.toNonIndexed(), 0x5e3a10)];
  geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
}

/** 金色材質（頂點顏色＋一點發光、會反光） */
export function goldPineconeMat() {
  mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x7a5010, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.3 });
  return mat;
}

/** 一顆金松果（size＝大約高度） */
export function goldPinecone(size = 0.2) {
  const m = new THREE.Mesh(goldPineconeGeo(), goldPineconeMat());
  m.scale.setScalar(size);
  return m;
}
