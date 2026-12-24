import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { makeRadialTexture } from '../scene/textures.js';
import { GlowLight } from '../scene/GlowLight.js';
import { rockGeo, poolR } from './onsenSite.js';
import { ONSEN_EGG, ONSEN_MILK } from '../game/onsen.js';
import { SALTS } from '../game/furnitureBath.js';
import { seasonLook, snowCap } from './onsenSeason.js';
import { t } from '../i18n/i18n.js';

/**
 * ♨️ 開幕以後的溫泉谷（作者 12/24 看模擬圖「超美爆」）：大門、湯屋、大池、花瓣小池、足湯、湯瀑、牛奶攤、櫻花、水豚老闆泡池子
 *   形狀參考 docs/設計_溫泉谷.js.txt
 *   ⚡ 不會動的合成一塊；發亮的一塊；字一張圖；熱氣、花瓣各畫一次（顯示卡自己算位置，手機不用每格算）
 *   第 3 批「泡湯」會用：POOLS（池子在哪裡、多大、水面多高）、回傳的 bigWater（換入浴劑顏色）
 */
export const POOLS = {
  big: { x: 2.5, z: -4.2, r: 3, sx: 1.32, y: 0.3 },
  small: { x: -2.5, z: 2, r: 1.15, sx: 1.25, y: 0.26 },
};
export const FOOT = { x: 6.3, z: 2.3, ry: -0.42 };
const MILK = ONSEN_MILK;
export const BOSS = { x: 1.2, z: -3.7, ry: -0.08 };
/** 泡湯的位子：{ x, z, h 坐多高, face 面向, out 起來站哪裡, kind } */
// 大家都朝前面坐，才看得到臉
export function soakSeats() {
  const out = [];
  const ring = (kind, p, angles, k, h) => {
    for (const a of angles) {
      const [x, z] = outline(p, a, k);
      const [ox, oz] = outline(p, a, 1 + 0.95 / p.r);
      out.push({ x, z, h, face: Math.atan2((p.x - x) * 0.55, 3), out: { x: ox, z: oz }, kind });
    }
  };
  ring('big', POOLS.big, [0.15, 0.72, 1.25, 1.75, 2.3, 2.9, 3.55, 4.05, 4.75, 5.55], 0.74, -0.13);
  ring('small', POOLS.small, [0.5, 2.6, 4.6], 0.52, -0.14);
  const c = Math.cos(FOOT.ry);
  const s = Math.sin(FOOT.ry);
  for (const q of [-1, 1]) for (const a of [-0.8, 0, 0.8]) {
    const at = (b) => ({ x: FOOT.x + c * a + s * q * b, z: FOOT.z - s * a + c * q * b });
    out.push({ ...at(0.74), h: 0.47, face: FOOT.ry + (q > 0 ? Math.PI : 0), out: at(1.45), kind: 'foot', pen: q > 0 ? 3 : 0 });
  }
  return out;
}
const HOUSE = { x: -5.5, z: -4.9, ry: 0.42, s: 1.12 };
const FALL = { x: 4.4, z: -7.85 };
/** 大池子的踏腳石在哪個方向 */
export const STEP = 4.35;
/** 🪵 開湯元老的名字木牌（入口左邊） */
export const NAMES = { x: -3.2, z: 6.5, ry: 0.42 };
const WOOD = 0xa9754a;
const WOODD = 0x7a5236;
const WOODL = 0xcf9f6c;
const ROCK = [0x8d9096, 0x7b7f87, 0xa3a5a8, 0x6f737c];
const WATER = 0x86d8d0;

const outline = (p, a, k = 1) => [p.x + Math.cos(a) * poolR(a, p.r) * p.sx * k, p.z - Math.sin(a) * poolR(a, p.r) * k];
function poolDisc(p) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const [x, z] = outline(p, (i / 40) * Math.PI * 2);
    s[i ? 'lineTo' : 'moveTo'](x, -z);
  }
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, p.y, 0);
}
/** 彎彎的屋頂 */
function gable(k, w, d, h, y, z, c, over = 0.35) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - over, 0);
  s.quadraticCurveTo(-w / 4, h * 0.35, 0, h);
  s.quadraticCurveTo(w / 4, h * 0.35, w / 2 + over, 0);
  s.lineTo(w / 2 + over - 0.12, -0.12);
  s.quadraticCurveTo(w / 4, h * 0.2, 0, h - 0.2);
  s.quadraticCurveTo(-w / 4, h * 0.2, -w / 2 - over + 0.12, -0.12);
  k.add(new THREE.ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: false, curveSegments: 5 }), c, 0, y, z - d / 2 - over);
  k.box(0.2, 0.18, d + over * 2 + 0.16, 0x2f3542, 0, y + h + 0.02, z);
}
const lathe = (k, x, y, z, s = 1) => {
  for (const q of [-0.22, 0.22]) k.cyl(0.1 * s, 0.1 * s, 0.05 * s, 0x3a2a22, x, y + q * s, z, { seg: 10 });
};

