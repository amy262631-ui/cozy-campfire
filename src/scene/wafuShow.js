import * as THREE from 'three';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';
import { createBits } from './outfitBits.js';

/**
 * 👘 1 月月票和風造型的小特效（作者 12/29 19:46「月票造型 是否+一點動作特效」、19:47「可」）
 *   和服小外套：🙇 鞠躬＝身邊飄起一圈梅花花瓣（顏色跟著衣服）；站著不動 5 秒＝飄下幾片（作者 20:26：不要都是跳舞拜拜）
 *   羽織：跑步停下來＝腳邊掃過一陣風＋小竹葉
 *   草履、木屐：走路偶爾掉一片花瓣／竹葉（木屐自己聽得到很輕的喀喀聲）
 *   兩個穿和風的一起鞠躬：花瓣變多＋🎍
 *   ⚡ 全部花瓣只畫一次、竹葉只畫一次；沒有在飄的時候什麼都不畫、不算
 */
const TAU = Math.PI * 2;
const BOW = { kimono_red: 'petal', haori_navy: 'leaf' };
const SHOE = { zori_red: 'petal', geta_navy: 'leaf' };
const HAND = { fl_basket: 'petal' }; // 🧺 5/1 手提花籃：走路掉花瓣
export const LEAF = [0x8fc25e, 0xb4d878, 0x6fa852];
const WHITE = new THREE.Color(1, 1, 1);
const RUN = 3.9; // 走路 3、跑步 5.1（公尺／秒）
const REST = 5; // 站多久飄花瓣（秒）；之後每 REST_AGAIN 秒一次
const REST_AGAIN = 16;
const PAIR = 3.2; // 幾公尺內、3 秒內兩個人都鞠躬
const wearing = (w, k, T) => {
  const [id, c] = splitColor(w?.[k] ?? '');
  return T[id] ? { kind: T[id], o: colorOf(OUTFIT_BY_ID[id], c) } : null;
};
export function shapes() {
  const p = new THREE.Shape(); // 梅花花瓣：圓圓的，上面一點點凹
  p.moveTo(0, -1);
  p.bezierCurveTo(-0.95, -0.6, -1.05, 0.75, -0.3, 0.95);
  p.quadraticCurveTo(-0.08, 1, 0, 0.78);
  p.quadraticCurveTo(0.08, 1, 0.3, 0.95);
  p.bezierCurveTo(1.05, 0.75, 0.95, -0.6, 0, -1);
  const l = new THREE.Shape(); // 竹葉：細長
  l.moveTo(0, -1.5);
  l.quadraticCurveTo(-0.42, -0.2, 0, 1.6);
  l.quadraticCurveTo(0.42, -0.2, 0, -1.5);
  const bend = (g, k) => {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, (a.getX(i) ** 2 + a.getY(i) ** 2 * 0.4) * k);
    g.computeVertexNormals();
    return g;
  };
  return { petal: { geo: bend(new THREE.ShapeGeometry(p, 5), 0.32) }, leaf: { geo: bend(new THREE.ShapeGeometry(l, 5), 0.12) } };
}

