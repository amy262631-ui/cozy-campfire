import * as THREE from 'three';
import { ROUND_CX, ROUND_CHAIRS } from './furnitureCatalog.js';

/**
 * 🧧 2027/1 農曆新年＆正月包（作者規劃在交接紀錄「每月固定排程池」；12/11 開始做）
 *   🎫 月票限定（PASS_MONTH_FURN['2027-01']）
 *     ny_kadomatsu   迷你門松擺飾：三根斜切竹子＋松枝、梅花，草繩綁的竹編盆
 *     ny_kagami      雙層鏡餅小燈：木台上兩層白年糕＋橘子，會發光（燈類，按 E 開關）
 *     ny_rack        福氣春聯燈籠架：木架掛「福」字斗方、兩顆小燈籠、一串金鈴；按 E 搖一搖、鈴響、灑金箔（userData.shake）
 *     ny_roundtable  團圓紅木大圓桌（兩格寬）：附 6 張圓凳、6 份料理（dine）、中間轉盤一直慢慢轉
 *   🏮 一般新年家具（1/1～2/20 季節限定，season: 'cny'）
 *     ny_lantern     大紅喜氣燈籠（燈類）　ny_kumquat 大吉大利金桔盆栽（植物）　ny_ingot 招財元寶抱枕堆（可以坐）
 *     （🧨 喜氣門框春聯組是門口擺設，在 rooms/yardModels.js）
 * 規則（規範 11）：會動的零件一開始就建好，每幀只改角度、位置，不 new。
 */
export const NY27_IDS = ['ny_kadomatsu', 'ny_kagami', 'ny_rack', 'ny_roundtable', 'ny_lantern', 'ny_kumquat', 'ny_ingot'];

const RED = 0xc8302a;
const GOLD = 0xe8c25a;

/** 寫字的小牌子（每件自己一張，收起來跟著家具一起釋放） */
export function nyText(text, { w, h, bg = '#c8302a', fg = '#ffd84a', font = 'bold 64px serif', vertical = false, diamond = false }) {
  const c = document.createElement('canvas');
  c.width = vertical ? 64 : Math.max(128, [...text].length * 60); // 橫的照字數加寬（橫批四個字）
  c.height = Math.round((c.width * h) / w);
  const x = c.getContext('2d');
  x.fillStyle = bg;
  if (diamond) {
    x.translate(c.width / 2, c.height / 2);
    x.rotate(Math.PI / 4);
    x.fillRect(-c.width * 0.35, -c.height * 0.35, c.width * 0.7, c.height * 0.7);
    x.rotate(-Math.PI / 4);
    x.translate(-c.width / 2, -c.height / 2);
  } else x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (vertical) {
    const chars = [...text];
    const step = c.height / (chars.length + 0.4);
    chars.forEach((ch, i) => x.fillText(ch, c.width / 2, step * (i + 0.7)));
  } else x.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: diamond }));
  m.userData.own = true; // 營地門口擺設拆掉時要釋放貼圖（campgroundRoom disposeGroup）
  return m;
}


