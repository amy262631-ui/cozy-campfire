import * as THREE from 'three';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';
import { Kit } from '../rooms/kit.js';
import { createBits } from './outfitBits.js';
import { shade } from './sweetShow.js';

/**
 * 🎓 4 月月票學院西裝外套的小特效（作者 12/29 20:26「用想一想」、「都可」）
 *   🤔 想一想：面前浮出一本打開的舊書自己翻頁 → 羽毛筆在旁邊寫字、留下金色的光 → 最後 ✨、書合起來
 *   兩個穿學院外套的一起想一想：頭上多浮出一圈小蠟燭
 *   自己設計的「魔法學校」感覺，不放任何作品的徽章、咒語、道具
 */
const TAU = Math.PI * 2;
const T = 3.3; // 整段幾秒
const PAIR = 3.2;
const W = 0.2;
const H = 0.27;
const GOLD = 0xffcf5a;
const ease = (u) => ((u = Math.max(0, Math.min(1, u))), u * u * (3 - 2 * u));
const mat = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
/** 一頁紙：靠近書背的地方拱起來，上面有幾行字 */
function page(k, dir, lift, arch = 0.022) {
  const g = new THREE.PlaneGeometry(W, H, 6, 1);
  g.rotateX(-Math.PI / 2);
  g.translate((dir * W) / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, lift + Math.sin(Math.min(1, Math.abs(p.getX(i)) / W) * Math.PI * 0.8) * arch);
  g.computeVertexNormals();
  k.add(g, 0xfff4d8);
}
function half(dir, color) {
  const k = new Kit().box(color, [W + 0.018, 0.012, H + 0.03], [dir * (W + 0.012) * 0.5, -0.006, 0], undefined, 0.004);
  // 封面：金色包角＋一圈金框＋中間大星星
  for (const z of [1, -1]) k.box(GOLD, [0.05, 0.016, 0.05], [dir * (W - 0.008), -0.006, z * (H / 2 - 0.01)], undefined, 0.003).box(GOLD, [W * 0.8, 0.015, 0.009], [dir * W * 0.44, -0.0075, z * H * 0.34], undefined, 0.002);
  k.box(GOLD, [0.009, 0.015, H * 0.68], [dir * W * 0.82, -0.0075, 0], undefined, 0.002);
  const st = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.cos((i / 10) * TAU + Math.PI / 2) * (i % 2 ? 0.02 : 0.045), Math.sin((i / 10) * TAU + Math.PI / 2) * (i % 2 ? 0.02 : 0.045))));
  k.add(new THREE.ShapeGeometry(st), GOLD, [dir * W * 0.42, -0.0165, 0], [Math.PI / 2, 0, 0]);
  k.box(0xf1dfb4, [W * 0.96, 0.016, H], [dir * W * 0.49, 0.007, 0], undefined, 0.003);
  page(k, dir, 0.018);
  for (let i = 0; i < 6; i++) k.box(0xa98d68, [W * (i === 5 ? 0.4 : 0.66), 0.002, 0.006], [dir * W * 0.52, 0.042, -H * 0.34 + i * 0.034], undefined, 0.001);
  return new THREE.Mesh(shade(k), mat());
}
function quill() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.07);
  s.bezierCurveTo(-0.06, 0.12, -0.055, 0.25, 0.02, 0.34);
  s.bezierCurveTo(0.055, 0.25, 0.05, 0.14, 0, 0.07);
  const k = new Kit().add(new THREE.ShapeGeometry(s, 8), 0xfdf6ea).cyl(0xe8c98a, [0.0045, 0.003, 0.3, 6], [0.002, 0.16, 0.002]).add(new THREE.ConeGeometry(0.007, 0.035, 6), 0x5a4030, [0, 0.008, 0], [Math.PI, 0, 0]);
  for (let i = 0; i < 3; i++) k.box(0xd9c8ac, [0.03, 0.003, 0.004], [-0.018, 0.17 + i * 0.045, 0.001], [0, 0, -0.7], 0.001);
  const m = new THREE.Mesh(shade(k), mat());
  m.rotation.set(0.15, 0, -0.55);
  const g = new THREE.Group();
  g.add(m);
  return g;
}
function candles() {
  const k = new Kit();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const [x, z, y, h] = [Math.cos(a) * 0.52, Math.sin(a) * 0.52, (i % 3) * 0.08, 0.13 + (i % 2) * 0.04];
    k.cyl(0xfff3da, [0.026, 0.03, h, 10], [x, y + h / 2, z]).ball(0xfff8e8, 0.028, [x, y + h, z], [1, 0.4, 1]);
    k.ball(0xff9d3c, 0.03, [x, y + h + 0.042, z], [0.8, 1.7, 0.8]).ball(0xfff2a8, 0.019, [x, y + h + 0.036, z], [1, 1.5, 1.35]);
  }
  return new THREE.Mesh(shade(k), mat());
}
const shapes = () => ({ dot: { geo: new THREE.OctahedronGeometry(1, 0), fall: 0.03, slow: -0.04, sway: 0, spin: 0.5 } });

