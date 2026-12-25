/**
 * 👗 營地穿搭比賽（作者 12/23 08:40 看過模擬圖定案）。前端、伺服器共用；伺服器在 server/handlers/contest.js
 *   每月一場，第一場 2027/2：
 *     上個月最後 7 天  票選主題（隨機 3 個選 1 個，每人一票；正常、搞笑、難題各一個）
 *     1～7 號          營火廣場舞台拍照報名（野花 3 朵；拍好就定下來，之後換衣服不影響）
 *     8～11 號         投票（兩套選一套，一天最多 10 次，名字投完才公布）
 *     12～18 號        前 3 名站上舞台＋專屬稱號；報名的都有這一場的小徽章
 *   🔁 只能用現有造型；獎勵只有稱號、展示、徽章，不送松果；不存照片，只記穿了什麼＋姿勢，看的人手機自己畫
 */
export const CT_FIRST = '2027-02'; // 作者 12/25 12:09：1 月底票選、2 月第一場（原本 3 月）
export const CT_COST = [{ type: 'flower', n: 3 }];
export const CT_VOTES = 10; // 一天最多投幾次
export const CT_POSES = [
  ['wave', '👋', '揮手'],
  ['dance', '💃', '跳舞'],
  ['heart', '💗', '愛心'],
];
/** 主題：比過的先不抽，全部輪完才重來。要加新主題加在最後面（四語翻譯也要補） */
export const CT_THEMES = [
  { id: 'spring', icon: '🌸', zh: '春天來了', hint: '花、蝴蝶、粉粉的' },
  { id: 'berry', icon: '🍓', zh: '草莓點心時間', hint: '甜甜的、紅紅的' },
  { id: 'moon', icon: '🌙', zh: '月光下散步', hint: '藍色、會發光的' },
  { id: 'rain', icon: '☔', zh: '下雨天也開心', hint: '雨天也要漂漂亮亮' },
  { id: 'fish', icon: '🎣', zh: '今天要釣大魚', hint: '一看就很會釣魚' },
  { id: 'elf', icon: '🍃', zh: '森林小精靈', hint: '葉子、蘑菇、綠綠的' },
  { id: 'beach', icon: '🏖️', zh: '去海邊玩', hint: '涼爽、有海的味道' },
  { id: 'book', icon: '📚', zh: '安靜的讀書日', hint: '文青、舒服的' },
  { id: 'bakery', icon: '🥐', zh: '麵包店店員', hint: '圍裙、香噴噴的' },
  { id: 'circus', icon: '🎪', zh: '馬戲團來了', hint: '越熱鬧越好' },
  // 😆 搞笑的（作者 12/23「要有正常也有詼諧，例如參加精靈的夜唱趴」「幽默的主題大家會有搞笑空間」）
  { id: 'ktv', k: 'fun', icon: '🎤', zh: '參加精靈的夜唱趴', hint: '唱到天亮，越閃越好' },
  { id: 'snack', k: 'fun', icon: '🍪', zh: '半夜起來偷吃零食', hint: '頭髮亂亂的，假裝沒事' },
  { id: 'late', k: 'fun', icon: '⏰', zh: '睡過頭來不及了', hint: '抓到什麼就穿什麼' },
  { id: 'tree', k: 'fun', icon: '🌳', zh: '假裝自己是一棵樹', hint: '不要動，沒有人會發現' },
  { id: 'alien', k: 'fun', icon: '👽', zh: '我才不是外星人', hint: '越解釋越可疑' },
  { id: 'guard', k: 'fun', icon: '🕶️', zh: '營地最兇的保全', hint: '看起來很兇，其實怕黑' },
  { id: 'grandma', k: 'fun', icon: '🧣', zh: '阿嬤說你穿太少', hint: '再一件、再一件、再一件' },
  { id: 'closet', k: 'fun', icon: '💥', zh: '衣櫃爆炸了', hint: '通通穿在身上帶走' },
  { id: 'squirrel', k: 'fun', icon: '🐿️', zh: '松鼠偷走我的衣服', hint: '剩下什麼穿什麼' },
  { id: 'star', k: 'fun', icon: '📸', zh: '假裝自己是大明星', hint: '拜託不要拍，好啦拍一張' },
  // 🤯 難題（作者 12/23「被厄運纏身但是積極面對的人」「給穿搭的人一點難題，又能搞笑互動」）：兩種感覺要同時穿出來
  { id: 'unlucky', k: 'hard', icon: '🍀', zh: '被厄運纏身但積極面對的人', hint: '倒楣歸倒楣，笑還是要笑' },
  { id: 'vampire', k: 'hard', icon: '🧛', zh: '第一天上早班的吸血鬼', hint: '想低調，可是很怕太陽' },
  { id: 'rich', k: 'hard', icon: '💰', zh: '不想被發現的有錢人', hint: '已經很低調了，還是藏不住' },
  { id: 'villain', k: 'hard', icon: '😈', zh: '想當壞人但太善良的人', hint: '看起來很壞，剛剛在幫忙撿垃圾' },
  { id: 'hero', k: 'hard', icon: '🦸', zh: '剛下班的超級英雄', hint: '好累，但是還有一點帥' },
  { id: 'guide', k: 'hard', icon: '🧭', zh: '迷路了但不承認的導遊', hint: '大家跟好，我知道路（其實不知道）' },
  { id: 'notcold', k: 'hard', icon: '🥶', zh: '一直說自己不冷的人', hint: '沒有在抖，是在跳舞' },
  { id: 'diet', k: 'hard', icon: '🍰', zh: '只吃一口就好的人', hint: '那一口有點大' },
];
export const CT_THEME_BY_ID = Object.fromEntries(CT_THEMES.map((x) => [x.id, x]));

const pad = (n) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD'（台北）→ { ph, ym: 哪一場, until: 這一段到幾號 }；ph：off 還沒開始、theme 票選主題、join 報名、vote 投票、show 展示、rest 休息 */
export function ctPhase(day) {
  const [y, m, d] = String(day).split('-').map(Number);
  const ym = `${y}-${pad(m)}`;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  if (d > last - 7) return next < CT_FIRST ? { ph: 'off' } : { ph: 'theme', ym: next, until: `${ym}-${pad(last)}` };
  if (ym < CT_FIRST) return { ph: 'off' };
  if (d <= 7) return { ph: 'join', ym, until: `${ym}-07` };
  if (d <= 11) return { ph: 'vote', ym, until: `${ym}-11` };
  if (d <= 18) return { ph: 'show', ym, until: `${ym}-18` };
  return { ph: 'rest', ym, until: `${ym}-${pad(last - 7)}`, next: `${ym}-${pad(last - 6)}` };
}
export const ctToday = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);

/** 🎭 舞台：專注帳篷和小舖後面那塊空地（心願大樹那邊會被樹擋住），正面朝營火；第一次票選主題那天蓋好，之後一直都在 */
const A = 2.25;
const at = (r) => ({ x: +(Math.sin(A) * r).toFixed(2), z: +(Math.cos(A) * r).toFixed(2) });
export const CT_STAGE = { a: A, ...at(15.2), front: at(12.6) };
export const ctStageOn = (day = ctToday()) => day >= '2027-01-25';
