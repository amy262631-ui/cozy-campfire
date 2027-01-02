/**
 * 造型收集（前端、伺服器共用；只放資料，3D 模型在 src/player/outfit3d.js）。
 *
 *   id     代號（存檔用，不能改）
 *   slot   部位：head 頭、back 背、neck 脖子、hair 頭髮（可以同時穿戴）
 *   kind   3D 形狀（見 outfit3d.js）
 *   c1/c2  主色、副色
 *   glow   會微微發光
 *   src    拿到的方式：daily 每日造型（朋友點分享連結進來玩 1 分鐘才送）、weekly 每週限定（朋友透過連結來玩）、date 營火之約限定、eco 垃圾圖鑑收集完、sponsor 贊助限定假髮
 *
 * ⚠️ 只能往後加，不能刪、不能改順序：線上同步用「第幾個」當代號。
 * 小黃花、四葉草是作者專屬（贊助回饋），不在這裡，也不當獎勵。
 */
export const OUTFIT_SLOTS = [
  { id: 'head', icon: '👒', zh: '頭' },
  { id: 'back', icon: '🎒', zh: '背' },
  { id: 'neck', icon: '🧣', zh: '脖子' },
  { id: 'hair', icon: '💇', zh: '頭髮' }, // 💇 贊助限定假髮（可以跟帽子一起戴）
  { id: 'clip', icon: '📎', zh: '髮夾' }, // 📎 月票本月髮夾（12 月起；每種頭髮、帽子都能一起戴）
  { id: 'face', icon: '😊', zh: '臉部造型' }, // 💄 任務本集章送的臉部造型（作者 11/22；畫在臉上，什麼都能一起戴）
  { id: 'coat', icon: '🦺', zh: '衣服' }, // 🦺 釣客造型（作者 11/29）：背心、救生衣，穿在身上
  { id: 'feet', icon: '🥾', zh: '鞋子' }, // 🥾 釣客造型（作者 11/29）：膠鞋
  { id: 'apron', icon: '🍳', zh: '圍裙' }, // 🍳 2027/1 廚師套裝（作者 12/15）：穿在衣服外面
  { id: 'hand', icon: '✋', zh: '手拿' }, // ✋ 12/18 作者：手上拿的（醫生提包、之後魔法少女的魔杖）；一定加在最後（線上同步照順序）
];

/** 🎨 12/18 換色：每套的顏色（[主色, 配色]）＋顏色名字 */
const HEART_COLS = [[0x7fb2f0, 0xe3f0ff, 0x3f86e0], [0xf28fb4, 0xffe6ef, 0xd94f84], [0xf9cf6a, 0xfff4d2, 0xe99a1e], [0xb3a6f0, 0xefecff, 0x7a6ae0]]; // 💖 天空藍、草莓粉、檸檬黃、薰衣草紫
const HEART_CZH = ['天空藍', '草莓粉', '檸檬黃', '薰衣草紫'];
const FIRE_COLS = [[0xff8a3c, 0xffd25a], [0x4a9af5, 0xbfe4ff], [0x9a5af0, 0xe0c8ff], [0xf56a9a, 0xffd0e0], [0xf2b43a, 0xfff0b0]];
const FIRE_CZH = ['橘火', '藍火', '紫火', '粉火', '金火'];
const FLOWER_COLS = [[0xf7b6cf, 0xffffff], [0xfffaf4, 0xffffff], [0xffe27a, 0xffffff], [0xc9a8f0, 0xffffff], [0xa8cff5, 0xffffff]];
const FLOWER_CZH = ['粉', '白', '黃', '紫', '藍'];
const STAR_COLS = [[0x2c3168, 0xffe9a0], [0x5a3a8a, 0xffe9a0], [0x1e1e26, 0xffe9a0], [0x1f4a3a, 0xffe9a0], [0x6a1f30, 0xffe9a0]];
const STAR_CZH = ['深藍', '紫', '黑', '深綠', '酒紅'];
const MAID_COLS = [[0x2f3a5c, 0xffffff], [0x2a2626, 0xffffff], [0x7a1f30, 0xffffff], [0xe88aa8, 0xffffff]];
const MAID_CZH = ['深藍', '黑', '酒紅', '粉紅'];

