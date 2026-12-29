import { t } from '../i18n/i18n.js';

/**
 * 🍲 團圓大圓桌的鴛鴦火鍋（作者 12/29 08:50「桌子中間有火鍋 熱騰騰 他有互動嗎」、08:55「互動可」）
 *   坐在圓凳上按 F（手機「🥢 涮一口」）：隨機夾一樣，捧著碗吃，頭上冒那樣料、再冒一句話；同屋的人都看得到
 *   純粹好玩：不送松果、不用材料、不會吃掉桌上請客的料理
 */
const FOOD = [['🥩', 0xb5564a], ['🍤', 0xffa883], ['🥬', 0xbfe08e], ['🌽', 0xffd04a], ['🍄', 0x8a5636], ['🍡', 0xfff8ec]];
const LINES = ['燙燙燙！', '好吃！', '呼～好暖', '再來一口！'];

export function createHotpot({ actions, bubbles, audio, net, remotes, player, home, tipOnce }) {
  let next = 0;
  let last = -1;
  const show = (who, n) => {
    bubbles.show(who, FOOD[n % 6][0], { emoji: true });
    setTimeout(() => bubbles.show(who, t(LINES[Math.floor(n / 6) % 4])), 1500);
  };
  actions.onHotpot = () => {
    const now = performance.now();
    if (now < next) return;
    next = now + 2800;
    let f = Math.floor(Math.random() * 6);
    if (f === last) f = (f + 1) % 6; // 不要連兩次夾到一樣的
    last = f;
    const n = f + 6 * Math.floor(Math.random() * 4);
    home.hotpotPop(player.position);
    audio.sfx('plop');
    actions.eatDish(FOOD[f][1]);
    show('self', n);
    net.socket?.emit('homeFx', { g: 'hotpot', n });
  };
  actions.onHotpotSit = () => tipOnce('hotpot', t('💡 按 F（手機按「涮一口」）可以吃火鍋'));
  return {
    /** 別人夾了一口 */
    other(id, n = 0) {
      const p = remotes.get(id);
      if (!p) return;
      home.hotpotPop(p.pos);
      if (Math.hypot(p.pos.x - player.position.x, p.pos.z - player.position.z) < 6) audio.sfx('plop');
      show(id, n);
    },
  };
}
