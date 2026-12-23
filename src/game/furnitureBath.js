import * as THREE from 'three';

/**
 * 🛁 2027/2/1 浴室系列（作者 12/23 外型定案：「超可愛」「做」）
 *   一般款：bath_tub 簡易泡澡桶（1 人）、bath_shower 簡易淋浴（站著沖）、bath_toilet 小木屋馬桶（起來自動沖水）
 *   月票款：pass_hinoki 檜木湯屋浴池（2 人、竹管流水、小石燈籠）
 *   入浴劑（手作，泡一次用掉一瓶）：salt_flower 花香、salt_fruit 果香、salt_sea 海鹽 → 水變色、飄花瓣／果子／泡泡
 * 有沒有人在用：homeRoom 每幀把 userData.busy[i]（第 i 個位置有人）寫進來，自己、別人都算 → 大家看到的都一樣
 * 規則（規範 11）：熱氣、水滴一開始就建好，每幀只改位置，不 new。不會動的零件合成幾塊（mergeByMat）。
 */
export const BATH_IDS = ['bath_tub', 'bath_shower', 'bath_toilet', 'pass_hinoki', 'salt_flower', 'salt_fruit', 'salt_sea'];
/** 入浴劑：水的顏色 */
export const SALTS = {
  salt_flower: { water: 0xf5b9cf, icon: '🌸' },
  salt_fruit: { water: 0xf9c27a, icon: '🍊' },
  salt_sea: { water: 0x8cc4ee, icon: '🐚' },
};
const WOOD = 0xd9b483;
const WOOD2 = 0xcda472;
const CREAM = 0xfbf3e4;
const MINT = 0xa9d9c6;
const SMOOTH = { flatShading: false };

