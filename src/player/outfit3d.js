import { buildExtraOutfit, animateNY } from './outfitNY.js';
import { buildPassWear } from './outfitPass.js';
import './outfitRain.js'; // ☂️ 4 月雨天造型
import './outfitWalk.js'; // 👕 2、3 月一般造型（登記到 outfitPass）
import { buildCnyOutfit, addKoiCharm, tangPattern, addTangTrim } from './outfitCNY.js';
import { kimonoPattern, addKimonoTrim, haoriPattern, addHaoriTrim, buildJanShoe } from './outfitJan.js';
import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { OUTFIT_BY_ID, splitColor, colorOf } from '../game/outfits.js';
import { downPattern, chefPattern, addChefTrim, addDownTrim, buildChefHat, buildApron } from './outfitChef.js'; // 👨‍🍳 2027/1 廚師套裝、🧥 羽絨背心
import { buildHair } from './hair3d.js';
import { buildBox } from './outfitBox.js'; // 📦 2027/4 紙箱機器人
import { buildKite } from './kite.js'; // 🪁 2027/3 我的魚風箏
import { buildBugSuit } from './outfitBug.js'; // 🐛🦋 2027/3 毛毛蟲變蝴蝶裝
import { buildManga } from './outfitManga.js'; // 💢 2027/1 漫畫符號髮夾
import { happiPattern, buildFoxMask } from './outfitEnnichi.js'; // 🏮 12/19 緣日：法被、狐狸面具
import { buildHeartDress, buildHeartClip, buildHeartWand } from './outfitHeart.js'; // 💖 12/18 愛心蝴蝶結魔法少女
import { buildDress, buildMagicDress, buildMagicPin, buildFlowerCrown, buildStarCape, buildMagicWand2, buildMaidApron, buildMaidHead, buildMaidNeckBow } from './outfitMagic.js'; // 🪄🎀 12/18 魔法少女三套、女僕
import { buildPicnicBasket, buildRoundBag, buildBearBag, buildToteBag, buildTackleBox, buildMessengerBag, buildPearlNecklace } from './outfitBags.js'; // 👜 12/18 手提包
import { tweedPattern, buildDeerstalker, buildBowler, addInvernessTrim, addTweedTrim, buildDocBag } from './outfitSherlock.js'; // 🔍 12/18 偵探組＋🩺 助手組

/**
 * 造型的 3D 模型（簡單幾何組合，跟角色一樣霧面可愛風）。
 * 座標：
 *   head：頭的中心（頭半徑約 0.37，頭頂 y ≈ 0.35）
 *   neck：身體座標，脖子前面（頭的中心在 y 0.82）
 *   back：身體座標，背後（背面 z ≈ -0.32）
 * 回傳 Group；userData.hatTop＝帽子頂端高度（讓贊助小花插在帽子上，不被蓋掉）
 */
const mats = new Map();
function mat(color, glow = false) {
  const k = `${color}:${glow}`;
  if (!mats.has(k)) {
    mats.set(
      k,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        ...(glow ? { emissive: color, emissiveIntensity: 0.55 } : {}),
      }),
    );
  }
  return mats.get(k);
}

/** opts（頭髮用）：{ hat, back, neck } 同時戴了哪些，頭髮會自己讓開（不會跟帽子、背包、圍巾卡在一起） */
/** 🔴 圓點圍巾（作者 11/12：紅底白色圓點點）：紅色圍巾，上面貼一顆一顆白色小圓點 */
/** 🟥 格子布（12/24 作者「名稱跟設計圖有無搭配」：紅格子睡袋、格紋毛圍巾原本沒有格子）；同一種只做一次、大家共用 */
const PLAID = {};
function plaidMat(c1, c2, rx, ry) {
  return (PLAID[`${c1}|${c2}|${rx}|${ry}`] ??= (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = `#${new THREE.Color(c1).getHexString()}`;
    c.fillRect(0, 0, 64, 64);
    c.globalAlpha = 0.62;
    c.fillStyle = `#${new THREE.Color(c2).getHexString()}`;
    c.fillRect(8, 0, 24, 64);
    c.fillRect(0, 8, 64, 24);
    c.globalAlpha = 0.9;
    c.fillStyle = '#ffeccb';
    c.fillRect(46, 0, 4, 64);
    c.fillRect(0, 46, 64, 4);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(rx, ry);
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
    m.userData.shared = true;
    return m;
  })());
}
function buildDotScarf(g, add, sphere, base, dotM) {
  const ring = add(new THREE.TorusGeometry(0.25, 0.085, 10, 28), base, 0, 0.535, 0.03);
  ring.rotation.x = Math.PI / 2 - 0.12;
  ring.scale.set(1.18, 1, 1);
  // 脖子那圈：沿著圈圈一排排小白點（交錯排）
  const dotGeo = new THREE.SphereGeometry(0.018, 8, 6);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    for (const [bb, off] of [[0.6, 0], [-0.6, 0.5], [1.6, 0.25]]) {
      const aa = a + (off / 22) * Math.PI * 2;
      const d = new THREE.Mesh(dotGeo, dotM);
      const rr = 0.25 + 0.085 * Math.cos(bb);
      d.position.set(Math.cos(aa) * rr, Math.sin(aa) * rr, 0.085 * Math.sin(bb));
      d.scale.set(1, 1, 0.45);
      d.lookAt(d.position.clone().multiplyScalar(2));
      ring.add(d);
    }
  }
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 0.52, 0.32),
    new THREE.Vector3(0.16, 0.43, 0.375),
    new THREE.Vector3(0.19, 0.33, 0.39),
    new THREE.Vector3(0.2, 0.24, 0.37),
  ]);
  const hg = new THREE.TubeGeometry(path, 20, 0.062, 12, false);
  hg.translate(-0.17, 0, -0.36).scale(1.55, 1, 0.5).translate(0.17, 0, 0.36);
  const hang = new THREE.Mesh(hg, base);
  hang.castShadow = true;
  g.add(hang);
  // 垂下來那段：正面兩排小白點
  for (let i = 0; i < 6; i++) {
    const p = path.getPointAt(0.08 + i * 0.16);
    for (const dx of [-0.045, 0.045]) {
      const d = new THREE.Mesh(dotGeo, dotM);
      d.position.set(0.17 + (p.x - 0.17) * 1.55 + dx + (i % 2 ? 0.02 : -0.02), p.y, 0.36 + (p.z - 0.36) * 0.5 + 0.034);
      d.scale.set(1, 1, 0.4);
      g.add(d);
    }
  }
  sphere(0.062, base, 0.2, 0.24, 0.37, 1.55, 1, 0.5);
  sphere(0.07, base, 0.12, 0.52, 0.31, 1, 0.9, 0.8);
  return g;
}

/** 😵 炸開的頭髮（頭頂一圈尖刺）＋臉上幾塊焦黑（黑暗料理、灰頭土臉造型共用；座標以頭的中心為原點） */
/** opts.curls＝false：不加捲捲頭（戴假髮時：作者 11/19 選「假髮變焦黑」，不加捲捲） */
export function addSoot(g, hairM, sootM, opts = {}) {
  // 💇 作者 11/19：頭髮要「一條一條捲捲的線」（像炸開的義大利麵），不要整坨 → 細管子沿著螺旋線往外捲
  const curlM = new THREE.MeshStandardMaterial({ color: 0x2e2826, roughness: 1 });
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const N = opts.curls === false ? 0 : 22;
  for (let k = 0; k < N; k++) {
    // 髮根：頭頂附近一圈一圈（黃金角分布）
    const ang = k * 2.39996;
    const lat = 0.35 + (k / N) * 0.75; // 離頭頂的角度
    const base = new THREE.Vector3(Math.sin(lat) * Math.cos(ang) * 0.36, Math.cos(lat) * 0.34 - 0.04, Math.sin(lat) * Math.sin(ang) * 0.33 - 0.03);
    if (base.z > 0.22 && base.y < 0.2) continue; // 不要蓋到臉
    const dir = base.clone().normalize().add(new THREE.Vector3(0, 0.5, 0)).normalize();
    const u = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    if (u.lengthSq() < 0.01) u.set(1, 0, 0);
    const v = dir.clone().cross(u).normalize();
    const L = 0.16 + rnd() * 0.1;
    const turns = 2.5 + rnd() * 1.5;
    const r = 0.025 + rnd() * 0.012;
    const ph = rnd() * Math.PI * 2;
    const pts = [];
    for (let t = 0; t <= 1.0001; t += 1 / 36) {
      const a = ph + t * turns * Math.PI * 2;
      pts.push(base.clone().addScaledVector(dir, t * L).addScaledVector(u, Math.cos(a) * r * (0.4 + t)).addScaledVector(v, Math.sin(a) * r * (0.4 + t)));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.011, 5, false), curlM);
    g.add(tube);
  }
  // 🖍️ 作者 11/19：要像炭灰、不要實心圖塊 → 用一張半透明的「炭粉」貼圖貼在臉上（顆粒感、邊緣淡淡的）
  const tex = sootTexture();
  if (!tex) return;
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.375 * 1.012, 32, 24, Math.PI / 2 - 0.95, 1.9, 0.75, 1.75),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  face.scale.set(1.1, 0.95, 1);
  g.add(face);
}

