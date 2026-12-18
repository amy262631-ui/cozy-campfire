/**
 * 👜 手提包（作者 12/18 選 A、B、D；12/19 小舖開賣；手拿格，跟醫生提包一樣掛在手上）
 *   A 野餐藤編籃（200）：藤色籃子＋橫的編織紋＋上面紅白格子布＋拱形提把
 *   B 小圓手提包（200，4 色）：圓圓一顆＋一圈邊＋蝴蝶結＋提把
 *   D 毛毛小熊包（300，4 色）：毛絨小熊頭（耳朵、眼睛、鼻子）＋細提把
 *   座標：手的位置是原點，包包往下掛（y 負）；包包的正面朝左右（x），厚度在 x、寬在 z（跟醫生提包一樣）
 */
import * as THREE from 'three';

const Y = -0.17; // 包包中心（掛在手下面）

/** A 🧺 野餐藤編籃 */
export function buildPicnicBasket(add, sphere, mat, o) {
  const rattan = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.95 });
  add(new THREE.BoxGeometry(0.12, 0.11, 0.19), rattan, 0.02, Y - 0.01, 0.02);
  const dark = mat(0x9a6e3a);
  for (let k = 0; k < 3; k++) {
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.01, 0.192), dark, 0.02 + s * 0.061, Y - 0.045 + k * 0.03, 0.02); // 編織紋
  }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.124, 0.012, 0.004), dark, 0.02, Y + 0.035, 0.02 + s * 0.096);
  // 上面的紅白格子布（3×2 小格，邊緣垂下來一點）
  const red = mat(o.c2);
  const white = mat(0xfffaf4);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) add(new THREE.BoxGeometry(0.066, 0.014, 0.068), (i + j) % 2 ? white : red, 0.02 - 0.033 + j * 0.066, Y + 0.05, 0.02 - 0.066 + i * 0.066);
  }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.006, 0.04, 0.1), red, 0.02 + s * 0.064, Y + 0.035, 0.03).rotation.z = s * 0.12;
  // 拱形提把
  const handle = add(new THREE.TorusGeometry(0.075, 0.011, 6, 18, Math.PI), rattan, 0.02, Y + 0.05, 0.02);
  handle.rotation.y = Math.PI / 2;
}

/** B 👛 小圓手提包（可換色：c1 包包、c2 蝴蝶結） */
export function buildRoundBag(add, sphere, mat, o) {
  const body = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.55 });
  const disk = add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 24), body, 0.02, Y, 0.02);
  disk.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const rim = add(new THREE.TorusGeometry(0.079, 0.008, 6, 24), body, 0.02 + s * 0.031, Y, 0.02);
    rim.rotation.y = Math.PI / 2;
    // 兩面都有一個小蝴蝶結
    const bow = mat(o.c2);
    for (const w of [-1, 1]) {
      const wing = add(new THREE.ConeGeometry(0.022, 0.04, 4), bow, 0.02 + s * 0.04, Y + 0.035, 0.02 + w * 0.02);
      wing.rotation.x = (w * Math.PI) / 2;
      wing.scale.set(1, 1, 0.5);
    }
    sphere(0.011, bow, 0.02 + s * 0.042, Y + 0.035, 0.02);
  }
  const handle = add(new THREE.TorusGeometry(0.048, 0.009, 6, 16, Math.PI), mat(o.c2), 0.02, Y + 0.07, 0.02);
  handle.rotation.y = Math.PI / 2;
}

/** D 🧸 毛毛小熊包（可換色：c1 毛色、c2 嘴巴那圈） */
export function buildBearBag(add, sphere, mat, o) {
  const fur = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 1 });
  sphere(0.09, fur, 0.02, Y, 0.02, 0.62, 0.95, 1.05);
  for (const s of [-1, 1]) sphere(0.032, fur, 0.02, Y + 0.075, 0.02 + s * 0.065, 0.7, 1, 1); // 耳朵
  const inner = mat(o.c2);
  for (const s of [-1, 1]) sphere(0.017, inner, 0.02, Y + 0.077, 0.02 + s * 0.065, 0.9, 1, 1);
  const black = mat(0x221c1a);
  for (const side of [-1, 1]) {
    const x = 0.02 + side * 0.055;
    sphere(0.03, inner, x, Y - 0.02, 0.02, 0.5, 0.8, 1.05); // 嘴巴那圈
    sphere(0.011, black, x + side * 0.012, Y - 0.008, 0.02, 0.6, 0.8, 1); // 鼻子
    for (const e of [-1, 1]) sphere(0.009, black, x - side * 0.002, Y + 0.025, 0.02 + e * 0.032, 0.6, 1, 1); // 眼睛
  }
  // 細提把（金色）
  const handle = add(new THREE.TorusGeometry(0.06, 0.006, 6, 16, Math.PI), mat(0xd8b45a), 0.02, Y + 0.075, 0.02);
  handle.rotation.y = Math.PI / 2;
}

// ---------- 👜 12/18 作者再加三款中性包包（大家都適合） ----------

