import { createRain, LOOP } from './rainDance.js';
import { OUTFIT_BY_ID } from '../game/outfits.js';

/**
 * 🌧️ 誰在雨中跳舞（自己和朋友；每個人的畫面自己算，不用跟伺服器說）
 *   穿青蛙連帽雨衣＋跳舞 → 頭上下雨；2.4 公尺內一起跳的人共用一朵大雲、舞步對齊
 *   ⚡ 最多同時 MAX 個人有雨（近的先），其他人只跳舞
 */
const MAX = 5;
const NEAR = 2.4;
const id = (v) => String(v ?? '').split('~')[0];
export const isRainy = (wear) => OUTFIT_BY_ID[id(wear?.coat)]?.st === 'raincoat';

/** people() → [{ key, fox, at: {x,z}, box: 掛在哪個群組, wear }]，第一個是自己。沒有聲音（作者 12/28 20:13「乾脆不要配音」） */
export function initRainParty({ people }) {
  const live = new Map();
  let wait = 0;
  let list = [];
  const end = (k, o) => {
    o.fox.rainT = null;
    o.rain.dispose();
    live.delete(k);
  };
  return (dt) => {
    if ((wait -= dt) <= 0) (wait = live.size ? 0.1 : 0.2), (list = people());
    const me = list[0];
    const on = [];
    for (const p of list) if (p.fox?.pose === 'dance' && isRainy(p.wear)) on.push(p);
    if (!on.length && !live.size) return;
    on.sort((a, b) => dist(a.at, me.at) - dist(b.at, me.at));
    on.length = Math.min(on.length, MAX);
    for (const p of on) {
      const o = live.get(p.key);
      if (o && o.fox !== p.fox) end(p.key, o); // 換了動物
      if (!live.has(p.key)) {
        const rain = createRain();
        p.box.add(rain.group);
        live.set(p.key, { fox: p.fox, rain, t: 0, bye: 0, at: p.at, brolly: null });
      }
      const n = live.get(p.key);
      n.at = p.at;
      n.seen = true;
      n.brolly = p.fox.outfit?.hand?.visible && OUTFIT_BY_ID[id(p.wear.hand)]?.kind === 'pbrolly' ? p.fox.outfit.hand : null;
    }
    // 站在一起的：跟著最早開始跳的那個人，雲放在大家中間
    const L = [...live.values()];
    for (const o of L) {
      o.lead = o;
      for (const q of L) if (q !== o && q.seen && o.seen && dist(q.at, o.at) < NEAR && (q.t > o.lead.t + 0.001 || (Math.abs(q.t - o.lead.t) <= 0.001 && q.at.x < o.lead.at.x))) o.lead = q;
    }
    for (const [k, o] of [...live]) {
      const gone = !o.seen;
      o.seen = false;
      if (gone) {
        if ((o.bye += dt) > 0.45 || !o.rain.group.parent) {
          end(k, o);
          continue;
        }
        o.fox.rainT = null;
      } else o.bye = 0;
      if (o.lead !== o && !gone) o.t = o.lead.t; // 舞步對齊
      const mates = L.filter((q) => q !== o && q.lead === o.lead);
      const n = mates.length + 1;
      const y = o.fox.root.parent?.rotation.y ?? 0;
      let [cx, cz] = [0, 0];
      if (n > 1) {
        for (const q of mates) (cx += q.at.x - o.at.x), (cz += q.at.z - o.at.z);
        (cx /= n), (cz /= n);
        const s = o.fox.root.parent?.scale.x || 1;
        [cx, cz] = [(cx * Math.cos(y) - cz * Math.sin(y)) / s, (cx * Math.sin(y) + cz * Math.cos(y)) / s];
      }
      const top = Math.min(1.75, Math.max(1.4, 0.98 + (o.fox.headStone?.position.y ?? 0.4))) + (o.brolly ? 0.34 : 0);
      if (!gone) o.t += dt;
      if (!gone) o.fox.rainT = o.t % LOOP;
      o.rain.update(o.t, dt, { top, brolly: o.brolly, cloud: o.lead === o, big: Math.min(1.7, 1 + (n - 1) * 0.28), cx, cz, fade: 1 - o.bye / 0.45 });
    }
  };
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
