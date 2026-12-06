import * as THREE from 'three';

/**
 * 🎆 2027 立體彈簧髮箍（作者 12/6 跨年活動；outfit3d.js 已經 1,100 多行，規範 14 另開新檔）
 *   香檳金頭箍沿著頭型彎（往前傾，從兩隻耳朵前面過，不擋耳朵）＋四根小彈簧頂著大大的彩色「2」「0」「2」「7」
 *   兩側冒出捲捲彩帶、頭旁邊一圈亮亮小彩片和星星（作者 12/6 15:12：數字大、繽紛、熱鬧）
 *   戴假髮時 ProceduralFox 會照頭髮蓬度放大、往上抬，頭箍一樣貼著頭髮外面
 * buildExtraOutfit(o, g, h)：o.kind 是這裡的就建好回傳 true；不是回傳 false（outfit3d 照舊）
 */
const digitTex = new Map();
// 作者 12/6 15:12：數字大一點、顏色繽紛（每個數字一種顏色，白邊＋深色外框，像彩色氣球字）
const DIGIT_COLORS = [
  ['#ff8fa8', '#ff3d6e', '#b0123f'], // 2 桃紅
  ['#fff3a0', '#ffc21a', '#b07a00'], // 0 金黃
  ['#9ff3ff', '#22c3e6', '#0a6e8a'], // 2 天藍
  ['#d9b3ff', '#9b5de5', '#4f2190'], // 7 紫
];
function digitMap(ch, i) {
  const key = ch + i;
  if (digitTex.has(key)) return digitTex.get(key);
  const [hi, mid, lo] = DIGIT_COLORS[i % DIGIT_COLORS.length];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.font = '900 118px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 22;
  g.strokeStyle = lo;
  g.strokeText(ch, 64, 70);
  g.lineWidth = 11;
  g.strokeStyle = '#ffffff';
  g.strokeText(ch, 64, 70);
  const gr = g.createLinearGradient(0, 14, 0, 118);
  gr.addColorStop(0, hi);
  gr.addColorStop(0.55, mid);
  gr.addColorStop(1, lo);
  g.fillStyle = gr;
  g.fillText(ch, 64, 70);
  // 亮亮的小反光
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.beginPath();
  g.ellipse(46, 40, 9, 5, -0.6, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  digitTex.set(key, t);
  return t;
}

// 頭的形狀（ProceduralFox：半徑 0.37、縮放 [1.1, 0.95, 1]）；頭箍貼著頭皮外面一點點
const HEAD = new THREE.Vector3(0.37 * 1.1, 0.37 * 0.95, 0.37).multiplyScalar(1.06);
const TILT = 0.38; // 頭箍往前傾：從兩隻耳朵前面過，不擋耳朵
/** 頭箍上角度 a（0＝頭頂，±＝往兩側往下）的位置 */
const bandAt = (a, out = new THREE.Vector3()) => out.set(Math.sin(a), Math.cos(a) * Math.cos(TILT), Math.cos(a) * Math.sin(TILT)).multiply(HEAD);
const RIBBON_COLORS = [0xff3d6e, 0xffc21a, 0x22c3e6, 0x9b5de5, 0x3ddc84, 0xff8a3d];

export function buildExtraOutfit(o, g, { m1 }) {
  if (o.kind !== 'ny2027') return false;
  // 頭箍：沿著頭型彎的弧線（從左邊臉頰旁經過頭頂到右邊），兩端小圓珠
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => bandAt(-1.35 + (i / 20) * 2.7)));
  const band = new THREE.Mesh(new THREE.TubeGeometry(arc, 48, 0.024, 8), m1);
  g.add(band);
  const capM = new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.7, roughness: 0.25 });
  for (const a of [-1.35, 1.35]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), capM);
    bandAt(a, b.position);
    g.add(b);
  }
  // 四根小彈簧＋大大的彩色數字
  const springM = new THREE.MeshStandardMaterial({ color: 0xffe08a, metalness: 0.7, roughness: 0.3 });
  const coil = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(Array.from({ length: 29 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.9) * 0.02, i * 0.0055, Math.sin(i * 0.9) * 0.02))),
    48,
    0.006,
    5,
  );
  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  const digits = [];
  ['2', '0', '2', '7'].forEach((ch, i) => {
    const a = (i - 1.5) * 0.34; // 在頭箍上的角度
    const pivot = new THREE.Group();
    bandAt(a, pivot.position);
    tmp.copy(pivot.position).divide(HEAD).normalize(); // 頭皮往外的方向
    pivot.quaternion.setFromUnitVectors(up, tmp.lerp(up, 0.45).normalize()); // 往外散開一點，不要太歪
    pivot.add(new THREE.Mesh(coil, springM));
    // 用 Sprite：不管從哪個角度看（側面、背後的其他玩家）數字都正面朝你；霧要關掉，不然營火廣場看不到
    const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: digitMap(ch, i), alphaTest: 0.05, toneMapped: false, fog: false }));
    num.scale.set(0.2, 0.2, 1);
    num.position.y = 0.25;
    pivot.add(num);
    g.add(pivot);
    digits.push({ pivot, num, ph: i * 1.3, q0: pivot.quaternion.clone() });
  });
  // 🎀 捲捲彩帶：從頭箍兩側冒出來，彩色細帶子捲成螺旋垂下來，會晃
  const ribbons = [];
  const rib = (a, side, col, len, k) => {
    const pts = Array.from({ length: 22 }, (_, j) => {
      const u = j / 21;
      return new THREE.Vector3(side * (0.02 + u * 0.1) + Math.cos(u * 11 + k) * 0.035 * u, -u * len, Math.sin(u * 11 + k) * 0.035 * u);
    });
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.009, 4),
      new THREE.MeshStandardMaterial({ color: col, metalness: 0.45, roughness: 0.3, emissive: col, emissiveIntensity: 0.25 }),
    );
    m.scale.z = 0.4; // 壓扁一點，像緞帶
    const piv = new THREE.Group();
    bandAt(a, piv.position);
    piv.add(m);
    g.add(piv);
    ribbons.push({ piv, ph: ribbons.length * 0.9, side });
  };
  [
    [-0.95, -1, 0.3],
    [-0.8, -1, 0.22],
    [-1.05, -1, 0.26],
    [0.95, 1, 0.3],
    [0.8, 1, 0.22],
    [1.05, 1, 0.26],
  ].forEach(([a, side, len], i) => rib(a, side, RIBBON_COLORS[i % RIBBON_COLORS.length], len, i * 1.7));
  // ✨ 亮亮小彩片＋小星星：繞著頭慢慢轉、一閃一閃（自己會發光，晚上也熱鬧）
  const confGeo = new THREE.PlaneGeometry(0.028, 0.018);
  const starGeo = new THREE.OctahedronGeometry(0.024, 0);
  const sparkles = [];
  const ring = new THREE.Group();
  g.add(ring);
  for (let i = 0; i < 14; i++) {
    const isStar = i % 3 === 0;
    const col = isStar ? 0xfff2a0 : RIBBON_COLORS[i % RIBBON_COLORS.length];
    const s = new THREE.Mesh(isStar ? starGeo : confGeo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, toneMapped: false, transparent: true }));
    const a = (i / 14) * Math.PI * 2;
    const r = 0.5 + (i % 2) * 0.07;
    s.position.set(Math.cos(a) * r, 0.42 + Math.sin(i * 2.3) * 0.12, Math.sin(a) * r * 0.85);
    ring.add(s);
    sparkles.push({ s, ph: i * 1.1, y0: s.position.y });
  }
  g.userData.ny = { digits, ribbons, sparkles, ring };
  g.userData.hatTop = 0.92; // 名牌、頂石頭放在數字上面
  return true;
}

