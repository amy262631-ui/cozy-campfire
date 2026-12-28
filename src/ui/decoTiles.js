import { styleOf, tentTexture } from '../game/tentStyles.js';
import { floorTexture, tinted, LOFT_COLOR } from '../game/homeDeco.js';

/**
 * 🎨 屋裡地板／牆壁的小樣本（小舖「⛺ 帳篷外觀」和布置模式「🎨 地板／牆壁」共用）
 *   回傳 CSS（background…），同樣的組合只畫一次（cache 是呼叫的面板自己的 Map）
 *   op：'fl' 地板／'fl2' 二樓地板／'wl' 牆壁；o：FLOOR_OPTS／WALL_OPTS 的一項；c：顏色 id（''＝原本的）；homeStyle：帳篷花色
 */
export function decoPreviewCss(cache, op, o, c, homeStyle) {
  const key = `${op}|${o.id}|${c}|${o.id ? '' : homeStyle}`;
  if (cache.has(key)) return cache.get(key);
  const st = styleOf(homeStyle);
  const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
  let css;
  if (op !== 'wl') {
    const tex = floorTexture(tinted(o, c));
    css = tex ? `background-image:url(${tex.image.toDataURL()});background-size:200% 200%` : `background:${hex(o.color ?? (op === 'fl2' ? LOFT_COLOR : st.floor))}`;
  } else {
    const ws = o.style ? { ...st, id: `pv_${o.id}~${c}`, pattern: null, ink: null, ...tinted(o, c).style } : st;
    const tex = tentTexture(ws);
    css = tex ? `background-image:url(${tex.image.toDataURL()});background-size:${ws.pattern === 'stripe' ? '25% 100%' : '50% 50%'}` : `background:${ws.canvas}`;
  }
  cache.set(key, css);
  return css;
}
