import * as THREE from 'three';
import { t } from '../i18n/i18n.js';

/**
 * ✨ 魔法陣彩蛋（作者 12/5）：營火旁 3 個人一起 🙏 拜拜 → 營火周圍的地上浮出一個發光的魔法陣
 *   伺服器判定在 server/handlers/groupEmote.js（跟「3 人跳舞 → 彩虹營火」一樣），送 magicCircle { ms }
 *   圖案是自己畫的（同心圓環＋一圈符文＋八角星＋花形圓陣），用程式畫在 canvas 上，不用圖片檔
 *
 * 樣子：外圈符文環順時針慢慢轉、裡面的星星逆時針轉、亮度像呼吸一樣起伏，邊緣一圈小光點往上飄
 * ⚡ 規範 11～13：每幀不 new 東西；結束後幾何、材質、貼圖（顯示卡那份）全部 dispose；手機平板貼圖小一點、光點減半
 *    圖案在遊戲有空時先畫好留著（只佔一般記憶體，手機 2 張 512×512），出現時不用畫
 */
const R = 3.4; // 半徑（公尺）：蓋過營火旁兩圈圓木
const FADE_IN = 1.5;
const FADE_OUT = 2;

/** 固定種子的亂數：每次畫出來的符文都一樣 */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasOf(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  return { c, g, u: size / 2 };
}

/**
 * 發光：先用粗、淡的線畫一次（光暈），再用細、亮的線畫一次
 * （12/5 量過：canvas 的 shadowBlur 在慢手機要 80 毫秒以上、出現時會頓一下；這樣畫只要原本的 1/3 左右）
 */
function glowDraw(size, paint) {
  const { c, g, u } = canvasOf(size);
  g.globalAlpha = 0.22;
  paint(g, u, 3.2);
  g.globalAlpha = 1;
  paint(g, u, 1);
  return c;
}

const ring = (g, r, w) => {
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();
};

/** 外圈：雙線圓環、刻度、一圈 24 個符文（k＝線條粗細倍數） */
function paintOuter(g, u, k) {
  ring(g, u * 0.97, u * 0.012 * k);
  ring(g, u * 0.93, u * 0.006 * k);
  ring(g, u * 0.79, u * 0.01 * k);
  ring(g, u * 0.76, u * 0.005 * k);
  // 刻度
  g.lineWidth = u * 0.005 * k;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = u * (i % 6 === 0 ? 0.93 : 0.945);
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * u * 0.97, Math.sin(a) * u * 0.97);
    g.stroke();
  }
  // 符文：每個 2～4 筆，畫在小格子裡，沿著圓環排（固定種子，每次都一樣）
  const rnd = rng(1205);
  const N = 24;
  const cell = u * 0.055;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    g.save();
    g.rotate(a);
    g.translate(0, -u * 0.86);
    g.lineWidth = u * 0.009 * k;
    const strokes = 2 + Math.floor(rnd() * 3);
    g.beginPath();
    for (let n = 0; n < strokes; n++) {
      const p = () => [(Math.round(rnd() * 2) - 1) * cell, (Math.round(rnd() * 2) - 1) * cell];
      const [x0, y0] = p();
      const [x1, y1] = p();
      g.moveTo(x0, y0);
      if (rnd() < 0.3) g.arc(x0, y0, cell * 0.5, 0, Math.PI * (0.8 + rnd()));
      else g.lineTo(x1, y1);
    }
    g.stroke();
    // 符文之間的小圓點
    g.rotate(Math.PI / N);
    g.beginPath();
    g.arc(0, 0, u * 0.008 * Math.sqrt(k), 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

/** 裡面：八角星（兩個正方形）、星尖小圓、中間的花形圓陣 */
function paintInner(g, u, k) {
  const r = u * 0.7;
  ring(g, r, u * 0.01 * k);
  g.lineWidth = u * 0.011 * k;
  for (const off of [0, Math.PI / 4]) {
    g.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = off + (i / 4) * Math.PI * 2;
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
  }
  g.lineWidth = u * 0.007 * k;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.arc(Math.cos(a) * r, Math.sin(a) * r, u * 0.045, 0, Math.PI * 2);
    g.stroke();
  }
  ring(g, u * 0.46, u * 0.008 * k);
  // 花形圓陣：中間一圈 + 6 個圍著它的圓
  const fr = u * 0.15;
  ring(g, fr, u * 0.007 * k);
  g.lineWidth = u * 0.007 * k;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.arc(Math.cos(a) * fr, Math.sin(a) * fr, fr, 0, Math.PI * 2);
    g.stroke();
  }
  ring(g, fr * 2, u * 0.008 * k);
}

