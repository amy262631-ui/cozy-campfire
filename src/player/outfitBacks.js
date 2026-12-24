import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🎒 背後造型重做（12/24 22:32 作者「先給我看模擬圖」、22:36「翅膀一起改好了」；模擬圖 69）
 *   翅膀 5 款（橘色、天藍、月光蛾、螢火蟲、營火）、燈籠背架 2 款、小背包 3 款
 *   單色的零件顏色畫進形狀、合成一塊（bake），一款大約 2～4 塊；翅膀左右各一塊會拍（userData.wingL／wingR）
 */
const { PI } = Math;
const col = (c) => new THREE.Color(c);
const M = (color, o = {}) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }), { userData: { flat: !o.emissive } });
const paint = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, ...o });
/** ✨ 自己會亮：照每個地方原本的顏色發光（花紋還在），晚上看得到；k＝多亮 */
function glow(m, k) {
  m.onBeforeCompile = (sh) => (sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`));
  m.customProgramCacheKey = () => `backglow${k}`;
  return m;
}
/** 翅膀一片：pts＝外框（從根部繞一圈），shade(k 根0→邊1, t 繞一圈0～1, x, y) → 顏色 */
function wing(pts, shade, { bow = 0.04, nk = 16, nt = 60 } = {}) {
  const cur = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const O = cur.getSpacedPoints(nt);
  const P = [], C = [], I = [];
  for (let j = 0; j <= nk; j++) for (let i = 0; i <= nt; i++) {
    const k = j / nk, t = i / nt;
    const x = O[i].x * k, y = O[i].y * k;
    P.push(x, y, -bow * Math.sin(k * PI * 0.8) - Math.hypot(x, y) * 0.18);
    const c = shade(k, t, x, y); C.push(c.r, c.g, c.b);
    if (i < nt && j < nk) { const q = j * (nt + 1) + i; I.push(q, q + nt + 1, q + 1, q + 1, q + nt + 1, q + nt + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const FORE = [[0, 0], [0.1, 0.13], [0.24, 0.27], [0.36, 0.33], [0.43, 0.29], [0.42, 0.18], [0.36, 0.07], [0.22, -0.01], [0, 0]];
const HIND = [[0, 0], [0.16, 0.0], [0.3, -0.03], [0.35, -0.12], [0.3, -0.24], [0.19, -0.29], [0.09, -0.21], [0.03, -0.09], [0, 0]];
const LUNA = [[0, 0], [0.16, 0.0], [0.28, -0.05], [0.29, -0.14], [0.22, -0.23], [0.21, -0.36], [0.27, -0.47], [0.22, -0.49], [0.14, -0.38], [0.09, -0.22], [0.03, -0.09], [0, 0]];
const FLY1 = [[0, 0], [0.14, 0.1], [0.3, 0.2], [0.42, 0.22], [0.45, 0.16], [0.38, 0.07], [0.2, 0.0], [0, 0]];
const FLY2 = [[0, 0], [0.14, 0.0], [0.29, -0.04], [0.36, -0.1], [0.32, -0.16], [0.18, -0.13], [0.05, -0.05], [0, 0]];
const F1 = [[0, 0], [0.05, 0.16], [0.13, 0.26], [0.13, 0.4], [0.21, 0.3], [0.27, 0.37], [0.29, 0.25], [0.42, 0.26], [0.36, 0.14], [0.42, 0.07], [0.27, 0.03], [0, 0]];
const F2 = [[0, 0], [0.16, 0.01], [0.3, -0.02], [0.27, -0.1], [0.33, -0.19], [0.21, -0.18], [0.19, -0.28], [0.11, -0.18], [0.04, -0.12], [0, 0]];
const veins = (t, k, n, w = 0.09) => Math.max(0, 1 - Math.abs(t * n - Math.round(t * n)) / (w / Math.max(0.35, k))) * sm(0.15, 0.4, k);
function monarch(base, edge, tip) { return (k, t) => {
  const c = col(base).lerp(col(tip), sm(0.7, 0, k) * 0.6);
  c.lerp(col(edge), Math.max(veins(t, k, 9, 0.05) * 0.8, sm(0.78, 0.84, k)));
  const d = Math.abs(t * 20 - Math.round(t * 20)); if (k > 0.86 && k < 0.95 && d < 0.2 && t > 0.2 && t < 0.86) c.set(0xffffff);
  return c; }; }
function morpho(a, b, edge) { return (k, t) => { const c = col(b).lerp(col(a), sm(0.05, 0.7, k)); c.lerp(col(0xffffff), 0.25 * Math.max(0, Math.sin(t * 9 + k * 4)) * (1 - k)); c.lerp(col(edge), Math.max(veins(t, k, 8, 0.03) * 0.5, sm(0.83, 0.92, k))); const d = Math.abs(t * 16 - Math.round(t * 16)); if (k > 0.9 && k < 0.965 && d < 0.17 && t > 0.25 && t < 0.85) c.set(0xdff4ff); return c; }; }
function luna(eye) { return (k, t, x, y) => { const c = col(0xf4fff2).lerp(col(0xa9dcc8), sm(0.1, 0.95, k)); c.lerp(col(0xc7b2ee), sm(0.86, 0.97, k) * 0.9); c.lerp(col(0xffffff), veins(t, k, 8, 0.03) * 0.5); const d = Math.hypot(x - eye[0], y - eye[1]); if (d < 0.045) c.set(d < 0.016 ? 0x5a4a8a : d < 0.028 ? 0xffe28a : 0xb498e6); return c; }; }
const fire = (k, t) => { const c = col(0xfff2a0).lerp(col(0xffb030), sm(0.15, 0.5, k)); c.lerp(col(0xf2602a), sm(0.5, 0.8, k)); c.lerp(col(0xc22d1c), sm(0.82, 1, k)); return c; };
const fly = (k, t) => { const c = col(0xf6ffd0).lerp(col(0xb8e86a), sm(0.2, 1, k)); c.lerp(col(0x6fa83a), Math.max(veins(t, k, 9, 0.035) * 0.8, sm(0.93, 0.99, k))); return c; };
const W = {
  orange: [FORE, HIND, monarch(0xf28a2c, 0x3a1f14, 0xffc56a), { nk: 17, nt: 76 }],
  blue: [FORE, HIND, morpho(0x2f86d8, 0x9fe0ff, 0x16264a), { nk: 17, nt: 76 }],
  luna: [FORE, LUNA, null, { bow: 0.05, nk: 18, nt: 76 }],
  firefly: [FLY1, FLY2, fly, {}],
  ember: [F1, F2, fire, {}],
};
/** 單色零件合成一塊（發光的、半透明的不合） */
function bake(g) {
  g.updateMatrixWorld(true);
  const L = [];
  g.traverse((o) => o.isMesh && o.material.userData.flat && L.push(o));
  const G = L.map((o) => {
    let q = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (q.index) q = q.toNonIndexed();
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const n = q.attributes.position.count;
    const c = o.material.color;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    o.geometry.dispose();
    o.material.dispose();
    o.removeFromParent();
    return q;
  });
  g.add(new THREE.Mesh(slimGeo(mergeGeometries(G)) ?? mergeGeometries(G), paint({ roughness: 0.7 })));
  for (const q of G) q.dispose();
  return g;
}
export function backWings(kind) {
  const g = new THREE.Group();
  const [a, b, sh, op] = W[kind];
  // 12/24 22:37 作者「本來有點亮光也要維持」：月光蛾、螢火蟲、營火跟以前一樣亮；蝴蝶以前不發光，只加一點點讓晚上看得清花紋
  const mt = glow(paint(kind === 'firefly' ? { transparent: true, opacity: 0.85, roughness: 0.25 } : {}), { luna: 0.55, firefly: 0.6, ember: 0.6 }[kind] ?? 0.15);
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    const A = wing(a, sh ?? luna([0.26, 0.17]), op).translate(0, 0.01, -0.012);
    const B = wing(b, sh ?? luna([0.17, -0.13]), op).translate(0, -0.015, 0);
    w.add(new THREE.Mesh(slimGeo(mergeGeometries([A, B])), mt));
    A.dispose();
    B.dispose();
    const dots = (list, geo, color) => w.add(new THREE.Mesh(mergeGeometries(list.map(([x, y]) => geo().translate(x, y, -0.1))), new THREE.MeshBasicMaterial({ color })));
    w.scale.x = s; w.position.set(s * 0.025, 0.54, -0.32); g.userData[s < 0 ? 'wingL' : 'wingR'] = [w];
    if (kind === 'firefly') dots([[0.36, 0.17], [0.27, 0.13], [0.3, -0.09], [0.4, 0.2], [0.2, -0.07]], () => new THREE.SphereGeometry(0.016, 8, 6), 0xfffbb0);
    if (kind === 'ember') dots([[0.2, 0.42], [0.34, 0.36], [0.45, 0.2]], () => new THREE.OctahedronGeometry(0.014), 0xffd060);
    g.add(w);
  }
  g.userData.flap = true;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.13, 4, 10), M({ orange: 0x3a1f14, blue: 0x16264a, luna: 0xf3eefb, firefly: 0x7a9a3a, ember: 0xf2602a }[kind])); body.position.set(0, 0.53, -0.33); g.add(body);
  return g;
}
const box = (w, h, d, r, m, x, y, z) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m); b.position.set(x, y, z); return b; };
/** hat：戴帽子時燈籠往後面挪，不會卡到帽簷 */
export function backRack(kind, hat = false) {
  const g = new THREE.Group(); const lampG = new THREE.Group(); if (hat) lampG.position.set(0, -0.12, -0.2); g.add(lampG); const st = kind === 'star';
  const wood = M(st ? 0x2c3a68 : 0x7d5636), dk = M(st ? 0x1b2547 : 0x4d3322), cloth = M(st ? 0x5a6cb0 : 0xc98a4a), gold = M(0xe8c25a, { metalness: 0.4, roughness: 0.35 });
  const stick = (a, b, r, m, to = g) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 3, 8), m); c.position.copy(A).lerp(B, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); to.add(c); };
  for (const s of [-1, 1]) stick([s * 0.125, 0.24, -0.33], [s * 0.115, 0.72, -0.33], 0.014, wood);
  for (const y of [0.3, 0.44, 0.58, 0.69]) stick([-0.135, y, -0.332], [0.135, y, -0.332], 0.011, wood);
  // 架子上：毯子捲＋小木箱
  const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 5, 14), cloth); roll.rotation.z = PI / 2; roll.position.set(0, 0.295, -0.4); g.add(roll);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.007, 6, 20), dk); t.rotation.y = PI / 2; t.position.set(s * 0.065, 0.295, -0.4); g.add(t); }
  g.add(box(0.2, 0.15, 0.1, 0.018, M(st ? 0x3c4c86 : 0xa8764a), 0, 0.44, -0.395), box(0.21, 0.02, 0.11, 0.008, dk, 0, 0.485, -0.395), box(0.03, 0.035, 0.012, 0.004, gold, 0, 0.475, -0.452));
  // 彎彎的竹竿吊燈籠
  const arm = new THREE.CatmullRomCurve3((hat ? [[0.115, 0.68, -0.33], [0.13, 0.77, -0.42], [0.09, 0.84, -0.56], [-0.02, 0.85, -0.64]] : [[0.115, 0.68, -0.33], [0.13, 0.84, -0.35], [0.09, 0.95, -0.4], [-0.02, 0.97, -0.44]]).map((p) => new THREE.Vector3(...p)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(arm, 20, 0.012, 8), wood));
  stick([-0.02, 0.965, -0.44], [-0.02, 0.9, -0.44], 0.003, dk, lampG);
  if (st) {
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.05 : 0.1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const s = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.02, bevelSegments: 4 }), M(0xffe9a0, { emissive: 0xffd460, emissiveIntensity: 1 })); s.position.set(-0.02, 0.81, -0.455); lampG.add(s);
    for (const [x, y, r] of [[-0.09, 0.7, 0.012], [0.03, 0.68, 0.01], [-0.02, 0.64, 0.014]]) { const d = new THREE.Mesh(new THREE.OctahedronGeometry(r), new THREE.MeshBasicMaterial({ color: 0xfff0b8 })); d.position.set(x, y, -0.44); lampG.add(d); }
  } else {
    const L = []; for (let i = 0; i <= 28; i++) { const v = i / 28; L.push(new THREE.Vector2(0.03 + 0.058 * Math.sin(PI * v) ** 0.6 + 0.004 * Math.cos(v * PI * 14), v * 0.15)); }
    const l = new THREE.Mesh(new THREE.LatheGeometry(L, 24), M(0xffd48a, { emissive: 0xffa840, emissiveIntensity: 0.95, side: THREE.DoubleSide })); l.position.set(-0.02, 0.74, -0.44); lampG.add(l);
    for (const y of [0.735, 0.892]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 18), dk); c.position.set(-0.02, y, -0.44); lampG.add(c); }
    stick([-0.02, 0.73, -0.44], [-0.02, 0.67, -0.44], 0.007, M(0xc84a3a), lampG);
  }
  return bake(g);
}
export function backPack(c1, c2, deco) {
  const g = new THREE.Group(); const a = M(c1), b = M(c2), d = M(col(c1).multiplyScalar(0.8)), gold = M(0xe8c25a, { metalness: 0.4, roughness: 0.35 });
  const body = box(0.3, 0.33, 0.17, 0.065, a, 0, 0.41, -0.375); g.add(body);
  // 翻蓋：順著上面彎下來
  const P = [], I = []; const nu = 20, nv = 18;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu) * 2 - 1, v = j / nv; const w = 0.153; const an = Math.min(1, v / 0.62) * PI / 2; const drop = Math.max(0, v - 0.62) * 0.36 * (1 - u * u * 0.2); const e = Math.max(0, Math.abs(u) - 0.55) / 0.45; const rd = 1 - Math.sqrt(1 - Math.min(0.98, e * e)); P.push(u * w, 0.5 + Math.cos(an) * (0.082 - rd * 0.066) - drop, -0.33 - Math.sin(an) * (0.138 - rd * 0.05)); if (i < nu && j < nv) { const q = j * (nu + 1) + i; I.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setIndex(I); fg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, M(col(c1).multiplyScalar(0.88), { side: THREE.DoubleSide })));
  // 前袋＋皮帶釦、側袋、提把、背帶
  g.add(box(0.2, 0.13, 0.05, 0.022, b, 0, 0.325, -0.47), box(0.205, 0.035, 0.056, 0.012, M(col(c2).multiplyScalar(0.82)), 0, 0.383, -0.47));
  for (const s of [-1, 1]) { g.add(box(0.026, 0.12, 0.012, 0.005, M(col(c2).multiplyScalar(0.7)), s * 0.075, 0.45, -0.482), box(0.034, 0.024, 0.014, 0.004, gold, s * 0.075, 0.415, -0.488)); g.add(box(0.05, 0.13, 0.1, 0.022, d, s * 0.16, 0.33, -0.375)); const st = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 20, PI), b); st.rotation.y = PI / 2; st.position.set(s * 0.09, 0.42, -0.285); st.scale.set(0.45, 1.05, 1); g.add(st); }
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 16, PI), b); h.position.set(0, 0.585, -0.34); g.add(h);
  const bt = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.09, 4, 10), M(deco === 'mint' ? 0xf3a6c0 : deco === 'berry' ? 0xd8b0f0 : 0x7ab0a8)); bt.position.set(0.165, 0.43, -0.375); g.add(bt);
  if (deco === 'canvas') { const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.2, 5, 14), M(0x7a8a4a)); r.rotation.z = PI / 2; r.position.set(0, 0.225, -0.375); g.add(r); }
  if (deco === 'mint') for (let i = 0; i < 5; i++) { const an = i / 5 * PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), M(0xffffff)); p.position.set(Math.cos(an) * 0.02, 0.315 + Math.sin(an) * 0.02, -0.498); p.scale.z = 0.4; g.add(p); if (!i) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), M(0xffd060)); c.position.set(0, 0.315, -0.502); g.add(c); } }
  if (deco === 'berry') for (const [x, y] of [[-0.018, 0.32], [0.018, 0.322], [0, 0.296]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), M(0xc22a4a, { roughness: 0.35 })); p.position.set(x, y, -0.5); g.add(p); }
  for (const c of g.children) c.position.z += 0.03;
  return bake(g);
}
