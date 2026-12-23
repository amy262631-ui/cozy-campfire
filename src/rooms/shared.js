import * as THREE from 'three';
import { measureRich, fillRich } from '../game/canvasText.js'; // 🔤 12/10 中文＋表情分段量、分段畫
import { t } from '../i18n/i18n.js';

/** 浮在空中的文字招牌（不受霧影響，遠遠就看得到） */
/**
 * 👀 離鏡頭太近就變透明的東西（木牌、柱子）：手機直向時，出生點剛好在木牌後面，
 * 會看到一大塊字和黑柱子擋住半個畫面（作者 11/13 同意）。main.js 每幀呼叫 updateNearFade(camera)。
 */
export const NEAR_FADE = new Set();
export function fadeNear(o) {
  o.traverse((m) => {
    if (!m.material) return;
    m.material = m.material.clone();
    m.material.transparent = true;
  });
  NEAR_FADE.add(o);
  return o;
}
const _fp = new THREE.Vector3();
/** 浮在空中的文字招牌（makeSign 做的） */
export const SIGNS = new Set();
const shown = (o) => {
  for (let q = o; q; q = q.parent) if (!q.visible) return false;
  return true;
};
/**
 * @param {boolean} compact 手機直放（作者 11/24 精簡）：招牌字縮小，只顯示離你最近的 3 個（16 公尺內）
 */
export function updateNearFade(camera, compact = false) {
  let keep = null;
  if (compact) {
    const list = [];
    for (const o of SIGNS) if (shown(o)) list.push([o.getWorldPosition(_fp).distanceTo(camera.position), o]);
    list.sort((a, b) => a[0] - b[0]);
    keep = new Set(list.filter(([d]) => d < 16).slice(0, 3).map(([, o]) => o));
  }
  for (const o of NEAR_FADE) {
    o.getWorldPosition(_fp);
    const d = _fp.distanceTo(camera.position);
    let a = d < 1.4 ? 0.08 : d > 3.4 ? 1 : 0.08 + ((d - 1.4) / 2) * 0.92;
    const sg = o.userData.sign;
    if (sg) {
      if (keep && !keep.has(o)) a = 0;
      const k = compact ? 0.62 : 1;
      if (o.scale.y !== sg.sy * k) o.scale.set(sg.sx * k, sg.sy * k, 1);
    }
    o.traverse((m) => {
      if (m.material && m.material.opacity !== a) m.material.opacity = a;
    });
  }
}

export function makeSign(text, { height = 0.32, bg = 'rgba(30, 20, 14, 0.7)', color = '#ffe9c8' } = {}) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = '700 40px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  g.font = font;
  const w = Math.ceil(measureRich(g, text, font)) + 56; // 12/10 表情另外量（iPad 名牌被切掉）
  c.width = w;
  c.height = 68;
  g.font = font;
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(2, 4, w - 4, 60, 30);
  g.fill();
  g.strokeStyle = 'rgba(255, 200, 140, 0.45)';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fillRich(g, text, w / 2, 36, font);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }),
  );
  sprite.scale.set((height * w) / 68, height, 1);
  sprite.userData.sign = { sx: sprite.scale.x, sy: sprite.scale.y };
  sprite.renderOrder = 5;
  NEAR_FADE.add(sprite);
  SIGNS.add(sprite);
  // 🧹 12/23：名牌丟掉時（帳篷更新、換區）也要從清單拿掉、圖還回去；以前一直留著，玩越久越多、越來越慢
  sprite.material.addEventListener('dispose', () => {
    NEAR_FADE.delete(sprite);
    SIGNS.delete(sprite);
    tex.dispose();
    c.width = c.height = 1;
  });
  return sprite;
}

/**
 * 通用的圓形碰撞：把位置推出 colliders，並限制在 bounds 範圍內。
 * bounds：{ type: 'circle', r, cx?, cz? } 或 { type: 'rect', minX, maxX, minZ, maxZ }，
 * 也可以傳陣列（多個區域聯集，例如碼頭＋岸邊），玩家會被拉回最近的區域。
 */
export function makeResolver(colliders, bounds) {
  const areas = Array.isArray(bounds) ? bounds : [bounds];

  const clampTo = (area, pos, radius, out) => {
    if (area.type === 'circle') {
      const cx = area.cx ?? 0;
      const cz = area.cz ?? 0;
      const lim = area.r - radius;
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d = Math.hypot(dx, dz);
      if (d <= lim) return out.set(pos.x, 0, pos.z);
      return out.set(cx + (dx / d) * lim, 0, cz + (dz / d) * lim);
    }
    return out.set(
      THREE.MathUtils.clamp(pos.x, area.minX + radius, area.maxX - radius),
      0,
      THREE.MathUtils.clamp(pos.z, area.minZ + radius, area.maxZ - radius),
    );
  };

  const tmp = new THREE.Vector3();
  const best = new THREE.Vector3();

  return function resolveCollision(pos, radius) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const min = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          const push = (min - d) / d;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      }
    }
    // 拉回最近的可活動區域
    let bestD = Infinity;
    for (const a of areas) {
      clampTo(a, pos, radius, tmp);
      const d = (tmp.x - pos.x) ** 2 + (tmp.z - pos.z) ** 2;
      if (d < bestD) {
        bestD = d;
        best.copy(tmp);
      }
      if (d === 0) break;
    }
    pos.x = best.x;
    pos.z = best.z;
  };
}

/** 低多邊形材質小工具 */
export const lowpoly = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 1, ...extra });

export function shadowAll(obj, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

/**
 * 🪑 坐墊座位（作者 12/3：專注帳篷、樹屋的坐墊要能坐）
 *   list：[{ x, z, h, face }]；走過去按 E 坐下，坐著按 E 或移動就起身
 */
export function makeCushionSeats(list, lift = 0.05) {
  const seats = list.map((s, i) => ({ ...s, i, cushion: true }));
  let last = null;
  const seatedOn = () => (last?.seat?.cushion && ['sofa', 'eat'].includes(last.state) ? last.seat : null);
  const near = (pos, d = 0.8) => {
    let best = null;
    let bd = d;
    for (const s of seats) {
      const k = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (k < bd) [best, bd] = [s, k];
    }
    return best;
  };
  return {
    seats,
    seatedOn,
    track(a) {
      last = a;
    },
    /** 坐著：位置固定在坐墊上；回傳 true 表示已經處理 */
    snap(pos) {
      const s = seatedOn();
      if (!s) return false;
      pos.set(s.x, s.h + lift, s.z);
      return true;
    },
    /** E：坐下／起身；回傳 true 表示已經處理 */
    interact(actions, taken) {
      last = actions;
      if (seatedOn()) {
        actions.stop();
        return true;
      }
      if (actions.state !== 'free') return false;
      const s = near(actions.player.position);
      if (!s) return false;
      if (taken?.(s)) actions.hud.toast(t('這個位置有人了'));
      else actions.sit(s);
      return true;
    },
    hint(actions) {
      last = actions;
      if (seatedOn()) return ['🧍', t('起身')];
      return actions.state === 'free' && near(actions.player.position) ? ['🪑', t('坐下')] : null;
    },
    prompt(actions) {
      last = actions;
      return near(actions.player.position) ? t('<kbd>E</kbd> 坐下') : null;
    },
  };
}
