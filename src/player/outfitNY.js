import * as THREE from 'three';

/**
 * 🎆 2027 立體彈簧髮箍（作者 12/6 跨年活動；outfit3d.js 已經 1,100 多行，規範 14 另開新檔）
 *   香檳金頭箍沿著頭型彎（往前傾，從兩隻耳朵前面過，不擋耳朵）＋上半圈蓬蓬的金蔥彩帶夾亮片星星＋插在上面的大大彩色金蔥「2027」
 *   作者 12/6 15:12～15:19：數字大、繽紛、熱鬧，照片那種彩帶在數字底部；背面不要自動轉正，跟實物一樣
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
  // 亮粉（像照片那種金蔥字）：字裡面撒滿小亮點
  g.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < 260; k++) {
    g.fillStyle = k % 3 ? 'rgba(255,255,255,0.55)' : 'rgba(255,240,170,0.8)';
    const r = 0.8 + Math.random() * 1.8;
    g.fillRect(Math.random() * 128, Math.random() * 128, r, r);
  }
  g.globalCompositeOperation = 'source-over';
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
const NY_TXT = ['2', '0', '2', '7'];
const RIBBON_COLORS = [0xff3d6e, 0xffc21a, 0x22c3e6, 0x9b5de5, 0x3ddc84, 0xff8a3d];

export function buildExtraOutfit(o, g, { m1 }) {
  if (o.kind !== 'ny2027') return false;
  // 頭箍：沿著頭型彎的弧線（從左邊臉頰旁經過頭頂到右邊），兩端小圓珠
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => bandAt(-1.35 + (i / 20) * 2.7)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 48, 0.024, 8), m1));
  const capM = new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.7, roughness: 0.25 });
  for (const a of [-1.35, 1.35]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), capM);
    bandAt(a, b.position);
    g.add(b);
  }
  const up = new THREE.Vector3(0, 1, 0);
  const nrm = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  // 🎀 金蔥彩帶（作者 12/6 15:19 給的照片）：頭箍上半圈一整條蓬蓬的金蔥，一根一根往外炸開，數字就插在彩帶上
  const N = 520;
  const strand = new THREE.BoxGeometry(0.008, 0.09, 0.003);
  strand.translate(0, 0.045, 0);
  // 不吃燈光（金屬沒有環境貼圖會發黑、灰灰的）：顏色鮮艷、晚上也亮亮的；每根深淺不一，看起來有層次
  const tinsel = new THREE.InstancedMesh(strand, new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  const col = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const a = -1.05 + Math.random() * 2.1;
    bandAt(a, pos);
    nrm.copy(pos).divide(HEAD).normalize();
    dummy.position.copy(pos);
    dummy.quaternion.setFromUnitVectors(up, nrm.add(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.3) * 1.2, (Math.random() - 0.3) * 1.6)).normalize());
    const len = 0.6 + Math.random() * 0.7;
    dummy.scale.set(1, len, 1);
    dummy.updateMatrix();
    tinsel.setMatrixAt(k, dummy.matrix);
    tinsel.setColorAt(k, col.setHex(RIBBON_COLORS[k % RIBBON_COLORS.length]).multiplyScalar(0.55 + Math.random() * 0.45).lerp(new THREE.Color(0xffffff), k % 7 === 0 ? 0.55 : 0)); // 摻一點銀色
  }
  tinsel.userData.fluff = true; // 炸開的細絲不算帽子的邊（漫畫髮夾才不會被推到半空中，作者 12/30 19:19）
  g.add(tinsel);
  // ⭐ 彩帶裡夾著亮片小星星（金、銀、紅、藍），一閃一閃
  const starShape = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.011 : 0.026;
    const an = (k / 10) * Math.PI * 2 + Math.PI / 2;
    starShape[k ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r);
  }
  const starGeo = new THREE.ShapeGeometry(starShape);
  const STAR_COLORS = [0xffd24a, 0xe8eef5, 0xff3d6e, 0x3d7bff, 0x3ddc84];
  const sparkles = [];
  for (let k = 0; k < 16; k++) {
    const a = -1.0 + (k / 15) * 2.0 + (Math.random() - 0.5) * 0.08;
    bandAt(a, pos);
    nrm.copy(pos).divide(HEAD).normalize();
    const s = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: STAR_COLORS[k % STAR_COLORS.length], metalness: 0.8, roughness: 0.2, emissive: STAR_COLORS[k % STAR_COLORS.length], emissiveIntensity: 0.35, side: THREE.DoubleSide }));
    s.position.copy(pos).addScaledVector(nrm, 0.03 + Math.random() * 0.03);
    s.position.z += 0.02;
    s.lookAt(s.position.clone().add(nrm).add(new THREE.Vector3(0, 0, 0.6)));
    s.rotateZ(Math.random() * Math.PI);
    s.userData.fluff = true;
    g.add(s);
    sparkles.push({ s, ph: k * 1.37, m: s.material });
  }
  // 2027：四個大大的彩色金蔥數字，插在彩帶上、挨在一起（真的立體板子，背面看就是反過來的，跟實物一樣）
  const digits = [];
  NY_TXT.forEach((ch, i) => {
    const a = (i - 1.5) * 0.3;
    const pivot = new THREE.Group();
    bandAt(a, pivot.position);
    nrm.copy(pivot.position).divide(HEAD).normalize();
    pivot.quaternion.setFromUnitVectors(up, nrm.lerp(up, 0.55).normalize());
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.23), new THREE.MeshBasicMaterial({ map: digitMap(ch, i), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    num.position.set(0, 0.13, 0.01);
    num.userData.fluff = true;
    pivot.add(num);
    g.add(pivot);
    digits.push({ pivot, num, ph: i * 1.3, q0: pivot.quaternion.clone() });
  });
  g.userData.ny = { digits, sparkles };
  g.userData.hatTop = 0.55; // 頂石頭、舉的魚剛好在數字上面（12/29 作者 20:36：原本 0.82 魚飄太高）
  return true;
}

/** 每幀：數字輕輕晃（插在彩帶上會抖）、星星亮片一閃一閃（outfit3d.animateOutfit 叫） */
const wob = new THREE.Quaternion();
const wobE = new THREE.Euler();
export function animateNY(g, t) {
  const d = g.userData.ny;
  if (!d) return;
  for (const q of d.digits) {
    wobE.set(Math.sin(t * 6 + q.ph) * 0.06, 0, Math.sin(t * 4.5 + q.ph) * 0.05);
    q.pivot.quaternion.copy(q.q0).multiply(wob.setFromEuler(wobE));
  }
  for (const q of d.sparkles) q.m.emissiveIntensity = 0.2 + 0.8 * Math.max(0, Math.sin(t * 3.5 + q.ph)) ** 3;
}
