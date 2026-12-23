import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';

/**
 * 🦁 舞獅門口擺飾（作者 12/23 看過模擬圖；2/1～2/20 賣，買了永久）：坐著的舞獅＋一面小鼓，正面朝 +z
 *   平常：偶爾眨眼、尾巴輕輕搖。按 E 敲鼓（userData.dance()）：搖頭、張嘴，吐出「恭喜發財」紅條
 *   ⚡ 身體＋鼓、頭、下巴、眼皮、尾巴、鼓棒各合成一塊（不多做材質）
 */
const RED = 0xd8362e;
const GOLD = 0xf4b93a;
const CREAM = 0xfff4e0;
const PINK = 0xff9f9a;
const GREEN = 0x3f9d78;
const DARK = 0x2a1c18;
const TAU = Math.PI * 2;
const DX = 0.8; // 鼓的位置
const DZ = 0.22;
let MAT = null;
let scrollMat = null;
/** ⚡ 形狀只做一次，營地裡每一隻都共用同一份（12/23 作者「不要卡頓、不要增加記憶體」：24 隻從 58MB → 不到 1MB） */
const GEO = {};
const part = (name, make, mat = MAT) => {
  GEO[name] ??= make();
  const m = new THREE.Mesh(GEO[name], mat);
  m.userData.keepGeo = true; // 帳篷收起來時不要丟掉
  return m;
};
function shared() {
  MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0x3a1a10, emissiveIntensity: 0.35 });
  if (!scrollMat) {
    const c = document.createElement('canvas');
    c.width = 100;
    c.height = 310;
    const q = c.getContext('2d');
    q.fillStyle = '#d0302a';
    q.fillRect(0, 0, 100, 310);
    q.strokeStyle = '#f4c14a';
    q.lineWidth = 6;
    q.strokeRect(6, 6, 88, 298);
    q.fillStyle = '#ffd977';
    q.font = '900 58px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    q.textAlign = 'center';
    [...'恭喜發財'].forEach((s, i) => q.fillText(s, 50, 72 + i * 67));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    scrollMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  }
}

