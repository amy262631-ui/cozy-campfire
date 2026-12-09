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
  { id: 'food', zh: '🍳 料理' },
  { id: 'gather', zh: '🍄 採集' },
  { id: 'eco', zh: '🌱 愛護營地' },
  { id: 'camp', zh: '🏕️ 待在營地' },
  { id: 'boat', zh: '⛵ 划船' },
  { id: 'game', zh: '🎲 遊戲' },
  { id: 'play', zh: '🛝 玩樂' },
  { id: 'social', zh: '💬 交流' },
  { id: 'fun', zh: '😆 好玩的' },
  { id: 'rp', zh: '🧧 撒松果' },
  { id: 'grant', zh: '🏅 作者頒發' },
];

/** 流星劍魚王（營火時間、湖畔的魚王） */
export const METEOR_FISH = FISH.findIndex((f) => f.legend && f.when === 'event' && f.where === 'lake');

/** 🙈 防劇透（作者 12/7 09:48）：沒解鎖的只顯示「？？？ 隱藏稱號」＋一句小提示，讓大家互相打聽 */
const RP_HINTS = { 1: "把松果灑向天空的人，會被大家記住。", 2: "頭上戴著金冠的人，通常不只撒過一次。", 3: "營地裡最大方的那個人，連松鼠都知道。" };

