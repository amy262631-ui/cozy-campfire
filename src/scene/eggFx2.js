import * as THREE from 'three';

/**
 * 🥚 表情彩蛋第二批（作者 12/6「單人可以先做；打招呼成本小但有不同的趣味」）。第一批在 eggFx.js（已經 347 行，規範 14 另開新檔）
 *   hello(getChar)            👋 打招呼：頭上冒出對話泡泡，每次隨機一種語言說「嗨」
 *   firework(getChar)         🫡 敬禮：頭上「咻」一聲放一朵小煙火
 *   fireflies(getChar)        🙋 掰掰：身邊飛出一群螢火蟲，飄一段才散開
 *   notes(getChar, ms, still) 👏 拍手：頭上一直冒出音符往上飄
 *   hearts(getChar, ms, still) 💕 比愛心：胸前飄出粉紅愛心泡泡，慢慢變大
 *   bulb(getChar)             🤔 想一想：頭上「．」「．．」「．．．」，最後亮起一顆燈泡（靈光一閃）
 * ⚡ 規範 11～13：每種最多同時 MAX 組，一開始就建好重複用；每幀不 new；貼圖全部共用
 * 🌫️ 材質都關掉霧（fog: false）：營火廣場是有霧的夜晚，霧會把發光的小點、白色泡泡混成暗色 → 12/6 測試時整個看不到
 */
const MAX = 6;
const HELLOS = ['Hi!', '哈囉！', '你好！', 'こんにちは！', '안녕!', 'Hola!', 'Bonjour!', 'Ciao!', 'Hallo!', 'Xin chào!', 'สวัสดี!'];
const FW_N = 36;
const FW_COLS = [0xffd27a, 0xff8a6b, 0xffe9a8, 0x8ad8ff, 0xff9ee0];
const FLY_N = 10;
const NOTE_N = 8;
const HEART_N = 6;

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tex = (c) => {
  const x = new THREE.CanvasTexture(c);
  x.colorSpace = THREE.SRGBColorSpace;
  return x;
};

