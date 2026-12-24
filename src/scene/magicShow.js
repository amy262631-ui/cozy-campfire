import * as THREE from 'three';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';

/**
 * 🪄 魔法裝拜拜的特殊動作（作者 12/24「廚師服裝料理有特殊動作，魔法裝是否在營火魔法陣出現時有特殊動作」）
 *   觸發（12/24 06:34 作者「招式觸發不會太嚴苛吧」→ 放寬）：
 *     ① 穿愛心魔法洋裝，自己 🙏 拜拜就會演（12/24 20:20 作者：每張地圖都可以；帳篷、樹屋裡飄低一點不穿屋頂）；演完可以馬上再來，不用等
 *     ② 營火旁：另一個穿洋裝的人 20 秒內也拜拜 → 兩個人一起演、升起大愛心
 *     ③ 3 人魔法陣（伺服器送 magicCircle）→ 旁邊穿洋裝的人全部一起演
 *   每個人的手機看到「誰在拜拜」就自己播，不用多傳東西
 *   只穿洋裝＝舉手轉一圈、灑星星愛心；全套（洋裝＋髮夾＋魔杖）＝飄起來轉圈、魔杖射出一道光
 *   營火旁聯合（12/24 20:32 作者「模擬圖可以…四人」）：2 人＝光連到營火上面、升起一顆大愛心；3 人＝愛心變大＋小愛心繞圈；4 人以上＝最後整個廣場下愛心雨
 *   約 5 秒，一走動就停；純好看，沒有松果
 *   ⚡ 平常什麼都沒有；播完馬上收掉；旁邊有人穿洋裝時先把材質準備好（warm），演的那一刻才不會頓
 */
const { PI } = Math;
const DUR = 5.4;
const NEAR = 9; // 離營火幾公尺內
const PAIR = 20; // 幾秒內兩個人都拜拜就算一起
const RING = 3; // 幾個人：愛心變大＋小愛心繞圈
const RAIN = 4; // 幾個人：愛心雨
const RAIN_SEC = 5.2;
const COLS = [0xff8fb8, 0xffd070, 0x8cc4ff, 0xc09cff].map((c) => new THREE.Color(c));
const MAX = 8; // 最多幾個人一起演（太多人手機會卡）
const DRESS = 'hm_dress';
const UP = new THREE.Vector3(0, 1, 0);
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));

let S = null;
function shared() {
  if (S) return S;
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5;
    const r = i % 2 ? 0.45 : 1;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.9);
  heart.bezierCurveTo(-0.55, -0.45, -1.05, -0.05, -0.95, 0.4);
  heart.bezierCurveTo(-0.85, 0.85, -0.25, 0.95, 0, 0.5);
  heart.bezierCurveTo(0.25, 0.95, 0.85, 0.85, 0.95, 0.4);
  heart.bezierCurveTo(1.05, -0.05, 0.55, -0.45, 0, -0.9);
  const big = new THREE.ExtrudeGeometry(heart, { depth: 0.5, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 3, curveSegments: 12 });
  big.center();
  // 光柱：下面亮、上面淡掉（顏色寫在頂點，疊加發光）
  const beam = new THREE.CylinderGeometry(0.15, 0.03, 1, 14, 6, true);
  beam.translate(0, 0.5, 0);
  const n = beam.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.fill(Math.max(0, 1 - beam.attributes.position.getY(i)) ** 1.4, i * 3, i * 3 + 3);
  beam.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const link = new THREE.CylinderGeometry(0.014, 0.014, 1, 6, 1, true);
  link.translate(0, 0.5, 0);
  S = { star: new THREE.ShapeGeometry(star), heart: new THREE.ShapeGeometry(heart, 8), big, beam, link };
  return S;
}
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, forceSinglePass: true, ...o }); // forceSinglePass：正反面一次畫完，不然每張畫面多畫一遍
const flat = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, fog: false, forceSinglePass: true });