export const TITLES = [
  { id: 'dex', hint: "把湖裡每一種魚都見過一面的人⋯", icon: '📖', zh: '圖鑑大師', cat: 'fish', how: '魚類圖鑑全部收集', prog: (f) => [f.dexN, DEX_TOTAL] },
  { id: 'kings', hint: "據說湖底住著好幾位王，見過三位的人會被記住。", icon: '🐉', zh: '魚王獵人', cat: 'fish', how: '釣到 3 種魚王', prog: (f) => [f.kings, 3] },
  // 🌠 作者 12/7 08:45 定名「流星劍魚王殺手」；08:54「不要寫第幾位，就寫有釣到，畢竟歷史資料不確定」
  { id: 'meteor', hint: "流星落進湖裡的那一刻，有人剛好拉起了竿⋯", icon: '🌠', zh: '流星劍魚王殺手', cat: 'fish', how: '釣到流星劍魚王', prog: (f) => [f.meteor, 1] },
  { id: 'shiny', hint: "顏色不一樣的魚，收集多了會發生什麼事？", icon: '✨', zh: '異色收藏家', cat: 'fish', how: '異色圖鑑收集 10 種', prog: (f) => [f.shinyN, 10] },
  // 🔮 作者 12/7 09:51：營火旁一起跳舞（彩虹營火）、一起拜拜（魔法陣）有份的次數；推上去之後才開始算
  { id: 'rite0', hint: '第一次看到營火變色的人，眼睛都會亮起來。', icon: '🙏', zh: '營火教見習生', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次', howN: 3, prog: (f) => [f.rite, 3] },
  { id: 'rite1', hint: '營火旁總有一群人，一起跳舞、一起雙手合十⋯', icon: '🔮', zh: '營火教信徒', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次', howN: 10, prog: (f) => [f.rite, 10] },
  { id: 'rite2', hint: '據說營火教的大祭司，一聲令下營火就會變色。', icon: '🕯️', zh: '營火教大祭司', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次', howN: 50, prog: (f) => [f.rite, 50] },
  { id: 'rite3', hint: '營火教的最高位，至今還沒有人見過他的真面目⋯', icon: '🔥', zh: '營火教教主', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次', howN: 150, prog: (f) => [f.rite, 150] },
  { id: 'roast', hint: "營火旁那根竹籤，已經被烤得發亮了。", icon: '🍡', zh: '烤棉花糖職人', cat: 'fire', how: '在營火烤 300 支棉花糖', prog: (f) => [f.roast, 300] },
  { id: 'dance', hint: "營火記得每一個在它面前跳舞的人。", icon: '💃', zh: '營火舞王', cat: 'fire', how: '跳舞 50 次', prog: (f) => [f.dance, 50] },
  { id: 'forest', hint: "迷霧森林裡的每一朵蘑菇，都認得你的腳步聲。", icon: '🧭', zh: '森林探險家', cat: 'gather', how: '採集圖鑑全部收集', prog: (f) => [f.gN, f.gAll] },
  // 🏕️ 作者 12/7「掛機時間很長也要有稱呼」：累積在營地的時間（12/7 這版推上去之後才開始算，以前的不算）
  { id: 'stay1', hint: "待得夠久，營地就會把你當自己人。", icon: '🏕️', zh: '營地住民', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 50, prog: (f) => [Math.floor(f.min / 60), 50] },
  { id: 'stay2', hint: "火快熄的深夜，總有人還守在旁邊。", icon: '🌙', zh: '營火守夜人', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 200, prog: (f) => [Math.floor(f.min / 60), 200] },
  { id: 'stay3', hint: "森林裡的老樹，好像在跟某個人點頭打招呼。", icon: '🦉', zh: '森林的老朋友', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 500, prog: (f) => [Math.floor(f.min / 60), 500] },
  // ⛵ 作者 12/7 09:31「船東分享次數跟蹭船也能有稱號」：同一對人一天只算一次；推上去之後才開始算
  { id: 'host1', hint: "船上的空位，永遠留給朋友。", icon: '⛵', zh: '好客船長', cat: 'boat', how: '載過 {n} 人次上你的船', howN: 20, prog: (f) => [f.host, 20] },
  { id: 'host2', hint: "湖上有個人，總是載著大家來來去去。", icon: '🚢', zh: '湖上擺渡人', cat: 'boat', how: '載過 {n} 人次上你的船', howN: 100, prog: (f) => [f.host, 100] },
  { id: 'ride1', hint: "自己沒划過幾次，卻坐遍了整座湖。", icon: '🛶', zh: '蹭船達人', cat: 'boat', how: '坐過 {n} 次別人的船', howN: 20, prog: (f) => [f.ride, 20] },
  { id: 'ride2', hint: "湖上的每一艘船，都有你的座位。", icon: '🦆', zh: '湖上便車王', cat: 'boat', how: '坐過 {n} 次別人的船', howN: 100, prog: (f) => [f.ride, 100] },
  // 🎲 作者 12/7 09:31「遊戲常勝軍也可以有」：推上去之後才開始算
  { id: 'bg1', hint: "營火桌遊的贏家，臉上總是掛著同一種笑。", icon: '🎲', zh: '桌遊常勝軍', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 30, prog: (f) => [f.bgWin, 30] },
  { id: 'bg2', hint: "傳說有人在營火桌遊裡，幾乎沒輸過⋯", icon: '♟️', zh: '桌遊之神', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 150, prog: (f) => [f.bgWin, 150] },
  { id: 'mini1', hint: "晚上的活動結束時，大家都在看第一名是誰。", icon: '🥇', zh: '活動冠軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 3, prog: (f) => [f.miniWin, 3] },
  { id: 'mini2', hint: "每次頒獎，好像都會聽到同一個名字。", icon: '🏆', zh: '營地常勝軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 20, prog: (f) => [f.miniWin, 20] },
  // 🐮 作者 12/7 09:47「單日拜訪超過 10 座不同玩家的帳篷且都留言，社牛相關」：推上去之後才開始算
  { id: 'social1', hint: "一天之內，有人敲遍了整座營地的門。", icon: '🐮', zh: '營地社牛', cat: 'fun', how: '一天在 10 個不同玩家的帳篷留言（留言本、門口郵筒都算）', prog: (f) => [f.social, 1] },
  { id: 'social2', hint: "營地每一本留言本裡，都找得到同一個名字。", icon: '📣', zh: '社牛之王', cat: 'fun', how: '有 {n} 天，一天在 10 個不同玩家的帳篷留言', howN: 5, prog: (f) => [f.social, 5] },
  // 😴 作者 12/7 13:56「掛機瞌睡王呢」：睡著的時間（掛機頭上冒 💤、躺在床上睡）；推上去之後才開始算
  { id: 'zz1', hint: '營火旁常常傳來輕輕的打呼聲。', icon: '😴', zh: '瞌睡蟲', cat: 'camp', how: '在營地睡著累積 {n} 小時（掛機打瞌睡、躺床睡都算）', howN: 10, prog: (f) => [Math.floor(f.zz / 60), 10] },
  { id: 'zz2', hint: '有個人頭上的 💤，好像從來沒有消失過。', icon: '💤', zh: '掛機瞌睡王', cat: 'camp', how: '在營地睡著累積 {n} 小時（掛機打瞌睡、躺床睡都算）', howN: 50, prog: (f) => [Math.floor(f.zz / 60), 50] },
  { id: 'zz3', hint: '傳說有人在營地睡了一整個冬天，醒來時大家都換了新衣服。', icon: '🐻', zh: '冬眠大師', cat: 'camp', how: '在營地睡著累積 {n} 小時（掛機打瞌睡、躺床睡都算）', howN: 200, prog: (f) => [Math.floor(f.zz / 60), 200] },
  { id: 'burnt', hint: "棉花糖不一定要是金黃色的。", icon: '⚫', zh: '黑炭大廚', cat: 'fun', how: '把棉花糖烤焦 10 次', prog: (f) => [f.burnt, 10] },
  // 😆 作者 12/7 09:46「夜貓子被貓頭鷹滴過大便 5 次／10 次、釣起垃圾 30／50 次，特殊搞笑稱號」：推上去之後才開始算
  { id: 'poop1', hint: "晚上抬頭看星星的時候，記得戴帽子⋯", icon: '🦉', zh: '貓頭鷹的標靶', cat: 'fun', how: '晚上在營火廣場被貓頭鷹滴到 {n} 次', howN: 5, prog: (f) => [f.poop, 5] },
  { id: 'poop2', hint: "貓頭鷹好像特別喜歡某個人的頭。", icon: '💩', zh: '天選之頭', cat: 'fun', how: '晚上在營火廣場被貓頭鷹滴到 {n} 次', howN: 10, prog: (f) => [f.poop, 10] },
  { id: 'junk1', hint: "傳說中只有跟破靴子特別有緣的人才配擁有⋯", icon: '🥾', zh: '破靴收藏家', cat: 'fun', how: '釣魚釣起垃圾（破靴子、水草、空罐⋯）{n} 次', howN: 30, prog: (f) => [f.junk, 30] },
  { id: 'junk2', hint: "湖底的垃圾，好像都想被同一個人釣起來。", icon: '🗑️', zh: '湖底清潔大隊長', cat: 'fun', how: '釣魚釣起垃圾（破靴子、水草、空罐⋯）{n} 次', howN: 50, prog: (f) => [f.junk, 50] },
  { id: 'eggs', hint: "雞舍裡的母雞們，好像認得某個人。", icon: '🐣', zh: '撿蛋高手', cat: 'fun', how: '在雞舍累積撿 50 顆雞蛋', prog: (f) => [f.eggs, 50] },
  // 🏅 12/7 13:43 作者「留言板／繪馬、去朋友家吃料理、被吃料理的主人、請吃黑暗料理＝壞心腸主人、盪鞦韆／彈跳床／泡澡」＋「第二批能的話一起」
  { id: 'wood1', hint: "營火從來沒熄過，聽說是因為有人一直在偷偷添柴。", icon: '🪵', zh: '守火人', cat: 'fire', how: "在營火添柴 {n} 次", howN: 100, prog: (f) => [f.wood, 100] },
  { id: 'wood2', hint: "有些人的口袋裡，好像永遠都有一根木頭。", icon: '🔥', zh: '不滅的營火', cat: 'fire', how: "在營火添柴 {n} 次", howN: 500, prog: (f) => [f.wood, 500] },
  { id: 'chef1', hint: "營地裡飄著香味的時候，通常是同一個人在煮。", icon: '🍳', zh: '營地主廚', cat: 'food', how: "煮料理 {n} 次（烤肉架、大鍋都算）", howN: 50, prog: (f) => [f.chef, 50] },
  { id: 'chef2', hint: "據說營地大廚閉著眼睛也能煮出一桌菜。", icon: '👨‍🍳', zh: '營地大廚', cat: 'food', how: "煮料理 {n} 次（烤肉架、大鍋都算）", howN: 200, prog: (f) => [f.chef, 200] },
  { id: 'dineOut1', hint: "朋友家的餐桌一擺上菜，總有人剛好路過。", icon: '🍽️', zh: '蹭飯高手', cat: 'food', how: "去朋友帳篷吃料理 {n} 次", howN: 10, prog: (f) => [f.dineOut, 10] },
  { id: 'dineOut2', hint: "營地的每一張餐桌，都認得這個人的叉子。", icon: '🐷', zh: '營地吃貨', cat: 'food', how: "去朋友帳篷吃料理 {n} 次", howN: 30, prog: (f) => [f.dineOut, 30] },
  { id: 'dineHost1', hint: "有些帳篷的餐桌，永遠擺著熱騰騰的料理。", icon: '🏠', zh: '好客主人', cat: 'food', how: "你餐桌上的料理被朋友吃了 {n} 次", howN: 10, prog: (f) => [f.dineHost, 10] },
  { id: 'dineHost2', hint: "聽說營地有一間不收錢的食堂⋯", icon: '🍱', zh: '營地食堂老闆', cat: 'food', how: "你餐桌上的料理被朋友吃了 {n} 次", howN: 30, prog: (f) => [f.dineHost, 30] },
  { id: 'dark1', hint: "「這個很好吃喔，你吃吃看～」（微笑）", icon: '😈', zh: '壞心腸主人', cat: 'food', how: "請朋友吃了 {n} 次黑暗料理", howN: 3, prog: (f) => [f.darkHost, 3] },
  { id: 'dark2', hint: "有一間帳篷，大家吃完都會冒煙⋯", icon: '💀', zh: '黑暗料理大魔王', cat: 'food', how: "請朋友吃了 {n} 次黑暗料理", howN: 10, prog: (f) => [f.darkHost, 10] },
  { id: 'darkEat', hint: "明知道冒著紫煙，還是一口吞下去的人。", icon: '🤢', zh: '勇者的胃', cat: 'food', how: "在朋友家吃到 {n} 次黑暗料理", howN: 3, prog: (f) => [f.darkEat, 3] },
  { id: 'trash1', hint: "湖邊越來越乾淨了，是誰在默默撿垃圾？", icon: '♻️', zh: '淨灘隊長', cat: 'eco', how: "撿起 {n} 個垃圾（地上撿、釣到的都算）", howN: 100, prog: (f) => [f.trash, 100] },
  { id: 'trash2', hint: "森林裡的動物們，私底下都在感謝某個人。", icon: '🌍', zh: '地球守護者', cat: 'eco', how: "撿起 {n} 個垃圾（地上撿、釣到的都算）", howN: 300, prog: (f) => [f.trash, 300] },
  { id: 'water1', hint: "早上醒來，菜園已經被誰澆好水了。", icon: '🌻', zh: '澆水小天使', cat: 'eco', how: "幫別人的菜園澆水 {n} 格", howN: 20, prog: (f) => [f.water, 20] },
  { id: 'water2', hint: "營地的菜都長得特別好，好像有一朵專屬的雲。", icon: '🌧️', zh: '營地及時雨', cat: 'eco', how: "幫別人的菜園澆水 {n} 格", howN: 100, prog: (f) => [f.water, 100] },
  { id: 'stone1', hint: "石塔越疊越高，有些石頭上好像刻著同一個名字。", icon: '🪨', zh: '疊石大師', cat: 'eco', how: "在石塔疊石頭 {n} 顆", howN: 20, prog: (f) => [f.stone, 20] },
  { id: 'stone2', hint: "據說最高的那座石塔，是一個人疊出來的。", icon: '🗿', zh: '石塔建築師', cat: 'eco', how: "在石塔疊石頭 {n} 顆", howN: 100, prog: (f) => [f.stone, 100] },
  { id: 'msg1', hint: "告示牌上的字，有些是同一個人寫的。", icon: '📝', zh: '營地留言家', cat: 'social', how: "在告示牌留言、掛繪馬 {n} 次", howN: 10, prog: (f) => [f.msg, 10] },
  { id: 'msg2', hint: "心願大樹上，掛著好多同一個人的心願。", icon: '✍️', zh: '營地文青', cat: 'social', how: "在告示牌留言、掛繪馬 {n} 次", howN: 30, prog: (f) => [f.msg, 30] },
  { id: 'bath1', hint: "泡泡浴缸裡的泡泡，好像永遠不會消。", icon: '🛁', zh: '泡澡愛好者', cat: 'play', how: "在帳篷浴缸泡澡 {n} 次", howN: 10, prog: (f) => [f.bath, 10] },
  { id: 'bath2', hint: "營地裡最香的那個人，身上總是帶著泡泡。", icon: '🧖', zh: '沐浴達人', cat: 'play', how: "在帳篷浴缸泡澡 {n} 次", howN: 30, prog: (f) => [f.bath, 30] },
  { id: 'swing1', hint: "風裡傳來咿呀咿呀的聲音。", icon: '🪢', zh: '鞦韆小孩', cat: 'play', how: "盪鞦韆 {n} 次（輪胎鞦韆、鞦韆椅、樹屋鞦韆都算）", howN: 10, prog: (f) => [f.swing, 10] },
  { id: 'swing2', hint: "有人說，盪得夠高就能摸到星星。", icon: '🎐', zh: '盪到天上去', cat: 'play', how: "盪鞦韆 {n} 次（輪胎鞦韆、鞦韆椅、樹屋鞦韆都算）", howN: 30, prog: (f) => [f.swing, 30] },
  { id: 'bounce1', hint: "帳篷裡傳來「蹦～蹦～」的聲音。", icon: '🤸', zh: '彈跳小將', cat: 'play', how: "在彈簧床上跳 {n} 次", howN: 10, prog: (f) => [f.bounce, 10] },
  { id: 'bounce2', hint: "據說有人跳得太高，頭差點撞到帳篷頂。", icon: '🦘', zh: '彈跳床之王', cat: 'play', how: "在彈簧床上跳 {n} 次", howN: 30, prog: (f) => [f.bounce, 30] },
  ...RP_TITLES.map((r) => ({ id: `rp${r.k}`, hint: RP_HINTS[r.k], icon: r.zh.split(' ')[0], zh: r.zh.split(' ').slice(1).join(' '), cat: 'rp', rp: r.k, how: '累積撒 {n} 顆松果', howN: r.at.toLocaleString('en-US'), prog: (f) => [f.rpTot, r.at] })),
  { id: 'detective', icon: '🔍', zh: '營地偵探', cat: 'grant', grant: true, how: '作者頒發：謝謝你幫營地抓蟲' },
];
/** 🐮 社牛：一天在幾個不同玩家的帳篷留言才算一天 */
export const SOCIAL_N = 10;

export const TITLE_BY_ID = Object.fromEntries(TITLES.map((x) => [x.id, x]));
/**
 * ✏️ 作者自己做的稱號（12/8 作者：「頒發獎項能編輯打字、放圖示」；「只給一人、可以給很多人都要」「要翻譯」）
 *   伺服器存在 totals.ct（server/handlers/customTitles.js），開機和每次改動送給所有人（'customTitles'）
 *   這裡把它們接在 TITLES 後面，其他地方（稱號櫃、頭上緞帶、頒發）照一般的作者頒發稱號用
 *   c：{ id: 'cu_…', icon, zh, how（頒發理由）, multi（可以給很多人）, retired（停用：不能再頒，拿到的人留著）, tr: { en: { zh, how }, ja, ko, ru } }
 */
const BASE_N = TITLES.length;
export function setCustomTitles(list = []) {
  TITLES.splice(BASE_N);
  for (const k of Object.keys(TITLE_BY_ID)) if (TITLE_BY_ID[k].custom) delete TITLE_BY_ID[k];
  for (const c of Array.isArray(list) ? list : []) {
    if (!c?.id || !c.zh) continue;
    const x = { id: c.id, icon: c.icon || '🏅', zh: c.zh, how: c.how || '作者頒發', cat: 'grant', grant: true, custom: true, one: !c.multi, retired: !!c.retired, tr: c.tr ?? {} };
    TITLES.push(x);
    TITLE_BY_ID[x.id] = x;
  }
}
/** /admin 下拉選單：現在可以頒的（停用的不列） */
export const grantTitleList = () => TITLES.filter((x) => (x.grant || x.grantable) && !x.retired);
/** 稱號的字（key：'zh' 名稱、'how' 拿法／頒發理由）：自己做的用翻譯好的（沒有就原文），其他照字典 t() */
export const tTitle = (x, key, tf, lang = '') => (x?.custom ? x.tr?.[String(lang).slice(0, 2)]?.[key] || x[key] : tf(x?.[key] ?? ''));
/**
 * 「最高級」的順序（作者 12/7 08:57：12/11 第一次上線，還沒戴的自動戴上最高級的那個，之後自己換）
 *   越難拿越前面；作者頒發的最前面
 */
export const TITLE_RANK = ['detective', 'rp3', 'dex', 'forest', 'kings', 'meteor', 'rite3', 'stay3', 'zz3', 'trash2', 'wood2', 'chef2', 'rite2', 'mini2', 'dark2', 'bg2', 'host2', 'rp2', 'ride2', 'shiny', 'stay2', 'zz2', 'mini1', 'host1', 'social2', 'dineHost2', 'stone2', 'water2', 'rite1', 'bg1', 'trash1', 'wood1', 'chef1', 'dineOut2', 'msg2', 'bath2', 'swing2', 'bounce2', 'dark1', 'roast', 'dance', 'ride1', 'social1', 'poop2', 'junk2', 'eggs', 'rp1', 'stay1', 'zz1', 'rite0', 'dineHost1', 'water1', 'stone1', 'dineOut1', 'darkEat', 'msg1', 'bath1', 'swing1', 'bounce1', 'poop1', 'junk1', 'burnt'];
/**
 * 😆 開玩笑的稱號（作者 12/7 13:58「會不會太難聽」）：自己想戴可以戴，但第一次上線「自動戴上」不會挑這些，
 *   免得有人一上線頭上就是「黑炭大廚」「壞心腸主人」
 */
export const TEASE = new Set(['burnt', 'poop1', 'poop2', 'junk1', 'junk2', 'dark1', 'dark2', 'darkEat', 'dineOut1', 'dineOut2', 'zz1', 'zz2', 'zz3', 'ride1', 'ride2']);
export const bestTitle = (own) => TITLE_RANK.find((id) => own.includes(id) && !TEASE.has(id)) ?? '';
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
    zz: w?.cnt?.zz ?? 0,
    host: w?.cnt?.host ?? 0,
    ride: w?.cnt?.ride ?? 0,
    bgWin: w?.cnt?.bgWin ?? 0,
    miniWin: w?.cnt?.miniWin ?? 0,
    poop: w?.cnt?.poop ?? 0,
    junk: w?.cnt?.junk ?? 0,
    social: w?.cnt?.social ?? 0,
    rite: w?.cnt?.rite ?? 0,
    wood: w?.cnt?.wood ?? 0,
    chef: Object.values(w?.cooked ?? {}).reduce((a, b) => a + (b || 0), 0), // 以前煮的都算
    dineOut: w?.cnt?.dineOut ?? 0,
    dineHost: w?.cnt?.dineHost ?? 0,
    darkHost: w?.cnt?.darkHost ?? 0,
    darkEat: w?.cnt?.darkEat ?? 0,
    trash: Object.values(w?.tdex ?? {}).reduce((a, b) => a + (b || 0), 0), // 以前撿的都算
    water: w?.cnt?.water ?? 0,
    stone: w?.cnt?.stone ?? 0,
    msg: w?.cnt?.msg ?? 0,
    bath: w?.cnt?.bath ?? 0,
    swing: w?.cnt?.swing ?? 0,
    bounce: w?.cnt?.bounce ?? 0,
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