/**
 * @param {{ net: any, hud: any, parent: THREE.Object3D, inForest: () => boolean, lowFx?: boolean, sfx?: () => void }} o
 */
export function initMagicCircle({ net, hud, parent, inForest, lowFx = false, sfx }) {
  const texSize = lowFx ? 512 : 1024;
  const sparkN = lowFx ? 30 : 60;
  let fx = null; // 播的時候才建立，播完全部丟掉（畫好的圖案留著重複用）
  let art = null; // { outer, inner } 畫好的 canvas
  const draw = () => (art ??= { outer: glowDraw(texSize, paintOuter), inner: glowDraw(texSize, paintInner) });
  // 遊戲載入完、有空的時候先畫好 → 魔法陣出現那一刻不用再畫，不會頓一下
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 8000));
  idle(() => draw(), { timeout: 20000 });
  let left = 0; // 還剩幾秒
  let age = 0;
  let flash = 0;

  const build = () => {
    const g = new THREE.Group();
    g.position.y = 0.04;
    const geo = new THREE.PlaneGeometry(R * 2, R * 2);
    const mat = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }); // 正反面一次畫完，省一半
    draw();
    const outer = new THREE.Mesh(geo, mat(new THREE.CanvasTexture(art.outer), 0xffd27a));
    const inner = new THREE.Mesh(geo, mat(new THREE.CanvasTexture(art.inner), 0xffb8e8));
    for (const m of [outer, inner]) {
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 3;
      g.add(m);
    }
    inner.position.y = 0.005;
    // 邊緣往上飄的小光點
    const pos = new Float32Array(sparkN * 3);
    const spd = new Float32Array(sparkN);
    for (let i = 0; i < sparkN; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = R * (0.75 + Math.random() * 0.22);
      pos.set([Math.cos(a) * r, Math.random() * 2, Math.sin(a) * r], i * 3);
      spd[i] = 0.4 + Math.random() * 0.6;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xfff0c0, size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const sparks = new THREE.Points(pGeo, pMat);
    g.add(sparks);
    parent.add(g);
    return { g, geo, outer, inner, pGeo, pMat, pos, spd };
  };

  const drop = () => {
    if (!fx) return;
    fx.g.removeFromParent();
    for (const m of [fx.outer, fx.inner]) {
      m.material.map.dispose();
      m.material.dispose();
    }
    fx.geo.dispose();
    fx.pGeo.dispose();
    fx.pMat.dispose();
    fx = null;
  };

  net.on('magicCircle', ({ ms } = {}) => {
    const sec = Number.isFinite(ms) && ms > 1000 && ms <= 60000 ? ms / 1000 : 30;
    const fresh = !fx;
    if (fresh) {
      fx = build();
      age = 0;
    } else flash = 1; // 還亮著又拜出來一次：閃一下、時間重新算（12/24 作者：下一個魔法陣不能等）
    left = sec;
    if (inForest()) {
      if (fresh) hud.toast(t('✨ 大家一起拜拜，地上浮出了魔法陣！'), 4500);
      sfx?.();
    }
  });

  return {
    update(dt) {
      if (!fx) return;
      age += dt;
      left -= dt;
      if (left <= 0) return drop();
      const k = Math.min(1, age / FADE_IN) * Math.min(1, left / FADE_OUT);
      flash = Math.max(0, flash - dt / 1.2);
      const breathe = flash * 0.6 + 0.72 + 0.28 * Math.sin(age * 2.2);
      fx.outer.material.opacity = k * breathe;
      fx.inner.material.opacity = k * (flash * 0.6 + 0.65 + 0.35 * Math.sin(age * 2.2 + 1.3));
      fx.pMat.opacity = k * 0.9;
      fx.outer.rotation.z -= dt * 0.12;
      fx.inner.rotation.z += dt * 0.2;
      const p = fx.pos;
      for (let i = 0; i < fx.spd.length; i++) {
        const y = p[i * 3 + 1] + fx.spd[i] * dt;
        p[i * 3 + 1] = y > 2.2 ? 0 : y;
      }
      fx.pGeo.attributes.position.needsUpdate = true;
    },
    dispose: drop,
  };
}