/** 這個角色有沒有穿：0 沒有、1 只有洋裝、2 全套 */
export function magicLook(fox) {
  const w = fox?.wearNow ?? {};
  const id = (k) => splitColor(w[k] ?? '')[0];
  if (id('coat') !== DRESS) return 0;
  return id('clip') === 'hm_clip' && id('hand') === 'hm_wand' ? 2 : 1;
}

/** 一個人的表演；at()＝腳的位置 */
function perform(fox, at, parent, lowFx, inside = false) {
  const G = shared();
  const full = magicLook(fox) === 2;
  const [, ci] = splitColor(fox.wearNow.coat);
  const o = colorOf(OUTFIT_BY_ID[DRESS], ci);
  const g = new THREE.Group();
  parent.add(g);
  const nS = lowFx ? 10 : full ? 20 : 14;
  const nH = lowFx ? 6 : full ? 12 : 8;
  const mats = [flat(0xffe08a), flat(new THREE.Color(o.c1).lerp(new THREE.Color(0xffffff), 0.2))];
  const stars = new THREE.InstancedMesh(G.star, mats[0], nS);
  const hearts = new THREE.InstancedMesh(G.heart, mats[1], nH);
  stars.frustumCulled = hearts.frustumCulled = false;
  g.add(stars, hearts);
  let beam = null;
  if (full) {
    mats.push(glow(new THREE.Color(o.c1).lerp(new THREE.Color(0xffffff), 0.35), { vertexColors: true }));
    beam = new THREE.Mesh(G.beam, mats[2]);
    g.add(beam);
  }
  const d = new THREE.Object3D();
  const tip = new THREE.Vector3();
  let t = 0;
  let cut = 0; // 走動了：提早收
  let p0 = null;
  const mg = { e: 0, lift: 0, spin: 0, full }; // 重複用同一個，不要每張畫面都生新的
  const put = (m, n, i, k, r0) => {
    // 從裙邊一圈一圈往上飄，愈高愈外面、最後變小
    const f = ((i * 0.381 + t * 0.42) % 1);
    const a = i * 2.4 + t * 2.2;
    const r = r0 + f * 0.75;
    d.position.set(Math.cos(a) * r, 0.18 + f * (inside ? 1.2 : full ? 1.9 : 1.35) + lift * 0.6, Math.sin(a) * r);
    d.rotation.set(0, t * 2 + i, Math.sin(t * 3 + i) * 0.4);
    d.scale.setScalar(Math.max(0.0001, (0.045 + (i % 3) * 0.014) * k * Math.sin(f * PI)));
    d.updateMatrix();
    m.setMatrixAt(n, d.matrix);
  };
  const up = inside ? 0.3 : 1; // ⛺ 室內：飄低一點、光短一點，不穿出屋頂
  let lift = 0;
  const me = {
    fox,
    full,
    env: 0,
    again: false, // 演完接著再演一次
    get left() {
      return DUR - t;
    },
    tip,
    update(dt) {
      t += dt;
      const p = at();
      if (p) {
        p0 ??= p.clone();
        if (!cut && Math.hypot(p.x - p0.x, p.z - p0.z) > 0.35) cut = t; // 走掉了
        g.position.set(p.x, p.y, p.z);
      } else if (!cut) cut = t;
      const e = ease(clamp(t / 0.6)) * ease(clamp((DUR - t) / 0.8)) * (cut ? clamp(1 - (t - cut) / 0.3) : 1);
      me.env = e;
      lift = full ? e * (0.42 + Math.sin(t * 2.4) * 0.04) * up : e * Math.abs(Math.sin(clamp((t - 0.5) / 2) * PI)) * 0.1;
      const s = full ? ease(clamp((t - 0.7) / 3.7)) * 2 : ease(clamp((t - 0.5) / 1.7));
      mg.e = e;
      mg.lift = lift;
      mg.spin = s * PI * 2;
      fox.magic = e > 0.001 ? mg : null;
      for (let i = 0; i < nS; i++) put(stars, i, i, e * 1.25, 0.42);
      for (let i = 0; i < nH; i++) put(hearts, i, i + 0.5, e * 1.15, 0.5);
      stars.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
      if (fox.outfit?.hand?.visible) fox.outfit.hand.getWorldPosition(tip);
      else tip.set(g.position.x, g.position.y + 1.2, g.position.z);
      parent.worldToLocal(tip);
      tip.y += 0.3;
      if (beam) {
        const k = ease(clamp((t - 1.1) / 0.6)) * e;
        beam.visible = k > 0.01;
        beam.position.copy(tip).sub(g.position);
        beam.scale.set(0.7 + 0.3 * Math.sin(t * 9), (inside ? 0.9 : 3.4) * k, 0.7 + 0.3 * Math.sin(t * 9));
        beam.material.opacity = 0.42 * k;
      }
      return t < DUR && !(cut && t - cut > 0.32);
    },
    drop() {
      fox.magic = null;
      g.removeFromParent();
      stars.dispose();
      hearts.dispose();
      for (const m of mats) m.dispose();
    },
  };
  return me;
}

