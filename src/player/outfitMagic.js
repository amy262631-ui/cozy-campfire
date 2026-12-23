/**
 * 🪄 魔法少女三套（原創：🔥 營火 2027-02、🌸 森林花精 03、🌌 星空 04 月票；作者 12/18「三種都做」）＋🎀 女僕裝（一般小舖）
 *   🎨 都可以換色（買一件、在衣櫃點色點換，資料在 outfits.js 的 colors）
 *   魔法少女：蓬蓬洋裝（衣服）、大蝴蝶結（頭）、背後飄帶（背）、星星魔杖（✋ 手拿）
 *   女僕：及膝洋裝（衣服）、荷葉邊圍裙（圍裙）、白色頭飾（頭）、領口蝴蝶結（脖子）
 *   座標：頭（頭的中心，頭頂 y≈0.35）；身體（半徑 0.34、中心 y 0.36、縮放 1.02／0.88；前面是 +z）；手（手的中心，半徑 0.08）
 */
import * as THREE from 'three';

const GOLD = 0xffd84a;
const WHITE = 0xfffaf4;
/** 身體在高度 y 的左右半徑 */
const bodyR = (y, R = 0.352) => {
  const k = (y - 0.36) / (R * 0.88);
  return R * 1.02 * Math.sqrt(Math.max(0, 1 - k * k));
};
let starGeo = null;
/** ⭐ 一顆立體小星星（共用形狀） */
function star() {
  if (starGeo) return starGeo;
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  starGeo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
  starGeo.center();
  return starGeo;
}
const glowGold = () => new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0xc08a10, emissiveIntensity: 0.35, roughness: 0.4 });

