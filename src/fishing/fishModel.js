import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { FISH } from './fishData.js';
import { buildFish } from './fishShapes.js';
import { buildTrashModel } from '../rooms/trashLayer.js';
import { TRASH_SHAPED } from '../rooms/trashShapes.js';
import { TRASH_BY_ID } from '../game/trash.js';

/**
 * 圓滾滾的小魚模型（長度 1，頭朝 +X）。舊靴子與寶特瓶另外做。
 * 使用時依尺寸縮放：mesh.scale.setScalar(公分 / 100 * 1.3)
 */
export function createFishMesh(index, shiny = false) {
  const f0 = FISH[index] ?? FISH[0];
  const f = shiny && !f0.junk ? { ...f0, ...shinyLook(f0) } : f0;
  const g = new THREE.Group();
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
  const glow = f.glow ? { emissive: f.glow, emissiveIntensity: 0.55 } : {};

  // ♻️ 釣到的垃圾（作者 11/22：舉在頭上要像真的 → 重做靴子、寶特瓶、漂流瓶、罐頭）
  const lathe = (pts, m, seg = 20) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
  const weedTube = (pts, r = 0.018) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 12, r, 5), mat(0x4f8a3a, { roughness: 0.8 }));
  const drip = (x, y, z, r = 0.022) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(0xbfe6ff, { transparent: true, opacity: 0.75, roughness: 0.05 }));
    d.scale.y = 1.4;
    d.position.set(x, y, z);
    return d;
  };
  if (f.junk === 'boot') {
    // 🥾 舊靴子：直立的靴筒＋圓圓的鞋頭、厚鞋底、鞋跟、鞋帶、後面的拉環，掛著水草、滴水
    const leather = mat(f.color, { roughness: 0.75 });
    const dark = mat(0x2a2018, { roughness: 0.9 });
    const boot = new THREE.Group();
    const shaft = lathe([[0.0, 0.0], [0.15, 0.0], [0.15, 0.1], [0.135, 0.3], [0.145, 0.46], [0.155, 0.5], [0.13, 0.5], [0.12, 0.47], [0.11, 0.2], [0.0, 0.2]], leather, 18);
    shaft.scale.z = 0.85;
    boot.add(shaft);
    const inside = new THREE.Mesh(new THREE.CircleGeometry(0.118, 16), mat(0x140e0a));
    inside.rotation.x = -Math.PI / 2;
    inside.position.y = 0.47;
    inside.scale.y = 0.85;
    boot.add(inside);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), leather);
    foot.scale.set(1.45, 0.62, 0.82);
    foot.position.set(0.13, 0.07, 0);
    boot.add(foot);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat(0x3a2a1e, { roughness: 0.6 }));
    toe.scale.set(1.1, 0.75, 1.15);
    toe.position.set(0.33, 0.06, 0);
    boot.add(toe);
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), dark);
    sole.scale.set(2.05, 1, 1.0);
    sole.position.set(0.12, -0.035, 0);
    boot.add(sole);
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.24), dark);
    heel.position.set(-0.08, -0.07, 0);
    boot.add(heel);
    const lace = mat(0xd9c9a3);
    for (let i = 0; i < 4; i++) {
      const y = 0.16 + i * 0.075;
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.006, 6, 10), mat(0xc9a14a, { metalness: 0.6, roughness: 0.4 }));
        eye.position.set(0.13, y, s * 0.06);
        eye.rotation.y = Math.PI / 2;
        boot.add(eye);
      }
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 5), lace);
      l.position.set(0.135, y + 0.035, 0);
      l.rotation.x = i % 2 ? 0.95 : -0.95;
      boot.add(l);
    }
    boot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.14, 0.43, 0), new THREE.Vector3(0.22, 0.36, 0.04), new THREE.Vector3(0.25, 0.22, 0.02)]), 8, 0.007, 4), lace));
    const tab = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), leather);
    tab.position.set(-0.13, 0.5, 0);
    tab.rotation.y = Math.PI / 2;
    boot.add(tab);
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.045, 6), mat(0x7a5a40, { roughness: 0.9 }));
    patch.position.set(0.02, 0.3, 0.13);
    patch.rotation.y = 0.15;
    boot.add(patch);
    boot.add(weedTube([[-0.1, 0.5, 0.08], [-0.16, 0.42, 0.13], [-0.18, 0.28, 0.12], [-0.15, 0.16, 0.1]]));
    boot.add(weedTube([[0.05, 0.49, -0.1], [0.08, 0.4, -0.14], [0.06, 0.3, -0.13]], 0.014));
    boot.add(drip(0.3, -0.1, 0.05), drip(-0.12, -0.13, -0.06, 0.018));
    boot.position.set(-0.12, -0.2, 0);
    g.add(boot);
    return g;
  }
  if (f.junk === 'bottle' && f.glass) {
    // 🍾 漂流瓶：綠色玻璃瓶、軟木塞、裡面捲起來的紙條（紅繩），外面黏著小藤壺
    const glassM = mat(0x8fcf9a, { transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.1 });
    const inner = new THREE.Group();
    inner.add(lathe([[0.0, -0.3], [0.15, -0.3], [0.17, -0.26], [0.17, 0.08], [0.15, 0.15], [0.07, 0.24], [0.055, 0.34], [0.06, 0.38], [0.0, 0.38]], glassM, 22));
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.1, 12), mat(0xc79a5a, { roughness: 0.9 }));
    cork.position.y = 0.41;
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 14), mat(0xf3e6c4, { roughness: 0.9 }));
    paper.position.y = -0.06;
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 14, 1, true, 0, 1.2), mat(0xe8d7ad, { side: THREE.DoubleSide }));
    roll.position.y = -0.06;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.008, 6, 16), mat(0xc8463c));
    tie.rotation.x = Math.PI / 2;
    tie.position.y = -0.04;
    inner.add(cork, paper, roll, tie);
    for (const [x, y, z] of [[0.15, -0.18, 0.08], [0.12, -0.24, -0.1], [-0.16, 0.0, 0.05]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mat(0xd8d2c2, { roughness: 0.9 }));
      b.scale.set(1, 0.6, 1);
      b.position.set(x, y, z);
      inner.add(b);
    }
    inner.add(weedTube([[0.12, 0.12, 0.08], [0.2, 0.0, 0.1], [0.19, -0.15, 0.06]], 0.012));
    inner.rotation.z = -Math.PI / 2;
    g.add(inner);
    g.add(drip(-0.05, -0.2, 0.05));
    return g;
  }
  if (f.junk === 'bottle') {
    // 🥤 寶特瓶：一圈一圈的瓶身、壓扁一點、標籤、螺紋瓶蓋、裡面還有一點水
    const pet = mat(f.color, { transparent: true, opacity: 0.42, roughness: 0.06 });
    const prof = [[0.0, -0.3], [0.11, -0.3], [0.13, -0.27]];
    for (let i = 0; i < 6; i++) prof.push([0.135, -0.24 + i * 0.07], [0.122, -0.205 + i * 0.07]);
    prof.push([0.135, 0.18], [0.11, 0.25], [0.055, 0.31], [0.05, 0.35], [0.0, 0.35]);
    const inner = new THREE.Group();
    const body = lathe(prof, pet, 22);
    body.scale.z = 0.88;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.16, 18), mat(0x7ec4e8, { transparent: true, opacity: 0.55, roughness: 0.05 }));
    water.position.y = -0.21;
    water.scale.z = 0.86;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.16, 22, 1, true, 0.3, 4.6), mat(0x4fb06a, { side: THREE.DoubleSide, roughness: 0.6 }));
    label.scale.z = 0.88;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.139, 0.139, 0.03, 22, 1, true, 0.3, 4.6), mat(0xf4f1e6, { side: THREE.DoubleSide }));
    stripe.scale.z = 0.88;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.01, 6, 16), pet);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.33;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.07, 16), mat(0x3a8fd8, { roughness: 0.5 }));
    cap.position.y = 0.39;
    inner.add(body, water, label, stripe, ring, cap);
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.012), mat(0x2f6fb0));
      const a = (i / 8) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.063, 0.39, Math.sin(a) * 0.063);
      rib.rotation.y = -a;
      inner.add(rib);
    }
    inner.rotation.z = -Math.PI / 2;
    g.add(inner);
    g.add(drip(-0.1, -0.16, 0.04), drip(0.12, -0.15, -0.03, 0.017));
    return g;
  }

  if (f.junk === 'can') {
    // 🥫 生鏽罐頭：上下捲邊、一圈圈的紋、撕掉一半的標籤、生鏽斑點、蓋子翹開
    const tin = mat(0xb8b8b0, { metalness: 0.7, roughness: 0.42 });
    const can = new THREE.Group();
    can.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 22), tin));
    for (const y of [-0.18, 0.18]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 24), tin);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = y;
      can.add(rim);
    }
    for (const y of [-0.1, -0.05, 0.05, 0.1]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.171, 0.004, 4, 24), mat(0x8c8c86, { metalness: 0.6 }));
      groove.rotation.x = Math.PI / 2;
      groove.position.y = y;
      can.add(groove);
    }
    can.add(new THREE.Mesh(new THREE.CylinderGeometry(0.173, 0.173, 0.24, 22, 1, true, 0.8, 3.6), mat(0xd8483a, { side: THREE.DoubleSide, roughness: 0.8 })));
    can.add(new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.174, 0.05, 22, 1, true, 0.8, 3.6), mat(0xf2c94a, { side: THREE.DoubleSide })));
    const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.16), mat(0xd8483a, { side: THREE.DoubleSide, roughness: 0.8 }));
    flap.position.set(Math.sin(0.8) * 0.2, -0.02, Math.cos(0.8) * 0.2);
    flap.rotation.set(0, 0.8 + 0.6, 0.2);
    can.add(flap);
    for (const [a, y, s] of [[2.2, -0.12, 1], [3.0, 0.08, 0.8], [5.2, -0.05, 1.2], [4.5, 0.13, 0.7], [0.3, -0.14, 0.9]]) {
      const rust = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 8, 6), mat(0xa0522d, { roughness: 0.95 }));
      rust.scale.set(1, 1, 0.25);
      rust.position.set(Math.cos(a) * 0.168, y, Math.sin(a) * 0.168);
      rust.lookAt(Math.cos(a) * 2, y, Math.sin(a) * 2);
      can.add(rust);
    }
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 22), tin);
    lid.geometry.translate(0.155, 0, 0);
    lid.position.set(-0.155, 0.19, 0);
    lid.rotation.z = 0.7;
    can.add(lid);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.155, 22), mat(0x2a2620));
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 0.181;
    can.add(hole);
    can.add(weedTube([[0.15, 0.17, 0.06], [0.22, 0.08, 0.08], [0.21, -0.08, 0.05]], 0.013));
    can.add(drip(0.05, -0.24, 0.05));
    can.rotation.z = 0.35;
    g.add(can);
    return g;
  }

  // 🐟 12/24 每一種有自己的樣子（fishShapes.js；作者「魚類圖鑑都很簡單」）
  const own = !f.junk && buildFish(index, f, shiny);
  if (own) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, side: THREE.DoubleSide, ...(own.op ? { transparent: true, opacity: own.op } : {}), ...(f.glow ? { emissive: f.glow, emissiveIntensity: (f.legend ? 0.22 : 0.14) * (new THREE.Color(f.color).getHSL({}).l < 0.3 ? 0.3 : 1) } : {}) });
    const body = new THREE.Mesh(own.body, m);
    const tail = new THREE.Mesh(own.tail, m);
    tail.position.set(own.tailX, own.tailY, 0);
    g.add(body, tail);
    if (own.soft) {
      // 🐟 翻車魚：往上舉，圓身體在頭頂上方；底下的長鰭舉起來時半透明（作者 12/5）
      const low = new THREE.Mesh(own.soft, m);
      low.userData.holdSoft = true;
      g.add(low);
      g.userData.hold = { up: true };
    }
    g.userData.low = own.low;
    if (own.hold) g.userData.hold = own.hold; // 舉在頭上時的位置（不要碰到臉）
    if (shiny) addSparkle(g);
    g.userData.tail = tail;
    return g;
  }
  // ⛵ 船釣限定：🦭 小海豹、🐳 藍鯨寶寶（不是魚的樣子，另外做）
  if (f.shape === 'seal' || f.shape === 'whale') {
    const whale = f.shape === 'whale';
    const skin = mat(f.color, glow);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 16), skin);
    body.scale.set(1.05, whale ? 0.6 : 0.5, whale ? 0.55 : 0.45);
    g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), mat(whale ? 0xf2f4fa : 0xe8e2d8));
    belly.scale.set(0.95, 0.38, 0.42);
    belly.position.set(0.05, -0.12, 0);
    g.add(belly);
    // 尾巴：兩片圓圓的
    const tail = new THREE.Group();
    for (const sd of [-1, 1]) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), skin);
      fl.scale.set(0.9, 0.25, 0.7);
      fl.position.set(-0.08, whale ? 0.06 : 0, sd * 0.12);
      fl.rotation.y = sd * 0.5;
      tail.add(fl);
    }
    tail.position.x = -0.55;
    g.add(tail);
    // 小手（前鰭）
    for (const sd of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), skin);
      fin.scale.set(1, 0.3, 0.6);
      fin.position.set(0.1, -0.16, sd * 0.25);
      fin.rotation.x = sd * 0.6;
      g.add(fin);
    }
    // 臉：大眼睛、亮點、腮紅；海豹多鼻子、鬍鬚
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(0x1c1410, { roughness: 0.2 }));
      eye.position.set(0.4, 0.08, 0.13 * sd);
      g.add(eye);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      shine.position.set(0.44, 0.1, 0.15 * sd);
      g.add(shine);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9fb8 }));
      blush.scale.set(0.5, 0.6, 1);
      blush.position.set(0.38, -0.02, 0.2 * sd);
      g.add(blush);
    }
    if (whale) {
      // 頭頂小噴水
      const wm = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.85 });
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 8), wm);
      col.position.set(0.15, 0.4, 0);
      g.add(col);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), wm);
        d.position.set(0.15 + Math.cos(a) * 0.08, 0.52, Math.sin(a) * 0.08);
        g.add(d);
      }
      body.material.emissiveIntensity = 0.35;
    } else {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0x3a2a24));
      nose.position.set(0.52, 0.0, 0);
      g.add(nose);
      const wh = mat(0x6a5a50);
      for (const sd of [-1, 1])
        for (const k of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 4), wh);
          w.rotation.z = Math.PI / 2;
          w.rotation.y = sd * (0.4 + k * 0.15);
          w.position.set(0.52, -0.03 + k * 0.02, sd * 0.08);
          g.add(w);
        }
    }
    g.userData.tail = tail;
    return g;
  }

  // 身體（圓圓的橢球）
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), mat(f.color, glow));
  body.scale.set(1, 0.48, 0.3);
  g.add(body);
  // 淺色肚子
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 10),
    mat(new THREE.Color(f.color).lerp(new THREE.Color(0xffffff), 0.55).getHex(), glow),
  );
  belly.scale.set(0.9, 0.3, 0.27);
  belly.position.set(0.02, -0.08, 0);
  g.add(belly);
  // 錦鯉的花紋
  if (f.patch) {
    for (const [x, y, s] of [[0.18, 0.1, 0.17], [-0.15, 0.08, 0.2], [0.0, 0.14, 0.12]]) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), mat(f.patch));
      spot.scale.set(1.2, 0.6, 0.32);
      spot.position.set(x, y, 0);
      g.add(spot);
    }
  }
  // 尾巴（扁扁的三角）
  const finColor = f.fin ?? new THREE.Color(f.color).multiplyScalar(0.85).getHex();
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 4), mat(finColor, glow));
  tail.rotation.z = -Math.PI / 2; // 尖的那頭接身體、寬的那頭在後面（11/07：原本反過來，看起來怪）
  tail.scale.set(1, 1, 0.22);
  tail.position.x = -0.6;
  g.add(tail);
  // 背鰭
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 3), mat(finColor, glow));
  fin.scale.set(1.3, 1, 0.2);
  fin.position.set(0.02, 0.27, 0);
  g.add(fin);
  // 眼睛（小黑點＋反光）
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0x1c1410, { roughness: 0.2 }));
    eye.position.set(0.33, 0.05, 0.135 * side);
    g.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.35, 0.07, 0.17 * side);
    g.add(shine);
  }
  // ⛵ 船釣限定的魚：換一下比例和鰭
  if (f.shape === 'shark') {
    fin.scale.set(2.2, 2.6, 0.3); // 高高的背鰭
    fin.position.y = 0.42;
    tail.scale.set(1.6, 1.8, 0.22);
    body.scale.set(1.15, 0.42, 0.3);
  } else if (f.shape === 'mola') {
    body.scale.set(0.8, 0.85, 0.22); // 圓圓扁扁、尾巴很短
    belly.scale.set(0.7, 0.55, 0.2);
    fin.scale.set(1.6, 2.6, 0.2);
    fin.position.set(-0.15, 0.55, 0);
    const anal = fin.clone();
    anal.rotation.z = Math.PI;
    anal.position.set(-0.15, -0.55, 0);
    anal.userData.holdSoft = true; // 舉起來時這片變半透明、可以跟身體重疊（不算進高度）
    g.add(anal);
    tail.scale.set(0.5, 1.6, 0.2);
    tail.position.x = -0.42;
    // 🐟 12/5 施工區 16：翻車魚又高又大，舉在頭上下面的鰭會蓋住臉 → 整條往上舉
    g.userData.hold = { up: true }; // 作者 12/5：往上舉，圓身體在頭頂上方；底下的尖鰭半透明、可以跟身體重疊（不然太高）
  } else if (f.shape === 'ribbon') {
    body.scale.set(2.4, 0.22, 0.12); // 長長的帶子，背上一整排紅鰭
    belly.scale.set(2.2, 0.12, 0.1);
    fin.visible = false;
    const red = mat(finColor, glow);
    for (let k = 0; k < 14; k++) {
      const r = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 3), red);
      r.scale.z = 0.3;
      r.position.set(1.05 - k * 0.16, 0.15, 0);
      g.add(r);
    }
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 3), red);
    crest.position.set(1.0, 0.32, 0);
    crest.rotation.z = -0.4;
    g.add(crest);
    tail.position.x = -1.25;
    tail.scale.set(0.5, 0.5, 0.2);
    g.children.forEach((c) => {
      if (c.geometry?.type === 'SphereGeometry' && c !== body && c !== belly) c.position.x += 0.7; // 眼睛移到頭
    });
  } else if (f.shape === 'mahi') {
    body.scale.set(1.15, 0.5, 0.26); // 額頭方方的
    fin.scale.set(4.5, 0.8, 0.2);
    fin.position.set(-0.05, 0.25, 0);
  }
  // 🎣 釣竿限定魚（作者 11/30：用特殊釣竿才釣得到，尺寸要夠大）
  const moveEyes = (dx) =>
    g.children.forEach((c) => {
      if (c.geometry?.type === 'SphereGeometry' && c !== body && c !== belly && Math.abs(c.position.x - 0.34) < 0.05) c.position.x += dx;
    });
  if (f.shape === 'bamboo') {
    // 🎋 竹節魚（釣竿限定；作者 12/1 改名，避免跟 ★2 竹葉魚撞名）：身體像一片細長的竹葉（兩頭尖、中間一條葉脈），
    //   背鰭、尾巴、胸鰭都是一片片竹葉，頭上插著兩片小竹葉；大眼睛＋反光
    const leafShape = (L, W) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.bezierCurveTo(L * 0.3, W, L * 0.75, W * 0.8, L, 0);
      sh.bezierCurveTo(L * 0.75, -W * 0.8, L * 0.3, -W, 0, 0);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 14 });
      geo.translate(0, 0, -0.006);
      return geo;
    };
    const light = new THREE.Color(f.color).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    const dark = new THREE.Color(f.color).multiplyScalar(0.62).getHex();
    const leafM = mat(f.fin ?? dark, { side: THREE.DoubleSide });
    body.scale.set(1.3, 0.36, 0.22); // 細長
    belly.scale.set(1.15, 0.2, 0.2);
    belly.material.color.setHex(light);
    // 中間的葉脈＋斜斜的小葉脈（作者 11/30「葉脈中間怎麼消失」→ 貼著身體表面彎，整條都看得到）
    const vein = mat(light);
    const RX = 0.65, RY = 0.18, RZ = 0.11; // 身體的半長、半高、半厚
    const surfZ = (x, y) => RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2)) + 0.004;
    for (const sd of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const x = -0.56 + k * 0.065;
        pts.push(new THREE.Vector3(x, 0.02, surfZ(x, 0.02) * sd));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.008, 5), vein));
      for (let k = 0; k < 5; k++) {
        for (const up of [-1, 1]) {
          const x0 = -0.4 + k * 0.17;
          const seg = [0, 1, 2].map((j) => {
            const x = x0 - j * 0.03;
            const y = 0.02 + up * j * 0.035;
            return new THREE.Vector3(x, y, surfZ(x, y) * sd);
          });
          g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg), 6, 0.005, 4), vein));
        }
      }
    }
    // 背鰭：一片豎起來、往後倒的竹葉
    fin.visible = false;
    const dorsal = new THREE.Mesh(leafShape(0.5, 0.09), leafM);
    dorsal.rotation.z = Math.PI - 0.35;
    dorsal.position.set(0.2, 0.15, 0);
    g.add(dorsal);
    // 尾巴：兩片竹葉分叉
    tail.visible = false;
    for (const up of [-1, 1]) {
      const t2 = new THREE.Mesh(leafShape(0.42, 0.09), leafM);
      t2.rotation.z = Math.PI + up * 0.45;
      t2.position.set(-0.6, 0, 0);
      g.add(t2);
    }
    // 胸鰭：兩側各一片小竹葉
    for (const sd of [-1, 1]) {
      const pec = new THREE.Mesh(leafShape(0.22, 0.05), leafM);
      pec.rotation.set(sd * 0.9, 0, Math.PI + 0.5);
      pec.position.set(0.25, -0.08, 0.1 * sd);
      g.add(pec);
    }
    // 頭上插兩片小竹葉
    for (const [a, l] of [[1.2, 0.2], [0.75, 0.16]]) {
      const lf = new THREE.Mesh(leafShape(l, 0.04), mat(light, { side: THREE.DoubleSide }));
      lf.rotation.z = a;
      lf.position.set(0.42, 0.13, 0);
      g.add(lf);
    }
    // 大一點的眼睛＋反光
    g.children.forEach((c) => {
      if (c.geometry?.type === 'SphereGeometry' && c !== body && c !== belly && Math.abs(c.position.x - 0.34) < 0.05) {
        c.position.x += 0.18;
        c.scale.multiplyScalar(c.geometry.parameters.radius > 0.03 ? 1.25 : 1.4);
      }
    });
    // 粉紅腮紅＋小嘴巴
    for (const sd of [-1, 1]) {
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: 0xff9ab8, transparent: true, opacity: 0.75 }));
      bl.position.set(0.47, -0.04, 0.085 * sd);
      bl.rotation.y = sd > 0 ? 0.5 : Math.PI - 0.5;
      g.add(bl);
    }
    const mouthGeo = new THREE.TorusGeometry(0.025, 0.006, 5, 12, Math.PI);
    mouthGeo.rotateX(Math.PI / 2);
    mouthGeo.rotateZ(Math.PI / 2);
    const mouth = new THREE.Mesh(mouthGeo, mat(0x23401f));
    mouth.position.set(0.63, -0.03, 0);
    g.add(mouth);
  } else if (f.shape === 'blade') {
    // ⚪ 銀光刀魚：細長、銀亮、尖嘴、尾巴分叉
    body.scale.set(1.9, 0.3, 0.15);
    body.material.metalness = 0.7;
    body.material.roughness = 0.25;
    belly.scale.set(1.7, 0.16, 0.13);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 8), mat(f.color, { metalness: 0.7, roughness: 0.25 }));
    snout.rotation.z = -Math.PI / 2;
    snout.position.x = 1.12;
    g.add(snout);
    fin.scale.set(6, 0.9, 0.15);
    fin.position.set(-0.1, 0.17, 0);
    tail.scale.set(1.2, 2.2, 0.15);
    tail.position.x = -1.0;
    moveEyes(0.5);
  } else if (f.shape === 'koi') {
    // 🌟 黃金錦鯉：大大的飄逸尾巴、胸鰭、短鬍鬚
    tail.scale.set(1.8, 2.2, 0.16);
    tail.position.x = -0.72;
    fin.scale.set(3.2, 1.4, 0.18);
    for (const sd of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 3), mat(finColor, glow));
      pec.scale.set(1, 1, 0.2);
      pec.rotation.set(0.6 * sd, 0, Math.PI / 2 + 0.6);
      pec.position.set(0.1, -0.12, 0.15 * sd);
      g.add(pec);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.005, 0.16, 5), mat(finColor, glow));
      bar.rotation.z = Math.PI / 2 + 0.6;
      bar.position.set(0.52, -0.1, 0.05 * sd);
      g.add(bar);
    }
  } else if (f.shape === 'angler') {
    // 🏮 黃金燈籠鮟鱇：圓滾滾的大頭、大嘴巴＋小尖牙、頭上吊著一顆會發光的小燈籠
    body.scale.set(0.95, 0.72, 0.6);
    belly.scale.set(0.85, 0.5, 0.55);
    belly.position.y = -0.14;
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3a1a10));
    mouth.rotation.z = -Math.PI / 2;
    mouth.scale.set(1, 0.5, 1.25);
    mouth.position.set(0.44, -0.08, 0);
    g.add(mouth);
    const tooth = mat(0xfff8e8);
    for (let k = 0; k < 7; k++) {
      const z = -0.18 + k * 0.06;
      const tt = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), tooth);
      tt.rotation.z = Math.PI;
      tt.position.set(0.5 - Math.abs(z) * 0.3, 0.0, z);
      g.add(tt);
    }
    const stalk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.15, 0.34, 0), new THREE.Vector3(0.32, 0.62, 0), new THREE.Vector3(0.58, 0.55, 0)]), 10, 0.015, 5), mat(finColor));
    g.add(stalk);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(0xfff0a0, { emissive: 0xffd040, emissiveIntensity: 2 }));
    bulb.position.set(0.6, 0.48, 0);
    g.add(bulb);
    fin.scale.set(2, 1.2, 0.18);
    fin.position.set(-0.15, 0.36, 0);
    tail.position.x = -0.62;
    g.children.forEach((c) => {
      if (c.geometry?.type === 'SphereGeometry' && c !== body && c !== belly && c !== bulb && Math.abs(c.position.x - 0.34) < 0.05) c.position.set(c.position.x - 0.02, c.position.y + 0.15, c.position.z * 1.6);
    });
  } else if (f.shape === 'ray') {
    // 🌌 星河魟魚（作者 11/30：要像參考圖那種「圓圓的、會笑」的可愛魟魚，星空配色）
    //   圓頭＋兩片往後彎的大翅膀、淺色肚子、頭前一對小角、大眼睛＋微笑＋腮紅、背上白點和小星星、細長尾巴
    body.visible = false;
    belly.visible = false;
    fin.visible = false;
    tail.visible = false;
    g.children.forEach((c) => {
      if (c.geometry?.type === 'SphereGeometry' && c !== body && c !== belly && Math.abs(c.position.x - 0.34) < 0.05) c.visible = false; // 原本的眼睛
    });
    const out = new THREE.Shape(); // 從上面看：x 往前、y 是左右
    out.moveTo(0.5, 0);
    out.bezierCurveTo(0.5, 0.2, 0.35, 0.3, 0.2, 0.36);
    out.bezierCurveTo(0.05, 0.5, -0.1, 0.8, -0.3, 0.95); // 翅膀往後彎
    out.bezierCurveTo(-0.32, 0.8, -0.3, 0.55, -0.35, 0.35);
    out.bezierCurveTo(-0.42, 0.22, -0.5, 0.12, -0.55, 0);
    out.bezierCurveTo(-0.5, -0.12, -0.42, -0.22, -0.35, -0.35);
    out.bezierCurveTo(-0.3, -0.55, -0.32, -0.8, -0.3, -0.95);
    out.bezierCurveTo(-0.1, -0.8, 0.05, -0.5, 0.2, -0.36);
    out.bezierCurveTo(0.35, -0.3, 0.5, -0.2, 0.5, 0);
    const ext = (h, bev) => {
      const geo = new THREE.ExtrudeGeometry(out, { depth: h, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 24 });
      geo.rotateX(-Math.PI / 2); // 平躺：厚度變成上下
      return geo;
    };
    const top = new THREE.Mesh(ext(0.06, 0.05), mat(f.color, glow));
    top.position.y = 0.0;
    g.add(top);
    const under = new THREE.Mesh(ext(0.02, 0.03), mat(f.under ?? 0xf2e6cf)); // 淺色肚子（不用 patch：patch 會長出錦鯉花紋）
    under.scale.set(0.97, 1, 0.97);
    under.position.y = -0.05;
    g.add(under);
    // 中間的身體稍微鼓起來
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12), mat(f.color, glow));
    hump.scale.set(1.25, 0.2, 0.95);
    hump.position.set(0.05, 0.065, 0);
    g.add(hump);
    // 頭前面一對小角（圓圓的）
    for (const sd of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), mat(f.color, glow));
      horn.rotation.z = -Math.PI / 2;
      horn.rotation.y = sd * 0.5;
      horn.position.set(0.52, 0.07, 0.17 * sd);
      g.add(horn);
    }
    // 大眼睛＋反光、微笑、腮紅
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(0x14121e, { roughness: 0.2 }));
      eye.scale.set(0.8, 1, 1);
      eye.position.set(0.36, 0.15, 0.13 * sd);
      g.add(eye);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hl.position.set(0.4, 0.2, 0.13 * sd + 0.02);
      g.add(hl);
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.035, 14), new THREE.MeshBasicMaterial({ color: 0xff9ab8, transparent: true, opacity: 0.7 }));
      blush.rotation.x = -Math.PI / 2;
      blush.position.set(0.32, 0.14, 0.22 * sd);
      g.add(blush);
    }
    const smileGeo = new THREE.TorusGeometry(0.05, 0.009, 6, 16, Math.PI);
    smileGeo.rotateZ(-Math.PI / 2); // 弧往前（頭的方向）鼓
    smileGeo.rotateX(-Math.PI / 2); // 平貼在背上
    const smile = new THREE.Mesh(smileGeo, mat(0x14121e));
    smile.position.set(0.4, 0.14, 0);
    g.add(smile);
    // 背上的白點和小星星（星空）
    const dotM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const starM = new THREE.MeshBasicMaterial({ color: 0xfff2a8 });
    const spots = [[-0.05, 0.45, 0.03], [-0.15, 0.6, 0.025], [-0.22, 0.78, 0.02], [0.05, 0.3, 0.025], [-0.25, 0.4, 0.03], [-0.1, 0.18, 0.02], [-0.32, 0.2, 0.025]];
    for (const [x, z, r] of spots)
      for (const sd of [-1, 1]) {
        const dt = new THREE.Mesh(new THREE.CircleGeometry(r, 12), dotM);
        dt.rotation.x = -Math.PI / 2;
        dt.position.set(x, 0.13, z * sd);
        g.add(dt);
      }
    for (const [x, z] of [[-0.02, 0.55], [-0.28, 0.6], [0.1, 0.42], [-0.18, -0.3], [-0.35, -0.5], [0.0, -0.62]]) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), starM);
      st.scale.set(1, 0.5, 1);
      st.position.set(x, 0.135, z);
      g.add(st);
    }
    // 細長、微微彎的尾巴
    const tl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.5, 0.04, 0), new THREE.Vector3(-0.85, 0.08, 0.06), new THREE.Vector3(-1.2, 0.18, 0.02)]), 12, 0.022, 6), mat(f.color, glow));
    g.add(tl);
  } else if (f.shape === 'antler') {
    // 🦌 馴鹿角魚：頭上一對鹿角、紅鼻子
    const brown = mat(0x8a5a32);
    for (const sd of [-1, 1]) {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.3, 6), brown);
      main.position.set(0.28, 0.36, 0.07 * sd);
      main.rotation.set(0.35 * sd, 0, -0.3);
      g.add(main);
      for (const [y, l] of [[0.42, 0.13], [0.5, 0.1]]) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, l, 5), brown);
        br.position.set(0.33, y, 0.09 * sd);
        br.rotation.set(0.3 * sd, 0, -1.1);
        g.add(br);
      }
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xff3030, { emissive: 0xff2020, emissiveIntensity: 0.8 }));
    nose.position.set(0.5, 0.0, 0);
    g.add(nose);
  }
  // 🐉 傳說之魚：長鬍鬚＋頭上一對小角，發光更強
  if (f.legend) {
    const gold = mat(f.glow ?? 0xffd060, { emissive: f.glow ?? 0xffd060, emissiveIntensity: 0.9 });
    for (const side of [-1, 1]) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.55, 5), gold);
      whisker.rotation.z = Math.PI / 2 + 0.35;
      whisker.rotation.y = 0.5 * side;
      whisker.position.set(0.55, -0.05, 0.15 * side);
      g.add(whisker);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 6), gold);
      horn.rotation.z = -0.5;
      horn.position.set(0.28, 0.27, 0.06 * side);
      g.add(horn);
    }
    body.material.emissiveIntensity = 0.9;
  }
  // ✨ 異色魚：身邊一圈小亮片
  if (shiny && !f0.junk) addSparkle(g);
  // ⚡ 作者 11/30「不能增加卡頓」：零件多的新魚（葉脈、白點、牙齒⋯）合成幾塊再畫，只有會擺動的尾巴分開
  if (MERGE_SHAPES.has(f.shape)) {
    for (const c of [...g.children]) if (!c.visible && c !== tail) g.remove(c);
    mergeStatic(g, (o) => o === tail, { keepShadow: true });
  }
  g.userData.tail = tail;
  return g;
}
/** ✨ 異色魚身邊的小亮片 */
function addSparkle(g) {
  const sp = new THREE.MeshBasicMaterial({ color: 0xfff6c0 });
  for (const [x, y, z] of [[0.45, 0.32, 0.12], [-0.2, 0.38, -0.1], [0.1, -0.32, 0.14], [-0.5, 0.2, 0.1], [0.62, -0.1, -0.12]]) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), sp);
    star.position.set(x, y, z);
    star.scale.set(0.6, 1.4, 0.6);
    g.add(star);
  }
  g.userData.shiny = true;
}
const MERGE_SHAPES = new Set(['bamboo', 'blade', 'koi', 'angler', 'ray', 'antler']);

