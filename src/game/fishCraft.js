/**
 * 🔄 拿魚來做（作者 12/19：保冷箱的魚太多、不可能一直煮飯 → 會一直用掉魚、但不發松果的去處）
 *   🦐 蝦粉團：1 條 → 1 包（釣蝦場用 5 次，跟小舖 2 松果那包一樣）
 *   🪱 魚飼料：5 條 → 1 包（跟花 15 松果買的一樣，釣魚時「🪱 魚餌」選魚飼料就會先用）
 *   🌱 魚肥：5 條 → 1 包（菜園一格少等 1 小時；每次種下只能施 1 包）
 *   只拿 ★1～★3、不拿傳說魚王；從最多的那種、星星少的先拿。
 */
export const FISH_CRAFT = {
  dough: { icon: '🦐', zh: '蝦粉團', fish: 1 },
  feed: { icon: '🪱', zh: '魚飼料', fish: 5 },
  fert: { icon: '🌱', zh: '魚肥', fish: 5 },
  sdough: { icon: '🐚', zh: '蝦粉團', fish: 1, bk: true }, // 🦐 12/19 用採集籃的蜆仔、溪蝦（★1～★2）做，背包「採集」那頁
};
export const FERT_MAX = 20; // 魚肥背包上限（魚飼料照原本 20）
export const FERT_MS = 60 * 60 * 1000; // 魚肥少等 1 小時
export const DOUGH_MAX = 200; // 蝦粉團最多存幾次
/** 保冷箱裡能拿來做的魚：[[魚的編號, 條數, 星星]…]，最多的、星星少的排前面 */
export function craftableFish(fk, FISH) {
  return Object.entries(fk ?? {})
    .map(([id, n]) => [id, n, FISH[id]?.rarity ?? 9, !!FISH[id]?.legend])
    .filter(([, n, r, lg]) => n > 0 && r <= 3 && !lg)
    .sort((a, b) => b[1] - a[1] || a[2] - b[2]);
}
