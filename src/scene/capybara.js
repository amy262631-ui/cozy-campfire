import * as THREE from 'three';
import { kit } from './bakeColors.js';
import { SCALE, POS, NOR, IDX, EYE, CHEEK } from './capySkin.js';

/**
 * 🦫 水豚（溫泉谷的工頭／老闆；作者 12/24 選的樣子：矮胖、頭跟身體一體成形、短短的深色鼻頭、一條線眼睛、小耳朵）
 *   皮是先算好的小檔（scripts/capy/bake.mjs）；其他零件合成一塊 → 一隻只畫 2～3 次
 *   buildCapybara({ hat: 'helmet' | 'bath' | null }) → { root, cheer(), update(dt, t), dispose() }，身高約 1.35（用 root.scale 調）
 */
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const INK = 0x2c1c16;
const DARK = 0x6b4537;
const HY = 0.925;
const HZ = 0.08;

/** 短毛的小圖（不是真的一根一根） */
function furTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#cf9560';
  x.fillRect(0, 0, 256, 256);
  let sd = 7;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * 256;
    const b = rnd() * 256;
    x.strokeStyle = ['rgba(160,98,54,.28)', 'rgba(238,190,138,.32)', 'rgba(186,120,70,.28)'][i % 3];
    x.lineWidth = 0.7 + rnd() * 0.8;
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(a + (rnd() - 0.5) * 3, b + 4 + rnd() * 7);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.8, 1.8);
  return t;
}
function skinGeometry() {
  const p = new Int16Array(bytes(POS).buffer);
  const n = new Int8Array(bytes(NOR).buffer);
  const pos = new Float32Array(p.length);
  const uv = new Float32Array((p.length / 3) * 2);
  for (let i = 0; i < p.length; i++) pos[i] = p[i] / SCALE;
  for (let i = 0; i < uv.length / 2; i++) (uv[i * 2] = pos[i * 3] * 0.75 + pos[i * 3 + 2] * 0.55), (uv[i * 2 + 1] = pos[i * 3 + 1] * 0.8);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(IDX).buffer), 1));
  return g;
}
/** 圓角方塊（鼻頭、毛巾） */
export function softBox(a, b, c, e = 0.6, seg = 20) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = (Math.abs(x) ** (2 / e) + Math.abs(y) ** (2 / e) + Math.abs(z) ** (2 / e)) ** (-e / 2);
    p.setXYZ(i, x * n * a, y * n * b, z * n * c);
  }
  g.computeVertexNormals();
  return g;
}
const line = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 8, r, 5);
/** 臉上某一點的方向 → 旋轉 */
const face = ([, , , nx, ny, nz], s) => {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(nx * s, ny, nz)));
  return [e.x, e.y, e.z];
};

