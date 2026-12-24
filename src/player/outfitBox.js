import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 📦 紙箱機器人（作者 12/24 13:55 看模擬圖說可；4/1 開賣、4/4 兒童節；原始檔 docs/設計_4月紙箱機器人驚喜箱.js.txt）
 *   頭套（head，kind 'boxhead'）：電視窗露臉、耳朵從箱頂伸出來、兩根吸管天線
 *   身體（coat，kind 'boxbody'）：蠟筆儀表板，背後畫插座；手移到箱子外面（ProceduralFox）
 *   跳舞、拜拜，或旁邊有另一台機器人（fox.robotPal，scene/robotPals.js）→ 燈一起閃
 *   ⚡ 圖案一張、材質兩個，全部的人共用；每件只有 2 塊（本體＋會亮的燈）
 */
const F = Math.PI / 2;
export const HEAD_BOX = { w: 0.92, h: 0.66, d: 0.8, y: 0.045 };
export const BODY_BOX = { w: 0.76, h: 0.34, d: 0.74, y: 0.385 };
const AW = 768;
const AH = 512;
const REG = { hf: [0, 0, 320, 256], hs: [320, 0, 256, 208], bf: [0, 256, 320, 176], bs: [320, 208, 256, 144], bb: [320, 352, 256, 144], plain: [580, 4, 128, 128], white: [600, 160, 8, 8] };

