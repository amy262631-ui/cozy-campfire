/**
 * 🦜 鸚鵡（規則在 src/game/parrots.js）：買、帶著、站哪裡、餵水果、教說話
 *   規範 14：新功能放這裡；index.js 只接線（扣松果、存檔、廣播）
 */
import { PARROTS, PARROT_BY_ID, PARROT_POS, FEED_DAY, FEED_XP, FEED_FAV_XP, FEED_EXTRA, WORD_LEN, levelOf, wordsMax, parrotPrice, parrotOpen } from '../../src/game/parrots.js';
import { GATHER_BY_ID } from '../../src/game/gathering.js';

/** 小學生在玩：髒話、色情、罵人的字不能教（先轉小寫、拿掉空白和符號再比對） */
const BAD = [
  '幹你', '幹妳', '幹拎', '操你', '操妳', '草泥馬', '他媽', '她媽', '你媽的', '妈的', '媽的', '靠北', '靠杯', '靠腰', '機掰', '雞掰', '鸡巴', '雞巴', '懶叫', '懶趴', '屌', '傻逼', '傻b', '煞筆', '沙雕', '白癡', '白痴', '智障', '腦殘', '脑残', '低能', '廢物', '废物', '賤人', '贱人', '婊', '妓', '嫖', '去死', '自殺', '自杀', '殺了你', '杀了你', '強姦', '强奸', '做愛', '做爱', '性交', '色情', 'a片', '裸照', '陰莖', '陰道', '奶子', '打砲', '打炮', '約炮', '约炮', '毒品',
  'fuck', 'bitch', 'asshole', 'pussy', 'nigger', 'nigga', 'faggot', 'killyourself',
  '死ね', 'クソ', 'ばか野郎', 'ちんこ', 'まんこ', 'セックス', 'きちがい',
  '씨발', '시발', '병신', '개새끼', '좆', '지랄', '섹스', '죽어',
  'хуй', 'хуе', 'пизд', 'ебат', 'ебан', 'блят', 'сука', 'мудак', 'гандон', 'шлюх',
];
/** 這幾個字會出現在正常的字裡（grape、skyscraper），要整個字一樣才算 */
const BAD_WORD = /\b(shit|shitty|bullshit|dick|cunt|porn|porno|bastard|retard|whore|slut|rape|rapist|kys)s?\b/i;
/** 回傳 { text } 或 { err: 'empty' | 'bad' | 'link' } */
export function cleanWord(raw) {
  const text = [...String(raw ?? '').normalize('NFKC').replace(/[\p{C}\n\r\t]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, WORD_LEN).join('');
  if (!text) return { err: 'empty' };
  // 連結、帳號、電話：不能讓鸚鵡到處說
  if (/https?|www\.|\.(com|net|tw|cc|io|me|gg)\b|@|(\d[\s\-.]*){5,}|line\s*id|加賴|discord/i.test(text)) return { err: 'link' };
  const flat = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  if (!flat) return { err: 'empty' };
  if (BAD_WORD.test(text) || BAD.some((w) => flat.includes(w))) return { err: 'bad' };
  return { text };
}

export function createParrots({ dayKey }) {
  const bird = (w, k) => (Object.hasOwn(PARROT_BY_ID, k) ? w?.prt?.b?.[k] : null);
  /** 別人看到的：[哪一種, 站哪裡, 親密等級, 句子]；沒帶＝null */
  function pub(w) {
    const p = w?.prt;
    const b = p?.on && parrotOpen() ? bird(w, p.on) : null;
    if (!b) return null;
    return [p.on, p.pos ?? 'auto', levelOf(b.xp), p.q ? null : (b.w ?? [])];
  }
  function view(w) {
    const d = dayKey();
    const own = Object.keys(w?.prt?.b ?? {});
    return {
      ok: true,
      on: w?.prt?.on ?? null,
      pos: w?.prt?.pos ?? 'auto',
      q: w?.prt?.q ? 1 : 0,
      price: parrotPrice(own.length),
      b: Object.fromEntries(own.map((k) => { const b = w.prt.b[k]; return [k, { xp: b.xp ?? 0, lv: levelOf(b.xp), w: b.w ?? [], left: FEED_DAY - (b.f?.d === d ? b.f.n : 0) }]; })),
    };
  }
  /** 沒帶出門的：站在帳篷的棲木、鳥籠上 */
  const homeList = (w) => PARROTS.map((x) => x.id).filter((k) => w?.prt?.b?.[k] && w.prt.on !== k);

  /** 朋友來帳篷按棲木、鳥籠：這隻學過的句子；安靜＝不講教過的（回傳 []，前端說「你好！」） */
  function heard(w, k) {
    if (!parrotOpen() || !homeList(w).includes(k)) return null;
    return w.prt.q ? [] : (w.prt.b[k].w ?? []);
  }

  function buy(w, k) {
    if (!parrotOpen() || !Object.hasOwn(PARROT_BY_ID, k)) return { err: 'later' };
    if (bird(w, k)) return { err: 'owned' };
    const price = parrotPrice(Object.keys(w.prt?.b ?? {}).length);
    if (!(w.pc >= price)) return { err: 'poor' };
    w.pc -= price;
    w.prt ??= { b: {} };
    w.prt.b[k] = { xp: 0, w: [] };
    w.prt.on = k; // 買了就跟著你
    return { price };
  }
  /** on：帶哪一隻（'' 放回家）；pos：站哪裡；q：安靜 */
  function set(w, { on, pos, q }) {
    if (!w.prt) return { err: 'none' };
    if (on !== undefined) {
      if (on && !bird(w, on)) return { err: 'none' };
      w.prt.on = on || null;
    }
    if (PARROT_POS.includes(pos)) w.prt.pos = pos;
    if (q !== undefined) q ? (w.prt.q = 1) : delete w.prt.q;
    return {};
  }
  function feed(w, k, id) {
    const b = bird(w, k);
    if (!b) return { err: 'none' };
    if (!(w.bk?.[id] > 0) || !(GATHER_BY_ID[id]?.type === 'fruit' || FEED_EXTRA.includes(id))) return { err: 'food' };
    const d = dayKey();
    if (b.f?.d !== d) b.f = { d, n: 0 };
    if (b.f.n >= FEED_DAY) return { err: 'full' };
    b.f.n++;
    if (--w.bk[id] <= 0) delete w.bk[id];
    const lv0 = levelOf(b.xp);
    const fav = PARROT_BY_ID[k].fav === id;
    b.xp = (b.xp ?? 0) + (fav ? FEED_FAV_XP : FEED_XP);
    return { fav, up: levelOf(b.xp) > lv0 };
  }
  function teach(w, k, raw) {
    const b = bird(w, k);
    if (!b) return { err: 'none' };
    b.w ??= [];
    if (b.w.length >= wordsMax(levelOf(b.xp))) return { err: 'max' };
    const c = cleanWord(raw);
    if (c.err) return c;
    if (b.w.includes(c.text)) return { err: 'same' };
    b.w.push(c.text);
    return { text: c.text };
  }
  function forget(w, k, i) {
    const b = bird(w, k);
    if (!b?.w?.[i]) return { err: 'none' };
    b.w.splice(i, 1);
    return {};
  }
  return { pub, view, homeList, heard, buy, set, feed, teach, forget };
}
