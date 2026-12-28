import * as THREE from 'three';
import { shrimpOpen, POND, BAIT_STALL, POND_SIGN, POND_GRILL, NEAR_STALL, pondSeat, POND_SEATS } from '../game/shrimpPond.js';
import { t } from '../i18n/i18n.js';
import { buildAquaCreature } from './aquaModels.js';

/**
 * 🎣 湖畔釣蝦場的場地（作者 12/12；1/15 開；規則在 game/shrimpPond.js）
 *   岸上右後方：木框方池＋紅白條紋遮雨棚＋一串黃色燈泡＋塑膠椅（台灣釣蝦場的感覺）
 *   旁邊：🏪 餌料攤、🪧 告示牌（教學、排行榜）、🔥 烤蝦爐（有人在烤會冒煙）
 *   createShrimpPondLayer(group) → { colliders, near(pos), prompt(pos), hint(pos), smoke(), update(dt, t) }
 */
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
/** 放好位置（position 不能用 Object.assign 蓋掉） */
const at = (m, x, y, z, rz = 0) => (m.position.set(x, y, z), (m.rotation.z = rz), m);

function textTex(lines, w = 256, h = 128, bg = '#f4e6c8', fg = '#4a2e1a') {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  lines.forEach(([s, size, y]) => {
    x.font = `900 ${size}px system-ui, "Noto Sans TC", sans-serif`;
    x.fillText(s, w / 2, y);
  });
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

function buildPond() {
  const g = new THREE.Group();
  const wood = lam(0x8a6040);
  const hw = POND.w / 2;
  const hd = POND.d / 2;
  // 池子：四邊木框＋水
  for (const z of [-hd, hd]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(POND.w + 0.24, 0.34, 0.12), wood), 0, 0.17, z));
  for (const x of [-hw, hw]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, POND.d), wood), x, 0.17, 0));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(POND.w, POND.d), new THREE.MeshStandardMaterial({ color: 0x2f6f78, emissive: 0x0a2226, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.24;
  g.add(water);
  // 遮雨棚：四根柱子＋紅白條紋棚子
  const pole = lam(0xd8d8d0);
  for (const x of [-hw - 0.35, hw + 0.35]) for (const z of [-hd - 0.35, hd + 0.35]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6), pole), x, 1.05, z));
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 8;
  const cx = cv.getContext('2d');
  for (let i = 0; i < 8; i++) {
    cx.fillStyle = i % 2 ? '#f4f0e6' : '#d8503a';
    cx.fillRect(i * 16, 0, 16, 8);
  }
  const stripe = new THREE.CanvasTexture(cv);
  stripe.colorSpace = THREE.SRGBColorSpace;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(POND.w + 0.9, 0.05, POND.d + 0.9), lam(0xffffff, { map: stripe, transparent: true }));
  roof.position.y = 2.12;
  roof.rotation.x = 0.06;
  g.add(roof);
  g.userData.roof = roof;
  // 一串黃色燈泡（沿著棚子前緣垂下來一點）
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  const bulbGeo = new THREE.SphereGeometry(0.045, 8, 6);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2a2420 });
  const pts = [];
  const bulbs = new THREE.Group(); // 一串燈泡（釣的時候先收起來，不擋鏡頭）
  g.add(bulbs);
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const x = -hw - 0.35 + u * (POND.w + 0.7);
    const y = 2.0 - Math.sin(u * Math.PI) * 0.22;
    pts.push(new THREE.Vector3(x, y, hd + 0.35));
    if (i % 2 === 1) bulbs.add(at(new THREE.Mesh(bulbGeo, bulbMat), x, y - 0.07, hd + 0.35));
  }
  bulbs.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  g.userData.bulbs = bulbs;
  // 塑膠椅（紅、藍交錯）：10 個固定座位上各一張，面向池子（作者 12/12）
  POND_SEATS.forEach((p, i) => {
    const c = new THREE.Group();
    const m = lam(i % 2 ? 0x3a7ad8 : 0xd84a3a);
    c.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), m), 0, 0.3, 0));
    c.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.04), m), 0, 0.46, 0.16));
    for (const lx of [-0.14, 0.14]) for (const lz of [-0.14, 0.14]) c.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), m), lx, 0.15, lz));
    c.position.set(p.x - POND.x, 0, p.z - POND.z);
    c.rotation.y = p.face + Math.PI; // 椅子模型面向 -z；轉到面向池子、椅背朝外
    g.add(c);
  });
  // 池底（深色，水半透明看起來比較深）
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(POND.w, POND.d), lam(0x183236));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.03;
  g.add(bottom);
  g.position.set(POND.x, 0, POND.z);
  return g;
}

