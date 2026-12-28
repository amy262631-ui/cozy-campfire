import * as THREE from 'three';
import { CATALOG_BY_ID } from './furnitureCatalog.js';
import { GOLDFISH_BY_ID, GF_IN_TANK } from './ennichi.js';
import { isNight } from './gathering.js';
import { buildFish } from '../fishing/fishShapes.js';
import { buildFest, festPart } from './furnitureFest.js'; // 🏮 12/28 外觀（這個檔案只管會動的）

/**
 * 🏮 營地緣日的家具（作者 12/19 10:10 確認示意圖；furniture.js 已經很大，規範 14 另開新檔）
 *   enn_tank：緣日金魚缸——木腳架上的圓玻璃缸、缸口波浪邊、白沙＋水草；帶回家的金魚（最新 5 條，opts.gf）在裡面游
 *             按 E 餵飼料（userData.feed()）：金魚游上來搶
 *   enn_lamp_YYMMDD：緣日紀念燈籠——細木柱掛紅紙燈籠寫「緣」，下面小木牌寫那一場的日期；晚上自己亮，白天不亮
 * buildEnnichiFurniture(id, g, h, opts)：是這裡的家具就建好回傳 true
 */
let lampTex = null;
function lampMap() {
  if (lampTex) return lampTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e2352b';
  g.fillRect(0, 0, 128, 128);
  // 上下深一點，中間一塊米白紙，字才看得清楚（12/28）
  const sh = g.createLinearGradient(0, 0, 0, 128);
  sh.addColorStop(0, 'rgba(110,10,10,0.55)');
  sh.addColorStop(0.28, 'rgba(110,10,10,0)');
  sh.addColorStop(0.72, 'rgba(110,10,10,0)');
  sh.addColorStop(1, 'rgba(110,10,10,0.55)');
  g.fillStyle = sh;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ffe9c4';
  g.beginPath();
  g.ellipse(64, 64, 33, 40, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#7a1410';
  g.font = 'bold 52px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('緣', 64, 67);
  lampTex = new THREE.CanvasTexture(c);
  lampTex.colorSpace = THREE.SRGBColorSpace;
  lampTex.wrapS = THREE.RepeatWrapping;
  lampTex.repeat.x = 2; // 前後各一個字
  return lampTex;
}
const tagTex = new Map();
function tagMap(text) {
  if (tagTex.has(text)) return tagTex.get(text);
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a06a';
  g.fillRect(0, 0, 160, 64);
  g.fillStyle = '#4a2e18';
  g.font = 'bold 30px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 80, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tagTex.set(text, tex);
  return tex;
}

let darumaTex = null;
/** 🔴 達摩的貼圖：紅底、正前方白臉（粗眉、左眼畫好右眼空白、鬍子）、下面金色「福」、兩邊金色花紋 */
function darumaMap() {
  if (darumaTex) return darumaTex;
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#d42a26';
  g.fillRect(0, 0, W, H);
  const cx = W * 0.25; // 正前方
  // 白臉（上半部的大橢圓）
  g.fillStyle = '#f8f0e0';
  g.beginPath();
  g.ellipse(cx, H * 0.4, W * 0.11, H * 0.2, 0, 0, Math.PI * 2);
  g.fill();
  // 粗黑眉毛（像兩道毛筆）
  g.strokeStyle = '#1e1a1a';
  g.lineCap = 'round';
  g.lineWidth = 9;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * 8, H * 0.31);
    g.quadraticCurveTo(cx + s * 28, H * 0.22, cx + s * 50, H * 0.3);
    g.stroke();
  }
  // 眼睛：左邊畫好（黑眼珠）、右邊空白（等願望實現再畫）
  for (const s of [-1, 1]) {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx + s * 26, H * 0.39, 13, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 3;
    g.stroke();
  }
  g.fillStyle = '#1e1a1a';
  g.beginPath();
  g.arc(cx + 26, H * 0.39, 7, 0, Math.PI * 2);
  g.fill();
  // 鼻子、鬍子（黑色捲捲的）
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, H * 0.47, 4, 0, Math.PI);
  g.stroke();
  g.lineWidth = 6;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * 4, H * 0.52);
    g.quadraticCurveTo(cx + s * 30, H * 0.5, cx + s * 36, H * 0.58);
    g.stroke();
  }
  g.lineWidth = 4;
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(cx + k * 8, H * 0.56);
    g.lineTo(cx + k * 9, H * 0.6);
    g.stroke();
  }
  // 肚子金色「福」
  g.fillStyle = '#f2c14e';
  g.font = 'bold 54px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('福', cx, H * 0.76);
  // 兩側金色捲雲花紋
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 4;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.arc(cx + s * (78 + k * 14), H * (0.55 + k * 0.08), 9, 0, Math.PI * 1.4);
      g.stroke();
    }
  }
  darumaTex = new THREE.CanvasTexture(c);
  darumaTex.colorSpace = THREE.SRGBColorSpace;
  return darumaTex;
}

