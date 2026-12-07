import { t } from '../i18n/i18n.js';
import { isXmas } from '../game/season.js';
import { isOpen, LAUNCH_1120, open1204, open1211 } from '../game/dailySpecial.js';

/**
 * 📰 重大更新公告：圖文小卡片，每次更新只出現一次（看過就記在這台裝置上）。
 * 要發新的公告：改 NEWS.id（例如換成新的日期）和 items 就好。
 */
export const NEWS = {
  id: '2026-11-12c', // 11/13 加了桌遊、營地地圖；c：加了🐸 青蛙跳出來（11/15 的更新另外一頁：NEWS_TENTS）
  title: () => t('✨ 小精靈來了！'),
  items: () => [
    ...NEW_1113(),
    { pic: '✨', title: t('可以養小精靈了'), text: t('到小舖「✨ 小精靈」買小精靈蛋（第一顆 100 🌰，馬上孵出來），小光點會飄在你肩膀旁邊，別人也看得到') },
    { pic: '🌱', title: t('玩遊戲會長大'), text: t('釣魚、添柴、煮菜、採集、餵料理都會長大：小光點 → 小精靈 → 長大（翅膀＋光環）') },
    { pic: '💧', title: t('看你怎麼玩決定樣子'), text: t('釣魚 💧、顧火煮菜 🔥、採集 🍃、休息聊天 ☁️、看星星許願 ⭐、迷霧森林採蘑菇 🍄') },
    { pic: '🥚', title: t('想多養幾隻'), text: t('再買孵蛋器（300 🌰，10 分鐘孵好）；可以取名字、收起來換一隻帶，一次帶 1 隻') },
    { pic: '🌟', title: t('長大後可以換樣子'), text: t('花 300 🌰 換成 6 種裡的任何一種') },
    { pic: '🎮', title: t('跟小精靈玩小遊戲'), text: t('每種小精靈的遊戲都不一樣：跳舞、追泡泡、躲貓貓、連星座⋯多養幾隻都玩玩看') },
    { pic: '💛', title: t('不會生病、不會離開'), text: t('沒來也沒關係，好幾天沒來它還會衝過來找你') },
    { pic: '❓', title: t('上方「✨ 小精靈」'), text: t('看它、摸摸它、餵它吃料理（喜歡的料理長更快）') },
    { pic: '📣', title: t('大聲公'), text: t('聊天框旁邊的 📣：花 30 🌰，說的話全營地都看得到') },
    { pic: '🚲', title: t('公用腳踏車'), text: t('帳篷營地每區入口都有一台，大家都能騎，按 E 騎、再按 E 下車') },
    { pic: '📢', title: t('以前的更新也看得到'), text: t('按「❓ 問題」→「📢 看更新公告」，可以往前翻以前的更新') },
  ],
};

/** 🏕️ 11/15：新帳篷開賣＋🍳 廚房餐桌＋🛠️ 拖曳布置（加在最上面，原本的留著） */
const NEW_1115 = () => [
  { pic: '🍳', title: t('廚房家具'), text: t('瓦斯爐、灶台、小烤箱可以在家煮料理；還有流理台、碗盤架') },
  { pic: '🍽️', title: t('餐桌請客'), text: t('把料理擺上餐桌，朋友來坐下就能吃一份，你也會拿到松果') },
  { pic: '✋', title: t('布置變好用了'), text: t('按住家具直接拖；背包一格一格；一鍵全部收起，可以重新擺') },
  { pic: '✨', title: t('寶藏變多、金松果一顆一顆冒出來'), text: t('營火寶藏 16 種；找金松果活動會不定時冒出下一顆') },
];

/** 🎲 營火桌遊＋🗺️ 營地地圖（作者 11/13：不要另開一頁，加在目前這一頁最上面，原本的內容留著） */
const NEW_1113 = () => [
  { pic: '🐸', title: t('桌遊新玩法：青蛙跳出來'), text: t('像戳戳樂一樣輪流戳一格，戳到青蛙跳出來的人就輸了，小朋友也會玩') },
  { pic: '🎲', title: t('坐在營火旁玩桌遊'), text: t('坐到營火的圓木上，按「🎲 桌遊」邀大家一起玩，2～6 人，贏的人 +2 🌰') },
  { pic: '🗺️', title: t('營地地圖'), text: t('帳篷營地入口的地圖看板、或「🧭 去哪裡 → 🗺️ 營地地圖」：看大家住哪裡，點帳篷就能傳送到他家門口') },
];

