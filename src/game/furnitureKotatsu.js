import * as THREE from 'three';

/**
 * ♨️ 暖桌（被爐）：2027/1/15（五）月票家具（作者 12/12 15:13～15:19 定案）
 *   矮木桌夾一床厚棉被（紅底白麻葉紋，買的時候照一般家具選顏色：底色換、白色花紋不變）、四邊和室座墊、
 *   桌子中間一鍋冒煙的小火鍋；4 人坐、4 份料理請客（catalog：dine 4、chairs、round 0、dineY）
 * 規則（規範 11）：煙一開始就建好，每幀只改位置、大小、透明度，不 new。
 */
export const KOTATSU_IDS = ['pass_kotatsu'];
/** 四個座位（跟 catalog 的 chairs 同一組、同順序）：homeRoom 用來看哪一邊有人坐 → 那一邊透出暖光 */
export const KOTATSU_SEATS = [[0, 0.54], [0, -0.54], [0.54, 0], [-0.54, 0]];

/** 白色麻葉紋（透明底）：整個遊戲共用一張；材質是透明的，配色（tint）不會改到它 */
let _asanoha = null;
function asanohaMat(shared) {
  if (_asanoha || typeof document === 'undefined') return _asanoha;
  const W = 96;
  const H = 84; // 兩排三角形（接縫處對得起來；比正三角形扁一點點，看不出來）
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.strokeStyle = 'rgba(255,255,255,0.92)';
  x.lineWidth = 2;
  x.lineCap = 'round';
  const s = W / 2;
  const h = H / 2;
  const pt = (i, r) => [i * s + (r % 2 ? s / 2 : 0), r * h];
  const line = (a, b) => {
    x.beginPath();
    x.moveTo(a[0], a[1]);
    x.lineTo(b[0], b[1]);
    x.stroke();
  };
  // 三角格子：每個三角形的三個角都連到中心＝麻葉
  for (let r = 0; r < 2; r++) {
    for (let i = -1; i <= 2; i++) {
      const up = [pt(i, r), pt(i + 1, r), pt(r % 2 ? i + 1 : i, r + 1)]; // 一個尖朝下
      const dn = [pt(r % 2 ? i + 1 : i, r + 1), pt(r % 2 ? i + 2 : i + 1, r + 1), pt(i + 1, r)]; // 一個尖朝上
      for (const tri of [up, dn]) {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
        const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        for (let k = 0; k < 3; k++) {
          line(tri[k], tri[(k + 1) % 3]);
          line(tri[k], [cx, cy]);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  _asanoha = shared(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  shared(tex);
  return _asanoha;
}

/** 暖光：中間亮、往外和兩端淡掉的橘色（加亮混色）；整個遊戲共用一份 */
let _warm = null;
function warmMat(shared) {
  if (_warm || typeof document === 'undefined') return _warm;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const x = c.getContext('2d');
  const along = x.createLinearGradient(0, 0, 128, 0); // 左右兩端淡
  along.addColorStop(0, 'rgba(255,255,255,0)');
  along.addColorStop(0.25, 'rgba(255,255,255,1)');
  along.addColorStop(0.75, 'rgba(255,255,255,1)');
  along.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = along;
  x.fillRect(0, 0, 128, 64);
  x.globalCompositeOperation = 'destination-in';
  const out = x.createLinearGradient(0, 64, 0, 0); // 下面（貼著棉被）亮、往上（往外）淡
  out.addColorStop(0, 'rgba(255,255,255,1)');
  out.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = out;
  x.fillRect(0, 0, 128, 64);
  const tex = shared(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  _warm = shared(new THREE.MeshBasicMaterial({ map: tex, color: 0xffa040, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  return _warm;
}
/** 暖光那一片（寬 0.84、往外 0.3；原點在貼著棉被的那一邊） */
let _warmGeo = null;
const WARM_GEO = (shared) => {
  if (!_warmGeo) {
    _warmGeo = shared(new THREE.PlaneGeometry(0.84, 0.3));
    _warmGeo.translate(0, 0.15, 0);
  }
  return _warmGeo;
};

/** 四邊形的「上窄下寬」筒子（棉被垂下來的樣子）：half＝半邊長 */
const squareFrustum = (halfTop, halfBot, hgt) => {
  const geo = new THREE.CylinderGeometry(halfTop * Math.SQRT2, halfBot * Math.SQRT2, hgt, 4, 1, true);
  geo.rotateY(Math.PI / 4);
  return geo;
};

/** 做模型；不是暖桌就回 false（furniture.js 照順序問下去） */
export function buildKotatsu(id, g, { box, cyl, ball, add, mat, torus, shared }) {
  if (id !== 'pass_kotatsu') return false;
  // 🍊 顏色：棉被、座墊有顏色（會照玩家選的配色換）；木頭、火鍋、湯、料都不會被換色（深木色、低彩度或透明）
  const QUILT = 0xc23a30;
  const quilt = mat(QUILT, { side: THREE.DoubleSide });
  const wood = mat(0x8a5e38);
  const woodDk = mat(0x5e3e24);
  const cushion = mat(0x2f4a7a);

  // ---- 棉被：桌面底下往四邊垂到地上，四個角鼓鼓的 ----
  const QH = 0.33; // 棉被高（地面 0.02 到 0.35）
  add(squareFrustum(0.37, 0.43, QH), quilt, 0, 0.02 + QH / 2, 0);
  box(0.74, 0.012, 0.74, quilt, 0, 0.346, 0); // 被面（桌面沒蓋到的那一圈）
  const pat = asanohaMat(shared);
  if (pat) add(squareFrustum(0.3715, 0.4315, QH), pat, 0, 0.02 + QH / 2, 0); // 白色麻葉紋（貼在棉被外面）

  // ---- 桌面 ----
  box(0.72, 0.04, 0.72, wood, 0, 0.36, 0).userData.tableTop = true; // 桌面上緣 0.38（catalog dineY 0.385）
  box(0.68, 0.025, 0.68, woodDk, 0, 0.33, 0); // 桌框（夾著棉被）

  // ---- 四邊的和室座墊（座位在 ±0.54：人坐下去腳伸進棉被；再近四個人的頭會碰在一起） ----
  for (const [x, z] of [[0, 0.56], [0, -0.56], [0.56, 0], [-0.56, 0]]) {
    box(0.3, 0.06, 0.3, cushion, x, 0.03, z);
    box(0.26, 0.012, 0.26, cushion, x, 0.066, z); // 中間微微鼓起
  }

  // ---- 🍲 小火鍋：卡式爐＋陶鍋＋紅湯、丸子、豆腐、青菜、香菇 ----
  const T = 0.38;
  box(0.18, 0.045, 0.16, mat(0x3a3a40), 0, T + 0.0225, 0); // 卡式爐
  box(0.05, 0.02, 0.01, mat(0xd8d8d0), 0.05, T + 0.025, 0.081); // 旋鈕
  const POT_Y = T + 0.045;
  cyl(0.1, 0.08, 0.07, mat(0x5a3a26), 0, POT_Y + 0.035, 0, 16); // 陶鍋
  const rim = torus(0.1, 0.012, mat(0x4a2e1e), 0, POT_Y + 0.07, 0, Math.PI * 2, 20);
  rim.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) box(0.03, 0.02, 0.04, mat(0x4a2e1e), s * 0.115, POT_Y + 0.06, 0); // 鍋耳
  cyl(0.088, 0.088, 0.006, mat(0xd2502e, { transparent: true, opacity: 0.97 }), 0, POT_Y + 0.074, 0, 16); // 紅湯（透明＝不被換色；要高過陶鍋的頂面）
  const SOUP = POT_Y + 0.078;
  for (const [x, z] of [[0.04, 0.02], [-0.03, 0.045], [0.0, -0.05]]) ball(0.018, mat(0xf2eadc), x, SOUP, z); // 丸子
  box(0.035, 0.02, 0.035, mat(0xf6f1e4), -0.045, SOUP, -0.02); // 豆腐
  for (const [x, z, r] of [[0.05, -0.035, 0.4], [-0.01, 0.0, -0.6]]) box(0.05, 0.006, 0.022, mat(0x5aa04a, { transparent: true, opacity: 1 }), x, SOUP + 0.004, z).rotation.y = r; // 青菜
  cyl(0.016, 0.012, 0.01, mat(0x6a4a30), 0.02, SOUP + 0.006, 0.05, 8); // 香菇

  // ---- 冒煙（每件自己的材質：要各自改透明度；收起來時 disposeFurniture 會清掉） ----
  const puffs = [0, 1, 2, 3].map(() => ball(0.022, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), 0, SOUP, 0));
  // ---- ♨️ 暖光：哪一邊有人坐，那一邊的棉被底下透出一片往外淡掉的橘光（homeRoom 每幀設 g.userData.warm[i]） ----
  //   材質、貼圖全部共用；亮起來＝光慢慢往外擴（改大小），不用每件各自一份材質
  const wm = warmMat(shared);
  const warms = [];
  if (wm) {
    for (const [x, z] of KOTATSU_SEATS) {
      const q = add(WARM_GEO(shared), wm, Math.sign(x) * 0.43, 0.008, Math.sign(z) * 0.43);
      q.rotation.set(-Math.PI / 2, 0, Math.atan2(x, z) + Math.PI); // 亮的那一邊貼著棉被、往外淡
      q.castShadow = q.receiveShadow = false;
      q.scale.setScalar(0.001);
      q.visible = false;
      q.userData.lv = 0;
      warms.push(q);
    }
  }
  g.userData.warm = [false, false, false, false];
  g.userData.tick = (dt, t) => {
    for (let i = 0; i < warms.length; i++) {
      const q = warms[i];
      const want = g.userData.warm[i] ? 1 : 0;
      q.userData.lv += (want - q.userData.lv) * Math.min(1, dt * 2.2);
      const lv = q.userData.lv;
      q.visible = lv > 0.02;
      if (q.visible) q.scale.set(0.6 + lv * 0.4, lv * (0.94 + Math.sin(t * 1.6 + i) * 0.06), 1); // 寬度、往外的長度跟著亮度，微微一明一暗
    }
    for (let i = 0; i < puffs.length; i++) {
      const p = (t * 0.32 + i / puffs.length) % 1;
      const sm = puffs[i];
      sm.position.set(Math.sin(t * 1.3 + i * 1.7) * 0.03 * p, SOUP + 0.02 + p * 0.32, Math.cos(t * 1.1 + i) * 0.02 * p);
      sm.scale.setScalar(0.6 + p * 1.4);
      sm.material.opacity = 0.32 * Math.sin(p * Math.PI);
    }
  };
  return true;
}
