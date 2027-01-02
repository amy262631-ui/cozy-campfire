import { ENNICHI_DATES, ennLampId } from './ennichiDates.js'; // 🏮 緣日紀念燈籠（每一場一個）
/**
 * 家具目錄（前端、伺服器共用；這裡只放資料，不放 3D 模型和翻譯）。
 * 伺服器 server/homes.js 直接讀這份，價格、疊放規則只要改這裡。
 *
 *   id     代號（存檔用，不能改）
 *   icon   小圖示
 *   zh     中文名稱（前端用 t() 翻譯）
 *   price  松果價格（禮物家具沒有價格，小舖買不到）
 *   cat    分類（小舖分頁）
 *   疊放：
 *     kind: 'mat'    地墊類：只能鋪在地上，上面可以再放任何家具（地墊除外）
 *     kind: 'small'  小東西：可以直接放地上，也可以放在有 top 的家具上
 *     top: 高度      上面有平台（公尺），可以放「小東西」
 *   walk   可以踩上去（不擋路）
 *   seat   可以坐（按 E），坐的高度；sleep＝躺下睡覺
 *   gift   分享禮物：拿到的方式（share / ref1 / ref5）
 *   craft  手作家具：小舖買不到，用採集籃的材料做（crafting.js）
 */
export const FURNITURE_CATS = [
  { id: 'rug', icon: '🟫', zh: '地墊' },
  { id: 'sit', icon: '🛋️', zh: '坐臥' },
  { id: 'table', icon: '🗄️', zh: '桌櫃' },
  { id: 'light', icon: '💡', zh: '燈光' },
  { id: 'plant', icon: '🪴', zh: '植物' },
  { id: 'toy', icon: '🧸', zh: '玩偶' },
  { id: 'kitchen', icon: '🍳', zh: '廚房' }, // 11/14 作者：多一區廚房類
  { id: 'deco', icon: '🍰', zh: '小物' },
  { id: 'fish', icon: '🐟', zh: '魚缸' },
  { id: 'bath', icon: '🛁', zh: '浴室' }, // 2/1 浴室系列（有東西開賣才出現）
  { id: 'spirit', icon: '✨', zh: '小精靈' }, // 11/16 作者：精靈家具
  { id: 'xmas', icon: '🎄', zh: '聖誕' },
  { id: 'cny', icon: '🧧', zh: '新年' }, // 12/11：2027/1 新年家具（1/1～2/20 才在小舖出現；cat2 也放在原本那一類） // 11/16 作者：聖誕家具自己一類（聖誕期間才在小舖出現）；cat2＝也放在原本那一類（椅子在「坐臥」也找得到）
  // 11/19 作者：風格系列（style、cat2＝原本那一類；12/1 才開，from: '2026-11-27'）
  { id: 'jp', icon: '🏮', zh: '日系' },
  { id: 'eu', icon: '🏰', zh: '歐風' },
  { id: 'cn', icon: '🐉', zh: '古風' },
  { id: 'wall', icon: '🧱', zh: '隔間' },
];

/**
 * 🎨 家具配色：買的時候選顏色（不加價），存在家具上的 c（0＝原色）。
 * 有 color: false 的家具（禮物、手作、隔間牆、魚缸⋯）沒有配色。
 */
export const FURNITURE_COLORS = [
  { id: 0, icon: '⚪', zh: '原色' },
  { id: 1, icon: '🌸', zh: '粉嫩', hue: 0.94, sat: 0.55, light: 0.12 },
  { id: 2, icon: '🌿', zh: '森林', hue: 0.33, sat: 0.4, light: -0.02 },
  { id: 3, icon: '🌊', zh: '海藍', hue: 0.58, sat: 0.5, light: 0 },
  { id: 4, icon: '🌙', zh: '夜色', hue: 0.7, sat: 0.35, light: -0.12 },
];
/**
 * 🎫 月票限定配色（11/09 作者定案）：有月票才能選；買過的家具月票到期後照樣保留顏色
 * 流行的「跳色」：家具面積最大的部分用第一個顏色，其他有顏色的小部分（坐墊、抽屜、床墊）用 duo 的顏色
 */
export const PASS_COLORS = [
  { id: 5, icon: '🩵', zh: '蒂芬妮藍×奶油白', hue: 0.475, sat: 0.5, l: 0.68, duo: { hue: 0.11, sat: 0.55, l: 0.9 }, pass: 1 },
  { id: 6, icon: '🤍', zh: '奶油白×奶茶', hue: 0.11, sat: 0.55, l: 0.9, duo: { hue: 0.075, sat: 0.32, l: 0.62 }, pass: 1 },
  { id: 7, icon: '💜', zh: '薰衣草紫×奶油白', hue: 0.73, sat: 0.36, l: 0.74, duo: { hue: 0.11, sat: 0.55, l: 0.9 }, pass: 1 },
];
/** 全部配色（id＝陣列位置；5～7 是月票限定，買的時候要有月票） */
export const ALL_COLORS = [...FURNITURE_COLORS, ...PASS_COLORS];
/** 📀 唱片機的唱盤顏色（作者 12/29 18:47「A 可以選顏色」；圖 227）：[唱盤, 溝紋, 中間]；順序不能改，存檔 h.disc 記第幾個 */
export const DISC_COLORS = [
  { zh: '黑色', c: [0x25211f, 0x57504c, 0xe8746a] },
  { zh: '櫻花粉', c: [0xf5a8bc, 0xffd3de, 0xfff4e2] },
  { zh: '天空藍', c: [0x86c4e8, 0xc4e4f6, 0xfff4e2] },
  { zh: '薄荷綠', c: [0x8fd2b4, 0xc8ecdc, 0xfff4e2] },
  { zh: '奶油黃', c: [0xf6d27a, 0xfdebb8, 0xe8866a] },
  { zh: '薰衣草', c: [0xb6a2e0, 0xdcd0f4, 0xfff4e2] },
];
/** 🎨 自己調的唱盤顏色（作者 12/29 18:57「A」）：0x1000000＋顏色，跟第幾個分得開 */
export const DISC_FREE = 0x1000000;
export const isDisc = (n) => Number.isInteger(n) && ((n >= 0 && n < DISC_COLORS.length) || (n >= DISC_FREE && n < DISC_FREE * 2));
/** → [唱盤, 溝紋, 中間]；自己調的：溝紋淡一點、中間奶油白 */
export const discOf = (n) => {
  if (!isDisc(n)) return DISC_COLORS[0].c;
  if (n < DISC_FREE) return DISC_COLORS[n].c;
  const c = n - DISC_FREE;
  const up = (s) => { const v = (c >> s) & 255; return Math.round(v + (255 - v) * 0.4) << s; };
  return [c, up(16) | up(8) | up(0), 0xfff4e2];
};
/** 這種魚放得進這個魚缸嗎（魚王算 6 星） */
export const fishFits = (tank, fish) => !!tank?.fish && !tank.aq && !!fish && !fish.junk && (fish.legend ? 6 : fish.rarity) <= tank.fish;
/** 這件家具算不算這個分類（cat 或 cat2） */
export const inCat = (f, cat) => !!f && (f.cat === cat || f.cat2 === cat);
export const hasColors = (f) => !!f && !f.gift && !f.craft && !f.quest && f.color !== false;

/** 🍲 團圓大圓桌：6 張圓凳的位置（相對格子中心；桌子中心＝格子正中間）＋盤子位置（模型在 furnitureNY27.js） */
export const ROUND_CX = 0; // 1/2 作者「圓桌要放在格子中間」：原本 0.4（桌子中心壓在兩格的線上）→ 0＝正中間那一格，圓凳圍在四周
const ROUND_SEAT_R = 0.74;
export const ROUND_CHAIRS = Array.from({ length: 6 }, (_, k) => {
  const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
  return [+(ROUND_CX + Math.cos(a) * ROUND_SEAT_R).toFixed(3), +(Math.sin(a) * ROUND_SEAT_R).toFixed(3)];
});
export const ROUND_SLOTS = ROUND_CHAIRS.map(([x, z]) => [+(ROUND_CX + (x - ROUND_CX) * 0.42).toFixed(3), +(z * 0.42).toFixed(3)]);

