import * as THREE from 'three';

/**
 * 🏮 營地緣日的造型（作者 12/19 10:24 確認示意圖；原創設計）
 *   🦊 狐狸面具（slot clip，kind 'foxmask'）：白狐臉＋紅色花紋，斜戴在頭的一側（跟髮夾同一個位置，ProceduralFox 那邊共用）
 *   🎽 祭典法被（coat，kind 'vest'＋deco 'happi'）：深藍短外套、白色衣領直條、下擺白色波浪、背後一個「祭」
 */
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
// 跟 outfitJan.js 一樣的布料貼圖座標（背心球面：T0～T3 是上下、0～2π 是一圈）
const T0 = 0.62;
const T3 = 2.27;
const py = (th) => ((th - T0) / (T3 - T0)) * 256;
const px = (ph) => (ph / (Math.PI * 2)) * 512;

/** 🎽 法被的布：深藍底、胸前兩條白衣領、下擺白波浪、背後大「祭」 */
export function happiPattern(g2, c1, c2) {
  g2.fillStyle = hex(c1);
  g2.fillRect(0, 0, 512, 256);
  // 衣領：從脖子兩側一路到下擺的白色寬條
  g2.fillStyle = hex(c2);
  // 沿著背心前面開口的邊（outfit3d：上面 ±0.62、胸口以下 ±0.32）畫一條白衣領
  g2.strokeStyle = '#c0392b'; // 衣領紅色（白的會跟白肚子混在一起，看不出來）
  g2.lineWidth = 22;
  g2.lineJoin = 'round';
  for (const s of [-1, 1]) {
    g2.beginPath();
    g2.moveTo(px(Math.PI / 2 + s * 0.69), 0);
    g2.lineTo(px(Math.PI / 2 + s * 0.39), py(1.45));
    g2.lineTo(px(Math.PI / 2 + s * 0.39), 256);
    g2.stroke();
  }
  // 下擺白色波浪（一排半圓）
  const y0 = 168;
  g2.fillStyle = hex(c2);
  g2.fillRect(0, y0 + 14, 512, 256 - y0 - 14);
  for (let x = 0; x < 512 + 16; x += 22) {
    g2.beginPath();
    g2.arc(x, y0 + 16, 11, Math.PI, 0);
    g2.fill();
  }
  g2.strokeStyle = hex(c1);
  g2.lineWidth = 2;
  for (let x = 0; x < 512 + 16; x += 22) {
    g2.beginPath();
    g2.arc(x, y0 + 18, 6, Math.PI, 0);
    g2.stroke();
  }
  // 背後的「祭」（白圓底＋深色字）
  const bx = px(Math.PI * 1.5);
  const by = py(1.05);
  g2.fillStyle = hex(c2);
  g2.beginPath();
  g2.arc(bx, by, 34, 0, Math.PI * 2);
  g2.fill();
  g2.fillStyle = hex(c1);
  g2.font = 'bold 44px serif';
  g2.textAlign = 'center';
  g2.textBaseline = 'middle';
  g2.fillText('祭', bx, by + 3);
}

/** 🦊 狐狸面具：斜戴在頭的右前側（面向外、稍微往上翹） */
export function buildFoxMask(add, sphere, mat, o, g) {
  const white = new THREE.MeshStandardMaterial({ color: o.c1 ?? 0xf6f3ec, roughness: 0.35 });
  const red = new THREE.MeshStandardMaterial({ color: o.c2 ?? 0xd8342c, roughness: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1e1a1a, roughness: 0.6 });
  const m = new THREE.Group();
  const pos = new THREE.Vector3(-0.31, 0.1, 0.1).setLength(0.44); // 🦊 12/19 作者「不要砍入臉裡面」：貼在頭外面（頭半徑約 0.39）
  m.position.copy(pos);
  m.lookAt(pos.clone().multiplyScalar(2).add(new THREE.Vector3(0, 0.05, 0.25))); // 面向外、偏前面一點（正面也看得到）
  m.rotateZ(0.35); // 斜斜的
  m.scale.setScalar(1.55); // 作者看示意圖：面具要看得清楚
  const at = (mesh, x, y, z) => (mesh.position.set(x, y, z), m.add(mesh), mesh);
  // 臉（扁圓）＋鼻子（往前的圓錐）
  at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), white), 0, 0, 0).scale.set(1, 1.05, 0.45);
  const snout = at(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 10), white), 0, -0.03, 0.055);
  snout.rotation.x = Math.PI / 2;
  at(new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), black), 0, -0.03, 0.1); // 鼻頭
  // 耳朵（外白內紅）
  for (const s of [-1, 1]) {
    const ear = at(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), white), s * 0.058, 0.098, -0.005);
    ear.rotation.z = -s * 0.32;
    const inner = at(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 4), red), s * 0.058, 0.093, 0.012);
    inner.rotation.z = -s * 0.32;
    // 細長眼睛（黑）＋上面紅色眉紋
    const eye = at(new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), black), s * 0.037, 0.018, 0.043);
    eye.rotation.z = s * 0.3;
    const brow = at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.009, 0.01), red), s * 0.032, 0.046, 0.04);
    brow.rotation.z = -s * 0.45;
    // 臉頰紅紋
    const cheek = at(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.01), red), s * 0.062, -0.012, 0.032);
    cheek.rotation.z = s * 0.2;
  }
  // 額頭一點紅
  at(new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), red), 0, 0.062, 0.04);
  // 綁繩（往頭後面繞一小段）
  const cord = at(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.005, 5, 16, Math.PI), red), 0, 0.01, -0.04);
  cord.rotation.y = Math.PI / 2;
  m.traverse((x) => x.isMesh && (x.castShadow = true));
  g.add(m);
  g.userData.hatTop = 0;
}