/** 全部的字畫在一張圖上（每塊牌子用圖的一角） */
function makeSigns() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const text = (s, cx, cy, size, maxW, color) => {
    let q = size;
    do x.font = `900 ${q}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
    while (x.measureText(s).width > maxW && (q -= 2) > 14);
    x.fillStyle = color;
    x.fillText(s, cx, cy);
  };
  text(t('迷霧溫泉谷'), 256, 72, 92, 490, '#5a2f18');
  text(t('湯上牛奶'), 256, 208, 88, 480, '#7a4a2a');
  text(t('溫泉蛋'), 256, 576, 96, 480, '#7a4a2a');
  // 暖簾三片：湯、♨、屋
  x.fillStyle = '#35568c';
  x.fillRect(0, 272, 480, 240);
  text('湯', 80, 392, 118, 150, '#fff');
  text('屋', 400, 392, 118, 150, '#fff');
  x.strokeStyle = '#fff';
  x.lineWidth = 11;
  x.lineCap = 'round';
  for (const k of [-32, 0, 32]) {
    x.beginPath();
    x.moveTo(240 + k, 416);
    x.bezierCurveTo(220 + k, 392, 260 + k, 372, 240 + k, 338);
    x.stroke();
  }
  x.beginPath();
  x.arc(240, 412, 54, 0.15, Math.PI - 0.15);
  x.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const pos = [];
  const uv = [];
  const idx = [];
  const o = new THREE.Object3D();
  const v = new THREE.Vector3();
  return {
    /** 在（x,y,z）貼一塊 w×h；圖上的位置 u0,v0,u1,v1（寬 0～512、高 0～640，上面是 0） */
    put(w, h, [px, py, pz], ry, [u0, v0, u1, v1]) {
      o.position.set(px, py, pz);
      o.rotation.set(0, ry, 0);
      o.updateMatrix();
      const n = pos.length / 3;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        v.set((a - 0.5) * w, (b - 0.5) * h, 0).applyMatrix4(o.matrix);
        pos.push(v.x, v.y, v.z);
        uv.push((a ? u1 : u0) / 512, 1 - (b ? v0 : v1) / 640);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9, side: THREE.DoubleSide }));
    },
  };
}

/** 熱氣、花瓣：一團點，位置讓顯示卡算（每一種只畫一次） */
function drift(list, map, kind, c = ['1.,1.,1.', '1.,1.,1.']) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((q) => q.p), 3));
  g.setAttribute('q', new THREE.Float32BufferAttribute(list.flatMap((q) => [q.k, q.s, q.h, q.o]), 4)); // 開始的時間點、大小、飄多高、多濃
  const u = { map: { value: map }, time: { value: 0 }, vh: { value: 800 } };
  const steam = kind === 'steam';
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 q; uniform float time, vh; varying float a; varying float r; varying vec3 c;
      void main(){ float p = fract(q.x + time * ${steam ? '.1' : '.06'}); vec3 w = position;
        ${steam
          ? 'w.y += p * q.z; w.x += sin(time * .45 + q.x * 40.) * .22 * p; a = sin(p * 3.1416) * q.w; r = 0.; c = vec3(1.); float s = q.y * (.6 + p);'
          : kind === 'fly'
            ? `w.y = 0.4 + q.w * 1.9 + sin(time * .5 + q.x * 40.) * .35; w.x += sin(time * .23 + q.x * 60.) * 1.3; w.z += cos(time * .19 + q.x * 30.) * 1.3; a = pow(max(0., sin(time * (.7 + q.w * .5) + q.x * 50.)), 2.); r = 0.; c = mix(vec3(${c[0]}), vec3(${c[1]}), q.w); float s = q.y * 1.5;`
            : `w.y -= p * q.z; w.x += sin(time * .7 + q.x * 60.) * .5 + p * 1.2; w.z += cos(time * .5 + q.x * 30.) * .4; a = min(1., (1. - p) * 6.) * min(1., p * 8.); r = time * 1.3 + q.x * 50.; c = mix(vec3(${c[0]}), vec3(${c[1]}), q.w); float s = q.y;`}
        vec4 v = modelViewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v;
        ${steam ? 'a *= smoothstep(1.2, 3.5, -v.z);' : ''}
        gl_PointSize = s * vh * projectionMatrix[1][1] * .5 / max(.3, -v.z); }`,
    fragmentShader: `uniform sampler2D map; varying float a; varying float r; varying vec3 c;
      void main(){ ${steam
        ? 'float o = texture2D(map, gl_PointCoord).a * a;'
        : kind === 'fly'
          ? 'float d = length(gl_PointCoord - .5); float o = a * (exp(-d * d * 90.) + .35 * exp(-d * d * 18.)) * step(d, .5);'
          : kind === 'snow'
            ? 'float o = a * .9 * (1. - smoothstep(.22, .46, length(gl_PointCoord - .5)));'
            : 'vec2 d = gl_PointCoord - .5; d = mat2(cos(r), -sin(r), sin(r), cos(r)) * d; d.y *= 1.5 + sin(r * 1.7) * .5; float o = a * (1. - smoothstep(.36, .46, length(d)));'}
        if (o < .01) discard; gl_FragColor = vec4(c, o);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 3;
  const size = new THREE.Vector2();
  p.onBeforeRender = (r) => {
    const rt = r.getRenderTarget();
    u.vh.value = rt ? rt.height : r.getDrawingBufferSize(size).y;
  };
  p.userData.tick = (time) => (u.time.value = time);
  return p;
}

function house(k, L, S) {
  const { x, z, ry, s } = HOUSE;
  const q = kit();
  const g = kit();
  q.box(5.2, 0.3, 3.6, 0x8b8f96, 0, 0.15, 0);
  q.box(4.8, 2.1, 3, 0xf3e6cf, 0, 1.35, 0);
  for (const a of [-2.4, -1.05, 1.05, 2.4]) for (const b of [-1.5, 1.5]) q.box(0.18, 2.2, 0.18, WOODD, a, 1.38, b);
  q.box(5, 0.16, 0.2, WOODD, 0, 2.4, 1.52);
  q.box(4.9, 0.5, 0.08, WOOD, 0, 0.55, 1.5);
  for (const a of [-1, 1]) {
    g.box(0.95, 0.85, 0.06, 0xffd48c, a * 1.73, 1.45, 1.52);
    for (let i = -1; i <= 1; i++) q.box(0.04, 0.88, 0.08, WOODD, a * 1.73 + i * 0.24, 1.45, 1.53);
    q.box(0.98, 0.04, 0.08, WOODD, a * 1.73, 1.45, 1.53);
    q.cyl(0.07, 0.08, 2.1, WOOD, a * 1.05, 1.05, 1.97, { seg: 9 });
    lathe(q, a * 1.32, 1.95, 2.15, 0.9);
    g.ball(0.18, 0xffd08a, a * 1.32, 1.95, 2.15, { s: [1, 1.2, 1] });
  }
  g.box(1.9, 1.75, 0.05, 0xffc277, 0, 1.18, 1.49);
  gable(q, 5, 3.2, 1.25, 2.45, 0, 0x46536b);
  gable(q, 2.1, 0.8, 0.62, 2.12, 1.55, 0x54637e, 0.22);
  q.cyl(0.02, 0.02, 2, WOODD, 0, 2.12, 2.02, { r: [0, 0, Math.PI / 2], seg: 6 });
  q.cyl(0.18, 0.2, 1.8, 0x6d7078, 1.7, 3.2, -0.6, { seg: 9 }); // 煙囪
  for (let i = 0; i < 3; i++) q.box(2.2 - i * 0.12, 0.12, 0.34, i % 2 ? 0x9a9da2 : 0x8b8f96, 0, 0.24 - i * 0.09, 1.95 + i * 0.3); // 台階
  const o = { s: [s, s, s], r: [0, ry, 0] };
  k.add(q.geo(), null, x, 0, z, o);
  L.add(g.geo(), null, x, 0, z, o);
  const at = (a, y, b) => [x + (Math.cos(ry) * a + Math.sin(ry) * b) * s, y * s, z + (-Math.sin(ry) * a + Math.cos(ry) * b) * s];
  for (let i = 0; i < 3; i++) S.put(0.6 * s, 0.9 * s, at((i - 1) * 0.62, 1.64, 2.02), ry, [i * 160, 272, i * 160 + 160, 512]);
  return at;
}
function milk(k, S) {
  const { x, z, ry } = MILK;
  const q = kit();
  q.box(1.7, 0.85, 0.8, WOODL, 0, 0.42, 0);
  q.box(1.85, 0.08, 0.95, WOOD, 0, 0.88, 0);
  for (const a of [-1, 1]) q.cyl(0.05, 0.05, 2.2, WOODD, a * 0.82, 1.1, -0.35, { seg: 8 });
  for (let i = 0; i < 7; i++) q.box(0.28, 0.04, 1.2, i % 2 ? 0xffffff : 0x7fb6d8, (i - 3) * 0.28, 2.15, 0.05, { r: [0.28, 0, 0] });
  const bottle = (a, c) => {
    q.cyl(0.085, 0.085, 0.22, c, a, 1.03, 0.12, { seg: 12 });
    q.cyl(0.05, 0.085, 0.08, c, a, 1.18, 0.12, { seg: 12 });
    q.cyl(0.055, 0.055, 0.03, 0x7fb6d8, a, 1.23, 0.12, { seg: 12 });
  };
  [0xfffdf5, 0xfffdf5, 0xfffdf5, 0xc08a5c, 0xc08a5c, 0xffc3d0].forEach((c, i) => bottle(-0.6 + i * 0.24, c));
  k.add(q.geo(), null, x, 0, z, { r: [0, ry, 0] });
  S.put(1.2, 0.36, [x + Math.sin(ry) * 0.41, 0.45, z + Math.cos(ry) * 0.41], ry, [0, 146, 512, 270]);
}
function footbath(k, w) {
  const { x, z, ry } = FOOT;
  const q = kit();
  q.box(2.6, 0.32, 1.2, 0x9a9da2, 0, 0.16, 0);
  for (const a of [-1, 1]) {
    q.box(2.6, 0.1, 0.42, WOODL, 0, 0.42, a * 0.72);
    for (const b of [-1.1, 1.1]) q.box(0.12, 0.38, 0.36, WOOD, b, 0.2, a * 0.76);
    for (const b of [-1.35, 1.35]) q.cyl(0.06, 0.06, 2, WOODD, b, 1, a * 0.85, { seg: 8 });
  }
  gable(q, 2.8, 1.9, 0.55, 2, 0, WOODD, 0.2);
  k.add(q.geo(), null, x, 0, z, { r: [0, ry, 0] });
  w.box(2.3, 0.03, 0.95, WATER, x, 0.34, z, { r: [0, ry, 0] });
}
function sakura(k, rnd, x, z, s, ry, leaf) {
  const q = kit();
  const tube = (p, r) => q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(...a))), 6, r, 6), 0x6b4a3c);
  tube([[0, 0, 0], [0.08, 0.8, 0], [-0.05, 1.6, 0.05], [0.1, 2.3, 0]], 0.17);
  tube([[0, 1.4, 0], [0.5, 2, 0.1], [1, 2.5, 0.1]], 0.08);
  tube([[0, 1.5, 0], [-0.5, 2.1, 0.1], [-0.9, 2.6, 0]], 0.08);
  [[0, 3, 0, 1.05], [1, 2.8, 0.1, 0.8], [-1, 2.9, 0, 0.85], [0.4, 2.6, 0.7, 0.7], [-0.45, 2.5, 0.65, 0.68], [0.5, 3.6, -0.1, 0.75], [-0.5, 3.55, 0.1, 0.72], [0, 2.7, -0.8, 0.8]].forEach(([a, b, c, r], i) =>
    q.add(rockGeo(rnd, r, 1), leaf[i % 3], a, b, c, { s: [1.15, 0.8, 1], r: [0, rnd() * 6, 0] }),
  );
  k.add(q.geo(), null, x, 0, z, { s: [s, s, s], r: [0, ry, 0] });
}
function rim(k, rnd, p, n, rs, gap) {
  for (let i = 0; i < n; i++) {
    if (gap && Math.abs((i / n) * Math.PI * 2 - gap) < 0.24) continue; // 踏腳石的地方留空
    const [x, z] = outline(p, (i / n) * Math.PI * 2, 1.04);
    k.add(rockGeo(rnd, rs * (0.8 + rnd() * 0.45), 1), ROCK[Math.floor(rnd() * 4)], x, 0.12, z, { s: [1 + rnd() * 0.3, 0.78, 1], r: [0, rnd() * 6, 0] });
  }
}
const SAKURA = [[-1.9, -7.9, 1.35, 0], [8.8, -1.5, 1.35, 1], [-9.3, -1.3, 1.25, 2], [0.9, -9.3, 1.4, 2.4], [-9.5, 4.4, 1.1, 3], [7.6, 6.2, 1.1, 4]];
const LAMPS = [[-3.6, -1.5], [7.4, -3.4], [-2.1, -1.9], [4.6, 0.2], [-1.5, 7.4], [1.5, 7.4]];


export function createOnsenValley(group, colliders, occluders, { lowFx = false } = {}) {
  const root = new THREE.Group();
  group.add(root);
  const look = seasonLook(); // ❄️🌸🌿🍁 這一季的樣子
  let sd = 38;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const k = kit(); // 不會動的
  const L = kit(); // 發亮的
  const w = kit(); // 小池子、足湯的水
  const S = makeSigns();
  const main = [k, L];

  // 後面的山壁、湯瀑兩邊的大石頭
  for (let i = 0; i < 15; i++) {
    const a = i / 14;
    k.add(rockGeo(rnd, 1.25 + rnd() * 0.6, 1), ROCK[i % 2 ? 1 : 3], -1.5 + a * 11, 0.9 + rnd() * 0.5, -9.7 + Math.abs(a - 0.45) * 2.6, { s: [1.15, 1.1, 1], r: [0, rnd() * 6, 0] });
  }
  for (const [x, y, z, r] of [[2.9, 1.5, -9, 1.25], [5.9, 1.4, -9, 1.3], [4.4, 2.2, -9.7, 1.7], [3, 2.9, -9.6, 0.85], [5.9, 2.9, -9.6, 0.9], [3.1, 0.4, -7.9, 0.55], [5.7, 0.4, -7.9, 0.6]]) k.add(rockGeo(rnd, r, 1), ROCK[Math.floor(rnd() * 4)], x, y, z, { r: [0, rnd() * 6, 0] });
  rim(k, rnd, POOLS.big, lowFx ? 26 : 32, 0.42, STEP);
  rim(k, rnd, POOLS.small, 16, 0.29);
  w.add(poolDisc(POOLS.small), 0xf2b6cc);
  const at = house(k, L, S);
  milk(k, S);
  footbath(k, w);
  for (const [x, z, s, ry] of SAKURA) sakura(k, rnd, x, z, s, ry, look.leaf);
  // 石板路：往湯屋、足湯、牛奶攤
  const path = (pts, n) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (let i = 0; i < n; i++) {
      const p = c.getPointAt(i / (n - 1));
      k.cyl(0.36, 0.4, 0.07, ROCK[i % 3], p.x + (rnd() - 0.5) * 0.16, 0.03, p.z, { seg: 7, s: [1.1, 1, 0.82], r: [0, rnd() * 3, 0] });
    }
  };
  path([[0, 4.1], [0.1, 1.6], [-1.5, -0.7], [-4.1, -1.7]], 10);
  path([[0.9, 3.5], [2.8, 2.6], [4.5, 2.5]], 5);
  path([[-4.4, -0.9], [-5.6, 0.5]], 3);
  for (const [i, a] of [[0, STEP], [1, STEP]]) {
    const [x, z] = outline(POOLS.big, a, 1.05 + i * 0.18);
    k.cyl(0.62, 0.68, 0.36 - i * 0.18, i ? 0x8d9096 : 0x9a9da2, x, 0.18 - i * 0.09, z, { seg: 8, s: [1.2, 1, 0.75] }); // 大池子的踏腳石
  }
  // 大門（自己一塊：走過去以後變淡，不會擋住鏡頭）
  const GK = kit();
  const GL = kit();
  const GS = makeSigns();
  const GZ = 5;
  for (const s of [-1, 1]) {
    GK.cyl(0.13, 0.16, 3.15, WOOD, s * 1.85, 1.57, GZ, { seg: 10 });
    lathe(GK, s * 1.5, 2.24, GZ, 0.95);
    GL.ball(0.19, 0xffd08a, s * 1.5, 2.24, GZ, { s: [1, 1.2, 1] });
    for (let i = 0; i < 8; i++) GK.cyl(0.07, 0.07, 1 + rnd() * 0.14, i % 4 ? 0xc9b36a : 0xb59d52, s * (2.3 + i * 0.27), 0.52, GZ + i * 0.05, { seg: 6 });
    GK.box(2.1, 0.07, 0.05, WOODD, s * 3.25, 0.72, GZ + 0.13);
  }
  GK.box(4.6, 0.18, 0.28, WOODD, 0, 3.18, GZ);
  GK.box(4, 0.13, 0.18, WOODD, 0, 2.68, GZ);
  GK.box(2.1, 0.62, 0.1, WOODL, 0, 2.66, GZ + 0.14);
  GS.put(1.95, 0.56, [0, 2.66, GZ + 0.2], 0, [0, 0, 512, 146]);
  // 🪵 名字木牌：字畫在自己的一張圖上（拿到名單才畫）
  {
    const c = Math.cos(NAMES.ry);
    const s = Math.sin(NAMES.ry);
    const at = (a, y, b) => [NAMES.x + c * a + s * b, y, NAMES.z - s * a + c * b];
    const r = [0, NAMES.ry, 0];
    for (const q of [-1, 1]) k.cyl(0.06, 0.07, 1.75, WOODD, ...at(q * 0.98, 0.87, -0.05), { seg: 8 });
    k.box(1.94, 1.16, 0.08, WOODL, ...at(0, 1.05, 0), { r });
    k.box(2.3, 0.09, 0.3, 0x46536b, 0, 1.74, 0.09, { r: [0.35, 0, 0], at: { p: [NAMES.x, 0, NAMES.z], r } });
    k.box(2.3, 0.09, 0.3, 0x46536b, 0, 1.74, -0.13, { r: [-0.35, 0, 0], at: { p: [NAMES.x, 0, NAMES.z], r } });
  }
  const nc = document.createElement('canvas');
  nc.width = 640;
  nc.height = 384;
  const nameT = new THREE.CanvasTexture(nc);
  nameT.colorSpace = THREE.SRGBColorSpace;
  nameT.anisotropy = 4;
  const nameBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.1), new THREE.MeshStandardMaterial({ map: nameT, transparent: true, roughness: 0.9 }));
  nameBoard.position.set(NAMES.x + Math.sin(NAMES.ry) * 0.046, 1.05, NAMES.z + Math.cos(NAMES.ry) * 0.046);
  nameBoard.rotation.y = NAMES.ry;
  root.add(nameBoard);
  /** r＝{ list, n, me }：自己的名字放第一個，其他輪流選 23 個（全部的按 E 看） */
  function setNames({ list = [], n = 0, me = -1 }) {
    const x = nc.getContext('2d');
    x.clearRect(0, 0, 640, 384);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const F = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    const put = (s, cx, cy, size, maxW, color, w = 700) => {
      let q = size;
      do x.font = `${w} ${q}px ${F}`;
      while (x.measureText(s).width > maxW && (q -= 1) > 9);
      x.fillStyle = color;
      x.fillText(s, cx, cy);
    };
    put(t('♨ 開湯元老 {n} 人', { n }), 320, 38, 40, 600, '#5a2f18', 900);
    const off = list.length > 24 ? Math.floor(Math.random() * list.length) : 0;
    const show = [];
    if (me >= 0 && list[me]) show.push(me);
    for (let i = 0; i < list.length && show.length < 24; i++) {
      const j = (off + i) % list.length;
      if (j !== me) show.push(j);
    }
    show.forEach((j, i) => put(list[j], 84 + (i % 4) * 157, 96 + Math.floor(i / 4) * 49, 25, 148, j === me ? '#c2532a' : '#7a4a2a', j === me ? 900 : 700));
    nameT.needsUpdate = true;
  }
  // 石燈籠
  for (const [x, z] of LAMPS) {
    const [k, L] = z > 7 ? [GK, GL] : main;
    k.box(0.36, 0.12, 0.36, 0x9a9da2, x, 0.06, z);
    k.cyl(0.09, 0.12, 0.6, 0x9a9da2, x, 0.42, z, { seg: 8 });
    L.box(0.28, 0.26, 0.28, 0xffd58a, x, 0.85, z);
    k.add(new THREE.ConeGeometry(0.32, 0.24, 4), 0x7b7f87, x, 1.1, z, { r: [0, Math.PI / 4, 0] });
  }
  // 🥚 溫泉蛋的竹籃（泡在大池子邊）＋小木牌
  const E = ONSEN_EGG;
  k.cyl(0.32, 0.25, 0.26, 0xb98a50, E.x, 0.36, E.z - 0.42, { seg: 16 });
  k.cyl(0.27, 0.27, 0.02, 0x8a6236, E.x, 0.49, E.z - 0.42, { seg: 16 });
  k.add(new THREE.TorusGeometry(0.3, 0.022, 6, 16, Math.PI), 0x8a6236, E.x, 0.48, E.z - 0.42);
  for (const [a, b, c] of [[-0.1, -0.05, 0xfff3e0], [0.11, -0.06, 0xe4eef0], [0, 0.1, 0xffd45c]]) k.ball(0.095, c, E.x + a, 0.55, E.z - 0.42 + b, { s: [1, 1.2, 1], seg: 10 });
  k.cyl(0.035, 0.04, 0.75, WOODD, E.x - 0.62, 0.37, E.z - 0.1, { seg: 7 });
  k.box(0.72, 0.3, 0.05, WOODL, E.x - 0.62, 0.78, E.z - 0.06);
  S.put(0.66, 0.17, [E.x - 0.62, 0.78, E.z - 0.03], 0, [0, 512, 512, 640]);
  // 竹管流水（小池子）、水面上的鴨鴨
  k.cyl(0.07, 0.07, 1.2, 0x9cb85a, -4.25, 0.6, 1.5, { seg: 9 });
  k.cyl(0.08, 0.08, 1.05, 0xb0c86a, -3.85, 1, 1.6, { r: [0, -0.2, Math.PI / 2 - 0.28], seg: 9 });
  w.cyl(0.035, 0.05, 0.62, 0xd8f6f2, -3.36, 0.56, 1.7, { seg: 7 });
  const D = kit();
  D.ball(0.15, 0xffd23c, 0, 0.08, 0, { s: [1, 0.75, 1.25] });
  D.ball(0.1, 0xffd23c, 0, 0.23, 0.1);
  D.ball(0.045, 0xff8a2a, 0, 0.22, 0.2, { s: [1.2, 0.5, 1], seg: 8 });
  for (const s of [-1, 1]) D.ball(0.014, 0x2a1a12, s * 0.05, 0.26, 0.18, { seg: 6, seg2: 5 });
  // 地上、水面的花瓣
  const petal = (x, y, z) => k.add(new THREE.CircleGeometry(0.06, 5), look.bits[Math.floor(rnd() * 3)], x, y, z, { r: [-Math.PI / 2, 0, rnd() * 6], s: [1, 0.7, 1] });
  if (look.bits) for (const [x, z, s] of SAKURA) for (let i = 0; i < 12; i++) petal(x + (rnd() - 0.5) * 4.4 * s, 0.025, z + (rnd() - 0.5) * 4 * s);
  for (let i = 0; i < (look.bits ? 26 : 0); i++) {
    const p = i < 16 ? POOLS.big : POOLS.small;
    const [x, z] = outline(p, rnd() * 6.28, Math.sqrt(rnd()) * 0.85);
    petal(x, p.y + 0.012, z);
  }

  const body = k.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  body.castShadow = body.receiveShadow = true;
  const lit = L.done(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const wm = (o) => new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, opacity: 0.86, ...o });
  const gate = [GK.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })), GL.done(new THREE.MeshBasicMaterial({ vertexColors: true })), GS.done()];
  gate[0].castShadow = gate[0].receiveShadow = true;
  if (look.snow) snowCap(body.geometry), snowCap(gate[0].geometry);
  root.add(...gate);
  let gateA = 1;
  const waters = w.done(wm({ vertexColors: true, emissive: 0x3a4a4a, emissiveIntensity: 0.5 }));
  const bigWater = new THREE.Mesh(poolDisc(POOLS.big), wm({ color: WATER, emissive: WATER, emissiveIntensity: 0.18 }));
  bigWater.receiveShadow = true;
  const duck = D.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  // 傍晚的天空：上面深藍、靠近樹的地方粉紫色（星星、月亮在它前面）
  const dg = new THREE.SphereGeometry(145, 24, 14);
  const dp = dg.attributes.position;
  const dc = new Float32Array(dp.count * 3);
  const [c0, c1, c2] = look.dome.map((c) => new THREE.Color(c));
  const cc = new THREE.Color();
  for (let i = 0; i < dp.count; i++) {
    const h = Math.max(0, dp.getY(i) / 145);
    if (h < 0.35) cc.lerpColors(c0, c1, h / 0.35);
    else cc.lerpColors(c1, c2, (h - 0.35) / 0.65);
    cc.toArray(dc, i * 3);
  }
  dg.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const dome = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  dome.frustumCulled = false;
  root.add(dome, body, lit, waters, bigWater, duck, S.done());

  // 湯瀑：一片往下流的水
  const fc = document.createElement('canvas');
  fc.width = 64;
  fc.height = 128;
  const fx = fc.getContext('2d');
  fx.fillStyle = 'rgba(200,240,236,.82)';
  fx.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 60; i++) {
    fx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`;
    const y = rnd() * 128;
    const h = 14 + rnd() * 40;
    const x = rnd() * 64;
    for (const q of [0, -128]) fx.fillRect(x, y + q, 1.5 + rnd() * 1.5, h);
  }
  const fallT = new THREE.CanvasTexture(fc);
  fallT.colorSpace = THREE.SRGBColorSpace;
  fallT.wrapT = THREE.RepeatWrapping;
  fallT.repeat.set(1, 1.2);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2, 4, 6), new THREE.MeshStandardMaterial({ map: fallT, emissive: 0x9fdcd6, emissiveIntensity: 0.22, transparent: true, roughness: 0.4, side: THREE.DoubleSide }));
  const fp = fall.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(((1.6 - fp.getY(i)) / 3.2) * 1.5) * 0.75 - Math.abs(fp.getX(i)) * 0.18);
  fall.geometry.computeVertexNormals();
  fall.position.set(FALL.x, 1.75, FALL.z);
  root.add(fall);

  // 水面的波紋（老闆旁邊、湯瀑底下）
  const ripM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 });
  const ripG = new THREE.RingGeometry(0.93, 1, 36).rotateX(-Math.PI / 2);
  const rips = [[BOSS.x, BOSS.z, 1.25, 0], [FALL.x - 0.1, -6.75, 0.8, 0.5]].map(([x, z, r, p]) => {
    const m = new THREE.Mesh(ripG, ripM.clone());
    m.position.set(x, POOLS.big.y + 0.01, z);
    m.userData = { r, p };
    root.add(m);
    return m;
  });
  ripM.dispose();

  // 熱氣、飄下來的花瓣
  const puff = makeRadialTexture([[0, 'rgba(255,255,255,0.6)'], [0.5, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']], 64);
  const st = [];
  const steamAt = (n, p, sx, sz, h, s, o) => {
    const m = Math.ceil(n * (lowFx ? 0.55 : 1));
    for (let i = 0; i < m; i++) st.push({ p: [p[0] + (rnd() - 0.5) * sx, p[1], p[2] + (rnd() - 0.5) * sz], k: (i + rnd()) / m, s: s * (0.8 + rnd() * 0.5), h, o });
  };
  steamAt(20, [POOLS.big.x, 0.35, POOLS.big.z], 6.4, 4.4, 2.6, 1.8, 0.8);
  steamAt(6, [POOLS.small.x, 0.3, POOLS.small.z], 1.9, 1.5, 1.6, 1, 0.75);
  steamAt(5, [FOOT.x, 0.4, FOOT.z], 1.9, 1, 1.3, 0.9, 0.65);
  steamAt(5, [FALL.x, 0.4, -7.2], 1.6, 0.6, 1.7, 1.5, 0.95);
  steamAt(4, at(1.7, 4.1, -0.6), 0.2, 0.2, 1.7, 0.9, 0.8);
  const steam = drift(st, puff, 'steam');
  const petals = drift(
    Array.from({ length: (lowFx ? 26 : 54) * (look.snow ? 3 : 1) }, () => ({ p: [(rnd() - 0.5) * 20, 4.6 + rnd() * 1.4, (rnd() - 0.5) * 18 - 0.5], k: rnd(), s: (look.fall === 'snow' ? 0.07 : 0.12) + rnd() * 0.06, h: 5.2, o: rnd() })),
    puff,
    look.fall,
    look.c,
  );
  root.add(steam, petals);

  const glows = [...LAMPS.map(([x, z]) => [x, 0.9, z, 1.9, 3.6]), [-1.5, 2.24, GZ + 0.1, 2.2, 4.4], [1.5, 2.24, GZ + 0.1, 2.2, 4.4], [...at(-1.32, 1.95, 2.25), 2.1, 4.4], [...at(1.32, 1.95, 2.25), 2.1, 4.4]].map(([x, y, z, i, d]) => {
    const g = new GlowLight(0xffb765, i, d);
    g.position.set(x, y, z);
    root.add(g);
    return g;
  });

  // ---- 走不過去的地方 ----
  const ring = (p, n, r) => {
    for (let i = 0; i < n; i++) {
      const [x, z] = outline(p, (i / n) * Math.PI * 2);
      colliders.push({ x, z, r });
    }
  };
  ring(POOLS.big, 26, 0.5);
  ring(POOLS.small, 11, 0.42);
  for (const [r, kx] of [[1.9, 0], [1.6, 1.8], [1.6, -1.8]]) colliders.push({ x: POOLS.big.x + kx, z: POOLS.big.z, r }); // 池子裡面：先不能走進去（第 3 批按「泡湯」才下水）
  colliders.push({ x: POOLS.small.x, z: POOLS.small.z, r: 1 });
  const row = (c, ry, w0, z0, n, r) => {
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i / (n - 1) - 0.5) * w0 : 0;
      colliders.push({ x: c.x + Math.cos(ry) * a + Math.sin(ry) * z0, z: c.z - Math.sin(ry) * a + Math.cos(ry) * z0, r });
    }
  };
  for (const z0 of [-1.4, 0, 1.3]) row(HOUSE, HOUSE.ry, 4.4, z0, 6, 0.72);
  row(FOOT, FOOT.ry, 1.9, 0, 4, 0.85);
  row(MILK, MILK.ry, 1.2, 0, 3, 0.5);
  for (const [x, z, s] of SAKURA) colliders.push({ x, z, r: 0.28 * s });
  for (const [x, z] of LAMPS) colliders.push({ x, z, r: 0.24 });
  row(NAMES, NAMES.ry, 1.9, 0, 5, 0.3);
  for (const s of [-1, 1]) for (const a of [1.85, 2.5, 3.2, 3.9]) colliders.push({ x: s * a, z: GZ, r: 0.34 });
  for (let i = 0; i < 9; i++) colliders.push({ x: -1.5 + i * 1.35, z: -9.3 + Math.abs(i / 8 - 0.45) * 2.6, r: 1.1 });
  // 鏡頭不要鑽進湯屋、山壁：看不見的方塊
  const box = kit();
  box.box(5.4, 3.4, 3.8, 0, HOUSE.x, 1.7, HOUSE.z, { r: [0, HOUSE.ry, 0] });
  box.box(11, 3.4, 1.4, 0, 4, 1.7, -9.6);
  const wall = box.done(new THREE.MeshBasicMaterial());
  wall.visible = false;
  root.add(wall);
  wall.updateMatrixWorld(true);
  occluders.push(wall);

  // 🧴 入浴劑：水慢慢換顏色
  const goal = new THREE.Color(WATER);
  const base = new THREE.Color(WATER);
  let saltUntil = 0;
  let boss = null;
  let dead = false;
  import('../scene/capybara.js')
    .then(({ buildCapybara }) => {
      if (dead) return;
      boss = buildCapybara({ hat: 'bath' });
      boss.root.scale.setScalar(0.95);
      boss.root.position.set(BOSS.x, -0.12, BOSS.z);
      boss.root.rotation.y = BOSS.ry;
      root.add(boss.root);
    })
    .catch((err) => console.warn('[溫泉谷] 水豚沒有載入', err));

  return {
    root,
    bigWater,
    setNames,
    cheer: () => boss?.cheer(),
    /** 伺服器送來的：現在的入浴劑 { k, ms } */
    set(v) {
      saltUntil = v.salt ? Date.now() + v.salt.ms : 0;
      if (v.salt) goal.set(SALTS[v.salt.k]?.water ?? WATER);
    },
    get salt() {
      return Date.now() < saltUntil;
    },
    update(dt, time, camera, me) {
      // 人已經走過大門、鏡頭還在門外 → 大門變淡
      const want = me && camera && me.z < GZ - 0.3 && camera.position.z > GZ - 1 ? 0.12 : 1;
      if (Math.abs(want - gateA) > 0.005) {
        gateA += (want - gateA) * Math.min(1, dt * 7);
        if (Math.abs(want - gateA) < 0.01) gateA = want;
        gate.forEach((m, i) => {
          m.material.transparent = i === 2 || gateA < 1;
          m.material.depthWrite = gateA === 1;
          m.material.opacity = gateA;
        });
        gate[0].castShadow = gateA > 0.5;
      }
      if (camera) dome.position.copy(camera.position);
      boss?.update(dt, time);
      steam.userData.tick(time);
      petals.userData.tick(time);
      fallT.offset.y = (time * 0.55) % 1;
      for (const m of rips) {
        const p = (time * 0.28 + m.userData.p) % 1;
        m.scale.setScalar(m.userData.r * (0.45 + p * 0.75));
        m.material.opacity = Math.sin(p * Math.PI) * 0.4;
      }
      duck.position.set(POOLS.small.x + 0.35 + Math.sin(time * 0.21) * 0.4, POOLS.small.y - 0.02 + Math.sin(time * 1.6) * 0.012, POOLS.small.z + Math.cos(time * 0.17) * 0.35);
      duck.rotation.y = time * 0.15;
      const c = bigWater.material.color;
      c.lerp(Date.now() < saltUntil ? goal : base, 1 - Math.exp(-1.2 * dt));
      bigWater.material.emissive.copy(c);
      bigWater.material.emissiveIntensity = 0.18 + Math.sin(time * 1.3) * 0.04;
      const f = 1 + Math.sin(time * 3.1) * 0.06;
      for (let i = 0; i < glows.length; i++) glows[i].intensity = (i < LAMPS.length ? 1.9 : 2.15) * f * (glows[i].position.z > GZ - 0.5 ? gateA : 1);
    },
    dispose() {
      dead = true;
      boss?.dispose();
      root.removeFromParent();
      root.traverse((o) => {
        if (o.isMesh || o.isPoints) o.geometry.dispose(), o.material.map?.dispose(), o.material.dispose();
        else if (o.isSprite) o.material.dispose();
      });
      puff.dispose();
    },
  };
}
