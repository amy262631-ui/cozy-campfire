/**
 * 🪴 會長大的盆栽帽（作者 2027/1/2「可以」；5/1 開賣）：戴著累積 30 分鐘就開花，開花後用 1 朵野花換種子再長一次
 *   第幾色（wearC）＝長到哪：0 種子、1 發芽、2 長葉、3 花苞、4～6 開花（康乃馨、向日葵、鬱金香；哪一種開了才知道）
 */
export const POT_ID = 'fl_pot';
export const POT_STEP = [0, 3, 10, 20, 30]; // 累積幾分鐘換下一階段
export const POT_FLOWERS = ['康乃馨', '向日葵', '鬱金香'];
export const potOk = (c) => Number.isInteger(c) && c >= 0 && c <= 6;
export const potStage = (m = 0) => POT_STEP.reduce((s, x, i) => (m >= x ? i : s), 0);
/** p＝{ m 幾分鐘, k 哪種花 } → 第幾色 */
export const potCode = (p) => {
  const s = potStage(p?.m);
  return s < 4 ? s : 4 + ((p?.k | 0) % 3);
};