/** 🏕️ 11/15 新造型帳篷開賣（作者 11/15：5 間一起開賣，公告要有一欄新造型帳篷）——最新的一則，月票開不開都先給這則 */
export const NEWS_TENTS = {
  id: '2026-11-15f', // f：加了異色魚、每月限定魚（換 id 讓大家再看到一次）
  title: () => t('🏕️ 新造型帳篷開賣！'),
  items: () => [
    { pic: '✨', title: t('異色魚出現了'), text: t('每條魚有 1% 機會是不同顏色、閃閃發亮的異色版！圖鑑多了「✨ 異色」，收集完送 500 🌰') },
    { pic: '🍁', title: t('每月限定魚：楓葉魚'), text: t('11 月才釣得到；12 月還有雪花魚、聖誕紅鰭魚') },
    { pic: '🐌', title: t('蝸牛殼屋　🌰 120'), text: t('直立的大圓殼加上閉眼微笑的蝸牛，觸角上是會發光的小燈') },
    { pic: '🌸', title: t('花園溫室　🌰 200'), text: t('紅磚矮牆、白框玻璃，屋簷掛著爬藤小花，屋裡有一整排花架') },
    { pic: '🏮', title: t('和風小屋　🌰 250'), text: t('深色木板牆、格子窗透出暖暖的燈光，架高的木頭平台') },
    { pic: '🐻‍❄️', title: t('北極熊雪屋　🌰 800'), text: t('胖胖的雪白熊頭、粉嫩小門，屋裡有冰塊燈、雪地毯，窗外會飄雪') },
    { pic: '⛵', title: t('船屋　🎫 月票限定・🌰 1500'), text: t('地中海配色的兩層船屋，有樓梯和閣樓') },
    { pic: '🛒', title: t('到小舖「⛺ 帳篷外觀」看看'), text: t('買了可以隨時換回原本的帳篷，家具都會留著') },
    ...NEW_1115(),
  ],
};

/**
 * 📰 作者 11/28：韓國 MetaMoa 的線上雜誌「Moazine」專訪了營地 → 放進公告，讓玩家知道營地被報導了
 *   連結、徽章都是 MetaMoa 給的（徽章是他們網站上的圖片，點了會連到那篇專訪）
 */
const PRESS_URL = 'https://metamoa.com/moazine/mistforest';
const PRESS_BADGE = `<a class="upd-badge" href="${PRESS_URL}?ref=badge&amp;utm_source=badge&amp;utm_medium=referral&amp;utm_campaign=moazine-badge" target="_blank" rel="noopener"><img src="https://metamoa.com/moazine/badge-dark.svg" alt="모아진에 실린 공간" width="195" height="40" onerror="this.parentNode.style.display='none'"></a>`; // 圖片載不到就藏起來（上面還有文字連結）
export const pressNewsOn = () => isOpen({ from: '2026-11-28' });
export const NEWS_PRESS = {
  id: '2026-11-28',
  title: () => t('📰 營地被韓國雜誌報導了！'),
  items: () => [
    {
      pic: '📰',
      title: t('Moazine 專訪：迷霧森林露營地'),
      text: `${t('韓國的 MetaMoa 線上雜誌「Moazine」寫了一篇營地的專訪，標題是「不說話，只是看著火光也沒關係」。')}<br><a class="upd-link" href="${PRESS_URL}" target="_blank" rel="noopener">${t('👉 看報導（韓文，上方可以切換英文）')}</a>${PRESS_BADGE}`,
    },
    { pic: '🤝', title: t('文章裡寫到的'), text: t('大家一起添柴、烤棉花糖、湖邊釣魚、布置帳篷、森林傳說，還有陌生人一起把河神大鯉魚拉上來的那一刻') },
    { pic: '🔥', title: t('謝謝每一位旅人'), text: t('營地 11 月初開門，到現在已經有好幾千次的拜訪。疲憊的時候，就來營火旁坐一下吧') },
  ],
};

