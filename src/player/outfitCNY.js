import * as THREE from 'three';

/**
 * 🦁 2027/1 新年造型（連續上線每滿 3 天送 1 款；作者規劃、12/11 做；outfit3d.js 已經很大，規範 14 另開新檔）
 *   cny_lion     小舞獅頭套（head，kind 'liondance'）：紅金獅頭戴在頭上，大眼睛、金色獨角、白金鬃毛一圈、嘴巴、鈴鐺
 *   cny_scarf    紅包錦鯉圍巾（neck，scarf＋koi）：紅圍巾垂下來那段吊一條小錦鯉＋一個小紅包（addKoiCharm）
 *   cny_lantern  迷你燈籠髮夾（clip 'lantern'）：小紅燈籠＋金蓋、金穗子，微微發光（buildCnyClip）
 *   cny_tang     賀年唐裝小外套（coat，vest＋deco 'tang'）：花樣和立領、盤扣在 outfit3d 背心那段（tangPattern／addTangTrim）
 */

/** head：小舞獅頭套。原點＝頭頂，y 往上（跟聖誕帽一樣） */
export function buildCnyOutfit(o, g, { add, sphere, m1, m2 }) {
  if (o.kind !== 'liondance') return false;
  const red = m1;
  const gold = m2;
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.4 });
  // 獅頭：一顆扁扁的大紅圓殼蓋在頭上
  const shell = add(new THREE.SphereGeometry(0.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), red, 0, 0.08, 0);
  shell.scale.set(1.12, 0.95, 1.12);
  // 前面額頭一塊金色、兩隻大眼睛（白底黑眼珠、金色眼皮）
  sphere(0.17, gold, 0, 0.3, 0.24, 1.3, 0.55, 0.6);
  for (const sx of [-1, 1]) {
    sphere(0.085, white, sx * 0.13, 0.25, 0.33, 1, 1, 0.6);
    sphere(0.045, dark, sx * 0.13, 0.25, 0.375, 1, 1, 0.5);
    sphere(0.015, white, sx * 0.13 + 0.015, 0.27, 0.395);
    const lid = add(new THREE.SphereGeometry(0.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, sx * 0.13, 0.27, 0.33);
    lid.scale.set(1.05, 0.55, 0.65);
    // 白色毛毛眉毛
    for (let k = 0; k < 3; k++) sphere(0.03, white, sx * (0.07 + k * 0.05), 0.36 - k * 0.01, 0.31, 1, 0.8, 0.8);
  }
  // 金色獨角＋紅色小球
  const horn = add(new THREE.ConeGeometry(0.045, 0.14, 10), gold, 0, 0.48, 0.12);
  horn.rotation.x = 0.35;
  sphere(0.03, red, 0, 0.55, 0.15);
  // 鼻子、嘴巴（前面下緣一條紅色的大嘴唇＋白牙）
  sphere(0.06, gold, 0, 0.16, 0.39, 1.3, 0.7, 0.7);
  const lip = add(new THREE.TorusGeometry(0.16, 0.03, 8, 20, Math.PI), red, 0, 0.1, 0.33);
  lip.rotation.set(0.25, 0, Math.PI);
  for (const sx of [-0.06, 0, 0.06]) add(new THREE.BoxGeometry(0.03, 0.03, 0.02), white, sx, 0.08, 0.38);
  // 一圈白金鬃毛（下緣）
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const m = k % 3 === 0 ? gold : white;
    sphere(0.06, m, Math.sin(a) * 0.44, 0.08, Math.cos(a) * 0.44, 1, 0.9, 1);
  }
  // 兩邊小耳朵（金邊紅耳）＋後面一撮毛
  for (const sx of [-1, 1]) {
    const ear = sphere(0.07, red, sx * 0.33, 0.32, -0.02, 0.6, 1.1, 0.9);
    ear.rotation.z = sx * -0.4;
    sphere(0.04, gold, sx * 0.35, 0.31, 0.02, 0.5, 0.9, 0.5);
  }
  sphere(0.08, white, 0, 0.32, -0.36, 1.2, 0.8, 0.8);
  // 下巴一顆金鈴鐺
  sphere(0.03, gold, 0, 0.02, 0.42);
  g.userData.hatTop = 0.6;
  return true;
}

