/**
 * 🏷️ 帳篷自己取名（作者 12/8 07:48「第一次免費，之後改名要付一點松果」、07:50 價格 30 可以）
 *   前端、伺服器共用的規則。
 *   - 最多 8 個字（跟船名一樣）；過濾不雅字、符號用 nameRules 的 cleanNameText
 *   - 第一次免費，之後每次改名 30 松果；拿掉名字不用錢
 *   - 主人名字一直跟著帳篷名出現（作者 12/8 07:49「可以」）：名牌兩行、門口提示、留言本都寫「主人：誰」
 */
export const TENT_NAME_MAX = 8;
export const TENT_NAME_PRICE = 30;

/** 這次取名／改名要多少松果：還沒取過（tnc 是 0）免費 */
export const tentNamePrice = (home) => (home?.tnc > 0 ? TENT_NAME_PRICE : 0);
