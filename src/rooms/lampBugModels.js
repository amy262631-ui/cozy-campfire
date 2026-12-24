import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * 🔦 晚上照蟲的 7 種蟲（作者 12/24 看過模擬圖，「縮一半 可」）
 *   每一種只做一次、共用；整隻合成一塊（顏色寫在頂點裡），蛾另外多兩片會拍的翅膀 → 一隻 1～3 塊
 *   頭朝上（+y）、背朝外（+z），趴在樹幹上
 *   buildLampBug(id) → { obj, mats, wings, eye: [x, y, z], glow }；用完 mats 自己 dispose，形狀和貼圖共用不用清
 */
export const LAMP_SCALE = 0.45;
const SPH = new THREE.SphereGeometry(1, 12, 8);

/** 收集零件 → 合成一塊有顏色的形狀 */
function parts() {
  const list = [];
  const put = (geo, color, m) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    g.deleteAttribute('uv');
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
  };
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const api = {
    geo: (geo, color, x = 0, y = 0, z = 0, rz = 0) => put(geo, color, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(1, 1, 1))),
    ball: (r, color, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => put(SPH, color, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(r * sx, r * sy, r * sz))),
    tube: (pts, r, color, n = 8) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 5), color, M.identity()),
    eyes: (x, y, z, r) => {
      for (const s of [-1, 1]) api.ball(r, 0x15100c, s * x, y, z), api.ball(r * 0.34, 0xffffff, s * x - r * 0.25, y + r * 0.4, z + r * 0.8);
    },
    done: () => mergeGeometries(list, false),
  };
  return api;
}

/** 蛾的翅膀：貼圖畫一次（256），上翅＋下翅合成一片，左右共用 */
function wingTex(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.scale(0.5, 0.5);
  draw(x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function wingGeo(...shapes) {
  return mergeGeometries(
    shapes.map((pts, i) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      pts.forEach((p) => s.bezierCurveTo(...p));
      const g = new THREE.ShapeGeometry(s, 8);
      const P = g.attributes.position;
      for (let k = 0; k < P.count; k++) g.attributes.uv.setXY(k, P.getX(k) / 0.52, 0.5 + P.getY(k) / 0.72);
      return g.translate(0, i ? -0.01 : 0.02, i ? 0 : 0.012);
    }),
    false,
  );
}
const UP = [[0.08, 0.16, 0.3, 0.32, 0.46, 0.3], [0.54, 0.28, 0.52, 0.19, 0.44, 0.15], [0.36, 0.08, 0.36, 0, 0.33, -0.06], [0.2, -0.08, 0.08, -0.05, 0, 0]];
const LOW = [[0.1, 0, 0.28, 0, 0.32, -0.08], [0.36, -0.2, 0.26, -0.33, 0.15, -0.32], [0.06, -0.3, 0.02, -0.14, 0, 0]];
const LOW_TAIL = [[0.1, 0, 0.26, 0, 0.28, -0.08], [0.3, -0.18, 0.2, -0.22, 0.17, -0.3], [0.14, -0.4, 0.2, -0.46, 0.15, -0.5], [0.08, -0.52, 0.08, -0.4, 0.08, -0.32], [0.06, -0.24, 0.02, -0.14, 0, 0]];
const LINE = (x, r, col, w) => {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = -1.5 + i * 0.05;
    const q = r + Math.sin(i * 1.3) * 7;
    x.lineTo(Math.cos(a) * q, 256 + Math.sin(a) * q);
  }
  x.stroke();
};
function atlasWing(x) {
  const g = x.createRadialGradient(0, 256, 20, 0, 256, 520);
  [[0, '#8a3d1e'], [0.45, '#c4682e'], [0.75, '#dd9550'], [1, '#f0c98a']].forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  for (const l of [[150, '#fff0d8', 11], [163, '#5a2412', 6], [330, '#fff0d8', 10], [344, '#5a2412', 7], [425, '#8a3d1e', 6]]) LINE(x, ...l);
  for (const [cx, cy, s, r] of [[235, 160, 46, -0.3], [205, 340, 40, 0.5]]) {
    x.save();
    x.translate(cx, cy);
    x.rotate(r);
    x.beginPath();
    x.moveTo(s, 0);
    x.lineTo(-s * 0.7, s * 0.7);
    x.lineTo(-s * 0.7, -s * 0.7);
    x.closePath();
    x.fillStyle = '#fff6e4';
    x.strokeStyle = '#4a1d10';
    x.lineWidth = 9;
    x.lineJoin = 'round';
    x.stroke();
    x.fill();
    x.restore();
  }
  x.fillStyle = '#3a1a12';
  x.beginPath();
  x.arc(440, 82, 13, 0, 7);
  x.fill();
}
function lunaWing(x) {
  const g = x.createRadialGradient(0, 256, 20, 0, 256, 520);
  [[0, '#f2fbe6'], [0.4, '#c8f0c8'], [0.8, '#a4e0b4'], [1, '#d8c0e0']].forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  LINE(x, 330, '#8ccca0', 6);
  for (const [cx, cy] of [[225, 170], [170, 345]]) {
    [[26, '#7a5a9a'], [19, '#ffe9a0'], [9, '#4a3a5a']].forEach(([r, c]) => ((x.fillStyle = c), x.beginPath(), x.arc(cx, cy, r, 0, 7), x.fill()));
  }
}
const mothBody = (fur, band, ant) => () => {
  const p = parts();
  p.ball(0.05, fur, 0, 0.03, 0.06, 1, 1.15, 0.9);
  for (let i = 0; i < 5; i++) p.ball(0.043 - i * 0.004, i % 2 ? band : fur, 0, -0.035 - i * 0.033, 0.055, 1, 0.62, 0.9);
  p.ball(0.037, fur, 0, 0.1, 0.065);
  p.eyes(0.026, 0.112, 0.09, 0.013);
  for (const s of [-1, 1]) {
    p.tube([[s * 0.015, 0.13, 0.07], [s * 0.05, 0.18, 0.08], [s * 0.1, 0.2, 0.08]], 0.005, ant, 5);
    for (let i = 0; i < 5; i++) p.geo(new THREE.BoxGeometry(0.006, 0.05 - Math.abs(i - 2) * 0.01, 0.004), ant, s * (0.035 + i * 0.015), 0.158 + i * 0.01, 0.078, -s * 0.5);
  }
  return p.done();
};
/** 甲蟲共用的身體：翅殼、腳 */
function beetle(p, { wing, chest, leg }) {
  for (const s of [-1, 1]) {
    p.ball(0.1, wing, s * 0.042, -0.05, 0.03, 0.72, 1.25, 0.62, s * 0.06);
    p.tube([[s * 0.07, 0, 0.02], [s * 0.16, 0, 0.05], [s * 0.2, -0.05, 0]], 0.01, leg, 5);
    p.tube([[s * 0.06, -0.08, 0.02], [s * 0.15, -0.11, 0.05], [s * 0.18, -0.19, 0]], 0.01, leg, 5);
  }
  p.ball(0.088, chest, 0, 0.085, 0.035, 1.1, 0.72, 0.68);
  p.ball(0.05, chest, 0, 0.158, 0.035, 1.1, 0.75, 0.8);
  p.eyes(0.034, 0.172, 0.07, 0.017);
}
const frontLegs = (p, c) => [-1, 1].forEach((s) => p.tube([[s * 0.07, 0.09, 0.02], [s * 0.15, 0.12, 0.05], [s * 0.18, 0.19, 0]], 0.01, c, 5));

