import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { makeSign } from './shared.js';
import { tideNow, tideOpen, toolFor, OYSTER_POSTS, TIDE_ROCKS, TIDE_CAP, digHoles, FLAT_Z, TIDE_R } from '../game/tidal.js';

/**
 * 🦪 12/25 湖畔潮間帶的畫面（規則在 game/tidal.js）
 *   退水：水邊慢慢露出一片濕沙（約 20 秒），上面有挖貝的小洞（冒泡泡）、右邊礫石灘的石頭；左邊木樁一直都在，退水才看得到下半截的牡蠣
 *   漲水：濕沙慢慢沉回水裡；站在上面的人被推回岸上（lakeRoom 的可走範圍跟著變）
 *   做過的（這次退水撬過、挖過、翻過）：牡蠣不見、洞不冒泡、石頭翻過來
 *   ⚡ 手機：模型一開始做好，換一批洞只是搬位置；每幀不 new
 *
 *   createTidalLayer(group, waterY) → { area, update(dt, time), setInfo(info), near(pos), flatAt(x, z), get low() }
 */
export function createTidalLayer(group, waterY) {
  // 可以走的範圍（lakeRoom 的 landResolve 會用這個物件；退水時 minZ 往湖裡伸）
  const area = { type: 'rect', minX: -14, maxX: 14, minZ: 0.05, maxZ: 2.6 };
  const api = { area, low: false, amt: 0, info: null, update: null, setInfo: () => {}, near: () => null, flatAt: () => null };
  if (tideOpen()) return build(group, waterY, api);
  // 🐛 12/23 遊戲開著過 12/25 半夜 12 點的人：以前要重新整理才看得到潮間帶 → 在湖畔時每 10 秒看一次，開了就蓋出來
  let wait = 10;
  api.update = (dt) => {
    if ((wait -= dt) > 0) return;
    wait = 10;
    if (!tideOpen()) return;
    build(group, waterY, api);
    api.refresh?.();
  };
  return api;
}

