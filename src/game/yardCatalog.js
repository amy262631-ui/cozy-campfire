/**
 * 🚙 門口擺設（帳篷營地裡，自己帳篷門口旁邊的大型擺設）。前端、伺服器共用的資料。
 * 大型擺設一次擺一樣、門口桌椅另外一格；買過的可以隨時換；越大的越貴，是要存很久的目標。
 *   id 代號（存檔用，不能改）　price 松果　zh 名稱　note 一句介紹
 */
export const YARD_ITEMS = [
  { id: 'mailbox', icon: '📮', zh: '小郵筒', price: 40, note: '門口的紅色小郵筒，朋友來過就像收到信' },
  { id: 'picnic', icon: '🧺', zh: '野餐桌', price: 80, note: '木頭野餐桌，桌上有格子布和野餐籃' },
  { id: 'bbq', icon: '🍖', zh: '烤肉爐', price: 100, note: '圓圓的烤肉爐，冒著一點點煙' },
  { id: 'bike', icon: '🚲', zh: '復古腳踏車', price: 130, note: '前面有菜籃的薄荷色腳踏車' },
  { id: 'hammock', icon: '🌴', zh: '吊床', price: 160, note: '兩根木柱中間的條紋吊床' },
  { id: 'canoe', icon: '🛶', zh: '獨木舟', price: 200, note: '靠在架子上的木頭獨木舟和船槳' },
  { id: 'tarp', icon: '⛱️', zh: '天幕和露營椅', price: 260, note: '撐開的天幕下面放兩張露營椅' },
  { id: 'jeep', icon: '🚙', zh: '越野車', price: 480, note: '車頂載著行李的森林綠越野車' },
  { id: 'camper', icon: '🚐', zh: '露營車', price: 650, note: '可以打開的小餐車！窗板掀起來就亮燈、冒熱氣，朋友走過來能拿一杯熱可可或一片吐司；也能坐門口的小凳子、進車裡睡一下' },
  { id: 'airstream', icon: '🚃', zh: '銀色拖車屋', price: 900, note: '露台會亮燈、放黑膠音樂！兩張躺椅可以跟朋友一起躺著看星星；車上還有保冷箱，能看自己的料理' },
  // ---- 🪑 門口桌椅（slot: 'seat'，跟上面的大型擺設分開擺，兩格可以同時有）----
  { id: 'bench', icon: '🪵', zh: '原木長椅', price: 30, note: '一根大圓木剖半做成的長椅，可以坐兩個人', slot: 'seat' },
  { id: 'bistro', icon: '☕', zh: '小圓桌和椅子', price: 50, note: '白色小圓桌配兩張折疊椅，適合喝茶聊天', slot: 'seat' },
  { id: 'firestool', icon: '🔥', zh: '小火爐和圓木凳', price: 70, note: '鐵製小火爐旁邊放兩個圓木凳，晚上暖暖的', slot: 'seat' },
  { id: 'swing', icon: '🪢', zh: '雙人鞦韆椅', price: 90, note: '木架上掛著有軟墊的鞦韆椅，坐上去會輕輕搖', slot: 'seat' },
  // ---- 🎄 門口聖誕裝飾（作者 11/16；slot: 'door'＝另外一格，不佔大型、小型的位置，可以同時擺；12/1～1/15 才賣，買了永久）----
  { id: 'xm_doorarch', icon: '💡', zh: '門口燈串拱門', price: 80, note: '立在進家門的小路上，大家走進你家都會穿過它，燈會慢慢變亮變暗', slot: 'door', season: 'xmas', pass: 1 },
  { id: 'xm_doorwreath', icon: '💚', zh: '門上聖誕花圈', price: 30, note: '掛在帳篷門上的綠葉花圈，有紅莓果和紅蝴蝶結', slot: 'door', season: 'xmas' },
  // 🧨 2027/1 新年（1/1～2/20 才賣，買了永久；立在進門的小路上，跟燈串拱門一樣走得過去）
  { id: 'ny_couplet', icon: '🧨', zh: '喜氣門框春聯組', price: 120, note: '紅木門框貼著春聯和橫批「新年快樂」，掛著鞭炮和小燈籠，走進家門都會穿過它', slot: 'door', season: 'cny' },
  // ---- 🏮 日系風（作者 11/19）：小型 2、大型 2（小鳥居月票限定）----
  { id: 'jp_lantern', icon: '🏮', zh: '石燈籠', price: 60, note: '一層一層的石頭燈籠，晚上裡面亮著暖暖的光', style: 'jp', from: '2026-11-27' },
  { id: 'jp_fence', icon: '🎋', zh: '竹籬笆', price: 50, note: '一排用麻繩綁起來的竹子籬笆', style: 'jp', from: '2026-11-27' },
  { id: 'jp_garden', icon: '🪨', zh: '枯山水庭園', price: 300, note: '白砂耙出波紋，配上石頭、青苔和小松樹的安靜庭園', style: 'jp', from: '2026-11-27' },
  { id: 'jp_torii', icon: '⛩️', zh: '小鳥居', price: 400, note: '朱紅色的小鳥居，立在家門前', style: 'jp', from: '2026-11-27', pass: 1 },
  // ---- 🏰 歐風（作者 11/19）----
  { id: 'eu_lamp', icon: '🏮', zh: '歐式路燈', price: 70, note: '黑色鐵柱的歐式路燈，晚上亮著暖黃的光', style: 'eu', from: '2026-11-27' },
  { id: 'eu_planter', icon: '🌷', zh: '鐵藝花架', price: 60, note: '三層鐵架上放滿小盆花', style: 'eu', from: '2026-11-27' },
  { id: 'eu_rosearch', icon: '🌹', zh: '玫瑰花拱門', price: 320, note: '爬滿玫瑰的白色拱門，從中間走過去', style: 'eu', from: '2026-11-27' },
  { id: 'eu_fountain', icon: '⛲', zh: '小噴水池', price: 450, note: '兩層的石頭噴水池，水一直往上噴', style: 'eu', from: '2026-11-27', pass: 1 },
  // ---- 🐉 古風（作者 11/19）----
  { id: 'cn_redlanterns', icon: '🏮', zh: '一對紅燈籠', price: 70, note: '木架上掛著兩顆紅燈籠，晚上紅紅亮亮的', style: 'cn', from: '2026-11-27' },
  { id: 'cn_lions', icon: '🦁', zh: '一對石獅子', price: 90, note: '守在門口的兩隻小石獅子', style: 'cn', from: '2026-11-27' },
  { id: 'cn_bamboo', icon: '🎍', zh: '竹林小景', price: 280, note: '一叢高高的竹子配上石頭', style: 'cn', from: '2026-11-27' },
  { id: 'cn_pavilion', icon: '🏯', zh: '小涼亭', price: 420, note: '紅柱黑瓦的小亭子，裡面有石桌和兩張石凳，可以坐下來喝茶', style: 'cn', from: '2026-11-27', pass: 1 }, // 作者 11/19：荷花池跟室內錦鯉池太像，改成小涼亭
  // 🦁 2027/2/1～2/20（新年）：舞獅門口擺飾（作者 12/23）：按 E 敲鼓，搖頭、吐出「恭喜發財」；模型 rooms/lionYard.js
  { id: 'cny_lion', icon: '🦁', zh: '舞獅和小鼓', price: 400, note: '坐在門口的小舞獅。敲敲旁邊的鼓，牠會搖頭，再吐出「恭喜發財」', season: 'cny', from: '2027-02-01' },
  // 🌸 2027/3/1 櫻花系列（作者 12/23）：買了永久；模型 rooms/sakuraYard.js
  { id: 'sakura_tree', icon: '🌸', zh: '門口櫻花樹', price: 450, note: '一整棵盛開的櫻花樹，樹下的長椅可以坐兩個人，花瓣一直輕輕飄下來', from: '2027-03-01' },
  // 💠 2027/4/1 春雨系列（作者 12/23）：買了永久；模型 rooms/rainYard.js
  { id: 'rain_path', icon: '💠', zh: '門口繡球花小徑', price: 1050, note: '石頭小路通到紙傘下的長椅，可以坐兩個人，旁邊的小雨雲一直下著毛毛雨', from: '2027-04-01' },
  // 🎁 2027/4/1 愚人節驚喜箱（作者 12/24）：按 E 隨機跳出小丑、彩帶、奶油；買了永久；模型 rooms/surpriseYard.js
  { id: 'prank_box', icon: '🎁', zh: '愚人節驚喜箱', price: 250, note: '打開會跳出什麼？可能是彈簧松果丑、滿天彩帶，也可能噴你一臉奶油', from: '2027-04-01' },
  // 🌳 2027/3/15 木桶果樹（作者 12/25）：種子從迷霧森林搖樹拿；買了永久；規則 game/fruitTrees.js、模型 rooms/fruitTreeModels.js
  { id: 'fruit_tub', icon: '🌳', zh: '木桶果樹', price: 120, note: '種下搖樹拿到的種子，4 天長大、之後每天結果，朋友路過可以幫忙澆水', from: '2027-03-15' },
  // 💐 2027/5/1 復古花車（作者 1/2「超美」）：路過的朋友每天拿一朵野花；買了永久；模型 rooms/flowerCart.js、規則 server/handlers/flowerCart.js
  { id: 'flower_cart', icon: '💐', zh: '復古花車', price: 1050, note: '條紋篷子下擺滿鮮花的小推車，路過的朋友每天可以拿走一朵野花', from: '2027-05-01' },
  // 🐝 2027/5/1 小蜂箱花圃（作者 1/2「可以 好看」）：買了永久；模型 rooms/beeGarden.js
  { id: 'bee_garden', icon: '🐝', zh: '小蜂箱花圃', price: 300, note: '三層小蜂箱旁邊種滿花，小蜜蜂會繞著花飛來飛去', from: '2027-05-01' },
  // ---- 🏮 2027 元宵花燈（作者 12/23）：自己做、不佔格子、每家最多 2 盞；規則 game/lantern.js、模型 rooms/lanternYard.js ----
  { id: 'lan_rabbit', icon: '🐰', zh: '小兔子花燈', price: 0, craft: 'lan', slot: 'door', note: '圓滾滾的小兔子紙燈籠，長耳朵會跟著風晃', from: '2027-02-12' },
  { id: 'lan_goat', icon: '🐑', zh: '小羊花燈', price: 0, craft: 'lan', slot: 'door', note: '2027 羊年的小羊燈籠，一身捲捲的毛', from: '2027-02-12' },
  { id: 'lan_carp', icon: '🎏', zh: '鯉魚花燈', price: 0, craft: 'lan', slot: 'door', note: '紅紅的胖鯉魚，尾巴亮亮的', from: '2027-02-12' },
  { id: 'lan_tang', icon: '🥣', zh: '湯圓花燈', price: 0, craft: 'lan', slot: 'door', note: '一碗彩色湯圓，最上面那顆會對你笑', from: '2027-02-12' },
  // ---- 🏮 12/19 營地緣日手作（作者 10:24：用垃圾＋熊老闆限量材料＋松果，在緣日看板做；小舖買不到）----
  { id: 'enn_yatai', icon: '🏮', zh: '屋台攤位', price: 0, craft: 'enn', note: '縮小版的緣日攤位，紅白布簾、屋簷一排小燈，櫃台上有蘋果糖和棉花糖', from: '2027-01-14' },
  { id: 'enn_mikoshi', icon: '⛩️', zh: '小神轎', price: 0, craft: 'enn', note: '金色屋頂、頂上一隻鳳凰的小神轎，晚上金色微微發亮', from: '2027-01-14' },
];
export const YARD_BY_ID = Object.fromEntries(YARD_ITEMS.map((x) => [x.id, x]));
/**
 * 11/07 改版：門口分「大型（一次 1 個）」和「小型（最多 3 個）」
 *   大型：吊床、獨木舟、天幕、越野車、露營車、拖車屋
 *   小型：郵筒、野餐桌、烤肉爐、腳踏車＋4 種門口桌椅
 * 存檔：homes[vid].yard = { own: [...買過的], on: 大型 id 或 null, sm: [小型 id，最多 3 個] }
 * 舊存檔的 seat（門口桌椅）、以前放在 on 的小東西，用 normYard() 自動搬到 sm，不會不見。
 */