function buildStall() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.45), lam(0x6a8aa8)), 0, 0.35, 0));
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.5), lam(0xe8e0d0)), 0, 0.72, 0));
  // 招牌「餌」
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: textTex([[t('🪱 釣蝦餌'), 58, 64]], 256, 128, '#ffe14a', '#5a2a10') }));
  sign.position.set(0, 1.35, 0.05);
  g.add(sign);
  for (const x of [-0.4, 0.4]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 5), lam(0x8a6040)), x, 1.0, 0));
  // 一排餌盒
  [0xc04a3a, 0x8a4a6a, 0xe8c87a].forEach((c, i) => g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), lam(c)), -0.25 + i * 0.25, 0.79, 0.05)));
  g.position.set(BAIT_STALL.x, 0, BAIT_STALL.z);
  g.rotation.y = 0.5;
  return g;
}

function buildSign() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), lam(0x8a6040)), 0, 0.65, 0));
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.05),
    [lam(0x6a4a30), lam(0x6a4a30), lam(0x6a4a30), lam(0x6a4a30), new THREE.MeshBasicMaterial({ map: textTex([[t('🎣 湖畔釣蝦場'), 34, 36], [t('教學・排行榜'), 26, 80], [t('按 E 看'), 22, 110]], 256, 128) }), lam(0x6a4a30)],
  );
  board.position.y = 1.25;
  g.add(board);
  g.position.set(POND_SIGN.x, 0, POND_SIGN.z);
  g.rotation.y = -0.5;
  return g;
}

function buildGrill() {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 14, 1, true, 0, Math.PI), lam(0x2a2a2a, { side: THREE.DoubleSide }));
  barrel.rotation.z = Math.PI / 2;
  barrel.rotation.y = Math.PI / 2;
  barrel.position.y = 0.62;
  g.add(barrel);
  for (const x of [-0.22, 0.22]) for (const z of [-0.15, 0.15]) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), lam(0x3a3a3a)), x, 0.3, z));
  // 炭火（暗紅、微微發光）
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.4), new THREE.MeshBasicMaterial({ color: 0xc8401a }));
  coal.position.y = 0.6;
  g.add(coal);
  // 鐵網上兩串蝦
  const sk = lam(0xe8703a);
  for (const z of [-0.08, 0.08]) {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.55, 4), lam(0xc8b080)), 0, 0.67, z, Math.PI / 2));
    for (const x of [-0.12, 0.02, 0.16]) {
      const s = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.014, 5, 8, Math.PI * 1.4), sk);
      s.position.set(x, 0.68, z);
      s.rotation.x = Math.PI / 2;
      g.add(s);
    }
  }
  g.position.set(POND_GRILL.x, 0, POND_GRILL.z);
  g.userData.coal = coal;
  return g;
}

/**
 * 🎣 作者 12/12「釣蝦的畫面不要那麼 2D」：釣的時候直接在 3D 池子裡看——
 *   真的浮標（紅白球）漂在水面、一條釣線連到竿子尖端；點一下、沉下去都在池子裡發生；冒泡泡、水波紋；
 *   拉起來的時候，那隻蝦（3D、照公分大小）從水裡被拉上來轉一圈
 *   物件都先做好重複用（每幀不 new），只有拉起來的那隻蝦每次做一隻、收起來時 dispose
 */