/** 每幀：數字在彈簧上 Q 彈晃動、彩帶擺動、彩片繞著頭轉一閃一閃（outfit3d.animateOutfit 叫） */
const wob = new THREE.Quaternion();
const wobE = new THREE.Euler();
export function animateNY(g, t) {
  const d = g.userData.ny;
  if (!d) return;
  for (const q of d.digits) {
    wobE.set(Math.sin(t * 7 + q.ph) * 0.14, 0, Math.sin(t * 5.5 + q.ph) * 0.1);
    q.pivot.quaternion.copy(q.q0).multiply(wob.setFromEuler(wobE));
    q.num.position.y = 0.25 + Math.sin(t * 9 + q.ph) * 0.014;
    q.num.material.rotation = Math.sin(t * 5 + q.ph) * 0.12;
  }
  for (const r of d.ribbons) {
    r.piv.rotation.z = Math.sin(t * 3 + r.ph) * 0.18 * r.side;
    r.piv.rotation.x = Math.sin(t * 2.3 + r.ph) * 0.15;
  }
  d.ring.rotation.y = t * 0.6;
  for (const q of d.sparkles) {
    const k = 0.6 + 0.6 * Math.max(0, Math.sin(t * 4 + q.ph));
    q.s.scale.setScalar(k);
    q.s.rotation.set(t * 2 + q.ph, t * 3 + q.ph, 0);
    q.s.position.y = q.y0 + Math.sin(t * 1.5 + q.ph) * 0.03;
    q.s.material.opacity = 0.55 + 0.45 * k;
  }
}
