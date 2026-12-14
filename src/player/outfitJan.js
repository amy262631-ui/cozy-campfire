import * as THREE from 'three';

/**
 * 👘 2027/1 月票和風外套（作者 12/14：搭配「成人式華麗和風髮飾」；三色分開賣、男生款羽織也要有配色）
 *   kimono：振袖小外套（coat，vest＋gent 交領＋deco 'kimono'）：底色＋散落小花＋白色半襟＋腰帶（貼圖），背後蝴蝶結、兩邊垂下的寬袖（3D）
 *   haori ：羽織外套（coat，vest 前面開＋deco 'haori'）：素色＋下擺深色帶＋胸前兩顆白家紋（貼圖），胸前白色羽織繩＋小流蘇球（3D）
 * 貼圖座標跟背心挖洞圖一樣：x＝繞身體一圈（128＝正前方、384＝正後方），y＝從領口（0）到下擺（256）
 */
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const T0 = 0.62;
const T3 = 2.27;
const py = (th) => ((th - T0) / (T3 - T0)) * 256;
const px = (ph) => (ph / (Math.PI * 2)) * 512;

/** 振袖：底色 c1、腰帶 c2 */
export function kimonoPattern(g2, c1, c2, open = 0.32) {
  g2.fillStyle = hex(c1);
  g2.fillRect(0, 0, 512, 256);
  // 散落的小五瓣花（白、帶子色交錯）
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 512;
    const y = rnd() * 256;
    if (y > py(1.42) && y < py(1.8)) continue; // 腰帶那段不畫
    g2.fillStyle = i % 3 ? 'rgba(255,250,242,0.85)' : hex(c2);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g2.beginPath();
      g2.arc(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 3.4, 0, Math.PI * 2);
      g2.fill();
    }
    g2.fillStyle = '#f6d36a';
    g2.beginPath();
    g2.arc(x, y, 1.8, 0, Math.PI * 2);
    g2.fill();
  }
  // 交領：V 字兩邊一條白色半襟（右邊蓋左邊，左邊那條長一點）
  const cx = px(Math.PI / 2);
  g2.strokeStyle = '#fffaf2';
  g2.lineCap = 'round';
  g2.lineWidth = 11;
  for (const [s, end] of [[-1, 1.6], [1, 1.5]]) {
    g2.beginPath();
    g2.moveTo(px(Math.PI / 2 + s * (open + 0.25)), 0);
    g2.lineTo(cx, py(end));
    g2.stroke();
  }
  // 腰帶（帶子色）＋中間一條細細的白色帶締
  g2.fillStyle = hex(c2);
  g2.fillRect(0, py(1.45), 512, py(1.78) - py(1.45));
  g2.fillStyle = '#fffaf2';
  g2.fillRect(0, (py(1.45) + py(1.78)) / 2 - 2, 512, 4);
  // 下擺一條帶子色滾邊
  g2.fillStyle = hex(c2);
  g2.fillRect(0, 244, 512, 12);
}

/** 振袖 3D：背後蝴蝶結、兩邊垂下的寬袖 */
export function addKimonoTrim(add, sphere, mat, o, R) {
  const base = mat(o.c1);
  const band = mat(o.c2);
  const waist = 0.36 + R * Math.cos(1.62) * 0.88;
  // 背後的太鼓蝴蝶結
  for (const s of [-1, 1]) {
    const wing = sphere(0.075, band, s * 0.09, waist + 0.03, -R - 0.03, 1.4, 0.9, 0.45);
    wing.rotation.z = s * 0.25;
  }
  sphere(0.045, band, 0, waist + 0.03, -R - 0.05, 1, 1.1, 0.7);
  for (const s of [-1, 1]) {
    const tail = sphere(0.05, band, s * 0.04, waist - 0.07, -R - 0.02, 0.8, 1.6, 0.4);
    tail.rotation.z = s * 0.2;
  }
  // 兩邊垂下的寬袖（振袖）：從肩膀後面垂到腰下
  // 12/14 作者：袖子形狀要像真的和服袖——扁扁的長方形袋子、下面兩角圓圓的，從手臂下面垂下來
  const W = 0.26; // 前後寬
  const H = 0.24; // 上下長
  const r = 0.08; // 下面兩角的圓角
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, 0);
  shape.lineTo(W / 2, 0);
  shape.lineTo(W / 2, -H + r);
  shape.quadraticCurveTo(W / 2, -H, W / 2 - r, -H);
  shape.lineTo(-W / 2 + r, -H);
  shape.quadraticCurveTo(-W / 2, -H, -W / 2, -H + r);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
  geo.translate(0, 0, -0.0175);
  geo.rotateY(Math.PI / 2); // 平面轉成「前後」方向，厚度在左右
  for (const s of [-1, 1]) {
    const slv = add(geo, base, s * 0.385, 0.46, -0.02);
    slv.rotation.z = s * 0.1; // 下面微微往外飄
    const cuff = add(new THREE.BoxGeometry(0.05, 0.018, W - r * 2 + 0.02), band, s * (0.385 + Math.sin(0.1) * H), 0.46 - H * Math.cos(0.1) - 0.004, -0.02);
    cuff.rotation.z = s * 0.1;
  }
}

/** 羽織：底色 c1、家紋和繩子 c2 */
export function haoriPattern(g2, c1, c2) {
  g2.fillStyle = hex(c1);
  g2.fillRect(0, 0, 512, 256);
  // 很淡的直條紋（布料感）
  g2.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < 512; x += 10) g2.fillRect(x, 0, 3, 256);
  // 家紋（簡單的圓圈＋小花）
  // 胸前兩顆＋背後正中間一顆（大一點）
  for (const [x, y, R] of [[px(Math.PI / 2 - 0.62), py(1.15), 9], [px(Math.PI / 2 + 0.62), py(1.15), 9], [px(Math.PI * 1.5), py(0.95), 14]]) {
    g2.strokeStyle = hex(c2);
    g2.lineWidth = 2.5;
    g2.beginPath();
    g2.arc(x, y, R, 0, Math.PI * 2);
    g2.stroke();
    g2.fillStyle = hex(c2);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g2.beginPath();
      g2.arc(x + Math.cos(a) * R * 0.4, y + Math.sin(a) * R * 0.4, R * 0.29, 0, Math.PI * 2);
      g2.fill();
    }
  }
  // 下擺深色寬帶
  g2.fillStyle = 'rgba(0,0,0,0.28)';
  g2.fillRect(0, 222, 512, 34);
}

/** 羽織 3D：胸前白色羽織繩（兩條斜斜的繩子在中間打結，下面一顆小流蘇球） */
export function addHaoriTrim(add, sphere, mat, o, cz) {
  const cord = mat(o.c2);
  const y = 0.4;
  for (const s of [-1, 1]) {
    const x0 = s * 0.115;
    const z0 = cz(y + 0.02) + 0.012;
    const c = add(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 6), cord, x0 / 2, y + 0.01, z0 + 0.01);
    c.rotation.z = s * 1.25;
  }
  sphere(0.022, cord, 0, y, cz(y) + 0.03);
  sphere(0.026, cord, 0, y - 0.05, cz(y - 0.05) + 0.03, 0.9, 1.4, 0.9);
}
