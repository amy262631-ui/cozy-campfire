/**
 * 🐣 彩蛋節孵出來的小雞（作者 2027/1/2 17:45「可以」、17:55「三個給他們選」）：養在帳篷裡的寵物，不跟隨、不下蛋
 *   有參加彩蛋節（畫過或找過蛋）的人，3/28 晚上 8:15 孵出來以後每人一隻；沒帳篷的先留著
 *   每天餵一次自己種的菜（不餵也不會生病、不見）；餵滿 7 天長大，選一樣戴的東西，選了不能換
 * 存檔：homes[vid].ck = { nm 名字, n 餵過幾天, d 哪一天餵的, w 戴什麼 }；wal.eg.j＝有參加
 */
import { CROPS } from './garden.js';

export const CK_GROW = 7;
export const CK_NAME = 8;
export const CK_WEAR = [
  { id: 'wreath', zh: '小花圈' },
  { id: 'straw', zh: '小草帽' },
  { id: 'scarf', zh: '小圍巾' },
];
/** 餵哪一種菜：自己有最多的那種 */
export const ckFood = (bk) => CROPS.filter((c) => (bk?.[c.id] ?? 0) > 0).sort((a, b) => bk[b.id] - bk[a.id])[0] ?? null;
/** 現在頭上戴什麼：長大選了的 → 那一樣；餵過 3 天 → 蛋殼拿掉；剛來 → 蛋殼 */
export const ckLook = (ck) => ck?.w || ((ck?.n ?? 0) >= 3 ? '' : 'shell');