const DEFS = {
  atlas_moth: { body: mothBody(0xb4552a, 0xf3dcb8, 0xe8b878), wing: [atlasWing, UP, LOW], eye: [0.026, 0.112, 0.1] },
  luna_moth: { body: mothBody(0xf6f6ea, 0xe4f0d8, 0xe8d8a0), wing: [lunaWing, UP, LOW_TAIL], eye: [0.026, 0.112, 0.1] },
  longarm: {
    rough: 0.3,
    eye: [0.034, 0.172, 0.085],
    body: () => {
      const p = parts();
      beetle(p, { wing: 0x9a5420, chest: 0x2f8a4e, leg: 0x3a5a2a });
      for (const s of [-1, 1]) {
        p.tube([[s * 0.07, 0.1, 0.02], [s * 0.2, 0.15, 0.06], [s * 0.24, 0.27, 0.05], [s * 0.17, 0.4, 0.01], [s * 0.13, 0.44, 0.01]], 0.013, 0x3a5a2a, 14); // 超長的前腳
        for (let i = 0; i < 6; i++) p.ball(0.011, 0xf0b050, s * (0.03 + (i % 2) * 0.035), -0.13 + i * 0.03, 0.083 - (i % 2) * 0.006 - Math.abs(i - 3) * 0.004, 1, 1, 0.5);
        p.tube([[s * 0.03, 0.19, 0.04], [s * 0.055, 0.225, 0.052]], 0.005, 0x9a5420, 2);
      }
      return p.done();
    },
  },
  rhino: {
    rough: 0.35,
    eye: [0.034, 0.172, 0.085],
    body: () => {
      const p = parts();
      beetle(p, { wing: 0x6a3a22, chest: 0x4a2818, leg: 0x3a2014 });
      frontLegs(p, 0x3a2014);
      p.tube([[0, 0.17, 0.06], [0, 0.26, 0.1], [0, 0.34, 0.09]], 0.014, 0x4a2818, 6); // 大大的 Y 字角
      for (const s of [-1, 1]) p.tube([[0, 0.33, 0.092], [s * 0.035, 0.37, 0.09], [s * 0.065, 0.375, 0.09]], 0.01, 0x4a2818, 4);
      return p.done();
    },
  },
  stag: {
    rough: 0.35,
    eye: [0.034, 0.172, 0.085],
    body: () => {
      const p = parts();
      beetle(p, { wing: 0x7a4c2c, chest: 0x5a3a24, leg: 0x3e2818 });
      frontLegs(p, 0x3e2818);
      for (const s of [-1, 1]) {
        p.tube([[s * 0.028, 0.18, 0.04], [s * 0.1, 0.24, 0.045], [s * 0.085, 0.33, 0.045], [s * 0.025, 0.355, 0.045]], 0.013, 0x5a3a24, 9); // 一對大顎
        p.geo(new THREE.ConeGeometry(0.01, 0.035, 5), 0x5a3a24, s * 0.072, 0.275, 0.045, s * 1.3);
      }
      return p.done();
    },
  },
  firefly_larva: {
    eye: [0.034, 0.2, 0.108],
    glow: [0.02, -0.165, 0.1],
    body: () => {
      const p = parts();
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        const a = Math.sin(u * 2.6) * 0.05;
        const w = 0.062 + Math.sin(u * 2.6 + 0.3) * 0.028;
        p.ball(w, 0xf6b8a8, a, 0.11 - u * 0.28, 0.026, 1.1, 0.56, 0.5);
        p.ball(w, 0x7a6052, a, 0.113 - u * 0.28, 0.042, 0.95, 0.47, 0.52);
      }
      p.ball(0.066, 0x8a7064, 0, 0.19, 0.045, 1.05, 0.95, 0.85);
      p.eyes(0.034, 0.2, 0.092, 0.019);
      for (const s of [-1, 1]) {
        p.ball(0.012, 0xf6b8a8, s * 0.044, 0.172, 0.09, 1, 0.65, 0.5);
        p.ball(0.017, 0xe4ff9a, 0.025 + s * 0.026, -0.165, 0.092);
        for (let i = 0; i < 3; i++) p.tube([[s * 0.04, 0.11 - i * 0.045, 0.02], [s * 0.095, 0.12 - i * 0.05, 0.02], [s * 0.115, 0.1 - i * 0.05, 0]], 0.006, 0x6a5248, 3);
      }
      return p.done();
    },
  },
  baby_stick: {
    eye: [0.021, 0.245, 0.086],
    body: () => {
      const p = parts();
      p.tube([[0, 0.2, 0.05], [0.006, 0.05, 0.065], [0, -0.12, 0.05], [0.02, -0.26, 0.035]], 0.0165, 0x9ada62, 12);
      for (const y of [0.13, 0.05, -0.03, -0.11, -0.19]) p.ball(0.0195, 0x76b848, 0.003, y, 0.056 - Math.abs(y + 0.02) * 0.05, 1, 0.45, 1);
      p.ball(0.036, 0x9ada62, 0, 0.235, 0.05, 1, 1.05, 0.9);
      p.eyes(0.021, 0.245, 0.075, 0.015);
      for (const s of [-1, 1]) {
        p.ball(0.008, 0xf4a0a0, s * 0.025, 0.223, 0.075, 1, 0.7, 0.5);
        p.tube([[s * 0.012, 0.265, 0.05], [s * 0.04, 0.33, 0.06], [s * 0.06, 0.36, 0.05]], 0.0045, 0x76b848, 4);
        for (const [y, k] of [[0.15, 1], [0.04, 0.3], [-0.06, -0.8]]) p.tube([[0, y, 0.055], [s * 0.09, y + 0.05 * k, 0.09], [s * 0.15, y + 0.13 * k - 0.02, 0.03], [s * 0.18, y + 0.17 * k - 0.03, 0]], 0.0075, 0x76b848, 8);
      }
      return p.done();
    },
  },
};
const made = new Map();
function def(id) {
  if (!made.has(id)) {
    const d = DEFS[id];
    made.set(id, { body: d.body(), ...(d.wing ? { wing: wingGeo(d.wing[1], d.wing[2]), tex: wingTex(d.wing[0]) } : {}) });
  }
  return made.get(id);
}

export function buildLampBug(id) {
  const d = DEFS[id];
  if (!d) return null;
  const s = def(id);
  const obj = new THREE.Group();
  const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 0.8, metalness: d.rough ? 0.2 : 0 })];
  obj.add(new THREE.Mesh(s.body, mats[0]));
  const wings = [];
  if (s.wing) {
    mats.push(new THREE.MeshStandardMaterial({ map: s.tex, side: THREE.DoubleSide, roughness: 0.9 }));
    for (const x of [-1, 1]) {
      const w = new THREE.Group();
      const m = new THREE.Mesh(s.wing, mats[1]);
      m.scale.x = x;
      w.position.z = 0.03;
      w.add(m);
      obj.add(w);
      wings.push({ w, x });
    }
  }
  obj.scale.setScalar(LAMP_SCALE);
  return { obj, mats, wings, eye: d.eye, glow: d.glow, gain: d.rough ? 5 : 2.6 }; // gain：照到時多亮（甲蟲顏色深，要更亮才看得到）
}
