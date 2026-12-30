import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SPIDER_DEFS, furNoise } from './spiderModels.js';

/**
 * 🔦🦋 全部 24 種蟲的模型（🕷️ 3 種蜘蛛的形狀在 spiderModels.js）（前 7 種照蟲、後 14 種捕蟲網；作者 12/24 看過模擬圖，「縮一半 可」）
 *   每一種只做一次、共用；整隻合成一塊（顏色寫在頂點裡），蛾另外多兩片會拍的翅膀 → 一隻 1～3 塊
 *   頭朝上（+y）、背朝外（+z），趴在樹幹上
 *   buildLampBug(id) → { obj, mats, wings, eye: [x, y, z], glow }；用完 mats 自己 dispose，形狀和貼圖共用不用清
 */
export const LAMP_SCALE = 0.45;
const SPH = new THREE.SphereGeometry(1, 12, 8);

/** 收集零件 → 合成一塊有顏色的形狀 */
export function parts() {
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
    /** 已經有自己顏色（頂點）的形狀 */
    own: (geo) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.deleteAttribute('uv');
      list.push(g);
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

/** 螢火蟲：甲蟲身體瘦一點＋會發光的尾巴 */
function fly(wing, chest, tail) {
  const p = parts();
  beetle(p, { wing, chest, leg: 0x3a3030 });
  frontLegs(p, 0x3a3030);
  p.ball(0.062, tail, 0, -0.165, 0.028, 1.15, 0.85, 0.75);
  for (const s of [-1, 1]) p.tube([[s * 0.025, 0.19, 0.05], [s * 0.06, 0.25, 0.06], [s * 0.1, 0.27, 0.06]], 0.006, 0x3a3030, 4);
  return p.done();
}
/** 會跳的（蚱蜢、蟋蟀、紡織娘）：長身體＋折起來的大後腿＋觸角 */
function hopper({ body, wing, leg, ant, leaf, tail, fat = 1 }) {
  const p = parts();
  p.ball(0.06, body, 0, -0.04, 0.045, fat, 2.6, 0.95);
  p.ball(0.062, body, 0, 0.12, 0.05, 1.08 * fat, 0.9, 1);
  p.ball(0.056, body, 0, 0.195, 0.05, 1.08 * fat, 0.95, 0.95);
  p.eyes(0.034 * fat, 0.215, 0.085, 0.019);
  for (const s of [-1, 1]) {
    if (leaf) p.ball(0.085, wing, s * 0.035, -0.08, 0.075, 0.62, 2.1, 0.3, s * 0.1); // 紡織娘：翅膀像一片葉子
    else p.ball(0.05, wing, s * 0.025, -0.07, 0.075, 0.7, 2.5, 0.45, s * 0.04);
    p.tube([[s * 0.05, -0.03, 0.045], [s * 0.13, 0.06, 0.1], [s * 0.165, 0.1, 0.11]], 0.021, leg, 6); // 大腿
    p.tube([[s * 0.165, 0.1, 0.11], [s * 0.175, -0.06, 0.05], [s * 0.185, -0.2, 0]], 0.01, leg, 6);
    p.tube([[s * 0.05, 0.1, 0.03], [s * 0.12, 0.13, 0.05], [s * 0.15, 0.17, 0]], 0.009, leg, 4);
    p.tube([[s * 0.05, 0.04, 0.03], [s * 0.115, 0.03, 0.05], [s * 0.145, -0.01, 0]], 0.009, leg, 4);
    p.tube([[s * 0.02, 0.24, 0.06], [s * (0.04 + ant * 0.25), 0.25 + ant * 0.5, 0.09], [s * (0.04 + ant * 0.8), 0.25 + ant * 0.75, 0.07]], 0.005, leg, 8);
    p.ball(0.011, 0xff9a9a, s * 0.045 * fat, 0.185, 0.085, 1, 0.65, 0.5);
    if (tail) p.tube([[s * 0.02, -0.18, 0.04], [s * 0.05, -0.26, 0.03]], 0.006, leg, 2);
  }
  return p.done();
}
const BEE_UP = [[0.08, 0.1, 0.2, 0.2, 0.27, 0.16], [0.32, 0.1, 0.26, 0.02, 0.18, 0], [0.1, -0.02, 0.05, -0.01, 0, 0]];
const BEE_LOW = [[0.06, 0, 0.15, 0, 0.19, -0.05], [0.2, -0.11, 0.12, -0.12, 0.07, -0.07], [0.03, -0.04, 0.01, -0.02, 0, 0]];
function beeWing(x) {
  x.fillStyle = '#eef8ff';
  x.fillRect(0, 0, 512, 512);
  LINE(x, 95, '#b8d4e4', 4);
  LINE(x, 180, '#b8d4e4', 4);
}
function morphoWing(x) {
  const g = x.createRadialGradient(0, 256, 20, 0, 256, 480);
  [[0, '#2a5ad0'], [0.35, '#3a9aff'], [0.62, '#5ac8ff'], [0.78, '#2a5ad8'], [0.86, '#1c1c3a'], [1, '#141428']].forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#ffffff';
  for (const [cx, cy, r] of [[430, 95, 11], [440, 130, 8], [405, 70, 8], [300, 390, 8], [265, 425, 8], [225, 450, 7]]) x.beginPath(), x.arc(cx, cy, r, 0, 7), x.fill();
}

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
  // ---- 🦋 12/24 作者「蟲類圖鑑可以完整，包含捕蟲網的」：另外 14 種 ----
  firefly: { rough: 0.45, eye: [0.034, 0.172, 0.085], glow: [0, -0.185, 0.05], body: () => fly(0x4a3c3a, 0xf08a5a, 0xe4ff8a) },
  winter_firefly: { rough: 0.45, eye: [0.034, 0.172, 0.085], glow: [0, -0.185, 0.05], body: () => fly(0x6a8ab0, 0xe6f4ff, 0xb8f0ff) },
  ladybug: {
    rough: 0.35,
    eye: [0.045, 0.135, 0.09],
    body: () => {
      const p = parts();
      for (const s of [-1, 1]) {
        p.ball(0.13, 0xe0402f, s * 0.012, -0.03, 0.03, 0.95, 1.05, 0.85, s * 0.05);
        for (const [x, y, z] of [[0.055, 0.05, 0.118], [0.085, -0.045, 0.098], [0.045, -0.11, 0.1]]) p.ball(0.024, 0x2a1c1c, s * x, y, z, 1, 1, 0.45);
        for (let i = 0; i < 3; i++) p.tube([[s * 0.1, 0.05 - i * 0.07, 0.01], [s * 0.155, 0.065 - i * 0.08, 0.02], [s * 0.175, 0.04 - i * 0.085, 0]], 0.01, 0x2a1c1c, 3);
        p.ball(0.02, 0xfff4e0, s * 0.055, 0.1, 0.075, 1.1, 0.8, 0.6);
        p.tube([[s * 0.02, 0.17, 0.06], [s * 0.05, 0.21, 0.07]], 0.006, 0x2a1c1c, 2);
        p.ball(0.011, 0x2a1c1c, s * 0.053, 0.215, 0.07);
      }
      p.geo(new THREE.BoxGeometry(0.007, 0.2, 0.01), 0x2a1c1c, 0, -0.04, 0.138);
      p.ball(0.07, 0x2a1c1c, 0, 0.11, 0.035, 1.15, 0.85, 0.85);
      p.eyes(0.036, 0.14, 0.082, 0.021);
      return p.done();
    },
  },
  scarab: {
    rough: 0.25,
    eye: [0.034, 0.172, 0.085],
    body: () => {
      const p = parts();
      beetle(p, { wing: 0x3aa868, chest: 0x2f9a5a, leg: 0x2a5a3a });
      frontLegs(p, 0x2a5a3a);
      for (const s of [-1, 1]) p.ball(0.045, 0x8ae0a0, s * 0.05, -0.02, 0.078, 0.35, 1.2, 0.3, s * 0.1), p.tube([[s * 0.035, 0.19, 0.04], [s * 0.07, 0.22, 0.05]], 0.006, 0x7a5a2a, 2), p.ball(0.014, 0xe8a850, s * 0.075, 0.225, 0.05, 1.3, 0.8, 0.6);
      return p.done();
    },
  },
  jewel_beetle: {
    rough: 0.2,
    eye: [0.032, 0.172, 0.085],
    body: () => {
      const p = parts();
      const leg = 0x1f6a5a;
      for (const s of [-1, 1]) {
        p.ball(0.085, 0x28c8a0, s * 0.033, -0.07, 0.03, 0.72, 2.0, 0.65, s * 0.04);
        p.ball(0.06, 0xf0604a, s * 0.036, -0.07, 0.07, 0.22, 2.35, 0.32, s * 0.04); // 紅色直條
        p.ball(0.06, 0xf2d24a, s * 0.058, -0.07, 0.06, 0.13, 2.2, 0.32, s * 0.05); // 金色直條
        p.tube([[s * 0.06, 0.0, 0.02], [s * 0.13, 0.0, 0.05], [s * 0.165, -0.05, 0]], 0.009, leg, 4);
        p.tube([[s * 0.05, -0.1, 0.02], [s * 0.12, -0.13, 0.05], [s * 0.15, -0.2, 0]], 0.009, leg, 4);
        p.tube([[s * 0.06, 0.09, 0.02], [s * 0.13, 0.12, 0.05], [s * 0.155, 0.18, 0]], 0.009, leg, 4);
        p.tube([[s * 0.02, 0.19, 0.05], [s * 0.05, 0.25, 0.06]], 0.005, leg, 2);
      }
      p.ball(0.075, 0x3a8af0, 0, 0.1, 0.035, 1.05, 0.7, 0.7);
      p.ball(0.05, 0x8a5ae8, 0, 0.16, 0.035, 1.05, 0.75, 0.8);
      p.eyes(0.032, 0.172, 0.07, 0.017);
      return p.done();
    },
  },
  reindeer_beetle: {
    rough: 0.4,
    eye: [0.034, 0.172, 0.085],
    body: () => {
      const p = parts();
      beetle(p, { wing: 0xa86a42, chest: 0x8a5232, leg: 0x6a3e26 });
      frontLegs(p, 0x6a3e26);
      for (const s of [-1, 1]) {
        p.tube([[s * 0.025, 0.19, 0.045], [s * 0.07, 0.27, 0.05], [s * 0.1, 0.36, 0.05]], 0.011, 0xe0b888, 6); // 小馴鹿角
        p.tube([[s * 0.055, 0.245, 0.05], [s * 0.115, 0.265, 0.05]], 0.009, 0xe0b888, 2);
        p.tube([[s * 0.082, 0.3, 0.05], [s * 0.04, 0.345, 0.05]], 0.009, 0xe0b888, 2);
        for (let i = 0; i < 3; i++) p.ball(0.012, 0xfff0dc, s * (0.035 + (i % 2) * 0.035), 0.0 - i * 0.055, 0.09 - (i % 2) * 0.008, 1, 1, 0.5);
      }
      p.ball(0.017, 0xe8403a, 0, 0.165, 0.088); // 紅鼻子
      return p.done();
    },
  },
  honeybee: {
    eye: [0.04, 0.17, 0.09],
    wing: [beeWing, BEE_UP, BEE_LOW],
    body: () => {
      const p = parts();
      for (let i = 0; i < 6; i++) p.ball([0.062, 0.082, 0.088, 0.08, 0.06, 0.034][i], i % 2 ? 0x5a3a24 : 0xffc83a, 0, 0.01 - i * 0.038, 0.045, 1, 0.5, 0.95);
      p.ball(0.072, 0xffd868, 0, 0.075, 0.045, 1.05, 0.85, 0.95);
      p.ball(0.06, 0x6a4a30, 0, 0.155, 0.045, 1.1, 0.9, 0.9);
      p.eyes(0.038, 0.17, 0.085, 0.02);
      for (const s of [-1, 1]) {
        p.ball(0.012, 0xff9a9a, s * 0.05, 0.142, 0.088, 1, 0.65, 0.5);
        p.tube([[s * 0.02, 0.2, 0.06], [s * 0.05, 0.25, 0.08]], 0.006, 0x5a3a24, 2);
        p.ball(0.012, 0x5a3a24, s * 0.052, 0.255, 0.081);
        for (let i = 0; i < 2; i++) p.tube([[s * 0.06, 0.05 - i * 0.08, 0.02], [s * 0.12, 0.04 - i * 0.1, 0.01]], 0.008, 0x5a3a24, 2);
      }
      return p.done();
    },
  },
  blue_morpho: { body: mothBody(0x3a3448, 0x5a5470, 0x3a3448), wing: [morphoWing, UP, LOW], eye: [0.026, 0.112, 0.1] },
  grasshopper: { eye: [0.034, 0.215, 0.085], body: () => hopper({ body: 0x9ad85a, wing: 0x7cbc42, leg: 0x6aa83a, ant: 0.1 }) },
  cricket: { rough: 0.5, eye: [0.034, 0.215, 0.085], body: () => hopper({ body: 0x8a5a38, wing: 0x6a4228, leg: 0x5a3820, ant: 0.2, tail: true, fat: 1.15 }) },
  katydid: { eye: [0.034, 0.215, 0.085], body: () => hopper({ body: 0x8ad070, wing: 0x5fae58, leg: 0x4f9a4c, ant: 0.3, leaf: true }) },
  mantis: {
    eye: [0.045, 0.275, 0.09],
    body: () => {
      const p = parts();
      const g = 0x8cd460;
      const d = 0x68b048;
      p.ball(0.06, g, 0, -0.12, 0.05, 0.85, 2.3, 0.7);
      for (const s of [-1, 1]) {
        p.ball(0.05, d, s * 0.028, -0.12, 0.075, 0.62, 2.7, 0.35, s * 0.05); // 翅膀
        p.tube([[s * 0.02, 0.17, 0.06], [s * 0.1, 0.13, 0.11], [s * 0.13, 0.22, 0.13]], 0.016, g, 6); // 鐮刀前腳
        p.tube([[s * 0.13, 0.22, 0.13], [s * 0.095, 0.2, 0.14], [s * 0.07, 0.13, 0.14]], 0.012, d, 5);
        for (let i = 0; i < 2; i++) p.tube([[s * 0.03, 0.01 - i * 0.07, 0.04], [s * 0.13, 0.04 - i * 0.12, 0.08], [s * 0.18, -0.04 - i * 0.14, 0]], 0.008, d, 6);
        p.tube([[s * 0.02, 0.3, 0.06], [s * 0.06, 0.36, 0.07], [s * 0.1, 0.38, 0.06]], 0.0045, d, 4);
        p.ball(0.01, 0xff9a9a, s * 0.042, 0.245, 0.09, 1, 0.65, 0.5);
      }
      p.tube([[0, -0.02, 0.05], [0, 0.1, 0.06], [0, 0.22, 0.055]], 0.028, g, 6);
      p.ball(0.058, g, 0, 0.262, 0.05, 1.15, 0.78, 0.8);
      p.eyes(0.045, 0.278, 0.08, 0.02);
      return p.done();
    },
  },
  stick_insect: {
    eye: [0.021, 0.3, 0.08],
    body: () => {
      const p = parts();
      const b = 0xa08050;
      const d = 0x7c6038;
      p.tube([[0, 0.27, 0.045], [0.008, 0.1, 0.06], [-0.006, -0.1, 0.055], [0.012, -0.34, 0.03]], 0.0165, b, 14);
      for (const y of [0.2, 0.11, 0.02, -0.07, -0.16, -0.25]) p.ball(0.02, d, 0.002, y, 0.053 - Math.abs(y) * 0.04, 1, 0.42, 1);
      p.ball(0.032, b, 0, 0.3, 0.045, 1, 1.05, 0.9);
      p.eyes(0.02, 0.308, 0.068, 0.0135);
      p.ball(0.03, 0x7ab850, 0.03, -0.02, 0.075, 1.2, 0.6, 0.2, 0.5); // 背上一片小葉子，假裝是樹枝
      for (const s of [-1, 1]) {
        p.tube([[s * 0.01, 0.33, 0.045], [s * 0.035, 0.42, 0.055], [s * 0.04, 0.47, 0.05]], 0.0045, d, 4);
        for (const [y, k] of [[0.2, 1], [0.06, 0.2], [-0.07, -0.9]]) p.tube([[0, y, 0.05], [s * 0.1, y + 0.06 * k, 0.085], [s * 0.17, y + 0.16 * k - 0.02, 0.03], [s * 0.205, y + 0.21 * k - 0.03, 0]], 0.0075, d, 8);
      }
      return p.done();
    },
  },
  snail: {
    eye: [0.03, 0.24, 0.1],
    yaw: 2.35, // 趴著拍側面
    body: () => {
      const p = parts();
      const b = 0xf0d2a4;
      p.ball(0.06, b, 0, -0.02, 0.035, 0.85, 3.1, 0.55);
      p.tube([[0, 0.1, 0.045], [0, 0.17, 0.075], [0, 0.2, 0.11]], 0.045, b, 6);
      p.ball(0.052, b, 0, 0.205, 0.12, 1, 0.95, 0.95);
      for (const s of [-1, 1]) {
        p.tube([[s * 0.02, 0.215, 0.155], [s * 0.032, 0.235, 0.215]], 0.009, b, 2);
        p.ball(0.021, 0x15100c, s * 0.033, 0.238, 0.228);
        p.ball(0.007, 0xffffff, s * 0.038, 0.252, 0.24);
        p.ball(0.011, 0xff9a9a, s * 0.04, 0.236, 0.115, 0.5, 0.8, 0.7);
      }
      // 殼：一圈一圈往裡捲，兩邊都看得到
      p.ball(0.125, 0xb47c4c, 0, -0.03, 0.15, 0.62, 1, 1);
      for (const s of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 22; i++) {
          const a = i * 0.62;
          const r = 0.108 * (1 - i / 25);
          pts.push([s * (0.045 + (1 - r / 0.108) * 0.042), -0.03 + Math.cos(a) * r, 0.15 + Math.sin(a) * r]);
        }
        p.tube(pts, 0.014, 0xe8c08a, 40);
      }
      return p.done();
    },
  },
};
for (const [id, d] of Object.entries(SPIDER_DEFS)) DEFS[id] = { ...d, body: () => d.make(parts()) }; // 🕷️ 2/22
/** ✨ 異色蟲：甲蟲變金色、蛾和蝴蝶變櫻花粉、其他變冰藍（眼睛、腮紅不變）；抓到那種才做 */
const RAMP = { gold: ['#a8701c', '#ffd24a', '#fff4c0'], pink: ['#c0508a', '#ff9ac8', '#fff0f8'], ice: ['#3a78c8', '#8ad8ff', '#f0fcff'] };
const rampOf = (id) => DEFS[id].ramp ?? (DEFS[id].wing ? 'pink' : DEFS[id].rough ? 'gold' : 'ice');
const lum = (r, g, b) => Math.sqrt(0.3 * r + 0.59 * g + 0.11 * b);
function tint(id) {
  const [a, m, b] = RAMP[rampOf(id)].map((c) => new THREE.Color(c));
  const out = new THREE.Color();
  return (l) => (l < 0.6 ? out.copy(a).lerp(m, l / 0.6) : out.copy(m).lerp(b, (l - 0.6) / 0.4));
}
const KEEP = [0x15100c, 0xffffff, 0xff9a9a, 0xf6b8a8].map((c) => new THREE.Color(c));
function shinyOf(id) {
  const o = def(id);
  const f = tint(id);
  const dye = (geo) => {
    const out = geo.clone();
    const c = out.attributes.color;
    for (let i = 0; i < c.count; i++) {
      const [r, g, b] = [c.getX(i), c.getY(i), c.getZ(i)];
      if (KEEP.some((k) => Math.abs(k.r - r) + Math.abs(k.g - g) + Math.abs(k.b - b) < 0.02)) continue;
      const t = f(Math.min(1, lum(r, g, b) * 1.15));
      c.setXYZ(i, t.r, t.g, t.b);
    }
    return out;
  };
  const body = dye(o.body);
  if (!o.wing) return { body, ...(o.fur ? { fur: dye(o.fur) } : {}) };
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.drawImage(o.tex.image, 0, 0);
  const d = x.getImageData(0, 0, 256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const t = f((d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255);
    t.convertLinearToSRGB();
    (d.data[i] = t.r * 255), (d.data[i + 1] = t.g * 255), (d.data[i + 2] = t.b * 255);
  }
  x.putImageData(d, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { body, wing: o.wing, tex };
}
const made = new Map();
function def(id, sh = 0) {
  if (sh) {
    if (!made.has(`${id}~`)) made.set(`${id}~`, shinyOf(id));
    return made.get(`${id}~`);
  }
  if (!made.has(id)) {
    const d = DEFS[id];
    made.set(id, { body: d.body(), ...(d.fur ? { fur: d.fur() } : {}), ...(d.wing ? { wing: wingGeo(d.wing[1], d.wing[2]), tex: wingTex(d.wing[0]) } : {}) });
  }
  return made.get(id);
}

export const BUG_MODELS = Object.keys(DEFS);
export const bugYaw = (id) => DEFS[id]?.yaw ?? 0.2;
export function buildLampBug(id, sh = 0) {
  const d = DEFS[id];
  if (!d) return null;
  const s = def(id, sh);
  const obj = new THREE.Group();
  const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.rough ?? 0.8, metalness: d.rough ? 0.2 : 0 })];
  const shared = (m) => ((m.userData.shared = true), m); // 形狀大家共用：別人離開時不要清掉
  obj.add(shared(new THREE.Mesh(s.body, mats[0])));
  if (s.fur) {
    // 🧸 絨毛（小跳蛛）
    mats.push(new THREE.MeshStandardMaterial({ vertexColors: true, alphaMap: furNoise(), alphaTest: 0.5, roughness: 1 }));
    obj.add(shared(new THREE.Mesh(s.fur, mats[1])));
  }
  const wings = [];
  if (s.wing) {
    mats.push(new THREE.MeshStandardMaterial({ map: s.tex, side: THREE.DoubleSide, roughness: 0.9 }));
    for (const x of [-1, 1]) {
      const w = new THREE.Group();
      const m = shared(new THREE.Mesh(s.wing, mats[1]));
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