/** ✨ 異色魚的顏色：有寫 shiny 的照寫的，沒寫的把色相轉半圈、亮一點 */
export function shinyLook(f) {
  if (f.shiny) return f.shiny;
  const rot = (hex) => {
    const c = new THREE.Color(hex);
    const hsl = {};
    c.getHSL(hsl);
    return new THREE.Color().setHSL((hsl.h + 0.5) % 1, Math.min(1, hsl.s + 0.35), Math.min(0.75, Math.max(0.45, hsl.l))).getHex();
  };
  return { color: rot(f.color), ...(f.patch ? { patch: rot(f.patch) } : {}), glow: f.glow ? rot(f.glow) : undefined };
}

/** 依公分數算出模型縮放（比真實略大一點，比較看得清楚） */
// 超過 130 公分的傳說之魚放大得慢一點，不然會把整個畫面擋住
export const fishScale = (cm) => (cm <= 130 ? Math.max(0.18, (cm / 100) * 1.3) : 1.69 + ((cm - 130) / 100) * 0.55);

/**
 * 舉魚時的位置微調（魚身長度單位，會乘上縮放）。
 * 大部分的魚放在頭頂正中間；像翻車魚這種又高又大的，userData.hold.up＝往上舉到身體在頭頂上方；holdSoft 的尖鰭半透明、可以跟人重疊。
 */