/** 🎣 12/4（五）凌晨 0 點：釣魚玩家更新（作者 11/29：推上去先藏著，到時間自動打開＋跳公告） */
export const news1204On = open1204;
export const NEWS_1204 = {
  id: '2026-12-04',
  title: () => t('🎣 釣魚玩家大更新！'),
  items: (payOn) => [
    // 作者 12/2：12/4 這一包全部寫進來（撒松果、釣竿限定魚、皇冠、釣客之路、船旗），最好玩的放前面
    { pic: '🐻', title: t('熊老闆的小攤車'), text: t('熊老闆每 15～20 分鐘會推著小攤車換地方，收的東西每天不一樣') + t('（營火廣場、湖畔碼頭、迷霧森林）') }, // 作者 12/3：熊老闆也本週開
    { pic: '🎨', title: `${t('🪵 屋裡地板')}・${t('🧱 屋裡牆壁')}`, text: t('🎨 屋裡的地板、牆壁可以換顏色、花色（小舖 → ⛺ 帳篷外觀）') },
    { pic: '🧧', title: t('撒松果（搶紅包）'), text: t('到營火旁的心願大樹點「🧧 在大樹下撒松果」：全營地公告 1 分鐘集合，時間到大家狂按「🌰 搶！」。撒的人戴 1 小時 👑 金冠') },
    { pic: '🎣', title: t('4 支新釣竿＋5 條釣竿限定魚'), text: t('小舖「🎣 釣具」：竹、碳纖維、黃金、星河。拿好釣竿才釣得到竹節魚、銀光刀魚、黃金燈籠鮟鱇、星河魟魚；馴鹿角魚只到 12/25') },
    { pic: '👑', title: t('皇冠和全營地紀錄'), text: t('釣到快要最大的尺寸就戴皇冠；每條魚誰釣過最大，「🏆 釣魚排行 → 👑 每條魚」看得到') },
    { pic: '🧭', title: t('釣客之路＋每週懸賞魚'), text: t('「📖 圖鑑 → 🧭 釣客之路」告訴你下一步；每週一換 3 條懸賞魚，釣到指定大小送任務章') },
    { pic: '🛥️', title: t('自己的船＋船上的旗子'), text: t('買一艘永久的船（🌰 2,000 起），取名字、選顏色；5 條釣竿限定魚都釣到，船上插金色大師旗，每頂皇冠多一面小旗') },
    // 作者 12/3：保底、每週最大魚、活餌、新手禮從 12/11 提早到這一包（都跟釣魚有關）
    { pic: '🏆', title: t('每週最大魚排行'), text: t('每週一凌晨重新開始，比這週釣到最大的一條；前 3 名下週名字前有 🏆，第 1 名送 🏅 週冠軍金牌') },
    { pic: '🍀', title: t('稀有魚保底'), text: t('連續 30 條都沒有 ★4 以上，下一條一定是 ★4 以上（釣魚大賽中不算）') },
    { pic: '🐛', title: t('活餌'), text: t('採集籃有 3 隻蟲就能掛（釣魚時按「🪱 魚餌」），10 分鐘稀有魚多一點，不用松果') },
    { pic: '🪱', title: t('特殊魚餌'), text: t('🌙 夜光餌（40 🌰）稀有魚多一點、晚上更多；⚓ 深水餌（60 🌰）魚比較大。每包 10 分鐘，釣魚大賽時不能用') },
    ...(payOn ? [{ pic: '🌈', title: t('月票調色釣竿'), text: t('有月票就能買月票版黃金、星河釣竿：自己選兩個顏色做漸層，隨時可以改') }] : []),
    { pic: '🦺', title: t('釣客造型＋5 款鞋子'), text: t('漁夫帽、釣魚背心、救生衣、雨鞋、魚簍、各種鞋子；「🎒 背包 → 👕 衣櫃」換穿') },
    { pic: '🐟', title: t('魚拓標本牆'), text: t('小舖「🪑 家具 → 🐟」：把自己釣過最大的魚做成標本掛在帳篷，有皇冠的魚是金框') },
    { pic: '🌱', title: t('新手 7 天禮'), text: t('來營地的第幾天就送什麼，不用連續來。') }, // 作者 12/3：新手禮也 12/4 開
  ],
};

/** 🏅 12/11（五）凌晨 0 點：本週小更新（作者 12/7：稱號、帳篷配置存檔、動作彩蛋的提示，當作本週小更新） */
export const news1211On = open1211;
export const NEWS_1211 = {
  id: '2026-12-11',
  title: () => t('🏅 本週小更新：稱號來了！'),
  items: () => [
    { pic: '🏅', title: t('稱號'), text: t('釣魚、烤棉花糖、採集、撒松果⋯玩出來的稱號可以收很多個，自己選今天戴哪一個，名字上面多一條緞帶，大家都看得到。「🎒 背包 → 🏅 稱號」看看你已經有哪些、還差多少') },
    { pic: '🔍', title: t('作者頒發的稱號'), text: t('有些稱號玩不出來，只有作者頒得了，送給幫營地很多忙的人') },
    { pic: '💾', title: t('帳篷配置存檔'), text: t('布置模式「💾 我的配置」：把現在的家具和地板、牆壁存起來，最多 3 種，一鍵換回來（家具是同一批，不用買兩份）') },
    { pic: '🧧', title: t('撒松果的謝謝和稱號'), text: t('搶到松果可以按「💌 謝謝」；撒越多稱號越亮：營地好心人、營地財神、營地大財神。心願大樹下看得到「這週大方的人」') },
    { pic: '🐉', title: t('魚王全營地第幾位'), text: t('第一次釣到魚王，大公告會寫你是全營地第幾位釣到的人') },
    { pic: '💡', title: t('彩蛋小提示'), text: t('在營火旁跳舞、拜拜，或營火時間到了，偶爾會有一點小提示（每種最多 3 次）') },
  ],
};

