import { t } from '../i18n/i18n.js';
import { stackAt, gridOf } from '../game/furnitureCatalog.js';
import { cellCenter } from '../rooms/homeRoom.js';

/**
 * 🏁 12/13 終點地墊：在帳篷裡踩到它 → 「🎉 走出 ○○ 的迷宮了！」＋彩帶＋音效；房間裡的人也看得到（'goalReach'）
 *   每次進門只算一次（出去再進來可以再一次）；不計時（作者：大家慢慢體驗）
 */
const CELL = 0.8; // homeRoom 的一格
export function setupGoalMat({ net, hud, audio, player, room: roomNow, homeRoom, eggFx, remotes }) {
  let done = false;
  let visit = '';
  setInterval(() => {
    const room = roomNow();
    const h = homeRoom.home;
    const key = room?.id === 'home' && h ? `${h.name ?? ''}|${homeRoom.mine ? 'me' : ''}` : '';
    if (key !== visit) (visit = key), (done = false); // 換了一間（或出去了）：重新算
    if (!key || done) return;
    const g = gridOf(h);
    const p = player.position;
    if (p.y > 0.5) return; // 在二樓
    const c0 = cellCenter(0, 0, g);
    const x = Math.round((p.x - c0.x) / CELL);
    const z = Math.round((p.z - c0.z) / CELL);
    if (!stackAt(h.items, x, z).some((it) => it.i === 'goal_mat')) return;
    done = true;
    audio.sfx('legend');
    eggFx?.confetti?.(() => player.character);
    hud.toast(homeRoom.mine ? t('🏁 走到終點了！') : t('🎉 走出 {name} 的迷宮了！', { name: h.name ?? '' }), 5000);
    if (net.online) net.socket.emit('goalReach');
  }, 250);
  net.on('goalReach', ({ id, name }) => {
    if (id === net.id) return;
    hud.toast(t('🏁 {name} 走到終點了！', { name }), 4000);
    const r = remotes.get(id);
    if (r?.character) eggFx?.confetti?.(() => r.character);
  });
}
