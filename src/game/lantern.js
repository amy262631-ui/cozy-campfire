/**
 * 🏮 2027 元宵花燈（作者 12/23 看過模擬圖、1～3 照建議）。前端、伺服器共用；伺服器在 server/handlers/lantern.js
 *   🔁 撿回收 → 做花燈 → 掛門口（不佔擺設格子，每家最多 2 盞）→ 大家來猜燈謎 → 每天猜對 3 題送 1 碗湯圓（採集加成，不送松果）
 *   2/20 晚上 8 點～8 點半：營火廣場一起放天燈（只好看）
 */
export const LAN_FROM = '2027-02-12';
export const LAN_TO = '2027-02-20';
export const LAN_MAX = 2; // 每家最多掛幾盞
export const LAN_NEED = 3; // 每天猜對幾題送湯圓
export const LAN_DISH = 'tangyuan';
export const LAN_PUB = 3; // 營地中間也有 3 盞，人少的時候一樣猜得滿
export const LANTERNS = [
  { id: 'lan_rabbit', icon: '🐰', need: [{ id: 'pet_bottle', n: 3 }, { type: 'flower', n: 2 }] },
  { id: 'lan_goat', icon: '🐑', need: [{ id: 'pet_bottle', n: 2 }, { id: 'loofah_sponge', n: 1 }, { id: 'firefly', n: 1 }] },
  { id: 'lan_carp', icon: '🎏', need: [{ id: 'can', n: 3 }, { id: 'net_scrap', n: 1 }] },
  { id: 'lan_tang', icon: '🥣', need: [{ id: 'lunchbox', n: 1 }, { id: 'bottle_cap', n: 5 }] },
];
export const LAN_BY_ID = Object.fromEntries(LANTERNS.map((x) => [x.id, x]));
export const isLantern = (id) => Object.hasOwn(LAN_BY_ID, id);
/** 燈謎：第一個是答案（顯示時會換順序） */
export const RIDDLES = [
  ['圓圓胖胖住在碗裡，越煮越會浮起來', '湯圓', '貝殼', '石頭'],
  ['有光的時候跟著你走，一關燈就不見了', '影子', '襪子', '枕頭'],
  ['會跳舞不會走路，吃木頭不喝水', '營火', '螃蟹', '帳篷'],
  ['下雨才打開，天晴就收起來', '雨傘', '書本', '窗戶'],
  ['走路慢吞吞，房子背在身上', '蝸牛', '兔子', '青蛙'],
  ['肚子裡有一盞燈，晚上飛來飛去', '螢火蟲', '蝴蝶', '蜜蜂'],
  ['下雨後冒出來，一直撐著一把小傘', '蘑菇', '竹子', '青蛙'],
  ['肚子空空的，越打越大聲', '鼓', '枕頭', '氣球'],
  ['你笑它也笑，你哭它也哭', '鏡子', '照片', '時鐘'],
  ['兩隻手一直走，卻從來沒離開過家', '時鐘', '郵差', '風車'],
  ['你說一句它學一句，怎麼找都找不到', '回音', '雲', '影子'],
  ['白天躲起來，晚上一閃一閃', '星星', '貓頭鷹', '蝴蝶'],
  ['越站越矮，頭上有一朵小火花', '蠟燭', '大樹', '鉛筆'],
  ['放在耳朵旁邊，聽得到海的聲音', '貝殼', '襪子', '石頭'],
  ['衣服穿了好多件，剝開還會讓你哭', '洋蔥', '蘋果', '玉米'],
  ['松樹掉下來的，松鼠當寶貝，營地裡拿來買東西', '松果', '雨滴', '羽毛'],
  ['肚子裡有一團火，帶著願望飛上天', '天燈', '風箏', '蝴蝶'],
  ['走過的地方都有它，走越多留下越多', '腳印', '口袋', '帽子'],
];
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  return Math.imul(h, 0x5bd1e995) >>> 0;
};
/** 這個人今天在這一盞看到哪一題、三個答案的順序（每個人、每天不一樣） */
export function riddleFor(vid, spot, day) {
  const h = hash(`${vid}|${spot}|${day}`);
  const o = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]][(h >>> 9) % 6];
  return { q: h % RIDDLES.length, o };
}
export const lanOn = (day) => day >= LAN_FROM && day <= LAN_TO;
/** 🏮 放天燈：2/20 20:00～20:30（台北） */
export const SKY = { day: LAN_TO, a: 20 * 60, b: 20 * 60 + 30, gap: 12000 };
export const skyOn = (now = Date.now()) => {
  const d = new Date(now + 8 * 3600e3);
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  return d.toISOString().slice(0, 10) === SKY.day && m >= SKY.a && m < SKY.b;
};
export const WISHES = ['平安健康', '天天開心', '心想事成', '朋友都在', '釣到大魚', '考試順利', '睡得好好', '松果滿滿'];
