/**
 * 💬 聊天常用招呼小字典（作者 12/23「日本人在打招呼翻譯都寫問候很怪」）
 *   免費翻譯網站會把「こんにちは」這種短句翻成名詞「問候」→ 常用的招呼直接查這裡，查不到才問翻譯網站
 *   前後端共用：src/network/chatTranslate.js、server/translate.js
 *   每一組：zh｜en｜ja｜ko｜ru，每格第一個＝翻出來顯示的，其他＝玩家也會這樣打的（用 / 隔開）；en 格也收羅馬拼音
 */
const RAW = `
你好/妳好/您好/哈囉/哈摟/哈嘍/嗨/嗨嗨/安安/午安|Hello/hi/hey/hiya/hello there/good afternoon/konnichiwa/konichiwa/annyeong|こんにちは/こんにちわ/こんちは/こんちわ/ちわ/ちわっす/ちーっす/やあ/やっほー/ハロー/どうも|안녕하세요/안녕/안뇽/하이/ㅎㅇ|Привет/здравствуйте/приветик/добрый день
大家好/各位好/嗨大家/哈囉大家|Hello everyone/hi everyone/hi all/hello all/hey everyone|みなさんこんにちは/皆さんこんにちは/皆さんこんにちわ/みんなこんにちは/こんにちは皆さん|여러분 안녕하세요/모두 안녕하세요/다들 안녕하세요/모두 안녕|Всем привет/привет всем
早安/早/早上好/早阿/早啊|Good morning/morning/gm/ohayo/ohayou/ohayo gozaimasu|おはよう/おはようございます/おはよ/おはー|좋은 아침이에요/좋은 아침/굿모닝|Доброе утро/с добрым утром
晚上好/晚安安|Good evening/evening/konbanwa/kombanwa|こんばんは/こんばんわ/ばんわ/こんばんはです|좋은 저녁이에요/좋은 저녁|Добрый вечер
大家晚上好|Good evening everyone|みなさんこんばんは/皆さんこんばんは/皆さんこんばんわ/みんなこんばんは/こんばんは皆さん|여러분 좋은 저녁이에요|Всем добрый вечер
晚安/晚安囉/晚安啦/晚安喔|Good night/gn/night/night night/oyasumi|おやすみ/おやすみなさい/おやすみです|안녕히 주무세요/잘 자/잘자/잘 자요/잘자요|Спокойной ночи/доброй ночи
掰掰/拜拜/再見/下次見/bye bye/掰|Bye/bye bye/goodbye/see you/see ya/cya|またね/バイバイ/ばいばい/じゃあね/じゃね/さようなら/また明日/ではまた|잘 가요/잘 가/바이바이/안녕히 계세요/또 봐요/또 봐|Пока/до свидания/до встречи/пока пока
謝謝/謝謝你/謝謝妳/感謝/謝啦/謝謝喔/多謝|Thank you/thanks/thx/ty/tysm/thank you so much/arigato/arigatou|ありがとう/ありがとうございます/ありがと/あざす/サンキュー/感謝です/ありがとうございました|고마워요/감사합니다/고마워/감사해요/고맙습니다|Спасибо/спасибо большое/благодарю
不客氣/不會啦|You're welcome/youre welcome/np/no problem|どういたしまして/いえいえ|천만에요/별말씀을요|Пожалуйста/не за что
對不起/抱歉/不好意思/歹勢/sorry啦|Sorry/im sorry/i'm sorry/gomen|ごめんなさい/ごめん/すみません/すいません/ごめんね/申し訳ない|미안해요/죄송합니다/미안/죄송해요/미안해|Извините/прости/простите/извини
初次見面，你好/初次見面|Nice to meet you/hajimemashite|はじめまして/初めまして|처음 뵙겠습니다/반가워요/반갑습니다/반가워|Приятно познакомиться/рад знакомству
請多多指教/請多指教/多多指教|Looking forward to playing with you/yoroshiku|よろしくお願いします/よろしく/よろしくね/よろしくおねがいします/よろです|잘 부탁드려요/잘 부탁드립니다/잘 부탁해요|Будем знакомы
初次見面，請多多指教|Nice to meet you, let's have fun together|はじめましてよろしくお願いします/初めましてよろしくお願いします/はじめましてよろしく|처음 뵙겠습니다, 잘 부탁드려요|Приятно познакомиться, давайте играть вместе
辛苦了/辛苦啦/辛苦囉|Good work today/otsukare/otsukaresama|お疲れ様です/お疲れさまです/お疲れ様/お疲れさま/おつかれさま/おつかれ/お疲れ/おつ/乙です/お疲れ様でした|수고하셨습니다/수고했어요/수고하세요/수고했어|Спасибо за труд
我回來了/回來了/回來囉|I'm back/im back/back/tadaima|ただいま/ただいまです/戻りました/ただいまー|다녀왔어요/다녀왔습니다/저 왔어요|Я вернулся/я вернулась
歡迎回來/你回來了|Welcome back/wb/okaeri|おかえり/おかえりなさい/お帰り/お帰りなさい|어서 와요/다시 왔네요|С возвращением
我出門了/我走囉/先走囉/先走了|I'm off now/gtg/got to go|行ってきます/いってきます/落ちます/そろそろ落ちます|다녀올게요/먼저 갈게요|Мне пора
路上小心/慢走|Take care/have a good one|行ってらっしゃい/いってらっしゃい/気をつけて|잘 다녀와요/조심히 가요|Счастливого пути
歡迎/歡迎歡迎/歡迎光臨|Welcome/welcome!!|ようこそ/いらっしゃい/いらっしゃいませ|환영해요/어서오세요/환영합니다|Добро пожаловать
打擾了/打擾囉|Pardon the intrusion|お邪魔します/おじゃまします/お邪魔しました|실례합니다|Извините за вторжение
恭喜/恭喜恭喜/恭喜你|Congratulations/congrats/grats/gz|おめでとう/おめでとうございます/おめ|축하해요/축하합니다/축하해|Поздравляю
加油/加油加油|You can do it/good luck/gl|がんばって/頑張って/がんばれ/頑張れ/ファイト|힘내요/파이팅/화이팅/힘내|Удачи/давай давай
好可愛/可愛/好可愛喔|So cute/cute/kawaii|かわいい/可愛い/かわいいです/かわいすぎ/かわいー|귀여워요/귀여워/귀엽다|Как мило/мило/милота
好厲害/厲害/太強了/好強|Amazing/wow amazing/awesome/great/sugoi|すごい/すごいです/凄い/すご/すげー/さすが|대단해요/대단해/굉장해요|Здорово/круто/классно
開動了/我要開動了|Let's eat/itadakimasu|いただきます/いただきまーす|잘 먹겠습니다|Приятного аппетита
謝謝招待/吃飽了|Thanks for the food|ごちそうさま/ごちそうさまでした/ご馳走様/ごちです|잘 먹었습니다/잘 먹었어요|Спасибо за угощение
沒關係/沒事/沒事啦|It's okay/its ok/its okay/no worries|大丈夫です/大丈夫だよ/だいじょうぶ/気にしないで|괜찮아요/괜찮아|Ничего страшного/все хорошо
好/好的/好喔/好啊/了解/收到|OK/okay/ok!/got it/sure|わかりました/了解です/りょうかい/おっけー/オッケー/わかった/りょ|알겠어요/네 알겠습니다/오케이/알겠습니다|Хорошо/понятно/ок/ладно
聖誕快樂|Merry Christmas/merry xmas|メリークリスマス/メリクリ|메리 크리스마스|С Рождеством
新年快樂|Happy New Year/hny|あけましておめでとう/あけましておめでとうございます/あけおめ/明けましておめでとうございます|새해 복 많이 받으세요|С Новым годом
生日快樂|Happy birthday/hbd|お誕生日おめでとう/誕生日おめでとう/お誕生日おめでとうございます|생일 축하해요/생일 축하합니다|С днём рождения
哈哈/哈哈哈/哈哈哈哈/笑死|Haha/hahaha/lol/lmao/www/wwww/wwwww|あはは/ははは/ワロタ/わろた|하하/ㅋㅋ/ㅋㅋㅋ/ㅋㅋㅋㅋ/ㅎㅎ/ㅎㅎㅎ|Ха-ха/хаха/ахаха`;
const COLS = ['zh-TW', 'en', 'ja', 'ko', 'ru'];
/** 比對用：全形半形、大小寫、標點、表情、尾巴拉長（こんにちは〜！）都當一樣 */
const norm = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/([぀-ヿ])w+$/, '$1') // こんばんはw（不用「往前看」的寫法：iOS 16.3 以前整個遊戲會打不開）
    .replace(/(.{2})ー+$/u, '$1');