export function buildLion(g) {
  shared();
  const circle = (R, y, z = 0, x = 0) => (t) => [x + Math.cos(t * TAU) * R, y, z + Math.sin(t * TAU) * R];
  // ---- 身體＋腳＋鼓 ----
  g.add(part('body', () => {
  const b = kit();  b.ball(0.4, RED, 0, 0.42, -0.3, { s: [1, 1.02, 1.12], seg: 18, seg2: 11 });
  for (let k = 0; k < 3; k++) {
    const R = 0.415 - 0.018 * k * k;
    b.fur(16, 0.047, k % 2 ? GOLD : CREAM, (t) => {
      const a = -0.35 + t * (Math.PI + 0.75);
      return [Math.cos(a) * R, 0.42 + Math.sin(a) * R * 1.02, -0.16 - 0.2 * k];
    });
  }
  for (const s of [-1, 1]) {
    const x = s * 0.22;
    b.cyl(0.105, 0.125, 0.34, GOLD, x, 0.22, 0.1);
    b.fur(10, 0.043, CREAM, circle(0.12, 0.12, 0.1, x));
    b.ball(0.12, RED, x, 0.07, 0.16, { s: [1, 0.6, 1.25] });
    b.ball(0.14, RED, x * 1.7, 0.09, -0.12, { s: [1, 0.65, 1.4] });
    b.fur(9, 0.043, CREAM, circle(0.12, 0.17, -0.2, x * 1.7));
  }
  for (const a of [0.5, 2.6, 4.7]) b.cyl(0.02, 0.02, 0.28, 0x8d5f3a, DX + Math.cos(a) * 0.17, 0.13, DZ + Math.sin(a) * 0.17, { seg: 6 });
  b.add(new THREE.LatheGeometry([[0.17, 0], [0.225, 0.08], [0.235, 0.15], [0.225, 0.22], [0.17, 0.3]].map((p) => new THREE.Vector2(...p)), 22), RED, DX, 0.2, DZ);
  b.cyl(0.175, 0.175, 0.02, 0xfff0d2, DX, 0.505, DZ, { seg: 22 });
  b.fur(14, 0.015, GOLD, circle(0.18, 0.485, DZ, DX));
  return b.geo();
  }));
  // ---- 尾巴 ----
  const tail = part('tail', () => {
  const tl = kit();  tl.ball(0.1, CREAM, 0, 0.03, -0.02);
  tl.ball(0.075, GOLD, 0, 0.15, -0.07);
  tl.ball(0.05, RED, 0, 0.25, -0.09);
  return tl.geo();
  });
  tail.position.set(0, 0.59, -0.76);
  g.add(tail);
  // ---- 頭 ----
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.12);
  g.add(head);
  head.add(part('head', () => {
  const h = kit();  h.ball(0.42, RED, 0, 0.05, 0, { s: [1.12, 0.92, 0.92], seg: 20, seg2: 13 });
  h.fur(24, 0.088, CREAM, (t) => [Math.cos(t * TAU) * 0.485, 0.03 + Math.sin(t * TAU) * 0.42, -0.1]);
  h.fur(22, 0.057, GOLD, (t) => [Math.cos(t * TAU + 0.1) * 0.46, 0.04 + Math.sin(t * TAU + 0.1) * 0.4, 0]);
  h.ball(0.24, GOLD, 0, -0.07, 0.3, { s: [1.35, 0.55, 0.85], seg: 20 });
  h.ball(0.23, 0xa8231d, 0, -0.17, 0.27, { s: [1.2, 0.5, 0.75], seg: 18 });
  h.fur(13, 0.038, CREAM, (t) => {
    const a = t * Math.PI * 1.08 - 0.05;
    return [Math.cos(a) * 0.33, -0.115, 0.28 + Math.sin(a) * 0.205];
  });
  h.ball(0.085, RED, 0, 0.02, 0.49, { s: [1.35, 0.8, 0.8] });
  for (const s of [-1, 1]) {
    h.ball(0.045, GOLD, s * 0.075, 0.01, 0.52, { seg: 10, seg2: 8 });
    h.ball(0.135, GOLD, s * 0.2, 0.17, 0.3, { s: [1, 1, 0.6] });
    h.ball(0.115, 0xffffff, s * 0.2, 0.17, 0.335, { s: [1, 1, 0.65] });
    h.ball(0.075, DARK, s * 0.19, 0.165, 0.385, { s: [1, 1, 0.6] });
    h.ball(0.025, 0xffffff, s * 0.17, 0.195, 0.425, { seg: 8, seg2: 6 });
    h.fur(8, 0.038, CREAM, (t) => {
      const a = 0.35 + t * 2.6;
      return [s * 0.2 + Math.cos(a) * 0.15, 0.18 + Math.sin(a) * 0.15, 0.33];
    });
    h.ball(0.05, PINK, s * 0.36, -0.02, 0.29, { s: [1, 1, 0.5], seg: 10 });
    const at = { p: [s * 0.4, 0.3, -0.03], r: [0, 0, -s * 0.75] };
    h.ball(0.12, RED, 0, 0.05, 0, { s: [0.8, 1.15, 0.45], at });
    h.ball(0.08, PINK, 0, 0.05, 0.04, { s: [0.75, 1.1, 0.4], at });
    h.fur(9, 0.036, CREAM, (t) => [Math.cos(t * TAU) * 0.1, 0.05 + Math.sin(t * TAU) * 0.14, -0.02], { at });
    h.ball(0.07, GREEN, s * 0.17, 0.45, 0.08, { seg: 12 });
    h.ball(0.045, GOLD, s * 0.17, 0.53, 0.08, { seg: 10 });
  }
  h.cyl(0.065, 0.065, 0.03, GOLD, 0, 0.31, 0.33, { r: [1.1, 0, 0], seg: 18 });
  h.cyl(0.045, 0.045, 0.035, 0xdff3ff, 0, 0.313, 0.335, { r: [1.1, 0, 0], seg: 18 });
  h.cyl(0.004, 0.075, 0.2, GREEN, 0, 0.5, 0.05, { r: [-0.25, 0, 0] });
  h.ball(0.05, GOLD, 0, 0.61, 0.02, { seg: 10 });
  return h.geo();
  }));
  // ---- 眼皮（眨眼時才出現）----
  const lids = part('lids', () => {
  const e = kit();  for (const s of [-1, 1]) {
    e.ball(0.121, GOLD, s * 0.2, 0.17, 0.34, { s: [1, 1, 0.72] });
    e.box(0.13, 0.014, 0.02, DARK, s * 0.2, 0.15, 0.424);
  }
  return e.geo();
  });
  lids.visible = false;
  head.add(lids);
  // ---- 下巴 ----
  const jaw = part('jaw', () => {
  const j = kit();  j.ball(0.22, GOLD, 0, -0.07, 0.19, { s: [1.28, 0.36, 0.9], seg: 18 });
  j.ball(0.12, PINK, 0, 0, 0.24, { s: [1, 0.25, 1.1], seg: 12 });
  j.fur(12, 0.047, CREAM, (t) => {
    const a = t * Math.PI * 1.1 - 0.06;
    return [Math.cos(a) * 0.27, -0.13, 0.19 + Math.sin(a) * 0.17];
  });
  return j.geo();
  });
  jaw.position.set(0, -0.17, 0.12);
  jaw.rotation.x = 0.12;
  head.add(jaw);
  // ---- 恭喜發財 ----
  const scroll = new THREE.Group();
  scroll.position.set(0, -0.2, 0.55);
  scroll.add(part('paper', () => new THREE.PlaneGeometry(0.2, 0.62).translate(0, -0.31, 0), scrollMat));
  scroll.add(part('rod', () => {
  const r = kit();  r.cyl(0.02, 0.02, 0.26, GOLD, 0, -0.62, 0, { r: [0, 0, Math.PI / 2], seg: 8 });
  return r.geo();
  }));
  scroll.visible = false;
  head.add(scroll);
  // ---- 鼓棒 ----
  const sticks = [0, 1].map((i) => {
    const m = part('stick', () => {
      const k = kit();
      k.cyl(0.012, 0.012, 0.3, 0xb98a58, 0.15, 0, 0, { r: [0, 0, Math.PI / 2], seg: 6 });
      k.ball(0.024, RED, 0, 0, 0, { seg: 8, seg2: 6 });
      return k.geo();
    });
    m.position.set(DX + (i ? 0.06 : -0.06), 0.535, DZ);
    m.rotation.y = i ? 0.45 : 2.7;
    g.add(m);
    return m;
  });

  const u = g.userData;
  let at = -99;
  let now = 0;
  const seed = Math.random() * 5; // 每一隻眨眼的時間不一樣
  u.dance = () => {
    if (now - at < 4.5) return false;
    at = now;
    return true;
  };
  u.lion = true;
  u.tick = (_dt, t) => {
    now = t;
    const p = t - at;
    const on = p >= 0 && p < 4.6;
    tail.rotation.z = Math.sin(t * (on ? 14 : 2.2)) * (on ? 0.35 : 0.14);
    if (!on) {
      lids.visible = (t + seed) % 4.3 < 0.13;
      scroll.visible = false;
      head.rotation.set(0.03, Math.sin(t * 0.6 + seed) * 0.06, 0);
      head.position.y = 0.86;
      jaw.rotation.x = 0.12;
      for (const s of sticks) s.position.y = 0.535;
      return;
    }
    // 0～1.7 秒：咚咚咚、搖頭；1.7～4.2 秒：張嘴吐紅條
    const beat = p < 1.7 ? Math.abs(Math.sin(p * 9.2)) : 0;
    sticks[0].position.y = 0.535 + beat * 0.1;
    sticks[1].position.y = 0.535 + (p < 1.7 ? Math.abs(Math.cos(p * 9.2)) : 0) * 0.1;
    head.position.y = 0.86 + beat * 0.05;
    head.rotation.set(0.03 - beat * 0.08, p < 1.7 ? Math.sin(p * 9.2) * 0.3 : 0, p < 1.7 ? Math.sin(p * 4.6) * 0.16 : 0);
    const open = p < 1.7 ? beat * 0.25 : Math.min(1, (p - 1.7) * 6) * Math.min(1, (4.6 - p) * 4);
    jaw.rotation.x = 0.12 + open * 0.5;
    lids.visible = (p > 1.2 && p < 1.35) || (p > 3 && p < 3.12);
    const s = Math.max(0, Math.min(1, (p - 1.8) * 3.5, (4.4 - p) * 5));
    scroll.visible = s > 0.02;
    scroll.scale.y = Math.max(0.02, s);
    scroll.rotation.x = Math.sin(t * 5) * 0.05;
  };
}