function createBaitRig(group, waterY) {
  const g = new THREE.Group();
  g.visible = false;
  group.add(g);
  // 浮標＋釣線（自己一組；別人的也用同一個做法，最多 10 組，先做好重複用）
  const stickMat = lam(0x2a2a2a);
  const halfTop = new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const halfBot = new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const stickGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.12, 5);
  // 作者 12/12「自己的浮標亮一點，怕跟別人的搞混」：自己的大一點、會發光、底下一圈黃光；別人的小一點、顏色淡、線也淡
  const myTop = new THREE.MeshBasicMaterial({ color: 0xff5a2a });
  const myBot = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const myLine = new THREE.LineBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95 });
  const otherTop = lam(0x9a6a60);
  const otherBot = lam(0xb8b4aa);
  const otherLine = new THREE.LineBasicMaterial({ color: 0xc8c8c8, transparent: true, opacity: 0.3 });
  function makeFloat(parent, me = false) {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(halfTop, me ? myTop : otherTop), new THREE.Mesh(halfBot, me ? myBot : otherBot), at(new THREE.Mesh(stickGeo, stickMat), 0, 0.09, 0));
    f.scale.setScalar(me ? 1.35 : 0.85);
    if (me) {
      // 自己的：底下一圈淡黃色的光（水面上）
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      const x = cv.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,240,170,0.9)');
      gr.addColorStop(1, 'rgba(255,240,170,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.01;
      f.add(halo);
    }
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const ln = new THREE.Line(geo, me ? myLine : otherLine);
    ln.frustumCulled = false;
    const box = new THREE.Group();
    box.add(f, ln);
    parent.add(box);
    return { box, f, geo };
  }
  const placeFloat = (o, x, z, dip, tipV, time, ph = 0) => {
    const bob = Math.sin(time * 3 + ph) * 0.008;
    o.f.position.set(x, waterY + 0.02 - dip * 0.09 + bob, z);
    o.f.visible = dip < 0.95;
    const p = o.geo.attributes.position;
    p.setXYZ(0, tipV.x, tipV.y, tipV.z);
    p.setXYZ(1, x, o.f.position.y + (o.f.visible ? 0.15 : 0), z);
    p.needsUpdate = true;
  };
  const mine = makeFloat(g, true);
  const flt = mine.f;
  // 別人的浮標（作者 12/12「看得到別人的浮標」）：id → { o, x, z, d, tx, tz, td, tip, at }
  const others = new Map();
  const pool = Array.from({ length: 10 }, () => {
    const o = makeFloat(group);
    o.box.visible = false;
    return o;
  });
  // 水波紋、泡泡
  const rings = Array.from({ length: 10 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 24), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    group.add(m);
    return { m, t: 1, big: false };
  });
  // 🫧 12/28 作者「不要像挖牡蠣沒泡泡」：原本 1.8 公分一顆、又大半在水裡，手機上根本看不到 → 一次一小串、大一點、浮出水面破掉帶一圈水紋
  const bubGeo = new THREE.SphereGeometry(1, 10, 8);
  const bubs = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(bubGeo, new THREE.MeshBasicMaterial({ color: 0xf2fcff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    group.add(m);
    return { m, t: 1, wait: 0, r: 0.03 };
  });
  let caught = null; // { obj, t, from, to }
  const tip = new THREE.Vector3();
  const pos = new THREE.Vector3();
  return {
    show(v) {
      g.visible = v;
    },
    /** 浮標位置（世界座標 x、z）、往下沉多少（0～1；1＝整個沉下去）、竿子尖端 */
    set(x, z, dip, rodTip, time) {
      tip.copy(rodTip);
      placeFloat(mine, x, z, dip, tip, time);
      pos.copy(flt.position);
    },
    /** 別人的浮標：on＝有掛餌；x、z 世界座標；dip 往下沉；tipV 他的竿子尖端 */
    setOther(id, on, x, z, dip, tipV) {
      let e = others.get(id);
      if (!on) {
        if (e) (e.o.box.visible = false), others.delete(id);
        return;
      }
      if (!e) {
        const o = pool.find((q) => !q.box.visible);
        if (!o) return;
        o.box.visible = true;
        e = { o, x, z, d: dip, tip: new THREE.Vector3(), ph: Math.random() * 6 };
        others.set(id, e);
      }
      if (dip >= 0.95 && e.d < 0.95) this.ripple(x, z, true); // 別人的浮標沉下去：水花
      Object.assign(e, { tx: x, tz: z, d: dip, at: performance.now() });
      e.tip.copy(tipV);
    },
    ripple(x, z, big = false) {
      const r = rings.find((q) => q.t >= 1) ?? rings[0];
      r.t = 0;
      r.big = big;
      r.m.visible = true;
      r.m.position.set(x, waterY + 0.012, z);
    },
    bubble(x, z) {
      for (let i = 0; i < 4; i++) {
        const b = bubs.find((q) => q.t >= 1);
        if (!b) return;
        b.t = 0;
        b.wait = i * 0.2;
        b.ring = i === 0; // 一串只帶一圈水紋（跟蝦子咬餌的水紋才分得出來）
        b.r = 0.024 + Math.random() * 0.02;
        b.m.position.set(x + (Math.random() - 0.5) * 0.14, waterY, z + (Math.random() - 0.5) * 0.14);
      }
    },
    /** 拉起來：那隻蝦（3D）從浮標的地方被拉到竿子尖端 */
    catchShow(item, cm, rodTip) {
      if (caught) this.clearCatch();
      const obj = buildAquaCreature(item);
      obj.scale.setScalar(Math.max(1.6, (cm / 10) * 2.6));
      obj.position.copy(pos);
      group.add(obj);
      caught = { obj, t: 0, from: pos.clone(), to: rodTip.clone().add(new THREE.Vector3(0, -0.25, 0)) };
    },
    clearCatch() {
      if (!caught) return;
      group.remove(caught.obj);
      caught.obj.traverse((m) => (m.geometry?.dispose(), m.material?.dispose()));
      caught = null;
    },
    update(dt, time) {
      const now = performance.now();
      for (const [id, e] of others) {
        if (now - e.at > 6000) {
          e.o.box.visible = false; // 太久沒收到（走掉、斷線）
          others.delete(id);
          continue;
        }
        const k = 1 - Math.exp(-6 * dt);
        e.x += (e.tx - e.x) * k;
        e.z += (e.tz - e.z) * k;
        placeFloat(e.o, e.x, e.z, e.d, e.tip, time, e.ph);
      }
      for (const r of rings) {
        if (r.t >= 1) continue;
        r.t = Math.min(1, r.t + dt / (r.big ? 1.3 : 0.9));
        r.m.scale.setScalar(1 + r.t * (r.big ? 9 : 5));
        r.m.material.opacity = (1 - r.t) * 0.7;
        if (r.t >= 1) r.m.visible = false;
      }
      for (const b of bubs) {
        if (b.t >= 1) continue;
        if ((b.wait -= dt) > 0) continue;
        if (b.t === 0 && b.ring) this.ripple(b.m.position.x, b.m.position.z);
        b.t = Math.min(1, b.t + dt / 1.1);
        b.m.visible = b.t < 1;
        b.m.position.y = waterY + b.r * 0.5 + b.t * 0.09;
        b.m.scale.setScalar(b.r * Math.min(1, 0.35 + b.t * 2.2));
        b.m.material.opacity = 0.9 * Math.min(1, (1 - b.t) * 3);
      }
      if (caught) {
        caught.t += dt;
        const u = Math.min(1, caught.t / 0.7);
        caught.obj.position.lerpVectors(caught.from, caught.to, u);
        caught.obj.position.y += Math.sin(u * Math.PI) * 0.4;
        caught.obj.rotation.y += dt * 4;
        caught.obj.rotation.z = Math.sin(time * 18) * 0.25 * (1 - u * 0.5); // 拉上來還在掙扎
        if (caught.t > 2.2) this.clearCatch();
      }
    },
  };
}

