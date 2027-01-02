import * as THREE from 'three';
import { eggMesh } from '../scene/eggArt.js';
import { buildEggTable, eggTuft } from './eggFestModels.js';
import { createBigEgg } from './bigEgg.js';
import { makeSign, SIGNS } from './shared.js';
import { EG_TABLE, EG_BIG, EG_GOAL, egStage, egAgo } from '../game/eggFest.js';

/**
 * 🥚 彩蛋節的畫面（規則 game/eggFest.js、伺服器 handlers/eggFest.js、接線 ui/EggFestUI.js）
 *   ⚡ 蛋、草都共用形狀；離太遠的不畫；換地圖就全部拿掉
 */
const R = 0.125; // 蛋多大
const SEE = 26; // 多遠以內才畫

export function createEggLayer(scene, groundY) {
  const root = new THREE.Group();
  scene.add(root);
  const live = new Map(); // 編號 → { g, m, x, z, k, own, ph, pop }
  const flying = []; // 剛撿起來的：往上飄、變小
  let room = null;
  let table = null;
  let big = null; // 🪺 大彩蛋
  let sign = null;
  let signN = -1;
  let lamp = null; // 還沒畫過的人：桌子上面亮亮的箭頭＋地上一圈光

  function add([i, x, z, k, c], own) {
    if (live.has(i)) return;
    const g = new THREE.Group();
    const m = eggMesh(k, c, R);
    m.castShadow = true;
    m.rotation.set(0.16, i * 2.4, 0.12);
    g.add(m);
    if (room !== 'lake_dock') {
      const q = eggTuft();
      q.rotation.y = (i % 7) * 0.35 - 1;
      g.add(q);
    }
    g.position.set(x, groundY(x, z), z);
    root.add(g);
    live.set(i, { i, g, m, x, z, k, c, own, ph: i * 1.7, pop: 0 });
  }
  function gone(i, up) {
    const o = live.get(i);
    if (!o) return;
    live.delete(i);
    root.remove(o.g);
    if (!up) return;
    o.m.position.copy(o.g.position);
    root.add(o.m);
    flying.push({ m: o.m, t: 0, y: o.g.position.y });
  }
  function makeLamp() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd777, transparent: true, opacity: 0.8, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.08, 40).rotateX(-Math.PI / 2), mat);
    ring.position.y = 0.04;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4).rotateX(Math.PI), mat);
    g.add(ring, arrow);
    g.userData.tick = (t) => {
      arrow.position.y = 1.85 + Math.sin(t * 4) * 0.09;
      arrow.rotation.y = t * 1.6;
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      mat.opacity = 0.55 + Math.sin(t * 3) * 0.25;
    };
    return g;
  }
  return {
    get room() {
      return room;
    },
    live,
    enter(id) {
      room = id;
      if (id !== 'forest_main') return;
      table ??= buildEggTable();
      table.position.set(EG_TABLE.x, groundY(EG_TABLE.x, EG_TABLE.z), EG_TABLE.z);
      table.rotation.y = EG_TABLE.ry;
      root.add(table);
      big ??= createBigEgg();
      big.group.position.set(EG_BIG.x, groundY(EG_BIG.x, EG_BIG.z), EG_BIG.z);
      big.group.rotation.y = EG_BIG.ry;
      root.add(big.group);
    },
    /** 全營地找到幾顆：裂到哪、上面的牌子 */
    camp(n) {
      if (!big) return;
      big.stage(egStage(n));
      const k = big.hatched ? -2 : Math.min(n, EG_GOAL);
      if (k === signN) return;
      signN = k;
      if (sign) SIGNS.delete(sign), big.group.remove(sign), sign.material.map?.dispose(), sign.material.dispose();
      sign = makeSign(k < 0 ? '🐣' : `🥚 ${k}／${EG_GOAL}`, { height: 0.24 });
      sign.position.y = k < 0 ? 2.75 : 2.0;
      big.group.add(sign);
    },
    bigNear: (p) => (big?.group.parent ? Math.hypot(p.x - EG_BIG.x, p.z - EG_BIG.z) : Infinity),
    poke: () => big?.poke(),
    get hatched() {
      return !!big?.hatched;
    },
    clear() {
      for (const o of live.values()) root.remove(o.g);
      for (const f of flying) root.remove(f.m);
      live.clear();
      flying.length = 0;
      if (table) root.remove(table);
      if (big) root.remove(big.group);
      if (lamp) root.remove(lamp);
      room = null;
    },
    add,
    gone,
    /** 亮燈小教學：桌子發亮 */
    glow(on) {
      if (!on || !table?.parent) return void (lamp && root.remove(lamp));
      lamp ??= makeLamp();
      lamp.position.copy(table.position);
      root.add(lamp);
    },
    tableNear: (p) => (table?.parent ? Math.hypot(p.x - EG_TABLE.x, p.z - EG_TABLE.z) : Infinity),
    near(p, max) {
      let best = null;
      for (const o of live.values()) {
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        if (!o.own && d < max && (!best || d < best.d)) best = { o, d };
      }
      return best;
    },
    update(dt, time, p) {
      for (const o of live.values()) {
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        o.g.visible = d < SEE;
        // 走近：一下一下地晃
        const w = d < 4.2 && !o.own ? Math.max(0, Math.sin(time * 2.1 + o.ph)) : 0;
        o.m.rotation.z = 0.12 + Math.sin(time * 19 + o.ph) * 0.2 * w;
      }
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.t += dt;
        const u = f.t / 0.9;
        f.m.position.y = f.y + u * 1.5;
        f.m.rotation.y += dt * 9;
        f.m.scale.setScalar(R * (u < 0.6 ? 1 + u * 0.8 : Math.max(0.001, (1 - u) * 3.7)));
        if (u >= 1) root.remove(f.m), flying.splice(i, 1);
      }
      if (lamp?.parent) lamp.userData.tick(time);
      if (big?.group.parent) big.update(dt, time, egAgo());
    },
  };
}
