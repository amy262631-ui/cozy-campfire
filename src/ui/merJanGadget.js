import { t } from '../i18n/i18n.js';

/**
 * 🐻 招財熊老闆系列：帳篷裡按 E（作者 12/11；模型在 game/furnitureMerJan.js）
 *   招財熊老闆：手招兩下＋鈴鐺　福袋小攤：一個福袋跳一下冒亮片　開運籤筒：搖一搖抽一支籤（只是好玩，不給東西）　年糕蒸籠：熱呼呼
 * 回傳 true＝處理好了
 */
const LUCK = [
  ['大吉', '🌟 今天做什麼都順順的，去找熊老闆換東西吧'],
  ['大吉', '🌟 會釣到想要的那條魚'],
  ['中吉', '🍀 朋友會來帳篷找你玩'],
  ['中吉', '🍀 營火旁會遇到好聊的人'],
  ['小吉', '🌱 慢慢來，今天適合發呆'],
  ['小吉', '🌱 記得喝水、早點睡'],
  ['末吉', '🍡 吃一塊年糕，運氣就會變好'],
];
export function merJanGadget(id, g, { hud, audio, popEmoji }) {
  const m = g?.mesh;
  // 🐻 12/23 1/29～2/26 新貨（模型在 game/furnitureMerFeb.js）
  const FEB = {
    mer_tanghulu: ['tap', '🍡', '🍡 抽一串糖葫蘆，酸酸甜甜的！'],
    mer_treasure: ['bell', '💰', '💰 叮叮噹噹！聚寶盆祝你松果滿滿'],
    mer_tangyuan: ['tap', '🍲', '🍲 攪一攪，小熊湯圓浮起來了'],
    mer_yam: ['tap', '🍠', '🍠 地瓜翻面，香香甜甜快好了'],
    mer_petalpile: ['bell', '🌸', '🌸 哇！熊老闆躲在花瓣堆裡'],
    mer_leafpile: ['bell', '🍁', '🍁 哇！熊老闆躲在落葉堆裡'],
    // 🐻 12/25 3 月新貨（furnitureMerMar.js）
    mer_honey: ['plop', '🍯', '🍯 啵！拔出來了，熊老闆滿臉都是蜂蜜'],
    mer_garden: ['splash', '🌷', '🌷 澆澆水，花兒開了'],
    mer_juice: ['plunk', '🍹', '🍹 現榨果汁來囉！酸酸甜甜'],
    mer_egg: ['stone', '🐣', '🐣 啾！小雞探頭出來跟你打招呼'],
  }[id];
  if (FEB) {
    m?.userData.play?.();
    audio.sfx(FEB[0]);
    popEmoji(FEB[1]);
    hud.toast(t(FEB[2]), 3000);
    return true;
  }
  if (id === 'mer_lucky') {
    m?.userData.beckon?.();
    audio.sfx('bell');
    popEmoji('💰');
    hud.toast(t('🐻 招財熊老闆招招手：今年也要賺很多松果喔！'), 3200);
    return true;
  }
  if (id === 'mer_fuku') {
    m?.userData.pop?.();
    audio.sfx('tap');
    popEmoji('🧧');
    hud.toast(t('🧧 福袋跳了一下，福氣跑出來了！'), 3000);
    return true;
  }
  if (id === 'mer_kuji') {
    m?.userData.shake?.();
    audio.sfx('tap');
    const [lv, line] = LUCK[Math.floor(Math.random() * LUCK.length)];
    setTimeout(() => {
      popEmoji('🎋');
      hud.toast(t('🎋 抽到「{lv}」：{line}', { lv: t(lv), line: t(line) }), 5000);
    }, 800);
    return true;
  }
  if (id === 'ny_rack') {
    // 🧧 福氣春聯燈籠架：搖一搖、鈴響、灑金箔
    m?.userData.shake?.();
    audio.sfx('bell');
    popEmoji('🧧');
    hud.toast(t('🧧 叮鈴鈴～金箔灑下來，新年福氣滿滿！'), 3200);
    return true;
  }
  if (id === 'mer_mochi') {
    audio.sfx('tap');
    popEmoji('🍡');
    hud.toast(t('🍡 熊掌年糕熱呼呼的，冒著香香的蒸氣'), 3000);
    return true;
  }
  return false;
}