const show = {}; // 組別 → 各語言顯示的字
const find = {}; // 語言 → Map(字 → 組別)
for (const l of COLS) find[l] = new Map();
RAW.trim().split('\n').forEach((row, i) => {
  show[i] = {};
  row.split('|').forEach((cell, c) => {
    const words = cell.split('/');
    show[i][COLS[c]] = words[0];
    for (const w of words) if (!find[COLS[c]].has(norm(w))) find[COLS[c]].set(norm(w), i);
  });
});
/** 整句就是一句招呼 → 翻好的字；不是 → null */
export function phrase(text, src, to) {
  const i = find[src]?.get(norm(text));
  return i === undefined ? null : show[i][to] ?? null;
}
const END = { 'zh-TW': '！', ja: '！' };
/**
 * 先查小字典，剩下的才用 ask(文字) 去問翻譯網站（ask 回 { out } 或 { fail }）
 *   「こんばんは！今日は寒いね」→ 招呼查字典、後半句送去翻，再接起來
 */
export async function withPhrases(text, src, to, ask) {
  text = String(text ?? '').trim();
  const whole = phrase(text, src, to);
  if (whole) return { out: whole };
  const m = text.match(/^([^。．.！!？?、，,~～\n]{1,24})[。．.！!、，,~～\n]+\s*(.*\p{L}.*)$/su);
  const head = m && phrase(m[1], src, to);
  if (head) {
    const r = phrase(m[2], src, to) ? { out: phrase(m[2], src, to) } : await ask(m[2]);
    return 'out' in r ? { out: `${head}${END[to] ?? '! '}${r.out || m[2]}` } : r;
  }
  const r = await ask(text);
  // 句子中間的招呼一樣會被翻成「問候」：原文沒有問候、挨拶的意思就換掉
  if (r.out && to === 'zh-TW' && /問候|问候/.test(r.out) && !/挨拶|あいさつ|greet|regards|인사|привет(ств|ы)/i.test(text)) r.out = r.out.replace(/問候語?|问候语?/g, '你好');
  return r;
}

/** 從文字猜語言：有假名＝日文、有韓文字＝韓文、有漢字＝中文、有英文字母＝英文 */
export function detectLang(text) {
  // 🇯🇵 作者 12/3「日本人反應沒有翻譯」：台灣人常在中文裡寫「の」（例：我の魚），以前一看到假名就當日文 → 日本玩家那邊就不翻了
  //   → 假名只有「の」或很少（漢字比假名多很多）就當中文
  const kana = (text.match(/[぀-ヿ]/g) ?? []).filter((c) => c !== 'の');
  const han = (text.match(/[一-鿿]/g) ?? []).length;
  if (kana.length && (kana.length >= 2 || han <= 2) && kana.length * 6 >= han) return 'ja';
  if (/[가-힯ᄀ-ᇿ]/.test(text)) return 'ko';
  if (/[\u0400-\u04FF]{2,}/.test(text)) return 'ru'; // 俄文（西里爾字母）
  if (/[一-鿿]/.test(text)) return 'zh-TW';
  if (/[a-zA-Z]{2,}/.test(text)) return 'en';
  return null; // 只有表情、數字之類，不用翻
}
