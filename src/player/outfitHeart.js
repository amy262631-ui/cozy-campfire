/**
 * 💖 愛心蝴蝶結魔法少女（作者 12/18 概念圖；月票 12/25 開賣，買一次 4 色隨時換）
 *   洋裝：泡泡短袖、胸前大蝴蝶結＋愛心、奶油色上身、腰帶、兩層荷葉裙＋淺色襯裙
 *   髮夾：縮小版愛心蝴蝶結＋金色夾子，夾在頭的側邊、浮在頭髮外面（上一版火苗髮夾被假髮蓋住）
 *   魔杖：原創玩具感魔法杖——愛心寶石＋蝴蝶結翅膀頂端、金環、透明杖身裝亮片、條紋握把、圓球尾端
 *         手握在握把中間、往外斜（上一版太長、直直往上，戳到臉）
 *   顏色：c1 主色、c2 淺色（襯裙、袖口、腰帶）、c3 深色（蝴蝶結）
 *   座標跟 outfitMagic.js 一樣：身體半徑 0.352、中心 y 0.36；頭的中心在 0；手的中心在 0
 */
import * as THREE from 'three';

const CREAM = 0xfff6d8;
const GOLD = 0xffd84a;
const R = 0.352;
const bodyR = (y) => {
  const k = (y - 0.36) / (R * 0.88);
  return R * 1.02 * Math.sqrt(Math.max(0, 1 - k * k));
};
/** 兩個顏色混一混（t＝0 是 a、1 是 b） */
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide });
const gloss = (c, glow = 0.25) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: glow, roughness: 0.25, metalness: 0.1 });

let heartGeo = null;
/** 💗 立體愛心（共用形狀，大小 1） */
function heart() {
  if (heartGeo) return heartGeo;
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-0.55, -0.45, -1.05, -0.05, -0.95, 0.4);
  s.bezierCurveTo(-0.85, 0.85, -0.25, 0.95, 0, 0.5);
  s.bezierCurveTo(0.25, 0.95, 0.85, 0.85, 0.95, 0.4);
  s.bezierCurveTo(1.05, -0.05, 0.55, -0.45, 0, -0.9);
  heartGeo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2, curveSegments: 10 });
  heartGeo.center();
  return heartGeo;
}

/**
 * 🎀 愛心蝴蝶結（洋裝胸前、髮夾、魔杖頂端共用）：兩個圓圓的蝴蝶結耳朵＋兩條垂下來的帶子＋中間一顆愛心
 *   放進 parent，中心在 (0,0,0)、面向 +z，大小 1 ＝ 寬約 0.12
 */
function heartBow(parent, o, { tails = true } = {}) {
  const bowM = cloth(o.c3 ?? o.c1);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), bowM);
    loop.position.set(s * 0.036, 0.006, -0.004);
    loop.scale.set(1.15, 0.85, 0.45);
    loop.rotation.z = s * -0.35;
    parent.add(loop);
    if (tails) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.05, 0.008), bowM);
      tail.position.set(s * 0.014, -0.038, -0.002);
      tail.rotation.z = s * 0.35;
      parent.add(tail);
    }
  }
  const h = new THREE.Mesh(heart(), gloss(mix(o.c1, 0xffffff, 0.45), 0.2));
  h.scale.setScalar(0.021);
  h.position.z = 0.008;
  parent.add(h);
}

/** 👗 愛心蝴蝶結魔法洋裝 */
export function buildHeartDress(add, sphere, mat, o, g) {
  const waistY = 0.27;
  add(new THREE.SphereGeometry(R, 40, 14, 0, Math.PI * 2, 0.62, 1.25), cloth(CREAM), 0, 0.36, 0, 1.02, 0.88, 1).renderOrder = 1; // 奶油色上身
  const rw = bodyR(waistY) + 0.004;
  const lathe = (pts, c, ro) => {
    const m = add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 44), cloth(c), 0, 0, 0, 1, 1, 0.95);
    m.renderOrder = ro;
    return m;
  };
  const tier2 = mix(o.c1, o.c2, 0.35);
  // 作者 12/18「裙擺改短一點」：下擺從貼地拉到 y≈0.09，看得到腳
  lathe([[rw - 0.01, 0.2], [0.44, 0.13], [0.48, 0.095], [0.48, 0.09]], o.c2, 1); // 最下面露出來的淺色襯裙
  lathe([[rw, 0.22], [0.43, 0.15], [0.46, 0.117], [0.46, 0.112]], tier2, 2); // 第二層荷葉裙
  lathe([[rw, waistY], [rw + 0.04, 0.23], [0.41, 0.18], [0.43, 0.16], [0.43, 0.155]], o.c1, 3); // 第一層
  // 荷葉邊：兩層下擺各一圈小波浪
  for (const [r, y, c, n] of [[0.43, 0.158, o.c1, 22], [0.46, 0.114, tier2, 24], [0.48, 0.092, o.c2, 26]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      sphere(0.03, mat(c), Math.cos(a) * r, y, Math.sin(a) * r * 0.95, 1.1, 0.55, 0.6).lookAt(Math.cos(a) * 3, y, Math.sin(a) * 3);
    }
  }
  // 腰帶
  const belt = add(new THREE.TorusGeometry(rw + 0.004, 0.017, 6, 40), mat(mix(o.c2, 0x9fe1cb, 0.35)), 0, waistY, 0, 1, 1, 0.97);
  belt.rotation.x = Math.PI / 2;
  // 泡泡短袖＋淺色袖口
  for (const s of [-1, 1]) {
    sphere(0.085, mat(o.c1), s * 0.3, 0.47, 0.01, 1, 0.82, 1);
    const cuff = add(new THREE.TorusGeometry(0.06, 0.012, 6, 20), mat(o.c2), s * 0.34, 0.41, 0.01);
    cuff.rotation.set(Math.PI / 2, 0, s * 0.5);
  }
  // 胸前大蝴蝶結＋愛心
  const bow = new THREE.Group();
  bow.position.set(0, 0.47, bodyR(0.47) * 0.98 + 0.03);
  bow.scale.setScalar(2.4); // 作者 12/18「蝴蝶結要大」：跟概念圖一樣佔滿胸前
  heartBow(bow, o);
  g.add(bow);
}

