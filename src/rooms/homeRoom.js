import { webLevel, nestSlots } from '../game/spiders.js';
import { createHomeChick } from './homeChick.js'; // 🐣 彩蛋節的小雞
import { createFishMesh, disposeFishMesh } from '../fishing/fishModel.js'; // 🫧 泡泡屋的魚
import * as THREE from 'three';
import { makeResolver, lowpoly, shadowAll } from './shared.js';
import { disposeFurniture, buildFurniture, FURNITURE_BY_ID, markShared } from '../game/furniture.js';
import { KOTATSU_SEATS } from '../game/furnitureKotatsu.js';
import { CATALOG_BY_ID, stackAt, stackY, stackOffset, gridOf, GRID_BASE, LOFT_Z, loftRows, isLoftCell, hasLoft, moveStack, DINE_SLOTS, ROUND_CX, canPutOnTop, canAddTo, roomFor } from '../game/furnitureCatalog.js';
import { DISH_BY_ID } from '../game/cooking.js';
import { dishPose, tableDish } from './tableDish.js';
import { styleOf, tentTexture } from '../game/tentStyles.js';
import { LOFT_COLOR, FLOOR_BY_ID, WALL_BY_ID, floorTexture, tinted } from '../game/homeDeco.js';
import { mergeFurniture, compactItem, fuseStill, isStill, showParts, dropMerged } from './furnBatch.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shapeOf, buildTentShell, buildTentFloor, tentBounds, tentDoorZ, CABIN } from '../game/tentShapes.js';
import { t } from '../i18n/i18n.js';
import { buildSpirit } from '../player/spirit.js';
import { TOWER } from '../game/newTentLighthouse.js'; // 🗼 燈塔的旋轉樓梯
import { parseSpirit } from '../game/spiritRules.js';

/**
 * 我的帳篷（home）：地板一開始 6×6 格，用松果擴建可以到 10×10（整頂帳篷跟著變大）。
 * 每格可以疊放家具（地墊→家具→小東西），規則在 furnitureCatalog.js。
 * 每個人的帳篷都用這個房間來顯示，進來時換上主人的擺設（setHome）。
 */
const CELL = 0.8;
const R = 3.8; // 帳篷半徑（鐘形帳、6×6 格時）

/** 第 (gx, gz) 格的中心（grid：這頂帳篷是幾格見方） */
export const cellCenter = (gx, gz, grid = GRID_BASE) => {
  const half = (grid * CELL) / 2;
  return { x: -half + CELL / 2 + gx * CELL, z: -half + CELL / 2 + gz * CELL };
};

