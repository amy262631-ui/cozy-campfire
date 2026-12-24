import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { markShared } from './furniture.js';

/**
 * ♨️ 開湯小木桶（作者 12/24 看過模擬圖「可愛死」）：溫泉谷開幕前捐過東西的人都送，小舖買不到、不能賣
 *   檜木片圍成的圓桶＋兩圈桶箍、桶邊毛巾、正面刻「♨ 開湯」；水面一隻小鴨慢慢轉圈漂
 *   按 E 戳小鴨：呱！跳一下、濺水花（userData.pop，同屋的人也看得到：homeFx）
 *   ⚡ 桶子一塊、小鴨一塊、水一塊；形狀大家共用
 */
const G = {};
const once = (id, make) => {
  if (!G[id]) {
    const k = kit();
    make(k);
    markShared((G[id] = k.geo()));
  }
  return G[id];
};
let signMat = null;
function carve() {
  if (signMat) return signMat;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = x.fillStyle = '#8a4a24';
  x.lineWidth = 7;
  x.lineCap = 'round';
  for (const q of [-17, 0, 17]) {
    x.beginPath();
    x.moveTo(64 + q, 62);
    x.bezierCurveTo(54 + q, 48, 74 + q, 36, 64 + q, 18);
    x.stroke();
  }
  x.beginPath();
  x.arc(64, 56, 32, 0.12, Math.PI - 0.12);
  x.stroke();
  x.font = '900 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  x.textAlign = 'center';
  x.fillText('開湯', 64, 122);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  markShared(map);
  return (signMat = markShared(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9 })));
}

export function buildOnsenFurn(id, g) {
  if (id !== 'onsen_tub') return false;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const add = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    g.add(o);
    return o;
  };
  add(once('tub', (k) => {
    const N = 16;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const at = { p: [Math.sin(a) * 0.3, 0.23, Math.cos(a) * 0.3], r: [0, a, 0] };
      k.box(0.125, 0.42, 0.045, [0xe2bd8a, 0xd6ac74, 0xe8c897][i % 3], 0, 0, 0, { r: [0.09, 0, 0], at });
    }
    k.cyl(0.28, 0.27, 0.04, 0xcfa46c, 0, 0.04, 0, { seg: 20 });
    for (const [y, r] of [[0.1, 0.312], [0.36, 0.334]]) k.ring(r, 0.018, 0x8a5a34, 0, y, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.5], seg: 30 });
    // 桶邊的毛巾（跟水豚頭上那條一樣，白底藍條）
    const at = { p: [0, 0, 0], r: [0, 1.05, 0] };
    k.box(0.2, 0.25, 0.016, 0xffffff, 0, 0.32, 0.366, { r: [-0.03, 0, 0], at });
    k.box(0.2, 0.1, 0.016, 0xffffff, 0, 0.395, 0.29, { at });
    k.box(0.2, 0.016, 0.092, 0xffffff, 0, 0.45, 0.328, { at });
    for (const y of [0.225, 0.262]) k.box(0.203, 0.02, 0.022, 0x7fb6d8, 0, y, 0.366 + (0.32 - y) * 0.03, { r: [-0.03, 0, 0], at });
  }), mat);
  const water = add(once('water', (k) => k.cyl(0.285, 0.285, 0.012, 0x86d8d0, 0, 0.37, 0, { seg: 28 })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, transparent: true, opacity: 0.9, emissive: 0x2a5a56, emissiveIntensity: 0.5 }));
  water.userData.noShadow = true;
  const sg = add((G.sign ??= markShared(new THREE.PlaneGeometry(0.19, 0.19))), carve());
  sg.position.set(0, 0.235, 0.329);
  sg.rotation.x = 0.09;
  sg.userData.noShadow = true;
  const duck = add(once('duck', (k) => {
    const Y = 0xffd23c;
    k.ball(0.1, Y, 0, 0.04, 0, { s: [1, 0.72, 1.25], seg: 14, seg2: 10 });
    k.ball(0.04, Y, 0, 0.08, -0.115, { s: [0.8, 0.9, 1] });
    k.ball(0.074, Y, 0, 0.148, 0.062, { seg: 14, seg2: 10 });
    k.ball(0.031, 0xff8a2a, 0, 0.14, 0.136, { s: [1.25, 0.5, 1], seg: 9, seg2: 6 });
    for (const q of [-1, 1]) {
      k.ball(0.011, 0x2a1a12, q * 0.037, 0.168, 0.121, { seg: 7, seg2: 5 });
      k.ball(0.039, Y, q * 0.09, 0.055, -0.008, { s: [0.4, 0.7, 1.2] });
      k.ball(0.016, 0xff9a80, q * 0.055, 0.14, 0.109, { s: [1, 0.6, 0.4], seg: 7, seg2: 5 });
    }
  }), mat);
  // 熱氣 3 朵、水花 6 滴：一開始就建好，每幀只改位置
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false });
  const puffG = once('puff', (k) => k.ball(1, 0xffffff, 0, 0, 0, { seg: 9, seg2: 7 }));
  const bit = (m, n) => Array.from({ length: n }, () => {
    const o = add(puffG, m);
    o.userData.noShadow = true;
    o.scale.setScalar(0.001);
    return o;
  });
  const steam = bit(white, 3);
  const drops = bit(new THREE.MeshBasicMaterial({ color: 0xc8f2ee }), 6);
  let hop = 9;
  g.userData.pop = () => {
    if (hop < 0.7) return false;
    hop = 0;
    return true;
  };
  g.userData.tick = (dt, time) => {
    hop += dt;
    const h = Math.min(1, hop / 0.6);
    const a = time * 0.22;
    duck.position.set(Math.sin(a) * 0.075, 0.374 + Math.sin(time * 1.7) * 0.005 + Math.sin(h * Math.PI) * 0.16, Math.cos(a) * 0.075);
    duck.rotation.set(Math.sin(h * Math.PI) * -0.35, a + Math.PI / 2 + (h < 1 ? h * Math.PI * 2 : 0), Math.sin(time * 1.3) * 0.04);
    steam.forEach((o, i) => {
      const p = (time * 0.26 + i / 3) % 1;
      o.position.set(Math.sin(i * 2.2 + time * 0.6) * 0.09, 0.42 + p * 0.38, Math.cos(i * 1.7) * 0.07);
      o.scale.setScalar(0.05 * Math.sin(Math.min(1, p * 1.12) * Math.PI) + 0.001);
    });
    drops.forEach((o, i) => {
      const p = hop / 0.65;
      if (p >= 1) return void o.scale.setScalar(0.001);
      const q = i * 1.05;
      o.position.set(duck.position.x + Math.sin(q) * p * 0.26, 0.39 + 4 * p * (1 - p) * 0.2, duck.position.z + Math.cos(q) * p * 0.26);
      o.scale.setScalar(0.02 * (1 - p * 0.5));
    });
  };
  g.userData.tick(0, 0);
  return true;
}