export function buildBath(id, g, { box, cyl, ball, add, mat, torus, merge }) {
  if (!BATH_IDS.includes(id)) return false;
  const wood = mat(WOOD);
  const wood2 = mat(WOOD2);
  const keep = (...list) => list.forEach((o) => (o.userData.noTint = true)); // 🎨 換色只換毛巾、布簾、腳踏墊，木頭不換
  const live = new THREE.Group(); // 會動的放這裡（不合併）
  /** 水平的圈（麻繩、池邊） */
  const ring = (R, r, m, y, seg = 28) => {
    const o = torus(R, r, m, 0, y, 0, Math.PI * 2, seg);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  /** 熱氣：n 團，慢慢往上飄、變大變淡 */
  const steamOf = (n, x, y, z, w) => {
    const geo = new THREE.SphereGeometry(0.06, 8, 6);
    const list = [];
    for (let i = 0; i < n; i++) {
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      live.add(o);
      list.push(o);
    }
    return (t) => list.forEach((o, i) => {
      const p = (t * 0.22 + i / n) % 1;
      o.position.set(x + Math.sin(i * 2.3 + t * 0.4) * w, y + p * 0.55, z + Math.cos(i * 1.7) * w * 0.6);
      o.scale.setScalar(0.7 + p * 1.1);
      o.material.opacity = 0.13 * Math.sin(p * Math.PI);
    });
  };
  /** 飄在水面上的東西：同一種合成一塊（一次畫完）；rx、rz＝水面多大 */
  const floats = (n, rx, rz, y, kind) => {
    const gr = new THREE.Group();
    const bits = kind === 'fruit' ? [mat(0xf4943a, SMOOTH), mat(0xf6c445, SMOOTH)] : kind === 'sea' ? [mat(0xffffff, { roughness: 0.3, ...SMOOTH }), mat(0xd9f1fb, { roughness: 0.3, ...SMOOTH })] : [mat(kind === 'pale' ? 0xfbd9e2 : 0xf28fb1), mat(0xfff4f4)];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const r = 0.5 + 0.42 * (((i * 7) % 10) / 10);
      const s = kind === 'fruit' ? 0.034 : kind === 'sea' ? 0.02 + (i % 3) * 0.01 : 0.026;
      const o = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), bits[i % 3 ? 0 : 1]);
      o.scale.set(1, kind === 'fruit' ? 0.9 : kind === 'sea' ? 0.7 : 0.25, kind === 'fruit' || kind === 'sea' ? 1 : 0.7);
      o.rotation.y = a;
      o.position.set(Math.cos(a) * r * rx, y, Math.sin(a) * r * rz);
      gr.add(o);
    }
    merge(gr);
    gr.traverse((o) => (o.userData.noTint = true));
    live.add(gr);
    return gr;
  };
  /** 可以加入浴劑的水：w＝水面 mesh */
  const soak = (w, rx, rz, y, n, base) => {
    w.material = w.material.clone(); // 每一池自己的顏色
    const sets = { base: floats(n, rx, rz, y, 'pale'), salt_flower: floats(n * 2, rx, rz, y, 'flower'), salt_fruit: floats(n, rx, rz, y, 'fruit'), salt_sea: floats(n * 2, rx, rz, y, 'sea') };
    const goal = new THREE.Color(base);
    g.userData.setSalt = (k) => {
      g.userData.salt = k ?? null;
      goal.set(SALTS[k]?.water ?? base);
      for (const [n0, o] of Object.entries(sets)) o.visible = n0 === (SALTS[k] ? k : 'base');
    };
    g.userData.setSalt(null);
    return (dt, t) => {
      w.material.color.lerp(goal, Math.min(1, dt * 1.6)); // 顏色慢慢暈開
      for (const o of Object.values(sets)) if (o.visible) (o.position.y = Math.sin(t * 1.3) * 0.006), (o.rotation.y = Math.sin(t * 0.25) * 0.12);
    };
  };
  const waterMat = (c) => mat(c, { transparent: true, opacity: 0.93, roughness: 0.15, ...SMOOTH });

  switch (id) {
    case 'bath_tub': {
      const R = 0.4;
      const n = 20;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const s = box(0.13, 0.46, 0.045, i % 2 ? wood : wood2, Math.sin(a) * R, 0.25, Math.cos(a) * R);
        s.rotation.y = a;
      }
      cyl(0.385, 0.385, 0.04, wood2, 0, 0.05, 0, 24);
      for (const y of [0.15, 0.172, 0.345, 0.367]) ring(0.432, 0.012, mat(0xe6d3a8, SMOOTH), y);
      keep(...g.children);
      const tw = mat(0xf6b9c0);
      box(0.19, 0.018, 0.12, tw, 0.247, 0.492, 0.33).rotation.y = 0.64;
      box(0.19, 0.2, 0.018, tw, 0.283, 0.395, 0.379).rotation.y = 0.64;
      const w = cyl(0.385, 0.385, 0.02, waterMat(0xbfe6da), 0, 0.4, 0, 24);
      live.add(w);
      const s1 = soak(w, 0.36, 0.36, 0.415, 7, 0xbfe6da);
      const s2 = steamOf(4, 0, 0.5, -0.1, 0.22);
      g.userData.busy = [false];
      g.userData.tick = (dt, t) => (s1(dt, t), s2(t));
      break;
    }
    case 'bath_shower': {
      box(0.86, 0.06, 0.82, mat(0xe9e2d4), 0, 0.03, 0);
      for (let i = 0; i < 6; i++) box(0.122, 0.03, 0.74, i % 2 ? wood : wood2, -0.325 + i * 0.13, 0.075, 0);
      for (const x of [-0.39, 0.39]) box(0.055, 1.5, 0.055, wood, x, 0.78, -0.37);
      for (let i = 0; i < 7; i++) box(0.74, 0.13, 0.03, i % 2 ? wood : wood2, 0, 0.25 + i * 0.15, -0.38);
      box(0.86, 0.055, 0.055, wood, 0, 1.54, -0.37);
      box(0.05, 0.05, 0.78, wood, -0.39, 1.54, 0.01);
      box(0.055, 1.5, 0.055, wood, -0.39, 0.78, 0.37);
      const gold = mat(0xe9d9b0, { metalness: 0.35, roughness: 0.4, ...SMOOTH });
      cyl(0.018, 0.018, 1.0, gold, 0, 0.98, -0.34, 10);
      cyl(0.018, 0.018, 0.3, gold, 0, 1.47, -0.2, 10).rotation.x = Math.PI / 2;
      cyl(0.13, 0.1, 0.045, gold, 0, 1.445, -0.05, 20);
      cyl(0.045, 0.05, 0.12, mat(0xf6b9c0, SMOOTH), 0.3, 0.15, -0.25, 12);
      cyl(0.036, 0.04, 0.16, mat(CREAM, SMOOTH), 0.19, 0.17, -0.28, 12);
      ball(0.035, mat(0xeec04a, SMOOTH), 0, 0.75, -0.32); // 開關
      keep(...g.children);
      for (let i = 0; i < 5; i++) {
        const c = cyl(0.05, 0.057, 0.95, i % 2 ? mat(MINT, SMOOTH) : mat(CREAM, SMOOTH), -0.39, 1.02, -0.29 + i * 0.095, 12);
        if (!(i % 2)) keep(c);
      }
      // 💧 水滴：一次畫完（InstancedMesh），有人站進來才流
      const N = 26;
      const drops = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 5), new THREE.MeshBasicMaterial({ color: 0xc9ecfa, transparent: true, opacity: 0.85 }), N);
      drops.frustumCulled = false;
      drops.visible = false;
      live.add(drops);
      const M = new THREE.Matrix4();
      const steam = steamOf(3, 0, 1.0, 0.1, 0.2);
      const stm = live.children.filter((o) => o !== drops);
      g.userData.busy = [false];
      g.userData.tick = (_dt, t) => {
        const on = g.userData.busy[0];
        drops.visible = on;
        for (const o of stm) o.visible = on;
        if (!on) return;
        for (let i = 0; i < N; i++) {
          const p = (t * 1.5 + (i * 0.618) % 1) % 1;
          const r = 0.03 + ((i * 7) % 10) * 0.011 + p * 0.08; // 越往下散越開 → 從頭的兩邊滑下去
          M.makeTranslation(Math.cos(i * 2.4) * r * 1.5, 1.4 - p * 1.28, -0.03 + Math.sin(i * 2.4) * r * 1.5);
          drops.setMatrixAt(i, M);
        }
        drops.instanceMatrix.needsUpdate = true;
        steam(t);
      };
      break;
    }
    case 'bath_toilet': {
      const w = mat(CREAM, { roughness: 0.45, ...SMOOTH });
      const Z = -0.08;
      cyl(0.17, 0.2, 0.2, w, 0, 0.1, Z + 0.04, 24);
      const bowl = cyl(0.25, 0.18, 0.15, w, 0, 0.265, Z + 0.08, 28);
      bowl.scale.z = 1.12;
      const seat = ring(0.195, 0.05, mat(WOOD, SMOOTH), 0.35, 26);
      seat.position.z = Z + 0.08;
      seat.scale.y = 1.12;
      box(0.44, 0.4, 0.14, w, 0, 0.54, Z - 0.24);
      box(0.48, 0.05, 0.18, wood, 0, 0.765, Z - 0.24);
      const lid = cyl(0.21, 0.21, 0.03, mat(WOOD2, SMOOTH), 0, 0.57, Z - 0.13, 28); // 掀起來的蓋子
      lid.rotation.x = Math.PI / 2 - 0.12;
      lid.scale.z = 1.08;
      cyl(0.055, 0.045, 0.08, mat(0xd98f6c, SMOOTH), -0.12, 0.83, Z - 0.24, 14);
      for (let i = 0; i < 5; i++) ball(0.045, mat(0x8fbf86, SMOOTH), -0.12 + Math.cos(i * 1.26) * 0.035, 0.915, Z - 0.24 + Math.sin(i * 1.26) * 0.035, 0.6, 1.3, 0.6);
      cyl(0.013, 0.013, 0.48, wood, 0.36, 0.25, 0.1, 8);
      cyl(0.08, 0.09, 0.03, wood2, 0.36, 0.015, 0.1, 18);
      cyl(0.065, 0.065, 0.12, mat(0xffffff, SMOOTH), 0.36, 0.47, 0.1, 18).rotation.z = Math.PI / 2;
      keep(...g.children);
      const rug = cyl(0.28, 0.28, 0.014, mat(MINT, SMOOTH), 0, 0.008, 0.27, 28);
      rug.scale.z = 0.5;
      const btn = ball(0.032, mat(0xe9c878, { metalness: 0.4, roughness: 0.4, ...SMOOTH }), 0.14, 0.8, Z - 0.24);
      const wt = cyl(0.17, 0.17, 0.01, waterMat(0x9fd6ff), 0, 0.33, Z + 0.08, 24);
      const sw = torus(0.1, 0.009, mat(0xffffff, SMOOTH), 0, 0.337, Z + 0.08, Math.PI * 1.5, 20); // 沖水的漩渦
      sw.rotation.x = Math.PI / 2;
      sw.visible = false;
      live.add(btn, wt, sw);
      keep(btn, wt, sw);
      let was = false;
      let ft = 0;
      g.userData.busy = [false];
      g.userData.tick = (dt) => {
        const on = g.userData.busy[0];
        if (was && !on) {
          ft = 1.8; // 🚽 站起來 → 自動沖水
          g.userData.onFlush?.();
        }
        was = on;
        if (ft <= 0) return;
        ft = Math.max(0, ft - dt);
        const p = 1 - ft / 1.8;
        btn.position.y = p < 0.15 ? 0.788 : 0.8;
        sw.visible = ft > 0;
        sw.rotation.z = p * 16;
        sw.scale.setScalar(1.35 - p * 1.1);
        wt.position.y = 0.33 - Math.sin(p * Math.PI) * 0.05;
      };
      break;
    }
    case 'pass_hinoki': {
      const W = 1.46;
      const D = 1.2;
      const st = [0xa9a79f, 0xbdb9ae, 0x96978f];
      for (let i = 0; i < 26; i++) {
        const tt = (i / 26) * 4;
        const s = Math.floor(tt);
        const f = tt - s - 0.5;
        const x = s === 0 ? f * W * 1.1 : s === 1 ? W * 0.55 : s === 2 ? -f * W * 1.1 : -W * 0.55;
        const z = s === 0 ? D * 0.56 : s === 1 ? -f * D * 1.12 : s === 2 ? -D * 0.56 : f * D * 1.12;
        ball(0.1 + 0.02 * (i % 3), mat(st[i % 3]), x, 0.06, z, 1.1, 0.75, 1);
      }
      const h = [mat(0xe5bd85), mat(0xdcb179)];
      const top = mat(0xefcb96);
      for (let k = 0; k < 3; k++) {
        const y = 0.1 + k * 0.14;
        for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) box(W - 0.1, 0.135, 0.07, h[k % 2], 0, y, z);
        for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) box(0.07, 0.135, D - 0.12, h[k % 2], x, y, 0);
      }
      for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) box(W + 0.02, 0.05, 0.13, top, 0, 0.475, z);
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) box(0.13, 0.05, D - 0.16, top, x, 0.475, 0);
      const bm = mat(0x9dbb6a, SMOOTH);
      const BX = 0; // 竹管在兩個人中間
      const BZ = -D / 2 - 0.1;
      cyl(0.04, 0.04, 0.85, bm, BX, 0.45, BZ, 12);
      const sp = cyl(0.035, 0.035, 0.36, bm, BX, 0.82, BZ + 0.13, 12);
      sp.rotation.x = Math.PI / 2 + 0.22;
      for (const y of [0.3, 0.6]) {
        const r = ring(0.04, 0.008, mat(0x7f9c50), y, 14);
        r.position.set(BX, y, BZ);
      }
      const gr = mat(0x8d8f88);
      const LX = 0.6;
      box(0.2, 0.06, 0.2, gr, LX, 0.2, BZ);
      cyl(0.045, 0.06, 0.36, mat(0x9b9d95), LX, 0.38, BZ, 10);
      box(0.2, 0.04, 0.2, gr, LX, 0.57, BZ);
      const roof = add(new THREE.ConeGeometry(0.19, 0.12, 4), mat(0x7d7f79), LX, 0.8, BZ);
      roof.rotation.y = Math.PI / 4;
      cyl(0.09, 0.075, 0.1, wood, 0.52, 0.55, D / 2 - 0.05, 16);
      box(0.2, 0.045, 0.1, mat(CREAM), -0.5, 0.52, D / 2 - 0.05);
      keep(...g.children);
      const fire = box(0.15, 0.16, 0.15, new THREE.MeshStandardMaterial({ color: 0xffe1a0, emissive: 0xffb950, emissiveIntensity: 0.9 }), LX, 0.67, BZ); // 🏮 燈籠自己一塊：開關燈只改這一塊
      live.add(fire);
      const w = box(W - 0.18, 0.02, D - 0.16, waterMat(0xa8dcd2), 0, 0.4, 0);
      live.add(w);
      const s1 = soak(w, 0.62, 0.48, 0.415, 12, 0xa8dcd2);
      const s2 = steamOf(6, 0, 0.5, -0.15, 0.42);
      // 竹管的水＋水波紋
      const fz = BZ + 0.3;
      const fall = cyl(0.013, 0.02, 0.37, mat(0xcdf1f7, { transparent: true, opacity: 0.85, ...SMOOTH }), BX, 0.59, fz, 8);
      const wv = [0, 1].map(() => {
        const o = torus(0.1, 0.006, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), BX, 0.415, fz, Math.PI * 2, 20);
        o.rotation.x = Math.PI / 2;
        return o;
      });
      live.add(fall, ...wv);
      keep(fire, w, fall, ...wv);
      g.userData.busy = [false, false];
      g.userData.lampMesh = fire;
      g.userData.tick = (dt, t) => {
        s1(dt, t);
        s2(t);
        fall.scale.x = fall.scale.z = 1 + Math.sin(t * 9) * 0.12;
        wv.forEach((o, i) => {
          const p = (t * 0.7 + i / 2) % 1;
          o.scale.setScalar(0.4 + p * 1.3);
          o.material.opacity = 0.6 * (1 - p);
        });
      };
      break;
    }
    default: {
      // 🧴 入浴劑：小玻璃罐＋軟木塞＋一條緞帶，裡面看得到顏色（也可以擺出來當裝飾）
      const c = SALTS[id].water;
      cyl(0.075, 0.075, 0.13, mat(c, SMOOTH), 0, 0.072, 0, 18);
      for (let i = 0; i < 7; i++) ball(id === 'salt_fruit' ? 0.024 : 0.017, mat(id === 'salt_flower' ? (i % 2 ? 0xf28fb1 : 0xfff4f4) : id === 'salt_fruit' ? (i % 2 ? 0xf4943a : 0xf6c445) : i % 2 ? 0xffffff : 0xf3dcc0, SMOOTH), Math.cos(i * 0.9) * 0.066, 0.04 + (i % 3) * 0.035, Math.sin(i * 0.9) * 0.066, 1, id === 'salt_flower' ? 0.6 : 1, 1);
      cyl(0.055, 0.075, 0.03, mat(c, SMOOTH), 0, 0.152, 0, 18);
      cyl(0.05, 0.045, 0.045, wood2, 0, 0.188, 0, 14);
      ring(0.06, 0.009, mat(0xfff4e0, SMOOTH), 0.166, 18);
      ball(0.018, mat(0xfff4e0, SMOOTH), 0, 0.166, 0.066);
    }
  }
  // 不會動的合成幾塊（換色的零件、不換色的零件分開合）
  const still = g.children.filter((o) => o !== live);
  const a = new THREE.Group();
  const b = new THREE.Group();
  for (const o of still) (o.userData.noTint ? a : b).add(o);
  merge(a);
  merge(b);
  a.traverse((o) => (o.userData.noTint = true));
  g.add(a, b);
  if (live.children.length) g.add(live);
  g.userData.compact = true; // ⚡ 自己已經合好了：手機不用再合一次（furnBatch.js）
  // 兩格寬兩格深（第一格往右、往後各佔一格）：模型中心往右後挪半格
  if (id === 'pass_hinoki') for (const o of g.children) (o.position.x += 0.4), (o.position.z -= 0.4);
  return true;
}
