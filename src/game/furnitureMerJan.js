import * as THREE from 'three';

/**
 * 🐻 招財熊老闆系列（作者 12/11 定案：1 月熊老闆「本週新貨」，1/1、1/8、1/15、1/22 各上 1 件；收齊 4 件送金燈籠）
 *   mer_lucky    招財熊老闆：坐著舉手招財、胸前金鈴鐺、抱著金元寶；按 E 手招兩下（userData.beckon）
 *   mer_fuku     熊老闆的福袋小攤：小木攤＋一堆紅金福袋＋「福」小布旗；按 E 一個福袋跳一下、冒金色亮片（userData.pop）
 *   mer_mochi    熊掌年糕蒸籠：兩層竹蒸籠、蓋子半開，熊掌形年糕，一直冒蒸氣
 *   mer_kuji     熊老闆的開運籤筒：竹籤筒＋「開運」木牌；按 E 搖一搖（userData.shake），前端跳運勢
 *   mer_lantern  招財熊老闆金燈籠（收齊 4 件的隱藏獎勵）：熊臉金燈籠，會發光（燈類，按 E 開關）
 * 規則（規範 11）：動畫的東西一開始就建好，每幀只改位置、角度，不 new。
 * buildMerJan(id, g, h)：是這裡的家具就建好回傳 true；h＝furniture.js 的小工具（box、cyl、ball、add、mat、cone、torus）
 */
export const MER_JAN_IDS = ['mer_lucky', 'mer_fuku', 'mer_mochi', 'mer_kuji', 'mer_lantern'];

const BEAR = 0xa8784a;
const CREAM = 0xf0d8b8;
const DARK = 0x2a1a12;
const RED = 0xd2392f;
const GOLD = 0xf2c14e;

/** 一塊寫字的小布／木牌（每件自己一張，收起來時跟著家具一起釋放） */
function textPlane(text, { w, h, bg, fg, font = 'bold 44px sans-serif', round = 10 }) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = Math.round((128 * h) / w);
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.beginPath();
  x.roundRect?.(4, 4, c.width - 8, c.height - 8, round) ?? x.rect(4, 4, c.width - 8, c.height - 8);
  x.fill();
  x.fillStyle = fg;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
}

/** 熊頭（招財熊、金燈籠共用的樣子）：回傳 group，臉朝 +Z */
function bearHead(h, r, furCol = BEAR) {
  const { ball, mat } = h;
  const head = new THREE.Group();
  const fur = mat(furCol);
  const add = (m) => (head.add(m), m);
  const sph = (rad, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    return add(o);
  };
  sph(r, fur, 0, 0, 0, 1.1, 0.95, 1);
  for (const sx of [-1, 1]) {
    sph(r * 0.3, fur, sx * r * 0.8, r * 0.72, -r * 0.05);
    sph(r * 0.17, mat(0xe8b8a0), sx * r * 0.8, r * 0.74, r * 0.08, 1, 1, 0.5);
    sph(r * 0.09, mat(DARK), sx * r * 0.36, r * 0.12, r * 0.9);
    sph(r * 0.14, mat(0xf3a6a0), sx * r * 0.58, -r * 0.12, r * 0.78, 1, 0.7, 0.4); // 腮紅
  }
  sph(r * 0.34, mat(CREAM), 0, -r * 0.2, r * 0.84, 1.1, 0.8, 0.7);
  sph(r * 0.1, mat(DARK), 0, -r * 0.1, r * 1.06);
  void ball;
  return head;
}

