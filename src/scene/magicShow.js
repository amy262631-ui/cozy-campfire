import * as THREE from 'three';
import { OUTFIT_BY_ID, colorOf, splitColor } from '../game/outfits.js';

/**
 * 🪄 魔法裝在營火魔法陣出現時的特殊動作（作者 12/24「廚師服裝料理有特殊動作，魔法裝是否在營火魔法陣出現時有特殊動作」）
 *   觸發：營火旁 3 人一起拜拜 → 伺服器送 magicCircle（scene/magicCircle.js）→ 旁邊穿愛心魔法洋裝的人自己演，每個人的手機各自播，不用多傳東西
 *   只穿洋裝＝舉手轉一圈、灑星星愛心；全套（洋裝＋髮夾＋魔杖）＝飄起來轉圈、魔杖射出一道光
 *   兩個人以上＝光連到營火上面、升起一顆大愛心；約 5 秒，一走動就停；純好看，沒有松果
 *   ⚡ 平常什麼都沒有；播完馬上收掉（形狀、材質留著下次重複用，只有一份）
 */
const { PI } = Math;
const DUR = 5.4;
const NEAR = 9; // 離營火幾公尺內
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
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, ...o });

/** 這個角色有沒有穿：0 沒有、1 只有洋裝、2 全套 */
export function magicLook(fox) {
  const w = fox?.wearNow ?? {};
  const id = (k) => splitColor(w[k] ?? '')[0];
  if (id('coat') !== DRESS) return 0;
  return id('clip') === 'hm_clip' && id('hand') === 'hm_wand' ? 2 : 1;
}

/** 一個人的表演；at()＝腳的位置 */
function perform(fox, at, parent, lowFx) {
  const G = shared();
  const full = magicLook(fox) === 2;
  const [, ci] = splitColor(fox.wearNow.coat);
  const o = colorOf(OUTFIT_BY_ID[DRESS], ci);
  const g = new THREE.Group();
  parent.add(g);
  const nS = lowFx ? 10 : full ? 20 : 14;
  const nH = lowFx ? 6 : full ? 12 : 8;
  const mats = [new THREE.MeshBasicMaterial({ color: 0xffe08a, side: THREE.DoubleSide, transparent: true, fog: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.c1).lerp(new THREE.Color(0xffffff), 0.2), side: THREE.DoubleSide, transparent: true, fog: false })];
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
  const put = (m, n, i, k, r0) => {
    // 從裙邊一圈一圈往上飄，愈高愈外面、最後變小
    const f = ((i * 0.381 + t * 0.42) % 1);
    const a = i * 2.4 + t * 2.2;
    const r = r0 + f * 0.75;
    d.position.set(Math.cos(a) * r, 0.18 + f * (full ? 1.9 : 1.35) + lift * 0.6, Math.sin(a) * r);
    d.rotation.set(0, t * 2 + i, Math.sin(t * 3 + i) * 0.4);
    d.scale.setScalar(Math.max(0.0001, (0.045 + (i % 3) * 0.014) * k * Math.sin(f * PI)));
    d.updateMatrix();
    m.setMatrixAt(n, d.matrix);
  };
  let lift = 0;
  const me = {
    fox,
    full,
    env: 0,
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
      lift = full ? e * (0.42 + Math.sin(t * 2.4) * 0.04) : e * Math.abs(Math.sin(clamp((t - 0.5) / 2) * PI)) * 0.1;
      const s = full ? ease(clamp((t - 0.7) / 3.7)) * 2 : ease(clamp((t - 0.5) / 1.7));
      fox.magic = e > 0.001 ? { e, lift, spin: s * PI * 2, full } : null;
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
        beam.scale.set(0.7 + 0.3 * Math.sin(t * 9), 3.4 * k, 0.7 + 0.3 * Math.sin(t * 9));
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

/** 兩個人以上：營火上面升起一顆大愛心，每個人的光連過去 */
function together(list, parent) {
  const G = shared();
  const g = new THREE.Group();
  const hm = new THREE.MeshBasicMaterial({ color: 0xff6fa8, transparent: true, fog: false });
  const h = new THREE.Mesh(G.big, hm);
  const gm = glow(0xff8ab8);
  const halo = new THREE.Mesh(G.big, gm);
  const lm = glow(0xff8fc0, { opacity: 0 });
  const links = new THREE.InstancedMesh(G.link, lm, list.length);
  links.frustumCulled = false;
  g.add(h, halo, links);
  parent.add(g);
  const d = new THREE.Object3D();
  const v = new THREE.Vector3();
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const on = list.filter((x) => x.env > 0.02).length;
      const e = ease(clamp((t - 1.2) / 1)) * ease(clamp((DUR - t) / 0.7)) * (on >= 2 ? 1 : 0.0001);
      h.position.set(0, 2.4 + e * 0.7 + Math.sin(t * 2) * 0.05, 0);
      h.rotation.y = t * 1.1;
      const s = Math.max(0.0001, e * (0.42 + Math.max(0, Math.sin(t * 6)) * 0.05)); // 噗通噗通
      h.scale.setScalar(s);
      hm.opacity = 0.95;
      halo.position.copy(h.position);
      halo.rotation.copy(h.rotation);
      halo.scale.setScalar(s * 1.25);
      gm.opacity = 0.16 * e;
      lm.opacity = 0.5 * e;
      list.forEach((x, i) => {
        v.copy(h.position).sub(x.tip);
        const len = v.length() || 1;
        d.position.copy(x.tip);
        d.quaternion.setFromUnitVectors(UP, v.divideScalar(len));
        const k = x.env * ease(clamp((t - 1.2) / 0.7));
        d.scale.set(Math.max(0.0001, k), Math.max(0.0001, len * k), Math.max(0.0001, k));
        d.updateMatrix();
        links.setMatrixAt(i, d.matrix);
      });
      links.instanceMatrix.needsUpdate = true;
    },
    drop() {
      g.removeFromParent();
      links.dispose();
      for (const m of [hm, gm, lm]) m.dispose();
    },
  };
}

/**
 * @param {{ net, parent, people: () => { fox, at: () => THREE.Vector3 }[], inForest: () => boolean, lowFx?: boolean, sfx?: () => void }} o
 *   people＝自己排第一個，再來是附近的人
 */
export function initMagicShow({ net, parent, people, inForest, lowFx = false, sfx }) {
  let list = [];
  let heart = null;
  let wait = 0;
  const stop = () => {
    for (const x of list) x.drop();
    heart?.drop();
    list = [];
    heart = null;
  };
  net.on('magicCircle', () => inForest() && !list.length && (wait = 1.1)); // 魔法陣先浮出來，再開始演
  return {
    get busy() {
      return list.length;
    },
    update(dt) {
      if (wait > 0 && (wait -= dt) <= 0) {
        const who = people().filter(({ fox, at }) => magicLook(fox) && Math.hypot(at()?.x ?? 99, at()?.z ?? 99) < NEAR).slice(0, MAX);
        list = who.map(({ fox, at }) => perform(fox, at, parent, lowFx || who.length > 4));
        if (list.length > 1) heart = together(list, parent);
        if (list.length) sfx?.();
      }
      if (!list.length) return;
      if (!inForest()) return stop();
      const all = list;
      for (const x of list) if (!x.done && !x.update(dt)) (x.done = true), (x.env = 0), (x.fox.magic = null);
      heart?.update(dt);
      if (all.every((x) => x.done)) stop();
    },
  };
}