export function buildNY27(id, g, h) {
  const { box, cyl, ball, add, mat, cone, torus } = h;
  switch (id) {
    case 'ny_kadomatsu': {
      // 🎍 迷你門松：竹編圓盆＋草繩，三根高低不同、頂端斜切的竹子，旁邊松枝、紅白梅花
      const weave = mat(0xc8a060);
      cyl(0.13, 0.11, 0.14, weave, 0, 0.07, 0, 18);
      for (const y of [0.04, 0.1]) cyl(0.134, 0.134, 0.015, mat(0x9a7a40), 0, y, 0, 18);
      torus(0.135, 0.012, mat(0xe8d8a0), 0, 0.125, 0).rotation.x = Math.PI / 2; // 草繩
      const bamboo = mat(0x5aa04a);
      for (const [x, z, hh] of [[0, -0.03, 0.42], [-0.05, 0.03, 0.34], [0.05, 0.03, 0.28]]) {
        const b = cyl(0.026, 0.026, hh, bamboo, x, 0.12 + hh / 2, z, 10);
        b.userData.bamboo = true;
        const cut = cyl(0.026, 0.026, 0.001, mat(0xe8f0c0), x, 0.12 + hh + 0.002, z, 10); // 斜切的切口
        cut.rotation.z = 0.7;
        for (const ny of [0.33, 0.66]) cyl(0.029, 0.029, 0.01, mat(0x4a8a3a), x, 0.12 + hh * ny, z, 10); // 竹節
      }
      const pine = mat(0x2f6a3a);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        cone(0.04, 0.1, pine, Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.09, 6).rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      }
      for (const [x, y, z, c] of [[0.09, 0.24, 0.06, 0xf2a0b0], [-0.08, 0.22, 0.08, 0xffffff], [0.1, 0.2, -0.05, 0xe0405a], [-0.1, 0.25, -0.04, 0xf2a0b0]]) ball(0.018, mat(c), x, y, z);
      break;
    }
    case 'ny_kagami': {
      // 🍊 雙層鏡餅小燈：紅邊木台（三方）＋白紙，兩層白年糕、上面一顆橘子和葉子；年糕裡面亮著暖光
      const wood = mat(0xd8b070);
      box(0.26, 0.08, 0.26, wood, 0, 0.04);
      box(0.27, 0.015, 0.27, mat(RED), 0, 0.085);
      const paper = box(0.2, 0.004, 0.2, mat(0xffffff), 0, 0.094);
      paper.rotation.y = Math.PI / 4;
      const glow = { emissive: 0xffd8a0, emissiveIntensity: 0.55, roughness: 0.6 };
      ball(0.1, mat(0xfaf6ee, glow), 0, 0.13, 0, 1, 0.45, 1);
      ball(0.075, mat(0xfaf6ee, glow), 0, 0.185, 0, 1, 0.5, 1);
      ball(0.04, mat(0xf29a2a, { emissive: 0xf08020, emissiveIntensity: 0.35 }), 0, 0.235, 0);
      const leaf = ball(0.02, mat(0x3a8a3a), 0.02, 0.27, 0, 1.6, 0.3, 0.8);
      leaf.rotation.z = -0.5;
      break;
    }
    case 'ny_rack': {
      // 🧧 福氣春聯燈籠架：兩根紅柱＋橫樑，中間吊一張菱形「福」，兩邊各一顆小紅燈籠，下面一串金鈴鐺
      const post = mat(0x8a2a22);
      for (const x of [-0.3, 0.3]) {
        box(0.04, 0.9, 0.04, post, x, 0.45);
        box(0.12, 0.04, 0.12, mat(0x5a1a14), x, 0.02);
      }
      box(0.72, 0.05, 0.05, post, 0, 0.9);
      for (const x of [-0.34, 0.34]) box(0.06, 0.06, 0.06, mat(GOLD, { metalness: 0.5 }), x, 0.9);
      const swing = new THREE.Group(); // 按 E 會晃的部分（從橫樑吊下來）
      swing.position.set(0, 0.88, 0);
      g.add(swing);
      const fu = nyText('福', { w: 0.24, h: 0.24, font: 'bold 70px serif', diamond: true, bg: '#d2392f' });
      fu.position.set(0, -0.22, 0.01);
      swing.add(fu);
      const fuBack = fu.clone();
      fuBack.rotation.y = Math.PI;
      fuBack.position.z = -0.01;
      swing.add(fuBack);
      const lamps = [];
      for (const x of [-0.2, 0.2]) {
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 4), mat(0x2a1a12));
        str.position.set(x, -0.04, 0);
        swing.add(str);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(0xe0402a, { emissive: 0xff5a3a, emissiveIntensity: 0.5 }));
        l.scale.y = 0.85;
        l.position.set(x, -0.14, 0);
        swing.add(l);
        lamps.push(l);
        for (const dy of [-0.07, 0.065]) {
          const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.015, 10), mat(GOLD));
          cp.position.set(x, -0.14 + dy, 0);
          swing.add(cp);
        }
        const tz = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 6), mat(GOLD));
        tz.rotation.x = Math.PI;
        tz.position.set(x, -0.25, 0);
        swing.add(tz);
      }
      // 一串金鈴鐺（福字下面）
      const bells = [];
      for (let k = 0; k < 3; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mat(GOLD, { metalness: 0.6, roughness: 0.25 }));
        b.position.set(0, -0.4 - k * 0.055, 0.01);
        swing.add(b);
        bells.push(b);
      }
      // 金箔（建好藏著）
      const leaf = [];
      const lm = mat(0xffd84a, { metalness: 0.6, roughness: 0.3, emissive: 0x7a5a10, emissiveIntensity: 0.4 });
      for (let k = 0; k < 12; k++) {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.025), lm);
        s.visible = false;
        g.add(s);
        leaf.push({ s, x: (Math.random() - 0.5) * 0.6, z: (Math.random() - 0.5) * 0.3, v: 0.4 + Math.random() * 0.4, ph: Math.random() * 6 });
      }
      let t = 9;
      g.userData.shake = () => (t = 0);
      g.userData.tick = (dt, time) => {
        if (t > 2.2) {
          swing.rotation.z = Math.sin(time * 1.1) * 0.015; // 平常輕輕晃
          return;
        }
        t += dt;
        swing.rotation.z = Math.sin(t * 9) * 0.18 * Math.max(0, 1 - t / 1.4);
        for (const b of bells) b.position.x = Math.sin(t * 22 + b.position.y * 40) * 0.01 * Math.max(0, 1 - t / 1.2);
        for (const p of leaf) {
          p.s.visible = t < 2.2;
          p.s.position.set(p.x + Math.sin(t * 3 + p.ph) * 0.05, 1.0 - t * p.v * 0.5, p.z);
          p.s.rotation.set(t * 4 + p.ph, t * 3, 0);
        }
        if (t > 2.2) for (const p of leaf) p.s.visible = false;
      };
      break;
    }
    case 'ny_roundtable': {
      // 🍲 團圓紅木大圓桌（兩格寬）：紅木圓桌面、金邊、中間玻璃轉盤（上面一壺茶、兩個醬料瓶，一直慢慢轉），6 張圓凳
      const cx = ROUND_CX;
      const wood = mat(0x7a2a1e);
      cyl(0.42, 0.42, 0.045, wood, cx, 0.42, 0, 32).userData.tableTop = true;
      cyl(0.425, 0.425, 0.012, mat(GOLD, { metalness: 0.5, roughness: 0.3 }), cx, 0.44, 0, 32);
      cyl(0.06, 0.08, 0.38, wood, cx, 0.2, 0, 12);
      cyl(0.22, 0.25, 0.03, wood, cx, 0.015, 0, 16);
      const lazy = new THREE.Group();
      lazy.position.set(cx, 0.452, 0);
      g.add(lazy);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 28), mat(0xd8e8e0, { transparent: true, opacity: 0.65, roughness: 0.1 }));
      lazy.add(disc);
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mat(0xfaf6ee));
      pot.scale.y = 0.85;
      pot.position.set(0.07, 0.04, 0);
      lazy.add(pot);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.05, 6), mat(0xfaf6ee));
      spout.position.set(0.12, 0.05, 0);
      spout.rotation.z = -0.9;
      lazy.add(spout);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(RED));
      lid.position.set(0.07, 0.08, 0);
      lazy.add(lid);
      for (const [x, z, c] of [[-0.08, 0.05, 0x3a2418], [-0.08, -0.05, 0xc84a2a]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.07, 10), mat(c));
        b.position.set(x, 0.035, z);
        lazy.add(b);
      }
      // 6 張紅木圓凳（座位在 furnitureCatalog 的 chairs；面向桌子中心）
      const stoolTop = mat(0x8a3424);
      for (const [x, z] of ROUND_CHAIRS) {
        cyl(0.13, 0.12, 0.04, stoolTop, x, 0.24, z, 16);
        cyl(0.11, 0.11, 0.012, mat(0xe8c25a, { metalness: 0.4 }), x, 0.262, z, 16);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const leg = cyl(0.014, 0.018, 0.24, mat(0x5a1a14), x + Math.cos(a) * 0.08, 0.11, z + Math.sin(a) * 0.08, 6);
          leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
        }
      }
      g.userData.tick = (dt) => {
        lazy.rotation.y += dt * 0.25;
      };
      break;
    }
    case 'ny_lantern': {
      // 🏮 大紅喜氣燈籠：黑木落地架上吊一顆大紅燈籠，上下金蓋、金色穗子，中間寫「福」，裡面亮著
      const wood = mat(0x2a1a12);
      box(0.34, 0.03, 0.3, wood, 0, 0.015);
      box(0.04, 1.05, 0.04, wood, -0.14, 0.53);
      box(0.3, 0.035, 0.035, wood, 0.01, 1.04);
      const l = new THREE.Group();
      l.position.set(0.06, 0.72, 0);
      g.add(l);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), mat(0xd8302a, { emissive: 0xff4a2a, emissiveIntensity: 0.55, roughness: 0.5 }));
      body.scale.set(1.15, 0.95, 1.15);
      l.add(body);
      for (let k = 0; k < 8; k++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.171, 0.004, 4, 24, Math.PI), mat(0x8a1a14));
        rib.rotation.set(0, (k / 8) * Math.PI, Math.PI / 2);
        rib.scale.set(0.95, 1.15, 1.15);
        l.add(rib);
      }
      for (const y of [-0.16, 0.16]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 14), mat(GOLD, { metalness: 0.5 }));
        cap.position.y = y;
        l.add(cap);
      }
      const fu = nyText('福', { w: 0.13, h: 0.13, bg: '#d8302a', fg: '#ffe27a', font: 'bold 96px serif' });
      fu.position.set(0, 0, 0.196);
      l.add(fu);
      for (let k = 0; k < 6; k++) {
        const tz = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.14, 4), mat(GOLD));
        tz.position.set((k - 2.5) * 0.012, -0.26, 0);
        l.add(tz);
      }
      cyl(0.004, 0.004, 0.13, mat(0x2a1a12), 0.06, 0.96, 0, 4);
      g.userData.tick = (dt, time) => {
        l.rotation.z = Math.sin(time * 1.2) * 0.04;
      };
      break;
    }
    case 'ny_kumquat': {
      // 🍊 大吉大利金桔盆栽：紅色瓷盆（金色「吉」），圓圓的綠葉樹冠上掛滿小金桔，還吊著兩個小紅包
      cyl(0.17, 0.13, 0.2, mat(0xc8302a, { roughness: 0.35 }), 0, 0.1, 0, 18);
      cyl(0.175, 0.175, 0.02, mat(GOLD, { metalness: 0.5 }), 0, 0.2, 0, 18);
      const ji = nyText('吉', { w: 0.13, h: 0.13, bg: '#c8302a', fg: '#ffd84a', font: 'bold 110px serif' });
      ji.position.set(0, 0.1, 0.156);
      ji.rotation.x = 0.2; // 盆子上寬下窄，字往上仰一點貼著盆面
      g.add(ji);
      cyl(0.16, 0.16, 0.012, mat(0x5a3a22), 0, 0.2, 0, 16);
      cyl(0.02, 0.025, 0.22, mat(0x6a4a2a), 0, 0.3, 0, 6);
      const leaf = mat(0x2f7a3a);
      for (const [x, y, z, r] of [[0, 0.52, 0, 0.17], [-0.1, 0.47, 0.05, 0.11], [0.1, 0.46, -0.04, 0.11], [0.03, 0.6, 0.03, 0.1]]) ball(r, leaf, x, y, z);
      const fruit = mat(0xf59a1a, { roughness: 0.45 });
      for (let k = 0; k < 16; k++) {
        const a = k * 2.4;
        const y = 0.42 + ((k * 37) % 23) / 100;
        const r = Math.sqrt(Math.max(0, 0.19 ** 2 - (y - 0.52) ** 2)) + 0.03; // 掛在葉子外面才看得到
        ball(0.026, fruit, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      for (const [x, z] of [[0.12, 0.08], [-0.11, -0.06]]) {
        box(0.035, 0.05, 0.006, mat(0xd8302a), x, 0.4, z);
        box(0.015, 0.012, 0.007, mat(GOLD), x, 0.41, z + 0.001);
      }
      break;
    }
    case 'ny_ingot': {
      // 🧧 招財元寶抱枕堆：紅色大坐墊上，疊著兩顆金元寶抱枕、一顆紅色「福」圓抱枕（可以坐）
      ball(0.26, mat(0xc8302a), 0, 0.07, 0, 1, 0.3, 1);
      torus(0.24, 0.02, mat(GOLD), 0, 0.08, 0).rotation.x = Math.PI / 2;
      const gold = mat(0xf2c14e, { metalness: 0.35, roughness: 0.4 });
      for (const [x, z, ry] of [[-0.12, -0.12, 0.3], [0.13, -0.1, -0.4]]) {
        const ig = new THREE.Group();
        ig.position.set(x, 0.16, z);
        ig.rotation.y = ry;
        g.add(ig);
        const base = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), gold);
        base.scale.set(1.5, 0.55, 0.9);
        ig.add(base);
        const hump = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), gold);
        hump.position.y = 0.05;
        ig.add(hump);
        for (const sx of [-1, 1]) {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), gold);
          tip.position.set(sx * 0.12, 0.04, 0);
          tip.scale.set(1, 1.2, 0.9);
          ig.add(tip);
        }
      }
      const pil = ball(0.11, mat(0xe0402a), 0, 0.2, 0.1, 1, 1, 0.5);
      pil.rotation.x = -0.4;
      const fu = nyText('福', { w: 0.1, h: 0.1, bg: '#e0402a', fg: '#ffd84a', font: 'bold 96px serif' });
      fu.position.set(0, 0.215, 0.158);
      fu.rotation.x = -0.4;
      g.add(fu);
      break;
    }
    default:
      return false;
  }
  void add;
  return true;
}
