import { FISH, isDexFish, DEX_TOTAL } from '../fishing/fishData.js';
import { gatherDexItems } from './gathering.js';
import { RP_TITLES } from './redpack.js';

/**
 * 🏅 稱號櫃（作者 12/7「多點這種稱號的設計，讓玩家找到喜歡的稱呼去參與」；12/11（五）上架）
 *   可以收很多個，自己選今天戴哪一個（頭上名牌多一條緞帶），也可以都不戴
 *   沒拿到的顯示「？？？」＋怎麼拿；作者頒發的（grant）沒拿到不顯示
 *   只是好看：不排名、不影響遊戲
 *   規劃文件：Claude 專案 claude/稱號櫃規劃_1207.md
 *
 *   伺服器：server/handlers/titles.js；畫面：src/ui/TitlePanel.js；頭上緞帶：src/network/nameTag.js
 *
 *   cat：緞帶顏色（fish 藍、fire 橘、gather 綠、fun 咖啡、rp 紅金、grant 紫）
 *   prog(f)：[目前, 門檻]；f＝factsOf(玩家錢包) 算出來的數字
 *   第一批都是「以前的紀錄就算」：一上線很多人已經有
 */
export const TITLE_CATS = [
  { id: 'fish', zh: '🎣 釣魚' },
  { id: 'fire', zh: '🔥 營火' },
  { id: 'gather', zh: '🍄 採集' },
  { id: 'camp', zh: '🏕️ 待在營地' },
  { id: 'boat', zh: '⛵ 划船' },
  { id: 'game', zh: '🎲 遊戲' },
  { id: 'fun', zh: '😆 好玩的' },
  { id: 'rp', zh: '🧧 撒松果' },
  { id: 'grant', zh: '🏅 作者頒發' },
];

/** 流星劍魚王（營火時間、湖畔的魚王） */
export const METEOR_FISH = FISH.findIndex((f) => f.legend && f.when === 'event' && f.where === 'lake');