/** 👗 洋裝（魔法少女 style 'magic'：蓬裙＋白荷葉邊＋胸前星星；女僕 'maid'：及膝裙＋白領＋白袖口） */
export function buildDress(add, sphere, mat, o) {
  // 🎀 12/18 作者「太素」→ 照參考圖：白襯衫胸口＋荷葉邊、深色馬甲＋白色交叉綁帶、肩膀白荷葉、裙子蓬一點＋下面一圈白蕾絲襯裙；圍裙直接連在洋裝上
  const cloth = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide });
  const white = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.9, side: THREE.DoubleSide });
  const R = 0.352;
  const waistY = 0.27;
  const front = Math.PI / 2;
  // 上身：從脖子包到腰（深色＝馬甲）
  add(new THREE.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0.62, 1.25), cloth, 0, 0.36, 0, 1.02, 0.88, 1).renderOrder = 1;
  // ① 白襯衫胸口：前面一塊白（從領口到胸下），下緣一圈小荷葉
  const TH0 = 0.6;
  const TH1 = 1.12;
  add(new THREE.SphereGeometry(R + 0.006, 24, 6, front - 0.62, 1.24, TH0, TH1 - TH0), white, 0, 0.36, 0, 1.02, 0.88, 1).renderOrder = 2;
  const edge = (phi, th, r) => [-r * Math.cos(phi) * Math.sin(th) * 1.02, 0.36 + r * Math.cos(th) * 0.88, r * Math.sin(phi) * Math.sin(th)];
  for (let i = 0; i <= 12; i++) {
    const phi = front - 0.58 + (i / 12) * 1.16;
    const [x, y, z] = edge(phi, TH1, R + 0.012);
    sphere(0.022, mat(WHITE), x, y - 0.004, z, 1.3, 0.75 + (i % 2) * 0.3, 0.6);
  }
  // ③ 馬甲前面的白色交叉綁帶（三個 X）＋兩排小扣眼
  const lace = mat(WHITE);
  for (const y of [0.31, 0.355, 0.4]) {
    const z = bodyR(y, R) / 1.02 + 0.006;
    for (const s of [-1, 1]) {
      const b = add(new THREE.BoxGeometry(0.075, 0.009, 0.008), lace, 0, y, z);
      b.rotation.z = s * 0.55;
    }
    for (const s of [-1, 1]) sphere(0.008, mat(0x1a1a1a), s * 0.035, y, z + 0.002);
  }
  // 白色圓領
  const col = add(new THREE.TorusGeometry(0.17, 0.035, 8, 28), white, 0, 0.6, 0.015, 1.05, 1, 1);
  col.rotation.x = Math.PI / 2 - 0.25;
  // ④ 裙子：蓬一點；作者 12/18「短一點露出鞋子」→ 裙襬停在 0.12（以前 0.045 拖到地）
  const rw = bodyR(waistY, R) + 0.004;
  const pts = [[rw, waistY], [rw + 0.05, 0.2], [0.44, 0.145], [0.458, 0.125], [0.452, 0.118]];
  const skirt = add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40), cloth, 0, 0, 0, 1, 1, 0.95);
  skirt.renderOrder = 1;
  // 白蕾絲襯裙：裙襬下面露出一圈白，邊緣一顆大一顆小（波浪）
  add(new THREE.LatheGeometry([[0.43, 0.15], [0.458, 0.118], [0.462, 0.098]].map(([x, y]) => new THREE.Vector2(x, y)), 40), white, 0, 0, 0, 1, 1, 0.95);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    sphere(i % 2 ? 0.024 : 0.031, mat(WHITE), Math.cos(a) * 0.462, 0.1, Math.sin(a) * 0.462 * 0.95, 1.2, 0.55, 1.2);
  }
  // 腰帶
  const belt = add(new THREE.TorusGeometry(rw + 0.003, 0.018, 6, 40), mat(o.c1), 0, waistY, 0, 1, 1, 0.97);
  belt.rotation.x = Math.PI / 2;
  // ② 泡泡袖：深色＋肩膀上一圈白荷葉＋白袖口
  for (const s of [-1, 1]) {
    sphere(0.09, mat(o.c1), s * 0.3, 0.47, 0.01, 1, 0.82, 1);
    for (let k = 0; k <= 6; k++) {
      const t = -1.2 + (k / 6) * 2.4; // 沿著袖子上緣，從前到後
      sphere(0.022, mat(WHITE), s * (0.3 + Math.cos(t) * 0.02 - 0.01), 0.47 + 0.07 * Math.cos(t * 0.6), 0.01 + Math.sin(t) * 0.085, 1, 0.8, 1.2);
    }
    const cuff = add(new THREE.TorusGeometry(0.062, 0.016, 6, 16), white, s * 0.34, 0.415, 0.01);
    cuff.rotation.z = s * 0.6;
    cuff.rotation.y = Math.PI / 2;
  }
  // 🤍 圍裙直接連在洋裝上（作者 12/18：圍裙跟衣服合併）
  buildMaidApron(add, sphere, mat, o);
}

/** 🎀 女僕荷葉邊圍裙（12/18 改：只有腰下一片、下緣波浪荷葉、腰後大蝴蝶結；洋裝自己就會帶，單賣的那件不賣了） */
export function buildMaidApron(add, sphere, mat, o) {
  const cloth = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.9, side: THREE.DoubleSide });
  const front = Math.PI / 2;
  const W = 1.5; // 圍裙寬（弧度）
  // 下面一大片：沿著裙子往外（比裙子大一點點），到膝蓋上面
  const rw = bodyR(0.27) + 0.014;
  const pts = [[rw, 0.27], [0.415, 0.205], [0.458, 0.16]];
  add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24, front - W / 2 - Math.PI / 2, W), cloth, 0, 0, 0, 1, 1, 0.97).renderOrder = 2;
  // 下緣波浪荷葉邊＋兩邊的荷葉
  for (let i = 0; i <= 18; i++) {
    const a = front - W / 2 + (i / 18) * W;
    sphere(i % 2 ? 0.022 : 0.029, mat(WHITE), Math.cos(a) * 0.462, 0.156, Math.sin(a) * 0.462 * 0.97, 1.2, 0.6, 1);
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const y = 0.255 - k * 0.03;
      const r = rw + ((0.458 - rw) * (0.27 - y)) / 0.11 + 0.006;
      const a = front + s * (W / 2);
      sphere(0.02, mat(WHITE), Math.cos(a) * r, y, Math.sin(a) * r * 0.97, 1, 1, 1);
    }
  }
  // 腰帶（白）
  const belt = add(new THREE.TorusGeometry(rw - 0.002, 0.014, 6, 40), mat(WHITE), 0, 0.27, 0, 1, 1, 0.97);
  belt.rotation.x = Math.PI / 2;
  // ⑤ 腰後大蝴蝶結：兩個大圈＋兩條長尾巴（側面看得到）
  for (const s of [-1, 1]) {
    const loop = sphere(0.085, mat(WHITE), s * 0.1, 0.3, -0.37, 1.35, 0.85, 0.45);
    loop.rotation.z = s * -0.25;
    const tail = add(new THREE.BoxGeometry(0.05, 0.17, 0.012), mat(WHITE), s * 0.05, 0.185, -0.41);
    tail.rotation.z = s * 0.22;
    tail.rotation.x = 0.32;
  }
  sphere(0.032, mat(WHITE), 0, 0.29, -0.38, 1, 1, 0.7);
  void o;
}

