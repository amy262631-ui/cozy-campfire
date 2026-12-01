import * as THREE from 'three';

/**
 * 🦜 鸚鵡（作者 11/30 玩家想養；要可愛、比例站得上肩膀）
 * Q 版：大頭、圓身體、大眼睛、腮紅、小翅膀、短尾巴。高度大約 0.24（角色大約 1.1）。
 * 原點在腳底，正面朝 +z。
 */
export const PARROTS = [
  { id: 'green', zh: '綠色小鸚鵡', body: 0x62c85a, head: 0x7ad86a, belly: 0xb8ec8a, face: 0xfff2a8, wing: 0x3f9a3e, tail: 0x3f8ad8, cheek: 0xff8a8a },
  { id: 'macaw', zh: '藍黃金剛鸚鵡', body: 0x3a8ae8, head: 0x3a8ae8, belly: 0xffd23a, face: 0xffffff, wing: 0x2a62c0, tail: 0x2a62c0, cheek: 0xffb0c0 },
  { id: 'scarlet', zh: '紅色金剛鸚鵡', body: 0xe8443a, head: 0xe8443a, belly: 0xf2584a, face: 0xffffff, wing: 0x3a7ae0, tail: 0xffc83a, cheek: 0xffb0c0 },
  { id: 'cockatiel', zh: '玄鳳鸚鵡', body: 0xb8b8c0, head: 0xffe27a, belly: 0xd0d0d8, face: 0xffe27a, wing: 0x8a8a94, tail: 0x8a8a94, cheek: 0xff8a3a, crest: 0xffd84a },
  { id: 'cockatoo', zh: '白色鳳頭鸚鵡', body: 0xfafafa, head: 0xffffff, belly: 0xffffff, face: 0xffffff, wing: 0xeeeeee, tail: 0xeeeeee, cheek: 0xffc0c8, crest: 0xffd23a, beak: 0x2a2a30 },
];
export const PARROT_BY_ID = Object.fromEntries(PARROTS.map((p) => [p.id, p]));

const mat = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

export function createParrot(id = 'green') {
  const P = PARROT_BY_ID[id] ?? PARROTS[0];
  const g = new THREE.Group();
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const S = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.7));
  // 身體（圓圓的蛋形）＋肚子
  add(S(0.075), mat(P.body), 0, 0.075, 0, 1, 1.05, 0.95);
  add(S(0.058), mat(P.belly), 0, 0.066, 0.04, 0.9, 0.95, 0.68);
  // 大頭
  const headY = 0.17;
  add(S(0.068), mat(P.head), 0, headY, 0.008);
  // 臉頰白色區塊（金剛鸚鵡的白臉、玄鳳的黃臉）
  for (const sx of [-1, 1]) add(S(0.03, 12), mat(P.face), sx * 0.034, headY - 0.008, 0.045, 1, 1.1, 0.6);
  // 大眼睛（黑眼珠＋白色亮點）
  for (const sx of [-1, 1]) {
    add(S(0.017, 12), mat(0x1a1a1e, 0.25), sx * 0.033, headY + 0.008, 0.058);
    add(S(0.006, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), sx * 0.029, headY + 0.016, 0.073);
    add(S(0.014, 10), mat(P.cheek, 0.9), sx * 0.046, headY - 0.02, 0.05, 1, 0.7, 0.5); // 腮紅
  }
  // 彎彎的鳥嘴：上嘴（往下勾）＋下嘴
  const beakC = P.beak ?? 0xf2c87a;
  const up = add(new THREE.ConeGeometry(0.017, 0.04, 10), mat(beakC, 0.4), 0, headY - 0.01, 0.075);
  up.rotation.x = Math.PI / 2 + 0.7;
  add(S(0.012, 8), mat(beakC, 0.4), 0, headY - 0.026, 0.066, 1, 0.7, 0.9);
  // 翅膀（兩片扁扁的，貼在身體兩邊）
  for (const sx of [-1, 1]) {
    const w = add(S(0.05), mat(P.wing), sx * 0.066, 0.085, -0.008, 0.38, 0.95, 0.85);
    w.rotation.z = sx * 0.18;
    w.userData.wing = sx;
  }
  // 尾巴（往後下方翹）
  const tail = add(new THREE.BoxGeometry(0.04, 0.012, 0.1), mat(P.tail), 0, 0.045, -0.085);
  tail.rotation.x = 0.55;
  // 小腳（兩隻，抓著肩膀）
  for (const sx of [-1, 1]) add(S(0.012, 8), mat(0x9a7a6a), sx * 0.025, 0.006, 0.02, 1.2, 0.6, 1.4);
  // 頭上的冠羽（玄鳳、鳳頭鸚鵡）
  if (P.crest) {
    for (let k = 0; k < 3; k++) {
      const c = add(new THREE.ConeGeometry(0.012, 0.07 - k * 0.012, 8), mat(P.crest), 0, headY + 0.07, -0.01 - k * 0.012);
      c.rotation.x = -0.45 - k * 0.25;
    }
  }
  g.userData.parrot = P.id;
  return g;
}

/** 小動畫：頭歪一歪、翅膀拍一拍（t 秒） */
export function animateParrot(g, t) {
  g.rotation.z = Math.sin(t * 1.3) * 0.06;
  for (const o of g.children) if (o.userData.wing) o.rotation.z = o.userData.wing * (0.18 + Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 0.7) > 0.85 ? 0.6 : 0));
}