/** 🎀 愛心蝴蝶結髮夾：夾在頭的右前側，浮在頭髮外面 */
export function buildHeartClip(add, sphere, mat, o, g) {
  const pos = new THREE.Vector3(-0.255, 0.215, 0.2); // 貼著頭（半徑約 0.39）；戴假髮時 ProceduralFox 會照頭髮蓬度放大、往外推
  const clip = new THREE.Group();
  clip.position.copy(pos);
  clip.lookAt(pos.clone().multiplyScalar(2)); // 面向外面
  clip.scale.setScalar(1.35);
  heartBow(clip, o, { tails: false });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.01), gloss(GOLD, 0.3));
  bar.position.set(0, -0.03, -0.01);
  clip.add(bar);
  g.add(clip);
  g.userData.hatTop = 0;
}

/** 🪄 愛心魔法杖：手握握把中間，往外斜、往前一點，頂端離臉遠一點 */
export function buildHeartWand(add, sphere, mat, o, g) {
  const w = new THREE.Group();
  w.rotation.set(0.3, 0, -0.5); // 往前 0.3、往外（右手的外面）0.5
  w.scale.setScalar(1.25); // 小一點看不清楚，放大一點（頂端還是在臉外面）
  w.position.set(0.01, 0.0, 0.05);
  const gold = gloss(GOLD, 0.3);
  const c2 = mix(o.c1, 0xffffff, 0.5);
  const at = (geo, m, y, sx = 1, sy = 1, sz = 1) => {
    const me = new THREE.Mesh(geo, m);
    me.position.y = y;
    me.scale.set(sx, sy, sz);
    w.add(me);
    return me;
  };
  // 握把（條紋）＋圓球尾端
  at(new THREE.CylinderGeometry(0.016, 0.019, 0.1, 12), mat(c2), -0.01);
  for (const y of [-0.04, -0.015, 0.01]) at(new THREE.TorusGeometry(0.018, 0.004, 6, 14), mat(0xffffff), y).rotation.x = Math.PI / 2;
  at(new THREE.SphereGeometry(0.022, 12, 10), gloss(o.c3 ?? o.c1, 0.3), -0.072);
  // 金環＋透明杖身（裡面有亮片）＋金環
  at(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 14), gold, 0.045);
  const tube = at(new THREE.CylinderGeometry(0.013, 0.013, 0.1, 12), new THREE.MeshStandardMaterial({ color: mix(o.c2, 0xffffff, 0.3), transparent: true, opacity: 0.55, roughness: 0.1 }), 0.1);
  tube.renderOrder = 2;
  for (const [y, c] of [[0.07, GOLD], [0.09, 0xffffff], [0.11, o.c1], [0.13, GOLD]]) at(new THREE.SphereGeometry(0.006, 6, 5), gloss(c, 0.5), y);
  at(new THREE.CylinderGeometry(0.02, 0.016, 0.014, 14), gold, 0.155);
  // 頂端：金框愛心＋蝴蝶結翅膀＋發光寶石
  const top = new THREE.Group();
  top.position.y = 0.2;
  w.add(top);
  const frame = new THREE.Mesh(heart(), gold);
  frame.scale.set(0.034, 0.034, 0.012);
  top.add(frame);
  const gem = new THREE.Mesh(heart(), gloss(o.c3 ?? o.c1, 0.45));
  gem.scale.set(0.026, 0.026, 0.02);
  gem.position.z = 0.006;
  top.add(gem);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), mat(o.c1));
    wing.position.set(s * 0.042, -0.012, -0.004);
    wing.scale.set(1, 0.6, 0.35);
    wing.rotation.z = s * 0.45;
    top.add(wing);
  }
  g.add(w);
}