/**
 * 🎀 女僕頭飾（作者 12/18 給參考圖）：一條寬緞帶從左耳跨過頭頂到右耳（在兔耳前面），前後兩邊各一圈白色荷葉摺邊，兩邊耳朵旁各一個小蝴蝶結
 *   c1＝荷葉邊（白）、c2＝緞帶和蝴蝶結（可換色）；戴假髮時整個頭部造型會跟著頭髮蓬度放大（ProceduralFox）
 */
export function buildMaidHead(add, sphere, mat, o, g) {
  const rr = 0.385; // 比頭（0.37）大一點，貼著頭
  const TILT = -Math.PI / 2 - 0.42; // 跨過頭頂、往前斜一點（在耳朵前面）
  const sub = new THREE.Group();
  sub.rotation.x = TILT;
  // 12/23 作者回報「造型破圖」：頭是扁的（左右 1.1、上下 0.95），髮帶原本是正圓 → 兩端埋進頭裡、頭頂浮起來 → 照頭的形狀一起壓扁
  const hug = new THREE.Group();
  hug.scale.set(1.1, 0.95, 1);
  hug.position.y = 0.008;
  hug.add(sub);
  g.add(hug);
  const mesh = (geo, m) => {
    const x = new THREE.Mesh(geo, m);
    x.castShadow = true;
    sub.add(x);
    return x;
  };
  const ribbon = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 0.45, side: THREE.DoubleSide }); // 緞面：亮一點
  const frill = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.8, side: THREE.DoubleSide });
  const P0 = 0.12; // 兩端停在耳朵上方（不要包到下巴）
  const PL = Math.PI - P0 * 2;
  // 白色底（比緞帶寬，前後露出白邊）＋上面的緞帶
  mesh(new THREE.SphereGeometry(rr - 0.002, 40, 2, P0, PL, Math.PI / 2 - 0.2, 0.4), frill);
  mesh(new THREE.SphereGeometry(rr + 0.004, 40, 2, P0, PL, Math.PI / 2 - 0.1, 0.2), ribbon);
  // 荷葉摺邊：前後兩排一摺一摺（扁扁的小圓，往外翹）
  const at = (phi, th, r) => new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
  const pleat = new THREE.SphereGeometry(0.034, 10, 8);
  const N = 22;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= N; i++) {
      const phi = P0 + (PL * i) / N;
      const th = Math.PI / 2 + side * 0.22;
      const p = at(phi, th, rr + 0.004);
      const f = mesh(pleat, frill);
      f.position.copy(p);
      f.lookAt(p.clone().multiplyScalar(2));
      f.scale.set(1.25, 0.55 + (i % 2) * 0.25, 0.5);
    }
  }
  // 兩耳旁各一個小蝴蝶結（緞帶同色；12/23 作者：兩邊要對稱，原本只有左邊）
  const bm = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 0.45 });
  for (const phi of [P0 + 0.12, Math.PI - P0 - 0.12]) {
    const bp = at(phi, Math.PI / 2, rr + 0.02);
    const bow = new THREE.Group();
    bow.position.copy(bp);
    bow.lookAt(bp.clone().multiplyScalar(2));
    sub.add(bow);
    for (const s2 of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.075, 4), bm);
      w.position.set(s2 * 0.038, 0, 0.01);
      w.rotation.z = (s2 * Math.PI) / 2;
      w.scale.set(1, 1, 0.45);
      bow.add(w);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), bm);
    knot.position.z = 0.015;
    bow.add(knot);
  }
  g.userData.hatTop = 0.42;
}

