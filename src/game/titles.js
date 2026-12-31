import { skyCount } from './constellations.js';
import { FISH, isDexFish, DEX_TOTAL } from '../fishing/fishData.js';
import { gatherDexItems } from './gathering.js';
import { AQUA_ITEMS, aquaItemOpen } from './aquatic.js';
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
  { id: 'aqua', zh: '🦐 水產' },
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
  { id: 'rite0', hint: '第一次看到營火變色的人，眼睛都會亮起來。', icon: '🙏', zh: '營火教見習生', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次（要 3 個人以上）', howN: 10, prog: (f) => [f.rite, 10] }, // 12/11 作者：3 次太容易 → 調高（已經拿到的人保留，hasTitle 看 tSeen）
  { id: 'rite1', hint: '營火旁總有一群人，一起跳舞、一起雙手合十⋯', icon: '🔮', zh: '營火教信徒', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次（要 3 個人以上）', howN: 30, prog: (f) => [f.rite, 30] },
  { id: 'rite2', hint: '據說營火教的大祭司，一聲令下營火就會變色。', icon: '🕯️', zh: '營火教大祭司', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次（要 3 個人以上）', howN: 100, prog: (f) => [f.rite, 100] },
  { id: 'rite3', hint: '營火教的最高位，至今還沒有人見過他的真面目⋯', icon: '🔥', zh: '營火教教主', cat: 'fire', how: '一起在營火旁跳出彩虹營火、或拜出魔法陣 {n} 次（要 3 個人以上）', howN: 300, prog: (f) => [f.rite, 300] },
  { id: 'roast', hint: "營火旁那根竹籤，已經被烤得發亮了。", icon: '🍡', zh: '烤棉花糖職人', cat: 'fire', how: '在營火烤 300 支棉花糖', prog: (f) => [f.roast, 300] },
  { id: 'dance', hint: "營火記得每一個在它面前跳舞的人。", icon: '💃', zh: '營火舞王', cat: 'fire', how: '跳舞 50 次', prog: (f) => [f.dance, 50] },
  { id: 'forest', hint: "迷霧森林裡的每一朵蘑菇，都認得你的腳步聲。", icon: '🧭', zh: '森林探險家', cat: 'gather', how: '採集圖鑑全部收集', prog: (f) => [f.gN, f.gAll] },
  // 🏕️ 作者 12/7「掛機時間很長也要有稱呼」：累積在營地的時間（12/7 這版推上去之後才開始算，以前的不算）
  { id: 'stay1', hint: "待得夠久，營地就會把你當自己人。", icon: '🏕️', zh: '營地住民', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 50, prog: (f) => [Math.floor(f.min / 60), 50] },
  { id: 'stay2', hint: "火快熄的深夜，總有人還守在旁邊。", icon: '🌙', zh: '營火守夜人', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 200, prog: (f) => [Math.floor(f.min / 60), 200] },
  { id: 'stay3', hint: "森林裡的老樹，好像在跟某個人點頭打招呼。", icon: '🦉', zh: '森林的老朋友', cat: 'camp', how: '累積待在營地 {n} 小時', howN: 500, prog: (f) => [Math.floor(f.min / 60), 500] },
  // ⛵ 作者 12/7 09:31「船東分享次數跟蹭船也能有稱號」：同一對人一天只算一次；推上去之後才開始算
  { id: 'host1', hint: "船上的空位，永遠留給朋友。", icon: '⛵', zh: '好客船長', cat: 'boat', how: '載過 {n} 人次上你的船（同一個人一天算一次）', howN: 20, prog: (f) => [f.host, 20] },
  { id: 'host2', hint: "湖上有個人，總是載著大家來來去去。", icon: '🚢', zh: '湖上擺渡人', cat: 'boat', how: '載過 {n} 人次上你的船（同一個人一天算一次）', howN: 100, prog: (f) => [f.host, 100] },
  { id: 'ride1', hint: "自己沒划過幾次，卻坐遍了整座湖。", icon: '🛶', zh: '蹭船達人', cat: 'boat', how: '坐過 {n} 次別人的船（同一個人一天算一次）', howN: 20, prog: (f) => [f.ride, 20] },
  { id: 'ride2', hint: "湖上的每一艘船，都有你的座位。", icon: '🦆', zh: '湖上便車王', cat: 'boat', how: '坐過 {n} 次別人的船（同一個人一天算一次）', howN: 100, prog: (f) => [f.ride, 100] },
  // 🎲 作者 12/7 09:31「遊戲常勝軍也可以有」：推上去之後才開始算
  { id: 'bg1', hint: "營火桌遊的贏家，臉上總是掛著同一種笑。", icon: '🎲', zh: '桌遊常勝軍', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 30, prog: (f) => [f.bgWin, 30] },
  { id: 'bg2', hint: "傳說有人在營火桌遊裡，幾乎沒輸過⋯", icon: '♟️', zh: '桌遊之神', cat: 'game', how: '營火桌遊贏 {n} 局', howN: 150, prog: (f) => [f.bgWin, 150] },
  { id: 'mini1', hint: "晚上的活動結束時，大家都在看第一名是誰。", icon: '🥇', zh: '活動冠軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 10, prog: (f) => [f.miniWin, 10] }, // 12/11 作者：3 次太容易 → 調高（已經拿到的人保留，hasTitle 看 tSeen）
  { id: 'mini2', hint: "每次頒獎，好像都會聽到同一個名字。", icon: '🏆', zh: '營地常勝軍', cat: 'game', how: '晚上的小活動（釣魚大賽、燈籠賽跑、划船競速）拿 {n} 次第 1 名', howN: 50, prog: (f) => [f.miniWin, 50] },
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
  { id: 'wood1', hint: "營火從來沒熄過，聽說是因為有人一直在偷偷添柴。", icon: '🪵', zh: '守火人', cat: 'fire', how: "在營火添柴 {n} 次（一天最多算 60 次）", howN: 100, prog: (f) => [f.wood, 100] },
  { id: 'wood2', hint: "有些人的口袋裡，好像永遠都有一根木頭。", icon: '🔥', zh: '不滅的營火', cat: 'fire', how: "在營火添柴 {n} 次（一天最多算 60 次）", howN: 500, prog: (f) => [f.wood, 500] },
  { id: 'chef1', hint: "營地裡飄著香味的時候，通常是同一個人在煮。", icon: '🍳', zh: '營地主廚', cat: 'food', how: "煮料理 {n} 次（烤肉架、大鍋都算）", howN: 50, prog: (f) => [f.chef, 50] },
  { id: 'chef2', hint: "據說營地大廚閉著眼睛也能煮出一桌菜。", icon: '👨‍🍳', zh: '營地大廚', cat: 'food', how: "煮料理 {n} 次（烤肉架、大鍋都算）", howN: 200, prog: (f) => [f.chef, 200] },
  { id: 'chefstar', from: '2027-01-01', hint: "有人說，穿對衣服煮菜會比較好吃。", icon: '🎩', zh: '星級主廚', cat: 'food', how: "穿整套廚師服（帽子、外套、圍裙）煮料理 {n} 次", howN: 30, prog: (f) => [f.chefSet, 30] }, // 👨‍🍳 2027/1 作者 12/15
  { id: 'dineOut1', hint: "朋友家的餐桌一擺上菜，總有人剛好路過。", icon: '🍽️', zh: '蹭飯高手', cat: 'food', how: "去朋友帳篷吃料理 {n} 次（同一家一天算一次）", howN: 10, prog: (f) => [f.dineOut, 10] },
  { id: 'dineOut2', hint: "營地的每一張餐桌，都認得這個人的叉子。", icon: '🐷', zh: '營地吃貨', cat: 'food', how: "去朋友帳篷吃料理 {n} 次（同一家一天算一次）", howN: 30, prog: (f) => [f.dineOut, 30] },
  { id: 'dineHost1', hint: "有些帳篷的餐桌，永遠擺著熱騰騰的料理。", icon: '🏠', zh: '好客主人', cat: 'food', how: "你餐桌上的料理被朋友吃了 {n} 次（同一個人一天算一次）", howN: 10, prog: (f) => [f.dineHost, 10] },
  { id: 'dineHost2', hint: "聽說營地有一間不收錢的食堂⋯", icon: '🍱', zh: '營地食堂老闆', cat: 'food', how: "你餐桌上的料理被朋友吃了 {n} 次（同一個人一天算一次）", howN: 30, prog: (f) => [f.dineHost, 30] },
  { id: 'dark1', hint: "「這個很好吃喔，你吃吃看～」（微笑）", icon: '😈', zh: '壞心腸主人', cat: 'food', how: "請朋友吃了 {n} 次黑暗料理（同一個人一天算一次）", howN: 10, prog: (f) => [f.darkHost, 10] }, // 12/11 作者：3 次太容易 → 調高（已經拿到的人保留，hasTitle 看 tSeen）
  { id: 'dark2', hint: "有一間帳篷，大家吃完都會冒煙⋯", icon: '💀', zh: '黑暗料理大魔王', cat: 'food', how: "請朋友吃了 {n} 次黑暗料理（同一個人一天算一次）", howN: 30, prog: (f) => [f.darkHost, 30] },
  { id: 'darkEat', hint: "明知道冒著紫煙，還是一口吞下去的人。", icon: '🤢', zh: '勇者的胃', cat: 'food', how: "在朋友家吃到 {n} 次黑暗料理（同一家一天算一次）", howN: 10, prog: (f) => [f.darkEat, 10] }, // 12/11 作者：3 次太容易 → 調高（已經拿到的人保留，hasTitle 看 tSeen）
  // 😆 12/11 作者「多增加冷門或是詼諧的設計」：✅ 以前的紀錄就算；🆕 推上去之後才開始算
  { id: 'darkEat2', hint: '紫煙對他來說，只是調味料。', icon: '🦾', zh: '鐵胃', cat: 'food', how: '在朋友家吃到 {n} 次黑暗料理（同一家一天算一次）', howN: 30, prog: (f) => [f.darkEat, 30] },
  { id: 'darkCook', hint: '鍋子冒紫煙的時候，大家都知道是誰在煮。', icon: '🧪', zh: '黑暗料理研究家', cat: 'food', how: '自己煮出 {n} 次黑暗料理', howN: 30, prog: (f) => [f.darkCook, 30] },
  { id: 'cry', hint: '營火旁常常傳來嗚嗚嗚的聲音⋯', icon: '😭', zh: '營地愛哭鬼', cat: 'fun', how: '做「哭哭」表情 {n} 次', howN: 100, prog: (f) => [f.cry, 100] },
  { id: 'wave', hint: '有個人的手，好像從來沒放下來過。', icon: '👋', zh: '營地招財貓', cat: 'fun', how: '做「打招呼」表情 {n} 次', howN: 200, prog: (f) => [f.wave, 200] },
  { id: 'bow', hint: '見到松鼠也要鞠躬的人。', icon: '🙇', zh: '禮貌過頭的人', cat: 'fun', how: '做「鞠躬」表情 {n} 次', howN: 150, prog: (f) => [f.bow, 150] },
  { id: 'think', hint: '盯著營火，思考人生的意義⋯', icon: '🤔', zh: '營火哲學家', cat: 'fun', how: '做「想一想」表情 {n} 次', howN: 100, prog: (f) => [f.think, 100] },
  { id: 'burnt2', hint: '焦黑也是一種顏色。', icon: '🔥', zh: '焦炭藝術家', cat: 'fun', how: '把棉花糖烤焦 {n} 次', howN: 30, prog: (f) => [f.burnt, 30] },
  { id: 'poop3', hint: '貓頭鷹開會時，會討論同一顆頭。', icon: '🧲', zh: '鳥屎磁鐵', cat: 'fun', how: '晚上在營火廣場被貓頭鷹滴到 {n} 次', howN: 30, prog: (f) => [f.poop, 30] },
  { id: 'boot', hint: '湖底到底住了幾個只穿一隻鞋的人？', icon: '🥾', zh: '單腳鞋收藏家', cat: 'fun', how: '釣到舊皮鞋 {n} 次', howN: 10, prog: (f) => [f.boot, 10] },
  { id: 'banana', hint: '營地沒有人滑倒，都要謝謝某個人。', icon: '🍌', zh: '香蕉皮剋星', cat: 'eco', how: '撿起香蕉皮 {n} 次', howN: 20, prog: (f) => [f.banana, 20] },
  { id: 'fish1', hint: '那條小魚，好像故意一直被同一個人釣起來。', icon: '🐟', zh: '小魚的老朋友', cat: 'fish', how: '同一種 ★1 魚釣起 {n} 次', howN: 100, prog: (f) => [f.fish1, 100] },
  { id: 'miss1', hint: '竿子一直甩，魚簍一直空空的。', icon: '🎣', zh: '空軍司令', cat: 'fun', how: '甩竿卻沒釣到魚 {n} 次', howN: 50, prog: (f) => [f.miss, 50] },
  { id: 'miss2', hint: '湖裡的魚都認得這根釣竿，而且都在笑。', icon: '🫡', zh: '空軍總司令', cat: 'fun', how: '甩竿卻沒釣到魚 {n} 次', howN: 200, prog: (f) => [f.miss, 200] },
  { id: 'night', hint: '大家都睡了，營火旁還坐著一個人。', icon: '🌙', zh: '夜貓子', cat: 'camp', how: '半夜 2～5 點待在營地累積 {n} 小時', howN: 10, prog: (f) => [Math.floor(f.night / 60), 10] },
  { id: 'hen', hint: '小肥雞看到某個人，會自己跑過來。', icon: '🐔', zh: '雞舍常客', cat: 'play', how: '餵小肥雞 {n} 次', howN: 200, prog: (f) => [f.henFeed, 200] },
  // 🎁 12/11 作者「送禮次數設計進去」：送禮物、送料理都算；同一個人一天只算一次（互送刷不了）
  { id: 'gift1', hint: '口袋裡的東西，總是想分給別人。', icon: '🎁', zh: '送禮小天使', cat: 'social', how: '送禮物或料理給朋友 {n} 次（同一個人一天算一次）', howN: 20, prog: (f) => [f.gift, 20] },
  { id: 'gift2', hint: '營地裡有個人，一年四季都在當聖誕老人。', icon: '🎅', zh: '營地聖誕老人', cat: 'social', how: '送禮物或料理給朋友 {n} 次（同一個人一天算一次）', howN: 100, prog: (f) => [f.gift, 100] },
  { id: 'giftGot', hint: '這個人的背包，常常塞滿別人送的東西。', icon: '💝', zh: '被寵愛的人', cat: 'social', how: '收到朋友送的禮物或料理 {n} 次（同一個人一天算一次）', howN: 30, prog: (f) => [f.giftGot, 30] },
  { id: 'cocoa', hint: '第一次來的人，手上都會多一杯熱熱的東西。', icon: '☕', zh: '暖心的人', cat: 'social', how: '請第一次來的新朋友喝熱可可 {n} 位（同一個網路的不算）', howN: 10, prog: (f) => [f.cocoa, 10] },
  { id: 'trash1', hint: "湖邊越來越乾淨了，是誰在默默撿垃圾？", icon: '♻️', zh: '淨灘隊長', cat: 'eco', how: "撿起 {n} 個垃圾（地上撿、釣到的都算）", howN: 100, prog: (f) => [f.trash, 100] },
  { id: 'trash2', hint: "森林裡的動物們，私底下都在感謝某個人。", icon: '🌍', zh: '地球守護者', cat: 'eco', how: "撿起 {n} 個垃圾（地上撿、釣到的都算）", howN: 300, prog: (f) => [f.trash, 300] },
  // 🌊 12/19 放生達人三階（作者：放生要有回饋；放生每 10 條小精靈也長大一點）
  { id: 'rel1', hint: "湖邊的小魚好像都認得你了。", icon: '🌊', zh: '放生小幫手', cat: 'eco', how: "把保冷箱的魚放生 {n} 條", howN: 100, prog: (f) => [f.rel, 100] },
  { id: 'rel2', hint: "你一走到碼頭，水面就冒出一圈圈泡泡打招呼。", icon: '🐟', zh: '放生達人', cat: 'eco', how: "把保冷箱的魚放生 {n} 條", howN: 500, prog: (f) => [f.rel, 500] },
  { id: 'rel3', hint: "湖裡的魚群會排成一條路送你回家。", icon: '🏞️', zh: '湖的守護者', cat: 'eco', how: "把保冷箱的魚放生 {n} 條", howN: 2000, prog: (f) => [f.rel, 2000] },
  { id: 'water1', hint: "早上醒來，菜園已經被誰澆好水了。", icon: '🌻', zh: '澆水小天使', cat: 'eco', how: "幫別人的菜園澆水 {n} 格（一天最多算 40 格）", howN: 20, prog: (f) => [f.water, 20] },
  { id: 'water2', hint: "營地的菜都長得特別好，好像有一朵專屬的雲。", icon: '🌧️', zh: '營地及時雨', cat: 'eco', how: "幫別人的菜園澆水 {n} 格（一天最多算 40 格）", howN: 100, prog: (f) => [f.water, 100] },
  { id: 'stone1', hint: "石塔越疊越高，有些石頭上好像刻著同一個名字。", icon: '🪨', zh: '疊石大師', cat: 'eco', how: "在石塔疊石頭 {n} 顆（一天最多算 30 顆）", howN: 20, prog: (f) => [f.stone, 20] },
  { id: 'stone2', hint: "據說最高的那座石塔，是一個人疊出來的。", icon: '🗿', zh: '石塔建築師', cat: 'eco', how: "在石塔疊石頭 {n} 顆（一天最多算 30 顆）", howN: 100, prog: (f) => [f.stone, 100] },
  { id: 'msg1', hint: "告示牌上的字，有些是同一個人寫的。", icon: '📝', zh: '營地留言家', cat: 'social', how: "在告示牌留言、掛繪馬 {n} 次（一天最多算 3 次）", howN: 10, prog: (f) => [f.msg, 10] },
  { id: 'msg2', hint: "心願大樹上，掛著好多同一個人的心願。", icon: '✍️', zh: '營地文青', cat: 'social', how: "在告示牌留言、掛繪馬 {n} 次（一天最多算 3 次）", howN: 30, prog: (f) => [f.msg, 30] },
  { id: 'bath1', hint: "泡泡浴缸裡的泡泡，好像永遠不會消。", icon: '🛁', zh: '泡澡愛好者', cat: 'play', how: "在帳篷浴缸泡澡 {n} 次（隔 2 分鐘再進去才算下一次）", howN: 10, prog: (f) => [f.bath, 10] },
  { id: 'bath2', hint: "營地裡最香的那個人，身上總是帶著泡泡。", icon: '🧖', zh: '沐浴達人', cat: 'play', how: "在帳篷浴缸泡澡 {n} 次（隔 2 分鐘再進去才算下一次）", howN: 30, prog: (f) => [f.bath, 30] },
  { id: 'swing1', hint: "風裡傳來咿呀咿呀的聲音。", icon: '🪢', zh: '鞦韆小孩', cat: 'play', how: "盪鞦韆 {n} 次（輪胎鞦韆、鞦韆椅、樹屋鞦韆都算；隔 2 分鐘再坐上去才算下一次）", howN: 10, prog: (f) => [f.swing, 10] },
  { id: 'swing2', hint: "有人說，盪得夠高就能摸到星星。", icon: '🎐', zh: '盪到天上去', cat: 'play', how: "盪鞦韆 {n} 次（輪胎鞦韆、鞦韆椅、樹屋鞦韆都算；隔 2 分鐘再坐上去才算下一次）", howN: 30, prog: (f) => [f.swing, 30] },
  { id: 'bounce1', hint: "帳篷裡傳來「蹦～蹦～」的聲音。", icon: '🤸', zh: '彈跳小將', cat: 'play', how: "跳上彈簧床 {n} 次（隔 2 分鐘再跳上去才算下一次）", howN: 10, prog: (f) => [f.bounce, 10] },
  { id: 'bounce2', hint: "據說有人跳得太高，頭差點撞到帳篷頂。", icon: '🦘', zh: '彈跳床之王', cat: 'play', how: "跳上彈簧床 {n} 次（隔 2 分鐘再跳上去才算下一次）", howN: 30, prog: (f) => [f.bounce, 30] },
  ...RP_TITLES.map((r) => ({ id: `rp${r.k}`, hint: RP_HINTS[r.k], icon: r.zh.split(' ')[0], zh: r.zh.split(' ').slice(1).join(' '), cat: 'rp', rp: r.k, how: '累積撒 {n} 顆松果', howN: r.at.toLocaleString('en-US'), prog: (f) => [f.rpTot, r.at] })),
  // ---- 🦐 12/12 水產（作者「水產相關的稱號：抓滿幾隻、全圖鑑、夜間撈到極光水母」）----
  { id: 'clam1', hint: "湖邊的沙子裡，好像有什麼在吐泡泡。", icon: '🐚', zh: '摸蜆仔新手', cat: 'aqua', how: "摸蜆仔 {n} 次", howN: 10, prog: (f) => [f.clam, 10] },
  { id: 'clam2', hint: "褲管捲起來，就再也放不下來了。", icon: '🪣', zh: '蜆仔摸不完', cat: 'aqua', how: "摸蜆仔 {n} 次", howN: 100, prog: (f) => [f.clam, 100] },
  { id: 'clamParty', hint: "一個人摸蜆仔很安靜，三個人摸蜆仔很吵。", icon: '👥', zh: '揪團摸蜆隊', cat: 'aqua', how: "跟 2 個以上的人一起摸蜆仔 {n} 次", howN: 10, prog: (f) => [f.clamP, 10] },
  { id: 'goldclam', hint: "大家都說是運氣，只有你知道是人多的關係。", icon: '✨', zh: '黃金手指', cat: 'aqua', how: '摸到黃金蜆', has: (f) => !!f.gd.aq_goldclam, prog: (f) => [f.gd.aq_goldclam ? 1 : 0, 1] },
  { id: 'cage1', hint: "放下去，走開，回來。這就是全部的技巧。", icon: '🪤', zh: '耐心等待的人', cat: 'aqua', how: "收水底籠子 {n} 次", howN: 10, prog: (f) => [f.cage, 10] },
  { id: 'cage2', hint: "碼頭的木樁上，綁的都是你的籠子。", icon: '⚓', zh: '籠子大亨', cat: 'aqua', how: "收水底籠子 {n} 次", howN: 50, prog: (f) => [f.cage, 50] },
  { id: 'rainbow', hint: "籠子打開的那一刻，裡面亮了一下。", icon: '🌈', zh: '彩虹獵人', cat: 'aqua', how: '抓到彩虹蝦', has: (f) => !!f.gd.aq_rainbowshrimp, prog: (f) => [f.gd.aq_rainbowshrimp ? 1 : 0, 1] },
  { id: 'night1', hint: "天黑以後，湖邊才熱鬧起來。", icon: '🔦', zh: '夜貓撈客', cat: 'aqua', how: "夜間照水撈到 {n} 隻", howN: 10, prog: (f) => [f.nwc, 10] },
  { id: 'night2', hint: "月亮下山了，你還在湖邊。", icon: '🌙', zh: '湖畔守夜人', cat: 'aqua', how: "夜間照水撈到 {n} 隻", howN: 50, prog: (f) => [f.nwc, 50] },
  { id: 'aurora', hint: "那天晚上，湖面上有一小片極光。", icon: '🌌', zh: '極光見證者', cat: 'aqua', how: '撈到極光水母', has: (f) => !!f.gd.aq_aurorajelly, prog: (f) => [f.gd.aq_aurorajelly ? 1 : 0, 1] },
  { id: 'slowhand', hint: "明明就在眼前，伸手的時候已經不見了。", icon: '🐢', zh: '手慢了一步', cat: 'aqua', how: "想撈的螃蟹、水母被別人先撈走 {n} 次（一天最多算 10 次）", howN: 10, prog: (f) => [f.nwGone, 10] },
  { id: 'torch', hint: "開、關、開、關⋯⋯湖邊的燈一閃一閃。", icon: '💡', zh: '人體燈塔', cat: 'aqua', how: "在湖畔打開手電筒 {n} 次（一天最多算 30 次）", howN: 50, prog: (f) => [f.torch, 50] },
  { id: 'aquaAll', hint: "蜆仔、蝦子、螃蟹、水母，牠們都認得你了。", icon: '🦐', zh: '水中生物博士', cat: 'aqua', how: '水中生物圖鑑全部收集', prog: (f) => [f.aqN, f.aqAll] },
  // ---- 🦪 12/18 作者「新功能對應的稱號也要一起設計」：潮間帶（12/25 開，開了才出現） ----
  { id: 'tide1', from: '2026-12-25', hint: "退水的時候，木樁上掛滿了灰灰的殼。", icon: '🦪', zh: '撬蚵新手', cat: 'aqua', how: "撬牡蠣 {n} 次", howN: 10, prog: (f) => [f.tdO, 10] },
  { id: 'tide2', from: '2026-12-25', hint: "刀子一插、一扭，殼就開了。", icon: '🔪', zh: '蚵田職人', cat: 'aqua', how: "撬牡蠣 {n} 次", howN: 100, prog: (f) => [f.tdO, 100] },
  { id: 'dig1', from: '2026-12-25', hint: "沙子冒泡泡的地方，一定有東西。", icon: '⛏️', zh: '挖貝小幫手', cat: 'aqua', how: "挖貝 {n} 次", howN: 30, prog: (f) => [f.tdD, 30] },
  { id: 'rock1', from: '2026-12-25', hint: "每一顆石頭底下，都住著一個小家庭。", icon: '🪨', zh: '翻石頭的人', cat: 'aqua', how: "潮間帶翻石頭 {n} 次", howN: 50, prog: (f) => [f.tdR, 50] },
  { id: 'tideP', from: '2026-12-25', hint: "退水的鐘聲一響，大家一起捲起褲管。", icon: '👥', zh: '退水揪團', cat: 'aqua', how: "跟 2 個以上的人一起撬牡蠣、挖貝 {n} 次", howN: 20, prog: (f) => [f.tdP, 20] },
  { id: 'pearl', from: '2026-12-25', hint: "殼打開的那一刻，裡面閃了一下。", icon: '🫧', zh: '珍珠獵人', cat: 'aqua', how: '撬到珍珠', has: (f) => !!f.gd.tl_pearl, prog: (f) => [f.gd.tl_pearl ? 1 : 0, 1] },
  { id: 'goldclam2', from: '2026-12-25', hint: "金色的殼，在濕沙裡特別亮。", icon: '🌟', zh: '黃金耙手', cat: 'aqua', how: '挖到黃金文蛤', has: (f) => !!f.gd.tl_goldclam, prog: (f) => [f.gd.tl_goldclam ? 1 : 0, 1] },
  { id: 'tideBub', from: '2026-12-25', hint: "噗、噗——只有一個洞在冒泡。", icon: '🫧', zh: '找泡泡高手', cat: 'aqua', how: "挖貝時連續 {n} 次都點對冒泡的洞", howN: 15, prog: (f) => [f.tdB, 15] },
  { id: 'tideSalt', from: '2026-12-25', hint: "撒一點鹽，等它自己探出頭來。", icon: '🧂', zh: '撒鹽達人', cat: 'aqua', how: '撒鹽拉出一支完整大竹蟶', has: (f) => !!f.gd.tl_razor_big, prog: (f) => [f.gd.tl_razor_big ? 1 : 0, 1] },
  { id: 'tideCrack', from: '2026-12-25', hint: "喀啦一聲，牡蠣跟殼一起碎了。", icon: '💥', zh: '力氣太大', cat: 'aqua', how: "撬牡蠣太大力、殼碎掉 {n} 次", howN: 10, prog: (f) => [f.tdC, 10] },
  // ---- 🛍️🦁🏮 12/23 二月新玩法對應的稱號（開了才出現） ----
  { id: 'lion1', from: '2027-02-01', hint: '咚咚鏘！整條小路都知道你來過。', icon: '🥁', zh: '舞獅鼓手', cat: 'fun', how: '敲舞獅的鼓 {n} 次（一天最多算 10 次）', howN: 30, prog: (f) => [f.lion, 30] },
  { id: 'sky6', from: '2027-02-03', hint: '抬頭看一眼，就叫得出每一顆星星的名字。', icon: '🔭', zh: '營地觀星人', cat: 'fun', how: '用燈塔小屋塔頂的望遠鏡，找到 {n} 個營地星座（去朋友的燈塔也算）', howN: 6, prog: (f) => [f.sky, 6] },
  { id: 'mk1', from: '2027-02-05', hint: '你不在的時候，小攤也沒閒著。', icon: '🛍️', zh: '小攤老闆', cat: 'social', how: '在週末市集賣出 {n} 件', howN: 10, prog: (f) => [f.mkS, 10] },
  { id: 'mk2', from: '2027-02-05', hint: '好多人家裡，都有一件寫著你名字的東西。', icon: '✋', zh: '手作名家', cat: 'social', how: '在週末市集賣出手作 {n} 件', howN: 20, prog: (f) => [f.mkH, 20] },
  { id: 'lan1', from: '2027-02-12', hint: '燈籠還沒看清楚，你已經說出答案了。', icon: '🏮', zh: '燈謎高手', cat: 'play', how: '元宵猜對燈謎 {n} 題', howN: 15, prog: (f) => [f.lanR, 15] },
  { id: 'lan2', from: '2027-02-12', hint: '別人眼中的垃圾，你點亮了它。', icon: '🐰', zh: '花燈工匠', cat: 'eco', how: '做出 {n} 款元宵花燈', howN: 4, prog: (f) => [f.lanM, 4] },
  // ♨️ 12/24 溫泉谷：開幕前捐過的人（secret：開幕後才來的人拿不到，就不顯示，免得看了難過）
  { id: 'onsen1', from: '2027-01-04', secret: true, hint: '那池熱水，有一格是你挖的。', icon: '♨️', zh: '開湯元老', cat: 'social', how: '溫泉谷開幕前，捐過東西一起蓋', prog: (f) => [f.onsen, 1] },
  // ---- 🕷️ 2/22 蜘蛛（作者 12/30） ----
  { id: 'spider1', from: '2027-02-22', hint: "森林裡的小網子，每一張都認得他。", icon: '🕸️', zh: '蜘蛛的好朋友', cat: 'gather', how: '晚上在迷霧森林拿手電筒抓到 {n} 隻蜘蛛', howN: 10, prog: (f) => [f.spider, 10] },
  // ---- 🗺️ 每週藏寶圖 ----
  { id: 'tm1', from: '2027-01-25', hint: '破破的地圖拿在手上，心跳得好快。', icon: '🗺️', zh: '小小尋寶家', cat: 'play', how: '照著每週藏寶圖挖到 {n} 次', howN: 10, prog: (f) => [f.tm, 10] },
  { id: 'tm2', from: '2027-01-25', hint: '營地的每個角落，閉著眼睛都認得。', icon: '🧭', zh: '藏寶圖高手', cat: 'play', how: '照著每週藏寶圖挖到 {n} 次', howN: 30, prog: (f) => [f.tm, 30] },
  // ---- 🐿️ 4/2～4/5 松鼠搗蛋（secret：活動過了才來的人拿不到，就不顯示） ----
  { id: 'sq1', from: '2027-04-02', secret: true, hint: '草叢裡有一條大尾巴，你早就看到了。', icon: '🐿️', zh: '松鼠偵探', cat: 'play', how: '松鼠搗蛋那幾天，找回 {n} 樣不一樣的東西', howN: 8, prog: (f) => [f.sq, 8] },
  // ---- 👗 穿搭比賽前 3 名（每月一場，12 號公布） ----
  { id: 'ct1', from: '2027-01-25', hint: '布幕拉開的時候，全營地都在看這一套。', icon: '👑', zh: '營地穿搭王', cat: 'social', how: '穿搭比賽拿到第 1 名', prog: (f) => [f.ct1, 1] },
  { id: 'ct2', from: '2027-01-25', hint: '舞台左邊的那盞燈，照著一個很會穿的人。', icon: '🎀', zh: '營地時尚家', cat: 'social', how: '穿搭比賽拿到第 2 名', prog: (f) => [f.ct2, 1] },
  { id: 'ct3', from: '2027-01-25', hint: '站上小舞台的人，都記得台下的掌聲。', icon: '👗', zh: '營地搭配師', cat: 'social', how: '穿搭比賽拿到第 3 名', prog: (f) => [f.ct3, 1] },
  // ---- 🥒 12/18 苦瓜、絲瓜、竹瓜棚（12/19 開） ----
  { id: 'bitter1', from: '2026-12-19', hint: "越苦的瓜，越有人說好吃。", icon: '🍈', zh: '苦瓜農夫', cat: 'gather', how: "收成苦瓜 {n} 條", howN: 30, prog: (f) => [f.bitter, 30] },
  { id: 'sponge1', from: '2026-12-19', hint: "絲瓜忘了收，結果變成洗碗的好幫手。", icon: '🧽', zh: '菜瓜布達人', cat: 'gather', how: "收到菜瓜布 {n} 個（絲瓜放太久變老）", howN: 10, prog: (f) => [f.sponge, 10] },
  { id: 'trellis1', from: '2026-12-19', hint: "竹子一根一根綁起來，瓜就會自己爬上去。", icon: '🎋', zh: '瓜棚工匠', cat: 'gather', how: "蓋竹瓜棚 {n} 個", howN: 10, prog: (f) => [f.trellis, 10] },
  // ---- 🎣 1/15 釣蝦場（作者 12/12：常辦比賽、常做蝦料理也要有，搞笑）----
  { id: 'sCatch1', from: '2027-01-08', hint: "老闆已經記得你喜歡坐哪張椅子。", icon: '🎣', zh: '釣蝦場常客', cat: 'aqua', how: "在釣蝦場釣到 {n} 隻蝦", howN: 50, prog: (f) => [f.sCatch, 50] },
  { id: 'sCatch2', from: '2027-01-08', hint: "池子裡的蝦，晚上會偷偷討論你。", icon: '🦐', zh: '蝦界傳說', cat: 'aqua', how: "在釣蝦場釣到 {n} 隻蝦", howN: 300, prog: (f) => [f.sCatch, 300] },
  { id: 'sKing', from: '2027-01-08', hint: "那一週，池子裡最大的那隻是你的。", icon: '👑', zh: '釣蝦王', cat: 'aqua', how: '拿到一次釣蝦場的週冠軍（這週釣到最大的一隻）', has: (f) => f.sKing > 0, prog: (f) => [Math.min(1, f.sKing), 1] },
  { id: 'smHost1', from: '2027-01-08', hint: "「要不要來比一場？」是你的口頭禪。", icon: '🏁', zh: '揪團釣蝦', cat: 'aqua', how: "在釣蝦場開比賽 {n} 次", howN: 10, prog: (f) => [f.smHost, 10] },
  { id: 'smHost2', from: '2027-01-08', hint: "大家都以為這座釣蝦場是你開的。", icon: '🎤', zh: '釣蝦場老闆', cat: 'aqua', how: "在釣蝦場開比賽 {n} 次", howN: 50, prog: (f) => [f.smHost, 50] },
  { id: 'smJoin', from: '2027-01-08', hint: "報名表上，永遠有你的名字。", icon: '🎟️', zh: '比賽常客', cat: 'aqua', how: "參加釣蝦比賽 {n} 次（自己開的也算）", howN: 20, prog: (f) => [f.smJoin, 20] },
  { id: 'smWin', from: '2027-01-08', hint: "其他人看到你坐下來，默默換了一張椅子。", icon: '🥇', zh: '池邊霸主', cat: 'aqua', how: "釣蝦比賽拿第一 {n} 次（2 個人以上的比賽）", howN: 5, prog: (f) => [f.smWin, 5] },
  { id: 'sCook1', hint: "洗了三次手，還是聞得到胡椒。", icon: '🧄', zh: '滿手胡椒味', cat: 'aqua', how: "煮蝦料理 {n} 次（鹽烤溪蝦、胡椒蝦、鮮蝦炒飯⋯有蝦的都算）", howN: 30, prog: (f) => [f.sCook, 30] },
  { id: 'sCook2', hint: "營火旁的人都說，你一走過來就聞到蝦味。", icon: '🍤', zh: '蝦料理狂熱者', cat: 'aqua', how: "煮蝦料理 {n} 次（鹽烤溪蝦、胡椒蝦、鮮蝦炒飯⋯有蝦的都算）", howN: 100, prog: (f) => [f.sCook, 100] },
  { id: 'sGrill', from: '2027-01-08', hint: "炭火一點，大家就自動圍過來了。", icon: '🔥', zh: '烤蝦師傅', cat: 'aqua', how: "在烤蝦爐烤 {n} 次鹽烤泰國蝦", howN: 30, prog: (f) => [f.sGrill, 30] },
  { id: 'sEarly', from: '2027-01-08', hint: "浮標才動一下，手就先拉了。", icon: '😅', zh: '太心急了', cat: 'aqua', how: "釣蝦太早拉、把蝦嚇跑 {n} 次（一天最多算 20 次）", howN: 30, prog: (f) => [f.sEarly, 30] },
  { id: 'sakura', from: '2027-01-08', hint: "拿去量了一下：4 公分。", icon: '🌸', zh: '這也算一隻', cat: 'aqua', how: '釣到櫻花蝦', has: (f) => !!f.gd.sp_sakura, prog: (f) => [f.gd.sp_sakura ? 1 : 0, 1] },
  { id: 'giant', from: '2027-01-08', hint: "拉起來的那一刻，整個池邊都安靜了。", icon: '🦞', zh: '竿子都彎了', cat: 'aqua', how: '釣到巨無霸泰國蝦', has: (f) => !!f.gd.sp_giant, prog: (f) => [f.gd.sp_giant ? 1 : 0, 1] },
  // 🐙🦑 1/8 章魚壺、夜釣
  { id: 'octo1', from: '2027-01-01', hint: "繩子一拉，壺裡有東西在跟你拔河。", icon: '🐙', zh: '章魚拔河手', cat: 'aqua', how: "從章魚壺拉上章魚 {n} 隻", howN: 10, prog: (f) => [f.octo, 10] },
  { id: 'octo2', from: '2027-01-01', hint: "湖中間那幾顆浮標，每一顆你都拉過。", icon: '🏺', zh: '八爪大師', cat: 'aqua', how: "從章魚壺拉上章魚 {n} 隻", howN: 100, prog: (f) => [f.octo, 100] },
  { id: 'octoPf', from: '2027-01-01', hint: "一下、一下、又一下，章魚根本來不及反應。", icon: '🥁', zh: '節奏感滿分', cat: 'aqua', how: '拉章魚壺全部「完美」一次', has: (f) => f.octoPf > 0, prog: (f) => [Math.min(f.octoPf, 1), 1] },
  { id: 'octoInk', from: '2027-01-01', hint: "洗了三次臉，鏡子裡還是一個熊貓。", icon: '🖤', zh: '一臉墨汁', cat: 'aqua', how: "被章魚、小管噴墨 {n} 次（一天最多算 10 次）", howN: 20, prog: (f) => [f.octoInk, 20] },
  { id: 'squid1', from: '2027-01-01', hint: "集魚燈一亮，你的船就出現了。", icon: '🦑', zh: '夜釣小管客', cat: 'aqua', how: "晚上夜釣到 {n} 隻", howN: 20, prog: (f) => [f.squid, 20] },
  { id: 'squid2', from: '2027-01-01', hint: "天快亮了，船上的桶子還是滿的。", icon: '🌃', zh: '湖上不夜城', cat: 'aqua', how: "晚上夜釣到 {n} 隻", howN: 150, prog: (f) => [f.squid, 150] },
  { id: 'dumbo', from: '2027-01-01', hint: "牠拍了拍耳朵，好像在跟你打招呼。", icon: '🐘', zh: '小飛象來了', cat: 'aqua', how: '拉到小飛象章魚', has: (f) => !!f.gd.oc_dumbo, prog: (f) => [f.gd.oc_dumbo ? 1 : 0, 1] },
  { id: 'kraken', from: '2027-01-01', hint: "拉上來的那一刻，船斜了一邊。", icon: '🌊', zh: '船都歪了', cat: 'aqua', how: '釣到大王魷魚', has: (f) => !!f.gd.sq_giant, prog: (f) => [f.gd.sq_giant ? 1 : 0, 1] },
  { id: 'takoCook', from: '2026-12-25', hint: "翻、翻、翻，竹籤比筷子還順手。", icon: '🍡', zh: '章魚燒職人', cat: 'aqua', how: "煮章魚、小管料理 {n} 次", howN: 30, prog: (f) => [f.ocCook, 30] },
  { id: 'detective', icon: '🔍', zh: '營地偵探', cat: 'grant', grant: true, how: '作者頒發：謝謝你幫營地抓蟲' },  // 🏮 12/19 營地緣日（1/15 第一場）
  { id: 'gfFan', from: '2027-01-14', hint: "紙網輕輕一抬，水面晃了一圈。", icon: '🐠', zh: '撈金魚高手', cat: 'fun', how: "緣日撈到 {n} 條金魚", howN: 30, prog: (f) => [f.gf, 30] },
  { id: 'gfGold', from: '2027-01-14', hint: "一道金光從網子上跳過去——這次沒跑掉。", icon: '✨', zh: '金色好運', cat: 'fun', how: '撈到金色金魚', has: (f) => f.gfGold > 0, prog: (f) => [Math.min(1, f.gfGold), 1] },
  // 🧭 12/20 迷霧迷宮（作者：前 10 名小稱號）
  { id: 'mz1', from: '2026-12-26', hint: "霧散開的那一刻，大樹的光暖暖的。", icon: '🌳', zh: '走出迷霧', cat: 'play', how: '走出迷霧迷宮（三關走完）', has: (f) => f.mz >= 1, prog: (f) => [f.mz, 1] },
  { id: 'mz10', from: '2026-12-26', hint: "閉著眼睛也知道哪裡會有螢火蟲。", icon: '🧭', zh: '迷宮常客', cat: 'play', how: "走出迷霧迷宮 {n} 次", howN: 10, prog: (f) => [f.mz, 10] },
  { id: 'mzTop', from: '2026-12-26', hint: "排行榜上，你的名字閃了一下。", icon: '🏅', zh: '迷宮前十名', cat: 'play', how: '迷霧迷宮當天排行榜前 10 名（從頭走完）', has: (f) => f.mzTop >= 1, prog: (f) => [f.mzTop, 1] },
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
export const TITLE_RANK = ['detective', 'rp3', 'dex', 'forest', 'kings', 'meteor', 'rite3', 'stay3', 'zz3', 'gift2', 'trash2', 'wood2', 'chefstar', 'chef2', 'rite2', 'mini2', 'dark2', 'bg2', 'host2', 'rp2', 'ride2', 'shiny', 'stay2', 'zz2', 'mini1', 'host1', 'fish1', 'night', 'hen', 'gift1', 'giftGot', 'darkCook', 'banana', 'social2', 'dineHost2', 'stone2', 'water2', 'rite1', 'bg1', 'trash1', 'wood1', 'chef1', 'dineOut2', 'msg2', 'bath2', 'swing2', 'bounce2', 'dark1', 'roast', 'dance', 'ride1', 'social1', 'poop3', 'poop2', 'junk2', 'miss2', 'darkEat2', 'eggs', 'rp1', 'stay1', 'zz1', 'rite0', 'dineHost1', 'water1', 'stone1', 'dineOut1', 'darkEat', 'msg1', 'bath1', 'swing1', 'bounce1', 'poop1', 'junk1', 'burnt2', 'burnt', 'boot', 'miss1', 'cry', 'wave', 'bow', 'think'];
/**
 * 😆 開玩笑的稱號（作者 12/7 13:58「會不會太難聽」）：自己想戴可以戴，但第一次上線「自動戴上」不會挑這些，
 *   免得有人一上線頭上就是「黑炭大廚」「壞心腸主人」
 */
export const TEASE = new Set(['tideCrack', 'burnt', 'burnt2', 'poop3', 'boot', 'miss1', 'miss2', 'cry', 'darkEat2', 'darkCook', 'poop1', 'poop2', 'junk1', 'junk2', 'dark1', 'dark2', 'darkEat', 'dineOut1', 'dineOut2', 'zz1', 'zz2', 'zz3', 'ride1', 'ride2']);
export const bestTitle = (own) => TITLE_RANK.find((id) => own.includes(id) && !TEASE.has(id)) ?? own.find((id) => !TEASE.has(id)) ?? ''; // 沒排進順序表的新稱號：拿到哪個就戴哪個
export const GRANT_TITLES = TITLES.filter((x) => x.grant || x.grantable);
/** 稱號櫃「n／總共」的總共：作者頒發、隱藏的不算 */
export const TITLE_TOTAL = TITLES.filter((x) => !x.grant && !x.secret).length;
/** 🗓️ 12/18：有 from 的稱號，開了才出現（還沒開的不列、不算總數） */
export const titleShownTotal = (open) => TITLES.filter((x) => !x.grant && !x.secret && (!x.from || open(x))).length;

/** 🍤 有蝦、有章魚小管的料理都算（12/23：加新料理時 npm run check 會提醒補進來） */
export const SHRIMP_DISHES = ['salt_shrimp', 'shrimp_egg', 'grill_tshrimp', 'pepper_shrimp', 'gold_shrimp', 'shrimp_friedrice', 'tomato_shrimp', 'sea_shroom_pot', 'rainbow_tempura'];
export const OCTO_DISHES = ['takoyaki', 'sanbei_octo', 'grill_tentacle', 'sanbei_squid', 'squid_rings', 'squid_noodle', 'scallion_octo'];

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
    sky: skyCount(w?.sky), // 🔭 找到幾個營地星座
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
    chefSet: w?.cnt?.chefSet ?? 0, // 🎩 穿整套廚師服煮的次數（2027/1）
    dineOut: w?.cnt?.dineOut ?? 0,
    dineHost: w?.cnt?.dineHost ?? 0,
    darkHost: w?.cnt?.darkHost ?? 0,
    darkEat: w?.cnt?.darkEat ?? 0,
    trash: Object.values(w?.tdex ?? {}).reduce((a, b) => a + (b || 0), 0), // 以前撿的都算
    water: w?.cnt?.water ?? 0,
    rel: w?.rel?.tot ?? 0, // 🌊 12/19 放生累計（以前放生的都算）
    mz: w?.mz?.ever ?? 0, // 🧭 12/20 走出迷霧迷宮幾次
    mzTop: w?.mz?.top ?? 0, // 🧭 進過幾次當天前 10 名
    stone: w?.cnt?.stone ?? 0,
    msg: w?.cnt?.msg ?? 0,
    bath: w?.cnt?.bath ?? 0,
    swing: w?.cnt?.swing ?? 0,
    bounce: w?.cnt?.bounce ?? 0,
    rpTot: w?.rp?.tot ?? 0,
    // 😆 12/11 新稱號
    cry: w?.emo?.cry ?? 0,
    wave: w?.emo?.wave ?? 0,
    bow: w?.emo?.bow ?? 0,
    think: w?.emo?.think ?? 0,
    boot: w?.tdex?.old_boot ?? 0,
    banana: w?.tdex?.banana_peel ?? 0,
    fish1: Object.entries(w?.fc ?? {}).reduce((a, [k, n]) => (FISH[k] && !FISH[k].junk && FISH[k].rarity === 1 ? Math.max(a, n) : a), 0),
    darkCook: w?.cnt?.dark ?? 0, // 11/19 起就有記
    miss: w?.cnt?.miss ?? 0,
    night: w?.cnt?.night ?? 0,
    henFeed: w?.cnt?.feed ?? 0,
    gift: w?.cnt?.gift ?? 0,
    giftGot: w?.cnt?.giftGot ?? 0,
    cocoa: w?.cnt?.cocoa ?? 0, // ☕ 請過幾位新朋友喝熱可可
    // 🦐 12/12 水產稱號（12/18 起才有得算）
    clam: w?.cnt?.clam ?? 0,
    clamP: w?.cnt?.clamP ?? 0,
    cage: w?.cnt?.cage ?? 0,
    nwc: w?.cnt?.nwc ?? 0,
    nwGone: w?.cnt?.nwGone ?? 0,
    torch: w?.cnt?.torch ?? 0,
    // 🦪 12/25 潮間帶、🥒 12/19 苦瓜絲瓜
    tdO: w?.cnt?.tdO ?? 0,
    onsen: w?.cnt?.onsen ?? 0, // ♨️ 12/24
    spider: w?.cnt?.spider ?? 0, // 🕷️ 2/22
    lion: w?.cnt?.lion ?? 0, // 🥁 12/23
    mkS: w?.cnt?.mkS ?? 0,
    mkH: w?.cnt?.mkH ?? 0,
    tm: w?.cnt?.tm ?? 0, // 🗺️ 1/25
    sq: w?.cnt?.sq ?? 0, // 🐿️ 4/2
    ct1: w?.cnt?.ct1 ?? 0,
    ct2: w?.cnt?.ct2 ?? 0,
    ct3: w?.cnt?.ct3 ?? 0,
    lanR: w?.cnt?.lanR ?? 0,
    lanM: w?.cnt?.lanM ?? 0,
    tdD: w?.cnt?.tdD ?? 0,
    tdR: w?.cnt?.tdR ?? 0,
    tdP: w?.cnt?.tdP ?? 0,
    tdC: w?.cnt?.tdC ?? 0,
    tdB: w?.cnt?.tdB ?? 0, // 🫧 找泡泡連續點對最多幾次
    gf: w?.cnt?.gf ?? 0, // 🐠 緣日撈到幾條金魚
    gfGold: w?.cnt?.gfGold ?? 0,
    bitter: (w?.crops?.bitter_green ?? 0) + (w?.crops?.bitter_white ?? 0) + (w?.crops?.bitter_wild ?? 0),
    sponge: w?.cnt?.sponge ?? 0,
    trellis: w?.cnt?.trellis ?? 0,
    aqN: AQUA_ITEMS.filter((x) => gd[x.id]).length,
    aqAll: AQUA_ITEMS.filter((x) => aquaItemOpen(x)).length, // 開放了的才算（12/25 螃蟹水母、1/15 釣蝦場）
    // 🎣 1/15 釣蝦場
    sCatch: w?.cnt?.sCatch ?? 0,
    sKing: w?.cnt?.sKing ?? 0,
    smHost: w?.cnt?.smHost ?? 0,
    smJoin: w?.cnt?.smJoin ?? 0,
    smWin: w?.cnt?.smWin ?? 0,
    sEarly: w?.cnt?.sEarly ?? 0,
    sCook: SHRIMP_DISHES.reduce((a, k) => a + (w?.cooked?.[k] ?? 0), 0),
    sGrill: w?.cooked?.grill_tshrimp ?? 0,
    // 🐙🦑 1/8 章魚壺、夜釣
    octo: w?.cnt?.octo ?? 0,
    octoPf: w?.cnt?.octoPf ?? 0,
    octoInk: w?.cnt?.octoInk ?? 0,
    squid: w?.cnt?.squid ?? 0,
    ocCook: OCTO_DISHES.reduce((a, k) => a + (w?.cooked?.[k] ?? 0), 0),
    gd,
    seen: w?.tSeen ?? [], // 已經拿到、通知過的（12/11 門檻調高：拿到的人保留）
    tg: w?.tg ?? [],
  };
}

/** 這個稱號拿到了沒 */
export const hasTitle = (x, f) => (x.has ? x.has(f) : x.grant ? f.tg.includes(x.id) : f.seen?.includes(x.id) ? true : (() => {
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
