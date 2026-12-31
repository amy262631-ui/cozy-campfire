/**
 * 👨‍🍳 2027/1 營地廚師套裝（作者 12/15）：廚師帽、廚師服、圍裙；🧥 羽絨背心（1/7 冬天）
 * 身體：半徑 0.34、中心 y 0.36、縮放 1.02／0.88；前面是 +z。
 */
import * as THREE from 'three';

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** 🧥 羽絨背心：一節一節橫的縫線，每節上亮下暗（看起來鼓鼓的） */
export function downPattern(g2, c1, c2) {
  const H = 256;
  const step = 30;
  for (let y = 0; y < H; y += step) {
    const gr = g2.createLinearGradient(0, y, 0, y + step);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    g2.fillStyle = gr;
    g2.fillRect(0, y, 512, step);
    g2.fillStyle = hex(c2);
    g2.fillRect(0, y + step - 2, 512, 2);
  }
}

/** 🥼 廚師服：白布上淡淡的布紋 */
export function chefPattern(g2) {
  for (let i = 0; i < 500; i++) {
    g2.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.03})`;
    g2.fillRect(Math.random() * 512, Math.random() * 256, 3, 1);
  }
}

/** 🥼 廚師外套：立領、雙排黑扣（兩排各 3 顆）、紅色小領巾、左胸口袋插一支溫度計 */
export function addChefTrim(add, sphere, mat, o, cz) {
  const btn = mat(o.btn ?? 0x1c1c1c);
  for (const x of [-0.065, 0.065]) for (const yy of [0.44, 0.33, 0.22]) sphere(0.017, btn, x, yy, cz(yy) + 0.004, 1, 1, 0.5);
  const white = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(0.17, 0.2, 0.08, 28, 1, true), white, 0, 0.6, 0.01).scale.set(1.05, 1, 1.05); // 立領
  const sc = mat(o.c2);
  const knot = add(new THREE.ConeGeometry(0.045, 0.07, 4), sc, 0, 0.54, cz(0.54) + 0.02);
  knot.rotation.x = Math.PI;
  sphere(0.025, sc, 0, 0.575, cz(0.575) + 0.012, 1.3, 1, 0.6);
  const px = 0.16;
  const pz = cz(0.45) * 0.93;
  const pk = add(new THREE.BoxGeometry(0.08, 0.05, 0.012), mat(0xeeeae2), px, 0.45, pz);
  pk.rotation.y = 0.45;
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), mat(0x9aa2ac), px + 0.012, 0.49, pz - 0.004); // 溫度計
  sphere(0.014, mat(0xd8453c), px + 0.012, 0.535, pz - 0.004);
}

/** 👨‍🍳 廚師外套的袖子：套在手上（手是一顆小圓球，半徑 0.08）；露出一點點手掌，袖口反摺一圈 */
export function buildSleeve(o) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide });
  const sl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, 2.05), m);
  sl.castShadow = true;
  g.add(sl);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.081, 0.014, 6, 20), m);
  cuff.position.y = 0.09 * Math.cos(2.05);
  cuff.rotation.x = Math.PI / 2;
  g.add(cuff);
  return g;
}

/** 🎀 12/24 泡泡短袖（愛心魔法洋裝、女僕洋裝）：套在手的上半截，袖口貼著手、手從袖口露出來；frill＝肩膀上一排白荷葉 */
export function buildPuff(o, frill) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.8 });
  const w = new THREE.MeshStandardMaterial({ color: o.c2, roughness: 0.85 });
  const sl = new THREE.Mesh(new THREE.SphereGeometry(0.108, 18, 12), m);
  sl.position.y = 0.078;
  sl.scale.y = 0.76;
  sl.castShadow = true;
  g.add(sl);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 7, 22), w);
  cuff.position.y = 0.012;
  cuff.rotation.x = Math.PI / 2;
  g.add(cuff);
  if (frill) {
    const geo = new THREE.SphereGeometry(0.024, 8, 6);
    for (let k = 0; k <= 6; k++) {
      const t = -1.2 + k * 0.4;
      const b = new THREE.Mesh(geo, w);
      b.position.set(0, 0.078 + Math.cos(t) * 0.084, Math.sin(t) * 0.106);
      b.scale.set(1.2, 0.8, 1.1);
      g.add(b);
    }
  }
  g.userData.puff = true;
  g.userData.cuff = 0.004; // 舉手時袖口離手的中心多遠
  g.userData.top = 0.16; // 袖子頂端離手的中心多遠
  return g;
}

/** 🧥 羽絨背心：立領＋中間一條拉鍊＋拉鍊頭 */
export function addDownTrim(add, mat, o, cz) {
  const col = add(new THREE.CylinderGeometry(0.19, 0.22, 0.09, 28, 1, true), new THREE.MeshStandardMaterial({ color: o.c1, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.6, 0.01);
  col.scale.set(1.05, 1, 1.05);
  const zip = mat(0xb8bcc4);
  // 🐛 12/28 作者「拉鍊是否太高 那邊是v領」：從 V 領最下面（y 0.367）開始，到下擺小缺口上面
  for (let yy = 0.35; yy >= 0.195; yy -= 0.027) add(new THREE.BoxGeometry(0.012, 0.022, 0.01), zip, 0, yy, cz(yy) + 0.004);
  add(new THREE.BoxGeometry(0.03, 0.05, 0.014), zip, 0, 0.335, cz(0.335) + 0.012);
}

/** 👨‍🍳 廚師帽：一圈帽帶＋上面蓬蓬的帽冠（幾顆圓球擠在一起） */
export function buildChefHat(add, sphere, m1, m2, g) {
  add(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 28), m2, 0, 0.22, 0).scale.set(1.08, 1, 1.02);
  add(new THREE.CylinderGeometry(0.31, 0.27, 0.22, 28), m1, 0, 0.38, 0).scale.set(1.08, 1, 1.02); // 往上蓬開的帽身
  sphere(0.28, m1, 0, 0.56, 0, 1.2, 0.7, 1.12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    sphere(0.14, m1, Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.18, 1, 0.9, 1);
  }
  sphere(0.16, m1, 0, 0.7, 0, 1, 0.8, 1);
  g.userData.hatTop = 0.8;
}

/**
 * 👨‍🍳 廚師帽是直筒的、比頭髮窄 → 帽子蓋住的那一圈頭髮收進帽子裡（12/24 21:57 作者「好」：帽子下緣有鋸齒）
 *   只動被帽子蓋住的部分；馬尾、包包頭（後面正中間那束）不收。換衣服時算一次，不是每張畫面
 */
export function tuckUnderChefHat(hair, hat, tied) {
  if (!hair || !hat) return;
  const s = hat.scale.y;
  const yb = hat.position.y + 0.16 * s; // 帽子下緣
  const v = new THREE.Vector3();
  const inv = new THREE.Matrix4();
  hair.updateMatrix();
  hair.traverse((o) => {
    if (!o.isMesh) return;
    const q = o.geometry.attributes.position;
    const m = o === hair ? hair.matrix.clone() : (o.updateMatrix(), new THREE.Matrix4().multiplyMatrices(hair.matrix, o.matrix));
    inv.copy(m).invert();
    let hit = false;
    for (let i = 0; i < q.count; i++) {
      v.fromBufferAttribute(q, i).applyMatrix4(m);
      const up = (v.y - yb) / 0.05; // -1＝帽緣下面 5 公分（開始收）、0＝帽緣
      if (up < -1) continue;
      if (tied && v.z < -0.2 && Math.abs(v.x) < 0.17) continue;
      const x = (v.x - hat.position.x) / (0.335 * hat.scale.x);
      const z = (v.z - hat.position.z) / (0.316 * hat.scale.z);
      const e = Math.hypot(x, z);
      const lim = up > 2 ? 0.78 : up > 0.1 ? 0.935 - 0.04 * up : 0.98 + (0.1 - up) * 0.55;
      if (e <= lim || e > 1.7) continue;
      v.x = hat.position.x + (v.x - hat.position.x) * (lim / e);
      v.z = hat.position.z + (v.z - hat.position.z) * (lim / e);
      v.applyMatrix4(inv);
      q.setXYZ(i, v.x, v.y, v.z);
      hit = true;
    }
    if (hit) q.needsUpdate = true;
  });
}

/** 🍳 圍裙（新部位 apron）：胸前一小片＋下面一大片＋口袋、掛脖子的帶子、腰後蝴蝶結；穿在衣服外面 */
export function buildApron(add, sphere, mat, o) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = hex(o.c1);
  c.fillRect(0, 0, 128, 128);
  if (o.deco === 'check') {
    c.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 128; i += 16) {
      c.fillRect(i, 0, 8, 128);
      c.fillRect(0, i, 128, 8);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  const cloth = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const R = 0.355;
  const SZ = 1.1; // 穿在衣服外面：往前鼓一點（蓋住廚師服的扣子）
  const front = Math.PI / 2;
  add(new THREE.SphereGeometry(R, 32, 12, front - 0.95, 1.9, 1.42, 0.9), cloth, 0, 0.36, 0, 1.03, 0.88, SZ).renderOrder = 2; // 下面一大片
  add(new THREE.SphereGeometry(R, 20, 8, front - 0.52, 1.04, 0.92, 0.55), cloth, 0, 0.36, 0, 1.03, 0.88, SZ).renderOrder = 2; // 胸前
  const cz = (y) => { const k = (y - 0.36) / (R * 0.88); return R * Math.sqrt(Math.max(0, 1 - k * k)) * SZ; };
  const trim = mat(o.c2);
  const pk = add(new THREE.BoxGeometry(0.16, 0.08, 0.012), trim, 0, 0.24, cz(0.24) + 0.008);
  pk.rotation.x = -0.25;
  const strap = add(new THREE.TorusGeometry(0.18, 0.013, 6, 28), trim, 0, 0.6, 0.01, 1.05, 1, 1);
  strap.rotation.x = Math.PI / 2 - 0.3;
  // 腰帶：身體橫切面前後不對稱（前面穿了衣服比較鼓）→ 圓圈往前挪一點，後面才貼得住
  const belt = add(new THREE.TorusGeometry(0.352, 0.011, 6, 40), trim, 0, 0.4, 0.03, 1, 1, 1.02);
  belt.rotation.x = Math.PI / 2;
  const bz = -0.335;
  for (const s of [-1, 1]) {
    sphere(0.04, trim, s * 0.04, 0.4, bz, 1.2, 0.8, 0.5); // 蝴蝶結兩邊
    const tail = add(new THREE.BoxGeometry(0.025, 0.1, 0.008), trim, s * 0.025, 0.33, bz - 0.004);
    tail.rotation.z = s * 0.25;
  }
  sphere(0.018, trim, 0, 0.4, bz - 0.01);
}

/**
 * 🍳 穿廚師造型煮料理（作者 12/15 選 A）：手上拿平底鍋翻炒、鍋子冒熱氣、跳幾下
 *   12/24 作者：2.6 秒太短 → 5 秒：小火翻炒 → 最後用力一甩，料飛高再接住
 *   fox：ProceduralFox；回傳 { update(dt) → false 表示做完了 }
 */
export function makeStir(fox) {
  const hand = fox.arms?.[1];
  if (!hand) return null;
  const pan = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.035, 20), iron);
  body.position.set(0, 0.02, 0.24);
  pan.add(body);
  const food = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), new THREE.MeshStandardMaterial({ color: 0xe8b04a, roughness: 0.8 }));
  food.scale.set(1.3, 0.35, 1.3);
  food.position.set(0, 0.045, 0.24);
  pan.add(food);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x7a5534 }));
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0.02, 0.05);
  pan.add(handle);
  // 🍳 12/31 作者「可以一起改」：右手握著鍋柄翻炒（本來鍋子自己浮在肚子前面）；鍋子一直跟著手，鍋面朝肚子前面，不要擋到臉
  const body0 = hand.parent;
  pan.rotation.order = 'YXZ';
  pan.rotation.y = -0.62;
  const hands = [null, new THREE.Vector3()]; // 只動右手
  body0.add(pan);
  const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false });
  const puffs = [];
  let t = 0;
  let nextPuff = 0;
  const DUR = 5;
  const TOSS = 3.9; // 最後大甩一次
  const puffG = new THREE.SphereGeometry(0.035, 8, 6);
  const hops = [0.4, 1.7, 3, TOSS + 0.1];
  const me = {
    hands,
    e: 0,
    update(dt) {
      t += dt;
      const show = Math.min(1, t / 0.25) * Math.min(1, Math.max(0, (DUR - t) / 0.3)); // 拿出來、收起來
      me.e = show;
      // 翻炒：鍋子往上一甩、料跳起來
      const big = Math.min(1, Math.max(0, (t - TOSS) / 0.8)); // 0→1：料飛上去再掉回鍋子
      const k = t < TOSS ? Math.sin(t * 9) : Math.sin(Math.min(1, big * 2) * Math.PI);
      pan.rotation.x = -0.25 + Math.max(0, k) * (t < TOSS ? 0.45 : 0.6);
      food.position.y = 0.045 + (t < TOSS ? Math.max(0, Math.sin(t * 9 - 0.6)) * 0.09 : Math.sin(big * Math.PI) * 0.42);
      hands[1].set(0.29, 0.31 + Math.max(0, k) * 0.05, 0.36 - Math.max(0, k) * 0.03); // 手也跟著往上帶
      pan.position.copy(hand.position);
      pan.scale.setScalar(Math.max(0.01, show));
      food.rotation.x = big * Math.PI * 2;
      if (hops.length && t >= hops[0]) {
        hops.shift();
        fox.hop?.();
      }
      if (t >= nextPuff && t < DUR - 0.4) {
        nextPuff = t + 0.22;
        const s = new THREE.Mesh(puffG, steamM.clone());
        s.position.set((Math.random() - 0.5) * 0.08, 0.08, 0.24 + (Math.random() - 0.5) * 0.08);
        s.userData.v = 0.35 + Math.random() * 0.2;
        pan.add(s);
        puffs.push(s);
      }
      for (const s of puffs) {
        s.position.y += s.userData.v * dt;
        s.scale.multiplyScalar(1 + dt * 1.2);
        s.material.opacity = Math.max(0, s.material.opacity - dt * 0.7);
      }
      if (t < DUR) return true;
      body0.remove(pan);
      // 🧹 做完全部清掉，煮很多次也不會越來越占記憶體
      puffG.dispose();
      steamM.dispose();
      for (const s of puffs) s.material.dispose();
      for (const m of [body, food, handle]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      return false;
    },
  };
  return me;
}