export function initWafuShow({ scene, people, pop, clack, low = false }) {
  const { add, step: stepBits, clear: clearBits } = createBits({ scene, shapes, max: low ? 40 : 72 });
  const seen = new Map(); // 誰 → { st, x, z, go, last }
  let gusts = [];
  const c = new THREE.Color();
  const tone = (o, i) => {
    c.setHex(i % 4 === 1 ? o.c2 : o.c1);
    c.lerp(WHITE, i % 4 === 2 ? 0.6 : 0.22); // 晚上也要看得出顏色
    return c.clone();
  };
  /** 一圈花瓣繞著身體往上飄 */
  function ring(at, y, o, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * 2 + Math.random() * 0.5;
      const r = 0.5 + Math.random() * 0.22;
      const w = (i / n) * 0.9;
      add('petal', new THREE.Vector3(at.x + Math.cos(a) * r, y + 0.08 + Math.random() * 0.25, at.z + Math.sin(a) * r), new THREE.Vector3(-Math.sin(a) * 0.75, 0.72 + Math.random() * 0.45, Math.cos(a) * 0.75), 0.05 + Math.random() * 0.028, tone(o, i), 2.4 + Math.random() * 0.8, w);
    }
  }
  /** 站著不動：頭上飄下幾片 */
  function drift(at, y, o) {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * TAU;
      const r = 0.38 + Math.random() * 0.35;
      add('petal', new THREE.Vector3(at.x + Math.cos(a) * r, y + 1.35 + Math.random() * 0.25, at.z + Math.sin(a) * r), new THREE.Vector3(0.12, 0, 0.05), 0.052 + Math.random() * 0.022, tone(o, i), 4.4, i * 0.35);
    }
  }
  /** 腳邊掃過一陣風 */
  function gust(at, y, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.4;
      const r = 0.42 + Math.random() * 0.2;
      add('leaf', new THREE.Vector3(at.x + Math.cos(a) * r, y + 0.06 + Math.random() * 0.12, at.z + Math.sin(a) * r), new THREE.Vector3(-Math.sin(a) * 1.5 + Math.cos(a) * 0.35, 0.35 + Math.random() * 0.35, Math.cos(a) * 1.5 + Math.sin(a) * 0.35), 0.05 + Math.random() * 0.02, new THREE.Color(LEAF[i % 3]), 1.9 + Math.random() * 0.6, 0.35 + (i / n) * 0.35);
    }
    // 兩道風的線：細細的弧，轉一圈就淡掉
    for (const [r, h, t0] of [[0.55, 0.12, 0.3], [0.7, 0.3, 0.45]]) {
      const g = new THREE.TorusGeometry(r, 0.008, 4, 40, 2.6);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.rotation.x = Math.PI / 2;
      const box = new THREE.Group();
      box.add(m);
      box.position.set(at.x, y + h, at.z);
      scene.add(box);
      gusts.push({ box, m, t: -t0 });
    }
  }
  function bow(k, w, at, y, now) {
    const me = seen.get(k);
    me.bowAt = now;
    let pal = false;
    for (const [o, s] of seen) if (o !== k && s.bowAt && now - s.bowAt < 3000 && Math.hypot(s.x - at.x, s.z - at.z) < PAIR) (pal = true), pop(o);
    if (pal) pop(k);
    const n = low ? 14 : 22;
    if (w.kind === 'petal') ring(at, y, w.o, pal ? Math.round(n * 1.5) : n);
    else if (pal) gust(at, y, n), ring(at, y, { c1: 0xf6a7c1, c2: 0xffffff }, Math.round(n * 0.6));
  }
  function step(dt) {
    stepBits(dt);
    gusts = gusts.filter((g) => {
      g.t += dt;
      const u = g.t / 0.9;
      g.box.rotation.y = -g.t * 7;
      g.m.material.opacity = u < 0 ? 0 : 0.5 * Math.sin(Math.min(1, u) * Math.PI);
      if (u < 1) return true;
      scene.remove(g.box);
      g.m.geometry.dispose();
      g.m.material.dispose();
      return false;
    });
  }
  return {
    clear() {
      clearBits();
      for (const g of gusts) scene.remove(g.box);
      gusts = [];
      seen.clear();
    },
    update(dt) {
      const now = performance.now();
      const here = new Set();
      for (const { key, fox, at, state, self } of people()) {
        const w = fox?.wearNow;
        const coat = wearing(w, 'coat', BOW);
        const shoe = wearing(w, 'feet', SHOE) ?? wearing(w, 'hand', HAND);
        if (!coat && !shoe) continue;
        here.add(key);
        const s = seen.get(key) ?? { st: state, x: at.x, z: at.z, go: 0 };
        seen.set(key, s);
        const d = Math.hypot(at.x - s.x, at.z - s.z);
        (s.x = at.x), (s.z = at.z);
        if (coat && state === 'bow' && s.st !== 'bow') bow(key, coat, at, at.y, now);
        s.st = state;
        if (coat && state === 'free' && d < 1) {
          s.v = (s.v ?? 0) + (d / Math.max(dt, 0.001) - (s.v ?? 0)) * Math.min(1, dt * 10);
          if (coat.kind === 'petal') {
            s.rest = s.v < 0.15 ? (s.rest ?? 0) + dt : 0;
            if (s.rest > REST) (s.rest = REST - REST_AGAIN), drift(at, at.y, coat.o);
          } else if (s.v > RUN) s.run = (s.run ?? 0) + dt;
          else if (s.v < 0.8) {
            if (s.run > 0.45 && now - (s.gustAt ?? -1e9) > 6000) (s.gustAt = now), gust(at, at.y, low ? 9 : 15);
            s.run = 0;
          }
        } else s.rest = s.run = 0;
        if (!shoe || d > 1 || state !== 'free') continue; // 傳送、坐下、釣魚不算走路
        const was = s.go;
        s.go += d;
        if (self && shoe.kind === 'leaf' && Math.floor(was / 0.8) !== Math.floor(s.go / 0.8)) clack();
        if (Math.floor(was / 1.2) === Math.floor(s.go / 1.2)) continue;
        for (let i = 0; i < 2; i++) { // 左右腳邊各飄一片
          const a = Math.random() * TAU;
          const col = shoe.kind === 'leaf' ? new THREE.Color(LEAF[Math.floor(Math.random() * 3)]) : tone(shoe.o, Math.floor(Math.random() * 3));
          add(shoe.kind, new THREE.Vector3(at.x + Math.cos(a) * 0.34, at.y + 0.12, at.z + Math.sin(a) * 0.34), new THREE.Vector3(Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35), 0.058, col, 2);
        }
      }
      for (const k of seen.keys()) if (!here.has(k)) seen.delete(k);
      step(dt);
    },
  };
}