const _hb = new THREE.Box3();
export function applyHoldOffset(mesh, scale) {
  const h = mesh.userData.hold;
  mesh.position.set(0, 0, 0);
  if (h?.up) {
    // 量一次整條魚的大小（換魚時才算，不是每幀）：最下面貼齊舉的位置、左右置中
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3();
    mesh.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.holdSoft) {
        // 底下的尖鰭：半透明、不算高度（材質複製一份，湖裡、魚缸的不受影響；換魚時 disposeFishMesh 會一起釋放）
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.4;
        o.material.depthWrite = false;
        return;
      }
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(_hb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    mesh.position.set(-(box.min.x + box.max.x) / 2, -box.min.y + 0.05, 0);
  } else {
    if (h) mesh.position.set(h.x * scale, h.y * scale, h.z * scale);
    if (mesh.userData.low) mesh.position.y = Math.max(mesh.position.y, mesh.userData.low * scale - 0.2); // 📏 12/24 很大的魚往上抬，貼著頭頂、不蓋住臉
  }
}

/** 🧹 施工區 19：換掉舉著的魚時把舊模型的幾何、材質從顯示卡清掉（每條魚都是新建的，沒有共用） */
export function disposeFishMesh(obj) {
  const shared = !!obj.userData.sharedMat; // ♻️ 垃圾模型的材質是地上垃圾共用的，不能釋放（只放掉形狀）
  obj.traverse((o) => {
    o.geometry?.dispose?.();
    if (shared && !o.userData.ownMat) return;
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      m.map?.dispose?.();
      m.dispose();
    }
  });
}

