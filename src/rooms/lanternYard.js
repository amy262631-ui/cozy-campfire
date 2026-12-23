import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🏮 元宵花燈模型（作者 12/23 看過模擬圖；小羊的捲毛要看得清楚）
 *   lan_rabbit 小兔子、lan_goat 小羊（2027 羊年）、lan_carp 鯉魚、lan_tang 湯圓；木桿＋燈籠＋「燈謎」紙條
 *   ⚡ 每一款形狀只做一次、大家共用；一盞畫 3 次（木桿、燈、紙條）
 */
const RED = 0xd8362e;
const GOLD = 0xf4b93a;
const DARK = 0x2a1c18;
const PINK = 0xff9f9a;
const WOOD = 0x8d5f3a;
const TAU = Math.PI * 2;
const GEO = {};
const part = (name, make) => (GEO[name] ??= make());
let glowMat = null;
let poleMat = null;
let tagMat = null;
function mats() {
  poleMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  if (!glowMat) {
    glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    // 每個顏色自己亮一點（像紙燈籠裡面有光），不會整顆變白
    glowMat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * vColor.rgb * 0.62;');
    };
  }
  if (!tagMat) {
    const c = document.createElement('canvas');
    c.width = 65;
    c.height = 150;
    const q = c.getContext('2d');
    q.fillStyle = '#fff3d6';
    q.fillRect(0, 0, 65, 150);
    q.strokeStyle = '#d0302a';
    q.lineWidth = 4;
    q.strokeRect(2, 2, 61, 146);
    q.fillStyle = '#b8261f';
    q.font = '900 37px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    q.textAlign = 'center';
    q.fillText('燈', 32, 62);
    q.fillText('謎', 32, 112);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tagMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  }
}

const eye = (k, x, y, z, s = 1) => {
  k.ball(0.027 * s, DARK, x, y, z, { seg: 9, seg2: 7 });
  k.ball(0.009 * s, 0xffffff, x - 0.008, y + 0.011, z + 0.022 * s, { seg: 5, seg2: 4 });
};
const cheek = (k, x, y, z) => k.ball(0.032, PINK, x, y, z, { s: [1, 1, 0.35], seg: 8, seg2: 6 });
const tassel = (k, y) => {
  k.ball(0.03, GOLD, 0, y, 0, { seg: 8, seg2: 6 });
  k.cyl(0.004, 0.036, 0.18, RED, 0, y - 0.11, 0, { seg: 8 });
};

