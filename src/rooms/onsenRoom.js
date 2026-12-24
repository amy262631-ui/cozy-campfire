import * as THREE from 'three';
import { makeSign, lowpoly, makeResolver, makeCushionSeats } from './shared.js';
import { SIGNS, NEAR_FADE } from './shared.js';
import { kit } from '../scene/bakeColors.js';
import { GlowLight } from '../scene/GlowLight.js';
import { createOnsenSite, rockGeo } from './onsenSite.js';
import { createOnsenValley, soakSeats, NAMES } from './onsenValley.js';
import { seasonLook, snowCap } from './onsenSeason.js';
import { ONSEN_R, ONSEN_BOX, ONSEN_EGG, ONSEN_MILK, saltOn } from '../game/onsen.js';
import { t } from '../i18n/i18n.js';

/**
 * ♨️ 迷霧溫泉谷（onsen）：營火廣場樹屋旁邊的門口走進來，獨立一區（作者 12/24）
 *   集滿以前是工地（onsenSite.js），集滿以後變成溫泉
 *   ⚡ 平常是空的：走進來才蓋（enter）、離開就全部丟掉（leave），沒去的人不佔記憶體
 */
export function createOnsenRoom({ lowFx = false } = {}) {
  const group = new THREE.Group();
  group.name = 'onsen';
  const colliders = [];
  const occluders = [];
  let stuff = null;
  let site = null;
  let view = null;
  // ♨️ 泡湯的位子（跟坐墊同一套：坐著位置固定、移動就起來）
  const seats = makeCushionSeats(soakSeats(), 0);
  const isOpenNow = () => !!site?.open;
  const dist = (p, o) => Math.hypot(p.x - o.x, p.z - o.z);
  /** 池子、足湯旁邊：最近的空位（都有人就回傳 'full'） */
  const freeSeat = (p) => {
    if (!isOpenNow()) return null;
    const by = seats.seats.find((s) => dist(p, s.out) < 1.6 || dist(p, s) < 2.9);
    if (!by) return null;
    // 同一個池子裡最近的空位（旁邊有人就往下一個坐）
    let best = null;
    const far = (s) => dist(p, s) + (s.pen ?? 0); // 足湯先坐看得到臉的那一排
    for (const s of seats.seats) if (s.kind === by.kind && (!best || far(s) < far(best)) && !room.seatTaken?.(s)) best = s;
    return best ?? 'full';
  };
  const nearEgg = (p) => isOpenNow() && dist(p, ONSEN_EGG) < 1.05;
  const nearNames = (p) => isOpenNow() && dist(p, NAMES) < 1.6;
  const nearMilk = (p) => isOpenNow() && dist(p, ONSEN_MILK) < 1.9;
  let wet = null;

  function buildLand() {
    const g = new THREE.Group();
    const look = seasonLook();
    g.add(new THREE.HemisphereLight(0xc6d0f0, 0x5a6650, 2.1));
    const sun = new THREE.DirectionalLight(0xffd9b0, 1.9);
    sun.position.set(5, 12, 9);
    g.add(sun);
    const flat = (r, c, y) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 44), new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = y;
      m.receiveShadow = true;
      g.add(m);
      return m.material;
    };
    const far = flat(ONSEN_R + 16, look.snow ? 0x6b7a8c : 0x33472f, 0);
    const ground = flat(ONSEN_R, look.snow ? 0xaebccb : 0x4d6646, 0.004);
    let sd = 222;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    // 樹：外圈一大片（兩種顆粒各一塊，一次畫完）
    const trees = [];
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * Math.PI * 2 + rnd() * 0.08;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.17) continue; // 入口留空
      const r = ONSEN_R + 1.6 + rnd() * 6;
      trees.push([Math.sin(a) * r, Math.cos(a) * r, 1 + rnd() * 0.75]);
    }
    const cone = new THREE.ConeGeometry(1.7, 2.3, 8, look.snow ? 2 : 1);
    if (look.snow) {
      // ❄️ 松樹：每一層的上半是雪、下半是綠的
      const c = new THREE.Color(look.pine);
      const a = [];
      for (let i = 0; i < cone.attributes.position.count; i++) {
        const y = cone.attributes.position.getY(i);
        const w = y > 0.5 ? 1 : y > -0.5 ? 0.42 : 0;
        a.push(c.r + (0.84 - c.r) * w, c.g + (0.91 - c.g) * w, c.b + (0.97 - c.b) * w);
      }
      cone.setAttribute('color', new THREE.Float32BufferAttribute(a, 3));
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 1.8, 7), lowpoly(0x4a3628), trees.length);
    const leaf = new THREE.InstancedMesh(cone, lowpoly(look.snow ? 0xffffff : look.pine, { vertexColors: !!look.snow }), trees.length * 3);
    const o = new THREE.Object3D();
    trees.forEach(([x, z, s], i) => {
      o.scale.setScalar(s);
      o.rotation.y = i;
      o.position.set(x, 0.9 * s, z);
      o.updateMatrix();
      trunk.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 3; k++) {
        o.scale.setScalar(s * (1 - k * 0.22));
        o.position.y = (2.3 + k * 1.25) * s;
        o.updateMatrix();
        leaf.setMatrixAt(i * 3 + k, o.matrix);
      }
    });
    trunk.frustumCulled = leaf.frustumCulled = false;
    g.add(trunk, leaf);
    // 後面的山壁、散落的石頭
    const k = kit();
    const R = [0x7f848c, 0x70757e, 0x969a9f];
    for (let i = 0; i < 22; i++) {
      const a = Math.PI + ((i / 21) * 2 - 1) * 1.05;
      const r = ONSEN_R + 0.6 + rnd() * 1.4;
      k.add(rockGeo(rnd, 1.2 + rnd() * 0.9), R[i % 3], Math.sin(a) * r, 0.5 + rnd() * 0.7, Math.cos(a) * r, { s: [1.2, 1.15, 1], r: [0, rnd() * 6, 0] });
    }
    for (let i = 0; i < 16; i++) {
      const a = 0.35 + rnd() * 5.6;
      k.add(rockGeo(rnd, 0.16 + rnd() * 0.2), R[i % 3], Math.sin(a) * (ONSEN_R - 0.9), 0.08, Math.cos(a) * (ONSEN_R - 0.9), { r: [0, rnd() * 6, 0] });
    }
    // 入口小路
    for (let i = 0; i < 9; i++) k.cyl(0.36, 0.4, 0.07, R[i % 3], Math.sin(i * 1.9) * 0.3, 0.03, ONSEN_R - 0.5 - i * 0.78, { seg: 7, s: [1.1, 1, 0.8] });
    const rocks = k.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    if (look.snow) snowCap(rocks.geometry);
    rocks.receiveShadow = true;
    g.add(rocks);
    const sign = makeSign(t('🔥 回到營火'));
    sign.position.set(0, 3.2, ONSEN_R + 4.5); // 放在鏡頭後面：剛走進來不擋畫面，走回去的時候才看到
    g.add(sign);
    return { g, sign, far, ground };
  }
  const free = (g) =>
    g.traverse((o) => {
      if (o.isMesh || o.isSprite) {
        if (o.isMesh) o.geometry.dispose();
        for (const m of [o.material].flat()) m.map?.dispose(), m.dispose();
        o.dispose?.();
      }
    });

  /** 這一段該是工地還是溫泉；開幕那一刻，裡面的人會看到整個換掉 */
  function build() {
    const open = (view?.stage ?? 0) >= 3;
    if (site && site.open === open) return;
    site?.dispose();
    colliders.length = occluders.length = 0;
    site = (open ? createOnsenValley : createOnsenSite)(group, colliders, occluders, { lowFx });
    site.open = open;
    if (!open) return;
    const look = seasonLook();
    room.fog.color.set(look.fog);
    room.background.set(look.fog);
    stuff.far.color.set(look.far);
    stuff.ground.color.set(look.ground);
  }

  const resolve = makeResolver(colliders, { type: 'circle', r: ONSEN_R });
  const tmp = new THREE.Vector3();
  /** 別人泡在池子裡、坐在足湯椅上的高度 */
  const heightAt = () => 0;
  heightAt.seat = (x, z) => room.seatAt(x, z)?.h ?? null;

  const room = {
    id: 'onsen',
    label: t('♨️ 溫泉谷'),
    group,
    fog: new THREE.FogExp2(0x46587a, 0.026),
    background: new THREE.Color(0x3a4a6c),
    outdoor: true,
    occluders,
    entrances: [{ to: 'forest_main', x: 0, z: ONSEN_R - 0.5, r: 0.85, label: t('回到營火') }],
    spawn: { x: 0, z: ONSEN_R - 2.9, ry: Math.PI, camYaw: 0, camPitch: 0.36 },
    cameraDistance: 6.2,
    audio: { fire: 0, wind: 0.45, ambient: 1, water: 0.55, music: 0.6, song: 0 },
    resolveCollision(pos, r) {
      if (seats.snap(pos)) return void (wet = seats.seatedOn());
      pos.y = 0;
      if (wet) {
        // 起來：站到池子外面（外面被擋住就走踏腳石那邊上來）
        const o = tmp.set(wet.out.x, 0, wet.out.z);
        resolve(o, r);
        const ok = dist(o, wet.out) < 0.5;
        pos.set(ok ? o.x : 1.3, 0, ok ? o.z : 0.2);
        wet = null;
      }
      resolve(pos, r);
    },
    /** 自己正在泡的位子（沒有就 null） */
    soaking: () => (isOpenNow() ? seats.seatedOn() : null),
    /** 跟別人同一瞬間坐到同一格：換到同一個池子的下一個空位（沒有空位就不動） */
    moveSeat(actions) {
      const on = seats.seatedOn();
      if (!on) return;
      let best = null;
      for (const s of seats.seats) if (s !== on && s.kind === on.kind && (!best || dist(s, on) < dist(best, on)) && !room.seatTaken?.(s)) best = s;
      if (best) actions.sit(best);
    },
    /** 別人坐在哪個位子 */
    seatAt: (x, z) => (isOpenNow() ? (seats.seats.find((s) => Math.hypot(s.x - x, s.z - z) < 0.4) ?? null) : null),
    heightAt,
    seatTaken: null,
    onSalt: null,
    onEgg: null,
    onMilk: null,
    onNames: null,
    /** 木牌上的名字 */
    setNames: (r) => site?.setNames?.(r),
    /** main 接：按 E 捐東西 */
    onGive: null,
    /** main 接：開幕那一刻人在裡面（站在池子的位置要移出來） */
    onOpened: null,
    get stage() {
      return view?.stage ?? 0;
    },
    enter() {
      if (stuff) return;
      stuff = buildLand();
      group.add(stuff.g);
      build();
      if (view) site.set?.(view);
    },
    leave() {
      if (!stuff) return;
      site.dispose();
      SIGNS.delete(stuff.sign);
      NEAR_FADE.delete(stuff.sign);
      stuff.g.removeFromParent();
      free(stuff.g);
      colliders.length = occluders.length = 0;
      stuff = site = null;
      wet = null;
    },
    set(v) {
      if (!v?.on) return;
      view = v;
      if (!stuff) return;
      const was = site.open;
      build();
      if (site.open && !was) room.onOpened?.();
      site.set?.(v);
    },
    cheer: () => site?.cheer(),
    nearBox: (p) => (view?.stage ?? 0) < 3 && Math.hypot(p.x - ONSEN_BOX.x, p.z - ONSEN_BOX.z) < 2.3,
    onAction(name, actions) {
      seats.track(actions);
      if (seats.seatedOn()) {
        if (name === 'interact') {
          if (seats.seatedOn().kind === 'big' && saltOn()) room.onSalt?.();
          else actions.stop();
        }
        return ['interact', 'roast', 'blanket', 'stargaze'].includes(name); // 泡湯的時候這些先不理（不然會站到水面上）
      }
      if (actions.state !== 'free') return false;
      if (name === 'roast') {
        actions.hud.toast(t('這裡不能生火，回營火再烤棉花糖吧 🔥'));
        return true;
      }
      if (name === 'interact') {
        const p = actions.player.position;
        if (room.nearBox(p)) return room.onGive?.(), true;
        if (nearEgg(p)) return room.onEgg?.(), true;
        if (nearMilk(p)) return room.onMilk?.(), true;
        if (nearNames(p)) return room.onNames?.(), true;
        const s = freeSeat(p);
        if (s === 'full') actions.hud.toast(t('這裡坐滿了，換個位置吧 ♨️'));
        else if (s) actions.sit(s), site.cheer();
        return true;
      }
      return false;
    },
    interactHint(actions) {
      if (!actions?.player) return null;
      seats.track(actions);
      const on = seats.seatedOn();
      if (on) return on.kind === 'big' && saltOn() ? ['🧴', t('入浴劑')] : ['🧍', t('起身')];
      if (actions.state !== 'free') return null;
      const p = actions.player.position;
      if (room.nearBox(p)) return ['🎁', t('捐東西')];
      if (nearEgg(p)) return ['🥚', t('溫泉蛋')];
      if (nearMilk(p)) return ['🥛', t('喝牛奶')];
      if (nearNames(p)) return ['🪵', t('看名字')];
      const s = freeSeat(p);
      return s ? ['♨️', s.kind === 'foot' ? t('泡腳') : t('泡湯')] : null;
    },
    prompt(actions) {
      const p = actions.player.position;
      if (room.nearBox(p)) return t('<kbd>E</kbd> 🎁 捐松果、捐東西，一起蓋溫泉');
      if (nearEgg(p)) return t('<kbd>E</kbd> 🥚 溫泉蛋');
      if (nearMilk(p)) return t('<kbd>E</kbd> 🥛 湯上牛奶');
      if (nearNames(p)) return t('<kbd>E</kbd> 🪵 看開湯元老的名字');
      const s = freeSeat(p);
      return s ? (s.kind === 'foot' ? t('<kbd>E</kbd> ♨️ 泡腳') : t('<kbd>E</kbd> ♨️ 泡湯')) : null;
    },
    update(dt, time, camera, actions) {
      site?.update(dt, time, camera, actions?.player?.position);
    },
  };
  return room;
}

