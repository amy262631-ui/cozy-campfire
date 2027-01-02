/**
 * 迷霧森林露營地：即時多人伺服器（Express + Socket.io）
 *
 * - 玩家加入／離開廣播、斷線自動清除
 * - 客戶端以 20Hz 送出自己的狀態，伺服器每 50ms 把整個房間的狀態「打包」廣播一次
 * - 營火的生命值（fuel）由伺服器統一管理，所有人看到同一團火
 * - 分流：每個分流最多 100 人（可用環境變數 CHANNEL_MAX、CHANNELS 調整），全滿時自動開新分流
 * - 每日統計：來訪人數、停留時間、疊石頭⋯（不存個人資料），網址 /stats 可以看
 * - 繪馬、告示牌留言、釣魚排行是所有分流共用的；營火、點唱機、玩家則各分流獨立
 * - 正式部署時同一個埠也負責提供 dist/ 的網頁檔案
 *
 * 啟動：npm run server（預設埠 3000，可用環境變數 PORT 更改）
 */
import express from 'express';
import compression from 'compression';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';
import { monitorEventLoopDelay } from 'node:perf_hooks'; // 🔎 12/18 記憶體爆掉偵查：主機忙不忙得過來
import { fileURLToPath } from 'node:url';
import * as storage from './storage.js';
import { createResidents, publicNpc } from './npc.js';
import { createMerchant } from './merchant.js';
import { guardSocket, fixCoins } from './handlers/guard.js';
import { takeOver, createHandover, MY_ID } from './handlers/handover.js';
import { createAway } from './handlers/away.js';
import { createGroupEmote } from './handlers/groupEmote.js';
import { fixSleigh } from './handlers/sleighFix.js';
import { EGG_N, EGG_BITS } from '../src/game/emoteEggs.js';
import { createNewYear } from './handlers/newYear.js';
import { HB_SHOW } from '../src/game/cnyRed.js';
import { createContest } from './handlers/contest.js';
import { createOnsen } from './handlers/onsen.js'; // ♨️ 12/24 溫泉谷捐贈
import { onsenOn } from '../src/game/onsen.js'; // 👗 2027/3 起每月穿搭比賽
import { createLantern } from './handlers/lantern.js'; // 🏮 2/12～2/20 元宵花燈
import { isLantern, LAN_MAX } from '../src/game/lantern.js';
import { createMarket } from './handlers/market.js'; // 🛍️ 週末市集
import { createCnyRed } from './handlers/cnyRed.js'; // 🧧 2/5～2/11 新春紅包
import { createEnnichi } from './handlers/ennichi.js'; // 🏮 營地緣日
import { createHomeLayouts } from './handlers/homeLayouts.js';
import { makeMaze } from '../src/game/maze.js'; // 🌀 12/13 作者的迷宮配置（/api/maze）
import { mazeOpen, mazeWeek, mazeDay, mazeMinSec, mazeMakeup, MAZE_REST, MAZE_CHEST_PC, MAZE_PRIZE, MAZE_BOARD_N, MAZE_NAMES_N } from '../src/game/mistMaze.js'; // 🧭 12/20 迷霧迷宮
import { packItems, LAYOUT_SLOTS } from '../src/game/homeLayouts.js';
import { merchantWants, merBag, MER_CAP, MER_NEAR, merOn, MER_TRADES, MER_TRADE_BY_ID, merTradeToday, merMonthly, merPool, MER_BONUS, merJobToday } from '../src/game/merchant.js';
import { merWeekOn, merWeekKey, merNews, merOldShelf, merOldLeft, MER_SETS, OLD_PER_WEEK } from '../src/game/merWeekly.js';
/** 🐻 熊老闆用哪一天算（本機測試：MER_DAY_TEST=2027-01-08；Render 不要設） */
const merDay = () => process.env.MER_DAY_TEST || dayKey();
import geoip from 'geoip-country';
import { FISH, DEX_BONUS, dexGain, catchGain, FISH_MAX_CM, rollFish, rollSize, DEX_TOTAL, SHINY_CHANCE, SHINY_DEX_GAIN, SHINY_BONUS, SHINY_TOTAL, canShiny, isLimitedFish, isDexFish, isRodFish, crownCount } from '../src/fishing/fishData.js';
import { BOAT_RACE, raceGrid, raceTouch, makeBoatRoute, raceCpsOf } from '../src/game/boatRace.js';
import { RACE_LANTERNS, makeRaceRoute, HUNT_SPOTS, HUNT_COUNT, HUNT_GAIN, TOUCH_R, spotFree, HUNT_MIST, MIST_HUNT_SPOTS, huntShowTimes } from '../src/game/miniSpots.js';
import { OUTFITS, OUTFIT_BY_ID, outfitCode, dailyOutfit, weeklyOutfit, nextDateOutfit, sponsorOutfits, XMAS_OUTFITS, XMAS_STREAK, CNY_OUTFITS, FISH_OUTFIT_OLD_PRICE, CREEL_REFUND, chefLook, mergedOf, okC } from '../src/game/outfits.js';
import { todaySpecial, SHINY_DAY_MULT, isOpen, open1204, openNext, open1211 } from '../src/game/dailySpecial.js';
import { DECO_OPS, FLOOR_BY_ID, WALL_BY_ID, DECO_COLOR_BY_ID } from '../src/game/homeDeco.js';
import { NB_FD as NB_FD0, NB_DAYS, NB_GIFTS, nbNextDay } from '../src/game/newbie.js';
const NB_FD = process.env.NB_FD_TEST || NB_FD0; // 本機測試可以改（Render 不要設）
/** 🍀 稀有魚保底（作者 12/2）：連續這麼多條沒有 ★4 以上，下一條保證 ★4 以上（釣魚大賽中不保底） */
const PITY_N = 30;
import { SPOT_OPEN, spotXZ, GATHER_SPOTS, GATHER_ITEMS, isLimited, gatherDexItems, regrowMs, GATHER_FIRST_GAIN, GATHER_DEX_BONUS, gatherItemAt, isNight, GATHER_R, NET_PRICE, BUG_WANDER, BUG_CATCH_R } from '../src/game/gathering.js';
import { shrimpOpen } from '../src/game/shrimpPond.js';
SPOT_OPEN.pond = shrimpOpen; // 🦐 12/19 蝦池開了，池子那邊的 4 個採集點搬到左邊海岸
import { aquaOpen, nightWaterOn, clamPick, clamRegrowMs, CLAM_TOGETHER_R, CAGE_SPOTS, CAGE_NEAR, aqTankFish, NW_GAP } from '../src/game/aquatic.js';
import { SOURCES, cleanSource, sourceFrom } from '../src/game/sources.js';
import { ANNOUNCE_TPL, ANNOUNCE_MAX, ANNOUNCE_LATE_MS } from '../src/game/announce.js';
import { GATHER_BY_ID, treasureTime, TREASURE_MAX, taipeiMonth } from '../src/game/gathering.js';
import { giftInfo, basketCat, GIFT_DAILY_CAP, GIFT_MIN_DAYS, GIFT_SEND_MAX, GIFT_MAX_N, giftBag, giftOwn } from '../src/game/gifts.js';
import { recycleValue } from '../src/game/furnitureCatalog.js'; // ♻️ 12/18 家具回收
const PEARL_PRICE = 70; // 🫧 12/18 熊老闆收珍珠的價錢（一顆）
const RELEASE_SPIRIT_PER = 10; // 🌊 12/19 放生每 10 條小精靈 +1
const RELEASE_SPIRIT_MAX = 5; // 一天最多 +5
import { tideNow, tideOpen, tool2Open, TIDE_TOOL_BY_ID, toolFor, OYSTER_POSTS, TIDE_ROCKS, digHoles, TIDE_CAP, TIDE_R, TIDE_NEAR_R, tidePick, tideCount } from '../src/game/tidal.js'; // 🦪 12/25 潮間帶
import { CROP_BY_ID, GARDEN_MAX, gardenMax, GARDEN_EXPAND, gardenSlotsOf, WATER_MAX, CROP_FIRST_GAIN, readyAtOf, stageOf, TRELLIS, OVERRIPE_MS, OVERRIPE_GET } from '../src/game/garden.js';
import { FISH_CRAFT, FERT_MAX, DOUGH_MAX, craftableFish } from '../src/game/fishCraft.js';
import { DRY_MS as DRY_MS_SERVER, dryCap, dryable, dryState, DRY_OUT, GLOW_MAX, JELLY_GLOW, sdoughable, SEABOX_N, SEABOX_FURN, seaBoxItems, takeFrom } from '../src/game/seafood.js';
import { canMake, takeMaterials, materialOf } from '../src/game/materials.js';
import { RECIPE_BY_ID } from '../src/game/crafting.js';
import { DISH_BY_ID, dishFirstGain, BUFF_MS, DISH_FX, activeBuff, homeCanCook, dishOn, seaOk, spaEggOk, takeSpaEgg, OVEN_GAME, goldId, bookOver } from '../src/game/cooking.js';
import { HEN_FROM, COOP_PRICE, HEN_PRICE, HEN_MAX, FEED_PER_DAY, GOLD_EGG, HEN_COLORS, fatOf, fatNext, eggsOf, eggIn, canFeed, henMigrate, feedWait, layOnFeed, layMorning, morningPending } from '../src/game/hens.js';
import { LEGENDS, LEGEND_BY_ID, LEGEND_GAIN, legendHour, taipeiHour } from '../src/game/legendRules.js';
import { OWL_HOURS, OWL_STAY_MS, OWL_EVERY_MS, OWL_POOP_MS, OWL_NEAR } from '../src/game/owl.js';
import { RIVER_FROM, COOP_GAIN, COOP_MIN_TAPS, COOP_SEC, SKIP_PER_DAY, SKIP_GOOD, skipBounces, DUCK_PER_DAY, DUCK_MS, DUCK_FIRST_GAIN, DUCK_EGG_CHANCE } from '../src/game/river.js';
import { pickleCap, pickleState, PICKLE_MS } from '../src/game/pickle.js';
import { BOATS, BOAT_FROM, BOAT_MS, BOAT_MAX, BOAT_SLOTS, FEED_PRICE, FEED_MS, BOAT_LUCK, DOCK_END, DOCK_HALF, keepOnLake, seatAt, OWN_BOAT_PRICE, OWN_BOAT_MS, OWN_NAME_MAX, BOAT_COLORS, MOOR_SLOTS, OWN_SAIL_MAX, BOAT_COLLECT_FROM } from '../src/game/boats.js';
import { SOOTY_AT, potResult, parseToken, SEASON_BY_ID, SEASON_PRICE, SEASON_USES, SEASON_CAP, SEASON_MAX, POT_MAX, FISH_KEEP_CAP, POT_BY_ID } from '../src/game/potCooking.js';
import { MUSEUM_BY_ID, DONATE_PER_DAY, dishFits, museumItems, museumCats, museumCountable, MUSEUM_ALL_PC } from '../src/game/museum.js';
import { kiteMine } from '../src/game/kite.js'; // 🪁 魚風箏
import { ROD_SHOP_BY_ID, rodPerk, rodTier, paintSkin, okColor, PAINT_DEFAULT, isPaintRod, paintColsOf } from '../src/game/rods.js';
import { LURES, LURE_IDS, LURE_MS, LURE_BAG_MAX, BUG_BAIT, glowMul, DEEP_SIZE_POW, RELEASE_PER, RELEASE_DAY_MAX } from '../src/game/lures.js';
import { TRASH, TRASH_BY_ID, TRASH_MAX, TRASH_ROOM, RECYCLE_GAIN, RECYCLE_DAILY_CAP, TRASH_FIRST_GAIN, TRASH_DEX_OUTFIT, pickTrash } from '../src/game/trash.js';
import { LAYOUT as CAMP_LAYOUT } from '../src/rooms/campLayout.js';
import { PASS, PASS_TIERS, PASS_PLANS, FREE, SPONSOR, SPONSOR_BOX, sponsorAmounts, sponsorMin, sponsorTier, SPONSOR_END, SPONSOR_END_DAY, passMonthFurn, passMonthLooks, passLookMonth } from '../src/game/pass.js';
import { BOARD_ON, BOARD_GAMES, BOARD_MIN, BOARD_MAX as BG_MAX, BOARD_WIN, BOARD_DAY_CAP, FROG_HOLES } from '../src/game/boardGames.js';
import crypto from 'node:crypto';
import { SHOP, hashPassword, checkPassword, validateCredentials, newHome, available, validCell, TENT_STYLES, TENT_SHAPES, homeId, GIFTS, GIFT_FURNITURE, CATALOG_BY_ID, gridOf, expandPrice, expandHome, maxItems, ownMax, stackAt, stackCheck, moveStack, hasLoft } from './homes.js';
import { cleanNameText, AUTHOR_MARK } from '../src/game/nameRules.js';
import { isDisc, hasColors, ALL_COLORS, fishFits, LOGIN_GIFTS, isLoftCell, ITEMS_CAP, ALL_ITEMS_CAP, roomFor, MOUNT_PRICE, MOUNT_WALLS_MAX, fixWallSides } from '../src/game/furnitureCatalog.js';
import { YARD_BY_ID, hasYard, isBigYard, isDoorYard, normYard, YARD_SMALL_MAX } from '../src/game/yardCatalog.js';
import { SIGN_BY_ID } from '../src/game/signCatalog.js';
import { HOLIDAYS, HOL_TASK_GAIN, HOL_STEP_GAIN, HOL_GOLD_GAIN, holidayNow, nextHoliday, holGoal, taipeiHM, holBonus } from '../src/game/holiday.js';
import { bountyOf, BOUNTY_FROM, BOUNTY_STAMP } from '../src/game/bounty.js';
import { RP, RP_OUTFIT, splitPack, rpTitle } from '../src/game/redpack.js';
import { grantTitleList, TITLE_BY_ID, SOCIAL_N } from '../src/game/titles.js';
import { createCustomTitles } from './handlers/customTitles.js';
import { createWeekPick } from './handlers/weekPick.js'; // 🎁 12/9 每週任務做完自己挑
import { createAquaCage } from './handlers/aquaCage.js'; // 🪤 12/11 水底籠子
import { spiderNestAct } from './handlers/spiders.js'; // 🕸️ 2/22 蜘蛛小窩
import { isSpider, nestSlots } from '../src/game/spiders.js';
import { createLampBugs, SEEN_TYPES } from './handlers/lampBugs.js'; // 🔦 2/22 迷霧森林照蟲
import { lampOn, lampOpen, BUG_ON_MIN, HOUSE_SLOTS, HOUSE_MAX } from '../src/game/lampBugs.js';
import { createTreasureMap } from './handlers/treasureMap.js'; // 🗺️ 1/25 每週藏寶圖
import { createRideCarry } from './handlers/rideCarry.js';
import { createHandHold } from './handlers/handHold.js'; // 🤝 12/26 牽手
import { createCocoa } from './handlers/cocoa.js'; // ☕ 12/31 請新朋友喝熱可可
import { createParrots } from './handlers/parrots.js'; // 🦜 3/15 鸚鵡
import { createChick } from './handlers/chick.js'; // 🐣 彩蛋節孵出來的小雞
import { createEggFest } from './handlers/eggFest.js'; // 🥚 3/26 彩蛋節
import { createSquirrels } from './handlers/squirrels.js'; // 🐿️ 4/2 松鼠搗蛋
import { sqOn } from '../src/game/squirrel.js';
import { createPotHat } from './handlers/potHat.js'; // 🪴 5/1 盆栽帽
import { createFlowerCart } from './handlers/flowerCart.js'; // 💐 5/1 門口花車
import { createFruitTrees } from './handlers/fruitTrees.js'; // 🌳 3/15 搖樹、木桶果樹
import { createNightWater } from './handlers/nightWater.js'; // 🔦 12/11 夜間照水（12/25 開）
import { createOctopus } from './handlers/octopus.js'; // 🐙 12/12 湖中間的章魚壺（1/8 開）
import { createShrimpPond } from './handlers/shrimpPond.js'; // 🎣 12/12 釣蝦場（1/15 開）
import { createMailSheet } from './handlers/mailSheet.js'; // ✉️ 12/28 玩家來信抄到作者的試算表
import { createStaffChat, STAFF_NAME } from './handlers/staffChat.js'; // 💬 12/9 後台跟線上玩家說話 // ✏️ 12/8 作者自己做稱號
import { createRpThanks } from './handlers/rpThanks.js';
import { createCampHome } from './handlers/campHome.js'; // 🏕️ 搬家價格、🏷️ 帳篷取名（12/8）
import { createTitles } from './handlers/titles.js';
import { SKY_N } from '../src/game/constellations.js'; // 🔭 12/29 燈塔望遠鏡找星座
import { createFitting } from './handlers/fitting.js'; // 👒 12/23 試衣間
import { XEV_BOX_GAIN, XEV_GIFTS, XEV_ROD, XEV_STREAK, boxDays, SLEIGH_DROP, SNOWMAN, SNOWMAN_POS, xevIndex, boxOn, boxStreak, boxDaysLeft, snowmanOn, snowStage, snowBuildOn } from '../src/game/xmasEvent.js';
import { DAILY_BY_ID, WEEKLY_BY_ID, CAT_TROPHY, MAKEUP_ORDER, STAMP_ALL_PC, DAILY_DUP_PC, WEEKLY_DUP_PC, TROPHY_DUP_PC, WEEK_TROPHY_TIERS, DAILY_GAIN, STAMP_MONTH, STAMP_DAILY, STAMP_WEEKLY, WEEKLY_PLANT_AT, WEEKLY_BAIT_AT, CAT_TROPHY_AT, dailyOf, dailySwapTo, weeklyOf, weekKey } from '../src/game/quests.js';
import { SPIRIT_STAGE_AT, SPIRIT_XP, SPIRIT_DAY_CAP, SPIRIT_FEED_DAY, SPIRIT_FEED_XP, SPIRIT_FAV_XP, SPIRIT_CHANGE_PRICE, SPIRIT_KINDS, SPIRIT_FAV, SPIRIT_EGG_PRICE, SPIRIT_FIRST_PRICE, SPIRIT_EGG_MS, SPIRIT_MAX, SPIRIT_ACT_KIND, SPIRIT_NIGHT_STAR, SPIRIT_PLAY_DAY, SPIRIT_ACCS, SPIRIT_ACC_BY_ID, spiritStage, autoKind, spiritCode } from '../src/game/spiritRules.js';
import { isXmasDay as isXmasDay0, isXmasShopDay as isXmasShopDay0, monthOn, seasonShopDay } from '../src/game/season.js';
const isXmasDay = (k) => process.env.XMAS_TEST === '1' || isXmasDay0(k);
/** 🧧 新年家具 1/1～2/20 才賣（本機測試：CNY_TEST=1；Render 不要設） */
const cnyShopDay = (k) => process.env.CNY_TEST === '1' || seasonShopDay('cny', k);
const isXmasShopDay = (k) => process.env.XMAS_TEST === '1' || isXmasShopDay0(k); // 🛒 聖誕商品賣到 1/15 // 本機測試用：XMAS_TEST=1 假裝現在是聖誕期間（Render 不要設）
import { translate, translateStats } from './translate.js';
import { FUR_TOTAL, BASE_FUR, PREMIUM_FUR, TAIL_BY_ID, EAR_BY_ID, SPECIES_TAIL, SPECIES_EARS } from '../src/game/looks.js';
import { tzFmt } from '../src/game/tzFmt.js'; // 🧠 12/18 日期格式重複用（記憶體爆掉的原因）

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const ROOM_DEFS = {
  forest_main: { label: '中央大營火', capacity: 100 },
  tent_focus: { label: '專注帳篷', capacity: 30 },
  treehouse_music: { label: '森林樹屋', capacity: 30 },
  lake_dock: { label: '湖畔碼頭', capacity: 30 },
  tent_social: { label: '交流帳篷', capacity: 40 },
  campground: { label: '帳篷營地', capacity: 60 },
  mist_forest: { label: '迷霧森林', capacity: 60 },
  maze: { label: '迷霧迷宮', capacity: 60 }, // 🧭 12/20 週末才開
  onsen: { label: '溫泉谷', capacity: 60 }, // ♨️ 12/24 1/4 才開
};
/** 分流：每個分流最多幾人、平常開幾個、最多開到幾個 */
const CHANNEL_MAX = Number(process.env.CHANNEL_MAX) || 100;
const BASE_CHANNELS = Number(process.env.CHANNELS) || 1; // 人少時大家聚在一起，滿了才自動加開
const MAX_CHANNELS = 30;
/** 自動選分流時，人數低於這個比例的分流優先（熱鬧但不擠） */
const COZY_RATIO = 0.8;
const SONG_COUNT = 20; // 內建 3 首＋之後放進來的錄音檔
const DEFAULT_ROOM = 'forest_main';

const TICK_MS = 50; // 20Hz 廣播
const MAX_FUEL = 100;
const BURN_RATE = 0.22; // 與前端 Campfire.js 相同
const WOOD_FUEL = 25;
const WOOD_COOLDOWN_MS = 1500;
const FUR_COUNT = FUR_TOTAL; // 毛色數量（5 種一般＋特殊毛色）
const SPECIES_COUNT = 6; // 狐狸、貓、熊、兔、熊貓、柴犬
const ACTION_STATES = new Set([
  'idle', 'walk', 'run', 'addWood', 'roast', 'eat', 'ride', 'blanket', 'stargaze', 'fish', 'reel', 'showFish', 'octo', // 🐙 拉章魚壺
  'wave', 'salute', 'bye', 'pray', 'wish', 'dance', 'clap', 'jump', 'heart', 'bow', 'think', 'cry', // 表情動作（11/30 多 7 個）
  'pick', 'catch', 'plant', 'water', 'shuck', 'rake', 'paste', 'snow', 'snowCheer', 'shake', // ⛄ 12/21 堆雪人 // 採摘、揮網捕蟲、種菜、澆水、🦪 撬牡蠣、挖貝、🍢 打魚漿
  'sofa', 'sleep', 'bounce', 'piano', // 🛋️ 坐沙發、躺床、🛏️ 彈簧床、🎹 彈鋼琴
  'boat', // ⛵ 坐在船上
  'shrimp', // 🎣 1/15 坐在釣蝦池邊
  'tug', 'tugPull', 'tugDrag', 'squid', 'squidReel', 'squidLunge', 'octoShow', // 🐙🦑 12/21 船上拔河、夜釣、舉起來
  'pillion', // 🚲 12/21 坐腳踏車後座
  'drive', 'carpool', // 🚙 12/28 開越野車、坐別人的車
]);
const EMOJIS = new Set(['😊', '😂', '🥰', '👍', '❤️', '🎉', '😴', '🥺', '😮', '🔥', '✨', '🍡', '🎵', '🌠', '🍵', '☕', '🍢', '🍞']); // 🍢 12/19 打魚漿（旁邊的人看得到） // 🎵 彈吉他／鋼琴、🌠 看到流星、🍵☕ 喝茶（家具小功能用，表情面板不顯示）
const MAX_WISHES = 40;
const MAX_NOTES = 60;
/** 舊的留言、繪馬不刪，留著給大家翻頁看（最多這麼多則） */
const ARCHIVE_MAX = 1500;
const HISTORY_PAGE = 20;
const recent = (arr, n) => arr.slice(-n);
/**
 * 12/5 施工區 8：改名後，告示牌、繪馬、漂流瓶、標本櫃、排行榜都顯示最新的名字
 *   紀錄裡有 vid（v）或家的代號（hid）就查現在的名字；查不到（舊紀錄、帳號不見了）才用當時存的名字
 */
const liveName = (vid, old) => (vid && (players[vid]?.nm || players[vid]?.look?.name || homes[vid]?.name)) || old || '';
/** 留言上的家代號 → 玩家（沒買帳篷的人不在 homes 裡，要連 players 一起找；只給顯示名字用，不影響拜訪帳篷） */
const hidAnyCache = new Map();
const vidOfHidAny = (hid) => {
  const v = vidOfHid(hid);
  if (v) return v;
  if (hidAnyCache.has(hid)) return hidAnyCache.get(hid);
  for (const vid of Object.keys(players)) {
    const k = homeId(vid);
    hidAnyCache.set(k, vid);
    if (k === hid) return vid;
  }
  return null;
};
const liveNotes = (arr) => arr.map((x) => (x.hid ? { ...x, name: liveName(vidOfHidAny(x.hid), x.name) } : x));
/** 12/5（作者：家裡留言板等等也要）：帳篷留言本／郵筒（v＝家代號）、誰來過、心願樹裝飾、石塔的石頭（v＝vid）→ 現在的名字 */
const liveHomeNotes = (arr) => (arr ?? []).map((x) => (x?.v ? { ...x, n: liveName(vidOfHidAny(x.v), x.n) } : x));
const liveVN = (arr) => (arr ?? []).map((x) => (x?.v ? { ...x, n: liveName(x.v, x.n) } : x));
const liveCairns = () => shared.cairns.map(liveVN);
/**
 * 🎉 12/10 標本櫃集滿的慶祝（作者「集滿有慶祝」）：
 *   某一類集滿 → 全營地公告一次（totals.mCat 記下來）
 *   全部集滿（傳說目擊牆不算）→ 公告＋每個捐過的人送 🏛️ 紀念獎盃＋MUSEUM_ALL_PC 松果（只有第一次，totals.mAll）
 */
function museumCheer(type) {
  const open = museumItems().filter(museumCountable);
  const say = (text) => {
    const m = { tpl: '', text, at: Date.now() };
    lastAnnounce = m;
    io.emit('announce', m);
  };
  totals.mCat ??= {};
  const cat = museumCats().find((c) => c.id === type);
  const inCat = open.filter((x) => x.type === type);
  if (cat && inCat.length && inCat.every((x) => museum[x.id]) && !totals.mCat[type]) {
    totals.mCat[type] = Date.now();
    const who = new Set(inCat.map((x) => museum[x.id]?.v).filter(Boolean)).size;
    say(`🎉 標本櫃「${cat.icon} ${cat.zh}」全部集滿了！謝謝 ${who} 位旅人一起捐`);
    console.log(`[標本櫃] ${cat.zh} 集滿（${who} 人）`);
  }
  if (!totals.mAll && open.length && open.every((x) => museum[x.id])) {
    totals.mAll = Date.now();
    const donors = new Set(Object.values(museum).map((x) => x?.v).filter((v) => v && players[v]));
    for (const v of donors) {
      giveQuestFurn(v, 'q_tro_museum');
      giveTo(v, MUSEUM_ALL_PC, 'museumAll');
    }
    setTimeout(() => say(`🏛️ 營地標本櫃全部集滿了！捐過的 ${donors.size} 位旅人都收到紀念獎盃和 ${MUSEUM_ALL_PC} 顆松果，謝謝大家 💛`), 4000);
    console.log(`[標本櫃] 全部集滿！送 ${donors.size} 人紀念獎盃`);
  }
  saveJson('totals.json', totals);
}
const liveMuseum = () => Object.fromEntries(Object.entries(museum).map(([k, x]) => [k, x?.v ? { ...x, n: liveName(x.v, x.n) } : x]));
const liveRec = () => Object.fromEntries(Object.entries(totals.frec ?? {}).map(([k, x]) => [k, x?.v ? { ...x, n: liveName(x.v, x.n) } : x]));
/** 石塔祈願：幾座石塔、每座最多幾顆（與前端 cairns.js 相同） */
const CAIRN_COUNT = 6;
const CAIRN_MAX = 99;
const STACK_COOLDOWN_MS = 2000;
// 魚：索引 0~9（8、9 是垃圾，不列入排行），尺寸上限
const FISH_COUNT = FISH.length;
const JUNK = new Set(FISH.flatMap((f, i) => (f.junk ? [i] : [])));
/** ♻️ 釣到垃圾放進袋子的是哪一件：🥾 舊靴子 → 舊皮鞋、🍾 漂流瓶 → 玻璃瓶（信也是從這裡來），其他照湖裡的垃圾隨機（輪胎、手機⋯只有釣魚拿得到） */
const junkTrashId = (f) => (f.junk === 'boot' ? 'old_boot' : f.junk === 'bottle' && f.glass ? 'glass_bottle' : pickTrash('lake').id);

// ---------- 分流與房間資料 ----------
/** 所有分流共用：繪馬、告示牌留言、釣魚排行 */
const shared = { wishes: [], notes: [], board: [], cairns: [], lakeNews: [] };
/** @type {Map<number, { ch: number, fuel: number, rooms: Map<string, { players: Map<string, any>, song: number }> }>} */
const channels = new Map();
const key = (ch, roomId) => `${ch}:${roomId}`;
/** 🏕️ 帳篷營地分區：A 區＝campground，B 區以後＝campground@1、@2…（同一分流不同區看不到彼此在走） */
const baseRoom = (rid) => String(rid).split('@')[0];
const campZoneOf = (rid) => (String(rid).startsWith('campground@') ? Number(String(rid).split('@')[1]) || 0 : 0);
const campRid = (zone) => (zone > 0 ? `campground@${zone}` : 'campground');
/** 垃圾在帳篷營地：每一區都看得到同一批（各區的房間都要通知） */
const trashKeys = (c, base) => (base === 'campground' ? [...c.rooms.keys()].filter((k) => baseRoom(k) === 'campground').map((k) => key(c.ch, k)) : key(c.ch, base));
function ensureRoom(c, rid) {
  if (!c.rooms.has(rid)) c.rooms.set(rid, { players: new Map(), npcs: new Map(), song: 0 });
  return c.rooms.get(rid);
}

function makeChannel(ch) {
  const c = { ch, fuel: 55, rooms: new Map() };
  for (const id of Object.keys(ROOM_DEFS)) c.rooms.set(id, { players: new Map(), npcs: new Map(), song: 0 });
  channels.set(ch, c);
  // 營地居民（電腦角色，名牌標示清楚，不算人數）
  c.residents = createResidents({
    ch,
    room: (id) => c.rooms.get(id),
    emit: (roomId, ev, data) => io.to(key(ch, roomId)).emit(ev, data),
    addWood: (n) => {
      if (c.fuel > 80) return;
      c.fuel = Math.min(MAX_FUEL, c.fuel + WOOD_FUEL);
      io.to(key(ch, 'forest_main')).emit('fire', { fuel: c.fuel, by: n.id, name: n.name, npc: true });
    },
    packFish: () => Math.floor(Math.random() * 4) * 1000 + Math.round(12 + Math.random() * 25),
  });
  // 🛒 熊老闆（作者 11/30）：推小攤車到處走的收購商
  c.merchant = null;
  ensureMerchant(c);
  return c;
}
/** 🐻 熊老闆：開張日到了才推車出來（伺服器 12/3 就開著，12/4 0 點自己出現，不用重開） */
function ensureMerchant(c) {
  if (c.merchant || !merOn()) return;
  const ch = c.ch;
  c.merchant = createMerchant({
    ch,
    god: () => cnyRed.god(), // 🧧 初五：扮財神、整天在營火廣場
    room: (id) => c.rooms.get(id),
    emit: (roomId, ev, data) => io.to(key(ch, roomId)).emit(ev, data),
    emitAll: (ev, data) => {
      for (const rid of c.rooms.keys()) io.to(key(ch, rid)).emit(ev, data);
    },
  });
}
/** 每個人的帳篷（不分分流） */
const homeRooms = new Map();
const chCount = (c) => {
  let n = 0;
  for (const r of c.rooms.values()) n += r.players.size;
  // 帳篷裡的人（帳篷不分分流）：算回他原本所在的分流
  for (const r of homeRooms.values()) for (const p of r.players.values()) if (p.ch === c.ch) n++;
  return n;
};
/** 保持基本分流數；全部滿了就開新的；多開的分流沒人了就收掉 */
function tidyChannels() {
  for (let i = 1; i <= BASE_CHANNELS; i++) if (!channels.has(i)) makeChannel(i);
  const list = [...channels.values()];
  if (list.every((c) => chCount(c) >= CHANNEL_MAX) && channels.size < MAX_CHANNELS) {
    let n = 1;
    while (channels.has(n)) n++;
    makeChannel(n);
  }
  for (const c of list) {
    if (c.ch > BASE_CHANNELS && chCount(c) === 0 && [...channels.values()].some((o) => o !== c && chCount(o) < CHANNEL_MAX)) {
      c.residents?.remove();
      c.merchant?.remove();
      channels.delete(c.ch);
    }
  }
}
tidyChannels();

const channelList = () =>
  [...channels.values()].sort((a, b) => a.ch - b.ch).map((c) => ({ ch: c.ch, count: chCount(c), max: CHANNEL_MAX }));

/**
 * 選分流：指定的分流有位子就用它；沒指定（0）就自動挑
 * 「最熱鬧但還沒擠」的那一個，讓大家盡量遇得到人。
 */
function pickChannel(wanted) {
  tidyChannels();
  if (wanted) {
    const c = channels.get(wanted);
    return c && chCount(c) < CHANNEL_MAX ? c : null;
  }
  const open = [...channels.values()].filter((c) => chCount(c) < CHANNEL_MAX);
  const cozy = open.filter((c) => chCount(c) < CHANNEL_MAX * COZY_RATIO).sort((a, b) => chCount(b) - chCount(a) || a.ch - b.ch);
  if (cozy.length) return cozy[0];
  open.sort((a, b) => chCount(a) - chCount(b));
  return open[0] ?? null;
}

// ---------- 存檔：留言、繪馬、石塔、排行、統計（見 storage.js；有設定 Upstash 就永久保存） ----------
const DATA_DIR = path.resolve(__dirname, 'data');
await storage.init(DATA_DIR);
await takeOver(storage.remote); // 🤝 12/22 先請舊機器存好、停手，再讀存檔（handlers/handover.js）
const asArray = (v) => (Array.isArray(v) ? v : []);
const [savedNotes, savedWishes, savedBoard, savedCairns, savedStats, savedPlayers, savedTree, savedCairnLog, savedAccounts, savedHomes, savedIdeas, savedTotals, savedMuseum, savedOrders, savedInvites, savedGrants, savedDms, savedSupport, savedBans, savedChat, savedBottles] = await Promise.all(
  ['notes.json', 'wishes.json', 'board.json', 'cairns.json', 'stats.json', 'players.json', 'tree.json', 'cairnlog.json', 'accounts.json', 'homes.json', 'ideas.json', 'totals.json', 'museum2.json', 'orders.json', 'invites.json', 'grants.json', 'dms.json', 'support.json', 'bans.json', 'chatlog.json', 'bottles.json'].map((f) =>
    storage.load(f),
  ),
);
// 💰 作者 11/30「省錢、不影響玩家」：很久沒來的玩家、很舊的每日統計另外放一份（平常不用每幾分鐘整包重傳）。啟動時兩份合回來，遊戲裡看到的資料完全一樣。
const [oldPlayers, oldStats] = await Promise.all(['players_old.json', 'stats_old.json'].map((f) => storage.load(f)));
const mergeOld = (main, old) => {
  if (!main || typeof main !== 'object' || Array.isArray(main) || !old || typeof old !== 'object') return;
  for (const [k, v] of Object.entries(old)) if (!(k in main)) main[k] = v; // 兩邊都有：以平常那份（比較新）為準
};
mergeOld(savedPlayers, oldPlayers);
mergeOld(savedStats, oldStats);
// 👤 12/18 存檔每人一份（作者勾 H）：開機先讀舊的整包（players.json＋players_old.json），再用「每人一份」蓋上去（每人一份比較新）
//   Render 環境變數 PLAYER_SPLIT=0 → 整個關掉、回到舊做法；PLAYER_SPLIT_RESET=1 → 這次開機不讀每人一份、用整包重新搬一次
//   （退回舊版跑過一陣子、再換回新版時要用 RESET，不然會讀到退回前的舊資料）
const PSPLIT = process.env.PLAYER_SPLIT !== '0';
const splitPlayers = PSPLIT && process.env.PLAYER_SPLIT_RESET !== '1' ? await storage.loadPlayersSplit() : null;
const savedPlayersAll = savedPlayers && typeof savedPlayers === 'object' && !Array.isArray(savedPlayers) ? savedPlayers : {};
if (splitPlayers) for (const [k, v] of Object.entries(splitPlayers)) savedPlayersAll[k] = v;
console.log(
  !PSPLIT
    ? '[存檔每人一份] 關閉中（PLAYER_SPLIT=0），照舊存整包'
    : splitPlayers
      ? `[存檔每人一份] 讀到 ${Object.keys(splitPlayers).length} 人（整包合起來共 ${Object.keys(savedPlayersAll).length} 人）`
      : `[存檔每人一份] 還沒搬過${process.env.PLAYER_SPLIT_RESET === '1' ? '（RESET）' : ''} → 開機後分批搬 ${Object.keys(savedPlayersAll).length} 人`,
);
const asObject = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** 帳號：{ 小寫帳號: { u, salt, hash, vid, at } }（只存加鹽雜湊，不存密碼） */
const accounts = asObject(savedAccounts);
/** 每個人的帳篷：{ vid: { tent, inv: { 家具: 數量 }, items: [{ i, x, z, r }], open } } */
const homes = asObject(savedHomes);
/** 👫 邀請紀錄（作者在 /stats 查核用，最近 400 筆）：[{ at, kind, ref, friend, rn, fn, net, r }] */
const invites = asArray(savedInvites);
/** 💌 好友密頻：{ 'vidA|vidB'（排序過）: [{ f: 寄件人 vid, t, at }] }，每一對最多留 60 則 */
const dms = asObject(savedDms);
/** ⛔ 停權／🔇 禁言（作者 11/16）：{ v: { vid: { t: 'ban'|'mute', until（0＝永久）, at, note, name } }, n: { 網路雜湊: { until, vid, at } } } */
const bans = asObject(savedBans);
bans.v ??= {};
bans.n ??= {};
/**
 * 🛡️ 12/20 作者：營地管理員（後台設定名單；遊戲裡可以刪留言、禁言 1 小時～3 天、停權 1～3 天、檢舉給作者）
 *   mods.json：{ list: { vid: { at, name } }, log: [操作紀錄], rep: [檢舉], day: { vid: { d, n } } }
 *   刪掉的留言原文存在紀錄裡 30 天（撤回時放回去）
 */
const mods = asObject(await storage.load('mods.json'));
mods.list ??= {};
mods.log ??= [];
mods.rep ??= [];
mods.day ??= {};
let modSeq = Math.max(0, ...mods.log.map((x) => x.id ?? 0), ...mods.rep.map((x) => x.id ?? 0));
const MOD_MAX = 5; // 最多幾位管理員
const MOD_DAY_MAX = 20; // 每位每天最多禁言＋停權幾次（帳號被盜也不會亂停一堆人）
const MOD_KEEP_MS = 30 * 86400000; // 刪掉的原文留多久
const MOD_MUTE_H = [1, 3, 6, 12, 24, 48, 72];
const MOD_BAN_H = [24, 48, 72];
const MOD_REASONS = ['罵人', '洗版', '色情', '詐騙', '其他'];
const isMod = (vid) => !!vid && !!mods.list[vid];
/** 🧭 12/20 迷霧迷宮排行榜（作者：週六、週日地圖不一樣 → 每天一張）：{ wk: 日期, rows: [{ v, n, ms }]（每人最好的一次）, first: 今天走到的人數, names: 大樹名牌（最先走到的） } */
const mazeBoard = asObject(await storage.load('mazeboard.json'));
const mazeBoardNow = () => {
  const wk = mazeDay();
  if (mazeBoard.wk !== wk) Object.assign(mazeBoard, { wk, rows: [], first: 0, names: [] });
  mazeBoard.rows ??= [];
  mazeBoard.names ??= [];
  return mazeBoard;
};
/** 這個人現在有沒有被停權／禁言（過期的自動不算） */
const banOf = (vid, kind) => {
  const b = vid && bans.v[vid];
  if (!b || (kind && b.t !== kind && !(kind === 'mute' && b.t === 'ban'))) return null;
  return !b.until || b.until > Date.now() ? b : null;
};
const netBanOf = (net) => {
  const b = net && bans.n[net];
  return b && (!b.until || b.until > Date.now()) ? b : null;
};
/** 💬 公開聊天＋大聲公紀錄（/admin 看；作者 11/18：存進存檔、保留 7 天，最多 6000 則；密頻不記在這裡） */
const CHAT_KEEP_MS = 7 * 86400000;
const chatLog = asArray(savedChat).filter((c) => c && c.at > Date.now() - CHAT_KEEP_MS);
/**
 * 🍾 漂流瓶（作者 11/23，玩家建議）：在湖邊寫一封信（最多 60 字）丟進湖裡，別人釣到漂流瓶時有一半機會裡面有信。
 * 只能回 💗、可以檢舉（2 次自動收起來）；作者在 /admin「🍾 漂流瓶」看、刪。最多留 600 封。
 * [{ k, v（寫的人）, name, text, at, hearts, hv（回過愛心的人）, rep（檢舉的人）, hidden, read（被撈到幾次） }]
 */
const bottles = asArray(savedBottles);
let bottleSeq = bottles.reduce((m, b) => Math.max(m, b.k ?? 0), 0);
const BOTTLE_LEN = 60;
const BOTTLE_PER_DAY = 3;
const BOTTLE_PRICE = 2;
const saveBottles = () => {
  if (bottles.length > 600) bottles.splice(0, bottles.length - 600);
  saveJson('bottles.json', bottles);
};
/** 撈到漂流瓶時挑一封：不是自己寫的、沒被收起來；被讀比較少的優先 */
function pickBottle(vid) {
  const ok = bottles.filter((b) => !b.hidden && b.v !== vid && !(b.rv ?? []).includes(vid)); // 作者 11/23：玩家少，同一封一直撈到很無聊 → 讀過的不會再撈到；都讀過了就只是空瓶子
  if (!ok.length) return null;
  ok.sort((a, b) => (a.read ?? 0) - (b.read ?? 0) || Math.random() - 0.5);
  const pool = ok.slice(0, 12);
  return pool[Math.floor(Math.random() * pool.length)];
}
function logChat(entry) {
  chatLog.push(entry);
  const old = Date.now() - CHAT_KEEP_MS;
  let cut = 0;
  while (cut < chatLog.length && chatLog[cut].at < old) cut++;
  if (chatLog.length - cut > 6000) cut = chatLog.length - 6000;
  if (cut) chatLog.splice(0, cut);
  storage.save('chatlog.json', chatLog, 60000); // 一分鐘存一次（聊天很多，不要每則都寫）
}
/** ✉️ 聯絡作者：[{ id, vid, hid, name, t, at, re, reAt, seen }]（最多 500 則） */
const support = asArray(savedSupport);
const mailSheet = createMailSheet({ list: () => support });
setTimeout(() => mailSheet.start(), 30000).unref?.(); // 開機忙完再補還沒回的信
/** 🎁 作者發的補償紀錄：[{ at, hid, name, what, note }] */
const grants = asArray(savedGrants);
/** 🔭 星空圓頂屋可以選的骨架顏色（跟 src/game/tentShapes.js 的 FRAME_COLORS 一致） */
const FRAME_IDS = new Set(['gold', 'silver', 'white', 'black', 'copper']);
/** 💡 玩家建議（只有作者在 /ideas 看得到）：[{ n, t, at }] */
let ideas = asArray(savedIdeas);
/** 🍽️ 這一格有沒有餐桌（回傳那件餐桌的目錄資料） */
const dineTableAt = (h, x, z) => {
  for (const it of stackAt(h?.items ?? [], x, z)) if (CATALOG_BY_ID[it.i]?.dine) return CATALOG_BY_ID[it.i];
  return null;
};
/**
 * 🍽️ 擺設改了之後整理餐桌上的料理：餐桌搬走了料理跟著搬；餐桌收起來了，料理退回主人
 *   from、to：這次搬家的格子（沒有就不是搬家）
 */
function fixDine(h, vid, from, to) {
  if (!h?.dine) return;
  if (from && to) {
    const k0 = `${from.x},${from.z}`;
    const k1 = `${to.x},${to.z}`;
    if (h.dine[k0]?.length && !dineTableAt(h, from.x, from.z) && dineTableAt(h, to.x, to.z) && !h.dine[k1]?.length) {
      h.dine[k1] = h.dine[k0];
      delete h.dine[k0];
    }
  }
  const w = players[vid];
  for (const [k, list] of Object.entries(h.dine)) {
    const [x, z] = k.split(',').map(Number);
    if (list?.length && dineTableAt(h, x, z)) continue;
    if (w && list?.length) {
      w.dish ??= {};
      for (const d of list) w.dish[d] = (w.dish[d] ?? 0) + 1;
    }
    delete h.dine[k];
  }
}
/** ✨ 11/16 精靈家具：住在家裡的小精靈（收起來的，和「先收起來」的那隻）→ 給帳篷畫在小窩、鞦韆、玩具上 */
const homeOwnerOf = new WeakMap();
/** 🎀 每隻小精靈自己戴的造型（作者 11/22：每隻可以不一樣）。舊存檔沒有 acc／wg 的那隻，照以前大家共用的那套 */
const accWear = (sp, w) => (sp?.acc ?? w?.spiritAcc?.wear) || '';
const accWing = (sp, w) => (sp?.wg ?? w?.spiritAcc?.wing) || '';
function homeSpirits(h) {
  let vid = homeOwnerOf.get(h);
  if (!vid || homes[vid] !== h) {
    vid = Object.keys(homes).find((k) => homes[k] === h);
    if (vid) homeOwnerOf.set(h, vid);
  }
  const w = vid && players[vid];
  if (!w) return [];
  const list = [...(w.spirit?.off ? [w.spirit] : []), ...(w.spiritBox ?? [])].filter((x) => x && (x.own || x.xp > 0));
  return list.slice(0, 12).map((x) => ({ c: spiritCode({ ...x, off: false }, accWear(x, w), accWing(x, w)), n: String(x.nm ?? '').slice(0, 8) }));
}
/** 🧴 2/1 入浴劑：h.salt['x,z'] = { k: 哪一種, t: 到什麼時候 }；過期的順手清掉 */
const SALT_MS = 10 * 60 * 1000;
const saltView = (h) => {
  if (!h.salt) return undefined;
  const now = Date.now();
  const out = {};
  for (const [c, s] of Object.entries(h.salt)) s.t > now ? (out[c] = { k: s.k, ms: s.t - now }) : delete h.salt[c];
  if (!Object.keys(h.salt).length) delete h.salt;
  return out;
};
/** 🫧 湖底泡泡屋：玻璃外面游的是主人自己釣過的魚（最多 6 種、每天換一批；[[魚, 公分]…]） */
const bubbleOwner = new WeakMap();
const bubbleFish = (h) => {
  if (!bubbleOwner.has(h)) bubbleOwner.set(h, Object.keys(homes).find((v) => homes[v] === h));
  const dex = players[bubbleOwner.get(h)]?.dex ?? {};
  const list = Object.keys(dex).map(Number).filter((f) => FISH[f] && !FISH[f].junk).sort((a, b) => a - b);
  if (list.length <= 6) return list.map((f) => [f, dex[f]]);
  const from = (Math.floor((Date.now() + 288e5) / 864e5) * 6) % list.length;
  return Array.from({ length: 6 }, (_, i) => list[(from + i) % list.length]).map((f) => [f, dex[f]]);
};
const carAt = new WeakMap(); // 🎠 這間屋子的旋轉木馬幾點開始轉（不存檔）
const publicHome = (h) =>
  h
    ? {
        sps: homeSpirits(h), // ✨ 住在家裡的小精靈
        tent: !!h.tent,
        inv: h.inv,
        items: (nestSlots(h.items), h.items), // 🕸️ 蜘蛛小窩的固定號碼
        grid: gridOf(h),
        open: h.open !== false,
        style: h.style ?? 'classic',
        shape: h.shape ?? 'bell',
        shapes: h.shapes ?? ['bell'],
        frame: h.frame ?? 'gold', // 🔭 星空圓頂屋的骨架顏色
        name: h.name ?? '',
        tn: h.tn ?? '', tnc: h.tnc ?? 0, // 🏷️ 帳篷名、取過幾次（12/8）
        au: (campMeta.author && h === homes[campMeta.author]) || undefined, // 🛡️ 12/20 作者的帳篷（管理員在留言本看得到 🛡️）
        salt: saltView(h), // 🧴 泡澡加的入浴劑（還剩多久）
        likes: h.likes?.length ?? 0,
        notes: liveHomeNotes(h.notes), // 12/5：留言本跟著改名
        gifts: h.gifts ?? [],
        rack: h.rack ?? [],
        spN: h.spN?.length ? h.spN : undefined, // 🕸️ 蜘蛛小窩裡的蜘蛛
        bugH: h.bugH?.length ? h.bugH : undefined, // 🦋 蟲屋裡的蟲 [{ id, sh } | null]
        car: Date.now() - (carAt.get(h) ?? 0) < 40000 ? Date.now() - carAt.get(h) : undefined, // 🎠 旋轉木馬已經轉了幾毫秒（後來進門的人也對得上）
        ck: h.ck ? chick.view(h) : undefined, // 🐣 彩蛋節的小雞 { nm, n, w, fed }
        prt: h.prt?.length ? h.prt : undefined, // 🦜 沒帶出門的鸚鵡（站在棲木、鳥籠上）
        mounts: h.mounts ?? [], // 🐟 魚拓標本 [{ f, s, d }]
        fd: h.shape === 'bubble' ? bubbleFish(h) : undefined, // 🫧 泡泡屋外面游的魚
        gfTank: h.gfTank ?? [], // 🏮 緣日金魚缸裡游的金魚（最新 5 條）
        pk: pickleState(h.pickle ?? []).ready, // 🏺 醃好幾顆鹹鴨蛋（陶缸上冒 ✨）
        dk: dryState(h.dry ?? []).ready.length, // 🧺 12/19 竹篩曬盤曬好幾樣
        disc: h.disc || undefined, // 📀 12/29 唱片機的唱盤顏色（第幾個；0＝黑色不送）
        song: h.song ?? null, // 📀 帳篷點的歌（null＝還沒點過 → 預設星空搖籃曲）
        cinv: h.cinv ?? {},
        yard: (() => { const y = normYard(h.yard ?? { own: [] }); return { own: y.own, on: y.on, sm: y.sm, dc: y.dc }; })(),
        plot: h.plot ?? null, // 🏕️ 固定營位 { z, n }
        sign: h.sign ?? 'wood', // 🪧 門牌造型
        signs: h.signs ?? ['wood'],
        moves: h.moves ?? 0, // 搬過幾次家（第一次免費）
        dine: h.dine ?? {}, // 🍽️ 餐桌上擺的料理 { "x,z": [料理 id…] }
        deco: h.deco ?? null, // 🎨 屋裡的地板、牆壁 { f, w }
        decoOwn: h.decoOwn ?? [],
      }
    : { tent: false, inv: {}, items: [], grid: gridOf(null), open: true, style: 'classic', shape: 'bell', shapes: ['bell'], name: '', likes: 0, notes: [], gifts: [] };
/** 公開代號 → vid（找不到回傳 null） */
const hidCache = new Map();
function vidOfHid(hid) {
  if (hidCache.has(hid)) return hidCache.get(hid);
  for (const vid of Object.keys(homes)) {
    const k = homeId(vid);
    hidCache.set(k, vid);
    if (k === hid) return vid;
  }
  return null;
}
/**
 * 🏕️ 固定營位（11/07）：每頂帳篷有固定的門牌「A 區 7 號」，所有人看到的位置都一樣。
 *   homes[vid].plot = { z: 區（0＝A）, n: 1～24 }；作者一開始住 A 區 1 號（camp.json 的 author），之後也能像大家一樣搬走。
 *   新版第一次啟動：7 天（原 15）內有上線的照最近上線排，每區先住 18 頂、每 4 號留 1 個空位（4、8、12…），前中後都有空地可以搬。
 *   7 天（原 15）沒上線（月票有效、作者除外）讓出營位；帳篷、家具、菜園都留著，回來自動分新營位（優先原本那區）。
 */
const CAMP_PLOTS = 24;
const campMeta = asObject(await storage.load('camp.json')); // { author: vid, migrated: 時間 }
const saveCamp = () => saveJson('camp.json', campMeta);
const RELEASE_MS = 7 * 864e5; // 11/08 作者：15 天改 7 天（7 天沒來就算不玩了，讓位給新人；回來自動分空位）;
const zoneName = (z) => String.fromCharCode(65 + (z % 26)) + (z >= 26 ? String(Math.floor(z / 26) + 1) : '');
const plotLabel = (p) => (p ? `${zoneName(p.z)} 區 ${p.n} 號` : '');
/** 🏕️ 12/9 vid → { owner, at }：斷線那一刻在誰的帳篷裡（switchRoom back 用） */
const wasInHome = new Map();
const isAuthorVid = (vid) => !!vid && vid === campMeta.author;
/** 🌰 /stats 不算的自己人（作者 11/25：貓鈴鐺是自己人，作者會直接給他松果）。只排除統計，不影響玩 */
//   ⚠️ 11/26 修正：ItHBnIf-LbSO 是 /admin、/stats 上顯示的「玩家編號」（homeId，vid 算出來的），不是 vid 本身 → 兩種都比對
const STATS_SKIP_VIDS = new Set(['ItHBnIf-LbSO']);
/** /stats 松果存量、固定玩家、小精靈表要不要跳過這個人：作者帳號＋自己人 */
/** 🙈 12/18 作者「親友團不要算進松果統計」：後台玩家卡片按「🙈 不算進統計」加進來（存在 camp.json 的 statSkip，再按一次取消） */
const statSkipSet = new Set(Array.isArray(campMeta.statSkip) ? campMeta.statSkip : []);
/** 🎭 作者分身（12/28）：campMeta.alts = { 作者 vid: 分身 vid }；分身就是普通玩家，只是不算進統計、後台標出來 */
const altSet = new Set(Object.values(campMeta.alts ?? {}));
const statsSkip = (vid) => isAuthorVid(vid) || altSet.has(vid) || !!players[vid]?.author || STATS_SKIP_VIDS.has(vid) || STATS_SKIP_VIDS.has(homeId(vid)) || statSkipSet.has(vid);
/** 最近一次上線（每天第一次進來記的 wal.last，和帳篷最近有動靜的時間，取比較晚的） */
function lastSeen(vid) {
  const d = players[vid]?.last ? Date.parse(`${players[vid].last}T23:59:00+08:00`) : 0;
  return Math.max(Number.isFinite(d) ? d : 0, homes[vid]?.at ?? 0);
}
function takenPlots() {
  const m = new Map();
  for (const [vid, h] of Object.entries(homes)) if (h?.tent && h.plot) m.set(`${h.plot.z}:${h.plot.n}`, vid);
  return m;
}
/** 找空營位：gaps＝一開始搬遷時跳過 4、8、12…號（留空地）；zone＝優先哪一區 */
function freePlot(taken, { gaps = false, zone = null } = {}) {
  const order = zone != null ? [zone, ...Array.from({ length: 60 }, (_, i) => i).filter((z) => z !== zone)] : Array.from({ length: 60 }, (_, i) => i);
  for (const z of order) {
    for (let n = 1; n <= CAMP_PLOTS; n++) {
      if (z === 0 && n === 1 && !campMeta.author) continue; // 作者還沒按「這台裝置是作者」之前，A 區 1 號先留著
      if (gaps && n % 4 === 0) continue;
      if (!taken.has(`${z}:${n}`)) return { z, n };
    }
  }
  return null;
}
/** 分一個營位給這頂帳篷（作者第一次分配到 A 區 1 號；之後作者也可以搬走，A 區 1 號就變普通營位）；回傳營位 */
function assignPlot(vid, opts = {}) {
  const h = homes[vid];
  if (!h?.tent) return null;
  const taken = takenPlots();
  if (isAuthorVid(vid) && (!taken.has('0:1') || taken.get('0:1') === vid)) h.plot = { z: 0, n: 1 };
  else h.plot = freePlot(taken, opts);
  return h.plot;
}
/** 新版第一次啟動：一次性搬遷（只跑一次） */
function migrateCamp() {
  if (campMeta.migrated) return;
  const now = Date.now();
  const list = Object.entries(homes)
    .filter(([vid, h]) => h?.tent)
    .map(([vid]) => vid)
    .sort((a, b) => lastSeen(b) - lastSeen(a));
  for (const vid of list) delete homes[vid].plot;
  let n = 0;
  for (const vid of list) {
    const keep = isAuthorVid(vid) || now - lastSeen(vid) < RELEASE_MS || passActive(players[vid]);
    if (!keep) continue;
    assignPlot(vid, { gaps: true });
    homes[vid].plotNew = 1; // 下次進來跳提示「你的帳篷有了固定門牌」
    n++;
  }
  campMeta.migrated = now;
  saveCamp();
  saveJson('homes.json', homes);
  console.log(`[營地] 固定營位搬遷完成：${n} 頂分到營位，${list.length - n} 頂超過 7 天沒上線先不分`);
}
/** 讓位：7 天沒上線（月票有效、作者除外）讓出營位，每小時檢查一次 */
setInterval(() => {
  const now = Date.now();
  let n = 0;
  for (const [vid, h] of Object.entries(homes)) {
    if (!h?.tent || !h.plot || isAuthorVid(vid) || passActive(players[vid])) continue;
    if (now - lastSeen(vid) < RELEASE_MS) continue;
    h.plotOld = h.plot.z;
    delete h.plot;
    n++;
  }
  if (n) {
    saveJson('homes.json', homes);
    console.log(`[營地] ${n} 頂帳篷超過 7 天沒上線，讓出營位`);
  }
}, 3600000);
/** 每一區住了幾頂（換區選單用） */
function zoneCounts() {
  const c = [];
  for (const h of Object.values(homes)) if (h?.tent && h.plot) c[h.plot.z] = (c[h.plot.z] ?? 0) + 1;
  const max = Math.max(1, c.length);
  return Array.from({ length: max }, (_, z) => c[z] ?? 0);
}
/** 👣 帳篷營地每一區現在幾個人（11/08 作者：換區格子旁邊要看得到）：在那一區走動的人（同分流）＋在那一區帳篷裡的人 */
function zoneOnline(ch, len) {
  const out = Array(len).fill(0);
  const c = channels.get(ch);
  if (c) for (const [k, r] of c.rooms) if (baseRoom(k) === 'campground') { const z = campZoneOf(k); if (z < len) out[z] += r.players.size; }
  for (const [owner, r] of homeRooms) {
    const z = homes[owner]?.plot?.z;
    if (r.players.size && z != null && z < len) out[z] += r.players.size;
  }
  return out;
}
/** 帳篷營地某一區：長度 24 的陣列，第 i 格＝那一區 i+1 號（沒人住＝null） */
function campList(zone = 0, selfVid = null) {
  const out = Array(CAMP_PLOTS).fill(null);
  const onv = new Set([...io.sockets.sockets.values()].map((s) => s.data.vid).filter(Boolean)); // 🗺️ 營地地圖：主人在線上
  for (const [vid, h] of Object.entries(homes)) {
    if (!h?.tent || !h.plot || h.plot.z !== zone) continue;
    out[h.plot.n - 1] = {
      hid: homeId(vid),
      mine: vid === selfVid,
      author: isAuthorVid(vid),
      plot: h.plot,
      name: h.name ?? '',
      tn: h.tn ?? '', // 🏷️ 帳篷名（12/8）
      shape: h.shape ?? 'bell',
      style: h.style ?? 'classic',
      frame: h.frame ?? 'gold',
      sign: h.sign === 'galaxy' && passTier(players[vid])?.id !== 'star' ? 'wood' : (h.sign ?? 'wood'), // 星空門牌：月票到期就換回木頭
      open: h.open !== false,
      likes: h.likes?.length ?? 0,
      n: homeRooms.get(vid)?.players.size ?? 0,
      garden: gardenView(h),
      hens: isOpen({ from: HEN_FROM }) ? (h.hens ?? []).map((x) => [x.c, fatOf(x.fed), (x.fd === dayKey() && x.fn > 0 ? 1 : 0) | (eggsOf(x) ? 2 : 0)]) : [], // 🐔 小肥雞（毛色、胖胖等級、狀態：1 今天吃過 2 有蛋可以撿——12/6 雞舍名牌用）
      yard: normYard(h.yard)?.on ?? null, // 大型擺設
      sm: h.yard?.sm ?? [], // 小型擺設（最多 3 個）
      ft: h.yard?.sm?.includes('fruit_tub') ? fruitTrees.tubView(h) : undefined, // 🌳 木桶果樹 [哪一種, 階段]
      dc: h.yard ? normYard(h.yard).dc : [], // 🎄 門口裝飾（拱門、門上花圈）
      on: onv.has(vid),
      mk: market.shelf(h), // 🛍️ 週末小攤
      vo: (vanOn.get(vid) ?? 0) > Date.now() ? 1 : undefined, // 🚐🚃 小餐車／露台開著
    };
  }
  return out;
}
/** 🥕 菜園給大家看的樣子：[[作物, 階段], ...]（空的格子是 null） */
// 🎋 12/18 第三格＝瓜棚還能用幾次（沒蓋＝不放；0＝壞了）；空格但有瓜棚 → ['', 0, 次數]
/**
 * 🎋 12/19 作者「瓜和菜一起種」：有瓜棚的格子變兩層——地上種菜（h.garden）、棚子上種瓜（h.vn），各算各的時間、各收各的
 *   以前瓜種在 h.garden → 搬到 h.vn（地上空出來可以種菜）
 */
function fixVine(h) {
  if (!h?.garden) return;
  h.garden.forEach((sl, i) => {
    if (!sl?.c || !CROP_BY_ID[sl.c]?.vine) return;
    h.vn ??= [];
    if (!h.vn[i]?.c) h.vn[i] = sl;
    h.garden[i] = null;
  });
}
const layerOf = (h, v) => (v ? (h.vn ??= []) : (h.garden ??= []));
// 12/19 第四、五格＝棚子上的瓜（作物、階段）：[菜, 階段, 瓜棚次數, 瓜, 瓜的階段]
const gardenView = (h, now = Date.now()) => {
  fixVine(h);
  return Array.from({ length: gardenSlotsOf(h) }, (_, i) => {
    const tr = h?.tr?.[i];
    const g = h?.garden?.[i]?.c ? [h.garden[i].c, stageOf(h.garden[i], now)] : ['', 0];
    const v = h?.vn?.[i]?.c ? [h.vn[i].c, stageOf(h.vn[i], now)] : null;
    if (tr == null) return g[0] ? g : null;
    return v ? [...g, tr, ...v] : [...g, tr];
  });
};
/** 🥒 收成一格（一格收、全部收共用）：熟透的爬藤瓜變紅色苦瓜籽／菜瓜布；爬藤的瓜收一次瓜棚少 1 次。回傳 { id, n, ripe, broke, crop } */
function harvestSlot(h, i, wal, now = Date.now(), v = false) {
  const arr = layerOf(h, v); // 🎋 v＝棚子上那一層
  const sl = arr[i];
  const c = CROP_BY_ID[sl.c];
  const ripe = !!c.vine && now >= readyAtOf(sl) + OVERRIPE_MS;
  let id = c.id;
  let n = c.yield[0] + Math.floor(Math.random() * (c.yield[1] - c.yield[0] + 1)) + (sl.w?.length ? 1 : 0); // 有朋友澆過水，多收一個
  if (ripe) {
    const g = OVERRIPE_GET[c.vine];
    id = g.id;
    n = g.n[0] + Math.floor(Math.random() * (g.n[1] - g.n[0] + 1));
  }
  arr[i] = null;
  wal.bk ??= {};
  wal.bk[id] = (wal.bk[id] ?? 0) + n;
  if (id === 'loofah_sponge') (wal.cnt ??= {}).sponge = (wal.cnt.sponge ?? 0) + n; // 🏅 菜瓜布達人
  let broke = false;
  if (c.vine && h.tr?.[i] != null) {
    h.tr[i] = Math.max(0, h.tr[i] - 1);
    broke = h.tr[i] === 0;
  }
  return { id, n, ripe, broke, crop: c };
}
/** 採集圖鑑：找到過哪些（就算用掉、捐掉也還在）；第一次找到回傳 true */
function discover(w, id) {
  w.gdex ??= Object.fromEntries(Object.keys(w.bk ?? {}).filter((k) => GATHER_BY_ID[k]).map((k) => [k, 1]));
  if (w.gdex[id]) return false;
  w.gdex[id] = 1;
  return true;
}
const gdexOf = (w) => Object.keys(w?.gdex ?? Object.fromEntries(Object.keys(w?.bk ?? {}).filter((k) => GATHER_BY_ID[k]).map((k) => [k, 1])));
/** 🏛️ 營地標本櫃：{ 品項: { n: 第一個捐的人, at } }（所有分流共用；museum2.json＝11/4 測試完重新開始） */
const museum = asObject(savedMuseum);

// ---------- ✨ 營火寶藏（晚上 8～10 點）：營火附近偶爾藏一個稀有寶物，同一分流先找到的人拿走 ----------
const TREASURE_ITEMS = GATHER_ITEMS.filter((x) => x.type === 'treasure');
const TREASURE_EVERY = [Number(process.env.TREASURE_MIN_SEC) || 120, Number(process.env.TREASURE_MAX_SEC) || 300]; // 每隔 2～5 分鐘冒一個
let treasureSeq = 0;
const treasureOn = () => process.env.TREASURE_ALWAYS === '1' || treasureTime();
function pickTreasure() {
  const w = (x) => (x.rarity >= 3 ? 1 : 3);
  let r = Math.random() * TREASURE_ITEMS.reduce((a, x) => a + w(x), 0);
  for (const x of TREASURE_ITEMS) if ((r -= w(x)) <= 0) return x;
  return TREASURE_ITEMS[0];
}
const publicTreasures = (c) => (c.treasures ?? []).map((x) => ({ k: x.k, x: x.x, z: x.z, i: x.item })) /* ✨ 走近看得到是什麼 */;
function tickTreasures() {
  const on = treasureOn();
  const now = Date.now();
  for (const c of channels.values()) {
    c.treasures ??= [];
    if (!on) {
      if (c.treasures.length) {
        c.treasures = [];
        io.to(key(c.ch, 'forest_main')).emit('treasures', { list: [] });
      }
      c.nextTreasure = 0;
      continue;
    }
    if (!c.nextTreasure) c.nextTreasure = now + 20000; // 剛開始：20 秒後冒第一個
    if (c.treasures.length >= TREASURE_MAX || now < c.nextTreasure) continue;
    const used = new Set(c.treasures.map((x) => x.spot));
    const free = HUNT_SPOTS.map((p, i) => ({ ...p, i })).filter((p) => !used.has(p.i) && spotFree(p, xevDay())); // ⛄ 雪人旁邊不放
    const p = free[Math.floor(Math.random() * free.length)];
    if (!p) continue;
    c.treasures.push({ k: ++treasureSeq, spot: p.i, x: p.x + (Math.random() - 0.5) * 1.2, z: p.z + (Math.random() - 0.5) * 1.2, item: pickTreasure().id });
    c.nextTreasure = now + (TREASURE_EVERY[0] + Math.random() * (TREASURE_EVERY[1] - TREASURE_EVERY[0])) * 1000;
    io.to(key(c.ch, 'forest_main')).emit('treasures', { list: publicTreasures(c), fresh: true });
  }
}
// 🪟 12/19 專注帳篷紗窗（日本玩家「Ambient Social Presence」；作者 14:04「入口那一處就是紗網」「要真的看到外面實際情形，沒有虛假」「1.2 都顯示」＝名字、聊天泡泡）：
//   專注帳篷裡有人，就每 0.5 秒把「同分流營火廣場」大家的位置、動作送過去（最多 12 人＋營地居民）；
//   有人進出、換衣服、帳篷裡多了人，或每 20 秒，另外附上完整外觀（名字、毛色、造型）→ 窗外照真的樣子畫
setInterval(() => {
  const now = Date.now();
  for (const c of channels.values()) {
    const ft = c.rooms.get('tent_focus');
    if (!ft?.players.size) {
      c.plazaSig = '';
      continue;
    }
    const pr = c.rooms.get('forest_main');
    const ps = pr ? [...pr.players.values()].slice(0, 12) : [];
    const npcs = pr ? [...(pr.npcs?.values() ?? [])] : [];
    const s = {};
    for (const p of ps) s[p.id] = packState(p);
    for (const p of npcs) s[p.id] = packState(p);
    const sig = `${ft.players.size}|${npcs.length}|${ps.map((p) => `${p.id}:${p.name}:${p.ot ?? ''}:${p.oc ?? ''}:${p.fur}`).join(',')}`;
    const msg = { s };
    if (sig !== c.plazaSig || now - (c.plazaAt ?? 0) > 20000) {
      msg.info = [...ps.map(publicInfo), ...npcs.map(publicNpc)];
      c.plazaSig = sig;
      c.plazaAt = now;
    }
    io.to(key(c.ch, 'tent_focus')).except(BG).compress(!!msg.info).emit('plazaView', msg);
  }
}, 500);
setInterval(tickTreasures, 5000);

// ---------- ♻️ 垃圾：湖邊、帳篷營地路邊、中央營火區偶爾冒出來，同一分流誰看到誰撿 ----------
const TRASH_EVERY = [Number(process.env.TRASH_MIN_SEC) || 150, Number(process.env.TRASH_MAX_SEC) || 360]; // 每個地方每 2.5～6 分鐘冒一件
let trashSeq = 0;
const TRASH_PLACES = Object.keys(TRASH_MAX);
const PLACE_OF_ROOM = Object.fromEntries(TRASH_PLACES.map((p) => [TRASH_ROOM[p], p]));
function trashSpot(place, c) {
  const r = Math.random;
  if (place === 'shore') {
    // 🔦 12/11 作者「淺灘的動物不要跟垃圾混在一起」：離晚上冒出來的螃蟹、水母 2 公尺以上（試幾次）
    for (let i = 0; i < 8; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const p = { x: side * (1.4 + r() * 7), z: 1.9 + r() * 1.7 };
      if (i === 7 || !(c?.nw ?? []).some((q) => Math.hypot(q.x - p.x, q.z - p.z) < NW_GAP.trash)) return p;
    }
  }
  if (place === 'camp') {
    const path = r() < 0.8 ? CAMP_LAYOUT.loop : CAMP_LAYOUT.entry;
    const p = path[Math.floor(r() * path.length)];
    const side = r() < 0.5 ? -1 : 1;
    return { x: p.x - (p.tz ?? 0) * 1.25 * side, z: p.z + (p.tx ?? 0) * 1.25 * side };
  }
  const okSpots = HUNT_SPOTS.filter((q) => spotFree(q, xevDay())); // ⛄ 雪人旁邊不放
  const p = okSpots[Math.floor(r() * okSpots.length)];
  return { x: p.x + (r() - 0.5) * 1.6, z: p.z + (r() - 0.5) * 1.6 };
}
const publicTrash = (c, place) => (c.trash?.[place] ?? []).map((x) => ({ k: x.k, x: x.x, z: x.z, item: x.item }));
function tickTrash() {
  const now = Date.now();
  // 🎉 假日：大掃除垃圾冒得快、多；雞蛋節藏彩蛋；整點小高潮多冒一波／一顆大金蛋
  const H = holNow();
  const hourKey = H?.peak ? `${H.key}:${Math.floor(now / 3600000)}` : '';
  for (const c of channels.values()) {
    c.trash ??= {};
    c.nextTrash ??= {};
    c.nextEgg ??= {};
    const burst = hourKey && c.peakKey !== hourKey;
    if (burst) c.peakKey = hourKey;
    let goldPlace = burst && H.id === 'egg' ? TRASH_PLACES[Math.floor(Math.random() * TRASH_PLACES.length)] : '';
    for (const place of TRASH_PLACES) {
      let list = (c.trash[place] ??= []);
      let changed = false;
      const stale = (x) => x.egg && ((x.item === 'hegg' || x.item === 'hgold') ? H?.id !== 'egg' : x.item === 'xbig' ? H?.id !== 'xgift' : x.exp && now > x.exp);
      if (list.some(stale)) {
        list = c.trash[place] = list.filter((x) => !stale(x)); // 雞蛋節結束：彩蛋收起來；🎄 聖誕禮物時間到也收
        changed = true;
      }
      const junk = list.filter((x) => !x.egg).length;
      const clean = H?.id === 'clean';
      const max = TRASH_MAX[place] + (clean ? 3 : 0);
      if (clean && burst) {
        for (let i = junk; i < max + 3; i++) list.push({ k: ++trashSeq, ...trashSpot(place, c), item: pickTrash(place).id });
        changed = true;
      } else if (!c.nextTrash[place]) c.nextTrash[place] = now + Math.random() * 60000;
      else if (junk < max && now >= c.nextTrash[place]) {
        list.push({ k: ++trashSeq, ...trashSpot(place, c), item: pickTrash(place).id });
        c.nextTrash[place] = now + (TRASH_EVERY[0] + Math.random() * (TRASH_EVERY[1] - TRASH_EVERY[0])) * 1000 * (clean ? 0.3 : 1);
        changed = true;
      }
      // 🎁 聖誕交換禮物：整點在大聖誕樹下冒一個大禮物（先拿到的 +20 🌰）
      if (burst && H.id === 'xgift' && place === 'fire') {
        const ang = Math.random() * Math.PI * 2;
        list.push({ k: ++trashSeq, x: WISH_TREE_XZ.x + Math.sin(ang) * 2.3, z: WISH_TREE_XZ.z + Math.cos(ang) * 2.3, item: 'xbig', egg: true });
        changed = true;
        io.to(key(c.ch, 'forest_main')).emit('holGoldShow', { room: 'forest_main', kind: 'xbig' });
      }
      if (H?.id === 'egg') {
        const eggs = list.filter((x) => x.egg && x.item === 'hegg').length;
        if (eggs < 3 && now >= (c.nextEgg[place] ?? 0)) {
          list.push({ k: ++trashSeq, ...trashSpot(place), item: 'hegg', egg: true });
          c.nextEgg[place] = now + (30 + Math.random() * 40) * 1000;
          changed = true;
        }
        if (goldPlace === place) {
          list.push({ k: ++trashSeq, ...trashSpot(place), item: 'hgold', egg: true });
          goldPlace = '';
          changed = true;
          io.to(key(c.ch, TRASH_ROOM[place])).emit('holGoldShow', { room: TRASH_ROOM[place] });
        }
      }
      if (changed) io.to(trashKeys(c, TRASH_ROOM[place])).emit('trash', { room: TRASH_ROOM[place], list: publicTrash(c, place) });
    }
  }
}
setInterval(tickTrash, 10000);

// ---------- 🌟 森林傳說（11/19）：很少很少才會經過的大大守護神；同一區的人一起看到 ----------
/** 正在經過的：「分流:房間」→ { id, t0, dur, dir } */
const legendNow = new Map();
const legendMsg = (lg) => ({ id: lg.id, el: Date.now() - lg.t0, dur: lg.dur, dir: lg.dir });
function tickLegends() {
  const now = Date.now();
  const test = Number(process.env.LEGEND_TEST) || 0; // 本機測試：LEGEND_TEST=1 每次都出現、不看時間（Render 不要設）
  if (!test && !isOpen({ from: '2026-11-19' })) return; // 🗓️ 11/20 才開
  for (const c of channels.values()) {
    for (const [rid, r] of c.rooms) {
      const k = key(c.ch, rid);
      const cur = legendNow.get(k);
      if (cur && now > cur.t0 + cur.dur) legendNow.delete(k);
      if (legendNow.has(k) || !r.players.size) continue;
      for (const L of LEGENDS) {
        if (!L.rooms.includes(baseRoom(rid))) continue;
        if (!test && (!legendHour(L) || (L.xmas && !isXmasDay(dayKey())))) continue;
        if (Math.random() >= (test || L.chance / 2)) continue; // 每 30 秒擲一次＝每分鐘 chance
        const lg = { id: L.id, t0: now, dur: L.dur, dir: Math.random() < 0.5 ? 1 : -1 };
        legendNow.set(k, lg);
        io.to(k).emit('legend', legendMsg(lg));
        console.log(`[傳說] ${L.zh} 出現在 ${c.ch} 分流 ${ROOM_DEFS[baseRoom(rid)]?.label ?? rid}（${r.players.size} 人）`);
        break;
      }
    }
  }
}
setInterval(tickLegends, 30000);
/** 撿到一件垃圾：放進垃圾袋、記進垃圾圖鑑（第一次撿到送松果；全部收集完送淨灘小隊造型） */
function gotTrash(w, vid, id) {
  w.tbag ??= {};
  w.tbag[id] = (w.tbag[id] ?? 0) + 1;
  w.tdex ??= {};
  const first = !w.tdex[id];
  w.tdex[id] = (w.tdex[id] ?? 0) + 1;
  let done = false;
  if (first && TRASH.every((x) => w.tdex[x.id]) && !w.tdone) {
    w.tdone = true;
    done = true;
    grantOutfit(vid, TRASH_DEX_OUTFIT, 'eco');
  }
  totals.trash = (totals.trash ?? 0) + 1;
  saveJson('totals.json', totals);
  return { first, done, gain: first ? TRASH_FIRST_GAIN[TRASH_BY_ID[id].rarity] ?? 1 : 0 };
}
const trashView = (w) => ({ tbag: w?.tbag ?? {}, tdex: w?.tdex ?? {} });
/** 帳篷的房間（每個帳篷一間，所有分流共用）：主人 vid → { players, npcs } */
const homeRoom = (owner) => {
  if (!homeRooms.has(owner)) {
    homeRooms.set(owner, { players: new Map(), npcs: new Map(), song: 0 });
    diag5.home++; // 🔎 記憶體偵查
  }
  return homeRooms.get(owner);
};
/** 存檔：統計和錢包更新很頻繁，等 10 秒合併成一次；其他 2 秒 */
// ⚡ 省流量（作者 11/27：Render 流量超過免費額度，其中約 3GB 是存檔送到 Upstash）：
//   大檔（玩家錢包、統計）最多 3 分鐘存一次（原本 2 分鐘）；帳篷布置連續擺家具時 20 秒沒動才存（原本 8 秒）
//   重新部署、關機前一定會先存完（storage.flush），不會因為這樣掉資料
// 🧯 12/15：記憶體快滿（rss 超過 440MB）時，玩家資料改成 15 秒存一次 → 萬一被主機強制關掉，最多只掉 15 秒（不主動重開，作者 12/15）
// 🔎 12/16 記憶體突增偵查：jemalloc 之後平常很穩，但會有 30 秒內暴衝 100MB 以上又掉回來（開機以來最高 472MB）
//   每 5 秒看一次 rss，比上次多 40MB 以上就印出：最近 10 秒的網址、收到最多的事件、最近存了什麼檔
let evWin = {};
let rssLast = 0;
let muLast = null;
let evPrev = {};
// 🔎 12/18 記憶體爆掉偵查（只加紀錄、不改玩法）：12/18 07:56～07:58 是 100 秒「慢慢爬」到 524MB，每 5 秒都沒超過 +40MB → 上面的突增抓不到
//   diagNet（在 io 建好後設定）：這 5 秒的卡頓、CPU、被限速、送出量、等著送出的資料
//   超過 280MB、或 30 秒內多 60MB → 每 5 秒印一行 [記憶體高]；第一次印時，先補印前 2 分鐘的走勢
let diagNet = null;
const rssHist = []; // 最近 6 次（30 秒）的 rss
const diagRing = []; // 最近 24 次（2 分鐘）的簡短紀錄
let highLastAt = 0;
// 🧯 12/18 作者勾 A：rss 超過 450MB（上限 512MB）→ 馬上把玩家、統計、帳篷存檔（之後 60 秒內不重複）＋走動廣播暫時減半（20→10 次／秒）
//   12/18 07:58 被砍時來不及存檔 → 至少進度不會掉；回到 450MB 以下自動恢復
let memEmerg = false;
let emergSavedAt = 0;
const emergencySave = () => {
  try {
    if (!PSPLIT) saveJson('players.json', players);
    else savePlayersTick(); // 👤 每人一份：只寫有改的人（不轉整包，快滿時不會再借一大塊）
    saveJson('stats.json', stats);
    saveJson('homes.json', homes);
    const t0 = Date.now();
    storage
      .flush(PSPLIT ? ['players.json', 'players_old.json'] : [])
      .then(() => console.log(`[記憶體] 🧯 緊急存檔完成（${Date.now() - t0}ms）`))
      .catch((err) => console.error('[記憶體] 🧯 緊急存檔失敗：', err.message));
  } catch (err) {
    console.error('[記憶體] 🧯 緊急存檔失敗：', err.message);
  }
};
setInterval(() => {
  const mu = process.memoryUsage();
  const rss = mu.rss;
  const now = Date.now();
  const ev = { ...evPrev };
  for (const [k, n] of Object.entries(evWin)) ev[k] = (ev[k] ?? 0) + n;
  let dn = null;
  try {
    dn = diagNet?.() ?? null;
  } catch {}
  const rss30 = rssHist.length >= 6 ? rssHist[0] : 0;
  const up30 = rss30 ? Math.round((rss - rss30) / 1e6) : 0;
  const spike = rssLast && rss - rssLast > 40e6;
  if (!spike && (rss > 280e6 || up30 >= 60)) {
    if (now - highLastAt > 120000 && diagRing.length) console.log(`[記憶體高] 前 2 分鐘（rss／卡頓／等著送）：${diagRing.join(' → ')}`);
    highLastAt = now;
    const top = Object.entries(ev).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k}×${n}`).join(' ');
    let anon = '';
    try {
      anon = `、真的在用 ${Math.round(Number(fs.readFileSync('/proc/self/status', 'utf8').match(/RssAnon:\s+(\d+)/)?.[1] ?? 0) / 1024)}MB`;
    } catch {}
    console.log(`[記憶體高] rss ${Math.round(rss / 1e6)}MB（30 秒內 ${up30 >= 0 ? '+' : ''}${up30}MB${anon}）｜${dn?.text ?? ''}｜事件：${top || '無'}`);
  }
  rssHist.push(rss);
  if (rssHist.length > 6) rssHist.shift();
  const emerg = rss > 450e6;
  if (emerg !== memEmerg) console.log(emerg ? `[記憶體] 🧯 超過 450MB（${Math.round(rss / 1e6)}MB）：緊急存檔、走動廣播暫時減半` : '[記憶體] 回到 450MB 以下：走動廣播恢復');
  memEmerg = emerg;
  if (emerg && now - emergSavedAt > 60000) {
    emergSavedAt = now;
    emergencySave();
  }
  diagRing.push(`${Math.round(rss / 1e6)}/${dn?.lag ?? '?'}ms/${dn?.qKB ?? '?'}KB`);
  if (diagRing.length > 24) diagRing.shift();
  if (spike) {
    const urls = (typeof recentReq !== 'undefined' ? recentReq : []).filter((x) => now - x.t < 10000).map((x) => x.p);
    const top = Object.entries(ev).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}×${n}`).join(' ');
    const w = storage.recentWrites.filter((x) => now - x.t < 15000).map((x) => `${x.file} ${x.kb}KB ${x.ms}ms`).join('、');
    const dH = Math.round((mu.heapTotal - (muLast?.heapTotal ?? mu.heapTotal)) / 1e6);
    const dX = Math.round((mu.external - (muLast?.external ?? mu.external)) / 1e6);
    console.log(`[記憶體突增] +${Math.round((rss - rssLast) / 1e6)}MB → ${Math.round(rss / 1e6)}MB（程式本身 ${dH >= 0 ? '+' : ''}${dH}MB、外部 ${dX >= 0 ? '+' : ''}${dX}MB，其他是底層）｜網址：${urls.join(' ') || '無'}｜事件：${top || '無'}｜存檔：${w || '無'}${dn ? `｜${dn.text}` : ''}`);
  }
  rssLast = rss;
  muLast = mu;
  evPrev = evWin; // 保留前一個 5 秒，合起來看最近 10 秒
  evWin = {};
}, 5000).unref();
let memHigh = false;
setInterval(() => {
  const hi = process.memoryUsage.rss() > 440e6;
  if (hi !== memHigh) console.log(hi ? '[記憶體] ⚠️ 超過 440MB：玩家存檔改成 15 秒一次' : '[記憶體] 回到 440MB 以下：存檔恢復正常');
  memHigh = hi;
}, 30000).unref();
const saveJson = (file, data) =>
  file === 'players.json' && PSPLIT
    ? storage.save(file, () => archSplit(file, data), 1800e3, 1800e3) // 👤 12/18：每人一份負責平常存檔；整包變成 30 分鐘一次的備份
    : file === 'stats.json' || file === 'players.json' ? storage.save(file, ARCH[file] ? () => archSplit(file, data) : data, memHigh ? 15000 : 45000, memHigh ? 15000 : 180000) : file === 'homes.json' ? storage.save(file, data, 60000, 180000) /* 12/17 記憶體：帳篷 20 秒→60 秒存一次（最多 3 分鐘一定存） */ : storage.save(file, data, 8000);

// 🛷 12/6：兩件家具同一個 id（雪橇擺飾／雪橇椅）→ 雪橇椅改新 id，舊存檔開機時換過去（handlers/sleighFix.js）
{
  const n = fixSleigh(homes);
  if (n) {
    console.log(`[雪橇椅] ${n} 戶的聖誕雪橇椅換成新 id（紀念擺飾留著）`);
    saveJson('homes.json', homes);
  }
}

// ---------- 💰 存檔瘦身（作者 11/30）：14 天沒來的玩家、14 天前的每日統計，另外存一份「舊資料」 ----------
//   平常存檔（每 1～3 分鐘）只傳最近的；舊資料只有在真的有變動時才重傳。遊戲裡（記憶體）資料全部都在，玩家回來一切照舊。
//   安全順序：先確定「舊資料」那份寫進去了，平常那份才把它們拿掉（中途當機也不會掉資料）。
const ARCH_DAYS = 14;
const ARCH = {
  'players.json': { old: 'players_old.json', obj: () => players, isOld: (k) => Date.now() - lastSeen(k) > ARCH_DAYS * 86400e3 },
  'stats.json': { old: 'stats_old.json', obj: () => stats, isOld: (k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k < dayKey(new Date(Date.now() - ARCH_DAYS * 86400e3)) },
};
const archived = { 'players.json': new Set(), 'stats.json': new Set() }; // 已經確定存在「舊資料」那份裡的
const archSig = {};
const archSigAt = {}; // 🧠 12/17：上次比對舊資料的時間
const archForce = {}; // 🧠 舊資料一定要比對一次（關機前）
/** 平常那份要寫的內容（拿掉已經放進舊資料的）；舊資料裡有人被改到（例如收到朋友的禮物）就順便重存舊資料 */
function archSplit(file, obj) {
  const set = archived[file];
  if (!set.size) return obj;
  const active = {};
  const old = {};
  for (const [k, v] of Object.entries(obj)) (set.has(k) ? old : active)[k] = v;
  // 🧠 12/17 記憶體：原本每次存檔都把 2000 多位舊玩家整包轉成文字來比對（每次臨時借近 10MB）
  //   → 改成 10 分鐘比對一次（關機前一定比對）；舊玩家回來玩時，一上線就搬回平常那份（見 join），不會等 10 分鐘
  const now = Date.now();
  if (archForce[file] || now - (archSigAt[file] ?? 0) > 600e3) {
    archForce[file] = false;
    archSigAt[file] = now;
    const sig = JSON.stringify(old);
    if (sig !== archSig[file]) {
      archSig[file] = sig;
      storage.save(ARCH[file].old, old, 5000);
    }
  }
  return active;
}
/** 每 6 小時（開機 2 分鐘後先跑一次）：把變舊的搬進舊資料、回來玩的搬回平常那份 */
async function archTick() {
  for (const [file, a] of Object.entries(ARCH)) {
    try {
      const obj = a.obj();
      const next = new Set(Object.keys(obj).filter((k) => a.isOld(k)));
      const set = archived[file];
      if (next.size === set.size && [...next].every((k) => set.has(k))) continue;
      const old = {};
      for (const k of next) old[k] = obj[k];
      const ok = await storage.saveNow(a.old, old);
      if (!ok) continue; // 舊資料沒寫成功：平常那份照舊全部寫，不拿掉任何人
      archived[file] = next;
      archSig[file] = JSON.stringify(old);
      saveJson(file, obj);
      console.log(`[存檔瘦身] ${file}：${next.size} 筆放到 ${a.old}，平常那份剩 ${Object.keys(obj).length - next.size} 筆`);
    } catch (err) {
      console.error('[存檔瘦身] 失敗（照舊全部寫）：', err.message);
    }
  }
}
setTimeout(archTick, Number(process.env.ARCH_FIRST_SEC || 120) * 1000); // ARCH_FIRST_SEC：本機測試用
setInterval(archTick, 6 * 3600e3);

// ---------- 營火時間（台北時間早上 9:30、晚上 9:30，各 30 分鐘）：流星雨、松果加倍、限定流星吊飾 ----------
const envNum = (k, def) => (process.env[k] != null && process.env[k] !== '' ? Number(process.env[k]) : def);
const EVENT_START = envNum('EVENT_HOUR', 21) * 3600 + envNum('EVENT_MINUTE', 30) * 60;
const EVENT_LEN = (Number(process.env.EVENT_MINUTES) || 30) * 60;
/** 早上、晚上各一場（同一個分鐘數）：EVENT_AM_HOUR 預設 9 → 早上 9:30 */
const EVENT_STARTS = [envNum('EVENT_AM_HOUR', 9) * 3600 + envNum('EVENT_MINUTE', 30) * 60, EVENT_START];
const evSlot = (st) => (st < 12 * 3600 ? 'am' : 'pm');
function eventInfo(now = new Date()) {
  const parts = Object.fromEntries(
    tzFmt('en-GB', { timeZone: process.env.STATS_TZ || 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const sec = Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  for (const st of EVENT_STARTS) if (sec >= st && sec < st + EVENT_LEN) return { active: true, endsIn: st + EVENT_LEN - sec, slot: evSlot(st) };
  let startsIn = Infinity;
  let slot = 'pm';
  for (const st of EVENT_STARTS) {
    let d = st - sec;
    if (d <= 0) d += 86400;
    if (d < startsIn) [startsIn, slot] = [d, evSlot(st)];
  }
  return { active: false, startsIn, slot };
}

// ---------- 晚上的小活動（台北時間 19:00～23:00，每半小時一場；21:30 是營火時間，不另外辦） ----------
const MINI_FROM = envNum('MINI_FROM', 19) * 3600; // 第一場幾點開始
const MINI_TO = envNum('MINI_TO', 23) * 3600; // 最後一場要在幾點前開始
const MINI_EVERY = (Number(process.env.MINI_EVERY) || 30) * 60; // 每隔幾分鐘一場
const MINI_LEN = (Number(process.env.MINI_MINUTES) || 10) * 60;
const MINI_CAP = 10; // 疊石、添柴：每人每場最多多拿幾顆松果
const MINI_PRIZES = [15, 10, 6]; // 釣魚大賽前三名
/** 依序輪流：釣魚大賽最熱門，多排幾場 */
const MINI_ORDER = ['fish', 'stone', 'race', 'wood', 'fish', 'hunt', 'fish'];
/** 今晚的場次：[{ at: 一天中的第幾秒, kind }] */
// 🗓️ 作者 11/30：平日晚上改成 → 疊石接力拿掉、釣魚大賽從 19:00 改 19:30、添柴時光併進 21:30 營火時間，空出來的 20:30 加划船競速
const MINI_EVENING = [
  [19.5, 'fish'],
  [20, 'race'],
  [20.5, 'boat'],
  [21, 'fish'],
  [21.5, 'wood'], // 跟營火時間同時（添柴時光的松果不加倍，跟原本一樣每場最多 +10）
  [22, 'hunt'],
  [22.5, 'fish'],
];
const MINI_SLOTS = (() => {
  const list = [];
  const testing = process.env.MINI_KIND || process.env.MINI_FROM || process.env.MINI_EVERY; // 本機測試照舊：從 MINI_FROM 起每 MINI_EVERY 分鐘一場
  if (!testing) for (const [h, kind] of MINI_EVENING) list.push({ at: Math.round(h * 3600), kind });
  else for (let at = MINI_FROM; at < MINI_TO; at += MINI_EVERY) {
    if (at >= EVENT_START && at < EVENT_START + EVENT_LEN) continue; // 營火時間
    list.push({ at, kind: process.env.MINI_KIND || MINI_ORDER[list.length % MINI_ORDER.length] });
  }
  // 🕛 11/19 作者：中午 12:30 加一場 10 分鐘釣魚大賽（11/20 起）
  list.unshift({ at: 12 * 3600 + 30 * 60, kind: 'fish', noon: true });
  return list;
})();
/** 今天有哪些場次（中午那場 11/20 才開） */
/** 🎣 作者 11/28（玩家反映）：週六日白天多 3 場 10:30、14:30、16:30（半點，不撞假日活動整點的 2 倍） */
// 🚣 作者 11/28 晚：「不要都是釣魚在一直比」→ 10:30、16:30 划船競速；14:30 週六燈籠賽跑、週日找金松果（12:30 釣魚照舊）
const MINI_WEEKEND = (wd) => [
  { at: 10.5 * 3600, kind: 'boat', wk: true },
  { at: 14.5 * 3600, kind: wd === 6 ? 'race' : 'hunt', wk: true },
  { at: 16.5 * 3600, kind: 'boat', wk: true },
];
const taipeiWeekday = (now = new Date()) => new Date(now.getTime() + 8 * 3600e3).getUTCDay();
/** 今天有哪些場次（中午那場 11/20 才開；週六日多白天 3 場），照時間排好 */
const miniSlots = (now = new Date()) => {
  const base = isOpen({ from: '2026-11-19' }) ? MINI_SLOTS : MINI_SLOTS.filter((x) => !x.noon);
  const wd = taipeiWeekday(now);
  if (process.env.MINI_KIND || (wd !== 0 && wd !== 6)) return base;
  return [...base, ...MINI_WEEKEND(wd)].sort((a, b) => a.at - b.at);
};
function taipeiClock(now = new Date()) {
  const parts = Object.fromEntries(
    tzFmt('en-GB', { timeZone: process.env.STATS_TZ || 'Asia/Taipei', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { h: Number(parts.hour), sec: Number(parts.minute) * 60 + Number(parts.second) };
}
/** 🕒 任務本「今天」分頁（作者 11/25）：今天的活動時間表，時間都從這裡拿（台北時間、一天中的第幾秒） */
function schedView(now = new Date()) {
  const { h, sec } = taipeiClock(now);
  return { now: h * 3600 + sec, mini: miniSlots(now).map((x) => [x.at, x.kind]), miniLen: MINI_LEN, ev: EVENT_STARTS, evLen: EVENT_LEN };
}
function miniInfo(now = new Date()) {
  const { h, sec: s } = taipeiClock(now);
  const sec = h * 3600 + s;
  const slots = miniSlots(now);
  const cur = slots.findIndex((x) => sec >= x.at && sec < x.at + MINI_LEN);
  if (cur >= 0) {
    const x = slots[cur];
    return { kind: x.kind, active: true, endsIn: x.at + MINI_LEN - sec, id: `${dayKey(now)}-${x.at}` };
  }
  let next = slots.find((x) => x.at > sec);
  let startsIn = next ? next.at - sec : 0;
  if (!next) {
    next = miniSlots(new Date(now.getTime() + 86400e3))[0]; // 今晚都辦完了：明天第一場（明天是週六就是 10:30）
    startsIn = 86400 - sec + next.at;
  }
  return { kind: next.kind, active: false, startsIn, hour: Math.floor(next.at / 3600), minute: Math.floor((next.at % 3600) / 60) };
}

// ---------- 松果錢包（依瀏覽器的隨機代號記錄，不用帳號；名字和動物每次隨機也沒關係） ----------
/** @type {Record<string, { pc: number, tot: number, last: string, streak: number, sd: string, sit: number }>} */
const players = savedPlayersAll; // 👤 12/18：整包＋每人一份合起來
for (const [v, w] of Object.entries(players)) if (w && w.pc !== undefined) fixCoins(w, w.look?.name ?? `${v.slice(0, 4)}⋯`); // 🛡️ 12/22 存檔裡松果壞掉的（不印完整代號：那個等同登入憑證）
// 🧧 12/22 撒松果撒到一半伺服器重開：還沒發出去的退還給撒的人（下次上線跳提示），也不算進今天的 900
for (const w of Object.values(players))
  if (w?.rpHold > 0) {
    w.pc += w.rpHold;
    w.rpBack = (w.rpBack ?? 0) + w.rpHold;
    if (w.rp) w.rp.ds = Math.max(0, (w.rp.ds ?? 0) - w.rpHold);
    console.log(`[撒松果] 重開機退還 ${w.rpHold} 顆`);
    delete w.rpHold;
  }
const MAX_WALLETS = 30000;

// ---------- 👤 12/18 存檔每人一份（作者勾 H） ----------
//   每 60 秒（記憶體超過 440MB 時 15 秒）看一次「最近 2 天有來的人」，內容有變才寫；每 10 分鐘全部看一次（離線的人收到禮物也會存到）
//   不用再每 1～3 分鐘把全部玩家整包轉文字＋壓縮（每次臨時借近 10MB、送 0.5MB 到 Upstash）
//   players.json 整包還是會存，但改成 30 分鐘一次＋關機前，當備份（退回舊版也讀得到）
//   第一次開機（還沒搬過）：10 分鐘全看那次會發現大家都還沒存 → 每 300 人一批寫進去，就是「分批搬」
//   只記每個人內容的指紋（很小），不另外留一份內容
const pHash = new Map();
const pSig = (json) => crypto.createHash('sha1').update(json).digest('base64');
if (splitPlayers) for (const k of Object.keys(splitPlayers)) if (players[k]) pHash.set(k, pSig(JSON.stringify(players[k])));
let pFullAt = splitPlayers ? Date.now() : 0; // 還沒搬過 → 第一次就全部看（搬家）
let pRunAt = 0;
let pRun = null; // 正在寫的那一次（不要兩次同時寫）
let pMoved = !!splitPlayers;
async function savePlayersTick(full = false) {
  if (!PSPLIT) return;
  while (pRun) await pRun.catch(() => {});
  pRun = (async () => {
    const now = Date.now();
    pRunAt = now;
    full ||= now - pFullAt > 600e3;
    const keys = full ? Object.keys(players) : Object.keys(players).filter((k) => now - lastSeen(k) < 2 * 86400e3 || !pHash.has(k));
    const changed = []; // 只記誰有改（不留內容）；真的要寫時才一批一批轉文字，搬家時不會一次借一大塊
    for (const k of keys) {
      const v = players[k];
      if (!v) continue;
      if (pHash.get(k) !== pSig(JSON.stringify(v))) changed.push(k);
    }
    const dels = full ? [...pHash.keys()].filter((k) => !players[k]) : [];
    if (full) pFullAt = now;
    if (!changed.length && !dels.length) return;
    let ok = true;
    for (let i = 0; i < changed.length || (i === 0 && dels.length); i += 300) {
      const part = changed
        .slice(i, i + 300)
        .filter((k) => players[k])
        .map((k) => {
          const json = JSON.stringify(players[k]);
          return [k, json, pSig(json)];
        });
      const good = await storage.savePlayersSplit(
        part.map(([k, json]) => [k, json]),
        i === 0 ? dels : [],
      );
      if (!good) {
        ok = false;
        break; // 沒寫成功：指紋不更新，下次再寫
      }
      for (const [k, , h] of part) pHash.set(k, h);
      if (i === 0) for (const k of dels) pHash.delete(k);
    }
    if (!pMoved && ok && full) {
      pMoved = true;
      console.log(`[存檔每人一份] ✅ 搬家完成：${changed.length} 人各存一份（${Math.round((Date.now() - now) / 1000)} 秒）`);
    } else if (changed.length >= 100) console.log(`[存檔每人一份] 這次寫了 ${changed.length} 人`);
  })();
  try {
    await pRun;
  } catch (err) {
    console.error('[存檔每人一份] ❌ 失敗（下次再寫）：', err.message);
  } finally {
    pRun = null;
  }
}
if (PSPLIT) {
  setInterval(() => {
    if (Date.now() - pRunAt >= (memHigh ? 15000 : 60000) && !pRun) savePlayersTick();
  }, 5000).unref();
  setTimeout(() => savePlayersTick(), splitPlayers ? 60000 : 20000); // 還沒搬過：開機 20 秒後就開始搬
}
const SIT_EVERY_MIN = 5; // 在營地待滿幾分鐘撿一次松果
const SIT_GAIN = 2;
const SIT_DAILY_CAP = FREE.sit; // 每天靠「待著」最多撿幾顆（免費玩家；月票更多，見 pass.js）
const QUEST_GAIN = 5;
const FISH_RARITY = FISH.map((f) => f.rarity);
const MAZE_POS = 160; // 🧭 迷宮很長（最裡面 z＝-153）：以前跟大家一樣只到 45，過了第 1 關別人看到的位置就停在同一條線上、像在穿牆（作者 12/26）
const posMax = (rid) => (rid === 'maze' ? MAZE_POS : POS_MAX);
const POS_MAX = 45; // 座標上限（帳篷營地到 ±37；以前限制 ±20，營地外圍的垃圾撿不到）
const MAX_SPEED = 8; // 每秒最多移動幾公尺（跑步大約 5.1；騎腳踏車大約 6.9）
const FISH_ROLL_GAP = 4000; // 兩次拋竿（要魚）最少間隔
const FISH_MIN_MS = 4500; // 要到魚之後，最快多久才能拉起來（浮標最快 4 秒才會沉＋拉竿）
const FISH_DAILY_FULL = FREE.fish; // 每天前幾條 ★2、★3 魚的松果照算（免費玩家；月票更多，見 pass.js）
/** 給玩家看的圖鑑：伺服器紀錄＋以前存在瀏覽器裡的舊紀錄（舊紀錄只顯示，不送松果） */
const dexView = (w) => {
  const out = { ...(w?.dexOld ?? {}) };
  for (const [k, v] of Object.entries(w?.dex ?? {})) out[k] = Math.max(out[k] ?? 0, v);
  return out;
};
/** 這一場小活動的紀錄：釣魚大賽每人最大的一條；疊石、添柴每人多拿了幾顆 */
let miniRun = { id: null, best: new Map(), got: new Map() };
const miniNow = () => {
  const m = miniInfo();
  if (!m.active) return null;
  if (miniRun.id !== m.id) {
    miniRun = { id: m.id, kind: m.kind, best: new Map(), got: new Map(), spots: [] };
    // 🏃 作者 11/24：燈籠位置每場隨機，同一場大家一樣
    if (m.kind === 'race') miniRun.route = makeRaceRoute(Math.random, xevDay());
    if (m.kind === 'boat') {
      // 🚣 划船競速：前 5 分鐘報名，時間到一起出發（signEnd 照這場開始的時間算，伺服器中途重開也一樣）
      const endAt = Date.now() + m.endsIn * 1000;
      const testSec = Number(process.env.BRACE_SIGN_SEC); // 本機測試用：從現在起算幾秒（Render 不要設）
      const signEnd = testSec ? Date.now() + testSec * 1000 : Math.min(endAt - 60e3, endAt - MINI_LEN * 1000 + BOAT_RACE.signSec * 1000);
      const route = makeBoatRoute(); // 🧭 作者 11/30：每場路線不一樣（逆時針、順時針、蛇行、8 字）
      miniRun.brace = { signEnd, goAt: signEnd + BOAT_RACE.countMs, sign: new Map(), started: false, endAt, route, cps: raceCpsOf(route.buoys) };
      console.log(`[划船競速] 這場路線：${route.kind}`);
    }
    if (m.kind === 'hunt') {
      // 從候選地點隨機挑幾個藏金松果
      const pool = HUNT_SPOTS.map((p, i) => ({ ...p, i })).filter((p) => spotFree(p, xevDay())).sort(() => Math.random() - 0.5); // ⛄ 雪人旁邊不放
      // 作者 11/14：不要一開始就全部出來（5 顆 30 秒內就被找光）→ 一顆一顆冒出來：第一顆開始後 20～90 秒，找到之後再等 40～150 秒冒下一顆
      // 作者 11/28 晚：營火森林 7 顆＋🍄 迷霧森林 3 顆，兩邊交錯著冒；全部照時間排好（前 7 分鐘內冒完）
      const forestSpots = pool.slice(0, HUNT_COUNT).map((p) => ({ x: p.x, z: p.z, room: 'forest_main' }));
      const mistSpots = [...MIST_HUNT_SPOTS].sort(() => Math.random() - 0.5).slice(0, HUNT_MIST).map((p) => ({ ...p, room: 'mist_forest' }));
      const order = [];
      for (let i = 0; order.length < forestSpots.length + mistSpots.length; i++) {
        if (forestSpots[i]) order.push(forestSpots[i]);
        if (i % 2 === 1 && mistSpots[(i - 1) / 2]) order.push(mistSpots[(i - 1) / 2]); // 大約每 2 顆森林夾 1 顆迷霧森林
        if (i > 40) break;
      }
      const times = huntShowTimes(order.length);
      const t0 = Date.now();
      miniRun.spots = order.map((p, i) => ({ ...p, by: null, showAt: t0 + times[i] * 1000 }));
    }
  }
  return m;
};
/** 排行榜：釣魚比大（size），賽跑比快（time） */
const miniRanked = () =>
  [...miniRun.best.entries()].sort((a, b) => (miniRun.kind === 'race' || miniRun.kind === 'boat' ? a[1].time - b[1].time : b[1].size - a[1].size));
const miniTop = () => miniRanked().slice(0, 5).map(([, r]) => ({ ...r }));
const miniPublic = () => {
  const m = miniInfo();
  const same = m.active && miniNow() && miniRun.id === m.id;
  // 還沒冒出來的金松果不給位置（h＝藏著）
  const now = Date.now();
  return { ...m, top: same ? miniTop() : [], spots: same && m.kind === 'hunt' ? miniRun.spots.map((p) => (p.by || (p.showAt && p.showAt <= now) ? { x: p.x, z: p.z, by: p.by, room: p.room } : { h: 1, room: p.room })) : [] };
};
/** 🌱 來了幾天（第一次來那天算 0；以前的老玩家沒記錄，當作很久了），新手功能慢慢打開用 */
const walletAge = (w) => {
  if (!w.fd) return 99;
  if ((w.tot ?? 0) > 150) return 99; // 已經玩很多了
  return Math.max(0, Math.round((Date.parse(`${dayKey()}T00:00:00Z`) - Date.parse(`${w.fd}T00:00:00Z`)) / 86400000));
};
/** 發松果給某人（不一定在線上；在線上的話通知他） */
function giveTo(vid, n, reason) {
  const w = players[vid];
  if (!w || n <= 0) return;
  earnLog(reason ?? 'give', n, vid); // 🌰 12/18 松果來源
  w.pc += n;
  w.tot += n;
  saveJson('players.json', players);
  for (const s of io.sockets.sockets.values()) if (s.data.vid === vid) s.emit('wallet', { pc: w.pc, delta: n, reason });
}

// ---------- 🎁 分享禮物、朋友邀請 ----------
/** 公開的邀請代號（不能直接放 vid：vid 等同登入憑證） */
const codeCache = new Map();
function vidOfCode(code) {
  if (!code) return null;
  if (codeCache.has(code)) return codeCache.get(code);
  for (const vid of new Set([...Object.keys(players), ...Object.keys(homes)])) {
    const k = homeId(vid);
    codeCache.set(k, vid);
    if (k === code) return vid;
  }
  return null;
}
/** 送一份禮物（家具放進背包、花色解鎖）；已經有了回傳 null */
function grantGift(vid, id) {
  const h = (homes[vid] ??= newHome());
  h.gifts ??= [];
  if (h.gifts.includes(id)) return null;
  h.gifts.push(id);
  if (GIFT_FURNITURE.has(id)) h.inv[id] = (h.inv[id] ?? 0) + 1;
  saveJson('homes.json', homes);
  for (const s of io.sockets.sockets.values()) if (s.data.vid === vid) s.emit('gift', { id, home: publicHome(h) });
  return id;
}
const REF_TIERS = [
  [1, 'foxlamp'],
  [3, 'rainbow'],
  [5, 'telescope'],
];
const REF_GAIN = 10; // 每位朋友 +10 松果
const REF_STAY_MS = (Number(process.env.REF_STAY_SEC) || 180) * 1000; // 朋友要待滿 3 分鐘才算
const DATE_STAY_MS = (Number(process.env.DATE_STAY_SEC) || 60) * 1000; // 營火之約：待滿 1 分鐘
const lastIp = new Map(); // vid → 最近一次連線的 IP（自己開無痕視窗刷不算）
/** 玩家看得到的名字（暱稱會改，查核要看玩家編號） */
const nameOfVid = (vid) => players[vid]?.nm || players[vid]?.look?.name || homes[vid]?.name || '（沒有名字）';
/** 📝 作者 11/18：改名紀錄（後台查玩家看得到，也能用舊名字查人）。wal.nh = [{ at, from, to }]，最多 30 筆 */
function noteName(wal, name) {
  if (!name) return;
  if (wal.nm && wal.nm !== name) {
    // 作者 11/19：登入帳號那一瞬間會先用隨機名字連線、不到 1 秒又換回來 → 1 分鐘內改回原本的名字，兩筆都不算
    const last = wal.nh?.at(-1);
    if (last && last.from === name && last.to === wal.nm && Date.now() - last.at < 60000) {
      wal.nh.pop();
      wal.nm = name;
      return;
    }
    (wal.nh ??= []).push({ at: Date.now(), from: wal.nm, to: name });
    if (wal.nh.length > 30) wal.nh.splice(0, wal.nh.length - 30);
    console.log(`[改名] ${wal.nm} → ${name}`);
    wal.nm = name;
    renameRefresh();
    return;
  }
  wal.nm = name;
}
/**
 * 12/5（作者：公佈欄留言名稱會跟著改名嗎）：留言、繪馬、排行榜本來就用最新的名字送（施工區 8），
 *   但只有「走進營火區」或「有人貼新的」時才會重送 → 有人改名後 2 秒，重送一次給營火區、湖畔的所有人（很多人一起改也只送一次）
 */
let renameT = null;
function renameRefresh() {
  if (renameT) return;
  renameT = setTimeout(() => {
    renameT = null;
    emitAllChannels('forest_main', 'notes', { notes: liveNotes(recent(shared.notes, MAX_NOTES)) });
    emitAllChannels('forest_main', 'wishes', { wishes: liveNotes(recent(shared.wishes, MAX_WISHES)) });
    emitAllChannels('lake_dock', 'board', { board: boardAll() });
    emitAllChannels('forest_main', 'board', { board: boardAll() });
  }, 2000);
}
const acctOfVid = (vid) => Object.values(accounts).find((a) => a.vid === vid)?.u ?? '';
// ---------- 👫 好友、💌 密頻、✉️ 聯絡作者 ----------
const FRIEND_MAX = 100;
const pairKey = (a, b) => [a, b].sort().join('|');
const socketsOf = (vid) => [...io.sockets.sockets.values()].filter((s) => s.data.vid === vid);
// 🏕️ 12/5「你不在的時候⋯」＋✉️ 漂流瓶回信 → server/handlers/away.js
const away = createAway({
  players, bottles, socketsOf, nameOfVid, saveJson, saveBottles, banOf,
  dayKey: (d) => dayKey(d),
  notesOf: (vid) => homes[vid]?.notes ?? [],
  supportOf: (vid) => support.filter((x) => x.vid === vid && x.re).slice(-5),
  seeSupport: (vid) => {
    let ch = false;
    for (const x of support) if (x.vid === vid && x.re && !x.seen) ch = x.seen = true;
    if (ch) saveJson('support.json', support);
  },
});
const awayLog = away.log;
const friendsOf = (w) => (w.fr ??= []);
const isFriend = (a, b) => !!players[a] && !!players[b] && friendsOf(players[a]).includes(b) && friendsOf(players[b]).includes(a);
/** 🪄 12/12 作者「後台跟玩家對話要跟本尊角色同一個」：作者角色跟某位玩家已經有密頻（後台傳過）→ 不是好友也能互傳、清單裡看得到 */
const authorPair = (a, b) => !!campMeta.author && (a === campMeta.author || b === campMeta.author) && a !== b && !!dms[pairKey(a, b)]?.length;
/** 密頻清單要列的人：好友＋（作者角色那一串，不是好友也列） */
const dmFriendsOf = (vid) => {
  const fs = friendsOf(players[vid]);
  const au = campMeta.author;
  if (!au || !players[au]) return fs;
  const extra = vid === au ? Object.keys(dms).map((k) => k.split('|')).filter((p) => p.includes(au)).map((p) => (p[0] === au ? p[1] : p[0])) : [au];
  const hide = players[vid].dmHide ?? []; // 🗑️ 12/17：作者那一串（不是好友、只是有私訊）按刪除＝藏起來；有新訊息再出現
  return [...fs, ...extra.filter((v) => v !== vid && players[v] && !fs.includes(v) && !hide.includes(v) && authorPair(vid, v))];
};
/** 未讀：好友密頻幾則、好友邀請幾個、作者回覆幾則 */
function socialBadge(vid) {
  const w = players[vid];
  if (!w) return { dm: 0, req: 0, sup: 0 };
  let dm = 0;
  // ⚠️ 這裡算進去的，好友清單（friendList／openFriends）一定要看得到，不然數字會一直亮著點不掉（12/26 玩家回報）
  for (const f of dmFriendsOf(vid)) { // 🪄 12/12 作者角色那一串（不是好友也算）
    if (!players[f]) continue;
    const list = dms[pairKey(vid, f)] ?? [];
    const read = w.dmr?.[f] ?? 0;
    dm += list.filter((m) => m.f !== vid && m.at > read).length;
  }
  dm += staffChat?.unread(vid) ?? 0; // 💬 12/9 作者私訊（好友清單最上面）
  return { dm, req: (w.frq ?? []).filter((f) => players[f]).length, sup: support.filter((x) => x.vid === vid && x.re && !x.seen).length };
}
const pushBadge = (vid) => {
  const b = socialBadge(vid);
  for (const so of socketsOf(vid)) so.emit('socialBadge', b);
};
const KIND_ZH = { invite: '邀請新朋友', share: '分享（每日造型）', date: '營火之約', join: '點連結進來' };
function logInvite(kind, ref, friend, fn, r, net = false) {
  invites.push({ at: Date.now(), kind, ref: ref ? homeId(ref) : '', rn: ref ? nameOfVid(ref) : '', friend: friend ? homeId(friend) : '', fn, net, r });
  if (invites.length > 400) invites.splice(0, invites.length - 400);
  saveJson('invites.json', invites);
}
/** 朋友待滿時間：幫邀請人記一筆 */
function creditReferral(refVid, friendName, friendVid = null) {
  const rw = players[refVid];
  if (!rw) return;
  // 🎁 被邀請的朋友也拿一樣多（作者 11/16：兩個人都有獎勵，邀朋友比較有吸引力）
  if (friendVid && players[friendVid] && !players[friendVid].refGot) {
    players[friendVid].refGot = refVid;
    giveTo(friendVid, REF_GAIN, 'friend');
    const refName = nameOfVid(refVid);
    for (const s of io.sockets.sockets.values()) if (s.data.vid === friendVid) s.emit('invitedGift', { name: refName, n: REF_GAIN });
  }
  rw.refs = (rw.refs ?? 0) + 1;
  giveTo(refVid, REF_GAIN, 'friend');
  for (const [n, id] of REF_TIERS) if (rw.refs >= n) grantGift(refVid, id);
  // 👒 每週限定造型：朋友真的透過連結來玩才拿得到
  grantOutfit(refVid, weeklyOutfit(dayKey()).id, 'weekly');
  saveJson('players.json', players);
  for (const s of io.sockets.sockets.values()) if (s.data.vid === refVid) s.emit('friendCredit', { name: friendName, refs: rw.refs });
  console.log(`[邀請] ${friendName} 待滿了，邀請人累積 ${rw.refs} 位`);
}

// ---------- ⏳ 朋友透過連結進來，待滿時間才算（斷線不取消） ----------
// 從朋友「進來那一刻」開始算（跳出 App 的時間也算）；時間到時朋友還連著就發；
// 剛好斷線的話保留 30 分鐘，朋友回來（重新連上）就立刻發。只有很快就關掉、而且沒回來，才不算。
const SHARE_STAY_MS = (Number(process.env.SHARE_STAY_SEC) || 60) * 1000; // 分享：朋友待滿 1 分鐘，分享人拿今天的每日造型
const STAY_GRACE_MS = 30 * 60 * 1000;
/** key → { kind: 'invite'|'share'|'date', friend, ref, name, at, need } */
const stays = new Map();
const isOnline = (vid) => {
  for (const s of io.sockets.sockets.values()) if (s.data.vid === vid) return true;
  return false;
};
/** net：只給後台標「同網路」用，規則跟一般一樣（12/28 作者：同網路的限制全部解除） */
function addStay(kind, friend, ref, name, need, net = null) {
  const key = `${kind}:${friend}:${ref}`;
  if (!stays.has(key)) stays.set(key, { kind, friend, ref, name, at: Date.now(), need, net });
}
suggestFriend.done = new Set();
/** 👫 邀請／分享／營火之約成功後，問兩邊要不要加好友（11/09 玩家建議）；已經互為好友、被封鎖就不問 */
function suggestFriend(a, b) {
  const wa = players[a];
  const wb = players[b];
  if (!wa || !wb || a === b) return;
  if (friendsOf(wa).includes(b) && friendsOf(wb).includes(a)) return;
  if ((wa.blk ?? []).includes(b) || (wb.blk ?? []).includes(a)) return;
  const tell = (to, other, role) => {
    if (friendsOf(players[to]).includes(other)) return; // 這邊已經送過邀請了
    for (const so of io.sockets.sockets.values()) if (so.data.vid === to) so.emit('friendSuggest', { name: nameOfVid(other), hid: homeId(other), role });
  };
  const key = `${dayKey()}|${[a, b].sort().join('|')}`; // 同一對每天只問一次（邀請＋分享同時成功時不要問兩次）
  if (suggestFriend.done.has(key)) return;
  suggestFriend.done.add(key);
  if (suggestFriend.done.size > 5000) suggestFriend.done.clear();
  tell(b, a, 'ref'); // 邀請人：「○○ 用你的連結來了」
  tell(a, b, 'friend'); // 被邀請的人：「你是 ○○ 邀請來的」
}
function finishStay(st) {
  const { kind, friend, ref, name } = st;
  if (!players[ref]) return;
  if (kind === 'invite') {
    creditReferral(ref, name, friend);
    suggestFriend(friend, ref);
    return logInvite(kind, ref, friend, name, `✅ 成功：邀請人 +${REF_GAIN} 松果、每週造型；朋友也 +${REF_GAIN} 松果`, !!st.net);
  }
  if (kind === 'share') {
    const got = grantOutfit(ref, dailyOutfit(dayKey()).id, 'daily');
    suggestFriend(friend, ref);
    console.log(`[分享] ${name} 點了連結待滿了${got ? '，送出今天的每日造型' : '（今天的每日造型已經有了）'}`);
    return logInvite(kind, ref, friend, name, got ? '✅ 成功：送出今天的每日造型' : '✅ 待滿了（今天的每日造型本來就有了）', !!st.net);
  }
  if (kind === 'date') {
    // 🔥 營火之約：同一對朋友每天只算一次
    const d = dayKey();
    const pair = [friend, ref].sort().join('|');
    shared.datePairs ??= {};
    if (shared.datePairs.d !== d) shared.datePairs = { d, list: [] };
    if (shared.datePairs.list.includes(pair)) {
      console.log(`[營火之約] 沒算到：${name} 和邀請人今天已經約過了`);
      return logInvite(kind, ref, friend, name, '❌ 這兩個人今天已經約過了', !!st.net);
    }
    shared.datePairs.list.push(pair);
    // 作者 11/25：一個人一天只拿一款（原本是「同一對一天一次」，一群好友一起待在營火旁，一個人一次拿到好幾款）
    shared.datePairs.got ??= [];
    const gotToday = (v) => shared.datePairs.got.includes(v);
    const give = (v) => {
      if (!players[v] || gotToday(v)) return null;
      const id = grantOutfit(v, nextDateOutfit(players[v].outfits, isOpen)?.id, 'date');
      if (id) shared.datePairs.got.push(v);
      return id;
    };
    const a = give(friend);
    const b = give(ref);
    if (a || b) bump('dates');
    questEv(friend, 'date'); // 📒 營火之約
    questEv(ref, 'date');
    logInvite(kind, ref, friend, name, a && b ? '✅ 成功：兩個人拿營火之約造型' : a || b ? '✅ 成功：一個人拿營火之約造型（另一個今天已經拿過或都有了）' : '✅ 成立了（兩個人今天都拿過，或造型都已經有了）', !!st.net);
    for (const s2 of io.sockets.sockets.values()) if (s2.data.vid === ref) s2.emit('dateFriend', { name });
    suggestFriend(friend, ref);
  }
}
/** 檢查哪些已經待滿（每 5 秒，或朋友重新連上時） */
function checkStays(onlyFriend = null) {
  const now = Date.now();
  for (const [key, st] of stays) {
    if (onlyFriend && st.friend !== onlyFriend) continue;
    if (now - st.at < st.need) continue;
    if (isOnline(st.friend)) {
      stays.delete(key);
      finishStay(st);
    } else if (now - st.at > st.need + STAY_GRACE_MS) {
      stays.delete(key);
      const why = '時間到時已經離開，30 分鐘內也沒回來';
      console.log(`[${st.kind === 'invite' ? '邀請' : st.kind === 'share' ? '分享' : '營火之約'}] 沒算到：${st.name} ${why}`);
      logInvite(st.kind, st.ref, st.friend, st.name, `❌ ${why}`, !!st.net);
    }
  }
}
/**
 * 🔥 營火之約（作者 11/24）：老朋友不用再點連結 → 營火時間，兩個互相加好友的人在同一個分流的營火廣場一起待滿 1 分鐘就算
 * （玩家回報：老朋友都是直接開遊戲、或從群組點連結變成新角色，一直約不成功）
 */
const datePresence = new Map(); // 「a|b」→ 一起在營火廣場的開始時間
function checkDatePresence() {
  if (!eventInfo().active) return datePresence.clear();
  const now = Date.now();
  const byRoom = new Map();
  for (const so of io.sockets.sockets.values()) {
    const v = so.data.vid;
    if (!v || !players[v]) continue;
    for (const r of so.rooms) if (r.endsWith(':forest_main')) (byRoom.has(r) ? byRoom.get(r) : byRoom.set(r, new Set()).get(r)).add(v);
  }
  const seen = new Set();
  const d = dayKey();
  shared.datePairs ??= {};
  if (shared.datePairs.d !== d) shared.datePairs = { d, list: [] };
  for (const vids of byRoom.values()) {
    const list = [...vids];
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]].sort();
        const pair = `${a}|${b}`;
        if (shared.datePairs.list.includes(pair) || !isFriend(a, b)) continue;
        if (shared.datePairs.got?.includes(a) && shared.datePairs.got?.includes(b)) continue; // 兩個人今天都拿過了
        seen.add(pair);
        if (!datePresence.has(pair)) datePresence.set(pair, now);
        else if (now - datePresence.get(pair) >= DATE_STAY_MS) {
          datePresence.delete(pair);
          finishStay({ kind: 'date', friend: a, ref: b, name: nameOfVid(a), net: null });
        }
      }
  }
  for (const pair of [...datePresence.keys()]) if (!seen.has(pair)) datePresence.delete(pair);
}
/** 🔑 從群組（LINE、IG 內建瀏覽器）點連結會先變成新角色，再登入帳號：把還在計時的分享、營火之約轉到帳號的角色（作者 11/24）
 *  「邀請新朋友」不轉：登入的是老帳號，不算新朋友 */
function moveStays(oldVid, newVid) {
  if (!oldVid || !newVid || oldVid === newVid) return;
  for (const [k, st] of [...stays]) {
    if (st.friend !== oldVid) continue;
    stays.delete(k);
    if (st.kind === 'invite' || st.ref === newVid) continue;
    const key = `${st.kind}:${newVid}:${st.ref}`;
    if (!stays.has(key)) stays.set(key, { ...st, friend: newVid, name: nameOfVid(newVid) || st.name });
  }
}
setInterval(() => {
  checkStays();
  checkDatePresence();
}, 5000);

// ---------- 👒 造型收集 ----------
const OUTFIT_SLOTS = ['head', 'back', 'neck', 'hair', 'clip', 'face', 'coat', 'feet', 'apron', 'hand']; // ✋ 12/18 手拿（加在最後）; // 🍳 圍裙（2027/1 廚師套裝）; // 🦺🥾 衣服、鞋子（作者 11/29 釣客造型） // 📎 髮夾（12 月起，月票本月造型）；💄 臉妝（任務本）
/** 身上穿的造型 → 線上同步用的代號 [頭, 背, 脖子]（0＝沒穿） */
const wearCodes = (w) => OUTFIT_SLOTS.map((k) => outfitCode(w?.wear?.[k]));
/**
 * 🎨 12/18 作者「分色用一個品項選顏色」：以前一色一件的（和服、羽織、草履、木屐、流蘇、和風髮飾、圍裙、羽絨背心）合成一件
 *   有舊的那幾件 → 換成合併後那一件＋那個顏色（穿著的也換過去）；有改就回傳 true
 */
function mergeOldColors(w) {
  // 🎨 12/18 21:20 作者「後台拿過的衣服變成其他色」：只有第 2、3 色的人，衣櫃預設顏色要是自己有的那色（不是還沒買的第一色）
  let fixed = false;
  for (const [base, cs] of Object.entries(w?.oc ?? {})) {
    if (!cs?.length || cs.includes(w.wearC?.[base] | 0)) continue;
    w.wearC = { ...(w.wearC ?? {}), [base]: cs[0] };
    fixed = true;
  }
  if (!w?.outfits?.some((id) => mergedOf(id))) return fixed;
  const keep = [];
  for (const id of w.outfits) {
    const m = mergedOf(id);
    if (!m) {
      if (!keep.includes(id)) keep.push(id);
      continue;
    }
    const [base, c] = m;
    const hadBase = w.outfits.includes(base) || keep.includes(base);
    if (!keep.includes(base)) keep.push(base);
    w.oc = { ...(w.oc ?? {}) };
    w.oc[base] = [...new Set([...(w.oc[base] ?? (hadBase ? [w.wearC?.[base] | 0] : [])), c])].sort((a, b) => a - b);
    for (const [slot, wid] of Object.entries(w.wear ?? {})) if (wid === id) ((w.wear[slot] = base), (w.wearC = { ...(w.wearC ?? {}), [base]: c }));
  }
  // 只有舊的變色款、沒有第一款的：不能算有第一款（oc 裡沒有 0）
  for (const [base, cs] of Object.entries(w.oc ?? {})) if (!w.outfits.includes(base) && cs.length && !keep.includes(base)) keep.push(base);
  w.outfits = keep;
  mergeOldColors(w); // 再跑一次：把預設顏色調成自己有的那色
  return true;
}
/** 🎨 12/18 一色一買：這件造型買了哪幾色（舊資料沒有記錄＝只有現在穿的那色） */
const outfitColsOf = (w, id) => w?.oc?.[id] ?? (w?.outfits?.includes(id) ? [w?.wearC?.[id] | 0] : []);
/** 🎨 12/18 換色：每個部位穿的那件選第幾色（跟 wearCodes 同順序；都是 0 就不送） */
const wearColorCodes = (w) => {
  const a = OUTFIT_SLOTS.map((k) => (w?.wear?.[k] && w?.wearC?.[w.wear[k]]) | 0);
  return a.some((x) => x) ? a : undefined;
};
// ---------- 📒 任務本（作者 11/22；規則在 src/game/quests.js） ----------
/** 這個人能抽到哪些題目 */
const questCtx = (vid) => {
  const h = homes[vid];
  return { home: !!h?.tent, hens: !!(h?.hens?.length && isOpen({ from: HEN_FROM })), spirit: !!(players[vid]?.spirit?.own || players[vid]?.spirit?.xp > 0) };
};
/** 送任務家具（沒帳篷也先放背包，有帳篷就能擺） */
function giveQuestFurn(vid, id) {
  if (!CATALOG_BY_ID[id]) return;
  const h = (homes[vid] ??= newHome());
  h.inv[id] = (h.inv[id] ?? 0) + 1;
  saveJson('homes.json', homes);
  for (const s of socketsOf(vid)) s.emit('staffGift', { kind: 'furn', id, home: publicHome(h), why: 'quest' });
}
/**
 * 🏆 12/9 作者「每週之後會不會一堆銀獎盃太多」：獎盃第一座照送；已經有了（背包或擺在家裡）→ 改送松果
 *   銀獎盃（每週任務全做完）10 顆、金獎盃（每月集滿章）30 顆（src/game/quests.js TROPHY_DUP_PC）
 */
const ownsFurn = (vid, id) => (homes[vid]?.inv?.[id] ?? 0) > 0 || (homes[vid]?.items ?? []).some((it) => it.i === id);
function giveTrophyOnce(vid, id) {
  if (!ownsFurn(vid, id)) return giveQuestFurn(vid, id);
  giveTo(vid, TROPHY_DUP_PC[id] ?? 10, 'trophyDup');
}
/**
 * 🥈→🥇→🌈 12/9 作者「獎盃會升級」「有的喜歡收集、有的不想那麼多」：每週全勤的獎盃只有 3 座
 *   第 1 週 銀獎盃、累積 4 週 金獎盃、累積 12 週 彩虹獎盃（WEEK_TROPHY_TIERS）；中間的週改送 🌰 10
 *   收集的人有 3 座不一樣的可以擺，不想收的背包也不會越堆越多
 *   w.wkAll＝累積全勤幾週；12/9 之前的人用「身上已經有幾座銀獎盃」補算
 */
function wkAllCount(vid) {
  const w = players[vid];
  if (w.wkAll == null) {
    const h = homes[vid];
    w.wkAll = (h?.inv?.q_tro_silver ?? 0) + (h?.items ?? []).filter((it) => it.id === 'q_tro_silver').length;
  }
  return w.wkAll;
}
/** 這週全勤會拿到哪一座（null＝改送松果）；next＝下一座和要幾週 */
function weekTrophyPlan(vid, n = wkAllCount(vid) + 1) {
  const give = WEEK_TROPHY_TIERS.find((x) => n >= x.at && !ownsFurn(vid, x.id))?.id ?? null;
  const next = WEEK_TROPHY_TIERS.find((x) => x.id !== give && !ownsFurn(vid, x.id) && x.at > n) ?? null;
  return { give, n: n - 1, next: next ? { id: next.id, at: next.at } : null, pc: TROPHY_DUP_PC.q_tro_silver };
}
/** 這週的題目（星期一換新；換週那天才抽，之後固定） */
function weekState(vid) {
  const w = players[vid];
  const wk = weekKey(dayKey());
  if (w.wq?.w !== wk) w.wq = { w: wk, ids: weeklyOf(wk, questCtx(vid)), n: {}, p: {}, got: {} };
  return w.wq;
}
/** 任務本的樣子（給前端畫） */
function questView(vid) {
  const w = players[vid];
  if (!w) return null;
  const d = dayKey();
  const ctx = questCtx(vid);
  const ch = w.ch?.d === d ? w.ch : { d, n: {} };
  const daily = dailyOf(d, ctx, ch.sw).map((id) => ({ id, have: Math.min(ch.n[id] ?? 0, DAILY_BY_ID[id].n), need: DAILY_BY_ID[id].n }));
  const wq = weekState(vid);
  const weekly = wq.ids.map((id) => ({ id, have: Math.min(wq.n[id] ?? 0, WEEKLY_BY_ID[id].n), need: WEEKLY_BY_ID[id].n }));
  const ym = d.slice(0, 7);
  const st = w.stamp?.m === ym ? w.stamp : { m: ym, n: 0 };
  return {
    daily, swapped: !!ch.sw, dailyOutfit: dailyOutfit(d).id, dailyDone: daily.every((x) => x.have >= x.need),
    weekly, wk: wq.w, weeklyOutfit: weeklyOutfit(d).id, weeklyGot: wq.got ?? {}, wkTro: weekTrophyPlan(vid), baitOn: isOpen({ from: BOAT_FROM }),
    stamps: st.n, stampNeed: STAMP_MONTH, stampGot: !!st.got, wkPick: weekPick.view(vid), // 🎁 12/9 每週做完自己挑
    nb: w.fd && w.fd >= NB_FD ? { d: w.nbd ?? 0 } : null, // 🌱 12/9 新手 7 天禮併進任務本「新手」分頁
    cats: w.qcat ?? {}, catAt: CAT_TROPHY_AT,
    hol: holView(vid),
  };
}
// ---------- 🎉 假日活動（作者 11/22）：全營地一起的目標＋自己的 3 題＋整點小高潮 ----------
const HOL_TEST = process.env.HOLIDAY_TEST || ''; // 本機測試：clean／egg／fish／cook 強制打開（Render 不要設）
const holNow = () => holidayNow(new Date(), HOL_TEST);
/** 這一場的全營地進度（存在 totals.hol，伺服器重開也在） */
function holState(H) {
  if (totals.hol?.key !== H.key) totals.hol = { key: H.key, n: 0, got: {}, who: {} };
  return totals.hol;
}
function holMine(vid, H) {
  const w = players[vid];
  if (w.hq?.k !== H.key) w.hq = { k: H.key, n: {}, all: false };
  return w.hq;
}
/**
 * 🪨 12/13 作者：河畔同樂日「打水漂 5 下」還沒做完，但今天 10 顆石頭在活動開始前就丟完了（半夜十石齊發）
 *   → 活動時間內多給 HOL_SKIP_BONUS 顆；任務做完就不再加（已經在用加碼的人，剩下的照樣能丟完）
 */
const HOL_SKIP_BONUS = 3;
function skipMax(vid) {
  const H = holNow();
  if (H?.id !== 'river' || !players[vid]) return SKIP_PER_DAY;
  const q = HOLIDAYS.river.tasks.find((x) => x.ev === 'skip5');
  const notDone = (holMine(vid, H).n[q.id] ?? 0) < q.n;
  const inBonus = (players[vid].sk?.d === dayKey() ? players[vid].sk.n : 0) > SKIP_PER_DAY;
  return SKIP_PER_DAY + (notDone || inBonus ? HOL_SKIP_BONUS : 0);
}
/**
 * 🧭 12/21 作者：迷宮加碼題「整天都算」（原本跟著假日活動 10～18 點）→ 自己記：w.mzb＝今天做完的日期
 *   迷宮有開的週末一天一次 +HOL_TASK_GAIN；假日活動分頁有沒有在活動時間都看得到這一題
 */
const mazeBonusView = (vid) => holBonus().map((q) => ({ id: q.id, have: players[vid]?.mzb === dayKey() ? 1 : 0, need: q.n }));
function mazeBonusDone(vid) {
  const w = players[vid];
  if (!w || !holBonus().length || w.mzb === dayKey()) return [];
  w.mzb = dayKey();
  giveTo(vid, HOL_TASK_GAIN, 'quest');
  return [['h', holBonus()[0].id]];
}
function holView(vid) {
  const H = holNow();
  if (!H) return { next: nextHoliday(), bonus: mazeBonusView(vid) };
  const def = HOLIDAYS[H.id];
  const st = holState(H);
  const me = holMine(vid, H);
  const g = holGoal(H);
  const lastDone = !!st.got[g.steps.length - 1];
  return { id: H.id, endIn: H.endIn, peak: H.peak, n: st.n, goal: g.n, steps: g.steps, got: st.got, joined: !!st.who[vid], all: me.all, late: g.late ?? 3, lateHave: lastDone ? (st.tro?.[vid] ? -1 : (st.late?.[vid] ?? 0)) : 0, tasks: def.tasks.map((q) => ({ id: q.id, have: Math.min(me.n[q.id] ?? 0, q.n), need: q.n })), bonus: mazeBonusView(vid) };
}
/** 假日活動的事件（questEv 一開始呼叫）；回傳這次做完的題目 */
function holEv(vid, ev, k = 1) {
  const H = holNow();
  if (!H || !players[vid]) return [];
  const def = HOLIDAYS[H.id];
  const g = holGoal(H);
  const kk = k * (H.peak && H.id !== 'egg' ? 2 : 1); // ⏰ 整點小高潮：算 2 倍
  const done = [];
  let moved = false;
  const me = holMine(vid, H);
  const st = holState(H);
  for (const q of def.tasks) {
    if (q.ev !== ev || (me.n[q.id] ?? 0) >= q.n) continue;
    me.n[q.id] = Math.min(q.n, (me.n[q.id] ?? 0) + kk);
    moved = true;
    if (me.n[q.id] >= q.n) {
      done.push(['h', q.id]);
      giveTo(vid, HOL_TASK_GAIN, 'quest');
    }
  }
  if (!me.all && def.tasks.every((q) => (me.n[q.id] ?? 0) >= q.n)) {
    me.all = true;
    giveQuestFurn(vid, def.furn);
    bump('holAll');
  }
  if (g.ev === ev) {
    st.n += kk;
    moved = true;
  }
  if (!moved) return done;
  const lastI = g.steps.length - 1;
  const doneBefore = !!st.got[lastI]; // 這一下之前全營地就已經達成了
  if (doneBefore && !st.tro) {
    // 11/28 以前的存檔沒記誰拿過獎盃 → 當時有參加、背包有這個獎盃的算拿過
    st.tro = {};
    for (const v of Object.keys(st.who)) if ((homes[v]?.inv?.[def.trophy] ?? 0) > 0) st.tro[v] = 1;
  }
  st.who[vid] = 1; // 有參加
  g.steps.forEach((s, i) => {
    if (st.n < s || st.got[i]) return;
    st.got[i] = 1;
    const last = i === lastI;
    if (last) st.tro = { ...(st.tro ?? {}), ...st.who };
    for (const v of Object.keys(st.who)) last ? giveQuestFurn(v, def.trophy) : giveTo(v, HOL_STEP_GAIN, 'quest');
    io.emit('holStep', { id: H.id, step: i, last, n: s, who: Object.keys(st.who).length });
    console.log(`[假日] ${def.zh} 全營地到 ${s}（${Object.keys(st.who).length} 人參加）`);
  });
  // 🏆 作者 11/28：全營地已經達成以後才來的人，幫忙 late 次（例如撿 5 個垃圾）也送主題獎盃
  if (doneBefore && !st.tro[vid]) {
    st.late ??= {};
    st.late[vid] = (st.late[vid] ?? 0) + kk;
    if (st.late[vid] >= (g.late ?? 3)) {
      st.tro[vid] = 1;
      delete st.late[vid];
      giveQuestFurn(vid, def.trophy);
      bump('holLate');
      console.log(`[假日] ${def.zh} 達成後才來，幫忙夠了送獎盃：${players[vid]?.name ?? vid}`);
    }
  }
  saveJson('totals.json', totals);
  saveJson('players.json', players);
  return done;
}

// ---------- 🎄 12/24～27 聖誕 4 天活動（作者 11/24；規則在 src/game/xmasEvent.js） ----------
// 本機測試：XEV_TEST='2026-12-24T20:56' 假裝現在是那個時間（台北時間，只影響聖誕活動；Render 不要設）
const XEV_OFF = process.env.XEV_TEST ? Date.parse(`${process.env.XEV_TEST}:00+08:00`) - Date.now() : 0;
const xevClock = () => new Date(Date.now() + XEV_OFF);
const xevDay = () => dayKey(xevClock());
const WISH_TREE_XZ = { x: Math.sin(0.5) * 8.4, z: Math.cos(0.5) * 8.4 }; // 跟 src/rooms/wishTree.js 的 POS 一樣
function snowState() {
  const y = SNOWMAN.day.slice(0, 4);
  if (totals.snow?.y !== y) totals.snow = { y, n: 0, got: {}, who: {} };
  return totals.snow;
}
/** ⛄ A 最後衝刺：12/25 晚上 8 點以後還沒堆好（測試可用 XEV_TEST 的時鐘） */
const snowRush = () => xevDay() === SNOWMAN.end && taipeiHour(xevClock()) >= SNOWMAN.rushHour && snowStage(snowState().n) < SNOWMAN.steps.length;
const snowView = () => {
  const d = xevDay();
  const st = snowState();
  const last = SNOWMAN.steps[SNOWMAN.steps.length - 1];
  const n = d > SNOWMAN.end ? Math.max(st.n, last) : st.n; // ⛄ 12/25 過了：沒堆好也變成堆好的樣子（站到 1/6）
  return { on: snowmanOn(d), build: snowBuildOn(d), rush: snowRush(), n, stage: snowStage(n), steps: SNOWMAN.steps, who: Object.keys(st.who).length };
};
/** ⛄ 自己的：今天還能堆幾下、能不能摸摸雪人（堆好以後沒參加到的人） */
const snowMine = (w) => {
  const d = xevDay();
  const cap = snowRush() ? SNOWMAN.rushCap : SNOWMAN.dayCap;
  return { cap, left: Math.max(0, cap - (w?.snowD?.d === d ? w.snowD.n : 0)), touch: !!w && !w.snowJ && !w.snowT };
};
/** ⛄ 12/25 過了還沒堆好：沒完成的段補發給有參加的人（fillPay），只做一次 */
setInterval(() => {
  // ⛄ A 最後衝刺開始：全營地公告一次「還差幾下」
  const sr = snowState();
  if (snowRush() && !sr.rushTold) {
    sr.rushTold = 1;
    const left = SNOWMAN.steps[SNOWMAN.steps.length - 1] - sr.n;
    io.emit('snowRush', { left, mul: SNOWMAN.rushMul, cap: SNOWMAN.rushCap });
    emitSnow(true);
    saveJson('totals.json', totals);
    console.log(`[聖誕] ⛄ 最後衝刺開始：還差 ${left} 下`);
  }
  if (!SNOWMAN.fillPay || xevDay() <= SNOWMAN.end) return;
  const st = snowState();
  if (st.filled || !Object.keys(st.who).length) return;
  st.filled = 1;
  let n = 0;
  for (let i = snowStage(st.n); i < SNOWMAN.steps.length; i++) {
    if (st.got[i]) continue;
    st.got[i] = 1;
    n++;
    for (const v of Object.keys(st.who)) giveTo(v, SNOWMAN.gain, 'xev');
  }
  saveJson('totals.json', totals);
  if (n) console.log(`[聖誕] ⛄ 12/25 沒堆完：補發 ${n} 段給 ${Object.keys(st.who).length} 人`);
}, 60000).unref();
/** 前端要的：今天能不能拆、拆過沒、連續幾天、拿到釣竿了沒、雪人 */
function xevView(w) {
  const d = xevDay();
  const box = boxOn(d);
  return { i: xevIndex(d), box, today: d, cal: boxDays().map((k) => !!w?.xev?.d?.[k]), opened: !!w?.xev?.d?.[d], streak: boxStreak(w?.xev?.d, d), need: XEV_STREAK, left: box ? boxDaysLeft(d) : 0, hasRod: !!w?.rods?.includes(XEV_ROD), snow: snowmanOn(d) ? { ...snowView(), ...snowMine(w) } : null };
}
/** 🛷 12/24 晚上：8:55 公告、9:00 雪橇一定飛過營火廣場，灑小禮物盒 */
function tickXev() {
  const now = xevClock();
  const d = dayKey(now);
  if (d !== SLEIGH_DROP.day) return;
  const { h, m } = taipeiHM(now);
  totals.xev ??= {};
  if (h === SLEIGH_DROP.h - 1 && m >= 60 - SLEIGH_DROP.warnMin && totals.xev.warn !== d) {
    totals.xev.warn = d;
    saveJson('totals.json', totals);
    io.emit('xevSleighSoon', { min: 60 - m });
  }
  if (h !== SLEIGH_DROP.h || m >= 30 || totals.xev.drop === d) return;
  totals.xev.drop = d;
  saveJson('totals.json', totals);
  const L = LEGEND_BY_ID.sleigh;
  for (const c of channels.values()) {
    const k = key(c.ch, 'forest_main');
    const lg = { id: 'sleigh', t0: Date.now(), dur: L.dur, dir: 1 };
    legendNow.set(k, lg);
    io.to(k).emit('legend', legendMsg(lg));
    setTimeout(() => {
      c.trash ??= {};
      const list = (c.trash.fire ??= []);
      const [a, b] = SLEIGH_DROP.n;
      const n = a + Math.floor(Math.random() * (b - a + 1));
      const exp = Date.now() + SLEIGH_DROP.keepMin * 60000;
      for (let i = 0; i < n; i++) {
        // 撒在營火廣場一圈（離營火 3～12 公尺），不要掉進營火
        const ang = Math.random() * Math.PI * 2;
        const r = 3 + Math.random() * 9;
        list.push({ k: ++trashSeq, x: Math.sin(ang) * r, z: Math.cos(ang) * r, item: 'xgift', egg: true, exp });
      }
      io.to(trashKeys(c, 'forest_main')).emit('trash', { room: 'forest_main', list: publicTrash(c, 'fire') });
    }, SLEIGH_DROP.dropAt);
  }
  io.emit('xevSleigh', {});
  console.log('[聖誕] 🛷 雪橇灑禮物');
}
setInterval(tickXev, 15000);
// 🏮 12/19 營地緣日（撈金魚、祭典券、每晚 3 題、全營地目標）→ server/handlers/ennichi.js
const enn = createEnnichi({
  get io() {
    return io;
  },
  get totals() {
    return totals;
  },
  get players() {
    return players;
  },
  saveJson: (f, d) => saveJson(f, d),
  socketsOf: (v) => socketsOf(v),
  grantGift: (v, id) => grantGift(v, id),
  homeOf: (v) => (homes[v] ??= newHome()),
  get homes() {
    return homes;
  },
  publicHome: (h) => publicHome(h),
  get titles() {
    return titles;
  },
});
// 🎆 12/6 作者：2027 跨年活動 → server/handlers/newYear.js
const ny = createNewYear({
  get io() {
    return io; // io、totals 在檔案後面才建立：用的時候再拿
  },
  get totals() {
    return totals;
  },
  channels,
  key,
  dayKey: (d) => dayKey(d),
  saveJson: (f, d) => saveJson(f, d),
  trashKeys: (c, b) => trashKeys(c, b),
  publicTrash: (c, p) => publicTrash(c, p),
  nextTrashKey: () => ++trashSeq,
  grantOutfit: (v, id, why) => grantOutfit(v, id, why),
  grantGift: (v, id) => grantGift(v, id),
  bump: (k) => bump(k),
});
setInterval(() => ny.tick(), 5000);
// 🏮 12/23 作者：元宵花燈（做花燈、猜燈謎、放天燈）→ server/handlers/lantern.js
const lantern = createLantern({
  get homes() {
    return homes;
  },
  dayKey: () => dayKey(),
  vidOf: (hid) => vidOfHid(hid),
  publicHome: (h) => publicHome(h),
  bump: (k) => bump(k),
  save: () => (saveJson('homes.json', homes), saveJson('players.json', players)),
});
// 👗 12/23 作者：營地穿搭比賽（每月一場，1/25 開始票選主題）→ server/handlers/contest.js
const contest = createContest(
  { saveJson: (f, d) => saveJson(f, d), savePlayers: () => saveJson('players.json', players), dayKey: () => dayKey(), bump: (k) => bump(k), log: (m) => console.log(m) },
  asObject(await storage.load('contest.json')),
);
// ♨️ 12/24 作者：溫泉谷，全營地一起捐 → server/handlers/onsen.js
const onsen = createOnsen({
  get totals() {
    return totals;
  },
  get homes() {
    return homes;
  },
  dayKey: () => dayKey(),
  available: (h, i, c) => available(h, i, c),
  publicHome: (h) => publicHome(h),
  toRoom: (ev, d) => {
    for (const c of channels.values()) io.to(key(c.ch, 'onsen')).emit(ev, d);
  },
  toAll: (ev, d) => io.emit(ev, d),
  gift: (v) => grantGift(v, 'onsen_tub'),
  titles: (v) => socketsOf(v)[0] && titles.check(socketsOf(v)[0], players[v]),
  online: () => [...new Set([...io.sockets.sockets.values()].map((s) => s.data.vid).filter(Boolean))],
  wallet: (v) => players[v],
  nameOf: (v) => nameOfVid(v),
  bump: (k) => bump(k),
  log: (m) => console.log(m),
  save: () => (saveJson('totals.json', totals), saveJson('players.json', players)),
  saveHomes: () => saveJson('homes.json', homes),
});
// 🛍️ 12/23 作者：週末市集（帳篷門口擺攤）→ server/handlers/market.js
const market = createMarket({
  get players() {
    return players;
  },
  get homes() {
    return homes;
  },
  homeId: (v) => homeId(v),
  vidOf: (hid) => vidOfCode(hid),
  available: (h, i, c) => available(h, i, c),
  walletAge: (w) => walletAge(w),
  publicHome: (h) => publicHome(h),
  nameOf: (v) => nameOfVid(v),
  socketsOf: (v) => socketsOf(v),
  titles: (v) => socketsOf(v)[0] && titles.check(socketsOf(v)[0], players[v]),
  giveTo: (v, n, why) => giveTo(v, n, why),
  wallet: (v, delta) => socketsOf(v).forEach((s) => s.emit('wallet', { pc: players[v].pc, delta, reason: 'market' })),
  bump: (k) => bump(k),
  saveHomes: () => saveJson('homes.json', homes),
  savePlayers: () => saveJson('players.json', players),
});
setInterval(() => market.tick(), 60000).unref?.();
const prankAt = new Map(); // 🎁 每一戶的驚喜箱上次打開的時間
const vanOn = new Map(); // 🚐🚃 每一戶的小餐車、露台燈開到什麼時候（只記在記憶體）
const lionAt = new Map(); // 🦁 每一戶的舞獅上次敲鼓的時間
// 🧧 12/23 作者：新春紅包（壓歲錢、拜年、財神籤）→ server/handlers/cnyRed.js
const cnyRed = createCnyRed({
  get players() {
    return players;
  },
  dayKey: () => dayKey(),
  giveTo: (v, n, why) => giveTo(v, n, why),
  bump: (k) => bump(k),
  homeId: (v) => homeId(v),
  isFriend: (a, b) => isFriend(a, b),
  nameOf: (v) => nameOfVid(v),
  socketsOf: (v) => socketsOf(v),
  save: () => saveJson('players.json', players),
  /** 拜年順便在密頻留一句 */
  dm: (a, b, t) => {
    const at = Date.now();
    const list = (dms[pairKey(a, b)] ??= []);
    list.push({ f: a, t, at });
    if (list.length > 60) list.splice(0, list.length - 60);
    (players[a].dmr ??= {})[b] = at;
    saveJson('dms.json', dms);
    for (const s of socketsOf(b)) s.emit('dm', { hid: homeId(a), name: nameOfVid(a), t, at });
    pushBadge(b);
  },
});
let snowEmitAt = 0;
let snowEmitTimer = null;
/** ⛄ 雪人進度送給在營火廣場的人（最多 2 秒一次，省流量） */
function emitSnow(force = false) {
  const send = () => {
    snowEmitAt = Date.now();
    snowEmitTimer = null;
    const v = snowView();
    for (const c of channels.values()) io.to(key(c.ch, 'forest_main')).emit('snow', v);
  };
  if (force) {
    clearTimeout(snowEmitTimer);
    return send();
  }
  if (snowEmitTimer) return;
  snowEmitTimer = setTimeout(send, Math.max(0, 2000 - (Date.now() - snowEmitAt)));
}
/** ⛄ 雪人加 k 下（自己堆、平常玩順便幫忙都走這裡）：每完成一段，有參加的人 +10 🌰 */
function snowAdd(vid, k) {
  const st = snowState();
  const before = snowStage(st.n);
  st.n += k;
  st.who[vid] = 1;
  const after = snowStage(st.n);
  for (let i = before; i < after; i++) {
    if (st.got[i]) continue;
    st.got[i] = 1;
    for (const v of Object.keys(st.who)) giveTo(v, SNOWMAN.gain, 'xev');
    io.emit('snowStep', { step: i, who: Object.keys(st.who).length, last: i + 1 >= SNOWMAN.steps.length });
    console.log(`[聖誕] ⛄ 雪人第 ${i + 1} 段完成（${Object.keys(st.who).length} 人）`);
  }
  emitSnow(after > before);
  saveJson('totals.json', totals);
}
// ---------- 🎯 每週懸賞魚（作者 12/1；規則在 src/game/bounty.js） ----------
function bountyView(vid) {
  if (!isOpen({ from: BOUNTY_FROM })) return null;
  const wk = weekKey(dayKey());
  const w = players[vid];
  const got = w?.bounty?.w === wk ? w.bounty.got : {};
  return { wk, list: bountyOf(wk).map((b) => ({ ...b, done: !!got[b.fish] })) };
}
/** 釣到魚：是這週懸賞、而且夠大 → 蓋章；回傳達成的那條（沒有＝null） */
function bountyCatch(vid, fish, size) {
  if (!isOpen({ from: BOUNTY_FROM })) return null;
  const wk = weekKey(dayKey());
  const b = bountyOf(wk).find((x) => x.fish === fish);
  if (!b || size < b.cm) return null;
  const w = players[vid];
  if (w.bounty?.w !== wk) w.bounty = { w: wk, got: {} };
  if (w.bounty.got[fish]) return null;
  w.bounty.got[fish] = 1;
  addStamp(vid, BOUNTY_STAMP);
  bump('bounty');
  return { ...b, all: bountyOf(wk).every((x) => w.bounty.got[x.fish]) };
}
const STAMP_FACE_LAST = '2026-12'; // 集章送臉妝的最後一個月（之後臉妝在每週任務挑）
/** 蓋章：一個月集滿 20 個送 🏆 金獎盃（第 2 座起改送松果）
 *   12/9 作者：臉妝不再靠集章拿，併進「每週任務做完自己挑」（handlers/weekPick.js），集章只留金獎盃 */
function addStamp(vid, n) {
  const w = players[vid];
  const ym = dayKey().slice(0, 7);
  if (w.stamp?.m !== ym) w.stamp = { m: ym, n: 0 };
  w.stamp.n += n;
  if (w.stamp.n >= STAMP_MONTH && !w.stamp.got) {
    w.stamp.got = true;
    // 🤝 12/9 作者「上線後銜接要順，不要讓玩家覺得怪」：12 月本來說好集滿送臉妝，這個月照舊送；1 月起才只送獎盃
    if (ym <= STAMP_FACE_LAST) {
      const mk = MAKEUP_ORDER.find((m) => !(w.outfits ?? []).includes(m));
      if (mk) grantOutfit(vid, mk, 'stamp');
      else giveTo(vid, STAMP_ALL_PC, 'stampAll');
    }
    giveTrophyOnce(vid, 'q_trophy'); // 12/9：第 2 座起改送松果
    bump('questMonth');
  }
}
/** 一題做完：那一類累積 10 題送達人獎盃 */
function questCat(vid, cat) {
  const w = players[vid];
  w.qcat ??= {};
  w.qcat[cat] = (w.qcat[cat] ?? 0) + 1;
  w.qtro ??= [];
  if (w.qcat[cat] >= CAT_TROPHY_AT && CAT_TROPHY[cat] && !w.qtro.includes(cat)) {
    w.qtro.push(cat);
    giveQuestFurn(vid, CAT_TROPHY[cat]);
  }
}
/**
 * 📒 發生一件事（ev）：算進今天的每日、這週的每週任務。
 * opt.who：對象（要「不同的人」的題目用）（12/28 作者：同一個網路的也算）
 */
function questEv(vid, ev, k = 1, opt = {}) {
  const w = players[vid];
  if (!w || !vid) return;
  const d = dayKey();
  const ctx = questCtx(vid);
  const done = holEv(vid, ev, k); // 🎉 假日活動
  if (ev === 'mazeDone') done.push(...mazeBonusDone(vid)); // 🧭 12/21 迷宮加碼題整天都算
  const holMoved = done.length > 0;
  let moved = false;
  // 📅 每日
  if (w.ch?.d !== d) w.ch = { d, n: {} };
  const dv = dailyOf(d, ctx, w.ch.sw);
  for (const id of dv) {
    const q = DAILY_BY_ID[id];
    if (q.ev !== ev || (w.ch.n[id] ?? 0) >= q.n) continue;
    w.ch.n[id] = Math.min(q.n, (w.ch.n[id] ?? 0) + k);
    moved = true;
    if (w.ch.n[id] >= q.n) {
      done.push(['d', id]);
      giveTo(vid, DAILY_GAIN, 'quest');
      questCat(vid, q.cat);
    }
  }
  // 🗓️ 每週
  const wq = weekState(vid);
  for (const id of wq.ids) {
    const q = WEEKLY_BY_ID[id];
    if (!q || q.ev !== ev || (wq.n[id] ?? 0) >= q.n) continue;
    if (q.who) {
      if (!opt.who || opt.who === vid) continue;
      wq.p ??= {};
      wq.p[id] ??= [];
      if (wq.p[id].includes(opt.who)) continue;
      wq.p[id].push(opt.who);
      wq.n[id] = wq.p[id].length;
    } else wq.n[id] = Math.min(q.n, (wq.n[id] ?? 0) + k);
    moved = true;
    if (wq.n[id] >= q.n) {
      done.push(['w', id]);
      questCat(vid, q.cat);
    }
  }
  if (!moved && !holMoved && !holNow()) return;
  if (!moved) {
    for (const s of socketsOf(vid)) s.emit('quest', { view: questView(vid), done });
    return;
  }
  // 📅 每日 3 題都做完：今天的造型＋1 個章
  if (done.some(([t]) => t === 'd') && dv.every((id) => (w.ch.n[id] ?? 0) >= DAILY_BY_ID[id].n) && !w.ch.all) {
    w.ch.all = true;
    if (!grantOutfit(vid, dailyOutfit(d).id, 'chal')) giveTo(vid, DAILY_DUP_PC, 'dailyDup'); // 作者 12/2：造型已經有了 → 改送松果
    addStamp(vid, STAMP_DAILY);
    bump('chals');
  }
  // 🗓️ 每週：3 題小盆栽、4 題魚飼料（11/27 起）、5 題本週造型＋3 個章＋銀獎盃
  const wdone = wq.ids.filter((id) => (wq.n[id] ?? 0) >= WEEKLY_BY_ID[id].n).length;
  wq.got ??= {};
  if (wdone >= WEEKLY_PLANT_AT && !wq.got.plant) (wq.got.plant = true), giveQuestFurn(vid, 'q_plant');
  if (wdone >= WEEKLY_BAIT_AT && !wq.got.bait && isOpen({ from: BOAT_FROM })) (wq.got.bait = true), (w.bait = (w.bait ?? 0) + 1);
  if (wdone >= wq.ids.length && !wq.got.all) {
    wq.got.all = true;
    weekPick.pend(vid, wq.w, weeklyOutfit(d).id); // 🎁 12/9 作者：做完自己挑（本週造型／臉妝／🌰）→ handlers/weekPick.js
    addStamp(vid, STAMP_WEEKLY);
    const plan = weekTrophyPlan(vid); // 🥈→🥇→🌈 12/9 獎盃會升級
    players[vid].wkAll = plan.n + 1;
    if (plan.give) giveQuestFurn(vid, plan.give);
    else giveTo(vid, plan.pc, 'trophyDup');
    bump('questWeek');
  }
  saveJson('players.json', players);
  for (const s of socketsOf(vid)) s.emit('quest', { view: questView(vid), done });
}

/** 送一款造型（不一定在線上；在線上的話通知他）；已經有了回傳 null */
function grantOutfit(vid, id, why) {
  const w = players[vid];
  if (!w || !OUTFIT_BY_ID[id]) return null;
  w.outfits ??= [];
  if (w.outfits.includes(id)) return null;
  w.outfits.push(id);
  if (why === 'santaFill') w.santaFill = 1; // 🎁 樹下補發的：之後就拿不到雪橇紀念擺飾
  // 🛷 自己遇到雪橇湊齊整套（白鬍子＋外套）→ 送紀念擺飾
  if (why === 'sleigh' && !w.santaFill && w.outfits.includes('santa_beard') && w.outfits.includes('santa_coat')) setTimeout(() => grantGift(vid, 'xm_sleigh'), 2500);
  syncRack(vid);
  saveJson('players.json', players);
  for (const s of io.sockets.sockets.values()) if (s.data.vid === vid) s.emit('outfitGift', { id, why, outfits: w.outfits });
  return id;
}
/** 帳篷裡的衣帽架：每個部位展示一件（最近拿到、現在沒穿在身上的） */
function syncRack(vid) {
  const w = players[vid];
  const h = homes[vid];
  if (!w || !h) return;
  const owned = w.outfits ?? [];
  const rack = ['head', 'back', 'neck'].map((slot) => {
    const mine = owned.filter((id) => OUTFIT_BY_ID[id]?.slot === slot);
    return [...mine].reverse().find((id) => id !== w.wear?.[slot]) ?? mine[mine.length - 1] ?? null;
  }).filter(Boolean);
  if (JSON.stringify(rack) === JSON.stringify(h.rack ?? [])) return;
  h.rack = rack;
  saveJson('homes.json', homes);
}
const outfitView = (w) => {
  const d = dayKey();
  const daily = dailyOutfit(d).id;
  const weekly = weeklyOutfit(d).id;
  const owned = w?.outfits ?? [];
  return { rods: w?.rods ?? [], rod: w?.rod === XEV_ROD ? '' : w?.rod ?? '', rodX: rodXOn(w) || w?.rod === XEV_ROD, rodPaints: { paint: paintColsOf(w, 'paint'), pstar: paintColsOf(w, 'pstar') }, outfits: owned, wear: w?.wear ?? {}, wearC: w?.wearC ?? {}, oc: w?.oc ?? {}, daily, dailyGot: owned.includes(daily), weekly, weeklyGot: owned.includes(weekly), dateNext: nextDateOutfit(owned, isOpen)?.id ?? null };
};

function wallet(vid) {
  if (!vid) return null;
  if (!players[vid]) {
    const keys = Object.keys(players);
    if (keys.length >= MAX_WALLETS) delete players[keys[0]];
    players[vid] = { pc: 0, tot: 0, last: '', streak: 0, sd: '', sit: 0 };
  }
  return players[vid];
}

/** 登入失敗次數（防止一直猜密碼） */
const loginFails = new Map();

// ---------- 心願大樹（所有分流共用的同一棵樹） ----------
const TREE_SLOTS = 140;
const ORNAMENT_PRICE = { ribbon: 3, heart: 4, lantern: 6, fish: 6, star: 8, bell: 10, moon: 12, firefly: 15, meteor: 5 }; // 與前端 ornaments.js 相同
const EVENT_ONLY = new Set(['meteor']); // 只有營火時間能掛
let tree = Array.isArray(savedTree) ? savedTree.filter((x) => x && ORNAMENT_PRICE[x.o] && x.slot < TREE_SLOTS) : [];

// ---------- 每日統計（server/data/stats.json，只存數字，不存個人資料） ----------
const STATS_TZ = process.env.STATS_TZ || 'Asia/Taipei';
const STATS_DAYS = 90;
const dayKey = (d = new Date()) => tzFmt('sv-SE', { timeZone: STATS_TZ }).format(d);
/**
 * 📰 作者 12/12「更新日期不能偵測我當天上船為主嗎」：沒有日期開關的公告，第一次跑到這一版的那天（台北）就是公告日期
 *   記在 camp.json 的 newsDay（{ 公告 id: 'YYYY-MM-DD' }），之後再推維修也不會變；登入時送給前端顯示
 */
const AUTO_DATE_NEWS = ['2026-12-13', '2026-12-13a', '2026-12-13b']; // 12/13：當天更新、水產第一批、夜間照水（作者 12/12 14:54 水產兩批都改成推上去就開）
campMeta.newsDay ??= {};
if (AUTO_DATE_NEWS.some((id) => !campMeta.newsDay[id])) {
  for (const id of AUTO_DATE_NEWS) campMeta.newsDay[id] ??= dayKey();
  saveCamp();
}
const WK_SHOW = 10; // 排行顯示前幾名
/** 換週：上週前 3 名這週名字前 🏆、第 1 名送 🏅 週冠軍金牌（不給松果） */
function wkRoll() {
  const w = weekKey(dayKey());
  if (totals.wk?.w === w) return;
  const last = totals.wk;
  if (last?.list?.length) {
    const top = last.list.slice(0, 3);
    totals.wkTop = { w, from: last.w, top: top.map((r) => ({ v: r.v, n: r.n, f: r.f, s: r.s })) };
    if (top[0]?.v) grantOutfit(top[0].v, 'clip_wk', 'week');
    console.log(`[每週最大魚] ${last.w} 前三：${top.map((r) => `${r.n} ${r.s}cm`).join('、')}`);
  }
  totals.wk = { w, list: [] };
  saveJson('totals.json', totals);
}
/** 這週名字前有沒有 🏆（上週第幾名） */
const wkRank = (vid) => {
  if (!vid || totals.wkTop?.w !== weekKey(dayKey())) return 0;
  return totals.wkTop.top.findIndex((r) => r.v === vid) + 1;
};
const wkView = () => ({ w: totals.wk?.w ?? weekKey(dayKey()), list: (totals.wk?.list ?? []).slice(0, WK_SHOW).map(({ v, n, f, s }) => ({ n: liveName(v, n), f, s })), top: totals.wkTop?.w === weekKey(dayKey()) ? totals.wkTop.top.map(({ v, n, f, s }) => ({ n: liveName(v, n), f, s })) : [] });
setInterval(() => open1204() && wkRoll(), 60000); // 星期一 00:00 就算沒人釣魚也會換週
let stats = savedStats && typeof savedStats === 'object' && !Array.isArray(savedStats) ? savedStats : {};
const newDay = () => ({
  visits: 0, // 進來幾次
  vids: [], // 不重複的訪客（瀏覽器隨機產生的代號）
  touch: 0, // 其中用手機的
  sessions: 0, // 已經離開、有算停留時間的
  totalSec: 0,
  stay: [0, 0, 0, 0], // 停留：30 秒內、30 秒～2 分、2～10 分、10 分以上
  ritual: 0, // 疊過石頭（完成小儀式）的人
  stones: 0,
  wishes: 0,
  notes: 0,
  fish: 0,
  chats: 0,
  quests: {}, // 每種任務今天有幾人完成
  hangs: 0, // 心願大樹掛了幾個裝飾
});
// ---------- ⛵ 租船（作者 11/19，11/27 開）：每個分流的湖畔碼頭各自一組船 ----------
/** rkey → Map(船編號 → 船)；船：{ id, k 種類, o 船主 socket, on 船主名字, ov 船主 vid, r 座位上的人（socket id，空位 null）, p socket→player, slot 停船位, x, z, ry, until } */
const boatRooms = new Map();
/** 🤝 河神大鯉魚（rkey → 正在拉的那一場）：{ id, fisher socket, fv 釣的人 vid, name, until, taps: Map(socket → { n, vid, name }) } */
const coopRuns = new Map();
let coopSeq = 0;
/** 🪨 今天的打水漂排行（全營地一起）：{ day, list: [{ name, vid, b }] }（前 5 名，一人一筆） */
// 作者 11/22：排行存進 totals.json，伺服器重開（Render 更新）也不會不見
let skipBoard = { day: '', list: [] };
const skipTop = () => {
  if (skipBoard.day !== dayKey()) skipBoard = totals.skipB?.day === dayKey() ? totals.skipB : { day: dayKey(), list: [] };
  totals.skipB = skipBoard;
  return skipBoard.list.map((e) => ({ name: e.name, b: e.b }));
};
let boatSeq = 0;
/** ⛵ 租船看板的位置（跟 lakeRoom.js 一樣） */
const BOAT_SIGN = { x: 1.9, z: 2.3 };
/**
 * 🚩 船上的旗子（作者 12/1，12/4 開）：5 條釣竿限定魚都釣到 → 船頭插「🎣 大師旗」（m）；每一頂 👑 皇冠多一面小三角旗（p，最多 8 面）
 *   自己的船才有（租的船沒有）；用圖鑑的最大紀錄算
 */
function boatFlags(vid) {
  const w = players[vid];
  if (!w || !isOpen({ from: '2026-12-04' })) return undefined;
  const dx = dexView(w);
  const rodIdx = FISH.map((f, i) => (isRodFish(f) ? i : -1)).filter((i) => i >= 0);
  const m = rodIdx.length && rodIdx.every((i) => dx[i]) ? 1 : 0;
  const p = Math.min(8, crownCount(dx));
  return m || p ? { m, p } : undefined;
}
const boatPublic = (b) => ({ id: b.id, k: b.k, o: b.o, on: b.on, r: b.r, x: +b.x.toFixed(2), z: +b.z.toFixed(2), ry: +b.ry.toFixed(3), until: b.until, slot: b.slot, ...(b.race ? { race: 1, go: b.goAt } : {}), ...(b.mine ? { mine: 1, c: b.c ?? 0, nm: b.nm ?? '', fl: b.ov ? boatFlags(b.ov) : undefined } : {}) });
/**
 * 🛥️ 停在湖邊的私人船（作者 11/29）：同一個分流在線上、有自己的船、現在沒在划的人
 *   here＝人就在湖畔（優先顯示）；前端最多擺 6 艘：自己的船一定有 → 在湖畔的人 → 其他在線上的人；超過就每分鐘輪流
 */
/** 12/5 施工區 6：斷線時船上的座位保留多久 */
const BOAT_HOLD_MS = 90 * 1000;
const moorList = (c) => {
  const k = key(c.ch, 'lake_dock');
  const here = [];
  const away = [];
  for (const [rid, room] of c.rooms) {
    for (const [sid, p] of room.players) {
      const mb = p.vid ? players[p.vid]?.myBoat : null;
      // 12/5 施工區 5：只有「自己的私人船出航中」才藏岸邊的船（坐別人的船時自己的船照樣停在岸邊）
      if (!mb || [...(boatRooms.get(k)?.values() ?? [])].some((b) => b.mine && b.ov === p.vid)) continue;
      (rid === 'lake_dock' ? here : away).push({ sid, k: mb.k, c: mb.c ?? 0, nm: mb.nm ?? '', on: p.name, fl: boatFlags(p.vid), ...(rid === 'lake_dock' ? { here: 1 } : {}) });
    }
  }
  return [...here, ...away].slice(0, 40);
};
setInterval(() => {
  for (const c of channels.values()) {
    const room = c.rooms.get('lake_dock');
    if (room?.players.size) io.to(key(c.ch, 'lake_dock')).emit('moor', moorList(c));
  }
}, 6000);
/** 租船的數量（🚣 比賽船不算，不占停船位） */
const rentCount = (map) => [...(map?.values() ?? [])].filter((b) => !b.race && !b.mine).length; // 🛥️ 自己的船也不算（另外算，從私人船位出發）
const ownCount = (map) => [...(map?.values() ?? [])].filter((b) => b.mine).length;
const boatList = (key) => [...(boatRooms.get(key)?.values() ?? [])].map(boatPublic);
const boatOf = (key, sid) => [...(boatRooms.get(key)?.values() ?? [])].find((b) => b.r.includes(sid)) ?? null;
/** 湖畔能站的地方（跟 lakeRoom.js 的 landResolve 一樣：岸邊＋碼頭）。在水上 → 回傳最近的岸上位置；本來就在岸上 → null */
const LAKE_LAND = [
  { minX: -14, maxX: 14, minZ: 1.6, maxZ: 8.6 }, // 🏖️ 12/18 左右 9 → 14（跟 lakeWade.js LAKE_HALF 一樣）
  { minX: 0.03 - DOCK_HALF, maxX: DOCK_HALF - 0.03, minZ: DOCK_END, maxZ: 2.6 },
];
function lakeLand(x, z) {
  let best = null;
  let bd = Infinity;
  for (const r of LAKE_LAND) {
    const p = { x: Math.max(r.minX, Math.min(r.maxX, x)), z: Math.max(r.minZ, Math.min(r.maxZ, z)) };
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < 1e-6) return null;
    if (d < bd) [best, bd] = [p, d];
  }
  return best;
}
/** 下船站到碼頭上：照停船位、座位錯開，大家不會擠在同一點 */
function boatLanding(b, i) {
  const st = BOAT_SLOTS[b.slot] ?? BOAT_SLOTS[0];
  const side = st.x < 0 ? -1 : 1;
  return { x: side * (0.35 + (i % 2) * 0.45), z: Math.max(DOCK_END + 0.5, Math.min(1.4, st.z)) + (i >> 1) * 0.55 }; // 停船位旁邊的碼頭上
}
/** 某個人下船（回到碼頭上） */
function boatDropRider(key, b, sid, why) {
  const i = b.r.indexOf(sid);
  if (i < 0) return;
  b.r[i] = null;
  const p = b.p.get(sid);
  b.p.delete(sid);
  if (p) {
    const at = boatLanding(b, i);
    p.x = at.x;
    p.z = at.z;
    p.posAt = Date.now();
    p.dirty = true;
    io.to(sid).emit('boatOff', { id: b.id, why, x: at.x, z: at.z });
  }
}
/** 收船：時間到、船主下船或離開 → 船上每個人回碼頭，船消失 */
function boatEnd(key, b, why) {
  const map = boatRooms.get(key);
  if (!map?.has(b.id)) return;
  for (const sid of b.r) if (sid) boatDropRider(key, b, sid, why);
  map.delete(b.id);
  if (!map.size) boatRooms.delete(key);
  io.to(key).emit('boats', { list: boatList(key) });
  if (b.mine) moorNow(key); // 12/5 施工區 5：私人船回岸邊，馬上更新岸邊停的船
}
/** 🛥️ 馬上送一次岸邊私人船名單（不用等 6 秒） */
function moorNow(k) {
  for (const c of channels.values()) if (key(c.ch, 'lake_dock') === k) io.to(k).emit('moor', moorList(c));
}
setInterval(() => {
  const now = Date.now();
  for (const [key, map] of boatRooms)
    for (const b of [...map.values()]) {
      if (now >= b.until && !b.mine) {
        // 12/5 施工區 7：買斷的私人船不會因為時間到被收（船主、乘客都不會被送回碼頭）
        boatEnd(key, b, b.race ? 'race' : 'time');
        continue;
      }
      // 12/5 施工區 6：斷線保留的座位過期 → 船主沒回來就收船；乘客的位子空出來
      for (const [vid, h] of b.hold ?? []) {
        if (h.until > now) continue;
        b.hold.delete(vid);
        if (h.owner && !b.o) {
          boatEnd(key, b, 'owner');
          break;
        }
      }
    }
}, 3000);

function today() {
  const k = dayKey();
  if (!stats[k]) {
    stats[k] = newDay();
    const keys = Object.keys(stats).sort();
    for (const old of keys.slice(0, Math.max(0, keys.length - STATS_DAYS))) delete stats[old];
  }
  return stats[k];
}
// 📣 大聲公
const SHOUT_PRICE = 30;
/** 🥚 隱藏彩蛋（作者 12/2，故意不寫在常見問題）：跳舞／鞠躬／開心跳累積 50 次，之後做那個動作會有特效；3 人以上一起在營火旁跳舞，營火變彩虹 30 秒 */
// 🥚 表情彩蛋：哪些表情有、做幾次解鎖 → src/game/emoteEggs.js（前端、伺服器共用；12/6 加到 11 個表情）
const eggBits = (w) => Object.entries(EGG_BITS).reduce((a, [k, b]) => a | (w?.eggFx?.[k] ? b : 0), 0);
// 🐛 作者 12/3「清單多好幾隻小精靈，沒有買」：彩蛋原本存在 wal.egg，跟小精靈孵蛋器同一格
//   → 每次登入都被當成蛋孵好了，多一隻小精靈、彩蛋也被清掉又重新解鎖。改存 wal.eggFx，舊資料搬過去
const fixEggField = (w) => {
  const e = w?.egg;
  if (!e || typeof e !== 'object') return;
  const bits = Object.keys(EGG_BITS).filter((k) => e[k]);
  if (bits.length) {
    w.eggFx ??= {};
    for (const k of bits) (w.eggFx[k] = 1), delete e[k];
  }
  if (typeof e.at !== 'number') w.egg = null; // 不是真的蛋
};
// 🧹 已經多出來的小精靈收回（每個人只做一次）：彩蛋 12/2 16:58 上線後，跳舞／鞠躬／開心跳滿 50 次的人，
//   上線後孵出來、還沒取名、親密度 0 的收起來小精靈 → 拿掉；彩蛋被清掉的補回來
const EGG_LAUNCH = Date.parse('2026-12-02T16:50:00+08:00');
const cleanEggBug = (w) => {
  if (!w || w.eggFix) return;
  w.eggFix = 1;
  fixEggField(w);
  const hit = Object.keys(EGG_BITS).filter((k) => (w.emo?.[k] ?? 0) >= EGG_N);
  if (!hit.length) return;
  w.eggFx ??= {};
  for (const k of hit) w.eggFx[k] = 1;
  if (!w.spiritBox?.length) return;
  const n0 = w.spiritBox.length;
  w.spiritBox = w.spiritBox.filter((b) => !(b && b.born >= EGG_LAUNCH && !(b.xp > 0) && !b.nm));
  if (w.spiritBox.length !== n0) console.log(`🧹 eggBug: 收回 ${n0 - w.spiritBox.length} 隻多的小精靈`);
};
const RAINBOW_MS = 30000;
// ---------- 🦉 半夜的貓頭鷹（作者 12/3，隱藏彩蛋）：1～3 點偶爾飛來，有時滴鳥屎在營火旁醒著的玩家頭上 ----------
const OWL_TEST = process.env.OWL_TEST === '1'; // 本機測試：隨時來、很快就滴（Render 不要設）
const owlAwake = (p, now) => !p.npc && !p.zz && p.a !== 'sleep' && p.a !== 'blanket' && now - (p.st ?? 0) < 15000 && Math.hypot(p.x, p.z) < OWL_NEAR;
setInterval(() => {
  const now = Date.now();
  const h = taipeiHour();
  const night = OWL_TEST || (h >= OWL_HOURS[0] && h < OWL_HOURS[1]);
  for (const c of channels.values()) {
    const room = c.rooms.get('forest_main');
    const rk = key(c.ch, 'forest_main');
    if (c.owl && now > c.owl.until) {
      c.owl = null;
      io.to(rk).emit('owl', { on: 0 });
      continue;
    }
    if (!room) continue;
    const awake = [...room.players.entries()].filter(([, p]) => owlAwake(p, now));
    if (!c.owl) {
      // 作者 12/3：每 30 分鐘一輪，這一輪只要有人醒著就一定來；整輪都沒人醒著就不來（下一輪再說）
      if (!night || now < (c.owlNext ?? 0) || !awake.length) continue;
      c.owlNext = now + (OWL_TEST ? 90000 : OWL_EVERY_MS);
      const stay = OWL_TEST ? 60000 : OWL_STAY_MS;
      c.owl = { until: now + stay, poopAt: now + (OWL_TEST ? 8000 : 40000 + Math.random() * 120000), pooped: false };
      io.to(rk).emit('owl', { on: 1, until: c.owl.until });
      bump('owlVisit');
      continue;
    }
    if (!c.owl.pooped && now >= c.owl.poopAt) {
      c.owl.pooped = true;
      if (!awake.length) continue; // 作者 12/3：有人醒著就一定滴
      const [sid, p] = awake[Math.floor(Math.random() * awake.length)];
      io.to(rk).emit('owlPoop', { id: sid, until: now + OWL_POOP_MS });
      bump('owlPoop');
      // 🏅 12/7 作者：被貓頭鷹滴到幾次（好笑稱號；推上去之後才開始算）
      const pw = p.vid && players[p.vid];
      if (pw) {
        (pw.cnt ??= {}).poop = (pw.cnt.poop ?? 0) + 1;
        saveJson('players.json', players);
        titleCheckVid(p.vid);
      }
      console.log(`🦉 貓頭鷹滴在 ${p.name} 頭上`);
    }
  }
}, OWL_TEST ? 3000 : 20000);
const RAINBOW_GAP = 30000; // 同一個營火 30 秒最多一次（作者 12/5：原本 2 分鐘 → 30 秒，彩虹一結束就能再跳）
const rainbowDance = new Map(); // rkey → Map(socket.id → 開始跳的時間)
const rainbowAt = new Map(); // rkey → 上次變彩虹的時間
let prayCircle = null; // ✨ 12/5 作者：3 人一起拜拜 → 魔法陣（handlers/groupEmote.js；io 建好後才建立）
const SHOUT_MY_MS = 3 * 60 * 1000;
const SHOUT_ALL_MS = 20 * 1000;
let shoutAt = 0;
const shouts = []; // 最近 50 則（/admin 看得到，重開伺服器會清空）
const bump = (field, n = 1) => {
  const d = today();
  d[field] = (d[field] ?? 0) + n;
  saveJson('stats.json', stats);
};
/**
 * 🌰 12/18 作者：「松果從哪裡來」——每天記每個來源發了幾顆（作者、親友團不算），/stats 有一張表
 *   stats[日期].earn = { 來源: 顆數 }；營火時間加倍的部分另外記一筆 x2
 */
const earnLog = (reason, n, vid) => {
  if (!(n > 0) || (vid && statsSkip(vid))) return;
  const d = today();
  d.earn ??= {};
  const k = String(reason || 'other').slice(0, 20);
  d.earn[k] = (d.earn[k] ?? 0) + n;
};
/**
 * 🌰 松果存量（作者 11/23：老玩家會不會越存越多）：每天第一次記一筆「最近 14 天來過的人，手上有幾顆／總共拿過幾顆」
 * stats[日期].pcs = { vid: [現在有, 總共拿過] }。/stats「🌰 松果存量」用它算平均、這 7 天賺多少花多少。
 */
function snapPc() {
  const d = today();
  if (d.pcs) return;
  const seen = new Set();
  for (const k of Object.keys(stats).sort().reverse().slice(0, 14)) for (const v of stats[k]?.vids ?? []) seen.add(v);
  const pcs = {};
  for (const v of seen) if (players[v] && !statsSkip(v)) pcs[v] = [players[v].pc ?? 0, players[v].tot ?? 0]; // 作者自己的不算（作者 11/23）
  d.pcs = pcs;
  for (const k of Object.keys(stats).sort().reverse().slice(30)) delete stats[k].pcs; // 只留 30 天，存檔不要變太大
  saveJson('stats.json', stats);
}
setInterval(snapPc, 60000);
setTimeout(snapPc, 20000);
/** 一直累計的數字（不會每天歸零）：疊了幾顆石頭。第一次啟用時用還留著的每日統計當起點 */
const totals = asObject(savedTotals);
if (typeof totals.stones !== 'number') totals.stones = Object.values(stats).reduce((a, d) => a + (Number(d?.stones) || 0), 0);
/** 給玩家看的：累計幾位旅人來過（每個瀏覽器／帳號算一位）、累計疊了幾顆石頭，以及今天的人數 */
const todayPublic = () => {
  const d = today();
  return { visitors: d.vids.length || d.visits, stones: d.stones, wishes: d.wishes, allVisitors: Object.keys(players).length, allStones: totals.stones };
};

shared.notes = asArray(savedNotes).slice(-ARCHIVE_MAX);
shared.wishes = asArray(savedWishes).slice(-ARCHIVE_MAX);
shared.board = asArray(savedBoard).slice(0, 15);
/** 🏆 湖畔排行：歷史前 15 名（不會每天清掉） */
const BOARD_MAX = 15;
// 12/5 施工區 8：舊的排行榜、魚王紀錄、標本櫃只存了名字 → 啟動時用「名字只對到一個人」的補上 vid，之後改名就會跟著變
setTimeout(() => {
  const byName = new Map();
  for (const [vid, w] of Object.entries(players)) {
    const n = w?.nm || w?.look?.name;
    if (!n) continue;
    byName.set(n, byName.has(n) ? null : vid); // 同名的不猜
  }
  let n = 0;
  const fill = (x, key) => {
    if (!x || x.v || !x[key]) return;
    const v = byName.get(x[key]);
    if (v) (x.v = v), n++;
  };
  for (const r of shared.board) fill(r, 'name');
  for (const r of Object.values(totals.frec ?? {})) fill(r, 'n');
  for (const r of Object.values(museum)) fill(r, 'n');
  for (const r of tree) fill(r, 'n'); // 心願樹裝飾
  for (const c of shared.cairns) for (const r of c) fill(r, 'n'); // 石塔的石頭
  for (const h of Object.values(homes)) for (const r of h?.visits ?? []) fill(r, 'n'); // 誰來過
  if (n) console.log(`[改名同步] 舊紀錄補上 ${n} 筆 vid`);
}, 0);
const boardAll = () => shared.board.map((r) => (r.v ? { ...r, name: liveName(r.v, r.name) } : r)); // 12/5 施工區 8：改名後排行榜跟著變
{
  const saved = asArray(savedCairns);
  shared.cairns = Array.from({ length: CAIRN_COUNT }, (_, i) => (Array.isArray(saved[i]) ? saved[i].slice(0, CAIRN_MAX) : []));
}
// 石塔疊滿後：展示 12 小時（頂端發光），之後收進「石塔紀念冊」，原地重新開始一座
const CAIRN_SHOW_MS = (Number(process.env.CAIRN_SHOW_HOURS) || 12) * 3600 * 1000;
const cairnLog = {
  done: Array.from({ length: CAIRN_COUNT }, (_, i) => savedCairnLog?.done?.[i] ?? null), // 每座塔疊滿的時間
  archive: Array.isArray(savedCairnLog?.archive) ? savedCairnLog.archive.slice(-50) : [],
};
// 之前就已經疊滿、還沒記錄時間的：從現在開始展示
shared.cairns.forEach((c, i) => {
  if (c.length >= CAIRN_MAX && !cairnLog.done[i]) cairnLog.done[i] = Date.now();
});
const publicCairnLog = () => ({ done: cairnLog.done, showMs: CAIRN_SHOW_MS, archive: cairnLog.archive.slice(-30) });

// ---------- 🔥 營火月票＋綠界自動開通 ----------
/** 訂單：{ 訂單編號: { vid, name, amt, at, status: 'new' | 'paid', paidAt, pay } } */
const orders = asObject(savedOrders);
const passActive = (w, now = Date.now()) => (w?.pass?.until ?? 0) > now;
/** 🎨 月票調色釣竿的顏色（玩家傳來的檢查一下）；別人畫釣竿用的皮膚 id */
const paintOf = (cols) => (Array.isArray(cols) && cols.length === 2 && cols.every((n) => okColor(Number(n))) ? cols.map(Number) : [...PAINT_DEFAULT]);
// 🎄 作者 11/29：聖誕釣竿改成「外觀」：rodX 開著就看起來是拐杖糖，加成照舊是 wal.rod 那支
const rodXOn = (w) => !!w?.rodX && !!w?.rods?.includes(XEV_ROD);
const rdOf = (w) => (rodXOn(w) ? XEV_ROD : isPaintRod(w?.rod) ? paintSkin(paintColsOf(w, w.rod), w.rod) : w?.rod ?? '');
/** 現在的月票等級（PASS_TIERS 的一項）；沒有月票＝null。以前買的月票沒有 tier，當作小營火 */
const passTier = (w) => (passActive(w) ? PASS_TIERS[w.pass.tier] ?? PASS_TIERS.ember : null);
/**
 * 🪄 12/5 施工區 14：作者帳號（/admin 標的 wal.author，或營地的作者 vid）
 *   買月票限定商品不用開月票（月票門檻當作最高級）；一般玩家照原本規則
 */
const isAuthorW = (w, vid) => !!w?.author || isAuthorVid(vid);
const buyRank = (w, vid) => (isAuthorW(w, vid) ? 9 : passTier(w)?.rank ?? 0);
/** 🪄 作者帳號松果不到 10,000 就補滿（登入時、每次扣松果後） */
const AUTHOR_PC_FLOOR = 10000;
function authorTopUp(w, vid) {
  if (!w || !isAuthorW(w, vid) || (w.pc ?? 0) >= AUTHOR_PC_FLOOR) return false;
  w.pc = AUTHOR_PC_FLOOR;
  return true;
}
/**
 * 🪄 作者帳號先試穿還沒開賣的造型：登入時直接放進衣櫃（一般玩家照原本：日期到才看得到、買得到）
 *   12/11 作者「新假髮時間到再打開，但我作者能先拿到」→ 下個月的假髮
 *   12/24 作者「時間沒到不打開，我能有的先穿看看」→ 所有還沒開賣的造型（商店的、月票的、假髮），顏色全部都有；藏起來（hold）、下架的不給
 */
function authorEarlyWigs(w, vid) {
  if (!w || !isAuthorW(w, vid)) return false;
  const day = dayKey();
  w.outfits ??= [];
  let got = false;
  for (const o of OUTFITS) {
    if (!['fish', 'pass', 'sponsor'].includes(o.src) || o.hold || o.gone || w.outfits.includes(o.id) || w.toss?.[o.id]) continue; // toss：作者自己從衣櫃拿掉的，不要又跑回來
    if (!(o.from > day) && !(/^\d{4}-\d{2}$/.test(o.month ?? '') && o.month > day.slice(0, 7))) continue;
    w.outfits.push(o.id);
    if (o.src === 'fish' && o.colors) w.oc = { ...(w.oc ?? {}), [o.id]: o.colors.map((_, i) => i) }; // 一色一買的：每一色都先給
    got = true;
  }
  return got;
}
/** 小營火升級星空的差價：(150−60)×剩下天數÷30，四捨五入，最少 NT$10 */
const upLeftDays = (w, now = Date.now()) => Math.ceil(Math.max(0, (w?.pass?.until ?? 0) - now) / 86400000);
const upgradePrice = (w, now = Date.now()) => Math.max(10, Math.round(((PASS_TIERS.star.price - PASS_TIERS.ember.price) * upLeftDays(w, now)) / 30));
/**
 * 💡 12/13 作者：升級原本固定補 100 🌰＋免費家具名額 1→2，快到期才升級（最低 NT$10）太划算
 *   → 補的松果照剩下天數算（最少 10）；剩 UP_FREE_DAYS 天以上才多一件免費月票家具（不到的這段星空只有 1 件，下次照常買就恢復）
 */
const UP_FREE_DAYS = 15;
const upgradeGain = (w, now = Date.now()) => Math.max(10, Math.round(((PASS_TIERS.star.first - PASS_TIERS.ember.first) * Math.min(30, upLeftDays(w, now))) / 30));
/** 🎁 星空月票：每 30 天可以免費挑 1 件月票家具（第一次買星空就能拿；拿了之後 30 天再給一次） */
const FREE_FURN_MS = 30 * 86400000;
/** 🎁 每 30 天免費挑幾件月票家具（作者 11/29：小營火也有 1 件、星空改 2 件——沒空上線的人一買就拿得到東西） */
const FREE_QUOTA = { ember: 1, star: 2 };
/** 最近 30 天用掉的免費名額（舊存檔只有 freeAt＝一次） */
const freeUsed = (w, now = Date.now()) => (w?.pass?.freeLog ?? (w?.pass?.freeAt ? [w.pass.freeAt] : [])).filter((x) => x + FREE_FURN_MS > now);
const freeLeft = (w, now = Date.now()) => { const tier = passTier(w); return tier ? Math.max(0, (FREE_QUOTA[tier.id] ?? 0) - (tier.id === 'star' && w.pass?.upNoFree ? 1 : 0) - freeUsed(w, now).length) : 0; };
/** 下一個名額什麼時候回來（還有名額＝0） */
const freeFurnAt = (w, now = Date.now()) => (freeLeft(w, now) > 0 ? 0 : Math.min(...freeUsed(w, now).map((x) => x + FREE_FURN_MS), Infinity) || 0);
const freeFurnOk = (w, now = Date.now()) => freeLeft(w, now) > 0;
const passView = (w) => {
  const tier = passTier(w);
  return { until: w?.pass?.until ?? 0, active: !!tier, tier: tier?.id ?? null, today: w?.pd === dayKey(), upgrade: tier?.id === 'ember' ? upgradePrice(w) : null, upGain: tier?.id === 'ember' ? upgradeGain(w) : null, upFree: tier?.id === 'ember' ? upLeftDays(w) >= UP_FREE_DAYS : null, freeOk: freeFurnOk(w), freeNext: freeFurnAt(w), freeLeft: freeLeft(w), freeQuota: tier ? FREE_QUOTA[tier.id] ?? 0 : 0 };
};
/** 綠界設定：Render 的環境變數；沒設定時用綠界公開的測試帳號（不會真的扣錢） */
const ECPAY = {
  prod: process.env.ECPAY_MODE === 'prod',
  id: process.env.ECPAY_MERCHANT_ID || '3002607',
  key: process.env.ECPAY_HASH_KEY || 'pwFHCqoQZGmho4w6',
  iv: process.env.ECPAY_HASH_IV || 'EkRm7iFT261dpevs',
};
/** 月票要不要給玩家看到、能不能買：Render 的環境變數 PASS_ON 設成 1 才開（綠界審核通過前先關著） */
const PASS_ON = process.env.PASS_ON === '1';
const ECPAY_URL = ECPAY.prod ? 'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5' : 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5';
/** 綠界的檢查碼（CheckMacValue，SHA256）：參數依名稱排序、前後加 HashKey／HashIV、照 .NET 的規則網址編碼後轉小寫 */
function ecpayMac(params) {
  const keys = Object.keys(params)
    .filter((k) => k !== 'CheckMacValue')
    .sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0));
  const raw = `HashKey=${ECPAY.key}&${keys.map((k) => `${k}=${params[k]}`).join('&')}&HashIV=${ECPAY.iv}`;
  const enc = encodeURIComponent(raw)
    .toLowerCase()
    .replace(/%20/g, '+')
    .replace(/%2d/g, '-')
    .replace(/%5f/g, '_')
    .replace(/%2e/g, '.')
    .replace(/%21/g, '!')
    .replace(/%2a/g, '*')
    .replace(/%28/g, '(')
    .replace(/%29/g, ')')
    .replace(/~/g, '%7e')
    .replace(/'/g, '%27');
  return crypto.createHash('sha256').update(enc).digest('hex').toUpperCase();
}
const taipeiTime = (d = new Date()) => {
  const p = Object.fromEntries(
    tzFmt('en-GB', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}/${p.month}/${p.day} ${p.hour}:${p.minute}:${p.second}`;
};
/** 付款成功：開通（或延長）30 天，先送一份松果、送月票限定花色 */
/** ☕ 贊助付款成功：送這個月的假髮（付款那個月，台北時間） */
function activateSponsor(vid, order) {
  const w = players[vid];
  if (!w) return;
  w.spons = (w.spons ?? 0) + (order?.amt ?? 0);
  const month = dayKey(new Date(order.paidAt ?? Date.now())).slice(0, 7); // 付款那個月（台北時間）
  const tier = sponsorTier(month, order.amt);
  const box = SPONSOR_BOX[month];
  // 🎁 12 月起：依金額送禮盒家具（放進背包）。100 元要二選一：order.pick＝'big' 拿大件，否則拿假髮
  const wantWig = tier.wig || (tier.pick && order.pick !== 'big');
  const wantBig = !!box && (tier.big || (tier.pick && order.pick === 'big'));
  // 送他選的那一款（要是付款那個月的）；沒選或對不上就送那個月的第一款
  const list = sponsorOutfits(month);
  // 選的那款已經有了（同一個月再贊助一次）→ 改送另一款；兩款都有了就不重複給
  const owned = w.outfits ?? [];
  const picked = list.find((o) => o.id === order.wig) ?? list[0];
  const wig = wantWig ? (picked && !owned.includes(picked.id) ? picked : list.find((o) => !owned.includes(o.id)) ?? null) : null;
  const furn = [];
  if (box) {
    if (tier.small >= 3) furn.push(...box.small);
    else if (tier.small) furn.push(box.small.includes(order.small) ? order.small : box.small[0]);
    if (wantBig) furn.push(box.big);
    const h = (homes[vid] ??= newHome());
    for (const id of furn) h.inv[id] = (h.inv[id] ?? 0) + 1;
    if (furn.length) saveJson('homes.json', homes);
  }
  saveJson('players.json', players);
  const got = wig ? grantOutfit(vid, wig.id, 'sponsor') : null;
  if (order) order.gave = { wig: got ? wig.id : null, furn }; // 退款時照這個收回
  for (const s of io.sockets.sockets.values()) if (s.data.vid === vid) s.emit('sponsored', { amt: order.amt, wig: wig?.id ?? null, got: !!got, furn });
  console.log(`[贊助] ${order.name} NT$${order.amt}${wig ? ` → ${wig.zh}` : ''}${furn.length ? ` ＋ ${furn.map((id) => CATALOG_BY_ID[id]?.zh ?? id).join('、')}` : ''}`);
}
/**
 * 💸 退款後收回（11/11）：作者在綠界退款後，到 /admin 輸入訂單編號，把這筆送的東西收回
 *   月票：扣回天數（升級的改回小營火）、扣回先送的松果（已經花掉就扣到 0）；支持營地：收回這筆送的假髮
 */
function refundOrder(no) {
  const o = orders[no];
  if (!o) return { ok: false, reason: '找不到這個訂單編號' };
  if (o.status === 'refunded') return { ok: false, reason: '這筆已經收回過了' };
  if (o.status !== 'paid') return { ok: false, reason: '這筆沒有付款成功，不用收回' };
  const w = players[o.vid];
  if (!w) return { ok: false, reason: '找不到這位玩家的存檔' };
  const g = o.gave ?? {};
  let what = '';
  if (o.kind === 'sponsor') {
    const wig = g.wig ?? null;
    if (wig && w.outfits?.includes(wig)) {
      w.outfits = w.outfits.filter((x) => x !== wig);
      for (const [slot, id] of Object.entries(w.wear ?? {})) if (id === wig) delete w.wear[slot];
      syncRack(o.vid);
      what = `收回假髮 ${OUTFIT_BY_ID[wig]?.zh ?? wig}`;
    } else what = '（這筆沒有送假髮）';
    // 🎁 禮盒家具：背包裡還沒擺的先收；擺出來了就從家裡拿掉
    const h = homes[o.vid];
    const took = [];
    for (const id of g.furn ?? []) {
      if (!h?.inv[id]) continue;
      if (available(h, id, 0) <= 0) {
        const i = h.items.findIndex((x) => x.i === id);
        if (i >= 0) h.items.splice(i, 1);
      }
      h.inv[id] -= 1;
      if (h.inv[id] <= 0) delete h.inv[id];
      took.push(CATALOG_BY_ID[id]?.zh ?? id);
    }
    if (took.length) {
      what += `、收回家具 ${took.join('、')}`;
      saveJson('homes.json', homes);
    }
    w.spons = Math.max(0, (w.spons ?? 0) - o.amt);
  } else {
    w.pass ??= {};
    const plan = PASS_PLANS[o.plan];
    const tier = PASS_TIERS[o.tier] ?? PASS_TIERS.ember;
    const up = g.up ?? !!o.upgrade;
    if (up) {
      if (w.pass.tier === 'star') w.pass.tier = 'ember';
      what = '星空改回小營火';
    } else {
      const ms = g.ms ?? (plan?.days ?? tier.days) * 86400000;
      w.pass.until = Math.max(Date.now(), (w.pass.until ?? 0) - ms);
      what = `月票扣回 ${Math.round(ms / 86400000)} 天`;
    }
    const pc = g.pc ?? (up ? PASS_TIERS.star.first - PASS_TIERS.ember.first : plan?.first ?? tier.first);
    const took = Math.min(w.pc, pc);
    w.pc -= took;
    what += `、松果 -${took}${took < pc ? `（他只剩 ${took} 顆，不足的不扣）` : ''}`;
  }
  o.status = 'refunded';
  o.refundAt = Date.now();
  saveJson('orders.json', orders);
  saveJson('players.json', players);
  for (const s of io.sockets.sockets.values()) {
    if (s.data.vid !== o.vid) continue;
    s.emit('wallet', { pc: w.pc, delta: 0, reason: 'refund' });
    if (o.kind !== 'sponsor') s.emit('pass', passView(w));
  }
  console.log(`[退款] ${o.name} ${no}：${what}`);
  return { ok: true, what, name: nameOfVid(o.vid), amt: o.amt, usd: o.usd };
}
/**
 * 💝 付款成功 → 送東西（共用：以後接國外付款平台，付款成功也呼叫這一段）
 *   order.kind：'pass' 月票、'sponsor' 支持營地（假髮）
 */
function fulfillOrder(order) {
  if (!order || order.done) return false;
  order.done = Date.now();
  saveJson('orders.json', orders);
  if (order.kind === 'sponsor') activateSponsor(order.vid, order);
  else activatePass(order.vid, order);
  return true;
}
/**
 * 🔥 月票每天的松果：上次領的那天（wal.pd）之後到今天，月票有效的每一天都算一份（最多 90 天）
 *   回傳 { gain, days, tier } 或 null（沒有要領的）
 */
function passCatchUp(w, today) {
  if (!w?.pass?.until) return null;
  const tier = PASS_TIERS[w.pass.tier] ?? PASS_TIERS.ember;
  const last = dayKey(new Date(w.pass.until - 1)); // 月票的最後一天
  const end = today < last ? today : last;
  if (!w.pd || w.pd >= end) return w.pd || !passActive(w) ? null : { gain: tier.daily, days: 1, tier: tier.id };
  const ms = (k) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  const days = Math.min(90, Math.round((ms(end) - ms(w.pd)) / 86400000));
  return days > 0 ? { gain: tier.daily * days, days, tier: tier.id } : null;
}
function activatePass(vid, order) {
  const w = players[vid];
  if (!w) return false;
  const now = Date.now();
  const tier = PASS_TIERS[order?.tier] ?? PASS_TIERS.ember;
  const cur = passTier(w);
  w.pass ??= {};
  let gain;
  let lateUpMs = 0;
  if (order?.upgrade && cur?.id === 'ember') {
    // ⬆️ 小營火升級星空：剩下的天數不變，改成星空的待遇；買的當天的松果補差額
    gain = upgradeGain(w, now); // 💡 照剩下天數算
    if (upLeftDays(w, now) < UP_FREE_DAYS) w.pass.upNoFree = true; // 💡 剩不到 15 天：不多給免費月票家具
    w.pass.tier = 'star';
  } else if (order?.upgrade) {
    // 🔒 12/13 月票檢查：升級訂單用 ATM／超商拖到小營火過期才付 → 以前會被當成「星空 1 個月」（付 10 元拿 30 天）
    //   → 只給下單那時候剩的天數（從現在起算），松果照天數
    const days = Math.max(1, order.upDays ?? Math.round((order.amt * 30) / (PASS_TIERS.star.price - PASS_TIERS.ember.price)));
    lateUpMs = days * 86400000;
    w.pass.until = Math.max(now, w.pass.until ?? 0) + lateUpMs;
    w.pass.tier = 'star';
    if (days < UP_FREE_DAYS) w.pass.upNoFree = true;
    gain = Math.max(10, Math.round(((PASS_TIERS.star.first - PASS_TIERS.ember.first) * Math.min(30, days)) / 30));
  } else {
    // 1 個月／3 個月：天數疊加在剩下的天數上（舊訂單沒有 plan，照月票本身的 30 天）
    const plan = PASS_PLANS[order?.plan];
    let base = Math.max(now, w.pass.until ?? 0);
    // 🔒 12/13 月票檢查：小營火還沒到期就買星空 → 以前剩下的小營火天數直接變星空（小營火 3 個月＋星空 1 個月＝120 天星空）
    //   → 剩下的小營火照價值換成星空天數（60:150，1 天小營火＝0.4 天星空）
    if (cur?.id === 'ember' && tier.id === 'star') base = now + Math.round(((base - now) * PASS_TIERS.ember.price) / PASS_TIERS.star.price);
    w.pass.until = base + (plan?.days ?? tier.days) * 86400000;
    delete w.pass.upNoFree; // 正常買 1／3 個月：免費家具名額恢復
    // 兩種混著買：用比較好的那一種
    w.pass.tier = cur && cur.rank > tier.rank ? cur.id : tier.id;
    gain = plan?.first ?? tier.first;
  }
  if (!order?.gift) { w.pass.bought = (w.pass.bought ?? 0) + 1; delete w.pass.gift; } // 🎫 後台送的不算「買過」；自己真的買了就不再標「後台送的」
  if (order) order.gave = { pc: gain, ms: order.upgrade ? lateUpMs : (PASS_PLANS[order.plan]?.days ?? tier.days) * 86400000, up: !!(order.upgrade && cur?.id === 'ember') }; // 退款時照這個收回
  w.pd = dayKey(); // 今天已經用「先送的松果」領過了，今天不再加每日的份
  earnLog(order?.gift ? 'passGift' : 'pass', gain, vid); // 🌰 12/18 松果來源
  w.pc += gain;
  w.tot += gain;
  saveJson('players.json', players);
  grantGift(vid, tier.style);
  for (const s of io.sockets.sockets.values()) {
    if (s.data.vid !== vid) continue;
    s.emit('wallet', { pc: w.pc, delta: gain, reason: 'pass' });
    s.emit('pass', { ...passView(w), gain, order: order?.no });
    s.data.onPass?.();
  }
  console.log(`[月票] ${order?.gift ? '🎁 後台送 ' : ''}${order?.name ?? vid} ${order?.upgrade ? '升級星空' : PASS_PLANS[order?.plan]?.item ?? tier.zh}，到 ${new Date(w.pass.until).toISOString()}`);
  return true;
}

// ---------- HTTP ----------
const app = express();
// 🤝 12/22 推版交棒：舊機器這一邊（io、存檔函式在後面才建立，用的時候再拿）
const handover = createHandover({
  get io() {
    return io;
  },
  storage,
  announce: () => io.emit('announce', { tpl: 'restart', text: '', at: Date.now() }),
  saveAll: () => saveEverything(),
  onRevive: () => {
    pHash.clear(); // 停手期間的變動當作都還沒存
    saveJson('homes.json', homes);
    saveJson('totals.json', totals);
    saveJson('stats.json', stats);
    savePlayersTick(true);
  },
});
app.use((req, res, next) => handover.middleware(req, res, next));
// 🔎 12/15 記憶體偵查：每 5 分鐘數一次「打開網頁、API、新連線、開帳篷房、翻譯」各幾次，印在 [記憶體] 那行後面，對照哪一項會讓記憶體漲
const diag5 = { page: 0, api: 0, conn: 0, poll: 0, home: 0 };
console.log(`[記憶體] 主機 CPU ${os.cpus().length} 顆、MALLOC_CONF=${process.env.MALLOC_CONF ?? '（無）'}`); // 🔎 12/17 確認 jemalloc 分區設定
const MEM_ALLOC = (() => {
  try {
    return fs.readFileSync('/proc/self/maps', 'utf8').includes('jemalloc') ? 'jemalloc' : '系統預設';
  } catch {
    return '不明';
  }
})();
let diagTr = { call: 0, fail: 0 };
const recentReq = []; // 🔎 12/16 記憶體突增偵查：最近的網址
app.use((req, res, next) => {
  recentReq.push({ t: Date.now(), p: req.path.slice(0, 40) });
  if (recentReq.length > 40) recentReq.shift();
  if (req.path === '/' || req.path === '/index.html') diag5.page++;
  else if (req.path.startsWith('/api') || req.path.startsWith('/stats') || req.path.startsWith('/admin')) diag5.api++;
  next();
});
// 省流量（11/07）：網頁、程式、資料先壓縮再送（遊戲主程式 1.4 MB → 約 0.55 MB）
app.use(compression());
/** 伺服器這次醒來的時間：Render 免費方案沒人叫醒會睡著，醒來就重新算（看定時叫醒有沒有效） */
const BOOT_AT = Date.now();
const awakeText = () => {
  const m = Math.floor((Date.now() - BOOT_AT) / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  return `${d ? `${d} 天 ` : ''}${h} 小時 ${m % 60} 分`;
};
const distDir = path.resolve(__dirname, '../dist');
/** 目前網頁的版本（打包後 JS 檔名裡的雜湊）：玩家的畫面版本不一樣，就提醒他重新整理 */
let webVersion = null;
try {
  webVersion = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8').match(/assets\/index-([\w-]+)\.js/)?.[1] ?? null;
} catch {
  /* 開發模式沒有 dist */
}
if (fs.existsSync(distDir)) {
  // 首頁：把分享預覽圖換成完整網址（Threads、LINE、FB 的預覽卡片需要）
  const indexFile = path.join(distDir, 'index.html');
  app.get(['/', '/index.html'], (req, res) => {
    const proto = req.headers['x-forwarded-proto']?.split(',')[0] || req.protocol;
    const origin = `${proto}://${req.headers.host}`;
    const html = fs.readFileSync(indexFile, 'utf8').replace('content="og.png"', `content="${origin}/og.png"`);
    // 首頁不快取（改版後馬上拿到新版），但壓縮後再送
    res.set('Cache-Control', 'no-cache');
    res.type('html');
    if (/\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
      res.set({ 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
      return res.send(zlib.gzipSync(html));
    }
    res.send(html);
  });

  // 🚀 手機進場加速：遊戲程式（JS、CSS）先壓縮好（1.2MB → 約 0.28MB），
  // 檔名有版本雜湊，所以讓瀏覽器快取一年，第二次進來幾乎不用再下載
  const assetsDir = path.join(distDir, 'assets');
  /** /檔名 → { type, gz, br }（br 在背景壓縮，好了才有） */
  const packed = new Map();
  for (const f of fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : []) {
    if (!/\.(js|css|svg|json)$/.test(f)) continue;
    const buf = fs.readFileSync(path.join(assetsDir, f));
    const entry = { type: path.extname(f), gz: zlib.gzipSync(buf, { level: 9 }), br: null };
    packed.set(`/${f}`, entry);
    zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }, (err, out) => {
      if (!err) entry.br = out;
    });
  }
  app.use('/assets', (req, res, next) => {
    const p = packed.get(req.path);
    if (!p) return next();
    const ae = req.headers['accept-encoding'] ?? '';
    const enc = p.br && /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null;
    if (!enc) return next();
    res.set({ 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Encoding': enc, Vary: 'Accept-Encoding' });
    res.type(p.type);
    res.send(enc === 'br' ? p.br : p.gz);
  });
  app.use('/assets', express.static(assetsDir, { immutable: true, maxAge: '1y' }));
  // 📲 手機桌面捷徑的名字跟著玩家的語言（11/09）：遊戲會帶 ?lang=；沒帶就看瀏覽器語言
  app.get('/manifest.webmanifest', (req, res, next) => {
    let base;
    try {
      base = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
    } catch {
      return next();
    }
    const al = String(req.headers['accept-language'] ?? '').toLowerCase();
    const q = String(req.query.lang ?? '');
    const lg = ['zh-Hant', 'en', 'ja', 'ko'].includes(q) ? q : al.startsWith('zh') ? 'zh-Hant' : al.startsWith('ja') ? 'ja' : al.startsWith('ko') ? 'ko' : al ? 'en' : 'zh-Hant';
    const L = {
      en: ['Misty Forest Campground', 'Misty Camp', 'Too tired to go out tonight? Come sit by the fire for a while.'],
      ja: ['霧の森キャンプ場', '霧の森キャンプ', '出かける元気がない夜は、焚き火のそばでひと休み。'],
      ko: ['안개 숲 캠핑장', '안개 숲 캠핑', '나가기 힘든 밤엔 모닥불 옆에 잠깐 앉아요.'],
    }[lg];
    if (L) Object.assign(base, { name: L[0], short_name: L[1], description: L[2], lang: lg });
    res.set('Cache-Control', 'no-cache');
    res.type('application/manifest+json').send(JSON.stringify(base));
  });
  app.use(express.static(distDir));
}

// ---------- 贊助名單（server/data/sponsors.json） ----------
// 格式：[{ id, name, date, reward: 'flower' | 'clover', code?（選填兌換碼） }]
// 檔案改了會自動重新讀取，不用重開伺服器。
const SPONSORS_FILE = path.resolve(__dirname, 'data/sponsors.json');
let sponsors = [];
function loadSponsors() {
  try {
    const list = JSON.parse(fs.readFileSync(SPONSORS_FILE, 'utf8'));
    sponsors = Array.isArray(list) ? list.filter((s) => s && typeof s.name === 'string') : [];
    console.log(`[親友小花] 讀到 ${sponsors.length} 位（作者手動加的小黃花、四葉草，不是付款贊助）`);
  } catch (err) {
    console.warn('[親友小花] 讀取 sponsors.json 失敗：', err.message);
  }
}
loadSponsors();
fs.watchFile(SPONSORS_FILE, { interval: 3000 }, loadSponsors);

const REWARD_CODE = { flower: 1, clover: 2 };
const normName = (s) => String(s ?? '').trim().toLowerCase();

/** 比對暱稱（＋兌換碼）：有設兌換碼的贊助者，兩個都要對才算 */
function findReward(name, code) {
  const s = sponsors.find((x) => normName(x.name) === normName(name) && (!x.code || String(x.code) === String(code ?? '').trim()));
  return s ? REWARD_CODE[s.reward] ?? 1 : 0;
}

// 給木牌名冊用：只公開名字、日期、回饋（不含兌換碼）
app.get('/api/sponsors', (_req, res) => {
  res.json(sponsors.map((s) => ({ name: s.name, date: s.date ?? '', reward: s.reward ?? 'flower' })));
});

app.get('/api/notes', (_req, res) => res.json(liveNotes(recent(shared.notes, MAX_NOTES))));

// 🔗 11/17 從別的網站（嵌入）換到完整版：把這台的進度暫存一下，新分頁用一次性代碼接回來
//   代碼 10 分鐘內有效、用一次就刪；只放在記憶體，不寫進存檔
const xfers = new Map();
const XFER_TTL = 10 * 60000;
app.post('/api/xfer', express.json({ limit: '80kb' }), (req, res) => {
  const now = Date.now();
  for (const [k, v] of xfers) if (v.exp < now) xfers.delete(k);
  if (xfers.size > 500) return res.status(429).json({ ok: false });
  const src = req.body?.data;
  if (!src || typeof src !== 'object' || Array.isArray(src)) return res.status(400).json({ ok: false });
  const data = {};
  let size = 0;
  for (const [k, v] of Object.entries(src).slice(0, 60)) {
    if (!/^cozy[\w-]{0,40}$/.test(k) || typeof v !== 'string') continue;
    size += k.length + v.length;
    if (size > 70000) break;
    data[k] = v;
  }
  if (!data['cozy-campfire-vid']) return res.status(400).json({ ok: false });
  const tok = crypto.randomBytes(12).toString('base64url');
  xfers.set(tok, { data, exp: now + XFER_TTL });
  res.json({ ok: true, tok });
});
app.get('/api/xfer/:tok', (req, res) => {
  const x = xfers.get(String(req.params.tok));
  xfers.delete(String(req.params.tok));
  if (!x || x.exp < Date.now()) return res.status(404).json({ ok: false });
  res.set('Cache-Control', 'no-store').json({ ok: true, data: x.data });
});
app.get('/api/channels', (_req, res) => {
  res.set('Access-Control-Allow-Origin', '*'); // 上架其他平台的版本從別的網址來問
  tidyChannels();
  res.json(channelList());
});
// 統計頁：/stats（有設環境變數 STATS_KEY 的話，要用 /stats?key=密碼 才看得到）
/** 🟢 現在在線的人（/stats、/admin 打開那一刻即時算，不另外存）；link(hid, name) 決定名字怎麼顯示 */
/** 🌏 IP → 國家（只在記憶體裡、不存 IP；VPN 會顯示 VPN 的國家）（作者 11/16） */
const REGION_ZH = new Intl.DisplayNames(['zh-TW'], { type: 'region' });
function countryOf(ip) {
  try {
    const cc = geoip.lookup(String(ip || '').replace(/^::ffff:/, ''))?.country;
    return cc || '';
  } catch {
    return '';
  }
}
function flagOf(cc) {
  if (!/^[A-Z]{2}$/.test(cc)) return '';
  let name = cc;
  try {
    name = REGION_ZH.of(cc) ?? cc;
  } catch {
    /* 舊版 Node */
  }
  return `<span title="${cc}">${String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))} ${escH(name)}</span>`;
}
function onlineList(link) {
  const onRows = [];
  const ccOf = new Map();
  for (const so of io.sockets.sockets.values()) if (so.data.vid && so.data.cc) ccOf.set(so.data.vid, so.data.cc);
  // 🔗 同網路（作者 11/16：想知道說不認識的玩家是不是同一個網路）：同一個網路有 2 個以上不同玩家，標 A、B、C⋯
  const netVids = new Map();
  for (const so of io.sockets.sockets.values()) {
    if (!so.data.vid || !so.data.netKey) continue;
    if (!netVids.has(so.data.netKey)) netVids.set(so.data.netKey, new Set());
    netVids.get(so.data.netKey).add(so.data.vid);
  }
  const netTag = new Map();
  let netN = 0;
  for (const vids of netVids.values()) {
    if (vids.size < 2) continue;
    const tag = String.fromCharCode(65 + (netN++ % 26));
    for (const v of vids) netTag.set(v, tag);
  }
  const placeOf = (rid) => {
    const z = campZoneOf(rid);
    const base = baseRoom(rid);
    return base === 'campground' ? `帳篷營地 ${zoneName(z)} 區` : ROOM_DEFS[base]?.label ?? base;
  };
  const addOn = (p, where, ch) => {
    const w = players[p.vid];
    const h = homes[p.vid];
    const pt = passTier(w);
    onRows.push({ ch, row: `<tr><td>${link(homeId(p.vid), p.name)}${ccOf.get(p.vid) ? ` <small>${flagOf(ccOf.get(p.vid))}</small>` : ''}${netTag.get(p.vid) ? ` <small style="color:#ffb347">🔗 同網路 ${netTag.get(p.vid)}</small>` : ''}<br><small>${escH(homeId(p.vid))}</small></td><td>${escH(where)}</td><td>${ch}</td><td>${w?.fd ? `${Number(w.fd.slice(5, 7))}/${Number(w.fd.slice(8, 10))}<br><small>（第 ${Math.max(0, Math.round((Date.parse(`${dayKey()}T00:00:00Z`) - Date.parse(`${w.fd}T00:00:00Z`)) / 86400000)) + 1} 天）</small>` : w ? '更早' : '-'}</td><td>${h?.tent ? (h.plot ? plotLabel(h.plot) : '有') : '-'}</td><td>${pt ? `${pt.icon} ${pt.zh}${w.pass?.gift ? '<br><small>🎁 後台送的</small>' : ''}` : ''}${isAuthorVid(p.vid) ? ' ⭐ 作者' : ''}</td><td>${w ? (w.pc ?? 0).toLocaleString() : '-'}</td></tr>` }); // 🌰 作者 11/29：新角色不在固定玩家表，在線這裡也看得到松果
  };
  for (const c of channels.values()) for (const [rid, r] of c.rooms) for (const pl of r.players.values()) addOn(pl, placeOf(rid), c.ch);
  for (const [owner, r] of homeRooms) for (const pl of r.players.values()) addOn(pl, owner === pl.vid ? '🏠 自己的帳篷' : `🏠 ${String(homes[owner]?.name ?? '別人')}的帳篷`, pl.ch ?? '-');
  onRows.sort((x, y) => String(x.ch).localeCompare(String(y.ch)));
  return onRows;
}

app.get(['/stats', '/api/stats'], (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).send('需要密碼：/stats?key=…');
  const days = Object.keys(stats).sort().reverse().slice(0, 30);
  const rows = days.map((k) => {
    const d = stats[k];
    const avg = d.sessions ? Math.round(d.totalSec / d.sessions) : 0;
    const pct = (n) => (d.sessions ? `${Math.round((n / d.sessions) * 100)}%` : '-');
    const nbPct = (n) => (d.nb ? `${Math.round(((n ?? 0) / d.nb) * 100)}%` : '-');
    return { day: k, visits: d.visits, visitors: d.vids.length, mobile: d.visits ? `${Math.round((d.touch / d.visits) * 100)}%` : '-', avg: `${Math.floor(avg / 60)}分${avg % 60}秒`, s30: pct(d.stay[0]), s120: pct(d.stay[1]), s600: pct(d.stay[2]), s600p: pct(d.stay[3]), nb: d.nb ?? '-', nb30: nbPct(d.nb30), nbDid: nbPct(d.nbDid), ritual: d.ritual, quests: d.ritual + Object.values(d.quests ?? {}).reduce((a, b) => a + b, 0), hangs: d.hangs ?? 0, stones: d.stones, wishes: d.wishes, notes: d.notes, fish: d.fish, chats: d.chats, hits: d.hits ?? '-', preLeave: d.hits ? `${Math.max(0, Math.round(((d.hits - (d.loaded ?? 0)) / d.hits) * 100))}%` : '-', shares: d.shares ?? 0, invNew: d.invNew ?? 0, dates: d.dates ?? 0, gathers: d.gathers ?? 0, treasures: d.treasures ?? 0, trash: d.trash ?? 0, recycled: d.recycled ?? 0, donates: d.donates ?? 0, crafts: d.crafts ?? 0, cooks: d.cooks ?? 0, harvests: d.harvests ?? 0, waters: d.waters ?? 0, chals: d.chals ?? 0 };
  });
  if (req.path.startsWith('/api')) return res.json(rows);
  const head = ['日期', '打開網頁', '載入完成前就離開', '進來次數', '不重複旅人', '手機比例', '平均停留', '30秒內離開', '30秒～2分', '2～10分', '10分以上', '新旅人', '新旅人30秒內離開', '新旅人完成任務', '分享', '邀請來的新旅人', '營火之約', '採集', '營火寶藏', '撿垃圾', '回收', '捐標本', '手作', '料理', '收成', '幫澆水', '今日挑戰完成', '疊過石頭的人', '完成任務', '掛裝飾', '石頭', '繪馬', '留言', '釣魚', '聊天'];
  const keys = ['day', 'hits', 'preLeave', 'visits', 'visitors', 'mobile', 'avg', 's30', 's120', 's600', 's600p', 'nb', 'nb30', 'nbDid', 'shares', 'invNew', 'dates', 'gathers', 'treasures', 'trash', 'recycled', 'donates', 'crafts', 'cooks', 'harvests', 'waters', 'chals', 'ritual', 'quests', 'hangs', 'stones', 'wishes', 'notes', 'fish', 'chats'];
  // 來源統計：最近 7 天每個來源的人數、30 秒內離開、平均停留、隔天回來的比例
  const srcDays = days.slice(0, 7);
  const srcRows = SOURCES.map((so) => {
    const a = { id: so.id, zh: so.zh, hits: 0, loaded: 0, v: 0, n: 0, ss: 0, s30: 0, sec: 0, d1: 0, nOld: 0, lang: {} };
    srcDays.forEach((k, idx) => {
      const e = stats[k]?.src?.[so.id];
      for (const [lg, n] of Object.entries(stats[k]?.langSrc?.[so.id] ?? {})) a.lang[lg] = (a.lang[lg] ?? 0) + n;
      a.hits += stats[k]?.hitSrc?.[so.id] ?? 0;
      a.loaded += stats[k]?.loadSrc?.[so.id] ?? 0;
      if (!e) return;
      a.v += e.v ?? 0;
      a.n += e.n ?? 0;
      a.ss += e.ss ?? 0;
      a.s30 += e.s30 ?? 0;
      a.sec += e.sec ?? 0;
      // 隔天回來：今天還沒過完，不算今天的
      if (idx > 0) {
        a.d1 += e.d1 ?? 0;
        a.nOld += e.n ?? 0;
      }
    });
    return a;
  }).filter((a) => a.v || a.hits);
  const p100 = (x, y) => (y ? `${Math.round((x / y) * 100)}%` : '-');
  // 👥 固定玩家：最近 7 天來了幾天（用每天的不重複旅人清單算，作者自己的裝置本來就不算）
  const allDays = Object.keys(stats).sort().reverse();
  const dayCount = (from, to) => {
    const m = new Map();
    for (const k of allDays.slice(from, to)) for (const v of stats[k]?.vids ?? []) m.set(v, (m.get(v) ?? 0) + 1);
    return m;
  };
  const notAuthor = (m) => { for (const v of [...m.keys()]) if (statsSkip(v)) m.delete(v); return m; }; // 作者自己的帳號、自己人（貓鈴鐺）不算（作者 11/23、11/25）
  const wk = notAuthor(dayCount(0, 7));
  const prev = notAuthor(dayCount(7, 14));
  const bucket = (m) => {
    const c = { one: 0, two: 0, reg: 0, fan: 0 };
    for (const n of m.values()) {
      if (n >= 5) c.fan++;
      if (n >= 3) c.reg++;
      else if (n === 2) c.two++;
      else c.one++;
    }
    return c;
  };
  const bw = bucket(wk);
  const bp = bucket(prev);
  const trend = (a, b) => (a > b ? ` <small style="color:#9fe39f">↑${a - b}</small>` : a < b ? ` <small style="color:#ff9f8a">↓${b - a}</small>` : '');
  // 🌰 每個人：現在有幾顆、這 7 天拿了幾顆、花了幾顆（用 7 天前那天的存量紀錄算；紀錄不到 7 天就用最早那天）
  const pcDays = allDays.filter((k) => stats[k]?.pcs);
  const pcBase = (v) => {
    for (const k of pcDays.slice(0, 8).reverse()) if (stats[k].pcs[v]) return stats[k].pcs[v];
    return null;
  };
  const pcRow = (v) => {
    const w = players[v];
    if (!w) return { now: '-', earn: '-', spend: '-' };
    const b = pcBase(v);
    if (!b) return { now: w.pc ?? 0, earn: '-', spend: '-' };
    const earn = Math.max(0, (w.tot ?? 0) - b[1]);
    return { now: w.pc ?? 0, earn, spend: Math.max(0, earn - ((w.pc ?? 0) - b[0])) };
  };
  const regs = [...wk.entries()]
    .filter(([, n]) => n >= 3)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 40)
    .map(([v, n]) => {
      const h = homes[v];
      const nm = String(h?.name ?? '').replace(/[<>&]/g, '') || '（沒帳篷）';
      const pc = pcRow(v);
      return `<tr><td>${nm}</td><td>${n} 天</td><td>${players[v]?.streak ?? '-'} 天</td><td>${h?.tent ? (h.plot ? `${zoneName(h.plot.z)} 區 ${h.plot.n} 號` : '有') : '-'}</td><td>${prev.get(v) ?? 0} 天</td><td>${pc.now}</td><td>${pc.earn}</td><td>${pc.spend}</td></tr>`;
    })
    .join('');
  const iaSum = {};
  for (const k of allDays.slice(0, 7)) for (const [ia, n] of Object.entries(stats[k]?.inapp ?? {})) iaSum[ia] = (iaSum[ia] ?? 0) + n;
  const iaNames = { line: 'LINE', ig: 'Instagram', fb: 'Facebook', threads: 'Threads', wechat: '微信', iframe: '嵌在別的網站' };
  const iaLine = Object.keys(iaSum).length
    ? Object.entries(iaSum).sort((a, b) => b[1] - a[1]).map(([ia, n]) => `${iaNames[ia] ?? ia} ${n} 次`).join('・')
    : '還沒有（11/08 之後才開始統計）';
  const onNow = onlineList((hid, name) => escH(name));
  // 🔗 作者 11/29「有玩家一直開分身，每隻都買帳篷」：同一個網路、都有帳篷的帳號列在一起（網路比對用雜湊，不留 IP；家人、同學也會同一個網路，請自己判斷）
  const netGroups = new Map();
  const liveNet = new Map();
  for (const so of io.sockets.sockets.values()) if (so.data.vid && so.data.netKey) liveNet.set(so.data.vid, so.data.netKey);
  for (const [v, h] of Object.entries(homes)) {
    if (!h?.tent || statsSkip(v)) continue;
    const nk = liveNet.get(v) ?? players[v]?.nk;
    if (!nk) continue;
    if (!netGroups.has(nk)) netGroups.set(nk, []);
    netGroups.get(nk).push(v);
  }
  const fmtDay = (k) => (k ? `${Number(k.slice(5, 7))}/${Number(k.slice(8, 10))}` : '-');
  let gN = 0;
  const netRows = [...netGroups.values()]
    .filter((vs) => vs.length >= 2)
    .sort((a, b) => b.length - a.length)
    .slice(0, 30)
    .map((vs) => {
      const tag = String.fromCharCode(65 + (gN++ % 26));
      return vs
        .sort((a, b) => (players[b]?.pc ?? 0) - (players[a]?.pc ?? 0))
        .map((v, i) => {
          const w = players[v];
          const h = homes[v];
          const pt = passTier(w);
          const on = liveNet.has(v);
          return `<tr${i === 0 ? ' style="border-top:2px solid #ffb347"' : ''}><td>${i === 0 ? `<b style="color:#ffb347">🔗 ${tag}（${vs.length} 頂）</b>` : ''}</td><td>${escH(String(h?.name ?? '').replace(/[<>&]/g, '') || '-')}<br><small>${escH(homeId(v))}</small></td><td>${h.plot ? plotLabel(h.plot) : '-'}</td><td>${wk.get(v) ?? 0} 天</td><td>${fmtDay(w?.fd)}</td><td>${on ? '🟢 在線' : fmtDay(w?.last)}</td><td>${(w?.pc ?? 0).toLocaleString()}</td><td>${pt ? `${pt.icon} ${pt.zh}${w.pass?.gift ? '<br><small>🎁 後台送的</small>' : ''}` : ''}</td></tr>`;
        })
        .join('');
    })
    .join('');
  const netTable = `<h3>🔗 同網路的帳篷</h3><p class="hint">同一個網路、而且都有帳篷的帳號列在一起（依松果多到少）。家人、同學、學校、公司也會是同一個網路，請看「這週來幾天、什麼時候上線、松果」自己判斷是不是分身。11/29 起進來過的才記得到網路。</p><div class="wrap"><table><tr><th>組</th><th>門牌名字／編號</th><th>營位</th><th>這週來了</th><th>第一次來</th><th>最後上線</th><th>🌰 現在有</th><th>月票</th></tr>${netRows || '<tr><td colspan="8">目前沒有（同一個網路只有一頂帳篷）</td></tr>'}</table></div>`;
  const regTable = `<h3>👥 固定玩家（最近 7 天，不算作者）</h3>
<p>📲 從手機桌面圖示打開的次數（最近 7 天）：${allDays.slice(0, 7).reduce((n, k) => n + (stats[k]?.pwa ?? 0), 0)} 次<br>📱 從 App 內建瀏覽器或嵌入網頁進來的次數：${iaLine}<br><small>這些人常常存不了進度，下次進來會被當成新的人（「只來 1 天」會偏多）。遊戲會跳提示請他們用瀏覽器打開。</small></p>
<p>來 3 天以上（固定玩家）<b>${bw.reg}</b> 人${trend(bw.reg, bp.reg)}・其中 5 天以上（常客）<b>${bw.fan}</b> 人${trend(bw.fan, bp.fan)}・來 2 天 ${bw.two} 人・只來 1 天 ${bw.one} 人<br><small>箭頭是跟再前一週比。名字是帳篷門牌上的名字；沒買帳篷的顯示「（沒帳篷）」。</small></p>
<div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start"><div class="wrap"><table><tr><th>名字</th><th>這週來了</th><th>連續天數</th><th>營位</th><th>上週來了</th><th>🌰 現在有</th><th>這 7 天拿到</th><th>這 7 天花掉</th></tr>${regs || '<tr><td colspan="8">這週還沒有來 3 天以上的玩家</td></tr>'}</table></div>
<div class="wrap"><b style="color:#9fe39f">🟢 現在在線（${onNow.length} 人）</b><small>　打開這頁那一刻，重新整理才更新</small><table><tr><th>名字</th><th>在哪裡</th><th>分流</th><th>第一次來</th><th>營位</th><th>月票</th><th>🌰</th></tr>${onNow.map((r) => r.row).join('') || '<tr><td colspan="6">現在沒有人在線上</td></tr>'}</table></div></div>`;
  // 🌰 松果存量：常客（這週來 3 天以上）平均手上有幾顆，每天一行，看是不是一直在漲
  const regVids = [...wk.entries()].filter(([, n]) => n >= 3).map(([v]) => v); // wk 已經拿掉作者
  const pcStat = (pcs) => {
    const xs = regVids.map((v) => pcs?.[v]?.[0]).filter((x) => typeof x === 'number').sort((a, b) => a - b);
    if (!xs.length) return null;
    return { n: xs.length, avg: Math.round(xs.reduce((a, x) => a + x, 0) / xs.length), mid: xs[Math.floor(xs.length / 2)], max: xs[xs.length - 1] };
  };
  const pcNow = pcStat(Object.fromEntries(regVids.map((v) => [v, [players[v]?.pc ?? 0]])));
  const pcRows = pcDays.slice(0, 14).map((k) => {
    const r = pcStat(stats[k].pcs);
    return r ? `<tr><td>${k}</td><td>${r.avg}</td><td>${r.mid}</td><td>${r.max}</td><td>${r.n}</td></tr>` : '';
  }).join('');
  const pcTable = `<h3>🌰 松果存量（這週的固定玩家，不算作者）</h3>
<p>現在：平均 <b>${pcNow?.avg ?? '-'}</b> 顆・一半的人有 ${pcNow?.mid ?? '-'} 顆以下・最多 ${pcNow?.max ?? '-'} 顆<br><small>每天第一次記一筆（那天一開始手上有幾顆）。平均一直往上漲＝大家松果花不完，可以考慮加新的東西讓大家花；每個人「這 7 天拿到／花掉」在上面固定玩家表的最右邊。11/23 之後才開始記。</small></p>
<div class="wrap"><table><tr><th>日期</th><th>平均</th><th>一半的人在這以下</th><th>最多</th><th>算了幾人</th></tr>${pcRows || '<tr><td colspan="5">明天開始會有資料</td></tr>'}</table></div>`;
  // 🌰 12/18 作者：松果從哪裡來（最近 7 天，每個來源每天發了幾顆）
  const EARN_ZH = { fish: '🎣 釣魚', gather: '🍄 採集', harvest: '🥕 菜園收成', cook: '🍲 煮料理', sit: '😴 掛機', merchant: '🐻 熊老闆', quest: '📒 任務', daily: '🌅 每日登入', pass: '🎫 買月票先送', passDaily: '🎫 月票每天', passGift: '🎁 後台送月票', redpackGot: '🧧 搶別人撒的（換手）', cny: '🧧 新春紅包', market: '🛍️ 市集賣東西（換手）', x2: '🔥 營火時間加倍', dex: '📖 圖鑑第一次', trash: '♻️ 垃圾', recycle: '♻️ 回收家具', treasure: '✨ 營火寶藏', mini: '🎯 小活動', legend: '🌟 傳說', hunt: '🌰 找金松果', duck: '🦆 小鴨', donate: '🏛️ 標本櫃', telescope: '🔭 望遠鏡', skip: '🪨 打水漂', kid: '🌱 新手', staff: '🛠️ 後台補償', xev: '🎄 聖誕活動', contest: '🏆 釣魚、划船比賽', maze: '🧭 迷宮寶箱', coop: '🐉 幫忙拉河神', board: '🎲 桌遊贏家', aqua: '🦐 釣蝦、章魚、水中生物', dine: '🍽️ 客人吃我家的料理', trophyDup: '🏆 獎盃重複換松果', dailyDup: '👕 每日造型重複換松果', fishCap: '🎣 釣滿之後每條 1 顆', weeklyPc: '👕 每週造型重複換松果', friend: '👫 邀請朋友' }; // 12/29 補中文
  const earnDays = days.slice(0, 7).filter((k) => stats[k]?.earn);
  const earnKeys = [...new Set(earnDays.flatMap((k) => Object.keys(stats[k].earn)))].sort((a, b) => earnDays.reduce((s2, k) => s2 + (stats[k].earn[b] ?? 0), 0) - earnDays.reduce((s2, k) => s2 + (stats[k].earn[a] ?? 0), 0));
  const earnTable = `<h3>🌰 松果從哪裡來（最近 7 天，不算作者、親友團）</h3><p class="hint">每個來源每天總共發了幾顆，多的排上面。「🧧 搶別人撒的」只是換手，不是新發的；「🔥 營火時間加倍」是加倍多出來的那一半。12/18 推上去之後才開始記。</p><div class="wrap"><table><tr><th>來源</th>${earnDays.map((k) => `<th>${k.slice(5)}</th>`).join('')}<th>7 天合計</th></tr>${earnKeys.map((r) => `<tr><td>${escH(EARN_ZH[r] ?? r)}</td>${earnDays.map((k) => `<td>${(stats[k].earn[r] ?? 0).toLocaleString()}</td>`).join('')}<td><b>${earnDays.reduce((s2, k) => s2 + (stats[k].earn[r] ?? 0), 0).toLocaleString()}</b></td></tr>`).join('') || `<tr><td colspan="${earnDays.length + 2}">明天開始會有資料</td></tr>`}</table></div>`;
  // 🌱 新手小任務每一步＋👤 新帳號（作者 11/12）
  const acctDay = {};
  for (const a of Object.values(accounts)) if (a.at) acctDay[dayKey(new Date(a.at))] = (acctDay[dayKey(new Date(a.at))] ?? 0) + 1;
  const KID_COLS = [['start', '看到第 1 步'], ['k_sit', '①坐下'], ['k_roast', '②烤棉花糖'], ['k_fish', '③釣魚'], ['done', '🎉 做完'], ['k_shop', '🛒 打開小舖'], ['k_fire', '（舊）走到營火'], ['k_wood', '（舊）丟木頭']];
  const kidRows = allDays.slice(0, 7).map((k) => {
    const kd = stats[k]?.kid ?? {};
    const base = kd.start || 0;
    const cell = (id) => (kd[id] ? `${kd[id]}${base && id !== 'start' ? `<small>（${Math.round((kd[id] / base) * 100)}%）</small>` : ''}` : '-');
    return `<tr><td>${k}</td>${KID_COLS.map(([id]) => `<td>${cell(id)}</td>`).join('')}<td>${acctDay[k] ?? 0}</td></tr>`;
  }).join('');
  const kidTable = `<h3>🌱 新手小任務：每一步走到幾個人（最近 7 天）</h3>
<p><small>第一次來的新朋友，每一步做完算一次（括號是從「看到第 1 步」走到這裡的比例）。哪一步掉最多，就是新朋友卡住的地方。12/31 寫好的新版只有 3 步（以前 6 步），步驟少了「做完」本來就會變高，要一起看「隔天回來」。11/12 之後才開始記。</small><br>👤 帳號總數 <b>${Object.keys(accounts).length}</b> 個（最右邊一欄是那天新辦的帳號）</p>
<div class="wrap"><table><tr><th>日期</th>${KID_COLS.map(([, n]) => `<th>${n}</th>`).join('')}<th>👤 新帳號</th></tr>${kidRows}</table></div>`;
  // 🎫 營火月票的收入：這個月（台北時間）付款成功的訂單
  // 📅 作者 12/1「12 月份看不到 11 月份，要留」：可以切換看以前的月份（?m=2026-11），下面列每個月的總數
  const curMonth = dayKey().slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(String(req.query.m ?? '')) ? String(req.query.m) : curMonth;
  const mLink = (m) => `/stats?${req.query.key ? `key=${encodeURIComponent(req.query.key)}&` : ''}m=${m}#pass`;
  const byMonth = {};
  for (const o of Object.values(orders)) {
    if (o.status !== 'paid' || o.sim || o.self) continue;
    const m = dayKey(new Date(o.paidAt)).slice(0, 7);
    (byMonth[m] ??= { n: 0, amt: 0, usd: 0 }).n++;
    byMonth[m].amt += o.amt;
    byMonth[m].usd += o.usd ?? 0;
  }
  byMonth[curMonth] ??= { n: 0, amt: 0, usd: 0 };
  const usdZh = (n) => (n > 0 ? `＋US$ ${Math.round(n * 100) / 100}` : ''); // 🌏 美金分開寫，不換算
  const monthNav = `<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${Object.keys(byMonth)
    .sort()
    .reverse()
    .map((m) => `<a href="${mLink(m)}" style="padding:6px 10px;border-radius:999px;text-decoration:none;color:#f5e6d3;background:${m === month ? '#a0522d' : '#2a211c'}">${m.replace('-', '/')}${m === curMonth ? '（這個月）' : ''}・${byMonth[m].n} 筆・NT$ ${byMonth[m].amt.toLocaleString()}${usdZh(byMonth[m].usd)}</a>`)
    .join('')}</div>`;
  const paidAll = Object.entries(orders).filter(([, o]) => o.status === 'paid' && !o.sim && dayKey(new Date(o.paidAt)).startsWith(month));
  // 🏷️ 自己人（作者 11/15：作者測試、家人買的）不算收入；作者裝置買的自動標，其他的在 /admin 標
  const paid = paidAll.filter(([, o]) => !o.self);
  const selfPaid = paidAll.filter(([, o]) => o.self);
  const revenue = paid.reduce((a, [, o]) => a + o.amt, 0);
  const sumOf = (f) => paid.filter(([, o]) => f(o)).reduce((a, [, o]) => a + o.amt, 0);
  const planOf = (o) => PASS_PLANS[o.plan]?.months ?? 1;
  const nt = (f) => `NT$ ${sumOf(f).toLocaleString()}`;
  // 🌏 國外玩家想買：這個月按了幾次購買（按了「我有台灣的卡，繼續」幾次）
  const fx = Object.entries(stats).filter(([k]) => k.startsWith(month)).reduce((a, [, d]) => [a[0] + (d.foreign ?? 0), a[1] + (d.foreignGo ?? 0)], [0, 0]);
  const split = `🔥 小營火 1 個月 ${nt((o) => o.kind !== 'sponsor' && o.tier !== 'star' && !o.upgrade && planOf(o) === 1)}・3 個月 ${nt((o) => o.kind !== 'sponsor' && o.tier !== 'star' && !o.upgrade && planOf(o) === 3)}・✨ 星空 1 個月 ${nt((o) => o.kind !== 'sponsor' && o.tier === 'star' && !o.upgrade && planOf(o) === 1)}・3 個月 ${nt((o) => o.kind !== 'sponsor' && o.tier === 'star' && !o.upgrade && planOf(o) === 3)}・⬆️ 升級 ${nt((o) => o.upgrade)}・🎁 支持營地 ${nt((o) => o.kind === 'sponsor')}・🌏 國外玩家想買 ${fx[0]} 次（繼續付款 ${fx[1]} 次）`;
  const passTable = `<h3 id="pass">🎫 月票＋☕ 贊助（${month}）</h3>${monthNav}<p class="me">${ECPAY.prod ? '綠界正式模式' : '⚠️ 綠界測試模式（不會真的收錢）'}・${month === curMonth ? '這個月' : `${month.replace('-', '/')} 整個月`}玩家買了 ${paid.length} 筆、收入 <b>NT$ ${revenue.toLocaleString()}${usdZh(paid.reduce((a, [, o]) => a + (o.usd ?? 0), 0))}</b>（${split}）${selfPaid.length ? `・🏷️ 自己人 ${selfPaid.length} 筆 NT$ ${selfPaid.reduce((a, [, o]) => a + o.amt, 0).toLocaleString()}（不算）` : ''}（個人網路銷售服務類大約每月 4 萬元以下，可以先不用辦稅籍，以國稅局最新規定為準）</p>${
    paidAll.length
      ? `<div class="wrap"><table><tr><th>付款時間</th><th>名字</th><th>項目</th><th>金額</th><th>付款方式</th><th>訂單編號</th></tr>${paidAll
          .sort((a, b) => b[1].paidAt - a[1].paidAt)
          .slice(0, 50)
          .map(([no, o]) => `<tr><td>${new Date(o.paidAt).toLocaleString('zh-TW', { timeZone: STATS_TZ, hour12: false })}</td><td>${(() => { const now = nameOfVid(o.vid); const was = String(o.name ?? ''); return `${escH(now)}${was && was !== now ? `<br><small style="opacity:.65">付款時叫：${escH(was)}</small>` : ''}<br><small style="opacity:.55">${escH(homeId(o.vid))}</small>`; })()}</td><td>${o.kind === 'sponsor' ? '🎁 支持營地' : o.upgrade ? '⬆️ 升級星空' : `${o.tier === 'star' ? '✨ 星空月票' : '🔥 小營火月票'} ${planOf(o)} 個月`}</td><td>${o.usd ? `US$ ${o.usd}` : o.amt}${o.self ? '<br><small>🏷️ 自己人</small>' : ''}</td><td>${escH(o.pay ?? '')}${o.note ? `<br><small>📝 ${escH(o.note)}</small>` : ''}</td><td>${no}</td></tr>`)
          .join('')}</table></div>`
      : ''
  }`;
  // ✨ 小精靈（11/11）：誰在養、養到哪裡（親密度 60 變小精靈、400 長大）
  const KIND_ZH = { light: '✨ 小光點', drop: '💧 水滴', flame: '🔥 火苗', leaf: '🍃 葉子', cloud: '☁️ 雲朵', star: '⭐ 星星', mush: '🍄 蘑菇' };
  const owners = Object.entries(players).flatMap(([v, w]) => {
    if (statsSkip(v)) return []; // 作者自己的、自己人（貓鈴鐺）不算（作者 11/23、11/25）
    const all = [w.spirit, ...(w.spiritBox ?? [])].filter((x) => x && (x.own || x.xp > 0));
    return all.length ? [{ v, w, sp: all[0], n: all.length }] : [];
  });
  const stCount = [0, 0, 0];
  for (const o of owners) stCount[spiritStage(o.sp.xp)]++;
  const spDays = days.slice(0, 7);
  const sumDay = (f) => spDays.reduce((a, k) => a + (stats[k]?.[f] ?? 0), 0);
  const spRows = owners
    .sort((a, b) => b.sp.xp - a.sp.xp)
    .slice(0, 40)
    .map(({ v, w, sp, n }) => {
      const st = spiritStage(sp.xp);
      const kind = st ? (sp.t ?? 'leaf') : 'light';
      const nm = escH(String(homes[v]?.name || w.nm || '').slice(0, 20)) || '（沒名字）';
      return `<tr><td>${nm}</td><td>${escH(String(sp.nm ?? ''))}</td><td>${KIND_ZH[kind] ?? kind}</td><td>${['光點', '小精靈', '長大'][st]}</td><td>${Math.floor(sp.xp)}</td><td>${n}</td></tr>`;
    })
    .join('');
  // 🐟 作者 11/30「後台要知道稀有魚、圖鑑是不是都被收集完了，以免他們釣魚玩膩」
  const dexTable = (() => {
    const fishers = Object.keys(players).filter((v) => !isAuthorVid(v) && Object.keys(dexView(players[v])).length);
    const regSet = new Set(regVids);
    const cnt = (v) => Object.keys(dexView(players[v])).filter((k) => isDexFish(FISH[k])).length;
    const nm = (v) => String(homes[v]?.name ?? players[v]?.nm ?? '').replace(/[<>&]/g, '') || '（沒帳篷）';
    const done = fishers.filter((v) => cnt(v) >= DEX_TOTAL);
    const regF = fishers.filter((v) => regSet.has(v));
    const bucket = (list) => {
      const b = [0, 0, 0, 0, 0];
      for (const v of list) {
        const r = cnt(v) / DEX_TOTAL;
        b[r >= 1 ? 4 : r >= 0.75 ? 3 : r >= 0.5 ? 2 : r >= 0.25 ? 1 : 0]++;
      }
      return b;
    };
    const ba = bucket(fishers), br = bucket(regF);
    const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '-');
    // 每一種魚：多少人釣到過（固定玩家／全部）
    const rows = FISH.map((f, i) => ({ f, i }))
      .filter(({ f }) => !f.junk)
      .sort((a, b) => (b.f.legend ? 9 : b.f.rarity) - (a.f.legend ? 9 : a.f.rarity) || a.i - b.i)
      .map(({ f, i }) => {
        const all = fishers.filter((v) => dexView(players[v])[i]).length;
        const reg = regF.filter((v) => dexView(players[v])[i]).length;
        const sh = fishers.filter((v) => players[v]?.shiny?.[i]).length;
        const tag = f.legend ? '👑 魚王' : isLimitedFish(f) ? '🗓️ 限定' : '';
        const warn = regF.length && reg / regF.length >= 0.8 ? ' style="color:#ffb86b"' : '';
        return `<tr><td>${String(f.name ?? f.zh ?? i).replace(/[<>&]/g, '')}</td><td>${f.legend ? '👑' : '★'.repeat(f.rarity)}</td><td>${tag}</td><td${warn}>${reg}／${regF.length}（${pct(reg, regF.length)}）</td><td>${all}／${fishers.length}（${pct(all, fishers.length)}）</td><td>${sh}</td></tr>`;
      })
      .join('');
    // 快收集完的固定玩家：還差哪幾條
    const near = regF
      .map((v) => ({ v, n: cnt(v) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 15)
      .map(({ v, n }) => {
        const dx = dexView(players[v]);
        const miss = FISH.map((f, i) => (isDexFish(f) && !dx[i] ? String(f.name ?? i).replace(/[<>&]/g, '') : null)).filter(Boolean);
        return `<tr><td>${nm(v)}</td><td>${n}／${DEX_TOTAL}</td><td>${n >= DEX_TOTAL ? '🎉 收集完了' : miss.slice(0, 8).join('、') + (miss.length > 8 ? `⋯（共 ${miss.length} 條）` : '')}</td></tr>`;
      })
      .join('');
    return `<h3>🐟 魚圖鑑收集進度（不算作者）</h3>
<p class="me">釣過魚的人 <b>${fishers.length}</b>・<b>圖鑑收集完 ${done.length} 人</b>（其中固定玩家 ${done.filter((v) => regSet.has(v)).length} 人）・圖鑑一共 ${DEX_TOTAL} 種（不含限定魚、垃圾）<br>
收集到幾成（全部／這週固定玩家）：不到 1/4 ${ba[0]}／${br[0]}・1/4～1/2 ${ba[1]}／${br[1]}・1/2～3/4 ${ba[2]}／${br[2]}・3/4 以上 ${ba[3]}／${br[3]}・<b>全部 ${ba[4]}／${br[4]}</b><br>
<small>怎麼看：固定玩家裡「收集完」和「3/4 以上」的人變多，就是快沒有新魚可以追了，可以考慮加新魚、限定魚或新的釣魚目標。下面表格橘色＝八成以上的固定玩家都釣到過（已經不稀奇了）。</small></p>
<div style="display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start"><div class="wrap" style="max-height:420px;overflow:auto"><table><tr><th>魚</th><th>稀有度</th><th></th><th>固定玩家釣到過</th><th>全部玩家釣到過</th><th>✨ 異色</th></tr>${rows}</table></div>
${(() => {
  // 🌠 12/7 作者：後台寫 2 人釣到過流星劍魚王，作者想確認是誰 → 列出來（日期是「最大那條」哪天釣的；只釣過一次的就是第一次釣到那天）
  const mf = FISH.findIndex((f) => f.legend && f.when === 'event' && f.where === 'lake');
  const who = Object.entries(players).filter(([, w]) => w?.dex && mf in w.dex).map(([v, w]) => `${nm(v)}（${w.dexAt?.[mf] ?? '日期不明'}、${w.dex[mf]} cm）`);
  return `<p class="me">🌠 <b>釣到過流星劍魚王的人</b>：${who.join('、') || '還沒有'}</p>`;
})()}<div class="wrap" style="max-height:420px;overflow:auto"><b>📖 快收集完的固定玩家（前 15 名）</b><table><tr><th>名字</th><th>收集</th><th>還差哪些</th></tr>${near || '<tr><td colspan="3">這週還沒有固定玩家</td></tr>'}</table></div></div>`;
  })();
  const spiritTable = `<h3>✨ 小精靈</h3><p class="me">養小精靈的玩家 <b>${owners.length}</b> 人・還是光點 ${stCount[0]}・<b>變成小精靈（親密度 60 以上）${stCount[1] + stCount[2]}</b>・長大（400 以上）${stCount[2]}<br>最近 7 天：買第一顆蛋 ${sumDay('spiritFirst')} 次・買孵蛋器 ${sumDay('spiritEgg')} 次・孵出來 ${sumDay('spiritHatch')} 隻・變成小精靈 ${sumDay('spirit1')} 次・長大 ${sumDay('spirit2')} 次・換樣子 ${sumDay('spiritForm')} 次</p>
<div class="wrap"><table><tr><th>玩家</th><th>小精靈名字</th><th>種類</th><th>階段</th><th>親密度</th><th>養了幾隻</th></tr>${spRows || '<tr><td colspan="6">還沒有人養</td></tr>'}</table></div>`;
  // 「其他網站」是哪些網站（最近 7 天，打開網頁的次數）
  const LANG_ZH = { zh: '中文', en: '英文', ja: '日文', ko: '韓文', th: '泰文', vi: '越南文', id: '印尼文', ms: '馬來文', fr: '法文', de: '德文', es: '西班牙文', pt: '葡萄牙文', ru: '俄文', '?': '不知道' };
  const otherAll = {};
  for (const k of srcDays) for (const [h, n] of Object.entries(stats[k]?.otherRef ?? {})) otherAll[h] = (otherAll[h] ?? 0) + n;
  const otherList = Object.entries(otherAll).sort((x, y) => y[1] - x[1]).slice(0, 20);
  const otherTable = otherList.length ? `<p class="me">🌐 「其他網站」細分（最近 7 天）：${otherList.map(([h, n]) => `${h.replace(/[<>&]/g, '')} ${n}`).join('・')}</p>` : '';
  const srcTable = `<h3>📍 來源（最近 7 天）</h3><div class="wrap"><table><tr><th>來源</th><th>打開網頁</th><th>載入完成前就離開</th><th>進來次數</th><th>新旅人</th><th>30秒內離開</th><th>平均停留</th><th>隔天又回來</th><th>語言（打開網頁）</th></tr>${
    srcRows
      .sort((x, y) => y.v - x.v)
      .map((a) => {
        const avg = a.ss ? Math.round(a.sec / a.ss) : 0;
        return `<tr><td>${a.zh}</td><td>${a.hits || '-'}</td><td>${a.hits ? p100(Math.max(0, a.hits - a.loaded), a.hits) : '-'}</td><td>${a.v}</td><td>${a.n}</td><td>${p100(a.s30, a.ss)}</td><td>${Math.floor(avg / 60)}分${avg % 60}秒</td><td>${p100(a.d1, a.nOld)}</td><td style="text-align:left">${Object.entries(a.lang).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([lg, n]) => `${LANG_ZH[lg] ?? lg} ${n}`).join('・') || '-'}</td></tr>`;
      })
      .join('') || '<tr><td colspan="9">還沒有資料（這版上線後才開始記）</td></tr>'
  }</table></div>${otherTable}<p>「打開網頁」是網頁一打開就記一次（還沒載入遊戲）；「載入完成前就離開」＝打開網頁但沒等到遊戲畫面就走了，如果很高，代表 30 秒流失是卡在載入。「隔天又回來」＝第一次來的人，隔天又進來的比例（今天的還沒算）。來源是看玩家從哪個網站點過來；Threads、IG 的 App 常常不告訴網站從哪裡來，會算進「直接進來」，貼連結時可以在網址後面加 <code>?src=threads</code>。</p>`;
  const online = [...channels.values()].reduce((n, c) => n + chCount(c), 0);
  res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>營地統計</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px}h3{color:#ffb46b;margin-top:28px}code{background:#2a211c;padding:1px 5px;border-radius:4px}table{border-collapse:collapse;font-size:13px}th,td{padding:6px 9px;border-bottom:1px solid #3a2e27;text-align:right;white-space:nowrap}th{color:#ffb46b;position:sticky;top:0;background:#1d1714}td:first-child,th:first-child{text-align:left}.wrap{overflow-x:auto}p{opacity:.75;font-size:13px}.me{opacity:1;padding:8px 12px;border-radius:10px;background:#2a211c;display:inline-block}.me button{margin-left:6px;padding:4px 10px;border:none;border-radius:999px;background:#f08a3c;color:#2a1608;font-weight:700;cursor:pointer}.me small{opacity:.7}</style></head>
<body>${staffNav(req, 'stats')}<h2>🔥 營地統計</h2>
<p class="me">這台裝置：<b id="me-st"></b> <button id="me-btn" type="button"></button><br><small>自己測試用的手機、平板、電腦，各打開這頁按一次，你自己進出就不會被算進「進來次數、停留時間、新旅人」。（只影響之後，之前的數字改不了）</small></p>
<script>
(function () {
  var K = 'cozy-campfire-staff';
  var st = document.getElementById('me-st'), btn = document.getElementById('me-btn');
  function get() { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } }
  function draw() { var on = get(); st.textContent = on ? '🙈 不算進統計' : '👀 會算進統計'; btn.textContent = on ? '改回會算進統計' : '這台裝置不算進統計'; }
  btn.onclick = function () { try { if (get()) localStorage.removeItem(K); else localStorage.setItem(K, '1'); } catch (e) {} draw(); };
  draw();
})();
</script>
<p class="me">⭐ 作者專用：<button id="author-btn" type="button">這台裝置是作者</button> <span id="author-st">${campMeta.author ? '（已經設定過）' : ''}</span><br><small>用你平常玩的瀏覽器（有登入帳號的話登入著）打開這頁按一次。你的帳篷會搬到帳篷營地 A 區 1 號（你之後想搬走也可以，跟大家一樣）。</small></p>
<script>
(function () {
  var btn = document.getElementById('author-btn'), st = document.getElementById('author-st');
  btn.onclick = function () {
    var vid = ''; try { vid = localStorage.getItem('cozy-campfire-vid') || ''; } catch (e) {}
    if (!vid) { st.textContent = '這台裝置還沒玩過遊戲，先進遊戲一次再回來按'; return; }
    btn.disabled = true; st.textContent = '處理中⋯';
    fetch('/api/setAuthor' + location.search, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: vid }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { st.textContent = r.ok ? (r.tent ? (r.plot && r.plot.z === 0 && r.plot.n === 1 ? '✅ 設定好了：你的帳篷在 A 區 1 號' : '✅ 設定好了') : '✅ 設定好了：買帳篷後會在 A 區 1 號') : '❌ ' + (r.reason || '失敗'); btn.disabled = false; })
      .catch(function () { st.textContent = '❌ 連不到伺服器'; btn.disabled = false; });
  };
})();
</script>
<p class="me">🎁 作者專用：<button id="all-btn" type="button">這台裝置拿到全部造型</button> <span id="all-st"></span><br><small>用你平常玩的那個瀏覽器打開這頁再按（有登入帳號的話，就送到那個帳號）。會拿到全部造型（每日、每週、營火之約、淨灘、贊助假髮）和分享禮物家具。按完回遊戲重新整理就看得到。</small></p>
<script>
(function () {
  var btn = document.getElementById('all-btn'), st = document.getElementById('all-st');
  btn.onclick = function () {
    var vid = ''; try { vid = localStorage.getItem('cozy-campfire-vid') || ''; } catch (e) {}
    if (!vid) { st.textContent = '這台裝置還沒玩過遊戲，先進遊戲一次再回來按'; return; }
    btn.disabled = true; st.textContent = '處理中⋯';
    fetch('/api/allOutfits' + location.search, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vid: vid }) })
      .then(function (r) { return r.json(); })
      .then(function (r) { st.textContent = r.ok ? '✅ 新拿到 ' + r.outfits + ' 款造型、' + r.gifts + ' 件禮物家具（回遊戲重新整理）' : '❌ ' + (r.reason || '失敗'); btn.disabled = false; })
      .catch(function () { st.textContent = '❌ 連不到伺服器'; btn.disabled = false; });
  };
})();
</script><p>伺服器已經連續醒著 <b>${awakeText()}</b>（從 ${new Date(BOOT_AT).toLocaleString('zh-TW', { timeZone: STATS_TZ, hour12: false })} 起；正常只有重新部署時才會歸零，如果常常歸零，代表定時叫醒沒有生效、伺服器睡著過）</p><p>現在在線：${online} 人（名單在下面「👥 固定玩家」右邊）· 🌐 今天聊天翻譯：伺服器翻 ${translateStats().call} 句（${translateStats().chars} 字）、共用快取 ${translateStats().hit} 次${translateStats().quotaOut ? '、<b>今天伺服器額度用完了（改用玩家自己的瀏覽器翻）</b>' : ''} · 時區 ${STATS_TZ} · 只統計數字，不記錄個人資料。「30秒內離開」越低越好；「新旅人」是第一次來的人（從 11/3 開始統計）。</p>
<div class="wrap"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${keys.map((k) => `<td>${r[k]}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="${head.length}">還沒有資料</td></tr>'}</table></div>${regTable}${netTable}${pcTable}${earnTable}${dexTable}${kidTable}${srcTable}${passTable}${spiritTable}</body></html>`);
});

// 📍 網頁一打開就記一次（還沒載入遊戲）：算「載入完成前就離開」；遊戲畫出第一張畫面再記一次 loaded
// 瀏覽器的 sendBeacon 一律用 POST 送，所以 GET、POST 都要收（之前只收 GET，這兩欄一直是「-」）
app.all('/api/hit', (req, res) => {
  res.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.status(204).end();
  if (req.query.staff === '1') return;
  const d = today();
  const q = (k) => String(req.query[k] ?? '').slice(0, 80);
  const src = sourceFrom({ tag: q('src'), invite: q('w') === '1', host: q('h'), ref: q('r') });
  const field = req.query.loaded === '1' ? 'loadSrc' : 'hitSrc';
  d[field === 'loadSrc' ? 'loaded' : 'hits'] = (d[field === 'loadSrc' ? 'loaded' : 'hits'] ?? 0) + 1;
  d[field] ??= {};
  d[field][src] = (d[field][src] ?? 0) + 1;
  if (field === 'hitSrc') {
    // 📍 細分（11/11）：「其他網站」記真正的網域；每個來源記語言（只記網域和語言的前兩碼，不記個人資料）
    if (src === 'other') {
      const host = (q('r') || q('src') || '?').toLowerCase().replace(/[^a-z0-9.\-_]/g, '').slice(0, 50) || '?';
      d.otherRef ??= {};
      if (d.otherRef[host] != null || Object.keys(d.otherRef).length < 80) d.otherRef[host] = (d.otherRef[host] ?? 0) + 1;
    }
    const lg = q('l').toLowerCase().slice(0, 2).replace(/[^a-z]/g, '') || '?';
    d.langSrc ??= {};
    d.langSrc[src] ??= {};
    d.langSrc[src][lg] = (d.langSrc[src][lg] ?? 0) + 1;
  }
  saveJson('stats.json', stats);
});

// 🎁 作者專用：這台裝置（vid）拿到全部造型＋分享禮物家具（從 /stats 的按鈕呼叫，要 STATS_KEY）
// 不用名字判斷（別人改同名就能拿），只認 /stats 頁面送來的這台裝置代號
// ⭐ 作者專用：這台裝置（vid）是作者 → 帳篷固定在 A 區 1 號（從 /stats 的按鈕呼叫，要 STATS_KEY）
app.post('/api/setAuthor', express.json(), (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = String(req.body?.vid ?? '').slice(0, 24);
  if (!players[vid]) return res.json({ ok: false, reason: '找不到這台裝置的存檔，先進遊戲一次' });
  const old = campMeta.author;
  campMeta.author = vid;
  saveCamp();
  // 作者的帳篷搬到 A 區 1 號（那格空著才搬；之後作者想搬走也可以，跟大家一樣）
  if (homes[vid]?.tent && !takenPlots().has('0:1')) homes[vid].plot = { z: 0, n: 1 };
  saveJson('homes.json', homes);
  res.json({ ok: true, tent: !!homes[vid]?.tent, plot: homes[vid]?.plot ?? null });
});
app.post('/api/allOutfits', express.json(), (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = String(req.body?.vid ?? '').slice(0, 24);
  const w = players[vid];
  if (!w) return res.json({ ok: false, reason: '找不到這台裝置的存檔，先進遊戲一次' });
  w.outfits ??= [];
  let n = 0;
  for (const o of OUTFITS) {
    if (!o?.id || w.outfits.includes(o.id)) continue;
    w.outfits.push(o.id);
    n++;
  }
  syncRack(vid);
  saveJson('players.json', players);
  let g = 0;
  for (const id of ['postcard', ...REF_TIERS.map(([, gid]) => gid)]) if (grantGift(vid, id)) g++;
  for (const so of io.sockets.sockets.values()) if (so.data.vid === vid) so.emit('outfitGift', { id: null, why: 'all', outfits: w.outfits });
  console.log(`[作者] ${vid} 拿到全部造型：新增 ${n} 款、禮物 ${g} 件`);
  res.json({ ok: true, outfits: n, gifts: g });
});

// 🛠️ 營地管理：/admin（要 STATS_KEY）—— 查玩家（用玩家編號或帳號，不用暱稱）、發補償、看邀請紀錄
const keyOk = (req) => !process.env.STATS_KEY || req.query.key === process.env.STATS_KEY;
const escH = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 🧭 後台三頁（統計、管理、玩家建議）最上面共用的切換按鈕（作者 11/17） */
const staffNav = (req, at) => {
  const k = req.query.key ? `?key=${encodeURIComponent(req.query.key)}` : '';
  const b = (id, href, label) => `<a href="${href}${k}" style="display:inline-block;padding:6px 14px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:700;${id === at ? 'background:#ff9a4a;color:#2a1a10' : 'background:#2c231e;color:#f5e6d3;border:1px solid #4a3a30'}">${label}</a>`;
  return `<nav style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px">${b('stats', '/stats', '📊 玩家統計')}${b('trend', '/trend', '📈 玩家走勢')}${b('admin', '/admin', '🛠️ 營地管理')}${b('chat', '/admin/chat', '💬 跟玩家說話')}${b('titles', '/admin/titles', '🏅 自訂稱號')}${b('ideas', '/ideas', `💡 玩家建議（${ideas.length}）`)}</nav>`;
};
/** 玩家編號（例：RcdNgX-AF8qD）或帳號名稱 → vid */
function findVid(q) {
  q = String(q ?? '').trim();
  if (!q) return null;
  const a = accounts[q.toLowerCase()];
  if (a?.vid && players[a.vid]) return a.vid;
  const v = vidOfCode(q);
  return v && players[v] ? v : null;
}
/** 🔍 用暱稱找（作者 11/16：看到奇怪的人只知道名字）：完全一樣的優先，再來是包含；在線的排前面，最多 20 個 */
function findByName(q) {
  q = String(q ?? '').trim().toLowerCase();
  if (!q) return [];
  const on = new Set([...io.sockets.sockets.values()].map((s) => s.data.vid).filter(Boolean));
  const hit = [];
  const seen = new Set();
  // 在線上的人用他現在頭上的名字（有些人的名字還沒存進存檔）
  for (const c of channels.values()) {
    for (const r of c.rooms.values()) {
      for (const p of r.players.values()) {
        const n = String(p.name ?? '').toLowerCase();
        if (p.vid && players[p.vid] && !seen.has(p.vid) && (n === q || n.includes(q))) seen.add(p.vid), hit.push({ vid: p.vid, exact: n === q, on: true, nm: p.name });
      }
    }
  }
  for (const vid of Object.keys(players)) {
    if (seen.has(vid)) continue;
    const n = String(nameOfVid(vid)).toLowerCase();
    if (n === q || n.includes(q)) hit.push({ vid, exact: n === q, on: on.has(vid) });
    else if ((players[vid].nh ?? []).some((x) => String(x.from).toLowerCase().includes(q))) hit.push({ vid, exact: false, on: on.has(vid), old: true });
  }
  hit.sort((a, b) => b.on - a.on || b.exact - a.exact);
  return hit.slice(0, 20).map((h) => ({ hid: homeId(h.vid), name: (h.nm ?? nameOfVid(h.vid)) + (h.old ? '（以前用過這個名字）' : ''), on: h.on, first: players[h.vid]?.fd ?? '' }));
}
/**
 * 🐮 12/24 玩家說「都有留言卻沒拿到社牛」→ 後台查玩家看得到：算到幾天、今天幾個人；
 *   再從大家留言本裡還留著的留言（每本最多 30 則）數出每天留了幾頂不同的帳篷，對照有沒有漏算。只看、不改資料
 */
const socialCard = (vid, w, hid) => {
  const days = {};
  for (const [owner, h] of Object.entries(homes)) {
    if (owner === vid) continue;
    for (const x of h?.notes ?? []) if (x.v === hid && x.at) (days[dayKey(new Date(x.at))] ??= new Set()).add(owner);
  }
  return {
    n: w.cnt?.social ?? 0,
    today: w.sn?.d === dayKey() ? w.sn.o.length : 0,
    need: SOCIAL_N,
    days: Object.entries(days).map(([d, o]) => [d, o.size]).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 20),
  };
};
/** 🏅 12/24 作者「能查他們稱號進度」：每個稱號有沒有、做到幾分之幾（只看不改）；還沒開放的不列 */
const titleCard = (w) => {
  const v = titles.view(w);
  const own = new Set(v.own);
  return {
    wear: TITLE_BY_ID[v.wear]?.zh ?? '',
    list: Object.values(TITLE_BY_ID)
      .filter((x) => own.has(x.id) || (!x.grant && !x.retired && isOpen(x)))
      .map((x) => ({ ic: x.icon, zh: x.zh, how: String(x.how ?? '').replace('{n}', x.howN ?? ''), own: own.has(x.id), p: v.prog[x.id] ?? null })),
  };
};
const playerCard = (vid) => {
  const w = players[vid];
  const hid = homeId(vid);
  const byVid = w.by ? vidOfCode(w.by) : null;
  return {
    hid,
    name: nameOfVid(vid),
    account: acctOfVid(vid),
    alt: altSet.has(vid),
    first: w.fd ?? '',
    pc: w.pc ?? 0,
    outfits: (w.outfits ?? []).length,
    refs: w.refs ?? 0,
    by: w.by ? `${w.by}（${byVid ? nameOfVid(byVid) : '?'}）` : '',
    tent: !!homes[vid]?.tent,
    ban: banOf(vid) ?? null,
    netBan: Object.values(bans.n).some((b) => b.vid === vid && (!b.until || b.until > Date.now())),
    warns: (w.warns ?? []).slice(-10).reverse(),
    author: !!w.author,
    statSkip: statSkipSet.has(vid), // 🙈 12/18 不算進松果統計（親友團）
    pass: passActive(w) ? { tier: w.pass.tier ?? 'ember', until: w.pass.until, gift: !!w.pass.gift } : null, // 🎫 12/18 月票（gift＝後台送的）
    names: (w.nh ?? []).slice(-30).reverse(),
    emo: Object.fromEntries(Object.keys(EGG_BITS).map((k) => [k, [w.emo?.[k] ?? 0, !!w.eggFx?.[k]]])), // 🥚 12/6：表情做了幾次、解鎖了沒
    titles: titleCard(w), // 🏅 12/24 全部稱號進度
    social: socialCard(vid, w, hid), // 🐮 12/24 社牛進度
    chats: chatLog.filter((c) => c.hid === hid).slice(-60).reverse(),
    log: invites.filter((x) => x.ref === hid || x.friend === hid).slice(-30).reverse(),
  };
};
app.get('/api/lookup', (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.query.q);
  if (!vid) {
    const list = findByName(req.query.q);
    if (list.length === 1) return res.json({ ok: true, ...playerCard(vidOfCode(list[0].hid)) });
    if (list.length) return res.json({ ok: false, list, reason: `有 ${list.length} 個人叫這個名字，點一個查看` });
    return res.json({ ok: false, reason: '找不到：可以用名字、玩家編號或帳號名稱找' });
  }
  res.json({ ok: true, ...playerCard(vid) });
});
/** 🗑️ 刪掉一張留言／繪馬（作者 11/16：有人在留言板亂寫作者的事）：{ kind: 'notes'|'wishes', at } */
app.post('/api/delNote', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const kind = req.body?.kind === 'wishes' ? 'wishes' : 'notes';
  const at = Number(req.body?.at);
  if (req.body?.kind === 'home') {
    // 🏕️ 12/20 作者：自己帳篷留言本的留言，後台也能看、能刪
    const av = campMeta.author, h = av && homes[av];
    const before = h?.notes?.length ?? 0;
    if (h?.notes) h.notes = h.notes.filter((x) => x.at !== at);
    if (!h?.notes || h.notes.length === before) return res.json({ ok: false, reason: '找不到（可能已經刪了）' });
    saveJson('homes.json', homes);
    io.to(`home:${av}`).emit('homeUpdate', { owner: homeId(av), home: publicHome(h) });
    console.log('[管理] 刪掉作者帳篷留言本一則');
    return res.json({ ok: true });
  }
  const before = shared[kind].length;
  shared[kind] = shared[kind].filter((x) => x.at !== at);
  if (shared[kind].length === before) return res.json({ ok: false, reason: '找不到（可能已經刪了）' });
  saveJson(`${kind}.json`, shared[kind]);
  if (kind === 'notes') emitAllChannels('forest_main', 'notes', { notes: liveNotes(recent(shared.notes, MAX_NOTES)) });
  else emitAllChannels('forest_main', 'wishes', { wishes: liveNotes(recent(shared.wishes, MAX_WISHES)) });
  console.log(`[管理] 刪掉一張${kind === 'notes' ? '留言' : '繪馬'}`);
  res.json({ ok: true });
});
/** 🍾 漂流瓶：刪掉、放回去（作者 11/23）{ op: 'del'|'show', k } */
app.post('/api/bottle', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const i = bottles.findIndex((b) => b.k === Number(req.body?.k));
  if (i < 0) return res.json({ ok: false, reason: '找不到（可能已經刪了）' });
  if (req.body?.op === 'del') bottles.splice(i, 1);
  else Object.assign(bottles[i], { hidden: false, rep: [] });
  saveBottles();
  console.log(`[管理] 漂流瓶 ${req.body?.op === 'del' ? '刪掉' : '放回去'} 一封`);
  res.json({ ok: true });
});
/** ⚠️ 警告（作者 11/18）：玩家畫面跳警告視窗（5 秒後才能關）。在線上馬上跳，不在線上下次進來跳。{ q: 玩家編號, r: 原因代號, note: 其他原因的文字 } */
const WARN_REASONS = { curse: '罵人、說髒話', note: '亂留言', name: '名字不恰當', spam: '洗版、一直刷聊天', other: '其他' };
app.post('/api/warn', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid || !players[vid]) return res.json({ ok: false, reason: '找不到這個玩家' });
  const r = WARN_REASONS[req.body?.r] ? req.body.r : 'other';
  const note = String(req.body?.note ?? '').trim().slice(0, 60);
  if (r === 'other' && !note) return res.json({ ok: false, reason: '選「其他」要寫原因' });
  const w = players[vid];
  const warn = { at: Date.now(), r, note, sc: !!req.body?.sc };
  (w.warns ??= []).push(warn);
  if (w.warns.length > 30) w.warns.splice(0, w.warns.length - 30);
  w.warnPending = warn;
  saveJson('players.json', players);
  for (const so of socketsOf(vid)) so.emit('warned', warn);
  console.log(`[管理] 警告 ${nameOfVid(vid)}（${WARN_REASONS[r]}${note ? `：${note}` : ''}）第 ${w.warns.length} 次`);
  res.json({ ok: true, ...playerCard(vid) });
});

/**
 * 🌀 12/13 作者：幫某個帳篷產生「只有一條路」的迷宮配置，存進他的配置存檔第 slot 格（src/game/maze.js）
 *   { q: 玩家編號或名字, slot: 1～3, seed?: 從哪個種子開始試 } → 他進自己帳篷按「我的配置 → 套用」就整間換好
 *   需要：原木隔間牆、大餐桌、終點地墊、小餐桌 6 張（死路裡的假終點）；背包不夠的，套用時會跳過；回傳要買幾件
 */
// 🔑 12/20 作者：玩家忘記密碼 → 後台幫他設一組新的（角色、資料都不動；同時解除「錯太多次鎖 10 分鐘」）
app.post('/api/resetPass', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const lower = String(req.body?.user ?? '').trim().toLowerCase();
  const rec = accounts[lower];
  if (!rec) return res.json({ ok: false, reason: '找不到這個帳號（帳號名稱不分大小寫）' });
  const pass = String(req.body?.pass ?? '');
  if (validateCredentials(rec.u, pass) === 'badPass') return res.json({ ok: false, reason: '新密碼要 6～64 個字' });
  Object.assign(rec, hashPassword(pass));
  saveJson('accounts.json', accounts);
  loginFails.delete(lower);
  console.log(`[帳號] 作者幫 ${rec.u} 重設密碼`);
  res.json({ ok: true, user: rec.u, name: nameOfVid(rec.vid) });
});
app.post('/api/maze', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const q = String(req.body?.q ?? '').trim();
  // 帳號、公開代號、玩家編號都可以；名字要剛好只對到一個人
  const byName = findByName(q).filter((x) => x.exact);
  const vid = findVid(q) ?? (players[q] ? q : null) ?? (byName.length === 1 ? byName[0].vid : null);
  const h = vid && homes[vid];
  if (!h?.tent) return res.json({ ok: false, reason: byName.length > 1 ? '這個名字有好幾個人，請用玩家編號' : '找不到這個玩家的帳篷' });
  const slot = Math.floor(num(req.body?.slot, 1, LAYOUT_SLOTS, 1)) - 1;
  const g = gridOf(h);
  const m = makeMaze(g, { tries: 300, from: Math.floor(num(req.body?.seed, 1, 1e6, 1)) });
  if (!m) return res.json({ ok: false, reason: '這個大小做不出迷宮' });
  const d = h.deco ?? {};
  h.lays ??= [];
  h.lays[slot] = { n: '🌀 迷宮', t: Date.now(), sh: h.shape ?? 'bell', g, items: packItems(m.items), deco: { f: d.f ?? '', w: d.w ?? '', fc: d.fc ?? '', wc: d.wc ?? '' } };
  saveJson('homes.json', homes);
  const need = {};
  for (const it of m.items) need[it.i] = (need[it.i] ?? 0) + 1;
  const short = Object.entries(need).map(([i, n]) => ({ i, name: CATALOG_BY_ID[i]?.zh ?? i, n, have: h.inv?.[i] ?? 0 })).filter((x) => x.have < x.n);
  console.log(`[管理] 🌀 迷宮配置 → ${nameOfVid(vid)} 第 ${slot + 1} 格（${g}×${g}、牆 ${m.walls} 片、正確的路 ${m.path} 步、種子 ${m.seed}）`);
  res.json({ ok: true, name: nameOfVid(vid), slot: slot + 1, grid: g, walls: m.walls, path: m.path, deadEnds: m.deadEnds, decoys: m.decoys.length, seed: m.seed, short });
});

/** 📢 全營地公告（作者 11/23）：{ tpl } 套版，或 { text } 自己打字。所有人畫面上方跳出來、聊天紀錄也有；10 分鐘內才進來的人進來時也看得到 */
let lastAnnounce = null;
const announces = []; // 最近 30 則（記憶體，伺服器重開清空）
app.post('/api/announce', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const tpl = ANNOUNCE_TPL[req.body?.tpl] ? req.body.tpl : '';
  const text = tpl ? '' : String(req.body?.text ?? '').replace(/\s+/g, ' ').trim().slice(0, ANNOUNCE_MAX);
  if (!tpl && !text) return res.json({ ok: false, reason: '選一個套版，或自己打字' });
  const m = { tpl, text, at: Date.now() };
  lastAnnounce = m;
  announces.push(m);
  if (announces.length > 30) announces.shift();
  io.emit('announce', m);
  console.log(`[公告] ${tpl ? ANNOUNCE_TPL[tpl] : text}（在線 ${io.engine.clientsCount} 個連線）`);
  res.json({ ok: true, online: io.engine.clientsCount });
});

/** 🪄 作者標誌（作者 11/22）：{ q } 切換；名字前面變 🪄（頭上、聊天、大聲公），蓋過月票的 🔥／✨ */
app.post('/api/author', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid || !players[vid]) return res.json({ ok: false, reason: '找不到這個玩家' });
  const w = players[vid];
  if (w.author) delete w.author;
  else w.author = true;
  saveJson('players.json', players);
  console.log(`[管理] ${w.author ? '標成作者' : '取消作者'} ${nameOfVid(vid)}`);
  res.json({ ok: true, ...playerCard(vid) });
});

/** 🙈 12/18 作者：親友團不算進松果統計（/stats 的松果、收入以外的名單）：{ q } 切換 */
app.post('/api/statSkip', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid || !players[vid]) return res.json({ ok: false, reason: '找不到這個玩家' });
  if (statSkipSet.has(vid)) statSkipSet.delete(vid);
  else statSkipSet.add(vid);
  campMeta.statSkip = [...statSkipSet];
  saveCamp();
  console.log(`[管理] ${statSkipSet.has(vid) ? '不算進統計' : '恢復算進統計'} ${nameOfVid(vid)}`);
  res.json({ ok: true, ...playerCard(vid) });
});

/** ⛔ 停權／🔇 禁言／✅ 解除（作者 11/16）：{ q: 玩家編號, t: 'ban'|'mute'|'clear', days（0＝永久）, net（停權時連同他現在的網路一起擋）, note } */
app.post('/api/ban', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid) return res.json({ ok: false, reason: '找不到這個玩家' });
  const t = req.body?.t;
  const name = nameOfVid(vid);
  const socks = [...io.sockets.sockets.values()].filter((s) => s.data.vid === vid);
  if (t === 'clear') {
    delete bans.v[vid];
    for (const [k, b] of Object.entries(bans.n)) if (b.vid === vid) delete bans.n[k];
    for (const s of socks) s.emit('muted', { until: -1 });
    saveJson('bans.json', bans);
    console.log(`[管理] 解除 ${name}`);
    return res.json({ ok: true, ...playerCard(vid) });
  }
  if (t !== 'ban' && t !== 'mute') return res.json({ ok: false, reason: '種類不對' });
  const days = Math.max(0, Math.min(3650, Number(req.body?.days) || 0));
  const until = days ? Date.now() + days * 86400000 : 0;
  bans.v[vid] = { t, until, at: Date.now(), note: String(req.body?.note ?? '').slice(0, 100), name };
  if (t === 'ban') {
    if (req.body?.net) {
      for (const s of socks) if (s.data.netKey) bans.n[s.data.netKey] = { until, vid, at: Date.now() };
      // 🔗 12/20 作者：不在線也能擋網路 → 用他最後一次上線的網路（存檔裡的 nk，是雜湊不是 IP）
      const nk = players[vid]?.nk;
      if (nk) bans.n[nk] = { until, vid, at: Date.now() };
    }
    for (const s of socks) {
      s.emit('banned', { until });
      setTimeout(() => s.disconnect(true), 800);
    }
  } else for (const s of socks) s.emit('muted', { until });
  saveJson('bans.json', bans);
  console.log(`[管理] ${t === 'ban' ? '停權' : '禁言'} ${name}（${days ? `${days} 天` : '永久'}）${req.body?.net ? '＋網路' : ''}`);
  res.json({ ok: true, ...playerCard(vid) });
});
// ---------- 🛡️ 管理員（12/20） ----------
const saveMods = () => saveJson('mods.json', mods);
const modSocks = (vid) => [...io.sockets.sockets.values()].filter((s) => s.data.vid === vid);
const modTell = (vid) => {
  for (const s of modSocks(vid)) s.emit('modOn', { on: isMod(vid) });
};
const modLog = (e) => {
  const x = { id: ++modSeq, at: Date.now(), ...e };
  mods.log.push(x);
  const cut = Date.now() - MOD_KEEP_MS;
  for (const y of mods.log) if (y.at < cut && y.undo) delete y.undo;
  if (mods.log.length > 800) mods.log = mods.log.slice(-800);
  if (mods.rep.length > 400) mods.rep = mods.rep.slice(-400);
  saveMods();
  console.log(`[管理員] ${x.mn} ${x.act} ${x.tn ?? ''}｜${x.reason ?? ''}`);
  return x;
};
/** 留言、繪馬、作者帳篷留言本、漂流瓶：誰寫的（vid） */
const contentVid = (kind, it) => (!it ? null : kind === 'bottle' ? it.v : kind === 'home' ? vidOfHidAny(it.v) : vidOfHidAny(it.hid));
const contentList = (kind) => (kind === 'notes' || kind === 'wishes' ? shared[kind] : kind === 'home' ? homes[campMeta.author]?.notes : kind === 'bottle' ? bottles : null);
const contentKey = (kind, it) => (kind === 'bottle' ? it.k : it.at);
const contentFind = (kind, key) => contentList(kind)?.find((x) => contentKey(kind, x) === Number(key)) ?? null;
const contentSave = (kind) => {
  if (kind === 'notes' || kind === 'wishes') {
    saveJson(`${kind}.json`, shared[kind]);
    if (kind === 'notes') emitAllChannels('forest_main', 'notes', { notes: liveNotes(recent(shared.notes, MAX_NOTES)) });
    else emitAllChannels('forest_main', 'wishes', { wishes: liveNotes(recent(shared.wishes, MAX_WISHES)) });
  } else if (kind === 'home') {
    const av = campMeta.author;
    saveJson('homes.json', homes);
    if (homes[av]) io.to(`home:${av}`).emit('homeUpdate', { owner: homeId(av), home: publicHome(homes[av]) });
  } else if (kind === 'bottle') saveBottles();
};
/** 拿掉一則 → 回傳拿掉的那則（撤回時放回去） */
const contentTake = (kind, key) => {
  const arr = contentList(kind);
  const i = arr ? arr.findIndex((x) => contentKey(kind, x) === Number(key)) : -1;
  if (i < 0) return null;
  const [it] = arr.splice(i, 1);
  contentSave(kind);
  return it;
};
const contentPut = (kind, it) => {
  const arr = contentList(kind);
  if (!arr || arr.some((x) => contentKey(kind, x) === contentKey(kind, it))) return false;
  arr.push(it);
  arr.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  contentSave(kind);
  return true;
};
const MOD_KIND_ZH = { notes: '告示牌留言', wishes: '繪馬', home: '作者帳篷留言本', bottle: '漂流瓶' };
/** 禁言／停權（管理員用）：不把作者設的、更重的處罰改輕 */
const modPunish = (modVid, vid, t, hours, reason) => {
  const until = Date.now() + hours * 3600000;
  const prev = bans.v[vid] && (bans.v[vid].until === 0 || bans.v[vid].until > Date.now()) ? { ...bans.v[vid] } : null;
  if (prev && (prev.t === 'ban' || t === 'mute') && (prev.until === 0 || prev.until >= until)) return { ok: false, reason: 'already' };
  const at = Date.now();
  bans.v[vid] = { t, until, at, note: `🛡️ ${reason}`, name: nameOfVid(vid), by: modVid };
  for (const s of modSocks(vid)) {
    if (t === 'ban') {
      s.emit('banned', { until, reason });
      setTimeout(() => s.disconnect(true), 800);
    } else s.emit('muted', { until, reason });
  }
  saveJson('bans.json', bans);
  return { ok: true, until, at, prev };
};
/** 撤回一筆管理員操作 → '' 成功，不然回原因 */
const modUndo = (id, by = '作者') => {
  const x = mods.log.find((e) => e.id === Number(id));
  if (!x) return '找不到這筆';
  if (x.undone) return '已經撤回過了';
  if (x.act === 'del') {
    if (!x.undo) return '超過 30 天，原文已經清掉了';
    if (!contentPut(x.kind, x.undo)) return '放不回去（可能已經在了）';
  } else if (x.act === 'mute' || x.act === 'ban') {
    const b = bans.v[x.v];
    if (b && b.at === x.bat) {
      if (x.prev) bans.v[x.v] = x.prev;
      else delete bans.v[x.v];
      saveJson('bans.json', bans);
      for (const s of modSocks(x.v)) s.emit('muted', { until: -1 });
    }
  } else return '這筆不用撤回';
  x.undone = Date.now();
  x.undoBy = by;
  saveMods();
  console.log(`[管理員] ${by} 撤回 #${x.id}（${x.mn} ${x.act} ${x.tn ?? ''}）`);
  return '';
};
/** 後台：加／移除管理員 { op: 'add'|'del', q } */
app.post('/api/mod', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid) return res.json({ ok: false, reason: '找不到這個玩家（可以用帳號名稱、玩家編號）' });
  if (req.body?.op === 'del') delete mods.list[vid];
  else {
    if (vid === campMeta.author) return res.json({ ok: false, reason: '這是作者自己的角色' });
    if (!mods.list[vid] && Object.keys(mods.list).length >= MOD_MAX) return res.json({ ok: false, reason: `最多 ${MOD_MAX} 位` });
    mods.list[vid] = { at: Date.now(), name: nameOfVid(vid) };
  }
  saveMods();
  modTell(vid);
  console.log(`[管理員] 作者${req.body?.op === 'del' ? '移除' : '加了'} ${nameOfVid(vid)}`);
  res.json({ ok: true });
});
app.post('/api/modUndo', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const why = modUndo(req.body?.id);
  res.json(why ? { ok: false, reason: why } : { ok: true });
});
/** 後台：檢舉處理好了 { id } */
app.post('/api/modRep', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const r = mods.rep.find((x) => x.id === Number(req.body?.id));
  if (!r) return res.json({ ok: false, reason: '找不到' });
  r.done = r.done ? 0 : Date.now();
  saveMods();
  res.json({ ok: true, done: !!r.done });
});
/** 🏷️ 標成自己人／取消（作者 11/15）：作者測試、家人買的訂單不算進 /stats 收入 */
app.post('/api/selfOrder', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const no = String(req.body?.no ?? '').trim();
  const o = orders[no];
  if (!o) return res.json({ ok: false, reason: '找不到這個訂單編號' });
  if (o.self) delete o.self;
  else o.self = 1;
  saveJson('orders.json', orders);
  res.json({ ok: true, self: !!o.self, name: nameOfVid(o.vid), amt: o.amt, usd: o.usd });
});
app.post('/api/refund', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  res.json(refundOrder(String(req.body?.no ?? '').trim()));
});
app.post('/api/grant', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  if (!vid) return res.json({ ok: false, reason: '找不到這位玩家' });
  const type = String(req.body?.type ?? '');
  const id = String(req.body?.id ?? '');
  const note = String(req.body?.note ?? '').slice(0, 80);
  let what = '';
  if (type === 'outfit') {
    const o = OUTFIT_BY_ID[id];
    if (!o) return res.json({ ok: false, reason: '沒有這款造型' });
    if (!grantOutfit(vid, id, 'staff')) return res.json({ ok: false, reason: '他已經有這款造型了' });
    what = `👒 ${o.zh}`;
  } else if (type === 'pc') {
    const n = Math.floor(Number(req.body?.n) || 0);
    if (n < 1 || n > 3000) return res.json({ ok: false, reason: '松果要 1～3000 顆' }); // 12/18 作者：上限調到 3000
    giveTo(vid, n, 'staff');
    what = `🌰 ${n} 顆松果`;
  } else if (type === 'furn') {
    const f = CATALOG_BY_ID[id];
    if (!f || id === 'tent') return res.json({ ok: false, reason: '沒有這件家具' });
    const h = (homes[vid] ??= newHome());
    if (GIFT_FURNITURE.has(id)) {
      // 分享禮物家具（狐狸提燈、彩虹、星空望遠鏡⋯）：照禮物的方式送，之後邀請滿人數就不會再送一次
      if (!grantGift(vid, id)) return res.json({ ok: false, reason: '他已經拿過這件禮物家具了' });
    } else {
      h.inv[id] = (h.inv[id] ?? 0) + 1;
      saveJson('homes.json', homes);
      for (const so of io.sockets.sockets.values()) if (so.data.vid === vid) so.emit('staffGift', { kind: 'furn', id, home: publicHome(h) });
    }
    what = `🪑 ${f.zh}`;
  } else if (type === 'rod') {
    // 🎣 聖誕釣竿（作者 11/28：客訴補給用）
    const w = players[vid];
    if (!w) return res.json({ ok: false, reason: '找不到這位玩家' });
    if (w.rods?.includes(XEV_ROD)) return res.json({ ok: false, reason: '他已經有聖誕釣竿了' });
    w.rods = [...(w.rods ?? []), XEV_ROD];
    saveJson('players.json', players);
    for (const so of io.sockets.sockets.values()) if (so.data.vid === vid) so.emit('staffGift', { kind: 'rod', id: XEV_ROD });
    what = '🎣 聖誕釣竿';
  } else if (type === 'pass') {
    // 🎫 12/18 作者：送月票給親友團（不用付錢）：跟買的一樣開通（天數疊加、先送的松果、每天的松果、月票家具額度都有），標成 gift；不算收入（沒有訂單）
    const plan = PASS_PLANS[id];
    if (!plan) return res.json({ ok: false, reason: '選一種月票' });
    // 📊 12/23 作者「要統計、不統計我能設定，親友團我直接給」：friend＝親友團（不算收入、也不算進統計）、gift＝送的（不算收入，人照算）、paid＝他另外付錢了（算收入）
    const count = ['friend', 'gift', 'paid'].includes(req.body?.count) ? req.body.count : 'gift';
    if (count === 'paid') {
      const got = Number(req.body?.amt);
      const isUsd = req.body?.cur === 'usd'; // 🌏 國外玩家 Ko-fi 贊助：美金另外加總，不換算成台幣（匯率、手續費每次不一樣）
      if (isUsd ? !(got >= 1 && got <= 500) : !Number.isInteger(got) || got < 1 || got > 10000) return res.json({ ok: false, reason: isUsd ? '美金要填 1～500' : '台幣要填 1～10000 的整數' });
      const amt = isUsd ? 0 : got;
      const usd = isUsd ? Math.round(got * 100) / 100 : 0;
      const no = `HAND${Date.now().toString(36).toUpperCase()}`;
      const now = Date.now();
      const order = { vid, name: nameOfVid(vid), kind: 'pass', tier: plan.tier, plan: plan.id, upgrade: false, amt, at: now, paidAt: now, status: 'paid', pay: '後台開通', hand: 1, ...(usd ? { usd } : {}), done: now, ...(note ? { note } : {}) };
      if (!activatePass(vid, order)) return res.json({ ok: false, reason: '找不到這位玩家' });
      orders[no] = order;
      saveJson('orders.json', orders);
      what = `🎫 ${plan.item}（算收入 ${usd ? `US$ ${usd}` : `NT$ ${amt}`}，訂單 ${no}）`;
    } else {
      if (!activatePass(vid, { tier: plan.tier, plan: plan.id, name: nameOfVid(vid), gift: true })) return res.json({ ok: false, reason: '找不到這位玩家' });
      players[vid].pass.gift = true;
      players[vid].pass.giftMs = (players[vid].pass.giftMs ?? 0) + plan.days * 86400000; // 送了幾天（收回時只扣這些，自己買的天數不動）
      saveJson('players.json', players);
      if (count === 'friend' && !statSkipSet.has(vid)) {
        statSkipSet.add(vid);
        campMeta.statSkip = [...statSkipSet];
        saveCamp();
      }
      what = `🎫 ${plan.item}（${count === 'friend' ? '🏷️ 親友團，不統計' : '贈送，不算收入'}）`;
    }
  } else if (type === 'title') {
    // 🏅 12/7 作者頒發的稱號（🔍 營地偵探⋯）；玩家在線上馬上跳通知（12/11 前頒的，12/11 才看得到）
    const err = titles.grant(vid, id);
    if (err) return res.json({ ok: false, reason: err });
    what = `🏅 ${grantTitleList().find((x) => x.id === id)?.zh ?? TITLE_BY_ID[id]?.zh ?? id}`;
  } else return res.json({ ok: false, reason: '不知道要送什麼' });
  grants.push({ at: Date.now(), hid: homeId(vid), name: nameOfVid(vid), what, note });
  if (grants.length > 300) grants.splice(0, grants.length - 300);
  saveJson('grants.json', grants);
  console.log(`[補償] ${homeId(vid)}（${nameOfVid(vid)}）${what} ${note}`);
  res.json({ ok: true, what, card: playerCard(vid) });
});
/** ➖ 收回（作者 11/18）：把送給玩家的松果、造型、家具要回來。松果最多扣到 0；家具擺在家裡的也會拿掉。紀錄放在補償紀錄裡 */
app.post('/api/take', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const vid = findVid(req.body?.q);
  const w = vid && players[vid];
  if (!w) return res.json({ ok: false, reason: '找不到這位玩家' });
  const type = String(req.body?.type ?? '');
  const id = String(req.body?.id ?? '');
  const note = String(req.body?.note ?? '').slice(0, 80);
  let what = '';
  if (type === 'pc') {
    const n = Math.floor(Number(req.body?.n) || 0);
    if (n < 1 || n > 1000000) return res.json({ ok: false, reason: '松果要填 1 顆以上' });
    const took = Math.min(n, Math.max(0, w.pc ?? 0));
    if (!took) return res.json({ ok: false, reason: '他現在沒有松果了' });
    w.pc -= took;
    saveJson('players.json', players);
    for (const so of socketsOf(vid)) so.emit('wallet', { pc: w.pc, delta: -took, reason: 'staff' });
    what = `🌰 ${took} 顆松果${took < n ? `（他只剩 ${took} 顆，要收 ${n} 顆）` : ''}`;
  } else if (type === 'rod') {
    if (!w.rods?.includes(XEV_ROD)) return res.json({ ok: false, reason: '他沒有聖誕釣竿' });
    w.rods = w.rods.filter((x) => x !== XEV_ROD);
    if (w.rod === XEV_ROD) w.rod = '';
    w.rodX = false;
    saveJson('players.json', players);
    what = '🎣 聖誕釣竿';
  } else if (type === 'outfit') {
    if (!w.outfits?.includes(id)) return res.json({ ok: false, reason: '他沒有這款造型' });
    w.outfits = w.outfits.filter((x) => x !== id);
    for (const [slot, oid] of Object.entries(w.wear ?? {})) if (oid === id) delete w.wear[slot];
    syncRack(vid);
    saveJson('players.json', players);
    what = `👒 ${OUTFIT_BY_ID[id]?.zh ?? id}`;
  } else if (type === 'furn') {
    const h = homes[vid];
    if (!h?.inv?.[id]) return res.json({ ok: false, reason: '他沒有這件家具' });
    if (available(h, id, 0) <= 0) {
      const i = h.items.findIndex((x) => x.i === id);
      if (i >= 0) h.items.splice(i, 1);
    }
    h.inv[id] -= 1;
    if (h.inv[id] <= 0) delete h.inv[id];
    saveJson('homes.json', homes);
    what = `🪑 ${CATALOG_BY_ID[id]?.zh ?? id}`;
  } else if (type === 'pass') {
    // 🎫 12/18 收回送的月票：只扣後台送的天數（他自己買的天數不動）；先送的松果不收回（要收另外用「🌰 松果」收）
    if (!passActive(w)) return res.json({ ok: false, reason: '他現在沒有月票' });
    if (!w.pass.giftMs) return res.json({ ok: false, reason: '他的月票是自己買的，不是後台送的（要退款請用「💸 退款後收回」）' });
    const days = Math.round(w.pass.giftMs / 86400000);
    w.pass.until = Math.max(Date.now(), w.pass.until - w.pass.giftMs);
    delete w.pass.giftMs;
    delete w.pass.gift;
    saveJson('players.json', players);
    for (const so of socketsOf(vid)) so.emit('pass', { ...passView(w) });
    what = `🎫 送的月票 ${days} 天${passActive(w) ? `（他自己買的還剩到 ${new Date(w.pass.until).toLocaleDateString('zh-TW')}）` : '（月票結束）'}`;
  } else if (type === 'title') {
    const err = titles.take(vid, id);
    if (err) return res.json({ ok: false, reason: err });
    what = `🏅 ${grantTitleList().find((x) => x.id === id)?.zh ?? TITLE_BY_ID[id]?.zh ?? id}`;
  } else return res.json({ ok: false, reason: '不知道要收回什麼' });
  grants.push({ at: Date.now(), hid: homeId(vid), name: nameOfVid(vid), what: `➖ 收回 ${what}`, note });
  if (grants.length > 300) grants.splice(0, grants.length - 300);
  saveJson('grants.json', grants);
  console.log(`[收回] ${homeId(vid)}（${nameOfVid(vid)}）${what} ${note}`);
  res.json({ ok: true, what, card: playerCard(vid) });
});
/** 🗑️ 作者 11/29「聯絡作者有人亂留言」：刪掉這則；ban=1 再讓他 7 天不能寄信 */
app.post('/api/supportDel', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const i = support.findIndex((m) => m.id === String(req.body?.id ?? ''));
  if (i < 0) return res.json({ ok: false, reason: '找不到這則（可能已經刪掉了）' });
  const [x] = support.splice(i, 1);
  saveJson('support.json', support);
  mailSheet.del(x);
  if (req.body?.ban && players[x.vid]) {
    players[x.vid].supBan = Date.now() + 7 * 86400000;
    saveJson('players.json', players);
  }
  console.log(`[聯絡作者] 🗑️ 刪除 ${x.name}（${x.hid}）${req.body?.ban ? '＋7 天不能寄' : ''}：${x.t}`);
  res.json({ ok: true });
});
app.post('/api/supportReply', express.json(), (req, res) => {
  if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
  const x = support.find((m) => m.id === String(req.body?.id ?? ''));
  const text = String(req.body?.text ?? '').trim().slice(0, 500);
  if (!x || !text) return res.json({ ok: false, reason: '找不到這則或回覆是空的' });
  x.re = text;
  x.reAt = Date.now();
  x.seen = false;
  saveJson('support.json', support);
  mailSheet.push(x);
  for (const so of socketsOf(x.vid)) so.emit('supportReply', { t: text });
  pushBadge(x.vid);
  away.push(x.vid);
  res.json({ ok: true });
});
app.get('/admin', (req, res) => {
  if (!keyOk(req)) return res.status(403).send('需要密碼：/admin?key=…');
  const t = (at) => new Date(at).toLocaleString('zh-TW', { timeZone: STATS_TZ, hour12: false });
  const outfitOpts = OUTFITS.filter((o) => o?.id).map((o) => `<option value="${o.id}">${o.icon} ${escH(o.zh)}（${o.src ?? ''}）</option>`).join('');
  const furnOpts = Object.values(CATALOG_BY_ID).filter((f) => f.id !== 'tent').map((f) => `<option value="${f.id}">${f.icon ?? ''} ${escH(f.zh)}</option>`).join('');
  const invRows = invites.slice(-200).reverse().map((x) => `<tr><td>${t(x.at)}</td><td>${KIND_ZH[x.kind] ?? x.kind}</td><td><a href="#" data-q="${escH(x.ref)}">${escH(x.rn)}</a><br><small>${escH(x.ref)}</small></td><td><a href="#" data-q="${escH(x.friend)}">${escH(x.fn)}</a><br><small>${escH(x.friend)}</small></td><td>${x.net ? '🏢 同網路' : ''}</td><td style="text-align:left">${escH(x.r)}</td></tr>`).join('');
  const supRows = support.slice(-100).reverse().map((x) => `<tr><td>${t(x.at)}</td><td><a href="#" data-q="${escH(x.hid)}">${escH(x.name)}</a><br><small>${escH(x.hid)}</small></td><td style="white-space:pre-wrap;max-width:360px">${{ bug: '🐛 bug', idea: '💡 建議', pay: '💳 付款', other: '❓ 其他' }[x.c] ? `<b>${{ bug: '🐛 bug', idea: '💡 建議', pay: '💳 付款', other: '❓ 其他' }[x.c]}</b><br>` : ''}${escH(x.t)}${(players[x.vid]?.supBan ?? 0) > Date.now() ? '<br><small style="color:#ff9f8a">🚫 暫停寄信中</small>' : ''}<br><button data-supdel="${x.id}">🗑️ 刪除</button> <button data-supdel="${x.id}" data-ban="1">🚫 刪除＋7 天不能寄</button></td><td>${x.re ? `<div class="re">${escH(x.re)}</div><small>${t(x.reAt)}${x.seen ? '・玩家看過了' : '・玩家還沒看'}</small>` : `<textarea data-re="${x.id}" rows="2" cols="34" placeholder="回覆（玩家下次上線會看到）"></textarea><br><button data-send="${x.id}">回覆</button>`}</td></tr>`).join('');
  const onRows = onlineList((hid, name) => `<a href="#" data-q="${escH(hid)}">${escH(name)}</a>`);
  const chatRows = chatLog.slice(-600).reverse().map((c) => `<tr><td>${t(c.at)}</td><td>${escH(c.where)}${c.ch ? ` <small>分流 ${c.ch}</small>` : ''}</td><td>${c.hid ? `<a href="#" data-q="${escH(c.hid)}">${escH(c.name)}</a>` : escH(c.name)}</td><td style="text-align:left">${escH(c.text)}</td></tr>`).join('');
  // 🌐 11/23 作者：別國語言的漂流瓶可以翻成中文看（有日文假名、韓文、俄文，或幾乎沒有中文字）
  const foreignText = (x) => /[\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff]/.test(x) || !/[\u4e00-\u9fff]/.test(x) && /[a-zA-Z]{2,}/.test(x);
  const bottleRows = bottles
    .slice(-150)
    .reverse()
    .map((x) => `<tr${x.hidden ? ' style="opacity:.55"' : ''}><td>${t(x.at)}</td><td><a href="#" data-q="${escH(homeId(x.v))}">${escH(x.name)}</a></td><td style="text-align:left">${escH(x.text)}${foreignText(x.text) ? ` <button data-tr="${escH(x.text)}" title="翻成中文">🌐</button>` : ''}${(x.rps ?? []).map((r) => `<br><small>✉️ ${escH(nameOfVid(r.v))}：${escH(r.t)}</small>`).join('')}</td><td>💗${x.hearts ?? 0}・被撈 ${x.read ?? 0}${x.rep?.length ? `・🚩${x.rep.length}` : ''}${x.hidden ? '<br>（收起來了）' : ''}</td><td>${x.hidden ? `<button data-btl="show:${x.k}">👀 放回去</button>` : ''}<button data-btl="del:${x.k}">🗑️ 刪掉</button></td></tr>`)
    .join('');
  const noteRow = (kind) => (x) => `<tr><td>${t(x.at)}</td><td>${x.hid ? `<a href="#" data-q="${escH(x.hid)}">${escH(x.name)}</a>` : `<a href="#" data-q="${escH(x.name)}">${escH(x.name)}</a>`}</td><td style="text-align:left">${escH(x.text)}</td><td><button data-del="${kind}:${x.at}">🗑️ 刪掉</button></td></tr>`;
  const noteRows = shared.notes.slice(-60).reverse().map(noteRow('notes')).join('');
  const wishRows = shared.wishes.slice(-30).reverse().map(noteRow('wishes')).join('');
  const authorHome = campMeta.author && homes[campMeta.author];
  const homeNoteRows = (authorHome?.notes ?? []).slice().reverse().map((x) => noteRow('home')({ at: x.at, hid: x.v, name: x.n, text: x.t })).join('');
  // 🛡️ 12/20 管理員頁
  const qa = (v, n) => (v ? `<a href="#" data-q="${escH(homeId(v))}">${escH(n || nameOfVid(v))}</a>` : escH(n ?? ''));
  const friendVids = [...statSkipSet].filter((v) => players[v]); // 🏷️ 12/23 親友團名單
  const ACT_ZH = { del: '🗑️ 刪掉', mute: '🔇 禁言', ban: '⛔ 停權', report: '📮 檢舉' };
  const modListRows = Object.entries(mods.list).map(([v, m]) => `<tr><td>${qa(v)}<br><small>${escH(homeId(v))}</small></td><td>${t(m.at)}</td><td>${mods.log.filter((x) => x.mod === v && x.act !== 'report').length}</td><td>${mods.day[v]?.d === dayKey() ? mods.day[v].n : 0}／${MOD_DAY_MAX}</td><td><button data-moddel="${escH(homeId(v))}">移除</button></td></tr>`).join('');
  const modLogRows = mods.log.slice(-300).reverse().map((x) => `<tr data-mod="${escH(x.mod)}"${x.undone ? ' style="opacity:.5"' : ''}><td>${t(x.at)}</td><td>${qa(x.mod, x.mn)}</td><td>${ACT_ZH[x.act] ?? x.act}${x.kind ? `<br><small>${MOD_KIND_ZH[x.kind] ?? ''}</small>` : ''}${x.hours ? `<br><small>${x.hours >= 24 ? `${x.hours / 24} 天` : `${x.hours} 小時`}</small>` : ''}</td><td>${qa(x.v, x.tn)}</td><td style="text-align:left">${escH(x.reason ?? '')}${x.note ? `：${escH(x.note)}` : ''}${x.text ? `<br><small>「${escH(x.text)}」</small>` : ''}</td><td>${x.act === 'report' ? '' : x.undone ? `已撤回<br><small>${escH(x.undoBy ?? '')}</small>` : `<button data-undo="${x.id}">↩️ 撤回</button>`}</td></tr>`).join('');
  const repOpen = mods.rep.filter((r) => !r.done).length;
  const modRepRows = mods.rep.slice(-200).reverse().map((r) => `<tr${r.done ? ' style="opacity:.5"' : ''}><td>${t(r.at)}</td><td>${qa(r.by, r.bn)}</td><td>${qa(r.v, r.tn)}</td><td style="text-align:left">${escH(r.reason)}${r.note ? `：${escH(r.note)}` : ''}${r.text ? `<br><small>「${escH(r.text)}」</small>` : ''}</td><td><button data-rep="${r.id}">${r.done ? '改回沒處理' : '✅ 處理好了'}</button></td></tr>`).join('');
  const banRows = Object.entries(bans.v).filter(([, b]) => !b.until || b.until > Date.now()).map(([vid, b]) => `<tr><td><a href="#" data-q="${escH(homeId(vid))}">${escH(nameOfVid(vid))}</a><br><small>${escH(homeId(vid))}</small></td><td>${b.t === 'ban' ? '⛔ 停權' : '🔇 禁言'}</td><td>${b.until ? t(b.until) : '永久'}</td><td style="text-align:left">${escH(b.note ?? '')}</td></tr>`).join('');
  const grantRows = grants.slice(-50).reverse().map((g) => `<tr><td>${t(g.at)}</td><td>${escH(g.name)}<br><small>${escH(g.hid)}</small></td><td>${escH(g.what)}</td><td style="text-align:left">${escH(g.note)}</td></tr>`).join('');
  res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>營地管理</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px;max-width:1100px;margin:auto}.tabs{position:sticky;top:0;z-index:5;background:#1d1714;padding:8px 0;display:flex;flex-wrap:wrap;gap:6px;border-bottom:1px solid #3a2e27;margin:10px 0}.tabs button{background:#2c231e;color:#f5e6d3;border:1px solid #4a3a30;border-radius:999px;padding:6px 12px;font-size:14px;cursor:pointer}.tabs button.on{background:#ff9a4a;color:#2a1a10;border-color:#ff9a4a;font-weight:700}section.tab{display:none}section.tab.on{display:block}section.tab h3{margin-top:8px}h3{color:#ffb46b;margin-top:26px}table{border-collapse:collapse;font-size:13px;width:100%}th,td{padding:6px 8px;border-bottom:1px solid #3a2e27;text-align:left;vertical-align:top}th{color:#ffb46b}small{opacity:.6}.wrap{overflow-x:auto}.box{background:#2a211c;border-radius:12px;padding:12px 14px;margin:8px 0}input,select,button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #4a3b31;background:#1d1714;color:#f5e6d3}button{background:#f08a3c;color:#2a1608;border:none;font-weight:700;cursor:pointer}a{color:#ffd08a}#card p{margin:4px 0}.ok{color:#9be29b}.err{color:#ff9a8a}p.hint{opacity:.7;font-size:13px}.re{background:#3a2e27;border-radius:8px;padding:6px 8px;white-space:pre-wrap;max-width:360px}textarea{font:inherit;border-radius:8px;border:1px solid #4a3b31;background:#1d1714;color:#f5e6d3;padding:6px}</style></head>
<body>${staffNav(req, 'admin')}<h2>🛠️ 營地管理</h2><p class="hint">可以用名字、「玩家編號」或「帳號名稱」找人（名字大家會改，同名的會列出來讓你選；編號不會變，最準）。玩家用遊戲裡「✉️ 聯絡作者」寄信時會自動附上玩家編號；編號也顯示在「🔥 約朋友」和「👫 好友」視窗裡。</p>
<div class="tabs">${[['on', `🟢 現在在線（${onRows.length}）`], ['chat', `💬 聊天（${Math.min(chatLog.length, 600)}）`], ['notes', `📝 留言板・繪馬・🍾 漂流瓶${bottles.some((b) => b.hidden && b.rep?.length) ? `（🚩${bottles.filter((b) => b.hidden && b.rep?.length).length}）` : ''}`], ['mail', `✉️ 來信${support.filter((x) => !x.re).length ? `（${support.filter((x) => !x.re).length} 則沒回）` : ''}`], ['inv', '👫 邀請紀錄'], ['shout', '📣 大聲公'], ['ban', `⛔ 停權／禁言${banRows ? `（${banRows.split('<tr>').length - 1}）` : ''}`], ['mod', `🛡️ 管理員${repOpen ? `<b style="color:#e5484d">（📮${repOpen}）</b>` : ''}`], ['grant', '🎁 補償紀錄'], ['money', '💸 退款・自己人']].map(([k, v]) => `<button type="button" data-tab="${k}">${v}</button>`).join('')}</div>
<div class="box"><b>🔍 查玩家</b><br><input id="q" placeholder="名字、玩家編號 或 帳號名稱" size="28"> <button id="find">查詢</button><div id="card"></div></div>
<div class="box"><b>🔑 幫玩家重設密碼</b> <small>（玩家忘記密碼時用：角色和資料都不動，只換密碼；跟玩家說新密碼後，請他登入後自己記好）</small><br><input id="rpu" placeholder="帳號名稱" size="16"> <input id="rpp" placeholder="新密碼（6 個字以上）" size="18"> <button id="rpgo">重設</button> <span id="rpres"></span></div>
<div class="box"><b>🌀 迷宮配置</b> <small>（幫一頂帳篷產生「只有一條路」的原木牆迷宮，存進他的「💾 我的配置」那一格；他進帳篷按套用就整間換好。原本那一格會被蓋掉）</small><br><input id="mzq" size="16" placeholder="玩家編號或名字"> 存到第 <select id="mzs"><option>1</option><option>2</option><option selected>3</option></select> 格 種子 <input id="mzseed" size="5" value="1"> <button id="mzgo">🌀 產生</button> <span id="mzres"></span></div>
<div class="box"><b>📢 全營地公告</b> <small>（所有分流、所有地方的人畫面上方跳出 15 秒，聊天紀錄也有；之後 10 分鐘內才進來的人也看得到。套版會照玩家的語言顯示，自己打的字會自動翻譯給外國玩家）</small><br>${Object.entries(ANNOUNCE_TPL).map(([k, v]) => `<button type="button" data-atpl="${k}" style="margin:3px 4px 3px 0">${escH(v)}</button>`).join('')}<br><input id="atext" maxlength="${ANNOUNCE_MAX}" size="56" placeholder="點上面的套版，或自己打字（最多 ${ANNOUNCE_MAX} 字）"> <button id="asend">📢 發公告</button> <span id="ares"></span>${announces.length ? `<div style="margin-top:6px;font-size:13px;color:#bba">最近發過：${announces.slice(-5).reverse().map((a) => `<br>${new Date(a.at).toLocaleString('zh-TW', { timeZone: STATS_TZ, hour12: false })}　${escH(a.tpl ? ANNOUNCE_TPL[a.tpl] : a.text)}`).join('')}</div>` : ''}</div>
<div class="box" id="gbox" hidden><b>🎁 發補償／收回：<span id="gname"></span></b><br>
<select id="gtype"><option value="outfit">👒 造型</option><option value="pc">🌰 松果</option><option value="furn">🪑 家具</option><option value="rod">🎣 聖誕釣竿</option><option value="title">🏅 稱號（作者頒發）</option><option value="pass">🎫 月票</option></select><select id="gpass" hidden>${Object.values(PASS_PLANS).map((x) => `<option value="${x.id}">${x.tier === 'star' ? '✨ 星空' : '🔥 小營火'} ${x.months} 個月</option>`).join('')}</select><select id="gcount" hidden><option value="friend">🏷️ 親友團：不算收入、不算統計</option><option value="gift">🎁 送的：不算收入，人照算統計</option><option value="paid">💰 有贊助／有付錢：算收入</option></select><span id="gamtw" hidden> 收到 <select id="gcur"><option value="twd">NT$</option><option value="usd">US$</option></select> <input id="gamt" type="number" min="1" max="10000" step="any" style="width:80px"></span>
<select id="gout">${outfitOpts}</select><select id="gtitle" hidden>${grantTitleList().map((x) => `<option value="${x.id}">${x.icon} ${escH(x.zh)}</option>`).join('')}</select><select id="gfurn" hidden>${furnOpts}</select><input id="gn" type="number" min="1" value="10" hidden>
<input id="gnote" placeholder="備註（例：Ko-fi 贊助 150、表妹）" size="30"> <button id="give">送出</button> <button id="take" class="ghost">➖ 收回</button> <span id="gmsg"></span><div class="hint">「➖ 收回」：把選的造型、松果（填數量，最多扣到 0）、家具要回來；家具擺在家裡的也會拿掉。</div></div>
<section class="tab" data-tab="money"><div class="box"><b>💸 退款後收回</b><br><span class="hint">先在綠界後台退款，再在這裡輸入那筆的訂單編號（/stats 月票表格最右邊那欄）。會扣回月票天數、先送的松果（已花掉就扣到 0）；支持營地會收回假髮。</span><br><input id="rno" placeholder="訂單編號" size="28"> <button id="refund">收回</button> <span id="rmsg"></span></div>
<div class="box"><b>🏷️ 標成自己人（不算收入）</b><br><span class="hint">自己測試、家人朋友幫忙買的訂單，標了以後 /stats 收入不算它（東西不會收回）。再按一次就取消。用你自己裝置（打過 staff 的）買的會自動標。</span><br><input id="sno" placeholder="訂單編號" size="28"> <button id="selfo">標成自己人／取消</button> <span id="smsg"></span></div>
<div class="box"><b>🏷️ 親友團名單（不算統計，${friendVids.length} 人）</b><br><span class="hint">給月票時選「親友團」會自動加進來。要移出：點名字打開他的卡片，按「恢復算進統計」。</span>${friendVids.map((v) => `<br>${qa(v)}　${passActive(players[v]) ? `${passTier(players[v]).id === 'star' ? '✨ 星空' : '🔥 小營火'}到 ${new Date(players[v].pass.until).toLocaleDateString('zh-TW', { timeZone: STATS_TZ })}` : '沒有月票'}`).join('') || '<br>還沒有人'}</div></section>
<section class="tab" data-tab="on"><h3>🟢 現在在線（${onRows.length} 人）</h3><p class="hint">打開這頁那一刻在線上的人（重新整理才會更新；營地居民不算）。點名字可以查他、發補償。</p>
<div class="wrap"><table><tr><th>名字／玩家編號</th><th>在哪裡</th><th>分流</th><th>第一次來</th><th>營位</th><th>月票</th><th>🌰 松果</th></tr>${onRows.map((r) => r.row).join('') || '<tr><td colspan="6">現在沒有人在線上</td></tr>'}</table></div>
</section><section class="tab" data-tab="mail"><h3>✉️ 玩家來信（${support.filter((x) => !x.re).length} 則還沒回）</h3><p class="hint">玩家在遊戲裡按「✉️ 聯絡作者」寄來的，會自動附上玩家編號。點名字可以查他、發補償；回覆後玩家在線上會馬上收到，不在線上下次進來會看到。</p>
<div class="wrap"><table><tr><th>時間</th><th>玩家</th><th>內容</th><th>回覆</th></tr>${supRows || '<tr><td colspan="4">還沒有來信</td></tr>'}</table></div>
</section><section class="tab" data-tab="inv"><h3>👫 邀請紀錄（最近 200 筆）</h3><p class="hint">點名字可以直接查那位玩家。「同網路」＝邀請人和朋友用同一個網路（同事、家人），規則跟一般一樣，只是標出來給你看。</p>
<div class="wrap"><table><tr><th>時間</th><th>種類</th><th>邀請人</th><th>朋友</th><th></th><th>結果</th></tr>${invRows || '<tr><td colspan="6">還沒有紀錄（這版上線後才開始記）</td></tr>'}</table></div>
</section><section class="tab" data-tab="shout"><h3>📣 大聲公紀錄（最近 ${shouts.length} 則，伺服器重開會清空）</h3><div class="wrap"><table><tr><th>時間</th><th>玩家</th><th>內容</th></tr>${shouts.slice().reverse().map((x) => `<tr><td>${new Date(x.at).toLocaleString('zh-TW', { timeZone: STATS_TZ, hour12: false })}</td><td><a href="#" data-q="${escH(x.hid)}">${escH(x.name)}</a></td><td>${escH(x.text)}</td></tr>`).join('') || '<tr><td colspan="3">還沒有</td></tr>'}</table></div>
</section><section class="tab" data-tab="chat"><h3 id="chat">💬 大家的聊天（最近 ${Math.min(chatLog.length, 600)} 則，新的在上面）</h3><p class="hint">營火、湖邊、營地、帳篷裡的公開聊天和大聲公（好友密頻不在這裡）。保留 7 天（更新、重開也不會不見）；這裡只列最近 600 則，更早的用「查玩家」看他說過的話（最近 60 則）。點名字可以查他、禁言、停權。</p>
<div class="wrap" style="max-height:480px;overflow:auto"><table><tr><th>時間</th><th>在哪裡</th><th>玩家</th><th>說了什麼</th></tr>${chatRows || '<tr><td colspan="4">還沒有人聊天（這版上線後才開始記）</td></tr>'}</table></div>
</section><section class="tab" data-tab="notes"><h3 id="notes">📝 告示牌留言（最近 60 張）</h3><p class="hint">有人亂寫可以直接刪掉，大家的畫面會馬上更新。這版之後貼的留言才有玩家編號（點名字可以直接查到人）。</p>
<div class="wrap" style="max-height:420px;overflow:auto"><table><tr><th>時間</th><th>玩家</th><th>留言</th><th></th></tr>${noteRows || '<tr><td colspan="4">沒有留言</td></tr>'}</table></div>
<h3 id="homenotes">🏕️ 作者帳篷的留言本（${authorHome?.notes?.length ?? 0} 則，最多留 30 則）</h3><p class="hint">大家在你帳篷裡留言本寫的。點名字可以查他、停權；刪掉的話帳篷裡也會馬上不見。${campMeta.author ? '' : '（還沒設定作者角色，看不到）'}</p><div class="wrap" style="max-height:360px;overflow:auto"><table><tr><th>時間</th><th>玩家</th><th>留言</th><th></th></tr>${homeNoteRows || '<tr><td colspan="4">沒有留言</td></tr>'}</table></div>
<h3 id="bottles">🍾 漂流瓶（最近 150 封，新的在上面）</h3><p class="hint">玩家在湖邊寫的信，別人撈到漂流瓶時會讀到。2 個人檢舉就自動收起來（變淡的那幾封），看過沒問題可以「放回去」。</p><div class="wrap" style="max-height:360px;overflow:auto"><table><tr><th>時間</th><th>玩家</th><th>信</th><th>狀態</th><th></th></tr>${bottleRows || '<tr><td colspan="5">還沒有人丟漂流瓶</td></tr>'}</table></div>
<h3>🎋 繪馬（最近 30 塊）</h3><div class="wrap" style="max-height:300px;overflow:auto"><table><tr><th>時間</th><th>玩家</th><th>內容</th><th></th></tr>${wishRows || '<tr><td colspan="4">沒有繪馬</td></tr>'}</table></div>
</section><section class="tab" data-tab="ban"><h3 id="bans">⛔ 停權／🔇 禁言名單</h3><div class="wrap"><table><tr><th>玩家</th><th>種類</th><th>到什麼時候</th><th>原因</th></tr>${banRows || '<tr><td colspan="4">沒有人</td></tr>'}</table></div>
</section><section class="tab" data-tab="mod"><h3>🛡️ 營地管理員（${Object.keys(mods.list).length}／${MOD_MAX} 位）</h3><p class="hint">名單上的人在遊戲裡會多出「🛡️」按鈕：刪留言（告示牌、繪馬、你帳篷的留言本、漂流瓶）、禁言 1 小時～3 天、停權 1～3 天、檢舉給你。不能管你和其他管理員；每人每天最多禁言＋停權 ${MOD_DAY_MAX} 次。發松果、重設密碼、擋網路、永久停權只有你能做。</p>
<div class="box"><input id="modq" placeholder="帳號名稱或玩家編號" size="20"> <button id="modadd">加為管理員</button></div>
<div class="wrap"><table><tr><th>管理員</th><th>加入</th><th>做過幾件</th><th>今天禁言停權</th><th></th></tr>${modListRows || '<tr><td colspan="5">還沒有管理員</td></tr>'}</table></div>
<h3>📮 檢舉箱（${repOpen} 件還沒處理）</h3><p class="hint">管理員檢舉給你的。點名字可以查他、停權、擋網路。</p><div class="wrap" style="max-height:420px;overflow:auto"><table><tr><th>時間</th><th>誰檢舉</th><th>檢舉誰</th><th>原因</th><th></th></tr>${modRepRows || '<tr><td colspan="5">沒有檢舉</td></tr>'}</table></div>
<h3>📜 管理員做過的事（最近 300 件）</h3><p class="hint">刪掉的留言 30 天內都能撤回放回去；撤回禁言、停權＝馬上解除（如果你後來又改過他的處罰，就不會動到）。</p><div class="box">只看：<select id="modf"><option value="">全部</option>${Object.entries(mods.list).map(([v, m]) => `<option value="${escH(v)}">${escH(nameOfVid(v) || m.name)}</option>`).join('')}</select></div><div class="wrap" style="max-height:520px;overflow:auto"><table><tr><th>時間</th><th>管理員</th><th>做了什麼</th><th>對誰</th><th>原因</th><th></th></tr>${modLogRows || '<tr><td colspan="6">還沒有</td></tr>'}</table></div>
</section><section class="tab" data-tab="grant"><h3>🎁 補償紀錄</h3><div class="wrap"><table><tr><th>時間</th><th>玩家</th><th>送了</th><th>備註</th></tr>${grantRows || '<tr><td colspan="4">還沒有</td></tr>'}</table></div></section></section>
<script>
(function () {
  var K = location.search, cur = '';
  var $ = function (id) { return document.getElementById(id); };
  // 📢 全營地公告
  var aTpl = '';
  document.querySelectorAll('[data-atpl]').forEach(function (b) {
    b.addEventListener('click', function () { aTpl = b.dataset.atpl; $('atext').value = b.textContent; $('atext').focus(); });
  });
  $('atext').addEventListener('input', function () { aTpl = ''; });
  // 🛡️ 管理員
  var modPost = function (u, body) {
    return fetch(u + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return alert(r.reason || '沒成功');
      location.hash = 'mod';
      location.reload();
    });
  };
  $('modadd').addEventListener('click', function () {
    var q = $('modq').value.trim();
    if (q && confirm('把 ' + q + ' 加為營地管理員？他在遊戲裡會馬上看到管理按鈕')) modPost('/api/mod', { op: 'add', q: q });
  });
  document.querySelectorAll('[data-moddel]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (confirm('移除這位管理員？他的管理按鈕會馬上消失')) modPost('/api/mod', { op: 'del', q: b.dataset.moddel });
    });
  });
  document.querySelectorAll('[data-undo]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (confirm('撤回這一筆？（刪掉的留言放回去／禁言停權解除）')) modPost('/api/modUndo', { id: Number(b.dataset.undo) });
    });
  });
  document.querySelectorAll('[data-rep]').forEach(function (b) {
    b.addEventListener('click', function () { modPost('/api/modRep', { id: Number(b.dataset.rep) }); });
  });
  $('modf').addEventListener('change', function () {
    var v = this.value;
    document.querySelectorAll('tr[data-mod]').forEach(function (tr) { tr.style.display = !v || tr.dataset.mod === v ? '' : 'none'; });
  });
  $('rpgo').addEventListener('click', function () {
    var u = $('rpu').value.trim(), pw = $('rpp').value;
    if (!u || pw.length < 6) return alert('填帳號名稱，新密碼至少 6 個字');
    if (!confirm('要把帳號 ' + u + ' 的密碼換成新的嗎？舊密碼會不能用')) return;
    fetch('/api/resetPass' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: u, pass: pw }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return alert(r.reason);
      $('rpres').textContent = '✅ ' + r.user + '（' + r.name + '）的密碼換好了';
      $('rpp').value = '';
    });
  });
  $('mzgo').addEventListener('click', function () {
    var q = $('mzq').value.trim();
    if (!q) return alert('先填玩家編號或名字');
    if (!confirm('要把迷宮存進 ' + q + ' 的第 ' + $('mzs').value + ' 格配置嗎？那一格原本的配置會被蓋掉')) return;
    fetch('/api/maze' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: q, slot: Number($('mzs').value), seed: Number($('mzseed').value) || 1 }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return alert(r.reason);
      $('mzres').textContent = '✅ 存進 ' + r.name + ' 第 ' + r.slot + ' 格：' + r.grid + '×' + r.grid + '、牆 ' + r.walls + ' 片、正確的路 ' + r.path + ' 步、死路 ' + r.deadEnds + ' 條、假餐桌 ' + r.decoys + ' 張（種子 ' + r.seed + '）' + (r.short.length ? '。還要買：' + r.short.map(function (x) { return x.name + ' ' + (x.n - x.have) + ' 件'; }).join('、') : '。背包都夠了');
    });
  });
  $('asend').addEventListener('click', function () {
    var tx = $('atext').value.trim();
    if (!tx) return alert('選一個套版，或自己打字');
    if (!confirm('發給全營地所有人？\\n\\n' + tx)) return;
    fetch('/api/announce' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aTpl ? { tpl: aTpl } : { text: tx }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return alert(r.reason);
      $('ares').textContent = '✅ 發出去了（現在有 ' + r.online + ' 個連線）';
      $('atext').value = ''; aTpl = '';
    });
  });
  // 📑 分頁（作者 11/17：網頁太長 → 一次只看一區；記在網址 # 裡，重新整理還在同一頁）
  function tab(k) {
    if (!document.querySelector('section.tab[data-tab="' + k + '"]')) k = 'on';
    document.querySelectorAll('section.tab').forEach(function (s) { s.classList.toggle('on', s.dataset.tab === k); });
    document.querySelectorAll('.tabs [data-tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === k); });
    history.replaceState(null, '', '#' + k);
  }
  document.querySelectorAll('.tabs [data-tab]').forEach(function (b) { b.onclick = function () { tab(b.dataset.tab); }; });
  tab((location.hash || '#on').slice(1));
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function show(r) {
    if (!r.ok) {
      $('card').innerHTML = '<p class="err">' + esc(r.reason) + '</p>' + (r.list ? '<ul>' + r.list.map(function (x) { return '<li><a href="#" data-q="' + esc(x.hid) + '">' + esc(x.name) + '</a> <small>' + esc(x.hid) + '　第一次來 ' + esc(x.first) + (x.on ? '　🟢 在線' : '') + '</small></li>'; }).join('') + '</ul>' : '');
      $('gbox').hidden = true;
      return;
    }
    cur = r.hid;
    $('gname').textContent = r.name + '（' + r.hid + '）';
    $('gbox').hidden = false;
    // 🏅 稱號進度：快拿到的排前面，拿到的收在後面
    var titleHtml = function (T) {
      var rate = function (x) { return x.p && x.p[1] ? Math.min(1, x.p[0] / x.p[1]) : 0; };
      var no = T.list.filter(function (x) { return !x.own; }).sort(function (a, b) { return rate(b) - rate(a); });
      var ok = T.list.filter(function (x) { return x.own; });
      return '<details style="margin:10px 0"><summary style="cursor:pointer;padding:10px 0"><b>🏅 稱號進度</b>　有 ' + ok.length + '／' + T.list.length + ' 個' + (T.wear ? '，現在戴「' + esc(T.wear) + '」' : '') + '（點開看）</summary>' +
        '<div class="wrap"><table><tr><th>稱號</th><th>進度</th><th>怎麼拿</th></tr>' + no.map(function (x) { return '<tr><td>' + x.ic + ' ' + esc(x.zh) + '</td><td>' + (x.p ? x.p[0] + '／' + x.p[1] : '—') + '</td><td>' + esc(x.how) + '</td></tr>'; }).join('') + '</table></div>' +
        '<p class="hint">✅ 已經有的：' + (ok.map(function (x) { return x.ic + esc(x.zh); }).join('、') || '還沒有') + '</p></details>';
    };
    var log = r.log.map(function (x) { return '<tr><td>' + new Date(x.at).toLocaleString('zh-TW', { hour12: false }) + '</td><td>' + esc(x.rn) + ' → ' + esc(x.fn) + '</td><td>' + (x.net ? '🏢' : '') + '</td><td>' + esc(x.r) + '</td></tr>'; }).join('');
    $('card').innerHTML = '<p>👤 <b>' + esc(r.name) + '</b>' + (r.alt ? '　🎭 作者分身' : '') + '　玩家編號 <b>' + esc(r.hid) + '</b>　帳號 <b>' + (esc(r.account) || '（沒綁）') + '</b></p>' +
      (r.names && r.names.length ? '<p class="hint">📝 改名紀錄：' + r.names.map(function (x) { return new Date(x.at).toLocaleString('zh-TW', { hour12: false }) + ' ' + esc(x.from) + ' → ' + esc(x.to); }).join('<br>') + '</p>' : '<p class="hint">📝 改名紀錄：沒有（11/18 起才開始記）</p>') +
      '<p>第一次來 ' + esc(r.first || '?') + '　🌰 ' + r.pc + '　👒 ' + r.outfits + ' 款　' + (r.tent ? '⛺ 有帳篷' : '還沒帳篷') + '　邀請成功 ' + r.refs + ' 位' + (r.by ? '　被 ' + esc(r.by) + ' 邀請來的' : '') + '</p>' +
      (r.emo ? '<p class="hint">🥚 表情彩蛋（做幾次／' + ${EGG_N} + '）：' + Object.keys(r.emo).map(function (k) { var e = r.emo[k]; return ({ dance: '💃跳舞', bow: '🙇鞠躬', jump: '🦘開心跳', cry: '😭哭哭', pray: '🙏拜拜', wave: '👋打招呼', salute: '🫡敬禮', bye: '🙋掰掰', clap: '👏拍手', heart: '💕比愛心', think: '🤔想一想' })[k] + ' ' + (e[1] ? '✅ ' + e[0] : e[0]); }).join('　') + '</p>' : '') +
      titleHtml(r.titles) +
      '<p class="hint">🐮 社牛（一天在 ' + r.social.need + ' 個不同玩家的帳篷留言）：已算 <b>' + r.social.n + '</b> 天（1 天＝營地社牛、5 天＝社牛之王）　今天 ' + r.social.today + '／' + r.social.need + (r.social.days.length ? '<br>留言本裡還看得到的（每本只留最近 30 則，所以可能比實際少）：' + r.social.days.map(function (x) { return x[0].slice(5) + ' ' + (x[1] >= r.social.need ? '✅' : '') + x[1] + ' 人'; }).join('、') : '') + '</p>' +
      (log ? '<div class="wrap"><table><tr><th>時間</th><th>邀請人 → 朋友</th><th></th><th>結果</th></tr>' + log + '</table></div>' : '<p class="hint">沒有邀請紀錄</p>') +
      '<div class="box" style="margin-top:10px"><b>🚫 處理這個人</b>　' + (r.ban ? '<span class="err">現在：' + (r.ban.t === 'ban' ? '⛔ 停權' : '🔇 禁言') + '（' + (r.ban.until ? '到 ' + new Date(r.ban.until).toLocaleString('zh-TW', { hour12: false }) : '永久') + '）' + (r.netBan ? '＋網路' : '') + '</span>' : '<span class="ok">現在：正常</span>') +
      '<br><input id="bnote" placeholder="原因（自己看的）" size="24"> <select id="bdays"><option value="1">1 天</option><option value="7">7 天</option><option value="30">30 天</option><option value="0">永久</option></select>' +
      ' <button data-ban="mute">🔇 禁言</button> <button data-ban="ban">⛔ 停權</button> <label><input type="checkbox" id="bnet"> 停權時連他的網路一起擋（不在線也行：用他最後一次上線的網路，分身也進不來）</label>' + (r.ban ? ' <button data-ban="clear">✅ 解除</button>' : '') +
      '<div class="hint">🔇 禁言：還能玩，但不能聊天、大聲公、留言、繪馬、密頻。⛔ 停權：馬上踢出去，進不來。「連網路一起擋」可以擋他開新帳號，但同一個家裡、學校的人也會一起進不來，小心用（只有他在線上時才擋得到網路）。</div></div>' +
      '<div class="box" style="margin-top:10px"><b>🎫 月票</b>　' + (r.pass ? '<span class="ok">' + (r.pass.tier === 'star' ? '✨ 星空' : '🔥 小營火') + '，到 ' + new Date(r.pass.until).toLocaleDateString('zh-TW') + (r.pass.gift ? '（後台送的）' : '') + '</span>' : '<span class="hint">沒有</span>') + '<div class="hint">給月票：下面「🎁 發補償」選「🎫 月票」，旁邊選 🏷️ 親友團（不統計）／🎁 送的／💰 有贊助（填金額，算收入）；備註會記在補償紀錄和 /stats 收入表；收回選同一項按「➖ 收回」（只扣送的天數，他自己買的不動）。</div></div>' +
      '<div class="box" style="margin-top:10px"><b>🙈 松果統計</b>　' + (r.statSkip ? '<span class="err">現在：不算進統計（親友團）</span>' : '<span class="hint">有算</span>') + ' <button id="statSkipBtn">' + (r.statSkip ? '恢復算進統計' : '不算進統計') + '</button><div class="hint">親友團、測試帳號按這個，/stats 的松果名單、人數統計就不算他（東西不會收回；再按一次恢復）。</div></div>' +
      '<div class="box" style="margin-top:10px"><b>${AUTHOR_MARK} 作者標誌</b>　' + (r.author ? '<span class="err">現在：名字前面有 ${AUTHOR_MARK}</span>' : '<span class="hint">沒有</span>') + ' <button id="authorBtn">' + (r.author ? '取消' : '標成作者') + '</button><div class="hint">標了以後，這個帳號的名字前面會有 ${AUTHOR_MARK}（頭上、聊天、大聲公都看得到），蓋過月票的 🔥／✨。重新進遊戲才會換。其他人名字裡打不了 ${AUTHOR_MARK}。</div></div>' +
      '<div class="box" style="margin-top:10px"><b>⚠️ 警告這個人</b>　' + (r.warns && r.warns.length ? '<span class="err">已警告 ' + r.warns.length + ' 次</span>' : '<span class="hint">還沒警告過</span>') +
      '<br><select id="wr"><option value="curse">罵人、說髒話</option><option value="note">亂留言</option><option value="name">名字不恰當</option><option value="spam">洗版、一直刷聊天</option><option value="other">其他（自己寫）</option></select> <input id="wnote" placeholder="其他的原因（玩家會看到）" size="22"> <label><input type="checkbox" id="wsc"> 用簡體字</label> <button data-warn="1">⚠️ 送出警告</button>' +
      '<div class="hint">他的畫面會跳出警告（5 秒後才能關）。在線上馬上跳；不在線上，下次進來時跳。他的瀏覽器是大陸的設定會自動用簡體字；勾「用簡體字」一定用簡體。</div>' +
      (r.warns && r.warns.length ? '<div class="hint">' + r.warns.map(function (x) { return new Date(x.at).toLocaleString('zh-TW', { hour12: false }) + '　' + esc(({ curse: '罵人', note: '亂留言', name: '名字', spam: '洗版', other: '其他' })[x.r] || x.r) + (x.note ? '：' + esc(x.note) : ''); }).join('<br>') + '</div>' : '') + '</div>' +
      (r.chats && r.chats.length ? '<p><b>💬 他最近說的話</b></p><div class="wrap"><table>' + r.chats.map(function (c) { return '<tr><td>' + new Date(c.at).toLocaleString('zh-TW', { hour12: false }) + '</td><td>' + esc(c.where) + '</td><td style="text-align:left">' + esc(c.text) + '</td></tr>'; }).join('') + '</table></div>' : '');
  }
  function find(q) {
    $('q').value = q;
    fetch('/api/lookup' + K + (K ? '&' : '?') + 'q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(show).catch(function () { show({ ok: false, reason: '連不到伺服器' }); });
  }
  $('find').onclick = function () { find($('q').value); };
  $('q').onkeydown = function (e) { if (e.key === 'Enter') find($('q').value); };
  // 點名字查人（卡片裡後來才出現的名字也要能點）
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-q]');
    if (a) { e.preventDefault(); if (a.dataset.q) { find(a.dataset.q); scrollTo(0, 0); } return; }
    if (e.target.id === 'statSkipBtn') {
      fetch('/api/statSkip' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: cur }) }).then(function (r) { return r.json(); }).then(function (r) { if (r.ok) show(r); else alert(r.reason); });
      return;
    }
    if (e.target.id === 'authorBtn') {
      fetch('/api/author' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: cur }) }).then(function (r) { return r.json(); }).then(function (r) { if (r.ok) show(r); else alert(r.reason); });
      return;
    }
    var b = e.target.closest('[data-ban]');
    if (b) {
      var t = b.dataset.ban, days = $('bdays').value;
      var what = t === 'clear' ? '解除' : (t === 'ban' ? '停權' : '禁言') + (days === '0' ? '（永久）' : '（' + days + ' 天）');
      if (!confirm('確定對 ' + $('gname').textContent + ' ' + what + '？')) return;
      fetch('/api/ban' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: cur, t: t, days: days, net: $('bnet') && $('bnet').checked, note: $('bnote') ? $('bnote').value : '' }) }).then(function (r) { return r.json(); }).then(function (r) { if (r.ok) show(r); else alert(r.reason); });
      return;
    }
    var wb = e.target.closest('[data-warn]');
    if (wb) {
      var wr = $('wr').value, wn = $('wnote').value;
      if (wr === 'other' && !wn.trim()) { alert('選「其他」要寫原因'); return; }
      if (!confirm('確定警告 ' + $('gname').textContent + '？')) return;
      fetch('/api/warn' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: cur, r: wr, note: wn, sc: $('wsc').checked }) }).then(function (r) { return r.json(); }).then(function (r) { if (r.ok) show(r); else alert(r.reason); });
      return;
    }
    var tb = e.target.closest('[data-tr]');
    if (tb) {
      var tx = tb.dataset.tr, src = /[ぁ-ヿ]/.test(tx) ? 'ja' : /[가-힯]/.test(tx) ? 'ko' : /[Ѐ-ӿ]/.test(tx) ? 'ru' : 'en';
      tb.disabled = true; tb.textContent = '⋯';
      fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(tx) + '&langpair=' + src + '|zh-TW').then(function (r) { return r.json(); }).then(function (d) {
        var out = d && d.responseStatus === 200 && d.responseData && d.responseData.translatedText;
        if (out) out = out.replace(/問候|问候/g, '你好'); // 💬 12/23 招呼被翻成名詞
        var em = document.createElement('div'); em.style.cssText = 'color:#9fd3ff;margin-top:4px';
        em.textContent = out ? '🌐 ' + out : '🌐 翻譯失敗，等一下再試';
        tb.after(em); tb.remove();
      }).catch(function () { tb.disabled = false; tb.textContent = '🌐'; alert('翻譯失敗，等一下再試'); });
      return;
    }
    var bt = e.target.closest('[data-btl]');
    if (bt) {
      var q = bt.dataset.btl.split(':');
      if (q[0] === 'del' && !confirm('確定刪掉這封漂流瓶？')) return;
      fetch('/api/bottle' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: q[0], k: Number(q[1]) }) }).then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) return alert(r.reason); if (q[0] === 'del') bt.closest('tr').remove(); else { bt.closest('tr').style.opacity = 1; bt.remove(); } });
      return;
    }
    var d = e.target.closest('[data-del]');
    if (d) {
      var p = d.dataset.del.split(':');
      if (!confirm('確定刪掉這一張？大家都看不到了')) return;
      fetch('/api/delNote' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: p[0], at: Number(p[1]) }) }).then(function (r) { return r.json(); }).then(function (r) { if (r.ok) d.closest('tr').remove(); else alert(r.reason); });
    }
  });
  document.querySelectorAll('[data-supdel]').forEach(function (b) {
    b.onclick = function () {
      var ban = !!b.dataset.ban;
      if (!confirm(ban ? '刪掉這則，而且這個玩家 7 天不能再寄信？' : '刪掉這則來信？')) return;
      b.disabled = true;
      fetch('/api/supportDel' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.dataset.supdel, ban: ban ? 1 : 0 }) }).then(function (r) { return r.json(); }).then(function (r) {
        if (r.ok) b.closest('tr').remove(); else { b.disabled = false; alert(r.reason); }
      });
    };
  });
  document.querySelectorAll('[data-send]').forEach(function (b) {
    b.onclick = function () {
      var ta = document.querySelector('[data-re="' + b.dataset.send + '"]');
      if (!ta.value.trim()) return;
      b.disabled = true;
      fetch('/api/supportReply' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.dataset.send, text: ta.value }) }).then(function (r) { return r.json(); }).then(function (r) {
        if (r.ok) { ta.outerHTML = '<div class="re">' + esc(ta.value) + '</div><small>剛剛回覆</small>'; b.remove(); } else { b.disabled = false; alert(r.reason); }
      });
    };
  });
  $('gtype').onchange = function () { var v = $('gtype').value; $('gout').hidden = v !== 'outfit'; $('gfurn').hidden = v !== 'furn'; $('gn').hidden = v !== 'pc'; $('gtitle').hidden = v !== 'title'; $('gpass').hidden = v !== 'pass'; $('gcount').hidden = v !== 'pass'; passAmt(); };
  // 📊 12/23 月票要不要統計：選「有贊助／有付錢」才填金額，先帶入定價
  var PRICE = ${JSON.stringify(Object.fromEntries(Object.values(PASS_PLANS).map((x) => [x.id, x.price])))};
  function passAmt() { $('gamtw').hidden = $('gtype').value !== 'pass' || $('gcount').value !== 'paid'; }
  $('gcount').onchange = passAmt;
  function defAmt() { $('gamt').value = $('gcur').value === 'usd' ? 5 : PRICE[$('gpass').value]; }
  $('gpass').onchange = defAmt;
  $('gcur').onchange = defAmt;
  $('gamt').value = PRICE[$('gpass').value];
  $('give').onclick = function () {
    var v = $('gtype').value;
    var body = { q: cur, type: v, id: v === 'outfit' ? $('gout').value : v === 'title' ? $('gtitle').value : v === 'pass' ? $('gpass').value : $('gfurn').value, n: $('gn').value, note: $('gnote').value };
    if (v === 'pass') { body.count = $('gcount').value; body.amt = Number($('gamt').value); body.cur = $('gcur').value; }
    var ask = '確定送給 ' + $('gname').textContent + '？' + (v === 'pass' ? '\\n' + $('gpass').selectedOptions[0].textContent + '\\n' + $('gcount').selectedOptions[0].textContent + (body.count === 'paid' ? ' ' + $('gcur').selectedOptions[0].textContent + ' ' + body.amt : '') : '');
    if (!confirm(ask)) return;
    $('give').disabled = true;
    fetch('/api/grant' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
      $('give').disabled = false;
      $('gmsg').innerHTML = r.ok ? '<span class="ok">✅ 送出 ' + esc(r.what) + '（玩家在線上會馬上收到通知）</span>' : '<span class="err">❌ ' + esc(r.reason) + '</span>';
      if (r.ok) show(Object.assign({ ok: true }, r.card));
    });
  };
  $('take').onclick = function () {
    var v = $('gtype').value;
    var label = v === 'pc' ? $('gn').value + ' 顆松果' : v === 'rod' ? '🎣 聖誕釣竿' : v === 'pass' ? '🎫 送的月票天數' : v === 'title' ? $('gtitle').selectedOptions[0].textContent : v === 'outfit' ? $('gout').selectedOptions[0].textContent : $('gfurn').selectedOptions[0].textContent;
    var body = { q: cur, type: v, id: v === 'outfit' ? $('gout').value : v === 'title' ? $('gtitle').value : v === 'pass' ? $('gpass').value : $('gfurn').value, n: $('gn').value, note: $('gnote').value };
    if (!confirm('確定從 ' + $('gname').textContent + ' 收回 ' + label + '？')) return;
    $('take').disabled = true;
    fetch('/api/take' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
      $('take').disabled = false;
      $('gmsg').innerHTML = r.ok ? '<span class="ok">✅ 收回 ' + esc(r.what) + '</span>' : '<span class="err">❌ ' + esc(r.reason) + '</span>';
      if (r.ok) show(Object.assign({ ok: true }, r.card));
    });
  };
  $('selfo').onclick = function () {
    var no = $('sno').value.trim();
    if (!no) return;
    fetch('/api/selfOrder' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no: no }) }).then(function (r) { return r.json(); }).then(function (r) {
      $('smsg').innerHTML = r.ok ? '<span class="ok">✅ ' + esc(r.name) + (r.usd ? ' US$' + esc(r.usd) : ' NT$' + esc(r.amt)) + '：' + (r.self ? '標成自己人了（不算收入）' : '取消了，算回收入') + '</span>' : '<span class="err">❌ ' + esc(r.reason) + '</span>';
    });
  };
  $('refund').onclick = function () {
    var no = $('rno').value.trim();
    if (!no || !confirm('確定要收回訂單 ' + no + ' 送的東西嗎？（請先在綠界退款）')) return;
    fetch('/api/refund' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no: no }) }).then(function (r) { return r.json(); }).then(function (r) {
      $('rmsg').innerHTML = r.ok ? '<span class="ok">✅ ' + esc(r.name) + (r.usd ? ' US$' + esc(r.usd) : ' NT$' + esc(r.amt)) + '：' + esc(r.what) + '</span>' : '<span class="err">❌ ' + esc(r.reason) + '</span>';
    });
  };
})();
</script></body></html>`);
});

// 💡 玩家建議：/ideas（有設 STATS_KEY 時要帶 ?key=）
// 📈 作者 11/30：玩家人數走勢圖（像股票線圖）：每一天都往回算 7 天，固定玩家、常客、來 2 天、只來 1 天各幾人
app.get('/trend', (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).send('需要密碼：/trend?key=…');
  const days = Object.keys(stats).sort();
  const vidsOf = (k) => (stats[k]?.vids ?? []).filter((v) => !statsSkip(v));
  const pts = [];
  for (let i = 6; i < days.length; i++) {
    const m = new Map();
    for (const k of days.slice(i - 6, i + 1)) for (const v of vidsOf(k)) m.set(v, (m.get(v) ?? 0) + 1);
    const c = { d: days[i], reg: 0, fan: 0, two: 0, one: 0, day: vidsOf(days[i]).length, all: m.size };
    for (const n of m.values()) {
      if (n >= 5) c.fan++;
      if (n >= 3) c.reg++;
      else if (n === 2) c.two++;
      else c.one++;
    }
    pts.push(c);
  }
  // 📅 作者 12/1「起始日期要有數據以來、每週變化，跟一週比太短」：從第一天開始，每週（週一～週日）一個點
  const wkOf = (k) => {
    const d = new Date(`${k}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  };
  const firstDay = new Map();
  const weeks = new Map();
  for (const k of days) {
    const wk = wkOf(k);
    if (!weeks.has(wk)) weeks.set(wk, { m: new Map(), nu: 0, n: 0 });
    const w = weeks.get(wk);
    w.n++;
    for (const v of vidsOf(k)) {
      w.m.set(v, (w.m.get(v) ?? 0) + 1);
      if (!firstDay.has(v)) firstDay.set(v, k), w.nu++;
    }
  }
  const wpts = [...weeks].map(([wk, w]) => {
    const c = { d: wk, days: w.n, all: w.m.size, nu: w.nu, back: w.m.size - w.nu, reg: 0, fan: 0 };
    for (const n of w.m.values()) {
      if (n >= 3) c.reg++;
      if (n >= 5) c.fan++;
    }
    return c;
  });
  res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>玩家走勢</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px;max-width:1100px;margin:auto}h2{margin:6px 0}h3{color:#ffb46b;margin:22px 0 6px}p{opacity:.75;font-size:13px;margin:4px 0}.card{background:#2a211c;border-radius:12px;padding:12px 14px;margin:10px 0;position:relative}.lg{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;margin:4px 0 6px}.lg span{display:inline-flex;align-items:center;gap:6px}.lg i{width:14px;height:4px;border-radius:2px;display:inline-block}svg{width:100%;height:auto;display:block}.tip{position:absolute;pointer-events:none;background:#120e0c;border:1px solid #4a3a30;border-radius:8px;padding:6px 9px;font-size:12px;white-space:nowrap;display:none}.nums{display:flex;flex-wrap:wrap;gap:10px}.nums div{background:#1d1714;border-radius:10px;padding:8px 12px;min-width:110px}.nums b{font-size:22px;display:block}.nums small{opacity:.7}</style></head>
<body>${staffNav(req, 'trend')}<h2>📈 玩家走勢</h2>
<h3>📅 每週變化（從有資料的第一週開始）</h3>
<p>每一個點＝一週（週一～週日）。「新朋友」＝那週第一次來；「回來的人」＝以前來過、那週又來。還沒過完的這週先不畫，避免看起來像掉下去。</p>
<div class="nums" id="wnums"></div>
<div class="card" id="w1"></div>
<h3>📆 每天的走勢（往回 7 天的算法）</h3>
<p>每一個點＝那天往回算 7 天（跟統計頁「固定玩家」同一種算法），所以每天都有一個點，看起來像股票線。不算作者和自己人。虛線是每週一。</p>
<h3>👥 固定玩家・常客・來 2 天</h3><div class="card" id="c1"></div>
<h3>🚶 只來 1 天・7 天內來過的人・當天來的人</h3><p>「只來 1 天」很多是路過看看的新朋友；這條往上、固定玩家也跟著往上，代表新朋友有留下來。</p><div class="card" id="c2"></div>
<script>
var P=${JSON.stringify(pts)};var WK=${JSON.stringify(wpts)};
var S1=[['reg','來 3 天以上（固定玩家）','#ffb46b'],['fan','其中 5 天以上（常客）','#ff6b6b'],['two','來 2 天','#7ec8e3']];
var S2=[['one','只來 1 天','#b39ddb'],['all','7 天內來過的人','#9fe39f'],['day','當天來的人','#f5e6d3']];
function nums(){var n=document.getElementById('wnums');if(!WK.length){n.innerHTML='<div>還沒有資料</div>';return;}
 var full=WK.filter(function(w){return w.days>=7;});var a=full[full.length-1]||WK[WK.length-1],b=full[full.length-2],f=WK[0];
 var df=function(v,o,lab){if(o==null)return '';var d=v-o;return '<small style="display:block;color:'+(d>0?'#9fe39f':d<0?'#ff9f8a':'#aaa')+'">'+(d>0?'↑':d<0?'↓':'＝')+(d?Math.abs(d):'')+'　'+lab+'</small>';};
 n.innerHTML='<div style="min-width:100%;background:none;padding:0 2px"><small>最近一整週：'+a.d.slice(5).replace('-','/')+' 起</small></div>'+[['all','那週來過的人'],['nu','新朋友'],['back','回來的人'],['reg','來 3 天以上']].map(function(x){return '<div><small>'+x[1]+'</small><b>'+a[x[0]]+'</b>'+df(a[x[0]],b&&b[x[0]],'比上週')+df(a[x[0]],f!==a?f[x[0]]:null,'比第一週')+'</div>';}).join('');}
function chart(id,S,P,wk){P=P||window.P;var el=document.getElementById(id);if(P.length<2){el.innerHTML='<p>資料還不夠畫圖（要兩個點以上）</p>';return;}
 var W=1000,H=300,L=40,R=12,T=10,B=34,max=1;P.forEach(function(p){S.forEach(function(s){max=Math.max(max,p[s[0]]);});});
 var step=Math.pow(10,Math.floor(Math.log10(max)));var nice=Math.ceil(max/step)*step;if(nice/step<=2)step/=2;max=nice;
 var x=function(i){return L+(W-L-R)*i/(P.length-1);},y=function(v){return T+(H-T-B)*(1-v/max);};
 var g='';for(var v=0;v<=max;v+=step){g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#3a2e27"/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" fill="#b9a898" font-size="11" text-anchor="end">'+v+'</text>';}
 P.forEach(function(p,i){var wd=new Date(p.d+'T00:00:00+08:00').getUTCDay();var dt=new Date(p.d+'T12:00:00+08:00');if(wk?(P.length<=16||i%Math.ceil(P.length/12)===0):dt.getDay()===1){g+='<line x1="'+x(i)+'" x2="'+x(i)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="#4a3a30" stroke-dasharray="3 4"/><text x="'+x(i)+'" y="'+(H-B+16)+'" fill="#b9a898" font-size="11" text-anchor="middle">'+p.d.slice(5).replace('-','/')+'</text>';}});
 var lines=S.map(function(s){var d=P.map(function(p,i){return (i?'L':'M')+x(i).toFixed(1)+' '+y(p[s[0]]).toFixed(1);}).join('');var last=P[P.length-1];return '<path d="'+d+'" fill="none" stroke="'+s[2]+'" stroke-width="2.5" stroke-linejoin="round"/><circle cx="'+x(P.length-1)+'" cy="'+y(last[s[0]])+'" r="4" fill="'+s[2]+'"/>';}).join('');
 el.innerHTML='<div class="lg">'+S.map(function(s){return '<span><i style="background:'+s[2]+'"></i>'+s[1]+'</span>';}).join('')+'</div><svg viewBox="0 0 '+W+' '+H+'">'+g+lines+'<line id="'+id+'h" y1="'+T+'" y2="'+(H-B)+'" stroke="#f5e6d3" stroke-opacity=".35" style="display:none"/><rect x="'+L+'" y="'+T+'" width="'+(W-L-R)+'" height="'+(H-T-B)+'" fill="transparent"/></svg><div class="tip"></div>';
 var svg=el.querySelector('svg'),tip=el.querySelector('.tip'),hl=el.querySelector('#'+id+'h');
 svg.addEventListener('pointermove',function(e){var r=svg.getBoundingClientRect();var px=(e.clientX-r.left)*W/r.width;var i=Math.round((px-L)/(W-L-R)*(P.length-1));i=Math.max(0,Math.min(P.length-1,i));var p=P[i];
  hl.setAttribute('x1',x(i));hl.setAttribute('x2',x(i));hl.style.display='';tip.style.display='block';tip.innerHTML='<b>'+p.d+'</b>'+(wk?' 這週'+(p.days<7?'（還沒過完）':''):'（往回 7 天）')+'<br>'+S.map(function(s){return '<span style="color:'+s[2]+'">●</span> '+s[1]+'：<b>'+p[s[0]]+'</b>';}).join('<br>');
  var tx=(x(i)/W)*r.width;tip.style.left=Math.min(r.width-tip.offsetWidth,Math.max(0,tx+12))+'px';tip.style.top='40px';});
 svg.addEventListener('mouseleave',function(){tip.style.display='none';hl.style.display='none';});}
var SW=[['all','那週來過的人','#9fe39f'],['back','回來的人','#ffb46b'],['nu','新朋友','#7ec8e3'],['reg','來 3 天以上','#ff6b6b']];
nums();chart('w1',SW,WK.filter(function(w,i){return i<WK.length-1||w.days>=7;}),1);chart('c1',S1);chart('c2',S2);
</script></body></html>`);
});
app.get('/ideas', (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).send('需要密碼：/ideas?key=…');
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rows = [...ideas].reverse().map((i) => `<div class="i"><b>${esc(i.n)}</b><small>${new Date(i.at).toLocaleString('zh-TW', { timeZone: STATS_TZ })}</small><p>${esc(i.t)}</p></div>`).join('');
  res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>玩家建議</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px;max-width:720px;margin:auto}.i{padding:10px 12px;margin:8px 0;border-radius:10px;background:#2a211c}.i b{color:#ffb46b}.i small{opacity:.6;margin-left:8px}.i p{margin:6px 0 0;white-space:pre-wrap}</style></head>
<body>${staffNav(req, 'ideas')}<h2>💡 玩家建議（${ideas.length} 則）</h2>${rows || '<p>還沒有建議</p>'}</body></html>`);
});

// 備份：/api/backup（有設 STATS_KEY 時要帶 ?key=），下載所有留言、繪馬、石塔、排行、統計
app.get('/api/backup', (req, res) => {
  if (process.env.STATS_KEY && req.query.key !== process.env.STATS_KEY) return res.status(403).send('需要密碼：/api/backup?key=…');
  res.setHeader('Content-Disposition', `attachment; filename="cozy-backup-${dayKey()}.json"`);
  res.json({ notes: shared.notes, wishes: shared.wishes, cairns: shared.cairns, cairnLog, board: shared.board, tree, players, stats, ideas, museum, homes });
});

app.get('/api/health', (_req, res) => {
  const summary = {};
  for (const c of channels.values()) {
    summary[c.ch] = { players: chCount(c), fuel: Math.round(c.fuel) };
    for (const [id, r] of c.rooms) summary[c.ch][id] = r.players.size;
  }
  res.json({ ok: true, awake: awakeText(), since: new Date(BOOT_AT).toISOString(), storage: storage.status, channels: summary });
});

// 🔥 營火月票：帶玩家去綠界付款（自動送出表單）
app.get('/api/pay/go/:no', (req, res) => {
  const no = String(req.params.no);
  const o = orders[no];
  if (!o || o.status !== 'new') return res.status(404).send('找不到這筆訂單，請回遊戲重新按一次購買');
  const proto = req.headers['x-forwarded-proto']?.split(',')[0] || req.protocol;
  const base = `${proto}://${req.headers.host}`;
  const params = {
    MerchantID: ECPAY.id,
    MerchantTradeNo: no,
    MerchantTradeDate: taipeiTime(new Date(o.at)),
    PaymentType: 'aio',
    TotalAmount: String(o.amt),
    TradeDesc: o.kind === 'sponsor' ? 'CozyCampfire support' : 'CozyCampfire monthly pass',
    ItemName: o.kind === 'sponsor' ? SPONSOR.item : o.upgrade ? '營火月票・升級星空（補差價）' : PASS_PLANS[o.plan]?.item ?? (PASS_TIERS[o.tier] ?? PASS).item,
    ReturnURL: `${base}/api/pay/notify`,
    ChoosePayment: 'ALL',
    EncryptType: '1',
    ClientBackURL: `${base}/?paid=${no}`,
    CustomField1: homeId(o.vid),
  };
  params.CheckMacValue = ecpayMac(params);
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  res.set('Cache-Control', 'no-store');
  res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>前往綠界付款</title></head>
<body style="font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;text-align:center;padding:40px 16px">
<p>🔥 正在前往綠界付款頁⋯</p>
<form id="f" method="post" action="${ECPAY_URL}">${Object.entries(params).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('')}
<button type="submit" style="margin-top:16px;padding:10px 20px;border:none;border-radius:999px;background:#f08a3c;font-size:16px">如果沒有自動跳轉，請按這裡</button></form>
<script>document.getElementById('f').submit();</script></body></html>`);
});
// 綠界付款結果通知（伺服器對伺服器）：驗證檢查碼，付款成功就自動開通
app.post('/api/pay/notify', express.urlencoded({ extended: false }), (req, res) => {
  const b = req.body ?? {};
  if (!b.CheckMacValue || ecpayMac(b) !== String(b.CheckMacValue).toUpperCase()) {
    console.warn('[月票] 檢查碼不對，忽略這個通知');
    return res.send('0|CheckMacValue Error');
  }
  const o = orders[b.MerchantTradeNo];
  if (!o) {
    if (b.RtnCode === '1') console.warn(`[月票] ⚠️ 收到付款成功、但找不到訂單（可能太舊被清掉）：${b.MerchantTradeNo} 金額 ${b.TradeAmt} 綠界 ${b.TradeNo} 玩家 ${b.CustomField1 ?? ''}，請手動補`);
    return res.send('1|OK');
  }
  if (b.RtnCode === '1' && o.status !== 'paid') {
    if (Number(b.TradeAmt) !== o.amt) {
      console.warn('[月票] 金額不符', b.MerchantTradeNo, b.TradeAmt);
      return res.send('1|OK');
    }
    o.status = 'paid';
    o.paidAt = Date.now();
    o.pay = String(b.PaymentType ?? '').slice(0, 40);
    o.ecpay = String(b.TradeNo ?? '').slice(0, 40);
    o.sim = b.SimulatePaid === '1'; // 綠界後台的「模擬付款」
    saveJson('orders.json', orders);
    if (!o.sim || !ECPAY.prod) fulfillOrder(o);
  } else if (b.RtnCode !== '1') {
    o.last = `${b.RtnCode}:${String(b.RtnMsg ?? '').slice(0, 60)}`; // ATM、超商代碼取號成功，還沒付款
    saveJson('orders.json', orders);
  }
  res.send('1|OK');
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  allowRequest: (_req, cb) => cb(null, !handover.closed), // 🤝 交棒後不收新連線（玩家畫面會一直自動重試，連到新機器）
  cors: { origin: true },
  // 11/07：原本 10 秒問一次、8 秒沒回就斷，太嚴格。免費主機偶爾卡一兩秒、手機網路晃一下，
  // 就會讓好幾個人同時斷線（11/6 20:47 那次）。改回 socket.io 的預設值，比較能撐過短暫的卡頓。
  pingInterval: 25000,
  pingTimeout: 20000,
  // 省流量：WebSocket 訊息先壓縮再送（位置更新很多是重複的字，壓縮效果好）
  // 🧠 12/18 作者勾 B：壓縮變輕（免費主機只有 0.1 顆 CPU，壓縮跟不上就排隊堆在底層）
  //   等級 6→1（最快、檔案大一點點）、memLevel 7→4（每個連線的壓縮暫存 64KB→8KB）、同時最多 2 個在壓縮（原本 10 個，一起搶 CPU 又各占暫存）
  //   ⚠️ 不要改 serverNoContextTakeover（12/17 測過更糟）
  perMessageDeflate: { threshold: 1024, zlibDeflateOptions: { level: 1, memLevel: 4 }, concurrencyLimit: 2 },
});

// 🔎 12/18 記憶體爆掉偵查（只加紀錄、不改玩法；docs/記憶體問題_交接.md）
//   懷疑 1：主機算太慢 → 要送給玩家的資料（壓縮後才送）排隊塞在底層
//   懷疑 2：一群人同時進場 → 每人一大包初始資料同時壓縮
//   這裡每 5 秒量：卡頓（主機忙不過來會變大）、CPU 用量、被主機限速幾毫秒、送出幾則多少 KB、等著送出的資料（所有玩家加總／最多的那一個）
const loopLag = monitorEventLoopDelay({ resolution: 20 });
loopLag.enable();
const CG_CPU = ['/sys/fs/cgroup/cpu.stat', '/sys/fs/cgroup/cpu/cpu.stat', '/sys/fs/cgroup/cpu,cpuacct/cpu.stat'].find((f) => fs.existsSync(f));
const cgThrottleMs = () => {
  try {
    const s = fs.readFileSync(CG_CPU, 'utf8');
    const us = s.match(/throttled_usec (\d+)/);
    if (us) return Number(us[1]) / 1000;
    const ns = s.match(/throttled_time (\d+)/);
    if (ns) return Number(ns[1]) / 1e6;
  } catch {}
  return null;
};
{
  // 開機記一次：免費方案實際分到多少 CPU（cpu.max「配額 週期」，例：10000 100000＝0.1 顆）、容器記憶體上限
  const rd = (f) => {
    try {
      return fs.readFileSync(f, 'utf8').trim();
    } catch {
      return null;
    }
  };
  const quota = rd('/sys/fs/cgroup/cpu.max') ?? [rd('/sys/fs/cgroup/cpu/cpu.cfs_quota_us'), rd('/sys/fs/cgroup/cpu/cpu.cfs_period_us')].filter(Boolean).join(' ');
  const memMax = rd('/sys/fs/cgroup/memory.max') ?? rd('/sys/fs/cgroup/memory/memory.limit_in_bytes');
  const q = String(quota || '').split(/\s+/);
  const cpuTxt = !quota ? '不明' : q[0] === 'max' || q[0] === '-1' ? '沒限制' : `${(Number(q[0]) / Number(q[1] || 100000)).toFixed(2)} 顆（${quota}）`;
  const memTxt = !memMax ? '不明' : /^\d+$/.test(memMax) && Number(memMax) < 1e13 ? `${Math.round(Number(memMax) / 1e6)}MB` : '沒限制';
  console.log(`[記憶體] 主機實際分到的 CPU：${cpuTxt}｜容器記憶體上限：${memTxt}｜限速紀錄：${CG_CPU ? '有' : '無'}`);
}
let out5 = { pk: 0, b: 0 }; // 這 5 秒送出（壓縮前）
let sum5m = { pk: 0, b: 0, lagMax: 0, cpu: 0, n: 0, thr: 0, qMax: 0, jn: 0, jKB: 0, jMax: 0 }; // 5 分鐘合計（印在 [記憶體] 那裡）
let cpuLast = process.cpuUsage();
let cpuAt = Date.now();
let thrLast = cgThrottleMs();
let joining = 0; // 3 秒內剛進場的人數
io.engine.on('connection', (conn) => {
  conn.on('packetCreate', (p) => {
    if (p.type !== 'message') return;
    const n = typeof p.data === 'string' ? Buffer.byteLength(p.data) : (p.data?.byteLength ?? 0);
    out5.pk++;
    out5.b += n;
    if (conn._joinB != null) conn._joinB += n;
  });
});
diagNet = () => {
  const lag = Math.round(loopLag.max / 1e6);
  const p99 = Math.round(loopLag.percentile(99) / 1e6);
  loopLag.reset();
  const now = Date.now();
  const cu = process.cpuUsage(cpuLast);
  cpuLast = process.cpuUsage();
  const cpu = Math.round(((cu.user + cu.system) / 1000 / Math.max(1, now - cpuAt)) * 100);
  cpuAt = now;
  const thrNow = cgThrottleMs();
  const thr = thrNow != null && thrLast != null ? Math.round(thrNow - thrLast) : null;
  thrLast = thrNow;
  // 等著送出的資料：wsKB＝底層排隊（含等壓縮）；wbuf＝還沒交給底層的則數；stuck＝上一批還沒送完的人
  let wsB = 0;
  let maxB = 0;
  let wbuf = 0;
  let stuck = 0;
  let n = 0;
  for (const c of Object.values(io.engine.clients)) {
    n++;
    wbuf += c.writeBuffer?.length ?? 0;
    if (c.transport?.name !== 'websocket') continue;
    if (!c.transport.writable) stuck++;
    const b = c.transport.socket?.bufferedAmount ?? 0;
    wsB += b;
    if (b > maxB) maxB = b;
  }
  const qKB = Math.round(wsB / 1024);
  const outKB = Math.round(out5.b / 1024);
  const s = sum5m;
  s.pk += out5.pk;
  s.b += out5.b;
  s.lagMax = Math.max(s.lagMax, lag);
  s.cpu += cpu;
  s.n++;
  s.thr += thr ?? 0;
  s.qMax = Math.max(s.qMax, qKB);
  const text = `卡頓最高 ${lag}ms（99% ${p99}ms）、CPU ${cpu}%${thr != null ? `、被限速 ${thr}ms` : ''}｜5 秒送出 ${out5.pk} 則 ${outKB}KB｜等著送：${qKB}KB（最多的一人 ${Math.round(maxB / 1024)}KB）、還沒交出 ${wbuf} 則、塞住 ${stuck}/${n} 人｜剛進場 ${joining} 人`;
  out5 = { pk: 0, b: 0 };
  return { text, lag, qKB };
};
/** 5 分鐘合計（[記憶體] 那裡印），印完歸零 */
const diag5mText = () => {
  const s = sum5m;
  sum5m = { pk: 0, b: 0, lagMax: 0, cpu: 0, n: 0, thr: 0, qMax: 0, jn: 0, jKB: 0, jMax: 0 };
  return `[記憶體] 這 5 分鐘：送出 ${s.pk} 則 ${Math.round(s.b / 1e6)}MB、卡頓最高 ${s.lagMax}ms、CPU 平均 ${s.n ? Math.round(s.cpu / s.n) : 0}%、被限速 ${(s.thr / 1000).toFixed(1)} 秒、等著送最多 ${s.qMax}KB｜進場 ${s.jn} 人（3 秒內送出平均 ${s.jn ? Math.round(s.jKB / s.jn) : 0}KB、最多 ${s.jMax}KB）`;
};
/** 進場偵查：進場後 3 秒內送給他多少資料、rss 變多少；大包、rss 跳很多、同時 3 人以上進場、或 rss 已超過 250MB 才印單行，其他只算進 5 分鐘合計 */
const joinProbe = (socket, name) => {
  const conn = socket.conn;
  const r0 = process.memoryUsage.rss();
  conn._joinB = 0;
  joining++;
  const together = joining;
  setTimeout(() => {
    joining--;
    const kb = Math.round((conn._joinB ?? 0) / 1024);
    conn._joinB = null;
    const r1 = process.memoryUsage.rss();
    const d = Math.round((r1 - r0) / 1e6);
    sum5m.jn++;
    sum5m.jKB += kb;
    sum5m.jMax = Math.max(sum5m.jMax, kb);
    if (kb >= 100 || d >= 10 || together >= 3 || r1 > 250e6) {
      console.log(`[進場] ${String(name ?? '').slice(0, 8) || '?'}：3 秒內送出 ${kb}KB、rss ${Math.round(r0 / 1e6)}→${Math.round(r1 / 1e6)}MB（${d >= 0 ? '+' : ''}${d}）、同時進場 ${together} 人`);
    }
  }, 3000).unref();
};
/** 網頁切到背景的玩家放在這個房間：不送別人的走動（掛機只算松果，不傳畫面資料） */
const BG = 'bg';
/** 居民（NPC）的位置每幾次廣播才送一次：20Hz ÷ 4 ＝ 每秒 5 次，看起來一樣順，流量少很多 */
const NPC_EVERY = 4;
let tickNo = 0;

// ---------- 小工具 ----------
const num = (v, min, max, fallback = 0) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};
const homeLays = createHomeLayouts({ io, homes, players, num, junk: JUNK, fixDine, publicHome, bump, saveJson: (f, d) => saveJson(f, d) }); // 💾 12/7 帳篷配置存檔
const rpTx = createRpThanks({ io, players, totals, saveJson, socketsOf, isAuthorVid }); // 🧧 12/7 謝謝金主、這週大方的人
const campHome = createCampHome({ homes, players, passTier, saveJson, io, homeId, publicHome, cleanNameText });
/** 👒 12/23 試衣間：現在月票買得到哪些造型（跟 passMonthInfo 同一個算法） */
const passLooksNow = () => {
  if (!PASS_ON) return [];
  const t = process.env.PASS_MONTH_TEST;
  return passMonthLooks(OUTFITS, t || passLookMonth(isOpen({ from: '2026-11-27' }) && dayKey() < '2026-11-27' ? '2026-11-27' : dayKey()), isOpen);
};
const fitting = createFitting({
  OUTFIT_BY_ID, OUTFIT_SLOTS, isOpen, isAuthor: isAuthorW, colsOf: outfitColsOf, passLooks: passLooksNow,
  hasPass: (w, vid) => !!passTier(w) || isAuthorW(w, vid),
  bought: (o, pass) => {
    if (!pass) return bump(`fwear_${o.id}`);
    const d = today();
    d.passBuy ??= {};
    d.passBuy[o.id] = (d.passBuy[o.id] ?? 0) + 1;
  },
});
const titles = createTitles({ io, players, saveJson, socketsOf }); // 🏅 12/7 稱號櫃（handlers/titles.js；12/11 開）
const staffThreads = asObject(await storage.load('staffchat.json')); // 💬 12/9 作者私訊玩家的對話
const staffChat = createStaffChat({ io, players, keyOk, escH, staffNav, socketsOf, homeId, nameOfVid, findVid, ROOM_DEFS, chatLog, logChat, saveJson, threads: staffThreads, pushBadge, dms, pairKey, authorVid: () => (campMeta.author && players[campMeta.author] ? campMeta.author : null), staffName: () => (campMeta.author && players[campMeta.author] ? `${AUTHOR_MARK} ${nameOfVid(campMeta.author)}` : STAFF_NAME) }); // 12/9 作者：用遊戲裡的名字（T）
app.get('/admin/chat', (q, s) => staffChat.page(q, s)), app.post('/api/staffChat', express.json(), (q, s) => staffChat.api(q, s));
const weekPick = createWeekPick({ players, saveJson, grantOutfit, giveTo, MAKEUP_ORDER, WEEKLY_DUP_PC });
const aquaCage = createAquaCage({ players, saveJson, discover, passTier, isAuthorW, giveTo }); // 🪤 12/11 水底籠子
const nightWater = createNightWater({ channels, io, key, players, saveJson, discover, giveTo }); // 🔦 12/11 夜間照水
setInterval(nightWater.tick, 5000);
const lampBugs = createLampBugs({ totals, saveJson, boost: (ty) => (ty === 'fruit' && sqOn() ? 'acorn' : todaySpecial().gather) }); // 🔦 2/22 迷霧森林照蟲（🐿️ 松鼠搗蛋那幾天橡實多一些）
const treasureMap = createTreasureMap({ dayKey: () => dayKey() }); // 🗺️ 1/25
const rides = createRideCarry({ io }); // 🚲🚙 12/31 載人跨區不掉人
const cocoa = createCocoa({ io, players, dayKey: () => dayKey(), save: () => saveJson('players.json', players), bump: (k) => bump(k), socketsOf: (v) => socketsOf(v), titled: (s, w) => titles.check(s, w),
  /** 🐻 同一個地方的熊老闆（不在就 null） */
  bearOf: (rk) => {
    for (const c of channels.values()) if (c.merchant?.n.room && key(c.ch, c.merchant.n.room) === rk) return c.merchant.n.id;
    return null;
  },
  residentsOf: (rk) => [...channels.values()].find((c) => key(c.ch, 'forest_main') === rk)?.residents ?? null, // 🏕️ 露露、小橡
  giveMug: (vid) => {
    const h = (homes[vid] ??= newHome());
    h.inv.mug = (h.inv.mug ?? 0) + 1;
    saveJson('homes.json', homes);
    for (const s of socketsOf(vid)) s.emit('cocoaMug', { home: publicHome(h) });
  },
}); // ☕ 12/31 請新朋友喝熱可可
const hands = createHandHold({ io, bump: (k) => bump(k) }); // 🤝 12/26 牽手（最多 20 個人一串）
const squirrels = createSquirrels({ io, players, totals, saveJson, dayKey: () => dayKey(), hands, bump: (k) => bump(k), onGot: (vid) => titleCheckVid(vid), isEmpty: (rk) => !io.sockets.adapter.rooms.get(rk)?.size }); // 🐿️ 4/2 松鼠搗蛋
setInterval(squirrels.tick, 1000);
const eggFest = createEggFest({ io, players, totals, saveJson, dayKey: () => dayKey(), nameOf: (v) => nameOfVid(v), bump: (k) => bump(k), notify: (v, by, e) => { awayLog(v, 'egg', by); for (const s of socketsOf(v)) s.emit('egFound', { name: nameOfVid(by), ...e }); }, gift: (v) => giveQuestFurn(v, 'egg_stand') }); // 🥚 3/26～28 彩蛋節
setInterval(eggFest.tick, 8000);
const chick = createChick({ io, players, homes, newHome, saveJson, dayKey: () => dayKey(), homeId, publicHome, clean: cleanNameText, bump: (k) => bump(k) }); // 🐣
setInterval(chick.tick, 10000);
const parrots = createParrots({ dayKey: () => dayKey() }); // 🦜 3/15
const potHat = createPotHat(); // 🪴 5/1
const flowerCart = createFlowerCart({ dayKey: () => dayKey() }); // 💐 5/1
const fruitTrees = createFruitTrees({ dayKey: () => dayKey() }); // 🌳 3/15
const octo = createOctopus({ channels, io, key, players, saveJson, discover, giveTo }); // 🐙 12/12 章魚壺
setInterval(octo.tick, 5000);
const ctTitles = createCustomTitles({ io, players, totals, saveJson, translate, keyOk, escH, staffNav, socketsOf, titles, findVid, findByName, homeId, nameOfVid, logGrant: (vid, what, note) => {
  // 🎁 12/9 自訂稱號頁一次頒發：一樣記在補償紀錄
  grants.push({ at: Date.now(), hid: homeId(vid), name: nameOfVid(vid), what, note });
  if (grants.length > 300) grants.splice(0, grants.length - 300);
  saveJson('grants.json', grants);
} });
app.get('/admin/titles', (q, s) => ctTitles.page(q, s)), app.post('/api/titleDef', express.json(), (q, s) => ctTitles.api(q, s));
/** 🔮 12/7 作者「喜歡在營火跳舞＋拜拜看彩色營火、魔法陣，給個教派愛好者之類的稱號」：一起觸發的人各 +1（推上去之後才開始算） */
/** 🎣 12/12 釣蝦場用：幫某個玩家的稱號計數 +1（週冠軍、比賽贏了：不一定是自己） */
const cntUp = (vid, k) => {
  const w = vid && players[vid];
  if (!w) return;
  (w.cnt ??= {})[k] = (w.cnt[k] ?? 0) + 1;
  saveJson('players.json', players);
  titleCheckVid(vid);
};
const shrimp = createShrimpPond({ players, saveJson, campMeta, saveCamp, discover, giveTo, cntUp, io, key, channels }); // 🎣 12/12 釣蝦場（1/15 開）
const riteDone = (sids) => {
  for (const sid of new Set(sids)) {
    const vid = io.sockets.sockets.get(sid)?.data.vid;
    const w = vid && players[vid];
    if (!w) continue;
    (w.cnt ??= {}).rite = (w.cnt.rite ?? 0) + 1;
    titleCheckVid(vid);
  }
  saveJson('players.json', players);
};
/** 🏅 不在連線裡面的地方（桌遊、晚上小活動結束）：這個人每台裝置都檢查一次 */
const titleCheckVid = (vid) => {
  const w = players[vid];
  if (w) for (const s of socketsOf(vid)) titles.check(s, w);
};

/** 🪄 作者的名字前面加魔法棒（只有 /admin 標成作者的帳號；名字裡不能自己打 🪄；🏕️ 是營地居民用的） */
const authorName = (p) => (p?.vid && players[p.vid]?.author ? `${AUTHOR_MARK} ${p.name}` : p?.name ?? '');
function cleanName(raw) {
  const name = cleanNameText(raw); // 📝 作者 11/22：名字不能放符號、表情（月票 🔥✨、作者 🪄 才看得出來；舊名字下次進來會被清掉）
  return name || `旅人${Math.floor(Math.random() * 900 + 100)}`;
}

/** 傳給前端的精簡狀態陣列：[x, z, rotationY, actionState, doneness, extra（舉起的魚）] */
const packState = (p) => [
  Math.round(p.x * 100) / 100,
  Math.round(p.z * 100) / 100,
  Math.round(p.ry * 1000) / 1000,
  p.a,
  Math.round(p.d * 100) / 100,
  p.e | 0,
  p.zz | 0, // 😴 打瞌睡（舊版前端只讀前 6 格，不受影響）
];

/** 🧧 撒松果的人：金松果冠戴到幾點、今天名字前有沒有 🧧 */
const rpPublic = (p) => {
  const r = p?.vid ? players[p.vid]?.rp : null;
  if (!r) return {};
  return { rp: r.until > Date.now() ? r.until : undefined, rpd: r.d === dayKey() ? 1 : undefined };
};
/** 🧧 每個房間（分流:地方）同時只能有一包在搶 */
const rpPacks = new Map();
/** 🧧 同一個分流的所有人（不管在哪個地方） */
const rpChanSockets = (ch) => [...io.sockets.sockets.values()].filter((s) => [...s.rooms].some((r) => r.startsWith(`${ch}:`)));
const rpCan = (s2, pack) => {
  const w2 = s2.data.vid ? players[s2.data.vid] : null;
  if (s2.id === pack.by) return 'self';
  if (!w2) return 'new'; // 還沒有存檔（連線剛進來）
  return 'ok'; // 12/5 施工區 1：不分天數、沒有每日上限，大家都能搶
};
/** 開搶前那段（特效＋倒數）的訊息：時間照現在剩多少算 */
const rpStartMsg = (pack, s2) => {
  const now = Date.now();
  return { phase: 'start', id: pack.id, by: pack.by, name: pack.name, n: pack.n, tt: pack.tt, showMs: Math.max(0, pack.showAt + RP.showMs - now), inMs: Math.max(0, Math.min(RP.countdownMs, pack.start - Math.max(now, pack.showAt + RP.showMs))), grabMs: Math.max(0, pack.end - Math.max(now, pack.start)), can: rpCan(s2, pack) };
};
const rpCallMsg = (pack) => ({ phase: 'call', id: pack.id, by: pack.by, name: pack.name, n: pack.n, tt: pack.tt, ch: pack.ch, endsIn: Math.max(0, pack.showAt - Date.now()) });
/** 剛換地方、剛進分流：補發撒松果的消息 */
function rpCatchUp(sock, ch, rk) {
  const now = Date.now();
  for (const pack of rpPacks.values()) {
    if (pack.ch !== ch) continue;
    if (now < pack.showAt) sock.emit('rp', rpCallMsg(pack));
    else if (rk === pack.room && now < pack.end) sock.emit('rp', rpStartMsg(pack, sock));
  }
}

const publicInfo = (p) => ({ cf: (p.vid && cocoa.left(players[p.vid])) || undefined, hd: p.hd || undefined, hk: p.hk, ht: p.ht, id: p.id, name: p.name, fur: p.fur, sp: p.sp, tl: p.tl || undefined, er: p.er || undefined, rw: p.rw, ot: p.ot, oc: p.oc, pb: p.pb, rd: p.rd || undefined, sr: p.sr || undefined, sn: (p.sr && p.sn) || undefined, spk: p.spk || undefined, dk: p.dk > Date.now() ? p.dk : undefined, bg: p.bg?.[2] > Date.now() ? p.bg : undefined, pt: (p.vid && parrots.pub(players[p.vid])) || undefined, ow: p.ow > Date.now() ? p.ow : undefined, ...rpPublic(p), ti: p.vid ? titles.tiOf(players[p.vid]) : undefined, eg: p.eg || undefined, nys: p.nys || undefined, wk: open1204() ? wkRank(p.vid) || undefined : undefined, s: packState(p) }); // dk：🦆 小鴨跟到幾點

/** 某個分流的某個房間，給新進玩家的完整資料 */
function roomSnapshot(c, rid, selfId) {
  const r = c.rooms.get(rid);
  const id = baseRoom(rid); // 帳篷營地的各區（campground@1…）對前端來說都是 campground
  return {
    ch: c.ch,
    room: id,
    zone: campZoneOf(rid),
    fuel: c.fuel,
    song: r.song,
    board: id === 'lake_dock' || id === 'forest_main' ? boardAll() : undefined,
    wishes: id === 'forest_main' ? liveNotes(recent(shared.wishes, MAX_WISHES)) : undefined,
    notes: id === 'forest_main' ? liveNotes(recent(shared.notes, MAX_NOTES)) : undefined,
    cairns: id === 'forest_main' ? liveCairns() : undefined,
    cairnLog: id === 'forest_main' ? publicCairnLog() : undefined,
    tree: id === 'forest_main' ? liveVN(tree) : undefined,
    museum: id === 'forest_main' ? liveMuseum() : undefined,
    treasures: id === 'forest_main' ? publicTreasures(c) : undefined,
    trash: PLACE_OF_ROOM[id] ? publicTrash(c, PLACE_OF_ROOM[id]) : undefined,
    areas: id === 'forest_main' ? areaCounts(c) : undefined,
    ons: id === 'forest_main' && onsen.view().stage >= 3 ? 1 : undefined, // ♨️ 溫泉谷開幕了
    lakeNews: shared.lakeNews,
    today: todayPublic(),
    players: [...[...r.players.values()].filter((p) => p.id !== selfId).map(publicInfo), ...[...r.npcs.values()].map(publicNpc)],
    event: eventInfo(),
    mini: miniPublic(),
    mer: c.merchant?.n.room ?? null, // 🛒 熊老闆現在在哪
  };
}
/** 各區人數（不含營地居民）：中央營火的看板用。帳篷裡的人算在露營區 */
function areaCounts(c) {
  const n = (id) => [...c.rooms.entries()].reduce((sum, [k, r]) => sum + (baseRoom(k) === id ? r.players.size : 0), 0); // 帳篷營地各區加起來
  let inTents = 0;
  for (const r of homeRooms.values()) inTents += r.players.size;
  return { forest_main: n('forest_main'), lake_dock: n('lake_dock'), tent_focus: n('tent_focus'), treehouse_music: n('treehouse_music'), tent_social: n('tent_social'), campground: n('campground') + inTents, mist_forest: n('mist_forest'), onsen: n('onsen') };
}
const lastAreas = new Map();
setInterval(() => {
  for (const c of channels.values()) {
    const a = areaCounts(c);
    const k = JSON.stringify(a);
    if (lastAreas.get(c.ch) === k) continue;
    lastAreas.set(c.ch, k);
    io.to(key(c.ch, 'forest_main')).emit('areas', a);
  }
}, 4000);
/** 共用資料（繪馬、留言、排行）更新時，通知每個分流裡那個房間的人 */
const emitAllChannels = (roomId, ev, data) => {
  for (const c of channels.values()) io.to(key(c.ch, roomId)).emit(ev, data);
};
const fullMsg = (label) => `${label}人數已滿，請稍後再來`;

// ---------- 連線 ----------
// ---------- 🎲 營火桌遊（作者 11/13：坐在營火圓木上發起，🪵 抽樹枝、🫧 吹泡泡；規則在 src/game/boardGames.js） ----------
const BOARD_LIVE = () => BOARD_ON || process.env.BOARD_TEST === '1';
const bgGames = new Map(); // rkey → 一局（每個分流的營火同時只有一局）
const BG_INVITE_MS = 30000;
const BG_TURN_MS = 10000;
const BG_BLOW_MS = 8000;
const BG_RATE = 0.16; // 泡泡每秒最多長多大（0～1）
const bgView = (g) => ({
  id: g.id,
  game: g.game,
  host: g.host,
  state: g.state,
  turn: g.turn ?? null,
  endsAt: g.endsAt ?? null,
  winners: g.winners ?? null,
  gain: g.gain ?? null,
  holes: g.holes ?? null, // 🐸 每個洞是誰戳的（null＝還沒戳）
  loser: g.loser ?? null,
  trap: g.state === 'done' ? (g.trap ?? null) : null, // 青蛙躲在哪個洞：結束才公開
  players: g.players.map((p) => ({ id: p.id, name: p.name, len: p.len ?? null, size: p.size ?? 0, popped: !!p.popped, done: !!p.done })),
});
const bgEmit = (g) => io.to(g.rkey).emit('bgame', bgView(g));
const bgClear = (g) => {
  clearTimeout(g.timer);
  if (bgGames.get(g.rkey) === g) bgGames.delete(g.rkey);
  io.to(g.rkey).emit('bgame', { id: g.id, state: 'gone' });
};
/** 贏家 +2 松果（每天最多 20 顆，上限到了照樣能玩、只是不給） */
function bgAward(vid) {
  const w = players[vid];
  if (!w) return 0;
  const d = dayKey();
  if (w.bgd?.d !== d) w.bgd = { d, n: 0 };
  const n = Math.min(BOARD_WIN, BOARD_DAY_CAP - w.bgd.n);
  if (n <= 0) return 0;
  w.bgd.n += n;
  giveTo(vid, n, 'board');
  return n;
}
function bgFinish(g) {
  clearTimeout(g.timer);
  g.state = 'done';
  let best = [];
  if (g.game === 'stick') {
    const max = Math.max(...g.players.map((p) => p.len ?? 0));
    best = g.players.filter((p) => p.len && p.len === max);
  } else if (g.game === 'frog') {
    best = g.loser ? g.players.filter((p) => p.id !== g.loser) : []; // 戳到青蛙的人輸，其他人都贏
  } else {
    const alive = g.players.filter((p) => !p.popped && p.size > 0);
    const max = Math.max(0, ...alive.map((p) => p.size));
    best = alive.filter((p) => p.size === max && max > 0);
  }
  if (g.players.length < 2) best = []; // 只剩一個人：不算輸贏
  g.winners = best.map((p) => p.id);
  g.gain = Object.fromEntries(best.map((p) => [p.id, bgAward(p.vid)]));
  // 🏅 12/7 作者「遊戲常勝軍也可以有」：桌遊贏幾局（推上去之後才開始算）
  for (const p of best) {
    const w = p.vid && players[p.vid];
    if (!w) continue;
    (w.cnt ??= {}).bgWin = (w.cnt.bgWin ?? 0) + 1;
    titleCheckVid(p.vid);
  }
  if (best.length) saveJson('players.json', players);
  if (g.players.length >= 2) for (const p of g.players) if (p.vid) questEv(p.vid, 'bgame'); // 📒 玩一局桌遊
  const d = today();
  d.bg ??= {};
  d.bg[g.game] = (d.bg[g.game] ?? 0) + 1;
  d.bgPlayers = (d.bgPlayers ?? 0) + g.players.length;
  saveJson('stats.json', stats);
  bgEmit(g);
  g.timer = setTimeout(() => bgClear(g), 15000); // 結果留 15 秒（可以按「再來一局」）
}
function bgNextTurn(g) {
  clearTimeout(g.timer);
  const next = g.players.find((p) => !p.len);
  if (!next) return bgFinish(g);
  g.turn = next.id;
  g.endsAt = Date.now() + BG_TURN_MS;
  bgEmit(g);
  g.timer = setTimeout(() => bgDraw(g, next.id), BG_TURN_MS); // 太久沒抽：自動幫他抽
}
function bgDraw(g, id) {
  const p = g.players.find((q) => q.id === id);
  if (!p || p.len || g.state !== 'play' || g.turn !== id) return;
  p.len = Math.round((0.2 + Math.random() * 1.0) * 100) / 100; // 0.2～1.2 公尺
  bgNextTurn(g);
}
/** 🐸 輪到下一個人戳（g.ti＝輪到第幾個人） */
function bgFrogTurn(g) {
  clearTimeout(g.timer);
  if (g.players.length < 2) return bgFinish(g);
  g.ti %= g.players.length;
  const p = g.players[g.ti];
  g.turn = p.id;
  g.endsAt = Date.now() + BG_TURN_MS;
  bgEmit(g);
  g.timer = setTimeout(() => {
    const free = g.holes.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
    bgPoke(g, p.id, free[Math.floor(Math.random() * free.length)]); // 太久沒戳：自動幫他戳
  }, BG_TURN_MS);
}
function bgPoke(g, id, hole) {
  if (g.state !== 'play' || g.game !== 'frog' || g.turn !== id) return false;
  if (!Number.isInteger(hole) || hole < 0 || hole >= g.holes.length || g.holes[hole]) return false;
  g.holes[hole] = id;
  if (hole === g.trap) {
    g.loser = id;
    bgFinish(g);
    return true;
  }
  g.ti += 1;
  bgFrogTurn(g);
  return true;
}
function bgStart(g) {
  clearTimeout(g.timer);
  g.state = 'play';
  g.startAt = Date.now();
  if (g.game === 'stick') return bgNextTurn(g);
  if (g.game === 'frog') {
    g.holes = Array(FROG_HOLES).fill(null);
    g.trap = Math.floor(Math.random() * FROG_HOLES);
    g.ti = 0;
    return bgFrogTurn(g);
  }
  for (const p of g.players) {
    p.limit = 0.55 + Math.random() * 0.45; // 每個人的泡泡極限不一樣（看不到）
    p.size = 0;
  }
  g.endsAt = Date.now() + BG_BLOW_MS;
  bgEmit(g);
  g.timer = setTimeout(() => bgFinish(g), BG_BLOW_MS + 600);
}
/** 有人離開營火（換房間、斷線、站起來） */
function bgLeave(rkey, sid) {
  const g = bgGames.get(rkey);
  if (!g) return;
  const i = g.players.findIndex((p) => p.id === sid);
  if (i < 0) return;
  if (g.state === 'done') return;
  g.players.splice(i, 1);
  if (g.state === 'invite') {
    if (g.host.id === sid || !g.players.length) return bgClear(g); // 發起的人走了：取消
    return bgEmit(g);
  }
  if (g.players.length < 2) return bgFinish(g);
  if (g.game === 'stick' && g.turn === sid) return bgNextTurn(g);
  if (g.game === 'frog') {
    if (i < g.ti) g.ti -= 1;
    if (g.turn === sid) return bgFrogTurn(g); // 輪到他卻走了：換下一個人（同一個位置）
  }
  bgEmit(g);
}

io.on('connection', (socket) => {
  diag5.conn++; // 🔎 記憶體偵查
  socket.onAny((ev) => (evWin[ev] = (evWin[ev] ?? 0) + 1)); // 🔎 12/16 突增偵查：這幾秒收到哪些事件
  if (socket.conn?.transport?.name === 'polling') diag5.poll++;
  ctTitles.onConnect(socket); // ✏️ 自訂稱號先送過去
  let player = null;
  let chan = null; // 目前的分流
  let room = null;
  let roomId = null;
  let rkey = null; // socket.io 的房間名稱：「分流:房間」
  let campZone = 0; // 🏕️ 在帳篷營地的哪一區（0＝A 區）
  const curRid = () => (roomId === 'campground' ? campRid(campZone) : roomId);
  let lastWood = 0;
  let session = null; // 統計用：這次來訪從什麼時候開始
  let wal = null; // 這個瀏覽器的松果錢包
  let sitTimer = null;
  guardSocket(socket, () => wal, () => player?.name); // 🛡️ 12/22 假名稱、空白資料、松果壞掉（handlers/guard.js）
  // 🪄 12/5 施工區 14：作者帳號每次扣松果（送出 'wallet'）之後，不到 10,000 就補滿，畫面上的數字一起更新
  {
    const rawEmit = socket.emit.bind(socket);
    socket.emit = (ev, ...args) => {
      if (ev === 'wallet' && wal && authorTopUp(wal, player?.vid ?? socket.data.vid)) {
        args[0] = { ...(args[0] ?? {}), pc: wal.pc };
        saveJson('players.json', players);
      }
      return rawEmit(ev, ...args);
    };
  }
  /** 給松果，並通知這位玩家 */
  let lastGainAt = Date.now(); // 🌰 最後一次拿到松果（松果進度：多久沒收益）
  const award = (n, reason, flat = false, extra = null) => {
    if (!wal || n <= 0) return;
    lastGainAt = Date.now();
    earnLog(reason, n, player?.vid); // 🌰 12/18 松果來源
    if (!flat && eventInfo().active) (earnLog('x2', n, player?.vid), (n *= 2)); // 營火時間：松果加倍（加倍多出來的另外記）
    wal.pc += n;
    wal.tot += n;
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: n, reason, ...extra }); // extra：🎣 12/12 fl＝今天 ★2、★3 照價還剩幾條
  };
  /** 🎯 今日挑戰 → 📒 任務本（作者 11/22）：舊的 chal(ev) 照樣能用，現在轉成任務事件 */
  const chalView = () => questView(player?.vid)?.daily ?? [];
  const chal = (ev, k = 1, opt = {}) => {
    if (!wal || !player?.vid) return;
    questEv(player.vid, ev, k, opt);
    titleSoon();
  };
  /** 🏅 12/23 煮菜、收成、採集做滿門檻：1.5 秒後檢查一次就好（連煮 10 份只查一次），不用等到整點才跳通知 */
  let titleT = null;
  const titleSoon = () => {
    titleT ??= setTimeout(() => {
      titleT = null;
      if (socket.connected) titles.check(socket, wal);
    }, 1500);
  };
  // 📒 打開任務本
  socket.on('questInfo', (_d, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    ack?.({ ok: true, ...questView(player.vid), sched: schedView() });
  });
  // 🔄 每日換一題（一天一次，換同一類：互動換互動）
  socket.on('questSwap', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const d = dayKey();
    if (wal.ch?.d !== d) wal.ch = { d, n: {} };
    if (wal.ch.sw) return ack?.({ ok: false, reason: 'used' });
    const ctx = questCtx(player.vid);
    const ids = dailyOf(d, ctx);
    const from = String(data.id ?? '');
    if (!ids.includes(from) || (wal.ch.n[from] ?? 0) >= DAILY_BY_ID[from].n) return ack?.({ ok: false, reason: 'bad' });
    const to = dailySwapTo(d, ctx, ids, from);
    if (!to) return ack?.({ ok: false, reason: 'none' });
    wal.ch.sw = { from, to };
    saveJson('players.json', players);
    ack?.({ ok: true, ...questView(player.vid) });
  });
  /** ✨ 小精靈：存檔、加親密度、長大（規則在 src/game/spiritRules.js） */
  /** 有沒有小精靈（11/11 改：要到商店買蛋才有；xp>0 的是之前就在養的，也算有） */
  const spiritOf = () => {
    const sp = wal?.spirit;
    if (!sp || !(sp.own || sp.xp > 0)) return null;
    sp.c ??= {};
    return sp;
  };
  /** 🎄 小精靈配件：有哪些、戴哪個、現在小舖賣不賣（季節限定） */
  const accView = () => {
    const a = wal?.spiritAcc ?? {};
    const xmas = isXmasShopDay(dayKey()); // 小精靈聖誕配件賣到 1/15
    const sp = spiritOf();
    return { own: a.own ?? [], wear: sp ? accWear(sp, wal) : (a.wear ?? ''), wing: sp ? accWing(sp, wal) : (a.wing ?? ''), list: SPIRIT_ACCS.map((x) => ({ ...x, sell: (x.season === 'xmas' ? xmas : true) && isOpen(x) })) };
  };
  const spiritView = () => {
    if (!wal) return null;
    const sp = spiritOf();
    if (!sp) return { none: true, eggPrice: SPIRIT_FIRST_PRICE, max: SPIRIT_MAX, acc: accView() };
    const st = spiritStage(sp.xp);
    const d = dayKey();
    const day = sp.day?.d === d ? sp.day : { xp: 0, feed: 0 };
    const gk = st ? (sp.t ?? 'leaf') : 'light';
    const playLeft = Math.max(0, SPIRIT_PLAY_DAY - (day.play?.[gk] ?? 0));
    return { acc: accView(), playLeft, nm: sp.nm ?? '', xp: sp.xp, stage: st, t: st ? (sp.t ?? 'leaf') : 'light', next: SPIRIT_STAGE_AT[st + 1] ?? null, prev: SPIRIT_STAGE_AT[st], c: sp.c, off: !!sp.off, dayXp: day.xp, dayCap: SPIRIT_DAY_CAP, feed: day.feed, feedMax: SPIRIT_FEED_DAY, fav: st ? SPIRIT_FAV[sp.t ?? 'leaf'] : null, price: SPIRIT_CHANGE_PRICE, away: sp.away ?? 0, box: (wal.spiritBox ?? []).map((b) => ({ nm: b.nm ?? '', t: spiritStage(b.xp) ? (b.t ?? 'leaf') : 'light', stage: spiritStage(b.xp), xp: b.xp })), egg: wal.egg ? { left: Math.max(0, wal.egg.at - Date.now()) } : null, eggPrice: SPIRIT_EGG_PRICE, max: SPIRIT_MAX };
  };
  /** 小精靈外型變了：告訴同一區的人 */
  const spiritSync = () => {
    const sp = spiritOf();
    const code = spiritCode(sp, accWear(sp, wal), accWing(sp, wal));
    const nm = code ? String(sp?.nm ?? '') : '';
    if (!player || (player.sr === code && (player.sn ?? '') === nm)) return;
    player.sr = code;
    player.sn = nm; // ✏️ 名字（別人靠近或點它時顯示）
    if (rkey) socket.to(rkey).emit('spirit', { id: socket.id, sr: code, sn: nm });
    homeSpiritsSync();
  };
  /** ✨ 家裡的小精靈換了（收起來、換一隻帶出門、孵出來、取名字）：在這個帳篷裡的人重畫 */
  const homeSpiritsSync = () => {
    const h = player?.vid && homes[player.vid];
    if (h?.tent) io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
  };
  /** kind：fish／fire／gather／cook；feed：餵食直接加 xp（不算每日上限） */
  const spiritGain = (kind, feedXp = 0) => {
    const sp = spiritOf();
    if (!sp || !player?.vid) return;
    const d = dayKey();
    if (sp.day?.d !== d) sp.day = { d, xp: 0, feed: 0 };
    let add = feedXp;
    if (kind) {
      const ck = kind in SPIRIT_ACT_KIND ? SPIRIT_ACT_KIND[kind] : kind; // 這個活動算哪一種小精靈（null＝不算）
      if (ck) {
        sp.c[ck] = (sp.c[ck] ?? 0) + 1;
        if (ck !== 'star' && (isNight() || eventInfo().active)) sp.c.star = (sp.c.star ?? 0) + SPIRIT_NIGHT_STAR; // ⭐ 晚上、營火時間玩
      }
      add = Math.min(SPIRIT_XP[kind] ?? 0, SPIRIT_DAY_CAP - sp.day.xp);
      if (add > 0) sp.day.xp += add;
    }
    if (add <= 0) return;
    const before = spiritStage(sp.xp);
    sp.xp += add;
    const after = spiritStage(sp.xp);
    if (after !== before) {
      if (before === 0) sp.t = autoKind(sp.c); // 變成小精靈：看最常做什麼
      saveJson('players.json', players);
      spiritSync();
      bump(after === 1 ? 'spirit1' : 'spirit2');
    }
    socket.emit('spiritMe', { ...spiritView(), grew: after !== before ? after : 0, gain: add, kind: kind || 'feed' });
  };
  /** 🥚 蛋孵出來了：變成新的小光點，先放在「收起來的小精靈」裡 */
  let eggTimer = null;
  const checkEgg = () => {
    clearTimeout(eggTimer);
    eggTimer = null;
    fixEggField(wal);
    if (!wal?.egg) return;
    const left = wal.egg.at - Date.now();
    if (left > 0) return (eggTimer = setTimeout(checkEgg, left + 500));
    wal.spiritBox ??= [];
    wal.spiritBox.push({ xp: 0, c: {}, own: true, born: Date.now(), acc: '', wg: '' }); // 新孵的什麼都沒戴
    wal.egg = null;
    saveJson('players.json', players);
    bump('spiritHatch');
    socket.emit('spiritHatch', spiritView());
    homeSpiritsSync();
  };
  /** 疊石接力／添柴時光：每做一次多一顆松果（每場有上限） */
  const miniBonus = (kind) => {
    const m = miniNow();
    if (m?.kind !== kind || !socket.data.vid) return;
    const n = miniRun.got.get(socket.data.vid) ?? 0;
    if (n >= MINI_CAP) return;
    miniRun.got.set(socket.data.vid, n + 1);
    award(1, 'mini', true); // 作者 11/30：添柴時光改在營火時間辦，松果不跟著加倍
  };
  let stacked = false; // 這次來訪疊過石頭了嗎

  /** 離開目前的分流／房間 */
  /** 離開目前的房間；to：去了哪裡（沒有＝離開遊戲） */
  const leave = (to) => {
    if (rkey) bgLeave(rkey, socket.id); // 🎲 離開營火：退出桌遊
    {
      const c = rkey ? coopRuns.get(rkey) : null;
      if (c && c.fisher === socket.id) coopRuns.delete(rkey), io.to(rkey).emit('coopEnd', { id: c.id, ok: false, name: c.name });
    }
    // ⛵ 離開湖畔（換地方、斷線）：船主→收船；乘客→下船
    {
      const b = roomId === 'lake_dock' && rkey ? boatOf(rkey, socket.id) : null;
      if (b && !to && !b.race && player?.vid) {
        // 12/5 施工區 6：網路斷一下（手機切出去、訊號不好）不要馬上把人送回碼頭 → 座位留 90 秒，重連回湖畔就坐回原位
        const i = b.r.indexOf(socket.id);
        b.hold ??= new Map();
        b.hold.set(player.vid, { i, owner: b.o === socket.id, until: Date.now() + BOAT_HOLD_MS });
        b.r[i] = null;
        b.p.delete(socket.id);
        if (b.o === socket.id) b.o = null; // 船主不在：船先停著不動
        io.to(rkey).emit('boats', { list: boatList(rkey) });
      } else if (b && b.o === socket.id) {
        // 🐛 12/22 用「去哪裡」離開湖畔也算提早下船：租的船剩下的時間留著（跟按「下船」一樣）
        if (wal && !b.race && !b.mine && b.until - Date.now() > 30000) {
          wal.boatCred = { k: b.k, until: b.until };
          saveJson('players.json', players);
        }
        boatEnd(rkey, b, 'owner');
      }
      else if (b) boatDropRider(rkey, b, socket.id, 'leave'), io.to(rkey).emit('boats', { list: boatList(rkey) });
    }
    room.players.delete(socket.id), player && ((player.torch = false), (player.sseat = null)), roomId === 'lake_dock' && octo.drop(chan, socket.id); // 🔦 換地方：手電筒關掉；🎣 釣蝦的位子讓出來；🐙 放開章魚壺
    socket.leave(rkey);
    io.to(rkey).emit('playerLeft', to ? { id: socket.id, to } : { id: socket.id });
    if (roomId === 'home' && room.players.size === 0) homeRooms.delete(homeOwner);
  };
  /** 進入某個分流的某個房間 */
  let lastSpiritForest = 0;
  const enter = (c, id) => {
    // 🍄 去迷霧森林（10 分鐘算一次）
    if (id === 'mist_forest' && Date.now() - lastSpiritForest > 600000) (lastSpiritForest = Date.now()), setTimeout(() => spiritGain('forest'), 0);
    chan = c;
    if (player) (player.ch = c.ch), (player.spk = undefined); // 換地方：小精靈不在精靈家具上了
    roomId = id;
    // 🌊 作者 11/28「玩家上線直接站在海上」：斷線前坐在船上，重連時用了船上的位置（船已經不在）→ 拉回岸上／碼頭
    let reseated = null;
    if (id === 'lake_dock' && player?.vid) {
      // 12/5 施工區 6：斷線前坐在船上、90 秒內回來 → 坐回原本的座位（船主拿回船）
      const k = key(c.ch, 'lake_dock');
      for (const b of boatRooms.get(k)?.values() ?? []) {
        const h = b.hold?.get(player.vid);
        if (!h || h.until < Date.now() || b.r[h.i] != null) continue;
        b.hold.delete(player.vid);
        b.r[h.i] = socket.id;
        b.p.set(socket.id, player);
        if (h.owner) b.o = socket.id;
        const seat = seatAt(b, h.i);
        [player.x, player.z, player.posAt, player.dirty] = [seat.x, seat.z, Date.now(), true];
        reseated = k;
        break;
      }
    }
    if (id === 'lake_dock' && player && !reseated) {
      const land = lakeLand(player.x, player.z);
      if (land) [player.x, player.z, player.dirty] = [land.x, land.z, true];
    }
    if (reseated) setTimeout(() => io.to(reseated).emit('boats', { list: boatList(reseated) }), 300);
    const rid = id === 'campground' ? campRid(campZone) : id; // 帳篷營地：照現在在哪一區
    room = ensureRoom(c, rid);
    rkey = key(c.ch, rid);
    room.players.set(socket.id, player);
    socket.join(rkey);
    homeOwner = null;
    // ⛵ 湖上的船：剛進來的人也看得到
    if (id === 'lake_dock' && boatRooms.has(rkey)) setTimeout(() => rkey && socket.emit('boats', { list: boatList(rkey) }), 800);
    // 🧧 撒松果：集合中、或已經開始的，剛進來的人也收得到
    rpCatchUp(socket, c.ch, rkey);
    // 🦉 貓頭鷹停在樹上：剛進來的人也看得到
    if (id === 'forest_main' && c.owl) setTimeout(() => c.owl && rkey === key(c.ch, 'forest_main') && socket.emit('owl', { on: 1, until: c.owl.until }), 1200);
    // 🌟 森林傳說正在經過：剛進來的人也看得到
    const lg = legendNow.get(rkey);
    if (lg) setTimeout(() => legendNow.get(rkey) === lg && socket.emit('legend', legendMsg(lg)), 1500);
  };
  /** 進到某個人的帳篷（帳篷不分分流） */
  let homeOwner = null;
  const enterHome = (owner) => {
    if (player) player.spk = undefined;
    roomId = 'home';
    homeOwner = owner;
    room = homeRoom(owner);
    rkey = `home:${owner}`;
    room.players.set(socket.id, player);
    socket.join(rkey);
  };
  const homeSnapshot = () => ({
    room: 'home',
    owner: homeId(homeOwner),
    mine: homeOwner === player.vid,
    liked: !!homes[homeOwner]?.likes?.includes(homeId(player.vid)),
    home: publicHome(homes[homeOwner]),
    fuel: chan.fuel,
    players: [...room.players.values()].filter((p) => p.id !== socket.id).map(publicInfo),
  });

  /** 網頁切到背景／回到前景：背景時不送別人的走動；回來時補一次所有人現在的位置 */
  socket.on('bg', (hidden) => {
    if (hidden) {
      socket.join(BG);
      return;
    }
    socket.leave(BG);
    if (!room) return;
    const batch = {};
    for (const p of room.players.values()) if (p.id !== socket.id) batch[p.id] = packState(p);
    for (const p of room.npcs?.values() ?? []) batch[p.id] = packState(p);
    socket.emit('states', batch);
  });

  socket.on('join', (data = {}, ack) => {
    if (player) return;
    joinProbe(socket, data.name); // 🔎 12/18 記憶體偵查：進場送多少、rss 變多少
    socket.data.emo2 = !!data.emo2; // 🥚 12/7 新版前端：表情只算按鈕送來的 'emo'
    // ⛔ 被停權（帳號或網路）：進不來
    {
      const jip = String(socket.handshake.headers['x-forwarded-for'] ?? socket.handshake.address ?? '').split(',')[0].trim();
      const jnet = jip ? crypto.createHash('sha256').update(jip).digest('hex').slice(0, 12) : '';
      const b = banOf(String(data.vid ?? '').slice(0, 24), 'ban') ?? netBanOf(jnet);
      if (b) {
        ack?.({ ok: false, reason: 'banned', until: b.until || 0 });
        setTimeout(() => socket.disconnect(true), 500);
        return;
      }
    }
    let wanted = ROOM_DEFS[data.room] && (data.room !== 'onsen' || onsenOn()) ? data.room : DEFAULT_ROOM; // ♨️ 溫泉谷還沒開：回營火
    campZone = Math.floor(num(data.zone, 0, 59, 0));
    let wantCh = Math.floor(num(data.ch, 0, 999, 0));
    // 朋友的邀請連結（?with=朋友的訪客代號）：到朋友所在的分流、地點，出現在他旁邊
    let friend = null;
    if (data.with && !data.rejoin) {
      // 新連結帶的是公開代號；舊連結帶的是 vid（已經分享出去的舊連結也照樣能用）
      const raw = String(data.with).slice(0, 24);
      const fv = vidOfCode(raw) ?? raw;
      for (const fc of channels.values()) {
        for (const [rid, fr] of fc.rooms) {
          for (const p of fr.players.values()) {
            if (p.vid === fv && rid !== 'tent_focus') friend = { p, ch: fc.ch, room: rid };
          }
        }
      }
      // 帳篷營地的分區房間叫 'campground@3'：拆成「帳篷營地＋第幾區」（11/15 log：朋友在營地 B 區以後時，用邀請連結進來會出錯、進不來）
      const fz = /^campground@(\d+)$/.exec(friend?.room ?? '');
      if (fz) friend.room = 'campground', (campZone = Number(fz[1]));
      if (friend && !ROOM_DEFS[friend.room]) friend = null; // 不認得的地方：照一般方式進來
      if (friend) {
        wantCh = friend.ch;
        wanted = friend.room;
        const a = Math.random() * Math.PI * 2;
        data.x = friend.p.x + Math.sin(a) * 1.3;
        data.z = friend.p.z + Math.cos(a) * 1.3;
        data.ry = Math.atan2(friend.p.x - data.x, friend.p.z - data.z);
      }
    }
    let c = pickChannel(wantCh);
    // 斷線重連時原分流滿了，就自動換一個，不要把人擋在外面
    if (!c && data.rejoin) c = pickChannel(0);
    if (!c) {
      ack?.({ ok: false, reason: 'chFull', ch: wantCh, channels: channelList() });
      return;
    }
    if (c.rooms.get(wanted).players.size >= ROOM_DEFS[wanted].capacity) {
      ack?.({ ok: false, reason: 'full', message: fullMsg(ROOM_DEFS[wanted].label) });
      return;
    }

    player = {
      id: socket.id,
      name: cleanName(data.name),
      fur: Math.floor(num(data.fur, 0, FUR_COUNT - 1)),
      sp: Math.floor(num(data.species, 0, SPECIES_COUNT - 1)),
      tl: TAIL_BY_ID[data.tail] ? data.tail : '', // 🐾 尾巴、耳朵形狀（下面會檢查有沒有買）
      er: EAR_BY_ID[data.ear] ? data.ear : '',
      rw: 0, // 贊助回饋：0 無、1 小黃花、2 四葉草（由伺服器判斷，玩家改不了）
      x: num(data.x, -posMax(wanted), posMax(wanted), 0),
      z: num(data.z, -posMax(wanted), posMax(wanted), 6),
      ry: num(data.ry, -10, 10, Math.PI),
      a: 'idle',
      d: 0,
      e: 0,
      dirty: true,
      vid: String(data.vid ?? '').slice(0, 24),
    };
    // 🎲 隨機名字不要和線上的人撞名：撞到了就換前端先準備好的備用名字（自己取的名字不動）
    {
      const me = String(data.vid ?? '').slice(0, 24);
      const inUse = (n) => {
        for (const s2 of io.sockets.sockets.values()) if (s2.id !== socket.id && s2.data.vid !== me && s2.data.name === n) return true;
        return false;
      };
      if (data.auto && inUse(player.name)) {
        const alts = Array.isArray(data.alts) ? data.alts.slice(0, 8).map(cleanName) : [];
        let next = alts.find((n) => !inUse(n));
        for (let i = 0; !next && i < 20; i++) {
          const n = `${player.name.slice(0, 10)}${Math.floor(Math.random() * 90 + 10)}`;
          if (!inUse(n)) next = n;
        }
        if (next) player.name = next;
      }
      socket.data.name = player.name;
    }
    player.rw = findReward(player.name, data.code);
    const src = cleanSource(data.src);
    // 統計：第一次進來才算一次來訪（斷線重連、改名字不重複算）
    // 🙈 作者自己的裝置（在 /stats 按過「這台裝置不算進統計」）：來訪、停留、新旅人都不算
    if (altSet.has(player.vid)) data.staff = true; // 🎭 作者分身：來訪、新旅人都不算
    socket.data.staff = !!data.staff; // 📊 作者自己的裝置：新手小任務統計也不算
    if (!data.rejoin && !data.staff) {
      session = { at: Date.now() };
      const d = today();
      d.visits++;
      const vid = String(data.vid ?? '').slice(0, 24);
      if (vid && !d.vids.includes(vid) && d.vids.length < 50000) d.vids.push(vid);
      if (data.touch) d.touch++;
      // 📱 App 內建瀏覽器／嵌入網頁（11/08：看「只來一天」是不是被重複算）
      const ia = ['line', 'ig', 'fb', 'threads', 'wechat', 'iframe'].includes(data.inapp) ? data.inapp : null;
      if (ia) (d.inapp ??= {})[ia] = (d.inapp[ia] ?? 0) + 1;
      if (data.pwa) d.pwa = (d.pwa ?? 0) + 1; // 📲 從手機桌面圖示打開
      // 來源統計：從哪裡來的、各來源有幾個新旅人
      d.src ??= {};
      const e = (d.src[src] ??= { v: 0, n: 0 });
      e.v++;
      session.src = src;
      saveJson('stats.json', stats);
    }
    enter(c, wanted);
    tidyChannels();

    // 松果錢包：每天第一次來，依連續天數送松果（第 1 天 3 顆，之後每天多 1 顆，最多 9 顆）
    const myVid = String(data.vid ?? '').slice(0, 24);
    const firstVisit = !!myVid && !players[myVid]; // 第一次來（瀏覽器裡還沒有任何紀錄）
    if (session && firstVisit) session.newbie = true; // 統計：新旅人留不留得住
    wal = wallet(myVid);
    if (wal?.bg?.[2] > Date.now()) player.bg = wal.bg; // 🦋 停在身上的蟲：重新整理還在
    if (authorTopUp(wal, myVid) | authorEarlyWigs(wal, myVid) | mergeOldColors(wal)) saveJson('players.json', players); // 🪄 作者帳號：登入時松果補滿 10,000、還沒開賣的造型先拿到
    if (wal) (player.ot = wearCodes(wal)), (player.oc = wearColorCodes(wal)); // 🎨 換色
    if (wal?.rod === XEV_ROD) [wal.rod, wal.rodX] = ['', true];
    // 🛷 這次更新前就湊齊整套的人：補送雪橇紀念擺飾
    if (wal?.rpBack > 0) {
      const back = wal.rpBack; // 🧧 12/22 重開機退還的：上線後說一聲
      delete wal.rpBack;
      setTimeout(() => socket.emit('wallet', { pc: wal.pc, delta: back, reason: 'rpRestart' }), 4000);
    }
    if (wal && !wal.santaFill && wal.outfits?.includes('santa_beard') && wal.outfits?.includes('santa_coat')) setTimeout(() => grantGift(myVid, 'xm_sleigh'), 4000); // 🎄 以前把聖誕竿當釣竿拿的 → 改成「外觀開著」
    if ((wal?.rod && wal.rods?.includes(wal.rod)) || rodXOn(wal)) player.rd = rdOf(wal); // 🎄 釣竿皮膚（🎨 調色釣竿帶顏色）
    if (wal) {
      // ✨ 小精靈：好幾天沒來，它會衝過來（前端看 away）
      const sp = spiritOf();
      const now = Date.now();
      if (sp) {
        sp.away = sp.last ? Math.floor((now - sp.last) / 86400000) : 0;
        sp.last = now;
      }
      player.sr = spiritCode(sp, accWear(sp, wal), accWing(sp, wal));
      player.sn = player.sr ? String(sp?.nm ?? '') : '';
      setTimeout(checkEgg, 3000);
    }
    // 🐾 特殊毛色、尾巴、耳朵：沒買過的不能用（動物本來的形狀免費）
    {
      const lk = wal?.looks ?? {};
      if (player.fur >= BASE_FUR && !(lk.fur ?? []).includes(player.fur)) player.fur = 0;
      if (player.tl && player.tl !== SPECIES_TAIL[player.sp] && !(lk.tail ?? []).includes(player.tl)) player.tl = '';
      if (player.er && player.er !== SPECIES_EARS[player.sp] && !(lk.ear ?? []).includes(player.er)) player.er = '';
    }
    if (wal) cleanEggBug(wal), fixEggField(wal), (player.eg = eggBits(wal) || undefined);
    // 💸 作者 12/4：釣客造型降價 → 之前用舊價錢買的，上線時退差價（每個人只算一次），跳通知
    //   2027/1/1 竹編魚簍再降一次（600 → 350）：買過的退 250；12/4 那次還沒退過的，上面已經照現在的價錢一次退完，不再退
    if (wal && (!wal.fwRef || !wal.crRef)) {
      const old = wal.fwRef ? 0 : (wal.outfits ?? []).reduce((n, id) => n + Math.max(0, (FISH_OUTFIT_OLD_PRICE[id] ?? 0) - (OUTFIT_BY_ID[id]?.price ?? 0)), 0);
      const back = old + (wal.fwRef && !wal.crRef && wal.outfits?.includes('fish_creel') ? CREEL_REFUND : 0);
      wal.fwRef = 1;
      wal.crRef = 1;
      if (back > 0) {
        wal.pc += back;
        saveJson('players.json', players);
        bump('fwRefund', back);
        console.log(`💸 造型降價退差價：${player.name} +${back}`);
        setTimeout(() => socket.connected && socket.emit('wallet', { pc: wal.pc, delta: back, reason: 'priceRefund' }), 5000);
      }
    } // 🥚 解鎖的彩蛋特效（別人也看得到）
    if (wal) player.pb = wal.author ? 9 : (passTier(wal)?.rank ?? 0); // 🪄 作者（/admin 標的，作者 11/22）蓋過月票徽章
    if (wal) noteName(wal, player.name); // 最近一次用的名字（好友、查核顯示用；沒存過外型的人也有名字） // 月票徽章：1＝🔥 小營火、2＝✨ 星空
    // 第一次來：記住是從哪裡來的（算隔天回來的比例用）
    if (firstVisit && wal) {
      wal.src = src;
      wal.fd = dayKey();
      if (session) today().src[src].n++;
    }
    socket.data.vid = wal ? String(data.vid).slice(0, 24) : null;
    if (socket.data.vid) archived['players.json'].delete(socket.data.vid); // 🧠 12/17 舊玩家回來：馬上搬回平常那份（存檔照常、不等舊資料 10 分鐘比對）
    // 👥 11/10 作者回報：手機切去「商店資訊」再回來，自己的角色多一隻（舊連線被手機暫停，伺服器還沒發現斷線，要等約 45 秒）
    // → 同一個人重新連上時，把他其他舊連線收掉（真的開兩個視窗的話，舊視窗會顯示「在別的視窗打開了」）
    if (socket.data.vid) {
      for (const so of io.sockets.sockets.values()) {
        if (so !== socket && so.data.vid === socket.data.vid) {
          so.emit('dupLogin');
          so.disconnect(true);
        }
      }
    }
    if (wal && socket.data.vid) cocoa.join(wal, socket.data.vid); // ☕ 第一次來的這一趟
    const ip = String(socket.handshake.headers['x-forwarded-for'] ?? socket.handshake.address ?? '').split(',')[0].trim();
    socket.data.cc = countryOf(ip); // 🌏 後台「現在在線」名字旁邊的國旗（只記國家）
    socket.data.netKey = ip ? crypto.createHash('sha256').update(ip).digest('hex').slice(0, 12) : ''; // 🔗 同網路比對用（雜湊，不留原本的 IP）
    // 朋友透過連結進來（?with=）：
    // ① 第一次來、待滿 3 分鐘 → 邀請人拿松果和每週造型
    // ② 待滿 1 分鐘（新、舊玩家都算）→ 分享人拿今天的每日造型
    // ③ 營火時間進來、待滿 1 分鐘 → 兩個人都拿營火之約造型（同一對每天一次）
    if (data.with && !data.rejoin && wal) {
      const raw = String(data.with).slice(0, 24);
      const refVid = vidOfCode(raw) ?? (players[raw] ? raw : null);
      const why = !refVid ? '找不到邀請人' : refVid === myVid ? '自己點自己的連結' : null;
      const name = player.name;
      if (why) {
        console.log(`[邀請] 沒算到：${name}（${why}）`);
        logInvite('join', refVid, myVid, name, `❌ ${why}`);
      } else {
        const net = lastIp.get(refVid) === ip ? ip || 'same' : null; // 🏢 同一個網路：只在後台標出來
        if (firstVisit) {
          wal.by = homeId(refVid);
          addStay('invite', myVid, refVid, name, REF_STAY_MS, net);
          if (!data.staff) bump('invNew');
        }
        addStay('share', myVid, refVid, name, SHARE_STAY_MS, net);
        if (eventInfo().active && players[refVid]) addStay('date', myVid, refVid, name, DATE_STAY_MS, net);
        logInvite('join', refVid, myVid, name, `⏳ 開始計時（${firstVisit ? '新朋友' : '老朋友'}${net ? '・同一個網路' : ''}）`, !!net);
      }
    }
    if (wal) lastIp.set(myVid, ip);
    if (wal) setTimeout(() => checkStays(myVid), 0); // 朋友跳出去又回來：時間已經到了就馬上發
    if (wal) setTimeout(() => socket.emit('socialBadge', socialBadge(myVid)), 1500); // 有沒有未讀的密頻、好友邀請、作者回覆
    if (wal?.warnPending) setTimeout(() => socket.emit('warned', wal.warnPending), 2500); // ⚠️ 不在線上時收到的警告
    if (lastAnnounce && Date.now() - lastAnnounce.at < ANNOUNCE_LATE_MS) setTimeout(() => socket.connected && socket.emit('announce', lastAnnounce), 3500); // 📢 剛發的公告，晚進來的也看得到
    let daily = null;
    if (wal) {
      // 🌅 每日簽到（12/22 拆成函式：上線時一次；一直開著過半夜的人，在下面每分鐘的計時裡補，不用重新連線）
      const signIn = () => {
        let daily = null;
        const d = dayKey();
        if (wal.last !== d) {
          const yesterday = dayKey(new Date(Date.now() - 86400000));
          // 來源統計：昨天第一次來的人，今天又回來了
          if (wal.fd === yesterday && wal.src && stats[yesterday]?.src?.[wal.src] && !data.staff) {
            stats[yesterday].src[wal.src].d1 = (stats[yesterday].src[wal.src].d1 ?? 0) + 1;
            saveJson('stats.json', stats);
          }
          wal.streak = wal.last === yesterday ? wal.streak + 1 : 1;
          wal.last = d;
          // 🌅 每日登入卡（11/09 作者）：來營地「第幾天」一輪 7 天，漏一天不歸零、接著算
          //    第 1～6 天 3～8 顆；第 7 天大禮 30 顆＋一件限定小家具（照順序一輪一件，拿完就只送松果）
          wal.ld = ((wal.ld ?? 0) % 7) + 1;
          let gift = null;
          let gain = 2 + wal.ld;
          if (wal.ld === 7) {
            gain = 30;
            const next = LOGIN_GIFTS.find((id) => !(homes[myVid]?.gifts ?? []).includes(id));
            if (next) gift = grantGift(myVid, next);
          }
          earnLog('daily', gain, myVid); // 🌰 12/18 松果來源：每日登入
          wal.pc += gain;
          wal.tot += gain;
          saveJson('players.json', players);
          const tomorrow = dayKey(new Date(Date.now() + 86400000));
          // 🎄 聖誕期間：連續上線每滿 3 天送 1 款聖誕造型（斷一天重算）
          let xmas = null;
          if (isXmasDay(d)) {
            wal.xs = wal.xsd === yesterday ? (wal.xs ?? 0) + 1 : 1;
            wal.xsd = d;
            const owned = wal.outfits ?? [];
            let got = null;
            if (wal.xs % XMAS_STREAK === 0) {
              const next = XMAS_OUTFITS.find((o) => !owned.includes(o.id));
              if (next) got = grantOutfit(myVid, next.id, 'xmas');
            }
            const left = XMAS_OUTFITS.filter((o) => !(wal.outfits ?? []).includes(o.id));
            xmas = { n: wal.xs % XMAS_STREAK || XMAS_STREAK, need: XMAS_STREAK, got, next: left[0]?.id ?? null, left: left.length };
            saveJson('players.json', players);
          }
          // 🦁 12/11 新年（1/1～2/20）：連續上線每滿 3 天送 1 款過年造型（跟聖誕一樣；斷一天重算，送過的不收回）
          let cny = null;
          if (cnyShopDay(d)) {
            wal.cs = wal.csd === yesterday ? (wal.cs ?? 0) + 1 : 1;
            wal.csd = d;
            let got = null;
            if (wal.cs % XMAS_STREAK === 0) {
              const next = CNY_OUTFITS.find((o) => !(wal.outfits ?? []).includes(o.id));
              if (next) got = grantOutfit(myVid, next.id, 'cny');
            }
            const left = CNY_OUTFITS.filter((o) => !(wal.outfits ?? []).includes(o.id));
            if (got || left.length) cny = { n: wal.cs % XMAS_STREAK || XMAS_STREAK, need: XMAS_STREAK, got, next: left[0]?.id ?? null, left: left.length };
            saveJson('players.json', players);
          }
          // 🌱 新手 7 天禮（作者 12/2）：來的第幾天（不用連續）
          let nb = null;
          if (open1204() && wal.fd && wal.fd >= NB_FD && (wal.nbd ?? 0) < NB_DAYS) {
            wal.nbd = (wal.nbd ?? 0) + 1;
            const g = NB_GIFTS[wal.nbd];
            let got = null;
            if (g?.type === 'outfit') got = grantOutfit(myVid, g.id, 'newbie') ? g.id : null;
            else if (g?.type === 'lure') {
              wal.lures = { ...(wal.lures ?? {}), [g.id]: Math.min(LURE_BAG_MAX, (wal.lures?.[g.id] ?? 0) + g.n) };
              got = g.id;
            } else if (g?.type === 'furn') {
              const h = (homes[myVid] ??= newHome());
              h.inv[g.id] = (h.inv[g.id] ?? 0) + 1;
              saveJson('homes.json', homes);
              got = g.id;
            }
            const nd = nbNextDay(wal.nbd);
            nb = { d: wal.nbd, got: got ? wal.nbd : null, next: nd, inDays: nd ? nd - wal.nbd : null };
            saveJson('players.json', players);
          }
          daily = { nb, gain, streak: wal.streak, ld: wal.ld, gift, xmas, cny, next: LOGIN_GIFTS.find((id) => !(homes[myVid]?.gifts ?? []).includes(id)) ?? null, tmr: dailyOutfit(tomorrow).id };
        }
        return daily;
      };
      const passDaily = (daily) => {
        const d = dayKey();
        const pp = passCatchUp(wal, d);
        if (pp) {
          wal.pd = d;
          earnLog('passDaily', pp.gain, wal === players[player?.vid] ? player?.vid : null); // 🌰 12/18 松果來源：月票每天
          wal.pc += pp.gain;
          wal.tot += pp.gain;
          saveJson('players.json', players);
          daily = { ...(daily ?? { gain: 0, streak: wal.streak }), pass: pp.gain, passDays: pp.days, tier: pp.tier };
        }
        return daily;
      };
      daily = signIn();
      setTimeout(() => socket.connected && wal && onsen.claim(player?.vid, wal), 9000); // ♨️ 溫泉谷開幕時不在的人：來了再送
      // 🌱 12/5 施工區 12：老玩家回溯補領「新手 7 天禮」（每個帳號只做一次，wal.nbBack 記下來）
      //   原本只給 11/28 以後才來的人 → 更早來的老玩家拿不到。來營地已經過了幾天（第一次來那天算第 1 天，沒有紀錄的當作超過 7 天）
      //   就補到第幾天；造型、家具已經有的不重複給；夜光餌放進魚餌背包（最多 20）
      if (open1204() && !wal.nbBack && !(wal.fd && wal.fd >= NB_FD)) {
        wal.nbBack = 1;
        const days = wal.fd ? Math.min(NB_DAYS, Math.round((Date.parse(`${dayKey()}T00:00:00Z`) - Date.parse(`${wal.fd}T00:00:00Z`)) / 86400000) + 1) : NB_DAYS;
        const got = [];
        for (const [k, g] of Object.entries(NB_GIFTS)) {
          if (Number(k) > days) continue;
          if (g.type === 'outfit') {
            if (grantOutfit(myVid, g.id, 'nbBack')) got.push(g.id);
          } else if (g.type === 'lure') {
            const have = wal.lures?.[g.id] ?? 0;
            const add = Math.max(0, Math.min(g.n, LURE_BAG_MAX - have));
            if (add) (wal.lures = { ...(wal.lures ?? {}), [g.id]: have + add }), got.push(g.id);
          } else if (g.type === 'furn') {
            const h = (homes[myVid] ??= newHome());
            if (!(h.inv[g.id] > 0)) {
              h.inv[g.id] = 1;
              saveJson('homes.json', homes);
              got.push(g.id);
            }
          }
        }
        wal.nbd = Math.max(wal.nbd ?? 0, NB_DAYS);
        saveJson('players.json', players);
        if (got.length) {
          console.log(`[新手禮補發] ${player.name}：${got.join('、')}`);
          setTimeout(() => socket.connected && socket.emit('nbBack', { got, lures: wal.lures ?? {} }), 4000);
        }
      }
      away.deliver(socket, myVid); // 📬 12/27 我的信箱（原本 12/5「你不在的時候⋯」）
      // 🔥 營火月票：每天第一次進來多領松果
      // 作者 11/29「不常上線，買月票其實也沒什麼松果」→ 月票期間沒來的那幾天也補給你（下次進來一次領；到期後第一次進來也會補）
      if (socket.data.netKey) [wal.nk, wal.nkAt] = [socket.data.netKey, Date.now()]; // 🔗 作者 11/29：/stats「同網路的帳篷」用（網路的雜湊，不是 IP）
      daily = passDaily(daily);
      // 在營地待著，每 5 分鐘撿到松果（每天有上限）
      clearInterval(sitTimer);
      let minutes = 0;
      sitTimer = setInterval(() => {
        if (!player || !wal) return;
        minutes++;
        // 🌅 12/22 開著遊戲過了半夜：0:05 以後補今天的簽到（跨年 0:00 在放煙火，晚一點再跳）
        if (wal.last !== dayKey() && dayKey(new Date(Date.now() - 5 * 60e3)) === dayKey()) {
          const x = passDaily(signIn());
          if (x) socket.emit('dayGift', { pc: wal.pc, gain: (x.gain ?? 0) + (x.pass ?? 0), streak: wal.streak, daily: x, lures: wal.lures ?? {}, nb: x.nb ? { d: x.nb.d, next: x.nb.next } : null });
          console.log(`[簽到] ${player.name} 開著過半夜，補今天的簽到`);
        }
        // 🏅 12/7 作者「掛機時間很長也要有稱呼」：累積在營地幾分鐘（同一個人開兩台只算一次）；整點檢查稱號
        if (Date.now() - (wal.minAt ?? 0) >= 50000) {
          wal.minAt = Date.now();
          wal.cnt ??= {};
          wal.cnt.min = (wal.cnt.min ?? 0) + 1;
          // 😴 12/7 作者「掛機瞌睡王呢」：睡著的分鐘（頭上冒 💤 打瞌睡、或躺在床上睡）
          if (player.zz || player.a === 'sleep') {
            wal.cnt.zz = (wal.cnt.zz ?? 0) + 1;
            if (wal.cnt.zz % 60 === 0) titles.check(socket, wal);
          }
          if (wal.cnt.min % 60 === 0) titles.check(socket, wal);
          if (wal.wear?.head) potGrew(); // 🪴 盆栽帽長大
          // 🌙 12/11 夜貓子：半夜 2～5 點（台北）待在營地的分鐘
          const nh = taipeiHour();
          if (nh >= 2 && nh < 5) {
            wal.cnt.night = (wal.cnt.night ?? 0) + 1;
            if (wal.cnt.night % 60 === 0) titles.check(socket, wal);
          }
        }
        const ib = activeBuff(wal.buff);
        player.sitLeft = Math.max(0, (ib?.k === 'idle' ? ib.v : SIT_EVERY_MIN) - minutes); // 🌰 松果進度：下一次還要幾分鐘
        if (minutes < (ib?.k === 'idle' ? ib.v : SIT_EVERY_MIN)) return; // 🌰 吃了「掛機加速」：間隔變短
        minutes = 0;
        const d2 = dayKey();
        if (wal.sd !== d2) {
          wal.sd = d2;
          wal.sit = 0;
        }
        if (wal.sit >= (passTier(wal)?.sit ?? FREE.sit)) return; // 掛機每天上限：免費 30、小營火 45、星空 60
        wal.sit += SIT_GAIN;
        award(SIT_GAIN, 'sit');
      }, 60000);
    }

    // 🏕️ 固定營位：還沒有營位（第一次、或之前讓出去了）就分一個；搬遷後第一次進來跳提示
    let plotNote = null;
    const myH = homes[player.vid];
    if (myH?.tent) {
      if (!myH.plot) {
        const old = myH.plotOld;
        assignPlot(player.vid, { zone: old ?? null });
        delete myH.plotOld;
        if (myH.plot) plotNote = { kind: old != null ? 'moved' : 'new', label: plotLabel(myH.plot), plot: myH.plot };
        saveJson('homes.json', homes);
      } else if (myH.plotNew) {
        delete myH.plotNew;
        plotNote = { kind: 'new', label: plotLabel(myH.plot), plot: myH.plot };
        saveJson('homes.json', homes);
      }
    }
    if (wal && typeof data.lang === 'string' && /^(zh-Han[ts]|en|ja|ko|ru)$/.test(data.lang) && wal.ul !== data.lang) (wal.ul = data.lang), saveJson('players.json', players); // 🌐 12/23 遊戲用的語言：後台私訊預先選好要翻成哪一種
    setTimeout(() => socket.connected && titles.check(socket, wal), 6000); // 🏅 12/11 上線：一進來就告訴他已經有哪些稱號
    ack?.({
      ok: true,
      id: socket.id,
      name: player.name, // 隨機名字撞名時，伺服器換過的名字
      reward: player.rw,
      newsDay: campMeta.newsDay, // 📰 公告日期＝推上去那天
      wallet: wal ? { bg: player.bg, pt: parrots.pub(wal) ?? undefined, pc: wal.pc, streak: wal.streak, daily, author: isAuthorW(wal, myVid) || undefined, mod: isMod(myVid) || undefined, eg: eggBits(wal) || undefined, nb: open1204() && wal.fd >= NB_FD && wal.nbd ? { d: wal.nbd, next: nbNextDay(wal.nbd) } : null, age: walletAge(wal), dex: dexView(wal), shiny: wal.shiny ?? {}, look: wal.look ?? null, outfit: outfitView(wal), basket: wal.bk ?? {}, gdex: gdexOf(wal), ...trashView(wal), dishes: wal.dish ?? {}, cooked: Object.keys(wal.cooked ?? {}), buff: activeBuff(wal.buff) ? wal.buff : null, net: !!wal.net, pass: passView(wal), xev: xevView(wal) } : null,
      myHome: publicHome(homes[player.vid]),
      plotNote, // 🏕️ 「你的帳篷有了固定門牌／搬到 X 區 N 號了」
      code: player.vid ? homeId(player.vid) : null, // 邀請連結用的公開代號
      passOn: PASS_ON, // 🎫 月票要不要顯示
      spirit: spiritView(), // ✨ 小精靈
      ver: webVersion,
      ...roomSnapshot(chan, curRid(), socket.id),
      withAt: friend ? [player.x, player.z, player.ry] : undefined, // 🔗 12/22 點朋友連結進來：站在朋友旁邊（前端要把畫面換到同一個地方）
    });
    socket.to(rkey).emit('playerJoined', publicInfo(player));
    if (friend && friend.p.id) io.to(friend.p.id).emit('friendJoined', { name: player.name });
    console.log(`[加入] ${player.name}（分流 ${chan.ch}／${roomId}，分流共 ${chCount(chan)} 人）`);
  });

  // 換分流：留在同一個地點，換到另一個分流
  socket.on('switchChannel', (data = {}, ack) => {
    if (!player) return ack?.({ ok: false, reason: 'notJoined' });
    const next = Math.floor(num(data.ch, 1, 999, 1));
    if (roomId === 'home') return ack?.({ ok: false, reason: 'home' });
    if (next === chan.ch) return ack?.({ ok: true, ...roomSnapshot(chan, curRid(), socket.id) });
    tidyChannels();
    const c = channels.get(next);
    if (!c || chCount(c) >= CHANNEL_MAX) return ack?.({ ok: false, reason: 'chFull', channels: channelList() });
    if (c.rooms.get(roomId).players.size >= ROOM_DEFS[roomId].capacity) {
      return ack?.({ ok: false, reason: 'full', message: fullMsg(ROOM_DEFS[roomId].label) });
    }
    leave('channel'); // 換分流
    player.a = 'idle';
    player.d = 0;
    player.dirty = true;
    enter(c, roomId);
    socket.to(rkey).emit('playerJoined', publicInfo(player));
    ack?.({ ok: true, ...roomSnapshot(chan, curRid(), socket.id) });
    tidyChannels();
    console.log(`[換分流] ${player.name} → 分流 ${chan.ch}`);
  });

  // 客戶端 20Hz 送來的狀態
  // 🥚 隱藏彩蛋：數跳舞、鞠躬（同一種 2 秒內只算一次，連按沒用）；營火旁 3 人以上一起跳舞 → 彩虹營火
  const eggT = {};
  /**
   * 🌈 彩虹營火：營火旁「現在正在跳舞」的人湊滿 3 個就觸發
   *   12/5（作者：3 人跳舞要試到第三次才有）：原本只在「開始跳」那一刻記一次、6 秒後就不算 → 先開始跳的人等第 3 個人來時已經過期
   *   → 只要還在跳，每秒都重新記一次（state 每次送來都會檢查）
   */
  let rbSeenAt = 0;
  const rainbowDanceTick = () => {
    const now = Date.now();
    if (now - rbSeenAt < 1000) return;
    rbSeenAt = now;
    if (rkey && roomId === 'forest_main' && Math.hypot(player.x, player.z) < 7) {
      const m = rainbowDance.get(rkey) ?? new Map();
      rainbowDance.set(rkey, m);
      m.set(socket.id, now);
      for (const [k, at] of m) if (now - at > 8000) m.delete(k); // 12/5：放寬到 8 秒（跳舞動作 4 秒）
      if (m.size >= 3 && now - (rainbowAt.get(rkey) ?? 0) > RAINBOW_GAP) {
        rainbowAt.set(rkey, now);
        riteDone([...m.keys()]); // 🔮 12/7 營火教稱號
        m.clear();
        io.to(rkey).emit('rainbowFire', { until: now + RAINBOW_MS, ms: RAINBOW_MS }); // 12/5：多送「還剩幾毫秒」，前端不用跟自己的時鐘比（平板時間不準就看不到彩虹）
        bump('eggRainbow');
      }
    }
  };
  const eggEmote = (a) => {
    const now = Date.now();
    if (now - (eggT[a] ?? 0) < 2000) return;
    eggT[a] = now;
    if (!wal) return;
    wal.emo ??= {};
    wal.emo[a] = (wal.emo[a] ?? 0) + 1;
    if ((a === 'dance' && wal.emo[a] === EGG_N) || ([100, 150, 200].includes(wal.emo[a]) && ['cry', 'wave', 'bow', 'think'].includes(a))) titles.check(socket, wal); // 🏅 營火舞王；12/11 愛哭鬼、招財貓、禮貌過頭、哲學家
    if (wal.emo[a] >= EGG_N && !wal.eggFx?.[a]) {
      wal.eggFx = { ...(wal.eggFx ?? {}), [a]: 1 };
      player.eg = eggBits(wal);
      saveJson('players.json', players);
      bump(`egg_${a}`);
      socket.emit('egg', { k: a });
      if (rkey) io.to(rkey).emit('eggOn', { id: socket.id, eg: player.eg });
    }
  };
  // 🥚 12/6：每按一次表情就算一次（原本只在「換成這個動作」那一刻算，動作還沒播完再按就不算 → 大約 3 秒才算 1 次）
  //   同一個表情 2 秒內只算 1 次（eggEmote 裡面擋）；舊版前端不會送，照舊用 state 那邊算
  const prayTick = (press) => (prayCircle ??= createGroupEmote({ io, bump, ev: 'magicCircle', stat: 'eggMagic', onFire: riteDone })).tick(socket, player, rkey, roomId, press);
  socket.on('emo', (data = {}, ack) => {
    const a = String(data.id ?? '');
    if (player && a in EGG_BITS) eggEmote(a);
    if (player && a === 'pray') prayTick(true); // 🙏 12/24 再按一次就再算一次
    ack?.({ ok: true });
  });
  socket.on('state', (s) => {
    if (!player || !Array.isArray(s)) return;
    // 🏃 位置檢查：一次最多只能移動「跑步速度 × 經過時間」那麼遠，用主控台瞬移會被拉回來慢慢走
    {
      const now = Date.now();
      const dt = Math.min(Math.max((now - (player.posAt ?? now)) / 1000, 0.05), 1.5);
      player.posAt = now;
      const tx = num(s[0], -posMax(roomId), posMax(roomId), player.x);
      const tz = num(s[1], -posMax(roomId), posMax(roomId), player.z);
      const dx = tx - player.x;
      const dz = tz - player.z;
      const dist = Math.hypot(dx, dz);
      const maxStep = MAX_SPEED * dt + 1.5;
      if (dist > maxStep) {
        player.x += (dx / dist) * maxStep;
        player.z += (dz / dist) * maxStep;
      } else [player.x, player.z] = [tx, tz];
    }
    player.ry = num(s[2], -1000, 1000, player.ry);
    const prevA = player.a;
    player.a = ACTION_STATES.has(s[3]) ? s[3] : 'idle';
    if (player.a !== prevA && player.a in EGG_BITS && !socket.data.emo2) eggEmote(player.a); // 舊版前端才從動作狀態算；新版只算按鈕（作者 12/7：石塔放石頭不算拜拜）
    if (player.a === 'dance') rainbowDanceTick(); // 🌈 還在跳就一直算（不是只算開始那一下）
    if (player.a === 'pray') prayTick(); // ✨ 12/5 3 人拜拜 → 魔法陣
    player.d = num(s[4], 0, 2, 0);
    player.e = Math.floor(num(s[5], 0, 199999, 0)); // 舉著的魚（✨ 異色 +100000）
    player.zz = s[6] ? 1 : 0; // 😴 打瞌睡
    player.st = Date.now(); // 最後一次收到狀態的時間（手機鎖螢幕、切到別的 App 就不會再送）
    player.dirty = true;
  });

  // 換房間（走進帳篷、樹屋、碼頭）：離開舊房、加入新房
  // ✨ 主人的小精靈去玩精靈家具（作者 11/20：來玩的朋友也看得到）；k＝家具的 key，null＝飛回來
  socket.on('spSpot', (data = {}) => {
    if (!player) return;
    const k = typeof data.k === 'string' && data.k.length <= 60 && roomId === 'home' && homeOwner === player.vid ? data.k : undefined;
    if (k === player.spk) return;
    player.spk = k;
    if (rkey) socket.to(rkey).emit('spSpot', { id: socket.id, k: k ?? null });
  });
  squirrels.wire(socket, () => ({ player, wal, rkey, roomId })); // 🐿️
  chick.wire(socket, () => ({ player, wal, rkey, roomId })); // 🐣
  eggFest.wire(socket, () => ({ player, wal, roomId, chal })); // 🥚
  hands.wire(socket, () => ({ player, rkey, roomId, zone: campZone, owner: homeOwner }));
  cocoa.wire(socket); // ☕
  // 🚧 12/30 前端核對自己在哪裡（只回一個字，很省）
  socket.on('where', (_d, ack) => ack?.({ ok: !!player, at: roomId }));
  socket.on('switchRoom', (data = {}, ack) => {
    if (!player) return ack?.({ ok: false, reason: 'notJoined' });
    player.nys = 0; // 🎆 換地方：仙女棒收起來（只能在營火廣場拿著）
    const next = data.room;
    // 進帳篷：自己的，或主人開放參觀的
    if (next === 'home') {
      const owner = data.hid ? vidOfHid(String(data.hid)) : player.vid;
      const h = homes[owner];
      if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
      // 🏕️ 12/9 作者：朋友在我家時我把帳篷關起來（私聊），朋友改名／換外型（會重新連線）→ 以前回不了帳篷，伺服器把他放在營火、他自己的畫面還在帳篷
      //    → 重新連線（back）、而且 5 分鐘內才從這頂帳篷斷線的人，關門了也可以回來
      const wi = wasInHome.get(player.vid);
      const comingBack = !!data.back && wi?.owner === owner && Date.now() - wi.at < 5 * 60e3;
      if (owner !== player.vid && h.open === false && !comingBack && !hands.guest(socket.id, owner)) return ack?.({ ok: false, reason: 'closed' });
      if (comingBack) wasInHome.delete(player.vid);
      if (homeRoom(owner).players.size >= 12) return ack?.({ ok: false, reason: 'full', message: fullMsg('帳篷') });
      leave('home');
      player.x = num(data.x, -POS_MAX, POS_MAX, 0);
      player.z = num(data.z, -POS_MAX, POS_MAX, 0);
      player.ry = num(data.ry, -1000, 1000, 0);
      player.a = 'idle';
      player.d = 0;
      player.dirty = true;
      enterHome(owner);
      // 📮 誰來過我家（門口小郵筒看得到）：最近 20 位，同一個人 10 分鐘內只記一次
      if (owner !== player.vid) {
        h.visits ??= [];
        const last = h.visits[h.visits.length - 1];
        if (!(last && last.n === player.name && Date.now() - last.at < 600000)) {
          h.visits.push({ n: player.name, v: player.vid, at: Date.now() });
          awayLog(owner, 'visit', player.vid); // 🏕️ 你不在的時候⋯
          h.visits = h.visits.slice(-20);
          saveJson('homes.json', homes);
        }
      }
      if (owner === player.vid) {
        h.name = player.name; // 帳篷門口的名牌：主人最近一次用的名字
        h.at = Date.now();
        saveJson('homes.json', homes);
      }
      socket.to(rkey).emit('playerJoined', publicInfo(player));
      hands.moved(socket.id, homeId(owner));
      return ack?.({ ok: true, ...homeSnapshot() });
    }
    if (!ROOM_DEFS[next]) return ack?.({ ok: false, reason: 'unknown' });
    if (next === 'maze' && !mazeOpen()) return ack?.({ ok: false, reason: 'closed' }); // 🧭 週末才開
    if (next === 'onsen' && !onsenOn()) return ack?.({ ok: false, reason: 'closed' }); // ♨️ 1/4 才開
    // 🏕️ 帳篷營地：要去哪一區（沒說就去自己帳篷那一區）
    const prevZone = campZone;
    const wantZone = next === 'campground' ? Math.floor(num(data.zone, 0, 59, homes[player.vid]?.plot?.z ?? 0)) : campZone;
    if (next === roomId && wantZone === prevZone) return ack?.({ ok: true, ...roomSnapshot(chan, curRid(), socket.id) });
    if (next === 'campground') campZone = wantZone;
    if (ensureRoom(chan, next === 'campground' ? campRid(campZone) : next).players.size >= ROOM_DEFS[next].capacity) {
      campZone = prevZone;
      return ack?.({ ok: false, reason: 'full', message: fullMsg(ROOM_DEFS[next].label) });
    }

    leave(next);
    player.x = num(data.x, -posMax(next), posMax(next), 0);
    player.z = num(data.z, -posMax(next), posMax(next), 0);
    player.ry = num(data.ry, -1000, 1000, 0);
    player.a = 'idle';
    player.d = 0;
    player.dirty = true;
    enter(chan, next);
    socket.to(rkey).emit('playerJoined', publicInfo(player));
    hands.moved(socket.id);
    if (next === 'campground') rides.moved(socket.id);
    ack?.({ ok: true, ...roomSnapshot(chan, curRid(), socket.id) });
    console.log(`[換房] ${player.name} → ${ROOM_DEFS[roomId].label}`);
  });

  // 樹屋點唱機：換歌，同房間的人一起聽
  // 📀 12/15 作者：帳篷裡的收音機、唱片機、喇叭跟樹屋一樣——誰都能點（來作客的也可以），存在帳篷資料、下次進來還是那首
  let lastSong = 0;
  socket.on('setSong', (index) => {
    if (!player) return;
    const h = roomId === 'home' ? homes[homeOwner] : null;
    if (roomId !== 'treehouse_music' && !h) return;
    const now = Date.now();
    if (now - lastSong < 3000) return; // 防一直亂切
    lastSong = now;
    const song = Math.floor(num(index, -1, SONG_COUNT - 1)); // -1 = 停止音樂
    if (h) {
      h.song = song;
      saveJson('homes.json', homes);
    } else room.song = song;
    io.to(rkey).emit('song', { song, by: player.id, name: player.name });
  });

  socket.on('timeNow', (data, ack) => ack?.({ now: Date.now() })); // 🎲 桌遊組：大家照同一個時間開局

  // 📀 12/29 作者「唱盤的顏色讓玩家選擇」：帳篷主人在點歌畫面換，免費、隨時能改
  socket.on('homeDisc', (data = {}, ack) => {
    const n = Number(data?.n);
    const h = player && roomId === 'home' && homeOwner === player.vid ? homes[player.vid] : null;
    if (!h || !isDisc(n) || !h.items?.some((it) => it.i === 'pass_gramophone')) return ack?.({ ok: false });
    if ((h.disc ?? 0) === n) return ack?.({ ok: true });
    if (n) h.disc = n;
    else delete h.disc;
    saveJson('homes.json', homes);
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true });
  });

  // 聊天：專注帳篷裡不能聊；每 0.8 秒最多一則；最多 40 字
  let lastChat = 0;
  // 📣 大聲公（作者 11/12）：30 松果，全營地（所有分流、所有地方）都看得到；每人 3 分鐘一次，全營地 20 秒最多一則
  let lastShout = 0;
  // 🎲 營火桌遊：op＝invite 發起、join 加入、leave 退出、start 開始、draw 抽樹枝、blow 吹泡泡（回報現在多大、吹完了沒）
  let bgInviteAt = 0;
  socket.on('bgame', (data = {}, ack) => {
    if (!BOARD_LIVE() || !player || roomId !== 'forest_main') return ack?.({ ok: false, reason: 'off' });
    const nearFire = Math.hypot(player.x ?? 99, player.z ?? 99) < 3.4; // 要坐在營火旁
    const g = bgGames.get(rkey);
    const me = g?.players.find((p) => p.id === socket.id);
    const op = String(data.op ?? '');
    if (op === 'invite') {
      if (!nearFire) return ack?.({ ok: false, reason: 'far' });
      if (g && g.state !== 'done') return ack?.({ ok: false, reason: 'busy', game: bgView(g) });
      if (Date.now() - bgInviteAt < 8000) return ack?.({ ok: false, reason: 'tooFast' });
      const game = BOARD_GAMES.some((x) => x.id === data.game) ? data.game : 'stick';
      if (g) bgClear(g);
      bgInviteAt = Date.now();
      const ng = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, rkey, game, host: { id: socket.id, name: player.name }, state: 'invite', players: [{ id: socket.id, vid: player.vid, name: player.name }], endsAt: Date.now() + BG_INVITE_MS };
      ng.timer = setTimeout(() => bgClear(ng), BG_INVITE_MS);
      bgGames.set(rkey, ng);
      bump('bgInvite');
      bgEmit(ng);
      return ack?.({ ok: true });
    }
    if (op === 'peek') return ack?.({ ok: true, game: g ? bgView(g) : null }); // 剛走到營火：看看有沒有正在玩的
    if (!g) return ack?.({ ok: false, reason: 'none' });
    if (op === 'join') {
      if (g.state !== 'invite') return ack?.({ ok: false, reason: 'started' });
      if (!nearFire) return ack?.({ ok: false, reason: 'far' });
      if (me) return ack?.({ ok: true });
      if (g.players.length >= BG_MAX) return ack?.({ ok: false, reason: 'full' });
      if (g.players.some((p) => p.vid === player.vid)) return ack?.({ ok: false, reason: 'dup' }); // 同一個人開兩個視窗
      g.players.push({ id: socket.id, vid: player.vid, name: player.name });
      bgEmit(g);
      return ack?.({ ok: true });
    }
    if (op === 'leave') {
      bgLeave(rkey, socket.id);
      return ack?.({ ok: true });
    }
    if (op === 'start') {
      if (g.state !== 'invite' || g.host.id !== socket.id) return ack?.({ ok: false });
      if (g.players.length < BOARD_MIN) return ack?.({ ok: false, reason: 'few' });
      bgStart(g);
      return ack?.({ ok: true });
    }
    if (op === 'poke') {
      if (g.game !== 'frog' || !me) return ack?.({ ok: false });
      return ack?.({ ok: bgPoke(g, socket.id, Math.floor(num(data.hole, -1, 99, -1))) });
    }
    if (op === 'draw') {
      if (g.game !== 'stick' || !me) return ack?.({ ok: false });
      bgDraw(g, socket.id);
      return ack?.({ ok: true });
    }
    if (op === 'blow') {
      if (g.game !== 'bubble' || g.state !== 'play' || !me || me.done || me.popped) return ack?.({ ok: false });
      // 不能比「從開始一直按住」長得還大（防亂送）
      const maxNow = Math.min(1.2, ((Date.now() - g.startAt) / 1000) * BG_RATE + 0.05);
      me.size = Math.max(me.size ?? 0, Math.min(num(data.size, 0, 1.2, 0), maxNow));
      if (me.size > me.limit) me.popped = true;
      if (data.done) me.done = true;
      // 大家都吹完（或破了）就提早結束
      if (g.players.every((p) => p.done || p.popped)) bgFinish(g);
      else if (!g.emitAt || Date.now() - g.emitAt > 250 || me.popped || me.done) {
        g.emitAt = Date.now();
        bgEmit(g);
      }
      return ack?.({ ok: true, popped: me.popped });
    }
    ack?.({ ok: false });
  });
  socket.on('shout', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
    if (!text) return ack?.({ ok: false, reason: 'empty' });
    if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const now = Date.now();
    if (now - lastShout < SHOUT_MY_MS) return ack?.({ ok: false, reason: 'wait', sec: Math.ceil((SHOUT_MY_MS - (now - lastShout)) / 1000) });
    if (now - shoutAt < SHOUT_ALL_MS) return ack?.({ ok: false, reason: 'busy', sec: Math.ceil((SHOUT_ALL_MS - (now - shoutAt)) / 1000) });
    if (wal.pc < SHOUT_PRICE) return ack?.({ ok: false, reason: 'poor' });
    wal.pc -= SHOUT_PRICE;
    lastShout = shoutAt = now;
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -SHOUT_PRICE, reason: 'shout' });
    const msg = { name: player.name, hid: homeId(player.vid), text, at: now };
    shouts.push(msg);
    logChat({ at: now, name: player.name, hid: msg.hid, where: '📣 大聲公', ch: 0, text });
    if (shouts.length > 50) shouts.splice(0, shouts.length - 50);
    bump('shouts');
    io.emit('shout', { name: authorName(player), text, at: now });
    console.log(`[大聲公] ${player.name}：${text}`);
    ack?.({ ok: true, pc: wal.pc });
  });
  // 🌐 聊天翻譯（作者 11/28）：伺服器幫大家翻，同一句只翻一次；額度用完回 quota，前端改用自己的瀏覽器翻
  let trTimes = [];
  // 🌰 作者 12/4 建議「松果進度條」：今天每一種拿了多少、上限多少、待著下一次還要幾分鐘、多久沒拿到松果
  socket.on('pineToday', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    const d = dayKey();
    const tier = passTier(wal);
    const qd = questView(player?.vid)?.daily ?? [];
    ack?.({
      ok: true,
      fish: { n: wal.fday === d ? wal.fn ?? 0 : 0, full: tier?.fish ?? FREE.fish },
      sit: { n: wal.sd === d ? wal.sit ?? 0 : 0, cap: tier?.sit ?? FREE.sit, next: player?.sitLeft ?? null },
      quest: { n: qd.filter((x) => x.have >= x.need).length, of: qd.length || 3 },
      rc: { n: wal.rcd === d ? wal.rcn ?? 0 : 0, cap: RECYCLE_DAILY_CAP },
      mer: merOn() ? { n: wal.mer?.d === d ? wal.mer.pc : 0, cap: MER_CAP } : null,
      rp: null, // 12/5 施工區 1：搶撒松果沒有每日上限了，進度表不列
      bg: { n: wal.bgd?.d === d ? wal.bgd.n : 0, cap: BOARD_DAY_CAP },
      idleMin: Math.floor((Date.now() - lastGainAt) / 60000),
    });
  });
  socket.on('tr', async (data = {}, ack) => {
    const now = Date.now();
    trTimes = trTimes.filter((x) => now - x < 60000);
    if (trTimes.length >= 40) return ack?.({ fail: 'busy' });
    trTimes.push(now);
    ack?.(await translate(data.text, data.src, data.to));
  });
  let lastSpiritChat = 0;
  socket.on('chat', (data = {}) => {
    if (!player || roomId === 'tent_focus') return;
    const now = Date.now();
    if (now - lastChat < 800) return;
    lastChat = now;
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
    if (!text) return;
    const mu = banOf(player.vid, 'mute');
    if (mu) return socket.emit('muted', { until: mu.until || 0 });
    bump('chats');
    io.to(rkey).emit('chat', { id: socket.id, name: authorName(player), text });
    if (roomId === 'forest_main' && chan) io.to(key(chan.ch, 'tent_focus')).emit('plazaChat', { id: socket.id, text }); // 🪟 專注帳篷窗外也看得到泡泡
    logChat({ at: now, name: player.name, hid: player.vid ? homeId(player.vid) : '', where: ROOM_DEFS[roomId]?.label ?? roomId, ch: chan?.ch ?? 0, text });
    // ☁️ 陪別人聊天（同一區有別人才算，每分鐘最多一次）
    if (room?.players.size > 1 && now - lastSpiritChat > 60000) (lastSpiritChat = now), spiritGain('chat');
  });

  // 表情符號（只接受清單內的）
  let lastEmoji = 0;
  socket.on('emoji', (data = {}) => {
    if (!player || !EMOJIS.has(data.e)) return;
    const now = Date.now();
    if (now - lastEmoji < 500) return;
    lastEmoji = now;
    io.to(rkey).emit('emoji', { id: socket.id, e: data.e });
    if (roomId === 'forest_main' && chan) io.to(key(chan.ch, 'tent_focus')).emit('plazaChat', { id: socket.id, text: data.e }); // 🪟 窗外
  });

  // 繪馬：掛在森林祈福處，大家都看得到（每 20 秒最多一塊）
  let lastWish = 0;
  socket.on('wish', (data = {}) => {
    if (!player || roomId !== 'forest_main') return;
    const mu = banOf(player.vid, 'mute');
    if (mu) return socket.emit('muted', { until: mu.until || 0 });
    const now = Date.now();
    if (now - lastWish < 20000) return;
    lastWish = now;
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30);
    if (!text) return;
    const wishEntry = { name: player.name, hid: player.vid ? homeId(player.vid) : '', text, at: now };
    ny.onWish(player, wal, wishEntry); // 🎆 跨年：活動期間第一張繪馬紅繩金邊＋送迷你桌面煙火筒
    shared.wishes.push(wishEntry);
    spiritGain('wish'); // ⭐ 許願
    shared.wishes = shared.wishes.slice(-ARCHIVE_MAX);
    saveJson('wishes.json', shared.wishes);
    bump('wishes');
    emitAllChannels('forest_main', 'wishes', { wishes: liveNotes(recent(shared.wishes, MAX_WISHES)), by: socket.id, name: player.name });
    pushNews('wish');
    tcount('msg', 1, 3); // 📝 12/7 營地留言家
  });

  // 🎆 跨年：心願大樹下領 2027 髮箍、營火旁木箱拿仙女棒（handlers/newYear.js）
  socket.on('nyHat', (data, ack) => ack?.(ny.claimHat(socket, player, wal, roomId)));
  // 🏮 營地緣日：看板面板、撈金魚（開始／撈完／帶回家或換祭典券）（handlers/ennichi.js）
  // 🪟 12/19 專注帳篷的紗窗（日本玩家建議）：同分流營火廣場現在幾個人（只給人數，不給名字、位置）
  socket.on('plazaPop', (_d, ack) => ack?.({ n: Math.min(8, channels.get(player?.ch)?.rooms.get('forest_main')?.players.size ?? 0) }));
  socket.on('ennInfo', (_d, ack) => ack?.(enn.info(wal, player?.vid)));
  socket.on('gfStart', (_d, ack) => {
    const r = enn.start(player, wal, roomId);
    if (r.ok && r.paid) socket.emit('wallet', { pc: wal.pc, delta: -r.paid, reason: 'goldfish' });
    ack?.(r);
  });
  socket.on('gfEnd', (data, ack) => ack?.(enn.end(socket, player, wal, data ?? {})));
  socket.on('gfDecide', (data, ack) => ack?.(enn.decide(socket, wal, data ?? {})));
  socket.on('ennBuy', (data, ack) => ack?.(enn.buy(socket, wal, data ?? {})));
  socket.on('ennCraft', (data, ack) => ack?.(enn.craft(socket, wal, data ?? {})));
  socket.on('shootStart', (_d, ack) => {
    const r = enn.shootStart(player, wal, roomId);
    if (r.ok && r.paid) socket.emit('wallet', { pc: wal.pc, delta: -r.paid, reason: 'shoot' });
    ack?.(r);
  });
  socket.on('shootEnd', (data, ack) => ack?.(enn.shootEnd(socket, player, wal, data ?? {})));
  socket.on('ennLot', (_d, ack) => ack?.(enn.lottery(socket, wal)));
  socket.on('ennSwap', (data, ack) => ack?.(enn.exchange(socket, wal, data ?? {})));
  socket.on('ennSnack', (data, ack) => ack?.(enn.snack(socket, wal, data ?? {})));
  socket.on('nySpark', (data, ack) => ack?.(ny.spark(socket, player, roomId, rkey, data ?? {})));
  // 🏮 元宵花燈（handlers/lantern.js）
  socket.on('lanCraft', (d = {}, ack) => {
    const r = player?.vid ? lantern.craft(wal, player.vid, String(d.id ?? '')) : { ok: false };
    if (r.ok) tcount('lanM');
    ack?.(r);
  });
  socket.on('lanAsk', (d = {}, ack) => ack?.(player?.vid && roomId === 'campground' ? lantern.ask(wal, player.vid, d) : { ok: false }));
  socket.on('lanAns', (d = {}, ack) => {
    const r = player?.vid && roomId === 'campground' ? lantern.answer(wal, player.vid, d) : { ok: false };
    if (r.right) tcount('lanR');
    ack?.(r);
  });
  socket.on('lanSky', (d = {}, ack) => {
    if (roomId !== 'forest_main' || !rkey) return ack?.({ ok: false, reason: 'place' });
    const r = lantern.release(player?.vid, player, Number(d.k));
    if (r.show) io.to(rkey).emit('lanSky', r.show);
    ack?.({ ok: r.ok, reason: r.reason, n: r.n });
  });
  // 👗 穿搭比賽（handlers/contest.js）
  // ♨️ 溫泉谷捐贈
  socket.on('onsenInfo', (_d, ack) => ack?.(player?.vid && wal ? onsen.info(player.vid, wal) : { ok: false }));
  const inOnsen = (ack, fn) => ack?.(player?.vid && wal && roomId === 'onsen' ? fn() : { ok: false });
  socket.on('onsenEggPut', (d, ack) => inOnsen(ack, () => onsen.eggPut(player.vid, wal, player, d ?? {})));
  socket.on('onsenEggTake', (_d, ack) => inOnsen(ack, () => onsen.eggTake(player.vid, wal, player)));
  socket.on('onsenMilk', (d, ack) => inOnsen(ack, () => onsen.milk(player.vid, wal, player, socket.id, d ?? {})));
  socket.on('onsenSalt', (d, ack) => inOnsen(ack, () => onsen.salt(player.vid, wal, player, d ?? {})));
  socket.on('onsenNames', (_d, ack) => inOnsen(ack, () => onsen.names(player.vid)));
  socket.on('onsenWarm', () => player && roomId === 'onsen' && onsen.warm(player));
  socket.on('onsenGive', (d, ack) => ack?.(player?.vid && wal && roomId === 'onsen' ? onsen.give(player.vid, wal, d ?? {}) : { ok: false }));
  // 🗺️ 1/25 每週藏寶圖（handlers/treasureMap.js）
  const tmDone = (ack, r, extra = {}) => {
    if (r.err) return ack?.({ ok: false, reason: r.err });
    saveJson('players.json', players);
    ack?.({ ...treasureMap.view(wal), ...extra });
  };
  socket.on('tmapInfo', (_d, ack) => ack?.(wal && player?.vid ? treasureMap.view(wal) : { ok: false }));
  socket.on('tmapHint', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const r = treasureMap.hint(wal);
    tmDone(ack, r, { basket: wal.bk });
  });
  socket.on('tmapDig', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const r = treasureMap.dig(wal, player, roomId);
    if (!r.err) {
      bump('tmapDig');
      titles.check(socket, wal);
    }
    tmDone(ack, r);
  });
  socket.on('tmapPick', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const f = CATALOG_BY_ID[String(data.id ?? '')];
    const r = treasureMap.pick(wal, f, !!f && (h.inv[f.id] ?? 0) < ownMax(h, f));
    if (!r.err) {
      h.inv[f.id] = (h.inv[f.id] ?? 0) + 1;
      saveJson('homes.json', homes);
      bump('tmapPick');
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    }
    tmDone(ack, r, { home: publicHome(h) });
  });
  socket.on('ctInfo', (_d, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const r = contest.info(wal, player.vid);
    if (r.won) titles.check(socket, wal);
    ack?.(r);
  });
  socket.on('ctTheme', (d = {}, ack) => ack?.(player?.vid ? contest.pickTheme(player.vid, Number(d.k)) : { ok: false }));
  socket.on('ctJoin', (d = {}, ack) => ack?.(player?.vid ? contest.join(wal, player, Number(d.p)) : { ok: false }));
  socket.on('ctPair', (d = {}, ack) => ack?.(player?.vid ? contest.pair(player.vid, !!d.skip) : { ok: false }));
  socket.on('ctVote', (d = {}, ack) => ack?.(player?.vid ? contest.vote(player.vid, Number(d.k)) : { ok: false }));
  // 🛍️ 週末市集（handlers/market.js）
  let lastMk = 0;
  const mkSlow = () => Date.now() - lastMk < 700 || void (lastMk = Date.now());
  socket.on('mkList', (_d, ack) => ack?.(player?.vid ? market.list(player.vid) : { ok: false }));
  socket.on('mkMine', (_d, ack) => ack?.(player?.vid ? market.mine(player.vid) : { ok: false }));
  socket.on('mkLook', (d = {}, ack) => ack?.(player?.vid ? market.look(String(d.hid ?? '')) : { ok: false }));
  socket.on('mkPut', (d = {}, ack) => ack?.(!player?.vid || mkSlow() ? { ok: false, reason: 'tooFast' } : market.put(player.vid, hasAccount(), d)));
  socket.on('mkTake', (d = {}, ack) => ack?.(player?.vid ? market.take(player.vid, d.id) : { ok: false }));
  socket.on('mkBuy', (d = {}, ack) => ack?.(!player?.vid || mkSlow() ? { ok: false, reason: 'tooFast' } : market.buy(player.vid, hasAccount(), d)));
  socket.on('mkClaim', (_d, ack) => ack?.(player?.vid ? market.claim(player.vid) : { ok: false }));
  // 🧧 新春紅包（handlers/cnyRed.js）
  socket.on('cnyInfo', (_d, ack) => ack?.(cnyRed.info(wal)));
  socket.on('cnyOpen', (_d, ack) => ack?.(cnyRed.open(wal, player?.vid)));
  socket.on('cnyLot', (_d, ack) => ack?.(cnyRed.lot(wal, merNear())));
  socket.on('cnyBai', (data = {}, ack) => {
    const [me, to] = [meVid(), targetVid(data)];
    ack?.(me && to ? cnyRed.bai(me, to) : { ok: false });
  });
  socket.on('nyInfo', (data, ack) => ack?.({ ok: !!wal, on: ny.on(), hatOn: ny.hatOn(), day: ny.day(), hat: !!wal?.outfits?.includes('ny_2027'), wish: !!wal?.ny?.w, show: ny.showing() }));

  // 石塔祈願：在第 i 座石塔疊一顆石頭（所有分流共用、永久保存）
  let lastStack = 0;
  socket.on('stack', (data = {}, ack) => {
    if (!player || roomId !== 'forest_main') return ack?.({ ok: false, reason: 'room' });
    const i = Math.floor(num(data.i, -1, CAIRN_COUNT - 1, -1));
    if (i < 0) return ack?.({ ok: false, reason: 'unknown' });
    const now = Date.now();
    if (now - lastStack < STACK_COOLDOWN_MS) return ack?.({ ok: false, reason: 'tooFast' });
    const cairn = shared.cairns[i];
    if (cairn.length >= CAIRN_MAX) return ack?.({ ok: false, reason: 'full' });
    lastStack = now;
    const stone = { n: player.name, v: player.vid, s: Math.floor(Math.random() * 100000), at: now };
    cairn.push(stone);
    saveJson('cairns.json', shared.cairns);
    bump('stones');
    tcount('stone', 1, 30); // 🪨 12/7 疊石大師（一天最多算 30 顆）
    totals.stones++;
    saveJson('totals.json', totals);
    // 「你是今天第幾位許願的旅人」：每次來訪第一次疊石頭才算
    let ritual = null;
    if (!stacked && questFirst('stone')) {
      stacked = true;
      if (session) session.did = true;
      bump('ritual');
      ritual = today().ritual;
      award(QUEST_GAIN, 'quest');
    }
    if (cairn.length >= CAIRN_MAX) {
      cairnLog.done[i] = now;
      saveJson('cairnlog.json', cairnLog);
    }
    miniBonus('stone');
    pushNews('stone');
    emitAllChannels('forest_main', 'stone', { i, stone, count: cairn.length, by: socket.id, today: todayPublic(), done: cairnLog.done[i] });
    ack?.({ ok: true, count: cairn.length, ritual });
  });

  // 每日任務完成：回傳「你是今天第幾位完成這個任務的旅人」（每次來訪每種任務只算一次）
  const QUEST_IDS = new Set(['wood', 'roast', 'kuji', 'ema', 'note', 'fish', 'meteor', 'hang']);
  const questsDone = new Set();
  /** 每天每種任務只算一次：記在玩家存檔（以前記在這次連線，重新整理網頁就能再領） */
  const questFirst = (id) => {
    if (!wal) return !questsDone.has(id);
    const d = dayKey();
    if (wal.qd !== d) [wal.qd, wal.qdone] = [d, []];
    if (wal.qdone.includes(id)) return false;
    wal.qdone.push(id);
    return true;
  };
  let lastSpiritQuest = 0;
  socket.on('quest', (data = {}, ack) => {
    const id = String(data.id ?? '');
    if (!player || !QUEST_IDS.has(id)) return ack?.({ ok: false });
    const d = today();
    d.quests ??= {};
    if (session) session.did = true;
    if (['kuji', 'ema', 'meteor'].includes(id) && Date.now() - lastSpiritQuest > 30000) (lastSpiritQuest = Date.now()), spiritGain('wish'); // ⭐ 抽籤、繪馬、流星
    if (!questsDone.has(id) && questFirst(id)) {
      questsDone.add(id);
      award(QUEST_GAIN, 'quest');
      d.quests[id] = (d.quests[id] ?? 0) + 1;
      saveJson('stats.json', stats);
    }
    ack?.({ ok: true, n: d.quests[id] });
  });

  // 📊 新手小任務每一步走到幾個人（作者 11/12：看新朋友卡在哪一步）；同一個錢包每一步只算一次
  const KID_STEPS = ['start', 'k_fire', 'k_sit', 'k_wood', 'k_roast', 'k_fish', 'k_shop'];
  socket.on('kidStep', (data = {}) => {
    if (!wal || !player?.vid || socket.data.staff) return;
    const id = String(data.id ?? '');
    if (!KID_STEPS.includes(id)) return;
    wal.ks ??= [];
    if (wal.ks.includes(id)) return;
    wal.ks.push(id);
    const d = today();
    d.kid ??= {};
    d.kid[id] = (d.kid[id] ?? 0) + 1;
    saveJson('stats.json', stats);
  });
  // 🌱 新手小任務做完：送 20 顆松果（每個錢包一次）
  socket.on('kidDone', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (wal.kid) return ack?.({ ok: true, again: true });
    wal.kid = 1;
    { const d = today(); d.kid ??= {}; d.kid.done = (d.kid.done ?? 0) + 1; saveJson('stats.json', stats); }
    award(20, 'kid', true);
    cocoa.kidDone(player.vid); // ☕ 20 秒後冒出馬克杯，再 90 秒沒人請就由居民、熊老闆請
    ack?.({ ok: true });
  });

  // ---------- 小超商：用松果買帳篷、家具 ----------
  socket.on('myHome', (_data, ack) => ack?.({ ok: true, home: publicHome(homes[player?.vid]) }));
  let lastBuy = 0;
  socket.on('buy', (data = {}, ack) => {
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    const id = String(data.id ?? '');
    const shapeId = id.startsWith('shape_') ? id.slice(6) : null;
    const shape = shapeId && Object.hasOwn(TENT_SHAPES, shapeId) ? TENT_SHAPES[shapeId] : null;
    const h = (homes[player.vid] ??= newHome());
    // 🪧 門牌：sign_燈籠⋯（買了就換上）
    const signId = id.startsWith('sign_') ? id.slice(5) : null;
    if (signId) {
      const sg = SIGN_BY_ID[signId];
      if (!sg || sg.pass) return ack?.({ ok: false, reason: 'unknown' });
      if (!h.tent) return ack?.({ ok: false, reason: 'noTent' });
      h.signs ??= ['wood'];
      if (h.signs.includes(signId)) return ack?.({ ok: false, reason: 'owned' });
      if (wal.pc < sg.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
      if (Date.now() - lastBuy < 800) return ack?.({ ok: false, reason: 'tooFast' });
      lastBuy = Date.now();
      wal.pc -= sg.price;
      h.signs.push(signId);
      h.sign = signId;
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      bump('buys');
      socket.emit('wallet', { pc: wal.pc, delta: -sg.price, reason: 'buy' });
      return ack?.({ ok: true, pc: wal.pc, home: publicHome(h) });
    }
    // 🚙 門口擺設：yard_露營車⋯
    const yardId = id.startsWith('yard_') ? id.slice(5) : null;
    if (yardId) {
      const y = YARD_BY_ID[yardId];
      if (!y || y.craft) return ack?.({ ok: false, reason: 'unknown' }); // 🏮 緣日手作的擺設買不到（只能做）
      if (!h.tent) return ack?.({ ok: false, reason: 'noTent' });
      normYard((h.yard ??= { own: [], on: null, sm: [] }));
      if (h.yard.own.includes(yardId)) return ack?.({ ok: false, reason: 'owned' });
      if (y.season === 'xmas' && !isXmasShopDay(dayKey())) return ack?.({ ok: false, reason: 'season' }); // 🎄 12/1～1/15 才賣
      if (y.season === 'cny' && !cnyShopDay(dayKey())) return ack?.({ ok: false, reason: 'season' }); // 🧧 1/1～2/20 才賣
      if (!isOpen(y)) return ack?.({ ok: false, reason: 'later' }); // 🏮 風格系列 12/1 才開
      if (y.pass && !PASS_ON) return ack?.({ ok: false, reason: 'off' });
      if (y.pass && buyRank(wal, player?.vid) < y.pass) return ack?.({ ok: false, reason: 'needPass' });
      if (wal.pc < y.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
      if (Date.now() - lastBuy < 800) return ack?.({ ok: false, reason: 'tooFast' });
      lastBuy = Date.now();
      wal.pc -= y.price;
      h.yard.own.push(yardId);
      // 買了就擺出來：大型換掉原本的；小型還有空位就擺（滿 3 個先收在倉庫，到小舖再換）
      if (isBigYard(yardId)) h.yard.on = yardId;
      else if (isDoorYard(yardId)) h.yard.dc.push(yardId);
      else if (h.yard.sm.length < YARD_SMALL_MAX) h.yard.sm.push(yardId);
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      bump('buys');
      socket.emit('wallet', { pc: wal.pc, delta: -y.price, reason: 'buy' });
      return ack?.({ ok: true, pc: wal.pc, home: publicHome(h) });
    }
    const price = shapeId ? shape?.price : id === 'expand' ? expandPrice(h) : SHOP[id];
    if (id === 'expand' && h.tent && !price) return ack?.({ ok: false, reason: 'maxed' });
    if (!price) return ack?.({ ok: false, reason: 'unknown' });
    const now = Date.now();
    if (now - lastBuy < 800) return ack?.({ ok: false, reason: 'tooFast' });
    if (id === 'expand') {
      // 📐 擴建帳篷：地板多一圈格子，一次比一次貴
      if (!h.tent) return ack?.({ ok: false, reason: 'noTent' });
      if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
      lastBuy = now;
      wal.pc -= price;
      expandHome(h);
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      bump('buys');
      socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'buy' });
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
      return ack?.({ ok: true, pc: wal.pc, home: publicHome(h) });
    }
    if (shapeId) {
      // 帳篷造型：買一次就一直有，買下後直接換上
      if (!h.tent) return ack?.({ ok: false, reason: 'noTent' });
      h.shapes ??= ['bell'];
      if (h.shapes.includes(shapeId)) return ack?.({ ok: false, reason: 'owned' });
      if (shape.fish) return ack?.({ ok: false, reason: 'unknown' }); // 🐳 藍鯨帳篷：買不到，釣到藍鯨寶寶才有
      // 🎫 月票小屋：月票開通（PASS_ON）而且等級夠才能買；買了永久保留
      if (shape.from && dayKey() < shape.from && process.env.XMAS_TEST !== '1') return ack?.({ ok: false, reason: 'soon' }); // 🎄 還沒開賣
      if (shape.pass && !PASS_ON) return ack?.({ ok: false, reason: 'off' });
      if (shape.pass && buyRank(wal, player?.vid) < shape.pass) return ack?.({ ok: false, reason: 'needPass' });
      const cost = price;
      if (wal.pc < cost) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
      lastBuy = now;
      wal.pc -= cost;
      h.shapes.push(shapeId);
      h.shape = shapeId;
      if (shape.style) h.style = shape.style;
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      bump('buys');
      socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'buy' });
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
      return ack?.({ ok: true, pc: wal.pc, home: publicHome(h) });
    }
    if (id === 'tent' && h.tent) return ack?.({ ok: false, reason: 'owned' });
    if (id !== 'tent' && !h.tent) return ack?.({ ok: false, reason: 'noTent' });
    if (id !== 'tent' && (h.inv[id] ?? 0) >= ownMax(h, CATALOG_BY_ID[id])) return ack?.({ ok: false, reason: 'tooMany' });
    // 🛒 12/13 作者「隔間牆一片一片買太麻煩」：家具一次買 n 件（最多買到上限；松果不夠就買到夠的數量）
    const want = id === 'tent' ? 1 : Math.floor(num(data.n, 1, 400, 1));
    if (CATALOG_BY_ID[id]?.season === 'xmas' && !isXmasShopDay(dayKey())) return ack?.({ ok: false, reason: 'season' }); // 🎄 聖誕家具 12/1～1/15 才賣
    if (CATALOG_BY_ID[id]?.season === 'cny' && !cnyShopDay(dayKey())) return ack?.({ ok: false, reason: 'season' }); // 🧧 新年家具 1/1～2/20 才賣
    if (!isOpen(CATALOG_BY_ID[id])) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 精靈家具 11/20 才開
    // 🎨 買的時候選的配色（0＝原色）
    const color = hasColors(CATALOG_BY_ID[id]) ? Math.floor(num(data.c, 0, ALL_COLORS.length - 1, 0)) : 0;
    // 🎫 月票家具、月票配色：月票開通（PASS_ON）而且月票有效才能買；買了永久保留
    const needRank = Math.max(CATALOG_BY_ID[id]?.pass ?? 0, ALL_COLORS[color]?.pass ?? 0);
    if (needRank && !PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (needRank && buyRank(wal, player?.vid) < needRank) return ack?.({ ok: false, reason: 'needPass' });
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    const n = id === 'tent' ? 1 : Math.max(1, Math.min(want, ownMax(h, CATALOG_BY_ID[id]) - (h.inv[id] ?? 0), Math.floor(wal.pc / price)));
    lastBuy = now;
    wal.pc -= price * n;
    if (id === 'tent') {
      h.tent = true;
      h.name = player.name;
      h.at = now;
      assignPlot(player.vid); // 🏕️ 分一個固定營位（最前面的空位）
    }
    else {
      h.inv[id] = (h.inv[id] ?? 0) + n;
      if (color) {
        h.cinv ??= {};
        h.cinv[`${id}~${color}`] = (h.cinv[`${id}~${color}`] ?? 0) + n;
      }
    }
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    bump('buys');
    socket.emit('wallet', { pc: wal.pc, delta: -price * n, reason: 'buy' });
    // 🛠️ 作者 11/27「家具買了布置沒有，重進才有」：同一個帳號開著的其他畫面（另一台手機、平板、另一個分頁）也馬上更新背包
    if (id !== 'tent') io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true, pc: wal.pc, home: publicHome(h), n });
  });

  // ---------- 布置自己的帳篷：放、轉、收起 ----------
  socket.on('homeEdit', (data = {}, ack) => {
    // 花色、造型在小舖也能換；擺家具要在自己的帳篷裡
    if (data.op === 'style' || data.op === 'shape' || data.op === 'yard' || data.op === 'sign' || data.op === 'frame' || data.op in DECO_OPS || String(data.op).slice(0, -1) in DECO_OPS) {
      data.op = String(data.op);
      const h = homes[player?.vid];
      if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
      const v = String(data.s ?? '');
      if (data.op.startsWith('fl2') && !hasLoft(h)) return ack?.({ ok: false, reason: 'locked' }); // 🪵 沒有二樓
      if (!(data.op in DECO_OPS) && data.op.slice(0, -1) in DECO_OPS) {
        // 🎨 花色換顏色（作者 12/2）：免費，現在用的花色要能調色
        if (!openNext()) return ack?.({ ok: false, reason: 'later' });
        if (!(v in DECO_COLOR_BY_ID)) return ack?.({ ok: false, reason: 'unknown' });
        const k = DECO_OPS[data.op.slice(0, -1)];
        const o = (k === 'w' ? WALL_BY_ID : FLOOR_BY_ID)[h.deco?.[k] ?? ''];
        if (!o?.tint) return ack?.({ ok: false, reason: 'locked' });
        h.deco = { ...(h.deco ?? {}), [`${k}c`]: v };
      } else if (data.op in DECO_OPS) {
        // 🎨 屋裡的地板／牆壁（作者 12/2）：基本色免費；花色第一次用 🌰 松果或 🧺 採集的東西二選一，換了永久
        if (!openNext()) return ack?.({ ok: false, reason: 'later' });
        const o = (data.op === 'wl' ? WALL_BY_ID : FLOOR_BY_ID)[v];
        if (!o) return ack?.({ ok: false, reason: 'unknown' });
        h.decoOwn ??= [];
        if (o.price && !h.decoOwn.includes(v)) {
          if (data.pay === 'mat') {
            wal.bk ??= {};
            if (!o.need || !canMake(wal.bk, o.need)) return ack?.({ ok: false, reason: 'need' });
            takeMaterials(wal.bk, o.need);
          } else {
            if ((wal?.pc ?? 0) < o.price) return ack?.({ ok: false, reason: 'coins' });
            wal.pc -= o.price;
            socket.emit('wallet', { pc: wal.pc, delta: -o.price, reason: 'buy' });
          }
          h.decoOwn.push(v);
          bump(`deco_${v}_${data.pay === 'mat' ? 'mat' : 'pc'}`);
          saveJson('players.json', players);
        }
        const k = DECO_OPS[data.op];
        h.deco = { ...(h.deco ?? {}), [k]: v, [`${k}c`]: '' }; // 換花色：顏色回到原本的
      } else if (data.op === 'frame') {
        // 🔭 換星空圓頂屋的骨架顏色（有圓頂屋才能換，免費）
        if (!FRAME_IDS.has(v)) return ack?.({ ok: false, reason: 'unknown' });
        if (!(h.shapes ?? []).includes('stardome')) return ack?.({ ok: false, reason: 'locked' });
        h.frame = v;
      } else if (data.op === 'sign') {
        // 🪧 換門牌：買過的；星空門牌要星空月票有效
        const sg = SIGN_BY_ID[v];
        if (!sg) return ack?.({ ok: false, reason: 'unknown' });
        if (sg.pass ? passTier(wal)?.id !== sg.pass && !isAuthorW(wal, player?.vid) : !(h.signs ?? ['wood']).includes(v)) return ack?.({ ok: false, reason: 'locked' });
        h.sign = v;
      } else if (data.op === 'yard') {
        // 🚙 門口擺設：s＝哪一樣，on＝擺出來（true）或收起來（false）
        //    大型一次 1 個（擺新的會換掉舊的）；小型最多 3 個
        if (!YARD_BY_ID[v] || !(h.yard?.own ?? []).includes(v)) return ack?.({ ok: false, reason: 'locked' });
        const y = normYard(h.yard);
        const put = data.on !== false;
        if (isBigYard(v)) y.on = put ? v : y.on === v ? null : y.on;
        else if (isDoorYard(v)) {
          y.dc = put ? [...new Set([...y.dc, v])] : y.dc.filter((id) => id !== v);
          const lan = y.dc.filter(isLantern); // 🏮 花燈每家最多 2 盞：掛新的，最早掛的先收起來
          if (lan.length > LAN_MAX) y.dc = y.dc.filter((id) => !lan.slice(0, lan.length - LAN_MAX).includes(id));
        }
        else if (!put) y.sm = y.sm.filter((id) => id !== v);
        else if (!y.sm.includes(v)) {
          if (y.sm.length >= YARD_SMALL_MAX) return ack?.({ ok: false, reason: 'smallFull' });
          y.sm.push(v);
        }
      } else if (data.op === 'style') {
        if (!TENT_STYLES.has(v)) return ack?.({ ok: false, reason: 'unknown' });
        if (GIFTS[v] && !(h.gifts ?? []).includes(v)) return ack?.({ ok: false, reason: 'locked' });
        h.style = v;
      } else {
        if (!(h.shapes ?? ['bell']).includes(v)) return ack?.({ ok: false, reason: 'locked' });
        h.shape = v;
      }
      saveJson('homes.json', homes);
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
      return ack?.({ ok: true, home: publicHome(h), basket: data.op in DECO_OPS ? wal?.bk ?? {} : undefined });
    }
    if (!player || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false, reason: 'notHome' });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    if (data.op === 'clearAll') {
      // 📦 一鍵全部收起（作者 11/14：想完全重來）：floor＝1 只收一樓、2 只收二樓、沒給＝全部
      const fl = Number(data.floor);
      h.items = (h.items ?? []).filter((it) => (fl === 1 ? isLoftCell(it.z) : fl === 2 ? !isLoftCell(it.z) : false));
      fixDine(h, player.vid);
      saveJson('homes.json', homes);
      saveJson('players.json', players);
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
      return ack?.({ ok: true, home: publicHome(h) });
    }
    if (data.op === 'setFloor') {
      // ✨ 一鍵布置、↩️ 復原（作者 11/24、11/25）：前端算好整層（或整間）的樣子，這裡一件一件檢查後整個換掉
      //   floor：1＝一樓、2＝二樓、0＝整間（復原用）；items：[{ i, x, z, r, c, fish }]，同一格照疊的順序（下面先）
      //   檢查：家具有在背包（available）、格子在地板上（validCell）、疊得上去（stackCheck）、不超過件數上限、魚缸的魚釣過而且放得下
      const fl = Number(data.floor);
      if (![0, 1, 2].includes(fl) || !Array.isArray(data.items) || data.items.length > ALL_ITEMS_CAP) return ack?.({ ok: false, reason: 'bad' });
      const onFloor = (it) => fl === 0 || (fl === 2) === isLoftCell(it.z);
      const h2 = { ...h, items: (h.items ?? []).filter((it) => !onFloor(it)) };
      const g = gridOf(h);
      for (const [n, raw] of data.items.entries()) {
        const i = String(raw?.i ?? '');
        const x = Number(raw?.x);
        const z = Number(raw?.z);
        const f = CATALOG_BY_ID[i];
        if (!f || i === 'tent') return ack?.({ ok: false, reason: 'unknown', n });
        if (!validCell(x, z, g, h) || !onFloor({ z })) return ack?.({ ok: false, reason: 'cell', n });
        const chk = stackCheck(h2, x, z, i);
        if (chk.reason) return ack?.({ ok: false, reason: chk.reason, n });
        const c = hasColors(f) ? Math.floor(num(raw.c, 0, ALL_COLORS.length - 1, 0)) : 0;
        if (available(h2, i, c) <= 0) return ack?.({ ok: false, reason: 'none', n });
        if (!roomFor(h2, i)) return ack?.({ ok: false, reason: 'tooMany', n }); // 地墊、隔間牆、家具分開算
        const it = { i, x, z, r: Math.floor(num(raw.r, 0, 3, 0)), l: chk.l };
        if (c) it.c = c;
        if (i === 'spider_nest' && raw.n >= 0 && raw.n < 99) it.n = raw.n | 0; // 🕸️ 一鍵布置、復原：還是原本那隻
        const fi = raw.fish == null ? -1 : Math.floor(num(raw.fish, -1, FISH_COUNT - 1, -1));
        if (fi >= 0 && f.fish && !JUNK.has(fi) && fi in (wal?.dex ?? {}) && fishFits(f, FISH[fi])) it.fish = fi;
        else if (aqTankFish(f, raw.fish, wal?.gdex)) it.fish = raw.fish; // 🦐 蝦蟹缸
        h2.items.push(it);
      }
      h.items = h2.items;
      fixDine(h, player.vid);
      saveJson('homes.json', homes);
      saveJson('players.json', players);
      io.to(rkey).emit('homeUpdate', { owner: homeId(homeOwner), home: publicHome(h) });
      return ack?.({ ok: true, home: publicHome(h), ...(h.dine ? dishView() : {}) });
    }
    const x = Number(data.x);
    const z = Number(data.z);
    if (!validCell(x, z, gridOf(h), h)) return ack?.({ ok: false, reason: 'cell' });
    // 一格可以疊好幾層（地墊→家具→小東西）；轉向、收起要指定第幾層，沒指定就是最上面那件
    const stack = stackAt(h.items, x, z);
    const lv = data.l == null ? stack.length - 1 : Math.floor(num(data.l, 0, 9, 0));
    const target = stack[lv] ?? null;
    if (data.op === 'place') {
      const i = String(data.i ?? '');
      // 作者 11/22：任務拿到的獎盃、小家具（小舖不賣）原本擺不出來 → 也認 quest
      // 12/5 施工區 9：熊老闆交換的限定擺飾（mer）原本不在白名單 → 擺不出來、跳「沒放成」
      if ((!SHOP[i] && !GIFT_FURNITURE.has(i) && !CATALOG_BY_ID[i]?.craft && !CATALOG_BY_ID[i]?.quest && !CATALOG_BY_ID[i]?.mer) || i === 'tent') return ack?.({ ok: false, reason: 'unknown' });
      const chk = stackCheck(h, x, z, i);
      if (chk.reason) return ack?.({ ok: false, reason: chk.reason });
      const c = hasColors(CATALOG_BY_ID[i]) ? Math.floor(num(data.c, 0, ALL_COLORS.length - 1, 0)) : 0;
      if (available(h, i, c) <= 0) return ack?.({ ok: false, reason: 'none' });
      if (!roomFor(h, i)) return ack?.({ ok: false, reason: 'tooMany' }); // 作者 12/2：地墊、隔間牆、家具分開算
      const it = { i, x, z, r: Math.floor(num(data.r, 0, 3, 0)), l: chk.l };
      if (c) it.c = c;
      h.items.push(it);
      fixWallSides(h.items, x, z); // 🧱 同一格第二片牆：不跟第一片貼同一邊
    } else if (data.op === 'fish') {
      // 🐠 大魚缸：放一條自己釣過的魚（-1＝拿出來）
      if (!target || !CATALOG_BY_ID[target.i]?.fish) return ack?.({ ok: false, reason: 'empty' });
      // 🦐 12/11 蝦蟹缸：放的是抓過的蝦、蜆（'aq_xxx'；-1＝拿出來）
      const aq = CATALOG_BY_ID[target.i].aq && (String(data.fish) === '-1' ? -1 : aqTankFish(CATALOG_BY_ID[target.i], String(data.fish), wal?.gdex));
      if (CATALOG_BY_ID[target.i].aq && !aq) return ack?.({ ok: false, reason: 'notCaught' });
      const f = aq ? -1 : Math.floor(num(data.fish, -1, FISH_COUNT - 1, -1));
      if (f >= 0 && (JUNK.has(f) || !(f in (wal?.dex ?? {})))) return ack?.({ ok: false, reason: 'notCaught' });
      if (f >= 0 && !fishFits(CATALOG_BY_ID[target.i], FISH[f])) return ack?.({ ok: false, reason: 'tooBig' });
      if (typeof aq === 'string') target.fish = aq;
      else if (f < 0) delete target.fish;
      else target.fish = f;
    } else if (data.op === 'rotate') {
      if (!target) return ack?.({ ok: false, reason: 'empty' });
      target.r = ((target.r ?? 0) + 1) % 4;
      // 🧱 同一格兩片牆：轉到另一片那一邊就再轉一次（不重疊）
      if (CATALOG_BY_ID[target.i]?.kind === 'wall' && stack.some((o) => o !== target && CATALOG_BY_ID[o.i]?.kind === 'wall' && (o.r ?? 0) === target.r)) target.r = (target.r + 1) % 4;
    } else if (data.op === 'move') {
      // ✋ 直接搬家：這一層連同上面疊的，一起搬到另一格的最上面
      const tx = Number(data.tx);
      const tz = Number(data.tz);
      if (!validCell(tx, tz, gridOf(h), h)) return ack?.({ ok: false, reason: 'cell' });
      if (!target) return ack?.({ ok: false, reason: 'empty' });
      const why = moveStack(h.items, x, z, lv, tx, tz);
      if (why) return ack?.({ ok: false, reason: why });
      fixWallSides(h.items, tx, tz);
    } else if (data.op === 'remove') {
      if (!target) return ack?.({ ok: false, reason: 'empty' });
      // 收起某一層：疊在它上面的也一起收回背包
      const drop = new Set(stack.slice(lv));
      h.items = h.items.filter((it) => !drop.has(it));
    } else return ack?.({ ok: false, reason: 'op' });
    if (h.dine && (data.op === 'move' || data.op === 'remove')) {
      fixDine(h, player.vid, data.op === 'move' ? { x, z } : null, data.op === 'move' ? { x: Number(data.tx), z: Number(data.tz) } : null);
      saveJson('players.json', players);
    }
    saveJson('homes.json', homes);
    io.to(rkey).emit('homeUpdate', { owner: homeId(homeOwner), home: publicHome(h) });
    ack?.({ ok: true, home: publicHome(h), ...(h.dine ? dishView() : {}) });
  });
  // ---------- 🍽️ 餐桌請客（11/14 作者）：主人把料理擺上餐桌，來玩的人坐下吃一份（每人每天一份），主人 +1 松果（一天最多 10） ----------
  const dineEmit = (h) => io.to(rkey).emit('homeUpdate', { owner: homeId(homeOwner), home: publicHome(h) });
  socket.on('dinePut', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false, reason: 'notHome' });
    const h = homes[player.vid];
    const x = Number(data.x);
    const z = Number(data.z);
    const tb = dineTableAt(h, x, z);
    const d = DISH_BY_ID[String(data.id ?? '')];
    if (!tb || !d) return ack?.({ ok: false });
    if (!(wal.dish?.[d.id] > 0)) return ack?.({ ok: false, reason: 'none' });
    h.dine ??= {};
    const list = (h.dine[`${x},${z}`] ??= []);
    if (list.length >= tb.dine) return ack?.({ ok: false, reason: 'full' });
    list.push(d.id);
    wal.dish[d.id]--;
    if (!wal.dish[d.id]) delete wal.dish[d.id];
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    dineEmit(h);
    ack?.({ ok: true, home: publicHome(h), ...dishView() });
  });
  socket.on('dineBack', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false });
    const h = homes[player.vid];
    const k = `${Number(data.x)},${Number(data.z)}`;
    const list = h?.dine?.[k];
    if (!list?.length) return ack?.({ ok: false });
    wal.dish ??= {};
    for (const d of list) wal.dish[d] = (wal.dish[d] ?? 0) + 1;
    delete h.dine[k];
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    dineEmit(h);
    ack?.({ ok: true, home: publicHome(h), ...dishView() });
  });
  /**
   * 🛝 12/7 作者「盪鞦韆、彈跳床、泡澡也能有稱號」：前端坐上去時送 'fun' { k }
   *   這些都在前端判斷（伺服器沒有座位資料）→ 防洗：同一種 2 分鐘內只算一次
   *   泡澡、彈簧床要在帳篷裡；鞦韆在帳篷（輪胎鞦韆）或帳篷營地（雙人鞦韆椅、樹屋鞦韆）
   */
  socket.on('fun', (data = {}) => {
    const k = { bath: 'bath', bounce: 'bounce', swing: 'swing' }[String(data.k ?? '')];
    if (!k || !wal || !open1211()) return;
    if (k !== 'swing' ? roomId !== 'home' : roomId !== 'home' && baseRoom(roomId) !== 'campground') return;
    const now = Date.now();
    socket.data.funAt ??= {};
    if (now - (socket.data.funAt[k] ?? 0) < 120000) return;
    socket.data.funAt[k] = now;
    tcount(k); // 12/30 作者 19:43：拿掉一天 5 次，隔 2 分鐘算一次就好（說明有寫）
  });
  socket.on('dineEat', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'home' || !homeOwner) return ack?.({ ok: false });
    if (homeOwner === player.vid) return ack?.({ ok: false, reason: 'mine' });
    const h = homes[homeOwner];
    const x = Number(data.x);
    const z = Number(data.z);
    const k = `${x},${z}`;
    const list = h?.dine?.[k];
    if (!dineTableAt(h, x, z) || !list?.length) return ack?.({ ok: false, reason: 'empty' });
    const d0 = dayKey();
    h.dineTook ??= {};
    if (h.dineTook[player.vid] === d0) return ack?.({ ok: false, reason: 'took' });
    for (const [v, day] of Object.entries(h.dineTook)) if (day !== d0) delete h.dineTook[v];
    h.dineTook[player.vid] = d0;
    const dish = list.shift();
    if (!list.length) delete h.dine[k];
    // 😋 跟自己吃料理一樣有飽飽效果
    const fx = DISH_FX[dish];
    if (fx) wal.buff = { k: fx[0], lv: fx[1], until: Date.now() + BUFF_MS * (DISH_BY_ID[dish]?.long ? 1.5 : 1), d: dish };
    // 主人 +1 松果（一天最多 10 顆）＋通知
    h.dineGain = h.dineGain?.d === d0 ? h.dineGain : { d: d0, n: 0 };
    const gain = h.dineGain.n < 10 ? 1 : 0;
    if (gain) {
      h.dineGain.n++;
      giveTo(homeOwner, 1, 'dine');
    }
    for (const sk of io.sockets.sockets.values()) if (sk.data.vid === homeOwner) sk.emit('dineAte', { name: player.name, dish, gain });
    awayLog(homeOwner, 'dine', player.vid, dish); // 🏕️ 你不在的時候⋯
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    io.to(rkey).emit('ate', { id: socket.id, dish });
    dineEmit(h);
    chal('dine'); // 📒 在朋友家吃一份
    // 🍽️ 12/7 作者：去朋友家吃料理、被吃料理的主人；請吃黑暗料理 → 壞心腸主人（dineTook：同一家一天只能吃一份，天然防洗）
    const dark = DISH_FX[dish]?.[0] === 'burnt';
    tcount('dineOut');
    if (dark) tcount('darkEat');
    const ow = players[homeOwner];
    if (ow) {
      ow.cnt ??= {};
      ow.cnt.dineHost = (ow.cnt.dineHost ?? 0) + 1;
      if (dark) ow.cnt.darkHost = (ow.cnt.darkHost ?? 0) + 1;
      titleCheckVid(homeOwner);
    }
    if (homeOwner !== player.vid) {
      questEv(homeOwner, 'guest', 1, { who: player.vid }); // 📒 主人：有人來吃（12/28 作者：同網路也算）
    }
    ack?.({ ok: true, dish, buff: wal.buff ?? null });
  });
  // 🐾 買動物外型：kind＝fur（特殊毛色索引）／tail／ear
  socket.on('lookInfo', (data, ack) => ack?.(wal ? { ok: true, looks: wal.looks ?? {} } : { ok: false }));
  socket.on('buyLook', (data = {}, ack) => {
    if (!wal) return ack?.({ ok: false, reason: 'noWallet' });
    const kind = String(data.kind ?? '');
    const item =
      kind === 'fur' ? PREMIUM_FUR.find((x) => x.i === Number(data.id)) : kind === 'tail' ? TAIL_BY_ID[data.id] : kind === 'ear' ? EAR_BY_ID[data.id] : null;
    if (!item) return ack?.({ ok: false, reason: 'unknown' });
    const key = kind === 'fur' ? item.i : item.id;
    wal.looks ??= {};
    wal.looks[kind] ??= [];
    if (wal.looks[kind].includes(key)) return ack?.({ ok: false, reason: 'owned' });
    if (wal.pc < item.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= item.price;
    wal.looks[kind].push(key);
    saveJson('players.json', players);
    bump('buys');
    socket.emit('wallet', { pc: wal.pc, delta: -item.price, reason: 'buy' });
    ack?.({ ok: true, pc: wal.pc, looks: wal.looks });
  });
  // 👤 記住自己取的名字和外型（換裝置用帳號登入就會跟著回來）
  socket.on('saveLook', (data = {}) => {
    if (!wal) return;
    const name = String(data.name ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12);
    if (!name) return;
    // 👤 at＝玩家最後改名字／外型的時間：比帳號裡的舊就不蓋掉（另一台裝置剛改過的名字才不會被這台舊的蓋回去）
    const at = Math.floor(num(data.at, 0, Date.now() + 60000, 0));
    if (wal.look?.name && at < (wal.look.at ?? 0)) return;
    noteName(wal, name);
    wal.look = { name, fur: Math.floor(num(data.fur, 0, 50, 0)), species: Math.floor(num(data.species, 0, 50, 0)), tail: TAIL_BY_ID[data.tail] ? data.tail : '', ear: EAR_BY_ID[data.ear] ? data.ear : '', at: at || wal.look?.at || 0 };
    saveJson('players.json', players);
  });

  // 📖 把以前存在瀏覽器裡的魚簍紀錄存進帳號（只顯示，不送松果；換手機登入也看得到）
  socket.on('dexSync', (data = {}, ack) => {
    if (!wal) return ack?.({ ok: false });
    wal.dexOld ??= {};
    let changed = false;
    for (const [k, v] of Object.entries(data.dex ?? {}).slice(0, FISH_COUNT)) {
      const i = Number(k);
      const size = Math.round(num(v, 0, FISH_MAX_CM, 0));
      if (!Number.isInteger(i) || i < 0 || i >= FISH_COUNT || size <= 0) continue;
      if (size > (wal.dexOld[i] ?? 0)) {
        wal.dexOld[i] = size;
        changed = true;
      }
    }
    if (changed) saveJson('players.json', players);
    ack?.({ ok: true, dex: dexView(wal) });
  });

  // 💡 給建議：每天第一則送 3 顆松果
  let lastIdea = 0;
  socket.on('idea', (data = {}, ack) => {
    if (!player) return ack?.({ ok: false });
    const text = String(data.text ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 200);
    if (text.length < 4) return ack?.({ ok: false, reason: 'short' });
    const now = Date.now();
    if (now - lastIdea < 60000) return ack?.({ ok: false, reason: 'tooFast' });
    lastIdea = now;
    ideas.push({ n: player.name, t: text, at: now });
    ideas = ideas.slice(-2000);
    saveJson('ideas.json', ideas);
    // 作者 11/17：不再送松果（有人為了松果亂留言）
    console.log(`[建議] ${player.name}：${text.slice(0, 60)}`);
    ack?.({ ok: true, gain: 0 });
  });

  // 🎁 分享一次就送「營火明信片牆」（每人一次）
  // 👒 每天第一次分享：送今天的每日造型（每天換一款）
  socket.on('shared', (data, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const d = dayKey();
    const first = !wal.shared;
    const todayFirst = wal.sd2 !== d;
    if (!first && !todayFirst) return ack?.({ ok: false, reason: 'done' });
    wal.shared = true;
    wal.sd2 = d;
    saveJson('players.json', players);
    if (todayFirst && !data?.staff) bump('shares');
    const kind = String(data?.kind ?? '').slice(0, 12);
    if (kind === 'invite' && todayFirst) bump('invShares');
    // 每日造型不再按了就送（以前傳到只有自己的群組也拿得到）：要有朋友點連結進來待滿 1 分鐘才送（見 addStay 'share'）
    ack?.({ ok: true, gift: first ? grantGift(player.vid, 'postcard') : null, outfit: null });
  });
  socket.on('outfitInfo', (data, ack) => ack?.(wal ? { ok: true, ...outfitView(wal) } : { ok: false }));
  socket.on('wear', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const slot = OUTFIT_SLOTS.includes(data.slot) ? data.slot : null;
    if (!slot) return ack?.({ ok: false });
    const id = data.id ? String(data.id) : null;
    if (id && (OUTFIT_BY_ID[id]?.slot !== slot || !wal.outfits?.includes(id))) return ack?.({ ok: false, reason: 'notOwned' });
    wal.wear ??= {};
    if (id) wal.wear[slot] = id;
    else delete wal.wear[slot];
    saveJson('players.json', players);
    player.ot = wearCodes(wal);
    player.oc = wearColorCodes(wal); // 🎨
    syncRack(player.vid);
    socket.to(rkey).emit('outfit', { id: socket.id, ot: player.ot, oc: player.oc });
    ack?.({ ok: true, wear: wal.wear });
  });

  // 🎨 12/18 換色（魔法少女、女僕）：自己有的那件、清單裡的顏色才能換；換了同房間的人馬上看到
  socket.on('wearColor', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const id = String(data.id ?? '');
    const o = OUTFIT_BY_ID[id];
    const c = Math.floor(num(data.c, 0, 0x7fffffff, 0)); // 🎨 假髮自己選的顏色是很大的數字（outfits.js paintC）
    if (!okC(o, c) || !wal.outfits?.includes(id)) return ack?.({ ok: false, reason: 'bad' });
    if (o.fishPick ? !kiteMine(c, wal.dex, wal.shiny) : o.src === 'fish' && !outfitColsOf(wal, id).includes(c)) return ack?.({ ok: false, reason: 'buy', wearC: wal.wearC ?? {} }); // 🎨 一色一買：沒買的顏色不能換
    wal.wearC = { ...(wal.wearC ?? {}), [id]: c };
    if (!c) delete wal.wearC[id];
    saveJson('players.json', players);
    player.oc = wearColorCodes(wal);
    socket.to(rkey).emit('outfit', { id: socket.id, ot: player.ot, oc: player.oc });
    ack?.({ ok: true, wearC: wal.wearC });
  });
  // 🧢 釣客造型（作者 11/29）：小舖用松果買，買了直接穿上
  //   🎨 12/18 作者：有顏色的造型「像家具一樣，一色一買」：買的時候選一色（data.c），想要別的顏色再付一次原價
  socket.on('buyOutfit', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    const o = OUTFIT_BY_ID[String(data.id ?? '')];
    if (!o || o.src !== 'fish' || o.gone || !(o.price > 0)) return ack?.({ ok: false, reason: 'unknown' }); // gone：不賣了
    if (!isOpen(o) && !isAuthorW(wal, player.vid)) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 廚師套裝 1/1、羽絨背心 1/7（🪄 作者帳號可以先買來測）
    const c = o.colors ? Math.floor(num(data.c, 0, o.colors.length - 1, 0)) : 0;
    const had = !!wal.outfits?.includes(o.id);
    if (had && (!o.colors || outfitColsOf(wal, o.id).includes(c))) return ack?.({ ok: false, reason: 'have' });
    if (wal.pc < o.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    if (o.pearl && (wal.bk?.tl_pearl ?? 0) < o.pearl) return ack?.({ ok: false, reason: 'pearl', have: wal.bk?.tl_pearl ?? 0 }); // 🫧 珍珠項鍊：還要珍珠
    if (o.pearl) (wal.bk.tl_pearl -= o.pearl) <= 0 && delete wal.bk.tl_pearl;
    wal.pc -= o.price;
    if (o.colors) {
      wal.oc = { ...(wal.oc ?? {}), [o.id]: [...new Set([...(had ? outfitColsOf(wal, o.id) : []), c])].sort((a, b) => a - b) }; // 🎨 有哪幾色
      wal.wearC = { ...(wal.wearC ?? {}), [o.id]: c }; // 買了直接穿這色
      if (!c) delete wal.wearC[o.id];
    }
    if (!had) wal.outfits = [...(wal.outfits ?? []), o.id];
    wal.wear = { ...(wal.wear ?? {}), [o.slot]: o.id };
    player.ot = wearCodes(wal);
    player.oc = wearColorCodes(wal); // 🎨
    syncRack(player.vid);
    bump(`fwear_${o.id}`);
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -o.price, reason: 'outfit' });
    socket.to(rkey).emit('outfit', { id: socket.id, ot: player.ot, oc: player.oc });
    console.log(`[買造型] ${player.name} ${o.zh}${o.colors ? `（${o.czh?.[c] ?? c}${had ? '，加買顏色' : ''}）` : ''} -${o.price}`);
    ack?.({ ok: true, pc: wal.pc, outfits: wal.outfits, wear: wal.wear, oc: wal.oc ?? {}, wearC: wal.wearC ?? {}, basket: wal.bk ?? {} });
  });
  // 👒 12/23 試衣間（handlers/fitting.js）：搭配好一次買、一次換整套、我的搭配
  const wearDone = () => {
    player.ot = wearCodes(wal);
    player.oc = wearColorCodes(wal);
    syncRack(player.vid);
    saveJson('players.json', players);
    socket.to(rkey).emit('outfit', { id: socket.id, ot: player.ot, oc: player.oc });
    return { outfits: wal.outfits ?? [], wear: wal.wear ?? {}, wearC: wal.wearC ?? {}, oc: wal.oc ?? {} };
  };
  // 🗑️ 12/24 作者「無法刪除本來開放但不要的（造型之類）」：作者帳號可以把衣櫃裡的造型拿掉、再拿回來（一般玩家沒有，免得誤刪買的東西）
  socket.on('tossLooks', (data = {}, ack) => {
    if (!player?.vid || !wal || !isAuthorW(wal, player.vid)) return ack?.({ ok: false });
    if (data?.back) {
      const back = Object.entries(wal.toss ?? {}).filter(([id]) => OUTFIT_BY_ID[id]);
      for (const [id, x] of back) {
        if (!wal.outfits?.includes(id)) (wal.outfits ??= []).push(id);
        if (x.oc) wal.oc = { ...(wal.oc ?? {}), [id]: [...new Set([...(wal.oc?.[id] ?? []), ...x.oc])].sort((a, b) => a - b) };
      }
      delete wal.toss;
      return ack?.({ ok: true, n: back.length, toss: 0, ...wearDone() });
    }
    const ids = [...new Set(Array.isArray(data?.ids) ? data.ids.slice(0, 300) : [])].filter((id) => typeof id === 'string' && wal.outfits?.includes(id));
    if (!ids.length) return ack?.({ ok: false });
    wal.toss ??= {};
    for (const id of ids) {
      wal.toss[id] = wal.oc?.[id] ? { oc: wal.oc[id] } : {};
      if (wal.oc) delete wal.oc[id]; // 不清掉的話，登入時會照「有哪幾色」又補回來
      if (wal.wearC) delete wal.wearC[id];
      for (const [sl, w] of Object.entries(wal.wear ?? {})) if (w === id) delete wal.wear[sl];
    }
    wal.outfits = wal.outfits.filter((id) => !ids.includes(id));
    console.log(`[衣櫃] 作者拿掉 ${ids.length} 件造型`);
    ack?.({ ok: true, n: ids.length, toss: Object.keys(wal.toss).length, ...wearDone() });
  });
  // 🪴 5/1 盆栽帽：戴著每分鐘長一點，換階段同房間的人也看得到
  const potGrew = () => {
    const c = potHat.minute(wal);
    if (c == null) return;
    player.oc = wearColorCodes(wal);
    saveJson('players.json', players);
    if (rkey) socket.to(rkey).emit('outfit', { id: socket.id, ot: player.ot, oc: player.oc });
    for (const s2 of socketsOf(player.vid)) s2.emit('potGrow', { c, wearC: wal.wearC });
  };
  socket.on('potSwap', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const r = potHat.swap(wal);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    ack?.({ ok: true, ...wearDone(), basket: wal.bk ?? {}, pot: potHat.view(wal) });
  });
  socket.on('fitInfo', (_d, ack) => {
    if (!wal) return ack?.({ ok: false });
    ack?.({ ok: true, pot: potHat.view(wal), toss: isAuthorW(wal, player?.vid) ? Object.keys(wal.toss ?? {}).length : undefined, sets: wal.wsets ?? [], pass: fitting.hasPass(wal, player?.vid), looks: passLooksNow().map((o) => ({ id: o.id, price: o.price })) });
  });
  socket.on('buyLooks', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false, reason: 'noWallet' });
    const r = fitting.buyLooks(wal, player.vid, data?.items);
    if (!r.ok) return ack?.(r);
    socket.emit('wallet', { pc: wal.pc, delta: -r.total, reason: 'outfit' });
    console.log(`[試衣間] ${player.name} 一起買 ${r.names.join('、')} -${r.total}`);
    ack?.({ ...r, ...wearDone(), basket: wal.bk ?? {} });
  });
  socket.on('wearAll', (data = {}, ack) => {
    if (!player || !wal) return ack?.({ ok: false });
    fitting.wearAll(wal, data);
    ack?.({ ok: true, ...wearDone() });
  });
  socket.on('wearSet', (data = {}, ack) => {
    if (!player || !wal) return ack?.({ ok: false });
    const r = fitting.wearSet(wal, data);
    if (r.ok) saveJson('players.json', players);
    ack?.(r);
  });
  // 🐟 魚拓標本（作者 11/29）：帳篷裡有標本牆 → 選一種釣過的魚，用最大紀錄做標本（換成更大的也要再付一次）
  const mountWallsOf = (h) => Math.min(MOUNT_WALLS_MAX, h?.inv?.fish_mount ?? 0);
  socket.on('mountInfo', (_d, ack) => {
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h) return ack?.({ ok: false });
    ack?.({ ok: true, walls: mountWallsOf(h), mounts: h.mounts ?? [], dex: wal.dex ?? {}, dexAt: wal.dexAt ?? {}, price: MOUNT_PRICE, pc: wal.pc });
  });
  socket.on('mountFish', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h) return ack?.({ ok: false, reason: 'noWallet' });
    const slot = Math.floor(Number(data.slot));
    const f = Math.floor(Number(data.f));
    if (!(slot >= 0 && slot < mountWallsOf(h) * 3)) return ack?.({ ok: false, reason: 'slot' });
    const size = wal.dex?.[f] ?? 0;
    if (!FISH[f] || FISH[f].junk || !(size > 0)) return ack?.({ ok: false, reason: 'noFish' });
    const cur = h.mounts?.[slot];
    if (cur && cur.f === f && cur.s >= size) return ack?.({ ok: false, reason: 'same' });
    if (wal.pc < MOUNT_PRICE) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= MOUNT_PRICE;
    h.mounts = [...(h.mounts ?? [])];
    while (h.mounts.length < slot) h.mounts.push(null);
    h.mounts[slot] = { f, s: size, d: wal.dexAt?.[f] ?? dayKey() };
    bump('mount');
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    socket.emit('wallet', { pc: wal.pc, delta: -MOUNT_PRICE, reason: 'mount' });
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    console.log(`[做標本] ${player.name} ${FISH[f].name} ${size}cm`);
    ack?.({ ok: true, pc: wal.pc, mounts: h.mounts });
  });
  // 🦋 2/22 蟲屋：放一隻（用掉採集籃 1 隻，原本那隻還給你）；id 空的＝拿出來
  socket.on('bugHouse', (data = {}, ack) => {
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h || !lampOpen() || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false });
    const slot = Math.floor(Number(data.slot));
    if (!(slot >= 0 && slot < Math.min(HOUSE_MAX, h.inv?.bug_house ?? 0) * HOUSE_SLOTS)) return ack?.({ ok: false, reason: 'slot' });
    const id = String(data.id ?? '');
    wal.bk ??= {};
    if (id && (GATHER_ITEMS.find((x) => x.id === id)?.type !== 'bug' || !(wal.bk[id] > 0))) return ack?.({ ok: false, reason: 'none' });
    const list = [...(h.bugH ?? [])];
    while (list.length <= slot) list.push(null);
    const old = list[slot];
    if (old) wal.bk[old.id] = (wal.bk[old.id] ?? 0) + 1;
    if (id) wal.bk[id]--;
    list[slot] = id ? { id, ...(data.sh === true && wal.bugS?.[id] > 0 ? { sh: 1 } : {}) } : null;
    while (list.length && !list.at(-1)) list.pop();
    h.bugH = list;
    bump('bugHouse');
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true, basket: wal.bk, bugH: h.bugH });
  });
  // 🕸️ 2/22 蜘蛛小窩：放、餵、取名字、拿出來（handlers/spiders.js）
  socket.on('spiderNest', (data, ack) => {
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false });
    const d = data ?? {};
    const r = spiderNestAct(h, wal, d, dayKey());
    if (r.err) return ack?.({ ok: false, reason: r.err });
    if (d.a === 'put' || d.a === 'feed') bump(d.a === 'put' ? 'spiderPut' : 'spiderFeed');
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true, basket: wal.bk, spN: h.spN, nest: r.nest, grew: r.grew });
  });
  // 🦜 3/15 鸚鵡（handlers/parrots.js）：買、帶著、站哪裡、餵水果、教說話
  const parrotDone = (ack, r, extra = {}) => {
    if (r.err) return ack?.({ ok: false, reason: r.err });
    const h = homes[player.vid];
    if (h) {
      const list = parrots.homeList(wal);
      if ((h.prt ?? []).join() !== list.join()) {
        h.prt = list;
        saveJson('homes.json', homes);
        io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
      }
    }
    saveJson('players.json', players);
    const pt = parrots.pub(wal);
    const sig = JSON.stringify(pt);
    if (sig !== socket.data.ptSig && rkey) socket.to(rkey).emit('parrot', { id: socket.id, pt });
    socket.data.ptSig = sig;
    ack?.({ ...parrots.view(wal), pt, ...extra });
  };
  const noBird = (ack) => (!wal || !player?.vid ? (ack?.({ ok: false }), true) : false);
  socket.on('parrotInfo', (_d, ack) => noBird(ack) || parrotDone(ack, {}));
  socket.on('parrotBuy', (data = {}, ack) => {
    if (noBird(ack)) return;
    if (Date.now() - lastBuy < 800) return ack?.({ ok: false, reason: 'tooFast' });
    const r = parrots.buy(wal, String(data.k ?? ''));
    if (!r.err) {
      lastBuy = Date.now();
      bump('parrotBuy'), bump('buys');
      socket.emit('wallet', { pc: wal.pc, delta: -r.price, reason: 'buy' });
      console.log(`[鸚鵡] ${player.name} 買了 ${data.k}（${r.price}）`);
    }
    parrotDone(ack, r, { pc: wal.pc });
  });
  socket.on('parrotSet', (data = {}, ack) => noBird(ack) || parrotDone(ack, parrots.set(wal, { on: data.on === undefined ? undefined : String(data.on), pos: data.pos, q: data.q === undefined ? undefined : data.q === true })));
  socket.on('parrotFeed', (data = {}, ack) => {
    if (noBird(ack)) return;
    const r = parrots.feed(wal, String(data.k ?? ''), String(data.id ?? ''));
    if (!r.err) bump('parrotFeed');
    parrotDone(ack, r, { fav: r.fav, up: r.up, basket: wal.bk });
  });
  // 🏠 12/31 作者「可」：去別人帳篷按鸚鵡，說主人教牠的句子
  socket.on('parrotHear', (data = {}, ack) => {
    if (!player || roomId !== 'home') return ack?.({ ok: false });
    const w = players[homeOwner];
    const words = w ? parrots.heard(w, String(data.k ?? '')) : null;
    ack?.(words ? { ok: true, w: words } : { ok: false });
  });
  let lastTeach = 0;
  socket.on('parrotTeach', (data = {}, ack) => {
    if (noBird(ack)) return;
    if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'mute' });
    if (Date.now() - lastTeach < 800) return ack?.({ ok: false, reason: 'tooFast' });
    lastTeach = Date.now();
    const r = parrots.teach(wal, String(data.k ?? ''), data.text);
    if (r.text) {
      bump('parrotTeach');
      logChat({ at: Date.now(), name: player.name, hid: homeId(player.vid), where: '🦜 教鸚鵡', ch: chan?.ch ?? 0, text: r.text }); // 🛡️ 後台看得到教了什麼
    }
    parrotDone(ack, r, { text: r.text });
  });
  socket.on('parrotForget', (data = {}, ack) => noBird(ack) || parrotDone(ack, parrots.forget(wal, String(data.k ?? ''), Math.floor(num(data.i, 0, 99, 0)))));
  // 🏺 醃鹹蛋陶缸（作者 12/15）：按一下＝先收醃好的鹹鴨蛋，再把採集籃的鴨蛋放進去（放得下多少放多少）
  socket.on('pickle', (_d, ack) => {
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h) return ack?.({ ok: false, reason: 'noWallet' });
    const cap = pickleCap(h);
    if (!cap) return ack?.({ ok: false, reason: 'noJar' });
    const now = Date.now();
    const list = (h.pickle ?? []).filter((t) => Number.isFinite(t));
    const { ready } = pickleState(list, now);
    let left = list.filter((t) => now - t < PICKLE_MS);
    const room = Math.max(0, cap - left.length);
    // 🧂 12/15 作者：醃蛋要用鹽（自由料理的調味料，一包 5 🌰 用 5 次）→ 每放 1 顆用掉 1 次
    const salt = wal.sea?.salt ?? 0;
    const eggs = wal.bk?.duck_egg ?? 0;
    const put = Math.min(room, eggs, salt);
    const noSalt = room > 0 && eggs > 0 && salt < Math.min(room, eggs);
    if (put) wal.sea.salt -= put;
    wal.bk = { ...(wal.bk ?? {}) };
    if (ready) wal.bk.salt_egg = (wal.bk.salt_egg ?? 0) + ready;
    if (put) wal.bk.duck_egg -= put;
    left = [...left, ...Array(put).fill(now)];
    h.pickle = left;
    if (ready || put) {
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    }
    ack?.({ ok: true, got: ready, put, cap, noSalt, salt: wal.sea?.salt ?? 0, eggs: wal.bk.duck_egg ?? 0, ...pickleState(left, now), basket: wal.bk });
  });
  // 🧺 12/19 竹篩曬盤（作者：海鮮的去處 1；跟醃缸一樣）：按一下＝先收曬好的乾貨，再把採集籃的蝦、蟹、蜆、牡蠣（★1～★2）攤上去
  // 🦐🐚 12/21 作者：讓玩家選「曬蝦米／曬干貝」（原本誰最多先曬誰，蜆多的人永遠只拿到干貝）→ want：'shrimp'｜'scallop'｜'none'（只收曬好的）
  socket.on('dry', (_d, ack) => {
    const want = { shrimp: 'dried_shrimp', scallop: 'dried_scallop', none: '-' }[_d?.want] ?? null;
    const h = player?.vid ? homes[player.vid] : null;
    if (!wal || !h) return ack?.({ ok: false, reason: 'noWallet' });
    const cap = dryCap(h);
    if (!cap) return ack?.({ ok: false, reason: 'noTray' });
    const now = Date.now();
    const list = (h.dry ?? []).filter((x) => Array.isArray(x) && Number.isFinite(x[0]));
    const { ready } = dryState(list, now);
    let left = list.filter(([t]) => now - t < DRY_MS_SERVER);
    wal.bk = { ...(wal.bk ?? {}) };
    const got = {};
    for (const out of ready) {
      wal.bk[out] = (wal.bk[out] ?? 0) + 1;
      got[out] = (got[out] ?? 0) + 1;
    }
    let room = Math.max(0, cap - left.length);
    let put = 0;
    for (const [id] of dryable(wal.bk, materialOf)) {
      if (want && DRY_OUT[materialOf(id).type] !== want) continue;
      while (room > 0 && wal.bk[id] > 0) {
        wal.bk[id]--;
        left.push([now, DRY_OUT[materialOf(id).type]]);
        room--;
        put++;
      }
      if (!wal.bk[id]) delete wal.bk[id];
      if (!room) break;
    }
    h.dry = left;
    if (ready.length || put) {
      saveJson('players.json', players);
      saveJson('homes.json', homes);
      io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    }
    ack?.({ ok: true, got, put, cap, n: left.length, ...dryState(left, now), basket: wal.bk });
  });
  // 🪱 特殊魚餌（作者 11/29）：買了放背包（wal.lures），釣魚時掛上（wal.lure＝{ k, until }）
  const lureView = () => ({ lures: wal?.lures ?? {}, lure: wal?.lure && wal.lure.until > Date.now() ? { k: wal.lure.k, left: wal.lure.until - Date.now() } : null });
  socket.on('lureInfo', (_d, ack) => ack?.(wal ? { ok: true, ...lureView() } : { ok: false }));
  socket.on('buyLure', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    const L = LURES[String(data.id ?? '')];
    if (!L) return ack?.({ ok: false, reason: 'unknown' });
    const n = Math.max(1, Math.min(5, Number(data.n) || 1));
    const have = wal.lures?.[L.id] ?? 0;
    if (have + n > LURE_BAG_MAX) return ack?.({ ok: false, reason: 'bagFull' });
    if (wal.pc < L.price * n) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= L.price * n;
    wal.lures = { ...(wal.lures ?? {}), [L.id]: have + n };
    bump(`lure_${L.id}`, n);
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -L.price * n, reason: 'lure' });
    ack?.({ ok: true, pc: wal.pc, ...lureView() });
  });
  socket.on('useLure', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    if (!player || !wal || !player.vid) return ack?.({ ok: false });
    const k = String(data.id ?? '');
    const bug = k === 'bug' && open1204(); // 🐛 活餌：從採集籃拿 3 隻蟲（12/11 開）
    if (bug ? !canMake(wal.bk ?? {}, BUG_BAIT.need) : !LURE_IDS.includes(k) || !(wal.lures?.[k] > 0)) return ack?.({ ok: false, reason: bug ? 'noBug' : 'none' });
    if (!['lake_dock', 'forest_main'].includes(roomId)) return ack?.({ ok: false, reason: 'place' });
    if (miniNow()?.kind === 'fish') return ack?.({ ok: false, reason: 'contest' }); // 作者 11/29：釣魚大賽期間特殊魚餌都不能用（只能用原本的魚飼料）
    const now = Date.now();
    // 🛡️ 12/5：同一條連線 2 秒內重複掛餌只算第一次（前端魚餌選單重複送出的 bug，保險不多扣）
    if (now - (socket.data.lureAt ?? 0) < 2000) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.lureAt = now;
    const cur = wal.lure && wal.lure.until > now ? wal.lure : null;
    if (cur && cur.k === k && cur.until - now > LURE_MS) return ack?.({ ok: false, reason: 'tooMany' });
    if (bug) takeMaterials(wal.bk, BUG_BAIT.need);
    else wal.lures = { ...wal.lures, [k]: wal.lures[k] - 1 };
    wal.lure = { k, until: (cur && cur.k === k ? cur.until : now) + LURE_MS }; // 換另一種：蓋掉原本的
    wal.feedUntil = 0; // 作者 11/29：一次只有一種餌有效（掛上夜光餌、深水餌＝魚飼料結束）
    bump(`lureUse_${k}`);
    saveJson('players.json', players);
    socket.to(rkey).emit('feedThrow', { id: socket.id });
    ack?.({ ok: true, ...lureView(), basket: bug ? wal.bk : undefined });
  });
  // 🎣 釣竿收藏（作者 11/29）：小舖用松果買，買了永久是你的、直接換上
  socket.on('buyRod', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    const r = ROD_SHOP_BY_ID[String(data.id ?? '')];
    if (!r) return ack?.({ ok: false, reason: 'unknown' });
    if (wal.rods?.includes(r.id)) return ack?.({ ok: false, reason: 'have' });
    if (r.pass && !PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (r.pass && !passActive(wal) && !isAuthorW(wal, player?.vid)) return ack?.({ ok: false, reason: 'needPass' }); // 🎨 月票調色釣竿：有月票才能買
    if (wal.pc < r.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= r.price;
    wal.rods = [...(wal.rods ?? []), r.id];
    wal.rod = r.id;
    if (isPaintRod(r.id)) wal.rodPaints = { ...(wal.rodPaints ?? {}), [r.id]: paintOf(data.cols) };
    player.rd = rdOf(wal);
    bump(`rod_${r.id}`);
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -r.price, reason: 'rod' });
    socket.to(rkey).emit('rodSkin', { id: socket.id, rd: player.rd });
    console.log(`[買釣竿] ${player.name} ${r.zh} -${r.price}`);
    ack?.({ ok: true, pc: wal.pc, rods: wal.rods, rod: r.id, cols: isPaintRod(r.id) ? paintColsOf(wal, r.id) : null });
  });
  // 🎨 月票調色釣竿：換顏色（免費，買過就能換；月票到期也能換）
  socket.on('rodPaint', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    const id = isPaintRod(data.id) ? data.id : 'paint';
    if (!wal || !player || !wal.rods?.includes(id)) return ack?.({ ok: false });
    wal.rodPaints = { ...(wal.rodPaints ?? {}), [id]: paintOf(data.cols) };
    if (wal.rod === id) {
      player.rd = rdOf(wal);
      socket.to(rkey).emit('rodSkin', { id: socket.id, rd: player.rd });
    }
    saveJson('players.json', players);
    ack?.({ ok: true, cols: wal.rodPaints[id] });
  });
  // 🎄 換釣竿皮膚（'' 原本的木頭竿；其他要有拿到：wal.rods）
  socket.on('rodSkin', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const id = String(data.id ?? '');
    if (id && !wal.rods?.includes(id)) return ack?.({ ok: false, reason: 'notOwned' });
    if (id === XEV_ROD) wal.rodX = true; // 🎄 聖誕竿是外觀，不換掉手上的釣竿
    else wal.rod = id;
    player.rd = rdOf(wal);
    saveJson('players.json', players);
    socket.to(rkey).emit('rodSkin', { id: socket.id, rd: player.rd });
    ack?.({ ok: true, rod: wal.rod ?? '', rodX: rodXOn(wal) });
  });
  // 🎄 作者 11/29：「套用聖誕外觀」開關（任何釣竿都能套，加成照舊）
  socket.on('rodXmas', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    if (!wal.rods?.includes(XEV_ROD)) return ack?.({ ok: false, reason: 'notOwned' });
    wal.rodX = !!data.on;
    player.rd = rdOf(wal);
    saveJson('players.json', players);
    socket.to(rkey).emit('rodSkin', { id: socket.id, rd: player.rd });
    ack?.({ ok: true, rodX: wal.rodX });
  });

  // 🎄 聖誕 4 天活動
  socket.on('xevInfo', (data, ack) => ack?.(wal ? { ok: true, ...xevView(wal) } : { ok: false }));
  /** 🎁 拆今天大聖誕樹下自己的禮物盒（12/17～27 每天一次；連續 3 天拆到送聖誕釣竿） */
  socket.on('xevBox', (data, ack) => {
    // 🔍 12/19 作者「今天上線無法領聖誕禮物」：每次沒拆成功都記一行原因，看 log 再修
    const no = (reason, extra = {}) => {
      console.log(`[聖誕禮物] ${player?.name ?? '?'} 沒拆成：${reason}｜房間 ${roomId}｜位置 (${Math.round((player?.x ?? 0) * 10) / 10},${Math.round((player?.z ?? 0) * 10) / 10})｜今天 ${xevDay()}`);
      return ack?.({ ok: false, reason, ...extra });
    };
    if (!wal || !player || roomId !== 'forest_main') return no(!wal ? 'noWallet' : !player ? 'noPlayer' : 'room');
    const d = xevDay();
    if (!boxOn(d)) return no('notToday');
    if (Math.hypot(player.x - WISH_TREE_XZ.x, player.z - WISH_TREE_XZ.z) > 7) return no('far');
    wal.xev ??= {};
    wal.xev.d ??= {};
    if (wal.xev.d[d]) return no('opened', xevView(wal));
    wal.xev.d[d] = 1;
    // 🎁 今天的禮物（每天不一樣：松果、料理材料、家具）
    const g = XEV_GIFTS[d] ?? {};
    const gain = XEV_BOX_GAIN + (g.pc ?? 0);
    giveTo(player.vid, gain, 'xev');
    const bk = {};
    for (const [id, n] of Object.entries(g.bk ?? {})) {
      if (!GATHER_BY_ID[id]) continue;
      wal.bk ??= {};
      wal.bk[id] = (wal.bk[id] ?? 0) + n;
      discover(wal, id);
      bk[id] = wal.bk[id];
    }
    let furn = null;
    if (g.furn && CATALOG_BY_ID[g.furn]) {
      const h = (homes[player.vid] ??= newHome());
      h.inv[g.furn] = (h.inv[g.furn] ?? 0) + 1;
      saveJson('homes.json', homes);
      furn = g.furn;
      socket.emit('staffGift', { kind: 'furn', id: furn, home: publicHome(h), why: 'xev' });
    }
    // 🎅 作者 11/30：聖誕節前要拿得到 → 12/23 起拆禮物時，還沒遇到聖誕老人的人缺什麼一次補齊（白鬍子＋外套）
    let santa = null;
    if (d >= '2026-12-23') {
      const own = wal.outfits ?? [];
      for (const miss of ['santa_beard', 'santa_coat'].filter((x) => !own.includes(x))) santa = grantOutfit(player.vid, miss, 'santaFill') ?? santa;
    }
    let rod = false;
    if (boxStreak(wal.xev.d, d) >= XEV_STREAK && !wal.rods?.includes(XEV_ROD)) {
      wal.rods = [...(wal.rods ?? []), XEV_ROD];
      wal.rodX = true; // 🎄 拿到就先套上聖誕外觀（加成照舊；不想要可以在背包關掉）
      player.rd = rdOf(wal);
      socket.to(rkey).emit('rodSkin', { id: socket.id, rd: player.rd });
      rod = true;
      bump('xevRod');
    }
    saveJson('players.json', players);
    bump('xevBox');
    ack?.({ ok: true, gain, bk, furn, ...xevView(wal), rod, santa });
  });
  /** ⛄ B 平常玩也幫忙（作者 12/18）：12/23～25 釣到魚、採集、添柴 → 雪人 +1（每人每天最多 helpCap，也算有參加） */
  const snowHelp = () => {
    if (!wal || !player?.vid) return;
    const d = xevDay();
    if (!snowBuildOn(d) || snowStage(snowState().n) >= SNOWMAN.steps.length) return;
    if (wal.snowB?.d !== d) wal.snowB = { d, n: 0 };
    if (wal.snowB.n >= SNOWMAN.helpCap) return;
    wal.snowB.n++;
    wal.snowJ = 1;
    snowAdd(player.vid, 1);
    if (wal.snowB.n === 1 || wal.snowB.n % 10 === 0) socket.emit('snowHelp', { n: wal.snowB.n, cap: SNOWMAN.helpCap, total: snowState().n });
  };
  /** ⛄ 堆一下大雪人（12/23～12/25） */
  socket.on('snowPush', (data, ack) => {
    if (!wal || !player || roomId !== 'forest_main') return ack?.({ ok: false });
    const d = xevDay();
    const st = snowState();
    const over = d > SNOWMAN.end && snowmanOn(d); // ⛄ 12/22：活動過了雪人還站著（到 1/6）→ 沒參加到的人還是可以摸摸
    if (!snowBuildOn(d) && !(over && !wal.snowJ && !wal.snowT)) return ack?.({ ok: false, reason: d < SNOWMAN.day ? 'notToday' : 'closed' }); // 12/18 作者：12/23～12/25 才能堆
    if (Math.hypot(player.x - SNOWMAN_POS.x, player.z - SNOWMAN_POS.z) > 4.5) return ack?.({ ok: false, reason: 'far' });
    if (over || snowStage(st.n) >= SNOWMAN.steps.length) {
      // ⛄ 12/18 作者選 C：堆好以後，沒參加到的人摸摸雪人 +10 🌰（每人一次）
      if (wal.snowJ || wal.snowT) return ack?.({ ok: false, reason: 'done', ...snowView(), ...snowMine(wal) });
      wal.snowT = 1;
      giveTo(player.vid, SNOWMAN.touchGain, 'xev');
      saveJson('players.json', players);
      return ack?.({ ok: true, touched: true, gain: SNOWMAN.touchGain, ...snowView(), ...snowMine(wal) });
    }
    const now = Date.now();
    if (now - (player.snowAt ?? 0) < SNOWMAN.cd - 300) return ack?.({ ok: false, reason: 'cd' });
    // 12/18 作者「限制次數」：每人每天最多 dayCap 下
    if (wal.snowD?.d !== d) wal.snowD = { d, n: 0 };
    if (wal.snowD.n >= (snowRush() ? SNOWMAN.rushCap : SNOWMAN.dayCap)) return ack?.({ ok: false, reason: 'cap', ...snowMine(wal) }); // A 最後衝刺：上限 75
    wal.snowD.n++;
    wal.snowJ = 1;
    player.snowAt = now;
    snowAdd(player.vid, snowRush() ? SNOWMAN.rushMul : 1); // A 最後衝刺：一下算 2 下
    ack?.({ ok: true, ...snowView(), ...snowMine(wal) });
  });

  // 🍄 迷霧森林採集：每個人的採集點各自分開
  socket.on('gatherInfo', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    ack?.({ ok: true, ready: GATHER_SPOTS.map((_, i) => wal.gat?.[i] ?? 0), basket: wal.bk ?? {}, gdex: gdexOf(wal), night: isNight(), now: Date.now(), net: !!wal.net, ft: fruitTrees.view(wal), ...(player?.vid ? { air: lampBugs.air(player.vid) } : {}), ...(lampOpen() && player?.vid ? { bugs: lampBugs.book(wal, player.vid) } : {}) }); // 12/24 作者：蘑菇花果石頭貝殼的新樣子提早開，蟲 2/22
  });
  // 🦋 2/22 蟲停在身上 10 分鐘（用掉採集籃 1 隻；時間到就飛走）
  socket.on('bugOn', (data = {}, ack) => {
    if (!wal || !player || !lampOpen()) return ack?.({ ok: false });
    const id = String(data.id ?? '');
    if (GATHER_ITEMS.find((x) => x.id === id)?.type !== 'bug' || !(wal.bk?.[id] > 0)) return ack?.({ ok: false, reason: 'none' });
    wal.bk[id]--;
    player.bg = wal.bg = [id, data.sh === true && wal.bugS?.[id] > 0 ? 1 : 0, Date.now() + BUG_ON_MIN * 60000];
    saveJson('players.json', players);
    bump('bugOn');
    if (rkey) socket.to(rkey).emit('bugOn', { id: socket.id, bg: player.bg });
    ack?.({ ok: true, bg: player.bg, basket: wal.bk });
  });
  // ✨ 撿到營火寶藏
  socket.on('treasure', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'forest_main') return ack?.({ ok: false });
    const list = chan.treasures ?? [];
    const k = Number(data.k);
    const tr = list.find((x) => x.k === k);
    if (!tr) return ack?.({ ok: false, reason: 'gone' });
    if (Math.hypot(player.x - tr.x, player.z - tr.z) > TOUCH_R + 2.5) return ack?.({ ok: false, reason: 'far' });
    chan.treasures = list.filter((x) => x !== tr);
    const it = GATHER_BY_ID[tr.item];
    wal.bk ??= {};
    wal.bk[it.id] = (wal.bk[it.id] ?? 0) + 1;
    const dexFirst = discover(wal, it.id);
    const gain = dexFirst ? GATHER_FIRST_GAIN[it.rarity] ?? 4 : 2;
    award(gain, 'treasure');
    saveJson('players.json', players);
    bump('treasures');
    titleSoon();
    io.to(rkey).emit('treasures', { list: publicTreasures(chan), by: player.name, item: it.id, byId: socket.id });
    ack?.({ ok: true, id: it.id, count: wal.bk[it.id], first: dexFirst, gain });
  });

  // ♻️ 撿垃圾
  socket.on('pickTrash', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const place = PLACE_OF_ROOM[roomId];
    const list = place && chan.trash?.[place];
    const k = Number(data.k);
    const tr = list?.find((x) => x.k === k);
    if (!tr) return ack?.({ ok: false, reason: 'gone' });
    if (Math.hypot(player.x - tr.x, player.z - tr.z) > TOUCH_R + 2.5) return ack?.({ ok: false, reason: 'far' });
    // 🎆 跨年煙火灑的禮物盒：每一場每人最多 3 個（handlers/newYear.js）
    if (tr.item === 'nygift' || tr.item === HB_SHOW.item) {
      const r = ny.pick(wal, tr);
      if (r.reason) return ack?.({ ok: false, reason: r.reason, cap: r.cap });
      chan.trash[place] = list.filter((x) => x !== tr);
      io.to(trashKeys(chan, roomId)).emit('trash', { room: roomId, list: publicTrash(chan, place) });
      giveTo(player.vid, r.gain, 'ny');
      saveJson('players.json', players);
      bump('nyBox');
      return ack?.({ ok: true, egg: true, xgift: true, ny: true, cny: tr.item === HB_SHOW.item || undefined, gain: r.gain, left: r.left });
    }
    // 🛷 雪橇灑的小禮物：一個人最多撿 3 個（大家都撿得到）
    const xd = xevDay();
    if (tr.item === 'xgift') {
      wal.xev ??= {};
      if (wal.xev.sg?.day !== xd) wal.xev.sg = { day: xd, n: 0 };
      if (wal.xev.sg.n >= SLEIGH_DROP.cap) return ack?.({ ok: false, reason: 'xcap', cap: SLEIGH_DROP.cap });
    }
    chan.trash[place] = list.filter((x) => x !== tr);
    if (tr.item === 'xgift' || tr.item === 'xbig') {
      io.to(trashKeys(chan, roomId)).emit('trash', { room: roomId, list: publicTrash(chan, place) });
      const big = tr.item === 'xbig';
      if (big) io.emit('holGold', { name: player.name, kind: 'xbig' });
      else wal.xev.sg.n++;
      giveTo(player.vid, big ? HOL_GOLD_GAIN : SLEIGH_DROP.gain, 'xev');
      saveJson('players.json', players);
      bump(big ? 'xevBig' : 'xevSleigh');
      return ack?.({ ok: true, egg: true, xgift: true, big, gain: big ? HOL_GOLD_GAIN : SLEIGH_DROP.gain, left: big ? null : SLEIGH_DROP.cap - wal.xev.sg.n });
    }
    // 🥚 假日雞蛋節的彩蛋（混在垃圾清單裡，同一套撿的方式）
    if (tr.egg) {
      io.to(trashKeys(chan, roomId)).emit('trash', { room: roomId, list: publicTrash(chan, place) });
      const gold = tr.item === 'hgold';
      if (gold) {
        giveTo(player.vid, HOL_GOLD_GAIN, 'quest');
        io.emit('holGold', { name: player.name });
      }
      chal('hegg');
      eggFest.extra(); // 🥚 3/28 雞蛋節：撿到的彩蛋，彩蛋節全營地那條也算
      return ack?.({ ok: true, egg: true, gold, gain: gold ? HOL_GOLD_GAIN : 0 });
    }
    const r = gotTrash(wal, player.vid, tr.item);
    if (r.gain) award(r.gain, 'trash');
    saveJson('players.json', players);
    bump('trash');
    chal('trash');
    titles.check(socket, wal); // 🏅 淨灘隊長、地球守護者、12/11 香蕉皮剋星（原本撿了要等下次登入才跳）
    io.to(trashKeys(chan, roomId)).emit('trash', { room: roomId, list: publicTrash(chan, place), by: player.name, byId: socket.id, item: tr.item });
    ack?.({ ok: true, id: tr.item, ...r, ...trashView(wal) });
  });
  socket.on('trashInfo', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    const d = today();
    ack?.({ ok: true, ...trashView(wal), recycledToday: wal.rcd === dayKey() ? wal.rcn ?? 0 : 0, cap: RECYCLE_DAILY_CAP, todayAll: d.recycled ?? 0, allTime: totals.trash ?? 0 });
  });
  // ♻️ 丟回收桶：垃圾袋清空，每件換 1 顆松果（每天最多 20 顆）
  socket.on('recycle', (data, ack) => {
    if (!wal || !player || roomId !== 'forest_main') return ack?.({ ok: false });
    const n = Object.values(wal.tbag ?? {}).reduce((a, b) => a + b, 0);
    if (!n) return ack?.({ ok: false, reason: 'empty' });
    // 🔨 11/07：選「留著做手作」→ 垃圾放進採集籃，當回收手作的材料（不換松果）
    if (data?.keep) {
      wal.bk ??= {};
      for (const [id, k] of Object.entries(wal.tbag ?? {})) if (k > 0) wal.bk[id] = (wal.bk[id] ?? 0) + k;
      wal.tbag = {};
      const d = today();
      d.recycled = (d.recycled ?? 0) + n;
      saveJson('stats.json', stats);
      saveJson('players.json', players);
      chal('recycle'); // 🎉 假日大掃除
      return ack?.({ ok: true, kept: true, n, gain: 0, basket: wal.bk, todayAll: d.recycled, allTime: totals.trash ?? 0, ...trashView(wal) });
    }
    const dk = dayKey();
    if (wal.rcd !== dk) {
      wal.rcd = dk;
      wal.rcn = 0;
    }
    // 🐛 12/5 玩家回報：今天只差 1 顆松果、袋子裡 20 件 → 原本 20 件全丟、只拿 1 顆
    //   → 只丟「今天還換得到松果」的件數，剩下的留在垃圾袋；今天已經滿了就不丟（可以選「留著做手作」）
    const left = Math.max(0, RECYCLE_DAILY_CAP - wal.rcn);
    if (!left) return ack?.({ ok: false, reason: 'cap', ...trashView(wal) });
    const take = Math.min(n, Math.ceil(left / RECYCLE_GAIN));
    let rest = take;
    for (const id of Object.keys(wal.tbag ?? {})) {
      const use = Math.min(wal.tbag[id], rest);
      wal.tbag[id] -= use;
      if (!(wal.tbag[id] > 0)) delete wal.tbag[id];
      rest -= use;
      if (!rest) break;
    }
    const gain = Math.min(take * RECYCLE_GAIN, left);
    wal.rcn += gain;
    if (gain) award(gain, 'recycle');
    const d = today();
    d.recycled = (d.recycled ?? 0) + take;
    saveJson('stats.json', stats);
    saveJson('players.json', players);
    chal('recycle'); // 🎉 假日大掃除
    ack?.({ ok: true, n: take, gain, left: n - take, todayAll: d.recycled, allTime: totals.trash ?? 0, ...trashView(wal) });
  });

  // 🔥 營火月票
  const hasAccount = () => !!player?.vid && Object.values(accounts).some((a) => a.vid === player.vid);
  socket.on('passInfo', (data, ack) => ack?.(wal ? { ok: true, ...passView(wal), account: hasAccount(), test: !ECPAY.prod, on: PASS_ON } : { ok: false }));
  let lastOrder = 0;
  // 🎫 月票本月造型、限定家具（作者 11/20：12/1 起贊助禮盒併進月票）：有月票的人用松果買，當月才賣
  const pmMonth = () => process.env.PASS_MONTH_TEST || dayKey().slice(0, 7); // 本機測試：PASS_MONTH_TEST=2026-12（Render 不要設）
  const passMonthOf = (data) => {
    const real = pmMonth();
    const pv = typeof data?.preview === 'string' && /^\d{4}-\d{2}$/.test(data.preview) && data.preview > real ? data.preview : null; // 👀 ?xmas=1 預覽 12 月（只能看）
    return { ym: pv ?? real, preview: !!pv };
  };
  socket.on('passMonthInfo', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    const { ym, preview } = passMonthOf(data);
    const h = homes[player?.vid];
    const lookYm = preview || process.env.PASS_MONTH_TEST ? ym : passLookMonth(isOpen({ from: '2026-11-27' }) && dayKey() < '2026-11-27' ? '2026-11-27' : dayKey()); // 💇 12 月髮型 11/27 就開賣
    const looks = passMonthLooks(OUTFITS, lookYm, preview ? null : isOpen).map((o) => ({ id: o.id, price: o.price, m: o.month, own: !!wal.outfits?.includes(o.id) }));
    const furn = passMonthFurn(lookYm, preview ? `${lookYm}-01` : dayKey()).map((f) => ({ ...f, have: h?.inv?.[f.id] ?? 0 }));
    ack?.({ ok: true, ym, lookYm, preview, on: PASS_ON, rank: buyRank(wal, player?.vid), author: isAuthorW(wal, player?.vid) || undefined, looks, furn, tent: !!h?.tent });
  });
  let lastPm = 0;
  socket.on('passMonthBuy', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false, reason: 'noWallet' });
    if (!PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (!passTier(wal) && !isAuthorW(wal, player?.vid)) return ack?.({ ok: false, reason: 'needPass' });
    const ym = pmMonth();
    const id = String(data.id ?? '');
    const lookYm = process.env.PASS_MONTH_TEST ? ym : passLookMonth(isOpen({ from: '2026-11-27' }) && dayKey() < '2026-11-27' ? '2026-11-27' : dayKey());
    const look = passMonthLooks(OUTFITS, lookYm, isOpen).find((o) => o.id === id);
    const fprice = passMonthFurn(lookYm, dayKey()).find((f) => f.id === id)?.price;
    if (!look && !fprice) return ack?.({ ok: false, reason: 'notNow' });
    const price = look ? look.price : fprice;
    const h = homes[player.vid];
    if (look && wal.outfits?.includes(id)) return ack?.({ ok: false, reason: 'owned' });
    if (!look && !h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    if (!look && (h.inv[id] ?? 0) >= ownMax(h, CATALOG_BY_ID[id])) return ack?.({ ok: false, reason: 'tooMany' });
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    const now = Date.now();
    if (now - lastPm < 800) return ack?.({ ok: false, reason: 'tooFast' });
    lastPm = now;
    wal.pc -= price;
    if (look) {
      wal.outfits ??= [];
      wal.outfits.push(id);
    } else h.inv[id] = (h.inv[id] ?? 0) + 1;
    const d = today();
    d.passBuy ??= {};
    d.passBuy[id] = (d.passBuy[id] ?? 0) + 1;
    saveJson('players.json', players);
    if (!look) saveJson('homes.json', homes);
    if (!look) io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) }); // 🛠️ 其他畫面也更新背包
    socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'buy' });
    console.log(`[月票本月] ${player.name} 買了 ${id}（${price} 松果）`);
    ack?.({ ok: true, pc: wal.pc, outfits: wal.outfits, home: look ? undefined : publicHome(h) });
  });
  // ☕ 贊助：這個月的假髮、能不能付款
  socket.on('sponsorInfo', (data, ack) => {
    // 👀 預覽下個月（網址 ?xmas=1 時前端帶 preview: '2026-12'）：只給看、不能付款（付款還是照真正的月份）
    const real = dayKey().slice(0, 7);
    const pv = typeof data?.preview === 'string' && /^\d{4}-\d{2}$/.test(data.preview) && data.preview > real ? data.preview : null;
    const ym = pv ?? real;
    const wigs = sponsorOutfits(ym).map((o) => o.id);
    ack?.({ ok: true, ended: ym >= SPONSOR_END || isOpen({ from: SPONSOR_END_DAY }), preview: !!pv, on: PASS_ON, test: !ECPAY.prod, amounts: sponsorAmounts(ym), min: sponsorMin(ym), box: SPONSOR_BOX[ym] ?? null, wigs, owned: wigs.filter((id) => wal?.outfits?.includes(id)), account: hasAccount(), total: wal?.spons ?? 0 });
  });
  socket.on('sponsorOrder', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (!PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (!hasAccount()) return ack?.({ ok: false, reason: 'account' });
    const amt = Number(data.amt);
    if (dayKey().slice(0, 7) >= SPONSOR_END || isOpen({ from: SPONSOR_END_DAY })) return ack?.({ ok: false, reason: 'ended' }); // 🎫 11/27 起贊助併進月票（作者 11/20）
    if (!sponsorAmounts(dayKey().slice(0, 7)).includes(amt)) return ack?.({ ok: false, reason: 'amt' });
    if (data.age !== true) return ack?.({ ok: false, reason: 'age' }); // 🔞 沒勾年齡確認不建立訂單
    const now = Date.now();
    if (now - lastOrder < 5000) return ack?.({ ok: false, reason: 'tooFast' });
    lastOrder = now;
    const no = `CS${now.toString(36)}${crypto.randomBytes(3).toString('hex')}`.slice(0, 20).toUpperCase();
    const wigs = sponsorOutfits(dayKey().slice(0, 7)).map((o) => o.id);
    const wig = wigs.includes(data.wig) ? data.wig : wigs[0];
    const box = SPONSOR_BOX[dayKey().slice(0, 7)];
    const small = box?.small.includes(data.small) ? data.small : box?.small[0];
    const pick = data.pick === 'big' ? 'big' : 'wig';
    orders[no] = { vid: player.vid, name: player.name, amt, at: now, status: 'new', kind: 'sponsor', wig, ...(box ? { small, pick } : {}), age: { at: now, acct: acctOfVid(player.vid) }, ...(socket.data.staff ? { self: 1 } : {}) };
    saveJson('orders.json', orders);
    const proto = socket.handshake.headers['x-forwarded-proto']?.split(',')[0] || 'http';
    ack?.({ ok: true, no, url: `${proto}://${socket.handshake.headers.host}/api/pay/go/${no}` });
  });
  // 🎁 星空月票每月免費挑 1 件月票家具（放進背包，跟用松果買的一樣）
  socket.on('passFree', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (!PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (!freeFurnOk(wal)) return ack?.({ ok: false, reason: passTier(wal) ? 'used' : 'needPass' });
    const id = String(data.id ?? '');
    const f = CATALOG_BY_ID[id];
    if (!f?.pass || f.pass > 2) return ack?.({ ok: false, reason: 'unknown' });
    if (!isOpen(f)) return ack?.({ ok: false, reason: 'later' }); // 🎫 11/22 新月票家具 11/27 才開
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    if ((h.inv[id] ?? 0) >= ownMax(h, f)) return ack?.({ ok: false, reason: 'tooMany' });
    const color = hasColors(f) ? Math.floor(num(data.c, 0, ALL_COLORS.length - 1, 0)) : 0;
    wal.pass.freeLog = [...freeUsed(wal), Date.now()];
    delete wal.pass.freeAt;
    h.inv[id] = (h.inv[id] ?? 0) + 1;
    if (color) {
      // 有選顏色：跟用松果買的一樣記在 cinv（id~顏色）
      h.cinv ??= {};
      h.cinv[`${id}~${color}`] = (h.cinv[`${id}~${color}`] ?? 0) + 1;
    }
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    bump('passFree');
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) }); // 🛠️ 其他畫面也更新背包
    console.log(`[月票] ${player.name} 每月免費家具：${f.zh}`);
    ack?.({ ok: true, home: publicHome(h), pass: passView(wal) });
  });
  // 🌏 國外玩家按了購買（只記次數，給作者判斷要不要申請國外卡）
  // 🌏 國外玩家想買：跳提示算一次、按「繼續付款」另外算（11/16 修：原本兩個共用 1 分鐘的限制，「繼續付款」永遠算不到）
  const lastForeign = { try: 0, go: 0 };
  socket.on('foreignTry', (data, ack) => {
    const now = Date.now();
    const k = data?.go ? 'go' : 'try';
    if (now - lastForeign[k] > 60000) {
      lastForeign[k] = now;
      bump(data?.go ? 'foreignGo' : 'foreign');
    }
    ack?.({ ok: true });
  });
  socket.on('passOrder', (data, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (!PASS_ON) return ack?.({ ok: false, reason: 'off' });
    if (!hasAccount()) return ack?.({ ok: false, reason: 'account' });
    const now = Date.now();
    if (now - lastOrder < 5000) return ack?.({ ok: false, reason: 'tooFast' });
    lastOrder = now;
    // 訂單編號：英數字 20 字以內，不能重複
    const no = `CF${now.toString(36)}${crypto.randomBytes(3).toString('hex')}`.slice(0, 20).toUpperCase();
    // 🔥 小營火、✨ 星空 × 1 個月／3 個月；小營火還沒到期可以升級星空（補差價）
    const upgrade = !!data?.upgrade;
    const plan = PASS_PLANS[data?.plan] ?? (upgrade ? null : PASS_PLANS[`${PASS_TIERS[data?.tier] ? data.tier : 'ember'}1`]);
    const tier = upgrade ? PASS_TIERS.star : PASS_TIERS[plan.tier];
    const cur = passTier(wal);
    if (data?.age !== true) return ack?.({ ok: false, reason: 'age' }); // 🔞 沒勾年齡確認不建立訂單
    if (upgrade && cur?.id !== 'ember') return ack?.({ ok: false, reason: 'noUpgrade' });
    if (!upgrade && cur?.id === 'star' && tier.id === 'ember') return ack?.({ ok: false, reason: 'hasStar' }); // 星空期間不用再買小營火
    const amt = upgrade ? upgradePrice(wal, now) : plan.price;
    orders[no] = { vid: player.vid, name: player.name, kind: 'pass', tier: tier.id, plan: upgrade ? null : plan.id, upgrade, ...(upgrade ? { upDays: upLeftDays(wal, now) } : {}), amt, at: now, status: 'new', age: { at: now, acct: acctOfVid(player.vid) }, ...(socket.data.staff ? { self: 1 } : {}) };
    // 太舊、沒付款的訂單清掉
    for (const [k, o] of Object.entries(orders)) if (o.status === 'new' && now - o.at > 14 * 86400000) delete orders[k]; // 12/13：超商代碼最長 7 天才付，留寬一點
    saveJson('orders.json', orders);
    const proto = socket.handshake.headers['x-forwarded-proto']?.split(',')[0] || 'http';
    ack?.({ ok: true, no, url: `${proto}://${socket.handshake.headers.host}/api/pay/go/${no}` });
  });

  // 🦋 捕蟲網：用松果買一次，之後一直能用
  socket.on('buyNet', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    if (wal.net) return ack?.({ ok: true, net: true, pc: wal.pc });
    if (wal.pc < NET_PRICE) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= NET_PRICE;
    wal.net = true;
    saveJson('players.json', players);
    bump('buys');
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    ack?.({ ok: true, net: true, pc: wal.pc });
  });
  socket.on('gather', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const i = Math.floor(num(data.i, -1, GATHER_SPOTS.length, -1));
    const spot = GATHER_SPOTS[i] && { ...GATHER_SPOTS[i], ...spotXZ(GATHER_SPOTS[i]) }; // 🦐 蝦池開了會搬家
    if (!spot || spot.room !== roomId) return ack?.({ ok: false });
    const isBug = spot.type === 'bug';
    if (isBug && !wal.net) return ack?.({ ok: false, reason: 'noNet' });
    if (Math.hypot(player.x - spot.x, player.z - spot.z) > (isBug ? BUG_WANDER + BUG_CATCH_R : GATHER_R) + 2.5) return ack?.({ ok: false, reason: 'far' });
    const now = Date.now();
    wal.gat ??= {};
    if ((wal.gat[i] ?? 0) > now) return ack?.({ ok: false, reason: 'notYet', readyAt: wal.gat[i] });
    // 🐚 12/11 摸蜆仔（12/18 開）：附近一起摸的人越多，黃金蜆越容易出現；泡泡冒回來比較快
    const isClam = spot.type === 'clam';
    if (isClam && !aquaOpen()) return ack?.({ ok: false, reason: 'later' });
    let together = 1;
    if (isClam) for (const p of room?.players.values() ?? []) if (p.id !== socket.id && Math.hypot(p.x - player.x, p.z - player.z) < CLAM_TOGETHER_R) together++;
    const airBug = SEEN_TYPES.includes(spot.type) && player.vid ? lampBugs.airTake(player.vid, i) : null; // 🦋 2/22 看到哪一種就抓到哪一種
    const item = airBug ? GATHER_ITEMS.find((x) => x.id === airBug.id) : isClam ? clamPick(together) : gatherItemAt(spot.type, isNight(), Math.random, undefined, todaySpecial().gather); // 📅 今天特別多的那種
    wal.gat[i] = now + Math.round(isClam ? clamRegrowMs() : regrowMs());
    wal.bk ??= {};
    // 🧺 吃了「採集達人」的料理：有機會多拿一個
    const gb = activeBuff(wal.buff);
    const extra = gb?.k === 'gather' && Math.random() < gb.v ? 1 : 0;
    const first = discover(wal, item.id); // 12/11：先記圖鑑再放進籃子（反過來的話，從沒採過東西的新玩家第一次採到不算「第一次」）
    wal.bk[item.id] = (wal.bk[item.id] ?? 0) + 1 + extra;
    let gain = 0;
    let bonus = 0;
    if (first) {
      gain = GATHER_FIRST_GAIN[item.rarity] ?? 2;
      if (!isLimited(item) && gatherDexItems().every((x) => wal.gdex[x.id])) bonus = GATHER_DEX_BONUS; // 🗓️ 每月、冬天限定不算；11/27 加的新品項也算進來（全部集滿會再送一次）
      award(gain + bonus, 'gather');
    }
    saveJson('players.json', players);
    bump('gathers');
    // 📒 任務本：抓蟲、採集、迷霧森林
    if (isBug) {
      chal('bug');
      if (item.rarity >= 2) chal('bug2');
    } else chal('gather');
    if (roomId === 'mist_forest') {
      chal('mistGather');
      if (item.type === 'mush') chal('mistMush');
      if (item.rarity >= 3) chal('mistRare');
    }
    if (first) chal('dexNew');
    snowHelp(); // ⛄ B 採集順便幫雪人
    spiritGain(item.type === 'mush' || roomId === 'mist_forest' ? 'mushGather' : 'gather'); // 🍄 採蘑菇、在迷霧森林採集算蘑菇
    if (isClam) bump('clams'), tcount('clam'), together >= 3 && tcount('clamP'); // 🏅 12/12 水產稱號
    ack?.({ ok: true, id: item.id, count: wal.bk[item.id], first, gain, bonus, extra, readyAt: wal.gat[i], now, together: isClam ? together : undefined, ...(airBug ? { m: isBug && lampOpen() ? lampBugs.measure(wal, player.vid, player.name, item.id, airBug.sh) : undefined, air: lampBugs.air(player.vid), bugs: lampBugs.book(wal, player.vid) } : {}) });
  });
  socket.on('giftInfo', (data, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    // 👫 12/19 玩家問「從哪裡知道透過我連結來玩的朋友叫什麼名字」：朋友的 refGot＝邀請人 → 掃一遍列出來（名字用現在的名字；最多 50 位）
    const refList = [];
    for (const [v, w] of Object.entries(players)) {
      if (w?.refGot !== player.vid) continue;
      refList.push({ hid: homeId(v), name: nameOfVid(v) || '旅人', fr: friendsOf(wal).includes(v) });
      if (refList.length >= 50) break;
    }
    ack?.({ ok: true, refList, code: homeId(player.vid), shared: !!wal.shared, refs: wal.refs ?? 0, gifts: homes[player.vid]?.gifts ?? [], gain: REF_GAIN, stay: Math.round(REF_STAY_MS / 60000), chal: chalView(), rules: { share: Math.max(1, Math.round(SHARE_STAY_MS / 60000)), date: Math.max(1, Math.round(DATE_STAY_MS / 60000)) }, ...outfitView(wal) });
  });

  // 帳篷營地：列出大家的帳篷
  // 翻看以前的留言／繪馬：page 0 是最新的一頁，回傳新的在前
  socket.on('history', (data = {}, ack) => {
    const all = data.kind === 'wishes' ? shared.wishes : data.kind === 'notes' ? shared.notes : null;
    if (!all) return ack?.({ ok: false });
    const pages = Math.max(1, Math.ceil(all.length / HISTORY_PAGE));
    const page = Math.min(pages - 1, Math.max(0, Math.floor(Number(data.page) || 0)));
    const end = all.length - page * HISTORY_PAGE;
    ack?.({ ok: true, page, pages, total: all.length, items: all.slice(Math.max(0, end - HISTORY_PAGE), end).reverse() });
  });
  // 🚚 搬家：搬到空的營位。第一次免費，之後 100 松果；星空月票每個月免費 2 次；A 區 1 號不能選
  socket.on('movePlot', (data = {}, ack) => {
    const vid = player?.vid;
    const h = homes[vid];
    if (!wal || !h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const z = Math.floor(num(data.z, 0, 59, -1));
    const n = Math.floor(num(data.n, 1, CAMP_PLOTS, -1));
    if (z < 0 || n < 1) return ack?.({ ok: false, reason: 'bad' });
    if (z === 0 && n === 1 && !campMeta.author) return ack?.({ ok: false, reason: 'reserved' });
    if (h.plot?.z === z && h.plot?.n === n) return ack?.({ ok: false, reason: 'same' });
    if (takenPlots().has(`${z}:${n}`)) return ack?.({ ok: false, reason: 'taken' });
    const cost = campHome.movePrice(vid);
    if (cost > 0 && wal.pc < cost) return ack?.({ ok: false, reason: 'poor', cost });
    if (cost > 0) {
      wal.pc -= cost;
      saveJson('players.json', players);
      socket.emit('wallet', { pc: wal.pc, delta: -cost, reason: 'move' });
    } else if ((h.moves ?? 0) > 0 && passTier(wal)?.id === 'star') {
      const m = dayKey().slice(0, 7);
      if (h.starMove?.m !== m) h.starMove = { m, n: 0 };
      h.starMove.n++;
    }
    h.moves = (h.moves ?? 0) + 1;
    h.plot = { z, n };
    h.at = Date.now();
    saveJson('homes.json', homes);
    ack?.({ ok: true, plot: h.plot, label: plotLabel(h.plot), cost, home: publicHome(h) });
    console.log(`[搬家] ${player.name} → ${plotLabel(h.plot)}（${cost ? cost + ' 松果' : '免費'}）`);
  });
  socket.on('movePrice', (data, ack) => ack?.({ ok: true, cost: campHome.movePrice(player?.vid) }));
  socket.on('tentName', (data, ack) => campHome.tentName(socket, player, wal, data, ack)); // 🏷️ 12/8 帳篷取名
  // 🎁 12/9 每週任務做完：挑獎勵（look 本週造型／face 下一款臉妝／pc 松果）
  socket.on('weekPick', (data = {}, ack) => {
    const vid = player?.vid;
    if (!vid || !wal) return ack?.({ ok: false });
    const err = weekPick.pick(vid, String(data.c ?? ''));
    if (err) return ack?.({ ok: false, reason: err });
    ack?.({ ok: true, view: questView(vid) });
  });
  socket.on('campList', (data = {}, ack) => {
    const zone = Math.floor(num(data?.zone, 0, 59, campZone));
    const zones = zoneCounts();
    ack?.({ ok: true, zone, tents: campList(zone, player?.vid), zones, online: zoneOnline(player?.ch, Math.max(zones.length + 1, zone + 1)), mine: homes[player?.vid]?.plot ?? null, reserved: zone === 0 && !campMeta.author ? [1] : [] });
  });

  // ---------- 🏛️ 營地標本櫃：大家一起捐，寫上第一個捐的人 ----------
  const donatedToday = () => (wal?.mday === dayKey() ? wal.mcount ?? 1 : 0);
  socket.on('museumInfo', (data, ack) => ack?.({ ok: true, museum: liveMuseum(), dishes: wal?.dish ?? {}, cooked: Object.keys(wal?.cooked ?? {}), lg: wal?.lg ?? {}, left: wal ? Math.max(0, DONATE_PER_DAY - donatedToday()) : 0, fishDex: Object.keys(dexView(wal)), shinyDex: Object.keys(wal?.shiny ?? {}), crops: Object.keys(wal?.crops ?? {}), tbag: wal?.tbag ?? {}, tdex: Object.keys(wal?.tdex ?? {}) }));
  socket.on('donate', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const id = String(data.id ?? '');
    const it = MUSEUM_BY_ID[id];
    if (!it || !isOpen(it)) return ack?.({ ok: false, reason: 'unknown' });
    if (museum[id]) return ack?.({ ok: false, reason: 'done', by: museum[id].n });
    // 每個人每天只能捐一件：大家慢慢一起填滿
    if (donatedToday() >= DONATE_PER_DAY) return ack?.({ ok: false, reason: 'daily' });
    if (it.type === 'fish' || it.type === 'bfish') {
      if (!(dexView(wal)[it.fish] > 0)) return ack?.({ ok: false, reason: 'none' }); // 釣過才能捐魚拓（⛵ 河畔・船釣也一樣）
    } else if (it.type === 'craft') {
      // 🔨 12/11 手作展：捐 1 件收在背包（沒擺出來）的手作家具
      const h = homes[player.vid];
      if (!h || available(h, it.craft, 0) <= 0) return ack?.({ ok: false, reason: 'none' });
      h.inv[it.craft] -= 1;
      if (h.inv[it.craft] <= 0) delete h.inv[it.craft];
      saveJson('homes.json', homes);
    } else if (it.type === 'shiny') {
      if (!(wal.shiny?.[it.fish] > 0)) return ack?.({ ok: false, reason: 'none' }); // ✨ 釣過那種的異色魚
    } else if (it.type === 'legend') {
      return ack?.({ ok: false, reason: 'unknown' }); // 🌟 傳說目擊牆不能捐：傳說經過時第一個遇見的人自動寫上
    } else if (it.type === 'dish') {
      // 🍳 料理展示：捐 1 份那道料理（原味優先，哪種魚、什麼口味都可以）
      const ks = Object.keys(wal.dish ?? {}).filter((k) => wal.dish[k] > 0 && dishFits(it, k)).sort((a, b) => a.length - b.length);
      if (!ks.length) return ack?.({ ok: false, reason: 'none' });
      wal.dish[ks[0]]--;
      if (!wal.dish[ks[0]]) delete wal.dish[ks[0]];
    } else if (it.type === 'dark') {
      // 💀 黑暗料理展：捐 1 份那道黑暗料理
      const k = `p.d_${it.dark}`;
      if (!(wal.dish?.[k] > 0)) return ack?.({ ok: false, reason: 'none' });
      wal.dish[k]--;
      if (!wal.dish[k]) delete wal.dish[k];
    } else if (it.type === 'trash') {
      // ♻️ 垃圾袋裡的優先，沒有再看採集籃（留著做手作的）
      const bag = wal.tbag?.[it.trash] > 0 ? wal.tbag : wal.bk?.[it.trash] > 0 ? wal.bk : null;
      if (!bag) return ack?.({ ok: false, reason: 'none' });
      bag[it.trash]--;
      if (!bag[it.trash]) delete bag[it.trash];
    } else {
      if (!(wal.bk?.[id] > 0)) return ack?.({ ok: false, reason: 'none' });
      wal.bk[id]--;
      if (!wal.bk[id]) delete wal.bk[id];
    }
    const d = dayKey();
    wal.mcount = wal.mday === d ? (wal.mcount ?? 0) + 1 : 1;
    wal.mday = d;
    museum[id] = { n: player.name, v: player.vid, at: Date.now() };
    const gain = [0, 3, 5, 10][it.rarity] ?? 3;
    award(gain, 'donate');
    saveJson('museum2.json', museum);
    saveJson('players.json', players);
    bump('donates');
    emitAllChannels('forest_main', 'museum', { id, n: player.name });
    museumCheer(it.type); // 🎉 12/10 這一類、整個標本櫃集滿了 → 全營地公告＋紀念獎盃
    ack?.({ ok: true, gain, count: wal.bk?.[id] ?? 0, tbag: wal.tbag ?? {}, basket: wal.bk ?? {}, dishes: wal.dish ?? {}, home: it.type === 'craft' ? publicHome(homes[player.vid]) : undefined, left: Math.max(0, DONATE_PER_DAY - donatedToday()) });
  });

  // ---------- 🧴 2/1 泡澡加入浴劑（作者 12/23）：用掉自己背包裡的一瓶，水變色 10 分鐘，同屋的人都看得到；朋友家的浴池也能加 ----------
  socket.on('bathSalt', (data = {}, ack) => {
    const h = homes[homeOwner];
    if (!player?.vid || roomId !== 'home' || !h) return ack?.({ ok: false });
    const k = String(data.k ?? '');
    const x = Number(data.x);
    const z = Number(data.z);
    if (!k.startsWith('salt_') || !Object.hasOwn(CATALOG_BY_ID, k) || !isOpen(CATALOG_BY_ID[k])) return ack?.({ ok: false, reason: 'unknown' });
    if (!h.items.some((it) => it.x === x && it.z === z && CATALOG_BY_ID[it.i]?.bathKind === 'soak')) return ack?.({ ok: false, reason: 'gone' });
    const cell = `${x},${z}`;
    if (h.salt?.[cell]?.k === k && h.salt[cell].t > Date.now()) return ack?.({ ok: false, reason: 'same' }); // 已經是這一種：不浪費
    const my = homes[player.vid];
    if (!my || available(my, k) <= 0) return ack?.({ ok: false, reason: 'none' });
    my.inv[k] -= 1;
    if (my.inv[k] <= 0) delete my.inv[k];
    (h.salt ??= {})[cell] = { k, t: Date.now() + SALT_MS };
    saveJson('homes.json', homes);
    io.to(rkey).emit('bathWater', { x, z, k, ms: SALT_MS });
    ack?.({ ok: true, home: publicHome(my) });
  });

  // ---------- 🔨 手作家具：用採集籃的東西做，放進帳篷背包 ----------
  socket.on('craft', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const r = RECIPE_BY_ID[String(data.id ?? '')];
    if (!r || !isOpen(CATALOG_BY_ID[r.id] ?? {})) return ack?.({ ok: false, reason: 'unknown' }); // 🗓️ 還沒開的手作不能做
    wal.bk ??= {};
    if (!canMake(wal.bk, r.need)) return ack?.({ ok: false, reason: 'need' });
    takeMaterials(wal.bk, r.need);
    const h = (homes[player.vid] ??= newHome());
    h.inv[r.id] = (h.inv[r.id] ?? 0) + 1;
    wal.crafted ??= {};
    wal.crafted[r.id] = (wal.crafted[r.id] ?? 0) + 1;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    bump('crafts');
    ack?.({ ok: true, basket: wal.bk, home: publicHome(h) });
  });

  // ---------- 🍲 營火料理 ----------
  const dishView = () => ({ dishes: wal?.dish ?? {}, cooked: Object.keys(wal?.cooked ?? {}) });
  socket.on('dishInfo', (data, ack) => ack?.(wal ? { ok: true, ...dishView() } : { ok: false }));
  let potPick = null; // 🍳 12/22 從自由料理鍋認出食譜時，玩家真的放進鍋子的材料 { id: 數量 }：放什麼就扣什麼（只有伺服器自己會設）
  socket.on('cook', (data = {}, ack) => {
    const pick = potPick;
    potPick = null;
    if (!wal || !player) return ack?.({ ok: false });
    // 🍖 自家門口有烤肉爐：在帳篷營地也能煮（烤肉爐限定的料理只能在這裡做）
    const atGrill = roomId === 'campground' && hasYard(homes[(data.grill && vidOfHid(String(data.grill))) || player.vid], 'bbq'); // 🍖 12/20 作者：別人家門口的烤肉爐也能烤
    // 🍳 11/14：自己帳篷裡有瓦斯爐／灶台（stove）或小烤箱（oven）也能煮
    const at = data.at === 'oven' ? 'oven' : data.at === 'stove' ? 'stove' : null;
    const atHome = !!at && roomId === 'home' && homeOwner === player.vid && (homes[player.vid]?.items ?? []).some((it) => CATALOG_BY_ID[it.i]?.cook === at);
    const atShrimp = data.at === 'pond' && roomId === 'lake_dock' && shrimp.nearGrill(player); // 🎣 釣蝦場的烤蝦爐
    if (roomId !== 'forest_main' && !atGrill && !atHome && !atShrimp) return ack?.({ ok: false, reason: 'notHere' });
    const d = DISH_BY_ID[String(data.id ?? '')];
    if (!d || d.enn) return ack?.({ ok: false, reason: 'unknown' }); // 🏮 祭典小吃煮不出來（只能用祭典券換）
    if (atHome && !homeCanCook(d, at)) return ack?.({ ok: false, reason: at === 'oven' ? 'oven' : 'grill' });
    if (d.grill && !atGrill) return ack?.({ ok: false, reason: 'grill' });
    if (d.bake && !(atHome && at === 'oven')) return ack?.({ ok: false, reason: 'bake' }); // 🥧 12/20 小烤箱限定
    if ((d.pond && !atShrimp) || (atShrimp && !d.pond && !d.pondOk)) return ack?.({ ok: false, reason: 'pond' }); // 🎣 烤蝦爐只烤蝦
    if (!dishOn(d)) return ack?.({ ok: false, reason: 'season' }); // 🗓️ 每月限定、🦐 12/18 水產
    wal.bk ??= {};
    const enoughBk = () => (pick ? Object.entries(pick).every(([id, n]) => (wal.bk[id] ?? 0) >= n) : canMake(wal.bk, d.need));
    if (!enoughBk()) return ack?.({ ok: false, reason: 'need' });
    if (!spaEggOk(d, wal.dish)) return ack?.({ ok: false, reason: 'need' }); // 🥚 要泡好的溫泉蛋
    if (!seaOk(d, wal.sea)) return ack?.({ ok: false, reason: 'sea' }); // 🧂 12/18 鹽烤竹蟶要用 1 次鹽
    // 🥧 12/20 小烤箱出爐小遊戲：gold＝金黃版（效果長一半）、ok＝普通、burnt＝烤焦變黑暗料理；沒玩（直接烤）＝普通
    let bakeQ = null;
    if (atHome && at === 'oven' && OVEN_GAME.has(d.id) && data.bake) {
      const since = Date.now() - (socket.data.bakeAt ?? 0);
      if (since < 3000 || since > 180000) return ack?.({ ok: false, reason: 'tooFast' });
      socket.data.bakeAt = 0;
      bakeQ = ['gold', 'ok', 'burnt'].includes(data.bake) ? data.bake : 'ok';
    }
    const outId = bakeQ === 'gold' ? goldId(d.id) : bakeQ === 'burnt' ? 'p.d_coal' : d.id;
    // 🍲 作者 11/27：一次煮好幾份（n＝1～10，材料不夠就煮到夠的為止）；大菜一次只煮一份（會分給旁邊的人）
    const want = d.big ? 1 : Math.floor(num(data.n, 1, 10, 1));
    wal.dish ??= {};
    wal.cooked ??= {};
    const first = !wal.cooked[d.id] && bakeQ !== 'burnt';
    let made = 0;
    while (made < want && enoughBk() && seaOk(d, wal.sea) && spaEggOk(d, wal.dish)) {
      if (d.spaEgg) takeSpaEgg(d, wal.dish);
      if (pick) for (const [id, n] of Object.entries(pick)) (wal.bk[id] -= n) <= 0 && delete wal.bk[id];
      else takeMaterials(wal.bk, d.need);
      for (const [k, n] of Object.entries(d.sea ?? {})) (wal.sea[k] -= n) <= 0 && delete wal.sea[k]; // 🧂 用掉調味料
      wal.dish[outId] = (wal.dish[outId] ?? 0) + 1;
      if (bakeQ === 'burnt') {
        // 💀 烤焦＝煮失敗：跟自由料理鍋的黑暗料理一樣算次數（灰頭土臉造型、黑暗料理研究家稱號）
        wal.cooked[outId] = (wal.cooked[outId] ?? 0) + 1;
        wal.cnt ??= {};
        wal.cnt.dark = (wal.cnt.dark ?? 0) + 1;
        if (wal.cnt.dark >= SOOTY_AT) grantOutfit(player.vid, 'sooty', 'cook');
        if (wal.cnt.dark === 30) titles.check(socket, wal);
      } else wal.cooked[d.id] = (wal.cooked[d.id] ?? 0) + 1;
      made++;
      bump('cooks');
      if (d.need.length + (d.spaEgg ? 1 : 0) >= 3) chal('cook3');
      if (bakeQ !== 'burnt' && (pick ? Object.keys(pick).some((k) => /^(gold_)?egg$/.test(k)) : d.need.some((x) => x.id === 'egg'))) chal('eggCook'); // 🐛 12/24 用「食譜」煮有雞蛋的菜，任務「用雞蛋煮料理」原本不算
      spiritGain('cook');
    }
    const gain = first ? dishFirstGain(d) : 0;
    if (gain) award(gain, 'cook');
    saveJson('players.json', players);
    chal('cookKind', 1, { who: `dish:${d.id}` }); // 📒 煮不同的料理
    if (chefLook(wal.wear) === 2 && made > 0) {
      // 🎩 2027/1 穿整套廚師服煮料理 → 隱藏稱號「星級主廚」
      wal.cnt ??= {};
      wal.cnt.chefSet = (wal.cnt.chefSet ?? 0) + made;
      titles.check(socket, wal);
    }
    io.to(rkey).emit('cooked', { id: socket.id, name: player.name, dish: outId, n: made, chef: chefLook(wal.wear), ...(atHome && at === 'oven' && { bake: bakeQ === 'gold' ? 2 : bakeQ === 'burnt' ? 3 : 1 }) });
    // 🍲 大菜（營火大鍋菜、營火麻辣鍋）：附近 6 公尺內的每個人都分到一份
    let shared = 0;
    if (d.big) {
      for (const p of room?.players.values() ?? []) {
        const pw = p.vid && players[p.vid];
        const ps = io.sockets.sockets.get(p.id);
        if (p.id === socket.id || !pw || !ps || Math.hypot(p.x - player.x, p.z - player.z) > 6) continue;
        pw.dish ??= {};
        pw.dish[d.id] = (pw.dish[d.id] ?? 0) + 1;
        ps.emit('dishGift', { from: player.name, fromId: socket.id, dish: d.id, dishes: pw.dish, share: true });
        shared++;
      }
      if (shared) saveJson('players.json', players);
    }
    ack?.({ ok: true, first, gain, shared, made, bake: bakeQ, out: outId, basket: wal.bk, sea: wal.sea ?? {}, ...dishView() });
  });
  // 🛡️ 12/20 管理員在遊戲裡：{ act: 'del'|'mute'|'ban'|'report'|'who', kind, key（留言）, sid（聊天、附近的人）, hid, hours, reason, note }
  socket.on('mod', (d = {}, ack) => {
    if (!player || !isMod(player.vid)) return ack?.({ ok: false, reason: 'notMod' });
    const act = String(d.act ?? '');
    const kind = ['notes', 'wishes', 'home', 'bottle'].includes(d.kind) ? d.kind : null;
    const item = kind ? contentFind(kind, d.key) : null;
    const vid = d.sid ? io.sockets.sockets.get(String(d.sid))?.data?.vid : d.hid ? vidOfHidAny(String(d.hid)) : contentVid(kind, item);
    const reason = MOD_REASONS.includes(d.reason) ? d.reason : '其他';
    const note = String(d.note ?? '').slice(0, 120);
    const me = { mod: player.vid, mn: player.name };
    const protectedVid = (v) => v && (v === campMeta.author || isMod(v));
    if (act === 'who') return ack?.({ ok: true, name: vid ? nameOfVid(vid) : '', prot: protectedVid(vid) || vid === player.vid, muted: !!banOf(vid, 'mute') });
    if (act === 'del') {
      if (!item) return ack?.({ ok: false, reason: 'gone' });
      if (protectedVid(contentVid(kind, item)) && contentVid(kind, item) !== player.vid) return ack?.({ ok: false, reason: 'prot' });
      const it = contentTake(kind, d.key);
      if (!it) return ack?.({ ok: false, reason: 'gone' });
      const v = contentVid(kind, it);
      modLog({ ...me, act: 'del', kind, v, tn: v ? nameOfVid(v) : it.name ?? it.n ?? '', text: String(it.text ?? it.t ?? '').slice(0, 200), undo: it, reason, note });
      return ack?.({ ok: true });
    }
    if (!vid) return ack?.({ ok: false, reason: 'who' });
    if (vid === player.vid || protectedVid(vid)) return ack?.({ ok: false, reason: 'prot' });
    if (act === 'report') {
      const text = item ? String(item.text ?? item.t ?? '').slice(0, 200) : String(d.text ?? '').slice(0, 200);
      mods.rep.push({ id: ++modSeq, at: Date.now(), by: player.vid, bn: player.name, v: vid, tn: nameOfVid(vid), reason, note, text, kind: kind ?? (d.sid ? 'chat' : '') });
      modLog({ ...me, act: 'report', v: vid, tn: nameOfVid(vid), reason, note, text });
      return ack?.({ ok: true });
    }
    if (act === 'mute' || act === 'ban') {
      const hours = Number(d.hours);
      if (!(act === 'mute' ? MOD_MUTE_H : MOD_BAN_H).includes(hours)) return ack?.({ ok: false, reason: 'hours' });
      const today = dayKey();
      const day = mods.day[player.vid]?.d === today ? mods.day[player.vid] : (mods.day[player.vid] = { d: today, n: 0 });
      if (day.n >= MOD_DAY_MAX) return ack?.({ ok: false, reason: 'limit' });
      const r = modPunish(player.vid, vid, act, hours, reason);
      if (!r.ok) return ack?.(r);
      day.n++;
      modLog({ ...me, act, v: vid, tn: nameOfVid(vid), hours, until: r.until, bat: r.at, prev: r.prev, reason, note });
      return ack?.({ ok: true, until: r.until, left: MOD_DAY_MAX - day.n });
    }
    ack?.({ ok: false });
  });
  // ⛺ 12/20 帳篷本身的小互動（吐司麵包屋的烤窯、麵包籃…）：同一頂帳篷裡的人都看得到動畫（作者：朋友去也能互動比較好玩）
  const HOME_FX = new Set(['spidernest', 'onsenduck', 'toastoven', 'breadbasket', 'teastove', 'sugarjar', 'trainlever', 'ticketpunch', 'storybook', 'flybooks', 'lightwheel', 'towerscope', 'balloonrope', 'raincloud', 'bubblemachine', 'pearlshell', 'starcord', 'orrery', 'frogchoir', 'terusun', 'tuliplamp', 'honeytap', 'flocan', 'carousel', 'hotpot']);
  let lastHomeFx = 0;
  let lastVan = 0;
  const VAN_MS = 10 * 60 * 1000;
  // 🚲 12/22 坐上誰的後座：告訴同一個地方的人（別人畫面裡才知道後座要黏在哪台車；只靠距離找，車騎快時網路慢半拍會找不到）
  socket.on('pillionOn', (d = {}) => {
    if (!player || !rkey) return;
    const of = String(d.of ?? '').slice(0, 40);
    if (!of) return;
    rides.say(socket.id, of);
    socket.to(rkey).emit('pillionOn', { id: socket.id, of });
  });
  // 🚙 12/28 開越野車：誰坐哪台車、第幾個位子（of＝自己＝我在開；車子是哪一戶的由伺服器填，沒有越野車就不能開）
  let lastHorn = 0;
  socket.on('carOn', (d = {}) => {
    if (!player || roomId !== 'campground' || !rkey) return;
    const of = String(d.of ?? '').slice(0, 40);
    const seat = Number(d.seat);
    if (!of || !Number.isInteger(seat) || seat < 0 || seat > 3) return;
    const mine = of === socket.id;
    if (mine && !hasYard(homes[player.vid], 'jeep')) return;
    rides.say(socket.id, of);
    socket.to(rkey).emit('carOn', { id: socket.id, of, seat, hid: mine ? homeId(player.vid) : null });
  });
  socket.on('carHorn', () => {
    if (!player || roomId !== 'campground' || !rkey || player.a !== 'drive' || Date.now() - lastHorn < 2800) return;
    lastHorn = Date.now();
    socket.to(rkey).emit('carHorn', { id: socket.id });
  });
  // 🚲 12/22 雙載跨區（日本玩家：「後ろの人はワープできません」）：騎車的人換區時，叫後座的人一起換到同一區
  socket.on('pillionCarry', (d = {}) => {
    if (!player || roomId !== 'campground' || !rkey) return;
    const to = String(d.to ?? '');
    const z = Number(d.zone);
    const peer = io.sockets.sockets.get(to);
    if (!peer || !Number.isInteger(z) || z < 0 || z > 200 || !peer.rooms.has(rkey)) return;
    peer.emit('pillionCarry', { from: socket.id, zone: z, how: d.how === 'next' || d.how === 'prev' ? d.how : null });
  });
  socket.on('homeFx', (d = {}) => {
    if (!player || roomId !== 'home' || !rkey || !HOME_FX.has(d.g)) return;
    const now = Date.now();
    if (now - lastHomeFx < 800) return;
    lastHomeFx = now;
    if (d.g === 'carousel' && homes[homeOwner]) {
      if (now - (carAt.get(homes[homeOwner]) ?? 0) < 38000) return; // 🎠 還在轉
      carAt.set(homes[homeOwner], now);
      bump('carousel');
    }
    socket.to(rkey).emit('homeFx', { id: socket.id, g: d.g, ...(d.g === 'hotpot' ? { n: Math.min(23, Math.max(0, Number(d.n) | 0)) } : {}) }); // 🍲 n＝夾到什麼、說什麼
    // 🗼 12/23 燈塔開燈：帳篷營地同一區的人也看得到塔頂的光變亮
    const hm = homes[homeOwner];
    if (((d.g === 'lightwheel' && hm?.shape === 'lighthouse') || (d.g === 'balloonrope' && hm?.shape === 'balloon')) && hm.plot) io.to(key(chan.ch, campRid(hm.plot.z))).emit('towerFx', { hid: homeId(homeOwner) });
  });
  // 🧭 12/20 迷霧迷宮：進來開始算時間 → 每過一關報一次（太快的不算）→ 走完記排行榜 → 樹下寶箱每週一次
  socket.on('mazeStart', (d = {}, ack) => {
    if (!player || roomId !== 'maze') return ack?.({ ok: false });
    const b = mazeBoardNow();
    // 🪑 休息點繼續（今天走過第 1、2 關的人）：從那個休息點開始，這一趟不算排行榜
    const cp = wal?.mz?.cp?.day === b.wk ? wal.mz.cp.s : 0;
    const doneToday = wal?.mz?.day === b.wk;
    const tree = !!d.tree && doneToday; // 🌳 12/20 作者：今天走完的人可以直接到大樹下等朋友（不拿獎勵、不算排行榜）
    const resume = !tree && !!d.resume && cp > 0;
    socket.data.maze = { wk: b.wk, t0: Date.now(), last: Date.now(), s: tree ? 3 : resume ? cp : 0, resumed: resume || tree };
    const makeup = !!wal && mazeMakeup() && wal.mz?.done !== mazeWeek() && (wal.fd ?? '') <= '2026-12-26';
    const mk = makeup && !!d.makeup;
    if (mk) {
      // 🎁 12/26 補給：當作三關剩最後一步，馬上走完（不算排行榜；寶箱、稱號、名牌照給）
      socket.data.maze = { wk: b.wk, t0: Date.now() - 600e3, last: Date.now() - 600e3, s: 2, resumed: true };
      Object.assign(player, { x: 0, z: -124, dirty: true });
      bump('mazeMakeup');
    }
    if (wal) wal.mz = { ...(wal.mz ?? {}), run: tree ? null : socket.data.maze };
    if (tree || resume) Object.assign(player, { x: 0, z: tree ? -124 : (MAZE_REST[cp - 1].minZ + MAZE_REST[cp - 1].maxZ) / 2 + 2, dirty: true }); // 直接到休息點、大樹下：別人看到的也直接過去
    ack?.({ ok: true, wk: b.wk, cp, doneToday, makeup, mk, tree, resumed: resume, best: b.rows.find((r) => r.v === player.vid)?.ms ?? 0, done: wal?.mz?.done === mazeWeek(), chest: wal?.mz?.ch === mazeWeek(), names: b.names.slice(0, MAZE_NAMES_N), nameN: b.first ?? 0 });
  });
  socket.on('mazeStage', (d = {}, ack) => {
    // 🛟 12/26 斷線重連、伺服器重開：這一趟記在玩家身上，接著算（以前只記在連線上，手機斷一下整趟就不算）
    const run = wal?.mz?.run;
    const mz = (socket.data.maze ??= run && Date.now() - run.t0 < 3 * 3600e3 ? run : undefined);
    const s = Number(d.s);
    // 過了半夜還在走的人照樣算（以前換日就不算了）；記到走完那天的排行榜
    if (!player || !wal || roomId !== 'maze' || !mz || !Number.isInteger(s) || s <= mz.s || s > 3) return ack?.({ ok: false });
    const now = Date.now();
    // 走太快（傳送、作弊）不算；中間有一關沒收到也沒關係，時間夠就一起補上
    let min = 0;
    for (let i = mz.s; i < s; i++) min += mazeMinSec(i, mz.wk) * 1000;
    if (now - mz.last < min) return ack?.({ ok: false, reason: 'fast' });
    mz.s = s;
    mz.last = now;
    if (s < 3) {
      wal.mz = { ...(wal.mz ?? {}), cp: { day: mz.wk, s } }; // 🪑 記住走到第幾個休息點（今天下次可以從這裡繼續）
      saveJson('players.json', players);
      return ack?.({ ok: true, s, ms: now - mz.t0 });
    }
    // 走完三關
    const ms = now - mz.t0;
    const b = mazeBoardNow();
    const firstTime = !wal.mz?.ever;
    const firstToday = wal.mz?.day !== b.wk;
    wal.mz = { ...(wal.mz ?? {}), done: mazeWeek(), day: b.wk, ever: (wal.mz?.ever ?? 0) + 1, cp: null, run: null };
    if (firstToday) {
      b.first = (b.first ?? 0) + 1;
      if (b.names.length < 200) b.names.push(player.name); // 🪵 大樹名牌（12/27 走近按 E 看全部）
    }
    let rank = 0;
    let mine = null;
    if (!mz.resumed) {
      // 從頭走完才算排行榜（休息點繼續的不算）
      mine = b.rows.find((r) => r.v === player.vid);
      if (!mine) b.rows.push({ v: player.vid, n: player.name, ms });
      else if (ms < mine.ms) Object.assign(mine, { ms, n: player.name });
      b.rows.sort((a, c) => a.ms - c.ms);
      if (b.rows.length > 200) b.rows.length = 200;
      rank = b.rows.findIndex((r) => r.v === player.vid) + 1;
      // 🏅 今天前 10 名（一天算一次）
      if (rank <= MAZE_BOARD_N && wal.mz.topDay !== b.wk) wal.mz = { ...wal.mz, top: (wal.mz.top ?? 0) + 1, topDay: b.wk };
    }
    saveJson('mazeboard.json', mazeBoard);
    saveJson('players.json', players);
    titles.check(socket, wal);
    socket.to(rkey).emit('mazeArrive', { name: player.name }); // 🌳 在大樹下等的朋友看得到誰到了
    questEv(player.vid, 'mazeDone'); // 🎉 假日活動加碼題
    console.log(`[迷宮] ${player.name} 走完 ${(ms / 1000).toFixed(1)} 秒${mz.resumed ? '（休息點繼續）' : `，第 ${rank} 名`}`);
    bump('mazeDone');
    ack?.({ ok: true, s, ms, rank, resumed: !!mz.resumed, nth: firstToday ? b.first : 0, firstTime, best: mine ? Math.min(mine.ms, ms) : ms, names: b.names.slice(0, MAZE_NAMES_N), nameN: b.first ?? 0 });
  });
  socket.on('mazeChest', (_d, ack) => {
    if (!player || !wal || roomId !== 'maze') return ack?.({ ok: false });
    const wk = mazeWeek();
    if (wal.mz?.done !== wk) return ack?.({ ok: false, reason: 'notDone' });
    if (wal.mz?.ch === wk) return ack?.({ ok: false, reason: 'opened' });
    wal.mz = { ...wal.mz, ch: wk };
    award(MAZE_CHEST_PC, 'maze', true);
    let prize = null;
    if (!wal.mz.prize) {
      // 第一次開：送限定小物（發光小樹苗）
      const h = (homes[player.vid] ??= newHome());
      h.inv[MAZE_PRIZE] = (h.inv[MAZE_PRIZE] ?? 0) + 1;
      wal.mz.prize = 1;
      prize = MAZE_PRIZE;
      saveJson('homes.json', homes);
    }
    saveJson('players.json', players);
    ack?.({ ok: true, pc: MAZE_CHEST_PC, prize, home: prize ? publicHome(homes[player.vid]) : undefined });
  });
  socket.on('mazeBoard', (_d, ack) => {
    const b = mazeBoardNow();
    const me = b.rows.findIndex((r) => r.v === player?.vid);
    ack?.({ ok: true, wk: b.wk, first: b.first ?? 0, names: b.names, rows: b.rows.slice(0, MAZE_BOARD_N).map((r) => ({ n: r.n, ms: r.ms, me: r.v === player?.vid })), me: me >= 0 ? { rank: me + 1, ms: b.rows[me].ms } : null });
  });
  // 🥧 12/20 開始烤（記時間：出爐太快的不算）
  socket.on('bakeStart', (_d, ack) => {
    if (!wal || roomId !== 'home' || homeOwner !== player?.vid) return ack?.({ ok: false });
    socket.data.bakeAt = Date.now();
    ack?.({ ok: true });
  });
  let lastEat = 0;
  // 🗑️ 背包丟掉（作者 11/20：黑暗料理太多了）：料理、採集籃選數量丟；kind 'dark'＝黑暗料理一次丟 n 份（數量多的先丟）。不給松果
  socket.on('discard', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const kind = String(data.kind ?? '');
    let n = Math.floor(Number(data.n) || 0);
    if (n <= 0 && kind !== 'fkall') return ack?.({ ok: false });
    let gone = 0;
    if (kind === 'dark') {
      const list = Object.keys(wal.dish ?? {})
        .filter((id) => DISH_BY_ID[id]?.dark && wal.dish[id] > 0)
        .sort((a, b) => wal.dish[b] - wal.dish[a]);
      for (const id of list) {
        if (n <= 0) break;
        const k = Math.min(n, wal.dish[id]);
        wal.dish[id] -= k;
        if (!wal.dish[id]) delete wal.dish[id];
        n -= k;
        gone += k;
      }
    } else if (kind === 'fkall') {
      // 🌊 一次放生：每種魚只留 n 條（作者 12/2「身上魚太多」），其他全部放生
      const keep = Math.max(0, Math.min(99, n));
      for (const id of Object.keys(wal.fk ?? {})) {
        const k = Math.max(0, wal.fk[id] - keep);
        if (!k) continue;
        wal.fk[id] -= k;
        if (!wal.fk[id]) delete wal.fk[id];
        gone += k;
      }
    } else {
      const bag = kind === 'dish' ? wal.dish : kind === 'bk' ? wal.bk : kind === 'fk' || kind === 'fkbin' ? wal.fk : null; // 🌊 fk＝把保冷箱的魚放生（作者 12/2）；🗑️ fkbin＝直接丟掉（作者 12/18：夜光餌每天有上限，魚還是要能清）
      const id = String(data.id ?? '');
      if (!bag || !Object.hasOwn(bag, id) || !(bag[id] > 0)) return ack?.({ ok: false });
      gone = Math.min(n, bag[id]);
      bag[id] -= gone;
      if (!bag[id]) delete bag[id];
    }
    if (!gone) return ack?.({ ok: false });
    // 🌊 放生（作者 12/2「身上魚太多沒地方消」）：累積每放生 30 條送 1 包 🌙 夜光餌（每天最多 3 包、背包上限照舊），不給松果
    let lure = 0;
    if (kind === 'fk' || kind === 'fkall') {
      const today = dayKey();
      const r = (wal.rel ??= { tot: 0, d: today, g: 0 });
      if (r.d !== today) [r.d, r.g] = [today, 0];
      const before = Math.floor(r.tot / RELEASE_PER);
      r.tot += gone;
      const earn = Math.floor(r.tot / RELEASE_PER) - before;
      const have = wal.lures?.glow ?? 0;
      lure = Math.max(0, Math.min(earn, RELEASE_DAY_MAX - r.g, LURE_BAG_MAX - have));
      if (lure) {
        r.g += lure;
        wal.lures = { ...(wal.lures ?? {}), glow: have + lure };
      }
    }
    // 🌊 12/19 放生每 10 條：小精靈成長 +1（一天最多 +5，跟玩小遊戲的上限分開算）；累計放生解鎖「放生達人」稱號
    let spXp = 0;
    if ((kind === 'fk' || kind === 'fkall') && wal.rel) {
      const r = wal.rel;
      if (r.sd !== r.d) [r.sd, r.sx, r.sl] = [r.d, 0, 0];
      r.sl = (r.sl ?? 0) + gone; // 今天放生幾條
      const earn = Math.floor(r.sl / RELEASE_SPIRIT_PER) - (r.sx ?? 0);
      spXp = Math.max(0, Math.min(earn, RELEASE_SPIRIT_MAX - (r.sx ?? 0)));
      if (earn > 0) r.sx = Math.min(RELEASE_SPIRIT_MAX, (r.sx ?? 0) + earn);
      if (spXp) spiritGain(null, spXp);
      titles.check(socket, wal);
    }
    saveJson('players.json', players);
    console.log(`[${kind === 'fk' || kind === 'fkall' ? '放生' : '丟掉'}] ${player.name} ${kind} ${data.id ?? ''} ×${gone}${lure ? `（送夜光餌 ${lure}）` : ''}${spXp ? `（小精靈 +${spXp}）` : ''}`);
    ack?.({ ok: true, gone, lure, spXp, rel: wal.rel ? { tot: wal.rel.tot, g: wal.rel.g, sx: wal.rel.sx ?? 0, sl: wal.rel.sd === wal.rel.d ? wal.rel.sl ?? 0 : 0 } : null, fk: wal.fk ?? {}, lures: wal.lures ?? {}, basket: wal.bk ?? {}, ...dishView() });
  });
  socket.on('eat', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const d = DISH_BY_ID[String(data.id ?? '')];
    if (!d || !(wal.dish?.[d.id] > 0)) return ack?.({ ok: false });
    const now = Date.now();
    if (now - lastEat < 1500) return ack?.({ ok: false, reason: 'tooFast' });
    lastEat = now;
    wal.dish[d.id]--;
    if (!wal.dish[d.id]) delete wal.dish[d.id];
    // 😋 飽飽小效果：10 分鐘，一次一種（吃新的換掉舊的）
    const fx = DISH_FX[d.id];
    if (fx) wal.buff = { k: fx[0], lv: fx[1], until: now + BUFF_MS * (d.long ? 1.5 : 1), d: d.id }; // ⭐ 12/19 Q 彈魚丸料理：時間長一半
    saveJson('players.json', players);
    io.to(rkey).emit('ate', { id: socket.id, dish: d.id });
    ack?.({ ok: true, buff: wal.buff ?? null, ...dishView() });
  });
  // ---------- 🍳 自由料理鍋（11/19）----------
  const potView = () => ({ rel: wal?.rel ? { tot: wal.rel.tot, g: wal.rel.d === dayKey() ? wal.rel.g : 0, sx: wal.rel.sd === dayKey() ? wal.rel.sx ?? 0 : 0 } : { tot: 0, g: 0, sx: 0 }, fk: wal?.fk ?? {}, sea: wal?.sea ?? {}, basket: wal?.bk ?? {}, tbag: wal?.tbag ?? {}, fc: wal?.fc ?? {}, crops: wal?.crops ?? {}, cnt: wal?.cnt ?? {}, pc: wal?.pc ?? 0, ...dishView() });
  socket.on('potInfo', (data, ack) => ack?.(wal ? { ok: true, ...potView(), craft: { bait: wal.bait ?? 0, fert: wal.fert ?? 0, dough: wal.sbait?.dough ?? 0 } } : { ok: false })); // 🔄 12/19 craft＝拿魚做的東西身上有多少
  // 🍡 烤棉花糖幾次、烤焦幾次（解鎖隱藏食譜用；前端吃掉一顆就回報，最快 5 秒一次）
  let lastRoastAt = 0;
  socket.on('roasted', (data = {}) => {
    if (!wal || roomId !== 'forest_main') return;
    const now = Date.now();
    if (now - lastRoastAt < 5000) return;
    lastRoastAt = now;
    wal.cnt ??= {};
    wal.cnt.roast = (wal.cnt.roast ?? 0) + 1;
    if (data.burnt) wal.cnt.burnt = (wal.cnt.burnt ?? 0) + 1;
    saveJson('players.json', players);
    titles.check(socket, wal); // 🏅 烤棉花糖職人、黑炭大廚
  });
  // 🧂 買調味料：5 顆松果一包，一包用 5 次
  socket.on('buySeason', (data = {}, ack) => {
    if (!wal || !isOpen({ from: '2026-11-19' })) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 11/20 跟小精靈更新一起開
    const s = SEASON_BY_ID[String(data.id ?? '')];
    if (!s) return ack?.({ ok: false });
    wal.sea ??= {};
    if ((wal.sea[s.id] ?? 0) + SEASON_USES > SEASON_CAP) return ack?.({ ok: false, reason: 'full' });
    if (wal.pc < SEASON_PRICE) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= SEASON_PRICE;
    wal.sea[s.id] = (wal.sea[s.id] ?? 0) + SEASON_USES;
    saveJson('players.json', players);
    bump('buys');
    socket.emit('wallet', { pc: wal.pc, delta: -SEASON_PRICE, reason: 'buy' });
    ack?.({ ok: true, ...potView() });
  });
  socket.on('potCook', (data = {}, ack) => {
    if (!wal || !player || !isOpen({ from: '2026-11-19' })) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 11/20 才開
    const atGrill = roomId === 'campground' && hasYard(homes[(data.grill && vidOfHid(String(data.grill))) || player.vid], 'bbq'); // 🍖 12/20 作者：別人家門口的烤肉爐也能烤
    const atHome = roomId === 'home' && homeOwner === player.vid && (homes[player.vid]?.items ?? []).some((it) => CATALOG_BY_ID[it.i]?.cook);
    if (roomId !== 'forest_main' && !atGrill && !atHome) return ack?.({ ok: false, reason: 'notHere' });
    const items = (Array.isArray(data.items) ? data.items : []).slice(0, POT_MAX + 1).map(String);
    if (!items.length || items.length > POT_MAX || items.some((x) => !parseToken(x))) return ack?.({ ok: false, reason: 'bad' });
    const sea = {};
    let seaN = 0;
    for (const [k, v] of Object.entries(data.sea ?? {})) {
      const n = Math.floor(num(v, 0, SEASON_MAX, 0));
      if (!SEASON_BY_ID[k] || !n) continue;
      sea[k] = n;
      seaN += n;
    }
    if (seaN > SEASON_MAX) return ack?.({ ok: false, reason: 'bad' });
    // 夠不夠
    const want = {};
    for (const x of items) want[x] = (want[x] ?? 0) + 1;
    const bagOf = (tok) => {
      const [k, id] = tok.split(':');
      return k === 'f' ? [(wal.fk ??= {}), id] : k === 't' ? [(wal.tbag ??= {}), id] : [(wal.bk ??= {}), id];
    };
    for (const [tok, n] of Object.entries(want)) {
      const [bag, id] = bagOf(tok);
      if ((bag[id] ?? 0) < n) return ack?.({ ok: false, reason: 'need' });
    }
    for (const [k, n] of Object.entries(sea)) if ((wal.sea?.[k] ?? 0) < n) return ack?.({ ok: false, reason: 'sea' });
    const r = potResult(items, sea, wal);
    if (!r) return ack?.({ ok: false, reason: 'bad' });
    // 🍳 12/20 作者：丟的材料剛好是食譜上的一道（綠苦瓜＋鹹鴨蛋＝鹹蛋苦瓜）→ 自動做那一道，不要變家常炒時蔬／黑暗料理
    //    照食譜那邊的規矩煮（烤肉爐限定、每月限定、要調味料的不行就照舊煮自由料理）
    //    12/20 21:05：自由料理的「萬用」食譜（例：花果醬＝任意水果×2＋花）比不上食譜上指定材料的那道（榛果蜂蜜餅乾＝榛果×2＋花）→ 食譜優先
    //    做不了的（烤肉爐限定、月份、調味料⋯）照舊煮自由料理，但結果卡告訴玩家「這組是哪道、要去哪裡做」（bookHint）
    //    12/22：指定材料多的食譜先試、做不了再試下一道；放什麼扣什麼（稀有的也算）；加了調味料也認得（食譜用不到的調味料不扣）
    let bookHint = null;
    for (const bd of bookOver(items, r)) {
      const cookFn = socket.listeners('cook')[0];
      const own = homes[player.vid]?.items ?? [];
      const homeAt = atHome ? ['stove', 'oven'].find((a) => own.some((it) => CATALOG_BY_ID[it.i]?.cook === a) && homeCanCook(bd, a)) : undefined;
      let res = null;
      if (!seaOk(bd, sea)) res = { ok: false, reason: 'sea' }; // 🧂 要用的調味料也要自己放進鍋子
      else if (cookFn && (!atHome || homeAt)) {
        potPick = Object.fromEntries(Object.entries(want).map(([tok, n]) => [tok.slice(2), n]));
        cookFn({ id: bd.id, n: data.n, grill: data.grill, at: homeAt }, (x) => (res = x));
        potPick = null;
      }
      if (res?.ok) {
        console.log(`[料理] ${player.name} 自由料理認出食譜：${bd.zh}`);
        const seaBack = Object.keys(sea).some((k) => sea[k] > (bd.sea?.[k] ?? 0));
        return ack?.({ ...potView(), ok: true, dish: res.out, first: res.first, firstKind: res.first, gain: res.gain, made: res.made, book: true, seaBack, bookHint });
      }
      bookHint ??= { id: bd.id, why: atHome && !homeAt ? 'home' : res?.reason ?? 'other' };
    }
    // 🍲 作者 11/27：同樣的材料一次煮好幾份（n＝1～10，材料或調味料不夠就煮到夠的為止）
    const times = Math.floor(num(data.n, 1, 10, 1));
    const enough = () => Object.entries(want).every(([tok, n]) => { const [bag, id] = bagOf(tok); return (bag[id] ?? 0) >= n; }) && Object.entries(sea).every(([k, n]) => (wal.sea?.[k] ?? 0) >= n);
    wal.dish ??= {};
    wal.cooked ??= {};
    const firstDish = !wal.cooked[r.id];
    // 第一次做出這道（不管口味、哪種魚）送松果：隱藏 10、一般／求生 3、家常／黑暗 1
    const key = r.dark ? `p.d_${r.dark}` : `p.${r.recipe.id}`;
    const firstKind = !Object.keys(wal.cooked).some((k) => k === key || k.startsWith(key + '.') || k.startsWith(key + '~'));
    let made = 0;
    while (made < times && enough()) {
      // 扣掉材料、魚、調味料
      for (const [tok, n] of Object.entries(want)) {
        const [bag, id] = bagOf(tok);
        bag[id] -= n;
        if (bag[id] <= 0) delete bag[id];
      }
      for (const [k, n] of Object.entries(sea)) {
        wal.sea[k] -= n;
        if (wal.sea[k] <= 0) delete wal.sea[k];
      }
      wal.dish[r.id] = (wal.dish[r.id] ?? 0) + 1;
      wal.cooked[r.id] = (wal.cooked[r.id] ?? 0) + 1;
      made++;
      // 😵 煮失敗（黑暗料理）10 次：送「灰頭土臉」造型（作者 11/19）
      if (r.dark) {
        wal.cnt ??= {};
        wal.cnt.dark = (wal.cnt.dark ?? 0) + 1;
        if (wal.cnt.dark >= SOOTY_AT) grantOutfit(player.vid, 'sooty', 'cook');
        if (wal.cnt.dark === 30) titles.check(socket, wal); // 🧪 12/11 黑暗料理研究家
      }
      bump('cooks');
      if (items.length >= 3) chal('cook3');
      if (!r.dark && items.some((x) => /:(gold_)?egg$/.test(x))) chal('eggCook'); // 📒 用雞蛋煮
      spiritGain('cook');
    }
    const kind = r.recipe?.kind ?? '';
    const gain = firstKind ? (r.dark ? 1 : kind === 'hidden' || kind === 'unlock' ? 10 : r.recipe.basic ? 1 : 3) : 0;
    if (gain) award(gain, 'cook');
    saveJson('players.json', players);
    if (!r.dark) chal('cookKind', 1, { who: `dish:${r.id}` }); // 📒 煮不同的料理
    if (chefLook(wal.wear) === 2 && made > 0) {
      // 🎩 2027/1 穿整套廚師服煮料理 → 隱藏稱號「星級主廚」
      wal.cnt ??= {};
      wal.cnt.chefSet = (wal.cnt.chefSet ?? 0) + made;
      titles.check(socket, wal);
    }
    io.to(rkey).emit('cooked', { id: socket.id, name: player.name, dish: r.id, n: made, chef: chefLook(wal.wear) });
    if (r.recipe && POT_BY_ID[r.recipe.id] && (kind === 'hidden' || kind === 'unlock') && firstKind) console.log(`[料理] ${player.name} 第一次煮出隱藏食譜 ${r.recipe.zh}`);
    ack?.({ ok: true, dish: r.id, first: firstDish, firstKind, gain, made, locked: r.locked?.id ?? null, bookHint, ...potView() });
  });
  // 🌟 看到森林傳說：記次數，第一次送松果（同一次經過只算一次）
  let lastLegend = null;
  socket.on('legendSeen', (data = {}, ack) => {
    const lg = rkey && legendNow.get(rkey);
    if (!wal || !lg || lg.id !== data.id || lastLegend === lg) return ack?.({ ok: false });
    lastLegend = lg;
    wal.lg ??= {};
    const first = !wal.lg[lg.id];
    wal.lg[lg.id] = (wal.lg[lg.id] ?? 0) + 1;
    if (first) award(LEGEND_GAIN, 'legend');
    // 🎅 作者 11/30：聖誕老人雪橇——遇到第一次送白鬍子、第二次送聖誕老人外套（從這次更新後開始算）
    let santa = null;
    if (lg.id === 'sleigh') {
      const own = wal.outfits ?? [];
      santa = !own.includes('santa_beard') ? grantOutfit(socket.data.vid, 'santa_beard', 'sleigh') : !own.includes('santa_coat') ? grantOutfit(socket.data.vid, 'santa_coat', 'sleigh') : null;
      if (santa) console.log(`[聖誕老人] ${player.name} 拿到 ${santa}`);
    }
    // 🌟 傳說目擊牆（標本櫃）：開了以後第一個遇見的人自動寫上
    const wallId = `legend_${lg.id}`;
    if (MUSEUM_BY_ID[wallId] && isOpen(MUSEUM_BY_ID[wallId]) && !museum[wallId]) {
      museum[wallId] = { n: player.name, v: player.vid, at: Date.now() };
      saveJson('museum2.json', museum);
      emitAllChannels('forest_main', 'museum', { id: wallId, n: player.name });
      console.log(`[標本櫃] ${player.name} 寫上傳說目擊牆：${lg.id}`);
    }
    saveJson('players.json', players);
    bump('legends');
    chal('legend'); // 📒
    ack?.({ ok: true, first, gain: first ? LEGEND_GAIN : 0, lg: wal.lg });
  });
  socket.on('legendInfo', (data, ack) => ack?.({ ok: !!wal, lg: wal?.lg ?? {} }));
  // 送料理給同一區的人
  socket.on('giftDish', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const d = DISH_BY_ID[String(data.id ?? '')];
    // 作者 11/28「送料理給朋友，後來都送不出去」：送料理沒有次數限制；以前失敗一律說「對方剛好離開了」→ 分清楚原因、記在伺服器紀錄
    const fail = (reason) => {
      console.log(`[送料理失敗] ${player.name} → ${String(data.to ?? '').slice(0, 8)} ${d?.id ?? data.id}：${reason}（${roomId}）`);
      return ack?.({ ok: false, reason: reason.split('｜')[0], ...dishView() });
    };
    if (!d) return fail('unknown');
    if (!(wal.dish?.[d.id] > 0)) return fail('none'); // 自己這道已經沒有了
    const to = room?.players.get(String(data.to ?? ''));
    const toSock = to && io.sockets.sockets.get(to.id);
    if (!to || to.id === socket.id || !toSock) {
      // 🔎 12/6 作者看到 log「gone」：多記一點，下次知道是「離開了」「換地方」還是「斷線重連」
      const sid = String(data.to ?? '');
      const live = io.sockets.sockets.get(sid);
      let where = '';
      for (const c of channels.values()) for (const [rid, r] of c.rooms) if (r.players.has(sid)) where = `分流${c.ch} ${rid}`;
      return fail(`gone｜${!live ? '對方已斷線／重新連線（舊的 id）' : where ? `對方在 ${where}` : '對方還在線上但不在任何地方'}${to?.name ? ` ${to.name}` : ''}`);
    }
    const toWal = to.vid && players[to.vid];
    if (!toWal) return fail('noWallet'); // 對方還沒有松果錢包（剛進來、或用無痕視窗）
    wal.dish[d.id]--;
    if (!wal.dish[d.id]) delete wal.dish[d.id];
    toWal.dish ??= {};
    toWal.dish[d.id] = (toWal.dish[d.id] ?? 0) + 1;
    saveJson('players.json', players);
    bump('dishGifts');
    giftTally(to.vid);
    toSock.emit('dishGift', { from: player.name, fromId: socket.id, dish: d.id, dishes: toWal.dish });
    ack?.({ ok: true, ...dishView() });
  });

  // ---------- ✨ 小精靈 ----------
  // ☁️ 休息（坐著、睡覺、裹毯子滿 1 分鐘）、⭐ 看星星：前端回報，每 50 秒最多一次
  let lastSpiritAct = 0;
  socket.on('spiritAct', (data = {}) => {
    const k = data.k === 'rest' || data.k === 'stargaze' ? data.k : null;
    const now = Date.now();
    if (!k || now - lastSpiritAct < 50000) return;
    lastSpiritAct = now;
    spiritGain(k);
  });
  // 🎮 跟小精靈玩完小遊戲：每種一天 3 次，加一點親密度（遊戲要是現在帶著的那種）
  let lastPlay = 0;
  socket.on('spiritPlay', (data = {}, ack) => {
    const sp = spiritOf();
    if (!sp) return ack?.({ ok: false });
    const st = spiritStage(sp.xp);
    const gk = st ? (sp.t ?? 'leaf') : 'light';
    if (String(data.g) !== gk) return ack?.({ ok: false, reason: 'kind' });
    const now = Date.now();
    if (now - lastPlay < 10000) return ack?.({ ok: false, reason: 'tooFast' });
    lastPlay = now;
    const d = dayKey();
    if (sp.day?.d !== d) sp.day = { d, xp: 0, feed: 0 };
    sp.day.play ??= {};
    if ((sp.day.play[gk] ?? 0) >= SPIRIT_PLAY_DAY) return ack?.({ ok: false, reason: 'full', sp: spiritView() });
    sp.day.play[gk] = (sp.day.play[gk] ?? 0) + 1;
    const before = sp.xp;
    bump('spiritPlay');
    chal('spiritPlay'); // 📒
    spiritGain('play');
    saveJson('players.json', players);
    ack?.({ ok: true, gain: sp.xp - before, sp: spiritView() });
  });
  // 🎄 小精靈配件：買（季節限定、松果）、戴／拿下
  socket.on('spiritAcc', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const a = (wal.spiritAcc ??= { own: [], wear: '' });
    a.own ??= [];
    const id = String(data.id ?? '');
    if (data.op === 'buy') {
      const x = SPIRIT_ACC_BY_ID[id];
      if (!x) return ack?.({ ok: false });
      if (a.own.includes(id)) return ack?.({ ok: false, reason: 'have' });
      if ((x.season === 'xmas' && !isXmasShopDay(dayKey())) || !isOpen(x)) return ack?.({ ok: false, reason: 'season' });
      if (wal.pc < x.price) return ack?.({ ok: false, reason: 'poor' });
      wal.pc -= x.price;
      a.own.push(id);
      // 買了直接戴在身邊這隻（其他隻不變；還沒有小精靈就記在共用的）
      const cur = spiritOf();
      if (x.slot === 'wing') cur ? (cur.wg = id) : (a.wing = id); // 🦋 翅膀另外一格
      else cur ? (cur.acc = id) : (a.wear = id);
      socket.emit('wallet', { pc: wal.pc, delta: -x.price, reason: 'spiritAcc' });
      bump('spiritAcc');
    } else if (data.op === 'wear') {
      if (id && !a.own.includes(id)) return ack?.({ ok: false });
      const cur = spiritOf(); // 只換身邊這隻
      if (data.slot === 'wing' || SPIRIT_ACC_BY_ID[id]?.slot === 'wing') cur ? (cur.wg = id) : (a.wing = id); // 🦋 翅膀（id 空的＝拿掉翅膀配色）
      else cur ? (cur.acc = id) : (a.wear = id);
    } else return ack?.({ ok: false });
    saveJson('players.json', players);
    spiritSync();
    ack?.({ ok: true, sp: spiritView() });
  });
  socket.on('spiritInfo', (_d, ack) => ack?.(wal ? { ok: true, sp: spiritView(), dish: wal.dish ?? {} } : { ok: false }));
  socket.on('spiritFeed', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const d = DISH_BY_ID[String(data.id ?? '')];
    if (!d || !(wal.dish?.[d.id] > 0)) return ack?.({ ok: false, reason: 'none' });
    const sp = spiritOf();
    if (!sp) return ack?.({ ok: false, reason: 'noSpirit' });
    const day = dayKey();
    if (sp.day?.d !== day) sp.day = { d: day, xp: 0, feed: 0 };
    if (sp.day.feed >= SPIRIT_FEED_DAY) return ack?.({ ok: false, reason: 'full' });
    wal.dish[d.id]--;
    if (!wal.dish[d.id]) delete wal.dish[d.id];
    sp.day.feed++;
    const st = spiritStage(sp.xp);
    const fav = st > 0 && SPIRIT_FAV[sp.t ?? 'leaf']?.includes(d.id);
    saveJson('players.json', players);
    io.to(rkey).emit('spiritAte', { id: socket.id, dish: d.id, fav });
    spiritGain(null, fav ? SPIRIT_FAV_XP : SPIRIT_FEED_XP);
    ack?.({ ok: true, fav, sp: spiritView(), ...dishView() });
  });
  socket.on('spiritForm', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const t = String(data.t ?? '');
    const sp = spiritOf();
    if (!sp || !SPIRIT_KINDS.includes(t)) return ack?.({ ok: false });
    if (spiritStage(sp.xp) < 2) return ack?.({ ok: false, reason: 'young' });
    if (sp.t === t) return ack?.({ ok: false, reason: 'same' });
    if (wal.pc < SPIRIT_CHANGE_PRICE) return ack?.({ ok: false, reason: 'poor' });
    wal.pc -= SPIRIT_CHANGE_PRICE;
    sp.t = t;
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -SPIRIT_CHANGE_PRICE, reason: 'spirit' });
    bump('spiritForm');
    spiritSync();
    ack?.({ ok: true, sp: spiritView() });
  });
  socket.on('spiritEgg', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    // 第一顆：100 松果，買了馬上孵出來、直接跟在身邊
    if (!spiritOf()) {
      if (wal.pc < SPIRIT_FIRST_PRICE) return ack?.({ ok: false, reason: 'poor' });
      wal.pc -= SPIRIT_FIRST_PRICE;
      wal.spirit = { xp: 0, c: {}, own: true, last: Date.now(), away: 0 };
      saveJson('players.json', players);
      socket.emit('wallet', { pc: wal.pc, delta: -SPIRIT_FIRST_PRICE, reason: 'egg' });
      bump('spiritFirst');
      spiritSync();
      return ack?.({ ok: true, first: true, sp: spiritView() });
    }
    if (wal.egg) return ack?.({ ok: false, reason: 'egg' });
    if (1 + (wal.spiritBox?.length ?? 0) >= SPIRIT_MAX) return ack?.({ ok: false, reason: 'max' });
    if (wal.pc < SPIRIT_EGG_PRICE) return ack?.({ ok: false, reason: 'poor' });
    wal.pc -= SPIRIT_EGG_PRICE;
    wal.egg = { at: Date.now() + SPIRIT_EGG_MS };
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -SPIRIT_EGG_PRICE, reason: 'egg' });
    bump('spiritEgg');
    checkEgg();
    ack?.({ ok: true, sp: spiritView() });
  });
  /** 換一隻小精靈帶在身邊（原本的收起來） */
  socket.on('spiritPick', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    const i = Math.floor(Number(data.i));
    const box = wal.spiritBox ?? [];
    if (!(i >= 0 && i < box.length)) return ack?.({ ok: false });
    const cur = spiritOf();
    if (!cur) return ack?.({ ok: false });
    const next = box[i];
    next.c ??= {};
    next.own = true;
    next.off = false;
    delete cur.off;
    box[i] = cur;
    next.last = cur.last;
    wal.spirit = next;
    saveJson('players.json', players);
    spiritSync();
    homeSpiritsSync();
    ack?.({ ok: true, sp: spiritView() });
  });
  /** ✏️ 幫小精靈取名字（最多 8 個字） */
  socket.on('spiritName', (data = {}, ack) => {
    const sp = spiritOf();
    if (!sp) return ack?.({ ok: false });
    sp.nm = String(data.nm ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 8);
    saveJson('players.json', players);
    spiritSync();
    ack?.({ ok: true, sp: spiritView() });
  });
  socket.on('spiritHide', (data = {}, ack) => {
    const sp = spiritOf();
    if (!sp) return ack?.({ ok: false });
    sp.off = !!data.off;
    saveJson('players.json', players);
    spiritSync();
    ack?.({ ok: true, sp: spiritView() });
  });

  // ---------- 🥕 帳篷前的小菜園 ----------
  const gardenInfo = (owner) => {
    const h = homes[owner];
    fixVine(h);
    const me = homeId(player.vid);
    return {
      ok: true,
      now: Date.now(),
      mine: owner === player.vid,
      max: gardenMax(),
      next: gardenSlotsOf(h) < gardenMax() ? GARDEN_EXPAND[gardenSlotsOf(h) + 1] : null,
      slots: Array.from({ length: gardenSlotsOf(h) }, (_, i) => {
        const sl = h?.garden?.[i];
        if (!sl?.c) return null;
        return { c: sl.c, at: sl.at, ready: readyAtOf(sl), w: sl.w?.length ?? 0, iw: !!sl.w?.includes(me), fz: !!sl.fz };
      }),
      // 🎋 12/19 棚子上那一層（有瓜棚才有）
      vine: Array.from({ length: gardenSlotsOf(h) }, (_, i) => {
        const sl = h?.vn?.[i];
        if (!sl?.c) return null;
        return { c: sl.c, at: sl.at, ready: readyAtOf(sl), w: sl.w?.length ?? 0, iw: !!sl.w?.includes(me), fz: !!sl.fz };
      }),
      tr: Array.from({ length: gardenSlotsOf(h) }, (_, i) => h?.tr?.[i] ?? null), // 🎋 12/18 瓜棚還能用幾次（null 沒蓋、0 壞了）
      trp: TRELLIS.price,
      trn: TRELLIS.uses,
      fert: owner === player.vid ? (wal?.fert ?? 0) : 0, // 🌱 身上有幾包魚肥
    };
  };
  const ownerOf = (hid) => (hid ? vidOfHid(String(hid)) : player?.vid);
  socket.on('gardenInfo', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false });
    const owner = ownerOf(data.hid);
    if (!homes[owner]?.tent) return ack?.({ ok: false, reason: 'noTent' });
    ack?.(gardenInfo(owner));
  });
  socket.on('gardenPlant', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const i = Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0));
    const c = CROP_BY_ID[String(data.c ?? '')];
    if (!c || !isOpen(c)) return ack?.({ ok: false, reason: 'unknown' }); // 🌾 新蔬菜 11/27 才開
    if (i >= gardenSlotsOf(h)) return ack?.({ ok: false, reason: 'locked' });
    fixVine(h);
    const arr = layerOf(h, !!c.vine); // 🎋 12/19 瓜種在棚子上、菜種在地上（同一格可以都有）
    if (arr[i]?.c) return ack?.({ ok: false, reason: 'busy' });
    if (c.vine && !((h.tr?.[i] ?? 0) > 0)) return ack?.({ ok: false, reason: 'trellis' }); // 🎋 爬藤的要先蓋瓜棚（壞了要換新）
    const useSeed = c.vine === 'bitter' && (wal?.bk?.bitter_seed ?? 0) > 0 ? 1 : 0; // 🔴 有紅色苦瓜籽就先用（不用付種子錢）
    if (!wal || wal.pc < c.seed * (1 - useSeed)) return ack?.({ ok: false, reason: 'poor', pc: wal?.pc ?? 0 });
    if (useSeed) (wal.bk.bitter_seed -= 1) <= 0 && delete wal.bk.bitter_seed;
    else wal.pc -= c.seed;
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    arr[i] = { c: c.id, at: Date.now(), w: [] };
    saveJson('homes.json', homes);
    bump('plants');
    chal('plant'); // 📒
    ack?.({ ...gardenInfo(player.vid), seedUsed: useSeed, basket: wal.bk });
  });
  // 🌱 全部空格一次種同一種（作者 11/20）：種子錢 × 空格數
  socket.on('gardenPlantAll', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const c = CROP_BY_ID[String(data.c ?? '')];
    if (!c || !isOpen(c)) return ack?.({ ok: false, reason: 'unknown' });
    fixVine(h);
    const arr = layerOf(h, !!c.vine); // 🎋 12/19 瓜種在棚子上那一層
    // 作者 11/22：可以只種勾選的那幾格（idx）；沒帶就是全部空格
    const pickIdx = Array.isArray(data.idx) ? new Set(data.idx.map(Number)) : null;
    const empty = [];
    for (let i = 0; i < gardenSlotsOf(h); i++) if (!arr[i]?.c && (!pickIdx || pickIdx.has(i)) && (!c.vine || (h.tr?.[i] ?? 0) > 0)) empty.push(i); // 🎋 爬藤的只種有瓜棚的格子
    if (!empty.length) return ack?.({ ok: false, reason: c.vine ? 'trellis' : 'busy' });
    const seeds = c.vine === 'bitter' ? Math.min(empty.length, wal.bk?.bitter_seed ?? 0) : 0; // 🔴 紅色苦瓜籽先用
    const cost = c.seed * (empty.length - seeds);
    if (wal.pc < cost) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= cost;
    if (seeds) (wal.bk.bitter_seed -= seeds) <= 0 && delete wal.bk.bitter_seed;
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    const now = Date.now();
    for (const i of empty) arr[i] = { c: c.id, at: now, w: [] };
    saveJson('homes.json', homes);
    bump('plants', empty.length);
    chal('plant', empty.length); // 📒
    ack?.({ ...gardenInfo(player.vid), n: empty.length, seedUsed: seeds, basket: wal.bk });
  });
  // ➕ 開墾菜園：多一格（最多 6 格），越後面越貴
  socket.on('gardenExpand', (data, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const n = gardenSlotsOf(h);
    if (n >= gardenMax()) return ack?.({ ok: false, reason: 'max' }); // 11/27 起 9 格
    const price = GARDEN_EXPAND[n + 1];
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= price;
    h.gslots = n + 1;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    bump('buys');
    ack?.(gardenInfo(player.vid));
  });
  // 🎋 12/18 蓋竹瓜棚（一格一個）、拆掉（壞了或不要了；上面有爬藤的瓜長著不能拆）→ 拿回 1 根竹子
  socket.on('gardenTrellis', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    if (!isOpen({ from: '2026-12-19' })) return ack?.({ ok: false, reason: 'soon' });
    const i = Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0));
    if (i >= gardenSlotsOf(h)) return ack?.({ ok: false, reason: 'locked' });
    h.tr ??= [];
    if (h.tr[i] != null) return ack?.({ ok: false, reason: 'have' });
    if (wal.pc < TRELLIS.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= TRELLIS.price;
    h.tr[i] = TRELLIS.uses;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    bump('buys');
    tcount('trellis'); // 🏅 瓜棚工匠
    console.log(`[瓜棚] ${player.name} 蓋了第 ${i + 1} 格`);
    ack?.(gardenInfo(player.vid));
  });
  socket.on('gardenTrellisOff', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    const i = Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0));
    if (h?.tr?.[i] == null) return ack?.({ ok: false, reason: 'none' });
    fixVine(h);
    if (h.vn?.[i]?.c) return ack?.({ ok: false, reason: 'busy' }); // 棚子上還有瓜（地上的菜不影響）
    h.tr[i] = null;
    while (h.tr.length && h.tr[h.tr.length - 1] == null) h.tr.pop();
    if (!h.tr.length) delete h.tr;
    wal.bk ??= {};
    wal.bk.bamboo = (wal.bk.bamboo ?? 0) + 1;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    ack?.({ ...gardenInfo(player.vid), basket: wal.bk });
  });
  // 🎋 12/21 作者：「瓜棚損壞都拆除，增加一鍵拆除」→ 壞掉（剩 0 次）而且上面沒有瓜的，一次全部拆掉，每個拿回 1 根竹子
  socket.on('gardenTrellisOffAll', (data, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tr) return ack?.({ ok: false, reason: 'none' });
    fixVine(h);
    let n = 0;
    for (let i = 0; i < h.tr.length; i++) if (h.tr[i] === 0 && !h.vn?.[i]?.c) (h.tr[i] = null), n++;
    if (!n) return ack?.({ ok: false, reason: 'none' });
    while (h.tr.length && h.tr[h.tr.length - 1] == null) h.tr.pop();
    if (!h.tr.length) delete h.tr;
    wal.bk ??= {};
    wal.bk.bamboo = (wal.bk.bamboo ?? 0) + n;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    console.log(`[瓜棚] ${player.name} 一鍵拆了 ${n} 個壞瓜棚`);
    ack?.({ ...gardenInfo(player.vid), basket: wal.bk, n });
  });
  // 🎋 12/22 作者：「瓜棚跟魚肥的一鍵處理」→ which 'bad'＝壞的拆掉換新（拿回竹子）、'new'＝還沒蓋的都蓋；松果不夠就蓋到夠的那幾格
  socket.on('gardenTrellisAll', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    if (!isOpen({ from: '2026-12-19' })) return ack?.({ ok: false, reason: 'soon' });
    fixVine(h);
    h.tr ??= [];
    const bad = data?.which === 'bad';
    const want = Array.from({ length: gardenSlotsOf(h) }, (_, i) => i).filter((i) => (bad ? h.tr[i] === 0 && !h.vn?.[i]?.c : h.tr[i] == null));
    // data.n＝玩家在確認視窗看到的數量，不會多蓋、多扣
    const go = want.slice(0, Math.min(Math.floor(wal.pc / TRELLIS.price), Math.floor(num(data?.n, 0, GARDEN_MAX, 0))));
    if (!go.length) {
      if (!h.tr.length) delete h.tr;
      return ack?.({ ok: false, reason: want.length && wal.pc < TRELLIS.price ? 'poor' : 'none' });
    }
    for (const i of go) {
      h.tr[i] = TRELLIS.uses;
      tcount('trellis');
      bump('buys');
    }
    for (let i = 0; i < h.tr.length; i++) h.tr[i] ??= null;
    wal.pc -= TRELLIS.price * go.length;
    wal.bk ??= {};
    if (bad) wal.bk.bamboo = (wal.bk.bamboo ?? 0) + go.length;
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    console.log(`[瓜棚] ${player.name} 一鍵${bad ? '換新' : '蓋'}了 ${go.length} 個`);
    ack?.({ ...gardenInfo(player.vid), basket: wal.bk, n: go.length });
  });
  socket.on('gardenHarvest', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h) return ack?.({ ok: false });
    fixVine(h);
    const i = Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0));
    const v = !!data.v; // 🎋 12/19 收棚子上的瓜
    const sl = layerOf(h, v)[i];
    if (!sl?.c) return ack?.({ ok: false, reason: 'empty' });
    if (Date.now() < readyAtOf(sl)) return ack?.({ ok: false, reason: 'notYet' });
    const c = CROP_BY_ID[sl.c];
    if (c.night && !isNight()) return ack?.({ ok: false, reason: 'night' }); // 🌙 月光白蘿蔔：只能晚上收
    const hv = harvestSlot(h, i, wal, Date.now(), v);
    const n = hv.n;
    wal.crops ??= {};
    const first = !hv.ripe && !wal.crops[c.id];
    if (!hv.ripe) wal.crops[c.id] = (wal.crops[c.id] ?? 0) + n;
    if (first) award(CROP_FIRST_GAIN, 'harvest');
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    bump('harvests');
    chal('harvest');
    chal('harvestCell'); // 📒
    spiritGain('harvest');
    ack?.({ ...gardenInfo(player.vid), got: { id: hv.id, n }, ripe: hv.ripe, broke: hv.broke, first, gain: first ? CROP_FIRST_GAIN : 0, basket: wal.bk });
  });
  // 🧺 一次收成全部長好的（作者 11/21）：跟一格一格收一樣的規則（澆過水多 1 個、月光白蘿蔔白天不收、第一次收成送松果）
  socket.on('gardenHarvestAll', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    if (!h?.garden && !h?.vn) return ack?.({ ok: false, reason: 'empty' });
    fixVine(h);
    const now = Date.now();
    const got = {};
    let gain = 0;
    let skipNight = 0;
    let broke = 0; // 🎋 用壞的瓜棚
    const slots = [];
    const both = [...Array.from(h.garden ?? [], (sl, i) => [sl, i, false]), ...Array.from(h.vn ?? [], (sl, i) => [sl, i, true])]; // 🎋 地上、棚子上都收（Array.from：中間空洞的格子也要有）
    both.forEach(([sl, i, v]) => {
      if (i >= gardenSlotsOf(h) || !sl?.c || now < readyAtOf(sl)) return;
      const c = CROP_BY_ID[sl.c];
      if (!c) return;
      if (c.night && !isNight()) return void skipNight++;
      const hv = harvestSlot(h, i, wal, now, v);
      const n = hv.n;
      if (!slots.includes(i)) slots.push(i);
      if (hv.broke) broke++;
      wal.crops ??= {};
      if (!hv.ripe) {
        if (!wal.crops[c.id]) (gain += CROP_FIRST_GAIN), award(CROP_FIRST_GAIN, 'harvest');
        wal.crops[c.id] = (wal.crops[c.id] ?? 0) + n;
      }
      got[hv.id] = (got[hv.id] ?? 0) + n;
      bump('harvests');
      chal('harvest');
      chal('harvestCell'); // 📒
      spiritGain('harvest');
    });
    if (!slots.length) return ack?.({ ok: false, reason: skipNight ? 'night' : 'notYet' });
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ...gardenInfo(player.vid), got, slots, gain, skipNight, broke, basket: wal.bk });
  });
  let lastWater = 0;
  // 🌱 12/19 施魚肥：自己的菜園，這一格（地上或棚上）少等 1 小時；每次種下只能施 1 包
  socket.on('gardenFert', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    fixVine(h);
    const sl = (data.v ? h?.vn : h?.garden)?.[Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0))];
    if (!sl?.c) return ack?.({ ok: false, reason: 'empty' });
    if (sl.fz) return ack?.({ ok: false, reason: 'done' });
    if (Date.now() >= readyAtOf(sl)) return ack?.({ ok: false, reason: 'ready' });
    if (!(wal.fert > 0)) return ack?.({ ok: false, reason: 'none' });
    wal.fert--;
    sl.fz = 1;
    bump('fertUse');
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ...gardenInfo(player.vid), fert: wal.fert });
  });
  // 🌱 12/22 一鍵施肥：地上、棚子上還在長、沒施過的都施 1 包；魚肥不夠就先給還要等最久的
  socket.on('gardenFertAll', (data, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const h = homes[player.vid];
    fixVine(h);
    const now = Date.now();
    const list = [...(h?.garden ?? []), ...(h?.vn ?? [])].filter((sl) => sl?.c && !sl.fz && readyAtOf(sl) > now).sort((a, b) => readyAtOf(b) - readyAtOf(a));
    if (!list.length) return ack?.({ ok: false, reason: 'done' });
    const go = list.slice(0, Math.max(0, wal.fert ?? 0));
    if (!go.length) return ack?.({ ok: false, reason: 'none' });
    for (const sl of go) {
      sl.fz = 1;
      bump('fertUse');
    }
    wal.fert -= go.length;
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ...gardenInfo(player.vid), n: go.length });
  });
  socket.on('gardenWater', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false });
    const owner = ownerOf(data.hid);
    if (!owner || owner === player.vid) return ack?.({ ok: false, reason: 'own' });
    fixVine(homes[owner]);
    const sl = (data.v ? homes[owner]?.vn : homes[owner]?.garden)?.[Math.floor(num(data.slot, 0, GARDEN_MAX - 1, 0))]; // 🎋 data.v＝澆棚子上的瓜
    if (!sl?.c) return ack?.({ ok: false, reason: 'empty' });
    const me = homeId(player.vid);
    sl.w ??= [];
    if (sl.w.includes(me)) return ack?.({ ok: false, reason: 'done' });
    if (sl.w.length >= WATER_MAX) return ack?.({ ok: false, reason: 'full' });
    if (Date.now() >= readyAtOf(sl)) return ack?.({ ok: false, reason: 'ready' });
    const now = Date.now();
    if (now - lastWater < 1000) return ack?.({ ok: false, reason: 'tooFast' });
    lastWater = now;
    sl.w.push(me);
    saveJson('homes.json', homes);
    bump('waters');
    tcount('water', 1, 40); // 🌻 12/7 澆水小天使（幫別人澆；一天最多算 40 格）
    chal('water', 1, { who: owner }); // 📒 幫朋友澆水（每週要不同的人）
    for (const s2 of io.sockets.sockets.values()) if (s2.data.vid === owner) s2.emit('gardenWatered', { name: player.name, c: sl.c });
    awayLog(owner, 'water', player.vid); // 🏕️ 你不在的時候⋯
    ack?.(gardenInfo(owner));
  });
  // 💧 作者 11/27：一次把朋友菜園能澆的全部澆完（每格規則跟單格一樣：還沒長好、自己還沒澆過、還沒澆滿）
  socket.on('gardenWaterAll', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false });
    const owner = ownerOf(data.hid);
    if (!owner || owner === player.vid) return ack?.({ ok: false, reason: 'own' });
    const now = Date.now();
    if (now - lastWater < 1000) return ack?.({ ok: false, reason: 'tooFast' });
    const me = homeId(player.vid);
    const done = [];
    fixVine(homes[owner]);
    for (const sl of [...(homes[owner]?.garden ?? []), ...(homes[owner]?.vn ?? [])]) {
      if (!sl?.c) continue;
      sl.w ??= [];
      if (sl.w.includes(me) || sl.w.length >= WATER_MAX || now >= readyAtOf(sl)) continue;
      sl.w.push(me);
      done.push(sl.c);
    }
    if (!done.length) return ack?.({ ok: false, reason: 'none' });
    lastWater = now;
    saveJson('homes.json', homes);
    for (let i = 0; i < done.length; i++) bump('waters');
    tcount('water', done.length, 40); // 🌻 12/7 澆水小天使
    chal('water', 1, { who: owner }); // 📒 幫朋友澆水（每週要不同的人；一次澆好幾格也算同一位）
    for (const s2 of io.sockets.sockets.values()) if (s2.data.vid === owner) s2.emit('gardenWatered', { name: player.name, c: done[0], n: done.length });
    awayLog(owner, 'water', player.vid); // 🏕️ 你不在的時候⋯
    ack?.({ ...gardenInfo(owner), n: done.length });
  });
  // ---------- 🐔 小肥雞（11/27 開）：菜園旁邊的雞舍 ----------
  const henInfo = (owner) => {
    const h = homes[owner];
    const now = Date.now();
    const today = dayKey();
    return {
      ok: true,
      open: isOpen({ from: HEN_FROM }),
      mine: owner === player.vid,
      max: HEN_MAX,
      price: h?.hens?.length ? HEN_PRICE : COOP_PRICE,
      hens: (h?.hens ?? []).map((x) => (henMigrate(x, now), { c: x.c, nm: x.nm ?? '', fed: x.fed ?? 0, fat: fatOf(x.fed), next: fatNext(x.fed), eggs: eggsOf(x, now), eggIn: eggIn(x, now), mo: morningPending(x, now), wait: feedWait(x, now), fn: x.fd === today ? (x.fn ?? 0) : 0 })),
    };
  };
  socket.on('henInfo', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false });
    const owner = ownerOf(data.hid);
    if (!homes[owner]?.tent) return ack?.({ ok: false, reason: 'noTent' });
    ack?.(henInfo(owner));
  });
  socket.on('henBuy', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    if (!isOpen({ from: HEN_FROM })) return ack?.({ ok: false, reason: 'later' });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    h.hens ??= [];
    if (h.hens.length >= HEN_MAX) return ack?.({ ok: false, reason: 'max' });
    const c = HEN_COLORS.some((x) => x.id === data.c) ? data.c : 0;
    const price = h.hens.length ? HEN_PRICE : COOP_PRICE;
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= price;
    h.hens.push({ c, nm: '', fed: 0, eg: [], v: 3 });
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    bump('buys');
    console.log(`[小肥雞] ${player.name} 養了第 ${h.hens.length} 隻`);
    ack?.(henInfo(player.vid));
  });
  socket.on('henName', (data = {}, ack) => {
    const hen = homes[player?.vid]?.hens?.[Math.floor(num(data.i, 0, HEN_MAX - 1, 0))];
    if (!hen) return ack?.({ ok: false });
    hen.nm = String(data.nm ?? '').replace(/[<>&"']/g, '').trim().slice(0, 8);
    saveJson('homes.json', homes);
    ack?.(henInfo(player.vid));
  });
  // 🍞 餵蔬菜或果實：每隻一天 3 次，越餵越圓
  socket.on('henFeed', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const hen = homes[player.vid]?.hens?.[Math.floor(num(data.i, 0, HEN_MAX - 1, 0))];
    const id = String(data.id ?? '');
    if (!hen || !canFeed(materialOf(id))) return ack?.({ ok: false });
    if (!(wal.bk?.[id] > 0)) return ack?.({ ok: false, reason: 'none' });
    const today = dayKey();
    if (hen.fd !== today) {
      hen.fd = today;
      hen.fn = 0;
    }
    if (hen.fn >= FEED_PER_DAY) return ack?.({ ok: false, reason: 'full' });
    // 作者 11/22：同一隻隔 1 小時才能再餵；餵一次 1 小時後下一顆蛋（沒餵不下蛋）
    const now = Date.now();
    henMigrate(hen, now);
    const wait = feedWait(hen, now);
    if (wait > 0) return ack?.({ ok: false, reason: 'wait', wait });
    const before = fatOf(hen.fed);
    hen.fn++;
    hen.fed = (hen.fed ?? 0) + 1;
    hen.lf = now;
    layOnFeed(hen, now);
    if (hen.fn === 1) layMorning(hen, today); // 🌅 12/6：今天第一次餵 → 明天早上 6 點下早安蛋
    wal.bk[id]--;
    if (!wal.bk[id]) delete wal.bk[id];
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    chal('henfeed'); // 📒
    henTally();
    ack?.({ ...henInfo(player.vid), basket: wal.bk, up: fatOf(hen.fed) > before ? fatOf(hen.fed) : 0 });
  });
  // 🌾 作者 11/30「一個按鍵餵小雞」：現在能吃的每一隻都餵一次（用採集籃裡最多的蔬菜、果實）
  socket.on('henFeedAll', (data, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const hens = homes[player.vid]?.hens ?? [];
    const today = dayKey();
    const now = Date.now();
    let fed = 0;
    let up = 0;
    for (const hen of hens) {
      if (hen.fd !== today) [hen.fd, hen.fn] = [today, 0];
      if (hen.fn >= FEED_PER_DAY) continue;
      henMigrate(hen, now);
      if (feedWait(hen, now) > 0) continue;
      const id = Object.keys(wal.bk ?? {})
        .filter((k) => wal.bk[k] > 0 && canFeed(materialOf(k)))
        .sort((a, b) => wal.bk[b] - wal.bk[a])[0];
      if (!id) break;
      const before = fatOf(hen.fed);
      hen.fn++;
      hen.fed = (hen.fed ?? 0) + 1;
      hen.lf = now;
      layOnFeed(hen, now);
      if (hen.fn === 1) layMorning(hen, today); // 🌅 12/6：今天第一次餵 → 明天早上 6 點下早安蛋
      wal.bk[id]--;
      if (!wal.bk[id]) delete wal.bk[id];
      fed++;
      if (fatOf(hen.fed) > before) up = Math.max(up, fatOf(hen.fed));
      chal('henfeed'); // 📒
      henTally();
    }
    if (!fed) return ack?.({ ok: false, reason: Object.keys(wal.bk ?? {}).some((k) => wal.bk[k] > 0 && canFeed(materialOf(k))) ? 'none' : 'noFood' });
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    ack?.({ ...henInfo(player.vid), basket: wal.bk, fed, up });
  });
  // 🥚 撿蛋：全部的雞一起撿；1% 是金蛋
  socket.on('henEggs', (data, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    const hens = homes[player.vid]?.hens ?? [];
    const now = Date.now();
    let egg = 0;
    let gold = 0;
    for (const x of hens) {
      henMigrate(x, now);
      const n = eggsOf(x, now);
      if (!n) continue;
      for (let k = 0; k < n; k++) Math.random() < GOLD_EGG ? gold++ : egg++;
      x.eg = x.eg.filter((t) => t > now); // 還沒下的留著
    }
    if (!egg && !gold) return ack?.({ ok: false, reason: 'none' });
    wal.bk ??= {};
    if (egg) wal.bk.egg = (wal.bk.egg ?? 0) + egg;
    if (gold) wal.bk.gold_egg = (wal.bk.gold_egg ?? 0) + gold;
    wal.cnt ??= {};
    wal.cnt.eggs = (wal.cnt.eggs ?? 0) + egg + gold;
    saveJson('players.json', players);
    titles.check(socket, wal); // 🏅 撿蛋高手
    saveJson('homes.json', homes);
    bump('eggs');
    chal('egg', egg + gold); // 📒 撿雞蛋（每日 1 次就算、每週算顆數）
    if (gold) console.log(`[小肥雞] ${player.name} 撿到金蛋 ×${gold}`);
    ack?.({ ...henInfo(player.vid), got: { egg, gold }, basket: wal.bk });
  });
  // 拜訪別人的帳篷：按讚（再按一次收回）
  // 🏁 12/13 終點地墊：走到了，跟同一間帳篷裡的人說一聲（10 秒內只算一次）
  let goalAt = 0;
  socket.on('goalReach', () => {
    if (!player || roomId !== 'home' || !rkey || Date.now() - goalAt < 10000) return;
    goalAt = Date.now();
    socket.to(rkey).emit('goalReach', { id: socket.id, name: player.name });
  });
  socket.on('homeLike', (data, ack) => {
    if (!player?.vid || roomId !== 'home' || !homeOwner || homeOwner === player.vid) return ack?.({ ok: false });
    const h = homes[homeOwner];
    if (!h?.tent) return ack?.({ ok: false });
    const me = homeId(player.vid);
    h.likes ??= [];
    const i = h.likes.indexOf(me);
    if (i >= 0) h.likes.splice(i, 1);
    else if (h.likes.length < 5000) {
      h.likes.push(me);
      awayLog(homeOwner, 'like', player.vid); // 🏕️ 你不在的時候⋯
    }
    saveJson('homes.json', homes);
    io.to(rkey).emit('homeUpdate', { owner: homeId(homeOwner), home: publicHome(h) });
    ack?.({ ok: true, liked: i < 0, likes: h.likes.length });
  });
  // 帳篷留言本
  let lastHomeNote = 0;
  /**
   * 🐮 12/7 作者「單日拜訪超過 10 座不同玩家的帳篷且都留言，社牛相關」：今天在幾個不同玩家的帳篷（留言本、門口郵筒）留過言
   *   一天滿 10 個 → 社牛天數 +1（wal.cnt.social）；自己的帳篷不算；推上去之後才開始算
   */
  /**
   * 🏅 12/7 稱號用的計數：wal.cnt[k] +n；cap＝這個計數一天最多算幾次（防洗：留言、添柴⋯）
   */
  const tcount = (k, n = 1, cap = 0) => {
    if (!wal || !n) return;
    wal.cnt ??= {};
    if (cap) {
      const d = dayKey();
      if (wal.tcd?.d !== d) wal.tcd = { d };
      const left = cap - (wal.tcd[k] ?? 0);
      if (left <= 0) return;
      n = Math.min(n, left);
      wal.tcd[k] = (wal.tcd[k] ?? 0) + n;
    }
    wal.cnt[k] = (wal.cnt[k] ?? 0) + n;
    saveJson('players.json', players);
    titles.check(socket, wal);
  };
  const socialNote = (owner) => {
    if (!wal || !owner || owner === player?.vid) return;
    const d = dayKey();
    if (wal.sn?.d !== d) wal.sn = { d, o: [] };
    if (wal.sn.o.includes(owner)) return;
    wal.sn.o.push(owner);
    if (wal.sn.o.length === SOCIAL_N) {
      (wal.cnt ??= {}).social = (wal.cnt.social ?? 0) + 1;
      titles.check(socket, wal);
    }
    saveJson('players.json', players);
  };
  socket.on('homeNote', (data = {}, ack) => {
    if (!player || roomId !== 'home' || !homeOwner) return ack?.({ ok: false });
    const h = homes[homeOwner];
    if (!h?.tent) return ack?.({ ok: false });
    if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    if (!text) return ack?.({ ok: false, reason: 'empty' });
    const now = Date.now();
    if (now - lastHomeNote < 15000) return ack?.({ ok: false, reason: 'tooFast' });
    lastHomeNote = now;
    h.notes ??= [];
    h.notes.push({ n: player.name, v: player.vid ? homeId(player.vid) : '', t: text, at: now });
    awayLog(homeOwner, 'note', player.vid, text, null, now); // 🏕️ 你不在的時候⋯
    socialNote(homeOwner); // 🐮 12/7 社牛稱號
    h.notes = h.notes.slice(-30);
    saveJson('homes.json', homes);
    io.to(rkey).emit('homeUpdate', { owner: homeId(homeOwner), home: publicHome(h) });
    if (homeOwner !== player.vid) chal('note', 1, { who: homeOwner }); // 📒 去朋友帳篷留言
    ack?.({ ok: true });
  });
  // 🗑️ 主人刪掉自己帳篷留言本的一則（作者 11/16：有人在作者的留言本亂寫）
  // ⚠️ 玩家看完警告（按了「我知道了」）
  socket.on('warnSeen', (_d, ack) => {
    const w = player?.vid && players[player.vid];
    if (w?.warnPending) {
      delete w.warnPending;
      saveJson('players.json', players);
    }
    ack?.({ ok: true });
  });

  // 📬 我的信箱
  socket.on('inboxInfo', (_d, ack) => ack?.(player?.vid ? away.open(player.vid) : { ok: false }));
  // ↩️ 12/27 主人回覆自己留言本的一則（玩家建議）：{ at, text }；空字＝拿掉。一則留言一個回覆，不送松果
  let lastNoteRe = 0;
  socket.on('homeNoteRe', (data = {}, ack) => {
    const h = player?.vid && homes[player.vid];
    const note = h?.notes?.find((x) => x.at === Number(data.at));
    if (!note) return ack?.({ ok: false });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    const now = Date.now();
    if (text) {
      if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
      if (now - lastNoteRe < 2000) return ack?.({ ok: false, reason: 'tooFast' });
      lastNoteRe = now;
      note.re = { t: text, at: now };
    } else if (note.re) delete note.re;
    else return ack?.({ ok: false });
    away.noteRe(player.vid, note.v && vidOfHidAny(note.v), note.at, text, !note.rn);
    if (text) note.rn = 1; // 通知過了：再改字不會一直跳
    saveJson('homes.json', homes);
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true });
  });

  socket.on('homeNoteDel', (data = {}, ack) => {
    const h = player?.vid && homes[player.vid];
    if (!h?.notes) return ack?.({ ok: false });
    const at = Number(data.at);
    const gone = h.notes.find((x) => x.at === at);
    if (!gone) return ack?.({ ok: false });
    h.notes = h.notes.filter((x) => x !== gone);
    away.push(player.vid);
    saveJson('homes.json', homes);
    io.to(`home:${player.vid}`).emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true });
  });

  // ---------- 🚙 門口擺設的功能（帳篷營地） ----------
  /** 某頂帳篷的門口擺設資訊：主人、擺了什麼、野餐桌上的料理、我今天拿過了沒 */
  socket.on('yardInfo', (data = {}, ack) => {
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    if (!h?.tent) return ack?.({ ok: false });
    const pic = h.picnic?.d && h.picnic.n > 0 ? { dish: h.picnic.d, n: h.picnic.n, took: h.picnic.took?.[player?.vid] === dayKey() } : null;
    ack?.({ ok: true, mine: owner === player?.vid, name: h.name ?? '', yard: normYard(h.yard)?.on ?? null, sm: h.yard?.sm ?? [], picnic: pic });
  });
  // 🦁 門口的舞獅：誰都能敲鼓，同一區的人都看得到（每一隻 5 秒敲一次）
  socket.on('lionDrum', (data = {}, ack) => {
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    if (!player || roomId !== 'campground' || !rkey || !h?.plot || !hasYard(h, 'cny_lion')) return ack?.({ ok: false });
    if (Date.now() - (lionAt.get(owner) ?? 0) < 5000) return ack?.({ ok: false, reason: 'busy' });
    lionAt.set(owner, Date.now());
    io.to(rkey).emit('towerFx', { hid: homeId(owner), g: 'lion' });
    tcount('lion', 1, 10); // 🥁 稱號
    ack?.({ ok: true });
  });
  // 🚐🚃 12/29 露營車開小餐車、拖車屋露台亮燈：誰都能打開，10 分鐘後自己收；主人可以先收。同一區都看得到
  socket.on('vanOpen', (data = {}, ack) => {
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    const yd = h && normYard(h.yard)?.on;
    if (!player || roomId !== 'campground' || !rkey || !h?.plot || !['camper', 'airstream'].includes(yd)) return ack?.({ ok: false });
    const on = data.on !== false;
    const now = Date.now();
    if (!on && owner !== player.vid) return ack?.({ ok: false, reason: 'owner' });
    if (now - lastVan < 1500) return ack?.({ ok: false, reason: 'busy' });
    lastVan = now;
    const until = on ? now + VAN_MS : 0;
    on ? vanOn.set(owner, until) : vanOn.delete(owner);
    const key0 = rkey;
    const tell = (v) => io.to(key0).emit('towerFx', { hid: homeId(owner), g: 'van', on: v });
    tell(on);
    if (on)
      setTimeout(() => {
        if (vanOn.get(owner) !== until) return; // 又被打開過（時間重算）、或已經收了
        vanOn.delete(owner);
        tell(false);
      }, VAN_MS).unref?.();
    ack?.({ ok: true });
  });
  // 🎁 2027/4 門口的驚喜箱：誰都能打開，隨機一種，同一區的人都看得到（每一個 5 秒開一次；不送松果）
  socket.on('prankBox', (data = {}, ack) => {
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    if (!player || roomId !== 'campground' || !rkey || !h?.plot || !hasYard(h, 'prank_box')) return ack?.({ ok: false });
    if (Date.now() - (prankAt.get(owner) ?? 0) < 5000) return ack?.({ ok: false, reason: 'busy' });
    prankAt.set(owner, Date.now());
    io.to(rkey).emit('towerFx', { hid: homeId(owner), g: 'prank', k: Math.floor(Math.random() * 3), by: socket.id });
    ack?.({ ok: true });
  });
  // 📮 小郵筒：別人可以在郵筒留一句話；主人按 E 打開 📬 我的信箱（12/27 合併）
  socket.on('yardNote', (data = {}, ack) => {
    if (!player || roomId !== 'campground') return ack?.({ ok: false });
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    if (!h?.tent || !hasYard(h, 'mailbox') || owner === player.vid) return ack?.({ ok: false });
    if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    if (!text) return ack?.({ ok: false, reason: 'empty' });
    const now = Date.now();
    if (now - lastHomeNote < 15000) return ack?.({ ok: false, reason: 'tooFast' });
    lastHomeNote = now;
    h.notes ??= [];
    h.notes.push({ n: player.name, v: player.vid ? homeId(player.vid) : '', t: text, at: now });
    awayLog(owner, 'note', player.vid, text, null, now); // 🏕️ 你不在的時候⋯（門口郵筒）
    socialNote(owner); // 🐮 12/7 社牛稱號
    h.notes = h.notes.slice(-30);
    saveJson('homes.json', homes);
    ack?.({ ok: true });
  });
  // 🧺 野餐桌：主人把料理放上桌（同一種最多 5 份），路過的人每天能拿一份
  //    🧊 帳篷裡的小冰箱也一樣（where: 'fridge'）：主人放料理進去，來玩的客人每天能拿一份
  const hasFridge = (h) => (h?.items ?? []).some((it) => it.i === 'fridge');
  socket.on('picnicPut', (data = {}, ack) => {
    const h = homes[player?.vid];
    const d = DISH_BY_ID[String(data.id ?? '')];
    const key = data.where === 'fridge' ? 'fridge' : 'picnic';
    const okSpot = key === 'fridge' ? hasFridge(h) : hasYard(h, 'picnic');
    if (!h?.tent || !okSpot || !d || !(wal?.dish?.[d.id] > 0)) return ack?.({ ok: false });
    const box = (h[key] ??= { d: null, n: 0, took: {} });
    if (box.n > 0 && box.d !== d.id) return ack?.({ ok: false, reason: 'other' });
    if (box.n >= 5) return ack?.({ ok: false, reason: 'full' });
    wal.dish[d.id]--;
    if (!wal.dish[d.id]) delete wal.dish[d.id];
    box.d = d.id;
    box.n++;
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ok: true, n: box.n, ...dishView() });
  });
  /** 主人把冰箱裡的料理拿回來 */
  socket.on('fridgeBack', (data, ack) => {
    const h = homes[player?.vid];
    const box = h?.fridge;
    if (!box?.d || !(box.n > 0) || !wal) return ack?.({ ok: false });
    wal.dish ??= {};
    wal.dish[box.d] = (wal.dish[box.d] ?? 0) + box.n;
    h.fridge = { d: null, n: 0, took: box.took ?? {} };
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ok: true, ...dishView() });
  });
  /** 冰箱裡現在有什麼（在誰的帳篷裡就看誰的） */
  socket.on('fridgeInfo', (data, ack) => {
    const owner = roomId === 'home' ? homeOwner : null;
    const h = owner && homes[owner];
    const box = h?.fridge;
    ack?.({ ok: !!h, mine: owner === player?.vid, fridge: box?.d && box.n > 0 ? { dish: box.d, n: box.n, took: box.took?.[player?.vid] === dayKey() } : null });
  });
  socket.on('picnicTake', (data = {}, ack) => {
    const fridge = data.where === 'fridge';
    if (!wal || !player || roomId !== (fridge ? 'home' : 'campground')) return ack?.({ ok: false });
    const owner = fridge ? homeOwner : vidOfHid(String(data.hid ?? ''));
    const h = owner && homes[owner];
    const box = h?.[fridge ? 'fridge' : 'picnic'];
    if (!box?.d || !(box.n > 0) || owner === player.vid) return ack?.({ ok: false, reason: 'none' });
    box.took ??= {};
    const d0 = dayKey();
    if (box.took[player.vid] === d0) return ack?.({ ok: false, reason: 'took' });
    for (const [k, v] of Object.entries(box.took)) if (v !== d0) delete box.took[k]; // 舊的日子清掉
    box.took[player.vid] = d0;
    box.n--;
    const dish = box.d;
    if (!box.n) box.d = null;
    wal.dish ??= {};
    wal.dish[dish] = (wal.dish[dish] ?? 0) + 1;
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    ack?.({ ok: true, dish, ...dishView() });
  });
  // 🔭 12/29 燈塔望遠鏡找星座：找到哪幾個（只記在帳號上，不送松果）
  socket.on('starInfo', (data, ack) => ack?.({ ok: !!wal, mask: wal?.sky ?? 0 }));
  socket.on('starFind', (data = {}) => {
    const i = Number(data?.i);
    if (!wal || !player || roomId !== 'home' || homes[homeOwner]?.shape !== 'lighthouse' || !Number.isInteger(i) || i < 0 || i >= SKY_N || (wal.sky ?? 0) & (1 << i)) return;
    wal.sky = (wal.sky ?? 0) | (1 << i);
    saveJson('players.json', players);
    titleCheckVid(player.vid);
  });
  // 🔭 星空望遠鏡：晚上可以看星星；營火時間（流星雨）看到流星，每場送一次松果
  socket.on('telescope', (data, ack) => {
    if (!wal || roomId !== 'home') return ack?.({ ok: false });
    const owner = homeOwner;
    if (!(homes[owner]?.items ?? []).some((it) => it.i === 'telescope')) return ack?.({ ok: false });
    const ev = eventInfo();
    if (!ev.active && !isNight()) return ack?.({ ok: false, reason: 'day' });
    if (!ev.active) return ack?.({ ok: true, meteor: false });
    const key = `${dayKey()}-${ev.slot}`;
    if (wal.scope === key) return ack?.({ ok: true, meteor: true, got: 0 });
    wal.scope = key;
    award(3, 'telescope', true);
    ack?.({ ok: true, meteor: true, got: 3 });
  });

  socket.on('homeLayout', (data, ack) => homeLays.handle(socket, { player, roomId, homeOwner, wal, rkey }, data, ack)); // 💾 12/7 帳篷配置存檔 → handlers/homeLayouts.js
  socket.on('homeOpen', (data = {}, ack) => {
    const h = homes[player?.vid];
    if (!h?.tent) return ack?.({ ok: false });
    h.open = !!data.open;
    saveJson('homes.json', homes);
    ack?.({ ok: true, open: h.open });
  });

  // ---------- 帳號（選填）：註冊、登入 ----------
  let authTries = [];
  const authLimited = () => {
    const now = Date.now();
    authTries = authTries.filter((t0) => now - t0 < 60000);
    authTries.push(now);
    return authTries.length > 6;
  };
  socket.on('register', (data = {}, ack) => {
    if (!player?.vid) return ack?.({ ok: false, reason: 'noVid' });
    if (authLimited()) return ack?.({ ok: false, reason: 'tooFast' });
    const user = String(data.user ?? '').trim();
    const bad = validateCredentials(user, data.pass);
    if (bad) return ack?.({ ok: false, reason: bad });
    const lower = user.toLowerCase();
    if (accounts[lower]) return ack?.({ ok: false, reason: 'taken' });
    if (Object.values(accounts).some((a) => a.vid === player.vid)) return ack?.({ ok: false, reason: 'already' });
    const { salt, hash } = hashPassword(data.pass);
    accounts[lower] = { u: user, salt, hash, vid: player.vid, at: Date.now() };
    saveJson('accounts.json', accounts);
    console.log(`[帳號] 新帳號：${user}（暱稱 ${player.name}・${homeId(player.vid)}）`); // 作者 12/30：連暱稱一起記
    ack?.({ ok: true, user });
  });
  // 🎭 作者換成分身：只有作者問得到；第一次問就幫他準備一個（人還沒來過，進去跟新玩家一樣）
  socket.on('altGo', (_, ack) => {
    if (!wal || !isAuthorW(wal, player?.vid)) return ack?.({ ok: false });
    const alts = (campMeta.alts ??= {});
    if (!alts[player.vid]) {
      alts[player.vid] = `alt${crypto.randomBytes(9).toString('hex')}`;
      altSet.add(alts[player.vid]);
      saveCamp();
    }
    ack?.({ ok: true, vid: alts[player.vid] });
  });
  socket.on('login', (data = {}, ack) => {
    if (authLimited()) return ack?.({ ok: false, reason: 'tooFast' });
    const lower = String(data.user ?? '').trim().toLowerCase();
    const rec = accounts[lower];
    const lock = loginFails.get(lower);
    if (lock && lock.until > Date.now()) return ack?.({ ok: false, reason: 'locked' });
    if (!rec || !checkPassword(String(data.pass ?? ''), rec)) {
      const f = loginFails.get(lower) ?? { n: 0, until: 0 };
      f.n++;
      if (f.n >= 8) {
        f.until = Date.now() + 10 * 60000; // 連續錯 8 次，鎖 10 分鐘
        f.n = 0;
      }
      loginFails.set(lower, f);
      return ack?.({ ok: false, reason: 'wrong' });
    }
    loginFails.delete(lower);
    moveStays(socket.data.vid, rec.vid); // 🔑 點連結變成新角色、再登入帳號：計時跟著過去
    ack?.({ ok: true, user: rec.u, vid: rec.vid });
  });

  // 心願大樹：花松果買一個裝飾掛上去（樹滿了就換掉最舊的那個）
  let lastHang = 0;
  socket.on('hang', (data = {}, ack) => {
    if (!player || roomId !== 'forest_main') return ack?.({ ok: false, reason: 'room' });
    if (!wal) return ack?.({ ok: false, reason: 'noWallet' });
    const o = String(data.o ?? '');
    const price = ORNAMENT_PRICE[o];
    if (!price) return ack?.({ ok: false, reason: 'unknown' });
    if (EVENT_ONLY.has(o) && !eventInfo().active) return ack?.({ ok: false, reason: 'eventOnly' });
    const now = Date.now();
    if (now - lastHang < 1500) return ack?.({ ok: false, reason: 'tooFast' });
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    lastHang = now;
    wal.pc -= price;
    saveJson('players.json', players);
    const used = new Set(tree.map((x) => x.slot));
    let slot = -1;
    // 空位隨機挑一個，讓裝飾平均分布在整棵樹上
    const free = [];
    for (let i = 0; i < TREE_SLOTS; i++) if (!used.has(i)) free.push(i);
    if (free.length) slot = free[Math.floor(Math.random() * free.length)];
    else slot = tree.shift().slot;
    const item = { o, n: player.name, v: player.vid, at: now, slot };
    tree.push(item);
    saveJson('tree.json', tree);
    bump('hangs');
    emitAllChannels('forest_main', 'ornament', { item, by: socket.id });
    pushNews('hang');
    socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'hang' });
    ack?.({ ok: true, pc: wal.pc, item });
  });

  // 營火告示牌留言：大家都看得到（每 20 秒最多一則、最多 60 字）
  let lastNote = 0;
  socket.on('note', (data = {}) => {
    if (!player || roomId !== 'forest_main') return;
    const mu = banOf(player.vid, 'mute');
    if (mu) return socket.emit('muted', { until: mu.until || 0 });
    const now = Date.now();
    if (now - lastNote < 20000) return;
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    if (!text) return;
    lastNote = now;
    const color = Math.max(0, Math.min(3, data.color | 0));
    shared.notes.push({ name: player.name, hid: player.vid ? homeId(player.vid) : '', text, at: now, color, ch: chan.ch });
    shared.notes = shared.notes.slice(-ARCHIVE_MAX);
    saveJson('notes.json', shared.notes);
    bump('notes');
    emitAllChannels('forest_main', 'notes', { notes: liveNotes(recent(shared.notes, MAX_NOTES)), by: socket.id, name: player.name });
    tcount('msg', 1, 3); // 📝 12/7 營地留言家（告示牌、繪馬一起算；一天最多算 3 則，不鼓勵洗版）
  });

  // 📣 即時動態：釣魚、添柴、疊石、繪馬、掛裝飾，所有分流、所有地點都看得到
  // 同一個人同一種動作 1 分鐘內只播一次（釣魚除外），免得洗版
  const newsAt = {};
  const pushNews = (kind, extra = {}) => {
    if (!player) return;
    const now = Date.now();
    if (kind !== 'fish' && now - (newsAt[kind] ?? 0) < 60000) return;
    newsAt[kind] = now;
    const item = { kind, name: player.name, ch: chan.ch, at: now, ...extra };
    shared.lakeNews.push(item);
    shared.lakeNews = shared.lakeNews.slice(-8);
    io.emit('lakeNews', item);
  };

  // ---------- 🧧 撒松果（搶紅包，作者 12/1） ----------
  const rpRoomOk = () => !!rkey && rkey.endsWith(':forest_main'); // 作者 12/1：在營火廣場的心願大樹下撒
  const rpOthers = () => Math.max(0, (io.sockets.adapter.rooms.get(rkey)?.size ?? 1) - 1);
  const rpGotToday = (w) => (w?.rpGot?.d === dayKey() ? w.rpGot.n : 0);
  const rpDoneToday = (w) => (w?.rp?.d === dayKey() ? w.rp.dn ?? 1 : 0); // 今天撒了幾次（舊資料沒有 dn＝1 次）
  const rpSumToday = (w) => (w?.rp?.d === dayKey() ? w.rp.ds ?? 0 : 0); // 🧧 12/16 今天撒了幾顆（每天最多 RP.dayMax）
  const rpLeftToday = (w) => Math.max(0, RP.dayMax - rpSumToday(w));
  socket.on('rpInfo', (_d, ack) => {
    if (!wal) return ack?.({ ok: false });
    ack?.({ ok: true, open: open1204(), room: rpRoomOk(), others: rpRoomOk() ? rpOthers() : 0, chan: chan ? rpChanSockets(chan.ch).length - 1 : 0, used: rpLeftToday(wal) < RP.min, today: rpDoneToday(wal) > 0, left: rpLeftToday(wal), tot: wal.rp?.tot ?? 0, age: walletAge(wal), acc: hasAccount(), pc: wal.pc, busy: rpPacks.has(rkey), got: rpGotToday(wal), until: wal.rp?.until ?? 0, ...(open1211() ? { ty: wal.rp?.ty ?? 0, wk: rpTx.week() } : {}) });
  });
  socket.on('rpStart', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 作者 12/1：跟 12/4 新功能一起開
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    if (!rpRoomOk()) return ack?.({ ok: false, reason: 'room' });
    if (!hasAccount()) return ack?.({ ok: false, reason: 'account' });
    if (walletAge(wal) < RP.ageMin) return ack?.({ ok: false, reason: 'age' });
    if (rpLeftToday(wal) < RP.min) return ack?.({ ok: false, reason: 'used' }); // 作者 12/16：每天最多撒 900 顆（不限次數）
    if (rpPacks.has(rkey)) return ack?.({ ok: false, reason: 'busy' });
    if (rpOthers() < RP.needOthers) return ack?.({ ok: false, reason: 'few' });
    const n = Math.floor(Number(data.n));
    if (!Number.isFinite(n) || n < RP.min || n > RP.max) return ack?.({ ok: false, reason: 'num' });
    if (n > rpLeftToday(wal)) return ack?.({ ok: false, reason: 'over', left: rpLeftToday(wal) });
    if (wal.pc < n) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    const now = Date.now();
    wal.pc -= n;
    wal.rpHold = (wal.rpHold ?? 0) + n; // 🧧 12/22 還沒發出去的：伺服器重開的話，開機時退還（見下面 players 讀進來那裡）
    const showAt = now + RP.gatherMs; // 1 分鐘集合
    const start = showAt + RP.showMs + RP.countdownMs;
    const end = start + RP.grabMs;
    wal.rp = { d: dayKey(), dn: rpDoneToday(wal) + 1, ds: rpSumToday(wal) + n, tot: (wal.rp?.tot ?? 0) + n, until: end + RP.crownMs };
    socket.emit('wallet', { pc: wal.pc, delta: -n, reason: 'redpack' });
    const room = rkey;
    const pack = { id: `${now.toString(36)}${socket.id.slice(0, 4)}`, by: socket.id, vid: player.vid, name: player.name, n, ch: chan.ch, room, showAt, start, end, taps: new Map(), tt: open1211() ? rpTitle(wal.rp.tot)?.k : undefined }; // tt：🧧 12/7 稱號（12/11 開）
    rpPacks.set(room, pack);
    // 🎉 作者 12/2「大家搶要有動作、有特效，金主有優越感」：搶的時候每 0.35 秒告訴大家「誰按了幾下」，畫面上那些人會跳、金松果飛過去
    pack.burst = new Map();
    setTimeout(() => {
      const iv = setInterval(() => {
        if (pack.burst.size) io.to(room).emit('rpGrab', { id: pack.id, by: pack.by, b: [...pack.burst.entries()] });
        pack.burst.clear();
        if (Date.now() > pack.end + 300) clearInterval(iv);
      }, 350);
    }, Math.max(0, start - now));
    // 📢 全分流公告：「○○ 要在營火區撒 N 顆松果，請 1 分鐘內抵達」＋倒數
    for (const s2 of rpChanSockets(chan.ch)) s2.emit('rp', rpCallMsg(pack));
    // 1 分鐘到：在營火廣場的人開始看特效 → 倒數 → 搶
    setTimeout(() => {
      for (const sid of io.sockets.adapter.rooms.get(room) ?? []) {
        const s2 = io.sockets.sockets.get(sid);
        if (s2) s2.emit('rp', rpStartMsg(pack, s2));
      }
      // 其他地方的人：公告收起來
      for (const s2 of rpChanSockets(pack.ch)) if (!s2.rooms.has(room)) s2.emit('rp', { phase: 'gone', id: pack.id });
    }, RP.gatherMs);
    io.to(room).emit('rpLook', { id: socket.id, until: wal.rp.until, day: 1 });
    titles.check(socket, wal); // 🏅 撒到門檻：新稱號
    if (wal.rp.tot >= RP.permAt) grantOutfit(player.vid, RP_OUTFIT, 'redpack');
    bump('rp');
    saveJson('players.json', players);
    console.log(`[撒松果] ${player.name} ${n} 顆`);
    const byName = player.name;
    setTimeout(() => {
      rpPacks.delete(room);
      if (players[pack.vid] && !((players[pack.vid].rpHold = (players[pack.vid].rpHold ?? 0) - n) > 0)) delete players[pack.vid].rpHold;
      const today = dayKey();
      const list = [...pack.taps.entries()].map(([sid, r]) => ({ k: sid, taps: r.n, vid: r.vid, name: r.name }));
      const got = splitPack(n, list);
      const res = [];
      for (const x of list) {
        const g = got.get(x.k) ?? 0;
        const w2 = players[x.vid];
        if (g && w2) {
          earnLog('redpackGot', g, x.vid); // 🌰 12/18 搶到別人撒的（只是換手，不是新發的）
          w2.pc += g;
          w2.rpGot = { d: today, n: rpGotToday(w2) + g };
          for (const s2 of socketsOf(x.vid)) s2.emit('wallet', { pc: w2.pc, delta: g, reason: 'redpackGot' });
        }
        res.push({ name: x.name, got: g, taps: x.taps, me: x.k });
      }
      res.sort((a, b) => b.got - a.got || b.taps - a.taps);
      const given = res.reduce((a, x) => a + x.got, 0);
      const who = res.filter((x) => x.got > 0).length;
      // 12/5 施工區 1：沒有人按 → 全部退回給撒的人
      let refund = 0;
      const wb = players[pack.vid];
      if (!given && wb) {
        refund = n;
        wb.pc += n;
        if (wb.rp?.d === dayKey()) wb.rp.ds = Math.max(0, (wb.rp.ds ?? n) - n); // 🧧 12/16 退回的不算進今天的 900
        for (const s2 of socketsOf(pack.vid)) s2.emit('wallet', { pc: wb.pc, delta: n, reason: 'redpackBack' });
      }
      rpTx.done(pack, list.filter((x) => (got.get(x.k) ?? 0) > 0).map((x) => x.vid)); // 💌 12/7 搶到的人 3 分鐘內可以按謝謝
      io.to(room).emit('rp', { phase: 'end', id: pack.id, by: pack.by, name: byName, n, given, who, refund, tt: pack.tt, list: res.slice(0, 8).map(({ name, got: g, me }) => ({ name, got: g, me })), mine: Object.fromEntries(res.map((x) => [x.me, x.got])) });
      totals.rpLog = [...(totals.rpLog ?? []), { at: Date.now(), by: pack.vid, name: byName, n, given, got: res.filter((x) => x.got).map((x) => [x.name, x.got]) }].slice(-200);
      saveJson('totals.json', totals);
      saveJson('players.json', players);
      if (who) pushNews('rp', { n, who });
    }, RP.gatherMs + RP.showMs + RP.countdownMs + RP.grabMs + 400);
    ack?.({ ok: true, pc: wal.pc, until: wal.rp.until, tot: wal.rp.tot });
  });
  socket.on('rpThank', (data, ack) => (open1211() ? rpTx.thank(socket, player, data, ack) : ack?.({ ok: false })));
  socket.on('titleInfo', (_d, ack) => titles.info(socket, wal, ack)); // 🏅 12/7 稱號櫃
  // 🪤 12/11 水底籠子（handlers/aquaCage.js）：站在碼頭上靠近放籠點才能放、收
  // ♻️ 12/18 作者：家具回收（收在背包、沒擺出來的才能回收；拿回原價 1 成，月票、任務、禮物、手作的不給松果）
  socket.on('furnRecycle', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const h = homes[player.vid];
    const id = String(data.id ?? '');
    const f = CATALOG_BY_ID[id];
    if (!h?.tent || !f || !(h.inv?.[id] > 0)) return ack?.({ ok: false, reason: 'none' });
    const c = hasColors(f) ? Math.floor(num(data.c, 0, ALL_COLORS.length - 1, 0)) : 0;
    const n = Math.floor(num(data.n, 1, 99, 1));
    if (available(h, id, c) < n) return ack?.({ ok: false, reason: 'placed' });
    h.inv[id] -= n;
    if (h.inv[id] <= 0) delete h.inv[id];
    const ck = `${id}~${c}`;
    if (c && h.cinv?.[ck]) {
      h.cinv[ck] -= n;
      if (h.cinv[ck] <= 0) delete h.cinv[ck];
    }
    const gain = recycleValue(f) * n;
    if (gain) award(gain, 'recycle', true);
    saveJson('homes.json', homes);
    saveJson('players.json', players);
    console.log(`[回收家具] ${player.name} ${f.zh}${c ? `（色 ${c}）` : ''} ×${n} +${gain}`);
    for (const so of socketsOf(player.vid)) so.emit('homeUpdate', { owner: homeId(player.vid), home: publicHome(h) });
    ack?.({ ok: true, gain, n, inv: h.inv, cinv: h.cinv ?? {} });
  });
  // ---------- 🦪 12/25 潮間帶（tidal.js；設計稿 docs/設計_潮間帶_瓜棚.md） ----------
  /** 這次退水我做過什麼：{ id, o（牡蠣幾個）, d（貝幾個）, p（撬過的木樁）, h（挖過的洞）, r（翻過的石頭） } */
  const tideMine = (id) => {
    if (wal.td?.id !== id) {
      if (wal.td?.rz) (wal.bk ??= {}).tl_razor = (wal.bk.tl_razor ?? 0) + wal.td.rz.n; // 🧂 換一次退水了，還沒拉完的竹蟶直接給
      wal.td = { id, o: 0, d: 0, p: [], h: [], r: [] };
    }
    return wal.td;
  };
  /** 🧂 12/23 竹蟶拉到一半就關掉遊戲、斷線：超過 90 秒沒回來 → 下次進湖畔直接給普通的一支（以前要再挖一次才拿得到） */
  const settleRazor = () => {
    const rz = wal?.td?.rz;
    if (!rz || Date.now() - rz.at < 90000) return;
    (wal.bk ??= {}).tl_razor = (wal.bk.tl_razor ?? 0) + rz.n;
    delete wal.td.rz;
    saveJson('players.json', players);
  };
  const tideView = () => {
    const tn = tideNow();
    const me = tn.id && wal ? tideMine(tn.id) : null;
    return { ok: true, tide: tn, tl: wal?.tl ?? {}, gifted: !!wal?.tlGift, mine: me, holes: tn.id ? digHoles(tn.id) : [], cap: TIDE_CAP, tool2: tool2Open() };
  };
  socket.on('tideInfo', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    settleRazor();
    ack?.({ ...tideView(), basket: wal.bk });
  });
  let lastTideFx = 0;
  socket.on('tideFx', (data = {}) => {
    // 😭 撬牡蠣、挖貝失敗：旁邊的人也看到噴淚（只轉給同一個地方的人）
    const now = Date.now();
    if (!player || roomId !== 'lake_dock' || now - lastTideFx < 2000 || data.k !== 'cry') return;
    lastTideFx = now;
    socket.to(rkey).emit('tideFx', { id: socket.id, k: 'cry' });
  });
  socket.on('tideBuy', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const tool = TIDE_TOOL_BY_ID[String(data.id ?? '')];
    if (!tool || !tideOpen() || (tool.from > '2026-12-25' && !tool2Open())) return ack?.({ ok: false, reason: 'soon' });
    wal.tl ??= {};
    if (tool.uses < 0 && wal.tl[tool.id] === -1) return ack?.({ ok: false, reason: 'have' }); // 黃金耙買一次就好
    if (wal.pc < tool.price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= tool.price;
    wal.tl[tool.id] = tool.uses < 0 ? -1 : (wal.tl[tool.id] ?? 0) + tool.uses; // 再買一把：次數加上去
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    bump('buys');
    console.log(`[潮間帶] ${player.name} 買了 ${tool.zh}`);
    ack?.({ ...tideView(), bought: tool.id });
  });
  let lastTide = 0;
  // 🫧 12/18 找泡泡點錯洞：連續次數歸零（那一次沒挖、不扣耐用）
  socket.on('tideMiss', () => wal && (wal.tdBs = 0));
  // 🧂 12/18 撒鹽拉竹蟶的結果：big＝剛好正中間（多一支完整大竹蟶）、ok＝拉到、fail＝鑽走了
  socket.on('tideSalt', (data = {}, ack) => {
    const rz = wal?.td?.rz;
    if (!rz || !player) return ack?.({ ok: false });
    delete wal.td.rz;
    const q = Date.now() - rz.at > 90000 ? 'ok' : data.q === 'big' || data.q === 'fail' ? data.q : 'ok';
    wal.bk ??= {};
    let gain = 0;
    const got = [];
    const give = (id, n) => {
      if (discover(wal, id)) gain += GATHER_FIRST_GAIN[GATHER_BY_ID[id]?.rarity] ?? 2;
      wal.bk[id] = (wal.bk[id] ?? 0) + n;
      got.push({ id, n });
    };
    if (q !== 'fail') give('tl_razor', rz.n);
    if (q === 'big') {
      give('tl_razor_big', 1);
      console.log(`[潮間帶] ${player.name} 撒鹽拉出完整大竹蟶`);
    }
    if (gain) award(gain, 'gather');
    saveJson('players.json', players);
    if (q === 'big') titles.check(socket, wal);
    ack?.({ ok: true, q, got, gain, basket: wal.bk });
  });
  socket.on('tideDo', (data = {}, ack) => {
    if (!wal || !player?.vid || roomId !== 'lake_dock') return ack?.({ ok: false });
    const now = Date.now();
    if (now - lastTide < 900) return ack?.({ ok: false, reason: 'tooFast' });
    lastTide = now;
    let tn = tideNow();
    if (!tn.low) tn = tideNow(new Date(now - 75000)); // 🌊 12/23 小遊戲玩到一半水漲回來：還算剛剛那次（寬限 75 秒）
    if (!tn.low) return ack?.({ ok: false, reason: 'high' });
    const k = data.k === 'oyster' || data.k === 'dig' || data.k === 'rock' ? data.k : null;
    const list = k === 'oyster' ? OYSTER_POSTS : k === 'rock' ? TIDE_ROCKS : k === 'dig' ? digHoles(tn.id) : null;
    const i = Math.floor(num(data.i, 0, 99, -1));
    const at = list?.[i];
    if (!at) return ack?.({ ok: false, reason: 'bad' });
    if (Math.hypot(player.x - at[0], player.z - at[1]) > TIDE_R + 1.5) return ack?.({ ok: false, reason: 'far' });
    const me = tideMine(tn.id);
    const doneList = k === 'oyster' ? me.p : k === 'dig' ? me.h : me.r;
    if (doneList.includes(i)) return ack?.({ ok: false, reason: 'done' });
    if (k === 'oyster' && me.o >= TIDE_CAP.oyster) return ack?.({ ok: false, reason: 'cap' });
    if (k === 'dig' && me.d >= TIDE_CAP.dig) return ack?.({ ok: false, reason: 'cap' });
    // 🎁 新手第一次來潮間帶：熊老闆送一把基本蚵刀＋耙子
    let gift = false;
    wal.tl ??= {};
    if (!wal.tlGift && k !== 'rock') {
      wal.tlGift = 1;
      wal.tl.knife = (wal.tl.knife ?? 0) + TIDE_TOOL_BY_ID.knife.uses;
      wal.tl.rake = (wal.tl.rake ?? 0) + TIDE_TOOL_BY_ID.rake.uses;
      gift = true;
    }
    const tool = k === 'rock' ? null : toolFor(wal.tl, k);
    if (k !== 'rock' && !tool) return ack?.({ ok: false, reason: 'noTool', need: k === 'oyster' ? 'knife' : 'rake' });
    let together = 1;
    for (const p of room?.players.values() ?? []) if (p.id !== socket.id && Math.hypot(p.x - player.x, p.z - player.z) < TIDE_NEAR_R) together++;
    if (k === 'dig' && wal.td?.rz) {
      // 🧂 上一支竹蟶還沒拉完：90 秒內等它；超過就當作拉到普通的（斷線、關掉都不吃虧）
      if (now - wal.td.rz.at < 90000) return ack?.({ ok: false, reason: 'razor' });
      (wal.bk ??= {}).tl_razor = (wal.bk.tl_razor ?? 0) + wal.td.rz.n;
      delete wal.td.rz;
    }
    const crack = k === 'oyster' && data.q === 'crack'; // 🔪 小遊戲太大力：殼碎了 → 只拿到 1 顆普通牡蠣
    const id = crack ? 'tl_oyster' : tidePick(k, together, tool?.luck ?? 0);
    let n = crack ? 1 : tideCount(k);
    if (k === 'oyster') n = Math.min(n, TIDE_CAP.oyster - me.o);
    if (k === 'dig') n = Math.min(n, TIDE_CAP.dig - me.d);
    let broke = null;
    if (tool && wal.tl[tool.id] > 0) {
      wal.tl[tool.id]--;
      if (!wal.tl[tool.id]) (broke = tool.id), delete wal.tl[tool.id];
    }
    doneList.push(i);
    if (k === 'oyster') me.o += n;
    if (k === 'dig') me.d += n;
    if (k === 'dig' && data.b) {
      // 🫧 12/18 找泡泡：一次就點對冒泡的洞 → 連續次數 +1（點錯會另外送 tideMiss 歸零）
      wal.tdBs = (wal.tdBs ?? 0) + 1;
      if (wal.tdBs > (wal.cnt?.tdB ?? 0)) ((wal.cnt ??= {}).tdB = wal.tdBs), titles.check(socket, wal);
    }
    if (k === 'dig' && id === 'tl_razor' && data.salt) {
      // 🧂 12/18 竹蟶：先不給，等撒鹽小遊戲拉的結果（tideSalt）；90 秒內沒回來就當作拉到了普通的
      me.rz = { n, at: now };
      bump('tide');
      tcount('tdD');
      if (together >= 3) tcount('tdP'); // 👥 挖到竹蟶也算一起挖
      snowHelp();
      spiritGain('gather');
      saveJson('players.json', players);
      return ack?.({ ...tideView(), got: { id, n }, razor: true, gift, broke, together, tool: tool?.id ?? null, left: tool ? wal.tl[tool.id] ?? 0 : null, basket: wal.bk });
    }
    wal.bk ??= {};
    const first = discover(wal, id);
    wal.bk[id] = (wal.bk[id] ?? 0) + n;
    const it = GATHER_BY_ID[id];
    let gain = k === 'rock' ? 1 : 0; // 🪨 翻石頭：看看就好，送 1 顆小松果
    if (first) gain += GATHER_FIRST_GAIN[it?.rarity] ?? 2;
    if (gain) award(gain, 'gather');
    saveJson('players.json', players);
    bump('tide');
    tcount(k === 'oyster' ? 'tdO' : k === 'dig' ? 'tdD' : 'tdR'); // 🏅 潮間帶稱號
    if (crack) tcount('tdC');
    if (k !== 'rock' && together >= 3) tcount('tdP');
    snowHelp(); // ⛄ 平常玩也幫雪人
    spiritGain('gather');
    if (it?.rarity >= 3) console.log(`[潮間帶] ${player.name} 找到 ${it.zh}（${together} 人一起）`);
    ack?.({ ...tideView(), got: { id, n }, crack, first, gain, gift, broke, together, tool: tool?.id ?? null, left: tool ? wal.tl[tool.id] ?? 0 : null, basket: wal.bk });
  });
  const cageNear = (s) => !!player && roomId === 'lake_dock' && !!CAGE_SPOTS[s] && Math.hypot(player.x - CAGE_SPOTS[s].x, player.z - CAGE_SPOTS[s].z) < CAGE_NEAR + 1.5;
  let lastCage = 0;
  const cageGap = () => {
    const now = Date.now();
    if (now - lastCage < 800) return true;
    lastCage = now;
    return false;
  };
  // 🔦 12/11 夜間照水（handlers/nightWater.js）：晚上湖畔冒出來的螃蟹、水母，先到先撈
  socket.on('nightWaterInfo', (_d, ack) => ack?.(chan ? { ok: true, ...nightWater.view(chan) } : { ok: false }));
  socket.on('torch', (data = {}, ack) => {
    if (player && roomId === 'lake_dock' && rkey && nightWater.torch(player, data.on)) socket.to(rkey).emit('nightTorch', { id: socket.id, on: player.torch }), player.torch && tcount('torch', 1, 30);
    ack?.({ ok: true });
  });
  // 🔦 2/22 迷霧森林照蟲（handlers/lampBugs.js）：每個人自己的蟲；燈光大家看得到
  socket.on('lampInfo', (_d, ack) => {
    if (!wal || !player?.vid || roomId !== 'mist_forest') return ack?.({ ok: false });
    ack?.({ ok: true, ...lampBugs.view(player.vid), strong: !!wal.etool?.torch2, torches: [...(room?.players.values() ?? [])].filter((p) => p.torch && p.id !== socket.id).map((p) => p.id) });
  });
  socket.on('lampTorch', (data = {}) => {
    if (!player || roomId !== 'mist_forest' || !rkey || !!player.torch === (data.on === true && lampOn())) return;
    player.torch = data.on === true && lampOn();
    socket.to(rkey).emit('lampTorch', { id: socket.id, on: player.torch });
  });
  socket.on('lampFlee', (data = {}) => wal && player?.vid && roomId === 'mist_forest' && lampBugs.flee(player.vid, Number(data.k)));
  socket.on('lampCatch', (data = {}, ack) => {
    if (!wal || !player?.vid || roomId !== 'mist_forest' || cageGap()) return ack?.({ ok: false, reason: 'far' });
    if (!wal.net) return ack?.({ ok: false, reason: 'noNet' });
    const r = lampBugs.take(player.vid, player, Number(data.k));
    if (r.err) return ack?.({ ok: false, reason: r.err });
    const item = GATHER_ITEMS.find((x) => x.id === r.id);
    const first = discover(wal, r.id); // 先記圖鑑再放進籃子
    wal.bk ??= {};
    wal.bk[r.id] = (wal.bk[r.id] ?? 0) + 1;
    const m = lampBugs.measure(wal, player.vid, player.name, r.id, r.sh); // 📏 量大小
    let gain = 0;
    let bonus = 0;
    if (first) {
      gain = GATHER_FIRST_GAIN[item.rarity] ?? 2;
      if (gatherDexItems().every((x) => wal.gdex[x.id])) bonus = GATHER_DEX_BONUS;
      award(gain + bonus, 'gather');
      chal('dexNew');
    }
    saveJson('players.json', players);
    if (isSpider(r.id)) tcount('spider'); // 🏅 蜘蛛的好朋友
    bump('lampCatch'), chal('bug'), chal('mistGather');
    if (item.rarity >= 2) chal('bug2');
    if (item.rarity >= 3) chal('mistRare');
    spiritGain('gather');
    ack?.({ ok: true, id: r.id, count: wal.bk[r.id], first, gain, bonus, m, bugs: lampBugs.book(wal, player.vid), lamp: lampBugs.view(player.vid) });
  });
  // 🌳 3/15 搖樹掉水果、木桶果樹（handlers/fruitTrees.js）
  const takeFruit = (list) => {
    wal.bk ??= {};
    let gain = 0;
    const items = list.map(([id, n]) => {
      const first = discover(wal, id); // 先記圖鑑再放進籃子
      wal.bk[id] = (wal.bk[id] ?? 0) + n;
      if (first) gain += GATHER_FIRST_GAIN[GATHER_BY_ID[id].rarity] ?? 2;
      return { id, n, first, count: wal.bk[id] };
    });
    if (gain && gatherDexItems().every((x) => wal.gdex[x.id])) gain += GATHER_DEX_BONUS;
    if (gain) award(gain, 'gather'), chal('dexNew');
    return { items, gain };
  };
  socket.on('treeShake', (data = {}, ack) => {
    if (!wal || !player?.vid || roomId !== 'mist_forest' || !rkey) return ack?.({ ok: false, reason: 'far' });
    const i = Math.floor(num(data.k, -1, 99, -1));
    const r = fruitTrees.shake(wal, player, i);
    if (r.err) return ack?.({ ok: false, reason: r.err, done: fruitTrees.view(wal).done });
    const gb = activeBuff(wal.buff);
    const n = r.n + (gb?.k === 'gather' && Math.random() < gb.v ? 1 : 0); // 🧺 採集達人的料理
    const got = takeFruit([[r.tree.fruit, n], ...(r.bug ? [[r.bug, 1]] : [])]);
    const m = r.bug ? lampBugs.measure(wal, player.vid, player.name, r.bug, 0) : undefined;
    saveJson('players.json', players);
    bump('treeShake'), chal('gather'), chal('mistGather'), r.bug && chal('bug');
    spiritGain('gather');
    socket.to(rkey).emit('treeFx', { k: i });
    ack?.({ ok: true, ...got, n, seed: r.seed, bug: r.bug, m, bugs: m && lampOpen() ? lampBugs.book(wal, player.vid) : undefined, done: fruitTrees.view(wal).done });
  });
  // 💐 5/1 門口花車：路過的朋友每天拿一朵野花（handlers/flowerCart.js）
  const cartHome = (vid) => (vid && homes[vid]?.tent && homes[vid].plot && hasYard(homes[vid], 'flower_cart') ? homes[vid] : null);
  socket.on('cartInfo', (data = {}, ack) => {
    const h = cartHome(vidOfHid(String(data.hid ?? '')));
    if (!h || !player?.vid || roomId !== 'campground') return ack?.({ ok: false });
    ack?.({ ok: true, ...flowerCart.info(h, homeId(player.vid), wal) });
  });
  socket.on('cartTake', (data = {}, ack) => {
    const owner = vidOfHid(String(data.hid ?? ''));
    const h = cartHome(owner);
    if (!h || !wal || !player?.vid || owner === player.vid || roomId !== 'campground' || !rkey) return ack?.({ ok: false });
    const r = flowerCart.take(h, homeId(player.vid), wal);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    const got = takeFruit([[r.id, 1]]);
    saveJson('homes.json', homes), saveJson('players.json', players);
    bump('cartTake');
    awayLog(owner, 'flower', player.vid);
    for (const s2 of socketsOf(owner)) s2.emit('cartTaken', { name: player.name });
    socket.to(rkey).emit('towerFx', { hid: homeId(owner), g: 'cart' });
    ack?.({ ok: true, ...got });
  });
  /** 門口擺著木桶的那一家（沒擺出來就不能用） */
  const tubHome = (vid) => (vid && homes[vid]?.tent && hasYard(homes[vid], 'fruit_tub') ? homes[vid] : null);
  socket.on('tubInfo', (data = {}, ack) => {
    const owner = ownerOf(data.hid);
    const h = tubHome(owner);
    if (!h || !player?.vid) return ack?.({ ok: false });
    ack?.(fruitTrees.tubInfo(h, homeId(player.vid), owner === player.vid, wal));
  });
  socket.on('tubPlant', (data = {}, ack) => {
    const h = tubHome(player?.vid);
    if (!h || !wal) return ack?.({ ok: false });
    if (h.ft?.k && data.swap !== true) return ack?.({ ok: false, reason: 'busy' });
    const r = fruitTrees.plant(h, wal, String(data.k ?? ''));
    if (r.err) return ack?.({ ok: false, reason: r.err });
    saveJson('homes.json', homes), saveJson('players.json', players);
    bump('tubPlant'), chal('plant');
    ack?.({ ok: true });
  });
  socket.on('tubHarvest', (_d, ack) => {
    const h = tubHome(player?.vid);
    if (!h || !wal) return ack?.({ ok: false });
    const r = fruitTrees.harvest(h);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    const got = takeFruit([[r.tree.fruit, r.n]]);
    saveJson('homes.json', homes), saveJson('players.json', players);
    bump('tubHarvest'), chal('harvest');
    if (rkey && roomId === 'campground') socket.to(rkey).emit('towerFx', { hid: homeId(player.vid), g: 'tub' });
    ack?.({ ok: true, ...got });
  });
  socket.on('tubWater', (data = {}, ack) => {
    const owner = ownerOf(data.hid);
    const h = tubHome(owner);
    if (!h || !player?.vid || owner === player.vid) return ack?.({ ok: false, reason: 'own' });
    if (Date.now() - lastWater < 1000) return ack?.({ ok: false, reason: 'tooFast' });
    const r = fruitTrees.water(h, homeId(player.vid));
    if (r.err) return ack?.({ ok: false, reason: r.err });
    lastWater = Date.now();
    saveJson('homes.json', homes);
    bump('waters'), tcount('water', 1, 40), chal('water', 1, { who: owner }); // 🌻 跟幫菜園澆水一樣
    for (const s2 of socketsOf(owner)) s2.emit('tubWatered', { name: player.name, k: r.k, hours: r.hours });
    awayLog(owner, 'water', player.vid);
    ack?.({ ok: true, hours: r.hours });
  });
  // 🪼 12/13 撈水母：先留住這隻（別人看到「撈撈中」），撈網小遊戲做完再 nightCatch { k, ok }
  socket.on('jellyStart', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || cageGap()) return ack?.({ ok: false, reason: 'far' });
    const r = nightWater.hold(chan, player.vid, player, Number(data.k));
    ack?.(r.err ? { ok: false, reason: r.err } : { ok: true, ...r });
  });
  socket.on('jellyLet', (data = {}) => {
    if (player && roomId === 'lake_dock') nightWater.let(chan, player.vid, Number(data.k)); // 🪼 撈到一半放棄：給別人接手
  });
  socket.on('nightCatch', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || cageGap()) return ack?.({ ok: false, reason: 'far' });
    const r = nightWater.pick(chan, wal, player.vid, player, Number(data.k), data);
    if (r.err) return r.err === 'gone' && tcount('nwGone', 1, 10), ack?.({ ok: false, reason: r.err }); // 🏅 手慢了一步
    bump('nightCatch'), tcount('nwc');
    if (r.rare) io.emit('rareJelly', { name: player.name, id: r.id }); // 🪼 12/13 撈到極光水母：全營地公告
    chal('gather');
    ack?.({ ok: true, ...r, gdex: gdexOf(wal), pc: wal.pc });
  });
  // 🐙 12/12 湖中間的章魚壺（handlers/octopus.js；1/8 開）：坐在船上靠近浮標才能拉
  socket.on('octoInfo', (_d, ack) => ack?.(chan ? { ok: true, ...octo.view(chan) } : { ok: false }));
  socket.on('octoStart', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || !chan || cageGap()) return ack?.({ ok: false, reason: 'far' });
    const b = boatNow();
    if (!b || b.race) return ack?.({ ok: false, reason: 'boat' });
    const r = octo.start(chan, socket.id, player, Number(data.i));
    ack?.(r.err ? { ok: false, reason: r.err } : { ok: true, ...r });
  });
  socket.on('octoEnd', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || !chan) return ack?.({ ok: false });
    const r = octo.end(chan, wal, player.vid, socket.id, data);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    if (r.ink) tcount('octoInk', 1, 10), socket.to(rkey).emit('octoInk', { id: socket.id }); // 一天最多算 10 次（故意放手刷不起來）；🖤 12/21 大家看到他臉上的墨
    if (r.caught) bump('octoCatch'), tcount('octo'), data.pf && tcount('octoPf'), chal('gather');
    ack?.({ ok: true, ...r, gdex: gdexOf(wal), pc: wal.pc });
  });
  // 🦑 夜釣：船划進集魚燈光裡
  socket.on('squidStart', (_d, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || !chan || cageGap()) return ack?.({ ok: false, reason: 'far' });
    const b = boatNow();
    if (!b || b.race) return ack?.({ ok: false, reason: 'boat' });
    const r = octo.sqStart(chan, socket.id, player);
    ack?.(r.err ? { ok: false, reason: r.err } : { ok: true, ...r });
  });
  socket.on('squidEnd', (data = {}, ack) => {
    if (!wal || !player || roomId !== 'lake_dock' || !chan) return ack?.({ ok: false });
    const r = octo.sqEnd(chan, wal, player.vid, socket.id, data);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    if (r.ink) tcount('octoInk', 1, 10), socket.to(rkey).emit('octoInk', { id: socket.id }); // 一天最多算 10 次（故意放手刷不起來）；🖤 12/21 大家看到他臉上的墨
    if (r.caught) bump('squidCatch'), tcount('squid'), chal('gather');
    ack?.({ ok: true, ...r, gdex: gdexOf(wal), pc: wal.pc });
  });
  // 🎣 12/12 釣蝦場（handlers/shrimpPond.js；1/15 開）
  const sGap = () => {
    const now = Date.now();
    if (now - (socket.data.sAt ?? 0) < 600) return true;
    socket.data.sAt = now;
    return false;
  };
  const atPond = () => !!player && !!wal && roomId === 'lake_dock' && !!chan;
  socket.on('shrimpInfo', (_d, ack) => ack?.(wal ? { ok: true, open: shrimpOpen(), bait: wal.sbait ?? {}, best: wal.sbest ?? {}, hang: wal.shang ?? null, now: Date.now(), board: shrimp.board(), match: roomId === 'lake_dock' ? shrimp.matchView(chan) : null } : { ok: false }));
  socket.on('shrimpSit', (data = {}, ack) => {
    if (!atPond() || sGap()) return ack?.({ ok: false, reason: 'far' });
    const r = shrimp.sit(room, player, chan, Number.isInteger(data?.s) ? data.s : null);
    ack?.(r.err ? { ok: false, reason: r.err } : { ok: true, s: r.s });
  });
  socket.on('shrimpStand', (_d, ack) => (player && shrimp.stand(player), ack?.({ ok: true })));
  // 🎣 別人看得到你的浮標（作者 12/12）：位置、往下沉多少，轉給同一區湖畔的人（一秒最多 6 次）
  socket.on('shrimpFloat', (data = {}, ack) => {
    ack?.({ ok: true });
    if (!atPond() || player.sseat == null) return;
    const now = Date.now();
    if (now - (socket.data.sfAt ?? 0) < 160 && data.h) return;
    socket.data.sfAt = now;
    const c01 = (v) => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 100) / 100;
    socket.to(rkey).emit('shrimpFloat', { id: socket.id, s: player.sseat, h: data.h ? 1 : 0, x: c01(data.x), y: c01(data.y), d: c01(data.d) });
  });
  socket.on('shrimpBait', (data = {}, ack) => {
    if (!wal || sGap()) return ack?.({ ok: false, reason: 'tooFast' });
    const err = shrimp.buyBait(wal, String(data.b ?? ''));
    if (err) return ack?.({ ok: false, reason: err, pc: wal.pc });
    ack?.({ ok: true, bait: wal.sbait, pc: wal.pc });
  });
  socket.on('shrimpHang', (data = {}, ack) => {
    if (!atPond() || sGap()) return ack?.({ ok: false, reason: 'far' });
    const err = shrimp.hang(wal, player, String(data.b ?? ''));
    if (err) return ack?.({ ok: false, reason: err, bait: wal.sbait ?? {} });
    ack?.({ ok: true, bait: wal.sbait ?? {}, basket: wal.bk, at: wal.shang.at, now: Date.now() });
  });
  socket.on('shrimpHook', (_d, ack) => {
    if (!atPond() || sGap()) return ack?.({ ok: false, reason: 'far' });
    const r = shrimp.hook(chan, wal, player, player.vid, room);
    if (r.err) return ack?.({ ok: false, reason: r.err });
    bump('shrimpCatch'), tcount('sCatch'), chal('gather');
    ack?.({ ok: true, ...r, basket: wal.bk, gdex: gdexOf(wal), pc: wal.pc, best: wal.sbest });
  });
  socket.on('shrimpMiss', (data = {}, ack) => {
    if (!wal) return ack?.({ ok: false });
    shrimp.miss(wal);
    if (data.why === 'early') tcount('sEarly', 1, 20); // 🏅 太心急了
    ack?.({ ok: true });
  });
  socket.on('shrimpMatchStart', (_d, ack) => {
    if (!atPond() || sGap()) return ack?.({ ok: false, reason: 'far' });
    const err = shrimp.startMatch(chan, player);
    if (err) return ack?.({ ok: false, reason: err, match: shrimp.matchView(chan) });
    tcount('smHost');
    tcount('smJoin'); // 自己開的那場也是參加（12/30 檢查）
    socket.to(rkey).emit('shrimpMatchCall', { nm: player.name }); // 「XXX 開了一場釣蝦比賽」
    ack?.({ ok: true, match: shrimp.matchView(chan) });
  });
  socket.on('shrimpMatchJoin', (_d, ack) => {
    if (!atPond() || sGap()) return ack?.({ ok: false, reason: 'far' });
    const err = shrimp.joinMatch(chan, player);
    if (err === 'back') return ack?.({ ok: true, match: shrimp.matchView(chan) }); // 斷線重連：本來就在比，不重複算參加次數
    if (err) return ack?.({ ok: false, reason: err, match: shrimp.matchView(chan) });
    tcount('smJoin');
    ack?.({ ok: true, match: shrimp.matchView(chan) });
  });
  socket.on('cageInfo', (_d, ack) => ack?.(wal ? aquaCage.info(wal, player?.vid) : { ok: false }));
  socket.on('cageBuy', (_d, ack) => {
    if (!wal || cageGap()) return ack?.({ ok: false, reason: 'tooFast' });
    const err = aquaCage.buy(wal);
    if (err) return ack?.({ ok: false, reason: err, pc: wal.pc });
    authorTopUp(wal, player?.vid);
    ack?.({ ...aquaCage.info(wal, player?.vid), pc: wal.pc });
  });
  socket.on('cagePut', (data = {}, ack) => {
    const s = Math.floor(Number(data.s));
    if (!wal || cageGap()) return ack?.({ ok: false, reason: 'tooFast' });
    if (!cageNear(s)) return ack?.({ ok: false, reason: 'far' });
    const err = aquaCage.put(wal, player.vid, s, String(data.b ?? ''));
    if (err) return ack?.({ ...aquaCage.info(wal, player.vid), ok: false, reason: err });
    bump('cagePut');
    ack?.({ ...aquaCage.info(wal, player.vid), basket: wal.bk ?? {}, fk: wal.fk ?? {} });
  });
  socket.on('cageTake', (data = {}, ack) => {
    const s = Math.floor(Number(data.s));
    if (!wal || cageGap()) return ack?.({ ok: false, reason: 'tooFast' });
    if (!cageNear(s)) return ack?.({ ok: false, reason: 'far' });
    const r = aquaCage.take(wal, player.vid, s);
    if (r.err) return ack?.({ ...aquaCage.info(wal, player.vid), ok: false, reason: r.err, readyAt: r.readyAt });
    bump('cageTake'), tcount('cage');
    chal('gather');
    ack?.({ ...aquaCage.info(wal, player.vid), got: r.got, first: r.first, basket: wal.bk, gdex: gdexOf(wal), pc: wal.pc });
  });
  socket.on('titleWear', (data, ack) => titles.wear(socket, { player, wal, rkey }, data, ack)); // 💌 12/7 謝謝金主（handlers/rpThanks.js）
  socket.on('rpTap', (data = {}) => {
    const pack = rpPacks.get(rkey);
    const now = Date.now();
    if (!pack || pack.id !== data.id || now < pack.start - 300 || now > pack.end + 600 || socket.id === pack.by || !wal || !player?.vid) return;
    const r = pack.taps.get(socket.id) ?? { n: 0, vid: player.vid, name: player.name };
    const allow = Math.ceil(((Math.min(now, pack.end) - pack.start) / 1000) * RP.tapsPerSec) + RP.tapsPerSec; // 每秒最多 12 下（連點程式沒用）
    const before = r.n;
    r.n = Math.max(r.n, Math.min(allow, r.n + Math.max(0, Math.min(60, Math.floor(Number(data.k) || 0)))));
    pack.taps.set(socket.id, r);
    if (r.n > before) pack.burst?.set(socket.id, (pack.burst.get(socket.id) ?? 0) + (r.n - before));
  });

  // 🏆 湖畔排行：在哪裡打開都拿得到今天的大家排行
  socket.on('boardInfo', (_d, ack) => {
    if (open1204()) wkRoll();
    ack?.({ ok: true, board: boardAll(), rec: liveRec(), wk: open1204() ? { ...wkView(), me: wkRank(player?.vid) } : null });
  });
  socket.on('bountyInfo', (_d, ack) => ack?.({ ok: true, ...(bountyView(player?.vid) ?? { off: true }) })); // 🎯 每週懸賞魚 // 👑 rec：每條魚的全營地紀錄

  // ⛵ 租船（作者 11/19，11/27 開）
  const boatNow = () => (roomId === 'lake_dock' && rkey ? boatOf(rkey, socket.id) : null);
  const boatSync = () => rkey && io.to(rkey).emit('boats', { list: boatList(rkey) });
  /** ⛵ 作者 11/30「手機下船很容易誤點」：租的船提早下船，剩下的時間留著，時間內回租船看板可以免費再出發 */
  const boatCred = () => {
    const c = wal?.boatCred;
    if (!c || !BOATS[c.k] || c.until - Date.now() < 20000) return null;
    return { k: c.k, left: c.until - Date.now() };
  };
  socket.on('boatInfo', (_d, ack) => {
    const now = Date.now();
    ack?.({ ok: true, cred: boatCred(), myBoat: wal?.myBoat ?? null, boats: myBoats(), more: boatCollectOK(), moor: chan ? moorList(chan) : [], open: isOpen({ from: BOAT_FROM }), list: boatList(rkey ?? ''), mine: boatNow()?.id ?? null, feedLeft: Math.max(0, (wal?.feedUntil ?? 0) - now), bait: wal?.bait ?? 0, full: rentCount(boatRooms.get(rkey)) >= BOAT_MAX, ownFull: ownCount(boatRooms.get(rkey)) >= OWN_SAIL_MAX });
  });
  let lastBoat = 0;
  // 🛥️ 自己的船（作者 11/29）：買（選船、顏色、名字）、改名字和顏色（免費）
  // 🛥️ 作者 12/6：三種船都可以各買一艘（收集）。wal.boats＝{ 船種: { c, nm } } 全部擁有的；wal.myBoat＝現在選的那艘（停在岸邊、開出去的那艘）
  //   舊資料只有 myBoat：第一次用到時搬進 boats
  const boatNm = (raw) => cleanNameText(raw).slice(0, OWN_NAME_MAX);
  const myBoats = () => {
    if (!wal) return {};
    if (!wal.boats) wal.boats = wal.myBoat ? { [wal.myBoat.k]: { c: wal.myBoat.c ?? 0, nm: wal.myBoat.nm ?? '' } } : {};
    return wal.boats;
  };
  const pickBoat = (k) => {
    const b = myBoats()[k];
    if (b) wal.myBoat = { k, c: b.c ?? 0, nm: b.nm ?? '' };
    return !!b;
  };
  // 🛥️ 12/11 作者：船收集（第二、三艘）跟 1 月新年包一起 1/1 開；作者帳號先能買
  const boatCollectOK = () => isOpen({ from: BOAT_COLLECT_FROM }) || isAuthorW(wal, player?.vid);
  socket.on('myBoatBuy', (data = {}, ack) => {
    if (!open1204()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/4 才開
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    const k = BOATS[String(data.k ?? '')];
    const price = OWN_BOAT_PRICE[k?.id];
    if (!k || !price) return ack?.({ ok: false, reason: 'unknown' });
    if (myBoats()[k.id]) return ack?.({ ok: false, reason: 'have' }); // 同一種船只能買一艘
    if (Object.keys(myBoats()).length && !boatCollectOK()) return ack?.({ ok: false, reason: 'have' }); // 1/1 前照舊：一個人一艘
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    const c = BOAT_COLORS.some((x) => x.id === Number(data.c)) ? Number(data.c) : 0;
    wal.pc -= price;
    wal.boats[k.id] = { c, nm: boatNm(data.nm) };
    if (!boatNow()?.mine) pickBoat(k.id); // 新買的那艘變成現在選的（正在划自己的船時先不換）
    bump(`myboat_${k.id}`);
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'myboat' });
    console.log(`[買船] ${player.name} ${k.zh}「${wal.myBoat.nm}」 -${price}`);
    ack?.({ ok: true, pc: wal.pc, myBoat: wal.myBoat, boats: wal.boats });
  });
  socket.on('myBoatEdit', (data = {}, ack) => {
    if (!wal?.myBoat) return ack?.({ ok: false });
    const ek = myBoats()[data.k] ? data.k : wal.myBoat.k; // 改哪一艘（沒說就是現在選的）
    const eb = wal.boats[ek];
    if (data.c != null && BOAT_COLORS.some((x) => x.id === Number(data.c))) eb.c = Number(data.c);
    if (data.nm != null) eb.nm = boatNm(data.nm);
    if (ek !== wal.myBoat.k) {
      saveJson('players.json', players);
      return ack?.({ ok: true, myBoat: wal.myBoat, boats: wal.boats });
    }
    wal.myBoat.c = eb.c;
    wal.myBoat.nm = eb.nm;
    saveJson('players.json', players);
    const b = boatNow(); // 正在划：船上的名字、顏色一起換
    if (b?.mine && b.o === socket.id) {
      b.c = wal.myBoat.c;
      b.nm = wal.myBoat.nm;
      boatSync();
    }
    ack?.({ ok: true, myBoat: wal.myBoat, boats: wal.boats });
  });
  socket.on('boatRent', (data = {}, ack) => {
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    if (roomId !== 'lake_dock') return ack?.({ ok: false, reason: 'place' });
    if (!isOpen({ from: BOAT_FROM })) return ack?.({ ok: false, reason: 'later' });
    const mine = !!data.mine && !!wal.myBoat; // 🛥️ 開自己的船：免費、30 分鐘
    if (mine && data.k && !boatNow() && !pickBoat(String(data.k))) return ack?.({ ok: false, reason: 'unknown' }); // 有好幾艘：開哪一艘
    const k = BOATS[mine ? wal.myBoat.k : String(data.k ?? '')];
    if (!k) return ack?.({ ok: false, reason: 'unknown' });
    if (boatNow()) return ack?.({ ok: false, reason: 'already' });
    if (Math.hypot(player.x - BOAT_SIGN.x, player.z - BOAT_SIGN.z) > 4) return ack?.({ ok: false, reason: 'far' });
    const map = boatRooms.get(rkey) ?? new Map();
    const used = new Set([...map.values()].map((b) => b.slot));
    let slot = BOAT_SLOTS.findIndex((_, i) => !used.has(i));
    let ms = -1; // 🛥️ 自己的船：從哪個私人船位出發
    if (mine) {
      const usedM = new Set([...map.values()].filter((b) => b.mine).map((b) => b.ms));
      ms = MOOR_SLOTS.findIndex((_, i) => !usedM.has(i));
      if (ownCount(map) >= OWN_SAIL_MAX || ms < 0) return ack?.({ ok: false, reason: 'full' });
      slot = -1;
    } else if (rentCount(map) >= BOAT_MAX || slot < 0) return ack?.({ ok: false, reason: 'full' });
    const cred = !mine && boatCred()?.k === k.id ? wal.boatCred : null; // ⛵ 剛剛提早下船：免費接著划剩下的時間
    const price = mine || cred ? 0 : k.price;
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    const now = Date.now();
    if (now - lastBoat < 1500) return ack?.({ ok: false, reason: 'tooFast' });
    lastBoat = now;
    wal.pc -= price;
    const st = mine ? MOOR_SLOTS[ms] : BOAT_SLOTS[slot];
    const b = { id: ++boatSeq, k: k.id, o: socket.id, on: player.name, ov: player.vid, r: Array(k.people).fill(null), p: new Map(), slot, x: st.x, z: st.z, ry: st.ry, until: now + (Number(process.env.BOAT_TEST_MS) || (mine ? OWN_BOAT_MS : BOAT_MS)) } // BOAT_TEST_MS：本機測試用短時間（Render 不要設）;
    if (mine) Object.assign(b, { mine: true, ms, c: wal.myBoat.c ?? 0, nm: wal.myBoat.nm ?? '' });
    if (cred) {
      b.until = cred.until;
      delete wal.boatCred;
    }
    b.r[0] = socket.id;
    b.p.set(socket.id, player);
    map.set(b.id, b);
    boatRooms.set(rkey, map);
    const seat = seatAt(b, 0);
    [player.x, player.z, player.posAt, player.dirty] = [seat.x, seat.z, now, true];
    const d = today();
    d.boat ??= {};
    d.boat[k.id] = (d.boat[k.id] ?? 0) + 1;
    saveJson('players.json', players);
    if (price) socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'boat' });
    console.log(`[${mine ? '開自己的船' : '租船'}] ${player.name} ${k.zh}（分流 ${chan.ch}）`);
    boatSync();
    if (mine) moorNow(rkey); // 12/5 施工區 5：出航的瞬間岸邊那艘就收起來，不會同時看到兩艘
    ack?.({ ok: true, boat: boatPublic(b), seat: 0, pc: wal.pc });
  });
  // ⏰ 作者 11/27：時間快到時船主可以續 10 分鐘（再付一次租金），船上的人不用下船
  socket.on('boatExtend', (_d, ack) => {
    const b = boatNow();
    if (!b || !wal) return ack?.({ ok: false, reason: 'gone' });
    if (b.o !== socket.id) return ack?.({ ok: false, reason: 'owner' });
    const k = BOATS[b.k];
    const now = Date.now();
    if (b.until - now > 3 * 60 * 1000) return ack?.({ ok: false, reason: 'early' }); // 剩 3 分鐘以內才能續（不會一次疊很多）
    const price = b.mine ? 0 : k.price; // 🛥️ 自己的船：免費再續 30 分鐘
    if (wal.pc < price) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    wal.pc -= price;
    b.until = Math.max(b.until, now) + (b.mine ? OWN_BOAT_MS : BOAT_MS);
    const d = today();
    d.boatExt ??= {};
    d.boatExt[k.id] = (d.boatExt[k.id] ?? 0) + 1;
    saveJson('players.json', players);
    if (price) socket.emit('wallet', { pc: wal.pc, delta: -price, reason: 'boat' });
    console.log(`[續船] ${player.name} ${k.zh}`);
    boatSync();
    ack?.({ ok: true, until: b.until, pc: wal.pc });
  });
  socket.on('boatJoin', (data = {}, ack) => {
    if (!player || roomId !== 'lake_dock') return ack?.({ ok: false, reason: 'place' });
    if (boatNow()) return ack?.({ ok: false, reason: 'already' });
    const b = boatRooms.get(rkey)?.get(Number(data.id));
    if (!b || b.race) return ack?.({ ok: false, reason: 'gone' }); // 🚣 比賽船不能上
    const i = b.r.indexOf(null);
    if (i < 0) return ack?.({ ok: false, reason: 'full' });
    if (Math.hypot(player.x - b.x, player.z - b.z) > 4.5) return ack?.({ ok: false, reason: 'far' });
    b.r[i] = socket.id;
    b.p.set(socket.id, player);
    const seat = seatAt(b, i);
    [player.x, player.z, player.posAt, player.dirty] = [seat.x, seat.z, Date.now(), true];
    bump('boatRide');
    // 📒 坐上朋友的船／跟朋友一起坐船
    chal('boatRide');
    chal('boatMate');
    const ownerVid = io.sockets.sockets.get(b.o)?.data.vid;
    if (ownerVid) questEv(ownerVid, 'boatMate');
    // 🏅 12/7 作者「船東分享次數跟蹭船也能有稱號」：船主載過幾人次、自己蹭過幾次船（同一對人一天只算一次，開小帳刷不起來）
    if (ownerVid && player.vid && ownerVid !== player.vid && wal && players[ownerVid]) {
      const d = dayKey();
      const ow = players[ownerVid];
      const day = (w) => (w.bt?.d === d ? w.bt : (w.bt = { d, h: [], r: [] }));
      if (!day(ow).h.includes(player.vid)) {
        ow.bt.h.push(player.vid);
        (ow.cnt ??= {}).host = (ow.cnt.host ?? 0) + 1;
        const os = io.sockets.sockets.get(b.o);
        if (os) titles.check(os, ow);
      }
      if (!day(wal).r.includes(ownerVid)) {
        wal.bt.r.push(ownerVid);
        (wal.cnt ??= {}).ride = (wal.cnt.ride ?? 0) + 1;
        titles.check(socket, wal);
      }
      saveJson('players.json', players);
    }
    boatSync();
    ack?.({ ok: true, boat: boatPublic(b), seat: i });
  });
  socket.on('boatLeave', (_d, ack) => {
    const b = boatNow();
    if (!b) return ack?.({ ok: true });
    if (b.o === socket.id) {
      // ⛵ 租的船提早下船：剩下的時間留給他（比賽船、自己的船不用）
      if (wal && !b.race && !b.mine && b.until - Date.now() > 30000) {
        wal.boatCred = { k: b.k, until: b.until };
        saveJson('players.json', players);
      }
      boatEnd(rkey, b, 'owner');
      const c = boatCred();
      if (c) return ack?.({ ok: true, cred: c });
    } else {
      boatDropRider(rkey, b, socket.id, 'leave');
      boatSync();
    }
    ack?.({ ok: true });
  });
  let lastBoatMove = 0;
  socket.on('boatMove', (d) => {
    const b = boatNow();
    if (!b || b.o !== socket.id || !Array.isArray(d)) return;
    const now = Date.now();
    if (b.race && now < b.goAt) return; // 🚣 還沒出發：船停在起跑線
    const dt = Math.min(Math.max((now - (lastBoatMove || now)) / 1000, 0.05), 1.5);
    if (now - lastBoatMove < 60) return;
    lastBoatMove = now;
    const p = { x: num(d[0], -POS_MAX, POS_MAX, b.x), z: num(d[1], -POS_MAX, POS_MAX, b.z) };
    const dist = Math.hypot(p.x - b.x, p.z - b.z);
    // 🚣 作者 12/1「划船比賽有人特別快」：比賽船最快只能照比賽速度（4 m/s，多給一點點網路誤差），
    //   吃料理加速、跑步、改過的畫面都不會更快；平常的船照舊
    const maxStep = b.race ? BOAT_RACE.speed * 1.12 * dt + 0.15 : MAX_SPEED * dt + 1;
    if (dist > maxStep) [p.x, p.z] = [b.x + ((p.x - b.x) / dist) * maxStep, b.z + ((p.z - b.z) / dist) * maxStep];
    keepOnLake(p, BOATS[b.k].r * 0.6);
    [b.x, b.z, b.ry] = [p.x, p.z, num(d[2], -1000, 1000, b.ry)];
    socket.to(rkey).emit('boatPos', [b.id, +b.x.toFixed(2), +b.z.toFixed(2), +b.ry.toFixed(3)]);
  });
  // 🚣 划船競速（作者 11/28）：op 'info' 看狀態、'sign' 報名、'cp' 碰到第 i 個浮標／終點線
  //   出發那一刻由下面的 setInterval 呼叫每個報名的人自己的 go()（要用這條連線的 roomId、rkey）
  // 🚣 出發時放比賽船：掛在「這條連線」上，出發時用這位玩家「現在」的連線來放
  //   12/5 玩家回報「有報名、沒被傳送」：原本綁在報名那條連線 → 報名後手機鎖螢幕、切 App、網路晃一下重新連線，就算人在碼頭也沒出發
  // 🚣 作者 12/12：有報名、還坐在別的船上（租的、自己的、朋友的）→ 出發前 5 秒強制下船，才放得了比賽船（租的剩下時間照一般下船規則留著）
  socket.data.braceKick = () => {
    const b = boatNow();
    if (!b || b.race || !rkey) return;
    if (b.o !== socket.id) return boatDropRider(rkey, b, socket.id, 'brace'), boatSync();
    if (wal && !b.mine && b.until - Date.now() > 30000) {
      wal.boatCred = { k: b.k, until: b.until };
      saveJson('players.json', players);
    }
    boatEnd(rkey, b, 'brace');
  };
  socket.data.braceGo = (i, br, e) => {
    if (!socket.connected || !player) return 'off';
    if (roomId !== 'lake_dock' || !rkey) return 'place';
    // 🚣 12/13 log：出發前 5 秒請下船之後，又在最後幾秒開了自己的船（02:34:56 請下船、02:35:00 開船）→ 出發時再請一次
    if (boatNow()) socket.data.braceKick?.();
    if (boatNow()) return 'inBoat';
    const st = raceGrid(i);
    const map = boatRooms.get(rkey) ?? new Map();
    const k = BOATS[BOAT_RACE.kind];
    const b = { id: ++boatSeq, k: k.id, o: socket.id, on: player.name, ov: socket.data.vid, r: [socket.id], p: new Map([[socket.id, player]]), slot: -1, x: st.x, z: st.z, ry: st.ry, until: br.endAt, race: true, goAt: br.goAt };
    map.set(b.id, b);
    boatRooms.set(rkey, map);
    const seat = seatAt(b, 0);
    [player.x, player.z, player.posAt, player.dirty] = [seat.x, seat.z, Date.now(), true];
    [e.sid, e.bid, e.key] = [socket.id, b.id, rkey];
    return 'ok';
  };
  socket.on('brace', (data = {}, ack) => {
    const m = miniNow();
    const br = m?.kind === 'boat' ? miniRun.brace : null;
    const vid = socket.data.vid;
    if (!br || !player || !vid) return ack?.({ ok: false, reason: 'off' });
    const me = br.sign.get(vid);
    const now = Date.now();
    const view = () => ({ ok: true, signEnd: br.signEnd, goAt: br.goAt, started: br.started, signed: !!me || br.sign.has(vid), n: br.sign.size, next: br.sign.get(vid)?.next ?? 0, done: br.sign.get(vid)?.done ?? null, now, route: br.route });
    if (data.op === 'info') return ack?.(view());
    if (data.op === 'sign') {
      if (me) return ack?.(view());
      if (br.started || now >= br.signEnd) return ack?.({ ok: false, reason: 'late' });
      if (roomId !== 'lake_dock') return ack?.({ ok: false, reason: 'place' });
      // 🚣 12/21 作者：在釣魚船上也能報名，時間到再送回來 → 不擋了（出發前 5 秒 braceKick 自動下船、換坐比賽船；租的船剩下的時間照常留著）
      br.sign.set(vid, { sid: socket.id, name: player.name, next: 0, done: null }); // 出發時怎麼放船：socket.data.braceGo
      bump('braceSign');
      console.log(`[划船競速] ${player.name} 報名（共 ${br.sign.size} 人）`);
      return ack?.(view());
    }
    if (data.op === 'cp') {
      if (!me || !br.started || me.done || now < br.goAt) return ack?.({ ok: false, reason: 'off' });
      const b = boatNow();
      if (!b?.race) return ack?.({ ok: false, reason: 'noBoat' });
      const CPS = br.cps;
      const i = Math.floor(num(data.i, -1, CPS.length - 1, -1));
      if (i !== me.next) return ack?.({ ok: false, reason: 'order', next: me.next });
      if (!raceTouch(i, b.x, b.z, 1.6, CPS)) return ack?.({ ok: false, reason: 'far', next: me.next });
      if (i < CPS.length - 1) {
        me.next = i + 1;
        return ack?.({ ok: true, next: me.next });
      }
      const time = Math.round((now - br.goAt) / 100) / 10;
      if (time < BOAT_RACE.minSec) return ack?.({ ok: false, reason: 'tooFast', next: me.next });
      me.done = time;
      me.next = CPS.length;
      miniRun.best.set(vid, { name: player.name, time });
      io.emit('miniBoard', { top: miniTop() });
      giveTo(vid, BOAT_RACE.finishGain, 'contest');
      chal('braceDone');
      bump('braceDone');
      const rank = miniRanked().findIndex(([v]) => v === vid) + 1;
      console.log(`[划船競速] ${player.name} 抵達 ${time} 秒（第 ${rank} 名，路線 ${br.route?.kind ?? ''}）`);
      const key = rkey;
      setTimeout(() => boatEnd(key, b, 'race'), 2500); // 過終點線 2.5 秒後回碼頭
      return ack?.({ ok: true, finish: true, time, rank, gain: BOAT_RACE.finishGain });
    }
    ack?.({ ok: false, reason: 'unknown' });
  });
  // 🐟 特殊魚飼料：10 分鐘稀有魚 ×2（再買一次往後延）
  // 🐟 魚飼料（作者 11/22）：買了放進背包（wal.bait 包數），釣魚時按「🐟 撒」才開始算 10 分鐘
  // 🔄 12/19 拿魚來做（作者：保冷箱的魚太多、不可能一直煮飯）：蝦粉團、魚飼料、魚肥（src/game/fishCraft.js）；不發松果
  socket.on('fishCraft', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const k = String(data.k ?? '');
    const cfg = FISH_CRAFT[k];
    if (!cfg) return ack?.({ ok: false, reason: 'bad' });
    const now = Date.now();
    if (now - (socket.data.craftAt ?? 0) < 400) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.craftAt = now;
    let n = Math.max(1, Math.min(20, Math.floor(Number(data.n) || 1)));
    const room = k === 'feed' ? 20 - (wal.bait ?? 0) : k === 'fert' ? FERT_MAX - (wal.fert ?? 0) : Math.floor((DOUGH_MAX - (wal.sbait?.dough ?? 0)) / 5);
    if (room <= 0) return ack?.({ ok: false, reason: 'bagFull' });
    // 🦐 12/19 sdough＝用採集籃的蜆仔、溪蝦（★1～★2）做蝦粉團，其他用保冷箱的魚
    const fromBk = k === 'sdough';
    const pool = fromBk ? sdoughable(wal.bk, materialOf) : craftableFish(wal.fk, FISH);
    const total = pool.reduce((a, x) => a + x[1], 0);
    n = Math.min(n, room, Math.floor(total / cfg.fish));
    if (n <= 0) return ack?.({ ok: false, reason: 'noFish' });
    takeFrom(fromBk ? (wal.bk ??= {}) : wal.fk, pool, n * cfg.fish);
    if (k === 'feed') wal.bait = (wal.bait ?? 0) + n;
    else if (k === 'fert') wal.fert = (wal.fert ?? 0) + n;
    else wal.sbait = { ...(wal.sbait ?? {}), dough: (wal.sbait?.dough ?? 0) + n * 5 }; // 蝦粉團（魚或蜆蝦做的都一樣）
    bump('fishCraft_' + k, n);
    saveJson('players.json', players);
    console.log(`[拿魚來做] ${player.name} ${cfg.zh} ×${n}（用了 ${n * cfg.fish} 條魚）`);
    ack?.({ ok: true, k, n, used: n * cfg.fish, fk: wal.fk ?? {}, basket: wal.bk ?? {}, bait: wal.bait ?? 0, fert: wal.fert ?? 0, dough: wal.sbait?.dough ?? 0 });
  });
  // 🍢 12/19 打魚漿小遊戲（作者：自己打漿、旁邊的人看得到、Q 彈的料理效果比較好）：
  //   pasteStart 記開始時間（一場至少 15 秒才算數），pasteDone { q }：3 條 ★1～★3 魚 → 魚丸 1 份；Q 彈＝Q彈魚丸 2 顆；不限次數、不發松果
  socket.on('pasteStart', (_d, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const pool = craftableFish(wal.fk, FISH);
    if (pool.reduce((a, x) => a + x[1], 0) < 3) return ack?.({ ok: false, reason: 'noFish' });
    socket.data.pasteAt = Date.now();
    ack?.({ ok: true });
  });
  socket.on('pasteDone', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    const t0 = socket.data.pasteAt ?? 0;
    socket.data.pasteAt = 0;
    if (!t0 || Date.now() - t0 < 15000) return ack?.({ ok: false, reason: 'tooFast' });
    const pool = craftableFish(wal.fk, FISH);
    if (pool.reduce((a, x) => a + x[1], 0) < 3) return ack?.({ ok: false, reason: 'noFish' });
    let left = 3;
    for (const [id] of pool) {
      if (left <= 0) break;
      const take = Math.min(left, wal.fk[id]);
      wal.fk[id] -= take;
      if (!wal.fk[id]) delete wal.fk[id];
      left -= take;
    }
    const q = !!data.q;
    const id = q ? 'fishball_q' : 'fishball';
    const n = q ? 2 : 1;
    wal.bk ??= {};
    wal.bk[id] = (wal.bk[id] ?? 0) + n;
    bump(q ? 'pasteQ' : 'paste');
    saveJson('players.json', players);
    console.log(`[打魚漿] ${player.name} ${q ? 'Q彈魚丸 ×2' : '魚丸 ×1'}`);
    ack?.({ ok: true, id, n, fk: wal.fk ?? {}, basket: wal.bk });
  });
  socket.on('buyFeed', (_d, ack) => {
    if (!player || !wal || !player.vid) return ack?.({ ok: false, reason: 'noWallet' });
    if (!isOpen({ from: BOAT_FROM })) return ack?.({ ok: false, reason: 'later' });
    if (wal.pc < FEED_PRICE) return ack?.({ ok: false, reason: 'poor', pc: wal.pc });
    if ((wal.bait ?? 0) >= 20) return ack?.({ ok: false, reason: 'bagFull' });
    wal.pc -= FEED_PRICE;
    wal.bait = (wal.bait ?? 0) + 1;
    bump('feed');
    saveJson('players.json', players);
    socket.emit('wallet', { pc: wal.pc, delta: -FEED_PRICE, reason: 'feed' });
    ack?.({ ok: true, pc: wal.pc, bait: wal.bait, feedLeft: Math.max(0, (wal.feedUntil ?? 0) - Date.now()) });
  });
  socket.on('useFeed', (_d, ack) => {
    if (!player || !wal || !player.vid) return ack?.({ ok: false });
    if (!(wal.bait > 0)) return ack?.({ ok: false, reason: 'none' });
    if (!['lake_dock', 'forest_main'].includes(roomId)) return ack?.({ ok: false, reason: 'place' });
    const now = Date.now();
    // 🛡️ 12/5：同一條連線 2 秒內重複撒只算第一次（前端魚餌選單重複送出的 bug，保險不多扣）
    if (now - (socket.data.feedAt ?? 0) < 2000) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.feedAt = now;
    if ((wal.feedUntil ?? 0) - now > FEED_MS * 2) return ack?.({ ok: false, reason: 'tooMany' });
    wal.bait--;
    wal.feedUntil = Math.max(now, wal.feedUntil ?? 0) + FEED_MS;
    wal.lure = null; // 作者 11/29：一次只有一種餌有效（撒魚飼料＝夜光餌、深水餌結束）
    bump('feedUse');
    saveJson('players.json', players);
    if (rkey) socket.to(rkey).emit('feedThrow', { id: socket.id }); // 旁邊的人也看到撒飼料
    ack?.({ ok: true, bait: wal.bait, feedLeft: wal.feedUntil - now });
  });

  // 🤝 河神大鯉魚（作者 11/20）：上鉤後釣的人送 coopStart，附近的人按「幫忙拉」→ 進度送給釣的人
  const coopMine = () => {
    const c = rkey ? coopRuns.get(rkey) : null;
    return c && c.fisher === socket.id ? c : null;
  };
  socket.on('coopStart', (_d, ack) => {
    if (!player || roomId !== 'forest_main' || !hooked || !FISH[hooked.fish]?.coop) return ack?.({ ok: false });
    const cur = coopRuns.get(rkey);
    if (cur && cur.fisher !== socket.id && Date.now() < cur.until) return ack?.({ ok: false, reason: 'busy' }); // 同一時間只有一場
    const c = { id: ++coopSeq, fisher: socket.id, fv: player.vid, name: player.name, until: Date.now() + COOP_SEC * 1000, taps: new Map() };
    coopRuns.set(rkey, c);
    io.to(rkey).emit('coop', { id: c.id, by: socket.id, name: c.name, left: COOP_SEC * 1000 });
    console.log(`[河神] ${player.name} 釣到河神大鯉魚，等大家幫忙（分流 ${chan.ch}）`);
    ack?.({ ok: true, id: c.id });
  });
  let coopTapAt = 0;
  socket.on('coopPull', (data = {}) => {
    const c = rkey ? coopRuns.get(rkey) : null;
    if (!player || !c || c.id !== Number(data.id) || c.fisher === socket.id || Date.now() > c.until) return;
    const now = Date.now();
    if (now - coopTapAt < 90) return; // 一秒最多算 11 下
    coopTapAt = now;
    const e = c.taps.get(socket.id) ?? { n: 0, vid: player.vid, name: player.name };
    e.n++;
    c.taps.set(socket.id, e);
    io.to(c.fisher).emit('coopPush', { id: c.id, n: 1, name: player.name });
  });
  // 釣的人送進度給大家看（一秒幾次）
  socket.on('coopProg', (data = {}) => {
    const c = coopMine();
    if (!c) return;
    socket.to(rkey).emit('coopProg', { id: c.id, p: num(data.p, 0, 1, 0), helpers: [...c.taps.values()].filter((e) => e.n >= COOP_MIN_TAPS).map((e) => e.name) });
  });
  socket.on('coopStop', () => {
    const c = coopMine();
    if (!c) return;
    coopRuns.delete(rkey);
    io.to(rkey).emit('coopEnd', { id: c.id, ok: false, name: c.name });
  });

  // 🪨 打水漂（作者 11/20，11/27 開）：前端送力道 p（0～1），伺服器算跳幾下；每天 10 顆、今天排行前 5
  socket.on('skipInfo', (_d, ack) => {
    const d = dayKey();
    const sk = wal?.sk?.d === d ? wal.sk : { n: 0, best: 0 };
    ack?.({ ok: true, open: isOpen({ from: RIVER_FROM }), left: Math.max(0, (player?.vid ? skipMax(player.vid) : SKIP_PER_DAY) - sk.n), best: sk.best, top: skipTop() });
  });
  let lastSkip = 0;
  socket.on('skipThrow', (data = {}, ack) => {
    if (!player || !wal || roomId !== 'forest_main') return ack?.({ ok: false, reason: 'place' });
    if (!isOpen({ from: RIVER_FROM })) return ack?.({ ok: false, reason: 'later' });
    const now = Date.now();
    if (now - lastSkip < 1500) return ack?.({ ok: false, reason: 'tooFast' });
    lastSkip = now;
    const d = dayKey();
    if (wal.sk?.d !== d) wal.sk = { d, n: 0, best: 0 };
    const skMax = skipMax(player.vid); // 🪨 河畔同樂日：任務還沒做完多 3 顆
    if (wal.sk.n >= skMax) return ack?.({ ok: false, reason: 'none' });
    wal.sk.n++;
    const b = skipBounces(num(data.p, 0, 1, 0));
    const pb = b > wal.sk.best;
    wal.sk.best = Math.max(wal.sk.best, b);
    let gain = 0;
    if (b >= SKIP_GOOD) (gain = 1), award(1, 'skip');
    // 今天排行：一人一筆（最好的那次）
    skipTop();
    const L = skipBoard.list;
    const mine = L.find((e) => e.vid === player.vid);
    let boardChanged = false;
    if (mine ? b > mine.b : L.length < 5 || b > L[L.length - 1].b) {
      if (mine) [mine.b, mine.name] = [b, player.name];
      else L.push({ name: player.name, vid: player.vid, b });
      L.sort((x, y) => y.b - x.b);
      L.length = Math.min(L.length, 5);
      boardChanged = L.some((e) => e.vid === player.vid);
    }
    if (boardChanged) io.emit('skipBoard', { top: skipTop() }), saveJson('totals.json', totals);
    saveJson('players.json', players);
    bump('skip');
    if (b >= 5) chal('skip5'); // 📒
    socket.to(rkey).emit('skip', { id: socket.id, b, x: +player.x.toFixed(2), z: +player.z.toFixed(2), ry: +player.ry.toFixed(3) });
    ack?.({ ok: true, b, gain, left: Math.max(0, skipMax(player.vid) - wal.sk.n), best: wal.sk.best, pb, top: skipTop() });
  });
  // 🦆 迷你小鴨：餵一樣蔬菜或果實（採集籃扣 1 個），跟著走 3 分鐘；一天 3 次；第一次 +3
  socket.on('duckFeed', (_d, ack) => {
    if (!player || !wal || roomId !== 'forest_main') return ack?.({ ok: false, reason: 'place' });
    if (!isOpen({ from: RIVER_FROM })) return ack?.({ ok: false, reason: 'later' });
    const now = Date.now();
    if ((player.dk ?? 0) > now) return ack?.({ ok: false, reason: 'already', until: player.dk });
    const d = dayKey();
    if (wal.dk?.d !== d) wal.dk = { d, n: 0 };
    if (wal.dk.n >= DUCK_PER_DAY) return ack?.({ ok: false, reason: 'full' });
    // 蔬菜或果實：挑數量最多、最常見的那個
    const pick = Object.entries(wal.bk ?? {})
      .filter(([id, n]) => n > 0 && ['veg', 'fruit'].includes(materialOf(id)?.type))
      .sort((a, b) => (materialOf(a[0]).rarity ?? 1) - (materialOf(b[0]).rarity ?? 1) || b[1] - a[1])[0];
    if (!pick) return ack?.({ ok: false, reason: 'noFood' });
    wal.bk[pick[0]]--;
    wal.dk.n++;
    player.dk = now + DUCK_MS;
    let gain = 0;
    if (!wal.duckFirst) (wal.duckFirst = 1), (gain = DUCK_FIRST_GAIN), award(gain, 'duck');
    // 🥚 12/15 作者：餵完偶爾下一顆鴨蛋（每人每天最多 1 顆）
    let egg = false;
    if (!wal.dk.e && Math.random() < DUCK_EGG_CHANCE) {
      wal.dk.e = 1;
      wal.bk = { ...(wal.bk ?? {}), duck_egg: (wal.bk?.duck_egg ?? 0) + 1 };
      egg = true;
      bump('duckEgg');
    }
    saveJson('players.json', players);
    bump('duck');
    chal('duck'); // 📒
    io.to(rkey).emit('duck', { id: socket.id, until: player.dk });
    ack?.({ ok: true, item: pick[0], until: player.dk, left: DUCK_PER_DAY - wal.dk.n, gain, egg, basket: wal.bk });
  });

  // 🎣 魚由伺服器決定：浮標落水時前端來要一條魚（記下魚種、尺寸、時間），拉起來成功時才照這條算
  // 前端不能自己說釣到什麼魚（以前可以用主控台一直送「釣到傳說魚」）
  let hooked = null; // { fish, size, at }
  let lastRoll = 0;
  let lastCatch = 0;
  socket.on('fishRoll', (d, ack) => {
    // 🚧 12/30 他的畫面在湖邊、伺服器以為他在營火（換地方沒換成）：跟他說，前端會自己接回去
    if (player && ROOM_DEFS[d?.at] && d.at !== roomId) return ack?.({ ok: false, reason: 'where', at: roomId });
    if (!player || (roomId !== 'lake_dock' && roomId !== 'forest_main')) return ack?.({ ok: false, reason: 'place' });
    const now = Date.now();
    if (now - lastRoll < FISH_ROLL_GAP) return ack?.({ ok: false, reason: 'tooFast', wait: FISH_ROLL_GAP - (now - lastRoll) });
    lastRoll = now;
    // 🎣 12/11 空軍司令：上一竿要了魚卻沒釣起來（太早拉、線斷、收竿）
    if (hooked && wal) {
      wal.cnt ??= {};
      wal.cnt.miss = (wal.cnt.miss ?? 0) + 1;
      if (wal.cnt.miss === 50 || wal.cnt.miss === 200) titles.check(socket, wal);
    }
    const place = roomId === 'lake_dock' ? 'lake' : 'pond';
    const m = miniNow();
    const fb = activeBuff(wal?.buff);
    const today = todaySpecial(); // 📅 今日限定：某種魚特別好釣、週六異色魚比較多
    const onBoat = !!boatNow(); // ⛵ 坐在船上：船釣限定魚、稀有魚多一點
    const feed = (wal?.feedUntil ?? 0) > now; // 🐟 特殊魚飼料
    const hr = taipeiHour();
    // 🔥 營火河畔（作者 11/20，11/27 開）：火越旺稀有魚越多；超旺時火光魚才出來
    // 作者 11/20：稀有魚加成不要疊太多 → 好運料理、營火只算比較高的那個；坐船另外 ×1.3；魚飼料改成「上鉤比較快」（不改機率）
    const fireOn = place === 'pond' && isOpen({ from: RIVER_FROM });
    const fr = fireOn ? chan.fuel / MAX_FUEL : 0;
    const fireMul = fr >= 0.75 ? 1.6 : fr >= 0.4 ? 1.3 : 1;
    let lure = wal?.lure && wal.lure.until > now ? wal.lure.k : ''; // 🪱 特殊魚餌（作者 11/29）
    if (m?.kind === 'fish') lure = ''; // 作者 11/29：釣魚大賽期間特殊魚餌都沒效果（只能用原本加快上鉤的魚飼料）
    const night = hr >= 18 || hr < 6;
    const luck = Math.max(fb?.k === 'fish' ? fb.v : 1, fireMul) * (onBoat ? BOAT_LUCK : 1) * (lure === 'glow' ? glowMul(night) : lure === 'bug' ? BUG_BAIT.mul : 1); // 🐛 活餌 ×1.2
    const pity = open1204() && m?.kind !== 'fish' && (wal?.pity ?? 0) >= PITY_N; // 🍀 保底
    const first = !!wal && !wal.kid && !Object.keys(wal.dex ?? {}).length; // 🌱 12/31 新手任務還沒做完、一條魚都沒釣過 → 第一條保證是好拉的魚
    let fish = rollFish({ first, minRarity: pity ? 4 : 0, place, event: !!eventInfo().active, contest: m?.kind === 'fish', luck, boost: today.fish, boat: onBoat, night: hr >= 18 || hr < 6, open: isOpen, fire: fireOn && fr >= 0.75, rod: rodTier(wal?.rod) }); // 🎣 吃了「釣魚好運」：稀有魚機率變高
    if (process.env.COOP_TEST === '1' && place === 'pond') fish = FISH.findIndex((f) => f.coop);
    if (process.env.FISH_TEST) fish = FISH.findIndex((f) => f.shape === process.env.FISH_TEST); // 本機測試：FISH_TEST=ray 每竿都是那條（用 shape 指定；Render 不要設） // 本機測試：營火河畔每竿都是河神大鯉魚（Render 不要設）
    const perk = rodPerk(wal?.rod, m?.kind === 'fish'); // 🎣 好釣竿的小加成（釣魚大賽中沒有）
    const shiny = canShiny(FISH[fish]) && Math.random() < (Number(process.env.SHINY_TEST) || SHINY_CHANCE * (today.shiny ? SHINY_DAY_MULT : 1) * (perk?.shiny ?? 1)); // ✨ 異色魚（本機測試：SHINY_TEST=1 每條都是異色；Render 不要設）
    hooked = { fish, size: rollSize(fish, lure === 'deep' ? DEEP_SIZE_POW : 1.6), at: now, shiny, fast: feed, boat: onBoat, quick: perk?.wait ?? 0, pity: pity && FISH[fish].rarity >= 4 }; // fast：🐟 撒了魚飼料，上鉤比較快；boat：📒 船上釣的
    // ♻️ 12/11 玩家回報「釣到顯示玻璃瓶、袋子裡是別的」：垃圾在這裡就決定是哪一件，卡片、舉著的模型、垃圾袋都用同一件
    if (FISH[fish].junk) hooked.trash = junkTrashId(FISH[fish]);
    ack?.({ ok: true, fish, size: hooked.size, shiny, trash: hooked.trash });
  });
  // 釣到魚：全場公告＋湖畔排行（只收湖畔房間；一定要先有伺服器給的魚，而且要過了最少的時間）
  socket.on('catch', (data = {}) => {
    if (!player || (roomId !== 'lake_dock' && roomId !== 'forest_main')) return; // 湖畔或營火河畔
    const now = Date.now();
    if (!hooked || Number(data.fish) !== hooked.fish || now - hooked.at < (hooked.fast ? 2500 : FISH_MIN_MS) * (1 - (hooked.quick ?? 0)) || now - lastCatch < 3000) return; // 🎣 好釣竿等比較短，最短時間也跟著縮
    lastCatch = now;
    const fish = hooked.fish;
    const shiny = !!hooked.shiny;
    let size = hooked.size;
    // 浮標一沉就拉的漂亮時機：魚大一點（和前端同一個算法）
    if (data.perfect && !FISH[fish].junk) size = Math.min(FISH[fish].max, Math.round(size * 1.15) + 1);
    // 🤝 河神大鯉魚：幫忙的人每人 +5（作者 11/22：自己一個人也拉得上來，只是要按很快；原本沒人幫忙就不算，釣魚大賽的排行也沒更新）
    const onBoatCatch = !!hooked.boat;
    if (FISH[fish].coop) {
      const c = coopRuns.get(rkey);
      const helpers = c && c.fisher === socket.id ? [...c.taps.values()].filter((e) => e.n >= COOP_MIN_TAPS) : [];
      for (const e of helpers) if (e.vid) questEv(e.vid, 'coop'); // 📒 幫別人拉河神
      if (c && c.fisher === socket.id) {
        coopRuns.delete(rkey);
        for (const e of helpers) if (e.vid) giveTo(e.vid, COOP_GAIN, 'coop');
        io.to(rkey).emit('coopEnd', { id: c.id, ok: true, name: c.name, helpers: helpers.map((e) => e.name) });
      }
      bump('coop');
    }
    // 🍀 保底計數：★4 以上歸零，其他（含垃圾）+1
    const wasPity = !!hooked.pity;
    if (wal && open1204()) {
      wal.pity = FISH[fish].rarity >= 4 && !FISH[fish].junk ? 0 : (wal.pity ?? 0) + 1;
      if (wasPity) socket.emit('pity', { fish, n: PITY_N });
    }
    const junkTrash = hooked.trash; // ♻️ 拋竿時決定好的那件垃圾
    hooked = null; // 同一竿只能領一次
    // 👑 每條魚的全營地最大紀錄（作者 12/1：湖畔排行看板「👑 每條魚」；只算伺服器發的魚，不算 dexSync 補的）
    let fishRec = false;
    if (!JUNK.has(fish) && size > (totals.frec?.[fish]?.s ?? 0)) {
      totals.frec ??= {};
      fishRec = !!totals.frec[fish]; // 打破別人的紀錄才公告（第一次有人釣到不算）
      totals.frec[fish] = { s: size, n: player.name, v: player.vid, at: now };
      saveJson('totals.json', totals);
      if (fishRec && FISH[fish].rarity >= 3 && isOpen({ from: '2026-12-04' })) pushNews('fishRec', { name: player.name, fish, size });
    }
    // 🏆 每週最大魚：每人只留這週最大的一條
    if (!JUNK.has(fish) && open1204() && player.vid) {
      wkRoll();
      const L = totals.wk.list;
      const mine = L.find((r) => r.v === player.vid);
      if (!mine || size > mine.s) {
        if (mine) Object.assign(mine, { n: player.name, f: fish, s: size, at: now });
        else L.push({ v: player.vid, n: player.name, f: fish, s: size, at: now });
        L.sort((a, b) => b.s - a.s || a.at - b.at);
        if (L.length > 50) L.length = 50;
        saveJson('totals.json', totals);
      }
    }
    let rank = null;
    if (!JUNK.has(fish)) {
      shared.board.push({ name: player.name, v: player.vid, fish, size, at: now });
      shared.board.sort((a, b) => b.size - a.size);
      shared.board = shared.board.slice(0, BOARD_MAX);
      const i = shared.board.findIndex((r) => r.at === now && r.name === player.name);
      if (i >= 0) {
        rank = i + 1;
        saveJson('board.json', shared.board);
        emitAllChannels('lake_dock', 'board', { board: boardAll() });
        emitAllChannels('forest_main', 'board', { board: boardAll() });
      }
    }
    bump('fish');
    if (!JUNK.has(fish)) chal('fish'), spiritGain('fish'), snowHelp(); // ⛄ B 釣到魚順便幫雪人
    // 🎯 每週懸賞魚
    const bty = !JUNK.has(fish) ? bountyCatch(player.vid, fish, size) : null;
    if (bty) socket.emit('bounty', bty);
    // 📒 任務本：★3 以上、船上釣、船釣限定
    if (!JUNK.has(fish) && FISH[fish].rarity >= 3) chal('fishRare');
    if (!JUNK.has(fish) && onBoatCatch) chal('boatFish');
    if (FISH[fish].boat) chal('boatOnly');
    // 🌰 釣魚松果：★2、★3 每天前 N 條照算（營火時間加倍），之後每條固定 1 顆；★1、★4 以上一直照算、不算條數
    //   12/10 玩家建議：原本每一條都算條數，★1（本來就 1 顆）和 ★4 以上（一直照算）白白佔掉名額 → 只算 ★2、★3
    {
      const gain = catchGain(FISH[fish]);
      if (gain > 0 && wal) {
        const d = dayKey();
        if (wal.fday !== d) [wal.fday, wal.fn] = [d, 0];
        const r = FISH_RARITY[fish];
        if (r !== 2 && r !== 3) award(gain, 'fish');
        else {
          wal.fn = (wal.fn ?? 0) + 1;
          const full = passTier(wal)?.fish ?? FREE.fish; // 照價算的條數：免費 30、小營火 40、星空 50
          // 🎣 作者 12/12「顯示目前釣魚條數」：★2、★3 的松果提示後面寫今天照價還剩幾條（fl）
          if (wal.fn <= full) award(gain, 'fish', false, { fl: full - wal.fn });
          else award(1, wal.fn === full + 1 ? 'fishCap' : 'fish', true, { fl: 0 });
        }
      }
    }
    // ♻️ 釣到垃圾：順手放進垃圾袋（湖裡會釣到的種類很多，不只漂流瓶和罐頭）
    if (JUNK.has(fish) && wal) {
      (wal.cnt ??= {}).junk = (wal.cnt.junk ?? 0) + 1; // 🏅 12/7 作者：岸邊、船上釣起垃圾幾次（好笑稱號；推上去之後才開始算；catch 最後會檢查稱號）
      const id = TRASH_BY_ID[junkTrash] ? junkTrash : junkTrashId(FISH[fish]); // 跟畫面上顯示的同一件（12/11 修：原本這裡另外抽一次，所以對不起來）
      const r = gotTrash(wal, player.vid, id);
      if (r.gain) award(r.gain, 'trash');
      socket.emit('trashGot', { id, ...r, ...trashView(wal) });
    }
    // 🧊 11/19 料理鍋：釣到的魚放進保冷箱（可以拿去煮），也記下每種魚釣到幾次（解鎖隱藏食譜）
    if (wal && !JUNK.has(fish)) {
      wal.fk ??= {};
      if (FISH[fish].keep !== false) wal.fk[fish] = Math.min(FISH_KEEP_CAP, (wal.fk[fish] ?? 0) + 1); // ⛵ 鯊魚、海豹、藍鯨寶寶：放回湖裡，不能煮
      wal.fc ??= {};
      wal.fc[fish] = (wal.fc[fish] ?? 0) + 1;
    }
    // 🐳 釣到藍鯨寶寶：送藍鯨帳篷（小舖買不到）
    if (FISH[fish].shape === 'whale' && player.vid) {
      const h = (homes[player.vid] ??= newHome());
      h.shapes ??= ['bell'];
      if (!h.shapes.includes('whale')) {
        h.shapes.push('whale');
        saveJson('homes.json', homes);
        socket.emit('whaleTent', { tent: !!h.tent });
        console.log(`[藍鯨帳篷] ${player.name}`);
      }
    }
    // 📖 魚類圖鑑：第一次釣到這種魚就收錄、送松果；全部收集完再送一份大禮
    if (wal && !JUNK.has(fish)) { // 作者 11/29：雜物不算魚類圖鑑（放進垃圾袋）
      wal.dex ??= {};
      const first = !(fish in wal.dex);
      if (size > (wal.dex[fish] ?? 0)) (wal.dexAt ??= {})[fish] = dayKey(); // 🐟 最大紀錄是哪天釣的（做標本寫日期）
      wal.dex[fish] = Math.max(wal.dex[fish] ?? 0, size);
      const count = Object.keys(wal.dex).filter((k) => isDexFish(FISH[k])).length; // 🗓️ 每月限定、⛵ 船釣限定、雜物都不算
      let bonus = 0;
      if (count >= DEX_TOTAL && !wal.dexDone) {
        // 全收集（雜物拿掉後，之前已經釣齊的人下一竿也會補到）
        wal.dexDone = true;
        bonus = DEX_BONUS;
        award(bonus, 'dex');
      }
      if (first || bonus) {
        const gain = first ? dexGain(FISH[fish]) : 0;
        if (gain) award(gain, 'dex');
        socket.emit('dex', { fish, gain, bonus, count, total: DEX_TOTAL, dex: dexView(wal) });
      }
      // ✨ 異色圖鑑：第一次釣到這種的異色 +10；全部（每月限定的不算）收集完 +500
      if (shiny) {
        wal.shiny ??= {};
        const firstS = !(fish in wal.shiny);
        wal.shiny[fish] = Math.max(wal.shiny[fish] ?? 0, size);
        bump('shiny');
        if (firstS) {
          award(SHINY_DEX_GAIN, 'dex');
          const count = Object.keys(wal.shiny).filter((k) => !isLimitedFish(FISH[k])).length;
          let bonus = 0;
          if (count >= SHINY_TOTAL && !wal.shinyDone) {
            wal.shinyDone = true;
            bonus = SHINY_BONUS;
            award(bonus, 'dex');
          }
          socket.emit('shinyDex', { fish, gain: SHINY_DEX_GAIN, bonus, count, total: SHINY_TOTAL, shiny: wal.shiny });
        }
      }
      saveJson('players.json', players);
    }
    // 釣魚大賽：記下每人最大的一條，名次有變就廣播
    const mini = miniNow();
    if (mini?.kind === 'fish' && !JUNK.has(fish) && socket.data.vid) {
      const prev = miniRun.best.get(socket.data.vid);
      if (!prev || size > prev.size) {
        miniRun.best.set(socket.data.vid, { name: player.name, fish, size });
        io.emit('miniBoard', { top: miniTop() });
      }
    }
    // 湖畔即時動態：所有分流、所有地點都看得到（垃圾不算）
    // 作者 11/24（玩家：別人釣魚的通知一直跑，畫面太滿）：上方即時動態只跑 ★4 以上、異色、上排行的（作者 11/24：4 星以上再跟大家說）
    if (!JUNK.has(fish) && ((FISH[fish]?.rarity ?? 0) >= 4 || shiny || rank)) pushNews('fish', { fish, size, rank, ...(shiny ? { shiny: 1 } : {}) });
    // 📣 五星魚與傳說之魚：整個伺服器（所有分流、所有地點）跳出大公告
    if (FISH_RARITY[fish] >= 5 || shiny) io.emit('bigCatch', { name: player.name, fish, size, ch: chan.ch, place: roomId, shiny });
    if (wal) titles.check(socket, wal); // 🏅 圖鑑大師、魚王獵人、流星、異色、破靴收藏家 // ✨ 異色魚也全營地公告
    io.to(rkey).emit('caught', { id: socket.id, name: player.name, fish, size, rank, shiny });
    // 🍾 撈到漂流瓶：一半機會裡面有別人寫的信
    if (FISH[fish].junk === 'bottle' && FISH[fish].glass) { // 作者 11/23：只有玻璃的「漂流瓶」裡面有信，寶特瓶沒有
      const b = Math.random() < 0.5 ? pickBottle(socket.data.vid) : null;
      // 🍾 作者 11/29「釣到漂流瓶，但沒有跳出信」：空瓶子也講一聲（原本什麼都沒有，以為壞掉）
      if (!b) setTimeout(() => socket.emit('bottleEmpty', {}), 1600);
      if (b) {
        b.read = (b.read ?? 0) + 1;
        (b.rv ??= []).push(socket.data.vid); // 誰讀過（不會再撈到同一封）
        if (b.rv.length > 200) b.rv.shift();
        saveBottles();
        setTimeout(() => socket.emit('bottleLetter', { k: b.k, text: b.text, name: liveName(b.v, b.name), hearted: (b.hv ?? []).includes(socket.data.vid), replied: (b.rp ?? []).includes(socket.data.vid) }), 1600);
      }
    }
  });
  // 🍾 寫一封漂流瓶（湖畔碼頭、營火河畔）
  socket.on('bottleThrow', (data = {}, ack) => {
    if (!player?.vid || !wal) return ack?.({ ok: false });
    if (roomId !== 'lake_dock' && roomId !== 'forest_main') return ack?.({ ok: false, reason: 'where' });
    if (banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const text = String(data.text ?? '').replace(/\s+/g, ' ').trim().slice(0, BOTTLE_LEN);
    if (text.length < 2) return ack?.({ ok: false, reason: 'short' });
    const d = dayKey();
    if (wal.btd?.d !== d) wal.btd = { d, n: 0 };
    if (wal.btd.n >= BOTTLE_PER_DAY) return ack?.({ ok: false, reason: 'limit' });
    if (wal.pc < BOTTLE_PRICE) return ack?.({ ok: false, reason: 'poor' });
    wal.pc -= BOTTLE_PRICE;
    wal.btd.n++;
    socket.emit('wallet', { pc: wal.pc, delta: 0 });
    bottles.push({ k: ++bottleSeq, v: player.vid, name: player.name, text, at: Date.now(), hearts: 0, hv: [], rep: [], read: 0 });
    saveBottles();
    saveJson('players.json', players);
    bump('bottle');
    console.log(`[漂流瓶] ${player.name}：${text}`);
    io.to(rkey).emit('bottleSplash', { id: socket.id });
    ack?.({ ok: true, left: BOTTLE_PER_DAY - wal.btd.n });
  });
  // 🛒 熊老闆（作者 11/30）：今天收什麼、我有幾個、今天換了幾顆
  const merView = () => {
    const d = dayKey();
    const sold = wal?.mer?.d === d ? wal.mer.pc : 0;
    const wants = merchantWants().map((w) => {
      const [bag, k] = wal ? merBag(w, wal) : [{}, w.id];
      return { ...w, have: bag[k] ?? 0 };
    });
    // 🫧 12/18 作者：熊老闆一直高價收珍珠（不算每天上限；潮間帶開了、身上有珍珠才列）
    if (tideOpen() && (wal?.bk?.tl_pearl ?? 0) > 0) wants.push({ id: 'tl_pearl', icon: '🫧', zh: '珍珠', price: PEARL_PRICE, have: wal.bk.tl_pearl, vip: true });
    const fishN = Object.values(wal?.fk ?? {}).reduce((a, n) => a + n, 0);
    const dishN = Object.entries(wal?.dish ?? {}).reduce((a, [id, n]) => a + (DISH_BY_ID[id]?.dark ? 0 : n), 0);
    const today = merTradeToday().id;
    const mon = merMonthly();
    const can = (x) => canMake(wal?.bk ?? {}, x.need) && fishN >= (x.fish ?? 0) && dishN >= (x.dish ?? 0);
    const got = wal?.merGot ?? {};
    const pool = merPool();
    // 📋 每日委託：今天那款（和本月限定）都換過了才出現
    const job = merJobToday();
    let jobOpen = !!got[today] && (!mon || !!got[mon.id]);
    // 🐻 1/1 起：本週新貨＋舊貨架（merWeekly.js）
    const md = merDay();
    let week = null;
    if (merWeekOn(md)) {
      const news = merNews(md);
      const left = merOldLeft(wal, md);
      week = {
        wk: merWeekKey(md), oldMax: OLD_PER_WEEK, oldLeft: left,
        news: news.map((x) => ({ id: x.id, got: !!got[x.id], ok: !got[x.id] && can(x) })),
        old: merOldShelf(md).map((x) => ({ id: x.id, got: !!got[x.id], ok: !got[x.id] && left > 0 && can(x) })),
        sets: MER_SETS.filter((st) => !st.from || md >= st.from).map((st) => ({ id: st.id, got: !!got[st.id], n: st.of.filter((id) => got[id]).length, of: st.of.length })),
      };
      jobOpen = news.every((x) => got[x.id]); // 這週新貨換過了（這週沒有新貨就一直開著）
    }
    return {
      week,
      ok: true, wants, sold, cap: MER_CAP, pc: wal?.pc ?? 0, basket: wal?.bk ?? {}, fishN, dishN, today,
      trades: pool.map((x) => ({ id: x.id, got: !!got[x.id], ok: x.id === today && !got[x.id] && can(x) })),
      monthly: mon ? { id: mon.id, got: !!got[mon.id], ok: !got[mon.id] && can(mon) } : null,
      bonus: { id: MER_BONUS, got: !!got[MER_BONUS], n: MER_TRADES.filter((x) => got[x.id]).length, of: MER_TRADES.length },
      job: jobOpen ? { ...job, done: wal?.merJob === dayKey(), ok: wal?.merJob !== dayKey() && can(job) } : null,
      enn: enn.matView(wal), // 🏮 1/14 起：緣日手作的限量材料（祭典紅布、金箔紙）
      sea: isOpen({ from: '2026-12-20' }) ? { n: seaBoxItems(wal?.bk, materialOf).reduce((a, x) => a + x[1], 0), need: SEABOX_N, done: wal?.merSea === weekKey(dayKey()), first: !wal?.merGot?.[SEABOX_FURN], furn: SEABOX_FURN } : null, // 🧺 12/19 海鮮箱
    };
  };
  // 拿走材料＋魚＋料理（魚和料理從堆最多的開始拿；黑暗料理不收）
  const merTake = (x) => {
    takeMaterials(wal.bk, x.need);
    let dl = x.dish ?? 0;
    for (const id of Object.keys(wal.dish).filter((id) => !DISH_BY_ID[id]?.dark).sort((a, b) => wal.dish[b] - wal.dish[a])) {
      if (dl <= 0) break;
      const k = Math.min(dl, wal.dish[id]);
      wal.dish[id] -= k;
      if (!wal.dish[id]) delete wal.dish[id];
      dl -= k;
    }
    let left = x.fish ?? 0;
    for (const id of Object.keys(wal.fk).sort((a, b) => wal.fk[b] - wal.fk[a])) {
      if (left <= 0) break;
      const k = Math.min(left, wal.fk[id]);
      wal.fk[id] -= k;
      if (!wal.fk[id]) delete wal.fk[id];
      left -= k;
    }
  };
  const merEnough = (x) => {
    const fishN = Object.values(wal.fk).reduce((a, n) => a + n, 0);
    const dishN = Object.entries(wal.dish).reduce((a, [id, n]) => a + (DISH_BY_ID[id]?.dark ? 0 : n), 0);
    return canMake(wal.bk, x.need) && fishN >= (x.fish ?? 0) && dishN >= (x.dish ?? 0);
  };
  const merNear = () => {
    const m = chan?.merchant?.n;
    return !!(m && player && m.room === roomId && Math.hypot(player.x - m.x, player.z - m.z) < MER_NEAR + 1.5); // 位置有延遲，放寬一點
  };
  socket.on('merEnn', (data = {}, ack) => {
    const r = enn.matBuy(socket, wal, data, merNear());
    ack?.(r.ok ? { ...r, ...merView() } : r);
  });
  socket.on('merInfo', (data, ack) => {
    if (!wal) return ack?.({ ok: false });
    ack?.(merView());
  });
  socket.on('merSell', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    if (!merNear()) return ack?.({ ok: false, reason: 'far' });
    if (data.id === 'tl_pearl') {
      // 🫧 珍珠：一直收、不算每天上限
      const have = wal.bk?.tl_pearl ?? 0;
      const n = Math.min(Math.max(1, Math.floor(Number(data.n) || 1)), have);
      if (!tideOpen() || n <= 0) return ack?.({ ...merView(), ok: false, reason: 'none' });
      wal.bk.tl_pearl -= n;
      if (!wal.bk.tl_pearl) delete wal.bk.tl_pearl;
      award(n * PEARL_PRICE, 'merchant', true);
      console.log(`[熊老闆] ${player.name} 賣了珍珠 ×${n}`);
      return ack?.({ ...merView(), sold1: n, gain: n * PEARL_PRICE, basket: wal.bk ?? {}, dishes: wal.dish ?? {}, tbag: wal.tbag ?? {}, fk: wal.fk ?? {} });
    }
    const w = merchantWants().find((x) => x.id === data.id);
    if (!w) return ack?.({ ok: false, reason: 'not' });
    const d = dayKey();
    if (wal.mer?.d !== d) wal.mer = { d, pc: 0 };
    const room = Math.floor((MER_CAP - wal.mer.pc) / w.price);
    if (room <= 0) return ack?.({ ...merView(), ok: false, reason: 'cap' });
    const [bag, k] = merBag(w, wal);
    const n = Math.min(Math.max(1, Math.floor(Number(data.n) || 1)), bag[k] ?? 0, room);
    if (n <= 0) return ack?.({ ...merView(), ok: false, reason: 'none' });
    bag[k] -= n;
    if (!bag[k]) delete bag[k];
    const gain = n * w.price;
    wal.mer.pc += gain;
    award(gain, 'merchant', true);
    ack?.({ ...merView(), sold1: n, gain, basket: wal.bk ?? {}, dishes: wal.dish ?? {}, tbag: wal.tbag ?? {}, fk: wal.fk ?? {} });
  });
  // 🔄 以物易物（作者 12/2）：採集籃的東西＋保冷箱的魚 → 熊老闆限定擺飾（放進帳篷的家具）
  socket.on('merTrade', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (!merNear()) return ack?.({ ok: false, reason: 'far' });
    const x = MER_TRADE_BY_ID[String(data.id ?? '')];
    if (!x) return ack?.({ ok: false, reason: 'unknown' });
    const h = homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    wal.bk ??= {};
    wal.fk ??= {};
    wal.dish ??= {};
    const md = merDay();
    const weekly = merWeekOn(md);
    const isNew = weekly && merNews(md).some((y) => y.id === x.id);
    const isOld = weekly && !isNew && merOldShelf(md).some((y) => y.id === x.id);
    const isMon = !weekly && merMonthly()?.id === x.id;
    if (weekly ? !isNew && !isOld : x.id !== merTradeToday().id && !isMon) return ack?.({ ...merView(), ok: false, reason: 'notToday' }); // 1/1 前：每天只擺 1 款（本月限定整個月都能換）
    if (wal.merGot?.[x.id]) return ack?.({ ...merView(), ok: false, reason: 'got' }); // 同一款每人 1 個
    if (isOld && merOldLeft(wal, md) <= 0) return ack?.({ ...merView(), ok: false, reason: 'oldFull' }); // 舊貨每週最多 2 款
    if (!merEnough(x)) return ack?.({ ...merView(), ok: false, reason: 'need' });
    merTake(x);
    (wal.merGot ??= {})[x.id] = 1;
    h.inv[x.id] = (h.inv[x.id] ?? 0) + 1;
    if (isOld) {
      const wk = merWeekKey(md);
      wal.merOld = { w: wk, n: (wal.merOld?.w === wk ? wal.merOld.n : 0) + 1 };
    }
    // 🏅 收齊一組送隱藏獎勵：基本 5 款 → 金招牌；🏮 招財熊老闆 4 件 → 金燈籠
    let bonus = null;
    for (const st of MER_SETS) {
      if (wal.merGot[st.id] || !st.of.every((id) => wal.merGot[id])) continue;
      wal.merGot[st.id] = 1;
      h.inv[st.id] = (h.inv[st.id] ?? 0) + 1;
      bonus = st.id;
    }
    saveJson('players.json', players);
    saveJson('homes.json', homes);
    bump('merTrade');
    console.log(`[熊老闆交換] ${player.name} 換到 ${x.id}${isOld ? '（舊貨）' : ''}${bonus ? ` ＋${bonus}` : ''}`);
    ack?.({ ...merView(), traded: x.id, bonusGot: bonus, home: publicHome(h), basket: wal.bk, fk: wal.fk, dishes: wal.dish });
  });
  // 📋 熊老闆的委託（作者 12/2）：每天 1 次，送 1 包魚餌（背包滿了就不能交）
  socket.on('merJob', (data = {}, ack) => {
    if (!wal || !player) return ack?.({ ok: false });
    if (!merNear()) return ack?.({ ok: false, reason: 'far' });
    wal.bk ??= {};
    wal.fk ??= {};
    wal.dish ??= {};
    const v = merView();
    if (!v.job) return ack?.({ ...v, ok: false, reason: 'notYet' });
    if (v.job.done) return ack?.({ ...v, ok: false, reason: 'done' });
    const job = merJobToday();
    if (!merEnough(job)) return ack?.({ ...v, ok: false, reason: 'need' });
    const have = wal.lures?.[job.lure] ?? 0;
    if (have >= LURE_BAG_MAX) return ack?.({ ...v, ok: false, reason: 'bagFull' });
    merTake(job);
    wal.lures = { ...(wal.lures ?? {}), [job.lure]: have + 1 };
    wal.merJob = dayKey();
    saveJson('players.json', players);
    bump('merJob');
    ack?.({ ...merView(), jobDone: job.lure, lures: wal.lures, basket: wal.bk, fk: wal.fk, dishes: wal.dish });
  });
  // 🌊 12/19 放生水母（作者：海鮮的去處 3）：晚上 6 點～早上 6 點在湖畔放生 → 湖面多一顆會飄的光點，同分流的人都看得到，天亮（早上 6 點）消失；一晚最多 GLOW_MAX 顆
  socket.on('jellyFree', (data = {}, ack) => {
    if (!wal || !player?.vid || !chan) return ack?.({ ok: false });
    if (roomId !== 'lake_dock') return ack?.({ ok: false, reason: 'place' });
    if (!nightWaterOn()) return ack?.({ ok: false, reason: 'day' });
    const now = Date.now();
    if (now - (socket.data.jfAt ?? 0) < 1200) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.jfAt = now;
    wal.bk ??= {};
    let id = String(data.id ?? '');
    if (!(wal.bk[id] > 0) || materialOf(id)?.type !== 'jelly')
      id = Object.keys(wal.bk).filter((k) => wal.bk[k] > 0 && materialOf(k)?.type === 'jelly').sort((a, b) => wal.bk[b] - wal.bk[a])[0];
    if (!id) return ack?.({ ok: false, reason: 'none' });
    wal.bk[id]--;
    if (!wal.bk[id]) delete wal.bk[id];
    const tp = now + 8 * 3600e3;
    let six = Math.floor(tp / 86400e3) * 86400e3 + 6 * 3600e3;
    if (tp >= six) six += 86400e3;
    const until = six - 8 * 3600e3;
    chan.lakeGlow = (chan.lakeGlow ?? []).filter((g) => g.until > now);
    if (chan.lakeGlow.length >= GLOW_MAX) chan.lakeGlow.shift();
    let gx = Math.max(-14, Math.min(14, (player.x ?? 0) + (Math.random() - 0.5) * 9));
    if (Math.abs(gx) < 1.8) gx = (gx < 0 ? -1 : 1) * (1.8 + Math.random() * 2); // 不要躲在碼頭木板底下
    const g = { x: gx, z: -1.6 - Math.random() * 7, c: JELLY_GLOW[id] ?? 0x8fd4ff, until, at: now };
    chan.lakeGlow.push(g);
    io.to(key(chan.ch, 'lake_dock')).emit('lakeGlow', { list: chan.lakeGlow, add: g, name: player.name });
    const r = (wal.rel ??= { tot: 0, d: dayKey(), g: 0 });
    r.tot = (r.tot ?? 0) + 1; // 算進「放生達人」稱號
    titles.check(socket, wal);
    saveJson('players.json', players);
    bump('jellyFree');
    ack?.({ ok: true, id, n: chan.lakeGlow.length, basket: wal.bk });
  });
  socket.on('lakeGlowInfo', (_d, ack) => ack?.({ ok: true, list: (chan?.lakeGlow ?? []).filter((g) => g.until > Date.now()) }));
  // 🧺 12/19 熊老闆海鮮箱（作者：海鮮的去處 5）：每週一次，交任意 10 樣海鮮（蜆、蝦、蟹、牡蠣 ★1～★2）
  //   第一次送 🦀 螃蟹浮球網架（每人 1 個），之後每週送 1 包 ⚓ 深水餌；不發松果
  socket.on('merSea', (data = {}, ack) => {
    if (!wal || !player?.vid) return ack?.({ ok: false });
    if (!merNear()) return ack?.({ ok: false, reason: 'far' });
    if (!isOpen({ from: '2026-12-20' })) return ack?.({ ok: false, reason: 'later' });
    const wk = weekKey(dayKey());
    if (wal.merSea === wk) return ack?.({ ...merView(), ok: false, reason: 'done' });
    wal.bk ??= {};
    const list = seaBoxItems(wal.bk, materialOf);
    if (list.reduce((a, x) => a + x[1], 0) < SEABOX_N) return ack?.({ ...merView(), ok: false, reason: 'need' });
    const h = (homes[player.vid] ??= newHome());
    const first = !wal.merGot?.[SEABOX_FURN];
    if (!first && (wal.lures?.deep ?? 0) >= LURE_BAG_MAX) return ack?.({ ...merView(), ok: false, reason: 'bagFull' });
    takeFrom(wal.bk, list, SEABOX_N);
    if (first) {
      wal.merGot = { ...(wal.merGot ?? {}), [SEABOX_FURN]: 1 };
      h.inv[SEABOX_FURN] = (h.inv[SEABOX_FURN] ?? 0) + 1;
      saveJson('homes.json', homes);
    } else wal.lures = { ...(wal.lures ?? {}), deep: (wal.lures?.deep ?? 0) + 1 };
    wal.merSea = wk;
    saveJson('players.json', players);
    bump('merSea');
    console.log(`[熊老闆海鮮箱] ${player.name} ${first ? '換到螃蟹浮球網架' : '換到深水餌'}`);
    ack?.({ ...merView(), seaGot: first ? SEABOX_FURN : 'deep', home: first ? publicHome(h) : undefined, basket: wal.bk, lures: wal.lures });
  });
  socket.on('bottleInfo', (data, ack) => {
    const d = dayKey();
    ack?.({ ok: true, left: wal?.btd?.d === d ? BOTTLE_PER_DAY - wal.btd.n : BOTTLE_PER_DAY, price: BOTTLE_PRICE, len: BOTTLE_LEN, mine: bottles.filter((b) => b.v === player?.vid).slice(-5).map((b) => ({ text: b.text, at: b.at, hearts: b.hearts ?? 0, read: b.read ?? 0, hidden: !!b.hidden })) });
  });
  // 💗 回一顆愛心（同一封信每人一次）；寄信的人在線上會收到通知
  socket.on('bottleHeart', (data = {}, ack) => {
    const b = bottles.find((x) => x.k === Number(data.k));
    if (!b || !player?.vid || b.v === player.vid) return ack?.({ ok: false });
    b.hv ??= [];
    if (b.hv.includes(player.vid)) return ack?.({ ok: false, reason: 'done' });
    b.hv.push(player.vid);
    b.hearts = (b.hearts ?? 0) + 1;
    saveBottles();
    for (const s2 of socketsOf(b.v)) s2.emit('bottleHeart', { name: player.name, text: b.text.slice(0, 16) });
    awayLog(b.v, 'bottle', player.vid, b.text.slice(0, 16)); // 🏕️ 你不在的時候⋯
    ack?.({ ok: true });
  });
  socket.on('bottleReply', (data, ack) => away.bottleReply(socket, player, wal, data, ack)); // ✉️ 12/5 漂流瓶回信 → handlers/away.js
  socket.on('myBottles', (_d, ack) => ack?.(away.myBottles(player, wal))); // 📜 12/15 我的漂流瓶
  socket.on('bottleKeep', (data, ack) => ack?.(away.keep(player, wal, data))); // 📜 收藏撿到的信
  // 🚩 檢舉：2 個人檢舉就先收起來，等作者看
  socket.on('bottleReport', (data = {}, ack) => {
    const b = bottles.find((x) => x.k === Number(data.k));
    if (!b || !player?.vid) return ack?.({ ok: false });
    b.rep ??= [];
    if (!b.rep.includes(player.vid)) b.rep.push(player.vid);
    if (b.rep.length >= 2) b.hidden = true;
    saveBottles();
    console.log(`[漂流瓶檢舉] ${player.name} 檢舉了 ${b.name}：${b.text}（${b.rep.length} 次）`);
    ack?.({ ok: true });
  });

  // 添柴火：伺服器加 fuel，通知其他人播放火星特效
  // 🏃 燈籠賽跑：依序碰到 1 → 5 號燈籠，伺服器用自己記的位置確認
  // 作者 11/24：位置每場隨機（miniRun.route，同一場大家一樣），玩法照舊
  let race = { next: 0, t0: 0 };
  // 🏮 12/18 小精靈代辦 3：12/15 log「碰燈籠太遠 4.2m」→ 跑很快時伺服器記的位置慢半拍（畫面上明明碰到了）
  //   伺服器記的在 2.8m 內照舊算；不然看前端送來的位置：前端說貼著燈籠（2.2m 內），而且跟伺服器記的差不到 5m（防亂送）也算
  const nearSpot = (p, d = {}) => {
    if (!player) return false;
    if (Math.hypot(player.x - p.x, player.z - p.z) < TOUCH_R + 1.2) return true;
    const cx = Number(d.x);
    const cz = Number(d.z);
    return Number.isFinite(cx) && Number.isFinite(cz) && Math.hypot(cx - p.x, cz - p.z) < TOUCH_R + 0.6 && Math.hypot(cx - player.x, cz - player.z) < 5;
  };
  socket.on('race', (data = {}, ack) => {
    const m = miniNow();
    if (m?.kind !== 'race' || roomId !== 'forest_main' || !socket.data.vid) return ack?.({ ok: false, reason: 'off' });
    const route = miniRun.route ?? (miniRun.route = makeRaceRoute(Math.random, xevDay()));
    if (race.mid !== m.id) race = { next: 0, t0: 0, mid: m.id };
    if (data.op === 'route') return ack?.({ ok: true, route, next: race.next });
    const i = Math.floor(num(data.i, -1, RACE_LANTERNS.length - 1, -1));
    // 🔍 作者 11/29「跑到 2 號、3 號沒亮，一離開 2 號又亮」：沒算到的時候記一行，下次比賽查原因
    const raceLog = (why) => console.log(`[燈籠] ${player.name} 碰 ${i + 1} 號沒算：${why}（伺服器記的下一個 ${race.next + 1} 號；距離 ${route[i] ? Math.hypot(player.x - route[i].x, player.z - route[i].z).toFixed(1) : '-'}m）`);
    if (i < 0 || (i !== 0 && i !== race.next)) return raceLog('順序不對'), ack?.({ ok: false, reason: 'order', next: race.next });
    if (!nearSpot(route[i], data)) return raceLog('太遠'), ack?.({ ok: false, reason: 'far', next: race.next });
    if (i === 0 && race.next > 1) console.log(`[燈籠] ${player.name} 碰到 1 號，從頭開始（原本跑到 ${race.next} 號）`);
    if (i === 0) {
      race = { next: 1, t0: Date.now(), mid: m.id }; // 隨時可以從 1 號重新開始
      return ack?.({ ok: true, next: 1 });
    }
    if (i < RACE_LANTERNS.length - 1) {
      race.next = i + 1;
      return ack?.({ ok: true, next: race.next });
    }
    const time = Math.round((Date.now() - race.t0) / 100) / 10;
    race = { next: 0, t0: 0, mid: m.id };
    if (time < 6) return ack?.({ ok: false, reason: 'tooFast', next: 0 }); // 不可能這麼快
    const prev = miniRun.best.get(socket.data.vid);
    const best = !prev || time < prev.time;
    if (best) {
      miniRun.best.set(socket.data.vid, { name: player.name, time });
      io.emit('miniBoard', { top: miniTop() });
    }
    const rank = miniRanked().findIndex(([v]) => v === socket.data.vid) + 1;
    ack?.({ ok: true, next: 0, time, best, rank });
  });

  // ✨ 找金松果：走到藏的地方就撿起來，先到先得
  socket.on('grab', (data = {}, ack) => {
    const m = miniNow();
    if (m?.kind !== 'hunt' || !socket.data.vid) return ack?.({ ok: false, reason: 'off' });
    const i = Math.floor(num(data.i, -1, miniRun.spots.length - 1, -1));
    const spot = miniRun.spots[i];
    if (!spot) return ack?.({ ok: false, reason: 'unknown' });
    if ((spot.room ?? 'forest_main') !== roomId) return ack?.({ ok: false, reason: 'off' }); // 🍄 迷霧森林的要在迷霧森林撿
    if (spot.by) return ack?.({ ok: false, reason: 'taken', by: spot.by });
    if (!spot.showAt || spot.showAt > Date.now()) return ack?.({ ok: false, reason: 'hidden' });
    if (!nearSpot(spot, data)) return ack?.({ ok: false, reason: 'far' });
    spot.by = player.name;
    award(HUNT_GAIN, 'hunt');
    // （11/28 起每顆冒出來的時間一開始就排好了，不用等上一顆被找到）
    const left = miniRun.spots.filter((p) => !p.by).length;
    io.emit('miniHunt', { i, by: player.name, left });
    ack?.({ ok: true, left });
  });

  socket.on('addWood', () => {
    if (!player || roomId !== 'forest_main') return;
    const now = Date.now();
    if (now - lastWood < WOOD_COOLDOWN_MS) return;
    lastWood = now;
    chan.fuel = Math.min(MAX_FUEL, chan.fuel + WOOD_FUEL);
    io.to(rkey).emit('fire', { fuel: chan.fuel, by: player.id, name: player.name });
    miniBonus('wood');
    spiritGain('fire');
    snowHelp(); // ⛄ B 添柴順便幫雪人
    chal('wood'); // 📒 添柴
    enn.ev(socket, wal, 'wood'); // 🏮 緣日任務：添柴
    tcount('wood', 1, 60); // 🪵 12/7 守火人（一天最多算 60 根）
    pushNews('fire');
  });

  // ---------- 👫 好友 ----------
  const meVid = () => (wal && player?.vid ? player.vid : null);
  /** 對方：玩家編號（hid）或同一個房間裡的連線 id（sid） */
  const targetVid = (data = {}) => {
    if (data.sid) return io.sockets.sockets.get(String(data.sid))?.data.vid ?? null;
    const v = vidOfCode(String(data.hid ?? '').trim());
    return v && players[v] ? v : null;
  };
  /** 📍 作者 11/30：好友現在在哪裡（帳篷營地哪一區、碼頭⋯）；對方關掉「分享位置」就不給 */
  const locOf = (vid) => {
    for (const fc of channels.values())
      for (const [rid, fr] of fc.rooms)
        for (const p of fr.players.values()) if (p.vid === vid) return { r: baseRoom(rid), z: campZoneOf(rid), ch: fc.ch };
    for (const [owner, hr] of homeRooms) for (const p of hr.players.values()) if (p.vid === vid) return { r: 'home', own: owner === vid };
    return null;
  };
  socket.on('locShare', (data = {}, ack) => {
    const me = meVid();
    if (!me || !players[me]) return ack?.({ ok: false });
    if (data.on) delete players[me].locOff;
    else players[me].locOff = 1;
    saveJson('players.json', players);
    ack?.({ ok: true, on: !players[me].locOff });
  });
  // 📍 作者 11/30「針對每位朋友能有獨立開關嗎」：對某位好友隱藏位置（locHide 是不給看的人）
  socket.on('locFriend', (data = {}, ack) => {
    const me = meVid();
    const f = targetVid(data);
    if (!me || !f || !players[me]) return ack?.({ ok: false });
    const w = players[me];
    w.locHide = (w.locHide ?? []).filter((v) => v !== f && players[v]);
    if (!data.on) w.locHide.push(f);
    if (!w.locHide.length) delete w.locHide;
    saveJson('players.json', players);
    ack?.({ ok: true, on: !!data.on });
  });
  socket.on('friendList', (data, ack) => {
    const me = meVid();
    if (!me) return ack?.({ ok: false });
    const w = players[me];
    const friends = dmFriendsOf(me) // 🪄 12/12 好友＋作者角色那一串
      .filter((f) => players[f])
      .map((f) => {
        const list = dms[pairKey(me, f)] ?? [];
        const read = w.dmr?.[f] ?? 0;
        const last = list.at(-1);
        const online = socketsOf(f).length > 0;
        return { hid: homeId(f), name: nameOfVid(f), plot: homes[f]?.tent ? homes[f].plot ?? null : null, online, loc: online && !players[f].locOff && !(players[f].locHide ?? []).includes(me) && friendsOf(players[f]).includes(me) ? locOf(f) : null, away: players[f].last ? Math.max(0, Math.round((Date.parse(`${dayKey()}T00:00:00Z`) - Date.parse(`${players[f].last}T00:00:00Z`)) / 86400000)) : null, mutual: friendsOf(players[f]).includes(me) || authorPair(me, f), fr: isFriend(me, f), sids: socketsOf(f).map((s) => s.id), unread: list.filter((m) => m.f !== me && m.at > read).length, last: last ? { t: last.t.slice(0, 40), at: last.at, me: last.f === me, g: last.g ? 1 : undefined } : null };
      })
      .sort((a, b) => b.unread - a.unread || b.online - a.online || (b.last?.at ?? 0) - (a.last?.at ?? 0));
    const reqs = (w.frq ?? []).filter((f) => players[f]).map((f) => ({ hid: homeId(f), name: nameOfVid(f) }));
    // 11/08 作者：已經加過的人（好友、我送出的、對方送來的）不要再出現在「＋ 加好友」：回傳他們現在的連線 id
    const knownVids = new Set([...friendsOf(w), ...(w.frq ?? [])]);
    const known = [...io.sockets.sockets.values()].filter((s) => knownVids.has(s.data.vid)).map((s) => s.id);
    const sr = staffChat.friendRow(me); // 💬 12/9 作者私訊過 → 好友清單最上面一位「🪄 營地作者」
    if (sr) friends.unshift(sr);
    ack?.({ ok: true, code: homeId(me), friends, reqs, known, badge: socialBadge(me), locOn: !w.locOff });
  });
  let lastFriendReq = 0;
  socket.on('friendAdd', (data = {}, ack) => {
    const me = meVid();
    const to = targetVid(data);
    if (!me) return ack?.({ ok: false });
    if (!to) return ack?.({ ok: false, reason: 'notFound' });
    if (to === me) return ack?.({ ok: false, reason: 'self' });
    const w = players[me];
    const tw = players[to];
    if (friendsOf(w).includes(to) && friendsOf(tw).includes(me)) return ack?.({ ok: false, reason: 'already' });
    if (friendsOf(w).length >= FRIEND_MAX) return ack?.({ ok: false, reason: 'full' });
    const now = Date.now();
    if (now - lastFriendReq < 3000) return ack?.({ ok: false, reason: 'tooFast' });
    lastFriendReq = now;
    const hadReq = (w.frq ?? []).includes(to);
    w.frq = (w.frq ?? []).filter((x) => x !== to);
    if ((tw.blk ?? []).includes(me)) return ack?.({ ok: true, sent: true }); // 被封鎖：假裝送出，不通知
    if (friendsOf(tw).includes(me) || hadReq) {
      // 對方本來就加過我（或先邀請過我）：直接成為好友
      if (!friendsOf(w).includes(to)) friendsOf(w).push(to);
      if (!friendsOf(tw).includes(me)) friendsOf(tw).push(me);
      saveJson('players.json', players);
      for (const so of socketsOf(to)) so.emit('friendNew', { name: nameOfVid(me) });
      pushBadge(to);
      return ack?.({ ok: true, now: true, name: nameOfVid(to) });
    }
    if (!friendsOf(w).includes(to)) friendsOf(w).push(to); // 我這邊先記著，對方按同意才算互為好友
    tw.frq ??= [];
    if (!tw.frq.includes(me)) {
      tw.frq.push(me);
      if (tw.frq.length > 50) tw.frq.shift();
      for (const so of socketsOf(to)) so.emit('friendReq', { name: nameOfVid(me), hid: homeId(me) });
      pushBadge(to);
    }
    saveJson('players.json', players);
    ack?.({ ok: true, sent: true, name: nameOfVid(to) });
  });
  socket.on('friendAnswer', (data = {}, ack) => {
    const me = meVid();
    const from = targetVid(data);
    if (!me || !from) return ack?.({ ok: false });
    const w = players[me];
    w.frq = (w.frq ?? []).filter((x) => x !== from);
    if (data.ok) {
      if (!friendsOf(w).includes(from)) friendsOf(w).push(from);
      if (!friendsOf(players[from]).includes(me)) friendsOf(players[from]).push(me);
      for (const so of socketsOf(from)) so.emit('friendNew', { name: nameOfVid(me) });
      pushBadge(from);
    } else players[from].fr = friendsOf(players[from]).filter((x) => x !== me); // 拒絕：對方那邊的「等待中」也拿掉
    saveJson('players.json', players);
    ack?.({ ok: true });
  });
  // 👤 12/17 作者：「換外觀、改名字本來就不該斷線重連」→ 原本每換一次就整個重新進場（一次借 6～7MB，連點幾下記憶體就暴衝）
  //   改成只送新樣子：伺服器照 join 的規則檢查（毛色、尾巴、耳朵要買過），再告訴同一個房間的人
  socket.on('setLook', (data = {}, ack) => {
    if (!player) return ack?.({ ok: false });
    const now = Date.now();
    if (now - (socket.data.lookT ?? 0) < 250) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.lookT = now;
    player.fur = Math.floor(num(data.fur, 0, FUR_COUNT - 1));
    player.sp = Math.floor(num(data.species, 0, SPECIES_COUNT - 1));
    player.tl = TAIL_BY_ID[data.tail] ? data.tail : '';
    player.er = EAR_BY_ID[data.ear] ? data.ear : '';
    const lk = wal?.looks ?? {};
    if (player.fur >= BASE_FUR && !(lk.fur ?? []).includes(player.fur)) player.fur = 0;
    if (player.tl && player.tl !== SPECIES_TAIL[player.sp] && !(lk.tail ?? []).includes(player.tl)) player.tl = '';
    if (player.er && player.er !== SPECIES_EARS[player.sp] && !(lk.ear ?? []).includes(player.er)) player.er = '';
    const name = cleanName(data.name);
    if (name && name !== player.name) {
      player.name = name;
      socket.data.name = name;
      if (wal) noteName(wal, name);
    }
    player.rw = findReward(player.name, data.code);
    player.dirty = true;
    if (rkey) socket.to(rkey).emit('playerJoined', publicInfo(player)); // 別人那邊：用新樣子重畫這個人
    ack?.({ ok: true, name: player.name, fur: player.fur, sp: player.sp, tl: player.tl, er: player.er, rw: player.rw });
  });
  socket.on('friendRemove', (data = {}, ack) => {
    const me = meVid();
    const f = targetVid(data);
    if (!me || !f) return ack?.({ ok: false });
    players[me].fr = friendsOf(players[me]).filter((x) => x !== f);
    players[f].fr = friendsOf(players[f]).filter((x) => x !== me);
    // 🐛 12/17 作者：好友刪不掉 → 作者角色的清單裡，有私訊過（後台回覆）的人不是好友也會列出來，刪了好友還是一直在 → 一起藏起來
    players[me].dmHide = [...new Set([...(players[me].dmHide ?? []), f])].slice(-500);
    if (data.block) {
      players[me].blk ??= [];
      if (!players[me].blk.includes(f)) players[me].blk.push(f);
      players[f].frq = (players[f].frq ?? []).filter((x) => x !== me);
    }
    saveJson('players.json', players);
    ack?.({ ok: true });
  });
  // ---------- 💌 密頻（互為好友才能傳；不在線上也會留著） ----------
  socket.on('dmHistory', (data = {}, ack) => {
    const me = meVid();
    // 💬 12/9 作者從後台的私訊：跟一般密頻一樣的畫面
    if (me && data.hid === 'staff') return ack?.({ ok: true, staff: true, name: staffChat.friendRow(me)?.name ?? STAFF_NAME, hid: 'staff', mutual: true, online: true, plot: null, msgs: staffChat.history(me), badge: socialBadge(me) });
    const f = targetVid(data);
    if (!me || !f) return ack?.({ ok: false });
    const list = dms[pairKey(me, f)] ?? [];
    players[me].dmr ??= {};
    players[me].dmr[f] = Date.now();
    saveJson('players.json', players);
    ack?.({ ok: true, locAll: !players[me].locOff, locTo: !(players[me].locHide ?? []).includes(f), name: nameOfVid(f), hid: homeId(f), plot: homes[f]?.tent ? homes[f].plot ?? null : null, mutual: isFriend(me, f) || authorPair(me, f), fr: isFriend(me, f), online: socketsOf(f).length > 0, msgs: list.map((m) => ({ me: m.f === me, t: m.t, at: m.at, g: m.g ? 1 : undefined })), badge: socialBadge(me) });
  });
  let lastDm = 0;
  socket.on('dmSend', (data = {}, ack) => {
    const me = meVid();
    if (me && data.hid === 'staff') return ack?.(staffChat.reply(me, data.text)); // 💬 12/9 回覆作者
    const f = targetVid(data);
    if (!me || !f) return ack?.({ ok: false });
    if (!isFriend(me, f) && !authorPair(me, f)) return ack?.({ ok: false, reason: 'notFriend' }); // 🪄 作者角色那一串不用是好友
    if (banOf(me, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    if (!text) return ack?.({ ok: false });
    const now = Date.now();
    if (now - lastDm < 1000) return ack?.({ ok: false, reason: 'tooFast' });
    lastDm = now;
    const k = pairKey(me, f);
    const list = (dms[k] ??= []);
    list.push({ f: me, t: text, at: now });
    for (const [a, b] of [[me, f], [f, me]]) if (players[a]?.dmHide?.includes(b)) players[a].dmHide = players[a].dmHide.filter((x) => x !== b); // 有新訊息 → 藏起來的再出現
    if (list.length > 60) list.splice(0, list.length - 60);
    players[me].dmr ??= {};
    players[me].dmr[f] = now;
    saveJson('dms.json', dms);
    saveJson('players.json', players);
    for (const so of socketsOf(f)) so.emit('dm', { hid: homeId(me), name: nameOfVid(me), t: text, at: now });
    pushBadge(f);
    ack?.({ ok: true, at: now });
  });
  // ---------- 🎁 送禮給好友（11/07）：互為好友、送的人有帳號且玩滿 7 天、對方每天收禮總價值最多 50 ----------
  socket.on('friendGiftInfo', (data = {}, ack) => {
    const me = meVid();
    const to = targetVid(data);
    if (!me || !to) return ack?.({ ok: false });
    const tw = players[to];
    const dk = dayKey();
    const got = tw.grc?.d === dk ? tw.grc.v : 0;
    const gotN = tw.grcN?.d === dk ? tw.grcN.v : 0;
    const left = Math.max(0, sameNetAs(to) ? Math.min(GIFT_DAILY_CAP - got, SAMENET_GIFT_CAP - gotN) : GIFT_DAILY_CAP - got); // 🔗 同網路：上限 20
    ack?.({ ok: true, fr: isFriend(me, to), own: { fish: giftOwn(wal, 'fish'), tool: giftOwn(wal, 'tool') }, left, cap: sameNetAs(to) ? SAMENET_GIFT_CAP : GIFT_DAILY_CAP, account: hasAccount(), age: walletAge(wal), tent: !!homes[to]?.tent, sent: wal.gsc?.d === dk ? wal.gsc.n : 0 });
  });
  /** 🔗 作者 11/29：送的人跟收的人是不是同一個網路（分身之間互送，每天收禮上限從 50 降到 20）
   *  作者 12/1：同網路送禮改跟一般一樣（家人、同學一起玩不要被少算）→ 上限跟 GIFT_DAILY_CAP 一樣；同網路的互送紀錄（grcN）還是照記，/stats 看得到 */
  const SAMENET_GIFT_CAP = GIFT_DAILY_CAP;
  const sameNetAs = (to) => {
    const mine = socket.data.netKey || wal?.nk;
    if (!mine) return false;
    const live = socketsOf(to).map((so) => so.data.netKey).filter(Boolean);
    return live.length ? live.includes(mine) : players[to]?.nk === mine;
  };
  let lastGift = 0;
  /** 🎁 12/11 送禮稱號：送禮物、送料理都算；同一個人一天只算一次（互送刷不了） */
  const giftTally = (to) => {
    const tw = players[to];
    if (!wal || !tw || to === player?.vid) return;
    const d = dayKey();
    if (wal.gday?.d !== d) wal.gday = { d, v: [] };
    if (wal.gday.v.includes(to)) return;
    if (wal.gday.v.length < 50) wal.gday.v.push(to);
    wal.cnt ??= {};
    wal.cnt.gift = (wal.cnt.gift ?? 0) + 1;
    tw.cnt ??= {};
    tw.cnt.giftGot = (tw.cnt.giftGot ?? 0) + 1;
    titles.check(socket, wal);
    titleCheckVid(to);
  };
  /** 🐔 12/11 雞舍常客：餵一次 +1 */
  const henTally = () => {
    wal.cnt ??= {};
    wal.cnt.feed = (wal.cnt.feed ?? 0) + 1;
    if (wal.cnt.feed === 200) titles.check(socket, wal);
  };
  socket.on('giftSend', (data = {}, ack) => {
    const me = meVid();
    const to = targetVid(data);
    if (!me || !to) return ack?.({ ok: false });
    if (to === me) return ack?.({ ok: false, reason: 'self' });
    const cat = String(data.cat ?? '');
    // 🍲 作者 11/24：料理可以送給同一個地方、同一個分流的人（還不是好友也可以）；其他東西照舊要互相加好友
    const nearby = cat === 'dish' && data.sid && rkey && !!io.sockets.sockets.get(String(data.sid))?.rooms.has(rkey);
    // 🪄 12/22 作者（選 B）：作者角色跟有密頻紀錄的人，不是好友也能送「料理」（不在同一個地方也可以）；其他東西作者用後台送
    //   以前：送過一次 → 密頻留一句 → 對方跑進作者的好友清單 → 「附近的人」就沒有他、從好友那排送又被擋
    if (!isFriend(me, to) && !nearby && !(cat === 'dish' && authorPair(me, to))) return ack?.({ ok: false, reason: 'notFriend' });
    if (!hasAccount()) return ack?.({ ok: false, reason: 'account' });
    if (walletAge(wal) < GIFT_MIN_DAYS) return ack?.({ ok: false, reason: 'young', days: GIFT_MIN_DAYS - walletAge(wal) });
    const id = String(data.id ?? '');
    const n = Math.floor(num(data.n, 1, GIFT_MAX_N, 1));
    const info = giftInfo(cat, id);
    if (!info || (['gather', 'veg', 'trash', 'food'].includes(cat) && basketCat(id) !== cat)) return ack?.({ ok: false, reason: 'unknown' });
    const now = Date.now();
    if (now - lastGift < 2000) return ack?.({ ok: false, reason: 'tooFast' });
    const dk = dayKey();
    if (wal.gsc?.d !== dk) wal.gsc = { d: dk, n: 0 };
    if (wal.gsc.n >= GIFT_SEND_MAX) return ack?.({ ok: false, reason: 'sendMax' });
    const tw = players[to];
    if (tw.grc?.d !== dk) tw.grc = { d: dk, v: 0 };
    // 🍲 作者 11/28（選 A）：料理不算進「每天收禮 50」的額度（料理要自己煮，不太會被拿來洗東西；營火旁直接送本來就沒限制），只算「每天送 20 次」
    const value = cat === 'dish' ? 0 : info.value * n;
    if (value > 0 && tw.grc.v + value > GIFT_DAILY_CAP) return ack?.({ ok: false, reason: 'cap', left: Math.max(0, GIFT_DAILY_CAP - tw.grc.v) });
    const same = value > 0 && sameNetAs(to);
    if (same) {
      if (tw.grcN?.d !== dk) tw.grcN = { d: dk, v: 0 };
      if (tw.grcN.v + value > SAMENET_GIFT_CAP) return ack?.({ ok: false, reason: 'cap', left: Math.max(0, SAMENET_GIFT_CAP - tw.grcN.v) });
    }
    // 從自己身上拿走
    const h = homes[me];
    const th = homes[to];
    if (cat === 'furn' && !th?.tent) return ack?.({ ok: false, reason: 'noTent' });
    // 🐟🎣 12/20 魚、魚餌、調味料：放在身上不同的地方（保冷箱、魚餌背包、調味料），giftBag 統一拿、放
    const myBag = giftBag(wal, cat, id);
    const theirBag = giftBag(tw, cat, id);
    if (myBag) {
      if (myBag.have < n) return ack?.({ ok: false, reason: 'none' });
      if (!theirBag || theirBag.room < n) return ack?.({ ok: false, reason: 'full' });
    }
    const store = myBag ? {} : cat === 'dish' ? (wal.dish ??= {}) : cat === 'furn' ? h?.inv : (wal.bk ??= {});
    if (!myBag && (!store || (store[id] ?? 0) < n)) return ack?.({ ok: false, reason: 'none' });
    // 🪑 家具：擺在家裡的不能送（只送收在背包的），免得送出去家裡的東西不見
    // 🎨 作者 11/29「家具送禮有顏色可以送」：c＝送哪個顏色（0＝原色）；有配色的送過去顏色照樣保留
    const c = cat === 'furn' && hasColors(CATALOG_BY_ID[id]) ? Math.floor(num(data.c, 0, ALL_COLORS.length - 1, 0)) : 0;
    if (ALL_COLORS[c]?.pass) return ack?.({ ok: false, reason: 'passColor' }); // 🎫 月票限定配色不能送（作者 11/29）
    if (cat === 'furn' && available(h, id, c) < n) return ack?.({ ok: false, reason: 'placed' });
    if (myBag) {
      myBag.add(-n);
      theirBag.add(n);
    } else {
      store[id] -= n;
      if (store[id] <= 0) delete store[id];
    }
    const ck = `${id}~${c}`;
    if (c) {
      h.cinv[ck] -= n;
      if (h.cinv[ck] <= 0) delete h.cinv[ck];
    }
    // 放進對方那邊
    const dest = myBag ? null : cat === 'dish' ? (tw.dish ??= {}) : cat === 'furn' ? (th.inv ??= {}) : (tw.bk ??= {});
    if (dest) dest[id] = (dest[id] ?? 0) + n;
    if (c) {
      th.cinv ??= {};
      th.cinv[ck] = (th.cinv[ck] ?? 0) + n;
    }
    lastGift = now;
    wal.gsc.n++;
    tw.grc.v += value;
    if (same) tw.grcN.v += value;
    // 密頻留一句（對方不在線上也看得到）
    const text = `🎁 ${info.icon} ${info.zh}${c ? `（${ALL_COLORS[c].icon} ${ALL_COLORS[c].zh}）` : ''} ×${n}`;
    const k = pairKey(me, to);
    const list = (dms[k] ??= []);
    list.push({ f: me, t: text, at: now, g: 1 });
    if (list.length > 60) list.splice(0, list.length - 60);
    saveJson('dms.json', dms);
    saveJson('players.json', players);
    if (cat === 'furn') saveJson('homes.json', homes);
    bump('gifts');
    for (const so of socketsOf(to)) {
      so.emit('dm', { hid: homeId(me), name: nameOfVid(me), t: text, at: now, g: 1 });
      so.emit('giftGot', { name: nameOfVid(me), icon: info.icon, zh: info.zh, c, n, cat, basket: tw.bk ?? {}, dishes: tw.dish ?? {}, home: cat === 'furn' ? publicHome(th) : null });
    }
    pushBadge(to);
    chal('gift', 1, { who: to }); // 📒 送朋友禮物
    giftTally(to);
    ack?.({ ok: true, left: GIFT_DAILY_CAP - tw.grc.v, basket: wal.bk ?? {}, dishes: wal.dish ?? {}, home: cat === 'furn' ? publicHome(h) : null, own: { fish: giftOwn(wal, 'fish'), tool: giftOwn(wal, 'tool') } });
  });

  // ---------- ✉️ 聯絡作者（自動附上玩家編號；作者在 /admin 回覆） ----------
  let lastSup = 0;
  socket.on('supportSend', (data = {}, ack) => {
    const me = meVid();
    if (!me) return ack?.({ ok: false });
    const text = String(data.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
    if (text.length < 5) return ack?.({ ok: false, reason: 'short' }); // 作者 11/29：太短的多半是亂打
    const now = Date.now();
    const SUP_CATS = ['bug', 'idea', 'pay', 'other'];
    const cat = SUP_CATS.includes(data.cat) ? data.cat : '';
    if (!cat) return ack?.({ ok: false, reason: 'cat' }); // 作者 11/29：寄之前要選是哪一類
    if ((players[me]?.supBan ?? 0) > now) return ack?.({ ok: false, reason: 'supBan', until: players[me].supBan }); // 🚫 作者 11/29：亂寄被作者暫停
    if (now - lastSup < 60000) return ack?.({ ok: false, reason: 'tooFast' });
    if (support.filter((x) => x.vid === me && now - x.at < 86400000).length >= 5) return ack?.({ ok: false, reason: 'tooMany' });
    lastSup = now;
    support.push({ id: `${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`, vid: me, hid: homeId(me), name: nameOfVid(me), t: text, at: now, c: cat });
    if (support.length > 500) support.splice(0, support.length - 500);
    saveJson('support.json', support);
    mailSheet.push(support.at(-1));
    console.log(`[聯絡作者] ${nameOfVid(me)}（${homeId(me)}）：${text}`);
    ack?.({ ok: true });
  });
  socket.on('supportList', (data, ack) => {
    const me = meVid();
    if (!me) return ack?.({ ok: false });
    const mine = support.filter((x) => x.vid === me);
    for (const x of mine) if (x.re) x.seen = true;
    if (mine.some((x) => x.re)) saveJson('support.json', support), away.push(me);
    ack?.({ ok: true, code: homeId(me), list: mine.slice(-10).reverse().map((x) => ({ t: x.t, at: x.at, re: x.re ?? '', reAt: x.reAt ?? 0 })), badge: socialBadge(me) });
  });

  socket.on('disconnect', () => {
    rides.left(socket.id);
    clearTimeout(eggTimer);
    if (!player) return;
    if (player.vid && !socketsOf(player.vid).some((s) => s !== socket)) cocoa.leave(players[player.vid], player.vid); // ☕
    if (roomId === 'home' && homeOwner && player.vid) wasInHome.set(player.vid, { owner: homeOwner, at: Date.now() }); // 🏕️ 12/9 斷線前在誰家（重連回得去，就算主人剛關門）
    leave();
    clearInterval(sitTimer);
    if (session) {
      const sec = (Date.now() - session.at) / 1000;
      const d = today();
      d.sessions++;
      d.totalSec += Math.round(sec);
      d.stay[sec < 30 ? 0 : sec < 120 ? 1 : sec < 600 ? 2 : 3]++;
      const se = session.src && d.src?.[session.src];
      if (se) {
        se.ss = (se.ss ?? 0) + 1;
        se.sec = (se.sec ?? 0) + Math.round(sec);
        if (sec < 30) se.s30 = (se.s30 ?? 0) + 1;
      }
      // 新旅人：第一次來的人有幾個、30 秒內就走的、有完成小任務的
      if (session.newbie) {
        d.nb = (d.nb ?? 0) + 1;
        if (sec < 30) d.nb30 = (d.nb30 ?? 0) + 1;
        if (session.did) d.nbDid = (d.nbDid ?? 0) + 1;
      }
      saveJson('stats.json', stats);
      session = null;
    }
    console.log(`[離開] ${player.name}（分流 ${chan.ch} 剩 ${chCount(chan)} 人）`);
    player = null;
    tidyChannels();
  });
});

// ---------- 🎣 拉竿卡住的保險 ----------
// 拉竿是幾秒鐘的動作，但玩家剛好鎖螢幕或切到別的 App，瀏覽器會暫停，就不會再送「拉完了」。
// 超過 10 秒沒收到新狀態：在別人的畫面上讓他坐回去釣魚。
// （舉魚炫耀不算：要玩家自己按「繼續釣魚」或「放下」才放下，可以舉著魚到處走）
const SHORT_ACTIONS = new Set(['reel']);
setInterval(() => {
  const now = Date.now();
  const rooms = [...[...channels.values()].flatMap((c) => [...c.rooms.values()]), ...homeRooms.values()];
  for (const r of rooms) {
    for (const p of r.players.values()) {
      // 😴 手機切到背景、鎖螢幕：瀏覽器停了就不會再送狀態，超過 30 秒在別人畫面上讓他打瞌睡
      if (!p.zz && p.st && now - p.st > 30000 && p.a !== 'blanket' && p.a !== 'sleep') {
        p.zz = 1;
        p.dirty = true;
      }
      if (!SHORT_ACTIONS.has(p.a) || now - (p.st ?? 0) < 10000) continue;
      p.a = 'fish';
      p.e = 0;
      p.dirty = true;
    }
  }
}, 2000);

// ---------- 20Hz 廣播迴圈 ----------
let lastTick = Date.now();
let fireSync = 0;
setInterval(() => {
  const now = Date.now();
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  fireSync += dt;
  const npcTurn = ++tickNo % NPC_EVERY === 0;
  const thin = memEmerg && tickNo % 2 === 1; // 🧯 12/18 A：超過 450MB 時隔一次才送走動（變動留到下一次一起送，不會漏）

  for (const c of channels.values()) {
    c.fuel = Math.max(0, c.fuel - BURN_RATE * dt);
    // 有真人在這個分流時，居民才活動（沒人時省電）
    if (chCount(c) > 0) c.residents?.update(dt);
    if (!c.merchant && tickNo % 50 === 0) ensureMerchant(c); // 🐻 開張時間到了就出現
    c.merchant?.update(dt);
    for (const [id, room] of c.rooms) {
      if (room.players.size === 0) continue;

      // 只送有變動的玩家（含營地居民）
      const batch = {};
      let any = false;
      for (const p of room.players.values()) {
        if (!p.dirty || thin) continue;
        batch[p.id] = packState(p);
        p.dirty = false;
        any = true;
      }
      if (npcTurn) {
        for (const p of room.npcs.values()) {
          if (!p.dirty || thin) continue;
          batch[p.id] = packState(p);
          p.dirty = false;
          any = true;
        }
      }
      if (any) io.to(key(c.ch, id)).except(BG).volatile.compress(false).emit('states', batch); // 🧠 12/18 作者勾 C：走動不壓縮（每秒 20 次，最吃 CPU）
      // 每個分流只有一團火（在森林），各房間都同步一下數值，回森林時才不會跳動
      if (fireSync >= 2) io.to(key(c.ch, id)).emit('fireSync', { fuel: c.fuel });
    }
  }
  // 帳篷裡的玩家
  for (const [owner, hr] of homeRooms) {
    if (!hr.players.size) continue;
    const batch = {};
    let any = false;
    for (const p of hr.players.values()) {
      if (!p.dirty || thin) continue;
      batch[p.id] = packState(p);
      p.dirty = false;
      any = true;
    }
    if (any) io.to(`home:${owner}`).except(BG).volatile.compress(false).emit('states', batch); // 🧠 12/18 C：走動不壓縮
  }
  if (fireSync >= 2) fireSync = 0;
}, TICK_MS);

// 🛟 保險：某個功能出錯（例如 11/13 擴建帳篷的 cost 打錯字）不要讓整台伺服器當掉、把所有人踢出去。
//   記下錯誤，伺服器繼續跑；同一種錯誤 1 分鐘內只印一次，免得洗版。
{
  const seen = new Map();
  const report = (kind) => (err) => {
    const msg = String(err?.stack || err).split('\n').slice(0, 3).join(' | ');
    const now = Date.now();
    if (now - (seen.get(msg) ?? 0) < 60000) return;
    seen.set(msg, now);
    console.error(`[出錯了但沒當掉] ${kind}：${msg}`);
  };
  process.on('uncaughtException', report('uncaughtException'));
  process.on('unhandledRejection', report('unhandledRejection'));
}

/** 💾 關機、交棒前：全部存好；回傳有沒有成功 */
async function saveEverything() {
  // ⛵ 12/22 還在租的船：剩下的時間先記給船主，重開後回租船看板可以免費再出發
  for (const map of boatRooms.values())
    for (const b of map.values()) {
      const w = players[b.ov];
      if (w && !b.race && !b.mine && b.until - Date.now() > 30000) w.boatCred = { k: b.k, until: b.until };
    }
  archForce['players.json'] = archForce['stats.json'] = true; // 🧠 關機前：舊資料也一定比對、有改就存
  saveJson('players.json', players);
  saveJson('stats.json', stats);
  await savePlayersTick(true); // 👤 12/18 每人一份：全部看一次，有改的都寫
  await storage.flush();
  return !storage.remote || storage.status.ok;
}

// 重新部署或關機時：先把還沒存的資料寫完再結束（不然最後幾秒的石頭、留言會不見）
let closing = false;
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, async () => {
    if (closing) return;
    closing = true;
    console.log(`[關機] 收到 ${sig}，存檔中⋯`);
    try {
      io.emit('announce', { tpl: 'restart', text: '', at: Date.now() }); // 🔧 12/15：斷線前先跟大家說一聲（不記成 lastAnnounce，晚進來的人不會看到）
    } catch {}
    try {
      if (handover.closed) console.log('[關機] 已經交棒給新機器，不用再存，掰掰 👋');
      else {
        await saveEverything();
        console.log('[關機] 存檔完成，掰掰 👋');
      }
    } catch (err) {
      console.error('[關機] 存檔失敗：', err.message);
    }
    process.exit(0);
  });
}

// 疊滿的石塔展示夠久了：收進紀念冊，原地重新開始
setInterval(() => {
  const now = Date.now();
  shared.cairns.forEach((c, i) => {
    const done = cairnLog.done[i];
    if (!done || now - done < CAIRN_SHOW_MS) return;
    const counts = {};
    for (const st of c) counts[st.n] = (counts[st.n] ?? 0) + 1;
    const names = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([n]) => n);
    const record = { tower: i + 1, at: done, stones: c.length, people: names.length, names: names.slice(0, 40) };
    cairnLog.archive.push(record);
    cairnLog.archive = cairnLog.archive.slice(-50);
    cairnLog.done[i] = null;
    shared.cairns[i] = [];
    saveJson('cairns.json', shared.cairns);
    saveJson('cairnlog.json', cairnLog);
    emitAllChannels('forest_main', 'cairnReset', { i, record, log: publicCairnLog() });
    console.log(`[石塔] 第 ${i + 1} 座收進紀念冊（${record.stones} 顆、${record.people} 位旅人），重新開始`);
  });
}, 60000);

// 每小時小活動：開始、結束時通知所有人；釣魚大賽結束時發獎
let miniActive = miniInfo().active;
setInterval(() => {
  const m = miniInfo();
  if (m.active === miniActive) return;
  miniActive = m.active;
  if (m.active) {
    miniNow();
    io.emit('mini', miniPublic());
    console.log(`[小活動] ${m.kind} 開始`);
    return;
  }
  // 結束
  let winners = [];
  if (miniRun.kind === 'fish' || miniRun.kind === 'race' || miniRun.kind === 'boat') {
    winners = miniRanked()
      .slice(0, MINI_PRIZES.length)
      .map(([vid, r], i) => {
        giveTo(vid, MINI_PRIZES[i], 'contest');
        // 🏅 12/7：晚上小活動（釣魚大賽、賽跑、划船競速）拿第 1 名幾次
        if (i === 0 && players[vid]) {
          (players[vid].cnt ??= {}).miniWin = (players[vid].cnt.miniWin ?? 0) + 1;
          saveJson('players.json', players);
          titleCheckVid(vid);
        }
        return { ...r, prize: MINI_PRIZES[i] };
      });
  } else if (miniRun.kind === 'hunt') {
    winners = miniRun.spots.filter((p) => p.by).map((p) => ({ name: p.by }));
  }
  io.emit('mini', { ...m, ended: miniRun.kind, winners });
  console.log(`[小活動] ${miniRun.kind} 結束`, winners.map((w) => w.name + (w.size ? ` ${w.size}cm` : w.time ? ` ${w.time}s` : '')).join('、'));
}, 5000);

// 🚣 划船競速：報名時間到 → 每個報名的人放一艘比賽船在起跑線，倒數後一起出發
//   12/5 玩家回報「有報名、沒被傳送」→ ① 用玩家「現在」的連線（重新連線過也找得到）
//   ② 報名後離開湖畔的人，前端出發前 10 秒才傳送回來，慢的手機、平板載入湖畔要好幾秒 → 等到出發後 3 秒，到了就補放船
//   ③ 沒出發要講原因（off 斷線、place 不在湖畔、inBoat 坐在別的船上）
const BRACE_WAIT_MS = 3000;
setInterval(() => {
  const m = miniInfo();
  if (!m.active || m.kind !== 'boat' || !miniNow()) return;
  const br = miniRun.brace;
  // 🚣 作者 12/12：報名了卻還在船上划 → 出發前 5 秒全部請下船
  if (br && !br.kicked && Date.now() >= br.signEnd - 5000) {
    br.kicked = true;
    for (const vid of br.sign.keys()) for (const so of socketsOf(vid)) so.data.braceKick?.();
  }
  if (!br || br.waitDone || Date.now() < br.signEnd) return;
  if (!br.started) [br.started, br.slot, br.went] = [true, 0, 0];
  const last = Date.now() >= br.goAt + BRACE_WAIT_MS;
  const keys = new Set();
  for (const [vid, e] of br.sign) {
    if (e.done != null || e.bid) continue;
    let why = 'off';
    for (const so of socketsOf(vid)) {
      why = so.data.braceGo?.(br.slot, br, e) ?? 'off';
      if (why === 'ok') break;
    }
    if (why === 'ok') {
      br.slot++;
      br.went++;
      keys.add(e.key);
      io.to(e.sid).emit('braceGo', { goAt: br.goAt, now: Date.now(), n: br.sign.size });
    } else if (last) {
      e.done = -1; // 這場沒出發
      for (const so of socketsOf(vid)) so.emit('braceGo', { missed: true, why });
      console.log(`[划船競速] ${e.name} 沒出發（${why}）`);
    }
  }
  for (const k of keys) io.to(k).emit('boats', { list: boatList(k) });
  if (last) {
    br.waitDone = true;
    console.log(`[划船競速] 出發！${br.went} 人（報名 ${br.sign.size}）`);
  }
}, 1000);

// ✨ 找金松果：時間到就讓下一顆冒出來，通知大家
setInterval(() => {
  const m = miniInfo();
  if (!m.active || m.kind !== 'hunt' || !miniNow()) return;
  const now = Date.now();
  let fresh = null;
  for (const p of miniRun.spots) {
    if (p.showAt && p.showAt <= now && !p.shown) {
      p.shown = true;
      fresh = p.room ?? 'forest_main'; // 冒在哪裡（🍄 迷霧森林的通知寫清楚）
    }
  }
  if (fresh) io.emit('miniHuntShow', { ...miniPublic(), fresh });
}, 2000);

// 營火時間開始／結束時通知所有人
let eventActive = eventInfo().active;
setInterval(() => {
  const ev = eventInfo();
  if (ev.active !== eventActive) {
    eventActive = ev.active;
    io.emit('event', ev);
    console.log(ev.active ? '[營火時間] 開始 🌠' : '[營火時間] 結束');
  }
}, 5000);

// 🏕️ 固定營位：第一次啟動新版時搬遷（要等玩家、月票資料都載入好）
migrateCamp();

// 📊 12/15 作者：Render 免費方案看不到記憶體圖，12/14 21:36 超過 512MB 被重開 → 自己每 5 分鐘記一次（Render → Logs 搜「[記憶體]」）
//   rss＝整個程式用多少；heap＝JS 資料用多少；在線人數；人最多的 3 個帳篷房間；超過 400MB 多記一行警告
setInterval(() => {
  const m = process.memoryUsage();
  const mb = (n) => Math.round(n / 1e6);
  const tops = [...homeRooms.entries()]
    .map(([k, r]) => [k, r.players.size])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, n]) => `${String(players[k]?.nm ?? k).slice(0, 8)}:${n}`)
    .join(' ');
  console.log(`[記憶體] rss ${mb(m.rss)}MB heap ${mb(m.heapUsed)}/${mb(m.heapTotal)}MB 外部 ${mb(m.external)}MB 緩衝 ${mb(m.arrayBuffers)}MB 在線 ${io.engine.clientsCount} 帳篷 ${homeRooms.size}${tops ? `（${tops}）` : ''}`); // 12/15：外部、緩衝大＝存檔暫存；都小但 rss 大＝開機讀檔沒還
  const ts = translateStats();
  const tr = { call: (ts.call ?? 0) - diagTr.call, fail: (ts.fail ?? 0) - diagTr.fail };
  diagTr = { call: ts.call ?? 0, fail: ts.fail ?? 0 };
  // 🔎 12/16：rss 拆開看 → 匿名（真的在用的）／檔案（程式檔載進來占著的，可以丟掉）＋用的是哪種記憶體管理
  try {
    const st = fs.readFileSync('/proc/self/status', 'utf8');
    const kb = (k) => Math.round(Number(st.match(new RegExp(`${k}:\\s+(\\d+)`))?.[1] ?? 0) / 1024);
    console.log(`[記憶體] 拆開：真的在用 ${kb('RssAnon')}MB、程式檔 ${kb('RssFile')}MB、共用 ${kb('RssShmem')}MB、開機以來最高 ${kb('VmHWM')}MB｜${MEM_ALLOC}`);
  } catch {}
  console.log(`[記憶體] 這 5 分鐘：打開網頁 ${diag5.page}、API ${diag5.api}、新連線 ${diag5.conn}（輪詢 ${diag5.poll}）、開帳篷房 ${diag5.home}、翻譯 ${Math.max(0, tr.call)}（失敗 ${Math.max(0, tr.fail)}）`);
  Object.keys(diag5).forEach((k) => (diag5[k] = 0));
  console.log(diag5mText()); // 🔎 12/18：送出量、卡頓、CPU、被限速、進場資料大小（跟平常比）
  if (m.rss > 400e6) console.log('[記憶體] ⚠️ 快到 512MB 上限了');
}, 300000).unref();

// 🦪 12/25 潮間帶：退水前 5 分鐘、開始退水、快漲回來、漲回來 → 跟線上的人說一聲（前端看在不在湖畔決定要不要跳提示）
const tideSaid = { soon: '', low: '', end: '', high: '' };
setInterval(() => {
  const tn = tideNow();
  if (tn.nextMs === Infinity) return;
  const say = (k, key, msg) => {
    if (tideSaid[k] === key) return;
    tideSaid[k] = key;
    io.emit('tide', msg);
  };
  if (tn.soon) say('soon', String(Math.round((Date.now() + tn.nextMs) / 60000)), { st: 'soon', min: Math.max(1, Math.round(tn.nextMs / 60000)) });
  if (tn.low) {
    say('low', tn.id, { st: 'low', id: tn.id, min: Math.round(tn.leftMs / 60000) });
    if (tn.leftMs <= 5 * 60000) say('end', tn.id, { st: 'ending', id: tn.id, min: Math.max(1, Math.round(tn.leftMs / 60000)) });
  } else if (tideSaid.low && tideSaid.high !== tideSaid.low) say('high', tideSaid.low, { st: 'high' });
}, 20000);

httpServer.listen(PORT, () => {
  storage.setOwner(MY_ID); // 🤝 存檔讀完、開好了：之後由這台管存檔
  console.log(`🔥 營地伺服器已啟動：http://localhost:${PORT}`);
});
