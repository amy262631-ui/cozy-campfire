import * as THREE from 'three';
import { CATALOG_BY_ID } from './furnitureCatalog.js';
import { GOLDFISH_BY_ID, GF_IN_TANK } from './ennichi.js';
import { isNight } from './gathering.js';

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
  g.fillStyle = '#e8342c';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2a0a08';
  g.font = 'bold 74px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('緣', 64, 68);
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

/** 一條小金魚（缸裡游的；顏色跟撈到的一樣） */
function goldfish(def) {
  const f = new THREE.Group();
  const col = new THREE.Color(def.color);
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: def.rare ? 0x5a4000 : 0x000000 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), m);
  body.scale.set(1.6, 0.85, 0.75);
  f.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.04, 5), m);
  tail.rotation.z = Math.PI / 2;
  tail.scale.z = 0.25;
  tail.position.x = -0.055;
  f.add(tail);
  if (def.spot) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 5), new THREE.MeshStandardMaterial({ color: def.spot }));
    sp.position.set(0.006, 0.012, 0);
    sp.scale.set(1.3, 0.6, 0.9);
    f.add(sp);
  }
  if (def.id === 'gf_black') {
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshStandardMaterial({ color: 0xd8d8e0 }));
      eye.position.set(0.036, 0.008, s * 0.018);
      f.add(eye);
    }
  }
  f.userData.tail = tail;
  return f;
}