export const OUTFITS = [
  // ---- 每日造型（30 款，固定輪替，約一個月一輪） ----
  { id: 'beanie_red', slot: 'head', kind: 'beanie', c1: 0xc9483c, c2: 0xfff3e2, icon: '🧶', zh: '紅色毛線帽', src: 'daily' },
  { id: 'scarf_mustard', slot: 'neck', kind: 'scarf', c1: 0xe0a83a, c2: 0xb57d22, icon: '🧣', zh: '芥末黃圍巾', src: 'daily' },
  { id: 'pack_canvas', slot: 'back', kind: 'backpack', c1: 0xc8a477, c2: 0x7a5534, icon: '🎒', zh: '帆布小背包', src: 'daily' },
  { id: 'straw_hat', slot: 'head', kind: 'straw', c1: 0xe8c77e, c2: 0xc9483c, icon: '👒', zh: '小草帽', src: 'daily' },
  { id: 'bow_red', slot: 'neck', kind: 'bowtie', c1: 0xd2453c, c2: 0xa8322a, icon: '🎀', zh: '紅色小領結', src: 'daily' },
  { id: 'bedroll', slot: 'back', kind: 'bedroll', c1: 0x5f8a5a, c2: 0x7a5534, icon: '🛌', zh: '露營睡袋捲', src: 'daily' },
  { id: 'beret_navy', slot: 'head', kind: 'beret', c1: 0x34466e, c2: 0x34466e, icon: '🎨', zh: '深藍貝雷帽', src: 'daily' },
  { id: 'beads_pastel', slot: 'neck', kind: 'beads', c1: 0xffc9d6, c2: 0xbfe3ff, icon: '📿', zh: '粉彩珠珠項鍊', src: 'daily' },
  { id: 'pack_mint', slot: 'back', kind: 'backpack', c1: 0x9ed8c2, c2: 0xfff3e2, icon: '🎒', zh: '薄荷綠背包', src: 'daily' },
  { id: 'mush_cap', slot: 'head', kind: 'mushroom', c1: 0xd2453c, c2: 0xfff6ea, icon: '🍄', zh: '紅蘑菇帽', src: 'daily' },
  { id: 'bandana_blue', slot: 'neck', kind: 'bandana', c1: 0x4a74b5, c2: 0xffffff, icon: '🔷', zh: '藍色小領巾', src: 'daily' },
  { id: 'leaf_cape', slot: 'back', kind: 'cape', c1: 0x6aa35a, c2: 0x3f7a3a, icon: '🍃', zh: '葉子披風', src: 'daily' },
  { id: 'acorn_cap', slot: 'head', kind: 'acorn', c1: 0x8a5a32, c2: 0x5e3c20, icon: '🌰', zh: '橡實帽', src: 'daily' },
  { id: 'bell_collar', slot: 'neck', kind: 'bell', c1: 0xd2453c, c2: 0xf2c14e, icon: '🔔', zh: '鈴鐺項圈', src: 'daily' },
  { id: 'butterfly', slot: 'back', kind: 'wings', c1: 0xffb46b, c2: 0x6a3f22, icon: '🦋', zh: '橘色蝴蝶翅膀', src: 'daily' },
  { id: 'cap_green', slot: 'head', kind: 'cap', c1: 0x5f8a5a, c2: 0xfff3e2, icon: '🧢', zh: '森林綠鴨舌帽', src: 'daily' },
  { id: 'scarf_stripe', slot: 'neck', kind: 'scarf', c1: 0xf3c9d2, c2: 0xffffff, stripe: true, icon: '🧣', zh: '粉白條紋圍巾', src: 'daily' },
  { id: 'lantern_pack', slot: 'back', kind: 'lanternpack', c1: 0x8a6a4a, c2: 0xffc56a, glow: true, icon: '🏮', zh: '小燈籠背架', src: 'daily' },
  { id: 'earmuffs', slot: 'head', kind: 'earmuff', c1: 0xfff3e2, c2: 0xc9a0dc, icon: '🎧', zh: '毛毛耳罩', src: 'daily' },
  { id: 'acorn_pendant', slot: 'neck', kind: 'pendant', c1: 0x8a5a32, c2: 0x3a2a1a, icon: '🌰', zh: '橡實小墜子', src: 'daily' },
  { id: 'pack_berry', slot: 'back', kind: 'backpack', c1: 0xb5466a, c2: 0xffd6e2, icon: '🎒', zh: '莓果色背包', src: 'daily' },
  { id: 'beanie_mint', slot: 'head', kind: 'beanie', c1: 0x9ed8c2, c2: 0xffffff, icon: '🧶', zh: '薄荷毛線帽', src: 'daily' },
  { id: 'bow_dots', slot: 'neck', kind: 'bowtie', dots: true, c1: 0x34466e, c2: 0xfff3e2, icon: '🎀', zh: '深藍點點領結', src: 'daily' },
  { id: 'shell_pack', slot: 'back', kind: 'shell', c1: 0xe8b67c, c2: 0x9a5f36, icon: '🐌', zh: '蝸牛殼背包', src: 'daily' },
  { id: 'flower_crown', slot: 'head', kind: 'crown', c1: 0xf3a6c0, c2: 0x6aa35a, icon: '💐', zh: '粉紅花圈', src: 'daily' },
  { id: 'scarf_plaid', slot: 'neck', kind: 'scarf', c1: 0xb0443a, c2: 0x2f4a34, plaid: true, icon: '🧣', zh: '格紋毛圍巾', src: 'daily' },
  { id: 'bedroll_red', slot: 'back', kind: 'bedroll', plaid: true, c1: 0xc9483c, c2: 0x5e3c20, icon: '🛌', zh: '紅格子睡袋', src: 'daily' },
  { id: 'beret_rose', slot: 'head', kind: 'beret', c1: 0xe58a9a, c2: 0xe58a9a, icon: '🎨', zh: '玫瑰貝雷帽', src: 'daily' },
  { id: 'bandana_red', slot: 'neck', kind: 'bandana', c1: 0xc9483c, c2: 0xffffff, icon: '🔺', zh: '紅色小領巾', src: 'daily' },
  { id: 'wings_blue', slot: 'back', kind: 'wings', c1: 0x8ec5f2, c2: 0x34466e, icon: '🦋', zh: '天藍蝴蝶翅膀', src: 'daily' },

  // ---- 每週限定（朋友真的透過你的連結來玩才拿得到；每週換一款） ----
  { id: 'wk_moth', slot: 'back', kind: 'wings', c1: 0xe9f0ff, c2: 0x9db4ff, glow: true, icon: '🌙', zh: '月光蛾翅膀', src: 'weekly' },
  { id: 'wk_pumpkin', slot: 'head', kind: 'witch', c1: 0xe0782a, c2: 0x3a2a1a, icon: '🎃', zh: '南瓜小巫帽', src: 'weekly' },
  { id: 'wk_firefly', slot: 'neck', kind: 'jar', c1: 0xd8f0ff, c2: 0xd8ff7a, glow: true, icon: '✨', zh: '螢火蟲小瓶項鍊', src: 'weekly' },
  { id: 'wk_pinecone', slot: 'back', kind: 'pinepack', c1: 0xf0a03c, c2: 0xb5542a, icon: '🌰', zh: '橡實背包', src: 'weekly' },
  { id: 'wk_star_scarf', slot: 'neck', kind: 'scarf', c1: 0x2a3560, c2: 0xffe08a, stripe: true, icon: '⭐', zh: '星夜圍巾', src: 'weekly' },
  { id: 'wk_forest_crown', slot: 'head', kind: 'crown', c1: 0xffd56a, c2: 0x3f7a3a, icon: '🌿', zh: '森林花冠', src: 'weekly' },
  { id: 'wk_cloud_pack', slot: 'back', kind: 'cloud', c1: 0xffffff, c2: 0xdbe8ff, icon: '☁️', zh: '雲朵背包', src: 'weekly' },
  { id: 'wk_snow_hat', slot: 'head', kind: 'beanie', deco: 'snow', c1: 0xe9f0ff, c2: 0x8ec5f2, icon: '❄️', zh: '雪花毛線帽', src: 'weekly' },

  // ---- 營火之約限定（朋友在 9:30 營火時間透過你的連結進來，兩個人都拿到） ----
  { id: 'dt_ember_scarf', slot: 'neck', kind: 'scarf', c1: 0xf08a3c, c2: 0xffd06a, glow: true, icon: '🔥', zh: '營火圍巾', src: 'date' },
  { id: 'dt_marsh_hat', slot: 'head', kind: 'marsh', c1: 0xfff6ea, c2: 0xe0a060, icon: '🍡', zh: '烤棉花糖帽', src: 'date' },
  { id: 'dt_meteor_pack', slot: 'back', kind: 'lanternpack', c1: 0x34466e, c2: 0xbfe0ff, glow: true, icon: '🌠', zh: '流星燈背架', src: 'date' },

  // ---- ♻️ 垃圾圖鑑全部收集完 ----
  { id: 'eco_bandana', slot: 'neck', kind: 'bandana', c1: 0x5fae4a, c2: 0xffffff, icon: '♻️', zh: '淨灘小隊領巾', src: 'eco' },

  // ---- 💇 贊助限定假髮：每個月一款女生、一款男生（誰都可以挑），那個月贊助 NT$100 以上二選一（month＝哪個月的） ----
  { id: 'wig_curly', slot: 'hair', kind: 'hair', hair: 'cloudcurl', sex: 'f', c1: 0xc68a5a, c2: 0xf3a6c0, icon: '☁️', zh: 'QQ 雲朵捲', src: 'sponsor', month: '2026-11' },
  { id: 'wig_twin', slot: 'hair', kind: 'hair', hair: 'twin', sex: 'f', c1: 0xf2cf6b, c2: 0xd2453c, icon: '🎀', zh: '聖誕雙馬尾', src: 'sponsor', month: '2026-12' },
  { id: 'wig_bun', slot: 'hair', kind: 'hair', paint: 2, hair: 'bun', sex: 'f', c1: 0x9a6a4a, c2: 0xd2453c, icon: '🍡', zh: '新年包包頭', src: 'sponsor', month: '2027-01' }, // 作者 12/6：髮色淡一點（奶茶棕）
  { id: 'wig_wavy', slot: 'hair', kind: 'hair', paint: 2, hair: 'wavy', sex: 'f', c1: 0xe58a9a, c2: 0xfff3e2, icon: '🌊', zh: '波浪長髮', src: 'sponsor', month: '2027-02' },
  { id: 'wig_bob', slot: 'hair', kind: 'hair', paint: 2, hair: 'bob', sex: 'f', c1: 0x8a5634, c2: 0xf2c14e, icon: '💇', zh: '齊瀏海妹妹頭', src: 'sponsor', month: '2027-03' },
  { id: 'wig_pony', slot: 'hair', kind: 'hair', paint: 2, hair: 'pony', sex: 'f', c1: 0xa58ad8, c2: 0xffe08a, icon: '🎐', zh: '高馬尾', src: 'sponsor', month: '2027-04' },
  { id: 'wig_cloudshort', slot: 'hair', kind: 'hair', hair: 'cloudshort', sex: 'm', c1: 0x8a5a3a, c2: 0x8a5a3a, icon: '⛅', zh: '雲朵微捲短髮', src: 'sponsor', month: '2026-11' },
  { id: 'wig_spiky', slot: 'hair', kind: 'hair', hair: 'spiky', sex: 'm', c1: 0xe0a050, c2: 0xe0a050, icon: '⚡', zh: '軟軟刺刺頭', src: 'sponsor', month: '2026-12' },
  { id: 'wig_manbun', slot: 'hair', kind: 'hair', paint: 1, hair: 'idol', sex: 'm', c1: 0xc99446, c2: 0x9c6a2c, icon: '✨', zh: '韓系蓬鬆旁分', src: 'sponsor', month: '2027-01' }, // 作者 12/6：小揪揪看起來只是短髮 → 改照片的金髮韓系頭（id 不改）
  { id: 'wig_quiff', slot: 'hair', kind: 'hair', paint: 1, hair: 'comma', sex: 'm', c1: 0x6b4530, c2: 0x6b4530, icon: '🤎', zh: '逗號瀏海', src: 'sponsor', month: '2027-02' },
  { id: 'wig_bowl', slot: 'hair', kind: 'hair', paint: 2, hair: 'scholar', sex: 'm', c1: 0x2e2a33, c2: 0x4f9b82, icon: '🎋', zh: '書生高束髮', src: 'sponsor', month: '2027-03' },
  { id: 'wig_wolf', slot: 'hair', kind: 'hair', paint: 1, hair: 'wolf', sex: 'm', c1: 0x8d8696, c2: 0x8d8696, icon: '🐺', zh: '狼尾短髮', src: 'sponsor', month: '2027-06' },
  { id: 'wig_fluffy', slot: 'hair', kind: 'hair', paint: 1, hair: 'layer', sex: 'm', c1: 0x54382a, c2: 0x54382a, icon: '🍂', zh: '蓬鬆層次短髮', src: 'sponsor', month: '2027-04' },
  { id: 'wig_braids', slot: 'hair', kind: 'hair', paint: 2, hair: 'braids', sex: 'f', c1: 0x6a4030, c2: 0xd2453c, icon: '🧶', zh: '麻花雙辮', src: 'sponsor', month: '2027-05' },
  // ---- 🎄 聖誕限定（12/1～1/6，src: 'xmas'；怎麼拿還在跟作者討論） ----
  { id: 'xmas_santa', slot: 'head', kind: 'santa', c1: 0xd2392f, c2: 0xfffaf2, icon: '🎅', zh: '聖誕帽', src: 'xmas' },
  { id: 'xmas_antlers', slot: 'head', kind: 'antlers', c1: 0x8a5a3a, c2: 0xd2392f, icon: '🦌', zh: '馴鹿角＋紅鼻子', src: 'xmas' }, // 作者 11/12：不要髮箍，耳朵直接變成鹿角、鼻子變紅
  { id: 'xmas_scarf', slot: 'neck', kind: 'scarf', c1: 0xd2392f, c2: 0xd2392f, snowman: true, icon: '🧣', zh: '紅色小雪人圍巾', src: 'xmas' }, // 作者 11/12：改成跟綠色那條一樣，只是紅色
  { id: 'xmas_scarf2', slot: 'neck', kind: 'scarf', c1: 0x2f7a45, c2: 0x2f7a45, snowman: true, icon: '⛄', zh: '綠色小雪人圍巾', src: 'xmas' }, // 作者 11/12：綠色也不錯，配小雪人
  // 🔥 11/16 營火之約補 3 款（作者：3 款變 6 款），照順序在原本 3 款之後送
  { id: 'dt_star_cape', slot: 'back', kind: 'cape', c1: 0x2a3266, c2: 0xffe28a, deco: 'stars', icon: '🌌', zh: '星夜斗篷', src: 'date', from: '2026-11-19' },
  { id: 'dt_ember_beanie', slot: 'head', kind: 'beanie', c1: 0xf08a3c, c2: 0xfff3e2, deco: 'flame', icon: '🧡', zh: '營火毛線帽', src: 'date', from: '2026-11-19' },
  { id: 'dt_firefly_wings', slot: 'back', kind: 'wings', c1: 0xe8ffb0, c2: 0x9ad070, glow: true, deco: 'firefly', icon: '✨', zh: '螢火蟲翅膀', src: 'date', from: '2026-11-19' },
  // ---- 🍳 自由料理鍋：煮失敗（黑暗料理）10 次（作者 11/19）----
  { id: 'sooty', slot: 'hair', kind: 'sooty', c1: 0x2a2018, c2: 0x1a1410, icon: '😵', zh: '灰頭土臉', src: 'cook', from: '2026-11-19' },
  // ---- 📎 月票本月髮夾（作者 11/20）：有月票的人在小舖「🎫 月票」用松果買（50），當月才賣；模型在 src/player/clip3d.js ----
  { id: 'clip_snow', slot: 'clip', kind: 'clip', clip: 'snow', icon: '❄️', zh: '雪花髮夾', src: 'pass', month: '2026-12' },
  { id: 'clip_deer', slot: 'clip', kind: 'clip', clip: 'deer', icon: '🦌', zh: '羊毛氈小麋鹿夾', src: 'pass', month: '2026-12' },
  { id: 'clip_flower', slot: 'clip', kind: 'clip', clip: 'flower', icon: '🌸', zh: '花朵髮夾', src: 'pass', month: '2026-12' },
  // 📎 2027/1 月票髮夾（作者 12/6 定案；模型在 player/clipJan.js；price＝這款自己的價錢）
  { id: 'clip_tassel', c1: 0xd2302f, c2: 0xf2c14e, slot: 'clip', kind: 'clip', clip: 'tassel', colors: [[0xd2302f, 0xf2c14e], [0xf08aaa, 0xfff3ee], [0x3a6fd8, 0xd8e0ea]], czh: ['紅金', '粉白', '藍銀'], icon: '🎀', zh: '雙色流蘇飄帶髮夾', src: 'pass', month: '2027-01', price: 150 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  // 作者 12/6：飄帶、和風髮飾多出幾種顏色（id 只能往後加）
  { id: 'clip_tassel_pink', gone: true, mergeTo: ['clip_tassel', 1], slot: 'clip', kind: 'clip', clip: 'tassel', c1: 0xf08aaa, c2: 0xfff3ee, icon: '🎀', zh: '雙色流蘇飄帶髮夾（粉白）', src: 'pass', month: '2027-01', price: 80 },
  { id: 'clip_tassel_blue', gone: true, mergeTo: ['clip_tassel', 2], slot: 'clip', kind: 'clip', clip: 'tassel', c1: 0x3a6fd8, c2: 0xd8e0ea, icon: '🎀', zh: '雙色流蘇飄帶髮夾（藍銀）', src: 'pass', month: '2027-01', price: 80 },
  { id: 'clip_curler', slot: 'clip', kind: 'clip', clip: 'curler', icon: '🌀', zh: '韓系空氣瀏海髮捲', src: 'pass', month: '2027-01', price: 60 },
  { id: 'clip_kimono', c1: 0xe02838, c2: 0xc8202a, slot: 'clip', kind: 'clip', clip: 'kimono', colors: [[0xe02838, 0xc8202a], [0xf6a7c1, 0xe0587e], [0xfaf4f0, 0x6a3a9a]], czh: ['紅', '櫻粉', '白花藤紫'], icon: '🌺', zh: '成人式華麗和風髮飾', src: 'pass', month: '2027-01', price: 180 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'clip_kimono_sakura', gone: true, mergeTo: ['clip_kimono', 1], slot: 'clip', kind: 'clip', clip: 'kimono', c1: 0xf6a7c1, c2: 0xe0587e, icon: '🌸', zh: '成人式華麗和風髮飾（櫻粉）', src: 'pass', month: '2027-01', price: 100 },
  { id: 'clip_kimono_fuji', gone: true, mergeTo: ['clip_kimono', 2], slot: 'clip', kind: 'clip', clip: 'kimono', c1: 0xfaf4f0, c2: 0x6a3a9a, icon: '🤍', zh: '成人式華麗和風髮飾（白花藤紫）', src: 'pass', month: '2027-01', price: 100 },
  // 🖤 5 月男生假髮（作者 11/21 參考圖：韓系中分）
  { id: 'wig_curtain', slot: 'hair', kind: 'hair', paint: 1, hair: 'curtain', sex: 'm', c1: 0x23202a, c2: 0x23202a, icon: '🖤', zh: '韓系中分瀏海', src: 'sponsor', month: '2027-05' },
  // 🔥 營火翅膀（作者 11/21：營火之約第 7 款）
  { id: 'dt_ember_wings', slot: 'back', kind: 'wings', c1: 0xf08a3c, c2: 0xffb04a, glow: true, deco: 'ember', icon: '🔥', zh: '營火翅膀', src: 'date' },
  // 😊 臉部造型 6 款（作者 11/22：任務本每月集滿 20 個章送 1 款，照順序；quests.js MAKEUP_ORDER）
  { id: 'mk_pink', slot: 'face', kind: 'makeup', icon: '🌸', zh: '粉嫩腮紅', src: 'quest' },
  { id: 'mk_peach', slot: 'face', kind: 'makeup', icon: '🍑', zh: '蜜桃腮紅', src: 'quest' },
  { id: 'mk_freckle', slot: 'face', kind: 'makeup', icon: '🫘', zh: '小雀斑', src: 'quest' },
  { id: 'mk_star', slot: 'face', kind: 'makeup', icon: '⭐', zh: '星星貼紙', src: 'quest' },
  { id: 'mk_heart', slot: 'face', kind: 'makeup', icon: '💗', zh: '愛心貼紙', src: 'quest' },
  { id: 'mk_shimmer', slot: 'face', kind: 'makeup', icon: '✨', zh: '閃閃眼影', src: 'quest' },
  // 🎣 釣客造型（作者 11/29：給愛釣魚、松果很多的玩家；小舖「🎣 釣具」用松果買）
  { id: 'fish_hat', slot: 'head', kind: 'bucket', c1: 0xc8b48a, c2: 0x6a5a3a, icon: '👒', zh: '漁夫帽', src: 'fish', price: 200 },
  { id: 'fish_vest', slot: 'coat', kind: 'vest', c1: 0x7d8c5c, c2: 0x55623e, icon: '🦺', zh: '釣魚背心', src: 'fish', price: 300 },
  { id: 'vest_berry', slot: 'coat', kind: 'vest', deco: 'berry', c1: 0xf6a5b8, c2: 0xffffff, icon: '🍓', zh: '草莓點點背心', src: 'fish', price: 350 }, // 作者 11/29：可愛風背心
  { id: 'vest_bear', slot: 'coat', kind: 'vest', deco: 'bear', c1: 0xf6ecdc, c2: 0xffffff, icon: '🧸', zh: '小熊毛絨背心', src: 'fish', price: 400 },
  { id: 'vest_flower', slot: 'coat', kind: 'vest', deco: 'flower', c1: 0xb8e2cf, c2: 0x9ccfb8, icon: '🌼', zh: '小雛菊針織背心', src: 'fish', price: 350 },
  { id: 'vest_plaid', slot: 'coat', kind: 'vest', deco: 'plaid', gent: 1, c1: 0x8a6a48, c2: 0x5a4028, icon: '🎩', zh: '格紋紳士背心', src: 'fish', price: 500 }, // 作者 11/29：紳士一點的背心
  { id: 'vest_black', slot: 'coat', kind: 'vest', deco: 'pin', gent: 1, c1: 0x2a2a30, c2: 0x55555e, btn: 0xd8dce4, icon: '🖤', zh: '黑色西裝背心', src: 'fish', price: 500 },
  { id: 'vest_wine', slot: 'coat', kind: 'vest', deco: 'velvet', gent: 1, c1: 0x7a1f30, c2: 0x4a1220, icon: '🍷', zh: '酒紅絨面背心', src: 'fish', price: 600 },
  { id: 'life_vest', slot: 'coat', kind: 'lifejacket', c1: 0xf47a2a, c2: 0xf2f2ee, icon: '🛟', zh: '救生衣', src: 'fish', price: 400 },
  { id: 'rain_boots', slot: 'feet', kind: 'boots', c1: 0xf2c632, c2: 0x3a3632, icon: '🥾', zh: '黃色膠鞋', src: 'fish', price: 250 },
  { id: 'fish_creel', slot: 'back', kind: 'creel', c1: 0xc99a5a, c2: 0x8a6234, icon: '🧺', zh: '竹編魚簍', src: 'fish', price: 350 },
  // 👟 作者 11/29：鞋子多幾款（跟釣客造型一起 12/4 上）
  { id: 'shoe_canvas', slot: 'feet', kind: 'boots', st: 'sneaker', c1: 0xe0524a, c2: 0xf6f3ec, icon: '👟', zh: '紅色帆布鞋', src: 'fish', price: 150 },
  { id: 'shoe_hike', slot: 'feet', kind: 'boots', st: 'hike', c1: 0x8a5a34, c2: 0x2e2a26, lace: 0xf2a33a, icon: '🥾', zh: '登山靴', src: 'fish', price: 250 },
  { id: 'shoe_snow', slot: 'feet', kind: 'boots', st: 'snow', c1: 0xd9c2a0, c2: 0xfaf6ee, icon: '❄️', zh: '毛毛雪靴', src: 'fish', price: 250 },
  { id: 'shoe_loafer', slot: 'feet', kind: 'boots', st: 'loafer', c1: 0x2a2224, c2: 0x15110f, btn: 0xe8c25a, icon: '👞', zh: '紳士小皮鞋', src: 'fish', price: 300 },
  { id: 'shoe_frog', slot: 'feet', kind: 'boots', st: 'frog', c1: 0x7ccf5a, c2: 0x3f7a2e, icon: '🐸', zh: '青蛙雨鞋', src: 'fish', price: 250 },
  // 🎅 作者 11/30：聖誕期間遇到聖誕老人雪橇——第一次送鬍子（臉部造型格）、第二次送聖誕老人外套（衣服格）
  { id: 'santa_beard', slot: 'face', kind: 'beard', c1: 0xfaf7f0, icon: '🧔', zh: '聖誕老人白鬍子', src: 'sleigh' },
  { id: 'santa_coat', slot: 'coat', kind: 'vest', gent: true, deco: 'santa', c1: 0xc8302a, c2: 0xfaf7f0, icon: '🧥', zh: '聖誕老人外套', src: 'sleigh' },
  // 🧧 作者 12/1：撒松果累積滿 1000 顆送永久（撒完 1 小時也會暫時戴著）；作者給參考圖改成一般的卡通金皇冠（id 不改）
  { id: 'gold_pine_crown', slot: 'head', kind: 'pinecrown', c1: 0xffc83a, c2: 0xc08a24, glow: true, icon: '👑', zh: '金冠', src: 'redpack' },
  // 👓 作者 12/2「臉部造型都是女孩的」：任務本集章穿插眼鏡、中性一點的（畫在臉上，跟臉部造型同一格）
  { id: 'gl_round', slot: 'face', kind: 'makeup', icon: '🤓', zh: '圓框眼鏡', src: 'quest' },
  { id: 'mk_bandaid', slot: 'face', kind: 'makeup', icon: '🩹', zh: 'OK 繃', src: 'quest' },
  { id: 'gl_sun', slot: 'face', kind: 'makeup', icon: '🕶️', zh: '酷酷墨鏡', src: 'quest' },
  { id: 'mk_mustache', slot: 'face', kind: 'makeup', icon: '🥸', zh: '八字小鬍子', src: 'quest' },
  { id: 'gl_star', slot: 'face', kind: 'makeup', icon: '⭐', zh: '星星眼鏡', src: 'quest' },
  { id: 'mk_mole', slot: 'face', kind: 'makeup', icon: '🖤', zh: '淚痣', src: 'quest' },
  // 🏆 每週最大魚第 1 名（作者 12/2）：金牌髮夾，拿到就永久是你的
  { id: 'clip_wk', slot: 'clip', kind: 'clip', clip: 'medal', icon: '🏅', zh: '週冠軍金牌', src: 'week' },
  // 🌱 新手 7 天禮（作者 12/2；newbie.js）
  { id: 'nb_bandana', slot: 'neck', kind: 'bandana', c1: 0x6ab86a, c2: 0xf4ffe8, icon: '🌱', zh: '新芽領巾', src: 'newbie' },
  { id: 'nb_beanie', slot: 'head', kind: 'beanie', c1: 0x7cc47a, c2: 0xe8ffd8, icon: '🌱', zh: '新芽毛線帽', src: 'newbie' },
  // 🎆 2027 跨年（作者 12/6；newYear.js）：心願大樹下免費領，模型在 outfitNY.js
  { id: 'ny_2027', slot: 'head', kind: 'ny2027', c1: 0xe8cf9a, c2: 0xffd24a, icon: '🎆', zh: '2027 立體彈簧髮箍', src: 'ny' },
  // 🦁 2027/1 新年：連續上線每滿 3 天送 1 款（1/1～2/20，跟聖誕一樣；作者規劃、12/11 做；模型在 outfitCNY.js）⚠️ 只能加在最後（線上同步代號照順序）
  { id: 'cny_lion', slot: 'head', kind: 'liondance', c1: 0xd8302a, c2: 0xf2c14e, icon: '🦁', zh: '小舞獅頭套', src: 'cny' },
  { id: 'cny_scarf', slot: 'neck', kind: 'scarf', koi: true, stripe: true, c1: 0xfffaf2, c2: 0xf2702a, icon: '🧣', zh: '紅包錦鯉圍巾', src: 'cny' }, // 作者 12/11：紅色太像聖誕 → 白底橘條紋（錦鯉的顏色）
  { id: 'cny_lantern', slot: 'clip', kind: 'clip', clip: 'lantern', icon: '🏮', zh: '迷你燈籠髮夾', src: 'cny' },
  { id: 'cny_tang', slot: 'coat', kind: 'vest', deco: 'tang', c1: 0xc8302a, c2: 0xe8b84a, icon: '👘', zh: '賀年唐裝小外套', src: 'cny' },
  // 👘 2027/1 月票和風外套（作者 12/14：搭配和風髮飾、三色分開賣、和服不要袖子；男生款羽織也有三色；模型在 player/outfitJan.js）
  { id: 'kimono_red', slot: 'coat', kind: 'vest', gent: true, deco: 'kimono', c1: 0xc8302a, c2: 0xf2c14e, colors: [[0xc8302a, 0xf2c14e], [0xf6a7c1, 0xe0587e], [0xfaf4f0, 0x6a3a9a]], czh: ['紅金', '櫻粉', '白藤紫'], icon: '👘', zh: '和服小外套', src: 'pass', month: '2027-01', price: 300 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'kimono_sakura', gone: true, mergeTo: ['kimono_red', 1], slot: 'coat', kind: 'vest', gent: true, deco: 'kimono', c1: 0xf6a7c1, c2: 0xe0587e, icon: '🌸', zh: '和服小外套（櫻粉）', src: 'pass', month: '2027-01', price: 300 },
  { id: 'kimono_fuji', gone: true, mergeTo: ['kimono_red', 2], slot: 'coat', kind: 'vest', gent: true, deco: 'kimono', c1: 0xfaf4f0, c2: 0x6a3a9a, icon: '🤍', zh: '和服小外套（白藤紫）', src: 'pass', month: '2027-01', price: 300 },
  { id: 'haori_navy', slot: 'coat', kind: 'vest', deco: 'haori', c1: 0x26324f, c2: 0xf2f0ea, colors: [[0x26324f, 0xf2f0ea], [0x2f4a3a, 0xeadfc4], [0x2a2626, 0xd2a650]], czh: ['深藍', '墨綠', '黑金'], icon: '🥋', zh: '羽織和風外套', src: 'pass', month: '2027-01', price: 350 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'haori_green', gone: true, mergeTo: ['haori_navy', 1], slot: 'coat', kind: 'vest', deco: 'haori', c1: 0x2f4a3a, c2: 0xeadfc4, icon: '🍵', zh: '羽織和風外套（墨綠）', src: 'pass', month: '2027-01', price: 400 },
  { id: 'haori_black', gone: true, mergeTo: ['haori_navy', 2], slot: 'coat', kind: 'vest', deco: 'haori', c1: 0x2a2626, c2: 0xd2a650, icon: '🖤', zh: '羽織和風外套（黑金）', src: 'pass', month: '2027-01', price: 400 },
  // 👡 2027/1 月票和風鞋（作者 12/14：草履配和服、木屐配羽織，各 3 色、250 🌰；模型在 outfitJan.js）
  { id: 'zori_red', slot: 'feet', kind: 'boots', st: 'zori', c1: 0xc8302a, c2: 0xd8b47a, colors: [[0xc8302a, 0xd8b47a], [0xe0587e, 0xd8b47a], [0x6a3a9a, 0xd8b47a]], czh: ['紅', '櫻粉', '藤紫'], icon: '🩴', zh: '草履', src: 'pass', month: '2027-01', price: 200 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'zori_sakura', gone: true, mergeTo: ['zori_red', 1], slot: 'feet', kind: 'boots', st: 'zori', c1: 0xe0587e, c2: 0xd8b47a, icon: '🩴', zh: '草履（櫻粉）', src: 'pass', month: '2027-01', price: 250 },
  { id: 'zori_fuji', gone: true, mergeTo: ['zori_red', 2], slot: 'feet', kind: 'boots', st: 'zori', c1: 0x6a3a9a, c2: 0xd8b47a, icon: '🩴', zh: '草履（藤紫）', src: 'pass', month: '2027-01', price: 250 },
  { id: 'geta_navy', slot: 'feet', kind: 'boots', st: 'geta', c1: 0x26324f, c2: 0xe2c896, colors: [[0x26324f, 0xe2c896], [0x2f4a3a, 0xe2c896], [0x2a2626, 0xe2c896]], czh: ['深藍帶', '墨綠帶', '黑帶'], icon: '🩴', zh: '木屐', src: 'pass', month: '2027-01', price: 200 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'geta_green', gone: true, mergeTo: ['geta_navy', 1], slot: 'feet', kind: 'boots', st: 'geta', c1: 0x2f4a3a, c2: 0xe2c896, icon: '🩴', zh: '木屐（墨綠帶）', src: 'pass', month: '2027-01', price: 250 },
  { id: 'geta_black', gone: true, mergeTo: ['geta_navy', 2], slot: 'feet', kind: 'boots', st: 'geta', c1: 0x2a2626, c2: 0xe2c896, icon: '🩴', zh: '木屐（黑帶）', src: 'pass', month: '2027-01', price: 250 },
  // ---- 👨‍🍳 2027/1 營地廚師套裝（作者 12/15；小舖「👒 造型」1/1 開賣，穿著煮料理有動作）＋🧥 羽絨背心（1/7 冬天）----
  { id: 'chef_hat', slot: 'head', kind: 'chefhat', c1: 0xfbfaf6, c2: 0xe9e5dc, icon: '👨‍🍳', zh: '廚師帽', src: 'fish', set: 'chef', from: '2027-01-01', price: 300 },
  { id: 'chef_coat', slot: 'coat', kind: 'vest', gent: true, deco: 'chef', sleeve: true, c1: 0xfbfaf6, c2: 0xd8453c, btn: 0x1c1c1c, icon: '🥼', zh: '廚師服', src: 'fish', set: 'chef', from: '2027-01-01', price: 600 }, // 作者 12/15：一身白色長版外套＋長袖、黑扣
  { id: 'apron_tea', slot: 'apron', kind: 'apron', c1: 0xc9a27e, c2: 0x8a6a48, colors: [[0xc9a27e, 0x8a6a48], [0xd0503c, 0xfaf7f0, null, { deco: 'check' }], [0xf6b8c8, 0xfaf7f0]], czh: ['奶茶', '紅格紋', '粉紅'], icon: '🍳', zh: '圍裙', src: 'fish', set: 'chef', from: '2027-01-01', price: 250 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：3 色合成這一件
  { id: 'apron_check', gone: true, mergeTo: ['apron_tea', 1], slot: 'apron', kind: 'apron', deco: 'check', c1: 0xd0503c, c2: 0xfaf7f0, icon: '🍳', zh: '圍裙（紅格紋）', src: 'fish', set: 'chef', from: '2027-01-01', price: 250 },
  { id: 'apron_pink', gone: true, mergeTo: ['apron_tea', 2], slot: 'apron', kind: 'apron', c1: 0xf6b8c8, c2: 0xfaf7f0, icon: '🍳', zh: '圍裙（粉紅）', src: 'fish', set: 'chef', from: '2027-01-01', price: 250 },
  { id: 'down_cream', slot: 'coat', kind: 'vest', gent: true, deco: 'down', c1: 0xf4ecdc, c2: 0xd8cbb2, colors: [[0xf4ecdc, 0xd8cbb2], [0x9db6cf, 0x6f8aa8], [0xc8894a, 0x9a6532], [0xf6c4d0, 0xd894a8]], czh: ['奶油白', '霧藍', '焦糖', '粉紅'], icon: '🧥', zh: '羽絨背心', src: 'fish', set: 'winter', from: '2027-01-01', price: 450 }, // 🎨 12/18 作者「分色用一個品項選顏色，才不會佔太多按鈕」：4 色合成這一件
  { id: 'down_blue', gone: true, mergeTo: ['down_cream', 1], slot: 'coat', kind: 'vest', gent: true, deco: 'down', c1: 0x9db6cf, c2: 0x6f8aa8, icon: '🧥', zh: '羽絨背心（霧藍）', src: 'fish', set: 'winter', from: '2027-01-01', price: 450 },
  { id: 'down_caramel', gone: true, mergeTo: ['down_cream', 2], slot: 'coat', kind: 'vest', gent: true, deco: 'down', c1: 0xc8894a, c2: 0x9a6532, icon: '🧥', zh: '羽絨背心（焦糖）', src: 'fish', set: 'winter', from: '2027-01-01', price: 450 },
  { id: 'down_pink', gone: true, mergeTo: ['down_cream', 3], slot: 'coat', kind: 'vest', gent: true, deco: 'down', c1: 0xf6c4d0, c2: 0xd894a8, icon: '🧥', zh: '羽絨背心（粉紅）', src: 'fish', set: 'winter', from: '2027-01-01', price: 450 },
  // ---- 🔍 偵探組（作者 12/18 手繪圖）＋🩺 助手組（Claude 搭配）：小舖 12/19 0 點開賣（作者：0 點就好）；模型在 player/outfitSherlock.js ----
  { id: 'det_hat', slot: 'head', kind: 'deerstalker', c1: 0xa8845f, c2: 0x8a4a3a, icon: '🕵️', zh: '偵探獵鹿帽', src: 'fish', set: 'detective', from: '2026-12-19', price: 300 },
  { id: 'det_coat', slot: 'coat', kind: 'vest', deco: 'inverness', c1: 0xa8845f, c2: 0x6e5238, c3: 0xe6d3a8, icon: '🧥', zh: '偵探披肩大衣', src: 'fish', set: 'detective', from: '2026-12-19', price: 600 },
  { id: 'gl_monocle', slot: 'face', kind: 'makeup', icon: '🧐', zh: '單片眼鏡', src: 'fish', set: 'detective', from: '2026-12-19', price: 200 },
  { id: 'wat_hat', slot: 'head', kind: 'bowler', c1: 0x3a3330, c2: 0x8a2e2e, icon: '🎩', zh: '圓頂禮帽', src: 'fish', set: 'watson', from: '2026-12-19', price: 300 },
  { id: 'wat_coat', slot: 'coat', kind: 'vest', gent: true, sleeve: true, deco: 'tweed', c1: 0x4a6352, c2: 0x2c3d32, c3: 0xc9a24a, icon: '🧥', zh: '粗花呢紳士外套', src: 'fish', set: 'watson', from: '2026-12-19', price: 600 },
  { id: 'mk_walrus', slot: 'face', kind: 'makeup', icon: '🥸', zh: '紳士大鬍子', src: 'fish', set: 'watson', from: '2026-12-19', price: 200 },
  // ---- 🎀 女僕裝（一般小舖，跟偵探組一樣 12/19）；🎨 colors：買一件就能在衣櫃換所有顏色（第 0 個＝c1／c2 本身）；czh 是顏色名字；模型在 player/outfitMagic.js ----
  { id: 'maid_dress', slot: 'coat', kind: 'maiddress', c1: 0x2f3a5c, c2: 0xffffff, colors: MAID_COLS, czh: MAID_CZH, icon: '👗', zh: '女僕圍裙洋裝', src: 'fish', set: 'maid', from: '2026-12-19', price: 850 } /* 12/18 作者：圍裙併進來，600＋250 */,
  { id: 'maid_apron', slot: 'apron', kind: 'mapron', c1: 0xfffaf4, c2: 0xfffaf4, icon: '🤍', zh: '女僕荷葉邊圍裙', src: 'fish', gone: true, set: 'maid', from: '2026-12-19', price: 250 },
  { id: 'maid_head', slot: 'head', kind: 'mhead', band: true, c1: 0xfffaf4, c2: 0x2a2626, colors: [[0xfffaf4, 0x2a2626], [0xfffaf4, 0x2f3a5c], [0xfffaf4, 0x7a1f30], [0xfffaf4, 0xe88aa8]], czh: ['黑', '深藍', '酒紅', '粉紅'], icon: '🤍', zh: '女僕頭飾', src: 'fish', set: 'maid', from: '2026-12-19', price: 250 },
  { id: 'maid_bow', slot: 'neck', kind: 'mnbow', c1: 0xc94060, c2: 0xc94060, colors: [[0xc94060], [0x2a2626], [0x2f3a5c], [0xe88aa8]], czh: ['紅', '黑', '深藍', '粉紅'], icon: '🎀', zh: '女僕領口蝴蝶結', src: 'fish', set: 'maid', from: '2026-12-19', price: 200 },
  { id: 'wat_bag', slot: 'hand', kind: 'docbag', c1: 0x4a2e22, c2: 0x2a1a12, icon: '💼', zh: '醫生提包', src: 'fish', set: 'watson', from: '2026-12-19', price: 250 },
  // ---- 🪄 原創魔法少女三套（作者 12/18「三種都做」；from＝該月 1 號前連圖鑑的「？？？」都不出現（作者可能還會改設計）；月票：🔥 營火 2027-02、🌸 森林花精 2027-03、🌌 星空 2027-04；每件都能換 5 色；模型在 player/outfitMagic.js）----
  { id: 'mg_fire_dress', hold: true, slot: 'coat', kind: 'mgdress', style: 'fire', c1: 0xff8a3c, c2: 0xffd25a, colors: FIRE_COLS, czh: FIRE_CZH, icon: '🔥', zh: '營火魔法洋裝', src: 'pass', month: '2027-02', from: '2027-02-01', price: 400 },
  { id: 'mg_fire_pin', hold: true, slot: 'clip', kind: 'mgpin', style: 'fire', c1: 0xff8a3c, c2: 0xffd25a, colors: FIRE_COLS, czh: FIRE_CZH, icon: '🔥', zh: '小火苗髮夾', src: 'pass', month: '2027-02', from: '2027-02-01', price: 250 },
  { id: 'mg_fire_wand', hold: true, slot: 'hand', kind: 'mgwand', style: 'fire', c1: 0xff8a3c, c2: 0xffd25a, colors: FIRE_COLS, czh: FIRE_CZH, icon: '🏮', zh: '提燈魔杖', src: 'pass', month: '2027-02', from: '2027-02-01', price: 300 },
  { id: 'mg_flower_dress', hold: true, slot: 'coat', kind: 'mgdress', style: 'flower', c1: 0xf7b6cf, c2: 0xffffff, colors: FLOWER_COLS, czh: FLOWER_CZH, icon: '🌸', zh: '花精魔法洋裝', src: 'pass', month: '2027-03', from: '2027-03-01', price: 400 },
  { id: 'mg_flower_crown', hold: true, slot: 'head', kind: 'mgcrown', band: true, c1: 0xf7b6cf, c2: 0xffffff, colors: FLOWER_COLS, czh: FLOWER_CZH, icon: '💐', zh: '小花冠', src: 'pass', month: '2027-03', from: '2027-03-01', price: 250 },
  { id: 'mg_flower_wand', hold: true, slot: 'hand', kind: 'mgwand', style: 'flower', c1: 0xf7b6cf, c2: 0xffffff, colors: FLOWER_COLS, czh: FLOWER_CZH, icon: '🌿', zh: '花苞樹枝魔杖', src: 'pass', month: '2027-03', from: '2027-03-01', price: 300 },
  { id: 'mg_star_dress', hold: true, slot: 'coat', kind: 'mgdress', style: 'star', c1: 0x2c3168, c2: 0xffe9a0, colors: STAR_COLS, czh: STAR_CZH, icon: '🌌', zh: '星空魔法洋裝', src: 'pass', month: '2027-04', from: '2027-04-01', price: 400 },
  { id: 'mg_star_cape', hold: true, slot: 'back', kind: 'mgcape', c1: 0x2c3168, c2: 0xffe9a0, colors: STAR_COLS, czh: STAR_CZH, icon: '✨', zh: '星空短斗篷', src: 'pass', month: '2027-04', from: '2027-04-01', price: 250 },
  { id: 'mg_star_pin', hold: true, slot: 'clip', kind: 'mgpin', style: 'star', c1: 0xffd84a, c2: 0xffe9a0, icon: '🌙', zh: '彎月星星髮夾', src: 'pass', month: '2027-04', from: '2027-04-01', price: 250 },
  { id: 'mg_star_wand', hold: true, slot: 'hand', kind: 'mgwand', style: 'star', c1: 0x2c3168, c2: 0xffe9a0, colors: STAR_COLS, czh: STAR_CZH, icon: '🌙', zh: '彎月魔杖', src: 'pass', month: '2027-04', from: '2027-04-01', price: 300 },
  // 🥿 12/18 作者：女僕裝加一雙蕾絲襪娃娃鞋（參考圖）；一定要加在最後面（造型編號照順序）
  { id: 'maid_shoes', slot: 'feet', kind: 'boots', st: 'mary', c1: 0x16141a, c2: 0xfffaf4, icon: '🥿', zh: '女僕蕾絲襪娃娃鞋', src: 'fish', set: 'maid', from: '2026-12-19', price: 200 },
  // 👜 12/18 作者選 A、B、D：手提包（手拿格，12/19 開賣）
  { id: 'bag_picnic', slot: 'hand', kind: 'bagpicnic', c1: 0xc99a5a, c2: 0xd94848, icon: '🧺', zh: '野餐藤編籃', src: 'fish', set: 'bag', from: '2026-12-19', price: 200 },
  { id: 'bag_round', slot: 'hand', kind: 'baground', c1: 0xf0a0b8, c2: 0xfffaf4, colors: [[0xf0a0b8, 0xfffaf4], [0xf3e6cf, 0x8a5a34], [0x9cc8ea, 0xfffaf4], [0x2a2626, 0xd94860]], czh: ['粉紅', '奶油', '天藍', '黑'], icon: '👛', zh: '小圓手提包', src: 'fish', set: 'bag', from: '2026-12-19', price: 200 },
  { id: 'bag_bear', slot: 'hand', kind: 'bagbear', c1: 0xe8d2b0, c2: 0xfff4e4, colors: [[0xe8d2b0, 0xfff4e4], [0x8a5a3a, 0xe8cfa8], [0xf6f3ec, 0xf2c4cf], [0xf2c4cf, 0xfffaf4]], czh: ['奶茶', '咖啡', '白', '粉紅'], icon: '🧸', zh: '毛毛小熊包', src: 'fish', set: 'bag', from: '2026-12-19', price: 300 },
  // 👜 12/18 作者：中性包包三款（12/19 開賣）
  { id: 'bag_tote', slot: 'hand', kind: 'bagtote', c1: 0xe8dcc4, c2: 0x8a5a34, colors: [[0xe8dcc4, 0x8a5a34], [0x7d8a5a, 0xe8dcc4], [0x34445e, 0xe8dcc4], [0xc0504a, 0xe8dcc4]], czh: ['米白', '軍綠', '深藍', '紅'], icon: '🎒', zh: '帆布托特包', src: 'fish', set: 'bag', from: '2026-12-19', price: 200 },
  { id: 'bag_tackle', slot: 'hand', kind: 'bagtackle', c1: 0xb07a46, c2: 0x5a3a22, icon: '🧰', zh: '釣具工具箱', src: 'fish', set: 'bag', from: '2026-12-19', price: 250 },
  { id: 'bag_mess', slot: 'hand', kind: 'bagmess', c1: 0x8a5a34, c2: 0x5a3a22, icon: '💼', zh: '牛皮郵差包', src: 'fish', set: 'bag', from: '2026-12-19', price: 250 },
  // 🫧 12/18 作者：珍珠的用途 → 珍珠項鍊（12/25 開；不要浮誇，一顆顆白珍珠垂在胸前）：短版一圈 3 顆珍珠、雙圈 10 顆珍珠
  { id: 'pearl_neck', slot: 'neck', kind: 'pearlneck', c1: 0xf6f3ee, c2: 0xf6f3ee, icon: '🫧', zh: '珍珠項鍊（短版）', src: 'fish', set: 'trade', from: '2026-12-25', price: 200, pearl: 3 },
  { id: 'pearl_neck2', slot: 'neck', kind: 'pearlneck', st: 'long', c1: 0xf6f3ee, c2: 0xf6f3ee, icon: '📿', zh: '雙圈珍珠項鍊', src: 'fish', set: 'trade', from: '2026-12-25', price: 300, pearl: 10 },
  // 💖 12/18 20:33 作者：魔法少女改成「愛心蝴蝶結」一套（概念圖藍、粉＋規劃黃、紫）：月票會員買一次 4 色隨時換；12/25 開賣、之後一直賣（stay）
  //   洋裝 450、髮夾 180、魔杖 250（作者 12/18 同意）；模型在 player/outfitHeart.js；colors＝[主色, 淺色, 蝴蝶結深色]
  { id: 'hm_dress', slot: 'coat', kind: 'hdress', c1: HEART_COLS[0][0], c2: HEART_COLS[0][1], c3: HEART_COLS[0][2], colors: HEART_COLS, czh: HEART_CZH, icon: '👗', zh: '愛心蝴蝶結魔法洋裝', src: 'pass', set: 'heart', month: '2026-12', stay: true, from: '2026-12-25', price: 450 },
  { id: 'hm_clip', slot: 'clip', kind: 'hclip', c1: HEART_COLS[0][0], c2: HEART_COLS[0][1], c3: HEART_COLS[0][2], colors: HEART_COLS, czh: HEART_CZH, icon: '🎀', zh: '愛心蝴蝶結髮夾', src: 'pass', set: 'heart', month: '2026-12', stay: true, from: '2026-12-25', price: 180 },
  { id: 'hm_wand', slot: 'hand', kind: 'hwand', c1: HEART_COLS[0][0], c2: HEART_COLS[0][1], c3: HEART_COLS[0][2], colors: HEART_COLS, czh: HEART_CZH, icon: '🪄', zh: '愛心魔法杖', src: 'pass', set: 'heart', month: '2026-12', stay: true, from: '2026-12-25', price: 250 },
  // 🎫 12/23 2～4 月月票造型（作者看過模擬圖「很好看」；買一次 3 色隨時換；模型在 player/outfitPass.js，st＝哪一件）
  { id: 'st_dress', slot: 'coat', kind: 'pdress', st: 'strawDress', c1: 0xf79ab0, c2: 0xfffaf0, colors: [[0xf79ab0, 0xfffaf0], [0x6b4230, 0xfff3e0], [0xa9cf8c, 0xffffff]], czh: ['草莓粉', '巧克力', '抹茶'], icon: '🍰', zh: '草莓蛋糕洋裝', src: 'pass', set: 'straw', month: '2027-02', price: 230 },
  { id: 'st_over', slot: 'coat', kind: 'psuit', st: 'strawOver', c1: 0xf28aa2, c2: 0xfffaf0, colors: [[0xf28aa2, 0xfffaf0], [0x5f7fa8, 0xe86a7a], [0x7a5138, 0xf6b6c4]], czh: ['粉紅', '牛仔藍', '可可'], icon: '🍓', zh: '草莓吊帶褲', src: 'pass', set: 'straw', month: '2027-02', price: 230 },
  { id: 'st_clip', slot: 'clip', kind: 'pclip', st: 'strawClip', c1: 0xe2374a, c2: 0xf79ab0, colors: [[0xf79ab0, 0xe2374a], [0x6b4230, 0xe2374a], [0xa9cf8c, 0xe2374a]], czh: ['草莓粉', '巧克力', '抹茶'], icon: '🍓', zh: '奶油草莓髮夾', src: 'pass', set: 'straw', month: '2027-02', price: 100 },
  { id: 'hf_dress', slot: 'coat', kind: 'pdress', st: 'hanfu', c1: 0xf08fb2, c2: 0xfff0f4, colors: [[0xf08fb2, 0xfff0f4], [0x7fbfa4, 0xf2fbf3], [0x9a86cf, 0xf6f0ff]], czh: ['櫻粉', '青綠', '藤紫'], icon: '🌸', zh: '櫻花齊胸襦裙', src: 'pass', set: 'hanfu', month: '2027-03', price: 230 },
  { id: 'hf_robe', slot: 'coat', kind: 'pdress', st: 'robe', c1: 0xcfe4d6, c2: 0x3f7a62, colors: [[0xcfe4d6, 0x3f7a62], [0xf4ede0, 0x8a5f4a], [0x3a4468, 0xdfe3f2]], czh: ['竹青', '米白', '夜藍'], icon: '🎋', zh: '青竹書生長衫', src: 'pass', set: 'hanfu', month: '2027-03', price: 230 },
  { id: 'hf_pin', slot: 'clip', kind: 'pclip', st: 'sakuraPin', c1: 0xffb3cf, c2: 0xe2b457, colors: [[0xffb3cf, 0xe2b457], [0xd8efdf, 0xe2b457], [0xcdb8f2, 0xe2b457]], czh: ['櫻粉', '青白', '藤紫'], icon: '🌸', zh: '櫻花珍珠髮簪', src: 'pass', set: 'hanfu', month: '2027-03', price: 100 },
  // 🧜‍♀️ 珍珠人魚（玩家願望；作者 12/28：3 月月票，跟湖底泡泡屋一起；魚尾平常甩在旁邊、坐下圍到前面；模型 player/outfitMermaid.js）
  { id: 'mm_dress', slot: 'coat', kind: 'pdress', st: 'mermaid', c1: 0x3fb6b4, c2: 0xffb9c8, colors: [[0x3fb6b4, 0xffb9c8], [0xf08bab, 0xfff0d8], [0x8a7ad2, 0xa8dcf0]], czh: ['海水藍', '珊瑚粉', '薰衣草紫'], icon: '🧜‍♀️', zh: '珍珠人魚裝', src: 'pass', set: 'mermaid', month: '2027-03', price: 260 },
  { id: 'mm_clip', slot: 'clip', kind: 'pclip', st: 'mermaidClip', c1: 0x3fb6b4, c2: 0xffb9c8, colors: [[0x3fb6b4, 0xffb9c8], [0xf08bab, 0xfff0d8], [0x8a7ad2, 0xa8dcf0]], czh: ['海水藍', '珊瑚粉', '薰衣草紫'], icon: '🐚', zh: '珍珠貝殼髮夾', src: 'pass', set: 'mermaid', month: '2027-03', price: 100 },
  { id: 'sc_sailor', slot: 'coat', kind: 'pdress', st: 'sailor', c1: 0x2c3d6b, c2: 0xffffff, colors: [[0x2c3d6b, 0xffffff], [0x7a2436, 0xf6e2b8], [0x7fb2d8, 0xf6c04e]], czh: ['海軍藍', '酒紅', '天空藍'], icon: '⚓', zh: '水手服百褶裙', src: 'pass', set: 'school', month: '2027-04', price: 230 },
  { id: 'sc_blazer', slot: 'coat', kind: 'psuit', st: 'blazer', c1: 0x2c3d6b, c2: 0xf2d28a, colors: [[0x2c3d6b, 0xf2d28a], [0x6e2233, 0xf2d28a], [0x5b7d63, 0xf6e8c0]], czh: ['海軍藍', '酒紅', '森林綠'], icon: '🎓', zh: '學院西裝外套', src: 'pass', set: 'school', month: '2027-04', price: 230 },
  { id: 'sc_clip', slot: 'clip', kind: 'pclip', st: 'schoolClip', c1: 0x2c3d6b, c2: 0xffffff, colors: [[0x2c3d6b, 0xffffff], [0x7a2436, 0xf6e2b8], [0x7fb2d8, 0xffffff]], czh: ['海軍藍', '酒紅', '天空藍'], icon: '🎀', zh: '學院蝴蝶結髮夾', src: 'pass', set: 'school', month: '2027-04', price: 100 },
  // 👕 12/23 2、3 月一般造型（大家都能買、之後一直賣；3 色隨時換；模型在 player/outfitWalk.js）
  { id: 'du_coat', slot: 'coat', kind: 'pcoat', st: 'duffel', c1: 0xc79a62, c2: 0x8a5a34, colors: [[0xc79a62, 0x8a5a34], [0x33405f, 0xe9dcc0], [0xa8485a, 0xfff4ee]], czh: ['駝色', '深藍', '莓紅'], icon: '🧥', zh: '牛角扣大衣', src: 'fish', set: 'duffel', from: '2027-02-01', price: 450 },
  { id: 'du_hat', slot: 'head', kind: 'phat', st: 'knit', c1: 0xf1e3c6, c2: 0xffffff, colors: [[0xf1e3c6, 0xffffff], [0xb8453c, 0xfff6e8], [0x3a4a6e, 0xfff6e8]], czh: ['奶油白', '紅', '深藍'], icon: '🧶', zh: '麻花大毛球帽', src: 'fish', set: 'duffel', from: '2027-02-01', price: 150 },
  { id: 'du_boots', slot: 'feet', kind: 'pshoe', st: 'plaidboots', c1: 0x8a5a34, c2: 0xc0463c, colors: [[0x8a5a34, 0xc0463c], [0x3a3634, 0x33405f], [0xd8b48a, 0xe9a9b4]], czh: ['咖啡紅格', '黑藍格', '奶茶粉格'], icon: '🥾', zh: '格紋翻領短靴', src: 'fish', set: 'duffel', from: '2027-02-01', price: 200 },
  { id: 'wk_cardi', slot: 'coat', kind: 'psuit', st: 'cardi', c1: 0xf3e6c8, c2: 0x9a6a40, colors: [[0xf3e6c8, 0x9a6a40], [0xa9c6a0, 0xfff6e4], [0xb9a7d8, 0xfff6e4]], czh: ['奶油', '抹茶', '薰衣草'], icon: '🌷', zh: '鬱金香針織外套', src: 'fish', set: 'stroll', from: '2027-03-01', price: 350 },
  { id: 'wk_newsboy', slot: 'head', kind: 'phat', st: 'newsboy', c1: 0xb08a5c, c2: 0x6e4d30, colors: [[0xb08a5c, 0x6e4d30], [0x7f9a78, 0x4c6a4a], [0x8d84a8, 0x5c5478]], czh: ['咖啡格', '綠格', '紫格'], icon: '🧢', zh: '格紋報童帽', src: 'fish', set: 'stroll', from: '2027-03-01', price: 200 },
  { id: 'wk_bag_lily', slot: 'back', kind: 'pbag', st: 'bagA', c1: 0x9a6238, c2: 0xfffdf6, colors: [[0x9a6238, 0xfffdf6], [0x5f8560, 0xfffdf6], [0xc9788a, 0xfffdf6]], czh: ['焦糖', '森林綠', '玫瑰粉'], icon: '👜', zh: '鈴蘭小方側背包', src: 'fish', set: 'stroll', from: '2027-03-01', price: 350 },
  { id: 'wk_bag_daisy', slot: 'back', kind: 'pbag', st: 'bagB', c1: 0xfffaf0, c2: 0xf8c94e, colors: [[0xfffaf0, 0xf8c94e], [0xf8b8c8, 0xfbe08a], [0xb8d4f0, 0xfbe08a]], czh: ['白', '粉紅', '天空藍'], icon: '🌼', zh: '雛菊圓圓側背包', src: 'fish', set: 'stroll', from: '2027-03-01', price: 350 },
  // ☂️ 12/23 4 月一般造型「雨天」（大家都能買；模型在 player/outfitRain.js）
  { id: 'rn_coat', slot: 'coat', kind: 'pcoat', st: 'raincoat', c1: 0xffd45e, c2: 0x8fb4f0, colors: [[0xffd45e, 0x8fb4f0], [0x9fd6cf, 0xf4a6c6], [0xf5a9bd, 0x8fb4f0]], czh: ['檸檬黃', '薄荷綠', '草莓粉'], icon: '🧥', zh: '青蛙連帽雨衣', src: 'fish', set: 'rain', from: '2027-04-01', price: 450 },
  { id: 'rn_hat', slot: 'head', kind: 'phat', st: 'rainhat', c1: 0xffd45e, c2: 0x8fb4f0, colors: [[0xffd45e, 0x8fb4f0], [0x9fd6cf, 0xf4a6c6], [0xf5a9bd, 0x8fb4f0]], czh: ['檸檬黃', '薄荷綠', '草莓粉'], icon: '👒', zh: '繡球花雨帽', src: 'fish', set: 'rain', from: '2027-04-01', price: 200 },
  { id: 'rn_brolly', slot: 'hand', kind: 'pbrolly', st: 'brolly', c1: 0xffd45e, c2: 0x8fb4f0, colors: [[0xffd45e, 0x8fb4f0], [0x9fd6cf, 0xf4a6c6], [0xf5a9bd, 0xcdb4f2]], czh: ['檸檬黃', '薄荷綠', '草莓粉'], icon: '☂️', zh: '繡球花透明雨傘', src: 'fish', set: 'rain', from: '2027-04-01', price: 250 },
  // 🏮 12/19 營地緣日（作者 10:24 確認示意圖；1/14 開賣、之後一直賣；模型在 player/outfitEnnichi.js）
  { id: 'enn_foxmask', slot: 'clip', kind: 'foxmask', c1: 0xf6f3ec, c2: 0xd8342c, icon: '🦊', zh: '緣日狐狸面具', src: 'fish', set: 'ennichi', from: '2027-01-01', price: 200 },
  { id: 'enn_happi', slot: 'coat', kind: 'vest', deco: 'happi', c1: 0x26355a, c2: 0xf3efe6, icon: '🎽', zh: '祭典法被', src: 'fish', set: 'ennichi', from: '2027-01-01', price: 350 },
  // 🧧 12/23 財神帽：只有熊老闆初五戴（hold＝小舖、衣櫃都不出現；模型在 outfitCNY.js）
  { id: 'cny_godhat', hold: true, slot: 'head', kind: 'godhat', c1: 0xc8302a, c2: 0xf0c04a, icon: '🧧', zh: '財神帽', src: 'npc' },
  // 💢 12/24 漫畫符號髮夾（作者 13:37：只要這 3 款；1/1 起一般玩家都能買；模型在 player/outfitManga.js，會輕輕動）
  { id: 'mk_angry', slot: 'clip', kind: 'manga', st: 'angry', c1: 0xe23a3a, icon: '💢', zh: '怒筋髮夾', src: 'fish', from: '2027-01-01', price: 50 },
  { id: 'mk_sweat', slot: 'clip', kind: 'manga', st: 'sweat', c1: 0x72c4f6, icon: '💦', zh: '冷汗髮夾', src: 'fish', from: '2027-01-01', price: 50 },
  { id: 'mk_zzz', slot: 'clip', kind: 'manga', st: 'zzz', c1: 0x8f86d8, icon: '💤', zh: '打瞌睡髮夾', src: 'fish', from: '2027-01-01', price: 50 },
  // 🐛🦋 2027/3 毛毛蟲變蝴蝶裝（作者 12/24 18:40；一整套占外套一格；模型和變身在 player/outfitBug.js）
  { id: 'bug_suit', slot: 'coat', kind: 'bugsuit', c1: 0x9ed25a, c2: 0x4fbf5c, colors: [[0x9ed25a, 0x4fbf5c], [0xffb04a, 0x3a2418], [0xf8b0cc, 0xa878e0], [0x62b0f0, 0x1c5cf0]], czh: ['青綠', '橘子', '粉紅', '藍閃蝶'], icon: '🐛', zh: '毛毛蟲變蝴蝶裝', src: 'fish', from: '2027-03-01', price: 350 },
  // 🪁 2027/1/15（作者 12/29 09:10 從 3/1 提早，跟緣日一起） 我的魚風箏：放哪一條魚塞在「第幾色」裡（game/kite.js）；買一次，自己釣過的都能換
  { id: 'fish_kite', slot: 'hand', kind: 'kite', fishPick: 1, c1: 0xffa040, c2: 0xe8a050, icon: '🪁', zh: '我的魚風箏', src: 'fish', from: '2027-01-15', price: 275 },
  // 👑 小海王子（作者 12/28；跟月票的珍珠人魚同一條魚尾，放一般小舖）
  { id: 'mp_suit', slot: 'coat', kind: 'pdress', st: 'seaPrince', c1: 0x24427c, c2: 0x3f8fd0, colors: [[0x24427c, 0x3f8fd0], [0x1f5a4a, 0x49a888], [0x2c2c50, 0x6c68a8]], czh: ['海軍藍', '海草綠', '深海紫'], icon: '🔱', zh: '小海王子裝', src: 'fish', set: 'seaprince', from: '2027-03-01', price: 260 },
  { id: 'mp_crown', slot: 'clip', kind: 'pclip', st: 'seaCrown', c1: 0x24427c, c2: 0x3f8fd0, colors: [[0x24427c, 0x3f8fd0], [0x1f5a4a, 0x49a888], [0x2c2c50, 0x6c68a8]], czh: ['海軍藍', '海草綠', '深海紫'], icon: '👑', zh: '珊瑚小王冠', src: 'fish', set: 'seaprince', from: '2027-03-01', price: 100 },
  // 📦 2027/4 紙箱機器人（作者 12/24 13:55 看模擬圖說可；模型在 player/outfitBox.js；跳舞、拜拜或兩台站一起燈會閃）
  { id: 'box_head', slot: 'head', kind: 'boxhead', c1: 0xcf9d63, c2: 0xe85a4a, icon: '🤖', zh: '紙箱機器人頭套', src: 'fish', set: 'robot', from: '2027-04-01', price: 150 },
  { id: 'box_body', slot: 'coat', kind: 'boxbody', c1: 0xcf9d63, c2: 0x4a90d8, icon: '📦', zh: '紙箱機器人身體', src: 'fish', set: 'robot', from: '2027-04-01', price: 240 },
  // 🎈 2027/2/3（作者 12/29 09:10 從 5/1 提早；一束的是 2 月月票） 造型氣球（作者 12/28 20:51「3 可以」；模型 player/balloonModels.js、怎麼飄 player/balloon.js）
  { id: 'foil_bear', slot: 'hand', kind: 'foil', st: 'bear', c1: 0xe2b184, c2: 0xe2b184, colors: [[0xe2b184, 0xe2b184], [0xf4b6c4, 0xf4b6c4], [0xbfa8e0, 0xbfa8e0]], czh: ['奶茶', '粉紅', '薰衣草'], icon: '🐻', zh: '小熊氣球', src: 'fish', from: '2027-02-03', price: 150 },
  { id: 'foil_bunny', slot: 'hand', kind: 'foil', st: 'bunny', c1: 0xfaf0e6, c2: 0xfaf0e6, colors: [[0xfaf0e6, 0xfaf0e6], [0xf7bccb, 0xf7bccb], [0xa9d3ea, 0xa9d3ea]], czh: ['牛奶白', '粉紅', '天空藍'], icon: '🐰', zh: '小兔氣球', src: 'fish', from: '2027-02-03', price: 150 },
  { id: 'foil_star', slot: 'hand', kind: 'foil', st: 'star', c1: 0xffd76a, c2: 0xffd76a, colors: [[0xffd76a, 0xffd76a], [0xf6a9bd, 0xf6a9bd], [0x9cc4f2, 0x9cc4f2]], czh: ['鵝黃', '粉紅', '天空藍'], icon: '⭐', zh: '星星氣球', src: 'fish', from: '2027-02-03', price: 150 },
  { id: 'foil_heart', slot: 'hand', kind: 'foil', st: 'heart', c1: 0xf28a9c, c2: 0xf28a9c, colors: [[0xf28a9c, 0xf28a9c], [0xf9c4a4, 0xf9c4a4], [0xc3a5e6, 0xc3a5e6]], czh: ['莓果紅', '蜜桃橘', '薰衣草'], icon: '❤️', zh: '愛心氣球', src: 'fish', from: '2027-02-03', price: 150 },
  { id: 'foil_whale', slot: 'hand', kind: 'foil', st: 'whale', c1: 0x8fc3ea, c2: 0x8fc3ea, colors: [[0x8fc3ea, 0x8fc3ea], [0xf5b5c6, 0xf5b5c6], [0x9adcc8, 0x9adcc8]], czh: ['天空藍', '粉紅', '薄荷綠'], icon: '🐳', zh: '鯨魚氣球', src: 'fish', from: '2027-02-03', price: 150 },
  { id: 'foil_trio', slot: 'hand', kind: 'foil', st: 'trio', c1: 0xf28a9c, c2: 0xffd76a, colors: [[0xf28a9c, 0xffd76a], [0xf9c4a4, 0xf6a9bd], [0xc3a5e6, 0x9cc4f2]], czh: ['繽紛', '蜜桃', '星空'], icon: '🎈', zh: '一束造型氣球', src: 'pass', month: '2027-02', price: 200 },
  // 🦜 2027/3/15 鸚鵡連帽斗篷（作者 12/31：月票，跟鸚鵡同一天開、之後一直賣；5 色＝5 隻鸚鵡；模型 player/outfitParrot.js）
  { id: 'prt_cape', slot: 'coat', kind: 'pcoat', st: 'parrotCape', c1: 0x7cc84a, c2: 0x4f9e3c, colors: [[0x7cc84a, 0x4f9e3c], [0x2f86d8, 0xffc62e], [0xe23c34, 0x2f7fd0], [0xffe97e, 0x8a909c], [0xfffdf8, 0xffdc3a]], czh: ['小鸚鵡綠', '金剛藍黃', '金剛紅', '玄鳳黃', '鳳頭白'], icon: '🦜', zh: '鸚鵡連帽斗篷', src: 'pass', set: 'parrot', month: '2027-03', stay: true, from: '2027-03-15', price: 230 },
  // 💐 2027/5/1 花店（作者 1/2 看過模擬圖；模型 player/outfitFlower.js；小舖一色一買、月票買一次 3 色都能換）
  { id: 'fl_apron', slot: 'coat', kind: 'pdress', st: 'florist', c1: 0xf5cf72, c2: 0xfff6e6, colors: [[0xf5cf72, 0xfff6e6], [0x9dbb8c, 0xfff3e2], [0x9db9dc, 0xfff3e2]], czh: ['奶油黃', '鼠尾草綠', '奶油藍'], icon: '💐', zh: '花店圍裙裝', src: 'fish', set: 'florist', from: '2027-05-01', price: 350 },
  { id: 'fl_pot', slot: 'head', kind: 'phat', st: 'pot', grow: 1, c1: 0xdb946d, c2: 0x7fb069, icon: '🪴', zh: '會長大的盆栽帽', src: 'fish', set: 'florist', from: '2027-05-01', price: 275 },
  { id: 'fl_basket', slot: 'hand', kind: 'pbasket', st: 'fbasket', c1: 0xe9788f, c2: 0xf9c3cd, colors: [[0xe9788f, 0xf9c3cd], [0xffb45e, 0xffe2a0], [0xa990de, 0xe2d6fa]], czh: ['莓果粉', '蜜桃橘', '薰衣草'], icon: '🧺', zh: '手提花籃', src: 'fish', set: 'florist', from: '2027-05-01', price: 275 },
  { id: 'fl_dress', slot: 'coat', kind: 'pdress', st: 'bouquet', c1: 0xa9cdf0, c2: 0xf6c95a, colors: [[0xa9cdf0, 0xf6c95a], [0xe3c79f, 0x86a873], [0xc5b4ea, 0xf7a877]], czh: ['晴空藍', '焦糖奶油', '薰衣草'], icon: '💐', zh: '花束洋裝', src: 'pass', set: 'bouquet', month: '2027-05', price: 230 },
  { id: 'fl_over', slot: 'coat', kind: 'psuit', st: 'gardener', c1: 0x7f9f6b, c2: 0xe9788f, colors: [[0x7f9f6b, 0xe9788f], [0x6f93bf, 0xffc24a], [0xb98a5c, 0x7fb069]], czh: ['草地綠', '丹寧藍', '泥土棕'], icon: '🌿', zh: '花匠吊帶褲', src: 'pass', set: 'bouquet', month: '2027-05', price: 230 },
  { id: 'fl_clip', slot: 'clip', kind: 'pclip', st: 'ribClip', c1: 0xf08ea2, c2: 0xe9667f, colors: [[0xf08ea2, 0xe9667f], [0xfff0d2, 0xf5a3b4], [0xb39ae0, 0xd9c8f7]], czh: ['莓果粉', '奶油白', '薰衣草'], icon: '🎀', zh: '康乃馨緞帶夾', src: 'pass', set: 'bouquet', month: '2027-05', price: 100 },
  // 🎨 2027/4 月票第 3 套（作者 1/2 16:49「可以」；模型 player/outfitPainter.js）
  { id: 'pt_suit', slot: 'coat', kind: 'psuit', st: 'painter', c1: 0x7f9fc8, c2: 0xf2d9a8, colors: [[0x7f9fc8, 0xf2d9a8], [0xc9a06c, 0x8fb98c], [0x6f7f9a, 0xf5c65c]], czh: ['丹寧藍', '森林綠', '向日葵黃'], icon: '🎨', zh: '小畫家套裝', src: 'pass', set: 'painter', month: '2027-04', price: 230 },
];
// 🪄 hold：12/18 作者「魔法少女三套明年推，先隱藏銷售，後面要改設計」→ 小舖、衣櫃、月票每月造型都先不出現（有的人照樣看得到自己的）
export const FISH_OUTFITS = OUTFITS.filter((o) => o.src === 'fish' && !o.gone); // gone：不賣了（12/18 女僕圍裙併進洋裝）

export const OUTFIT_BY_ID = Object.fromEntries(OUTFITS.map((o) => [o.id, o]));
/** 🎨 12/18 換色：'id~2' → ['id', 2]（沒有 ~ 就是第 0 色） */
export const splitColor = (v) => {
  const s = String(v ?? '');
  const i = s.indexOf('~');
  return i < 0 ? [s, 0] : [s.slice(0, i), Math.max(0, Number(s.slice(i + 1)) | 0)];
};
/**
 * 🎨 12/24 假髮自己選色（作者：「像釣竿調色盤」「不用漸層，主要是個性化的選色」；2027/1 之後的月票假髮，paint: 1＝只有頭髮、2＝還有髮飾）
 *   顏色塞進原本的「第幾色」那個數字：0＝原本；≥ 0x1000000＝自己選的（低 24 位＝髮色、上面 6 位＝髮飾是色盤第幾個 +1，0＝髮飾照原本）
 *   → 存檔、連線、我的搭配都照舊用同一個數字，不用多存東西
 */
export const HAIR_PALETTE = [
  0x2c282e, 0x3a2b2a, 0x6b4530, 0x9a6a4a, 0xb98a66, 0xdcb880, 0xc99446, 0xf3e2b8,
  0xf4f2f5, 0xb9b8c2, 0x8d8696, 0x6c7480, 0xc8703c, 0x8c3c48, 0xd2453c, 0xf08a7a,
  0xe58a9a, 0xf9c0cf, 0xab93dc, 0x7a5ab8, 0x7f95b4, 0x5f9be0, 0x93cdb8, 0x5f9a6a,
];
export const isPaintC = (c) => c >= 0x1000000 && c <= 0x7fffffff;
export const paintC = (rgb, acc = -1) => (rgb & 0xffffff) + 0x1000000 + (acc + 1) * 0x2000000;
/** → { rgb, acc }（acc＝色盤第幾個，-1＝照原本） */
export const paintOfC = (c) => ({ rgb: c & 0xffffff, acc: (c >> 25) - 1 });
/** 這件能不能用這個顏色 */
export const okC = (o, c) => !!o?.colors?.[c] || (!!o?.fishPick && kiteOk(c)) || (!!o?.grow && potOk(c)) || (!!o?.paint && (c === 0 || (Number.isInteger(c) && isPaintC(c) && ((c >> 24) & 1) === 1 && (c >> 25) <= (o.paint > 1 ? HAIR_PALETTE.length : 0))));
/** 換成第 c 個顏色的造型資料（不能換色、c 不對 → 原本那份） */
export const colorOf = (o, c) => {
  if (o?.paint && c && okC(o, c)) {
    const { rgb, acc } = paintOfC(c);
    return { ...o, c1: rgb, c2: acc >= 0 ? HAIR_PALETTE[acc] : o.paint > 1 ? o.c2 : rgb };
  }
  const p = c > 0 ? o?.colors?.[c] : null;
  return p ? { ...o, c1: p[0], c2: p[1] ?? o.c2, c3: p[2] ?? o.c3, ...(p[3] ?? {}) } : o; // p[3]＝這個顏色另外不一樣的地方（例：紅格紋圍裙 { deco: 'check' }）
};
/** 🎨 12/18 合併前的舊 id（例：'kimono_sakura'）→ [合併後的 id, 第幾色]；不是就 null */
export const mergedOf = (id) => OUTFIT_BY_ID[id]?.mergeTo ?? null;
/** 身上穿的＋各件選的顏色（{ id: 第幾色 }）→ 給角色用的 { 部位: 'id~色' } */
export const withColors = (wear = {}, wc = {}) => {
  const w = { ...wear };
  for (const [k, id] of Object.entries(wear)) {
    const c = wc?.[id] | 0;
    if (c > 0 && okC(OUTFIT_BY_ID[id], c)) w[k] = `${id}~${c}`;
  }
  return w;
};
/** 👨‍🍳 2027/1 廚師套裝穿了幾件：0 沒穿、1 有穿任一件、2 全套（帽子＋外套＋任一條圍裙） */
export const chefLook = (wear = {}) => {
  const hat = wear.head === 'chef_hat';
  const coat = wear.coat === 'chef_coat';
  const apron = OUTFIT_BY_ID[wear.apron]?.set === 'chef';
  return hat && coat && apron ? 2 : hat || coat || apron ? 1 : 0;
};
/** 線上同步用的代號：第幾個 +1（0＝沒穿） */
export const outfitCode = (id) => (OUTFIT_BY_ID[id] ? OUTFITS.indexOf(OUTFIT_BY_ID[id]) + 1 : 0);
export const outfitOfCode = (n) => OUTFITS[n - 1] ?? null;

import { isXmasDay } from './season.js';
import { potOk } from './potHat.js'; // 🪴 盆栽帽長到哪
import { kiteOk } from './kite.js'; // 🪁 魚風箏選哪一條魚
export const XMAS_OUTFITS = OUTFITS.filter((o) => o.src === 'xmas');
export const CNY_OUTFITS = OUTFITS.filter((o) => o.src === 'cny'); // 🦁 2027/1 新年：連續上線每 3 天送 1 款
export const DAILY_OUTFITS = OUTFITS.filter((o) => o.src === 'daily');
export const WEEKLY_OUTFITS = OUTFITS.filter((o) => o.src === 'weekly');
export const DATE_OUTFITS = OUTFITS.filter((o) => o.src === 'date');
export const SPONSOR_OUTFITS = OUTFITS.filter((o) => o.src === 'sponsor');
/** 這個月（'YYYY-MM'）可以挑的贊助假髮（女生款在前）；還沒排到的月份就用最後排好的那個月 */
export const sponsorOutfits = (month) => {
  let list = SPONSOR_OUTFITS.filter((o) => o.month === month);
  if (!list.length) {
    const last = SPONSOR_OUTFITS.map((o) => o.month).sort().at(-1);
    list = SPONSOR_OUTFITS.filter((o) => o.month === last);
  }
  return list.sort((a, b) => (a.sex === 'f' ? 0 : 1) - (b.sex === 'f' ? 0 : 1));
};

/** 'YYYY-MM-DD' → 從 1970-01-01 算第幾天 */
const dayNum = (dayKey) => Math.floor(Date.parse(`${dayKey}T00:00:00Z`) / 86400000);
/** 今天的每日造型（dayKey 是台北日期 'YYYY-MM-DD'） */
export const dailyOutfit = (dayKey) => DAILY_OUTFITS[((dayNum(dayKey) % DAILY_OUTFITS.length) + DAILY_OUTFITS.length) % DAILY_OUTFITS.length];
/**
 * 🎄 聖誕造型（作者 11/12 改）：每日造型照常輪；聖誕期間（12/1～1/6）**連續上線每滿 3 天送 1 款**聖誕造型，
 *   照順序送還沒有的那款（4 款＝連續 12 天）。斷一天就從第 1 天重算（已經送的不會收回）。
 */
export const XMAS_STREAK = 3;
/** 這週的每週限定（週一換） */
export const weekNum = (dayKey) => Math.floor((dayNum(dayKey) + 3) / 7); // 1970-01-01 是週四，+3 讓週一換週
export const weeklyOutfit = (dayKey) => WEEKLY_OUTFITS[weekNum(dayKey) % WEEKLY_OUTFITS.length];
/** 營火之約：還沒拿到的下一款（全部都有了回傳 null） */
/** open：還沒到 from 的先不送（11/20 才加的 3 款），伺服器傳 isOpen 進來 */
export const nextDateOutfit = (owned = [], open = () => true) => DATE_OUTFITS.find((o) => !owned.includes(o.id) && open(o)) ?? null;

/** 💸 竹編魚簍 600 → 350（作者 2027/1/1「賣600價格太高」「好照建議」）：之前買過的人上線退這麼多（server 的 crRef，一人一次） */
export const CREEL_REFUND = 250;
/** 💸 作者 12/4「造型太貴」降價前的價格：12/4 買過的人上線時退差價（server 的 fishWearRefund），只能加不能改 */
export const FISH_OUTFIT_OLD_PRICE = {'fish_hat': 300, 'fish_vest': 500, 'vest_berry': 500, 'vest_bear': 600, 'vest_flower': 500, 'vest_plaid': 700, 'vest_black': 700, 'vest_wine': 800, 'life_vest': 600, 'rain_boots': 400, 'fish_creel': 800, 'shoe_canvas': 300, 'shoe_hike': 500, 'shoe_snow': 500, 'shoe_loafer': 600, 'shoe_frog': 500};

/** 💾 衣櫃「我的搭配」幾格（作者 12/31：3 → 6） */
export const WEAR_SETS = 6;
