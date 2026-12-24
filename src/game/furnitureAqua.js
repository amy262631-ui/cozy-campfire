import * as THREE from 'three';
import { buildAquaCreature } from '../rooms/aquaModels.js';
import { buildOcto, buildSquid, buildOctoPot } from '../rooms/octoModels.js';
import { OCTO_BY_ID, SQUID_BY_ID } from './octopus.js';
import { AQUA_BY_ID } from './aquatic.js';

/**
 * 🦐 蝦蟹缸（12/11；12/18 開賣，規範 14：新家具放新檔）
 *   跟魚缸一樣用 it.fish 記放了什麼，只是這裡放的是水中生物的 id（'aq_xxx'）
 *   蝦子在缸底附近慢慢游（homeRoom 的 swim），蜆仔三顆躺在沙上
 *   12/12 作者「水母燈之類的水產家具」：AQUA_FURN（12/25 開賣，跟夜間照水一起）
 */
export function buildAquaTank(id, g, h, opts = {}) {
  if (AQUA_FURN[id]) return AQUA_FURN[id](g, h), true;
  if (id !== 'aq_tank') return false;
  const { box, cyl, ball, cone, mat, glass } = h;
  const wood = mat(0x7a5236);
  box(0.62, 0.3, 0.4, wood, 0, 0.15, 0); // 木頭矮櫃
  box(0.64, 0.03, 0.42, mat(0x5a3c26), 0, 0.315, 0);
  box(0.58, 0.04, 0.36, mat(0xd8c49a), 0, 0.35, 0); // 沙
  box(0.58, 0.26, 0.36, glass(0x7ac8d8, 0.26), 0, 0.46, 0); // 水（比魚缸淺，看得到底）
  const rim = mat(0x5a3c26); // 上框（只有四邊，上面看得到裡面）
  for (const z of [-0.19, 0.19]) box(0.62, 0.025, 0.025, rim, 0, 0.6, z);
  for (const x of [-0.3, 0.3]) box(0.025, 0.025, 0.4, rim, x, 0.6, 0);
  // 缸底：小石頭、一截漂流木、水草
  for (const [x, z, r, c] of [[-0.2, 0.08, 0.035, 0x9a948a], [-0.14, 0.11, 0.025, 0x7a756c], [0.21, -0.1, 0.03, 0xb0a898], [0.16, 0.12, 0.02, 0x8a8478]]) ball(r, mat(c), x, 0.375, z).scale.y = 0.6;
  cyl(0.022, 0.026, 0.26, mat(0x8a6a48), 0.02, 0.385, -0.1, 7).rotation.z = Math.PI / 2 - 0.15;
  for (const [x, hh] of [[-0.23, 0.16], [-0.19, 0.11], [0.24, 0.13]]) cone(0.022, hh, mat(0x5aa04a), x, 0.37 + hh / 2, -0.12, 5);
  // 小木牌「蝦蟹」
  box(0.1, 0.05, 0.01, mat(0xe8d6a8), 0, 0.2, 0.205);
  const it = AQUA_BY_ID[opts.fish];
  if (!it) return true;
  if (it.type === 'clam') {
    for (const [x, z, ry] of [[-0.05, 0.05, 0.3], [0.06, 0.08, -0.8], [0.09, -0.02, 1.6]]) {
      const c = buildAquaCreature(it);
      c.position.set(x, 0.37, z);
      c.rotation.y = ry;
      c.scale.setScalar(1.3);
      g.add(c);
    }
    return true;
  }
  // 🐚 不太會動的（貝、牡蠣、竹蟶…）放在沙上；一種放兩三顆
  if (['oyster', 'tideshell', 'tidebig'].includes(it.type)) {
    const big = it.id.startsWith('tl_razor') || it.id === 'tl_pearl' || it.id === 'tl_bigoyster';
    for (const [x, z, ry] of big ? [[-0.08, 0.06, 0.15], [0.12, -0.03, -0.35]] : [[-0.07, 0.05, 0.3], [0.07, 0.08, -0.4], [0.1, -0.05, 0.9]]) {
      const o = buildAquaCreature(it);
      o.position.set(x, 0.37, z);
      o.rotation.y = ry;
      o.scale.setScalar(1.25);
      g.add(o);
    }
    return true;
  }
  const c = buildAquaCreature(it);
  c.scale.setScalar(1.5);
  if (it.type === 'octo' || it.id === 'tl_octopus' || it.type === 'squid') {
    // 🐙🦑 臉朝前面慢慢飄（12/24 修：以前放章魚會變成一隻蝦）
    const sq = it.type === 'squid';
    c.scale.setScalar(sq ? 0.95 : it.id === 'oc_giant' ? 0.95 : 1.15);
    const y = sq ? 0.43 : 0.385;
    c.position.y = y;
    c.userData.swim = { y, range: 0.13, zk: 0.45, face: 1 };
    g.add(c);
    return true;
  }
  if (it.type === 'jelly') {
    // 🪼 水母：在水中間慢慢飄、一縮一放
    c.position.y = 0.42;
    c.userData.swim = { y: 0.42, range: 0.1, zk: 0.6 };
    g.userData.tick = (_dt, time) => c.userData.pulse(time);
  } else {
    // 大鉗子、長觸角的蝦：縮到缸裡，游的時候也不會戳出玻璃
    const w = new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3()).x;
    if (w > 0.34) c.scale.multiplyScalar(0.34 / w);
    c.position.y = 0.37;
    c.userData.swim = { y: it.type === 'crab' ? 0.395 : 0.4, range: Math.min(0.14, 0.265 - Math.min(w, 0.34) / 2), zk: 0.4, face: it.type === 'crab' ? 1 : 0 }; // homeRoom 讓牠在缸底附近走來走去（螃蟹貼著沙）
  }
  g.add(c);
  return true;
}

