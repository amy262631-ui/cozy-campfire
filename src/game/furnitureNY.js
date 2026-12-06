import * as THREE from 'three';

/**
 * 🎆 迷你桌面煙火筒（作者 12/6 跨年：活動期間第一張繪馬送的；furniture.js 已經很大，規範 14 另開新檔）
 *   紅色小紙筒＋金色條紋＋小引信，擺在桌上；按 E「點火」→ 筒口噴 2.5 秒金色小火花（userData.burst()）
 *   火花用一組 Points（24 顆），一開始就建好，每幀只改位置（不 new）；沒在噴就藏起來
 * buildExtraFurniture(id, g, h)：是這裡的家具就建好回傳 true
 */
const N = 24;
const BURST_MS = 2500;
let sparkTex = null;
function sparkMap() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,255,230,1)');
  rg.addColorStop(0.4, 'rgba(255,210,90,0.8)');
  rg.addColorStop(1, 'rgba(255,160,40,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 32, 32);
  sparkTex = new THREE.CanvasTexture(c);
  return sparkTex;
}

export function buildExtraFurniture(id, g, { cyl, mat }) {
  if (id !== 'ny_firework') return false;
  cyl(0.11, 0.12, 0.03, mat(0x6a4a32), 0, 0.015, 0, 16); // 小木底座
  const tube = cyl(0.07, 0.07, 0.26, mat(0xd2392f), 0, 0.16, 0, 16);
  for (const y of [0.08, 0.2]) cyl(0.072, 0.072, 0.025, mat(0xe8c25a), 0, y, 0, 16); // 金色條紋
  cyl(0.074, 0.074, 0.02, mat(0x2a1a12), 0, 0.29, 0, 16); // 筒口
  const fuse = cyl(0.006, 0.006, 0.07, mat(0x8a6a3a), 0.05, 0.33, 0, 5);
  fuse.rotation.z = -0.5;
  tube.userData.nyTube = true;
  // 火花
  const pos = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: sparkMap(), size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  pts.visible = false;
  pts.frustumCulled = false;
  g.add(pts);
  const ps = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  let until = 0;
  g.userData.burst = () => {
    until = performance.now() + BURST_MS;
    pts.visible = true;
  };
  g.userData.tick = (dt) => {
    if (!pts.visible) return;
    const now = performance.now();
    const firing = now < until;
    let alive = false;
    ps.forEach((p, i) => {
      if (p.t > 0.9) {
        if (!firing) {
          pos[i * 3 + 1] = -99;
          return;
        }
        // 從筒口往上噴、往外散
        const a = Math.random() * Math.PI * 2;
        const sp = 0.15 + Math.random() * 0.2;
        [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.t] = [0, 0.3, 0, Math.cos(a) * sp, 0.9 + Math.random() * 0.6, Math.sin(a) * sp, Math.random() * 0.4];
      }
      alive = true;
      p.t += dt;
      p.vy -= 2.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
    });
    geo.attributes.position.needsUpdate = true;
    if (!alive && !firing) pts.visible = false;
  };
  return true;
}