export const FURNITURE_CATALOG = [
  // ---- 地墊 ----
  { id: 'rug', icon: '🟫', zh: '小地毯', price: 5, cat: 'rug', kind: 'mat', top: 0.025, walk: true },
  { id: 'roundrug', icon: '🔵', zh: '圓點地毯', price: 6, cat: 'rug', kind: 'mat', top: 0.022, walk: true },
  { id: 'grassmat', icon: '🌼', zh: '小花草皮', price: 7, cat: 'rug', kind: 'mat', top: 0.03, walk: true },
  { id: 'heartrug', icon: '💗', zh: '愛心地墊', price: 9, cat: 'rug', kind: 'mat', top: 0.022, walk: true },
  { id: 'pawrug', icon: '🐾', zh: '貓掌地毯', price: 10, cat: 'rug', kind: 'mat', top: 0.022, walk: true },
  // ---- 坐臥 ----
  { id: 'cushion', icon: '🟠', zh: '坐墊', price: 6, cat: 'sit', walk: true, seat: 0.06 },
  { id: 'pouf', icon: '🍩', zh: '甜甜圈坐墊', price: 8, cat: 'sit', walk: true, seat: 0.1 },
  { id: 'stool', icon: '🍄', zh: '蘑菇凳', price: 9, cat: 'sit', top: 0.32, seat: 0.3 },
  { id: 'beanbag', icon: '🫘', zh: '懶骨頭', price: 14, cat: 'sit', seat: 0.18 },
  { id: 'catbed', icon: '🐈', zh: '貓咪窩', price: 16, cat: 'sit', seat: 0.1, sleep: true },
  { id: 'rocking', icon: '🪑', zh: '小搖椅', price: 20, cat: 'sit', seat: 0.3 },
  { id: 'sofa', icon: '🛋️', zh: '雙人小沙發', price: 28, cat: 'sit', seat: 0.24, wide: 0.8 }, // wide：往右多佔一格（11/07：兩個人才坐得下，兩個座位）
  { id: 'bed', icon: '🛏️', zh: '睡鋪', price: 30, cat: 'sit', top: 0.235, seat: 0.24, sleep: true, long: 0.6 }, // long：往後多佔半格（床比較長）
  // ---- 桌櫃 ----
  { id: 'crate', icon: '📦', zh: '木箱', price: 6, cat: 'table', top: 0.36 },
  { id: 'stump', icon: '🌲', zh: '樹墩邊桌', price: 8, cat: 'table', top: 0.33 },
  { id: 'table', icon: '🪵', zh: '小矮桌', price: 10, cat: 'table', top: 0.325 },
  { id: 'roundtable', icon: '⚪', zh: '圓茶几', price: 12, cat: 'table', top: 0.4 },
  { id: 'drawer', icon: '🗄️', zh: '粉彩斗櫃', price: 16, cat: 'table', top: 0.54 },
  { id: 'desk', icon: '✏️', zh: '小書桌', price: 20, cat: 'table', top: 0.56 },
  { id: 'bookshelf', icon: '📚', zh: '書架', price: 20, cat: 'table', top: 0.915 },
  { id: 'fridge', icon: '🧊', zh: '小冰箱', price: 25, cat: 'kitchen', top: 0.66 },
  // 🗄️ 展示櫃：三層架子＋最上面，一格就能放 8 件小東西（不用全部攤在地上）
  { id: 'showcase', icon: '🗄️', zh: '展示收納櫃', price: 35, cat: 'table', shelf: 8 },
  // ---- 燈光 ----
  { id: 'candles', icon: '🕯️', zh: '蠟燭組', price: 6, cat: 'light', kind: 'small' },
  { id: 'oillamp', icon: '🪔', zh: '煤油燈', price: 10, cat: 'light', kind: 'small' },
  { id: 'lamp', icon: '💡', zh: '檯燈', price: 12, cat: 'light', kind: 'small' },
  { id: 'mushlamp', icon: '✨', zh: '蘑菇夜燈', price: 12, cat: 'light', kind: 'small' },
  { id: 'starlamp', icon: '⭐', zh: '星星燈', price: 14, cat: 'light', kind: 'small' },
  { id: 'moonlamp', icon: '🌙', zh: '月亮燈', price: 16, cat: 'light', kind: 'small' },
  { id: 'jar', icon: '🫙', zh: '螢火蟲燈罐', price: 18, cat: 'light', kind: 'small' },
  // ---- 植物 ----
  { id: 'succulent', icon: '🌱', zh: '多肉小盆', price: 6, cat: 'plant', kind: 'small' },
  { id: 'cactus', icon: '🌵', zh: '仙人掌', price: 7, cat: 'plant', kind: 'small' },
  { id: 'plant', icon: '🪴', zh: '盆栽', price: 8, cat: 'plant', kind: 'small' },
  { id: 'tulips', icon: '🌷', zh: '鬱金香', price: 8, cat: 'plant', kind: 'small' },
  { id: 'sunflower', icon: '🌻', zh: '向日葵', price: 9, cat: 'plant', kind: 'small' },
  { id: 'bonsai', icon: '🌳', zh: '小盆景', price: 12, cat: 'plant', kind: 'small' },
  { id: 'monstera', icon: '🌿', zh: '大龜背芋', price: 16, cat: 'plant' },
  // ---- 玩偶 ----
  { id: 'chick', icon: '🐥', zh: '小雞玩偶', price: 10, cat: 'toy', kind: 'small' },
  { id: 'frog', icon: '🐸', zh: '青蛙玩偶', price: 12, cat: 'toy', kind: 'small' },
  { id: 'whale', icon: '🐳', zh: '鯨魚抱枕', price: 12, cat: 'toy', kind: 'small' },
  { id: 'teddy', icon: '🧸', zh: '小熊玩偶', price: 14, cat: 'toy', kind: 'small' },
  { id: 'bunny', icon: '🐰', zh: '兔兔玩偶', price: 14, cat: 'toy', kind: 'small' },
  { id: 'penguin', icon: '🐧', zh: '企鵝玩偶', price: 14, cat: 'toy', kind: 'small' },
  { id: 'dino', icon: '🦕', zh: '恐龍玩偶', price: 16, cat: 'toy', kind: 'small' },
  { id: 'bigbear', icon: '🐻', zh: '大熊抱枕', price: 26, cat: 'toy' },
  // ---- 小物 ----
  { id: 'mug', icon: '☕', zh: '馬克杯', price: 3, cat: 'kitchen', kind: 'small' },
  { id: 'books', icon: '📖', zh: '一疊書', price: 5, cat: 'deco', kind: 'small' },
  { id: 'honey', icon: '🍯', zh: '蜂蜜罐', price: 5, cat: 'kitchen', kind: 'small' },
  { id: 'pumpkin', icon: '🎃', zh: '小南瓜', price: 6, cat: 'deco', kind: 'small' },
  { id: 'basket', icon: '🧺', zh: '野餐籃', price: 7, cat: 'kitchen', kind: 'small' },
  { id: 'clock', icon: '⏰', zh: '小鬧鐘', price: 7, cat: 'deco', kind: 'small' },
  { id: 'cake', icon: '🍰', zh: '草莓蛋糕', price: 8, cat: 'kitchen', kind: 'small' },
  { id: 'teapot', icon: '🫖', zh: '茶壺組', price: 9, cat: 'kitchen', kind: 'small' },
  { id: 'globe', icon: '🌍', zh: '地球儀', price: 12, cat: 'deco', kind: 'small' },
  { id: 'radio', icon: '📻', zh: '收音機', price: 13, cat: 'deco', kind: 'small' },
  { id: 'frame', icon: '🖼️', zh: '相框', price: 15, cat: 'deco', kind: 'small' },
  { id: 'fishbowl', icon: '🐠', zh: '金魚缸', price: 15, cat: 'deco', kind: 'small' },
  { id: 'crystal', icon: '🔮', zh: '水晶球', price: 16, cat: 'deco', kind: 'small' },
  { id: 'chime', icon: '🎐', zh: '風鈴架', price: 12, cat: 'deco' },
  { id: 'easel', icon: '🎨', zh: '小畫架', price: 18, cat: 'deco' },
  { id: 'guitar', icon: '🎸', zh: '木吉他', price: 20, cat: 'deco' },
  { id: 'stove', icon: '🔥', zh: '小暖爐', price: 22, cat: 'deco' },
  { id: 'hatrack', icon: '🧥', zh: '衣帽架', price: 15, cat: 'deco' }, // 展示收集到的造型
  // 🐠 大魚缸：放一條自己釣過的魚進去游（魚王也可以，拿來炫耀）
  // fish：最多放幾星的魚（魚王算 6）；same：同一種可以一個一個往上疊成魚缸牆
  { id: 'tank_s', icon: '🫧', zh: '桌上小魚缸', price: 18, cat: 'fish', kind: 'small', color: false, fish: 2 },
  { id: 'tank_round', icon: '🔵', zh: '圓形魚缸', price: 30, cat: 'fish', color: false, fish: 3 },
  { id: 'aquarium', icon: '🐟', zh: '大魚缸', price: 45, cat: 'fish', color: false, fish: 4, top: 0.84, same: true },
  { id: 'tank_l', icon: '🐋', zh: '巨型水族箱', price: 120, cat: 'fish', color: false, fish: 6, top: 1.3, same: true },
  // 11/07 魚缸改版：更多形狀、尺寸（都只放 1 條魚）
  { id: 'tank_jar', icon: '🫙', zh: '玻璃罐小魚缸', price: 12, cat: 'fish', kind: 'small', color: false, fish: 1 },
  // 🦐 12/12 水產家具（12/25 開賣，跟夜間照水一起；模型在 furnitureAqua.js）
  { id: 'aq_jellylamp', icon: '🪼', zh: '水母玻璃球燈', price: 24, cat: 'light', color: false, from: '2026-12-13' },
  { id: 'aq_crabstool', icon: '🦀', zh: '螃蟹小凳', price: 14, cat: 'sit', color: false, top: 0.32, seat: 0.3, from: '2026-12-13' },
  { id: 'aq_bucket', icon: '🪣', zh: '蜆仔小水桶', price: 8, cat: 'deco', kind: 'small', color: false, from: '2026-12-13' },
  { id: 'aq_trapdeco', icon: '🪤', zh: '舊籠子擺飾', price: 12, cat: 'deco', color: false, from: '2026-12-13' },
  // 🐙🦑 1/8 章魚壺、夜釣一起開賣
  { id: 'aq_octolamp', icon: '🐙', zh: '章魚燈', price: 26, cat: 'light', color: false, from: '2027-01-01' },
  { id: 'aq_octopot', icon: '🏺', zh: '章魚壺擺飾', price: 12, cat: 'deco', color: false, from: '2027-01-01' },
  { id: 'aq_squidlamp', icon: '💡', zh: '集魚燈', price: 22, cat: 'light', color: false, from: '2027-01-01' },
  { id: 'aq_tank', icon: '🦐', zh: '蝦蟹缸', price: 35, cat: 'fish', color: false, fish: 1, aq: true, from: '2026-12-13', top: 0.62 }, // 🦐 12/18：放一種抓過的蝦、蜆（it.fish＝'aq_xxx'）
  { id: 'tank_cube', icon: '🧊', zh: '方形桌上缸', price: 22, cat: 'fish', kind: 'small', color: false, fish: 2 },
  { id: 'tank_wood', icon: '🪵', zh: '木框復古缸', price: 40, cat: 'fish', color: false, fish: 3 },
  { id: 'tank_plant', icon: '🌿', zh: '水草造景缸', price: 55, cat: 'fish', color: false, fish: 4 },
  { id: 'tank_tube', icon: '🏛️', zh: '圓柱水族箱', price: 80, cat: 'fish', color: false, fish: 5 },
  { id: 'koi_pond', icon: '🪷', zh: '室內錦鯉池', price: 150, cat: 'fish', color: false, fish: 5, wide: 0.8, long: 0.8 }, // 2×2 格
  { id: 'tank_wall', icon: '🌊', zh: '整面牆水族箱', price: 180, cat: 'fish', color: false, fish: 6, wide: 0.8 }, // 2 格寬
  // ---- 🧱 隔間牆：貼在格子的一邊，可以轉方向，人走不過去（門牆可以穿過） ----
  { id: 'wall_log', icon: '🪵', zh: '原木隔間牆', price: 10, cat: 'wall', kind: 'wall', color: false },
  { id: 'wall_plank', icon: '🤍', zh: '白木板牆', price: 10, cat: 'wall', kind: 'wall' },
  { id: 'wall_low', icon: '🟫', zh: '半高矮牆', price: 8, cat: 'wall', kind: 'wall' },
  { id: 'wall_door', icon: '🚪', zh: '門洞牆', price: 12, cat: 'wall', kind: 'wall', walk: true },
  { id: 'wall_glass', icon: '🪟', zh: '玻璃窗牆', price: 15, cat: 'wall', kind: 'wall', color: false },
  // ---- 🔨 手作家具（小舖買不到，用採集籃的東西做；材料在 crafting.js） ----
  { id: 'shellchime', icon: '🎐', zh: '貝殼風鈴', cat: 'deco', craft: true },
  { id: 'stonetower', icon: '🪨', zh: '小石塔', cat: 'deco', kind: 'small', craft: true },
  { id: 'wreath', icon: '💐', zh: '野花花圈', cat: 'plant', kind: 'small', craft: true },
  { id: 'jam', icon: '🫙', zh: '莓果果醬罐', cat: 'kitchen', kind: 'small', craft: true },
  { id: 'terrarium', icon: '🍄', zh: '蘑菇生態瓶', cat: 'plant', kind: 'small', craft: true },
  { id: 'pumpkinlamp', icon: '🎃', zh: '南瓜燈', cat: 'light', kind: 'small', craft: true },
  { id: 'cornhang', icon: '🌽', zh: '玉米吊飾', cat: 'deco', craft: true },
  { id: 'vegbasket', icon: '🧺', zh: '蔬菜籃', cat: 'kitchen', kind: 'small', craft: true },
  { id: 'driftshelf', icon: '🪵', zh: '漂流木小架', cat: 'table', top: 0.5, craft: true },
  { id: 'shellframe', icon: '🖼️', zh: '貝殼相框', cat: 'deco', kind: 'small', craft: true },
  // 11/07 擴充：♻️ 回收手作 8 種＋🌿 自然手作 7 種
  { id: 'bottle_lamp', icon: '💡', zh: '寶特瓶小燈', cat: 'light', kind: 'small', craft: true },
  { id: 'tire_swing', icon: '🛞', zh: '輪胎鞦韆', cat: 'sit', seat: 0.42, craft: true },
  { id: 'bottle_charm', icon: '🍾', zh: '漂流瓶吊飾', cat: 'deco', craft: true },
  { id: 'can_planter', icon: '🥫', zh: '鋁罐小盆栽', cat: 'plant', kind: 'small', craft: true },
  { id: 'net_basket', icon: '🧺', zh: '漁網吊籃', cat: 'deco', craft: true },
  { id: 'umbrella_lamp', icon: '☂️', zh: '雨傘吊燈', cat: 'light', craft: true },
  { id: 'slipper_pot', icon: '🩴', zh: '拖鞋花盆', cat: 'plant', kind: 'small', craft: true },
  { id: 'float_chime', icon: '🎐', zh: '浮標風鈴', cat: 'deco', craft: true },
  { id: 'log_bench', icon: '🪵', zh: '原木長凳', cat: 'sit', seat: 0.3, craft: true },
  { id: 'glowmush_lamp', icon: '🍄', zh: '發光蘑菇燈', cat: 'light', kind: 'small', craft: true },
  { id: 'bug_frame', icon: '🦋', zh: '昆蟲標本框', cat: 'deco', kind: 'small', craft: true },
  { id: 'pressed_flower', icon: '🌸', zh: '押花畫', cat: 'deco', kind: 'small', craft: true },
  { id: 'crystal_sun', icon: '💎', zh: '水晶窗飾', cat: 'deco', craft: true },
  { id: 'pearl_lamp', icon: '🦪', zh: '珍珠貝殼燈', cat: 'light', kind: 'small', craft: true },
  { id: 'meteor_lamp', icon: '☄️', zh: '流星吊燈', cat: 'light', craft: true },
  // 🐻 熊老闆以物易物限定（作者 11/30 規劃的 5 款，12/2 做；只能用東西跟熊老闆換，小舖買不到）
  { id: 'mer_cart', icon: '🛒', zh: '迷你小攤車', cat: 'deco', mer: true },
  { id: 'mer_doll', icon: '🧸', zh: '熊老闆玩偶', cat: 'toy', kind: 'small', mer: true },
  { id: 'mer_crate', icon: '🍎', zh: '蔬果木箱', cat: 'kitchen', mer: true },
  { id: 'mer_scale', icon: '⚖️', zh: '古早秤', cat: 'deco', mer: true },
  { id: 'mer_parasol', icon: '⛱️', zh: '條紋遮陽傘', cat: 'deco', mer: true },
  { id: 'mer_sign', icon: '🏅', zh: '熊老闆的金招牌', cat: 'deco', mer: true }, // 🏅 5 款都換到送的隱藏獎勵（作者 12/2）
  { id: 'mer_snowman', icon: '⛄', zh: '戴貝雷帽的小雪人', cat: 'deco', kind: 'small', mer: true }, // 🗓️ 12 月限定（每月一款，作者 12/2）
  // 🧧 2027/1 新年家具（作者規劃、12/11 做；模型在 furnitureNY27.js）
  //   月票限定（PASS_MONTH_FURN['2027-01']，box／gift 跟 12 月月票家具一樣）
  { id: 'ny_kadomatsu', icon: '🎍', zh: '迷你門松擺飾', cat: 'cny', cat2: 'deco', kind: 'small', box: 1, gift: 'box', color: false },
  { id: 'ny_kagami', icon: '🍊', zh: '雙層鏡餅小燈', cat: 'cny', cat2: 'light', kind: 'small', box: 1, gift: 'box', color: false },
  { id: 'ny_rack', icon: '🧧', zh: '福氣春聯燈籠架', cat: 'cny', cat2: 'deco', box: 1, gift: 'box', color: false },
  { id: 'ny_roundtable', icon: '🍲', zh: '團圓紅木大圓桌', cat: 'cny', cat2: 'kitchen', box: 1, gift: 'box', color: false, dine: 6, chairs: ROUND_CHAIRS, chairY: 0.26, round: ROUND_CX, hotpot: true }, // 6 張圓凳面向桌子中心（round＝桌子中心 x）
  //   一般新年家具（season: 'cny'＝1/1～2/20 才賣，買了永久）
  { id: 'ny_lantern', icon: '🏮', zh: '大紅喜氣燈籠', price: 60, cat: 'cny', cat2: 'light', season: 'cny', color: false },
  { id: 'ny_kumquat', icon: '🍊', zh: '大吉大利金桔盆栽', price: 90, cat: 'cny', cat2: 'plant', season: 'cny', color: false },
  { id: 'ny_ingot', icon: '🧧', zh: '招財元寶抱枕堆', price: 100, cat: 'cny', cat2: 'sit', season: 'cny', color: false, seat: 0.14, walk: true },
  // 🐻 招財熊老闆系列（作者 12/11：1 月本週新貨，1/1、1/8、1/15、1/22 各 1 件；模型在 furnitureMerJan.js）
  { id: 'mer_lucky', icon: '🐻', zh: '招財熊老闆', cat: 'deco', kind: 'small', mer: true },
  { id: 'mer_fuku', icon: '🧧', zh: '熊老闆的福袋小攤', cat: 'deco', mer: true },
  { id: 'mer_mochi', icon: '🍡', zh: '熊掌年糕蒸籠', cat: 'kitchen', kind: 'small', mer: true },
  { id: 'mer_kuji', icon: '🎋', zh: '熊老闆的開運籤筒', cat: 'deco', kind: 'small', mer: true },
  { id: 'mer_lantern', icon: '🏮', zh: '招財熊老闆金燈籠', cat: 'light', mer: true }, // 🏮 收齊招財熊老闆 4 件的隱藏獎勵
  // 🦋 2027/2/22 蟲屋（作者 12/24）：放 5 隻抓到的蟲；按 E 換
  { id: 'prt_perch', icon: '🦜', zh: '鸚鵡棲木', price: 120, cat: 'deco', color: false, from: '2027-03-15' }, // 🦜 沒帶出門的鸚鵡會站上來（2 隻）
  { id: 'prt_cage', icon: '🪺', zh: '金色鳥籠', price: 250, cat: 'deco', color: false, from: '2027-03-15' }, // 1 隻，門開著
  { id: 'bug_house', icon: '🦋', zh: '蟲屋', price: 250, cat: 'deco', color: false, from: '2027-02-22', top: 0.8 },
  { id: 'spider_nest', icon: '🕸️', zh: '蜘蛛小窩', price: 150, cat: 'deco', kind: 'small', color: false, from: '2027-02-22' }, // 🕸️ 作者 12/30：養一隻蜘蛛，每天餵一次，網會長大、織圖案
  // 🌸 2027/3/1 櫻花系列（作者 12/23；買了永久；模型 furnitureSakura.js）
  { id: 'hanami_mat', icon: '🌸', zh: '賞花野餐墊', price: 60, cat: 'sit', seat: 0.08, wide: 0.8, walk: true, color: false, from: '2027-03-01' },
  { id: 'sakura_lamp', icon: '🌸', zh: '櫻花枝立燈', price: 45, cat: 'light', color: false, from: '2027-03-01' },
  { id: 'dango_pillow', icon: '🍡', zh: '三色糰子抱枕', price: 20, cat: 'toy', kind: 'small', color: false, from: '2027-03-01' },
  // 🌧️ 2027/4/1 春雨系列（作者 12/23；買了永久；模型 furnitureRain.js）
  { id: 'rain_teru', icon: '☀️', zh: '晴天娃娃', price: 60, cat: 'deco', color: false, from: '2027-04-01' },
  { id: 'rain_vase', icon: '💠', zh: '繡球花瓶', price: 50, cat: 'plant', kind: 'small', color: false, from: '2027-04-01' },
  { id: 'rain_boots', icon: '🌼', zh: '雨靴花盆', price: 40, cat: 'plant', kind: 'small', color: false, from: '2027-04-01' },
  { id: 'rain_snail', icon: '🐌', zh: '蝸牛小凳', price: 60, cat: 'sit', color: false, top: 0.39, seat: 0.36, from: '2027-04-01' },
  // 💐 2027/5/1 花店系列（作者 1/2；買了永久；模型 furnitureFlower.js）
  { id: 'flo_shelf', icon: '🪴', zh: '花店木架', price: 150, cat: 'plant', wide: 0.8, backWall: true, color: false, from: '2027-05-01' },
  { id: 'flo_bucket', icon: '💐', zh: '花束桶', price: 60, cat: 'plant', color: false, from: '2027-05-01' },
  { id: 'flo_vase', icon: '🌹', zh: '康乃馨花瓶', price: 50, cat: 'plant', kind: 'small', color: false, from: '2027-05-01' },
  { id: 'flo_can', icon: '🚿', zh: '花店澆水壺', price: 40, cat: 'deco', kind: 'small', color: false, from: '2027-05-01' }, // 按 E 澆水，旁邊的花店盆花會開小花
  { id: 'flo_chair', icon: '🌸', zh: '花瓣搖椅', price: 80, cat: 'sit', seat: 0.42, seat2: false, pass: 1, color: false, from: '2027-05-01' }, // 坐著會搖
  { id: 'flo_lamp', icon: '🌼', zh: '押花小夜燈', price: 80, cat: 'light', kind: 'small', pass: 1, color: false, from: '2027-05-01' },
  // 🐻 熊老闆 1/29～2/26 新貨（作者 12/23 定案；模型在 furnitureMerFeb.js）
  { id: 'mer_tanghulu', icon: '🍡', zh: '熊老闆的糖葫蘆架', cat: 'deco', mer: true, color: false },
  { id: 'mer_treasure', icon: '💰', zh: '聚寶盆財神熊', cat: 'deco', mer: true, color: false },
  { id: 'mer_tangyuan', icon: '🍲', zh: '小熊湯圓鍋', cat: 'kitchen', mer: true, color: false },
  { id: 'mer_yam', icon: '🍠', zh: '熊老闆的烤地瓜桶', cat: 'kitchen', mer: true, color: false },
  { id: 'mer_petalpile', icon: '🌸', zh: '櫻花堆裡的熊老闆', cat: 'deco', mer: true, color: false },
  { id: 'mer_leafpile', icon: '🍁', zh: '落葉堆裡的熊老闆', cat: 'deco', mer: true, color: false }, // 🍁 2027/10/1
  { id: 'mer_rocker', icon: '🐻', zh: '熊老闆搖椅', cat: 'sit', mer: true, color: false, seat: 0.31 }, // 🎁 收齊上面 5 件的隱藏獎勵
  // 🐻 熊老闆 3 月新貨（作者 12/25 看過模擬圖；模型在 furnitureMerMar.js）
  { id: 'mer_honey', icon: '🍯', zh: '頭卡在蜂蜜罐的熊老闆', cat: 'deco', mer: true, color: false },
  { id: 'mer_garden', icon: '🌷', zh: '熊老闆的小花圃', cat: 'plant', mer: true, color: false },
  { id: 'mer_juice', icon: '🍹', zh: '熊老闆的現榨果汁攤', cat: 'kitchen', mer: true, color: false },
  { id: 'mer_egg', icon: '🐣', zh: '兔耳熊孵彩蛋', cat: 'deco', mer: true, color: false },
  { id: 'mer_belly', icon: '🐻', zh: '熊老闆大肚肚睡墊', cat: 'sit', mer: true, color: false, seat: 0.4, sleep: true, wide: 0.8, long: 0.6, seatX: 0.4, seatZ: -0.05, seat2: false }, // 🎁 收齊上面 4 件的隱藏獎勵；佔 2×2 格
  // ---- 🎁 分享禮物（小舖買不到） ----
  { id: 'postcard', icon: '📮', zh: '營火明信片牆', cat: 'deco', gift: 'share' },
  { id: 'foxlamp', icon: '🏮', zh: '狐狸提燈', cat: 'light', kind: 'small', gift: 'ref1' },
  { id: 'telescope', icon: '🔭', zh: '星空望遠鏡', cat: 'deco', gift: 'ref5' },
  // 🛷 作者 11/30：自己遇到聖誕老人雪橇、湊齊整套（白鬍子＋外套）才有的紀念擺飾（樹下補發的拿不到）
  { id: 'xm_sleigh', icon: '🛷', zh: '聖誕老人雪橇擺飾', cat: 'xmas', cat2: 'deco', gift: 'santa', season: 'xmas', color: false, seat: 0.3, seatX: -0.08, seatRot: -Math.PI / 2 }, // 🛷 12/8 作者「要能坐，只是 1 人」（雪橇椅才是 2 人）
  // 🎆 2027 跨年（作者 12/6）：活動期間第一張繪馬送的小禮物；按 E 噴小火花（模型在 furnitureNY.js）
  { id: 'ny_firework', icon: '🎆', zh: '迷你桌面煙火筒', cat: 'deco', kind: 'small', gift: 'ny', color: false },
  // 🏮 營地緣日（作者 12/19）：第一次把撈到的金魚帶回家送金魚缸（帶回家的金魚最新 5 條在裡面游）；全營地目標達成送紀念燈籠（每一場一個，木牌寫日期；模型在 furnitureEnnichi.js）
  { id: 'enn_tank', icon: '🐟', zh: '緣日金魚缸', cat: 'deco', gift: 'enn', color: false },
  // 🛠️ 緣日手作（垃圾做的；在緣日看板做，小舖買不到；模型在 furnitureEnnichi.js）
  { id: 'enn_pinwheel', icon: '🎐', zh: '寶特瓶風車', cat: 'deco', kind: 'small', gift: 'enncraft', color: false },
  { id: 'enn_canlamps', icon: '🥫', zh: '鋁罐燈籠串', cat: 'light', gift: 'enncraft', color: false },
  { id: 'enn_tirepond', icon: '🛞', zh: '輪胎金魚盆', cat: 'deco', gift: 'enncraft', color: false },
  // 🎁 緣日限定小物（射的獎品、抽籤、兌換架；模型在 furnitureEnnichi.js）
  { id: 'enn_yoyo', icon: '🎈', zh: '水風船溜溜球', cat: 'toy', kind: 'small', gift: 'ennprize', color: false },
  { id: 'enn_ramune', icon: '🫧', zh: '彈珠汽水擺飾', cat: 'deco', kind: 'small', gift: 'ennprize', color: false },
  { id: 'enn_daruma', icon: '🔴', zh: '迷你達摩', cat: 'deco', kind: 'small', gift: 'ennprize', color: false },
  { id: 'enn_gflamp', icon: '🐠', zh: '金魚提燈', cat: 'light', kind: 'small', gift: 'ennprize', color: false },
  { id: 'enn_foxdoll', icon: '🦊', zh: '小狐狸公仔', cat: 'toy', kind: 'small', gift: 'ennprize', color: false },
  ...ENNICHI_DATES.map(([fri]) => ({ id: ennLampId(fri), icon: '🏮', zh: '緣日紀念燈籠', cat: 'light', kind: 'small', gift: 'enn', color: false, ennTag: `${fri.slice(0, 4)}.${Number(fri.slice(5, 7))}.${Number(fri.slice(8, 10))}` })),
  // 🌅 早安卡：來營地滿 7 天的大禮（11/09，每輪送一件，依序；只有這裡拿得到）
  { id: 'login_lantern', icon: '🏮', zh: '星星紙燈籠', cat: 'light', kind: 'small', gift: 'login' },
  { id: 'login_terrarium', icon: '🪴', zh: '玻璃小花園', cat: 'plant', kind: 'small', gift: 'login' },
  { id: 'login_candle', icon: '🕯️', zh: '香氛蠟燭罐', cat: 'light', kind: 'small', gift: 'login' },
  { id: 'login_foxpillow', icon: '🦊', zh: '狐狸抱枕', cat: 'toy', gift: 'login' },
  // ---- 🏕️ 1/15（五）一般家具：露營風（作者 12/12；模型在 furnitureJan15.js） ----
  { id: 'jan_campchair', icon: '🪑', zh: '露營折疊椅', price: 18, cat: 'sit', from: '2027-01-15', seat: 0.28 },
  { id: 'jan_cot', icon: '🏕️', zh: '行軍床', price: 28, cat: 'sit', from: '2027-01-15', top: 0.29, seat: 0.3, sleep: true, long: 0.6 }, // 跟睡鋪一樣往後多佔半格
  { id: 'jan_lights', icon: '💡', zh: '露營燈串', price: 15, cat: 'light', from: '2027-01-15', walk: true }, // 燈：按 E 開關；兩根細桿，人走得過去
  { id: 'jan_wavymirror', icon: '🪞', zh: '波浪邊框鏡', price: 20, cat: 'deco', from: '2027-01-15' },
  { id: 'jan_cloudtable', icon: '☁️', zh: '雲朵小邊桌', price: 16, cat: 'table', from: '2027-01-15', top: 0.42 }, // 上面可以放小東西
  { id: 'jan_wovenrug', icon: '🧶', zh: '編織圓地墊', price: 8, cat: 'rug', from: '2027-01-15', kind: 'mat', top: 0.022, walk: true },
  // 🎫 1/15 月票浴室小物（作者 12/12：一般玩家沒有浴缸 → 跟泡泡浴缸湊成月票浴室）
  { id: 'pass_sink', icon: '🚰', zh: '洗手台', price: 45, cat: 'deco', cat2: 'bath', pass: 1, from: '2027-01-15' },
  { id: 'pass_towel', icon: '🦆', zh: '小黃鴨浴巾架', price: 35, cat: 'deco', cat2: 'bath', pass: 1, from: '2027-01-15' },
  // ---- 🛁 2/1 浴室系列（作者 12/23）：模型 furnitureBath.js ----
  // bathAt：每個人的位置 [往右, 往前, 轉多少]；bathY 坐（站）多高；bathKind soak 泡澡（可以加入浴劑）、shower 站著沖、toilet 馬桶
  { id: 'bath_tub', icon: '🪵', zh: '簡易泡澡桶', price: 150, cat: 'bath', from: '2027-02-01', bathKind: 'soak', bathY: -0.02, bathAt: [[0, -0.04, 0]] },
  { id: 'bath_shower', icon: '🚿', zh: '簡易淋浴', price: 100, cat: 'bath', from: '2027-02-01', bathKind: 'shower', bathY: 0.09, bathAt: [[0, 0.03, 0]] },
  { id: 'bath_toilet', icon: '🚽', zh: '小木屋馬桶', price: 80, cat: 'bath', from: '2027-02-01', bathKind: 'toilet', bathY: 0.36, bathAt: [[0, 0.04, 0]] },
  { id: 'pass_hinoki', icon: '♨️', zh: '檜木湯屋浴池', price: 380, cat: 'bath', pass: 1, color: false, from: '2027-02-01', wide: 0.8, long: 0.8, bathKind: 'soak', bathY: -0.02, bathAt: [[0.06, -0.36, 0.2], [0.74, -0.36, -0.2]] }, // 2×2 格、2 人
  // 🧴 入浴劑（手作；泡澡時按 E 用掉一瓶，也可以擺出來）
  { id: 'salt_flower', icon: '🌸', zh: '花香入浴劑', cat: 'bath', kind: 'small', craft: true, color: false, from: '2027-02-01' },
  { id: 'salt_fruit', icon: '🍊', zh: '果香入浴劑', cat: 'bath', kind: 'small', craft: true, color: false, from: '2027-02-01' },
  { id: 'salt_sea', icon: '🐚', zh: '海鹽入浴劑', cat: 'bath', kind: 'small', craft: true, color: false, from: '2027-02-01' },
  // ---- 🎫 月票家具（11/09 定案）：pass: 1＝兩種月票都能買（2＝只有星空）；買了永久保留，不能送人 ----
  { id: 'pass_eggchair', icon: '🪺', zh: '吊籃椅', price: 40, cat: 'sit', seat: 0.5, pass: 1 },
  { id: 'pass_cloudrug', icon: '☁️', zh: '雲朵地毯', price: 35, cat: 'rug', kind: 'mat', top: 0.06, walk: true, pass: 1 },
  { id: 'pass_glowtree', icon: '🌳', zh: '發光室內小樹', price: 60, cat: 'plant', pass: 1 },
  { id: 'pass_gramophone', icon: '📀', zh: '唱片機', price: 50, cat: 'deco', pass: 1 },
  { id: 'pass_chandelier', icon: '💎', zh: '水晶吊燈', price: 70, cat: 'light', walk: true, pass: 1 }, // 吊在半空，底下走得過去
  { id: 'pass_canopybed', icon: '🛏️', zh: '四柱紗帳床', price: 90, cat: 'sit', seat: 0.32, sleep: true, long: 0.6, pass: 1 },
  // ---- 🎄 聖誕家具（作者 11/16 改：這 4 件原本是禮盒，改成小舖用松果買；season: 'xmas'＝12/1～1/15 才賣，買了永久）----
  { id: 'box12_tree', icon: '🎄', zh: '室內聖誕樹', price: 60, cat: 'xmas', cat2: 'plant', season: 'xmas' },
  { id: 'box12_ginger', icon: '🏠', zh: '薑餅屋', price: 25, cat: 'xmas', cat2: 'deco', kind: 'small', season: 'xmas' },
  { id: 'box12_gifts', icon: '🎁', zh: '禮物盒堆', price: 30, cat: 'xmas', cat2: 'deco', season: 'xmas' },
  { id: 'box12_stocking', icon: '🧦', zh: '聖誕襪掛架', price: 30, cat: 'xmas', cat2: 'deco', season: 'xmas' },
  // ---- 🍳 11/14 廚房家具（作者定案）：cook＝在家煮料理（stove 一般料理、oven 只做甜點）；dine＝餐桌擺幾道料理請客，chairs＝椅子位置 ----
  { id: 'k_counter', icon: '🚰', zh: '流理台', price: 25, cat: 'kitchen', top: 0.62 },
  { id: 'k_gasstove', icon: '🍳', zh: '瓦斯爐', price: 40, cat: 'kitchen', cook: 'stove' },
  { id: 'k_hearth', icon: '🧱', zh: '磚造灶台', price: 50, cat: 'kitchen', cook: 'stove', color: false },
  { id: 'k_oven', icon: '🥧', zh: '小烤箱', price: 35, cat: 'kitchen', cook: 'oven' },
  { id: 'k_dishrack', icon: '🥣', zh: '碗盤架', price: 12, cat: 'kitchen', kind: 'small' },
  { id: 'k_dtable_s', icon: '🍽️', zh: '小餐桌', price: 30, cat: 'kitchen', dine: 2, chairs: [[0, 0.5], [0, -0.5]], chairY: 0.24 },
  { id: 'k_dtable_l', icon: '🪑', zh: '大餐桌', price: 60, cat: 'kitchen', dine: 4, wide: 0.8, chairs: [[0, 0.5], [0, -0.5], [0.8, 0.5], [0.8, -0.5]], chairY: 0.24 },
  // ---- ✨ 11/16 精靈家具（作者看過模擬圖）：spot＝小精靈在這裡做什麼（nest 睡覺、swing 盪鞦韆、toy 玩玩具）----
  //   收起來的小精靈住在家裡（一件家具一隻，小窩優先）；主人在家站著不動，身邊那隻也會跑去玩
  { id: 'sp_nest', icon: '🧺', zh: '小精靈小窩', price: 40, cat: 'spirit', spot: 'nest', color: false, from: '2026-11-19' },
  { id: 'sp_swing', icon: '🪢', zh: '小精靈鞦韆', price: 50, cat: 'spirit', spot: 'swing', color: false, from: '2026-11-19' },
  { id: 'sp_toys', icon: '🧸', zh: '小精靈玩具', price: 30, cat: 'spirit', spot: 'toy', color: false, walk: true, from: '2026-11-19' },
  // ---- 🎄 11/16 聖誕家具（松果買，12/1～1/15 才賣）----
  { id: 'xm_cane', icon: '🍭', zh: '拐杖糖小燈', price: 20, cat: 'xmas', cat2: 'light', season: 'xmas', color: false },
  { id: 'xm_wreath', icon: '💚', zh: '聖誕花圈', price: 20, cat: 'xmas', cat2: 'deco', season: 'xmas', color: false },
  // ---- 🎫 11/16 月票聖誕家具（作者：一般、月票、贊助要有差異；月票＝有一點點會動、可以坐或玩；松果買、12/1～1/15 才賣）----
  { id: 'xm_snowman', icon: '⛄', zh: '揮手雪人', price: 50, cat: 'xmas', cat2: 'toy', season: 'xmas', pass: 1, color: false },
  { id: 'xm_reindeer', icon: '🦌', zh: '麋鹿搖搖馬', price: 60, cat: 'xmas', cat2: 'sit', season: 'xmas', pass: 1, color: false, seat: 0.34, seatZ: -0.12 },
  // 🛷 12/6：原本跟「聖誕老人雪橇擺飾」同一個 id（xm_sleigh）→ 坐上去在半空中；改成自己的 id（舊存檔 server/handlers/sleighFix.js 換過來）
  { id: 'xm_sleighchair', icon: '🛷', zh: '聖誕雪橇椅', price: 70, cat: 'xmas', cat2: 'sit', season: 'xmas', pass: 1, color: false, seat: 0.28, wide: 0.8 },
  { id: 'xm_arch', icon: '💡', zh: '燈串拱門', price: 50, cat: 'xmas', cat2: 'light', season: 'xmas', pass: 1, color: false, walk: true },
  // ---- 🎁 12 月支持營地禮盒（作者 11/16：要比一般的更高級、會動；不賣、不能送人；box: 1）----
  { id: 'box12_lux', icon: '🌟', zh: '豪華聖誕樹', cat: 'xmas', cat2: 'plant', box: 1, big: 1, gift: 'box', color: false },
  { id: 'box12_globe', icon: '❄️', zh: '下雪水晶球', cat: 'xmas', cat2: 'deco', kind: 'small', box: 1, gift: 'box', color: false },
  { id: 'box12_train', icon: '🚂', zh: '聖誕小火車', cat: 'xmas', cat2: 'toy', box: 1, gift: 'box', color: false, walk: true },
  { id: 'box12_fire', icon: '🔥', zh: '聖誕壁爐', cat: 'xmas', cat2: 'deco', box: 1, gift: 'box', color: false },
  // ---- 🏮 日系風（作者 11/19：風格系列第一彈；cat: 'jp'，cat2＝原本那一類，兩邊都找得到）----
  { id: 'jp_tatami', icon: '🟩', zh: '榻榻米', price: 10, cat: 'jp', cat2: 'rug', style: 'jp', from: '2026-11-27', kind: 'mat', top: 0.05, walk: true },
  { id: 'jp_zabuton', icon: '🟥', zh: '和室座墊', price: 8, cat: 'jp', cat2: 'sit', style: 'jp', from: '2026-11-27', walk: true, seat: 0.09 },
  { id: 'jp_chabudai', icon: '🍵', zh: '和室矮桌', price: 16, cat: 'jp', cat2: 'table', style: 'jp', from: '2026-11-27', top: 0.33 },
  { id: 'jp_futon', icon: '🛏️', zh: '日式被褥', price: 32, cat: 'jp', cat2: 'sit', style: 'jp', from: '2026-11-27', top: 0.17, seat: 0.17, sleep: true, long: 0.6 },
  { id: 'jp_andon', icon: '🏮', zh: '紙燈籠', price: 14, cat: 'jp', cat2: 'light', style: 'jp', from: '2026-11-27' },
  { id: 'jp_ikebana', icon: '💐', zh: '插花', price: 10, cat: 'jp', cat2: 'plant', style: 'jp', from: '2026-11-27', kind: 'small' },
  { id: 'jp_scroll', icon: '📜', zh: '掛軸', price: 14, cat: 'jp', cat2: 'deco', style: 'jp', from: '2026-11-27' },
  { id: 'jp_bonsai', icon: '🌲', zh: '松樹盆景', price: 16, cat: 'jp', cat2: 'plant', style: 'jp', from: '2026-11-27', kind: 'small' },
  { id: 'jp_shoji', icon: '🚪', zh: '和紙拉門', price: 15, cat: 'jp', cat2: 'wall', style: 'jp', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'jp_sudare', icon: '🎋', zh: '竹簾', price: 12, cat: 'jp', cat2: 'wall', style: 'jp', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'jp_lattice', icon: '🪟', zh: '格子窗牆', price: 15, cat: 'jp', cat2: 'wall', style: 'jp', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'jp_sakura', icon: '🌸', zh: '室內櫻花樹', price: 70, cat: 'jp', cat2: 'plant', style: 'jp', from: '2026-11-27', pass: 1, color: false },
  // ---- 🏰 歐風（作者 11/19：第二彈）----
  { id: 'eu_rug', icon: '🟥', zh: '歐式花紋地毯', price: 12, cat: 'eu', cat2: 'rug', style: 'eu', from: '2026-11-27', kind: 'mat', top: 0.025, walk: true },
  { id: 'eu_armchair', icon: '💺', zh: '絨布扶手椅', price: 22, cat: 'eu', cat2: 'sit', style: 'eu', from: '2026-11-27', seat: 0.37 },
  { id: 'eu_sofa', icon: '🛋️', zh: '絨布長沙發', price: 40, cat: 'eu', cat2: 'sit', style: 'eu', from: '2026-11-27', seat: 0.37, wide: 0.8 },
  { id: 'eu_teacart', icon: '🫖', zh: '下午茶推車', price: 18, cat: 'eu', cat2: 'table', style: 'eu', from: '2026-11-27' },
  { id: 'eu_candle', icon: '🕯️', zh: '三叉燭台', price: 14, cat: 'eu', cat2: 'light', style: 'eu', from: '2026-11-27', color: false },
  { id: 'eu_painting', icon: '🖼️', zh: '金框油畫', price: 15, cat: 'eu', cat2: 'deco', style: 'eu', from: '2026-11-27', color: false },
  { id: 'eu_clock', icon: '🕰️', zh: '落地擺鐘', price: 30, cat: 'eu', cat2: 'deco', style: 'eu', from: '2026-11-27', color: false },
  { id: 'eu_roses', icon: '🌹', zh: '玫瑰花瓶', price: 10, cat: 'eu', cat2: 'plant', style: 'eu', from: '2026-11-27', kind: 'small' },
  { id: 'eu_arch', icon: '🤍', zh: '白色拱門牆', price: 14, cat: 'eu', cat2: 'wall', style: 'eu', from: '2026-11-27', kind: 'wall', walk: true, color: false },
  { id: 'eu_iron', icon: '🌀', zh: '鐵藝隔屏', price: 15, cat: 'eu', cat2: 'wall', style: 'eu', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'eu_french', icon: '🪟', zh: '落地窗牆', price: 18, cat: 'eu', cat2: 'wall', style: 'eu', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'eu_piano', icon: '🎹', zh: '小鋼琴', price: 90, cat: 'eu', cat2: 'deco', style: 'eu', from: '2026-11-27', pass: 1, color: false, wide: 0.8, seat: 0.46, seatX: 0.4, seatZ: 0.62, seatRot: Math.PI, seat2: false, piano: true }, // 🎹 作者 11/30：坐到椅子上就彈
  // ---- 🐉 古風（作者 11/19：第三彈）----
  { id: 'cn_mat', icon: '🟨', zh: '竹編地墊', price: 10, cat: 'cn', cat2: 'rug', style: 'cn', from: '2026-11-27', kind: 'mat', top: 0.025, walk: true },
  { id: 'cn_chair', icon: '🪑', zh: '太師椅', price: 24, cat: 'cn', cat2: 'sit', style: 'cn', from: '2026-11-27', seat: 0.47 },
  { id: 'cn_teatable', icon: '🍵', zh: '茶几和茶具', price: 18, cat: 'cn', cat2: 'table', style: 'cn', from: '2026-11-27', color: false },
  { id: 'cn_desk', icon: '🖌️', zh: '書案', price: 30, cat: 'cn', cat2: 'table', style: 'cn', from: '2026-11-27', color: false, wide: 0.8 },
  { id: 'cn_lantern', icon: '🏮', zh: '宮燈', price: 18, cat: 'cn', cat2: 'light', style: 'cn', from: '2026-11-27' },
  { id: 'cn_vase', icon: '🏺', zh: '青花瓷瓶', price: 14, cat: 'cn', cat2: 'deco', style: 'cn', from: '2026-11-27', color: false },
  { id: 'cn_lotus', icon: '🪷', zh: '荷花缸', price: 22, cat: 'cn', cat2: 'plant', style: 'cn', from: '2026-11-27' },
  { id: 'cn_screen', icon: '🏞️', zh: '山水屏風', price: 18, cat: 'cn', cat2: 'wall', style: 'cn', from: '2026-11-27', kind: 'wall', color: false },
  { id: 'cn_beads', icon: '📿', zh: '珠簾', price: 14, cat: 'cn', cat2: 'wall', style: 'cn', from: '2026-11-27', kind: 'wall', walk: true, color: false },
  { id: 'cn_moongate', icon: '🌕', zh: '月洞門', price: 60, cat: 'cn', cat2: 'wall', style: 'cn', from: '2026-11-27', kind: 'wall', walk: true, pass: 1, color: false },
  // ---- 🎫 月票新家具（作者 11/22：月票商品再多一點；都能換色、會動、有互動）----
  // seatX／seatZ：座位離格子中心多遠（沿家具自己的方向）；seatRot：坐／躺的方向再轉多少；seat2: false＝兩格寬也只有一個座位
  { id: 'pass_tv', icon: '📺', zh: 'LED 大電視', price: 80, cat: 'deco', wide: 0.8, pass: 1, from: '2026-11-27' }, // 按 E 開關
  { id: 'pass_speaker', icon: '🔊', zh: '木頭喇叭', price: 60, cat: 'deco', pass: 1, from: '2026-11-27' }, // 按 E 換歌
  { id: 'pass_starlamp', icon: '🪩', zh: '星空投影燈', price: 70, cat: 'light', pass: 1, from: '2026-11-27' }, // 按 E 開關星空
  { id: 'pass_coffee', icon: '☕', zh: '義式咖啡機', price: 50, cat: 'kitchen', kind: 'small', pass: 1, from: '2026-11-27' }, // 按 E 煮一杯
  { id: 'pass_bathtub', icon: '🛁', zh: '泡泡浴缸', price: 90, cat: 'sit', cat2: 'bath', seat: 0.06, wide: 0.8, seatX: 0.35, seatRot: Math.PI / 2, seat2: false, bath: true, pass: 1, from: '2026-11-27' }, // 坐進去泡澡，只露出頭
  { id: 'pass_vanity', icon: '🪞', zh: '化妝台', price: 60, cat: 'deco', seat: 0.3, seatZ: 0.38, seatRot: Math.PI, vanity: true, pass: 1, from: '2026-11-27' }, // 附小椅子，坐下就打開換造型
  { id: 'pass_bunny', icon: '🐰', zh: '巨大兔兔抱枕', price: 70, cat: 'sit', cat2: 'toy', seat: 0.3, seatZ: 0.12, pass: 1, from: '2026-11-27' }, // 坐在兔兔懷裡
  { id: 'pass_moonhammock', icon: '🌙', zh: '月亮吊床', price: 90, cat: 'sit', seat: 0.72, sleep: true, wide: 0.8, seatX: 0.4, seatRot: Math.PI / 2, seat2: false, pass: 1, from: '2026-11-27' }, // 躺上去會搖，大家都看得到
  { id: 'pass_jelly', icon: '🪼', zh: '水母燈', price: 50, cat: 'light', pass: 1, from: '2026-11-27' },
  { id: 'pass_photowall', icon: '📷', zh: '照片網牆', price: 40, cat: 'deco', wide: 0.8, pass: 1, from: '2026-11-27', backWall: true }, // backWall：只擋格子後面那條（作者 11/30 空氣牆）
  // ♨️ 1/15（五）暖桌（被爐）：作者 12/12 定案（照一般家具選顏色＝棉被底色；4 人坐、4 份料理；坐進去縮在棉被裡、偶爾冒「呼～」）
  { id: 'pass_kotatsu', icon: '♨️', zh: '暖桌（被爐）', price: 90, cat: 'jp', cat2: 'table', style: 'jp', pass: 1, from: '2027-01-15', dine: 4, chairs: [[0, 0.54], [0, -0.54], [0.54, 0], [-0.54, 0]], chairY: 0.05, round: 0, dineY: 0.385, kotatsu: true },
  // 🎠 2027/3/1 櫻花旋轉木馬音樂盒：2×2 格、2 人坐，坐上去就轉（furnitureCarousel.js）；rideAt：每匹馬 [往右, 往前, 面向]
  { id: 'pass_carousel', icon: '🎠', zh: '櫻花旋轉木馬音樂盒', price: 180, cat: 'toy', pass: 1, from: '2027-03-01', wide: 0.8, long: 0.8, rideAt: [[0.28, 0.1, Math.PI / 2], [0.52, -0.9, -Math.PI / 2]] },
  { id: 'pass_bouncebed', icon: '🛏️', zh: '彈簧床', price: 80, cat: 'toy', seat: 0.3, bounce: true, pass: 1, from: '2026-11-27' }, // 站上去一直彈，大家都看得到
  // ---- 📒 任務獎勵（作者 11/22：小舖買不到，quest: 1；獎盃櫃在小舖賣） ----
  { id: 'q_plant', icon: '🪴', zh: '每週小盆栽', cat: 'plant', kind: 'small', quest: 1, trophy: true },
  { id: 'q_trophy', icon: '🏆', zh: '集章金獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_silver', icon: '🥈', zh: '每週全勤銀獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_wk4', icon: '🥇', zh: '全勤 4 週金獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true }, // 🥈→🥇→🌈 12/9 每週全勤獎盃升級
  { id: 'q_tro_museum', icon: '🏛️', zh: '標本櫃集滿紀念獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true }, // 🎉 12/10 標本櫃全部集滿，捐過的人都有
  { id: 'q_tro_wk12', icon: '🌈', zh: '全勤 12 週彩虹獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_heart', icon: '🏆', zh: '熱心助人獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_fish', icon: '🏆', zh: '釣魚達人獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_garden', icon: '🏆', zh: '園藝達人獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_hen', icon: '🏆', zh: '養雞達人獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_leaf', icon: '🏆', zh: '森林探險家獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_duck', icon: '🏆', zh: '河畔小高手獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_cook', icon: '🏆', zh: '小廚神獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_camp', icon: '🏆', zh: '營地小幫手獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_clean', icon: '🏆', zh: '大掃除獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_eggfest', icon: '🏆', zh: '雞蛋節獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_broom', icon: '🧹', zh: '小掃帚組', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'egg_stand', icon: '🥚', zh: '彩蛋展示架', cat: 'deco', quest: 1, trophy: true, color: false }, // 🥚 3/26～28 彩蛋節集滿 8 種花紋送
  { id: 'q_eggbasket', icon: '🧺', zh: '彩蛋小籃子', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_fishfest', icon: '🏆', zh: '釣魚大會獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_cookday', icon: '🏆', zh: '料理日獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_rodrack', icon: '🎣', zh: '小釣竿架', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_minipot', icon: '🍲', zh: '迷你湯鍋', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_forest', icon: '🏆', zh: '森林尋寶獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_river', icon: '🏆', zh: '河畔同樂獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_game', icon: '🏆', zh: '桌遊同樂獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_friend', icon: '🏆', zh: '交朋友獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_mushlamp', icon: '🍄', zh: '蘑菇小夜燈', cat: 'light', kind: 'small', quest: 1, trophy: true },
  { id: 'q_stonejar', icon: '🪨', zh: '打水漂石頭罐', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_dice', icon: '🎲', zh: '迷你桌遊組', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_letterbox', icon: '💌', zh: '愛心小信箱', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_tro_xmas', icon: '🏆', zh: '聖誕交換禮物獎盃', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_snowglobe', icon: '🔮', zh: '聖誕雪花水晶球', cat: 'deco', kind: 'small', quest: 1, trophy: true },
  { id: 'q_cabinet', icon: '🗄️', zh: '獎盃展示牆', price: 40, cat: 'table', shelf: 9, wide: 0.8, color: false }, // 一面牆的格子櫃：3×3 九格，擺獎盃、小東西
  // 🐟 魚拓標本牆（作者 11/29）：兩格寬的木板牆，掛 3 個標本（自己釣過最大的魚＋尺寸＋日期）；按 E 做標本（每個 🌰 MOUNT_PRICE）
  { id: 'fish_mount', icon: '🐟', zh: '魚拓標本牆', price: 400, cat: 'fish', wide: 0.8, color: false, mount: 3, from: '2026-12-04' },
  // 🏁 12/13 作者：做迷宮用的終點地墊（大家都能買）；踩上去慶祝（main.js goalCheck），模型在 furnitureGoal.js
  { id: 'goal_mat', icon: '🏁', zh: '終點地墊', price: 30, cat: 'rug', kind: 'mat', top: 0.024, walk: true, color: false, goal: true, from: '2026-12-13' },
  // 🏺 12/15 作者：醃缸（松果買、一次醃 6 顆）：按 E 放鴨蛋、24 小時後拿鹹鴨蛋（server pickle、main.js openPickle）
  { id: 'pickle_jar', icon: '🏺', zh: '醃鹹蛋陶缸', price: 60, cat: 'kitchen', color: false, pickle: 6 },
  // 🫧 12/18 作者：珍珠的用途 → 手作「月光珍珠燈」（12/25 開；1 顆潮間帶珍珠＋貝＋牡蠣；以前已經有河蚌的「珍珠貝殼燈」，名字分開）
  { id: 'moon_pearl_lamp', icon: '🫧', zh: '月光珍珠燈', cat: 'light', kind: 'small', craft: true, from: '2026-12-25' },
  // 🦀 12/19 海鮮的去處（seafood.js；12/20 起）
  { id: 'dry_tray', icon: '🧺', zh: '竹篩曬盤', price: 60, cat: 'kitchen', kind: 'small', color: false, from: '2026-12-20' }, // 蝦蟹 → 蝦米、蜆牡蠣 → 干貝（跟醃缸一樣按 E）
  // 🐚🧽 2/3 貝殼、菜瓜布手作（作者 12/23）：模型 furnitureSea.js
  { id: 'shell_mirror', icon: '🪞', zh: '貝殼圓鏡', cat: 'deco', craft: true, color: false, from: '2027-02-03' },
  { id: 'oyster_pot', icon: '🪴', zh: '蚵殼花盆', cat: 'plant', craft: true, color: false, from: '2027-02-03' },
  { id: 'loofah_sheep', icon: '🐑', zh: '菜瓜布小綿羊', cat: 'toy', kind: 'small', craft: true, color: false, from: '2027-02-03' },
  { id: 'loofah_lamp', icon: '🏮', zh: '菜瓜布吊燈', cat: 'light', craft: true, color: false, from: '2027-02-03' },
  { id: 'jelly_glow', icon: '🪼', zh: '水母夜光燈', cat: 'light', kind: 'small', craft: true, from: '2026-12-20' }, // 手作：3 隻水母
  { id: 'mer_crabnet', icon: '🦀', zh: '螃蟹浮球網架', cat: 'deco', mer: true, from: '2026-12-20' }, // 熊老闆海鮮箱第一次送
  // 🧭 12/20 迷霧迷宮：第一次打開終點大樹下的寶箱送（不賣）
  { id: 'onsen_tub', icon: '♨️', zh: '開湯小木桶', cat: 'deco', cat2: 'bath', gift: 'onsen', color: false }, // ♨️ 12/24 溫泉谷開幕前捐過東西的人都送（furnitureOnsen.js）
  { id: 'mz_sapling', icon: '🌱', zh: '發光小樹苗', cat: 'light', kind: 'small', gift: 'maze', color: false },
];
/** 🐟 做一個標本（或換成更大的）要幾顆松果；一個帳篷最多幾面標本牆 */
export const MOUNT_PRICE = 200;
export const MOUNT_WALLS_MAX = 2;
/** 🍽️ 餐桌上的盤子放哪（相對格子中心；大餐桌往右多一格） */
export const DINE_SLOTS = {
  k_dtable_s: [[-0.08, 0], [0.08, 0]],
  k_dtable_l: [[-0.06, -0.06], [0.06, 0.06], [0.74, -0.06], [0.86, 0.06]],
  ny_roundtable: ROUND_SLOTS, // 🍲 6 份，每張圓凳前面一份
  pass_kotatsu: [[0, 0.24], [0, -0.24], [0.24, 0], [-0.24, 0]], // ♨️ 4 份，每個座墊前面一份（中間是火鍋）
};
/** 🌅 早安卡第 7 天大禮的小家具（照順序一輪送一件，全部拿完就只送松果） */
export const LOGIN_GIFTS = ['login_lantern', 'login_terrarium', 'login_candle', 'login_foxpillow'];

export const CATALOG_BY_ID = Object.fromEntries(FURNITURE_CATALOG.map((f) => [f.id, f]));

/** 能不能把 id 放在 belowId 上面（belowId 為空＝空格子，什麼都能放） */
export function canStackOn(belowId, id) {
  const f = CATALOG_BY_ID[id];
  if (!f) return false;
  if (!belowId) return true;
  const b = CATALOG_BY_ID[belowId];
  // 🧱 隔間牆貼在格子邊上：同一格還能再擺一件家具或小東西（不能再放牆或地墊）
  if (b?.kind === 'wall') return f.kind !== 'mat' && f.kind !== 'wall';
  if (f.kind === 'wall') return b?.kind === 'mat';
  if (b?.same && belowId === id) return true; // 🐠 魚缸疊魚缸
  if (!b?.top) return false;
  if (b.kind === 'mat') return f.kind !== 'mat';
  return f.kind === 'small';
}

/** 某一格的家具，從下到上排好（舊存檔沒有 l，當作 0） */
export const stackAt = (items, x, z) =>
  (items ?? []).filter((it) => it.x === x && it.z === z).sort((a, b) => (a.l ?? 0) - (b.l ?? 0));

/** 🗄️ 展示櫃上 6 個位置（相對櫃子中心）：三層、每層左右兩個 */
export const SHELF_SLOTS = [
  [-0.18, 0.1], [0.18, 0.1],
  [-0.18, 0.55], [0.18, 0.55],
  [-0.18, 1.0], [0.18, 1.0],
  [-0.18, 1.455], [0.18, 1.455], // 作者 11/22：最上面也能擺
];
/** 🏆 獎盃展示牆 9 格（3 層 × 3 格；櫃子佔兩格寬，中心在 x +0.4） */
export const CABINET_SLOTS = [0.1, 0.62, 1.14].flatMap((y) => [-0.06, 0.4, 0.86].map((x) => [x, y]));
/** 這一疊還能不能再放 id（有展示櫃的話放在櫃子的格子裡） */
export function canAddTo(stack, id) {
  const f = CATALOG_BY_ID[id];
  if (!f) return false;
  const si = stack.findIndex((it) => CATALOG_BY_ID[it.i]?.shelf);
  if (si >= 0) return f.kind === 'small' && stack.length < si + 1 + CATALOG_BY_ID[stack[si].i].shelf;
  if (stack.length >= MAX_STACK) return false;
  // 🧱 12/11 作者（想做迷宮）：同一格可以放兩片牆（貼在不同的邊，做轉角）
  if (f.kind === 'wall' && CATALOG_BY_ID[stack.at(-1)?.i]?.kind === 'wall') return wallsIn(stack).length < WALLS_PER_CELL;
  return canStackOn(stack.at(-1)?.i ?? null, id);
}
/** ⬆️ 12/27 小東西能不能「放在上面」（桌子、櫃子、展示櫃…；地墊、隔間牆不算上面） */
export function canPutOnTop(stack, id) {
  const top = CATALOG_BY_ID[stack.at(-1)?.i];
  return CATALOG_BY_ID[id]?.kind === 'small' && !!top && !stack.some((it) => it.i === 'tent') && (stack.some((it) => CATALOG_BY_ID[it.i]?.shelf) || !['mat', 'wall'].includes(top.kind)) && canAddTo(stack, id);
}
/** 一格最多幾片牆（兩片＝轉角） */
export const WALLS_PER_CELL = 2;
const wallsIn = (stack) => stack.filter((it) => CATALOG_BY_ID[it.i]?.kind === 'wall');
/**
 * 🧱 同一格兩片牆不要貼在同一邊：上面那片如果跟下面撞在同一邊，轉到下一個空的邊（先轉 90° 剛好變轉角）。
 * 放牆、搬家之後叫一次（上面那片讓開）；有改回傳 true。
 */
export function fixWallSides(items, x, z) {
  const ws = wallsIn(stackAt(items, x, z));
  if (ws.length < 2) return false;
  const [a, b] = ws;
  if ((a.r ?? 0) % 4 !== (b.r ?? 0) % 4) return false;
  b.r = ((a.r ?? 0) + 1) % 4;
  return true;
}
/** 第 level 層放在哪（相對格子中心）：一般往上疊；展示櫃裡的東西排在架子上 */
export function stackOffset(stack, level) {
  const si = stack.findIndex((it) => CATALOG_BY_ID[it.i]?.shelf);
  if (si >= 0 && level > si) {
    const slots = stack[si].i === 'q_cabinet' ? CABINET_SLOTS : SHELF_SLOTS;
    const [x, y] = slots[level - si - 1] ?? [0, 1.4];
    return { x, y: stackY(stack, si) + y, z: 0.02 };
  }
  return { x: 0, y: stackY(stack, level), z: 0 };
}

/** 一疊家具裡，第 level 層的底部高度 */
export function stackY(stack, level) {
  let y = 0;
  for (let k = 0; k < level && k < stack.length; k++) y += CATALOG_BY_ID[stack[k].i]?.top ?? 0;
  return y;
}

/**
 * 把 (x, z) 這一格第 level 層「連同上面疊的」整個搬到 (tx, tz) 那一格的最上面。
 * 可以的話直接改 items、回傳 null；不行回傳原因代碼。
 *   same：同一格　noStack：疊不上去　stackFull：疊太高　empty：那一層沒東西
 */
export function moveStack(items, x, z, level, tx, tz) {
  if (x === tx && z === tz) return 'same';
  const from = stackAt(items, x, z);
  const moving = from.slice(level);
  if (!moving.length) return 'empty';
  const to = stackAt(items, tx, tz);
  const sim = [...to];
  for (const m of moving) {
    if (!canAddTo(sim, m.i)) return sim.length >= MAX_STACK && !sim.some((it) => CATALOG_BY_ID[it.i]?.shelf) ? 'stackFull' : 'noStack';
    sim.push(m);
  }
  moving.forEach((it, k) => {
    it.x = tx;
    it.z = tz;
    it.l = to.length + k;
  });
  return null;
}

// ---------- 🏡 小木屋二樓 ----------
/** 二樓的格子用 z ≥ LOFT_Z 表示（z - LOFT_Z ＝ 從最後面數來第幾排，x 跟一樓一樣） */
export const LOFT_Z = 100;
/** 二樓前緣在哪（沒放大前的座標）；tentShapes.js 的 CABIN 也用這個 */
export const LOFT_FRONT = 0.2;
/** 二樓有幾排格子（帳篷越大，二樓也越大） */
export const loftRows = (grid) => Math.floor(((LOFT_FRONT + 2.4) * grid) / 6 / 0.8 + 1e-6);
export const isLoftCell = (z) => z >= LOFT_Z;
/** 這頂帳篷有沒有二樓 */
export const hasLoft = (home) => home?.shape === 'cabin' || home?.shape === 'treehouse' || home?.shape === 'houseboat' || home?.shape === 'machiya' || home?.shape === 'balloon'; // 🎈 熱氣球 // 🏯 緣日二層町屋也有二樓 // 🏡 雙層小木屋、🌳 私人樹屋、⛵ 船屋有二樓

// ---------- 帳篷擴建 ----------
/** 帳篷地板一開始 6×6 格，用松果一次擴一圈，最大 20×20 */
export const GRID_BASE = 6;
export const GRID_MAX = 20;
/** 擴建到 N×N 要多少松果（一次比一次貴；11 以後是要存很久的大目標） */
export const EXPAND_PRICES = { 7: 40, 8: 70, 9: 110, 10: 160, 11: 220, 12: 260, 13: 300, 14: 350, 15: 400, 16: 460, 17: 520, 18: 590, 19: 660, 20: 740 };
export const gridOf = (home) => Math.min(GRID_MAX, Math.max(GRID_BASE, Math.floor(Number(home?.grid) || GRID_BASE)));
/** 下一次擴建的價格（已經最大了回傳 null） */
export const expandPrice = (home) => EXPAND_PRICES[gridOf(home) + 1] ?? null;
/** 帳篷裡最多擺幾件（格子數＋疊放的額外空間） */
export const maxItems = (grid, loft = false) => Math.min(ITEMS_CAP, grid * grid + 24 + (loft ? grid * loftRows(grid) : 0));
/** 同一種家具最多買幾個（作者 12/1：原本 20 個太少 →「帳篷放得下幾件，就能買幾個」；牆面類至少 80） */
/**
 * 🟫🧱 作者 12/2「地墊、隔間牆也吃掉家具的額度」→ 三種各算各的：
 *   地墊（kind mat）：最多地板格數（有二樓再加二樓），剛好鋪滿
 *   隔間牆（kind wall）：12/11 起跟地墊一樣最多格子數（原本邊長 × 4，迷宮不夠用）
 *   其他家具、小東西：照原本 maxItems
 */
export const capKind = (f) => (f?.kind === 'mat' ? 'mat' : f?.kind === 'wall' ? 'wall' : 'main');
export const capOf = (grid, loft, kind) =>
  kind === 'mat' || kind === 'wall' ? grid * grid + (loft ? grid * loftRows(grid) : 0) : maxItems(grid, loft); // 🧱 12/11 迷宮：牆原本只有邊長 × 4（20×20 才 80 片）→ 跟地墊一樣，格子數
export const countKind = (items, kind) => (items ?? []).filter((it) => capKind(CATALOG_BY_ID[it.i]) === kind).length;
/** 這間帳篷還放不放得下這一種（照它是地墊、隔間牆還是一般家具分開算） */
export const roomFor = (home, id) => {
  const k = capKind(CATALOG_BY_ID[id]);
  return countKind(home?.items, k) < capOf(gridOf(home), hasLoft(home), k);
};
export const ownMax = (home, f) => {
  const k = capKind(f);
  return Math.max(k === 'wall' ? 80 : 20, capOf(gridOf(home), hasLoft(home), k));
};
/** 不管帳篷多大，最多擺幾件（太多手機會卡） */
export const ITEMS_CAP = 260;
/** 地墊、隔間牆、家具加起來最多幾件（一次整層送上來時檢查用） */
export const ALL_ITEMS_CAP = 1200; // 12/11：牆變多（家具 260＋地墊、牆各最多 400 多）
/** 每一格最多疊幾層（地墊＋家具＋小東西） */
export const MAX_STACK = 3;
/**
 * ♻️ 12/18 作者：家具可以回收，拿回原價 1 成（無條件捨去）
 *   月票、任務獎盃、禮物、手作的家具回收不給松果（月票每月可以免費挑、手作沒有松果價，避免拿來換松果）
 */
export const RECYCLE_RATE = 0.1;
export const recycleValue = (f) => (!f || f.pass || f.quest || f.trophy || f.gift || f.craft || !(f.price > 0) ? 0 : Math.floor(f.price * RECYCLE_RATE));