/** 🎄 聖誕活動（作者 11/24 同意方向；11/28：公告提早、跟樹下禮物盒同一天 12/17 出現；要改日子改這裡） */
export const xevNewsOn = () => isOpen({ from: '2026-12-17' });
export const NEWS_XEV = {
  id: '2026-12-17',
  title: () => t('🎄 聖誕活動開始了！'),
  items: () => [
    { pic: '🎁', title: t('樹下有你的聖誕禮物'), text: t('12/17～27 每天到營火廣場的大聖誕樹下，有一個「給你的」禮物盒，拆開 +10 🌰') },
    { pic: '🎣', title: t('拆開就送：拐杖糖聖誕釣竿'), text: t('連續拆禮物就送「🎄 聖誕外觀」：任何釣竿都能套成紅白拐杖糖，小燈泡會閃、浮標變聖誕色，加成照舊是你手上那支；聖誕活動限定，不賣') },
    { pic: '🛷', title: t('12/24 晚上 9 點：聖誕老人來了'), text: t('雪橇一定會飛過營火廣場，灑下一地小禮物盒，每人最多撿 3 個（每個 +5 🌰）；8:55 會先提醒') },
    { pic: '⛄', title: t('12/25：大家一起堆大雪人'), text: t('祈福處旁邊的雪堆按 E 一起堆：身體 → 頭 → 帽子圍巾，每完成一段有參加的人 +10 🌰；堆好的雪人會一直站到 1/6') },
    { pic: '💝', title: t('12/26～27：聖誕交換禮物'), text: t('假日活動特別場（早上 10 點到晚上 10 點）：全營地一起送出 100 個禮物；每到整點，大聖誕樹下冒出一個大禮物，先拿到的 +20 🌰') },
  ],
};

/** 🎄 12/1 聖誕更新（作者 11/16：精靈家具、小精靈造型、每日限定也跟聖誕一起發）。12/1 起（台北時間）才出現；?xmas=1 可以先看 */
const XMAS_AT = Date.parse('2026-11-27T00:00:00+08:00'); // 作者 11/19：提早到 11/27
export const xmasNewsOn = () => Date.now() >= XMAS_AT || isXmas();
export const NEWS_XMAS = {
  id: '2026-11-27', // 作者 11/19：聖誕提早到 11/27（畫面上的日期就是這個）
  title: () => t('🎄 聖誕節、⛵ 租船來了！'),
  items: (payOn) => [
    { pic: '🎄', title: t('營地變成聖誕風'), text: t('心願大樹變成大聖誕樹，營火廣場四周種滿小聖誕樹；帳篷營地、湖畔、迷霧森林也掛上燈串、下起小雪（到 1/6）') },
    { pic: '⛵', title: t('湖上租船'), text: t('湖畔碼頭旁邊的「⛵ 租船」看板：小獨木舟 1 人、小木船 2 人、天鵝船 4 人，划 10 分鐘；朋友走到船旁按 E 免費上船') },
    { pic: '🦈', title: t('船上才釣得到的魚'), text: t('大白鯊、翻車魚、皇帶魚、鬼頭刀、湖裡的小海豹⋯傳說釣到藍鯨寶寶，送 🐳 藍鯨帳篷！') },
    ...(payOn ? [{ pic: '💇', title: t('月票限定髮型'), text: t('有月票的人在「小舖 → 🎫 月票」用松果買：當月的 🎀 聖誕雙馬尾、⚡ 軟軟刺刺頭（各 200）；之前月份的也買得到（☁️ QQ 雲朵捲、⛅ 雲朵微捲短髮，各 300），上架後不會下架。還有新的「📎 髮夾」：❄️ 雪花、🦌 羊毛氈小麋鹿、🌸 花朵（各 50），每種頭髮、帽子都能一起戴') }] : []),
    { pic: '🍄', title: t('採集多了 18 種'), text: t('蘑菇、果實、野花、蟲蟲、湖邊石頭、貝殼各多 3 種（彩虹傘菇、星星莓、銀河花、藍閃蝶、紫水晶、金色螺貝⋯）；12～2 月還有 ❄️ 冬天限定 5 種') },
    { pic: '✨', title: t('一鍵布置、↩️ 復原'), text: t('布置時按背包旁的「✨ 一鍵布置」，勾選想擺的家具，自動幫你擺好（已經擺好的不會動）；擺錯了按上面的「↩️ 復原」回到上一步') },
    { pic: '🍳', title: t('料理圖鑑：再煮一次'), text: t('煮過的料理會寫吃了有什麼效果，按「🍳 再煮一次」自動挑材料，一按就煮好') },
    { pic: '🕒', title: t('任務本「🕒 今天」'), text: t('今天幾點有什麼活動一次看完，進行中的按「👉 帶我去」') },
    { pic: '🏛️', title: t('標本櫃：料理展示、傳說目擊牆'), text: t('捐一份煮好的料理進標本櫃；森林傳說經過時，第一個遇見的人名字會寫在目擊牆上') },
    { pic: '🐟', title: t('特殊魚飼料'), text: t('小舖「🎣 釣具」15 🌰 一包，放進背包；釣魚時按「🐟 撒」，10 分鐘內魚上鉤比較快') },
    { pic: '🎅', title: t('連續上線 3 天送聖誕造型'), text: t('聖誕帽、馴鹿角、紅綠雪人圍巾，連續來 3 天送 1 款，共 4 款') },
    { pic: '🍭', title: t('聖誕家具開賣'), text: t('小舖「🪑 家具」6 件、「🎫 月票」揮手雪人、麋鹿搖搖馬、雪橇椅、燈串拱門，「🚙 門口擺設」還有門口拱門和門上花圈（賣到 1/15）') },
    { pic: '🏮', title: t('新家具：日系、歐風、古風'), text: t('小舖「🪑 家具」多了 🏮 日系、🏰 歐風、🐉 古風三區：榻榻米、絨布沙發、太師椅、屏風、拉門⋯一直都有賣') },
    { pic: '⛩️', title: t('門口也有新擺設'), text: t('石燈籠、竹籬笆、枯山水、歐式路燈、玫瑰花拱門、紅燈籠、石獅子、竹林⋯；月票限定：小鳥居、小噴水池、小涼亭') },
    { pic: '🧣', title: t('小精靈聖誕配件'), text: t('聖誕帽、紅色／綠色雪人圍巾，每個 60 🌰，聖誕期間才賣') },
    { pic: '🍪', title: t('12 月限定圖鑑'), text: t('薑餅人（料理）、聖誕紅（野花）、馴鹿角甲蟲（蟲），還有雪花魚、聖誕紅鰭魚') },
    ...(payOn ? [{ pic: '📺', title: t('月票家具多了 11 件'), text: t('LED 大電視、泡泡浴缸、月亮吊床、彈簧床、化妝台…能泡澡、躺著搖、跳跳床，大家都看得到') }] : []),
    ...(payOn ? [{ pic: '🌟', title: t('月票限定聖誕家具'), text: t('會閃的豪華聖誕樹、下雪水晶球、聖誕小火車、聖誕壁爐，有月票就能用松果買') }] : []),
  ],
};

