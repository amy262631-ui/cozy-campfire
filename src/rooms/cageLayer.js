import { CAGE_SPOTS, CAGE_NEAR, aquaOpen } from '../game/aquatic.js';
import { buildCagePost, buildCageBuoy } from './aquaModels.js';
import { t } from '../i18n/i18n.js';

/**
 * 🪤 湖畔碼頭的水底籠子（12/11；規則在 game/aquatic.js、伺服器 handlers/aquaCage.js）
 *   碼頭兩邊幾根小木樁＝放籠點；自己放了籠子的點，水面浮一顆紅白浮標，可以收的時候浮標冒金光
 *   只看得到自己的（跟採集點一樣每個人分開）
 *   setState(info)  伺服器 cageInfo 的結果　near(pos) → 最近的放籠點編號或 null　prompt(pos)
 */
export function createCageLayer(group, waterY) {
  const spots = [];
  if (aquaOpen()) {
    CAGE_SPOTS.forEach((sp, s) => {
      const post = buildCagePost();
      post.position.set(sp.x, 0, sp.z);
      group.add(post);
      const buoy = buildCageBuoy();
      buoy.position.set(sp.x + Math.sign(sp.x) * 0.45, waterY + 0.02, sp.z);
      buoy.visible = false;
      group.add(buoy);
      spots.push({ s, x: sp.x, z: sp.z, buoy, c: null });
    });
  }
  let skew = 0;
  let info = null;
  const now = () => Date.now() + skew;

  return {
    setState(res) {
      if (!res?.ok) return;
      info = res;
      skew = (res.now ?? Date.now()) - Date.now();
      for (const p of spots) {
        p.c = res.list?.find((c) => c.s === p.s) ?? null;
        p.buoy.visible = !!p.c;
      }
    },
    get info() {
      return info;
    },
    /** 這個放籠點的狀態：null 空的／{ c, ready, left（毫秒） } */
    stateOf(s) {
      const p = spots[s];
      if (!p?.c) return null;
      const left = p.c.readyAt - now();
      return { c: p.c, ready: left <= 0, left };
    },
    near(pos) {
      let best = null;
      let bd = CAGE_NEAR;
      for (const p of spots) {
        const d = Math.hypot(pos.x - p.x, pos.z - p.z);
        if (d < bd) [best, bd] = [p.s, d];
      }
      // ⛵ 12/13 玩家反應：碼頭上籠子搶走「上船」→ 旁邊有船可以坐時，要貼著木樁（0.7 公尺內）才算籠子
      if (best != null && bd > 0.7 && this.blocked?.(pos)) return null;
      return best;
    },
    prompt(pos) {
      const s = this.near(pos);
      if (s == null) return null;
      const st = this.stateOf(s);
      if (!st) return info && !info.own ? t('<kbd>E</kbd> 🪤 水底籠子（看看怎麼放）') : t('<kbd>E</kbd> 🪤 放籠子');
      if (st.ready) return t('<kbd>E</kbd> 🪤 收籠子！');
      return t('🪤 籠子泡在水裡，還要 {m} 分鐘', { m: Math.max(1, Math.ceil(st.left / 60000)) });
    },
    update(dt, time) {
      for (const p of spots) {
        if (!p.buoy.visible) continue;
        p.buoy.userData.setReady(p.c.readyAt <= now());
        p.buoy.userData.bob(time + p.s);
      }
    },
  };
}