export function createShrimpPondLayer(group) {
  if (!shrimpOpen()) return null;
  const pond = buildPond();
  const stall = buildStall();
  const sign = buildSign();
  const grill = buildGrill();
  group.add(pond, stall, sign, grill);
  // 煙（烤蝦的時候冒，sprite 一開始做好重複用）
  const smokeTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(230,230,230,0.8)');
    gr.addColorStop(1, 'rgba(230,230,230,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const puffs = Array.from({ length: 10 }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false;
    group.add(sp);
    return { sp, t: 9 };
  });
  let smokeUntil = 0;
  let acc = 0;

  // 擋路：池子（一排圓）、攤子、告示牌、烤爐
  const colliders = [];
  for (let x = POND.x - POND.w / 2 + 0.3; x <= POND.x + POND.w / 2 - 0.2; x += 0.55) for (const z of [POND.z - 0.35, POND.z + 0.35]) colliders.push({ x, z, r: 0.48 });
  colliders.push({ x: BAIT_STALL.x, z: BAIT_STALL.z, r: 0.5 }, { x: POND_SIGN.x, z: POND_SIGN.z, r: 0.25 }, { x: POND_GRILL.x, z: POND_GRILL.z, r: 0.38 });

  const dist = (pos, p) => Math.hypot(pos.x - p.x, pos.z - p.z);
  const rig = createBaitRig(group, 0.24);
  const roof = pond.userData.roof;
  return {
    rig,
    roof,
    /** 自己在釣蝦：棚子變淡（鏡頭從上面往下看池子，不會被擋住） */
    fadeRoof(v) {
      roof.material.opacity = v ? 0.18 : 1;
      roof.material.depthWrite = !v;
      pond.userData.bulbs.visible = !v;
    },
    colliders,
    occluders: [pond.userData.roof], // 棚子擋到相機：相機拉近一點（跟樹一樣）
    /** 站在哪個東西旁邊：'stall' | 'sign' | 'grill' | 'pond'（池邊） | null */
    near(pos) {
      if (dist(pos, BAIT_STALL) < NEAR_STALL) return 'stall';
      if (dist(pos, POND_SIGN) < NEAR_STALL) return 'sign';
      if (dist(pos, POND_GRILL) < NEAR_STALL) return 'grill';
      if (pondSeat(pos.x, pos.z)) return 'pond'; // 走到任何一個座位旁邊
      return null;
    },
    prompt(pos) {
      const k = this.near(pos);
      return k === 'stall' ? t('<kbd>E</kbd> 🪱 買釣蝦餌') : k === 'sign' ? t('<kbd>E</kbd> 🪧 釣蝦教學・排行榜') : k === 'grill' ? t('<kbd>E</kbd> 🔥 烤蝦') : k === 'pond' ? t('<kbd>E</kbd> 🎣 坐下來釣蝦') : null;
    },
    hint(pos) {
      const k = this.near(pos);
      return k === 'stall' ? ['🪱', t('買餌')] : k === 'sign' ? ['🪧', t('教學')] : k === 'grill' ? ['🔥', t('烤蝦')] : k === 'pond' ? ['🎣', t('釣蝦')] : null;
    },
    /** 有人在烤蝦：冒 4 秒煙 */
    smoke() {
      smokeUntil = performance.now() + 4000;
    },
    update(dt, time) {
      rig.update(dt, time);
      grill.userData.coal.material.color.setHSL(0.03, 0.8, 0.4 + Math.sin(time * 3) * 0.05);
      if (performance.now() < smokeUntil) {
        acc += dt;
        if (acc > 0.25) {
          acc = 0;
          const p = puffs.find((q) => q.t >= 1) ?? puffs[0];
          p.t = 0;
          p.sp.visible = true;
          p.sp.position.set(POND_GRILL.x + (Math.random() - 0.5) * 0.2, 0.8, POND_GRILL.z + (Math.random() - 0.5) * 0.2);
        }
      }
      for (const p of puffs) {
        if (p.t >= 1) continue;
        p.t = Math.min(1, p.t + dt / 2.2);
        p.sp.position.y += dt * 0.5;
        p.sp.scale.setScalar(0.3 + p.t * 0.8);
        p.sp.material.opacity = (1 - p.t) * 0.6;
        if (p.t >= 1) p.sp.visible = false;
      }
    },
  };
}