/** 🎀 女僕領口小蝴蝶結（脖子格） */
export function buildMaidNeckBow(add, sphere, mat, o) {
  for (const s of [-1, 1]) {
    const w = add(new THREE.ConeGeometry(0.05, 0.09, 4), mat(o.c1), s * 0.05, 0.56, 0.31);
    w.rotation.z = (s * Math.PI) / 2;
    w.rotation.x = -0.3;
    w.scale.set(1, 1, 0.5);
  }
  sphere(0.022, mat(o.c1), 0, 0.56, 0.325);
}

// ---------------- 🪄 原創魔法少女三套（作者 12/18：參考圖是版權角色不能用 → 改營地自己的三種，「全做」）----------------
const LEAF = 0x7cc47a;
const PINE = 0x8a5634;
/** 魔法少女洋裝（style：fire 火焰裙擺／flower 葉子外裙＋花瓣內裙／star 夜空星點裙） */
export function buildMagicDress(add, sphere, mat, o) {
  const st = o.style;
  const R = 0.352;
  const waistY = 0.27;
  const top = st === 'flower' ? 0xa8dca2 : o.c1;
  const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide });
  add(new THREE.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0.62, 1.25), cloth(top), 0, 0.36, 0, 1.02, 0.88, 1).renderOrder = 1; // 上身
  const rw = bodyR(waistY, R) + 0.004;
  const lathe = (pts, c, ro = 1) => {
    const m = add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40), cloth(c), 0, 0, 0, 1, 1, 0.95);
    m.renderOrder = ro;
    return m;
  };
  if (st === 'fire') {
    lathe([[rw - 0.01, 0.2], [0.44, 0.1], [0.5, 0.03], [0.5, 0.02]], o.c2, 1); // 黃色火苗內裙（底下露出來）
    lathe([[rw, waistY], [rw + 0.05, 0.2], [0.44, 0.11], [0.47, 0.07]], o.c1, 2);
    // 裙擺一圈往上竄的火焰（一大一小交錯，兩種顏色）
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const big = i % 2 === 0;
      const r = 0.47;
      const f = add(new THREE.ConeGeometry(big ? 0.05 : 0.035, big ? 0.13 : 0.09, 6), mat(big ? o.c1 : o.c2), Math.cos(a) * r, 0.08 + (big ? 0.06 : 0.04), Math.sin(a) * r * 0.95);
      f.scale.set(1, 1, 0.45);
      f.lookAt(f.position.x * 3, f.position.y, f.position.z * 3);
      f.rotateX(Math.PI / 2);
    }
    // 胸前：發光松果胸針
    const z = bodyR(0.46, R) * 0.98 + 0.02;
    sphere(0.032, mat(PINE), 0, 0.46, z, 0.85, 1.15, 0.7);
    for (const yy of [0.475, 0.455, 0.435]) sphere(0.012, mat(0xb07a48), 0, yy, z + 0.02, 2, 0.6, 0.5);
    const halo = add(new THREE.TorusGeometry(0.045, 0.008, 6, 20), glowGold(), 0, 0.46, z);
    halo.scale.set(1, 1.2, 1);
  } else if (st === 'flower') {
    lathe([[rw, waistY], [rw + 0.04, 0.19], [0.44, 0.08], [0.47, 0.03], [0.46, 0.025]], o.c1, 1); // 花瓣內裙
    // 葉子外裙：一片片往下垂的葉子
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13;
      const r = 0.4;
      const lf = sphere(0.09, mat(LEAF), Math.cos(a) * r, 0.16, Math.sin(a) * r * 0.95, 0.55, 1.25, 0.18);
      lf.lookAt(lf.position.x * 3, lf.position.y - 0.25, lf.position.z * 3);
    }
    // 胸前小花
    const z = bodyR(0.46, R) * 0.98 + 0.02;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      sphere(0.02, mat(o.c1), Math.cos(a) * 0.026, 0.46 + Math.sin(a) * 0.026, z, 1, 1, 0.5);
    }
    sphere(0.016, mat(0xffd25a), 0, 0.46, z + 0.008);
  } else {
    lathe([[rw, waistY], [rw + 0.05, 0.2], [0.45, 0.09], [0.48, 0.04], [0.47, 0.03]], o.c1, 1);
    // 裙子上的小星星點點（固定位置）＋下擺一圈金邊
    const gold = mat(o.c2 ?? 0xffe9a0);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const yy = 0.06 + ((i * 37) % 17) / 17 * 0.17;
      const r = rw + ((0.27 - yy) / 0.24) * (0.47 - rw) + 0.006;
      sphere(0.011, gold, Math.cos(a) * r, yy, Math.sin(a) * r * 0.95);
    }
    const hem = add(new THREE.TorusGeometry(0.475, 0.01, 6, 40), mat(0xe8c25a), 0, 0.035, 0, 1, 1, 0.95);
    hem.rotation.x = Math.PI / 2;
    const s2 = add(star(), glowGold(), 0, 0.46, bodyR(0.46, R) * 0.98 + 0.02);
    s2.scale.setScalar(0.05);
  }
  // 腰帶、泡泡袖
  const belt = add(new THREE.TorusGeometry(rw + 0.003, 0.016, 6, 40), mat(st === 'flower' ? LEAF : o.c2 ?? o.c1), 0, waistY, 0, 1, 1, 0.97);
  belt.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) sphere(0.08, mat(st === 'flower' ? o.c1 : o.c1), s * 0.3, 0.47, 0.01, 1, 0.8, 1);
}