/** 🏞️ 11/22 先開（作者 11/22：營火河畔、小肥雞、種菜擴充先開，11/27 才不會一次太多） */
export const news1122On = () => isOpen({ from: '2026-11-22' });
export const NEWS_1122 = {
  id: '2026-11-22b',
  title: () => t('📒 任務本、🧹 假日活動、🐔 小肥雞來了！'),
  items: () => [
    { pic: '📒', title: t('任務本'), text: t('上方「📒 任務」：每天 3 題、每週 5 題，集章換臉部造型，還有獎盃和獎盃展示牆') },
    { pic: '🧹', title: t('假日活動'), text: t('週六、週日 10:00～18:00 全營地一起完成目標，拿主題獎盃和小家具。今天開到晚上 10 點：營地大掃除！') },
    { pic: '🔥', title: t('營火越旺，河裡越熱鬧'), text: t('營火河畔釣魚：火很旺稀有魚 ×1.3、超旺 ×1.6，還會有發光的火光魚') },
    { pic: '🤝', title: t('河神大鯉魚'), text: t('釣到傳說中的河神大鯉魚，一個人拉很吃力！旁邊的人按「🤝 幫忙拉」就輕鬆，幫忙的人也有松果') },
    { pic: '🪨', title: t('打水漂'), text: t('河邊撿發光的扁石頭，按住蓄力丟出去，每天 10 顆；河邊木牌有今天的排行') },
    { pic: '🦆', title: t('迷你小鴨'), text: t('河邊按 E 餵小鴨（蔬菜或果實），牠會跟著你走 3 分鐘') },
    { pic: '🐔', title: t('養小肥雞'), text: t('菜園旁邊蓋一圈小圍籬，養胖胖的小雞：餵一次下一顆蛋（每天 3 次），餵越多越圓；雞蛋可以煮番茄炒蛋、玉子燒、布丁⋯') },
    { pic: '🌾', title: t('菜園變 9 格、新蔬菜'), text: t('多了稻米、大蒜、青蔥；菜園可以擴建到 9 格') },
    { pic: '🍳', title: t('雞蛋、米飯料理'), text: t('自由料理鍋多了「🥚 雞蛋」：蛋炒飯、蛋包飯、飯糰、蔥油餅⋯') },
  ],
};

