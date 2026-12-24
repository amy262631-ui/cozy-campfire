import * as THREE from 'three';
import { makeRadialTexture, seededRandom } from '../scene/textures.js';

/**
 * 🌫️ 迷霧森林的霧（作者 12/24「可」：淡淡的，路看得清楚；2/22 開）
 *   貼地一層薄霧（手機減半）＋邊界外樹和樹之間直立的霧；各一次畫完，只慢慢轉整組，不用每一片重算
 *   直立的只放在走不到的地方（半徑 15 以外），不會在角色身上切出一塊
 */
export const FOG_COLOR = 0x3d5564;
export const FOG_DENSITY = 0.055;

export function createMistFog({ lite = false } = {}) {
  const group = new THREE.Group();
  const rand = seededRandom(222);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const N = lite ? 10 : 20;
  const flatMat = new THREE.MeshBasicMaterial({ map: makeRadialTexture([[0, 'rgba(255,255,255,0.8)'], [0.5, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]), color: 0xb8d2e0, transparent: true, opacity: 0.2, depthWrite: false });
  const flat = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), flatMat, N);
  for (let i = 0; i < N; i++) {
    const a = rand() * Math.PI * 2;
    const r = 2 + rand() * 12;
    const s = (lite ? 7 : 5) + rand() * 5;
    m.compose(new THREE.Vector3(Math.sin(a) * r, 0.018 + i * 0.0012, Math.cos(a) * r), q.setFromEuler(e.set(-Math.PI / 2, 0, 0)), new THREE.Vector3(s, s, 1)); // 每片高一點點，不會重疊閃爍
    flat.setMatrixAt(i, m);
  }
  // 一團雲的圖：很多顆柔邊圓疊起來
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const px = 40 + rand() * 176;
    const py = 44 + rand() * 40;
    const r = 18 + rand() * 24;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
  }
  const W = lite ? 8 : 12;
  const wallMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xc4dce8, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const wall = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), wallMat, W);
  for (let i = 0; i < W; i++) {
    const a = ((i + 0.5) / W) * Math.PI * 2;
    const r = 16.5 + (i % 2) * 2.5;
    m.compose(new THREE.Vector3(Math.sin(a) * r, 1.1 + rand() * 0.6, Math.cos(a) * r), q.setFromEuler(e.set(0, a, 0)), new THREE.Vector3((lite ? 17 : 13) + rand() * 4, 3.4 + rand() * 1.4, 1));
    wall.setMatrixAt(i, m);
  }
  flat.renderOrder = 3;
  wall.renderOrder = 2;
  group.add(flat, wall);
  return {
    group,
    update(time, night) {
      flat.rotation.y = time * 0.012;
      wall.rotation.y = Math.sin(time * 0.03) * 0.12;
      flatMat.opacity = (night ? 0.24 : 0.17) + Math.sin(time * 0.25) * 0.03; // 晚上濃一點
      wallMat.opacity = (night ? 0.42 : 0.32) + Math.sin(time * 0.19 + 2) * 0.05;
    },
  };
}
