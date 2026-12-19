import * as THREE from 'three';

/**
 * 🏮 緣日手作的門口擺設（作者 12/19 10:24 確認示意圖；yardModels.js 已經很大，規範 14 另開新檔）
 *   enn_yatai：屋台攤位——木櫃台、四根柱子、斜屋頂、紅白條紋布簾、招牌、屋簷一排燈泡、櫃台上蘋果糖和棉花糖
 *   enn_mikoshi：小神轎——兩根抬槓上的黑漆轎身、紅柱、金色屋頂、頂上一隻金色鳳凰、四角金鈴；晚上金色會微微發亮
 * buildYardEnnichi(id, h)：是這裡的擺設就建好回傳 true（原點在中間、底部貼地、長的一邊沿著 x）
 */
let signTex = null;
function signMap() {
  if (signTex) return signTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f6ecd2';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#6a4428';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 248, 88);
  g.fillStyle = '#c0392b';
  g.font = 'bold 56px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('屋台', 128, 50);
  signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  return signTex;
}

export function buildYardEnnichi(id, { g, add, box, cyl, mat, glowMat }) {
  if (id === 'enn_yatai') {
    const wood = mat(0x8a5a36);
    const dark = mat(0x6a4428);
    box(2.2, 0.85, 0.6, wood, 0, 0.425, 0.25);
    for (const x of [-1.05, 1.05]) for (const z of [-0.5, 0.52]) cyl(0.05, 2.2, dark, x, 1.1, z, 6);
    const roof = box(2.5, 0.08, 1.5, mat(0x5e3e24), 0, 2.25, 0.02);
    roof.rotation.x = 0.16;
    const red = new THREE.MeshStandardMaterial({ color: 0xd85a30, emissive: 0xd85a30, emissiveIntensity: 0.35, flatShading: true });
    const white = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, emissive: 0xf6f1e6, emissiveIntensity: 0.25, flatShading: true });
    for (let i = 0; i < 7; i++) box(0.3, 0.36, 0.03, i % 2 ? white : red, -0.9 + i * 0.3, 1.78, 0.76);
    const sign = add(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: signMap() }), 0, 2.6, 0.55);
    sign.rotation.x = -0.05;
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.06, 8, 6), glowMat(0xffd27a), -0.85 + i * 0.34, 1.55, 0.8);
    // 櫃台上：蘋果糖（紅球插竹籤）、棉花糖（粉白大球）
    for (let i = 0; i < 4; i++) {
      add(new THREE.SphereGeometry(0.07, 10, 8), mat(0xd8262a, { roughness: 0.25 }), -0.8 + i * 0.16, 0.98, 0.3);
      cyl(0.008, 0.18, mat(0xe8d6a8), -0.8 + i * 0.16, 1.1, 0.3, 4);
    }
    for (const [x, c] of [[0.45, 0xffc8dc], [0.75, 0xf6f6ff]]) {
      add(new THREE.SphereGeometry(0.15, 12, 10), mat(c, { roughness: 1 }), x, 1.18, 0.3);
      cyl(0.01, 0.3, mat(0xe8d6a8), x, 0.98, 0.3, 4);
    }
    return true;
  }
  if (id === 'enn_mikoshi') {
    const lacquer = mat(0x1e1a1a, { roughness: 0.35 });
    const red = mat(0xc0302a, { roughness: 0.45 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe8b830, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.2 });
    // 兩根抬槓＋底座
    for (const z of [-0.45, 0.45]) box(2.6, 0.08, 0.08, mat(0x8a6a48), 0, 0.42, z);
    for (const x of [-0.9, 0.9]) box(0.08, 0.42, 1.0, mat(0x6a4428), x, 0.21, 0); // 放在兩個木架上
    box(1.0, 0.14, 1.0, lacquer, 0, 0.53, 0);
    box(1.06, 0.04, 1.06, gold, 0, 0.62, 0);
    // 轎身：黑漆箱＋四根紅柱＋金邊
    box(0.68, 0.55, 0.68, lacquer, 0, 0.92, 0);
    for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) cyl(0.035, 0.62, red, x, 0.95, z, 8);
    box(0.78, 0.04, 0.78, gold, 0, 1.27, 0);
    // 金色小門（前面）
    box(0.3, 0.38, 0.02, gold, 0, 0.9, 0.35);
    // 屋頂：四面往上收的金色屋頂（四角錐）＋翹起來的屋簷
    const roof = add(new THREE.ConeGeometry(0.72, 0.5, 4), gold, 0, 1.55, 0);
    roof.rotation.y = Math.PI / 4;
    box(1.1, 0.04, 1.1, lacquer, 0, 1.31, 0);
    // 頂上的金色鳳凰（身體＋兩片翅膀＋長尾巴）
    const bird = new THREE.Group();
    bird.position.set(0, 1.88, 0);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), gold);
    body.scale.set(1.4, 1, 1);
    bird.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), gold);
    head.position.set(0.1, 0.06, 0);
    bird.add(head);
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), gold);
      w.position.set(-0.02, 0.08, s * 0.08);
      w.rotation.set(s * -0.9, 0, 0.3);
      bird.add(w);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 4), gold);
    tail.position.set(-0.2, 0.05, 0);
    tail.rotation.z = Math.PI / 2 + 0.4;
    bird.add(tail);
    g.add(bird);
    // 四角金鈴＋紅流蘇
    for (const x of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        add(new THREE.SphereGeometry(0.035, 8, 6), gold, x, 1.24, z);
        cyl(0.006, 0.16, red, x, 1.12, z, 4);
      }
    }
    // 晚上金色微微發亮（campgroundRoom 會呼叫 tick）
    g.userData.tick = (_dt, time) => {
      gold.emissiveIntensity = 0.25 + Math.sin(time * 1.6) * 0.08;
    };
    return true;
  }
  return false;
}