/** 🔥 小火苗髮夾（頭的右邊）／🌌 彎月星星髮夾 */
export function buildMagicPin(add, sphere, mat, o, g) {
  const x = -0.27;
  const y = 0.2;
  const z = 0.16;
  if (o.style === 'fire') {
    const outer = new THREE.MeshStandardMaterial({ color: o.c1, emissive: o.c1, emissiveIntensity: 0.45, roughness: 0.6 });
    const inner = new THREE.MeshStandardMaterial({ color: o.c2, emissive: o.c2, emissiveIntensity: 0.6, roughness: 0.6 });
    sphere(0.045, outer, x, y, z, 1, 1, 0.6);
    add(new THREE.ConeGeometry(0.045, 0.1, 10), outer, x, y + 0.06, z).scale.set(1, 1, 0.6);
    sphere(0.026, inner, x, y + 0.005, z + 0.015, 1, 1, 0.6);
    add(new THREE.ConeGeometry(0.025, 0.06, 8), inner, x, y + 0.04, z + 0.015).scale.set(1, 1, 0.6);
  } else {
    const gold = glowGold();
    const moon = add(new THREE.TorusGeometry(0.045, 0.016, 8, 20, Math.PI * 1.3), gold, x, y, z);
    moon.rotation.z = 1.1;
    moon.lookAt(x * 3, y, z * 3 + 0.5);
    const s = add(star(), gold, x + 0.06, y + 0.05, z + 0.01);
    s.scale.setScalar(0.03);
  }
  g.userData.hatTop = 0;
}

/** 🌸 小花冠（髮箍，不算帽子）：頭頂前面一圈小花＋兩邊各一片葉子 */
export function buildFlowerCrown(add, sphere, mat, o, g) {
  const sub = new THREE.Group();
  sub.rotation.x = -Math.PI / 2 - 0.42;
  sub.position.y = 0.02;
  g.add(sub);
  const rr = 0.39;
  const at = (phi) => new THREE.Vector3(-rr * Math.cos(phi), 0, rr * Math.sin(phi));
  const petal = new THREE.SphereGeometry(0.026, 8, 6);
  const pm = mat(o.c1);
  const cm = mat(0xffd25a);
  for (let i = 0; i < 9; i++) {
    const phi = 0.2 + (i / 8) * (Math.PI - 0.4);
    const p = at(phi);
    const fl = new THREE.Group();
    fl.position.copy(p);
    fl.lookAt(p.clone().multiplyScalar(2));
    sub.add(fl);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const m = new THREE.Mesh(petal, pm);
      m.position.set(Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0);
      m.scale.set(1, 1, 0.5);
      fl.add(m);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), cm);
    c.position.z = 0.01;
    fl.add(c);
  }
  for (const s of [-1, 1]) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(LEAF));
    lf.position.copy(at(s < 0 ? 0.12 : Math.PI - 0.12)).multiplyScalar(1.04);
    lf.scale.set(0.45, 1.2, 0.2);
    sub.add(lf);
  }
  g.userData.hatTop = 0.42;
}