function build(group, waterY, api) {
  const { area } = api;
  const FLAT_UP = waterY + 0.06;
  const FLAT_DOWN = waterY - 0.12;
  const zc = (FLAT_Z[0] + FLAT_Z[1]) / 2;
  const zl = FLAT_Z[1] - FLAT_Z[0];

  // 🧰 岸上的工具攤（買蚵刀、耙子；一直都在）
  const STAND = { x: -7.6, z: 2.3 };
  const stand = makeSign(t('🧰 潮間帶工具'), { height: 0.2 });
  stand.position.set(STAND.x, 1.3, STAND.z);
  group.add(stand);
  for (const dx of [-0.35, 0.35]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x5b3f28, roughness: 0.9 }));
    leg.position.set(STAND.x + dx, 0.65, STAND.z + 0.02);
    group.add(leg);
  }
  const flat = new THREE.Group();
  flat.position.y = FLAT_DOWN;
  flat.visible = false;
  group.add(flat);
  // 濕沙：靠湖那一邊歪歪的，不要一條直線
  const geo = new THREE.PlaneGeometry(28.4, zl, 48, 6);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (z < -zl / 2 + 0.01) pos.setZ(i, z + Math.sin(x * 1.3) * 0.18 + Math.sin(x * 0.37) * 0.22);
    pos.setY(i, Math.sin(x * 2.1 + z * 3) * 0.012);
  }
  geo.computeVertexNormals();
  const sand = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a7658, roughness: 0.6, metalness: 0.05, flatShading: true }));
  sand.position.z = zc;
  sand.receiveShadow = true;
  flat.add(sand);
  // 一點一點的小水窪（亮亮的）
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x6a7a8a, roughness: 0.1, metalness: 0.3 });
  for (let k = 0; k < 18; k++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.18 + ((k * 7) % 5) * 0.05, 10), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(-13 + ((k * 53) % 260) / 10, 0.015, FLAT_Z[0] + 0.3 + ((k * 31) % 17) / 10);
    p.scale.x = 1.6;
    flat.add(p);
  }

  // 🪵 木樁蚵田：木樁一直都在（退水才露出下半截的牡蠣）
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.95 });
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xb8b4a8, roughness: 0.8 });
  const shellGeo = new THREE.SphereGeometry(0.06, 7, 5);
  const posts = OYSTER_POSTS.map(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.3, 7), postMat);
    pole.position.set(x, waterY + 0.2, z);
    pole.castShadow = true;
    group.add(pole);
    const shells = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const s = new THREE.Mesh(shellGeo, shellMat);
      const a = k * 2.3;
      s.position.set(Math.cos(a) * 0.09, 0.05 + (k % 3) * 0.08, Math.sin(a) * 0.09);
      s.scale.set(1, 0.45, 0.8);
      s.rotation.set(a, a * 0.5, 0.4);
      shells.add(s);
    }
    shells.position.set(x, 0, z);
    flat.add(shells);
    return { x, z, shells };
  });
  // 🪨 礫石灘：石頭（翻過就轉過來，底下顏色比較深）
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5e625a, roughness: 0.9, flatShading: true });
  const algae = new THREE.MeshStandardMaterial({ color: 0x3f5a32, roughness: 1 });
  const rocks = TIDE_ROCKS.map(([x, z], i) => {
    const g = new THREE.Group();
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.05, 0), rockMat);
    r.scale.y = 0.6;
    g.add(r);
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), algae);
    a.position.set(0.05, 0.09, 0);
    a.scale.set(1.2, 0.3, 1);
    g.add(a);
    g.position.set(x, 0.07, z);
    g.rotation.y = i * 1.7;
    flat.add(g);
    return { x, z, g };
  });
  // ⛏️ 挖貝的小洞：10 個，換一批只是搬位置；沒挖過的冒小泡泡
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x241c14 });
  const bubMat = new THREE.MeshStandardMaterial({ color: 0xe8f0f4, roughness: 0.2, transparent: true, opacity: 0.85 });
  const bubGeo = new THREE.SphereGeometry(0.025, 6, 5);
  const holes = Array.from({ length: 10 }, () => {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), holeMat);
    h.rotation.x = -Math.PI / 2;
    h.position.y = 0.02;
    g.add(h);
    const bubs = [0, 1, 2].map((k) => {
      const b = new THREE.Mesh(bubGeo, bubMat);
      b.userData.ph = k * 0.33;
      g.add(b);
      return b;
    });
    flat.add(g);
    return { x: 0, z: 0, g, bubs };
  });
  let holeId = null;
  function placeHoles(id) {
    if (id === holeId) return;
    holeId = id;
    const list = id ? digHoles(id) : [];
    holes.forEach((h, i) => {
      const at = list[i];
      h.g.visible = !!at;
      if (!at) return;
      h.x = at[0];
      h.z = at[1];
      h.g.position.set(at[0], 0, at[1]);
    });
  }

  /** 伺服器給的這次退水狀態（我做過哪些） */
  function setInfo(info) {
    api.info = info;
    placeHoles(info?.tide?.id ?? null);
    const me = info?.mine;
    posts.forEach((p, i) => (p.shells.visible = !me?.p?.includes(i)));
    holes.forEach((h, i) => h.bubs.forEach((b) => (b.visible = !me?.h?.includes(i))));
    rocks.forEach((r, i) => (r.g.rotation.z = me?.r?.includes(i) ? Math.PI : 0));
  }

  /**
   * 身邊可以做的（最近的一個）：{ k, i, x, z, done, later }
   *   12/23 還沒做過的先；later＝做過了、撿滿了、沒工具 → 旁邊有垃圾、蜆仔、籠子的話先讓它們（lakeRoom），不要一直擋住 E
   */
  function near(p) {
    if (Math.hypot(p.x - STAND.x, p.z - STAND.z) < 1.3) return { k: 'shop', x: STAND.x, z: STAND.z };
    if (!api.low || api.amt < 0.95) return null;
    let best = null;
    let bd = Infinity;
    const me = api.info?.mine;
    const tl = api.info?.tl ?? {};
    const no = {
      oyster: (me?.o ?? 0) >= TIDE_CAP.oyster || (api.info?.gifted && !toolFor(tl, 'oyster')),
      dig: (me?.d ?? 0) >= TIDE_CAP.dig || (api.info?.gifted && !toolFor(tl, 'dig')),
    };
    const check = (k, list, doneList) =>
      list.forEach((s, i) => {
        if (k === 'dig' && !s.g.visible) return;
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d >= TIDE_R) return;
        const done = !!doneList?.includes(i);
        const later = done || !!no[k];
        const v = d + (done ? 20 : later ? 10 : 0);
        if (v < bd) (bd = v), (best = { k, i, x: s.x, z: s.z, done, later });
      });
    check('oyster', posts, me?.p);
    check('dig', holes, me?.h);
    check('rock', rocks, me?.r);
    return best;
  }

  /** 站在 (x, z) 的濕沙高度（退水中、在濕沙範圍裡才有；不然 null） */
  const flatAt = (x, z) => (api.amt > 0.02 && z >= FLAT_Z[0] - 0.1 && z <= FLAT_Z[1] && Math.abs(x) <= 14.2 ? flat.position.y : null);

  let chk = 0;
  function update(dt, time) {
    chk -= dt;
    if (chk <= 0) {
      chk = 1;
      const tn = tideNow();
      api.low = tn.low;
      if (tn.low && tn.id !== holeId) setInfo({ ...(api.info ?? {}), tide: tn, mine: null }), api.refresh?.(); // 換一次退水：做過的記號清掉、重新拿一次
    }
    // 慢慢退、慢慢漲（大約 20 秒）
    api.amt = Math.max(0, Math.min(1, api.amt + (api.low ? dt : -dt) / 20));
    flat.visible = api.amt > 0.001;
    flat.position.y = FLAT_DOWN + (FLAT_UP - FLAT_DOWN) * api.amt;
    area.minZ = api.amt > 0.9 ? FLAT_Z[0] + 0.1 : 0.05; // 退好了才能走下去；開始漲水就推回去
    if (!flat.visible) return;
    for (const h of holes) {
      if (!h.g.visible) continue;
      for (const b of h.bubs) {
        if (!b.visible) continue;
        const u = (time * 0.7 + b.userData.ph) % 1;
        b.position.set(Math.sin(u * 9 + b.userData.ph * 7) * 0.02, 0.02 + u * 0.16, 0);
        b.scale.setScalar(0.6 + u * 0.8);
      }
    }
  }

  Object.assign(api, { update, setInfo, near, flatAt });
  return api;
}