const MER_FEB_KIND = new Set(['mer_tanghulu', 'mer_treasure', 'mer_tangyuan', 'mer_yam', 'mer_petalpile', 'mer_leafpile', 'mer_honey', 'mer_garden', 'mer_juice', 'mer_egg']);
const GADGET_HINT = {
  mer_tanghulu: ['🍡', '抽一串', '抽一串糖葫蘆'], // 🐻 12/23 熊老闆 1/29～2/26 新貨
  mer_treasure: ['💰', '招財', '摸摸聚寶盆'],
  mer_tangyuan: ['🍲', '攪一攪', '攪一攪湯圓'],
  mer_yam: ['🍠', '翻地瓜', '翻一翻地瓜'],
  mer_petalpile: ['🌸', '找熊老闆', '看看花瓣堆裡有誰'],
  mer_leafpile: ['🍁', '找熊老闆', '看看落葉堆裡有誰'],
  mer_honey: ['🍯', '拔出來', '幫熊老闆把頭拔出來'], // 🐻 12/25 熊老闆 3 月新貨
  mer_garden: ['🌷', '澆花', '請熊老闆澆花'],
  mer_juice: ['🍹', '榨果汁', '請熊老闆榨一杯果汁'],
  mer_egg: ['🐣', '搖一搖', '看看蛋裡有誰'],
  toastoven: ['🍞', '烤吐司', '用烤窯烤一片吐司'], // ⛺ 12/20 吐司麵包屋
  breadbasket: ['🥐', '聞一聞', '聞聞麵包香'],
  teastove: ['🫖', '泡茶', '用大茶爐泡一杯茶'], // 🫖 12/23 茶壺屋
  sugarjar: ['🍬', '加方糖', '丟一顆方糖'],
  trainlever: ['🚂', '發車', '拉下拉桿發車'], // 🚃 12/23 森林小火車
  ticketpunch: ['🎫', '剪票', '剪一張車票'],
  storybook: ['📖', '翻故事', '翻一頁大故事書'], // 📚 12/23 書本屋
  flybooks: ['🕊️', '叫書飛', '叫書飛起來'],
  lightwheel: ['🛞', '開燈', '轉舵輪，點亮燈塔'], // 🗼 12/23 燈塔小屋
  towerscope: ['🔭', '看星星', '用望遠鏡看星星'], // 12/29 先看星星，裡面再「改看海」
  raincloud: ['🌧️', '下雨', '請小雨雲下一場雨'], // ☁️ 3/1 雲朵屋
  bubblemachine: ['🫧', '吹泡泡', '打開泡泡機'], // 🫧 3/1 湖底泡泡屋
  pearlshell: ['🦪', '看珍珠', '打開珍珠貝'],
  starcord: ['⭐', '拉星星', '拉一下星星繩'], // 🌙 4/1 月亮屋
  orrery: ['🔭', '換季節', '轉星象儀，換一個季節的星空'],
  frogchoir: ['🐸', '請牠們唱', '請青蛙合唱團唱歌'], // 🐸 4/1 荷葉青蛙屋
  terusun: ['☀️', '拉娃娃', '拉一下晴天娃娃'],
  tuliplamp: ['🌷', '開花', '讓大鬱金香打開、合起來'], // 🌷 5/1 鬱金香小屋
  honeytap: ['🍯', '接蜂蜜水', '接一杯蜂蜜水'], // 🐝 5/1 蜂巢小屋
  teru: ['☀️', '搖一搖', '搖一搖晴天娃娃'], // 🌧️ 4/1 春雨系列
  onsenduck: ['🦆', '戳小鴨', '戳一下小鴨'], // ♨️ 12/24 開湯小木桶
  flocan: ['🚿', '澆水', '用澆水壺幫旁邊的花澆水'], // 💐 5/1 花店
  hydvase: ['💠', '換花色', '換繡球花的顏色'],
  balloonrope: ['🔥', '起飛', '拉繩子，讓熱氣球起飛'], // 🎈 12/23 熱氣球小屋
  radio: ['📻', '換歌', '轉收音機換一首歌'],
  guitar: ['🎸', '彈奏', '彈一段木吉他'],
  telescope: ['🔭', '看星星', '用望遠鏡看星星'],
  fridge: ['🧊', '冰箱', '打開小冰箱'],
  cook: ['🍳', '煮料理', '在家煮料理'],
  dine: ['🍽️', '坐下', '坐到餐桌旁'],
  // 11/07 家具小互動（作者確認的 12 種）
  book: ['📖', '翻書', '翻一本書'],
  clock: ['⏰', '看時間', '看看小鬧鐘'],
  globe: ['🌍', '轉一轉', '轉一下地球儀'],
  crystal: ['🔮', '占卜', '看看水晶球'],
  easel: ['🎨', '畫畫', '畫兩筆'],
  tea: ['🍵', '喝茶', '泡一杯茶喝'],
  plush: ['🧸', '抱抱', '抱一下'],
  chime: ['🎐', '搖一搖', '搖一下風鈴'],
  lamp: ['💡', '開關燈', '開燈／關燈'],
  glowtree: ['🌳', '換燈色', '換小樹燈的顏色'],
  pickle: ['🏺', '醃鹹蛋', '放鴨蛋、拿鹹鴨蛋'], // 🏺 12/15
  xmtree: ['🎄', '換燈色', '換聖誕樹燈的顏色'],
  snowglobe: ['❄️', '搖一搖', '搖一搖水晶球'],
  feed: ['🐟', '餵魚', '餵魚'],
  water: ['💧', '澆水', '澆澆水'],
  // 🎫 月票新家具（11/22）
  tv: ['📺', '開關電視', '開電視／關電視'],
  starlamp: ['🪩', '開關星空', '打開／關掉星空'],
  coffee: ['☕', '煮咖啡', '煮一杯咖啡'],
  photo: ['📸', '拍照', '在照片牆前拍一張'],
  nyfire: ['🎆', '點火', '點燃迷你煙火'], // 🎆 12/6 跨年：迷你桌面煙火筒
  gffeed: ['🐟', '餵金魚', '撒一點飼料給金魚'], // 🏮 緣日金魚缸
  ennyoyo: ['🎈', '彈一彈', '拉一下水風船'],
  enndaruma: ['🔴', '搖一搖', '輕輕推一下達摩'],
  carousel: ['🎠', '上發條', '轉緊發條'], // 🎠 3/1
  parrot: ['🦜', '鸚鵡', '看看鸚鵡'], // 🦜 3/15
  bughouse: ['🦋', '蟲屋', '看看蟲屋、放蟲蟲'], // 🦋 2/22
  spidernest: ['🕸️', '蜘蛛小窩', '看看蜘蛛'], // 🕸️ 2/22
  mount: ['🐟', '做標本', '把釣過的魚做成標本'], // 🐛 12/17 漏了這行 → 走近魚拓標本牆每一格都出錯，人整個卡住
};
/** 保險：以後有家具漏了提示，也只顯示「✨ 互動」，不會卡死 */
const gadgetHint = (id) => GADGET_HINT[id] ?? ['✨', '互動', '互動'];
/** 🪑 坐著會前後搖的椅子 */
const ROCKING = new Set(['rocking', 'mer_rocker', 'xm_reindeer', 'flo_chair']);
/** 家具 id → 小互動種類（沒有就是不能互動） */
export function gadgetKind(id) {
  if (['radio', 'guitar', 'telescope', 'fridge'].includes(id)) return id;
  if (CATALOG_BY_ID[id]?.cook) return 'cook'; // 🍳 瓦斯爐、灶台、小烤箱：在家煮料理
  if (CATALOG_BY_ID[id]?.dine) return 'dine'; // 🍽️ 餐桌：擺料理請客
  if (id === 'pass_gramophone' || id === 'pass_speaker') return 'radio'; // 📀 唱片機、🔊 喇叭：跟收音機一樣換歌
  if (id === 'pass_tv') return 'tv';
  if (id === 'pass_starlamp') return 'starlamp';
  if (id === 'pass_coffee') return 'coffee';
  if (id === 'ny_firework') return 'nyfire'; // 🎆 按 E 噴小火花
  if (id === 'enn_tank') return 'gffeed'; // 🏮 緣日金魚缸：按 E 餵金魚
  if (id === 'enn_yoyo') return 'ennyoyo'; // 🎈 水風船：彈一彈
  if (id === 'enn_daruma') return 'enndaruma'; // 🔴 達摩：搖一搖
  if (id === 'mer_lucky' || id === 'mer_fuku' || id === 'mer_kuji' || id === 'mer_mochi' || id === 'ny_rack') return id; // 🐻 招財熊老闆系列、🧧 福氣春聯燈籠架（main.js merJanGadget）
  if (MER_FEB_KIND.has(id)) return id; // 🐻 12/23 熊老闆 1/29～2/26 新貨
  if (id === 'pass_photowall') return 'photo';
  if (id === 'fish_mount') return 'mount'; // 🐟 魚拓標本牆：按 E 做標本
  if (id === 'pass_carousel') return 'carousel'; // 🎠 3/1
  if (id === 'prt_perch' || id === 'prt_cage') return 'parrot'; // 🦜 3/15
  if (id === 'spider_nest') return 'spidernest'; // 🕸️ 2/22
  if (id === 'bug_house') return 'bughouse'; // 🦋 2/22 蟲屋：按 E 放蟲
  if (id === 'pickle_jar') return 'pickle'; // 🏺 12/15 醃鹹蛋陶缸
  if (id === 'dry_tray') return 'dry'; // 🧺 12/19 竹篩曬盤
  if (id === 'jelly_glow') return 'lamp'; // 🪼 12/19 水母夜光燈：開關燈
  if (id === 'pass_jelly') return null; // 🪼 水母燈一直亮著
  if (id === 'pass_glowtree') return 'glowtree';
  if (id === 'box12_lux') return 'xmtree'; // 🌟 豪華聖誕樹：換燈色
  if (id === 'box12_globe') return 'snowglobe'; // ❄️ 搖一搖水晶球
  if (id === 'xm_cane') return 'lamp'; // 🍭 拐杖糖小燈：開關燈
  if (id === 'bookshelf' || id === 'books') return 'book';
  if (id === 'clock' || id === 'globe' || id === 'crystal' || id === 'easel') return id;
  if (id === 'teapot' || id === 'mug' || id === 'eu_teacart' || id === 'cn_teatable') return 'tea'; // 🍵 作者 11/30：下午茶推車、茶几和茶具也能喝茶
  if (id === 'onsen_tub') return 'onsenduck'; // ♨️ 開湯小木桶：戳小鴨
  if (id === 'rain_teru') return 'teru'; // ☀️ 晴天娃娃
  if (id === 'flo_can') return 'flocan'; // 🚿 5/1 花店澆水壺
  if (id === 'rain_vase') return 'hydvase'; // 💠 繡球花瓶
  if (id === 'chime' || id === 'shellchime') return 'chime';
  if (id.startsWith('tank')) return 'feed';
  const f = CATALOG_BY_ID[id];
  const cat = f?.style ? f.cat2 : f?.cat; // 🏮 風格系列（日系…）照原本那一類：燈可以開關、植物可以澆水
  if (cat === 'toy') return 'plush';
  if (cat === 'light') return 'lamp';
  if (cat === 'plant') return 'water';
  return null;
}
// 🍽️ 餐桌上的盤子、料理小圖示（圖示做成貼圖，同一種共用一張）
const PLATE_GEO = new THREE.CylinderGeometry(0.075, 0.06, 0.018, 16);
const PLATE_MAT = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
markShared(PLATE_GEO, PLATE_MAT); // 🧹 施工區 19：共用的盤子，清家具時留著
const dishSprites = new Map();
function dishSpriteMat(icon) {
  if (dishSprites.has(icon)) return dishSprites.get(icon);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.font = '50px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 32, 36);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: tex, depthWrite: false });
  markShared(m); // 料理小圖共用（快取），清家具時留著
  dishSprites.set(icon, m);
  return m;
}
/** 一般帳篷放大幾倍：讓牆到最外圈格子的距離維持 6×6 時的樣子（圓形帳看四個角） */
/** 🧱 12/11 作者「20×20 外面還有一圈不能擺」：牆離最外圈格子多遠（原本固定跟 6×6 一樣，長方形帳篷差不多 1 公尺） */
const WALL_GAP = 0.2;
function fitScale(sh, g) {
  const half = (g * CELL) / 2;
  const half0 = (GRID_BASE * CELL) / 2;
  // 帳篷不會比原本 6×6 的小（小帳篷樣子不變），變大時牆貼著格子走、只留 WALL_GAP
  if (sh.loft) {
    // 雙層：左牆離格子 1 格多一點（跟 6×6 一樣）、樓梯內側剛好在最右排格子邊上（6×6 時也重疊 0.1）
    // 12/11：二樓的排數（loftRows）是照這個比例算的，牆先不往內收
    const m = sh.W - half0;
    const over = half0 - CABIN.stairX0;
    const k = Math.max((half + sh.D - half0) / sh.D, (2 * half + m - over) / (sh.W + CABIN.stairX0));
    return { k, x: half - over - CABIN.stairX0 * k };
  }
  if (sh.kind === 'rect') return { k: Math.max(1, (half + WALL_GAP) / sh.W, (half + WALL_GAP) / sh.D), x: 0 };
  // 圓形帳篷：四個角離牆 WALL_GAP（圓形的四邊還是會有弧形的空地，格子是方的）
  return { k: Math.max(1, (half * Math.SQRT2 + WALL_GAP) / sh.R), x: 0 };
}
/** 按了以後裡面的零件會變的家具（福袋、籤筒、煙火⋯）：不合 */
const COMPACT_NO = new Set(['carousel', 'parrot', 'mer_tanghulu', 'mer_treasure', 'mer_tangyuan', 'mer_yam', 'mer_petalpile', 'mer_leafpile', 'mer_honey', 'mer_garden', 'mer_juice', 'mer_egg', 'mer_lucky', 'mer_fuku', 'mer_kuji', 'mer_mochi', 'ny_rack', 'nyfire', 'ennyoyo', 'enndaruma', 'xmtree', 'glowtree', 'snowglobe', 'tv', 'starlamp', 'photo', 'mount', 'bughouse', 'spidernest', 'pickle', 'dry']);
/** @param lite 手機、平板：不會動的家具合起來畫（furnBatch.js） */
export function createHomeRoom({ lite = false } = {}) {
  const group = new THREE.Group();
  group.name = 'home';
  const occluders = [];
  // 只畫內側：鏡頭在帳篷外也看得到裡面（像娃娃屋），布置時才看得清楚
  const canvas = new THREE.MeshStandardMaterial({ color: 0xe6d2ac, roughness: 1, side: THREE.BackSide });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xc9a874, roughness: 1, flatShading: true });
  const mats = {
    canvas,
    accent: accentMat,
    accentDouble: new THREE.MeshStandardMaterial({ color: 0xc9a874, roughness: 1, side: THREE.DoubleSide }),
    wood: lowpoly(0x7a5236),
    trim: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1, side: THREE.BackSide }),
    gills: new THREE.MeshStandardMaterial({ color: 0xead9bd, roughness: 1 }),
    // 🏡 小木屋：二樓地板（站在一樓時變半透明，才看得到底下）、閣樓的床和地毯
    loft: new THREE.MeshStandardMaterial({ color: 0x8a5e3a, roughness: 1, flatShading: true, transparent: true }),
    bed: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1 }),
    pillow: new THREE.MeshStandardMaterial({ color: 0xe8a0a8, roughness: 1 }),
    rug: new THREE.MeshStandardMaterial({ color: 0xb5655a, roughness: 1 }),
    windowIn: new THREE.MeshBasicMaterial({ color: 0x2a3a6a }),
  };
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x8a6644, roughness: 1, flatShading: true });
  const plankMat = new THREE.MeshBasicMaterial({ color: 0x6b4a30 });

  // 帳篷本體＋地板：換造型時整組重蓋
  const shell = new THREE.Group();
  group.add(shell);
  let floor = null;
  let shapeKey = null;
  let grid = GRID_BASE;
  let scale = 1; // 擴建後整頂帳篷放大的倍數（前後左右）
  let scaleY = 1; // 高度放大的倍數（作者 11/18：20×20 進去覺得人物變小了 → 高度不要跟著等比例放大，只長高一點點）
  let offX = 0; // 雙層小屋整間往右挪多少（右邊留樓梯）
  let lightBase = 9;
  const bounds = [tentBounds('bell'), { type: 'rect', minX: -0.6, maxX: 0.6, minZ: 2.6, maxZ: R + 0.2 }];
  const entrance = { to: 'forest_main', x: 0, z: R - 0.05, r: 0.5, label: t('回到營火') };
  const spawn = { x: 0, z: 2.75, ry: Math.PI, camYaw: 0.25, camPitch: 0.62 };
  let shellUpdate = null; // ❄️ 雪屋窗外飄雪之類的動畫
  let shellBody = null;
  let shellGadgets = []; // ⛺ 帳篷本身的小互動
  let shellSeats = []; // 🚃 帳篷自帶的座位
  let shellWatch = []; // ☁️ 每幀看有沒有人躺在這裡
  let fishKey = null; // 🫧 泡泡屋：現在游的是哪幾條魚
  let shellSolids = []; // 🚃 帳篷自帶、會擋路的東西
  function buildShape(id, g = GRID_BASE, frame = 'gold', plus = false) {
    const sh = shapeOf(id);
    const key = `${sh.id}|${g}|${sh.id === 'stardome' ? frame : ''}|${plus ? 1 : 0}`;
    if (key === shapeKey) return;
    shapeKey = key;
    grid = g;
    // 擴建後放大的倍數：原本整頂帳篷照格數等比例放大，邊邊的空地也跟著變大（20×20 時離牆快 3 公尺，作者 11/14：格子沒到最外面）
    // → 一般帳篷改成「格子＋固定的邊」：牆跟最外圈格子的距離永遠跟 6×6 時一樣
    //   雙層的（小木屋、船屋、樹屋）樓梯靠右牆、二樓前緣都跟著比例算，先維持原本的放大方式
    //   雙層的（小木屋、船屋）：右邊要留樓梯 → 整間往右挪 offX，左牆、前後牆跟格子的距離一樣維持 6×6 的樣子（樹屋有樹幹，先照舊）
    const fit = sh.id === 'treehouse' ? { k: g / GRID_BASE, x: 0 } : fitScale(sh, g);
    const k = (scale = fit.k);
    const ky = (scaleY = Math.min(k, 1 + (k - 1) * 0.22));
    offX = fit.x;
    shell.position.x = offX;
    for (const c of shell.children) c.traverse((o) => o.geometry?.dispose());
    shell.clear();
    // 奇數格時正中間那格要能擺東西，就不放中柱
    const noPole = g % 2 === 1;
    const body = buildTentShell(sh.id, mats, { noPole, frame, plus });
    shellBody = body;
    shellUpdate = body.userData.update ?? null;
    // ⛺ 12/20 帳篷本身的小互動（吐司麵包屋的烤窯…）：位置跟著擴建放大
    // 🫖 12/23 fix：擴建後離牆的距離不變（圓形看離中心多遠，方形看哪一邊靠牆）
    const pin = (x, z) => {
      if (sh.kind === 'rect') {
        const one = (v, h) => (h - Math.abs(v) < 1.6 ? Math.sign(v) * (h * k - (h - Math.abs(v))) : v * k);
        return { x: one(x, sh.W), z: one(z, sh.D) };
      }
      const r = Math.hypot(x, z) || 1;
      const f = (sh.R * k - (sh.R - r)) / r;
      return { x: x * f, z: z * f };
    };
    shellGadgets = (body.userData.gadgets ?? []).map((q) => {
      const p = q.fix ? pin(q.x, q.z) : { x: q.x * k, z: q.z * k };
      return { id: q.id, item: '', x: p.x + offX + (q.dx ?? 0), z: p.z + (q.dz ?? 0), loft: !!q.loft, mesh: q.mesh, shell: true };
    });
    const pinned = (q) => {
      const p = pin(q.x, q.z);
      return { x: p.x + offX + q.dx, z: p.z + q.dz };
    };
    shellSeats = (body.userData.seats ?? []).map((q) => ({ ...pinned(q), y: q.y + (q.loft ? CABIN.loftY * ky : 0), a: q.a, sleep: !!q.sleep, mover: q.mover, float: !!q.float, loft: !!q.loft, star: q.star }));
    shellWatch = (body.userData.watch ?? []).map((q) => ({ q, r: q.r, ...pinned(q) })); // ☁️ 雲朵床：有人躺就飄起來
    fishKey = null; // 🫧 換了帳篷：魚重新放
    shellSolids = (body.userData.solids ?? []).map((q) => ({ ...pinned(q), r: q.r, loft: q.loft }));
    for (let i = gadgets.length - 1; i >= 0; i--) if (gadgets[i].shell) gadgets.splice(i, 1);
    gadgets.push(...shellGadgets);
    body.userData.fit?.(k, ky); // 🗼 燈塔：後牆的開口寬度固定
    body.scale.set(k, ky, k);
    body.traverse((o) => {
      if (o.userData.pole) o.scale.set(1 / k, 1, 1 / k); // 中柱維持原本的粗細
      if (o.userData.fix) {
        if (o.userData.fix !== 'size') {
          const p = pin(o.position.x, o.position.z);
          o.position.set(p.x / k, o.position.y, p.z / k);
        }
        o.scale.set(1 / k, 1 / ky, 1 / k);
      }
      // 二樓欄杆、扶手（作者 11/19：2F 欄杆很高）：維持原本離地板的高度、粗細
      if (o.userData.railOff != null) {
        o.position.y = CABIN.loftY + o.userData.railOff / ky;
        o.scale.set(o.geometry.parameters.width > 1 ? 1 : 1 / k, 1 / ky, o.geometry.parameters.depth > 0.5 ? 1 : 1 / k);
      }
      if (o.userData.handOff != null) o.position.y = CABIN.loftY / 2 + o.userData.handOff / ky;
      // 🪵 二樓前緣的橫樑：厚度、深度維持原本的樣子，前面貼齊二樓地板邊
      if (o.userData.loftEdge) {
        o.scale.set(1, 1 / ky, 1 / k);
        o.position.y = CABIN.loftY - 0.12 / ky;
        o.position.z = CABIN.loftFront - 0.11 / k;
      }
    });
    shell.add(body);
    floor = buildTentFloor(sh.id, floorMat);
    // 🪵 二樓地板的花色跟一樓同樣大小：貼圖座標照整間的位置算
    const slab = body.getObjectByName('loft');
    if (slab) {
      const p = slab.geometry.attributes.position;
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) (uv[i * 2] = (p.getX(i) + slab.position.x + sh.W) / (sh.W * 2)), (uv[i * 2 + 1] = (sh.D - p.getZ(i) - slab.position.z) / (sh.D * 2));
      slab.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    floor.scale.set(k, k, 1);
    floor.receiveShadow = true;
    shell.add(floor);
    const halfX = (sh.kind === 'rect' ? sh.W : sh.R) * k;
    for (let i = -40; i <= 39; i++) {
      const x = i * 0.8 + 0.4;
      if (Math.abs(x) > halfX - 0.05) continue;
      const cut = Math.max(0, Math.abs(x) - (sh.W - (sh.corner ?? 0)) * k); // 🎈 圓角的地板：木板縫短一點
      const len = sh.kind === 'rect' ? (sh.D * k - (sh.corner && cut ? sh.corner * k - Math.sqrt(Math.max(0, (sh.corner * k) ** 2 - cut ** 2)) : 0)) * 2 : Math.sqrt(Math.max(0, (sh.R * k - 0.05) ** 2 - x * x)) * 2;
      const plank = new THREE.Mesh(new THREE.PlaneGeometry(0.015, len), plankMat);
      plank.rotation.x = -Math.PI / 2;
      plank.position.set(x, 0.004, 0);
      plank.userData.plank = true;
      shell.add(plank);
    }
    shadowAll(shell);
    floor.castShadow = false;
    // 走動範圍、門口、燈的高度跟著造型和大小
    const door = (tentDoorZ(sh.id) + 0.05) * k - 0.05;
    const b = tentBounds(sh.id);
    bounds[0] =
      b.type === 'rect'
        ? { type: 'rect', minX: -sh.W * k + 0.2 + offX, maxX: sh.W * k - 0.2 + offX, minZ: -sh.D * k + 0.2, maxZ: sh.D * k + 0.2 } // 12/13 迷宮：最外圈的走道靠牆那邊 0.3 太多（貼牆那一格走不過）→ 0.2
        : { type: 'circle', r: sh.R * k - 0.35 };
    // 🗼 塔的入口走道（後牆中間）
    towerZ = sh.tower ? -sh.R * k - TOWER.back : null;
    bounds.length = 2;
    if (towerZ != null) bounds.push({ type: 'rect', minX: -1.0, maxX: 1.0, minZ: towerZ + 0.35, maxZ: towerZ + 2.3 });
    // 出口放在門外一點：要真的走出門才算，不會被擠一下就跑出去
    bounds[1].minZ = door - 1.0;
    bounds[1].maxZ = door + 0.55;
    entrance.z = door + 0.15;
    entrance.r = 0.4;
    entrance.x = offX;
    bounds[1].minX = offX - 0.6;
    bounds[1].maxX = offX + 0.6;
    spawn.z = door - 1.0; // 從門口往裡面一步，免得一進來就踩到出口
    spawn.x = offX;
    light.position.y = sh.light * ky;
    bulb.position.y = sh.light * ky;
    bulb.visible = !['balloon', 'cloud', 'bubble', 'moonhouse', 'froghouse', 'tuliphouse', 'hivehouse'].includes(sh.id); // 🎈 熱氣球有火爐；☁️🫧 天花板是天空、湖水，不掛燈泡
    light.distance = 9 * k;
    lightBase = 9 * k ** 1.5;
    hasPole = (sh.id === 'bell' || sh.id === 'circus') && !noPole;
    loftShape = sh.loft ? sh : null;
    level = 0;
    // 布置用的格線跟著格數
    gridLines.geometry.dispose();
    group.remove(gridLines);
    const vis = gridLines.visible;
    gridLines = new THREE.GridHelper(g * CELL, g, 0xffd28a, 0xffd28a);
    gridLines.position.y = 0.03;
    gridLines.material.transparent = true;
    gridLines.material.opacity = 0.55;
    gridLines.visible = vis;
    group.add(gridLines);
    // 二樓的格線（只有小木屋）
    if (loftGrid) {
      loftGrid.geometry.dispose();
      group.remove(loftGrid);
      loftGrid = null;
    }
    if (sh.loft) {
      const rows = loftRows(g);
      const half = (g * CELL) / 2;
      const pts = [];
      for (let i = 0; i <= g; i++) pts.push(-half + i * CELL, 0, -half, -half + i * CELL, 0, -half + rows * CELL);
      for (let j = 0; j <= rows; j++) pts.push(-half, 0, -half + j * CELL, half, 0, -half + j * CELL);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      loftGrid = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.7 }));
      loftGrid.position.y = CABIN.loftY * scaleY + 0.03;
      loftGrid.renderOrder = 5; // 跟亮格一樣，不要被半透明的二樓地板蓋掉
      group.add(loftGrid);
    }
    showGrid();
  }
  let loftGrid = null;
  let underLoft = false; // 站在一樓、在二樓底下（二樓家具先藏起來）
  let lastUnder = false; // 上一幀算出來的（重畫家具時用）
  function showGrid() {
    gridLines.visible = building && buildFloor === 1;
    if (loftGrid) loftGrid.visible = building && buildFloor === 2;
    hideUpper();
  }
  /**
   * 🏡 雙層小木屋／船屋：布置一樓時，二樓的東西（閣樓地板、欄杆、扶手、屋頂、二樓家具）先藏起來，
   * 鏡頭移到邊邊才不會被擋住（作者 11/15：平板布置一樓被二樓的樑擋住）
   */
  function hideUpper() {
    const hide = building && buildFloor === 1 && !!loftShape;
    const top = CABIN.loftY * scaleY - 0.25;
    if (hide) shell.updateMatrixWorld(true);
    shell.traverse((o) => {
      if (!o.isMesh || o === floor) return;
      if (hide) {
        const up = o.userData.loftRail || new THREE.Box3().setFromObject(o).min.y > top;
        if (up && o.visible) (o.visible = false), (o.userData.upHidden = true);
      } else if (o.userData.upHidden) (o.visible = true), (o.userData.upHidden = false);
    });
    for (const m of furnitureGroup.children) {
      const c = m.userData.cell;
      if (!c) continue;
      if (hide && isLoftCell(c.z)) (m.visible = false), (m.userData.upHidden = true);
      else if (m.userData.upHidden) (m.visible = true), (m.userData.upHidden = false);
    }
  }
  let hasPole = true;
  /** 🏡 小木屋才有二樓：0＝一樓、1＝樓梯上、2＝二樓 */
  let loftShape = null;
  let level = 0;
  /**
   * 🗼 燈塔（12/23）：塔在後牆外面，level 0＝一樓、1＝旋轉樓梯上、2＝瞭望台
   *   在樓梯上位置由「爬了幾弧度」climbed 決定；往上推就往上爬（Player.js → climb）
   *   從走道走進塔裡就自動踏上第一階；剛踏上去的那一小段距離慢慢補（tOff），不會瞬間跳
   */
  let towerZ = null;
  let climbed = 0;
  const tOff = { x: 0, z: 0 };
  const TAU = Math.PI * 2;
  const towerXZ = (phi, r) => ({ x: Math.sin(phi) * r, z: towerZ + Math.cos(phi) * r });
  function setClimb(pos, a) {
    climbed = a;
    level = 1;
    const p = towerXZ(TOWER.phi0 + a, TOWER.walk);
    tOff.x = pos.x - p.x;
    tOff.z = pos.z - p.z;
  }
  function towerResolve(pos, r) {
    if (building && level) {
      level = 0;
      pos.set(0, 0, towerZ + 2.6);
    }
    if (level === 0) {
      baseResolve(pos, r);
      if (pos.z < towerZ + 0.85) setClimb(pos, 0);
      pos.y = 0;
      if (level === 0) return;
    }
    if (level === 1) {
      tOff.x *= 0.86;
      tOff.z *= 0.86;
      const p = towerXZ(TOWER.phi0 + climbed, TOWER.walk);
      pos.set(p.x + tOff.x, (climbed / TOWER.sweep) * TOWER.H, p.z + tOff.z);
      return;
    }
    // 瞭望台：扇形範圍；從右邊走回樓梯
    const dx = pos.x;
    const dz = pos.z - towerZ;
    const phi = (Math.atan2(dx, dz) + TAU) % TAU;
    const d = Math.hypot(dx, dz);
    if (phi < TOWER.deck0 && phi > 0.6 && d > 0.45) {
      setClimb(pos, TOWER.sweep - 0.12);
      return;
    }
    const p = towerXZ(clamp(phi < 0.6 ? TAU : phi, TOWER.deck0, TOWER.deck1 - 0.2), clamp(d, 0.4, TOWER.r - 0.42));
    pos.set(p.x, TOWER.H, p.z);
  }
  /** move：搖桿（y＝往上推）；回傳要面向哪裡 */
  function climb(move, dist, yaw) {
    const phi = TOWER.phi0 + climbed;
    const tx = Math.cos(phi); // 往上爬的方向
    const tz = -Math.sin(phi);
    let dir = 0;
    if (Math.abs(move.y) >= Math.abs(move.x) * 0.8) dir = Math.sign(move.y);
    else dir = Math.sign((tx * Math.cos(yaw) - tz * Math.sin(yaw)) * move.x);
    if (!dir) return { face: null };
    climbed += (dir * dist) / TOWER.walk;
    if (climbed >= TOWER.sweep) {
      climbed = TOWER.sweep;
      level = 2;
      const p = towerXZ(TOWER.deck0 + 0.12, TOWER.walk); // 站進瞭望台一點，才不會又踩回樓梯
      lastPos.x = p.x;
      lastPos.z = p.z;
    } else if (climbed <= 0) {
      climbed = 0;
      level = 0;
      lastPos.x = 0.6;
      lastPos.z = towerZ + 0.95;
    }
    return { face: Math.atan2(tx * dir, tz * dir) };
  }
  /** 二樓的家具（站在二樓才會擋路） */
  const colliders2 = [];
  const swimmers = [];
  const rockingChairs = []; // 🪑 小搖椅（有人坐就搖）
  const swingers = []; // 🪺 吊籃椅的籃子（一直輕輕晃，有人坐晃大一點）
  /** ✨ 精靈家具：{ kind: nest|swing|toy, m, seat, local, res（住在這裡的小精靈）, busy（主人身邊那隻正在玩）, loft } */
  const spSpots = [];
  const tickers = []; // 🎄 會自己動的家具（豪華聖誕樹的燈、小火車、壁爐的火、水晶球的雪）
  const _sv = new THREE.Vector3();
  const _cam = new THREE.Vector3();
  let feedUntil = 0; // 🐟 剛餵過魚：游快一點
  /** 可以坐、躺的位置；rest＝現在坐在哪（{ x, y, z, kind, actions }） */
  const seats = [];
  let rest = null;
  const _restP = new THREE.Vector3(); // 🪑 坐在會動的家具上：每幀算座位現在在哪（不 new）
  /**
   * 🐛 12/5 玩家回報（門口鞦韆坐上去不會跟著搖）→ 屋內同類一起修：小搖椅、麋鹿搖搖馬（整件前後搖）、
   *   吊籃椅、月亮吊床（裡面標 sway 的那組在晃）→ 座位記住「會動的那一塊」，坐的人跟著它一起動
   */
  const moverOf = (x, z, lv) => {
    const m = furnitureGroup.children.find((o) => o.userData.cell?.x === x && o.userData.cell?.z === z && o.userData.layer === lv);
    if (!m) return null;
    if (rockingChairs.includes(m)) return m;
    let sw = null;
    m.traverse((o) => !sw && (o.userData.sway || o.userData.ride) && (sw = o));
    return sw;
  };
  let lastPos = { x: 0, y: 0, z: 0 };
  const _tickPos = new THREE.Vector3();
  /** 離自己最近、按 E 可以坐的家具 */
  /** 🎵 有小功能的家具（按 E）：收音機、木吉他、望遠鏡、小冰箱；小暖爐坐在旁邊會暖暖的 */
  const gadgets = [];
  const stoves = [];
  const nearGadget = () => {
    let best = null;
    let bd = 0.95;
    for (const s of gadgets) {
      if (s.loft !== level >= 2) continue;
      const d = Math.hypot(lastPos.x - s.x, lastPos.z - s.z);
      if (d < bd) [best, bd] = [s, d];
    }
    return best ? { ...best, d: bd } : null;
  };
  /** 先看座位，再看小功能家具（哪個近用哪個） */
  const nearUse = () => {
    const s = nearSeat();
    const g = nearGadget();
    if (s && (!g || Math.hypot(lastPos.x - s.x, lastPos.z - s.z) <= g.d)) return { seat: s };
    return g ? { gadget: g } : null;
  };
  /** 🍽️ 這張餐桌上有沒有擺料理 */
  /** 🍲 火鍋：每 0.4 秒數一次幾個人圍著坐（煙、泡泡變多；剛坐滿 6 人就飄紙花） */
  let potT = 0;
  const _pot = new THREE.Vector3();
  const potAt = (m) => m.localToWorld(_pot.set(ROUND_CX, 0.26, 0));
  const countPots = (seated) => {
    potT = 0.4;
    for (const m of tickers) {
      const h = m.userData.hotpot;
      if (!h) continue;
      const n = Math.min(6, seated?.(potAt(m), 1) ?? 0);
      if (n === 6 && h.people < 6) h.party();
      h.people = n;
    }
  };
  const dineHasDish = (cell) => !!cell && (home?.dine?.[`${cell.x},${cell.z}`]?.length ?? 0) > 0;
  /** 🍵 坐著的位置旁邊（1.4 公尺內、同一層）有沒有茶具 */
  const teaNear = () => {
    if (!rest) return null;
    let best = null;
    let bd = 1.4;
    for (const g of gadgets) {
      if (g.id !== 'tea' || g.loft !== (level >= 2)) continue;
      const d = Math.hypot(rest.sx - g.x, rest.sz - g.z);
      if (d < bd) [best, bd] = [g, d];
    }
    return best;
  };
  const nearSeat = () => {
    let best = null;
    let bd = 1.65;
    for (const s of seats) {
      if (s.loft !== level >= 2) continue;
      const d = Math.hypot(lastPos.x - s.x, lastPos.z - s.z);
      if (d < bd && d < (s.reach ?? 0.95)) [best, bd] = [s, d]; // reach：大浴池比較寬，站在旁邊就能進去
    }
    return best;
  };
  /** 布置時正在擺哪一層：1 一樓、2 二樓 */
  let buildFloor = 1;
  let building = false;
  /** 🎠 高的家具（tall 公尺）：往上量到屋頂、二樓地板有多高，不夠就整個縮小（最小七成） */
  const fitTall = (m, tall) => {
    shell.updateWorldMatrix(true, true);
    m.updateWorldMatrix(true, false);
    const o = m.children[0];
    const rc = new THREE.Raycaster();
    const up = new THREE.Vector3(0, 1, 0);
    let k = 1;
    for (const [x, z, need] of [[0, 0, tall], [0.85, 0, 2.35], [-0.85, 0, 2.35], [0, 0.85, 2.35], [0, -0.85, 2.35]]) {
      rc.set(m.localToWorld(new THREE.Vector3(o.position.x + x, 0.5, o.position.z + z)), up);
      rc.far = 4;
      const h = rc.intersectObject(shell, true).find((q) => q.object.isMesh && q.object.visible);
      if (h) k = Math.min(k, (h.distance + 0.5 - 0.04) / need);
    }
    m.userData.fitK = k = Math.max(0.7, k);
    o.scale.setScalar(k);
  };
  /** 某一格的中心（二樓的格子多一個高度） */
  const cellPos = (x, z) => {
    if (isLoftCell(z)) {
      const c = cellCenter(x, z - LOFT_Z, grid);
      return { x: c.x, z: c.z, y: CABIN.loftY * scaleY };
    }
    const c = cellCenter(x, z, grid);
    return { x: c.x, z: c.z, y: 0 };
  };

  // 燈：帳篷頂一顆暖黃燈＋淡淡的環境光
  const light = new THREE.PointLight(0xffd9a0, 9, 9, 1.4);
  const lightColor = light.color.clone();
  const WARM = new THREE.Color(0xff9a50);
  let warmK = 0;
  light.position.set(0, 3.0, 0);
  group.add(light);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
  bulb.position.copy(light.position);
  group.add(bulb);
  group.add(new THREE.HemisphereLight(0xffe8cc, 0x3a2a1c, 0.55));

  // ---- 布置模式用的格線與選取框 ----
  let gridLines = new THREE.GridHelper(GRID_BASE * CELL, GRID_BASE, 0xffd28a, 0xffd28a);
  gridLines.position.y = 0.03;
  gridLines.material.transparent = true;
  gridLines.material.opacity = 0.55;
  gridLines.visible = false;
  group.add(gridLines);
  const selector = new THREE.Mesh(
    new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92),
    new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  selector.rotation.x = -Math.PI / 2;
  selector.position.y = 0.035;
  // 12/8 作者「手機二樓按地上格子，亮亮的提示有些角度看不到」：二樓地板的材質一直是半透明的（一樓時要變淡），
  //   three.js 半透明的東西照「離鏡頭遠近」排順序畫；二樓地板是一大塊，某些角度它的中心比亮格更近 → 後畫、把亮格蓋掉。
  //   亮格、格線固定最後畫
  selector.renderOrder = 6;
  selector.visible = false;
  group.add(selector);

  shadowAll(group);

  // ---- 家具 ----
  const diceSets = []; // 🎲 屋裡的迷你桌遊組
  const furnitureGroup = new THREE.Group();
  group.add(furnitureGroup);
  const colliders = [{ x: 0, z: 0, r: 0.12 }]; // 中柱
  const baseResolve = makeResolver(colliders, bounds); // bounds[1]：門口走道
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /**
   * 走動＋高度：一般帳篷就是平地；小木屋多了樓梯和二樓（位置用沒放大前的座標算，再乘上放大倍數）
   * 一樓碰到樓梯側面會被擋住，要從最下面那一階走上去
   */
  function resolveCollision(pos, r) {
    // 坐著／躺著：固定在家具上
    if (rest) {
      if (rest.actions.state === rest.kind || (rest.kind === 'sofa' && rest.actions.state === 'eat')) {
        if (rest.mover?.parent) pos.copy(rest.mover.localToWorld(_restP.copy(rest.local))); // 🪑 跟著搖椅、吊籃一起動
        if (rest.ride && rest.mover.parent) rest.actions.restFace = rest.actions.player.rotationY = yawOf(rest.mover); // 🎠 臉跟著木馬轉
        else pos.set(rest.x, rest.y, rest.z);
        return;
      }
      if (rest.back) (pos.x = rest.back.x), (pos.z = rest.back.z); // 🛁 大浴池：起身回到剛剛站的地方，不會卡在池子裡
      rest = null;
    }
    lastPos = pos;
    if (towerZ != null) return towerResolve(pos, r);
    if (!loftShape) {
      baseResolve(pos, r);
      pos.y = 0;
      return;
    }
    const k = scale;
    const C = CABIN;
    const W = loftShape.W;
    const D = loftShape.D;
    const sx0 = C.stairX0 + 0.12;
    const sx1 = C.stairX1 - 0.12;
    let ux = (pos.x - offX) / k;
    let uz = pos.z / k;
    const inStairX = ux > C.stairX0 - 0.1 && ux < C.stairX1 + 0.1;
    if (level === 0) {
      baseResolve(pos, r);
      if (loftShape.corner) roundCorner(pos);
      ux = (pos.x - offX) / k;
      uz = pos.z / k;
      if (ux > C.stairX0 - 0.15 && uz > C.loftFront && uz < C.stairBottom) {
        if (uz > C.stairBottom - 0.45) level = 1; // 從最下面一階走上去
        else pos.x = (C.stairX0 - 0.15) * k + offX; // 樓梯側面：擋住
      }
    }
    if (level === 1) {
      ux = clamp(ux, sx0, sx1);
      if (uz > C.stairBottom) level = 0;
      else if (uz < C.loftFront) level = 2;
      pos.x = ux * k + offX;
    }
    if (level === 2) {
      ux = clamp(ux, -W + 0.3, W - 0.3);
      uz = clamp(uz, -D + 0.3, inStairX ? C.loftFront + 0.2 : C.loftFront - 0.1);
      if (inStairX && uz > C.loftFront) level = 1;
      pos.x = ux * k + offX;
      pos.z = uz * k;
      if (loftShape.corner) roundCorner(pos);
      // 二樓的家具擋路
      for (const c of colliders2) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + r;
        if (d < min && d > 1e-4) {
          pos.x = c.x + (dx / d) * min;
          pos.z = c.z + (dz / d) * min;
        }
      }
    }
    const ramp = clamp((C.stairBottom - pos.z / k) / (C.stairBottom - C.loftFront), 0, 1);
    pos.y = (level === 2 ? C.loftY : level === 1 ? ramp * C.loftY : 0) * scaleY;
    // 站在一樓、而且在二樓底下：二樓地板變半透明，看得到自己
    // 作者 11/24：擴建後（20×20 放大快 3 倍）離二樓前緣 2 公尺多就變透明，看起來二樓懸空 → 改用實際距離 0.6 公尺
    const under = level === 0 && pos.z < C.loftFront * k + 0.6;
    const want = building ? (buildFloor === 1 ? 0.15 : 1) : under ? 0.25 : 1;
    mats.loft.opacity += (want - mats.loft.opacity) * 0.2;
    mats.loft.depthWrite = mats.loft.opacity > 0.9;
    // 二樓地板變透明時，二樓的家具也先藏起來（作者 11/21：從一樓往上看，家具像浮在半空中）
    const hideLoftFurn = !building && under;
    lastUnder = hideLoftFurn;
    if (hideLoftFurn !== underLoft) setUnderLoft(hideLoftFurn);
  }
  /** 🎈 四個角是圓的：不要走出牆外 */
  function roundCorner(pos) {
    const c = loftShape.corner * scale;
    const dx = Math.abs(pos.x - offX) - (loftShape.W * scale - c);
    const dz = Math.abs(pos.z) - (loftShape.D * scale - c);
    const d = Math.hypot(dx, dz);
    const max = c - 0.25;
    if (dx <= 0 || dz <= 0 || d <= max) return;
    pos.x -= Math.sign(pos.x - offX) * dx * (1 - max / d);
    pos.z -= Math.sign(pos.z) * dz * (1 - max / d);
  }
  function setUnderLoft(on) {
    underLoft = on;
    if (fused) fused.loft.visible = !on;
    for (const o of shellBody?.userData.loftStuff ?? []) o.visible = !on; // 🎈 二樓自帶的座位
    for (const m of furnitureGroup.children) {
      const c = m.userData.cell;
      if (!c || !isLoftCell(c.z)) continue;
      if (underLoft && m.visible) (m.visible = false), (m.userData.underHidden = true);
      else if (!underLoft && m.userData.underHidden) (m.visible = true), (m.userData.underHidden = false);
    }
  }
  /**
   * ⚡ 作者 12/2「地墊、隔間牆另外算」之後可能鋪滿整片 → 一樓的地墊、隔間牆（不會動的）同一種材質合成一塊畫
   *   （13×13 鋪滿 169 張地墊＋52 片牆，原本多畫 700 次，合起來只多十幾次）
   *   布置模式時拆開（拖曳、選取要一件一件），布置完再合
   */
  let batch = null;
  let fused = null; // ⚡ 12/22 手機平板：所有不會動的家具（furnBatch.js）
  let parked = null; // 重畫時先收著，家具沒變就直接拿回來用
  function unbatch() {
    if (fused) {
      furnitureGroup.remove(fused.group);
      showParts(fused);
      dropMerged(parked);
      parked = fused;
      fused = null;
    }
    if (batch) {
      furnitureGroup.remove(batch);
      batch.traverse((o) => o.isMesh && o.geometry.dispose());
      batch = null;
    }
    for (const m of furnitureGroup.children) if (m.userData.batched) (m.userData.batched = false), (m.visible = true);
  }
  function rebatch() {
    unbatch();
    if (building) return;
    if (lite) {
      const still = furnitureGroup.children.filter((m) => m.userData.cell && m.userData.reuseKey && !gadgetKind(m.userData.item) && !rockingChairs.includes(m));
      fused = mergeFurniture(still, furnitureGroup, (m) => isLoftCell(m.userData.cell.z), parked);
      if (parked && fused?.group !== parked.group) dropMerged(parked);
      parked = null;
      if (fused) {
        fused.loft.visible = !underLoft;
        furnitureGroup.add(fused.group);
        return;
      }
    }
    const list = furnitureGroup.children.filter((m) => {
      const c = m.userData.cell;
      const k = CATALOG_BY_ID[m.userData.item]?.kind;
      return c && !isLoftCell(c.z) && (k === 'mat' || k === 'wall') && !m.userData.tick;
    });
    if (list.length < 8) return; // 少的時候不用合
    furnitureGroup.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(furnitureGroup.matrixWorld).invert();
    const buckets = new Map();
    for (const m of list) {
      let moving = false;
      m.traverse((o) => (o.userData.swim || o.userData.sway) && (moving = true));
      if (moving) continue;
      m.traverse((o) => {
        if (!o.isMesh || !o.visible || Array.isArray(o.material) || o.isInstancedMesh) return;
        const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        const key = o.material.uuid;
        const b = buckets.get(key) ?? { mat: o.material, list: [] };
        b.list.push(g);
        buckets.set(key, b);
      });
      m.visible = false;
      m.userData.batched = true;
    }
    batch = new THREE.Group();
    for (const { mat, list: gl } of buckets.values()) {
      const common = Object.keys(gl[0].attributes).filter((k) => gl.every((g) => g.attributes[k]));
      for (const g of gl) for (const k of Object.keys(g.attributes)) if (!common.includes(k)) g.deleteAttribute(k);
      const merged = gl.length === 1 ? gl[0] : mergeGeometries(gl, false);
      for (const g of gl) if (g !== merged) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.receiveShadow = true;
      batch.add(mesh);
    }
    furnitureGroup.add(batch);
  }
  /** 遠端玩家的高度（不知道他走哪一層，用上一次的高度猜） */
  function heightAt(x, z, prevY = 0) {
    // 🗼 塔裡：同一個位置可能在地上、第一圈、第二圈、瞭望台 → 挑離上一次高度最近的
    if (towerZ != null) {
      const dz = z - towerZ;
      if (Math.hypot(x, dz) > TOWER.r) return 0;
      const phi = (Math.atan2(x, dz) + TAU) % TAU;
      let best = dz > 0.6 || phi < TOWER.phi0 + 0.15 || phi > 5.2 ? 0 : 99; // 走道、第一階前面：可能還在地上
      const tryY = (y) => Math.abs(y - prevY) < Math.abs(best - prevY) && (best = y);
      for (const a of [phi - TOWER.phi0, phi - TOWER.phi0 + TAU]) if (a >= 0 && a <= TOWER.sweep) tryY((a / TOWER.sweep) * TOWER.H);
      if (phi >= TOWER.deck0 - 0.05 && phi <= TOWER.deck1) tryY(TOWER.H);
      return best === 99 ? 0 : best;
    }
    if (!loftShape) return 0;
    const k = scale;
    const C = CABIN;
    const ux = (x - offX) / k;
    const uz = z / k;
    if (ux > C.stairX0 - 0.1 && uz > C.loftFront && uz < C.stairBottom && (prevY > 0.05 || uz > C.stairBottom - 0.5)) {
      return clamp((C.stairBottom - uz) / (C.stairBottom - C.loftFront), 0, 1) * C.loftY * scaleY;
    }
    if (uz <= C.loftFront && prevY > C.loftY * scaleY * 0.5) return C.loftY * scaleY;
    return 0;
  }
  /**
   * 🪑 別人坐在／躺在／站在家具上時的高度（作者 11/30「喝茶後人物掉落」「彈簧床人物高低不同」）：
   *   伺服器只傳平面位置 → 找最近的座位，用跟自己這邊一樣的家具高度
   */
  /** 🎠 會動的座位現在面向哪 */
  const yawOf = (o) => Math.atan2(o.matrixWorld.elements[8], o.matrixWorld.elements[10]);
  const _spot = new THREE.Vector3();
  /** 🎠 別人坐在旋轉木馬上：跟著那匹馬走（伺服器只記他坐在哪一匹） */
  const remoteSpot = (x, z) => {
    const q = seats.find((s) => s.ride && Math.hypot(s.x - x, s.z - z) < 0.3);
    if (!q?.mover.parent) return null;
    q.mover.localToWorld(_spot.set(0, 0, 0));
    _spot.ry = yawOf(q.mover);
    return _spot;
  };
  const seatNear = (x, z, baseY = 0) => {
    let best = null;
    let bd = 0.45;
    for (const q of seats) {
      const d = Math.hypot(q.x - x, q.z - z) + Math.abs(q.y - baseY) * 0.2; // 二樓、一樓疊在一起時：挑高度接近的
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  };
  heightAt.seat = (x, z, baseY = 0) => {
    const q = seatNear(x, z, baseY);
    return q ? q.y + (q.float ? q.mover.position.y : 0) : null; // ☁️ 雲朵床飄起來，躺著的朋友也跟著飄
  };
  /** ♨️ 別人坐的是不是暖桌（RemotePlayers 換成縮在棉被裡的姿勢） */
  heightAt.kotatsu = (x, z, baseY = 0) => !!seatNear(x, z, baseY)?.kotatsu;
  /** 🚿 別人是不是站在淋浴間裡（RemotePlayers 用站的姿勢） */
  heightAt.shower = (x, z, baseY = 0) => seatNear(x, z, baseY)?.bathKind === 'shower';
  buildShape('bell');

  let home = { items: [] };
  let mine = false;

  /** 換帳篷風格：帆布顏色＋花樣、門簾、地板 */
  function applyStyle(id) {
    const st = styleOf(id);
    // 🎨 作者 12/2：屋裡的牆壁可以另外換（外面看到的還是花色那一套）
    const wo = tinted(WALL_BY_ID[home?.deco?.w ?? ''], home?.deco?.wc); // 🎨 有調色的話換上那個顏色
    const ws = wo?.style ? { ...st, id: `wall_${wo.id}`, pattern: null, ink: null, ...wo.style } : st;
    const tex = tentTexture(ws);
    canvas.map = tex;
    canvas.color.set(tex ? 0xffffff : ws.canvas);
    canvas.needsUpdate = true;
    accentMat.color.set(st.accent);
    mats.accentDouble.color.set(st.accent);
    applyFloor(st);
  }
  /** 🎨 地板：顏色或花色；有花色時木板縫線藏起來 */
  function applyFloor(st = styleOf(home?.style)) {
    applyLoft();
    const fo = tinted(FLOOR_BY_ID[home?.deco?.f ?? ''], home?.deco?.fc);
    const tex = floorTexture(fo);
    if (tex) tex.repeat.set(grid / 2, grid / 2);
    floorMat.map = tex;
    floorMat.color.setHex(tex ? 0xffffff : fo?.color ?? st.floor);
    floorMat.needsUpdate = true;
    const planks = !tex && (!fo?.color || fo.planks);
    shell.traverse((o) => o.userData.plank && (o.visible = planks));
  }

  /** 🪵 二樓地板：自己選的顏色、花色（跟一樓分開；沒選＝原本的木頭色） */
  function applyLoft() {
    const fo = tinted(FLOOR_BY_ID[home?.deco?.f2 ?? ''], home?.deco?.f2c);
    const tex = floorTexture(fo);
    if (tex) tex.repeat.set(grid / 2, grid / 2);
    if (mats.loft.map !== tex) (mats.loft.map = tex), (mats.loft.needsUpdate = true);
    mats.loft.color.setHex(tex ? 0xffffff : fo?.color ?? LOFT_COLOR);
  }

  /**
   * @param keep 同一個帳篷重新整理（有人按讚、訪客進出、家具更新）：保留在幾樓、坐／躺的位置。
   *             以前會把 level 設回 0，在二樓躺床的人會掉到一樓（還維持躺姿）
   */
  function setHome(h, isMine, keep = false) {
    if (selBox) {
      dropSelBox(); // 🧹 施工區 19：選取框的線也要釋放
      selTop = null;
    }
    if (drag) {
      // 重畫家具：拖到一半的影子先收掉（影子的材質是複製出來的，要釋放）
      group.remove(drag.ghost);
      disposeGhost(drag.ghost);
      for (const m of drag.hidden ?? []) m.visible = true;
      drag = null;
      selector.material.color.set(0xffd28a);
    }
    const prev = keep ? { level, rest, shape: loftShape?.id ?? null, tower: towerZ != null } : null;
    home = h ?? { items: [] };
    for (const s of Object.values(home.salt ?? {})) s.until ??= Date.now() + s.ms; // 🧴 入浴劑還剩多久
    mine = !!isMine;
    level = 0;
    applyStyle(home.style);
    // ⚡ 作者 11/27「電腦布置移動、編輯很卡」：原本每動一件，整個帳篷的家具全部重做一次（還沒清掉舊的）
    //   → 沒變的家具（同一件、同顏色）直接拿來重用，只做新的；用不到的舊家具從顯示卡記憶體清掉
    const rackSig = JSON.stringify(home.rack ?? null);
    // 🐟 魚拓標本牆：照擺放的順序，第 1 面牆掛第 1～3 個標本、第 2 面掛第 4～6 個
    const mountWalls = (home.items ?? []).filter((it) => it.i === 'fish_mount');
    const mountsFor = (it) => {
      const k = Math.max(0, mountWalls.indexOf(it));
      return (home.mounts ?? []).slice(k * 3, k * 3 + 3);
    };
    // 🦋 蟲屋：第 1 間住第 1～5 隻、第 2 間住第 6～10 隻…
    const bugHouses = (home.items ?? []).filter((it) => it.i === 'bug_house');
    const bugsFor = (it) => {
      const k = Math.max(0, bugHouses.indexOf(it)) * 5;
      return (home.bugH ?? []).slice(k, k + 5);
    };
    nestSlots(home.items); // 🕸️ 每個小窩固定住哪一隻
    // 🦜 沒帶出門的鸚鵡：照擺放順序站上去（棲木 2 隻、鳥籠 1 隻）
    const roost = new Map();
    let rn = 0;
    for (const it of home.items ?? []) if (it.i === 'prt_perch' || it.i === 'prt_cage') roost.set(it, (home.prt ?? []).slice(rn, (rn += it.i === 'prt_perch' ? 2 : 1)));
    const reuse = new Map();
    unbatch(); // 🧹 施工區 19：合成的地墊／隔間牆先拆掉（只丟合成的幾何，不要動到家具自己的材質）
    for (const c of furnitureGroup.children) {
      const k = c.userData.reuseKey;
      if (k) {
        // 住在家具上的小精靈：重畫後會重新放，舊的先拿下來（不然重用的家具上會疊好幾隻）
        const sp = [];
        c.traverse((o) => o.userData.homeSpirit && sp.push(o));
        for (const o of sp) o.parent?.remove(o);
        (reuse.get(k) ?? reuse.set(k, []).get(k)).push(c);
      }
      else disposeFurniture(c); // 餐桌上的盤子等：每次重做
    }
    furnitureGroup.clear();
    underLoft = false; // 重畫後下一幀再判斷一次要不要藏二樓家具
    buildShape(home.shape, gridOf(home), home.frame);
    // 🫧 泡泡屋：玻璃外面游主人釣過的魚（伺服器給 home.fd：[[魚, 大小]…]；魚沒變就不重做）
    const swim = shellBody?.userData.setFish;
    const fk = JSON.stringify(home.fd ?? []);
    if (swim && fk !== fishKey) {
      fishKey = fk;
      swim((home.fd ?? []).map(([f, cm]) => ({ f, k: clamp(0.42 + cm / 190, 0.45, 1.05) })), (f) => createFishMesh(f), disposeFishMesh);
    }
    applyFloor(); // 格子數可能變了：地板花色重新算大小、木板縫線照現在的地板
    colliders.length = hasPole ? 1 : 0;
    if (hasPole) colliders[0] = { x: 0, z: 0, r: 0.12 };
    colliders.push(...shellSolids.filter((q) => !q.loft).map((q) => ({ ...q })));
    // 🌳 私人樹屋：穿過屋子的樹幹（左後角），一樓、二樓都擋
    if (loftShape?.id === 'treehouse') {
      const trunk = { x: (-loftShape.W + 0.75) * scale, z: (-loftShape.D + 0.75) * scale, r: 0.55 * scale };
      colliders.push(trunk);
    }
    const cells = new Map();
    colliders2.length = 0;
    colliders2.push(...shellSolids.filter((q) => q.loft).map((q) => ({ ...q }))); // 🎈 二樓自帶的座位
    if (loftShape?.id === 'treehouse') colliders2.push({ x: (-loftShape.W + 0.75) * scale, z: (-loftShape.D + 0.75) * scale, r: 0.5 * scale }); // 二樓也有樹幹
    swimmers.length = 0;
    rockingChairs.length = 0;
    swingers.length = 0;
    spSpots.length = 0;
    tickers.length = 0;
    seats.length = 0;
    seats.push(...shellSeats);
    diceSets.length = 0;
    gadgets.length = 0;
    gadgets.push(...shellGadgets);
    stoves.length = 0;
    rest = null;
    const rows2 = loftShape && hasLoft(home) ? loftRows(grid) : 0;
    for (const it of home.items ?? []) {
      if (!FURNITURE_BY_ID[it.i] || it.x >= grid) continue;
      if (isLoftCell(it.z) ? it.z - LOFT_Z >= rows2 : it.z >= grid) continue;
      const k = `${it.x},${it.z}`;
      if (!cells.has(k)) cells.set(k, { x: it.x, z: it.z });
    }
    for (const { x, z } of cells.values()) {
      const stack = stackAt(home.items, x, z).filter((it) => FURNITURE_BY_ID[it.i]);
      const c = cellPos(x, z);
      stack.forEach((it, lv) => {
        const mts = it.i === 'fish_mount' ? mountsFor(it) : null;
        const pk = (it.i === 'pickle_jar' && home.pk > 0) || (it.i === 'dry_tray' && home.dk > 0) ? 1 : 0; // 🏺 醃好了、🧺 曬好了 → 冒 ✨
        const gf = it.i === 'enn_tank' ? home.gfTank ?? [] : null; // 🏮 緣日金魚缸：帶回家的金魚
        const bh = it.i === 'bug_house' ? bugsFor(it) : null;
        const sn = it.i === 'spider_nest' ? home.spN?.[it.n] ?? null : undefined;
        const snK = sn === undefined ? '' : `|${sn ? [sn.id, sn.sh, sn.nm, webLevel(sn.n), sn.p].join() : '-'}`;
        const dc = it.i === 'pass_gramophone' ? home.disc || 0 : 0; // 📀 唱盤顏色（主人選的，家裡的唱片機都一樣）
        const rk = `${it.i}|${it.c ?? 0}|${it.fish ?? ''}|${rackSig}${mts ? `|${JSON.stringify(mts)}` : ''}${pk ? '|pk' : ''}${gf ? `|${gf.join(',')}` : ''}${bh ? `|${JSON.stringify(bh)}` : ''}${snK}${roost.has(it) ? `|${roost.get(it).join(',')}` : ''}${dc ? `|disc${dc}` : ''}`;
        const m = reuse.get(rk)?.pop() ?? buildFurniture(it.i, { disc: dc, rack: home.rack, color: it.c, fish: it.fish, mounts: mts, ready: pk, gf, bugs: bh, nest: sn, birds: roost.get(it) });
        m.userData.reuseKey = rk;
        if (lite) fuseStill(m, `${it.i}|${it.c ?? 0}${dc ? `|${dc}` : ''}`); // ⚡ 12/28 新的大件家具：每件合成一塊
        if (lite && !COMPACT_NO.has(gadgetKind(it.i)) && (ROCKING.has(it.i) || m.userData.tick || gadgetKind(it.i) || !isStill(m))) compactItem(m, { lamp: gadgetKind(it.i) === 'lamp' }); // ⚡ 會動、可以互動的：自己裡面合
        m.visible = true;
        m.userData.upHidden = m.userData.underHidden = false;
        // 展示櫃裡的東西：跟著櫃子的方向排在架子上
        const o = stackOffset(stack, lv);
        const base = stack.find((x) => CATALOG_BY_ID[x.i]?.shelf);
        const ba = base && o.x ? (base.r ?? 0) * (Math.PI / 2) : 0;
        m.position.set(c.x + o.x * Math.cos(ba) + o.z * Math.sin(ba), c.y + o.y, c.z - o.x * Math.sin(ba) + o.z * Math.cos(ba));
        m.rotation.y = (it.r ?? 0) * (Math.PI / 2);
        m.userData.cell = { x, z };
        m.userData.item = it.i;
        m.userData.layer = lv; // ✋ 拖曳布置：點到第幾層，就拖那一層（連同上面疊的）
        furnitureGroup.add(m);
        if (it.i === 'q_dice') diceSets.push(m); // 🎲 旁邊有人坐就玩起來（ui/diceParty.js）
        m.traverse((o) => o.userData.swim && swimmers.push(o));
        if (ROCKING.has(it.i)) {
          m.rotation.order = 'YXZ'; // 🪑 小搖椅：沿著椅子自己的前後方向搖
          rockingChairs.push(m);
        }
        m.traverse((o) => o.userData.sway && swingers.push({ o, m }));
        if (m.userData.riders) fitTall(m, 2.98); // 🎠 二樓地板下面、斜屋頂旁邊：縮一點才不會穿出去
        if (m.userData.tick) tickers.push(m);
        if (m.userData.spSpot) {
          let seat = null;
          m.traverse((o) => o.userData.spSwing && (seat = o));
          const sp = m.userData.spSpot;
          let key = `${x},${z},${it.i}`; // 給別人的畫面找同一件家具（作者 11/20：小精靈去玩大家都看得到）
          while (spSpots.some((q) => q.key === key)) key += '+';
          spSpots.push({ key, kind: CATALOG_BY_ID[it.i]?.spot ?? 'nest', m, seat, local: seat ? new THREE.Vector3(0, -0.4, 0) : new THREE.Vector3(sp.x, sp.y, sp.z), res: null, busy: false, loft: isLoftCell(z), ph: Math.random() * 6 });
        }
      });
      // 門口那條走道（最前排中間）的家具不擋路，免得把門堵住出不去
      // 🛋️ 可以坐、躺的家具（按 E）
      stack.forEach((it) => {
        const gk = gadgetKind(it.i);
        if (gk) gadgets.push({ id: gk, item: it.i, nth: it.i === 'bug_house' ? bugHouses.indexOf(it) : it.i === 'spider_nest' ? it.n : 0, x: c.x, z: c.z, cell: { x, z }, loft: isLoftCell(z), mesh: furnitureGroup.children.find((o) => o.userData.cell?.x === x && o.userData.cell?.z === z && o.userData.item === it.i) });
        if (it.i === 'stove' || it.i === 'box12_fire') stoves.push({ x: c.x, z: c.z, loft: isLoftCell(z) }); // 🔥 聖誕壁爐也暖暖的
      });
      stack.forEach((it, lv) => {
        const f = CATALOG_BY_ID[it.i];
        // 🍽️ 餐桌的椅子：每張椅子一個座位，面向桌子；坐著按 E 可以吃桌上的料理
        if (f?.chairs) {
          const a0 = (it.r ?? 0) * (Math.PI / 2);
          const ca = Math.cos(a0);
          const sa = Math.sin(a0);
          const y0 = c.y + stackY(stack, lv) + (f.chairY ?? 0.24);
          for (const [dx, dz] of f.chairs) {
            const wx = c.x + dx * ca + dz * sa;
            const wz = c.z - dx * sa + dz * ca;
            const fx = f.round ?? dx; // 🍲 圓桌（round＝桌子中心 x）：圍一圈的圓凳都面向桌子中心
            const tx = c.x + fx * ca; // 椅子正前方的桌子那一點（面向它）
            const tz = c.z - fx * sa;
            seats.push({ x: wx, z: wz, y: y0, a: Math.atan2(tx - wx, tz - wz), sleep: false, loft: isLoftCell(z), dine: { x, z, hotpot: !!f.hotpot }, kotatsu: !!f.kotatsu }); // ♨️ 暖桌：坐下縮進棉被
          }
        }
        // 🛁 2/1 浴室系列：每個人一個位置（bathAt）
        if (f?.bathAt) {
          const a0 = (it.r ?? 0) * (Math.PI / 2);
          const ca = Math.cos(a0);
          const sa = Math.sin(a0);
          for (const [dx, dz, dr] of f.bathAt) seats.push({ x: c.x + dx * ca + dz * sa, z: c.z - dx * sa + dz * ca, y: c.y + stackY(stack, lv) + f.bathY, a: a0 + dr, sleep: false, loft: isLoftCell(z), bath: f.bathKind === 'soak', bathKind: f.bathKind, cell: { x, z }, item: it.i, reach: f.wide ? 1.65 : 1.05 });
        }
        // 🎠 旋轉木馬：每匹馬一個座位（x、z 是停著時的位置，坐上去跟著馬走）
        if (f?.rideAt) {
          const m = furnitureGroup.children.find((o) => o.userData.cell?.x === x && o.userData.cell?.z === z && o.userData.item === it.i);
          const a0 = (it.r ?? 0) * (Math.PI / 2);
          const ca = Math.cos(a0);
          const sa = Math.sin(a0);
          const k = m?.userData.fitK ?? 1;
          f.rideAt.map(([dx, dz, dr]) => [0.4 + (dx - 0.4) * k, -0.4 + (dz + 0.4) * k, dr]).forEach(([dx, dz, dr], i) => m && seats.push({ mover: m.userData.riders[i], ride: true, x: c.x + dx * ca + dz * sa, z: c.z - dx * sa + dz * ca, y: c.y + stackY(stack, lv) + 0.76 * k, a: a0 + dr, sleep: false, loft: isLoftCell(z), reach: 1.4 }));
        }
        if (f?.seat == null) return;
        const a = (it.r ?? 0) * (Math.PI / 2);
        // 🎫 月票新家具（11/22）：座位可以離格子中心一點（seatX 往右、seatZ 往前）、轉個方向（seatRot）
        const sx0 = f.seatX ?? 0;
        const sz0 = f.seatZ ?? 0;
        const mover = moverOf(x, z, lv); // 🪑 會搖、會晃的家具
        seats.push({
          mover,
          x: c.x + sx0 * Math.cos(a) + sz0 * Math.sin(a),
          z: c.z - sx0 * Math.sin(a) + sz0 * Math.cos(a),
          y: c.y + stackY(stack, lv) + f.seat,
          a: a + (f.seatRot ?? 0),
          sleep: !!f.sleep,
          bounce: !!f.bounce,
          vanity: !!f.vanity,
          bath: !!f.bath,
          swing: /swing/.test(f.id), // 🛞 輪胎鞦韆（12/7 稱號）
          piano: !!f.piano,
          loft: isLoftCell(z),
        });
        // 🛋️ 兩格寬的家具（雙人小沙發）：右邊那一格再一個座位
        if (f.wide && f.seat2 !== false) seats.push({ mover, x: c.x + f.wide * Math.cos(a), z: c.z - f.wide * Math.sin(a), y: c.y + stackY(stack, lv) + f.seat, a, sleep: false, loft: isLoftCell(z) });
      });
      const list = isLoftCell(z) ? colliders2 : colliders;
      const doorLane = !isLoftCell(z) && z === grid - 1 && Math.abs(c.x) < 0.85;
      if (doorLane) continue;
      // 🧱 隔間牆：沿著格子那一邊排一條很薄的小圓，擋住穿越
      //   12/13 作者迷宮卡住：原本 3 顆半徑 0.13、往格子裡凸 → 一格寬的走道只剩 0.46，角色直徑 0.7 擠不過（轉角會卡死）
      //   → 貼在格子最邊上（lz -0.4）、9 顆半徑 0.03：走道約 0.74，比角色寬；牆的樣子不變、一樣穿不過
      for (const it of stack) {
        const f = CATALOG_BY_ID[it.i];
        if (f?.kind !== 'wall' || f.walk) continue;
        const a = (it.r ?? 0) * (Math.PI / 2);
        for (let lx = -0.4; lx <= 0.4 + 1e-6; lx += 0.1) {
          const lz = -0.4;
          list.push({ x: c.x + lx * Math.cos(a) + lz * Math.sin(a), z: c.z - lx * Math.sin(a) + lz * Math.cos(a), r: 0.03 });
        }
      }
      // 📷 作者 11/30「照片網牆前面有空氣牆」：貼在格子後面的薄牆（照片網牆）→ 只擋後面那一條，前面可以走到牆邊
      for (const it of stack) {
        const f = CATALOG_BY_ID[it.i];
        if (!f?.backWall) continue;
        const a = (it.r ?? 0) * (Math.PI / 2);
        const w = f.wide ?? 0;
        for (let lx = -0.12; lx <= w + 0.12 + 1e-6; lx += 0.17) { // 牆的寬度：模型往右挪 0.4，左右各到 -0.13～0.93
          const lz = -0.4;
          list.push({ x: c.x + lx * Math.cos(a) + lz * Math.sin(a), z: c.z - lx * Math.sin(a) + lz * Math.cos(a), r: 0.1 });
        }
      }
      if (stack.some((it) => !CATALOG_BY_ID[it.i]?.walk && !CATALOG_BY_ID[it.i]?.backWall && CATALOG_BY_ID[it.i]?.kind !== 'wall')) list.push({ x: c.x, z: c.z, r: 0.34 });
      // 比較長的家具（床）：後面再擋半格；比較寬的（雙人小沙發）：右邊再擋一格
      for (const it of stack) {
        const a = (it.r ?? 0) * (Math.PI / 2);
        const L = CATALOG_BY_ID[it.i]?.long;
        if (L) list.push({ x: c.x - L * Math.sin(a), z: c.z - L * Math.cos(a), r: 0.3 });
        const Wd = CATALOG_BY_ID[it.i]?.backWall ? 0 : CATALOG_BY_ID[it.i]?.wide; // 📷 照片網牆：上面已經擋過後面那條
        if (Wd) list.push({ x: c.x + Wd * Math.cos(a), z: c.z - Wd * Math.sin(a), r: 0.34 });
        if (Wd && L) list.push({ x: c.x + Wd * Math.cos(a) - L * Math.sin(a), z: c.z - Wd * Math.sin(a) - L * Math.cos(a), r: 0.34 }); // 2×2（錦鯉池）
      }
    }
    for (const arr of reuse.values()) for (const m of arr) disposeFurniture(m); // 🧹 這次沒用到的舊家具清掉
    // 🍽️ 餐桌上擺的料理（跟著餐桌那一格，拖曳時一起搬）
    for (const [k, list] of Object.entries(home.dine ?? {})) {
      if (!list?.length) continue;
      const [x, z] = k.split(',').map(Number);
      const stack = stackAt(home.items, x, z);
      const lv = stack.findIndex((it) => CATALOG_BY_ID[it.i]?.dine);
      if (lv < 0) continue;
      const it = stack[lv];
      const slots = DINE_SLOTS[it.i] ?? [];
      const c = cellPos(x, z);
      const a = (it.r ?? 0) * (Math.PI / 2);
      const y = c.y + stackY(stack, lv) + (CATALOG_BY_ID[it.i]?.dineY ?? 0.445); // ♨️ 暖桌比較矮（dineY）
      list.forEach((dishId, i) => {
        const sl = slots[i];
        if (!sl) return;
        const g = new THREE.Group();
        // 🍽️ 12/29 作者：擺的就是那道菜的立體模型（連自己的盤子、碗）；載不到才用以前的白盤子＋小圖示
        tableDish(dishId).then((m) => {
          if (!g.parent) return; // 載好之前桌子又重蓋了、或已經離開
          if (m) {
            const q = dishPose(it.i, i);
            m.scale.setScalar(q.s);
            m.rotation.y = a + q.ry;
            return void g.add(m);
          }
          const sp = new THREE.Sprite(dishSpriteMat(DISH_BY_ID[dishId]?.icon ?? '🍲'));
          sp.scale.setScalar(0.17);
          sp.position.y = 0.08;
          g.add(new THREE.Mesh(PLATE_GEO, PLATE_MAT), sp);
        });
        g.position.set(c.x + sl[0] * Math.cos(a) + sl[1] * Math.sin(a), y, c.z - sl[0] * Math.sin(a) + sl[1] * Math.cos(a));
        g.userData.cell = { x, z };
        g.userData.item = 'plate';
        g.userData.layer = lv;
        furnitureGroup.add(g);
      });
    }
    if (prev) {
      if ((loftShape && prev.shape === loftShape.id) || (towerZ != null && prev.tower)) level = prev.level;
      const r = prev.rest;
      if (r && r.actions.state === r.kind) {
        // 找回同一個座位重新接上；那件家具被收掉了才起身
        const s = seats.find((q) => Math.abs(q.x - r.sx) < 0.02 && Math.abs(q.z - r.sz) < 0.02 && Math.abs(q.y - r.y) < 0.02 && (q.piano ? 'piano' : q.bounce ? 'bounce' : q.sleep ? 'sleep' : 'sofa') === r.kind);
        if (s) rest = r;
        else r.actions.stop();
      }
    }
    placeHomeSpirits();
    chick.set(home.ck); // 🐣
    rebatch(); // ⚡ 地墊、隔間牆合成一起畫
    hideUpper(); // 布置一樓時，二樓家具重畫後也要藏
    // 作者 11/22：在二樓底下擺料理（家具重畫）會一瞬間看到二樓家具 → 重畫完馬上照剛剛的狀態藏起來，不等下一幀
    if (keep && lastUnder) setUnderLoft(true);
  }

  /** 小精靈占用一件精靈家具（鞦韆會盪）；done() 讓出來、alive() 家具還在不在 */
  function useSpot(s) {
    s.busy = true;
    return {
      key: s.key,
      kind: s.kind,
      pos: (v) => (s.seat ?? s.m).localToWorld(v.copy(s.local)),
      done: () => (s.busy = false),
      alive: () => spSpots.includes(s),
    };
  }

  // ---------- 🏡 12/18 精靈在家裡遊蕩（作者 12/16 代辦 1；取代 11/16「一件家具住一隻、不會動」） ----------
  //   🪜 12/25 作者「改二樓也能上去」：有二樓的帳篷，偶爾沿著樓梯飛上去、飛下來，兩層的精靈家具都會去玩（w.up＝在二樓）
  //   收起來的小精靈（home.sps，最多 8 隻）在家裡散步：繞開家具和牆，偶爾停下來，輪流去「空的」精靈家具玩一陣子（小窩睡、鞦韆盪、玩具旁跳）
  //   朋友來也看得到（每個人的畫面自己走，位置不會一模一樣）；主人身邊那隻要去玩時，遊蕩的會讓位
  //   ⚡ 手機：每幀只算 8 隻的位置；不 new 東西
  const WANDER_MAX = 8;
  const WANDER_Y = 0.55; // 飄在地上多高
  const WANDER_SPEED = 0.55; // 公尺／秒，慢慢逛
  const wanderers = []; // { o, base（大小）, x, z, tx, tz, mode: idle|walk|go|play, t, spot, ph }
  let wanderSig = '';
  const _wv = new THREE.Vector3();
  const insideGround = (x, z, R) => {
    const b = bounds[0];
    return b.type === 'rect' ? x > b.minX + R && x < b.maxX - R && z > b.minZ + R && z < b.maxZ - R : Math.hypot(x, z) < b.r - R;
  };
  /** 二樓的地板範圍（樓梯那個洞在前緣外面，不會走到） */
  const insideLoft = (x, z, R) => {
    if (!loftShape) return false;
    const [hw, hd, k] = [loftShape.W * scale, loftShape.D * scale, (loftShape.corner ?? 0) * scale];
    const ax = Math.abs(x - offX);
    if (ax > hw - 0.1 - R || z < -hd + 0.1 + R || z > CABIN.loftFront * scale - 0.1 - R) return false;
    return !(ax > hw - k && z < -hd + k) || Math.hypot(ax - hw + k, z + hd - k) < k - 0.1 - R; // 🎈 圓角
  };
  const inside = (x, z, R, up) => (up ? insideLoft : insideGround)(x, z, R);
  const groundFree = (x, z, R = 0.25, up = false) => inside(x, z, R, up) && (up ? colliders2 : colliders).every((c) => Math.hypot(x - c.x, z - c.z) > c.r + R);
  const wanderY = (up) => WANDER_Y + (up ? CABIN.loftY * scaleY : 0);
  /** 🪜 換樓層：先飛到樓梯口，再沿著樓梯上去（下來） */
  const stairPt = (w, top) => {
    w.tx = ((CABIN.stairX0 + CABIN.stairX1) / 2) * scale + offX;
    w.tz = top ? CABIN.loftFront * scale - 0.45 : CABIN.stairBottom * scale + 0.3;
  };
  function wanderFly(w) {
    w.mode = 'fly';
    w.leg = 0;
    stairPt(w, w.up);
  }
  function randFree(up = false) {
    if (up) {
      for (let i = 0; i < 24; i++) {
        const x = offX + (Math.random() * 2 - 1) * loftShape.W * scale;
        const z = (-loftShape.D + Math.random() * (loftShape.D + CABIN.loftFront)) * scale;
        if (groundFree(x, z, 0.25, true)) return _wv.set(x, 0, z);
      }
      return null;
    }
    const b = bounds[0];
    for (let i = 0; i < 24; i++) {
      const x = b.type === 'rect' ? b.minX + Math.random() * (b.maxX - b.minX) : (Math.random() * 2 - 1) * b.r;
      const z = b.type === 'rect' ? b.minZ + Math.random() * (b.maxZ - b.minZ) : (Math.random() * 2 - 1) * b.r;
      if (groundFree(x, z)) return _wv.set(x, 0, z);
    }
    return null;
  }
  /** 精靈家具在帳篷裡的位置（x、z） */
  const spotXZ = (sp) => group.worldToLocal((sp.seat ?? sp.m).localToWorld(_wv.copy(sp.local)));
  /** 從家具上下來（回到地上繼續逛） */
  function wanderLeave(w) {
    const sp = w.spot;
    w.spot = null;
    if (sp) {
      if (sp.res?.w === w) sp.res = null;
      if (sp.claim === w) (sp.claim = null), (sp.busy = false);
    }
    if (w.o.parent && w.o.parent !== group) {
      w.o.getWorldPosition(_wv);
      group.add(w.o);
      group.worldToLocal(_wv);
      w.x = _wv.x;
      w.z = _wv.z;
    }
    w.o.rotation.set(0, 0, 0);
    w.o.scale.setScalar(w.base);
    w.o.userData.setFace?.('happy');
    w.mode = 'idle';
    w.t = 1 + Math.random() * 2;
  }
  // ---------- 💕 12/18 作者：家裡的小精靈也會互相玩（「兩隻兩隻互動」「多隻一起跳舞」「更多變化」） ----------
  //   停下來時偶爾約別隻，一起飛到中間的空地，玩完各自再去逛或玩家具。玩法隨機：
  //   hug 面對面跳＋冒愛心→繞圈圈｜chase 你追我跑繞圈｜bump 碰碰頭彈開｜dance 3～5 隻圍一圈跳舞（♪）
  //   ⚡ 手機：特效圖每種字只做一次、6 個重複用；每幀不 new
  const MEET = {
    hug: { fx: '💕', t: [8, 13], r: 0.24 },
    chase: { fx: '✨', t: [6, 9], r: 0.3 },
    bump: { fx: '💫', t: [5, 7], r: 0.26 },
    dance: { fx: '♪', t: [10, 15], r: 0.34 },
  };
  const meetTex = new Map(); // 字 → 圖（第一次用到才做）
  let meetFx = null;
  let meetFxNext = 0;
  function glyphTex(ch) {
    if (meetTex.has(ch)) return meetTex.get(ch);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g2 = c.getContext('2d');
    g2.font = '48px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    g2.textAlign = 'center';
    g2.textBaseline = 'middle';
    g2.fillStyle = ch === '♪' ? '#ffe9a8' : '#ff8fb8';
    g2.fillText(ch, 32, 36);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    meetTex.set(ch, tex);
    return tex;
  }
  function meetPuff(ch, x, y, z) {
    if (!meetFx) {
      meetFx = [];
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(ch), transparent: true, depthWrite: false }));
        sp.scale.setScalar(0.18);
        sp.visible = false;
        sp.renderOrder = 7;
        sp.userData.life = 0;
        meetFx.push(sp);
      }
    }
    const sp = meetFx[meetFxNext];
    meetFxNext = (meetFxNext + 1) % meetFx.length;
    if (sp.parent !== group) group.add(sp);
    sp.material.map = glyphTex(ch);
    sp.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3);
    sp.userData.life = 1.4;
    sp.material.opacity = 1;
    sp.visible = true;
  }
  function meetFxUpdate(dt) {
    if (!meetFx) return;
    for (const sp of meetFx) {
      if (!sp.visible) continue;
      sp.userData.life -= dt;
      sp.position.y += dt * 0.35;
      sp.material.opacity = Math.max(0, Math.min(1, sp.userData.life / 0.6));
      if (sp.userData.life <= 0) sp.visible = false;
    }
  }
  // 🐣 彩蛋節的小雞（rooms/homeChick.js）
  const chick = createHomeChick({ group, randFree: () => randFree(), groundFree: (x, z, r) => groundFree(x, z, r) });
  /** 約別隻：找附近在散步或發呆的；3 隻以上有機會一起跳舞 */
  const meetStat = { try: 0, noMate: 0, blocked: 0, ok: 0 };
  function meetTry(w) {
    meetStat.try++;
    const near = wanderers.filter((v) => v !== w && !v.up === !w.up && (v.mode === 'idle' || v.mode === 'walk') && Math.hypot(v.x - w.x, v.z - w.z) < 7); // 帳篷很大：太遠的不約
    if (!near.length) return meetStat.noMate++, false;
    near.sort(() => Math.random() - 0.5);
    const dance = near.length >= 2 && Math.random() < 0.4;
    const kind = dance ? 'dance' : ['hug', 'chase', 'bump'][Math.floor(Math.random() * 3)];
    const mem = [w, ...near.slice(0, dance ? 4 : 1)];
    const R = MEET[kind].r + (dance ? (mem.length - 3) * 0.06 : 0);
    let cx = 0;
    let cz = 0;
    for (const u of mem) (cx += u.x / mem.length), (cz += u.z / mem.length);
    if (!groundFree(cx, cz, R + 0.2, w.up)) return meetStat.blocked++, false;
    meetStat.ok++;
    const [t0, t1] = MEET[kind].t;
    const m = { kind, cx, cz, up: w.up, R, ang: Math.random() * Math.PI * 2, t: 0, play: t0 + Math.random() * (t1 - t0), fxT: 0, wait: 0, mem };
    mem.forEach((u, i) => {
      u.meet = m;
      u.side = kind === 'chase' ? i * 0.9 : (i / mem.length) * Math.PI * 2; // 追逐：前後差一點；其他：平均圍一圈
      u.mode = 'meet';
      u.tx = cx + Math.cos(m.ang + u.side) * R;
      u.tz = cz + Math.sin(m.ang + u.side) * R;
      u.there = false;
    });
    return true;
  }
  /** 玩完（或被擋住、等太久）：大家回去發呆一下再逛 */
  function meetEnd(m) {
    for (const u of m.mem) {
      if (u.meet !== m) continue;
      u.meet = null;
      u.there = false;
      u.mode = 'idle';
      u.t = 1 + Math.random() * 2;
      u.o.rotation.z = 0;
    }
  }
  /** 全部都到了才開始玩；回傳 true＝這一幀已經擺好位置 */
  function meetUpdate(w, dt, time) {
    const m = w.meet;
    if (!m.mem.every((u) => u.there)) return false;
    const lead = w === m.mem[0];
    if (lead) {
      m.t += dt;
      if (m.kind === 'hug' && m.t > 5) m.ang += dt * 1.6; // 跳一陣子後繞圈圈
      if (m.kind === 'chase') m.ang += dt * 3.2;
      if (m.kind === 'dance') m.ang += dt * 1.1;
      m.fxT -= dt;
      if (m.fxT <= 0) (m.fxT = m.kind === 'dance' ? 0.6 : 0.9), meetPuff(MEET[m.kind].fx, m.cx, wanderY(m.up) + 0.4, m.cz);
      if (m.t >= m.play) {
        meetEnd(m);
        return true;
      }
    }
    let r = m.R;
    if (m.kind === 'bump') r = m.R * (0.35 + 0.65 * Math.abs(Math.cos(m.t * 2.6))); // 碰一下彈開
    const a = m.ang + w.side;
    w.x = m.cx + Math.cos(a) * r;
    w.z = m.cz + Math.sin(a) * r;
    let hop = Math.abs(Math.sin(time * 5 + w.side)) * 0.09;
    if (m.kind === 'chase') {
      w.o.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); // 朝著跑的方向
      hop = Math.abs(Math.sin(time * 9 + w.side)) * 0.05;
    } else w.o.rotation.y = Math.atan2(m.cx - w.x, m.cz - w.z); // 面向中間（對方）
    if (m.kind === 'dance') hop = Math.max(0, Math.sin(time * 4 + w.side * 2)) * 0.14; // 跳舞：輪流跳起來
    w.o.rotation.z = Math.sin(time * (m.kind === 'dance' ? 4 : 6) + w.side) * (m.kind === 'dance' ? 0.2 : 0.12);
    w.o.position.set(w.x, wanderY(w.up) + hop, w.z);
    return true;
  }

  /** 家具重畫、主人換了收起來的小精靈：遊蕩的重新放（同一批就留著，不重做模型） */
  function placeHomeSpirits() {
    const list = (home.sps ?? []).map((x) => ({ ...x, p: parseSpirit(x.c) })).filter((x) => x.p).slice(0, WANDER_MAX);
    const sig = list.map((x) => `${x.c}/${x.n ?? ''}`).join('|');
    if (sig !== wanderSig) {
      wanderSig = sig;
      for (const w of wanderers) w.o.parent?.remove(w.o);
      for (const sp of meetFx ?? []) sp.visible = false;
      wanderers.length = 0;
      for (const x of list) {
        const base = x.p.stage === 0 ? 0.8 : 0.6;
        const o = buildSpirit(x.p.type, x.p.stage, 'happy', undefined, x.p.acc, x.p.wing);
        o.scale.setScalar(base);
        o.userData.homeSpirit = true;
        const high = !!loftShape && Math.random() < 0.35 && randFree(true); // 有二樓：有些一開始就在樓上
        const at = high || (randFree() ?? _wv.set(0, 0, 0));
        const w = { o, base, x: at.x, z: at.z, tx: at.x, tz: at.z, mode: 'idle', up: !!high, t: Math.random() * 3, spot: null, ph: Math.random() * 10 };
        o.position.set(w.x, wanderY(w.up), w.z);
        group.add(o);
        wanderers.push(w);
      }
      return;
    }
    // 家具重畫：精靈家具都是新的了 → 正在玩、正要去玩的先回到地上
    for (const w of wanderers) {
      w.spot = null;
      w.meet = null; // 💕 約好的也取消
      w.o.rotation.z = 0;
      if (w.o.parent !== group) {
        group.add(w.o);
        w.o.rotation.set(0, 0, 0);
        w.o.scale.setScalar(w.base);
      }
      if (!loftShape) w.up = false; // 換成沒有二樓的帳篷
      w.o.visible = true;
      if (!groundFree(w.x, w.z, 0.25, w.up)) {
        const at = (w.up && randFree(true)) || ((w.up = false), randFree());
        if (at) (w.x = at.x), (w.z = at.z);
      }
      w.o.position.set(w.x, wanderY(w.up), w.z);
      w.mode = 'idle';
      w.t = Math.random() * 2;
    }
  }
  /** 每幀：散步 → 停一下 → 有空的精靈家具就去玩 */
  function wanderUpdate(dt, time, cam) {
    meetFxUpdate(dt);
    const hideUp = underLoft || (building && buildFloor === 1 && !!loftShape); // 二樓先藏起來的時候，樓上的小精靈也一起藏
    for (const w of wanderers) {
      w.o.visible = w.o.parent !== group || !w.up || !hideUp; // 坐在家具上的：跟著家具藏
      if (w.mode === 'meet' && !w.meet) (w.mode = 'idle'), (w.t = 1);
      if (w.mode === 'meet' && meetUpdate(w, dt, time)) {
        w.o.userData.update(dt, time + w.ph, cam);
        continue;
      }
      if (w.mode === 'play') {
        w.t -= dt;
        if (w.t <= 0 || !spSpots.includes(w.spot)) wanderLeave(w);
        continue; // 在家具上：下面精靈家具那段會幫它動（盪、跳、睡）
      }
      if (w.mode === 'idle') {
        w.t -= dt;
        if (w.t <= 0) {
          // 💕 三成五機會先去約別隻（至少要有 2 隻）
          if (wanderers.length > 1 && Math.random() < 0.35 && meetTry(w)) continue;
          const free = Math.random() < 0.4 ? spSpots.filter((q) => !q.res && !q.busy) : [];
          const here = free.filter((q) => !q.loft === !w.up);
          // 🪜 去另一層：平常一成五，另一層有空的精靈家具就多一點
          if (loftShape && Math.random() < (free.length > here.length ? 0.4 : 0.15)) {
            wanderFly(w);
            continue;
          }
          const sp = here[Math.floor(Math.random() * here.length)];
          if (sp) {
            sp.busy = true; // 先占著，別隻、主人身邊那隻就不會搶
            sp.claim = w;
            w.spot = sp;
            w.mode = 'go';
          } else {
            const at = randFree(w.up);
            if (at) (w.tx = at.x), (w.tz = at.z), (w.mode = 'walk');
            else w.t = 2;
          }
        }
      }
      if (w.mode === 'fly') {
        const dx = w.tx - w.x;
        const dz = w.tz - w.z;
        const d = Math.hypot(dx, dz);
        const step = Math.min(d, WANDER_SPEED * 1.6 * dt);
        if (d > 0.05) (w.x += (dx / d) * step), (w.z += (dz / d) * step), (w.o.rotation.y += (Math.atan2(dx, dz) - w.o.rotation.y) * Math.min(1, dt * 4));
        else if (w.leg === 0) (w.leg = 1), stairPt(w, !w.up);
        else (w.up = !w.up), (w.mode = 'idle'), (w.t = 0.6 + Math.random() * 2);
        // 第一段：升高一點飛過家具；第二段：高度跟著樓梯的斜坡
        const q = Math.min(1, Math.max(0, (CABIN.stairBottom - w.z / scale) / (CABIN.stairBottom - CABIN.loftFront)));
        w.lift = (w.lift ?? 0) + ((w.mode === 'fly' && w.leg === 0 && !groundFree(w.x, w.z, 0.18, w.up) ? 0.45 : 0) - (w.lift ?? 0)) * Math.min(1, dt * 5);
        w.o.position.set(w.x, (w.mode === 'fly' && w.leg === 1 ? WANDER_Y + q * CABIN.loftY * scaleY : wanderY(w.up)) + w.lift + Math.sin(time * 2 + w.ph) * 0.05, w.z);
        w.o.userData.update(dt, time + w.ph, cam);
        continue;
      }
      if (w.mode === 'walk' || w.mode === 'go' || w.mode === 'meet') {
        if (w.mode === 'go') {
          if (!spSpots.includes(w.spot) || w.spot.claim !== w) {
            wanderLeave(w);
            continue;
          }
          const p = spotXZ(w.spot);
          w.tx = p.x;
          w.tz = p.z;
        }
        const dx = w.tx - w.x;
        const dz = w.tz - w.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.12) {
          if (w.mode === 'meet') {
            // 💕 到了約好的地方：等另一隻（等太久就算了）
            w.there = true;
            w.x = w.tx;
            w.z = w.tz;
            w.o.rotation.y = Math.atan2(w.meet.cx - w.x, w.meet.cz - w.z);
            if (w === w.meet.mem.find((u) => u.there)) w.meet.wait += dt; // 等太久（有一隻被擋住）就算了
            if (w.meet.wait > 12) meetEnd(w.meet);
            w.o.position.set(w.x, wanderY(w.up) + Math.sin(time * 2 + w.ph) * 0.05, w.z);
            w.o.userData.update(dt, time + w.ph, cam);
            continue;
          }
          if (w.mode === 'go') {
            // 到了：坐上家具玩 12～25 秒
            const sp = w.spot;
            sp.claim = null;
            sp.busy = false;
            sp.res = { o: w.o, base: sp.local.clone(), face: sp.kind === 'nest' ? 'sleepy' : 'happy', nm: '', w };
            (sp.seat ?? sp.m).add(w.o);
            w.o.position.copy(sp.local);
            w.o.rotation.set(0, 0, 0);
            w.o.userData.setFace?.(sp.kind === 'nest' ? 'sleepy' : 'happy');
            w.mode = 'play';
            w.t = 12 + Math.random() * 13;
          } else {
            w.mode = 'idle';
            w.t = 1.5 + Math.random() * 3;
          }
          continue;
        }
        const step = Math.min(d, WANDER_SPEED * (w.mode === 'meet' ? 1.8 : 1) * dt); // 💕 赴約飛快一點
        const nx = w.x + (dx / d) * step;
        const nz = w.z + (dz / d) * step;
        // 撞到家具或牆：換個方向（要去的精靈家具最後 0.9 公尺不擋，不然永遠到不了）
        // 💕 去赴約的：飛過家具（升高一點），只有撞牆才放棄
        const over = w.mode === 'meet' && !groundFree(nx, nz, 0.18, w.up) && inside(nx, nz, 0.18, w.up);
        w.lift = (w.lift ?? 0) + ((over ? 0.45 : 0) - (w.lift ?? 0)) * Math.min(1, dt * 5);
        if (!over && !groundFree(nx, nz, 0.18, w.up) && !(w.mode === 'go' && d < 0.9)) {
          if (w.mode === 'go') wanderLeave(w);
          else if (w.mode === 'meet' && d >= 0.5) meetEnd(w.meet); // 💕 路被擋住：不約了
          else if (w.mode !== 'meet') (w.mode = 'idle'), (w.t = 0.3 + Math.random());
          if (w.mode !== 'meet' || d >= 0.5) continue;
        }
        w.x = nx;
        w.z = nz;
        w.o.rotation.y += (Math.atan2(dx, dz) - w.o.rotation.y) * Math.min(1, dt * 4);
      }
      if (w.mode !== 'meet' && w.lift) w.lift = Math.max(0, w.lift - dt * 2);
      w.o.position.set(w.x, wanderY(w.up) + (w.lift ?? 0) + Math.sin(time * 2 + w.ph) * 0.05 + (w.mode === 'idle' ? Math.abs(Math.sin(time * 3 + w.ph)) * 0.03 : 0), w.z);
      w.o.userData.update(dt, time + w.ph, cam);
    }
  }

  /** ✋ 正在拖的家具（影子） */
  let drag = null;
  /** 選到的家具外框、框的頂端 */
  let selBox = null;
  /** 🧹 施工區 19：選取框（Box3Helper）幾何、材質一起釋放 */
  function dropSelBox() {
    group.remove(selBox);
    selBox.geometry.dispose();
    selBox.material.dispose();
    selBox = null;
  }
  /** 拖曳時的半透明影子：材質是複製的，用完釋放（幾何跟家具共用，不能丟） */
  let stamp = null; // 🖐️ 從背包拿出來、還沒放下的家具影子
  const bulk = { pool: [], tiles: null, used: 0 }; // 🖌️📋 12/13 一次放很多件的影子
  function disposeGhost(ghost) {
    ghost.traverse((o) => {
      if (!o.material) return;
      for (const mt of Array.isArray(o.material) ? o.material : [o.material]) mt.dispose();
    });
  }
  let selTop = null;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  /**
   * 螢幕上點的位置 → 地板第幾格（沒點到地板回傳 null）
   * 點到家具時多回傳 layer（第幾層）；floorOnly＝只看地板（拖曳家具時用，不要被家具擋到）
   */
  function cellAtScreen(clientX, clientY, camera, dom, floorOnly = false) {
    const rect = dom.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    // 先看有沒有點到家具（高的櫃子、疊起來的東西，點上面也算那一格）
    const up = buildFloor === 2 && !!loftShape;
    if (!floorOnly)
      for (const h of raycaster.intersectObject(furnitureGroup, true)) {
        let o = h.object;
        while (o && !o.userData.cell) o = o.parent;
        if (o && o.visible && isLoftCell(o.userData.cell.z) === up) return { ...o.userData.cell, layer: o.userData.layer ?? 0, hit: true };
      }
    const target = up ? shell.getObjectByProperty('name', 'loft') : floor;
    const hit = target && raycaster.intersectObject(target, false)[0];
    if (!hit) return null;
    const half = (grid * CELL) / 2;
    const gx = Math.floor((hit.point.x + half) / CELL);
    const gz = Math.floor((hit.point.z + half) / CELL);
    if (up) {
      if (gx < 0 || gz < 0 || gx >= grid || gz >= loftRows(grid)) return null;
      return { x: gx, z: LOFT_Z + gz };
    }
    if (gx < 0 || gz < 0 || gx >= grid || gz >= grid) return null;
    return { x: gx, z: gz };
  }

  return {
    id: 'home',
    label: t('⛺ 帳篷'),
    group,
    fog: new THREE.FogExp2(0x1a120c, 0.025),
    background: new THREE.Color(0x0b0806),
    outdoor: false,
    occluders,
    entrances: [entrance],
    spawn,
    get doorZ() {
      return entrance.z;
    },
    /**
     * 🚪 作者 12/2「進別人房子卡在蠟燭區不能走」：進門的位置要照「這間」的形狀（雙層小屋整間往右挪），
     *   而且門口附近被家具擋住時，找最近的空位（從門口往裡、往兩邊找）
     */
    freeSpawn() {
      const R = 0.36; // 角色的半徑再留一點
      const b = bounds[0];
      const inside = (x, z) => (b.type === 'rect' ? x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ : Math.hypot(x, z) < b.r);
      const free = (x, z) => inside(x, z) && colliders.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + R);
      for (let r = 0; r <= 3.2; r += 0.4) {
        const n = r ? Math.max(8, Math.round(r * 10)) : 1;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.PI / 2; // 先試往裡面（-z）的方向
          const x = spawn.x + Math.cos(a) * r;
          const z = spawn.z - Math.abs(Math.sin(a)) * r; // 只往門的裡面找
          if (free(x, z)) return { x, z, ry: spawn.ry };
        }
      }
      return { x: spawn.x, z: spawn.z, ry: spawn.ry };
    },
    /** 出了帳篷要回哪裡（從營地進來就回營地） */
    setExit(to) {
      entrance.to = to;
      entrance.label = to === 'campground' ? t('回到帳篷營地') : t('回到營火');
    },
    get exitTo() {
      return entrance.to;
    },
    cameraDistance: 4.6,
    noStargaze: true,
    audio: { fire: 0.1, wind: 0.35, ambient: 0.4, water: 0, music: 0.6, song: null },
    resolveCollision,
    cellPos: (x, z) => cellPos(x, z), // 測試用：格子的位置
    heightAt,
    remoteSpot, // 🎠
    /** 🎠 自己坐在木馬上：告訴別人的是「哪一匹」（停著時的位置），不用一直傳 */
    rideSeat: () => (rest?.ride && rest.actions.state === rest.kind ? rest.ride : null),
    /** 站在二樓或樓梯上（布置模式、鏡頭用） */
    get upstairs() {
      return level > 0;
    },
    /** 🗼 正在燈塔的旋轉樓梯上 */
    get climbing() {
      return towerZ != null && level === 1 && !rest;
    },
    climb,
    setHome,
    applyStyle,
    cellAtScreen,
    get home() {
      return home;
    },
    get mine() {
      return mine;
    },
    /** 布置模式：顯示格線 */
    setBuild(on) {
      building = on;
      if (on) unbatch(); // 布置時一件一件（拖曳、選取）
      if (!on) buildFloor = 1;
      showGrid(); // 二樓的家具先放回來，再合起來畫（12/22：順序反了會畫兩次）
      if (!on) rebatch();
      if (!on) selector.visible = false;
    },
    /** 🏡 小木屋：布置一樓或二樓 */
    setBuildFloor(f) {
      buildFloor = loftShape ? f : 1;
      selector.visible = false;
      showGrid();
    },
    get buildFloor() {
      return buildFloor;
    },
    get hasLoft() {
      return !!loftShape;
    },
    /** 二樓中間（布置二樓時鏡頭看這裡） */
    get loftCenter() {
      return loftShape ? { x: offX, y: CABIN.loftY * scaleY, z: ((-loftShape.D + CABIN.loftFront) / 2) * scale } : null;
    },
    /**
     * ✋ 拖曳布置（作者 11/14：像線上遊戲一樣，點住家具直接拖）
     * dragStart：那一層（連同上面疊的）變成半透明的影子跟著手指走，原本的先藏起來
     * dragTo：影子移到那一格；回傳放不放得下（綠＝可以、紅＝不行）
     * dragEnd：收掉影子（真的搬過去之後，setHome 會重畫）
     */
    dragStart(cell, l) {
      this.dragEnd();
      const from = stackAt(home.items, cell.x, cell.z);
      if (!from[l]) return false;
      const ghost = new THREE.Group();
      const hidden = [];
      for (const m of furnitureGroup.children) {
        if (m.userData.cell?.x !== cell.x || m.userData.cell?.z !== cell.z || (m.userData.layer ?? 0) < l) continue;
        const c = m.clone(true);
        c.traverse((o) => {
          if (o.isLight) o.visible = false;
          if (!o.material) return;
          o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((mt) => {
            const k = mt.clone();
            k.transparent = true;
            k.opacity = Math.min(k.opacity ?? 1, 0.55);
            k.depthWrite = false;
            return k;
          });
          if (o.material.length === 1) o.material = o.material[0];
          o.castShadow = false;
        });
        ghost.add(c);
        m.visible = false;
        hidden.push(m);
      }
      group.add(ghost);
      if (selBox) selBox.visible = false;
      selTop = null;
      const p0 = cellPos(cell.x, cell.z);
      drag = { cell, l, ghost, hidden, from, p0, baseY: stackOffset(from, l).y };
      selector.visible = true;
      selector.material.color.set(0x8fe39a);
      selector.position.set(p0.x, p0.y + 0.035, p0.z);
      return true;
    },
    dragTo(cell) {
      if (!drag || !cell) return false;
      const same = cell.x === drag.cell.x && cell.z === drag.cell.z;
      const sim = (home.items ?? []).map((it) => ({ ...it }));
      const why = same ? null : moveStack(sim, drag.cell.x, drag.cell.z, drag.l, cell.x, cell.z);
      const ok = !why;
      const to = same ? drag.from.slice(0, drag.l) : stackAt(home.items, cell.x, cell.z);
      const p = cellPos(cell.x, cell.z);
      const y = stackOffset([...to, drag.from[drag.l]], to.length).y;
      drag.ghost.position.set(p.x - drag.p0.x, p.y - drag.p0.y + y - drag.baseY + (ok ? 0.08 : 0.04), p.z - drag.p0.z); // 浮起來一點點
      selector.material.color.set(ok ? 0x8fe39a : 0xff8a7a);
      selector.position.set(p.x, p.y + 0.035, p.z);
      drag.target = cell;
      drag.ok = ok;
      return ok;
    },
    get dragging() {
      return drag ? { cell: drag.cell, l: drag.l, target: drag.target ?? null, ok: !!drag.ok } : null;
    },
    dragEnd() {
      if (!drag) return;
      group.remove(drag.ghost);
      disposeGhost(drag.ghost);
      for (const m of drag.hidden) m.visible = true;
      drag = null;
      selector.material.color.set(0xffd28a);
    },
    /**
     * 🖐️ 12/11 從背包放家具（作者：想像時下遊戲那樣布置）：選好的家具變成半透明的影子跟著滑鼠／手指，
     * 綠＝放得下、紅＝放不下；點一下就放，可以一直放（BuildStamp.js 管按鍵和點擊）
     */
    stampStart(i, c = 0, r = 0) {
      this.stampEnd();
      const model = buildFurniture(i, { rack: home.rack, color: c });
      const orig = [];
      model.traverse((o) => {
        if (o.isLight) o.visible = false;
        if (!o.material) return;
        orig.push([o, o.material]);
        o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((mt) => {
          const k = mt.clone();
          k.transparent = true;
          k.opacity = Math.min(k.opacity ?? 1, 0.55);
          k.depthWrite = false;
          return k;
        });
        if (o.material.length === 1) o.material = o.material[0];
        o.castShadow = false;
      });
      model.visible = false; // 還沒指到格子先藏著
      group.add(model);
      stamp = { i, c, r, model, orig, cell: null, ok: false };
      model.rotation.y = r * (Math.PI / 2);
    },
    /** 影子移到那一格；回傳放不放得下 */
    stampTo(cell) {
      if (!stamp) return false;
      if (!cell) {
        stamp.model.visible = false;
        stamp.cell = null;
        selector.visible = false;
        return false;
      }
      const stack = stackAt(home.items, cell.x, cell.z);
      const ok = canAddTo(stack, stamp.i) && roomFor(home, stamp.i);
      const p = cellPos(cell.x, cell.z);
      const y = stackOffset([...stack, { i: stamp.i }], stack.length).y;
      stamp.model.position.set(p.x, p.y + y + (ok ? 0.06 : 0.03), p.z);
      stamp.model.visible = true;
      selector.visible = true;
      selector.material.color.set(ok ? 0x8fe39a : 0xff8a7a);
      selector.position.set(p.x, p.y + 0.035, p.z);
      stamp.cell = { x: cell.x, z: cell.z };
      stamp.ok = ok;
      return ok;
    },
    stampRotate() {
      if (!stamp) return 0;
      stamp.r = (stamp.r + 1) % 4;
      stamp.model.rotation.y = stamp.r * (Math.PI / 2);
      if (stamp.cell) this.stampTo(stamp.cell); // 重新算顏色
      return stamp.r;
    },
    get stamping() {
      return stamp ? { i: stamp.i, c: stamp.c, r: stamp.r, cell: stamp.cell, ok: stamp.ok } : null;
    },
    stampEnd() {
      if (!stamp) return;
      group.remove(stamp.model);
      disposeGhost(stamp.model); // 半透明的複製材質
      for (const [o, m] of stamp.orig) o.material = m; // 換回原本的，照一般家具的方式釋放（共用的不動）
      disposeFurniture(stamp.model);
      stamp = null;
      selector.material.color.set(0xffd28a);
      selector.visible = !!selTop;
    },
    /**
     * 🖌️📋 12/13 一次放很多件（ui/BuildBulk.js、BuildStamp 連續畫）：一堆半透明影子＋地上綠／紅格
     *   bulkShow(list)：list＝[{ i, c, r, x, z, ok }]；同樣的家具、顏色、方向的影子重複用（拖來拖去不一直 new）
     *   bulkMarks(cells, color)：只畫地上的格子（框選範圍）；bulkClear()：全部收掉
     */
    bulkShow(list) {
      bulk.used = 0;
      const tiles = [];
      const seen = new Map(); // 同一格已經疊了幾件影子
      for (const g of list) {
        const key = `${g.i}~${g.c ?? 0}`;
        let m = bulk.pool.find((o) => !o.used && o.key === key);
        if (!m) {
          const model = buildFurniture(g.i, { rack: home.rack, color: g.c ?? 0 });
          const orig = [];
          model.traverse((o) => {
            if (o.isLight) o.visible = false;
            if (!o.material) return;
            orig.push([o, o.material]);
            o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((mt) => {
              const k = mt.clone();
              k.transparent = true;
              k.opacity = Math.min(k.opacity ?? 1, 0.5);
              k.depthWrite = false;
              return k;
            });
            if (o.material.length === 1) o.material = o.material[0];
            o.castShadow = false;
          });
          group.add(model);
          m = { key, model, orig };
          bulk.pool.push(m);
        }
        m.used = true;
        const ck = `${g.x},${g.z}`;
        const stack = stackAt(home.items, g.x, g.z);
        const before = seen.get(ck) ?? [];
        const all = [...stack, ...before, { i: g.i }];
        const p = cellPos(g.x, g.z);
        const y = stackOffset(all, all.length - 1).y;
        m.model.position.set(p.x, p.y + y + 0.04, p.z);
        m.model.rotation.y = (g.r ?? 0) * (Math.PI / 2);
        m.model.visible = true;
        seen.set(ck, [...before, { i: g.i }]);
        tiles.push({ x: g.x, z: g.z, ok: g.ok !== false });
      }
      for (const o of bulk.pool) {
        if (!o.used) o.model.visible = false;
        o.used = false;
      }
      this.bulkMarks(tiles);
    },
    bulkMarks(cells, color = null) {
      const n = cells.length;
      if (!bulk.tiles || bulk.tiles.count < n) {
        if (bulk.tiles) group.remove(bulk.tiles), bulk.tiles.geometry.dispose(), bulk.tiles.material.dispose();
        const cap = Math.max(64, n * 2);
        bulk.tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }), cap);
        bulk.tiles.renderOrder = 6;
        bulk.tiles.frustumCulled = false;
        group.add(bulk.tiles);
      }
      const t4 = new THREE.Matrix4();
      const col = new THREE.Color();
      cells.forEach((c, k) => {
        const p = cellPos(c.x, c.z);
        t4.makeTranslation(p.x, p.y + 0.036, p.z);
        bulk.tiles.setMatrixAt(k, t4);
        bulk.tiles.setColorAt(k, col.set(color ?? (c.ok === false ? 0xff8a7a : 0x8fe39a)));
      });
      bulk.tiles.count = n;
      bulk.tiles.instanceMatrix.needsUpdate = true;
      if (bulk.tiles.instanceColor) bulk.tiles.instanceColor.needsUpdate = true;
      bulk.tiles.visible = n > 0;
    },
    /** ⬆️ 這件小東西能放在上面的格子（桌子、櫃子…）；現在這一樓的，不含 skip 那格 */
    topCells(id, skip = null) {
      const up = buildFloor === 2 && !!loftShape;
      const seen = new Set();
      return (home.items ?? []).filter((it) => {
        const k = `${it.x},${it.z}`;
        if (seen.has(k) || isLoftCell(it.z) !== up || (skip && it.x === skip.x && it.z === skip.z)) return false;
        seen.add(k);
        return canPutOnTop(stackAt(home.items, it.x, it.z), id);
      }).map((it) => ({ x: it.x, z: it.z }));
    },
    /** 拖家具時手指指到哪一格：指著放得上去的桌子、櫃子就是那一格（不會跑到它後面的地板），其他照地板算 */
    putCellAt(x, y, camera, dom, id) {
      const h = cellAtScreen(x, y, camera, dom);
      const own = drag && h && h.x === drag.cell.x && h.z === drag.cell.z;
      return h?.hit && !own && canPutOnTop(stackAt(home.items, h.x, h.z), id) ? h : cellAtScreen(x, y, camera, dom, true);
    },
    bulkClear() {
      for (const o of bulk.pool) {
        group.remove(o.model);
        disposeGhost(o.model);
        for (const [x, m] of o.orig) x.material = m;
        disposeFurniture(o.model);
      }
      bulk.pool = [];
      if (bulk.tiles) bulk.tiles.visible = false;
    },
    /** 現在布置的是幾樓（1／2） */
    get buildFloorNow() {
      return buildFloor === 2 && !!loftShape ? 2 : 1;
    },
    /** 🆕 從背包放新家具：離中間最近的空格（布置二樓就找二樓） */
    /** 某一格的中心（世界座標，布置時鏡頭移過去用） */
    cellWorld(x, z) {
      return cellPos(x, z);
    },
    freeCell() {
      const up = buildFloor === 2 && !!loftShape;
      const rows = up ? loftRows(grid) : grid;
      let best = null;
      let bd = Infinity;
      for (let x = 0; x < grid; x++)
        for (let r = 0; r < rows; r++) {
          const z = up ? LOFT_Z + r : r;
          if (!up && z === grid - 1 && Math.abs(cellPos(x, z).x) < 0.85) continue; // 門口走道先不要
          if (stackAt(home.items, x, z).length) continue;
          const c = cellPos(x, z);
          const d = Math.hypot(c.x, c.z - (up ? cellPos(0, LOFT_Z + rows / 2).z : 0));
          if (d < bd) [best, bd] = [{ x, z }, d];
        }
      return best;
    },
    /**
     * 選取一格：地板亮一格；有家具的話，點到的那一層（連同上面疊的）外面框一圈亮色框（作者 11/14：點一下要看得出選到了）
     * 回傳框的最上面中間（畫面上的小按鈕跟著它）
     */
    select(cell, layer = 0) {
      selector.visible = !!cell;
      if (selBox) dropSelBox();
      selTop = null;
      if (!cell) return;
      const c = cellPos(cell.x, cell.z);
      selector.position.set(c.x, c.y + 0.035, c.z);
      const box = new THREE.Box3();
      for (const m of furnitureGroup.children) if (m.userData.cell?.x === cell.x && m.userData.cell?.z === cell.z && (m.userData.layer ?? 0) >= layer) box.expandByObject(m);
      if (box.isEmpty()) return;
      box.expandByScalar(0.04);
      selBox = new THREE.Box3Helper(box, 0xffe08a);
      selBox.material.depthTest = false;
      selBox.material.transparent = true;
      selBox.renderOrder = 10;
      group.add(selBox);
      selTop = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    },
    /** 選到的家具最上面中間（世界座標；沒選到家具回傳 null） */
    get selTop() {
      return selTop;
    },
    /** 這一格最上面的家具 */
    itemAt(cell) {
      return stackAt(home.items, cell.x, cell.z).at(-1) ?? null;
    },
    /** 帳篷地板幾格見方、放大倍數（布置時鏡頭要拉多遠） */
    get grid() {
      return grid;
    },
    get scale() {
      return scale;
    },
    /** 有小功能的家具、可以坐的位置（測試用） */
    /** 💡 開關燈：把燈的光暈、點光源、發光材質關掉／打開；回傳開著沒 */
    /** 🧴 有人加了入浴劑：{ x, z, k, ms } */
    setSalt({ x, z, k, ms }) {
      (home.salt ??= {})[`${x},${z}`] = { k, until: Date.now() + ms };
    },
    saltAt: (c) => {
      const s = home.salt?.[`${c.x},${c.z}`];
      return s && s.until > Date.now() ? s.k : null;
    },
    /** 🏮 檜木浴池的小石燈籠：開關（只有自己的畫面，跟其他燈一樣） */
    bathLamp(c) {
      const m = furnitureGroup.children.find((o) => o.userData.lampMesh && o.userData.cell?.x === c.x && o.userData.cell?.z === c.z)?.userData.lampMesh;
      if (!m) return null;
      const on = m.material.emissiveIntensity < 0.5;
      m.material.emissiveIntensity = on ? 0.9 : 0;
      return on;
    },
    /** 📺🪩 開關（電視、星空投影燈）：tick 看 userData.on；回傳開了沒 */
    toggleOn(g) {
      const m = g?.mesh;
      if (!m) return true;
      m.userData.on = m.userData.on === false;
      return m.userData.on;
    },
    toggleLamp(g) {
      const m = g?.mesh;
      if (!m) return true;
      const on = m.userData.lampOff === true;
      m.userData.lampOff = !on;
      m.traverse((o) => {
        if (o.isLight || o.isSprite) o.visible = on;
        const mt = o.material;
        if (mt && 'emissiveIntensity' in mt) {
          o.userData.emi ??= mt.emissiveIntensity;
          mt.emissiveIntensity = on ? o.userData.emi : 0;
        }
        if (mt?.isMeshBasicMaterial && mt.color && (o.userData.baseCol || mt.color.r + mt.color.g > 1.4)) {
          o.userData.baseCol ??= mt.color.clone();
          mt.color.copy(on ? o.userData.baseCol : o.userData.baseCol.clone().multiplyScalar(0.35));
        }
      });
      return on;
    },
    /** 🌳 發光小樹：燈球換一組顏色（暖黃→粉→藍→綠→彩色），回傳第幾組 */
    cycleGlow(g) {
      const m = g?.mesh;
      if (!m) return 0;
      const sets = [[0xffd27a, 0xffb8e0, 0xb8e4ff, 0xfff1a8], [0xffb8e0, 0xffc8ea, 0xff9ccf, 0xffe0f0], [0xb8e4ff, 0x9ad0ff, 0xd8f0ff, 0xa8e8f0], [0xc8f0a8, 0xa8e8b8, 0xe8ffb8, 0xb8f0d0], [0xff8a8a, 0xffd27a, 0x9ae8a0, 0x9ab8ff]];
      const k = ((m.userData.glowSet ?? 0) + 1) % sets.length;
      m.userData.glowSet = k;
      m.traverse((o) => {
        if (o.userData.bulb == null) return;
        if (!o.userData.ownMat) {
          o.material = o.material.clone(); // 每棵樹自己的燈，不影響別人
          o.userData.ownMat = true;
        }
        o.material.color.setHex(sets[k][o.userData.bulb]);
      });
      return k;
    },
    /** ❄️ 搖一搖水晶球：雪下得很大，慢慢停下來 */
    shakeGlobe(g) {
      if (g?.mesh) g.mesh.userData.shake = 1;
    },
    /** 🐟 餵魚：魚缸裡的魚游快一點（4 秒） */
    feedFish() {
      feedUntil = performance.now() + 4000;
    },
    /** 🌱 澆水：植物左右晃一晃 */
    /** 💐 花店澆水壺：旁邊 2.4 公尺內的花店盆花晃一晃、開出小花；回傳幾盆 */
    waterNear(g) {
      let n = 0;
      for (const m of furnitureGroup.children) {
        if (!g?.mesh || !m.userData.bloom || Math.abs(m.position.y - g.mesh.position.y) > 1.5 || Math.hypot(m.position.x - g.mesh.position.x, m.position.z - g.mesh.position.z) > 2.4) continue;
        m.userData.wiggle = 1;
        m.userData.bloom();
        n++;
      }
      return n;
    },
    wiggle(g) {
      if (g?.mesh) g.mesh.userData.wiggle = 1;
    },
    get gadgets() {
      return gadgets;
    },
    get seats() {
      return seats;
    },
    chick, // 🐣

    onAction(name, actions) {
      if (name === 'stargaze' && actions.state !== 'stargaze') {
        actions.hud.toast(t('帳篷裡看不到星星，到外面去吧 ✨'));
        return true;
      }
      if (actions.state === 'eat' && name === 'interact') return true; // 吃到一半按 E：不理它
      // 🍽️ 坐在餐桌椅子上按 E：吃一份／（主人）擺料理
      // 🍵 12/20 玩家回報「喝茶有時可以有時不行」：茶壺、馬克杯常擺在餐桌上，坐餐桌椅按 E 以前一律算吃料理
      //   → 桌上沒料理、旁邊有茶具：喝茶（主人、朋友都能喝）；桌上有料理：照舊吃一份
      if (actions.state === 'sofa' && name === 'interact' && actions.dineSeat && rest && !dineHasDish(actions.dineSeat) && teaNear()) {
        actions.onGadget?.('tea', mine, teaNear());
        return true;
      }
      // 🍲 12/29 坐在大圓桌旁按 F：從火鍋夾一口（吃到一半再按不理）
      if (name === 'roast' && actions.dineSeat?.hotpot && (actions.state === 'sofa' || actions.state === 'eat')) {
        if (actions.state === 'sofa' && rest) actions.onHotpot?.();
        return true;
      }
      if (actions.state === 'sofa' && name === 'interact' && actions.dineSeat && rest) {
        actions.onGadget?.('dine', mine, { cell: actions.dineSeat, seated: true });
        return true;
      }
      // 🍵 作者 11/30「坐下後無法喝茶」：坐著、旁邊有茶具 → 按 E 坐著喝
      // 🧴 泡澡時按 E：加入浴劑
      if (actions.state === 'sofa' && name === 'interact' && rest && actions.bathSeat?.bathKind === 'soak') {
        actions.onSalt?.(actions.bathSeat);
        return true;
      }
      if (actions.state === 'sofa' && name === 'interact' && rest?.ride) {
        actions.onGadget?.('carousel', mine, { again: true }); // 🎠 坐著再上一次發條
        return true;
      }
      if (actions.state === 'sofa' && name === 'interact' && rest) {
        const tea = teaNear();
        if (tea) {
          actions.onGadget?.('tea', mine, tea);
          return true;
        }
      }
      // 🎹 坐在鋼琴前按 E：再彈一段
      if (actions.state === 'piano' && name === 'interact') {
        actions.onPiano?.();
        return true;
      }
      if (actions.state === 'free' && name === 'interact') {
        const u = nearUse();
        // 🍽️ 站在餐桌旁按 E：直接坐到最近的空椅子（再按 E 吃／擺料理）
        if (u?.gadget?.id === 'dine') {
          const ch = seats
            .filter((q) => q.dine && q.dine.x === u.gadget.cell.x && q.dine.z === u.gadget.cell.z && !this.seatTaken?.(q))
            .sort((a, b) => Math.hypot(lastPos.x - a.x, lastPos.z - a.z) - Math.hypot(lastPos.x - b.x, lastPos.z - b.z))[0];
          if (ch) u.seat = ch;
          else {
            actions.hud.toast(t('椅子都坐滿了'));
            return true;
          }
          u.gadget = null;
        }
        if (u?.gadget) {
          actions.onGadget?.(u.gadget.id, mine, u.gadget);
          return true;
        }
        const s = u?.seat;
        if (s && this.seatTaken?.(s)) {
          actions.hud.toast(t('這個位置有人了'));
          return true;
        }
        if (s) {
          // 坐下：坐在家具中間；躺下：腳在床尾、頭朝床頭（家具的後面）
          const kind = s.piano ? 'piano' : s.bounce ? 'bounce' : s.sleep ? 'sleep' : 'sofa';
          const off = s.sleep ? 0.3 : s.dine || s.bounce || s.bath || s.bathKind || s.piano ? 0 : 0.06; // 餐桌椅子、彈簧床、浴缸：在正中間
          rest = { x: s.x + Math.sin(s.a) * off, y: s.y, z: s.z + Math.cos(s.a) * off, sx: s.x, sz: s.z, kind, actions, star: s.star };
          if (s.ride) {
            // 🎠 坐上去：跟著馬走，沒在轉就自己轉起來
            rest.ride = s;
            rest.mover = s.mover;
            rest.local = new THREE.Vector3();
            rest.back = { x: lastPos.x, z: lastPos.z };
            actions.onGadget?.('carousel', mine, { seated: true });
          }
          if (s.bathKind) rest.back = { x: lastPos.x, z: lastPos.z };
          if (s.mover?.parent && !s.ride) {
            // 🪑 坐的點換成「會動的那一塊」自己的座標，之後每幀跟著它（坐下那一刻的晃動角度很小，誤差看不出來）
            s.mover.updateMatrixWorld(true);
            rest.mover = s.mover;
            rest.local = s.mover.worldToLocal(new THREE.Vector3(rest.x, rest.y, rest.z));
          }
          actions.rest(kind, s.a);
          actions.dineSeat = s.dine ?? null; // 🍽️ 坐在餐桌的椅子上：按 E 吃桌上的料理
          if (s.dine?.hotpot) actions.onHotpotSit?.();
          actions.kotatsu = !!s.kotatsu; // ♨️ 1/15 暖桌：縮在棉被裡（ActionStateMachine 換姿勢、冒「呼～」）
          if (s.star) actions.onStarSeat?.(s); // 🎈 看星座位：鏡頭抬頭看
          if (s.vanity) actions.onVanity?.(); // 🪞 坐到化妝台前：打開換造型
          actions.shower = s.bathKind === 'shower'; // 🚿 站著沖
          actions.bathSeat = s.bathKind ? s : null; // 🛁 坐著按 E：加入浴劑
          if (s.bath || s.bathKind) actions.onBath?.(s.bathKind); // 🛁 泡澡
          if (s.bath || s.bathKind === 'soak' || s.bounce || s.swing) actions.onFun?.(s.bath || s.bathKind === 'soak' ? 'bath' : s.bounce ? 'bounce' : 'swing'); // 🛝 12/7 稱號（泡澡、彈簧床、鞦韆）
          if (s.piano) actions.onPiano?.(); // 🎹 坐到鋼琴前：開始彈
          // 🔥 小暖爐在旁邊：坐著暖呼呼
          if (stoves.some((q) => q.loft === s.loft && Math.hypot(q.x - s.x, q.z - s.z) < 1.8)) actions.onWarm?.();
          return true;
        }
        if (mine && !(towerZ != null && level)) actions.onBuild?.(); // 🗼 在燈塔上面按 E 不要跳進布置模式
        return true;
      }
      if (actions.state === 'free' && name === 'roast') {
        actions.hud.toast(t('帳篷裡不能生火喔 🔥'));
        return true;
      }
      return false;
    },
    /** 🍲 手機的 F 按鈕：坐在大圓桌旁變「🥢 涮一口」 */
    roastHint: (actions) => (actions?.dineSeat?.hotpot && (actions.state === 'sofa' || actions.state === 'eat') ? ['🥢', t('涮一口')] : null),
    diceSets,
    /** 🍲 某人（世界座標）從火鍋夾菜：最近的那一鍋滾一下 */
    hotpotPop(p) {
      let best = null;
      let bd = 1.6;
      for (const m of tickers) {
        if (!m.userData.hotpot) continue;
        const q = potAt(m);
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd) (bd = d), (best = m);
      }
      best?.userData.hotpot.pop();
      return !!best;
    },
    interactHint(actions) {
      if (actions?.state === 'sofa' && rest && actions.bathSeat?.bathKind === 'soak') return ['🧴', t('入浴劑')];
      if (actions?.state === 'sofa' && actions.dineSeat && rest && !dineHasDish(actions.dineSeat) && teaNear()) return ['🍵', t('喝茶')];
      if (actions?.state === 'sofa' && actions.dineSeat) return ['🍽️', mine ? t('擺料理') : t('吃一份')];
      if (actions?.state === 'sofa' && rest?.ride) return ['🎠', t('上發條')];
      if (actions?.state === 'sofa' && rest && teaNear()) return ['🍵', t('喝茶')];
      if (actions?.state === 'piano') return ['🎹', t('再彈一段')];
      if (actions?.state === 'sofa') return null; // 坐著、旁邊沒有茶具：不顯示按鈕
      const u = nearUse();
      if (u?.gadget) return [gadgetHint(u.gadget.id)[0], t(gadgetHint(u.gadget.id)[1])];
      const s = u?.seat;
      if (s) return s.piano ? ['🎹', t('彈鋼琴')] : s.bounce ? ['🤸', t('跳上去')] : s.bath ? ['🛁', t('泡澡')] : s.bathKind === 'shower' ? ['🚿', t('沖澡')] : s.bathKind === 'toilet' ? ['🚽', t('坐下')] : s.ride ? ['🎠', t('坐上去')] : s.vanity ? ['🪞', t('化妝')] : s.star ? ['🌠', t('看星星')] : s.sleep ? ['🛏️', t('躺下')] : ['🛋️', t('坐下')];
      return mine ? ['🛠️', t('布置')] : null;
    },
    prompt() {
      const u = nearUse();
      if (u?.gadget) return t('<kbd>E</kbd> {icon} {name}', { icon: gadgetHint(u.gadget.id)[0], name: t(gadgetHint(u.gadget.id)[2]) });
      const s = u?.seat;
      if (s) return s.piano ? t('<kbd>E</kbd> 🎹 坐下來彈鋼琴') : s.bounce ? t('<kbd>E</kbd> 🤸 跳上彈簧床') : s.bath ? t('<kbd>E</kbd> 🛁 泡個澡') : s.bathKind === 'shower' ? t('<kbd>E</kbd> 🚿 沖個澡') : s.bathKind === 'toilet' ? t('<kbd>E</kbd> 🚽 坐馬桶') : s.ride ? t('<kbd>E</kbd> 🎠 坐上小馬') : s.vanity ? t('<kbd>E</kbd> 🪞 坐下來換造型') : s.star ? t('<kbd>E</kbd> 🌠 坐下來看星星') : s.sleep ? t('<kbd>E</kbd> 躺下睡一下') : t('<kbd>E</kbd> 坐下');
      // 📱 手機右下角已經有「🛠️ 布置」圓按鈕（作者 12/1：布置出現三次太多）→ 手機不再顯示這行
      return mine && !document.body.classList.contains('touch') ? t('<kbd>E</kbd> 布置帳篷') : null;
    },
    /** ✨ 主人身邊的小精靈要去玩：離 (x,z) 最近、沒有小精靈住的精靈家具（同一層樓）；回傳 { kind, pos(), done() } */
    spiritSpot(x, z, loft = false) {
      let best = null;
      let bd = Infinity;
      for (const s of spSpots) {
        if (s.res || s.busy || s.loft !== loft) continue;
        const d = Math.hypot(s.m.position.x - x, s.m.position.z - z);
        if (d < bd) (bd = d), (best = s);
      }
      return best ? useSpot(best) : null;
    },
    /** 別人（主人）的小精靈正在玩哪一件：用 key 找同一件家具 */
    /** 🔎 測試用：家裡遊蕩的小精靈現在在做什麼 */
    meetStat: () => meetStat,
    wanderInfo: () => wanderers.map((w) => ({ kind: w.meet?.kind ?? '', mode: w.mode, up: !!w.up, y: +w.o.position.y.toFixed(2), x: +w.x.toFixed(2), z: +w.z.toFixed(2), there: !!w.there, meet: !!w.meet })),
    spotByKey(key) {
      const s = spSpots.find((q) => q.key === key);
      if (s?.res?.w) wanderLeave(s.res.w); // 🏡 12/18：遊蕩的小精靈讓位給主人身邊那隻
      else if (s?.claim) wanderLeave(s.claim);
      return s && !s.res && !s.busy ? useSpot(s) : null;
    },
    update(dt, time, camera) {
      if (shellBody) shellBody.userData.star = !!(rest?.star && rest.actions.state === rest.kind); // 🎈 坐在看星座位
      for (const w of shellWatch) w.q.on = !!this.occupied?.(w.x, w.z, w.r);
      shellUpdate?.(dt, time, camera);
      for (const m of tickers) {
        if (!m.visible) continue;
        m.getWorldPosition(_tickPos); // 家具在帳篷裡的位置要換成世界座標（帳篷有縮放、位移），不然永遠算成「離很遠」
        m.userData.near = Math.hypot(lastPos.x - _tickPos.x, lastPos.z - _tickPos.z) < 1.8; // ⛄ 雪人：有人走近就揮手
        if (m.userData.hotpot && (potT -= dt) <= 0) countPots(this.seatedCount);
        m.userData.tick(dt, time);
      }
      chick.update(dt, time, lastPos); // 🐣
      // 🏡 12/18：收起來的小精靈在家裡散步
      if (wanderers.length) {
        camera?.getWorldPosition(_cam);
        wanderUpdate(dt, time, camera ? _cam : undefined);
      }
      // ✨ 精靈家具：鞦韆有小精靈就盪；住在家裡的小精靈睡覺、盪、在玩具旁邊跳
      if (spSpots.length) {
        camera?.getWorldPosition(_cam);
        for (const s of spSpots) {
          const on = !!(s.res || s.busy);
          if (s.seat) {
            s.amp = (s.amp ?? 0) + ((on ? 0.42 : 0.03) - (s.amp ?? 0)) * Math.min(1, dt * 1.5);
            s.seat.rotation.x = Math.sin(time * 2.3 + s.ph) * s.amp;
          }
          const r = s.res;
          if (!r) continue;
          if (s.kind === 'nest') r.o.position.y = r.base.y + Math.sin(time * 1.2 + s.ph) * 0.015;
          else if (s.kind === 'toy') {
            // 在毛線球、皮球旁邊繞小圈，偶爾跳一下
            const a = time * 0.8 + s.ph;
            r.o.position.set(r.base.x + Math.sin(a) * 0.12, r.base.y + Math.abs(Math.sin(time * 3.1 + s.ph)) * 0.08, r.base.z + Math.cos(a) * 0.1);
          }
          r.o.userData.update(dt, time + s.ph, camera ? _cam : undefined);
        }
      }
      // 🌱 澆水後植物晃一晃
      for (const gd of gadgets) {
        const m = gd.mesh;
        if (!m?.userData.wiggle) continue;
        m.userData.wiggle = Math.max(0, m.userData.wiggle - dt * 0.8);
        m.rotation.z = Math.sin(time * 14) * 0.08 * m.userData.wiggle;
      }
      // 🛏️ 彈簧床：有人在上面跳，網面跟著彈（大家都看得到：occupied 也算別人）
      for (const m of tickers) if (m.userData.item === 'pass_bouncebed') m.userData.bounce = !!this.occupied?.(m.position.x, m.position.z, 0.3);
      // 🛁 浴室系列：哪個位置有人（自己、別人都算）→ 水滴、沖水；🧴 入浴劑的水色（伺服器記的，大家一樣）
      for (const m of tickers) {
        const b = m.userData.busy;
        if (!b) continue;
        const at = CATALOG_BY_ID[m.userData.item]?.bathAt;
        const ca = Math.cos(m.rotation.y);
        const sa = Math.sin(m.rotation.y);
        for (let i = 0; i < b.length; i++) b[i] = !!this.occupied?.(m.position.x + at[i][0] * ca + at[i][1] * sa, m.position.z - at[i][0] * sa + at[i][1] * ca, 0.25);
        if (!m.userData.setSalt) {
          m.userData.onFlush ??= () => m.userData.near && this.onFlush?.();
          continue;
        }
        const s = home.salt?.[`${m.userData.cell.x},${m.userData.cell.z}`];
        const k = s && s.until > Date.now() ? s.k : null;
        if (k !== m.userData.salt) m.userData.setSalt(k);
      }
      // ♨️ 暖桌：哪一邊有人坐（自己、別人都算），那一邊棉被底下透出暖光
      for (const m of tickers) {
        const w = m.userData.warm;
        if (!w) continue;
        const ca = Math.cos(m.rotation.y);
        const sa = Math.sin(m.rotation.y);
        for (let i = 0; i < KOTATSU_SEATS.length; i++) {
          const [dx, dz] = KOTATSU_SEATS[i];
          w[i] = !!this.occupied?.(m.position.x + dx * ca + dz * sa, m.position.z - dx * sa + dz * ca, 0.25);
        }
      }
      // 🪑 小搖椅：有人坐著就前後搖
      for (const m of rockingChairs) {
        const want = this.occupied?.(m.position.x, m.position.z, 0.35) ? 0.12 : 0;
        m.userData.amp = (m.userData.amp ?? 0) + (want - (m.userData.amp ?? 0)) * Math.min(1, dt * 2);
        m.rotation.x = Math.sin(time * 2.2) * m.userData.amp;
      }
      // 🪺 吊籃椅：籃子繞著鉤子輕輕晃
      for (const { o, m } of swingers) {
        const big = m.userData.item === 'pass_moonhammock'; // 🌙 月亮吊床比較大、躺的人在中間
        const want = this.occupied?.(m.position.x + (big ? 0.4 * Math.cos(m.rotation.y) : 0), m.position.z - (big ? 0.4 * Math.sin(m.rotation.y) : 0), big ? 0.75 : 0.35) ? (big ? 0.1 : 0.07) : 0.025;
        o.userData.amp = (o.userData.amp ?? want) + (want - (o.userData.amp ?? want)) * Math.min(1, dt * 1.5);
        o.rotation.z = Math.sin(time * 1.4 + m.position.x) * o.userData.amp;
        o.rotation.x = Math.sin(time * 1.1 + m.position.z) * o.userData.amp * 0.5;
      }
      // 🔥 坐在小暖爐旁邊：燈光暖一點、亮一點（火光一閃一閃）
      const warm = rest && rest.actions.state === rest.kind && stoves.some((q) => Math.hypot(q.x - rest.sx, q.z - rest.sz) < 1.8);
      warmK += ((warm ? 1 : 0) - warmK) * Math.min(1, dt * 2);
      light.intensity = lightBase * (0.96 + Math.sin(time * 1.7) * 0.03 + warmK * (0.22 + Math.sin(time * 9) * 0.04));
      light.color.copy(lightColor).lerp(WARM, warmK * 0.6);
      // 🐠 魚缸裡的魚游來游去
      for (const f of swimmers) {
        // 剛餵過魚：游快一點（用累加的相位，速度變了也不會跳一下）
        f.userData.ph = (f.userData.ph ?? time * 0.7) + dt * (performance.now() < feedUntil ? 2.2 : 0.7);
        const u = f.userData.ph + f.parent.position.x;
        const sw = f.userData.swim;
        f.position.x = Math.sin(u) * sw.range;
        f.position.z = Math.cos(u * 0.8) * sw.range * (sw.zk ?? 0.5);
        f.position.y = sw.y + Math.sin(u * 1.7) * 0.03;
        if (f.userData.tail) f.userData.tail.rotation.y = Math.sin(u * 7) * 0.35; // 尾巴擺一擺
        f.rotation.y = sw.face ? Math.sin(u * 0.6) * 0.45 : Math.cos(u) > 0 ? 0 : Math.PI; // 🐙 face：臉一直朝前面
      }
    },
  };
}
