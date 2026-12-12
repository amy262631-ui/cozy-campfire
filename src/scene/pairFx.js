import * as THREE from 'three';
import { t } from '../i18n/i18n.js';

/**
 * 👯 雙人動作彩蛋的特效（作者 12/12「設計兩人一起做動作有彩蛋」；觸發規則在 social/pairEmotes.js）
 *   只有特效、不給東西（作者選的）
 *   做法：一池 Sprite（一開始做好 90 個，重複用，每幀不 new）＋幾個「發射器」（一段時間內一直冒）
 *   play(kind, A, B)：A、B＝兩個人的頭頂位置（Vector3，呼叫端算好）；kind 見 KINDS
 */
const POOL = 90;

function canvasTex(size, draw) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
const textTex = (s, color, stroke = '#3a2418') =>
  canvasTex(128, (x, n) => {
    let fs = s.length > 1 ? 56 : 92;
    x.font = `900 ${fs}px system-ui, "Noto Sans TC", sans-serif`;
    const w = x.measureText(s).width;
    if (w > n - 16) x.font = `900 ${(fs = Math.floor((fs * (n - 16)) / w))}px system-ui, "Noto Sans TC", sans-serif`; // 英文、俄文比較長：縮小塞得下
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineWidth = 10;
    x.strokeStyle = stroke;
    x.strokeText(s, n / 2, n / 2 + 4);
    x.fillStyle = color;
    x.fillText(s, n / 2, n / 2 + 4);
  });

function makeTextures() {
  const glow = canvasTex(64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
  const star = canvasTex(64, (x) => {
    x.fillStyle = '#fff';
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 7 : 30;
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    x.fill();
  });
  const heart = canvasTex(128, (x) => {
    x.fillStyle = '#ff5f9a';
    x.strokeStyle = '#fff';
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(64, 112);
    x.bezierCurveTo(8, 72, 8, 18, 40, 18);
    x.bezierCurveTo(54, 18, 62, 28, 64, 38);
    x.bezierCurveTo(66, 28, 74, 18, 88, 18);
    x.bezierCurveTo(120, 18, 120, 72, 64, 112);
    x.fill();
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.7)';
    x.beginPath();
    x.ellipse(40, 42, 10, 6, -0.6, 0, Math.PI * 2);
    x.fill();
  });
  const square = canvasTex(16, (x) => ((x.fillStyle = '#fff'), x.fillRect(2, 2, 12, 12)));
  const plane = canvasTex(64, (x) => {
    x.fillStyle = '#fffdf6';
    x.strokeStyle = '#8a7a6a';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(6, 34);
    x.lineTo(58, 14);
    x.lineTo(30, 50);
    x.lineTo(26, 38);
    x.closePath();
    x.fill();
    x.stroke();
  });
  const flag = canvasTex(128, (x) => {
    x.fillStyle = '#8a6a48';
    x.fillRect(30, 10, 8, 112);
    x.fillStyle = '#ff7a3a';
    x.beginPath();
    x.moveTo(38, 14);
    x.quadraticCurveTo(80, 4, 116, 22);
    x.quadraticCurveTo(80, 40, 38, 52);
    x.fill();
    x.fillStyle = '#fff3c8';
    x.beginPath();
    x.arc(70, 30, 7, 0, Math.PI * 2);
    x.fill();
  });
  const cloud = canvasTex(128, (x) => {
    x.fillStyle = '#9aa6b8';
    for (const [cx, cy, r] of [[40, 70, 26], [64, 56, 32], [90, 70, 24], [64, 78, 26]]) {
      x.beginPath();
      x.arc(cx, cy, r, 0, Math.PI * 2);
      x.fill();
    }
  });
  const drop = canvasTex(32, (x) => {
    x.fillStyle = '#8ac8ff';
    x.beginPath();
    x.moveTo(16, 2);
    x.quadraticCurveTo(28, 20, 16, 30);
    x.quadraticCurveTo(4, 20, 16, 2);
    x.fill();
  });
  const rainbow = canvasTex(256, (x, n) => {
    const cols = ['#ff6a6a', '#ffb05a', '#ffe66a', '#7ade7a', '#6ab8ff', '#a88aff'];
    x.lineWidth = 12;
    cols.forEach((c, i) => {
      x.strokeStyle = c;
      x.beginPath();
      x.arc(n / 2, n * 0.82, n * 0.42 - i * 12, Math.PI, 0);
      x.stroke();
    });
  });
  const note = textTex('♪', '#7a9aff', '#fff');
  return { glow, star, heart, square, plane, flag, cloud, drop, rainbow, note, pa: textTex(t('啪！'), '#ffd23a'), dong: textTex(t('咚！'), '#ffb0a0'), q: textTex('?', '#9ac8ff'), bang: textTex('!', '#ffe14a') };
}