/** 🎒 帆布托特包（可換色：c1 帆布、c2 提把＋底） */
export function buildToteBag(add, sphere, mat, o) {
  const canvas = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 1 });
  const trim = mat(o.c2);
  add(new THREE.CylinderGeometry(0.1, 0.085, 0.15, 4, 1).rotateY(Math.PI / 4), canvas, 0.02, Y - 0.005, 0.02, 0.45, 1, 1.3); // 上寬下窄的扁袋
  add(new THREE.BoxGeometry(0.06, 0.025, 0.125), trim, 0.02, Y - 0.07, 0.02); // 底
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.004, 0.14, 0.018), trim, 0.02 + s * 0.036, Y + 0.0, 0.02 - 0.035); // 提把往下縫的帶子
    add(new THREE.BoxGeometry(0.004, 0.14, 0.018), trim, 0.02 + s * 0.036, Y + 0.0, 0.02 + 0.035);
    add(new THREE.BoxGeometry(0.004, 0.04, 0.05), mat(0xfffaf4), 0.02 + s * 0.037, Y - 0.02, 0.02); // 小口袋
  }
  for (const s of [-1, 1]) {
    const h = add(new THREE.TorusGeometry(0.035, 0.007, 6, 14, Math.PI), trim, 0.02 + s * 0.03, Y + 0.075, 0.02);
    h.rotation.y = Math.PI / 2;
  }
}

/** 🧰 釣具工具箱（木頭＋金屬扣） */
export function buildTackleBox(add, sphere, mat, o) {
  const wood = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.35, metalness: 0.6 });
  add(new THREE.BoxGeometry(0.1, 0.09, 0.19), wood, 0.02, Y - 0.015, 0.02);
  add(new THREE.BoxGeometry(0.106, 0.03, 0.196), mat(o.c2), 0.02, Y + 0.043, 0.02); // 蓋子（深色）
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.03, 0.022), metal, 0.02 + s * 0.054, Y + 0.025, 0.02 + k * 0.05); // 金屬扣
    add(new THREE.BoxGeometry(0.003, 0.006, 0.19), mat(0x6a4a2a), 0.02 + s * 0.051, Y - 0.02, 0.02); // 木紋
    add(new THREE.BoxGeometry(0.003, 0.006, 0.19), mat(0x6a4a2a), 0.02 + s * 0.051, Y - 0.045, 0.02);
  }
  for (const k of [-1, 1]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.012, 0.012), metal, 0.02 + s * 0.05, Y - 0.058, 0.02 + k * 0.092); // 四個角
  const h = add(new THREE.TorusGeometry(0.04, 0.008, 6, 14, Math.PI), metal, 0.02, Y + 0.058, 0.02);
  h.rotation.y = Math.PI / 2;
  sphere(0.012, mat(0xd94848), 0.02 + 0.055, Y - 0.03, 0.02 + 0.07, 0.4, 1, 1); // 側面貼一個紅色小浮標
}

/** 💼 牛皮郵差包（咖啡色皮革、翻蓋、拿著長背帶） */
export function buildMessengerBag(add, sphere, mat, o) {
  const leather = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.6 });
  const dark = mat(o.c2);
  add(new THREE.BoxGeometry(0.06, 0.12, 0.17), leather, 0.02, Y - 0.04, 0.02);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.006, 0.085, 0.172), dark, 0.02 + s * 0.032, Y - 0.005, 0.02); // 翻蓋
    for (const k of [-1, 1]) {
      add(new THREE.BoxGeometry(0.004, 0.04, 0.014), leather, 0.02 + s * 0.036, Y - 0.05, 0.02 + k * 0.045); // 扣帶
      add(new THREE.BoxGeometry(0.004, 0.012, 0.018), mat(0xd8b45a), 0.02 + s * 0.038, Y - 0.07, 0.02 + k * 0.045); // 金扣
    }
  }
  // 長背帶：從包包兩側拉到手上
  for (const k of [-1, 1]) {
    const z0 = 0.02 + k * 0.075;
    const y0 = Y + 0.02;
    const len = Math.hypot(z0 - 0.02, y0 + 0.01);
    const st = add(new THREE.BoxGeometry(0.006, len, 0.016), dark, 0.02, (y0 - 0.01) / 2, (z0 + 0.02) / 2);
    st.rotation.x = Math.atan2(z0 - 0.02, -(y0 + 0.01)) * -1;
  }
}

/**
 * 🫧 12/18 作者：珍珠項鍊（不要浮誇：一顆顆一樣大的白珍珠，會亮亮反光；垂在胸前一個 U 字，不要貼著肩線）
 *   短版（3 顆珍珠換）：一圈；雙圈（10 顆珍珠換）：兩圈，外圈垂得比較低
 *   珍珠貼著身體表面排（身體：中心 y 0.36、半徑 0.352、縮放 1.02／0.88）
 */
let pearlMat = null;
export function buildPearlNecklace(add, sphere, mat, o) {
  pearlMat ??= new THREE.MeshPhysicalMaterial({ color: 0xf6f3ee, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.8, sheenColor: new THREE.Color(0xf6d8e6), iridescence: 0.45, iridescenceIOR: 1.5 });
  const R = 0.352;
  const surfZ = (x, y) => Math.sqrt(Math.max(0, R * R - (x / 1.02) ** 2 - ((y - 0.36) / 0.88) ** 2)) + 0.028;
  const strand = (halfW, top, drop, n, r) => {
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const x = u * halfW;
      const y = top - drop * (1 - u * u);
      sphere(r, pearlMat, x, y, surfZ(x, y));
    }
  };
  strand(0.2, 0.55, 0.12, 15, 0.022); // 第一圈
  if (o.st === 'long') strand(0.24, 0.54, 0.2, 19, 0.022); // 雙圈：外圈垂到胸口
  void add;
  void mat;
}