/** ✨ 星空短斗篷（背）：從肩膀披到背後、蓋到腰下面，下緣一排金點、斗篷上小星星 */
export function buildStarCape(add, sphere, mat, o) {
  const m = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide });
  const R = 0.39;
  const P0 = Math.PI - 0.3; // 從右肩繞過背後到左肩（不包到前面）
  const PL = Math.PI + 0.6;
  const T0 = 0.5;
  const T1 = 2.15; // 下緣：比腰低一點
  add(new THREE.SphereGeometry(R, 32, 14, P0, PL, T0, T1 - T0), m, 0, 0.37, 0, 1.08, 0.9, 1.1).renderOrder = 2;
  const pt = (phi, th, r = R + 0.006) => [-Math.cos(phi) * Math.sin(th) * r * 1.08, 0.37 + Math.cos(th) * r * 0.9, Math.sin(phi) * Math.sin(th) * r * 1.1];
  const gold = mat(0xe8c25a);
  for (let i = 0; i <= 18; i++) {
    const [x, y, z] = pt(P0 + 0.15 + (i / 18) * (PL - 0.3), T1 - 0.03);
    sphere(0.013, gold, x, y, z);
  }
  const dot = mat(o.c2 ?? 0xffe9a0);
  for (let i = 0; i < 14; i++) {
    const [x, y, z] = pt(Math.PI + 0.25 + ((i * 0.37) % 1) * (Math.PI - 0.5), 1.0 + ((i * 5) % 7) * 0.14);
    sphere(0.01, dot, x, y, z);
  }
}

/** 🪄 魔杖（✋ 手拿）：🔥 小提燈／🌸 長花苞的樹枝／🌌 彎月加星星 */
export function buildMagicWand2(add, sphere, mat, o) {
  const st = o.style;
  const stick = add(new THREE.CylinderGeometry(0.012, 0.014, 0.32, 10), mat(st === 'flower' ? 0x8a5a34 : st === 'fire' ? 0x7a4a2a : 0xc9b6f0), 0.01, 0.13, 0.05);
  stick.rotation.x = 0.35;
  const tx = 0.01;
  const ty = 0.29;
  const tz = 0.108;
  if (st === 'fire') {
    add(new THREE.BoxGeometry(0.07, 0.085, 0.07), mat(0x5a3a22), tx, ty, tz).scale.set(1, 1, 1);
    add(new THREE.BoxGeometry(0.06, 0.07, 0.074), new THREE.MeshStandardMaterial({ color: o.c2, emissive: o.c2, emissiveIntensity: 0.9 }), tx, ty, tz);
    sphere(0.02, new THREE.MeshStandardMaterial({ color: o.c1, emissive: o.c1, emissiveIntensity: 1 }), tx, ty, tz + 0.04);
    const h = add(new THREE.TorusGeometry(0.025, 0.006, 6, 12, Math.PI), mat(0x5a3a22), tx, ty + 0.045, tz);
    h.rotation.y = Math.PI / 2;
  } else if (st === 'flower') {
    sphere(0.035, mat(o.c1), tx, ty, tz, 0.9, 1.3, 0.9);
    const lf = sphere(0.04, mat(LEAF), tx + 0.04, ty - 0.06, tz - 0.01, 0.5, 1.1, 0.2);
    lf.rotation.z = -0.7;
  } else {
    const moon = add(new THREE.TorusGeometry(0.05, 0.016, 8, 20, Math.PI * 1.3), glowGold(), tx, ty, tz);
    moon.rotation.z = 1.2;
    const s = add(star(), glowGold(), tx - 0.01, ty + 0.01, tz + 0.01);
    s.scale.setScalar(0.035);
  }
}
