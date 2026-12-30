import { seasonMonths } from './season.js';
import { POND_SHRIMP } from './pondShrimpData.js';
import { OCTO, SQUID, OCTO_FROM } from './octopus.js';
import { tzFmt } from './tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）
/**
 * 採集（前端、伺服器共用的資料）：迷霧森林 50 種＋湖邊石頭貝殼 24 種＋營火寶藏 16 種（11/14 加 8 種）。
 *
 * - 每個人的採集點各自分開：你採走了，別人那邊還在
 * - 採過的點幾小時後長回來，東西放進採集籃不會壞，採集籃不限格子
 * - 蟲蟲在空中飛，要用捕蟲網（小舖用松果買）走近按 E 捕捉；白天、晚上（台北時間 18:00～隔天 6:00）出現的種類不一樣
 * - 第一次採到新的種類收進圖鑑，送松果（共 50 種）
 *
 * ⚠️ 採集點（GATHER_SPOTS）只能往後加：伺服器用「第幾個」記錄長回來的時間。
 */
export const GATHER_TYPES = [
  { id: 'mush', icon: '🍄', zh: '蘑菇' },
  { id: 'fruit', icon: '🫐', zh: '果實' },
  { id: 'flower', icon: '🌼', zh: '野花' },
  { id: 'bug', icon: '🦋', zh: '飛來飛去的蟲蟲' },
  { id: 'stone', icon: '🪨', zh: '湖邊的石頭', lake: true },
  { id: 'shell', icon: '🐚', zh: '貝殼和漂流木', lake: true },
  { id: 'treasure', icon: '✨', zh: '營火寶藏' },
  // 🦐 12/11 水中生物（12/18 開，aquatic.js）：放採集籃，料理、熊老闆照舊；圖鑑另外一頁，不算採集圖鑑
  { id: 'clam', icon: '🐚', zh: '淺水裡的蜆仔', short: '蜆仔', lake: true, aq: true }, // short：料理材料寫「任意蜆仔」（作者 12/16）
  { id: 'shrimp', icon: '🦐', zh: '水底籠子抓的', lake: true, aq: true },
  // 🔦 12/25 夜間照水（晚上湖畔冒出發光的螃蟹、水母，先到先抓；aquatic.js）
  { id: 'crab', icon: '🦀', zh: '晚上岸邊的螃蟹', lake: true, aq: true },
  { id: 'jelly', icon: '🪼', zh: '晚上水裡的水母', lake: true, aq: true },
  { id: 'pondshrimp', icon: '🎣', zh: '釣蝦場釣的', lake: true, aq: true }, // 🎣 1/15 釣蝦場（shrimpPond.js）
  { id: 'octo', icon: '🐙', zh: '湖中間章魚壺的', lake: true, aq: true }, // 🐙 1/8 章魚壺（octopus.js）
  { id: 'squid', icon: '🦑', zh: '晚上夜釣的', lake: true, aq: true }, // 🦑 1/8 夜釣小管（octopus.js）
  // 🦪 12/25 潮間帶（tidal.js）：退水時才有
  { id: 'oyster', icon: '🦪', zh: '潮間帶的牡蠣', short: '牡蠣', lake: true, aq: true },
  { id: 'tideshell', icon: '🐚', zh: '潮間帶挖的貝', short: '蛤蜊', lake: true, aq: true },
  { id: 'tiderock', icon: '🪨', zh: '翻石頭找到的', lake: true, aq: true },
];

