import * as THREE from 'three';

/**
 * 🎆 跨年煙火（作者 12/6；newYear.js）：營火廣場、湖畔碼頭的天空放 3 分鐘煙火
 *   一顆一顆往上衝（拖一點火光）→ 在半空炸開成一圈彩色火花，慢慢往下掉、變淡
 *   show(ms, where)：從現在放 ms 毫秒；where() 回傳圍著哪一點放（營火、湖面），不在那些地方回傳 null
 * ⚡ 規範 11～13：同時最多 MAX 朵，一開始就建好重複用；每幀不 new；手機、平板每朵火花少一點、間隔長一點
 *   材質關掉霧（營火廣場有霧，發光的點會被混成暗色）
 */
const MAX = 10;
const COLORS = [
  [0xffd24a, 0xfff2b0],
  [0xff6b8a, 0xffd0dc],
  [0x6bc8ff, 0xd8f2ff],
  [0x8aff9a, 0xe0ffe4],
  [0xc08aff, 0xf0e0ff],
  [0xff9a4a, 0xffe0c0],
];

function glowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.3, 'rgba(255,255,255,0.8)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/** @param {THREE.Scene} scene @param {{ lowFx?: boolean }} o */
export function createFireworks(scene, { lowFx = false, camera = null } = {}) {
  const N = lowFx ? 40 : 70; // 每朵幾顆火花
  const map = glowTex();
  const tmp = new THREE.Color();
  const tmp2 = new THREE.Color();
  const shells = Array.from({ length: MAX }, () => {
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ map, size: lowFx ? 0.9 : 0.75, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.visible = false;
    pts.renderOrder = 5;
    scene.add(pts);
    return { pts, pos, col, geo, mat, ps: Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })), stage: 0, t: 0, from: new THREE.Vector3(), to: new THREE.Vector3() };
  });
  let until = 0;
  let next = 0;
  const dir = new THREE.Vector3();

  let centerOf = () => null;
  const launch = () => {
    const c = centerOf();
    if (!c) return; // 不在放煙火的地方（例如跑去別的房間）：先不放
    const s = shells.find((x) => !x.pts.visible);
    if (!s) return;
    // 炸開的位置挑在「畫面上半部」：用鏡頭往那個方向看出去 16～24 公尺（不管面向哪邊、鏡頭多低頭，都看得到）
    if (camera) {
      dir.set((Math.random() - 0.5) * 1.4, 0.3 + Math.random() * 0.45, 0.5).unproject(camera).sub(camera.position).normalize();
      s.to.copy(camera.position).addScaledVector(dir, 16 + Math.random() * 8);
      s.to.y = Math.max(3, s.to.y);
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 7 + Math.random() * 9;
      s.to.set(c.x + Math.sin(a) * r, 9 + Math.random() * 5, c.z + Math.cos(a) * r);
    }
    s.from.set(s.to.x + (Math.random() - 0.5) * 2, 0.5, s.to.z + (Math.random() - 0.5) * 2);
    s.stage = 1; // 1 往上衝、2 炸開
    s.t = 0;
    s.mat.opacity = 1;
    const [c1, c2] = COLORS[Math.floor(Math.random() * COLORS.length)];
    tmp.setHex(c1);
    tmp2.setHex(c2);
    for (let i = 0; i < N; i++) (i % 3 ? tmp : tmp2).toArray(s.col, i * 3);
    s.geo.attributes.color.needsUpdate = true;
    for (const q of s.ps) q.p.set(0, -99, 0);
    s.pts.visible = true;
  };

  return {
    /** 從現在放 ms 毫秒；where()＝現在要圍著哪一點放（null＝這裡不放） */
    show(ms, where) {
      centerOf = where;
      until = performance.now() + ms;
      next = 0;
    },
    stop() {
      until = 0;
    },
    get on() {
      return performance.now() < until;
    },
    update(dt) {
      const now = performance.now();
      if (now < until && now >= next) {
        launch();
        if (Math.random() < 0.35) launch(); // 偶爾兩朵一起
        next = now + (lowFx ? 700 : 450) + Math.random() * (lowFx ? 700 : 500);
      }
      for (const s of shells) {
        if (!s.pts.visible) continue;
        s.t += dt;
        if (s.stage === 1) {
          // 往上衝：只亮第一顆，像一道火光
          const k = Math.min(1, s.t / 1.1);
          const e = 1 - (1 - k) * (1 - k);
          s.ps[0].p.lerpVectors(s.from, s.to, e);
          s.ps[0].p.toArray(s.pos, 0);
          if (k >= 1) {
            s.stage = 2;
            s.t = 0;
            for (const q of s.ps) {
              q.p.copy(s.to);
              const a = Math.random() * Math.PI * 2;
              const b = Math.acos(Math.random() * 2 - 1);
              const sp = 3.2 + Math.random() * 1.2;
              q.v.set(Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp);
            }
          }
        } else {
          s.ps.forEach((q, i) => {
            q.v.y -= 2.4 * dt;
            q.v.multiplyScalar(1 - 1.3 * dt);
            q.p.addScaledVector(q.v, dt);
            q.p.toArray(s.pos, i * 3);
          });
          s.mat.opacity = Math.max(0, 1 - s.t / 2.2);
          if (s.t > 2.2) s.pts.visible = false;
        }
        s.geo.attributes.position.needsUpdate = true;
      }
    },
  };
}