/** 🪼 水產家具（12/12；目錄在 furnitureCatalog.js 的 aq_*） */
const AQUA_FURN = {
  // 🪼 水母玻璃球燈（月票已經有一盞「水母燈」，名字分開）：木頭底座＋玻璃球，裡面一隻會一縮一放、慢慢變色的水母
  aq_jellylamp(g, { cyl, ball, mat, glass }) {
    cyl(0.13, 0.16, 0.06, mat(0x6a4a32), 0, 0.03);
    cyl(0.02, 0.02, 0.5, mat(0x8a6a48), 0, 0.31, 0, 6);
    cyl(0.12, 0.1, 0.04, mat(0x6a4a32), 0, 0.57);
    ball(0.17, glass(0x9ad8ff, 0.18), 0, 0.74, 0);
    const j = buildAquaCreature(AQUA_BY_ID.aq_starjelly);
    j.scale.setScalar(1.9);
    j.position.y = 0.62;
    g.add(j);
    const bulb = ball(0.05, mat(0xbfe8ff), 0, 0.76, 0); // 球心一點光
    bulb.material = bulb.material.clone(); // 共用材質不能改：自己一份（會被 dispose）
    bulb.material.emissive?.setHex(0x8ad8ff);
    if (bulb.material.emissive) bulb.material.emissiveIntensity = 0.9;
    g.userData.tick = (_dt, time) => {
      j.userData.pulse(time);
      j.position.y = 0.62 + Math.sin(time * 0.8) * 0.03;
    };
  },
  // 🦀 螃蟹小凳：紅色圓凳面、兩隻大鉗子扶手、六隻小腳
  aq_crabstool(g, { cyl, ball, mat }) {
    const red = mat(0xd8503a);
    const seat = cyl(0.2, 0.22, 0.1, red, 0, 0.26);
    seat.scale.z = 0.8;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const leg = cyl(0.02, 0.015, 0.24, red, sx * (0.12 + k * 0.025), 0.11, -0.08 + k * 0.08, 5);
        leg.rotation.z = sx * 0.35;
      }
      const claw = ball(0.07, red, sx * 0.24, 0.36, 0.1);
      claw.scale.set(0.8, 1, 1.3);
      ball(0.03, mat(0x1a1210), sx * 0.06, 0.36, 0.14); // 眼睛
    }
  },
  // 🪣 蜆仔小水桶：藍色鐵桶，裡面滿滿的蜆仔
  aq_bucket(g, { cyl, ball, mat }) {
    cyl(0.12, 0.1, 0.2, mat(0x4a7ab8), 0, 0.1);
    cyl(0.112, 0.112, 0.01, mat(0x6a8a9a), 0, 0.18);
    const clam = [0x6a5a3a, 0x8a7550, 0x5a4a30, 0xb08a4a];
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      const r = k ? 0.06 : 0;
      ball(0.03, mat(clam[k % 4]), Math.sin(a) * r, 0.195, Math.cos(a) * r).scale.y = 0.6;
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.006, 4, 16, Math.PI), mat(0x9a9a9a));
    handle.position.y = 0.2;
    g.add(handle);
  },
  // 🐙 1/8 章魚燈：圓圓的章魚抱著一顆暖黃燈泡，觸手慢慢擺
  aq_octolamp(g, { cyl, ball, mat }) {
    cyl(0.16, 0.19, 0.06, mat(0x6a4a32), 0, 0.03);
    const o = buildOcto(OCTO_BY_ID.oc_common, 0.42);
    o.position.y = 0.06;
    g.add(o);
    const bulb = ball(0.08, mat(0xfff0c0), 0, 0.5, 0.2);
    bulb.material = bulb.material.clone(); // 共用材質不能改：自己一份
    bulb.material.emissive?.setHex(0xffc870);
    if (bulb.material.emissive) bulb.material.emissiveIntensity = 1;
    g.userData.tick = (_dt, time) => o.userData.wiggle(time, 0.15);
  },
  // 🏺 1/8 章魚壺擺飾：陶土壺躺著，一隻小章魚從壺口探出頭、揮觸手
  aq_octopot(g) {
    const pot = buildOctoPot();
    pot.rotation.z = Math.PI / 2 - 0.15;
    g.add(pot);
    pot.scale.setScalar(0.8);
    pot.position.set(0.2, 0.16, 0);
    const o = buildOcto(OCTO_BY_ID.oc_baby, 0.36); // 從壺口爬出來，坐在壺前面
    o.rotation.y = -0.6;
    o.position.set(-0.22, 0.02, 0.06);
    g.add(o);
    g.userData.tick = (_dt, time) => o.userData.wiggle(time, 0.5);
  },
  // 🦑 1/8 集魚燈：木桿上掛一排亮白的燈泡（夜釣小管船上的那種），旁邊吊一隻小管
  aq_squidlamp(g, { box, cyl, ball, mat }) {
    const wood = mat(0x6a4a32);
    cyl(0.14, 0.16, 0.05, wood, 0, 0.025);
    cyl(0.025, 0.025, 1.1, wood, 0, 0.57, 0, 6);
    box(0.62, 0.035, 0.035, wood, 0, 1.1, 0);
    const lamp = mat(0xf4fbff);
    for (const x of [-0.26, -0.09, 0.09, 0.26]) {
      cyl(0.006, 0.006, 0.08, mat(0x3a3a3a), x, 1.05, 0, 4);
      const b = ball(0.05, lamp, x, 0.98, 0);
      b.scale.y = 1.25;
    }
    lamp.emissive?.setHex(0xcfeeff);
    if (lamp.emissive) lamp.emissiveIntensity = 1.1;
    const sq = buildSquid(SQUID_BY_ID.sq_small, 0.32);
    sq.rotation.x = Math.PI; // 頭朝下吊著
    sq.position.set(0.18, 0.72, 0.05);
    g.add(sq);
    g.userData.tick = (_dt, time) => {
      sq.userData.wiggle(time, 0.2);
      sq.rotation.z = Math.sin(time * 0.9) * 0.12;
    };
  },
  // 🪤 舊籠子擺飾：木框網籠＋紅白浮標＋一捆繩子
  aq_trapdeco(g, { box, cyl, ball, mat }) {
    const wood = mat(0x8a6a48);
    for (const x of [-0.2, 0.2]) for (const z of [-0.13, 0.13]) box(0.025, 0.22, 0.025, wood, x, 0.11, z);
    for (const y of [0.01, 0.22]) {
      box(0.43, 0.025, 0.025, wood, 0, y, -0.13);
      box(0.43, 0.025, 0.025, wood, 0, y, 0.13);
      box(0.025, 0.025, 0.28, wood, -0.2, y, 0);
      box(0.025, 0.025, 0.28, wood, 0.2, y, 0);
    }
    const net = new THREE.MeshBasicMaterial({ color: 0x6a9a7a, wireframe: true });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.26, 4, 2, 3), net);
    m.position.y = 0.115;
    g.add(m);
    ball(0.06, mat(0xe8503a), 0.32, 0.06, 0.05);
    ball(0.061, mat(0xf4f0e8), 0.32, 0.07, 0.05).scale.y = 0.45;
    const rope = cyl(0.07, 0.07, 0.05, mat(0xc8a878), -0.34, 0.025, -0.05);
    rope.scale.z = 1;
  },
};