/** 一群彩色小愛心（一次畫完） */
function hearts(n) {
  const m = new THREE.InstancedMesh(shared().heart, flat(0xffffff), n);
  for (let i = 0; i < n; i++) m.setColorAt(i, COLS[i % COLS.length]);
  m.frustumCulled = false;
  return m;
}
const rnd = (i, k) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5;
  return x - Math.floor(x);
};
/** 🌧️ 愛心雨：慢慢飄下來、落地縮小不見；大家停下來了也會下完 */
function heartRain(parent, lowFx) {
  const n = lowFx ? 45 : 100;
  const m = hearts(n);
  const d = new THREE.Object3D();
  let t = 0;
  const me = {
    update(dt) {
      t += dt;
      for (let i = 0; i < n; i++) {
        const u = clamp((t - rnd(i, 1) * 2) / (2.4 + rnd(i, 2) * 0.8)); // 每顆晚一點點開始
        const a = rnd(i, 3) * PI * 2;
        const q = 0.8 + Math.sqrt(rnd(i, 4)) * 6.4;
        d.position.set(Math.cos(a) * q + Math.sin(t * 1.6 + i) * 0.22, 5.4 * (1 - u) + 0.06, Math.sin(a) * q);
        d.rotation.set(Math.sin(t * 1.3 + i) * 0.4, t * (0.8 + rnd(i, 5)) + i, Math.sin(t * 1.8 + i * 2) * 0.45);
        d.scale.setScalar(Math.max(0.0001, (0.07 + rnd(i, 6) * 0.06) * clamp(u * 8) * clamp((1 - u) * 7)));
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      return t < RAIN_SEC;
    },
    drop() {
      m.removeFromParent();
      m.dispose();
      m.material.dispose();
    },
  };
  me.update(0);
  parent.add(m);
  return me;
}

/** 兩個人以上：營火上面升起一顆大愛心，每個人的光連過去（人來人去都可以，少於 2 個人就慢慢收） */
function together(parent) {
  const G = shared();
  const g = new THREE.Group();
  const hm = new THREE.MeshBasicMaterial({ color: 0xff6fa8, transparent: true, fog: false, opacity: 0.95 });
  const h = new THREE.Mesh(G.big, hm);
  const gm = glow(0xff8ab8);
  const halo = new THREE.Mesh(G.big, gm);
  const lm = glow(0xff8fc0, { opacity: 0 });
  const links = new THREE.InstancedMesh(G.link, lm, MAX);
  links.frustumCulled = false;
  g.add(h, halo, links);
  parent.add(g);
  const d = new THREE.Object3D();
  const v = new THREE.Vector3();
  let t = 0;
  let k = 0;
  let rk = 0; // 3 個人以上：小愛心繞圈＋愛心變大
  let ring = null;
  return {
    n: 0, // 現在幾個人一起演
    update(dt, acts) {
      t += dt;
      let on = 0;
      for (const x of acts.values()) if (x.fire && x.env > 0.3) on++;
      this.n = on;
      rk = clamp(rk + (on >= RING ? dt / 0.9 : -dt / 0.6));
      if (rk > 0 && !ring) g.add((ring = hearts(10)));
      k = clamp(k + (on >= 2 ? dt / 1.1 : -dt / 0.6));
      const e = ease(k);
      const re = ease(rk) * e;
      h.position.set(0, 2.4 + e * 0.7 + re * 0.25 + Math.sin(t * 2) * 0.05, 0);
      h.rotation.y = Math.sin(t * 0.9) * 0.7; // 左右搖，不要轉到側面看不出是愛心
      const s = Math.max(0.0001, e * (0.42 + Math.max(0, Math.sin(t * 6)) * 0.05) * (1 + re * 0.45)); // 噗通噗通
      h.scale.setScalar(s);
      halo.position.copy(h.position);
      halo.rotation.copy(h.rotation);
      halo.scale.setScalar(s * 1.25);
      gm.opacity = 0.16 * e;
      lm.opacity = 0.5 * e;
      if (ring) {
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * PI * 2 + t * 0.9;
          d.position.set(Math.cos(a) * 1.4 * re, h.position.y + Math.sin(a * 2 + t) * 0.16, Math.sin(a) * 1.4 * re);
          d.rotation.set(0, PI / 2 - a, Math.sin(t * 2 + j) * 0.3);
          d.scale.setScalar(Math.max(0.0001, 0.13 * re));
          d.updateMatrix();
          ring.setMatrixAt(j, d.matrix);
        }
        ring.instanceMatrix.needsUpdate = true;
      }
      let i = 0;
      for (const x of acts.values()) {
        if (!x.fire) continue; // 離營火遠的自己演，不連過去
        v.copy(h.position).sub(x.tip);
        const len = v.length() || 1;
        d.position.copy(x.tip);
        d.quaternion.setFromUnitVectors(UP, v.divideScalar(len));
        const w = Math.max(0.0001, x.env * e);
        d.scale.set(w, len * w, w);
        d.updateMatrix();
        links.setMatrixAt(i++, d.matrix);
      }
      links.count = i;
      links.instanceMatrix.needsUpdate = true;
    },
    drop() {
      g.removeFromParent();
      links.dispose();
      ring?.dispose();
      ring?.material.dispose();
      for (const m of [hm, gm, lm]) m.dispose();
    },
  };
}