const BODY = {
  lan_rabbit(k) {
    const W = 0xf6dcd8;
    k.ball(0.27, W, 0, 0, 0, { s: [1, 0.95, 1], seg: 20, seg2: 14 });
    for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.271, 0.006, 4, 26), 0xb5835a, 0, 0, 0, { r: [0, (i / 5) * Math.PI, 0], s: [1, 0.95, 1] });
    for (const s of [-1, 1]) {
      k.ball(0.075, W, s * 0.1, 0.36, 0, { s: [0.85, 2.1, 0.6], r: [0, 0, -s * 0.16], seg: 10 });
      k.ball(0.05, 0xff9fb0, s * 0.1, 0.36, 0.03, { s: [0.7, 2.1, 0.5], r: [0, 0, -s * 0.16], seg: 8 });
      eye(k, s * 0.09, 0.02, 0.26);
      cheek(k, s * 0.15, -0.05, 0.226);
      k.ball(0.055, W, s * 0.11, -0.25, 0.1, { seg: 9, seg2: 7 });
    }
    k.ball(0.017, 0xff8fa0, 0, -0.02, 0.278, { seg: 7, seg2: 5 });
    k.ball(0.06, W, 0, -0.03, -0.29, { seg: 9, seg2: 7 });
    tassel(k, -0.3);
  },
  lan_goat(k) {
    const WOOL = [0xf3d9a4, 0xe6c07a];
    const FACE = 0xf4c99a;
    const HORN = 0xb9763c;
    k.ball(0.225, 0xe9c98c, 0, 0, -0.05, { s: [1, 0.95, 1.2], seg: 16, seg2: 11 });
    // 捲捲 QQ 毛：一圈一圈，中間一顆圓球
    const o = new THREE.Object3D();
    for (let i = 0; i < 30; i++) {
      const y = 1 - ((i + 0.5) / 30) * 1.75;
      const a = i * 2.39996;
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      const n = [Math.cos(a) * q, y, Math.sin(a) * q];
      if (n[2] > 0.62) continue;
      o.position.set(0, 0, 0);
      o.lookAt(n[0], n[1], n[2]);
      const at = { p: [n[0] * 0.225, n[1] * 0.215, -0.05 + n[2] * 0.27], r: [o.rotation.x, o.rotation.y, o.rotation.z] };
      k.add(new THREE.TorusGeometry(0.052, 0.024, 6, 12), WOOL[i % 2], 0, 0, 0, { at });
      k.ball(0.026, WOOL[(i + 1) % 2], 0, 0, 0.008, { seg: 7, seg2: 5, at });
    }
    k.ball(0.15, FACE, 0, 0.09, 0.25, { s: [1, 0.98, 0.9], seg: 16, seg2: 11 });
    for (let i = 0; i < 5; i++) k.ball(0.055, WOOL[i % 2], (i - 2) * 0.052, 0.225 - Math.abs(i - 2) * 0.014, 0.25, { seg: 8, seg2: 6 });
    for (const s of [-1, 1]) {
      // 彎彎的羊角
      for (let i = 0; i < 7; i++) {
        const a = -0.5 + i * 0.55;
        k.ball(0.034 - i * 0.0028, HORN, s * (0.17 + 0.062 * (1 - Math.cos(a))), 0.17 + Math.sin(a) * 0.062, 0.2 - i * 0.008, { seg: 7, seg2: 5 });
      }
      k.ball(0.042, FACE, s * 0.165, 0.06, 0.24, { s: [1.3, 0.6, 0.5], seg: 8, seg2: 6 });
      eye(k, s * 0.06, 0.1, 0.38);
      cheek(k, s * 0.1, 0.05, 0.357);
      for (const z of [0.07, -0.17]) k.cyl(0.034, 0.034, 0.13, HORN, s * 0.1, -0.26, z, { seg: 8 });
    }
    k.ball(0.014, 0xf08a8a, 0, 0.062, 0.389, { seg: 6, seg2: 5 });
    tassel(k, -0.33);
  },
  lan_carp(k) {
    const R = 0xe8553a;
    const O = 0xf5a93c;
    const at = { p: [0, 0.02, 0], r: [0, -0.75, 0] };
    const b = (r, c, x, y, z, opt = {}) => k.ball(r, c, x, y, z, { ...opt, at });
    b(0.24, R, 0, 0, 0, { s: [0.8, 0.92, 1.45], seg: 18, seg2: 12 });
    b(0.2, 0xf7e2c0, 0, -0.05, 0.06, { s: [0.83, 0.86, 1.45], seg: 16, seg2: 10 });
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 2.1;
        const z = 0.12 - r * 0.115;
        const q = Math.sqrt(Math.max(0, 1 - (z / 0.348) ** 2));
        b(0.05, r % 2 ? O : 0xdd4630, Math.sin(a) * 0.196 * q, 0.01 + Math.cos(a) * 0.222 * q, z, { s: [1, 0.45, 1], r: [0, 0, -a], seg: 8, seg2: 5 });
      }
    for (const s of [-1, 1]) {
      b(0.13, O, 0, s * 0.1, -0.42, { s: [0.18, 0.75, 1.1], r: [s * 0.6, 0, 0], seg: 10 });
      b(0.055, 0xffffff, s * 0.12, 0.07, 0.25, { seg: 10 });
      b(0.034, DARK, s * 0.152, 0.075, 0.268, { seg: 8, seg2: 6 });
      b(0.012, 0xffffff, s * 0.168, 0.09, 0.292, { seg: 5, seg2: 4 });
      b(0.09, O, s * 0.2, -0.08, 0.02, { s: [0.3, 0.6, 1.2], r: [0.5, 0, s * 0.7], seg: 9 });
      b(0.03, PINK, s * 0.135, -0.02, 0.29, { s: [0.5, 1, 1], seg: 8, seg2: 6 });
    }
    b(0.13, O, 0, 0.22, -0.03, { s: [0.15, 0.6, 1.3], seg: 10 });
    k.add(new THREE.TorusGeometry(0.035, 0.014, 6, 12), O, 0, -0.01, 0.352, { at });
    tassel(k, -0.25);
  },
  lan_tang(k) {
    k.add(new THREE.LatheGeometry([[0, -0.26], [0.13, -0.26], [0.15, -0.21], [0.27, -0.08], [0.31, 0.04], [0.29, 0.04], [0.2, -0.08]].map((p) => new THREE.Vector2(...p)), 24), 0x4f93c4, 0, 0, 0);
    k.add(new THREE.TorusGeometry(0.31, 0.018, 6, 28), GOLD, 0, 0.04, 0, { r: [Math.PI / 2, 0, 0] });
    const C = [0xf2e6d8, 0xf5a3b5, 0xf2e6d8, 0xc9a0e6, 0xf3cf74, 0xf2e6d8];
    [[-0.13, 0.07, 0.08], [0.13, 0.06, 0.1], [0, 0.08, -0.13], [0, 0.23, 0], [0.2, 0.07, -0.08], [-0.2, 0.06, -0.08]].forEach(([x, y, z], i) => k.ball(0.125, C[i], x, y, z, { seg: 13, seg2: 9 }));
    for (const s of [-1, 1]) {
      eye(k, s * 0.045, 0.25, 0.115);
      cheek(k, s * 0.08, 0.215, 0.094);
      k.cyl(0.005, 0.005, 0.46, GOLD, s * 0.155, 0.23, 0, { r: [0, 0, s * 0.72], seg: 4 });
    }
    tassel(k, -0.28);
  },
};