export const TITLES = [
  { id: 'dex', icon: '📖', zh: '圖鑑大師', cat: 'fish', how: '魚類圖鑑全部收集', prog: (f) => [f.dexN, DEX_TOTAL] },
  { id: 'kings', icon: '🐉', zh: '魚王獵人', cat: 'fish', how: '釣到 3 種魚王', prog: (f) => [f.kings, 3] },
  // 🌠 作者 12/7 08:45 定名「流星劍魚王殺手」；08:54「不要寫第幾位，就寫有釣到，畢竟歷史資料不確定」
  { id: 'meteor', icon: '🌠', zh: '流星劍魚王殺手', cat: 'fish', how: '釣到流星劍魚王', prog: (f) => [f.meteor, 1] },
  { id: 'shiny', icon: '✨', zh: '異色收藏家', cat: 'fish', how: '異色圖鑑收集 10 種', prog: (f) => [f.shinyN, 10] },
  { id: 'roast', icon: '🍡', zh: '烤棉花糖職人', cat: 'fire', how: '在營火烤 300 支棉花糖', prog: (f) => [f.roast, 300] },
  { id: 'dance', icon: '💃', zh: '營火舞王', cat: 'fire', how: '跳舞 50 次', prog: (f) => [f.dance, 50] },
  { id: 'forest', icon: '🧭', zh: '森林探險家', cat: 'gather', how: '採集圖鑑全部收集', prog: (f) => [f.gN, f.gAll] },
  // 🏕️ 作者 12/7「掛機時間很長也要有稱呼」：累積在營地的時間（12/7 這版推上去之後才開始算，以前的不算）
  { id: 'stay1', icon: '🏕️', zh: '營地住民', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 50, prog: (f) => [Math.floor(f.min / 60), 50] },
  { id: 'stay2', icon: '🌙', zh: '營火守夜人', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 200, prog: (f) => [Math.floor(f.min / 60), 200] },
  { id: 'stay3', icon: '🦉', zh: '森林的老朋友', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 500, prog: (f) => [Math.floor(f.min / 60), 500] },
  // ⛵ 作者 12/7 09:31「船東分享次數跟蹭船也能有稱號」：同一對人一天只算一次；推上去之後才開始算
  { id: 'host1', icon: '⛵', zh: '好客船長', cat: 'boat', how: '載過 {n} 人次上你的船', howN: 20, prog: (f) => [f.host, 20] },
  { id: 'host2', icon: '🚢', zh: '湖上擺渡人', cat: 'boat', how: '載過 {n} 人次上你的船', howN: 100, prog: (f) => [f.host, 100] },
  { id: 'ride1', icon: '🛶', zh: '蹭船達人', cat: 'boat', how: '坐過 {n} 次別人的船', howN: 20, prog: (f) => [f.ride, 20] },
  { id: 'ride2', icon: '🦆', zh: '湖上便車王', cat: 'boat', how: '坐過 {n} 次別人的船', howN: 100, prog: (f) => [f.ride, 100] },
  // 🎲 作者 12/7 09:31「遊戲常勝軍也可以有」：推上去之後才開始算
  { id: 'bg1', icon: '🎲', zh: '桌遊常勝軍', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 30, prog: (f) => [f.bgWin, 30] },
  { id: 'bg2', icon: '♟️', zh: '桌遊之神', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 150, prog: (f) => [f.bgWin, 150] },
  { id: 'mini1', icon: '🥇', zh: '活動冠軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 3, prog: (f) => [f.miniWin, 3] },
  { id: 'mini2', icon: '🏆', zh: '營地常勝軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 20, prog: (f) => [f.miniWin, 20] },
  // 🐮 作者 12/7 09:47「單日拜訪超過 10 座不同玩家的帳篷且都留言，社牛相關」：推上去之後才開始算
  { id: 'social1', icon: '🐮', zh: '營地社牛', cat: 'fun', how: '一天在 10 個不同玩家的帳篷留言（留言本、門口郵筒都算）', prog: (f) => [f.social, 1] },
  { id: 'social2', icon: '📣', zh: '社牛之王', cat: 'fun', how: '有 {n} 天，一天在 10 個不同玩家的帳篷留言', howN: 5, prog: (f) => [f.social, 5] },
  { id: 'burnt', icon: '⚫', zh: '黑炭大廚', cat: 'fun', how: '把棉花糖烤焦 10 次', prog: (f) => [f.burnt, 10] },
  // 😆 作者 12/7 09:46「夜貓子被貓頭鷹滴過大便 5 次／10 次、釣起垃圾 30／50 次，特殊搞笑稱號」：推上去之後才開始算
  { id: 'poop1', icon: '🦉', zh: '貓頭鷹的標靶', cat: 'fun', how: '晚上在營火廣場被貓頭鷹滴到 {n} 次', howN: 5, prog: (f) => [f.poop, 5] },
  { id: 'poop2', icon: '💩', zh: '天選之頭', cat: 'fun', how: '晚上在營火廣場被貓頭鷹滴到 {n} 次', howN: 10, prog: (f) => [f.poop, 10] },
  { id: 'junk1', icon: '🥾', zh: '破靴收藏家', cat: 'fun', how: '釣魚釣起垃圾（破靴子、水草、空罐⋯）{n} 次', howN: 30, prog: (f) => [f.junk, 30] },
  { id: 'junk2', icon: '🗑️', zh: '湖底清潔大隊長', cat: 'fun', how: '釣魚釣起垃圾（破靴子、水草、空罐⋯）{n} 次', howN: 50, prog: (f) => [f.junk, 50] },
  { id: 'eggs', icon: '🐣', zh: '撿蛋高手', cat: 'fun', how: '在雞舍累積撿 50 顆雞蛋', prog: (f) => [f.eggs, 50] },
  ...RP_TITLES.map((r) => ({ id: `rp${r.k}`, icon: r.zh.split(' ')[0], zh: r.zh.split(' ').slice(1).join(' '), cat: 'rp', rp: r.k, how: '累積撒 {n} 顆松果', howN: r.at.toLocaleString('en-US'), prog: (f) => [f.rpTot, r.at] })),
  { id: 'detective', icon: '🔍', zh: '營地偵探', cat: 'grant', grant: true, how: '作者頒發：謝謝你幫營地抓蟲' },
];
/** 🐮 社牛：一天在幾個不同玩家的帳篷留言才算一天 */
export const SOCIAL_N = 10;

export const TITLE_BY_ID = Object.fromEntries(TITLES.map((x) => [x.id, x]));
/**
 * 「最高級」的順序（作者 12/7 08:57：12/11 第一次上線，還沒戴的自動戴上最高級的那個，之後自己換）
 *   越難拿越前面；作者頒發的最前面
 */
export const TITLE_RANK = ['detective', 'rp3', 'dex', 'forest', 'kings', 'meteor', 'stay3', 'mini2', 'bg2', 'host2', 'rp2', 'ride2', 'shiny', 'stay2', 'mini1', 'host1', 'social2', 'bg1', 'roast', 'dance', 'ride1', 'social1', 'poop2', 'junk2', 'eggs', 'rp1', 'stay1', 'poop1', 'junk1', 'burnt'];
export const bestTitle = (own) => TITLE_RANK.find((id) => own.includes(id)) ?? own[0] ?? '';
export const GRANT_TITLES = TITLES.filter((x) => x.grant || x.grantable);
/** 稱號櫃「n／總共」的總共：作者頒發、隱藏的不算 */
export const TITLE_TOTAL = TITLES.filter((x) => !x.grant && !x.secret).length;

/** 從玩家錢包算出要用的數字（伺服器算；舊紀錄都算進去） */
export function factsOf(w) {
  const dex = w?.dex ?? {};
  const keys = Object.keys(dex);
  const gd = w?.gdex ?? {};
  const gItems = gatherDexItems();
  return {
    dexN: keys.filter((k) => isDexFish(FISH[k])).length,
    kings: keys.filter((k) => FISH[k]?.legend).length,
    meteor: METEOR_FISH >= 0 && METEOR_FISH in dex ? 1 : 0,
    shinyN: Object.keys(w?.shiny ?? {}).length,
    roast: w?.cnt?.roast ?? 0,
    burnt: w?.cnt?.burnt ?? 0,
    dance: w?.emo?.dance ?? 0,
    gN: gItems.filter((x) => gd[x.id]).length,
    gAll: gItems.length,
    eggs: w?.cnt?.eggs ?? 0,
    min: w?.cnt?.min ?? 0,
    host: w?.cnt?.host ?? 0,
    ride: w?.cnt?.ride ?? 0,
    bgWin: w?.cnt?.bgWin ?? 0,
    miniWin: w?.cnt?.miniWin ?? 0,
    poop: w?.cnt?.poop ?? 0,
    junk: w?.cnt?.junk ?? 0,
    social: w?.cnt?.social ?? 0,
    rpTot: w?.rp?.tot ?? 0,
    tg: w?.tg ?? [],
  };
}

/** 這個稱號拿到了沒 */
export const hasTitle = (x, f) => (x.has ? x.has(f) : x.grant ? f.tg.includes(x.id) : (() => {
  const [n, need] = x.prog(f);
  return need > 0 && n >= need;
})());

/** 拿到的稱號 id */
export const ownedTitles = (f) => TITLES.filter((x) => hasTitle(x, f)).map((x) => x.id);

/**
 * 頭上顯示用的代碼：稱號 id（'dex'、'rp2'⋯）；格式 'id#n' 留著給以後要帶數字的稱號用
 *   前後端、別人看都用這個字串
 */
export const titleCode = (id) => id;
export const parseTitleCode = (code) => {
  const [id, n] = String(code ?? '').split('#');
  return TITLE_BY_ID[id] ? { x: TITLE_BY_ID[id], n: Number(n) || 0 } : null;
};
