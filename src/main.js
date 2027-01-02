import { isAlt, switchTo, swapped } from './game/altSwap.js'; // 🎭 作者分身：一定要放第一個
import { STORY_LINES } from './game/storyLines.js'; // 📖 書本屋
import { randomName, isAutoName } from './social/names.js';
import * as THREE from 'three';
import './style.css';
import { t, translateStatic, lang } from './i18n/i18n.js';
import { fixEmoji } from './ui/emojiFix.js';
import { Player } from './player/Player.js';
import { InputController } from './player/InputController.js';
import { ActionStateMachine } from './player/ActionStateMachine.js';
import { loadCharacter, DEFAULT_MODEL_URL } from './player/characters/loadCharacter.js';
import { ProceduralFox } from './player/characters/ProceduralFox.js';
import { createFishingRod } from './player/props.js';
import { ROD_SHOP, rodPerk, rodPerkLines, PAINT_ROD, PAINT_STAR, PAINT_RODS, ROD_PALETTE, PAINT_DEFAULT, paintSkin, isPaintRod } from './game/rods.js';
import { AUTHOR_MARK } from './game/nameRules.js';
import { LURES, LURE_IDS, RELEASE_PER, RELEASE_DAY_MAX, ALL_LURES, BUG_BAIT, LURE_BAG_MAX } from './game/lures.js';
import { XEV_GIFTS, XEV_BOX_GAIN, boxDays, SNOWMAN } from './game/xmasEvent.js';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera.js';
import { createGamepad, padHtml } from './player/GamepadInput.js'; // 🎮 遊戲手把
import { ZzzBubbles } from './fx/ZzzBubbles.js';
import { HUD, compactScreen } from './ui/HUD.js';
import { MobileControls, isTouchDevice } from './ui/MobileControls.js';
import { JoinScreen, autoProfile, saveProfile } from './ui/JoinScreen.js';
import { MixerPanel } from './ui/MixerPanel.js';
import { PomodoroPanel } from './ui/PomodoroPanel.js';
import { JukeboxPanel } from './ui/JukeboxPanel.js';
import { NetworkClient } from './network/NetworkClient.js';
import { makeNameTag, RemotePlayers, setRemoteHeight, setRemoteSpot, setCharScale, setRemoteFireSeats, setRemoteBoat } from './network/RemotePlayers.js';
import { wearOfCodes } from './network/RemotePlayers.js';
import { BOAT_LIST, BOAT_FROM, BOAT_MS, FEED_PRICE, FEED_MS, BOATS, OWN_BOAT_PRICE, OWN_NAME_MAX, BOAT_COLORS } from './game/boats.js';
import { FIRE_HOT, COOP_GAIN, COOP_MIN_TAPS, COOP_SEC } from './game/river.js';
import { POND, pondWorld } from './game/pondShape.js';
import { SpiritFollower } from './player/spiritFollower.js';
import { buildSpirit, SPIRIT_TYPES, SPIRIT_BY_ID } from './player/spirit.js';
import { parseSpirit } from './game/spiritRules.js';
import { SpiritGames, SPIRIT_GAMES } from './game/spiritGames.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { SONGS } from './audio/music.js';
import { CHALLENGE_BY_ID } from './game/dailyChallenge.js';
import { HOLIDAYS, HOL_TASK_BY_ID, HOL_TASK_GAIN, HOL_STEP_GAIN, HOL_START, HOL_END, HOL_MAZE_TASK } from './game/holiday.js';
import { MAKEUP_ORDER, DAILY_BY_ID, WEEKLY_BY_ID, CAT_TROPHY, CAT_NAME, WEEKLY_PLANT_AT, WEEKLY_BAIT_AT, DAILY_GAIN, STAMP_ALL_PC, DAILY_DUP_PC, WEEKLY_DUP_PC } from './game/quests.js';
import { RoomManager } from './rooms/RoomManager.js';
import { createForestRoom } from './rooms/forestRoom.js';
import { createTentRoom } from './rooms/tentRoom.js';
import { createFocusPortal } from './rooms/focusPortal.js';
import { createTreehouseRoom } from './rooms/treehouseRoom.js';
import { createLakeRoom, LAKE_WATER_Y } from './rooms/lakeRoom.js';
import { createSocialTentRoom } from './rooms/socialTentRoom.js';
import { createHomeRoom } from './rooms/homeRoom.js';
import { ShopPanel, tintable } from './ui/ShopPanel.js';
import { BuildPanel } from './ui/BuildPanel.js';
import { createBuildStamp } from './ui/BuildStamp.js';
import { createBuildBulk } from './ui/BuildBulk.js';
import { setupGoalMat } from './ui/goalMat.js';
import { merJanGadget } from './ui/merJanGadget.js';
import { merWeekHtml } from './ui/merWeekView.js';
import { aquaDexTab, aquaToast } from './ui/AquaDex.js';
import { createVans } from './ui/vans.js'; // 🚐🚃 露營車、拖車屋的互動
import { createDiceParty } from './ui/diceParty.js'; // 🎲 12/29 桌遊組
import { createStarGaze } from './ui/StarGaze.js'; // 🔭 12/29 望遠鏡看星星、找星座
import { createHotpot } from './ui/hotpot.js'; // 🍲 大圓桌火鍋
import { createCampCar } from './social/campCar.js'; // 🚙 開車在營區繞
import { AQUA_ITEMS, nightWaterOn } from './game/aquatic.js';
import { LayoutSlots } from './ui/LayoutSlots.js';
import { createEggHints } from './ui/eggHints.js';
import { TitlePanel } from './ui/TitlePanel.js';
import { startTitleHint } from './ui/titleHint.js';
import { titleLabel } from './network/nameTag.js';
import { TITLE_BY_ID, setCustomTitles, tTitle } from './game/titles.js';
import { FurniturePreview } from './ui/FurniturePreview.js';
import { createDemoHome } from './game/demoHome.js';
import { WelcomeCard } from './ui/WelcomeCard.js';
import { UpdateNews } from './ui/UpdateNews.js';
import { ConfirmBuy } from './ui/ConfirmBuy.js';
import { buildYard } from './rooms/yardModels.js';
import { buildSign } from './rooms/signModels.js';
import { SIGN_BY_ID } from './game/signCatalog.js';
import { ALL_COLORS, CATALOG_BY_ID, gridOf, expandPrice, fishFits, stackAt, canAddTo, canPutOnTop, hasLoft, maxItems, ownMax, recycleValue } from './game/furnitureCatalog.js';
import { YARD_BY_ID, YARD_USES } from './game/yardCatalog.js';
import { FUR_PALETTES } from './player/characters/furPalettes.js';
import { BASE_FUR, PREMIUM_FUR, TAILS, EARS, TAIL_BY_ID, EAR_BY_ID, SPECIES_TAIL, SPECIES_EARS } from './game/looks.js';
import { setupInbox } from './ui/InboxUI.js';
import { createNoteReply } from './ui/NoteReply.js';
import { GuestPanel } from './ui/GuestPanel.js';
import { WeekPick } from './ui/WeekPick.js'; // 🎁 12/9 每週任務做完自己挑
import { setupPairEmotes } from './social/pairEmotes.js'; // 👯 12/12 雙人動作彩蛋
import { setupSpiritMeet } from './social/spiritMeet.js'; // 🤝 12/18 兩個玩家靠近，小精靈互動
import { CagePanel } from './ui/CagePanel.js'; // 🪤 12/11 水底籠子
import { BUG_ON_MIN, HOUSE_SLOTS, HOUSE_MAX, lampOpen } from './game/lampBugs.js';
import { giftIcon, giftPic, dishIcon, dishPicUrl, dexIcon, smallIcon, picUrl } from './ui/itemPic.js';
import { setupLampBugs, bugSizeLine } from './ui/LampBugUI.js';
import { setupCarousel } from './ui/carousel.js'; // 🎠 3/1 櫻花旋轉木馬
import { setupTreasureMap } from './ui/TreasureMapUI.js'; // 🗺️ 1/25 每週藏寶圖
import { tmOpen } from './game/treasureMap.js';
import { setupChick } from './ui/ChickUI.js'; // 🐣 彩蛋節的小雞
import { buildChick } from './rooms/chickModel.js';
import { setupEggFest } from './ui/EggFestUI.js'; // 🥚 3/26 彩蛋節
import { EG_TABLE, EG_BIG } from './game/eggFest.js';
import { setupSquirrels } from './ui/SquirrelUI.js'; // 🐿️ 4/2 松鼠搗蛋
import { mazeMakeup, mazeOpen } from './game/mistMaze.js';
import { setupHandHold } from './ui/HandHold.js'; // 🤝 12/26 牽手
import { echoOf } from './player/outfitParrot.js'; // 🦜 學舌
import { setupCocoa } from './ui/CocoaUI.js'; // ☕ 12/31 請新朋友喝熱可可
import { setupParrots } from './ui/ParrotUI.js'; // 🦜 3/15 鸚鵡
import { parrotOpen } from './game/parrots.js';
import { setupFlowerShop } from './ui/FlowerShopUI.js'; // 💐 5/1 花車、鬱金香小屋、蜂巢小屋
import { setupFruitTrees } from './ui/FruitTreeUI.js'; // 🌳 3/15 搖樹、木桶果樹
import { setupNightWater } from './ui/NightWaterUI.js'; // 🔦 12/11 夜間照水
import { setupTidal } from './ui/TidalUI.js'; // 🦪 12/25 潮間帶
import { setupEnnichi } from './ui/EnnichiUI.js'; // 🏮 營地緣日
import { shrimpOpen } from './game/shrimpPond.js';
import { setupSpiderNest } from './ui/SpiderNestUI.js'; // 🕸️ 2/22
import { setupShrimpGame } from './ui/ShrimpGame.js'; // 🎣 12/12 釣蝦場（1/15 開）
import { setupOctopus } from './ui/OctopusGame.js'; // 🐙🦑 12/12 章魚壺、夜釣（1/8 開）
import { RideAgainBtn } from './ui/RideAgainBtn.js'; // 🚲 12/9 營地下車後再騎上去
import { dmListHtml, appendDm, addDmTranslations, bindDmCopy, friendRowHtml, friendChipHtml, friendView as frViewMode, setFriendView, dmEmojiBtn, bindDmEmoji } from './ui/dmView.js'; // 💬 12/9 密頻像 LINE、可以複製
import { askTentName, demoTents } from './ui/tentNameReq.js'; // 🏷️ 12/8 帳篷取名
import { translateChat, translateChatEx, translateEnabled, setTranslateEnabled, setTranslateServer, detectLang, myTrLang } from './network/chatTranslate.js';
import { ANNOUNCE_TPL, ANNOUNCE_SHOW_MS } from './game/announce.js';
import { GiftPanel } from './ui/GiftPanel.js';
import { GIFT_FURNITURE } from './game/furniture.js';
import { TENT_STYLE_BY_ID, styleOf, tentTexture } from './game/tentStyles.js';
import { createCampgroundRoom } from './rooms/campgroundRoom.js';
import { BOAT_RACE, RACE_CPS, RACE_BUOYS, raceTouch, raceCpsOf, ROUTE_KINDS } from './game/boatRace.js';
import { RACE_LANTERNS, makeRaceRoute, HUNT_SPOTS, HUNT_COUNT, HUNT_MIST, HUNT_GAIN, spotFree } from './game/miniSpots.js';
import { TENT_SHAPE_BY_ID, buildTentShell } from './game/tentShapes.js';
import { lowpoly, updateNearFade } from './rooms/shared.js';
import { FURNITURE_BY_ID, TENT_PRICE, buildFurniture } from './game/furniture.js';
import { SpeechBubbles } from './fx/SpeechBubbles.js';
import { SocialPanel } from './ui/SocialPanel.js';
import { ShrinePanel } from './ui/ShrinePanel.js';
import { LanguagePicker } from './ui/LanguagePicker.js';
import { NoticePanel } from './ui/NoticePanel.js';
import { abroadHtml, bindAbroad, kofiHtml, looksForeign } from './ui/kofi.js';
import { ChannelPanel } from './ui/ChannelPanel.js';
import { CairnPanel } from './ui/CairnPanel.js';
import { zoneName, LAYOUT as CAMP_LAYOUT } from './rooms/campLayout.js';
import { RitualGuide } from './ui/RitualGuide.js';
import { RedPackUI } from './ui/RedPackUI.js';
import { createRedPackFx } from './scene/redpackFx.js';
import { createEggFx } from './scene/eggFx.js';
import { initMagicCircle } from './scene/magicCircle.js';
import { initKitePals } from './scene/kitePals.js'; // 🪁 兩隻魚風箏互相追
import { initRainParty, isRainy } from './scene/rainParty.js'; // 🌧️ 穿青蛙雨衣跳舞＝雨中跳舞
import { kiteSky } from './player/kite.js';
import { kiteC } from './game/kite.js';
import { initRobotPals } from './scene/robotPals.js'; // 🤖 紙箱機器人站一起燈會閃
import { initWafuShow } from './scene/wafuShow.js'; // 👘 1 月和風造型的特效
import { initSweetShow } from './scene/sweetShow.js'; // 🍓 2 月草莓造型的特效
import { initSchoolShow } from './scene/schoolShow.js'; // 🎓 4 月學院外套的特效
import { initSpringShow } from './scene/springShow.js'; // 🌸🎋🧜‍♀️ 3 月漢服、人魚裝的特效
import { initMagicShow } from './scene/magicShow.js'; // 🪄 魔法裝在魔法陣旁邊的動作
import { createEggFx2 } from './scene/eggFx2.js';
import { initNewYear } from './ui/newYearUI.js';
import { HB_DM } from './game/cnyRed.js';
import { initContest } from './ui/ContestUI.js'; // 👗 每月穿搭比賽
import { initLantern } from './ui/LanternUI.js'; // 🏮 2/12～2/20 元宵花燈
import { initMarket } from './ui/MarketUI.js'; // 🛍️ 週末市集
import { initCnyRed } from './ui/cnyRedUI.js'; // 🧧 2/5～2/11 新春紅包
import { EGG_BITS } from './game/emoteEggs.js';
import { EMOTE_IDS } from './social/emotes.js';
import { createOwl } from './scene/owl.js';
import { buildBoatPreview } from './rooms/boatLayer.js';
import { RP, RP_OUTFIT } from './game/redpack.js';
import { HelpPanel, spiritRuleLines } from './ui/HelpPanel.js';
import { isXmas, monthOn } from './game/season.js';
import { setupFrameFocus } from './ui/FrameFocus.js';
import { BoardGameUI } from './ui/BoardGameUI.js';
import { GIFT_CATS, giftMaxN, giftInfo, basketCat, GIFT_DAILY_CAP, GIFT_MIN_DAYS } from './game/gifts.js';
import { FIRE_SEATS } from './rooms/fireSeats.js';
import { SHOP_FRONT } from './rooms/shop.js';
import { LakeNews } from './ui/LakeNews.js';
import { TreePanel } from './ui/TreePanel.js';
import { ShareCard } from './ui/ShareCard.js';
import { ORNAMENT_BY_ID } from './game/ornaments.js';
import { STONE_FLAG, CAIRN_MAX } from './rooms/cairns.js';
import { FishingGame } from './fishing/FishingGame.js';
import { FISH, packFish, stars } from './fishing/fishData.js';
import { todaySpecial, isOpen, taipeiDay, open1204, openNext, open1211 } from './game/dailySpecial.js';
import { NB_GIFTS, NB_DAYS } from './game/newbie.js';
import { FishingUI } from './ui/FishingUI.js';
import { createMistForestRoom } from './rooms/mistForestRoom.js';
import { createMazeRoom } from './rooms/mazeRoom.js';
import { createOnsenRoom } from './rooms/onsenRoom.js';
import { initOnsen } from './ui/OnsenUI.js';
import { onsenOn } from './game/onsen.js'; // 🧭 12/20 迷霧迷宮（週末）
import { OUTFITS, OUTFIT_BY_ID, OUTFIT_SLOTS, withColors } from './game/outfits.js';
import { FittingRoom } from './ui/FittingRoom.js'; // 👒 12/23 試衣間
import { GATHER_ITEMS, GATHER_BY_ID, GATHER_TYPES, GATHER_DEX_BONUS, NET_PRICE, isNight, taipeiMonth, isLimited, gatherOpen, inSeason, gatherDexItems } from './game/gathering.js';
import { CROPS, CROP_BY_ID, WATER_MAX, OVERRIPE_MS } from './game/garden.js';
import { FISH_CRAFT, craftableFish, FERT_MAX, DOUGH_MAX } from './game/fishCraft.js';
import { playBake } from './ui/BakeGame.js';
import { initModTools, setModOn, modBtn, openModSheet, openModPeople } from './ui/ModTools.js';
import { playFishPaste } from './ui/FishPasteGame.js';
import { haveOf, canMake, specLabel, materialOf, EGGS, GARDEN_EXTRAS, FISH_FOODS, DRIED, takeMaterials } from './game/materials.js';
import { sdoughable, dryable, DRY_OUT } from './game/seafood.js';
import { RECIPES } from './game/crafting.js';
import { cookStyle, cookShell, nextStep } from './ui/CookPanel.js'; // 🍲 12/24 料理介面新版
import { POT_POS } from './rooms/campExtras.js';
import { openSalts } from './ui/BathPanel.js'; // 🧴 2/1 入浴劑
import { bathPicture } from './game/bathPicture.js';
import { LegendShow } from './rooms/legendShow.js';
import { HEN_COLORS, HEN_MAX, COOP_PRICE, FEED_PER_DAY, HEN_FROM, canFeed } from './game/hens.js';
import { LEGENDS, LEGEND_BY_ID } from './game/legendRules.js';
import { tideOpen, TIDE_HOURS, TIDE_MIN } from './game/tidal.js';
/** 🎨 12/18 作者「為何看不到顏色」：衣櫃色票本來只畫第一個顏色；女僕那套第一色都是白色蕾絲 → 4 顆都白。
 *   每一色的第一個顏色都一樣時，改成斜一半「白蕾絲＋第二色」，看得出差別 */
const wdHex = (c) => `#${(c ?? 0).toString(16).padStart(6, '0')}`;
/** 🎨 12/18 一色一買：這件買了哪幾色（舊資料沒有記錄＝只有現在穿的那色）；月票造型不用一色一買 */
const ownColsOf = (lk, o) => (o.src !== 'fish' ? o.colors.map((_, i) => i) : lk.oc?.[o.id] ?? (lk.outfits?.includes(o.id) ? [lk.wearC?.[o.id] | 0] : []));
const wdSw = (o, cc) => (cc[1] != null && o.colors.every((x) => x[0] === cc[0]) ? `linear-gradient(135deg, ${wdHex(cc[0])} 45%, ${wdHex(cc[1])} 45%)` : wdHex(cc[0]));
import { SOOTY_AT, SEASONINGS, SEASON_BY_ID, SEASON_PRICE, SEASON_USES, SEASON_MAX, POT_MAX, POT_RECIPES, POT_GROUPS, DARK, FLAVORS, FLAVOR_TOTAL, unlockHave, unlockLabel, potResult, POT_AQ_TYPES, POT_AQ_NO } from './game/potCooking.js';
import { initAwayNews, replyBoxHtml, bindReplyBox } from './ui/AwayNews.js';
import { DISHES, DISH_BY_ID, dishName, myDishes as ownedDishes, activeBuff, DISH_FX, BUFFS, BUFF_MS, homeCanCook, dishOn, dishLimited, seaOk, spaEggN, spaEggOk, OVEN_GAME, bookOver } from './game/cooking.js';
import { museumItems, museumCats, MUSEUM_BY_ID, dishFits } from './game/museum.js';
import { autoLayout } from './game/autoLayout.js';
import { TRASH, TRASH_BY_ID, RECYCLE_DAILY_CAP } from './game/trash.js';
import { PASS, PASS_TIERS, PASS_TIER_LIST, PASS_PLANS, FREE, sponsorTier } from './game/pass.js';
import { MER_ROOMS, MER_NEAR, MER_TRADES, MER_TRADE_BY_ID } from './game/merchant.js';
import { detectSource, inAppKind, isStandalone, installKind } from './game/sources.js';
let climbTold = false; // 🗼 這次開遊戲教過爬樓梯了沒

// 網址參數（開發測試用）
//   ?idle=5        掛機巡航等待秒數
//   ?model=x.glb   指定角色模型
//   ?touch=1       在桌機強制顯示手機控制
//   ?server=網址   連到指定的伺服器（預設＝同一個網站）
//   ?name=小狐&fur=2&species=1  跳過進場畫面直接進入（測試用；species：0 狐狸 1 貓 2 熊 3 兔 4 熊貓 5 柴犬）
//   ?room=lake_dock   直接從某個房間開始（測試用）
const params = new URLSearchParams(location.search);
const IDLE_AFTER = Number(params.get('idle')) || 60;
const MODEL_URL = params.get('model') || DEFAULT_MODEL_URL;

/** 線上人數顯示用的地點名稱 */
const PLACE = { forest_main: '營火旁', tent_focus: '帳篷裡', treehouse_music: '樹屋上', lake_dock: '湖畔', tent_social: '交流帳篷裡', campground: '帳篷營地', home: '帳篷裡', mist_forest: '迷霧森林', maze: '迷霧迷宮', onsen: '溫泉谷' };

async function init() {
  // 🔗 11/17 從嵌入的網站按「用瀏覽器打開」過來：用一次性代碼把原本的角色、進度接過來，再重新整理一次
  if (params.get('xfer')) {
    const clean = new URL(location.href);
    clean.searchParams.delete('xfer');
    try {
      const r = await fetch(`/api/xfer/${encodeURIComponent(params.get('xfer'))}`);
      const j = r.ok ? await r.json() : null;
      if (j?.ok && j.data?.['cozy-campfire-vid']) {
        for (const [k, v] of Object.entries(j.data)) if (/^cozy/.test(k)) localStorage.setItem(k, v);
      }
    } catch {
      /* 接不過來就當新的開始 */
    }
    location.replace(clean.href);
    return;
  }
  fixEmoji(); // 🔤 舊電腦看不到的新圖案
  translateStatic(); // index.html 裡的固定文字
  // 📲 桌面捷徑的名字跟著遊戲語言（11/09）：iPhone 看 apple 標題、Android／電腦看 manifest
  try {
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', t('迷霧營地'));
    document.querySelector('link[rel="manifest"]')?.setAttribute('href', `/manifest.webmanifest?lang=${encodeURIComponent(document.documentElement.lang || '')}`);
  } catch {
    /* 沒關係 */
  }
  // 角色模型先開始找（要問伺服器一次），同時去蓋場景，不用乾等
  const characterReady = loadCharacter(MODEL_URL);
  // ---------- Renderer ----------
  const container = document.getElementById('app');
  // 🔋 省電模式（手機自動開）：解析度低一點、不畫影子、每秒最多 30 張；掛機時再降到 12 張
  // 🛟 當機保護：上次沒有正常關掉（平板記憶體不夠，瀏覽器把分頁關掉重開），這次自動用最省的畫質
  let crashCount = 0;
  let backDone = false; // 🛟 當機重開後回原地：只做一次
  let campZoneRef = null; // 帳篷營地現在在哪一區（後面才定義）
  try {
    crashCount = Number(localStorage.getItem('cozy-boot') || 0);
    localStorage.setItem('cozy-boot', String(crashCount + 1));
  } catch {
    /* 無痕模式 */
  }
  const bootOk = () => {
    try {
      localStorage.setItem('cozy-boot', '0');
    } catch {
      /* 無痕模式 */
    }
  };
  addEventListener('pagehide', bootOk); // 正常關掉、換頁：不算當機
  // 🛟 12/5：iPad 記憶體不夠時 Safari 會直接把分頁砍掉重開（不會有任何事件）→ 玩超過 5 分鐘後被砍，cozy-boot 已經歸零認不出來
  //   另外用 sessionStorage 記「這一頁是不是正常關掉的」：沒記到＝被砍掉重開
  let killed = false;
  try {
    killed = !!sessionStorage.getItem('cozy-last-room') && sessionStorage.getItem('cozy-clean') !== '1';
    sessionStorage.removeItem('cozy-clean');
    addEventListener('pagehide', () => sessionStorage.setItem('cozy-clean', '1'));
  } catch {
    /* 無痕模式 */
  }
  setTimeout(bootOk, 5 * 60000); // 穩穩玩了 5 分鐘也不算
  const ua = navigator.userAgent;
  // 平板（iPad 接鍵盤觸控板時也算）：一律省電，避免記憶體不夠被關掉
  const tablet = (/iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua));
  const safeMode = (crashCount >= 1 || killed || params.has('safe')) && !params.has('hq'); // 🛟 被砍掉重開也算
  const lowPower = (isTouchDevice() || tablet || safeMode || params.has('lowpower')) && !params.has('hq');
  const renderer = new THREE.WebGLRenderer({ antialias: !lowPower, powerPreference: lowPower ? 'low-power' : 'high-performance' });
  const pixelRatio = Math.min(window.devicePixelRatio, safeMode ? 1 : lowPower ? 1.25 : 2);
  // 畫面資源被瀏覽器收回（記憶體不夠）：重新整理一次，下次會自動用省電畫質
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    removeEventListener('pagehide', bootOk);
    try {
      localStorage.setItem('cozy-boot', '1');
      // 🛠️ 作者 11/27：在自己帳篷布置時被重新整理 → 重新進來後自動回到帳篷（不要丟在營火）
      if (roomMgr?.current?.id === 'home' && roomMgr.current.mine) sessionStorage.setItem('cozy-back-home', '1');
      else if (roomMgr?.current?.id === 'home') {
        // 🛟 在朋友的帳篷：進門時記好是哪一間了，只更新時間
        const last = JSON.parse(sessionStorage.getItem('cozy-last-room') || 'null');
        if (last?.hid) sessionStorage.setItem('cozy-last-room', JSON.stringify({ ...last, at: Date.now() }));
      } else if (roomMgr?.current) sessionStorage.setItem('cozy-last-room', JSON.stringify({ id: roomMgr.current.id, zone: roomMgr.current.id === 'campground' ? campZoneRef?.() ?? null : null, at: Date.now() }));
    } catch {
      /* 無痕模式 */
    }
    setTimeout(() => location.reload(), 300);
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lowPower; // 營火的點光源影子要畫 6 次，手機最吃電
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // 影子隔一幀重畫（見 frame()）
  container.appendChild(renderer.domElement);

  // ---------- Scene & Camera ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 400);

  // ---------- 房間（地點） ----------
  const forest = createForestRoom();
  const rooms = {
    forest_main: forest,
    tent_focus: createTentRoom(),
    treehouse_music: createTreehouseRoom(),
    lake_dock: createLakeRoom(),
    tent_social: createSocialTentRoom(),
    campground: createCampgroundRoom(), // 帳篷營地：大家的帳篷排在一起
    home: createHomeRoom({ lite: lowPower }), // 我的帳篷（每個人的帳篷共用這個房間，進來時換上主人的擺設）
    mist_forest: createMistForestRoom({ lite: lowPower }), // 迷霧森林：採蘑菇、果實、野花，晚上有螢火蟲
    onsen: createOnsenRoom({ lowFx: lowPower }), // ♨️ 溫泉谷：1/4 起（營火廣場樹屋旁邊的門口）；走進去才蓋
    maze: createMazeRoom(), // 🧭 迷霧迷宮：週六、週日才開（迷霧森林最裡面的木拱門）
  };
  const { world, campfire } = forest;
  if (lowPower) campfire.light.castShadow = false; // 省電模式不算影子
  if (lowPower) campfire.setLowFx(true); // ⚡ 施工區 19（規範 13）：手機、平板營火粒子減半
  world.setPixelRatio(pixelRatio);

  // ---------- Player ----------
  const input = new InputController();
  const character = await characterReady;
  const player = new Player(character);
  // 出生在營火周圍隨機一點，避免大家疊在一起
  // 🌱 作者 12/1 看新手數字：第 1 步「走到營火」掉 3 成 → 第一次來的人直接出生在營火旁（外圈木頭的空隙，3.1 公尺），第 1 步一進來就完成
  const firstVisit = RitualGuide.isNewbie();
  const NEWBIE_GAPS = [-1.62, -2.4, 0.9]; // 外圈木頭之間的空隙；避開告示牌、小舖、回收桶（12/1 一個一個拍過）
  const spawnAngle = firstVisit ? NEWBIE_GAPS[Math.floor(Math.random() * NEWBIE_GAPS.length)] : Math.random() * Math.PI * 2;
  const spawnR = firstVisit ? 3.1 : 5.5;
  forest.spawn = { x: Math.sin(spawnAngle) * spawnR, z: Math.cos(spawnAngle) * spawnR, ry: spawnAngle + Math.PI };
  scene.add(player.mesh);

  const cameraRig = new ThirdPersonCamera(camera, renderer.domElement, player, input, {
    idleAfter: IDLE_AFTER,
    occluders: forest.occluders,
    onIdleChange: (idle) => document.body.classList.toggle('is-idle', idle),
  });
  cameraRig.noIdle = firstVisit; // （小任務建好後改成看小任務）🌱 新手小任務還沒做完：不進掛機巡航（鏡頭飄走，新朋友會以為壞掉）

  // ---------- UI、聲音、動作 ----------
  const hud = new HUD();
  let myAge = 99;
  /** 🛒 新手任務做完後亮的小舖按鈕（12/31）：start 開始亮、seen 打開過小舖就收起來；'1'＝亮著、'2'＝看過了 */
  const shopTip = {
    on: false,
    set(v) {
      try {
        localStorage.setItem('cozy-shop-tip', v);
      } catch {
        /* 無痕模式 */
      }
      this.on = v === '1';
      this.draw?.();
    },
    start() {
      this.set('1');
    },
    seen() {
      if (!this.on) return;
      this.set('2');
      net.socket?.emit('kidStep', { id: 'k_shop' }); // 📊 /stats「🛒 打開小舖」
    },
  };
  try {
    shopTip.on = localStorage.getItem('cozy-shop-tip') === '1';
  } catch {
    /* 無痕模式 */
  }
  /** 🎫 月票、☕ 贊助假髮：伺服器開了（PASS_ON=1）才顯示 */
  let payOn = false;
  let myStreak = 1;
  // ---------- 🌱 新手：功能慢慢打開（老玩家一進來就全部都有） ----------
  //   0 第一次來：只留人數、名字、松果、去哪裡　1 疊完石頭：📖 圖鑑、👤 存檔
  //   2 釣到魚或玩滿 10 分鐘：👒 造型、🔥 約朋友　3 松果夠買帳篷：💡 今日小靈感　4 買了帳篷或第二天：全部
  const STAGE_KEY = 'cozy-stage';
  let stage = (() => {
    try {
      const v = localStorage.getItem(STAGE_KEY);
      if (v != null) return Number(v);
    } catch {
      /* 無痕模式 */
    }
    return RitualGuide.isNewbie() ? 0 : 4;
  })();
  const applyStage = () => {
    for (let i = 0; i <= 4; i++) document.body.classList.toggle(`stage-${i}`, i === stage);
  };
  const phoneUp = () => document.body.classList.contains('touch') && innerWidth < 600 && innerHeight > innerWidth;
  const STAGE_MSG = {
    // 作者 11/25：手機上「圖鑑」「❓ 問題」收在「⋯」裡、造型改到背包 → 說法跟著改
    1: () => (phoneUp() ? t('📖 「圖鑑」打開了（上面「⋯」裡）：釣到的魚、採到的東西都會收在這裡') : t('📖 上面多了「圖鑑」：釣到的魚、採到的東西都會收在這裡')),
    2: () => t('👒 造型（「🎒 背包 → 👒 造型」）和「🔥 約朋友」打開了：朋友點你的連結進來玩 1 分鐘，就送你今天的造型'),
    3: () => (phoneUp() ? t('📖 不知道怎麼玩？點上面「⋯」→「❓ 問題」，有營地手冊') : t('📖 不知道怎麼玩？點上面的「❓ 問題」，有營地手冊')),
    4: () => t('🎉 營地全部打開了：到「🏪 營地小舖」買帳篷，也可以用「🧭 去哪裡」到迷霧森林採集'),
  };
  const setStage = (n, quiet = false) => {
    if (n <= stage) return;
    stage = n;
    try {
      localStorage.setItem(STAGE_KEY, String(n));
    } catch {
      /* 無痕模式 */
    }
    applyStage();
    if (!quiet && STAGE_MSG[n]) setTimeout(() => hud.toast(STAGE_MSG[n](), 6500), 1200);
  };
  applyStage();
  setTimeout(() => setStage(2), 10 * 60000); // 玩滿 10 分鐘
  if (safeMode && crashCount >= 1) setTimeout(() => hud.toast(t('🛟 上次好像沒有順利載入，這次先用省電畫質，比較不會被關掉'), 6000), 4000);
  const mobile = isTouchDevice() ? new MobileControls(input) : null;
  /** 📱 手機直放（作者 11/24 精簡用） */
  const compactPortrait = () => !!mobile && innerWidth < 600 && innerHeight > innerWidth;
  setupFrameFocus(); // 🖱️ 被遊戲入口網站嵌進去時：先「點一下開始」，鍵盤才收得到

  const audio = new AudioEngine();
  // 手機瀏覽器只允許在「點擊的當下」開始播放聲音，所以每次觸控／點擊／按鍵都順便確認一次
  // （用 capture 階段，搖桿、按鈕擋掉事件傳遞也不影響）
  const unlockAudio = () => audio.unlock();
  // 注意：iPhone 只承認「手指離開」(touchend) 與 click 是有效點擊，按下 (pointerdown) 不算
  for (const ev of ['touchend', 'click', 'keydown']) {
    window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  }
  const mixer = new MixerPanel(audio);
  setInterval(() => ritual && mixer.allowTip(!ritual.kidMode && !ritual.justDone), 4000); // 🎵 12/15 作者：新手小任務做完才亮「有新歌」
  new LanguagePicker();
  const pomodoro = new PomodoroPanel({ audio, hud });
  pomodoro.onWindow = () => {
    const w = roomMgr?.current?.win;
    if (!w) return;
    w.setOpen(!w.open);
    pomodoro.setWindow(w.open);
    hud.toast(w.open ? t('🪟 打開紗網門：看得到外面營火廣場的大家') : t('🪟 放下帆布簾：專心一下'));
    focusFire();
  };
  // 🔥 12/19 專注帳篷的聲音（作者 14:30「有玩家喜歡營火的聲音」、14:31「保留本來在外面的聲響比例，也可以進去降低」）：
  //   營火聲從紗網門外傳進來（跟看到的營火同方向）；
  //   跟外面一樣＝營火、風、森林聲都照營火廣場的比例；帳篷裡小聲＝營火 25%（放下帆布簾 8%）、風和森林聲 50%
  let focusFireFull = false;
  try {
    focusFireFull = localStorage.getItem('cc_focus_fire') === 'full';
  } catch {
    /* 記不住就小聲 */
  }
  const focusFire = () => {
    const room = roomMgr?.current;
    if (room?.id !== 'tent_focus') return audio.setFirePosition({ x: 0, y: 0.5, z: 0 });
    audio.setFirePosition({ x: 0, y: 0.5, z: room.win.zf + 1.5 });
    const out = rooms.forest_main.audio;
    audio.setPresetLevel('wind', focusFireFull ? out.wind : 0.5);
    audio.setPresetLevel('ambient', focusFireFull ? out.ambient : 0.5);
    audio.setPresetLevel('fire', focusFireFull ? out.fire : room.win.open ? 0.25 : 0.08);
    pomodoro.setFire(focusFireFull);
  };
  pomodoro.onFire = () => {
    focusFireFull = !focusFireFull;
    try {
      localStorage.setItem('cc_focus_fire', focusFireFull ? 'full' : 'soft');
    } catch {
      /* 記不住也沒關係 */
    }
    focusFire();
    hud.toast(focusFireFull ? t('🔊 聲音跟外面營火廣場一樣') : t('🔉 帳篷裡小小聲，好專心'));
  };

  const zzz = new ZzzBubbles(scene);
  const actions = new ActionStateMachine({ player, campfire, world, cameraRig, hud, zzz, scene });
  input.onAction((name) => actions.handleAction(name));
  // 手機畫面小：提示用短版
  Object.defineProperty(actions, 'compact', { get: compactScreen });
  campfire.onCrackle = () => audio.crackleBurst();
  rooms.lake_dock.onSplash = () => audio.splash();

  // ---------- 多人連線 ----------
  const net = new NetworkClient({ url: params.get('server') || import.meta.env.VITE_SERVER_URL || undefined });
  setTranslateServer((text, src, to) => net.request('tr', { text, src, to })); // 🌐 伺服器翻譯（11/28）
  let shownHomeOwner = null; // 畫面上這個帳篷是誰的（伺服器的 owner 代碼）
  const remotes = new RemotePlayers(scene, zzz);
  /** 小任務引導（下面建立；先宣告，讓前面的事件也能通知它） */
  let ritual = null;
  const names = new Map();
  actions.onAddWood = () => {
    net.addWood();
    ritual?.event('wood');
  };
  actions.onRoastDone = (d) => {
    ritual?.event('roast', d);
    if (net.online) net.socket?.emit('roasted', { burnt: d >= 1 }); // 🍳 烤棉花糖幾次（解鎖隱藏食譜）
  };
  actions.onMeteor = () => ritual?.event('meteor');

  let roomMgr = null;
  const placeName = () => PLACE[roomMgr?.current.id] ?? '營火旁';
  // 🪟 12/19 專注帳篷紗網門外＝真的營火廣場（作者 14:04「沒有虛假」「名字、聊天泡泡都顯示」「感受到旁邊有人陪伴」）
  // 🐛 12/20 作者「專注帳篷裡有隱形人的 Zzz」：廣場上的人在營火旁打瞌睡，Zzz 以前冒在整個場景（帳篷裡也看得到）
  //   → 廣場的人用自己的 Zzz，放在廣場 group 裡（只有紗網門外看得到）
  const plazaZzz = new ZzzBubbles(rooms.forest_main.group);
  const plaza = new RemotePlayers(rooms.forest_main.group, plazaZzz); // 廣場上的人（只在帳篷裡時用，放在廣場 group 裡）
  const plazaSig = new Map();
  const focusPortal = createFocusPortal({ renderer, scene, camera, forest: rooms.forest_main, win: rooms.tent_focus.win, plaza, lowPower });
  const plazaOff = () => {
    plaza.reset([]);
    plazaSig.clear();
    focusPortal.clear();
  };
  net.on('plazaView', (m) => {
    if (roomMgr?.current?.id !== 'tent_focus' || !m) return;
    if (m.info) {
      const keep = new Set(m.info.map((p) => p.id));
      for (const id of [...plazaSig.keys()]) if (!keep.has(id)) (plaza.remove(id), plazaSig.delete(id));
      for (const info of m.info) {
        if (info.id === net.id) continue;
        const sig = JSON.stringify([info.name, info.fur, info.sp, info.tl, info.er, info.ot, info.oc, info.pb, info.rd, info.ti, info.sr]);
        if (plazaSig.get(info.id) === sig) continue;
        plazaSig.set(info.id, sig);
        const pl = plaza.add(info);
        if (pl) pl.refreshTag?.();
      }
    }
    if (m.s) plaza.applyStates(m.s, net.id);
  });
  net.on('octoInk', ({ id } = {}) => remotes.get(id)?.character?.inkFace?.(5)); // 🖤 12/21 別人被章魚噴墨
  net.on('lakeGlow', (m) => roomMgr?.current?.id === 'lake_dock' && rooms.lake_dock?.lakeGlow?.set(m?.list ?? [])); // 🌊 12/19 有人放生水母
  net.on('plazaChat', ({ id, text } = {}) => roomMgr?.current?.id === 'tent_focus' && focusPortal.say(id, text));
  const refreshOnline = () => {
    hud.setOnline(net.status, remotes.count + 1, placeName());
    hud.setChannel(net.online ? net.ch : 0);
  };

  // 點唱機
  const jukebox = new JukeboxPanel({
    onDisc: async (n) => {
      const r = await net.request('homeDisc', { n });
      r?.ok ? audio.sfx('tap') : hud.toast(t('現在換不了，等一下再試'));
      return !!r?.ok;
    },
    onPick: (i) => {
      audio.start();
      audio.sfx('needle');
      // 背景音樂原本是關的：點歌＝想聽，自動開到柔和的音量
      if (i >= 0 && audio.prefs.music === 0) {
        audio.setVolume('music', 0.45);
        hud.toast(t('🎵 背景音樂已打開，可以在右上角「聲音」調整'));
      }
      if (net.online) net.setSong(i); // 伺服器會廣播給樹屋／帳篷裡的每個人（包括自己）
      else {
        audio.setSharedSong(i);
        hud.toast(i < 0 ? t('🔇 音樂停止了') : t('🎵 點播了「{song}」', { song: SONGS[i].name }));
      }
    },
  });
  actions.onJukebox = () => jukebox.open(audio.songIndex);

  // 釣魚小遊戲（湖畔）
  const fishingUI = new FishingUI({ onPress: () => input.emitAction('roast') });
  // 🧭 釣客之路：擁有的釣竿、這週的懸賞魚
  fishingUI.getRods = () => look.rods ?? [];
  fishingUI.onPathOpen = async () => {
    if (!net.online) return;
    const res = await net.request('bountyInfo').catch(() => null);
    if (res?.ok) fishingUI.setBounty(res);
  };
  // 🍀 保底（作者 12/2）：連續 30 條沒遇到稀有魚，這條是湖神送的
  net.on('pity', ({ n }) => setTimeout(() => hud.toast(t('🍀 連續 {n} 條都沒遇到稀有魚，湖神送你一條 ★4 以上！', { n }), 5000), 2200));
  net.on('bounty', (b) => {
    audio.sfx('bell');
    hud.toast(b.all ? t('🎯 這週的懸賞魚全部達成！集章 +1（下週一換新的）') : t('🎯 達成本週懸賞：{fish} {cm} 公分以上！集章 +1', { fish: FISH[b.fish]?.name ?? '', cm: b.cm }), 6000);
  });
  fishingUI.onBoardOpen = async () => {
    if (!net.online) return;
    const res = await net.request('boardInfo').catch(() => null);
    if (res?.ok) fishingUI.setBoard(res.board, true, res.rec, res.wk);
  };
  let lastCatch = null;
  const fishing = new FishingGame({
    group: rooms.lake_dock.group,
    waterY: LAKE_WATER_Y,
    hud,
    ui: fishingUI,
    audio,
    cameraRig,
    onCatch: (index, size, perfect, shiny, trash) => {
      setStage(2, !!ritual?.kidMode); // 🌱 第一次釣到魚：造型、約朋友打開（12/31 新手任務中不跳說明，免得跟「做到了」疊在一起）
      ritual?.event('fish', { junk: !!FISH[index]?.junk });
      if (!FISH[index]?.junk && size > (todayLog.size ?? 0)) logToday({ fish: index, size }); // 分享文案用：今天最大的魚
      const rec = fishingUI.record(index, size);
      lastCatch = { index, size, rec: { ...rec, shiny, trash, perfect } };
      fishingUI.showCard(index, size, lastCatch.rec);
      const ff = FISH[index];
      if (ff && !ff.junk && (ff.legend || ff.rarity >= 4 || shiny)) {
        const stars = (shiny ? '✨' + t('異色') + ' ' : '') + (ff.legend ? '👑' : `★${ff.rarity}`);
        setTimeout(
          () =>
            sharePop(t('🎉 釣到 <b>{stars} {name}</b>！', { stars, name: ff.name }), {
              icon: '🐟',
              big: t('釣到 {stars} {name}！', { stars, name: ff.name }),
              small: t('沒力氣出門的夜晚，在湖邊等到了牠'),
              text: t('我在迷霧森林露營地釣到 {stars} {name} 🐟 沒力氣出門的夜晚，一起來營火旁坐一下吧', { stars, name: ff.name }),
            }),
          2500,
        );
      }
      if (net.online) net.sendCatch(index, size, perfect);
      else fishingUI.setBoard([], false);
    },
    // 舉著魚起身走開：繼續舉著，走到哪都看得到（按「放下」或去做別的事才收起來）
    onKeep: (index, size, shiny) => {
      setTrophy({ index, size, shiny });
      hud.toast(t('🐟 舉著{name}到處炫耀吧！想收起來就按「放下」', { name: FISH[index]?.name ?? '' }), 4500);
    },
  });

  // ---------- 🐟 舉著魚到處走（炫耀） ----------
  /** 正舉著的魚 { index, size }（null＝沒有） */
  let trophy = null;
  let trophyChar = null; // 魚掛在哪個角色模型上（換造型後要重新掛）
  const trophyBtn = document.createElement('button');
  trophyBtn.type = 'button';
  trophyBtn.className = 'trophy-btn';
  trophyBtn.hidden = true;
  document.getElementById('ui').appendChild(trophyBtn);
  trophyBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  /** 換成舉著這條魚（null＝收進魚簍） */
  function setTrophy(f) {
    trophy = f;
    trophyChar = null;
    trophyBtn.hidden = !f;
    if (f) trophyBtn.textContent = t('🐟 放下{name}', { name: FISH[f.index]?.name ?? '' });
    else player?.character?.setProp('fish', false);
  }
  trophyBtn.addEventListener('click', () => {
    setTrophy(null);
    hud.toast(t('🐟 把魚收進魚簍了'));
  });
  rooms.lake_dock.fishing = fishing;
  // 🦢 天鵝船上有人舉魚炫耀：頂棚變淡，大魚不會穿出船頂（作者 11/27）
  rooms.lake_dock.boats?.setShowFn((riders) => riders.some((sid) => sid && (sid === net.id ? actions.state === 'showFish' : remotes.get(sid)?.state === 'showFish')));
  forest.fishing = fishing; // 營火河畔也用同一個釣魚遊戲
  // 🏃 電腦版 Shift 按一下切換跑步／走路
  const gamepad = createGamepad({ input, cameraRig, toast: (m, ms) => hud.toast(m, ms) }); // 🎮
  input.onRunToggle = (on) => hud.toast(on ? t('🏃 跑步模式（再按一次 Shift 變回走路）') : t('🚶 走路模式'), 1800);
  forest.seatTaken = (seat) => remotes.anyNear(seat.x, seat.z, 0.45); // 🪵 圓木有沒有人坐
  // 🛋️ 帳篷裡的沙發、坐墊、床：有人坐了就不能再坐（11/07：以前兩個人會疊在同一個位置）
  // 🛏️ 躺下的人在床中心往床尾 0.3 公尺（homeRoom 的 off），要量那一點，不然剛好量不到、兩個人疊在一起（玩家 12/30 回報）
  if (rooms.home) rooms.home.seatTaken = (seat) => (seat.sleep ? remotes.anyLying(seat.x + Math.sin(seat.a) * 0.3, seat.z + Math.cos(seat.a) * 0.3, seat.y, 0.4) : remotes.anyNear(seat.x, seat.z, 0.3));
  rooms.tent_focus.seatTaken = rooms.treehouse_music.seatTaken = (seat) => remotes.anyNear(seat.x, seat.z, 0.35); // 🪑 坐墊（作者 12/3）
  // 🪢 鞦韆、🪑 小搖椅：有人坐著才搖（自己坐、或附近有別人坐著）
  const seatedNear = (x, z, r) => (['sofa', 'eat', 'sleep', 'bounce'].includes(actions.state) && Math.hypot(player.position.x - x, player.position.z - z) < r) || remotes.anySeatedNear?.(x, z, r);
  rooms.campground.occupied = seatedNear;
  if (rooms.home) rooms.home.occupied = seatedNear;
  /** 🍲 這附近坐著幾個人（大圓桌火鍋） */
  if (rooms.home)
    rooms.home.seatedCount = (c, r) => {
      const at = (a, p) => ((a === 'sofa' || a === 'eat') && Math.hypot(p.x - c.x, p.z - c.z) < r ? 1 : 0);
      let n = at(actions.state, player.position);
      for (const p of remotes.players.values()) n += at(p.state, p.pos);
      return n;
    };
  // 特殊魚的出現條件：營火時間、整點釣魚大賽
  // 🎣 這一竿的魚由伺服器決定；順便核對人在哪裡（12/30 玩家回報「有人在營火上釣魚」＝畫面在湖邊、伺服器以為在營火）
  fishing.roll = async () => {
    if (!net.online) return null;
    const at = roomMgr.current.id;
    const r = await net.request('fishRoll', { at });
    if (r?.reason !== 'where' || roomMgr.current.id !== at) return r;
    await net.resync();
    return roomMgr.current.id === at ? net.request('fishRoll', { at }) : r;
  };
  fishing.context = () => ({ event: !!currentEvent()?.active, contest: !!(miniState?.active && miniState.kind === 'fish') });

  // ---------- 表情、聊天 ----------
  let myName = '';
  const bubbles = new SpeechBubbles(scene);
  // 🐟 舉著大魚講話：泡泡往上移到魚的上面（作者 11/22：字被魚蓋住）
  const fishBox = new THREE.Box3();
  const aboveFish = (ch, out) => {
    const f = ch?.heldFish;
    if (!f?.visible || !f.children.length) return;
    fishBox.setFromObject(f);
    if (!fishBox.isEmpty()) out.y = Math.max(out.y, fishBox.max.y - 0.8);
  };
  const headOf = (id, out) => {
    if (id === 'self') {
      player.character.getHeadWorldPosition(out);
      aboveFish(player.character, out);
      return true;
    }
    const r = remotes.get(id);
    if (!r) return false;
    r.character.getHeadWorldPosition(out);
    aboveFish(r.character, out);
    return true;
  };
  /** 🦜 鸚鵡連帽斗篷：說完話 1.2 秒後，帽子上的鸚鵡學最後幾個字；肩上的鸚鵡也跟著動。聊天的 🎣 消息關掉就不學 */
  const parrotEcho = (id, text) => {
    const w = echoOf(text);
    if (!w) return;
    setTimeout(() => {
      const fox = id === 'self' ? player.character : remotes.get(id)?.character;
      if (!fox?.prtHood || document.body.classList.contains('feed-off') || roomMgr?.current.id === 'tent_focus') return;
      bubbles.show(`echo:${id}`, w, { of: id, side: true });
      if (fox.parrot) fox.parrot.talk = 1.4;
    }, 1200);
  };
  const social = new SocialPanel({
    onEmote: (id) => {
      actions.emote(id);
      eggHints.onEmote(id); // 💡 12/7 營火旁一個人跳舞／拜拜 → 提示（最多 3 次）
      if (id in EGG_BITS) net.request('emo', { id }); // 🥚 12/6：每按一次就算一次（動作還沒播完再按也算；伺服器同一個表情 2 秒內只算 1 次）
      // 💕 作者 11/30：比愛心、哭哭頭上順便冒一個表情（大家看得到，手勢比較看得懂）
      const e = { heart: '❤️', cry: '🥺', clap: '🎉' }[id];
      if (e) {
        bubbles.show('self', e, { emoji: true });
        net.emoji(e);
      }
    },
    onEmoji: (e) => {
      bubbles.show('self', e, { emoji: true });
      net.emoji(e);
    },
    onChat: (text) => {
      bubbles.show('self', text);
      parrotEcho('self', text);
      social.addLog(myName, text, { mine: true });
      net.chat(text);
      if (!net.online) social.addLog('', t('（單人模式：只有你自己看得到）'), { system: true });
    },
  });
  social.onDisabled = () => hud.toast(t('專注帳篷裡不能聊天，專心一下吧 📖'));
  // 🛡️ 12/20 營地管理員：按鈕只有名單上的人看得到（伺服器也會再擋）
  initModTools({
    request: (e, d) => net.request(e, d),
    toast: (m) => hud.toast(m, 3500),
    people: () =>
      [...remotes.players.entries()]
        .filter(([, p]) => !p.npc)
        .map(([sid, p]) => ({ sid, name: p.name, d: p.group ? p.group.position.distanceTo(player.position) : 99 }))
        .sort((a, b) => a.d - b.d),
  });
  {
    const fb = document.getElementById('friend-btn');
    const mb = document.createElement('button');
    mb.type = 'button';
    mb.className = 'social-btn mod-only';
    mb.innerHTML = `🛡️<small>${t('管理')}</small>`;
    mb.addEventListener('click', () => openModPeople());
    fb?.after(mb);
    // 聊天紀錄點名字
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('.chat-line[data-sid] > b');
      if (!b || !document.body.classList.contains('is-mod')) return;
      const line = b.parentElement;
      openModSheet({ sid: line.dataset.sid, name: b.textContent, text: line.dataset.text });
    });
  }
  social.onFriends = () => openFriends();

  // ---------- 地藏祈福處 ----------
  /** 翻看以前的留言／繪馬（沒連線時回傳 null，面板自己用手上的清單分頁） */
  const loadHistory = (kind, page) => (net.online ? net.request('history', { kind, page }) : Promise.resolve(null));
  const shrinePanel = new ShrinePanel({
    onHistory: loadHistory,
    onPray: (quiet) => {
      actions.emote('pray');
      if (net.online) net.request('emo', { id: 'pray' }); // 🥚 12/7：祈福處祈福照樣算拜拜（石塔放石頭不算）
      forest.shrine.ringBell();
      if (!quiet) audio.sfx('bell');
    },
    onWish: (text) => {
      ritual?.event('ema');
      if (net.online) net.wish(text), newYear.wished(), setTimeout(nyChipSet, 3000); // 🎆 繪馬禮送了，提醒就收起來
      else {
        localWishes.push({ name: myName, text, at: Date.now() });
        applyWishes(localWishes);
      }
      hud.toast(t('📝 繪馬掛上去了，願望會實現的 🌸'), 3500);
    },
  });
  shrinePanel.onBlessing = (text) => hud.toast(`🙏 ${text}`, 4500);
  shrinePanel.onSfx = (name) => audio.sfx(name);
  shrinePanel.onKuji = () => ritual?.event('kuji');
  actions.onShrine = () => shrinePanel.open();

  // ---------- 營火告示牌：留言板、贊助者名冊、（不顯眼的）熱可可 ----------
  const localNotes = [];
  const applyNotes = (list) => {
    noticePanel.setNotes(list);
    forest.noticeBoard.draw(list);
  };
  const noticePanel = new NoticePanel({
    hud,
    onHistory: loadHistory,
    onContact: () => openSupport(), // 💡 給建議 → ✉️ 聯絡作者（作者 11/17）
    onPost: (text, color) => {
      ritual?.event('note');
      if (net.online) net.note(text, color);
      else {
        localNotes.push({ name: myName, text, color, at: Date.now() });
        applyNotes(localNotes);
      }
      audio.sfx('tap');
      hud.toast(t('📌 留言貼到告示牌上了'));
    },
  });
  actions.onNoticeBoard = () => noticePanel.open();
  let myReward = 0;

  // ---------- 分享卡片 ----------
  const shareCard = new ShareCard({
    hud,
    getUrl: () => inviteUrl(),
    onShared: (info) => claimShareGift(info),
    snapshot: () => {
      renderer.render(scene, camera); // 畫完馬上截圖（不然畫布會是空的）
      return renderer.domElement.toDataURL('image/jpeg', 0.9);
    },
  });
  // 📷 作者 11/28「有沒有可能增加拍照的功能，很多時刻需要捕捉」：拍下現在的畫面（不含按鈕、文字框），右下角小小的營地名字
  //   拍好跳出預覽：💾 存下來（下載）、📤 分享（手機可以直接傳 LINE、IG）
  let photoUrl = '';
  const takePhoto = async () => {
    let shot = '';
    // 作者 11/28「人物名稱要顯示」：別人頭上本來就有名字；自己平常沒有名字 → 拍照的那一下也幫自己掛上名字
    let selfTag = null;
    try {
      const head = player.character?.head;
      if (head && myName && !selfTag?.visible) {
        head.updateWorldMatrix(true, true);
        const box = (selfTagTick._box ??= new THREE.Box3()).makeEmpty(); // ⚡ 施工區 19：共用
        const tmp = (selfTagTick._tmp ??= new THREE.Box3());
        head.traverseVisible((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        });
        if (Number.isFinite(box.max.y)) {
          selfTag = makeNameTag(myName);
          const sc = player.mesh.scale.y || 1;
          selfTag.scale.multiplyScalar(sc);
          selfTag.position.set(player.position.x, box.max.y + 0.16 * sc, player.position.z);
          scene.add(selfTag);
        }
      }
    } catch {
      selfTag = null;
    }
    try {
      renderer.render(scene, camera); // 畫完馬上截圖（不然畫布會是空的）
      const src = renderer.domElement;
      const c = document.createElement('canvas');
      const k = Math.min(1, 1920 / src.width);
      c.width = Math.round(src.width * k);
      c.height = Math.round(src.height * k);
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0, c.width, c.height);
      // 浮水印：右下角「🔥 迷霧森林露營地・日期」
      const fs = Math.max(14, Math.round(c.width / 55));
      g.font = `700 ${fs}px system-ui, sans-serif`;
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      const d = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric' }).format(new Date());
      const label = `🔥 ${t('迷霧森林露營地')}・${d}`;
      g.shadowColor = 'rgba(0,0,0,0.65)';
      g.shadowBlur = fs * 0.5;
      g.fillStyle = 'rgba(255,240,220,0.92)';
      g.fillText(label, c.width - fs * 0.8, c.height - fs * 0.6);
      shot = c.toDataURL('image/jpeg', 0.92);
    } catch {
      /* 拍不到就算了 */
    }
    if (selfTag) {
      scene.remove(selfTag);
      selfTag.material.map.dispose();
      selfTag.material.dispose();
    }
    if (!shot) return hud.toast(t('拍照失敗了，再試一次'));
    photoUrl = shot;
    // 喀嚓：畫面閃一下白光
    const fl = document.createElement('div');
    fl.className = 'photo-flash';
    document.body.appendChild(fl);
    setTimeout(() => fl.remove(), 450);
    audio.sfx('tap');
    const name = `campfire-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}.jpg`;
    let file = null;
    try {
      const blob = await (await fetch(shot)).blob();
      file = new File([blob], name, { type: 'image/jpeg' });
    } catch {
      /* 沒有 File 就只能下載 */
    }
    const canShare = !!(file && navigator.canShare?.({ files: [file] }));
    modal.open(
      t('📷 拍好了！'),
      `<img class="photo-shot" src="${shot}" alt="">
       <div class="photo-btns">
         <a class="build-act photo-save" href="${shot}" download="${name}">${t('💾 存下來')}</a>
         ${canShare ? `<button type="button" class="build-act photo-share">${t('📤 分享')}</button>` : ''}
         <button type="button" class="build-act photo-again">${t('📷 再拍一張')}</button>
       </div>
       <div class="dex-note">${t('只會拍到遊戲畫面，按鈕和文字不會拍進去。手機上「存下來」沒反應的話，長按照片也可以儲存')}</div>`,
      (body) => {
        body.querySelector('.photo-share')?.addEventListener('click', async () => {
          try {
            await navigator.share({ files: [file], title: t('迷霧森林露營地'), text: t('沒力氣出門的夜晚，來營火旁坐一下 🔥') });
          } catch {
            /* 取消分享 */
          }
        });
        body.querySelector('.photo-again')?.addEventListener('click', () => {
          modal.close();
          setTimeout(takePhoto, 350); // 等視窗收起來再拍
        });
      },
    );
  };
  document.getElementById('photo-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    takePhoto();
  });
  // 📷 手機：拍照收在上面的「⋯」裡（作者 11/30）；按了先把「⋯」收起來再拍
  document.getElementById('photo-chip')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (document.body.classList.contains('m-more')) document.querySelector('.more-chip')?.click();
    takePhoto();
  });
  shrinePanel.onShareKuji = (level, line) => {
    shrinePanel.close();
    shareCard.open({
      icon: '🎋',
      big: level,
      small: line,
      text: t('我在迷霧森林露營地抽到「{level}」🎋 沒力氣出門的夜晚，一起來營火旁坐一下吧', { level }),
    });
  };

  // ---------- 營火時間（早上、晚上 9:30～10:00） ----------
  let eventState = null; // { active, endsIn/startsIn, at }
  const currentEvent = () => {
    if (!eventState) return null;
    const passed = (performance.now() - eventState.at) / 1000;
    return eventState.active
      ? { active: true, endsIn: Math.max(0, eventState.endsIn - passed) }
      : { active: false, startsIn: Math.max(0, eventState.startsIn - passed) };
  };
  // 💡 12/7 彩蛋小提示（ui/eggHints.js）：營火旁一個人跳舞／拜拜、營火時間的魚王；每種最多 3 次
  const eggHints = createEggHints({
    room: () => roomMgr?.current?.id,
    pos: () => player.position,
    othersDoing: (a, r) => [...remotes.players.values()].filter((p) => !p.npc && p.state === a && Math.hypot(p.pos.x, p.pos.z) < r).length,
    caught: (i) => !!fishingUI.creel[i]?.count,
    dexCount: () => fishingUI.dexCount,
    toast: (m, ms) => hud.toast(m, ms),
    log: (m) => social.addLog('', m, { system: true }),
  });
  const applyEvent = (ev, announce = false) => {
    const was = eventState?.active;
    eventState = { ...ev, at: performance.now() };
    world.eventShower = !!ev.active;
    hud.setEvent(currentEvent());
    if (announce && ev.active && !was) hud.toast(t('🌠 營火時間開始了！30 分鐘內松果加倍、稀有魚變多。點上面「🌠 營火時間」看說明'), 7000);
    if (ev.active && !was) eggHints.onEventStart(); // 💡 一進來剛好是營火時間也算
    if (announce && !ev.active && was) hud.toast(t('🌙 這場營火時間結束了，下次 {when} 見', { when: ev.slot === 'am' ? t('早上 9:30') : t('晚上 9:30') }), 4000);
    treePanel?.refresh();
  };
  net.on('event', (ev) => applyEvent(ev, true));
  setInterval(() => eventState && hud.setEvent(currentEvent()), 20000);
  // 🌠 作者 11/26：點上面「營火時間」那行，說明這 30 分鐘有什麼不一樣，可以直接帶過去
  hud.onEventInfo = () => {
    const ev = currentEvent();
    const head = ev?.active ? t('🌠 現在是營火時間！還剩 {m} 分', { m: Math.max(1, Math.ceil(ev.endsIn / 60)) }) : t('🌙 每天早上、晚上 9:30～10:00 是營火時間');
    modal.open(
      t('🌠 營火時間'),
      `<div class="outfit-today">${head}</div>
       <div class="ev-why">
         <div><b>🌰 ${t('松果加倍')}</b><small>${t('這 30 分鐘拿到的松果都 ×2：釣魚、掛機、任務、撿垃圾⋯')}</small></div>
         <div><b>🐉 ${t('稀有魚變多')}</b><small>${t('湖畔、營火河畔多 6 種限定魚（★4、★5 和 3 種魚王），稀有魚比較好釣')}</small></div>
         <div><b>🌠 ${t('流星雨')}</b><small>${t('抬頭就看得到；心願大樹可以掛限定「流星吊飾」，只有這 30 分鐘')}</small></div>
         <div><b>🔥 ${t('營火之約')}</b><small>${t('和互加好友的朋友一起在營火廣場待 1 分鐘，兩個人各拿一款限定造型')}</small></div>
       </div>
       <div class="ev-go"><button type="button" class="shop-buy-tent" data-evgo="lake_dock">${t('🎣 去湖畔釣魚')}</button><button type="button" class="shop-buy-tent" data-evgo="forest_main">${t('🔥 回營火廣場')}</button></div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-evgo]'))
          b.addEventListener('click', () => {
            modal.close();
            if (b.dataset.evgo === roomMgr.current.id) hud.toast(t('你已經在這裡了 👍'));
            else hud.onGo(b.dataset.evgo);
          });
      },
    );
  };

  // ---------- 晚上的小活動（19:00～23:00 每半小時：釣魚大賽、疊石接力、添柴時光⋯） ----------
  let miniState = null;
  let installHint = null; // 📲 加到桌面的小提示（下面「加到手機桌面」那段設定）
  let braceMini = null; // 🚣 划船競速（下面湖畔那段設定）
  let braceSignEnd = () => 0;
  const currentMini = () => {
    if (!miniState) return null;
    const passed = (performance.now() - miniState.at) / 1000;
    return miniState.active
      ? { ...miniState, endsIn: Math.max(0, miniState.endsIn - passed), ...(miniState.kind === 'boat' ? { signIn: Math.max(0, (braceSignEnd() - Date.now()) / 1000) } : {}) }
      : { ...miniState, startsIn: Math.max(0, miniState.startsIn - passed) };
  };
  const MINI_START = {
    fish: () => t('🎣 釣魚大賽開始了！10 分鐘內到營火河畔或湖邊釣最大的魚，前三名送松果'),
    stone: () => t('🪨 疊石接力開始了！10 分鐘內每疊一顆石頭多 1 顆松果'),
    race: () => t('🏃 燈籠賽跑開始了！依序跑過森林裡 1→5 號燈籠，最快的前三名送松果') + (isTouch() ? '' : ' ' + t('💡 電腦按 Shift 可以跑步，比較快')),
    hunt: () => t('✨ 找金松果開始了！營火廣場和 🍄 迷霧森林會一顆一顆冒出 {n} 顆發光的金松果，找到一顆 +5 松果', { n: HUNT_COUNT + HUNT_MIST }),
    boat: () => t('🚣 划船競速開始報名了！5 分鐘內到湖畔碼頭按「報名」（免費），時間到大家一起出發；最快前三名送松果，划到終點 +3') + ' ' + t('🙏 報名到比賽結束前，請大家先不要租船（比賽會送一艘免費的比賽船，自己租的船會擋在跑道上）'), // 作者 12/12：每次都有人先租船在跑道上划
    wood: () => t('🔥 添柴時光開始了！10 分鐘內每添一根柴多 1 顆松果'),
  };
  const applyMini = (m, announce = false) => {
    const sameRace = miniState?.active && miniState.kind === 'race' && m.active && m.kind === 'race';
    miniState = { ...m, top: m.top ?? [], spots: m.spots ?? [], at: performance.now() };
    // 森林裡的道具
    // 作者 11/24：燈籠位置每場隨機 → 新的一場先清掉，checkMini 再跟伺服器拿這場的位置
    if (!sameRace) forest.mini.setRace(false);
    if (m.active && m.kind === 'race') forest.mini.setRace(true, sameRace ? forest.mini.next : 0);
    braceMini?.(m); // 🚣 划船競速：浮標、報名按鈕
    const huntSpots = m.active && m.kind === 'hunt' ? m.spots ?? [] : [];
    forest.mini.setHunt(huntSpots, 'forest_main');
    rooms.mist_forest?.mini?.setHunt(huntSpots, 'mist_forest'); // 🍄 迷霧森林也有（11/28）
    miniState.left = huntSpots.length ? huntSpots.filter((p) => !p.by).length : forest.mini.huntLeft;
    hud.setMini(currentMini());
    if (!announce) return;
    if (m.active) {
      hud.toast(MINI_START[m.kind]?.() ?? '', 6500);
      audio.sfx('bell');
    } else if (m.ended === 'fish') {
      const medal = ['🥇', '🥈', '🥉'];
      hud.toast(
        m.winners?.length
          ? t('🏆 釣魚大賽結果：{list}', { list: m.winners.map((w, i) => `${medal[i]} ${w.name} ${w.size}cm (+${w.prize}🌰)`).join('　') })
          : t('🎣 這場釣魚大賽沒有人參加，下次一起來吧'),
        8000,
      );
    } else if (m.ended === 'race') {
      const medal = ['🥇', '🥈', '🥉'];
      hud.toast(
        m.winners?.length
          ? t('🏆 燈籠賽跑結果：{list}', { list: m.winners.map((w, i) => t('{medal} {name} {s} 秒 (+{p}🌰)', { medal: medal[i], name: w.name, s: w.time, p: w.prize })).join('　') })
          : t('🏃 這場燈籠賽跑沒有人跑完，下次一起來吧'),
        8000,
      );
    } else if (m.ended === 'boat') {
      const medal = ['🥇', '🥈', '🥉'];
      hud.toast(
        m.winners?.length
          ? t('🏆 划船競速結果：{list}', { list: m.winners.map((w, i) => t('{medal} {name} {s} 秒 (+{p}🌰)', { medal: medal[i], name: w.name, s: w.time, p: w.prize })).join('　') })
          : t('🚣 這場划船競速沒有人划完，下次一起來吧'),
        8000,
      );
    } else if (m.ended === 'hunt') {
      hud.toast(m.winners?.length ? t('✨ 找金松果結束：這次找到 {n} 顆，謝謝大家', { n: m.winners.length }) : t('✨ 金松果這次都沒人找到，下次再來找找看'), 6000);
    }
  };
  net.on('mini', (m) => applyMini(m, true));

  // ---------- ⏰ 開始前 5 分鐘提醒（營火時間的魚王、每場小活動） ----------
  const warned = new Set();
  const MINI_NAME = { fish: () => t('🎣 釣魚大賽'), stone: () => t('🪨 疊石接力'), wood: () => t('🔥 添柴時光'), race: () => t('🏃 燈籠賽跑'), hunt: () => t('✨ 找金松果'), boat: () => t('🚣 划船競速') };
  const warnSoon = () => {
    const ev = currentEvent();
    if (ev && !ev.active && ev.startsIn > 20 && ev.startsIn <= 300) {
      const key = `ev-${Math.round((Date.now() / 1000 + ev.startsIn) / 60)}`;
      if (!warned.has(key)) {
        warned.add(key);
        hud.toast(t('🐉 {m} 分鐘後營火時間！魚王會在湖畔和營火河畔出現，還有流星雨、松果加倍', { m: Math.ceil(ev.startsIn / 60) }), 7000);
        audio.sfx('bell');
      }
    }
    const m = currentMini();
    if (m && !m.active && m.startsIn > 20 && m.startsIn <= 300 && MINI_NAME[m.kind]) {
      const key = `mini-${Math.round((Date.now() / 1000 + m.startsIn) / 60)}`;
      if (!warned.has(key)) {
        warned.add(key);
        hud.toast(t('⏰ {m} 分鐘後開始：{name}', { m: Math.ceil(m.startsIn / 60), name: MINI_NAME[m.kind]() }), 6000);
      }
    }
  };
  setInterval(warnSoon, 15000);
  net.on('areas', (a) => {
    forest.setAreas(a);
    hud.setAreas(a);
  });
  net.on('miniBoard', ({ top }) => {
    if (!miniState?.active) return;
    const before = miniState.top?.[0];
    miniState.top = top;
    hud.setMini(currentMini());
    const now = top[0];
    if (!now || (before && before.name === now.name && before.size === now.size && before.time === now.time)) return;
    hud.toast(
      miniState.kind === 'boat'
        ? t('🚣 {name} 划出 {s} 秒，目前最快！', { name: now.name, s: now.time })
        : miniState.kind === 'race'
        ? t('🏃 {name} 跑出 {s} 秒，目前最快！', { name: now.name, s: now.time })
        : t('🎣 {name} 釣到 {size} 公分的魚，暫居第一！', { name: now.name, size: now.size }),
      3500,
    );
  });
  setInterval(() => miniState && hud.setMini(currentMini()), 20000);
  // 下一顆金松果冒出來了
  net.on('miniHuntShow', (m) => {
    if (!m?.active) return;
    applyMini(m, false);
    hud.toast(m.fresh === 'mist_forest' ? t('✨ 🍄 迷霧森林裡冒出一顆金松果了！快去找找') : t('✨ 營火廣場冒出一顆金松果了！快去找找'), 4500);
    audio.sfx('bell');
  });
  net.on('miniHunt', ({ i, by, left }) => {
    forest.mini.take(i);
    rooms.mist_forest?.mini?.take(i);
    if (miniState) miniState.left = left;
    hud.setMini(currentMini());
    if (by !== myName) hud.toast(t('✨ {name} 找到一顆金松果（還剩 {n} 顆）', { name: by, n: left }), 3500);
  });

  // 試玩版（沒有伺服器）：網址加 ?mini=race 或 ?mini=hunt 可以在瀏覽器裡模擬活動
  let localMini = null;
  const miniReq = (ev, data) => (!net.online && localMini ? Promise.resolve(localMini(ev, data)) : net.request(ev, data));
  /** 走到燈籠、金松果旁邊時通知伺服器（同一時間只送一個） */
  let miniBusy = false;
  let raceStart = 0;
  let raceAskAt = 0;
  const checkMini = () => {
    const m = miniState;
    // ✨ 找金松果：營火森林、🍄 迷霧森林都能撿；燈籠賽跑只在營火森林
    const huntLayer = roomMgr?.current === forest ? forest.mini : roomMgr?.current === rooms.mist_forest ? rooms.mist_forest.mini : null;
    if (miniBusy || !m?.active || !(roomMgr?.current === forest || (m.kind === 'hunt' && huntLayer))) return;
    const pos = player.position;
    if (m.kind === 'race') {
      if (!forest.mini.hasRoute) {
        // 還不知道這一場燈籠在哪：跟伺服器拿
        if (performance.now() < raceAskAt) return;
        raceAskAt = performance.now() + 3000;
        miniBusy = true;
        miniReq('race', { op: 'route' }).then((res) => {
          miniBusy = false;
          if (res?.ok && res.route) forest.mini.setRace(true, res.next ?? 0, res.route);
        });
        return;
      }
      const i = forest.mini.touchingLantern(pos);
      if (i < 0) return;
      miniBusy = true;
      miniReq('race', { i, x: pos.x, z: pos.z }).then((res) => { // 🏮 12/18：順便送自己的位置（跑很快時伺服器記的慢半拍）
        miniBusy = false;
        if (!res) return;
        forest.mini.setRace(true, res.next ?? 0);
        if (!res.ok) {
          if (res.reason === 'tooFast') hud.toast(t('太快了，好像跳過了燈籠，從 1 號重新開始吧'));
          return;
        }
        audio.sfx('bell');
        if (i === 0) {
          raceStart = performance.now();
          hud.toast(`${t('🏃 開跑！下一個：{n} 號燈籠', { n: 2 })}　${t('（想重跑：在 1 號燈籠旁邊站 2 秒）')}`, 3500);
        } else if (res.time != null) {
          hud.toast(
            res.best
              ? t('🏁 跑完了！{s} 秒，目前第 {r} 名', { s: res.time, r: res.rank })
              : t('🏁 跑完了！{s} 秒（沒有破自己的紀錄，再跑一次？）', { s: res.time }),
            5000,
          );
        } else {
          const sec = ((performance.now() - raceStart) / 1000).toFixed(1);
          hud.toast(t('🏮 {i}/5・{s} 秒，下一個：{n} 號燈籠', { i: i + 1, s: sec, n: i + 2 }), 2500);
        }
      });
    } else if (m.kind === 'hunt') {
      const i = huntLayer.huntAt(pos);
      if (i < 0) return;
      miniBusy = true;
      miniReq('grab', { i, x: pos.x, z: pos.z }).then((res) => { // 🏮 12/18：同上
        miniBusy = false;
        if (res?.ok) {
          forest.mini.take(i);
          rooms.mist_forest?.mini?.take(i);
          miniState.left = res.left;
          hud.setMini(currentMini());
          audio.sfx('bell');
          hud.toast(t('✨ 找到一顆金松果！+{n} 松果（還剩 {left} 顆）', { n: HUNT_GAIN, left: res.left }), 4000);
          if (!net.online) setCoins((pinecones ?? 0) + HUNT_GAIN, HUNT_GAIN);
        } else if (res?.reason === 'taken') (forest.mini.take(i), rooms.mist_forest?.mini?.take(i));
      });
    }
  };

  // ---------- 邀朋友一起烤火、🎁 分享送禮 ----------
  /** 我的公開邀請代號（連上伺服器後才有；不是 vid） */
  let myCode = null;
  // 👫 作者 12/1 看數字：朋友連結進來的人 20% 還沒載入完就走、42% 30 秒內走
  //   → 連結帶自己的名字（載入畫面寫「◯◯ 在營火旁等你」）＋ openExternalBrowser=1（在 LINE 裡點，直接用手機瀏覽器打開，比較快也存得住進度）
  const inviteUrl = () => {
    if (!myCode) return `${location.origin}${location.pathname}`;
    const q = new URLSearchParams({ with: myCode });
    const nm = (myName ?? '').trim().slice(0, 12);
    if (nm && !isAutoName(myName)) q.set('n', nm);
    q.set('openExternalBrowser', '1');
    return `${location.origin}${location.pathname}?${q}`;
  };
  /** 邀請文字（連結放最後面，貼到哪裡都點得到） */
  const inviteText = () => (currentEvent()?.active ? t('營火時間開始了，快來營火旁找我 🔥') : t('今晚 9:30 一起來營火旁坐坐吧 🔥')) + '\n' + t('點連結會直接出現在我旁邊，免安裝打開就能玩：');
  /** 📋 複製邀請連結（文字＋連結） */
  const copyInvite = async () => {
    const url = inviteUrl();
    try {
      await navigator.clipboard.writeText(`${inviteText()}\n${url}`);
    } catch {
      // 舊瀏覽器：用隱藏的輸入框複製
      const ta = document.createElement('textarea');
      ta.value = `${inviteText()}\n${url}`;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand?.('copy');
      ta.remove();
      if (!ok) return hud.toast(t('複製不了，請長按上面的連結自己複製')), false;
    }
    hud.toast(t('📋 已複製邀請連結，貼到 LINE、Threads、IG 給朋友吧'), 4000);
    await claimShareGift({ kind: 'invite' });
    return true;
  };
  /** 📤 分享連結（只分享文字和連結，不夾圖片，連結一定會跟著送出去） */
  const shareInvite = async () => {
    if (!navigator.share) return copyInvite();
    try {
      await navigator.share({ title: t('迷霧森林露營地'), text: inviteText(), url: inviteUrl() });
    } catch {
      return false; // 取消分享
    }
    await claimShareGift({ kind: 'invite' });
    return true;
  };
  /** 分享過一次：領「營火明信片牆」（伺服器只會給一次） */
  const claimShareGift = async (info) => {
    if (!net.online) return;
    const res = await net.request('shared', { kind: info?.kind ?? 'card', staff: isStaff() });
    if (res?.ok && !look.dailyGot) hud.toast(t('📤 分享出去了！朋友點你的連結進來玩 1 分鐘，就送你今天的每日造型'), 5500);
    if (res?.outfit) {
      look.outfits = [...new Set([...look.outfits, res.outfit])];
      look.dailyGot = true;
      const o = OUTFIT_BY_ID[res.outfit];
      audio.sfx('bell');
      hud.toast(t('👒 謝謝分享！拿到今天的每日造型：{name}', { name: outfitName(res.outfit) }), 6000);
      if (o && !look.wear?.[o.slot]) wearOutfit(res.outfit);
    }
  };
  const giftPanel = new GiftPanel({
    getInfo: async () => {
      const res = await net.request('giftInfo');
      return res?.ok ? res : null;
    },
    getUrl: () => inviteUrl(),
    onCopy: copyInvite,
    onShareLink: shareInvite,
    onShareImage: () => openDateInvite(),
    onContact: () => {
      giftPanel.close();
      openSupport();
    },
    onPreview: (kind, id, how) => previewItem(kind, id, how),
    onAddFriend: (d) => addFriend(d), // 👫 12/19 邀請頁：透過你連結來的朋友，直接加好友
  });
  // 「🔥 約朋友」和「🎁 邀朋友送禮」合成同一個地方
  hud.onInvite = () => giftPanel.open();
  const giftName = (id) => {
    const f = GIFT_FURNITURE.find((x) => x.id === id);
    if (f) return { icon: f.icon, name: f.name, furniture: true };
    const st = TENT_STYLE_BY_ID[id];
    return { icon: st?.icon ?? '🎁', name: st?.name ?? '', furniture: false };
  };
  net.on('gift', ({ id, home }) => {
    setMyHome(home);
    const g = giftName(id);
    audio.sfx('bell');
    if (id === 'xm_sleigh') {
      // 🛷 作者 11/30：自己遇到聖誕老人湊齊整套的紀念品
      const m = t('🛷 你自己遇到聖誕老人兩次、湊齊了整套！送你紀念品「🛷 聖誕老人雪橇擺飾」，只有自己遇到的人才有喔（回帳篷按「🛠️ 布置」擺出來）');
      social.addLog('', m, { system: true, big: true });
      return hud.toast(m, 8000);
    }
    hud.toast(
      t('🎁 收到禮物：{icon} {name}！', g) +
        (g.furniture
          ? home?.tent
            ? t('回帳篷按「🛠️ 布置」擺出來')
            : t('買了帳篷就能擺出來')
          : t('到小舖「⛺ 帳篷」換上')),
      6000,
    );
    giftPanel.refresh();
  });
  net.on('friendCredit', ({ name, refs }) => {
    hud.toast(t('👫 {name} 透過你的連結來玩了！+10 松果（已經邀請 {n} 位）', { name, n: refs }), 6000);
    giftPanel.refresh();
  });
  net.on('invitedGift', ({ name, n }) => hud.toast(t('🎁 你是 {name} 邀請來的！送你 {n} 顆松果，一起玩吧 🔥', { name, n }), 6000));
  net.on('friendJoined', ({ name }) => hud.toast(t('👫 {name} 照著你的邀請來到營火旁了！', { name }), 5000));

  // ---------- 松果與心願大樹 ----------
  /** 我的松果（null＝還沒連上伺服器） */
  let pinecones = null;
  /** 「👤 存檔」：已經有帳篷或存了一些松果、卻還沒建立帳號時才出現 */
  const hasAccount = () => {
    try {
      return !!localStorage.getItem('cozy-campfire-account');
    } catch {
      return false;
    }
  };
  const refreshAcctChip = () => {
    try {
      hud.setAccountVisible(net.online && !hasAccount() && (!!myHome?.tent || (pinecones ?? 0) >= 15));
    } catch {
      /* 初始化還沒跑到 myHome 那裡 */
    }
  };
  const setCoins = (n, delta = 0) => {
    pinecones = n;
    hud.setPinecones(n, delta);
    refreshAcctChip();
    treePanel.refresh();
    // 🏕️ 松果夠買帳篷了：跳一次引導（去小舖買，或先去帳篷營地看看大家的家）
    try {
      if (n >= TENT_HINT_AT && net.online && myHome && !myHome.tent) setTimeout(showTentHint, 1500);
    } catch {
      /* 初始化還沒跑到 myHome 那裡 */
    }
  };
  const TENT_HINT_AT = 30;
  function showTentHint() {
    if (myHome?.tent || modal.isOpen) return;
    if (ritual?.kidMode || ritual?.justDone) return; // 🌱 12/31 新手任務中、剛做完：不跳（會跟「明天回來」的卡片搶），右邊的 🛒 會亮；下次進來再說
    try {
      if (localStorage.getItem('cozy-tent-hint')) return;
      localStorage.setItem('cozy-tent-hint', '1');
    } catch {
      return;
    }
    setStage(3);
    modal.open(t('🏕️ 你可以有自己的帳篷了！'), `
      <div class="seeyou">
        <p>${t('你已經有 <b>🌰 {n}</b> 顆松果，夠買一頂自己的帳篷了。', { n: pinecones })}</p>
        <ul>
          <li>${t('⛺ 買下來就是你的家：擺家具、換造型，關掉網頁再來都還在')}</li>
          <li>${t('🏕️ 先到帳篷營地逛逛，看看大家把家布置成什麼樣子')}</li>
        </ul>
        <button type="button" class="seeyou-save" id="th-shop">${t('🏪 去營地小舖買帳篷')}</button>
        <button type="button" class="seeyou-save seeyou-alt" id="th-camp">${t('🏕️ 先去帳篷營地參觀')}</button>
      </div>`, (body) => {
      body.querySelector('#th-shop').addEventListener('click', () => {
        modal.close();
        shopPanel.open();
      });
      body.querySelector('#th-camp').addEventListener('click', () => {
        modal.close();
        hud.onGo?.('campground');
      });
    });
  }
  const treePanel = new TreePanel({
    onPineHelp: () => openPineHelp(), // 🌰 12/6：大樹的「怎麼撿松果」→ 完整卡片（數字跟規則同步）
    getNy: () => newYear.ny, // 🎆 跨年：免費領 2027 髮箍
    onNyHat: async () => {
      const ok = await newYear.claimHat();
      if (ok) treePanel.close(), nyChipSet(); // 領到了：右邊的按鈕馬上收起來（還沒掛繪馬就換成掛願望）
      return ok;
    },
    getEvent: () => currentEvent(),
    onRedPack: () => openRedPack?.(),
    getRpWeek: () => (net.online ? net.request('rpInfo', {}).then((r) => r?.wk ?? []) : Promise.resolve([])), // 🧧 12/7 這週大方的人
    getItems: () => forest.wishTree.items,
    getCoins: () => (net.online ? pinecones : null),
    onHang: async (id) => {
      const o0 = ORNAMENT_BY_ID[id];
      if (!(await confirmBuy.ask({ icon: o0?.icon, name: o0?.name, price: o0?.price ?? 0, desc: t('買了會直接掛上心願大樹'), coins: pinecones }))) return;
      const res = await net.hang(id);
      if (res?.ok) {
        const o = ORNAMENT_BY_ID[id];
        hud.toast(t('{icon} 把{name}掛上心願大樹了，許個願吧 ✨', { icon: o.icon, name: o.name }), 3500);
        audio.sfx('bell');
        ritual?.event('hang');
        return true;
      }
      if (res?.reason === 'eventOnly') hud.toast(t('🌠 流星吊飾只有早晚 9:30～10:00 的營火時間才能掛'));
      else if (res?.reason === 'poor') hud.toast(t('松果不夠喔，做小任務或釣魚可以撿到更多 🌰'));
      else if (res?.reason === 'tooFast') hud.toast(t('慢慢來，一個一個掛 ✨'));
      else hud.toast(t('沒掛上去，再試一次吧'));
      return false;
    },
  });
  actions.onTree = () => treePanel.open();
  /** 🎣 12/12：★2、★3 的松果後面加「今天照價剩幾條」（fl 沒給＝其他星等，不加） */
  const fishLeftNote = (fl) => (typeof fl !== 'number' ? '' : fl > 0 ? t('（★2、★3 今天照價剩 {n} 條）', { n: fl }) : t('（★2、★3 今天照價的條數用完了）'));
  fishingUI.leftNote = fishLeftNote;
  net.on('wallet', ({ pc, delta, reason, fl }) => {
    setCoins(pc, delta);
    if (delta <= 0) return;
    // 📱 作者 11/24（手機精簡）：一般的撿到松果，手機直放只在上方松果數字旁邊飄「+n」，不跳到畫面中間
    if (reason === 'sit') compactPortrait() || hud.toast(t('🌰 在營地待了一會兒，撿到 {n} 顆松果', { n: delta }));
    else if (reason === 'weeklyPc') hud.toast(t('🎁 每週獎勵：換成 {n} 顆松果 🌰', { n: delta }), 4000); // 12/9
    else if (reason === 'museumAll') hud.toast(t('🏛️ 標本櫃全部集滿了！謝謝你一起捐，送你紀念獎盃和 {n} 顆松果 🌰', { n: delta }), 6000); // 12/10
    else if (reason === 'trophyDup') hud.toast(t('🏆 獎盃你已經有了，改送 {n} 顆松果 🌰', { n: delta }), 4500); // 12/9
    else if (reason === 'dailyDup' || reason === 'weeklyDup') hud.toast(t('🎁 任務做完！這款造型你已經有了，改送 {n} 顆松果 🌰', { n: delta }), 4500);
    else if (reason === 'stampAll') hud.toast(t('🎉 這個月集滿 20 個章！臉部造型你全部都有了，改送 {n} 顆松果 🌰', { n: delta }), 5000);
    else if (reason === 'quest') hud.toast(myAge < 1 ? t('🌰 完成任務，拿到 {n} 顆松果！可以去心願大樹換裝飾', { n: delta }) : t('🌰 完成任務，拿到 {n} 顆松果！', { n: delta }), 3500); // 作者 12/2：去心願大樹的提醒只給第一天的新人
    else if (reason === 'fish' && !fishingUI.addCoin(delta, !!fishing.active, fl)) compactPortrait() || hud.toast(t('🌰 釣到魚，撿到 {n} 顆松果', { n: delta }) + fishLeftNote(fl));
    else if (reason === 'kid') {
      hud.toast(t('🌱 新手小任務完成！送你 {n} 顆松果 🌰', { n: delta }), 5000);
      setTimeout(() => installHint?.('kid'), 60000); // 📲 作者 11/28：第一天就提醒加到桌面；12/31 改成做完 1 分鐘後、停 30 秒
    }
    else if (reason === 'rpRestart') hud.toast(t('🧧 剛剛營地重新開機，沒發完的 {n} 顆松果退還給你了', { n: delta }), 6000); // 12/22
    else if (reason === 'staff') hud.toast(t('🎁 營地作者送你 {n} 顆松果！', { n: delta }), 5000);
    else if (reason === 'priceRefund') {
      // 💸 作者 12/4：造型降價，之前買貴的退差價 → 用視窗講清楚（不只是一閃而過的小提示）
      const show = () => {
        if (modal.isOpen || document.querySelector('.upd-news:not([hidden])')) return setTimeout(show, 3000); // 登入卡、公告開著：等關掉再跳
        audio.sfx('bell');
        modal.open(t('💸 造型降價了！'), `<div class="dex-note" style="font-size:15px;line-height:1.6">${t('「👒 造型」的價格調低了。你之前用原本的價錢買過，差價 {n} 顆松果已經退給你 🌰', { n: delta })}</div><div class="dex-note">${t('買過的造型都還是你的，不會收回。')}</div>`);
      };
      show();
    }
    else if (reason === 'fishCap') hud.toast(t('🎣 今天 ★2、★3 魚照價的 {n} 條拿滿了，之後這兩種每條 +1（其他星等照算），明天再來！', { n: passState.active ? (PASS_TIERS[passState.tier] ?? PASS).fish : FREE.fish }), 5000);
    // dex（圖鑑收錄）的提示由 'dex' 事件負責
  });
  // 上方的「📖 圖鑑」：在哪裡都能打開（之後花、其他收集也放在這裡）
  hud.onDex = () => fishingUI.openCreel();

  // ---------- 👒 造型收集 ----------
  /** 伺服器給的：擁有的造型、身上穿的、今天的每日造型、這週限定 */
  let look = { outfits: [], wear: {}, daily: null, dailyGot: false, weekly: null, weeklyGot: false, dateNext: null };
  let lookSlot = 'head';
  /** 🎨 月票調色釣竿：皮膚 id 帶顏色（'paint~RRGGBB~RRGGBB'） */
  const rodSkinOf = (id) => (isPaintRod(id) ? paintSkin(look.rodPaints?.[id] ?? PAINT_DEFAULT, id) : id || '');
  /** 🎄 作者 11/29：聖誕釣竿改成外觀，開著就看起來是拐杖糖（加成照舊是手上那支） */
  const xmasOn = () => !!look.rodX && !!look.rods?.includes('xmas');
  const rodLookNow = () => (xmasOn() ? 'xmas' : rodSkinOf(look.rod));
  const applyWear = () => {
    if (wardrobe && lookSlot === 'back') wardrobeCam(); // 👜 換成側背包轉到正面、換回背包轉到背面
    const fw = wardrobe ? fit.shown() : look; // 👒 12/23 試衣間：試穿的也穿上（只有自己看得到）
    player.character.setOutfit?.(withColors(fw.wear ?? {}, fw.wearC)); // 🎨 12/18 換色
    player.character.setRodSkin?.(rodLookNow()); // 🎄 釣竿皮膚
    fishing.setSkin?.(rodLookNow()); // 🎨 調色釣竿：釣線顏色、亮片也跟著
    if (look.wear?.coat === 'hm_dress') tipOnce('magicshow', t('🪄 聽說穿著魔法洋裝 🙏 拜拜會發生特別的事…在營火旁找朋友一起會更漂亮'));
  };
  const outfitName = (id) => (OUTFIT_BY_ID[id] ? `${OUTFIT_BY_ID[id].icon} ${t(OUTFIT_BY_ID[id].zh)}` : '');
  /** 怎麼拿到：長的說明（滑鼠移上去）、短的（卡片上） */
  const HOW = {
    daily: [t('📅 每日造型：打開「📒 任務」→「📅 每日」，3 題做完就拿到；那天有朋友點你的連結來玩 1 分鐘也能拿（大約一個月輪一次，錯過會再回來）'), t('完成每日任務')],
    weekly: [t('🗓️ 每週限定：打開「📒 任務」→「🗓️ 每週」，5 題做完就拿到；或邀一位第一次來玩的新朋友（點你的連結、待滿 3 分鐘）。每週一換，8 週輪一次'), t('做完每週任務')],
    date: [t('🔥 營火之約：早上或晚上 9:30～10:00 營火時間，和互相加好友的朋友一起在營火廣場待 1 分鐘（或朋友點你的連結進來），兩個人各拿一款；7 款照順序送，一個人一天最多拿一款'), t('9:30 和好友一起烤火')],
    eco: [t('垃圾圖鑑全部收集完就拿到'), t('垃圾圖鑑收集完')],
    sponsor: [t('11 月支持營地限定：那個月贊助就送一頂（已經結束，之後的假髮改成月票用松果買）'), t('贊助限定（已結束）')],
    pass: [t('🎫 月票限定：有月票的人在「🏪 小舖 → 🎫 月票」用松果買（只賣那個月，隔年同月再回來）'), t('月票用松果買')],
    passStay: [t('🎫 有月票就能買，一直都有賣：小舖「🎫 月票」用松果買'), t('月票用松果買')], // 假髮、愛心魔法少女這種不下架的
    xmas: [t('聖誕限定：11/27～1/6 連續上線每滿 3 天送一款'), t('聖誕期間連續上線 3 天')],
    cook: [t('自由料理鍋煮失敗（黑暗料理）10 次就拿到'), t('煮失敗 10 次')],
    quest: [t('😊 每週任務做完，可以挑一款臉部造型（照順序）'), t('每週任務挑')],
    fish: [t('🎣 釣客造型：到小舖「🎣 道具」用松果買'), t('小舖釣具用松果買')],
    sleigh: [t('🎅 聖誕期間整天都可能有聖誕老人雪橇飛過（每個地方大約每 5～6 小時一次，不定時）：第一次遇到送白鬍子、第二次送外套'), t('遇到聖誕老人雪橇')],
    newbie: [t('🌱 新手 7 天禮：剛來營地的新朋友，第 2 天、第 7 天送'), t('新手 7 天禮')],
    ny: [t('🎆 2027 跨年活動（12/30～1/3）：到心願大樹下免費領'), t('跨年活動免費領')],
    week: [t('🏆 每週最大魚排行第 1 名：「🏆 釣魚排行 → 📅 本週」，每週一換'), t('每週最大魚第 1 名')],
    redpack: [t('🧧 在心願大樹撒松果：累積撒滿 3,000 顆，永久拿到 👑 金冠（沒滿之前，每次撒完戴 1 小時）'), t('撒松果累積 3,000 顆')], // 12/2 修：少這行會讓圖鑑的造型頁打不開
    fishSoon: [t('🗓️ 12/4（五）凌晨開賣：到小舖「🎣 道具」用松果買'), t('🗓️ 12/4（五）開賣')], // 作者 11/30：還沒開賣先寫清楚，不然不知道為什麼買不到
  };
  // 🗂️ 12/9 作者「拿造型的路太多、很亂」：衣櫃只分 5 類（任務／朋友／活動限定／成就／小舖），每件造型上面先寫是哪一類
  const LOOK_CAT = { daily: 'task', weekly: 'task', quest: 'task', newbie: 'task', date: 'friend', xmas: 'event', cny: 'event', sleigh: 'event', ny: 'event', redpack: 'event', week: 'feat', eco: 'feat', cook: 'feat', fish: 'shop', pass: 'shop', sponsor: 'shop' };
  const LOOK_CAT_NAME = { task: () => t('📒 任務'), friend: () => t('👫 朋友'), event: () => t('🎉 活動限定'), feat: () => t('🏆 成就'), shop: () => t('🛒 小舖') };
  const lookCat = (o) => LOOK_CAT_NAME[LOOK_CAT[o.src] ?? 'task']();
  /** 👕 12/19 作者「衣櫃依分類放，圍巾一排、領結一排，不然找一條特定顏色的圍巾要翻好久」：同一格（slot）裡再照種類分組 */
  const WD_GROUPS = [
    ['🧶', '毛線帽', ['beanie']],
    ['🎩', '帽子', ['straw', 'beret', 'cap', 'bucket', 'bowler', 'witch', 'chefhat', 'deerstalker', 'santa', 'phat', 'boxhead']],
    ['👑', '花冠・皇冠', ['crown', 'pinecrown', 'mgcrown']],
    ['🍄', '趣味頭套', ['mushroom', 'acorn', 'marsh', 'liondance', 'antlers', 'ny2027']],
    ['🎀', '耳罩・頭飾', ['earmuff', 'mhead']],
    ['🧣', '圍巾', ['scarf']],
    ['🎀', '領結', ['bowtie', 'mnbow']],
    ['🔺', '領巾', ['bandana']],
    ['📿', '項鍊・項圈', ['beads', 'pendant', 'jar', 'pearlneck', 'bell']],
    ['🎒', '背包', ['backpack', 'pinepack', 'shell', 'cloud', 'creel']],
    ['👜', '側背包', ['pbag']],
    ['🦋', '翅膀', ['wings']],
    ['🧥', '披風・斗篷', ['cape', 'mgcape']],
    ['🏮', '睡袋・燈架', ['bedroll', 'lanternpack']],
    ['📎', '髮夾', ['clip', 'mgpin', 'hclip', 'pclip']],
    ['🦊', '面具', ['foxmask']],
    ['💢', '漫畫符號', ['manga']],
    ['💄', '妝容・貼紙', ['makeup']],
    ['🎅', '鬍子', ['beard']],
    ['🦺', '背心・外套', ['vest', 'lifejacket', 'psuit', 'pcoat', 'boxbody', 'bugsuit']],
    ['👗', '洋裝', ['maiddress', 'mgdress', 'hdress', 'pdress']],
    ['👜', '包包', ['docbag', 'bagpicnic', 'baground', 'bagbear', 'bagtote', 'bagtackle', 'bagmess', 'pbasket']],
    ['☂️', '雨傘', ['pbrolly']],
    ['🪁', '風箏', ['kite']],
    ['🎈', '氣球', ['foil']],
    ['🪄', '魔杖', ['mgwand', 'hwand']],
    // 💇 12/24 作者「可」：頭髮分三類（馬尾、丸子頭、辮子都算綁髮）
    ['🌊', '長髮', ['h_long']],
    ['✂️', '短髮', ['h_short']],
    ['🎀', '綁髮', ['h_tied']],
  ];
  const WD_GROUP_OF = Object.fromEntries(WD_GROUPS.flatMap(([ic, zh, kinds], i) => kinds.map((k) => [k, i])));
  const HAIR_TIED = ['twin', 'bun', 'pony', 'scholar', 'braids'];
  const HAIR_LONG = ['wavy']; // 新的長髮假髮加在這裡
  const wdGroupOf = (o) => WD_GROUP_OF[o.slot === 'hair' ? (HAIR_TIED.includes(o.hair) ? 'h_tied' : HAIR_LONG.includes(o.hair) ? 'h_long' : 'h_short') : o.kind] ?? 99;
  /** 卡片照種類分組：只有一組就照舊一整片；兩組以上每組一排（標題＋那一排卡片） */
  const wdGrouped = (list, card) => {
    const groups = new Map();
    for (const o of list) {
      const g = wdGroupOf(o);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(o);
    }
    if (groups.size < 2) return `<div class="dex-grid">${list.map(card).join('')}</div>`;
    return [...groups.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([g, os]) => {
        const [ic, zh] = WD_GROUPS[g] ?? ['✨', '其他'];
        return `<div class="wd-group"><b class="wd-gh">${ic} ${t(zh)} <small>${os.length}</small></b><div class="dex-grid wd-row">${os.map(card).join('')}</div></div>`;
      })
      .join('');
  };
  const howOf = (o) => { const k = o.src === 'sponsor' && o.month >= '2026-12' ? 'pass' : o.src === 'fish' && !open1204() ? 'fishSoon' : o.src; if (k === 'pass' && (o.stay || o.slot === 'hair')) return 'passStay'; return HOW[k] ? k : 'daily'; }; // 沒寫拿法的新造型也不會讓整頁壞掉 // 12 月起的假髮：月票用松果買
  // 🎄 聖誕造型：聖誕期間、或已經拿到的才顯示（11 月先不出現，也不算在總數裡）
  /** 🙈 12/18 作者「之後 ??? 都是開放後才出現，免得大家提早知道（爆雷）」：月票、贊助的造型要到那個月才出現在圖鑑（有 from 的本來就等 from） */
  const lookMonthOn = (o) => !o.month || o.month <= taipeiDay().key.slice(0, 7);
  const showOutfit = (o) => (lookMonthOn(o) || look.outfits.includes(o.id)) && (payOn || (o.src !== 'sponsor' && o.src !== 'pass')) && (o.src !== 'redpack' || open1204() || look.outfits.includes(o.id)) && (o.src !== 'week' || open1204() || look.outfits.includes(o.id)) && (o.src !== 'newbie' || look.outfits.includes(o.id)) && ((o.src !== 'xmas' && o.src !== 'sleigh') || isXmas() || look.outfits.includes(o.id)) && (o.src !== 'fish' || open1204() || look.outfits.includes(o.id)) && (isOpen(o) || look.outfits.includes(o.id)) && (!o.gone || look.outfits.includes(o.id)) && (!o.hold || look.outfits.includes(o.id));
  /** 👒 12/23 試衣間（ui/FittingRoom.js）：衣櫃裡沒買的也能先試穿，搭好一起買 */
  const fit = new FittingRoom({
    look: () => look,
    slot: () => lookSlot,
    coins: () => pinecones ?? 0,
    kinds: WD_GROUPS,
    kindOf: (o) => wdGroupOf(o),
    ownCols: (o) => ownColsOf(look, o),
    fishes: () => FISH.flatMap((f, i) => (f.junk ? [] : [...(fishingUI.creel[i]?.best > 0 ? [kiteC(i)] : []), ...(fishingUI.shiny[i] > 0 ? [kiteC(i, true)] : [])])), // 🪁
    sw: (o, cc) => wdSw(o, cc),
    apply: () => applyWear(),
    redraw: () => wardrobe && fishingUI._tab === 'outfit' && lookSlot !== 'body' && lookSlot !== 'rod' && redrawLook(),
    request: (ev, d) => (net.online ? net.request(ev, d) : Promise.resolve(null)),
    ask: (o) => confirmBuy.ask(o),
    toast: (m) => hud.toast(m, 4000),
    sfx: (n) => audio.sfx(n),
    needPass: () => (fishingUI.el.modal.classList.remove('show'), openPass()),
    potted: (r) => ((look.wearC = r.wearC), (basket = r.basket), applyWear()), // 🪴
    bought: (r) => {
      look.outfits = r.outfits;
      look.wear = r.wear;
      look.wearC = r.wearC;
      look.oc = r.oc;
      if (r.basket) basket = r.basket;
    },
  });
  /** 重畫清單，捲到哪裡就留在哪裡 */
  const redrawLook = () => {
    const sc = [fishingUI.el.modalBody, fishingUI.el.modalBody.parentElement].map((e) => [e, e.scrollTop]);
    fishingUI.openCreel('outfit');
    for (const [e, y] of sc) e.scrollTop = y;
  };
  // ---------- 👕 衣櫃（作者 12/1：背包的「造型」不要跳到圖鑑；下半部選、上半部看得到整個人，鏡頭轉到正面） ----------
  let wardrobe = false;
  const wdSide = () => innerWidth > innerHeight && innerHeight <= 500; // 📱 手機橫拿：清單放右邊
  const wardrobeOffset = () => {
    if (!wardrobe) return camera.clearViewOffset();
    const w = innerWidth;
    const h = innerHeight;
    // 💻 作者 12/2：電腦版衣櫃放右邊、人物在左邊空間的中間；📱 手機：人往上移，下半部留給衣櫃
    if (w >= 900 || wdSide()) camera.setViewOffset(w, h, Math.min(330, w * 0.2), h * 0.04, w, h); // 🎒 12/19 衣櫃變寬 → 人物再往左一點
    else camera.setViewOffset(w, h, 0, h * 0.27, w, h); // 👒 12/23 清單變高（62%）→ 人再往上
  };
  /** ← 12/24 從小舖進來的：上面換成「回小舖」（keep＝回小舖時身上試穿的，再進來還在） */
  let fromShop = false;
  let fitKeep = null;
  const fitShopBar = () => `<div class="fit-shopbar"><button type="button" id="fit-shop">${t('← 回小舖')}</button><b>${t('👒 試衣間')}</b></div>`;
  const backToShop = () => {
    fitKeep = { trying: { ...fit.trying }, bare: { ...fit.bare } };
    exitWardrobe();
    fishingUI.el.modal.classList.remove('show');
    shopPanel.resume();
  };
  function openWardrobe(tryId = null, shop = false) {
    fromShop = shop;
    wardrobe = true;
    document.body.classList.add('wardrobe');
    if (lookSlot === 'body' || lookSlot === 'rod') lookSlot = 'head';
    fit.enter(tryId, shop ? fitKeep : null);
    fitKeep = null;
    tipOnce('fitting', t('👒 還沒買的也能先試穿，搭好再一起買'));
    renderer.toneMappingExposure = roomMgr?.current?.id === 'home' ? 1.7 : 1.8; // 👒 晚上太暗看不清楚衣服顏色：試衣間亮一點，離開調回來
    fishingUI.openCreel('outfit');
    wardrobeCam();
    remotes.hideNear = player.position; // 👕 作者 12/3：擋在鏡頭前面、貼在旁邊的其他玩家先藏起來，不會擋住自己
    remotes.hideCam = camera.position;
    wardrobeOffset();
  }
  /** 👜 側背包（可能帶「~第幾色」）：部位算「背後」，但要從正面、側面看 */
  const isSideBag = (id) => typeof id === 'string' && OUTFIT_BY_ID[id.split('~')[0]]?.kind === 'pbag';
  /** 鏡頭看正面；選到「🎒 背」時轉到背面，看得到背包、翅膀、披風（作者 12/3） */
  let wardrobeBack = null;
  function wardrobeCam() {
    const back = lookSlot === 'back' && !isSideBag(fit.shown().wear.back); // 👜 側背包掛在旁邊，看正面
    if (wardrobeBack === back && cameraRig.portrait) return;
    wardrobeBack = back;
    const dist = innerWidth >= 900 ? 4.6 : innerHeight > innerWidth ? 6.4 : 4.2; // 📱 作者 12/2：手機看不到腳 → 鏡頭拉遠一點，整個人都看得到
    let yaw = (player.rotationY ?? 0) + (back ? Math.PI : 0);
    // 🔥 12/3 營火、👒 12/23 帳篷柱子、化妝台鏡子：從人看出去，找一個中間沒有東西擋住的角度（只在打開、換到「背」時算一次）
    const free = wardrobeFree(dist);
    const best = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5].map((d) => [yaw + d, free(yaw + d) - Math.abs(d) * 0.3]).sort((a, b) => b[1] - a[1])[0];
    yaw = best[0];
    cameraRig.enterPortrait(yaw, Math.min(dist, Math.max(2.4, free(yaw) - 0.15)));
  }
  /** 從人往 yaw 那邊看，多遠會撞到東西（最多 far） */
  function wardrobeFree(far) {
    const list = [];
    const own = new Set();
    player.character.root.traverse((o) => own.add(o));
    scene.traverseVisible((o) => {
      if (!o.isMesh || own.has(o) || !o.geometry?.attributes?.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && (!m.visible || (m.transparent && m.opacity < 0.5) || m.blending === THREE.AdditiveBlending || m.side === THREE.BackSide)) return;
      list.push(o);
    });
    const ray = new THREE.Raycaster();
    ray.camera = camera;
    const p = player.character.root.getWorldPosition(new THREE.Vector3());
    const dir = new THREE.Vector3();
    const from = new THREE.Vector3();
    return (y) => {
      let d = far;
      const [sx, cz] = [Math.sin(y), Math.cos(y)];
      for (const [h, side] of [[0.35, 0], [0.62, 0.24], [0.62, -0.24], [0.95, 0.22], [0.95, -0.22]]) { // 腳、身體和頭的左右兩邊
        from.set(p.x + cz * side + sx * 0.1, p.y + h, p.z - sx * side + cz * 0.1);
        ray.set(from, dir.set(sx, 0.12, cz).normalize());
        ray.far = far;
        const hit = ray.intersectObjects(list, false)[0];
        if (hit) d = Math.min(d, hit.distance + 0.1);
      }
      // 營火的火焰是半透明的，另外擋（中心在 0,0）
      if (roomMgr?.current?.id === 'forest_main') {
        const k = Math.max(0, Math.min(far, -(p.x * sx + p.z * cz)));
        if (Math.hypot(p.x + sx * k, p.z + cz * k) < 1.6) d = Math.min(d, Math.max(1, k - 1));
      }
      return d;
    };
  }
  function exitWardrobe() {
    if (!wardrobe) return;
    fit.leave();
    renderer.toneMappingExposure = 1.05;
    wardrobe = false;
    wardrobeBack = null;
    remotes.hideNear = null;
    remotes.hideCam = null;
    document.body.classList.remove('wardrobe', 'wd-full');
    cameraRig.exitPortrait();
    wardrobeOffset();
  }
  // 🔄 12/18 作者「造型預覽希望能轉動視角看每個角度」：衣櫃開著時，在人物那塊（視窗外面）左右拖就轉；也有 ⟲ ⟳ 按鈕
  {
    const m = fishingUI.el.modal;
    const rot = document.createElement('div');
    rot.className = 'wd-rot';
    rot.innerHTML = `<div><button type="button" class="wd-act" id="fit-undo">${t('↺ 上一步')}</button><button type="button" data-wr="1" aria-label="${t('往左轉')}">⟲</button></div><div><button type="button" class="wd-act" id="fit-off">${t('🧺 全身卸下')}</button><button type="button" data-wr="-1" aria-label="${t('往右轉')}">⟳</button></div>`;
    m.appendChild(rot);
    rot.querySelector('#fit-undo').addEventListener('click', () => fit.undo());
    rot.querySelector('#fit-off').addEventListener('click', () => fit.off());
    for (const b of rot.querySelectorAll('[data-wr]')) b.addEventListener('click', () => (cameraRig.target.yaw += Number(b.dataset.wr) * (Math.PI / 4)));
    let drag = null;
    m.addEventListener('pointerdown', (e) => {
      if (!wardrobe || e.target !== m) return;
      drag = { x: e.clientX, id: e.pointerId };
      m.setPointerCapture?.(e.pointerId);
    });
    m.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      cameraRig.target.yaw -= (e.clientX - drag.x) * 0.009;
      drag.x = e.clientX;
    });
    const end = () => (drag = null);
    m.addEventListener('pointerup', end);
    m.addEventListener('pointercancel', end);
  }
  // 衣櫃關掉（✕、關閉、Esc、點外面）就把鏡頭轉回去
  new MutationObserver(() => wardrobe && !fishingUI.el.modal.classList.contains('show') && exitWardrobe()).observe(fishingUI.el.modal, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => requestAnimationFrame(() => wardrobe && ((wardrobeBack = null), wardrobeCam(), wardrobeOffset()))); // 等 onResize 做完再擺（它會把鏡頭偏移清掉） // 轉方向、改視窗大小：人物重新站到中間
  fishingUI.extraTabs.push({
    id: 'outfit',
    label: t('👒 造型'),
    title: () => (wardrobe ? t('👕 衣櫃') : t('👒 造型 {n}／{total}', { n: OUTFITS.filter((o) => showOutfit(o) && !o.gone && look.outfits.includes(o.id)).length, total: OUTFITS.filter((o) => showOutfit(o) && !o.gone).length }) /* 12/19：合併掉的舊色（gone）不算，免得出現 118／111 */),
    render: () => {
      document.body.classList.toggle('wd-full', lookSlot === 'rod'); // 🎣 作者 12/3「改釣竿不用看人物」：釣竿分頁整個畫面都給清單
      if (wardrobe) wardrobeCam(); // 🎒 選到「背」轉背面，其他轉回正面
      if (lookSlot === 'body' || lookSlot === 'rod') return `${wardrobe ? (fromShop ? fitShopBar() : bagTabBar('look')) : ''}${lookSlot === 'body' ? renderBody() : renderRods()}`; // 分頁列也要有，✕ 才不會蓋到「整套」
      if (wardrobe) return `${fromShop ? fitShopBar() : bagTabBar('look')}${fit.render()}`; // 👒 12/23 試衣間
      const owned = new Set(look.outfits);
      const today = look.daily ? OUTFIT_BY_ID[look.daily] : null;
      const week = look.weekly ? OUTFIT_BY_ID[look.weekly] : null;
      const wdList = OUTFITS.filter((o) => o.slot === lookSlot && (!o.hold || owned.has(o.id)) && ((o.src !== 'xmas' && o.src !== 'sleigh') || isXmas() || owned.has(o.id)) && (o.src !== 'fish' || open1204() || owned.has(o.id)) && (o.src !== 'redpack' || open1204() || owned.has(o.id)) && (o.src !== 'week' || open1204() || owned.has(o.id)) && (o.src !== 'newbie' || owned.has(o.id)) && (isOpen(o) || owned.has(o.id)) && (lookMonthOn(o) || owned.has(o.id)) && (!wardrobe || owned.has(o.id)) && (!o.gone || owned.has(o.id)));
      // 📸 12/23 作者「歷史商品都能有預覽」：圖鑑的造型放實物圖；賣過的（小舖、月票、贊助）還沒買也看得到長相和名字，活動、成就的照舊「？？？」
      const dexPic = (o) => `<img class="dex-pic" src="/pics/o/${o.id}.webp" alt="" loading="lazy" width="84" height="84"><i class="dex-emoji" hidden>${o.icon}</i>`;
      const sold = (o) => o.src === 'fish' || o.src === 'pass' || o.src === 'sponsor';
      const wdCard = (o) => {
          const has = owned.has(o.id);
          const worn = look.wear?.[o.slot] === o.id;
          const tag = o.src === 'fish' ? (o.set === 'chef' ? t('👨‍🍳 廚師套裝') : o.set === 'winter' ? t('🧥 冬天') : t('🎣 釣客造型')) : o.src === 'weekly' ? t('每週限定') : o.src === 'date' ? t('營火之約') : o.src === 'eco' ? t('淨灘小隊') : o.src === 'sponsor' && o.month < '2026-12' ? t('{m} 贊助限定', { m: o.month }) : (o.src === 'sponsor' || o.src === 'pass') && (o.stay || o.slot === 'hair') ? t('🎫 月票造型') : o.src === 'sponsor' || o.src === 'pass' ? t('{m} 月票限定', { m: o.month }) : o.src === 'xmas' ? t('聖誕限定') : o.src === 'cny' ? t('🧧 新年限定') : o.src === 'sleigh' ? t('🛷 聖誕老人送的') : o.src === 'cook' ? t('煮失敗紀念') : o.src === 'redpack' ? t('🧧 撒松果') : o.src === 'week' ? t('🏆 週冠軍') : o.src === 'newbie' ? t('🌱 新手禮') : o.id === look.daily ? t('今天的') : t('每日');
          return has
            ? `<div class="dex-card outfit${worn ? ' worn' : ''}" data-id="${o.id}">${dexPic(o)}<b>${t(o.zh)}</b><small>${lookCat(o)}・${tag}</small>${o.colors ? (worn && wardrobe ? `<span class="wd-cols">${o.colors.map((cc, i) => `<button type="button" class="wd-col${(look.wearC?.[o.id] | 0) === i ? ' on' : ''}${ownColsOf(look, o).includes(i) ? '' : ' buy'}" data-wcol="${i}" data-wid="${o.id}" style="background:${wdSw(o, cc)}" title="${t(o.czh?.[i] ?? '')}${ownColsOf(look, o).includes(i) ? '' : `・🌰 ${o.price}`}" aria-label="${t(o.czh?.[i] ?? '')}">${ownColsOf(look, o).includes(i) ? '' : '<i>🛒</i>'}</button>`).join('')}</span>` : `<small class="wd-colnote">${o.src === 'fish' ? (ownColsOf(look, o).length ? t('🎨 {n} 色・一色一買（有 {h} 色）', { n: o.colors.length, h: ownColsOf(look, o).length }) : t('🎨 {n} 色・一色一買', { n: o.colors.length })) : t('🎨 可換 {n} 色', { n: o.colors.length })}</small>`) : ''}<em>${!wardrobe ? t('👕 點一下去衣櫃試穿') : worn ? t('穿著中・點一下脫掉') : t('點一下穿上')}</em></div>`
            : `<div class="dex-card unknown${sold(o) ? ' seen' : ''}" title="${HOW[howOf(o)][0]}">${sold(o) ? dexPic(o) : `<i class="dex-emoji">${o.icon}</i>`}<b>${sold(o) ? t(o.zh) : t('？？？')}</b><small>${lookCat(o)}・${tag}</small><em>${HOW[howOf(o)][1]}</em></div>`;
        };
      const cards = wdList.length ? wdGrouped(wdList, wdCard) : '';

      return `${wardrobe ? bagTabBar('look') : ''}
        <div class="outfit-today">
          ${today ? (look.dailyGot ? t('✅ 今天的每日造型「{name}」已經拿到了', { name: outfitName(today.id) }) : t('🎁 今天的每日造型：{name}（朋友點你的連結進來玩 1 分鐘就拿到）', { name: outfitName(today.id) })) : ''}
          ${week ? `<br>${look.weeklyGot ? t('✅ 這週限定「{name}」已經拿到了', { name: outfitName(week.id) }) : t('🌟 這週限定：{name}（朋友透過你的連結來玩就拿到）', { name: outfitName(week.id) })}` : ''}
          <br>${t('🔥 營火之約：9:30 營火時間和互相加好友的朋友一起在營火廣場待 1 分鐘（新朋友點你的連結進來），兩個人都拿到限定造型')}
          ${!look.dailyGot && net.online ? `<br><button type="button" id="outfit-share">${t('🔥 約朋友今晚 9:30，順便領今天的造型')}</button>` : ''}
        </div>
        <div class="dex-note wd-cats">${t('造型怎麼拿：📒 做任務・👫 跟朋友玩・🎉 活動限定・🏆 完成成就・🛒 小舖用松果買')}</div>
        ${slotTabs()}
        ${wardrobe && !cards ? `<div class="dex-note wd-empty">${t('這一類還沒有造型，看看其他分類，或去圖鑑看怎麼拿')}</div>` : cards}
        ${wardrobe ? `<button type="button" class="help-manual-btn wd-all" id="wd-all">${t('📖 看還沒拿到的造型')}</button>` : `<div class="creel-total">${net.online ? t('造型可以同時戴帽子、背背包、圍圍巾，其他人都看得到 ✨') : t('單人模式：連上伺服器才能領造型')}</div>`}`;
    },
    bind: (body) => {
      for (const im of body.querySelectorAll('.dex-pic')) im.addEventListener('error', () => ((im.hidden = true), (im.nextElementSibling.hidden = false)), { once: true }); // 圖讀不到就顯示小圖示
      if (wardrobe) fit.bind(body);
      body.querySelector('#fit-shop')?.addEventListener('click', backToShop);
      // 🎒 12/19 衣櫃上面也有背包分頁列（切到別頁＝離開衣櫃、留在背包框）
      for (const b of body.querySelectorAll('.bag2-tabs [data-bag]')) b.addEventListener('click', () => b.dataset.bag !== 'look' && bagGo(b.dataset.bag));
      for (const b of body.querySelectorAll('[data-slot]')) {
        b.addEventListener('click', async () => {
          lookSlot = b.dataset.slot;
          if (lookSlot === 'body') await refreshLooks();
          fishingUI.openCreel('outfit');
        });
      }
      // 🎨 12/18 換色的色點（點色點不要觸發「脫掉」）
      for (const b of body.querySelectorAll('[data-wcol]'))
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          setWearColor(b.dataset.wid, Number(b.dataset.wcol) | 0);
        });
      // 👕 作者 12/2「圖鑑內的造型沒功能」：在圖鑑點了會穿上，但視窗擋住看不到 → 改成直接打開衣櫃、穿上、看得到自己
      for (const c of body.querySelectorAll('.dex-card.outfit'))
        c.addEventListener('click', () => {
          if (!wardrobe) {
            const o = OUTFIT_BY_ID[c.dataset.id];
            if (o) lookSlot = o.slot;
            openWardrobe();
            if (look.wear?.[o?.slot] !== c.dataset.id) wearOutfit(c.dataset.id);
            return;
          }
          wearOutfit(c.dataset.id);
        });
      for (const c of body.querySelectorAll('[data-look]')) c.addEventListener('click', () => pickLook(c.dataset.look, c.dataset.v));
      for (const c of body.querySelectorAll('[data-rod]')) c.addEventListener('click', () => pickRod(c.dataset.rod));
      // 🎨 作者 12/3「要在背包改色，怎麼可能再跑去小舖」：衣櫃的月票釣竿直接調顏色，存好回到衣櫃
      for (const c of body.querySelectorAll('[data-rodpaint]'))
        c.addEventListener('click', (e) => {
          e.stopPropagation();
          shopPanel.onPaintRod(c.dataset.rodpaint, () => {
            lookSlot = 'rod';
            fishingUI.openCreel('outfit');
          });
        });
      // 🛒 還沒買的釣竿：寫價錢，點了直接到小舖的釣竿頁（作者 2027/1/1 15:15「不能點、也沒寫多少松果」）
      for (const c of body.querySelectorAll('[data-rodshop]'))
        c.addEventListener('click', () => {
          exitWardrobe();
          modal.close();
          shopPanel.open('rod');
        });
      body.querySelector('[data-rodx]')?.addEventListener('click', () => toggleXmasRod());
      body.querySelector('#wd-all')?.addEventListener('click', () => {
        exitWardrobe();
        fishingUI.openCreel('outfit');
      });
      body.querySelector('#outfit-share')?.addEventListener('click', () => {
        fishingUI.el.modal.classList.remove('show');
        giftPanel.open();
      });
    },
  });
  // ---------- 🐾 動物外型：特殊毛色、尾巴、耳朵（用松果買，買過的隨時換） ----------
  let myLooks = {};
  const slotTabs = () =>
    wardrobe ? fit.tabs() : `<div class="outfit-slot-tabs">${OUTFIT_SLOTS.filter((sl) => (sl.id !== 'coat' && sl.id !== 'feet' && sl.id !== 'apron' && sl.id !== 'hand') || OUTFITS.some((o) => o.slot === sl.id && showOutfit(o))).filter((sl) => (sl.id !== 'hair' && sl.id !== 'clip') || (payOn && (sl.id !== 'clip' || isOpen({ from: '2026-11-27' }))) || look.outfits.some((id) => OUTFIT_BY_ID[id]?.slot === sl.id)).map((sl) => `<button type="button" data-slot="${sl.id}" class="${sl.id === lookSlot ? 'on' : ''}">${sl.icon} ${t(sl.zh)}</button>`).join('')}<button type="button" data-slot="body" class="${lookSlot === 'body' ? 'on' : ''}">${t('🐾 外型')}</button>${true ? `<button type="button" data-slot="rod" class="${lookSlot === 'rod' ? 'on' : ''}">${t('🎣 釣竿')}</button>` : ''}</div>`;
  // ---------- 🎣 釣竿皮膚（作者 11/24：像皮膚，可以切原本也能切聖誕；聖誕竿＝12/24～27 四天都拿到聖誕樹下的禮物才送，不賣） ----------
  const ROD_SKINS = [
    { id: '', icon: '🎣', zh: '原本的木頭釣竿' },
    ...ROD_SHOP.map((r) => ({ ...r, how: '小舖「🎣 道具」用松果買' })), // 🎣 作者 11/29：釣竿收藏
    { ...PAINT_ROD, how: '🎫 有月票就能買，一直都有賣：小舖「🎣 道具」用松果買', pass: 1 }, // 🎨 月票調色釣竿
    { ...PAINT_STAR, how: '🎫 有月票就能買，一直都有賣：小舖「🎣 道具」用松果買', pass: 1 }, // 🌌 月票調色星河釣竿
  ];
  const rodPic = (id) =>
    snapshot(`rod:${id}`, () => {
      const g = new THREE.Group();
      const r = createFishingRod(id);
      // 斜斜放、竿子畫粗一點（原本又細又長，小圖裡只看到一條線）；鏡頭從 (1.15, 0.75, 1.55) 方向看
      r.group.scale.set(3.2, 3.2, 1);
      r.group.rotation.set(-0.55, Math.atan2(1.55, -1.15), 0);
      g.add(r.group);
      return g;
    });
  const renderRods = () => {
    const owned = new Set(['', ...(look.rods ?? [])]);
    const cards = ROD_SKINS.filter((r) => (!r.pass || payOn || look.rods?.includes(r.id)) && (!r.id || open1204() || look.rods?.includes(r.id))).map((r) => { // 🗓️ 作者 11/30：12/4 的釣竿先藏起來
      const has = owned.has(r.id);
      const on = (look.rod || '') === r.id;
      return `<div class="dex-card outfit rod-card${on ? ' worn' : ''}${has ? '' : ' locked'}" ${has ? `data-rod="${r.id}"` : 'data-rodshop role="button"'} title="${has ? '' : t(r.how)}"><img class="rod-pic" src="${rodPic(rodSkinOf(r.id))}" alt=""><b>${r.icon} ${t(r.zh)}</b>${rodPerkLines(r).map(([k, v]) => `<small class="rod-perk">${t(k, v)}</small>`).join('')}${has && isPaintRod(r.id) ? `<button type="button" class="mini-btn rod-paint-btn" data-rodpaint="${r.id}">${t('🎨 調顏色')}</button>` : ''}<em>${on ? t('使用中') : has ? t('點一下換上') : r.id && !open1204() ? t('🗓️ 12/4（五）開賣') : `🌰 ${r.price.toLocaleString()}`}</em>${has ? '' : `<small class="rod-go">${r.pass ? t('🔥✨ 月票才可買') : t('👉 去小舖買')}</small>`}</div>`;
    }).join('');
    const hasX = look.rods?.includes('xmas');
    const xCard = hasX || isXmas()
      ? `<div class="rod-xmas${xmasOn() ? ' on' : ''}"><img class="rod-pic" src="${rodPic('xmas')}" alt=""><div><b>${t('🎄 聖誕外觀')}</b><small>${hasX ? t('套上後釣竿變成紅白拐杖糖（小燈泡會閃、浮標變聖誕色），加成照舊是你手上那支') : t('12/17～27 到營火廣場的大聖誕樹下，連續拆聖誕禮物就送（不賣）；任何釣竿都能套，加成照舊')}</small></div>${hasX ? `<button type="button" class="mini-btn${xmasOn() ? '' : ' ghost'}" data-rodx>${xmasOn() ? t('🎄 套用中（點一下關掉）') : t('套用聖誕外觀')}</button>` : `<em>${t('還沒拿到')}</em>`}</div>`
      : '';
    return `
      <div class="outfit-today">${t('🎣 釣魚時拿的竿子和浮標，換了別人也看得到')}</div>
      ${slotTabs()}
      ${xCard}
      <div class="dex-grid">${cards}</div>
      ${open1204() ? `<div class="creel-total">${t('🎣 竹、碳纖維、黃金、星河釣竿：到小舖「🎣 道具」用松果買')}</div>` : ''}`;
  };
  async function toggleXmasRod(on = !xmasOn()) {
    if (!net.online) return hud.toast(t('連上伺服器才能換'));
    const res = await net.request('rodXmas', { on });
    if (!res?.ok) return hud.toast(t('沒換成，再試一次吧'));
    look.rodX = res.rodX;
    applyWear();
    audio.sfx('tap');
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
  }
  async function pickRod(id) {
    if (id === 'xmas') return toggleXmasRod(true);
    if ((look.rod || '') === id) return;
    if (!net.online) return hud.toast(t('連上伺服器才能換'));
    const res = await net.request('rodSkin', { id });
    if (!res?.ok) return hud.toast(t('沒換成，再試一次吧'));
    look.rod = res.rod;
    if (res.rodX != null) look.rodX = res.rodX;
    applyWear();
    audio.sfx('tap');
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
  }
  const renderBody = () => {
    const sp = profile?.species ?? 0;
    const card = (kind, v, icon, name, price, has, on, swatch = '') =>
      `<div class="dex-card outfit look-card${on ? ' worn' : ''}${has ? '' : ' locked'}" data-look="${kind}" data-v="${v}">${swatch || `<i class="dex-emoji">${icon}</i>`}<b>${name}</b><em>${on ? t('使用中') : has ? t('點一下換上') : `🌰 ${price}`}</em></div>`;
    const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
    const furs = FUR_PALETTES.map((p, i) => {
      const prem = PREMIUM_FUR.find((x) => x.i === i);
      const has = i < BASE_FUR || (myLooks.fur ?? []).includes(i);
      const sw = `<i class="dex-emoji look-swatch" style="background:linear-gradient(135deg, ${hex(p.fur)} 60%, ${hex(p.dark)} 60%)"></i>`;
      return card('fur', i, '', p.name, prem?.price ?? 0, has, (profile?.fur ?? 0) === i, sw);
    }).join('');
    const shapes = (kind, list, defs) =>
      list
        .map((x) => {
          const isDef = defs[sp] === x.id;
          const cur = (kind === 'tail' ? profile?.tail : profile?.ear) || defs[sp];
          const has = isDef || (myLooks[kind] ?? []).includes(x.id);
          return card(kind, x.id, x.icon, t(x.zh), x.price, has, cur === x.id);
        })
        .join('');
    const panda = sp === 4;
    return `
      <div class="outfit-today">${t('🐾 買一次就能一直用，換別的動物也可以用（熊貓的黑白毛色固定，不能換毛色）')}</div>
      ${slotTabs()}
      <div class="look-sub">${t('🎨 毛色')}</div>
      ${panda ? `<div class="creel-total">${t('熊貓的毛色是固定的黑白喔')}</div>` : `<div class="dex-grid">${furs}</div>`}
      <div class="look-sub">${t('🐾 尾巴')}</div>
      <div class="dex-grid">${shapes('tail', TAILS, SPECIES_TAIL)}</div>
      <div class="look-sub">${t('👂 耳朵')}</div>
      <div class="dex-grid">${shapes('ear', EARS, SPECIES_EARS)}</div>
      <div class="creel-total">${net.online ? t('動物本來的尾巴、耳朵免費；其他形狀和特殊毛色用松果買') : t('單人模式：連上伺服器才能買')}</div>`;
  };
  const refreshLooks = async () => {
    const res = await net.request('lookInfo');
    if (res?.ok) myLooks = res.looks ?? {};
  };
  /** 換上（或先買）一個外型 */
  async function pickLook(kind, v) {
    // 11/09 玩家回報：買過大耳朵，重新進來又要再買 → 點之前一定先向伺服器問一次「買過哪些」（以前只有點「身體」分頁才會問）
    if (net.online) await refreshLooks();
    const sp = profile?.species ?? 0;
    const val = kind === 'fur' ? Number(v) : v;
    const has =
      kind === 'fur'
        ? val < BASE_FUR || (myLooks.fur ?? []).includes(val)
        : (kind === 'tail' ? SPECIES_TAIL : SPECIES_EARS)[sp] === val || (myLooks[kind] ?? []).includes(val);
    if (!has) {
      if (!net.online) return hud.toast(t('連上伺服器才能買'));
      const item = kind === 'fur' ? PREMIUM_FUR.find((x) => x.i === val) : (kind === 'tail' ? TAIL_BY_ID : EAR_BY_ID)[val];
      if (!item) return;
      // 先換上去看看（預覽），確定了才買；取消就換回原本的樣子
      const preview = { ...profile };
      if (kind === 'fur') preview.fur = val;
      else if (kind === 'tail') preview.tail = val;
      else preview.ear = val;
      applyLook(preview);
      const name = kind === 'fur' ? FUR_PALETTES[val]?.name : t(item.zh);
      // 🖼️ 確認視窗裡直接放一張「換上之後」的樣子（11/07：視窗會擋住角色，看不到身上的預覽）
      const look = { fur: preview.fur ?? 0, species: sp, tail: preview.tail || SPECIES_TAIL[sp], ears: preview.ear || SPECIES_EARS[sp] }; // 角色吃的是 ears（之前寫成 ear，耳朵預覽都一樣）
      const img = snapshot(`look:${sp}:${look.fur}:${look.tail}:${look.ears}:${kind}`, () => {
        const ch = new ProceduralFox(look);
        ch.root.rotation.y = kind === 'tail' ? 2.5 : 0.45; // 尾巴：轉到看得到背後
        const g = new THREE.Group();
        g.add(ch.root);
        return g;
      });
      const ok = await confirmBuy.ask({ icon: item.icon, name, price: item.price, img, desc: t('換上之後的樣子（身上也先換上了）'), coins: pinecones });
      if (!ok) return applyLook(profile);
      const res = await net.request('buyLook', { kind, id: val });
      if (res?.reason === 'owned') {
        await refreshLooks(); // 其實買過了：不扣松果，直接換上
      } else if (!res?.ok) return hud.toast(res?.reason === 'poor' ? t('松果不夠喔 🌰') : t('沒買成，再試一次吧'));
      else {
        myLooks = res.looks ?? myLooks;
        audio.sfx('bell');
        hud.toast(t('🐾 買到了！已經幫你換上'));
      }
    }
    // 換上：動物本來的形狀記成空的（換動物時跟著變）
    const next = { ...profile };
    if (kind === 'fur') next.fur = val;
    else if (kind === 'tail') next.tail = SPECIES_TAIL[sp] === val ? '' : val;
    else next.ear = SPECIES_EARS[sp] === val ? '' : val;
    profile = { ...next, custom: true, customLook: true, lookAt: Date.now() };
    applyLook(profile);
    saveProfile(profile);
    pushLook();
    net.setLook({ auto: !profile.custom, name: profile.name, fur: profile.fur, species: isProcedural ? profile.species : 0, tail: profile.tail || '', ear: profile.ear || '', code: profile.code || '', x: player.position.x, z: player.position.z, ry: player.rotationY });
    audio.sfx('tap');
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
  }
  async function wearOutfit(id) {
    const o = OUTFIT_BY_ID[id];
    if (!o) return;
    const next = look.wear?.[o.slot] === id ? null : id;
    look.wear = { ...look.wear };
    if (next) look.wear[o.slot] = next;
    else delete look.wear[o.slot];
    applyWear();
    audio.sfx('tap');
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
    const res = await net.request('wear', { slot: o.slot, id: next });
    if (res?.ok) look.wear = res.wear ?? look.wear;
  }
  /** 🎨 12/18 換色（魔法少女、女僕）：衣櫃點色點 → 馬上換、告訴伺服器 */
  async function setWearColor(id, c) {
    const o = OUTFIT_BY_ID[id];
    if (o?.colors && !ownColsOf(look, o).includes(c)) return shopPanel.onBuyOutfit?.(id, c); // 🎨 12/18 還沒買的顏色：問要不要買
    look.wearC = { ...(look.wearC ?? {}), [id]: c };
    applyWear();
    audio.sfx('tap');
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
    const res = await net.request('wearColor', { id, c });
    if (res?.ok) look.wearC = res.wearC ?? look.wearC;
  }
  hud.onLook = () => {
    if (look.daily && !look.dailyGot) lookSlot = OUTFIT_BY_ID[look.daily]?.slot ?? lookSlot;
    fishingUI.openCreel('outfit');
  };
  const setLook = (v) => {
    look = { ...look, ...v };
    applyWear();
  };
  net.on('outfit', ({ id, ot, oc }) => id !== net.id && remotes.setOutfit(id, ot, oc)); // 🎨 oc＝換色
  net.on('rodSkin', ({ id, rd }) => id !== net.id && remotes.setRodSkin(id, rd));
  // ⏱️ 最後一次點畫面、按鍵的時間（判斷是不是在掛機）
  let lastActAt = performance.now();
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => (lastActAt = performance.now()), { passive: true });
  // 🌱 12/5 施工區 12：老玩家補領新手 7 天禮
  net.on('nbBack', ({ got = [], lures }) => {
    if (lures) {
      lureBag = lures;
      if (shopPanelRef) shopPanelRef.lureBag = lureBag;
    }
    const names = Object.values(NB_GIFTS)
      .filter((g) => got.includes(g.id))
      .map((g) => `${g.icon} ${t(g.zh)}`)
      .join('、');
    audio.sfx('bell');
    hud.toast(t('🌱 謝謝你一直來營地！新手 7 天禮補給你：{list}（造型在「🎒 背包 → 👕 衣櫃」，小盆景在帳篷背包）', { list: names }), 9000);
  });
  net.on('outfitGift', ({ id, why, outfits }) => {
    look.outfits = outfits ?? [...look.outfits, id];
    if (why === 'nbBack') return; // 🌱 新手禮補發：一起跳一則（nbBack）就好
    if (why === 'all') {
      // 🎁 作者在 /stats 按了「拿到全部造型」
      look.dailyGot = look.weeklyGot = true;
      look.dateNext = null;
      audio.sfx('bell');
      return hud.toast(t('🎁 拿到全部造型了！到「🎒 背包 → 👒 造型」挑一件穿'), 6000);
    }
    if (id === look.daily) look.dailyGot = true;
    if (id === look.weekly) look.weeklyGot = true;
    if (why === 'date') look.dateNext = null;
    audio.sfx('bell');
    const msg =
      why === 'newbie'
        ? t('🌱 新手禮：{name}', { name: outfitName(id) })
        : why === 'week'
        ? t('🏆 上週最大的魚是你釣的！送你「🏅 週冠軍金牌」，到「🎒 背包 → 👕 衣櫃 → 📎 髮夾」戴上', {})
        : why === 'redpack'
        ? t('🌰 累積撒滿 3000 顆松果！送你永久的「金冠」，到「🎒 背包 → 👕 衣櫃」戴上')
        : why === 'sponsor'
        ? t('💇 拿到贊助限定假髮：{name}', { name: outfitName(id) })
        : why === 'weekly'
        ? t('🌟 朋友透過你的連結來玩了！拿到每週限定造型：{name}', { name: outfitName(id) })
        : why === 'date'
          ? t('🔥 營火之約成立！拿到限定造型：{name}', { name: outfitName(id) })
          : why === 'xmas'
            ? t('🎄 連續上線 3 天！拿到聖誕造型：{name}', { name: outfitName(id) })
          : why === 'sleigh'
            ? id === 'santa_beard'
              ? t('🎅 聖誕老人揮揮手，送你一把「🧔 聖誕老人白鬍子」！到「🎒 背包 → 👒 造型 → 😊 臉部造型」戴上。再遇到他一次還有禮物喔')
              : t('🎅 又遇到聖誕老人了！送你「🧥 聖誕老人外套」，到「🎒 背包 → 👒 造型 → 🦺 衣服」換上，整套聖誕老人就完成了')
          : why === 'ny'
            ? t('🎆 新年快樂！拿到「{name}」，到「🎒 背包 → 👒 造型 → 👒 頭」戴上', { name: outfitName(id) })
          : why === 'santaFill'
            ? t('🎅 聖誕樹下的禮物裡還有一份：{name}！聖誕老人怕你錯過，特地留給你的', { name: outfitName(id) })
          : why === 'cook'
            ? t('😵 煮失敗 10 次了⋯⋯拿到「灰頭土臉」造型！到「👒 造型 → 頭髮」可以戴', { name: outfitName(id) })
          : why === 'daily'
            ? t('👒 朋友點了你的連結！拿到今天的每日造型：{name}', { name: outfitName(id) })
            : why === 'chal'
            ? t('📒 今天的任務全部完成！拿到今天的每日造型：{name}', { name: outfitName(id) })
            : why === 'qweek'
            ? t('📒 這週的任務全部完成！拿到本週限定造型：{name}', { name: outfitName(id) })
            : why === 'stamp'
            ? t('😊 拿到臉部造型：{name}（「🎒 背包 → 👕 衣櫃 → 😊 臉部造型」戴上）', { name: outfitName(id) })
            : why === 'staff'
            ? t('🎁 營地作者送你一款造型：{name}', { name: outfitName(id) })
            : t('👒 拿到今天的每日造型：{name}', { name: outfitName(id) });
    hud.toast(why === 'week' || why === 'redpack' || why === 'stamp' || why === 'ny' ? msg : `${msg}${t('（到「🎒 背包 → 👒 造型」穿上）')}`, 6500); // 已經寫了在哪裡戴的就不要再加一次
    // 🎅 作者 11/30「掛機的人回來能知道收到禮物嗎」：記進聊天紀錄；人不在（別的分頁、超過 1 分鐘沒動）→ 回來第一次點畫面時跳一張卡
    if (why === 'sleigh' || why === 'xmas' || why === 'staff') {
      social.addLog('', msg, { system: true, big: true });
      const o2 = OUTFIT_BY_ID[id];
      const card = () =>
        modal.open(
          t('🎁 你不在的時候收到禮物了'),
          `<div class="away-gift"><div class="away-ic">${o2?.icon ?? '🎁'}</div><div>${msg}</div></div>
           <div class="yard-opts"><button type="button" class="mini-btn" id="away-wear">${t('👒 去看看')}</button></div>`,
          (body) => body.querySelector('#away-wear')?.addEventListener('click', () => (modal.close(), fishingUI.openCreel('outfit'))),
        );
      if (document.hidden || performance.now() - lastActAt > 60000) {
        const back = () => {
          if (document.hidden) return;
          removeEventListener('pointerdown', back, true);
          removeEventListener('keydown', back, true);
          setTimeout(() => (modal.isOpen ? null : card()), 300);
        };
        addEventListener('pointerdown', back, true);
        addEventListener('keydown', back, true);
      }
    }
    // 還沒穿這個部位：直接幫他穿上，馬上看得到
    const o = OUTFIT_BY_ID[id];
    if (o && !look.wear?.[o.slot]) wearOutfit(id);
  });
  // 🎯 今日挑戰的進度（做完一題跳一下）
  net.on('chal', ({ list, id, done }) => {
    const c = list?.find((x) => x.id === id);
    if (!c || done) return giftPanel.refresh();
    const d = CHALLENGE_BY_ID[id];
    if (c.have >= c.need) hud.toast(t('🎯 今日挑戰：{icon} {name} 完成！（{k}/{n} 題）', { icon: d.icon, name: t(d.zh), k: list.filter((x) => x.have >= x.need).length, n: list.length }), 4000);
    giftPanel.refresh();
  });
  // 🎁 作者在管理頁送的家具
  net.on('staffGift', ({ kind, id, home, why }) => {
    if (home) setMyHome(home);
    if (why === 'xev') return; // 🎄 樹下禮物送的家具：拆禮物的視窗會寫
    audio.sfx('bell');
    if (kind === 'rod') {
      look.rods = [...new Set([...(look.rods ?? []), id])];
      return hud.toast(t('🎁 營地作者送你「🎄 聖誕外觀」！到「🎒 背包 → 👕 衣櫃 → 🎣 釣竿」按「套用聖誕外觀」（加成照舊）'), 6000);
    }
    if (kind === 'furn' && why === 'quest') return hud.toast(t('📒 任務獎勵：{icon} {name}！回帳篷按「🛠️ 布置」擺出來', { icon: FURNITURE_BY_ID[id]?.icon ?? '', name: FURNITURE_BY_ID[id]?.name ?? '' }), 6000);
    if (kind === 'furn') hud.toast(t('🎁 營地作者送你一件家具：{icon} {name}！回帳篷按「🛠️ 布置」擺出來', { icon: FURNITURE_BY_ID[id]?.icon ?? '', name: FURNITURE_BY_ID[id]?.name ?? '' }), 6000);
  });
  net.on('dateFriend', ({ name }) => hud.toast(t('🔥 {name} 赴約了！一起在營火旁坐坐吧', { name }), 6000));

  // ---------- 🍄 採集（迷霧森林、湖邊的石頭貝殼） ----------
  /** 採集籃：{ 種類: 數量 }（不限格子，不會壞；菜園收成也放這裡） */
  let basket = {};
  /** 有採集點的房間 */
  const gatherRooms = ['mist_forest', 'lake_dock'];
  const onGather = async (i) => {
    const res = await net.request('gather', { i });
    if (!res?.ok) return res;
    basket[res.id] = res.count;
    if (res.bugs) bugBook = res.bugs;
    gdex.add(res.id);
    logToday({ gather: (todayLog.gather ?? 0) + 1 });
    const it = GATHER_BY_ID[res.id];
    audio.sfx(res.first ? 'bell' : 'tap');
    if (it?.aq) return aquaToast(hud, it, { ...res, found }), res; // 🐚 12/11 摸蜆仔（AquaDex.js）
    if (res.first) {
      const n = gatherDexItems().filter((x) => found(x.id)).length;
      hud.toast(t('📖 圖鑑新收錄：{icon} {name}！+{n} 🌰（{c}／{t}）', { icon: it.icon, name: t(it.zh), n: res.gain, c: n, t: gatherDexItems().length }) + bugSizeLine(res.m), res.m ? 5000 : 4500);
      if (res.bonus) setTimeout(() => hud.toast(t('🏆 採集圖鑑全部收集完成！再送你 {n} 顆松果', { n: res.bonus }), 6000), 2500);
      if (res.bonus) setTimeout(() => dexPop(t('採集圖鑑'), '🍄'), 9000);
    } else {
      hud.toast((res.extra ? t('🧺 採到{icon} {name}，採集達人多拿一個！（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: res.count }) : t('🧺 採到{icon} {name}（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: res.count })) + bugSizeLine(res.m), res.m?.top || res.m?.sh ? 4500 : res.m ? 2800 : 2200);
    }
    return res;
  };
  for (const id of gatherRooms) rooms[id].gather.onGather = onGather;
  for (const id of gatherRooms) rooms[id].gather.onFlip = () => refreshGather(); // 🦋 白天晚上換了：換一批（森林、湖邊）
  let lampRefresh = null;
  const carousel = setupCarousel({ net, hud, audio, popEmoji: (e) => popEmoji(e), inHome: () => roomMgr?.current === rooms.home }); // 🎠
  let chickUI = null; // 🐣 帳篷裡的小雞（ui/ChickUI.js）
  let eggFest = null; // 🥚 3/26 彩蛋節（ui/EggFestUI.js）
  let squirrels = null; // 🐿️ 4/2 松鼠搗蛋（ui/SquirrelUI.js）
  let diceParty = null; // 🎲 12/29 迷你桌遊組（ui/diceParty.js）
  let starGaze = null; // 🔭 12/29 望遠鏡看星星（ui/StarGaze.js）
  let tmap = null; // 🗺️ 1/25 每週藏寶圖（ui/TreasureMapUI.js）
  let hand = null; // 🤝 12/26 牽手（ui/HandHold.js）
  let cocoa = null; // ☕ 12/31 請新朋友喝熱可可（ui/CocoaUI.js）
  let parrots = null; // 🦜 3/15 鸚鵡（ui/ParrotUI.js）
  let myPt = null;
  let flowerUI = null; // 💐 5/1 花店（ui/FlowerShopUI.js）
  let fruitUI = null; // 🌳 3/15 搖樹、木桶果樹（ui/FruitTreeUI.js）
  if (lampOpen()) net.on('joined', () => setTimeout(() => !bugBook && net.request('gatherInfo').then((r) => r?.ok && (bugBook = r.bugs ?? null)), 4000)); // 📏 在別的地方開圖鑑也看得到蟲的大小
  const refreshGather = async () => {
    const room = roomMgr?.current;
    if (!room?.gather) return;
    if (!net.online) return room.gather.setOffline();
    const res = await net.request('gatherInfo');
    if (res?.ok) {
      basket = res.basket ?? basket;
      gdex = new Set(res.gdex ?? []);
      setNet(res.net);
      bugBook = res.bugs ?? bugBook;
      room.gather.setState(res);
    }
    if (room.fruitTrees) fruitUI?.setState(res?.ft); // 🌳
    if (room.lampBugs) lampRefresh?.(); // 🔦 2/22 迷霧森林照蟲
    if (room.cages) room.cages.setState(await net.request('cageInfo')), room.nightWater.refresh?.(), room.tidal?.refresh?.(); // 🪤 12/11 水底籠子、🔦 夜間照水、🦪 12/25 潮間帶
  };
  const escapeHtml = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /** 採集圖鑑：找到過的（就算用掉、捐掉也算） */
  let gdex = new Set();
  const found = (id) => gdex.has(id) || basket[id] > 0;
  /** 📏 蟲的大小紀錄：{ max, sh, top, star }（2/22 起） */
  let bugBook = null;
  const bugLines = (x) => {
    const b = bugBook;
    if (!b || x.type !== 'bug' || !b.max[x.id]) return '';
    const tp = b.top[x.id];
    return `<em class="bug-cm">${t('📏 最大 {n} 公分', { n: b.max[x.id] })}${b.sh[x.id] ? `　${t('✨ 異色 ×{n}', { n: b.sh[x.id] })}` : ''}</em>${tp ? `<em class="bug-cm">${tp[2] ? t('🏆 全營地最大就是你！') : t('🏆 全營地 {n} 公分・{name}', { n: tp[0], name: escapeHtml(tp[1]) })}</em>` : ''}`;
  };
  /** 🔦 照得到的蟲在圖鑑、標本櫃用實物圖（作者 12/24：遊戲裡縮一半，圖鑑看得到花紋）；其他照舊小圖示 */
  const dexIc = dexIcon;
  const rarityStars = (r) => '★'.repeat(r);
  /** 通用的彈出視窗（借用圖鑑那個視窗） */
  const modal = {
    open(title, html, bind) {
      fishingUI._modal = 'custom';
      fishingUI._tab = null;
      fishingUI.el.modalTitle.textContent = title;
      // 🛡️ 12/5（開發檢查清單）：每次打開都換一個新的外框，bind 拿到的是這個外框
      //   原本直接用共用的 modalBody → 在 body 上 addEventListener 會越開越多（魚餌選單「一直問確定要換嗎」）
      //   外框用 display: contents，排版跟原本一模一樣；換下一個視窗時舊外框連同監聽一起丟掉
      const box = document.createElement('div');
      box.className = 'modal-box';
      box.innerHTML = html;
      fishingUI.el.modalBody.replaceChildren(box);
      bind?.(box);
      fishingUI.el.modal.classList.add('show');
    },
    close: () => fishingUI.el.modal.classList.remove('show'),
    get isOpen() {
      return fishingUI.el.modal.classList.contains('show');
    },
  };
  // 💡 12/19 第一次點開相關按鈕的小提示（作者：「只要玩家點開相關按鈕就有提示教學」；每種只跳一次）
  const tipOnce = (k, text) => {
    try {
      if (localStorage.getItem(`cc_tip_${k}`)) return;
      localStorage.setItem(`cc_tip_${k}`, '1');
    } catch {
      return;
    }
    setTimeout(() => hud.toast(text, 8000), 600);
  };
  // ✉️ 漂流瓶收到回信 → ui/AwayNews.js
  initAwayNews({ net, hud, audio });
  fishingUI.extraTabs.push(aquaDexTab({ found: (id) => found(id), basket: () => basket })); // 🦐 12/11 水中生物圖鑑（12/18 開）
  fishingUI.extraTabs.push({
    id: 'gather',
    label: t('🍄 採集'),
    title: () => t('🍄 採集圖鑑 {n}／{total}', { n: gatherDexItems().filter((x) => found(x.id)).length, total: gatherDexItems().length }),
    render: () => {
      const card = (x) =>
        found(x.id)
          ? `<div class="dex-card rarity-${x.rarity}">${dexIc(x)}<b>${t(x.zh)}</b><small>${rarityStars(x.rarity)}${museum[x.id] ? ' 🏛️' : ''}</small><em>${t('採集籃裡 ×{n}', { n: basket[x.id] ?? 0 })}</em>${bugLines(x)}</div>`
          : `<div class="dex-card unknown"><i class="dex-emoji">${x.icon}</i><b>${t('？？？')}</b><small>${rarityStars(x.rarity)}${x.night ? ' 🌙' : x.day ? ' ☀️' : ''}</small><em>${t(x.hint)}</em></div>`;
      const groups = GATHER_TYPES.filter((ty) => !ty.aq).map((ty) => { // 🦐 水中生物有自己的圖鑑頁
        const cards = GATHER_ITEMS.filter((x) => x.type === ty.id && !isLimited(x) && (gatherOpen(x) || found(x.id))).map(card).join('');
        return `<div class="dex-note">${ty.icon} ${t(ty.zh)}</div><div class="dex-grid">${cards}</div>`;
      }).join('');
      // 🗓️ 每月限定：這個月的、或撿過的才顯示（不算進全收集）
      const lim = GATHER_ITEMS.filter((x) => isLimited(x) && (inSeason(x) || found(x.id)));
      const limited = lim.length ? `<div class="dex-note">${t('🗓️ 限定（每月限定、❄️ 冬天限定；不算進全收集，每年會再出現）')}</div><div class="dex-grid">${lim.map(card).join('')}</div>` : '';
      const veg = CROPS.filter((c) => basket[c.id] > 0).map((c) => `${c.icon} ${t(c.zh)} ×${basket[c.id]}`).join('　');
      const total = Object.values(basket).reduce((a, b) => a + b, 0);
      return `<div class="dex-note">${t('🍄 迷霧森林：地上有發光圈圈的蘑菇、果實、野花，走過去按 E 採摘；空中飛的蟲蟲要用捕蟲網（{p} 🌰）按 E 捕。🐚 湖畔碼頭的岸邊可以撿石頭和貝殼。✨ 晚上 8～10 點營火附近偶爾會有寶藏。第一次找到新的種類送松果，全部收集完再送 {b} 顆 🌰', { p: NET_PRICE, b: GATHER_DEX_BONUS })}</div>
        <div class="dex-note">${netOwned ? t('🦋 捕蟲網：已經有了') : t('🦋 捕蟲網：還沒有')}${!netOwned && net.online ? ` <button type="button" class="mini-btn" id="buy-net">${t('買一支 🌰 {p}', { p: NET_PRICE })}</button>` : ''}</div>
        ${groups}
        ${limited}
        ${veg ? `<div class="dex-note">${t('🥕 菜園收成')}：${veg}</div>` : ''}
        ${(() => {
          const rc = TRASH.filter((x) => basket[x.id] > 0).map((x) => `${x.icon} ${t(x.zh)} ×${basket[x.id]}`).join('　');
          return rc ? `<div class="dex-note">${t('♻️ 回收材料')}：${rc}</div>` : '';
        })()}
        <div class="creel-total">${t('🧺 採集籃：總共 {n} 個（不限格子，不會壞）', { n: total })}</div>`;
    },
    bind: (body) => body.querySelector('#buy-net')?.addEventListener('click', () => buyNet()),
  });

  // ---------- 🦋 捕蟲網 ----------
  let netOwned = false;
  const setNet = (v) => {
    netOwned = !!v;
    for (const id of gatherRooms) rooms[id].gather.hasNet = netOwned;
  };
  async function buyNet() {
    if (!(await confirmBuy.ask({ icon: '🦋', name: t('捕蟲網'), price: NET_PRICE, desc: t('買了就能捕捉空中飛的蟲蟲'), coins: pinecones }))) return;
    const res = await net.request('buyNet');
    if (res?.ok) {
      setNet(true);
      setCoins(res.pc, 0);
      audio.sfx('bell');
      hud.toast(t('🦋 買了一支捕蟲網！看到空中飛的蟲蟲，走近按 E 捕捉'), 5000);
      modal.close();
    } else if (res?.reason === 'poor') hud.toast(t('松果不夠，還差 {n} 顆 🌰', { n: NET_PRICE - (res.pc ?? 0) }));
    else hud.toast(t('還沒連上伺服器，等一下再試'));
  }
  rooms.mist_forest.gather.onNoNet = () =>
    modal.open(
      t('🦋 捕蟲網'),
      `<div class="dex-note">${t('空中飛的蟲蟲要用捕蟲網才捕得到。買一支之後一直都能用：白天有瓢蟲、金龜子、螳螂⋯，晚上有螢火蟲、獨角仙、月光蛾⋯')}</div>
       <div class="outfit-today"><button type="button" id="buy-net2">${t('🦋 買一支捕蟲網 🌰 {p}', { p: NET_PRICE })}</button></div>`,
      (body) => body.querySelector('#buy-net2').addEventListener('click', () => buyNet()),
    );

  // ---------- 🏛️ 營地標本櫃（大家一起捐，寫上第一個捐的人） ----------
  let museum = {};
  const setMuseum = (m) => {
    museum = m ?? {};
    forest.drawMuseum(museum);
  };
  let museumCat = 'mush';
  async function openMuseum() {
    const info = await net.request('museumInfo');
    if (!info?.ok) return hud.toast(t('連上伺服器才能看標本櫃'));
    setMuseum(info.museum);
    const fishDex = new Set((info.fishDex ?? []).map(Number));
    const shinyDex = new Set((info.shinyDex ?? []).map(Number));
    const crops = new Set(info.crops ?? []);
    const tdex = new Set(info.tdex ?? []);
    const tbag = info.tbag ?? {};
    // 🥕✨♻️ 11/22 擴充：菜園蔬菜看收成過、異色魚拓看異色圖鑑、怪東西看垃圾袋（或採集籃）
    // 🍳 料理展示：背包裡有那道料理（哪種魚、什麼口味都可以）；🌟 傳說目擊牆：不能捐，自己遇見過就看得到名字
    const myDish = Object.keys(info.dishes ?? {}).filter((k) => info.dishes[k] > 0);
    const cookedSet = new Set(info.cooked ?? []);
    const lgSeen = info.lg ?? {};
    const craftSpare = (id) => furVariants(id).reduce((a, v) => a + (v.c ? 0 : v.spare), 0); // 🔨 12/11 手作展：收在背包、原色的才能捐
    const has = (x) =>
      x.type === 'craft' ? craftSpare(x.craft) > 0 : x.type === 'bfish' ? fishDex.has(x.fish) : x.type === 'legend' ? false : x.type === 'dark' ? myDish.includes(`p.d_${x.dark}`) : x.type === 'dish' ? myDish.some((k) => dishFits(x, k)) : x.type === 'fish' ? fishDex.has(x.fish) : x.type === 'shiny' ? shinyDex.has(x.fish) : x.type === 'trash' ? tbag[x.trash] > 0 || basket[x.trash] > 0 : basket[x.id] > 0;
    const known = (x) => (x.type === 'craft' ? true : x.type === 'bfish' ? fishDex.has(x.fish) : x.type === 'legend' ? lgSeen[x.legend] > 0 : x.type === 'dark' ? cookedSet.has(`p.d_${x.dark}`) : x.type === 'dish' ? has(x) || [...cookedSet].some((k) => dishFits(x, k)) : x.type === 'fish' ? fishDex.has(x.fish) : x.type === 'shiny' ? shinyDex.has(x.fish) : x.type === 'trash' ? tdex.has(x.trash) : x.type === 'veg' ? crops.has(x.id) || basket[x.id] > 0 : found(x.id));
    const nameOf = (x) => (x.type === 'fish' || x.type === 'shiny' || x.type === 'bfish' ? x.name : x.fishT ? t(x.zh, { fish: t('魚') }) : t(x.zh));
    const ITEMS = museumItems();
    const total = ITEMS.length;
    const n = Object.keys(museum).filter((id) => MUSEUM_BY_ID[id] && ITEMS.includes(MUSEUM_BY_ID[id])).length;
    if (!museumCats().some((c) => c.id === museumCat)) museumCat = 'mush';
    const tabs = museumCats().map((c) => {
      const items = ITEMS.filter((x) => x.type === c.id);
      const done = items.filter((x) => museum[x.id]).length;
      return `<button type="button" data-mcat="${c.id}" class="${c.id === museumCat ? 'on' : ''}">${c.icon} ${t(c.zh)}<small>${done}/${items.length}</small></button>`;
    }).join('');
    const cards = ITEMS.filter((x) => x.type === museumCat)
      .map((x) => {
        const d = museum[x.id];
        if (d) return `<div class="dex-card rarity-${x.rarity}">${dexIc(x)}<b>${nameOf(x)}</b><small>${x.type === 'legend' ? t('第一個遇見的人') : t('第一個捐的人')}</small><em>${escapeHtml(d.n)}</em></div>`;
        if (x.type === 'legend') return `<div class="dex-card unknown"><i class="dex-emoji">${known(x) ? x.icon : '❔'}</i><b>${known(x) ? nameOf(x) : t('？？？')}</b><small>${rarityStars(x.rarity)}</small><em>${t('還沒有人遇見')}</em></div>`;
        const can = has(x) && info.left > 0;
        return `<div class="dex-card ${has(x) ? 'can-donate' : 'unknown'}">${has(x) ? dexIc(x) : `<i class="dex-emoji">${x.icon}</i>`}<b>${known(x) ? nameOf(x) : t('？？？')}</b><small>${rarityStars(x.rarity)}</small>${has(x) ? `<button type="button" class="mini-btn" data-donate="${x.id}" ${can ? '' : 'disabled'}>${x.type === 'fish' || x.type === 'shiny' || x.type === 'bfish' ? t('🎣 捐魚拓') : t('🎁 捐出')}</button>` : `<em>${t('還沒有人捐')}</em>`}</div>`;
      })
      .join('');
    modal.open(
      t('🏛️ 營地標本櫃 {n}／{total}', { n, total }),
      `<div class="dex-note">${t('大家一起把採集到的東西、釣過的魚拓捐進標本櫃，每一格都會寫上「第一個捐的人」。每個人每天只能捐一件，慢慢一起填滿吧！捐出一件送松果（★ 越多送越多）。')}</div>
       <div class="outfit-today">${info.left > 0 ? t('🎁 今天還可以捐 {n} 件', { n: info.left }) : t('✅ 今天已經捐過了，明天再來捐下一件吧')}</div>
       <div class="museum-tabs">${tabs}</div>
       ${museumCat === 'legend' ? `<div class="dex-note">${t('🌟 傳說目擊牆不用捐：森林傳說經過時，第一個遇見的人名字會自動寫上')}</div>` : museumCat === 'dish' ? `<div class="dex-note">${t('🍳 捐 1 份煮好的料理（哪種魚、什麼口味都可以）')}</div>` : museumCat === 'dark' ? `<div class="dex-note">${t('💀 捐 1 份煮失敗的黑暗料理，越奇怪越好')}</div>` : museumCat === 'craft' ? `<div class="dex-note">${t('🔨 捐 1 件自己做的手作家具（要收在背包、沒擺出來的）')}</div>` : museumCat === 'bfish' ? `<div class="dex-note">${t('⛵ 營火河畔、坐船才釣得到的魚，釣過就能捐魚拓')}</div>` : ''}
       <div class="dex-grid">${cards}</div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-mcat]')) {
          b.addEventListener('click', () => {
            museumCat = b.dataset.mcat;
            openMuseum();
          });
        }
        for (const b of body.querySelectorAll('[data-donate]')) {
          b.addEventListener('click', async () => {
            b.disabled = true;
            const res = await net.request('donate', { id: b.dataset.donate });
            if (res?.ok) {
              const mt = MUSEUM_BY_ID[b.dataset.donate]?.type;
              if (mt === 'trash') basket = res.basket ?? basket; // 垃圾袋沒有的話是從採集籃拿的
              else if (mt === 'dish' || mt === 'dark') dishes = res.dishes ?? dishes;
              else if (mt === 'craft') res.home && setMyHome(res.home); // 🔨 手作展：背包少一件
              else if (mt !== 'fish' && mt !== 'shiny' && mt !== 'bfish') {
                basket[b.dataset.donate] = res.count;
                if (!res.count) delete basket[b.dataset.donate];
              }
              audio.sfx('bell');
              hud.toast(t('🏛️ 捐進標本櫃了！你的名字會留在這一格 +{n} 🌰', { n: res.gain }), 5000);
            } else if (res?.reason === 'done') hud.toast(t('剛好有人先捐了：{name}', { name: res.by }));
            else if (res?.reason === 'daily') hud.toast(t('今天已經捐過了，明天再來捐下一件吧'));
            openMuseum();
          });
        }
      },
    );
  }
  actions.onMuseum = () => (net.online ? openMuseum() : hud.toast(t('連上伺服器才能看標本櫃')));
  net.on('museum', ({ id, n }) => {
    museum = { ...museum, [id]: { n, at: Date.now() } };
    forest.drawMuseum(museum);
    const it = MUSEUM_BY_ID[id];
    if (it && n !== myName) hud.toast(t('🏛️ {name} 把{icon} {item}捐進了標本櫃', { name: n, icon: it.icon, item: it.type === 'fish' || it.type === 'shiny' || it.type === 'bfish' ? it.name : t(it.zh) }), 4000);
    if (modal.isOpen && fishingUI._modal === 'custom' && fishingUI.el.modalTitle.textContent.startsWith('🏛️')) openMuseum();
  });

  // ---------- 材料（手作、料理共用） ----------
  const needHtml = (need) =>
    need
      .map((sp) => {
        const have = haveOf(basket, sp);
        return `<span class="need ${have >= sp.n ? 'ok' : ''}">${specLabel(sp, t)} ${Math.min(have, sp.n)}/${sp.n}</span>`;
      })
      .join('');

  // ---------- 🔨 手作家具 ----------
  fishingUI.extraTabs.push({
    id: 'craft',
    label: t('🔨 手作'),
    title: () => t('🔨 手作家具'),
    render: () => {
      const cards = RECIPES.filter((r) => isOpen(FURNITURE_BY_ID[r.id] ?? {})).map((r) => { // 🗓️ 12/18 還沒開的手作（例如 12/25 珍珠貝殼燈）先不列
        const f = FURNITURE_BY_ID[r.id];
        const ok = canMake(basket, r.need);
        return `<div class="craft-row"><img src="/pics/f/${r.id}.webp" alt="" loading="lazy" width="56" height="56" style="border-radius:10px;flex:none"><div class="craft-info"><b>${f?.name ?? r.id}</b><div class="needs">${needHtml(r.need)}</div></div><button type="button" class="mini-btn" data-craft="${r.id}" ${ok && net.online ? '' : 'disabled'}>${t('做一個')}</button></div>`;
      }).join('');
      return `<div class="dex-note">${t('用採集籃裡的東西做家具，做好會放進帳篷背包，回帳篷按「🛠️ 布置」擺出來。「任意」的材料會先用數量多、常見的，★★★ 稀有的不會被拿去用。')}</div>${lantern.craftHtml()}${cards}`;
    },
    bind: (body) => {
      lantern.bindCraft(body, () => fishingUI.openCreel('craft'));
      for (const b of body.querySelectorAll('[data-craft]')) {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const res = await net.request('craft', { id: b.dataset.craft });
          if (res?.ok) {
            basket = res.basket;
            setMyHome(res.home);
            audio.sfx('bell');
            const f = FURNITURE_BY_ID[b.dataset.craft];
            hud.toast(t('🔨 做好了：{icon} {name}！放進帳篷背包了', { icon: f?.icon ?? '', name: f?.name ?? '' }), 4500);
          } else hud.toast(t('材料不夠喔'));
          fishingUI.openCreel('craft');
        });
      }
    },
  });

  // ---------- 🍲 營火料理 ----------
  let dishes = {};
  let cooked = new Set();
  let eatBusy = false;
  /** 料理的效果小標籤：👟 腳步輕快 Lv2・走路變快 */
  /** ⭐ 12/20 作者：Q 彈料理時間長一半，畫面要寫對 */
  const buffMin = (d) => (d?.long ? t('15 分鐘（多一半）') : t('10 分鐘'));
  const fxTag = (id) => {
    const fx = DISH_FX[id];
    const b = fx && BUFFS[fx[0]];
    return b ? `<small class="fx-tag">${b.icon} ${t(b.zh)}${fx[1] > 1 ? ' ★★' : ' ★'}・${t(b.desc)}・${buffMin(DISH_BY_ID[id])}</small>` : '';
  };
  // ---------- 😋 吃料理的小效果（10 分鐘） ----------
  let buff = null;
  const setBuff = (b) => {
    buff = activeBuff(b) ? b : null;
    const a = activeBuff(buff);
    actions.buffSpeed = a?.k === 'speed' || a?.k === 'burnt' ? a.v : 1;
    player.character.setBurnt?.(a?.k === 'burnt'); // 😵 黑暗料理：臉焦黑、頭髮炸開、冒綠煙
    hud.setBuff?.(a ? { icon: a.icon, name: t(a.zh), desc: t(a.desc), until: a.until } : null);
  };
  setInterval(() => {
    if (buff && !activeBuff(buff)) {
      const lot = buff.d === 'lot';
      setBuff(null);
      hud.toast(lot ? t('🎋 好運籤的效果結束了') : t('飽飽的效果結束了，再吃一道吧 😋'));
    }
  }, 5000);
  /** 在料理鍋旁邊才能煮 */
  const atPot = () => roomMgr?.current.id === 'forest_main' && forest.nearPot?.(player.position);
  /** 🍖 在自家門口的烤肉爐旁邊（從烤肉爐打開料理時設定，離開營地或走開就失效） */
  let grillAt = null;
  const atGrill = () => roomMgr?.current.id === 'campground' && grillAt && Math.hypot(player.position.x - grillAt.x, player.position.z - grillAt.z) < 3;
  /** 🍳 在自己帳篷的爐子旁邊：回傳 'stove'（瓦斯爐、灶台）或 'oven'（小烤箱），不在就 null */
  const homeCookAt = () => {
    if (roomMgr?.current.id !== 'home' || !rooms.home.mine) return null;
    const p = player.position;
    let best = null;
    let bd = 1.8;
    for (const g of rooms.home.gadgets) {
      if (g.id !== 'cook') continue;
      const d = Math.hypot(g.x - p.x, g.z - p.z);
      if (d < bd) [best, bd] = [g, d];
    }
    return best ? CATALOG_BY_ID[best.item]?.cook ?? null : null;
  };
  // ---------- 🍳 自由料理鍋（11/19 作者：進階玩法；原本的食譜保留給新手）----------
  let cookView = 'menu'; // menu＝原本的食譜、pot＝自由料理鍋、book＝料理圖鑑
  let cookSel = null; // 🃏 12/15 新版食譜：選中的那張圖卡
  let cookOnly = false; // ✅ 只看可以煮的
  let cookDone = null; // 🍲 12/24 剛煮好的 { from 哪張食譜, id 煮出什麼, made, gain }：下一步直接吃／送／再煮
  const cookScroll = {}; // 每一頁滑到哪裡（重畫不會跳回最上面）
  let cookSheetOf = () => '';
  // 🏷️ 作者 11/30「料理用效果分類比較快」：我的料理、食譜都可以只看某一種效果
  let dishFx = 'all';
  const fxOk = (id) => dishFx === 'all' || (dishFx === 'none' ? !DISH_FX[id] : DISH_FX[id]?.[0] === dishFx);
  const fxChips = () =>
    `<div class="fx-filter">${[['all', t('全部')], ...['speed', 'gather', 'fish', 'idle'].map((k) => [k, `${BUFFS[k].icon} ${t(BUFFS[k].zh)}`]), ['none', t('其他')]]
      .map(([k, v]) => `<button type="button" class="mini-btn${dishFx === k ? '' : ' ghost'}" data-fxf="${k}">${v}</button>`)
      .join('')}</div>`;
  const bindFxChips = (body, tab = 'cook') => {
    for (const b of body.querySelectorAll('[data-fxf]'))
      b.addEventListener('click', () => {
        dishFx = b.dataset.fxf;
        fishingUI.openCreel(tab);
      });
  };
  let pot = null; // 伺服器給的 { fk, sea, basket, tbag, fc, crops, cnt, pc, dishes, cooked }
  let potSel = []; // 鍋子裡的材料 token
  let potSea = {}; // 加了幾份調味料
  let potCat = 'proc'; // 12/20：預設先看加工食材（空的會自動換到有東西的分類）
  /** 🐟 背包「魚」→「🍲 拿去煮」：直接打開料理鍋的魚那一類 */
  const openPotFish = () => {
    potCat = 'fish';
    fishingUI.openCreel('cook');
  };
  // 🍢 12/19 打魚漿小遊戲（作者：自己打漿；旁邊的人看得到在打魚漿；3 條魚 → 魚丸，打得好＝Q 彈魚丸 2 顆）
  const startFishPaste = async () => {
    if (!net.online) return hud.toast(t('連上伺服器才能打魚漿'));
    const r0 = await net.request('pasteStart', {});
    if (!r0?.ok) return hud.toast(r0?.reason === 'noFish' ? t('要有 3 條 ★1～★3 的魚才能打魚漿') : t('現在不能打魚漿'));
    modal.close();
    actions.perform('paste', 60); // 🍢 旁邊的人看到：一手抱白碗、一手擠魚丸（作者 21:02）
    bubbles.show('self', '🍢', { emoji: true });
    net.emoji('🍢');
    const res = await playFishPaste({ audio, pawColor: FUR_PALETTES[profile?.fur ?? 0]?.fur }); // 🐾 貓掌跟自己的毛色一樣
    actions.endPerform?.();
    if (!res) return hud.toast(t('下次再來打魚漿吧'));
    const r = await net.request('pasteDone', { q: res.q });
    if (!r?.ok) return hud.toast(r?.reason === 'tooFast' ? t('打太快了，魚漿還沒打好') : r?.reason === 'noFish' ? t('魚不夠了') : t('沒做成，再試一次吧'));
    basket = r.basket ?? basket;
    if (bagFish) bagFish = { ...bagFish, fk: r.fk ?? bagFish.fk };
    if (pot) pot = { ...pot, fk: r.fk ?? pot.fk, basket: r.basket ?? pot.basket };
    audio.sfx('bell');
    hud.toast(r.id === 'fishball_q' ? t('⭐ Q 彈魚丸 ×2 放進採集籃了！煮出來的料理效果時間長一半') : t('🍢 魚丸 ×1 放進採集籃了！可以拿去營火料理鍋煮'), 4500);
  };
  let potDone = null; // 剛煮好的結果卡
  const potHas = (tok) => {
    const [k, id] = tok.split(':');
    const n = (k === 'f' ? pot?.fk : k === 't' ? pot?.tbag : pot?.basket)?.[id] ?? 0;
    return n - potSel.filter((x) => x === tok).length;
  };
  const tokInfo = (tok) => {
    const [k, id] = tok.split(':');
    if (k === 'f') {
      const f = FISH[Number(id)];
      return { icon: f?.legend ? '🐉' : '🐟', pic: f ? `/pics/b/fish${Number(id)}.webp` : '', name: f?.name ?? '', star: f ? stars(f.rarity) : '' };
    }
    const m = k === 't' ? TRASH_BY_ID[id] : materialOf(id);
    return { icon: m?.icon ?? '❔', pic: m ? picUrl(m) : '', name: t(m?.zh ?? id), star: '' };
  };
  const tokPic = (x) => (x.pic ? `<img class="inv-pic-s" src="${x.pic}" alt="" loading="lazy">` : x.icon); // 🖼️ 料理鍋選材料也用實物圖（作者 12/24）
  const seaN = () => Object.values(potSea).reduce((a, b) => a + b, 0);
  // 🍳 12/20 作者：常用的排前面；空的分類不顯示、按鈕上寫數量；魚丸、蝦米、干貝放「🍢 加工食材」
  const POT_CATS = [
    ['proc', t('🍢 加工食材')],
    ['fish', t('🐟 魚')],
    ['veg', t('🥬 蔬菜')],
    ['mush', t('🍄 蘑菇')],
    ['fruit', t('🍓 果實')],
    ...(isOpen({ from: HEN_FROM }) ? [['egg', t('🥚 蛋')]] : []),
    ...(isOpen({ from: '2026-12-13' }) ? [['aqua', t('🦐 水中生物')]] : []),
    ['flower', t('🌼 花')],
    ['weird', t('🥾 怪東西')],
    ['sea', t('🧂 調味料')],
  ];
  const potItems = (cat = potCat) => {
    const potCat = cat;
    if (potCat === 'proc') return Object.keys(pot?.basket ?? {}).filter((id) => ['food', 'dried'].includes(materialOf(id)?.type)).map((id) => `m:${id}`);
    if (potCat === 'fish') return [...Object.keys(pot?.fk ?? {}).map((i) => `f:${i}`).sort((a, b) => FISH[a.slice(2)].rarity - FISH[b.slice(2)].rarity)]; // 🍢 12/20 魚丸移到「🍢 加工食材」
    if (potCat === 'weird')
      return [
        ...Object.keys(pot?.tbag ?? {}).map((id) => `t:${id}`),
        ...Object.keys(pot?.basket ?? {}).filter((id) => ['bug', 'stone', 'shell', 'treasure', 'trash'].includes(materialOf(id)?.type)).map((id) => `m:${id}`),
      ];
    if (potCat === 'aqua') return Object.keys(pot?.basket ?? {}).filter((id) => POT_AQ_TYPES.includes(materialOf(id)?.type) && !POT_AQ_NO.has(id)).map((id) => `m:${id}`); // 🦐 桃花水母不能吃
    return Object.keys(pot?.basket ?? {}).filter((id) => materialOf(id)?.type === potCat).map((id) => `m:${id}`);
  };
  const specText = (sp) =>
    sp === '*'
      ? t('❔ 任意一樣')
      : sp === 'F' || sp === 'f*'
      ? t('🐟 任意魚')
      : /^f\d+$/.test(sp)
        ? `🐟 ${FISH[Number(sp.slice(1))]?.name ?? ''}`
        : sp.startsWith('t:')
          ? `${TRASH_BY_ID[sp.slice(2)]?.icon ?? ''} ${t(TRASH_BY_ID[sp.slice(2)]?.zh ?? '')}`
          : sp[0] === '#'
            ? `${POT_GROUPS[sp.slice(1)].icon} ${t(POT_GROUPS[sp.slice(1)].zh)}`
          : sp[0] === '@'
            ? specLabel({ type: sp.slice(1) }, t)
            : specLabel({ id: sp }, t);
  /** 外框＋分頁（食譜、自由料理、圖鑑、我的） */
  const cookWrap = (body) => {
    cookStyle();
    const lab = (x) => x.slice(x.indexOf(' ') + 1);
    const all = DISHES.filter((d) => !dishLimited(d) && (dishOn(d) || cooked.has(d.id)));
    const mineN = ownedDishes(dishes).reduce((a, d) => a + (dishes[d.id] || 0), 0);
    return cookShell({
      n: all.filter((d) => cooked.has(d.id)).length,
      total: all.length,
      view: cookView,
      tabs: [['menu', lab(t('🍲 食譜'))], ['pot', lab(t('🍳 自由料理'))], ['book', lab(t('📖 圖鑑'))], ['mine', t('我的'), mineN]],
      body,
    });
  };
  const cookPage = (html) => cookWrap(`<div class="ck-body"><div class="ck-scroll"><div class="ck-in">${html}</div></div></div>`);
  /** 🎁 送給旁邊的人（同一個地方）：料理清單、自由料理鍋煮好的結果都用這個（作者 11/28「黑暗料理在料理那邊沒法直接送」） */
  const giftSelHtml = (id) => {
    const others = [...remotes.players.values()].filter((r) => !r.npc && !r.mc); // 熊老闆的攤車不是玩家
    if (!others.length || !(dishes?.[id] > 0)) return '';
    return `<select class="mini-sel" data-gift="${id}"><option value="">${t('🎁 送給⋯')}</option>${others.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}</select>`;
  };
  /** 這一類現在還有幾樣可以放（12/20：分類按鈕上寫數量、空的不顯示） */
  const catLeft = (cat) => potItems(cat).reduce((a, tok) => a + Math.max(0, potHas(tok)), 0);
  /** 🕘 最近用過的材料（12/20 作者：常煮同一道的人不用每次翻分類） */
  const RECENT_K = 'cc_pot_recent';
  const potRecent = () => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_K) || '[]').filter((x) => typeof x === 'string');
    } catch {
      return [];
    }
  };
  const potRecentAdd = (tok) => {
    try {
      localStorage.setItem(RECENT_K, JSON.stringify([tok, ...potRecent().filter((x) => x !== tok)].slice(0, 12)));
    } catch {}
  };
  const potCell = (tok) => {
    const x = tokInfo(tok);
    const n = potHas(tok);
    return `<button type="button" class="inv-cell ${n > 0 ? '' : 'off'}" data-potin="${tok}" ${n > 0 && potSel.length < POT_MAX ? '' : 'disabled'}><i>${tokPic(x)}</i><em>${n}</em><small>${escapeHtml(x.name)}${x.star ? `<br>${x.star}` : ''}</small></button>`;
  };
  function potHtml() {
    if (!pot) return `<div class="dex-note">${t('讀取中⋯')}</div>`;
    const here = atPot() || atGrill() || !!homeCookAt();
    if (potDone && !potDone.inBook) {
      const d = DISH_BY_ID[potDone.dish];
      const fx = d && DISH_FX[d.id];
      const b = fx && BUFFS[fx[0]];
      const tags = [
        potDone.firstKind ? t('🆕 新料理！') : potDone.first ? t('🆕 新口味！') : '',
        potDone.gain ? `+${potDone.gain} 🌰` : '',
        d?.dark ? t('💀 黑暗料理') : d?.kind === 'survival' ? t('🥾 求生料理') : d?.kind === 'hidden' || d?.kind === 'unlock' ? t('✨ 隱藏食譜') : '',
      ].filter(Boolean);
      return `<div class="pot-result ${d?.dark ? 'dark' : ''}"><div class="big">${dishIcon(d)}</div><b>${dishName(d, t)}</b>
        <div>${tags.map((x) => `<span class="tag">${x}</span>`).join('')}</div>
        ${b ? `<small>${t('吃了：')}${b.icon} ${t(b.zh)}・${t(b.desc)}・${buffMin(d)}</small>` : ''}
        ${potDone.locked ? `<small class="pot-lock">${t('🤔 好像差一點點⋯⋯這個組合要先解鎖，去料理圖鑑看看條件吧')}</small>` : ''}
        ${potDone.bookHint && DISH_BY_ID[potDone.bookHint.id] ? `<small class="pot-lock">💡 ${t('這組材料是食譜「{name}」：', { name: t(DISH_BY_ID[potDone.bookHint.id].zh) })}${({ grill: t('要在烤肉爐做'), bake: t('要用家裡的小烤箱做'), season: t('現在不是它的季節'), sea: t('要用調味料，去「料理食譜」點它來做'), pond: t('要在釣蝦場的烤蝦爐做'), home: t('家裡的爐子做不了這道'), oven: t('家裡的爐子做不了這道') })[potDone.bookHint.why] ?? t('去「料理食譜」點它來做')}</small>` : ''}
        ${potDone.seaBack ? `<small class="pot-lock">${t('🧂 這道照食譜煮，用不到的調味料沒有扣掉')}</small>` : ''}
        <div class="pot-btns"><button type="button" class="mini-btn" data-eat="${potDone.dish}">${t('😋 現在吃')}</button>${giftSelHtml(potDone.dish)}<button type="button" class="mini-btn" data-potagain>${t('🍳 再煮一鍋')}</button></div></div>`;
    }
    const slots = [0, 1, 2, 3]
      .map((i) => {
        const tok = potSel[i];
        if (!tok) return `<div class="pot-slot ps-${i}">＋</div>`;
        const x = tokInfo(tok);
        return `<button type="button" class="pot-slot f ps-${i}" data-potout="${i}"><i>${tokPic(x)}</i><small>${escapeHtml(x.name)}</small></button>`;
      })
      .join('');
    const seaChips = Object.entries(potSea)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `<button type="button" class="pot-sea" data-seaout="${k}">${SEASON_BY_ID[k].icon} ${t(SEASON_BY_ID[k].zh)} ×${n}</button>`)
      .join('');
    let list;
    // 這一類空了 → 自動換到第一個有東西的分類（空的分類不顯示）
    if (potCat !== 'sea' && !catLeft(potCat) && !potItems().some((tok) => potSel.includes(tok))) potCat = POT_CATS.find(([id]) => id !== 'sea' && catLeft(id))?.[0] ?? potCat;
    if (potCat === 'sea') {
      list = `<div class="dex-note">${t('調味料：{n} 🌰 一包，一包可以用 {u} 次；一鍋最多加 {m} 份', { n: SEASON_PRICE, u: SEASON_USES, m: SEASON_MAX })}</div>${SEASONINGS.map((s) => {
        const have = (pot.sea?.[s.id] ?? 0) - (potSea[s.id] ?? 0);
        return `<div class="craft-row"><i class="dex-emoji">${s.icon}</i><div class="craft-info"><b>${t(s.zh)}</b><small>${t('還可以用 {n} 次', { n: have })}</small></div>
          <button type="button" class="mini-btn" data-seain="${s.id}" ${have > 0 && seaN() < SEASON_MAX ? '' : 'disabled'}>${t('加一份')}</button>
          <button type="button" class="mini-btn" data-seabuy="${s.id}" ${pot.pc >= SEASON_PRICE ? '' : 'disabled'}>${t('買一包 {n}🌰', { n: SEASON_PRICE })}</button></div>`;
      }).join('')}`;
    } else {
      const items = potItems().filter((tok) => potHas(tok) > 0 || potSel.includes(tok));
      const pasteBtn = potCat === 'fish' || potCat === 'proc' ? `<button type="button" class="mini-btn fp-open" data-fpaste>${t('🍢 打魚漿（3 條魚 → 魚丸）')}</button>` : ''; // 🍢 12/19
      list = pasteBtn + (items.length
        ? `<div class="inv-grid">${items
            .map(potCell)
            .join('')}</div>`
        : `<div class="dex-note">${potCat === 'fish' ? t('保冷箱裡還沒有魚。從現在開始釣到的魚，都會放進保冷箱喔 🧊') : potCat === 'weird' ? t('還沒有怪東西。釣魚偶爾會釣到舊皮鞋、破襪子⋯⋯') : t('這一類還沒有材料')}</div>`);
    }
    const rec = potRecent().filter((tok) => potHas(tok) > 0).slice(0, 6);
    const recentHtml = rec.length ? `<div class="pot-recent"><small>${t('🕘 最近用過')}</small><div class="inv-grid">${rec.map(potCell).join('')}</div></div>` : '';
    // 🍳 12/15 新版自由料理（作者：時下手遊樣式）：中間一口大鍋、4 格材料在鍋子四角；材料盤一格一格；開煮固定在最下面
    return `<div class="pot-stage${potSel.length ? ' hot' : ''}"><div class="ps-steam">♨ ♨</div><div class="ps-pot"></div><div class="ps-fire">🔥</div>${slots}</div>
      <div class="pot-seas"><button type="button" class="pot-sea add${potCat === 'sea' ? ' on' : ''}" data-potcat="sea">${t('🧂 調味料')}</button>${seaChips || `<small>${t('（還沒加調味料）')}</small>`}</div>
      ${recentHtml}<div class="pot-cats">${POT_CATS.filter(([id]) => id !== 'sea' && (catLeft(id) > 0 || (id === potCat && potItems().some((tok) => potSel.includes(tok)))))
        .map(([id, label]) => `<button type="button" class="${potCat === id ? 'on' : ''}" data-potcat="${id}">${label}<em class="pc-n">${catLeft(id)}</em></button>`)
        .join('') || `<small>${t('（採集籃、保冷箱都還沒有材料）')}</small>`}</div>
      ${list}
      <div class="pot-bar"><small>${here ? t('放 1～4 樣材料，煮出什麼試試看！用了會扣掉') : t('到中央營火的料理鍋、自家門口的烤肉爐，或帳篷裡的爐子旁邊才能煮')}</small>
      ${!here && net.online ? `<button type="button" class="cs-go go pot-go" data-ckgo="pot">${t('👉 帶我去料理鍋')}</button>` : `<button type="button" class="cs-go pot-go" data-potgo ${potSel.length && here && net.online ? '' : 'disabled'}>${t('🔥 開煮！')}</button>`}</div>`;
  }
  // 🍳 作者 11/25：料理圖鑑裡煮過的料理 ① 顯示吃了的效果（口味版本變強也寫） ② 「🍳 再煮一次」自動挑材料
  const fxVal = (k, lv) => {
    const v = BUFFS[k]?.v?.[lv - 1];
    if (k === 'speed') return t('走路 ×{v}', { v });
    if (k === 'fish') return t('稀有魚 ×{v}', { v });
    if (k === 'gather') return t('採集多拿一個的機會 {p}%', { p: Math.round(v * 100) });
    if (k === 'idle') return t('每 {m} 分鐘撿一次松果（平常 5 分鐘）', { m: v });
    return t(BUFFS[k]?.desc ?? '');
  };
  const bookFx = (r) => {
    const [k, lv] = r.fx;
    const b = BUFFS[k];
    if (!b) return '';
    const hasF = r.need.includes('F') || !!r.fishT;
    const up = k !== 'burnt' && lv < 2;
    return `<small class="fx-tag">${t('吃了：')}${b.icon} ${t(b.zh)}・${fxVal(k, lv)}・${buffMin(r)}${up ? `<br>${hasF ? t('🧂 加調味料、或用 ★4 以上的魚：{v}', { v: fxVal(k, 2) }) : t('🧂 加調味料：{v}', { v: fxVal(k, 2) })}` : ''}</small>`;
  };
  const potCount = (tok) => {
    const [k, id] = tok.split(':');
    return (k === 'f' ? pot?.fk : k === 't' ? pot?.tbag : pot?.basket)?.[id] ?? 0;
  };
  const FOOD_TYPES = ['veg', 'fruit', 'mush', 'flower', 'egg'];
  /** 這一格可以放哪些材料（有的才算，數量多的排前面） */
  const againCands = (sp) => {
    let toks;
    if (sp === 'F' || sp === 'f*') toks = Object.keys(pot?.fk ?? {}).map((i) => `f:${i}`);
    else if (/^f\d+$/.test(sp)) toks = [`f:${sp.slice(1)}`];
    else if (sp.startsWith('t:')) toks = [sp, `m:${sp.slice(2)}`]; // 🐛 12/22 垃圾袋、採集籃（留著做手作）都算
    else if (sp[0] === '#') toks = POT_GROUPS[sp.slice(1)].ids.map((id) => `m:${id}`); // 🐼 12/29
    else if (sp[0] === '@') toks = Object.keys(pot?.basket ?? {}).filter((id) => materialOf(id)?.type === sp.slice(1)).map((id) => `m:${id}`);
    else if (sp === '*') toks = Object.keys(pot?.basket ?? {}).filter((id) => FOOD_TYPES.includes(materialOf(id)?.type)).map((id) => `m:${id}`);
    else toks = [`m:${sp}`];
    return toks.filter((tk) => potCount(tk) > 0).sort((a, b) => potCount(b) - potCount(a));
  };
  /** 自動挑材料：指定的先挑，再挑「任意一類」，最後「任意魚／任意一樣」挑數量最多的；挑完確認真的會煮出這道（不會變成別的隱藏料理） */
  const againPick = (r) => {
    const rank = (sp) => (sp === '*' ? 3 : sp === 'F' || sp === 'f*' ? 2 : sp[0] === '@' || sp[0] === '#' ? 1 : 0);
    const order = r.need.map((sp, i) => [sp, i]).sort((a, b) => rank(a[0]) - rank(b[0]));
    const used = {};
    const out = new Array(r.need.length);
    const miss = [];
    let tries = 0;
    const go = (j) => {
      if (++tries > 600) return false;
      if (j === order.length) {
        const pr = potResult(out, {}, pot);
        return pr?.recipe?.id === r.id && !bookOver(out, pr).length; // 12/22 不要挑到會變成別道食譜的組合
      }
      const [sp, i] = order[j];
      let any = false;
      for (const tk of againCands(sp).slice(0, 6)) {
        if ((used[tk] ?? 0) >= potCount(tk)) continue;
        any = true;
        used[tk] = (used[tk] ?? 0) + 1;
        out[i] = tk;
        if (go(j + 1)) return true;
        used[tk]--;
      }
      if (!any && !miss.includes(sp)) miss.push(sp);
      return false;
    };
    if (go(0)) return { items: out.slice() };
    // 缺什麼：一格一格照順序拿，拿不到的那幾格就是缺的
    const left = {};
    const lack = [];
    for (const [sp] of order) {
      const tk = againCands(sp).find((x) => (left[x] ?? 0) < (r.distinct ? 1 : potCount(x)));
      if (tk) left[tk] = (left[tk] ?? 0) + 1;
      else lack.push(sp);
    }
    return { miss: lack.length ? lack : miss };
  };
  /** 口味 id → 要加的調味料（大雜燴：挑三種還有的） */
  const seaOfFlavor = (fl) => {
    if (!fl) return {};
    if (fl === 'mix') {
      const ks = SEASONINGS.map((x) => x.id).filter((k) => (pot?.sea?.[k] ?? 0) > 0).slice(0, 3);
      return ks.length === 3 ? Object.fromEntries(ks.map((k) => [k, 1])) : null;
    }
    const [kind, ...rest] = fl.split('_');
    if (kind === 's') return { [rest.join('_')]: 1 };
    if (kind === 'x') return { [rest.join('_')]: 3 };
    if (kind === 'p') {
      // p_a_b：調味料 id 本身沒有底線（sugar、salt、soy、honey、chilipow）
      const [a, b] = rest;
      return { [a]: 1, [b]: 1 };
    }
    return {};
  };
  const canAgain = (r) => !r.basic && r.kind !== 'survival';
  /** 🍲 作者 11/27：一次煮好幾份——選單（1～最多能做的份數，最多 10） */
  const qtySel = (attr, max, cur = 1) => (max > 1 ? `<select class="mini-sel cook-n" ${attr}>${Array.from({ length: Math.min(max, 10) }, (_, i) => `<option value="${i + 1}" ${i + 1 === cur ? 'selected' : ''}>×${i + 1}</option>`).join('')}</select>` : '');
  /** 同一組材料（再煮一次挑好的）、調味料夠煮幾份 */
  const potTimes = (items, sea = {}) => {
    const want = {};
    for (const x of items) want[x] = (want[x] ?? 0) + 1;
    let n = Infinity;
    for (const [tok, k] of Object.entries(want)) n = Math.min(n, Math.floor(potCount(tok) / k));
    for (const [k, c] of Object.entries(sea)) n = Math.min(n, Math.floor((pot?.sea?.[k] ?? 0) / c));
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  };
  /** 一般食譜：採集籃的材料夠煮幾份 */
  const menuTimes = (need) => {
    const bk = { ...basket };
    let n = 0;
    while (n < 10 && takeMaterials(bk, need)) n++;
    return n;
  };
  /** 🧂 12/18 要用調味料的料理（鹽烤竹蟶）：還沒拿過鍋子資料就先拿一次 */
  const seaHave = (d) => {
    if (!d?.sea) return true;
    if (!pot && net.online && Date.now() - potAt > 5000) loadPot();
    return seaOk(d, pot?.sea);
  };
  async function potCookNow(items, sea, n = 1) {
    const res = await net.request('potCook', { items, sea, n, grill: atGrill() ? grillAt.hid : undefined });
    if (res?.ok) {
      pot = res;
      dishes = res.dishes;
      cooked = new Set(res.cooked);
      basket = res.basket;
      potSel = [];
      potSea = {};
      potDone = res;
      audio.sfx('bell');
      return true;
    }
    hud.toast(res?.reason === 'notHere' ? t('到營火旁的料理鍋才能煮') : res?.reason === 'later' ? t('11/20 才開放喔') : res?.reason === 'sea' ? t('調味料不夠喔，先買一包') : t('材料不夠喔'));
    return false;
  }
  function bookHtml() {
    if (!pot) return `<div class="dex-note">${t('讀取中⋯')}</div>`;
    const ck = new Set((pot.cooked ?? []).filter((k) => k.startsWith('p.')));
    const here = atPot() || atGrill() || !!homeCookAt();
    const made = (rid) => [...ck].filter((k) => k === `p.${rid}` || k.startsWith(`p.${rid}.`) || k.startsWith(`p.${rid}~`));
    const flavorsMade = new Set([...ck].map((k) => k.split('~')[1]).filter((f) => FLAVORS[f]));
    const rows = (list) =>
      list
        .map((r) => {
          const m = made(r.id);
          const fishN = new Set(m.map((k) => k.split('~')[0].split('.')[2]).filter(Boolean)).size;
          const flN = new Set(m.map((k) => k.split('~')[1]).filter((f) => FLAVORS[f])).size;
          const name = r.need.includes('F') || r.fishT ? t(r.zh, { fish: t('魚') }) : t(r.zh);
          if (m.length) {
            let again = '';
            if (canAgain(r)) {
              const pk = againPick(r);
              const fls = [...new Set(m.map((k) => k.split('~')[1]).filter((f) => FLAVORS[f]))];
              again = `<div class="again-row">${pk.items ? qtySel(`data-againn="${r.id}"`, potTimes(pk.items)) : ''}${fls.length ? `<select class="mini-sel" data-againfl="${r.id}"><option value="">${t('原味')}</option>${fls.map((f) => `<option value="${f}">${t(FLAVORS[f])}</option>`).join('')}</select>` : ''}<button type="button" class="mini-btn" data-again="${r.id}" ${pk.items && here && net.online ? '' : 'disabled'}>${t('🍳 再煮一次')}</button></div>${pk.items ? '' : `<small class="again-miss">${t('還缺：')}${pk.miss.map(specText).join('、') || t('材料')}</small>`}`;
            }
            return `<div class="craft-row"><i class="dex-emoji">${dishIcon(r)}</i><div class="craft-info"><b>${name}</b><small>${[fishN ? t('做過 {n} 種魚', { n: fishN }) : '', t('口味 {n}／{all}', { n: flN, all: FLAVOR_TOTAL })].filter(Boolean).join('・')}</small>${bookFx(r)}${r.basic ? '' : `<div class="needs">${r.need.map((sp) => `<span class="need ok">${specText(sp)}</span>`).join('')}</div>`}${again}</div></div>`;
          }
          if (r.kind === 'unlock') {
            const have = unlockHave(pot, r.unlock);
            const open = have >= r.unlock.n;
            return `<div class="craft-row lock"><i class="dex-emoji">${open ? dishIcon(r) : '🔒'}</i><div class="craft-info"><b>${open ? `${name} ${t('（已解鎖！）')}` : t('？？？（解鎖型隱藏食譜）')}</b><small>${unlockLabel(r.unlock, t)}（${Math.min(have, r.unlock.n)}/${r.unlock.n}）</small>${open ? `<div class="needs">${r.need.map((sp) => `<span class="need">${specText(sp)}</span>`).join('')}</div>` : ''}</div></div>`;
          }
          if (r.kind === 'hidden') return `<div class="craft-row lock"><i class="dex-emoji">❓</i><div class="craft-info"><b>${t('？？？（隱藏食譜）')}</b><small>${t('提示：')}${t(r.hint)}</small></div></div>`;
          if (r.kind === 'survival') return `<div class="craft-row lock"><i class="dex-emoji">❓</i><div class="craft-info"><b>？？？</b><small>${t('用怪東西煮煮看⋯⋯')}</small></div></div>`;
          return `<div class="craft-row lock"><i class="dex-emoji">❔</i><div class="craft-info"><b>${t('？？？（還沒煮過）')}</b>${r.basic ? `<small>${t('隨便放幾樣正常的食材就會煮出來')}</small>` : `<div class="needs">${r.need.map((sp) => `<span class="need">${specText(sp)}</span>`).join('')}</div>`}</div></div>`;
        })
        .join('');
    const OPEN = POT_RECIPES.filter((r) => isOpen(r) && !r.alias); // 🗓️ 還沒開的食譜不列
    const normal = OPEN.filter((r) => !r.kind);
    const secret = OPEN.filter((r) => r.kind === 'hidden' || r.kind === 'unlock');
    const surv = OPEN.filter((r) => r.kind === 'survival');
    const doneOf = (list) => list.filter((r) => made(r.id).length).length;
    // 🏷️ 作者 11/30「自由料理圖鑑也能用效果分類」：跟我的料理、食譜同一排按鈕（還沒解開的隱藏食譜只有「全部」才列）
    const fxPass = (r) => dishFx === 'all' || ((made(r.id).length || !r.kind) && (dishFx === 'none' ? !r.fx : r.fx?.[0] === dishFx));
    const noFx = `<div class="dex-note">${t('沒有這種效果的料理')}</div>`;
    const darkDone = DARK.filter((d) => ck.has(`p.d_${d.id}`)).length;
    // 作者 11/27：在圖鑑按「再煮一次」煮好後留在圖鑑，結果放在最上面
    const doneBar = potDone?.inBook
      ? (() => {
          const d = DISH_BY_ID[potDone.dish];
          return `<div class="pot-donebar"><span class="big">${dishIcon(d)}</span><div><b>${t('煮好了：{name}', { name: dishName(d, t) })}${potDone.made > 1 ? ` ×${potDone.made}` : ''}</b>${potDone.gain ? `<small>+${potDone.gain} 🌰</small>` : ''}</div><button type="button" class="mini-btn" data-eat="${potDone.dish}">${t('😋 現在吃')}</button>${giftSelHtml(potDone.dish)}</div>`;
        })()
      : '';
    return `${doneBar}<div class="dex-note pot-progress">${t('收集進度：一般 {a}/{A}・隱藏 {b}/{B}・口味 {c}/{C}・黑暗 {d}/{D}・求生 {e}/{E}', { a: doneOf(normal), A: normal.length, b: doneOf(secret), B: secret.length, c: flavorsMade.size, C: FLAVOR_TOTAL, d: darkDone, D: DARK.length, e: doneOf(surv), E: surv.length })}</div>
      ${fxChips()}
      <div class="dex-note">${t('🍳 一般料理（第一次做出來 +3 🌰）')}</div>${rows(normal.filter(fxPass)) || noFx}
      <div class="dex-note">${t('✨ 隱藏食譜（第一次做出來 +10 🌰）')}</div>${rows(secret.filter(fxPass)) || noFx}
      ${dishFx === 'all' ? `<div class="dex-note">${t('🥾 求生料理')}</div>${rows(surv)}` : ''}
      <div class="dex-note">${t('🧂 做過的口味')}</div><div class="needs">${Object.entries(FLAVORS).map(([k, v]) => `<span class="need ${flavorsMade.has(k) ? 'ok' : ''}">${flavorsMade.has(k) ? t(v) : '？？？'}</span>`).join('')}</div>
      <div class="dex-note">${t('💀 黑暗料理（吃了臉會焦黑 😵）')}・${t('煮失敗 {n}/{m} 次 → 😵 灰頭土臉造型', { n: Math.min(pot.cnt?.dark ?? 0, SOOTY_AT), m: SOOTY_AT })}</div><div class="inv-grid">${DARK.map((d) => `<div class="inv-cell ${ck.has(`p.d_${d.id}`) ? '' : 'off'}"><i>${ck.has(`p.d_${d.id}`) ? dishIcon({ id: `p.d_${d.id}`, icon: d.icon }) : '❔'}</i><small>${ck.has(`p.d_${d.id}`) ? t(d.zh) : '？？？'}</small></div>`).join('')}</div>`;
  }
  let potAt = 0; // 上次跟伺服器拿料理鍋資料的時間
  async function loadPot() {
    potAt = Date.now();
    const res = await net.request('potInfo');
    if (res?.ok) {
      pot = res;
      dishes = res.dishes;
      cooked = new Set(res.cooked);
      basket = res.basket;
    }
    if (fishingUI._tab === 'cook' && fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('cook');
  }
  function bindPot(body) {
    const re = () => fishingUI.openCreel('cook');
    for (const b of body.querySelectorAll('[data-potcat]')) b.addEventListener('click', () => ((potCat = b.dataset.potcat), re()));
    body.querySelector('[data-fpaste]')?.addEventListener('click', () => startFishPaste());
    for (const b of body.querySelectorAll('[data-potin]')) b.addEventListener('click', () => (potSel.length < POT_MAX && (potSel.push(b.dataset.potin), potRecentAdd(b.dataset.potin)), audio.sfx('tap'), re()));
    for (const b of body.querySelectorAll('[data-potout]')) b.addEventListener('click', () => (potSel.splice(Number(b.dataset.potout), 1), re()));
    for (const b of body.querySelectorAll('[data-seain]')) b.addEventListener('click', () => ((potSea[b.dataset.seain] = (potSea[b.dataset.seain] ?? 0) + 1), audio.sfx('tap'), re()));
    for (const b of body.querySelectorAll('[data-seaout]'))
      b.addEventListener('click', () => {
        const k = b.dataset.seaout;
        potSea[k]--;
        if (potSea[k] <= 0) delete potSea[k];
        re();
      });
    for (const b of body.querySelectorAll('[data-seabuy]'))
      b.addEventListener('click', async () => {
        b.disabled = true;
        const res = await net.request('buySeason', { id: b.dataset.seabuy });
        if (res?.ok) {
          pot = { ...pot, ...res };
          hud.toast(t('🧂 買了一包{name}（可以用 {n} 次）', { name: t(SEASON_BY_ID[b.dataset.seabuy].zh), n: SEASON_USES }));
        } else hud.toast(res?.reason === 'full' ? t('調味料已經放滿了') : t('松果不夠喔'));
        re();
      });
    body.querySelector('[data-potagain]')?.addEventListener('click', () => ((potDone = null), re()));
    body.querySelector('[data-ckgo]')?.addEventListener('click', (e) => cookGo(e.currentTarget.dataset.ckgo));
    body.querySelector('[data-potgo]')?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      await potCookNow(potSel, potSea);
      re();
    });
    // 🍳 料理圖鑑「再煮一次」：自動挑材料（口味版本照選的加調味料），煮好跳到結果卡
    for (const b of body.querySelectorAll('[data-again]'))
      b.addEventListener('click', async () => {
        const r = POT_RECIPES.find((x) => x.id === b.dataset.again);
        const pk = r && againPick(r);
        if (!pk?.items) return hud.toast(t('材料不夠喔'));
        const fl = body.querySelector(`[data-againfl="${r.id}"]`)?.value ?? '';
        const sea = seaOfFlavor(fl);
        if (!sea || Object.entries(sea).some(([k, n]) => (pot?.sea?.[k] ?? 0) < n)) return hud.toast(t('調味料不夠喔，先到「🍳 自由料理鍋」→「🧂 調味料」買一包'));
        b.disabled = true;
        const n = Number(body.querySelector(`[data-againn="${r.id}"]`)?.value) || 1;
        if (await potCookNow(pk.items, sea, n)) {
          potDone = { ...potDone, inBook: true }; // 留在「自由料理圖鑑」，結果顯示在最上面
          const d = DISH_BY_ID[potDone.dish];
          hud.toast(t('🍳 煮好了：{name}', { name: dishName(d, t) }) + (potDone.made > 1 ? ` ×${potDone.made}` : ''), 3500);
        }
        re();
      });
  }
  fishingUI.extraTabs.push({
    id: 'cook',
    label: t('🍲 料理'),
    solo: true, // 🍳 12/20 作者：料理視窗上面不放其他圖鑑
    title: () => t('🍲 營火料理 {n}／{total}', { n: DISHES.filter((d) => !dishLimited(d) && cooked.has(d.id)).length, total: DISHES.filter((d) => !dishLimited(d) && (dishOn(d) || cooked.has(d.id))).length }), // 🥒 12/18 還沒開的新料理不算進總數
    render: () => {
      // 🍡 作者 11/27「烤焦棉花糖數量一直卡住（4/10）」：上次停在自由料理／圖鑑，下次打開料理時直接顯示舊資料（只有切分頁才重拿）
      //   → 打開時超過 5 秒沒更新就跟伺服器重拿一次（拿到會自己重畫）
      if (cookView !== 'menu' && cookView !== 'mine' && net.online && Date.now() - potAt > 5000) loadPot();
      if (cookView === 'pot') return cookPage(potHtml());
      if (cookView === 'book') return cookPage(bookHtml());
      if (cookView === 'mine') {
        const own = ownedDishes(dishes);
        const rows = own.map((d) => `<div class="craft-row"><i class="dex-emoji">${dishIcon(d)}</i><div class="craft-info"><b>${dishName(d, t)} ×${dishes[d.id]}</b>${fxTag(d.id)}</div>
            <button type="button" class="mini-btn" data-eat="${d.id}">${t('😋 吃')}</button>${giftSelHtml(d.id)}</div>`);
        return cookWrap(`<div class="ck-body"><div class="ck-scroll">${rows.length ? `<div class="ck-mine">${rows.join('')}</div>` : `<div class="ck-empty"><i>🍽️</i>${t('身上還沒有料理，去煮一道吧')}</div>`}</div></div>`);
      }
      const grill = atGrill();
      const homeAt = homeCookAt();
      const here = atPot() || grill || !!homeAt;
      if (homeAt === 'oven') tipOnce('bake', t('🥧 小烤箱可以烤甜點！莓果派、紅蘿蔔蛋糕、星砂布丁、金色漿果塔、薑餅人有出爐小遊戲：變成金黃色的時候按「出爐」，就是效果更久的「⭐ 金黃版」')); // 12/20 第一次用小烤箱
      // 📖 食譜圖卡（12/15 作者：改成時下手遊樣式）：能煮的排前面、沒煮過的是剪影；點一張，下面滑出詳細＋煮
      const can = (d) => !d.enn && !d.pond && canMake(basket, d.need) && seaHave(d) && spaEggOk(d, dishes) && (homeAt ? homeCanCook(d, homeAt) : !d.grill && !d.bake || grill && !d.bake) && dishOn(d); // 🏮 祭典小吃煮不出來
      const list = DISHES.filter((d) => (dishOn(d) || cooked.has(d.id)) && fxOk(d.id) && (!cookOnly || can(d)));
      const rank = (d) => (can(d) ? 0 : cooked.has(d.id) ? 1 : 2);
      list.sort((a, b) => rank(a) - rank(b));
      if (!list.some((d) => d.id === cookSel)) cookSel = list[0]?.id ?? null;
      const nOk = DISHES.filter((d) => (dishOn(d) || cooked.has(d.id)) && can(d)).length;
      const cards = list
        .map((d) => {
          const known = cooked.has(d.id);
          const fx = DISH_FX[d.id];
          return `<button type="button" class="dish-card${can(d) ? ' ok' : ''}${known ? '' : ' lock'}${d.id === cookSel ? ' sel' : ''}" data-pick="${d.id}">${can(d) ? `<span class="dc-badge">${t('可煮')}</span>` : ''}${dishes[d.id] ? `<span class="dc-have">×${dishes[d.id]}</span>` : ''}<span class="ck-plate"><i class="dc-ic">${known ? dishIcon(d) : d.icon}</i></span><b class="dc-nm">${known ? dishName(d, t) : '？？？'}</b><span class="dc-fx">${fx ? `${BUFFS[fx[0]]?.icon ?? ''}${fx[1] > 1 ? '★★' : '★'}` : ''}</span></button>`;
        })
        .join('');
      // 🙅 12/20 作者：不能只寫「材料還不夠」，要寫清楚真正的原因（月份限定、要烤肉爐、缺哪樣、缺調味料⋯）
      const cookWhy = (d, grill, homeAt, here) => {
        if (d.spa) return t('♨️ 在溫泉谷把蛋放進竹籃泡 5 分鐘');
        if (d.lan) return t('🏮 元宵猜燈謎猜對 3 題送的');
        if (d.enn) return t('🎫 緣日小吃：到緣日看板用祭典券換');
        // 🗓️ 12/21 作者：只寫「還沒開放」玩家不知道要等多久 → 有開放日就寫日期
        if (!dishOn(d)) return d.month ? t('🗓️ {m} 月限定，目前不能煮', { m: d.month }) : d.from ? t('🗓️ {d} 開放', { d: d.from.slice(5).replace('-', '/').replace(/^0/, '').replace('/0', '/') }) : t('🗓️ 還沒開放');
        if (homeAt === 'oven' && !homeCanCook(d, 'oven')) return t('🥧 小烤箱做不了這道，用瓦斯爐或灶台');
        if (d.grill && !grill) return t('🍖 這道要在帳篷營地的烤肉爐煮（自己家、別人家門口都可以）');
        if (d.bake && homeAt !== 'oven') return t('🥧 這道要用自己帳篷裡的小烤箱烤');
        if (d.pond) return t('🎣 這道要在釣蝦場的烤蝦爐烤');
        const miss = d.need.filter((sp) => haveOf(basket, sp) < sp.n).map((sp) => `${specLabel(sp, t)} ×${sp.n - haveOf(basket, sp)}`);
        if (miss.length) return t('還缺：{x}', { x: miss.join('、') });
        const sm = Object.entries(d.sea ?? {}).filter(([k, c]) => (pot?.sea?.[k] ?? 0) < c).map(([k]) => `${SEASON_BY_ID[k]?.icon ?? ''} ${t(SEASON_BY_ID[k]?.zh ?? k)}`);
        if (!spaEggOk(d, dishes)) return t('還缺：{x}', { x: t('溫泉蛋（在溫泉谷的竹籃泡 5 分鐘）') });
        if (sm.length) return t('還缺調味料：{x}（到「🍳 自由料理」→「🧂 調味料」買）', { x: sm.join('、') });
        if (!here) return t('📍 到營火料理鍋、門口烤肉爐或帳篷裡的爐子旁邊才能煮');
        if (!net.online) return t('連線中斷，重新連上後再煮');
        return '';
      };
      cookSheetOf = (id) => {
        const d = DISH_BY_ID[id];
        if (!d) return '';
        const known = cooked.has(d.id);
        const ok = can(d) && here;
        const max = ok && !d.big ? Math.min(menuTimes(d.need), d.spaEgg ? Math.floor(spaEggN(dishes) / d.spaEgg) : 99, ...Object.entries(d.sea ?? {}).map(([k, c]) => Math.floor((pot?.sea?.[k] ?? 0) / c))) : 1;
        const tag = d.spa ? `<small class="grill-tag">${t('♨️ 在溫泉谷把蛋放進竹籃泡 5 分鐘')}</small>` : d.lan ? `<small class="grill-tag">${t('🏮 元宵猜燈謎猜對 3 題送的')}</small>` : d.enn ? `<small class="grill-tag">${t('🏮 緣日限定：在緣日看板用 🎫 祭典券換')}</small>` : d.grill ? `<small class="grill-tag">${t('🍖 門口烤肉爐限定')}</small>` : d.bake ? `<small class="grill-tag">${t('🥧 帳篷小烤箱限定')}</small>` : homeAt === 'oven' && !homeCanCook(d, 'oven') ? `<small class="grill-tag">${t('🥧 烤箱做不了，用瓦斯爐或灶台')}</small>` : d.month ? `<small class="grill-tag">${t('🗓️ {m} 月限定', { m: d.month })}</small>` : '';
        const needs = d.need
          .map((sp) => {
            const have = haveOf(basket, sp);
            const lab = specLabel(sp, t);
            const sp1 = lab.indexOf(' ');
            return `<span class="cs-need ${have >= sp.n ? 'ok' : 'no'}"><b>${lab.slice(0, sp1)}</b><em>${lab.slice(sp1 + 1)}</em> <i>${have}／${sp.n}</i></span>`;
          })
          .concat(Object.entries(d.sea ?? {}).map(([k, c]) => `<span class="cs-need ${(pot?.sea?.[k] ?? 0) >= c ? 'ok' : 'no'}"><b>${SEASON_BY_ID[k]?.icon ?? ''}</b><em>${t(SEASON_BY_ID[k]?.zh ?? k)}</em> <i>${pot?.sea?.[k] ?? 0}／${c}</i></span>`))
          .concat(d.spaEgg ? [`<span class="cs-need ${spaEggOk(d, dishes) ? 'ok' : 'no'}"><b>♨️🥚</b><em>${t('溫泉蛋')}</em> <i>${spaEggN(dishes)}／${d.spaEgg}</i></span>`] : [])
          .join('');
        const why = cookWhy(d, grill, homeAt, here);
        // 🥧 12/20 作者：營火鍋那邊提示「在家裡用小烤箱烤會不一樣」
        const ovenTip = OVEN_GAME.has(d.id) ? `<small class="grill-tag oven-tip">${homeAt === 'oven' ? t('🥧 用小烤箱烤：有出爐小遊戲，金黃剛好＝⭐ 金黃版（效果時間長一半）') : t('🥧 在家裡的小烤箱烤，有機會烤出「⭐ 金黃版」（效果時間長一半）')}</small>` : '';
        // 👉 大按鈕＝下一步：能煮就煮；不能煮就帶去該去的地方（ui/CookPanel.js nextStep）
        const step = ok && net.online ? null : nextStep(d, {
          on: dishOn(d), here, grill, atHome: homeAt, homeNo: homeAt && !homeCanCook(d, homeAt), onsen: onsenOn(),
          miss: d.need.find((sp) => haveOf(basket, sp) < sp.n) ?? null,
          sea: !seaHave(d), egg: !spaEggOk(d, dishes),
        });
        const done = cookDone?.from === d.id ? cookDone : null;
        const out = done ? DISH_BY_ID[done.id] ?? d : d;
        const row = `<div class="cs-row"><i class="cs-big"><span>${done || known ? dishIcon(out) : '❔'}</span></i><div><b class="cs-nm">${done ? t('煮好了：{name}', { name: dishName(out, t) }) + (done.made > 1 ? ` ×${done.made}` : '') : known ? dishName(d, t) : t('？？？（還沒煮過）')}</b>${done ? '' : tag + ovenTip}${done || known ? fxTag(out.id) : `<small class="fx-tag">${t('第一次煮出來送松果')}</small>`}${dishes[out.id] ? `<small class="cs-sub">${t('背包裡 {n} 份', { n: dishes[out.id] })}</small>` : ''}</div></div>`;
        if (done && dishes[out.id] > 0) return `${row}<div class="cs-end" style="margin-top:12px"><div class="ck-done"${giftSelHtml(out.id) ? '' : ' style="grid-template-columns:1fr 1fr"'}><button type="button" class="cs-go" data-eat="${out.id}">${t('😋 吃')}</button>${giftSelHtml(out.id)}<button type="button" class="cs-go again" data-ckagain>${t('🔁 再煮')}</button></div></div>`;
        return `${row}
          <div class="cs-needs">${needs}</div>
          <div class="cs-end">${step && step.to !== 'pot' && why ? `<p class="cs-why">${why}</p>` : ''}<div class="cs-act">${max > 1 ? `<div class="cs-step"><button type="button" data-step="-1">－</button><span>1</span><button type="button" data-step="1">＋</button></div>` : ''}<input type="hidden" data-cookn="${d.id}" value="1" data-max="${max}">${step ? `<button type="button" class="cs-go go" data-ckgo="${step.to}">${step.txt}</button>` : `<button type="button" class="cs-go" data-cook="${d.id}" ${ok && net.online ? '' : 'disabled'}>${ok && net.online ? t('🔥 煮！') : why}</button>`}</div></div>`;
      };
      const fk = cookOnly ? 'can' : dishFx;
      const rail = [['all', '📖', t('全部')], ['can', '✅', t('可以煮'), nOk], ['speed', '👟', t('走路快')], ['gather', '🧺', t('採集')], ['fish', '🎣', t('釣魚')], ['idle', '🌰', t('撿松果')]];
      const note = homeAt === 'oven' ? t('🥧 在小烤箱旁邊：可以烤甜點、烤地瓜、烤玉米') : grill ? t('🍖 在自家門口的烤肉爐旁邊，可以開始煮了！（烤肉爐限定的料理也能做）') : '';
      return cookWrap(`<div class="ck-body ck-menu"><div class="ck-rail">${rail.map(([id, ic, lb, k]) => `<button type="button" class="${fk === id ? 'on' : ''}" data-ckf="${id}"><i>${ic}</i><span>${lb}</span>${k ? `<em>${k}</em>` : ''}</button>`).join('')}</div>
        <div class="ck-scroll">${note ? `<div class="dex-note">${note}</div>` : ''}${cards ? `<div class="dish-grid">${cards}</div>` : `<div class="ck-empty"><i>🥣</i>${cookOnly ? t('現在的材料還煮不出東西，按「全部」看看缺什麼') : t('沒有這種料理')}</div>`}</div>
        <div class="ck-det"><div class="cook-sheet">${cookSel ? cookSheetOf(cookSel) : ''}</div></div></div>`);
    },
    bind: (body) => {
      const sc = body.querySelector('.ck-scroll');
      if (sc) {
        sc.scrollTop = cookScroll[cookView] ?? 0;
        const v = cookView;
        sc.addEventListener('scroll', () => (cookScroll[v] = sc.scrollTop), { passive: true });
      }
      for (const b of body.querySelectorAll('[data-cookview]'))
        b.addEventListener('click', () => {
          cookView = b.dataset.cookview;
          cookDone = null;
          potDone = null; // 換分頁就不再顯示剛煮好的結果
          if (cookView !== 'menu' && cookView !== 'mine') loadPot();
          fishingUI.openCreel('cook');
        });
      if (cookView !== 'menu') {
        if (cookView === 'book') bindFxChips(body, 'cook');
        bindPot(body);
        bindEat(body);
        bindGift(body); // 🎁 自由料理鍋煮好的也能直接送（11/28）
        return;
      }
      for (const b of body.querySelectorAll('[data-ckf]'))
        b.addEventListener('click', () => {
          cookOnly = b.dataset.ckf === 'can';
          dishFx = cookOnly ? 'all' : b.dataset.ckf;
          cookScroll.menu = 0;
          cookSel = null;
          cookDone = null;
          audio.sfx('tap');
          fishingUI.openCreel('cook');
        });
      // 🃏 點圖卡：只換下面的詳細面板（不整個重畫，捲動位置不會跑掉）
      const sheet = body.querySelector('.cook-sheet');
      const bindSheet = () => {
        const inp = sheet.querySelector('[data-cookn]');
        for (const sb of sheet.querySelectorAll('[data-step]'))
          sb.addEventListener('click', () => {
            const v = Math.max(1, Math.min(Number(inp.dataset.max) || 1, Number(inp.value) + Number(sb.dataset.step)));
            inp.value = v;
            sheet.querySelector('.cs-step span').textContent = v;
            const go = sheet.querySelector('.cs-go');
            if (!go.disabled) go.textContent = v > 1 ? `${t('🔥 煮！')} ×${v}` : t('🔥 煮！');
          });
        bindCookBtns(sheet);
        bindEat(sheet);
        bindGift(sheet);
        sheet.querySelector('[data-ckagain]')?.addEventListener('click', () => ((cookDone = null), fishingUI.openCreel('cook')));
        sheet.querySelector('[data-ckgo]')?.addEventListener('click', (e) => cookGo(e.currentTarget.dataset.ckgo));
      };
      for (const c of body.querySelectorAll('[data-pick]'))
        c.addEventListener('click', () => {
          cookSel = c.dataset.pick;
          cookDone = null;
          for (const x of body.querySelectorAll('[data-pick]')) x.classList.toggle('sel', x === c);
          sheet.innerHTML = cookSheetOf(cookSel);
          bindSheet();
          audio.sfx('tap');
        });
      if (sheet) bindSheet();
    },
  });
  /** 👉 料理的「下一步」：關掉視窗，帶去該去的地方 */
  function cookGo(to) {
    if (to === 'season') {
      cookView = 'pot';
      potCat = 'sea';
      loadPot();
      return fishingUI.openCreel('cook');
    }
    fishingUI.el.modal.classList.remove('show');
    audio.sfx('tap');
    if (to !== 'pot') return roomMgr.current.id === to ? hud.toast(t('就在這附近，找找看 👀')) : hud.onGo(to);
    autoWalk = { kind: 'pot', best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
    if (roomMgr.current.id !== 'forest_main') {
      autoWalk.hop = true;
      roomMgr.switchTo('forest_main', switchOnServer);
    }
    input.markActive();
  }
  function bindCookBtns(body) {
      for (const b of body.querySelectorAll('[data-cook]')) {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const at = homeCookAt();
          const n = Number(body.querySelector(`[data-cookn="${b.dataset.cook}"]`)?.value) || 1; // 🍲 一次煮幾份
          // 🥧 12/20 小烤箱：甜點有出爐小遊戲（一次烤好幾份也只玩一次，結果全部一樣）
          let bake;
          if (at === 'oven' && OVEN_GAME.has(b.dataset.cook)) {
            const d0 = DISH_BY_ID[b.dataset.cook];
            const r0 = await net.request('bakeStart', {});
            if (!r0?.ok) {
              fishingUI.openCreel('cook'); // 按鈕要能再按一次
              return hud.toast(t('現在不能烤'));
            }
            bubbles.show('self', '🥧', { emoji: true });
            net.emoji('🥧');
            const q = await playBake({ audio, icon: d0.icon, name: dishName(d0, t) });
            if (q === null) return fishingUI.openCreel('cook');
            if (q !== 'skip') bake = q;
          }
          const res = await net.request('cook', at ? { id: b.dataset.cook, at, n, bake } : { id: b.dataset.cook, n, grill: atGrill() ? grillAt.hid : undefined });
          if (res?.ok) {
            basket = res.basket;
            dishes = res.dishes;
            cooked = new Set(res.cooked);
            if (pot && res.sea) pot.sea = res.sea; // 🧂 用掉的鹽
            const d = DISH_BY_ID[res.out ?? b.dataset.cook] ?? DISH_BY_ID[b.dataset.cook];
            cookDone = { from: b.dataset.cook, id: res.out ?? b.dataset.cook, made: res.made ?? 1, gain: res.gain };
            audio.sfx('bell');
            const times = res.made > 1 ? ` ×${res.made}` : '';
            if (res.bake === 'gold') setTimeout(() => hud.toast(t('⭐ 烤得剛好！金黃版吃了效果時間長一半'), 4000), 1500);
            else if (res.bake === 'burnt') setTimeout(() => hud.toast(t('💀 烤焦了，變成黑暗料理⋯⋯下次早一點出爐'), 4000), 1500);
            hud.toast((res.first ? t('🍲 第一次煮出「{icon} {name}」！+{n} 🌰', { icon: d.icon, name: dishName(d, t), n: res.gain }) : t('🍲 煮好了：{icon} {name}', { icon: d.icon, name: dishName(d, t) })) + times, 4500);
            if (res.shared) setTimeout(() => hud.toast(t('🥢 大菜分給附近的 {n} 個人一起吃了', { n: res.shared }), 4000), 1200);
          } else hud.toast(res?.reason === 'notHere' ? t('到營火旁的料理鍋才能煮') : res?.reason === 'oven' ? t('🥧 烤箱做不了，用瓦斯爐或灶台') : res?.reason === 'grill' ? t('這道要用自家門口的烤肉爐做') : res?.reason === 'bake' ? t('🥧 這道要用自己帳篷裡的小烤箱烤') : res?.reason === 'season' ? t('🗓️ 現在還不是這道料理的月份') : res?.reason === 'sea' ? t('調味料不夠喔，先到「🍳 自由料理鍋」→「🧂 調味料」買一包') : t('材料不夠喔'));
          fishingUI.openCreel('cook');
        });
      }
  }
  /** 🎁 料理視窗裡的「送給⋯」（每一頁都可以送） */
  function bindGift(body) {
      for (const sel of body.querySelectorAll('[data-gift]')) {
        // 🔎 12/6：選單是打開料理視窗那時候的名單，開著放一陣子對方可能已經走了 → 每次點開選單都重新抓旁邊的人
        sel.addEventListener('pointerdown', () => {
          const keep = sel.value;
          const others = [...remotes.players.values()].filter((r) => !r.npc && !r.mc);
          sel.innerHTML = `<option value="">${t('🎁 送給⋯')}</option>${others.map((r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`).join('')}`;
          if (others.some((r) => r.id === keep)) sel.value = keep;
        });
        sel.addEventListener('change', async () => {
          if (!sel.value) return;
          const name = remotes.get(sel.value)?.name ?? '';
          const res = await net.request('giftDish', { id: sel.dataset.gift, to: sel.value });
          if (res?.ok) {
            dishes = res.dishes;
            const d = DISH_BY_ID[sel.dataset.gift];
            hud.toast(t('🎁 把{icon} {dish}送給 {name} 了', { icon: d.icon, dish: dishName(d, t), name }), 4000);
          } else {
            if (res?.dishes) dishes = res.dishes; // 跟伺服器對一下自己還有幾道
            hud.toast(
              res?.reason === 'none'
                ? t('這道料理已經送完了（背包裡沒有了）')
                : res?.reason === 'noWallet'
                  ? t('{name} 還沒辦法收禮物（可能剛進來，等一下再送）', { name })
                  : !res
                    ? t('連線不太穩，等一下再送一次')
                    : t('{name} 不在這裡了（要在同一個地方才能送；對方剛重新連線的話，關掉再打開這個視窗）', { name }),
              5000,
            );
          }
          fishingUI.openCreel('cook');
        });
      }
  }
  actions.onCook = () => {
    cookDone = null;
    if (cookView === 'mine') cookView = 'menu'; // 走到鍋子旁＝要煮東西
    fishingUI.openCreel('cook');
  };

  // ---------- 🌟 森林傳說（11/19）：伺服器說「出現了」→ 在背景經過；看到 3 秒算遇見 ----------
  const legendShow = new LegendShow(scene, camera);
  legendShow.boatAt = () => (actions.boat ? rooms.lake_dock.boats.center(actions.boat.id) : null); // ⛵ 雲鯨從船旁邊游過
  let legendLg = null; // { id: 看過幾次 }
  net.on('legend', (d) => {
    if (!LEGEND_BY_ID[d.id] || roomMgr.busy) return;
    legendShow.start(d, roomMgr.current.id, player.position.clone());
    hud.toast(t('✨ 好像有什麼很大的東西經過了⋯⋯'), 4000);
    audio.sfx('ding');
    setTimeout(async () => {
      if (!legendShow.active) return;
      const r = await net.request('legendSeen', { id: d.id });
      if (!r?.ok) return;
      legendLg = r.lg;
      const L = LEGEND_BY_ID[d.id];
      const msg = r.first
        ? t('🌟 你遇見了傳說中的{icon} {name}！+{n} 🌰（📖 圖鑑 → 🌟 傳說）', { icon: L.icon, name: t(L.zh), n: r.gain })
        : t('🌟 {icon} {name} 經過了⋯⋯（看過 {n} 次）', { icon: L.icon, name: t(L.zh), n: r.lg[d.id] });
      hud.toast(msg, 6000);
      // 作者 11/23：掛機的人回來也要知道 → 記進聊天紀錄；在別的分頁時，分頁標題換成「🌟 守護神出現了！」
      social.addLog('', msg, { system: true, big: true });
      if (document.hidden) {
        const old = document.title;
        document.title = t('🌟 守護神出現了！');
        const back = () => {
          if (document.hidden) return;
          document.title = old;
          document.removeEventListener('visibilitychange', back);
        };
        document.addEventListener('visibilitychange', back);
      }
    }, 3000);
  });
  const LEGEND_HINT = { tortoise: '迷霧森林・晚上 7～12 點', whale: '湖畔碼頭・晚上 7～12 點', sleigh: '聖誕期間的晚上・抬頭看天空' };
  if (isOpen({ from: '2026-11-19' })) fishingUI.extraTabs.push({
    id: 'legend',
    label: t('🌟 傳說'),
    title: () => t('🌟 森林傳說 {n}／{total}', { n: LEGENDS.filter((L) => legendLg?.[L.id]).length, total: LEGENDS.length }),
    render: () => {
      if (!legendLg) {
        net.request('legendInfo').then((r) => {
          legendLg = r?.lg ?? {};
          if (fishingUI._tab === 'legend' && fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('legend');
        });
        return `<div class="dex-note">${t('讀取中⋯')}</div>`;
      }
      return `<div class="dex-note">${t('很少很少才會出現的大大守護神。同一區的人會一起看到，第一次遇見 +20 🌰')}</div>${LEGENDS.map((L) => {
        const n = legendLg[L.id] ?? 0;
        return `<div class="craft-row ${n ? '' : 'lock'}"><i class="dex-emoji">${n ? L.icon : '❔'}</i><div class="craft-info"><b>${n ? t(L.zh) : '？？？'}</b><small>${t('出沒：')}${t(LEGEND_HINT[L.id])}${n ? `・${t('看過 {n} 次', { n })}` : ''}</small></div></div>`;
      }).join('')}`;
    },
  });
  /** 😋 吃料理（圖鑑的料理頁、🎒 背包共用） */
  function bindEat(body) {
    for (const b of body.querySelectorAll('[data-eat]')) {
      b.addEventListener('click', async () => {
        // 按下去馬上有反應：按鈕變暗、關掉視窗，讓大家看到你在吃
        if (eatBusy) return;
        eatBusy = true;
        for (const x of body.querySelectorAll('[data-eat]')) x.disabled = true;
        const res = await net.request('eat', { id: b.dataset.eat });
        setTimeout(() => (eatBusy = false), 1600); // 伺服器 1.5 秒冷卻
        if (res?.ok) {
          dishes = res.dishes;
          fishingUI.el.modal.classList.remove('show');
          audio.sfx('tap');
          setBuff(res.buff);
          const bf = activeBuff(res.buff);
          const d = DISH_BY_ID[b.dataset.eat];
          actions.eatDish(d?.color ?? 0xe8a050); // 🍲 捧著小碗吃的動作（大家看得到）
          hud.toast(bf ? t('😋 {icon} {name}：{bicon} {buff} 10 分鐘', { icon: d?.icon ?? '', name: dishName(d, t), bicon: bf.icon, buff: t(bf.zh) }) : t('😋 好吃！{icon} {name}', { icon: d?.icon ?? '', name: dishName(d, t) }), 5000);
        } else {
          for (const x of body.querySelectorAll('[data-eat]')) x.disabled = false;
          if (res?.reason === 'tooFast') hud.toast(t('慢慢吃，一口一口來 😋'));
        }
      });
    }
  }
  let bagFish = null; // 🐟 背包「魚」分頁：伺服器給的保冷箱 { fk, rel }
  /** 🎒 背包（11/07 作者：吃料理不用再進圖鑑或造型）：🍱 料理、🧺 採集籃、👒 造型 */
  // 🎒 12/19 背包改版第 2 批（作者 13:38 確認示意圖）：衣櫃、稱號、漂流瓶也在同一個背包框裡打開，上面的分頁列一直都在
  // 12/22 外文分類名稱太長會被切掉 → 分頁列用短的（中文不變）
  const BAG_SHORT = {
    en: { dish: 'Food', furn: 'Decor', look: 'Outfits' },
    ja: { look: '服' },
    ru: { dish: 'Еда', basket: 'Сбор', look: 'Наряды', bait: 'Наживка' },
  };
  const bagTabsOf = () => [
    ['dish', '🍱', t('料理')],
    ['basket', '🧺', t('採集')],
    ['fish', '🐟', t('魚')],
    ['furn', '🪑', t('家具')],
    ['look', '👕', t('衣櫃')],
    ['bait', '🪱', t('魚餌')], // 🪱 12/22 作者：背包看得到魚餌（夜光餌滿了不知道）
    ...(open1211() ? [['title', '🏅', t('稱號')]] : []), // 🏅 12/7 稱號櫃（12/11 開）
    ...(tmOpen() ? [['tmap', '🗺️', t('藏寶圖'), tmap?.dot()]] : []), // 🗺️ 1/25
    ...(parrotOpen() ? [['parrot', '🦜', t('鸚鵡')]] : []), // 🦜 3/15
  ].map(([id, icon, label, ...x]) => [id, icon, BAG_SHORT[lang]?.[id] ?? label, ...x]);
  const bagTabBar = (tab) => `<div class="bag2-tabs" role="tablist">${bagTabsOf().map(([id, icon, label, dot]) => `<button type="button" role="tab" aria-selected="${id === tab}" data-bag="${id}" class="${id === tab ? 'on' : ''}"><i>${icon}</i><span>${label}</span>${dot ? '<b class="bag2-dot"></b>' : ''}</button>`).join('')}</div>`;
  /** 稱號、漂流瓶：外面包一層背包框（分頁列＋內容） */
  const bagFrame = (tab) => ({
    wrap: (inner) => `<div class="bag2 bag2-${tab}">${bagTabBar(tab)}<div class="bag2-list">${inner}</div></div>`,
    bind: (body) => body.querySelectorAll('.bag2-tabs [data-bag]').forEach((b) => b.addEventListener('click', () => bagGo(b.dataset.bag))),
  });
  /** 點背包上面的分頁：衣櫃、稱號、漂流瓶也留在背包框裡 */
  const bagGo = (id) => {
    if (wardrobe && id !== 'look') exitWardrobe();
    if (id === 'look') return modal.close(), openWardrobe();
    if (id === 'title') return titlePanel.open(bagFrame('title'));
    if (id === 'parrot') return parrots.open();
    if (id === 'tmap') return tmap.open();
    if (id === 'bait') return openBaitBag();
    return openBag(id);
  };
  /**
   * 🪱 12/22 背包「魚餌」分頁（作者：「我背包怎樣看魚餌？我夜光滿了」）
   *   列出魚飼料、夜光餌、深水餌、活餌（蟲）、蝦粉團、魚肥：有幾包／上限，滿了紅字提醒（再拿到的會拿不到）
   */
  async function openBaitBag() {
    const f = bagFrame('bait');
    const [li, pi] = await Promise.all([net.request('lureInfo', {}), net.request('potInfo', {})]);
    if (li?.lures) lureBag = li.lures;
    const c = pi?.craft ?? {};
    const bugN = haveOf(basket ?? {}, BUG_BAIT.need[0]);
    const row = (icon, name, n, max, hint) => {
      const full = max && n >= max;
      return `<div class="bait-row${full ? ' full' : ''}"><i>${icon}</i><span><b>${name}</b><small>${hint}</small>${full ? `<small class="bait-full">${t('⚠️ 滿了，再拿到的會拿不到，先用掉或送朋友')}</small>` : ''}</span><em>${max ? `${n}／${max}` : `×${n}`}</em></div>`;
    };
    const rows = [
      row('🐟', t('魚飼料'), c.bait ?? 0, 20, t('撒下去魚會聚過來')),
      ...Object.values(LURES).map((L) => row(L.icon, t(L.zh), lureBag[L.id] ?? 0, LURE_BAG_MAX, t(L.hint))),
      row(BUG_BAIT.icon, t(BUG_BAIT.zh), Math.floor(bugN / 3), 0, t('採集籃的蟲，3 隻掛一次（現在 {n} 隻）', { n: bugN })),
      row('🦐', t('蝦粉團'), c.dough ?? 0, DOUGH_MAX, t('釣蝦場用的餌（次數）')),
      row('🌱', t('魚肥'), c.fert ?? 0, FERT_MAX, t('菜園施肥用')),
    ].join('');
    modal.open(t('🎒 背包'), f.wrap(`<p class="hint">${t('釣魚時按「🪱 魚餌」掛上；滿了可以從「🎁 送禮 → 🎣 釣具和調味料」送給朋友')}</p>${rows}`), f.bind);
  }
  // 💡 12/19 拿魚來做的亮燈小教學（作者：不算大更新，第一次點開背包的魚有引導）：
  //   新手小任務做完、保冷箱有 10 條以上能用的魚 → 🎒 背包按鈕亮燈＋泡泡 → 背包裡「🐟 魚」分頁亮 → 魚分頁「🔄 拿魚來做」亮一次就結束
  const FC_TIP = 'cc_tip_fishcraft';
  const fcTipDone = () => {
    try {
      return localStorage.getItem(FC_TIP) === '1';
    } catch {
      return true;
    }
  };
  let fcTipOn = false;
  let fcTipAsked = false;
  const fcTipOff = () => {
    fcTipOn = false;
    try {
      localStorage.setItem(FC_TIP, '1');
    } catch {
      /* 存不了就算了 */
    }
    const b = document.getElementById('bag-btn');
    b?.classList.remove('tut-glow');
    b?.querySelector('.fc-bubble')?.remove();
  };
  setInterval(async () => {
    if (fcTipOn || fcTipAsked || fcTipDone() || !ritual || ritual.kidMode || !net.online) return;
    fcTipAsked = true; // 一次開遊戲只問一次
    const r = await net.request('potInfo', {});
    if (!r?.ok || craftableFish(r.fk ?? {}, FISH).reduce((a, x) => a + x[1], 0) < 10) return;
    const b = document.getElementById('bag-btn');
    if (!b) return;
    fcTipOn = true;
    b.classList.add('tut-glow', 'fc-tip-host');
    b.insertAdjacentHTML('beforeend', `<span class="fc-bubble">${t('🐟 魚太多？點背包，可以拿魚來做東西')}</span>`);
  }, 15000);
  const fcTipBag = (body, tab) => {
    if (!fcTipOn) return;
    document.getElementById('bag-btn')?.classList.remove('tut-glow');
    document.getElementById('bag-btn')?.querySelector('.fc-bubble')?.remove();
    if (tab !== 'fish') return body.querySelector('[data-bag="fish"]')?.classList.add('tut-glow');
    const box = body.querySelector('.fcraft');
    if (!box) return;
    box.classList.add('tut-glow');
    box.insertAdjacentHTML('afterbegin', `<div class="fc-tipline">${t('💡 魚可以做成蝦粉團、魚飼料、魚肥，或玩「🍢 打魚漿」做魚丸！放生也會讓小精靈長大')}</div>`);
    setTimeout(() => box.classList.remove('tut-glow'), 6000);
    fcTipOff();
  };
  // 💡 12/19 放生水母的亮燈引導（作者 21:32「可」）：晚上帶水母進湖畔 → 🎒 背包亮＋泡泡 →「🧺 採集」分頁亮 →「🌊 放生 1 隻」亮；看到放生按鈕就算看過
  const JF_GLOW = 'cc_glow_jfree';
  let jfGlowOn = false;
  const jfGlowStart = () => {
    try {
      if (localStorage.getItem(JF_GLOW)) return;
    } catch {
      return;
    }
    const b = document.getElementById('bag-btn');
    if (!b || jfGlowOn) return;
    jfGlowOn = true;
    b.classList.add('tut-glow', 'fc-tip-host');
    b.querySelector('.fc-bubble')?.remove();
    b.insertAdjacentHTML('beforeend', `<span class="fc-bubble jf-bubble">${t('🪼 點背包，可以把水母放生到湖裡')}</span>`);
  };
  const jfGlowBag = (body, tab) => {
    if (!jfGlowOn) return;
    const b = document.getElementById('bag-btn');
    b?.classList.remove('tut-glow');
    b?.querySelector('.jf-bubble')?.remove();
    if (tab !== 'basket') return body.querySelector('[data-bag="basket"]')?.classList.add('tut-glow');
    const go = body.querySelector('[data-jfree]');
    if (!go) return;
    go.classList.add('tut-glow');
    jfGlowOn = false;
    try {
      localStorage.setItem(JF_GLOW, '1');
    } catch {
      /* 存不了就算了 */
    }
  };
  function openBag(tab = 'dish') {
    if (!net.online) return hud.toast(t('連上伺服器才能打開背包'));
    // 🎒 12/18 作者「背包雜亂、要像時下遊戲；手機、網頁、平板都要」：一排小圖示分頁（圖示＋兩三個字）、格子變乾淨、說明固定在下面、高度固定
    const tabs = bagTabsOf();
    // 11/09 作者：背包改成一般遊戲那種「格子＋縮圖」：大圖示、右下角數量、下面小字名稱；點一格看說明（料理可以吃）
    //   rar＝稀有度：2 格子底下一條綠色、3 以上紫色（一眼看得出哪些比較珍貴；採集★★★、魚★4／★5、大份料理）
    const cell = (icon, name, n, key, rar = 0) => `<button type="button" class="inv-cell${rar >= 3 ? ' r3' : rar >= 2 ? ' r2' : ''}" data-inv="${key}" title="${name}" aria-label="${name} ×${n}"><i>${icon}</i><em>${n}</em><small>${name}</small></button>`;
    // 🖼️ 12/24 22:12 作者「點東西，右邊不能有實體可以看嗎」：格子和說明都放實物圖（拍好的商品圖，不用另外算 3D）；沒有圖的照舊用小圖示
    const bagPic = (key) => (tab === 'furn' ? `/pics/f/${key}.webp` : tab === 'fish' && /^f\d+$/.test(key) ? `/pics/b/fish${key.slice(1)}.webp` : tab === 'basket' ? picUrl(materialOf(key)) : tab === 'dish' ? dishPicUrl(key) : '');
    const picCell = (key, icon) => `<img class="inv-pic-s" src="${bagPic(key)}" alt="" loading="lazy" data-ic="${icon}">`;
    let html = '';
    const info = {}; // 點格子後下面顯示的說明
    if (tab === 'dish') {
      const mine = ownedDishes(dishes);
      for (const d of mine) info[d.id] = `<b>${d.icon} ${dishName(d, t)} ×${dishes[d.id]}</b>${fxTag(d.id)}<button type="button" class="mini-btn" data-eat="${d.id}">${t('😋 吃')}</button>${giftInfo('dish', d.id) ? `<button type="button" class="mini-btn" data-giftfr="dish|${d.id}">${t('🎁 送朋友')}</button>` : ''}<button type="button" class="mini-btn bin-btn" data-bin="dish|${d.id}|${dishes[d.id]}">${t('🗑️ 丟掉')}</button>`;
      const darkN = mine.filter((d) => d.dark).reduce((a, d) => a + dishes[d.id], 0);
      if (darkN) html += `<div class="bin-dark"><span>${t('😵 黑暗料理 {n} 份', { n: darkN })}</span><button type="button" class="mini-btn bin-btn" data-bin="dark||${darkN}">${t('🗑️ 丟掉')}</button></div><div class="bin-ask" data-binfor="dark" hidden></div>`;
      const shown = mine.filter((d) => fxOk(d.id)); // 🏷️ 作者 11/30：依效果分類
      if (mine.length) html += fxChips();
      html += shown.length
        ? `<div class="inv-grid">${shown.map((d) => cell(dishIcon(d), dishName(d, t), dishes[d.id], d.id, d.big ? 3 : 0)).join('')}</div>`
        : mine.length
          ? `<div class="dex-note">${t('沒有這種效果的料理')}</div>`
          : `<div class="dex-note">${t('還沒有料理。到營火旁的「🍲 營火料理」鍋子煮一道吧！')}</div>`;
    } else if (tab === 'basket') {
      const groups = [
        ...GATHER_TYPES.map((ty) => [`${ty.icon} ${t(ty.zh)}`, GATHER_ITEMS.filter((x) => x.type === ty.id && basket[x.id] > 0)]),
        [t('🥕 蔬菜'), CROPS.filter((c) => basket[c.id] > 0)],
        [t('♻️ 回收材料'), TRASH.filter((x) => basket[x.id] > 0)],
        [t('🥚 蛋'), EGGS.filter((x) => basket[x.id] > 0)],
        [t('🎋 瓜棚'), GARDEN_EXTRAS.filter((x) => basket[x.id] > 0)], // 🥒 12/18 紅色苦瓜籽、菜瓜布、竹子
        [t('🍢 加工食材'), [...FISH_FOODS, ...DRIED].filter((x) => basket[x.id] > 0)], // 🍢 12/19 魚丸、🧺 蝦米、干貝
      ].filter(([, list]) => list.length);
      for (const [, list] of groups)
        for (const x of list) {
          const gc = basketCat(x.id);
          info[x.id] = `<b>${smallIcon(x)} ${t(x.zh)} ×${basket[x.id]}</b>${x.hint ? `<small class="fx-tag">${t(x.hint)}</small>` : ''}${x.type === 'bug' && lampOpen() ? `<button type="button" class="mini-btn" data-bugon="${x.id}">${t('🦋 停在身上 {n} 分鐘', { n: BUG_ON_MIN })}</button>${bugBook?.sh[x.id] ? `<button type="button" class="mini-btn" data-bugon="${x.id}|1">${t('✨ 異色的停在身上')}</button>` : ''}` : ''}${gc && giftInfo(gc, x.id) ? `<button type="button" class="mini-btn" data-giftfr="${gc}|${x.id}">${t('🎁 送朋友')}</button>` : ''}<button type="button" class="mini-btn bin-btn" data-bin="bk|${x.id}|${basket[x.id]}">${t('🗑️ 丟掉')}</button>`;
        }
      html = groups.length
        ? groups.map(([title, list]) => `<div class="dex-note"${title === t('🥚 蛋') ? ' data-bkegg' : ''}>${title}</div><div class="inv-grid">${list.map((x) => cell(smallIcon(x), t(x.zh), basket[x.id], x.id, (x.rarity ?? 0) >= 3 ? 3 : 0)).join('')}</div>`).join('')
        : `<div class="dex-note">${t('採集籃是空的。去迷霧森林、湖邊採採看吧 🍄')}</div>`;
      html += `<div class="dex-note">${t('採集籃的東西可以煮料理（「🍲 營火料理」鍋子）、做家具（「📖 圖鑑 → 🔨 手作」）')}</div>`;
      // 🦀 12/19 海鮮的去處：蜆仔、溪蝦做蝦粉團；晚上在湖畔放生水母
      const sdN = sdoughable(basket, materialOf).reduce((a, x) => a + x[1], 0);
      const jellyN = Object.keys(basket).filter((id) => basket[id] > 0 && materialOf(id)?.type === 'jelly').reduce((a, id) => a + basket[id], 0);
      if (sdN) tipOnce('sdough', t('💡 蜆仔、溪蝦可以做蝦粉團，釣蝦場不用再花松果買餌'));
      if (jellyN) tipOnce('jelly', t('💡 3 隻水母可以手作「🪼 水母夜光燈」（圖鑑 → 🔨 手作）；晚上到湖畔還能放生'));
      if (sdN || jellyN)
        html =
          `<div class="fcraft sea-row">${sdN ? `<div class="sea-line"><span>${t('🐚 蜆仔、溪蝦可以做蝦粉團（1 隻 → 釣蝦場 5 次）')}</span><button type="button" class="mini-btn" data-sdough>${t('做 1 包')}</button></div>` : ''}${
            jellyN ? `<div class="sea-line"><span>${t('🪼 晚上到湖畔放生水母，湖面會多一顆光點，大家都看得到')}</span><button type="button" class="mini-btn" data-jfree ${roomMgr.current?.id === 'lake_dock' && nightWaterOn() ? '' : 'disabled'}>${t('🌊 放生 1 隻')}</button></div>` : ''
          }</div>` + html;
    } else if (tab === 'fish') {
      // 🐟 作者 12/2「身上魚太多沒地方消」：背包看得到保冷箱的魚，可以拿去煮、或放生（每放生 30 條送 1 包夜光餌）
      const fk = bagFish?.fk ?? {};
      const rel = bagFish?.rel ?? { tot: 0, g: 0 };
      const list = Object.entries(fk)
        .filter(([i, n]) => n > 0 && FISH[i])
        .map(([i, n]) => ({ i, n, f: FISH[i] }))
        .sort((a, b) => b.n - a.n || a.f.rarity - b.f.rarity);
      const star = (r) => '★'.repeat(Math.max(1, r));
      for (const x of list)
        info[`f${x.i}`] = `<b>🐟 ${t(x.f.name)} ×${x.n}</b><small class="fx-tag">${star(x.f.rarity)}・${t('每種最多放 {n} 條', { n: 99 })}</small><button type="button" class="mini-btn" data-cookfish="1">${t('🍲 拿去煮')}</button><button type="button" class="mini-btn bin-btn rel-btn" data-bin="fk|${x.i}|${x.n}">${t('🌊 放生')}</button><button type="button" class="mini-btn bin-btn" data-bin="fkbin|${x.i}|${x.n}">${t('🗑️ 丟掉')}</button>`; // 🗑️ 12/18 作者：放生的夜光餌每天有上限，魚也要能直接丟
      const left = RELEASE_PER - (rel.tot % RELEASE_PER);
      const relLine = rel.g >= RELEASE_DAY_MAX ? t('🌊 已經放生 {n} 條・今天的夜光餌拿滿了（{m} 包），明天再來', { n: rel.tot, m: RELEASE_DAY_MAX }) : t('🌊 已經放生 {n} 條・再放生 {k} 條送 1 包 🌙 夜光餌（今天還能拿 {m} 包）', { n: rel.tot, k: left, m: RELEASE_DAY_MAX - rel.g });
      // 作者 12/2：12/4 前拿到用不了，先寫清楚；🌊 12/19 放生每 10 條小精靈 +1（一天最多 5）
      const relNote = `${open1204() ? '' : `<small class="rel-note">${t('🌙 夜光餌 12/4 起可以用（先存著不會不見）')}</small>`}<small class="rel-note">${t('🧚 放生每 10 條小精靈長大一點（今天 {x}/5）', { x: Math.min(5, rel.sx ?? 0) })}</small>`;
      const KEEP = 10;
      const extra = list.reduce((a, x) => a + Math.max(0, x.n - KEEP), 0);
      // 🔄 12/19 拿魚來做（作者：魚太多、不可能一直煮飯）：只用 ★1～★3，從最多的那種開始拿
      const craftN = craftableFish(fk, FISH).reduce((a, x) => a + x[1], 0);
      const cr = bagFish?.craft ?? {};
      const have = { dough: t('有 {n} 次', { n: cr.dough ?? 0 }), feed: t('有 {n} 包', { n: cr.bait ?? 0 }), fert: t('有 {n} 包', { n: cr.fert ?? 0 }) };
      const craftHtml = `<div class="fcraft"><b>${t('🔄 拿魚來做')}</b><small>${t('只用 ★1～★3 的魚，從最多的那種先拿（可以做的魚 {n} 條）', { n: craftN })}</small><div class="fcraft-row">${Object.entries(FISH_CRAFT)
        .filter(([, c]) => !c.bk)
        .map(([k, c]) => `<button type="button" class="fcraft-b" data-fcraft="${k}" ${craftN < c.fish ? 'disabled' : ''}><i>${c.icon}</i><b>${t(c.zh)}</b><small>${t('{n} 條魚', { n: c.fish })}・${have[k]}</small></button>`)
        .join('')}<button type="button" class="fcraft-b" data-fpaste ${craftN < 3 ? 'disabled' : ''}><i>🍢</i><b>${t('打魚漿')}</b><small>${t('{n} 條魚', { n: 3 })}・${t('小遊戲')}</small></button></div><small class="fcraft-use">${t('🦐 蝦粉團：釣蝦場用（一包 5 次）・🪱 魚飼料：釣魚時「🪱 魚餌」・🌱 魚肥：菜園點格子「施魚肥」少等 1 小時')}</small></div>`;
      html = list.length
        ? `<div class="dex-note">${t('🧊 釣到的魚都放在保冷箱，每種最多 99 條。可以拿去「🍲 營火料理」煮，或放生回湖裡。')}</div>${craftHtml}<div class="rel-line">${relLine}${relNote}${extra ? `<button type="button" class="mini-btn rel-all" data-relall="${KEEP}">${t('🌊 每種只留 {k} 條，其他 {n} 條一起放生', { k: KEEP, n: extra })}</button>` : ''}</div><div class="inv-grid">${list.map((x) => cell(picCell(`f${x.i}`, '🐟'), t(x.f.name), x.n, `f${x.i}`, (x.f.rarity ?? 0) - 2)).join('')}</div>`
        : `<div class="dex-note">${t('保冷箱裡還沒有魚。去湖邊或營火河畔釣魚吧 🎣')}</div>`;
    } else if (tab === 'furn') {
      // 🪑 作者 11/24：家具也放進背包看得到（擺在家裡的也算在數量裡）
      const items = myHome?.items ?? [];
      const own = Object.entries(myHome?.inv ?? {})
        .filter(([id, n]) => n > 0 && FURNITURE_BY_ID[id])
        .map(([id, n]) => ({ id, n, f: FURNITURE_BY_ID[id], placed: items.filter((x) => x.i === id).length }));
      // 🪑 作者 12/1：背包只顯示「還沒擺出來的」（擺在家裡的不列，最下面寫一行家裡擺了幾件）
      const placedAll = own.reduce((a, o) => a + Math.min(o.placed, o.n), 0);
      const spareOwn = own.filter((o) => o.n - o.placed > 0);
      const atHome = inHome() && homeRoom.mine;
      for (const o of own) {
        // 🎨 每個顏色各一顆「送朋友」（收在背包的才能送）
        const gifts = giftInfo('furn', o.id) ? furVariants(o.id).filter((v) => v.spare > 0 && !ALL_COLORS[v.c]?.pass) : []; // 🎫 月票配色不能送
        const giftBtns = gifts.map((v) => `<button type="button" class="mini-btn" data-giftfr="furn|${o.id}|${v.c}">${t('🎁 送朋友')}${gifts.length > 1 || v.c ? ` ${v.c ? ALL_COLORS[v.c]?.icon ?? '' : '⚪'}` : ''}</button>`).join('');
        // ♻️ 12/18 作者：回收（收在背包的才能回收；拿回原價 1 成）
        const rv = recycleValue(CATALOG_BY_ID[o.id]);
        const spareVars = furVariants(o.id).filter((v) => v.spare > 0);
        const recBtns = spareVars.map((v) => `<button type="button" class="mini-btn bin-btn" data-bin="furn|${o.id}~${v.c}|${v.spare}">${t('♻️ 回收')}${spareVars.length > 1 || v.c ? ` ${v.c ? ALL_COLORS[v.c]?.icon ?? '' : '⚪'}` : ''}</button>`).join('');
        info[o.id] = `<b>${o.f.icon} ${o.f.name} ×${Math.max(0, o.n - o.placed)}</b><small class="fx-tag">${t('還有 {n} 個可以擺', { n: Math.max(0, o.n - o.placed) })}${o.placed ? `・${t('🏠 家裡擺了 {n} 個', { n: o.placed })}` : ''}・${rv ? t('♻️ 回收一個拿回 {n} 🌰', { n: rv }) : t('♻️ 這件回收不給松果')}</small><button type="button" class="mini-btn" data-build="1">${atHome ? t('🛠️ 布置') : t('🏠 回家布置')}</button>${giftBtns}${recBtns}`;
      }
      html = !myHome?.tent
        ? `<div class="dex-note">${t('還沒有帳篷。到營火旁的「🏪 營地小舖」買一頂，就能放家具了')}</div>`
        : spareOwn.length
          ? `<div class="inv-grid">${spareOwn.map((o) => cell(picCell(o.id, o.f.icon), o.f.name, o.n - o.placed, o.id)).join('')}</div>${placedAll ? `<div class="dex-note">${t('🏠 家裡已經擺了 {n} 件（收回背包才會出現在這裡）', { n: placedAll })}</div>` : ''}`
          : own.length
            ? `<div class="dex-note">${t('家具都擺出來了 ✨ 家裡擺了 {n} 件', { n: placedAll })}</div>`
            : `<div class="dex-note">${t('還沒有家具。到「🏪 營地小舖」逛逛吧')}</div>`;
    }
    // 📌 說明區固定在背包最下面（不再浮在格子上擋住最後一排）；還沒點的時候寫一行「點一格看看」
    const foot = Object.keys(info).length ? `<div class="bag2-foot"><div class="bag2-hint">${t('👆 點一格看說明')}</div><div class="inv-info" hidden></div><div class="bin-ask" data-binfor="item" hidden></div></div>` : '';
    // 🗑️ 丟掉：選數量（－／＋、可以直接打數字、全部），丟之前寫清楚丟幾個（作者 11/20）
    const bindBin = (btns, root) => {
      for (const b of btns) {
        b.addEventListener('click', () => {
          const [kind, id, maxS] = b.dataset.bin.split('|');
          const max = Number(maxS) || 1;
          const ask = root.querySelector(`.bin-ask[data-binfor="${kind === 'dark' ? 'dark' : 'item'}"]`);
          for (const o of root.querySelectorAll('.bin-ask')) if (o !== ask) o.hidden = true;
          let n = kind === 'dark' ? max : 1;
          const rel = kind === 'fk'; // 🌊 放生
          const fishBin = kind === 'fkbin'; // 🗑️ 12/18 魚直接丟掉
          const furn = kind === 'furn'; // ♻️ 12/18 家具回收
          const rv = furn ? recycleValue(CATALOG_BY_ID[id.split('~')[0]]) : 0;
          ask.innerHTML = `<span>${rel ? t('要放生幾條？') : fishBin ? t('要丟掉幾條？') : furn ? t('要回收幾個？') : t('要丟幾個？')}</span><div class="bin-step"><button type="button" data-d="-1">－</button><input type="number" inputmode="numeric" min="1" max="${max}" value="${n}"><button type="button" data-d="1">＋</button><button type="button" class="bin-all">${t('全部 {n}', { n: max })}</button></div><div class="bin-go"><button type="button" class="mini-btn bin-yes"></button><button type="button" class="mini-btn bin-no">${t('算了')}</button></div><small>${rel ? t('放生的魚會回到湖裡，圖鑑的紀錄不會不見') : fishBin ? t('丟掉就拿不回來了，不會拿到夜光餌（放生才有）；圖鑑的紀錄不會不見') : furn ? (rv ? t('回收就拿不回來了，一個拿回 {n} 🌰（原價 1 成）', { n: rv }) : t('回收就拿不回來了；月票、任務、禮物、手作的家具不給松果')) : t('丟掉就拿不回來了，也不會拿到松果')}</small>`;
          ask.hidden = false;
          const inp = ask.querySelector('input');
          const yes = ask.querySelector('.bin-yes');
          const set = (v) => {
            n = Math.max(1, Math.min(max, Math.floor(Number(v) || 1)));
            inp.value = n;
            yes.textContent = rel ? t('🌊 放生 {n} 條', { n }) : fishBin ? t('🗑️ 丟掉 {n} 條', { n }) : furn ? (rv ? t('♻️ 回收 {n} 個（+{g} 🌰）', { n, g: rv * n }) : t('♻️ 回收 {n} 個', { n })) : t('🗑️ 丟掉 {n} 個', { n });
            yes.classList.toggle('rel-yes', rel);
          };
          set(n);
          for (const d of ask.querySelectorAll('[data-d]')) d.addEventListener('click', () => set(n + Number(d.dataset.d)));
          inp.addEventListener('input', () => inp.value !== '' && set(inp.value));
          inp.addEventListener('blur', () => set(inp.value));
          ask.querySelector('.bin-all').addEventListener('click', () => set(max));
          ask.querySelector('.bin-no').addEventListener('click', () => (ask.hidden = true));
          yes.addEventListener('click', async () => {
            yes.disabled = true;
            const r = furn ? await net.request('furnRecycle', { id: id.split('~')[0], c: Number(id.split('~')[1]) || 0, n }) : await net.request('discard', { kind, id, n });
            if (furn) {
              if (!r?.ok) return (yes.disabled = false), hud.toast(r?.reason === 'placed' ? t('擺在家裡的不能回收，先收回背包') : t('沒回收成，再試一次吧'));
              if (myHome) myHome = { ...myHome, inv: r.inv, cinv: r.cinv };
              audio.sfx('ding');
              hud.toast(r.gain ? t('♻️ 回收了 {n} 個，拿回 {g} 🌰', { n: r.n, g: r.gain }) : t('♻️ 回收了 {n} 個', { n: r.n }));
              return openBag(tab);
            }
            if (!r?.ok) return (yes.disabled = false), hud.toast(t('沒丟成，再試一次吧'));
            dishes = r.dishes ?? dishes;
            basket = r.basket ?? basket;
            if (fishBin) {
              bagFish = { ...(bagFish ?? {}), fk: r.fk ?? {} };
              hud.toast(t('🗑️ 丟掉 {n} 條了', { n: r.gone }));
            } else if (rel) {
              bagFish = { ...(bagFish ?? {}), fk: r.fk ?? {}, rel: r.rel ?? bagFish?.rel };
              audio.sfx('splash');
              hud.toast((r.lure ? t('🌊 放生了 {n} 條！湖裡的魚謝謝你，送你 {m} 包 🌙 夜光餌', { n: r.gone, m: r.lure }) : t('🌊 放生了 {n} 條，魚游回湖裡了', { n: r.gone })) + (r.spXp ? t('・🧚 小精靈長大了一點（+{n}）', { n: r.spXp }) : ''), 4500);
            } else hud.toast(t('🗑️ 丟掉 {n} 個了', { n: r.gone }));
            openBag(tab);
          });
          ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      }
    };
    modal.open(
      t('🎒 背包'),
      `<div class="bag2"><div class="bag2-tabs" role="tablist">${tabs.map(([id, icon, label, dot]) => `<button type="button" role="tab" aria-selected="${id === tab}" data-bag="${id}" class="${id === tab ? 'on' : ''}"><i>${icon}</i><span>${label}</span>${dot ? '<b class="bag2-dot"></b>' : ''}</button>`).join('')}</div><div class="bag2-list">${html}</div>${foot}</div>`,
      (body) => {
        fcTipBag(body, tab); // 💡 12/19 拿魚來做小教學
        jfGlowBag(body, tab); // 💡 12/19 放生水母亮燈引導
        for (const b of body.querySelectorAll('[data-bag]'))
          b.addEventListener('click', async () => {
            if (['look', 'title', 'bait', 'parrot', 'tmap'].includes(b.dataset.bag)) return bagGo(b.dataset.bag); // 🎒 12/19 第 2 批：留在背包框裡
            if (b.dataset.bag === 'fish') {
              const r = await net.request('potInfo', {});
              if (r?.ok) bagFish = { fk: r.fk ?? {}, rel: r.rel ?? { tot: 0, g: 0 }, craft: r.craft ?? {} };
            }
            openBag(b.dataset.bag);
          });
        for (const b of body.querySelectorAll('[data-fxf]')) b.addEventListener('click', () => ((dishFx = b.dataset.fxf), openBag('dish'))); // 🏷️ 料理依效果分類
        const picFallback = (root) => {
          for (const im of root.querySelectorAll('img[data-ic]')) im.addEventListener('error', () => im.replaceWith(Object.assign(document.createElement('i'), { textContent: im.dataset.ic || '🎁' })), { once: true });
        };
        picFallback(body);
        const box = body.querySelector('.inv-info');
        for (const c of body.querySelectorAll('[data-inv]')) {
          c.addEventListener('click', () => {
            for (const o of body.querySelectorAll('.inv-cell.on')) o.classList.remove('on');
            c.classList.add('on');
            const src = bagPic(c.dataset.inv);
            box.innerHTML = `<div class="inv-pic">${src ? `<img src="${src}" alt="" data-ic="${c.querySelector('[data-ic]')?.dataset.ic ?? ''}">` : `<i>${c.querySelector('i')?.innerHTML ?? ''}</i>`}</div>${info[c.dataset.inv] ?? ''}`;
            picFallback(box);
            box.hidden = false;
            bindEat(box);
            bindBin(box.querySelectorAll('[data-bin]'), body);
            body.querySelector('.bin-ask[data-binfor="item"]').hidden = true;
            for (const gb of box.querySelectorAll('[data-giftfr]'))
              gb.addEventListener('click', (e) => {
                const [cat, id, c] = e.currentTarget.dataset.giftfr.split('|');
                pickFriendToGift(cat, id, tab, Number(c) || 0);
              });
            // 🦋 2/22 蟲停在身上
            for (const bb of box.querySelectorAll('[data-bugon]'))
              bb.addEventListener('click', async () => {
                const [id, sh] = bb.dataset.bugon.split('|');
                bb.disabled = true;
                const r = await net.request('bugOn', { id, sh: !!sh });
                if (!r?.ok) return (bb.disabled = false), hud.toast(t('還沒連上伺服器，等一下再試'));
                basket = r.basket;
                player.character.setBugOn(r.bg);
                audio.sfx('bell');
                modal.close();
                hud.toast(t('🦋 {name}停在你頭上了！{n} 分鐘後會飛走', { name: t(GATHER_BY_ID[id].zh), n: BUG_ON_MIN }), 3500);
              });
            // 🍲 拿魚去煮：打開營火料理鍋（魚那一類）
            box.querySelector('[data-cookfish]')?.addEventListener('click', () => {
              modal.close();
              openPotFish?.();
            });
            // 🪑 家具：在自己家就直接開布置，不在家就先回家
            box.querySelector('[data-build]')?.addEventListener('click', () => {
              modal.close();
              if (inHome() && homeRoom.mine) startBuild();
              else goHome();
            });
          });
        }
        bindBin(body.querySelectorAll('.bin-dark [data-bin]'), body);
        body.querySelector('[data-fpaste]')?.addEventListener('click', () => startFishPaste()); // 🍢 打魚漿小遊戲
        // 🐚 12/19 蜆仔、溪蝦做蝦粉團
        body.querySelector('[data-sdough]')?.addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          const r = await net.request('fishCraft', { k: 'sdough', n: 1 });
          if (!r?.ok) return hud.toast(r?.reason === 'bagFull' ? t('背包裡已經很多了，先用掉一些') : t('沒做成，再試一次吧')), openBag('basket');
          basket = r.basket ?? basket;
          audio.sfx('tap');
          hud.toast(t('🐚 做了 1 包蝦粉團（釣蝦場可以用 5 次，現在有 {n} 次）', { n: r.dough }), 3500);
          openBag('basket');
        });
        // 🌊 12/19 放生水母（晚上在湖畔）
        body.querySelector('[data-jfree]')?.addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          const r = await net.request('jellyFree', {});
          if (!r?.ok) return hud.toast(r?.reason === 'day' ? t('🌙 晚上 6 點以後才能放生水母') : r?.reason === 'place' ? t('到湖畔碼頭才能放生水母') : t('沒放成，再試一次吧')), openBag('basket');
          basket = r.basket ?? basket;
          audio.sfx('splash');
          hud.toast(t('🪼 水母游回湖裡，湖面多了一顆光點（今晚有 {n} 顆）', { n: r.n }), 4000);
          openBag('basket');
        });
        // 🔄 12/19 拿魚來做：按一下做 1 份
        for (const b of body.querySelectorAll('[data-fcraft]'))
          b.addEventListener('click', async () => {
            const k = b.dataset.fcraft;
            b.disabled = true;
            const r = await net.request('fishCraft', { k, n: 1 });
            if (!r?.ok) {
              b.disabled = false;
              return hud.toast(r?.reason === 'bagFull' ? t('背包裡已經很多了，先用掉一些') : r?.reason === 'noFish' ? t('能拿來做的魚不夠（只用 ★1～★3）') : t('沒做成，再試一次吧'));
            }
            if (k === 'feed') ((baitBag = r.bait), (shopPanel.baitBag = baitBag));
            bagFish = { ...(bagFish ?? {}), fk: r.fk ?? {}, craft: { bait: r.bait, fert: r.fert, dough: r.dough } };
            audio.sfx('tap');
            const c = FISH_CRAFT[k];
            hud.toast(t('{icon} 用 {m} 條魚做了 1 份{name}！', { icon: c.icon, m: r.used, name: t(c.zh) }), 3000);
            openBag('fish');
          });
        // 🌊 一次放生：每種只留 10 條
        body.querySelector('[data-relall]')?.addEventListener('click', async (e) => {
          const b = e.currentTarget;
          if (!b.dataset.sure) {
            b.dataset.sure = '1';
            b.textContent = t('確定嗎？再按一次就放生');
            return;
          }
          b.disabled = true;
          const r = await net.request('discard', { kind: 'fkall', n: Number(b.dataset.relall) });
          if (!r?.ok) return (b.disabled = false), hud.toast(t('沒放成，再試一次吧'));
          bagFish = { ...(bagFish ?? {}), fk: r.fk ?? {}, rel: r.rel ?? bagFish?.rel };
          audio.sfx('splash');
          hud.toast((r.lure ? t('🌊 放生了 {n} 條！湖裡的魚謝謝你，送你 {m} 包 🌙 夜光餌', { n: r.gone, m: r.lure }) : t('🌊 放生了 {n} 條，魚游回湖裡了', { n: r.gone })) + (r.spXp ? t('・🧚 小精靈長大了一點（+{n}）', { n: r.spXp }) : ''), 4500);
          openBag('fish');
        });
        // 料理：一打開就先選第一格，吃東西不用多點一下
        if (tab === 'dish') body.querySelector('[data-inv]')?.click();
      },
    );
  }
  // 🎨 作者 11/29「家具送禮有顏色可以送」：家具照顏色分開算（跟伺服器 homes.js 的 available 一樣）
  /** 某件家具每個顏色各有幾個、收在背包（沒擺出來）的有幾個；c＝0 是原色 */
  const furVariants = (id) => {
    const h = myHome ?? {};
    const items = h.items ?? [];
    const out = [];
    let colored = 0;
    for (const [k, v] of Object.entries(h.cinv ?? {})) {
      const [kid, kc] = k.split('~');
      if (kid !== id || !(v > 0)) continue;
      const c = Number(kc);
      colored += v;
      out.push({ c, n: v, spare: Math.max(0, v - items.filter((x) => x.i === id && x.c === c).length) });
    }
    const plain = (h.inv?.[id] ?? 0) - colored;
    if (plain > 0) out.unshift({ c: 0, n: plain, spare: Math.max(0, plain - items.filter((x) => x.i === id && !x.c).length) });
    return out.sort((a, b) => a.c - b.c);
  };
  /** 顏色小標籤：（🌸 粉嫩）；原色不寫 */
  const colorTag = (c) => (c && ALL_COLORS[c] ? `（${ALL_COLORS[c].icon} ${t(ALL_COLORS[c].zh)}）` : '');
  /** 🎁 12/22 送禮選數量：自己身上有幾個（擺在家裡的不算） */
  const giftHave = (cat, id, c, info) =>
    cat === 'dish' ? dishes?.[id] : cat === 'furn' ? furVariants(id).find((v) => v.c === c)?.spare : cat === 'fish' || cat === 'tool' ? (info?.own?.[cat] ?? []).find((x) => String(x.id) === String(id))?.n : basket?.[id];
  const giftQty = (cat, g, have, left) => ({
    max: giftMaxN(cat, g.value, have, left),
    step: true,
    note: (n) => (cat === 'dish' ? t('🍲 料理不算進對方每天收禮的額度') : t('價值 {v} 🌰（對方今天還可以收 {l}）', { v: g.value * n, l: left ?? 0 })),
  });
  /** 🎁 背包裡點東西 →「送朋友」→ 選一位好友送 1 個（作者 11/12：背包、密頻兩邊都能送）；c＝家具的顏色 */
  async function pickFriendToGift(cat, id, backTab, c = 0) {
    if (!net.online) return hud.toast(t('連上伺服器才能送禮'));
    const g = giftInfo(cat, id);
    const r = await net.request('friendList');
    if (!r?.ok || !g) return hud.toast(t('沒有成功，再試一次'));
    const mutual = r.friends.filter((f) => f.mutual && !f.staff && (f.fr || cat === 'dish')).sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0)); // fr＝真的互相加好友；作者角色私訊過的人不是好友，只能送料理（12/22）
    // 🍲 作者 11/24：料理也能送給同一個地方的人（還不是好友也可以）
    const frSids = new Set(mutual.flatMap((f) => f.sids ?? [])); // 🐛 12/22 以前比名字：跟好友同名的人會不見 → 改比連線編號
    const near = cat === 'dish' ? [...(remotes?.players?.entries?.() ?? [])].filter(([sid, p]) => !p.npc && !p.mc && p.name && !frSids.has(sid)).map(([sid, p]) => ({ sid, name: p.name })) : [];
    const nearHtml = near.length ? `<div class="dex-note">${t('📍 在你附近的人（還不是好友也能送料理）')}</div><div class="fr-chips">${near.map((f) => `<button type="button" class="fr-chip" data-sid="${escapeHtml(f.sid)}" data-name="${escapeHtml(f.name)}"><b><i class="fr-dot on"></i>${escapeHtml(f.name)}</b></button>`).join('')}</div>` : '';
    modal.open(
      t('🎁 把 {icon} {item} 送給誰？', { icon: g.icon, item: t(g.zh) + colorTag(c) }),
      `<div class="dm-top"><button type="button" class="mini-btn ghost" id="gfp-back">‹ ${t('回到背包')}</button></div>${giftPic(cat, id) ? `<div class="gf-big">${giftIcon(cat, id, g.icon)}</div>` : ''}
      ${mutual.length ? `<div class="dex-note">${t('選一位好友（1 個價值 {v} 🌰，下一步可以選數量）', { v: g.value })}</div><div class="fr-chips">${mutual.map((f) => `<button type="button" class="fr-chip" data-to="${f.hid}" data-name="${escapeHtml(f.name)}"><b><i class="fr-dot${f.online ? ' on' : ''}"></i>${escapeHtml(f.name)}</b>${f.plot ? `<small>🏕️ ${plotName(f.plot)}</small>` : ''}</button>`).join('')}</div>` : cat === 'dish' ? '' : `<div class="dex-note">${t('還沒有好友。點下面「👫 好友」加朋友，就能互相送禮了')}</div>`}${nearHtml || (cat === 'dish' ? `<div class="dex-note">${t('📍 旁邊現在沒有別人。料理可以送給同一個地方的人，不用是好友')}</div>` : '')}`,
      (body) => {
        body.querySelector('#gfp-back').addEventListener('click', () => openBag(backTab));
        for (const b of body.querySelectorAll('[data-to], [data-sid]'))
          b.addEventListener('click', async () => {
            const name = b.dataset.name;
            const gi = await net.request('friendGiftInfo', b.dataset.sid ? { sid: b.dataset.sid } : { hid: b.dataset.to });
            if (!(await confirmBuy.ask({ icon: '🎁', img: giftPic(cat, id), name: t('送 {icon} {item} 給 {name}', { icon: g.icon, item: t(g.zh) + colorTag(c), name }), price: 0, desc: t('送出去就會從你的身上拿走喔'), title: t('🎁 要送這個嗎？'), yes: t('送出'), qty: giftQty(cat, g, giftHave(cat, id, c, gi), gi?.left) }))) return pickFriendToGift(cat, id, backTab, c);
            const sentN = confirmBuy.qty;
            const res = await net.request('giftSend', b.dataset.sid ? { sid: b.dataset.sid, cat, id, n: sentN, c } : { hid: b.dataset.to, cat, id, n: sentN, c });
            if (!res?.ok) {
              hud.toast(
                ({
                  account: t('要先建立帳號才能送禮'),
                  cap: t('{name} 今天收的禮物已經夠多了，明天再送吧 🎁', { name }),
                  sendMax: t('今天已經送很多次了，明天再送吧'),
                  notFriend: b.dataset.sid ? t('對方已經離開這裡了') : t('要互相加好友才能送禮'),
                  tooFast: t('慢慢來 🙂'),
                  noTent: t('對方還沒有帳篷，家具先不能送'),
                  placed: t('這件擺在家裡，要先收起來才能送'),
                })[res?.reason] ?? t('沒有成功，再試一次'),
                4000,
              );
              return;
            }
            basket = res.basket ?? basket;
            dishes = res.dishes ?? dishes;
            if (res.home) setMyHome(res.home);
            audio.sfx?.('bell');
            hud.toast(`${t('🎁 送給 {name} 了！', { name })} ${g.icon} ×${sentN}`, 3500);
            openBag(backTab);
          });
      },
    );
  }
  document.getElementById('bag-btn').addEventListener('click', () => openBag());
  // ---------- 📢 作者的全營地公告（作者 11/23，後台 /admin 發） ----------
  const annBox = document.createElement('div');
  annBox.className = 'announce-banner';
  annBox.hidden = true;
  document.getElementById('ui').appendChild(annBox);
  let annTimer = 0;
  let annSeen = 0;
  annBox.addEventListener('click', () => (annBox.hidden = true)); // 點一下就收起來
  net.on('announce', (m) => {
    if (!m || m.at === annSeen) return; // 晚進來補送的，同一則不重複跳
    annSeen = m.at;
    const show = (text) => {
      annBox.innerHTML = `<b>📢 ${escapeHtml(t('營地公告'))}</b><span>${escapeHtml(text)}</span>`;
      annBox.hidden = false;
      annBox.classList.remove('in');
      void annBox.offsetWidth;
      annBox.classList.add('in');
      clearTimeout(annTimer);
      annTimer = setTimeout(() => (annBox.hidden = true), ANNOUNCE_SHOW_MS);
    };
    if (m.tpl && ANNOUNCE_TPL[m.tpl]) {
      const text = t(ANNOUNCE_TPL[m.tpl]);
      social.addLog(`📢 ${t('營地公告')}`, text, { system: true });
      return show(text);
    }
    social.addLog(`📢 ${t('營地公告')}`, m.text, { system: true });
    show(m.text);
    translateChat(m.text, true).then((tr) => tr && !annBox.hidden && show(tr)); // 外國玩家：自動翻成自己的語言
  });
  // ---------- 📣 大聲公（作者 11/12：30 松果，全營地都看得到） ----------
  const shoutBox = document.createElement('div');
  shoutBox.className = 'shout-banner';
  shoutBox.hidden = true;
  document.getElementById('ui').appendChild(shoutBox);
  const shoutQ = [];
  let shoutBusy = false;
  const nextShout = () => {
    const m = shoutQ.shift();
    if (!m) return void ((shoutBusy = false), (shoutBox.hidden = true));
    shoutBusy = true;
    shoutBox.innerHTML = `<span>📣</span><b>${escapeHtml(m.name)}</b><em>${escapeHtml(m.text)}</em>${m.tr ? `<i class="shout-tr">🌐 ${escapeHtml(m.tr)}</i>` : ''}`;
    shoutBox.dataset.at = String(m.at);
    shoutBox.hidden = false;
    shoutBox.classList.remove('in');
    void shoutBox.offsetWidth;
    shoutBox.classList.add('in');
    setTimeout(nextShout, 8000);
  };
  net.on('shout', (m) => {
    const line = social.addLog(`📣 ${m.name}`, m.text, { seen: true }); // 上方橫幅已經顯示，不算沒看過
    shoutQ.push(m);
    if (!shoutBusy) nextShout();
    // 🌐 作者 11/28：大聲公也翻（跟聊天的 🌐 開關一起）；橫幅還在顯示這則就在下面加一行翻譯
    const tryTr = (again) =>
      translateChatEx(m.text, again).then((r) => {
        if (r?.out) {
          social.addTranslation(line, r.out);
          m.tr = r.out;
          if (shoutBox.dataset.at === String(m.at) && !shoutBox.hidden && !shoutBox.querySelector('.shout-tr'))
            shoutBox.insertAdjacentHTML('beforeend', `<i class="shout-tr">🌐 ${escapeHtml(r.out)}</i>`);
        } else if (r?.fail) social.addTrRetry(line, () => tryTr(true));
      });
    tryTr(false);
  });
  // ---------- 🧧 撒松果（搶紅包，作者 12/1） ----------
  const rpFx = createRedPackFx(scene);
  // ---------- 🥚 隱藏彩蛋（作者 12/2，故意不寫在常見問題）----------
  const eggFx = createEggFx(scene);
  const eggFx2 = createEggFx2(scene); // 🥚 12/6 第二批：打招呼、敬禮、掰掰、拍手、比愛心、想一想
  const pairEmo = setupPairEmotes({ scene, player, remotes, RemotePlayers }); // 👯 12/12 雙人動作彩蛋
  // 🎆 12/6 跨年活動（煙火秀、倒數、仙女棒、髮箍、分享卡相框）：ui/newYearUI.js
  /**
   * 🎆 12/18 作者「跨年要跟聖誕樹領禮物一樣有引導：心願樹領 2027 彈簧髮箍；仙女棒」：
   *   活動期間還沒領髮箍 → 右邊一顆發亮的「🎆 領 2027 髮箍」，一天跳一次提示＋👉 帶我去（走到心願大樹、打開面板）；領了就收起來
   * 🎋 12/28 作者「要提醒」：12/31 起還沒掛繪馬的人也一樣提醒（走到祈福處、直接打開寫繪馬）；掛過就不再提醒
   */
  let nyChip = null;
  let nyToldDay = '';
  let nyWishDay = '';
  const goNy = (kind) => {
    nyChip?.classList.remove('tip-glow');
    if (roomMgr.current.id !== 'forest_main') {
      shopPanel.close();
      stopBuild();
      roomMgr.switchTo('forest_main', switchOnServer);
    }
    autoWalk = { kind, best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
    input.markActive();
  };
  /** 提示＋👉 帶我去 */
  const nyTell = (text, kind) => {
    const el = hud.toast(text, 9000);
    if (!el) return;
    el.classList.add('wrap');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-btn';
    b.textContent = t('👉 帶我去');
    b.addEventListener('click', () => (el.remove(), goNy(kind)));
    el.append(b);
  };
  /** 右邊發亮的按鈕：還沒領髮箍 → 領髮箍；領了、還沒掛繪馬 → 掛新年願望（作者 12/28 07:25「要提醒」）；都好了就收起來 */
  const nyChipSet = () => {
    const ny = newYear?.ny;
    const kind = !net.online ? '' : ny?.hatOn && !ny.hat ? 'nytree' : ny?.on && !ny.wish ? 'nywish' : '';
    if ((nyChip?.dataset.go ?? '') === kind) return kind;
    nyChip?.remove();
    nyChip = null;
    if (!kind) return kind;
    nyChip = document.createElement('button');
    nyChip.type = 'button';
    nyChip.className = 'xev-chip tip-glow';
    nyChip.dataset.go = kind;
    nyChip.textContent = kind === 'nytree' ? t('🎆 領 2027 髮箍') : t('🎋 掛新年願望');
    nyChip.addEventListener('click', () => goNy(kind));
    document.getElementById('ui').append(nyChip);
    return kind;
  };
  setInterval(() => {
    if (kidBusy() || Date.now() - (ritual?.justDone ?? 0) < 120000) return; // 🌱 12/31 新手任務中、剛做完 2 分鐘內先不插話
    const ny = newYear?.ny;
    const d = taipeiDay().key;
    const kind = nyChipSet();
    if (!net.online) return;
    if (kind === 'nytree') {
      if (nyToldDay !== d) {
        nyToldDay = d;
        nyTell(!ny.on ? t('🎆 快跨年了！心願大樹下可以免費領「2027 彈簧髮箍」，先戴起來等倒數') : t('🎆 跨年活動開始了！心願大樹下可以免費領「2027 彈簧髮箍」，營火旁的木箱還能拿仙女棒'), 'nytree');
        return; // 一次只跳一個提示，繪馬的下一輪（20 秒後）再說
      }
    } else if (ny?.on && ny.hat && d === '2026-12-31' && nyToldDay !== d) {
      // 髮箍 12/30 就領好的人：12/31 當天說一次仙女棒和煙火時間
      nyToldDay = d;
      hud.toast(t('🎆 今晚跨年！營火旁的木箱可以拿仙女棒，晚上 11 點和 12 點放煙火'), 8000)?.classList.add('wrap');
      return;
    }
    // 🎋 繪馬禮：活動期間還沒掛過的人，一天提醒一次
    if (ny?.on && !ny.wish && nyWishDay !== d) {
      nyWishDay = d;
      nyTell(t('🎋 到祈福處掛一張新年願望，會變成金邊繪馬，還送「迷你桌面煙火筒」'), 'nywish');
    }
  }, 20000);
  const newYear = initNewYear({ scene, camera, net, hud, forest, roomOf: () => roomMgr?.current?.id, player, remotes, actions, lowFx: lowPower, audio, wake: () => input.markActive() });
  // 🏮 12/23 元宵花燈（猜燈謎、放天燈）
  const lantern = initLantern({
    scene, camera, net, hud, audio, modal, needHtml, canMake,
    home: () => myHome,
    setHome: (h) => setMyHome(h),
    basket: () => basket,
    setBasket: (b) => (basket = b),
    setDishes: (d) => (dishes = d),
    refreshCamp: () => refreshCamp(),
    roomOf: () => roomMgr?.current?.id,
    goFire: () => hud.onGo('forest_main'),
    tipOnce: (...a) => tipOnce(...a),
    afterKid: (...a) => afterKid(...a),
  });
  // 👗 12/23 每月穿搭比賽（營火廣場的舞台）
  const poseFox = (look, wear, pose) => {
    const f = new ProceduralFox(look);
    f.setOutfit(wear);
    f.setPose(pose);
    f._blinkTimer = 99; // 拍照不要剛好閉眼
    for (let i = 0; i < 24; i++) f.update(0.05, i * 0.05, 0);
    return f;
  };
  const contest = initContest({
    net, hud, audio, modal, canMake,
    stage: () => forest.stage,
    foxOf: ([fur, species, tail, ears], ot, oc, pose) => poseFox({ fur, species, tail: tail || SPECIES_TAIL[species] || '', ears: ears || SPECIES_EARS[species] || '' }, wearOfCodes(ot, oc), pose),
    meFox: (pose) => {
      const c = player.character;
      return poseFox({ fur: c._furIndex, species: c.speciesIndex, tail: c.tailId, ears: c.earId }, withColors(look.wear ?? {}, look.wearC), pose);
    },
    paint: (f, cv, yaw) => paintFox(f, cv, yaw),
    drop: (f) => f?.root?.traverse((o) => o.isMesh && !o.userData.shared && o.name !== 'pass' && o.geometry.dispose()),
    basket: () => basket,
    setBasket: (b) => (basket = b),
    tipOnce: (...a) => tipOnce(...a),
    afterKid: (...a) => afterKid(...a),
    goStage: () => {
      shopPanel.close();
      stopBuild();
      if (roomMgr.current.id !== 'forest_main') roomMgr.switchTo('forest_main', switchOnServer);
      autoWalk = { kind: 'stage', best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
      input.markActive();
    },
  });
  actions.onStage = () => contest.open();
  // ♨️ 12/24 溫泉谷：一起捐
  const onsen = initOnsen({
    net, hud, audio, modal,
    pic: (id, c = 0) => snapshot(`${id}|${c}`, () => buildFurniture(id, { color: c })),
    home: () => myHome,
    setHome: (h) => setMyHome(h),
    setCoins: (n) => setCoins(n),
    setBasket: (b) => (basket = b),
    setDishes: (d) => (dishes = d),
    setFish: (fk) => bagFish && (bagFish = { ...bagFish, fk }),
    room: () => rooms.onsen,
    tipOnce: (...a) => tipOnce(...a),
    actions, player, remotes, bubbles,
    popEmoji: (e) => popEmoji(e),
    goCraft: () => fishingUI.openCreel('craft'),
  });
  rooms.onsen.onGive = () => onsen.open();
  rooms.onsen.onEgg = () => onsen.eggs();
  rooms.onsen.onMilk = () => onsen.milk();
  rooms.onsen.onNames = () => onsen.names();
  net.on('onsenStep', ({ stage } = {}) => stage >= 3 && forest.setOnsenOpen(true));
  rooms.onsen.onSalt = () => onsen.salts();
  rooms.onsen.seatTaken = (seat) => remotes.anyNear(seat.x, seat.z, 0.4);
  rooms.onsen.onOpened = () => {
    // 開幕時剛好站在工地後面的人，會卡在新的池子、湯屋裡 → 移到大門前
    if (roomMgr.current.id !== 'onsen' || player.position.z > 2.8) return;
    const sp = rooms.onsen.spawn;
    player.position.set(sp.x, 0, sp.z);
    net.switchRoom('onsen', { x: sp.x, z: sp.z, ry: sp.ry }); // 告訴伺服器新位置（不然會被當成瞬移拉回來）
  };
  // 🛍️ 12/23 週末市集（帳篷門口擺攤）
  const market = initMarket({
    net,
    hud,
    audio,
    modal,
    esc: escapeHtml,
    pic: (id, c = 0) => snapshot(`${id}|${c}`, () => buildFurniture(id, { color: c })),
    home: () => myHome,
    setHome: (h) => setMyHome(h),
    coins: () => pinecones,
    teleport: (z, n) => teleportToPlot(z, n),
    refreshCamp: () => refreshCamp(),
    tipOnce: (...a) => tipOnce(...a),
    afterKid: (...a) => afterKid(...a),
  });
  const cnyRed = initCnyRed({ scene, camera, net, hud, audio, modal, afterKid: (...a) => afterKid(...a), roomOf: () => roomMgr?.current?.id, setBuff, openFriends: () => openFriends(), lowFx: lowPower });
  // 🦉 半夜的貓頭鷹（作者 12/3，隱藏彩蛋）：停在營火告示牌的屋簷上；伺服器說來了才飛來，有時滴鳥屎在某個人頭上
  const owlFx = createOwl(forest.group);
  // 💩 放在頭頂：跟「頂石頭」同一個高度（已經算好帽子、假髮、兔耳的高度），坐下、低頭也跟著頭走（作者 12/3「注意帽子」）
  const owlHead = (ch, sc) => {
    if (ch.head && ch.headStone) return ch.head.localToWorld(new THREE.Vector3(0, ch.headStone.position.y - 0.06, 0));
    const v = ch.getHeadWorldPosition(new THREE.Vector3());
    v.y += 0.4 * (sc || 1);
    return v;
  };
  let myPoopUntil = 0;
  net.on('owl', ({ on, until }) => owlFx.set(!!on, until));
  net.on('owlPoop', ({ id, until }) => {
    if (roomMgr?.current?.id !== 'forest_main') return;
    const ms = Math.max(5000, Math.min(60000, (until ?? 0) - Date.now()));
    const onRelease = () => audio.hoot?.(); // 🦉 先叫一聲
    if (id === net.id) {
      owlFx.poop(() => (roomMgr.current?.id === 'forest_main' ? owlHead(player.character, player.mesh.scale.y) : null), ms, {
        onRelease,
        onHit: () => {
          player.character.hop?.(); // 嚇一跳
          myPoopUntil = Date.now() + ms;
          audio.sfx?.('tap');
          hud.toast(t('💩 啪！貓頭鷹在你頭上⋯⋯好臭！'), 4500);
        },
      });
    } else {
      const r = remotes.get(id);
      if (r) owlFx.poop(() => (r.group.parent && roomMgr.current?.id === 'forest_main' ? owlHead(r.character, r.group.scale.x) : null), ms, { onRelease, onHit: () => (r.character.hop?.(), (r.poopUntil = Date.now() + ms)) });
    }
  });
  let myEgg = 0;
  // still()：還在做這個動作 → 特效一直跟著（作者 12/3「太多次會沒特效」）
  const eggPlay = (getChar, a, bits, still = null) => {
    if (a === 'dance' && bits & 1) eggFx.stage(getChar, 4000, still);
    if (a === 'bow' && bits & 2) eggFx.petals(getChar, 2400, still);
    if (a === 'cry' && bits & 8) eggFx.tears(getChar, 3000, still); // 😭 作者 12/5：哭哭 50 次 → 噴淚水
    if (a === 'pray' && bits & 16) eggFx.halo(getChar, 3000, still); // 🙏 作者 12/5：拜拜 50 次 → 佛光
    // 🥚 12/6 第二批（scene/eggFx2.js）
    if (a === 'wave' && bits & EGG_BITS.wave) eggFx2.hello(getChar); // 👋 各國語言的「嗨」
    if (a === 'salute' && bits & EGG_BITS.salute) eggFx2.firework(getChar); // 🫡 小煙火
    if (a === 'bye' && bits & EGG_BITS.bye) eggFx2.fireflies(getChar); // 🙋 螢火蟲
    if (a === 'clap' && bits & EGG_BITS.clap) eggFx2.notes(getChar, 2400, still); // 👏 音符
    if (a === 'heart' && bits & EGG_BITS.heart) eggFx2.hearts(getChar, 2800, still); // 💕 愛心泡泡
    if (a === 'think' && bits & EGG_BITS.think) eggFx2.bulb(getChar); // 🤔 點點 → 燈泡
    if (a === 'jump' && bits & 4) {
      // 跳三下噴三次；還在跳就繼續噴（每 0.7 秒一次，最多 12 次）
      let n = 0;
      const tick = () => {
        if (!getChar() || (n >= 3 && !still?.()) || n >= 12) return;
        eggFx.confetti(getChar);
        n++;
        setTimeout(tick, 700);
      };
      tick();
    }
  };
  RemotePlayers.onEmote = (r, a) => eggPlay(() => (r.group.parent ? r.character : null), a, r.eg, () => r.state === a);
  net.on('egg', ({ k }) => {
    myEgg |= EGG_BITS[k] ?? 0;
    audio.sfx('bell');
    const EGG_MSG = {
      dance: t('🎉 你發現了隱藏彩蛋！跳了 50 次舞，以後跳舞腳下會亮起舞台燈 💃'),
      bow: t('🎉 你發現了隱藏彩蛋！鞠躬了 50 次，以後鞠躬會飄下小花瓣 🌸'),
      jump: t('🎉 你發現了隱藏彩蛋！開心跳了 50 次，以後跳起來會噴出彩色紙片 🎊'),
      cry: t('🎉 你發現了隱藏彩蛋！哭了 50 次，以後哭哭會噴出兩道淚水 😭'),
      pray: t('🎉 你發現了隱藏彩蛋！拜拜了 50 次，以後拜拜頭後面會亮起佛光 🙏'),
      wave: t('🎉 你發現了隱藏彩蛋！打招呼 50 次，以後打招呼會用各國語言說「嗨」👋'),
      salute: t('🎉 你發現了隱藏彩蛋！敬禮 50 次，以後敬禮頭上會放一朵小煙火 🎆'),
      bye: t('🎉 你發現了隱藏彩蛋！掰掰 50 次，以後掰掰會飛出一群螢火蟲 ✨'),
      clap: t('🎉 你發現了隱藏彩蛋！拍手 50 次，以後拍手會冒出音符 🎵'),
      heart: t('🎉 你發現了隱藏彩蛋！比愛心 50 次，以後會飄出愛心泡泡 💕'),
      think: t('🎉 你發現了隱藏彩蛋！想一想 50 次，以後會靈光一閃亮起燈泡 💡'),
    };
    hud.toast(EGG_MSG[k] ?? EGG_MSG.jump, 6000);
  });
  net.on('bugOn', ({ id, bg }) => remotes.get(id)?.character.setBugOn(bg)); // 🦋 別人身上停了蟲
  net.on('eggOn', ({ id, eg }) => {
    const r = remotes.get(id);
    if (r) r.eg = eg;
  });
  net.on('rainbowFire', ({ until, ms }) => {
    // 12/5（作者：平板看不到彩色營火）：原本用「伺服器的結束時間 − 自己的時鐘」，平板時間比伺服器快 30 秒以上就算成 0 → 彩虹馬上結束
    //   → 伺服器直接給「還剩幾毫秒」（舊伺服器沒給的話照舊算，算出來不合理就當 30 秒）
    const left = Number.isFinite(ms) ? ms : until - Date.now() + 500;
    forest.campfire.rainbowUntil = Date.now() + (left > 1000 && left <= (ms > 30000 ? 200000 : 30000) ? left : 30000); // 🎆 跨年煙火秀的彩虹營火放 3 分鐘
    if (!(ms > 30000)) eggHints.fired('dance'); // 💡 看過彩虹營火就不用再提示
    if (roomMgr?.current?.id === 'forest_main') hud.toast(ms > 30000 ? t('🌈 新年快樂！營火變成彩虹了') : t('🌈 大家一起跳舞，營火變成彩虹了！'), 4500);
  });
  // ✨ 12/5 作者：營火旁 3 人一起拜拜 → 地上浮出魔法陣（scene/magicCircle.js）
  net.on('magicCircle', () => eggHints.fired('pray')); // 💡 看過魔法陣就不用再提示
  const magicCircle = initMagicCircle({ net, hud, parent: forest.group, inForest: () => roomMgr?.current?.id === 'forest_main', lowFx: lowPower, sfx: () => audio.sfx('bell') });
  // 🪄 12/24 作者：穿愛心魔法洋裝的人，魔法陣出現時會自己演一段
  const magicShow = initMagicShow({
    net,
    parent: scene, // 12/24 作者：每張地圖都可以
    inForest: () => roomMgr?.current?.id === 'forest_main',
    room: () => roomMgr?.current,
    lowFx: lowPower,
    sfx: () => audio.sfx('magic'),
    people: () => [{ id: '', fox: player.character, at: () => player.position, praying: () => actions.state === 'pray' }, ...[...remotes.players.values()].map((r) => ({ id: r.id, fox: r.character, at: () => (r.group.parent ? r.group.position : null), praying: () => r.state === 'pray' }))],
  });
  const robotPals = initRobotPals({
    me: () => ({ fox: player.character, at: player.position }),
    others: () => [...remotes.players.values()].map((r) => ({ fox: r.character, at: r.pos })),
    beep: () => audio.sfx('beep'),
  });
  // 👘🍓🎓 12/29 月票造型的小特效（1 月和風、2 月草莓、4 月學院）：大家共用同一份「誰在哪、在做什麼」
  const WALKS = new Set(['idle', 'walk', 'run']);
  let showWho = [];
  const whoNow = () => [{ key: 'self', self: true, fox: player.character, at: player.position, state: actions.state, ry: player.rotationY }, ...[...remotes.players.values()].map((r) => ({ key: r.id, fox: r.character, at: r.pos, state: WALKS.has(r.state) ? 'free' : r.state, ry: r.ry }))];
  const showOpt = {
    scene,
    camera,
    low: lowPower,
    people: () => showWho, // 每幀只整理一次，三套一起用
    pop: (id, e) => bubbles.show(id, e ?? '🎍', { emoji: true }),
    clack: () => audio.sfx('geta'),
  };
  const outfitShows = [initWafuShow(showOpt), initSweetShow(showOpt), initSchoolShow(showOpt), initSpringShow(showOpt)];
  const kitePals = initKitePals({
    me: () => ({ fox: player.character, at: player.position }),
    others: () => [...remotes.players.values()].map((r) => ({ fox: r.character, at: r.pos })),
  });
  const rainWho = (key, fox, at) => ({ key, fox, at, box: fox.root.parent, wear: fox._wear });
  const rainParty = initRainParty({
    people: () => [rainWho('me', player.character, player.position), ...[...remotes.players.values()].filter((r) => r.character?.root?.parent).map((r) => rainWho(r.id, r.character, r.pos))],
  });
  actions.rainy = () => isRainy(player.character._wear);
  const bugSfx = (ph) => audio.sfx(ph === 2 ? 'magic' : 'tap'); // 🐛 結蛹、變蝴蝶
  const onPairState = RemotePlayers.onState;
  RemotePlayers.onState = (r, a) => {
    onPairState?.(r, a);
    if (a === 'pray') magicShow.pray(r.id);
  };
  let lastMyState = '';
  let myRpUntil = 0;
  const setMyCrown = (until) => {
    myRpUntil = until || 0;
    player.character.setTempHead?.(myRpUntil > Date.now() ? RP_OUTFIT : null);
  };
  // 👤 作者 12/1「玩家能看到自己的名字（包含月票符號）」：自己頭上也掛名字，跟別人看到的一樣（🔥／✨ 月票、🧧 今天撒過松果）
  let selfTag = null;
  let selfTagText = '';
  let selfTagY = 1.55;
  let selfTagT = 0;
  let myRpDay = false;
  let myTitle = ''; // 🏅 12/7 自己戴的稱號（titleCode；頭上名牌多一條緞帶）
  let myWkRank = 0;
  let myAuthor = false;
  let altSaid = false; // 🎭 換人說過了
  const selfTagTick = (dt) => {
    selfTagT -= dt;
    if (selfTagT <= 0) {
      selfTagT = 0.5;
      const badge = myAuthor ? AUTHOR_MARK : hud.passBadge; // 🪄 作者 12/2：自己頭上也是作者符號（跟別人看到的一樣），蓋過月票徽章
      const text = myName ? `${myWkRank ? '🏆 ' : ''}${myRpDay ? '🧧 ' : ''}${badge ? `${badge} ` : ''}${myName}` : '';
      if (`${text}|${myTitle}` !== selfTagText) {
        selfTagText = `${text}|${myTitle}`;
        if (selfTag) {
          scene.remove(selfTag);
          selfTag.material?.map?.dispose();
          selfTag.material?.dispose();
        }
        selfTag = text ? makeNameTag(text, false, myTitle) : null;
        if (selfTag) scene.add(selfTag);
      }
      // 名字放在頭頂（含帽子）再高一點
      const head = player.character?.head;
      if (head) {
        head.updateWorldMatrix(true, true);
        const box = new THREE.Box3();
        const tmp = new THREE.Box3();
        head.traverseVisible((o) => {
          if (!o.isMesh || !o.geometry) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        });
        if (Number.isFinite(box.max.y)) selfTagY = box.max.y - player.mesh.position.y + 0.16 * (player.mesh.scale.y || 1);
      }
    }
    if (!selfTag) return;
    selfTag.visible = !cameraRig.portrait && !document.body.classList.contains('wardrobe') && !trophy && !['fish', 'reel', 'showFish'].includes(actions.state); // 🎣 12/28 玩家建議：釣魚、舉魚時自己的名字、稱號先藏
    selfTag.scale.set(selfTag.userData.sx ?? (selfTag.userData.sx = selfTag.scale.x), selfTag.userData.sy ?? (selfTag.userData.sy = selfTag.scale.y), 1);
    selfTag.scale.x = selfTag.userData.sx * (player.mesh.scale.y || 1);
    selfTag.scale.y = selfTag.userData.sy * (player.mesh.scale.y || 1);
    selfTag.position.set(player.mesh.position.x, player.mesh.position.y + selfTagY + campCar.selfTagUp + (myPoopUntil > Date.now() ? 0.3 : 0), player.mesh.position.z); // 💩 頭上有便便：名牌往上讓開
  };
  const redpack = new RedPackUI({
    modal,
    inPlace: () => roomMgr?.current.id === 'forest_main',
    toast: (msg) => hud.toast(msg, 2500), // 12/5 施工區 2：搶不了時說原因
    onGo: () => (roomMgr?.current.id === 'forest_main' ? null : hud.onGo('forest_main')),
    myId: () => net.id,
    onTap: (id, k) => net.socket?.emit('rpTap', { id, k }),
    onThank: (id) => net.request('rpThank', { id }), // 💌 12/7 謝謝金主
    onSend: async (n) => {
      const r = await net.request('rpStart', { n });
      if (r?.ok) {
        modal.close();
        setMyCrown(r.until);
        return;
      }
      const why = { later: t('🗓️ 12/4 才開放喔'), poor: t('松果不夠喔 🌰'), used: t('今天已經撒滿 {n} 顆了，明天再來', { n: RP.dayMax }), over: t('今天還能撒 {n} 顆', { n: r?.left ?? 0 }), busy: t('這裡正在搶別人的松果，等一下再撒'), few: t('這裡現在沒有別人，等有人來再撒'), age: t('來營地滿 {n} 天就能撒囉', { n: 3 }), account: t('要先建立存檔帳號（「👤 存檔」）才能撒'), room: t('要在營火廣場的心願大樹下才能撒') };
      hud.toast(why[r?.reason] ?? t('現在撒不了，等一下再試'));
    },
  });
  const openRedPack = async () => {
    if (!net.online) return hud.toast(t('連上伺服器才能撒松果'));
    const info = await net.request('rpInfo', {});
    if (info?.ok) redpack.openDialog(info);
  };
  net.on('rp', (m) => {
    if (m.phase === 'call') {
      redpack.onCall(m);
      if (m.by !== net.id) audio.sfx('bell');
      return;
    }
    if (m.phase === 'gone') return redpack.endCall(m.id);
    if (m.phase === 'start') {
      rpGrabbers.clear();
      redpack.onStart(m);
      const getChar = () => (m.by === net.id ? player.character : remotes.get(m.by)?.character);
      rpFx.start(getChar, (m.showMs ?? 0) + m.inMs + m.grabMs); // 一開始就噴（先給大家看金主撒松果）
    } else if (m.phase === 'end') {
      redpack.onEnd(m);
      // 🙏 作者 12/2：搶到的人頭上冒「🙏」謝謝金主
      for (const x of m.list ?? []) if (x.got > 0 && x.me) setTimeout(() => bubbles.show(x.me === net.id ? 'self' : x.me, '🙏', { emoji: true }), 200 + Math.random() * 900);
    }
  });
  // 🎉 作者 12/2「大家搶要有動作、有特效，金主有優越感」：伺服器每 0.35 秒說誰在按 → 那些人跳一下、金松果從金主頭上飛過去
  const rpGrabbers = new Set();
  let rpDingAt = 0;
  net.on('rpGrab', (m) => {
    const charOf = (id) => (id === net.id ? player.character : remotes.get(id)?.character);
    const from = charOf(m.by);
    let k = 0;
    for (const [sid] of m.b ?? []) {
      rpGrabbers.add(sid);
      const c = charOf(sid);
      if (!c) continue;
      c.hop?.();
      if (from && k++ < 10) rpFx.fly(from, c);
    }
    const mine = m.by === net.id;
    redpack.onGrabbers?.(rpGrabbers.size, mine);
    if (mine && performance.now() - rpDingAt > 450) {
      rpDingAt = performance.now();
      audio.sfx('ding'); // 金主聽到「叮叮叮」一直有人搶
    }
  });
  net.on('rpThanks', ({ names, n }) => {
    // 💌 12/7 撒的人收到謝謝（2.5 秒內的合成一則）
    const who = (names ?? []).join('、') + (n > (names ?? []).length ? t('等 {n} 人', { n }) : '');
    hud.toast(t('💌 {who} 謝謝你的松果！', { who }), 5000);
    audio.sfx('ding');
  });
  net.on('rpLook', ({ id, until, day }) => (id === net.id ? (setMyCrown(until), day && (myRpDay = true)) : remotes.setRedPack(id, until, day)));
  // 🏅 12/7 稱號櫃（ui/TitlePanel.js；12/11 開）
  const titlePanel = new TitlePanel({ modal, request: (ev, d) => net.request(ev, d), onWear: (ti) => (myTitle = ti), toast: (m, ms) => hud.toast(m, ms) });
  net.on('titleOn', ({ id, ti, me }) => (me || id === net.id ? (myTitle = ti ?? '') : remotes.setTitle(id, ti)));
  net.on('customTitles', (l) => setCustomTitles(l)); // ✏️ 12/9 作者自己做的稱號
  net.on('titleNew', ({ ids, first, grant, wore }) => {
    const names = (ids ?? []).filter((id) => TITLE_BY_ID[id]).map((id) => `「${titleLabel(id)}」`);
    if (!names.length) return;
    audio.sfx('bell');
    if (grant) {
      // 作者頒發：跳一個視窗，按一下就戴上
      modal.open(
        t('🏅 作者頒給你一個稱號！'),
        `<div class="ttl-grant"><span class="ttl-rib grant">${titleLabel(ids[0])}</span><p>${tTitle(TITLE_BY_ID[ids[0]], 'how', t, lang)}</p><button type="button" class="shop-buy-tent" data-ttlwear>${t('🏅 現在戴上')}</button></div>`,
        (body) =>
          body.querySelector('[data-ttlwear]').addEventListener('click', async () => {
            const r = await net.request('titleWear', { id: ids[0] });
            if (r?.ok) (myTitle = r.ti ?? ''), modal.close(), hud.toast(t('🏅 戴上「{t}」了！', { t: titleLabel(r.ti || ids[0]) }));
          }),
      );
      return;
    }
    if (first) setTimeout(() => startTitleHint(), 1500); // 💡 背包 → 稱號亮一下（只教一次）
    if (first && wore) return hud.toast(t('🏅 新功能「稱號」！你已經有 {n} 個稱號，先幫你戴上「{t}」，頭上多了一條緞帶。想換到「🎒 背包 → 🏅 稱號」', { n: names.length, t: titleLabel(wore) }), 10000);
    if (first) return hud.toast(t('🏅 新功能「稱號」！你已經有 {n} 個稱號：{names}。到「🎒 背包 → 🏅 稱號」選一個戴上', { n: names.length, names: names.slice(0, 3).join('') + (names.length > 3 ? '⋯' : '') }), 9000);
    hud.toast(t('🏅 拿到新稱號 {names}！到「🎒 背包 → 🏅 稱號」戴上', { names: names.join('') }), 7000);
  });
  social.onShout = async (text, done) => {
    if (!net.online) return hud.toast(t('連上伺服器才能用大聲公'));
    if (!text) return hud.toast(t('📣 先在輸入框打想說的話，再按 📣'));
    if ((pinecones ?? 0) < 30) return hud.toast(t('松果不夠，需要 {n} 🌰', { n: 30 }));
    if (!confirm(t('花 30 🌰 用大聲公說：「{text}」？全營地的人都看得到', { text }))) return;
    const r = await net.request('shout', { text });
    if (r?.ok) return done?.();
    hud.toast(r?.reason === 'wait' ? t('📣 大聲公每 3 分鐘可以用一次，再等 {n} 秒', { n: r.sec }) : r?.reason === 'busy' ? t('📣 剛剛有人用過大聲公，{n} 秒後再試', { n: r.sec }) : r?.reason === 'poor' ? t('松果不夠，需要 {n} 🌰', { n: 30 }) : r?.reason === 'muted' ? t('🔇 你暫時不能說話') : t('沒送出去，再試一次'));
  };

  // ---------- ✨ 小精靈（作者 11/11：跟在肩膀旁邊飄、玩遊戲會長大） ----------
  const mySpirit = new SpiritFollower(scene);
  const spiritMeet = setupSpiritMeet({ scene, player, mySpirit, remotes, busy: () => spiritGames.playing, onFirst: () => hud.toast(t('💕 你們的小精靈在打招呼！站在一起，它們就會一起玩'), 5000) }); // 🤝 12/18 兩個玩家靠近，小精靈面對面玩
  // 🎮 跟小精靈玩的小遊戲
  const spiritGames = new SpiritGames({
    scene,
    player,
    spirit: mySpirit,
    actions,
    audio,
    root: document.getElementById('ui'),
    roomHeight: (x, z) => roomMgr.current?.heightAt?.(x, z) ?? player.position.y,
    // 🧱 12/16：這一點站不站得到（拿房間的碰撞推一下，沒被推開、高度跟玩家差不多才算）
    canStand: (x, z) => {
      const room = roomMgr.current;
      if (!room?.resolveCollision) return true;
      const p = player.position.clone();
      p.x = x;
      p.z = z;
      room.resolveCollision(p, 0.35);
      if (Math.hypot(p.x - x, p.z - z) > 0.05) return false;
      const h = room.heightAt?.(x, z);
      return h == null || Math.abs(h - player.position.y) < 0.45;
    },
  });
  const startSpiritGame = () => {
    const sp = spiritSt;
    if (!sp || sp.none) return;
    const kind = sp.stage ? sp.t : 'light';
    if (sp.off) return hud.toast(t('小精靈收起來了，先叫它出來再一起玩'));
    if (sp.playLeft <= 0) return hud.toast(t('今天玩過 3 次了，明天再一起玩吧'));
    if (actions.state !== 'free') actions.stop?.();
    modal.close();
    spiritGames.start(kind, async (score) => {
      const r = await net.request('spiritPlay', { g: kind, score });
      if (r?.sp) applySpirit(r.sp);
      if (r?.ok) hud.toast(r.gain > 0 ? t('🎮 玩得好開心！得分 {s}，親密度 +{n}', { s: score, n: r.gain }) : t('🎮 玩得好開心！得分 {s}（今天的親密度已經加滿了）', { s: score }), 5000);
      else if (r?.reason === 'full') hud.toast(t('今天玩過 3 次了，明天再一起玩吧'));
      else hud.toast(t('🎮 玩得好開心！得分 {s}', { s: score }));
    });
  };
  let spiritSt = null; // 伺服器給的小精靈資料
  const SPIRIT_NAME = { light: '小光點', drop: '水滴', flame: '火苗', leaf: '葉子', cloud: '雲朵', star: '星星', mush: '蘑菇' };
  const spiritKind = (sp) => (sp.stage === 0 ? t('✨ 小光點') : `${SPIRIT_BY_ID[sp.t]?.icon ?? '✨'} ${t(SPIRIT_NAME[sp.t])}${t('小精靈')}`);
  const spiritLabel = (sp) => (sp.nm ? `${sp.nm}（${spiritKind(sp)}）` : spiritKind(sp));
  /** 🎀 買／戴／拿下小精靈造型（蝴蝶結、帽子、圍巾戴頭上一次一個；翅膀配色另外一格）；戴著的再按一次＝拿下來 */
  const spiritAccTap = async (id, own) => {
    const x = spiritSt?.acc?.list.find((v) => v.id === id);
    if (!x) return;
    if (!own) {
      if ((pinecones ?? 0) < x.price) return hud.toast(t('松果不夠，需要 {n} 🌰', { n: x.price }));
      if (!confirm(t('花 {n} 🌰 買{icon} {name}？買一次每隻都能戴', { n: x.price, icon: x.icon, name: t(x.zh) }))) return;
    }
    const slot = x.slot === 'wing' ? 'wing' : 'head';
    const on = (slot === 'wing' ? spiritSt.acc.wing : spiritSt.acc.wear) === id;
    const r = await net.request('spiritAcc', own ? { op: 'wear', slot, id: on ? '' : id } : { op: 'buy', id });
    if (!r?.ok) return hud.toast(r?.reason === 'season' ? t('這個配件現在沒有賣了') : r?.reason === 'poor' ? t('松果不夠') : t('沒有成功，再試一次'));
    applySpirit(r.sp);
    mySpirit.react('love', 2, { hop: true, spin: true });
  };
  const spiritCodeOf = (sp) => (!sp || sp.off || sp.none ? '' : `${sp.stage === 0 ? 'light0' : `${sp.t}${sp.stage}`}${sp.acc?.wear ? `+${sp.acc.wear}` : ''}${sp.acc?.wing ? `~${sp.acc.wing}` : ''}`);
  const applySpirit = (sp) => {
    if (!sp) return;
    spiritSt = sp;
    if (sp.none) {
      // 還沒有小精靈（11/11 改：要到小舖買蛋）
      mySpirit.setCode('');
      mySpirit.hungry = false;
      return;
    }
    mySpirit.setCode(spiritCodeOf(sp));
    mySpirit.hungry = sp.stage > 0 && sp.feed === 0;
    mySpirit.setName(sp.nm);
  };
  const spiritNight = () => {
    const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
    return h >= 23 || h < 6;
  };
  let spiritNightNow = spiritNight();
  setInterval(() => (spiritNightNow = spiritNight()), 60000);
  const SPIRIT_SIT = new Set(['sofa', 'eat', 'sit', 'fish', 'reel', 'roast', 'showFish', 'swing', 'stargaze']);
  // 🎲 營火桌遊（作者 11/13；boardGames.js 的 BOARD_ON 打開才會出現，?board=1 先試）
  //   sitting：坐在營火圓木上、還沒站起來就算（12/7 作者「按鈕閃一下就不見」：烤完吃棉花糖 eat 也還坐著）
  const boardUI = new BoardGameUI({
    net,
    scene,
    hud,
    audio,
    remotes,
    self: () => ({ id: net.id, pos: player.position, inForest: roomMgr.current?.id === 'forest_main', sitting: roomMgr.current?.id === 'forest_main' && !!actions.seat?.fire && actions.state !== 'free', fishing: actions.state === 'fish' || actions.state === 'reel' }),
  });
  const spiritParty = (x, z) => world.eventShower && roomMgr.current?.id === 'forest_main' && Math.hypot(x, z) < 7;
  const spiritCam = new THREE.Vector3();
  // ☁️ 休息（坐著、睡覺、裹毯子）滿 1 分鐘、⭐ 看星星滿 10 秒：告訴伺服器（小精靈會往雲朵／星星長）
  let spiritRestT = 0;
  let spiritStarT = 0;
  let spiritIdleT = 0;
  const SPIRIT_REST = new Set(['sofa', 'sit', 'sleep', 'blanket', 'swing']);
  let spotSent = null;
  const sendSpot = (k) => {
    if (k === spotSent || !net.online) return;
    spotSent = k;
    net.socket?.emit?.('spSpot', { k });
  };
  const updateSpirits = (dt) => {
    camera.getWorldPosition(spiritCam);
    const a = player.actionState;
    if (spiritSt && !spiritSt.none && net.online) {
      spiritRestT = SPIRIT_REST.has(a) ? spiritRestT + dt : 0;
      spiritStarT = a === 'stargaze' ? spiritStarT + dt : 0;
      if (spiritRestT > 60) (spiritRestT = 0), net.socket?.emit?.('spiritAct', { k: 'rest' });
      if (spiritStarT > 10) (spiritStarT = -50), net.socket?.emit?.('spiritAct', { k: 'stargaze' });
    }
    const m = player.mesh.position;
    // ✨ 精靈家具（作者 11/16）：在自己帳篷裡站著不動一下子，身邊那隻自己跑去小窩、鞦韆、玩具玩；一動就飛回來
    const still = roomMgr.current === rooms.home && rooms.home.mine && a === 'idle' && Math.hypot(player.velocity.x, player.velocity.z) < 0.05 && !spiritGames.playing;
    spiritIdleT = still ? spiritIdleT + dt : 0;
    if (mySpirit.playAt && (!still || !mySpirit.playAt.alive())) (mySpirit.playAt.done(), (mySpirit.playAt = null), sendSpot(null));
    if (!mySpirit.playAt && spiritIdleT > 4 && mySpirit.obj) {
      mySpirit.playAt = rooms.home.spiritSpot(m.x, m.z, m.y > 1.2);
      if (!mySpirit.playAt) spiritIdleT = 2; // 沒有空的精靈家具：2 秒後再找（作者 11/20：以前等 20 幾秒，剛擺好家具它不會馬上過去）
      else sendSpot(mySpirit.playAt.key);
    }
    // 👀 別人（主人）的小精靈去玩精靈家具：我的畫面也讓它過去（作者 11/20：大家都看得到）
    for (const p of remotes.players.values()) {
      const sp = p.spirit;
      if (!sp) continue;
      const want = roomMgr.current === rooms.home && p.spk ? p.spk : null;
      if (sp.playAt && (sp.playAt.key !== want || !sp.playAt.alive())) (sp.playAt.done(), (sp.playAt = null));
      if (want && !sp.playAt) sp.playAt = rooms.home.spotByKey(want);
    }
    mySpirit.near = true; // 作者 11/21：主人自己一直看得到自己小精靈的名字（原本只有點它才出現 3 秒）
    mySpirit.update(dt, { x: m.x, y: m.y, z: m.z, ry: player.rotationY, scale: player.mesh.scale.x, speed: Math.hypot(player.velocity.x, player.velocity.z), state: a === 'sleep' || a === 'blanket' ? 'sleep' : SPIRIT_SIT.has(a) ? 'sit' : 'idle', cam: spiritCam, night: spiritNightNow, party: spiritParty(m.x, m.z) });
    return { cam: spiritCam, night: spiritNightNow, party: spiritParty, me: m };
  };
  net.on('spiritMe', (sp) => {
    const was = spiritSt?.stage ?? 0;
    applySpirit(sp);
    if (sp.grew) {
      mySpirit.react('wow', 3, { hop: true, spin: true });
      audio.sfx('bell');
      hud.toast(sp.grew === 1 ? t('✨ 你的小光點變成了{name}！（看你最常做什麼決定的）', { name: spiritLabel(sp) }) : t('🌟 你的{name}長大了！長出小翅膀和光環', { name: spiritLabel(sp) }), 7000);
      if (spiritOpen) openSpirit();
    } else if (sp.kind === 'fish') mySpirit.react('wow', 1.2, { hop: true }), setTimeout(() => mySpirit.react('happy', 1.5, { hop: true }), 1200);
    else if (sp.kind === 'cook') mySpirit.react('love', 2.5, { hop: true });
    else if (sp.kind === 'feed') mySpirit.react('love', 3, { hop: true });
    else mySpirit.react('happy', 1.2, { hop: true });
    void was;
  });
  net.on('spirit', ({ id, sr, sn }) => id !== net.id && remotes.setSpirit(id, sr, sn));
  net.on('spSpot', ({ id, k }) => {
    const p = id !== net.id && remotes.players.get(id);
    if (p) p.spk = k || undefined;
  });
  // 🤲 直接點小精靈＝摸摸（作者 11/11）：自己的、別人的都可以摸（別人的只有自己看得到反應）；點了名字會出現幾秒
  {
    let down = null;
    renderer.domElement.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 8 || buildPanel?.active) return;
      const r = renderer.domElement.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const mine = mySpirit.screenPos(camera, r.width, r.height);
      const hit = mine && Math.hypot(mine.x - x, mine.y - y) < 48 ? mySpirit : remotes.spiritAt(x, y, camera, r.width, r.height);
      if (!hit) return;
      const kind = hit.pet();
      audio.sfx?.('pop');
      if (hit === mySpirit) bubbles.show('self', kind === 'sneeze' ? '🤧' : '💕', { emoji: true });
    });
  }
  net.on('spiritHatch', (sp) => {
    applySpirit(sp);
    audio.sfx('bell');
    hud.toast(t('🥚 蛋孵出來了！一顆新的小光點，點「✨ 小精靈」帶它出門'), 7000);
    if (modal.isOpen && spiritOpen) openSpirit();
  });
  net.on('spiritAte', ({ id }) => id !== net.id && remotes.spiritReact(id, 'love', 3, { hop: true }));
  net.on('cooked', ({ id }) => id !== net.id && remotes.spiritReact(id, 'love', 2.5, { hop: true }));
  net.on('caught', ({ id }) => id !== net.id && remotes.spiritReact(id, 'wow', 2, { hop: true }));
  net.on('joined', (res) => {
    if (!res.spirit) return;
    const first = !spiritSt;
    applySpirit(res.spirit);
    // 好幾天沒來：小精靈從遠遠的地方衝過來
    if (first && !res.spirit.none && res.spirit.away >= 2 && !res.spirit.off) {
      setTimeout(() => {
        const m = player.mesh.position;
        mySpirit.rushFrom(m.x + 6, m.z - 6);
        hud.toast(t('✨ {name}好想你！衝過來找你了', { name: spiritLabel(res.spirit) }), 5000);
      }, 2500);
    }
  });

  /** 小精靈的小視窗：看它、餵它、摸摸、換樣子 */
  let spiritOpen = false;
  let spiritPrev = null;
  const spiritPreview = () => {
    if (spiritPrev) return spiritPrev;
    const canvas = document.createElement('canvas');
    canvas.className = 'spirit-cv';
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setSize(150, 150, false);
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xfff2dd, 0x404060, 1.5));
    const d = new THREE.DirectionalLight(0xffefcc, 1.2);
    d.position.set(2, 4, 3);
    s.add(d);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 10);
    cam.position.set(0, 0.12, 1.3);
    cam.lookAt(0, 0.08, 0);
    let obj = null;
    let code = '';
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      if (!canvas.isConnected) return (raf = 0);
      const tm = (performance.now() - t0) / 1000;
      if (obj) {
        obj.rotation.y = Math.sin(tm * 0.6) * 0.35;
        obj.userData.update(0.016, tm, cam.position);
        obj.userData.setFace(mySpirit.face);
        // 跟遊戲裡的小精靈同步跳一下、轉圈（視窗擋住也看得到反應）
        obj.position.y = mySpirit.hop > 0 ? Math.sin((1 - mySpirit.hop) * Math.PI) * 0.12 : 0;
        obj.userData.body.rotation.y = mySpirit.spin;
      }
      r.render(s, cam);
      raf = requestAnimationFrame(loop);
    };
    spiritPrev = {
      canvas,
      show(c) {
        if (c !== code) {
          if (obj) s.remove(obj);
          const p = parseSpirit(c);
          obj = p ? buildSpirit(p.type, p.stage, 'happy', undefined, p.acc, p.wing) : null;
          if (obj) s.add(obj);
          code = c;
        }
        if (!raf) raf = requestAnimationFrame(loop);
      },
    };
    return spiritPrev;
  };
  const spiritRulesBox = () => `<details class="sp-rules"><summary>${t('📜 小精靈規則')}</summary><ul>${spiritRuleLines().map((x) => `<li>${x}</li>`).join('')}</ul></details>`;
  async function openSpirit() {
    if (!net.online) return hud.toast(t('連上伺服器才能看小精靈'));
    const res = await net.request('spiritInfo', {});
    if (!res?.ok) return;
    applySpirit(res.sp);
    dishes = res.dish ?? dishes;
    const sp = res.sp;
    spiritOpen = true;
    if (sp.none) {
      // 還沒有小精靈：介紹＋去小舖買蛋
      return modal.open(
        t('✨ 小精靈'),
        `<div class="sp-top"><div class="sp-cv"></div><div class="sp-info"><b>${t('你還沒有小精靈')}</b><small>${t('到「🏪 營地小舖 → 🎣 道具 → ✨ 小精靈」買一顆小精靈蛋（附孵蛋器），第一顆 {n} 🌰，買了馬上孵出來！', { n: sp.eggPrice })}</small></div></div>
        <div class="dex-note">${t('孵出來是一顆小光點，飄在你肩膀旁邊。玩遊戲、餵料理，它就會慢慢長大，看你怎麼玩變成 💧 水滴、🔥 火苗、🍃 葉子、☁️ 雲朵、⭐ 星星或 🍄 蘑菇。')}</div>
        <div class="dex-note">${t('可以取名字、摸摸它；不養也沒關係，想養再買就好。')}</div>
        <button type="button" class="shop-buy-tent" data-eggshop>${t('🥚 去小舖買小精靈蛋')}</button>${spiritRulesBox()}`,
        (body) => {
          const pv = spiritPreview();
          body.querySelector('.sp-cv').appendChild(pv.canvas);
          pv.show('light0');
          body.querySelector('[data-eggshop]').addEventListener('click', () => (modal.close(), shopPanel.open('spirit')));
        },
      );
    }
    const pct = sp.next ? Math.round(((sp.xp - sp.prev) / (sp.next - sp.prev)) * 100) : 100;
    const nextTxt = sp.stage === 0 ? t('再 {n} 點變成小精靈', { n: sp.next - sp.xp }) : sp.stage === 1 ? t('再 {n} 點就會長大', { n: sp.next - sp.xp }) : t('已經長大了 🌟');
    const c = sp.c ?? {};
    const style = sp.stage === 0 ? `<div class="sp-style">${t('現在最像：')}<b>${[['💧', c.fish ?? 0], ['🔥', c.fire ?? 0], ['🍃', c.gather ?? 0], ['☁️', c.cloud ?? 0], ['⭐', c.star ?? 0], ['🍄', c.mush ?? 0]].map(([i, n]) => `${i} ${Math.floor(n)}`).join('　')}</b><small>${t('變成小精靈時，看你最常做什麼：釣魚 💧、顧火・煮菜 🔥、採集 🍃、休息・陪人聊天 ☁️、看星星・許願・晚上玩 ⭐、迷霧森林・採蘑菇・種菜收成 🍄')}</small></div>` : '';
    const favs = new Set(sp.fav ?? []);
    const mine = ownedDishes(dishes).sort((a, b) => favs.has(b.id) - favs.has(a.id));
    const feedLeft = sp.feedMax - sp.feed;
    const feed = mine.length
      ? `<div class="inv-grid sp-feed">${mine.map((d) => `<button type="button" class="inv-cell${favs.has(d.id) ? ' fav' : ''}" data-feed="${d.id}" ${feedLeft > 0 ? '' : 'disabled'}><i>${dishIcon(d)}</i><em>${dishes[d.id]}</em><small>${favs.has(d.id) ? '💗 ' : ''}${dishName(d, t)}</small></button>`).join('')}</div>`
      : `<div class="dex-note">${t('還沒有料理。到營火旁的「🍲 營火料理」鍋子煮一道吧！')}</div>`;
    const favLine = sp.fav ? `<div class="dex-note">${t('💗 最喜歡：')}${sp.fav.map((id) => DISH_BY_ID[id]).filter(Boolean).map((d) => `${d.icon} ${dishName(d, t)}`).join('、')}${t('（長得比較快）')}</div>` : '';
    const forms = sp.stage === 2
      ? `<div class="dex-note">${t('🌟 長大以後可以換樣子（每次 {n} 🌰）', { n: sp.price })}</div><div class="sp-forms">${SPIRIT_TYPES.map((x) => `<button type="button" data-form="${x.id}" class="${x.id === sp.t ? 'on' : ''}" ${x.id === sp.t ? 'disabled' : ''}>${x.icon}<small>${t(x.zh)}</small></button>`).join('')}</div>`
      : `<div class="dex-note">${t('🌟 長大以後可以花 {n} 🌰 換成任何樣子', { n: sp.price })}</div>`;
    modal.open(
      t('✨ 我的小精靈'),
      `<div class="sp-top"><div class="sp-cv"></div><div class="sp-info"><b>${spiritLabel(sp)}</b>
        <div class="sp-bar"><i style="width:${pct}%"></i></div><small>${t('親密度')} ${sp.xp}${sp.next ? ` / ${sp.next}` : ''}・${nextTxt}</small>
        <small>${t('今天在營地活動（釣魚、採集⋯）加了 {a} 點（一天最多 {b}）・今天餵了 {c}／{d} 次', { a: sp.dayXp, b: sp.dayCap, c: sp.feed, d: sp.feedMax })}</small>
        <small>${t('💡 在遊戲裡直接點小精靈也能摸摸它')}</small>
        <div class="sp-btns"><button type="button" class="mini-btn" data-rename>${t('✏️ 取名字')}</button><button type="button" class="mini-btn" data-pet>${t('🤲 摸摸')}</button><button type="button" class="mini-btn" data-hide>${sp.off ? t('✨ 叫它出來') : t('🙈 先收起來')}</button></div></div></div>
      ${style}
      <div class="dex-note">${t('怎麼長大：釣魚、添柴、煮菜、採集、休息、聊天、看星星、許願、種菜收成，都會加親密度；餵料理長最快')}</div>
      ${(() => {
        const g = SPIRIT_GAMES[sp.stage ? sp.t : 'light'];
        return `<div class="sp-play"><button type="button" class="shop-buy-tent" data-play ${sp.playLeft > 0 && !sp.off ? '' : 'disabled'}>${t('🎮 跟它玩：{icon} {name}', { icon: g.icon, name: t(g.zh) })}</button><small>${sp.playLeft > 0 ? t('今天還能玩 {n} 次・{how}', { n: sp.playLeft, how: t(g.how) }) : t('今天玩過 3 次了，明天再一起玩吧')}</small><small>${t('每種小精靈的小遊戲都不一樣，多養幾隻都玩玩看！')}</small></div>`;
      })()}
      <div class="dex-note"><b>${t('🍱 餵它吃料理')}</b>${feedLeft > 0 ? t('（今天還能餵 {n} 次）', { n: feedLeft }) : t('（今天吃飽了，明天再餵）')}</div>
      ${favLine}${feed}${forms}
      ${(() => {
        const a = sp.acc ?? { own: [], list: [] };
        const rows = a.list.filter((x) => x.sell || a.own.includes(x.id));
        if (!rows.length) return '';
        return `<div class="dex-note"><b>${t('🎀 小精靈造型')}</b>${t('（買一次每隻都能戴，每隻可以戴不一樣的）')}・${t('再按一次拿下來')}</div><div class="sp-forms">${rows.map((x) => { const own = a.own.includes(x.id); const on = (x.slot === 'wing' ? a.wing : a.wear) === x.id; return `<button type="button" data-acc="${x.id}" data-own="${own ? 1 : 0}" class="${on ? 'on' : ''}">${x.icon}<small>${t(x.zh)}</small><small>${on ? t('戴著') : own ? t('戴上') : `🌰 ${x.price}`}</small></button>`; }).join('')}</div>${sp.stage < 2 && rows.some((x) => x.slot === 'wing') ? `<div class="dex-note">${t('🦋 翅膀要長大的小精靈才看得到')}</div>` : ''}`;
      })()}
      <div class="dex-note"><b>${t('🏡 收起來的小精靈')}</b>（${1 + sp.box.length}／${sp.max}）</div>
      ${sp.box.length ? `<div class="sp-box">${sp.box.map((b, i) => `<button type="button" data-pick="${i}"><b>${b.stage ? SPIRIT_BY_ID[b.t]?.icon : '✨'}</b><small>${b.nm || t(SPIRIT_NAME[b.t])}</small><em>${t('帶出門')}</em></button>`).join('')}</div>` : ''}
      <div class="dex-note">${sp.egg ? t('🥚 蛋正在孵，大約再 {n} 分鐘', { n: Math.max(1, Math.ceil(sp.egg.left / 60000)) }) : t('想多養一隻？到「🏪 營地小舖 → 🎣 道具 → ✨ 小精靈」買 🥚 孵蛋器（{n} 🌰）', { n: sp.eggPrice })}</div>
      ${sp.egg ? '' : `<button type="button" class="mini-btn" data-eggshop>${t('🥚 去買孵蛋器')}</button>`}
      <div class="dex-note">${t('沒來玩也不會生病、不會離開，它會一直等你 💛')}</div>${spiritRulesBox()}`,
      (body) => {
        const pv = spiritPreview();
        body.querySelector('.sp-cv').appendChild(pv.canvas);
        pv.show(spiritCodeOf(sp) || (sp.stage === 0 ? 'light0' : `${sp.t}${sp.stage}`));
        body.querySelector('[data-play]')?.addEventListener('click', () => startSpiritGame());
        for (const b of body.querySelectorAll('[data-acc]'))
          b.addEventListener('click', async () => {
            await spiritAccTap(b.dataset.acc, b.dataset.own === '1');
            openSpirit();
          });
        body.querySelector('[data-rename]').addEventListener('click', async () => {
          const nm = prompt(t('幫小精靈取個名字（最多 8 個字）'), sp.nm || '');
          if (nm == null) return;
          const r = await net.request('spiritName', { nm });
          if (r?.ok) applySpirit(r.sp), mySpirit.react('love', 2.5, { hop: true }), openSpirit();
        });
        for (const b of body.querySelectorAll('[data-pick]'))
          b.addEventListener('click', async () => {
            const r = await net.request('spiritPick', { i: Number(b.dataset.pick) });
            if (!r?.ok) return hud.toast(t('沒換成功，再試一次'));
            applySpirit(r.sp);
            mySpirit.placed = false;
            mySpirit.react('happy', 2, { hop: true, spin: true });
            openSpirit();
          });
        body.querySelector('[data-eggshop]')?.addEventListener('click', () => (modal.close(), shopPanel.open('spirit')));
        body.querySelector('[data-pet]').addEventListener('click', () => {
          const kind = mySpirit.pet(); // 每次隨機：害羞、轉圈、蹭蹭、打噴嚏
          audio.sfx?.('pop');
          // 小視窗裡飄出小愛心；遊戲裡角色頭上也冒愛心
          const box = body.querySelector('.sp-cv');
          for (let i = 0; i < 5; i++) {
            const h = document.createElement('i');
            h.className = 'sp-heart';
            h.textContent = kind === 'sneeze' ? (i % 2 ? '💨' : '✨') : i % 2 ? '💕' : '💗';
            h.style.left = `${20 + Math.random() * 60}%`;
            h.style.animationDelay = `${0.2 + i * 0.25}s`;
            box.appendChild(h);
            setTimeout(() => h.remove(), 2800);
          }
          bubbles.show('self', kind === 'sneeze' ? '🤧' : '💕', { emoji: true });
        });
        body.querySelector('[data-hide]').addEventListener('click', async () => {
          const r = await net.request('spiritHide', { off: !sp.off });
          if (r?.ok) applySpirit(r.sp), openSpirit();
        });
        for (const b of body.querySelectorAll('[data-feed]'))
          b.addEventListener('click', async () => {
            const r = await net.request('spiritFeed', { id: b.dataset.feed });
            if (!r?.ok) return hud.toast(r?.reason === 'full' ? t('今天吃飽了，明天再餵吧') : t('沒餵成功，再試一次'));
            dishes = r.dishes ?? dishes;
            hud.toast(r.fav ? t('💗 是它最喜歡的！親密度 +{n}', { n: 12 }) : t('😋 吃得好開心！親密度 +{n}', { n: 6 }));
            openSpirit();
          });
        for (const b of body.querySelectorAll('[data-form]'))
          b.addEventListener('click', async () => {
            const x = SPIRIT_BY_ID[b.dataset.form];
            if ((pinecones ?? 0) < sp.price) return hud.toast(t('松果不夠，需要 {n} 🌰', { n: sp.price }));
            if (!confirm(t('花 {n} 🌰 把小精靈換成{icon} {name}？', { n: sp.price, icon: x.icon, name: t(x.zh) }))) return;
            const r = await net.request('spiritForm', { t: x.id });
            if (!r?.ok) return hud.toast(r?.reason === 'poor' ? t('松果不夠，需要 {n} 🌰', { n: sp.price }) : t('沒換成功，再試一次'));
            applySpirit(r.sp);
            mySpirit.react('wow', 2.5, { hop: true, spin: true });
            openSpirit();
          });
      },
    );
  }
  document.getElementById('spirit-chip')?.addEventListener('click', () => openSpirit());
  // ---------- 📒 任務本（作者 11/22）：🌱 新手、📅 每日、🗓️ 每週、🎉 假日 ----------
  let questTab = 'daily';
  const CAT_ICON = { social: '💗', fish: '🎣', garden: '🥕', hen: '🐔', forest: '🍃', river: '🦆', cook: '🍳', camp: '🔥' };
  let questOpen = false;
  const qBar = (have, need) => `<div class="qb-bar"><i style="width:${Math.round((Math.min(have, need) / need) * 100)}%"></i></div>`;
  const qStamp = (ok, label) => `<span class="qb-st${ok ? ' ok' : ''}">${ok ? t('完成') : label}</span>`;
  const qRow = (q, x, extra = '') => `<div class="qb-q${x.have >= x.need ? ' done' : ''}"><span class="qb-ic">${q.icon}</span><div class="qb-t"><b>${t(q.zh)}</b><small>${x.have}／${x.need}</small>${qBar(x.have, x.need)}</div>${extra}</div>`;
  const outName = (id) => (OUTFIT_BY_ID[id] ? `${OUTFIT_BY_ID[id].icon} ${t(OUTFIT_BY_ID[id].zh)}` : '');
  /** 🔍 12/28 玩家建議「周獎勵物品預覽」：任務獎勵的圖，點一下看大的（造型＝自己穿起來的樣子，可以轉） */
  const qPic = (id) => (OUTFIT_BY_ID[id] || FURNITURE_BY_ID[id] ? `<button type="button" class="qb-pic" data-qpeek="${id}" aria-label="${t('看樣子')}"><img src="/pics/${OUTFIT_BY_ID[id] ? 'o' : 'f'}/${id}.webp" alt=""><i>🔍</i></button>` : '');
  const qPics = (...ids) => `<div class="qb-pics">${ids.map(qPic).join('')}</div>`;
  /** 😊 12/29 臉部造型 12 款都收齊了：還是放一張圖，下面寫「已收齊」（作者「要有圖示 但要顯示我已經收齊」） */
  const nextFace = () => MAKEUP_ORDER.find((id) => !look.outfits.includes(id));
  const faceAllPic = () => qPic('gl_star').replace('<i>🔍</i>', `<em>${t('✔ 已收齊')}</em>`);
  const peekReward = (id) => {
    const o = OUTFIT_BY_ID[id];
    if (!o) return confirmBuy.view({ icon: FURNITURE_BY_ID[id]?.icon, name: FURNITURE_BY_ID[id]?.name, img: `/pics/f/${id}.webp` });
    const spin = (yaw) => wigPicture(id, yaw, o.slot, true);
    confirmBuy.view({ icon: o.icon, name: t(o.zh), img: `/pics/o/${id}.webp`, spin, yaw: outfitYaw(o) });
  };
  const furnName = (id) => (FURNITURE_BY_ID[id] ? `${FURNITURE_BY_ID[id].icon} ${FURNITURE_BY_ID[id].name}` : '');
  /**
   * 🕒 任務本「今天」分頁（作者 11/25，模擬圖 sched_mock.png）：今天的活動時間表
   *   早上營火、中午釣魚大賽、晚上 7～11 點每半小時、9:30 營火時間、守護神出沒、週六日假日活動
   *   結束的變淡、進行中橘色、下一場寫「N 分鐘後」；最下面「👉 帶我去」現在那場。時間從伺服器拿（miniSlots、營火時間）
   */
  function todayHtml(v) {
    const sc = v.sched;
    if (!sc) return [`<div class="dex-note">${t('讀取中⋯')}</div>`, null];
    const now = sc.now;
    const hm = (x) => `${Math.floor(x / 3600) % 24}:${String(Math.floor((x % 3600) / 60)).padStart(2, '0')}`;
    const rows = [];
    for (const st of sc.ev) rows.push({ at: st, len: sc.evLen, icon: '🌠', name: st < 12 * 3600 ? t('早上營火時間') : t('營火時間'), desc: t('流星雨、松果加倍、限定魚和魚王 🐉'), go: 'forest_main' });
    for (const [at, kind] of sc.mini) rows.push({ at, len: sc.miniLen, icon: '', name: MINI_NAME[kind]?.() ?? kind, desc: at < 12 * 3600 || (at > 13 * 3600 && at < 18 * 3600) ? t('週末白天場') : at < 15 * 3600 ? t('中午場') : '', go: kind === 'fish' || kind === 'boat' ? 'lake_dock' : 'forest_main' });
    const xmasOn = isXmas();
    for (const L of LEGENDS) {
      if (L.xmas && !xmasOn) continue;
      const [a, b] = L.hours;
      const allDay = a === 0 && b >= 24;
      rows.push({ at: a * 3600, len: ((b > a ? b : b + 24) - a) * 3600, icon: L.icon, name: t(L.zh), desc: t('偶爾經過，第一次遇見 +{n} 🌰', { n: 20 }), go: L.rooms[0], soft: true, allDay });
    }
    // 🦪 12/18 作者：退水時間也排進今天的時間表（12/25 潮間帶開了才出現）
    if (tideOpen()) for (const H of TIDE_HOURS) rows.push({ at: H * 3600, len: TIDE_MIN * 60, icon: '🦪', name: t('湖畔退水'), desc: t('潮間帶露出來：撬牡蠣、挖貝、翻石頭'), go: 'lake_dock' });
    const h = v.hol ?? {};
    const today = taipeiDay().key;
    const holDef = HOLIDAYS[h.id] ?? (h.next?.day === today ? HOLIDAYS[h.next.id] : null);
    if (holDef) rows.push({ at: HOL_START * 3600, len: (HOL_END - HOL_START) * 3600, icon: holDef.icon, name: t(holDef.zh), desc: t('🎉 假日活動：全營地一起完成目標'), go: 'holiday', soft: true });
    rows.sort((x, y) => (x.allDay ? -1 : y.allDay ? 1 : x.at - y.at));
    const nextAt = rows.filter((r) => !r.allDay && r.at > now).reduce((m, r) => Math.min(m, r.at), Infinity);
    let cur = null;
    const html = rows
      .map((r) => {
        const on = r.allDay || (now >= r.at && now < r.at + r.len);
        const past = !on && now >= r.at + r.len;
        if (on && (!cur || (cur.soft && !r.soft))) cur = r;
        const mins = Math.ceil((r.at - now) / 60);
        const tag = on ? `<span class="qd-tag on">${r.allDay ? t('整天') : t('進行中')}</span>` : r.at === nextAt ? `<span class="qd-tag next">${mins >= 60 ? t('{h} 小時 {m} 分後', { h: Math.floor(mins / 60), m: mins % 60 }) : t('{m} 分鐘後', { m: mins })}</span>` : '';
        return `<div class="qd-row${on ? ' on' : past ? ' past' : ''}"><span class="qd-time">${r.allDay ? t('整天') : `${hm(r.at)}${r.len > 30 * 60 ? `～${hm(r.at + r.len)}` : ''}`}</span><span class="qd-name">${r.icon ? `${r.icon} ` : ''}${r.name}${r.desc ? `<small>${r.desc}</small>` : ''}</span>${tag}</div>`;
      })
      .join('');
    const foot = cur
      ? `<button type="button" class="shop-buy-tent" data-qgo>${t('👉 帶我去：{name}', { name: `${cur.icon ? `${cur.icon} ` : ''}${cur.name}` })}</button>`
      : `<div class="dex-note">${t('現在沒有進行中的活動，時間到了會提醒你 ⏰')}</div>`;
    return [`<div class="dex-note">${t('今天的活動（台灣時間）')}</div><div class="qd-list">${html}</div>${foot}`, cur?.go ?? null];
  }
  /** 📒 12/26 作者：每日、假日兩組 3 題搞混 → 分頁上直接寫還剩幾題（做完打勾） */
  const qLeft = (id, v) => {
    const L = id === 'daily' ? v.daily : id === 'weekly' ? v.weekly : id === 'holiday' && v.hol?.id ? v.hol.tasks : null;
    return L ? L.filter((x) => x.have < x.need).length : null;
  };
  const qLeftTag = (id, v) => {
    const n = qLeft(id, v);
    return n == null ? '' : n ? `<i class="qb-left" title="${t('還有 {n} 題', { n })}">${n}</i>` : id === 'weekly' && v.wkPick ? '<i class="qb-left">🎁</i>' : '<i class="qb-left ok">✔</i>';
  };
  /** 一組剛做完：說清楚另一組還有幾題 */
  const qGroupDone = (done, v) => {
    const has = (k) => done.some(([x, id]) => x === k && id !== HOL_MAZE_TASK.id);
    const [d, h] = [qLeft('daily', v), qLeft('holiday', v)];
    const say = has('h') && h === 0 ? (d ? t('🎉 假日任務都做完了！📅 每日任務還有 {n} 題', { n: d }) : t('🎉 假日任務都做完了！')) : has('d') && d === 0 ? (h ? t('📅 每日任務都做完了！🎉 假日任務還有 {n} 題', { n: h }) : t('📅 每日任務都做完了！')) : null;
    if (say) setTimeout(() => hud.toast(say, 5000), 1500);
  };
  async function openQuest(tab = questTab) {
    if (!net.online) return hud.toast(t('連上伺服器才能看任務'));
    const v = await net.request('questInfo', {});
    if (!v?.ok) return;
    setPickDot(v.wkPick);
    questTab = tab;
    questOpen = true;
    const tabs = [['newbie', t('🌱 新手')], ['daily', t('📅 每日')], ['weekly', t('🗓️ 每週')], ['holiday', t('🎉 假日')], ['today', t('🕒 今天')]];
    let body = '';
    let goNow = null;
    if (tab === 'today') [body, goNow] = todayHtml(v);
    else if (tab === 'newbie') {
      const st = ritual?.introStatus?.() ?? { done: 0, total: 3 };
      // 作者 11/22：不是新來的玩家（沒在做新手小任務）一律算完成
      // 🌱 12/9 作者：新手 7 天禮也放在這一頁（第幾天上線就送，不用連續）
      const nbList = v.nb ? `<div class="dex-note">${t('🎁 新手 7 天禮：來營地的第幾天就送（不用連續），已經來了 {d} 天', { d: Math.min(v.nb.d, NB_DAYS) })}</div>${Object.entries(NB_GIFTS).map(([day, g]) => `<div class="qb-rew${v.nb.d >= Number(day) ? ' ok' : ''}">${t('第 {n} 天', { n: day })}：<b>${g.icon} ${t(g.zh)}</b>${v.nb.d >= Number(day) ? ' ✔' : ''}</div>`).join('')}` : '';
      body = st.done >= st.total || !ritual?.kidMode
        ? `<div class="qb-big">🌱 ${t('新手任務全部完成！')}</div><div class="dex-note">${t('接下來每天看「📅 每日」，每週看「🗓️ 每週」')}</div>`
        : `<div class="qb-q"><span class="qb-ic">🌱</span><div class="qb-t"><b>${t('新手小任務')}</b><small>${st.done}／${st.total}</small>${qBar(st.done, st.total)}</div></div><button type="button" class="shop-buy-tent" data-qintro>${t('👉 繼續新手任務')}</button>`;
      body += nbList;
    } else if (tab === 'daily') {
      const rows = v.daily.map((x) => qRow(DAILY_BY_ID[x.id], x, x.have >= x.need ? qStamp(true) : `${qStamp(false, `+${DAILY_GAIN}🌰`)}${v.swapped ? '' : `<button type="button" class="qb-swap" data-qswap="${x.id}" title="${t('換一題')}">🔄</button>`}`)).join('');
      const stamps = Array.from({ length: v.stampNeed }, (_, i) => `<span class="qb-mini${i < v.stamps ? ' ok' : ''}"></span>`).join('');
      body = `<div class="dex-note">${t('今天的 3 題・每題 +{n} 🌰；3 題都做完送今天的造型，再蓋 1 個章', { n: DAILY_GAIN })}${v.swapped ? '' : `・${t('🔄 每天可以換 1 題')}`}</div>${rows}
        <div class="qb-rew${v.dailyDone ? ' ok' : ''}">🎁 ${t('做完 3 題')}：${look.outfits.includes(v.dailyOutfit) && !v.dailyDone ? `<b>🌰 ${DAILY_DUP_PC}</b><small class="qb-dup">${t('（今天的造型你已經有了）')}</small>` : `<b>${outName(v.dailyOutfit)}</b>`}${v.dailyDone ? ' ✔' : ''}${qPics(v.dailyOutfit)}</div>
        <div class="dex-note">${t('📍 這個月集章 {n}／{need}', { n: Math.min(v.stamps, v.stampNeed), need: v.stampNeed })}・${v.stampGot ? t('這個月已經集滿了 🎉') : t('集滿送 🏆 金獎盃')}</div><div class="qb-stamps">${stamps}</div>`;
    } else if (tab === 'weekly') {
      const rows = v.weekly.map((x) => qRow(WEEKLY_BY_ID[x.id], x, qStamp(x.have >= x.need, t('章')))).join('');
      const n = v.weekly.filter((x) => x.have >= x.need).length;
      body = `<div class="dex-note">${t('這週的 5 題（星期一換新）・已完成 {n}／5', { n })}</div>${rows}
        <div class="qb-rew${v.weeklyGot.plant ? ' ok' : ''}">🎁 ${t('做完 {k} 題', { k: WEEKLY_PLANT_AT })}：<b>${furnName('q_plant')}</b>${v.weeklyGot.plant ? ' ✔' : ''}${qPics('q_plant')}</div>
        ${v.baitOn ? `<div class="qb-rew${v.weeklyGot.bait ? ' ok' : ''}">🎁 ${t('做完 {k} 題', { k: WEEKLY_BAIT_AT })}：<b>${t('🐟 魚飼料 1 包')}</b>${v.weeklyGot.bait ? ' ✔' : ''}</div>` : ''}
        <div class="qb-rew${v.weeklyGot.all ? ' ok' : ''}">🎁 ${t('做完 5 題')}：<b>${t('三選一')}</b>（${outName(v.weeklyOutfit)}／${outName(nextFace()) || `😊 ${t('臉部造型')} ${t('✔ 已收齊')}`}／🌰 ${WEEKLY_DUP_PC}）＋${v.wkTro?.give ? furnName(v.wkTro.give) : `🌰 ${v.wkTro?.pc ?? 10}`}＋${t('3 個章')}${v.weeklyGot.all ? ' ✔' : ''}<div class="qb-pics">${qPic(v.weeklyOutfit)}${nextFace() ? qPic(nextFace()) : faceAllPic()}${qPic(v.wkTro?.give)}</div>${v.wkPick ? `<button type="button" class="shop-buy-tent qb-pick nudge-dot" data-wkpick>${t('🎁 挑獎勵')}</button>` : ''}</div>
        ${v.wkTro ? `<div class="dex-note qb-tro">${t('🏅 已經全勤 {n} 週', { n: v.wkTro.n })}${v.wkTro.next ? `・${t('累積 {at} 週升級：{name}', { at: v.wkTro.next.at, name: furnName(v.wkTro.next.id) })}` : ''}</div>` : ''}
        <div class="dex-note">${t('🏆 同一類任務做完 {n} 題，送那一類的達人獎盃（可以擺在「獎盃展示牆」）', { n: v.catAt })}</div>
        <div class="qb-cats">${Object.entries(CAT_TROPHY).map(([c, id]) => `<span class="qb-cat${(v.cats[c] ?? 0) >= v.catAt ? ' ok' : ''}">${CAT_ICON[c] ?? '🏆'} ${t(CAT_NAME[c])} ${Math.min(v.cats[c] ?? 0, v.catAt)}/${v.catAt}</span>`).join('')}</div>`;
    } else {
      const h = v.hol ?? {};
      const def = HOLIDAYS[h.id];
      if (!def) {
        const nx = h.next && HOLIDAYS[h.next.id];
        const [, mm, dd] = (h.next?.day ?? '').split('-').map(Number);
        // 🧭 12/21 迷宮加碼題整天都算：活動時間外也列出來
        const mzRow = (h.bonus ?? []).map((b) => qRow({ icon: HOL_MAZE_TASK.icon, zh: HOL_MAZE_TASK.zh }, b, qStamp(b.have >= b.need, `+${HOL_TASK_GAIN}🌰`))).join('');
        body = `${mzRow}<div class="qb-big">🎉 ${t('現在沒有假日活動')}</div><div class="dex-note">${nx ? t('下一場：{m}/{d} {h}:00 {icon} {name}', { m: mm, d: dd, h: HOL_START, icon: nx.icon, name: t(nx.zh) }) : ''}</div><div class="dex-note">${t('週六、週日 10:00～18:00 有全營地一起完成的主題活動，做完拿主題獎盃和小家具。')}</div>`;
      } else {
        const left = Math.max(1, Math.round(h.endIn / 60000));
        const rows =
          def.tasks.map((q, i) => qRow({ icon: q.icon, zh: q.zh }, h.tasks[i], qStamp(h.tasks[i].have >= h.tasks[i].need, `+${HOL_TASK_GAIN}🌰`))).join('') +
          // 🧭 12/20 加碼題：走出迷霧迷宮（不算在 3 題裡）
          (h.bonus ?? []).map((b) => qRow({ icon: HOL_MAZE_TASK.icon, zh: HOL_MAZE_TASK.zh }, b, qStamp(b.have >= b.need, `+${HOL_TASK_GAIN}🌰`))).join('');
        const steps = h.steps.map((s, i) => `${s} ${i === h.steps.length - 1 ? '🏆' : '🎁'}${h.got[i] ? '✔' : ''}`).join(' ・ ');
        body = `<div class="qb-hero qb-${h.id}"><b>${def.icon} ${t(def.zh)}</b><small>${t('還有 {h} 小時 {m} 分', { h: Math.floor(left / 60), m: left % 60 })}${h.peak ? `・${t('⏰ 整點小高潮中！')}` : ''}</small></div>
          <div class="qb-camp"><b>🌍 ${t(def.goal.zh, { n: h.goal })}</b>${qBar(h.n, h.goal)}<div class="qb-ms"><span>${Math.min(h.n, h.goal)}／${h.goal}</span><span>${steps}</span></div></div>
          ${rows}
          <div class="qb-rew${h.all ? ' ok' : ''}">🎁 ${t('3 題都做完')}：<b>${furnName(def.furn)}</b>${h.all ? ' ✔' : ''}<br>🏆 ${t('全營地達到 {n}：有參加的人都拿 {name}', { n: h.goal, name: furnName(def.trophy) })}<br><small>${t('中間每達到一段，有參加的人 +{g} 🌰', { g: HOL_STEP_GAIN })}</small>${
            !h.got[h.steps.length - 1]
              ? `<br><small>${t('全營地達成後才來也沒關係：再幫忙 {k} 次一樣送獎盃', { k: h.late })}</small>`
              : h.lateHave === -1
                ? `<div class="qb-late ok">${t('🏆 你已經拿到「{name}」了 ✔', { name: furnName(def.trophy) })}</div>`
                : `<div class="qb-late">${t('🏆 全營地已經達成了！現在一起幫忙 {k} 次，也送你「{name}」（{have}／{k}）', { k: h.late, have: h.lateHave, name: furnName(def.trophy) })}</div>`
          }</div>
          <div class="qb-peak">${t(def.peak)}</div>`;
      }
    }
    modal.open(
      t('📒 任務本'),
      `<div class="shop-tabs qb-tabs">${tabs.map(([id, l]) => `<button type="button" class="${id === tab ? 'on' : ''}" data-qtab="${id}">${l}${qLeftTag(id, v)}</button>`).join('')}</div>${body}`,
      (b) => {
        for (const btn of b.querySelectorAll('[data-qtab]')) btn.addEventListener('click', () => openQuest(btn.dataset.qtab));
        for (const p of b.querySelectorAll('[data-qpeek]')) p.addEventListener('click', () => peekReward(p.dataset.qpeek));
        b.querySelector('[data-qintro]')?.addEventListener('click', () => (modal.close(), ritual?.open()));
        // 🕒 今天：帶我去現在那場
        b.querySelector('[data-qgo]')?.addEventListener('click', () => {
          if (!goNow) return;
          if (goNow === 'holiday') return openQuest('holiday');
          modal.close();
          if (goNow === roomMgr.current.id) hud.toast(t('你已經在這裡了 👍'));
          else hud.onGo(goNow);
        });
        b.querySelector('[data-wkpick]')?.addEventListener('click', () => weekPick.open(v.wkPick)); // 🎁 12/9
        for (const btn of b.querySelectorAll('[data-qswap]'))
          btn.addEventListener('click', async () => {
            const r = await net.request('questSwap', { id: btn.dataset.qswap });
            if (r?.ok) openQuest('daily');
            else hud.toast(r?.reason === 'used' ? t('今天已經換過了') : t('現在換不了'));
          });
      },
    );
  }
  document.getElementById('quest-chip')?.addEventListener('click', () => openQuest(questTab));
  // 🎉 假日活動：進來時看一下有沒有在辦，有的話任務按鈕亮起來、提示一次、任務本直接開「🎉 假日」
  const holCheck = async () => {
    if (!net.online) return;
    const v = await net.request('questInfo', {});
    const h = v?.hol;
    const def = h && HOLIDAYS[h.id];
    document.getElementById('quest-chip')?.classList.toggle('hol-on', !!def);
    if (!def) return;
    questTab = 'holiday';
    const k = `cozy-hol-seen`;
    try {
      if (localStorage.getItem(k) === `${new Date().toDateString()}:${h.id}`) return;
      localStorage.setItem(k, `${new Date().toDateString()}:${h.id}`);
    } catch {
      /* ignore */
    }
    hud.toast(t('🎉 今天是「{icon} {name}」！點上方「📒 任務 → 🎉 假日」看看大家的進度', { icon: def.icon, name: t(def.zh) }), 7000);
  };
  setTimeout(holCheck, 9000);
  setInterval(holCheck, 5 * 60000);
  net.on('holStep', ({ id, last, n }) => {
    const def = HOLIDAYS[id];
    if (!def) return;
    hud.toast(last ? t('🏆 全營地一起達到 {n} 了！有參加的人都拿到「{name}」', { n, name: FURNITURE_BY_ID[def.trophy]?.name ?? '' }) : t('🎉 全營地一起達到 {n}！有參加的人 +{g} 🌰', { n, g: HOL_STEP_GAIN }), 6000);
    audio.sfx?.('bell');
  });
  net.on('holGold', ({ name, kind }) => hud.toast(kind === 'xbig' ? t('🎁 {name} 拿到聖誕樹下的大禮物了！', { name }) : t('🌟 {name} 找到大金蛋了！', { name }), 4500));
  net.on('holGoldShow', ({ kind } = {}) => hud.toast(kind === 'xbig' ? t('🎁 大聖誕樹下冒出一個大禮物！先拿到的 +20 🌰') : t('🌟 這附近藏了一顆大金蛋！先找到的 +20 🌰'), 5000));

  // ---------- 🎄 12/24～27 聖誕 4 天活動（規則在 src/game/xmasEvent.js） ----------
  /** 伺服器給的：{ i: 4 天活動第幾天（-1＝不是）, box: 今天樹下有沒有禮物盒, opened, streak: 連續幾天, need: 3, left: 之後還有幾天, hasRod, snow } */
  let xev = null;
  // 🎁 12/17 作者：上線沒看到任何拆禮物的資訊 → 還沒拆就跳提示（每天一次）＋上方一顆會發亮的「🎁 拆禮物」，按了自己走過去；拆完就收起來
  let xevChip = null;
  const kidBusy = () => !!(ritual?.newbie && ritual.active && ritual.task?.kid);
  /** 12/22 作者「延後」：新手任務還在做就等做完，做完再過 sec 秒才提示（剛做完那 30 秒已經有帳篷、圖鑑、明天見）；不是新手就馬上 */
  const afterKid = (sec, fn, waited = false) => {
    if (kidBusy()) return void setTimeout(afterKid, 3000, sec, fn, true);
    if (waited) setTimeout(fn, sec * 1000);
    else fn();
  };
  let xevToldDay = '';
  const goXevBox = () => {
    xevChip?.classList.remove('tip-glow');
    // 🐛 12/19 作者「按帶我去人物有走，但沒領到」：從昨天一直開著遊戲的人，畫面還是「昨天拆過了」→ 樹下的盒子藏起來、走到了也不會拆
    //   出發前先跟伺服器拿今天的狀態，盒子就會出現
    if (net.online) net.request('xevInfo').then((v) => v?.ok && applyXev(v));
    if (roomMgr.current.id !== 'forest_main') {
      shopPanel.close();
      stopBuild();
      roomMgr.switchTo('forest_main', switchOnServer);
    }
    autoWalk = { kind: 'xbox', best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
    input.markActive();
  };
  const xevNudge = (on) => {
    if (!on) {
      xevChip?.remove();
      xevChip = null;
      return;
    }
    if (!xevChip) {
      xevChip = document.createElement('button');
      xevChip.type = 'button';
      xevChip.className = 'xev-chip tip-glow';
      xevChip.textContent = t('🎁 拆禮物');
      xevChip.addEventListener('click', goXevBox);
      document.getElementById('ui').append(xevChip);
    }
    xevChip.classList.toggle('tip-glow', !kidBusy());
    const d = taipeiDay().key;
    if (xevToldDay === d) return;
    xevToldDay = d;
    setTimeout(afterKid, 2500, 60, () => {
      // 12/22 新手任務還在做：先不提示（畫面上不要有兩個「帶我去」），做完 1 分鐘後再說
      if (!xevChip) return; // 等的時候已經拆了
      xevChip.classList.add('tip-glow');
      const el = hud.toast(xev?.hasRod ? t('🎄 大聖誕樹下有你今天的禮物，還沒拆喔！') : t('🎄 營火廣場的大聖誕樹下，有你的聖誕禮物！拆開送「🎄 拐杖糖聖誕釣竿」'), 8000);
      if (!el) return;
      el.classList.add('wrap');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-btn';
      b.textContent = t('👉 帶我去');
      b.addEventListener('click', () => {
        el.remove();
        goXevBox();
      });
      el.append(b);
    });
  };
  // ⛄ 12/18 作者：堆雪人那幾天（12/23～12/25）一上線就提示（每天一次）＋「帶我去」自己走到雪人旁邊
  let snowToldDay = '';
  const goSnow = () => {
    if (roomMgr.current.id !== 'forest_main') {
      shopPanel.close();
      stopBuild();
      roomMgr.switchTo('forest_main', switchOnServer);
    }
    autoWalk = { kind: 'snow', best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
    input.markActive();
  };
  const snowNudge = (s) => {
    if (!s?.on || s.build === false) return;
    const done = s.stage >= (s.steps?.length ?? 3);
    if (done ? !s.touch : !(s.left > 0)) return; // 堆好了又摸過、今天堆夠了：不吵
    const d = taipeiDay().key;
    if (snowToldDay === d) return;
    snowToldDay = d;
    setTimeout(afterKid, 7000, 120, () => {
      // 新手任務做完 2 分鐘後再說
      const el = hud.toast(done ? t('⛄ 大雪人堆好了！去祈福處旁邊摸摸它 +10 🌰') : s.rush ? t('⛄ 最後衝刺！大雪人還差 {left} 下，今晚每堆一下算 {mul} 下', { left: Math.max(0, (s.steps?.at(-1) ?? 0) - s.n), mul: SNOWMAN.rushMul }) : t('⛄ 12/23～12/25 大家一起在祈福處旁邊堆大雪人！每完成一段，有參加的人 +10 🌰（每人每天可以堆 {n} 下）', { n: SNOWMAN.dayCap }), 9000);
      if (!el) return;
      el.classList.add('wrap');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-btn';
      b.textContent = t('👉 帶我去');
      b.addEventListener('click', () => {
        el.remove();
        goSnow();
      });
      el.append(b);
    }); // 拆禮物的提示先跳（2.5 秒），這個晚一點
  };
  // 🐛 12/19：過了半夜 12 點還開著遊戲 → 自動拿今天的禮物狀態（盒子重新出現、右上「🎁 拆禮物」亮起來）
  setInterval(() => {
    if (!net.online || !xev?.today || xev.today === taipeiDay().key) return;
    net.request('xevInfo').then((v) => v?.ok && applyXev(v));
  }, 60000);
  const applyXev = (v) => {
    if (!v) return;
    xev = v;
    forest.xevBox.set(!!v.box && !v.opened);
    xevNudge(!!v.box && !v.opened);
    forest.snowman.set(v.snow);
    snowNudge(v.snow);
    if (v.hasRod && !look.rods?.includes('xmas')) look.rods = [...(look.rods ?? []), 'xmas'];
  };
  const xevLive = () => !!xev && (xev.box || xev.i >= 0 || !!xev.snow);
  // ⚠️ 12/6 檢查聖誕活動時發現：xev 只在登入、換房間時更新 → 12/16 晚上一直在線上的人，過了半夜也看不到 12/17 的禮物盒；
  //    昨天拆過的人隔天也不會冒新盒子、12/25 的雪人也不會出來。活動前後（12/16～1/7）每 2 分鐘問一次伺服器
  setInterval(() => {
    const d = taipeiDay().key;
    if (net.online && d >= '2026-12-16' && d <= '2027-01-07') net.request('xevInfo').then((r) => r?.ok && applyXev(r));
  }, 2 * 60000);
  /** 連續天數的小格子（3 格）：拆到 🎁、還沒 ❔ */
  const xevDaysHtml = (v) =>
    `<div class="xev-days">${Array.from({ length: v.need ?? 3 }, (_, i) => `<div class="xev-day${i < v.streak ? ' xev-got' : ''}${i === v.streak - 1 ? ' xev-now' : ''}"><i>${i < v.streak ? '🎁' : '❔'}</i><small>${t('第 {n} 天', { n: i + 1 })}</small></div>`).join('')}</div>`;
  /** 🎁 某一天的禮物有哪些：[{ icon, name }] */
  const xevGiftList = (day, gain) => {
    const g = XEV_GIFTS[day] ?? {};
    return [
      { icon: '🌰', name: t('{n} 松果', { n: gain ?? XEV_BOX_GAIN + (g.pc ?? 0) }) },
      ...Object.entries(g.bk ?? {}).map(([id, n]) => ({ icon: GATHER_BY_ID[id]?.icon ?? '', name: `${t(GATHER_BY_ID[id]?.zh ?? id)} ×${n}` })),
      ...(g.furn ? [{ icon: FURNITURE_BY_ID[g.furn]?.icon ?? '🪑', name: FURNITURE_BY_ID[g.furn]?.name ?? '' }] : []),
    ];
  };
  /** 日曆格（作者 11/28）：12/17～27 每天一格，格子裡是那天的禮物；拆過 ✓、今天亮框、錯過的淡掉 */
  const xevCalHtml = (v) =>
    `<div class="xev-cal">${boxDays()
      .map((day, i) => {
        const list = xevGiftList(day);
        const icon = (list[1] ?? list[0]).icon; // 格子上畫當天的小禮物（只有松果的日子畫 🌰）
        const got = v.cal?.[i];
        const cls = got ? ' xev-got' : day < v.today ? ' xev-miss' : day === v.today ? ' xev-now' : '';
        return `<div class="xev-cell${cls}" title="${day.slice(5).replace('-', '/')}：${list.map((x) => `${x.icon} ${x.name}`).join('、')}"><i>${icon}</i><small>${day.slice(5).replace('-', '/')}</small></div>`;
      })
      .join('')}</div>`;
  actions.onXevBox = async () => {
    const face = Math.atan2(forest.xevBox.pos.x - player.position.x, forest.xevBox.pos.z - player.position.z);
    if (!actions.perform('pick', 1.25, face)) return hud.toast(t('先站起來（或收起釣竿）再拆禮物喔')); // 12/19：以前坐著、拿著東西時按了沒反應
    if (!net.online) return hud.toast(t('連上伺服器才能拆'));
    const res = await net.request('xevBox');
    if (!res?.ok) {
      if (res?.reason === 'opened') applyXev(res);
      return hud.toast(res?.reason === 'opened' ? t('今天的禮物拆過了，明天再來 🎄') : res?.reason === 'far' ? t('再靠近一點') : t('沒拆成，再試一次吧'));
    }
    forest.xevBox.open();
    xev = res;
    xevNudge(false); // 🎁 12/17：拆完右上的「拆禮物」就收起來（明天再出現）
    for (const [id, c] of Object.entries(res.bk ?? {})) {
      basket[id] = c;
      gdex.add(id);
    }
    if (res.rod) {
      look.rods = [...new Set([...(look.rods ?? []), 'xmas'])];
      look.rodX = true; // 🎄 伺服器已經幫他套上聖誕外觀
      applyWear();
    }
    audio.sfx('bell');
    const n = Math.min(res.streak, res.need);
    setTimeout(() => {
      modal.open(
        res.rod ? t('🎄 聖誕禮物：拐杖糖聖誕釣竿！') : t('🎁 聖誕禮物'),
        `<div class="xev-open">
          <div class="xev-gain">${xevGiftList(res.today, res.gain).map((x) => `<span>${x.icon} ${x.name}</span>`).join('')}</div>
          ${res.furn ? `<div class="dex-note">${t('🪑 家具放進背包了，回帳篷按「🛠️ 布置」擺出來')}</div>` : ''}
          ${xevCalHtml(res)}
          ${res.need > 1 && !res.hasRod ? xevDaysHtml({ ...res, streak: n }) : ''}
          ${
            res.rod
              ? `<div class="xev-rod">${t('🎣 送你「🎄 聖誕外觀」！已經幫你套上：釣竿變成紅白拐杖糖，小燈泡會閃、浮標也變聖誕色，大家都看得到。你原本釣竿的加成照舊；想換回原本的樣子，到「🎒 背包 → 👕 衣櫃 → 🎣 釣竿」關掉就好')}</div>`
              : res.hasRod
                ? `<div class="dex-note">${t('🎄 每天的禮物都不一樣（點格子看），明天再來拆')}</div>`
                : res.streak + res.left < res.need
                  ? `<div class="dex-note">${t('剩下的天數不夠連續 {need} 天了 🥲 每天的禮物還是可以拆（到 12/27）', { need: res.need })}</div>`
                  : `<div class="dex-note">${t('已經連續 {n}／{need} 天。明天記得再來拆，連續 {need} 天送「🎄 拐杖糖聖誕釣竿」（中間斷掉要重新算，不賣）', { n, need: res.need })}</div>`
          }
        </div>`,
      );
      // 點日曆格：看那天送什麼（手機沒有滑鼠移上去的提示）
      document.querySelectorAll('.xev-cell').forEach((c) => c.addEventListener('click', () => hud.toast(c.title, 3000)));
    }, 900);
  };
  let snowBusy = false;
  actions.onSnowPush = async () => {
    if (snowBusy) return;
    const face = Math.atan2(forest.snowman.pos.x - player.position.x, forest.snowman.pos.z - player.position.z);
    if (!actions.perform('snow', 1.6, face)) return; // ⛄ 12/21 堆雪人專用動作（推雪球→拍拍）
    if (!net.online) return hud.toast(t('連上伺服器才能一起堆'));
    const stageBefore = forest.snowman.state?.stage ?? null;
    snowBusy = true;
    setTimeout(() => (snowBusy = false), 1500);
    const res = await net.request('snowPush');
    if (res?.left != null) forest.snowman.set({ left: res.left, touch: res.touch });
    if (res?.touched) {
      forest.snowman.set(res);
      audio.sfx('bell');
      return hud.toast(t('⛄ 摸摸大雪人！謝謝你來看它 +{n} 🌰', { n: res.gain }), 4000);
    }
    if (!res?.ok && res?.reason === 'cap') return hud.toast(t('⛄ 今天堆夠 {n} 下了，明天再來（雪人每堆好一段，有參加的人都 +10 🌰）', { n: res.cap ?? SNOWMAN.dayCap }), 4000);
    if (!res?.ok && res?.reason === 'closed') return hud.toast(t('⛄ 堆雪人活動結束了，大雪人會站到 1/6'), 3500);
    if (!res?.ok) return hud.toast(res?.reason === 'cd' ? t('⛄ 休息一下再堆（每 4 秒可以堆一下）') : res?.reason === 'done' ? t('⛄ 雪人已經堆好了！') : res?.reason === 'far' ? t('再靠近雪人一點') : t('還不能堆喔'));
    forest.snowman.set(res);
    audio.sfx('tap');
    // ⛄ 12/21 這一下剛好堆好一段：拍完雙手舉高歡呼
    if (stageBefore != null && res.stage > stageBefore) setTimeout(() => actions.perform('snowCheer', 1.4, face), 1650);
    const goal = res.steps[Math.min(res.stage, res.steps.length - 1)];
    if (res.stage < res.steps.length) hud.toast(t('⛄ 堆了一下！{n}／{goal}（今天還能堆 {left} 下）', { n: res.n, goal, left: res.left ?? 0 }), 1500);
  };
  // 🌅 12/22 開著遊戲過半夜：伺服器補今天的簽到
  net.on('dayGift', ({ pc, gain, streak, daily, lures: lu, nb }) => {
    setCoins(pc, gain);
    if (nb) setNewbie(nb);
    myStreak = streak;
    if (lu) {
      lureBag = lu;
      if (shopPanelRef) shopPanelRef.lureBag = lureBag;
    }
    // 今天有送東西（第 7 天大禮、連續 3 天造型、新手禮）才跳登入卡，平常只說一句、不打斷正在玩的
    if (daily?.ld && (daily.gift || daily.nb?.got || daily.xmas?.got || daily.cny?.got) && actions.state !== 'fish') return showDailyCard(daily, null);
    hud.toast(t('🌅 新的一天！連續第 {d} 天來營地，送你 {n} 顆松果 🌰', { d: streak, n: gain }), 6000);
  });
  net.on('snow', (v) => forest.snowman.set(v));
  // ⛄ 12/18 作者「差一點點時大家合力完成」：B 釣魚、採集、添柴順便幫雪人；A 12/25 晚上 8 點最後衝刺
  net.on('snowHelp', ({ n, cap, total }) => hud.toast(t('⛄ 順便幫大雪人堆了一下！（今天 {n}／{cap}，全營地 {total} 下）', { n, cap, total }), 2500));
  net.on('snowRush', ({ left, mul }) => {
    audio.sfx('bell');
    const el = hud.toast(t('⛄ 最後衝刺！大雪人還差 {left} 下，今晚每堆一下算 {mul} 下，大家快來幫忙！', { left, mul }), 12000);
    if (!el) return;
    el.classList.add('wrap');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-btn';
    b.textContent = t('👉 帶我去');
    b.addEventListener('click', () => {
      el.remove();
      goSnow();
    });
    el.append(b);
  });
  net.on('snowStep', ({ step, who, last }) => {
    audio.sfx('bell');
    const part = [t('身體'), t('頭'), t('帽子和圍巾')][step] ?? '';
    hud.toast(last ? t('⛄ 大雪人堆好了！{who} 個人一起堆的，有參加的人 +10 🌰，雪人會一直站到 1/6', { who }) : t('⛄ 大雪人的{part}堆好了！有參加的人 +10 🌰', { part }), 6000);
  });
  net.on('xevSleighSoon', ({ min }) => hud.toast(t('🛷 再 {n} 分鐘，聖誕老人的雪橇會飛過營火廣場，還會灑禮物下來！', { n: min }), 8000));
  net.on('xevSleigh', () => hud.toast(roomMgr?.current.id === 'forest_main' ? t('🛷 聖誕老人來了！等一下禮物會掉下來，快去撿（每人最多 3 個）') : t('🛷 聖誕老人的雪橇正在營火廣場灑禮物！用「🧭 去哪裡」快過去'), 8000));
  giftPanel.onQuest = () => openQuest('daily');
  // 🎁 12/9 每週任務做完：三選一（本週造型／臉部造型／🌰）
  // 🪤 12/11 水底籠子（ui/CagePanel.js）
  const cagePanel = new CagePanel({ modal, net, hud, audio, layer: () => rooms.lake_dock.cages, found, setCoins, get: () => ({ basket, bagFish }), set: (o) => ({ basket = basket, bagFish = bagFish } = o, o.gdex && (gdex = new Set(o.gdex))) });
  actions.onCage = (s) => cagePanel.open(s);
  setupShrimpGame({ net, hud, audio, actions, player, input, cameraRig, modal, lake: rooms.lake_dock, found, setCoins, get: () => ({ basket }), set: (o) => ((o.basket && (basket = o.basket)), o.gdex && (gdex = new Set(o.gdex)), o.dishes && (dishes = o.dishes), o.cooked && (cooked = new Set(o.cooked))) }); // 🎣 12/12 釣蝦場
  rooms.lake_dock.tidal.refresh = setupTidal({ tipOnce: (k, x) => tipOnce(k, x), net, hud, audio, actions, player, lake: rooms.lake_dock, modal, confirmBuy: () => confirmBuy, coins: () => pinecones, found, markFound: (id) => gdex.add(id), setBasket: (b) => (basket = b), inLake: () => roomMgr?.current?.id === 'lake_dock', tears: () => eggFx.tears(() => player.character, 3000, () => actions.state === 'cry') }).refresh; // 🦪 12/25 潮間帶（ui/TidalUI.js）
  setupEnnichi({ net, hud, audio, actions, modal, setCoins, player, confirmBuy: () => confirmBuy, coins: () => pinecones, nightLayer: () => rooms.lake_dock.nightWater, onCraft: (q) => { if (q.basket) basket = q.basket; if (q.dishes) dishes = q.dishes; if (q.home && myHome) Object.assign(myHome, q.home); } }); // 🏮 營地緣日（ui/EnnichiUI.js）
  net.on('tideFx', ({ id, k }) => {
    // 😭 別人撬牡蠣、挖貝失敗：噴淚
    const r = remotes.get(id);
    if (r && k === 'cry') eggFx.tears(() => (r.group.parent ? r.character : null), 3000, () => r.state === 'cry');
  });
  rooms.lake_dock.nightWater.refresh = setupNightWater({ net, hud, audio, actions, player, remotes, lake: rooms.lake_dock, layer: () => rooms.lake_dock.nightWater, found, setCoins, social, get: () => ({ basket }), set: (o) => (({ basket = basket } = o), o.gdex && (gdex = new Set(o.gdex))) }).refresh; // 🔦 12/11 夜間照水（ui/NightWaterUI.js）
  lampRefresh = setupLampBugs({ net, hud, audio, actions, player, input, remotes, room: rooms.mist_forest, found, setCoins, tipOnce, addBug: (r) => ((basket[r.id] = r.count), (bugBook = r.bugs ?? bugBook), gdex.add(r.id), logToday({ gather: (todayLog.gather ?? 0) + 1 })), hasNet: () => rooms.mist_forest.gather.hasNet, noNet: () => rooms.mist_forest.gather.onNoNet?.(), inRoom: () => roomMgr?.current?.id === 'mist_forest' }).refresh; // 🔦 2/22 晚上照蟲（ui/LampBugUI.js）
  tmap = setupTreasureMap({ net, hud, audio, actions, player, scene, modal, confirmBuy: () => confirmBuy, tipOnce, roomId: () => roomMgr?.current?.id, groundY: (x, z) => Math.max(0, roomMgr?.current?.heightAt?.(x, z) ?? 0), getBasket: () => basket, setBasket: (b) => (basket = b), setHome: (h) => setMyHome(h), frame: bagFrame });
  chickUI = setupChick({
    net, hud, audio, actions, player, remotes, modal,
    popEmoji: (e) => popEmoji(e),
    home: () => rooms.home,
    inHome: () => roomMgr?.current?.id === 'home' && !roomMgr.busy,
    getBasket: () => basket,
    setBasket: (b) => (basket = b),
    myHome: (h) => setMyHome(h),
    pic: (w) => snapshot(`chick|${w}`, () => buildChick(w)),
  });
  eggFest = setupEggFest({
    net, hud, audio, actions, player, scene, modal, tipOnce,
    popEmoji: (e) => popEmoji(e),
    roomId: () => roomMgr?.current?.id,
    busyRoom: () => !roomMgr || roomMgr.busy,
    groundY: (x, z) => Math.max(0, roomMgr?.current?.heightAt?.(x, z) ?? 0),
    setBasket: (b) => (basket = b),
    tell: (x, kind) => nyTell(x, kind), // 提示＋👉 帶我去
  });
  squirrels = setupSquirrels({
    net, hud, audio, actions, player, scene, tipOnce,
    popEmoji: (e) => popEmoji(e),
    roomId: () => roomMgr?.current?.id,
    zone: () => campZone,
    busyRoom: () => !roomMgr || roomMgr.busy || zoneBusy,
    groundY: (x, z) => Math.max(0, roomMgr?.current?.heightAt?.(x, z) ?? 0),
    getBasket: () => basket,
    setBasket: (b) => (basket = b),
    holding: () => !!hand?.holding(),
    roomHas: () => actions.nearFire || ((h) => !!h && h[0] !== '🔦')(roomMgr?.current?.interactHint?.(actions)),
  });
  actions.extraPrompt = () => tmap.prompt() ?? eggFest.prompt() ?? chickUI.prompt() ?? squirrels.prompt();
  parrots = setupParrots({ net, hud, audio, player, remotes, bubbles, modal, confirmBuy: () => confirmBuy, tipOnce, getCoins: () => pinecones, setCoins: (n) => setCoins(n), getBasket: () => basket, setBasket: (b) => (basket = b), roomId: () => roomMgr?.current?.id, frame: bagFrame });
  if (myPt) parrots.setMine(myPt);
  fruitUI = setupFruitTrees({ net, hud, audio, actions, player, room: rooms.mist_forest, camp: rooms.campground, modal, tipOnce, refreshCamp: () => refreshCamp(), inRoom: () => roomMgr?.current?.id === 'mist_forest', took: (r) => { for (const q of r.items) (basket[q.id] = q.count), gdex.add(q.id); if (r.bugs) bugBook = r.bugs; logToday({ gather: (todayLog.gather ?? 0) + 1 }); } });
  setupOctopus({ net, hud, audio, actions, player, lake: rooms.lake_dock, found, setCoins, get: () => ({ basket }), set: (o) => (({ basket = basket } = o), o.gdex && (gdex = new Set(o.gdex))) }); // 🐙🦑 12/12 章魚壺、夜釣（ui/OctopusGame.js）
  const weekPick = new WeekPick({ modal, request: (ev, d) => net.request(ev, d), outfit: (id) => (OUTFIT_BY_ID[id] ? { icon: OUTFIT_BY_ID[id].icon, name: t(OUTFIT_BY_ID[id].zh) } : null), toast: (s) => hud.toast(s), onDone: (view) => (setPickDot(view?.wkPick), questOpen && openQuest('weekly')), peek: (id) => peekReward(id) });
  /** 🔴 12/9 每週獎勵還沒挑：「📒 任務」右上角小紅點（跟好友、其他提醒一樣），挑完就消失 */
  const setPickDot = (p) => document.getElementById('quest-chip')?.classList.toggle('nudge-dot', !!p);
  net.on('joined', () => setTimeout(() => net.request('questInfo', {}).then((v) => v?.ok && setPickDot(v.wkPick)), 3000));
  net.on('quest', ({ done, view }) => {
    if (view) setPickDot(view.wkPick);
    if (view?.wkPick && done?.some(([k]) => k === 'w')) setTimeout(() => weekPick.maybe(view.wkPick), 1200);
    for (const [k, id] of done ?? []) {
      const q = k === 'd' ? DAILY_BY_ID[id] : k === 'h' ? HOL_TASK_BY_ID[id] : WEEKLY_BY_ID[id];
      if (q) hud.toast(t('📒 任務完成：{icon} {name}', { icon: q.icon, name: t(q.zh) }), 3500);
    }
    if (view && done?.length) qGroupDone(done, view);
    if (questOpen && modal.isOpen && fishingUI.el.modalTitle.textContent === t('📒 任務本')) openQuest();
  });
  fishingUI.el.modal.addEventListener('transitionend', () => (spiritOpen = modal.isOpen && spiritOpen));

  net.on('ate', ({ id, dish }) => {
    const d = DISH_BY_ID[dish];
    if (!d) return;
    const burnt = DISH_FX[dish]?.[0] === 'burnt';
    bubbles.show(id === net.id ? 'self' : id, burnt ? `${d.icon}😵💨` : `${d.icon}😋💕`, { emoji: true });
    // 😵 別人吃了黑暗料理：大家都看得到他的臉焦黑 10 分鐘
    if (burnt && id !== net.id) {
      const c = remotes.get(id)?.character;
      c?.setBurnt?.(true);
      setTimeout(() => c?.setBurnt?.(false), BUFF_MS);
    }
  });
  // 👨‍🍳 自己的翻炒：看得到自己（角色那一點沒有被視窗蓋住）才播
  let chefPending = null;
  let chefTimer = 0;
  const seeMe = () => {
    const v = player.mesh.position.clone();
    v.y += 0.7;
    v.project(camera);
    if (v.z > 1) return false;
    const el = document.elementFromPoint(((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight);
    return el === renderer.domElement;
  };
  const chefWatch = () => {
    if (chefTimer) return;
    chefTimer = setInterval(() => {
      if (!chefPending || Date.now() > chefPending.until) {
        chefPending = null;
        clearInterval(chefTimer);
        chefTimer = 0;
        return;
      }
      if (!seeMe()) return;
      const p = chefPending;
      chefPending = null;
      setTimeout(p.play, 250); // 視窗剛關，等一下下再開始
    }, 300);
  };
  net.on('cooked', ({ id, name, dish, n = 1, chef = 0, bake = 0 }) => {
    const d = DISH_BY_ID[dish];
    // 👨‍🍳 2027/1 穿廚師造型煮料理：拿平底鍋翻炒、冒熱氣；穿整套頭上多一個 👨‍🍳✨
    if (chef > 0) {
      const play = () => {
        const ch = id === net.id ? player?.character : remotes.get(id)?.character;
        if (bake) ch?.chefTray?.(bake); // 🥧 12/24 用小烤箱：端出烤盤（不是拿平底鍋）
        else ch?.chefStir?.();
        if (chef === 2) setTimeout(() => bubbles.show(id === net.id ? 'self' : id, '👨‍🍳✨', { emoji: true }), 900);
      };
      // 作者 12/15（選 A）：自己煮的時候料理視窗擋住角色 → 等視窗關掉、看得到自己才翻炒（連煮好幾道只播一次，1 分鐘內有效）
      if (id !== net.id) play();
      else {
        chefPending = { play, until: Date.now() + 60000 };
        chefWatch();
      }
    }
    // 作者 11/22：畫面中間太多別人的消息 → 別人煮了什麼改放左下聊天紀錄（小小一行），不跳在畫面中間
    // 作者 11/23：聊天紀錄不放了，改跑在上方的即時動態（跟釣魚同一條）
    if (d && id !== net.id) lakeNews.push({ kind: 'cook', name, text: t('🍲 {name} 煮了一道{icon} {dish}', { name, icon: d.icon, dish: dishName(d, t) }) + (n > 1 ? ` ×${n}` : '') });
  });
  net.on('dishGift', ({ from, dish, dishes: all, share }) => {
    dishes = all ?? dishes;
    const d = DISH_BY_ID[dish];
    audio.sfx('bell');
    if (share) return hud.toast(t('🥢 {name} 煮了一大鍋{icon} {dish}，分你一份！點「🎒 背包」就能吃', { name: from, icon: d?.icon ?? '', dish: dishName(d, t) }), 6000);
    hud.toast(t('🎁 {name} 送你一份{icon} {dish}！點「🎒 背包」就能吃', { name: from, icon: d?.icon ?? '', dish: dishName(d, t) }), 6000);
  });

  // ---------- 🥕 帳篷前的小菜園 ----------
  let gardenPlot = null;
  async function openGarden(plot) {
    gardenPlot = plot;
    const hid = plot.tent.mine ? undefined : plot.tent.hid;
    // 作者 11/25：選種子時要看得到採集籃裡有幾個 → 打開菜園時順便拿最新的採集籃
    const [res, gi] = await Promise.all([net.request('gardenInfo', { hid }), plot.tent.mine ? net.request('gatherInfo') : null]);
    if (!res?.ok) return hud.toast(t('還沒連上伺服器，等一下再試'));
    if (gi?.ok) basket = gi.basket ?? basket;
    renderGarden(res, plot);
  }
  /**
   * 🥕 菜園（12/19 作者同意改版：「種菜介面＋瓜棚能再優化嗎」）
   *   上方一排摘要（能收幾格、空幾格、瓜棚幾個；說明收進 ❓）→ 一格一張卡片（有瓜棚：上＝棚子上的瓜、下＝地上的菜）
   *   → 點一格，下面跳出這格能做的事（種菜／種瓜／收成／蓋瓜棚／拆瓜棚；朋友的菜園＝澆水）；「☑ 多選」或長按一格可以一次種好幾格
   *   種子分「🥬 蔬菜」「🍈 瓜類」兩頁：沒有瓜棚的格子只看得到蔬菜
   */
  function renderGarden(res, plot, keep = null) {
    const mine = res.mine;
    const skew = (res.now ?? Date.now()) - Date.now();
    const nowS = () => Date.now() + skew;
    const left = (ms) => {
      const m = Math.max(1, Math.ceil(ms / 60000));
      return m >= 60 ? t('{h} 小時 {m} 分', { h: Math.floor(m / 60), m: m % 60 }) : t('{m} 分鐘', { m });
    };
    const N = res.slots.length;
    const trOf = (i) => res.tr?.[i] ?? null; // 🎋 瓜棚還能用幾次（null 沒蓋、0 壞了）
    const vineOf = (i) => res.vine?.[i] ?? null;
    const layer = (i, v) => (v ? vineOf(i) : res.slots[i]);
    const trOpen = isOpen({ from: '2026-12-19' });
    /** 這一層的狀態：empty／grow／ready／ripe（熟透）／night（月光白蘿蔔白天） */
    const stOf = (sl) => {
      if (!sl) return 'empty';
      const c = CROP_BY_ID[sl.c];
      const remain = sl.ready - nowS();
      if (remain > 0) return 'grow';
      if (c?.vine && remain <= -OVERRIPE_MS) return 'ripe';
      if (c?.night && !isNight()) return 'night';
      return 'ready';
    };
    const canWater = (sl) => !mine && sl && stOf(sl) === 'grow' && !sl.iw && (sl.w ?? 0) < WATER_MAX;
    const all = [...Array.from({ length: N }, (_, i) => [i, false]), ...Array.from({ length: N }, (_, i) => [i, true])].filter(([i, v]) => layer(i, v));
    const readyN = mine ? all.filter(([i, v]) => ['ready', 'ripe'].includes(stOf(layer(i, v)))).length : 0;
    const waterN = mine ? 0 : all.filter(([i, v]) => canWater(layer(i, v))).length;
    const emptyG = Array.from({ length: N }, (_, i) => i).filter((i) => !res.slots[i]);
    const emptyV = Array.from({ length: N }, (_, i) => i).filter((i) => trOf(i) > 0 && !vineOf(i));
    const trN = Array.from({ length: N }, (_, i) => i).filter((i) => trOf(i) != null).length;
    // ---- 一層（棚子上 or 地上）的小格 ----
    const layerHtml = (i, v) => {
      const sl = layer(i, v);
      const st = stOf(sl);
      const c = sl && CROP_BY_ID[sl.c];
      if (v && trOf(i) === 0 && !sl) return `<div class="gpv bad"><i>🎋</i>${t('瓜棚壞了')}</div>`;
      if (!sl) return `<div class="${v ? 'gpv' : 'gpg'} empty"><i>${v ? '🎋' : '🌱'}</i>${v ? t('棚上空著') : t('空著')}</div>`;
      const icon = st === 'ripe' ? (c.vine === 'bitter' ? '🔴' : '🧽') : c.icon;
      const tail = st === 'grow' ? left(sl.ready - nowS()) : st === 'night' ? '🌙' : st === 'ripe' ? t('熟透') : '✓';
      const w = (sl.w ? ` 💧${sl.w}` : '') + (sl.fz ? ' 🌱' : ''); // 🌱 施過魚肥
      return `<div class="${v ? 'gpv' : 'gpg'}${st === 'ready' || st === 'ripe' ? ' rdy' : ''}"><i>${icon}</i><b>${t(c.zh)}</b><small>${tail}${w}</small></div>`;
    };
    const cardHtml = (i) => `<button type="button" class="gp" data-gp="${i}">${trOf(i) != null ? layerHtml(i, true) : ''}${layerHtml(i, false)}</button>`;
    // ---- 上方 ----
    const hen = mine && plot.tent.hens?.length ? `<button type="button" class="g-chip" id="hen-open">🐔 ${t('小肥雞')}</button>` : mine && isOpen({ from: HEN_FROM }) && !plot.tent.hens?.length ? `<button type="button" class="g-chip" id="hen-start">🐔 ${t('養小肥雞')} 🌰${COOP_PRICE}</button>` : '';
    const sum = mine
      ? `<div class="g-sum"><button type="button" class="g-go" id="garden-harvest-all" ${readyN ? '' : 'disabled'}>🧺 ${readyN ? t('收成 {n} 格', { n: readyN }) : t('還沒有能收的')}</button><button type="button" id="g-empty" ${emptyG.length + emptyV.length ? '' : 'disabled'}>🌱 ${t('空 {n} 格', { n: emptyG.length + emptyV.length })}</button><span>🎋 ${t('瓜棚 {n}', { n: trN })}</span></div>`
      : `<div class="g-sum"><button type="button" class="g-go" id="garden-water-all" ${waterN ? '' : 'disabled'}>💧 ${waterN ? t('全部澆水（{n} 格）', { n: waterN }) : t('現在沒有能澆的')}</button></div>`;
    const desc = `<div class="dex-note g-desc" hidden>${mine ? t('種子用松果買（越慢長的越貴），種下去等幾小時就能收成，放著不收也不會枯掉。朋友路過可以幫忙澆水，少等 30 分鐘、收成多一個。收成的蔬菜可以拿去營火旁煮料理，或當手作家具的材料。') + ' ' + t('🎋 竹瓜棚：一個 🌰 {p}，可以收成 {n} 次，用完會壞，拆掉會拿回 1 根竹子，再蓋新的', { p: res.trp ?? 30, n: res.trn ?? 5 }) : t('幫朋友的菜澆水，可以少等 30 分鐘、收成多一個 💧')}</div>`;
    // 🎋 12/21 一鍵拆壞的瓜棚：剩 0 次、上面沒有瓜的
    const brokenTr = mine ? Array.from({ length: N }, (_, i) => i).filter((i) => res.tr?.[i] === 0 && !vineOf(i)).length : 0;
    // 🎋🌱 12/22 一鍵：壞的換新、沒蓋的都蓋、全部施肥
    const slotsN = Array.from({ length: N }, (_, i) => i);
    const newTr = mine && trOpen ? slotsN.filter((i) => trOf(i) == null).length : 0;
    const fertN = mine ? Math.min(res.fert ?? 0, all.filter(([i, v]) => stOf(layer(i, v)) === 'grow' && !layer(i, v).fz).length) : 0;
    const trP = res.trp ?? 30;
    const canTr = (n) => Math.min(n, Math.floor((pinecones ?? 0) / trP));
    const bulk = [
      fertN ? `<button type="button" class="g-chip go" id="g-fertall">🌱 ${t('全部施魚肥 ×{n}', { n: fertN })}</button>` : '',
      brokenTr ? `<button type="button" class="g-chip go" id="g-trbad" ${canTr(brokenTr) ? '' : 'disabled'}>🎋 ${t('壞的換新 ×{n}', { n: canTr(brokenTr) || brokenTr })} 🌰${trP * (canTr(brokenTr) || brokenTr)}</button>` : '',
      newTr > 1 ? `<button type="button" class="g-chip" id="g-trnew" ${canTr(newTr) ? '' : 'disabled'}>🎋 ${t('全部蓋瓜棚 ×{n}', { n: canTr(newTr) || newTr })} 🌰${trP * (canTr(newTr) || newTr)}</button>` : '',
    ].join('');
    const expand = mine && res.next ? `<button type="button" class="gp gp-add" id="garden-expand" ${(pinecones ?? 0) < res.next ? 'disabled' : ''}><i>➕</i>${t('開墾第 {n} 格', { n: N + 1 })}<small>🌰 ${res.next}</small></button>` : '';
    const html = `<div class="g2"><div class="g-top">${hen}<button type="button" class="g-chip" id="g-help">❓ ${t('說明')}</button>${mine ? `<button type="button" class="g-chip" id="g-multi">☐ ${t('多選')}</button>` : ''}${brokenTr ? `<button type="button" class="g-chip bad" id="g-troff">🎋 ${t('拆掉壞的瓜棚 ×{n}', { n: brokenTr })}</button>` : ''}</div>${desc}${sum}${bulk ? `<div class="g-top g-bulk">${bulk}</div>` : ''}<div class="g-grid">${Array.from({ length: N }, (_, i) => cardHtml(i)).join('')}${expand}</div>${!mine && !all.length ? `<div class="dex-note">${t('菜園現在空空的')}</div>` : ''}<div class="g-sheet" id="g-sheet" hidden></div></div>`;
    modal.open((mine ? t('🥕 我的小菜園') : t('🥕 {name} 的小菜園', { name: plot.tent.name || t('旅人') })) + ` ${N}/${res.max}`, html, (body) => {
      const hid = plot.tent.hid;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const act = (i, pose, dur) => {
        const at = camp.gardenSlotPos(hid, i);
        const face = at ? Math.atan2(at.x - player.position.x, at.z - player.position.z) : null;
        modal.close();
        return actions.perform(pose, dur, face);
      };
      const sheet = body.querySelector('#g-sheet');
      let multi = false;
      const sel = new Set(keep ?? []);
      let tab = 'veg';
      const cards = [...body.querySelectorAll('[data-gp]')];
      body.querySelector('#hen-start')?.addEventListener('click', () => buyHen(plot));
      body.querySelector('#hen-open')?.addEventListener('click', () => openCoop(plot));
      body.querySelector('#g-help')?.addEventListener('click', () => {
        const d = body.querySelector('.g-desc');
        d.hidden = !d.hidden;
      });
      // ---- 下面的動作區 ----
      const cropCells = (vine) => {
        const idx = [...sel].filter((i) => (vine ? trOf(i) > 0 && !vineOf(i) : !res.slots[i]));
        const n = idx.length;
        return CROPS.filter((c) => isOpen(c) && !!c.vine === vine)
          .map((c) => {
            const free = c.vine === 'bitter' ? Math.min(n, basket.bitter_seed ?? 0) : 0; // 🔴 紅色苦瓜籽抵種子
            const cost = c.seed * Math.max(0, n - free);
            return `<button type="button" class="g-crop" data-c="${c.id}" ${(pinecones ?? 0) < cost || !n ? 'disabled' : ''}><i>${smallIcon(c)}</i><b>${t(c.zh)}</b><small>🌰${cost}・${t('{h} 小時', { h: c.hours })}</small><em>${basket[c.id] ?? 0}</em></button>`;
          })
          .join('');
      };
      const drawSheet = () => {
        for (const e of cards) e.classList.toggle('sel', sel.has(Number(e.dataset.gp)));
        const mb = body.querySelector('#g-multi');
        if (mb) mb.textContent = `${multi ? '☑' : '☐'} ${t('多選')}`;
        if (!sel.size) return void (sheet.hidden = true);
        sheet.hidden = false;
        const one = sel.size === 1 ? [...sel][0] : null;
        const btns = [];
        let info = '';
        const canVeg = [...sel].some((i) => !res.slots[i]);
        const canVine = [...sel].some((i) => trOf(i) > 0 && !vineOf(i));
        if (one != null) {
          const i = one;
          for (const v of trOf(i) != null ? [true, false] : [false]) {
            const sl = layer(i, v);
            const st = stOf(sl);
            if (!sl) continue;
            const c = CROP_BY_ID[sl.c];
            const where = trOf(i) != null ? (v ? t('棚上') : t('地上')) : '';
            if (mine && (st === 'ready' || st === 'ripe')) btns.push(`<button type="button" class="p" data-hv="${i}" data-v="${v ? 1 : ''}">🧺 ${t('收')}${where}${c.icon} ${t(c.zh)}</button>`);
            else if (canWater(sl)) btns.push(`<button type="button" class="p" data-wt="${i}" data-v="${v ? 1 : ''}">💧 ${t('澆水')}・${where}${c.icon} ${t(c.zh)}</button>`);
            else if (mine && st === 'grow' && !sl.fz && (res.fert ?? 0) > 0) btns.push(`<button type="button" data-fz="${i}" data-v="${v ? 1 : ''}">🌱 ${t('施魚肥')}・${where}${c.icon}（${t('剩 {n} 包', { n: res.fert })}）</button>`);
            else info += `<div class="g-line">${where}${c.icon} ${t(c.zh)}${sl.fz ? ' 🌱' : ''}：${st === 'grow' ? t('還要 {t}', { t: left(sl.ready - nowS()) }) : st === 'night' ? t('晚上才能收 🌙') : st === 'ripe' ? (c.vine === 'bitter' ? t('熟透了，收成會拿到紅色苦瓜籽') : t('變老絲瓜了，收成會拿到菜瓜布')) : !mine && sl.iw ? t('澆過了 💧') : !mine ? t('可以收成了') : ''}</div>`;
          }
          if (mine && trOpen) {
            const tr = trOf(i);
            if (tr == null) btns.push(`<button type="button" data-trbuy="${i}" ${(pinecones ?? 0) < (res.trp ?? 30) ? 'disabled' : ''}>🎋 ${t('蓋瓜棚')} 🌰${res.trp ?? 30}</button>`);
            else if (!vineOf(i)) btns.push(`<button type="button" data-troff="${i}" class="${tr > 0 ? '' : 'bad'}">${tr > 0 ? t('拆瓜棚（還能收 {k} 次）', { k: tr }) : t('🎋 瓜棚壞了，拆掉')}</button>`);
            else info += `<div class="g-line">🎋 ${t('瓜棚還能收 {n} 次', { n: tr })}</div>`;
          }
        }
        if (mine && !canVine && tab === 'vine') tab = 'veg';
        if (mine && !canVeg && canVine) tab = 'vine';
        const plant = mine && (canVeg || canVine) ? `<div class="g-tabs">${canVeg ? `<button type="button" data-tab="veg" class="${tab === 'veg' ? 'on' : ''}">🥬 ${t('種菜')}</button>` : ''}${canVine ? `<button type="button" data-tab="vine" class="${tab === 'vine' ? 'on' : ''}">🍈 ${t('種瓜')}</button>` : ''}</div><div class="g-crops">${cropCells(tab === 'vine')}</div>` : '';
        const head = one != null ? t('第 {n} 格', { n: one + 1 }) : t('已選 {n} 格', { n: sel.size });
        sheet.innerHTML = `<div class="g-sh-t"><b>${head}</b><button type="button" class="g-x" aria-label="${t('關閉')}">✕</button></div>${info}${btns.length ? `<div class="g-row">${btns.join('')}</div>` : ''}${plant}`;
        sheet.querySelector('.g-x').addEventListener('click', () => (sel.clear(), drawSheet()));
        for (const b of sheet.querySelectorAll('[data-tab]')) b.addEventListener('click', () => ((tab = b.dataset.tab), drawSheet()));
        for (const b of sheet.querySelectorAll('[data-c]')) b.addEventListener('click', () => plantCrop(CROP_BY_ID[b.dataset.c]));
        for (const b of sheet.querySelectorAll('[data-hv]')) b.addEventListener('click', () => harvestOne(Number(b.dataset.hv), !!b.dataset.v));
        for (const b of sheet.querySelectorAll('[data-wt]')) b.addEventListener('click', () => waterOne(Number(b.dataset.wt), !!b.dataset.v));
        for (const b of sheet.querySelectorAll('[data-fz]')) b.addEventListener('click', () => fertOne(Number(b.dataset.fz), !!b.dataset.v));
        for (const b of sheet.querySelectorAll('[data-trbuy]')) b.addEventListener('click', () => buyTrellis(Number(b.dataset.trbuy)));
        for (const b of sheet.querySelectorAll('[data-troff]')) b.addEventListener('click', () => offTrellis(Number(b.dataset.troff)));
        sheet.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      // ---- 點格子：一般＝只選這格；多選＝勾／取消；長按一格＝進入多選 ----
      for (const e of cards) {
        const i = Number(e.dataset.gp);
        let pressT = 0;
        let longed = false;
        e.addEventListener('pointerdown', () => {
          longed = false;
          if (!mine) return;
          clearTimeout(pressT);
          pressT = setTimeout(() => {
            longed = true;
            multi = true;
            sel.add(i);
            drawSheet();
            navigator.vibrate?.(20);
          }, 500);
        });
        const cancel = () => clearTimeout(pressT);
        e.addEventListener('pointerup', cancel);
        e.addEventListener('pointerleave', cancel);
        e.addEventListener('click', () => {
          if (longed) return;
          if (multi) sel.has(i) ? sel.delete(i) : sel.add(i);
          else if (sel.size === 1 && sel.has(i)) sel.clear();
          else (sel.clear(), sel.add(i));
          drawSheet();
        });
      }
      body.querySelector('#g-multi')?.addEventListener('click', () => {
        multi = !multi;
        if (!multi && sel.size > 1) sel.clear();
        drawSheet();
      });
      body.querySelector('#g-empty')?.addEventListener('click', () => {
        multi = true;
        sel.clear();
        for (const i of [...emptyG, ...emptyV]) sel.add(i);
        tab = emptyG.length ? 'veg' : 'vine';
        drawSheet();
      });
      // ---- 動作（跟以前一樣的伺服器請求） ----
      const plantCrop = async (c) => {
        const idx = [...sel].filter((i) => (c.vine ? trOf(i) > 0 && !vineOf(i) : !res.slots[i])).sort((x, y) => x - y);
        if (!idx.length) return;
        const n = idx.length;
        const cost = c.seed * (n - (c.vine === 'bitter' ? Math.min(n, basket.bitter_seed ?? 0) : 0));
        if ((pinecones ?? 0) < cost) return hud.toast(t('松果不夠，還差 {n} 顆 🌰，少勾幾格試試', { n: cost - (pinecones ?? 0) }));
        if (n > 1 && cost > 0 && !(await confirmBuy.ask({ icon: c.icon, name: t('{crop}種子 ×{n}', { crop: t(c.zh), n }), price: cost, coins: pinecones }))) return;
        if (!act(idx[0], 'plant', 1.6)) return;
        for (const k of idx) camp.gardenFx(hid, k, 'dirt');
        audio.sfx('tap');
        await wait(1100); // 挖好土再種下去
        const r = n > 1 ? await net.request('gardenPlantAll', { c: c.id, idx }) : await net.request('gardenPlant', { slot: idx[0], c: c.id });
        if (r?.ok) {
          if (r.basket) basket = r.basket;
          if (r.seedUsed) setTimeout(() => hud.toast(t('🔴 用了 {n} 顆紅色苦瓜籽，省下種子錢', { n: r.seedUsed }), 3500), 4200);
          hud.toast(n > 1 ? t('🌱 {n} 格都種下{icon} {name}了！大約 {h} 小時後收成', { n: r.n ?? n, icon: c.icon, name: t(c.zh), h: c.hours }) : t('🌱 種下{icon} {name}了！大約 {h} 小時後收成', { icon: c.icon, name: t(c.zh), h: c.hours }), 4000);
          refreshCamp();
        } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'trellis' ? t('🎋 苦瓜、絲瓜要先在那一格蓋瓜棚（菜園下面「蓋瓜棚」）') : t('沒種成，再試一次吧'));
      };
      const harvestOne = async (i, v) => {
        if (!act(i, 'pick', 1.25)) return;
        camp.gardenFx(hid, i, 'pull', player.position);
        const r = await net.request('gardenHarvest', { slot: i, v: v ? 1 : 0 });
        if (r?.ok) {
          basket = r.basket;
          const c = CROP_BY_ID[r.got.id] ?? materialOf(r.got.id); // 🟠 熟透的瓜：紅色苦瓜籽、菜瓜布
          await wait(500);
          audio.sfx('bell');
          hud.toast((r.ripe ? t('🟠 熟透了！') : '') + t('🧺 收成了 {icon} {name} ×{n}', { icon: c.icon, name: t(c.zh), n: r.got.n }) + (r.first ? t('（第一次收成 +{g} 🌰）', { g: r.gain }) : ''), 4500);
          if (r.broke) setTimeout(() => hud.toast(t('🎋 這格的瓜棚用壞了，到菜園拆掉再蓋新的'), 5000), 4700);
          await wait(800);
          refreshCamp();
        } else if (r?.reason === 'night') hud.toast(t('🌙 月光白蘿蔔要晚上才能收成喔'));
      };
      const waterOne = async (i, v) => {
        if (!act(i, 'water', 1.8)) return;
        camp.gardenFx(hid, i, 'water');
        const r = await net.request('gardenWater', { hid, slot: i, v: v ? 1 : 0 });
        if (r?.ok) {
          await wait(900);
          audio.sfx('tap');
          hud.toast(t('💧 幫忙澆水了，謝謝你！'));
          refreshCamp();
          if (modal.isOpen) renderGarden(r, plot);
        } else hud.toast(t('現在不能澆水'));
      };
      // 🌱 12/19 施魚肥（保冷箱的魚做的）：這一格少等 1 小時
      const fertOne = async (i, v) => {
        const r = await net.request('gardenFert', { slot: i, v: v ? 1 : 0 });
        if (r?.ok) {
          audio.sfx('tap');
          camp.gardenFx?.(hid, i, 'water');
          hud.toast(t('🌱 施了魚肥，少等 1 小時！'));
          refreshCamp();
          renderGarden(r, plot, [i]);
        } else hud.toast(r?.reason === 'done' ? t('這一格已經施過肥了') : r?.reason === 'none' ? t('沒有魚肥了，到背包「🐟 保冷箱」用魚做') : t('現在不能施肥'));
      };
      const buyTrellis = async (i) => {
        if (!(await confirmBuy.ask({ icon: '🎋', name: t('第 {n} 格的竹瓜棚', { n: i + 1 }), price: res.trp ?? 30, coins: pinecones }))) return;
        const r = await net.request('gardenTrellis', { slot: i });
        if (r?.ok) {
          audio.sfx('bell');
          hud.toast(t('🎋 瓜棚蓋好了！可以種苦瓜、絲瓜了'), 4000);
          renderGarden(r, plot, [i]);
          refreshCamp();
        } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : t('現在不能蓋瓜棚'));
      };
      const offTrellis = async (i) => {
        const r = await net.request('gardenTrellisOff', { slot: i });
        if (r?.ok) {
          basket = r.basket ?? basket;
          audio.sfx('tap');
          hud.toast(t('🎋 拆好了，拿回 1 根竹子（在採集籃）'), 4000);
          renderGarden(r, plot, [i]);
          refreshCamp();
        } else hud.toast(r?.reason === 'busy' ? t('上面還有瓜在長，收成後再拆') : t('現在不能拆'));
      };
      body.querySelector('#g-fertall')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        const r = await net.request('gardenFertAll');
        if (r?.ok) {
          audio.sfx('bell');
          for (const i of slotsN) if ((r.slots[i]?.fz && !res.slots[i]?.fz) || (r.vine?.[i]?.fz && !vineOf(i)?.fz)) camp.gardenFx?.(hid, i, 'water');
          hud.toast(t('🌱 施了 {n} 包魚肥，都少等 1 小時！（剩 {k} 包）', { n: r.n, k: r.fert }), 4000);
          refreshCamp();
          renderGarden(r, plot);
        } else hud.toast(r?.reason === 'none' ? t('沒有魚肥了，到背包「🐟 保冷箱」用魚做') : t('現在不能施肥'));
      });
      const trellisAll = async (which, n) => {
        if (!n || !(await confirmBuy.ask({ icon: '🎋', name: which === 'bad' ? t('壞的瓜棚換新 ×{n}', { n }) : t('竹瓜棚 ×{n}', { n }), price: trP * n, coins: pinecones }))) return;
        const r = await net.request('gardenTrellisAll', { which, n });
        if (r?.ok) {
          basket = r.basket ?? basket;
          audio.sfx('bell');
          hud.toast(which === 'bad' ? t('🎋 換新了 {n} 個瓜棚，拿回 {n} 根竹子（在採集籃）', { n: r.n }) : t('🎋 蓋好 {n} 個瓜棚！可以種苦瓜、絲瓜了', { n: r.n }), 4000);
          renderGarden(r, plot);
          refreshCamp();
        } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : t('現在不能蓋瓜棚'));
      };
      body.querySelector('#g-trbad')?.addEventListener('click', () => trellisAll('bad', canTr(brokenTr)));
      body.querySelector('#g-trnew')?.addEventListener('click', () => trellisAll('new', canTr(newTr)));
      body.querySelector('#g-troff')?.addEventListener('click', async () => {
        const r = await net.request('gardenTrellisOffAll');
        if (r?.ok) {
          basket = r.basket ?? basket;
          audio.sfx('tap');
          hud.toast(t('🎋 拆好 {n} 個壞瓜棚，拿回 {n} 根竹子（在採集籃）', { n: r.n }), 4000);
          renderGarden(r, plot);
          refreshCamp();
        } else hud.toast(t('沒有可以拆的壞瓜棚'));
      });
      body.querySelector('#garden-expand')?.addEventListener('click', async () => {
        if (!(await confirmBuy.ask({ icon: '🌱', name: t('開墾第 {n} 格菜園', { n: N + 1 }), price: res.next, coins: pinecones }))) return;
        const r = await net.request('gardenExpand');
        if (r?.ok) {
          audio.sfx('bell');
          hud.toast(t('🌱 開墾好了！菜園現在有 {n} 格', { n: r.slots.length }), 4000);
          renderGarden(r, plot);
          refreshCamp();
        } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : t('現在不能開墾'));
      });
      body.querySelector('#garden-harvest-all')?.addEventListener('click', async (e) => {
        const ready = [...new Set(all.filter(([i, v]) => ['ready', 'ripe'].includes(stOf(layer(i, v)))).map(([i]) => i))];
        if (!ready.length || !act(ready[0], 'pick', 1.25)) return;
        e.currentTarget.disabled = true;
        for (const i of ready) camp.gardenFx(hid, i, 'pull', player.position);
        const r = await net.request('gardenHarvestAll', {});
        if (r?.ok) {
          basket = r.basket;
          await wait(500);
          audio.sfx('bell');
          const list = Object.entries(r.got).map(([id, n]) => `${(CROP_BY_ID[id] ?? materialOf(id))?.icon ?? '🧺'}×${n}`).join(' ');
          if (r.broke) setTimeout(() => hud.toast(t('🎋 有 {n} 個瓜棚用壞了，到菜園拆掉再蓋新的', { n: r.broke }), 5000), 5200);
          hud.toast(t('🧺 收成了 {n} 格：{list}', { n: r.slots.length, list }) + (r.gain ? t('（第一次收成 +{g} 🌰）', { g: r.gain }) : '') + (r.skipNight ? t('・🌙 月光白蘿蔔晚上再收') : ''), 5000);
          await wait(800);
          refreshCamp();
        } else if (r?.reason === 'night') hud.toast(t('🌙 月光白蘿蔔要晚上才能收成喔'));
      });
      body.querySelector('#garden-water-all')?.addEventListener('click', async (e) => {
        const first = all.find(([i, v]) => canWater(layer(i, v)))?.[0];
        if (first == null || !act(first, 'water', 1.8)) return;
        e.currentTarget.disabled = true;
        for (const [i, v] of all) if (canWater(layer(i, v))) camp.gardenFx(hid, i, 'water');
        const r = await net.request('gardenWaterAll', { hid });
        if (r?.ok) {
          await wait(900);
          audio.sfx('tap');
          hud.toast(t('💧 幫 {n} 格菜澆了水，謝謝你！', { n: r.n }));
          refreshCamp();
          if (modal.isOpen) renderGarden(r, plot);
        } else hud.toast(t('現在不能澆水'));
      });
      if (sel.size) drawSheet();
    });
  }
  // ---------- 🚙 門口擺設：按 E 跳出能做的事（只有一種就直接做） ----------
  const sitYard = (st) => {
    if (remotes.anyNear(st.x, st.z, 0.3)) return hud.toast(t('這個位置有人了'));
    actions.sit({ ...st, yard: true });
    return true;
  };
  /** ↩️ 12/27 主人回覆一則留言（留言本、信箱共用）；空字＝拿掉。回傳錯誤的字，成功回 null */
  async function replyNote(at, text) {
    const r = await net.request('homeNoteRe', { at, text });
    if (r?.ok) {
      audio.sfx('tap');
      hud.toast(text ? t('↩️ 回覆了，對方會收到') : t('🗑️ 刪掉了'), 2500);
      return null;
    }
    return !r ? t('還沒連上伺服器，等一下再試') : r.reason === 'muted' ? t('🔇 你暫時不能說話') : r.reason === 'tooFast' ? t('等一下再試') : t('沒有送出，再試一次');
  }
  net.on('noteRe', ({ name, text } = {}) => {
    audio.sfx('bell');
    hud.toast(t('📖 {name} 回覆了你的留言：「{text}」', { name, text }), 7000); // 📬 信箱裡也有
  });
  function writeYardNote(hid, name) {
    modal.open(t('✉️ 在 {name} 的郵筒留言', { name: name || t('旅人') }), `<div class="dex-note">${t('留一句話給主人（最多 60 字），主人的 📬 信箱會收到')}</div><input class="join-input" id="ynote" maxlength="60" /><div class="outfit-today"><button type="button" id="ynote-go">${t('投進郵筒')}</button></div>`, (body) => {
      const inp = body.querySelector('#ynote');
      inp.addEventListener('keydown', (e) => e.stopPropagation());
      body.querySelector('#ynote-go').addEventListener('click', async () => {
        const r = await net.request('yardNote', { hid, text: inp.value });
        if (r?.ok) {
          modal.close();
          audio.sfx('bell');
          hud.toast(t('✉️ 投進郵筒了'));
        } else hud.toast(r?.reason === 'tooFast' ? t('等一下再留言') : t('沒有送出，再試一次'));
      });
    });
  }
  function putPicnic() {
    const mine = ownedDishes(dishes);
    if (!mine.length) return hud.toast(t('還沒有料理，先去煮一道吧'));
    modal.open(t('🧺 把料理放上野餐桌'), `<div class="dex-note">${t('放上桌的料理，路過的人每天可以拿一份（同一種最多 5 份）')}</div>${mine.map((d) => `<div class="craft-row"><i class="dex-emoji">${dishIcon(d)}</i><div class="craft-info"><b>${dishName(d, t)} ×${dishes[d.id]}</b></div><button type="button" class="mini-btn" data-put="${d.id}">${t('放一份')}</button></div>`).join('')}`, (body) => {
      for (const b of body.querySelectorAll('[data-put]')) {
        b.addEventListener('click', async () => {
          const r = await net.request('picnicPut', { id: b.dataset.put });
          if (r?.ok) {
            dishes = r.dishes;
            audio.sfx('bell');
            hud.toast(t('🧺 放上桌了（桌上 {n} 份）', { n: r.n }));
            putPicnic();
          } else hud.toast(r?.reason === 'other' ? t('桌上已經有別的料理，等大家拿完再放') : r?.reason === 'full' ? t('桌上已經放滿 5 份了') : t('沒有放成功'));
        });
      }
    });
  }
  const vans = createVans({ net, audio, hud, actions, camp: rooms.campground, player, room: () => roomMgr?.current, emoji: (e) => (bubbles.show('self', e, { emoji: true }), net.emoji(e)) }); // 🚐🚃 露營車小餐車、拖車屋露台
  actions.onYard = async (plot, seats, yard) => {
    if (yard.id === 'lantern') return lantern.openRiddle(plot.tent.hid, yard.lan, plot.tent.name); // 🏮 元宵花燈
    if (yard.id === 'market') return market.openStall(plot.tent); // 🛍️ 週末小攤
    if (yard.id === 'fruit_tub') return fruitUI.openTub(plot, yard); // 🌳 木桶果樹
    if (!net.online) return hud.toast(t('連上伺服器才能用'));
    const id = yard.id;
    const u = YARD_USES[id] ?? {};
    const mine = !!plot.tent.mine;
    const hid = plot.tent.hid;
    const owner = plot.tent.name || t('旅人');
    const info = u.use?.includes('picnic') ? await net.request('yardInfo', { hid }) : null;
    const opts = [];
    const sitN = seats.filter((x) => !x.sleep).length;
    let k = 0;
    // 🌳 樹屋鞦韆：坐上去時選盪的力道（3 段）
    if (yard.treeSwing) {
      for (const [lv, label] of [[1, t('🪢 坐上去・輕輕盪')], [2, t('🪢 坐上去・盪高一點')], [3, t('🪢 坐上去・用力盪')]])
        opts.push({
          label,
          fn: () => {
            if (sitYard(seats[0])) (yard.treeSwing.userData.level = lv), actions.onFun?.('swing');
          },
        });
    }
    for (const st of yard.treeSwing ? [] : seats) {
      if (!st.sleep) k++;
      const label = st.star ? t('🌠 躺在露台看星星（位子 {n}）', { n: k }) : st.sleep ? (st.inside ? t('🛏️ 進車裡睡一下') : t('🛏️ 躺下')) : st.driver ? t('🚙 坐駕駛座') : sitN > 1 ? t('🪑 坐第 {n} 個位置', { n: k }) : t('🪑 坐下');
      opts.push({ label, fn: () => sitYard(st) && (st.star ? vans.gaze() : yard.id === 'swing' && actions.onFun?.('swing')) }); // 🪢 雙人鞦韆椅也算盪鞦韆（12/7 稱號）
    }
    for (const use of u.use ?? []) {
      if (use === 'van') opts.unshift(...vans.options(yard, hid, mine));
      else if (use === 'mail') opts.push(mine ? { label: t('📬 打開我的信箱'), fn: () => inbox.open() } : { label: t('✉️ 在郵筒留一句話'), fn: () => writeYardNote(hid, owner) });
      else if (use === 'picnic') {
        if (mine) opts.push({ label: t('🍽️ 把料理放上桌'), fn: putPicnic });
        const pic = info?.picnic;
        if (!mine) {
          if (!pic) opts.push({ label: t('桌上還沒有料理'), off: true });
          else if (pic.took) opts.push({ label: t('今天已經拿過一份了'), off: true });
          else
            opts.push({
              label: t('😋 拿一份{icon} {name}（還有 {n} 份）', { icon: DISH_BY_ID[pic.dish]?.icon ?? '', name: dishName(DISH_BY_ID[pic.dish], t), n: pic.n }),
              fn: async () => {
                const r = await net.request('picnicTake', { hid });
                if (r?.ok) {
                  dishes = r.dishes;
                  audio.sfx('bell');
                  hud.toast(t('😋 拿到一份{icon} {name}！到「📖 圖鑑 → 🍲 料理」可以吃', { icon: DISH_BY_ID[r.dish]?.icon ?? '', name: dishName(DISH_BY_ID[r.dish], t) }), 5000);
                } else hud.toast(r?.reason === 'took' ? t('今天已經拿過一份了') : t('桌上的料理被拿完了'));
              },
            });
        } else if (pic) opts.push({ label: t('桌上現在有 {n} 份{name}', { n: pic.n, name: dishName(DISH_BY_ID[pic.dish], t) }), off: true });
      } else if (use === 'grill') {
        opts.push(
          // 🍖 12/20 作者：別人家門口的烤肉爐也可以烤
          {
            label: mine ? t('🍖 用烤肉爐做料理') : t('🍖 借 {name} 的烤肉爐做料理', { name: owner }),
            fn: () => {
              grillAt = { x: yard.col.x, z: yard.col.z, hid };
              fishingUI.openCreel('cook');
            },
          },
        );
      } else if (use === 'prank') opts.push({ label: t('🎁 打開驚喜箱'), fn: async () => (await net.request('prankBox', { hid }))?.ok || hud.toast(t('盒子剛被打開過，等一下再試')) });
      else if (use === 'flower') opts.push(...(await flowerUI.cartOptions(hid, mine, yard)));
      else if (use === 'bee') opts.push({ label: t('🐝 跟小蜜蜂打招呼'), fn: () => flowerUI.bees(yard) });
      else if (use === 'lion') opts.push({ label: t('🥁 敲鼓，叫舞獅起來'), fn: async () => (await net.request('lionDrum', { hid }))?.ok || hud.toast(t('舞獅還在表演，等一下再敲')) });
      else if (use === 'bike') opts.push({ label: t('🚲 騎上去（營地裡跑比較快）'), fn: () => actions.ride() });
      else if (use === 'canoe') opts.push({ label: t('🛶 划到湖畔碼頭'), fn: () => hud.onGo('lake_dock') });
      else if (use === 'drive') {
        // 12/29 作者：「開車去別的地方」拿掉，要去哪裡自己按「去哪裡」就好
        if (mine) opts.unshift({ label: t('🚙 開車在營區繞'), fn: () => campCar.start(yard, hid) });
      } else if (use === 'cooler' && mine) opts.push({ label: t('🧊 料理保冷箱（看我的料理）'), fn: () => fishingUI.openCreel('cook') });
    }
    const live = opts.filter((o) => !o.off);
    if (opts.length === 1 && live.length === 1) return live[0].fn();
    const y = YARD_BY_ID[id] ?? { icon: yard.icon, zh: yard.name };
    modal.open(
      `${y?.icon ?? ''} ${mine ? t(y?.zh ?? '') : t('{name} 的{item}', { name: owner, item: t(y?.zh ?? '') })}`,
      `<div class="yard-opts">${opts.map((o, i) => `<button type="button" class="mini-btn" data-yo="${i}" ${o.off ? 'disabled' : ''}>${o.label}</button>`).join('')}</div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-yo]')) {
          b.addEventListener('click', () => {
            const o = opts[Number(b.dataset.yo)];
            modal.close();
            o.fn?.();
          });
        }
      },
    );
  };
  // ---------- 🐔 小肥雞（11/27）：菜園面板可以買雞舍；走到雞舍旁按 E 打開 ----------
  const henColorOf = (c) => HEN_COLORS.find((x) => x.id === c) ?? HEN_COLORS[0];
  /** 🐔 作者 11/22：小朋友不知道怎麼養小肥雞 →「帶我去養雞」：傳送到自己家門口，直接打開菜園（最上面就是養雞） */
  async function goHens() {
    if (!myHome?.tent || !myHome.plot) return shopHint();
    modal.close();
    await teleportToPlot(myHome.plot.z, myHome.plot.n);
    let tries = 0;
    const tick = setInterval(() => {
      const plot = roomMgr.current?.id === 'campground' && camp.plots?.find((x) => x.tent?.mine);
      if (plot) {
        clearInterval(tick);
        openGarden(plot);
      } else if (++tries > 20) clearInterval(tick);
    }, 400);
  }
  async function buyHen(plot) {
    const pick = await new Promise((done) => {
      modal.open(
        t('🐔 挑一隻小肥雞'),
        `<div class="dex-note">${t('選毛色（之後還可以再養，最多 {n} 隻）', { n: HEN_MAX })}</div><div class="crop-pick">${HEN_COLORS.map((x) => `<button type="button" class="mini-btn" data-hc="${x.id}">${x.icon} ${t(x.zh)}</button>`).join('')}</div>`,
        (body) => {
          for (const b of body.querySelectorAll('[data-hc]')) b.addEventListener('click', () => done(Number(b.dataset.hc)));
        },
      );
    });
    if (pick == null) return;
    const info = await net.request('henInfo');
    const price = info?.price ?? COOP_PRICE;
    if (!(await confirmBuy.ask({ icon: '🐔', name: info?.hens?.length ? t('再養一隻小肥雞') : t('雞舍＋一隻小肥雞'), price, coins: pinecones }))) return;
    const r = await net.request('henBuy', { c: pick });
    if (r?.ok) {
      audio.sfx('bell');
      hud.toast(t('🐣 小肥雞來了！走到菜園旁邊的雞舍按 E 可以照顧牠'), 5000);
      refreshCamp();
      renderCoop(r, plot);
    } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'later' ? t('11/27 才開放喔') : t('現在不能養'));
  }
  let coopSel = -1;
  let coopMode = 'feed';
  async function openCoop(plot) {
    coopSel = -1;
    const hid = plot.tent.mine ? undefined : plot.tent.hid;
    const res = await net.request('henInfo', { hid });
    if (!res?.ok) return hud.toast(t('還沒連上伺服器，等一下再試'));
    renderCoop(res, plot);
  }
  function renderCoop(res, plot) {
    const mine = res.mine;
    const hm = (ms) => {
      const m = Math.max(1, Math.ceil(ms / 60000));
      return m >= 60 ? t('{h} 小時 {m} 分', { h: Math.floor(m / 60), m: m % 60 }) : t('{m} 分鐘', { m });
    };
    const feedable = Object.keys(basket).filter((id) => basket[id] > 0 && canFeed(materialOf(id))).sort((a, b) => basket[b] - basket[a]).slice(0, 6);
    const totalEggs = res.hens.reduce((a, h) => a + h.eggs, 0);
    const hungry = res.hens.filter((h) => h.fn < FEED_PER_DAY && !(h.wait > 0)).length; // 🌾 現在能餵的有幾隻
    // 🐛 12/6 作者：「一次餵養的按鈕位置很怪會變」→ 原本只有「現在能餵」才出現，等 1 小時的時候不見、下面整個往上跳
    //   → 撿蛋、全部餵一次固定並排一列；不能餵的時候按鈕變灰、寫為什麼
    const soonest = Math.min(...res.hens.filter((h) => h.fn < FEED_PER_DAY && h.wait > 0).map((h) => h.wait));
    // 手機上兩顆並排：字要短、不換行（換行會讓這一列忽高忽低）
    const feedAllTxt = hungry
      ? feedable.length
        ? t('🌾 全部餵（{n} 隻）', { n: hungry })
        : t('🌾 籃子裡沒有菜')
      : Number.isFinite(soonest)
        ? t('⏳ {t}後再餵', { t: hm(soonest) })
        : t('😋 今天都吃飽了');
    // 🐔 作者 11/22：跟菜園一樣一隻一格（一排 2 隻）；點「🍞 餵牠」下面跳出要餵什麼，點名字 ✏️ 改名
    if (!res.hens[coopSel]) coopSel = -1;
    const cell = (h, i) => {
      const col = henColorOf(h.c);
      const full = h.fn >= FEED_PER_DAY;
      const waitTxt = mine && !full && h.wait > 0 ? t('⏳ {t} 後可以再餵', { t: hm(h.wait) }) : '';
      const st = [mine ? t('今天餵 {n}/{m}', { n: h.fn, m: FEED_PER_DAY }) : '', h.next ? t('再餵 {k} 次升級', { k: h.next }) : t('圓滾滾！')].filter(Boolean).join('・');
      const egg = (h.eggIn ? `<small>${t('下一顆蛋：{t}', { t: hm(h.eggIn) })}</small>` : !h.eggs && mine && !full ? `<small>${t('餵牠就會下蛋 🥚')}</small>` : '') + (mine && h.mo ? `<small>${t('🌅 明天早上 6 點下早安蛋')}</small>` : '');
      const nm = escapeHtml(h.nm || t('還沒取名'));
      return `<div class="hcell${h.eggs ? ' has-egg' : ''}${i === coopSel ? ' sel' : ''}">
        ${h.eggs ? `<span class="hc-badge">🥚×${h.eggs}</span>` : ''}${mine && full ? `<span class="hc-full">${t('😋 吃飽了')}</span>` : ''}
        <i>🐔</i>${mine ? `<button type="button" class="hc-nm" data-hedit="${i}">${nm} <small>✏️</small></button>` : `<b class="hc-nm">${nm}</b>`}
        <span class="hc-dots">${t('胖胖')} ${'●'.repeat(h.fat)}${'○'.repeat(3 - h.fat)}</span>
        <small>${col.icon} ${t(col.zh)}・${st}</small>${egg}
        ${waitTxt ? `<small>${waitTxt}</small>` : mine && !full ? `<button type="button" class="mini-btn" data-hsel="${i}">${t('🍞 餵牠')}</button>` : ''}
      </div>`;
    };
    const more = mine && res.hens.length < res.max ? `<div class="hcell empty"><i>🐣</i><b>${t('再養一隻')}</b><button type="button" class="mini-btn" id="hen-more">🌰 ${res.price}</button></div>` : '';
    const sel = res.hens[coopSel];
    const pick =
      mine && sel && coopMode === 'feed' && sel.fn < FEED_PER_DAY && !(sel.wait > 0)
        ? `<div class="garden-pick"><b>${t('🍞 餵「{name}」吃什麼？', { name: escapeHtml(sel.nm || t('還沒取名')) })}</b>${feedable.length ? `<div class="crop-pick">${feedable.map((id) => `<button type="button" class="mini-btn" data-feed="${coopSel}" data-id="${id}">${smallIcon(materialOf(id))} ${t(materialOf(id).zh)} ×${basket[id]}</button>`).join('')}</div>` : `<small>${t('採集籃裡沒有蔬菜或果實可以餵')}</small>`}</div>`
        : mine && sel && coopMode === 'name'
          ? `<div class="garden-pick"><b>${t('✏️ 幫牠取名字')}</b><div class="hen-name"><input type="text" maxlength="8" data-hnm="${coopSel}" value="${escapeHtml(sel.nm)}" placeholder="${t('幫牠取名字')}"><button type="button" class="mini-btn" data-hname="${coopSel}">${t('✏️ 取名')}</button></div></div>`
          : '';
    modal.open(
      (mine ? t('🐔 我的小肥雞') : t('🐔 {name} 的小肥雞', { name: plot.tent.name || t('旅人') })) + ` ${res.hens.length}/${res.max}`,
      `<div class="dex-note">${mine ? t('今天有餵，明天早上 6 點會下一顆🌅早安蛋。白天每餵一次，1 小時後再下一顆（每隻一天 3 次、每次隔 1 小時）。越餵越圓，3 級的一次下 2 顆，偶爾還會下金蛋！') : t('朋友家的小肥雞，看起來吃得很好 🐔')}</div>
       ${
         mine
           ? `<div class="hen-actions">
                <button type="button" class="shop-buy-tent" id="hen-eggs" ${totalEggs ? '' : 'disabled'}>${totalEggs ? t('🥚 撿蛋（{n} 顆）', { n: totalEggs }) : t('🥚 還沒有蛋')}</button>
                <button type="button" class="shop-buy-tent hen-all" id="hen-feedall" ${hungry && feedable.length ? '' : 'disabled'}>${feedAllTxt}</button>
              </div>`
           : ''
       }
       <div class="hen-grid">${res.hens.map(cell).join('')}${more}</div>${pick}`,
      (body) => {
        body.querySelector('#hen-more')?.addEventListener('click', () => buyHen(plot));
        for (const b of body.querySelectorAll('[data-hsel]')) b.addEventListener('click', () => ((coopSel = Number(b.dataset.hsel)), (coopMode = 'feed'), renderCoop(res, plot)));
        for (const b of body.querySelectorAll('[data-hedit]')) b.addEventListener('click', () => ((coopSel = Number(b.dataset.hedit)), (coopMode = 'name'), renderCoop(res, plot)));
        body.querySelector('#hen-feedall')?.addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          const r = await net.request('henFeedAll');
          if (!r?.ok) return hud.toast(r?.reason === 'noFood' ? t('採集籃裡沒有蔬菜或果實可以餵') : t('現在沒有可以餵的小肥雞'));
          basket = r.basket ?? basket;
          audio.sfx('tap');
          hud.toast(r.up ? t('🐔 餵了 {n} 隻，有一隻變圓了！胖胖 {k} 級', { n: r.fed, k: r.up }) : t('🐔 餵了 {n} 隻，大家吃得好開心 💕・1 小時後下蛋', { n: r.fed }), 3500);
          refreshCamp(); // 🌅 12/6：雞舍名牌（肚子餓了／有蛋）跟著更新
          renderCoop(r, plot);
        });
        body.querySelector('#hen-eggs')?.addEventListener('click', async () => {
          const r = await net.request('henEggs');
          if (!r?.ok) return hud.toast(t('還沒有蛋可以撿'));
          basket = r.basket ?? basket;
          audio.sfx('bell');
          hud.toast(r.got.gold ? t('🌟 哇！撿到金蛋 ×{g}，還有雞蛋 ×{n}', { g: r.got.gold, n: r.got.egg }) : t('🥚 撿到雞蛋 ×{n}，放進採集籃了', { n: r.got.egg }), 5000);
          refreshCamp(); // 🌅 12/6：撿完蛋，名牌的「🥚 有蛋」拿掉
          renderCoop(r, plot);
        });
        for (const b of body.querySelectorAll('[data-feed]'))
          b.addEventListener('click', async () => {
            b.disabled = true;
            const r = await net.request('henFeed', { i: Number(b.dataset.feed), id: b.dataset.id });
            if (!r?.ok) return hud.toast(r?.reason === 'full' ? t('今天吃飽了，明天再餵') : r?.reason === 'wait' ? t('牠還飽飽的，{t} 後再餵', { t: hm(r.wait) }) : t('沒有成功，再試一次'));
            basket = r.basket ?? basket;
            audio.sfx('tap');
            hud.toast(r.up ? t('🐔 變圓了！胖胖 {n} 級', { n: r.up }) : t('🐔 吃得好開心 💕・1 小時後下蛋'), 3000);
            refreshCamp(); // 🌅 12/6：雞舍名牌跟著更新
            renderCoop(r, plot);
          });
        for (const b of body.querySelectorAll('[data-hname]'))
          b.addEventListener('click', async () => {
            const nm = body.querySelector(`[data-hnm="${b.dataset.hname}"]`)?.value ?? '';
            const r = await net.request('henName', { i: Number(b.dataset.hname), nm });
            if (r?.ok) {
              coopMode = 'feed';
              renderCoop(r, plot);
            }
          });
      },
    );
  }
  actions.onCoop = (plot) => {
    if (!net.online) return hud.toast(t('連上伺服器才能照顧小肥雞'));
    if (plot.tent.demo) return;
    openCoop(plot);
  };
  actions.onGarden = (plot) => {
    if (!net.online) return hud.toast(t('連上伺服器才能種菜'));
    if (plot.tent.demo) return;
    openGarden(plot);
  };
  net.on('gardenWatered', ({ name, c, n = 1 }) => {
    const crop = CROP_BY_ID[c];
    if (n > 1) return hud.toast(t('💧 {name} 幫你的菜園澆了 {n} 格水，每格少等 30 分鐘！', { name, n }), 5000);
    hud.toast(t('💧 {name} 幫你的{icon} {crop}澆了水，少等 30 分鐘！', { name, icon: crop?.icon ?? '', crop: t(crop?.zh ?? '') }), 5000);
  });

  // ---------- ♻️ 撿垃圾 ----------
  /** 垃圾袋（還沒丟回收桶的）、垃圾圖鑑（撿過的種類） */
  let tbag = {};
  let tdex = {};
  const setTrash = (r) => {
    if (r?.tbag) tbag = r.tbag;
    if (r?.tdex) tdex = r.tdex;
  };
  const trashToast = (r) => {
    const it = TRASH_BY_ID[r.id];
    if (!it) return;
    if (r.first) hud.toast(t('♻️ 垃圾圖鑑新收錄：{icon} {name}！+{n} 🌰（{c}／{t}）', { icon: it.icon, name: t(it.zh), n: r.gain, c: Object.keys(tdex).length, t: TRASH.length }), 4500);
    else if (!fishing.active) hud.toast(t('♻️ 撿起了{icon} {name}，記得拿去營火旁的回收桶', { icon: it.icon, name: t(it.zh) }), 3000); // 釣到的：魚卡片已經寫了
    if (r.done) setTimeout(() => hud.toast(t('🏆 垃圾圖鑑全部收集完成！送你「淨灘小隊領巾」'), 6000), 2500);
    if (r.done) setTimeout(() => dexPop(t('垃圾圖鑑'), '♻️'), 9000);
  };
  /** 地上的垃圾在哪個房間 */
  const trashRoom = (id) => rooms[id]?.trash ?? (id === 'forest_main' ? forest.trash : null);
  net.on('trash', ({ room, list, by, byId, item }) => {
    if (roomMgr?.current.id === room) trashRoom(room)?.setList(list);
    if (by && byId !== net.id) {
      const it = TRASH_BY_ID[item];
      if (it) hud.toast(t('♻️ {name} 撿起了{icon} {item}', { name: by, icon: it.icon, item: t(it.zh) }), 2500);
    }
  });
  net.on('trashGot', (r) => {
    setTrash(r);
    setTimeout(() => trashToast(r), 2800); // 等釣魚卡片先秀完
  });
  // ---------- ⛵ 租船（作者 11/19，11/27 開） ----------
  const lake = rooms.lake_dock;
  /** 跟伺服器的船名單對一下：我在不在船上 */
  const syncMyBoat = () => {
    lake.boats.setSelf(net.id);
    const m = roomMgr?.current?.id === 'lake_dock' ? lake.boats.mine() : null;
    if (m && !actions.boat) {
      if (actions.state !== 'free') actions.stop();
      setTrophy?.(null);
      actions.boat = { id: m.id, owner: m.owner, seat: () => lake.boats.seatOf(net.id), heading: () => lake.boats.center(m.id)?.ry };
      lake.boat = { owner: m.owner, ry: () => (actions.state === 'free' ? player.rotationY : (lake.boats.center(m.id)?.ry ?? player.rotationY)) }; // 釣魚時人轉向船邊，船不跟著轉
      const s = lake.boats.seatOf(net.id);
      if (s) {
        player.position.set(s.x, s.y, s.z);
        player.rotationY = s.ry;
      }
      if (m.d.race) {
        // 🚣 比賽船：出發前不能動，出發後大家一樣快
        const goAt = brace.goAt || Date.now() + Math.max(0, (m.d.go ?? 0) - Date.now() + brace.off);
        actions.boat.race = lake.boat.race = { goAt, speed: BOAT_RACE.speed };
        player.rotationY = Math.PI;
        return hud.toast(t('🚣 比賽船準備好了！倒數後一起出發，WASD／搖桿划船，依序繞 1→4 號浮標兩圈再衝過終點線'), 6000);
      }
      const left = Math.max(1, Math.round((m.d.until - Date.now()) / 60000));
      hud.toast(m.owner ? (m.d.mine ? t('🛥️ 出發！WASD／搖桿划船，F 甩竿釣魚，想下船時再下船（不限時間）') : t('⛵ 出發！WASD／搖桿划船，F 甩竿釣魚，E 下船（還有 {n} 分鐘）', { n: left })) : t('⛵ 坐上 {name} 的船了！F 甩竿釣魚，E 下船', { name: m.d.on }), 5000);
    } else if (!m && actions.boat) leaveBoatLocal();
    else if (m && actions.boat) actions.boat.owner = lake.boat.owner = m.owner;
  };
  const leaveBoatLocal = (at) => {
    if (actions.state === 'fish') actions.stop();
    actions.boat = null;
    lake.boat = null;
    player.position.y = 0;
    if (at) player.position.set(at.x, 0, at.z);
    else if (roomMgr?.current?.id === 'lake_dock') lake.resolveCollision(player.position, player.radius ?? 0.35); // 🌊 沒說下到哪裡：拉回最近的岸上／碼頭，不要站在水上
    player.velocity?.set(0, 0, 0);
  };
  // 🌊 作者 11/28「玩家上線直接站在海上」：斷線重連後是新的連線，伺服器那邊已經不在船上了 → 自己這邊也下船、回到岸上
  // ⛵ 12/5 施工區 6、7（作者：坐別人的船，過一段時間其中一個人被送回碼頭，自己也遇過）
  //   原因：手機鎖螢幕、切 App、網路晃一下 → 自動重連，這裡一重連就把人拉下船 → 人掉在水上被推回碼頭
  //   改成：重連後先跟伺服器要船的名單（伺服器幫斷線的人留座位 90 秒），還在船上就繼續坐；真的沒位子了才下船
  net.on('joined', () => {
    if (!actions.boat) return;
    boatResyncAt = 0;
    setTimeout(async () => {
      if (!actions.boat) return;
      if (roomMgr?.current?.id !== 'lake_dock') return leaveBoatLocal();
      boatResyncAt = 0;
      await resyncBoats(); // 名單裡沒有自己 → syncMyBoat 會讓他下船
    }, 600);
  });
  net.on('boats', ({ list }) => {
    if (roomMgr?.current?.id !== 'lake_dock') return;
    lake.boats.setSelf(net.id);
    lake.boats.set(list);
    syncMyBoat();
  });
  // 🛶 作者 11/27「人物在海上」：手機進湖畔比較慢時，伺服器先送的船名單會被丟掉 → 別人看起來坐在水面上、沒有船
  //   收到不認得的船、或剛進湖畔：跟伺服器重新要一次名單（最多 4 秒一次）
  let boatResyncAt = 0;
  const resyncBoats = async () => {
    if (roomMgr?.current?.id !== 'lake_dock' || Date.now() - boatResyncAt < 4000) return;
    boatResyncAt = Date.now();
    const r = await net.request('boatInfo', {});
    if (!r?.list || roomMgr?.current?.id !== 'lake_dock') return;
    lake.boats.setSelf(net.id);
    lake.boats.set(r.list);
    if (r.moor) lake.boats.setMoor(r.moor);
    syncMyBoat();
  };
  lake.resyncBoats = resyncBoats;
  net.on('moor', (list) => {
    if (roomMgr?.current?.id !== 'lake_dock') return;
    lake.boats.setSelf(net.id);
    lake.boats.setMoor(list); // 🛥️ 湖邊的私人船（自己的一定有、在湖畔的優先、人多每分鐘輪流）
  });
  // 💥 自己坐的船被撞：鏡頭震一下、咚一聲（作者 11/27：有震動但不影響位置）
  let lastBump = 0;
  lake.boats.setBumpFn((d) => {
    if (!d.r?.includes(net.id) || roomMgr?.current?.id !== 'lake_dock') return;
    const now = performance.now();
    if (now - lastBump < 400) return;
    lastBump = now;
    cameraRig.shake?.(0.06);
    audio.sfx('bump');
    navigator.vibrate?.(30); // Android 手機輕輕震一下（iPhone 不支援，沒關係）
  });
  net.on('boatPos', ([id, x, z, ry]) => {
    if (!lake.boats.move(id, x, z, ry)) resyncBoats();
  });
  net.on('boatOff', ({ why, x, z }) => {
    if (!actions.boat) return;
    const wasOwner = !!actions.boat.owner;
    leaveBoatLocal({ x, z });
    player.rotationY = Math.PI;
    if (why === 'brace') return hud.toast(brace.signed ? t('🚣 划船競速快出發了，先幫你下船，等一下會坐上比賽船') : t('🚣 船主要去參加划船競速，大家先回碼頭上'), 4000); // 作者 12/12：報名了還在船上 → 出發前 5 秒強制下船
    if (why === 'race') return hud.toast(brace.done > 0 ? t('🏁 比賽船還回去了，回到碼頭囉') : t('🚣 划船競速結束，回到碼頭囉'), 4000);
    hud.toast(why === 'time' ? t('⏰ 10 分鐘到了，船划回碼頭囉') : why === 'owner' && !wasOwner ? t('⛵ 船主下船了，大家回到碼頭上') : t('⛵ 回到碼頭上了'), 4000);
  });
  // ---------- 🚣 划船競速（作者 11/28）：報名按鈕、倒數、依序繞浮標、衝終點 ----------
  const brace = { cps: RACE_CPS, route: null, mid: null, signed: false, signEnd: 0, goAt: 0, started: false, next: 0, done: null, off: 0, busy: false, n: 0, goShown: 0, warned: false, warped: false };
  braceSignEnd = () => brace.signEnd;
  const braceBtn = document.createElement('button');
  braceBtn.type = 'button';
  braceBtn.className = 'brace-btn';
  braceBtn.hidden = true;
  document.getElementById('ui').appendChild(braceBtn);
  const braceCount = document.createElement('div');
  braceCount.className = 'brace-count';
  braceCount.hidden = true;
  document.getElementById('ui').appendChild(braceCount);
  // 📜 作者 11/29：出發前 1 分鐘，在湖畔碼頭的人看到一塊簡短的規則公告（到出發為止）
  const braceBoard = document.createElement('div');
  braceBoard.className = 'brace-board';
  braceBoard.hidden = true;
  document.getElementById('ui').appendChild(braceBoard);
  const braceBoardShow = (now) => {
    const left = brace.signEnd - now;
    const show = braceIsOn() && roomMgr.current?.id === 'lake_dock' && left <= 60000 && now < brace.goAt && !modal.isOpen;
    braceBoard.hidden = !show;
    if (!show) return;
    const head = left > 0 ? t('📜 划船競速規則・{t} 後出發', { t: mmss(left) }) : t('📜 划船競速規則・準備出發！');
    const html = `<b>${head}</b><ul>
      ${routeLine()}
      <li>${t('🔴 依序繞 1→4 號紅白浮標，一共兩圈')}</li>
      <li>${t('🏁 最後衝過出發的那條格子線＝終點')}</li>
      <li>${t('👉 下一個要繞的浮標會亮、上面有箭頭')}</li>
      <li>${t('👻 大家一樣快，船會互相穿過、不會撞')}</li>
      <li>${t('🙏 報名到比賽結束前，請大家先不要租船（比賽會送一艘免費的比賽船，自己租的船會擋在跑道上）')}</li>
      <li>${t('🏆 划完 +{g} 🌰・前三名 15／10／6 🌰', { g: BOAT_RACE.finishGain })}</li>
      <li>${t('⚠️ 比賽中按 E 下船＝放棄')}</li>
    </ul>`;
    if (braceBoard._h !== html) braceBoard.innerHTML = braceBoard._h = html;
  };
  /** 🧭 這場的路線（湖上也會畫一排小點點，照順序連起來） */
  const routeLine = () => {
    const k = ROUTE_KINDS[brace.route?.kind];
    return k ? `<li>${t('🧭 這場路線：{icon} {name}（湖面上的小白點會帶你照順序繞）', { icon: k.icon, name: t(k.zh) })}</li>` : '';
  };
  const mmss = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const braceIsOn = () => miniState?.active && miniState.kind === 'boat';
  const braceInfo = async () => {
    const r = await net.request('brace', { op: 'info' });
    if (!r?.ok) return;
    brace.off = Date.now() - r.now; // 自己的時鐘跟伺服器差多少
    Object.assign(brace, { signEnd: r.signEnd + brace.off, goAt: r.goAt + brace.off, started: r.started, signed: r.signed, next: r.next, done: r.done, n: r.n });
    // 🧭 作者 11/30：這一場的路線（逆時針、順時針、蛇行、8 字）
    if (r.route?.buoys?.length) {
      brace.route = r.route;
      brace.cps = raceCpsOf(r.route.buoys);
      lake.boatRace.setRoute(r.route.buoys);
    }
    hud.setMini(currentMini());
  };
  braceMini = (m) => {
    const on = m.active && m.kind === 'boat';
    lake.boatRace.setOn(on);
    if (!on) {
      brace.mid = null;
      braceBtn.hidden = braceCount.hidden = true;
      return;
    }
    if (brace.mid !== m.id) {
      Object.assign(brace, { mid: m.id, signed: false, signEnd: 0, goAt: 0, started: false, next: 0, done: null, busy: false, goShown: 0, warned: false, warped: false, told: false, warnBoat: false });
      braceInfo();
    }
  };
  // 📜 作者 11/28：按報名先看遊戲規則，看完再按「報名」
  braceBtn.addEventListener('click', () => {
    if (!braceIsOn() || brace.signed || brace.started) return;
    if (roomMgr.current?.id !== 'lake_dock') return hud.toast(t('🚣 到湖畔碼頭才能報名划船競速'));
    modal.open(
      t('🚣 划船競速 遊戲規則'),
      `<div class="seeyou brace-rules">
        <ol>
          <li>${t('📝 報名免費。報名後可以先去逛逛、採集、聊天；出發前 30 秒會提醒你，請先停下手邊的動作（釣魚、布置帳篷），10 秒前就會自動把你傳送到湖畔碼頭')}</li>
          <li>${t('🛶 時間到每個人坐上一艘免費的比賽小船，排在起跑線，倒數 3、2、1 一起出發')}</li>
          <li>${t('🔴 依序繞 1→4 號紅白浮標，一共兩圈，最後衝過出發的那條格子線就是終點。下一個要繞的浮標會亮、上面有箭頭')}</li>
          ${routeLine()}
          <li>${t('👻 大家一樣快（跑步、加速料理都不算），船跟船會互相穿過，不會撞')}</li>
          <li>${t('🏆 划到終點 +{g} 🌰；比賽結束時最快的前三名 15／10／6 🌰', { g: BOAT_RACE.finishGain })}</li>
          <li>${t('⚠️ 有報名的人如果還坐在船上，出發前 5 秒會自動下船、換坐比賽船；比賽中不能釣魚，按 E 下船＝放棄')}</li>
          <li>${t('🙏 報名到比賽結束前，請大家先不要租船（比賽會送一艘免費的比賽船，自己租的船會擋在跑道上）')}</li>
        </ol>
        <button type="button" class="seeyou-save" id="brace-go">${t('🚣 好，我要報名')}</button>
        <button type="button" class="seeyou-save seeyou-alt" id="brace-no">${t('先不要')}</button>
      </div>`,
      (body) => {
        body.querySelector('#brace-go').addEventListener('click', () => {
          modal.close();
          braceSign();
        });
        body.querySelector('#brace-no').addEventListener('click', () => modal.close());
      },
    );
  });
  const braceSign = async () => {
    if (!braceIsOn() || brace.signed || brace.started) return;
    if (roomMgr.current?.id !== 'lake_dock') return hud.toast(t('🚣 到湖畔碼頭才能報名划船競速'));
    braceBtn.disabled = true;
    const r = await net.request('brace', { op: 'sign' });
    braceBtn.disabled = false;
    if (!r?.ok) {
      const why = { place: t('🚣 到湖畔碼頭才能報名划船競速'), inBoat: t('🚣 先下船再報名（比賽會給你一艘免費的比賽船）'), late: t('🚣 報名時間過了，下一場再來'), off: t('🚣 現在沒有划船競速') };
      return hud.toast(why[r?.reason] ?? t('🚣 報名沒成功，再按一次試試'));
    }
    brace.signed = true;
    brace.n = r.n;
    audio.sfx('bell');
    hud.toast(t('✅ 報名好了！{t} 後一起出發。可以先去逛逛，出發前 30 秒聽到提醒時請先停下手邊的動作，10 秒前會自動把你傳送到湖畔碼頭', { t: mmss(brace.signEnd - Date.now()) }), 7000);
  };
  net.on('braceGo', (d = {}) => {
    if (d.missed && brace.told) return; // 剛剛已經說過沒傳送
    // 12/5：講清楚為什麼沒出發
    if (d.missed)
      return hud.toast(
        d.why === 'inBoat'
          ? t('🚣 出發時你坐在別的船上，這場沒參加到（要比賽請留在碼頭上），下一場再來')
          : d.why === 'place'
            ? t('🚣 出發時你不在湖畔碼頭，這場沒參加到，下一場再來')
            : t('🚣 出發時你的連線斷掉了，這場沒參加到，下一場再來'),
        6500,
      );
    brace.started = true;
    brace.goAt = Date.now() + Math.max(0, (d.goAt ?? 0) - (d.now ?? 0));
    if (actions.boat?.race) actions.boat.race.goAt = lake.boat.race.goAt = brace.goAt;
  });
  /** 下一個要碰的點換成第幾個浮標（0～3）；4＝終點線 */
  const braceShowNext = () => lake.boatRace.setNext(brace.done != null || !brace.started ? -1 : brace.next >= brace.cps.length - 1 ? RACE_BUOYS.length : brace.next % RACE_BUOYS.length);
  const braceTick = () => {
    braceBoardShow(Date.now());
    if (!braceIsOn()) {
      braceBtn.hidden = braceCount.hidden = true;
      return;
    }
    const now = Date.now();
    const inLake = roomMgr.current?.id === 'lake_dock';
    const racing = !!actions.boat?.race;
    // 報名中
    if (!brace.started && now < brace.signEnd) {
      braceCount.hidden = true;
      if (!brace.signed) {
        braceBtn.hidden = !inLake;
        braceBtn.classList.remove('done');
        braceBtn.textContent = t('🚣 報名划船競速（免費）・{t} 後出發', { t: mmss(brace.signEnd - now) });
      } else {
        braceBtn.hidden = false;
        braceBtn.classList.add('done');
        braceBtn.textContent = inLake ? t('✅ 已報名・{t} 後一起出發', { t: mmss(brace.signEnd - now) }) : t('✅ 已報名・{t} 後出發（時間到自動傳送到湖畔）', { t: mmss(brace.signEnd - now) });
        // 🚀 作者 11/28：報名後不在湖畔 → 出發前 30 秒提醒、10 秒前自動傳送過去（正在釣魚、布置帳篷的不傳送）
        const left = brace.signEnd - now;
        const busyNow = actions.state === 'fish' || document.body.classList.contains('building');
        // 12/5：報名後在湖畔坐上船（自己的、朋友的、租的）→ 出發時不能放比賽船 → 30 秒前提醒先下船
        if (inLake && actions.boat && !actions.boat.race && left <= 30000 && !brace.warnBoat) {
          brace.warnBoat = true;
          hud.toast(t('🚣 30 秒後划船競速出發！還在船上的話，出發前 5 秒會自動幫你下船、換坐比賽船'), 6000);
          audio.sfx('bell');
        }
        if (!inLake && left <= 30000 && !brace.warned) {
          brace.warned = true;
          // 作者 11/29：提醒報名的人「先停下手邊的動作」才會被傳送
          hud.toast(busyNow ? t('🚣 30 秒後划船競速出發！請先停止釣魚、布置帳篷，10 秒前才能把你傳送到湖畔碼頭') : t('🚣 30 秒後划船競速出發！請先停下手邊的動作，10 秒前會自動把你傳送到湖畔碼頭'), 8000);
          audio.sfx('bell');
        }
        if (!inLake && left <= 10000 && !brace.warped) {
          brace.warped = true;
          if (busyNow) (brace.told = true), hud.toast(t('🚣 你正在釣魚或布置帳篷，這次沒有傳送你，下一場再來'), 6000);
          else {
            hud.toast(t('🚣 傳送到湖畔碼頭，準備出發！'), 3500);
            roomMgr.switchTo('lake_dock', switchOnServer);
          }
        }
      }
      return;
    }
    if (!racing) {
      braceBtn.hidden = braceCount.hidden = true;
      lake.boatRace.setNext(-1);
      return;
    }
    // 倒數 3、2、1、出發！
    const goIn = brace.goAt - now;
    if (goIn > 0) {
      braceCount.hidden = false;
      const n = String(Math.min(3, Math.ceil(goIn / 1000)));
      if (braceCount.textContent !== n) {
        braceCount.textContent = n;
        braceCount.classList.remove('pop');
        void braceCount.offsetWidth;
        braceCount.classList.add('pop');
        audio.sfx('tap');
      }
    } else if (!brace.goShown) {
      brace.goShown = now;
      braceCount.hidden = false;
      braceCount.textContent = t('出發！');
      braceCount.classList.remove('pop');
      void braceCount.offsetWidth;
      braceCount.classList.add('pop');
      audio.sfx('bell');
    } else if (now - brace.goShown > 1100) braceCount.hidden = true;
    braceShowNext();
    braceBtn.hidden = false;
    braceBtn.classList.add('done');
    if (brace.done != null) braceBtn.textContent = t('🏁 {s} 秒抵達終點！', { s: brace.done });
    else if (brace.next >= brace.cps.length - 1) braceBtn.textContent = t('🏁 最後衝刺：衝過出發的那條終點線！');
    else {
      const c = brace.cps[brace.next];
      braceBtn.textContent = t('🚣 第 {lap}／{laps} 圈・下一個：{n} 號浮標・{s} 秒', { lap: c.lap, laps: BOAT_RACE.laps, n: c.n, s: Math.max(0, Math.floor(-goIn / 1000)) });
    }
    // 碰到下一個浮標／終點線：跟伺服器確認
    if (goIn > 0 || brace.busy || brace.done != null) return;
    const c = lake.boats.center(actions.boat.id);
    if (!c || !raceTouch(brace.next, c.x, c.z, 0, brace.cps)) return;
    brace.busy = true;
    const i = brace.next;
    net.request('brace', { op: 'cp', i }).then((r) => {
      brace.busy = false;
      if (!r) return;
      if (!r.ok) {
        if (r.next != null) brace.next = r.next;
        if (r.reason === 'tooFast') hud.toast(t('太快了，好像漏繞了浮標'));
        return;
      }
      if (r.finish) {
        brace.done = r.time;
        brace.next = brace.cps.length;
        lake.boatRace.setNext(-1);
        audio.sfx('bell');
        hud.toast(t('🏁 抵達終點！{s} 秒，目前第 {r} 名（+{g} 🌰）', { s: r.time, r: r.rank, g: r.gain }), 7000);
        return;
      }
      brace.next = r.next;
      audio.sfx('ding');
      const nx = brace.cps[r.next];
      if (nx?.finish) hud.toast(t('🏁 兩圈繞完了！衝過終點線！'), 2500);
      else if (brace.cps[i].n === RACE_BUOYS.length) hud.toast(t('🚣 第 {lap} 圈開始！', { lap: nx.lap }), 2200);
    });
  };
  setInterval(() => {
    braceTick();
    if (modal.isOpen) braceBtn.hidden = true; // 開著視窗（例如遊戲規則）時先藏起來，不要擋字
  }, 100);

  net.on('whaleTent', ({ tent }) => {
    audio.sfx('bell');
    hud.toast(tent ? t('🐳 釣到藍鯨寶寶！送你「藍鯨帳篷」，到小舖 → ⛺ 帳篷換上') : t('🐳 釣到藍鯨寶寶！送你「藍鯨帳篷」，有了帳篷就能換上'), 7000);
  });
  // ⛵ 作者 11/30「釣魚時連按，誤按到下船」：
  //   1. 剛收竿／剛釣到魚的 2 秒內，按「下船」不理它（連按的那幾下不算）
  //   2. 手機：跳出確認小視窗（大大的「繼續划」、小一點的「下船」），不會一不小心就下船
  //   3. 電腦：照舊按兩次 E（第二下要隔 0.7 秒以上）
  let lastFishAt = 0;
  const leaveNow = async () => {
    lake._leaveAsk = 0;
    const r = await net.request('boatLeave', {});
    // ⛵ 不小心下船也沒關係，剩下的時間留著
    if (r?.cred) hud.toast(t('⛵ 船還剩 {n} 分鐘，時間內回租船看板可以免費再出發', { n: Math.max(1, Math.round(r.cred.left / 60000)) }), 6000);
  };
  actions.onBoatLeave = async () => {
    // 12/5 施工區 7（作者：電腦版坐別人的船一直在釣魚，也被送回碼頭 3 次）
    //   原因：船上 E＝收竿／下船共用；船主要按兩次，乘客按一次就直接下船 → 魚跑掉、自動收竿後再按 E 想收竿，人就被送回碼頭
    //   改成：剛釣完 4 秒內按 E 都不算；電腦版不管船主、乘客都要按兩次 E
    if (performance.now() - lastFishAt < 4000) return;
    if (document.body.classList.contains('touch')) {
      if (actions.boat?.race) return leaveNow(); // 比賽中：原本就有「放棄」的說明
      const own = !!actions.boat?.owner;
      const myBoat = !!lake.boats.mine()?.d?.mine; // 🛥️ 自己的船：不限時間
      modal.open(
        t('⛵ 要下船嗎？'),
        `<div class="dex-note">${myBoat ? t('下船後船會停回湖邊，船上的朋友也會回到碼頭。想再開，隨時到租船看板按「開我的船」。') : own ? t('下船後船會還回去，船上的朋友也會回到碼頭。剩下的時間會幫你留著，回租船看板可以免費再出發。') : t('下船後會回到碼頭上。')}</div>
        <div class="leave-btns"><button type="button" class="mini-btn leave-stay" data-stay>${t('🚣 繼續划')}</button><button type="button" class="mini-btn ghost" data-leave>${t('⛵ 下船')}</button></div>`,
        (body) => {
          body.querySelector('[data-stay]').addEventListener('click', () => modal.close());
          body.querySelector('[data-leave]').addEventListener('click', () => {
            modal.close();
            leaveNow();
          });
        },
      );
      return;
    }
    {
      const now = Date.now();
      const gap = now - (lake._leaveAsk ?? 0);
      if (!(gap >= 700 && gap <= 4000)) {
        if (gap < 700 && lake._leaveAsk) return; // 連點太快：當作誤按，不理它
        lake._leaveAsk = now;
        return hud.toast(actions.boat?.owner ? t('再按一次 E 下船（船會還回去，大家回到碼頭）') : t('再按一次 E 下船（會回到碼頭）；要釣魚按 F'), 3500);
      }
    }
    leaveNow();
  };
  actions.onBoatJoin = async (b) => {
    const r = await net.request('boatJoin', { id: b.id });
    if (!r?.ok) hud.toast(r?.reason === 'full' ? t('這艘船坐滿了') : r?.reason === 'far' ? t('再靠近船一點') : t('船已經開走了'));
  };
  /** 🐟 魚飼料到幾點（撒了魚上鉤比較快） */
  let baitUntil = 0;
  let baitBag = 0; // 背包裡還有幾包（作者 11/22：買了先收著，釣魚時按「🐟 撒」）
  fishing.fast = () => Date.now() < baitUntil;
  fishing.hold = () => social.typing; // 💬 打字時魚先不咬鉤（作者 11/24）
  // 重新整理、換裝置進來：問一下魚飼料還剩多久、背包幾包
  net.on('joined', () => setTimeout(async () => {
    const r = await net.request('boatInfo', {});
    if (r?.feedLeft) baitUntil = Date.now() + r.feedLeft;
    baitBag = r?.bait ?? 0;
  }, 3000));
  /** 買一包魚飼料 → 放進背包 */
  const buyBait = async (quiet = false) => {
    if (!(await confirmBuy.ask({ icon: '🐟', name: t('特殊魚飼料（10 分鐘）'), price: FEED_PRICE, coins: pinecones }))) return false;
    const r = await net.request('buyFeed', {});
    if (r?.ok) {
      baitBag = r.bait ?? baitBag + 1;
      shopPanel.baitBag = baitBag;
      if (!quiet) hud.toast(t('🐟 魚飼料放進背包了（{n} 包）！釣魚時按「🪱 魚餌」→「掛上」', { n: baitBag }), 4500);
      return true;
    }
    hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'bagFull' ? t('背包裡的魚飼料已經很多了，先用掉一些') : r?.reason === 'later' ? t('🐟 魚飼料 11/27 開賣喔') : t('現在買不了，等一下再試'));
    return false;
  };
  /** 🐟 撒魚飼料（釣魚時右邊的圓按鈕） */
  const useBait = async () => {
    if (!baitBag) return hud.toast(t('背包裡沒有魚飼料，到小舖「🎣 道具」買'));
    if (!['fish', 'boat'].includes(actions.state)) return hud.toast(t('去水邊釣魚時再撒'));
    const r = await net.request('useFeed', {});
    if (!r?.ok) return hud.toast(r?.reason === 'tooMany' ? t('飼料已經夠多了，等一下再撒') : r?.reason === 'place' ? t('去水邊釣魚時再撒') : t('現在撒不了，等一下再試'));
    baitBag = r.bait;
    shopPanel.baitBag = baitBag;
    baitUntil = Date.now() + r.feedLeft;
    lureNow = null; // 一次只有一種餌有效：夜光餌、深水餌結束
    fishing.bait?.();
    bubbles.show('self', '🐟✨', { emoji: true });
    audio.sfx?.('splash');
    hud.toast(t('🐟 撒下魚飼料！{left} 內魚會比較快上鉤', { left: fmtLeft(r.feedLeft) }), 3000);
  };
  net.on('feedThrow', ({ id }) => bubbles.show(id, '🐟✨', { emoji: true }));
  // ---------- 🪱 特殊魚餌（作者 11/29）：小舖買、釣魚時按「🪱」掛上 ----------
  let lureBag = {};
  let lureNow = null; // { k, until }
  let shopPanelRef = null; // 小舖在後面才建立
  const setLure = (r) => {
    if (!r) return;
    lureBag = r.lures ?? lureBag;
    lureNow = r.lure ? { k: r.lure.k, until: Date.now() + r.lure.left } : null;
    if (shopPanelRef) shopPanelRef.lureBag = lureBag;
  };
  net.on('joined', () => setTimeout(async () => setLure(await net.request('lureInfo', {})), 3500));
  const buyLure = async (id, quiet = false) => {
    const L = LURES[id];
    if (!L) return false;
    if (!(await confirmBuy.ask({ icon: L.icon, name: t(L.zh), price: L.price, coins: pinecones }))) return false;
    const r = await net.request('buyLure', { id });
    if (!r?.ok) {
      hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'bagFull' ? t('背包裡的這種餌已經很多了，先用掉一些') : t('現在買不了，等一下再試'));
      return false;
    }
    setLure(r);
    if (!quiet) hud.toast(t('{icon} {name}放進背包了（{n} 包）！釣魚時按「🪱」掛上', { icon: L.icon, name: t(L.zh), n: lureBag[id] }), 4500);
    return true;
  };
  const useLure = async (id, asked = false) => {
    const L = ALL_LURES[id];
    if (!L) return;
    if (!asked && lureNow && lureNow.k !== id && lureNow.until > Date.now() && !confirm(t('現在掛著{a}，換成{b}的話原本的會沒有喔，要換嗎？', { a: t(ALL_LURES[lureNow.k]?.zh ?? ''), b: t(L.zh) }))) return;
    const r = await net.request('useLure', { id });
    if (!r?.ok) return hud.toast(r?.reason === 'tooMany' ? t('餌還很多，等一下再掛') : r?.reason === 'place' ? t('去水邊釣魚時再掛') : r?.reason === 'noBug' ? t('採集籃裡的蟲不夠 3 隻') : r?.reason === 'contest' ? t('🎣 釣魚大賽中只能用原本的魚飼料，特殊魚餌比賽後再用') : t('現在掛不了，等一下再試'));
    setLure(r);
    if (r.basket) basket = r.basket; // 🐛 活餌用掉了蟲
    baitUntil = 0; // 一次只有一種餌有效：魚飼料結束
    bubbles.show('self', `${L.icon}✨`, { emoji: true });
    audio.sfx?.('splash');
    hud.toast(t('{icon} 掛上{name}！10 分鐘內{hint}', { icon: L.icon, name: t(L.zh), hint: t(L.hint) }), 3500);
  };
  const lureBtn = document.createElement('button');
  lureBtn.type = 'button';
  lureBtn.className = 'bait-btn lure-btn';
  lureBtn.hidden = true;
  lureBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openLurePick();
  });
  const lureContest = () => !!(miniState?.active && miniState.kind === 'fish'); // 🎣 釣魚大賽中
  fishing.rodPerk = () => rodPerk(look.rod || '', lureContest()); // 🎣 好釣竿的小加成（釣魚大賽中沒有）
  /** 作者 11/29：一次只有一種餌有效 → 現在有別種在作用時，先問要不要換（原本的會沒有） */
  const activeBaitName = (except) => {
    if (except !== 'feed' && baitUntil > Date.now()) return t('魚飼料');
    if (lureNow && lureNow.until > Date.now() && lureNow.k !== except) return t(ALL_LURES[lureNow.k]?.zh ?? '');
    return '';
  };
  const okSwitch = (except, name) => {
    const cur = activeBaitName(except);
    return !cur || confirm(t('一次只有一種餌有效：現在用著{a}，換成{b}的話{a}就沒有了，要換嗎？', { a: cur, b: name }));
  };
  /**
   * 🪱 魚餌選單（12/5 施工區 3：全部魚餌統一成「買進背包」跟「掛上」分開）
   *   每張卡片：左邊名稱、效果、持有 ×N（使用中 ✅）；右邊［購買（X 🌰）］只放進背包、不會動到釣竿上的餌，［掛上］才用掉 1 包開始 10 分鐘
   *   換別種餌前會先問（一次只有一種有效）；🐛 活餌不用買，掛上時用 3 隻蟲
   */
  function openLurePick() {
    const contest = lureContest();
    const now = () => Date.now();
    const card = ({ key, icon, name, hint, n, on, price, canUse, offMsg }) => `<div class="lure-card2${on ? ' on' : ''}">
        <i>${icon}</i>
        <span><b>${name} <em class="lc2-n">×${n}</em></b><small>${offMsg || hint}</small>${on ? `<small class="lp-on">${t('✅ 使用中')}</small>` : ''}</span>
        <span class="lc2-btns">
          ${price != null ? `<button type="button" class="lc2-buy" data-lbuy="${key}" ${coins() < price ? 'disabled' : ''}>${t('購買（{n} 🌰）', { n: price })}</button>` : ''}
          <button type="button" class="lc2-use" data-luse="${key}" ${canUse ? '' : 'disabled'}>${on ? t('✅ 使用中') : t('掛上')}</button>
        </span>
      </div>`;
    const coins = () => pinecones ?? 0;
    const render = () => {
      const feedOn = baitUntil > now();
      const cards = [
        card({ key: 'feed', icon: '🐟', name: t('魚飼料'), hint: t('10 分鐘・魚上鉤比較快'), n: baitBag ?? 0, on: feedOn, price: FEED_PRICE, canUse: (baitBag ?? 0) > 0 }),
        ...LURE_IDS.map((k) => {
          const L = LURES[k];
          const n = lureBag[k] ?? 0;
          return card({ key: k, icon: L.icon, name: t(L.zh), hint: t('10 分鐘・{hint}', { hint: t(L.hint) }), n, on: !!(lureNow && lureNow.k === k && lureNow.until > now()), price: contest ? null : L.price, canUse: !contest && n > 0, offMsg: contest ? t('🎣 釣魚大賽中只能用原本的魚飼料') : '' });
        }),
      ];
      if (open1204()) {
        const bugN = haveOf(basket ?? {}, BUG_BAIT.need[0]);
        cards.push(card({ key: 'bug', icon: '🐛', name: t('活餌'), hint: t('用 3 隻蟲・10 分鐘稀有魚多一點'), n: Math.floor(bugN / 3), on: !!(lureNow && lureNow.k === 'bug' && lureNow.until > now()), price: null, canUse: !contest && bugN >= 3, offMsg: contest ? t('🎣 釣魚大賽中只能用原本的魚飼料') : bugN < 3 ? t('要 3 隻蟲（採集籃有 {n} 隻），去迷霧森林抓', { n: bugN }) : '' }));
      }
      return `${contest ? `<div class="dex-note">${t('🎣 釣魚大賽中只能用原本的魚飼料，特殊魚餌比賽後再用')}</div>` : ''}<div class="lure-pick2">${cards.join('')}</div><div class="shop-hint">${t('［購買］只放進背包，不會換掉現在的餌；［掛上］才開始 10 分鐘。一次只有一種餌有效，同一種再掛會加時間')}</div>`;
    };
    // 🐛 12/5 玩家回報「換魚餌一直問我確定要換嗎、不給換」：視窗本體（modalBody）是共用、一直重複用的同一個元素，
    //   原本每打開一次魚餌選單就在它上面「再加一個」點擊監聽、舊的沒拿掉 → 開過 N 次，按一下「掛上」就問 N 次、還可能用掉好幾包
    //   → 改成每次打開都包一層新的 <div>，監聽掛在這層上（關掉、換別的視窗時跟著消失）
    let root = null;
    const rerender = () => {
      if (!root?.isConnected) return;
      root.innerHTML = render();
    };
    modal.open(t('🪱 要用哪一種餌？'), `<div class="lure-root">${render()}</div>`, (body) => {
      root = body.querySelector('.lure-root');
      root.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-lbuy]');
        if (b && !b.disabled) {
          const k = b.dataset.lbuy;
          const ok = k === 'feed' ? await buyBait(true) : await buyLure(k, true);
          if (ok) hud.toast(t('🎒 已存入背包（現在的餌不會被換掉）'), 2500);
          return rerender();
        }
        const u = e.target.closest('[data-luse]');
        if (!u || u.disabled) return;
        const k = u.dataset.luse;
        const name = k === 'feed' ? t('魚飼料') : t(ALL_LURES[k]?.zh ?? '');
        if (!okSwitch(k, name)) return; // 原本有別種餌在計時：先確認
        modal.close();
        if (k === 'feed') useBait();
        else useLure(k, true);
      });
    });
  }
  document.getElementById('ui').appendChild(lureBtn);
  const baitBtn = document.createElement('button');
  baitBtn.type = 'button';
  baitBtn.className = 'bait-btn';
  baitBtn.hidden = true;
  baitBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!baitBag) return openLurePick(); // 12/5 施工區 3：不再「買一包直接撒」，沒有的話打開選單自己買
    useBait();
  });
  document.getElementById('ui').appendChild(baitBtn);
  const baitChip = document.createElement('div');
  baitChip.className = 'bait-chip';
  baitChip.hidden = true;
  document.getElementById('ui').appendChild(baitChip);
  /** 😋 手機、平板：料理倒數放在上方按鈕最後一排的右邊空位（作者 11/22：原本固定位置會壓到「❓ 問題」）；放不下就放按鈕列下面 */
  const placeBuff = () => {
    const el = document.getElementById('buff-chip');
    // 作者 11/24（平板直放在湖畔）：寬畫面、營火廣場以外的地方原本固定在左上 (22,102)，平板按鈕排成三排時會壓在按鈕上 → 一樣找空位
    const inline = window.innerWidth >= 600 && document.body.classList.contains('room-forest_main');
    if (!el || el.hidden || inline) return el && (el.style.top = el.style.right = el.style.left = '');
    const bar = document.getElementById('online');
    const btns = [...(bar?.querySelectorAll('button, .chip, [class*="-chip"]') ?? [])].filter((b) => b !== el && b.offsetParent && b.getBoundingClientRect().width > 0);
    if (!btns.length) return;
    const rects = btns.map((b) => b.getBoundingClientRect());
    const lastTop = Math.max(...rects.map((r) => r.top));
    const row = rects.filter((r) => Math.abs(r.top - lastTop) < 8);
    const right = Math.max(...row.map((r) => r.right));
    const h = row[0].height;
    const w = el.getBoundingClientRect().width || 80;
    let top = window.innerWidth - right > w + 26 ? Math.round(lastTop + (h - el.offsetHeight) / 2) : Math.round(Math.max(...rects.map((r) => r.bottom)) + 6);
    // 作者 11/27（電腦寬螢幕）：按鈕排成一排時，料理時間會放到右上角，剛好被「🌐 語言」「🎧 聲音」按鈕蓋住 → 放到它們下面
    for (const id of ['mixer-toggle', 'lang-toggle']) {
      const r = document.getElementById(id)?.getBoundingClientRect();
      if (r && r.width && r.bottom > top && r.top < top + el.offsetHeight && r.left < window.innerWidth - 14 && r.right > window.innerWidth - 14 - w) top = Math.round(r.bottom + 6);
    }
    el.style.top = `${top}px`;
    el.style.right = '14px';
    el.style.left = 'auto';
  };
  // 🍾 漂流瓶（作者 11/23，玩家建議）：釣魚時旁邊一顆「🍾 寫信」，寫一封信丟進湖裡；別人撈到漂流瓶時有一半機會讀到
  const bottleBtn = document.createElement('button');
  bottleBtn.type = 'button';
  bottleBtn.className = 'bait-btn bottle-btn';
  bottleBtn.hidden = true;
  bottleBtn.innerHTML = `🍾<small>${t('寫信')}</small>`;
  bottleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openBottle();
  });
  document.getElementById('ui').appendChild(bottleBtn);
  async function openBottle() {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const info = await net.request('bottleInfo', {});
    if (!info?.ok) return;
    const mine = (info.mine ?? [])
      .slice()
      .reverse()
      .map((b) => `<div class="btl-mine${b.hidden ? ' off' : ''}"><span>${escapeHtml(b.text)}</span><small>${b.hidden ? t('被檢舉，先收起來了') : t('被撈到 {n} 次・💗 {h}', { n: b.read, h: b.hearts })}</small></div>`)
      .join('');
    modal.open(
      t('🍾 漂流瓶'),
      `<div class="dex-note">${t('寫一封信裝進瓶子丟進湖裡，別人釣魚時可能會撈到、讀到你的信 💌')}</div>
       <textarea class="btl-text" maxlength="${info.len}" placeholder="${t('想對撈到的人說什麼？')}"></textarea>
       <div class="dex-note">${t('最多 {n} 字・今天還能丟 {left} 瓶・作者會看信，亂寫的會被收回', { n: info.len, left: info.left })}</div>
       <button type="button" class="shop-buy-tent" id="btl-go" ${info.left > 0 ? '' : 'disabled'}>${info.left > 0 ? t('🍾 丟進湖裡（🌰 {p}）', { p: info.price }) : t('今天丟完了，明天再來')}</button>
       ${mine ? `<div class="dex-note">${t('📮 我丟過的瓶子')}</div>${mine}` : ''}`,
      (body) => {
        const ta = body.querySelector('.btl-text');
        body.querySelector('#btl-go')?.addEventListener('click', async (e) => {
          const text = ta.value.trim();
          if (text.length < 2) return hud.toast(t('多寫幾個字吧 ✏️'));
          const btn = e.currentTarget; // await 之後 e.currentTarget 會是 null
          btn.disabled = true;
          const r = await net.request('bottleThrow', { text });
          if (!r?.ok) {
            btn.disabled = false;
            return hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'limit' ? t('今天丟完了，明天再來') : r?.reason === 'muted' ? t('🔇 你暫時不能說話') : r?.reason === 'where' ? t('要在湖邊或河邊才能丟') : t('沒丟成，再試一次吧'));
          }
          modal.close();
          audio.sfx('splash');
          hud.toast(t('🍾 撲通！瓶子漂走了，等有緣人撈到它 💌'), 4000);
        });
      },
    );
  }
  net.on('bottleLetter', ({ k, text, name, hearted, replied }) => {
    audio.sfx('bell');
    modal.open(
      t('🍾 瓶子裡有一封信！'),
      `<div class="btl-paper">${escapeHtml(text)}<small>—— ${escapeHtml(name)}</small><div class="btl-tr" id="btl-tr" hidden></div></div>
       <div class="btl-row"><button type="button" class="mini-btn" id="btl-heart" ${hearted ? 'disabled' : ''}>${hearted ? t('💗 已經送過了') : t('💗 回一顆愛心')}</button>${modBtn({ kind: 'bottle', key: k, name, text })}<button type="button" class="mini-btn" id="btl-keep">${t('📌 收藏')}</button><button type="button" class="mini-btn" id="btl-rep">${t('🚩 檢舉')}</button></div>
       ${replyBoxHtml({ name, replied })}
       <div class="dex-note">${replied ? '' : `${t('✉️ 回信只有寫信的人看得到')}<br>`}${t('想寫信給別人？釣魚時按旁邊的「🍾 寫信」')}</div>`,
      (body) => {
        // 🌐 11/23 作者：別國語言寫的信自動翻成自己的語言（信很少，不管聊天的 🌐 開關都翻）
        // 作者 12/3：日本玩家說沒翻譯 → 翻譯中先顯示「翻譯中⋯」；翻不了（額度用完、網路不好）就給「再試一次」，不要什麼都沒有
        const el = body.querySelector('#btl-tr');
        const run = () => {
          if (!el?.isConnected) return;
          el.textContent = t('🌐 翻譯中⋯');
          el.hidden = false;
          translateChatEx(text, true).then((r) => {
            if (!el.isConnected) return;
            if (!r) return void (el.hidden = true); // 同一種語言、不用翻
            if (r.out) return void (el.textContent = `🌐 ${r.out}`);
            el.innerHTML = `${t('🌐 翻譯失敗')} <button type="button" class="mini-btn">${t('再試一次')}</button>`;
            el.querySelector('button').addEventListener('click', () => run());
          });
        };
        if (detectLang(text) && detectLang(text) !== myTrLang()) run();
        body.querySelector('#btl-heart')?.addEventListener('click', async (e) => {
          // 作者 11/23 回報錯誤：await 之後 e.currentTarget 會變成 null，要先把按鈕存起來
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('bottleHeart', { k });
          btn.textContent = t('💗 已經送過了');
          if (r?.ok) hud.toast(t('💗 送出愛心了！{name} 會收到', { name }));
        });
        bindReplyBox(body, { k, name, net, hud }); // ✉️ 12/5 回信 → ui/AwayNews.js
        body.querySelector('#btl-keep')?.addEventListener('click', async (e) => {
          // 📜 12/15 收藏這封信 → 背包「📜 漂流瓶」
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('bottleKeep', { k });
          if (r?.ok) (btn.textContent = t('📌 已收藏')), hud.toast(t('📌 收藏好了！在 📬 我的信箱 →「📜 漂流瓶」看得到'));
          else (btn.disabled = false), hud.toast(r?.reason === 'full' ? t('收藏滿 30 封了，先拿掉幾封吧') : t('沒收藏成，再試一次吧'));
        });
        body.querySelector('#btl-rep')?.addEventListener('click', async (e) => {
          if (!confirm(t('確定要檢舉這封信嗎？'))) return;
          e.currentTarget.disabled = true;
          await net.request('bottleReport', { k });
          hud.toast(t('🚩 謝謝你，作者會看一下'));
          modal.close();
        });
      },
    );
  });
  net.on('bottleEmpty', () => hud.toast(t('🍾 打開瓶子看看⋯這次是空的，沒有信。想寫一封給有緣人？釣魚時按「🍾 寫信」'), 5000)); // 作者 11/29
  net.on('bottleHeart', ({ name, text }) => hud.toast(t('💗 {name} 撈到你的漂流瓶「{text}⋯」，送你一顆愛心！', { name, text }), 6000));
  // 🛒 熊老闆（作者 11/30）：推小攤車到處走的收購商；走到他旁邊會出現「🛒 賣東西」
  let merRoom = null;
  let merOpen = false;
  const merPlace = (r) => t(MER_ROOMS[r]?.zh ?? '');
  net.on('merchantAt', ({ room }) => {
    if (merRoom === room) return;
    merRoom = room;
    if (net.online && !cnyRed.god) hud.toast(t('🛒 熊老闆推著小攤車到「{place}」了，快去找他賣東西換松果！', { place: merPlace(room) }), 4500);
  });
  const merBtn = document.createElement('button');
  merBtn.type = 'button';
  merBtn.className = 'bait-btn mer-btn';
  merBtn.hidden = true;
  // 🛒 作者 12/6：電腦版走到熊老闆旁邊按 E 就能交易（按鈕上標一個 E）；手機、平板維持點按鈕
  const merTouch = document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;
  merBtn.innerHTML = `🛒<small>${t('賣東西')}</small>${merTouch ? '' : '<kbd class="mer-key">E</kbd>'}`;
  merBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    merBtn.hidden = true; // 作者 12/2：按下去進到攤車畫面，這顆就收起來
    openMerchant();
  });
  document.getElementById('ui').appendChild(merBtn);
  // ---------- 🚲 12/21 腳踏車雙載（作者）：朋友在騎腳踏車，走近按 E 坐後座；騎車的人下車，後座也一起下來 ----------
  const PILLION_NEAR = 1.4;
  let pillionTip = 0;
  const riderNear = () => {
    for (const r of remotes.players.values())
      if (!r.npc && r.state === 'ride' && Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z) < PILLION_NEAR) {
        // 後座已經有人了就不行
        let taken = false;
        for (const o of remotes.players.values()) if (o !== r && o.state === 'pillion' && Math.hypot(o.pos.x - r.pos.x, o.pos.z - r.pos.z) < 0.8) taken = true;
        if (!taken) return r;
      }
    return null;
  };
  const tryPillion = () => {
    const r = riderNear();
    if (!r) return false;
    actions.pillion(r.id);
    pillionLostAt = 0;
    pillionName = r.name;
    net.socket?.emit('pillionOn', { of: r.id }); // 讓大家知道我坐誰的車
    audio.sfx('tap');
    hud.toast(t('🚲 坐上 {name} 的後座！按 E 下車', { name: r.name }), 3500);
    return true;
  };
  /** 別人畫面裡：坐後座的人要黏在哪台腳踏車（最近的騎車的人，可能是我自己） */
  net.on('pillionOn', ({ id, of } = {}) => {
    const p = remotes.get(id);
    if (p) p.pillionOf = of;
  });
  RemotePlayers.riderNear = (p) => {
    // 先看他說坐誰的車（12/22：只靠距離的話，車騎快時後座慢半拍、離太遠就找不到 → 飄在後面）
    if (p.pillionOf) {
      if (p.pillionOf === net.id && actions.state === 'ride') return { x: player.position.x, z: player.position.z, ry: player.rotationY };
      const r = remotes.get(p.pillionOf);
      if (r && r.state === 'ride') return { x: r.pos.x, z: r.pos.z, ry: r.ry };
    }
    let best = null;
    let bd = 6;
    const tx = p.target.x;
    const tz = p.target.z;
    if (actions.state === 'ride') {
      const d = Math.hypot(player.position.x - tx, player.position.z - tz);
      if (d < bd) (bd = d), (best = { x: player.position.x, z: player.position.z, ry: player.rotationY });
    }
    for (const r of remotes.players.values())
      if (r !== p && r.state === 'ride') {
        const d = Math.hypot(r.pos.x - tx, r.pos.z - tz);
        if (d < bd) (bd = d), (best = { x: r.pos.x, z: r.pos.z, ry: r.ry });
      }
    return best;
  };
  // 🚙 12/28 開自己的越野車在營區繞（最多 4 人；social/campCar.js）
  const campCar = createCampCar({ scene, net, actions, player, remotes, hud, audio, room: () => roomMgr?.current, camp: rooms.campground, tipOnce });
  RemotePlayers.carOf = campCar.carOf;
  actions.onHorn = campCar.honk;
  let pillionCarryUntil = 0;
  let pillionSaid = 0;
  let pillionLostAt = 0; // 從什麼時候開始看不到騎車的人
  let pillionName = '';
  let pillionN = 0;
  const pillionFollow = (from, zone, how, n) => {
    if (n !== pillionN) return; // 12/31 車主又換區了：只去最新的那一區
    const inCar = campCar.rides(from);
    if ((!inCar && (actions.state !== 'pillion' || actions.pillionOf !== from)) || roomMgr.current !== rooms.campground) return;
    pillionCarryUntil = performance.now() + 6000;
    if (inCar) campCar.carrying();
    if (zoneBusy) return void setTimeout(() => pillionFollow(from, zone, how, n), 300); // 剛換過區還在忙：等一下再跟
    switchZone(zone, how).then(() => {
      pillionCarryUntil = performance.now() + 6000; // 12/31 手機慢：從「到了」開始算，不要還在載入就超過時間
      pillionLostAt = 0;
      if (inCar) return campCar.carrying(), campCar.say(); // 到新的區再跟大家說一次
      net.socket?.emit('pillionOn', { of: from });
    });
  };
  net.on('pillionCarry', ({ from, zone, how } = {}) => pillionFollow(from, zone, how, ++pillionN));
  // 騎車的人回營火、去別的地方（不是換區）：後座馬上下車
  net.on('playerLeft', ({ id, to }) => {
    if (actions.state === 'pillion' && id === actions.pillionOf && to && to !== 'campground') pillionLostAt = -1;
  });
  const pillionSeen = new Set();
  const pillionTick = () => {
    if (actions.state === 'ride') {
      // 💡 12/22 作者：「第一次騎顯示可以雙載」
      tipOnce('rideDouble', t('💡 腳踏車可以雙載！朋友走到你旁邊按 E（手機按互動鈕）就能坐你的後座'));
      // 騎車的人：有朋友坐上後座就說一聲
      for (const o of remotes.players.values())
        if (o.state === 'pillion' && !pillionSeen.has(o.id) && Math.hypot(o.pos.x - player.position.x, o.pos.z - player.position.z) < 0.9) {
          pillionSeen.add(o.id);
          hud.toast(t('🚲 {name} 坐上你的後座了！', { name: o.name }), 3000);
        }
      return;
    }
    pillionSeen.clear();
    if (actions.state !== 'pillion') {
      // 第一次遇到朋友騎腳踏車經過：提醒可以坐後座
      if (actions.state === 'free' && performance.now() - pillionTip > 4000) {
        pillionTip = performance.now();
        const r = riderNear();
        if (r) tipOnce('pillion', t('💡 {name} 在騎腳踏車，走近按 E（手機按互動鍵）可以坐後座', { name: r.name }));
      }
      return;
    }
    let r = remotes.get(actions.pillionOf);
    if (!r && pillionName) {
      // 騎車的人斷線重連：連線編號會變，用名字認回來
      const back = [...remotes.players.values()].find((o) => !o.npc && o.name === pillionName && o.state === 'ride' && Math.hypot(o.pos.x - player.position.x, o.pos.z - player.position.z) < 6);
      if (back) (r = back), (actions.pillionOf = back.id), (pillionSaid = 0);
    }
    if ((!r || r.state !== 'ride') && performance.now() < pillionCarryUntil) return; // 🚲 正在跟著換區：騎車的人等一下才會出現，剛出現時狀態也還沒跟上（12/22 作者：跨過去後座被放下來）
    if (performance.now() - pillionSaid > 5000) (pillionSaid = performance.now()), net.socket?.emit('pillionOn', { of: actions.pillionOf }); // 後來才進來的人也知道
    if (!r || r.state !== 'ride') {
      // 🐛 12/22 作者「一起過去但是後面下車」：一瞬間沒收到騎車的人就下車 → 看不到人等 5 秒、他下車了等 0.6 秒，真的沒有再下車
      const now = performance.now();
      if (!pillionLostAt) (pillionLostAt = now), net.socket?.emit('pillionOn', { of: actions.pillionOf }); // 看不到車主：問伺服器他是不是到別區了
      if (pillionLostAt > 0 && now - pillionLostAt < (r ? 600 : 5000)) return;
      pillionLostAt = 0;
      actions.stop();
      return hud.toast(t('🚲 到站了，下車囉'));
    }
    pillionLostAt = 0;
    pillionName = r.name;
    player.position.set(r.pos.x - Math.sin(r.ry) * 0.42, player.position.y, r.pos.z - Math.cos(r.ry) * 0.42);
    player.rotationY = r.ry + Math.PI / 2;
    player.velocity?.set?.(0, 0, 0);
  };
  const merBefore = () => {
    if (merBtn.hidden || roomMgr.current?.interactHint?.(actions)) return false; // 12/8 作者：熊老闆旁邊有東西可以採／撿，E 先採（找熊老闆按 🛒 按鈕）
    merBtn.hidden = true;
    openMerchant();
    return true;
  };
  actions.beforeInteract = () => tryPillion() || campCar.tryOn() || tmap?.interact() || eggFest?.interact() || chickUI?.interact() || squirrels?.interact() || merBefore(); // 🚲 先看旁邊有沒有朋友在騎腳踏車
  const merNearMe = () => {
    for (const r of remotes.players.values()) if (r.mc && Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z) < MER_NEAR) return true;
    return false;
  };
  let merTab = 'sell';
  let merPick = null; // 🧸 3D 預覽在看哪一件
  const merPv = new FurniturePreview(300, 190);
  async function openMerchant() {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const info = await net.request('merInfo', {});
    if (!info?.ok) return;
    const tabs = (v) => `<div class="shop-cats mer-tabs">${[['sell', t('💰 賣東西')], ['trade', t('🔄 交換限定擺飾')], ...(v.enn?.on ? [['enn', t('🏮 緣日材料')]] : [])].map(([id, l]) => `<button type="button" data-mtab="${id}" class="${merTab === id ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const sellHtml = (v) => {
      const left = v.cap - v.sold;
      return `<div class="dex-note">${t('🐻 「今天我在收這幾樣，拿來賣給我吧！」')}</div>
        ${v.wants
          .map((w) => {
            const can = w.vip ? w.have : Math.min(w.have, Math.floor(left / w.price)); // 🫧 珍珠不算每天上限
            return `<div class="mer-row"><span class="mer-ic">${w.icon}</span><span class="mer-nm">${escapeHtml(t(w.zh))}<small>${t('一個 {p} 🌰・我有 {n} 個', { p: w.price, n: w.have })}${!w.vip && w.have > 0 && left > 1 && left < w.price ? `<br>${t('今天只剩 {n} 🌰 的額度，不夠買這個', { n: left })}` : ''}</small></span>
              <button type="button" class="mini-btn" data-sell="${w.id}" data-n="1" ${can > 0 ? '' : 'disabled'}>${t('賣 1 個')}</button>
              <button type="button" class="mini-btn" data-sell="${w.id}" data-n="${can}" ${can > 1 ? '' : 'disabled'}>${t('全部賣')}${can > 1 ? ` ×${can}` : ''}</button></div>`;
          })
          .join('')}
        <div class="dex-note">${t('今天已經換了 {a} / {b} 🌰', { a: v.sold, b: v.cap })}${left < Math.min(...v.wants.filter((w) => !w.vip).map((w) => w.price)) ? `・${t('今天收滿了，明天再來！')}` : ''}</div>
        <div class="dex-note">${t('熊老闆每 15～20 分鐘會推著小攤車換地方，收的東西每天不一樣')}</div>`;
    };
    // 🔄 以物易物（作者 11/30 規劃）：每天只擺 1 款出來換（5 款輪流），同一款每人 1 個，用東西換、不用松果
    const needChips = (x, v) =>
      [
        ...x.need.map((sp) => {
          const have = haveOf(v.basket ?? {}, sp);
          return `<span class="need ${have >= sp.n ? 'ok' : ''}">${specLabel(sp, t)} ${Math.min(have, sp.n)}/${sp.n}</span>`;
        }),
        ...(x.dish ? [`<span class="need ${(v.dishN ?? 0) >= x.dish ? 'ok' : ''}">🍲 ${t('任意料理')} ${Math.min(v.dishN ?? 0, x.dish)}/${x.dish}</span>`] : []),
        ...(x.fish ? [`<span class="need ${(v.fishN ?? 0) >= x.fish ? 'ok' : ''}">🐟 ${t('任意魚')} ${Math.min(v.fishN ?? 0, x.fish)}/${x.fish}</span>`] : []),
      ].join('');
    const card = (x, st, label, cls = '') => {
      const f = FURNITURE_BY_ID[x.id];
      return `<div class="mer-trade mer-today ${cls}"><button type="button" class="mer-ic mer-pvbtn${merPick === x.id ? ' on' : ''}" data-mpv="${x.id}" title="${t('看 3D 模型')}">${f?.icon ?? '🎁'}</button><div class="mer-tinfo"><b>${label.replace('{name}', escapeHtml(f?.name ?? x.id))}</b><div class="mer-needs">${needChips(x, v0)}</div></div>
        ${st?.got ? `<span class="mer-done">${t('✅ 已經換過了')}</span>` : `<button type="button" class="mini-btn mer-go" data-trade="${x.id}" ${st?.ok ? '' : 'disabled'}>${t('🔄 換')}</button>`}</div>`;
    };
    let v0 = info;
    // 🔄 以物易物（作者 11/30 規劃、12/2 加每月限定＋集滿獎勵＋每日委託）
    // 🧺 12/19 熊老闆海鮮箱（每週一次，任意 10 樣海鮮）
    const seaBlock = (v) => {
      const sv = v.sea;
      if (!sv) return '';
      tipOnce('seabox', t('💡 熊老闆新的「🧺 海鮮箱」：每週交 10 樣蜆、蝦、蟹、牡蠣、章魚、小管，第一次送螃蟹浮球網架'));
      const f = FURNITURE_BY_ID[sv.furn];
      const prize = sv.first ? `${f?.icon ?? '🦀'} ${escapeHtml(f?.name ?? '')}` : `⚓ ${t('深水餌')} ×1`;
      return `<div class="mer-trade mer-job mer-sea"><span class="mer-ic">🧺</span><div class="mer-tinfo"><b>${t('海鮮箱（每週一次）')}</b><small>${t('交任意 {need} 樣海鮮（蜆、蝦、蟹、牡蠣、章魚、小管），送你 {prize}', { need: sv.need, prize })}・${t('現在有 {n} 樣', { n: sv.n })}</small></div>
        ${sv.done ? `<span class="mer-done">${t('✅ 這週交過了')}</span>` : `<button type="button" class="mini-btn mer-go" data-sea="1" ${sv.n >= sv.need ? '' : 'disabled'}>${t('交給他')}</button>`}</div>`;
    };
    const jobBlock = (v) => seaBlock(v) + jobBlock0(v);
    const jobBlock0 = (v) => {
      const j = v.job;
      const lure = j ? LURES[j.lure] : null;
      return j
        ? `<div class="mer-trade mer-job"><span class="mer-ic">📋</span><div class="mer-tinfo"><b>${t('熊老闆的委託')}</b><small>${t('幫我收一下這些，送你 1 包 {icon} {name}', { icon: lure?.icon ?? '', name: t(lure?.zh ?? '') })}</small><div class="mer-needs">${needChips(j, v)}</div></div>
          ${j.done ? `<span class="mer-done">${t('✅ 今天完成了')}</span>` : `<button type="button" class="mini-btn mer-go" data-job="1" ${j.ok ? '' : 'disabled'}>${t('交給他')}</button>`}</div>`
        : '';
    };
    const pvBlock = (p) => {
      const pf = FURNITURE_BY_ID[p];
      return `<div class="mer-pv"><div class="mer-pv-slot" id="mer-pv"></div><small>${pf ? `${pf.icon} ${escapeHtml(pf.name)}・` : ''}${t('拖曳可以轉著看；點下面的圖示換一件')}</small></div>`;
    };
    const tradeHtml = (v) => {
      v0 = v;
      if (v.week) {
        // 🐻 1/1 起：本週新貨＋舊貨架（ui/merWeekView.js）
        const ids = [...v.week.news, ...v.week.old].map((x) => x.id);
        const r = merWeekHtml(v, { card, jobHtml: jobBlock(v), pvHtml: pvBlock, pick: ids.includes(merPick) ? merPick : null });
        merPick = r.pick;
        return r.html;
      }
      const x = MER_TRADE_BY_ID[v.today] ?? MER_TRADES[0];
      const st = v.trades?.find((y) => y.id === x.id);
      const mon = v.monthly ? MER_TRADE_BY_ID[v.monthly.id] : null;
      if (!merPick || !FURNITURE_BY_ID[merPick]) merPick = mon?.id ?? x.id; // 🧸 3D 預覽先看本月限定／今天那款
      const others = (v.trades ?? [])
        .filter((y) => y.id !== x.id)
        .map((y) => {
          const fy = FURNITURE_BY_ID[y.id];
          return `<button type="button" class="mer-other ${y.got ? 'got' : ''}${merPick === y.id ? ' on' : ''}" data-mpv="${y.id}">${fy?.icon ?? ''} ${escapeHtml(fy?.name ?? y.id)}${y.got ? ' ✅' : ''}</button>`;
        })
        .join('');
      const b = v.bonus;
      const bonusHtml = b
        ? `<div class="mer-bonus ${b.got ? 'got' : ''}">${b.got ? `🏅 ${escapeHtml(FURNITURE_BY_ID[b.id]?.name ?? '')} ✅` : `🎁 ${t('5 款都換到，熊老闆會再送你一個神秘的東西')}（${b.n}/${b.of}）`}</div>`
        : '';
      const jobHtml = jobBlock(v);
      return `<div class="dex-note">${t('🐻 「這些是我的收藏，小舖買不到喔！每天只拿 1 款出來換」')}</div>
        ${pvBlock(merPick)}
        ${mon ? card(mon, v.monthly, t('🗓️ 本月限定：{name}'), 'mer-mon') : ''}
        ${card(x, st, t('今天：{name}'))}
        ${jobHtml}
        ${bonusHtml}
        <div class="dex-note">${t('其他款會輪流出來（每款每人只能換 1 個）：')}</div><div class="mer-others">${others}</div>
        <div class="dex-note">${t('換到的擺飾會放進帳篷的背包；魚、料理會從最多的那種開始拿')}</div>`;
    };
    const draw = (body, v) => {
      if (merTab === 'enn' && !v.enn?.on) merTab = 'sell';
      // 🏮 1/14 起：緣日手作的限量材料（每人每天各 2 個）
      const ennHtml = (vv) => `<div class="dex-note">${t('🐻 「緣日手作要用的材料，每天限量，一人各 2 個喔！」')}</div>${(vv.enn?.list ?? []).map((m) => `<div class="mer-row"><span class="mer-ic">${m.icon}</span><span class="mer-nm">${escapeHtml(t(m.zh))}<small>${t('一個 {p} 🌰・我有 {n} 個・今天還能買 {l} 個', { p: m.price, n: m.have, l: m.left })}</small></span><button type="button" class="mini-btn" data-enn="${m.id}" ${m.left > 0 ? '' : 'disabled'}>${t('買 1 個')}</button></div>`).join('')}<div class="dex-note">${t('材料拿去緣日看板的「🛠️ 緣日手作」做屋台攤位、小神轎')}</div>`;
      body.innerHTML = cnyRed.godHtml() + tabs(v) + (merTab === 'trade' ? tradeHtml(v) : merTab === 'enn' ? ennHtml(v) : sellHtml(v));
      cnyRed.bindGod(body, () => draw(body, v)); // 🧧 初五好運籤
      body.querySelectorAll('[data-enn]').forEach((b) =>
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await net.request('merEnn', { id: b.dataset.enn });
          if (!r?.ok) return (b.disabled = false), hud.toast(r?.reason === 'far' ? t('熊老闆走遠了，靠近一點再買') : r?.reason === 'limit' ? t('今天這樣買完了，明天再來！') : r?.reason === 'poor' ? t('松果不夠喔 🌰') : t('沒買成，再試一次吧'));
          audio.sfx('ding');
          hud.toast(t('🐻 「拿去吧！做個漂亮的東西」'), 2500);
          draw(body, r);
        }),
      );
      // 🧸 12/5 施工區 10：交換站的擺飾 3D 預覽（視窗關掉、切到「賣東西」會自己釋放）
      if (merTab === 'trade') {
        merPv.set(merPick);
        merPv.mount(body.querySelector('#mer-pv'));
        // 💡 12/19 海鮮箱亮燈引導：第一次看到「🧺 海鮮箱」那一格亮 6 秒
        const seaRow = body.querySelector('[data-sea]')?.closest('.mer-trade') ?? body.querySelector('.mer-sea');
        let seen = true;
        try {
          seen = !!localStorage.getItem('cc_glow_sea');
          if (!seen && seaRow) localStorage.setItem('cc_glow_sea', '1');
        } catch {
          /* 存不了就不亮 */
        }
        if (!seen && seaRow) {
          seaRow.classList.add('tut-glow');
          setTimeout(() => seaRow.classList.remove('tut-glow'), 6000);
        }
      }
      body.querySelectorAll('[data-mpv]').forEach((b) => b.addEventListener('click', () => ((merPick = b.dataset.mpv), draw(body, v0))));
      body.querySelectorAll('[data-mtab]').forEach((b) => b.addEventListener('click', () => ((merTab = b.dataset.mtab), draw(body, v))));
      body.querySelectorAll('[data-sell]').forEach((b) =>
        b.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('merSell', { id: btn.dataset.sell, n: Number(btn.dataset.n) });
          if (!r?.ok) {
            hud.toast(r?.reason === 'far' ? t('熊老闆走遠了，靠近一點再賣') : r?.reason === 'cap' ? t('今天收滿了，明天再來！') : t('沒賣成，再試一次吧'));
            if (r?.wants) draw(body, r);
            else btn.disabled = false;
            return;
          }
          if (r.basket) basket = r.basket;
          if (r.dishes) dishes = r.dishes;
          audio.sfx('ding');
          hud.toast(t('🐻 「謝謝惠顧！」拿到 {n} 顆松果 🌰', { n: r.gain }), 3000);
          draw(body, r);
        }),
      );
      body.querySelector('[data-sea]')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        const r = await net.request('merSea', {});
        if (!r?.ok) {
          hud.toast(r?.reason === 'far' ? t('熊老闆走遠了，靠近一點再換') : r?.reason === 'need' ? t('海鮮還不夠喔') : r?.reason === 'bagFull' ? t('魚餌背包滿了，先用掉一些') : r?.reason === 'done' ? t('這週交過了，下週再來！') : t('沒換成，再試一次吧'));
          if (r?.wants) draw(body, r);
          return;
        }
        if (r.basket) basket = r.basket;
        if (r.home) setMyHome(r.home);
        if (r.lures) {
          lureBag = r.lures;
          if (shopPanelRef) shopPanelRef.lureBag = lureBag;
        }
        audio.sfx('ding');
        hud.toast(r.seaGot === 'deep' ? t('🐻 「海鮮收到啦！這包深水餌給你」') : t('🐻 「謝啦！這個螃蟹網架送你，放在帳篷裡很有海邊的感覺」'), 4500);
        draw(body, r);
      });
      body.querySelectorAll('[data-job]').forEach((b) =>
        b.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('merJob', {});
          if (!r?.ok) {
            hud.toast(r?.reason === 'far' ? t('熊老闆走遠了，靠近一點再換') : r?.reason === 'need' ? t('東西還不夠喔') : r?.reason === 'bagFull' ? t('魚餌背包滿了，先用掉一些') : t('沒換成，再試一次吧'));
            if (r?.wants) draw(body, r);
            else btn.disabled = false;
            return;
          }
          if (r.basket) basket = r.basket;
          if (r.dishes) dishes = r.dishes;
          if (r.lures) {
            lureBag = r.lures;
            if (shopPanelRef) shopPanelRef.lureBag = lureBag;
          }
          audio.sfx('ding');
          const L = LURES[r.jobDone];
          hud.toast(t('🐻 「幫大忙了！」拿到 1 包 {icon} {name}', { icon: L?.icon ?? '', name: t(L?.zh ?? '') }), 3500);
          draw(body, r);
        }),
      );
      body.querySelectorAll('[data-trade]').forEach((b) =>
        b.addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('merTrade', { id: btn.dataset.trade });
          if (!r?.ok) {
            hud.toast(r?.reason === 'far' ? t('熊老闆走遠了，靠近一點再換') : r?.reason === 'noTent' ? t('先買帳篷，才能放家具 ⛺') : r?.reason === 'need' ? t('東西還不夠喔') : r?.reason === 'got' ? t('這一款你已經換過了') : r?.reason === 'notToday' ? t('今天不是換這一款喔') : r?.reason === 'oldFull' ? t('這週的舊貨換完了，下週五再來') : t('沒換成，再試一次吧'));
            if (r?.wants) draw(body, r);
            else btn.disabled = false;
            return;
          }
          if (r.basket) basket = r.basket;
          if (r.dishes) dishes = r.dishes;
          if (r.home) setMyHome?.(r.home);
          audio.sfx('bell');
          const f = FURNITURE_BY_ID[r.traded];
          hud.toast(t('🐻 「成交！」換到 {icon} {name}，放進帳篷的背包了', { icon: f?.icon ?? '', name: f?.name ?? '' }), 4500);
          if (r.bonusGot) {
            const fb = FURNITURE_BY_ID[r.bonusGot];
            setTimeout(() => hud.toast(r.bonusGot === 'mer_belly' ? t('🐻 「春天的 4 件都被你收齊了！累了就躺上來」🎁 {icon} {name}', { icon: fb?.icon ?? '', name: fb?.name ?? '' }) : r.bonusGot === 'mer_rocker' ? t('🐻 「5 件新貨都被你收齊了！坐坐看」🎁 {icon} {name}', { icon: fb?.icon ?? '', name: fb?.name ?? '' }) : r.bonusGot === 'mer_lantern' ? t('🐻 「招財熊老闆 4 件都被你收齊了！這個送你」🎁 {icon} {name}', { icon: fb?.icon ?? '', name: fb?.name ?? '' }) : t('🐻 「5 款都被你收齊了！這個送你」🎁 {icon} {name}', { icon: fb?.icon ?? '', name: fb?.name ?? '' }), 6000), 4600);
          }
          draw(body, r);
        }),
      );
    };
    modal.open(t('🛒 熊老闆的小攤車'), '<div></div>', (body) => draw(body, info));
  }
  /** 每 0.25 秒：釣魚時顯示「🐟 撒」按鈕、飼料還剩多久 */
  let baitUiT = 0;
  const baitTick = (dt) => {
    if ((baitUiT -= dt) > 0) return;
    baitUiT = 0.25;
    // 🏆 11/27 起上方的「湖畔排行」按鈕拿掉（改在租船看板、河畔木牌裡）
    const rb = document.getElementById('fish-board-btn');
    if (rb) rb.hidden = isOpen({ from: BOAT_FROM });
    placeBuff();
    const fishingNow = ['fish', 'boat'].includes(actions.state);
    // 🐟 作者 11/30「我有庫存，按鈕卻一直叫我買」：魚飼料可能從別的地方拿到（每週任務獎勵、別的裝置買的⋯），
    //   這邊記的數字沒跟上 → 每次開始釣魚時，跟伺服器對一次背包裡有幾包
    if (fishingNow && !baitTick._was && net.online) {
      net.request('boatInfo', {}).then((r) => {
        if (!r?.ok) return;
        baitBag = r.bait ?? baitBag;
        shopPanel.baitBag = baitBag;
        if (r.feedLeft) baitUntil = Date.now() + r.feedLeft;
      });
    }
    baitTick._was = fishingNow;
    if (actions.state === 'fish' || fishing.busy) lastFishAt = performance.now(); // ⛵ 剛釣完 2 秒內不能下船（防連按誤觸）
    // 🐟 作者 11/27：坐船的朋友走不到看板、小舖 → 釣魚時一直有「🐟 撒」按鈕；背包沒有魚飼料時按鈕變「買」（確認後買一包、直接撒）
    const buyOnBoat = fishingNow && !baitBag && baitUntil <= Date.now() && isOpen({ from: BOAT_FROM });
    const btnOn = fishingNow && (baitBag > 0 || buyOnBoat) && isOpen({ from: BOAT_FROM });
    baitBtn.hidden = !btnOn;
    baitBtn._buy = buyOnBoat;
    bottleBtn.hidden = !fishingNow;
    merBtn.hidden = modal.isOpen || !(actions.state === 'free' && merNearMe()); // 12/4：只要旁邊有熊老闆的攤車就出現（不再等「熊老闆到了」的通知） // 🛒 走到熊老闆旁邊
    if (!merBtn.hidden) merBtn.classList.toggle('noE', !!roomMgr.current?.interactHint?.(actions)); // 旁邊有東西可以採：E 給採集，按鈕上的 E 先藏起來
    // 🪱 作者 11/29：特殊魚餌圓鈕夾在「🐟 撒」跟「🍾 寫信」中間
    const lureN = LURE_IDS.reduce((a, k) => a + (lureBag[k] ?? 0), 0) + (baitBag ?? 0);
    const lure1204 = open1204(); // 🗓️ 12/4 凌晨才換成合併的「🪱 魚餌」按鈕；之前照舊「🐟 撒」
    const lureOn = lure1204 && fishingNow && isOpen({ from: BOAT_FROM }); // 作者 11/29：魚飼料、夜光餌、深水餌合併成這一顆，沒有餌也顯示（按了可以當場買）
    lureBtn.hidden = !lureOn;
    if (lure1204) baitBtn.hidden = true; // 原本的「🐟 撒」併進「🪱 魚餌」
    if (lureOn) {
      lureBtn.style.setProperty('--lv', 0);
      const lt = lureN ? `🪱<small>${t('魚餌')} ×${lureN}</small>` : `🪱<small>${t('買餌')}</small>`;
      if (lureBtn._t !== lt) (lureBtn._t = lt), (lureBtn.innerHTML = lt);
    }
    bottleBtn.classList.toggle('stk', true);
    bottleBtn.style.setProperty('--lv', lureOn || !baitBtn.hidden ? 1 : 0); // 作者 11/30：12/4 前「🐟 撒」還在時，寫信要排到它上面（之前疊在一起）
    if (btnOn) {
      const txt = buyOnBoat ? `🐟<small>${t('買')} ${FEED_PRICE}🌰</small>` : `🐟<small>${t('撒')} ×${baitBag}</small>`;
      if (baitBtn._t !== txt) (baitBtn._t = txt), (baitBtn.innerHTML = txt);
    }
    const left = baitUntil - Date.now();
    // 😋 作者 11/27「吃料理的時間沒看到了，只有魚餌剩下時間」：釣魚時料理效果也一起顯示在這條（右上角的小字太不明顯）
    const fb = activeBuff(buff);
    const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
    const lureLeft = lureNow ? lureNow.until - Date.now() : 0;
    const chipOn = fishingNow && (left > 0 || !!fb || lureLeft > 0) && !document.getElementById('fish-card')?.classList.contains('show');
    baitChip.hidden = !chipOn;
    // 料理效果已經寫在這條裡：右上角那顆小的先藏起來（手機上兩個疊在一起）
    const bc = document.getElementById('buff-chip');
    if (bc) bc.classList.toggle('dup-hide', chipOn && !!fb);
    if (chipOn) {
      const parts = [];
      // ⏳ 作者 11/30「飼料時間是？」：「飼料 17:00」看起來像下午五點 → 前面加「剩」，一看就知道是倒數
      const left2 = (ms) => t('剩 {t}', { t: mmss(ms) });
      if (fb) parts.push(`${fb.icon} ${t(fb.zh)} ${left2(fb.until - Date.now())}`);
      // 📱 作者 11/28「平板、手機位置也要留意」：手機（窄或橫放矮）只寫「🐟 飼料 9:57」，短一點不擋畫面
      const small = window.innerWidth < 600 || window.innerHeight < 500;
      if (left > 0) parts.push(small ? `🐟 ${t('飼料')} ${left2(left)}` : t('🐟 飼料 {t}・魚上鉤比較快', { t: left2(left) }));
      if (lureLeft > 0) {
        const L = ALL_LURES[lureNow.k] ?? LURES.glow;
        const paused = lureContest();
        parts.push(small ? `${L.icon} ${left2(lureLeft)}${paused ? ` ${t('暫停')}` : ''}` : `${L.icon} ${t(L.zh)} ${left2(lureLeft)}・${paused ? t('釣魚大賽中沒效果') : t(L.hint)}`);
      }
      baitChip.textContent = parts.join('　');
      // 📌 作者 11/28（電腦）：飼料這條會上上下下（原本有提示跳出來就往下躲，有時候躲到浮標、釣魚按鈕上）
      //   → 固定在上方活動提示那幾行的正下方、靠左對齊（不跟著提示跑，不擋畫面中間）
      const fc = document.querySelector('.river-fire');
      let y = belowHud();
      if (fc && !fc.hidden) y = Math.max(y, Math.round(fc.getBoundingClientRect().bottom + 6)); // 營火河畔的「火多旺」小條在的話排在它下面
      const ref = ['event-line', 'today'].map((id) => document.getElementById(id)).find((e) => e && !e.hidden && e.offsetParent);
      const x = ref ? Math.max(8, Math.round(ref.getBoundingClientRect().left)) : 14;
      if (baitChip._y !== y || baitChip._x !== x) {
        baitChip._y = y;
        baitChip._x = x;
        baitChip.style.top = `${y}px`;
        baitChip.style.left = `${x}px`;
        baitChip.style.transform = 'none';
      }
    }
  };
  const fmtLeft = (ms) => t('{m} 分 {s} 秒', { m: Math.floor(ms / 60000), s: Math.floor((ms % 60000) / 1000) });
  // 🛥️ 自己的船（作者 11/29）：買一艘（選船、顏色、名字）、改名字顏色
  const hexCss = (n) => `#${n.toString(16).padStart(6, '0')}`;
  const colorDots = (sel) =>
    `<div class="myb-colors">${BOAT_COLORS.map((x) => `<button type="button" data-bc="${x.id}" class="${x.id === sel ? 'on' : ''}" title="${t(x.zh)}" style="background:${x.c == null ? 'linear-gradient(135deg,#e8a23a 50%,#fbfaf6 50%)' : hexCss(x.c)}"></button>`).join('')}</div>`;
  let onMyBoatChange = null; // 小舖顯示的船名跟著更新
  // 🛥️ 作者 12/6：三種船都能各買一艘 → info.boats＝{ 船種: { c, nm } }；edit＝要改的那艘船種（true＝現在選的）
  const ownedBoats = (info) => info.boats ?? (info.myBoat ? { [info.myBoat.k]: info.myBoat } : {});
  const openMyBoat = (info, edit) => {
    const owned = ownedBoats(info);
    const ek = edit === true ? info.myBoat?.k : edit || null;
    edit = !!ek;
    let pickK = edit ? ek : (BOAT_LIST.find((k) => !owned[k.id])?.id ?? 'row');
    let pickC = edit ? owned[ek]?.c ?? 0 : 0;
    const typeCards = () =>
      BOAT_LIST.map((k) => `<button type="button" class="boat-card${k.id === pickK ? ' on' : ''}" data-mk="${k.id}" ${owned[k.id] ? 'disabled' : ''}><span class="bc-icon">${k.icon}</span><b>${t(k.zh)}</b><small>${t('{n} 人座', { n: k.people })}</small><em>${owned[k.id] ? t('✅ 已經有了') : `🌰 ${OWN_BOAT_PRICE[k.id].toLocaleString()}`}</em></button>`).join('');
    modal.open(
      edit ? t('🛥️ 改我的船') : t('🛥️ 買一艘自己的船'),
      `${edit ? '' : `<div class="dex-note">${t('買了永久是你的：在租船看板按「開我的船」免費出發、不限時間，想下船時再下船；你在湖畔的時候，船會停在湖的左右兩邊，大家都看得到船名')}</div><div class="boat-pick" id="myb-types">${typeCards()}</div>`}
       <img class="myb-pic" id="myb-pic" alt="">
       <div class="dex-note">${t('🎨 船的顏色')}</div>${colorDots(pickC)}
       <div class="dex-note">${t('✏️ 船的名字（最多 {n} 個字）', { n: OWN_NAME_MAX })}</div>
       <input class="myb-name" maxlength="${OWN_NAME_MAX}" value="${escapeHtml(edit ? owned[ek]?.nm ?? '' : '')}" placeholder="${t('例如：小鯨號')}">
       <button type="button" class="shop-buy-tent" id="myb-go">${edit ? t('💾 存起來') : t('🛥️ 買下來')}</button>`,
      (body) => {
        // 🎨 作者 12/4「船隻顏色也要能預覽」：選船、選顏色，上面的圖跟著換
        const pic = () => {
          const el = body.querySelector('#myb-pic');
          if (el) el.src = snapshot(`myboat:${pickK}:${pickC}`, () => buildBoatPreview(pickK, pickC));
        };
        pic();
        const bindTypes = () =>
          body.querySelectorAll('[data-mk]').forEach((b) =>
            b.addEventListener('click', () => {
              pickK = b.dataset.mk;
              body.querySelector('#myb-types').innerHTML = typeCards();
              bindTypes();
              pic();
            }),
          );
        bindTypes();
        body.querySelectorAll('[data-bc]').forEach((b) =>
          b.addEventListener('click', () => {
            pickC = Number(b.dataset.bc);
            body.querySelectorAll('[data-bc]').forEach((x) => x.classList.toggle('on', x === b));
            pic();
          }),
        );
        body.querySelector('#myb-go').addEventListener('click', async () => {
          const nm = body.querySelector('.myb-name').value.trim();
          if (edit) {
            const r = await net.request('myBoatEdit', { k: ek, c: pickC, nm });
            if (!r?.ok) return hud.toast(t('沒存成，再試一次吧'));
            onMyBoatChange?.(r.myBoat, r.boats);
            modal.close();
            return hud.toast(t('🛥️ 改好了！'), 3000);
          }
          if (!nm) return hud.toast(t('幫船取個名字吧 ✏️'));
          const k = BOATS[pickK];
          if (!(await confirmBuy.ask({ icon: k.icon, name: t('自己的{name}「{nm}」', { name: t(k.zh), nm }), price: OWN_BOAT_PRICE[pickK], coins: pinecones }))) return;
          const r = await net.request('myBoatBuy', { k: pickK, c: pickC, nm });
          if (!r?.ok) return hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'have' ? t('這種船你已經有了，挑另一種吧') : t('現在買不了，等一下再試'));
          modal.close();
          audio.sfx('bell');
          onMyBoatChange?.(r.myBoat, r.boats);
          hud.toast(t('🛥️ 「{nm}」是你的了！在租船看板按「開我的船」就能出發', { nm: r.myBoat.nm }), 6000);
        });
      },
    );
  };
  actions.onBoatSign = async () => {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const info = await net.request('boatInfo', {});
    if (!info?.ok) return;
    if (!info.open) return hud.toast(t('⛵ 11/27 開放租船喔'));
    if (braceIsOn()) hud.toast(t('🚣 划船競速進行中，請先不要租船喔～比賽會送一艘免費的比賽船'), 6000); // 作者 12/12：每次都有人先租船在跑道上划
    const owned = ownedBoats(info);
    const ownList = BOAT_LIST.filter((k) => owned[k.id]);
    const buyMore = info.more && ownList.length && ownList.length < BOAT_LIST.length ? `<button type="button" class="mini-btn myb-buy" data-mybuy>${t('🛥️ 再買一艘不一樣的船（收集三種）')}</button>` : '';
    // 🛥️ 作者 12/6：每艘自己的船一張「開這艘」＋「改名字、顏色」
    const myCard = ownList.length
      ? ownList
          .map((k) => {
            const b = owned[k.id];
            return `<div class="myb-row"><button type="button" class="boat-card myb-go" data-mine="${k.id}" ${info.ownFull ? 'disabled' : ''}><span class="bc-icon">${k.icon}</span><b>${t('🛥️ 開我的船「{nm}」', { nm: escapeHtml(b.nm || t(k.zh)) })}</b><em>${t('免費・不限時間')}</em></button><button type="button" class="mini-btn" data-myedit="${k.id}">${t('✏️ 改名字、顏色')}</button></div>`;
          })
          .join('') + buyMore
      : open1204()
        ? `<button type="button" class="mini-btn myb-buy" data-mybuy>${t('🛥️ 買一艘自己的船（🌰 2,000 起，永久）')}</button>`
        : `<button type="button" class="mini-btn myb-buy" disabled>${t('🛥️ 自己的船：12/4（五）凌晨開賣')}</button>`;
    const cr = info.cred && BOATS[info.cred.k];
    const credCard = cr
      ? `<button type="button" class="boat-card myb-go" data-cred="${cr.id}"><span class="bc-icon">${cr.icon}</span><b>${t('⛵ 接著划剛剛的{name}', { name: t(cr.zh) })}</b><em>${t('免費・還剩 {n} 分鐘', { n: Math.max(1, Math.round(info.cred.left / 60000)) })}</em></button>`
      : '';
    modal.open(
      t('⛵ 租船'),
      `${rankTab(t('⛵ 租船'))}${credCard}${myCard}<div class="dex-note">${t('租 10 分鐘：自己划、在湖上哪裡都能釣魚，還有 ⛵ 船釣限定魚！朋友走到船旁邊按 E 就能免費坐上來。')}</div>
      <div class="boat-pick">${BOAT_LIST.map((k) => `<button type="button" class="boat-card" data-boat="${k.id}" ${info.full ? 'disabled' : ''}><span class="bc-icon">${k.icon}</span><b>${t(k.zh)}</b><small>${t('{n} 人座', { n: k.people })}</small><em>🌰 ${k.price}</em></button>`).join('')}</div>
      ${info.full ? `<div class="shop-hint">${t('船都租出去了，等一下再來')}</div>` : ''}
      <div class="dex-note"><b>${t('🐟 特殊魚飼料')}</b>・${t('{n} 🌰：買了放進背包，釣魚時按「🐟 撒」，10 分鐘內魚上鉤比較快（等待時間減半）', { n: FEED_PRICE })}</div>
      <button type="button" class="mini-btn" data-feed>${t('🐟 買一包魚飼料 🌰 {n}', { n: FEED_PRICE })}${info.bait ? `（${t('背包裡 {n} 包', { n: info.bait })}）` : ''}</button>
      <div class="dex-note">${t('⏰ 時間到船會自己划回碼頭。🐳 傳說中，湖裡住著一隻藍鯨寶寶⋯')}</div>`,
      (body) => {
        bindRankTab(body);
        body.querySelector('[data-mybuy]')?.addEventListener('click', () => openMyBoat(info, false));
        body.querySelectorAll('[data-myedit]').forEach((b) => b.addEventListener('click', () => openMyBoat(info, b.dataset.myedit)));
        body.querySelectorAll('[data-mine]').forEach((btn) => btn.addEventListener('click', async () => {
          lake.boats.hideOwnMoor(true); // 🛥️ 12/5 施工區 5：一按出發，岸邊那艘先藏起來（不用等伺服器，才不會同時看到兩艘）
          const r = await net.request('boatRent', { mine: true, k: btn.dataset.mine });
          if (r?.ok) {
            modal.close?.();
            audio.splash?.();
          } else (lake.boats.hideOwnMoor(false), hud.toast(r?.reason === 'full' ? t('湖上自己的船太多了，等一下再來') : r?.reason === 'already' ? t('你已經在船上了') : r?.reason === 'far' ? t('走到租船看板旁邊再出發') : t('現在開不了，等一下再試')));
        }));
        body.querySelector('[data-cred]')?.addEventListener('click', async (e) => {
          const r = await net.request('boatRent', { k: e.currentTarget.dataset.cred });
          if (r?.ok) {
            modal.close?.();
            audio.splash?.();
          } else hud.toast(r?.reason === 'full' ? t('船都租出去了，等一下再來') : r?.reason === 'already' ? t('你已經在船上了') : r?.reason === 'far' ? t('走到租船看板旁邊再租') : t('現在租不了，等一下再試'));
        });
        for (const b of body.querySelectorAll('[data-boat]'))
          b.addEventListener('click', async () => {
            const k = BOAT_LIST.find((x) => x.id === b.dataset.boat);
            if (!(await confirmBuy.ask({ icon: k.icon, name: t('{name}（10 分鐘）', { name: t(k.zh) }), price: k.price, coins: pinecones }))) return;
            const r = await net.request('boatRent', { k: k.id });
            if (r?.ok) {
              modal.close?.();
              audio.splash?.();
            } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'full' ? t('船都租出去了，等一下再來') : r?.reason === 'already' ? t('你已經在船上了') : r?.reason === 'far' ? t('走到租船看板旁邊再租') : r?.reason === 'later' ? t('⛵ 11/27 開放租船喔') : t('現在租不了，等一下再試'));
          });
        body.querySelector('[data-feed]')?.addEventListener('click', async () => {
          if (await buyBait()) modal.close?.();
        });
      },
    );
  };
  let boatSendT = 0;
  // ⏰ 作者 11/27：船的時間快到了 → 船主問「再划 10 分鐘？還是回碼頭？」；坐別人船的人提醒一下
  let boatAskedFor = 0; // 這段時間（until）已經問過了
  const boatTimeAsk = () => {
    const m = lake.boats.mine();
    if (!m) return;
    if (m.d.mine) return; // 🛥️ 自己的船不限時間，不用問
    const left = m.d.until - Date.now();
    if (left > 60 * 1000 || left <= 0 || boatAskedFor === m.d.until) return;
    // 作者 11/30「按太快直接回岸上」：正在釣魚（或剛釣完 2 秒內）先不跳，等手停下來再問
    if (left > 15 * 1000 && performance.now() - lastFishAt < 2000) return;
    boatAskedFor = m.d.until;
    if (!m.owner) return hud.toast(t('⏰ 船還剩 1 分鐘，時間到會划回碼頭'), 5000);
    const k = BOAT_LIST.find((x) => x.id === m.d.k) ?? BOAT_LIST[0];
    const own = !!m.d.mine; // 🛥️ 自己的船：免費再續 30 分鐘
    modal.open(
      t('⏰ 船的時間快到了'),
      `<div class="dex-note">${own ? t('還剩大約 1 分鐘。要再划 30 分鐘嗎？自己的船免費。') : t('還剩大約 1 分鐘。要再划 10 分鐘嗎？船上的朋友不用下船。')}</div>
      <div class="boat-pick"><button type="button" class="boat-card" data-ext disabled><span class="bc-icon">${k.icon}</span><b>${own ? t('再划 30 分鐘') : t('再划 10 分鐘')}</b><em>${own ? t('免費') : `🌰 ${k.price}`}</em></button></div>
      <button type="button" class="mini-btn ghost" data-later>${t('先不用')}</button>
      <button type="button" class="mini-btn" data-feed>${t('🐟 順便買一包魚飼料 🌰 {n}', { n: FEED_PRICE })}${baitBag ? `（${t('背包裡 {n} 包', { n: baitBag })}）` : ''}</button>
      <div class="shop-hint">${t('關掉的話，時間到會自己划回碼頭')}</div>`,
      (body) => {
        body.querySelector('[data-ext]')?.addEventListener('click', async () => {
          const r = await net.request('boatExtend', {});
          if (r?.ok) {
            modal.close();
            hud.toast(own ? t('🛥️ 再划 30 分鐘！') : t('⛵ 再划 10 分鐘！'), 3000);
          } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : t('現在續不了，等一下再試'));
        });
        // 🐟 作者 11/27：續船時順便買魚飼料（買完視窗不關，還可以按續船）
        const feedBtn = body.querySelector('[data-feed]');
        feedBtn?.addEventListener('click', async () => {
          if (await buyBait()) feedBtn.textContent = `${t('🐟 順便買一包魚飼料 🌰 {n}', { n: FEED_PRICE })}（${t('背包裡 {n} 包', { n: baitBag })}）`;
        });
        // 作者 11/30：「結束，回碼頭」拿掉（想下船隨時都能下）；續船按鈕跳出來 0.8 秒後才能按（手還在連點時不會誤按花到松果）
        body.querySelector('[data-later]')?.addEventListener('click', () => modal.close());
        const ext = body.querySelector('[data-ext]');
        setTimeout(() => ext && (ext.disabled = false), 800);
      },
    );
  };
  /** 每幀：船主把船的位置送出去（一秒 10 次） */
  const boatTick = (dt) => {
    if (!actions.boat) return;
    if (roomMgr.current?.id !== 'lake_dock') return leaveBoatLocal();
    boatTimeAsk();

    // 🚣 作者 12/1「划船比賽有人特別快」：比賽船一定是比賽速度（萬一上船時還沒收到比賽資料，這裡補上，不會變成一般船＋料理加速）
    if (!actions.boat.race) {
      const rb = lake.boats.mine();
      if (rb?.d?.race) {
        const goAt = brace.goAt || Date.now() + Math.max(0, (rb.d.go ?? 0) - Date.now() + brace.off);
        actions.boat.race = lake.boat.race = { goAt, speed: BOAT_RACE.speed };
      }
    }
    if (!actions.boat.owner) return;
    boatSendT -= dt;
    if (boatSendT > 0) return;
    boatSendT = 0.1;
    const c = lake.boats.center(actions.boat.id);
    if (c && net.online) net.socket.emit('boatMove', [+c.x.toFixed(2), +c.z.toFixed(2), +c.ry.toFixed(3)]);
  };

  // ---------- 🔥 營火河畔新玩法（作者 11/20，11/27 開）：🪨 打水漂、🦆 迷你小鴨、🤝 河神大鯉魚、🔥 火越旺魚越多 ----------
  const river = forest.river;
  let myDuckUntil = 0;
  /** 別人的小鴨（加入、換地方時伺服器給的 dk） */
  function riverDucksOf(list = []) {
    if (roomMgr?.current?.id !== 'forest_main') return;
    for (const p of list) if (p.dk) river.setDuck(p.id, p.dk, null);
  }
  /** 🪨 進到營火河畔：木牌上的打水漂排行跟伺服器拿最新的 */
  function riverBoardSync() {
    if (roomMgr?.current?.id !== 'forest_main' || !net.online) return;
    net.request('skipInfo', {}).then((r) => r?.top && ((skipTop = r.top), river.setBoard(r.top)));
  }
  forest.riverPos = (id) => {
    if (id === net.id) return { x: player.position.x, z: player.position.z, ry: player.rotationY };
    const r = remotes.get(id);
    return r ? { x: r.group.position.x, z: r.group.position.z, ry: r.ry } : null;
  };
  net.on('duck', ({ id, until }) => {
    if (roomMgr?.current?.id !== 'forest_main') return;
    const r = id === net.id ? player.position : remotes.get(id)?.group.position;
    river.setDuck(id, until, r ? { x: r.x, z: r.z } : null);
  });
  actions.onDuckFeed = async () => {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    // 作者 11/22：先問一下再餵（會用掉採集籃的東西，不小心按到才不會浪費）；跟伺服器挑的一樣：最常見、數量最多的蔬菜或果實
    const pick = Object.entries(basket ?? {})
      .filter(([id, n]) => n > 0 && ['veg', 'fruit'].includes(materialOf(id)?.type))
      .sort((a, b) => (materialOf(a[0]).rarity ?? 1) - (materialOf(b[0]).rarity ?? 1) || b[1] - a[1])[0];
    if (myDuckUntil > Date.now()) return hud.toast(t('🦆 小鴨已經跟著你囉'));
    if (!pick) return hud.toast(t('🦆 採集籃裡沒有蔬菜或果實，去菜園或迷霧森林找一些吧'));
    const fm = materialOf(pick[0]);
    if (!(await confirmBuy.ask({ title: t('🦆 要餵小鴨嗎？'), icon: '🦆', name: t('餵小鴨'), desc: t('會用掉採集籃的 {icon}{name} ×1（你有 {n} 個）。一次 1 隻小鴨跟著你走 3 分鐘，一天最多餵 3 次', { icon: fm.icon, name: t(fm.zh), n: pick[1] }), yes: t('🦆 餵牠') }))) return;
    const r = await net.request('duckFeed', {});
    if (r?.ok) {
      try {
        localStorage.setItem('cozy-duck-fed', '1'); // 🪺 12/15 河邊「有驚喜」提示只到第一次餵
      } catch {}
      myDuckUntil = r.until;
      river.setDuck(net.id, r.until, player.position);
      if (r.basket) basket = r.basket;
      const m = materialOf(r.item);
      audio.sfx('ding');
      hud.toast(t('🦆 小鴨吃了 {icon}{name}，跟著你走 3 分鐘！（今天還能餵 {n} 次）', { icon: m?.icon ?? '', name: m ? t(m.zh) : '', n: r.left }) + (r.gain ? ` +${r.gain} 🌰` : ''), 4500);
      // 🥚 12/15；12/16 玩家以為蛋在岸邊找不到 → 寫清楚放在哪裡，＋「看一下」直接打開採集籃
      if (r.egg)
        setTimeout(() => {
          audio.sfx('bell');
          const el = hud.toast(t('🪺 小鴨送你一顆鴨蛋！已經放進「🎒 背包 → 🧺 採集籃」最下面的 🥚 蛋，拿去醃缸醃一天會變鹹鴨蛋'), 7000);
          if (!el) return;
          el.classList.add('wrap');
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'toast-btn';
          b.textContent = t('看一下');
          b.addEventListener('click', () => {
            el.remove();
            openBag('basket');
            setTimeout(() => document.querySelector('[data-bkegg]')?.scrollIntoView({ block: 'center' }), 300);
          });
          el.append(b);
        }, 1600);
    } else hud.toast(r?.reason === 'noFood' ? t('🦆 採集籃裡沒有蔬菜或果實，去菜園或迷霧森林找一些吧') : r?.reason === 'full' ? t('🦆 今天餵 3 次了，小鴨吃飽了，明天再來') : r?.reason === 'already' ? t('🦆 小鴨已經跟著你囉') : r?.reason === 'later' ? t('11/27 才開放喔') : t('現在餵不了，等一下再試'));
  };
  // 🪨 打水漂
  let skipTop = []; // 作者 11/22：木牌排行之前只靠廣播更新，重新整理後會變空的 → 丟石頭、打開木牌都跟伺服器拿最新的
  actions.onSkipPick = async () => {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const r = await net.request('skipInfo', {});
    if (!r?.ok || !r.open) return hud.toast(t('11/27 才開放喔'));
    if (r.top) (skipTop = r.top), river.setBoard(r.top);
    if (r.left <= 0) return hud.toast(t('🪨 今天的扁石頭都丟完了，明天再來'));
    river.startAim();
    hud.toast(t('🪨 撿起一顆扁石頭（今天還有 {n} 顆）', { n: r.left }));
  };
  actions.onSkipThrow = async (p) => {
    if (p == null) return;
    // 面向池子丟
    const pos = player.position;
    player.rotationY = Math.atan2(POND.x - pos.x, POND.z - pos.z);
    actions.emote?.('bye');
    const r = await net.request('skipThrow', { p });
    if (!r?.ok) return hud.toast(r?.reason === 'none' ? t('🪨 今天的扁石頭都丟完了，明天再來') : t('現在丟不了，等一下再試'));
    if (r.top) (skipTop = r.top), river.setBoard(r.top);
    river.throwStone(pos.x, pos.z, r.b, (i) => audio.sfx?.(i === r.b ? 'splash' : 'plop'));
    setTimeout(() => hud.toast(`${t('🪨 跳了 {n} 下！', { n: r.b })}${r.pb ? t('（今天最好）') : ''}${r.gain ? ' +1 🌰' : ''}${r.left ? t('・還有 {n} 顆', { n: r.left }) : ''}`, 3500), 600 + r.b * 220);
  };
  net.on('skip', ({ id, b, x, z }) => roomMgr?.current?.id === 'forest_main' && id !== net.id && river.throwStone(x, z, b));
  net.on('skipBoard', ({ top }) => ((skipTop = top ?? []), river.setBoard(top)));
  /** 🏆 釣魚排行（作者 11/22：上方按鈕拿掉，11/27 起改在湖畔租船看板、營火河畔木牌裡看；排行資料、視窗原封不動） */
  const rankTab = (here) => `<div class="shop-tabs rank-tabs"><button type="button" class="on">${here}</button><button type="button" data-rank>${t('🏆 釣魚排行')}</button></div>`;
  const bindRankTab = (body) =>
    body.querySelector('[data-rank]')?.addEventListener('click', () => {
      modal.close?.();
      fishingUI.openBoard(open1204() ? 'wk' : 'all'); // 🏆 12/11 起先看本週
    });
  actions.onRiverBoard = async () => {
    const info = net.online ? await net.request('skipInfo', {}) : null;
    if (info?.top) (skipTop = info.top), river.setBoard(info.top);
    const rows = skipTop.slice(0, 5).map((e, i) => `<div class="craft-row"><div class="craft-info"><b>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${escapeHtml(String(e.name).slice(0, 10))}</b></div><span>${t('{n} 下', { n: e.b })}</span></div>`).join('');
    modal.open(t('🏆 營火河畔排行'), `${rankTab(t('🪨 打水漂'))}<div class="dex-note">${t('🪨 今天打水漂排行')}</div>${rows || `<div class="dex-note">${t('還沒有人丟，快來當第一名！')}</div>`}`, bindRankTab);
  };
  // 🤝 河神大鯉魚：釣的人
  let coopId = null;
  let coopProgT = 0;
  fishing.onCoop = async (phase) => {
    if (phase === 'start') {
      coopMates.clear();
      coopMateEl.hidden = true;
      hud.toast(t('🐉 河神大鯉魚上鉤了！一個人要按很快，叫旁邊的人一起按「🤝 幫忙拉」就輕鬆了！'), 6000);
      const r = await net.request('coopStart', {});
      coopId = r?.ok ? r.id : null;
    } else {
      if (phase === 'fail' && coopId) net.online && net.socket.emit('coopStop');
      // 作者 11/22：拉上來時讓幫忙的人看到進度條跑滿（原本停在快滿的地方）
      if (phase === 'ok' && coopId && net.online) net.socket.emit('coopProg', { p: 1 });
      coopMateEl.hidden = true;
      if (phase === 'ok' && coopMates.size) hud.toast(t('🙏 謝謝 {list} 一起合力拉上河神大鯉魚！', { list: [...coopMates.keys()].join('、') }), 7000);
      coopId = null;
    }
  };
  // 🎣 釣的人：看得到誰在幫忙（作者 11/22：要知道是誰一起合力）
  const coopMates = new Map(); // 名字 → 幫了幾下
  const coopMateEl = document.createElement('div');
  coopMateEl.className = 'coop-mates';
  coopMateEl.hidden = true;
  document.getElementById('ui').appendChild(coopMateEl);
  net.on('coopPush', ({ id, name }) => {
    if (id !== coopId) return;
    // 作者 11/24 回報：別人那一下剛好把魚拉上來時，「正在幫你拉」又被打開、一直留著 → 先記名字、更新文字，最後才算進度
    if (name) {
      coopMates.set(name, (coopMates.get(name) ?? 0) + 1);
      coopMateEl.hidden = false;
      coopMateEl.textContent = t('🤝 {list} 正在幫你拉！', { list: [...coopMates.keys()].join('、') });
    }
    fishing.coopPush(1);
  });
  const COOP_PULL = FISH.find((f) => f.coop)?.pull ?? 60;
  // 🤝 旁邊的人看到的「幫忙拉」視窗
  const coopEl = document.createElement('div');
  coopEl.className = 'coop-panel';
  coopEl.hidden = true;
  document.getElementById('ui').appendChild(coopEl);
  let coopHelp = null; // { id, name, until, p, helpers }
  let coopLast = null; // 剛收起來的那一場：我拉了幾下（等 coopEnd 來時說謝謝）
  /** 上方按鈕列、活動提示最下面在哪裡（手機、平板、電腦排數不一樣） */
  const belowHud = () => {
    let y = 8;
    for (const hid of ['online', 'today', 'event-line', 'mini-line', 'buff-chip']) {
      const e = document.getElementById(hid);
      if (e && !e.hidden && e.offsetParent) y = Math.max(y, e.getBoundingClientRect().bottom);
    }
    return Math.round(y + 6);
  };
  let coopBuilt = null;
  /** 🤝 幫忙拉一下（按鈕、E、F、空白鍵都可以） */
  /** 作者 11/22：幫忙拉要跟自己釣魚一樣 → 用同一條收線進度條（畫面中間那條），點畫面任何地方、E、F、空白鍵都能拉 */
  const coopReel = () => {
    // 自己的魚上鉤／在收線：讓回自己的釣魚畫面（作者 11/24 玩家回報：自己釣到魚，畫面還卡著「幫 ○○ 一起拉」）
    if (fishing.phase === 'reel' || fishing.phase === 'bite') {
      if (fishingUI.el.reel.classList.contains('coop')) fishingUI.el.reel.classList.remove('coop'), coopEl.classList.remove('slim');
      return;
    }
    if (!coopHelp) return fishingUI.el.reel.classList.contains('coop') && (fishingUI.el.reel.classList.remove('coop'), fishingUI.showReel(false), coopEl.classList.remove('slim'));
    fishingUI.el.reel.classList.add('coop');
    fishingUI.onCoopPress = coopPullOnce;
    coopEl.classList.add('slim');
    fishingUI.showReel(true);
    fishingUI.setReel(coopHelp.p ?? 0.12, coopHelp.done ? 1 : Math.max(0, (coopHelp.until - Date.now()) / (COOP_SEC * 1000)), (coopHelp.mine ?? 0) > 0);
    fishingUI.el.reelTitle.textContent = coopHelp.done ? t('🎉 拉上來了！') : t('🤝 幫 {name} 一起拉！連點畫面', { name: coopHelp.name });
  };
  const coopPullOnce = () => {
    if (!coopHelp || coopHelp.done) return;
    if (net.online) net.socket.emit('coopPull', { id: coopHelp.id });
    // 作者 11/22：幫忙拉要跟自己釣魚一樣有感覺 → 進度條馬上往前、魚被拉近、手機震、有拉線聲、跳「+1」（之後以釣的人那邊的真實進度為準）
    coopHelp.p = Math.min(0.99, (coopHelp.p ?? 0.12) + 1 / COOP_PULL);
    coopHelp.mine = (coopHelp.mine ?? 0) + 1;
    coopEl.querySelector('.coop-bar i').style.width = `${Math.round(coopHelp.p * 100)}%`;
    coopEl.querySelector('.coop-fish').style.left = `${Math.round(coopHelp.p * 100)}%`;
    coopEl.querySelector('.coop-mine').textContent = t('你拉了 {n} 下', { n: coopHelp.mine });
    navigator.vibrate?.(12);
    audio.sfx('tap');
    const btn = coopEl.querySelector('.coop-btn');
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
    const plus = document.createElement('span');
    plus.className = 'coop-plus';
    plus.textContent = '+1';
    plus.style.left = `${30 + Math.random() * 40}%`;
    coopEl.appendChild(plus);
    setTimeout(() => plus.remove(), 700);
    coopEl.classList.remove('shake');
    void coopEl.offsetWidth;
    coopEl.classList.add('shake');
    // 畫面跟自己收線一樣輕輕震一下
    const cv = renderer.domElement;
    cv.classList.remove('coop-jolt');
    void cv.offsetWidth;
    cv.classList.add('coop-jolt');
    coopReel();
  };
  // 📱🖱️ 幫忙中：點畫面任何地方都算拉一下（跟自己釣魚一樣）
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!coopHelp || coopHelp.done || fishing.phase === 'reel' || fishing.phase === 'bite' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    coopPullOnce();
  });
  // ⌨️ 電腦：E、F、空白鍵也能幫忙拉（自己正在收線時不搶）
  window.addEventListener(
    'keydown',
    (e) => {
      if (!coopHelp || coopHelp.done || coopEl.hidden || e.repeat) return;
      if (!['KeyE', 'KeyF', 'Space'].includes(e.code)) return;
      if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) return;
      if (fishing.phase === 'reel' || fishing.phase === 'bite') return; // 自己的魚咬鉤／收線：按鍵給自己用
      e.preventDefault();
      e.stopImmediatePropagation();
      coopPullOnce();
    },
    { capture: true },
  );
  const drawCoop = () => {
    coopReel();
    if (!coopHelp) return (coopEl.hidden = true), (coopBuilt = null);
    const left = Math.max(0, Math.ceil((coopHelp.until - Date.now()) / 1000));
    coopEl.hidden = false;
    // 📱 觸控：放在上方按鈕列下面，不蓋住搖桿、右下動作鈕（作者 11/20 巡查）
    coopEl.style.top = document.body.classList.contains('touch') ? `${belowHud()}px` : '';
    const helpTxt = coopHelp.helpers?.length ? t('🤝 一起拉的人：{list}', { list: coopHelp.helpers.join('、') }) : '';
    // 只在換一場的時候重畫，之後只改文字（一直重畫按鈕，連按時會漏按）
    if (coopBuilt !== coopHelp.id) {
      coopBuilt = coopHelp.id;
      coopEl.innerHTML = `<b>${t('🐉 {name} 釣到河神大鯉魚了！', { name: coopHelp.name })}</b><small class="coop-left"></small><div class="coop-bar"><i></i><span class="coop-fish">🐉</span></div><small class="coop-mine"></small><small class="coop-who"></small><button type="button" class="coop-btn">${t('🤝 幫忙拉！（一直按）')}</button><small class="coop-keys">${document.body.classList.contains('touch') ? t('👆 點畫面任何地方也可以拉') : t('🖱️ 點畫面，或一直按 E、F、空白鍵')}</small>`;
      coopEl.querySelector('.coop-btn').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        coopPullOnce();
      });
    }
    coopEl.querySelector('.coop-left').textContent = coopHelp.done ? t('🎉 拉上來了！') : t('一個人很難拉，快來幫忙！（還有 {n} 秒）', { n: left });
    coopEl.querySelector('.coop-bar i').style.width = `${Math.round((coopHelp.p ?? 0.1) * 100)}%`;
    coopEl.querySelector('.coop-fish').style.left = `${Math.round((coopHelp.p ?? 0.1) * 100)}%`;
    const who = coopEl.querySelector('.coop-who');
    who.textContent = helpTxt;
    who.hidden = !helpTxt;
  };
  // ⌨️ 作者 11/30「電腦打字聊天時突然要幫忙拉大魚，F 變成 ㄑㄑㄑ 送出去」：
  //   聊天框是空的 → 自動收起來，按鍵直接拿來拉魚；已經打了字 → 不動你的字，提示按 Esc
  const keysToGame = () => {
    const inp = social.el.input;
    if (document.activeElement !== inp) return;
    if (!inp.value.trim()) {
      inp.blur();
      social.closeChat?.();
    } else hud.toast(t('⌨️ 你還在聊天框打字：按 Esc 先收起來，就能用 F 拉魚'), 3500);
  };
  social.onMashed = () => hud.toast(t('⌨️ 這串字沒送出（看起來是要拉魚）'), 2500);
  fishing.onBite = () => (gamepad.rumble(), keysToGame()); // 🎮 手把震一下
  net.on('coop', ({ id, by, name, left }) => {
    if (by === net.id || roomMgr?.current?.id !== 'forest_main') return;
    coopHelp = { id, name, until: Date.now() + left, p: 0.12, helpers: [] };
    keysToGame();
    drawCoop();
    audio.sfx('bell');
  });
  net.on('coopProg', ({ id, p, helpers }) => {
    if (!coopHelp || coopHelp.id !== id) return;
    coopHelp.p = Math.max(p, p >= 1 ? 1 : Math.min(coopHelp.p ?? 0, p + 0.04)); // 剛按的還沒算進來前先不要倒退太多
    // 作者 11/22：魚已經拉上來，幫忙的視窗還要等秒數跑完 → 跑滿後 1 秒就收起來
    if (p >= 1 && !coopHelp.done) {
      coopHelp.done = true;
      coopHelp.until = Date.now() - 500;
      coopLast = { id, mine: coopHelp.mine ?? 0 };
    }
    coopHelp.helpers = helpers;
    drawCoop();
  });
  net.on('coopEnd', ({ id, ok, name, helpers }) => {
    const mine = coopHelp?.id === id ? (coopHelp.mine ?? 0) : coopLast?.id === id ? coopLast.mine : 0;
    if (coopHelp?.id === id) coopHelp = null;
    drawCoop();
    if (ok && mine >= COOP_MIN_TAPS) hud.toast(t('🎉 你幫 {name} 拉上了河神大鯉魚！{name} 謝謝你 +{g} 🌰', { name, g: COOP_GAIN }), 6000);
    else if (ok && !coopId && coopMates.size) return; // 釣的人自己：上面已經說過謝謝了
    else if (ok && roomMgr?.current?.id === 'forest_main') hud.toast(helpers?.length ? t('🎉 {name} 和 {list} 一起拉上了河神大鯉魚！', { name, list: helpers.join('、') }) : t('🎉 河神大鯉魚拉上來了！'), 6000);
    else if (!ok && id !== coopId && roomMgr?.current?.id === 'forest_main' && name) hud.toast(t('🌊 河神大鯉魚游走了⋯'), 3000);
  });
  /** 每幀：釣的人送進度、幫忙視窗倒數、🔥 營火多旺的提示 */
  const fireChip = document.createElement('div');
  fireChip.className = 'river-fire'; // ⚠️ 不能叫 fire-chip：HUD 的「🔥 回營火」按鈕已經用了
  let fireChipT = 0;
  let fireChipLv = -1;
  let fireChipLong = 0;
  let fireChipAt = 0;
  fireChip.addEventListener('click', () => (fireChipLong = 4)); // 點小小的那個：再看一次完整說明
  fireChip.hidden = true;
  document.getElementById('ui').appendChild(fireChip);
  const riverTick = (dt) => {
    if (coopId && fishing.phase === 'reel') {
      coopProgT -= dt;
      if (coopProgT <= 0 && net.online) {
        coopProgT = 0.25;
        net.socket.emit('coopProg', { p: Math.max(0, Math.min(1, fishing.progress ?? 0)) });
      }
    }
    if (coopHelp && Date.now() > coopHelp.until + 1500) (coopHelp = null), drawCoop();
    else if (coopHelp && (coopHelp._t = (coopHelp._t ?? 0) + dt) > 1) (coopHelp._t = 0), drawCoop();
    // 🔥 在營火河畔坐下釣魚：顯示現在火多旺
    // 作者 11/22：跟「釣到什麼魚」的卡片重疊 → 卡片出現時先藏起來；有提示訊息時排在提示下面
    const card = document.getElementById('fish-card');
    const show = roomMgr.current?.id === 'forest_main' && actions.state === 'fish' && river.riverOpen() && !card?.classList.contains('show');
    if (show) {
      const fr = campfire.fuelRatio;
      const lv = fr >= FIRE_HOT ? 2 : fr >= 0.4 ? 1 : 0;
      // 作者 11/22：畫面太擠 → 火的等級一變才把完整說明亮 4 秒，之後縮成小小的「🔥 ×1.6」
      if (lv !== fireChipLv) {
        // 火在兩個等級中間跳來跳去時不要一直放大：1 分鐘最多放大一次
        if (fireChipLv < 0 || performance.now() - fireChipAt > 60000) (fireChipLong = 4), (fireChipAt = performance.now());
        fireChipLv = lv;
      }
      fireChipLong -= dt;
      const long = fireChipLong > 0;
      const txt = long
        ? [t('🔥 火小小的：去添柴，河裡會更熱鬧'), t('🔥🔥 營火很旺：河畔稀有魚 ×1.3'), t('🔥🔥🔥 營火超旺！河畔稀有魚 ×1.6・火光魚出沒中')][lv]
        : ['🔥', '🔥🔥 ×1.3', '🔥🔥🔥 ×1.6'][lv];
      if (fireChip.textContent !== txt) fireChip.textContent = txt;
      fireChip.classList.toggle('mini', !long);
      // 放在上方按鈕列、活動提示的下面（手機、平板、電腦按鈕排數不一樣，不能寫死高度）
      if ((fireChipT -= dt) <= 0) {
        fireChipT = 0.2;
        let y = belowHud();
        const ts = document.getElementById('toasts');
        const tr = ts?.children.length ? ts.getBoundingClientRect() : null;
        // 縮小的標籤在右邊，不會蓋到中間的提示訊息 → 不跟著提示上上下下（作者 11/22）
        if (long && tr && tr.top < y + 34) y = Math.max(y, Math.round(tr.bottom + 6)); // 提示訊息會蓋到才往下挪
        fireChip.style.top = `${y}px`;
      }
    }
    fireChip.hidden = !show;
  };

  actions.onTrash = async (tb) => {
    const face = Math.atan2(tb.x - player.position.x, tb.z - player.position.z);
    // 🚲 騎車中：不用停下來彎腰，直接撿進垃圾袋
    if (actions.state !== 'ride' && actions.state !== 'drive' && !actions.perform('pick', 1.25, face)) return;
    const res = await net.request('pickTrash', { k: tb.k });
    if (!res?.ok) return hud.toast(res?.reason === 'xcap' ? t('🎁 你已經撿了 {n} 個，剩下的留給大家吧', { n: res.cap }) : res?.reason === 'gone' ? t('哎呀，被別人先撿走了') : t('再靠近一點'));
    if (res.xgift) {
      audio.sfx('bell');
      if (res.cny) return hud.toast(t('🧧 撿到紅包！+{g} 🌰（還可以撿 {left} 個）', { g: res.gain, left: res.left }), 3500);
      if (res.ny) return hud.toast(t('🎆 撿到新年禮物盒！+{g} 🌰（這一場還可以撿 {left} 個）', { g: res.gain, left: res.left }), 3500);
      return hud.toast(res.big ? t('🎁 拿到聖誕樹下的大禮物！+{g} 🌰', { g: res.gain }) : t('🎁 撿到聖誕老人的禮物！+{g} 🌰（還可以撿 {left} 個）', { g: res.gain, left: res.left }), 3500);
    }
    if (res.egg) {
      audio.sfx('bell');
      return hud.toast(res.gold ? t('🌟 找到大金蛋了！+{g} 🌰', { g: res.gain }) : t('🥚 找到一顆彩蛋！'), 3000);
    }
    setTrash(res);
    audio.sfx(res.first ? 'bell' : 'tap');
    trashToast(res);
  };
  actions.onRecycle = async () => {
    const n = Object.values(tbag).reduce((a, b) => a + b, 0);
    if (!net.online) return hud.toast(t('連上伺服器才能回收'));
    if (!n) {
      const info = await net.request('trashInfo');
      return hud.toast(t('垃圾袋是空的。湖邊、帳篷營地路邊、營火附近偶爾會有垃圾，撿起來再拿過來丟 ♻️（今天大家一起回收了 {n} 件）', { n: info?.todayAll ?? 0 }), 5000);
    }
    // 🔨 11/07：回收桶兩個選擇：換松果，或留著當手作材料（放進採集籃）
    // 🐛 12/5：先問今天還能換幾顆 → 按鈕上寫清楚；只丟換得到松果的件數，剩下留在垃圾袋；滿了就不能換（可以留著做手作）
    const info = await net.request('trashInfo');
    const left = Math.max(0, (info?.cap ?? 20) - (info?.recycledToday ?? 0));
    const keep = await new Promise((resolve) => {
      const bag = Object.entries(tbag).filter(([, k]) => k > 0).map(([id, k]) => `${TRASH_BY_ID[id]?.icon ?? ''}×${k}`).join(' ');
      modal.open(
        t('♻️ 回收桶'),
        `<div class="recycle-pick">
          <div class="dex-note">${t('🗑️ 垃圾袋')}：${bag}</div>
          ${
            left
              ? `<button type="button" class="help-manual-btn" data-keep="0">${t('🌰 換松果（每件 1 顆，今天還能換 {n} 顆）', { n: left })}</button>${n > left ? `<div class="dex-note">${t('只會丟 {n} 件換松果，剩下 {k} 件留在垃圾袋，明天再來換', { n: left, k: n - left })}</div>` : ''}`
              : `<button type="button" class="help-manual-btn" disabled>${t('🌰 今天換松果已經滿了（明天再來換）')}</button>`
          }
          <button type="button" class="help-manual-btn" data-keep="1">${t('🔨 留著做手作（放進採集籃）')}</button>
          <div class="dex-note">${t('寶特瓶、舊輪胎、浮標⋯⋯可以做成回收手作家具，在「📖 圖鑑 → 🔨 手作」看配方')}</div>
        </div>`,
        (body) => {
          for (const b of body.querySelectorAll('[data-keep]')) b.addEventListener('click', () => (modal.close(), resolve(b.dataset.keep === '1')));
        },
      );
      const off = setInterval(() => !modal.isOpen && (clearInterval(off), resolve(null)), 400); // 關掉視窗＝不丟
    });
    if (keep === null) return;
    if (!actions.perform('pick', 1.0)) return;
    const res = await net.request('recycle', keep ? { keep: true } : {});
    if (res?.reason === 'cap') return setTrash(res), hud.toast(t('🌰 今天換松果已經滿了，垃圾先留在袋子裡，明天再來換（或選「留著做手作」）'), 5000);
    if (!res?.ok) return;
    setTrash(res);
    audio.sfx('bell');
    if (res.kept) {
      if (res.basket) basket = res.basket;
      return hud.toast(t('🔨 {n} 件放進採集籃了，可以拿來做回收手作家具', { n: res.n }), 4500);
    }
    hud.toast(
      (res.left
        ? t('♻️ 丟了 {n} 件 +{g} 🌰！今天換松果滿了，剩下 {k} 件留在垃圾袋，明天再來換', { n: res.n, g: res.gain, k: res.left })
        : res.gain
          ? t('♻️ 丟進回收桶了！{n} 件垃圾 +{g} 🌰', { n: res.n, g: res.gain })
          : t('♻️ 丟進回收桶了！今天換松果的次數已經滿了，謝謝你讓營地更乾淨')) +
        t('（今天大家一起回收了 {d} 件）', { d: res.todayAll }),
      5000,
    );
  };
  fishingUI.extraTabs.push({
    id: 'trash',
    label: t('♻️ 垃圾'),
    title: () => t('♻️ 垃圾圖鑑 {n}／{total}', { n: Object.keys(tdex).length, total: TRASH.length }),
    render: () => {
      const cards = TRASH.map((x) =>
        tdex[x.id]
          ? `<div class="dex-card rarity-${x.rarity}">${dexIcon(x)}<b>${t(x.zh)}</b><small>${rarityStars(x.rarity)}</small><em>${t('撿過 {n} 次', { n: tdex[x.id] })}</em></div>`
          : `<div class="dex-card unknown"><i class="dex-emoji">${x.icon}</i><b>${t('？？？')}</b><small>${rarityStars(x.rarity)}</small><em>${x.where.map((w) => ({ lake: t('湖裡'), shore: t('湖邊'), camp: t('營地路邊'), fire: t('營火區') })[w]).join('・')}</em></div>`,
      ).join('');
      const bag = Object.entries(tbag).filter(([, n]) => n > 0).map(([id, n]) => `${TRASH_BY_ID[id]?.icon ?? ''}×${n}`).join(' ');
      return `<div class="dex-note">${t('湖裡釣魚、湖邊、帳篷營地的路邊、中央營火區，偶爾會出現垃圾，走過去按 E 撿起來。撿到的垃圾拿去營火旁的「♻️ 回收桶」丟，每件換 1 顆松果（每天最多 {cap} 顆）。全部收集完送「淨灘小隊領巾」♻️', { cap: RECYCLE_DAILY_CAP })}</div>
        <div class="dex-note">${t('🗑️ 垃圾袋')}：${bag || t('空的')}</div>
        <div class="dex-grid">${cards}</div>`;
    },
  });

  // ---------- 🎫 營火月票（綠界付款，付完自動開通） ----------
  let passState = { until: 0, active: false, today: false };
  function setPass(p) {
    if (!p) return;
    passState = { ...passState, ...p };
    hud.passBadge = passState.active ? (PASS_TIERS[passState.tier] ?? PASS).icon : ''; // 🔥 小營火／✨ 星空徽章
    hud.setMe(myName);
  }
  const fmtDate = (ms) => new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric' }).format(new Date(ms));
  /**
   * ⏰ 作者 11/29：月票快到期提醒（剩 3 天以內，每天提醒一次；到期後 3 天內也提醒一次）
   *   一張小卡：還剩幾天、到期日、「續 3 個月比較划算」＋［🎫 去續約］［知道了］
   */
  function passExpireNote() {
    if (!payOn || !passState.until) return;
    const tpDay = (ms) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(ms)));
    const left = Math.round((tpDay(passState.until) - tpDay(Date.now())) / 86400000);
    if (left > 3 || left < -3) return;
    const key = `cozy-pass-note-${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date())}`;
    const offKey = `cozy-pass-note-off-${passState.until}`; // 🔕 作者 12/3：按了「不要再提醒」這次到期就不再跳；續約後到期日變了，下次快到期才會再提醒
    try {
      if (localStorage.getItem(key) || localStorage.getItem(offKey)) return;
    } catch {}
    if (modal.isOpen || document.querySelector('.upd-news:not([hidden])')) return setTimeout(passExpireNote, 5000); // 登入卡、更新公告還開著：等關掉再提醒
    try {
      localStorage.setItem(key, '1');
    } catch {}
    const tier = PASS_TIERS[passState.tier] ?? PASS;
    const head = passState.active ? (left <= 0 ? t('{icon} {name}月票今天到期', { icon: tier.icon, name: t(tier.zh) }) : t('{icon} {name}月票還剩 {d} 天', { icon: tier.icon, name: t(tier.zh), d: left })) : t('{icon} {name}月票已經到期了', { icon: tier.icon, name: t(tier.zh) });
    modal.open(
      head,
      `<div class="dex-note">${passState.active ? t('到 {date} 為止。續約的天數會接在後面，不會浪費。', { date: fmtDate(passState.until - 1) }) : t('買過的家具、造型、釣竿都會保留；續約後每天的松果、月票商品又能用了。')}</div>
       <div class="dex-note">${t('💡 續 3 個月比較划算（小營火 NT$160、星空 NT$400），一次先送 3 個月份的松果')}</div>
       <button type="button" class="shop-buy-tent" id="pn-go">${t('🎫 去續約')}</button>
       <button type="button" class="mini-btn pn-off" id="pn-off">${t('🔕 不要再提醒')}</button>`,
      (body) => {
        body.querySelector('#pn-go').addEventListener('click', () => (modal.close(), openPass('pass')));
        body.querySelector('#pn-off').addEventListener('click', () => {
          try {
            localStorage.setItem(offKey, '1');
          } catch {}
          modal.close();
          hud.toast(t('🔕 好，這次到期不會再提醒了'));
        });
      },
    );
  }
  // ---------- 💇 假髮的照片（支持營地頁用） ----------
  const wigPics = new Map();
  let wigR = null; // 🧹 同一個畫布重複用（每張開一個新的會把遊戲畫面擠掉，見 snapshot）
  /** 假髮的樣子：用一隻小貓戴著拍一張照（只畫一次，存成圖片） */
  //   mine＝穿在自己的角色身上（任務獎勵的預覽，12/28）
  const wigPicture = (id, yaw = 0.45, slot = 'hair', mine = false) => {
    const pc0 = player.character;
    const base = mine ? withColors(look.wear ?? {}, look.wearC) : null;
    const pk = `${slot}|${typeof id === 'object' ? JSON.stringify(id) : id}|${yaw}${mine ? `|${pc0._furIndex},${pc0.speciesIndex},${pc0.tailId},${pc0.earId}|${JSON.stringify(base)}` : ''}`;
    if (wigPics.has(pk)) return wigPics.get(pk);
    let url = '';
    try {
      if (!wigR) {
        wigR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        wigR.setSize(220, 220, false);
        wigR.outputColorSpace = THREE.SRGBColorSpace;
        wigR.toneMapping = THREE.ACESFilmicToneMapping;
        wigR.domElement.addEventListener('webglcontextlost', () => (wigR = null));
      }
      const r = wigR;
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7060, 1.5));
      const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
      key.position.set(2, 3, 3);
      sc.add(key);
      const rim = new THREE.DirectionalLight(0xffe0c0, 1.0);
      rim.position.set(-2, 2, -2);
      sc.add(rim);
      const c = new ProceduralFox(mine ? { fur: pc0._furIndex, species: pc0.speciesIndex, tail: pc0.tailId, ears: pc0.earId } : { fur: 2, species: 1 });
      c.setOutfit(slot === 'all' ? id : { ...base, [slot]: id }); // 🧪 'all'＝一次穿好幾件（?debug 預覽整套用）
      for (let i = 0; i < 20; i++) c.update(0.05, 0, 0); // 姿勢跑到定位（👗 大裙子拿包包，手會張開）
      sc.add(c.root);
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      // 👟 鞋子看腳、其他看上半身（作者 12/4：小舖造型要有預覽圖）
      const ht = Math.max(c.outfit?.head?.userData?.hatTop ?? 0, slot !== 'hand' && c.outfit?.hand?.userData.tall ? 1 : 0); // ☂️ 撐傘時拉遠； 👨‍🍳 高帽子（廚師帽）鏡頭往上一點，帽頂才不會被切掉
      const lookY = slot === 'all' ? 0.62 + Math.max(0, ht - 0.4) * 0.45 : slot === 'feet' || isSideBag(id) ? 0.45 : slot === 'hand' ? 0.26 : slot === 'coat' || slot === 'apron' ? 0.7 : slot === 'head' && ht > 0.62 ? 0.85 + (ht - 0.62) * 1.1 : 0.85;
      const dist = slot === 'hand' ? 1.75 : slot === 'all' ? 3.1 + Math.max(0, ht - 0.4) * 1.6 : 2.5; // ✋ 12/18 手拿的東西小，鏡頭近一點
      cam.position.set(Math.sin(yaw) * dist, lookY + (slot === 'hand' ? 0.22 : 0.45), Math.cos(yaw) * dist);
      cam.lookAt(0, lookY, 0);
      r.render(sc, cam);
      url = r.domElement.toDataURL('image/png');
      r.renderLists.dispose();
    } catch {
      /* 畫不出來就只顯示文字 */
    }
    wigPics.set(pk, url);
    return url;
  };
  /** 👗 12/23 穿搭比賽的照片：跟小舖預覽共用同一個小畫布，不多開一個（手機開太多會當） */
  const paintFox = (fox, cv, yaw) => {
    try {
      if (!wigR) wigPicture('', 0, 'none');
      if (!wigR) return;
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7060, 1.6));
      const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
      key.position.set(2, 3, 3);
      sc.add(key);
      paintPed ??= new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xd3a570, roughness: 0.85 }));
      paintPed.position.y = -0.05;
      const g = new THREE.Group();
      g.add(fox.root);
      g.rotation.y = yaw;
      sc.add(paintPed, g);
      const cam = new THREE.PerspectiveCamera(28, cv.width / cv.height, 0.1, 20);
      const ht = Math.max(fox.outfit?.head?.userData?.hatTop ?? 0, fox.outfit?.hand?.userData.tall ? 1 : 0); // ☂️ 撐傘時拉遠
      const up = Math.max(0, ht - 0.45);
      cam.position.set(0, 1.05 + up * 0.5, 3.4 + up * 1.7);
      cam.lookAt(0, 0.6 + up * 0.42, 0);
      wigR.setSize(cv.width, cv.height, false);
      wigR.render(sc, cam);
      const x = cv.getContext('2d');
      x.clearRect(0, 0, cv.width, cv.height);
      x.drawImage(wigR.domElement, 0, 0);
      wigR.renderLists.dispose();
      wigR.setSize(220, 220, false);
    } catch {
      /* 畫不出來就只看得到底色 */
    }
  };
  let paintPed = null;
  let wigPick = null;
  let smallPick = null; // 🎁 禮盒小東西 3 選 1
  let bigPick = 'wig'; // NT$100：假髮（wig）或大件（big）二選一
  // ---------- 💝 支持營地（🎫 月票、🎁 本月支持營地）：選好 → 確認畫面（年齡勾選）→ 綠界付款 ----------
  let payTab = 'pass';
  /** 🌏 國外玩家：先提醒目前只能用台灣的卡（判斷、Ko-fi 那塊都在 ui/kofi.js） */
  const askForeign = () =>
    new Promise((resolve) => {
      if (!looksForeign()) return resolve(true);
      net.request('foreignTry', {});
      modal.open(
        t('🌏 付款方式提醒'),
        `<div class="pay-foreign"><p>${t('目前只能用台灣發行的信用卡、Apple Pay、綠界Pay、台灣的 ATM 或超商條碼付款。')}</p></div>${abroadHtml()}
        ${kofiHtml()}
        <div class="pay-btns"><button type="button" class="mini-btn ghost" id="pf-no">${t('取消')}</button><button type="button" class="mini-btn" id="pf-go">${t('我有台灣的卡，繼續付款')}</button></div>`,
        (body) => {
          bindAbroad(body, () => {
            resolve(false);
            openSupport('abroad');
          });
          body.querySelector('#pf-no').addEventListener('click', () => {
            modal.close();
            resolve(false);
          });
          body.querySelector('#pf-go').addEventListener('click', () => {
            net.request('foreignTry', { go: true });
            resolve(true);
          });
        },
      );
    });
  /** 確認畫面：金額、會拿到什麼、（月票）到期日、不會自動續扣、年齡勾選 → 前往付款 */
  function payConfirm({ icon, name, price, lines, onPay, back }) {
    modal.open(
      t('💝 確認一下'),
      `<div class="pay-confirm">
        <div class="pay-what">${icon} <b>${escapeHtml(name)}</b></div>
        <div class="pay-money">💳 NT$ ${price}</div>
        <ul class="pay-lines">${lines.map((x) => `<li>${x}</li>`).join('')}</ul>
        <label class="pay-age"><input type="checkbox" id="pay-age" /><span>${t('我已滿 18 歲；或未滿 18 歲，已經問過爸爸媽媽，他們同意我購買。')}</span></label>
        <div class="pay-small">${t('未成年請先問爸爸媽媽。虛擬商品付款後立即送達，送達後不提供退款；重複扣款或沒有收到，請到「👫 好友 → ✉️ 聯絡作者」告訴我們。')}</div>
      </div>
      <div class="pay-btns"><button type="button" class="mini-btn ghost" id="pay-back">${t('‹ 返回')}</button><button type="button" class="mini-btn pay-go" id="pay-go" disabled>${t('前往付款')}</button></div>`,
      (body) => {
        const age = body.querySelector('#pay-age');
        const go = body.querySelector('#pay-go');
        age.addEventListener('change', () => (go.disabled = !age.checked));
        body.querySelector('#pay-back').addEventListener('click', back);
        go.addEventListener('click', async () => {
          if (!age.checked) return;
          go.disabled = true;
          // 先開好新分頁（手機上非同步之後才開會被擋）
          let win = null;
          try {
            win = window.open('', '_blank');
          } catch {
            /* 被擋就在同一頁開 */
          }
          const res = await onPay();
          if (!res?.ok) {
            win?.close();
            go.disabled = false;
            return hud.toast(res?.reason === 'account' ? t('購買前要先建立帳號（👤 存檔）') : res?.reason === 'age' ? t('請先勾選年齡確認') : t('現在不能付款，等一下再試'));
          }
          if (win) win.location.href = res.url;
          else location.href = res.url;
          modal.close();
          hud.toast(t('💝 已經打開綠界付款頁，付款完成後回到遊戲就會自動送達'), 6000);
        });
      },
    );
  }
  async function openPass(tab) {
    if (tab) payTab = tab;
    // 👀 網址 ?xmas=1：支持營地也先看 12 月的禮盒（只能看，付款還是照真正的月份）
    const pvMonth = new URLSearchParams(location.search).get('xmas') === '1' ? '2026-12' : undefined;
    const [info, sp] = net.online ? await Promise.all([net.request('passInfo'), net.request('sponsorInfo', { preview: pvMonth })]) : [null, null];
    if (info?.ok) setPass(info);
    const off = !info?.on;
    const month = sp?.preview ? Number(pvMonth.slice(5)) : Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', month: 'numeric' }).format(new Date()));
    // 剩幾天：用台北的日期算（跟括號裡的「到 幾月幾日」一致）
    const tpDay = (ms) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(ms)));
    const left = passState.active ? Math.max(1, Math.round((tpDay(passState.until) - tpDay(Date.now())) / 86400000)) : 0;
    const cur = passState.active ? PASS_TIERS[passState.tier] ?? PASS : null;
    // 🎫 作者 11/20：12/1 起贊助禮盒拿掉、全部併進月票（月票的人用松果買當月造型、家具）
    const sponsorEnded = !!sp?.ended;
    if (sponsorEnded) payTab = 'pass';
    const tabs = `<div class="pay-tabs"><button type="button" data-ptab="pass" class="${payTab === 'pass' ? 'on' : ''}">${t('🎫 月票')}</button>${sponsorEnded ? '' : `<button type="button" data-ptab="gift" class="${payTab === 'gift' ? 'on' : ''}">${t('🎁 {m} 月支持營地', { m: month })}</button>`}</div>`;
    let html = '';
    if (payTab === 'pass') {
      const status = cur ? t('✅ {icon} {name}月票使用中：到 {date}（還有 {n} 天）', { icon: cur.icon, name: t(cur.zh), date: fmtDate(passState.until), n: left }) : t('目前沒有月票');
      const plansOf = (T) => Object.values(PASS_PLANS).filter((p) => p.tier === T.id);
      const card = (T) => {
        let btns;
        if (cur?.id === 'star' && T.id === 'ember') btns = `<button type="button" disabled>${t('星空月票使用中')}</button>`;
        else
          btns = plansOf(T)
            .map((P) => `<button type="button" class="pay-plan" data-plan="${P.id}"><b>${P.months === 1 ? t('1 個月') : t('3 個月')}　NT$ ${P.price}</b>${P.save ? `<small>${t('省 {s} 元・先送 {n} 🌰', { s: P.save, n: P.first })}</small>` : `<small>${t('先送 {n} 🌰', { n: P.first })}</small>`}</button>`)
            .join('');
        if (cur?.id === 'ember' && T.id === 'star' && passState.upgrade) btns += `<button type="button" class="pay-plan" data-up="1"><b>${t('⬆️ 升級星空　NT$ {p}', { p: passState.upgrade })}</b><small>${t('剩 {d} 天・補 {n} 🌰・天數不變', { d: Math.ceil(Math.max(0, passState.until - Date.now()) / 86400000), n: passState.upGain ?? 100 })}</small></button>`;
        return `<div class="pass-tier pass-${T.id}${cur?.id === T.id ? ' on' : ''}">
          <div class="pass-tier-name">${T.icon} ${t(T.zh)}</div>
          <ul class="pass-list">
            <li>${t('🌰 每天第一次進來 +{n}', { n: T.daily })}</li>
            <li>${t('🎣 ★2、★3 魚照價算 每天 {n} 條', { n: T.fish })}</li>
            <li>${t('💤 掛機每天上限 {n} 顆', { n: T.sit })}</li>
            <li>${t('🎫 可以買月票家具、跳色')}</li>
            <li>${t('🎁 每 30 天免費挑 {n} 件月票家具', { n: T.id === 'star' ? 2 : 1 })}</li>
            ${sponsorEnded ? `<li>${t('💇 可以買每個月的限定假髮、髮夾、家具')}</li>` : ''}
            ${T.id === 'star' ? `<li>${t('🌌 星空門牌、每月搬家免費 2 次')}</li>` : ''}
            <li>${t('{icon} 名字前面的徽章', { icon: T.icon })}</li>
          </ul>
          <div class="pay-plans" ${off ? 'hidden' : ''}>${btns}</div>
        </div>`;
      };
      html = `<div class="pass-card">
        <div class="pass-tiers">${PASS_TIER_LIST.map(card).join('')}</div>
        <div class="outfit-today">${status}</div>
        ${abroadHtml()}
        <div class="dex-note">${t('📅 每天的松果不用每天上線：沒來的天數，下次進來一次補給你（30 天保證：小營火 {a} 顆、星空 {b} 顆）', { a: PASS_TIERS.ember.first + PASS_TIERS.ember.daily * 30, b: PASS_TIERS.star.first + PASS_TIERS.star.daily * 30 })}</div>
        <div class="dex-note">${t('免費玩家：★2、★3 魚每天前 {f} 條照價算、掛機每天最多 {s} 顆。月票只會加快松果累積，遊戲裡的東西不買也拿得到；到期後買過的東西都保留。', { f: FREE.fish, s: FREE.sit })}</div>
        <div class="dex-note">${t('一次付清，不會自動續扣。天數接在剩下的天數後面。可用台灣的信用卡、Apple Pay、綠界Pay、ATM、超商條碼。')}</div>
        ${info && !info.account ? `<div class="dex-note">${t('購買前要先建立帳號（👤 存檔），換手機登入月票才不會不見')}</div>` : ''}
        ${info?.test && !off ? `<div class="dex-note">${t('⚠️ 目前是綠界測試模式，不會真的扣款')}</div>` : ''}
        ${off ? `<div class="outfit-today">${t('🎫 月票即將推出，敬請期待！')}</div>` : ''}
        ${sponsorEnded ? `<div class="dex-note">${t('🎁 有月票的人，可以用松果買每個月的限定假髮、髮夾、限定家具（在「🏪 小舖 → 🎫 月票」）')}</div>` : ''}
      </div>`;
    } else {
      const wigs = sp?.wigs ?? [];
      const owned = sp?.owned ?? [];
      if (!wigs.includes(wigPick)) wigPick = wigs.find((id) => !owned.includes(id)) ?? wigs[0];
      const allOwned = wigs.length && wigs.every((id) => owned.includes(id));
      // 🎁 12 月起的禮盒：依金額送不同東西（pass.js 的 sponsorTier）
      const box = sp?.box ?? null;
      if (box && !box.small.includes(smallPick)) smallPick = box.small[0];
      const fz = (id) => `${CATALOG_BY_ID[id]?.icon ?? '🎁'} ${t(CATALOG_BY_ID[id]?.zh ?? id)}`;
      const furnPic = (id) => snapshot(`${id}|0`, () => buildFurniture(id, {}));
      const boxHtml = box
        ? `<p>${t('這座營地是一個人慢慢做出來的，伺服器需要一點費用。{m} 月的聖誕禮盒，依金額送你不同的東西：', { m: month })}</p>
          <table class="box-tiers">
            <tr><td><b>NT$ 60</b></td><td>${t('💇 限定假髮（2 選 1）')}</td></tr>
            <tr><td><b>NT$ 100</b></td><td>${t('假髮＋小東西 1 件（3 選 1）')}</td></tr>
            <tr><td><b>NT$ 150</b></td><td>${t('假髮＋{big}', { big: fz(box.big) })}</td></tr>
            <tr><td><b>NT$ 200</b></td><td>${t('假髮＋{big}＋小東西 3 件全部', { big: fz(box.big) })}</td></tr>
          </table>
          <div class="pay-gift-sub">${t('🎁 NT$100 的小東西選一件（NT$200 三件都送）')}</div>
          <div class="box-big">${(() => { const im = furnPic(box.big); return im ? `<img src="${im}" alt="">` : `<span>${CATALOG_BY_ID[box.big]?.icon ?? '🎁'}</span>`; })()}<small>${fz(box.big)}</small></div>
          <div class="box-smalls">${box.small.map((id) => { const im = furnPic(id); return `<button type="button" data-small="${id}" class="${id === smallPick ? 'on' : ''}">${im ? `<img src="${im}" alt="">` : `<span>${CATALOG_BY_ID[id]?.icon ?? '🎁'}</span>`}<small>${t(CATALOG_BY_ID[id]?.zh ?? id)}</small></button>`; }).join('')}</div>`
        : '';
      const card = (id) => {
        const o = OUTFIT_BY_ID[id];
        const pic = wigPicture(id);
        const picB = wigPicture(id, 2.6);
        const has = owned.includes(id);
        return `<button type="button" class="sw-card${id === wigPick ? ' on' : ''}${has ? ' has' : ''}" data-wig="${id}">
          ${pic ? `<span class="sw-pics"><img class="sw-pic" src="${pic}" alt=""><img class="sw-pic" src="${picB}" alt=""></span><small>${t('正面　　背面')}</small>` : `<div class="sw-emoji">${o.icon}</div>`}
          <span class="sw-name">${o.icon} ${t(o.zh)}</span>
          <small>${has ? t('✅ 已經有了') : o.sex === 'm' ? t('男生款') : t('女生款')}</small>
        </button>`;
      };
      html = `<div class="pay-gift">
        <div class="pay-gift-head">${t('謝謝你支持營地 🔥')}</div>
        ${box ? boxHtml : `<p>${t('這座營地是一個人慢慢做出來的，伺服器需要一點費用。贊助 NT${n} 以上，送你 {m} 月限定假髮（2 選 1）。', { n: sp?.min ?? 60, m: month })}</p>`}
        ${box ? `<div class="pay-gift-sub">${t('💇 選一款假髮（每個金額都送）')}</div>` : ''}
        ${wigs.length ? `<div class="sw-cards">${wigs.map(card).join('')}</div>` : ''}
        <div class="dex-note">${t('先點選喜歡的那一款。同一個月再贊助一次，送你另一款。')}</div>
        ${allOwned ? `<div class="sw-has">${t('✅ 這個月的兩款你都有了，謝謝你的支持 💛')}</div>` : ''}
        ${sp?.preview ? `<div class="sw-has">${t('👀 這是 {m} 月的預覽，{m} 月 1 日才能贊助', { m: month })}</div>` : off ? `<div class="sw-has">${t('🎁 即將推出，敬請期待！')}</div>` : `<div class="sw-amts">${(sp?.amounts ?? []).map((a) => `<button type="button" data-amt="${a}"><small>💝 ${t('贊助')}</small><b>NT$ ${a}</b></button>`).join('')}</div>`}
        <div class="dex-note">${t('一次付清，不會自動續扣。可用台灣的信用卡、Apple Pay、綠界Pay、ATM、超商條碼。')}</div>
        ${sp && !sp.account ? `<div class="dex-note">${t('贊助前要先建立帳號（👤 存檔），假髮才不會不見')}</div>` : ''}
      </div>`;
    }
    modal.open(t('💝 支持營地'), tabs + html, (body) => {
      bindAbroad(body, () => openSupport('abroad')); // 🌏 非台灣玩家 → 直接開「聯絡作者」
      for (const b of body.querySelectorAll('[data-ptab]')) b.addEventListener('click', () => openPass(b.dataset.ptab));
      const needAcct = (acc) => {
        if (acc) return false;
        modal.close();
        hud.onMeClick?.({ focusAccount: true });
        return true;
      };
      for (const b of body.querySelectorAll('[data-plan], [data-up]')) {
        b.addEventListener('click', async () => {
          if (needAcct(info?.account)) return;
          if (!(await askForeign())) return;
          const up = b.dataset.up === '1';
          const P = PASS_PLANS[b.dataset.plan];
          const T = up ? PASS_TIERS.star : PASS_TIERS[P.tier];
          // 🔄 12/13：小營火還沒到期就買星空 → 剩下的小營火照價值換成星空天數（60:150）
          const conv = !up && passState.active && passState.tier === 'ember' && T.id === 'star';
          const left = passState.active ? Math.max(0, passState.until - Date.now()) : 0;
          const until = Date.now() + (conv ? Math.round((left * PASS_TIERS.ember.price) / PASS_TIERS.star.price) : left) + (up ? 0 : P.days * 86400000);
          payConfirm({
            icon: T.icon,
            name: up ? t('升級成星空月票') : t('{name}月票 {m}', { name: t(T.zh), m: P.months === 1 ? t('1 個月') : t('3 個月（90 天）') }),
            price: up ? passState.upgrade : P.price,
            lines: up
              ? [t('📋 升級規則：差價＝(150－60)×剩下天數÷30（最少 NT$10）；你剩 {d} 天 → NT$ {p}', { d: Math.ceil(Math.max(0, passState.until - Date.now()) / 86400000), p: passState.upgrade }), t('🌰 補送 {n} 顆松果（100 顆照剩下的天數算，最少 10 顆）', { n: passState.upGain ?? PASS_TIERS.star.first - PASS_TIERS.ember.first }), passState.upFree === false ? t('🎁 剩不到 15 天：這次升級不多送免費月票家具（下次買 1 個月／3 個月就恢復）') : t('🎁 剩 15 天以上：免費月票家具多 1 件'), t('💡 快到期的話，直接買星空 1 個月比較划算'), t('📅 剩下的天數不變（到 {date}）', { date: fmtDate(passState.until) }), t('🔁 一次付清，不會自動續扣')]
              : [t('🌰 付款後先送 {n} 顆松果', { n: P.first }), ...(conv ? [t('🔄 小營火剩 {a} 天 → 換成星空 {b} 天（照價值 60:150 換算），再加上這次的天數', { a: Math.ceil(left / 86400000), b: Math.round((left * 0.4) / 86400000) })] : []), t('📅 用到 {date}', { date: fmtDate(until) }), t('🔁 一次付清，不會自動續扣')],
            back: () => openPass('pass'),
            onPay: () => net.request('passOrder', { plan: up ? null : P.id, upgrade: up, age: true }),
          });
        });
      }
      for (const b of body.querySelectorAll('[data-wig]')) {
        b.addEventListener('click', () => {
          wigPick = b.dataset.wig;
          for (const x of body.querySelectorAll('[data-wig]')) x.classList.toggle('on', x === b);
        });
      }
      for (const b of body.querySelectorAll('[data-small]'))
        b.addEventListener('click', () => {
          smallPick = b.dataset.small;
          for (const x of body.querySelectorAll('[data-small]')) x.classList.toggle('on', x === b);
        });
      for (const b of body.querySelectorAll('[data-bpick]'))
        b.addEventListener('click', () => {
          bigPick = b.dataset.bpick;
          for (const x of body.querySelectorAll('[data-bpick]')) x.classList.toggle('on', x === b);
        });
      for (const b of body.querySelectorAll('[data-amt]')) {
        b.addEventListener('click', async () => {
          if (needAcct(sp?.account)) return;
          if (!(await askForeign())) return;
          const amt = Number(b.dataset.amt);
          const owned = sp?.owned ?? [];
          // 選的那款已經有了 → 送另一款；兩款都有了 → 單純支持
          const box = sp?.box ?? null;
          const ym = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit' }).format(new Date());
          const tier = box ? sponsorTier(ym.slice(0, 7), amt) : null;
          const wantWig = box ? tier.wig || (tier.pick && bigPick === 'wig') : amt >= (sp?.min ?? 60);
          const give = wantWig ? ([wigPick, ...(sp?.wigs ?? [])].find((id) => id && !owned.includes(id)) ?? null) : null;
          const fz = (id) => `${CATALOG_BY_ID[id]?.icon ?? '🎁'} ${t(CATALOG_BY_ID[id]?.zh ?? id)}`;
          const gifts = [];
          if (box) {
            if (tier.small) gifts.push(...(tier.small >= 3 ? box.small : [smallPick ?? box.small[0]]).map(fz));
            if (tier.big || (tier.pick && bigPick === 'big')) gifts.push(fz(box.big));
          }
          if (give) gifts.push(outfitName(give));
          payConfirm({
            icon: '💝',
            name: t('支持營地'),
            price: amt,
            lines: [gifts.length ? t('🎁 送你：{name}', { name: gifts.join('、') }) : t('💛 單純支持營地（這個月的假髮你都有了）'), ...(box ? [t('🎒 家具會放進背包，到帳篷就能擺')] : []), t('🔁 一次付清，不會自動續扣')],
            back: () => openPass('gift'),
            onPay: () => net.request('sponsorOrder', { amt, wig: give ?? wigPick, small: smallPick, pick: bigPick, age: true }),
          });
        });
      }
    });
  }
  hud.onPass = () => openPass();
  net.on('sponsored', ({ wig, got, furn }) => {
    audio.sfx('bell');
    if (furn?.length) return hud.toast(t('💛 謝謝你的贊助！聖誕禮盒送到了：{list}（家具在背包裡，到帳篷就能擺）', { list: [...furn.map((id) => `${CATALOG_BY_ID[id]?.icon ?? ''} ${t(CATALOG_BY_ID[id]?.zh ?? id)}`), ...(wig && got ? [`💇 ${t(OUTFIT_BY_ID[wig]?.zh ?? '')}`] : [])].join('、') }), 9000);
    hud.toast(wig && got ? t('💛 謝謝你的贊助！拿到這個月的限定假髮「{name}」（到「👒 造型 → 💇 頭髮」戴上）', { name: t(OUTFIT_BY_ID[wig]?.zh ?? '') }) : t('💛 謝謝你的贊助！營火會一直燒下去 🔥'), 8000);
  });
  net.on('pass', (p) => {
    setPass(p);
    audio.sfx('bell');
    const T = PASS_TIERS[p.tier] ?? PASS;
    hud.toast(t('{icon} {name}月票開通了！到 {date}，先送你 {n} 顆松果，月票限定花色可以到小舖換上', { icon: T.icon, name: t(T.zh), date: fmtDate(p.until), n: p.gain ?? T.first }), 7000);
    if (modal.isOpen && fishingUI.el.modalTitle.textContent.startsWith('🎫')) openPass();
  });
  // 從綠界付款頁回來
  if (params.get('paid')) {
    setTimeout(() => hud.toast(t('🎫 付款完成的話，一兩分鐘內會自動開通（ATM、超商要等繳完費）'), 6000), 3000);
    params.delete('paid');
    history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : ''));
  }

  // ---------- ✨ 營火寶藏（晚上 8～10 點） ----------
  const applyTreasures = (list) => forest.treasures.setList(list ?? []);
  net.on('treasures', ({ list, fresh, by, item, byId }) => {
    applyTreasures(list);
    if (fresh && roomMgr?.current.id === 'forest_main') hud.toast(t('✨ 營火附近好像有什麼東西在閃⋯'), 3500);
    if (by && byId !== net.id) {
      const it = GATHER_BY_ID[item];
      hud.toast(t('✨ {name} 找到了{icon} {item}！', { name: by, icon: it?.icon ?? '', item: t(it?.zh ?? '') }), 3500);
    }
  });
  actions.onTreasure = async (tr) => {
    const face = Math.atan2(tr.x - player.position.x, tr.z - player.position.z);
    if (!actions.perform('pick', 1.25, face)) return;
    if (!net.online) return hud.toast(t('🔌 連線中斷，重新連上後再撿')); // 12/15 作者：斷線時不要說「再靠近一點」
    const res = await net.request('treasure', { k: tr.k });
    if (!res) return hud.toast(t('🔌 連線中斷，重新連上後再撿'));
    if (!res.ok) return hud.toast(res.reason === 'gone' ? t('哎呀，被別人先撿走了') : t('再靠近一點'));
    basket[res.id] = res.count;
    gdex.add(res.id);
    const it = GATHER_BY_ID[res.id];
    audio.sfx('bell');
    hud.toast(t('✨ 找到寶藏：{icon} {name}！+{n} 🌰', { icon: it.icon, name: t(it.zh), n: res.gain }) + (res.first ? t('（圖鑑新收錄）') : ''), 5000);
  };

  // ---------- 🔥 約朋友今晚 9:30 ----------
  const TODAY_KEY = 'cozy-campfire-today';
  const dayStr = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date());
  /** 今天的真實小紀錄（分享文案用）：釣到最大的魚、採了幾個、疊了幾顆石頭 */
  const todayLog = (() => {
    try {
      const v = JSON.parse(localStorage.getItem(TODAY_KEY) ?? 'null');
      return v?.day === dayStr() ? v : { day: dayStr() };
    } catch {
      return { day: dayStr() };
    }
  })();
  const logToday = (patch) => {
    if (todayLog.day !== dayStr()) for (const k of Object.keys(todayLog)) delete todayLog[k];
    Object.assign(todayLog, patch, { day: dayStr() });
    try {
      localStorage.setItem(TODAY_KEY, JSON.stringify(todayLog));
    } catch {
      /* 私密模式 */
    }
  };
  function todayLines() {
    const lines = [];
    if (todayLog.fish != null && FISH[todayLog.fish]) lines.push(t('我今天釣到 {size} 公分的{name} 🐟', { size: todayLog.size, name: FISH[todayLog.fish].name }));
    if (myHome?.tent && myHome.items?.length) lines.push(t('帳篷裡擺了 {n} 件家具 ⛺', { n: myHome.items.length }));
    if (todayLog.gather) lines.push(t('在迷霧森林採了 {n} 樣東西 🍄', { n: todayLog.gather }));
    if (todayLog.stones) lines.push(t('疊了 {n} 顆石頭許願 🪨', { n: todayLog.stones }));
    const worn = OUTFIT_SLOTS.map((sl) => look.wear?.[sl.id]).filter(Boolean);
    if (worn.length) lines.push(t('今天穿著{name}', { name: worn.map((id) => t(OUTFIT_BY_ID[id].zh)).join('、') }));
    return lines;
  }
  function openDateInvite() {
    const lines = todayLines();
    const ev = currentEvent();
    const big = ev?.active ? t('營火時間進行中！') : t('今晚 9:30 營火見');
    const real = lines.slice(0, 2).join('・');
    const daily = look.daily && !look.dailyGot ? OUTFIT_BY_ID[look.daily] : null;
    shareCard.open({
      kind: 'invite',
      icon: '🔥',
      big,
      bigSize: 84,
      small: real || t('流星雨、松果加倍，一起圍著營火烤棉花糖'),
      url: inviteUrl(),
      qr: inviteUrl(), // 圖上放 QR Code：只傳圖片的話，朋友掃一下也算透過你的連結
      text: `${ev?.active ? t('營火時間開始了，快來營火旁找我 🔥') : t('今晚 9:30 一起來營火旁坐坐吧 🔥')}${real ? `
${real}` : ''}
${t('點連結會直接出現在我旁邊，免安裝打開就能玩：')}`,
      note: t('按「📤 分享」會順便複製下面的文案和連結：如果 App 只送出圖片，在聊天框貼上就好；朋友掃圖上的 QR Code 也算 📱') + (daily ? '　' + t('朋友點連結進來玩 1 分鐘，就送你今天的每日造型：{name}', { name: outfitName(daily.id) }) : ''),
    });
  }
  hud.onDate = () => giftPanel.open();
  // 湖畔排行按鈕併進上方那一排（不再另外浮一層，免得和上方文字疊在一起）
  hud.el.online.insertBefore(fishingUI.el.tools, hud.el.acctChip);
  // 📖 圖鑑收錄新魚
  net.on('dex', ({ fish, gain, bonus, count, total, dex }) => {
    fishingUI.mergeDex(dex);
    const f = FISH[fish];
    setTimeout(() => {
      if (gain) hud.toast(t('📖 圖鑑新收錄：{name}！+{n} 🌰（{c}／{t}）', { name: f?.name ?? '', n: gain, c: count, t: total }), 5000);
      if (bonus) setTimeout(() => hud.toast(t('🏆 魚類圖鑑全部收集完成！再送你 {n} 顆松果', { n: bonus }), 6000), 2500);
      if (bonus) setTimeout(() => dexPop(t('魚類圖鑑'), '🐟'), 9000);
      audio.sfx('bell');
    }, 2600); // 等釣到魚的卡片先秀完
  });
  // ✨ 異色圖鑑收錄
  net.on('shinyDex', ({ fish, gain, bonus, count, total, shiny }) => {
    fishingUI.setShiny(shiny);
    const f = FISH[fish];
    setTimeout(() => {
      hud.toast(t('✨ 異色圖鑑新收錄：{name}！+{n} 🌰（{c}／{t}）', { name: f?.name ?? '', n: gain, c: count, t: total }), 5000);
      if (bonus) setTimeout(() => hud.toast(t('🏆 異色魚全部收集完成！再送你 {n} 顆松果', { n: bonus }), 6000), 2500);
      if (bonus) setTimeout(() => dexPop(t('異色魚圖鑑'), '✨'), 9000);
      audio.sfx('bell');
    }, 3400); // 等釣到魚的卡片、一般圖鑑的提示先秀完
  });
  net.on('ornament', ({ item, by }) => {
    forest.wishTree.add(item);
    treePanel.refresh();
    if (by !== net.id && roomMgr?.current.id === 'forest_main') {
      const o = ORNAMENT_BY_ID[item.o];
      if (o) hud.toast(t('🌳 {name} 在心願大樹掛了一個{o}', { name: item.n, o: o.name }));
    }
  });

  // ---------- 石塔祈願 ----------
  /** 全部石塔的石頭：[[{ n, s, at }]]（連線時由伺服器提供，單人模式存在這裡） */
  let cairnData = forest.cairnGarden.cairns.map(() => []);
  let cairnLog = null; // 疊滿時間與紀念冊
  const cairnPanel = new CairnPanel({ getCairns: () => cairnData, getName: () => myName, getLog: () => cairnLog });
  const applyCairnLog = (log) => {
    cairnLog = log;
    forest.cairnGarden.setDone(log?.done?.map((d) => !!d));
    cairnPanel.refresh();
  };
  const applyCairns = (list) => {
    cairnData = forest.cairnGarden.cairns.map((_, i) => (list?.[i] ?? []).slice());
    forest.cairnGarden.setAll(cairnData);
    cairnPanel.refresh();
  };
  const addStone = (i, stone) => {
    if (!cairnData[i] || cairnData[i].length >= CAIRN_MAX) return;
    cairnData[i].push(stone);
    forest.cairnGarden.add(i, stone);
    cairnPanel.refresh(i);
    if (roomMgr?.current.id === 'forest_main') audio.sfx('stone');
  };
  actions.onPickStone = (carrying) => {
    audio.sfx('tap');
    hud.toast(carrying ? t('撿起一顆石頭，頂在頭上 🪨 走到石塔旁放上去吧') : t('把石頭放回去了'));
  };
  // 📱 在 LINE、IG、FB、Threads 的內建瀏覽器（或被嵌在別的網站裡）玩，常常存不了進度，
  //    下次進來又變成新的人。跳一次小提示，請他用 Safari／Chrome 打開（11/08 作者同意）
  // 🐣 11/13 作者：新人一進來就跳「用瀏覽器打開」會把人推走（小雞秒玩來的人每個都看到）
  //    → 改成做完新手小任務、或玩滿 10 分鐘，才提醒一次（那時已經喜歡上了，比較會照做）
  let showInappTip = () => {};
  {
    const kind = inAppKind();
    let seen = false;
    try {
      seen = sessionStorage.getItem('cozy-inapp-tip') === '1';
    } catch {
      /* 存不了也沒關係 */
    }
    if (kind && !seen) {
      showInappTip = () => {
        showInappTip = () => {};
        try {
          sessionStorage.setItem('cozy-inapp-tip', '1');
        } catch {
          /* 同上 */
        }
        const name = { line: 'LINE', ig: 'Instagram', fb: 'Facebook', threads: 'Threads', wechat: t('微信'), iframe: '' }[kind] ?? '';
        const el = document.createElement('div');
        el.className = 'inapp-tip';
        const url = new URL(location.href);
        if (kind === 'line') url.searchParams.set('openExternalBrowser', '1'); // LINE 支援：加這個參數會改用手機的瀏覽器打開
        el.innerHTML = `<b>${kind === 'iframe' ? t('📌 用完整版玩，進度才會保存') : t('📌 在 {app} 裡玩，進度可能存不起來', { app: name })}</b>
        <span>${kind === 'line' || kind === 'iframe' ? t('點下面的按鈕，用瀏覽器打開') : t('點右上角「⋯」→「用瀏覽器開啟」')}</span>
        <div class="inapp-btns">${kind === 'line' || kind === 'iframe' ? `<a class="mini-btn" href="${url.href}" target="${kind === 'iframe' ? '_blank' : '_self'}" rel="noopener">${t('👉 用瀏覽器打開')}</a>` : ''}<button type="button" class="mini-btn ghost">${t('知道了')}</button></div>`;
        el.querySelector('button').addEventListener('click', () => el.remove());
        document.body.appendChild(el);
        // 🔗 11/17 嵌在別的網站：按鈕帶一次性代碼，新分頁接著玩同一個角色（不然會變成全新的人）
        if (kind === 'iframe') {
          try {
            const data = {};
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (/^cozy/.test(k) && k !== 'cozy-boot' && k !== 'cozy-campfire-staff') data[k] = localStorage.getItem(k);
            }
            fetch('/api/xfer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data }) })
              .then((r) => (r.ok ? r.json() : null))
              .then((j) => {
                if (!j?.tok) return;
                const u = new URL(url.href);
                u.searchParams.set('xfer', j.tok);
                const a = el.querySelector('a.mini-btn');
                if (a) a.href = u.href;
              })
              .catch(() => {});
          } catch {
            /* 存不了就照舊開新的 */
          }
        }
        setTimeout(() => el.remove(), 30000); // 不理它也會自己收起來，不一直擋著
      };
      setTimeout(() => showInappTip(), 10 * 60 * 1000);
    }
  }
  // 🌱 新手任務做完那天先不說的事，第 2 天再一個一個說（記在這台裝置：'1'＝還沒說、'2'＝說過了）
  const kidLater = (v) => {
    try {
      if (v === undefined) return localStorage.getItem('cozy-kid-later');
      localStorage.setItem('cozy-kid-later', v);
    } catch {
      /* 無痕模式 */
    }
    return null;
  };
  /** 正在釣魚、開著視窗就等一下再說 */
  const whenFree = (fn) => {
    if (actions.state === 'fish' || modal.isOpen || document.querySelector('.share-pop')) return void setTimeout(whenFree, 5000, fn);
    fn();
  };
  const day2Tips = () => {
    if (kidLater() !== '1') return;
    kidLater('2');
    setTimeout(whenFree, 60000, () => hud.toast(STAGE_MSG[1](), 6500)); // 📖 圖鑑
    // ✏️ 11/09 作者：隨機名字常撞名 → 還是隨機名字就輕輕提醒一次
    setTimeout(whenFree, 3 * 60000, () => {
      try {
        if (!isAutoName(myName) || localStorage.getItem('cozy-name-nudge')) return;
        localStorage.setItem('cozy-name-nudge', '1');
      } catch {
        return;
      }
      sharePop(t('✏️ 幫自己取個名字吧'), null, () => hud.onMeClick?.());
    });
    setTimeout(whenFree, 6 * 60000, () => inviteNudge('intro', t('👫 邀朋友一起來烤火，新朋友來了你和他都 +10 🌰')));
  };
  // 📊 新手小任務統計：還沒連上伺服器就等一下再送（最多等 1 分鐘）
  const kidStep = (id, tries = 0) => {
    if (net.online && net.socket) net.socket.emit('kidStep', { id });
    else if (tries < 20) setTimeout(() => kidStep(id, tries + 1), 3000);
  };
  ritual = new RitualGuide({
    scene,
    hud,
    touch: !!mobile,
    canPick: (id) => id !== 'hang' || (pinecones ?? 0) >= 3,
    onShare: ({ icon, name, n }) =>
      shareCard.open({
        icon,
        big: t('完成「{name}」', { name }),
        small: n ? t('我是今天第 {n} 位完成的旅人', { n }) : t('沒力氣出門的夜晚，也想好好照顧自己'),
        text: n
          ? t('我是今天第 {n} 位在迷霧森林露營地完成「{name}」的旅人 {icon} 沒力氣出門的夜晚，一起來營火旁坐一下吧', { n, name, icon })
          : undefined,
      }),
    // 完成小任務：問伺服器「今天第幾位完成」（單人模式沒有數字）
    onDone: async (id) => (net.online ? ((await net.quest(id))?.n ?? null) : null),
    // 🌱 新手小任務做完：送 20 松果。12/31 作者：以前 45 秒內跳 7 個提示太擠 → 第一天只留「明天見」和 1 分鐘後的「加到桌面」，
    //   圖鑑說明、取名、邀朋友改到第 2 天（day2Tips）
    onIntroDone: async () => {
      ritual.justDone = Date.now();
      kidLater('1');
      shopTip.start();
      setTimeout(() => showSeeYou(true), 8000);
      const r = net.online ? await net.request('kidDone', {}) : null;
      if (r?.ok) ritual.markIntroPaid();
      setTimeout(() => shopPanel.refresh(), 400);
    },
    onComplete: (task, firstTime, id) => {
      if (firstTime) setStage(1, !!task?.kid); // 🌱 作者 12/1：新手一進來第 1 步就完成，「圖鑑打開了」先不跳（太擠），小任務做完再說
      if (task?.kid) kidStep(id); // 📊 新手小任務每一步（/stats 看卡在哪）
    },
    onKidStep: (id) => kidStep(id),
    // 👉 帶我去：角色自己走過去（frame() 裡的 stepAutoWalk 負責走）
    onWalk: (kind) => {
      autoWalk = { kind, best: Infinity, stuckT: 0, sideT: 0, side: 1, tries: 0 };
      // 🔗 12/22 點朋友連結直接到營地的新手：這幾步要在營火做 → 先回營火廣場再走
      const at = roomMgr.current.id;
      if (at !== 'forest_main' && !(kind === 'lake' && at === 'lake_dock')) {
        autoWalk.hop = true;
        roomMgr.switchTo('forest_main', switchOnServer);
      }
      input.markActive();
    },
  });
  Object.defineProperty(cameraRig, 'noIdle', { get: () => !!(ritual?.newbie && ritual.active && ritual.task?.kid), configurable: true }); // 🌱 新手小任務進行中不進掛機巡航
  const garden = forest.cairnGarden;
  const KID_POND = [-0.75, -0.4, -0.05, 0.3].map((a) => {
    const [x, z] = pondWorld(Math.sin(a) * POND.a * 1.12, -Math.cos(a) * POND.b * 1.12);
    return { x, z };
  });
  const ritualState = {
    get idle() {
      return input.idleSeconds;
    },
    get inForest() {
      return roomMgr?.current.id === 'forest_main';
    },
    get carrying() {
      return forest.carrying;
    },
    get pos() {
      return player.position;
    },
    get nearCairn() {
      return garden.nearCairn(player.position);
    },
    get nearestCairn() {
      return garden.nearestCairn(player.position);
    },
    camera,
    get roomId() {
      return roomMgr?.current.id;
    },
    get outdoor() {
      return !!roomMgr?.current.outdoor;
    },
    get state() {
      return actions.state;
    },
    fire: { x: 0, z: 0 },
    shrine: forest.shrineFront,
    board: forest.boardFront,
    lakeGate: forest.entrances.find((e) => e.to === 'lake_dock'),
    tree: forest.wishTree.pos,
    dockEnd: rooms.lake_dock.dockEnd,
    pile: garden.pile,
    cairnTop: (i) => ({ x: garden.cairns[i].spot.x, y: 0, z: garden.cairns[i].spot.z }),
    // 🌱 新手小任務用
    get seatFire() {
      return !!actions.seat?.fire && actions.state !== 'free';
    },
    /** 離自己最近、沒人坐的營火圓木 */
    freeSeat() {
      const p = player.position;
      const free = FIRE_SEATS.filter((s) => !forest.seatTaken?.(s));
      return (free.length ? free : FIRE_SEATS).reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) <= Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
    },
    /** 🎣 營火河畔朝營火那一側、離自己最近又沒人的水邊（避開木牌） */
    pondSpot() {
      const p = player.position;
      const far = (s) => Math.hypot(s.x - p.x, s.z - p.z);
      const free = KID_POND.filter((s) => ![...remotes.players.values()].some((r) => Math.hypot(r.pos.x - s.x, r.pos.z - s.z) < 0.7));
      return (free.length ? free : KID_POND).reduce((a, b) => (far(a) <= far(b) ? a : b));
    },
    shopFront: SHOP_FRONT,
    get inMyHome() {
      return roomMgr?.current.id === 'home' && !!rooms.home.mine;
    },
  };
  actions.onStack = async (i) => {
    if (cairnData[i].length >= CAIRN_MAX) {
      hud.toast(t('這座石塔已經疊滿了，換旁邊那座吧 🗿'));
      return;
    }
    actions.emote('pray', 'wish'); // 放上去之後雙手合十許個願（12/8 作者：送出去叫 wish，不算拜拜、不算魔法陣、不亮佛光）
    if (net.online) {
      const res = await net.stack(i);
      if (res?.ok) {
        hud.toast(t('🪨 疊上去了！第 {n} 顆，許個願吧 🙏', { n: res.count }), 3500);
        ritual.event('stone', res.ritual);
      }
      else if (res?.reason === 'tooFast') hud.toast(t('慢慢來，一顆一顆疊 🪨'));
      else if (res?.reason === 'full') hud.toast(t('這座石塔已經疊滿了，換旁邊那座吧 🗿'));
      else hud.toast(t('石頭沒放穩，再試一次吧'));
    } else {
      addStone(i, { n: myName, s: Math.floor(Math.random() * 100000), at: Date.now() });
      hud.toast(t('🪨 疊上去了！第 {n} 顆，許個願吧 🙏', { n: cairnData[i].length }), 3500);
      ritual.event('stone', null);
    }
  };
  actions.onCairn = (i) => cairnPanel.open(i);
  net.on('cairnReset', ({ i, log }) => {
    cairnData[i] = [];
    forest.cairnGarden.setAll(cairnData);
    applyCairnLog(log);
    if (roomMgr?.current.id === 'forest_main') hud.toast(t('📜 第 {n} 座石塔收進了紀念冊，新的石塔開始囉 🪨', { n: i + 1 }), 4500);
  });
  net.on('stone', ({ i, stone, count, by, today, done }) => {
    addStone(i, stone);
    if (done && cairnLog) {
      cairnLog.done[i] = done;
      applyCairnLog(cairnLog);
      hud.toast(t('✨ 第 {n} 座石塔疊滿 99 顆，完成了！謝謝每一位許願的旅人', { n: i + 1 }), 5000);
    }
    if (today) hud.setToday(today);
    // 其他人疊到整數的時候，大家一起慶祝一下
    if (by !== net.id && (count % 25 === 0 || count === CAIRN_MAX)) {
      hud.toast(t('🗿 第 {n} 座石塔疊到 {count} 顆了！', { n: i + 1, count }), 4000);
    }
  });

  // ---------- 分流 ----------
  const channelPanel = new ChannelPanel({
    onSwitch: async (ch) => {
      const res = await net.switchChannel(ch);
      if (res?.ok) {
        applySnapshot(res);
        hud.toast(t('🏕️ 來到了分流 {n}', { n: res.ch }));
        return true;
      }
      if (res?.reason === 'chFull') hud.toast(t('分流 {n} 客滿了，換一個吧', { n: ch }), 3500);
      else if (res?.reason === 'full') hud.toast(fullMsg(), 3500);
      else hud.toast(t('換分流失敗，請稍後再試'));
      return false;
    },
  });
  hud.onChannelClick = () => (channelPanel.isOpen ? channelPanel.close() : channelPanel.open(net.ch));
  net.on('channelFull', ({ ch }) => hud.toast(t('分流 {n} 剛好客滿，幫你換到別的分流', { n: ch }), 4000));
  /** 套用伺服器給的房間資料（加入、換分流時） */
  function applySnapshot(res) {
    remotes.reset(res.players);
    riverDucksOf(res.players);
    riverBoardSync();
    for (const p of res.players) names.set(p.id, p.name);
    campfire.fuel = res.fuel;
    if (res.room === 'treehouse_music') audio.setSharedSong(res.song);
    if (res.board) fishingUI.setBoard(res.board, true);
    if (res.wishes) applyWishes(res.wishes);
    if (res.notes) applyNotes(res.notes);
    if (res.cairns) applyCairns(res.cairns);
    if (res.cairnLog) applyCairnLog(res.cairnLog);
    if (res.today) hud.setToday(res.today);
    if (res.lakeNews) lakeNews.setAll(res.lakeNews);
    if (res.event) applyEvent(res.event);
    if (res.mini) applyMini(res.mini);
    if ('mer' in res) merRoom = res.mer; // 🛒 熊老闆在哪
    merOpen = !!res.mer; // 🐻 熊老闆開張了（伺服器 MER_ON）
    if (res.areas) {
      forest.setOnsenOpen(!!res.ons); // ♨️ 溫泉谷開幕了：門口換樣子
      forest.setAreas(res.areas);
      hud.setAreas(res.areas);
    }
    if (res.museum) setMuseum(res.museum);
    if (res.treasures) applyTreasures(res.treasures);
    if (res.trash) trashRoom(res.room)?.setList(res.trash);
    if (res.tree) {
      forest.wishTree.setAll(res.tree);
      treePanel.refresh();
    }
    refreshOnline();
  }
  // 🏕️ 12/9 重新連線後回不了帳篷（帳篷收掉、滿了⋯）：畫面也跟著回營火（作者：畫面在朋友家，別人看他在營火、營火的人跑進帳篷）
  // 🚧 12/30 重連那一下剛好換地方、網路慢：伺服器和畫面的地點對不上 → 重連後馬上對、之後每 20 秒對一次，自己接回去
  /** 🔄 畫面下面那顆「重新整理」（同時只有一顆） */
  function reloadBtn(txt) {
    if (document.getElementById('new-ver')) return;
    document.getElementById('ui').insertAdjacentHTML('beforeend', `<button type="button" class="new-ver" id="new-ver">${txt}</button>`);
    document.getElementById('new-ver').addEventListener('click', () => location.reload());
  }
  // 🦐 1/8 0 點還在線上的人：釣蝦場是進遊戲時蓋好的，要重新整理才看得到（12/30 檢查）
  if (!shrimpOpen()) {
    const ts = setInterval(() => shrimpOpen() && (clearInterval(ts), reloadBtn(t('🦐 湖畔的釣蝦場開了！點這裡重新整理'))), 20000);
  }
  net.on('resynced', ({ room, res }) => {
    if (roomMgr.busy || roomMgr.current.id !== room) return;
    if (res.ok) return applySnapshot(res);
    if (room === 'home') return net.updateJoinData({ room: 'forest_main', hid: undefined }), roomMgr.sendBack('forest_main', true);
    roomMgr.sendBack('forest_main', res.reason !== 'full');
  });
  setInterval(() => {
    if (!document.hidden && !roomMgr.busy) net.whereCheck(roomMgr.current.id);
  }, 20000);
  net.on('homeLost', (r) => {
    if (!inHome()) return;
    shopPanel.close();
    stopBuild();
    net.updateJoinData({ room: 'forest_main', hid: undefined });
    roomMgr.switchTo('forest_main', switchOnServer);
    hud.toast(r?.reason === 'full' ? t('帳篷裡人太多了，先回營火 🔥') : t('回不去剛剛的帳篷，先回營火 🔥'), 4000);
  });
  net.on('homeBack', (res) => {
    if (!inHome()) return;
    // ⛺ 重連後回到帳篷：換回帳篷裡的人；萬一回到的不是畫面上這個帳篷，就照伺服器的重畫，布置也先關掉
    if (res?.owner && shownHomeOwner && res.owner !== shownHomeOwner) {
      stopBuild();
      shownHomeOwner = res.owner;
      homeRoom.setHome(res.home, !!res.mine);
      setTimeout(() => carousel.sync(res.home.car), 50); // 🎠 人家已經在轉：接著轉
      audio.setSharedSong(res.home?.song ?? 1); // 📀 12/15 這頂帳篷點的歌（還沒點過＝星空搖籃曲）
      buildPanel.showTools(homeRoom.mine, res.home?.open !== false);
    }
    applySnapshot(res);
  });
  const localWishes = [];
  const applyWishes = (list) => {
    forest.shrine.setWishes(list);
    shrinePanel.setWishes(list);
  };

  net.on('status', (st) => {
    if (st !== 'online') hud.setInviteVisible(false);
    refreshAcctChip();
    refreshOnline();
    // 斷線時記下目前位置，重連時從這裡回來
    if (st !== 'online') net.updateJoinData({ x: player.position.x, z: player.position.z, ry: player.rotationY });
  });
  net.on('joined', (res) => {
    // 🎲 隨機名字和線上的人撞名：伺服器換了一個
    if (res.name && res.name !== profile.name && !profile.custom) {
      profile = { ...profile, name: res.name };
      myName = res.name;
      hud.setMe(myName);
      net.updateJoinData({ name: res.name });
    }
    // 🐛 12/22 作者：朋友點連結進來，自己在沒人的營火、看到我們騎車 → 伺服器把他放在朋友那裡，畫面卻停在營火 → 畫面跟著換過去
    if (res.withAt && rooms[res.room] && (res.room !== roomMgr.current.id || res.room === 'campground')) {
      const [x, z, ry] = res.withAt;
      if (res.room === 'campground') {
        campZone = res.zone ?? 0;
        camp.setZone(campZone);
      }
      roomMgr.switchTo(res.room, async () => {
        player.position.set(x, 0, z);
        player.rotationY = ry;
        cameraRig.focus.set(x, 1, z);
        return net.switchRoom(res.room, { x, z, ry, ...(res.room === 'campground' ? { zone: campZone } : {}) }); // 人已經在那裡，伺服器只回最新的名單
      }, { force: true });
    }
    // 邀請連結只用一次（之後斷線重連不要又跑去朋友旁邊）
    if (params.has('with')) {
      net.updateJoinData({ with: undefined });
      params.delete('with');
      history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : ''));
    }
    hud.setInviteVisible(true);
    // 💝 作者 11/22：上方「支持營地」按鈕拿掉了；月票在「🏪 小舖 → 🎫 月票」
    payOn = !!res.passOn; // ☕ 贊助假髮也一樣：開了才顯示
    myCode = res.code ?? null;
    // 伺服器更新過、自己的畫面還是舊版：提醒重新整理
    const mine = document.querySelector('script[src*="assets/index-"]')?.getAttribute('src')?.match(/index-([\w-]+)\.js/)?.[1];
    if (res.ver && mine && res.ver !== mine) reloadBtn(t('🔄 點這裡重新整理，讓營地保持最順暢'));
    if (res.myHome) setMyHome(res.myHome);
    try {
      if (sessionStorage.getItem('cozy-back-home') === '1') {
        sessionStorage.removeItem('cozy-back-home');
        sessionStorage.removeItem('cozy-last-room');
        if (res.myHome?.tent) setTimeout(() => goHome(), 1200); // 🛠️ 剛剛在帳篷裡畫面被重新整理：自動回家
      } else if ((crashCount >= 1 || killed) && !backDone) {
        // 🛟 12/5：上次不是正常關掉（平板記憶體不夠被收回、自動重新整理）→ 回到 3 分鐘內最後待的地方
        backDone = true;
        const last = JSON.parse(sessionStorage.getItem('cozy-last-room') || 'null');
        sessionStorage.removeItem('cozy-last-room');
        if (last && Date.now() - last.at < 180000 && last.id !== 'forest_main') {
          const go = last.id === 'home' ? (last.mine && res.myHome?.tent ? 'home' : null) : last.id === 'campground' && last.zone != null ? `camp:${last.zone}` : last.id;
          // 🛟 12/22 作者「自動送回朋友的帳篷」（以前會記成自己家、送錯間）；同一間 5 分鐘內又被重開＝平板撐不住 → 停在營火，不要一直重開
          if (last.id === 'home' && last.hid) {
            const pre = JSON.parse(sessionStorage.getItem('cozy-back-hid') || 'null');
            const again = pre?.hid === last.hid && Date.now() - pre.at < 300000;
            sessionStorage.setItem('cozy-back-hid', JSON.stringify({ hid: last.hid, at: Date.now() }));
            setTimeout(() => {
              if (again) return hud.toast(t('🛟 那間帳篷東西很多，這台裝置比較吃力，先讓你在營火休息一下'), 6000);
              roomMgr.switchTo('home', () => net.switchRoom('home', { hid: last.hid, x: 0, z: homeRoom.spawn.z, ry: Math.PI, back: true }));
              hud.toast(t('🛟 剛剛畫面被重新整理了，幫你回到原本的地方（這次先用省電畫質）'), 5000);
            }, 1500);
          }
          if (go) {
            setTimeout(() => {
              hud.onGo(go);
              hud.toast(t('🛟 剛剛畫面被重新整理了，幫你回到原本的地方（這次先用省電畫質）'), 5000);
            }, 1500);
          }
        }
      }
    } catch {
      /* 無痕模式 */
    }
    // 🏕️ 固定營位的提示（搬遷後第一次進來、或之前太久沒來營位讓出去了）
    if (res.plotNote) {
      const p = res.plotNote.plot;
      const msg = res.plotNote.kind === 'moved' ? t('🏕️ 好久不見！你的帳篷搬到 {p} 了（東西都在）', { p: plotName(p) }) : t('🏕️ 你的帳篷有了固定門牌：{p}', { p: plotName(p) });
      setTimeout(() => hud.toast(msg, 7000), 2500);
    }
    // 歡迎卡：老朋友一進來就打招呼；第一次來的人先直接玩小任務，完成後（或待滿 90 秒）才出現
    // 📰 重大更新公告：老朋友第一次看到才跳（這次就不跳歡迎卡）；新朋友直接記成看過
    // 老玩家在這台裝置沒做過小任務（被當成新手）：伺服器說玩超過 1 天，就當老朋友，照樣看到更新公告
    if ((res.wallet?.age ?? 0) >= 1) ritual?.skipIntroIfVeteran();
    // 🌱 12/31 新手任務 6 步變 3 步：舊版做到剩小舖的人，現在算做完 → 補送 20 松果（伺服器記過就不會重複）
    if (ritual?.introOwed) net.request('kidDone', {}).then((r) => r?.ok && ritual.markIntroPaid());
    // 🐛 12/6 作者：「歡迎卡只給新玩家」上線後老玩家還是會跳（晚 20 秒左右）
    //   ① 12/5 刪掉「老朋友跳歡迎卡」那行時，下面的 else 接到「有沒有沒看過的公告」→ 沒新公告的老朋友走進新手那條路
    //   ② 老朋友換裝置被當新手、自動跳過小任務 → onIntroDone 9 秒後也跳
    //   → 改用伺服器記的「來了幾天」：玩不到 1 天才是新朋友（newcomer），所有跳歡迎卡的地方都先看這個
    newcomer = (res.wallet?.age ?? 0) < 1;
    updNews.days = res.newsDay ?? {}; // 📰 公告日期＝推上去那天
    if (!ritual?.newbie && updNews.unseen) setTimeout(() => updNews.showUnseen(), 1500); // 11/28：依序看沒看過的（最多 3 則）
    else if (!ritual?.newbie) {
      // 老朋友沒有新公告：什麼都不跳（12/5 作者：歡迎卡只給第一次來的人）
    } else {
      updNews.markSeen();
      setTimeout(() => newcomer && !ritual?.justDone && !welcome.visible && !(ritual?.active && ritual.task?.kid) && welcome.maybeShow(), 90000); // 🌱 小任務還在做：不蓋住它（12/31 做完任務的人也不跳）
    }
    // 伺服器判斷是不是贊助者：是的話頭上開一朵小花
    if (res.reward && res.reward !== myReward) {
      hud.toast(res.reward === 2 ? t('🍀 謝謝你的支持！頭上長出了一片四葉草') : t('🌼 謝謝你的支持！頭上開了一朵小黃花'), 5000);
    }
    myReward = res.reward || 0;
    // 松果：每天第一次來會送松果（連續越多天越多）
    net.request('rpInfo', {}).then((r) => {
      if (!r?.ok) return;
      if (r.until > Date.now()) setMyCrown(r.until);
      myRpDay = !!(r.today ?? r.used); // 今天撒過就有 🧧（不一定 3 次用完）
    }); // 🧧 重新整理後金冠還在
    if (open1211()) net.request('titleInfo', {}).then((r) => r?.ok && (myTitle = r.ti ?? '')); // 🏅 自己戴的稱號（換裝置也跟著）
    if (open1204()) net.request('boardInfo').then((r) => (myWkRank = r?.wk?.me || 0)); // 🏆 上週最大魚前 3 名：這週自己名字前也有 🏆
    if (res.wallet) {
      const w = res.wallet;
      // 👤 自己取過的名字和外型：伺服器記得，換裝置登入也會跟著回來
      //   作者 11/13 回報：電腦改了名字，手機登入同一個帳號卻變回手機原本的隨機名字
      //   → 以「最後改的那一台」為準（lookAt 時間）；剛在這台登入帳號時，一律用帳號裡存的
      let adopt = false;
      try {
        adopt = localStorage.getItem('cozy-adopt-look') === '1';
        localStorage.removeItem('cozy-adopt-look');
      } catch {
        /* 無痕模式 */
      }
      const serverNewer = !!w.look?.name && (adopt || (w.look.at ?? 0) > (profile.lookAt ?? 0) || !profile.custom); // 這台的名字是隨機的（沒自己取過）→ 用帳號裡的
      if (serverNewer) {
        profile = { ...profile, ...w.look, custom: true, customLook: true, lookAt: w.look.at ?? Date.now() };
        delete profile.at;
        saveProfile(profile);
        myName = profile.name;
        applyLook(profile);
        hud.setMe(myName);
        net.setLook({ auto: !profile.custom, name: profile.name, fur: profile.fur, species: isProcedural ? profile.species : 0, tail: profile.tail || '', ear: profile.ear || '', code: profile.code || '', x: player.position.x, z: player.position.z, ry: player.rotationY });
      } else if (profile.custom || profile.customLook) {
        pushLook();
      } else if (!w.look?.name && accountName()) {
        // 有帳號但還沒存過名字：就算沒按過 ✏️，也把現在的名字固定下來
        profile = { ...profile, custom: true, customLook: true, lookAt: Date.now() };
        saveProfile(profile);
        pushLook();
      }
      if (w.outfit) setLook(w.outfit); // 👒 造型：擁有的、穿著的、今天和這週的
      if (w.xev) {
        applyXev(w.xev); // 🎄 聖誕禮物盒、4 天活動
        // 有禮物盒的那幾天：一天提醒一次去拆
        // 有登入卡的時候寫在登入卡裡（showDailyCard），不另外跳提示；沒登入卡（今天第二次上線、新手）才跳
        const card = w.daily?.gain && (w.age ?? 0) >= 1 && w.daily.ld;
        if (w.xev.box && !w.xev.opened && !card) {
          const k = `cozy-xev-${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(new Date())}`;
          try {
            if (!localStorage.getItem(k)) {
              localStorage.setItem(k, '1');
              // 12/17：改由 xevNudge() 跳（多了「👉 帶我去」），這裡不再重複跳
            }
          } catch {
            /* 無痕模式 */
          }
        }
      }
      // 📣 作者 12/12「單獨事件不用更新頁面，一上線就提示」：那一天第一次上線跳一次（12/17 聖誕禮物用上面那個）
      {
        const day = taipeiDay().key;
        const DAY_TOASTS = {
          '2026-12-18': () => t('👯 找一個朋友站在旁邊，兩個人一起做同一個動作試試看⋯⋯每一種動作都藏了東西！'),
          '2026-12-24': () => t('🛷 今晚 9 點聖誕老人的雪橇會飛過營火廣場，灑下小禮物盒（每人最多撿 3 個）'),
          // ⛄ 12/23～12/25 堆雪人的提示改由 snowNudge 跳（有「帶我去」），這裡不重複
          '2026-12-26': () => t('💝 聖誕交換禮物（早上 10 點～晚上 10 點）：每到整點，大聖誕樹下冒出一個大禮物，先拿到的 +20 🌰'),
          '2026-12-27': () => t('💝 聖誕交換禮物（早上 10 點～晚上 10 點）：每到整點，大聖誕樹下冒出一個大禮物，先拿到的 +20 🌰'),
          '2027-01-08': () => t('🎣 湖畔釣蝦場今天開張了！到湖畔岸上看看'),
          '2027-01-15': () => t('🪁 小舖有新家具和魚風箏！有紅框和 NEW 的就是新品'),
        };
        const msg = DAY_TOASTS[day];
        if (msg) {
          try {
            const k = `cozy-dayToast-${day}`;
            if (!localStorage.getItem(k)) {
              localStorage.setItem(k, '1');
              setTimeout(() => hud.toast(msg(), 8000), 12000); // 排在聖誕禮物提示（4 秒、7 秒長）後面
            }
          } catch {
            /* 無痕模式 */
          }
        }
      }
      // 🌱 來了幾天：第二天開「今日小靈感」，第三天全部打開（老玩家直接全開，不跳提示）
      myAuthor = !!w.author;
      if (swapped && !altSaid) (altSaid = true), hud.toast(isAlt() ? t('🎭 現在是分身') : t('🎭 換回本尊了'), 4000);
      setModOn(!!w.mod); // 🛡️ 12/20 營地管理員
      myEgg = w.eg ?? 0;
      setTimeout(() => tmap?.load(), 1500); // 🗺️
      (myPt = w.pt ?? null), parrots?.setMine(myPt); // 🦜 帶在身上的鸚鵡
      if (w.bg) player.character.setBugOn(w.bg); // 🦋 停在身上的蟲還沒飛走
      myAge = w.age ?? 99;
      if (myAge >= 1) ritual?.skipIntroIfVeteran(); // 老玩家換新裝置：不用再跑新手小任務
      if (myAge >= 1) day2Tips(); // 🌱 第 2 天才說的事
      if (myAge >= 99) setStage(4, true);
      else if (myAge >= 1) setStage(4); // 第二天就全部打開
      myStreak = w.streak ?? 1;
      basket = w.basket ?? basket;
      gdex = new Set(w.gdex ?? []);
      setTrash(w);
      dishes = w.dishes ?? {};
      cooked = new Set(w.cooked ?? []);
      setBuff(w.buff);
      setNet(w.net);
      refreshGather();
      fishingUI.mergeDex(w.dex);
      fishingUI.setShiny(w.shiny);
      // 以前存在這個瀏覽器裡的魚簍，也一起存進帳號（換手機登入就看得到）
      const local = Object.fromEntries(Object.entries(fishingUI.creel).filter(([, e]) => e?.count).map(([i, e]) => [i, e.best || 1]));
      if (Object.keys(local).length) net.request('dexSync', { dex: local }).then((r) => r?.dex && fishingUI.mergeDex(r.dex));
      setCoins(w.pc, (w.daily?.gain ?? 0) + (w.daily?.pass ?? 0));
      setNewbie(w.nb); // 🌱 新手 7 天禮：主畫面那一行
      refreshLooks(); // 連上就先拿「買過的毛色、尾巴、耳朵」，打開外型頁才不會顯示成沒買過
      // 🌅 每日登入卡（11/09）：老玩家每天第一次進來跳一張卡；第一天的新人照舊只跳一句（不要打斷新手小任務）
      if (w.daily?.gain && (w.age ?? 0) >= 1 && w.daily.ld) setTimeout(() => showDailyCard(w.daily, w.outfit), 1800);
      else if (w.daily?.gain) {
        hud.toast(
          w.daily.streak > 1
            ? t('🔥 連續第 {d} 天來營火旁，送你 {n} 顆松果 🌰', { d: w.daily.streak, n: w.daily.gain })
            : t('🌰 歡迎來到營火旁，送你 {n} 顆松果，可以去心願大樹換裝飾', { n: w.daily.gain }),
          5000,
        );
      }
      if (w.daily?.pass) {
        const ic = (PASS_TIERS[w.daily.tier] ?? PASS).icon;
        // 作者 11/29：沒來的天數也補 → 補了好幾天就說清楚
        const msg = w.daily.passDays > 1 ? t('{icon} 月票幫你存了 {d} 天的松果：+{n} 🌰（沒上線的天數也會補給你）', { icon: ic, d: w.daily.passDays, n: w.daily.pass }) : t('{icon} 月票：今天多領 {n} 顆松果 🌰', { icon: ic, n: w.daily.pass });
        setTimeout(() => hud.toast(msg, 5500), 1500);
      }
      setPass(w.pass);
      setTimeout(passExpireNote, 6000); // ⏰ 月票快到期提醒
    }
    player.character.setAccessory?.(myReward);
    applySnapshot(res);
  });
  /** 「來了／離開了」提示不要太吵：同一個人 3 分鐘內只提示一次；離開等 10 秒，沒回來才說 */
  const greeted = new Map();
  const leaveTimers = new Map();
  net.on('playerJoined', (info) => {
    remotes.add(info);
    riverDucksOf([info]);
    names.set(info.id, info.name);
    // 營地居民走來走去不用提示
    if (!info.npc) {
      // 剛剛才離開又回來（換地點、手機切出去再回來）：不用再提示一次
      const pend = leaveTimers.get(info.name);
      if (pend) {
        clearTimeout(pend);
        leaveTimers.delete(info.name);
      } else if (Date.now() - (greeted.get(info.name) ?? 0) > 3 * 60000) {
        greeted.set(info.name, Date.now());
        hud.toast(t('{name} 來到了{place} 🦊', { name: info.name, place: t(placeName()) }));
      }
    }
    refreshOnline();
  });
  net.on('playerLeft', ({ id, to }) => {
    const wasNpc = remotes.isNpc(id);
    const name = names.get(id) ?? t('有人');
    // 換地點、換分流：安靜就好（不跳提示）；真的離開：等 10 秒沒回來才說一聲
    if (remotes.remove(id) && !wasNpc && !to && !leaveTimers.has(name)) {
      leaveTimers.set(
        name,
        setTimeout(() => {
          leaveTimers.delete(name);
          hud.toast(t('{name} 離開了 🌙', { name }));
        }, 10000),
      );
    }
    names.delete(id);
    refreshOnline();
  });
  net.on('states', (batch) => remotes.applyStates(batch, net.id));
  net.on('fire', ({ fuel, by, name, npc }) => {
    if (by === net.id) {
      campfire.fuel = fuel; // 自己丟的：特效已經播過，只校正數值
    } else {
      campfire.addFuel(0); // 播放火星特效與劈啪聲
      campfire.fuel = fuel;
      if (roomMgr?.current === forest && !npc) hud.toast(t('{name} 添了一根柴 🔥', { name }));
    }
  });
  net.on('fireSync', ({ fuel }) => {
    campfire.fuel += (fuel - campfire.fuel) * 0.5; // 輕微校正，避免火勢跳動
  });
  net.on('song', ({ song, name }) => {
    if (!['treehouse_music', 'home'].includes(roomMgr?.current.id)) return; // 📀 12/15 帳篷也能點歌
    audio.setSharedSong(song);
    hud.toast(song < 0 ? t('🔇 {name} 把音樂停了', { name }) : t('🎵 {name} 點播了「{song}」', { name, song: SONGS[song]?.name ?? '' }));
  });
  // 伺服器的拒絕原因用代碼判斷，再顯示成目前語言
  const fullMsg = () => t('這裡人數已滿，請稍後再來');
  net.on('rejected', (res) => {
    if (res?.reason === 'full') hud.toast(fullMsg(), 4000);
    if (res?.reason === 'banned') showBanned(res.until);
  });
  // ⛔ 被停權（作者 11/16 可以在後台停權）：蓋一層說明，進不了遊戲
  function showBanned(until) {
    if (document.getElementById('ban-card')) return;
    const el = document.createElement('div');
    el.id = 'ban-card';
    el.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(20,14,10,.92);color:#f5e6d3;font-size:18px;text-align:center;padding:24px;line-height:1.7';
    el.textContent = until ? t('⛔ 你的帳號暫停使用，到 {d} 才能再進來', { d: new Date(until).toLocaleDateString() }) : t('⛔ 你的帳號已經被停止使用');
    document.body.appendChild(el);
  }
  net.on('banned', ({ until, reason } = {}) => {
    showBanned(until);
    if (reason) document.getElementById('ban-card')?.insertAdjacentText('beforeend', `\n${t('原因：{r}', { r: t(reason) })}`); // 🛡️ 12/20 管理員停權會寫原因
  });
  net.on('towerFx', ({ hid, g, k, by, on } = {}) => {
    if (g === 'prank') return prankPlay(hid, k, by); // 🎁 有人打開驚喜箱
    if (g === 'tub') return fruitUI?.played(hid); // 🌳 有人採自己種的果子
    if (g === 'cart') return flowerUI?.cartFx(hid); // 💐 有人拿了花車的花
    if (g === 'lion') return lionPlay(hid); // 🦁 有人敲了門口的鼓
    if (g === 'van') return vans.played(hid, on); // 🚐🚃 小餐車、露台燈
    rooms.campground?.towerFlash?.(hid); // 🗼 12/23 燈塔開燈
  });
  /** 🎁 驚喜箱打開：0 小丑、1 彩帶、2 奶油（打開的人臉上沾奶油 1 分鐘，大家都看得到） */
  const prankPlay = (hid, k, by) => {
    const d = rooms.campground?.prankOpen?.(hid, k, player.position) ?? Infinity;
    if (d < 13 && roomMgr?.current.id === 'campground') audio.sfx(k === 2 ? 'cream' : k ? 'party' : 'boing');
    if (k === 2) setTimeout(() => (by === net.id ? player.character : remotes.get(by)?.character)?.setCream?.(60), 520);
  };
  /** 🦁 舞獅動起來；離得近才聽得到鼓聲 */
  const lionPlay = (hid) => {
    const d = rooms.campground?.lionDance?.(hid, player.position) ?? Infinity;
    if (d < 13 && roomMgr?.current.id === 'campground') audio.sfx('lion');
  };
  // ⛺ 12/20 別人在同一頂帳篷按了烤窯、麵包籃 → 我這邊也播動畫和聲音
  net.on('homeFx', ({ id, g, n } = {}) => {
    if (roomMgr?.current.id !== 'home') return;
    if (g === 'hotpot') return hotpot.other(id, n);
    if (g === 'carousel') return carousel.turn(); // 🎠 別人上了發條
    const gd = rooms.home.gadgets?.find((x) => x.id === g);
    if (flowerUI?.other(id, g, gd)) return; // 🌷🐝 花打開、別人請喝蜂蜜水
    if (!gd?.mesh?.userData.pop?.()) return;
    audio.sfx(g === 'onsenduck' ? 'plop' : g === 'trainlever' ? 'train' : g === 'ticketpunch' ? 'stone' : g === 'storybook' || g === 'flybooks' ? 'kuji' : g === 'lightwheel' ? 'needle' : g === 'balloonrope' ? 'balloon' : g === 'raincloud' ? 'splash' : g === 'bubblemachine' ? 'plunk' : g === 'pearlshell' || g === 'starcord' || g === 'terusun' ? 'bell' : g === 'orrery' ? 'needle' : g === 'frogchoir' ? 'frogs' : 'tap'); // 🚃
    if (g === 'toastoven') setTimeout(() => audio.sfx('bell'), 1500);
    if (g === 'teastove') setTimeout(() => audio.sfx('splash'), 1700); // 🫖
    if (g === 'sugarjar') setTimeout(() => audio.sfx('plunk'), 900); // 🍬
  });
  net.on('modOn', ({ on } = {}) => {
    setModOn(on);
    if (!on) hud.toast(t('🛡️ 你的管理員身分已經結束了，謝謝你的幫忙'), 4000);
  });
  // ⚠️ 作者 11/18：營地管理員的警告（後台送的）。5 秒後才能按「我知道了」，按了告訴伺服器看過了
  //   作者：大陸的小朋友用簡體字比較有感 → 瀏覽器是 zh-CN／zh-Hans／zh-SG，或後台勾了「用簡體字」，就用簡體
  function showWarn(w = {}) {
    document.getElementById('warn-card')?.remove();
    const nav = (navigator.languages ?? [navigator.language ?? '']).join(',').toLowerCase();
    const sc = w.sc || /zh-(cn|sg|hans)/.test(nav);
    const zh = String(lang).startsWith('zh') || sc;
    const R = {
      curse: ['罵人、說髒話', '骂人、说脏话'],
      note: ['亂留言', '乱留言'],
      name: ['取了不恰當的名字', '取了不恰当的名字'],
      spam: ['洗版、一直刷聊天', '刷屏、一直刷聊天'],
    };
    const why = w.r === 'other' ? w.note : zh ? R[w.r]?.[sc ? 1 : 0] : t(R[w.r]?.[0] ?? '');
    const txt = sc
      ? { h: '营地管理员的警告', a: `你在营地里<b>${escapeHtml(why ?? '')}</b>，让其他人不舒服。`, b: '营地的对话都有记录。', c: '如果再这样，会被<b>禁止说话</b>或<b>封号</b>（进不了营地）。', d: '请大家当好邻居 🏕️', ok: '我知道了' }
      : { h: t('營地管理員的警告'), a: t('你在營地裡{why}，讓其他人不舒服。', { why: `<b>${escapeHtml(why ?? '')}</b>` }), b: t('營地的對話都有紀錄。'), c: t('如果再這樣，會被禁止說話或停權（進不了營地）。'), d: t('請大家當好鄰居 🏕️'), ok: t('我知道了') };
    const el = document.createElement('div');
    el.id = 'warn-card';
    el.innerHTML = `<div class="warn-box"><div class="warn-ic">⚠️</div><div class="warn-h">${txt.h}</div><div class="warn-t">${txt.a}<br>${txt.b}<br>${txt.c}</div><div class="warn-d">${txt.d}</div><button type="button" class="warn-ok" disabled>${txt.ok}（5）</button></div>`;
    document.body.appendChild(el);
    const btn = el.querySelector('.warn-ok');
    let n = 5;
    const tick = setInterval(() => {
      n--;
      if (n > 0) return void (btn.textContent = `${txt.ok}（${n}）`);
      clearInterval(tick);
      btn.textContent = txt.ok;
      btn.disabled = false;
    }, 1000);
    btn.addEventListener('click', () => {
      el.remove();
      net.request('warnSeen', {}).catch(() => {});
    });
  }
  net.on('warned', (w) => showWarn(w));
  // 🔇 被禁言：不能聊天、大聲公、留言、繪馬、密頻
  net.on('muted', ({ until, reason } = {}) => {
    if (until === -1) return hud.toast(t('✅ 你可以再聊天了'));
    hud.toast((until ? t('🔇 你暫時不能說話，到 {d} 才可以', { d: new Date(until).toLocaleString() }) : t('🔇 你已經不能在營地說話了')) + (reason ? `（${t('原因：{r}', { r: t(reason) })}）` : ''), 5000);
  });
  net.on('caught', ({ id, name, fish, size, rank, shiny }) => {
    const f = FISH[fish];
    if (shiny && id !== net.id) return; // ✨ 異色魚：bigCatch 那邊會跳大公告
    if (id === net.id) {
      // 自己的：伺服器回報排名後，卡片補上「湖畔排行第 N 名」
      if (rank && lastCatch) fishingUI.showCard(lastCatch.index, lastCatch.size, { ...lastCatch.rec, rank });
      return;
    }
    if (!f) return;
    // 作者 11/23：一般的魚、垃圾不進聊天紀錄（上方即時動態已經有）；★4 以上才記在聊天
    if (f.junk || f.rarity < 4) return;
    else if (f.rarity >= 5) return; // ★5、傳說：bigCatch 那邊會跳大公告、也會記進聊天紀錄
    else if (f.rarity >= 4) {
      // 畫面中間不跳（上方即時動態已經有一行），只記在聊天紀錄
      social.addLog('', t('🎉 {name} 釣到了 {size} 公分的{fish}！', { name, size, fish: f.name }), { system: true, feed: true, big: true, seen: fishing.active });
    }
  });
  net.on('board', ({ board }) => fishingUI.setBoard(board, true));
  // 📣 五星魚、傳說之魚：全伺服器大公告
  net.on('bigCatch', ({ name, fish, size, place, shiny }) => {
    const f = FISH[fish];
    if (!f) return;
    const where = place === 'lake_dock' ? t('湖畔碼頭') : t('營火河畔');
    // 作者 11/22：五星大魚也要記在聊天紀錄（大公告一下就不見了）
    social.addLog('', t('📣 {name} 在{where}釣到了 {size} 公分的{fish}！', { name, where, size, fish: (shiny ? '✨' : '') + f.name }), { system: true, feed: true, big: true, seen: fishing.active });
    if (name === myName && fishing.active) return; // 自己釣到的：魚卡片就在畫面上，不用再疊一張公告
    const el = document.createElement('div');
    el.className = 'big-catch' + (f.legend ? ' legend' : '') + (shiny ? ' shiny' : '');
    el.innerHTML = `<b>${shiny ? t('✨ 異色魚出現了！') : f.legend ? t('🐉 傳說之魚現身！') : t('📣 五星大魚！')}</b><span></span>`;
    el.querySelector('span').textContent = t('{name} 在{where}釣到了 {size} 公分的{fish}', { name, where, size, fish: shiny ? t('異色{fish}', { fish: f.name }) : f.name });
    document.getElementById('ui').appendChild(el);
    setTimeout(() => el.classList.add('out'), f.legend ? 8000 : 5500);
    setTimeout(() => el.remove(), f.legend ? 9000 : 6500);
  });

  // 湖畔即時動態：在營火旁也看得到湖邊誰釣到什麼
  const lakeNews = new LakeNews({
    hud,
    compact: !!mobile,
    onGo: () => roomMgr?.switchTo('lake_dock', switchOnServer),
  });
  lakeNews.me = () => myName;
  net.on('lakeNews', (item) => lakeNews.push(item));
  net.on('chat', ({ id, name, text }) => {
    if (id === net.id) return;
    if (id !== 'staff') parrotEcho(id, text); // 🦜
    if (id !== 'staff') bubbles.show(id, text); // 💬 12/9 作者從後台公開說話：沒有人物，只出現在聊天框
    const line = social.addLog(name, text);
    // 🛡️ 12/20 管理員：點聊天紀錄裡的名字 → 管理
    if (id !== 'staff' && line) {
      line.dataset.sid = id;
      line.dataset.text = text;
    }
    // 別國語言：自動翻成自己的語言（聊天紀錄下面多一行，頭上的泡泡換成翻譯）
    // 作者 11/28：翻不了的那句後面出現 🌐，按了再翻一次
    const tryTr = (again) =>
      translateChatEx(text, again).then((r) => {
        if (r?.out) {
          social.addTranslation(line, r.out);
          if (!again && id !== 'staff') bubbles.show(id, `🌐 ${r.out}`);
        } else if (r?.fail) social.addTrRetry(line, () => tryTr(true));
      });
    tryTr(false);
  });
  // 聊天框的 🎣：開關「大家釣魚、煮料理」的消息（作者 11/22；記在這台裝置）
  {
    const btn = document.getElementById('chat-feed-toggle');
    let off = false;
    try {
      off = localStorage.getItem('cozy-feed-off') === '1';
    } catch {
      /* ignore */
    }
    const paint = () => (btn?.classList.toggle('off', off), document.body.classList.toggle('feed-off', off));
    paint();
    btn?.addEventListener('click', () => {
      off = !off;
      try {
        localStorage.setItem('cozy-feed-off', off ? '1' : '0');
      } catch {
        /* ignore */
      }
      paint();
      hud.toast(off ? t('🎣 大家釣魚、煮料理的消息：關（五星大魚的大公告照樣會跳）') : t('🎣 大家釣魚、煮料理的消息：開'));
      document.getElementById('chat-text')?.focus();
    });
  }
  // 聊天框的 🌐：開關自動翻譯
  {
    const btn = document.getElementById('chat-tr-toggle');
    const paint = () => btn?.classList.toggle('off', !translateEnabled());
    paint();
    btn?.addEventListener('click', () => {
      setTranslateEnabled(!translateEnabled());
      paint();
      hud.toast(translateEnabled() ? t('🌐 自動翻譯：開（別國語言的聊天會翻成你的語言）') : t('🌐 自動翻譯：關'));
      document.getElementById('chat-text')?.focus();
    });
  }
  net.on('emoji', ({ id, e }) => id !== net.id && bubbles.show(id, e, { emoji: true }));
  net.on('notes', ({ notes, by, name }) => {
    applyNotes(notes);
    if (by && by !== net.id) hud.toast(t('📌 {name} 在告示牌貼了一張留言', { name })); // 沒有 by＝作者在後台刪了一張
  });
  net.on('wishes', ({ wishes, by, name }) => {
    applyWishes(wishes);
    if (by && by !== net.id) hud.toast(t('📝 {name} 在祈福處掛了一塊繪馬', { name }));
  });

  // ---------- 房間管理 ----------
  roomMgr = new RoomManager({
    scene,
    rooms,
    start: rooms[params.get('room')] ? params.get('room') : 'forest_main',
    player,
    cameraRig,
    actions,
    input,
    hud,
    audio,
    onEnter: (room) => {
      remotes.reset([]); // 先清掉上一個房間的人，伺服器回應後再補上
      rooms.onsen[room.id === 'onsen' ? 'enter' : 'leave'](); // ♨️ 溫泉谷：進去才蓋、離開就丟掉
      if (room.id !== 'forest_main') forest.dropStone(player.character);
      cairnPanel.close();
      lakeNews.setRoom(room.id);
      kiteSky.on = ['forest_main', 'lake_dock', 'campground', 'onsen'].includes(room.id); // 🪁 看得到天空的地方才飛得起來（迷霧森林樹太密）
      setRemoteFireSeats(room.id === 'forest_main');
      setRemoteHeight(room.id === 'home' ? rooms.home.heightAt : room.id === 'campground' ? rooms.campground.heightAt : (room.heightAt ?? null)); // 坐在門口擺設上的人高度；🌊 湖畔淺灘
      setRemoteSpot(room.id === 'campground' ? rooms.campground.remoteSpot : room.id === 'home' ? rooms.home.remoteSpot : null); // 🎠 // 🪢 別人坐在樹屋鞦韆上也跟著盪
      setRemoteBoat(room.id === 'lake_dock' ? (id) => rooms.lake_dock.boats.seatOf(id) : null); // ⛵ 別人坐在船上
      if (room.id !== 'lake_dock') rooms.lake_dock.boats.clear();
      else setTimeout(() => rooms.lake_dock.resyncBoats?.(), 2500); // 🛶 進湖畔後再對一次船名單（伺服器先送的可能被丟掉）
      // 🦆 離開營火廣場：別人的小鴨收起來；自己的小鴨在河邊等（回來時從河邊跑過來）
      rooms.forest_main.river.clearDucks();
      rooms.forest_main.river.cancelAim();
      if (room.id === 'forest_main' && myDuckUntil > Date.now()) rooms.forest_main.river.setDuck(net.id, myDuckUntil, player.position);
      // 🛋️ 帳篷裡角色縮小一點，跟家具（沙發、床）的比例才對
      const cs = room.id === 'home' ? 0.78 : 1;
      player.mesh.scale.setScalar(cs);
      setCharScale(cs, remotes);
      treePanel.close();
      pomodoro.show(!!room.focusMode);
      // 🪟 專注帳篷紗窗：每 20 秒問一次營火廣場幾個人（只有人數）
      plazaOff(); // 換房間：門外的人先清掉，進專注帳篷後伺服器每 0.5 秒送營火廣場的人（plazaView）
      // 🌊 12/19 湖面的水母光點：進湖畔就拿一次；晚上帶著水母來 → 提示可以放生
      if (room.id === 'lake_dock' && net.online) {
        net.request('lakeGlowInfo', {}).then((r) => r?.ok && room.lakeGlow?.set(r.list));
        if (nightWaterOn() && Object.keys(basket).some((id) => basket[id] > 0 && materialOf(id)?.type === 'jelly')) {
          tipOnce('jfree', t('💡 晚上可以把水母放生到湖裡：背包 →「🧺 採集」最上面「🌊 放生 1 隻」，湖面會多一顆大家都看得到的光點'));
          jfGlowStart(); // 💡 12/19 亮燈引導：🎒 背包 →「🧺 採集」→「🌊 放生 1 隻」
        }
      }
      if (room.win) pomodoro.setWindow(room.win.open);
      focusFire(); // 🔥 專注帳篷：營火聲從門外來；其他地方放回營火中心
      mobile?.setRoom(room.id);
      fishingUI.showTools(room.id === 'lake_dock');
      social.setChatEnabled(!room.focusMode);
      shrinePanel.close();
      mixer.setNote(room.focusMode ? t('專注帳篷：聲音照常開著；想要安靜可以按「一鍵靜音」，或勾下面這個，以後進來自動靜音。') : null, !!room.focusMode); // 🔊 12/19 玩家建議：聲音基本開著
      for (const id of Object.keys(rooms)) document.body.classList.toggle(`room-${id}`, id === room.id);
      refreshOnline();
    },
  });
  // ---------- 🧭 12/20 迷霧迷宮（作者：週末都有、三關越來越難越美、終點大樹可以休息、寶箱松果、排行榜） ----------
  const mazeRoom = rooms.maze;
  const mazeHud = document.createElement('div');
  mazeHud.className = 'maze-hud';
  document.getElementById('ui')?.appendChild(mazeHud);
  let mazeT0 = 0;
  let mazeTimer = 0;
  const fmtMs = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const mazeTick = () => {
    if (roomMgr?.current?.id !== 'maze') return mazeStop();
    const s = mazeRoom.stage;
    mazeHud.textContent = s >= 3 ? t('🌳 迷霧的盡頭') : `🧭 ${t('第 {s}／3 關', { s: s + 1 })} ・ ${fmtMs(Date.now() - mazeT0)}${s === 2 ? ` ・ ⭐ ${mazeRoom.starsOn}/2` : ''}`;
  };
  const mazeStop = () => {
    clearInterval(mazeTimer);
    mazeTimer = 0;
    mazeHud.classList.remove('show');
  };
  function mazeEnter(room, res) {
    if (room.id !== 'maze') return mazeStop();
    if (res && !res.ok) {
      hud.toast(res.reason === 'closed' ? t('🧭 迷霧迷宮週六、週日才開，週末再來吧！') : t('進不去，等一下再試試'), 3500);
      setTimeout(() => roomMgr.switchTo('mist_forest', switchOnServer), 400);
      return;
    }
    mazeRoom.ensureWeek();
    mazeT0 = Date.now();
    net.request('mazeStart', {}).then((r) => {
      if (!r?.ok) return;
      if (r.wk && r.wk !== mazeRoom.week && mazeRoom.stage === 0) mazeRoom.ensureWeek(r.wk); // 📅 手機日期不準、剛好過半夜：照伺服器今天那張，大家才走同一張
      mazeRoom.setChest(r.chest); // 🎁 這週開過了：不發亮
      mazeRoom.setNames(r.names ?? [], r.nameN);
      // 🪑 今天走過休息點：可以從那裡繼續（不算排行榜）；🌳 今天走完了：可以直接到大樹下等朋友；或從頭開始（陪朋友走）
      if (r.cp > 0 || r.doneToday || r.makeup)
        return modal.open(
          t('🧭 要從哪裡開始？'),
          `<div class="yard-opts" style="flex-direction:column;gap:8px"><button type="button" class="mini-btn ghost" id="mz-fresh">${t('🧭 從頭走（陪朋友走、或挑戰更快的成績）')}</button>${r.makeup ? `<button type="button" class="mini-btn" id="mz-mk">${t('🎁 我之前走完了，寶箱沒打開（直接到大樹下）')}</button>` : ''}${r.cp > 0 ? `<button type="button" class="mini-btn" id="mz-resume">${t('🪑 從第 {n} 個休息點繼續（這趟不算排行榜）', { n: r.cp })}</button>` : ''}${r.doneToday ? `<button type="button" class="mini-btn" id="mz-tree">${t('🌳 直接到大樹下等朋友（不拿獎勵、不算排行榜）')}</button>` : ''}</div>`,
          (body) => {
            body.querySelector('#mz-fresh').addEventListener('click', () => modal.close());
            body.querySelector('#mz-mk')?.addEventListener('click', async () => {
              modal.close();
              const r2 = await net.request('mazeStart', { makeup: true }).catch(() => null);
              if (!r2?.mk) return;
              mazeRoom.stage = 2; // 站到大樹下 → 馬上算走完第 3 關
              player.position.set(0, 0, -124);
              player.rotationY = Math.PI;
              hud.toast(t('🎁 對不起，讓你白跑一趟！寶箱就在大樹前面'), 5000);
            });
            body.querySelector('#mz-tree')?.addEventListener('click', async () => {
              modal.close();
              const r2 = await net.request('mazeStart', { tree: true }).catch(() => null);
              if (!r2?.tree) return;
              player.position.set(0, 0, -124);
              player.rotationY = Math.PI;
              mazeRoom.stage = 3;
              hud.toast(t('🌳 來到大樹下了，在這裡等朋友吧'), 3000);
            });
            body.querySelector('#mz-resume')?.addEventListener('click', async () => {
              modal.close();
              const r2 = await net.request('mazeStart', { resume: true }).catch(() => null);
              if (!r2?.resumed) return;
              const sp = mazeRoom.restSpawn(r2.cp);
              player.position.set(sp.x, 0, sp.z);
              player.rotationY = sp.ry;
              mazeRoom.stage = r2.cp;
              mazeT0 = Date.now();
              hud.toast(t('🪑 從休息點繼續，加油！'), 3000);
            });
          },
        );
      setTimeout(() => hud.toast(r.done ? t('🧭 這週你已經走出來過了，再挑戰看看能不能更快！') : t('🧭 三關迷宮：跟著發光蘑菇走，走到最裡面有一棵明亮的大樹'), 4500), 1200);
    });
    mazeHud.classList.add('show');
    clearInterval(mazeTimer);
    mazeTimer = setInterval(mazeTick, 500);
    mazeTick();
  }
  // 🎁 12/26～27：告訴大家寶箱修好了（每台裝置一次）
  if (mazeMakeup() && mazeOpen()) setTimeout(() => tipOnce('mazeFix1226', t('🎁 迷宮的寶箱修好了！之前走完沒拿到的人，走進迷宮就可以直接去開')), 15000);
  mazeRoom.onStage = async (s) => {
    audio.sfx('bell');
    const r = await net.request('mazeStage', { s }).catch(() => null);
    if (s < 3) return hud.toast(s === 1 ? t('✨ 第 1 關過了！前面有休息的長椅，下一關要跟著螢火蟲') : t('✨ 第 2 關過了！最後一關很暗，找到 2 顆星星石，門才會打開'), 4500);
    popEmoji('🌳');
    if (!r?.ok) return hud.toast(t('🌳 走到迷霧的盡頭了！'), 4000);
    if (r.names) mazeRoom.setNames(r.names, r.nameN);
    hud.toast(r.resumed ? t('🌳 走出迷宮了！（從休息點繼續的這趟不算排行榜）') : t('🌳 走出迷宮了！花了 {time}・今天第 {rank} 名', { time: fmtMs(r.ms), rank: r.rank }), 6000);
    if (r.nth) setTimeout(() => hud.toast(t('🎉 你是今天第 {n} 位走到這裡的旅人，名字刻在大樹旁的名牌上了', { n: r.nth }), 4500), 2500);
    if (!mazeRoom.chestDone) setTimeout(() => hud.toast(t('🎁 大樹下的寶箱可以打開喔'), 4000), 5000);
  };
  // 🌳 有人走到大樹下（同一個迷宮裡的人都會收到）
  net.on('mazeArrive', ({ name } = {}) => {
    if (roomMgr?.current?.id !== 'maze' || !name) return;
    hud.toast(t('🌳 {name} 走到大樹下了！', { name }), 3500);
  });
  mazeRoom.onNote = (text) => {
    audio.sfx('tap');
    hud.toast(`📜 「${text}」`, 4500);
  };
  mazeRoom.onHint = (kind, n) =>
    hud.toast(
      kind === 'gate' ? t('⭐ 門還關著：先找到 2 顆星星石（{n}/2）。跟著地上的足跡走', { n }) : kind === 'star' ? t('👣 地上亮起一段足跡，跟著走去找星星石') : t('👣 迷路了嗎？地上亮起一段足跡，跟著走看看'),
      kind === 'gate' ? 5500 : 4000,
    );
  mazeRoom.onStar = (n, k, friend) => {
    if (!friend) net.socket?.emit('handStar', { k }); // 🤝 牽著手的朋友一起亮
    audio.sfx(n >= 2 ? 'bell' : 'tap');
    hud.toast(n >= 2 ? t('⭐ 兩顆星星石都亮了！星光門打開了') : t('⭐ 星星石亮了（{n}/2），再找一顆', { n }), 3500);
  };
  mazeRoom.onChest = async () => {
    let r = await net.request('mazeChest', {}).catch(() => null);
    // 🛟 人已經走到大樹下、伺服器卻沒收到（斷線）：補報一次再開
    if (r?.reason === 'notDone' && mazeRoom.stage >= 3 && (await net.request('mazeStage', { s: 3 }).catch(() => null))?.ok) r = await net.request('mazeChest', {}).catch(() => null);
    if (r?.ok || r?.reason === 'opened') mazeRoom.setChest(true);
    if (!r?.ok) return hud.toast(r?.reason === 'opened' ? t('🎁 這週的寶箱已經開過了，下週路線換了再來！') : r?.reason === 'notDone' ? t('🎁 要從入口走完三關，寶箱才打得開喔') : t('🎁 打不開，等一下再試試'), 3500);
    audio.sfx('bell');
    popEmoji('🎁');
    hud.toast(t('🎁 打開寶箱：🌰 {n} 顆松果！', { n: r.pc }), 4000);
    if (r.prize) {
      if (r.home) setMyHome({ ...r.home });
      setTimeout(() => hud.toast(t('🌱 還有限定小物「發光小樹苗」！放在家具背包裡'), 5000), 1800);
    }
  };
  // 🌳 12/27 大樹名牌走近看全部（作者 15:46「不能點 去看全部嗎」）
  mazeRoom.onNames = async () => {
    const r = await net.request('mazeBoard', {}).catch(() => null);
    if (!r?.ok) return;
    modal.open(
      t('🌳 今天走到這裡的旅人'),
      `<div class="dex-note">${t('今天已經有 {n} 位旅人走到大樹下・路線每天換', { n: r.first })}</div><div class="mz-names">${r.names.map((n, i) => `<div${n === player.name ? ' class="me"' : ''}><b>${i + 1}</b><span>${escapeHtml(n)}</span></div>`).join('') || `<div class="dex-note">${t('（還沒有人，你會是第一個！）')}</div>`}</div>`,
    );
  };
  mazeRoom.onBoard = async () => {
    const r = await net.request('mazeBoard', {}).catch(() => null);
    if (!r?.ok) return;
    const rows = r.rows.map((x, i) => `<div class="mz-row${x.me ? ' me' : ''}"><b>${['🥇', '🥈', '🥉'][i] ?? i + 1}</b><span>${escapeHtml(x.n)}</span><em>${fmtMs(x.ms)}</em></div>`).join('') || `<div class="dex-note">${t('今天還沒有人走出來，你可以當第一個！')}</div>`;
    modal.open(t('🏆 今天的迷宮排行榜'), `<div class="dex-note">${t('今天已經有 {n} 位旅人走到大樹下・路線每天換', { n: r.first })}</div><div class="mz-board">${rows}</div>${r.me ? `<div class="dex-note">${t('你的最好成績：第 {rank} 名・{time}', { rank: r.me.rank, time: fmtMs(r.me.ms) })}</div>` : ''}`);
  };
  // 📱 12/26 迷宮鏡頭：走進關卡拉高往下看，走到休息點、大樹下恢復（只在切換的那一下調，之後玩家自己轉都可以）
  let mazeHigh = null;
  const mazeView = () => {
    const h = roomMgr?.current?.id !== 'maze' ? null : mazeRoom.highView(player.position) ? 'high' : player.position.z > 0 ? 'plaza' : 'low';
    if (h === mazeHigh) return;
    mazeHigh = h;
    if (h != null && !cameraRig.portrait) Object.assign(cameraRig.target, { high: { pitch: 1.12, distance: 12 }, plaza: { pitch: 0.85, distance: 7 }, low: { pitch: 0.42, distance: 7 } }[h]);
  };
  // 🤝 12/26 牽手：帶路的人換地圖，後面的人一起過去
  hand = setupHandHold({
    camera, lowFx: lowPower, bubbles, net, hud, audio, player, remotes, actions, input, modal, sharePop, tipOnce,
    maze: mazeRoom,
    roomId: () => roomMgr?.current?.id,
    room: () => roomMgr.current,
    busy: () => roomMgr.busy || zoneBusy,
    carry: ({ room, zone, hid, mine }) => {
      shopPanel.close();
      stopBuild();
      if (room === 'home') {
        if (mine) return goHome();
        homeRoom.setExit('campground');
        return roomMgr.switchTo('home', () => net.switchRoom('home', { hid, x: 0, z: homeRoom.spawn.z, ry: Math.PI }), { force: inHome() });
      }
      if (room === 'campground') {
        if (roomMgr.current.id === 'campground') return switchZone(zone);
        forceZone = zone;
      }
      if (roomMgr.current.id !== room) roomMgr.switchTo(room, switchOnServer);
    },
  });
  social.onHand = () => hand.ask(); // 已經牽著也可以再牽一個
  cocoa = setupCocoa({ camera, bubbles, net, hud, audio, player, remotes, actions, isNew: () => myAge < 1, walking: () => !!autoWalk, covered: () => modal.isOpen, tipOnce, setHome: (h) => setMyHome(h) }); // ☕ 12/31 請新朋友喝熱可可
  // 🚧 12/30 要去的地方滿了：伺服器沒讓他過去，畫面也要回到原本的地方（不然別人會看到他在營火上釣魚）
  roomMgr.sendBack = (to, quiet) => {
    if (!quiet) hud.toast(fullMsg(), 4000);
    if (to === 'campground') forceZone = campZone; // 回到剛剛那一區
    setTimeout(() => roomMgr.switchTo(rooms[to] ? to : 'forest_main', switchOnServer), 450);
  };
  roomMgr.onSwitched = (room, res, from) => {
    if (from && room.id !== 'home' && res && !res.ok && res.reason === 'full') {
      roomMgr.sendBack(from === 'home' ? (room.id === 'forest_main' ? 'campground' : 'forest_main') : from);
      return false;
    }
    // 🛟 12/5（作者：平板畫面會跑回營火）：記住現在在哪裡；畫面被瀏覽器收回、自動重新整理後回到原地（不只自己的帳篷）
    try {
      sessionStorage.setItem('cozy-last-room', JSON.stringify({ id: room.id, mine: room.id === 'home' ? !!(res?.ok ? res.mine : room.mine) : undefined, hid: room.id === 'home' && res?.ok && !res.mine ? res.owner : undefined, zone: room.id === 'campground' ? res?.zone ?? null : null, at: Date.now() }));
    } catch {
      /* 無痕模式 */
    }
    // 🎄 回到營火廣場：跟伺服器拿最新的禮物盒、雪人（活動那幾天才問）
    if (room.id === 'onsen') onsen.enter();
    if (room.id === 'forest_main' && res?.areas) forest.setOnsenOpen(!!res.ons); // ♨️ 開幕後廣場的門口換樣子
    if (room.id === 'forest_main' && xevLive()) net.request('xevInfo').then((r) => r?.ok && applyXev(r));
    // 📅 今日限定：第一次走到湖邊／迷霧森林時提醒一次（一天一次）
    {
      const x = todaySpecial().off ? null : todayText();
      const kind = !x ? null : room.id === 'lake_dock' ? 'fish' : room.id === 'mist_forest' ? 'gather' : null;
      const k = `cozy-today-${kind}`;
      try {
        if (kind && localStorage.getItem(k) !== x.sp.day) {
          localStorage.setItem(k, x.sp.day);
          setTimeout(() => hud.toast(kind === 'fish' ? [x.fish, x.shiny].filter(Boolean).join('・') : x.gather), 2600);
        }
      } catch {}
    }
    // 想進別人的帳篷但沒成功（剛好關了、客滿）：回到營地
    if (room.id === 'home' && res && !res.ok) {
      hud.toast(res.reason === 'closed' ? t('🔒 這頂帳篷剛好休息中') : res.reason === 'full' ? t('帳篷裡人太多了，等一下再來') : t('進不去，等一下再試'));
      setTimeout(() => roomMgr.switchTo(homeRoom.exitTo, switchOnServer), 400);
      return;
    }
    // 🧭 迷霧迷宮：週末才開；進來開始計時
    mazeEnter(room, res);
    // 帳篷營地：拿大家的帳篷清單
    if (room.id === 'campground') refreshCamp();
    // 迷霧森林、湖邊：拿自己的採集點狀態
    if (room.gather) refreshGather();
    // 進到帳篷：換上主人的擺設
    guestPanel.set(room.id === 'home' ? (res?.home ?? myHome) : null, { mine: res ? !!res.mine : true, liked: !!res?.liked });
    if (room.id === 'home' && res?.ok && !res.mine && res.home?.tn) hud.toast(t('🏕️ 來到「{tn}」・主人 {name}', { tn: res.home.tn, name: res.home.name || t('旅人') }), 3500); // 🏷️ 12/8
    if (room.id === 'home') {
      shownHomeOwner = res?.owner ?? null;
      homeRoom.setHome(res?.home ?? myHome, res ? !!res.mine : true);
      setTimeout(() => carousel.sync(res?.home?.car), 50); // 🎠 人家已經在轉：接著轉
      audio.setSharedSong((res?.home ?? myHome)?.song ?? 1); // 📀 12/15 這頂帳篷點的歌（還沒點過＝星空搖籃曲）
      // 🚪 作者 12/2：照這間的形狀放到門口裡面一步，被家具擋住就找最近的空位（以前只改前後，雙層小屋會站到家具中間卡住）
      {
        const sp = homeRoom.freeSpawn();
        player.position.set(sp.x, 0, sp.z);
        player.rotationY = sp.ry;
      }
      buildPanel.showTools(homeRoom.mine, (res?.home ?? myHome)?.open !== false);
    } else {
      buildPanel.showTools(false);
      stopBuild();
    }
    document.body.classList.toggle('in-home', room.id === 'home');
    prevRoomId = room.id;
    if (res?.zone != null && room.id === 'campground') campZone = res.zone;
    drawCampBar();
    hud.setFireVisible(room.id !== 'forest_main');
    refreshHomeChip();
    if (res?.ok) {
      remotes.reset(res.players);
      riverDucksOf(res.players);
      riverBoardSync();
      for (const p of res.players) names.set(p.id, p.name);
      campfire.fuel = res.fuel;
      if (room.id === 'treehouse_music') audio.setSong(res.song);
      if (res.board) fishingUI.setBoard(res.board, true);
      if (res.wishes) applyWishes(res.wishes);
      if (res.notes) applyNotes(res.notes);
      if (res.cairns) applyCairns(res.cairns);
      if (res.lakeNews) lakeNews.setAll(res.lakeNews);
      if (res.tree) forest.wishTree.setAll(res.tree);
      if (res.museum) setMuseum(res.museum);
      if (res.treasures) applyTreasures(res.treasures);
      trashRoom(room.id)?.setList(res.trash ?? []);
    } else if (res && !res.ok && res.reason === 'full') {
      hud.toast(fullMsg(), 4000);
    }
    refreshOnline();
  };
  const updNews = new UpdateNews();
  // 📬 12/27 我的信箱：留言、回覆、誰來過、漂流瓶、作者回信、公告、大活動
  const inbox = setupInbox({ goEvent: (k) => goNy(k), eventDone: (id) => (id === 'nyhat27' ? !!newYear?.ny.hat : id === 'nywish27' ? !!newYear?.ny.wish : false),
    net, hud, audio, modal, updNews, replyNote,
    market,
    openSupport: (k) => openSupport(k),
    openQuest: () => openQuest(),
    questLeft: async () => {
      const v = await net.request('questInfo', {});
      return v?.ok ? (qLeft('daily', v) ?? 0) + (qLeft('holiday', v) ?? 0) : 0;
    },
  });
  updNews.payOn = () => payOn; // 💝 月票開通了才顯示月票的公告
  // 🎣 作者 11/29：12/4 凌晨 0 點新東西自動打開；那時候還在線上的人也直接跳公告（不用重新整理）
  if (!open1204()) {
    const t1204 = setInterval(() => {
      if (!open1204()) return;
      clearInterval(t1204);
      const go = () => (modal.isOpen || updNews.visible ? setTimeout(go, 5000) : updNews.unseen && updNews.showUnseen());
      setTimeout(go, Math.random() * 20000); // 大家錯開幾秒
    }, 30000);
  }
  // 📢 更新紀錄：隨時可以重看最近一次的更新說明（11/07 作者：點哪邊就能看到紀錄）
  document.getElementById('news-chip')?.addEventListener('click', () => updNews.show());
  let newcomer = false; // 🌱 伺服器說玩不到 1 天才是新朋友（進來後才知道；試玩版不看這個）
  const welcome = new WelcomeCard({
    onSound: () => audio.start(),
    onFocus: () => {
      audio.start();
      if (roomMgr?.current.id !== 'tent_focus') roomMgr.switchTo('tent_focus', switchOnServer);
    },
  });
  // ---------- 帳篷營地、拜訪別人的帳篷 ----------
  const camp = rooms.campground;
  const DEMO_TENTS = demoTents(); // 試玩版的示範帳篷（ui/tentNameReq.js）
  async function refreshCamp() {
    if (roomMgr?.current.id !== 'campground') return;
    if (!net.online) {
      const mine = myHome?.tent ? [{ hid: 'me', mine: true, shape: myHome.shape, style: myHome.style, open: myHome.open !== false, likes: 0, n: 0 }] : [];
      return camp.setTents([...mine, ...(demo ? DEMO_TENTS : [])]);
    }
    const res = await net.request('campList', { zone: campZone });
    if (res?.ok && roomMgr.current.id === 'campground') {
      camp.setZone(campZone);
      camp.setTents(res.tents);
      campInfo = { zones: res.zones ?? [], online: res.online ?? [], tents: res.tents, reserved: res.reserved ?? [] };
      drawCampBar();
    }
  }
  // ---------- 🏕️ 分區、搬家、🛒 小舖按鈕（11/07） ----------
  let campZone = 0; // 正在看帳篷營地的哪一區（0＝A 區）
  campZoneRef = () => campZone;
  let prevRoomId = null;
  let forceZone = null; // 從「去哪裡」直接選某一區
  let campInfo = { zones: [], tents: [] };
  const plotName = (p) => (p ? t('{z} 區 {n} 號', { z: zoneName(p.z), n: p.n }) : '');
  document.getElementById('ui').insertAdjacentHTML(
    'beforeend',
    `<div class="camp-bar" id="camp-bar"><button type="button" class="camp-btn" id="zone-btn"></button><button type="button" class="camp-btn" id="cbar-shop">🛒<span class="cb-long"> ${t('小舖')}</span></button></div>`,
  );
  const campBar = document.getElementById('camp-bar');
  const zoneBtn = document.getElementById('zone-btn');
  // 🛒 12/31 作者：小舖不算任務了 → 新手任務做完，右邊出現一顆亮亮的「🛒 小舖」，不跳視窗；打開過一次就收起來
  function drawCampBar() {
    const id = roomMgr?.current.id;
    campBar.classList.toggle('show', id === 'campground' || id === 'home' || shopTip.on);
    document.getElementById('cbar-shop').classList.toggle('tip-glow', shopTip.on);
    zoneBtn.hidden = id !== 'campground';
    // 手機：縮成小圓按鈕（只有圖示＋區名），比較不擋畫面
    zoneBtn.innerHTML = `🏕️<span class="cb-long"> ${t('{z} 區', { z: zoneName(campZone) })} ▾</span><b class="cb-short">${zoneName(campZone)}</b>`;
  }
  document.getElementById('cbar-shop').addEventListener('click', () => shopPanel.open());
  shopTip.draw = drawCampBar;
  drawCampBar();
  /** 換到另一區（同一個帳篷營地，換一群鄰居）；how：'next'／'prev' 從拱門走過來、其他＝從營地大門進來 */
  let zoneBusy = false;
  async function switchZone(z, how) {
    if (z === campZone || z < 0 || zoneBusy) return;
    if (!net.online) return hud.toast(t('連上伺服器才能換區'));
    campCar.carry(z, how); // 🚙 車上的朋友一起過去
    // 🚲 12/22 騎車載人換區：後座的人一起過去
    if (actions.state === 'ride')
      for (const o of remotes.players.values())
        if (o.state === 'pillion' && (o.pillionOf ? o.pillionOf === net.id : Math.hypot(o.pos.x - player.position.x, o.pos.z - player.position.z) < 1.2)) net.socket?.emit('pillionCarry', { to: o.id, zone: z, how });
    zoneBusy = true;
    campZone = z;
    camp.setZone(z);
    camp.setTents(Array(24).fill(null));
    const sp = camp.zoneSpawn(how);
    player.position.set(sp.x, 0, sp.z);
    player.rotationY = sp.ry;
    const res = await net.switchRoom('campground', { x: sp.x, z: sp.z, ry: sp.ry, zone: z });
    roomMgr.onSwitched?.(roomMgr.current, res);
    hud.toast(t('來到帳篷營地・{z} 區', { z: zoneName(z) }));
    setTimeout(() => (zoneBusy = false), 1200);
  }
  hud.zoneInfo = () => ({ zones: campInfo.zones ?? [], mine: myHome?.plot ?? null, cur: roomMgr?.current.id === 'campground' ? campZone : -1 });
  zoneBtn.addEventListener('click', async () => {
    // 打開前先問一次最新人數（每區現在幾個人）
    if (net.online) {
      const res = await net.request('campList', { zone: campZone });
      if (res?.ok) Object.assign(campInfo, { zones: res.zones ?? campInfo.zones, online: res.online ?? [] });
    }
    const zs = campInfo.zones ?? [];
    const on = campInfo.online ?? [];
    const mine = myHome?.plot;
    const count = Math.max(zs.length + 1, (mine?.z ?? 0) + 1, campZone + 1);
    // 11/07：區會越來越多（A～Z 之後還有 A2⋯），改成一格一格的小方塊，一眼看完、不會太長
    const chips = Array.from({ length: count }, (_, z) => {
      const cls = [z === campZone ? 'here' : '', mine?.z === z ? 'mine' : ''].filter(Boolean).join(' ');
      return `<button type="button" class="zone-chip ${cls}" data-zone="${z}" ${z === campZone ? 'disabled' : ''}><b>${mine?.z === z ? '⭐' : ''}${zoneName(z)}</b><small>${t('🏠 {n}/24', { n: zs[z] ?? 0 })}</small><i class="zc-on${on[z] ? '' : ' zero'}">${t('{n} 人', { n: on[z] ?? 0 })}</i></button>`;
    });
    modal.open(
      t('🏕️ 帳篷營地・換區'),
      `<div class="dex-note">${mine ? t('⭐ 我家：{p}', { p: plotName(mine) }) : t('還沒有帳篷，到營火旁的小舖買一頂就有自己的營位')}</div>
      ${mine && mine.z !== campZone ? `<button type="button" class="help-manual-btn" data-zone="${mine.z}">${t('🏠 回我家那一區（{z} 區）', { z: zoneName(mine.z) })}</button>` : ''}
      <div class="zone-grid">${chips.join('')}</div>
      <div class="dex-note">${t('點一區就過去；也可以走過營地中間的木頭拱門，到隔壁區')}</div>
      ${myHome?.tent ? `<button type="button" class="mini-btn" id="go-move">${t('🚚 搬家（挑一個空營位）')}</button>` : ''}`,
      (body) => {
        for (const b of body.querySelectorAll('[data-zone]')) b.addEventListener('click', () => (modal.close(), switchZone(Number(b.dataset.zone))));
        body.querySelector('#go-move')?.addEventListener('click', () => (modal.close(), openMoveMap(campZone)));
      },
    );
  });
  /** 🗺️ 搬家小地圖的圖（SVG）：草地、小樹、環形小路、入口小徑、營火小爐；帳篷照真正的位置畫 */
  const TENT_TINT = ['#e7a05a', '#7fb3d5', '#e58f8f', '#9fd3a8', '#c7a6e0', '#f0d27a'];
  function moveMapSvg(tents, mineN, reserved, view = false) {
    const L = CAMP_LAYOUT;
    const ox = -37, oz = -36.5, W = 74, H = 70;
    const P = (p) => `${(p.x - ox).toFixed(1)} ${(p.z - oz).toFixed(1)}`;
    const line = (pts, close) => 'M' + pts.filter((_, i) => i % 3 === 0).map(P).join(' L') + (close ? ' Z' : '');
    if (!moveMapSvg.trees) {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const path = [...L.loop, ...L.entry];
      let out = '';
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = rnd() * H;
        const wx = x + ox, wz = y + oz;
        if (L.plots.some((p) => Math.hypot(p.x - wx, p.z - wz) < 5) || path.some((p) => Math.hypot(p.x - wx, p.z - wz) < 3.2) || Math.hypot(wx, wz + 3) < 8) continue;
        out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="1.6" fill="#4f8a4a"/><circle r="1" cx="-.4" cy="-.4" fill="#67a85c"/></g>`;
      }
      moveMapSvg.trees = out;
      moveMapSvg.roads = `<path d="${line(L.loop, true)}" class="mv-road"/><path d="${line(L.entry)}" class="mv-road"/><path d="${line(L.loop, true)}" class="mv-road-in"/><path d="${line(L.entry)}" class="mv-road-in"/>`;
    }
    const cx = (0 - ox).toFixed(1), cz = (-3 - oz).toFixed(1);
    const plots = L.plots
      .map((p, i) => {
        const n = i + 1;
        const tn = tents[i];
        const at = `transform="translate(${P(p)})"`;
        if (n === mineN)
          return `<g class="mvp mine${view ? ' go' : ''}" data-n="${n}" ${at}><circle r="3.6" class="mv-halo"/><path d="M-2.6 1.6 L0 -2.6 L2.6 1.6 Z" fill="#ffb347" stroke="#7a3e10" stroke-width=".35"/><path d="M-.6 1.6 L0 .2 L.6 1.6Z" fill="#7a3e10"/><text y="-3.4" class="mv-star">⭐</text><text y="4.4" class="mv-nm mv-me">${t('我家')}</text></g>`;
        if (tn || reserved.includes(n)) {
          const nm = tn?.name ? escapeHtml(tn.name.slice(0, 6)) : '';
          const c = TENT_TINT[[...(tn?.name ?? '')].reduce((a, ch) => a + ch.charCodeAt(0), n) % TENT_TINT.length];
          const onl = view && tn?.on; // 🗺️ 營地地圖：主人在線上的亮一點
          return `<g class="mvp taken${view && tn ? ' go' : ''}${onl ? ' onl' : ''}" data-n="${n}" ${at}>${view && tn ? '<circle r="4" fill="transparent"/>' : ''}${onl ? '<circle r="3.4" class="mv-onl"/>' : ''}<path d="M-2.2 1.4 L0 -2.2 L2.2 1.4 Z" fill="${c}" stroke="#5a3a22" stroke-width=".3"/><path d="M-.5 1.4 L0 .2 L.5 1.4Z" fill="#5a3a22"/>${nm ? `<text y="3.9" class="mv-nm">${nm}</text>` : ''}</g>`;
        }
        if (view) return `<g class="mvp empty" ${at}><circle r="1.4" class="mv-ring2"/><text y="0.6" class="mv-num">${n}</text></g>`;
        return `<g class="mvp free" data-n="${n}" ${at}><circle r="4" fill="transparent"/><circle r="2.7" class="mv-ring2"/><text y="1" class="mv-num">${n}</text><text y="4.6" class="mv-nm mv-free">${t('空位')}</text></g>`;
      })
      .join('');
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 5}" class="mv-svg"><rect x="-1" y="-1" width="${W + 2}" height="${H + 5}" rx="4" fill="#bfe3a4"/>${moveMapSvg.trees}<ellipse cx="${cx}" cy="${cz}" rx="6.6" ry="6" fill="#d8efb8"/>${moveMapSvg.roads}<g transform="translate(${cx} ${cz})"><circle r="1.9" fill="#8a6a4a"/><text y="1.2" class="mv-fire">🔥</text><text y="4.4" class="mv-lm">${t('營火小爐')}</text></g><text x="${(-ox).toFixed(1)}" y="${H + 0.6}" class="mv-lm">${t('🚪 入口（回營火）')}</text>${plots}</svg>`;
  }
  /** 🚚 搬家小地圖：每一區 24 格，空的可以點 */
  async function openMoveMap(z) {
    const [list, price] = await Promise.all([net.request('campList', { zone: z }), net.request('movePrice')]);
    if (!list?.ok) return hud.toast(t('連上伺服器才能搬家'));
    const cost = price?.cost ?? 100;
    const mine = myHome?.plot;
    const maxZ = Math.max((list.zones ?? []).length + 1, z + 1);
    const tabs = Array.from({ length: maxZ }, (_, k) => `<button type="button" class="mini-btn${k === z ? ' on' : ''}" data-mz="${k}">${zoneName(k)}</button>`).join('');
    // 🗺️ 11/09 作者：24 個格子看不出位置 → 照營地真正的樣子畫成可愛小地圖（營火小爐、彎彎小路、入口、每頂帳篷的位置）
    const svg = moveMapSvg(list.tents, mine && mine.z === z ? mine.n : 0, list.reserved ?? []);
    modal.open(
      t('🚚 搬家'),
      `<div class="dex-note">${cost ? t('這次搬家要 {c} 顆松果（第一次免費）', { c: cost }) : t('這次搬家免費')}・${t('帳篷、家具、菜園、門口擺設會整組搬過去')}</div>
       <div class="mv-tabs">${tabs}</div><div class="mv-map">${svg}</div>
       <div class="mv-legend"><span>⭐ ${t('我家')}</span><span>⛺ ${t('有人住')}</span><span><i class="mv-ring"></i> ${t('空位，點了就能搬')}</span></div>
       <div class="mv-pick" id="mv-pick" hidden></div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-mz]')) b.addEventListener('click', () => (modal.close(), openMoveMap(Number(b.dataset.mz))));
        const pick = body.querySelector('#mv-pick');
        for (const g of body.querySelectorAll('.mvp.free'))
          g.addEventListener('click', () => {
            for (const o of body.querySelectorAll('.mvp.sel')) o.classList.remove('sel');
            g.classList.add('sel');
            const n = Number(g.dataset.n);
            const me = CAMP_LAYOUT.plots[n - 1];
            const near = list.tents
              .map((tn, i) => ({ tn, d: Math.hypot(CAMP_LAYOUT.plots[i].x - me.x, CAMP_LAYOUT.plots[i].z - me.z) }))
              .filter((x) => x.tn?.name)
              .sort((a, b) => a.d - b.d)
              .slice(0, 2)
              .map((x) => escapeHtml(x.tn.name));
            pick.hidden = false;
            pick.innerHTML = `<b>📍 ${t('{z} 區 {n} 號', { z: zoneName(z), n })}${near.length ? `・${t('鄰居：{names}', { names: near.join('、') })}` : ''}</b><button type="button" class="mini-btn" id="mv-go">${t('搬到這裡')}</button>`;
            pick.querySelector('#mv-go').addEventListener('click', () => (modal.close(), askMove({ z, n }, cost)));
            audio.sfx?.('click');
          });
      },
    );
  }
  /**
   * 🗺️ 營地地圖（作者 11/13：營地入口的地圖看板、「🧭 去哪裡」都能打開）
   *   看每一區有誰住、誰在線上；點某頂帳篷 → 問「要傳送到 〇〇 的家門口嗎？」→ 確定才傳
   */
  async function openCampMap(z = roomMgr.current.id === 'campground' ? campZone : myHome?.plot?.z ?? 0) {
    if (!net.online) return hud.toast(t('連上伺服器才能看營地地圖'));
    const list = await net.request('campList', { zone: z });
    if (!list?.ok) return hud.toast(t('連上伺服器才能看營地地圖'));
    const mine = myHome?.plot;
    const maxZ = Math.max((list.zones ?? []).length, mine ? mine.z + 1 : 1, z + 1);
    const cnt = (k) => list.online?.[k] ?? 0; // 那一區現在幾個人
    const tabs = Array.from({ length: maxZ }, (_, k) => `<button type="button" class="mini-btn${k === z ? ' on' : ''}" data-mz="${k}">${zoneName(k)}${mine?.z === k ? ' ⭐' : ''}${cnt(k) ? `<small> 👣${cnt(k)}</small>` : ''}</button>`).join('');
    const tents = list.tents;
    const svg = moveMapSvg(tents, mine && mine.z === z ? mine.n : 0, list.reserved ?? [], true);
    const here = roomMgr.current.id === 'campground' && campZone === z;
    modal.open(
      t('🗺️ 營地地圖・{z} 區', { z: zoneName(z) }),
      `<div class="mv-tabs">${tabs}</div><div class="mv-map">${svg}</div>
       <div class="mv-legend"><span>⭐ ${t('我家')}</span><span>⛺ ${t('有人住')}</span><span><i class="mv-onl-dot"></i> ${t('主人在線上')}</span></div>
       <div class="dex-note">${t('點一頂帳篷，可以直接傳送到他的家門口')}${here ? '' : `・<button type="button" class="mini-btn" id="mv-zone">${t('🏕️ 走去 {z} 區入口', { z: zoneName(z) })}</button>`}</div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-mz]')) b.addEventListener('click', () => (modal.close(), openCampMap(Number(b.dataset.mz))));
        body.querySelector('#mv-zone')?.addEventListener('click', () => (modal.close(), hud.onGo(`camp:${z}`)));
        for (const g of body.querySelectorAll('.mvp.go'))
          g.addEventListener('click', () => {
            const n = Number(g.dataset.n);
            const tn = tents[n - 1];
            const isMine = mine && mine.z === z && mine.n === n;
            audio.sfx?.('click');
            askTeleport(z, n, isMine ? t('我家') : tn?.name ?? t('{z} 區 {n} 號', { z: zoneName(z), n }), isMine);
          });
      },
    );
  }
  function askTeleport(z, n, name, isMine) {
    modal.open(
      t('🗺️ 傳送'),
      `<div class="mv-ask">${isMine ? t('要傳送到 <b>我家</b> 門口嗎？') : t('要傳送到 <b>{name}</b> 的家門口嗎？', { name: escapeHtml(name) })}<small>${t('{z} 區 {n} 號', { z: zoneName(z), n })}</small></div><div class="yard-opts"><button type="button" class="mini-btn" id="tp-ok">${t('確定傳送')}</button><button type="button" class="mini-btn" id="tp-no">${t('取消')}</button></div>`,
      (body) => {
        body.querySelector('#tp-no').addEventListener('click', () => (modal.close(), openCampMap(z)));
        body.querySelector('#tp-ok').addEventListener('click', () => (modal.close(), teleportToPlot(z, n)));
      },
    );
  }
  /** 傳送到某一區某一號的家門口（站在門口前面、面向帳篷） */
  let pendingPlace = null;
  async function teleportToPlot(z, n) {
    const p = CAMP_LAYOUT.plots[n - 1];
    if (!p) return;
    const f = { x: Math.sin(p.ry), z: Math.cos(p.ry) };
    const spot = { x: p.x + f.x * 4.2, z: p.z + f.z * 4.2, ry: p.ry + Math.PI };
    const place = () => {
      player.position.set(spot.x, 0, spot.z);
      player.rotationY = spot.ry;
      cameraRig.target.yaw = cameraRig.yaw = spot.ry + Math.PI;
    };
    if (roomMgr.current.id === 'campground') {
      // 已經在營地：換區（或同一區）都用 switchRoom 告訴伺服器新位置（不然會被當成瞬移拉回來）
      if (!net.online) return;
      if (z !== campZone) camp.setTents(Array(24).fill(null));
      campZone = z;
      camp.setZone(z);
      place();
      const res = await net.switchRoom('campground', { x: spot.x, z: spot.z, ry: spot.ry, zone: z });
      roomMgr.onSwitched?.(roomMgr.current, res);
    } else {
      shopPanel.close();
      stopBuild();
      forceZone = z;
      pendingPlace = { place, spot };
      roomMgr.switchTo('campground', (id) => {
        place();
        return switchOnServer(id);
      });
    }
    audio.sfx?.('bell');
    hud.toast(t('🗺️ 來到 {z} 區 {n} 號門口', { z: zoneName(z), n }));
  }
  function askMove(plot, cost) {
    modal.open(
      t('🚚 搬到 {p}？', { p: plotName(plot) }),
      `<div class="dex-note">${cost ? t('要花 {c} 顆松果', { c: cost }) : t('這次免費')}</div><div class="yard-opts"><button type="button" class="mini-btn" id="mv-ok">${t('確定搬家')}</button><button type="button" class="mini-btn" id="mv-no">${t('再想想')}</button></div>`,
      (body) => {
        body.querySelector('#mv-no').addEventListener('click', () => modal.close());
        body.querySelector('#mv-ok').addEventListener('click', async () => {
          modal.close();
          const res = await net.request('movePlot', plot);
          if (!res?.ok) return hud.toast(res?.reason === 'taken' ? t('這個營位剛好被別人搬進去了，換一個吧') : res?.reason === 'poor' ? t('松果不夠，搬家要 {c} 顆', { c: res.cost }) : t('沒搬成，再試一次吧'));
          if (res.home) setMyHome({ ...res.home });
          audio.sfx('bell');
          hud.toast(t('🚚 搬好了！你的帳篷在 {p}', { p: plotName(res.plot) }), 5000);
          if (roomMgr.current.id === 'campground') {
            if (res.plot.z !== campZone) switchZone(res.plot.z);
            else refreshCamp();
          }
        });
      },
    );
  }
  setInterval(refreshCamp, 20000);
  actions.onCampMap = () => openCampMap(campZone); // 🗺️ 營地入口的地圖看板
  actions.onVisit = async (plot) => {
    const tent = plot.tent;
    if (!tent) {
      // 🚚 空營位：有帳篷的人可以直接搬來這裡（A 區 1 號保留，不能選）
      if (!myHome?.tent) return shopHint();
      if ((campInfo.reserved ?? []).includes(plot.i + 1)) return hud.toast(t('這個營位已經有人預約了，換一個吧'));
      const price = await net.request('movePrice');
      return askMove({ z: campZone, n: plot.i + 1 }, price?.cost ?? 100);
    }
    camp.setReturnFrom(plot);
    if (tent.mine) return goHome();
    if (tent.demo) return hud.toast(t('這是試玩版的示範帳篷，正式網站上就能進別人的帳篷逛逛'));
    if (!tent.open) return hud.toast(t('🔒 這頂帳篷休息中'));
    homeRoom.setExit('campground');
    roomMgr.switchTo('home', () => net.switchRoom('home', { hid: tent.hid, x: 0, z: homeRoom.spawn.z, ry: Math.PI }));
  };
  const shopHint = () => hud.toast(t('到營火旁的「🏪 營地小舖」買一頂帳篷，就會出現在營地裡 ⛺'), 4000);
  /** 離開帳篷：回到進來的地方（營地或營火旁） */
  const leaveHome = () => {
    if (!inHome()) return;
    stopBuild();
    roomMgr.switchTo(homeRoom.exitTo, switchOnServer);
  };
  const guestPanel = new GuestPanel({
    onLeave: () => leaveHome(),
    onHome: () => goHome(),
    onLike: async () => {
      const res = await net.request('homeLike');
      if (res?.ok) {
        audio.sfx('bell');
        if (res.liked) hud.toast(t('❤️ 幫這頂帳篷按了讚'));
        return res;
      }
      return null;
    },
    onNote: async (text) => {
      const res = await net.request('homeNote', { text });
      if (res?.ok) {
        audio.sfx('tap');
        return null;
      }
      if (!res) return t('還沒連上伺服器，等一下再試');
      return res.reason === 'tooFast' ? t('慢慢來，15 秒後再留言 🙂') : res.reason === 'muted' ? t('🔇 你暫時不能說話') : t('沒留成，再試一次吧');
    },
    onReply: (at, text) => replyNote(at, text),
    onDelNote: async (at) => {
      const res = await net.request('homeNoteDel', { at });
      if (res?.ok) hud.toast(t('🗑️ 刪掉了'));
      return !!res?.ok;
    },
  });

  const switchOnServer = (id) => {
    // 🏕️ 從別的地方走進帳篷營地：到自己帳篷那一區；從帳篷裡出來：回到剛剛那一區
    if (id === 'campground' && forceZone != null) campZone = forceZone;
    else if (id === 'campground' && prevRoomId !== 'home') campZone = myHome?.plot?.z ?? 0;
    forceZone = null;
    if (id === 'campground') camp.setZone(campZone);
    return net.switchRoom(id, { x: player.position.x, z: player.position.z, ry: player.rotationY, ...(id === 'campground' ? { zone: campZone } : {}) });
  };

  // ---------- Resize ----------
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    if (document.body.classList.contains('building')) camera.setViewOffset(w, h, w > h && h <= 500 ? -34 : 0, Math.round(h * (w <= h ? 0.1 : h <= 500 ? 0.17 : 0.12)), w, h); // 🛠️ 布置：面板在下面 → 畫面往上挪（手機橫放分頁在左邊，再往右一點）
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    campfire.setPixelScale(h * renderer.getPixelRatio(), camera.fov);
  }
  window.addEventListener('resize', onResize);
  onResize();

  /** 要送給伺服器的狀態 */
  let dozing = false; // 😴 掛機打瞌睡中（坐著、釣魚、看星星這些不能裹毯子的時候）
  /** 🐙🦑 12/21 船上拔河、夜釣：別人看到一樣的動作 */
  const octoNetPose = () => {
    const p = rooms.lake_dock.octoPose;
    return p === 'showOff' ? 'octoShow' : p || 'octo';
  };
  /** 🎠 坐在旋轉木馬上：送「停著時那匹馬的位置」，別人那邊自己算轉到哪 */
  const rideState = () => {
    const q = roomMgr?.current === rooms.home ? rooms.home.rideSeat?.() : null;
    return q ? { x: q.x, z: q.z, rotationY: q.a } : null;
  };
  function netState(actionState) {
    return {
      ...player.getNetworkState(),
      ...(rideState() ?? {}), // 🎠
      actionState: actionState ?? ((actions.state === 'fish' && fishing.netAction) || (actions.state === 'octo' && octoNetPose()) || player.actionState), // 拉竿、舉魚、🐙 12/21 拔河夜釣
      doneness: actions.state === 'roast' ? actions.doneness : actions.state === 'eat' ? actions.eatDone : actions.state === 'sofa' && actions.seat?.treeSwing ? (actions.seat.treeSwing.userData.level || 1) / 2 : 0, // 🪢 樹屋鞦韆：盪的段數（別人看到一樣的力道） // 吃棉花糖：讓別人看到烤得怎樣的反應
      // 舉起來的魚（魚種＋公分）：釣魚中舉著、或舉著到處走；不然就是頭上頂著石頭
      extra: (actions.state === 'octo' && rooms.lake_dock.octoPose === 'showOff' ? rooms.lake_dock.octoShowI ?? 0 : 0) || fishing.netExtra || (trophy ? packFish(trophy.index, trophy.size, trophy.shiny) : 0) || (forest.carrying ? STONE_FLAG : 0),
      zz: dozing, // 😴 坐著、釣魚、看星星時掛機打瞌睡
    };
  }

  // ---------- 營地小舖、我的帳篷、布置 ----------
  /** 我的帳篷資料 { tent, inv, items, open }（連上伺服器後才有） */
  let myHome = null;
  /** 試玩版（VITE_DEMO=1 建置，沒有伺服器）：小舖和帳篷在瀏覽器裡模擬 */
  const demo = import.meta.env.VITE_DEMO === '1' ? createDemoHome() : null;
  const homeReq = (ev, data) => (!net.online && demo ? Promise.resolve(demo.request(ev, data)) : net.request(ev, data));
  const homeRoom = rooms.home;
  const inHome = () => roomMgr?.current.id === 'home';
  // 🏠 作者 11/28：在別人的帳篷裡也要能「回家」（只有在自己帳篷裡才藏起來）
  const inMyHome = () => inHome() && homeRoom.mine;
  const refreshHomeChip = () => {
    hud.setHomeVisible(!!myHome?.tent && (net.online || !!demo) && !inMyHome());
    hud.setGoState({ room: inMyHome() ? 'home' : inHome() ? 'visit' : roomMgr?.current?.id ?? 'forest_main', onsen: onsenOn(), home: !!myHome?.tent && (net.online || !!demo) });
    if (guestPanel?.homeBtn) guestPanel.homeBtn.hidden = !(myHome?.tent && inHome() && !homeRoom.mine);
  };
  const setMyHome = (h) => {
    myHome = h;
    setTimeout(() => ritual?.checkHome(!!h?.tent, inHome() && homeRoom.mine), 1500); // 🌱 第 7 步：買了帳篷就帶他回家
    refreshAcctChip();
    shopPanel.refresh();
    refreshHomeChip();
    if (inHome() && homeRoom.mine) {
      homeRoom.setHome(h, true, true);
      if (buildPanel.active) cameraRig.target.distance = buildDistance();
      // 換了造型，門口位置可能變了：站太靠門就往裡面挪，免得被送回營火
      if (player.position.z > homeRoom.doorZ - 0.95) player.position.z = homeRoom.doorZ - 1.15;
      buildPanel.render();
      if (!buildPanel.active) buildPanel.showTools(true, h.open);
    }
  };
  const goHome = () => {
    if (!myHome?.tent) return hud.toast(t('還沒有帳篷，先到「🏪 營地小舖」買一頂吧 ⛺'));
    shopPanel.close();
    // 從哪裡回家都一樣：出門時站在帳篷營地裡自己帳篷的門口
    campZone = myHome.plot?.z ?? 0; // 出門回到自己那一區
    camp.setReturnToMine(myHome.shape, myHome.plot);
    homeRoom.setExit('campground');
    // 在別人的帳篷裡：同一種房間也要重進一次（換成自己的家）
    roomMgr.switchTo('home', () => net.switchRoom('home', { x: 0, z: homeRoom.spawn.z, ry: Math.PI }), { force: inHome() && !homeRoom.mine });
  };
  hud.onHome = goHome;
  /** 🧭 去哪裡：一鍵到各個地點 */
  // 🌰 點上面的松果數字：打開「怎麼拿松果」（11/07：小朋友最常問；大字、一行一件事、每行可以帶我去）
  hud.el.pcChip.classList.add('tappable');
  const openPineHelp = () => {
    // 🌰 作者 12/3「松果的取得、上限、每日要寫清楚」：每一種拿法都寫「每次多少」「每天上限」（數字直接從規則檔拿，改了會跟著變）
    const E = PASS_TIERS.ember ?? PASS;
    const S = PASS_TIERS.star ?? PASS;
    const passCap = (k) => (payOn ? t('（🔥小營火 {a}、✨星空 {b}）', { a: E[k], b: S[k] }) : '');
    const rows = [
      // [圖示, 怎麼拿, 每次, 每天上限, 帶我去]
      ['🌅', t('每天第一次上線'), t('3～8 顆，第 7 天 30 顆＋小家具'), t('每天 1 次'), null],
      ['✅', t('每日任務（📒 任務本）'), t('每題 5 顆'), t('3 題，最多 15 顆'), 'quest'],
      ['🎣', t('釣魚'), t('★1～★5：1、2、3、6、15 顆，傳說魚 30 顆（垃圾 0 顆、不算條數）'), t('★2、★3 前 {n} 條照星等算{p}，之後每條 1 顆；其他星等一直照星等算', { n: FREE.fish, m: FREE.fish + 1, p: passCap('fish') }), 'lake_dock'],
      ['🔥', t('待在營地（坐營火旁、掛著也算）'), t('每 5 分鐘 2 顆'), t('{n} 顆{p}', { n: FREE.sit, p: passCap('sit') }), 'forest_main'],
      ['♻️', t('撿垃圾拿去回收'), t('每件 1 顆（第一次撿到新的垃圾另外送 1～4 顆）'), t('{n} 顆', { n: 20 }), 'campground'],
      ...(merOpen || open1204() ? [['🐻', t('賣東西給熊老闆'), t('魚 2～5、蔬菜 2～5、採集物 2～4、雞蛋 2、料理 6、營火寶藏 10 顆（每天收的不一樣）'), t('{n} 顆', { n: 30 }), null]] : []),
      ...(open1204() ? [['🧧', t('搶別人撒的松果'), t('看手速'), t('沒有上限'), null]] : []),
      ['🎲', t('營火旁玩桌遊'), t('贏了就有'), t('{n} 顆', { n: 20 }), 'forest_main'],
      ['🪨', t('小活動：疊石接力、添柴時光'), t('每做一次 1 顆'), t('每場 {n} 顆', { n: 10 }), null],
    ];
    const more = [
      ['📖', t('第一次釣到新的魚（圖鑑）：★1～★5 2～20 顆，傳說魚 50 顆（每種一次）')],
      ['🍲', t('第一次煮出新料理、收成新蔬菜、採到新東西')],
      ['📒', t('每日造型已經有了：改送 5 顆；每週造型已經有了：改送 20 顆')],
      ['👫', t('邀請新朋友來玩（每位 10 顆，兩邊都有）')],
      ...(payOn ? [['🎫', t('有月票：每天第一次進來多 {a} 顆（🔥小營火）／{b} 顆（✨星空）', { a: E.daily, b: S.daily })]] : []),
    ];
    modal.open(
      t('🌰 怎麼拿松果？'),
      `<div class="pine-help">
        <div class="ph-today" id="ph-today" hidden></div>
        ${rows.map(([ic, txt, n, cap, go]) => `<div class="ph-row ph-cap"><span class="ph-ic">${ic}</span><div class="ph-txt"><b>${txt}</b><small><i>${t('每次')}</i>${n}</small><small class="ph-lim"><i>${t('每天上限')}</i>${cap}</small></div>${go ? `<button type="button" class="mini-btn" data-pgo="${go}">👉</button>` : ''}</div>`).join('')}
        <div class="ph-star">${t('⭐ 早上、晚上 9:30 營火時間（各 30 分鐘）：任務、釣魚、待在營地的松果變兩倍！')}</div>
        <div class="ph-note">${t('每天的上限在台北時間凌晨 0 點重新算。')}</div>
        <details class="ph-more" open><summary>${t('看更多方法')}</summary>${more.map(([ic, txt]) => `<div class="ph-row small"><span class="ph-ic">${ic}</span>${txt}</div>`).join('')}</details>
      </div>`,
      (body) => {
        // 📊 作者 12/4 建議：今天的進度條（每一種拿了多少／上限、釣魚照價還剩幾條、待著下一次幾分鐘、多久沒拿到）
        if (net.online)
          net.request('pineToday', {}).then((r) => {
            const box = body.querySelector('#ph-today');
            if (!r?.ok || !box?.isConnected) return;
            const bar = (ic, name, n, cap, note = '') => {
              const k = Math.max(0, Math.min(1, n / cap));
              return `<div class="pt-row${k >= 1 ? ' full' : ''}"><span class="pt-ic">${ic}</span><div class="pt-main"><div class="pt-top"><b>${name}</b><em>${k >= 1 ? t('✅ 今天拿滿了') : `${n} / ${cap}`}</em></div><div class="pt-bar"><i style="width:${Math.round(k * 100)}%"></i></div>${note ? `<small>${note}</small>` : ''}</div></div>`;
            };
            const fishLeft = Math.max(0, r.fish.full - r.fish.n);
            box.innerHTML = `<div class="pt-title">${t('📊 今天的進度')}</div>
              ${bar('✅', t('每日任務'), r.quest.n, r.quest.of)}
              ${bar('🎣', t('釣魚 ★2、★3 照價'), Math.min(r.fish.n, r.fish.full), r.fish.full, fishLeft ? t('★2、★3 還有 {n} 條照價算，之後每條 1 顆（其他星等一直照算）', { n: fishLeft }) : t('★2、★3 之後每條 1 顆（其他星等照算）'))}
              ${bar('🔥', t('待在營地'), r.sit.n, r.sit.cap, r.sit.n < r.sit.cap && r.sit.next != null ? t('再 {m} 分鐘 +2', { m: Math.max(1, r.sit.next) }) : '')}
              ${bar('♻️', t('回收'), r.rc.n, r.rc.cap)}
              ${r.mer ? bar('🐻', t('熊老闆'), r.mer.n, r.mer.cap) : ''}
              ${r.rp ? bar('🧧', t('搶松果'), r.rp.n, r.rp.cap) : ''}
              ${bar('🎲', t('桌遊'), r.bg.n, r.bg.cap)}
              <div class="pt-idle">${r.idleMin >= 1 ? t('⏳ 已經 {m} 分鐘沒拿到松果', { m: r.idleMin }) : t('🌰 剛剛才拿到松果')}</div>`;
            box.hidden = false;
          });
        for (const b of body.querySelectorAll('[data-pgo]'))
          b.addEventListener('click', () => {
            modal.close();
            if (b.dataset.pgo === 'quest') return document.getElementById('quest-chip')?.click();
            b.dataset.pgo === roomMgr.current.id ? hud.toast(t('你已經在這裡了 👍')) : hud.onGo(b.dataset.pgo);
          });
      },
    );
  };
  hud.el.pcChip.addEventListener('click', openPineHelp);
  // 💡 12/5 施工區 13：這次更新後第一次進來 → 「🌰 松果」膠囊亮暖金色呼吸光＋下面一個小氣泡；點了或 6 秒後淡出，之後不再出現
  {
    const KEY = 'cozy-pc-hint-1205';
    let seen = false;
    try {
      seen = !!localStorage.getItem(KEY);
    } catch {
      seen = true; // 無痕模式：不打擾
    }
    if (!seen && !ritual?.kidMode) { // 🌱 12/31 新手任務中不跳，下次進來再說
      const bubble = document.createElement('div');
      bubble.className = 'pc-hint-bubble';
      bubble.textContent = t('💡 點這裡可查看今日松果收集進度！');
      bubble.hidden = true;
      document.getElementById('ui').appendChild(bubble);
      let timer = 0;
      let posT = 0;
      const done = () => {
        if (!bubble.isConnected) return;
        clearTimeout(timer);
        clearInterval(posT);
        hud.el.pcChip.classList.remove('pc-glow');
        bubble.classList.add('out');
        setTimeout(() => bubble.remove(), 600);
        try {
          localStorage.setItem(KEY, '1');
        } catch {
          /* 無痕模式 */
        }
      };
      const place = () => {
        const r = hud.el.pcChip.getBoundingClientRect();
        if (!r.width) return;
        bubble.style.visibility = modal.isOpen ? 'hidden' : ''; // 有視窗打開時先藏起來，不要蓋到視窗標題
        bubble.style.left = `${Math.max(8, Math.min(window.innerWidth - bubble.offsetWidth - 8, r.left + r.width / 2 - bubble.offsetWidth / 2))}px`;
        bubble.style.top = `${r.bottom + 10}px`;
        bubble.style.setProperty('--ax', `${r.left + r.width / 2 - bubble.offsetLeft}px`);
      };
      const begin = () => {
        if (hud.el.pcChip.hidden || bubble.isConnected === false) return false;
        hud.el.pcChip.classList.add('pc-glow');
        bubble.hidden = false;
        place();
        posT = setInterval(place, 400); // 上面那排按鈕會換行、換房間，跟著膠囊走
        timer = setTimeout(done, 6000);
        return true;
      };
      hud.el.pcChip.addEventListener('click', done, { once: true });
      // 等松果數字出現（連上伺服器、歡迎卡收起來）再開始
      const wait = setInterval(() => {
        if (modal.isOpen || document.querySelector('.upd-news.show, .upd-news:not([hidden]), .welcome:not([hidden])')) return; // 更新公告、歡迎卡收起來再出現
        if (begin()) clearInterval(wait);
      }, 800);
    }
  }
  // ❓ 常見問題＋📖 營地手冊
  const help = new HelpPanel({
    modal,
    tentPrice: TENT_PRICE,
    coins: () => pinecones,
    home: () => myHome,
    plotName,
    payOn: () => payOn, // 🎫 月票開通後，手冊、常見問題才說明月票
    merOn: () => merOpen, // 🐻 熊老闆開張後，常見問題才說明熊老闆
    go: {
      news: () => updNews.show(),
      quest: () => document.getElementById('quest-chip')?.click(),
      pass: () => openPass('pass'),
      spirit: () => openSpirit(),
      chat: () => social.openChat?.(),
      shop: () => shopPanel.open(),
      home: () => goHome(),
      move: () => openMoveMap(myHome?.plot?.z ?? 0),
      install: () => openInstall(),
      pine: () => openPineHelp(),
      bag: () => openBag('dish'),
      wardrobe: () => openWardrobe(),
      bagFish: async () => {
        const r = await net.request('potInfo', {});
        if (r?.ok) bagFish = { fk: r.fk ?? {}, rel: r.rel ?? { tot: 0, g: 0 } };
        openBag('fish');
      }, // 👕 衣櫃
      look: () => hud.onLook?.(),
      friends: () => document.getElementById('friend-btn')?.click(),
      camp: () => hud.onGo(`camp:${myHome?.plot?.z ?? 0}`),
      hen: () => goHens(),
      place: (id) => (id === roomMgr.current.id ? hud.toast(t('你已經在這裡了 👍')) : hud.onGo(id)),
    },
  });
  document.getElementById('help-chip').addEventListener('click', () => help.openFaq());

  // ---------- 📲 加到手機桌面（11/09 作者：幫玩家把遊戲放到手機桌面、平板、網頁最愛） ----------
  // Android／電腦的 Chrome、Edge：可以直接跳「安裝」視窗；iPhone／iPad 只能教他按「分享 → 加入主畫面」
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvt = e;
  });
  window.addEventListener('appinstalled', () => {
    installEvt = null;
    hud.toast(t('📲 放好了！下次從桌面的 🔥 圖示就能直接進來'), 5000);
  });
  async function openInstall() {
    if (isStandalone()) return hud.toast(t('你現在就是從桌面打開的 👍'));
    if (installEvt) {
      installEvt.prompt();
      await installEvt.userChoice.catch(() => null);
      installEvt = null;
      return;
    }
    const ia = inAppKind();
    const kind = installKind();
    const step = (icon, txt) => `<span class="flow-step"><i>${icon}</i><small>${txt}</small></span>`;
    const flow = (...s) => `<div class="flow">${s.join('<span class="flow-arrow">➜</span>')}</div>`;
    let body;
    if (ia && ia !== 'iframe') {
      body = `<div class="flow-card fc-new"><div class="flow-title">${t('先用瀏覽器打開')}<small>${t('在 LINE、IG 裡面沒辦法加到桌面')}</small></div>${flow(step('⋯', t('點右上角')), step('🌐', t('用瀏覽器開啟')), step('📲', t('再按一次這個')))}</div>`;
    } else if (kind === 'ios') {
      body = `<div class="flow-card fc-daily"><div class="flow-title">${t('📱 iPhone／iPad')}<small>${t('要用 Safari 打開')}</small></div>${flow(step('⬆️', t('點下面的「分享」')), step('➕', t('「加入主畫面」')), step('✅', t('右上角「新增」')))}</div>`;
    } else if (kind === 'android') {
      body = `<div class="flow-card fc-daily"><div class="flow-title">${t('📱 Android 手機／平板')}<small>${t('用 Chrome 打開')}</small></div>${flow(step('⋮', t('點右上角')), step('📲', t('「加到主畫面」或「安裝應用程式」')), step('✅', t('按「新增」')))}</div>`;
    } else {
      body = `<div class="flow-card fc-daily"><div class="flow-title">${t('💻 電腦')}<small>${t('兩種方法選一種')}</small></div>${flow(step('⊕', t('網址列右邊的「安裝」圖示')), step('✅', t('按「安裝」')))}<div class="flow-or">${t('或')}</div>${flow(step('⭐', t('按 Ctrl＋D（Mac：⌘＋D）')), step('📁', t('加入書籤')))}</div>`;
    }
    modal.open(t('📲 把營地放到桌面'), `<div class="dex-note">${t('放好之後，桌面會多一個 🔥 圖示，下次一點就進來，不用再找網址。')}</div>${body}`);
  }
  // 玩了一陣子才輕輕提醒一次（按 ✕ 或「怎麼做」之後 14 天內不再出現）
  //   作者 11/28（看數字：從手機桌面來的人隔天回來 25%，比別的來源高很多；只來 1 天的人最多）：
  //   第 2 天以後玩滿 5 分鐘；第一天的新人改成玩滿 12 分鐘、或新手小任務做完 1 分鐘後（以前第一天完全不提醒）
  let installShown = false;
  installHint = (why) => {
    try {
      if (isStandalone() || inAppKind() === 'iframe' || !net.online) return;
      if (document.querySelector('.install-pop') || installShown) return; // 同一次上線只提醒一次
      const last = Number(localStorage.getItem('cozy-install-hint') || 0);
      if (Date.now() - last < 14 * 864e5) return;
      if (why === 'day2' && (myAge ?? 0) < 1) return;
      if (why === 'day1' && (myAge ?? 0) >= 1) return;
      if (why === 'kid' && inAppKind()) return showInappTip(); // 📌 在 LINE、IG 裡玩：先請他用瀏覽器打開（進度才存得住）
      if (actions.state === 'fish' || modal.isOpen) return setTimeout(() => installHint(why), why === 'kid' ? 5000 : 60000); // 正在釣魚、看視窗：等一下再說
      installShown = true;
      const el = document.createElement('div');
      el.className = 'share-pop install-pop';
      el.innerHTML = `${t('📲 把營地放到手機桌面，下次一點就進來')}<button type="button" class="sp-go">${t('怎麼做')}</button><button type="button" class="sp-x">✕</button>`;
      const done = () => {
        localStorage.setItem('cozy-install-hint', String(Date.now()));
        el.remove();
      };
      el.querySelector('.sp-go').addEventListener('click', () => {
        done();
        openInstall();
      });
      el.querySelector('.sp-x').addEventListener('click', done);
      document.body.appendChild(el);
      setTimeout(() => el.isConnected && el.remove(), why === 'kid' ? 30000 : 15000);
    } catch {
      /* 沒有 localStorage 就算了 */
    }
  };
  setTimeout(() => installHint('day2'), 5 * 60 * 1000);
  setTimeout(() => installHint('day1'), 12 * 60 * 1000);
  hud.onGo = (id) => {
    if (id === 'home') return goHome();
    if (id === 'map') return openCampMap(); // 🗺️ 營地地圖
    if (id === 'market') return market.openMarket(); // 🛍️ 週末市集
    // 🏕️ 帳篷營地的某一區（去哪裡選單）
    if (id.startsWith('camp:')) {
      const z = Number(id.slice(5));
      if (roomMgr.current.id === 'campground') return switchZone(z);
      shopPanel.close();
      stopBuild();
      forceZone = z;
      return roomMgr.switchTo('campground', switchOnServer);
    }
    if (roomMgr.current.id === id) return;
    shopPanel.close();
    stopBuild();
    roomMgr.switchTo(id, switchOnServer);
  };
  /** 一鍵回到中央營火（在哪裡都可以） */
  hud.onFire = () => {
    if (roomMgr.current.id === 'forest_main') return;
    shopPanel.close();
    stopBuild();
    roomMgr.switchTo('forest_main', switchOnServer);
  };

  /** 在小舖買東西（布置面板的「擴建」也走這裡） */
  const buyItem = async (id, c = 0, quiet = false, n = 1) => {
    const res = await homeReq('buy', { id, ...(c ? { c } : {}), ...(n > 1 ? { n } : {}) });
    if (res?.ok) {
      if (!net.online) setCoins(res.pc, res.delta ?? 0);
      setMyHome(res.home);
      audio.sfx('bell');
      if (id === 'tent') {
        setStage(4, true);
        if (!quiet) hud.toast(t('⛺ 你有自己的帳篷了！按「🧭 去哪裡 → 🏠 我的帳篷」進去布置'), 5000);
        if (net.online && !hasAccount()) setTimeout(whenFree, quiet ? 150000 : 1200, showSaveNudge); // 🌱 quiet＝新手卡片直接買：先讓他逛自己的家，2 分半後再請他存檔
      }
      else if (id.startsWith('shape_')) {
        const sh = TENT_SHAPE_BY_ID[id.slice(6)];
        hud.toast(t('{icon} 解鎖了「{name}」，你的帳篷已經換上新造型！', { icon: sh?.icon ?? '', name: sh?.name ?? '' }), 4500);
      }
      else if (id === 'expand') {
        const g = res.home?.grid ?? 0;
        hud.toast(t('📐 帳篷擴建成 {n}×{n} 了！多了 {m} 格可以擺', { n: g, m: g * g - (g - 1) * (g - 1) }), 4500);
      }
      else if (id.startsWith('yard_')) {
        const y = YARD_BY_ID[id.slice(5)];
        hud.toast(t('{icon} 「{name}」擺到你家門口了！去帳篷營地看看', { icon: y?.icon ?? '', name: t(y?.zh ?? '') }), 4500);
      }
      else if (!quiet) hud.toast((res.n ?? 1) > 1 ? t('{icon} 買了{name} ×{n}，回帳篷按「🛠️ 布置」擺出來', { icon: FURNITURE_BY_ID[id]?.icon ?? '', name: FURNITURE_BY_ID[id]?.name ?? '', n: res.n }) : t('{icon} 買了{name}，回帳篷按「🛠️ 布置」擺出來', { icon: FURNITURE_BY_ID[id]?.icon ?? '', name: FURNITURE_BY_ID[id]?.name ?? '' }));
      return true;
    }
    const why = { later: t('🗓️ 11/20 才開賣喔'), poor: t('松果不夠喔 🌰'), owned: t('你已經有帳篷了'), noTent: t('先買帳篷，才能放家具 ⛺'), tooMany: t('這個已經買很多了'), tooFast: t('慢慢來 🙂'), maxed: t('已經是最大的帳篷了 🎉'), needPass: t('🎫 這個要有月票才能買'), off: t('🎫 月票商品還沒開放喔'), soon: t('🎄 11/27 才開賣喔'), season: t('🎄 聖誕家具只在 11/27～1/15 賣喔') };
    hud.toast(why[res?.reason] ?? t('沒買成，再試一次吧'));
    return false;
  };
  // ---------- 🛒 買東西前先確認（點商品是預覽，按「確定購買」才買） ----------
  const confirmBuy = new ConfirmBuy();
  const snapCache = new Map();
  /** 幫一個 3D 物件拍張照（奶油色背景），存成圖片給確認視窗用 */
  /** 第一張圖 → 全部的圖（會動的家具）；畫面上的 <img> 用到第一張，就每 0.3 秒換下一張 */
  const snapAnim = new Map();
  setInterval(() => {
    if (!snapAnim.size) return;
    for (const img of document.querySelectorAll('img[src^="data:image"]')) {
      // 圖換掉了（例如確認視窗換了顏色）就重新找這張圖的那組，不然會跑回原本的顏色（作者 11/22）
      const src = img.getAttribute('src');
      if (img._fr === undefined || (img._fr ? !img._fr.includes(src) : img._src0 !== src)) {
        img._fr = snapAnim.get(src) ?? null;
        img._src0 = src;
        img._fi = 0;
      }
      if (!img._fr || !img.offsetParent) continue;
      img._fi = ((img._fi ?? 0) + 1) % img._fr.length;
      img.src = img._fr[img._fi];
    }
  }, 300);
  // 🧹 作者 11/27「布置太久會跳到營火區」：原本每張預覽圖都開一個新的 WebGL 畫布，
  //   小舖、布置看很多家具時，瀏覽器的 WebGL 數量到上限，會把最舊的（遊戲主畫面）收掉 → 自動重新整理回到營火
  //   → 改成只用一個預覽用的畫布，一直重複用
  let snapR = null;
  const snapRenderer = () => {
    if (snapR) return snapR;
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setSize(240, 240, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.domElement.addEventListener('webglcontextlost', () => (snapR = null)); // 被收掉了：下次再開一個
    snapR = r;
    return r;
  };
  const snapshot = (key, makeObj) => {
    if (snapCache.has(key)) return snapCache.get(key);
    let url = '';
    try {
      const r = snapRenderer();
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xfff6ea, 0x8a7060, 1.6));
      const key2 = new THREE.DirectionalLight(0xfff0dc, 2.0);
      key2.position.set(2, 3, 3);
      sc.add(key2);
      const obj = makeObj();
      sc.background = new THREE.Color(obj.userData.picBg ?? 0xf3e6d3); // 🪩 星空投影燈：夜空底，光點才看得清楚
      obj.userData.show?.(); // 🍁 平常躲著的（落葉堆裡的熊老闆）露出來
      sc.add(obj);
      // 只算看得到的部分（角色身上藏著釣竿、腳踏車等道具，算進去畫面會縮得很小）
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3();
      obj.traverseVisible((o) => {
        if (!o.isMesh || !o.geometry) return;
        o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      });
      if (box.isEmpty()) box.setFromObject(obj);
      const size = box.getSize(new THREE.Vector3()).length() || 1;
      const center = box.getCenter(new THREE.Vector3());
      const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
      cam.position.set(center.x + size * 1.15, center.y + size * 0.75, center.z + size * 1.55);
      cam.lookAt(center);
      obj.userData.tick?.(0.05, 0);
      r.render(sc, cam);
      url = r.domElement.toDataURL('image/png');
      // 🎄 會動的家具（燈會閃、火會燒、雪會飄）：多畫幾張，預覽圖輪流換（作者 11/16：購買的預覽圖都要會閃）
      if (obj.userData.tick) {
        const frames = [url];
        for (let i = 1; i < 8; i++) {
          obj.userData.tick(0.3, i * 0.3);
          r.render(sc, cam);
          frames.push(r.domElement.toDataURL('image/png'));
        }
        snapAnim.set(url, frames);
      }
      // 畫完就把這個模型的形狀從顯示卡清掉（材質可能是共用的，不動）
      obj.traverse((o) => o.geometry?.dispose?.());
      r.renderLists.dispose();
    } catch {
      /* 畫不出來就只顯示圖示 */
    }
    snapCache.set(key, url);
    return url;
  };
  const bathLook = () => ({ fur: profile?.fur ?? 0, species: profile?.species ?? 0, tail: profile?.tail || SPECIES_TAIL[profile?.species ?? 0], ears: profile?.ear || SPECIES_EARS[profile?.species ?? 0] });
  /** 🖼️ 點獎勵看預覽（11/09 作者：點什麼都跳預覽圖）：造型＝自己的角色戴上去的樣子；家具；帳篷花色 */
  function previewItem(kind, id, how = '') {
    let info = null;
    if (kind === 'outfit') {
      const o = OUTFIT_BY_ID[id];
      if (!o) return;
      const sp = profile?.species ?? 0;
      const lk = { fur: profile?.fur ?? 0, species: sp, tail: profile?.tail || SPECIES_TAIL[sp], ears: profile?.ear || SPECIES_EARS[sp] };
      const img = snapshot(`wear:${id}:${sp}:${lk.fur}:${lk.tail}:${lk.ears}`, () => {
        const ch = new ProceduralFox(lk);
        ch.setOutfit({ [o.slot]: id });
        ch.root.rotation.y = isSideBag(id) ? -0.8 : o.slot === 'back' ? 2.6 : 0.45; // 背的東西：轉到看得到背後
        const g = new THREE.Group();
        g.add(ch.root);
        return g;
      });
      info = { icon: o.icon, name: t(o.zh), img };
    } else if (kind === 'furn') {
      const f = FURNITURE_BY_ID[id];
      if (!f) return;
      info = { icon: f.icon, name: f.name, img: snapshot(`${id}|0`, () => buildFurniture(id, {})) };
    } else if (kind === 'style') {
      const st = styleOf(id);
      const img = snapshot(`style:${id}`, () => {
        const tex = tentTexture(st);
        const mats = {
          canvas: new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : st.canvas, map: tex, roughness: 1, side: THREE.DoubleSide }),
          accent: new THREE.MeshStandardMaterial({ color: st.accent, roughness: 1, flatShading: true }),
          accentDouble: new THREE.MeshStandardMaterial({ color: st.accent, roughness: 1, side: THREE.DoubleSide }),
          wood: lowpoly(0x7a5236),
          trim: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1, side: THREE.DoubleSide }),
          gills: new THREE.MeshStandardMaterial({ color: 0xead9bd, roughness: 1 }),
          gold: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5, metalness: 0.3 }),
          window: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
        };
        const g = buildTentShell(myHome?.shape ?? 'bell', mats, { outside: true });
        g.rotation.y = -0.5;
        return g;
      });
      info = { icon: st.icon, name: st.name, img };
    }
    if (info) confirmBuy.view({ ...info, desc: how });
  }
  /** 🌅 每日登入卡：早上「早安」、下午「午安」、晚上「晚上好」；7 格來營地第幾天、今天／明天的每日造型、第 7 天大禮 */
  /** 📅 每天都有點不一樣（作者 11/16）：今天哪種魚好釣、哪種採集物多、週六異色魚日 */
  function todayText() {
    const sp = todaySpecial();
    const g = GATHER_ITEMS.find((x) => x.id === sp.gather);
    return { sp, fish: t('🐟 今天{name}比較好釣', { name: FISH[sp.fish].name }), gather: t('{icon} 今天森林裡{name}特別多', { icon: g.icon, name: t(g.zh) }), shiny: sp.shiny ? t('✨ 週六：異色魚比較容易出現') : '' };
  }
  function todayRow() {
    const x = todayText();
    return `<div class="lc-row lc-wide"><span class="ic">📅</span><div><b>${t('今日限定')}</b><small>${x.fish}・${x.gather}${x.shiny ? `<br>${x.shiny}` : ''}</small></div></div>`;
  }
  // ---------- 🌱 新手 7 天禮（作者 12/2）：主畫面一行「明天回來拿 ○○」，點了看 7 天的禮物 ----------
  let myNb = null;
  const nbName = (g) => (g.type === 'outfit' ? t(OUTFIT_BY_ID[g.id]?.zh ?? g.zh) : t(g.zh));
  function setNewbie(nb) {
    myNb = nb;
    const el = document.getElementById('nb-line');
    if (!el) return;
    const g = nb?.next ? NB_GIFTS[nb.next] : null;
    el.hidden = !g;
    if (!g) return;
    const k = nb.next - nb.d;
    el.innerHTML = k === 1 ? t('🎁 明天回來，送你 {icon} {name} ›', { icon: g.icon, name: nbName(g) }) : t('🎁 {n} 天後回來，送你 {icon} {name} ›', { n: k, icon: g.icon, name: nbName(g) });
  }
  document.getElementById('nb-line')?.addEventListener('click', () => openNewbie());
  function openNewbie() {
    const d = myNb?.d ?? 1;
    const rows = Array.from({ length: NB_DAYS }, (_, i) => i + 1)
      .map((k) => {
        const g = NB_GIFTS[k];
        const st = k < d || (k === d && g) ? 'ok' : k === d ? 'now' : '';
        return `<div class="nb-day ${st}${g ? ' gift' : ''}"><b>${t('第{n}天', { n: k })}</b><span>${g ? `${g.icon} ${escapeHtml(nbName(g))}` : '・'}</span>${k < d || (k === d && g) ? '<i>✅</i>' : k === d ? `<i>${t('今天')}</i>` : ''}</div>`;
      })
      .join('');
    modal.open(t('🌱 新手 7 天禮'), `<div class="dex-note">${t('來營地的第幾天就送什麼，不用連續來。')}</div><div class="nb-days">${rows}</div>`);
  }
  function showDailyCard(daily, outfit) {
    if (document.getElementById('login-card')) return;
    const h = new Date().getHours();
    const hello = h >= 5 && h < 11 ? t('🌅 早安，旅人！') : h >= 11 && h < 17 ? t('☀️ 午安，旅人！') : t('🌙 晚上好，旅人！');
    const ld = daily.ld;
    const cells = [1, 2, 3, 4, 5, 6, 7]
      .map((k) => {
        const cls = k < ld ? 'ok' : k === ld ? 'now' : '';
        const big = k === 7;
        const label = k === ld ? t('今天') : t('第{n}天', { n: k });
        return `<div class="lc-d ${cls}${big ? ' big' : ''}"><i>${big ? '🎁' : '🌰'}</i>${label}<br>${big ? t('大禮') : 2 + k}</div>`;
      })
      .join('');
    const fur = (id) => FURNITURE_BY_ID[id];
    const today = OUTFIT_BY_ID[outfit?.daily];
    const tmr = OUTFIT_BY_ID[daily.tmr];
    const rows = [];
    if (daily.gift && fur(daily.gift)) {
      const f = fur(daily.gift);
      const img = snapshot(`${daily.gift}|0`, () => buildFurniture(daily.gift, {}));
      rows.push(`<div class="lc-row lc-gift">${img ? `<img src="${img}" alt="">` : `<span class="ic">${f.icon}</span>`}<div><b>${t('🎉 第 7 天大禮：🌰 30＋{icon} {name}', { icon: f.icon, name: f.name })}</b><small>${t('已經放進你的帳篷背包')}</small></div></div>`);
    }
    // 🌰 12/27 作者「已經領過直接跳松果」：今天這款早就有了 → 不寫造型，直接寫今天能拿的松果
    if (today && outfit?.dailyGot) rows.push(`<div class="lc-row"><span class="ic">🌰</span><div><b>${t('今天的每日獎勵：🌰 {n}', { n: DAILY_DUP_PC })}</b><small>${t('做完「📒 任務」每日 3 題就拿到（今天的造型你已經有了）')}</small></div></div>`);
    else if (today) rows.push(`<div class="lc-row" data-prev="outfit:${today.id}"><span class="ic">${today.icon}</span><div><b>${t('今天的每日造型：{name}', { name: t(today.zh) })} 🔍</b><small>${t('做完「📒 任務」每日 3 題，或朋友點你的連結就拿到')}</small></div></div>`);
    const xm = daily.xmas;
    if (xm) {
      const go = xm.got ? OUTFIT_BY_ID[xm.got] : null;
      const nx = xm.next ? OUTFIT_BY_ID[xm.next] : null;
      if (go) rows.push(`<div class="lc-row lc-gift"><span class="ic">${go.icon}</span><div><b>${t('🎄 連續上線 3 天！送你聖誕造型：{name}', { name: t(go.zh) })}</b><small>${t('到「🎒 背包 → 👒 造型」穿上')}</small></div></div>`);
      else if (nx) rows.push(`<div class="lc-row"><span class="ic lc-sil">${nx.icon}</span><div><b>${t('🎄 連續上線 {n}／{need} 天', { n: xm.n, need: xm.need })}</b><small>${t('連續滿 3 天送一款聖誕造型（斷一天要重算）')}</small></div></div>`);
    }
    // 🦁 12/11 新年（1/1～2/20）：連續上線每滿 3 天送 1 款過年造型
    const cn = daily.cny;
    if (cn) {
      const go = cn.got ? OUTFIT_BY_ID[cn.got] : null;
      const nx = cn.next ? OUTFIT_BY_ID[cn.next] : null;
      if (go) rows.push(`<div class="lc-row lc-gift"><span class="ic">${go.icon}</span><div><b>${t('🧧 連續上線 3 天！送你過年造型：{name}', { name: t(go.zh) })}</b><small>${t('到「🎒 背包 → 👒 造型」穿上')}</small></div></div>`);
      else if (nx) rows.push(`<div class="lc-row"><span class="ic lc-sil">${nx.icon}</span><div><b>${t('🧧 連續上線 {n}／{need} 天', { n: cn.n, need: cn.need })}</b><small>${t('連續滿 3 天送一款過年造型（斷一天要重算）')}</small></div></div>`);
    }
    // 🎄 樹下的聖誕禮物（12/17～27；作者 11/28：不要太多卡 → 寫在登入卡裡，不另外跳提示）
    if (xev?.box && !xev.opened) {
      const gl = xevGiftList(xev.today);
      rows.push(`<div class="lc-row lc-gift"><span class="ic">🎁</span><div><b>${t('營火廣場的大聖誕樹下，有你今天的聖誕禮物')}</b><small>${gl.map((x) => `${x.icon} ${x.name}`).join('、')}${xev.hasRod ? '' : `・${t('第一次拆再送 🎄 聖誕釣竿')}`}</small></div></div>`);
    }
    // 🌱 新手 7 天禮：今天拿到的＋下一份
    if (daily.nb) {
      const gt = daily.nb.got ? NB_GIFTS[daily.nb.got] : null;
      const nx = daily.nb.next ? NB_GIFTS[daily.nb.next] : null;
      if (gt) rows.push(`<div class="lc-row lc-gift"><span class="ic">${gt.icon}</span><div><b>${t('🌱 新手禮第 {d} 天：{name}', { d: daily.nb.d, name: escapeHtml(nbName(gt)) })}</b><small>${gt.type === 'outfit' ? t('到「🎒 背包 → 👕 衣櫃」穿上') : gt.type === 'furn' ? t('放進帳篷的背包了') : t('釣魚時按「🪱 魚餌」掛上')}</small></div></div>`);
      if (nx) rows.push(`<div class="lc-row"><span class="ic lc-sil">${nx.icon}</span><div><b>${daily.nb.inDays === 1 ? t('明天的禮物：{name}', { name: escapeHtml(nbName(nx)) }) : t('{n} 天後的禮物：{name}', { n: daily.nb.inDays, name: escapeHtml(nbName(nx)) })}</b><small>${t('新手 7 天禮，不用連續來')}</small></div></div>`);
    }
    if (!todaySpecial().off) rows.push(todayRow()); // 📅 11/20 起
    if (tmr && !outfit?.outfits?.includes(tmr.id)) rows.push(`<div class="lc-row"><span class="ic lc-sil">${tmr.icon}</span><div><b>${t('明天的每日造型：？？？')}</b><small>${t('明天來揭曉 ✨')}</small></div></div>`);
    if (!daily.gift) {
      const left = 7 - ld;
      const nf = fur(daily.next);
      rows.push(`<div class="lc-row lc-wide"><span class="ic">🎁</span><div><b>${nf ? t('第 7 天大禮：🌰 30＋{icon} {name}', { icon: nf.icon, name: nf.name }) : t('第 7 天大禮：🌰 30')}</b><small>${left ? t('再來 {n} 天就拿到（中間沒來也沒關係）', { n: left }) : ''}</small></div></div>`);
    }
    const el = document.createElement('div');
    el.className = 'login-back';
    el.id = 'login-card';
    el.innerHTML = `<div class="login-card"><h3>${hello}</h3><div class="lc-sub">${t('這是你這一輪來營地的第 {n} 天 🔥', { n: ld })}</div><div class="lc-days">${cells}</div>${rows.join('')}<button type="button" class="lc-btn">${t('收下 🌰 {n}', { n: daily.gain })}</button></div>`;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    const close = () => {
      audio.sfx('bell');
      el.remove();
    };
    el.querySelector('.lc-btn').addEventListener('click', close);
    el.addEventListener('click', (e) => e.target === el && close());
    el.querySelector('[data-prev]')?.addEventListener('click', () => previewItem('outfit', today.id, t('今天的每日造型')));
    document.body.appendChild(el);
  }

  // ---------- 🎉 開心時刻分享小泡泡（11/09）：★4 以上的魚、圖鑑收集滿一個分類；8 秒自己消失、一天最多 3 次 ----------
  /** 🏆 圖鑑收集滿一個分類 → 分享小泡泡 */
  const dexPop = (name, icon) =>
    sharePop(t('🏆 <b>{name}</b>全部收集完成！', { name }), {
      icon: '🏆',
      big: t('{name}全部收集完成！', { name }),
      small: t('{icon} 一樣一樣慢慢找齊了', { icon }),
      text: t('我在迷霧森林露營地把{name}全部收集完了 🏆 沒力氣出門的夜晚，一起來營火旁坐一下吧', { name }),
    });
  /**
   * 👫 邀朋友提醒（作者 11/14：邀請連結來的人最會回來 → 放顯眼一點）
   * 每種提醒一天最多一次；按「👫 邀朋友」打開「🔥 約朋友」那頁
   */
  function inviteNudge(kind, text) {
    if (!net.online) return;
    try {
      const d = new Date().toDateString();
      const key = `cozy-invite-nudge-${kind}`;
      if (localStorage.getItem(key) === d) return;
      localStorage.setItem(key, d);
    } catch {
      return;
    }
    sharePop(text, null, () => giftPanel.open(), t('👫 邀朋友'), 12000);
  }
  // （12/31 第一天不提醒）一個人坐在營火旁 90 秒：「邀朋友來，每位 +10 🌰」
  let aloneSec = 0;
  setInterval(() => {
    const alone = myAge >= 1 && roomMgr?.current.id === 'forest_main' && !!actions.seat?.fire && actions.state !== 'free' && remotes.count === 0 && stage >= 2;
    aloneSec = alone ? aloneSec + 5 : 0;
    if (aloneSec >= 90) {
      aloneSec = -1e9; // 這次進來就不再算
      inviteNudge('alone', t('🔥 一個人烤火有點安靜，邀朋友來一起坐？新朋友來了你和他都 +10 🌰'));
    }
  }, 5000);

  function sharePop(text, card, onGo, goLabel = t('✏️ 取名字'), ms = 8000) {
    // 取名提醒（onGo）不算在每天 3 次裡
    if (!onGo) try {
      const d = new Date().toDateString();
      const rec = JSON.parse(localStorage.getItem('cozy-share-pop') || '{}');
      const n = rec.d === d ? rec.n : 0;
      if (n >= 3) return;
      localStorage.setItem('cozy-share-pop', JSON.stringify({ d, n: n + 1 }));
    } catch {
      /* 沒有 localStorage 也照樣跳 */
    }
    document.querySelector('.share-pop.happy')?.remove();
    const el = document.createElement('div');
    el.className = 'share-pop happy';
    el.innerHTML = `<span class="sp-t">${text}</span><button type="button" class="sp-go">${onGo ? goLabel : t('📸 分享')}</button><button type="button" class="sp-x">✕</button>`;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.querySelector('.sp-go').addEventListener('click', () => {
      el.remove();
      if (onGo) return onGo();
      shareCard.open(card);
    });
    el.querySelector('.sp-x').addEventListener('click', () => el.remove());
    document.body.appendChild(el);
    setTimeout(() => el.isConnected && el.remove(), ms);
  }
  /** 小舖裡的東西：名字、圖示、價格、預覽圖 */
  const shopItemInfo = (id, c) => {
    if (id === 'tent') return { icon: '⛺', name: t('我的小帳篷'), price: TENT_PRICE, desc: t('買下來就是你的家，可以擺家具、換造型') };
    if (id === 'expand') {
      const g = gridOf(myHome) + 1;
      // 12/6 作者：擴建要提醒「只會變大、不會多一層」（沒有 2F 的不會變 2F、3F）
      const ex = hasLoft(myHome) ? t('一樓、二樓都會跟著變大一圈（不會多出 3F）') : t('只會變大一圈，不會變成 2F（要有二樓請換「雙層小木屋」等有 2F 的造型）');
      return { icon: '📐', name: t('擴建成 {n}×{n}', { n: g }), price: expandPrice(myHome) ?? 0, desc: `${t('整頂帳篷會變大一圈，家具會挪到新地板的中間')}・${ex}` };
    }
    if (id.startsWith('shape_')) {
      const sh = TENT_SHAPE_BY_ID[id.slice(6)];
      // 🖼️ 用自己帳篷現在的花色畫一張這個造型的樣子
      const st = styleOf(myHome?.style ?? 'classic');
      const img = snapshot(`${id}:${st.id}`, () => {
        const tex = tentTexture(st);
        const mats = {
          canvas: new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : st.canvas, map: tex, roughness: 1, side: THREE.DoubleSide }),
          accent: new THREE.MeshStandardMaterial({ color: st.accent, roughness: 1, flatShading: true }),
          accentDouble: new THREE.MeshStandardMaterial({ color: st.accent, roughness: 1, side: THREE.DoubleSide }),
          wood: lowpoly(0x7a5236),
          trim: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1, side: THREE.DoubleSide }),
          gills: new THREE.MeshStandardMaterial({ color: 0xead9bd, roughness: 1 }),
          gold: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5, metalness: 0.3 }),
          window: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
        };
        const g = buildTentShell(id.slice(6), mats, { outside: true });
        g.rotation.y = -0.5;
        return g;
      });
      // 12/6 作者：購買說明要標示有沒有 2F
      return {
        icon: sh?.icon,
        name: sh?.loft ? t('{name}（有 2F）', { name: sh?.name }) : sh?.name,
        price: sh?.price ?? 0,
        img,
        desc: `${sh?.loft ? t('🏠 有 2F：樓梯走上去還有一層可以擺家具') : t('只有 1 樓（沒有 2F）')}・${t('解鎖之後可以隨時換回其他造型')}`,
      };
    }
    if (id.startsWith('sign_')) {
      const sg = SIGN_BY_ID[id.slice(5)];
      const label = myHome?.plot ? plotName(myHome.plot) : t('A 區 7 號');
      return { icon: sg?.icon, name: t(sg?.zh ?? ''), price: sg?.price ?? 0, desc: t(sg?.note ?? ''), img: snapshot(id, () => buildSign(id.slice(5), label, myHome?.name ?? '')) };
    }
    if (id.startsWith('yard_')) {
      const y = YARD_BY_ID[id.slice(5)];
      return { icon: y?.icon, name: t(y?.zh ?? ''), price: y?.price ?? 0, desc: t(y?.note ?? ''), img: snapshot(id, () => buildYard(id.slice(5))) };
    }
    const f = FURNITURE_BY_ID[id];
    const cv = c ? ALL_COLORS[c] : null;
    // 🐟 魚缸：大字寫能放幾星，再列出「你釣過、放得進去的魚」
    let desc = '';
    if (f?.fish) {
      const big = f.fish >= 6 ? t('👑 連魚王都能放') : t('{stars} 可以放 {n} 星以下的魚', { stars: '⭐'.repeat(f.fish), n: f.fish });
      const caught = FISH.map((x, i) => ({ x, i })).filter(({ x, i }) => !x.junk && fishingUI.creel[i]?.count);
      const fit = caught.filter(({ x }) => fishFits(f, x));
      const chips = caught
        .sort((a, b) => (a.x.legend ? 9 : a.x.rarity) - (b.x.legend ? 9 : b.x.rarity))
        .map(({ x }) => `<span class="tank-fish${fishFits(f, x) ? '' : ' no'}">${x.legend ? '👑' : '★'.repeat(x.rarity)} ${x.name}</span>`)
        .join('');
      desc = `<div class="tank-big">${big}</div><div>${t('可以放 1 條你釣過的魚')}</div>
        <div class="tank-n">${caught.length ? t('你現在能放的魚：{n} 種', { n: fit.length }) : t('還沒釣過魚：先去湖邊釣一條吧 🎣')}</div>
        ${chips ? `<div class="tank-list">${chips}</div>` : ''}`;
    }
    return {
      icon: f?.icon,
      name: `${f?.name ?? ''}${cv ? `（${cv.icon} ${t(cv.zh)}）` : ''}`,
      price: f?.price ?? 0,
      desc,
      img: f?.bathAt ? bathPicture(snapshot, id, c || 0, bathLook()) : snapshot(`${id}|${c || 0}`, () => buildFurniture(id, { color: c || 0 })),
    };
  };
  const shopPanel = new ShopPanel({
    getCoins: () => (net.online || demo ? pinecones : null),
    getHome: () => myHome,
    onGoHome: goHome,
    onGift: (id) => (id === PASS.style ? openPass() : giftPanel.open()),
    onTentName: (name) => askTentName(name, { net, confirmBuy, hud, getHome: () => myHome, setMyHome, refreshCamp }), // 🏷️ 12/8 帳篷取名
    onEdit: async (op, data) => {
      const res = await homeReq('homeEdit', { op, ...data });
      if (res?.basket) basket = res.basket; // 🧺 用採集的東西換地板、牆壁花色
      if (res?.ok) setMyHome({ ...res.home });
      else if (res?.reason === 'need') hud.toast(t('東西還不夠喔'));
      else if (res?.reason === 'smallFull') hud.toast(t('小型擺設最多擺 3 個，先收起一個再擺'));
      else if (res?.reason === 'coins') hud.toast(t('松果不夠喔'));
      else if (res) hud.toast(t('沒換成，再試一次吧'));
    },
    onBuy: (id, c) => {
      const n = buyQty;
      buyQty = 1;
      return buyItem(id, c, false, n);
    },
  });
  // 🎨 作者 11/22：顏色在確認視窗裡選；固定顏色的家具不出現顏色按鈕。回傳 false＝不買、數字＝選的顏色
  const colorChoices = (id) => {
    const f = FURNITURE_BY_ID[id];
    if (!f || !tintable(f)) return null;
    const rank = myAuthor ? 9 : passState?.active ? (PASS_TIERS[passState.tier] ?? PASS).rank : 0; // 🪄 作者不用月票
    // 🎨 圓形色票：原色＝木頭色，其他照配色的色相畫；月票雙色＝左右兩半
    const hsl = (h, sa, l) => `hsl(${Math.round(h * 360)} ${Math.round(sa * 100)}% ${Math.round(l * 100)}%)`;
    const sw = (c) => (!c.hue ? 'linear-gradient(135deg, #e6c9a0, #a97b52)' : c.duo ? `linear-gradient(90deg, ${hsl(c.hue, c.sat, c.l)} 50%, ${hsl(c.duo.hue, c.duo.sat, c.duo.l)} 50%)` : hsl(c.hue, Math.min(0.75, c.sat + 0.1), 0.6 + (c.light ?? 0)));
    return ALL_COLORS.filter((c) => !c.pass || payOn).map((c) => ({ id: c.id, label: `${c.pass && rank < c.pass ? '🔒 ' : ''}${c.icon} ${t(c.zh)}`, nm: `${c.icon} ${t(c.zh)}${c.pass && rank < c.pass ? `・${t('🔥✨ 月票才可買')}` : ''}`, sw: sw(c), pass: !!c.pass, locked: !!(c.pass && rank < c.pass) }));
  };
  shopPanel.getBasket = () => basket; // 🧺 地板、牆壁花色可以用採集的東西換
  // 🛒 12/13 作者：家具一次買很多件（隔間牆、地墊排迷宮）→ 確認視窗多一排數量
  let buyQty = 1;
  const qtyOf = (id) => {
    const f = CATALOG_BY_ID[id];
    if (!f || !FURNITURE_BY_ID[id] || !myHome?.tent) return null;
    return { max: Math.max(1, ownMax(myHome, f) - (myHome.inv?.[id] ?? 0)) };
  };
  shopPanel.onConfirm = async (id) => {
    const colors = colorChoices(id);
    const ok = await confirmBuy.ask({ ...shopItemInfo(id, 0), coins: net.online || demo ? pinecones : null, colors, look: (c) => shopItemInfo(id, c), fixed: !!FURNITURE_BY_ID[id] && !colors, qty: qtyOf(id) });
    buyQty = ok ? confirmBuy.qty ?? 1 : 1;
    return ok ? (colors ? confirmBuy.color : 0) : false;
  };
  actions.onShop = () => shopPanel.open();
  { // 🛒 新手任務做完後亮的那顆：不管從哪裡打開小舖都算看過
    const open = shopPanel.open.bind(shopPanel);
    shopPanel.open = (tab) => {
      open(tab);
      shopTip.seen();
    };
  }
  shopPanel.passStar = () => myAuthor || !!(passState?.active && passState?.tier === 'star'); // 🌌 星空門牌（🪄 作者也可以）
  // ✨ 小精靈分類：🥚 孵蛋器
  shopPanel.spirit = () => spiritSt;
  shopPanel.onSpirit = () => openSpirit();
  shopPanel.onParrot = (k) => parrots.open(k); // 🦜
  // 🎀 小舖「✨ 小精靈」分頁裡買／戴小精靈造型（11/16）
  shopPanel.onSpiritAcc = (id, own) => spiritAccTap(id, own);
  shopPanel.onEgg = async () => {
    const x = spiritSt;
    if (!x || !confirm(x.none ? t('花 {n} 🌰 買小精靈蛋（附孵蛋器）？買了馬上孵出來', { n: x.eggPrice }) : t('花 {n} 🌰 買一個孵蛋器？10 分鐘後孵出一顆新的小光點', { n: x.eggPrice }))) return;
    const r = await net.request('spiritEgg', {});
    if (!r?.ok) return hud.toast(r?.reason === 'poor' ? t('松果不夠，需要 {n} 🌰', { n: x.eggPrice }) : r?.reason === 'egg' ? t('已經有一顆蛋在孵了') : r?.reason === 'max' ? t('已經養滿了') : t('沒買成功，再試一次'));
    applySpirit(r.sp);
    audio.sfx('bell');
    if (r.first) {
      // 第一顆：馬上孵出來，從蛋的位置飛到肩膀旁
      const m = player.mesh.position;
      mySpirit.rushFrom(m.x + 1.2, m.z + 1.2);
      mySpirit.react('wow', 2.5, { hop: true, spin: true });
      return hud.toast(t('✨ 孵出來了！一顆小光點跟著你了，點上方「✨ 小精靈」看看它'), 7000);
    }
    hud.toast(t('🥚 放好蛋了！10 分鐘後就會孵出來'), 5000);
  };
  shopPanel.passOn = () => payOn; // 🎫 月票開通了才有「月票」分頁
  // 🪄 12/5 施工區 14：作者帳號不用開月票，月票商品的鎖都打開（伺服器也照這個放行）
  shopPanel.passRank = () => (myAuthor ? 9 : passState?.active ? (PASS_TIERS[passState.tier] ?? PASS).rank : 0);
  // 🎁 月票每 30 天免費挑月票家具（小營火 1 件、星空 2 件）
  shopPanel.passFree = () => (passState?.active ? { ok: !!passState.freeOk, left: passState.freeLeft ?? 0, quota: passState.freeQuota ?? 0, next: passState.freeNext ? fmtDate(passState.freeNext) : '' } : null); // 作者 11/29：小營火每 30 天 1 件、星空 2 件
  shopPanel.onFree = async (id) => {
    const f = FURNITURE_BY_ID[id];
    const colors = colorChoices(id);
    if (!(await confirmBuy.ask({ ...shopItemInfo(id, 0), price: 0, title: t('🎁 用這個月的免費名額拿這件嗎？'), desc: t('每 30 天的免費名額：小營火 1 件、星空 2 件（用掉的名額 30 天後回來）'), yes: t('🎁 免費拿'), colors, look: (cc) => shopItemInfo(id, cc), fixed: !colors }))) return;
    const c = colors ? confirmBuy.color : 0;
    const res = await net.request('passFree', { id, c });
    if (!res?.ok) return hud.toast(res?.reason === 'used' ? t('這個月的免費家具已經拿過了') : res?.reason === 'noTent' ? t('先買帳篷，才能放家具 ⛺') : t('現在不能拿，等一下再試'));
    if (res.home) setMyHome(res.home);
    if (res.pass) setPass(res.pass);
    audio.sfx('bell');
    hud.toast(t('🎁 拿到「{icon} {name}」了！回帳篷按「🛠️ 布置」擺出來', { icon: f?.icon ?? '', name: f?.name ?? '' }), 5000);
  };
  // 🎫 月票本月造型、限定家具（作者 11/20：12/1 起贊助禮盒併進月票）
  shopPanel.outfitOf = (id) => OUTFIT_BY_ID[id];
  shopPanel.onPassTab = async () => {
    const preview = new URLSearchParams(location.search).get('xmas') === '1' ? '2026-12' : undefined;
    const r = await net.request('passMonthInfo', { preview });
    shopPanel.passMonth = r;
    if (shopPanel.tab === 'pass') shopPanel.refresh();
  };
  shopPanel.onPassMonth = async (id, kind) => {
    const o = kind === 'look' ? OUTFIT_BY_ID[id] : FURNITURE_BY_ID[id];
    const x = [...(shopPanel.passMonth?.looks ?? []), ...(shopPanel.passMonth?.furn ?? [])].find((y) => y.id === id);
    if (!o || !x) return;
    let img = '';
    try {
      if (kind === 'look') {
        const sp = profile?.species ?? 0;
        const lk = { fur: profile?.fur ?? 0, species: sp, tail: profile?.tail || SPECIES_TAIL[sp], ears: profile?.ear || SPECIES_EARS[sp] };
        img = snapshot(`wear:${id}:${sp}:${lk.fur}:${lk.tail}:${lk.ears}`, () => {
          const ch = new ProceduralFox(lk);
          ch.setOutfit({ [o.slot]: id });
          ch.root.rotation.y = o.slot === 'clip' ? -0.6 : 0.45; // 📎 髮夾在右邊：轉過來看得到
          const g = new THREE.Group();
          g.add(ch.root);
          return g;
        });
      } else img = snapshot(`${id}|0`, () => buildFurniture(id, {}));
    } catch {
      /* 畫不出來就只顯示圖示 */
    }
    // 🗓️ 1/2：賣到什麼時候照實寫（假髮、stay 的一直賣；有 until 的寫到哪一天；其他只賣這個月）
    const when = o.stay || (kind === 'look' && o.slot === 'hair') ? t('一直都有賣') : x.until ? t('只賣到 {d}，明年 {m} 月再回來', { d: x.until.slice(5).split('-').map(Number).join('/'), m: 1 }) : t('只賣這個月');
    if (!(await confirmBuy.ask({ icon: o.icon, name: kind === 'look' ? t(o.zh) : o.name, price: x.price, img, desc: kind === 'look' && o.colors ? t('🎫 有月票就能買・買一次 {n} 色都能換', { n: o.colors.length }) + `・${when}`  : `${t('🎫 有月票就能買')}・${when}`, coins: pinecones, ...(kind === 'look' ? { spin: outfitSpin(o), yaw: outfitYaw(o), colors: o.colors?.map((cc, i) => ({ id: i, nm: t(o.czh?.[i] ?? ''), sw: wdSw(o, cc) })), look: () => ({}) } : {}) }))) return;
    const r = await net.request('passMonthBuy', { id });
    if (r?.ok) {
      audio.sfx('bell');
      if (r.outfits) look.outfits = r.outfits;
      if (r.home) setMyHome(r.home);
      hud.toast(kind === 'look' ? t('💇 買到「{icon} {name}」了！到「🎒 背包 → 👒 造型」戴上', { icon: o.icon, name: t(o.zh) }) : t('🎁 買到「{icon} {name}」了！回帳篷按「🛠️ 布置」擺出來', { icon: o.icon, name: o.name }), 5000);
    } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'needPass' ? t('🎫 這個要有月票才能買') : r?.reason === 'noTent' ? t('⛺ 先有帳篷，才能買家具') : r?.reason === 'notNow' ? t('這個月沒有賣這個喔') : t('現在買不了，等一下再試'));
    await shopPanel.onPassTab();
  };
  // 🎣 小舖「釣具」：特殊魚飼料（作者 11/20：在小舖買，不另外放攤子；11/27 開）
  shopPanel.fishOn = () => isOpen({ from: BOAT_FROM });
  shopPanel.baitPrice = FEED_PRICE;
  shopPanel.onFishTab = async () => {
    const r = await net.request('boatInfo', {});
    shopPanel.baitLeft = r?.feedLeft ?? 0;
    baitUntil = Date.now() + shopPanel.baitLeft;
    baitBag = r?.bait ?? baitBag;
    shopPanel.baitBag = baitBag;
    if (shopPanel.tab === 'bait') shopPanel.refresh();
  };
  shopPanel.onBait = async () => {
    if (await buyBait()) shopPanel.refresh?.();
  };
  // 🛥️ 作者 11/29：自己的船在小舖「🎣 釣具」也能買（出發還是在湖畔租船看板）
  let myBoatNm = '';
  let myBoatAll = false; // 三種船都有了
  shopPanel.myBoatName = () => myBoatNm;
  shopPanel.myBoatAll = () => myBoatAll;
  let boatMore = false; // 🛥️ 船收集開了沒（12/13 起）
  onMyBoatChange = (mb, boats, more) => {
    myBoatNm = mb?.nm ?? '';
    if (more != null) boatMore = more;
    if (boats) myBoatAll = BOAT_LIST.every((k) => boats[k.id]) || (!boatMore && Object.keys(boats).length > 0); // 還沒開收集：有一艘就當作買完了（小舖按鈕＝改名字、顏色）
  };
  shopPanel.onMyBoat = async () => {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const info = await net.request('boatInfo', {});
    if (!info?.ok) return hud.toast(t('現在打不開，等一下再試'));
    shopPanel.close?.();
    // 還有沒買的船種：開「買船」；三種都有了：改現在選的那艘
    openMyBoat(info, BOAT_LIST.every((k) => ownedBoats(info)[k.id]) || (!info.more && Object.keys(ownedBoats(info)).length > 0));
  };
  net.on('joined', () => setTimeout(async () => {
    const r = await net.request('boatInfo', {});
    onMyBoatChange(r?.myBoat, r?.boats ?? {}, !!r?.more);
  }, 4000));
  // 🪱 特殊魚餌（作者 11/29）
  shopPanelRef = shopPanel;
  shopPanel.lureBag = lureBag;
  shopPanel.onBuyLure = async (id) => {
    if (await buyLure(id)) shopPanel.refresh?.();
  };
  // 🎣 釣竿收藏（作者 11/29）
  shopPanel.rodPic = (id) => rodPic(id);
  shopPanel.bathPic = (id) => bathPicture(snapshot, id, 0, bathLook(), true); // 🛁 2/1 浴室系列：列表直接放「自己的動物正在泡澡」的圖
  shopPanel.outfitPic = (o) => wigPicture(o.id, isSideBag(o.id) ? 0.75 : o.slot === 'back' ? Math.PI + 0.6 : o.slot === 'hand' ? 1.25 : 0.45, o.slot); // ✋ 12/18 手拿的：從拿包包那一側、靠近一點看 // 👒 小舖造型預覽：穿在小動物身上（背的看背面）
  shopPanel.ownedRods = () => look.rods ?? [];
  shopPanel.curRod = () => look.rod || '';
  // 🧢 釣客造型（作者 11/29）：小舖買，買了直接穿上
  shopPanel.fishWear = () => ({ owned: look.outfits ?? [], wear: look.wear ?? {} });
  shopPanel.ownCols = (o) => ownColsOf(look, o); // 🎨 12/18 這件買了哪幾色
  /** 🔄 12/18 造型預覽可以轉：角度、第幾色 → 照片（同一個角度、顏色拍過就直接拿） */
  const outfitYaw = (o) => (isSideBag(o.id) ? 0.75 : o.slot === 'back' ? Math.PI + 0.6 : o.slot === 'hand' ? 1.25 : o.slot === 'clip' ? -0.6 : 0.45);
  const outfitSpin = (o) => (yaw, c = 0) => wigPicture(c ? `${o.id}~${c}` : o.id, yaw, o.slot);
  shopPanel.onCancel = () => confirmBuy.cancel();
  shopPanel.onFitting = (id) => {
    shopPanel.close();
    if (OUTFIT_BY_ID[id]) lookSlot = OUTFIT_BY_ID[id].slot;
    openWardrobe(id, true);
  }; // 👒 12/23 小舖「造型」＝直接開試衣間
  shopPanel.onBuyOutfit = async (id, wantC = null) => {
    const o = OUTFIT_BY_ID[id];
    if (!o || o.src !== 'fish') return;
    // 🎨 12/18 作者：有顏色的造型一色一買（像家具）：還有沒買的顏色就問要買哪一色，全部都有了才是直接穿
    const owns = o.colors ? ownColsOf(look, o) : [];
    if (look.outfits?.includes(id) && (!o.colors || owns.length >= o.colors.length || (wantC == null && look.wear?.[o.slot] !== id))) {
      await wearOutfit(id);
      return;
    }
    if (o.pearl && (basket.tl_pearl ?? 0) < o.pearl) return hud.toast(t('🫧 還要 {n} 顆珍珠（你有 {h} 顆）：退水時撬牡蠣偶爾撬得到', { n: o.pearl, h: basket.tl_pearl ?? 0 }), 4500); // 🫧 12/18 珍珠項鍊
    let c = 0;
    if (o.colors) {
      const start = wantC != null && !owns.includes(wantC) ? wantC : o.colors.findIndex((_, i) => !owns.includes(i));
      const colors = o.colors.map((cc, i) => ({ id: i, nm: `${t(o.czh?.[i] ?? '')}${owns.includes(i) ? `・${t('已經有了')}` : ''}`, sw: wdSw(o, cc), own: owns.includes(i) }));
      const ok = await confirmBuy.ask({ icon: o.icon, name: t(o.zh), price: o.price, coins: pinecones, colors, look: () => ({}), start, img: outfitSpin(o)(outfitYaw(o), start), spin: outfitSpin(o), yaw: outfitYaw(o), desc: owns.length ? t('🎨 一色一買：已經有 {n} 色，再買一色一樣是原價', { n: owns.length }) : t('🎨 一色一買：先選一個顏色，想要別的顏色之後再買') });
      if (!ok) return;
      c = confirmBuy.color;
    } else if (!(await confirmBuy.ask({ icon: o.icon, name: o.pearl ? `${t(o.zh)}（＋🫧×${o.pearl}）` : t(o.zh), price: o.price, coins: pinecones, img: outfitSpin(o)(outfitYaw(o)), spin: outfitSpin(o), yaw: outfitYaw(o) }))) return;
    const res = await net.request('buyOutfit', { id, c });
    if (res?.basket) basket = res.basket;
    if (!res?.ok) return hud.toast(res?.reason === 'poor' ? t('松果不夠喔') : res?.reason === 'have' ? t('你已經有了') : res?.reason === 'pearl' ? t('🫧 珍珠不夠喔') : res?.reason === 'later' && o.from ? t('{m}/{d} 才開賣，到時候再來買', { m: Number(o.from.slice(5, 7)), d: Number(o.from.slice(8, 10)) }) : t('現在買不了，等一下再試'));
    look.outfits = res.outfits;
    look.wear = res.wear;
    if (res.oc) look.oc = res.oc; // 🎨
    if (res.wearC) look.wearC = res.wearC;
    applyWear();
    if (fishingUI.el.modal.classList.contains('show')) fishingUI.openCreel('outfit');
    audio.sfx('bell');
    hud.toast(t('{icon} 買到{name}了，已經穿上！在「👒 造型」可以換', { icon: o.icon, name: t(o.zh) }), 5000);
  };
  // 🎨 月票調色釣竿（作者 11/29：月票專屬、自己調漸層、有色盤）
  shopPanel.paintSkin = (id = 'paint') => rodSkinOf(id);
  shopPanel.onPaintRod = (id = 'paint', back = null) => {
    const P = PAINT_RODS.find((x) => x.id === id) ?? PAINT_ROD;
    const has = look.rods?.includes(P.id);
    if (!has && !passState.active && !myAuthor) return shopPanel.onNeedPass?.(); // 🪄 作者不用月票
    const cols = [...(look.rodPaints?.[P.id] ?? PAINT_DEFAULT)];
    let which = 0; // 0＝握把那頭、1＝竿尖那頭
    const css = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
    const render = (body) => {
      body.querySelector('#pr-pic').src = rodPic(paintSkin(cols, P.id));
      body.querySelectorAll('[data-end]').forEach((b) => {
        b.classList.toggle('on', Number(b.dataset.end) === which);
        b.querySelector('i').style.background = css(cols[Number(b.dataset.end)]);
      });
      body.querySelector('#pr-bar').style.background = `linear-gradient(90deg, ${css(cols[0])}, ${css(cols[1])})`;
      body.querySelector('#pr-free').value = css(cols[which]);
    };
    const perkTxt = rodPerkLines(P).map(([k, v]) => t(k, v)).join('・');
    modal.open(
      `${P.icon} ${t(P.zh)}`,
      `<div class="pr-wrap">
        <img id="pr-pic" class="pr-pic" alt="">
        <div id="pr-bar" class="pr-bar"></div>
        ${has ? '' : `<div class="pr-free-note">${t('🎨 買了之後，隨時都能免費改顏色（🎒 背包 → 👕 衣櫃 → 🎣 釣竿），月票到期也會保留')}</div>`}
        <div class="pr-ends"><button type="button" data-end="0"><i></i>${t('握把那頭')}</button><button type="button" data-end="1"><i></i>${t('竿尖那頭')}</button></div>
        <div class="pr-palette">${ROD_PALETTE.map((c) => `<button type="button" data-pc="${c}" style="background:${css(c)}"></button>`).join('')}</div>
        <label class="pr-freel">${t('🎨 其他顏色')}<input type="color" id="pr-free"></label>
        <div class="dex-note">${perkTxt}・${t('🎣 釣魚大賽期間沒有加成')}</div>
        <div class="dex-note">${t('🎫 月票版才有：🧵 釣線跟竿子同色・💫 甩竿有光尾巴・🎉 釣到魚亮片爆開（大家都看得到）')}</div>
        <button type="button" class="shop-buy-tent" id="pr-go">${has ? t('💾 存起來') : t('🎨 買下來 🌰 {n}', { n: P.price.toLocaleString() })}</button>
      </div>`,
      (body) => {
        render(body);
        body.querySelectorAll('[data-end]').forEach((b) => b.addEventListener('click', () => ((which = Number(b.dataset.end)), render(body))));
        body.querySelectorAll('[data-pc]').forEach((b) => b.addEventListener('click', () => ((cols[which] = Number(b.dataset.pc)), render(body))));
        body.querySelector('#pr-free').addEventListener('input', (e) => ((cols[which] = parseInt(e.target.value.slice(1), 16)), render(body)));
        body.querySelector('#pr-go').addEventListener('click', async () => {
          if (has) {
            const r = await net.request('rodPaint', { id: P.id, cols });
            if (!r?.ok) return hud.toast(t('沒存成，再試一次吧'));
            look.rodPaints = { ...(look.rodPaints ?? {}), [P.id]: r.cols };
          } else {
            if (!(await confirmBuy.ask({ icon: P.icon, img: rodPic(paintSkin(cols, P.id)), name: t(P.zh), price: P.price, coins: pinecones, desc: `${perkTxt}<br>${t('🎫 月票版才有：🧵 釣線跟竿子同色・💫 甩竿有光尾巴・🎉 釣到魚亮片爆開（大家都看得到）')}<br>${t('🎣 釣魚大賽期間沒有加成')}<br>${t('🎨 買了之後隨時可以免費換顏色；月票到期也會保留')}` }))) return;
            const r = await net.request('buyRod', { id: P.id, cols });
            if (!r?.ok) return hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'needPass' ? t('🎫 這個要有月票才能買') : t('現在買不了，等一下再試'));
            look.rods = r.rods;
            look.rod = r.rod;
            look.rodPaints = { ...(look.rodPaints ?? {}), [P.id]: r.cols };
          }
          applyWear();
          audio.sfx('bell');
          if (back) back(); // 從衣櫃來的：回到衣櫃的釣竿
          else modal.close();
          shopPanel.refresh?.();
          hud.toast(has ? t('🎨 顏色換好了！') : t('🎨 買到{name}了，已經換上！之後在「🎒 背包 → 👕 衣櫃 → 🎣 釣竿」隨時免費改顏色', { name: t(P.zh) }), 4000);
        });
      },
    );
  };
  shopPanel.onBuyRod = async (id) => {
    const r = ROD_SHOP.find((x) => x.id === id);
    if (!r) return;
    if (look.rods?.includes(id)) {
      await pickRod(id);
      return hud.toast(t('🎣 換上了：{name}', { name: t(r.zh) }));
    }
    const perks = rodPerkLines(r).map(([k, v]) => t(k, v)).join('・');
    if (!(await confirmBuy.ask({ icon: r.icon, name: t(r.zh), price: r.price, coins: pinecones, desc: `${perks}<br>${t('🎣 釣魚大賽期間沒有加成')}` }))) return;
    const res = await net.request('buyRod', { id });
    if (!res?.ok) return hud.toast(res?.reason === 'poor' ? t('松果不夠喔') : res?.reason === 'have' ? t('你已經有這支了') : t('現在買不了，等一下再試'));
    look.rods = res.rods;
    look.rod = res.rod;
    applyWear();
    audio.sfx('bell');
    hud.toast(t('🎣 買到{name}了，已經換上！造型 → 🎣 釣竿 可以隨時換回來', { name: t(r.zh) }), 6000);
  };
  // 🎫 作者 11/28：沒有月票的人也能點月票商品「先看樣子」（看了才會想買），視窗裡的按鈕是「🎫 看月票」
  shopPanel.onNeedPass = async (id, kind) => {
    if (!id) {
      hud.toast(t('🎫 這個要有月票才能買'));
      return openPass();
    }
    let info = null;
    try {
      if (kind === 'look') {
        const o = OUTFIT_BY_ID[id];
        const sp = profile?.species ?? 0;
        const lk = { fur: profile?.fur ?? 0, species: sp, tail: profile?.tail || SPECIES_TAIL[sp], ears: profile?.ear || SPECIES_EARS[sp] };
        const img = snapshot(`wear:${id}:${sp}:${lk.fur}:${lk.tail}:${lk.ears}`, () => {
          const ch = new ProceduralFox(lk);
          ch.setOutfit({ [o.slot]: id });
          ch.root.rotation.y = o.slot === 'clip' ? -0.6 : 0.45;
          const g = new THREE.Group();
          g.add(ch.root);
          return g;
        });
        const x = shopPanel.passMonth?.looks?.find((y) => y.id === id);
        info = { icon: o?.icon, name: t(o?.zh ?? ''), img, price: x?.price ?? 0 };
      } else {
        info = shopItemInfo(id, 0);
        const x = shopPanel.passMonth?.furn?.find((y) => y.id === id);
        if (x) info.price = x.price;
      }
    } catch {
      /* 畫不出來就只顯示圖示 */
    }
    if (!info) return openPass();
    const go = await confirmBuy.ask({ ...info, title: t('👀 月票商品'), desc: `🌰 ${info.price}・${t('🎫 有月票就能用松果買，買了永久是你的')}`, yes: t('🎫 看月票') });
    if (go) openPass();
  };
  shopPanel.onOpenPass = () => openPass();
  shopPanel.passInfo = () => ({ active: !!passState?.active, tier: passState?.tier ?? null, days: Math.max(0, Math.ceil(((passState?.until ?? 0) - Date.now()) / 86400000)) });

  // ---------- 👫 好友、💌 密頻、✉️ 聯絡作者 ----------
  let friendView = null; // 'list' | { hid } | 'support'（收到新訊息時重畫用）
  const fmtTime = (at) => new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(at));
  const setFriendBadge = (b) => social.setBadge((b?.dm ?? 0) + (b?.req ?? 0)); // 作者回信 12/27 起亮在 📬 我的信箱
  net.on('socialBadge', setFriendBadge);
  // 👫 11/09 玩家建議：邀請、分享、營火之約成功後，問要不要加對方好友（兩邊都按就直接成為好友）
  // 👥 同一個人在別的視窗（或別的裝置）打開了營地：這個視窗先暫停，避免同一個人出現兩隻
  net.on('dupLogin', () => hud.toast(t('👥 你在別的視窗打開了營地，這裡先暫停。要回來玩就重新整理這一頁'), 15000));
  net.on('friendSuggest', ({ name, hid, role } = {}) => {
    if (!hid) return;
    const text = role === 'ref' ? t('🎉 <b>{name}</b> 來營地了！加好友？', { name: escapeHtml(name ?? '') }) : t('👋 <b>{name}</b> 邀你來的，加好友？', { name: escapeHtml(name ?? '') });
    setTimeout(() => sharePop(text, null, () => addFriend({ hid }), t('＋ 加好友'), 20000), 3000);
  });
  const friendErr = (r) =>
    ({ notFound: t('找不到這個玩家編號'), self: t('這是你自己喔'), already: t('你們已經是好友了'), full: t('好友已經滿 100 位了'), tooFast: t('慢慢來 🙂'), notFriend: t('要互相加好友才能密頻'), short: t('多寫幾個字吧'), tooMany: t('今天已經寄很多封了，作者看到會回你'), offline: t('還沒連上伺服器'), muted: t('🔇 你暫時不能說話') })[r?.reason] ?? t('沒有成功，再試一次');
  async function addFriend(data) {
    if (!net.online) return hud.toast(t('還沒連上伺服器'));
    const r = await net.request('friendAdd', data);
    if (!r?.ok) return hud.toast(friendErr(r));
    audio.sfx('bell');
    hud.toast(r.now ? t('👫 你和 {name} 成為好友了！', { name: r.name ?? '' }) : t('👫 已經送出好友邀請，等對方同意'));
    if (friendView === 'list') openFriends();
  }
  async function openFriends() {
    if (!net.online) return hud.toast(t('連上伺服器才能用好友'));
    const r = await net.request('friendList');
    if (!r?.ok) return hud.toast(t('還沒連上伺服器'));
    friendView = 'list';
    setFriendBadge(r.badge);
    const known = new Set(r.known ?? []);
    const here = [...remotes.players.values()].filter((p) => !p.npc && p.name && !known.has(p.id));
    const reqs = r.reqs.map((q) => `<div class="craft-row"><div class="craft-info"><b>👋 ${escapeHtml(q.name)}</b><small>${t('想加你好友')}</small></div><button type="button" class="mini-btn" data-acc="${q.hid}">${t('同意')}</button><button type="button" class="mini-btn ghost" data-rej="${q.hid}">${t('拒絕')}</button></div>`).join('');
    // 11/09 作者：聊過的也不用一直顯示最後一句（會越來越多）→ 全部改小方塊，點名字再看紀錄。
    // 有未讀＝右上角紅點＋數字、排最前面；等對方同意的照舊用一行放最上面（要處理）
    const pending = r.friends.filter((f) => !f.mutual);
    const mutual = r.friends
      .filter((f) => f.mutual)
      .map((f, i) => ({ f, i }))
      .sort((a, b) => (b.f.unread ? 1 : 0) - (a.f.unread ? 1 : 0) || (b.f.online ? 1 : 0) - (a.f.online ? 1 : 0) || (b.f.last?.at ?? 0) - (a.f.last?.at ?? 0) || a.i - b.i)
      .map((x) => x.f);
    // 📍 作者 11/30：好友現在在哪裡（對方有開「分享位置」才看得到）
    const ROOM_ZH = { forest_main: '中央大營火', tent_focus: '專注帳篷', treehouse_music: '森林樹屋', lake_dock: '湖畔碼頭', tent_social: '交流帳篷', campground: '帳篷營地', mist_forest: '迷霧森林', maze: '迷霧迷宮', onsen: '溫泉谷' };
    const locTxt = (l) =>
      !l
        ? ''
        : l.r === 'home'
          ? t(l.own ? '📍 在自己的帳篷' : '📍 在朋友的帳篷')
          : `📍 ${t(ROOM_ZH[l.r] ?? '')}${l.r === 'campground' ? ` ${t('{z} 區', { z: zoneName(l.z) })}` : ''}${l.ch && l.ch !== net.ch ? `・${t('分流 {n}', { n: l.ch })}` : ''}`;
    // 👫 12/9 作者「像 LINE 好友那樣的清單」：頭像、名字、最後一句、時間、未讀數字（ui/dmView.js friendRowHtml）
    const tagsOf = (f) => [f.loc ? locTxt(f.loc) : '', f.plot ? `🏕️ ${plotName(f.plot)}` : '', !f.online && f.away >= 1 ? (f.away >= 30 ? t('💤 很久沒來了') : t('💤 {n} 天沒來', { n: f.away })) : ''].filter(Boolean);
    // ☰ 清單／▦ 方塊 兩種可以切換（作者 12/9；記在這台裝置）
    const grid = frViewMode() === 'grid';
    for (const f of mutual) if (f.staff && f.name === '🪄 營地作者') f.name = t('🪄 營地作者'); // 💬 12/9 作者私訊（平常是作者遊戲裡的名字）
    const one = grid ? friendChipHtml : friendRowHtml;
    const fr =
      pending.map((f) => one({ ...f, last: null }, tagsOf(f), t('⏳ 等對方同意'))).join('') +
      mutual.map((f) => one(f, tagsOf(f), grid ? '' : f.online ? t('🟢 在線上，打聲招呼吧') : t('還沒聊過，點一下打招呼'))).join('');
    modal.open(
      t('👫 好友'),
      `<div class="dex-note">${t('🆔 我的玩家編號：{id}', { id: `<b class="gift-id-inline">${r.code}</b>` })}</div>
      ${cnyRed.friendNote()}
      ${reqs ? `<div class="dex-note">${t('📮 好友邀請')}</div>${reqs}` : ''}
      <div class="fr-head"><span class="dex-note">${t('💌 我的好友（互相加好友才能密頻，對方不在線上也會留著）')}</span>${fr ? `<span class="fr-view"><button type="button" data-frview="list" class="${grid ? '' : 'on'}" title="${t('☰ 清單')}">☰</button><button type="button" data-frview="grid" class="${grid ? 'on' : ''}" title="${t('▦ 方塊')}">▦</button></span>` : ''}</div>
      ${fr ? `<div class="${grid ? 'fr-chips' : 'fr-lines'}">${fr}</div>` : `<div class="dex-note">${t('還沒有好友，從下面加一位吧')}</div>`}
      <div class="dex-note">${t('＋ 加好友')}</div>
      ${here.length ? `<div class="fr-here">${here.map((p) => `<button type="button" class="mini-btn" data-add="${p.id}">＋ ${escapeHtml(p.name)}</button>`).join('')}</div>` : `<div class="dex-note">${known.size && remotes.players.size ? t('這裡的人都加過了，也可以輸入對方的玩家編號') : t('這裡現在沒有別人，可以輸入對方的玩家編號')}</div>`}
      <div class="fr-add"><input class="join-input" id="fr-hid" maxlength="24" placeholder="${t('輸入對方的玩家編號')}" /><button type="button" class="mini-btn" id="fr-hid-go">${t('加好友')}</button></div>
      <div class="yard-opts"><button type="button" class="mini-btn${r.locOn ? '' : ' ghost'}" id="fr-loc">${r.locOn ? t('📍 讓好友看到我在哪：開') : t('📍 讓好友看到我在哪：關')}</button><button type="button" class="mini-btn" id="fr-support">${t('✉️ 聯絡作者')}</button></div>`,
      (body) => {
        const inp = body.querySelector('#fr-hid');
        inp.addEventListener('keydown', (e) => e.stopPropagation());
        body.querySelector('#fr-hid-go').addEventListener('click', () => inp.value.trim() && addFriend({ hid: inp.value.trim() }));
        for (const b of body.querySelectorAll('[data-add]')) b.addEventListener('click', () => addFriend({ sid: b.dataset.add }));
        for (const b of body.querySelectorAll('[data-acc]'))
          b.addEventListener('click', async () => {
            await net.request('friendAnswer', { hid: b.dataset.acc, ok: true });
            audio.sfx('bell');
            openFriends();
          });
        for (const b of body.querySelectorAll('[data-rej]'))
          b.addEventListener('click', async () => {
            await net.request('friendAnswer', { hid: b.dataset.rej, ok: false });
            openFriends();
          });
        for (const row of body.querySelectorAll('[data-chat]')) row.addEventListener('click', () => openDm(row.dataset.chat));
        for (const b of body.querySelectorAll('[data-frview]')) b.addEventListener('click', () => b.classList.contains('on') || (setFriendView(b.dataset.frview), openFriends()));
        body.querySelector('#fr-support').addEventListener('click', openSupport);
        body.querySelector('#fr-loc').addEventListener('click', async () => {
          const q = await net.request('locShare', { on: !r.locOn });
          if (!q?.ok) return;
          hud.toast(q.on ? t('📍 好友現在看得到你在哪個地方了') : t('📍 已關閉：好友看不到你在哪裡'), 3000);
          openFriends();
        });
      },
    );
  }
  async function openDm(hid, focus = false) {
    const r = await net.request('dmHistory', { hid });
    if (!r?.ok) return hud.toast(t('找不到這位好友'));
    friendView = { hid };
    setFriendBadge(r.badge);
    const msgs = dmListHtml(r.msgs, r.name);
    if (r.staff && r.name === '🪄 營地作者') r.name = t('🪄 營地作者');
    modal.open(
      `💌 ${r.name}`,
      `<div class="dm-top"><button type="button" class="mini-btn ghost" id="dm-back">‹ ${t('好友')}</button><small>${r.staff ? t('🛠️ 這是營地作者，可以直接回覆') : `${r.online ? t('🟢 在線上') : t('⚪ 不在線上，下次上線會看到')}・${r.hid}`}</small>${r.plot ? `<button type="button" class="mini-btn" id="dm-visit">${t('🏕️ 去他家（{p}）', { p: plotName(r.plot) })}</button>` : ''}</div>
      <div class="dm-list" id="dm-list">${msgs || `<div class="dex-note">${r.mutual ? t('打聲招呼吧 👋') : t('⏳ 對方還沒同意好友邀請，同意後才能密頻')}</div>`}</div>
      ${r.mutual ? `<div class="dm-bar">${r.staff ? '' : `<button type="button" class="dm-gift" id="dm-gift" title="${t('🎁 送禮')}" aria-label="${t('🎁 送禮')}">🎁</button>`}${dmEmojiBtn()}<input class="dm-in" id="dm-text" maxlength="200" placeholder="${t('想說的話（200 字內）')}" enterkeyhint="send" /><button type="button" class="dm-send" id="dm-send" aria-label="${t('送出')}">➤</button></div>` : ''}
      ${r.staff ? '' : `<div class="dm-tools">${r.mutual ? cnyRed.baiBtn(hid) : ''}${r.mutual ? `<button type="button" class="mini-btn${r.locAll && r.locTo ? '' : ' ghost'}" id="dm-loc">${!r.locAll ? t('📍 位置分享全部關閉中') : r.locTo ? t('📍 他看得到我在哪：開') : t('📍 他看得到我在哪：關')}</button>` : ''}${r.mutual && !r.fr ? `<button type="button" class="mini-btn" id="dm-add">${t('＋ 加好友')}</button>` : ''}<button type="button" class="mini-btn ghost" id="dm-del">${r.mutual && !r.fr ? t('從清單移除') : t('刪除好友')}</button><button type="button" class="mini-btn ghost" id="dm-block">${t('🚫 封鎖')}</button></div>`}`,
      (body) => {
        const list = body.querySelector('#dm-list');
        list.scrollTop = list.scrollHeight;
        // 🌐 密頻也自動翻譯（11/08 作者）：對方用別國語言寫的，下面多一行翻譯；只翻最近 20 則，跟聊天框的 🌐 開關一起
        addDmTranslations(list, translateChat, 20);
        bindDmCopy(list, (s) => hud.toast(s, 1800)); // 📋 12/9 點泡泡可以複製
        friendView.name = r.name;
        body.querySelector('#dm-back').addEventListener('click', openFriends);
        const inp = body.querySelector('#dm-text');
        if (focus) inp?.focus();
        bindDmEmoji(body, inp); // 😊 12/12 密頻表情符號（ui/dmEmoji.js）
        const send = async () => {
          const text = inp.value.trim();
          if (!text) return;
          const res = await net.request('dmSend', { hid, text });
          if (!res?.ok) return hud.toast(friendErr(res));
          inp.value = '';
          openDm(hid, true); // 送出後輸入框繼續可以打字
        };
        inp?.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.isComposing) send();
        });
        body.querySelector('#dm-send')?.addEventListener('click', send);
        body.querySelector('#dm-gift')?.addEventListener('click', () => openGiftPick(hid, r.name));
        cnyRed.bindBai(body, hid, r.name, () => openDm(hid)); // 🧧 拜年
        body.querySelector('#dm-visit')?.addEventListener('click', () => (modal.close(), teleportToPlot(r.plot.z, r.plot.n))); // 12/5 作者：原本只送到那一區的營地門口 → 直接到他家門口
        const drop = async (block) => {
          if (!confirm(block ? t('封鎖 {name}？封鎖後他不能再加你好友、密你', { name: r.name }) : r.mutual && !r.fr ? t('把 {name} 從清單移除？（有新訊息會再出現）', { name: r.name }) : t('刪除好友 {name}？', { name: r.name }))) return;
          const q = await net.request('friendRemove', { hid, block });
          if (!q?.ok) return hud.toast(t('沒有成功，再試一次'));
          modal.close();
          openFriends();
        };
        body.querySelector('#dm-loc')?.addEventListener('click', async () => {
          if (!r.locAll) return hud.toast(t('你在好友列表把位置分享全部關掉了，先到那裡打開'), 4000);
          const q = await net.request('locFriend', { hid, on: !r.locTo });
          if (!q?.ok) return;
          hud.toast(q.on ? t('📍 {name} 看得到你在哪了', { name: r.name }) : t('📍 {name} 看不到你在哪了', { name: r.name }), 3000);
          openDm(hid);
        });
        body.querySelector('#dm-add')?.addEventListener('click', () => addFriend({ hid }));
        body.querySelector('#dm-del')?.addEventListener('click', () => drop(false));
        body.querySelector('#dm-block')?.addEventListener('click', () => drop(true));
      },
    );
  }
  /** 🎁 送禮給好友：選分類 → 點東西送 1 個 */
  async function openGiftPick(hid, name, cat = 'gather') {
    const info = await net.request('friendGiftInfo', { hid });
    if (!info?.ok) return hud.toast(t('沒有成功，再試一次'));
    const cats = info.fr ? GIFT_CATS : GIFT_CATS.filter((c) => c.id === 'dish'); // 🪄 還不是好友（作者私訊過的人）：只能送料理
    if (!info.fr) cat = 'dish';
    // 自己身上能送的東西
    const own = [];
    if (cat === 'dish') for (const [id, n] of Object.entries(dishes ?? {})) n > 0 && own.push({ id, n });
    else if (cat === 'furn')
      for (const [id, n] of Object.entries(myHome?.inv ?? {})) {
        if (!(n > 0)) continue;
        // 🪑 家裡擺了幾個：只能送收在背包的那些；🎨 每個顏色分開一行（11/29 起有配色的也能送，顏色跟著過去）
        for (const v of furVariants(id)) own.push({ id, c: v.c, n: v.n, placed: v.n - v.spare, spare: v.spare });
      }
    else if (cat === 'fish' || cat === 'tool') own.push(...(info.own?.[cat] ?? [])); // 🐟🎣 12/20 保冷箱的魚、魚餌、調味料（伺服器給的）
    else for (const [id, n] of Object.entries(basket ?? {})) n > 0 && basketCat(id) === cat && own.push({ id, n });
    const rows = own
      .map((o) => ({ ...o, g: giftInfo(cat, o.id) }))
      .filter((o) => o.g)
      .sort((a, b) => a.g.value - b.g.value)
      .map((o) => {
        const tooMuch = cat !== 'dish' && o.g.value > info.left; // 🍲 料理不算額度（作者 11/28）
        const furn = o.spare != null;
        const passC = furn && !!ALL_COLORS[o.c]?.pass; // 🎫 月票限定配色：不能送
        const note = passC ? `<small class="gf-placed">${t('🎫 月票限定配色不能送')}</small>` : furn && o.placed ? `<small class="gf-placed">${t('🏠 家裡擺了 {n} 個', { n: o.placed })}・${t('可以送 {n} 個', { n: o.spare })}</small>` : '';
        const none = furn && o.spare <= 0;
        return `<div class="craft-row"><i class="dex-emoji">${giftIcon(cat, o.id, o.g.icon)}</i><div class="craft-info"><b>${t(o.g.zh)}${colorTag(o.c)} ×${o.n}</b><small>${t('價值 {v} 🌰', { v: o.g.value })}</small>${cat === 'dish' ? fxTag(o.id) : ''}${note}</div><button type="button" class="mini-btn" data-give="${o.id}" data-c="${o.c ?? 0}" ${tooMuch || none || passC ? 'disabled' : ''}>${passC ? t('不能送') : none ? t('都擺在家裡了') : t('送出')}</button></div>`;
      })
      .join('');
    const block = !info.account
      ? t('🔒 要先按上面「👤 存檔」建立帳號，才能送禮')
      : info.age < GIFT_MIN_DAYS
        ? t('🔒 玩滿 {d} 天才能送禮（還差 {n} 天）', { d: GIFT_MIN_DAYS, n: GIFT_MIN_DAYS - info.age })
        : '';
    modal.open(
      t('🎁 送禮給 {name}', { name }),
      `<div class="dm-top"><button type="button" class="mini-btn ghost" id="gf-back">‹ ${t('回到密頻')}</button></div>
      <div class="dex-note">${cat === 'dish' ? t('🍲 料理不算進每天收禮的額度，想送幾道都可以（你每天最多送 20 次）') : t('{name} 今天還可以收 <b>{n}</b> 🌰 價值的禮物（每人每天最多 {cap}，料理不算）', { name: escapeHtml(name), n: info.left, cap: info.cap ?? GIFT_DAILY_CAP })}</div>
      ${block ? `<div class="dex-note gift-block">${block}</div>` : ''}
      <div class="shop-cats">${cats.map((c) => `<button type="button" data-gcat="${c.id}" class="${c.id === cat ? 'on' : ''}">${c.icon} ${t(c.zh)}</button>`).join('')}</div>
      ${cat === 'furn' && !info.tent ? `<div class="dex-note">${t('對方還沒有帳篷，家具先不能送')}</div>` : rows || `<div class="dex-note">${t('這一類你現在沒有東西可以送')}</div>`}`,
      (body) => {
        body.querySelector('#gf-back').addEventListener('click', () => openDm(hid));
        for (const b of body.querySelectorAll('[data-gcat]')) b.addEventListener('click', () => openGiftPick(hid, name, b.dataset.gcat));
        for (const b of body.querySelectorAll('[data-give]')) {
          if (block) b.disabled = true;
          b.addEventListener('click', async () => {
            const g = giftInfo(cat, b.dataset.give);
            const c = Number(b.dataset.c) || 0;
            if (!(await confirmBuy.ask({ icon: '🎁', img: giftPic(cat, b.dataset.give), name: t('送 {icon} {item} 給 {name}', { icon: g.icon, item: t(g.zh) + colorTag(c), name }), price: 0, desc: t('送出去就會從你的身上拿走喔'), title: t('🎁 要送這個嗎？'), yes: t('送出'), qty: giftQty(cat, g, giftHave(cat, b.dataset.give, c, info), info.left) }))) return openGiftPick(hid, name, cat);
            const sentN = confirmBuy.qty;
            const res = await net.request('giftSend', { hid, cat, id: b.dataset.give, n: sentN, c });
            if (!res?.ok) {
              hud.toast(
                ({
                  account: t('要先建立帳號才能送禮'),
                  young: t('玩滿 {d} 天才能送禮（還差 {n} 天）', { d: GIFT_MIN_DAYS, n: res?.days ?? 1 }),
                  placed: t('這件擺在家裡，要先收起來才能送'),
                  passColor: t('🎫 月票限定配色不能送'),
                  cap: t('{name} 今天收的禮物已經夠多了，明天再送吧 🎁', { name }),
                  sendMax: t('今天已經送很多次了，明天再送吧'),
                  noTent: t('對方還沒有帳篷，家具先不能送'),
                  notFriend: t('要互相加好友才能送禮'),
                  tooFast: t('慢慢來 🙂'),
                  full: t('{name} 那邊放不下了（滿了）', { name }),
                  none: t('你身上的不夠喔'),
                })[res?.reason] ?? t('沒有成功，再試一次'),
                4000,
              );
              return openGiftPick(hid, name, cat);
            }
            basket = res.basket ?? basket;
            dishes = res.dishes ?? dishes;
            if (res.home) setMyHome(res.home);
            if (cat === 'fish' || cat === 'tool') {
              // 🐟🎣 12/20 魚、魚餌、調味料：保冷箱、魚餌背包重新讀一次
              loadPot();
              net.request('lureInfo', {}).then(setLure);
            }
            audio.sfx('bell');
            hud.toast(t('🎁 送給 {name} 了：{icon} {item}', { name, icon: g.icon, item: `${t(g.zh)}${colorTag(c)} ×${sentN}` }), 4000);
            openDm(hid);
          });
        }
      },
    );
  }
  net.on('giftGot', (g) => {
    basket = g.basket ?? basket;
    dishes = g.dishes ?? dishes;
    if (g.home) setMyHome(g.home);
    if (g.cat === 'fish' || g.cat === 'tool') {
      loadPot(); // 🐟🎣 12/20 收到魚、魚餌、調味料
      net.request('lureInfo', {}).then(setLure);
    }
    audio.sfx('bell');
    hud.toast(t('🎁 {name} 送你 {icon} {item} ×{n}！', { name: g.name, icon: g.icon, item: t(g.zh) + colorTag(g.c), n: g.n }), 6000);
  });
  /** pre：'abroad'＝從月票頁來（非台灣玩家），先幫他選好「付款、月票」、寫好第一句 */
  async function openSupport(pre) {
    if (!net.online) return hud.toast(t('連上伺服器才能聯絡作者'));
    const r = await net.request('supportList');
    if (!r?.ok) return hud.toast(t('還沒連上伺服器'));
    friendView = 'support';
    setFriendBadge(r.badge);
    const past = r.list.map((x) => `<div class="sup-item"><div>🙋 ${escapeHtml(x.t)}<small>${fmtTime(x.at)}</small></div>${x.re ? `<div class="sup-re">🛠️ ${t('作者回覆：')}${escapeHtml(x.re)}<small>${fmtTime(x.reAt)}</small></div>` : `<div class="sup-wait">${t('⏳ 作者還沒回覆，回覆後你會收到通知')}</div>`}</div>`).join('');
    modal.open(
      t('✉️ 聯絡作者'),
      `<div class="dex-note">${t('遊戲建議、遇到的 bug、付款問題寫在這裡，會自動附上你的玩家編號（{id}）。', { id: r.code })}</div>
      <div class="sup-rule">${t('⚠️ 這裡是寄給作者的信箱，不是聊天室。跟遊戲無關的留言（聊天、交朋友、亂打字、廣告）作者會直接刪除；一直亂寄會暫停寄信。')}</div>
      <div class="sup-rule">${t('💡 每一封建議作者都會看，但會視情況參考，不是每個建議都會採用，也不一定會一一回覆，謝謝你的理解！')}</div>
      <div class="dex-note">${t('① 先選要寄哪一種：')}</div>
      <div class="yard-opts sup-cats">${[
        ['bug', t('🐛 遇到 bug')],
        ['idea', t('💡 遊戲建議')],
        ['pay', t('💳 付款、月票')],
        ['other', t('❓ 其他遊戲問題')],
      ]
        .map(([k, v]) => `<button type="button" class="mini-btn ghost" data-supcat="${k}">${v}</button>`)
        .join('')}</div>
      <div class="dex-note">${t('② 寫下內容：')}</div>
      <textarea class="join-input sup-text" id="sup-text" maxlength="300" rows="4" placeholder="${t('例：在湖邊釣魚時畫面卡住了')}"></textarea>
      <div class="sup-confirm" id="sup-confirm" hidden>
        <b>${t('📮 寄出前確認一下')}</b>
        <div>${t('這封信是遊戲的建議或問題嗎？作者只會回覆跟遊戲有關的信，其他的會被刪掉。')}</div>
        <div>${t('建議作者會視情況參考，不是全部都會採用喔。')}</div>
        <div class="yard-opts"><button type="button" class="mini-btn" id="sup-yes">${t('是，寄出')}</button><button type="button" class="mini-btn ghost" id="sup-no">${t('回去修改')}</button></div>
      </div>
      <div class="yard-opts" id="sup-btns"><button type="button" class="mini-btn" id="sup-send">${t('寄出')}</button><button type="button" class="mini-btn ghost" id="sup-back">‹ ${t('好友')}</button></div>
      ${past ? `<div class="dex-note">${t('我寄過的')}</div>${past}` : ''}`,
      (body) => {
        const ta = body.querySelector('#sup-text');
        ta.addEventListener('keydown', (e) => e.stopPropagation());
        body.querySelector('#sup-back').addEventListener('click', openFriends);
        // ✉️ 作者 11/29「聯絡作者有人亂留言」：先選類別、寄出前跳一個確認視窗
        let cat = '';
        body.querySelectorAll('[data-supcat]').forEach((btn) =>
          btn.addEventListener('click', () => {
            cat = btn.dataset.supcat;
            body.querySelectorAll('[data-supcat]').forEach((x) => x.classList.toggle('ghost', x !== btn));
          }),
        );
        if (pre === 'reply') setTimeout(() => body.querySelector('.sup-re')?.closest('.sup-item').scrollIntoView({ block: 'center' }), 60); // 🛠️ 直接看到作者的回覆
        if (pre === 'abroad') {
          body.querySelector('[data-supcat="pay"]').click();
          ta.value = t('我不在台灣，想買月票。我在：');
          ta.scrollIntoView({ block: 'center' });
        }
        const conf = body.querySelector('#sup-confirm');
        const btns = body.querySelector('#sup-btns');
        body.querySelector('#sup-send').addEventListener('click', () => {
          if (!cat) return hud.toast(t('先選要寄哪一種（bug、建議、付款、其他遊戲問題）'));
          if (ta.value.trim().length < 5) return hud.toast(t('多寫一點，作者才看得懂（至少 5 個字）'));
          conf.hidden = false;
          btns.hidden = true;
        });
        body.querySelector('#sup-no').addEventListener('click', () => {
          conf.hidden = true;
          btns.hidden = false;
          ta.focus();
        });
        body.querySelector('#sup-yes').addEventListener('click', async () => {
          conf.hidden = true;
          btns.hidden = false;
          const res = await net.request('supportSend', { text: ta.value, cat });
          if (!res?.ok)
            return hud.toast(
              res?.reason === 'tooFast'
                ? t('一分鐘只能寄一封，等一下再寄')
                : res?.reason === 'supBan'
                  ? t('你暫時不能寄信給作者（{d} 之後可以再寄）', { d: new Date(res.until).toLocaleDateString() })
                  : res?.reason === 'tooMany'
                    ? t('今天已經寄了 5 封，明天再寄')
                    : res?.reason === 'short'
                      ? t('多寫一點，作者才看得懂（至少 5 個字）')
                      : res?.reason === 'cat'
                        ? t('先選要寄哪一種（bug、建議、付款、其他遊戲問題）')
                        : friendErr(res),
            );
          audio.sfx('bell');
          hud.toast(t('✉️ 寄出了！作者回覆後你會收到通知'));
          openSupport();
        });
      },
    );
  }
  net.on('dm', ({ hid, name, t: text, at, g }) => {
    if (hid === 'staff' && name === '🪄 營地作者') name = t('🪄 營地作者'); // 💬 12/9 作者從後台私訊
    // 💌 作者 11/18：密頻視窗開著時，對方回話只把新訊息加在最下面，不整個重畫（不然正在打的字會不見）
    const dmList = modal.isOpen && friendView?.hid === hid && document.getElementById('dm-list');
    if (dmList) {
      dmList.querySelector('.dex-note')?.remove();
      const nearBottom = dmList.scrollHeight - dmList.scrollTop - dmList.clientHeight < 60;
      const el = appendDm(dmList, { t: text, at: at ?? Date.now(), g }, friendView.name ?? name);
      if (nearBottom) dmList.scrollTop = dmList.scrollHeight;
      audio.sfx('tap');
      addDmTranslations(dmList, translateChat, 1, [el]);
      net.request('dmHistory', { hid }).catch(() => {}); // 標成已讀（好友按鈕的紅點）
      return;
    }
    if (g || text === HB_DM) return; // 🎁 送禮、🧧 拜年另外有提示，不跳兩次
    audio.sfx('tap');
    hud.toast(t('💌 {name}：{text}', { name, text: text.length > 30 ? `${text.slice(0, 30)}⋯` : text }), 5000);
  });
  net.on('friendReq', ({ name }) => {
    hud.toast(t('👋 {name} 想加你好友，按左下角「👫 好友」看看', { name }), 6000);
    if (modal.isOpen && friendView === 'list') openFriends();
  });
  net.on('friendNew', ({ name }) => {
    audio.sfx('bell');
    hud.toast(t('👫 你和 {name} 成為好友了！可以密頻囉', { name }), 5000);
    if (modal.isOpen && friendView === 'list') openFriends();
  });
  net.on('supportReply', () => {
    audio.sfx('bell');
    hud.toast(t('🛠️ 作者回覆你的來信了！點右上角的 📬 看看'), 7000);
    if (modal.isOpen && friendView === 'support') openSupport();
  });

  // ---------- 🎵 帳篷裡的小功能家具（按 E） ----------
  async function openFridge(mine) {
    const info = net.online ? await net.request('fridgeInfo') : null;
    const box = info?.fridge;
    const boxName = box ? `${DISH_BY_ID[box.dish]?.icon ?? ''} ${dishName(DISH_BY_ID[box.dish], t)}` : '';
    if (!mine) {
      const btn = !box ? `<div class="dex-note">${t('冰箱裡空空的')}</div>` : box.took ? `<div class="dex-note">${t('今天已經拿過一份了')}</div>` : `<div class="yard-opts"><button type="button" class="mini-btn" id="fr-take">${t('😋 拿一份{icon} {name}（還有 {n} 份）', { icon: DISH_BY_ID[box.dish]?.icon ?? '', name: dishName(DISH_BY_ID[box.dish], t), n: box.n })}</button></div>`;
      return modal.open(t('🧊 小冰箱'), `<div class="dex-note">${t('主人放進冰箱的料理，來玩的客人每天可以拿一份')}</div>${btn}`, (body) => {
        body.querySelector('#fr-take')?.addEventListener('click', async () => {
          const r = await net.request('picnicTake', { where: 'fridge' });
          modal.close();
          if (r?.ok) {
            dishes = r.dishes;
            audio.sfx('bell');
            hud.toast(t('😋 拿到一份{icon} {name}！到「📖 圖鑑 → 🍲 料理」可以吃', { icon: DISH_BY_ID[r.dish]?.icon ?? '', name: dishName(DISH_BY_ID[r.dish], t) }), 5000);
          } else hud.toast(r?.reason === 'took' ? t('今天已經拿過一份了') : t('冰箱裡的料理被拿完了'));
        });
      });
    }
    const mineDishes = ownedDishes(dishes);
    modal.open(
      t('🧊 我的小冰箱'),
      `<div class="dex-note">${t('放進冰箱的料理，來玩的客人每天可以拿一份（同一種最多 5 份）')}</div>
      <div class="dex-note">${box ? t('冰箱裡有 {n} 份{name}', { n: box.n, name: boxName }) : t('冰箱裡空空的')}</div>
      <div class="yard-opts"><button type="button" class="mini-btn" id="fr-cook">${t('🍲 看我的料理（可以吃）')}</button>${box ? `<button type="button" class="mini-btn" id="fr-back">${t('↩️ 把冰箱裡的拿回來')}</button>` : ''}</div>
      ${mineDishes.map((d) => `<div class="craft-row"><i class="dex-emoji">${dishIcon(d)}</i><div class="craft-info"><b>${dishName(d, t)} ×${dishes[d.id]}</b></div><button type="button" class="mini-btn" data-put="${d.id}">${t('放一份')}</button></div>`).join('')}`,
      (body) => {
        body.querySelector('#fr-cook').addEventListener('click', () => {
          modal.close();
          fishingUI.openCreel('cook');
        });
        body.querySelector('#fr-back')?.addEventListener('click', async () => {
          const r = await net.request('fridgeBack');
          if (r?.ok) {
            dishes = r.dishes;
            audio.sfx('tap');
            openFridge(true);
          }
        });
        for (const b of body.querySelectorAll('[data-put]')) {
          b.addEventListener('click', async () => {
            const r = await net.request('picnicPut', { id: b.dataset.put, where: 'fridge' });
            if (r?.ok) {
              dishes = r.dishes;
              audio.sfx('bell');
              hud.toast(t('🧊 放進冰箱了（裡面 {n} 份）', { n: r.n }));
              openFridge(true);
            } else hud.toast(r?.reason === 'other' ? t('冰箱裡已經有別的料理，等大家拿完或先拿回來') : r?.reason === 'full' ? t('冰箱已經放滿 5 份了') : t('沒有放成功'));
          });
        }
      },
    );
  }
  /** 🪑 家具小互動用的小語、占卜（11/07） */
  const BOOK_LINES = ['今天也辛苦了，坐下來休息一下吧', '慢慢來，比較快', '星星不會因為你走得慢就不等你', '泡一杯熱茶，什麼事都會好一點', '今天的你，已經很棒了', '火光暖暖的，心也暖暖的', '累了就停下來，聽聽風的聲音', '好好吃飯，好好睡覺', '明天又是新的一天', '有朋友在身邊真好'];
  const FORTUNES = ['大吉：今天會遇到好事 ✨', '中吉：多喝水，心情會很好 💧', '小吉：適合跟朋友聊聊天 💬', '吉：釣魚會有好運 🎣', '末吉：慢慢來就會順利 🐢', '大吉：適合烤一個完美棉花糖 🍡'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const popEmoji = (e) => {
    bubbles.show('self', e, { emoji: true });
    net.emoji(e);
  };
  starGaze = createStarGaze({ renderer, world: forest.world, input, audio, net, room: () => roomMgr?.current?.id }); // 🔭 12/29 燈塔望遠鏡看星星
  diceParty = createDiceParty({ scene, home: rooms.home, player, actions, remotes, bubbles, audio, net, room: () => roomMgr?.current?.id, myName: () => myName || profile.name }); // 🎲 12/29 桌遊組：坐旁邊就玩起來
  const hotpot = createHotpot({ actions, bubbles, audio, net, remotes, player, home: rooms.home, tipOnce }); // 🍲 12/29 大圓桌火鍋：坐著按 F 涮一口
  // ---------- 🍽️ 餐桌請客（11/14）：主人擺料理、客人坐下吃一份（每人每天一份） ----------
  function openDine(cell, mine, seated) {
    const h = homeRoom.home;
    const list = h?.dine?.[`${cell.x},${cell.z}`] ?? [];
    const tb = stackAt(h?.items, cell.x, cell.z).map((it) => CATALOG_BY_ID[it.i]).find((f) => f?.dine);
    if (!tb) return;
    const plates = list.map((d) => `<span class="dine-plate">${dishIcon(DISH_BY_ID[d])}<small>${dishName(DISH_BY_ID[d], t)}</small></span>`).join('') + '<span class="dine-plate empty">🍽️</span>'.repeat(Math.max(0, tb.dine - list.length));
    if (!mine) {
      if (!list.length) return hud.toast(t('餐桌上還沒有料理，下次再來看看 🍽️'));
      if (!seated) return hud.toast(t('🪑 坐到椅子上，按 E 就能吃'));
      return dineEat(cell);
    }
    const mineDishes = ownedDishes(dishes);
    const full = list.length >= tb.dine;
    modal.open(
      t('🍽️ {name}', { name: t(tb.zh) }),
      `<div class="dine-row">${plates}</div>
      <div class="dex-note">${t('擺上去的料理，來玩的朋友坐下就能吃一份（每人每天一份）；朋友吃了你會拿到 1 顆松果')}</div>
      ${list.length ? `<div class="yard-opts"><button type="button" class="mini-btn ghost" id="dine-back">${t('↩️ 全部拿回來')}</button></div>` : ''}
      ${full ? `<div class="dex-note">${t('桌上擺滿了')}</div>` : mineDishes.length ? mineDishes.map((d) => `<div class="craft-row"><i class="dex-emoji">${dishIcon(d)}</i><div class="craft-info"><b>${dishName(d, t)} ×${dishes[d.id]}</b></div><button type="button" class="mini-btn" data-dput="${d.id}">${t('擺上桌')}</button></div>`).join('') : `<div class="dex-note">${t('還沒有料理：在家裡的瓦斯爐、灶台或營火旁的料理鍋煮一道吧')}</div>`}`,
      (body) => {
        body.querySelector('#dine-back')?.addEventListener('click', async () => {
          const r = await net.request('dineBack', cell);
          if (r?.ok) {
            dishes = r.dishes;
            setMyHome({ ...r.home });
            audio.sfx('tap');
            openDine(cell, true, seated);
          }
        });
        for (const b of body.querySelectorAll('[data-dput]')) {
          b.addEventListener('click', async () => {
            b.disabled = true;
            const r = await net.request('dinePut', { ...cell, id: b.dataset.dput });
            if (r?.ok) {
              dishes = r.dishes;
              setMyHome({ ...r.home });
              audio.sfx('stone');
              openDine(cell, true, seated);
            } else hud.toast(r?.reason === 'full' ? t('桌上擺滿了') : t('沒擺成，再試一次吧'));
          });
        }
      },
    );
  }
  async function dineEat(cell) {
    const r = await net.request('dineEat', cell);
    if (r?.ok) {
      const d = DISH_BY_ID[r.dish];
      actions.eatDish(d?.color ?? 0xe8a050);
      audio.sfx('bell');
      if (r.buff) setBuff(r.buff);
      hud.toast(t('😋 吃了一份{icon} {name}，好好吃！', { icon: d?.icon ?? '', name: dishName(d, t) }), 4000);
      return;
    }
    hud.toast(r?.reason === 'took' ? t('今天已經在這裡吃過一份了，明天再來 😊') : t('餐桌上沒有料理了'));
  }
  net.on('dineAte', ({ name, dish, gain }) => {
    const d = DISH_BY_ID[dish];
    hud.toast(t('🍽️ {name} 吃了你的{icon} {dish}！', { name, icon: d?.icon ?? '', dish: dishName(d, t) }) + (gain ? ' +1 🌰' : ''), 5000);
  });
  // 🐟 魚拓標本牆（作者 11/29）：選格子 → 選一種釣過的魚（用最大紀錄）→ 付松果做成標本
  async function openMount(mine) {
    if (!mine) return hud.toast(t('🐟 主人釣過的大魚，好厲害！'));
    if (!net.online) return hud.toast(t('連上伺服器才能做標本'));
    const r = await net.request('mountInfo', {});
    if (!r?.ok) return hud.toast(t('現在打不開，等一下再試'));
    const slots = Math.max(3, r.walls * 3);
    const fishName = (f) => `🐟 ${FISH[f]?.name ?? ''}`;
    const caught = Object.entries(r.dex ?? {})
      .map(([f, s]) => ({ f: Number(f), s }))
      .filter((x) => FISH[x.f] && !FISH[x.f].junk && x.s > 0)
      .sort((a, b) => b.s - a.s);
    const slotHtml = (i) => {
      const m = r.mounts?.[i];
      const better = m && (r.dex?.[m.f] ?? 0) > m.s;
      return `<button type="button" class="mount-slot${m ? '' : ' empty'}" data-ms="${i}"><b>${t('第 {n} 格', { n: i + 1 })}</b>${m ? `<span>${fishName(m.f)} ${m.s} cm</span><small>${String(m.d ?? '').replaceAll('-', '/')}</small>${better ? `<em>${t('⬆️ 有更大的了：{s} cm', { s: r.dex[m.f] })}</em>` : ''}` : `<span>${t('空的，點一下做標本')}</span>`}</button>`;
    };
    const pickFish = (slot) => {
      if (!caught.length) return hud.toast(t('還沒釣到魚喔，先去釣一條吧 🎣'));
      const cur = r.mounts?.[slot];
      modal.open(
        t('🐟 第 {n} 格要放哪一條？', { n: slot + 1 }),
        `<div class="dex-note">${t('用你釣過最大的那條做成標本：🌰 {p}（換成更大的也要再做一次）', { p: r.price })}</div>
         <div class="mount-fish">${caught.map((x) => `<button type="button" data-mf="${x.f}" ${cur && cur.f === x.f && cur.s >= x.s ? 'disabled' : ''}><span>${fishName(x.f)}</span><b>${x.s} cm</b></button>`).join('')}</div>`,
        (body) =>
          body.querySelectorAll('[data-mf]').forEach((b) =>
            b.addEventListener('click', async () => {
              const f = Number(b.dataset.mf);
              if (!(await confirmBuy.ask({ icon: '🐟', name: t('{fish} 標本（{s} cm）', { fish: FISH[f].name, s: r.dex[f] }), price: r.price, coins: pinecones }))) return;
              const res = await net.request('mountFish', { slot, f });
              if (!res?.ok) return hud.toast(res?.reason === 'poor' ? t('松果不夠喔') : res?.reason === 'same' ? t('這格已經是這條了') : t('沒做成，再試一次吧'));
              modal.close();
              audio.sfx('bell');
              popEmoji('🐟');
              hud.toast(t('🐟 標本做好了！掛在牆上囉'), 4000);
            }),
          ),
      );
    };
    modal.open(
      t('🐟 魚拓標本牆'),
      `<div class="dex-note">${t('把釣過最大的魚做成標本掛起來，寫上尺寸和日期；釣到更大的可以再換')}</div>
       <div class="mount-slots">${Array.from({ length: slots }, (_, i) => slotHtml(i)).join('')}</div>
       ${r.walls >= 2 ? '' : `<div class="dex-note">${t('一面牆掛 3 個；再買一面（最多 2 面）就能掛 6 個')}</div>`}`,
      (body) => body.querySelectorAll('[data-ms]').forEach((b) => b.addEventListener('click', () => pickFish(Number(b.dataset.ms)))),
    );
  }
  // 🦋 2/22 蟲屋：5 格，點一格 → 選一隻蟲放進去；拿出來就還給你
  function openBugHouse(mine, nth) {
    const base = nth * HOUSE_SLOTS;
    const list = () => (homeRoom.home?.bugH ?? []).slice(base, base + HOUSE_SLOTS);
    const cell = (b, i) => `<button type="button" class="mount-slot bug-slot${b ? '' : ' empty'}" data-bs="${i}" ${mine ? '' : 'disabled'}>${b ? `<img class="dex-pic" src="/pics/b/${b.id}${b.sh ? '~s' : ''}.webp" alt=""><b>${b.sh ? '✨ ' : ''}${t(GATHER_BY_ID[b.id]?.zh ?? '')}</b>` : `<i>＋</i><span>${mine ? t('放一隻') : t('空的')}</span>`}</button>`;
    const put = async (slot, id, sh) => {
      const r = await net.request('bugHouse', { slot: base + slot, id, sh: !!sh });
      if (!r?.ok) return hud.toast(t('現在打不開，等一下再試'));
      basket = r.basket;
      if (homeRoom.home) homeRoom.home.bugH = r.bugH;
      audio.sfx(id ? 'bell' : 'tap');
      show();
    };
    const pick = (slot) => {
      const cur = list()[slot];
      const mineBugs = GATHER_ITEMS.filter((x) => x.type === 'bug' && basket[x.id] > 0);
      modal.open(
        t('🦋 要放哪一隻？'),
        `${cur ? `<div class="outfit-today"><button type="button" data-bout>${t('把{name}拿出來（放回採集籃）', { name: t(GATHER_BY_ID[cur.id].zh) })}</button></div>` : ''}
         ${mineBugs.length ? `<div class="mount-slots bug-pick">${mineBugs.flatMap((x) => [0, ...(bugBook?.sh[x.id] ? [1] : [])].map((sh) => `<button type="button" class="mount-slot" data-bp="${x.id}|${sh}"><img class="dex-pic" src="/pics/b/${x.id}${sh ? '~s' : ''}.webp" alt=""><b>${sh ? '✨ ' : ''}${t(x.zh)}</b><small>${sh ? t('異色的') : `×${basket[x.id]}`}</small></button>`)).join('')}</div>` : `<div class="dex-note">${t('採集籃裡沒有蟲。去迷霧森林抓幾隻吧，晚上拿燈照樹幹會找到特別的 🔦')}</div>`}`,
        (body) => {
          body.querySelector('[data-bout]')?.addEventListener('click', () => put(slot, ''));
          for (const b of body.querySelectorAll('[data-bp]')) b.addEventListener('click', () => put(slot, ...((a) => [a[0], a[1] === '1'])(b.dataset.bp.split('|'))));
        },
      );
    };
    function show() {
      const l = list();
      modal.open(
        t('🦋 蟲屋'),
        `<div class="dex-note">${nth >= HOUSE_MAX ? t('蟲蟲最多住 {n} 間，這間擺著好看就好', { n: HOUSE_MAX }) : mine ? t('抓到的蟲可以住進來，來玩的朋友都看得到；拿出來就還給你') : t('主人抓到的蟲蟲，好漂亮！')}</div>
         ${nth >= HOUSE_MAX ? '' : `<div class="mount-slots bug-house">${Array.from({ length: HOUSE_SLOTS }, (_, i) => cell(l[i], i)).join('')}</div>`}`,
        (body) => body.querySelectorAll('[data-bs]').forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.bs)))),
      );
    }
    show();
  }
  // 🕸️ 2/22 蜘蛛小窩（ui/SpiderNestUI.js）
  const openSpiderNest = setupSpiderNest({ net, hud, audio, modal, home: () => homeRoom.home, basket: () => basket, setBasket: (b) => (basket = b), bugBook: () => bugBook, popEmoji });
  let storyAt = 0; // 📖 上一句小故事
  let flowerGaze = () => {};
  flowerUI = setupFlowerShop({ home: () => rooms.home, look: { wearC: (c) => ((look.wearC = c), applyWear()) }, net, hud, audio, actions, player, camp: rooms.campground, remotes, popEmoji, gaze: (ms) => flowerGaze(ms), inCamp: () => roomMgr?.current?.id === 'campground', took: (r) => { for (const q of r.items) (basket[q.id] = q.count), gdex.add(q.id); } });
  let gazeIv = 0; // 🌙 月亮屋抬頭看星空的計時
  actions.onGadget = async (id, mine, g) => {
    // ⛺ 12/20 吐司麵包屋：烤窯烤一片吐司（窯口火變大，1 秒多後吐司咻一聲跳到盤子上）、麵包籃聞一聞
    if (id === 'toastoven') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🍞 吐司還在烤，等一下下～'));
      net.socket?.emit('homeFx', { g: id }); // 同一頂帳篷的人都看得到
      audio.sfx('tap');
      setTimeout(() => {
        audio.sfx('bell');
        popEmoji('🍞');
        hud.toast(pick([t('🍞 叮！香噴噴的吐司出爐了'), t('🍞 外酥內軟，烤得剛剛好'), t('🧈 抹上奶油，好香～'), t('🍞 吐司跳出來了！小心燙')]), 3500);
      }, 1500);
      return;
    }
    if (id === 'breadbasket') {
      g?.mesh?.userData.pop?.();
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('tap');
      popEmoji(pick(['🥐', '🥖', '🍞']));
      return hud.toast(pick([t('🥐 深呼吸⋯⋯是剛出爐的麵包香'), t('🥖 法國麵包比你還高耶'), t('🥐 可頌捲捲的，好可愛'), t('🍞 今天也要吃飽飽喔')]), 3500);
    }
    // 🫖 12/23 茶壺屋：大茶爐泡茶（水滾 → 茶壺抬起來倒茶）、方糖罐（方糖跳進杯子）；只好看，沒有加成
    if (id === 'teastove') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🫖 茶還燙燙的，等一下下～'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('tap');
      setTimeout(() => audio.sfx('splash'), 1700);
      setTimeout(() => {
        popEmoji('🍵');
        hud.toast(pick([t('🍵 呼～呼～小心燙'), t('🍵 茶香飄滿整個茶壺屋'), t('🫖 咕嚕咕嚕，泡好了'), t('🍵 喝一口，肩膀都放鬆了')]), 3500);
      }, 2900);
      return;
    }
    if (id === 'sugarjar') {
      if (!g?.mesh?.userData.pop?.()) return;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('tap');
      setTimeout(() => {
        audio.sfx('plunk');
        popEmoji('🍬');
        hud.toast(pick([t('🍬 噗通！方糖跳水 10 分'), t('🍬 一顆剛剛好，兩顆更開心'), t('🍬 甜甜的，今天也辛苦了'), t('🍬 方糖說：水溫剛好！')]), 3500);
      }, 900);
      return;
    }
    // 🚃 12/23 森林小火車：發車拉桿（窗外風景往後跑 10 秒）、剪票機；只好看，沒有加成
    if (id === 'trainlever') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🚂 火車正在跑，看看窗外吧'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('train');
      popEmoji('🚂');
      hud.toast(pick([t('🚂 嗚嗚～出發囉！坐好扶好'), t('🚂 各位旅客，森林小火車發車了'), t('🚂 七恰七恰～風景好漂亮')]), 3500);
      return;
    }
    if (id === 'ticketpunch') {
      if (!g?.mesh?.userData.pop?.()) return;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('stone');
      setTimeout(() => {
        popEmoji('🎫');
        hud.toast(pick([t('🎫 下一站：熱可可'), t('🎫 下一站：軟綿綿雲朵'), t('🎫 下一站：烤棉花糖森林'), t('🎫 下一站：午睡車站，請小聲'), t('🎫 下一站：星星很多的地方'), t('🎫 這張票可以坐到明天的好心情')]), 4000);
      }, 700);
      return;
    }
    // 📚 12/23 書本屋：大故事書（翻一頁、一句小故事）、會飛的書；只好看，沒有加成
    if (id === 'storybook') {
      if (!g?.mesh?.userData.pop?.()) return;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('kuji');
      bubbles.show('self', '📖', { emoji: true });
      storyAt = (storyAt + 1 + Math.floor(Math.random() * (STORY_LINES.length - 1))) % STORY_LINES.length; // 不會連續兩次一樣
      return hud.toast(`📖 「${t(STORY_LINES[storyAt])}」`, 5500);
    }
    if (id === 'flybooks') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🕊️ 書還在天上飛，抬頭看看'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('kuji');
      return hud.toast(pick([t('🕊️ 書們飛起來伸伸翅膀'), t('🕊️ 啪啦啪啦～小心頭頂'), t('🕊️ 看完記得飛回書架喔')]), 3500);
    }
    // 🗼 12/23 燈塔小屋：舵輪開燈（外面營地也看得到）、塔頂望遠鏡；只好看，沒有加成
    if (id === 'lightwheel') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🛞 燈塔已經亮著囉'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('needle');
      setTimeout(() => audio.sfx('ding'), 900);
      return hud.toast(pick([t('💡 燈塔亮了！營地的人都看得到'), t('💡 幫晚回家的人照一下路'), t('💡 轉啊轉～光掃過整片營地')]), 3500);
    }
    // 🔭 12/29 塔頂望遠鏡：先看星星（ui/StarGaze.js），「改看海」才是原本的小船、鯨魚、流星
    if (id === 'towerscope') {
      return starGaze.open({
        onSea: () => {
          const see = g?.mesh?.userData.pop?.();
          if (!see) return;
          net.socket?.emit('homeFx', { g: id });
          audio.sfx('tap');
          const [icon, text] = { boat: ['⛵', t('⛵ 看到一艘小船，正要回家')], whale: ['🐋', t('🐋 是鯨魚！牠噴水跟你打招呼')], meteor: ['🌠', t('🌠 流星！快許願')] }[see];
          setTimeout(() => (popEmoji(icon), hud.toast(text, 4000)), 700);
        },
      });
    }
    // 🎈 12/23 熱氣球小屋：拉繩起飛（營地裡的氣球也會飛高）；只好看，沒有加成
    if (id === 'balloonrope') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🎈 已經在天上囉'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('balloon');
      return hud.toast(pick([t('🎈 呼～熱氣球起飛了！看看窗外'), t('🎈 雲在腳下耶'), t('🎈 飛高高～營地的人也看得到')]), 3500);
    }
    // ☁️🫧 12/23 雲朵屋、湖底泡泡屋（3/1）；只好看，沒有加成
    if (id === 'raincloud') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🌧️ 小雨雲正在下雨，花快開了'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('splash');
      return hud.toast(pick([t('🌧️ 淅瀝淅瀝～花喝飽就會開'), t('🌧️ 小雨雲很高興你叫它'), t('🌈 等一下會有小彩虹喔')]), 3500);
    }
    if (id === 'bubblemachine') {
      if (!g?.mesh?.userData.pop?.()) return;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('plunk');
      return hud.toast(pick([t('🫧 啵啵啵～好多泡泡'), t('🫧 抓得到嗎？'), t('🫧 魚也在看泡泡')]), 3500);
    }
    if (id === 'pearlshell') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🦪 珍珠貝還開著，看看魚'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('bell');
      return hud.toast(pick([t('🦪 珍珠亮亮的，魚都游過來了'), t('🐟 魚群繞著珍珠轉圈圈')]), 3500);
    }
    // 🌙 12/23 月亮屋（4/1）；只好看，沒有加成。手機鏡頭平常往下看，看不到星空 → 自己抬頭幾秒，走動或離開就回來
    const gaze = (ms) => {
      const p0 = player.position.clone();
      const end = Date.now() + ms;
      cameraRig.lookUp = true;
      const iv = setInterval(() => {
        if (Date.now() < end && actions.state === 'free' && roomMgr.current.id === 'home' && player.position.distanceTo(p0) < 0.12) return;
        clearInterval(iv);
        if (gazeIv === iv) cameraRig.lookUp = actions.state === 'stargaze';
      }, 120);
      clearInterval(gazeIv);
      gazeIv = iv;
    };
    flowerGaze = gaze;
    if (flowerUI.gadget(id, g)) return; // 🌷🐝 5/1 鬱金香小屋、蜂巢小屋
    // 🐸 12/23 荷葉青蛙屋（4/1）；只好看，沒有加成
    if (id === 'frogchoir') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🐸 正在唱呢，聽一下'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('frogs');
      setTimeout(() => popEmoji('🎵'), 3700);
      return hud.toast(pick([t('🐸 呱～呱呱～荷葉合唱團開唱'), t('🐸 左邊那隻今天有點走音'), t('🐸 下雨天最適合唱歌了')]), 3500);
    }
    if (id === 'terusun') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🌈 已經放晴了，看看窗外'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('bell');
      return hud.toast(pick([t('🌈 雨停了！窗外有彩虹'), t('☀️ 晴天娃娃：交給我'), t('🌈 趁現在快許願')]), 3500);
    }
    if (id === 'starcord') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('⭐ 流星正在飛，等一下再拉'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('bell');
      gaze(4200);
      return hud.toast(pick([t('☄️ 有流星！快許願'), t('⭐ 叮～月亮燈亮起來了'), t('☄️ 咻～你看到了嗎？')]), 3500);
    }
    if (id === 'orrery') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🔭 星空還在轉'));
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('needle');
      gaze(6500);
      return hud.toast([t('🌸 春天的星空：北斗七星、獅子座'), t('🌻 夏天的星空：天蠍座、天鵝座'), t('🍁 秋天的星空：仙后座、飛馬座'), t('⛄ 冬天的星空：獵戶座、雙子座')][g.mesh.userData.season()], 5000);
    }
    if (id === 'cook') return mine ? fishingUI.openCreel('cook') : hud.toast(t('這是主人的廚房，香香的 🍳'));
    if (id === 'dine') return openDine(g.cell, mine, !!g.seated);
    if (id === 'book') {
      audio.sfx('tap');
      bubbles.show('self', '📖', { emoji: true });
      return hud.toast(`📖 「${t(pick(BOOK_LINES))}」`, 4500);
    }
    if (id === 'clock') {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const next = [570, 1290, 570 + 1440].find((m) => m > mins);
      const left = next - mins;
      return hud.toast(t('⏰ 現在 {h}:{m}・離營火時間還有 {a} 小時 {b} 分', { h: now.getHours(), m: String(now.getMinutes()).padStart(2, '0'), a: Math.floor(left / 60), b: left % 60 }), 4500);
    }
    if (id === 'globe') {
      audio.sfx('tap');
      const n = Object.values(hud.areas ?? {}).reduce((s, v) => s + (v || 0), 0);
      return hud.toast(n ? t('🌍 轉呀轉～ 現在營地有 {n} 位旅人在線上', { n }) : t('🌍 轉呀轉～ 世界好大'), 4000);
    }
    if (id === 'crystal') {
      bubbles.show('self', '🔮', { emoji: true });
      return hud.toast(t('🔮 今日小占卜：{f}', { f: t(pick(FORTUNES)) }), 4500);
    }
    if (id === 'easel') return popEmoji('🎨');
    if (id === 'tea') {
      // 🍵 作者 11/30「茶具要可以喝茶互動」：捧著杯子喝（大家看得到），頭上冒熱茶
      const kind = g?.item ?? '';
      const cn = kind === 'cn_teatable';
      actions.eatDish?.(cn ? 0x9ab86a : 0xb8794a);
      popEmoji(cn ? '🍵' : '☕');
      audio.sfx('tap');
      return hud.toast(pick(cn ? [t('🍵 泡了一壺烏龍茶，好香'), t('🍵 慢慢喝一口，心情都靜下來了'), t('🍵 茶葉在杯子裡轉圈圈')] : [t('☕ 喝一口熱茶，暖呼呼的'), t('🫖 午後的紅茶時間'), t('☕ 加一點牛奶，變成奶茶了')]), 3500);
    }
    if (id === 'plush') return g?.mesh?.userData.play?.(), popEmoji('💕'); // 🍡 三色糰子會眨眼
    if (id === 'teru') {
      g?.mesh?.userData.play?.();
      audio.sfx('bell');
      popEmoji('☀️');
      return hud.toast(pick([t('☀️ 明天要放晴喔'), t('☀️ 晴天娃娃轉了一圈'), t('🌧️ 下雨也沒關係，慢慢來')]), 3000);
    }
    if (id === 'onsenduck') {
      // ♨️ 開湯小木桶：小鴨跳一下、濺水花（同屋的人都看得到）
      if (!g?.mesh?.userData.pop?.()) return;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('plop');
      popEmoji('🦆');
      return hud.toast(pick([t('🦆 呱！'), t('🦆 呱呱？水溫剛剛好'), t('🦆 呱～別戳啦，人家在泡湯')]), 2200);
    }
    if (id === 'hydvase') {
      const k = g?.mesh?.userData.play?.() ?? 0;
      audio.sfx('tap');
      return hud.toast([t('💠 換成藍紫色的繡球花'), t('💠 換成粉紅色的繡球花'), t('💠 換成淡紫色的繡球花'), t('💠 換成白色的繡球花')][k], 2500);
    }
    if (id === 'chime') {
      audio.sfx('bell');
      return popEmoji('🎐');
    }
    // 🎫 月票新家具（作者 11/22）
    if (id === 'tv' || id === 'starlamp') {
      const on = rooms.home.toggleOn?.(g);
      audio.sfx('tap');
      if (id === 'tv') return hud.toast(on ? t('📺 打開電視了，每 6 秒換一台') : t('📺 關掉電視了'));
      return hud.toast(on ? t('🪩 星空打開了，抬頭看看 ✨') : t('🪩 關掉星空了'));
    }
    if (merJanGadget(id, g, { hud, audio, popEmoji })) return; // 🐻 招財熊老闆系列
    if (id === 'ennyoyo') {
      g.mesh?.userData.bounce?.();
      audio.sfx('plop');
      return hud.toast(t('🎈 啪噠、啪噠，水風船彈了好幾下'));
    }
    if (id === 'enndaruma') {
      g.mesh?.userData.wobble?.();
      audio.sfx('tap');
      return hud.toast(t('🔴 達摩搖搖晃晃，又站回來了！'));
    }
    if (id === 'gffeed') {
      // 🏮 緣日金魚缸：撒飼料，金魚游上來搶（furnitureEnnichi.js）
      g.mesh?.userData.feed?.();
      audio.sfx('plop');
      return hud.toast(t('🐟 撒了一點飼料，金魚游上來搶著吃！'));
    }
    if (id === 'nyfire') {
      // 🎆 12/6 跨年：迷你桌面煙火筒噴 2.5 秒小火花（furnitureNY.js）
      g.mesh?.userData.burst?.();
      audio.sfx('bell');
      return hud.toast(t('🎆 咻——小煙火噴出金色火花！新年快樂'));
    }
    if (id === 'coffee') {
      audio.sfx('tap');
      popEmoji('☕');
      return hud.toast(t('☕ 煮了一杯香香的咖啡，暖呼呼的'));
    }
    if (id === 'parrot') return parrots.greet(mine, popEmoji, g); // 🦜
    if (id === 'carousel') return carousel.wind(g); // 🎠
    if (id === 'bughouse') return openBugHouse(mine, g?.nth ?? 0);
    if (id === 'spidernest') return openSpiderNest(mine, g);
    if (id === 'mount') return openMount(mine);
    if (id === 'pickle') {
      // 🏺 12/15 作者：按一下＝先收醃好的鹹鴨蛋，再把鴨蛋放進去
      if (!mine) return hud.toast(t('🏺 主人醃的鹹鴨蛋，香香的'));
      if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
      const r = await net.request('pickle', {});
      if (!r?.ok) return hud.toast(t('現在打不開，等一下再試'));
      if (r.basket) basket = r.basket;
      const hrs = (ms) => Math.max(1, Math.ceil(ms / 3600e3));
      const bits = [];
      if (r.got) bits.push(t('🧂 拿到 {n} 顆鹹鴨蛋！', { n: r.got }));
      if (r.put) bits.push(t('🪺 放進 {n} 顆鴨蛋', { n: r.put }));
      if (r.wait?.length) bits.push(t('醃缸裡 {n}／{cap} 顆，最快 {h} 小時後醃好', { n: r.wait.length, cap: r.cap, h: hrs(r.wait[0]) }));
      else if (!r.got && !r.put) bits.push(t('醃缸是空的。餵營火河畔的小鴨，偶爾會撿到鴨蛋'));
      if (r.got || r.put) audio.sfx('ding');
      hud.toast(bits.join('　'), 5500);
      // 🧂 12/15 作者：醃蛋要用鹽 → 鹽不夠時問要不要買一包（5 🌰、用 5 次）再醃
      if (r.noSalt)
        modal.open(
          t('🧂 醃鹹蛋要用鹽'),
          `<p>${t('每醃 1 顆鴨蛋用掉 1 次鹽。你還有 {e} 顆鴨蛋沒放進去，鹽剩 {s} 次。', { e: r.eggs, s: r.salt })}</p><p>${t('🧂 鹽一包 {p} 🌰，可以用 {n} 次（自由料理也能用）', { p: SEASON_PRICE, n: SEASON_USES })}</p>
           <div class="btl-row"><button type="button" class="mini-btn" id="pk-buy">${t('買一包並醃蛋（{p} 🌰）', { p: SEASON_PRICE })}</button><button type="button" class="mini-btn" id="pk-no">${t('先不用')}</button></div>`,
          (body) => {
            body.querySelector('#pk-no').addEventListener('click', () => modal.close());
            body.querySelector('#pk-buy').addEventListener('click', async (e) => {
              const btn = e.currentTarget;
              btn.disabled = true;
              const b = await net.request('buySeason', { id: 'salt' });
              if (!b?.ok) return (btn.disabled = false), hud.toast(b?.reason === 'poor' ? t('松果不夠') : t('沒買成，再試一次吧'));
              modal.close();
              actions.onGadget('pickle', true);
            });
          },
        );
      return;
    }
    if (id === 'dry') {
      // 🧺 12/19 竹篩曬盤：按一下＝先收曬好的蝦米、干貝，再把蝦、蟹、蜆、牡蠣攤上去
      if (!mine) return hud.toast(t('🧺 主人曬的海味，香香的'));
      if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
      tipOnce('dry', t('💡 竹篩曬盤：蝦（釣蝦場的蝦也可以）、蟹曬成蝦米，蜆、牡蠣曬成干貝（4 小時）。可以煮蝦米炒高麗菜、干貝粥、海味炊飯'));
      // 🦐🐚 12/21 作者：讓玩家自己選要曬蝦米還是干貝
      const nOf = (out) => dryable(basket, materialOf).filter(([i]) => DRY_OUT[materialOf(i).type] === out).reduce((s, [, n]) => s + n, 0);
      const nS = nOf('dried_shrimp');
      const nC = nOf('dried_scallop');
      let want = 'none';
      if (nS || nC) {
        want = await new Promise((done) => {
          modal.open(
            t('🧺 竹篩曬盤'),
            `<p class="hint">${t('先收曬好的，再把海鮮攤上去（4 小時曬好）。要曬哪一種？')}</p><div class="yard-opts">
              <button type="button" class="mini-btn" data-dw="shrimp" ${nS ? '' : 'disabled'}>${t('🦐 曬蝦米（蝦、蟹 ×{n}）', { n: nS })}</button>
              <button type="button" class="mini-btn" data-dw="scallop" ${nC ? '' : 'disabled'}>${t('🐚 曬干貝（蜆、牡蠣 ×{n}）', { n: nC })}</button>
              <button type="button" class="mini-btn" data-dw="none">${t('只收曬好的')}</button></div>`,
            (body) => {
              for (const b of body.querySelectorAll('[data-dw]'))
                b.addEventListener('click', () => {
                  modal.close();
                  done(b.dataset.dw);
                });
            },
          ); // 關掉視窗不選＝什麼都不做（這個 Promise 就放著）
        });
      }
      const r = await net.request('dry', { want });
      if (!r?.ok) return hud.toast(t('現在打不開，等一下再試'));
      if (r.basket) basket = r.basket;
      const bits = [];
      const g = r.got ?? {};
      if (g.dried_shrimp) bits.push(t('🦐 拿到 {n} 份蝦米！', { n: g.dried_shrimp }));
      if (g.dried_scallop) bits.push(t('🟤 拿到 {n} 份干貝！', { n: g.dried_scallop }));
      if (r.put) bits.push(t('🧺 攤上 {n} 樣海鮮', { n: r.put }));
      if (r.wait?.length) bits.push(t('曬盤上 {n}／{cap} 樣，最快 {h} 小時後曬好', { n: r.wait.length, cap: r.cap, h: Math.max(1, Math.ceil(r.wait[0] / 3600e3)) }));
      else if (!g.dried_shrimp && !g.dried_scallop && !r.put) bits.push(t('曬盤是空的。抓到的蝦、蟹、蜆仔、牡蠣可以拿來曬'));
      if (g.dried_shrimp || g.dried_scallop || r.put) audio.sfx('ding');
      return hud.toast(bits.join('　'), 5500);
    }
    if (id === 'photo') {
      audio.sfx('tap');
      popEmoji('📸');
      net.emoji?.('📸');
      return hud.toast(t('📸 喀嚓！拍了一張可愛的照片'));
    }
    if (id === 'lamp') {
      const on = rooms.home.toggleLamp?.(g);
      audio.sfx('tap');
      return hud.toast(on === false ? t('💡 關燈了') : t('💡 開燈了'));
    }
    if (id === 'glowtree') {
      const k = rooms.home.cycleGlow?.(g) ?? 0;
      audio.sfx('tap');
      return hud.toast([t('🌳 小樹換成暖暖的黃光'), t('🌳 小樹換成粉紅色的光'), t('🌳 小樹換成藍色的光'), t('🌳 小樹換成綠色的光'), t('🌳 小樹換成彩色的光')][k]);
    }
    if (id === 'xmtree') {
      const k = rooms.home.cycleGlow?.(g) ?? 0;
      audio.sfx('bell');
      return hud.toast([t('🎄 聖誕樹換成暖暖的黃光'), t('🎄 聖誕樹換成粉紅色的光'), t('🎄 聖誕樹換成藍色的光'), t('🎄 聖誕樹換成綠色的光'), t('🎄 聖誕樹換成彩色的光')][k]);
    }
    if (id === 'snowglobe') {
      rooms.home.shakeGlobe?.(g);
      audio.sfx('bell');
      return hud.toast(t('❄️ 搖一搖～水晶球裡下起大雪了'));
    }
    if (id === 'feed') {
      rooms.home.feedFish?.();
      bubbles.show('self', '🐟', { emoji: true });
      return hud.toast(t('🐟 撒了一點飼料，魚游過來吃了'));
    }
    if (id === 'water') {
      rooms.home.wiggle?.(g);
      bubbles.show('self', '💧', { emoji: true });
      return hud.toast(t('💧 澆了水，葉子晃了晃 🌱'));
    }
    if (id === 'radio') {
      // 📀 12/15 作者：「就跟樹屋功能相同」→ 打開點唱機歌單，帳篷裡的大家一起聽（來作客的也能點）
      audio.sfx('needle');
      jukebox.open(audio.songIndex, mine && net.online && g?.item === 'pass_gramophone' ? (rooms.home.home?.disc ?? 0) : null); // 12/29 主人可以換唱盤顏色
    } else if (id === 'guitar') {
      audio.sfx('strum');
      bubbles.show('self', '🎵', { emoji: true });
      net.emoji('🎵');
    } else if (id === 'telescope') {
      // 🔭 12/29 作者「只看星星和流星」：打開看真的天空；營火時間看到流星，每場照舊送一次松果
      const r = net.online ? net.request('telescope') : null;
      let got = null;
      r?.then?.((x) => (got = x));
      let told = false;
      return starGaze.open({
        plain: true,
        onMeteor: () => {
          if (told || !got?.meteor) return '';
          told = true;
          bubbles.show('self', '🌠', { emoji: true });
          net.emoji('🌠');
          audio.sfx('bell');
          return got.got ? t('🌠 看到流星了！快許個願～（+{n} 🌰）', { n: got.got }) : '';
        },
      });
    } else if (id === 'fridge') openFridge(mine);
  };
  actions.onWarm = () => hud.toast(t('🔥 小暖爐暖呼呼的'));
  // 🎈 12/23 熱氣球二樓的看星座位：鏡頭轉到背後、往上看（站起來就回復）
  actions.onStarSeat = (s) => {
    const cur = cameraRig.target.yaw;
    const want = s.a + Math.PI;
    cameraRig.target.yaw = cur + Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
    cameraRig.lookUp = true;
    audio.sfx('kuji');
    hud.toast(t('🌠 氣球變透明了，旁邊還有一個位子，找朋友一起看'), 4500);
  };
  actions.onVanity = () => setTimeout(() => openWardrobe(), 450); // 等坐定了再開，鏡頭才會避開鏡子
  // 👒 12/23 作者：坐下直接進試衣間
  // // 🪞 坐到化妝台前：打開換造型（作者 11/22）
  // 🎹 坐到小鋼琴前（作者 11/30）：彈一小段，頭上冒音符；再按 E 再彈一段、移動就起來
  let pianoAt = 0;
  actions.onPiano = () => {
    if (performance.now() - pianoAt < 2600) return; // 一段還沒彈完
    pianoAt = performance.now();
    audio.sfx('piano');
    popEmoji('🎵');
    hud.toast(t('🎹 叮叮咚咚～ 再按 E 再彈一段，移動就起來'), 3000);
  };
  /** 🛝 12/7 稱號：泡澡、彈簧床、鞦韆（伺服器 'fun'：同一種 2 分鐘算一次） */
  actions.onFun = (k) => net.online && open1211() && net.socket?.emit('fun', { k });
  rooms.home.onFlush = () => audio.sfx('flush'); // 🚽 站起來自動沖水
  net.on('bathWater', (d) => rooms.home.setSalt?.(d)); // 🧴 有人加了入浴劑
  actions.onSalt = (seat) => openSalts(seat, { modal, net, hud, audio, room: rooms.home, getHome: () => myHome, setMyHome, popEmoji, goCraft: () => fishingUI.openCreel('craft') });
  actions.onBath = (kind) => {
    if (kind === 'toilet') return hud.toast(t('🚽 站起來會自動沖水'));
    if (kind === 'shower') {
      popEmoji('🚿');
      audio.sfx('splash');
      return hud.toast(t('🚿 沖得香噴噴的～ 移動就出來'));
    }
    popEmoji('🫧');
    if (kind === 'soak') return hud.toast(t(document.body.classList.contains('touch') ? '🛁 好舒服～ 按 🧴 加入浴劑' : '🛁 好舒服～ 按 E 加入浴劑'), 4000);
    hud.toast(t('🛁 泡個熱水澡，好舒服～ 移動就起來'));
  };

  /** 布置時選到的格子＋第幾層 */
  let furnSel = null;
  // ↩️ 布置復原（作者 11/24）：每次動到家具之前，先記下整間的樣子（最近 20 步；離開布置、擴建、換造型就清掉）
  const UNDO_MAX = 20;
  let undoStack = [];
  const ITEM_OPS = new Set(['place', 'rotate', 'remove', 'move', 'clearAll', 'fish', 'setFloor']);
  const snapItems = () => (homeRoom.home?.items ?? []).map((it) => ({ ...it }));
  const buildPanel = new BuildPanel({
    getHome: () => homeRoom.home,
    onTentName: (name) => askTentName(name, { net, confirmBuy, hud, getHome: () => myHome, setMyHome, refreshCamp }), // 🏷️ 12/18 布置模式裡也能改帳篷名字
    onShop: () => shopPanel.open('furn'), // 🛒 布置時直接買家具，買完回背包就能擺
    // 🎨 12/5 施工區 18：布置模式裡點 🔒 花色 → 打開小舖「⛺ 帳篷外觀」的屋裡地板／牆壁頁
    onDecoShop: (op) => {
      shopPanel._lookSub = { wl: 'wall', fl2: 'floor2' }[op] ?? 'floor';
      shopPanel.open('look');
    },
    onEdit: async (op, data, { noUndo = false } = {}) => {
      const before = ITEM_OPS.has(op) && !noUndo ? snapItems() : null;
      const res = await homeReq('homeEdit', { op, ...data });
      if (res?.ok && before) {
        undoStack.push(before);
        if (undoStack.length > UNDO_MAX) undoStack.shift();
      }
      if (res?.ok && (op === 'shape' || op === 'style')) undoStack = []; // 換造型後格子可能不一樣，不能復原回去
      if (res?.ok) {
        setMyHome({ ...res.home });
        audio.sfx(op === 'remove' || op === 'clearAll' ? 'tap' : 'stone');
        if (op === 'clearAll') hud.toast(t('📦 全部收回背包了，可以重新擺囉'));
        // 選取框跟著：搬過去就框新的那格，轉向框同一層，收起後框剩下的
        if (op === 'clearAll' || op === 'setFloor') furnSel = null;
        else if (op === 'move') furnSel = { x: data.tx, z: data.tz, layer: 0 };
        else if (op === 'remove' && furnSel) furnSel.layer = 0;
        else if (op === 'place') furnSel = { x: data.x, z: data.z, layer: stackAt(res.home.items, data.x, data.z).length - 1 };
        if (furnSel) homeRoom.select(furnSel, furnSel.layer);
        return true;
      }
      if (/^(fl2?|wl)c?$/.test(op)) {
        hud.toast(res?.reason === 'later' ? t('還沒開放，再等等喔') : res?.reason === 'locked' ? t('這個花色要先到小舖買') : t('沒換成，再試一次吧'));
        return false;
      }
      if (op === 'setFloor') hud.toast(t('沒擺成，再試一次吧'));
      else if (res?.reason === 'taken') hud.toast(t('這格已經有東西了'));
      else if (res?.reason === 'noStack') hud.toast(op === 'move' ? t('那一格放不上去，換一格試試') : t('這件不能疊在上面喔'));
      else if (res?.reason === 'stackFull') hud.toast(t('這一格已經疊滿了'));
      else if (res?.reason === 'tooMany') hud.toast(t('帳篷放滿了，收起一些再擺吧'));
      else if (res) hud.toast(t('沒放成，再試一次吧'));
      return false;
    },
    onExit: () => stopBuild(),
    onExpand: async () => {
      if (await confirmBuy.ask({ ...shopItemInfo('expand'), coins: pinecones })) {
        undoStack = []; // 擴建後家具位置整個挪過，不能復原回擴建前
        return buyItem('expand');
      }
    },
    canUndo: () => undoStack.length > 0,
    onUndo: async () => {
      const prev = undoStack.pop();
      if (!prev) return false;
      const items = [...prev].sort((a, b) => (a.l ?? 0) - (b.l ?? 0));
      const ok = await buildPanel.onEdit('setFloor', { floor: 0, items }, { noUndo: true });
      if (ok) {
        furnSel = null;
        homeRoom.select(null);
        hud.toast(t('↩️ 回到上一步了'));
      } else undoStack.push(prev);
      return ok;
    },
    // ✨ 一鍵布置：只擺勾的家具，已經擺好的不動；算好整層送給伺服器
    onAuto: async (picks, floor) => {
      const h = homeRoom.home;
      if (!h) return false;
      const r = autoLayout({ items: h.items ?? [], picks, grid: gridOf(h), floor: hasLoft(h) ? floor : 1, cellWorld: (x, z) => homeRoom.cellWorld(x, z), cap: maxItems(gridOf(h), hasLoft(h)) });
      if (!r.placed) {
        hud.toast(t('沒有空位可以擺了，收起一些或擴建帳篷再試試'));
        return false;
      }
      const ok = await buildPanel.onEdit('setFloor', { floor: hasLoft(h) ? floor : 1, items: r.items });
      if (ok) hud.toast(r.left.length ? t('✨ 擺好 {n} 件！還有 {m} 件沒位置，留在背包', { n: r.placed, m: r.left.length }) : t('✨ 擺好 {n} 件！拖一拖微調，不喜歡可以按「↩️ 復原」', { n: r.placed }));
      return ok;
    },
    onToggleOpen: async () => {
      const res = await homeReq('homeOpen', { open: !(myHome?.open !== false) });
      if (res?.ok) {
        myHome.open = res.open;
        buildPanel.showTools(true, res.open);
        hud.toast(res.open ? t('🚪 開放參觀：其他旅人可以來你的帳篷逛逛') : t('🔒 休息中：暫時不開放參觀'));
      }
    },
  });
  // 💾 12/7 帳篷配置存檔（src/ui/LayoutSlots.js）：套用前記下家具給「↩️ 復原」
  buildPanel.lays = new LayoutSlots({ panel: buildPanel, request: (d) => (net.online ? net.request('homeLayout', d) : Promise.resolve({ ok: false, reason: 'offline' })), snap: snapItems, toast: (m, ms) => hud.toast(m, ms), onLoaded: (res, before) => {
    undoStack.push(before);
    if (undoStack.length > UNDO_MAX) undoStack.shift();
    furnSel = null;
    homeRoom.select(null);
    setMyHome({ ...res.home });
    audio.sfx('stone');
  } });
  let buildCam = null;
  // 布置時的鏡頭距離：帳篷擴建得越大，拉得越遠
  // 手機直放畫面窄，左右會切到，再拉遠一點才看得到整個帳篷
  const buildDistance = () => Math.min(14, 8.5 * homeRoom.scale ** 0.9 * (camera.aspect < 0.8 ? 1.6 : innerHeight <= 500 ? 1.3 : 1.15));
  const startBuild = () => {
    if (!inHome() || !homeRoom.mine) return;
    homeRoom.setBuild(true);
    buildPanel.start();
    document.body.classList.add('building');
    onResize(); // 面板在下面：畫面往上挪
    // 布置時鏡頭拉高往下看，整個帳篷一目了然
    buildCam = { pitch: cameraRig.target.pitch, distance: cameraRig.target.distance };
    cameraRig.target.pitch = 1.05;
    cameraRig.target.distance = buildDistance();
    // 🛠️ 12/27：一開始就看整個家（人站在角落時，家會被切掉一半）；人一走動，鏡頭就回來跟著人
    const g = (gridOf(homeRoom.home) - 1) / 2;
    const mid = homeRoom.cellWorld(g, g);
    cameraRig.focusTarget = new THREE.Vector3(mid.x, mid.y, mid.z);
    cameraRig.focusMix = 1;
  };
  const stopBuild = () => {
    undoStack = []; // ↩️ 離開布置就清掉
    buildStamp.end();
    buildBulk.end();
    document.body.classList.remove('building');
    onResize();
    if (buildCam) {
      cameraRig.target.pitch = buildCam.pitch;
      cameraRig.target.distance = buildCam.distance;
      buildCam = null;
    }
    homeRoom.setBuild(false);
    furnSel = null;
    homeRoom.select(null);
    cameraRig.focusTarget = null;
    buildPanel.stop();
    if (inHome() && homeRoom.mine) buildPanel.showTools(true, myHome?.open !== false);
  };
  buildPanel.onEnter = startBuild;
  // 🐠 大魚缸：釣過的魚（稀有的排前面）
  buildPanel.getAqua = () => AQUA_ITEMS.filter((x) => found(x.id)); // 🦐 12/11 蝦蟹缸
  buildPanel.getCaught = () =>
    FISH.map((f, i) => ({ f, i }))
      .filter(({ f, i }) => !f.junk && fishingUI.creel[i]?.count)
      .sort((a, b) => (b.f.legend ? 9 : b.f.rarity) - (a.f.legend ? 9 : a.f.rarity))
      .map(({ i }) => i);
  buildPanel.onFloor = (f) => {
    homeRoom.setBuildFloor(f);
    homeRoom.select(null);
    // 布置二樓：鏡頭移到二樓中間
    const c = f === 2 ? homeRoom.loftCenter : null;
    cameraRig.focusTarget = c ? new THREE.Vector3(c.x, c.y, c.z) : null;
    cameraRig.focusMix = 1;
  };
  buildPanel.onLeave = () => leaveHome();
  roomMgr.holdExit = () => buildPanel.active && inHome(); // 🛠️ 布置中走到門口不會被送去營地
  actions.onBuild = () => (buildPanel.active ? stopBuild() : startBuild());
  // ✋ 布置模式（作者 11/14：像線上遊戲）：點住家具直接拖到別格，放開就放好；點一下＝選這格（轉向、收起）；在空地上拖＝轉鏡頭
  buildPanel.freeCell = () => homeRoom.freeCell();
  buildPanel.onFull = () => hud.toast(t('帳篷裡沒有空格了，收起一些或擴建吧'));
  buildPanel.onPlaced = (cell) => (cell ? selectFurn(cell, furnSel?.layer ?? 0) : selectFurn(null));
  const buildStamp = createBuildStamp({ homeRoom, buildPanel, camera, dom: renderer.domElement, hud, inHome, unselect: () => selectFurn(null) }); // 🖐️ 12/11 拿起來、點地板放
  setupGoalMat({ net, hud, audio, player, room: () => roomMgr?.current, homeRoom, eggFx, remotes }); // 🏁 12/13 終點地墊（ui/goalMat.js）
  // 📋 12/13 框選複製、整塊貼上（ui/BuildBulk.js）；🛒 背包不夠：一次補買
  const buildBulk = createBuildBulk({
    homeRoom, buildPanel, camera, dom: renderer.domElement, hud, inHome, unselect: () => selectFurn(null), stampOn: () => buildStamp.on,
    buyMany: async (list) => {
      const rows = list.filter((x) => (CATALOG_BY_ID[x.i]?.price ?? 0) > 0);
      if (!rows.length) return hud.toast(t('這些是小舖買不到的，沒辦法補買')), false;
      const total = rows.reduce((a, x) => a + CATALOG_BY_ID[x.i].price * x.n, 0);
      const desc = rows.map((x) => `${FURNITURE_BY_ID[x.i]?.icon ?? ''} ${FURNITURE_BY_ID[x.i]?.name ?? x.i} ×${x.n}`).join('、');
      if (!(await confirmBuy.ask({ icon: '🛒', name: t('補買不夠的家具'), price: total, desc, coins: pinecones }))) return false;
      for (const [k, x] of rows.entries()) {
        if (k) await new Promise((r) => setTimeout(r, 850)); // 伺服器同一個人 0.8 秒內只算一次購買
        if (!(await buyItem(x.i, x.c, true, x.n))) return false;
      }
      return true;
    },
  });
  buildPanel.onStamp = (i, c) => (selectFurn(null), buildStamp.start(i, c));
  // 🛠️ 12/27 布置介面重做：從下面直接拖出來、小工具的複製、放開選到的家具
  buildPanel.onDragOut = (i, c, e) => (selectFurn(null), buildStamp.dragFrom(i, c, e));
  buildPanel.onBulk = () => buildBulk.start();
  buildPanel.onUnselect = () => selectFurn(null);
  buildPanel.getSel = () => furnSel;
  /** 選到的格子、第幾層（畫面上的外框、小按鈕跟著它） */
  // 🎥 布置時鏡頭跟著點的那一格走（作者 11/15：大帳篷布置邊邊的房間，畫面不會移過去）
  function buildFocus(cell) {
    if (!cell || !buildPanel.active) return;
    const p = homeRoom.cellWorld(cell.x, cell.z);
    const cur = cameraRig.focusTarget ?? player.position;
    if (Math.hypot(p.x - cur.x, p.z - cur.z) < 1.5) return; // 附近的格子不用動，免得畫面一直晃
    // 12/27：本來就看得清楚的（不在邊邊、沒被下面那條蓋住）也不動，才看得到要放去哪張桌子
    _popV.set(p.x, p.y, p.z).project(camera);
    if (Math.abs(_popV.x) < 0.72 && _popV.y < 0.66 && _popV.y > -0.2) return;
    cameraRig.focusTarget = new THREE.Vector3(p.x, p.y, p.z);
    cameraRig.focusMix = 1;
  }
  // 🎥 作者 11/27：布置時點過格子，鏡頭就固定在那一格，人物跑來跑去畫面不跟 → 人物一走動，鏡頭就回來跟著人物
  let buildLastPos = null;
  setInterval(() => {
    if (!buildPanel.active) return void (buildLastPos = null);
    const p = player.position;
    if (buildLastPos && cameraRig.focusTarget && Math.hypot(p.x - buildLastPos.x, p.z - buildLastPos.z) > 0.05) {
      cameraRig.focusTarget = null;
      cameraRig.focusMix = 0.6;
    }
    buildLastPos = { x: p.x, z: p.z };
  }, 150);
  let topHint = false; // 現在亮著的綠格子是「放得上去」的提示
  function selectFurn(cell, layer = 0) {
    buildFocus(cell);
    furnSel = cell ? { x: cell.x, z: cell.z, layer } : null;
    homeRoom.select(furnSel, layer);
    {
      // ⬆️ 選到小東西：放得上去的桌子、櫃子亮綠色，再點一下就放上去
      const it = cell && stackAt(homeRoom.home?.items, cell.x, cell.z)[layer];
      const tops = it ? homeRoom.topCells(it.i, cell) : [];
      if (tops.length) {
        homeRoom.bulkMarks(tops, 0x8fe39a);
        topHint = true;
        tipOnce('puttop', t('⬆️ 點綠色的桌子、櫃子，就能把它放上去'));
      } else if (topHint) (topHint = false), homeRoom.bulkClear();
    }
    // 選到家具：下面的背包留著（可以一直擺），動作用家具頭上的小按鈕；點到空格：下面列出可以放這格的東西
    const has = cell && stackAt(homeRoom.home?.items, cell.x, cell.z).length;
    buildPanel.select(cell && !has ? { x: cell.x, z: cell.z } : null);
    furnPop.querySelector('[data-fop="fish"]').hidden = !(has && CATALOG_BY_ID[stackAt(homeRoom.home.items, cell.x, cell.z)[layer]?.i]?.fish);
    // 作者 11/22：獎盃展示牆按了沒反應 → 上面能放東西的家具（櫃子、桌子、地墊），多一顆「⬆️ 放上去」，下面列出背包裡可以放的
    {
      const st = has ? stackAt(homeRoom.home.items, cell.x, cell.z) : [];
      const inv = homeRoom.home?.inv ?? {};
      const left = (id) => (inv[id] ?? 0) - (homeRoom.home?.items ?? []).filter((it) => it.i === id).length;
      furnPop.querySelector('[data-fop="stack"]').hidden = !(has && Object.keys(inv).some((id) => left(id) > 0 && canAddTo(st, id)));
    }
    furnPop.querySelector('[data-fop="buy"]').hidden = !(has && canRebuy(CATALOG_BY_ID[stackAt(homeRoom.home.items, cell.x, cell.z)[layer]?.i]));
    // 🍽️ 12/13 作者（迷宮裡的餐桌走過去很遠）：自己家的餐桌，布置時點一下就能擺料理、收回來
    furnPop.querySelector('[data-fop="dine"]').hidden = !(has && homeRoom.mine && stackAt(homeRoom.home.items, cell.x, cell.z).some((it) => CATALOG_BY_ID[it.i]?.dine));
  }
  // 🔘 選到家具：頭上浮一排小按鈕（轉向、移動、收起），跟著家具走
  const furnPop = document.createElement('div');
  furnPop.className = 'furn-pop';
  furnPop.hidden = true;
  furnPop.innerHTML = `<button type="button" data-fop="rotate">🔄<small>${t('轉向')}</small></button><button type="button" data-fop="move">✋<small>${t('移動')}</small></button><button type="button" data-fop="remove">📦<small>${t('收起')}</small></button><button type="button" data-fop="fish" hidden>🐠<small>${t('放魚')}</small></button><button type="button" data-fop="stack" hidden>⬆️<small>${t('放上去')}</small></button><button type="button" data-fop="dine" hidden>🍽️<small>${t('擺料理')}</small></button><button type="button" data-fop="buy" hidden>🛒<small>${t('再買')}</small></button>`;
  document.getElementById('ui').appendChild(furnPop);
  furnPop.addEventListener('pointerdown', (e) => e.stopPropagation());
  furnPop.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-fop]');
    if (!b || !furnSel || buildPanel.busy) return;
    const op = b.dataset.fop;
    if (op === 'move') return buildPanel.startMove(furnSel); // ✋ 再點地板、桌子、櫃子就搬過去（按住直接拖也可以）
    if (op === 'buy') return rebuyFurn(stackAt(homeRoom.home?.items, furnSel.x, furnSel.z)[furnSel.layer]);
    if (op === 'dine') {
      const c = { x: furnSel.x, z: furnSel.z };
      selectFurn(null); // 小按鈕收起來，不要壓在擺料理的視窗上
      return openDine(c, true, false);
    }
    if (op === 'stack') {
      buildPanel.cell = { x: furnSel.x, z: furnSel.z };
      buildPanel.fishPick = null;
      return buildPanel.render();
    }
    if (op === 'fish') {
      // 🐠 魚缸：下面換成選魚
      buildPanel.cell = { x: furnSel.x, z: furnSel.z };
      buildPanel.fishPick = furnSel.layer;
      return buildPanel.render();
    }
    buildPanel.busy = true;
    await buildPanel.onEdit?.(op, { x: furnSel.x, z: furnSel.z, l: furnSel.layer });
    buildPanel.busy = false;
    if (op === 'remove') selectFurn(furnSel && stackAt(homeRoom.home?.items, furnSel.x, furnSel.z).length ? furnSel : null, 0);
    else buildPanel.render();
  });
  // 🛒 選到的家具直接「再買一個」（作者 11/15：不用跑去小舖）；同樣顏色，買了放進背包
  const canRebuy = (f) => !!f && !f.gift && !f.craft && !f.box && (f.price ?? 0) > 0;
  async function rebuyFurn(it) {
    const f = CATALOG_BY_ID[it?.i];
    if (!canRebuy(f)) return;
    const c = it.c ?? 0;
    const ok = await confirmBuy.ask({ icon: f.icon, name: t(f.zh), price: f.price, desc: t('同樣的顏色，買了會放進背包'), coins: pinecones });
    if (!ok) return;
    buildPanel.busy = true;
    const res = await buyItem(f.id, c, true);
    buildPanel.busy = false;
    buildPanel.render();
    if (res) hud.toast(t('🛒 又買了一個 {icon} {name}，在背包裡（點一下就擺出來）', { icon: f.icon, name: t(f.zh) }), 3500);
  }
  // 🛠️ 12/27：小按鈕在家具上面排成一圈（看得到幾顆就平均分）
  const FAN = 88;
  let fanKey = '';
  let fanHalf = 0; // 這一圈左右各有多寬
  function fanPop() {
    const bs = [...furnPop.children].filter((b) => !b.hidden);
    const key = bs.map((b) => b.dataset.fop).join();
    if (key === fanKey) return;
    fanKey = key;
    const step = Math.min(0.68, 2.9 / Math.max(1, bs.length - 1));
    bs.forEach((b, i) => {
      const a = (i - (bs.length - 1) / 2) * step;
      b.style.left = `${Math.round(Math.sin(a) * FAN)}px`;
      b.style.top = `${Math.round(-Math.cos(a) * FAN)}px`;
    });
    fanHalf = Math.sin(Math.min(Math.PI / 2, ((bs.length - 1) / 2) * step)) * FAN + 32;
  }
  const _popV = new THREE.Vector3();
  function placeFurnPop() {
    if (topHint && !furnSel) (topHint = false), homeRoom.bulkClear(); // 復原、全部收起之後，綠格子跟著收
    const top = buildPanel.active && inHome() && furnSel && !homeRoom.dragging && !buildPanel.moving && !buildPanel.cell ? homeRoom.selTop : null;
    if (!top) {
      furnPop.hidden = true;
      return;
    }
    _popV.copy(top).project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    const x = r.left + ((_popV.x + 1) / 2) * r.width;
    const y = r.top + ((1 - _popV.y) / 2) * r.height;
    furnPop.hidden = _popV.z > 1;
    fanPop();
    furnPop.style.left = `${Math.round(Math.min(r.right - fanHalf, Math.max(r.left + fanHalf, x)))}px`;
    furnPop.style.top = `${Math.round(Math.max(74 + FAN + 26, y + 22))}px`;
  }
  {
    const dom = renderer.domElement;
    let down = null;
    dom.addEventListener(
      'pointerdown',
      (e) => {
        down = null;
        if (!buildPanel.active || !inHome() || buildPanel.busy || buildStamp.on || buildBulk.on) return; // 🖐️ 拿著家具時交給 BuildStamp；📋 複製貼上時交給 BuildBulk
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const cell = homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom);
        down = { x: e.clientX, y: e.clientY, id: e.pointerId, cell, dragging: false };
        if (cell?.hit && !buildPanel.moving) {
          // 點到家具：這次不轉鏡頭（攔下來，鏡頭收不到這個 pointerdown）
          e.stopImmediatePropagation();
          dom.setPointerCapture?.(e.pointerId);
        }
      },
      { capture: true },
    );
    dom.addEventListener('pointermove', (e) => {
      if (!down?.cell?.hit || e.pointerId !== down.id || buildPanel.moving) return;
      if (!down.dragging) {
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
        if (!homeRoom.dragStart(down.cell, down.cell.layer)) return;
        down.dragging = true;
        buildPanel.dragHint(true);
      }
      homeRoom.dragTo(homeRoom.putCellAt(e.clientX, e.clientY, camera, dom, stackAt(homeRoom.home?.items, down.cell.x, down.cell.z)[down.cell.layer ?? 0]?.i));
    });
    dom.addEventListener('pointerup', async (e) => {
      const d = down;
      down = null;
      if (!d || e.pointerId !== d.id) return;
      if (dom.hasPointerCapture?.(e.pointerId)) dom.releasePointerCapture(e.pointerId);
      if (!buildPanel.active || !inHome()) return homeRoom.dragEnd();
      if (d.dragging) {
        const g = homeRoom.dragging;
        const from = { x: d.cell.x, z: d.cell.z };
        if (g?.target && g.ok && (g.target.x !== from.x || g.target.z !== from.z)) {
          const to = { x: g.target.x, z: g.target.z };
          const ok = await buildPanel.dragMove(from, g.l, to);
          homeRoom.dragEnd();
          buildPanel.setHold(null);
          selectFurn(ok ? to : from, 0);
        } else {
          if (g?.target && !g.ok) hud.toast(t('那一格放不下，換一格試試'));
          homeRoom.dragEnd();
          buildPanel.setHold(null);
          selectFurn(from, d.cell.layer ?? 0);
        }
        return;
      }
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || !d.cell) return; // 拖曳＝轉鏡頭
      const cell = { x: d.cell.x, z: d.cell.z };
      // 「✋ 移動」按鈕：點的這格就是要搬去的地方
      if (buildPanel.moving) {
        const to = await buildPanel.moveTo(cell);
        if (to) selectFurn(to, Math.max(0, stackAt(homeRoom.home?.items, to.x, to.z).length - 1));
        return;
      }
      // ⬆️ 12/27 作者「直接點東西再點櫃子或桌子」：選著小東西時點桌子、櫃子＝放上去
      if (furnSel && d.cell.hit && (furnSel.x !== cell.x || furnSel.z !== cell.z)) {
        const from = { x: furnSel.x, z: furnSel.z };
        const l = furnSel.layer ?? 0;
        const it = stackAt(homeRoom.home?.items, from.x, from.z)[l];
        if (it && canPutOnTop(stackAt(homeRoom.home.items, cell.x, cell.z), it.i)) {
          if (await buildPanel.dragMove(from, l, cell)) {
            hud.toast(t('⬆️ 放上去了！不對的話按 ↩️ 復原'), 2200);
            selectFurn(cell, stackAt(homeRoom.home.items, cell.x, cell.z).length - 1);
          }
          return;
        }
      }
      // 點同一件第二次＝取消選取
      if (furnSel && furnSel.x === cell.x && furnSel.z === cell.z && furnSel.layer === (d.cell.layer ?? 0) && d.cell.hit) return selectFurn(null);
      if (furnSel && !d.cell.hit) return selectFurn(null); // 選到家具時點旁邊的空地＝放開（12/27）
      selectFurn(cell, d.cell.layer ?? 0);
    });
    dom.addEventListener('pointercancel', () => {
      if (down?.dragging) {
        homeRoom.dragEnd();
        buildPanel.dragHint(false);
      }
      down = null;
    });
  }
  // 試玩版：模擬整點小活動（?mini=fish / stone / wood / race / hunt）
  const demoMini = demo && ['fish', 'stone', 'wood', 'race', 'hunt'].includes(params.get('mini')) ? params.get('mini') : null;
  if (demoMini) {
    const spots = HUNT_SPOTS.filter((p) => spotFree(p)).sort(() => Math.random() - 0.5).slice(0, HUNT_COUNT).map((p) => ({ ...p, by: null }));
    let race = { next: 0, t0: 0 };
    const demoRoute = makeRaceRoute();
    let best = null;
    localMini = (ev, data) => {
      const pos = player.position;
      if (ev === 'race') {
        if (data.op === 'route') return { ok: true, next: race.next, route: demoRoute };
        const i = data.i;
        if (i === 0) race = { next: 1, t0: performance.now() };
        else if (i !== race.next) return { ok: false, reason: 'order', next: race.next };
        if (i === 0) return { ok: true, next: 1 };
        if (i < RACE_LANTERNS.length - 1) return { ok: true, next: (race.next = i + 1) };
        const time = Math.round((performance.now() - race.t0) / 100) / 10;
        race = { next: 0, t0: 0 };
        const isBest = best == null || time < best;
        if (isBest) best = time;
        miniState.top = [{ name: myName, time: best }];
        hud.setMini(currentMini());
        return { ok: true, next: 0, time, best: isBest, rank: 1 };
      }
      if (ev === 'grab') {
        const sp = spots[data.i];
        if (!sp || sp.by || Math.hypot(pos.x - sp.x, pos.z - sp.z) > 3) return { ok: false };
        sp.by = myName;
        return { ok: true, left: spots.filter((p) => !p.by).length };
      }
      return null;
    };
    setTimeout(() => applyMini({ kind: demoMini, active: true, endsIn: 600, spots, top: [] }, true), 3500);
  }
  if (demo) {
    setTimeout(() => welcome.maybeShow(), 2500); // 試玩版沒有伺服器，也打個招呼
    setCoins(demo.pc);
    setMyHome(demo.home);
    document.getElementById('ui').insertAdjacentHTML('beforeend', `<div class="demo-badge">${t('🧪 試玩版：松果和帳篷只存在這台裝置')}</div>`);
  }
  net.on('homeUpdate', ({ home, owner }) => {
    // 作者 11/22：布置到一半，畫面變成別人家（還在編輯模式）→ 不是現在這個帳篷的更新一律不理
    if (owner && shownHomeOwner && owner !== shownHomeOwner) return;
    if (inHome()) {
      homeRoom.setHome(home, homeRoom.mine, true); // 同一個帳篷更新：留在幾樓、坐著的就繼續坐
      guestPanel.update(home);
    }
    if (homeRoom.mine) myHome = home;
    buildPanel.render();
  });

  // 買了帳篷還沒建帳號：提醒一次（換手機、清掉瀏覽器資料就找不回來）
  const nudgeEl = document.createElement('div');
  nudgeEl.className = 'welcome save-nudge';
  nudgeEl.hidden = true;
  nudgeEl.innerHTML = `
    <div class="welcome-title">${t('⛺ 這是你的帳篷了！')}</div>
    <p>${t('建議建立帳號：之後換手機、換瀏覽器或清掉資料，用帳號密碼登入就能找回帳篷和松果。')}</p>
    <div class="welcome-btns">
      <button type="button" data-n="go">${t('👤 建立帳號')}</button>
      <button type="button" data-n="later" class="ghost">${t('之後再說')}</button>
    </div>`;
  document.getElementById('ui').appendChild(nudgeEl);
  nudgeEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  nudgeEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    nudgeEl.hidden = true;
    if (b.dataset.n === 'go') hud.onMeClick({ focusAccount: true });
    else hud.toast(t('之後想存檔，按上方的「👤 存檔」就可以'), 4000);
  });
  /**
   * 🌙 新朋友的「明天見」卡片：告訴他明天回來有什麼，順便請他建帳號存檔（換手機、清瀏覽器也找得回來）
   * 前兩天各出現一次（教學做完，或玩滿 15 分鐘）
   */
  function showSeeYou(kid = false) {
    if (!net.online) return;
    // 🌱 12/31：剛做完新手任務 → 只說一件事：下一份禮物是什麼（沒有 7 天禮的人照舊）
    const gift = kid && myNb?.next ? NB_GIFTS[myNb.next] : null;
    if (kid ? !gift && myAge >= 2 : myAge >= 2) return;
    const today = new Date().toDateString();
    try {
      if (localStorage.getItem('cozy-seeyou') === today) return;
      localStorage.setItem('cozy-seeyou', today);
    } catch {
      return;
    }
    const next = Math.min(9, 2 + Math.min(myStreak + 1, 7));
    const saved = hasAccount();
    const wire = (body) => {
      body.querySelector('#seeyou-save')?.addEventListener('click', () => {
        modal.close();
        hud.onMeClick?.({ focusAccount: true });
      });
      body.querySelector('#seeyou-ok')?.addEventListener('click', () => modal.close());
      // 🏕️ 12/31 作者「好」：第一天就有家 → 按一下直接買好、帶他進去
      body.querySelector('#seeyou-tent')?.addEventListener('click', async (e) => {
        const b = e.currentTarget;
        if (b.disabled) return;
        b.disabled = true;
        const ok = await buyItem('tent', 0, true);
        if (!body.isConnected || !modal.isOpen) return; // 等的時候自己關掉了：買好了，但不硬拉走
        modal.close();
        if (!ok) return;
        if (actions.state !== 'free') actions.stop();
        goHome();
        setTimeout(() => inMyHome() && hud.toast(myHome?.inv?.mug ? t('⛺ 歡迎回家！剛剛的馬克杯在背包裡，按「🛠️ 布置」擺出來吧') : t('⛺ 歡迎回家！這頂帳篷是你的了，關掉網頁再來都還在'), 6000), 2500);
      });
    };
    if (gift) {
      const n = myNb.next - myNb.d;
      const tent = !!myHome && !myHome.tent && pinecones >= TENT_PRICE;
      const pic = gift.type === 'outfit' ? `<img src="/pics/o/${gift.id}.webp" alt="" width="120" height="120">` : `<i>${gift.icon}</i>`;
      return modal.open(t('🎉 你學會了！'), `
      <div class="seeyou seeyou-gift">${pic}
        <p><b>${n === 1 ? t('明天回來，送你 {icon} {name}', { icon: gift.icon, name: nbName(gift) }) : t('{n} 天後回來，送你 {icon} {name}', { n, icon: gift.icon, name: nbName(gift) })}</b></p>
        ${tent ? `<p class="seeyou-have">${t('你有 {n} 顆松果，夠搭一頂自己的帳篷了 ⛺', { n: pinecones })}</p><button type="button" class="seeyou-save" id="seeyou-tent">${t('🏕️ 搭起我的帳篷（{p} 🌰）', { p: TENT_PRICE })}</button>` : ''}
        <button type="button" class="seeyou-save${tent ? ' seeyou-alt' : ''}" id="seeyou-ok">${tent ? t('之後再說') : t('好，明天見 🌙')}</button>
        ${saved ? '' : `<button type="button" class="seeyou-save ${tent ? 'seeyou-link' : 'seeyou-alt'}" id="seeyou-save">${t('👤 建立帳號存檔（30 秒）')}</button>`}
      </div>`, wire);
    }
    modal.open(t('🌙 明天見！'), `
      <div class="seeyou">
        <p>${t('營地每天都有新東西，明天記得回來看看：')}</p>
        <ul>
          <li>${t('🌰 明天一進來就送 {n} 顆松果（連續來越多）', { n: next })}</li>
          <li>${t('🌅 早上 9:30、晚上 9:30 營火時間：魚王、流星雨、松果加倍')}</li>
          <li>${t('👒 每天都有新的每日造型，朋友點你的連結進來玩 1 分鐘就拿到')}</li>
          <li>${t('🌙 晚上 7～11 點每半小時一場小活動')}</li>
        </ul>
        ${saved ? `<p class="seeyou-ok">${t('✅ 你已經有帳號了，換手機登入也找得回來')}</p>` : `<p class="seeyou-warn">${t('⚠️ 還沒建帳號：松果、帳篷只存在這台裝置，清掉瀏覽器資料或換手機就找不回來')}</p>
        <button type="button" class="seeyou-save" id="seeyou-save">${t('👤 建立帳號存檔（30 秒）')}</button>`}
        <p class="seeyou-tip">${t('💡 把這個網頁加到主畫面或書籤，下次一點就到')}</p>
      </div>`, wire);
  }
  setTimeout(() => showSeeYou(), 15 * 60000);
  function showSaveNudge() {
    shopPanel.close();
    nudgeEl.hidden = false;
  }

  // ---------- 帳號（選填）：註冊、登入、登出 ----------
  const ACCOUNT_KEY = 'cozy-campfire-account';
  const accountName = () => {
    try {
      return localStorage.getItem(ACCOUNT_KEY);
    } catch {
      return null;
    }
  };
  const accountErr = {
    badName: t('帳號要 3～16 個字（中英文、數字、底線）'),
    badPass: t('密碼至少要 6 個字'),
    taken: t('這個帳號已經有人用了，換一個吧'),
    already: t('這個瀏覽器已經建立過帳號了，請直接登入'),
    wrong: t('帳號或密碼不對'),
    locked: t('錯太多次了，請 10 分鐘後再試'),
    tooFast: t('太快了，等一下再試'),
    noVid: t('還沒連上伺服器，等一下再試'),
  };
  const account = () => ({
    user: accountName(),
    // 🎭 作者分身：作者看得到「換成分身」、分身看得到「換回本尊」，別人都沒有
    alt: isAlt() ? t('🎭 換回本尊') : myAuthor ? t('🎭 換成分身') : '',
    onAlt: async () => {
      if (isAlt()) return void switchTo();
      const r = await net.request('altGo', {});
      if (!r?.ok || !switchTo(r.vid)) hud.toast(t('沒換成，再試一次'), 3000);
    },
    onRegister: async (user, pass) => {
      const res = await net.request('register', { user, pass });
      if (!res) return t('還沒連上伺服器，等一下再試');
      if (!res.ok) return accountErr[res.reason] ?? t('建立失敗，再試一次吧');
      try {
        localStorage.setItem(ACCOUNT_KEY, res.user);
      } catch {
        /* 存不了也沒關係 */
      }
      // 有帳號了：把目前的名字和外型固定下來，之後重新整理不會再變
      profile = { ...profile, custom: true, customLook: true, lookAt: Date.now() };
      saveProfile(profile);
      pushLook();
      hud.toast(t('👤 帳號建立好了！換手機時用「{user}」登入就能找回松果和帳篷', { user: res.user }), 5000);
      return null;
    },
    onLogin: async (user, pass) => {
      const res = await net.request('login', { user, pass });
      if (!res) return t('還沒連上伺服器，等一下再試');
      if (!res.ok) return accountErr[res.reason] ?? t('登入失敗，再試一次吧');
      try {
        localStorage.setItem('cozy-campfire-vid', res.vid);
        localStorage.setItem(ACCOUNT_KEY, res.user);
        localStorage.setItem('cozy-adopt-look', '1'); // 重新進來時用帳號裡的名字和外型（不要被這台原本的隨機名字蓋掉）
      } catch {
        /* 無痕模式 */
      }
      location.reload(); // 用帳號的資料重新進來
      return null;
    },
    onLogout: () => {
      try {
        localStorage.removeItem(ACCOUNT_KEY);
        localStorage.removeItem('cozy-campfire-vid'); // 登出後變回新的訪客
      } catch {
        /* 無痕模式 */
      }
      location.reload();
    },
  });

  // ---------- 手機版面：左上角的資訊排成一欄，才不會互相重疊 ----------
  if (mobile) {
    const stack = document.createElement('div');
    stack.className = 'm-stack';
    document.getElementById('ui').appendChild(stack);
    // 營火火力條放到標題旁邊，按鈕列（人數、分流、名字、松果⋯）就能排到最上面
    document.querySelector('.title')?.appendChild(document.getElementById('fire-meter'));
    for (const id of ['online', 'lake-news', 'sound-unlock', 'today', 'nb-line', 'event-line', 'mini-line', 'ritual', 'pomodoro']) {
      const el = document.getElementById(id);
      if (el) stack.appendChild(el);
    }
    // 手機：比較少用的按鈕（邀朋友、圖鑑、存檔、分流）收進「⋯」，點了才展開
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'more-chip';
    more.textContent = '⋯';
    more.title = t('更多');
    more.addEventListener('pointerdown', (e) => e.stopPropagation());
    more.addEventListener('click', () => {
      const open = document.body.classList.toggle('m-more');
      more.textContent = open ? '✕' : '⋯';
    });
    document.getElementById('online')?.appendChild(more);
  } else {
    // 電腦版：左上那幾行（按鈕列、累計、營火時間、小活動）也排成一欄，字放大後才不會互相疊到
    const dstack = document.createElement('div');
    dstack.className = 'd-stack';
    document.getElementById('ui').appendChild(dstack);
    for (const id of ['online', 'lake-news', 'today', 'nb-line', 'event-line', 'mini-line']) {
      const el = document.getElementById(id);
      if (el) dstack.appendChild(el);
    }
    // 🪟 12/20 小視窗模式（日本玩家小雞：視窗切一半、一邊工作一邊開著，字和按鈕把畫面蓋住）
    //   視窗窄於 1000 或矮於 700 自動切成精簡介面：字小一點、少用的按鈕收進「⋯」、不重要的字藏起來、聊天紀錄只留兩行
    //   右上「🔍」可以自己選：自動／精簡／標準（記在這台電腦）
    {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'more-chip d-more';
      more.textContent = '⋯';
      more.title = t('更多');
      more.addEventListener('click', () => {
        const open = document.body.classList.toggle('m-more');
        more.textContent = open ? '✕' : '⋯';
      });
      document.getElementById('online')?.appendChild(more);
      const KEY = 'cc_ui_size';
      const pref = () => {
        try {
          return localStorage.getItem(KEY) || 'auto';
        } catch {
          return 'auto';
        }
      };
      const apply = () => {
        const p = pref();
        const sw = p === 'small' || (p === 'auto' && (innerWidth < 1000 || innerHeight < 700));
        document.body.classList.toggle('sw', sw);
        document.body.classList.toggle('sw-xs', sw && (innerWidth < 640 || innerHeight < 480)); // 很小的視窗：再收一點
        if (!sw) document.body.classList.remove('m-more'), (more.textContent = '⋯');
        sizeBtn.textContent = { auto: '🔍', small: '🔎', normal: '🖥️' }[p];
        if (sw) sizeTip();
      };
      // 💡 12/20 作者：第一次縮小視窗 → 🔍 亮燈＋泡泡教學（這台電腦只跳一次；點了或 15 秒後收起來）
      const TIP_K = 'cc_glow_uisize';
      let tipOn = false;
      const tipSeen = () => {
        try {
          return !!localStorage.getItem(TIP_K);
        } catch {
          return true;
        }
      };
      const tipOff = () => {
        if (!tipOn) return;
        tipOn = false;
        try {
          localStorage.setItem(TIP_K, '1');
        } catch {}
        sizeBtn.classList.remove('tut-glow');
        sizeBtn.querySelector('.fc-bubble')?.remove();
        more.classList.remove('tut-glow');
      };
      const sizeTip = () => {
        if (tipOn || tipSeen()) return;
        tipOn = true;
        sizeBtn.classList.add('tut-glow', 'fc-tip-host');
        more.classList.add('tut-glow');
        sizeBtn.insertAdjacentHTML('beforeend', `<span class="fc-bubble below">${t('視窗變小了，畫面自動變精簡 ✨')}<br>${t('少用的按鈕在「⋯」裡；點 🔍 可以換介面大小')}</span>`);
        setTimeout(tipOff, 15000);
      };
      more.addEventListener('click', tipOff);
      const sizeBtn = document.createElement('button');
      sizeBtn.type = 'button';
      sizeBtn.className = 'ui-size-btn';
      sizeBtn.title = t('介面大小');
      sizeBtn.addEventListener('click', () => {
        tipOff();
        const next = { auto: 'small', small: 'normal', normal: 'auto' }[pref()];
        try {
          localStorage.setItem(KEY, next);
        } catch {}
        apply();
        hud.toast({ auto: t('🔍 介面大小：自動（視窗小的時候自動變精簡）'), small: t('🔎 介面大小：一直用精簡介面'), normal: t('🖥️ 介面大小：一直用標準介面') }[next], 3000);
      });
      document.getElementById('lang')?.before(sizeBtn);
      addEventListener('resize', apply);
      apply();
    }
    // 電腦版：右上角一欄（專注計時器在上、湖畔動態在下），才不會和左上那排按鈕疊在一起
    const rstack = document.createElement('div');
    rstack.className = 'r-stack';
    document.getElementById('ui').appendChild(rstack);
    for (const id of ['pomodoro']) {
      const el = document.getElementById(id);
      if (el) rstack.appendChild(el);
    }
  }

  // ---------- 掛機自動打盹 ----------
  // 超過 3 分鐘沒操作（或分頁切到背景），角色睡著、頭上冒 Zzz；一動就醒來。
  //   站著（free）：裹上毯子打盹
  //   坐著、釣魚、看星星、烤火⋯：維持原本的動作，頭垂下來打瞌睡（作者 11/13：有的人掛機會睡、有的不會）
  //   手機切到背景、鎖螢幕：馬上睡（手機切出去後瀏覽器很快就停了，等 1 分鐘會來不及送出去）
  //   電腦切分頁：1 分鐘後才睡（常常只是切去查個東西）
  // 用 setInterval 檢查：分頁在背景時畫面不會更新，但計時器還會跑，別人才看得到他睡著了。
  const AFK_SLEEP = Number(params.get('afk')) || 180;
  const HIDDEN_SLEEP = 60;
  const isTouch = () => document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;
  let autoSleep = false;
  let hiddenSince = 0;
  const setDoze = (on) => {
    dozing = on;
    if (player.character) player.character.doze = on;
    net.update(1, netState()); // 馬上告訴大家（背景時畫面迴圈不會跑）
  };
  const fallAsleep = () => {
    if (autoSleep || dozing || roomMgr?.busy) return;
    if (EMOTE_IDS.has(actions.state)) actions.forceFree(); // 🐛 12/22 跳舞跳到一半就離開：先停下來再裹毯子睡（以前會邊睡邊跳）
    if (actions.state === 'free') {
      forest.dropStone(player.character);
      actions.start('blanket');
      autoSleep = true;
      net.update(1, netState('blanket')); // 背景分頁不會跑畫面迴圈，直接送一次
    } else if (actions.state !== 'blanket' && actions.state !== 'sleep') {
      setDoze(true);
    }
  };
  document.addEventListener('visibilitychange', () => {
    hiddenSince = document.hidden ? performance.now() : 0;
    // 🎣 拉竿到一半切出去（鎖螢幕、回 LINE）：畫面會暫停，先告訴大家「坐回去釣魚了」（舉魚炫耀的話就繼續舉著）
    if (document.hidden && joined && actions.state === 'fish' && fishing.netAction === 'reel') net.update(1, netState('fish'));
    if (document.hidden && joined && !editing && isTouch()) fallAsleep();
  });
  setInterval(() => {
    if (!joined || editing) return;
    const idle = input.idleSeconds;
    const hiddenFor = hiddenSince ? (performance.now() - hiddenSince) / 1000 : 0;
    const awake = idle < 2 && !document.hidden; // 有操作（滑鼠、觸控、按鍵）
    if (dozing) {
      // 起身、換動作（例如釣到魚）或有操作：醒來
      if (awake || actions.state === 'free' || actions.state === 'blanket' || actions.state === 'sleep') setDoze(false);
      return;
    }
    if (!autoSleep) {
      if (idle > AFK_SLEEP || hiddenFor > HIDDEN_SLEEP) fallAsleep();
    } else if (actions.state !== 'blanket') {
      autoSleep = false; // 自己起身了（移動或按 Z）
    } else if (awake) {
      actions.stop();
      autoSleep = false;
    }
  }, 2000);
  // 打瞌睡時頭上也冒 Zzz（自己看得到）
  let dozeZzz = 0;
  const updateDozeZzz = (dt) => {
    if (player.character) player.character.doze = dozing; // 換造型後角色是新的，每幀補上
    if (!dozing) return void (dozeZzz = 0.6);
    dozeZzz -= dt;
    if (dozeZzz > 0) return;
    dozeZzz = 1.3 + Math.random() * 0.5;
    zzz.spawn(player.character.getHeadWorldPosition((updateDozeZzz._v ??= new THREE.Vector3())));
  };

  // ---------- Loop ----------
  const clock = new THREE.Clock();
  let joined = false;

  // 每一幀如果出錯：記下來、顯示一次，但遊戲繼續跑（不然整個畫面會停住，看起來像當機）
  let lastFrameError = '';
  const reportError = (err) => {
    const msg = String(err?.message || err).slice(0, 120);
    console.error('[遊戲錯誤]', err);
    if (msg === lastFrameError) return;
    lastFrameError = msg;
    hud.toast(t('⚠️ 發生小錯誤，已自動略過：{msg}', { msg }), 6000);
  };
  window.addEventListener('error', (e) => reportError(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason));

  // 🖥️ 電腦版自動調整畫質：連續幾秒畫面太卡（每秒不到約 40 張），就一步步降低負擔，不會再調回去
  //   第 1 步：營火的影子不畫（點光源影子每張要多畫 6 次整個場景，最吃效能）
  //   第 2 步：解析度降到 1.25 倍；第 3 步：降到 1 倍
  //   網址加 ?hq 可以關掉這個功能
  const autoQuality = { level: 0, sum: 0, n: 0, last: 0, wait: 6000 };
  const tuneQuality = (now) => {
    if (lowPower || params.has('hq') || autoQuality.level >= 3) return;
    const gap = now - autoQuality.last;
    autoQuality.last = now;
    // 剛載入、換房間、切回分頁的那幾張本來就會卡，不算
    if (gap > 250 || document.hidden) {
      autoQuality.wait = Math.max(autoQuality.wait, 2000);
      autoQuality.sum = autoQuality.n = 0;
      return;
    }
    if (autoQuality.wait > 0) {
      autoQuality.wait -= gap;
      return;
    }
    autoQuality.sum += gap;
    autoQuality.n++;
    if (autoQuality.sum < 3000) return;
    const avg = autoQuality.sum / autoQuality.n;
    autoQuality.sum = autoQuality.n = 0;
    if (avg < 25) return;
    autoQuality.level++;
    autoQuality.wait = 2000; // 降完先等一下再量
    if (autoQuality.level === 1) {
      campfire.light.castShadow = false;
      renderer.shadowMap.enabled = false;
      scene.traverse((o) => o.material && [].concat(o.material).forEach((m) => (m.needsUpdate = true)));
    } else {
      const pr = Math.min(window.devicePixelRatio, autoQuality.level === 2 ? 1.25 : 1);
      if (pr >= renderer.getPixelRatio()) return;
      renderer.setPixelRatio(pr);
      renderer.setSize(window.innerWidth, window.innerHeight);
      world.setPixelRatio(pr);
      campfire.setPixelScale(window.innerHeight * pr, camera.fov);
    }
    console.info(`[Cozy] 畫面有點卡，自動降低畫質（第 ${autoQuality.level} 步，平均 ${avg.toFixed(0)}ms／張）`);
  };

  let lastFrame = 0;
  let frameNo = 0;
  /** 📱 平板每秒 60 張（跑不動自動退回 30 張；網址 ?fps30 可以強制 30 張） */
  const tabletFast = {
    on: tablet && !safeMode && !params.has('fps30'),
    sum: 0,
    n: 0,
    check(gap) {
      if (gap > 250) return; // 切出去回來、載入卡一下不算
      this.sum += gap;
      this.n++;
      if (this.sum < 3000) return;
      const avg = this.sum / this.n;
      this.sum = this.n = 0;
      if (avg > 25) {
        this.on = false;
        console.info(`[Cozy] 平板跑不到每秒 60 張（平均 ${avg.toFixed(0)}ms），改回每秒 30 張`);
      }
    },
  };
  // ?fps：畫面左下角顯示每秒張數（比對效能用）
  let fpsEl = null;
  let fpsN = 0;
  let fpsT = performance.now();
  if (params.has('fps')) {
    fpsEl = document.createElement('div');
    fpsEl.style.cssText = 'position:fixed;left:8px;bottom:60px;z-index:50;padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.6);color:#9f9;font:12px monospace;pointer-events:none';
    document.body.appendChild(fpsEl);
  }
  let booted = false;
  let wasFishing = false;
  const rideAgain = new RideAgainBtn(() => actions.state === 'free' && actions.ride()); // 🚲 12/9 營地下車後再騎上去
  renderer.setAnimationLoop((now) => {
    tuneQuality(now);
    if (lowPower) {
      const idle = document.body.classList.contains('is-idle');
      // 🔋 作者 11/27「手機很耗電」：手放開超過 8 秒、角色也沒在走（坐著、釣魚等魚、聊天看別人）→ 每秒 20 張就夠順
      const calm = !idle && !actions.boat && input.idleSeconds > 8 && Math.hypot(player.velocity.x, player.velocity.z) < 0.05;
      // 📱 作者 11/27「平板玩有點頓」：平板螢幕大，每秒 30 張看得出來 → 平板先試每秒 60 張（手放開時 30 張），
      //   跑不動（連續 3 秒平均不到約 40 張）就自動退回跟手機一樣，不會更卡
      const fast = tabletFast.on;
      const minGap = idle ? 1000 / 12 : calm ? 1000 / (fast ? 30 : 20) : 1000 / (fast ? 60 : 30);
      if (now - lastFrame < minGap - 2) return; // 跳過這一張，省電
      if (fast && !idle && !calm && lastFrame) tabletFast.check(now - lastFrame);
      lastFrame = now;
    }
    try {
      frame();
    } catch (err) {
      reportError(err);
    }
    // 第一張畫面畫完就收起載入畫面（就算這張出了小錯也要收，不然玩家會一直卡在「正在生火」）
    if (!booted) {
      booted = true;
      window.__bootDone?.();
    }
  });

  // ---------- 👉 帶我去（新手第 1、2 步：自己走到營火／圓木，走到圓木就坐下） ----------
  /** @type {null | { kind: 'fire'|'seat', best: number, stuckT: number, sideT: number, side: number, tries: number }} */
  let autoWalk = null;
  const stopAutoWalk = (msg) => {
    autoWalk = null;
    input.autoMove = null;
    if (ritual) ritual.walking = false;
    if (msg) hud.toast(msg, 3500);
  };
  function stepAutoWalk(dt) {
    if (!autoWalk) return;
    const rid = roomMgr.current.id;
    // 🎣 去湖邊：從營火走進湖邊的路口，換到湖畔碼頭後接著走到碼頭盡頭（作者 11/15：第 5 步釣魚也要帶我去）
    if (autoWalk.kind === 'lake' && rid === 'lake_dock') Object.assign(autoWalk, { kind: 'dock', best: Infinity, stuckT: 0, tries: 0 });
    if (autoWalk.hop && rid !== 'forest_main') return; // 正在回營火
    const okRoom = autoWalk.kind === 'dock' ? rid === 'lake_dock' : rid === 'forest_main';
    if ((autoWalk.kind === 'xbox' || autoWalk.kind === 'snow' || autoWalk.kind === 'nytree' || autoWalk.kind === 'nywish' || autoWalk.kind === 'stage' || autoWalk.kind === 'egg' || autoWalk.kind === 'bigegg') && rid !== 'forest_main') return; // 🎁⛄ 換房間中，等到了營火廣場再走
    // 🐛 12/22 坐著（烤完棉花糖還坐在木頭上）按「帶我去」沒反應 → 還沒開始走以前先幫他站起來；丟木頭的動作等它做完
    if (!input.userMoving && okRoom && actions.state !== 'free' && !autoWalk.go) {
      if (actions.state === 'addWood') return;
      autoWalk.go = true;
      actions.stop();
    }
    if (input.userMoving || !okRoom || actions.state !== 'free') return stopAutoWalk();
    autoWalk.go = true;
    const p = player.position;
    const tg = autoWalk.kind === 'pot' ? POT_POS : autoWalk.kind === 'egg' ? EG_TABLE : autoWalk.kind === 'bigegg' ? EG_BIG : autoWalk.kind === 'stage' ? forest.stage.pos : autoWalk.kind === 'nytree' ? forest.wishTree.pos : autoWalk.kind === 'nywish' ? forest.shrineFront : autoWalk.kind === 'snow' ? forest.snowman.pos : autoWalk.kind === 'xbox' ? forest.xevBox.pos : autoWalk.kind === 'seat' ? ritualState.freeSeat() : autoWalk.kind === 'lake' ? ritualState.lakeGate : autoWalk.kind === 'dock' ? ritualState.dockEnd : autoWalk.kind === 'pond' ? (autoWalk.to ??= ritualState.pondSpot()) : { x: 0, z: 0 };
    const stopAt = autoWalk.kind === 'pot' ? 1.2 : autoWalk.kind === 'egg' || autoWalk.kind === 'bigegg' ? 1.6 : autoWalk.kind === 'stage' ? 0.9 : autoWalk.kind === 'nytree' ? 2.6 : autoWalk.kind === 'nywish' ? 1.2 : autoWalk.kind === 'snow' ? 2.4 : autoWalk.kind === 'xbox' ? 1.3 : autoWalk.kind === 'seat' ? 0.75 : autoWalk.kind === 'lake' ? 0 : autoWalk.kind === 'pond' ? 0.3 : autoWalk.kind === 'dock' ? 0.8 : 2.4;
    let dx = tg.x - p.x;
    let dz = tg.z - p.z;
    const d = Math.hypot(dx, dz);
    // 🔥 去湖邊會經過營火：直線穿過營火和圓木那圈就繞著外圈走（不然會卡在圓木上）
    if (autoWalk.kind === 'lake' || autoWalk.kind === 'pond' || autoWalk.kind === 'pot' || autoWalk.kind === 'nywish') {
      const R = 2.7;
      const along = Math.max(0, Math.min(1, -(p.x * dx + p.z * dz) / (d * d || 1)));
      const cx = p.x + dx * along;
      const cz = p.z + dz * along;
      const pr = Math.hypot(p.x, p.z);
      // 🎣 12/31 從圓木上站起來時人在圈圈裡面：直線會撞到火的話，也先往外、再繞過去
      if ((pr > R - 0.3 && Math.hypot(cx, cz) < R) || (autoWalk.kind === 'pond' && pr <= R - 0.3 && Math.hypot(cx, cz) < 1.5 && along > 0)) {
        const ap = Math.atan2(p.x, p.z);
        let diff = Math.atan2(tg.x, tg.z) - ap;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const wa = ap + Math.sign(diff) * Math.min(Math.abs(diff), 0.8);
        dx = Math.sin(wa) * (R + 0.6) - p.x;
        dz = Math.cos(wa) * (R + 0.6) - p.z;
      }
    }
    if (d <= stopAt) {
      const kind = autoWalk.kind;
      stopAutoWalk();
      if (kind === 'seat') actions.handleAction('interact'); // 圓木：走到了就幫他坐下
      if (kind === 'dock' || kind === 'pond') actions.handleAction('roast'); // 碼頭盡頭、營火河畔：走到了就幫他甩竿
      if (kind === 'xbox') actions.onXevBox?.(); // 🎁 走到聖誕樹下：直接幫他拆（12/19：不再看畫面上的盒子在不在，伺服器會確認距離和今天拆過沒）
      if (kind === 'stage') contest.open(); // 👗
      if (kind === 'pot') actions.onCook(); // 🍲
      if (kind === 'nywish') shrinePanel.openEma(); // 🎋 直接打開寫繪馬
      if (kind === 'nytree') treePanel.open(); // 🎆 走到心願大樹：直接打開（裡面有「領 2027 髮箍」）
      return;
    }
    // 卡住（被石頭、木頭擋到）：往旁邊繞一下；繞 4 次還過不去就交給玩家
    if (d < autoWalk.best - 0.05) {
      autoWalk.best = d;
      autoWalk.stuckT = 0;
    } else if ((autoWalk.stuckT += dt) > 0.8) {
      autoWalk.stuckT = 0;
      autoWalk.best = d;
      autoWalk.side = -autoWalk.side;
      autoWalk.sideT = 0.7;
      if (++autoWalk.tries > 4) return stopAutoWalk(mobile ? t('走不過去，用左下角搖桿走走看 🕹️') : t('走不過去，用 WASD 走走看 🕹️'));
    }
    const dd = Math.hypot(dx, dz) || 1;
    let wx = dx / dd;
    let wz = dz / dd;
    if (autoWalk.sideT > 0) {
      autoWalk.sideT -= dt;
      const s2 = autoWalk.side;
      [wx, wz] = [wx * 0.35 - wz * s2, wz * 0.35 + wx * s2];
    }
    // 世界方向 → 搖桿方向（Player.update 的反過來；這個轉換剛好是自己的反矩陣）
    const yaw = cameraRig.yaw;
    const sn = Math.sin(yaw);
    const cs = Math.cos(yaw);
    const mx = wx * cs - wz * sn;
    const my = -wx * sn - wz * cs;
    const len = Math.hypot(mx, my) || 1;
    input.autoMove = { x: mx / len, y: my / len };
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05); // 切換分頁回來時避免瞬移
    const elapsed = clock.elapsedTime;
    const room = roomMgr.current;

    stepAutoWalk(dt);
    boatTick(dt);
    riverTick(dt);
    baitTick(dt);
    legendShow.update(dt, roomMgr.current.id);
    placeFurnPop();
    pillionTick();
    hand?.update(dt); // 🤝
    cocoa?.update(); // ☕
    mazeView();
    const action = actions.update(dt, input.hasMoveInput);
    gamepad.update(dt); // 🎮 沒接手把什麼都不做
    player.update(dt, input, cameraRig.yaw, room, elapsed, action);
    // 🗼 第一次踏上燈塔的旋轉樓梯：教一次怎麼爬（這台裝置只跳一次）
    if (room?.climbing && !climbTold) {
      climbTold = true;
      try {
        if (!localStorage.getItem('cc_climb')) hud.toast(t('🗼 往上推，就能爬到塔頂'), 5000);
        localStorage.setItem('cc_climb', '1');
      } catch {
        /* 不能存就算了 */
      }
    }
    // 🍄 蘑菇彈跳：角色跳起來（只是畫面上跳，位置不變）
    if (player.hopT > 0) {
      player.hopT = Math.max(0, player.hopT - dt);
      player.mesh.position.y += Math.sin(Math.min(1, player.hopT / 0.8) * Math.PI) * 0.9;
    }
    spiritGames.update(dt);
    boardUI.update(dt, elapsed);
    if (!actions.seat && !actions.boat && !['pillion', 'drive', 'carpool'].includes(actions.state)) {
      const { x, z } = player.position;
      if (roomMgr.current.id !== 'maze') remotes.pushOut(player.position, player.radius); // 🧭 12/26 迷宮路窄：兩個人並排停著就整條堵住 → 迷宮裡不互推
      const px = player.position.x - x;
      const pz = player.position.z - z;
      if (px || pz) (player.position.x = x), (player.position.z = z), player.moveBy(px, pz, roomMgr.current); // 🐛 12/22 被別人擠到牆的另一邊：推開也要檢查牆
    } // 🚲 12/22 坐後座不被推 // 坐在圓木上不要被旁邊的人推走
    spiritMeet.update(dt); // 🤝 12/18 先決定誰跟誰玩，下面小精靈更新時才會飛過去
    remotes.update(dt, elapsed, updateSpirits(dt));
    campCar.tick(dt);
    rpFx.update(dt);
    onsen.update(dt, elapsed); // ♨️ 泡湯的毛巾、熱氣
    eggFx.update(dt, elapsed);
    eggFx2.update(dt, elapsed);
    pairEmo.update(dt);
    newYear.update(dt);
    cnyRed.update(performance.now() / 1000);
    lantern.update();
    magicShow.update(dt); // 🪄 魔法裝的動作
    robotPals(dt); // 🤖 紙箱機器人
    showWho = whoNow();
    for (const o of outfitShows) o.update(dt); // 👘🍓🎓
    (player.character.inWorld = !wardrobe), (player.character.onBugSuit = bugSfx); // 🪁 試衣間裡先拿在手上看
    kitePals(dt); // 🪁
    rainParty(dt); // 🌧️
    magicCircle.update(dt); // ✨ 魔法陣（播完自己丟掉）
    if (roomMgr.current?.id === 'forest_main') owlFx.update(dt, elapsed, camera.position);
    if (actions.state !== lastMyState) {
      lastMyState = actions.state;
      if (!actions.emoteAs) pairEmo.start(actions.state);
      if (!actions.emoteAs && actions.state === 'pray') magicShow.pray(''); // 🪄 穿魔法洋裝自己拜拜也會演
      if (myEgg && !actions.emoteAs) eggPlay(() => player.character, actions.state, myEgg, ((st) => () => actions.state === st)(actions.state));
    }
    selfTagTick(dt);
    if (myRpUntil && myRpUntil < Date.now()) setMyCrown(0); // 🧧 1 小時到了
    net.update(dt, netState());
    cameraRig.showOff = fishing.showingOff;
    // 坐著釣魚：手機版左上的即時動態、活動時間先收起來，拉竿框、釣到的卡片才不會被擋
    const isFishing = actions.state === 'fish';
    if (isFishing !== wasFishing) {
      wasFishing = isFishing;
      document.body.classList.toggle('fishing', isFishing);
      if (!isFishing) social.resetPeek(); // 💬 釣完魚：聊天紀錄恢復顯示，「💬 N」歸零
    }
    // 舉著魚到處走：又坐下來釣魚、去做別的事（烤棉花糖、撿石頭、裹毯⋯）就收進魚簍
    if (trophy) {
      if (actions.state !== 'free' || forest.carrying) setTrophy(null);
      else if (player.character !== trophyChar) {
        player.character.setHeldFish?.(trophy.index, trophy.size, trophy.shiny);
        player.character.setProp('fish', true);
        trophyChar = player.character;
      }
    }
    cameraRig.update(dt);

    const goTo = roomMgr.update(dt, elapsed, camera);
    checkMini();
    if (goTo?.startsWith?.('zone:') && hand?.following()) {
      /* 🤝 跟著帶路的人一起換區 */
    } else if (goTo?.startsWith?.('zone:')) {
      // 🏕️ 走進中央草原的區域拱門：換到隔壁區
      const z = Number(goTo.slice(5));
      if (!zoneBusy) switchZone(z, z > campZone ? 'next' : 'prev');
    } else if (goTo && !hand?.following()) roomMgr.switchTo(goTo, switchOnServer); // 🤝 被牽著的人等帶路的人走進去才一起過去

    updateNearFade(camera, compactPortrait());
    updateDozeZzz(dt);
    zzz.update(dt);
    plazaZzz.update(dt);
    tmap?.update(dt, elapsed); // 🗺️ 靠近才看得到 ✕
    chickUI?.update(dt); // 🐣
    eggFest?.update(dt, elapsed); // 🥚
    squirrels?.update(dt, elapsed); // 🐿️
    diceParty?.update(dt);
    bubbles.update(dt, (id, v) => diceParty?.headOf(id, v) || (parrots?.headOf(id, v) ?? headOf(id, v))); // 🦜 鸚鵡的泡泡在鸚鵡頭上
    pomodoro.update(dt);
    audio.setFireStrength(campfire.strength);
    audio.updateListener(camera);
    rooms.treehouse_music.musicPlaying = audio.musicPlaying;

    hud.setFire(campfire.fuelRatio);
    hud.setSoundBlocked(joined && !audio.running); // 聲音還沒被瀏覽器放行時，顯示「點一下開啟聲音」
    if (mobile) {
      // 手機：互動按鈕跟著位置換（祈福處、告示牌），提示裡的按鍵換成按鈕圖示
      // 🛑 12/22 作者：「騎車中是否有個下車鈕」→ 騎車、坐後座時互動鈕變「下車」（原本還寫著「添柴」）
      if (['ride', 'pillion', 'drive', 'carpool'].includes(actions.state)) mobile.setInteract(['🛑', t('下車')]);
      else if (actions.state === 'free' && riderNear()) mobile.setInteract(['🚲', t('坐後座')]);
      else if (campCar.near()) mobile.setInteract(['🚙', t('上車')]); // 12/22 作者：平板沒有上車按鈕，要按「拜訪」才能上
      else mobile.setInteract(actions.state === 'free' || actions.seat || (actions.state === 'sofa' && actions.dineSeat) || (roomMgr.current === rooms.home && (actions.state === 'sofa' || actions.state === 'piano')) ? // 🍵🎹 作者 11/30：手機坐著也要有「喝茶」「再彈一段」按鈕
         (tmap?.hint() ?? eggFest?.hint() ?? chickUI?.hint() ?? squirrels?.hint() ?? roomMgr.current.interactHint?.(actions) ?? null) : null); // 坐在圓木上：互動按鈕變成「起身」
      // 🌱 12/17 作者：新手做到「烤一個棉花糖」時，手機一直亮的是「添柴」（E）→ 這一步改亮「🍡 烤」（F）
      const rh = actions.state === 'drive' ? ['📯', t('叭叭')] : (roomMgr.current.roastHint?.(actions) ?? null);
      const kidRoast = ritual?.active && ritual.task?.on === 'roast' && rh !== false;
      mobile.setRoast(kidRoast ? [rh?.[0] ?? '🍡', rh?.[1] ?? t('烤'), 'glow'] : rh);
      const p = padHtml(actions.prompt);
      hud.setPrompt(p && p.replace(/<kbd>([^<]*)<\/kbd>/g, (_, k) => {
        const icon = mobile.keyIcon(k);
        return icon ? `<kbd class="key-icon">${icon}</kbd>` : '';
      }).replace(/(<kbd class="key-icon">([^<]+)<\/kbd>\s*)\2\s*/gu, '$1')); // 12/22 按鈕圖示跟文字開頭的圖示一樣 → 只留一個（原本「⛄ ⛄ 摸摸大雪人」）
    } else hud.setPrompt(actions.state === 'free' && riderNear() ? t('<kbd>E</kbd> 🚲 坐後座') : campCar.near() ? t('<kbd>E</kbd> 🚙 上車') : actions.prompt);
    rideAgain.show(roomMgr.current === rooms.campground && rooms.campground.canRemount(actions, !!mobile)); // 🚲 12/9
    ritual?.update(dt, elapsed, ritualState);
    // 🪨 累計旅人・石頭那一行：只在石塔、石頭堆附近顯示
    if (roomMgr?.current.id === 'forest_main') {
      const p = player.position;
      const nc = garden.nearestCairn(p);
      const c = nc >= 0 ? garden.cairns[nc]?.spot : null;
      const d = Math.min(c ? Math.hypot(p.x - c.x, p.z - c.z) : 99, garden.pile ? Math.hypot(p.x - garden.pile.x, p.z - garden.pile.z) : 99);
      hud.setTodayNear(d < 4);
    } else hud.setTodayNear(false);
    document.body.classList.toggle('in-action', actions.state !== 'free');

    // 營火的點光源影子每次要把整個場景多畫 6 次：隔一幀才重畫一次（角色影子幾乎看不出差別）
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = (frameNo & 1) === 0;
    frameNo++;
    if (roomMgr.current?.id === 'tent_focus') focusPortal.render(dt, elapsed); // 🪟 紗網門外的營火廣場
    if (!starGaze?.render(dt, elapsed)) renderer.render(scene, camera); // 🔭 望遠鏡看星星：這時只畫天空
    if (fpsEl) {
      fpsN++;
      const now = performance.now();
      if (now - fpsT >= 1000) {
        const info = renderer.info.render;
        fpsEl.textContent = `${Math.round((fpsN * 1000) / (now - fpsT))} fps · ${info.calls} calls · ${Math.round(info.triangles / 1000)}k △`;
        fpsN = 0;
        fpsT = now;
      }
    }
  }

  /**
   * 🙈 作者自己的裝置：在 /stats 按「這台裝置不算進統計」，或網址加 ?nostat（無痕視窗測試時用）
   * 不算進來訪人數、停留時間、新旅人
   */
  function isStaff() {
    try {
      if (params.has('nostat')) localStorage.setItem('cozy-campfire-staff', '1');
      return localStorage.getItem('cozy-campfire-staff') === '1';
    } catch {
      return params.has('nostat');
    }
  }

  /** 這個瀏覽器的隨機代號（只用來算「今天有幾位旅人」，不含個人資料） */
  function visitorId() {
    try {
      let v = localStorage.getItem('cozy-campfire-vid');
      if (!v) {
        v = Math.random().toString(36).slice(2, 12);
        localStorage.setItem('cozy-campfire-vid', v);
      }
      return v;
    } catch {
      return '';
    }
  }

  // 下方操作說明：平常只顯示「移動、互動」，想看全部再展開
  document.getElementById('hint-toggle')?.addEventListener('click', (e) => {
    const hint = document.getElementById('hint');
    hint.classList.toggle('collapsed');
    e.currentTarget.textContent = hint.classList.contains('collapsed') ? t('⌨️ 更多操作') : t('收起');
  });

  // ---------- 進場：打開就直接在營火旁（不用先填資料） ----------
  let profile;
  // 內建角色才能選動物（用 .glb 模型時只有那一種）
  const isProcedural = character instanceof ProceduralFox;
  /** 👤 把名字和外型存進帳號（at＝最後改的時間，換裝置時比新舊用） */
  function pushLook() {
    net.request('saveLook', { name: profile.name, fur: profile.fur, species: isProcedural ? profile.species : 0, tail: profile.tail || '', ear: profile.ear || '', at: profile.lookAt ?? 0 });
  }
  const applyLook = ({ fur, species, tail = '', ear = '' }) => {
    const c = player.character;
    if (isProcedural && (c.speciesIndex !== species || (c.tailId ?? '') !== tail || (c.earId ?? '') !== ear)) {
      player.setCharacter(new ProceduralFox({ fur, species, tail, ears: ear }));
      applyWear();
      player.character.setAccessory?.(myReward);
    }
    player.character.setFur?.(fur);
    player.character.setProp?.('stone', forest.carrying);
  };
  if (params.get('name')) {
    profile = {
      name: params.get('name').slice(0, 12),
      fur: Number(params.get('fur')) || 0,
      species: Number(params.get('species')) || 0,
    };
  } else if (params.has('join')) {
    // 舊的進場畫面（網址加 ?join）
    input.enabled = false;
    document.body.classList.add('joining');
    profile = await new JoinScreen({ onPreview: applyLook, allowSpecies: isProcedural }).show();
    document.body.classList.remove('joining');
    input.enabled = true;
  } else {
    profile = autoProfile(isProcedural); // 每次進來都是新的隨機名字和樣子
  }
  joined = true;
  applyLook(profile);
  myName = profile.name;
  hud.setMe(myName);
  input.markActive();
  refreshOnline();

  // 「🦊 名字 ✏️」：隨時改名字、換動物
  let editing = false;
  hud.onMeClick = async ({ focusAccount = false } = {}) => {
    if (editing) return;
    editing = true;
    input.enabled = false;
    const next = await new JoinScreen({
      onPreview: applyLook,
      allowSpecies: isProcedural,
      edit: { name: myName, fur: profile.fur, species: profile.species, code: profile.code, custom: profile.custom, customLook: profile.customLook },
      account: account(),
      focusAccount,
    }).show();
    refreshAcctChip();
    input.enabled = true;
    editing = false;
    if (!next) return applyLook(profile); // 取消：換回原本的樣子
    profile = { ...profile, ...next };
    applyLook(profile);
    if (next.name !== myName || next.code !== undefined) {
      myName = next.name;
      hud.setMe(myName);
    }
    // 重新連線，讓大家看到新的名字和樣子（也重新判斷贊助頭飾）
    // 自己改過名字或外型：一定記住（有帳號的話，換裝置登入也會跟著回來）
    profile.custom = true;
    profile.customLook = true;
    profile.lookAt = Date.now(); // 👤 改名字／外型的時間：換裝置時「最後改的那台」為準
    saveProfile(profile);
    pushLook();
    net.setLook({ auto: !profile.custom, name: profile.name, fur: profile.fur, species: isProcedural ? profile.species : 0, tail: profile.tail || '', ear: profile.ear || '', code: profile.code || '', x: player.position.x, z: player.position.z, ry: player.rotationY });
    hud.toast(t('✨ 換好了，{name}', { name: myName }));
  };
  net.connect({
    name: profile.name,
    fur: profile.fur,
    species: isProcedural ? profile.species : 0,
    tail: profile.tail || '',
    ear: profile.ear || '',
    code: profile.code || '',
    vid: visitorId(),
    auto: !profile.custom, // 隨機名字：撞名時伺服器從 alts 換一個
    alts: Array.from({ length: 6 }, () => randomName()),
    touch: !!mobile,
    staff: isStaff(), // 作者自己的裝置：不算進統計
    with: params.get('with') || undefined, // 朋友的邀請連結
    src: detectSource(), // 來源統計：從哪個網站來的
    inapp: inAppKind() || undefined, // 📱 從 LINE、IG 等 App 內建瀏覽器或嵌入網頁進來（統計用）
    pwa: isStandalone() || undefined, // 📲 從手機桌面的圖示打開（統計用）
    ch: Math.floor(Number(profile.ch ?? params.get('ch')) || 0),
    room: roomMgr.current.id,
    x: player.position.x,
    z: player.position.z,
    ry: player.rotationY,
  });

  // 方便在瀏覽器 console 除錯（開發模式或網址加 ?debug）
  if (import.meta.env.DEV || params.has('debug')) {
    window.__cozy = { lookPic: wigPicture, poseFox, paintFox, furnPic: (id, o = {}) => snapshot(`${id}|dbg${JSON.stringify(o)}`, () => buildFurniture(id, o)), // 🧪 家具縮圖（?debug）
      shapePic: (id) => shopItemInfo(`shape_${id}`)?.img, // 🧪 帳篷造型縮圖（?debug）
      yardPic: (id) => snapshot(`yard_${id}`, () => buildYard(id)), // 🧪 門口擺設縮圖（?debug）
      wardrobeOpen: (slot, dex) => ((lookSlot = slot), dex ? fishingUI.openCreel('outfit') : openWardrobe()), // 🧪 衣櫃／造型圖鑑截圖（?debug）
      renderGarden: (r) => renderGarden(r, { tent: { mine: r.mine, hid: undefined, name: '' } }), // 🧪 renderGarden：?debug 截圖菜園用
    weekPick, startBuild: () => startBuild(), buildStamp, buildBulk, selectFurn: (c, l) => selectFurn(c, l), eggFx, eggFx2, newYear, owlFx, _setEgg: (v) => (myEgg = v), guestPanel, redpack, rpFx, teleportToPlot, legendShow, boardUI, renderer, forest, scene, camera, player, campfire, world, cameraRig, actions, input, hud, net, remotes, rooms, roomMgr, audio, pomodoro, fishing, fishingUI, social, bubbles, shrinePanel, noticePanel, channelPanel, cairnPanel, ritual, treePanel, shareCard, world, shopPanel, buildPanel, homeRoom: rooms.home, goHome, openBag, mySpirit, spiritGames, showDailyCard, sharePop, openMoveMap, openFriends, inviteUrl, _setBag: (d, bk) => ((dishes = d), (basket = bk)) };
  }
}

init().catch((err) => {
  console.error(err);
  window.__bootFail?.(); // 打不開 3D 畫面：在載入畫面上說明
});