function details() {
  const k = kit();
  const at = (x, y, z, r) => ({ p: [x, y + HY, z + HZ], r });
  // 鼻頭：短短圓圓一塊，人中很短
  const nose = softBox(0.138, 0.138, 0.085, 0.76);
  k.add(nose, 0x80594b, 0, -0.03, 0.44, { at: at(0, 0, 0) });
  k.add(line([[0, -0.045, 0.527], [0, -0.075, 0.525], [0, -0.1, 0.518]], 0.0065), 0x3a241c, 0, 0, 0, { at: at(0, 0, 0) });
  for (const s of [-1, 1]) {
    k.ball(0.026, INK, s * 0.062, 0.038, 0.522, { s: [1.15, 0.7, 0.5], r: [-0.35, s * 0.35, -s * 0.5], at: at(0, 0, 0), seg: 8, seg2: 6 });
    k.add(line([[0, -0.1, 0.518], [s * 0.036, -0.123, 0.512], [s * 0.076, -0.12, 0.501], [s * 0.11, -0.095, 0.483]], 0.0095), INK, 0, 0, 0, { at: at(0, 0, 0) });
    const er = at(s * 0.225, 0.335, -0.02, [-0.1, -s * 0.25, -s * 0.3]);
    k.ball(0.07, 0xc78d5a, 0, 0.01, 0, { s: [0.85, 1.25, 0.55], at: er });
    k.ball(0.05, 0x7d5443, 0, 0.012, 0.02, { s: [0.85, 1.25, 0.5], at: er });
    const c = CHEEK;
    k.ball(0.055, 0xee9a80, 0, 0, -0.004, { s: [1, 0.65, 0.25], at: { p: [c[0] * s, c[1], c[2]], r: face(c, s) } });
    // 手（放在肚子前）、腳
    const hd = { p: [s * 0.145, 0.452, 0.605], r: [0.1, -s * 0.9, s * 0.5] };
    k.ball(0.07, DARK, 0, 0, 0, { s: [1.05, 0.8, 0.9], at: hd, seg: 10 });
    for (let i = -1; i <= 1; i++) k.ball(0.028, DARK, i * 0.04, -0.045, 0.035, { s: [1, 1.5, 1], at: hd, seg: 7, seg2: 5 });
    const ft = { p: [s * 0.26, 0.05, 0.35], r: [0, s * 0.2, 0] };
    k.ball(0.096, DARK, 0, 0, 0, { s: [1, 0.48, 1.2], at: ft, seg: 10 });
    for (let i = -1; i <= 1; i++) k.ball(0.034, DARK, i * 0.058, -0.004, 0.104, { s: [1, 0.8, 1.15], at: ft, seg: 7, seg2: 5 });
  }
  return k.geo();
}
/** 眼睛：平常一條線；開心時笑瞇瞇 */
function eyes(happy) {
  const k = kit();
  for (const s of [-1, 1]) {
    const e = { p: [EYE[0] * s + EYE[3] * s * 0.002, EYE[1], EYE[2] + 0.002], r: face(EYE, s) };
    const h = happy ? 0.034 : 0.007;
    k.add(line([[-0.05, -0.008, -0.004], [-0.022, h * 0.8, 0.005], [0, h, 0.006], [0.022, h * 0.8, 0.005], [0.05, -0.008, -0.004]], 0.0125), INK, 0, 0, 0, { at: e });
    for (const q of [-1, 1]) k.ball(0.0125, INK, q * 0.05, -0.008, -0.004, { at: e, seg: 6, seg2: 5 });
  }
  return k.geo();
}
function hatGeometry(kind) {
  const k = kit();
  if (kind === 'helmet') {
    const h = { p: [0, HY + 0.24, HZ - 0.02], r: [-0.1, 0, 0] };
    k.add(new THREE.SphereGeometry(0.3, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xffc93c, 0, 0, 0, { s: [1, 0.8, 1.05], at: h });
    k.cyl(0.365, 0.365, 0.035, 0xffc93c, 0, 0.005, 0.03, { seg: 24, at: h });
    k.box(0.07, 0.05, 0.44, 0xffe08a, 0, 0.235, 0, { at: h });
    k.cyl(0.06, 0.06, 0.02, 0xffffff, 0, 0.115, 0.287, { r: [Math.PI / 2 - 0.4, 0, 0], at: h });
  } else {
    const h = { p: [0, HY, HZ] };
    k.add(softBox(0.2, 0.05, 0.16, 0.5), 0xffffff, 0, 0.42, 0, { at: h });
    k.add(softBox(0.19, 0.045, 0.15, 0.5), 0xffffff, 0, 0.492, -0.005, { at: h });
    k.box(0.04, 0.125, 0.32, 0x7fb6d8, -0.11, 0.456, 0, { at: h });
    k.ball(0.115, 0xff9a2e, 0, 0.635, -0.01, { s: [1, 0.88, 1], seg: 16, seg2: 12, at: h });
    k.ball(0.02, 0x5a8c3c, 0, 0.74, -0.01, { seg: 6, seg2: 5, at: h });
    k.ball(0.05, 0x6fae4a, 0.05, 0.748, -0.01, { s: [1.3, 0.2, 0.6], r: [0, 0, 0.4], at: h });
  }
  return k.geo();
}

export function buildCapybara({ hat = null } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const map = furTexture();
  const skinM = new THREE.MeshStandardMaterial({ map, roughness: 1 });
  const partM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const mesh = (g, m) => {
    const x = new THREE.Mesh(g, m);
    x.castShadow = true;
    body.add(x);
    return x;
  };
  mesh(skinGeometry(), skinM).receiveShadow = true;
  mesh(details(), partM);
  const calm = mesh(eyes(false), partM);
  const glad = mesh(eyes(true), partM);
  glad.visible = false;
  let hatMesh = null;
  const setHat = (kind) => {
    if (hatMesh) hatMesh.removeFromParent(), hatMesh.geometry.dispose();
    hatMesh = kind ? mesh(hatGeometry(kind), partM) : null;
  };
  setHat(hat);
  let joy = 0;
  return {
    root,
    setHat,
    /** 🎉 開心：笑瞇瞇、跳兩下 */
    cheer(sec = 2.2) {
      joy = sec;
    },
    update(dt, t) {
      joy = Math.max(0, joy - dt);
      glad.visible = joy > 0;
      calm.visible = !glad.visible;
      const br = Math.sin(t * 1.7);
      body.scale.set(1 + br * 0.008, 1 - br * 0.012, 1 + br * 0.008); // 慢慢呼吸
      body.rotation.z = Math.sin(t * 0.8) * 0.018;
      body.position.y = joy > 0 ? Math.abs(Math.sin(joy * 6)) * 0.12 : 0;
    },
    dispose() {
      root.removeFromParent();
      body.traverse((o) => o.isMesh && o.geometry.dispose());
      map.dispose();
      skinM.dispose();
      partM.dispose();
    },
  };
}