/** 提示字（按 E 要做什麼；s＝near() 的結果、tl＝工具次數） */
export function tidePrompt(s, tl = {}) {
  if (!s) return null;
  if (s.k === 'shop') return t('<kbd>E</kbd> 🧰 看看潮間帶工具（蚵刀、耙子）');
  if (s.done) return s.k === 'oyster' ? t('🪵 這根這次撬過了，換一根吧') : s.k === 'dig' ? t('⛏️ 這個洞挖過了，找別的冒泡小洞') : t('🪨 這顆翻過了');
  const knife = (tl.knife2 ?? 0) + (tl.knife ?? 0);
  const rake = tl.rake2 === -1 ? '∞' : (tl.rake2 ?? 0) + (tl.rake ?? 0);
  if (s.k === 'oyster') return knife ? t('<kbd>E</kbd> 🔪 撬牡蠣（蚵刀還能用 {n} 次）', { n: knife }) : t('<kbd>E</kbd> 🔪 撬牡蠣');
  if (s.k === 'dig') return rake ? t('<kbd>E</kbd> ⛏️ 挖貝（耙子還能用 {n} 次）', { n: rake }) : t('<kbd>E</kbd> ⛏️ 挖貝');
  return t('<kbd>E</kbd> 🪨 翻石頭看看');
}