const COLORS = [0xff6a8a, 0xffc24a, 0x7ade7a, 0x6ab8ff, 0xc08aff, 0xffffff];

export function createPairFx(root) {
  const T = makeTextures();
  const sps = Array.from({ length: POOL }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    sp.visible = false;
    root.add(sp);
    return { sp, v: new THREE.Vector3(), g: 0, t: 0, life: 1, s0: 1, s1: 1, spin: 0, fadeIn: 0, pulse: 0, drag: 0 };
  });
  // 跳舞的聚光燈：地上一圈光（一個就好）
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: T.glow, color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  spot.rotation.x = -Math.PI / 2;
  spot.visible = false;
  root.add(spot);
  let spotT = 9;
  const emitters = []; // { until, every, acc, fn }
  const _m = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();

  /** 拿一個空的 sprite 設定好 */
  function spawn(map, x, y, z, o = {}) {
    const p = sps.find((q) => !q.sp.visible) ?? sps.reduce((a, q) => (q.t / q.life > a.t / a.life ? q : a));
    const m = p.sp.material;
    m.map = map;
    m.color.setHex(o.color ?? 0xffffff);
    m.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    m.rotation = o.rot ?? 0;
    m.opacity = 1;
    m.needsUpdate = true;
    p.sp.position.set(x, y, z);
    p.v.set(o.vx ?? 0, o.vy ?? 0, o.vz ?? 0);
    p.g = o.g ?? 0;
    p.t = 0;
    p.life = o.life ?? 1.5;
    p.s0 = o.s0 ?? o.s ?? 0.3;
    p.s1 = o.s1 ?? p.s0;
    p.spin = o.spin ?? 0;
    p.fadeIn = o.fadeIn ?? 0;
    p.pulse = o.pulse ?? 0;
    p.drag = o.drag ?? 0;
    p.sp.scale.setScalar(p.s0);
    p.sp.visible = true;
    return p;
  }
  const emit = (sec, every, fn) => emitters.push({ until: performance.now() + sec * 1000, every, acc: every, fn });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const col = () => COLORS[Math.floor(Math.random() * COLORS.length)];
  const burst = (map, at, n, sp, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const u = rnd(0.3, 1);
      spawn(map, at.x, at.y, at.z, { vx: Math.cos(a) * sp * u, vy: rnd(-0.3, 1) * sp, vz: Math.sin(a) * sp * u, color: o.color ?? col(), add: o.add, life: rnd(0.7, 1.2) * (o.life ?? 1), s: o.s ?? 0.12, s1: o.s1 ?? 0.02, g: o.g ?? -2, drag: 1.5, spin: rnd(-6, 6) });
    }
  };

  /** 每一組的特效（A、B：兩個人的頭頂） */
  const KINDS = {
    // 👋＋👋 擊掌：中間「啪！」＋星星炸開
    wave(A, B, M) {
      _m.copy(M).setY(M.y - 0.25);
      spawn(T.pa, _m.x, _m.y + 0.25, _m.z, { s0: 0.3, s1: 0.95, life: 1.2, vy: 0.5 });
      burst(T.star, _m, 16, 2.2, { add: true, s: 0.16 });
    },
    // 🫡＋🫡 立正：中間升起一面小營地旗＋閃光
    salute(A, B, M) {
      spawn(T.flag, M.x, M.y - 0.9, M.z, { vy: 0.8, drag: 0.9, s0: 0.7, s1: 0.95, life: 2.8 });
      emit(1.6, 0.12, () => spawn(T.star, M.x + rnd(-0.4, 0.4), M.y + rnd(-0.2, 0.5), M.z + rnd(-0.4, 0.4), { add: true, color: 0xffe9a8, s0: 0.15, s1: 0, life: 0.6 }));
    },
    // 🙋＋🙋 掰掰：一群紙飛機一起飛走
    bye(A, B, M) {
      for (let i = 0; i < 6; i++) {
        const a = rnd(0, Math.PI * 2);
        spawn(T.plane, M.x + rnd(-0.2, 0.2), M.y + rnd(-0.1, 0.2), M.z + rnd(-0.2, 0.2), { vx: Math.cos(a) * 1.1, vy: rnd(0.3, 0.7), vz: Math.sin(a) * 1.1, s: 0.38, life: 2.6, fadeIn: 0.1 });
      }
    },
    // 🙏＋🙏 一起許願：天上劃過一顆流星（拖著尾巴）
    pray(A, B, M) {
      const s = spawn(T.glow, M.x - 3, M.y + 2.4, M.z - 1, { vx: 4.2, vy: -0.9, vz: 0.6, add: true, color: 0xfff4c8, s: 0.7, life: 1.6 });
      emit(1.5, 0.03, () => spawn(T.glow, s.sp.position.x, s.sp.position.y, s.sp.position.z, { add: true, color: 0xffe6a0, s0: 0.35, s1: 0, life: 0.6 }));
      emit(2.2, 0.2, () => spawn(T.star, M.x + rnd(-0.6, 0.6), M.y + rnd(0, 0.6), M.z + rnd(-0.6, 0.6), { add: true, color: 0xfff4c8, s0: 0.12, s1: 0, life: 0.8, vy: 0.2 }));
    },
    // 💃＋💃 雙人舞：地上一圈聚光燈＋繞著兩個人轉的光點、音符
    dance(A, B, M) {
      spotT = 0;
      spot.position.set(M.x, 0.05, M.z);
      spot.scale.setScalar(Math.max(1.3, A.distanceTo(B) * 0.5 + 0.9));
      spot.visible = true;
      let a = 0;
      emit(4, 0.08, () => {
        a += 0.55;
        const r = spot.scale.x * 0.9;
        spawn(T.glow, M.x + Math.cos(a) * r, M.y - 0.6 + Math.sin(a * 2) * 0.2, M.z + Math.sin(a) * r, { add: true, color: col(), s0: 0.22, s1: 0, life: 0.9, vy: 0.4 });
      });
      emit(4, 0.4, () => spawn(T.note, M.x + rnd(-0.6, 0.6), M.y, M.z + rnd(-0.6, 0.6), { s: 0.3, life: 1.4, vy: 0.6, fadeIn: 0.15 }));
    },
    // 👏＋👏 拍手：星星雨落在兩個人身上
    clap(A, B, M) {
      emit(2.4, 0.06, () => spawn(T.star, M.x + rnd(-1.2, 1.2), M.y + 1.4, M.z + rnd(-1.2, 1.2), { add: true, color: col(), s0: 0.16, s1: 0.06, vy: -1.2, life: 1.5, spin: rnd(-3, 3) }));
    },
    // 🦘＋🦘 同步跳：兩個人腳邊各噴一門彩帶炮
    jump(A, B) {
      for (const P of [A, B]) {
        _a.copy(P).setY(P.y - 0.9);
        for (let i = 0; i < 26; i++) spawn(T.square, _a.x, _a.y, _a.z, { vx: rnd(-1.2, 1.2), vy: rnd(3.2, 5), vz: rnd(-1.2, 1.2), g: -6, drag: 0.8, color: col(), s: 0.07, life: rnd(1.4, 2), spin: rnd(-8, 8) });
      }
    },
    // 💕＋💕 大愛心：中間一顆大愛心慢慢浮上去、噗通噗通
    heart(A, B, M) {
      spawn(T.heart, M.x, M.y, M.z, { s0: 0.1, s1: 0.95, life: 2.8, vy: 0.25, pulse: 1 });
      emit(2.4, 0.15, () => spawn(T.heart, M.x + rnd(-0.7, 0.7), M.y - 0.3, M.z + rnd(-0.7, 0.7), { s0: 0.1, s1: 0.22, life: 1.4, vy: 0.6 }));
    },
    // 🙇＋🙇 頭碰頭：「咚！」＋頭上轉圈的小星星
    bow(A, B, M) {
      M.y -= 0.15; // M 是這一次自己的一份，發射器之後還會用
      spawn(T.dong, M.x, M.y + 0.35, M.z, { s0: 0.3, s1: 0.85, life: 1.3, vy: 0.3 });
      let a = 0;
      emit(1.8, 0.05, () => {
        a += 0.6;
        spawn(T.star, M.x + Math.cos(a) * 0.3, M.y + 0.05, M.z + Math.sin(a) * 0.3, { add: true, color: 0xffe14a, s0: 0.13, s1: 0, life: 0.35 });
      });
    },
    // 🤔＋🤔 靈光一閃：兩個「?」飄到中間，變成一個大「!」
    think(A, B, M) {
      for (const P of [A, B]) {
        const q = spawn(T.q, P.x, P.y + 0.3, P.z, { s: 0.45, life: 0.9 });
        q.v.set((M.x - P.x) / 0.9, 0.2, (M.z - P.z) / 0.9);
      }
      setTimeout(() => {
        spawn(T.bang, M.x, M.y + 0.5, M.z, { s0: 0.4, s1: 1.0, life: 1.5, vy: 0.2 });
        burst(T.glow, _b.copy(M).setY(M.y + 0.5), 14, 1.6, { add: true, color: 0xfff0a0, s: 0.18 });
      }, 850);
    },
    // 😭＋😭 一起哭：頭上一朵小烏雲下雨，雨停了出彩虹
    cry(A, B, M) {
      const c = spawn(T.cloud, M.x, M.y + 0.7, M.z, { s0: 0.4, s1: 1.1, life: 2.6, fadeIn: 0.2 });
      c.drag = 0;
      emit(2.2, 0.04, () => spawn(T.drop, M.x + rnd(-0.45, 0.45), M.y + 0.55, M.z + rnd(-0.25, 0.25), { s: 0.07, vy: -2.6, life: 0.45 }));
      setTimeout(() => spawn(T.rainbow, M.x, M.y + 0.55, M.z, { s0: 0.4, s1: 1.4, life: 2.2, fadeIn: 0.3 }), 2100);
    },
    // 😭＋💕 安慰：眼淚變成一道小彩虹＋小愛心
    comfort(A, B, M) {
      spawn(T.rainbow, M.x, M.y + 0.2, M.z, { s0: 0.3, s1: 1.3, life: 2.8, fadeIn: 0.4, vy: 0.08 });
      emit(2.4, 0.2, () => spawn(T.heart, M.x + rnd(-0.5, 0.5), M.y - 0.2, M.z + rnd(-0.5, 0.5), { s0: 0.08, s1: 0.18, life: 1.3, vy: 0.5 }));
    },
  };

  return {
    play(kind, A, B) {
      const f = KINDS[kind];
      if (!f) return;
      _m.addVectors(A, B).multiplyScalar(0.5);
      _m.y += 0.15;
      f(A, B, _m.clone()); // 發射器、setTimeout 之後還會用到中心點：這裡留一份（只在觸發的那一下，不是每幀）
    },
    update(dt) {
      const now = performance.now();
      for (let i = emitters.length - 1; i >= 0; i--) {
        const e = emitters[i];
        if (now > e.until) {
          emitters.splice(i, 1);
          continue;
        }
        e.acc += dt;
        while (e.acc >= e.every) (e.acc -= e.every), e.fn();
      }
      for (const p of sps) {
        if (!p.sp.visible) continue;
        p.t += dt;
        const u = p.t / p.life;
        if (u >= 1) {
          p.sp.visible = false;
          continue;
        }
        p.v.y += p.g * dt;
        if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
        p.sp.position.addScaledVector(p.v, dt);
        let s = p.s0 + (p.s1 - p.s0) * Math.min(1, u * 1.6);
        if (p.pulse) s *= 1 + Math.sin(p.t * 9) * 0.06;
        p.sp.scale.setScalar(s);
        p.sp.material.rotation += p.spin * dt;
        const fin = p.fadeIn ? Math.min(1, p.t / p.fadeIn) : 1;
        p.sp.material.opacity = fin * (u > 0.7 ? (1 - u) / 0.3 : 1);
      }
      if (spot.visible) {
        spotT += dt;
        spot.material.opacity = Math.min(1, spotT * 3) * Math.max(0, Math.min(1, (4.2 - spotT) / 0.6)) * 0.55;
        if (spotT > 4.2) spot.visible = false;
      }
    },
  };
}