/** neck：圍巾垂下來那段吊一條小錦鯉＋一個小紅包（位置跟雪人吊飾一樣，在 x＋那邊） */
export function addKoiCharm(add, sphere, mat) {
  // 12/11：放在胸口左邊（右邊有圍巾垂下來那段會擋住），大一點遠遠看得到
  const S = 1.5;
  const sx = -0.12;
  const sy = 0.42;
  const sz = 0.37;
  const orange = mat(0xf2702a);
  const white = mat(0xfffaf2);
  // 錦鯉：白底橘斑的胖胖小魚，頭朝上
  sphere(0.045 * S, white, sx, sy, sz, 0.75, 1.2, 0.6);
  sphere(0.03 * S, orange, sx + 0.01 * S, sy + 0.025 * S, sz + 0.018, 0.8, 0.9, 0.5);
  sphere(0.022 * S, orange, sx - 0.012 * S, sy - 0.03 * S, sz + 0.018, 0.8, 0.8, 0.5);
  const tail = add(new THREE.ConeGeometry(0.035 * S, 0.05 * S, 8), orange, sx, sy - 0.07 * S, sz);
  tail.rotation.z = Math.PI;
  tail.scale.z = 0.35;
  for (const ex of [-0.016, 0.016]) sphere(0.006 * S, mat(0x1a1210), sx + ex * S, sy + 0.04 * S, sz + 0.03);
  // 小紅包（旁邊）
  add(new THREE.BoxGeometry(0.05 * S, 0.07 * S, 0.01), mat(0xd8302a), sx - 0.09, sy - 0.01, sz - 0.02).rotation.z = 0.2;
  add(new THREE.BoxGeometry(0.03 * S, 0.012 * S, 0.012), mat(0xf2c14e), sx - 0.092, sy + 0.012, sz - 0.012).rotation.z = 0.2;
}

/** clip：迷你燈籠髮夾 */
export function buildCnyClip(kind, g, { add, std }) {
  if (kind !== 'lantern') return false;
  g.userData.s = 1.1;
  const red = std(0xd8302a, { emissive: 0xff4a2a, emissiveIntensity: 0.45, roughness: 0.5 });
  const gold = std(0xf2c14e, { metalness: 0.5, roughness: 0.3 });
  const body = add(new THREE.SphereGeometry(0.04, 14, 10), red, 0, -0.005, 0.01);
  body.scale.set(1.1, 0.95, 1.1);
  for (const y of [-0.042, 0.032]) add(new THREE.CylinderGeometry(0.018, 0.022, 0.012, 10), gold, 0, y, 0.01);
  add(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 4), gold, 0, 0.046, 0.01);
  const tz = add(new THREE.ConeGeometry(0.01, 0.04, 6), gold, 0, -0.07, 0.01);
  tz.rotation.x = Math.PI;
  // 金色「福」小點（前面一顆金扣）
  add(new THREE.SphereGeometry(0.01, 8, 6), gold, 0, -0.005, 0.054);
  return true;
}

/** coat：唐裝的花樣（畫在背心那張 512×256 的貼圖上）：紅底＋金色圓形團花＋下擺金邊 */
export function tangPattern(g2, c1, c2) {
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  g2.fillStyle = hex(c1);
  g2.fillRect(0, 0, 512, 256);
  g2.strokeStyle = hex(c2);
  g2.fillStyle = hex(c2);
  g2.globalAlpha = 0.55;
  g2.lineWidth = 2.5;
  for (let y = 30, r = 0; y < 230; y += 56, r++) {
    for (let x = (r % 2) * 32 + 24; x < 512; x += 64) {
      g2.beginPath();
      g2.arc(x, y, 13, 0, Math.PI * 2);
      g2.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        g2.beginPath();
        g2.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
        g2.fill();
      }
    }
  }
  g2.globalAlpha = 1;
  g2.fillRect(0, 230, 512, 26); // 下擺金邊
}

/** coat：唐裝的立領＋前面兩邊一排金色盤扣（cz(y)＝那個高度身體前面的距離） */
export function addTangTrim(add, sphere, mat, c2, cz) {
  const gold = mat(c2);
  add(new THREE.CylinderGeometry(0.17, 0.19, 0.06, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.8, side: THREE.DoubleSide }), 0, 0.6, 0.01); // 立領（自己的材質，不動共用的）
  const rim = add(new THREE.TorusGeometry(0.17, 0.01, 6, 24), gold, 0, 0.63, 0.01);
  rim.rotation.x = Math.PI / 2;
  for (const yy of [0.47, 0.39, 0.31, 0.23]) {
    for (const sg of [-1, 1]) {
      const x = sg * 0.1;
      sphere(0.012, gold, x, yy, cz(yy) + 0.006, 1, 1, 0.6);
      add(new THREE.BoxGeometry(0.05, 0.008, 0.008), gold, x * 0.55, yy, cz(yy) + 0.01);
    }
  }
}