/** 🗓️ 11/20 更新（作者 11/16：11/20 自動打開＋跳這則）：精靈家具、小精靈造型、每日限定、營火之約新 3 款 */
export const news1120On = () => isOpen({ from: LAUNCH_1120 });
export const NEWS_1120 = {
  id: '2026-11-19',
  title: () => t('🍳 自由料理鍋、小精靈的家來了！'),
  items: () => [
    // 🍳 11/19 作者：料理鍋、森林傳說跟 11/20 小精靈更新一起推；說明要淺顯易懂
    { pic: '🍳', title: t('自由料理鍋'), text: t('「料理」裡多了自由料理鍋：自己挑 1～4 樣材料亂煮，看會煮出什麼！') },
    { pic: '🐟', title: t('釣到的魚可以煮了'), text: t('釣到的魚會放進保冷箱，拿去煮紅燒魚、握壽司⋯') },
    { pic: '🧂', title: t('加調味料變口味'), text: t('加糖變台南口味、加辣椒粉變麻辣口味，5 🌰 一包') },
    { pic: '❓', title: t('隱藏食譜'), text: t('有些要釣很多魚、種很多菜才會打開，去「📖 料理圖鑑」看提示') },
    { pic: '💀', title: t('黑暗料理'), text: t('亂煮會煮失敗，吃了臉會黑黑的 10 分鐘；失敗 10 次送「😵 灰頭土臉」造型') },
    { pic: '🎣', title: t('中午也有釣魚大賽'), text: t('每天中午 12:30，10 分鐘，比誰的魚最大，前三名送松果') },
    { pic: '🏛️', title: t('標本櫃變大了'), text: t('多了菜園蔬菜、異色魚拓、怪東西展，一起把櫃子填滿吧！') },
    { pic: '🌟', title: t('森林傳說'), text: t('晚上 7～12 點的迷霧森林和湖邊，偶爾會有大大的守護神經過；遇見送 20 🌰') },
    { pic: '🧺', title: t('精靈家具'), text: t('小窩、鞦韆、玩具：收起來的小精靈會住在家裡，朋友來玩也看得到；你在家站著不動，身邊那隻也會跑去玩') },
    { pic: '🎀', title: t('小精靈造型'), text: t('蝴蝶結 4 色（60 🌰）、翅膀 5 色（40 🌰，長大的小精靈才有翅膀），一直都有賣') },
    { pic: '🛒', title: t('到小舖「✨ 小精靈」看看'), text: t('孵蛋器、精靈家具、小精靈造型都在這裡') },
    { pic: '📅', title: t('每天都有點不一樣'), text: t('每天有一種魚特別好釣、森林有一種東西特別多；每週六異色魚比較容易出現') },
    { pic: '🔥', title: t('營火之約多了 3 款造型'), text: t('星夜斗篷、營火毛線帽、螢火蟲翅膀：原本 3 款拿完的人，約朋友就會拿到新的') },
  ],
};

/** 💝 月票開賣的公告（伺服器 PASS_ON 開了才用這份，沒開之前還是上面那份） */
export const NEWS_PASS = {
  id: '2026-11-14c', // 11/13 加了桌遊、營地地圖 → 換 id，大家會再看到一次；c：加了🐸 青蛙跳出來（11/15 的更新另外一頁：NEWS_TENTS）
  title: () => t('💝 支持營地開放了！'),
  items: () => [
    ...NEW_1113(),
    { pic: '✨', title: t('小精靈來了'), text: t('小舖「✨ 小精靈」買小精靈蛋（第一顆 100 🌰），玩遊戲會長大，可以餵它、取名字') },
    { pic: '🎮', title: t('跟小精靈玩小遊戲'), text: t('每種小精靈的遊戲都不一樣：跳舞、追泡泡、躲貓貓、連星座⋯多養幾隻都玩玩看') },
    { pic: '📣', title: t('大聲公'), text: t('聊天框旁邊的 📣：花 30 🌰，說的話全營地都看得到') },
    { pic: '🚲', title: t('公用腳踏車'), text: t('帳篷營地每區入口都有一台，大家都能騎，按 E 騎、再按 E 下車') },
    { pic: '💝', title: t('上方多了「💝 支持營地」'), text: t('喜歡這座營地，可以在這裡支持作者') },
    { pic: '🎫', title: t('營火月票'), text: t('🔥 小營火、✨ 星空，1 個月或 3 個月；每天多拿松果，不會自動續扣') },
    { pic: '💇', title: t('11 月支持營地'), text: t('贊助就送 11 月限定假髮（2 選 1）') },
    { pic: '🪺', title: t('月票家具、跳色'), text: t('小舖「🎫 月票」分頁：吊籃椅、雲朵地毯、水晶吊燈⋯') },
    { pic: '🏡', title: t('月票小屋'), text: t('🔭 玻璃星空圓頂屋、🌳 私人樹屋（有二樓、鞦韆）；星空月票每月還能免費挑 1 件家具') },
    { pic: '🔞', title: t('未成年請先問爸爸媽媽'), text: t('付款前要勾選確認；可用台灣的信用卡、Apple Pay、ATM、超商條碼') },
    { pic: '🌱', title: t('不買也能玩'), text: t('遊戲裡的東西用松果都拿得到，月票只是拿得快一點') },
  ],
};

