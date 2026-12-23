import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 🦁 2027/1 新年造型（連續上線每滿 3 天送 1 款；作者規劃、12/11 做；outfit3d.js 已經很大，規範 14 另開新檔）
 *   cny_lion     小舞獅頭套（head，kind 'liondance'）：12/14 改成毛帽款——紅帽白毛邊、頭頂 Q 版獅臉、三角耳、兩邊綁帶毛球會晃
 *   cny_scarf    紅包錦鯉圍巾（neck，scarf＋koi）：紅圍巾垂下來那段吊一條小錦鯉＋一個小紅包（addKoiCharm）
 *   cny_lantern  迷你燈籠髮夾（clip 'lantern'）：小紅燈籠＋金蓋、金穗子，微微發光（buildCnyClip）
 *   cny_tang     賀年唐裝小外套（coat，vest＋deco 'tang'）：花樣和立領、盤扣在 outfit3d 背心那段（tangPattern／addTangTrim）
 */

/** head：小舞獅頭套（12/14 作者改版：毛帽款，臉露出來、獅臉在頭頂、兩邊綁帶毛球會晃）。原點、高度照毛線帽 beanie */
export function buildCnyOutfit(o, g, { add, sphere, m1, m2 }) {
  if (o.kind === 'godhat') {
    // 🧧 財神帽：紅圓帽、深紅帽圍、金邊、正面金色菱形＋綠寶石、左右兩支金翅
    const rim = new THREE.MeshStandardMaterial({ color: 0x9c1f1a, roughness: 0.8 });
    const jade = new THREE.MeshStandardMaterial({ color: 0x4fc3a0, roughness: 0.35 });
    const dome = add(new THREE.SphereGeometry(0.33, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m1, 0, 0.3, -0.02);
    dome.scale.y = 0.72;
    add(new THREE.CylinderGeometry(0.35, 0.385, 0.17, 28), rim, 0, 0.26, -0.01);
    add(new THREE.TorusGeometry(0.385, 0.022, 8, 32), m2, 0, 0.185, -0.01).rotation.x = Math.PI / 2;
    const plate = add(new THREE.BoxGeometry(0.13, 0.13, 0.03), m2, 0, 0.27, 0.365);
    plate.rotation.z = Math.PI / 4;
    sphere(0.04, jade, 0, 0.27, 0.39);
    for (const s of [-1, 1]) {
      const w = add(new THREE.BoxGeometry(0.46, 0.085, 0.025), m2, s * 0.58, 0.3, -0.05);
      w.rotation.z = s * 0.14;
      sphere(0.05, m1, s * 0.82, 0.335, -0.05);
    }
    sphere(0.05, m2, 0, 0.56, -0.02);
    g.userData.hatTop = 0.6;
    return true;
  }
  if (o.kind !== 'liondance') return false;
  const red = m1;
  const gold = m2;
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.4 });
  // 紅色毛帽包住頭頂（跟毛線帽一樣大小）
  const cap = add(new THREE.SphereGeometry(0.36, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.12, 0);
  cap.scale.set(1.12, 0.92, 1.12);
  // 額頭一圈蓬蓬白毛邊（底下一圈＋一顆顆小毛球）
  add(new THREE.TorusGeometry(0.37, 0.055, 8, 28), white, 0, 0.13, 0).rotation.x = Math.PI / 2;
  g.children[g.children.length - 1].scale.set(1.12, 1.12, 1);
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    sphere(0.06, white, Math.sin(a) * 0.415, 0.14 + (k % 2) * 0.02, Math.cos(a) * 0.37, 1, 0.85, 1);
  }
  // 頭頂的 Q 版獅臉（朝前）：金色額頭、兩顆大眼睛、白毛眉毛、金鼻子、紅嘴
  sphere(0.13, gold, 0, 0.42, 0.12, 1.5, 0.45, 1);
  for (const sx of [-1, 1]) {
    const ex = sx * 0.13;
    sphere(0.075, white, ex, 0.36, 0.27, 1, 1, 0.55);
    const ring = add(new THREE.TorusGeometry(0.068, 0.016, 8, 20), gold, ex, 0.36, 0.3);
    ring.rotation.x = -0.5;
    sphere(0.036, dark, ex, 0.355, 0.31, 1, 1, 0.5);
    sphere(0.012, white, ex + 0.014, 0.372, 0.325);
    // 白毛眉毛：眼睛上面一排小毛球
    for (let k = 0; k < 3; k++) sphere(0.028, white, ex + sx * (k - 1) * 0.04, 0.44 - Math.abs(k - 1) * 0.012, 0.22, 1, 0.8, 0.8);
  }
  sphere(0.038, gold, 0, 0.3, 0.32, 1.3, 0.8, 0.8);
  const lip = add(new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), dark, 0, 0.265, 0.31);
  lip.rotation.set(-0.5, 0, Math.PI);
  // 頭頂金色小角＋紅球
  sphere(0.035, gold, 0, 0.5, 0.06);
  sphere(0.028, red, 0, 0.54, 0.06);
  // 兩邊三角小耳朵（紅色、內側白毛）
  for (const sx of [-1, 1]) {
    const ear = add(new THREE.ConeGeometry(0.075, 0.13, 3), red, sx * 0.25, 0.46, 0.02);
    ear.rotation.set(0, 0, sx * -0.45);
    sphere(0.04, white, sx * 0.24, 0.45, 0.06, 1, 1.1, 0.6);
  }
  // 兩邊垂下的綁帶＋白毛球（會晃：兩節彈簧，跟髮夾流蘇同一套 animateClip）
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xfff3e6, roughness: 0.9 });
  const swing = [];
  const SEG = 0.24;
  for (const sx of [-1, 1]) {
    const root = new THREE.Group();
    root.position.set(sx * 0.41, 0.1, 0.02);
    g.add(root);
    let parent = root;
    for (let i = 0; i < 2; i++) {
      const j = new THREE.Group();
      if (i) j.position.y = -SEG;
      parent.add(j);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, SEG, 5), cordMat);
      cord.position.y = -SEG / 2;
      j.add(cord);
      swing.push({ j, k: 0.7, i, n: 2, ph: sx });
      parent = j;
    }
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), white);
    ball.position.y = -SEG;
    parent.add(ball);
    root.traverse((x) => (x.userData.dyn = true)); // mergeStatic 不要合併（不然不會晃）
  }
  // ⚡ 不會動的零件同材質合成一塊（只剩綁帶分開）
  mergeStatic(g, (x) => !!x.userData.dyn);
  g.userData.swing = swing;
  g.userData.hatTop = 0.58;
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
