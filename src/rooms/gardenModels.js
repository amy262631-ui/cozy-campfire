import * as THREE from 'three';
import { CROP_BY_ID, slotLocal } from '../game/garden.js';

/** 小菜園的 3D：一格土＋依生長階段變化的作物（1 剛發芽、2 長大中、3 可以收成） */
const mats = new Map();
const m = (c, extra) => {
  const k = `${c}|${extra ? JSON.stringify(extra) : ''}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...extra }));
  return mats.get(k);
};
const LEAF = 0x5fae4a;

function leaves(g, n, size, h) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const l = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 6), m(LEAF));
    l.position.set(Math.sin(a) * size * 0.8, h, Math.cos(a) * size * 0.8);
    l.scale.set(0.55, 0.25, 1.2);
    l.rotation.set(0.5, a, 0);
    g.add(l);
  }
}

/** 菜園：開墾了幾格就有幾塊土（兩排，每排 3 格），還沒開墾的是草地 */
export function buildSoil(n = 3) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const p = slotLocal(i, n);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, n > 6 ? 0.36 : 0.4), m(0x6a4a32));
    soil.position.set(p.x, 0.03, p.z);
    g.add(soil);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, n > 6 ? 0.29 : 0.32), m(0x5a3c26));
    top.position.set(p.x, 0.07, p.z);
    g.add(top);
  }
  return g;
}

/** 一株作物 */
export function buildCrop(id, stage) {
  const c = CROP_BY_ID[id];
  const g = new THREE.Group();
  if (!c || !stage) return g;
  if (stage === 1) {
    // 剛發芽：兩片小葉子
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.08, 5), m(LEAF));
    st.position.y = 0.12;
    g.add(st);
    leaves(g, 2, 0.04, 0.16);
    return g;
  }
  const ready = stage >= 3; // 4＝熟透（爬藤的瓜放太久）也算可以收
  const veg = m(c.color, ready ? { emissive: c.color, emissiveIntensity: 0.12, roughness: 0.4 } : {});
  switch (id) {
    case 'pumpkin': {
      leaves(g, 4, 0.09, 0.1);
      const s = ready ? 0.15 : 0.07;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(s * 0.62, 12, 8), veg);
        p.position.set(Math.sin(a) * s * 0.45, 0.08 + s * 0.7, Math.cos(a) * s * 0.45);
        p.scale.y = 1.2;
        g.add(p);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.06, 5), m(0x4a6a2a));
      stem.position.y = 0.08 + s * 1.5;
      g.add(stem);
      break;
    }
    case 'corn': {
      const h = ready ? 0.65 : 0.4;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 6), m(LEAF));
      st.position.y = 0.06 + h / 2;
      g.add(st);
      for (let k = 0; k < 4; k++) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 5), m(LEAF));
        l.position.set(0, 0.15 + k * h * 0.2, 0);
        l.scale.set(0.15, 0.05, 1);
        l.rotation.y = k * 1.6;
        l.rotation.x = 0.4;
        g.add(l);
      }
      if (ready) {
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), veg);
        cob.position.set(0.05, 0.42, 0.02);
        cob.rotation.z = -0.35;
        g.add(cob);
      }
      break;
    }
    case 'carrot':
    case 'sweetpotato':
    case 'potato': {
      leaves(g, 5, ready ? 0.07 : 0.05, ready ? 0.2 : 0.14);
      if (ready) {
        // 頂端從土裡露出一點點
        const top = new THREE.Mesh(id === 'carrot' ? new THREE.ConeGeometry(0.045, 0.08, 10) : new THREE.SphereGeometry(0.05, 10, 8), veg);
        top.position.y = 0.1;
        if (id === 'carrot') top.rotation.x = Math.PI;
        g.add(top);
      }
      break;
    }
    case 'cabbage': {
      const s = ready ? 0.11 : 0.07;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), veg);
      ball.position.y = 0.06 + s;
      g.add(ball);
      leaves(g, 5, s * 0.9, 0.09);
      break;
    }
    case 'watermelon': {
      // 西瓜：地上爬的藤＋圓滾滾、有條紋的大瓜
      leaves(g, 5, 0.08, 0.09);
      const s = ready ? 0.13 : 0.06;
      const w = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), veg);
      w.position.set(0.02, 0.07 + s * 0.85, 0);
      w.scale.set(1.15, 0.9, 1);
      g.add(w);
      if (ready) {
        for (let k = 0; k < 4; k++) {
          const st = new THREE.Mesh(new THREE.TorusGeometry(s * 0.99, 0.006, 4, 18, Math.PI), m(0x1f4a1c));
          st.position.copy(w.position);
          st.rotation.set(0, (k / 4) * Math.PI, 0);
          st.scale.set(1.15, 0.9, 1);
          g.add(st);
        }
      }
      break;
    }
    case 'rice': {
      // 🌾 稻米：一叢細細的稻子，熟了稻穗變金黃、往下垂
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4;
        const r = 0.03 + (k % 3) * 0.025;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.34, 4), m(ready ? 0xb8a84a : 0x6aa84a));
        st.position.set(Math.sin(a) * r, 0.2, Math.cos(a) * r);
        st.rotation.set(Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25);
        g.add(st);
        if (ready) {
          const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.06, 3, 6), veg);
          ear.position.set(Math.sin(a) * (r + 0.05), 0.36, Math.cos(a) * (r + 0.05));
          ear.rotation.set(Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0);
          g.add(ear);
        }
      }
      break;
    }
    case 'scallion': {
      // 🌿 青蔥：一根一根直直的綠管子，下面白白的
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05;
        const h = ready ? 0.34 : 0.22;
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, h, 6), m(0x5fae4a));
        st.position.set(Math.sin(a) * 0.035, 0.08 + h / 2, Math.cos(a) * 0.035);
        st.rotation.set(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12);
        g.add(st);
        const wb = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.06, 6), m(0xf4f0e2));
        wb.position.set(Math.sin(a) * 0.035, 0.1, Math.cos(a) * 0.035);
        g.add(wb);
      }
      break;
    }
    case 'garlic':
    case 'onion':
    case 'moon_radish': {
      // 洋蔥、月光白蘿蔔：細長的葉子＋土上露出圓圓的頭（月光白蘿蔔會微微發光）
      for (let k = 0; k < 5; k++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, ready ? 0.26 : 0.18, 4), m(id === 'moon_radish' ? 0x8ac9a0 : 0x6aa84a));
        l.position.set(Math.sin(k * 1.3) * 0.02, ready ? 0.22 : 0.18, Math.cos(k * 1.3) * 0.02);
        l.rotation.set(Math.sin(k) * 0.3, 0, Math.cos(k) * 0.3);
        g.add(l);
      }
      if (ready) {
        const glow = id === 'moon_radish' ? m(c.color, { emissive: 0x9fd8ff, emissiveIntensity: 0.6, roughness: 0.4 }) : veg;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), glow);
        head.position.y = 0.1;
        head.scale.set(1, id === 'moon_radish' ? 1.3 : id === 'garlic' ? 1.05 : 0.9, 1);
        g.add(head);
      }
      break;
    }
    case 'garden_strawberry':
    case 'edamame': {
      // 草莓、毛豆：矮矮一叢，果實／豆莢垂在葉子旁邊
      leaves(g, 6, ready ? 0.07 : 0.05, 0.13);
      if (ready) {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.4;
          const f = new THREE.Mesh(id === 'edamame' ? new THREE.CapsuleGeometry(0.014, 0.05, 4, 6) : new THREE.ConeGeometry(0.028, 0.05, 8), veg);
          f.position.set(Math.sin(a) * 0.09, 0.1, Math.cos(a) * 0.09);
          if (id === 'garden_strawberry') f.rotation.x = Math.PI;
          else f.rotation.set(0.6, a, 0.3);
          g.add(f);
        }
      }
      break;
    }
    case 'bitter_green':
    case 'bitter_white':
    case 'bitter_wild':
    case 'loofah': {
      // 🥒 12/18 爬藤的瓜（長在 🎋 竹瓜棚上，瓜棚另外畫 buildTrellis）：藤爬上去 → 開小黃花 → 瓜垂下來；熟透：苦瓜變橘色裂開露紅籽、絲瓜變黃褐色乾掉
      const ripe = stage === 4;
      const vine = m(ripe ? 0x7a8a3a : 0x3f8a2e);
      const h = 0.44;
      for (const s2 of [-1, 1]) {
        // 兩條藤從土裡繞著竹竿爬上去
        for (let k = 0; k < 5; k++) {
          const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, h / 5 + 0.01, 4), vine);
          seg.position.set(s2 * (0.11 - k * 0.018) + Math.sin(k * 2) * 0.01, 0.1 + (k + 0.5) * (h / 5), 0);
          seg.rotation.z = s2 * 0.3 + Math.sin(k * 1.7) * 0.2;
          g.add(seg);
        }
        leaves(g, 2, 0.05, 0.25 + s2 * 0.04);
      }
      for (let k = 0; k < 5; k++) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 5), vine);
        l.position.set(-0.12 + k * 0.06, h + 0.06, (k % 2 ? 1 : -1) * 0.07);
        l.scale.set(1, 0.3, 0.9);
        g.add(l);
      }
      if (stage >= 2) {
        // 小黃花（長大中就開）
        for (let k = 0; k < 3; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), m(0xf2d03a));
          f.position.set(-0.08 + k * 0.08, h + 0.02, (k % 2 ? -1 : 1) * 0.1);
          f.scale.y = 0.5;
          g.add(f);
        }
      }
      if (ready) {
        const loof = id === 'loofah';
        const col = ripe ? (loof ? 0xb8925a : 0xf08a2a) : c.color;
        const fm = m(col, ripe ? {} : { emissive: col, emissiveIntensity: 0.1, roughness: 0.5 });
        const n = id === 'bitter_wild' ? 4 : 3;
        for (let k = 0; k < n; k++) {
          const len = loof ? 0.16 : id === 'bitter_wild' ? 0.06 : 0.11;
          const fr = new THREE.Mesh(new THREE.CapsuleGeometry(loof ? 0.024 : 0.026, len, 4, 8), fm);
          fr.position.set(-0.1 + k * (0.2 / (n - 1)), h - len / 2 - 0.02, (k % 2 ? 0.05 : -0.05));
          fr.rotation.z = (k - (n - 1) / 2) * 0.12;
          g.add(fr);
          if (!loof && !ripe) {
            // 苦瓜表面一顆一顆的小疙瘩
            for (let b = 0; b < 4; b++) {
              const bump = new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 4), fm);
              bump.position.set(fr.position.x + Math.sin(b * 1.6) * 0.025, fr.position.y - len / 2 + (b + 0.5) * (len / 4), fr.position.z + Math.cos(b * 1.6) * 0.025);
              g.add(bump);
            }
          }
          if (ripe && !loof) {
            // 熟透苦瓜：下面裂開露出紅籽
            const seed = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), m(0xd8282a));
            seed.position.set(fr.position.x, fr.position.y - len / 2 - 0.01, fr.position.z);
            g.add(seed);
          }
        }
      }
      break;
    }
    default: {
      // 番茄、甜椒、小黃瓜、茄子、辣椒：小支架上掛著果實
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 5), m(0x8a6a3a));
      st.position.y = 0.27;
      g.add(st);
      leaves(g, 4, 0.06, 0.22);
      leaves(g, 3, 0.05, 0.34);
      const n = ready ? 3 : 0;
      for (let k = 0; k < n; k++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), veg);
        f.position.set(Math.sin(k * 2.1) * 0.07, 0.18 + k * 0.08, Math.cos(k * 2.1) * 0.07);
        if (id === 'pepper') f.scale.set(0.8, 1.3, 0.8);
        else if (id === 'cucumber') f.scale.set(0.6, 2.2, 0.6);
        else if (id === 'eggplant') f.scale.set(0.8, 1.8, 0.8);
        else if (id === 'chili') f.scale.set(0.45, 1.7, 0.45);
        g.add(f);
      }
    }
  }
  if (ready) {
    // 可以收成：上面一顆小星星閃閃
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }));
    star.position.y = 0.62;
    star.userData.spin = true;
    g.add(star);
  }
  return g;
}

/**
 * 🎋 12/18 竹瓜棚（蓋在一格菜園上）：兩個 A 字竹架＋上面一根橫的
 *   left：還能用幾次（剩 1 次 → 竹子變黃、有一根歪；0 → 壞了：一邊倒下來）
 */
export function buildTrellis(left) {
  const g = new THREE.Group();
  const old = left <= 1;
  const broke = left <= 0;
  const bam = m(old ? 0xc8b06a : 0x8ab04a);
  const knot = m(old ? 0xa08a4a : 0x6a8a3a);
  const H = 0.5;
  const pole = (x0, z0, x1, y1, z1) => {
    const len = Math.hypot(x1 - x0, y1, z1 - z0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, len, 5), bam);
    p.position.set((x0 + x1) / 2, y1 / 2 + 0.06, (z0 + z1) / 2);
    p.lookAt(new THREE.Vector3(x1, y1 + 0.06, z1).add(g.position));
    p.rotateX(Math.PI / 2);
    g.add(p);
    for (const f of [0.33, 0.66]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 5), knot); // 竹節
      k.position.set(x0 + (x1 - x0) * f, 0.06 + y1 * f, z0 + (z1 - z0) * f);
      k.quaternion.copy(p.quaternion);
      g.add(k);
    }
  };
  for (const z of [-0.13, 0.13]) {
    const fallen = broke && z > 0;
    if (fallen) {
      // 壞掉：這一邊倒在土上
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.5, 5), bam);
      p.rotation.z = Math.PI / 2 - 0.15;
      p.position.set(0.02, 0.1, z + 0.04);
      g.add(p);
      continue;
    }
    pole(-0.16, z, -0.02, H, z + (old && z < 0 ? 0.04 : 0));
    pole(0.16, z, 0.02, H, z);
  }
  if (!broke) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 5), bam);
    top.rotation.x = Math.PI / 2;
    top.position.set(0, H + 0.05, 0);
    if (old) top.rotation.z = 0.08;
    g.add(top);
    for (const y of [0.22, 0.36]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.34, 4), bam);
      bar.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) {
        const b2 = bar.clone();
        b2.position.set(sx * (0.16 - (0.14 * (y - 0.06)) / H), y, 0);
        g.add(b2);
      }
    }
  } else {
    // 壞了：上面掛一個小 ⚠️ 牌子
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.01), m(0xf2c94e));
    sign.position.set(-0.1, 0.42, -0.13);
    sign.rotation.z = 0.2;
    g.add(sign);
  }
  return g;
}