export function buildEnnichiFurniture(id, g, h, opts = {}) {
  const { box, cyl, ball, cone, mat, glass } = h;
  if (id === 'enn_tank') {
    const wood = mat(0x8a5a36);
    // 木頭小腳架
    box(0.5, 0.04, 0.5, wood, 0, 0.42, 0);
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(0.022, 0.026, 0.42, wood, x, 0.21, z, 6);
    box(0.44, 0.025, 0.025, wood, 0, 0.14, 0.2);
    box(0.44, 0.025, 0.025, wood, 0, 0.14, -0.2);
    // 圓玻璃缸（外層玻璃、裡面的水、白沙、水草）
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0.32, Math.PI - 0.32), glass(0xdff2fc, 0.12));
    bowl.position.y = 0.7;
    g.add(bowl);
    const water = new THREE.Mesh(new THREE.SphereGeometry(0.255, 18, 12, 0, Math.PI * 2, 0.55, Math.PI - 0.85), glass(0x2f86d8, 0.3));
    water.position.y = 0.7;
    g.add(water);
    cyl(0.17, 0.17, 0.03, mat(0xf3efe6), 0, 0.49, 0, 16); // 白沙
    for (const [x, hh] of [[-0.08, 0.16], [-0.04, 0.12], [0.1, 0.1]]) cone(0.018, hh, mat(0x3b8a4a), x, 0.5 + hh / 2, -0.06, 5);
    ball(0.025, mat(0x9a948a), 0.06, 0.505, 0.07).scale.y = 0.6;
    // 缸口波浪邊
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.012, 6, 28), glass(0xe4f4fc, 0.5));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.95;
    g.add(rim);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), glass(0xe4f4fc, 0.45));
      b.position.set(Math.cos(a) * 0.235, 0.96, Math.sin(a) * 0.235);
      b.scale.set(1, 0.6, 1);
      g.add(b);
    }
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
    const wood = mat(0x8a6a48);
    box(0.22, 0.02, 0.1, wood, 0, 0.01, 0);
    cyl(0.01, 0.01, 0.4, wood, -0.08, 0.2, 0, 6);
    box(0.14, 0.015, 0.015, wood, -0.02, 0.4, 0);
    const ball = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), new THREE.MeshStandardMaterial({ color: 0x7fd0ff, roughness: 0.15, transparent: true, opacity: 0.92 }));
    ball.add(body);
    for (const r of [0.0, 0.6]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 6, 20), new THREE.MeshStandardMaterial({ color: 0xff8ab0 }));
      band.rotation.set(Math.PI / 2 + r, r, 0);
      ball.add(band);
    }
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
    const glassM = glass(0x9fd8f0, 0.55);
    cyl(0.05, 0.05, 0.16, glassM, 0, 0.08, 0, 14);
    cyl(0.028, 0.05, 0.06, glassM, 0, 0.19, 0, 14);
    cyl(0.026, 0.026, 0.05, glassM, 0, 0.245, 0, 12);
    ball(0.02, mat(0xd8f4ff, { roughness: 0.05 }), 0, 0.205, 0);
    cyl(0.03, 0.03, 0.015, mat(0x3a8ad0), 0, 0.275, 0, 12);
    cyl(0.051, 0.051, 0.05, mat(0xff6a8a), 0, 0.07, 0, 14);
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
    const bamboo = mat(0x9aa85a);
    cyl(0.04, 0.05, 0.02, mat(0x6a4a32), 0, 0.01, 0, 10);
    cyl(0.009, 0.009, 0.5, bamboo, 0, 0.25, 0, 6);
    const arm = cyl(0.007, 0.007, 0.2, bamboo, 0.08, 0.5, 0, 6);
    arm.rotation.z = Math.PI / 2 - 0.2;
    cyl(0.002, 0.002, 0.06, mat(0x2a1a10), 0.17, 0.48, 0, 4);
    const lampM = new THREE.MeshBasicMaterial({ color: 0xc8502a });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), lampM);
    body.scale.set(1.5, 1, 0.9);
    body.position.set(0.17, 0.4, 0);
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 4), lampM);
    tail.rotation.z = Math.PI / 2;
    tail.scale.z = 0.3;
    tail.position.set(0.07, 0.4, 0);
    g.add(tail);
    for (const z of [-0.05, 0.05]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), mat(0x2a2222));
      e.position.set(0.24, 0.415, z);
      g.add(e);
    }
    let last = null;
    let check = 0;
    g.userData.tick = (dt) => {
      check -= dt;
      if (check > 0) return;
      check = 30;
      const on = isNight();
      if (on === last) return;
      last = on;
      lampM.color.setHex(on ? 0xffa060 : 0xc8502a);
    };
    return true;
  }
  if (id === 'enn_foxdoll') {
    // 🦊 小狐狸公仔：橘色、白嘴邊、坐著、尾巴捲到旁邊（原創）
    const or = mat(0xf2a24a, { roughness: 0.6 });
    const wh = mat(0xf6f3ec);
    ball(0.075, or, 0, 0.075, 0, 1, 0.9, 0.95);
    ball(0.06, or, 0, 0.18, 0.01);
    ball(0.028, wh, 0, 0.165, 0.055, 1.2, 0.8, 1);
    ball(0.008, mat(0x2a2222), 0, 0.172, 0.08);
    for (const s2 of [-1, 1]) {
      cone(0.022, 0.05, or, s2 * 0.035, 0.24, 0.0, 4).rotation.z = -s2 * 0.3;
      ball(0.007, mat(0x2a2222), s2 * 0.022, 0.19, 0.055);
      ball(0.022, wh, s2 * 0.035, 0.02, 0.06, 1, 0.7, 1.2);
    }
    const tail = ball(0.04, or, 0.08, 0.06, -0.04, 1.6, 0.8, 0.8);
    tail.rotation.y = 0.8;
    ball(0.02, wh, 0.13, 0.07, -0.08);
    return true;
  }
  if (id === 'enn_pinwheel') {
    // 🎐 寶特瓶風車：木棒上一個 4 片彩色葉片的風車（寶特瓶剪的，半透明），一直慢慢轉
    cyl(0.07, 0.08, 0.04, mat(0x6a4a32), 0, 0.02, 0, 10);
    cyl(0.012, 0.012, 0.62, mat(0x8a6a48), 0, 0.33, 0, 6);
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.62, 0.03);
    const cols = [0xff6a8a, 0x7fd0ff, 0xffd34a, 0xa0e070];
    for (let k = 0; k < 4; k++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), new THREE.MeshStandardMaterial({ color: cols[k], transparent: true, opacity: 0.85, roughness: 0.2, side: THREE.DoubleSide }));
      blade.scale.z = 0.15;
      blade.position.set(Math.cos((k * Math.PI) / 2) * 0.08, Math.sin((k * Math.PI) / 2) * 0.08, 0);
      blade.rotation.z = (k * Math.PI) / 2 - Math.PI / 2 + 0.5;
      wheel.add(blade);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0xf6f3ec));
    wheel.add(cap);
    g.add(wheel);
    g.userData.tick = (dt) => (wheel.rotation.z -= dt * 1.6);
    return true;
  }
  if (id === 'enn_canlamps') {
    // 🥫 鋁罐燈籠串：兩根小木柱中間拉一條線，掛 4 個鋁罐做的小燈籠（晚上會亮）
    const wood = mat(0x6d4a2e);
    for (const x of [-0.42, 0.42]) {
      cyl(0.05, 0.06, 0.03, wood, x, 0.015, 0, 8);
      cyl(0.015, 0.015, 0.9, wood, x, 0.45, 0, 6);
    }
    const lit = new THREE.MeshBasicMaterial({ color: 0x8a7a5a });
    const cans = [];
    for (let k = 0; k < 4; k++) {
      const x = -0.3 + k * 0.2;
      const sag = Math.sin(((k + 0.5) / 4) * Math.PI) * 0.06;
      cyl(0.003, 0.003, 0.08, mat(0xd8f0ff), x, 0.86 - sag, 0, 4);
      cyl(0.045, 0.045, 0.1, mat(0xc8c8d0, { metalness: 0.6, roughness: 0.3 }), x, 0.77 - sag, 0, 12);
      const glowBand = cyl(0.047, 0.047, 0.04, lit, x, 0.77 - sag, 0, 12); // 罐子上挖的洞透出來的光
      cans.push(glowBand);
    }
    for (let k = 0; k < 4; k++) {
      const x0 = -0.42 + k * 0.21;
      const seg = cyl(0.003, 0.003, 0.21, mat(0xd8f0ff), x0 + 0.105, 0.88 - Math.sin(((k + 0.5) / 4) * Math.PI) * 0.06, 0, 4);
      seg.rotation.z = Math.PI / 2;
    }
    let last = null;
    let check = 0;
    g.userData.tick = (dt) => {
      check -= dt;
      if (check > 0) return;
      check = 30;
      const on = isNight();
      if (on === last) return;
      last = on;
      lit.color.setHex(on ? 0xffd27a : 0x8a7a5a);
    };
    return true;
  }
  if (id === 'enn_tirepond') {
    // 🛞 輪胎金魚盆：舊輪胎圍一圈、裡面裝水，兩條小金魚在游
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 24), mat(0x2a2a2a));
    tire.rotation.x = Math.PI / 2;
    tire.position.y = 0.1;
    g.add(tire);
    cyl(0.3, 0.3, 0.03, mat(0x5a4a3a), 0, 0.02, 0, 20);
    const water = cyl(0.29, 0.29, 0.02, glass(0x3a90d0, 0.55), 0, 0.15, 0, 20);
    water.renderOrder = 3;
    for (const [x, z, hh] of [[-0.16, -0.1, 0.12], [0.14, 0.12, 0.09]]) cone(0.016, hh, mat(0x3b8a4a), x, 0.1 + hh / 2, z, 5);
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
    const wood = mat(0x6d4a2e);
    cyl(0.1, 0.12, 0.03, wood, 0, 0.015, 0, 10); // 底座
    cyl(0.018, 0.022, 0.92, wood, 0, 0.46, 0, 6); // 細木柱
    box(0.18, 0.02, 0.02, wood, 0.08, 0.91, 0); // 小橫桿
    const lampMat = new THREE.MeshBasicMaterial({ map: lampMap(), color: 0x8a3a30 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), lampMat);
    lamp.scale.y = 1.3;
    lamp.position.set(0.15, 0.78, 0);
    g.add(lamp);
    for (const y of [0.88, 0.68]) cyl(0.048, 0.048, 0.018, mat(0x1e1e1e), 0.15, y, 0, 10);
    cyl(0.003, 0.003, 0.06, mat(0x2a1a10), 0.15, 0.62, 0, 4);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.05), new THREE.MeshBasicMaterial({ map: tagMap(CATALOG_BY_ID[id]?.ennTag ?? ''), side: THREE.DoubleSide }));
    tag.position.set(0.15, 0.565, 0);
    g.add(tag);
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
          lampMat.color.setHex(on ? 0xffb0a0 : 0x8a3a30);
          glow.visible = on;
        }
      }
      if (last) glow.material.opacity = 0.85 + Math.sin(time * 3.1) * 0.1;
    };
    return true;
  }
  return false;
}
