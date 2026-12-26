import * as THREE from 'three';
import { sqAt, SQ_ROOMS, SQ_HOME, SQ_PET_SPOTS } from '../game/squirrel.js';
import { buildSquirrel, buildBundle, buildNut, buildSqLoot, buildSqHouse } from './squirrelModels.js';

/**
 * 🐿️ 松鼠搗蛋的畫面（規則 game/squirrel.js、伺服器 handlers/squirrels.js、接線 ui/SquirrelUI.js）
 *   伺服器只說「從哪個點跑到哪個點、跑多久了、在做什麼」，走路每支手機自己算
 *   ⚡ 形狀全部共用；換地圖就全部拿掉
 */
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const PET_S = 14; // 留下來那隻幾秒換一個地方

export function createSquirrelLayer(scene, groundY) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  let room = null;
  const live = new Map(); // k → 松鼠
  const nuts = []; // 飛在空中的堅果
  let fam = null;
  let pet = null;
  const q = {};

  const drop = (o) => {
    root.remove(o.g, ...(o.bag ? [o.bag] : []));
    live.delete(o.k);
  };
  const petAt = (now) => {
    const i = Math.floor(now / 1000 / PET_S);
    const n = SQ_PET_SPOTS.length;
    const [a, b] = [SQ_PET_SPOTS[(i + n - 1) % n], SQ_PET_SPOTS[i % n]];
    const u = Math.min(1, ((now / 1000) % PET_S) / 1.1);
    return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, run: u < 1, face: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  };
  /** 跑跑跳跳、東張西望：一隻松鼠這一幀的樣子 */
  const move = (o, dt, time, run) => {
    const u = time + o.ph;
    const hop = run ? Math.abs(Math.sin(u * 11)) : 0;
    o.y = hop * 0.13;
    o.g.rotation.x = run ? Math.sin(u * 22) * 0.1 : 0;
    o.sq.tail.rotation.z = run ? Math.sin(u * 11) * 0.12 : Math.sin(u * 1.7) * 0.07;
    o.sq.tail.rotation.x = run ? 0 : Math.sin(u * 1.1) * 0.04;
  };

  const api = {
    live,
    get room() {
      return room;
    },
    clear() {
      for (const o of [...live.values()]) drop(o);
      for (const n of nuts.splice(0)) root.remove(n.m);
      if (fam) root.remove(fam.g);
      if (pet) root.remove(pet.g, pet.house);
      fam = pet = room = null;
      root.visible = false;
    },
    /** 進到一張地圖（id），之後的 rows 都是這張地圖的 */
    enter(id) {
      api.clear();
      room = id;
      root.visible = true;
    },
    rows(list) {
      if (!SQ_ROOMS[room]) return;
      for (const [k, a, b, el, st, px, pz] of list) {
        let o = live.get(k);
        if (!o) {
          if (st === 3) continue;
          const sq = buildSquirrel('sneak');
          o = { k, sq, g: sq.g, ph: (k * 1.7) % 6, y: 0, grow: 0, hop: 0 };
          o.g.scale.setScalar(0.001);
          root.add(o.g);
          live.set(k, o);
          sqAt(room, a, b, el, q);
          o.face = k;
        }
        // 從別的地方再出來：從頭長出來
        if (o.st === 3 && st !== 3) o.grow = 0;
        Object.assign(o, { a, b, at: performance.now() - el, st, px, pz });
      }
    },
    /** 現在站著、可以抓的最近一隻 */
    near(p, r) {
      let best = null;
      let bd = r;
      for (const o of live.values()) {
        if (o.st || o.x == null) continue;
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        if (d < bd) [best, bd] = [o, d];
      }
      return best && { o: best, d: bd };
    },
    /** 丟堅果過去 */
    toss(from, to, done) {
      const m = buildNut();
      m.position.set(from.x, 0.7, from.z);
      root.add(m);
      nuts.push({ m, a: { x: from.x, z: from.z }, b: { x: to.x, z: to.z }, t: 0, done });
    },
    family(on) {
      if (!!fam === !!on) return;
      if (!on) return root.remove(fam.g), void (fam = null);
      const g = new THREE.Group();
      const list = [['idle', 0xd9534f, 0, 0.74, -0.12, 0, 1], ['sorry', 0x6aa35a, -0.48, 0.74, 0.14, -0.25, 0.72], ['sorry', 0xf2b13c, 0.48, 0.74, 0.14, 0.25, 0.72], ['eat', 0x7fb0e0, -1.35, 0, 0.62, -0.5, 0.62], ['idle', 0xf49ab8, 1.35, 0, 0.62, 0.5, 0.62]].map(([pose, c, x, y, z, ry, s], i) => {
        const sq = buildSquirrel(pose, c);
        sq.g.position.set(x, y, z);
        sq.g.rotation.y = ry;
        sq.g.scale.setScalar(s);
        g.add(sq.g);
        return { sq, g: sq.g, y0: y, i };
      });
      g.add(buildSqLoot());
      root.add(g);
      fam = { g, list };
    },
    get hasFamily() {
      return !!fam;
    },
    pet(on) {
      if (!!pet === !!on) return;
      if (!on) return root.remove(pet.g, pet.house), void (pet = null);
      const sq = buildSquirrel('idle', 0xd9534f);
      const house = buildSqHouse();
      house.position.set(SQ_HOME.x, groundY(SQ_HOME.x, SQ_HOME.z), SQ_HOME.z);
      house.rotation.y = SQ_HOME.ry;
      root.add(sq.g, house);
      pet = { sq, g: sq.g, house, ph: 0, y: 0, face: 0, joy: 0 };
    },
    /** 留下來那隻離我多遠 */
    petNear: (p) => (pet ? Math.hypot(p.x - pet.g.position.x, p.z - pet.g.position.z) : 99),
    get petPos() {
      return pet?.g.position;
    },
    happy(from) {
      if (!pet) return;
      const to = { x: pet.g.position.x, z: pet.g.position.z };
      pet.joy = 6;
      pet.from = from;
      api.toss(from, to);
    },
    update(dt, time, me) {
      if (!root.visible) return;
      const now = performance.now();
      for (const o of [...live.values()]) {
        sqAt(room, o.a, o.b, now - o.at, q);
        const S = SQ_ROOMS[room].S;
        o.x = q.x;
        o.z = q.z;
        o.run = q.run;
        const stop = o.st === 1 || o.st === 2;
        o.sq.setPose(q.run || !stop ? 'sneak' : o.st === 1 ? 'eat' : 'sorry');
        // 剛停下來：包袱放到旁邊
        if (stop && !q.run && !o.bag) {
          root.add((o.bag = buildBundle()));
          o.bag.position.set(q.x + 0.42, groundY(q.x, q.z), q.z - 0.12);
        } else if (!stop && o.bag) root.remove(o.bag), (o.bag = null);
        let face = o.face;
        if (q.run) face = Math.atan2(S[o.b][0] - S[o.a][0], S[o.b][1] - S[o.a][1]);
        else if (stop) face = Math.atan2(o.px - q.x, o.pz - q.z);
        else if (me && Math.hypot(me.x - q.x, me.z - q.z) < 7) face = Math.atan2(me.x - q.x, me.z - q.z) + Math.sin(time * 0.9 + o.ph) * 0.3; // 偷看你
        else face = o.ph + Math.sin(time * 0.5 + o.ph) * 1.2;
        o.face = turn(o.face, face, Math.min(1, dt * (q.run ? 14 : 5)));
        o.grow += ((o.st === 3 ? 0 : 1) - o.grow) * Math.min(1, dt * 7);
        o.g.visible = o.grow > 0.03;
        move(o, dt, time, q.run);
        const nib = stop && !q.run ? Math.sin(time * (o.st === 1 ? 17 : 3)) * (o.st === 1 ? 0.012 : 0.03) : 0;
        o.g.position.set(q.x, groundY(q.x, q.z) + o.y, q.z);
        o.g.rotation.y = o.face;
        o.g.scale.set(o.grow, o.grow * (1 + nib), o.grow);
      }
      for (let i = nuts.length - 1; i >= 0; i--) {
        const n = nuts[i];
        n.t += dt / 0.55;
        const u = Math.min(1, n.t);
        n.m.position.set(n.a.x + (n.b.x - n.a.x) * u, 0.7 * (1 - u) + 0.06 + Math.sin(u * Math.PI) * 0.7, n.a.z + (n.b.z - n.a.z) * u);
        n.m.rotation.x = n.t * 9;
        if (n.t >= 1) root.remove(n.m), nuts.splice(i, 1), n.done?.();
      }
      if (fam)
        for (const f of fam.list) {
          const u = time * 1.6 + f.i * 1.3;
          f.g.rotation.x = f.i === 1 || f.i === 2 || f.i === 0 ? Math.max(0, Math.sin(u)) * 0.22 : 0; // 一起鞠躬
          f.g.position.y = f.y0 + (f.i > 2 ? Math.abs(Math.sin(u * 2)) * 0.08 : 0);
          f.sq.tail.rotation.z = Math.sin(u * 0.9) * 0.08;
        }
      if (pet) {
        const w = petAt(Date.now());
        const joy = pet.joy > 0;
        if (joy) pet.joy -= dt;
        else pet.x = w.x, pet.z = w.z;
        pet.x ??= w.x;
        pet.z ??= w.z;
        const eat = joy && pet.joy > 2.4 && pet.joy < 5.4;
        pet.sq.setPose(eat ? 'eat' : 'idle');
        move(pet, dt, time, !joy && w.run);
        const spin = joy && pet.joy <= 2.4;
        const see = me && Math.hypot(me.x - pet.x, me.z - pet.z) < 4;
        const face = joy && pet.from ? Math.atan2(pet.from.x - pet.x, pet.from.z - pet.z) : !w.run && see ? Math.atan2(me.x - pet.x, me.z - pet.z) : w.face;
        pet.face = spin ? pet.face + dt * 8.5 : turn(pet.face, face, Math.min(1, dt * 6));
        if (spin) pet.y = Math.abs(Math.sin(pet.joy * 8)) * 0.16;
        pet.g.position.set(pet.x, groundY(pet.x, pet.z) + pet.y, pet.z);
        pet.g.rotation.y = pet.face;
      }
    },
  };
  return api;
}