export const YARD_BIG = new Set(['hammock', 'canoe', 'tarp', 'jeep', 'camper', 'airstream', 'jp_garden', 'jp_torii', 'eu_rosearch', 'eu_fountain', 'cn_bamboo', 'cn_pavilion', 'enn_yatai', 'enn_mikoshi', 'sakura_tree', 'rain_path', 'flower_cart']);
export const YARD_SMALL_MAX = 3;
export const isBigYard = (id) => YARD_BIG.has(id);
/** 🎄 門口裝飾（拱門、門上花圈）：另外一格 dc，可以同時擺 */
export const isDoorYard = (id) => YARD_BY_ID[id]?.slot === 'door';
/** 擺在哪一格：'on' 大型、'sm' 小型、'dc' 門口裝飾 */
export const yardSlotOf = (id) => (isBigYard(id) ? 'on' : isDoorYard(id) ? 'dc' : 'sm');
/** 把舊格式整理成新格式（會直接改 y；重複呼叫沒關係） */
export function normYard(y) {
  if (!y) return y;
  y.own ??= [];
  const sm = Array.isArray(y.sm) ? y.sm.filter((id) => YARD_BY_ID[id] && !isBigYard(id) && !isDoorYard(id)) : [];
  y.dc = Array.isArray(y.dc) ? y.dc.filter((id, i, a) => isDoorYard(id) && y.own.includes(id) && a.indexOf(id) === i) : [];
  if (y.on && !isBigYard(y.on)) {
    if (!sm.includes(y.on)) sm.unshift(y.on);
    y.on = null;
  }
  if (y.seat) {
    if (!sm.includes(y.seat)) sm.push(y.seat);
    delete y.seat;
  }
  y.on = y.on && YARD_BY_ID[y.on] ? y.on : null;
  y.sm = sm.slice(0, YARD_SMALL_MAX);
  return y;
}
/** 這頂帳篷門口有沒有擺這樣東西（大型、小型都算） */
export const hasYard = (h, id) => {
  if (!id || !h?.yard) return false;
  const y = normYard(h.yard);
  return y.on === id || y.sm.includes(id) || y.dc.includes(id);
};

