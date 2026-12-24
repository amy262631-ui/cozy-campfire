import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildSea } from './seaModels.js';

/**
 * 🦐 水中生物的小模型（12/11；規則在 game/aquatic.js）
 *   buildClamSpot(rand)   摸蜆仔的點：水邊一小片濕沙、一圈漣漪、冒泡泡，沙裡露出半顆蜆（可以摸的時候才看得到）
 *   buildCagePost()       放籠點：碼頭邊一根小木樁＋繩圈（還沒放籠子時）
 *   buildCageBuoy(ready)  放了籠子：水面一顆紅白浮標＋繩子；可以收的時候浮標上冒星星（userData.ready 切換）
 *   buildAquaCreature(id) 蝦蟹缸裡的小生物（蝦、龍蝦、蜆；12/25 螃蟹、水母）
 *   buildNightHalo()      🔦 夜間照水：水面上一圈淡淡的光（發光生物底下、自己腳邊的手電筒光）
 */
const soft = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

export function buildClamSpot(rand) {
  const g = new THREE.Group();
  const wet = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16), soft(0x5a4e3c, { roughness: 0.3 }));
  wet.rotation.x = -Math.PI / 2;
  wet.position.y = 0.01;
  g.add(wet);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.33, 24), new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);
  const ripe = new THREE.Group();
  // 半埋在沙裡的蜆（上下兩片殼）
  for (let k = 0; k < 2; k++) {
    const c = new THREE.Group();
    c.position.set((rand() - 0.5) * 0.25, 0.02, (rand() - 0.5) * 0.25);
    c.rotation.y = rand() * Math.PI * 2;
    const shellM = soft(k ? 0x6a5a48 : 0x4a4438, { roughness: 0.35 });
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), shellM);
    top.scale.set(1.1, 0.5, 0.9);
    top.rotation.x = -0.3;
    c.add(top);
    for (let r = 0; r < 3; r++) {
      const line = new THREE.Mesh(new THREE.TorusGeometry(0.03 + r * 0.012, 0.003, 4, 16, Math.PI), soft(0x2a2420));
      line.rotation.set(-Math.PI / 2 - 0.3, 0, 0);
      line.position.y = 0.008;
      c.add(line);
    }
    ripe.add(c);
  }
  // 泡泡（3 顆，往上排）
  const bub = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.55, roughness: 0.05 });
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.025 - k * 0.005, 8, 6), bub);
    b.position.set(0.05 + k * 0.02, 0.06 + k * 0.07, -0.02);
    b.userData.bubble = k;
    ripe.add(b);
  }
  g.add(ripe);
  return { group: g, ripe };
}

export function buildCagePost() {
  const g = new THREE.Group();
  const wood = soft(0x7a5236, { roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.7, 8), wood);
  post.position.y = -0.05;
  g.add(post);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 14), soft(0xd8c08a));
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.2;
  g.add(rope);
  return g;
}

export function buildCageBuoy() {
  const g = new THREE.Group();
  const float = new THREE.Group();
  g.add(float);
  const red = soft(0xd8302a, { roughness: 0.4 });
  const white = soft(0xfaf6ee, { roughness: 0.4 });
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red);
  float.add(top);
  const bot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white);
  float.add(bot);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), soft(0x2a2420));
  pole.position.y = 0.16;
  float.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide }));
  flag.position.set(0.05, 0.24, 0);
  float.add(flag);
  // 可以收了：浮標上一圈金色星星光
  const star = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.18, 20), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  star.rotation.x = -Math.PI / 2;
  star.position.y = 0.02;
  star.visible = false;
  g.add(star);
  g.userData.setReady = (r) => (star.visible = r);
  g.userData.bob = (t) => {
    float.position.y = Math.sin(t * 1.6) * 0.025;
    float.rotation.z = Math.sin(t * 1.1) * 0.08;
    if (star.visible) star.material.opacity = 0.35 + Math.sin(t * 3) * 0.25;
  };
  return g;
}