const GOLD_I = 24; // fishData.js 的金魚
/** 一條小金魚（缸裡游的；顏色跟撈到的一樣） */
function goldfish(def) {
  const f = new THREE.Group();
  // 12/24 跟圖鑑的金魚同一個樣子（圓肚子、紗裙尾巴），顏色照撈到的
  const d = buildFish(GOLD_I, { color: def.color, spot: def.spot, gf: def.id });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: def.rare ? 0x5a4000 : 0x000000 });
  const body = new THREE.Mesh(d.body, m);
  const tail = new THREE.Mesh(d.tail, m);
  tail.position.set(d.tailX, d.tailY, 0);
  const s = new THREE.Group();
  s.add(body, tail);
  s.scale.setScalar(0.125);
  f.add(s);
  f.userData.tail = tail;
  return f;
}

export function buildEnnichiFurniture(id, g, h, opts = {}) {
  const { cyl, mat } = h;
  if (id === 'enn_tank') {
    buildFest(id, g);
    g.add(festPart('enn_tank_rim')); // 缸口的藍邊（不透明，另外一塊）
    // 金魚（最新 5 條）
    const list = (Array.isArray(opts.gf) ? opts.gf : []).slice(-GF_IN_TANK).map((x) => GOLDFISH_BY_ID[x]).filter(Boolean);
    const fish = list.map((d, i) => {
      const f = goldfish(d);
      g.add(f);
      const o = { f, ph: i * 1.25, r: 0.07 + (i % 3) * 0.04, y: 0.58 + (i % 4) * 0.06, sp: 0.6 + (i % 3) * 0.18, dir: i % 2 ? 1 : -1 };
      f.position.set(Math.cos(o.ph) * o.r, o.y, Math.sin(o.ph) * o.r); // 一開始就在缸裡各自的位置（縮圖也看得到）
      f.rotation.y = -o.ph - (o.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      return o;
    });
    let feedUntil = 0;
    const food = [];
    g.userData.feed = () => {
      feedUntil = performance.now() + 4000;
      for (const p of food) g.remove(p);
      food.length = 0;
      for (let k = 0; k < 6; k++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 4), mat(0xc8843a));
        p.position.set((Math.random() - 0.5) * 0.16, 0.9, (Math.random() - 0.5) * 0.16);
        g.add(p);
        food.push(p);
      }
    };
    g.userData.tick = (dt, time) => {
      const now = performance.now();
      const feeding = now < feedUntil;
      if (!feeding && food.length) {
        for (const p of food) g.remove(p);
        food.length = 0;
      }
      for (const p of food) p.position.y = Math.max(0.6, p.position.y - dt * 0.05);
      for (const o of fish) {
        const u = time * o.sp * o.dir + o.ph;
        const r = feeding ? o.r * 0.5 : o.r;
        const y = feeding ? 0.85 + Math.sin(u * 3) * 0.02 : o.y + Math.sin(u * 0.7) * 0.02;
        o.f.position.set(Math.cos(u) * r, o.f.position.y + (y - o.f.position.y) * Math.min(1, dt * 3), Math.sin(u) * r);
        o.f.rotation.y = -u - (o.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        o.f.userData.tail.rotation.y = Math.sin(time * 9 + o.ph) * 0.4;
      }
    };
    return true;
  }
  // ---- 🎁 緣日限定小物（作者 12/19 10:39 確認示意圖） ----
  if (id === 'enn_yoyo') {
    // 🎈 水風船溜溜球：淺藍水球＋粉紅條紋，掛在小木架上；按 E 上下彈（userData.bounce）
    buildFest(id, g);
    const ball = festPart('enn_yoyo_ball');
    g.add(ball);
    const band = cyl(0.002, 0.002, 1, mat(0xf6f3ec), 0.04, 0, 0, 4);
    let bt = 9;
    const place = (y) => {
      ball.position.set(0.04, y, 0);
      band.scale.y = 0.4 - y - 0.06;
      band.position.y = (0.4 + y + 0.06) / 2;
    };
    place(0.22);
    g.userData.bounce = () => (bt = 0);
    g.userData.tick = (dt) => {
      if (bt > 2) return;
      bt += dt;
      place(0.22 - Math.abs(Math.sin(bt * 6)) * 0.1 * Math.max(0, 1 - bt / 2));
    };
    return true;
  }
  if (id === 'enn_ramune') {
    // 🫧 彈珠汽水擺飾：淺藍玻璃瓶、瓶口一顆彈珠、粉紅標籤
    buildFest(id, g);
    return true;
  }
  if (id === 'enn_daruma') {
    // 🔴 迷你達摩（作者 12/19 10:46「有點不像」→ 改）：蛋形紅身體、前面一大塊白臉（粗黑眉毛、一眼畫好一眼空白、黑鬍子）、肚子金色「福」
    //   整顆用一張貼圖畫（球的 u＝0.25 是正前方）；底部平平的、會搖；按 E 搖一搖（userData.wobble）
    const d = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), new THREE.MeshStandardMaterial({ map: darumaMap(), roughness: 0.35 }));
    body.scale.set(1, 1.15, 0.92);
    body.position.y = 0.112;
    d.add(body);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 18), mat(0x8a1a1a));
    base.position.y = 0.005;
    d.add(base);
    g.add(d);
    let wt = 9;
    g.userData.wobble = () => (wt = 0);
    g.userData.tick = (dt) => {
      if (wt > 2.5) return;
      wt += dt;
      d.rotation.z = Math.sin(wt * 9) * 0.35 * Math.max(0, 1 - wt / 2.5);
    };
    return true;
  }
  if (id === 'enn_gflamp') {
    // 🐠 金魚提燈：竹棒上掛一個橘紅色金魚形狀的燈籠（晚上會亮）
    buildFest(id, g);
    const lampM = g.children.find((o) => o.material.isMeshBasicMaterial).material;
    lampM.color.setHex(0xb8b0a8);
    let last = null;
    let check = 0;
    g.userData.tick = (dt) => {
      check -= dt;
      if (check > 0) return;
      check = 30;
      const on = isNight();
      if (on === last) return;
      last = on;
      lampM.color.setHex(on ? 0xffe2c8 : 0xb8b0a8); // 顏色畫在模型上，這裡只調亮度
    };
    return true;
  }
  if (id === 'enn_pinwheel') {
    // 🎐 寶特瓶風車：木棒上一個 4 片彩色葉片的風車（寶特瓶剪的，半透明），一直慢慢轉
    buildFest(id, g);
    const wheel = festPart('enn_pinwheel_wheel');
    wheel.position.set(0, 0.62, 0.03);
    g.add(wheel);
    g.userData.tick = (dt) => (wheel.rotation.z -= dt * 1.6);
    return true;
  }
  if (id === 'enn_canlamps') {
    // 🥫 鋁罐燈籠串：兩根小木柱中間拉一條線，掛 4 個鋁罐做的小燈籠（晚上會亮）
    buildFest(id, g);
    const lit = g.children.find((o) => o.material.isMeshBasicMaterial).material;
    lit.color.setHex(0x9a9080);
    let last = null;
    let check = 0;
    g.userData.tick = (dt) => {
      check -= dt;
      if (check > 0) return;
      check = 30;
      const on = isNight();
      if (on === last) return;
      last = on;
      lit.color.setHex(on ? 0xffffff : 0x9a9080);
    };
    return true;
  }
  if (id === 'enn_tirepond') {
    // 🛞 輪胎金魚盆：舊輪胎圍一圈、裡面裝水，兩條小金魚在游
    buildFest(id, g);
    const fish = [GOLDFISH_BY_ID.gf_red, GOLDFISH_BY_ID.gf_kohaku].map((d, i) => {
      const f = goldfish(d);
      f.scale.setScalar(1.3);
      f.position.y = 0.13;
      g.add(f);
      return { f, ph: i * Math.PI, r: 0.15, sp: 0.7 };
    });
    g.userData.tick = (_dt, time) => {
      for (const o of fish) {
        const u = time * o.sp + o.ph;
        o.f.position.x = Math.cos(u) * o.r;
        o.f.position.z = Math.sin(u) * o.r;
        o.f.rotation.y = -u - Math.PI / 2;
        o.f.userData.tail.rotation.y = Math.sin(time * 8 + o.ph) * 0.4;
      }
    };
    return true;
  }
  if (id.startsWith('enn_lamp_')) {
    buildFest('enn_lamp', g);
    const lampMat = new THREE.MeshBasicMaterial({ map: lampMap(), color: 0xa89c94 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 28, 18), lampMat);
    lamp.scale.y = 1.3;
    lamp.position.set(0.15, 0.776, 0);
    g.add(lamp);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.054), new THREE.MeshBasicMaterial({ map: tagMap(CATALOG_BY_ID[id]?.ennTag ?? '') }));
    tag.position.set(0.15, 0.565, 0.0042);
    g.add(tag);
    const back = tag.clone(); // 背面也看得到日期
    back.position.z = -0.0042;
    back.rotation.y = Math.PI;
    g.add(back);
    // 光暈（晚上才亮）
    const glowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const rg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, 'rgba(255,140,90,0.9)');
      rg.addColorStop(1, 'rgba(255,90,60,0)');
      x.fillStyle = rg;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.scale.setScalar(0.6);
    glow.position.copy(lamp.position);
    g.add(glow);
    let last = null;
    let check = 0;
    g.userData.tick = (dt, time) => {
      check -= dt;
      if (check <= 0) {
        check = 30;
        const on = isNight();
        if (on !== last) {
          last = on;
          lampMat.color.setHex(on ? 0xffe4d4 : 0xa89c94); // 白天不染紅，「緣」字才看得清楚
          glow.visible = on;
        }
      }
      if (last) glow.material.opacity = 0.85 + Math.sin(time * 3.1) * 0.1;
    };
    return true;
  }
  return false;
}
