import * as THREE from 'three';

/**
 * 🎇 跨年仙女棒（作者 12/6：大家都看得到）：拿在右手邊，一直冒金色小火花；人一走動、跳舞，火花就拖成一條軌跡
 *   不接到角色骨架上（兩種角色的手不一樣），放在角色右前方、手的高度，跟著角色轉
 *   set(key, getChar, on)：誰拿著（自己 'me'、別人 'r<id>'）
 * ⚡ 規範 11～13：最多 MAX 個人同時冒火花（多的只看到棒子），一開始就建好；每幀不 new；手機火花少一點
 */
const MAX = 8;

function sparkTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,255,235,1)');
  rg.addColorStop(0.35, 'rgba(255,214,110,0.85)');
  rg.addColorStop(1, 'rgba(255,170,50,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export function createSparklers(scene, { lowFx = false } = {}) {
  const N = lowFx ? 26 : 44;
  const map = sparkTex();
  const stickGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4);
  stickGeo.translate(0, 0.21, 0);
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: 0.6, roughness: 0.4 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false, fog: false });
  const tipGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const slots = Array.from({ length: MAX }, () => {
    const stick = new THREE.Group();
    stick.add(new THREE.Mesh(stickGeo, stickMat));
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = 0.42;
    stick.add(tip);
    stick.visible = false;
    scene.add(stick);
    const pos = new Float32Array(N * 3).fill(-99);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, size: lowFx ? 0.13 : 0.11, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    pts.frustumCulled = false;
    pts.visible = false;
    scene.add(pts);
    return { key: null, get: null, stick, tip, pts, pos, geo, ps: Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), t: 9 })), spawn: 0 };
  });
  const root = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const off = new THREE.Vector3();
  const tipW = new THREE.Vector3();

  const free = (s) => {
    s.key = null;
    s.get = null;
    s.stick.visible = s.pts.visible = false;
  };

  return {
    /** key 拿起／收起仙女棒 */
    set(key, getChar, on) {
      const s = slots.find((x) => x.key === key);
      if (!on) {
        if (s) free(s);
        return;
      }
      if (s) {
        s.get = getChar;
        return;
      }
      const e = slots.find((x) => !x.key);
      if (!e) return; // 同時太多人拿：多的先不畫（規範 11）
      e.key = key;
      e.get = getChar;
      for (const q of e.ps) q.t = 9;
      e.pos.fill(-99);
    },
    has(key) {
      return slots.some((x) => x.key === key);
    },
    /** 已經不在畫面上的人（離開房間、下線）收掉，把位子讓出來 */
    prune(alive) {
      for (const s of slots) if (s.key && !alive(s.key)) free(s);
    },
    update(dt) {
      for (const s of slots) {
        if (!s.key) continue;
        const ch = s.get?.();
        if (!ch?.root?.parent) {
          s.stick.visible = s.pts.visible = false;
          continue;
        }
        ch.root.getWorldPosition(root);
        ch.root.getWorldQuaternion(quat);
        // 右手邊前面、手的高度；棒子往前上斜
        off.set(-0.3, 0.42, 0.18).applyQuaternion(quat);
        s.stick.position.copy(root).add(off);
        s.stick.quaternion.copy(quat);
        s.stick.rotateX(0.7);
        s.stick.visible = s.pts.visible = true;
        s.tip.getWorldPosition(tipW);
        s.tip.scale.setScalar(0.8 + Math.random() * 0.5);
        s.spawn += dt * (lowFx ? 40 : 70);
        s.ps.forEach((q, i) => {
          if (q.t > 0.55 && s.spawn >= 1) {
            s.spawn -= 1;
            q.t = Math.random() * 0.15;
            q.p.copy(tipW);
            const a = Math.random() * Math.PI * 2;
            const b = Math.random() * Math.PI;
            const sp = 0.6 + Math.random() * 0.9;
            q.v.set(Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp);
          }
          if (q.t <= 0.55) {
            q.t += dt;
            q.v.y -= 2.5 * dt;
            q.p.addScaledVector(q.v, dt);
          } else q.p.y = -99;
          q.p.toArray(s.pos, i * 3);
        });
        s.geo.attributes.position.needsUpdate = true;
      }
    },
  };
}