export function buildMerJan(id, g, h) {
  const { box, cyl, ball, add, mat, cone, torus } = h;
  switch (id) {
    case 'mer_lucky': {
      // 🐻 招財熊老闆：坐著的胖熊，右手舉起來招財、左手抱金元寶，紅色圍兜＋金鈴鐺，深藍貝雷帽（熊老闆的招牌）
      const fur = mat(BEAR);
      cyl(0.22, 0.24, 0.05, mat(RED), 0, 0.025, 0, 20); // 紅色坐墊
      cyl(0.225, 0.245, 0.012, mat(GOLD, { metalness: 0.5, roughness: 0.3 }), 0, 0.052, 0, 20);
      ball(0.2, fur, 0, 0.24, 0, 1, 0.95, 0.9); // 身體
      ball(0.13, mat(CREAM), 0, 0.22, 0.12, 1, 1.05, 0.5); // 肚子
      for (const sx of [-1, 1]) ball(0.07, fur, sx * 0.11, 0.1, 0.13, 1, 0.7, 1.3); // 腳
      for (const sx of [-1, 1]) ball(0.03, mat(0xe8b8a0), sx * 0.11, 0.1, 0.22, 1, 1, 0.4); // 腳掌肉球
      // 紅色圍兜＋金鈴鐺
      const bib = torus(0.13, 0.025, mat(RED), 0, 0.37, 0.02);
      bib.rotation.x = Math.PI / 2 - 0.2;
      ball(0.04, mat(GOLD, { metalness: 0.6, roughness: 0.25, emissive: 0x6a4400, emissiveIntensity: 0.3 }), 0, 0.33, 0.15);
      box(0.05, 0.006, 0.01, mat(DARK), 0, 0.322, 0.188);
      // 頭＋貝雷帽
      const head = bearHead(h, 0.17);
      head.position.set(0, 0.52, 0.01);
      g.add(head);
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), mat(0x2a3a6a));
      beret.position.set(0.03, 0.66, -0.01);
      beret.scale.set(1.15, 0.35, 1.1);
      beret.rotation.z = -0.2;
      g.add(beret);
      ball(0.018, mat(0x2a3a6a), 0.05, 0.71, -0.01);
      // 左手抱金元寶
      ball(0.06, fur, -0.15, 0.27, 0.13, 1, 1.1, 1);
      const ingot = new THREE.Group();
      ingot.position.set(-0.1, 0.25, 0.19);
      g.add(ingot);
      const gold = mat(GOLD, { metalness: 0.65, roughness: 0.25, emissive: 0x6a4400, emissiveIntensity: 0.25 });
      const ib = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.04, 14), gold);
      ib.scale.set(1.4, 1, 0.8);
      ingot.add(ib);
      const it = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), gold);
      it.position.y = 0.025;
      ingot.add(it);
      // 右手：肩膀當支點，舉起來招財
      const arm = new THREE.Group();
      arm.position.set(0.19, 0.36, 0.06);
      g.add(arm);
      const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 4, 10), fur);
      up.position.set(0.05, 0.1, 0.02);
      up.rotation.z = -0.35;
      arm.add(up);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), fur);
      paw.position.set(0.09, 0.22, 0.04);
      arm.add(paw);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xe8b8a0));
      pad.position.set(0.09, 0.22, 0.095);
      pad.scale.z = 0.4;
      arm.add(pad);
      for (const k of [-1, 0, 1]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat(0xe8b8a0));
        toe.position.set(0.09 + k * 0.025, 0.262 - Math.abs(k) * 0.008, 0.09);
        toe.scale.z = 0.5;
        arm.add(toe);
      }
      // 按 E：手往前招兩下（0.9 秒）
      let t = 9;
      g.userData.beckon = () => (t = 0);
      g.userData.tick = (dt) => {
        if (t > 0.9) {
          arm.rotation.x = 0;
          return;
        }
        t += dt;
        arm.rotation.x = -Math.abs(Math.sin((t / 0.9) * Math.PI * 2)) * 0.7;
      };
      break;
    }
    case 'mer_fuku': {
      // 🧧 熊老闆的福袋小攤：小木攤桌＋後面兩根柱子撐的小屋簷，桌上一堆紅、金色福袋，前面掛「福」布旗
      const wood = mat(0x8a5a36);
      const dark = mat(0x5e3a22);
      box(0.66, 0.05, 0.42, wood, 0, 0.32); // 桌面
      for (const [x, z] of [[-0.29, -0.17], [0.29, -0.17], [-0.29, 0.17], [0.29, 0.17]]) box(0.04, 0.3, 0.04, dark, x, 0.15, z);
      box(0.62, 0.16, 0.02, mat(0xc8463c), 0, 0.22, 0.2); // 前面的紅布
      for (const sx of [-0.3, 0.3]) box(0.035, 0.55, 0.035, dark, sx, 0.62, -0.18);
      const roof = box(0.76, 0.03, 0.3, mat(RED), 0, 0.92, -0.08);
      roof.rotation.x = 0.25;
      for (let k = 0; k < 6; k++) box(0.1, 0.04, 0.02, mat(k % 2 ? 0xfff3e0 : RED), -0.32 + k * 0.128, 0.88, 0.07); // 屋簷下的紅白波浪
      const flag = textPlane('福', { w: 0.18, h: 0.18, bg: '#d2392f', fg: '#ffd84a', font: 'bold 92px serif', round: 6 });
      flag.position.set(0.18, 0.21, 0.212);
      flag.rotation.z = Math.PI / 4;
      g.add(flag);
      // 福袋：圓圓的袋子＋綁起來的袋口＋金色繩子
      const bags = [];
      const spots = [[-0.18, -0.05, 0], [0.02, -0.08, 1], [0.2, -0.03, 2], [-0.1, 0.1, 1], [0.12, 0.1, 0], [-0.04, 0.02, 2]];
      for (const [x, z, k] of spots) {
        const b = new THREE.Group();
        const col = [RED, GOLD, 0xe8584a][k];
        const bag = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(col, k === 1 ? { metalness: 0.3, roughness: 0.4 } : undefined));
        bag.scale.set(1, 0.9, 1);
        bag.position.y = 0.06;
        b.add(bag);
        const neck = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.06, 10), mat(col));
        neck.position.y = 0.14;
        neck.rotation.x = Math.PI;
        b.add(neck);
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 6, 14), mat(k === 1 ? RED : GOLD));
        tie.position.y = 0.12;
        tie.rotation.x = Math.PI / 2;
        b.add(tie);
        b.position.set(x, 0.345 + (z > 0.05 ? 0 : 0.0), z);
        if (z < 0) b.position.y += 0.02;
        g.add(b);
        bags.push(b);
      }
      // 亮片（建好藏著）
      const sparks = [];
      const sm = mat(0xffe27a, { emissive: 0xffc83a, emissiveIntensity: 1 });
      for (let k = 0; k < 10; k++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.014), sm);
        s.visible = false;
        g.add(s);
        sparks.push({ s, a: (k / 10) * Math.PI * 2, v: 0.5 + (k % 3) * 0.2 });
      }
      let t = 9;
      let who = 0;
      g.userData.pop = () => {
        t = 0;
        who = (who + 1) % bags.length;
      };
      g.userData.tick = (dt) => {
        if (t > 1.2) return;
        t += dt;
        const b = bags[who];
        const j = Math.max(0, Math.sin(Math.min(1, t / 0.5) * Math.PI)) * 0.12;
        b.position.y = 0.345 + (b.position.z < 0 ? 0.02 : 0) + j;
        b.rotation.y = t * 8;
        for (const p of sparks) {
          p.s.visible = t < 1.2;
          const r = t * 0.25 * p.v;
          p.s.position.set(b.position.x + Math.cos(p.a) * r, b.position.y + 0.15 + t * 0.3 * p.v - t * t * 0.2, b.position.z + Math.sin(p.a) * r);
          p.s.rotation.y = t * 6;
        }
        if (t > 1.2) {
          b.rotation.y = 0;
          for (const p of sparks) p.s.visible = false;
        }
      };
      break;
    }
    case 'mer_mochi': {
      // 🍡 熊掌年糕蒸籠：兩層竹蒸籠（上層蓋子斜斜打開），裡面 3 塊熊掌形年糕（粉白＋紅豆肉球），一直冒蒸氣
      const bamboo = mat(0xd8b070);
      const band = mat(0xb08848);
      cyl(0.25, 0.25, 0.12, bamboo, 0, 0.06, 0, 24);
      cyl(0.252, 0.252, 0.02, band, 0, 0.02, 0, 24);
      cyl(0.252, 0.252, 0.02, band, 0, 0.11, 0, 24);
      cyl(0.245, 0.245, 0.11, bamboo, 0, 0.175, 0, 24);
      cyl(0.247, 0.247, 0.02, band, 0, 0.225, 0, 24);
      cyl(0.23, 0.23, 0.008, mat(0xf0e6c8), 0, 0.234, 0, 24); // 墊布（上層蒸籠的頂面）
      // 熊掌年糕
      for (const [x, z, a] of [[-0.1, -0.05, 0.3], [0.1, -0.06, -0.4], [0, 0.1, 0.1]]) {
        const p = new THREE.Group();
        p.position.set(x, 0.236, z);
        p.rotation.y = a;
        g.add(p);
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), mat(0xfaf0ea));
        m.scale.set(1, 0.45, 1.05);
        m.position.y = 0.025;
        p.add(m);
        const big = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat(0x8a3a3a));
        big.scale.set(1.2, 0.4, 1);
        big.position.set(0, 0.055, 0.015);
        p.add(big);
        for (const k of [-1, 0, 1]) {
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), mat(0x8a3a3a));
          toe.scale.y = 0.5;
          toe.position.set(k * 0.03, 0.05, -0.035 + Math.abs(k) * 0.008);
          p.add(toe);
        }
      }
      // 蓋子斜斜打開（靠在後面）
      const lid = new THREE.Group();
      lid.position.set(0, 0.23, -0.24);
      lid.rotation.x = -1.95; // 往後掀開靠著，從前面看得到年糕
      g.add(lid);
      const lt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.06, 24), bamboo);
      lt.position.set(0, 0.03, 0.24);
      lid.add(lt);
      const lk = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16, Math.PI), band);
      lk.position.set(0, 0.06, 0.24);
      lid.add(lk);
      // 蒸氣：幾顆半透明白球一直往上飄、變大、變淡（每顆自己的材質才能各自變淡；一共 6 顆）
      const puffs = [];
      for (let k = 0; k < 6; k++) {
        const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), pm);
        s.castShadow = false;
        s.userData.noShadow = true;
        g.add(s);
        puffs.push({ s, pm, ph: k / 6, x: (k % 3 - 1) * 0.07, z: (k % 2 ? 0.05 : -0.04) });
      }
      g.userData.tick = (dt, time) => {
        for (const p of puffs) {
          const u = (time * 0.35 + p.ph) % 1;
          p.s.position.set(p.x + Math.sin(time + p.ph * 6) * 0.03, 0.28 + u * 0.45, p.z);
          p.s.scale.setScalar(0.6 + u * 1.2);
          p.pm.opacity = 0.35 * (1 - u) * Math.min(1, u * 5);
        }
      };
      break;
    }
    case 'mer_kuji': {
      // 🎋 熊老闆的開運籤筒：小木台上一個竹籤筒（插著籤），旁邊立一塊「開運」木牌，牌子上一顆小熊臉
      const wood = mat(0x8a5a36);
      box(0.42, 0.04, 0.3, wood, 0, 0.02);
      const tube = new THREE.Group();
      tube.position.set(-0.07, 0.04, 0.02);
      g.add(tube);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.3, 18), mat(0xc9a25a));
      body.position.y = 0.15;
      tube.add(body);
      for (const y of [0.05, 0.25]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.025, 18), mat(RED));
        r.position.y = y;
        tube.add(r);
      }
      const lbl = textPlane('籤', { w: 0.08, h: 0.1, bg: '#fff3e0', fg: '#c8302a', font: 'bold 80px serif', round: 4 });
      lbl.position.set(0, 0.15, 0.081);
      tube.add(lbl);
      const stickM = mat(0xe8d0a0);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.004), stickM);
        s.position.set(Math.cos(a) * 0.035, 0.33 + (k % 3) * 0.015, Math.sin(a) * 0.035);
        s.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15);
        tube.add(s);
      }
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.03, 0.006), mat(RED));
      tip.position.set(0.035, 0.43, 0);
      tube.add(tip);
      // 「開運」木牌
      for (const x of [0.07, 0.19]) box(0.02, 0.36, 0.02, mat(0x5e3a22), x, 0.22, -0.04);
      const sign = textPlane('開運', { w: 0.2, h: 0.12, bg: '#7a4a28', fg: '#ffd84a', font: 'bold 52px serif', round: 8 });
      sign.position.set(0.13, 0.3, -0.025);
      g.add(sign);
      const head = bearHead(h, 0.035);
      head.position.set(0.13, 0.4, -0.02);
      g.add(head);
      // 按 E：籤筒搖一搖（0.8 秒），最後一支紅頭籤跳出來一點
      let t = 9;
      g.userData.shake = () => (t = 0);
      g.userData.tick = (dt) => {
        if (t > 0.8) {
          tube.rotation.z = 0;
          tip.position.y = 0.43;
          return;
        }
        t += dt;
        tube.rotation.z = Math.sin(t * 30) * 0.12 * (1 - t / 0.8);
        tip.position.y = 0.43 + Math.min(1, t / 0.6) * 0.04;
      };
      break;
    }
    case 'mer_lantern': {
      // 🏮 招財熊老闆金燈籠（收齊 4 件的獎勵）：木架上吊一顆熊臉形狀的金燈籠，裡面亮亮的，下面紅流蘇
      const wood = mat(0x5e3a22);
      box(0.3, 0.03, 0.24, wood, 0, 0.015);
      box(0.03, 0.78, 0.03, wood, -0.12, 0.4);
      box(0.24, 0.03, 0.03, wood, 0, 0.78);
      cyl(0.004, 0.004, 0.08, mat(DARK), 0.04, 0.74, 0, 4);
      const glow = { emissive: 0xffb83a, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.2 };
      const lan = new THREE.Group();
      lan.position.set(0.04, 0.52, 0);
      g.add(lan);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), mat(0xf2b63a, glow));
      body.scale.set(1.12, 0.95, 1);
      lan.add(body);
      for (const y of [-0.12, 0.12]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 14), mat(RED));
        cap.position.y = y;
        lan.add(cap);
      }
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mat(0xf2b63a, glow));
        ear.position.set(sx * 0.11, 0.1, 0);
        lan.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat(DARK));
        eye.position.set(sx * 0.045, 0.02, 0.122);
        lan.add(eye);
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(0xff8a7a, { emissive: 0xff6a5a, emissiveIntensity: 0.4 }));
        blush.position.set(sx * 0.075, -0.02, 0.108);
        blush.scale.z = 0.4;
        lan.add(blush);
      }
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), mat(0xfff0c8, { emissive: 0xffd88a, emissiveIntensity: 0.6 }));
      snout.position.set(0, -0.025, 0.12);
      snout.scale.set(1.2, 0.85, 0.6);
      lan.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mat(DARK));
      nose.position.set(0, -0.015, 0.142);
      lan.add(nose);
      for (let k = 0; k < 5; k++) {
        const tz = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.003, 0.1, 4), mat(RED));
        tz.position.set((k - 2) * 0.008, -0.19, 0);
        lan.add(tz);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat(GOLD, { metalness: 0.5 }));
      knot.position.y = -0.14;
      lan.add(knot);
      // 輕輕晃
      g.userData.tick = (dt, time) => {
        lan.rotation.z = Math.sin(time * 1.3) * 0.05;
      };
      break;
    }
    default:
      return false;
  }
  void add;
  void cone;
  return true;
}