/** 📚 以前的公告：按「📢 更新」可以往前翻（新的在前面；只往後加，不要刪） */
export const NEWS_OLD = [
  {
    id: '2026-11-08',
    title: () => t('🏕️ 營地大更新！'),
    items: () => [
      { pic: '🪧', title: t('帳篷有門牌了'), text: t('固定位置（例：A 區 7 號）；第一次搬家免費，走過拱門可以去別區') },
      { pic: '🚙', title: t('門口可以擺更多'), text: t('大型 1 個＋小型 3 個，原本擺的都還在') },
      { pic: '🛋️', title: t('家具會動了'), text: t('書架、鬧鐘、燈、魚缸⋯按 E 試試看；小舖多了 7 種新魚缸') },
      { pic: '🔨', title: t('手作多了 15 種'), text: t('回收桶可以選「留著做手作」，寶特瓶、輪胎也能做成家具') },
      { pic: '🪨', title: t('圖鑑變多了'), text: t('湖邊石頭、貝殼、垃圾都有新的；11 月限定：🍿 爆米花、🎞️ 膠捲貝殼') },
      { pic: '🎒', title: t('多了「🎒 背包」'), text: t('在表情、聊天旁邊：料理直接在這裡吃，也能看採集籃和造型') },
      { pic: '🎁', title: t('可以送禮給好友'), text: t('在好友的密頻按「🎁 送禮」（要有帳號）') },
      { pic: '❓', title: t('有問題按「❓ 問題」'), text: t('帳篷哪裡買、我家怎麼去⋯都有「👉 帶我去」，還有營地手冊') },
    ],
  },
  {
    id: '2026-11-05',
    title: () => t('🔥 營地更新了！'),
    items: () => [
      { pic: '🌅', title: t('營火時間變成早晚兩場'), text: t('每天早上 9:30、晚上 9:30 各一場：魚王、流星雨、松果加倍，開始前 5 分鐘會提醒你') },
      { pic: '🏡', title: t('雙層小木屋＋擴建到 20×20'), text: t('小舖新帳篷「雙層小木屋」，二樓也能擺家具；帳篷最大可以擴建到 20×20') },
      { pic: '🛋️', title: t('新家具：配色、隔間牆、魚缸、展示櫃'), text: t('買家具可以選顏色；用隔間牆分房間；魚缸放自己釣的魚（魚王要巨型水族箱）；沙發、床按 E 可以坐下、躺下') },
      { pic: '🐾', title: t('動物外型'), text: t('「👒 造型 → 🐾 外型」可以買特殊毛色（橘貓、三花⋯）、換尾巴和耳朵形狀') },
      { pic: '🚙', title: t('門口擺設'), text: t('小舖「🚙 門口擺設」：露營車、越野車、吊床⋯擺在帳篷營地的家門口') },
      { pic: '🧭', title: t('一鍵「去哪裡」'), text: t('上面的「🧭 去哪裡」可以直接到湖邊、迷霧森林、帳篷營地，或回自己的帳篷') },
    ],
  },
];

const KEY = 'cozy-news';
const SEEN_KEY = 'cozy-news-seen';
const UNSEEN_MAX = 3;

