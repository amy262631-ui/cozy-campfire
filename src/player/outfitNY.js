import * as THREE from 'three';

/**
 * 🎆 2027 立體彈簧髮箍（作者 12/6 跨年活動；outfit3d.js 已經 1,100 多行，規範 14 另開新檔）
 *   香檳金的細頭箍跨過頭頂（往前一點，從兩隻耳朵前面過，不擋耳朵）＋頭頂四根小彈簧頂著立體「2」「0」「2」「7」
 *   走路、跳舞時數字 Q 彈晃動（animateNY），旁邊幾顆自發光小星星一閃一閃
 * buildExtraOutfit(o, g, h)：o.kind 是這裡的就建好回傳 true；不是回傳 false（outfit3d 照舊）
 */
const digitTex = new Map();
function digitMap(ch) {
  if (digitTex.has(ch)) return digitTex.get(ch);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 58px system-ui, "Arial Rounded MT Bold", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 10;
  g.strokeStyle = '#8a5a14';
  g.strokeText(ch, 32, 35);
  const gr = g.createLinearGradient(0, 8, 0, 60);
  gr.addColorStop(0, '#fff4c2');
  gr.addColorStop(0.5, '#ffd24a');
  gr.addColorStop(1, '#e0a020');
  g.fillStyle = gr;
  g.fillText(ch, 32, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  digitTex.set(ch, t);
  return t;
}

export function buildExtraOutfit(o, g, { add, m1 }) {
  if (o.kind !== 'ny2027') return false;
  // 頭箍：半圈細環，從左耳前面跨過頭頂到右耳前面
  const band = add(new THREE.TorusGeometry(0.37, 0.022, 8, 28, Math.PI), m1, 0, 0.12, 0.1);
  band.rotation.z = 0; // 環在 x-y 平面：左右兩端往下
  // 四根小彈簧＋數字
  const springM = new THREE.MeshStandardMaterial({ color: 0xe8c068, metalness: 0.6, roughness: 0.35 });
  const coil = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.9) * 0.018, i * 0.0055, Math.sin(i * 0.9) * 0.018))),
    40,
    0.005,
    5,
  );
  const digits = [];
  ['2', '0', '2', '7'].forEach((ch, i) => {
    const x = (i - 1.5) * 0.12;
    const y0 = 0.12 + Math.sqrt(0.37 * 0.37 - x * x) - 0.01; // 頭箍在這個 x 的高度
    const pivot = new THREE.Group();
    pivot.position.set(x, y0, 0.1);
    pivot.rotation.z = -x * 0.9; // 往外散開一點
    const sp = new THREE.Mesh(coil, springM);
    pivot.add(sp);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: digitMap(ch), transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    num.position.y = 0.19;
    pivot.add(num);
    g.add(pivot);
    digits.push({ pivot, num, ph: i * 1.3 });
  });
  // 自發光小星星
  const starM = new THREE.MeshBasicMaterial({ color: 0xfff2a0, toneMapped: false });
  const stars = [
    [-0.3, 0.62, 0.12],
    [0.31, 0.58, 0.1],
    [0.02, 0.78, 0.08],
  ].map(([x, y, z], i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), starM);
    s.position.set(x, y, z);
    g.add(s);
    return { s, ph: i * 2.1 };
  });
  g.userData.ny = { digits, stars };
  g.userData.hatTop = 0.82; // 名牌放在數字上面
  return true;
}

/** 每幀：數字在彈簧上 Q 彈晃動、星星一閃一閃（outfit3d.animateOutfit 叫） */
export function animateNY(g, t) {
  const d = g.userData.ny;
  if (!d) return;
  for (const q of d.digits) {
    q.pivot.rotation.x = Math.sin(t * 7 + q.ph) * 0.12;
    q.num.position.y = 0.19 + Math.sin(t * 9 + q.ph) * 0.012;
    q.num.rotation.z = Math.sin(t * 5 + q.ph) * 0.15;
  }
  for (const q of d.stars) {
    const k = 0.7 + 0.5 * Math.max(0, Math.sin(t * 3 + q.ph));
    q.s.scale.setScalar(k);
    q.s.rotation.y = t * 2 + q.ph;
  }
}