export function initSchoolShow({ scene, people, pop, low = false }) {
  const bits = createBits({ scene, shapes, max: low ? 100 : 180 });
  const seen = new Map();
  const plays = [];
  const gold = new THREE.Color(GOLD);
  const v = new THREE.Vector3();
  const drop = (p) => {
    scene.remove(p.g);
    p.g.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
  };
  function play(key, at, ry, color) {
    const g = new THREE.Group();
    g.position.set(at.x, at.y, at.z);
    g.rotation.y = ry;
    const book = new THREE.Group();
    book.position.set(-0.76, 0.6, 0.3); // 放在身體旁邊：鏡頭在背後，放前面自己看不到（作者 12/30 06:14）
    book.rotation.x = -0.95; // 斜斜的朝著讀的人
    const cover = new THREE.Color(color).offsetHSL(0, 0.04, 0.12); // 比外套亮一點，疊在身上才看得到
    const [L, R] = [half(-1, cover), half(1, cover)];
    const k = new Kit();
    page(k, 1, 0, 0);
    const leaf = new THREE.Mesh(shade(k), mat());
    leaf.position.y = 0.045;
    book.add(L, R, leaf);
    const pen = quill();
    g.add(book, pen);
    scene.add(g);
    const p = { key, g, book, L, R, leaf, pen, t: 0, ink: 0, x: at.x, z: at.z };
    plays.push(p);
    return p;
  }
  /** 筆尖走的路：一串連在一起的圈圈，像在寫草書 */
  const path = (u, o) => o.set(0.55 + u * 0.46 + Math.sin(u * TAU * 4) * 0.04, 0.72 + Math.cos(u * TAU * 4) * 0.07 + u * 0.06, 0.45);
  function tick(p, dt) {
    p.t += dt;
    const { t } = p;
    const op = ease(t / 0.55) * (1 - ease((t - T + 0.55) / 0.4));
    p.R.rotation.z = (1 - op) * 1.5;
    p.L.rotation.z = -(1 - op) * 1.5;
    p.book.scale.setScalar(Math.max(0.001, ease(t / 0.35) * (1 - ease((t - T + 0.2) / 0.2))) * 1.15);
    p.book.position.y = 0.6 + Math.sin(t * 2.2) * 0.018;
    const f = t > 0.6 && t < 2.6 ? ((t - 0.6) % 0.66) / 0.5 : 0; // 翻三頁
    p.leaf.visible = f > 0 && f < 1;
    p.leaf.rotation.z = ease(f) * Math.PI;
    const u = (t - 0.7) / 1.7;
    path(Math.max(0, Math.min(1, u)), p.pen.position);
    p.pen.scale.setScalar(Math.max(0.001, ease((t - 0.35) / 0.3) * (1 - ease((t - 2.5) / 0.3))));
    if (u > 0) {
      const n = Math.floor(Math.min(1, u) * (low ? 50 : 90));
      for (; p.ink < n; p.ink++) {
        path(p.ink / (low ? 50 : 90), v);
        bits.add('dot', p.g.localToWorld(v.clone()), new THREE.Vector3(), 0.014 + (p.ink % 9 === 0 ? 0.01 : 0), gold, 1.9);
      }
    }
    if (!p.star && t > 2.45) (p.star = 1), pop(p.key, '✨');
    if (p.lit) {
      p.lt += dt;
      p.lit.scale.setScalar(Math.max(0.001, ease(p.lt / 0.5) * (1 - ease((p.lt - 2.9) / 0.4))));
      p.lit.position.y = 1.28 + Math.sin(p.lt * 1.8) * 0.03;
      p.lit.rotation.y = p.lt * 0.35;
    }
    return t > T && (!p.lit || p.lt > 3.3);
  }
  const light = (p) => p.lit || ((p.lit = candles()), (p.lt = 0), p.lit.scale.setScalar(0.001), p.g.add(p.lit));
  return {
    clear() {
      bits.clear();
      plays.splice(0).forEach(drop);
      seen.clear();
    },
    update(dt) {
      const here = new Set();
      for (const { key, fox, at, state, ry = 0 } of people()) {
        const [id, c] = splitColor(fox?.wearNow?.coat ?? '');
        if (id !== 'sc_blazer') continue;
        here.add(key);
        const mine = plays.find((p) => p.key === key); // 書和筆跟著人轉
        if (mine) mine.g.position.set(at.x, at.y, at.z), (mine.g.rotation.y = ry);
        const was = seen.get(key);
        seen.set(key, state);
        if (state !== 'think' || was === 'think' || was == null || plays.some((p) => p.key === key)) continue;
        const me = play(key, at, ry, colorOf(OUTFIT_BY_ID[id], c).c1);
        const pal = plays.find((p) => p !== me && Math.hypot(p.x - me.x, p.z - me.z) < PAIR);
        if (pal) light(pal), light(me);
      }
      for (const k of seen.keys()) if (!here.has(k)) seen.delete(k);
      for (let i = plays.length - 1; i >= 0; i--) if (tick(plays[i], dt)) drop(plays[i]), plays.splice(i, 1);
      bits.step(dt);
    },
  };
}