/** rarity：1 常見、2 少見、3 稀有（越稀有越難遇到，第一次採到送越多松果） */
export const GATHER_ITEMS = [
  // 蘑菇
  { id: 'brown_mush', type: 'mush', icon: '🍄', zh: '小褐菇', rarity: 1, color: 0x9a6a44, hint: '樹根旁最常見' },
  { id: 'white_mush', type: 'mush', icon: '🍄', zh: '白玉菇', rarity: 1, color: 0xf3ecdf, hint: '一叢一叢長在一起' },
  { id: 'red_mush', type: 'mush', icon: '🍄', zh: '紅傘菇', rarity: 1, color: 0xd2453c, hint: '紅色傘蓋、白色點點' },
  { id: 'chanterelle', type: 'mush', icon: '🍄', zh: '雞油菌', rarity: 2, color: 0xf0a83a, hint: '金黃色像小喇叭' },
  { id: 'coral_mush', type: 'mush', icon: '🪸', zh: '珊瑚菇', rarity: 2, color: 0xf3c9d2, hint: '長得像海底的珊瑚' },
  { id: 'morel', type: 'mush', icon: '🍄', zh: '羊肚菌', rarity: 3, color: 0xb08a5a, hint: '很少見，表面有一格一格的洞' },
  { id: 'glow_mush', type: 'mush', icon: '✨', zh: '月光小菇', rarity: 3, color: 0x9ff0e0, night: true, hint: '只有晚上會發出淡淡的光' },
  { id: 'puffball', type: 'mush', icon: '⚪', zh: '馬勃菇', rarity: 2, color: 0xe8e0cc, hint: '圓滾滾，輕輕一碰會噗出煙' },
  { id: 'shiitake', type: 'mush', icon: '🍄', zh: '野生香菇', rarity: 1, color: 0x7a4a2a, hint: '長在倒下的木頭上' },
  { id: 'amethyst', type: 'mush', icon: '💜', zh: '紫晶小菇', rarity: 2, color: 0x8a5ac9, hint: '整朵都是淡紫色' },
  { id: 'lions_mane', type: 'mush', icon: '🤍', zh: '猴頭菇', rarity: 2, color: 0xf3ecdf, hint: '毛茸茸的白色小球' },
  { id: 'earthstar', type: 'mush', icon: '⭐', zh: '地星', rarity: 3, color: 0xa88a6a, hint: '打開像一顆星星，非常少見' },
  // 果實
  { id: 'strawberry', type: 'fruit', icon: '🍓', zh: '野草莓', rarity: 1, color: 0xe0443c, hint: '小小一顆，很甜' },
  { id: 'blueberry', type: 'fruit', icon: '🫐', zh: '藍莓', rarity: 1, color: 0x4a5fa8, hint: '矮樹叢裡一串一串' },
  { id: 'raspberry', type: 'fruit', icon: '🍒', zh: '覆盆子', rarity: 1, color: 0xd2456a, hint: '紅紅的、軟軟的' },
  { id: 'blackberry', type: 'fruit', icon: '🫐', zh: '黑莓', rarity: 2, color: 0x3a2a4a, hint: '熟透了是深紫色' },
  { id: 'acorn', type: 'fruit', icon: '🌰', zh: '橡實', rarity: 1, color: 0x8a5a32, hint: '松鼠最愛藏起來' },
  { id: 'wild_cherry', type: 'fruit', icon: '🍒', zh: '野櫻桃', rarity: 2, color: 0xa8222a, hint: '成雙成對掛在枝頭' },
  { id: 'wild_apple', type: 'fruit', icon: '🍎', zh: '小野蘋果', rarity: 2, color: 0xc9483c, hint: '酸酸的，烤過會變甜' },
  { id: 'gold_berry', type: 'fruit', icon: '🟡', zh: '金色漿果', rarity: 3, color: 0xffd56a, hint: '傳說吃了會做好夢' },
  { id: 'mulberry', type: 'fruit', icon: '🫐', zh: '桑葚', rarity: 1, color: 0x4a2a4a, hint: '吃完手指會變紫色' },
  { id: 'hazelnut', type: 'fruit', icon: '🌰', zh: '榛果', rarity: 1, color: 0xa86a3a, hint: '殼硬硬的，裡面很香' },
  { id: 'chestnut', type: 'fruit', icon: '🌰', zh: '栗子', rarity: 2, color: 0x6a3a1a, hint: '外面包著刺刺的殼' },
  { id: 'wild_grape', type: 'fruit', icon: '🍇', zh: '野葡萄', rarity: 2, color: 0x5a3a8a, hint: '藤蔓上一小串' },
  { id: 'lingonberry', type: 'fruit', icon: '🔴', zh: '紅越橘', rarity: 3, color: 0xc9283a, hint: '藏在青苔裡的紅寶石' },
  // 野花
  { id: 'dandelion', type: 'flower', icon: '🌼', zh: '蒲公英', rarity: 1, color: 0xffd84a, hint: '吹一口氣就飛走了' },
  { id: 'violet', type: 'flower', icon: '🪻', zh: '紫羅蘭', rarity: 1, color: 0x8a5ac9, hint: '小小的紫色花' },
  { id: 'daisy', type: 'flower', icon: '🌼', zh: '雛菊', rarity: 1, color: 0xffffff, hint: '白色花瓣、黃色花心' },
  { id: 'forget_me_not', type: 'flower', icon: '💠', zh: '勿忘我', rarity: 2, color: 0x7ab8f2, hint: '天藍色的小花' },
  { id: 'lily_valley', type: 'flower', icon: '🤍', zh: '鈴蘭', rarity: 2, color: 0xf6f3ec, hint: '一串小鈴鐺' },
  { id: 'bluebell', type: 'flower', icon: '🔔', zh: '風鈴草', rarity: 2, color: 0x5a74c9, hint: '低著頭的藍色小鈴' },
  { id: 'primrose', type: 'flower', icon: '🌸', zh: '月見草', rarity: 3, color: 0xfff0a0, night: true, hint: '晚上才開花' },
  { id: 'clover4', type: 'flower', icon: '🍀', zh: '幸運草', rarity: 3, color: 0x5fbf5a, hint: '找了好久才找到一片' },
  { id: 'pansy', type: 'flower', icon: '🌸', zh: '三色堇', rarity: 1, color: 0x9a6ac9, hint: '花瓣像一張小臉' },
  { id: 'oxalis', type: 'flower', icon: '🌸', zh: '酢漿草花', rarity: 1, color: 0xf3a6c0, hint: '粉紅色，陰天會合起來' },
  { id: 'lavender', type: 'flower', icon: '🪻', zh: '薰衣草', rarity: 2, color: 0x9a8ad9, hint: '聞起來好想睡覺' },
  { id: 'bellflower', type: 'flower', icon: '💠', zh: '桔梗', rarity: 2, color: 0x6a74d9, hint: '花苞像一顆小氣球' },
  { id: 'snowdrop', type: 'flower', icon: '❄️', zh: '雪花蓮', rarity: 3, color: 0xf6f3ec, hint: '冬天快到時才找得到' },
  // 晚上的蟲蟲（看完就放回去，收進圖鑑）
  { id: 'firefly', type: 'bug', icon: '✨', zh: '螢火蟲', rarity: 1, color: 0xd8ff7a, night: true, hint: '晚上的草叢一閃一閃' },
  { id: 'ladybug', type: 'bug', icon: '🐞', zh: '瓢蟲', rarity: 1, color: 0xd2453c, day: true, hint: '躲在葉子背面睡覺' },
  { id: 'scarab', type: 'bug', icon: '🪲', zh: '金龜子', rarity: 2, color: 0x3f9a6a, day: true, hint: '背上綠綠亮亮的' },
  { id: 'stag', type: 'bug', icon: '🪲', zh: '鍬形蟲', rarity: 2, color: 0x5a3a24, night: true, hint: '有一對大大的角' },
  { id: 'rhino', type: 'bug', icon: '🪲', zh: '獨角仙', rarity: 3, color: 0x3a2418, night: true, hint: '森林裡的大力士' },
  { id: 'luna_moth', type: 'bug', icon: '🦋', zh: '月光蛾', rarity: 3, color: 0xc8f0d8, night: true, hint: '翅膀淡綠色，深夜才出現' },
  { id: 'cricket', type: 'bug', icon: '🦗', zh: '蟋蟀', rarity: 1, color: 0x5a4a2a, night: true, hint: '草叢裡唧唧叫' },
  { id: 'snail', type: 'bug', icon: '🐌', zh: '小蝸牛', rarity: 1, color: 0xb08a5a, night: true, hint: '晚上出來慢慢散步' },
  { id: 'katydid', type: 'bug', icon: '🦗', zh: '紡織娘', rarity: 2, color: 0x6ab05a, night: true, hint: '叫聲像在織布' },
  { id: 'mantis', type: 'bug', icon: '🦗', zh: '螳螂', rarity: 2, color: 0x7ac95a, day: true, hint: '舉著兩把小鐮刀' },
  { id: 'stick_insect', type: 'bug', icon: '🌿', zh: '竹節蟲', rarity: 2, color: 0x8a7a4a, day: true, hint: '仔細看才發現不是樹枝' },
  { id: 'jewel_beetle', type: 'bug', icon: '💎', zh: '彩虹吉丁蟲', rarity: 3, color: 0x3ac9a8, day: true, hint: '背上閃著彩虹光，很難遇到' },
  // 湖邊的石頭（湖畔碼頭的岸邊）
  { id: 'pebble', type: 'stone', icon: '🪨', zh: '圓圓鵝卵石', rarity: 1, color: 0x9a9a94, hint: '被湖水磨得圓圓的' },
  { id: 'striped_stone', type: 'stone', icon: '🪨', zh: '條紋石', rarity: 1, color: 0x8a7a6a, hint: '一圈一圈的白色條紋' },
  { id: 'moss_stone', type: 'stone', icon: '🟢', zh: '青苔石', rarity: 1, color: 0x5a7a4a, hint: '摸起來軟軟的' },
  { id: 'quartz', type: 'stone', icon: '💎', zh: '白石英', rarity: 2, color: 0xf3f3f3, hint: '對著月光會閃一下' },
  { id: 'lake_glass', type: 'stone', icon: '🔷', zh: '湖玻璃', rarity: 2, color: 0x8ad0c8, hint: '被磨圓的碎玻璃，像糖果' },
  { id: 'heart_stone', type: 'stone', icon: '🤎', zh: '心形石', rarity: 3, color: 0xc98a7a, hint: '剛好是愛心的形狀' },
  // 貝殼和漂流木
  { id: 'clam_shell', type: 'shell', icon: '🐚', zh: '河蜆殼', rarity: 1, color: 0x6a5a4a, hint: '小小一片，岸邊很多' },
  { id: 'snail_shell', type: 'shell', icon: '🐚', zh: '田螺殼', rarity: 1, color: 0x8a7a5a, hint: '螺旋一圈一圈' },
  { id: 'driftwood', type: 'shell', icon: '🪵', zh: '漂流木', rarity: 1, color: 0xb8a088, hint: '手作家具的好材料' },
  { id: 'fan_shell', type: 'shell', icon: '🐚', zh: '扇形貝殼', rarity: 2, color: 0xe8c8a8, hint: '像一把小扇子' },
  { id: 'pink_shell', type: 'shell', icon: '🩷', zh: '粉紅貝殼', rarity: 2, color: 0xf3b0c0, hint: '內側亮亮的粉紅色' },
  { id: 'pearl_mussel', type: 'shell', icon: '🦪', zh: '珍珠蚌', rarity: 3, color: 0xf6f0e8, hint: '打開裡面有一顆小珍珠' },
  // ✨ 營火寶藏：只在晚上 8 點～10 點，營火附近偶爾閃一下，先找到的人拿走
  { id: 'meteor_shard', type: 'treasure', icon: '☄️', zh: '流星碎片', rarity: 3, color: 0xbfe0ff, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'star_sand', type: 'treasure', icon: '✨', zh: '星砂小瓶', rarity: 2, color: 0xffe08a, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'moon_feather', type: 'treasure', icon: '🪶', zh: '月光羽毛', rarity: 2, color: 0xe8f0ff, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'fire_amber', type: 'treasure', icon: '🟠', zh: '營火琥珀', rarity: 2, color: 0xf0a03a, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'old_coin', type: 'treasure', icon: '🪙', zh: '古老銅幣', rarity: 2, color: 0xc8a050, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'paper_crane', type: 'treasure', icon: '🕊️', zh: '許願紙鶴', rarity: 2, color: 0xffffff, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'glow_crystal', type: 'treasure', icon: '🔮', zh: '螢光水晶', rarity: 3, color: 0x9ff0e0, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'fox_mask', type: 'treasure', icon: '🦊', zh: '狐狸小面具', rarity: 3, color: 0xf08a3c, hint: '晚上 8～10 點，營火附近閃閃發光' },
  // ---- 11/07 擴充：湖邊石頭 6 → 12、貝殼 6 → 12（加在最後面）----
  { id: 'skip_stone', type: 'stone', icon: '🪨', zh: '打水漂石', rarity: 1, color: 0x8f9aa0, hint: '扁扁的，最適合打水漂' },
  { id: 'swirl_stone', type: 'stone', icon: '🌀', zh: '漩渦石', rarity: 1, color: 0x7a8a9a, hint: '上面有一圈一圈的漩渦花紋' },
  { id: 'obsidian', type: 'stone', icon: '⚫', zh: '黑曜石', rarity: 2, color: 0x2a2630, hint: '黑黑亮亮，像一小片夜空' },
  { id: 'red_jasper', type: 'stone', icon: '🔴', zh: '紅碧玉', rarity: 2, color: 0xb8443a, hint: '溫暖的紅色，摸起來滑滑的' },
  { id: 'trilobite', type: 'stone', icon: '🐚', zh: '三葉蟲化石', rarity: 3, color: 0x8a7a62, hint: '好久好久以前的小生物' },
  { id: 'moonstone', type: 'stone', icon: '🌙', zh: '月光石', rarity: 3, color: 0xdfe8ff, night: true, hint: '只有晚上才找得到，會微微發光' },
  { id: 'crab_shell', type: 'shell', icon: '🦀', zh: '小螃蟹殼', rarity: 1, color: 0xd2703a, hint: '小螃蟹搬家留下來的' },
  { id: 'bird_feather', type: 'shell', icon: '🪶', zh: '水鳥羽毛', rarity: 1, color: 0xe8e4dc, hint: '軟軟的，被風吹到岸邊' },
  { id: 'reed', type: 'shell', icon: '🌾', zh: '蘆葦束', rarity: 1, color: 0xc8b07a, hint: '湖邊長了一大片' },
  { id: 'spiral_shell', type: 'shell', icon: '🐚', zh: '螺旋貝', rarity: 2, color: 0xf0d8b8, hint: '轉啊轉的螺旋，像冰淇淋' },
  { id: 'heart_drift', type: 'shell', icon: '🤎', zh: '心形漂流木', rarity: 2, color: 0xa88a6a, hint: '被湖水磨成愛心的形狀' },
  { id: 'rainbow_shell', type: 'shell', icon: '🫧', zh: '七彩蚌殼', rarity: 3, color: 0xd8e8ff, hint: '對著光看，會出現彩虹' },
  // ---- 🗓️ 每月限定（month：那個月才採得到；不算進全收集，收在圖鑑的「限定」區；隔年同一個月會再出現）----
  { id: 'film_shell', type: 'shell', icon: '🎞️', zh: '膠捲貝殼', rarity: 2, color: 0x4a4a52, month: 11, hint: '11 月限定：露營電影夜，湖邊撿得到' },
  // ---- ✨ 11/14 營火寶藏 8 → 16 種（作者：寶藏種類多一點；只能往後加）----
  { id: 'firefly_jar', type: 'treasure', icon: '🫙', zh: '螢火蟲小瓶', rarity: 2, color: 0xd8ff8a, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'old_compass', type: 'treasure', icon: '🧭', zh: '舊指南針', rarity: 2, color: 0xc8a050, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'star_map', type: 'treasure', icon: '🗺️', zh: '星座小地圖', rarity: 2, color: 0xbfd8ff, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'tiny_lantern', type: 'treasure', icon: '🏮', zh: '迷你提燈', rarity: 2, color: 0xff9a5a, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'bottle_letter', type: 'treasure', icon: '🍾', zh: '瓶中信', rarity: 2, color: 0x9fd8c8, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'music_box', type: 'treasure', icon: '🎶', zh: '迷你音樂盒', rarity: 3, color: 0xf0c8e0, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'gold_acorn', type: 'treasure', icon: '🌰', zh: '金色松果', rarity: 3, color: 0xffd24a, hint: '晚上 8～10 點，營火附近閃閃發光' },
  { id: 'snow_globe', type: 'treasure', icon: '❄️', zh: '雪花水晶球', rarity: 3, color: 0xe0f4ff, hint: '晚上 8～10 點，營火附近閃閃發光' },
  // ---- 🎄 12 月限定（作者 11/16）----
  { id: 'poinsettia', type: 'flower', icon: '🌺', zh: '聖誕紅', rarity: 2, color: 0xd8283a, month: 12, hint: '12 月限定：森林裡紅紅的一小叢' },
  { id: 'reindeer_beetle', type: 'bug', icon: '🦌', zh: '馴鹿角甲蟲', rarity: 3, color: 0x8a5a3a, month: 12, hint: '12 月限定：頭上的角像小馴鹿，很少見' },  // ---- 🌱 11/27 每一類 +3（作者 11/20：照建議；from＝開放日，之前採不到、圖鑑不顯示）----
  { id: 'marsh_mush', type: 'mush', icon: '🍄', zh: '棉花糖菇', rarity: 1, color: 0xfbe4ec, from: '2026-11-27', hint: '粉粉白白，看起來好軟' },
  { id: 'bubble_mush', type: 'mush', icon: '🫧', zh: '泡泡菇', rarity: 2, color: 0x9fd8f0, from: '2026-11-27', hint: '傘蓋像一顆顆小泡泡' },
  { id: 'rainbow_mush', type: 'mush', icon: '🌈', zh: '彩虹傘菇', rarity: 3, color: 0xff9ad8, from: '2026-11-27', hint: '雨後偶爾會冒出來，非常少見' },
  { id: 'hawthorn', type: 'fruit', icon: '🔴', zh: '山楂', rarity: 1, color: 0xc8302a, from: '2026-11-27', hint: '酸酸的小紅果' },
  { id: 'jujube', type: 'fruit', icon: '🟤', zh: '紅棗', rarity: 2, color: 0x9a3a22, from: '2026-11-27', hint: '曬乾了會變甜' },
  { id: 'star_berry', type: 'fruit', icon: '⭐', zh: '星星莓', rarity: 3, color: 0xffd84a, from: '2026-11-27', hint: '切開裡面是一顆小星星' },
  { id: 'mini_sunflower', type: 'flower', icon: '🌻', zh: '小向日葵', rarity: 1, color: 0xffc83a, from: '2026-11-27', day: true, hint: '白天總是看著太陽' },
  { id: 'wild_lily', type: 'flower', icon: '🌷', zh: '野百合', rarity: 2, color: 0xfff2f0, from: '2026-11-27', hint: '香香的白色小喇叭' },
  { id: 'galaxy_flower', type: 'flower', icon: '🌌', zh: '銀河花', rarity: 3, color: 0x6a5ac9, night: true, from: '2026-11-27', hint: '晚上花瓣裡有星星在閃' },
  { id: 'grasshopper', type: 'bug', icon: '🦗', zh: '綠蚱蜢', rarity: 1, color: 0x8ac84a, day: true, from: '2026-11-27', hint: '草叢裡跳來跳去' },
  { id: 'honeybee', type: 'bug', icon: '🐝', zh: '小蜜蜂', rarity: 1, color: 0xffc83a, day: true, from: '2026-11-27', hint: '嗡嗡嗡，在花旁邊忙' },
  { id: 'blue_morpho', type: 'bug', icon: '🦋', zh: '藍閃蝶', rarity: 3, color: 0x3a8aff, day: true, from: '2026-11-27', hint: '翅膀藍得會發亮，很少見' },
  { id: 'dot_stone', type: 'stone', icon: '🪨', zh: '斑點石', rarity: 1, color: 0xb8aa98, from: '2026-11-27', hint: '身上有好多小點點' },
  { id: 'star_stone', type: 'stone', icon: '⭐', zh: '星星石', rarity: 2, color: 0xe8d8a0, from: '2026-11-27', hint: '剛好是一顆星星的形狀' },
  { id: 'purple_quartz', type: 'stone', icon: '💎', zh: '紫水晶', rarity: 3, color: 0xa87ae8, from: '2026-11-27', hint: '對著光看是淡淡的紫色' },
  { id: 'hermit_shell', type: 'shell', icon: '🐚', zh: '寄居蟹殼', rarity: 1, color: 0xe8b88a, from: '2026-11-27', hint: '寄居蟹換新家留下的' },
  { id: 'boat_drift', type: 'shell', icon: '⛵', zh: '小船漂流木', rarity: 2, color: 0x9a7a5a, from: '2026-11-27', hint: '剛好像一艘小船' },
  { id: 'gold_conch', type: 'shell', icon: '🐚', zh: '金色螺貝', rarity: 3, color: 0xf2c84a, from: '2026-11-27', hint: '閃閃發亮，傳說會帶來好運' },
  // ---- ❄️ 冬天限定（作者 11/20：12～2 月才採得到；不算進全收集，收在圖鑑「限定」區；每年冬天再出現）----
  { id: 'snowcap_mush', type: 'mush', icon: '❄️', zh: '雪帽菇', rarity: 2, color: 0xf4f8ff, months: [12, 1, 2], hint: '冬天限定：頭上頂著一小團雪' },
  { id: 'holly_berry', type: 'fruit', icon: '🍒', zh: '冬青果', rarity: 2, color: 0xd8283a, months: [12, 1, 2], hint: '冬天限定：紅紅一串，聖誕節的味道' },
  { id: 'frost_flower', type: 'flower', icon: '🌨️', zh: '雪花草', rarity: 2, color: 0xbfe8ff, months: [12, 1, 2], hint: '冬天限定：冰藍色，會微微發亮' },
  { id: 'winter_firefly', type: 'bug', icon: '✨', zh: '冬螢', rarity: 2, color: 0x9fd8ff, night: true, months: [12, 1, 2], hint: '冬天限定：只有晚上，冷冷的藍光' },
  { id: 'ice_crystal', type: 'stone', icon: '🧊', zh: '冰晶石', rarity: 2, color: 0xd8f4ff, months: [12, 1, 2], hint: '冬天限定：透明得像一塊冰' },
  // ---- 🦐 12/11 水中生物第一批（12/18 開；aq＝水中生物圖鑑，不算採集圖鑑）----
  { id: 'aq_clam', type: 'clam', icon: '🐚', zh: '蜆仔', rarity: 1, color: 0x5a5040, aq: true, from: '2026-12-13', hint: '淺水的沙裡一摸就有' },
  { id: 'aq_bigclam', type: 'clam', icon: '🐚', zh: '大粒蜆', rarity: 2, color: 0x4a4436, aq: true, from: '2026-12-13', hint: '比一般的大一圈，煮湯很鮮' },
  { id: 'aq_hamaguri', type: 'clam', icon: '🐚', zh: '文蛤', rarity: 2, color: 0xd8c8a8, aq: true, from: '2026-12-13', hint: '殼上有咖啡色的花紋' },
  { id: 'aq_goldclam', type: 'clam', icon: '✨', zh: '黃金蜆', rarity: 3, color: 0xf2c14e, aq: true, from: '2026-12-13', hint: '很少見；大家一起摸比較容易遇到' },
  { id: 'aq_rivershrimp', type: 'shrimp', icon: '🦐', zh: '溪蝦', rarity: 1, color: 0x9a9a7a, aq: true, from: '2026-12-13', hint: '小小一隻，透明帶點灰' },
  { id: 'aq_grassshrimp', type: 'shrimp', icon: '🦐', zh: '草蝦', rarity: 2, color: 0x5a6a4a, aq: true, from: '2026-12-13', hint: '身上有一條一條的花紋' },
  { id: 'aq_crayfish', type: 'shrimp', icon: '🦞', zh: '小龍蝦', rarity: 2, color: 0xc8402a, aq: true, from: '2026-12-13', hint: '兩隻大鉗子，紅通通的' },
  { id: 'aq_glassshrimp', type: 'shrimp', icon: '🦐', zh: '玻璃蝦', rarity: 3, color: 0xd8f0ff, aq: true, from: '2026-12-13', hint: '整隻透明，看得到裡面' },
  { id: 'aq_rainbowshrimp', type: 'shrimp', icon: '🌈', zh: '彩虹蝦', rarity: 3, color: 0xff8ab0, aq: true, rare: true, from: '2026-12-13', hint: '非常少見，身上會變顏色' },
  // ---- 🔦 12/11 水中生物第二批：夜間照水（12/25 開，晚上 6 點～早上 6 點）----
  { id: 'aq_rivercrab', type: 'crab', icon: '🦀', zh: '溪蟹', rarity: 1, color: 0x9a5a34, aq: true, from: '2026-12-13', hint: '晚上在岸邊沙地橫著走' },
  { id: 'aq_mittencrab', type: 'crab', icon: '🦀', zh: '毛蟹', rarity: 2, color: 0x6a5a3a, aq: true, from: '2026-12-13', hint: '兩隻鉗子上長了一團毛' },
  { id: 'aq_mooncrab', type: 'crab', icon: '🌙', zh: '月光蟹', rarity: 3, color: 0xa8d8ff, aq: true, from: '2026-12-13', hint: '殼會發出淡淡的藍光；人多比較常出來' },
  { id: 'aq_peachjelly', type: 'jelly', icon: '🪼', zh: '桃花水母', rarity: 1, color: 0xffc8dc, aq: true, from: '2026-12-13', hint: '小小一朵，像飄在水裡的桃花' },
  { id: 'aq_starjelly', type: 'jelly', icon: '🪼', zh: '星點水母', rarity: 2, color: 0xa8e0ff, aq: true, from: '2026-12-13', hint: '身上有一點一點的光' },
  { id: 'aq_aurorajelly', type: 'jelly', icon: '🌌', zh: '極光水母', rarity: 3, color: 0x8affd0, aq: true, rare: true, from: '2026-12-13', hint: '非常少見，會慢慢變換顏色' },
  // ---- 🎣 釣蝦場（1/15；資料在 pondShrimpData.js，這裡只是放進採集籃、圖鑑；加在最後面＝原本的順序不變）----
  ...POND_SHRIMP.map((x) => ({ id: x.id, type: 'pondshrimp', icon: x.icon, zh: x.zh, rarity: x.rarity, color: x.color, aq: true, rare: x.rare, from: '2027-01-08', hint: x.hint, pond: true })),
  ...OCTO.map((x) => ({ id: x.id, type: 'octo', icon: x.icon, zh: x.zh, rarity: x.rarity, color: x.color, aq: true, rare: x.rare, from: OCTO_FROM, hint: x.hint })), // 🐙 1/8 湖中間的章魚壺
  ...SQUID.map((x) => ({ id: x.id, type: 'squid', icon: x.icon, zh: x.zh, rarity: x.rarity, color: x.color, aq: true, rare: x.rare, from: OCTO_FROM, hint: x.hint })), // 🦑 1/8 夜釣
  // 🦪 12/25 潮間帶（tidal.js）
  { id: 'tl_oyster', type: 'oyster', icon: '🦪', zh: '牡蠣', rarity: 1, color: 0xb8b4a8, aq: true, from: '2026-12-25', hint: '退水時用蚵刀撬木樁上的' },
  { id: 'tl_bigoyster', type: 'oyster', icon: '🦪', zh: '大顆牡蠣', rarity: 2, color: 0xd8d4c8, aq: true, from: '2026-12-25', hint: '肥肥的一大顆，炸起來最好吃' },
  { id: 'tl_pearl', type: 'oyster', icon: '🫧', zh: '珍珠', rarity: 3, color: 0xf6f0ff, aq: true, rare: true, from: '2026-12-25', hint: '很少見；撬牡蠣偶爾藏在裡面' },
  { id: 'tl_asari', type: 'tideshell', icon: '🐚', zh: '花蛤', rarity: 1, color: 0x9a8a72, aq: true, from: '2026-12-25', hint: '退水時用耙子挖濕沙上冒泡的小洞' },
  { id: 'tl_razor', type: 'tideshell', icon: '🥢', zh: '竹蟶', rarity: 2, color: 0xc8b48a, aq: true, from: '2026-12-25', hint: '長長的像一截竹子，挖深一點才有' },
  { id: 'tl_razor_big', type: 'tidebig', icon: '🥢', zh: '完整大竹蟶', rarity: 3, color: 0xe0c890, aq: true, from: '2026-12-25', hint: '撒鹽等竹蟶探頭，剛好在正中間拉，才會整支完整拉出來' }, // 🧂 12/18 撒鹽小遊戲拉得剛好（標本用，不能煮）
  { id: 'tl_goldclam', type: 'tideshell', icon: '🌟', zh: '黃金文蛤', rarity: 3, color: 0xf2c14e, aq: true, from: '2026-12-25', hint: '很少見；大家一起挖比較容易遇到' },
  { id: 'tl_hermit', type: 'tiderock', icon: '🐚', zh: '寄居蟹', rarity: 1, color: 0xd88a5a, aq: true, from: '2026-12-25', hint: '退水時翻開右邊的石頭' },
  { id: 'tl_snail', type: 'tiderock', icon: '🐌', zh: '海蝸牛', rarity: 1, color: 0x6a5a4a, aq: true, from: '2026-12-25', hint: '黏在石頭底下，小小一顆' },
  { id: 'tl_mudskipper', type: 'tiderock', icon: '🐟', zh: '彈塗魚', rarity: 2, color: 0x7a6a4a, aq: true, from: '2026-12-25', hint: '眼睛凸凸的，會在泥上跳' },
  { id: 'tl_octopus', type: 'tiderock', icon: '🐙', zh: '石縫小章魚', rarity: 3, color: 0xc85a4a, aq: true, from: '2026-12-25', hint: '很少見；躲在石頭縫裡' },
  // ---- 🔦 2/22 迷霧森林晚上照蟲（lampBugs.js；lamp＝要拿燈照樹幹才找得到，不會在空中飛）----
  { id: 'firefly_larva', type: 'bug', icon: '🐛', zh: '螢火蟲幼蟲', rarity: 1, color: 0x6a5248, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹根，屁股有兩點小綠光' },
  { id: 'baby_stick', type: 'bug', icon: '🌱', zh: '竹節蟲寶寶', rarity: 2, color: 0x8fcf5a, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，綠綠細細的一小根' },
  { id: 'longarm', type: 'bug', icon: '🪲', zh: '長臂金龜', rarity: 3, color: 0x2f8a4e, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，前腳比身體還長' },
  { id: 'atlas_moth', type: 'bug', icon: '🦋', zh: '皇蛾', rarity: 3, color: 0xc4682e, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，翅膀大得像一片落葉' },
  // ---- 🌳 3/15 果樹（fruitTrees.js；tree＝只有搖樹、自己種的樹才有，地上的採集點不會長）----
  { id: 'loquat', type: 'fruit', icon: '🟠', zh: '枇杷', rarity: 2, color: 0xf6a63a, tree: true, from: '2027-03-15', hint: '春天才結果；去迷霧森林搖搖枇杷樹' },
  // ---- 🕷️ 2/22 蜘蛛（作者 12/30；照蟲一起開；規則 spiders.js）----
  { id: 'spi_jump', type: 'bug', icon: '🕷️', zh: '小跳蛛', rarity: 1, color: 0xa8764c, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，毛茸茸的，會歪頭看你' },
  { id: 'spi_dew', type: 'bug', icon: '🕷️', zh: '露珠蜘蛛', rarity: 2, color: 0xa9d8c8, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，網上掛著亮晶晶的水珠' },
  { id: 'spi_star', type: 'bug', icon: '🕷️', zh: '星光蜘蛛', rarity: 3, color: 0x3a4c9c, night: true, lamp: true, from: '2027-02-22', hint: '晚上拿燈照樹幹，網織成一顆星星，很少見' },
];
/** 🗓️ 每月限定的東西（不算進全收集） */
export const isLimited = (x) => !!(x?.month || x?.months);
/** 🌱 這個東西開放了沒（from：台北日期；本機測試 ?open1120=1、OPEN_1120=1） */
export function gatherOpen(x, now = new Date()) {
  if (!x?.from) return true;
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('open1120') === '1') return true;
  } catch {
    /* 伺服器 */
  }
  if (globalThis.process?.env?.OPEN_1120 === '1') return true;
  return tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(now) >= x.from;
}
/** 這個月採得到嗎（每月限定、冬天限定） */
export const inSeason = (x, month) => {
  const ms = month == null ? seasonMonths() : [month]; // 11/27～11/30 也算 12 月（season.js）
  return (!x.month || ms.includes(x.month)) && (!x.months || x.months.some((m) => ms.includes(m)));
};
/** 算進全收集的（不含限定、還沒開放的） */
export const gatherDexItems = () => GATHER_ITEMS.filter((x) => !isLimited(x) && gatherOpen(x) && !x.aq); // 🦐 水中生物另外一本圖鑑（aquatic.js）
/** 台北時間現在是幾月（1～12） */
export function taipeiMonth(now = new Date()) {
  return Number(tzFmt('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric' }).format(now));
}
export const GATHER_BY_ID = Object.fromEntries(GATHER_ITEMS.map((x) => [x.id, x]));
/** 第一次採到：依稀有度送松果；全部收集完再送 */
export const GATHER_FIRST_GAIN = [0, 2, 4, 8];
export const GATHER_DEX_BONUS = 30;
/** 採過幾小時長回來（4～8 小時，每個點不一樣，不會一次全部長好） */
export const GATHER_REGROW_MS = 4 * 3600 * 1000;
export const regrowMs = () => GATHER_REGROW_MS * (1 + Math.random());
/** 捕蟲網的價格（松果） */
export const NET_PRICE = 15;
/** 飛的蟲蟲：繞著自己的點飛多遠、多近可以捕到 */
export const BUG_WANDER = 2.2;
export const BUG_CATCH_R = 1.5;
/** 走到多近會自動採 */
export const GATHER_R = 1.0;
/** 迷霧森林的活動範圍（圓形） */
export const MIST_R = 15;

/** 採集點：繞著森林小徑分布（固定的位置，前後端一樣） */
function makeSpots() {
  const spots = [];
  // 簡單的偽亂數：每次結果一樣
  let seed = 20261104;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const plan = [
    ['mush', 7],
    ['fruit', 7],
    ['flower', 7],
    ['bug', 8],
  ];
  let k = 0;
  for (const [type, n] of plan) {
    for (let i = 0; i < n; i++, k++) {
      // 一圈一圈錯開，避開中央小水池和入口小徑
      const a = (k / 29) * Math.PI * 2 + rnd() * 0.25;
      const r = 4.6 + ((k * 7) % 5) * 1.9 + rnd() * 0.8;
      const x = Math.round(Math.sin(a) * r * 100) / 100;
      const z = Math.round(Math.cos(a) * r * 100) / 100;
      // 入口小徑（z 正方向、x 接近 0）讓開
      const onPath = Math.abs(x) < 1.4 && z > 3;
      spots.push({ type, x: onPath ? x + (x < 0 ? -1.6 : 1.6) : x, z });
    }
  }
  return spots;
}
const POND_MOVE = { '3.7,3.1': [-10.0, 2.4], '6.7,3': [-11.8, 3.3], '2.9,4': [-10.4, 4.4], '7.4,4.1': [-12.9, 2.4] };
/** 湖畔碼頭的岸邊：石頭 7 個、貝殼 7 個（避開中間的碼頭） */
const LAKE_SPOTS = [
  [-8.2, 2.3, 'stone'], [-6.6, 3.2, 'shell'], [-5.0, 2.1, 'stone'], [-3.6, 3.0, 'shell'], [-2.2, 2.2, 'stone'],
  [2.2, 2.3, 'shell'], [3.7, 3.1, 'stone'], [5.2, 2.1, 'shell'], [6.7, 3.0, 'stone'], [8.2, 2.2, 'shell'],
  // 11/07：種類變多，岸邊再加 4 個（只能往後加）
  [-7.4, 4.0, 'shell'], [-2.9, 4.1, 'stone'], [2.9, 4.0, 'shell'], [7.4, 4.1, 'stone'],
].map(([x, z, type]) => ({ type, x, z, room: 'lake_dock', ...(POND_MOVE[`${x},${z}`] ? { mv: POND_MOVE[`${x},${z}`] } : {}) }));
/** 🦐 12/19 蝦池變大：1/8 蝦池開了以後，原本在池子、座位那一塊的 4 個採集點搬到左邊新的海岸（編號不變，只是換位置） */
export const SPOT_OPEN = { pond: () => false }; // 前端、伺服器各自接上 shrimpOpen（避免互相 import 繞圈）
export const spotXZ = (sp) => (sp.mv && SPOT_OPEN.pond() ? { x: sp.mv[0], z: sp.mv[1] } : { x: sp.x, z: sp.z });
/** 所有採集點：前面是迷霧森林，後面是湖邊（room 標示在哪裡） */
/** 🐚 12/11 摸蜆仔：湖畔水邊（站在岸上 z 1.6 伸手摸得到；避開中間的碼頭）。只能往後加 */
const CLAM_SPOTS = [[-8.6, 1.35], [-6.0, 1.3], [-3.4, 1.35], [-1.6, 1.3], [1.6, 1.3], [3.4, 1.35], [6.0, 1.3], [8.6, 1.35], [-11.2, 1.3], [-13.3, 1.35], [11.2, 1.3], [13.3, 1.35]].map( // 🏖️ 12/18 海岸線變長：兩邊各多 2 個（加在最後，編號不變）
  ([x, z]) => ({ type: 'clam', x, z, room: 'lake_dock' }));
export const GATHER_SPOTS = [...makeSpots().map((s) => ({ ...s, room: 'mist_forest' })), ...LAKE_SPOTS, ...CLAM_SPOTS];

/** ✨ 營火寶藏時間（台北時間 20:00～22:00） */
export const TREASURE_FROM = 20;
export const TREASURE_TO = 22;
export const TREASURE_MAX = 3; // 同時最多藏幾個
export function taipeiHour(now = new Date()) {
  return Number(tzFmt('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hourCycle: 'h23' }).format(now));
}
export const treasureTime = (now = new Date()) => {
  const h = taipeiHour(now);
  return h >= TREASURE_FROM && h < TREASURE_TO;
};

/** 台北時間是不是晚上（18:00～隔天 6:00） */
export function isNight(now = new Date()) {
  const h = Number(tzFmt('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hourCycle: 'h23' }).format(now));
  return h >= 18 || h < 6;
}

/** 在某一型的採集點採到什麼（依稀有度抽：★★★ 很難遇到；白天、晚上的種類不一樣） */
/** boost：📅 今天特別多的採集物 id（dailySpecial.js），比較容易採到 */
export function gatherItemAt(type, night, rand = Math.random, month = undefined, boost = null) {
  const pool = GATHER_ITEMS.filter((x) => x.type === type && !x.lamp && !x.tree && (night ? !x.day : !x.night) && inSeason(x, month) && gatherOpen(x));
  const weight = (x) => (x.id === boost ? Math.max([0, 14, 3, 0.5][x.rarity] * 4, 8) : [0, 14, 3, 0.5][x.rarity]);
  const total = pool.reduce((a, x) => a + weight(x), 0);
  let r = rand() * total;
  for (const x of pool) {
    r -= weight(x);
    if (r <= 0) return x;
  }
  return pool[pool.length - 1];
}
