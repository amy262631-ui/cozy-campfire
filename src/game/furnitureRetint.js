import * as THREE from 'three';

/**
 * 🎨 12/29 作者：「照片牆跟畫板玩家當初有買顏色，但是現在優化後顏色被改掉」
 *   換新模型時很多顏色直接畫在形狀上（頂點顏色、noTint），買的顏色就套不上去。
 *   這裡照優化前的規則把「畫在形狀上」的顏色重新染一次：灰、白、深木頭色不動，其他跟著買的顏色走。
 *   ⚠️ 以後換家具模型：先跑 scripts/check-tint 的比對（docs/交接說明.md），賣過顏色的地方要留著能換
 *   值＝(h, s, l, x, y, z) → 這個點要不要染；h、s、l 跟 furniture.js 的 tint 一樣是線性色彩
 */
const any = () => true;
const noGold = (h, s, l) => !(h > 0.07 && h < 0.145 && s > 0.55 && l < 0.55); // 金色小零件留著
export const RETINT = {
  // 回 2＝深木頭色也要染（蒸籠的竹編本來就跟著換色）
  easel: any, pass_photowall: any, mer_snowman: any, mer_mochi: (h) => (h > 0.03 && h < 0.16 ? 2 : 1), cn_chair: any, mer_fuku: any, cn_lantern: any,
  pass_canopybed: noGold, pass_moonhammock: noGold, mer_lantern: any, candles: any, mer_parasol: (h, s, l) => l < 0.7 && noGold(h, s, l), mer_crabnet: any,
  moonlamp: any, stump: any, fishbowl: any, jp_scroll: any, table: any, jp_chabudai: any, mer_scale: any, pass_chandelier: any,
};
const cache = new Map();
const c = new THREE.Color();
const q = {};
/** 染好的形狀（同一個形狀、同一個顏色只做一次；只多一份顏色，其他共用） */
export function retintGeo(geo, cv, id, share) {
  const pick = RETINT[id];
  const col = geo.attributes.color;
  if (!pick || !col) return geo;
  const key = `${geo.uuid}|${cv.id}|${id}`;
  if (cache.has(key)) return cache.get(key);
  const pos = geo.attributes.position;
  const ix = geo.index;
  const [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const n = pos.count;
  const out = new Float32Array(n * 3);
  const hit = new Array(n);
  const area = new Map();
  for (let i = 0; i < n; i++) {
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    c.toArray(out, i * 3);
    c.getHSL(q);
    const wood = q.h > 0.03 && q.h < 0.13 && q.l < 0.42;
    const p = pick(q.h, q.s, q.l, pos.getX(i), pos.getY(i), pos.getZ(i));
    if (!p || (p !== 2 && (q.s < 0.15 || wood))) continue;
    hit[i] = [q.h, q.s, q.l, Math.round(q.h * 12) % 12];
  }
  // 🎫 跳色：面積最大的那個顏色用主色，其他用第二個顏色
  if (cv.duo)
    for (let t = 0, m = ix ? ix.count : n; t < m; t += 3) {
      const [a, b, d] = ix ? [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)] : [t, t + 1, t + 2];
      if (!hit[a]) continue;
      A.fromBufferAttribute(pos, a);
      B.fromBufferAttribute(pos, b).sub(A);
      C.fromBufferAttribute(pos, d).sub(A);
      area.set(hit[a][3], (area.get(hit[a][3]) ?? 0) + B.cross(C).length());
    }
  const main = cv.duo ? [...area].sort((a, b) => b[1] - a[1])[0]?.[0] : null;
  for (let i = 0; i < n; i++) {
    if (!hit[i]) continue;
    const [, s, l, k] = hit[i];
    const v = cv.duo && k !== main ? cv.duo : cv;
    if (v.l != null) c.setHSL(v.hue, v.sat, Math.min(0.94, Math.max(0.2, v.l + (l - 0.6) * 0.35)));
    else c.setHSL(v.hue, Math.max(v.sat, s * 0.7), Math.min(0.85, Math.max(0.15, l + v.light)));
    c.toArray(out, i * 3);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(geo.attributes)) if (k !== 'color') g.setAttribute(k, a);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  g.index = geo.index;
  for (const p of geo.groups) g.addGroup(p.start, p.count, p.materialIndex);
  cache.set(key, share(g));
  return g;
}