/** 蝦蟹缸裡的小生物（約 0.1 大；頭朝 +x） */
export function buildAquaCreature(item) {
  const sea = buildSea(item); // 🦐 12/24 每一種有自己的樣子（seaModels.js）；水母照舊會一縮一放
  if (sea) return sea;
  const g = new THREE.Group();
  const col = item?.color ?? 0xc8402a;
  if (item?.type === 'clam') {
    const m = soft(col, { roughness: 0.35, ...(item.id === 'aq_goldclam' ? { metalness: 0.5, emissive: 0x6a4400, emissiveIntensity: 0.3 } : {}) });
    for (const s of [1, -1]) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m);
      h.scale.set(1.15, 0.45, 0.95);
      h.rotation.x = s > 0 ? -0.2 : Math.PI + 0.2;
      h.position.y = 0.018;
      g.add(h);
    }
    return g;
  }
  if (item?.type === 'crab') return buildCrab(item, col);
  if (item?.type === 'jelly') return buildJelly(item, col);
  const glass = item?.id === 'aq_glassshrimp';
  const rainbow = item?.id === 'aq_rainbowshrimp';
  const m = soft(col, glass ? { transparent: true, opacity: 0.45, roughness: 0.1 } : rainbow ? { emissive: 0x6a2a8a, emissiveIntensity: 0.35 } : {});
  // 身體：一節一節往後變細、尾巴扇形
  for (let k = 0; k < 5; k++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.022 - k * 0.003, 10, 8), m);
    seg.position.set(0.02 - k * 0.022, 0.03 + Math.sin(k * 0.6) * 0.008, 0);
    seg.scale.set(1.1, 0.9, 0.9);
    g.add(seg);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.03, 6), m);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-0.1, 0.03, 0);
  tail.scale.z = 0.4;
  g.add(tail);
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.07, 4), m);
    ant.rotation.z = -1.1;
    ant.rotation.y = s * 0.3;
    ant.position.set(0.065, 0.05, s * 0.01);
    g.add(ant);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), soft(0x1a1210));
    eye.position.set(0.042, 0.04, s * 0.01);
    g.add(eye);
    if (item?.id === 'aq_crayfish') {
      // 🦞 兩隻大鉗子
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), m);
      claw.scale.set(1.6, 0.7, 0.8);
      claw.position.set(0.06, 0.028, s * 0.028);
      g.add(claw);
    }
  }
  return g;
}

/** 🦀 螃蟹（約 0.12 寬；正面朝 +z，橫著走＝沿 x） */
function buildCrab(item, col) {
  const g = new THREE.Group();
  const glow = item.id === 'aq_mooncrab';
  const m = soft(col, glow ? { emissive: 0x3a7ad8, emissiveIntensity: 0.7, roughness: 0.3 } : { roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), m);
  body.scale.set(1.35, 0.55, 1);
  body.position.y = 0.035;
  g.add(body);
  const legGeo = new THREE.CylinderGeometry(0.004, 0.003, 0.05, 4);
  const legs = [];
  for (const sx of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const leg = new THREE.Mesh(legGeo, m);
      leg.position.set(sx * 0.055, 0.022, -0.02 + k * 0.02);
      leg.rotation.z = sx * 1.0;
      g.add(leg);
      legs.push(leg);
    }
  for (const sx of [-1, 1]) {
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), m);
    claw.scale.set(1, 0.8, 1.5);
    claw.position.set(sx * 0.045, 0.04, 0.05);
    g.add(claw);
    if (item.id === 'aq_mittencrab') {
      // 毛蟹：鉗子上一團毛
      const fur = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), soft(0x3a3024, { roughness: 1 }));
      fur.position.set(sx * 0.045, 0.034, 0.035);
      g.add(fur);
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), soft(0x1a1210));
    eye.position.set(sx * 0.014, 0.068, 0.03);
    g.add(eye);
  }
  g.userData.legs = legs;
  return g;
}

