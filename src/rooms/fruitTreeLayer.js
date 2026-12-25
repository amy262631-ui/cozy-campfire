import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { FRUIT_SPOTS, SHAKE_R, DROP_R } from '../game/fruitTrees.js';
import { buildFruitTree, buildDrop, LEAF_GEO } from './fruitTreeModels.js';
import { buildLampBug } from './lampBugModels.js';

/**
 * 🌳 迷霧森林的 8 棵果樹（規則 game/fruitTrees.js、接線 ui/FruitTreeUI.js）
 *   搖一搖 → 樹晃、葉子飄、果子掉下來滾一下；走過去撿，8 秒沒撿會自己飛過來
 *   果子、種子、瓢蟲只是畫面，東西在搖的當下伺服器就給了（斷線、走掉都不會不見）
 */
const LEAVES = 16;
const BRIGHT = 1.6; // 森林暗，亮一點看得到顏色
export function createFruitTreeLayer(group, { lite = false } = {}) {
  const trees = FRUIT_SPOTS.map((x) => ({ def: x, t: 9, a: 1 }));
  let leaf = null;
  /** ⚡ 第一次走進森林才做：一張畫面做一棵，不拖慢開遊戲 */
  const build = (x) => {
    Object.assign(x, buildFruitTree(x.def.id));
    // 每棵自己的材質：擋到鏡頭時可以變淡；森林暗，樹和果子亮一點看得到顏色
    x.mats = [x.up.children[0], x.ripe].map((m, i) => ((m.material = m.material.clone()), m.material.color.setScalar(i ? 2.1 : BRIGHT), m.material));
    if (lite) x.up.children[0].castShadow = false; // ⚡ 手機不算影子，8 棵樹才不會卡
    x.ripe.visible = !done.has(x.def.k);
    x.group.position.set(x.def.x, 0, x.def.z);
    x.group.rotation.y = x.def.ry;
    group.add(x.group);
    if (leaf) return;
    leaf = new THREE.InstancedMesh(LEAF_GEO(), new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(BRIGHT), vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), LEAVES);
    leaf.frustumCulled = false;
    leaf.visible = false;
    group.add(leaf);
  };
  const bits = Array.from({ length: LEAVES }, (_, i) => ({ a: i * 2.4, r: 0.35 + ((i * 7) % 10) * 0.095, h: 1.5 + ((i * 5) % 9) * 0.1, v: 0.75 + (i % 4) * 0.16 }));
  let leafT = 9;
  let leafAt = null;
  const o3 = new THREE.Object3D();
  let done = new Set();
  let drops = [];
  let onAll = null;

  const finish = () => {
    for (const d of drops) group.remove(d.m), d.mats?.forEach((m) => m.dispose());
    drops = [];
    const f = onAll;
    onAll = null;
    f?.();
  };
  const api = {
    trees,
    onPick: null,
    get drops() {
      return drops;
    },
    setDone(list = []) {
      done = new Set(list);
      for (const x of trees) if (x.ripe) x.ripe.visible = !done.has(x.def.k);
    },
    isDone: (i) => done.has(trees[i].def.k),
    near(p) {
      let best = -1;
      let bd = SHAKE_R;
      trees.forEach((x, i) => {
        const d = Math.hypot(p.x - x.def.x, p.z - x.def.z);
        if (d < bd) [best, bd] = [i, d];
      });
      return best;
    },
    /** 樹晃一晃（自己、別人搖都會） */
    sway(i) {
      const x = trees[i];
      if (!x?.group) return;
      x.t = 0;
      leafT = 0;
      leafAt = x.def;
      leaf.visible = true;
    },
    /** 掉東西：n 顆果子、種子、睡著的蟲；from＝玩家站的地方（掉在人和樹的附近，不會滾到樹後面） */
    drop(i, { n, seed, bug }, from, all) {
      if (drops.length || onAll) finish();
      const x = trees[i].def;
      const list = [...Array(n).fill(x.id), ...(seed ? ['seed'] : []), ...(bug ? ['bug'] : [])];
      const a0 = Math.atan2(from.x - x.x, from.z - x.z);
      onAll = all;
      drops = list.map((k, j) => {
        let m;
        let mats = null;
        if (k === 'bug') {
          const b = buildLampBug(bug);
          mats = b.mats;
          for (const q of mats) q.color.setScalar(2);
          m = new THREE.Group();
          b.obj.rotation.x = -Math.PI / 2;
          b.obj.scale.multiplyScalar(1.7);
          m.add(b.obj);
        } else m = buildDrop(k, BRIGHT);
        const a = a0 + (j - (list.length - 1) / 2) * 0.62;
        const r = 1.35 + (j % 2) * 0.35;
        const d = { k, m, mats, y0: k === 'bug' ? 0.03 : k === 'seed' ? 0.12 : 0.13, x0: x.x + Math.sin(a) * 0.65, z0: x.z + Math.cos(a) * 0.65, x1: x.x + Math.sin(a) * r, z1: x.z + Math.cos(a) * r, t: -0.25 - j * 0.14, h: 1.75, land: false, got: 0 };
        m.position.set(d.x0, d.h, d.z0);
        m.visible = false;
        group.add(m);
        return d;
      });
    },
    clear() {
      if (drops.length || onAll) finish();
      if (leaf) leaf.visible = false;
      leafT = 9;
      for (const x of trees) (x.t = 9), x.up?.rotation.set(0, 0, 0);
    },
    prompt(p) {
      const i = api.near(p);
      if (i < 0 || !trees[i].group || drops.length) return null;
      return api.isDone(i) ? t('🌳 這種樹今天搖過了，明天會再結果') : t('<kbd>E</kbd> 🌳 搖一搖{name}', { name: t(trees[i].def.zh) });
    },
    update(dt, time, p, cam) {
      const todo = trees.find((x) => !x.group);
      if (todo) return build(todo);
      for (const x of trees) {
        // 👀 樹擋在鏡頭和自己中間 → 變淡，看得到人
        if (cam && p) {
          const [ax, az, bx, bz] = [cam.x, cam.z, p.x, p.z];
          const L = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
          const u = Math.max(0, Math.min(1, ((x.def.x - ax) * (bx - ax) + (x.def.z - az) * (bz - az)) / L));
          const hit = u < 0.93 && Math.hypot(ax + (bx - ax) * u - x.def.x, az + (bz - az) * u - x.def.z) < 1.25;
          const want = hit ? 0.22 : 1;
          if (x.a !== want) {
            x.a = Math.abs(want - x.a) < 0.02 ? want : x.a + (want - x.a) * Math.min(1, dt * 9);
            for (const m of x.mats) (m.opacity = x.a), m.transparent !== x.a < 1 && ((m.transparent = x.a < 1), (m.needsUpdate = true));
          }
        }
        if (x.t > 1.3) continue;
        x.t += dt;
        const k = Math.max(0, 1 - x.t / 1.3);
        x.up.rotation.z = Math.sin(x.t * 23) * 0.05 * k;
        x.up.rotation.x = Math.sin(x.t * 19) * 0.03 * k;
      }
      if (leaf?.visible) {
        leafT += dt;
        if (leafT > 3.6) leaf.visible = false;
        else {
          bits.forEach((b, i) => {
            const y = Math.max(0.03, b.h - Math.max(0, leafT - i * 0.05) * b.v);
            o3.position.set(leafAt.x + Math.sin(b.a) * b.r + (y > 0.03 ? Math.sin(time * 2.4 + i) * 0.12 : 0), y, leafAt.z + Math.cos(b.a) * b.r);
            y > 0.03 ? o3.rotation.set(time * 2 + i, i, Math.sin(time * 3 + i)) : o3.rotation.set(0, i, 0);
            o3.scale.setScalar(Math.min(1, (3.6 - leafT) * 2));
            o3.updateMatrix();
            leaf.setMatrixAt(i, o3.matrix);
          });
          leaf.instanceMatrix.needsUpdate = true;
        }
      }
      if (!drops.length) return;
      let left = 0;
      for (const d of drops) {
        if (d.got === 2) continue;
        left++;
        d.t += dt;
        if (d.t < 0) continue;
        d.m.visible = true;
        if (d.got) {
          // 飛到人身上
          d.g += dt / 0.28;
          const u = Math.min(1, d.g);
          d.m.position.set(d.x1 + ((p?.x ?? d.x1) - d.x1) * u, d.y0 + Math.sin(u * 2.2) * 0.75, d.z1 + ((p?.z ?? d.z1) - d.z1) * u);
          d.m.scale.setScalar(Math.max(0.01, 1 - u * 0.75));
          if (u >= 1) (d.got = 2), (d.m.visible = false);
          continue;
        }
        const fall = 0.42;
        if (d.t < fall) d.m.position.set(d.x0, d.h + (d.y0 - d.h) * (d.t / fall) ** 2, d.z0);
        else {
          // 落地：彈兩下、往外滾一點
          const u = Math.min(1, (d.t - fall) / 0.6);
          const e = 1 - (1 - u) ** 2;
          d.m.position.set(d.x0 + (d.x1 - d.x0) * e, d.y0 + Math.abs(Math.sin(u * Math.PI * 2)) * 0.2 * (1 - u), d.z0 + (d.z1 - d.z0) * e);
          if (d.k !== 'bug') d.m.rotation.set(e * 1.1, e * 2, d.k === 'seed' ? 0 : e * 0.7);
          if (!d.land) (d.land = true), api.onLand?.(d.k);
          if (u >= 1 && p && (Math.hypot(p.x - d.x1, p.z - d.z1) < DROP_R || d.t > 8)) (d.got = 1), (d.g = 0), api.onPick?.(d.k);
        }
      }
      if (!left) finish();
    },
  };
  return api;
}