/** 一盞：木桿腳在原點附近，燈在正中間；userData.tick 讓燈輕輕晃 */
export function buildLantern(id) {
  mats();
  const g = new THREE.Group();
  const add = (parent, geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.keepGeo = true;
    parent.add(m);
    return m;
  };
  add(g, part('pole', () => {
    const k = kit();
    k.cyl(0.03, 0.04, 1.75, WOOD, -0.42, 0.875, 0, { seg: 8 });
    k.cyl(0.17, 0.2, 0.07, WOOD, -0.42, 0.035, 0, { seg: 14 });
    k.cyl(0.02, 0.02, 0.5, WOOD, -0.2, 1.69, 0, { r: [0, 0, Math.PI / 2], seg: 6 });
    return k.geo();
  }), poleMat);
  const hang = new THREE.Group();
  hang.position.y = 1.68;
  g.add(hang);
  add(hang, part(id, () => {
    const k = kit();
    k.cyl(0.006, 0.006, 0.16, GOLD, 0, -0.08, 0, { seg: 4 });
    const down = kit();
    BODY[id](down);
    k.cyl(0.004, 0.004, 0.24, GOLD, 0.42, -0.48, 0.05, { seg: 4 });
    k.box(0.44, 0.008, 0.008, GOLD, 0.21, -0.36, 0.05);
    k.add(down.geo().translate(0, -0.55, 0), null, 0, 0, 0);
    return k.geo();
  }), glowMat);
  const tag = add(hang, part('tag', () => new THREE.PlaneGeometry(0.13, 0.3)), tagMat);
  tag.position.set(0.42, -0.74, 0.05);
  const seed = Math.random() * 6;
  g.userData.lion = true; // 很遠的時候不用動（campgroundRoom）
  g.userData.tick = (_dt, time) => {
    hang.rotation.z = Math.sin(time * 1.1 + seed) * 0.05;
    hang.rotation.y = Math.sin(time * 0.6 + seed) * 0.12;
  };
  return g;
}