export class UpdateNews {
  constructor(root = document.getElementById('ui')) {
    /** main.js 設定：月票開通了沒（開了才顯示月票的公告） */
    this.payOn = () => false;
    root.insertAdjacentHTML('beforeend', `<div class="upd-news" id="upd-news" hidden><div class="upd-card"></div></div>`);
    this.el = root.querySelector('#upd-news');
    this.card = this.el.querySelector('.upd-card');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => {
      const pg = e.target.closest('[data-page]');
      if (pg) return this.show(Number(pg.dataset.page));
      if (e.target.closest('[data-next]') && this.queue?.length) return this.show(this.pages.indexOf(this.queue.shift()));
      if (e.target === this.el || e.target.closest('[data-upd]')) this.hide();
    });
    window.addEventListener('keydown', (e) => e.code === 'Escape' && this.visible && this.hide());
  }

  /** 現在要顯示的公告 */
  get news() {
    if (xevNewsOn()) return NEWS_XEV; // 🎄 12/20 起：聖誕 4 天活動
    if (news1211On()) return NEWS_1211; // 🏅 12/11 本週小更新
    if (news1204On()) return NEWS_1204; // 🎣 12/4 起
    if (pressNewsOn()) return NEWS_PRESS; // 📰 11/28 起：營地被報導了（看過一次就換回聖誕那則的順序）
    if (xmasNewsOn()) return NEWS_XMAS; // 🎄 12/1 起先給聖誕這則
    if (news1122On()) return NEWS_1122; // 🏞️ 11/22 起
    if (news1120On()) return NEWS_1120; // 🗓️ 11/20 起
    return NEWS_TENTS; // 🏕️ 11/15 新造型帳篷開賣：月票開不開都先給這則
  }

  get visible() {
    return !this.el.hidden;
  }

  // 📰 作者 11/28：原本只記「最後看過哪一則」，一上線只跳最新那則 → 昨天沒來的人看不到之前的大更新。
  // 改成記「看過哪些」（cozy-news-seen），上線時依序給他看還沒看過的（太久沒來最多 3 則，舊的先、最新的最後）。
  #seen() {
    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    } catch {
      ids = [];
    }
    const set = new Set(Array.isArray(ids) ? ids : []);
    if (!set.size) {
      // 舊的存法：只記一則 → 那一則和比它舊的都算看過
      let last = null;
      try {
        last = localStorage.getItem(KEY);
      } catch {
        /* 無痕模式 */
      }
      const list = this.pages;
      const i = list.findIndex((n) => n.id === last);
      if (i >= 0) for (const n of list.slice(i)) set.add(n.id);
    }
    return set;
  }

  #save(set) {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify([...set].slice(-60)));
      localStorage.setItem(KEY, this.news.id); // 舊的欄位也留著
    } catch {
      /* 無痕模式 */
    }
  }

  /** 還沒看過的公告（最多 3 則；舊的在前面，最新的最後） */
  get unseenList() {
    const seen = this.#seen();
    return this.pages
      .filter((n) => !seen.has(n.id))
      .slice(0, UNSEEN_MAX)
      .reverse();
  }

  /** 有沒看過的公告？ */
  get unseen() {
    try {
      return this.unseenList.length > 0;
    } catch {
      return false;
    }
  }

  /** 第一次來的新朋友不用看「更新了什麼」，直接全部記成看過 */
  markSeen() {
    this.#save(new Set(this.pages.map((n) => n.id)));
  }

  /** 上線時：從最舊的那則沒看過的開始，一則一則看 */
  showUnseen() {
    this.queue = this.unseenList;
    if (!this.queue.length) return;
    this.show(this.pages.indexOf(this.queue.shift()));
  }

  /** 全部的公告（新的在前面）：月票開了才有月票那份 */
  get pages() {
    return [...(xevNewsOn() ? [NEWS_XEV] : []), ...(news1211On() ? [NEWS_1211] : []), ...(news1204On() ? [NEWS_1204] : []), ...(pressNewsOn() ? [NEWS_PRESS] : []), ...(xmasNewsOn() ? [NEWS_XMAS] : []), ...(news1122On() ? [NEWS_1122] : []), ...(news1120On() ? [NEWS_1120] : []), NEWS_TENTS, ...(this.payOn() ? [NEWS_PASS] : []), NEWS, ...NEWS_OLD];
  }

  /** page：0＝最新；往前翻看以前的更新 */
  show(page = 0) {
    const list = this.pages;
    page = Math.max(0, Math.min(list.length - 1, page));
    const n = list[page];
    const seen = this.#seen(); // 看到哪一則就記哪一則
    const fresh = !seen.has(n.id); // 這一則之前沒看過（上線時依序給他看的那幾則）
    seen.add(n.id);
    this.#save(seen);
    this.queue = (this.queue ?? []).filter((x) => !seen.has(x.id));
    const left = this.queue.length;
    const date = n.id.slice(5, 10).replace('-', '/');
    this.card.innerHTML = `
      <div class="upd-title">${n.title()}</div>
      <div class="upd-date">${date}${fresh && page ? t('・你還沒看過') : page ? t('・以前的更新') : ''}</div>
      <div class="upd-list">${n.items(this.payOn())
        .map((x) => `<div class="upd-item"><div class="upd-pic">${x.pic}</div><div><b>${x.title}</b><p>${x.text}</p></div></div>`)
        .join('')}</div>
      <div class="upd-pager">
        <button type="button" data-page="${page + 1}" ${page >= list.length - 1 ? 'disabled' : ''}>${t('◀ 更早的更新')}</button>
        <span>${page + 1}／${list.length}</span>
        <button type="button" data-page="${page - 1}" ${page <= 0 ? 'disabled' : ''}>${t('較新的 ▶')}</button>
      </div>
      ${
        left
          ? `<button type="button" class="upd-ok upd-next" data-next="1">${t('還有 {n} 則你沒看過 →', { n: left })}</button>`
          : `<button type="button" class="upd-ok" data-upd="ok">${t('好，去逛逛 ✨')}</button>`
      }`;
    this.el.hidden = false;
    this.card.scrollTop = 0; // 翻頁後從最上面開始看
  }

  hide() {
    this.el.hidden = true;
    this.queue = []; // 按 ✕／點外面＝先不看，下次上線再給他看剩下的
  }
}
