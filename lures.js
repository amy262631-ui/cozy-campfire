/**
 * 🪱 特殊魚餌（作者 11/29：給松果很多的釣魚玩家，會一直用掉）
 * 小舖「🎣 釣具」買，放背包；釣魚時按「🪱 餌」掛上，10 分鐘有效（同一種可以再掛一包，最多疊到 20 分鐘；換另一種會蓋掉）
 *   glow 🌙 夜光餌：★3 以上的稀有魚多一點（白天 ×1.3、晚上 6 點～早上 6 點 ×1.6）
 *   deep ⚓ 深水餌：釣到的魚比較大（尺寸比較常接近最大）
 * 作者 11/29：一次只有一種餌有效（魚飼料、夜光餌、深水餌三選一，換了原本的就結束）；釣魚時右邊一顆「🪱 魚餌」按鈕，點了再 3 選 1。
 * 作者 11/29：🎣 釣魚大賽期間特殊魚餌都不能用、也沒效果（只能用原本的魚飼料），比賽後才恢復。
 */
export const LURES = {
  glow: { id: 'glow', icon: '🌙', zh: '夜光餌', price: 40, hint: '稀有魚多一點（晚上更多）' },
  deep: { id: 'deep', icon: '⚓', zh: '深水餌', price: 60, hint: '釣到的魚比較大' },
};
export const LURE_IDS = Object.keys(LURES);
export const LURE_MS = 10 * 60 * 1000;
export const LURE_BAG_MAX = 20;
/** 🌊 放生（作者 12/2）：累積每放生幾條送 1 包夜光餌；每天最多送幾包 */
export const RELEASE_PER = 30;
export const RELEASE_DAY_MAX = 3;
/** 夜光餌的稀有魚倍數 */
export const glowMul = (night) => (night ? 1.6 : 1.3);
/** 深水餌：尺寸的偏斜（原本 1.6，越小越容易大） */
export const DEEP_SIZE_POW = 0.9;
