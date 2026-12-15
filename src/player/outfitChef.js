/**
 * 👨‍🍳 2027/1 營地廚師套裝（作者 12/15）：廚師帽、廚師服、圍裙；🧥 羽絨背心（1/7 冬天）
 * 身體：半徑 0.34、中心 y 0.36、縮放 1.02／0.88；前面是 +z。
 */
import * as THREE from 'three';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** 🧥 羽絨背心：一節一節橫的縫線，每節上亮下暗（看起來鼓鼓的） */
export function downPattern(g2, c1, c2) {
  const H = 256;
  const step = 30;
  for (let y = 0; y < H; y += step) {
    const gr = g2.createLinearGradient(0, y, 0, y + step);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    g2.fillStyle = gr;
    g2.fillRect(0, y, 512, step);
    g2.fillStyle = hex(c2);
    g2.fillRect(0, y + step - 2, 512, 2);
  }
}

/** 🥼 廚師服：白布上淡淡的布紋 */
export function chefPattern(g2) {
  for (let i = 0; i < 500; i++) {
    g2.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.03})`;
    g2.fillRect(Math.random() * 512, Math.random() * 256, 3, 1);
  }
}

/** 🥼 廚師服：雙排扣（兩排各 3 顆）＋脖子一條紅色小領巾 */
export function addChefTrim(add, sphere, mat, o, cz) {
  const btn = mat(o.btn ?? 0xe8e2d4);
  for (const x of [-0.06, 0.06]) for (const yy of [0.44, 0.34, 0.24]) sphere(0.016, btn, x, yy, cz(yy) + 0.004, 1, 1, 0.5);
  const sc = mat(o.c2);
  const tie = add(new THREE.TorusGeometry(0.17, 0.028, 8, 28), sc, 0, 0.6, 0.01, 1.05, 1, 1);
  tie.rotation.x = Math.PI / 2 - 0.25;
  const knot = add(new THREE.ConeGeometry(0.05, 0.08, 4), sc, 0, 0.53, cz(0.53) + 0.02);
  knot.rotation.x = Math.PI;
}

/** 🧥 羽絨背心：立領＋中間一條拉鍊＋拉鍊頭 */
export function addDownTrim(add, mat, o, cz) {
  const col = add(new THREE.CylinderGeometry(0.19, 0.22, 0.09, 28, 1, true), new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.6, 0.01);
  col.scale.set(1.05, 1, 1.05);
  const zip = mat(0xb8bcc4);
  for (let yy = 0.56; yy >= 0.14; yy -= 0.03) add(new THREE.BoxGeometry(0.012, 0.022, 0.01), zip, 0, yy, cz(yy) + 0.004);
  add(new THREE.BoxGeometry(0.03, 0.05, 0.014), zip, 0, 0.52, cz(0.52) + 0.012);
}

/** 👨‍🍳 廚師帽：一圈帽帶＋上面蓬蓬的帽冠（幾顆圓球擠在一起） */
export function buildChefHat(add, sphere, m1, m2, g) {
  add(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 28), m2, 0, 0.22, 0).scale.set(1.08, 1, 1.02);
  add(new THREE.CylinderGeometry(0.31, 0.27, 0.22, 28), m1, 0, 0.38, 0).scale.set(1.08, 1, 1.02); // 往上蓬開的帽身
  sphere(0.28, m1, 0, 0.56, 0, 1.2, 0.7, 1.12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    sphere(0.14, m1, Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.18, 1, 0.9, 1);
  }
  sphere(0.16, m1, 0, 0.7, 0, 1, 0.8, 1);
  g.userData.hatTop = 0.8;
}

/** 🍳 圍裙（新部位 apron）：胸前一小片＋下面一大片＋口袋、掛脖子的帶子、腰後蝴蝶結；穿在衣服外面 */
export function buildApron(add, sphere, mat, o) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = hex(o.c1);
  c.fillRect(0, 0, 128, 128);
  if (o.deco === 'check') {
    c.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 128; i += 16) {
      c.fillRect(i, 0, 8, 128);
      c.fillRect(0, i, 128, 8);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  const cloth = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const R = 0.355;
  const SZ = 1.06; // 穿在背心外面：往前鼓一點
  const front = Math.PI / 2;
  add(new THREE.SphereGeometry(R, 32, 12, front - 0.95, 1.9, 1.42, 0.9), cloth, 0, 0.36, 0, 1.03, 0.88, SZ).renderOrder = 2; // 下面一大片
  add(new THREE.SphereGeometry(R, 20, 8, front - 0.52, 1.04, 0.92, 0.55), cloth, 0, 0.36, 0, 1.03, 0.88, SZ).renderOrder = 2; // 胸前
  const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
  const trim = mat(o.c2);
  const pk = add(new THREE.BoxGeometry(0.16, 0.08, 0.012), trim, 0, 0.24, cz(0.24) + 0.008);
  pk.rotation.x = -0.25;
  const strap = add(new THREE.TorusGeometry(0.18, 0.013, 6, 28), trim, 0, 0.6, 0.01, 1.05, 1, 1);
  strap.rotation.x = Math.PI / 2 - 0.3;
  // 腰帶：身體橫切面前後不對稱（前面穿了衣服比較鼓）→ 圓圈往前挪一點，後面才貼得住
  const belt = add(new THREE.TorusGeometry(0.348, 0.011, 6, 40), trim, 0, 0.4, 0.022, 1, 1, 1);
  belt.rotation.x = Math.PI / 2;
  const bz = -0.335;
  for (const s of [-1, 1]) {
    sphere(0.04, trim, s * 0.04, 0.4, bz, 1.2, 0.8, 0.5); // 蝴蝶結兩邊
    const tail = add(new THREE.BoxGeometry(0.025, 0.1, 0.008), trim, s * 0.025, 0.33, bz - 0.004);
    tail.rotation.z = s * 0.25;
  }
  sphere(0.018, trim, 0, 0.4, bz - 0.01);
}
