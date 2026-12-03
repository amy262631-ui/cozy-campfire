/**
 * 🌱 新手 7 天禮（作者 12/2）：來營地的「第幾天」（不用連續）就送東西，第一天卡片上先預告明天的禮物
 *   第 2 天 🌱 新芽領巾（造型）・第 3 天 🌙 夜光餌 ×3・第 5 天 🌳 小盆景（家具）・第 7 天 🌱 新芽毛線帽（新手限定）
 *   只給新玩家：第一次來的那天 >= NB_FD（12/4 開的時候，前一週才來的人也接著算）
 */
export const NB_FD = '2026-11-28'; // 作者 12/3：跟釣魚一起 12/4 開，前一週才來的人也接著算
export const NB_DAYS = 7;
export const NB_GIFTS = {
  2: { type: 'outfit', id: 'nb_bandana', icon: '🌱', zh: '新芽領巾' },
  3: { type: 'lure', id: 'glow', n: 3, icon: '🌙', zh: '夜光餌 ×3' },
  5: { type: 'furn', id: 'bonsai', icon: '🌳', zh: '小盆景' },
  7: { type: 'outfit', id: 'nb_beanie', icon: '🌱', zh: '新芽毛線帽（新手限定）' },
};
/** 從第 d 天之後，下一個有禮物的是第幾天 */
export const nbNextDay = (d) => Object.keys(NB_GIFTS).map(Number).find((k) => k > d) ?? null;