/** 蠟筆線：同一條畫兩次、有點抖 */
function pen(c, col, lw, pts, close) {
  c.strokeStyle = col;
  for (const o of [0, 1.6]) {
    c.lineWidth = lw * (o ? 0.6 : 1);
    c.globalAlpha = o ? 0.6 : 0.95;
    c.beginPath();
    pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + Math.sin(i * 2.3) * 1.6 + o, y + Math.cos(i * 1.7) * 1.6 + o));
    if (close) c.closePath();
    c.stroke();
  }
  c.globalAlpha = 1;
}
function ring(c, col, lw, x, y, r, fill) {
  const p = Array.from({ length: 26 }, (_, i) => [x + Math.cos((i / 25) * 6.4) * r, y + Math.sin((i / 25) * 6.4) * r]);
  if (fill) {
    c.fillStyle = fill;
    c.beginPath();
    p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b));
    c.fill();
  }
  pen(c, col, lw, p);
}
const HEAD_LAMPS = [[128, 30, 8, '#c99a2a', '#efe0a8', 0xffe566], [160, 28, 12, '#3f9a6a', '#cfe6c2', 0x7cf79a], [192, 30, 8, '#c0405a', '#eebcc0', 0xff6a80]];
const BODY_LAMPS = [[216, 46, 14, '#c0405a', '#eebcc0', 0xff6a80], [254, 46, 14, '#c99a2a', '#efe0a8', 0xffe566], [292, 46, 14, '#3f9a6a', '#cfe6c2', 0x7cf79a]];
const DRAW = {
  hf(c) {
    pen(c, '#5a4230', 6, [[40, 58], [280, 58], [282, 232], [38, 232]], true);
    pen(c, '#d8503e', 7, [[62, 34], [96, 22]]);
    pen(c, '#d8503e', 7, [[224, 22], [258, 34]]);
    for (const [x, y, r, col, fill] of HEAD_LAMPS) ring(c, col, 5, x, y, r, fill);
  },
  hs(c) {
    for (const [x, y] of [[26, 26], [230, 26], [26, 182], [230, 182]]) ring(c, '#6a7f96', 5, x, y, 9, '#b9c7d4');
    pen(c, '#d8503e', 8, [[92, 60], [70, 108], [108, 104], [84, 158]]);
    ring(c, '#3f78b8', 6, 168, 106, 34);
    for (let i = 0; i < 3; i++) pen(c, '#3f78b8', 5, [[150, 92 + i * 14], [186, 92 + i * 14]]);
  },
  bf(c) {
    pen(c, '#5a4230', 6, [[22, 22], [176, 22], [178, 118], [20, 118]], true);
    ring(c, '#3f78b8', 6, 62, 70, 30, '#f3ead6');
    pen(c, '#d8503e', 6, [[62, 70], [80, 50]]);
    ['#7cc46a', '#f0c23c', '#f08a3c', '#d8503e'].forEach((k, i) => {
      c.fillStyle = k;
      c.fillRect(106 + i * 16, 98 - (i + 1) * 14, 11, (i + 1) * 14);
    });
    pen(c, '#5a4230', 3, [[104, 98], [168, 98]]);
    for (const [x, y, r, col, fill] of BODY_LAMPS) ring(c, col, 6, x, y, r, fill);
    pen(c, '#d8503e', 7, [[250, 128], [226, 104], [230, 86], [246, 86], [250, 96], [256, 86], [272, 86], [276, 104], [250, 128]]);
    c.fillStyle = '#5a4230';
    c.font = 'bold 26px sans-serif';
    c.fillText('BEEP', 62, 152);
  },
  bs(c) {
    for (const x of [24, 232]) ring(c, '#6a7f96', 5, x, 22, 8, '#b9c7d4');
    for (let i = 0; i < 3; i++) pen(c, '#6a7f96', 5, [[84, 92 + i * 14], [172, 92 + i * 14]]);
  },
  bb(c) {
    pen(c, '#5a4230', 6, [[80, 22], [176, 22], [176, 106], [80, 106]], true);
    for (const x of [108, 148]) ring(c, '#5a4230', 4, x, 56, 9, '#8a6a48');
    pen(c, '#5a4230', 5, [[120, 86], [136, 86]]);
  },
};
let S = null;
function shared() {
  if (S) return S;
  const cv = document.createElement('canvas');
  cv.width = AW;
  cv.height = AH;
  const c = cv.getContext('2d');
  c.fillStyle = '#cf9d63';
  c.fillRect(0, 0, AW, AH);
  for (let i = 0; i < AH; i += 5) {
    c.fillStyle = `rgba(120,78,36,${0.03 + ((i * 7) % 5) * 0.008})`;
    c.fillRect(0, i, AW, 2);
  }
  c.lineCap = c.lineJoin = 'round';
  for (const [k, f] of Object.entries(DRAW)) {
    const [x, y, w, h] = REG[k];
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    f(c);
    c.restore();
  }
  c.fillStyle = '#fff';
  c.fillRect(592, 152, 24, 24);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 2;
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.userData.shared = glow.userData.shared = true;
  return (S = { mat, glow, geo: {} });
}
/** 上色＋把 uv 對到圖上那一格（faces：一面一格，BoxGeometry 的順序 +x −x +y −y +z −z） */
function paint(geo, color, regs) {
  if (geo.index === null) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  const n = geo.attributes.position.count;
  const k = new THREE.Color(color);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) k.toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = geo.attributes.uv;
  if (uv && regs)
    for (let i = 0; i < n; i++) {
      const [x, y, w, h] = REG[Array.isArray(regs) ? regs[Math.floor(i / 4)] : regs];
      uv.setXY(i, (x + Math.min(1, Math.max(0, uv.getX(i))) * w) / AW, 1 - (y + (1 - Math.min(1, Math.max(0, uv.getY(i)))) * h) / AH);
    }
  return geo;
}
const box = (w, h, d, x, y, z, regs) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), 0xffffff, regs);
const solid = (geo, color) => paint(geo, color, 'white');
const tape = (w, h, x, y, z, rz) => solid(new THREE.BoxGeometry(w, h, 0.006).rotateZ(rz).translate(x, y, z), 0xeadcb4);
const merge = (L) => {
  const g = mergeGeometries(L);
  L.forEach((x) => x.dispose());
  return g;
};
/** 畫在正面的圓燈，亮的時候蓋一片發光的上去 */
const lamps = (list, [rw, rh], { w, h, d, y }) => list.map(([px, py, r, , , c]) => solid(new THREE.CircleGeometry((r / rw) * w * 1.05, 18).translate((px / rw - 0.5) * w, y + (0.5 - py / rh) * h, d / 2 + 0.014), c));
const ANT = [[-0.24, 0.22, 0xe85a4a], [0.24, -0.22, 0x4a90d8]];
const onAnt = (geo, x, rz, dy) => geo.translate(0, dy, 0).rotateZ(rz).translate(x, HEAD_BOX.y + HEAD_BOX.h / 2, 0.05);
const MAKE = {
  boxhead() {
    const { w, h, d, y } = HEAD_BOX;
    const T = 0.022;
    const P = 'plain';
    const L = [];
    for (const s of [-1, 1]) L.push(box(T, h, d, (s * w) / 2, y, 0, ['hs', 'hs', P, P, P, P]));
    L.push(box(w, h, T, 0, y, -d / 2, P), box(w + T, T, d + T, 0, y + h / 2, 0, P));
    // 前面：挖一個圓角洞露出臉
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -h / 2).lineTo(w / 2, -h / 2).lineTo(w / 2, h / 2).lineTo(-w / 2, h / 2).closePath();
    const o = new THREE.Path();
    const [a, t, b, r] = [0.35, 0.17, -0.27, 0.09];
    o.moveTo(-a + r, b).lineTo(a - r, b).quadraticCurveTo(a, b, a, b + r).lineTo(a, t - r).quadraticCurveTo(a, t, a - r, t).lineTo(-a + r, t).quadraticCurveTo(-a, t, -a, t - r).lineTo(-a, b + r).quadraticCurveTo(-a, b, -a + r, b);
    s.holes.push(o);
    const fg = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 5 });
    const uv = fg.attributes.uv;
    const ps = fg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / w + 0.5, ps.getY(i) / h + 0.5);
    fg.translate(0, y, d / 2 - T / 2);
    L.push(paint(fg, 0xffffff, 'hf'));
    for (const [x, rz, c] of ANT) {
      for (let i = 0; i < 7; i++) L.push(solid(onAnt(new THREE.CylinderGeometry(0.0135, 0.0135, 0.032, 8), x, rz, 0.02 + i * 0.032), i % 2 ? 0xffffff : c));
      L.push(solid(onAnt(new THREE.IcosahedronGeometry(0.045, 1), x, rz, 0.265), 0xc9d1da));
    }
    L.push(tape(0.2, 0.06, 0.33, y + 0.3, d / 2 + 0.016, 0.7), tape(0.16, 0.05, -0.37, y - 0.29, d / 2 + 0.016, 0.6));
    return [merge(L), merge([...lamps(HEAD_LAMPS, [320, 256], HEAD_BOX), ...ANT.map(([x, rz]) => solid(onAnt(new THREE.SphereGeometry(0.052, 12, 8), x, rz, 0.265), 0xffd45a))])];
  },
  boxbody() {
    const { w, h, d, y } = BODY_BOX;
    const L = [box(w, h, d, 0, y, 0, ['bs', 'bs', 'plain', 'plain', 'bf', 'bb'])];
    // 下面四片紙箱蓋往外翻
    for (const [x, z, ry, len] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, F, d], [-w / 2, 0, -F, d]]) L.push(paint(new THREE.BoxGeometry(len * 0.94, 0.012, 0.1).rotateX(0.3).translate(0, -0.012, 0.046).rotateY(ry).translate(x, y - h / 2, z), 0xf2e2cc, 'plain'));
    L.push(tape(0.17, 0.055, 0.29, y - 0.12, d / 2 + 0.005, -0.5));
    return [merge(L), merge(lamps(BODY_LAMPS, [320, 176], { ...BODY_BOX, d: d - 0.016 }))];
  },
};
export function buildBox(g, kind) {
  const s = shared();
  const [a, b] = (s.geo[kind] ??= MAKE[kind]());
  const body = new THREE.Mesh(a, s.mat);
  const lamp = new THREE.Mesh(b, s.glow);
  body.name = lamp.name = 'pass'; // 大家共用：不合併、換下來也不丟掉
  body.castShadow = true;
  lamp.visible = false;
  g.add(body, lamp);
  g.userData.lamp = lamp;
}
/** 每張畫面：該亮就一閃一閃（大家照同一個時鐘，站在一起會同步） */
export function boxTick(fox) {
  const h = fox.outfit?.head?.userData.lamp;
  const b = fox.outfit?.coat?.userData.lamp;
  if (!h && !b) return;
  const on = (fox.robotPal || fox.pose === 'dance' || fox.pose === 'pray') && Date.now() % 700 < 430;
  if (h) h.visible = on;
  if (b) b.visible = on;
}