/** 炭粉貼圖（畫一次就共用）：臉頰幾道炭筆斜線、額頭和鼻頭一點炭灰，全部用很多小顆粒疊出來 */
let sootTex = null;
/** 臉上的炭灰樣式：soft 淡淡兩團／cute 小炭痕／full 原本那版／none 不畫 */
const SOOT_FACE = 'full'; // 作者 11/19：臉用這版
function sootTexture() {
  if (sootTex || typeof document === 'undefined') return sootTex;
  const style = SOOT_FACE;
  if (style === 'none') return null;
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const dust = (x, y, r, n, a) => {
    // 一團炭灰：中間濃、外面淡，用小點點疊
    const grd = c.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(40,32,28,${a * 0.55})`);
    grd.addColorStop(1, 'rgba(40,32,28,0)');
    c.fillStyle = grd;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < n; i++) {
      const ang = rnd() * Math.PI * 2;
      const d = Math.pow(rnd(), 0.7) * r;
      c.fillStyle = `rgba(${20 + rnd() * 40},${16 + rnd() * 30},${14 + rnd() * 24},${a * (0.25 + rnd() * 0.6)})`;
      c.fillRect(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  };
  const stroke = (x0, y0, x1, y1, w, a) => {
    // 炭筆劃過：沿著線撒顆粒，頭尾淡
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const fade = Math.sin(u * Math.PI);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = `rgba(30,24,20,${a * fade * (0.3 + rnd() * 0.7)})`;
        c.fillRect(x0 + (x1 - x0) * u + (rnd() - 0.5) * w, y0 + (y1 - y0) * u + (rnd() - 0.5) * w, 1.5 + rnd() * 2, 1.5 + rnd() * 2);
      }
    }
  };
  if (style === 'soft') {
    // A：只有兩邊臉頰淡淡一團灰（像灰色的腮紅）
    for (const side of [-1, 1]) dust(S / 2 + side * 78, 150, 30, 160, 0.45);
    dust(S / 2 + 4, 126, 9, 40, 0.35);
    sootTex = new THREE.CanvasTexture(cv);
    sootTex.colorSpace = THREE.SRGBColorSpace;
    return sootTex;
  }
  if (style === 'cute') {
    // B：鼻頭一點灰＋一邊臉頰兩道小炭痕＋額頭一小抹
    dust(S / 2 + 4, 128, 11, 60, 0.5);
    stroke(S / 2 + 62, 140, S / 2 + 96, 148, 4, 0.85);
    stroke(S / 2 + 60, 154, S / 2 + 92, 162, 4, 0.85);
    dust(S / 2 - 70, 152, 22, 90, 0.35);
    dust(S / 2 - 26, 46, 16, 70, 0.4);
    sootTex = new THREE.CanvasTexture(cv);
    sootTex.colorSpace = THREE.SRGBColorSpace;
    return sootTex;
  }
  // 兩邊臉頰：一團炭灰＋三道斜斜的炭筆線
  for (const side of [-1, 1]) {
    const cx = S / 2 + side * 78;
    dust(cx, 150, 34, 260, 0.55);
    for (let k = 0; k < 3; k++) stroke(cx - side * 22, 132 + k * 13, cx + side * 20, 142 + k * 13, 5, 0.9);
  }
  // 額頭、鼻頭、下巴一點點
  dust(S / 2 - 30, 40, 26, 200, 0.5);
  stroke(S / 2 - 48, 52, S / 2 - 12, 38, 6, 0.8);
  dust(S / 2 + 4, 128, 12, 70, 0.45);
  dust(S / 2 + 40, 200, 18, 90, 0.35);
  // 整張臉零星的灰
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(40,32,28,${0.08 + rnd() * 0.18})`;
    c.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  sootTex = new THREE.CanvasTexture(cv);
  sootTex.colorSpace = THREE.SRGBColorSpace;
  return sootTex;
}

/** 🧧 金冠的金色：圓滑、亮亮的（不要一格一格的面） */
let crownGoldMat = null;
const crownGold = () => (crownGoldMat ??= new THREE.MeshStandardMaterial({ color: 0xffd23c, emissive: 0xa86a00, emissiveIntensity: 0.45, metalness: 0.15, roughness: 0.22, side: THREE.DoubleSide }));

export function buildOutfit(id, opts = {}) {
  const [bid, cIdx] = splitColor(id); // 🎨 12/18 換色：'id~2' 第 2 色
  const o = colorOf(OUTFIT_BY_ID[bid], cIdx);
  opts ??= {};
  if (!o) return null;
  const g = new THREE.Group();
  g.userData.hatTop = 0;
  const m1 = mat(o.c1, !!o.glow);
  const m2 = mat(o.c2, !!o.glow);
  const add = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  };
  const sphere = (r, m, x, y, z, sx, sy, sz) => add(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, sx, sy, sz);
  const dome = (r, m, y, sy = 1, sx = 1) => add(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, y, 0, sx, sy, sx);
  const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 18) => add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const torus = (R, r, m, y, sy = 1) => {
    const t = add(new THREE.TorusGeometry(R, r, 8, 24), m, 0, y, 0);
    t.rotation.x = Math.PI / 2;
    t.scale.set(1, sy, 1);
    return t;
  };

  switch (o.kind) {
    // ---------------- 💇 頭髮（贊助限定假髮，模型在 hair3d.js） ----------------
    case 'hair':
      g.add(buildHair(o.hair, o.c1, o.c2, opts));
      break;

    // ---------------- 😵 灰頭土臉（煮失敗 10 次）：炸開的頭髮＋臉頰的焦黑 ----------------
    case 'sooty':
      addSoot(g, m1, m2);
      break;

    // ---------------- 頭 ----------------
    case 'chefhat':
      buildChefHat(add, sphere, m1, m2, g); // 👨‍🍳 2027/1
      break;
    case 'apron':
      buildApron(add, sphere, mat, o); // 🍳 2027/1 圍裙
      break;
    case 'deerstalker':
      buildDeerstalker(add, sphere, mat, o, g); // 🔍 12/18 偵探獵鹿帽
      break;
    case 'bowler':
      buildBowler(add, sphere, mat, o, g); // 🎩 12/18 助手圓頂禮帽
      break;
    case 'docbag':
      buildDocBag(add, sphere, mat, o); // 💼 12/18 醫生提包
      break;
    case 'bagpicnic':
      buildPicnicBasket(add, sphere, mat, o); // 👜 12/18 手提包
      g.scale.setScalar(1.15);
      break;
    case 'baground':
      buildRoundBag(add, sphere, mat, o);
      g.scale.setScalar(1.25);
      break;
    case 'bagbear':
      buildBearBag(add, sphere, mat, o);
      g.scale.setScalar(1.25);
      break;
    case 'pearlneck':
      buildPearlNecklace(add, sphere, mat, o); // 🫧 12/18 珍珠項鍊
      break;
    case 'bagtote':
      buildToteBag(add, sphere, mat, o);
      g.scale.setScalar(1.2);
      break;
    case 'bagtackle':
      buildTackleBox(add, sphere, mat, o);
      g.scale.setScalar(1.15);
      break;
    case 'bagmess':
      buildMessengerBag(add, sphere, mat, o);
      g.scale.setScalar(1.15);
      break;
    // 🪄🎀 12/18 魔法少女三套、女僕（outfitMagic.js）
    case 'maiddress':
      buildDress(add, sphere, mat, o);
      break;
    // 💖 12/18 愛心蝴蝶結魔法少女（outfitHeart.js；月票 12/25）
    case 'hdress':
      buildHeartDress(add, sphere, mat, o, g);
      break;
    // 🎫 12/23 2～4 月月票造型（outfitPass.js）
    case 'pdress':
    case 'psuit':
    case 'pclip':
    case 'pcoat':
    case 'pshoe':
    case 'pbrolly': // ☂️ 透明雨傘（右手拿）
      buildPassWear(g, o.st === 'raincoat' && opts.long ? 'raincoat_l' : o.st, cIdx || 0); // ☂️ 長髮蓋住連帽時，不畫青蛙臉（不然眼睛會從頭髮穿出來）
      if (o.kind === 'pbrolly') g.userData.tall = true; // 拍照時鏡頭要拉遠
      break;
    case 'phat':
      buildPassWear(g, o.st, cIdx || 0);
      g.userData.hatTop = o.st === 'knit' ? 0.8 : 0.5;
      g.userData.low = true; // 往後戴的帽子：戴假髮時不用抬那麼高
      break;
    case 'pbag':
      buildPassWear(g, `${o.st}${opts.wide ? '_w' : opts.bare ? '_b' : ''}`, cIdx || 0); // 👜 側背包：穿大裙子、沒穿衣服時貼的位置不一樣
      if (opts.hand) g.scale.x = -1; // 手上有拿東西就背到另一邊，才不會擠在一起
      break;
    case 'hclip':
      buildHeartClip(add, sphere, mat, o, g);
      break;
    case 'boxhead':
    case 'boxbody':
      buildBox(g, o.kind); // 📦 紙箱機器人
      if (o.kind === 'boxhead') g.userData.hatTop = 0.42;
      break;
    case 'kite': // 🪁 衣帽架、拍圖用（角色手上的是 player/kite.js 自己畫）
      if (!opts.held) g.add(buildKite(cIdx || 0));
      break;
    case 'bugsuit':
      buildBugSuit(g, cIdx || 0); // 🐛🦋
      break;
    case 'manga':
      buildManga(g, o.st); // 💢 怒筋、冷汗、Zzz
      break;
    case 'foxmask':
      buildFoxMask(add, sphere, mat, o, g); // 🏮 緣日狐狸面具
      break;
    case 'hwand':
      buildHeartWand(add, sphere, mat, o, g);
      break;
    case 'mgdress':
      buildMagicDress(add, sphere, mat, o);
      break;
    case 'mgpin':
      buildMagicPin(add, sphere, mat, o, g);
      break;
    case 'mgcrown':
      buildFlowerCrown(add, sphere, mat, o, g);
      break;
    case 'mgcape':
      buildStarCape(add, sphere, mat, o);
      break;
    case 'mgwand':
      buildMagicWand2(add, sphere, mat, o);
      break;
    case 'mapron':
      buildMaidApron(add, sphere, mat, o);
      break;
    case 'mhead':
      buildMaidHead(add, sphere, mat, o, g);
      break;
    case 'mnbow':
      buildMaidNeckBow(add, sphere, mat, o);
      break;
    case 'beanie': {
      dome(0.36, m1, 0.12, 0.85, 1.12);
      torus(0.37, 0.05, m2, 0.13, 1).scale.set(1.12, 1, 1);
      if (o.deco === 'flame') {
        // 🧡 營火毛線帽：頂端不是毛球，是一團會發光的小火苗＋一圈奶油色條紋
        torus(0.355, 0.022, m2, 0.24, 1).scale.set(1.08, 1, 1);
        add(new THREE.ConeGeometry(0.07, 0.16, 8), new THREE.MeshBasicMaterial({ color: 0xff9a3a }), 0, 0.5, 0);
        add(new THREE.ConeGeometry(0.04, 0.1, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0, 0.48, 0.01);
      } else sphere(0.075, m2, 0, 0.45, 0);
      if (o.deco === 'snow') {
        // ❄️ 12/24 雪花毛線帽：前面一大朵、兩邊各一小朵
        const ice = mat(0x5aa9e6);
        for (const [a, e, r] of [[0, 0.62, 0.085], [-0.95, 0.55, 0.06], [0.95, 0.55, 0.06], [Math.PI, 0.6, 0.075]]) {
          const f = new THREE.Group();
          const n = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
          f.position.set(n.x * 0.366 * 1.12, 0.12 + n.y * 0.366 * 0.85, n.z * 0.366 * 1.12);
          f.lookAt(f.position.clone().add(new THREE.Vector3(n.x / 1.12, n.y / 0.85, n.z / 1.12)));
          for (let i = 0; i < 6; i++) {
            const arm = new THREE.Group();
            arm.rotation.z = (i * Math.PI) / 3;
            const bar = (w, h, x, y, z) => {
              const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), ice);
              b.position.set(x, y, 0);
              b.rotation.z = z;
              arm.add(b);
            };
            bar(r * 0.15, r, 0, r * 0.5, 0);
            for (const s of [-1, 1]) bar(r * 0.12, r * 0.36, s * r * 0.13, r * 0.72, -s * 0.8);
            f.add(arm);
          }
          g.add(f);
        }
      }
      g.userData.hatTop = 0.5;
      break;
    }
    case 'straw': {
      cyl(0.62, 0.62, 0.025, m1, 0, 0.24);
      dome(0.27, m1, 0.24, 0.8, 1.05);
      cyl(0.285, 0.285, 0.06, m2, 0, 0.28).scale.set(1.05, 1, 1.05);
      g.userData.hatTop = 0.46;
      break;
    }
    case 'beret': {
      const b = sphere(0.33, m1, -0.05, 0.3, 0, 1.2, 0.35, 1.15);
      b.rotation.z = 0.2;
      cyl(0.015, 0.025, 0.06, m1, -0.05, 0.42, 0);
      g.userData.hatTop = 0.44;
      break;
    }
    case 'cap': {
      dome(0.36, m1, 0.13, 0.75, 1.1);
      const brim = cyl(0.24, 0.24, 0.025, m1, 0, 0.17, 0.36);
      brim.scale.set(1.2, 1, 0.8);
      sphere(0.04, m2, 0, 0.4, 0);
      cyl(0.05, 0.05, 0.03, m2, 0, 0.3, 0.33).rotation.x = 0.3;
      g.userData.hatTop = 0.42;
      break;
    }
    case 'mushroom': {
      dome(0.46, m1, 0.18, 0.6, 1.05);
      for (const [x, z, r] of [[0, 0.25, 0.06], [0.24, 0.1, 0.05], [-0.22, 0.12, 0.055], [0.12, -0.24, 0.05], [-0.14, -0.22, 0.045], [0, 0, 0.06]]) {
        const y = 0.18 + Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (0.46 * 0.46))) * 0.46 * 0.6;
        sphere(r, m2, x, y, z, 1, 0.35, 1);
      }
      g.userData.hatTop = 0.47;
      break;
    }
    case 'acorn': {
      dome(0.36, m1, 0.16, 0.6, 1.1);
      for (let i = 0; i < 3; i++) torus(0.3 - i * 0.08, 0.02, m2, 0.22 + i * 0.06);
      cyl(0.02, 0.03, 0.12, m2, 0, 0.42, 0);
      g.userData.hatTop = 0.48;
      break;
    }
    case 'santa': {
      // 🎅 聖誕帽：白色毛毛邊＋紅色軟軟的尖帽（一整塊，尖端往後彎垂下來）＋白毛球
      torus(0.36, 0.075, m2, 0.16).scale.set(1.12, 1, 1);
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const k = i / 16;
        pts.push(new THREE.Vector2(Math.max(0.012, 0.37 * Math.pow(1 - k, 1.25)), k * 0.5));
      }
      const geo = new THREE.LatheGeometry(pts, 20);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const k = pos.getY(i) / 0.5;
        pos.setZ(i, pos.getZ(i) - k * k * 0.32); // 往後彎
        pos.setY(i, pos.getY(i) - k * k * k * 0.12); // 尖端垂一點
      }
      geo.computeVertexNormals();
      const hat = add(geo, m1, 0, 0.19, 0);
      hat.scale.set(1.12, 1, 1);
      sphere(0.075, m2, 0, 0.19 + 0.5 - 0.12, -0.32);
      g.userData.hatTop = 0.62;
      break;
    }
    case 'antlers': {
      // 🦌 馴鹿角（作者 11/12 改：不要髮箍、不要另外的鹿耳朵 → 動物自己的耳朵直接變成鹿角，鼻子變紅色，看起來是一體的）
      //   耳朵在 ProceduralFox.setOutfit 收起來；紅鼻子也在那邊對準臉上的鼻子
      const branch = (r, len, x, y, z, rz) => {
        const c = add(new THREE.CapsuleGeometry(r, len, 4, 10), m1, x, y, z);
        c.rotation.z = rz;
        return c;
      };
      for (const s of [-1, 1]) {
        // 從耳朵的位置長出來：主幹往上、往外彎
        branch(0.05, 0.16, s * 0.22, 0.34, -0.03, -s * 0.35);
        branch(0.044, 0.13, s * 0.3, 0.5, -0.03, -s * 0.05);
        // 分岔：往外兩根、往內一根
        branch(0.038, 0.08, s * 0.37, 0.43, -0.03, -s * 1.15);
        branch(0.036, 0.07, s * 0.38, 0.58, -0.03, -s * 0.85);
        branch(0.034, 0.06, s * 0.23, 0.58, -0.03, s * 0.55);
        // 🦌 12/5 施工區 17：沒戴假髮時頭頂光禿禿 → 鹿角下面兩側長出立體麋鹿耳朵（參考羊毛氈小麋鹿夾的橫向小耳朵）
        const earFur = mat(0xc98b5a);
        const ear = sphere(0.1, earFur, s * 0.39, 0.24, -0.04, 1.55, 0.62, 0.42);
        ear.rotation.set(0, -s * 0.25, s * 0.38); // 往外、尖端微微往上翹，稍微朝前
        ear.name = 'deerEar'; // 作者 12/5：耳朵跟玩家本身的毛色一樣（角色換上時把材質換成自己的毛色）
        const inner = sphere(0.07, mat(0xf2c6b0), s * 0.4, 0.245, -0.005, 1.45, 0.45, 0.18); // 粉粉的耳朵內側
        inner.rotation.set(0, -s * 0.25, s * 0.38);
      }
      const nose = sphere(0.05, new THREE.MeshStandardMaterial({ color: o.c2 ?? 0xd2392f, emissive: 0x801010, emissiveIntensity: 0.35, roughness: 0.5 }), 0, -0.078, 0.37, 1.1, 0.9, 0.75);
      nose.name = 'rednose';
      g.userData.hatTop = 0.62;
      g.userData.hideEars = true;
      break;
    }
    case 'earmuff': {
      const band = add(new THREE.TorusGeometry(0.38, 0.025, 8, 24, Math.PI), m2, 0, 0.02, 0);
      band.scale.set(1.12, 1, 1);
      for (const s of [-1, 1]) sphere(0.12, m1, s * 0.42, 0.02, 0, 0.6, 1, 1);
      g.userData.hatTop = 0.42;
      break;
    }
    case 'crown': {
      torus(0.3, 0.035, m2, 0.27);
      const colors = [o.c1, 0xffffff, o.c1, 0xffe08a];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        sphere(0.06, mat(colors[i % colors.length]), Math.sin(a) * 0.3, 0.3, Math.cos(a) * 0.3, 1, 0.7, 1);
      }
      g.userData.hatTop = 0.36;
      break;
    }
    case 'pinecrown': {
      // 🧧 金冠（作者 12/1 參考圖：圓潤亮亮的卡通金皇冠，不放松果）：冠身是一整圈、上緣是 5 個圓滑的山峰（正前面最高），
      //   下緣一圈厚厚的圓邊，山峰頂端各一顆金色小圓球
      const gold = crownGold();
      const R = 0.29;
      const N = 80;
      const wall = new THREE.CylinderGeometry(R, R * 0.96, 1, N, 1, true);
      const pos = wall.attributes.position;
      const peaks = [0, 1, 2, 3, 4].map((k) => ({ a: (k / 5) * Math.PI * 2, h: k === 0 ? 0.2 : 0.15 }));
      const topAt = (th) => {
        let y = 0.07;
        for (const p of peaks) {
          let d = Math.abs(th - p.a);
          d = Math.min(d, Math.PI * 2 - d);
          y += p.h * Math.pow(Math.max(0, Math.cos(Math.min(Math.PI / 2, d * 2.6))), 1.6);
        }
        return y;
      };
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        const z = pos.getZ(v);
        const th = (Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2);
        pos.setY(v, pos.getY(v) > 0 ? topAt(th) : -0.06);
      }
      wall.computeVertexNormals();
      const w = add(wall, gold, 0, 0.27, 0);
      w.material = gold;
      torus(R * 0.98, 0.045, gold, 0.215); // 下緣圓圓的厚邊
      // 山峰頂端一顆亮亮的金色小圓球（作者 12/1：一般的金冠就好，不放松果）
      for (const p of peaks) {
        const big = p.h > 0.18;
        const r = big ? 0.05 : 0.04;
        add(new THREE.SphereGeometry(r, 14, 10), gold, Math.sin(p.a) * R, 0.27 + 0.07 + p.h + r * 0.6, Math.cos(p.a) * R);
      }
      g.userData.hatTop = 0.66;
      break;
    }
    case 'witch': {
      cyl(0.5, 0.5, 0.025, m2, 0, 0.24);
      const c = add(new THREE.ConeGeometry(0.26, 0.5, 16), m1, 0, 0.5, -0.02);
      c.rotation.x = -0.18;
      cyl(0.27, 0.27, 0.06, m2, 0, 0.29).scale.set(1, 1, 1);
      g.userData.hatTop = 0.62;
      break;
    }
    case 'marsh': {
      cyl(0.26, 0.28, 0.3, m1, 0, 0.42);
      cyl(0.27, 0.27, 0.06, m2, 0, 0.58);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), mat(0x8a5a32), 0.12, 0.7, 0).rotation.z = -0.5;
      g.userData.hatTop = 0.62;
      break;
    }

    // ---------------- 脖子 ----------------
    // 11/07 改版：原本放在 y 0.6，剛好在下巴裡面（看不到、跟頭穿模）→ 往下移到下巴和胸口之間，
    // 頸圈在 y 0.54（頭和身體交界）、前面的領結／墜子在胸口 y 0.40～0.50，整體放大約 1.5 倍，比較明顯可愛。
    case 'scarf': {
      // 🔴 圓點圍巾（作者 11/12：聖誕圍巾＝紅底白色圓點點）：整條用圓點貼圖
      if (o.dots) return buildDotScarf(g, add, sphere, m1, m2);
      if (o.snowman) {
        // ⛄ 綠色針織圍巾＋前面一個小雪人吊飾（作者 11/12 參考）
        const w = mat(0xfffaf2);
        const S = 1.5; // 大一點，遠遠也看得到
        const sx = 0.12, sy = 0.44, sz = 0.39;
        sphere(0.05 * S, w, sx, sy, sz);
        sphere(0.037 * S, w, sx, sy + 0.075 * S, sz);
        const hatC = o.c1 === 0xd2392f ? 0x2f7a45 : 0xd2392f; // 紅圍巾配綠帽子雪人、綠圍巾配紅帽子
        add(new THREE.ConeGeometry(0.032 * S, 0.06 * S, 8), mat(hatC), sx, sy + 0.135 * S, sz);
        sphere(0.012 * S, w, sx, sy + 0.17 * S, sz);
        for (const ex of [-0.013, 0.013]) sphere(0.007 * S, mat(0x2a1a14), sx + ex * S, sy + 0.083 * S, sz + 0.05);
        sphere(0.008 * S, mat(0xf08a3c), sx, sy + 0.07 * S, sz + 0.055);
        sphere(0.016 * S, mat(hatC), sx, sy + 0.035 * S, sz + 0.04, 1.6, 0.8, 0.6);
      }
      if (o.koi) addKoiCharm(add, sphere, mat); // 🧣 12/11 紅包錦鯉圍巾：吊一條小錦鯉＋小紅包（outfitCNY.js）
      const pl = (x, y) => (o.plaid ? plaidMat(o.c1, o.c2, x, y) : m1);
      const ring = add(new THREE.TorusGeometry(0.25, 0.085, 10, 28), pl(12, 4), 0, 0.535, 0.03);
      ring.rotation.x = Math.PI / 2 - 0.12;
      ring.scale.set(1.18, 1, 1);
      // 垂下來的那一段：軟軟的弧線，順著肚子往下、末端圓圓的（11/07 作者：不要硬梆梆的方塊）
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.52, 0.32),
        new THREE.Vector3(0.16, 0.43, 0.375),
        new THREE.Vector3(0.19, 0.33, 0.39),
        new THREE.Vector3(0.2, 0.24, 0.37),
      ]);
      // 壓扁成布條的樣子（寬、薄），不要像一根管子
      const hg = new THREE.TubeGeometry(path, 20, 0.062, 12, false);
      hg.translate(-0.17, 0, -0.36).scale(1.55, 1, 0.5).translate(0.17, 0, 0.36);
      const hang = new THREE.Mesh(hg, pl(3, 4));
      hang.castShadow = true;
      g.add(hang);
      // 條紋圍巾：垂下來那段有一圈一圈的橫條紋（跟著布條一起壓扁）
      if (o.stripe) {
        const flat = new THREE.Group();
        flat.position.set(0.17, 0, 0.36);
        flat.scale.set(1.55, 1, 0.5);
        g.add(flat);
        const up = new THREE.Vector3(0, 1, 0);
        for (const u of [0.3, 0.55, 0.8]) {
          const pt = path.getPointAt(u);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.035, 14), m2);
          band.position.set(pt.x - 0.17, pt.y, pt.z - 0.36);
          band.quaternion.setFromUnitVectors(up, path.getTangentAt(u).normalize());
          flat.add(band);
        }
      }
      sphere(0.062, pl(4, 2), 0.2, 0.24, 0.37, 1.55, 1, 0.5); // 圓圓的尾端
      // 尾端的流蘇（一排小穗，用第二個顏色）
      for (const dx of [-0.06, -0.02, 0.02, 0.06]) add(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), m2, 0.2 + dx, 0.17, 0.37);
      sphere(0.07, pl(5, 3), 0.12, 0.52, 0.31, 1, 0.9, 0.8); // 打結的地方
      break;
    }
    case 'bowtie': {
      for (const sd of [-1, 1]) {
        const w = add(new THREE.ConeGeometry(0.105, 0.19, 4), m1, sd * 0.105, 0.48, 0.33);
        w.rotation.z = (sd * Math.PI) / 2;
        w.rotation.x = -0.25;
        w.scale.set(1, 1, 0.55);
        if (o.dots) for (const [y, x] of [[-0.066, 0.044], [-0.066, -0.044], [-0.05, 0], [-0.018, 0.026], [-0.018, -0.026], [0.02, 0]]) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 8, 6), m2); // ⚪ 白點點，貼在布面上
          d.position.set(x, y, (0.105 * (0.095 - y)) / 0.19 - Math.abs(x));
          w.add(d);
        }
      }
      sphere(0.055, m2, 0, 0.48, 0.355, 1, 1, 0.8);
      break;
    }
    case 'beads': {
      const cs = [o.c1, o.c2, 0xfff3b0];
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI * 0.6 + (i / 12) * Math.PI * 1.2;
        const y = 0.53 - Math.cos(a * 0.85) * 0.09;
        sphere(0.046, mat(cs[i % 3]), Math.sin(a) * 0.3, y, Math.cos(a) * 0.29 + 0.04);
      }
      break;
    }
    case 'bandana': {
      const ring = add(new THREE.TorusGeometry(0.25, 0.04, 8, 28), m1, 0, 0.54, 0.03);
      ring.rotation.x = Math.PI / 2 - 0.12;
      ring.scale.set(1.18, 1, 1);
      // 胸前一片圓角三角形的小方巾（尖角朝下），上面有白色點點（11/07 改：原本是立體錐形，看不出是什麼）
      const w = 0.21, h = 0.22, rr = 0.03;
      const tri = new THREE.Shape();
      tri.moveTo(-w + rr, 0);
      tri.lineTo(w - rr, 0);
      tri.quadraticCurveTo(w, 0, w - rr * 0.8, -rr);
      tri.lineTo(rr * 0.7, -h + rr);
      tri.quadraticCurveTo(0, -h - rr * 0.2, -rr * 0.7, -h + rr);
      tri.lineTo(-w + rr * 0.8, -rr);
      tri.quadraticCurveTo(-w, 0, -w + rr, 0);
      const cloth = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }), m1);
      cloth.position.set(0, 0.535, 0.29);
      cloth.rotation.x = -0.32; // 順著胸口往前斜
      cloth.castShadow = true;
      g.add(cloth);
      // 點點貼在方巾正面
      for (const [x, y] of [[-0.11, -0.04], [0.11, -0.04], [0, -0.07], [-0.05, -0.13], [0.05, -0.13], [0, -0.18]]) {
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.017, 12), m2);
        dot.position.set(x, y, 0.039);
        cloth.add(dot);
      }
      break;
    }
    case 'bell': {
      const ring = add(new THREE.TorusGeometry(0.25, 0.038, 8, 28), m1, 0, 0.54, 0.03);
      ring.rotation.x = Math.PI / 2 - 0.12;
      ring.scale.set(1.18, 1, 1);
      const metal = new THREE.MeshStandardMaterial({ color: o.c2, metalness: 0.6, roughness: 0.35 });
      add(new THREE.SphereGeometry(0.085, 16, 12), metal, 0, 0.44, 0.355);
      add(new THREE.BoxGeometry(0.1, 0.012, 0.02), mat(0x5a3a1a), 0, 0.425, 0.435);
      break;
    }
    case 'pendant': {
      const cord = add(new THREE.TorusGeometry(0.26, 0.011, 6, 28), m2, 0, 0.53, 0.03);
      cord.rotation.x = Math.PI / 2 - 0.35;
      sphere(0.075, m1, 0, 0.4, 0.35, 1, 1.2, 1);
      dome(0.075, m2, 0.43).position.set(0, 0.435, 0.35);
      add(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 6), m2, 0, 0.5, 0.35);
      break;
    }
    case 'jar': {
      const cord = add(new THREE.TorusGeometry(0.26, 0.011, 6, 28), mat(0x8a6a4a), 0, 0.53, 0.03);
      cord.rotation.x = Math.PI / 2 - 0.35;
      const glass = new THREE.MeshStandardMaterial({ color: o.c1, transparent: true, opacity: 0.5, roughness: 0.2 });
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.15, 14), glass, 0, 0.38, 0.36);
      cyl(0.058, 0.058, 0.035, mat(0x8a6a4a), 0, 0.47, 0.36);
      add(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: o.c2 }), 0, 0.37, 0.36);
      break;
    }

    // ---------------- 背 ----------------
    case 'backpack': {
      add(new THREE.BoxGeometry(0.32, 0.34, 0.16), m1, 0, 0.42, -0.36);
      dome(0.16, m1, 0.59).position.set(0, 0.585, -0.36);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.05), m2, 0, 0.36, -0.45);
      for (const s of [-1, 1]) {
        const strap = add(new THREE.BoxGeometry(0.04, 0.42, 0.03), m2, s * 0.12, 0.45, -0.28);
        strap.rotation.x = 0.1;
      }
      break;
    }
    case 'bedroll': {
      const roll = add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 16), o.plaid ? plaidMat(o.c1, 0x7a1f1c, 5, 4) : m1, 0, 0.62, -0.32);
      roll.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const band = add(new THREE.TorusGeometry(0.115, 0.012, 6, 16), m2, s * 0.14, 0.62, -0.32);
        band.rotation.y = Math.PI / 2;
      }
      break;
    }
    case 'cape': {
      if (o.deco === 'stars') {
        // 🌌 星夜斗篷（作者 11/16：不要像硬硬的披風）：從肩膀包到背後、往下散開的軟布，下襬一波一波，上面散著發光小星星
        const geo = new THREE.CylinderGeometry(0.27, 0.43, 0.52, 28, 6, true, Math.PI * 0.5 + 0.12, Math.PI - 0.24);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const k = (0.26 - y) / 0.52; // 0＝肩膀、1＝下襬
          const a = Math.atan2(x, z);
          const wave = Math.sin(a * 7) * 0.035 * k; // 布的皺褶：越下面越明顯
          const r = Math.hypot(x, z) + wave;
          pos.setXYZ(i, Math.sin(a) * r, y - (k > 0.95 ? Math.cos(a * 7) * 0.025 : 0), Math.cos(a) * r);
        }
        geo.computeVertexNormals();
        const cm = mat(o.c1).clone();
        cm.side = THREE.DoubleSide;
        add(geo, cm, 0, 0.47, -0.02);
        const col = add(new THREE.TorusGeometry(0.27, 0.03, 8, 20, Math.PI - 0.2), m2, 0, 0.73, -0.02);
        col.rotation.x = Math.PI / 2;
        col.rotation.z = 0.1;
        const sm = new THREE.MeshBasicMaterial({ color: o.c2 });
        for (const [a, y, sz] of [[-0.5, 0.6, 1], [0.35, 0.55, 0.8], [-0.1, 0.45, 0.9], [0.6, 0.38, 0.7], [-0.7, 0.33, 0.7], [0.1, 0.3, 1], [0.15, 0.65, 0.6], [-0.35, 0.28, 0.6]]) {
          const k = (0.73 - y) / 0.52;
          const r = 0.27 + (0.43 - 0.27) * k + 0.012;
          const th = Math.PI + a;
          const st = add(new THREE.OctahedronGeometry(0.022 * sz, 0), sm, Math.sin(th) * r, y, -0.02 + Math.cos(th) * r);
          st.scale.set(1, 1, 0.4);
          st.rotation.y = th;
        }
        break;
      }
      const shape = new THREE.Shape();
      shape.moveTo(-0.18, 0);
      shape.quadraticCurveTo(-0.34, -0.3, -0.12, -0.5);
      shape.lineTo(0, -0.42);
      shape.lineTo(0.12, -0.5);
      shape.quadraticCurveTo(0.34, -0.3, 0.18, 0);
      shape.closePath();
      const cape = add(new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }), m1, 0, 0.7, -0.34);
      cape.rotation.x = 0.18;
      const vein = add(new THREE.BoxGeometry(0.015, 0.42, 0.01), m2, 0, 0.47, -0.37);
      vein.rotation.x = 0.18;
      break;
    }
    case 'wings': {
      for (const s of [-1, 1]) {
        const up = sphere(0.16, m1, s * 0.2, 0.62, -0.36, 1, 1.3, 0.12);
        up.rotation.z = s * -0.5;
        const low = sphere(0.1, m2, s * 0.16, 0.42, -0.36, 1, 1.2, 0.12);
        low.rotation.z = s * 0.4;
        const parts = [up, low];
        if (o.deco === 'firefly') {
          // ✨ 螢火蟲翅膀：翅膀邊上幾顆會發光的小光點（跟著翅膀拍）
          const dm = new THREE.MeshBasicMaterial({ color: 0xfff6a0 });
          for (const [dx, dy] of [[0.1, 0.12], [0.16, -0.02], [0.04, 0.2]]) parts.push(sphere(0.025, dm, s * (0.2 + dx), 0.62 + dy, -0.38));
        }
        if (o.deco === 'ember') {
          // 🔥 營火翅膀（作者 11/21）：螢光橘的翅膀，中間一層亮黃火心，旁邊飄著火星（尖尖的火苗作者說不用）
          const core = mat(0xffd06a, true);
          const inner = sphere(0.095, core, s * 0.21, 0.63, -0.375, 1, 1.25, 0.1);
          inner.rotation.z = s * -0.5;
          parts.push(inner);
          const spark = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
          for (const [dx, dy] of [[0.17, 0.24], [0.25, 0.05], [0.05, 0.32], [0.2, -0.12]]) parts.push(sphere(0.018, spark, s * (0.2 + dx), 0.62 + dy, -0.4));
        }
        g.userData[s < 0 ? 'wingL' : 'wingR'] = parts;
      }
      g.userData.flap = true;
      break;
    }
    case 'lanternpack': {
      const frame = mat(o.c1);
      cyl(0.02, 0.02, 0.62, frame, 0.12, 0.62, -0.34, 6);
      const arm = add(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), frame, 0.12, 0.92, -0.45);
      arm.rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.26, 0.28, 0.1), frame, 0, 0.45, -0.36);
      const lamp = add(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: o.c2 }), 0.12, 0.8, -0.56, 1, 1.25, 1);
      g.userData.lamp = lamp;
      break;
    }
    case 'shell': {
      const shell = add(new THREE.TorusGeometry(0.13, 0.08, 10, 20), m1, 0, 0.5, -0.38);
      shell.rotation.y = Math.PI / 2;
      sphere(0.09, m2, 0, 0.5, -0.38, 0.9, 1, 1);
      break;
    }
    case 'pinepack': {
      const body = sphere(0.18, m1, 0, 0.47, -0.38, 0.95, 1.2, 0.8);
      body.rotation.x = 0.1;
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 5; i++) {
          const a = -0.9 + (i / 4) * 1.8;
          const sc = add(new THREE.ConeGeometry(0.04, 0.06, 4), m2, Math.sin(a) * 0.15, 0.33 + r * 0.09, -0.44 - Math.cos(a) * 0.08);
          sc.rotation.x = -1.2;
        }
      }
      break;
    }
    case 'cloud': {
      for (const [x, y, r] of [[0, 0.5, 0.15], [-0.14, 0.44, 0.11], [0.14, 0.45, 0.12], [0.06, 0.6, 0.11], [-0.07, 0.58, 0.1]]) {
        sphere(r, x === 0 && y === 0.5 ? m1 : m2, x, y, -0.38, 1, 1, 0.75);
      }
      break;
    }
    // ---------------- 🎣 釣客造型（作者 11/29） ----------------
    case 'bucket': {
      // 漁夫帽：圓筒帽身＋往下斜的軟帽沿＋一圈深色帽帶，帽帶上插一支小小的毛鉤
      cyl(0.27, 0.34, 0.2, m1, 0, 0.27).scale.set(1.08, 1, 1.02);
      dome(0.27, m1, 0.37, 0.25, 1.08);
      cyl(0.36, 0.56, 0.07, m1, 0, 0.15).scale.set(1.08, 1, 1.02);
      cyl(0.342, 0.342, 0.05, m2, 0, 0.21).scale.set(1.08, 1, 1.02);
      const fly = add(new THREE.ConeGeometry(0.025, 0.08, 6), mat(0xe8503a), 0.3, 0.24, 0.12);
      fly.rotation.z = -0.9;
      sphere(0.018, mat(0xffd24a), 0.33, 0.27, 0.12);
      g.userData.hatTop = 0.42;
      break;
    }
    case 'beard': {
      // 🧔 聖誕老人白鬍子（作者 11/30 給參考圖：上面兩撇捲捲的小鬍子、下面一大片往下收成尖尖、邊緣一撮一撮的）
      //   頭的座標；鼻子在 (0, -0.078, 0.37)。用細格子剪出形狀、中間鼓起來（毛茸茸），再貼著臉彎成圓弧
      const fur = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.95, side: THREE.DoubleSide });
      const inside = (P, x, y) => {
        let c = false;
        for (let a = 0, b = P.length - 1; a < P.length; b = a++) if (P[a][1] > y !== P[b][1] > y && x < ((P[b][0] - P[a][0]) * (y - P[a][1])) / (P[b][1] - P[a][1]) + P[a][0]) c = !c;
        return c;
      };
      const edgeDist = (P, x, y) => {
        let m = 9;
        for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
          const [x1, y1] = P[b];
          const [x2, y2] = P[a];
          const dx = x2 - x1;
          const dy = y2 - y1;
          const u = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
          m = Math.min(m, Math.hypot(x - x1 - u * dx, y - y1 - u * dy));
        }
        return m;
      };
      const puffy = (P, R, puff, lean, res = 0.012) => {
        const xs = P.map((q) => q[0]);
        const ys = P.map((q) => q[1]);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const nx = Math.ceil((x1 - x0) / res);
        const ny = Math.ceil((y1 - y0) / res);
        const pos = [];
        const ok = [];
        for (let jy = 0; jy <= ny; jy++)
          for (let ix = 0; ix <= nx; ix++) {
            const x = x0 + ix * res;
            const y = y0 + jy * res;
            const inn = inside(P, x, y);
            ok.push(inn);
            const z = inn ? puff * Math.min(1, edgeDist(P, x, y) / 0.045) ** 0.6 : 0;
            const r = R + z + Math.max(0, -0.28 - y) * lean;
            pos.push(Math.sin(x / R) * r, y, Math.cos(x / R) * r);
          }
        const idx = [];
        const id = (ix, jy) => jy * (nx + 1) + ix;
        for (let jy = 0; jy < ny; jy++)
          for (let ix = 0; ix < nx; ix++) {
            const [a, b, c, d] = [id(ix, jy), id(ix + 1, jy), id(ix + 1, jy + 1), id(ix, jy + 1)];
            if (ok[a] && ok[b] && ok[c]) idx.push(a, b, c);
            if (ok[a] && ok[c] && ok[d]) idx.push(a, c, d);
          }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
      };
      // 大鬍子：兩邊臉頰往下，外緣一撮一撮（波浪），最下面收成尖
      const half = [];
      const N = 40;
      for (let k = 0; k <= N; k++) {
        const u = k / N;
        // 作者 11/30：短一點、下擺自然一點 → 兩邊順順的往下，越下面越圓，下擺才有幾撮軟軟的波浪
        const w = 0.23 * (1 - u ** 1.8) ** 0.55 + 0.014 * Math.abs(Math.sin(u * Math.PI * 4.5)) * u * u;
        half.push([w, -0.06 - u * 0.37]);
      }
      const P = [...half.map(([x, y]) => [-x, y]), ...half.reverse().map(([x, y]) => [x, y])];
      // 上緣：嘴巴那裡往下凹（小鬍子會蓋住）
      for (let k = 1; k < 12; k++) {
        const u = k / 12;
        P.push([0.23 - u * 0.46, -0.06 - Math.sin(u * Math.PI) * 0.1]);
      }
      add(puffy(P, 0.3, 0.06, 0.3, 0.009), fur, 0, 0, 0);
      // 兩撇小鬍子：中間厚、往兩邊變細，尾巴往上翹
      const M = [];
      const NM = 30;
      for (let k = 0; k <= NM; k++) {
        const u = k / NM;
        const x = 0.015 + u * 0.2;
        const yc = -0.13 + u * u * 0.04 - Math.sin(u * Math.PI) * 0.012; // 作者 11/30：小鬍子不要太翹
        const th = 0.05 * (1 - u * 0.6);
        M.push([x, yc + th]);
      }
      for (let k = NM; k >= 0; k--) {
        const u = k / NM;
        const x = 0.015 + u * 0.2;
        const yc = -0.13 + u * u * 0.04 - Math.sin(u * Math.PI) * 0.012;
        const th = 0.05 * (1 - u * 0.6);
        M.push([x, yc - th]);
      }
      // 左右各一撇（中間鼻子下面留一點點縫）
      add(puffy(M, 0.37, 0.05, 0, 0.005), fur, 0, 0, 0);
      add(puffy(M.map(([x, y]) => [-x, y]).reverse(), 0.37, 0.05, 0, 0.005), fur, 0, 0, 0);
      break;
    }
    case 'vest':
    case 'lifejacket': {
      // 套在身體外面的一層殼（身體：半徑 0.34、中心 y 0.36、縮放 1.02／0.88／0.95）；前面開口露出肚子
      const life = o.kind === 'lifejacket';
      const R = life ? 0.364 : o.deco === 'down' ? 0.366 : 0.35; // 🧥 羽絨背心蓬一點
      const open = life ? 0.3 : 0.32;
      // 作者 11/29：要背心的感覺、手要露出來、袖口要圓的 → 一整片殼，用一張「挖洞圖」把 V 領和兩個橢圓袖口挖掉
      const F0 = Math.PI / 2 + open; // 前面開口的右邊
      const FL = Math.PI * 2 - open * 2;
      const T0 = 0.62;
      const T1 = 1.05; // 袖口上緣
      const T2 = 1.9; // 袖口下緣
      const T3 = life ? 2.2 : o.deco === 'chef' || o.deco === 'inverness' ? 2.55 : o.deco === 'tweed' ? 2.45 : 2.27; // 下擺（👨‍🍳 廚師外套長一點，蓋到大腿）
      const AW = 0.34; // 袖口寬（左右）
      const armR = Math.PI - 0.33;
      const armL = 0.33;
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 256;
      const c2 = cv.getContext('2d');
      const px = (ph) => (ph / (Math.PI * 2)) * cv.width;
      const py = (th) => ((th - T0) / (T3 - T0)) * cv.height;
      c2.fillStyle = '#fff';
      c2.fillRect(0, 0, cv.width, cv.height);
      c2.fillStyle = '#000';
      for (const a of o.sleeve ? [] : [armR, armL, armL + Math.PI * 2]) { // 👨‍🍳 有袖子的外套不挖袖口（手上另外套袖子）
        c2.beginPath();
        c2.ellipse(px(a), py((T1 + T2) / 2), px(AW), (py(T2) - py(T1)) / 2, 0, 0, Math.PI * 2);
        c2.fill();
      }
      // V 領：上面開比較大，往下慢慢收窄（🎩 紳士背心：前面扣起來，只挖一個 V 領）
      c2.beginPath();
      if (o.gent) {
        c2.moveTo(px(Math.PI / 2 - open - 0.25), 0);
        c2.lineTo(px(Math.PI / 2 + open + 0.25), 0);
        c2.lineTo(px(Math.PI / 2), py(1.55));
        c2.closePath();
        c2.fill();
        c2.beginPath(); // 下擺前面兩個尖角中間的小缺口
        c2.moveTo(px(Math.PI / 2 - 0.12), cv.height);
        c2.lineTo(px(Math.PI / 2), py(T3 - 0.12));
        c2.lineTo(px(Math.PI / 2 + 0.12), cv.height);
      } else {
      c2.moveTo(px(Math.PI / 2 - open - 0.3), 0);
      c2.lineTo(px(Math.PI / 2 + open + 0.3), 0);
      c2.lineTo(px(Math.PI / 2 + open), py(1.45));
      c2.lineTo(px(Math.PI / 2 + open), cv.height);
      c2.lineTo(px(Math.PI / 2 - open), cv.height);
      c2.lineTo(px(Math.PI / 2 - open), py(1.45));
      }
      c2.closePath();
      c2.fill();
      const cut = new THREE.CanvasTexture(cv);
      // 🎀 作者 11/29「背心多 3 種比較可愛的」：花樣畫在一張貼圖上（跟挖洞圖同一個座標）
      let pattern = null;
      if (o.deco) {
        const pv = document.createElement('canvas');
        pv.width = 512;
        pv.height = 256;
        const g2 = pv.getContext('2d');
        const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
        g2.fillStyle = hex(o.c1);
        g2.fillRect(0, 0, 512, 256);
        if (o.deco === 'down') downPattern(g2, o.c1, o.c2);
        else if (o.deco === 'chef') chefPattern(g2);
        else if (o.deco === 'inverness' || o.deco === 'tweed') tweedPattern(g2, o.c1, o.c2); // 🔍🩺 12/18
        else if (o.deco === 'tang') tangPattern(g2, o.c1, o.c2); // 👘 12/11 賀年唐裝：紅底金團花（outfitCNY.js）
        else if (o.deco === 'kimono') kimonoPattern(g2, o.c1, o.c2, open); // 👘 2027/1 月票和服小外套（outfitJan.js）
        else if (o.deco === 'haori') haoriPattern(g2, o.c1, o.c2); // 👘 2027/1 月票羽織
        else if (o.deco === 'happi') happiPattern(g2, o.c1, o.c2); // 🏮 緣日祭典法被
        else if (o.deco === 'berry') {
          // 🍓 白色小圓點（交錯排）
          g2.fillStyle = hex(o.c2);
          for (let y = 14, r = 0; y < 256; y += 28, r++) for (let x = (r % 2) * 14 + 7; x < 512; x += 28) {
            g2.beginPath();
            g2.arc(x, y, 5, 0, Math.PI * 2);
            g2.fill();
          }
        } else if (o.deco === 'flower') {
          // 🌼 針織的直條紋（一深一淺）＋下擺一圈羅紋
          g2.fillStyle = hex(o.c2);
          for (let x = 0; x < 512; x += 16) g2.fillRect(x, 0, 5, 256);
          g2.fillRect(0, 226, 512, 30);
        } else if (o.deco === 'plaid') {
          // 🎩 格紋：粗細兩種線交錯
          g2.globalAlpha = 0.35;
          g2.fillStyle = hex(o.c2);
          for (let x = 0; x < 512; x += 32) g2.fillRect(x, 0, 8, 256);
          for (let y = 0; y < 256; y += 32) g2.fillRect(0, y, 512, 8);
          g2.globalAlpha = 0.5;
          g2.fillStyle = '#d8b46a';
          for (let x = 18; x < 512; x += 32) g2.fillRect(x, 0, 2, 256);
          for (let y = 18; y < 256; y += 32) g2.fillRect(0, y, 512, 2);
          g2.globalAlpha = 1;
        } else if (o.deco === 'pin') {
          // 🖤 細細的直條紋（西裝那種）
          g2.fillStyle = hex(o.c2);
          for (let x = 0; x < 512; x += 12) g2.fillRect(x, 0, 1.5, 256);
        } else if (o.deco === 'velvet') {
          // 🍷 絨面：一點點亮面的反光斑
          for (let i = 0; i < 500; i++) {
            g2.fillStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`;
            g2.fillRect(Math.random() * 512, Math.random() * 256, 6, 2);
          }
        } else if (o.deco === 'bear') {
          // 🧸 毛絨絨：一點一點深淺斑點
          for (let i = 0; i < 900; i++) {
            g2.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,80,40'},${0.08 + Math.random() * 0.1})`;
            g2.beginPath();
            g2.arc(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 3, 0, Math.PI * 2);
            g2.fill();
          }
        }
        pattern = new THREE.CanvasTexture(pv);
        pattern.colorSpace = THREE.SRGBColorSpace;
      }
      const shellMat = new THREE.MeshStandardMaterial({ color: pattern ? 0xffffff : o.c1, map: pattern, roughness: life ? 0.55 : 0.9, side: THREE.DoubleSide, alphaMap: cut, alphaTest: 0.5 });
      const SZ = o.gent ? 1.06 : 0.95; // 🎩 紳士背心前面扣起來：往前鼓一點，才包得住肚子的白毛
      const shell = add(new THREE.SphereGeometry(R, 64, 28, 0, Math.PI * 2, T0, T3 - T0), shellMat, 0, 0.36, 0, 1.02, 0.88, SZ);
      shell.renderOrder = 1;
      if (life) {
        // 救生衣一格一格鼓鼓的：前後加幾條直的縫線（深一點的橘色）
        for (const ph of [F0 + 0.25, F0 + FL - 0.25, Math.PI * 1.5 - 0.35, Math.PI * 1.5 + 0.35]) {
          const sx = -Math.cos(ph) * (R + 0.004) * 1.02;
          const sz = Math.sin(ph) * (R + 0.004) * 0.95;
          const seam = add(new THREE.BoxGeometry(0.014, 0.36, 0.01), mat(0xc85a18), sx, 0.37, sz);
          seam.lookAt(sx * 3, 0.37, sz * 3);
        }
      }
      if (life) {
        // 前面左右兩片各一條白色反光條＋三條黑色扣帶＋脖子後面軟軟的枕頭
        for (const sgn of [-1, 1]) {
          const ph = Math.PI / 2 - sgn * (open + 0.32);
          const sx = -Math.cos(ph) * (R + 0.006) * 1.02;
          const sz = Math.sin(ph) * (R + 0.006) * 0.95;
          const strip = add(new THREE.BoxGeometry(0.12, 0.035, 0.012), m2, sx, 0.4, sz);
          strip.lookAt(sx * 3, 0.4, sz * 3);
        }
        for (const y of [0.46, 0.34, 0.22]) {
          add(new THREE.BoxGeometry(0.26, 0.03, 0.02), mat(0x2a2a2a), 0, y, 0.345 - Math.abs(y - 0.36) * 0.35);
          add(new THREE.BoxGeometry(0.05, 0.045, 0.03), mat(0x1a1a1a), 0, y, 0.355 - Math.abs(y - 0.36) * 0.35);
        }
        const collar = add(new THREE.TorusGeometry(0.2, 0.06, 10, 24, Math.PI * 1.3), m1, 0, 0.6, -0.02);
        collar.rotation.x = Math.PI / 2 - 0.15;
        collar.rotation.z = Math.PI * 0.35 + Math.PI;
      } else if (o.deco) {
        // 🎀 可愛背心的小裝飾：都在前面兩片上
        const front = (sgn, y, out = 0.006) => {
          const ph = Math.PI / 2 - sgn * (open + 0.22);
          const k = (y - 0.36) / (0.34 * 0.88);
          const rr = (R + out) * Math.sqrt(Math.max(0, 1 - k * k));
          return [-Math.cos(ph) * rr * 1.02, y, Math.sin(ph) * rr * 0.95];
        };
        // 作者 11/29：跟圍巾一起穿時，圍巾垂下來那段在右邊（x＋）、脖子那圈蓋到胸口上面 → 裝飾都放左邊、往下一點
        const nk = !!opts?.neck;
        const freeSide = nk ? 1 : -1;
        if (o.deco === 'chef' || o.deco === 'down') {
          // 👨‍🍳 廚師服、🧥 羽絨背心（outfitChef.js）
          const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
          if (o.deco === 'chef') addChefTrim(add, sphere, mat, o, cz);
          else addDownTrim(add, mat, o, cz);
        } else if (o.deco === 'kimono') {
          addKimonoTrim(add, sphere, mat, o, R); // 👘 2027/1 和服：背後蝴蝶結（outfitJan.js）
        } else if (o.deco === 'haori') {
          const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
          addHaoriTrim(add, sphere, mat, o, cz); // 👘 2027/1 羽織：胸前羽織繩
        } else if (o.deco === 'tang') {
          // 👘 12/11 賀年唐裝：立領＋前面一排金色盤扣（outfitCNY.js）
          const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
          addTangTrim(add, sphere, mat, o.c2, cz);
        } else if (o.deco === 'inverness') {
          addInvernessTrim(add, sphere, mat, o, { R, T0, T3, open }); // 🔍 12/18 偵探披肩大衣（outfitSherlock.js）
        } else if (o.deco === 'tweed') {
          addTweedTrim(add, sphere, mat, o, { R, SZ }); // 🩺 12/18 助手粗花呢外套（outfitSherlock.js）
        } else if (o.deco === 'santa') {
          // 🎅 聖誕老人外套：前面一條白毛邊、下擺一圈白毛、黑腰帶＋金扣、脖子一圈白毛領
          const fur = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 1 });
          const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)); };
          for (let yy = 0.5; yy >= 0.17; yy -= 0.022) sphere(0.04, fur, 0, yy, cz(yy) * SZ + 0.008, 1.1, 1, 0.55); // 前面一條連起來的白毛邊
          const hemY = 0.36 + R * Math.cos(T3) * 0.88;
          const hem = add(new THREE.TorusGeometry(R * Math.sin(T3) + 0.006, 0.034, 8, 40), fur, 0, hemY + 0.01, 0, 1.02, 1.06, 1);
          hem.rotation.x = Math.PI / 2;
          const belt = add(new THREE.TorusGeometry(cz(0.25) + 0.006, 0.02, 6, 40), mat(0x1c1714), 0, 0.25, 0, 1.02, 1.06, 1.15);
          belt.rotation.x = Math.PI / 2;
          add(new THREE.BoxGeometry(0.075, 0.055, 0.02), mat(0xe8c25a), 0, 0.25, cz(0.25) * SZ + 0.03);
          add(new THREE.BoxGeometry(0.04, 0.025, 0.024), mat(0x1c1714), 0, 0.25, cz(0.25) * SZ + 0.032);
          const col = add(new THREE.TorusGeometry(0.18, 0.045, 8, 28), fur, 0, 0.6, 0.01, 1.05, 1, 1);
          col.rotation.x = Math.PI / 2 - 0.25;
        } else if (o.gent) {
          // 🎩 紳士背心：前面一排扣子、兩個斜口袋、懷錶金鏈（掛在口袋之間）；🖤 黑背心多一條口袋方巾
          const btn = mat(o.btn ?? 0xd8b24a);
          const cz = (y) => { const k = (y - 0.36) / (0.34 * 0.88); return (R + 0.008) * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
          for (const yy of [0.42, 0.34, 0.26, 0.18]) sphere(0.014, btn, 0, yy, cz(yy), 1, 1, 0.5);
          for (const sg of [-1, 1]) {
            const ph = Math.PI / 2 - sg * 0.55;
            const yy = 0.24;
            const k = (yy - 0.36) / (0.34 * 0.88);
            const rr = (R + 0.006) * Math.sqrt(1 - k * k);
            const pk = add(new THREE.BoxGeometry(0.09, 0.012, 0.012), mat(o.c2), -Math.cos(ph) * rr * 1.02, yy, Math.sin(ph) * rr * SZ);
            pk.rotation.y = sg * 0.5;
            pk.rotation.z = sg * -0.15;
          }
          const gold = mat(0xe8c25a);
          for (let i = 0; i <= 8; i++) {
            const u = i / 8;
            const x = -0.02 - u * 0.14;
            const yy = 0.27 - Math.sin(u * Math.PI) * 0.035;
            sphere(0.006, gold, x, yy, cz(yy) + 0.004);
          }
          if (o.deco === 'pin') {
            const ph = Math.PI / 2 - 0.5;
            const yy = 0.45;
            const k = (yy - 0.36) / (0.34 * 0.88);
            const rr = (R + 0.01) * Math.sqrt(1 - k * k);
            const sq = add(new THREE.ConeGeometry(0.025, 0.04, 3), mat(0xffffff), -Math.cos(ph) * rr * 1.02, yy, Math.sin(ph) * rr * SZ);
            sq.rotation.z = Math.PI;
          }
        } else if (o.deco === 'berry') {
          // 🍓 左胸一顆小草莓（紅色身體＋綠葉）、兩顆白色圓扣
          const [x, y, z] = front(1, nk ? 0.35 : 0.42, 0.02);
          sphere(0.04, mat(0xe8384a), x, y, z, 1, 1.15, 0.7);
          add(new THREE.ConeGeometry(0.03, 0.025, 6), mat(0x4caf50), x, y + 0.045, z);
          for (const yy of nk ? [0.25] : [0.4, 0.28]) {
            const [bx, by, bz] = front(freeSide, yy, 0.012);
            sphere(0.018, mat(0xffffff), bx, by, bz, 1, 1, 0.5);
          }
        } else if (o.deco === 'bear') {
          // 🧸 左胸口袋是小熊臉（圓臉、兩個耳朵、黑眼睛鼻子）＋下擺一圈毛球
          const [x, y, z] = front(1, nk ? 0.27 : 0.3, 0.02);
          const face = mat(0xb07a48);
          sphere(0.07, face, x, y, z, 1, 0.9, 0.5);
          for (const sx of [-1, 1]) sphere(0.027, face, x + sx * 0.05, y + 0.056, z - 0.005, 1, 1, 0.5);
          for (const sx of [-1, 1]) sphere(0.01, mat(0x2a1a14), x + sx * 0.024, y + 0.014, z + 0.032);
          sphere(0.015, mat(0x2a1a14), x, y - 0.014, z + 0.034);
          for (let i = 0; i < 22; i++) {
            const ph = F0 + (FL * (i + 0.5)) / 22;
            const yy = 0.36 + Math.cos(T3 - 0.03) * R * 0.88;
            const rr = Math.sin(T3 - 0.03) * R + 0.01;
            sphere(0.022, mat(o.c2), -Math.cos(ph) * rr * 1.02, yy, Math.sin(ph) * rr * 0.95);
          }
        } else if (o.deco === 'flower') {
          // 🌼 前面一排三朵小雛菊扣子（白花瓣＋黃花心）
          for (const yy of nk ? [0.4, 0.31, 0.22] : [0.46, 0.36, 0.26]) {
            const [x, y, z] = front(freeSide, yy, 0.012);
            for (let k = 0; k < 5; k++) {
              const a2 = (k / 5) * Math.PI * 2;
              sphere(0.016, mat(0xffffff), x + Math.cos(a2) * 0.024, y + Math.sin(a2) * 0.024, z, 1, 1, 0.5);
            }
            sphere(0.015, mat(0xffd24a), x, y, z + 0.006);
          }
        }
      } else {
        // 釣魚背心：前面左右各兩個口袋（深一點的顏色）＋一個小毛鉤別在胸口
        for (const s of [-1, 1]) {
          for (const [y, dz] of [[0.4, 0.3], [0.24, 0.29]]) {
            const p = add(new THREE.BoxGeometry(0.1, 0.08, 0.03), m2, s * 0.2, y, dz);
            p.rotation.y = s * 0.55;
            const flap = add(new THREE.BoxGeometry(0.105, 0.025, 0.035), mat(0x3e4a2c), s * 0.2, y + 0.04, dz + 0.004);
            flap.rotation.y = s * 0.55;
          }
        }
        sphere(0.02, mat(0xffd24a), 0.15, 0.5, 0.31);
        add(new THREE.ConeGeometry(0.018, 0.06, 6), mat(0xe8503a), 0.17, 0.48, 0.31).rotation.z = -0.8;
      }
      break;
    }
    case 'boots': {
      // 👟 作者 11/29：鞋子多幾款（st）：帆布鞋、登山靴、毛毛雪靴、紳士小皮鞋、青蛙雨鞋
      if (buildJanShoe(o, add, mat)) break; // 👡 2027/1 月票草履、木屐（outfitJan.js）
      if (o.st === 'sneaker') {
        const body = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85 });
        add(new THREE.SphereGeometry(0.11, 18, 12), body, 0, 0.0, 0.005, 1.02, 0.66, 1.3);
        add(new THREE.CylinderGeometry(0.118, 0.121, 0.042, 18), m2, 0, -0.05, 0.012, 1, 1, 1.3); // 白色厚鞋底
        add(new THREE.SphereGeometry(0.06, 12, 8), m2, 0, -0.012, 0.1, 1.5, 0.75, 1); // 白色鞋頭
        for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.08, 0.014, 0.016), m2, 0, 0.074 - k * 0.012, 0.0 + k * 0.034); // 鞋帶
        break;
      }
      if (o.st === 'hike') {
        const body = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.9 });
        add(new THREE.SphereGeometry(0.112, 18, 12), body, 0, 0.006, 0.01, 1.04, 0.8, 1.3);
        add(new THREE.CylinderGeometry(0.098, 0.105, 0.09, 16), body, 0, 0.075, -0.02); // 高筒
        add(new THREE.CylinderGeometry(0.122, 0.125, 0.04, 18), m2, 0, -0.056, 0.012, 1, 1, 1.3); // 鞋底
        for (let k = 0; k < 5; k++) add(new THREE.BoxGeometry(0.2, 0.012, 0.016), m2, 0, -0.078, -0.09 + k * 0.05); // 鞋底紋
        const lace = mat(o.lace ?? 0xf2a33a);
        for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.075, 0.014, 0.014), lace, 0, 0.11 - k * 0.022, 0.088 + k * 0.012).rotation.x = -0.5;
        const top = add(new THREE.TorusGeometry(0.098, 0.016, 6, 18), mat(0xc84a3a), 0, 0.12, -0.02); // 紅色鞋口
        top.rotation.x = Math.PI / 2;
        break;
      }
      if (o.st === 'snow') {
        const body = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 1 });
        add(new THREE.SphereGeometry(0.115, 18, 12), body, 0, 0.008, 0.01, 1.05, 0.82, 1.3);
        add(new THREE.CylinderGeometry(0.102, 0.108, 0.08, 16), body, 0, 0.07, -0.02);
        add(new THREE.CylinderGeometry(0.12, 0.123, 0.03, 18), mat(0x6a5a48), 0, -0.058, 0.012, 1, 1, 1.3);
        const fluff = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 1 });
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          add(new THREE.SphereGeometry(0.036, 8, 6), fluff, Math.cos(a) * 0.1, 0.12, -0.02 + Math.sin(a) * 0.1); // 毛毛鞋口
        }
        add(new THREE.SphereGeometry(0.03, 8, 6), fluff, 0.07, 0.04, 0.09); // 側邊小毛球
        break;
      }
      if (o.st === 'mary') {
        // 🥿 12/18 女僕蕾絲襪娃娃鞋：亮黑圓頭鞋＋腳背一條帶子＋小釦子＋鞋口一圈白蕾絲襪邊（角色沒有腿，長襪看不到 → 改成鞋口露白邊）
        const sock = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 0.75 });
        const cuff = add(new THREE.TorusGeometry(0.075, 0.02, 6, 18), sock, 0, 0.05, -0.02);
        cuff.rotation.x = Math.PI / 2;
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          add(new THREE.SphereGeometry(k % 2 ? 0.016 : 0.021, 8, 6), sock, Math.cos(a) * 0.088, 0.058, -0.02 + Math.sin(a) * 0.088, 1, 0.7, 1);
        }
        const shine = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.15, metalness: 0.1 });
        add(new THREE.SphereGeometry(0.108, 18, 12), shine, 0, -0.008, 0.022, 1, 0.58, 1.32);
        add(new THREE.CylinderGeometry(0.113, 0.116, 0.024, 18), mat(0x1a1414), 0, -0.056, 0.018, 1, 1, 1.32);
        const strap = add(new THREE.TorusGeometry(0.085, 0.012, 6, 18, Math.PI), shine, 0, 0.03, 0.03);
        strap.rotation.y = Math.PI / 2;
        add(new THREE.BoxGeometry(0.022, 0.022, 0.012), mat(0xd8d0c0), 0.085, 0.035, 0.03); // 側邊小釦子
        break;
      }
      if (o.st === 'loafer') {
        const shine = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.18, metalness: 0.15 });
        add(new THREE.SphereGeometry(0.108, 18, 12), shine, 0, -0.006, 0.02, 1, 0.6, 1.35);
        add(new THREE.CylinderGeometry(0.114, 0.117, 0.026, 18), m2, 0, -0.054, 0.016, 1, 1, 1.35);
        add(new THREE.CylinderGeometry(0.02, 0.022, 0.03, 10), m2, 0, -0.058, -0.1); // 小鞋跟
        add(new THREE.BoxGeometry(0.06, 0.016, 0.02), mat(o.btn ?? 0xe8c25a), 0, 0.05, 0.06).rotation.x = -0.45; // 金色扣環
        break;
      }
      if (o.st === 'frog') {
        const skin = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.35 });
        add(new THREE.SphereGeometry(0.112, 18, 12), skin, 0, 0.004, 0.012, 1.02, 0.78, 1.28);
        add(new THREE.CylinderGeometry(0.115, 0.118, 0.03, 18), m2, 0, -0.058, 0.014, 1, 1, 1.28);
        const cuff = add(new THREE.TorusGeometry(0.085, 0.018, 6, 18), skin, 0, 0.07, -0.01);
        cuff.rotation.x = Math.PI / 2;
        const white = mat(0xffffff);
        const black = mat(0x1a1a1a);
        for (const ex of [-0.04, 0.04]) {
          add(new THREE.SphereGeometry(0.03, 10, 8), white, ex, 0.07, 0.085); // 青蛙眼睛
          add(new THREE.SphereGeometry(0.015, 8, 6), black, ex, 0.078, 0.11);
        }
        add(new THREE.TorusGeometry(0.032, 0.007, 4, 12, Math.PI), mat(0xd84a5a), 0, 0.012, 0.152).rotation.z = Math.PI; // 微笑
        break;
      }
      // 一隻膠鞋（腳的座標；ProceduralFox 會幫兩隻腳各套一隻）：亮亮的鞋身＋深色鞋底＋鞋口一圈
      const shiny = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.35 });
      add(new THREE.SphereGeometry(0.112, 18, 12), shiny, 0, 0.004, 0.012, 1.02, 0.78, 1.28);
      add(new THREE.CylinderGeometry(0.115, 0.118, 0.03, 18), m2, 0, -0.058, 0.014, 1, 1, 1.28);
      const cuff = add(new THREE.TorusGeometry(0.085, 0.018, 6, 18), shiny, 0, 0.07, -0.01);
      cuff.rotation.x = Math.PI / 2;
      break;
    }
    case 'creel': {
      // 竹編魚簍（作者 11/29：要圓錐形）：下面胖、往上收成細脖子、口再微微張開；一圈一圈的竹編紋＋背帶，魚尾巴從口探出來
      const S = 1.3;
      const Y0 = 0.2;
      const Z0 = -0.47;
      const tilt = -0.15;
      const prof = [[0, 0], [0.11, 0], [0.155, 0.06], [0.165, 0.13], [0.14, 0.22], [0.095, 0.3], [0.075, 0.34], [0.09, 0.38], [0.075, 0.38], [0.06, 0.34], [0, 0.34]];
      const basket = add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * S, y * S)), 20), m1, 0, Y0, Z0);
      basket.rotation.x = tilt;
      // 竹編紋（作者 11/29：要貼合表面）：掛在魚簍底下當子物件，跟著一起歪；半徑照外形算
      const outer = prof.slice(1, 8);
      const rAt = (y) => {
        for (let i = 0; i < outer.length - 1; i++) {
          const [r0, y0] = outer[i];
          const [r1, y1] = outer[i + 1];
          if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
        }
        return outer[outer.length - 1][0];
      };
      for (let k = 1; k <= 11; k++) {
        const y = k * 0.031;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rAt(y) * S + 0.002, 0.006, 4, 24), m2);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y * S;
        basket.add(ring);
      }
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.09 * S, 0.012, 6, 24), m2);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.38 * S;
      basket.add(lip);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), mat(0x5a9ad8)); // 魚尾巴從口探出來
      tail.position.set(0.02, 0.44 * S, 0);
      tail.rotation.z = -0.4;
      tail.scale.set(1, 1, 0.3);
      basket.add(tail);
      for (const s2 of [-1, 1]) {
        const strap = add(new THREE.BoxGeometry(0.035, 0.44, 0.025), mat(0x6a4a2a), s2 * 0.11, 0.46, -0.28);
        strap.rotation.x = 0.1;
      }
      break;
    }
    default:
      // 🎆 12/6 跨年：2027 彈簧髮箍等新造型放在 outfitNY.js（這個檔已經很大，規範 14）
      if (!buildExtraOutfit(o, g, { add, sphere, cyl, m1, m2 }) && !buildCnyOutfit(o, g, { add, sphere, cyl, m1, m2 })) return null; // 🦁 12/11 新年造型在 outfitCNY.js
  }
  // ⚡ 作者 11/29「這批新東西要注意卡頓」：鞋子、魚簍、漁夫帽零件多（登山靴一隻 15 塊），同一種材質合成一塊
  if (['boots', 'creel', 'bucket', 'beard'].includes(o.kind)) mergeStatic(g);
  else if (['bagpicnic', 'baground', 'bagbear', 'bagtote', 'bagtackle', 'bagmess'].includes(o.kind)) mergeStatic(g);
  else if (o.kind === 'maiddress' || o.kind === 'mapron') mergeStatic(g, (m) => m.renderOrder > 0); // 🎀 12/18 女僕裝荷葉邊零件多：合起來（分層畫的大片不合）
  return g;
}

/** 翅膀拍動、燈籠閃爍（每幀呼叫） */
export function animateOutfit(g, t) {
  if (!g) return;
  if (g.userData.ny) animateNY(g, t); // 🎆 2027 髮箍：數字 Q 彈、星星閃
  if (g.userData.flap) {
    const a = Math.sin(t * 3) * 0.25;
    for (const m of g.userData.wingL ?? []) m.rotation.y = a;
    for (const m of g.userData.wingR ?? []) m.rotation.y = -a;
  }
}
