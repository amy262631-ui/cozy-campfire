/**
 * 🔍 偵探組＋🩺 助手組（作者 12/18：偵探照作者手繪圖；助手組 Claude 搭配；小舖 12/19 開賣）
 *   偵探：獵鹿帽（頂上灰蝴蝶結、兩側格紋護耳）、披肩大衣（披風前面中間分開 ← 作者 12/18「不要像合成一片」、米色內搭三顆釦、領結、口袋）、單片眼鏡（臉部造型格，畫在 ProceduralFox）
 *   助手：圓頂禮帽（酒紅帽帶）、粗花呢紳士外套（芥末背心＋酒紅領帶＋金懷錶鏈）、紳士大鬍子（臉部造型格，比八字小鬍子大）、醫生提包（背的格子，掛在右腰）
 *   座標：頭（頭的中心，頭頂 y≈0.35）；身體（半徑 0.34、中心 y 0.36、縮放 1.02／0.88；前面是 +z）
 */
import * as THREE from 'three';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** 🧥 外套布紋：粗花呢（淡淡的格子＋細點） */
export function tweedPattern(g2, c1, c2) {
  g2.globalAlpha = 0.22;
  g2.fillStyle = hex(c2);
  for (let x = 0; x < 512; x += 24) g2.fillRect(x, 0, 3, 256);
  for (let y = 0; y < 256; y += 24) g2.fillRect(0, y, 512, 3);
  g2.globalAlpha = 1;
  for (let i = 0; i < 700; i++) {
    g2.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 + Math.random() * 0.05})`;
    g2.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
}

/** 格紋小貼圖（護耳用） */
function plaidMat(c1, c2) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = hex(c1);
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = hex(c2);
  c.globalAlpha = 0.55;
  for (let i = 0; i < 64; i += 16) {
    c.fillRect(i, 0, 5, 64);
    c.fillRect(0, i, 64, 5);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}

/** 🔍 獵鹿帽：圓帽身、前後兩片短帽簷、兩側格紋護耳往上綁、頂上灰色小蝴蝶結 */
export function buildDeerstalker(add, sphere, mat, o, g) {
  const m1 = mat(o.c1);
  add(new THREE.SphereGeometry(0.36, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), m1, 0, 0.12, 0, 1.1, 0.78, 1.1);
  for (const s of [1, -1]) {
    // 前後帽簷：扁扁的半圓
    const brim = add(new THREE.CylinderGeometry(0.2, 0.2, 0.022, 20, 1, false, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), m1, 0, 0.13, s * 0.33);
    brim.scale.set(1.15, 1, 0.8);
    brim.rotation.x = s * 0.18;
  }
  const flapM = plaidMat(o.c2, 0x3a2418);
  for (const s of [-1, 1]) {
    const f = add(new THREE.SphereGeometry(0.13, 14, 10), flapM, s * 0.33, 0.24, 0.02, 0.35, 0.9, 0.95);
    f.rotation.z = s * 0.55;
  }
  const bow = mat(0x6a6a6e);
  for (const s of [-1, 1]) {
    const w = add(new THREE.ConeGeometry(0.045, 0.09, 4), bow, s * 0.05, 0.41, 0);
    w.rotation.z = (s * Math.PI) / 2;
    w.scale.set(1, 1, 0.5);
  }
  sphere(0.022, bow, 0, 0.41, 0);
  g.userData.hatTop = 0.44;
}

/** 🎩 圓頂禮帽：圓圓高高的帽身、一圈酒紅帽帶、帽簷兩邊微微翹 */
export function buildBowler(add, sphere, mat, o, g) {
  // 12/18 作者「注意破圖」：帽身要比頭大（頭半徑約 0.37），往下戴到帽簷，中間才不會露出頭
  const m1 = mat(o.c1);
  add(new THREE.SphereGeometry(0.375, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), m1, 0, 0.1, 0, 1.1, 0.98, 1.1);
  add(new THREE.CylinderGeometry(0.414, 0.414, 0.06, 28, 1, true), mat(o.c2), 0, 0.13, 0).scale.set(1, 1, 1); // 酒紅帽帶（貼在帽身外面）
  const brim = add(new THREE.TorusGeometry(0.47, 0.03, 8, 32), m1, 0, 0.09, 0, 1, 1, 0.92);
  brim.rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.47, 0.47, 0.02, 32), m1, 0, 0.09, 0, 1, 1, 0.92);
  g.userData.hatTop = 0.48;
}

/**
 * 🔍 偵探披肩大衣（deco 'inverness'）的裝飾：米色內搭＋三顆釦、短披風（前面中間分開）、翻領、領結、兩個口袋蓋
 *   R、T0、T3、open、SZ：外套殼的參數（跟 outfit3d.js 的 vest 一樣）
 */
export function addInvernessTrim(add, sphere, mat, o, { R, T0, T3, open }) {
  // 米色內搭：補在前面開口裡（比外套殼小一點點，才不會蓋到外套）
  const inner = new THREE.MeshStandardMaterial({ color: o.c3 ?? 0xe6d3a8, roughness: 0.9, side: THREE.DoubleSide });
  add(new THREE.SphereGeometry(R - 0.004, 20, 16, Math.PI / 2 - open - 0.06, (open + 0.06) * 2, T0 + 0.2, T3 - T0 - 0.24), inner, 0, 0.36, 0, 1.02, 0.88, 0.97).renderOrder = 1;
  const cz = (y, r = R) => { const k = (y - 0.36) / (r * 0.88); return r * Math.sqrt(Math.max(0, 1 - k * k)) * 0.97; };
  const btn = mat(0xa88f62);
  for (const yy of [0.42, 0.32, 0.22]) sphere(0.016, btn, 0, yy, cz(yy) + 0.006, 1, 1, 0.5);
  // 短披風：蓋住肩膀到手臂上面，前面中間留一道開口（作者 12/18「中間要分開」）
  const cape = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.9, side: THREE.DoubleSide });
  const gap = 0.2; // 前面開口一半的角度
  const cp = add(new THREE.SphereGeometry(R + 0.045, 40, 12, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 0.55, 0.75), cape, 0, 0.37, 0, 1.08, 0.92, 1.08);
  cp.renderOrder = 2;
  // 披風的下緣：一圈深一點的邊（也在前面斷開）
  const edge = add(new THREE.TorusGeometry((R + 0.045) * Math.sin(1.3), 0.012, 6, 40, Math.PI * 2 - gap * 2), mat(o.c2), 0, 0.37 + (R + 0.045) * Math.cos(1.3) * 0.92, 0, 1.08, 1.08, 1);
  edge.rotation.x = Math.PI / 2;
  edge.rotation.z = Math.PI / 2 + gap; // 從開口右邊繞一圈到左邊
  // 翻領（兩片小三角，左右分開）
  for (const s of [-1, 1]) {
    const lap = add(new THREE.ConeGeometry(0.06, 0.12, 3), cape, s * 0.07, 0.55, cz(0.55) + 0.03);
    lap.rotation.z = s * 2.6;
    lap.rotation.x = -0.4;
    lap.scale.set(1, 1, 0.35);
  }
  // 領結（深灰）
  const bt = mat(0x3a3330);
  for (const s of [-1, 1]) {
    const w = add(new THREE.ConeGeometry(0.04, 0.075, 4), bt, s * 0.04, 0.545, cz(0.545) + 0.04);
    w.rotation.z = (s * Math.PI) / 2;
    w.scale.set(1, 1, 0.5);
  }
  sphere(0.018, bt, 0, 0.545, cz(0.545) + 0.045);
  // 兩個口袋蓋（下擺左右）
  for (const s of [-1, 1]) {
    const ph = Math.PI / 2 - s * (open + 0.32);
    const yy = 0.16;
    const k = (yy - 0.36) / (R * 0.88);
    const rr = (R + 0.008) * Math.sqrt(Math.max(0, 1 - k * k));
    const pk = add(new THREE.BoxGeometry(0.1, 0.04, 0.012), mat(o.c2), -Math.cos(ph) * rr * 1.02, yy, Math.sin(ph) * rr * 0.95);
    pk.lookAt(pk.position.x * 3, yy, pk.position.z * 3);
  }
}

/** 🩺 助手粗花呢外套（deco 'tweed'，gent 扣起來的 V 領）：V 領裡面芥末背心＋酒紅領帶、扣子、口袋、金懷錶鏈 */
export function addTweedTrim(add, sphere, mat, o, { R, SZ }) {
  const cz = (y, r = R) => { const k = (y - 0.36) / (r * 0.88); return r * Math.sqrt(Math.max(0, 1 - k * k)); };
  // V 領裡面的芥末背心（一小片，補在 V 領缺口）
  const vest = new THREE.MeshStandardMaterial({ color: o.c3 ?? 0xc9a24a, roughness: 0.9, side: THREE.DoubleSide });
  add(new THREE.SphereGeometry(R - 0.004, 14, 10, Math.PI / 2 - 0.62, 1.24, 0.6, 0.95), vest, 0, 0.36, 0, 1.02, 0.88, SZ - 0.02).renderOrder = 1;
  // 酒紅領帶
  const tie = mat(0x8a2e2e);
  sphere(0.022, tie, 0, 0.555, cz(0.555) * (SZ - 0.02) + 0.01, 1.2, 0.9, 0.6);
  const tl = add(new THREE.ConeGeometry(0.03, 0.15, 4), tie, 0, 0.47, cz(0.47) * (SZ - 0.02) + 0.012);
  tl.rotation.x = Math.PI - 0.15;
  tl.scale.set(1, 1, 0.4);
  // 大翻領（作者 12/18：跟紳士背心拉開差距 → 加袖子、翻領）：V 領兩邊各一片，深一點的顏色
  const lap = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 0.9, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const yy = 0.47;
    const l = add(new THREE.BoxGeometry(0.075, 0.2, 0.012), lap, s * 0.1, yy, cz(yy) * SZ + 0.006);
    l.rotation.z = s * 0.42;
    l.rotation.y = s * 0.35;
    l.rotation.x = -0.25;
  }
  // 外套扣子、口袋、懷錶金鏈
  const btn = mat(0x2a2420);
  for (const yy of [0.3, 0.21]) sphere(0.016, btn, 0, yy, cz(yy) * SZ + 0.006, 1, 1, 0.5);
  for (const s of [-1, 1]) {
    const ph = Math.PI / 2 - s * 0.62;
    const yy = 0.2;
    const k = (yy - 0.36) / (R * 0.88);
    const rr = (R + 0.008) * Math.sqrt(1 - k * k);
    const pk = add(new THREE.BoxGeometry(0.1, 0.035, 0.012), mat(o.c2), -Math.cos(ph) * rr * 1.02, yy, Math.sin(ph) * rr * SZ);
    pk.lookAt(pk.position.x * 3, yy, pk.position.z * 3);
  }
  const gold = mat(0xe8c25a);
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const x = 0.02 + u * 0.13;
    const yy = 0.36 - Math.sin(u * Math.PI) * 0.035;
    sphere(0.006, gold, x, yy, cz(yy) * SZ + 0.008);
  }
  sphere(0.02, gold, 0.16, 0.355, cz(0.355) * SZ - 0.01, 1, 1, 0.5); // 懷錶
}

/** 💼 醫生提包（✋ 手拿格）：右手提著（原點＝手的中心，手半徑約 0.08）；深咖啡包身、金扣、白底紅十字 */
export function buildDocBag(add, sphere, mat, o) {
  // 12/24 22:11 作者「怎麼覺得有怪異形狀」：原本蓋子的半圓轉錯方向，插在箱子外面 → 重做：下寬上窄的圓潤皮箱、金色扣框、前後都有十字
  const m1 = mat(o.c1);
  const m2 = mat(o.c2);
  const gold = mat(0xe8c25a, { metalness: 0.45, roughness: 0.35 });
  const X = 0.02;
  const Z = 0.02;
  const y0 = -0.235; // 箱底
  const sh = new THREE.Shape(); // 從側面看的形狀（厚 × 高）
  sh.moveTo(-0.045, 0);
  sh.lineTo(0.045, 0);
  sh.bezierCurveTo(0.062, 0.01, 0.06, 0.07, 0.052, 0.1);
  sh.bezierCurveTo(0.046, 0.13, 0.022, 0.146, 0.01, 0.15);
  sh.lineTo(-0.01, 0.15);
  sh.bezierCurveTo(-0.022, 0.146, -0.046, 0.13, -0.052, 0.1);
  sh.bezierCurveTo(-0.06, 0.07, -0.062, 0.01, -0.045, 0);
  const L = 0.155;
  add(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 8 }), m1, X, y0, Z - L / 2);
  // 深色皮邊：底部一圈、兩端各一條
  add(new THREE.BoxGeometry(0.118, 0.016, L + 0.034), m2, X, y0 + 0.004, Z);
  for (const e of [-1, 1]) add(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 8 }), m2, X, y0, Z + e * 0.052 - 0.006);
  // 開口的金色扣框＋扣子
  add(new THREE.BoxGeometry(0.03, 0.014, L + 0.02), gold, X, y0 + 0.158, Z);
  add(new THREE.BoxGeometry(0.044, 0.024, 0.026), gold, X, y0 + 0.152, Z);
  // 提把：兩腳接在扣框上
  const handle = add(new THREE.TorusGeometry(0.036, 0.0085, 8, 18, Math.PI), m2, X, y0 + 0.172, Z);
  handle.rotation.y = Math.PI / 2;
  for (const e of [-1, 1]) sphere(0.012, gold, X, y0 + 0.17, Z + e * 0.036);
  // 十字牌：兩面都有
  const white = mat(0xffffff);
  const red = mat(0xc94040);
  for (const e of [-1, 1]) {
    const x = X + e * 0.068;
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 22).rotateZ(Math.PI / 2), white, x, y0 + 0.062, Z);
    add(new THREE.BoxGeometry(0.008, 0.036, 0.012), red, x + e * 0.002, y0 + 0.062, Z);
    add(new THREE.BoxGeometry(0.008, 0.012, 0.036), red, x + e * 0.002, y0 + 0.062, Z);
  }
}