/** 🚧 營火廣場上的小門口：兩根木柱＋招牌＋三角錐；1/4 才蓋。open＝開幕以後：竹籬笆、石燈籠、當季的花葉 */
export function buildOnsenGate(open = false) {
  const { leaf, snow } = seasonLook();
  const k = kit();
  let sd = 5;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (const s of [-1, 1]) {
    k.cyl(0.1, 0.13, 2.5, 0xa9754a, s * 1.2, 1.25, 0, { seg: 9 });
    k.ball(0.15, 0xffdfa6, s * 0.92, 1.92, 0.05, { s: [1, 1.2, 1] });
    for (const q of [-1, 1]) k.cyl(0.075, 0.075, 0.04, 0x3a2a22, s * 0.92, 1.92 + q * 0.17, 0.05, { seg: 9 });
    if (open) {
      k.box(0.3, 0.1, 0.3, 0x9a9da2, s * 1.62, 0.05, 0.5);
      k.cyl(0.08, 0.1, 0.42, 0x9a9da2, s * 1.62, 0.3, 0.5, { seg: 8 });
      k.box(0.24, 0.2, 0.24, 0xffe0a0, s * 1.62, 0.6, 0.5);
      k.add(new THREE.ConeGeometry(0.27, 0.2, 4), 0x7b7f87, s * 1.62, 0.79, 0.5, { r: [0, Math.PI / 4, 0] });
      for (let i = 0; i < 4; i++) k.cyl(0.06, 0.06, 0.9 + (i % 2) * 0.1, i % 3 ? 0xc9b36a : 0xb59d52, s * (1.5 + i * 0.27), 0.47, -0.1, { seg: 6 });
      k.box(1.1, 0.06, 0.05, 0x7a5236, s * 1.9, 0.66, -0.02);
      [[1.28, 2.62, 0.26], [1.02, 2.72, 0.2], [1.5, 2.46, 0.2]].forEach(([x, y, r], i) => k.add(rockGeo(rnd, r, 1), leaf[i], s * x, y, 0.06, { s: [1.15, 0.8, 1] }));
      continue;
    }
    k.add(new THREE.ConeGeometry(0.18, 0.55, 11), 0xf47a2a, s * 1.62, 0.3, 0.5);
    k.cyl(0.11, 0.135, 0.1, 0xffffff, s * 1.62, 0.31, 0.5, { seg: 11 });
    k.box(0.4, 0.05, 0.4, 0xf47a2a, s * 1.62, 0.025, 0.5);
    for (let i = 0; i < 4; i++) k.box(0.18, 0.85 + (i % 2) * 0.1, 0.06, i % 2 ? 0xcf9f6c : 0xc08e5c, s * (1.5 + i * 0.27), 0.45, -0.1);
    k.box(1.1, 0.08, 0.05, 0x7a5236, s * 1.9, 0.6, -0.14);
  }
  k.box(3.0, 0.16, 0.22, 0x7a5236, 0, 2.5, 0);
  k.box(2.6, 0.12, 0.16, 0x7a5236, 0, 2.14, 0);
  for (let i = 0; i < 4; i++) k.cyl(0.32, 0.36, 0.06, [0x8d9096, 0x7b7f87][i % 2], Math.sin(i * 2) * 0.14, 0.03, 1.5 - i * 0.7, { seg: 7 });
  for (const [x, z, r] of [[-1.7, -0.6, 0.35], [1.9, -0.7, 0.42], [2.4, -0.4, 0.26], [-2.3, -0.5, 0.3]]) k.add(rockGeo(rnd, r), 0x868b93, x, r * 0.5, z);
  const m = k.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0x2a1c10 }));
  if (snow) snowCap(m.geometry);
  m.castShadow = m.receiveShadow = true;
  for (const s of [-1, 1]) {
    const g = new GlowLight(0xffb765, 3.4, 4.6);
    g.position.set(s * 0.92, 1.92, 0.15);
    m.add(g);
  }
  return m;
}