/**
 * ♻️ 12/11 釣起來的東西：一般是魚；垃圾就照伺服器說的那一件（跟放進垃圾袋的一樣）。
 * 🍾 漂流瓶用原本的模型；其他用地上垃圾的模型放大（12/24 起跟地上、圖鑑同一個樣子）。
 */
export function createCatchMesh(index, shiny = false, trash) {
  const f = FISH[index];
  if (!f?.junk || !TRASH_BY_ID[trash] || (trash === 'glass_bottle' && f.glass)) return createFishMesh(index, shiny);
  const g = new THREE.Group();
  const m = buildTrashModel(trash);
  const own = TRASH_SHAPED.includes(trash);
  m.rotation.x = own ? 0.12 : 0.9; // 有臉的立著舉，臉朝前； 地上的垃圾是平躺的 → 立起來朝鏡頭，比較看得清楚
  // 地上的垃圾有大有小（輪胎很大、手機很小）→ 最長的一邊統一放大到跟釣起來的靴子差不多（換東西時才算一次）
  const box = new THREE.Box3().setFromObject(m);
  const sz = box.getSize(new THREE.Vector3());
  const k = 0.85 / Math.max(sz.x, sz.y, sz.z, 0.01);
  m.scale.setScalar(k);
  const h = sz.y * k;
  m.position.copy(box.getCenter(sz)).multiplyScalar(-k); // 置中
  if (own) m.position.y += Math.max(0, h / 2 - 0.14); // 高的往上抬，不要壓到頭、蓋住臉
  g.add(m);
  g.userData.sharedMat = true;
  return g;
}
