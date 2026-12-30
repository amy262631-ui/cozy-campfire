import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';
import { Kit } from '../rooms/kit.js';
import { createBits } from './outfitBits.js';

/**
 * 🍓 2 月月票草莓蛋糕造型的小特效（作者 12/29 20:09「草莓蛋糕洋裝 需要效果嗎」、20:10「可」）
 *   草莓蛋糕洋裝 💕 比愛心：轉兩圈，裙邊飛出小草莓＋奶油小花（顏色跟著衣服）
 *   草莓吊帶褲 🧺 採集（採、抓、挖、撬）：每次都從口袋蹦出一顆草莓，彈兩下（作者 12/30 19:17：連續採也要看得到）
 *   坐著吃東西：頭上冒 🍰（每次坐下只冒一次）
 *   兩個穿草莓的一起比愛心：中間冒出一個插蠟燭的小蛋糕
 */
const TAU = Math.PI * 2;
const PAIR = 3.2; // 幾公尺內、4 秒內兩個人都比愛心
const TWIRL = 1.7; // 轉兩圈幾秒
const GATHER = new Set(['pick', 'catch', 'rake', 'shuck']);
const SEAT = new Set(['sofa', 'eat', 'sit', 'roast', 'swing']);
/** 不受光的顏色先畫好明暗，晚上也看得清楚 */
export function shade(k) {
  const g = mergeGeometries(k.solid);
  const [n, c] = [g.attributes.normal, g.attributes.color];
  for (let i = 0; i < n.count; i++) {
    const v = 0.8 + 0.2 * n.getY(i) + 0.08 * n.getZ(i);
    c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v);
  }
  return g;
}
function berryKit() {
  const k = new Kit().lathe(0xea3f50, [[0, -1.2], [0.36, -1.06], [0.76, -0.5], [0.94, 0.1], [0.88, 0.5], [0.55, 0.78], [0, 0.84]], [0, 0, 0], undefined, 10);
  for (let i = 0; i < 9; i++) {
    const [a, y] = [i * 2.4, 0.45 - i * 0.15];
    const r = y > -0.1 ? 0.93 : 0.93 + (y + 0.1) * 0.5;
    k.add(new THREE.OctahedronGeometry(0.09, 0), 0xffe6a0, [Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.24, 0.85, 4), 0x6fae4e, [Math.cos((i / 5) * TAU) * 0.4, 0.86, Math.sin((i / 5) * TAU) * 0.4], [0, -(i / 5) * TAU, -1.25], [1, 1, 0.5]);
  return k;
}
function shapes() {
  const f = new THREE.Shape(); // 奶油小花：五瓣
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU;
    const r = 0.85 + 0.15 * Math.cos(a * 5);
    f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return {
    berry: { geo: shade(berryKit()), vc: true, fall: 1.5, slow: -0.9, sway: 0.03, spin: 0.6 },
    hop: { geo: shade(berryKit()), vc: true, fall: 5.5, slow: -4, drag: 0.7, sway: 0, bounce: 0.55, spin: 0.35 },
    cream: { geo: new THREE.ShapeGeometry(f, 1) },
  };
}
function cakeMesh(o) {
  const k = new Kit();
  const y = [0, 0.05, 0.1];
  for (const h of y) k.cyl(h === 0.05 ? 0xffb9c8 : 0xf6d795, [0.15, 0.15, 0.05, 26], [0, h + 0.025, 0]);
  k.cyl(o.c1, [0.156, 0.158, 0.03, 26], [0, 0.165, 0]);
  for (let i = 0; i < 9; i++) k.ball(o.c1, 0.026, [Math.cos((i / 9) * TAU) * 0.146, 0.148 - (i % 3) * 0.012, Math.sin((i / 9) * TAU) * 0.146], [1, 1.5, 0.8]);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [Math.cos((i / 6) * TAU) * 0.108, Math.sin((i / 6) * TAU) * 0.108];
    k.ball(0xfffaf0, 0.034, [x, 0.188, z], [1, 0.7, 1]);
    k.place(berryKit(), [x, 0.226, z], i, 0.027);
  }
  k.cyl(0xfff3c8, [0.011, 0.011, 0.11, 8], [0, 0.23, 0]).ball(0xff9d3c, 0.02, [0, 0.306, 0], [0.8, 1.5, 0.8]).ball(0xfff2a8, 0.012, [0, 0.302, 0.012], [0.8, 1.4, 0.8]);
  return new THREE.Mesh(shade(k), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
}

export function initSweetShow({ scene, people, pop, low = false }) {
  const bits = createBits({ scene, shapes, max: low ? 24 : 44 });
  const seen = new Map();
  const cakes = [];
  const white = new THREE.Color(1, 1, 1);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  /** 轉圈：從裙邊往外甩出去 */
  function twirl(at, o) {
    const n = low ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TWIRL * 0.8;
      const a = (w / TWIRL) * TAU * 2 + (i % 2) * Math.PI;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const b = i % 2 === 0;
      const cream = i % 4 === 1; // 奶油白、衣服色輪流
      const v = 0.75 + Math.random() * 0.35;
      const col = b ? white : new THREE.Color(cream ? 0xfffaf0 : o.c1).lerp(white, cream ? 0 : 0.2);
      bits.add(b ? 'berry' : 'cream', V(at.x + c * 0.46, at.y + 0.2 + Math.random() * 0.1, at.z + s * 0.46), V(c * v - s * 0.5, (b ? 1.05 : 0.7) + Math.random() * 0.3, s * v + c * 0.5), b ? 0.04 + Math.random() * 0.012 : 0.05 + Math.random() * 0.02, col, b ? 1.5 : 2.2, w);
    }
  }
  /** 採集：胸前口袋蹦出一顆 */
  function hop(at, ry) {
    const a = ry + (Math.random() < 0.5 ? -1 : 1) * (1.15 + Math.random() * 0.35); // 往兩邊蹦：鏡頭在背後，往前會被自己擋住
    const [x, z] = [Math.sin(a), Math.cos(a)];
    bits.add('hop', V(at.x + x * 0.34, at.y + 0.45, at.z + z * 0.34), V(x * 0.7, 2.1, z * 0.7), 0.06, white, 2.3, 0.5, at.y);
  }
  function cake(a, b, o) {
    const m = cakeMesh(o);
    m.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.34, (a.z + b.z) / 2);
    m.scale.setScalar(0.001);
    scene.add(m);
    cakes.push({ m, t: -0.35, y: m.position.y });
  }
  const drop = (c) => (scene.remove(c.m), c.m.geometry.dispose(), c.m.material.dispose());
  function party(k, at, o, now) {
    const me = seen.get(k);
    me.at = now;
    for (const [q, s] of seen) {
      if (q === k || !s.at || now - s.at > 4000 || s.used === s.at || Math.hypot(s.x - at.x, s.z - at.z) > PAIR) continue;
      (s.used = s.at), (me.used = me.at);
      return cake(at, { x: s.x, y: s.y, z: s.z }, o);
    }
  }
  return {
    clear() {
      bits.clear();
      cakes.splice(0).forEach(drop);
      seen.clear();
    },
    update(dt) {
      const now = performance.now();
      const here = new Set();
      for (const { key, fox, at, state, ry = 0 } of people()) {
        const [id, c] = splitColor(fox?.wearNow?.coat ?? '');
        if (id !== 'st_dress' && id !== 'st_over') {
          if (fox?.twirlT != null) fox.twirlT = null;
          continue;
        }
        here.add(key);
        const s = seen.get(key) ?? { st: state };
        seen.set(key, s);
        (s.x = at.x), (s.y = at.y), (s.z = at.z);
        const o = colorOf(OUTFIT_BY_ID[id], c);
        const start = state !== s.st;
        s.st = state;
        if (start && state === 'heart') {
          if (id === 'st_dress') (s.tw = 0), twirl(at, o);
          party(key, at, o, now);
        }
        if (start && id === 'st_over' && GATHER.has(state) && now - (s.hopAt ?? -1e9) > 900) (s.hopAt = now), hop(at, ry);
        if (start && state === 'eat' && !s.fed) (s.fed = true), pop(key, '🍰');
        if (!SEAT.has(state)) s.fed = false;
        if (s.tw != null && ((s.tw += dt) > TWIRL || state !== 'heart')) s.tw = null;
        const u = s.tw == null ? null : s.tw / TWIRL;
        fox.twirlT = u == null ? null : u * u * (3 - 2 * u) * TAU * 2;
      }
      for (const k of seen.keys()) if (!here.has(k)) seen.delete(k);
      bits.step(dt);
      for (let i = cakes.length - 1; i >= 0; i--) {
        const c = cakes[i];
        c.t += dt;
        if (c.t < 0) continue;
        const k = Math.min(1, c.t / 0.35);
        c.m.scale.setScalar(Math.max(0.001, (k + Math.sin(k * Math.PI) * 0.25) * Math.min(1, (3 - c.t) / 0.3)));
        c.m.rotation.y = c.t * 0.9;
        c.m.position.y = c.y + Math.sin(c.t * 2.4) * 0.025;
        if (c.t > 3) drop(c), cakes.splice(i, 1);
      }
    },
  };
}