/**
 * 門口擺設的功能（按 E 跳出選單；只有一種功能的就直接做）
 *   seats：可以坐／躺的位置（擺設模型自己的座標，原尺寸；營地裡會跟著縮小），face＝坐下時面向哪邊，sleep＝躺
 *   use：特別的功能（mail 郵筒、picnic 野餐桌放／拿料理、grill 烤肉爐煮料理、bike 騎車、canoe 划到湖邊、drive 開車在營區繞、cooler 料理保冷箱）
 *   路過的朋友也能坐、能躺；郵筒（看信）、烤肉爐、放料理、保冷箱只有主人能用
 */
export const YARD_USES = {
  mailbox: { use: ['mail'] },
  picnic: { use: ['picnic'], seats: [{ x: -0.35, y: 0.45, z: 0.8, face: Math.PI }, { x: 0.35, y: 0.45, z: -0.8, face: 0 }] }, // 作者 11/22：往外坐才不會卡桌子
  bbq: { use: ['grill'] },
  bike: { use: ['bike'] },
  hammock: { seats: [{ x: 0.7, y: 1.06, z: 0, face: Math.PI / 2, sleep: true }] }, // 作者 11/22：躺在吊床正中間、不穿過布
  canoe: { use: ['canoe'] },
  tarp: { seats: [{ x: -0.62, y: 0.45, z: 0.2, face: 0 }, { x: 0.62, y: 0.45, z: 0.2, face: 0 }] },
  jeep: { use: ['drive'], seats: [{ x: 0.28, y: 0.62, z: -0.42, face: Math.PI / 2, driver: true }, { x: 0.28, y: 0.62, z: 0.42, face: Math.PI / 2 }, { x: -0.75, y: 0.62, z: 0.42, face: Math.PI / 2 }, { x: -0.75, y: 0.62, z: -0.42, face: Math.PI / 2 }] }, // 🚙 12/28 四個位子（前 2、後 2），開車時也是這四個（social/campCar.js）
  camper: { use: ['van'], seats: [{ x: 1.2, y: 0.25, z: 1.25, face: 0.75 }, { x: -0.5, y: 1.13, z: 0, face: Math.PI / 2, sleep: true, inside: true }] },
  airstream: { use: ['van', 'cooler'], seats: [{ x: -2.85, y: 0.42, z: -0.55, face: -Math.PI / 2, star: true }, { x: -2.85, y: 0.42, z: 0.85, face: -Math.PI / 2, star: true }] }, // 車尾露台的兩張躺椅
  bench: { seats: [{ x: -0.6, y: 0.42, z: 0, face: 0 }, { x: 0.6, y: 0.42, z: 0, face: 0 }] },
  bistro: { seats: [{ x: -0.64, y: 0.45, z: 0, face: Math.PI / 2 }, { x: 0.64, y: 0.45, z: 0, face: -Math.PI / 2 }] },
  firestool: { seats: [{ x: -0.64, y: 0.35, z: 0.1, face: Math.PI / 2 }, { x: 0.64, y: 0.35, z: 0.1, face: -Math.PI / 2 }] },
  cn_pavilion: { seats: [{ x: -0.6, y: 0.5, z: 0, face: Math.PI / 2 }, { x: 0.6, y: 0.5, z: 0, face: -Math.PI / 2 }] }, // 🏯 小涼亭的兩張石凳
  cny_lion: { use: ['lion'] }, // 🦁 敲鼓
  fruit_tub: { use: ['tub'] }, // 🌳 種樹、採果、澆水（ui/FruitTreeUI.js）
  flower_cart: { use: ['flower'] }, // 💐 拿一朵野花
  bee_garden: { use: ['bee'] }, // 🐝 跟小蜜蜂打招呼
  prank_box: { use: ['prank'] }, // 🎁 打開驚喜箱
  rain_path: { seats: [{ x: -0.27, y: 0.46, z: -0.33, face: 0 }, { x: 0.27, y: 0.46, z: -0.33, face: 0 }] }, // 💠 紙傘下的長椅
  sakura_tree: { seats: [{ x: -0.38, y: 0.46, z: 0.97, face: 0 }, { x: 0.38, y: 0.46, z: 0.97, face: 0 }] }, // 🌸 樹下長椅
  swing: { seats: [{ x: -0.6, y: 0.5, z: 0, face: 0, swing: true }, { x: 0.6, y: 0.5, z: 0, face: 0, swing: true }] },
};
