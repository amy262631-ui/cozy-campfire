/**
 * 🪁 魚風箏選哪一條魚：塞在造型「第幾色」那個數字裡（前端、伺服器共用）
 *   0＝金魚（還沒選過）、1 + 第幾種 × 2 + 異色；只能選自己釣過的
 */
import { FISH } from '../fishing/fishData.js';
export const GOLD = 24;
export const kiteC = (i, sh = false) => 1 + i * 2 + (sh ? 1 : 0);
export const kiteFish = (c) => (kiteOk(c) && c > 0 ? [(c - 1) >> 1, !!((c - 1) & 1)] : [GOLD, false]);
export const kiteOk = (c) => c === 0 || (Number.isInteger(c) && c > 0 && c <= FISH.length * 2 && !FISH[(c - 1) >> 1].junk);
/** 這個人有沒有釣過（dex：第幾種 → 最大幾公分；shiny：異色） */
export const kiteMine = (c, dex, shiny) => c === 0 || (kiteOk(c) && ((c - 1) & 1 ? shiny : dex)?.[(c - 1) >> 1] > 0);