/** 對話泡泡：白色圓角框＋小尾巴＋一句話 */
function bubbleTex(text) {
  const [c, g] = canvas(320, 128);
  g.font = 'bold 44px system-ui, "Noto Sans TC", "Noto Sans JP", "Noto Sans KR", sans-serif';
  const w = Math.min(300, g.measureText(text).width + 48);
  const x0 = (320 - w) / 2;
  g.fillStyle = 'rgba(255,255,255,0.96)';
  g.strokeStyle = '#e8b86a';
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(x0, 8, w, 82, 30);
  g.moveTo(150, 88);
  g.lineTo(160, 116);
  g.lineTo(176, 88);
  g.fill();
  g.stroke();
  g.fillStyle = '#5a3a1a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 160, 50, w - 30);
  return tex(c);
}
/** 圓形柔光（螢火蟲、煙火火花共用） */
function glowTex() {
  const [c, g] = canvas(32, 32);
  const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 32, 32);
  return tex(c);
}
/** 一個字畫成貼圖（音符、愛心） */
function glyphTex(ch, color, size = 64) {
  const [c, g] = canvas(size, size);
  g.font = `bold ${size * 0.8}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = size * 0.08;
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.strokeText(ch, size / 2, size / 2 + 2);
  g.fillStyle = color;
  g.fillText(ch, size / 2, size / 2 + 2);
  return tex(c);
}
/** 想一想：1～3 個點 */
function dotsTex(n) {
  const [c, g] = canvas(128, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(30 + i * 34, 34, 11, 0, Math.PI * 2);
    g.fill();
  }
  return tex(c);
}
/** 想一想最後：一顆發亮的燈泡 */
function bulbTex() {
  const [c, g] = canvas(96, 128);
  const rg = g.createRadialGradient(48, 46, 4, 48, 46, 48);
  rg.addColorStop(0, 'rgba(255,240,160,0.9)');
  rg.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 96, 100);
  g.fillStyle = '#fff1a8';
  g.strokeStyle = '#c89a3a';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(48, 46, 26, Math.PI * 0.8, Math.PI * 2.2);
  g.lineTo(60, 86);
  g.lineTo(36, 86);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#9a9a9a';
  g.fillRect(36, 88, 24, 8);
  g.fillRect(38, 98, 20, 7);
  return tex(c);
}

/** @param {THREE.Object3D} root */
export function createEggFx2(root) {
  const head = new THREE.Vector3();
  const feet = new THREE.Vector3();
  const pick = (list) => list.find((x) => x.until < performance.now()) ?? list[0];
  // 頭上的泡泡、燈泡放在名牌上面（12/6 試過「永遠畫在最上面」depthTest:false＋renderOrder：遊戲裡反而整個看不到，所以用一般設定）
  const spriteOf = (map, opts = {}) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false, ...opts }));
    sp.visible = false;
    root.add(sp);
    return sp;
  };
  const pointsOf = (n, map, size, color = true) => {
    const pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, size, transparent: true, depthWrite: false, vertexColors: color, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    pts.frustumCulled = false;
    pts.visible = false;
    root.add(pts);
    return { pts, pos, geo };
  };

  // 👋 打招呼：語言泡泡（每種語言一張貼圖，一開始畫好）
  const helloTex = HELLOS.map(bubbleTex);
  const hellos = Array.from({ length: MAX }, () => ({ sp: spriteOf(helloTex[0]), get: null, until: 0, start: 0 }));
  // 🫡 敬禮：煙火
  const glow = glowTex();
  const fws = Array.from({ length: MAX }, () => {
    const p = pointsOf(FW_N, glow, 0.24);
    const tmp = new THREE.Color();
    for (let i = 0; i < FW_N; i++) tmp.setHex(FW_COLS[i % FW_COLS.length]).toArray(p.geo.attributes.color.array, i * 3);
    return { ...p, ps: Array.from({ length: FW_N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })), get: null, until: 0, boom: 0, at: new THREE.Vector3() };
  });
  // 🙋 掰掰：螢火蟲
  const flies = Array.from({ length: MAX }, () => {
    const p = pointsOf(FLY_N, glow, 0.26, false);
    p.pts.material.color.setHex(0xd8ff7a);
    return { ...p, ps: Array.from({ length: FLY_N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), ph: 0 })), until: 0, start: 0 };
  });
  // 👏 拍手：音符（Points 一組 8 個，邊拍邊冒）
  const noteMap = glyphTex('♪', '#6a8aff');
  const noteSets = Array.from({ length: MAX }, () => {
    const p = pointsOf(NOTE_N, noteMap, 0.6, false);
    p.pts.material.blending = THREE.NormalBlending;
    return { ...p, ps: Array.from({ length: NOTE_N }, () => ({ x: 0, y: -99, z: 0, vy: 0, ph: 0 })), get: null, still: null, until: 0, spawn: 0 };
  });
  // 💕 比愛心：愛心泡泡（每顆自己變大、變淡，用 Sprite）
  const heartMap = glyphTex('♥', '#ff6fa8');
  const heartSets = Array.from({ length: MAX }, () => ({
    sps: Array.from({ length: HEART_N }, () => ({ sp: spriteOf(heartMap), t: 9, x: 0, z: 0 })),
    get: null,
    still: null,
    until: 0,
    spawn: 0,
  }));
  // 🤔 想一想：點點 → 燈泡
  const dots = [1, 2, 3].map(dotsTex);
  const bulbMap = bulbTex();
  const thinks = Array.from({ length: MAX }, () => ({ dot: spriteOf(dots[0]), bulb: spriteOf(bulbMap), get: null, until: 0, start: 0 }));

  const reuse = (list, who, vis) => list.find((x) => vis(x) && who && x.get?.() === who) ?? pick(list);

  return {
    hello(getChar) {
      const who = getChar?.();
      if (!who) return;
      const h = reuse(hellos, who, (x) => x.sp.visible);
      h.get = getChar;
      h.sp.material.map = helloTex[Math.floor(Math.random() * helloTex.length)];
      h.start = performance.now();
      h.until = h.start + 2400;
      h.sp.visible = true;
    },
    firework(getChar) {
      const ch = getChar?.();
      if (!ch) return;
      const f = pick(fws);
      ch.getHeadWorldPosition(head);
      f.at.set(head.x, head.y + 0.25, head.z);
      f.boom = performance.now() + 550; // 先「咻」往上 0.55 秒再炸開
      f.until = f.boom + 1500;
      for (const q of f.ps) q.p.copy(f.at);
      f.pts.visible = true;
    },
    fireflies(getChar) {
      const ch = getChar?.();
      if (!ch) return;
      const f = pick(flies);
      ch.getHeadWorldPosition(head);
      for (const q of f.ps) {
        q.p.set(head.x + (Math.random() - 0.5) * 0.4, head.y - 0.3 + Math.random() * 0.3, head.z + (Math.random() - 0.5) * 0.4);
        const a = Math.random() * Math.PI * 2;
        q.v.set(Math.cos(a) * 0.35, 0.25 + Math.random() * 0.25, Math.sin(a) * 0.35);
        q.ph = Math.random() * 6;
      }
      f.start = performance.now();
      f.until = f.start + 2800;
      f.pts.visible = true;
    },
    notes(getChar, ms = 2400, still = null) {
      const who = getChar?.();
      const n = reuse(noteSets, who, (x) => x.pts.visible);
      n.get = getChar;
      n.still = still;
      n.until = performance.now() + ms;
      if (!n.pts.visible) for (const q of n.ps) q.y = -99;
      n.spawn = 1; // 第一顆馬上出來
      n.pts.visible = true;
    },
    hearts(getChar, ms = 2800, still = null) {
      const who = getChar?.();
      const h = reuse(heartSets, who, (x) => x.sps.some((s) => s.sp.visible));
      h.get = getChar;
      h.still = still;
      h.until = performance.now() + ms;
      h.spawn = 1;
    },
    bulb(getChar) {
      const who = getChar?.();
      if (!who) return;
      const b = reuse(thinks, who, (x) => x.dot.visible || x.bulb.visible);
      b.get = getChar;
      b.start = performance.now();
      b.until = b.start + 3200;
    },
    update(dt, elapsed) {
      const now = performance.now();
      // 👋 泡泡：彈出來、往上飄一點、最後淡掉
      for (const h of hellos) {
        if (!h.sp.visible) continue;
        const ch = h.get?.();
        if (!ch || now > h.until) {
          h.sp.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        const t = (now - h.start) / 1000;
        const pop = Math.min(1, t / 0.18) * (1 + 0.15 * Math.max(0, 1 - t / 0.35));
        h.sp.position.set(head.x, head.y + 1.3 + t * 0.06, head.z); // 名牌上面（12/6：0.95 在營火前會被火光蓋掉）
        h.sp.scale.set(1.3 * pop, 0.52 * pop, 1);
        h.sp.material.opacity = Math.min(1, (h.until - now) / 400);
      }
      // 🫡 煙火：先往上，再炸開往外、往下掉
      for (const f of fws) {
        if (!f.pts.visible) continue;
        if (now > f.until) {
          f.pts.visible = false;
          continue;
        }
        if (now < f.boom) {
          f.at.y += dt * 1.6;
          f.ps.forEach((q, i) => {
            q.p.copy(f.at);
            if (i > 2) q.p.y = -99; // 往上時只看到一顆小火光
            q.p.toArray(f.pos, i * 3);
          });
        } else {
          if (f.ps[3].p.y === -99) {
            for (const q of f.ps) {
              q.p.copy(f.at);
              const a = Math.random() * Math.PI * 2;
              const b = Math.acos(Math.random() * 2 - 1);
              const sp = 1.2 + Math.random() * 0.6;
              q.v.set(Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp);
            }
          }
          f.ps.forEach((q, i) => {
            q.v.y -= 1.8 * dt;
            q.v.multiplyScalar(1 - 1.6 * dt);
            q.p.addScaledVector(q.v, dt);
            q.p.toArray(f.pos, i * 3);
          });
          f.pts.material.opacity = Math.min(1, (f.until - now) / 600);
        }
        f.geo.attributes.position.needsUpdate = true;
      }
      // 🙋 螢火蟲：慢慢往外、往上飄，一閃一閃，最後散掉
      for (const f of flies) {
        if (!f.pts.visible) continue;
        if (now > f.until) {
          f.pts.visible = false;
          continue;
        }
        f.ps.forEach((q, i) => {
          q.ph += dt * 3;
          q.p.x += (q.v.x + Math.sin(q.ph) * 0.25) * dt;
          q.p.y += (q.v.y + Math.cos(q.ph * 1.3) * 0.15) * dt;
          q.p.z += (q.v.z + Math.cos(q.ph) * 0.25) * dt;
          q.p.toArray(f.pos, i * 3);
        });
        const left = f.until - now;
        f.pts.material.opacity = Math.min(1, left / 900) * (0.65 + 0.35 * Math.sin(elapsed * 9));
        f.geo.attributes.position.needsUpdate = true;
      }
      // 👏 音符：拍手的時候每 0.45 秒冒一顆，左右搖著往上飄
      for (const n of noteSets) {
        if (!n.pts.visible) continue;
        const ch = n.get?.();
        if (ch && n.still?.()) n.until = Math.max(n.until, now + 200);
        if (!ch || now > n.until + 1600) {
          n.pts.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        n.spawn += dt * (now < n.until ? 2.2 : 0);
        n.ps.forEach((q, i) => {
          if (q.y < -50 && n.spawn >= 1) {
            n.spawn -= 1;
            q.x = head.x + (Math.random() - 0.5) * 0.35;
            q.z = head.z + (Math.random() - 0.5) * 0.35;
            q.y = head.y + 0.25;
            q.vy = 0.55 + Math.random() * 0.2;
            q.ph = Math.random() * 6;
          }
          if (q.y > -50) {
            q.y += q.vy * dt;
            q.ph += dt * 4;
            if (q.y > head.y + 1.5) q.y = -99;
          }
          n.pos[i * 3] = q.x + Math.sin(q.ph) * 0.07;
          n.pos[i * 3 + 1] = q.y;
          n.pos[i * 3 + 2] = q.z;
        });
        n.geo.attributes.position.needsUpdate = true;
      }
      // 💕 愛心泡泡：從胸前冒出來，往上飄、慢慢變大、變淡
      for (const h of heartSets) {
        const ch = h.get?.();
        const alive = h.sps.some((s) => s.sp.visible);
        if (!ch) {
          if (alive) for (const s of h.sps) s.sp.visible = false;
          continue;
        }
        if (h.still?.()) h.until = Math.max(h.until, now + 200);
        if (!alive && now > h.until) continue;
        ch.getHeadWorldPosition(head);
        ch.root.getWorldPosition(feet);
        h.spawn += dt * (now < h.until ? 2.5 : 0);
        for (const s of h.sps) {
          if (s.t >= 1.6 && h.spawn >= 1) {
            h.spawn -= 1;
            s.t = 0;
            s.x = (Math.random() - 0.5) * 0.3;
            s.z = (Math.random() - 0.5) * 0.3;
            s.sp.visible = true;
          }
          if (!s.sp.visible) continue;
          s.t += dt;
          if (s.t >= 1.6) {
            s.sp.visible = false;
            continue;
          }
          const k = s.t / 1.6;
          const y0 = feet.y + (head.y - feet.y) * 0.55; // 胸前
          s.sp.position.set(head.x + s.x + Math.sin(s.t * 5) * 0.05, y0 + k * 1.1, head.z + s.z);
          const sc = 0.14 + k * 0.22;
          s.sp.scale.set(sc, sc, 1);
          s.sp.material.opacity = k < 0.8 ? 0.95 : (1 - k) * 5 * 0.95;
        }
      }
      // 🤔 想一想：0～1.8 秒點點一個一個出來，之後換成燈泡亮一下
      for (const b of thinks) {
        const ch = b.get?.();
        if (!ch || now > b.until) {
          b.dot.visible = b.bulb.visible = false;
          continue;
        }
        ch.getHeadWorldPosition(head);
        const t = (now - b.start) / 1000;
        if (t < 1.8) {
          b.dot.visible = true;
          b.bulb.visible = false;
          b.dot.material.map = dots[Math.min(2, Math.floor(t / 0.6))];
          b.dot.position.set(head.x, head.y + 1.2, head.z);
          b.dot.scale.set(0.36, 0.18, 1);
        } else {
          b.dot.visible = false;
          b.bulb.visible = true;
          const k = Math.min(1, (t - 1.8) / 0.15);
          const pulse = 1 + 0.08 * Math.sin(t * 14);
          b.bulb.position.set(head.x, head.y + 1.3, head.z);
          b.bulb.scale.set(0.38 * k * pulse, 0.5 * k * pulse, 1);
          b.bulb.material.opacity = Math.min(1, (b.until - now) / 300);
        }
      }
    },
  };
}