/** 🪼 水母（傘約 0.1 寬；userData.pulse(t) 一縮一放、觸手飄） */
function buildJelly(item, col) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, transparent: true, opacity: 0.7, roughness: 0.2, depthWrite: false });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m);
  bell.position.y = 0.06;
  g.add(bell);
  if (item.id === 'aq_peachjelly') {
    // 桃花水母：傘上四片小花瓣的紋路
    for (let k = 0; k < 4; k++) {
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), soft(0xff7aa8, { emissive: 0xff5a90, emissiveIntensity: 0.4 }));
      pet.position.set(Math.sin((k * Math.PI) / 2) * 0.022, 0.1, Math.cos((k * Math.PI) / 2) * 0.022);
      pet.scale.y = 0.4;
      g.add(pet);
    }
  }
  if (item.id === 'aq_starjelly')
    for (let k = 0; k < 6; k++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const a = k * 1.05;
      dot.position.set(Math.sin(a) * 0.035, 0.08 + (k % 2) * 0.015, Math.cos(a) * 0.035);
      g.add(dot);
    }
  // 小臉＋傘邊一圈花邊（12/24 作者：圖鑑太簡單）
  const face = new THREE.Group();
  const dk = new THREE.MeshBasicMaterial({ color: 0x2a2030 });
  const pk = new THREE.MeshBasicMaterial({ color: 0xff8fae });
  const wt = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sg = new THREE.SphereGeometry(1, 8, 6);
  const put = (mt, x, y, z, a, b, c) => {
    const e = new THREE.Mesh(sg, mt);
    e.position.set(x, y, z);
    e.scale.set(a, b, c);
    face.add(e);
  };
  for (const s of [-1, 1]) put(dk, s * 0.016, 0.078, 0.0465, 0.0058, 0.0066, 0.004), put(wt, s * 0.016 - 0.0018, 0.0805, 0.0502, 0.002, 0.002, 0.0015), put(pk, s * 0.028, 0.07, 0.0425, 0.0065, 0.004, 0.003);
  put(dk, 0, 0.0705, 0.0492, 0.0042, 0.0014, 0.002);
  g.add(mergeStatic(face));
  const rim = new THREE.Group();
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const e = new THREE.Mesh(sg, m);
    e.position.set(Math.sin(a) * 0.048, 0.06, Math.cos(a) * 0.048);
    e.scale.set(0.011, 0.008, 0.011);
    rim.add(e);
  }
  g.add(mergeStatic(rim));
  const tm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false });
  const tents = [];
  const tGeo = new THREE.CylinderGeometry(0.0025, 0.001, 0.08, 4);
  tGeo.translate(0, -0.04, 0);
  for (let k = 0; k < 6; k++) {
    const t = new THREE.Mesh(tGeo, tm);
    const a = (k / 6) * Math.PI * 2;
    t.position.set(Math.sin(a) * 0.03, 0.06, Math.cos(a) * 0.03);
    g.add(t);
    tents.push(t);
  }
  const aurora = item.id === 'aq_aurorajelly';
  const c = new THREE.Color();
  g.userData.pulse = (time) => {
    const p = Math.sin(time * 2.4);
    bell.scale.set(1 + p * 0.12, 1 - p * 0.15, 1 + p * 0.12);
    for (let k = 0; k < tents.length; k++) tents[k].rotation.x = Math.sin(time * 1.8 + k) * 0.35;
    if (aurora) {
      c.setHSL((time * 0.08) % 1, 0.8, 0.65);
      m.color.copy(c);
      m.emissive.copy(c);
      tm.color.copy(c);
    }
  };
  return g;
}

let haloTex = null;
/** 水面一圈淡淡的光（材質每次新的、貼圖共用：拿掉時 dispose 材質就好，不要 dispose 貼圖） */
export function buildNightHalo(color = 0xbfe8ff, size = 0.9, opacity = 0.55) {
  if (!haloTex) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(cv);
    haloTex.colorSpace = THREE.SRGBColorSpace;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