/**
 * @param {{ net, parent, people: () => { id: string, fox, at: () => THREE.Vector3, praying: () => boolean }[], inForest: () => boolean, room: () => object, lowFx?: boolean, sfx?: () => void }} o
 *   people＝自己（id ''）排第一個，再來是其他人
 */
export function initMagicShow({ net, parent, people, inForest, room, lowFx = false, sfx }) {
  const acts = new Map(); // id → 正在演的
  const wait = new Map(); // id → 還有幾秒開始
  const prayed = new Map(); // id → 上次拜拜的時間（秒）
  let where = null; // 現在在哪張地圖（換地圖就收掉）
  let heart = null;
  let rain = null; // 🌧️ 愛心雨
  let rained = 0; // 上一場下完的時間（休息一下再下）
  let now = 0;
  let chk = 0;
  let warm = 0; // 0 還沒、1～4 準備中、5 好了
  let warmObj = null;
  const keep = []; // 準備用的材質留著（很小），之後每次演都直接用，不用重新準備
  const near = (p) => {
    const a = p.at();
    return !!a && Math.hypot(a.x, a.z) < NEAR;
  };
  const dressed = () => people().filter((p) => magicLook(p.fox) && p.at());
  const ready = () => (inForest() ? dressed().filter(near) : []); // 營火旁的（大愛心、魔法陣用）
  const book = (id, sec) => {
    const a = acts.get(id);
    if (a) {
      if (a.left < 3) a.again = true; // 快演完了才有新朋友加入 → 接著再演一次
    } else if (!wait.has(id)) wait.set(id, sec);
  };
  const stop = () => {
    for (const x of acts.values()) x.drop();
    acts.clear();
    wait.clear();
    heart?.drop();
    heart = null;
    rain?.drop();
    rain = null;
  };
  net.on('magicCircle', () => {
    if (!inForest()) return;
    for (const p of ready()) book(p.id, 1.1); // 魔法陣先浮出來，再開始演
  });
  const warmStep = () => {
    warmObj?.removeFromParent();
    warmObj?.dispose?.();
    warmObj = null;
    if (++warm > 4) return;
    const G = shared();
    if (warm === 4) {
      warmObj = hearts(1); // 彩色小愛心（繞圈、愛心雨）
      keep.push(warmObj.material);
    } else {
      const m = warm === 1 ? flat(0xffffff) : warm === 2 ? glow(0xffffff, { vertexColors: true }) : new THREE.MeshBasicMaterial({ transparent: true, fog: false });
      keep.push(m);
      warmObj = warm === 1 ? new THREE.InstancedMesh(G.star, m, 1) : new THREE.Mesh(warm === 2 ? G.beam : G.big, m);
    }
    if (warm === 1 || warm === 4) warmObj.setMatrixAt(0, new THREE.Matrix4());
    warmObj.scale.setScalar(0.0001);
    warmObj.frustumCulled = false;
    parent.add(warmObj);
  };
  return {
    get busy() {
      return acts.size;
    },
    /** 有人開始 🙏 拜拜（自己 id＝''） */
    pray(id) {
      if (!dressed().some((p) => p.id === id)) return;
      const all = ready();
      if (!all.some((p) => p.id === id)) return book(id, 0.9); // 不在營火旁：自己演
      prayed.set(id, now);
      book(id, 0.9); // 先拜一下再飄起來
      for (const p of all) if (p.id !== id && now - (prayed.get(p.id) ?? -99) < PAIR) book(p.id, 0.9);
    },
    update(dt) {
      now += dt;
      if ((chk += dt) > 0.5 && warm < 5) {
        chk = 0;
        if (warm || people().some((p) => magicLook(p.fox))) warmStep();
      }
      if (where !== room()) (where = room()), prayed.clear(), stop();
      if (rain && !rain.update(dt)) rain.drop(), (rain = null), (rained = now);
      if (!acts.size && !wait.size) return;
      for (const [id, s] of wait) {
        if (s > dt) {
          wait.set(id, s - dt);
          continue;
        }
        wait.delete(id);
        const p = acts.size < MAX && dressed().find((q) => q.id === id);
        if (!p) continue;
        const a = perform(p.fox, p.at, parent, lowFx || acts.size > 3, !where?.outdoor || (where.cameraDistance ?? 7) < 6);
        a.fire = inForest() && near(p);
        a.praying = p.praying;
        acts.set(id, a);
        if (id === '') sfx?.();
      }
      for (const [id, x] of acts) {
        if (x.update(dt)) continue;
        x.drop();
        acts.delete(id);
        if (x.again || x.praying()) wait.set(id, 0.1); // 一直在拜就一直演
      }
      if (!heart && [...acts.values()].filter((x) => x.fire).length > 1) heart = together(parent);
      heart?.update(dt, acts);
      // 4 個人以上：演到最後 2 秒開始下
      if (!rain && heart?.n >= RAIN && now - rained > 2 && [...acts.values()].some((x) => x.fire && x.env > 0.3 && x.left < 2.2)) rain = heartRain(parent, lowFx);
      if (!acts.size) {
        heart?.drop();
        heart = null;
      }
      if (prayed.size > 60) for (const [k, at] of prayed) if (now - at > PAIR) prayed.delete(k);
    },
  };
}
