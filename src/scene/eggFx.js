import * as THREE from 'three';

/**
 * 🥚 隱藏彩蛋的特效（作者 12/2）
 *   stage(getChar, ms)   💃 跳舞 50 次解鎖：腳下一圈彩色舞台燈慢慢轉，還有小亮點往上飄
 *   petals(getChar, ms)  🙇 鞠躬 50 次解鎖：頭上飄下粉紅小花瓣
 *   confetti(getChar)    🦘 開心跳 50 次解鎖：腳下噴出一把彩色紙片
 *   tears(getChar, ms)   😭 哭哭 50 次解鎖（作者 12/5）：兩邊眼睛噴出兩道淚水，像小噴泉
 *   halo(getChar, ms)    🙏 拜拜 50 次解鎖（作者 12/5）：頭後面亮起一圈金色佛光，慢慢轉、一閃一閃
 * ⚡ 同時最多 4 個舞台、4 組花瓣（共用材質、用完放回去），不會因為人多越來越卡
 */
const MAX = 6; // 作者 12/3：人多一起跳也夠用
const PETAL_N = 18;

function ringTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const cols = ['#ff6b6b', '#ffb84a', '#ffe66b', '#6bdc8a', '#6bb8ff', '#b88aff'];
  for (let i = 0; i < 36; i++) {
    g.beginPath();
    g.moveTo(64, 64);
    g.arc(64, 64, 62, (i / 36) * Math.PI * 2, ((i + 1) / 36) * Math.PI * 2);
    g.closePath();
    g.fillStyle = cols[i % cols.length];
    g.fill();
  }
  // 中間挖空、邊緣淡出：變成一圈光環
  g.globalCompositeOperation = 'destination-in';
  const rg = g.createRadialGradient(64, 64, 26, 64, 64, 64);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(0.45, 'rgba(0,0,0,0.9)');
  rg.addColorStop(0.8, 'rgba(0,0,0,0.6)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function petalTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#ff9ec0';
  g.beginPath();
  g.ellipse(16, 16, 9, 14, 0.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.ellipse(13, 12, 3, 6, 0.4, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}

function confettiTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(3, 5, 10, 6);
  return new THREE.CanvasTexture(c);
}
const CONF_N = 24;
const TEAR_N = 40;

function tearTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(13, 12, 1, 16, 16, 15);
  rg.addColorStop(0, '#ffffff');
  rg.addColorStop(0.3, '#9fd8ff');
  rg.addColorStop(0.7, 'rgba(60,150,255,0.85)');
  rg.addColorStop(1, 'rgba(60,150,255,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(16, 16, 14, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}

/** 🙏 佛光：中間暖白、外圈金色，加一圈放射狀的光芒 */
function haloTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 24; i++) {
    g.rotate((Math.PI * 2) / 24);
    const lg = g.createLinearGradient(0, 0, 0, -124);
    lg.addColorStop(0, 'rgba(255,230,150,0)');
    lg.addColorStop(0.45, 'rgba(255,214,110,0.55)');
    lg.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(-5, 0);
    g.lineTo(0, -124);
    g.lineTo(5, 0);
    g.fill();
  }
  const rg = g.createRadialGradient(0, 0, 10, 0, 0, 92);
  rg.addColorStop(0, 'rgba(255,250,225,0.95)');
  rg.addColorStop(0.55, 'rgba(255,225,140,0.75)');
  rg.addColorStop(0.75, 'rgba(255,196,70,0.9)');
  rg.addColorStop(0.82, 'rgba(255,220,120,0.35)');
  rg.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(0, 0, 92, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}
const CONF_COLS = [0xff6b6b, 0xffb84a, 0xffe66b, 0x6bdc8a, 0x6bb8ff, 0xb88aff];

export function createEggFx(scene) {
  const root = new THREE.Group();
  scene.add(root);
  // 作者 12/3「地板光圈會被部分遮擋」：往鏡頭拉一點（polygonOffset），地面、落葉、地墊不會蓋掉它；最後才畫
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  const ringGeo = new THREE.CircleGeometry(0.9, 36);
  const pMat = new THREE.PointsMaterial({ map: petalTex(), size: 0.18, transparent: true, depthWrite: false });
  const stages = Array.from({ length: MAX }, () => {
    const m = new THREE.Mesh(ringGeo, ringMat);
    m.renderOrder = 10;
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    root.add(m);
    return { m, get: null, until: 0 };
  });
  const petalSets = Array.from({ length: MAX }, () => {
    const pos = new Float32Array(PETAL_N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, pMat);
    pts.frustumCulled = false;
    pts.visible = false;
    root.add(pts);
    const ps = Array.from({ length: PETAL_N }, () => ({ x: 0, y: 0, z: 0, vy: 0, ph: 0 }));
    return { pts, pos, ps, get: null, until: 0, spawn: 0 };
  });
  // 🦘 彩色紙片：每組一個 Points（顏色放在每一點上）
  const cMat = new THREE.PointsMaterial({ map: confettiTex(), size: 0.14, vertexColors: true, transparent: true, depthWrite: false });
  const confSets = Array.from({ length: MAX }, () => {
    const pos = new Float32Array(CONF_N * 3);
    const col = new Float32Array(CONF_N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const tmp = new THREE.Color();
    for (let i = 0; i < CONF_N; i++) tmp.setHex(CONF_COLS[i % CONF_COLS.length]).toArray(col, i * 3);
    const pts = new THREE.Points(geo, cMat);
    pts.frustumCulled = false;
    pts.visible = false;
    root.add(pts);
    return { pts, pos, ps: Array.from({ length: CONF_N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })), until: 0 };
  });
  // 😭 淚水：每組一個 Points，兩道（左眼、右眼）往外噴、掉下來
  const tMat = new THREE.PointsMaterial({ map: tearTex(), size: 0.16, transparent: true, depthWrite: false });
  const tearSets = Array.from({ length: MAX }, () => {
    const pos = new Float32Array(TEAR_N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, tMat);
    pts.frustumCulled = false;
    pts.visible = false;
    root.add(pts);
    return { pts, pos, ps: Array.from({ length: TEAR_N }, (_, i) => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), side: i % 2 ? 1 : -1 })), get: null, until: 0, spawn: 0 };
  });
  // 🙏 佛光：一張永遠面向鏡頭的金色光圈，放在頭的後面（頭會擋住中間）
  const hMat = new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const halos = Array.from({ length: MAX }, () => {
    const sp = new THREE.Sprite(hMat.clone()); // 每個人的透明度、轉的角度各自算（貼圖共用）
    sp.material.map = hMat.map;
    sp.visible = false;
    root.add(sp);
    return { sp, get: null, until: 0, start: 0 };
  });
  const feet = new THREE.Vector3();
  const head = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _back = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const pick = (list) => list.find((x) => x.until < performance.now()) ?? list[0];
  return {
    // still()：還在跳舞／鞠躬就一直亮著（作者 12/3「太多次會沒特效」：連續做、動作比較長的時候特效先結束了）
    stage(getChar, ms = 4000, still = null) {
      const who = getChar?.();
      const s = stages.find((x) => x.m.visible && who && x.get?.() === who) ?? pick(stages); // 同一個人：接著用原本那個，不會疊兩個
      s.get = getChar;
      s.still = still;
      s.start = performance.now();
      s.until = s.start + ms;
      s.m.visible = true;
    },
    petals(getChar, ms = 2400, still = null) {
      const who = getChar?.();
      const p = petalSets.find((x) => x.pts.visible && who && x.get?.() === who) ?? pick(petalSets);
      p.get = getChar;
      p.still = still;
      p.until = performance.now() + ms;
      p.spawn = 0;
      for (const q of p.ps) q.y = -99;
      p.pts.visible = true;
    },
    confetti(getChar) {
      const ch = getChar?.();
      if (!ch) return;
      const c = pick(confSets);
      ch.root.getWorldPosition(feet);
      for (const q of c.ps) {
        q.p.set(feet.x, feet.y + 0.15, feet.z);
        const a = Math.random() * Math.PI * 2;
        const sp = 0.6 + Math.random() * 1.2;
        q.v.set(Math.cos(a) * sp, 2.6 + Math.random() * 1.6, Math.sin(a) * sp);
      }
      c.until = performance.now() + 1600;
      c.pts.visible = true;
    },
    tears(getChar, ms = 3000, still = null) {
      const who = getChar?.();
      const tr = tearSets.find((x) => x.pts.visible && who && x.get?.() === who) ?? pick(tearSets);
      tr.get = getChar;
      tr.still = still;
      tr.until = performance.now() + ms;
      tr.spawn = 0;
      if (!tr.pts.visible) for (const q of tr.ps) q.p.y = -99;
      tr.pts.visible = true;
    },
    halo(getChar, ms = 3000, still = null) {
      const who = getChar?.();
      const h = halos.find((x) => x.sp.visible && who && x.get?.() === who) ?? pick(halos);
      h.get = getChar;
      h.still = still;
      if (!h.sp.visible) h.start = performance.now();
      h.until = performance.now() + ms;
      h.sp.visible = true;
    },
    update(dt, elapsed) {
      const now = performance.now();
      for (const tr of tearSets) {
        if (!tr.pts.visible) continue;
        const ch = tr.get?.();
        if (ch && tr.still?.()) tr.until = Math.max(tr.until, now + 300);
        if (!ch || now > tr.until + 1200) {
          tr.pts.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        ch.root.getWorldQuaternion(_q);
        _right.set(1, 0, 0).applyQuaternion(_q);
        _back.set(0, 0, 1).applyQuaternion(_q); // 臉朝 +z
        tr.spawn += dt * (now < tr.until ? 44 : 0);
        for (const q of tr.ps) {
          if (q.p.y < head.y - 1.6 && tr.spawn >= 1) {
            tr.spawn -= 1;
            // 從眼睛的位置（頭中心往前、往旁邊一點）往外上方噴
            q.p.copy(head).addScaledVector(_right, 0.17 * q.side).addScaledVector(_back, 0.3);
            q.p.y -= 0.02;
            const out = 1.1 + Math.random() * 0.5;
            q.v.copy(_right).multiplyScalar(out * q.side).addScaledVector(_back, 0.25 + Math.random() * 0.3);
            q.v.y = 1.3 + Math.random() * 0.6;
          }
          q.v.y -= 5.5 * dt;
          q.p.addScaledVector(q.v, dt);
        }
        tr.ps.forEach((q, i) => q.p.toArray(tr.pos, i * 3));
        tr.pts.geometry.attributes.position.needsUpdate = true;
      }
      for (const h of halos) {
        if (!h.sp.visible) continue;
        const ch = h.get?.();
        if (ch && h.still?.()) h.until = Math.max(h.until, now + 400);
        const left = h.until - now;
        if (!ch || left < -600) {
          h.sp.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        ch.root.getWorldQuaternion(_q);
        _back.set(0, 0, -1).applyQuaternion(_q); // 頭的後面
        h.sp.position.copy(head).addScaledVector(_back, 0.35);
        h.sp.position.y += 0.12;
        const k = Math.min(1, (now - h.start) / 400, Math.max(0, (left + 600) / 600)); // 慢慢亮起、慢慢淡掉
        const sc = (ch.root.scale?.y || 1) * 2.0 * (0.94 + 0.06 * Math.sin(elapsed * 3)); // 比頭大一圈，正面看得到光圈和光芒
        h.sp.scale.set(sc, sc, 1);
        h.sp.material.rotation = elapsed * 0.4;
        h.sp.material.opacity = k * (0.85 + 0.15 * Math.sin(elapsed * 5));
      }
      for (const s of stages) {
        if (!s.m.visible) continue;
        const ch = s.get?.();
        if (ch && s.still?.()) s.until = Math.max(s.until, now + 400);
        const left = s.until - now;
        if (!ch || left < -400) {
          s.m.visible = false;
          continue;
        }
        ch.root.getWorldPosition(feet);
        s.m.position.set(feet.x, feet.y + 0.06, feet.z); // 作者 12/3「地板光圈會被遮住」：離地高一點
        s.m.rotation.z = elapsed * 1.8;
        const k = Math.min(1, (now - s.start) / 300, Math.max(0, (left + 400) / 400)); // 出現、結束時縮放
        s.m.scale.setScalar(k * (1 + 0.08 * Math.sin(elapsed * 6)));
      }
      for (const c of confSets) {
        if (!c.pts.visible) continue;
        if (now > c.until) {
          c.pts.visible = false;
          continue;
        }
        c.ps.forEach((q, i) => {
          q.v.y -= 6 * dt;
          q.v.multiplyScalar(1 - 0.8 * dt); // 空氣阻力，紙片慢慢飄
          q.p.addScaledVector(q.v, dt);
          q.p.toArray(c.pos, i * 3);
        });
        c.pts.geometry.attributes.position.needsUpdate = true;
      }
      for (const p of petalSets) {
        if (!p.pts.visible) continue;
        const ch = p.get?.();
        if (ch && p.still?.()) p.until = Math.max(p.until, now + 300);
        if (!ch || now > p.until + 1500) {
          p.pts.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        p.spawn += dt * (now < p.until ? 14 : 0);
        p.ps.forEach((q, i) => {
          if (q.y < head.y - 1.3 && p.spawn >= 1) {
            p.spawn -= 1;
            q.x = head.x + (Math.random() - 0.5) * 0.5;
            q.z = head.z + (Math.random() - 0.5) * 0.5;
            q.y = head.y + 0.35 + Math.random() * 0.2;
            q.vy = 0.45 + Math.random() * 0.25;
            q.ph = Math.random() * 6;
          }
          q.y -= q.vy * dt;
          q.ph += dt * 3;
          p.pos[i * 3] = q.x + Math.sin(q.ph) * 0.08;
          p.pos[i * 3 + 1] = q.y;
          p.pos[i * 3 + 2] = q.z + Math.cos(q.ph * 0.8) * 0.08;
        });
        p.pts.geometry.attributes.position.needsUpdate = true;
      }
    },
  };
}
